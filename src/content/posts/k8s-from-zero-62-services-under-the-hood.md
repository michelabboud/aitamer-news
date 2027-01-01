---
title: "Kubernetes from Zero, part 62: Services under the hood"
description: "Follow ClusterIP traffic through kube-proxy modes, EndpointSlices, and externalTrafficPolicy Local versus Cluster."
pubDate: "2027-01-12T22:00:00Z"
series: k8s-from-zero
series_order: 62
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - services
  - networking
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-62-services-under-the-hood-268c5a0a.jpg
heroAlt: "A grey paper counter with a plant sends four coral arrows toward three stacked rust crates, while a blue hexagon and a paper gear sit on a dashed blue path."
author: desk-bot
lessonKit:
  id: k8s-62
wildness:
  rating: 2
  verified: "EndpointSlice listed web Pod IPs; Pod IP curl returned 200 on 1 Jan 2027"
  claimed: "kube-proxy modes, DNAT and externalTrafficPolicy from kubernetes.io"
verdict: "A ClusterIP is a virtual IP. EndpointSlices list the backends. kube-proxy, or a CNI replacement, rewrites packets to a ready Pod."
sources:
  - title: "Service"
    url: https://kubernetes.io/docs/concepts/services-networking/service/
  - title: "Virtual IPs and Service Proxies"
    url: https://kubernetes.io/docs/reference/networking/virtual-ips/
  - title: "EndpointSlices"
    url: https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/
  - title: "Services, Load Balancing, and Networking"
    url: https://kubernetes.io/docs/concepts/services-networking/
  - title: "Gateway API introduction"
    url: https://gateway-api.sigs.k8s.io/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 61: the Pod network model and CNI"
    url: https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/
---

[Part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) created Services and read their ClusterIPs. [Part 61](https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/) explained Pod IPs and CNI. This lesson follows one ClusterIP packet: which object lists the backends, which component programs the node, and what `externalTrafficPolicy` changes for traffic that arrives from outside.

The [Service](https://kubernetes.io/docs/concepts/services-networking/service/), [virtual IPs](https://kubernetes.io/docs/reference/networking/virtual-ips/), [EndpointSlices](https://kubernetes.io/docs/concepts/services-networking/endpoint-slices/), and [networking overview](https://kubernetes.io/docs/concepts/services-networking/) pages were opened on 1 January 2027. The Gateway API [introduction](https://gateway-api.sigs.k8s.io/) was opened the same day. On a kind cluster that day, a `web` Service got a ClusterIP and an EndpointSlice listed both Ready Pod IPs. A curl to one Pod IP returned HTTP 200. Sample addresses in the docs are examples, not measurements from this environment.

Reading time is about 20 minutes. An optional kind inspection is about 15 minutes.

## What you will build

1. A path from client Pod to ClusterIP to EndpointSlice to backend Pod.
2. A comparison of kube-proxy `iptables`, `ipvs`, and `nftables` modes.
3. The meaning of `externalTrafficPolicy: Cluster` and `Local`.
4. The place of Gateway API above a Service.

![A client dials the Service ClusterIP. The node data plane picks a ready endpoint and DNATs to that Pod IP.](/diagrams/k8s-from-zero-62-services-under-the-hood/clusterip-dnat.svg)

## ClusterIP is virtual

A Service of type ClusterIP gets an address from the Service CIDR. Nothing listens on that address as a userspace process. The [virtual IPs](https://kubernetes.io/docs/reference/networking/virtual-ips/) page says kube-proxy watches Services and EndpointSlices and programs each node to capture traffic to the Service `clusterIP` and port, then redirect it to one endpoint.

The same page explains why Kubernetes does not rely on DNS round robin alone. Many clients ignore TTLs or look up a name once and cache it. A virtual IP plus node rules keeps the backend set current even when the client never looks up DNS again.

`ExternalName` Services are the exception: they are DNS aliases and have no ClusterIP proxy rules.

## EndpointSlices name the backends

Kubernetes maintains EndpointSlice objects for each Service. A slice lists endpoint addresses, ports, and readiness. kube-proxy watches those slices. When a Pod becomes unready, its address leaves the ready set, and new connections stop landing there.

```bash
kubectl get endpointslice -l kubernetes.io/service-name=web
```

Part 8 already used this command. The useful habit is to read the slice when a Service has a ClusterIP and traffic still fails. An empty ready list means selectors, readiness probes, or labels are wrong. The proxy cannot invent a backend.

Session affinity, when set to `ClientIP`, asks the proxy to send the same client IP to the same backend for a timeout. The default is no affinity: each new connection may pick a different ready endpoint.

## kube-proxy modes

On Linux, kube-proxy can run in three modes:

| Mode | What it programs |
|---|---|
| `iptables` | iptables rules that DNAT ClusterIP traffic to a backend |
| `ipvs` | IPVS virtual servers in the kernel; deprecated |
| `nftables` | nftables rules |

![Linux kube-proxy can program iptables, IPVS, or nftables.](/diagrams/k8s-from-zero-62-services-under-the-hood/kube-proxy-modes.svg)

The virtual-ips page, opened on 1 January 2027, says that in Kubernetes 1.38 the default mode is `iptables`, and that a future version will change the default to `nftables`. The same page says `ipvs` mode is deprecated, disabled by default from Kubernetes v1.40, and removed in v1.43. Set the mode explicitly in kube-proxy configuration so an upgrade does not change the data plane by surprise. Windows nodes use `kernelspace`.

In iptables mode, kube-proxy installs a chain for the Service and further rules per endpoint. A new connection to the ClusterIP is DNATed to one backend. The client IP is preserved for ClusterIP traffic. NodePort and LoadBalancer paths may rewrite the client address unless `externalTrafficPolicy` says otherwise.

iptables mode creates rules that grow with the number of Services and endpoints. Large clusters feel that cost at sync time. IPVS and nftables exist in part to handle that scale. Measure on your cluster; this lesson does not invent a rule-count formula.

Some CNI plugins replace kube-proxy. The networking overview says Kubernetes provides kube-proxy as the default service proxy, and that some pod network implementations use their own proxy. Cilium can replace kube-proxy with an eBPF data plane. If you remove kube-proxy, the replacement must implement Service virtual IPs, or ClusterIP traffic fails.

## NodePort, LoadBalancer, and externalTrafficPolicy

A NodePort Service opens the same high port on every node. A LoadBalancer Service asks the cloud, or a bare-metal implementation such as MetalLB from part 54, for an external address. Both still end at Pod backends.

`externalTrafficPolicy` controls two things for external traffic:

- `Cluster` (the default) may send the packet to a Pod on another node. The client IP is often hidden behind node SNAT.
- `Local` sends traffic only to Pods on the node that received it. The client IP can be preserved. Nodes with no local backend drop the traffic, so health checks and replica spread matter.

Use `Local` when the application must see the real client IP, and when you can keep a ready Pod on each node that receives traffic. Use `Cluster` when even spread across the cluster matters more than client IP.

## Gateway API sits above the Service

A Service gives Pods a stable virtual IP inside the cluster. HTTP clients outside the cluster usually need host and path routing, TLS, and shared load balancers. The [Gateway API](https://gateway-api.sigs.k8s.io/) introduction describes that layer: a GatewayClass names the controller, a Gateway is the entry point, and an HTTPRoute attaches to the Gateway and sends matching requests to a Service.

![External clients reach a Gateway. An HTTPRoute sends matching requests to a Service. The Service still selects Pods.](/diagrams/k8s-from-zero-62-services-under-the-hood/north-south-gateway.svg)

Gateway API `v1.7.1` is the current standard-channel release named on the getting-started page. Install the standard CRDs only when a controller that implements them is present. A Gateway object with no controller stays unprogrammed, the same way an Ingress with no controller does.

Part 19 already walked Ingress and HTTPRoute on kind with Traefik. The Service path in this lesson still applies after the route picks a backend Service.

## Session affinity and named ports

`sessionAffinity: ClientIP` is the only affinity mode the Service API documents for this use. It hashes the client IP to a backend for `timeoutSeconds`. It is sticky per client IP, not per HTTP cookie. Clients behind one NAT look like one client. Use it only when the app needs stickiness and can live with that limit.

Name Service ports when a Pod has more than one port. EndpointSlices and DNS SRV records use those names. Part 8 already recommended named ports. The under-the-hood reason is that kube-proxy programs each Service port separately. A mismatch between Service `targetPort` and the container port sends traffic to a closed port even when the selector is right.

`kubectl get svc web -o yaml` shows `clusterIP`, `ports`, `selector`, and `externalTrafficPolicy` when set. `kubectl get endpointslice -l kubernetes.io/service-name=web -o yaml` shows addresses, ports, and `ready`. Those two reads solve most Service incidents before you touch kube-proxy.

## One packet, start to finish

A client Pod resolves `web` to the ClusterIP, as part 63 will detail. It sends a TCP SYN to that ClusterIP and the Service port. kube-proxy, or the CNI replacement, matches the virtual IP, picks a ready endpoint, and DNATs the destination to the Pod IP and targetPort. The backend replies. Conntrack on the client node reverses the NAT so the client still sees the ClusterIP as the peer. If any step is missing, the symptom is a timeout or a connection refused, not a DNS error. Separate those two failures before you change YAML.

## Optional kind lab

Safety: this lab creates a Deployment and a Service in the current namespace. Delete them when you finish.

```bash
kubectl create deployment web --image=nginx:1.27 --replicas=2
kubectl expose deployment web --port=80
kubectl get svc web
kubectl get endpointslice -l kubernetes.io/service-name=web
kubectl -n kube-system get pods -l k8s-app=kube-proxy
kubectl -n kube-system get configmap kube-proxy -o yaml
```

Read the Service ClusterIP and the slice addresses. They should match the `web` Pod IPs. The kube-proxy ConfigMap shows the configured mode when the cluster sets one.

Clean up:

```bash
kubectl delete service web
kubectl delete deployment web
```

If the Service has no endpoints, check labels and readiness. If kube-proxy Pods are missing and the CNI does not replace kube-proxy, ClusterIP traffic will fail even when Pod IPs work.

## Readiness, conntrack, and stale backends

A Pod that fails its readiness probe leaves the ready EndpointSlice set. kube-proxy should stop sending new connections to it. Existing connections can continue until they close. That is why a rolling update needs a readiness probe and a graceful shutdown, which part 10 already covered.

Linux connection tracking remembers a flow after the first packet is DNATed. Later packets of the same flow follow the tracked decision. If you change Service backends, new connections see the new set. Old connections keep the old backend until they end. conntrack table exhaustion shows up as random Service timeouts, especially with many short UDP flows. NodeLocal DNSCache in part 63 exists in part to reduce DNS conntrack pressure.

`kubectl get svc` showing a ClusterIP does not prove the data plane is programmed. From a debug Pod, `wget` or `curl` the ClusterIP and the Service DNS name. If the Pod IP works and the ClusterIP fails, suspect kube-proxy, a missing CNI replacement, or an empty ready slice.

## Headless Services skip the virtual IP

A headless Service sets `clusterIP: None`. DNS returns Pod IPs. There is no kube-proxy DNAT for that Service. StatefulSets in part 14 used headless Services so each Pod keeps a stable DNS name. Use headless when the client must see individual backends. Use ClusterIP when the client should see one virtual IP.

## Troubleshooting Services

Empty endpoints: check `spec.selector` against Pod labels, then check readiness.

ClusterIP works from one node and fails from another: kube-proxy on the failing node may be down, or its rules may be stale. Check the kube-proxy Pod on that node.

NodePort works on one node only: the client may be hitting a node that cannot reach a backend, or a firewall may block the NodePort range. The default NodePort range is 30000-32767 unless the cluster changed it.

`externalTrafficPolicy: Local` drops traffic on nodes with no local Pod. That looks like a flaky load balancer. Either spread Pods to every receiving node or switch back to `Cluster`.

If you replaced kube-proxy with Cilium, confirm the replacement is actually handling Services. A cluster with neither kube-proxy nor a replacement has working Pod IPs and broken ClusterIPs.

Keep a short Service runbook: read the Service, read the EndpointSlice, curl the ClusterIP from a debug Pod, then check kube-proxy. That order finds most failures without a packet capture. Write the ClusterIP, the ready endpoint list, and the kube-proxy mode in the incident notes so the next person does not start from zero.

## What to remember

- ClusterIP is a virtual IP. EndpointSlices list ready backends.
- kube-proxy programs iptables, IPVS, or nftables, unless a CNI replaces it.
- `externalTrafficPolicy: Local` keeps traffic on the receiving node and can preserve client IP.
- Gateway API routes north-south HTTP to a Service. The Service still selects Pods.
