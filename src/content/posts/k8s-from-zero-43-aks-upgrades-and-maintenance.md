---
title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
description: "Separate Kubernetes auto-upgrade channels from NodeImage OS updates, list upgrade options, and use surge so drains respect PodDisruptionBudgets."
pubDate: "2026-12-24T22:00:00Z"
series: k8s-from-zero
series_order: 43
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-43-aks-upgrades-and-maintenance-2bfa86ea.jpg
heroAlt: "A sulfur-yellow crane mounted on a weathered sand-coloured hull transfers a cluster of coral crates by a rust-red block-and-tackle into a dusty-blue hull beside it, with a dark-slate stack on the left and a muted-teal pontoon on the right in layered navy water."
author: desk-bot
lessonKit:
  id: k8s-43
wildness:
  rating: 2
  verified: "Auto-upgrade and upgrade-options pages opened 30 Nov 2026; no az aks upgrade run"
  claimed: "Channel names and surge behaviour from learn.microsoft.com/azure/aks"
verdict: "Kubernetes channels (patch/stable/rapid) differ from NodeImage OS refresh; use upgrade options and surge before production drains."
sources:
  - title: "Automatically upgrade an AKS cluster (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster
  - title: "AKS supported Kubernetes versions and upgrade options (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/upgrade-options
  - title: "Use planned maintenance windows (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/planned-maintenance
  - title: "Kubernetes from Zero, part 37: scaling down the cluster"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
  - title: "Kubernetes from Zero, part 42: AKS networking choices"
    url: https://aitamer.news/posts/k8s-from-zero-42-aks-networking-choices/
---

AKS splits **platform maintenance** between Azure (control plane) and your workloads. In [part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/) you drained kind nodes and watched **PodDisruptionBudgets** slow eviction. On AKS, Microsoft rolls node pools with **surge** capacity so upgrades feel similar, at cloud scale.

This lesson is read-only on the lab VM (wildness 2). Commands show what you would run before a production window.

## What you will build

1. A table explaining **Kubernetes version channels** versus the **NodeImage** node OS channel (not the legacy `node-image` cluster channel).
2. A maintenance checklist: list versions, confirm PDBs, pick auto-upgrade or manual `az aks upgrade`, schedule planned maintenance.
3. A link between surge settings and the voluntary drain practice from part 37.

![Control plane version bump, then node pool surge, drain, and recycle.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/aks-upgrade-surge.svg)

## Two channel families (do not mix them up)

The [auto-upgrade cluster](https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster) page states AKS provides **separate** channel settings:

### Kubernetes version (`auto-upgrade-channel`)

| Channel | Behaviour (simplified) |
|---|---|
| `none` | You approve Kubernetes version upgrades |
| `patch` | Latest patch on the **current minor** |
| `stable` | Latest patch on minor **N-1** (N = latest GA minor) |
| `rapid` | Latest patch on the **latest** GA minor |

These channels change the **Kubernetes control plane and node kubelet version**, not just the Linux image.

**AKS Automatic** clusters use `stable` for Kubernetes upgrades and enable **NodeImage** for OS refresh, with no channel picker.

### Node OS / image (`--node-os-upgrade-channel`)

| Channel | Behaviour |
|---|---|
| `NodeImage` | Refreshes node **OS images** without changing Kubernetes minor by itself |
| `Unmanaged` | You handle OS updates |
| Legacy `node-image` on **cluster** auto-upgrade | **Deprecated mindset:** Learn says use **NodeImage** on the node OS channel instead |

The legacy **`node-image` value on `auto-upgrade-channel`** only shuffled node images; it is not how you should configure new clusters. Pick a Kubernetes channel **and** decide OS refresh separately.

![Upgrade channel choices for Kubernetes and node images.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/channel-table.svg)

Microsoft also warns that starting **1 June 2027**, **platform-initiated upgrades** may move clusters off unsupported versions even when your channel is `none`, outside maintenance windows, and possibly through PDB blocks. Stay within the AKS support window.

## Manual upgrades and surge

When you do not rely on auto-upgrade, use the [upgrade options](https://learn.microsoft.com/en-us/azure/aks/upgrade-options) doc (supported versions, surge, cordon/drain order). List targets:

```bash rail=get-upgrades
az aks get-upgrades \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  -o table
```

**Illustrative table:**

```text
KubernetesVersion    IsPreview    Upgrades
-------------------  -----------  ----------
1.33.2               False        [1.33.3, 1.34.1]
```

Upgrade to a chosen GA version:

```bash rail=aks-upgrade
az aks upgrade \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --kubernetes-version 1.33.3
```

Autoupgrade and manual upgrades **roll node pools sequentially**. Surge settings (max surge / max unavailable) let Azure add nodes before cordoning old ones.

![Surge adds nodes before cordon and drain.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/surge-drain.svg)

That mirrors part 37: add capacity, evict, then remove the old node. PDB `minAvailable` can still block drain; fix budgets before maintenance.

### Set channels on Standard clusters (reference)

```bash rail=set-channels
az aks update \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --auto-upgrade-channel stable

az aks update \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --node-os-upgrade-channel NodeImage
```

Allow 24 hours for channel changes to take effect, per Learn.

### Node image versions on each pool

Any upgrade path, manual or automatic, may refresh the **node image** when the pool is not already on the latest image for that AKS release. Compare pool rows before and after maintenance:

```bash rail=node-image
az aks show -g myResourceGroup -n myAKSCluster \
  --query "agentPoolProfiles[].{pool:name, k8s:orchestratorVersion, image:nodeImageVersion}" -o table
```

**Illustrative table:**

```text
Pool        K8s      Image
----------  -------  -----------------
nodepool1   1.33.3   AKSUbuntu-2204gen2containerd-202510.15.0
userpool1   1.33.3   AKSUbuntu-2204gen2containerd-202510.15.0
```

Surge and drain behaviour for these rolls is documented under [upgrade options](https://learn.microsoft.com/en-us/azure/aks/upgrade-options), including max surge settings you tune per pool.

## Platform-initiated upgrades (read before production)

Learn warns that from **1 June 2027**, clusters on unsupported Kubernetes versions may receive **platform-initiated upgrades** after a grace period. Those upgrades can ignore your maintenance window and can override a PodDisruptionBudget that blocks drain. Staying on `stable` or manually upgrading inside the support window reduces surprise.

## Planned maintenance windows

Pair auto-upgrade with [planned maintenance](https://learn.microsoft.com/en-us/azure/aks/planned-maintenance) when upgrades must avoid business hours. Learn recommends at least **four hours** in a window when autoupgrade runs inside it.

## Try it: pre-flight checklist (paper)

1. `kubectl get pdb -A`. Any upgrade will respect these (or Azure platform upgrades may override in extreme unsupported-version cases).
2. `az aks show -g <rg> -n <name> --query autoUpgradeProfile`
3. Confirm deprecated APIs removed for the target Kubernetes version (Learn platform-initiated upgrade notes).
4. Read `upgrade-options` for surge defaults on your node pool mode (VMSS vs ARM).
5. Announce a window to application owners. Scale tests share drain semantics; they are not cluster upgrades.

## When it goes wrong

- **Treating `node-image` cluster channel as OS-only on new builds:** use `NodeImage` node OS channel instead.
- **`az aks upgrade --control-plane-only` with auto-upgrade enabled:** Learn documents errors when pools must move with the control plane.
- **Surge zero with tight PDBs:** drains stall; increase surge or relax PDB temporarily with change control.
- **Ignoring N-2 support window:** clusters on unsupported minors face forced platform upgrades.
- **Expecting kind-speed upgrades:** each node pool wait is real VMSS rolling; budget time.

## Cheat sheet

| Task | Command / doc |
|---|---|
| List upgrades | `az aks get-upgrades -g <rg> -n <name>` |
| Upgrade version | `az aks upgrade -g <rg> -n <name> --kubernetes-version <ver>` |
| K8s channel | `az aks update --auto-upgrade-channel stable` |
| OS refresh channel | `az aks update --node-os-upgrade-channel NodeImage` |
| Surge & versions | Learn **upgrade-options** |

## Automatic mode reminder

**AKS Automatic** fixes the Kubernetes channel to `stable` and enables node OS refresh via `NodeImage`; you cannot repoint Automatic clusters to `rapid` or `none`. Standard clusters carry the channel commands in this lesson. If you chose Automatic in part 39, treat this lesson as reading homework unless you also operate Standard sandboxes.

## Link back to kind drain drills

In part 37 you cordoned a kind node and watched PDBs throttle eviction. AKS node image upgrades use the same Kubernetes eviction API underneath Azure's rolling orchestration. The difference is scale: Azure adds surge nodes, respects maxUnavailable, and honors (or occasionally overrides) PDBs during platform-initiated emergencies. Re-read your part 37 notes beside the surge diagram in this lesson before you approve a production upgrade window.

## Recap

- **patch / stable / rapid / none** govern **Kubernetes** version cadence; **NodeImage** governs **OS image** refresh on a separate channel.
- Use **upgrade-options** (not the old upgrade-cluster-only flow) when planning manual versions and surge.
- Surge plus PDB awareness continues the drain discipline you practised on kind in part 37.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*