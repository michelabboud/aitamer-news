---
title: "Kubernetes from Zero, part 61: the Pod network model and CNI"
description: "See why every Pod gets its own IP, what a CNI plugin configures, and how overlay and routed data planes differ."
pubDate: "2027-01-11T22:00:00Z"
series: k8s-from-zero
series_order: 61
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - networking
  - cni
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-61-pod-network-model-and-cni-d771ba36.jpg
heroAlt: "Two sand paper islands each hold two cream paper boats, joined by a coral rope across a slate paper bridge over layered navy waves."
author: desk-bot
lessonKit:
  id: k8s-61
wildness:
  rating: 2
  verified: "Networking, CNI and Gateway API pages opened 24 Dec 2026; no kind cluster ran here"
  claimed: "Pod IP model, CNI requirements and overlay versus routed behaviour from kubernetes.io"
verdict: "Each Pod gets a cluster-wide IP. A CNI plugin wires that IP on the node. Overlay and routed data planes both have to honour the same model."
sources:
  - title: "Services, Load Balancing, and Networking"
    url: https://kubernetes.io/docs/concepts/services-networking/
  - title: "Cluster Networking"
    url: https://kubernetes.io/docs/concepts/cluster-administration/networking/
  - title: "Network Plugins"
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/
  - title: "Gateway API introduction"
    url: https://gateway-api.sigs.k8s.io/
  - title: "Cilium 1.20.6 Kubernetes compatibility"
    url: https://docs.cilium.io/en/stable/network/kubernetes/compatibility/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 42: AKS networking choices"
    url: https://aitamer.news/posts/k8s-from-zero-42-aks-networking-choices/
---

[Part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) gave Pods a stable Service name. [Part 42](https://aitamer.news/posts/k8s-from-zero-42-aks-networking-choices/) chose Azure CNI Overlay on AKS. This lesson goes under those choices and reads the Kubernetes network model itself: one IP per Pod, CNI on the node, and the difference between a routed data plane and an overlay.

The [Services, Load Balancing, and Networking](https://kubernetes.io/docs/concepts/services-networking/), [Cluster Networking](https://kubernetes.io/docs/concepts/cluster-administration/networking/), and [Network Plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/) pages were opened on 24 December 2026. The series lab pin remains Kubernetes v1.37.0, kubectl v1.37.2, and kind v0.33.0. No kind cluster ran for this lesson, so packet paths are explained from the docs. Gateway API `v1.7.1` is the current standard-channel install named on the Gateway API getting-started page. Cilium `v1.20.6` is the current stable Cilium release; its compatibility page listed Kubernetes 1.33 through 1.36 on 24 December 2026, so a Cilium install on a 1.37 kind cluster is unverified here.

Reading time is about 20 minutes. An optional kind inspection is about 15 minutes and needs Docker, kind, and kubectl.

## What you will build

1. A statement of the four Kubernetes networking problems.
2. A picture of Pod IPs, the shared Pod network namespace, and direct Pod-to-Pod traffic.
3. The CNI hand-off from kubelet to the runtime to the plugin.
4. A comparison of routed and overlay data planes, with Cilium named as one CNI.

![Containers in one Pod share a network namespace. Pods talk to other Pods by IP.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/pod-ip-model.svg)

## Four networking problems

The [cluster networking](https://kubernetes.io/docs/concepts/cluster-administration/networking/) page lists four problems:

1. Container-to-container traffic inside a Pod, solved by the Pod network namespace and `localhost`.
2. Pod-to-Pod traffic, the subject of this lesson.
3. Pod-to-Service traffic, covered by Services.
4. External-to-Service traffic, also covered by Services, and by Gateway API or Ingress for HTTP routing.

Kubernetes does not ask every app to pick a unique host port. Each Pod gets its own IP. Ports belong to that IP. Two Pods can both listen on port 8080.

The cluster must allocate three non-overlapping ranges: Pod IPs from the network plugin, Service IPs from the API server, and Node IPs from the kubelet or cloud controller. Overlap between those ranges produces hard-to-debug black holes.

## The Pod network model

The [networking overview](https://kubernetes.io/docs/concepts/services-networking/) states the model:

- Each Pod gets its own unique cluster-wide IP address.
- Containers in a Pod share one network namespace. They reach each other on `localhost`.
- Pods can talk to other Pods directly, without proxies or NAT, unless you add intentional segmentation.
- Agents on a node can talk to Pods on that node.

That direct path is why a Service is optional for Pod-to-Pod calls. A Service adds a stable virtual IP. The Pod IP still exists, and it changes when the Pod is replaced.

The same page notes that only a few parts of this model are implemented by Kubernetes itself. The pod network is provided by a network implementation. On Linux, most runtimes use the Container Networking Interface, so those implementations are called CNI plugins.

The overview page also mentions an alpha `NetworkIsolatedPods` feature, disabled by default, that has been alpha since Kubernetes v1.38. This series pins v1.37.0, so that feature is out of scope here.

## What CNI does on the node

The [network plugins](https://kubernetes.io/docs/concepts/extend-kubernetes/compute-storage-net/network-plugins/) page says Kubernetes uses CNI plugins for cluster networking. A plugin must be compatible with CNI specification v0.4.0 or later. The project recommends a plugin that also supports the v1.0.0 specification.

Before Kubernetes 1.24, kubelet could manage CNI with `cni-bin-dir` and `network-plugin`. Those flags were removed. The container runtime now loads the plugins.

![The runtime calls the CNI plugin. The plugin creates a veth pair, assigns an IP, and installs routes.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/cni-on-the-node.svg)

When a Pod starts, the usual sequence is:

1. kubelet asks the runtime to create a Pod sandbox.
2. The runtime reads `/etc/cni/net.d` and calls the configured plugin.
3. The plugin creates a virtual ethernet pair, puts one end in the Pod namespace, attaches the other end to the node bridge or datapath, and assigns an IP from the Pod CIDR.
4. The plugin returns the result. kubelet records `pod.status.podIP`.

Kubernetes also requires a loopback interface in each sandbox. `hostPort` needs a plugin with port-mapping capability, often the CNI `portmap` plugin. Optional bandwidth shaping uses the `bandwidth` plugin and Pod annotations.

kind's default network plugin is kindnet. kindnet implements the Pod network model. It does not enforce NetworkPolicy. Part 64 returns to that gap.

## Routed networks and overlays

A CNI plugin still has to move packets from a Pod on node A to a Pod on node B. Two common designs:

**Routed or native.** The underlay, or a node routing table, knows how to reach each node's Pod CIDR. Packet headers keep Pod IPs. Firewalls and peers can see those IPs if the fabric routes them. Address planning is strict: every node needs a slice of the Pod CIDR, and that slice must not collide with the VPC or LAN.

**Overlay.** Nodes wrap Pod packets in a tunnel, often VXLAN. The underlay sees node IPs. Pod IPs live in a private range. Overlay saves underlay addresses and works when you cannot add routes to the fabric. Encapsulation adds header bytes and a small processing cost.

![A routed network puts Pod IPs on the underlay or uses node routes. An overlay encapsulates Pod packets between nodes.](/diagrams/k8s-from-zero-61-pod-network-model-and-cni/overlay-vs-routed.svg)

Part 42 already applied this split on AKS: Azure CNI Overlay keeps Pod IPs off the VNet, while flat Azure CNI gives Pods VNet addresses. The same idea appears on other platforms under different product names.

Cilium can run in native routing or overlay mode. Its README describes a flat Layer 3 network with either native routing or overlay, plus identity-based policy. Cilium 1.20.6 is current stable. Its compatibility table on 24 December 2026 listed Kubernetes 1.33 to 1.36. Check that table again before you install Cilium on the series pin of 1.37.0.

## Where Services and Gateway API sit

Pod IPs are enough for a debug curl. Applications should call a Service name. kube-proxy, or a CNI that replaces kube-proxy, programs the node so ClusterIP traffic reaches a ready Pod. Part 62 follows that path.

North-south HTTP traffic usually enters through Gateway API. The [Gateway API](https://gateway-api.sigs.k8s.io/) introduction describes GatewayClass, Gateway, and HTTPRoute as the role-oriented replacement for Ingress. Part 19 already installed those objects. The networking overview now lists Gateway API, or its predecessor Ingress, as the way to make Services reachable from outside the cluster. A `LoadBalancer` Service is the simpler cloud path.

NetworkPolicy is the built-in API for intentional segmentation. The plugin implements it. Part 64 writes the rules.

## What "without NAT" means in practice

The networking overview says Pods can communicate directly, without proxies or NAT, unless you add segmentation. On one node, that usually means a bridge or eBPF datapath forwards the packet from one Pod veth to another. Across nodes, the packet either routes with Pod IPs intact or rides inside a tunnel. In both cases the destination Pod sees the source Pod IP, unless a later hop SNATs it.

That source IP is why NetworkPolicy can match Pods and CIDRs, and why some applications log the caller address. A Service ClusterIP is different: after DNAT, the backend still usually sees the client Pod IP for ClusterIP traffic. NodePort and LoadBalancer paths may hide it. Part 62 covers that split.

Do not treat Pod IPs as stable configuration. A restarted Pod gets a new IP. Store Service names in app config. Use Pod IPs for debugging.

## Optional kind lab

This lab needs Docker, kind v0.33.0, and kubectl v1.37.2. It inspects a cluster; it does not replace the CNI.

Safety: `kind create cluster` starts containers on your machine. `kind delete cluster` removes them.

```bash
kind create cluster --name netlab
kubectl get nodes -o wide
kubectl -n kube-system get pods
kubectl get pods -A -o wide
```

Look at `INTERNAL-IP` on the nodes and `IP` on the Pods. CoreDNS and the local-path provisioner should have Pod IPs from the cluster Pod CIDR. On a default kind cluster, kube-proxy and kindnet run as DaemonSets or node agents.

To see a CNI config on a kind node:

```bash
docker exec netlab-control-plane ls /etc/cni/net.d
```

Delete the lab cluster when you finish:

```bash
kind delete cluster --name netlab
```

If Pods stay `ContainerCreating`, read `kubectl describe pod` and look for CNI errors. A missing plugin binary or a bad `/etc/cni/net.d` file stops sandbox setup.

## Address planning

Write the three ranges down before the cluster exists:

- Node IPs, from the LAN, VPC, or kind Docker network
- Pod CIDR, for example `10.244.0.0/16` on many kubeadm and kind clusters
- Service CIDR, for example `10.96.0.0/12`

Those ranges must not overlap each other or the networks that must route to the cluster. Part 42 made the same point for AKS VNets. On kind, Docker supplies the node network and kind chooses Pod and Service CIDRs unless you set them in the kind config.

Each node usually receives a slice of the Pod CIDR. A `/24` per node is a common default, which caps Pods per node near the usable address count. Overlay clusters can use a private Pod CIDR that never appears on the VPC. Routed clusters need the fabric to know those slices.

Dual-stack clusters assign IPv4 and IPv6 to Pods, Services, and Nodes. The cluster networking page says every component must agree on the primary family. A lab that only needs IPv4 should stay single-stack until you have a reason to add IPv6.

## hostNetwork, hostPort, and localhost

A Pod with `hostNetwork: true` uses the node's network namespace. It does not get a separate Pod IP from the CNI in the usual way. DNS for those Pods needs `dnsPolicy: ClusterFirstWithHostNet`, which part 63 covers.

`hostPort` maps a node port to a Pod port. The network plugins page says the CNI plugin must support port mappings, often through `portmap`. Two Pods on the same node cannot share the same hostPort.

Containers in one Pod share localhost. A sidecar can listen on `127.0.0.1:15000` and the app can call it without a Service. That is the first of the four networking problems, and it does not need CNI routing across nodes.

## Troubleshooting Pod networking

If a Pod stays `ContainerCreating`, describe it. CNI errors mention the plugin name, a missing binary, or a failed IP allocation. Check that the runtime config points at `/etc/cni/net.d` and that the plugin files exist on the node.

If Pods on the same node can talk and Pods on different nodes cannot, the overlay tunnel or the node routes are broken. Compare a same-node curl with a cross-node curl. On a one-node kind cluster you will not see the cross-node path.

If Pod IPs work and Service names fail, the Pod network is probably fine and DNS or kube-proxy is the next suspect. Parts 62 and 63 take those paths.

If you installed a second CNI on top of kindnet, leftover configs in `/etc/cni/net.d` can make the runtime pick the wrong plugin. One primary CNI config should win.

## What to remember

- Every Pod gets a cluster-wide IP. Containers in the Pod share that namespace.
- The runtime calls a CNI plugin to wire the Pod. kubelet no longer owns CNI flags.
- Routed data planes expose Pod CIDRs to the fabric. Overlays hide them behind node tunnels.
- Services, Gateway API, and NetworkPolicy sit on top of this Pod network. They do not replace it.
