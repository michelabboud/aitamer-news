---
title: "Kubernetes from Zero, part 54: bare metal Kubernetes"
description: "Add MetalLB for LoadBalancer Services, a kube-vip control plane address, and a storage plan when no cloud CSI is present."
pubDate: "2027-01-04T22:00:00Z"
specimen: 1930
series: k8s-from-zero
series_order: 54
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - bare-metal
  - metallb
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-54-bare-metal-kubernetes-50bd263a.jpg
heroAlt: "Three slate-blue paper server blocks with coral ports stand on kraft, a cream router with four holes linked by a coral ribbon to the first server, a navy tray of three blank cream cards above, and a large kraft ship's wheel at the right."
author: desk-bot
lessonKit:
  id: k8s-54
wildness:
  rating: 2
  verified: "MetalLB 0.16.2, kube-vip, and kubeadm HA docs opened 23 Dec 2026; no cluster built"
  claimed: "L2 versus BGP, VIP leader election, and kubeadm endpoint notes from those docs"
verdict: "On machines you own, you supply the LoadBalancer, the API VIP, and the disks. MetalLB and kube-vip cover the first two; storage still needs a plan."
sources:
  - title: "MetalLB concepts"
    url: https://metallb.universe.tf/concepts/
  - title: "MetalLB installation"
    url: https://metallb.universe.tf/installation/
  - title: "MetalLB configuration"
    url: https://metallb.universe.tf/configuration/
  - title: "MetalLB v0.16.2"
    url: https://github.com/metallb/metallb/releases/tag/v0.16.2
  - title: "kube-vip architecture"
    url: https://kube-vip.io/docs/about/architecture/
  - title: "kube-vip static pods"
    url: https://kube-vip.io/docs/installation/static/
  - title: "kube-vip DaemonSet"
    url: https://kube-vip.io/docs/installation/daemonset/
  - title: "Creating highly available clusters with kubeadm"
    url: https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/
  - title: "K3s networking services"
    url: https://docs.k3s.io/networking/networking-services
  - title: "Kubernetes from Zero, part 53: k3s and the edge"
    url: https://aitamer.news/posts/k8s-from-zero-53-k3s-and-the-edge/
  - title: "Kubernetes from Zero, part 32: a kubeadm cluster"
    url: https://aitamer.news/posts/k8s-from-zero-32-kubeadm-cluster/
---

GKE, EKS, and AKS hand you a LoadBalancer, a disk CSI driver, and a stable API endpoint. A cluster on machines you own does not. [Part 53](https://aitamer.news/posts/k8s-from-zero-53-k3s-and-the-edge/) used k3s ServiceLB and local-path storage, which are enough for a lab. A bare-metal or VM cluster that must look like a cloud cluster needs replacements for those cloud pieces.

This lesson builds no cluster. The MetalLB, kube-vip, kubeadm, and k3s pages cited here were opened on 23 December 2026. MetalLB `v0.16.2` was the latest GitHub release, published 4 November 2026. Commands are reference commands. Outputs are illustrative.

## What you will build

1. A list of cloud features you must replace on bare metal.
2. A MetalLB plan: address pool, then Layer 2 or BGP announcement.
3. A control plane VIP plan with kube-vip or another load balancer.
4. A storage note: local disks are not replicated disks.

![Cloud clusters provide LoadBalancer, CSI disks, and a managed API endpoint; bare metal must supply those.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/missing-cloud-pieces.svg)

## What the cloud was doing

On a managed cluster, a Service of type `LoadBalancer` asks the cloud for an address and a forwarding rule. A PersistentVolumeClaim can ask a CSI driver for a disk. The API server sits behind a provider endpoint.

On bare metal:

- Kubernetes still accepts a `LoadBalancer` Service. Without a controller, the Service stays pending.
- A PersistentVolumeClaim stays pending until a provisioner exists.
- Several API servers need one address that kubelets and kubectl can keep using when one control plane node dies.

k3s fills the first gap with ServiceLB, which binds host ports. That works until two Services want the same port, or until you need an address that is not a node IP. MetalLB is the usual next step. Disable k3s ServiceLB first, as the k3s networking page requires.

## MetalLB: allocate, then announce

[MetalLB concepts](https://metallb.universe.tf/concepts/) split the job in two.

**Address allocation.** You give MetalLB pools of addresses you already own. On a LAN those can be RFC1918 addresses. In a colocation hall they may be a leased range. MetalLB never invents addresses.

**External announcement.** After a Service receives an address, the rest of the network must learn where that address lives.

- **Layer 2** uses ARP for IPv4 and NDP for IPv6. One node owns the Service IP and answers for it. From the LAN, that machine appears to hold extra addresses.
- **BGP** peers with routers you control. More than one node can attract traffic, and BGP policy can steer it.

Layer 2 is the usual lab choice. BGP needs routers that speak BGP with the cluster.

![MetalLB allocates from a pool, then announces with Layer 2 or BGP.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/metallb-l2-bgp.svg)

## Install MetalLB

The [installation](https://metallb.universe.tf/installation/) page supports manifests, Kustomize, and Helm. For a pinned native manifest:

```bash rail=install-metallb
kubectl apply -f https://raw.githubusercontent.com/metallb/metallb/v0.16.2/config/manifests/metallb-native.yaml
```

That URL is the native BGP implementation, which the page describes as suitable for Layer 2 or simple BGP. FRR-K8s mode is the recommended BGP backend when you need BFD, IPv6 BGP, or extra FRR configuration. The Helm chart defaults to FRR-K8s mode.

If kube-proxy runs in IPVS mode, MetalLB asks you to set `strictARP: true` in the kube-proxy ConfigMap.

The install creates the `metallb-system` namespace, a controller Deployment, and a speaker DaemonSet. It does not create an address pool. MetalLB stays idle until you add configuration.

A minimal Layer 2 pool, using documentation addresses, looks like this:

```yaml
apiVersion: metallb.io/v1beta1
kind: IPAddressPool
metadata:
  name: lab-pool
  namespace: metallb-system
spec:
  addresses:
    - 192.0.2.80-192.0.2.90
---
apiVersion: metallb.io/v1beta1
kind: L2Advertisement
metadata:
  name: lab-l2
  namespace: metallb-system
spec:
  ipAddressPools:
    - lab-pool
```

`192.0.2.0/24` is TEST-NET-1, reserved for documentation. Replace it with addresses that exist on your LAN. After the pool exists, a `LoadBalancer` Service should receive an address from that range.

```bash rail=check-lb
kubectl get svc
kubectl get pods -n metallb-system
```

**Illustrative output:**

```text
NAME         TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)
web          LoadBalancer   10.43.12.8     192.0.2.80    80:31234/TCP
```

If kube-proxy is in IPVS mode and `EXTERNAL-IP` stays pending, check `strictARP`. If the address appears and the LAN cannot reach it, check that the speaker Pods are running and that the pool sits on the same Layer 2 network as the clients.

## Control plane VIP

The [kubeadm HA](https://kubernetes.io/docs/setup/production-environment/tools/kubeadm/high-availability/) page asks for a load balancer in front of the API servers. `kubeadm init` takes `--control-plane-endpoint` with that address and port. The endpoint must stay the same for every later join. [Part 32](https://aitamer.news/posts/k8s-from-zero-32-kubeadm-cluster/) built a single control plane; HA adds this shared address.

[kube-vip](https://kube-vip.io/docs/about/architecture/) can advertise a virtual IP with ARP or BGP. In ARP mode it elects a leader that holds the VIP. When the leader changes, clients may keep the old ARP mapping until it expires, often within about 30 seconds, unless gratuitous ARP is enabled.

For kubeadm, kube-vip is usually a static Pod, because the VIP must exist while the first control plane comes up. The [static Pod](https://kube-vip.io/docs/installation/static/) page generates a manifest, then runs `kubeadm init --control-plane-endpoint` with that VIP.

For k3s, the cluster can start without the VIP. The [DaemonSet](https://kube-vip.io/docs/installation/daemonset/) page then adds kube-vip on the control plane nodes, after the API server certificate includes the VIP as a SAN if clients will use that address.

![A VIP or load balancer in front of three API servers.](/diagrams/k8s-from-zero-54-bare-metal-kubernetes/control-plane-vip.svg)

kube-vip can also advertise Service addresses. On a cluster that already runs MetalLB, pick one Service LoadBalancer implementation and stay with it.

## Storage without a cloud CSI

local-path on k3s stores volumes on one node. That is fine for caches and labs. A database that must survive a node loss needs replication, snapshots, and a restore test. Those features come from a CSI driver you choose and operate. This lesson does not pick a vendor. The operational rule is the same either way: a PersistentVolumeClaim is a request, and something in the cluster must know how to satisfy it.

Before production data lands:

1. Confirm a default StorageClass exists: `kubectl get storageclass`.
2. Create a test claim and a Pod that mounts it.
3. Delete the Pod, remount the claim, and confirm the data is still there.
4. Write down how you would restore that volume onto a replacement node.

## IPVS and strict ARP

MetalLB Layer 2 answers ARP for the Service address. kube-proxy in IPVS mode can also answer ARP unless strict ARP is on. The MetalLB install page gives a ConfigMap edit for `kube-proxy` in `kube-system`:

```yaml
apiVersion: kubeproxy.config.k8s.io/v1alpha1
kind: KubeProxyConfiguration
mode: "ipvs"
ipvs:
  strictARP: true
```

If your cluster uses the default iptables mode, skip that change. If you switch kube-proxy to IPVS later, revisit MetalLB before you declare the load balancer broken.

## Speaker placement

The speaker DaemonSet needs permission to send ARP, NDP, or BGP. On a cluster that enforces Pod Security admission, the MetalLB namespace must allow privileged Pods. The install page shows the three `pod-security.kubernetes.io` labels set to `privileged`. Without those labels, speakers may fail to start, and Services stay pending even though the controller is running.

Keep speakers on nodes that share the client LAN when you use Layer 2. A speaker on a node in another subnet cannot answer ARP for clients on the first subnet.

## BGP in one paragraph

Layer 2 needs a shared LAN. When clients sit behind routers, or when you want more than one node to attract Service traffic, MetalLB can speak BGP. You create a `BGPPeer` for each router, with your AS number, the router AS number, and the router address. You then create a `BGPAdvertisement` that names the address pool. The configuration page marks `BGPPeer` `v1beta1` as deprecated and asks you to use `v1beta2`. FRR-K8s mode is the recommended BGP backend on current MetalLB. BGP is a network-team change: the routers must accept the session. Do not enable it on a lab LAN that has no BGP router.

## kubeadm reminder

A kubeadm cluster on VMs or hardware still needs a CNI after `kubeadm init`, as part 32 showed. HA adds the load balancer and extra control plane joins. Stacked etcd puts etcd on the control plane nodes. External etcd uses separate machines. Both topologies still need the shared API endpoint.

## A lab sequence

On a cluster you control, the order that avoids most fights is:

1. Build the cluster and install a CNI if the installer did not.
2. Confirm CoreDNS and a default StorageClass.
3. Disable any built-in ServiceLB that would compete with MetalLB.
4. Install MetalLB, then create the pool and advertisement.
5. Create a test LoadBalancer Service and curl the assigned address from a LAN client.
6. Only then put a real Ingress or application on that address.

If step 5 fails, do not add BGP, kube-vip, and a new CSI in the same afternoon. Fix address allocation first. A pending Service is a MetalLB or ServiceLB problem. An address that does not answer is an announcement or firewall problem.

## Try it: replacement table

1. Write three rows: LoadBalancer, API endpoint, disks.
2. For a k3s lab, fill the default: ServiceLB, the server address, local-path.
3. For a bare-metal production sketch, fill MetalLB, kube-vip or another load balancer, and the CSI you would evaluate.
4. Circle the address range you actually own. Do not copy the TEST-NET example onto a live LAN.

## When it goes wrong

- **LoadBalancer stays pending:** no MetalLB pool, or ServiceLB and MetalLB both disabled, or kube-proxy IPVS without strict ARP.
- **Address assigned, traffic fails:** Layer 2 clients are on another subnet, or the speaker cannot answer ARP.
- **Two controllers fight:** k3s ServiceLB still enabled while MetalLB is installed.
- **kubeadm join fails after the first node:** `--control-plane-endpoint` does not match the VIP, or the VIP is not answering on 6443.
- **PVC pending:** no StorageClass, or the provisioner cannot write to the node path.

## Cheat sheet

| Task | Command or object |
|---|---|
| Install MetalLB native | manifest `v0.16.2` `metallb-native.yaml` |
| Give addresses | `IPAddressPool` plus `L2Advertisement` or BGP config |
| k3s with MetalLB | `--disable=servicelb` |
| kubeadm HA endpoint | `--control-plane-endpoint VIP:6443` |
| Check claims | `kubectl get storageclass` and `kubectl get pvc` |

## Recap

- Bare metal leaves LoadBalancer, API HA, and disks to you.
- MetalLB allocates from pools you own, then announces with Layer 2 or BGP.
- kube-vip or another load balancer gives kubeadm HA a stable API address.
- local-path is node-local storage. Durable data needs a replication and restore plan.

*MetalLB documentation excerpts follow metallb.universe.tf. kube-vip documentation excerpts follow kube-vip.io. Kubernetes documentation is © The Kubernetes Authors, licensed under CC BY 4.0. Kubernetes is a trademark of the Linux Foundation. aitamer.news is not affiliated with those projects.*

```rail
id: "install-metallb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f"
        text: "Apply the MetalLB install manifest."
      - token: "https://raw.githubusercontent.com/metallb/metallb/v0.16.2/config/manifests/metallb-native.yaml"
        text: "Pinned MetalLB v0.16.2 native manifest from the installation page."
  - kind: "link"
    label: "MetalLB installation"
    href: "https://metallb.universe.tf/installation/"
```

```rail
id: "check-lb"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get svc"
        text: "See whether the LoadBalancer Service received an EXTERNAL-IP."
      - token: "kubectl get pods -n metallb-system"
        text: "Confirm the MetalLB controller and speakers are running."
```
