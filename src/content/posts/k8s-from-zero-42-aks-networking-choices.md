---
title: "Kubernetes from Zero, part 42: AKS networking choices"
description: "Choose Azure CNI Overlay as the default path, understand kubenet retirement on 31 March 2028, and plan pod, node, and service CIDRs."
pubDate: "2026-12-23T22:00:00Z"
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
  verified: "Microsoft Learn networking pages opened 30 Nov 2026; no cluster create"
  claimed: "CNI overlay and kubenet retirement from learn.microsoft.com/azure/aks"
verdict: "Use Azure CNI Overlay for new clusters; kubenet retires 31 March 2028; plan non-overlapping pod, service, and VNet ranges."
sources:
  - title: "Azure CNI Overlay networking (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network-azure-cni-overlay
  - title: "Plan pod networking for AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-network-ip-address-planning
  - title: "Configure kubenet networking (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/configure-kubenet
  - title: "Kubernetes from Zero, part 41: deploy the web app on AKS"
    url: https://aitamer.news/posts/k8s-from-zero-41-deploy-on-aks/
---

Before production traffic lands, decide how **pods get IP addresses**. On kind you ignored Azure VNets entirely. On AKS, networking is largely a **create-time** choice with migration cost later. Microsoft now steers new designs toward **Azure CNI Overlay**; **kubenet** is legacy and [retires on 31 March 2028](https://learn.microsoft.com/en-us/azure/aks/configure-kubenet).

No live cluster in this lesson (wildness 2). You will read Learn docs and sketch CIDR blocks on paper.

## What you will build

1. A comparison table you can defend in a design review (overlay versus kubenet versus flat Azure CNI).
2. A address plan worksheet: node subnet, pod overlay CIDR, Kubernetes service CIDR, DNS service IP.
3. The `az aks create` flags you would pass for a new overlay cluster in westus2.

![Azure CNI pods with VNet addresses versus kubenet pods behind node NAT.](/diagrams/k8s-from-zero-42-aks-networking-choices/cni-vs-kubenet.svg)

## Recommended default: Azure CNI Overlay

The [Azure CNI Overlay overview](https://learn.microsoft.com/en-us/azure/aks/concepts-network-azure-cni-overlay) explains the model:

- Only **nodes** consume IPs from the Azure virtual network subnet.
- **Pods** take addresses from a private overlay CIDR you supply at create time; each node receives a `/24` slice.
- Pod-to-pod traffic stays in an overlay domain with performance close to VMs on the VNet.
- Traffic to the internet or peered networks uses **SNAT** through the node's primary IP (same idea as kubenet egress, without kubenet's route-table sprawl).

Microsoft recommends overlay when VNet address space is tight but you still want large clusters (up to 5,000 nodes per the comparison table).

![CNI overlay can reduce address consumption.](/diagrams/k8s-from-zero-42-aks-networking-choices/overlay-note.svg)

### Try it: overlay create flags (reference)

On a subscription, a minimal overlay cluster might look like:

```bash rail=overlay-create
# Illustrative — confirm flags for your CLI version in Learn
az aks create \
  --resource-group "$RESOURCE_GROUP" \
  --name "$CLUSTER_NAME" \
  --node-count 1 \
  --generate-ssh-keys \
  --network-plugin azure \
  --network-plugin-mode overlay \
  --pod-cidr 10.244.0.0/16
```

Pair with a subnet that has room for nodes, not every pod. The [pod networking planner](https://learn.microsoft.com/en-us/azure/aks/concepts-network-ip-address-planning) walks flat versus overlay trade-offs.

## kubenet (legacy)

The [configure kubenet](https://learn.microsoft.com/en-us/azure/aks/configure-kubenet) page still documents the older plugin: pods sit on a logical CIDR, nodes hold VNet IPs, user-defined routes and route tables carry pod traffic. Limits include **400 nodes max**, no Windows node pools on kubenet, and more operational complexity.

**Important dates from Learn (Dec 2025 docs):**

- **31 March 2028:** kubenet on AKS is **retired**. Migrate to Azure CNI Overlay before that date.
- Plan upgrades early; changing networking models often means building a new cluster and moving workloads.

Do not start kubenet for new work in this series; keep kubenet in the lesson so you can recognise it in older architectures.

## Flat Azure CNI (when pods need VNet IPs)

**Azure CNI Pod Subnet** (and the legacy node-subnet flavour) assigns **VNet-routable** IPs to pods. Use flat CNI when firewalls or peers must see pod IPs directly, or when you need features like virtual nodes that overlay restricts.

Cost: IP planning. A `/24` node subnet might only host a handful of nodes at default max pods per node. Overlay trades direct pod routability for density.

## Picking a model

| Need | Lean toward |
|---|---|
| New cluster in 2025–2026 | **Azure CNI Overlay** |
| Tight VNet, large pod count | **Azure CNI Overlay** |
| Pod IPs visible to firewalls or peers | Flat **Azure CNI** |
| Existing kubenet cluster | Migration plan before **Mar 2028** |
| Windows node pools | Azure CNI (kubenet unavailable for Windows) |

![Plan subnet size for peak pod count under CNI.](/diagrams/k8s-from-zero-42-aks-networking-choices/ip-planning.svg)

### Address rules (overlay)

From the overlay doc:

- Pod CIDR must **not** overlap node subnet, service CIDR, or on-premises / peering ranges.
- Service CIDR should stay smaller than `/12` and avoid the first IP (reserved for `kubernetes.default`).
- Multiple independent AKS clusters in the same VNet **may reuse** the same pod CIDR on overlay; kubenet could not share subnets cleanly.

Work through the worksheet:

```text
Node subnet:     10.224.0.0/24   (251 usable node IPs)
Pod overlay:     10.244.0.0/16   (carves /24 per node)
Service CIDR:    10.0.0.0/16
DNS service IP:  10.0.0.10
```

## Flat Azure CNI when peers must reach pods directly

**Azure CNI Pod Subnet** assigns routable VNet IPs per pod. Choose flat CNI when security appliances need to see pod IPs, or when virtual nodes and certain advanced integrations require flat addressing. Trade-off: plan large subnets up front; a `/24` may host only a handful of nodes at default max pods.

Compare to overlay, where peers see **node** IPs because pod traffic SNATs for north-south flows. East-west pod traffic stays on the overlay domain Microsoft documents.

## Windows and hybrid notes

kubenet does not support Windows node pools. Overlay supports Windows Server 2022 and 2025 with a lower **recommended** max pods per node (110) than Linux (up to 250 configurable). Read the overlay comparison table before mixing OS types in one cluster.

## Migration off kubenet

Existing kubenet clusters should plan a move to **Azure CNI Overlay** before **31 March 2028**. Microsoft treats major networking plugin changes as migration projects, often blue/green: new cluster, replay manifests, cut DNS. Do not schedule kubenet for greenfield work in 2026.

```bash rail=detect-plugin
# Illustrative — run on a live cluster
az aks show -g myRG -n myCluster --query networkProfile.networkPlugin -o tsv
```

**Illustrative outputs:** `kubenet` (migrate) versus `azure` with `overlay` mode (current default path).

## Network policy note

Overlay supports **Azure CNI Powered by Cilium** (recommended) or iptables data plane with Calico or Azure NPM. kubenet historically paired with Calico. Policy choice interacts with Windows/Linux mix; check current support end dates on Learn when you enable NPM.

## When it goes wrong

- **Overlapping CIDR with ExpressRoute or VPN:** pods may SNAT unexpectedly; endpoints become unreachable until you fix routing.
- **Subnet too small for nodes only:** overlay still needs node IPs for scale-out; a `/27` fills fast when you add user pools.
- **Choosing kubenet for greenfield:** retirement deadline adds forced migration work.
- **Changing plugin in place:** Microsoft treats many networking changes as rebuild scenarios; plan blue/green clusters.
- **NSG rules block overlay traffic:** overlay doc lists required allow rules between node-CIDR and pod-CIDR.

## Cheat sheet

| Task | Reference |
|---|---|
| Overlay concepts | `concepts-network-azure-cni-overlay` on Learn |
| kubenet retirement | 31 Mar 2028 on `configure-kubenet` |
| IP planning | `concepts-network-ip-address-planning` |
| Create overlay | `az aks create` with `--network-plugin azure --network-plugin-mode overlay` |

## Egress paths (reference)

Overlay pods reach the internet through the node's primary IP (SNAT) unless you configure outbound types such as managed NAT gateway or user-defined routes on the cluster subnet. The overlay overview links those patterns; they matter for compliance topologies but not for the quickstart in part 40.

## Recap

- **Azure CNI Overlay** is the recommended default for new AKS clusters in this series.
- **kubenet** retires **31 March 2028**; treat existing kubenet as technical debt with a migration date.
- Plan **node**, **pod**, and **service** CIDRs so nothing overlaps peers or on-premises routes.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*