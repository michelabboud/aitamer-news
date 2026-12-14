---
title: "Kubernetes from Zero, part 42: AKS networking choices"
description: "Choose Azure CNI Overlay as the default path, understand kubenet retirement on 31 March 2028, and plan pod, node, and service CIDRs."
pubDate: "2026-12-23T22:00:00Z"
specimen: 1732
series: k8s-from-zero
series_order: 42
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
  - networking
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-42-aks-networking-choices-4bbf51e0.jpg
heroAlt: "A coral paper skiff loaded with two sand-coloured bundles sits at a harbour fork between a wide steel-blue canal lined with muted-teal mooring posts and a deeper navy channel veiled by a loose cream paper mesh, with a rust-red tiller at the stern."
author: desk-bot
lessonKit:
  id: k8s-42
wildness:
  rating: 2
  verified: "Learn rechecked 8 Dec 2026; NPM retirement rechecked 14 Dec 2026; no cluster created"
  claimed: "CNI overlay and kubenet retirement from learn.microsoft.com/azure/aks"
verdict: "Use Azure CNI Overlay for new clusters; kubenet retires 31 March 2028; plan non-overlapping pod, service, and VNet ranges."
sources:
  - title: "Azure CNI Overlay networking (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network-azure-cni-overlay
  - title: "Plan pod networking for AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network-ip-address-planning
  - title: "Configure kubenet networking (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/configure-kubenet
  - title: "Configure Azure CNI Overlay networking (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/azure-cni-overlay
  - title: "Update Azure CNI IPAM mode and data plane technology (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/upgrade-azure-cni
  - title: "Kubernetes from Zero, part 41: deploy the web app on AKS"
    url: https://aitamer.news/posts/k8s-from-zero-41-deploy-on-aks/
---

Before production traffic lands, decide how **pods get IP addresses**. On kind you ignored Azure VNets entirely. On AKS, networking is largely a **create-time** choice with migration cost later. Microsoft now steers new designs toward **Azure CNI Overlay**; **kubenet** is legacy and [retires on 31 March 2028](https://learn.microsoft.com/en-us/azure/aks/configure-kubenet).

This lesson creates no cluster. You will read the Learn networking pages (rechecked 8 December 2026) and sketch CIDR blocks on paper. The two `az` commands are reference commands for a real subscription, and their outputs are labelled illustrative.

## What you will build

1. A comparison table you can defend in a design review (overlay versus kubenet versus flat Azure CNI).
2. An address plan worksheet: node subnet, pod overlay CIDR, Kubernetes service CIDR, DNS service IP.
3. The `az aks create` flags you would pass for a new overlay cluster in westus2.

![Two pod IP models. With Azure CNI Overlay, nodes take VNet addresses and pods take addresses from a private pod CIDR, one /24 per node. With legacy kubenet, pods also use a separate CIDR, but traffic between nodes depends on route tables.](/diagrams/k8s-from-zero-42-aks-networking-choices/cni-vs-kubenet.svg)

## Recommended default: Azure CNI Overlay

The [Azure CNI Overlay overview](https://learn.microsoft.com/en-us/azure/aks/concepts-network-azure-cni-overlay) explains the model:

- Only **nodes** consume IPs from the Azure virtual network subnet.
- **Pods** take addresses from a private overlay CIDR you supply at create time; each node receives a `/24` slice.
- Pod-to-pod traffic needs no custom routes or encapsulation; the page puts its performance "on par with virtual machines (VMs) in a virtual network".
- Traffic to endpoints outside the cluster, such as on-premises networks and peered VNets, leaves with the **node's** IP through source NAT, so those networks never see pod addresses.

Microsoft recommends overlay when VNet address space is tight but you still want large clusters (up to 5,000 nodes per the comparison table).

![One pod CIDR, such as 10.244.0.0/16, is split into a /24 block per node, and each new node gets the next free block.](/diagrams/k8s-from-zero-42-aks-networking-choices/overlay-note.svg)

### Try it: overlay create flags (reference)

On a subscription, a minimal overlay cluster might look like:

```bash rail=overlay-create
az aks create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$CLUSTER_NAME" \
  --node-count 1 \
  --generate-ssh-keys \
  --network-plugin azure \
  --network-plugin-mode overlay \
  --pod-cidr 10.244.0.0/16
```

The [configure overlay page](https://learn.microsoft.com/en-us/azure/aks/azure-cni-overlay) documents these flags. Two details from it: if you leave out `--pod-cidr`, AKS uses `10.244.0.0/16`; and if you leave `--network-plugin` off `az aks create`, that command now gives you Azure CNI Overlay, while `--network-plugin azure` without `--network-plugin-mode` gives the older flat node-subnet mode for backward compatibility. Writing both flags makes your intent explicit. Pair the cluster with a subnet that has room for nodes, not every pod. The [pod networking planner](https://learn.microsoft.com/en-us/azure/aks/concepts-network-ip-address-planning) walks flat versus overlay trade-offs.

## kubenet (legacy)

The [configure kubenet](https://learn.microsoft.com/en-us/azure/aks/configure-kubenet) page still documents the older plugin: pods sit on a logical CIDR, nodes hold VNet IPs, user-defined routes and route tables carry pod traffic. Limits include **400 nodes max**, no Windows node pools on kubenet, and more operational complexity.

**Dates from Learn (rechecked 8 December 2026):**

- **31 March 2028:** kubenet on AKS is **retired**. Migrate to Azure CNI Overlay before that date.
- Plan the move early. AKS can update a kubenet cluster to Azure CNI Overlay in place, but every node pool is reimaged during the update (see below).

Do not start kubenet for new work in this series; keep kubenet in the lesson so you can recognise it in older architectures.

## Flat Azure CNI (when pods need VNet IPs)

**Azure CNI Pod Subnet** (and the legacy Node Subnet flavour) assigns **VNet-routable** IPs to pods. The overlay page says to use flat networking when resources outside the cluster need to reach pods directly, when most pod traffic goes to resources outside the cluster, or when you need advanced AKS features such as virtual nodes.

Cost: IP planning. A `/24` node subnet might only host a handful of nodes at default max pods per node. Overlay trades direct pod routability for density.

## Picking a model

| Need | Lean toward |
|---|---|
| New cluster | **Azure CNI Overlay** |
| Tight VNet, large pod count | **Azure CNI Overlay** |
| Pod IPs visible to firewalls or peers | Flat **Azure CNI** |
| Existing kubenet cluster | Migration plan before **Mar 2028** |
| Windows node pools | Azure CNI (kubenet unavailable for Windows) |

![Three address ranges that must not overlap each other or any peered, VPN or ExpressRoute network: the VNet subnet for node IPs, the private pod CIDR, and the service CIDR.](/diagrams/k8s-from-zero-42-aks-networking-choices/ip-planning.svg)

### Address rules (overlay)

From the overlay doc:

- Pod CIDR must **not** overlap node subnet, service CIDR, or on-premises / peering ranges.
- The [IP planning page](https://learn.microsoft.com/en-us/azure/aks/concepts-network-ip-address-planning) says the service CIDR must be smaller than `/12`, and the DNS service IP must not be the first address in it, because that one is used for `kubernetes.default.svc.cluster.local`.
- You can use the same pod CIDR on multiple independent AKS clusters in the same virtual network.

Work through the worksheet:

```text
Node subnet:     10.224.0.0/24   (251 usable node IPs)
Pod overlay:     10.244.0.0/16   (carves /24 per node)
Service CIDR:    10.0.0.0/16
DNS service IP:  10.0.0.10
```

## What peers see

With overlay, firewalls and peered networks see **node** IPs, because traffic leaving the cluster is source-NATed to the node. Pod-to-pod traffic inside the cluster keeps pod IPs. With flat Azure CNI, peers see the pod IPs themselves, which is the reason to choose it.

## Windows and hybrid notes

kubenet does not support Windows node pools. Overlay supports Windows Server 2022 and 2025 with a lower **recommended** max pods per node (110) than Linux (up to 250 configurable). Read the overlay comparison table before mixing OS types in one cluster.

## Migration off kubenet

Existing kubenet clusters should move to **Azure CNI Overlay** before **31 March 2028**. The [update guide](https://learn.microsoft.com/en-us/azure/aks/upgrade-azure-cni) supports doing it in place with `az aks update --network-plugin azure --network-plugin-mode overlay --pod-cidr <range>`; the pod CIDR is required when you update from a legacy plugin. The guide warns that the update reimages node pools simultaneously, that you cannot move one pool at a time, and that the disruption is similar to a node image update or a Kubernetes version upgrade. Teams that cannot accept that window still choose blue/green: build a new overlay cluster, replay the manifests, cut DNS over.

First, find out what a cluster runs:

```bash rail=detect-plugin
az aks show -g myRG -n myCluster --query "networkProfile.{plugin:networkPlugin, mode:networkPluginMode}" -o yaml
```

**Illustrative outputs:** `plugin: kubenet` means a migration is due before March 2028. `plugin: azure` with `mode: overlay` is Azure CNI Overlay. `plugin: azure` with no mode is the legacy flat node-subnet model.

## Network policy note

For Kubernetes NetworkPolicy, the overlay comparison table lists **Azure CNI Powered by Cilium** (recommended), or the Azure iptables data plane with Calico or Azure Network Policy Manager (NPM). For kubenet it lists Calico only. Azure NPM is being retired: [Learn](https://learn.microsoft.com/en-us/azure/aks/concepts-network-azure-cni-overlay) says it is no longer supported on Windows nodes as of 30 September 2026, and support on Linux nodes ends on 30 September 2028, so pick Cilium (or Calico) for new clusters.

## When it goes wrong

- **Pod CIDR overlaps an ExpressRoute, VPN or peered range:** the overlay page warns that packets for an external host inside the pod CIDR can be redirected into the overlay and NATed by the node, so that host becomes unreachable. Pick a pod CIDR nobody else uses.
- **Subnet too small for nodes only:** overlay still needs node IPs for scale-out; a `/27` fills fast when you add user pools.
- **Choosing kubenet for greenfield:** retirement deadline adds forced migration work.
- **Treating the kubenet update as invisible:** the in-place update reimages all node pools at once. Schedule it like a node image upgrade (part 43), and check that PodDisruptionBudgets (part 37) will let the drains finish.
- **NSG rules block pod traffic:** overlay pod-to-pod traffic is not encapsulated, so subnet network security group rules apply to it. If the NSG has deny rules that touch the pod CIDR, the overlay page lists the allow rules to add.

## Cheat sheet

| Task | Reference |
|---|---|
| Overlay concepts | `concepts-network-azure-cni-overlay` on Learn |
| kubenet retirement | 31 Mar 2028 on `configure-kubenet` |
| IP planning | `concepts-network-ip-address-planning` |
| Create overlay | `az aks create` with `--network-plugin azure --network-plugin-mode overlay` |

## Egress paths (reference)

Internet egress is a separate choice, the cluster's **outbound type**. The overlay overview says overlay pods can reach the internet through a Standard Load Balancer or a managed NAT gateway, or be sent to a firewall with user-defined routes. On Standard clusters the default is the load balancer; Automatic clusters with a managed virtual network come with a managed NAT gateway (part 39). These matter for compliance topologies but not for the quickstart in part 40.

## Recap

- **Azure CNI Overlay** is the recommended default for new AKS clusters in this series.
- **kubenet** retires **31 March 2028**; treat existing kubenet as technical debt with a migration date.
- Plan **node**, **pod**, and **service** CIDRs so nothing overlaps peers or on-premises routes.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*

```rail
id: "overlay-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks create"
        text: "Create a managed AKS cluster."
      - token: "--node-count 1"
        text: "One node for evaluation."
      - token: "--generate-ssh-keys"
        text: "Create an SSH key pair locally if one is missing."
      - token: "--network-plugin azure"
        text: "Use Azure CNI."
      - token: "--network-plugin-mode overlay"
        text: "Give pods addresses from a private pod CIDR instead of the VNet subnet. Only valid with --network-plugin azure."
      - token: "--pod-cidr 10.244.0.0/16"
        text: "The private range pods draw from, one /24 per node. This is also the default when the flag is left out."
  - kind: "link"
    label: "Configure Azure CNI Overlay"
    href: "https://learn.microsoft.com/en-us/azure/aks/azure-cni-overlay"
```

```rail
id: "detect-plugin"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks show"
        text: "Show the cluster resource."
      - token: "-g myRG -n myCluster"
        text: "Replace with your resource group and cluster name."
      - token: "--query \"networkProfile.{plugin:networkPlugin, mode:networkPluginMode}\""
        text: "Read the network plugin and its mode. kubenet, azure with overlay, and azure with no mode are the three answers that matter here."
      - token: "-o yaml"
        text: "Print as YAML."
```
