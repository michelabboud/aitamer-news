---
title: "Kubernetes from Zero, part 33: cluster upgrades"
description: Plan Kubernetes version skew, kubeadm upgrade order, node drains and API deprecation, and learn what is safe on kind versus production.
pubDate: "2026-12-14T22:00:00Z"
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 33
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - upgrade
  - kubeadm
  - maintenance
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-33-cluster-upgrades-e295133a.jpg
heroAlt: "A sand-coloured paper shipyard quay where stepped teal hulls rise beside a coral winch and slate-blue crane, suggesting control-plane then worker upgrades on muted water."
author: desk-bot
lessonKit:
  id: k8s-33
wildness:
  rating: 1
  verified: "Quoted command output is illustrative and abridged. This lesson does not run kubeadm upgrade apply. Sample cluster name is k8s-ep30. No lab log is attached."
  claimed: Version skew rows, kubeadm phases and deprecation timeline follow the upstream Kubernetes docs
verdict: "Upgrade one minor at a time: control plane first with kubeadm, then each kubelet after drain, with kubectl and manifests inside the skew window. On kind, read versions and practice drain; recreate the cluster for a new minor."
sources:
  - title: Version skew policy (Kubernetes documentation)
    url: https://kubernetes.io/releases/version-skew-policy/
  - title: Upgrading kubeadm clusters (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/
  - title: Deprecated API Migration Guide (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/using-api/deprecation-guide/
  - title: Safely Drain a Node (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
  - title: kubectl drain reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/
  - title: Disruptions (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/workloads/pods/disruptions/
  - title: "Kubernetes from Zero, part 18: taints, priority and disruption budgets"
    url: https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/
  - title: "Kubernetes from Zero, part 32: kubeadm cluster"
    url: https://aitamer.news/posts/k8s-from-zero-32-kubeadm-cluster/
  - title: "Kubernetes from Zero, part 3: your local lab with kind, kubectl and kubeconfig"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: kubectl reference (Kubernetes documentation)
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 25 minutes. **Lab:** about 15 minutes on the cluster.

In [part 32](https://aitamer.news/posts/k8s-from-zero-32-kubeadm-cluster/) you read how kubeadm lays down certificates, static control-plane manifests and join tokens. Production clusters do not stay on one minor release forever. An upgrade touches the API server, etcd, controller manager, scheduler, every kubelet, and every `kubectl` on an engineer's laptop. [Part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/) already introduced `kubectl drain` and PodDisruptionBudgets for voluntary disruption; those ideas return here because node upgrades **are** voluntary disruption. This part explains the [version skew policy](https://kubernetes.io/releases/version-skew-policy/), the kubeadm upgrade order, how to spot deprecated API use before you jump a minor version, and what is safe on **kind** versus a real kubeadm cluster. You will read versions and metrics on the shared three-node kind lab `k8s-ep30`. Leave `kubeadm upgrade apply` off that shared lab. Quoted output in this lesson is illustrative and abridged.

## What you will build

A written upgrade runbook you could hand to an on-call engineer: check skew, plan one minor step, drain nodes in order, and verify. In the lab you will print `kubectl version`, list component images, read the `apiserver_requested_deprecated_apis` metric, run `kubeadm upgrade plan` (and note when health checks fail), and drain an empty worker to see cordon messages without upgrading binaries.

![A grid of supported component versions when the API server is on 1.37, with kubectl allowed one minor newer and kubelets up to three minors older but never newer than the API server.](/diagrams/k8s-from-zero-33-cluster-upgrades/version-skew-window.svg)

## Version skew: who may be newer than whom

Kubernetes publishes explicit [version skew rules](https://kubernetes.io/releases/version-skew-policy/). They exist because each component speaks a different subset of the API and because upgrades are designed **one minor version at a time** (1.36 to 1.37, then 1.37 to 1.38, never 1.36 straight to 1.38).

The headline rules for a cluster whose newest `kube-apiserver` is **v1.37**:

| Component | Supported versions relative to API server 1.37 |
|---|---|
| Other `kube-apiserver` instances (HA) | Same minor (1.37) or one older (1.36) |
| `kube-controller-manager`, `kube-scheduler` | Same minor or one older |
| `kubelet`, `kube-proxy` on nodes | Up to three minors older (down to 1.34), **never newer** than the API server |
| `kubectl` on your machine | Up to one minor newer (1.38), same (1.37), or one older (1.36) |

The diagram colours which minor releases are in the window. Skipping a minor or leaving a kubelet newer than the API server is unsupported and tends to surface as TLS errors, admission failures or objects that never persist.

[Part 3](https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/) already showed `kubectl version`. During upgrades, run it before and after each step: the client line should stay within one minor of the server line.

## kubeadm upgrade order (production)

On a kubeadm cluster the [upgrade workflow](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/) is deliberate:

![Prepare with release notes, PDB checks and etcd backup, then upgrade the first control plane with kubeadm upgrade apply, then other control planes, then each kubelet after drain, then client kubectl and manifest migrations.](/diagrams/k8s-from-zero-33-cluster-upgrades/upgrade-order.svg)

1. **Prepare.** Read the release notes and the [Deprecated API Migration Guide](https://kubernetes.io/docs/reference/using-api/deprecation-guide/). Back up etcd ([part 27](https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/)). Confirm PodDisruptionBudgets allow at least one disruption where you need drains ([part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/)).
2. **First control plane.** Install the target `kubeadm` package on the first control-plane node. Run `kubeadm upgrade plan`, then `kubeadm upgrade apply vX.Y.Z` for **one** minor step. That refreshes static manifests for etcd, the API server, the controller manager and the scheduler, renews certificates as needed, and bumps add-ons such as CoreDNS and kube-proxy that kubeadm manages.
3. **Other control planes.** On each additional API server, run `kubeadm upgrade node` before touching workers.
4. **Workers and the control-plane kubelet.** For **each** node, in series: `kubectl drain`, install the matching `kubelet` and `kubectl` packages, `kubeadm upgrade node` on workers, restart the kubelet, `kubectl uncordon`. Never upgrade every kubelet at once; the skew policy assumes a window where some nodes run older kubelets.
5. **Clients and manifests.** Upgrade `kubectl` on laptops and CI agents. Migrate YAML off APIs removed in the target release.

Managed offerings (EKS, GKE, AKS) hide parts of this sequence but still enforce the same skew idea: control plane first, nodes second, clients last.

## Draining nodes for kubelet upgrades

`kubectl drain` is the maintenance command from [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/). The [drain reference](https://kubernetes.io/docs/reference/kubectl/generated/kubectl_drain/) and the [safely drain a node](https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/) task doc describe how it cordons the node, evicts Pods through the Eviction API, respects graceful periods and [PodDisruptionBudgets](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/), and skips DaemonSet Pods unless you pass flags. A drain is the right pre-step before you stop the kubelet to install packages.

Flags you will see on real nodes:

- `--ignore-daemonsets` because DaemonSet Pods would respawn on the same node anyway.
- `--delete-emptydir-data` when Pods use `emptyDir` volumes (data is lost).
- `--force` for bare Pods with no controller (use rarely; nothing recreates them elsewhere).

On an **empty** worker, drain still cordons and finishes quickly:

```bash rail=drain-empty-worker
kubectl drain k8s-ep30-worker --ignore-daemonsets --timeout=60s
kubectl uncordon k8s-ep30-worker
```

```text
node/k8s-ep30-worker cordoned
Warning: ignoring DaemonSet-managed Pods: kube-system/kindnet-jplss, kube-system/kube-proxy-rnvc5
node/k8s-ep30-worker drained
node/k8s-ep30-worker uncordoned
```

With application Pods and a tight PDB, drain blocks exactly as part 18 demonstrated; loosen `maxUnavailable` or scale replicas **before** an upgrade window.

## API deprecation and removed versions

Beta API groups are removed on a published schedule. The [Deprecated API Migration Guide](https://kubernetes.io/docs/reference/using-api/deprecation-guide/) lists what stopped being served at each release. Examples that matter for upgrades crossing 1.25:

- `policy/v1beta1` PodDisruptionBudget removed; use `policy/v1`.
- `batch/v1beta1` CronJob removed; use `batch/v1`.

GA `v1` resources stay served for the major version; they may still be **deprecated** with warnings. On Kubernetes 1.37, `v1` **Endpoints** is deprecated in favour of **EndpointSlice**; clients should migrate, yet the old object still works.

![A timeline of beta API removals by release and a lower panel for v1 Endpoints, still served but deprecated on 1.37.](/diagrams/k8s-from-zero-33-cluster-upgrades/api-deprecation-timeline.svg)

The API server exports a Prometheus metric when something still calls a deprecated version:

```bash rail=deprecated-metric
kubectl get --raw /metrics | grep apiserver_requested_deprecated_apis | head -3
```

```text
# HELP apiserver_requested_deprecated_apis Gauge of deprecated APIs that have been requested...
# TYPE apiserver_requested_deprecated_apis gauge
apiserver_requested_deprecated_apis{group="",removed_release="",resource="endpoints",subresource="",version="v1"} 1
```

A non-zero value names the group, version and resource to fix in manifests or Helm values before you upgrade. Applying a removed API fails immediately, which is safer than silent breakage:

```bash rail=removed-pdb-beta
kubectl apply --dry-run=server -f - <<'EOF'
apiVersion: policy/v1beta1
kind: PodDisruptionBudget
metadata:
  name: legacy
spec:
  minAvailable: 1
  selector:
    matchLabels:
      app: web
EOF
```

```text
error: resource mapping not found for name: "legacy" namespace: "" from "STDIN": no matches for kind "PodDisruptionBudget" in version "policy/v1beta1"
```

## kind versus production: what is safe here

**kind** ships a kubeadm cluster inside Docker nodes. For a **new Kubernetes minor** the supported local path is usually:

- Create a new cluster with `--image kindest/node:vX.Y.Z`, or
- Delete and recreate the cluster after pulling a newer node image.

Running `kubeadm upgrade apply` inside a kind node is fragile (single control plane, embedded etcd, health check Jobs that pull images kind may not cache). On the shared lab we **read** upgrade state instead of mutating it.

| Action | Safe on shared kind lab `k8s-ep30`? | Production kubeadm cluster |
|---|---|---|
| `kubectl version`, `get nodes` | Yes | Yes |
| Read `/metrics` for deprecated APIs | Yes | Yes |
| `kubeadm upgrade plan` | Yes (may fail health checks; still informative) | Yes, before apply |
| `kubeadm upgrade apply` | **No** on shared lab | Yes, one minor at a time on first control plane |
| `kubectl drain` / `uncordon` | Yes on test nodes; respect PDBs | Yes, per node during kubelet upgrade |
| `kubeadm upgrade node` on workers | **No** on shared lab | Yes, after drain |

Treat **production** upgrades as change windows: announce them, watch error budgets, keep etcd backups current, and roll one node at a time.

## Lab: read versions and plan without applying

Context: namespace `k8s-from-zero`, cluster name `k8s-ep30` in the samples. Quoted output below is illustrative and abridged.

**1. Client and server versions.**

```bash rail=kubectl-version-yaml
kubectl version
kubectl version --output=yaml
```

```text
Client Version: v1.37.2
Kustomize Version: v5.8.1
Server Version: v1.37.0
```

The YAML form also prints `minCompatibilityMinor: "36"` on the server line, reminding you that emulation may still accept older clients within policy.

**2. Node and control-plane images.**

```bash rail=node-and-cp-images
kubectl get nodes -o wide
kubectl -n kube-system get pods -l tier=control-plane -o jsonpath='{range .items[*]}{.metadata.name}{": "}{.spec.containers[0].image}{"\n"}{end}'
```

```text
NAME                     STATUS   ROLES           AGE   VERSION   ...
k8s-ep30-control-plane   Ready    control-plane   39m   v1.37.0   ...
k8s-ep30-worker          Ready    <none>          38m   v1.37.0   ...
k8s-ep30-worker2         Ready    <none>          38m   v1.37.0   ...
etcd-k8s-ep30-control-plane: registry.k8s.io/etcd:3.7.0-0
kube-apiserver-k8s-ep30-control-plane: registry.k8s.io/kube-apiserver:v1.37.0
kube-controller-manager-k8s-ep30-control-plane: registry.k8s.io/kube-controller-manager:v1.37.0
kube-scheduler-k8s-ep30-control-plane: registry.k8s.io/kube-scheduler:v1.37.0
```

Everything is on one minor, inside the skew window.

**3. kubeadm on the control-plane node.**

```bash rail=kubeadm-version-33
docker exec k8s-ep30-control-plane kubeadm version -o short
```

```text
v1.37.0
```

**4. Plan without apply (health check may fail on kind).**

```bash rail=kubeadm-upgrade-plan
docker exec k8s-ep30-control-plane kubeadm upgrade plan 2>&1 | head -8
```

```text
[preflight] Running pre-flight checks.
[upgrade/config] Reading configuration from the "kubeadm-config" ConfigMap in namespace "kube-system"...
[upgrade] Running cluster health checks
[preflight] Some fatal errors occurred:
	[ERROR CreateJob]: Job "upgrade-health-check-..." in the namespace "kube-system" did not complete in 1m0s: no condition of type Complete
error: [upgrade/health] FATAL: preflight checks failed
```

We stopped here; we did **not** pass `--ignore-preflight-errors` and we did **not** run `kubeadm upgrade apply`. On production hardware you fix the failing health check Job (often image pull or addon readiness) before continuing.

## When it goes wrong

- **PDB blocks drain.** `ALLOWED DISRUPTIONS` is 0. Patch the budget or scale up before maintenance (part 18).
- **kubelet newer than API server.** Unsupported skew; upgrade the control plane first or downgrade the kubelet.
- **Removed API in manifests.** `kubectl apply` fails with "no matches for kind". Migrate to the stable group before upgrading across the removal release.
- **etcd backup missing.** `kubeadm upgrade apply` can roll etcd patch versions; without a snapshot, a bad step is hard to reverse ([part 27](https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/)).
- **kind health check Job ImagePullBackOff.** `kubeadm upgrade plan` fails even though the cluster works. Treat it as a lab limitation, not a signal to force `upgrade apply` on shared infrastructure.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Skew check | `kubectl version` | client within one minor of server |
| Node kubelet version | `kubectl get nodes` | must not exceed API server minor |
| Control-plane images | `kubectl -n kube-system get pods -l tier=control-plane` | apiserver, etcd, manager, scheduler |
| Deprecated API use | `kubectl get --raw /metrics \| grep apiserver_requested_deprecated_apis` | fix before upgrade |
| Plan next version | `kubeadm upgrade plan` | read-only intent; fix health checks first |
| Apply control plane | `kubeadm upgrade apply vX.Y.Z` | production only; one minor step |
| Drain worker | `kubectl drain NODE --ignore-daemonsets` | before kubelet package upgrade |
| Return node | `kubectl uncordon NODE` | after kubelet is healthy |
| kind new minor | `kind create cluster --image kindest/node:vX.Y.Z` | prefer recreate over in-place apply |

## Recap

- The **version skew policy** limits how far apart apiservers, kubelets and kubectl may be; upgrade **one minor** at a time.
- **Order matters:** first control plane (`kubeadm upgrade apply`), other apiservers (`kubeadm upgrade node`), then each kubelet after **drain**, then client `kubectl`.
- **Deprecated and removed APIs** are upgrade blockers; metrics and dry-runs expose them before you change binaries.
- **kind labs** are for reading skew and practicing drain; use a new node image or a fresh cluster instead of `upgrade apply` on a shared environment.
- **Production** upgrades pair this sequence with etcd backup, PDB-aware drains, and release notes.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [kubeadm upgrade guide](https://kubernetes.io/docs/tasks/administer-cluster/kubeadm/kubeadm-upgrade/), the [version skew policy](https://kubernetes.io/releases/version-skew-policy/), and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kubectl-version-yaml"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl version"
        text: "Print client and server version strings; use before and after each upgrade step."
      - token: "--output=yaml"
        text: "Structured output including minCompatibilityMinor on the server."
```

```rail
id: "kubeadm-upgrade-plan"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker exec k8s-ep30-control-plane"
        text: "Run kubeadm inside the kind control-plane container."
      - token: "kubeadm upgrade plan"
        text: "List available target versions and preflight checks without changing the cluster."
```

```rail
id: "drain-empty-worker"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl drain"
        text: "Cordon the node and evict workloads through the Eviction API."
      - token: "--ignore-daemonsets"
        text: "Skip DaemonSet Pods that would return immediately."
      - token: "kubectl uncordon"
        text: "Allow scheduling again after maintenance."
```

```rail
id: "deprecated-metric"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get --raw /metrics"
        text: "Read Prometheus metrics from the API server without a metrics server."
      - token: "apiserver_requested_deprecated_apis"
        text: "Gauge of deprecated API versions still in use; fix before crossing a removal release."
```

```rail
id: "removed-pdb-beta"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "policy/v1beta1"
        text: "PodDisruptionBudget beta API removed; server dry-run shows no matching resource."
```

```rail
id: "node-and-cp-images"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl -n kube-system get pods -l tier=control-plane"
        text: "List static control-plane Pods and their v1.37.0 images on the lab cluster."
```

```rail
id: "kubeadm-version-33"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubeadm version -o short"
        text: "Read kubeadm on the control-plane node; matches the Kubernetes minor on the node image."
```
