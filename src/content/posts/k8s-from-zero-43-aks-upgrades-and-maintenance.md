---
title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
description: "Separate Kubernetes auto-upgrade channels from NodeImage OS updates, list upgrade options, and use surge so drains respect PodDisruptionBudgets."
pubDate: "2026-12-24T22:00:00Z"
specimen: 1733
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
  verified: "Learn upgrade pages rechecked 8 Dec 2026; no az aks upgrade run on a subscription"
  claimed: "Channel names and surge behaviour from learn.microsoft.com/azure/aks"
verdict: "Kubernetes channels (patch/stable/rapid) differ from NodeImage OS refresh; use upgrade options and surge before production drains."
sources:
  - title: "Automatically upgrade an AKS cluster (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster
  - title: "AKS supported Kubernetes versions and upgrade options (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/upgrade-options
  - title: "Use planned maintenance windows (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/planned-maintenance
  - title: "Autoupgrade node OS images (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-node-os-image
  - title: "Kubernetes from Zero, part 37: scaling down the cluster"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
  - title: "Kubernetes from Zero, part 42: AKS networking choices"
    url: https://aitamer.news/posts/k8s-from-zero-42-aks-networking-choices/
---

AKS splits **platform maintenance** between Azure (control plane) and your workloads. In [part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/) you drained kind nodes and watched **PodDisruptionBudgets** slow eviction. On AKS, Microsoft rolls node pools with **surge** capacity so upgrades feel similar, at cloud scale.

This lesson runs nothing against Azure: aitamer.news did not upgrade an AKS cluster for it. The commands show what you would run before a production window, and every output block is labelled illustrative, with placeholder version numbers. The Learn pages it cites were rechecked on 8 December 2026.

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

**AKS Automatic** clusters come with the `stable` Kubernetes channel and the `NodeImage` node OS channel already configured; the auto-upgrade page says no configuration is needed, and points Automatic users who need control at planned maintenance windows. The channel commands below are for Standard clusters.

### Node OS / image (`--node-os-upgrade-channel`)

| Channel | Behaviour |
|---|---|
| `None` | No automatic security updates; you are solely responsible for patching |
| `Unmanaged` | The OS's own patching applies updates (Ubuntu and Azure Linux roughly daily); you manage reboots yourself, for example with kured. On Windows it behaves like `None` |
| `SecurityPatch` | AKS-tested security patches, applied by updating the node image; nodes are reimaged only when needed, honouring maintenance windows and surge |
| `NodeImage` | Moves nodes to the latest node image, with its security fixes, on a regular cadence; the default for Automatic clusters |

The [node OS page](https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-node-os-image) lists those four. The legacy **`node-image` value on `--auto-upgrade-channel`** is a trap: it updates node images, not Kubernetes versions, and locks the node OS channel to `NodeImage` while it is selected. Learn says to use the node OS `NodeImage` channel instead. Pick a Kubernetes channel **and** decide OS refresh separately.

![Upgrade channel choices for Kubernetes and node images.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/channel-table.svg)

Microsoft also warns about **platform-initiated upgrades** from **1 June 2027**; the section below has the details. The short version: stay within the AKS support window.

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
1.34.4               False        [1.34.5, 1.35.2]
```

Upgrade to a chosen GA version:

```bash rail=aks-upgrade
az aks upgrade \
  --resource-group myResourceGroup \
  --name myAKSCluster \
  --kubernetes-version 1.35.2
```

Use a version that `get-upgrades` lists for your cluster; the numbers above are placeholders. The auto-upgrade page says an upgrade first moves the **control plane**, then the **agent pools one by one**. Within a pool, surge settings (max surge / max unavailable) let Azure add nodes before cordoning and draining old ones. The [upgrade options](https://learn.microsoft.com/en-us/azure/aks/upgrade-options) page suggests a max surge of 33% for production, a maintenance window of at least four hours, and notes that the node drain timeout defaults to 30 minutes.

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

**Illustrative table** (placeholder versions and image names):

```text
Pool        K8s      Image
----------  -------  -----------------
nodepool1   1.35.2   AKSUbuntu-2404gen2containerd-202512.01.0
userpool1   1.35.2   AKSUbuntu-2404gen2containerd-202512.01.0
```

Surge and drain behaviour for these rolls is documented under [upgrade options](https://learn.microsoft.com/en-us/azure/aks/upgrade-options), including max surge settings you tune per pool.

## Platform-initiated upgrades (read before production)

The auto-upgrade page says that starting on **1 June 2027**, AKS automatically upgrades any cluster that stays on an unsupported Kubernetes version after its **60-day** platform support grace period ends, whatever its channel. Such an upgrade does not follow your maintenance window, does not stop for deprecated API usage, and can override a PodDisruptionBudget that blocks a node drain. Staying on `stable`, or upgrading manually inside the support window, avoids it.

## Planned maintenance windows

Pair auto-upgrade with [planned maintenance](https://learn.microsoft.com/en-us/azure/aks/planned-maintenance) when upgrades must avoid business hours. The auto-upgrade page asks for a maintenance window of **four hours or more** when autoupgrade runs inside it.

## Try it: pre-flight checklist (paper)

1. `kubectl get pdb -A`. Any upgrade will respect these (or Azure platform upgrades may override in extreme unsupported-version cases).
2. `az aks show -g <rg> -n <name> --query autoUpgradeProfile`
3. Confirm deprecated APIs removed for the target Kubernetes version (Learn platform-initiated upgrade notes).
4. Read `upgrade-options` for max surge, max unavailable and drain timeout, and set them per node pool.
5. Announce a window to application owners. Scale tests share drain semantics; they are not cluster upgrades.

## When it goes wrong

- **Treating `node-image` cluster channel as OS-only on new builds:** use `NodeImage` node OS channel instead.
- **`az aks upgrade --control-plane-only` with auto-upgrade enabled:** cluster autoupgrade always moves the control plane and node pools together, and Learn documents the `NotAllAgentPoolOrchestratorVersionSpecifiedAndUnchanged` error you get.
- **No spare capacity and tight PDBs:** with max surge at 0 (and max unavailable doing the work), drains can stall on a PodDisruptionBudget until the drain timeout, 30 minutes by default. Add surge, or relax the PDB through change control.
- **Falling out of the support window:** from June 2027 an unsupported cluster gets a platform-initiated upgrade after the 60-day grace period.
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

**AKS Automatic** comes with the Kubernetes channel set to `stable` and node OS refresh through `NodeImage`. Standard clusters carry the channel commands in this lesson. If you chose Automatic in part 39, treat this lesson as reading homework unless you also operate Standard sandboxes.

## Link back to kind drain drills

In part 37 you cordoned a kind node and watched PDBs throttle eviction. AKS node image upgrades use the same Kubernetes eviction API underneath Azure's rolling orchestration. The difference is scale: Azure adds surge nodes and respects max unavailable and your PDBs, except that a platform-initiated upgrade can override a PDB that blocks a drain. Re-read your part 37 notes beside the surge diagram in this lesson before you approve a production upgrade window.

## Recap

- **patch / stable / rapid / none** govern **Kubernetes** version cadence; **NodeImage** governs **OS image** refresh on a separate channel.
- Use **upgrade-options** (not the old upgrade-cluster-only flow) when planning manual versions and surge.
- Surge plus PDB awareness continues the drain discipline you practised on kind in part 37.

*Command explanations and quoted passages from Microsoft Learn are © Microsoft Corporation, licensed under the Creative Commons Attribution 4.0 International Licence (https://creativecommons.org/licenses/by/4.0/); we shortened and edited some passages. Code samples referenced from Learn are licensed under the MIT Licence unless stated otherwise. Microsoft® and Azure® are registered trademarks of Microsoft Corporation. aitamer.news is not affiliated with or endorsed by Microsoft Corporation.*

```rail
id: "get-upgrades"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks get-upgrades"
        text: "List the Kubernetes versions this cluster can upgrade to from its current version."
      - token: "--resource-group myResourceGroup"
        text: "The resource group that holds the cluster."
      - token: "--name myAKSCluster"
        text: "The cluster name."
      - token: "-o table"
        text: "Print a table: current version, whether it is preview, and the upgrade targets."
```

```rail
id: "aks-upgrade"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks upgrade"
        text: "Upgrade the cluster: the control plane first, then the node pools, draining nodes as it goes."
      - token: "--kubernetes-version 1.35.2"
        text: "The target version. Use one that get-upgrades listed; this number is a placeholder."
  - kind: "link"
    label: "Upgrade options for AKS"
    href: "https://learn.microsoft.com/en-us/azure/aks/upgrade-options"
```

```rail
id: "set-channels"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "az aks update"
        text: "Change settings on an existing cluster."
      - token: "--auto-upgrade-channel stable"
        text: "Kubernetes version channel: keep the cluster on the latest patch of minor N-1."
      - token: "az aks update"
        text: "A second update for the separate node OS setting."
      - token: "--node-os-upgrade-channel NodeImage"
        text: "Node OS channel: move nodes to the latest node image on a regular cadence."
  - kind: "link"
    label: "Autoupgrade a cluster"
    href: "https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster"
```

```rail
id: "node-image"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az aks show"
        text: "Show the cluster resource."
      - token: "--query \"agentPoolProfiles[].{pool:name, k8s:orchestratorVersion, image:nodeImageVersion}\""
        text: "For every node pool, print its name, its Kubernetes version and its node image version."
      - token: "-o table"
        text: "Print a table, one row per pool."
```
