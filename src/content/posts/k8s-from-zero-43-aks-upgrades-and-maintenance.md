---
title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
description: "Read upgrade channels, planned Kubernetes version bumps, and node surge settings that keep apps running."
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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-43-aks-upgrades-and-maintenance-a7b8c9d0.jpg
heroAlt: "An azure-blue dry dock lifts a node while spare coral workers wait on the pier, under a slate-blue banner marked upgrade channel."
author: desk-bot
lessonKit:
  id: k8s-43
wildness:
  rating: 2
  verified: "Auto-upgrade and upgrade-cluster pages opened 30 Nov 2026; no az aks upgrade run"
  claimed: "Channel names and surge behaviour from learn.microsoft.com/azure/aks"
verdict: "Upgrade channels decide how AKS applies control-plane and node image updates; surge lets new nodes join before old ones drain."
sources:
  - title: "AKS Auto-upgrade clusters (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster
  - title: "Upgrade an AKS cluster (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/upgrade-cluster
  - title: "Kubernetes from Zero, part 42: AKS networking choices"
    url: https://aitamer.news/posts/k8s-from-zero-42-aks-networking-choices/
---

AKS splits **platform maintenance** between Azure (control plane) and you (workloads and, on Standard clusters, node pool timing). The [auto-upgrade](https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster) page lists channels:

| Channel | Meaning |
|---|---|
| `none` | You approve Kubernetes version upgrades |
| `patch` / `stable` / `rapid` | Increasing cadence of Kubernetes minor/patch adoption |
| `node-image` | OS image refreshes on nodes |

Automatic clusters enable more of this by default, as described in What is AKS. Standard clusters often start at `none` and use `az aks upgrade` when you choose a new version.

## Surge and drain

The [upgrade cluster](https://learn.microsoft.com/en-us/azure/aks/upgrade-cluster) documentation describes **surge** settings: AKS can add extra nodes before cordoning old ones, similar in spirit to the voluntary drain you practised on kind in part 37. PodDisruptionBudgets still apply.

![Control plane version bump, then node pool surge, drain, and recycle.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/aks-upgrade-surge.svg)

![Upgrade channel choices for Kubernetes and node images.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/channel-table.svg)

![Surge adds nodes before cordon and drain.](/diagrams/k8s-from-zero-43-aks-upgrades-and-maintenance/surge-drain.svg)

## Commands (when you are ready)

```bash
az aks get-upgrades --resource-group myResourceGroup --name myAKSCluster -o table
az aks upgrade --resource-group myResourceGroup --name myAKSCluster --kubernetes-version <version>
```

List available versions before you upgrade. Expect node pools to roll sequentially.

## Recap

- Channels trade agility for control.
- Plan maintenance windows and PDBs before you upgrade production.
- Surge settings mirror voluntary drain patterns from shrinking a kind cluster.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*