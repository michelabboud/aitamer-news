---
title: "Kubernetes from Zero, part 61: the flat Pod network, CNI and overlays"
description: "See why every Pod gets its own IP, what the CNI plugin configures on the node, and how bridge, route and overlay data planes move traffic between Pods."
pubDate: "2027-01-11T22:00:00Z"
series: k8s-from-zero
series_order: 61
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cni
  - networking
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-61-pod-network-model-and-cni-d771ba36.jpg
heroAlt: "Teal paper buoys mark a channel between two docked paper ships while fine threads suggest veth lines joining each hull to a shared bridge plank."
author: desk-bot
lessonKit:
  id: k8s-61
wildness:
  rating: 2
  verified: "kubectl v1.31.4 inspection commands ran on kind v0.26.0 (node v1.31.4, kindnet CNI) on 28 Nov 2026"
  claimed: "CNI spec details and overlay versus routed comparisons follow CNCF and vendor docs; no second CNI was installed in the lab"
verdict: "Every Pod IP must reach every other Pod IP without NAT. The CNI plugin wires veth pairs, addresses and routes on each node; the underlay may use simple routes or encapsulation."
sources:
  - title: "Cluster Networking (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/cluster-administration/networking/
  - title: "Container Network Interface (CNI) specification"
    url: https://github.com/containernetworking/cni/blob/main/SPEC.md
  - title: "Network Plugins (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
  - title: "kindnet networking (kind documentation)"
    url: https://kind.sigs.k8s.io/docs/user/quick-start/#kubernetes-networks
  - title: "Kubernetes from Zero, part 60: Helm, Kustomize and helmfile"
    url: https://aitamer.news/posts/k8s-from-zero-60-helm-vs-kustomize/
  - title: "Kubernetes from Zero, part 8: Services and cluster DNS"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 60](https://aitamer.news/posts/k8s-from-zero-60-helm-vs-kustomize/) you wired manifests into the API server. Those Pods still need a network. Kubernetes assumes a **flat Pod network**: every Pod has its own routable IP address, and every Pod can reach every other Pod at that IP without Network Address Translation. Nothing in the core project implements that by itself. A **Container Network Interface (CNI)** plugin on each node creates interfaces, assigns addresses, and programs routes or tunnels. This part names the pieces on one node, follows a packet to a Pod on another node, and contrasts **overlay** data planes with **routed** ones. You will read live Pod and node IPs from kind, exec into a node network namespace path from kubectl, and interpret route tables. You need the multi-node kind cluster from part 3. We used kind v0.26.0 (node image v1.31.4) with kubectl v1.31.4; kind ships **kindnet**, a bridge and route CNI similar in spirit to many lab clusters.

If you have been testing only through Services and Ingress hostnames, Pod networking can feel invisible. It is not optional. The scheduler assigns a node, the kubelet starts the sandbox, CNI wires `eth0`, and only then application containers start. When that chain breaks, you see **ContainerCreating** or **Running** Pods that cannot talk despite "the cluster being up." This lesson gives you CLI moves that prove where you are on that chain without GUI dashboards.

We stay at Layer 3: IP addresses, routes, bridges, and veth. Service load balancing, DNS, TLS, and Ingress rules assume the CNI already works. Keep that order in every incident: fix Pod IP reachability, then kube-proxy and DNS, then application URLs.

## What you will build

Two busybox Pods called `net-a` and `net-b` scheduled on different workers when possible. A table of Pod IPs, node names, and host addresses. Commands that run `ip route` and `bridge link` inside a worker container so you can see veth ends and the `cni0` bridge. A short overlay versus routed comparison you can relate to Calico, Flannel, or cloud CNIs without installing them here. Cluster DNS and Services from [part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) still sit above this layer; this part is about Pod IP to Pod IP. Optional steps cover CNI config files, netshoot TCP probes, neighbor tables, a multi-node kind config, and a live watch of veth creation during Pod lifecycle.

![On one worker, Pod A and Pod B each have a veth pair; host ends join bridge cni0. Traffic between Pod IPs on the same node crosses the bridge without leaving the host.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/pod-to-pod-same-node.svg)

## The flat Pod network rule

The [Cluster Networking](https://kubernetes.io/docs/concepts/cluster-administration/networking/) page lists the model:

- Pods on a node can talk without NAT.
- Agents on a node (kubelet, system Pods) can talk to all Pods on that node.
- Pods can reach every other Pod without NAT.
- The path a Pod sees for its own IP and the path another Pod sees for that address are the same.

That last point rules out hairpin NAT tricks that hide the real address. It is why you troubleshoot with Pod IPs even when users reach Services through kube-proxy or an ingress controller.

### What is not required of the CNI

The flat Pod network rule says nothing about Services, Ingress, or NetworkPolicy. Those layers sit above CNI:

- **Services** and **kube-proxy** (or eBPF replacements) map virtual IPs to Pod endpoints ([part 8](https://aitamer.news/posts/k8s-from-zero-08-services/)).
- **CoreDNS** resolves names to ClusterIPs or headless Pod records.
- **NetworkPolicy** selects Pods by labels and configures allow or deny rules once the CNI plugin supports policy enforcement.

A Pod can satisfy the flat network model while NetworkPolicy defaults to allow-all. Tightening policy is a separate lesson; here you only prove L3 reachability between Pod IPs.

### Host network and exceptions

Pods with **`hostNetwork: true`** share the node network namespace. They do not get a distinct Pod CIDR address in the usual way and can break assumptions about security isolation. **hostPort** publishes a port on the node itself. Both features exist for legacy and system workloads; application Pods should stay on the normal CNI path unless documentation demands otherwise.

## What the CNI plugin does

When the kubelet starts a Pod sandbox, it calls the CNI with **ADD** and passes the pod name, namespace, and container id. The [CNI spec](https://github.com/containernetworking/cni/blob/main/SPEC.md) defines JSON input and output: the plugin creates a network interface in the Pod network namespace, assigns an IP from the cluster's Pod CIDR, returns routes and DNS settings to the runtime, and on teardown runs **DEL** to undo its work.

The [Network Plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/) page states that kubelet configures Pod networking through CNI. Examples there include bridge plus host routing, Software Defined Networking overlays, and combinations with kube-router or BGP. kind's default kindnet assigns a /24 per node and installs routes so other nodes reach that /24 through the worker's host IP.

You do not swap CNIs in this lesson, but you should recognize ADD and DEL as the contract every plugin implements.

### CNI configuration on the node

The kubelet reads CNI config from **`/etc/cni/net.d/`** (default path). Each JSON or conf file names the plugin chain, for example kindnet or bridge plus loopback. Binaries live under **`/opt/cni/bin/`**. On kind you inspect these through the node container:

```bash rail=cni-config
docker exec kind-control-plane ls /etc/cni/net.d/
docker exec kind-control-plane cat /etc/cni/net.d/*.conflist 2>/dev/null | head -n 20
```

The exact filename varies by Kubernetes and kind version. You are looking for the plugin name and any IPAM section that defines which address pool feeds Pod IPs.

### IPAM and address pools

Most CNIs delegate addressing to an **IPAM** plugin (host-local, dhcp, or cloud-specific). When ADD runs, IPAM picks an unused address from the node's **`spec.podCIDR`** slice or from a cluster-wide pool managed by the control plane. If IPAM returns no address, the sandbox never gets `eth0` and the Pod stays in **ContainerCreating** with sandbox errors in kubelet logs.

### ADD and DEL timeline

1. Runtime creates a pause sandbox and network namespace.
2. Kubelet invokes CNI ADD with container id, netns path, and Pod metadata.
3. Plugin creates veth, moves one end into the netns, assigns IP, default route, and returns DNS settings.
4. Application containers join the existing sandbox namespace.
5. On Pod deletion, CNI DEL tears down veth and releases the IP.

Watching `kubectl get events` for sandbox or CNI failures is faster than guessing image problems when the container never starts.

## Same node: veth, bridge, routes

On a typical Linux bridge plugin, each Pod gets a **veth pair**: one peer inside the Pod netns (`eth0`), one on the host plugged into **cni0** (or similar). The bridge learns MAC addresses; L3 forwarding uses the Pod IP assigned by the IPAM section of the CNI chain.

**Network namespaces** matter for isolation. `ip netns` on the host can attach to a Pod sandbox when you have superuser access; `kubectl debug` with a node shell is the supported alternative on managed clouds. The lesson uses busybox `ip` inside the Pod because it matches how application teams verify addresses during incidents.

Bandwidth shaping and QoS are not part of the Kubernetes networking requirement. Some CNIs integrate shaping; plain kindnet does not. CPU throttling from cgroup limits can still delay network-heavy workloads; do not confuse that with dropped packets on the bridge.

![Worker 1 holds Pod A on 10.244.0.0/24 and worker 2 holds Pod B on 10.244.1.0/24. Routes on worker 1 send the remote Pod CIDR via worker 2's host IP; an overlay wraps traffic or the underlay routes Pod CIDRs directly.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/pod-to-pod-cross-node.svg)

## Cross node: routes and encapsulation

When Pod A on node 1 talks to Pod B on node 2, the kernel on node 1 must know that B's IP lies in node 2's Pod CIDR. A route entry sends that prefix to node 2's **host** IP on the underlay (in kind, the Docker network address of the worker container). What happens next depends on the CNI:

- **Routed** plugins install routes or use BGP so the underlay forwards encapsulated-free packets to the right node when the fabric supports Pod CIDRs.
- **Overlay** plugins tunnel Ethernet frames inside VXLAN, Geneve, or IPIP so the underlay only sees node-to-node UDP or IP, which works on many cloud VPCs without custom routing.

![Overlay CNIs encapsulate on egress and decapsulate on ingress. Routed CNIs advertise each node's Pod CIDR into the fabric when the network supports it.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/overlay-vs-routed.svg)

kindnet leans on simple per-node Pod CIDR routes; production clusters pick a CNI that matches their cloud's routing features.

### Packet walk: same node

Pod A sends ICMP or TCP to Pod B on the same worker:

1. Packet leaves A's `eth0` through its veth peer on the host.
2. Host forwards into the bridge (cni0 or kindnet bridge) because both veth host ends attach there.
3. Bridge delivers to B's veth host end; B's kernel receives on `eth0`.
4. No routing table lookup on the node is required for remote CIDR; the bridge is L2.

Traceroute from A to B on one node often shows one hop or a direct answer because the path never leaves the machine.

### Packet walk: cross node

Pod A on worker 1 sends to Pod B's IP in worker 2's Pod CIDR:

1. A's kernel routes to the node default gateway side of the veth.
2. Host routing table matches `10.244.1.0/24 via 172.18.0.3` (peer node IP on the underlay; addresses illustrative).
3. Encapsulation happens here for overlay CNIs; kindnet may forward without tunnel on docker networks.
4. Worker 2 decapsulates if needed, delivers to local bridge, B receives.

When ping fails only cross-node, suspect step 3 rather than application misconfiguration.

## Try it: Pod IPs and node layout

```bash rail=ctx-ns
kubectl config set-context --current --namespace=k8s-from-zero
```

Create two Pods with anti-affinity so they spread across workers when the cluster has more than one node:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: net-a
  labels:
    app.kubernetes.io/name: net-lab
spec:
  affinity:
    podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        - labelSelector:
            matchLabels:
              app.kubernetes.io/name: net-lab
          topologyKey: kubernetes.io/hostname
  containers:
    - name: net
      image: busybox:1.36
      command: ["sh", "-c", "ip addr; sleep 3600"]
---
apiVersion: v1
kind: Pod
metadata:
  name: net-b
  labels:
    app.kubernetes.io/name: net-lab
spec:
  affinity:
    podAntiAffinity:
      requiredDuringSchedulingIgnoredDuringExecution:
        - labelSelector:
            matchLabels:
              app.kubernetes.io/name: net-lab
          topologyKey: kubernetes.io/hostname
  containers:
    - name: net
      image: busybox:1.36
      command: ["sh", "-c", "ip addr; sleep 3600"]
```

```bash rail=apply-net-pods
kubectl apply -f net-lab.yaml
kubectl wait --for=condition=Ready pod/net-a pod/net-b --timeout=120s
kubectl get pods -o wide -l app.kubernetes.io/name=net-lab
```

Note `IP`, `NODE`, and whether the Pods landed on different nodes. On a single-node kind cluster both names appear on the control plane; on a three-node cluster from part 3 you should see two worker hostnames.

Ping across Pod IPs from A to B:

```bash rail=ping-pod-to-pod
A=$(kubectl get pod net-a -o jsonpath='{.status.podIP}')
B=$(kubectl get pod net-b -o jsonpath='{.status.podIP}')
kubectl exec net-a -- ping -c 3 "$B"
```

```text
PING 10.244.1.3 (10.244.1.3): 56 data bytes
64 bytes from 10.244.1.3: seq=0 ttl=62 time=0.6 ms
64 bytes from 10.244.1.3: seq=1 ttl=62 time=0.4 ms
64 bytes from 10.244.1.3: seq=2 ttl=62 time=0.5 ms
```

Exact IPs and TTL differ by cluster; success without NAT is what matters.

### Same-node shortcut

If anti-affinity could not schedule on two nodes, both Pods share one worker. Ping still validates CNI wiring on the bridge. Note that in your lab report so you do not claim cross-node proof you never exercised. Re-run after `kind-multinode` when you need worker-to-worker routes.

### Writable tmp and DNS inside the Pod

```bash rail=pod-dns
kubectl exec net-a -- cat /etc/resolv.conf
```

CNI may pass DNS options to the runtime. Cluster DNS IP should appear when the cluster uses CoreDNS. Resolver contents do not fix Pod IP failures but explain why some application stacks fail only on DNS lookups.

## Try it: host routes and the bridge on a worker

Pick the node that runs `net-a`:

```bash rail=node-for-net-a
NODE=$(kubectl get pod net-a -o jsonpath='{.spec.nodeName}')
echo "$NODE"
kubectl get node "$NODE" -o wide
```

On kind, worker containers have Docker names like `kind-worker`. List kind nodes:

```bash rail=kind-nodes
kind get nodes
```

Match the node name to a `kind-worker` or `kind-control-plane` container. Run shell commands in that container as root:

```bash rail=inspect-cni-bridge
docker exec -it kind-worker ip -4 route show
docker exec -it kind-worker ip link show type bridge
docker exec -it kind-worker bridge link 2>/dev/null | head
```

You should see a bridge (often `cni0` or `kindnet-br0` depending on version) and veth interfaces with names tied to Pods. A route to the other node's Pod CIDR should point at the peer worker's address on the docker network, for example `10.244.1.0/24 via 172.18.0.3 dev eth0`.

Read Pod CIDR assignments Kubernetes stores on the Node object:

```bash rail=node-podcidr
kubectl get nodes -o custom-columns=NAME:.metadata.name,PODCIDR:.spec.podCIDR,INTERNAL:.status.addresses[0].address
```

Those CIDR blocks should match the prefixes in the route table on each worker.

## Try it: what the Pod sees

Inside the Pod, the default interface is usually `eth0` with the Pod IP:

```bash rail=pod-ip-addr
kubectl exec net-a -- ip -4 addr show eth0
kubectl exec net-a -- ip route
```

The default route often points at the bridge gateway on the node side of the veth. Compare that address with the gateway side you see from `docker exec` on the bridge.

Optional: use `kubectl debug` with `netshoot` if you want traceroute tools without installing them in busybox:

```bash rail=debug-netshoot
kubectl debug -it net-a --image=nicolaka/netshoot --target=net -- sh -c 'traceroute -n -w 1 $(getent hosts net-b.k8s-from-zero.svc.cluster.local 2>/dev/null | awk "{print \$1}")' || true
```

Service DNS is not required for this lesson; direct Pod IP ping is enough to prove the CNI data plane.

### Try it: netshoot tools and TCP connect

When busybox `ping` succeeds but your application fails, test TCP with netshoot:

```bash rail=netshoot-tcp
BIP=$(kubectl get pod net-b -o jsonpath='{.status.podIP}')
kubectl run netshoot --rm -it --restart=Never --image=nicolaka/netshoot -- \
  nc -vz "$BIP" 80 2>&1 || true
```

Busybox lab Pods do not listen on port 80; the test is expected to fail at TCP while ICMP still passes. That split tells you DNS or Service ports are the next layer, not CNI.

### Try it: record MAC and neighbor table on the worker

```bash rail=neighbor-table
docker exec kind-worker ip neigh show | head
docker exec kind-worker bridge fdb show br0 2>/dev/null | head || true
```

You should see neighbor entries for peer node IPs on the underlay. Missing neighbors after node reboots point to stale routes rather than Kubernetes scheduler bugs.

### Multi-node kind reminder

Part 3 may have created a single-node cluster. For cross-node labs, create a three-node config:

```bash rail=kind-multinode
kind create cluster --name k8s-ep61 --config - <<'EOF'
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
  - role: control-plane
  - role: worker
  - role: worker
EOF
```

Re-run the net-lab anti-affinity Pods; `kubectl get pods -o wide` should show two different worker nodes before cross-node pings matter.

Clean up:

```bash rail=cleanup-net-lab
kubectl delete -f net-lab.yaml --ignore-not-found
```

## Overlay versus routed in practice

When you pick a CNI for production, ask whether the underlay can route Pod CIDRs without tunnels:

| Question | Overlay leaning | Routed leaning |
|---|---|---|
| Cloud gives you only instance IPs | VXLAN or Geneve between nodes | harder without extra routing |
| Datacenter BGP to top-of-rack | extra encap cost | advertise node Pod CIDRs |
| Encryption between nodes | some overlays include wireguard | often separate layer |
| kind local lab | kindnet routes on docker bridge | same idea at small scale |

The Kubernetes requirement stays the same: Pod IP reachability. kube-proxy and Services add another layer ([part 8](https://aitamer.news/posts/k8s-from-zero-08-services/)); DNS sits in `kube-system`. Debugging application traffic still starts with whether Pod A reaches Pod B's IP.

### Common CNI products at a glance

| CNI family | Data plane sketch | Policy support |
|---|---|---|
| kindnet / kind | bridge plus routes on docker bridge | limited in kind |
| Flannel | VXLAN or host-gw overlay | via Calico integration or none |
| Calico | BGP routed or VXLAN overlay | NetworkPolicy enforcement |
| Cilium | eBPF datapath, optional encapsulation | advanced policy and service mesh paths |
| Amazon VPC CNI | secondary IPs on ENIs | tied to AWS networking |

You do not install these in the lesson. When production picks one, read its IPAM and encap docs against the frame you practiced here.

### MTU and fragmentation

Overlays add header bytes. If Pod interfaces inherit 1500 MTU but VXLAN shrinks payload space, you may see TCP timeouts on large responses while small `ping` still works. CNIs often expose a configurable MTU or wire **jumbo frames** on the underlay. kind on docker rarely needs tuning; production tunnels do.

### IPv6 and dual-stack

Clusters can allocate **`spec.podCIDRs`** with IPv4 and IPv6 families. CNI ADD must program both when dual-stack is enabled. The lab uses IPv4 only; if your cloud enables dual-stack, repeat `ip -6 addr` inside Pods and workers.

## When it goes wrong

- **Pods Ready but ping fails.** Check `kubectl get pods -o wide` for IPs. Verify the CNI Pods in `kube-system` are healthy. On kind, `docker exec` into the node and confirm routes to the remote Pod CIDR exist.
- **Only works on one node.** A missing cross-node route or firewall rule between host IPs breaks the flat model. Compare `spec.podCIDR` on both nodes.
- **IP per Pod exhausted.** Small per-node CIDRs or IPAM leaks show up as sandbox errors in kubelet logs before the Pod becomes Ready.
- **Confusing Service IP with Pod IP.** `curl` to a ClusterIP never leaves kube-proxy's rules; test Pod IP first, then Service, then Ingress.
- **Replacing CNI on a live cluster.** Planned migration only; each node must drain and re-plumb interfaces. This lesson stays read-only on kindnet.
- **Hairpin Pod to own Pod IP through Service** fails while direct Pod IP works. kube-proxy hairpin and CNI are separate; test Pod IP first.
- **NetworkPolicy denies traffic but ping looked fine yesterday** Policy was applied after the test window; restart tests after policy changes.
- **Dual-stack DNS returns AAAA** while your app listens IPv4 only. Curl with `-4` or fix the Service `ipFamilyPolicy`.
- **Conntrack table full on busy nodes** Symptoms are random connection drops under load; sysctl tuning and reducing short-lived connections are outside CNI but show up as "network flakiness."

### Ordered debug checklist for Pod IP failures

1. **Pod status**: Ready, assigned `podIP`, correct node in `kubectl get pods -o wide`.
2. **CNI Pods** in `kube-system`: Running; logs without IPAM errors.
3. **Node Pod CIDR** on both nodes matches routes on both workers.
4. **Ping Pod IP** from another Pod (not Service IP).
5. **Underlay** between node host IPs (security groups, docker network, or VPC routes).
6. **Policy** objects that might drop traffic after CNI delivered packets.

Document findings at each step so you do not retest DNS when the failure is step 4.

### kube-proxy is not the CNI

When ClusterIP works but Pod IP does not, the break is almost always CNI or routes. When Pod IP works but ClusterIP does not, inspect kube-proxy mode, iptables or IPVS rules, or eBPF programs depending on your distribution. [Part 62](https://aitamer.news/posts/k8s-from-zero-62-services-under-the-hood/) continues upward on that stack.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Pod IP | `kubectl get pod -o wide` | `IP` column |
| Node for a Pod | `.spec.nodeName` | scheduling result |
| Node Pod CIDR | `kubectl get node -o jsonpath='{.spec.podCIDR}'` | per-node prefix |
| Ping Pod to Pod | `kubectl exec <pod> -- ping <other Pod IP>` | no NAT path |
| Routes on kind worker | `docker exec kind-worker ip route` | cross-node via host IP |
| Bridge and veth | `docker exec kind-worker bridge link` | CNI host side |
| CNI contract | ADD / DEL | kubelet calls plugin |
| kind default CNI | kindnet | bridge plus routes |
| Service path | part 8 | above Pod networking |
| CNI config path | `/etc/cni/net.d/` on node | plugin chain |
| TCP probe | `nc -vz <podIP> <port>` from netshoot | above ICMP |
| Neighbor table | `ip neigh show` on worker | underlay ARP |
| Multi-node kind | `kind create cluster` with workers | cross-node lab |

## Mental model checks

After the lab, answer from memory:

1. State the flat Pod network rule in one sentence without looking.
2. What CNI operations does the kubelet invoke on sandbox create and delete?
3. On one node, why do veth pairs attach to a bridge?
4. Cross-node, what does a route entry for a remote Pod CIDR contain?
5. If ping to Pod IP fails but ClusterIP curl works, which layer is suspicious?

Missed question 5 is the most common carryover into Service debugging in part 62.

## Sandbox and pause container note

The runtime creates a **pause** container that holds the network namespace. Application containers join it with `shareProcessNamespace` and network settings owned by the pause sandbox. CNI ADD runs once for that sandbox. When you `kubectl exec` into an app container, `ip addr` still reflects the shared namespace created at ADD time.

## Recording a minimal lab report

Platform on-call templates sometimes ask for four numbers: Pod A IP, Pod B IP, node names, and pass or fail on `ping`. Add route snippets from both workers when the test fails. Example table:

| Check | Result |
|---|---|
| net-a IP | 10.244.0.5 |
| net-b IP | 10.244.1.4 |
| Different nodes | yes |
| ping A to B | pass |
| remote CIDR route on worker1 | via 172.18.0.4 |

Filling that table once in practice beats rereading diagrams later.

## Relationship to cloud VPC networking

On AWS EKS, GCP GKE, and Azure AKS, the underlay is a cloud VPC. Overlay CNIs hide Pod CIDRs inside tunnels across subnets; VPC CNIs allocate secondary IPs from ENIs or use cloud routing features. The Kubernetes rule is unchanged: Pod IP to Pod IP without NAT. Cloud support tickets often ask whether routes for Pod CIDRs exist in the route tables or whether security groups allow node-to-node traffic on the encapsulation port. kind on docker is a toy underlay; the questions stay the same in production.

**Security groups and firewalls** sit below CNI. Successful `ping` between nodes on host IP but failed Pod IP cross-node traffic sometimes means the tunnel UDP port is blocked between workers even when SSH works. Capture which ports your chosen CNI documents for overlay mode before opening a firewall ticket.

## eBPF and kube-proxy evolution note

Newer clusters may run **eBPF**-based kube-proxy replacements (kube-proxy in IPVS or iptables mode remains common on kind). eBPF changes how Services load balance without removing the need for Pod CNI connectivity. When you read release notes about Dataplane v2 or Cilium kube-proxy replacement, separate "Service datapath changed" from "Pod interface creation changed."

## Hands-on extension: watch interfaces during Pod create

If you enjoy live debugging, open two terminals. Terminal one watches bridge links on a worker:

```bash rail=watch-bridge
docker exec kind-worker watch -n1 'bridge link 2>/dev/null | wc -l'
```

Terminal two creates a throwaway Pod and deletes it:

```bash rail=watch-pod-cycle
kubectl run hop --image=busybox:1.36 --restart=Never --command -- sleep 300
sleep 5
kubectl delete pod hop --wait=false
```

The link count should rise when the Pod starts and fall after DELETE runs CNI DEL. Missed cleanup after crashes leaves dangling veth ends and eventually exhausts Linux interface limits on stressed nodes.

## Policy awareness without enabling policy

Even when your CNI supports NetworkPolicy, an empty policy list means allow-all for most CNIs. Listing policies is a quick sanity check when connectivity changes after a platform upgrade:

```bash rail=list-policies
kubectl get networkpolicy -A
```

Non-empty output means someone started tightening east-west traffic; revisit whether your lab Pods carry required labels.

## Comparing symptoms on the node

| Symptom | Likely layer | First command |
|---|---|---|
| Pod stays ContainerCreating | CNI ADD or IPAM | `kubectl describe pod` events |
| Pod Running, no IP yet | API sync delay | wait; then `kubectl get -o wide` |
| Pod IP set, ping fails same node | bridge or veth | `bridge link` on worker |
| Pod IP set, ping fails cross-node only | routes or underlay firewall | `ip route` on both workers |
| Pod IP works, DNS name fails | CoreDNS or Service | `kubectl exec ... nslookup` |
| ClusterIP works, Pod IP fails | uncommon; recheck test | repeat ping with correct IP |

Carry this table in your cluster notebook. It steers new teammates away from restarting Deployments when routes are the actual fault.

## Control plane assignment of Pod CIDR

The controller manager allocates **`spec.podCIDR`** per node for many clusters. kubelets advertise readiness only after CNI is configured. If a new node joins without a Pod CIDR, no Pods schedule there. Cloud autoscaler documents sometimes mention that new nodes must receive CIDR slices before workloads land.

You can read overlapping assignments accidentally after network plugin migrations. Duplicate CIDRs produce mysterious ARP conflicts. When expanding clusters, verify uniqueness:

```bash rail=cidr-unique
kubectl get nodes -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{.spec.podCIDR}{"\n"}{end}' | sort -k2
```

Each row's CIDR should be disjoint.

## Sniffing traffic (optional, advanced)

`tcpdump` on a veth host interface shows ICMP between lab Pods. On kind:

```bash rail=tcpdump-veth
VH=$(docker exec kind-worker bridge link 2>/dev/null | awk 'NR==1{print $1; exit}')
docker exec kind-worker tcpdump -i "$VH" -c 5 icmp &
kubectl exec net-a -- ping -c 3 "$(kubectl get pod net-b -o jsonpath='{.status.podIP}')"
```

Stop tcpdump after the test. Packet capture on production nodes requires change approval; use sparingly and prefer managed network observability in production.

## Design review questions for new clusters

Ask before selecting a CNI vendor:

1. Does the underlay support routing Pod CIDRs without encapsulation?
2. Is NetworkPolicy enforcement required day one?
3. Will you need IPv6 or dual-stack within the cluster lifetime?
4. What MTU does the cloud VPC use on worker interfaces?
5. How will you prove Pod IP connectivity in acceptance tests?

The net-lab in this lesson is a miniature acceptance test you can script in CI with `kubectl exec` ping between DaemonSet Pods on every node pair.

## Bridge versus routed interface modes (terminology)

Documentation uses **cni0** bridge mode and **ipvlan l2/l3** modes in the same breath. Bridges dominate Linux lab clusters because they teach veth attachment clearly. ipvlan shares a parent interface with multiple logical Pod interfaces and can reduce MAC table pressure at large scale. Both can satisfy the flat network model when IPAM and routes cooperate. When a vendor diagram shows a parent NIC instead of a bridge, map its labels back to the same mental model: one IP per Pod, host plumbing forwards between Pod CIDR prefixes.

## Latency expectations

Same-node Pod pings often land below one millisecond. Cross-node pings over docker or VPC underlays are still sub-millisecond to a few milliseconds in healthy clusters. Latency spikes with CPU starvation or overlay encapsulation on congested links. Record baseline `ping` RTT during cluster bring-up so on-call comparisons have a reference.

## kind-specific footguns

- Renaming the kind cluster does not rename docker containers predictably; always `kind get nodes` before `docker exec`.
- Deleting the kind cluster without deleting lab YAML leaves no resources, but your kubeconfig context may point at a dead API server until you switch contexts.
- kind copies different CNI versions over time; bridge device names in screenshots may differ from your output without implying misconfiguration.

## Final lab checklist

- [ ] `net-a` and `net-b` Ready with IPs
- [ ] Pod IPs noted in a table
- [ ] Ping A to B succeeds
- [ ] `spec.podCIDR` matches worker routes for remote prefix
- [ ] Bridge or veth visible on worker
- [ ] Optional: multi-node workers used for cross-node proof
- [ ] `kubectl delete -f net-lab.yaml` cleanup

Tick each box in your notes before moving to Services troubleshooting in part 62. Save one successful `ping` transcript and one `ip route` dump in your personal runbook; live examples beat generic diagrams when you debug at 2 a.m.

## Glossary (quick)

- **Underlay**: node-to-node network that carries encapsulated or routed Pod traffic.
- **Overlay**: tunnel that hides Pod CIDR reachability details from the underlay.
- **Sandbox**: pause container network namespace shared by Pod containers.
- **Flat network**: no NAT on the Pod IP path between Pods.
- **IPAM**: plugin that chooses which address a Pod receives.

When teammates say "the network is broken," ask whether they mean the cluster DNS name, the load balancer VIP, the Service ClusterIP, or the Pod IP. This lesson defends only the last item. Clarity in chat alone prevents duplicated captures and rolling restarts that never touch the CNI layer.

## Recap

- Kubernetes expects a **flat Pod network**: every Pod IP is reachable from every other Pod without NAT.
- The **CNI** plugin handles ADD and DEL: veth, address, routes, and optionally tunnels.
- On one node, **veth** pairs and a **bridge** connect Pod netns to the host stack.
- Across nodes, **routes** send remote Pod CIDRs to peer host IPs; **overlay** or **routed** CNIs differ in whether packets are encapsulated on the underlay.
- **IPAM** and **CNI config** on the node explain ContainerCreating failures before images mislead you.
- **Debug order** is Pod IP reachability, then kube-proxy and DNS, then Ingress URLs.
- **Multi-node** kind shows cross-node routes; single-node clusters only prove same-node bridges.

Remove net-lab Pods when finished. Leave kindnet untouched; swapping CNIs is out of scope for this part. Part 62 continues up the stack to Service endpoints and kube-proxy behavior you deferred here.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "ctx-ns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Set default namespace to k8s-from-zero for net-lab Pods."
      - token: "config"
        text: "Modify kubeconfig current context."
```

```rail
id: "apply-net-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Apply net-lab.yaml and wait for Ready."
      - token: "wait"
        text: "Block until both Pods report Ready condition."
      - token: "wide"
        text: "Show Pod IP and node placement."
```

```rail
id: "ping-pod-to-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "exec"
        text: "Run a command in a container of a Pod."
      - token: "net-a"
        text: "The first lab Pod on its scheduled node."
      - token: "ping"
        text: "Busybox ping to another Pod IP; tests the CNI data plane without Services."
      - token: "jsonpath"
        text: "Read podIP fields into shell variables for the ping target."
```

```rail
id: "node-for-net-a"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "jsonpath"
        text: "Read spec.nodeName for the node hosting net-a."
      - token: "wide"
        text: "Node internal IP maps to kind docker container address."
```

```rail
id: "kind-nodes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "kind CLI listing docker containers acting as Kubernetes nodes."
      - token: "get"
        text: "List node container names to pick docker exec target."
```

```rail
id: "inspect-cni-bridge"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "kind nodes are containers on the Docker host."
      - token: "exec"
        text: "Run a command in the node container as root for host network namespace tools."
      - token: "ip"
        text: "iproute2; shows routes and interfaces the CNI configured on the worker."
      - token: "route"
        text: "IPv4 routing table; remote Pod CIDRs should point at the peer node's host address."
      - token: "bridge"
        text: "List veth interfaces attached to the CNI bridge."
```

```rail
id: "node-podcidr"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "nodes"
        text: "Node objects carry spec.podCIDR for each worker's allocatable Pod addresses."
      - token: "-o"
        text: "custom-columns prints PodCIDR and internal IP for comparison with docker exec routes."
```

```rail
id: "pod-ip-addr"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Exec into Pod network namespace view via container."
      - token: "ip"
        text: "Show eth0 address and default route inside the Pod."
```

```rail
id: "cni-config"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "Read CNI configuration dropped by kubelet on the node."
      - token: "cat"
        text: "Print plugin chain and IPAM stanza from conflist JSON."
```

```rail
id: "kind-multinode"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kind"
        text: "Create a three-node cluster for cross-node Pod networking labs."
      - token: "worker"
        text: "Two workers let anti-affinity spread net-lab Pods."
```

```rail
id: "cleanup-net-lab"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Delete net-lab Pods when finished inspecting routes."
```

```rail
id: "netshoot-tcp"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nc"
        text: "TCP connect test from netshoot; expected fail when no listener on port 80."
```

```rail
id: "pod-dns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cat"
        text: "Print resolv.conf generated for the Pod sandbox."
```

```rail
id: "neighbor-table"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ip"
        text: "Neighbor and forwarding database entries on the worker."
```

```rail
id: "debug-netshoot"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Ephemeral debug container sharing net-a network namespace."
      - token: "traceroute"
        text: "Optional path probe; lesson tolerates failure without Service DNS."
```

```rail
id: "list-policies"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "List NetworkPolicy objects that may block traffic after CNI delivers packets."
```

```rail
id: "cidr-unique"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "jsonpath"
        text: "Print each node name and podCIDR for overlap review."
```

```rail
id: "watch-bridge"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "watch"
        text: "Periodic bridge link count while Pods start and stop."
```

```rail
id: "watch-pod-cycle"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "Create and delete a throwaway Pod to observe CNI ADD and DEL."
```

```rail
id: "tcpdump-veth"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "tcpdump"
        text: "Optional packet capture on a veth host interface during lab ping."
```