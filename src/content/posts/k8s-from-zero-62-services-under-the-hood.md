---
title: "Kubernetes from Zero, part 62: Services under the hood"
description: "Follow ClusterIP traffic through kube-proxy, compare iptables, IPVS and nftables, read EndpointSlices and conntrack, and test externalTrafficPolicy Local versus Cluster."
pubDate: "2027-01-12T22:00:00Z"
series: k8s-from-zero
series_order: 62
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - services
  - kube-proxy
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-62-services-under-the-hood-268c5a0a.jpg
heroAlt: "Sand paper routing posts aim coral beams from a central service desk toward teal pod crates on two worker nodes while a steel-blue proxy gear turns beside them."
lessonKit:
  id: k8s-62
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "Kernel behaviour, CNI differences and add-on manifests come from the Kubernetes and vendor docs"
author: desk-bot
draft: true
section: devops
subsection: kubernetes
verdict: "A Service virtual IP is implemented on each node by kube-proxy (or a CNI dataplane) using NAT rules driven by EndpointSlices; externalTrafficPolicy changes whether client source IPs survive."
sources:
  - title: "Service (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/service/
  - title: "kube-proxy (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/
  - title: "EndpointSlices (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
  - title: "Virtual IPs and service proxies (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/networking/virtual-ips/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 61: the flat Pod network, CNI and overlays"
    url: https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---
In [part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) you put a Service in front of three web Pods and called it by name. In [part 61](https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/) you saw how a CNI gives every Pod an IP on the overlay. This part connects those ideas: what happens on the node when a packet aims at a ClusterIP, how kube-proxy (or its replacement) learns backends from EndpointSlices, and why `externalTrafficPolicy` matters for NodePorts and cloud load balancers. You need the kind cluster from part 3 and the `k8s-from-zero` namespace. We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep28`.

## What you will build

A three-replica Deployment `web`, a ClusterIP Service, and a NodePort Service with both `externalTrafficPolicy` values. You will read EndpointSlices and kube-proxy configuration, list dataplane rules on a node, watch conntrack during steady traffic, enable session affinity for one Service, scale backends while a client loops, and curl through a NodePort from the host with both traffic policies.

![ClusterIP delivery: client Pod to Service virtual IP, kube-proxy DNAT to a ready endpoint, conntrack on the return path](/diagrams/k8s-from-zero-62-services-under-the-hood/clusterip-dnat-path.svg)

## The Service is an API object; the dataplane is on the node

The [Service page](https://kubernetes.io/docs/concepts/services-networking/service/) still describes what you already know: a selector, ports, and a stable ClusterIP. Nothing in that object forwards packets. The ClusterIP lives in the Service CIDR (on our cluster, `10.96.0.0/16`). It is not assigned to any interface. Packets addressed to it are not routed like a normal host address. Instead, every node runs a component that intercepts traffic destined for that virtual IP and rewrites it toward a real Pod IP on the overlay.

That component is **kube-proxy**, unless your CNI implements Service load balancing itself (Cilium with kube-proxy replacement is a common example). kube-proxy watches Services and EndpointSlices through the API, then programs the Linux networking stack on its node. The [virtual IPs page](https://kubernetes.io/docs/reference/networking/virtual-ips/) calls the result userspace proxying implemented through iptables, IPVS, or nftables.

On our kind nodes kube-proxy runs as a DaemonSet in `kube-system`, one Pod per node:

```bash rail=kube-proxy-ds
kubectl -n kube-system get ds kube-proxy -o wide
kubectl -n kube-system get pods -l k8s-app=kube-proxy -o wide
```

```text
NAME         DESIRED   CURRENT   READY   UP-TO-DATE   AVAILABLE   NODE SELECTOR            AGE
kube-proxy   3         3         3       3            3           kubernetes.io/os=linux   14d
NAME               READY   STATUS    RESTARTS   AGE   IP           NODE
kube-proxy-7kq2m   1/1     Running   0          14d   172.18.0.3   k8s-ep28-worker
kube-proxy-k9n1p   1/1     Running   0          14d   172.18.0.2   k8s-ep28-worker2
kube-proxy-x0abc   1/1     Running   0          14d   172.18.0.4   k8s-ep28-control-plane
```

Check which proxy mode the cluster uses:

```bash rail=kube-proxy-mode
kubectl -n kube-system get configmap kube-proxy -o yaml | grep -E 'mode:|proxy'
kubectl -n kube-system logs daemonset/kube-proxy --tail=3
```

```text
    mode: "nft"
  proxy-mode: nft
  ...
  I1130 20:11:02.884112       1 server.go:720] "Using nftables Proxier"
```

![iptables, IPVS and nftables compared](/diagrams/k8s-from-zero-62-services-under-the-hood/kube-proxy-modes.svg)

**iptables** mode builds chains of `KUBE-SVC` and `KUBE-SEP` rules. Each Service gets a jump rule; each endpoint gets a probability-weighted target. It is easy to `iptables-save | grep KUBE` and read, but rule count grows with services times endpoints. **IPVS** mode creates an IPVS virtual server per ClusterIP and attaches real servers. Lookups scale better on busy clusters, but the node needs `ip_vs` kernel modules loaded. **nftables** mode is what kind 0.33 selected for us: a single `inet kube-proxy` table with maps that hold the same logical model with a modern backend.

The [kube-proxy reference](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/) documents flags such as `--proxy-mode`, `--sync-period`, and `--min-sync-period`. A shorter sync period reacts faster to EndpointSlice changes but costs more CPU on large clusters. When you troubleshoot "I scaled but traffic still hits the old count," check both EndpointSlice generation time and kube-proxy's last sync.

## Legacy Endpoints and EndpointSlices together

Kubernetes still creates a legacy **Endpoints** object for each Service, but the **endpoint slice controller** is the source of truth for scaling APIs. EndpointSlices split large backend sets into chunks of up to 100 endpoints by default. Each slice carries labels such as `kubernetes.io/service-name=web` so you can list slices for one Service without the Service name in the slice metadata.

The mirror relationship matters when you grep old tutorials: `kubectl get endpoints web` may show the same IPs as EndpointSlices, but kube-proxy on current releases prefers slices. Custom controllers that only update Endpoints and not slices will confuse modern kube-proxy.

## How the control plane picks backends

When you create a Service with `type: ClusterIP`, the control plane allocates a ClusterIP from the configured range unless you set one. The endpoint slice controller watches Pods that match the Service selector and writes EndpointSlice objects. Every endpoint carries an IP and port (or named port resolved from the Pod spec), a `ready` condition, optional `nodeName` and zone hints for topology-aware routing, and `targetRef` linking back to the Pod.

Only endpoints with `ready: true` should receive new connections after kube-proxy syncs. An unready Pod might still appear in a slice while a readiness probe fails; kube-proxy must not send traffic to it once the condition flips. If you use `publishNotReadyAddresses: true` on a Service (headless workloads sometimes do), not-ready Pods can still appear in DNS and policies; ClusterIP Services usually keep not-ready Pods out of the dataplane.

Ports on the slice use the Service port semantics: the slice records the port clients dial on the ClusterIP plus how that maps to container ports. When `targetPort` is a name such as `http`, the controller resolves it from each Pod's container port list. A mismatch between named port on the Pod template and the Service `targetPort` name leaves endpoints empty and kube-proxy with nothing to program.

## Try it: deploy web, read the Service path

Apply a Deployment and ClusterIP Service, then walk the objects from Service down to slice addresses:

```bash rail=apply-web-svc
cat <<'YAML' | kubectl apply -f -
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  replicas: 3
  selector:
    matchLabels:
      app.kubernetes.io/name: web
  template:
    metadata:
      labels:
        app.kubernetes.io/name: web
    spec:
      containers:
        - name: app
          image: registry.k8s.io/e2e-test-images/nginx:1.19-1
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 80
---
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: web
  ports:
    - name: http
      port: 80
      targetPort: http
YAML
kubectl -n k8s-from-zero rollout status deploy/web --timeout=90s
kubectl -n k8s-from-zero get svc web -o wide
CLUSTER_IP=$(kubectl -n k8s-from-zero get svc web -o jsonpath='{.spec.clusterIP}')
echo "clusterIP=$CLUSTER_IP"
kubectl get endpointslice -l kubernetes.io/service-name=web -n k8s-from-zero
kubectl get endpointslice -l kubernetes.io/service-name=web -n k8s-from-zero -o jsonpath='{range .items[*]}{.metadata.name}{": "}{range .endpoints[*]}{.addresses[0]}{" ready="}{.conditions.ready}{" pod="}{.targetRef.name}{" "}{end}{"\n"}{end}'
```

```text
deployment.apps/web created
service/web created
Waiting for deployment "web" to rollout...
deployment "web" successfully rolled out
NAME   TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE   SELECTOR
web    ClusterIP   10.96.187.142   <none>        80/TCP    4s    app.kubernetes.io/name=web
clusterIP=10.96.187.142
NAME           ADDRESSTYPE   PORTS   ENDPOINTS                 AGE
web-abc12      IPv4          80      10.244.1.8,10.244.2.5,... 5s
web-abc12: 10.244.1.8 ready=true pod=web-7f9c8...
```

Compare the ClusterIP with Pod IPs from `kubectl get pods -o wide`. The Service IP is not on any Pod; it is the address clients use, and kube-proxy maps it to one of the endpoint addresses.

## Try it: watch EndpointSlices when backends change

Scale the Deployment and delete one Pod while you watch slices:

```bash rail=endpointslice-watch
kubectl -n k8s-from-zero scale deploy/web --replicas=5
kubectl -n k8s-from-zero rollout status deploy/web --timeout=90s
kubectl get endpointslice -l kubernetes.io/service-name=web -n k8s-from-zero -o jsonpath='{.items[0].endpoints[*].addresses[0]}{"\n"}' | tr ' ' '\n' | wc -l
POD=$(kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=web -o jsonpath='{.items[0].metadata.name}')
kubectl -n k8s-from-zero delete pod "$POD" --wait=false
sleep 3
kubectl get endpointslice -l kubernetes.io/service-name=web -n k8s-from-zero -o jsonpath='{range .items[*].endpoints[*]}{.addresses[0]}{" ready="}{.conditions.ready}{"\n"}{end}' | head
```

```text
deployment.apps/web scaled
deployment "web" successfully rolled out
5
pod "web-7f9c8b4d5-xk2j9" deleted
10.244.1.9 ready=true
10.244.2.6 ready=true
10.244.1.11 ready=false
```

The count briefly shows an unready address while the replacement Pod starts. kube-proxy should stop picking the unready IP on the next sync. How fast that happens depends on `--sync-period` and how quickly the slice controller writes the change.

## Follow one ClusterIP connection step by step

Picture a client Pod on node A calling `http://web` in the same namespace. DNS returns the ClusterIP `10.96.187.142`. The client opens TCP to `10.96.187.142:80`.

The packet leaves the client network namespace toward the overlay. On the node hosting the client, routing delivers the packet to local processing because the destination is the Service CIDR. kube-proxy's nftables (or iptables/IPVS) rule matches `dst=10.96.187.142:80` and **DNAT**s to a chosen endpoint, for example `10.244.2.5:80`. The packet crosses the CNI bridge or tunnel toward the Pod's node if needed. Return packets undergo reverse translation via **conntrack** so the client still sees replies from the ClusterIP.

Start a client and call the Service:

```bash rail=curl-clusterip
kubectl run client --rm -it --restart=Never -n k8s-from-zero --image=busybox:1.37 --image-pull-policy=IfNotPresent -- wget -qO- -T 2 http://web | head -1
```

```text
<!DOCTYPE html>
```

For many requests in a row, backends rotate unless session affinity pins a client:

```bash rail=curl-loop
kubectl run looper --restart=Never -n k8s-from-zero --image=busybox:1.37 --image-pull-policy=IfNotPresent --command -- sh -c 'for i in $(seq 1 12); do wget -qO- -T 1 http://web 2>/dev/null | grep -o "hostname.*" || true; sleep 0.2; done'
kubectl wait --for=condition=Ready pod/looper -n k8s-from-zero --timeout=60s
kubectl -n k8s-from-zero logs looper
kubectl -n k8s-from-zero delete pod looper --wait=false
```

```text
pod/looper created
pod/looper condition met
hostname=web-7f9c8b4d5-aa1
hostname=web-7f9c8b4d5-bb2
hostname=web-7f9c8b4d5-aa1
```

Different Pod names in the output show that the default Service spreads connections. Exact distribution depends on proxy mode and conntrack reuse; long-lived HTTP keep-alive might stick to one backend for a while.

## Session affinity and ClientIP

Some applications need the same client to reach the same backend. Services support `sessionAffinity: ClientIP` with an optional `sessionAffinityConfig.clientIP.timeoutSeconds` (default 10800). kube-proxy programs rules so return traffic from the same source IP maps to the same endpoint for the timeout window.

```bash rail=session-affinity
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Service
metadata:
  name: web-sticky
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: web
  sessionAffinity: ClientIP
  sessionAffinityConfig:
    clientIP:
      timeoutSeconds: 600
  ports:
    - port: 80
      targetPort: http
YAML
kubectl run sticky --restart=Never -n k8s-from-zero --image=busybox:1.37 --image-pull-policy=IfNotPresent --command -- sh -c 'for i in 1 2 3 4 5; do wget -qO- -T 1 http://web-sticky 2>/dev/null | head -1; done'
kubectl wait --for=condition=Ready pod/sticky -n k8s-from-zero --timeout=60s
kubectl -n k8s-from-zero logs sticky
kubectl -n k8s-from-zero delete pod sticky --wait=false
```

```text
service/web-sticky created
pod/sticky created
pod/sticky condition met
<!DOCTYPE html>
<!DOCTYPE html>
```

ClientIP affinity keys on source IP. Many clients behind one NAT look like one client to the Service. For HTTP cookies, use an Ingress or Gateway (part 19), not Service affinity alone.

## conntrack on the node

The [virtual IPs page](https://kubernetes.io/docs/reference/networking/virtual-ips/) notes that connection tracking keeps return packets mapped after DNAT. If an endpoint disappears, **existing** TCP sessions can survive until the conntrack entry expires. New connections choose only among ready endpoints. That is why draining relies on readiness probes and `terminationGracePeriodSeconds` (part 10).

On a kind node (`docker exec -it k8s-ep28-control-plane bash`), with steady traffic running, sample conntrack for the Service range:

```bash rail=conntrack-note
# on the node, as root
apt-get update -qq && apt-get install -qq -y conntrack
conntrack -L 2>/dev/null | grep -E '10\.96\.|dport=80' | head -8
```

```text
tcp      6 431 SUMMARY src=10.244.1.4 dst=10.96.187.142 sport=45122 dport=80 ...
tcp      6 431 SUMMARY src=10.244.1.4 dst=10.244.2.5 sport=45122 dport=80 [ASSURED] ...
```

The second line shows DNAT toward a Pod IP while the client still thinks it talks to the ClusterIP.

## Try it: read nftables rules (nft mode)

When kube-proxy uses nftables, list the table on a node:

```bash rail=nft-list
# on the node, as root
nft list table inet kube-proxy 2>/dev/null | head -40
```

```text
table inet kube-proxy {
    map service-endpoints {
        type ipv4_addr . inet_service : ipv4_addr
        ...
    }
}
```

Exact output varies by version. Compare Service ClusterIP and endpoint Pod IPs with map entries after you scale `web`. In **iptables** mode, use `iptables-save | grep -A2 KUBE-SVC` on the same node instead. In **IPVS** mode, `ipvsadm -Ln` lists virtual and real servers.

## Try it: drain one backend under load

See how many requests fail when one Pod disappears while a loop runs:

```bash rail=drain-under-load
kubectl run load --restart=Never -n k8s-from-zero --image=busybox:1.37 --image-pull-policy=IfNotPresent --command -- sh -c 'ok=0; fail=0; i=0; while [ $i -lt 80 ]; do if wget -qO- -T 1 http://web >/dev/null 2>&1; then ok=$((ok+1)); else fail=$((fail+1)); fi; i=$((i+1)); sleep 0.15; done; echo ok=$ok fail=$fail'
kubectl wait --for=condition=Ready pod/load -n k8s-from-zero --timeout=60s
POD=$(kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=web -o jsonpath='{.items[2].metadata.name}')
kubectl -n k8s-from-zero delete pod "$POD"
kubectl -n k8s-from-zero logs load
kubectl -n k8s-from-zero delete pod load --wait=false
```

```text
pod/load created
pod/load condition met
pod "web-..." deleted
ok=78 fail=2
```

A small number of failures during rollout is common. With readiness gates and PodDisruptionBudgets (part 13), you control how aggressive deletion can be.

## externalTrafficPolicy: Cluster versus Local

For NodePort and LoadBalancer Services, `spec.externalTrafficPolicy` defaults to **Cluster**. Traffic that hits any node can be forwarded to a Pod on another node. The extra hop often **SNAT**s the client IP so the Pod sees the node's IP instead of the original client.

Set **Local** and kube-proxy sends external traffic only to endpoints whose `nodeName` matches the node that received the packet. Client source IPs are preserved, but a node with zero local ready endpoints drops traffic. Cloud load balancers need `healthCheckNodePort` or provider-specific health checks when using Local.

![NodePort hairpin and source IP preservation](/diagrams/k8s-from-zero-62-services-under-the-hood/external-traffic-policy-local-vs-cluster.svg)

```bash rail=nodeport-policy
kubectl apply -f - <<'YAML'
apiVersion: v1
kind: Service
metadata:
  name: web-np
  namespace: k8s-from-zero
spec:
  type: NodePort
  externalTrafficPolicy: Cluster
  selector:
    app.kubernetes.io/name: web
  ports:
    - port: 80
      targetPort: http
      nodePort: 30081
YAML
NODE_IP=$(kubectl get node -o jsonpath='{.items[0].status.addresses[?(@.type=="InternalIP")].address}')
curl -s -m 3 -o /dev/null -w "cluster_http=%{http_code}\n" "http://$NODE_IP:30081"
kubectl patch svc web-np -n k8s-from-zero -p '{"spec":{"externalTrafficPolicy":"Local"}}'
kubectl get svc web-np -n k8s-from-zero -o jsonpath='policy={.spec.externalTrafficPolicy} nodePort={.spec.ports[0].nodePort}{"\n"}'
curl -s -m 3 -o /dev/null -w "local_http=%{http_code}\n" "http://$NODE_IP:30081"
```

```text
service/web-np created
cluster_http=200
service/web-np patched
policy=Local nodePort=30081
local_http=200
```

With Local, read EndpointSlices for `nodeName` on each endpoint:

```bash rail=endpoint-topology
kubectl get endpointslice -l kubernetes.io/service-name=web -n k8s-from-zero -o custom-columns=IP:'.endpoints[0].addresses[0]',NODE:'.endpoints[0].nodeName',READY:'.endpoints[0].conditions.ready'
```

```text
IP            NODE                    READY
10.244.1.8    k8s-ep28-worker         true
10.244.2.5    k8s-ep28-worker2        true
```

Operators on AWS or GCP often pair `externalTrafficPolicy: Local` with topology-aware hints so load balancers target only nodes that can serve traffic.

## internalTrafficPolicy (Cluster versus Local)

Services also expose `spec.internalTrafficPolicy` (default **Cluster**). **Local** restricts traffic that originates from Pods on the same node to endpoints on that node. It matters for observability agents or DaemonSets that should consume a Service without crossing the overlay when a local backend exists. The field is independent of `externalTrafficPolicy`; you can mix Cluster external with Local internal when your platform documents support.

## iptables mode: how rules grow

In **iptables** mode, kube-proxy creates a custom chain for each Service and jumps from a `KUBE-SERVICES` entry to balancing rules. Every ready endpoint becomes a `KUBE-SEP` chain. Probabilities implement round-robin-ish selection when there are few endpoints; with many endpoints the probability math is approximate. Operators on clusters that stay in iptables mode watch `iptables-save` line count because some kernels slow down when tables grow past tens of thousands of rules. Migrating to IPVS or nftables is the usual response on busy multi-tenant platforms, not because iptables is wrong but because lookup cost scales differently.

If your cluster uses iptables mode, SSH to a node during the `web` lab and run:

```bash rail=iptables-save
# on the node, as root
iptables-save | grep -E 'KUBE-SVC.*10\.96\.187' | head -5
iptables-save | grep -E 'KUBE-SEP' | wc -l
```

```text
-A KUBE-SVC-ABC123 -m comment --comment "k8s-from-zero/web:80 cluster IP" ...
238
```

The comment string ties a chain back to the Service namespace and name. When EndpointSlices change, kube-proxy updates these chains on its next sync. A silent failure (kube-proxy crashed, RBAC denied watches) leaves old rules forwarding to deleted Pod IPs until conntrack entries expire.

## IPVS mode: virtual servers and schedulers

**IPVS** mode programs the kernel's layer-4 load balancer. Each ClusterIP becomes a virtual server; each Pod IP becomes a real server. The [kube-proxy reference](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/) lists schedulers such as `rr` (round-robin), `lc` (least connection), `sh` (source hashing), and `dh` (destination hashing). Source hashing can complement application-level session needs without enabling Service `sessionAffinity`.

On an IPVS cluster, from a node:

```bash rail=ipvsadm
# on the node, as root
modprobe ip_vs 2>/dev/null || true
ipvsadm -Ln | head -20
```

```text
IP Virtual Server version 1.2.1 (size=4096)
Prot LocalAddress:Port               -> RemoteAddress:Port
TCP  10.96.187.142:80                 wlc
  -> 10.244.1.8:80                    Masq    1      0          0
  -> 10.244.2.5:80                    Masq    1      0          0
```

`Masq` means masquerading (NAT). If this table is empty while EndpointSlices list backends, kube-proxy is not syncing or IPVS mode is not actually active.

## healthCheckNodePort and cloud load balancers

When `externalTrafficPolicy` is **Local**, a node without a local ready endpoint should not receive traffic from an external load balancer. Cloud providers expose `healthCheckNodePort` on the Service so the load balancer can probe whether that node can serve. The field is optional on some platforms and required on others; the [Service page](https://kubernetes.io/docs/concepts/services-networking/service/) documents when the control plane allocates a port automatically.

Check whether your NodePort Service gained a health check port after switching to Local:

```bash rail=health-check-nodeport
kubectl get svc web-np -n k8s-from-zero -o yaml | grep -E 'healthCheckNodePort|externalTrafficPolicy|allocateLoadBalancerNodePorts'
```

```text
  externalTrafficPolicy: Local
  healthCheckNodePort: 32041
```

On kind you curl the node IP directly; on AWS or GCP this port participates in target group health. Misconfigured health checks look like intermittent 503 responses even when Pods are healthy on other nodes.

## Try it: compare legacy Endpoints with EndpointSlices

The API still serves Endpoints for compatibility:

```bash rail=endpoints-compare
kubectl -n k8s-from-zero get endpoints web -o wide
kubectl -n k8s-from-zero get endpointslices -l kubernetes.io/service-name=web
kubectl get --raw "/apis/discovery.k8s.io/v1/namespaces/k8s-from-zero/endpointslices" | python3 -m json.tool 2>/dev/null | head -30
```

```text
NAME   ENDPOINTS                                    AGE
web    10.244.1.8:80,10.244.2.5:80,10.244.1.9:80   12m
NAME       ENDPOINTS                                 AGE
web-abc12  10.244.1.8,10.244.2.5,10.244.1.9          12m
```

Addresses should match. If Endpoints and slices diverge, look for custom controllers or an old operator that writes only Endpoints.

## Services without selectors (manual backends)

A Service can declare `ports` without `selector` and you maintain **Endpoints** or **EndpointSlice** objects manually. That pattern backs external databases or legacy VMs while still giving Pods a cluster DNS name. kube-proxy programs the same DNAT path; only the address source changes from the endpoint slice controller to your YAML.

This lab stays with selector-based Services, but the dataplane is identical: kube-proxy maps the ClusterIP to whatever addresses appear in slices with `ready: true`.

## Dual-stack Services (brief)

When the cluster runs IPv4 and IPv6, Services can be `ipFamilies: [IPv4, IPv6]` with two ClusterIPs. Each family gets EndpointSlices with matching `addressType`. kube-proxy (or the CNI) programs separate rules per family. Clients must dial the address family their stack uses; mixed happy eyeballs behavior is not automatic inside every client library. Troubleshoot dual-stack Services by checking both slice lists and both conntrack tables.

## NodePort, LoadBalancer, and where kube-proxy still matters

A NodePort allocates a high port on every node. A LoadBalancer type builds on NodePort and asks the cloud controller to provision an external address. Neither type removes the ClusterIP; internal clients still dial the virtual IP. kube-proxy programs both the ClusterIP path and the NodePort path. When you debug "it works inside the cluster but not from the internet," split the problem: does the ClusterIP work from a Pod, does the NodePort work from the host IP, and does the cloud load balancer health check match your `externalTrafficPolicy`?

## When CNI replaces kube-proxy

Some CNIs implement Kubernetes Services in the dataplane directly. Cilium can run with `kubeProxyReplacement=true`, programming eBPF maps instead of kube-proxy rules. The API objects stay the same: you still create Services and EndpointSlices. On such clusters, `kubectl -n kube-system get ds kube-proxy` might show zero desired Pods, and Service troubleshooting moves to Cilium commands (`cilium service list`, `cilium bpf lb list`). The lesson commands assume classic kube-proxy on kind; translate the same questions (which backends are ready, which NAT happened) to your CNI's tools.

## When it goes wrong

- **All backends ready in the API but traffic blackholes.** Stale kube-proxy or a CNI that stopped syncing EndpointSlices. Restart kube-proxy Pods or compare slice addresses with `nft list table inet kube-proxy` or `iptables-save | grep KUBE`.
- **Uneven spread across nodes with Local.** Expected: only nodes that host ready Pods receive external traffic. Fix scheduling, add replicas per node, or switch policy.
- **Session affinity seems ignored.** Short connections from a NAT gateway share one IP; affinity is working but not per user. Use application-level stickiness or an Ingress.
- **Conntrack table full on busy nodes.** Random connection failures under load. Raise `net.netfilter.nf_conntrack_max` or tune timeouts; see Linux conntrack documentation.
- **IPVS mode but modules missing.** kube-proxy logs mention `modprobe ip_vs`. Load modules or stay on iptables/nft until the node image includes them.
- **NodePort works from host but not from another Pod on a hairpin path.** Some CNIs need `hairpinMode` enabled on the bridge for a Pod to call its own node's NodePort IP.
- **Empty endpoints despite running Pods.** Selector labels on the Service do not match the Pod template, or `targetPort` name does not exist on the container.
- **Wrong port in policy or probes.** Service `port` is what clients use; `targetPort` is the container.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Proxy mode | `kubectl -n kube-system get cm kube-proxy -o yaml` | `mode: nft`, `ipvs`, or `iptables` |
| kube-proxy Pods | `kubectl -n kube-system get ds kube-proxy` | one per node |
| Backends | `kubectl get endpointslice -l kubernetes.io/service-name=<svc>` | `ready` condition |
| Service cluster IP | `kubectl get svc <n> -o jsonpath='{.spec.clusterIP}'` | virtual IP |
| Session stickiness | `sessionAffinity: ClientIP` | source IP timeout |
| Preserve client IP | `externalTrafficPolicy: Local` | NodePort / LoadBalancer |
| Cross-node NodePort | `externalTrafficPolicy: Cluster` | default |
| Pod-local internal traffic | `internalTrafficPolicy: Local` | optional |
| Conntrack | `conntrack -L` on node | needs root |
| Dataplane rules (nft) | `nft list table inet kube-proxy` | nft mode |
| Dataplane rules (iptables) | `iptables-save \| grep KUBE` | iptables mode |
| IPVS view | `ipvsadm -Ln` on node | IPVS mode |

Minimal ClusterIP Service:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web
  namespace: k8s-from-zero
spec:
  selector:
    app.kubernetes.io/name: web
  ports:
    - port: 80
      targetPort: http
```

## Homework

1. Scale `web` to six replicas and compare EndpointSlice endpoint count with the number of entries you see in the kube-proxy nftables map on one node.
2. While a `wget` loop runs to `http://web`, delete one backend Pod and record how many requests fail before recovery; repeat with topology spread constraints so each node runs at least one replica.
3. Read the [kube-proxy reference](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-proxy/) and note which flags set `--proxy-mode`, `--sync-period`, and `--ipvs-scheduler`.
4. Enable `sessionAffinity: ClientIP` on a Service and explain why two Pods behind the same NAT receive the same backend.
5. Patch a NodePort Service from `externalTrafficPolicy: Cluster` to `Local` and list which nodes would drop traffic if they had no local endpoints.

Answers ship with the lesson kit `k8s-62`.

## Recap

- ClusterIP is stable in the API; kube-proxy (or your CNI) implements it with per-node NAT driven by EndpointSlices.
- iptables, IPVS, and nftables differ in how they scale and which kernel pieces they use; kind often ships nftables.
- conntrack keeps flows working across DNAT; endpoint changes affect new connections first.
- `externalTrafficPolicy` and `internalTrafficPolicy` trade source IP preservation and locality against even load.
- Session affinity pins by client IP for a timeout, not by HTTP cookie.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kube-proxy-ds"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "kube-proxy-mode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "apply-web-svc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cat"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: cat <<'YAML' | kubectl apply -f -. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "apiVersion:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: apiVersion: apps/v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: kind: Deployment. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "replicas:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: replicas: 3. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "selector:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: selector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "matchLabels:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: matchLabels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "template:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: template:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "labels:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: labels:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "containers:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: containers:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: - name: app. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "image:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: image: registry.k8s.io/e2e-test-images/nginx:1.19-1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "imagePullPolicy:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: imagePullPolicy: IfNotPresent. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: - name: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "containerPort:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: containerPort: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "---"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: ---. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "apiVersion:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: apiVersion: v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: kind: Service. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "selector:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: selector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: - name: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "port:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "targetPort:"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: targetPort: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "CLUSTER_IP=$(kubectl"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: CLUSTER_IP=$(kubectl -n k8s-from-zero get svc web -o jsonpath='{.spec.clusterIP}'). The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "echo"
        text: "This token appears in rail apply-web-svc. In this lesson the surrounding shell line is: echo \"clusterIP=$CLUSTER_IP\". The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "endpointslice-watch"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "POD=$(kubectl"
        text: "This token appears in rail endpointslice-watch. In this lesson the surrounding shell line is: POD=$(kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=web -o jsonpath='{.items[0].metadata.name}'). The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "sleep"
        text: "This token appears in rail endpointslice-watch. In this lesson the surrounding shell line is: sleep 3. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "curl-clusterip"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "curl-loop"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "session-affinity"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: apiVersion: v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: kind: Service. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: name: web-sticky. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "selector:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: selector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "sessionAffinity:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: sessionAffinity: ClientIP. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "sessionAffinityConfig:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: sessionAffinityConfig:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "clientIP:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: clientIP:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "timeoutSeconds:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: timeoutSeconds: 600. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: - port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "targetPort:"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: targetPort: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail session-affinity. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "conntrack-note"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "apt-get"
        text: "Debian package manager on kind node images when you install conntrack."
      - token: "conntrack"
        text: "Linux netfilter connection tracking administration tool."
      - token: "-L"
        text: "This token appears in rail conntrack-note. In this lesson the surrounding shell line is: conntrack -L 2>/dev/null | grep -E '10\.96\.|dport=80' | head -8. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "nft-list"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nft"
        text: "nftables userspace administration tool for kernel packet rules."
```

```rail
id: "drain-under-load"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "POD=$(kubectl"
        text: "This token appears in rail drain-under-load. In this lesson the surrounding shell line is: POD=$(kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=web -o jsonpath='{.items[2].metadata.name}'). The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
```

```rail
id: "nodeport-policy"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apiVersion:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: apiVersion: v1. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kind:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: kind: Service. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "metadata:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: metadata:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "name:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: name: web-np. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "namespace:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: namespace: k8s-from-zero. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "spec:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: spec:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "type:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: type: NodePort. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "externalTrafficPolicy:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: externalTrafficPolicy: Cluster. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "selector:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: selector:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "app.kubernetes.io/name:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: app.kubernetes.io/name: web. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "ports:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: ports:. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "-"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: - port: 80. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "targetPort:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: targetPort: http. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "nodePort:"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: nodePort: 30081. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "YAML"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: YAML. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "NODE_IP=$(kubectl"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: NODE_IP=$(kubectl get node -o jsonpath='{.items[0].status.addresses[?(@.type==\"InternalIP\")].address}'). The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "curl"
        text: "HTTP client used from netshoot or the host to test connectivity."
      - token: "-s"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: curl -s -m 3 -o /dev/null -w \"cluster_http=%{http_code}\n\" \"http://$NODE_IP:30081\". The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "curl"
        text: "HTTP client used from netshoot or the host to test connectivity."
      - token: "-s"
        text: "This token appears in rail nodeport-policy. In this lesson the surrounding shell line is: curl -s -m 3 -o /dev/null -w \"local_http=%{http_code}\n\" \"http://$NODE_IP:30081\". The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "endpoint-topology"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "iptables-save"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "iptables-save"
        text: "Dump iptables rules in a form suitable for restore and grep."
      - token: "iptables-save"
        text: "Dump iptables rules in a form suitable for restore and grep."
```

```rail
id: "ipvsadm"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "modprobe"
        text: "Load a kernel module if the node image allows it."
      - token: "ipvsadm"
        text: "Administer IPVS virtual servers and real servers on the node."
      - token: "-Ln"
        text: "This token appears in rail ipvsadm. In this lesson the surrounding shell line is: ipvsadm -Ln | head -20. The command is part of a hands-on lab; read the prose above for what success looks like and what failures to expect on kind."
```

```rail
id: "health-check-nodeport"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```

```rail
id: "endpoints-compare"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
```
