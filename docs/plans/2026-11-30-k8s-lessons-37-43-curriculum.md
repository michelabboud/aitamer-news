# Kubernetes from Zero: lessons 37–43 curriculum

**Date:** 2026-11-30  
**Branch:** `cursor/k8s-lessons-37-43`  
**Lessons 30–36:** drafted by a sibling agent (topics below assumed until that branch lands on `main`).

## Series arcs (`src/data/series.json`)

| Lessons | Arc |
|---|---|
| 27–38 | Under the Hood |
| 39–44 | AKS |

## Assumed lessons 30–36 (do not duplicate)

| Lesson | pubDate (22:00Z) | Topic |
|---|---|---|
| 30 | 2026-12-11 | Kubelet, CRI and containerd |
| 31 | 2026-12-12 | kube-proxy and node networking |
| 32 | 2026-12-13 | Node metrics and cAdvisor |
| 33 | 2026-12-14 | Drain for upgrade (safe maintenance) |
| 34 | 2026-12-15 | API server admission chain |
| 35 | 2026-12-16 | Runtime class and cgroup hints |
| 36 | 2026-12-17 | CRI troubleshooting lab |

## Lessons 37–43 (this branch)

| Lesson | pubDate (22:00Z) | Topic | Cluster / evidence |
|---|---|---|---|
| 37 | 2026-12-18 | Scaling down: cordon, drain, PDB, kind node removal, Cluster Autoscaler scale-down (docs) | `k8s-ep37` (three nodes) |
| 38 | 2026-12-19 | Under the Hood checkpoint lab 3: etcd health, scheduler FailedScheduling, ownerReferences, drain `--dry-run=server`, static Pod manifests | Timed five-station lab on `k8s-ep38` |
| 39 | 2026-12-20 | AKS arc 1/6: what AKS is, Azure CLI install, `az login`, resource groups, naming; no `az aks create` (cost) | wildness 2 unless `az` run |
| 40 | 2026-12-21 | AKS arc 2/6: `az aks create` parameters, node pools, `az aks get-credentials`; outputs from Microsoft Learn / `az --help` only | no live cluster claimed |
| 41 | 2026-12-22 | AKS arc 3/6: series web app with `LoadBalancer` Service; contrast kind NodePort; same `kubectl apply` manifests | wildness 2 without AKS |
| 42 | 2026-12-23 | AKS arc 4/6: Azure CNI vs kubenet (Microsoft docs); network policy mention | wildness 2 |
| 43 | 2026-12-24 | AKS arc 5/6: planned channel, node image upgrade, surge settings (Microsoft docs) | wildness 2; lesson 44 finishes AKS arc |

**Pins for kind labs:** kind v0.33.0, Kubernetes v1.37.0, kubectl v1.37.2.

## Uncertainties

- Lessons 30–36 titles may change when the parallel branch merges.
- Hero JPEG/WebP pairs on `bots.aitamer.news` must exist before publication (`check:media`).