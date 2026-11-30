# Kubernetes from Zero: lessons 37–43 curriculum (draft)

**Date:** 2026-11-30  
**Branch:** `cursor/k8s-lessons-37-43`  
**Status:** Draft PR only. Lessons 30–36 are not on `main` or any remote `cursor/k8s-*` branch at plan time; another agent is expected to draft them.

## Series arcs (`src/data/series.json`)

| Lessons | Arc |
|---|---|
| 27–38 | Under the Hood |
| 39–44 | AKS |

## Assumed lessons 30–36 (coordinate; do not duplicate)

| Lesson | pubDate (22:00Z) | Topic | Evidence |
|---|---|---|---|
| 30 | 2026-12-11 | Kubelet, CRI and containerd | `src/lessonkits/k8s-29.json` next teaser |
| 31 | 2026-12-12 | kube-proxy and node networking | Completes node path after CRI |
| 32 | 2026-12-13 | Node metrics and cAdvisor | Feeds autoscaling / capacity story |
| 33 | 2026-12-14 | Safe drain for upgrade | Forward ref in lesson 18 ("part 33") |
| 34 | 2026-12-15 | API server admission chain | Under the Hood depth |
| 35 | 2026-12-16 | Runtime class and cgroup hints | Paired with lesson 30 |
| 36 | 2026-12-17 | CRI troubleshooting lab | Bridge to scale-down |

**Uncertainty:** 31–36 topics are inferred from arc pacing and lesson 18; change when the 30–36 branch lands.

## Lessons 37–43 (this PR)

| Lesson | pubDate (22:00Z) | Topic | Notes |
|---|---|---|---|
| 37 | 2026-12-18 | Scaling down: cordon, drain, PDB, kind node removal, CA scale-down (docs) | Honours lesson 18 "part 37"; lab on `k8s-ep37` |
| 38 | 2026-12-19 | Under the Hood checkpoint lab 3 | Closes arc 27–38 |
| 39 | 2026-12-20 | AKS introduction: CLI, RG, what AKS owns | AKS arc 1 of 6 |
| 40 | 2026-12-21 | Create an AKS cluster (parameters, credentials) | May be doc-verified without live Azure |
| 41 | 2026-12-22 | Deploy the series web app on AKS | LoadBalancer |
| 42 | 2026-12-23 | AKS networking: Azure CNI vs kubenet | Microsoft Learn sources |
| 43 | 2026-12-24 | AKS upgrades and maintenance | Lesson 44 (not in scope) finishes AKS arc |