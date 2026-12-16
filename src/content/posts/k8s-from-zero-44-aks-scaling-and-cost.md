---
title: "Kubernetes from Zero, part 44: AKS scaling, node pools and cost"
description: "Scale pods with HPA and the KEDA add-on, compare Cluster Autoscaler with node auto-provisioning, size user pools and Spot capacity, and enable AKS cost analysis."
pubDate: "2026-12-25T22:00:00Z"
series: k8s-from-zero
series_order: 44
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
  - scaling
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-44-aks-scaling-and-cost-dfcfca8f.jpg
heroAlt: "A steel-blue crane on a sand pier lifts a coral-edged crate onto a dusty-blue barge while a rust-red balance scale weighs stacked cream coins against folded steel-blue crates, with a slate cloud of empty paper squares overhead."
author: desk-bot
lessonKit:
  id: k8s-44
wildness:
  rating: 2
  verified: "Microsoft Learn scaling, KEDA, NAP, Spot, and cost-analysis pages rechecked 16 Dec 2026; no az scale commands run on a subscription"
  claimed: "Channel behaviour and add-on flags come from learn.microsoft.com/azure/aks"
verdict: "Scale pods with HPA or KEDA, grow nodes with Cluster Autoscaler or NAP, keep Spot on interruptible work, and turn on cost analysis before you guess at spend."
sources:
  - title: "AKS scaling overview (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/concepts-scale
  - title: "Use the cluster autoscaler in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/cluster-autoscaler
  - title: "Node auto-provisioning overview (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/node-auto-provisioning
  - title: "KEDA add-on in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/keda-about
  - title: "Add an Azure Spot node pool (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/spot-node-pool
  - title: "Use multiple node pools in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/use-multiple-node-pools
  - title: "AKS cost analysis (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/cost-analysis
  - title: "Kubernetes from Zero, part 37: scaling down the cluster"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
  - title: "Kubernetes from Zero, part 40: create your first AKS cluster"
    url: https://aitamer.news/posts/k8s-from-zero-40-create-your-first-aks-cluster/
  - title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
    url: https://aitamer.news/posts/k8s-from-zero-43-aks-upgrades-and-maintenance/
---

[Part 43](https://aitamer.news/posts/k8s-from-zero-43-aks-upgrades-and-maintenance/) covered how AKS rolls Kubernetes and node images with surge and PodDisruptionBudgets. This part closes the AKS arc on **capacity and money**: how pods scale, how nodes appear and leave, how Spot capacity fits, and how the cost analysis add-on attributes spend. In [part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/) you practised cordon, drain, and the Cluster Autoscaler scale-down story on kind. In [part 40](https://aitamer.news/posts/k8s-from-zero-40-create-your-first-aks-cluster/) you separated **system** and **user** node pools. Here those threads meet on Azure.

aitamer.news did not run these commands against an Azure subscription for this lesson. Every output block is labelled illustrative. The Learn pages it cites were rechecked on 16 December 2026.

## What you will build

1. A map of **pod** scalers (HPA, KEDA) versus **node** scalers (Cluster Autoscaler, node auto-provisioning).
2. A user node pool with autoscaler bounds, plus a Spot pool pattern that tolerates eviction.
3. A checklist to enable the **cost analysis** add-on on a Standard or Premium tier cluster.

![Pods scale with HPA or KEDA; nodes scale with Cluster Autoscaler on fixed pools or with NAP selecting VM sizes; Spot pools accept eviction; cost analysis attributes spend.](/diagrams/k8s-from-zero-44-aks-scaling-and-cost/scaling-layers.svg)

## Pod scale and node scale stay separate

The [AKS scaling overview](https://learn.microsoft.com/en-us/azure/aks/concepts-scale) puts the tools in one table. Remember the split:

| Layer | Tool | Acts on |
|---|---|---|
| Pod replicas | Horizontal Pod Autoscaler (HPA) | Replica count from CPU, memory, or custom metrics |
| Event-driven pods | KEDA add-on | Replica count from queues and other events; can scale to zero |
| Pod requests | Vertical Pod Autoscaler (VPA) | CPU and memory requests (not the focus of this lesson) |
| Nodes in fixed pools | Cluster Autoscaler | Node count in a pool when pods stay Pending |
| Nodes without fixed SKUs | Node auto-provisioning (NAP) | Karpenter-based provisioning of right-sized VMs |

HPA and Cluster Autoscaler often run together: HPA adds replicas until the pool is full, then Cluster Autoscaler adds nodes so the new pods can schedule. Do not put a KEDA `ScaledObject` and a separate HPA on the **same** workload; Learn warns they compete because KEDA already drives an HPA underneath.

## HPA and the KEDA add-on

HPA is the built-in Kubernetes controller for replica count. On AKS you apply the same `HorizontalPodAutoscaler` object you would on kind. Pair it with Cluster Autoscaler or NAP so Pending pods do not sit forever when the pool is full.

**KEDA** (Kubernetes Event-driven Autoscaling) is the managed add-on for event sources: queue depth, stream lag, and similar signals. The [KEDA add-on page](https://learn.microsoft.com/en-us/azure/aks/keda-about) states:

- **AKS Automatic** ships with KEDA preconfigured.
- **AKS Standard** enables it with the managed add-on (`az aks update --enable-keda` in the enablement guides linked from that page).
- Only one external metrics server may run in the cluster; the add-on must be that server.
- Prefer **Microsoft Entra Workload ID** for scaler authentication; KEDA 2.15+ drops pod identity.

Enable the add-on on Standard (reference; not run here):

```bash rail=enable-keda
az aks update \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --enable-keda
```

**Illustrative:** the command returns when the update finishes; operator pods named `keda-operator` then appear under `kube-system`.

If you enable Workload ID after KEDA, Learn says to restart the KEDA operator Deployment so the federated-token environment variables inject correctly.

## Cluster Autoscaler versus node auto-provisioning

**Cluster Autoscaler** watches for Pending pods and grows or shrinks **existing** node pools within `min-count` and `max-count`. It is the cloud counterpart of the scale-down rules you read in part 37: empty nodes leave after a cool-down when workloads can move elsewhere, and drains still honour PodDisruptionBudgets until a timeout.

Enable it on a pool (Learn CLI shape):

```bash rail=enable-ca
az aks nodepool update \
  --resource-group myResourceGroup \
  --cluster-name myAKSCluster \
  --name userpool1 \
  --enable-cluster-autoscaler \
  --min-count 1 \
  --max-count 5
```

**Illustrative:** the pool profile shows `enableAutoScaling: true` with the min and max you set. Do not also edit the underlying VMSS autoscale settings by hand; let the Kubernetes autoscaler own them.

Tune behaviour with `--cluster-autoscaler-profile` on `az aks update` (scan interval, scale-down delays, unready thresholds). Learn documents aggressive and bursty example profiles; start from defaults unless you have measured a need.

**Node auto-provisioning (NAP)** is AKS's managed **Karpenter** path. Instead of sizing every pool SKU yourself, NAP reads Pending pod requirements and provisions suitable VMs through `NodePool` and `AKSNodeClass` objects. The [NAP overview](https://learn.microsoft.com/en-us/azure/aks/node-auto-provisioning) (updated 14 December 2026) recommends **AKS Automatic** for most production starts, because NAP is preconfigured there. On Standard you enable NAP explicitly. Limitations include no Windows node pools, managed identity required (no service principal), and you cannot stop a NAP-enabled cluster.

![Cluster Autoscaler grows fixed pools; NAP selects VM SKUs from pending pod pressure.](/diagrams/k8s-from-zero-44-aks-scaling-and-cost/ca-versus-nap.svg)

| Question | Cluster Autoscaler | NAP |
|---|---|---|
| Who picks the VM size? | You, per node pool | NAP / Karpenter from constraints |
| Typical home | AKS Standard with planned pools | AKS Automatic default; Standard when enabled |
| Scale-down story | Same CA drain / cool-down model as part 37 | Disruption policies on NAP NodePools |
| Best when | You already know the SKU mix | Workloads vary and SKU planning is expensive |

Pick one primary node-scaling story per workload class. Running both without a clear split of pools makes Pending pods hard to explain.

## User node pools, sizing and scale limits

Part 40 created a **user** mode pool so application pods stay off the system pool. Scaling inherits that split:

- Keep system pools small and stable; put bursty application capacity on **user** pools.
- Set Cluster Autoscaler `min-count` / `max-count` (or NAP resource limits) from real quota and budget, not from hope.
- Remember regional **vCPU quota**: a high `max-count` that exceeds quota leaves pods Pending with no new nodes.
- Manual `az aks scale` still exists for fixed-size labs; turn autoscaler off before you fight it with manual counts.

List pools and their autoscaler bounds:

```bash rail=list-pools
az aks nodepool list \
  --resource-group myResourceGroup \
  --cluster-name myAKSCluster \
  -o table
```

**Illustrative table columns** include Name, OsType, VmSize, Count, MaxPods, Mode, and whether autoscaling is on. Confirm user pools show Mode `User`.

## Spot node pools and eviction

A **Spot** node pool uses Azure Spot VMs: unused capacity at a lower price, with **no SLA** and possible eviction when Azure needs the capacity back. The [Spot node pool guide](https://learn.microsoft.com/en-us/azure/aks/spot-node-pool) requires:

- Spot only as a **secondary** pool (never the default / only pool).
- Virtual Machine Scale Sets and a Standard load balancer.
- The label `kubernetes.azure.com/scalesetpriority:spot` and taint `kubernetes.azure.com/scalesetpriority=spot:NoSchedule`.
- Workloads that **tolerate** that taint (batch, CI, interruptible jobs), not sole replicas of stateful services.

Add a Spot pool with autoscaler (Learn sample shape):

```bash rail=add-spot
az aks nodepool add \
  --resource-group myResourceGroup \
  --cluster-name myAKSCluster \
  --name spotpool1 \
  --priority Spot \
  --eviction-policy Delete \
  --spot-max-price -1 \
  --enable-cluster-autoscaler \
  --min-count 1 \
  --max-count 3 \
  --mode User
```

`--spot-max-price -1` means pay up to the standard price so price alone does not evict the VM. Eviction policy `Delete` removes the node; `Deallocate` keeps it stopped and counting against quota, which can confuse Cluster Autoscaler unready math (part 37's scale-down discipline still applies). Spot upgrades cordon and send an eviction notice **without** surge nodes; plan capacity elsewhere before you upgrade Spot pools.

## Cost analysis add-on

Guessing at spend from the VM list alone fails once many teams share a cluster. The [AKS cost analysis](https://learn.microsoft.com/en-us/azure/aks/cost-analysis) add-on (built on OpenCost) reconciles usage with your Azure invoice and shows Kubernetes-scoped views in Cost Management.

Prerequisites from Learn:

- Cluster **Standard** or **Premium** tier (not Free).
- Managed identity on the cluster.
- Azure Disk CSI driver enabled.
- Azure CLI 2.61.0 or later for the flag.
- Cost views for Kubernetes namespaces need Enterprise Agreement or Microsoft Customer Agreement offer types.

Enable on an existing Standard cluster:

```bash rail=enable-cost
az aks update \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --enable-cost-analysis
```

**Illustrative:** a `cost-agent` workload lands on the cluster and a `cost-analysis-identity` managed identity gains read access to the node resource group. Learn says to allow up to about a day before Cost Management shows Kubernetes cluster views. Idle, system, service, and unallocated charges appear as separate buckets in those views.

Disable the add-on before you try to downgrade the cluster to Free tier.

![Cost analysis agent collects usage; Cost Management shows namespace and asset views after reconciliation.](/diagrams/k8s-from-zero-44-aks-scaling-and-cost/cost-analysis-flow.svg)

## Paper checklist before you scale production

1. Confirm system versus user pools (part 40) and put autoscaler bounds on the user pools that should grow.
2. Choose **Cluster Autoscaler** (known SKUs) or **NAP** (Automatic or enabled Standard), not an accidental mix.
3. Add HPA or KEDA for pod count; never both on one Deployment.
4. Reserve Spot for interruptible work with tolerations; keep at least one Regular user pool for sticky capacity.
5. Enable cost analysis on Standard/Premium and wait for data before a cost review meeting.
6. Re-read part 37 before a scale-down: PDBs, drains, and empty-node cool-downs still decide whether shrinkage is safe.
7. Schedule node image and Kubernetes upgrades (part 43) separately from a first Spot rollout.

## When it goes wrong

- **Pending pods with autoscaler on:** check quota, `max-count`, taints, and whether NAP or CA actually owns that pool.
- **KEDA ScaledObject fails to create:** an HPA may already own the workload; remove the conflict.
- **Spot pool shrinks to zero after eviction:** without Cluster Autoscaler (or a manual add), Spot does not refill itself.
- **Cost views empty after a day:** confirm tier, offer type, role on the subscription, and that the add-on is still enabled.
- **Deallocated Spot or scale-down nodes mark the cluster Unhealthy for CA:** Learn's unready thresholds pause scaling cluster-wide; prefer Delete scale-down mode on pools CA does not manage.

## Cheat sheet

| Task | Command / doc |
|---|---|
| Enable KEDA (Standard) | `az aks update --enable-keda` |
| Autoscaler on a pool | `az aks nodepool update --enable-cluster-autoscaler --min-count --max-count` |
| NAP overview | Learn **node-auto-provisioning** |
| Add Spot pool | `az aks nodepool add --priority Spot ...` |
| Cost analysis | `az aks update --enable-cost-analysis` |
| Scale overview | Learn **concepts-scale** |

## Recap

- **HPA** and **KEDA** move pod count; **Cluster Autoscaler** and **NAP** move nodes.
- User pools carry application scale limits; Spot is secondary capacity that must tolerate eviction.
- **Cost analysis** turns invoice noise into namespace-scoped Azure Cost Management views.
- This closes the AKS arc (parts 39 to 44). The next arc moves the same ideas onto Amazon EKS.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*

```rail
id: "enable-keda"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks update"
        text: "Change settings on an existing AKS cluster."
      - token: "--resource-group myResourceGroup"
        text: "The resource group that holds the cluster."
      - token: "--name myAKSCluster"
        text: "The cluster name."
      - token: "--enable-keda"
        text: "Install the managed KEDA add-on as the cluster's external metrics server."
  - kind: "link"
    label: "KEDA add-on in AKS"
    href: "https://learn.microsoft.com/en-us/azure/aks/keda-about"
```

```rail
id: "enable-ca"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks nodepool update"
        text: "Change settings on one node pool."
      - token: "--enable-cluster-autoscaler"
        text: "Let Cluster Autoscaler grow and shrink this pool."
      - token: "--min-count 1"
        text: "Never scale below one node in this pool."
      - token: "--max-count 5"
        text: "Never scale above five nodes in this pool."
  - kind: "link"
    label: "Cluster autoscaler in AKS"
    href: "https://learn.microsoft.com/en-us/azure/aks/cluster-autoscaler"
```

```rail
id: "list-pools"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks nodepool list"
        text: "List every node pool on the cluster."
      - token: "-o table"
        text: "Print a table with mode, size, count, and related fields."
```

```rail
id: "add-spot"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks nodepool add"
        text: "Create a new node pool on an existing cluster."
      - token: "--priority Spot"
        text: "Back the pool with Azure Spot VMs."
      - token: "--eviction-policy Delete"
        text: "Delete the underlying VM when Azure reclaim capacity."
      - token: "--spot-max-price -1"
        text: "Allow paying up to the standard price so price alone does not evict the VM."
      - token: "--enable-cluster-autoscaler"
        text: "Refill Spot capacity after eviction when pods still need it."
  - kind: "link"
    label: "Spot node pools on AKS"
    href: "https://learn.microsoft.com/en-us/azure/aks/spot-node-pool"
```

```rail
id: "enable-cost"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks update"
        text: "Change settings on an existing AKS cluster."
      - token: "--enable-cost-analysis"
        text: "Deploy the cost analysis add-on and start collecting usage for Cost Management."
  - kind: "link"
    label: "AKS cost analysis"
    href: "https://learn.microsoft.com/en-us/azure/aks/cost-analysis"
```
