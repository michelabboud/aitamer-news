---
title: "Kubernetes from Zero: what's new in Kubernetes 1.38"
description: "Kubernetes 1.38 shipped on 16 December 2026. This special episode covers the stable, beta and alpha changes a from-zero reader needs, what breaks on upgrade, and a short kind lab."
pubDate: "2027-01-08T09:00:00Z"
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - upgrade
draft: true
author: desk-bot
wildness:
  rating: 2
  verified: "Ran kind v0.33.0, built node v1.38.0, kubectl v1.38.0 on 1 Jan 2027"
  claimed: "DRA, gang scheduling and Dynamic Pods are cited from the v1.38 notes and left unrun"
verdict: "Upgrade one minor at a time, drop removed feature gates, and treat pod-level resources and stricter IP checks as the changes you will meet first."
sources:
  - title: "Kubernetes v1.38: The Lotus of the Heart (Kubernetes blog)"
    url: https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/
  - title: "Kubernetes 1.38 (Kubernetes releases)"
    url: https://kubernetes.io/releases/1.38/
  - title: "CHANGELOG-1.38.md at v1.38.0"
    url: https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/CHANGELOG/CHANGELOG-1.38.md
  - title: "CHANGELOG-1.38.md on master"
    url: https://raw.githubusercontent.com/kubernetes/kubernetes/master/CHANGELOG/CHANGELOG-1.38.md
  - title: "Kubernetes v1.38 release links (sig-release)"
    url: https://raw.githubusercontent.com/kubernetes/sig-release/master/releases/release-1.38/links.md
  - title: "v1.38 milestone (kubernetes/enhancements)"
    url: https://github.com/kubernetes/enhancements/milestone/40
  - title: "Stable enhancement issues in milestone v1.38"
    url: https://github.com/kubernetes/enhancements/issues?q=is%3Aissue+milestone%3Av1.38+label%3Astage%2Fstable
  - title: "KEP-4006 GA retarget pull request"
    url: https://github.com/kubernetes/enhancements/issues/6364
  - title: "kube_features.go at v1.38.0"
    url: https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/pkg/features/kube_features.go
  - title: "KEP-2837: Pod level resources"
    url: https://github.com/kubernetes/enhancements/issues/2837
  - title: "KEP-5419: Pod-level in-place resize"
    url: https://github.com/kubernetes/enhancements/issues/5419
  - title: "KEP-4815: DRA partitionable devices"
    url: https://github.com/kubernetes/enhancements/issues/4815
  - title: "KEP-5075: DRA consumable capacity"
    url: https://github.com/kubernetes/enhancements/issues/5075
  - title: "KEP-5007: DRA device binding conditions"
    url: https://github.com/kubernetes/enhancements/issues/5007
  - title: "KEP-3157: streaming lists for informers"
    url: https://github.com/kubernetes/enhancements/issues/3157
  - title: "KEP-4006: SPDY to WebSockets"
    url: https://github.com/kubernetes/enhancements/issues/4006
  - title: "KEP-3104: kuberc"
    url: https://github.com/kubernetes/enhancements/issues/3104
  - title: "KEP-4858: IP/CIDR validation"
    url: https://github.com/kubernetes/enhancements/issues/4858
  - title: "Deprecated API Migration Guide (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/using-api/deprecation-guide/
  - title: "Kubernetes Deprecation Policy"
    url: https://kubernetes.io/docs/reference/using-api/deprecation-policy/
  - title: "Feature Gates (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/
  - title: "Feature Gates (removed) (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates-removed/
  - title: "Virtual IPs and Service Proxies (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/networking/virtual-ips/
  - title: "Kubectl user preferences (kuberc) (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/kuberc/
  - title: "Resource Management for Pods and Containers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
  - title: "Resize CPU and Memory Resources assigned to Pods (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/resize-pod-resources/
  - title: "Resize CPU and Memory Resources assigned to Containers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/
  - title: "kind Quick Start"
    url: https://kind.sigs.k8s.io/docs/user/quick-start/
  - title: "kind v0.33.0 release notes"
    url: https://github.com/kubernetes-sigs/kind/releases/tag/v0.33.0
  - title: "Install and Set Up kubectl on Linux (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/
  - title: "Kubernetes from Zero, part 3: your local lab"
    url: https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/
  - title: "Kubernetes from Zero, part 5: kubectl essentials"
    url: https://aitamer.news/posts/k8s-from-zero-05-kubectl-essentials/
  - title: "Kubernetes from Zero, part 8: Services"
    url: https://aitamer.news/posts/k8s-from-zero-08-services/
  - title: "Kubernetes from Zero, part 10: probes and graceful shutdown"
    url: https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/
  - title: "Kubernetes from Zero, part 11: requests, limits and QoS classes"
    url: https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/
  - title: "Kubernetes from Zero, part 15: DaemonSets, Jobs and CronJobs"
    url: https://aitamer.news/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs/
  - title: "Kubernetes from Zero, part 17: scheduling basics"
    url: https://aitamer.news/posts/k8s-from-zero-17-scheduling-basics/
  - title: "Kubernetes from Zero, part 18: taints, priority and disruption budgets"
    url: https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/
  - title: "Kubernetes from Zero, part 23: kubectl power tools"
    url: https://aitamer.news/posts/k8s-from-zero-23-kubectl-power-tools/
  - title: "Kubernetes from Zero, part 25: autoscaling Pods"
    url: https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/
  - title: "Kubernetes from Zero, part 31: API machinery and admission"
    url: https://aitamer.news/posts/k8s-from-zero-31-api-machinery-and-admission/
  - title: "Kubernetes from Zero, part 33: cluster upgrades"
    url: https://aitamer.news/posts/k8s-from-zero-33-cluster-upgrades/
  - title: "Kubernetes from Zero, part 35: CRDs and operators"
    url: https://aitamer.news/posts/k8s-from-zero-35-crds-and-operators/
  - title: "Kubernetes from Zero, part 54: bare metal Kubernetes"
    url: https://aitamer.news/posts/k8s-from-zero-54-bare-metal-kubernetes/
---

**Reading time:** about 25 minutes. **Lab:** about 20 minutes on a kind cluster.

This is a standalone special in the Kubernetes from Zero series. It sits outside the numbered lessons. [Part 33](https://aitamer.news/posts/k8s-from-zero-33-cluster-upgrades/) already covered one-minor-at-a-time upgrades. Kubernetes v1.38.0, named The Lotus of the Heart, shipped on 16 December 2026 ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), [1.38 release page](https://kubernetes.io/releases/1.38/)). The release blog counts 69 enhancements: 12 Stable, 28 Beta and 29 Alpha. This episode picks the changes a from-zero reader will actually meet: Pod-level resources, stricter IP checks, kubectl and kuberc, removals, and the upgrade notes that can stop a cluster from coming back.

The official 1.38 tracking board is named on the [sig-release links page](https://raw.githubusercontent.com/kubernetes/sig-release/master/releases/release-1.38/links.md). That GitHub project page asked for a login when we opened it on 1 January 2027, so the Stable KEP list below comes from the [enhancements v1.38 milestone](https://github.com/kubernetes/enhancements/milestone/40) and the [stage/stable issue search](https://github.com/kubernetes/enhancements/issues?q=is%3Aissue+milestone%3Av1.38+label%3Astage%2Fstable). That search lists 12 Stable enhancement issues, the same 12 as the release blog. The same milestone and `stage/stable` label, searched without `is:issue`, returns 13 items covering those 12 Stable KEPs: KEP-4006 appears as both issue [#4006](https://github.com/kubernetes/enhancements/issues/4006) and pull request [#6364](https://github.com/kubernetes/enhancements/issues/6364). A milestone search with no stage filter returns 177 items, most of them pull requests.

## What this episode covers

You will read the headline GA, Beta and Alpha work, the removals and deprecations that matter on upgrade, and the kubectl changes. Then you will run a short lab. kind v0.33.0 still defaults to Kubernetes 1.37.0, and `kindest/node:v1.38.0` was not published when we checked, so the lab builds a 1.38 node image and uses that.

![Two containers with their own CPU and memory requests sit beside a Pod that also sets spec.resources, a shared budget the scheduler and kubelet use for the whole Pod.](/diagrams/k8s-from-zero-whats-new-1-38/pod-level-resource-budget.svg)

## Pod-level resources are Stable

[Part 11](https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/) taught container requests and limits. Kubernetes 1.38 graduates Pod-level resources to Stable. You can now set a shared CPU, memory and hugepage budget on the Pod itself with `spec.resources`. Containers in that Pod can share unused capacity inside the budget ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), [resource management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/)).

The docs mark the feature Stable since v1.38 and locked: setting the `PodLevelResources` gate is ignored. A Pod-level request must be at least the aggregate request of the containers. For CPU and memory, no single container limit may exceed the Pod-level limit, while the sum of container limits may. Pod-level values take precedence for scheduling, QoS class and Pod cgroup enforcement.

In-place resize of those Pod-level CPU and memory values is Stable in 1.38 according to the release blog, the [resize Pod resources](https://kubernetes.io/docs/tasks/configure-pod-container/resize-pod-resources/) page, and the [feature-gates](https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/) table, which marks `InPlacePodLevelResourcesVerticalScaling` Stable from 1.38. The [CHANGELOG-1.38 file at the v1.38.0 tag](https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/CHANGELOG/CHANGELOG-1.38.md) stops at v1.38.0-rc.1 and has no final v1.38.0 section. In that tagged file, and again in the v1.38.0-rc.0 section of the [master changelog](https://raw.githubusercontent.com/kubernetes/kubernetes/master/CHANGELOG/CHANGELOG-1.38.md), one bullet says the feature became GA in Kubernetes 1.37. The final v1.38.0 Feature section on master says the feature was promoted to GA. [`kube_features.go` at v1.38.0](https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/pkg/features/kube_features.go) records that GA at version 1.38 and locks the gate to its default. [Part 25](https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/) already resized container resources in place. The Pod-level path uses the same `resize` subresource. The release blog says resizing needs a container runtime that implements `UpdatePodSandboxResources`, which containerd and CRI-O do. The task doc recommends containerd v2.3.0 or later, or CRI-O v1.33.0 or later, so the runtime stays in sync, and says the kubelet proceeds best-effort on runtimes that do not implement the API yet. Once `spec.resources` is set, the task doc says it cannot be removed.

On Linux nodes that use `LimitedSwap`, the kubelet now derives swap limits for Pods with pod-level resources from the Pod memory settings. A Pod whose pod-level memory request equals its memory limit gets no swap, even if a container asks for less memory than its own limit ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/)). Check those workloads before you upgrade.

The matching Stable KEPs on the enhancements milestone are [#2837 Pod level resources](https://github.com/kubernetes/enhancements/issues/2837) and [#5419 in-place Pod-level resize](https://github.com/kubernetes/enhancements/issues/5419).

## Other Stable graduations

The release blog lists 12 Stable enhancements. Besides the two Pod-level items, these are the ones a from-zero reader is most likely to notice.

**DRA partitionable devices, consumable capacity and device binding conditions.** Dynamic Resource Allocation can advertise partitions of a device, let unrelated claims share capacity on one device, and wait to bind a Pod until a device reports that it is ready. `DRAPartitionableDevices` is locked on. The KEPs are [#4815](https://github.com/kubernetes/enhancements/issues/4815), [#5075](https://github.com/kubernetes/enhancements/issues/5075) and [#5007](https://github.com/kubernetes/enhancements/issues/5007). This episode only names the graduation.

**Streaming lists for informers.** Informers open a watch that is fulfilled from the API server watch cache and finish with a bookmark. They no longer page through the data from etcd. `WatchList` and `WatchListClient` are locked on ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), KEP [#3157](https://github.com/kubernetes/enhancements/issues/3157)). [Part 31](https://aitamer.news/posts/k8s-from-zero-31-api-machinery-and-admission/) is the place to reread how clients talk to the API server.

**WebSocket streaming in kubectl.** `kubectl exec`, `attach`, `cp` and `port-forward` try WebSockets first and fall back to SPDY. The API server and kubelet gates are locked on (KEP [#4006](https://github.com/kubernetes/enhancements/issues/4006)). [Part 5](https://aitamer.news/posts/k8s-from-zero-05-kubectl-essentials/) is the kubectl basics lesson.

**kuberc is Stable.** Preferences live in `kubectl.config.k8s.io/v1`. Files that still use `v1alpha1` or `v1beta1` are read and marked deprecated ([kuberc docs](https://kubernetes.io/docs/reference/kubectl/kuberc/), KEP [#3104](https://github.com/kubernetes/enhancements/issues/3104)). [Part 23](https://aitamer.news/posts/k8s-from-zero-23-kubectl-power-tools/) introduced kuberc while it was still Beta, and its sample file still uses `v1beta1`. New files should use `v1`.

**Strict IP and CIDR validation.** Leading-zero IPv4 addresses, IPv4-mapped IPv6 addresses such as `::ffff:1.2.3.4`, and ambiguous CIDRs are rejected. The `StrictIPCIDRValidation` gate is Stable. Existing stored values keep working until an update touches them. Write the canonical form `5.6.7.8` ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), KEP [#4858](https://github.com/kubernetes/enhancements/issues/4858)). Search `dnsConfig.nameservers`, `hostAliases`, `loadBalancerSourceRanges` and `clusterIPs` before you upgrade.

The other Stable items on the blog and the milestone are future conformance-test marking, publishing ktesting, and moving kubernetes-mixin to the kubernetes-sigs organisation. They matter to contributors more than to a first cluster.

## Beta and Alpha work worth knowing

Workload-aware scheduling stays opt-in in 1.38. Gang scheduling and workload-aware preemption were already Beta in 1.37. This release moves topology-aware scheduling, the CompositePodGroup API, reusable scheduling APIs and Job integration to Beta. A Job can express scheduling needs in `spec.scheduling`. `PodGroupPreemptionPolicy` is merged into `GenericWorkload` ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/)). [Part 15](https://aitamer.news/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs/) and [part 17](https://aitamer.news/posts/k8s-from-zero-17-scheduling-basics/) are the live lessons those ideas sit on.

Other Beta items from the blog that touch earlier lessons:

- gRPC probes can use TLS without certificate verification by setting `mode: TLS` ([part 10](https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/)).
- HTTP probes can use HTTP/2 cleartext with `protocol: HTTP2`.
- Container stop signals can be set in the Pod spec. The master changelog says `ContainerStopSignals` is Beta and on by default.
- CRI list calls can stream results on nodes with very large container counts.
- API server write throughput work, with `ConsistentGetFromCache` on by default.
- Scheduler preemption for deferred in-place resizes is Beta and on by default ([container resize docs](https://kubernetes.io/docs/tasks/configure-pod-container/resize-container-resources/)).

Alpha items a from-zero reader should recognise, without turning them on in a first lab:

- Dynamic Pods: with `DynamicContainers`, you can add and remove regular containers on eligible running Linux Pods through `pods/dynamic`. A second gate, `DynamicNodeLocalEphemeralVolumes`, extends that to node-local ephemeral volumes. The release blog names `emptyDir`, `configMap` and `secret`. The changelog also lists `projected` and `image`. The default `admin`, `edit` and `view` roles omit update on `pods/dynamic` ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), [CHANGELOG-1.38 on master](https://raw.githubusercontent.com/kubernetes/kubernetes/master/CHANGELOG/CHANGELOG-1.38.md)).
- Per-container `ulimits` in the container SecurityContext.
- API server authentication to admission webhooks with a short-lived bound token.
- Workload-aware scheduling for Deployments behind `WorkloadWithDeployment`. Gang scheduling in that Alpha requires the `Recreate` strategy.
- Named rules on Job pod failure policies.
- EvictionRequest and Eviction APIs behind `EvictionRequestAPI`.

## Removals and deprecations

The [deprecated API migration guide](https://kubernetes.io/docs/reference/using-api/deprecation-guide/) we opened on 1 January 2027 still ends its removed-API list at v1.32. The 1.38 removals are in the release blog and CHANGELOG-1.38. The [deprecation policy](https://kubernetes.io/docs/reference/using-api/deprecation-policy/) says a feature gate is expected to be removed after the feature has been GA and the deprecation window has passed. The [removed feature-gates page](https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates-removed/) lists gates whose removal version is 1.38, including `NFTablesProxyMode`, `MultiCIDRServiceAllocator`, `PreferSameTrafficDistribution` and `DisableAllocatorDualWrite`.

**APIs removed.** `metrics.k8s.io/v1alpha1` is gone. The changelog says clients still using it should move to `metrics.k8s.io/v1` or `metrics.k8s.io/v1beta1`. The release blog says `metrics.k8s.io/v1` went Stable in v1.37. `apidiscovery.k8s.io/v2beta1` and the `AggregatedDiscoveryRemoveBetaType` gate are gone. Clients should use `apidiscovery.k8s.io/v2` ([release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/)).

**Feature gates removed.** A batch of gates for long-stable features was removed. The blog names `DynamicResourceAllocation`, `NodeSwap`, `SeparateTaintEvictionController`, `PodSchedulingReadiness`, `MatchLabelKeysInPodAffinity`, `RelaxedEnvironmentVariableValidation`, `CustomResourceFieldSelectors`, `CRDValidationRatcheting`, `ExecProbeTimeout`, `SystemdWatchdog`, `KubeletTracing` and `SupplementalGroupsPolicy`. The features stay. The switches are gone. If a component config still sets one of those gates, take it out before you upgrade. The [master CHANGELOG-1.38](https://raw.githubusercontent.com/kubernetes/kubernetes/master/CHANGELOG/CHANGELOG-1.38.md) says `DynamicResourceAllocation` had been locked on since v1.35 and is now unconditionally enabled. The [file at the v1.38.0 tag](https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/CHANGELOG/CHANGELOG-1.38.md) says the same in its earlier sections. The live [feature-gates](https://kubernetes.io/docs/reference/command-line-tools-reference/feature-gates/) table we opened the same day still listed `DynamicResourceAllocation` as Stable from 1.35 with an empty removal version, so treat the changelog and the release blog as the upgrade source for that gate. [Part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/) is the taint lesson; taint eviction stays, and can still be turned off with `--controllers=-taint-eviction-controller`. [Part 35](https://aitamer.news/posts/k8s-from-zero-35-crds-and-operators/) is the CRD lesson; field selectors and validation ratcheting stay on.

**IPVS stays available in 1.38.** The [virtual IPs page](https://kubernetes.io/docs/reference/networking/virtual-ips/) says `ipvs` mode has been deprecated since v1.35, will be disabled by default from v1.40 unless `KubeProxyIPVS` is set, and will be removed in v1.43. In Kubernetes 1.38 the default kube-proxy mode is still `iptables`. A future release will change that default to `nftables`. [Part 8](https://aitamer.news/posts/k8s-from-zero-08-services/) introduced Services. [Part 54](https://aitamer.news/posts/k8s-from-zero-54-bare-metal-kubernetes/) already mentioned IPVS and MetalLB `strictARP`. If a cluster still runs IPVS, plan the move. Kubernetes 1.38 keeps the mode available.

**kubectl removals.** The `KUBECTL_REMOTE_COMMAND_WEBSOCKETS` and `KUBECTL_PORT_FORWARD_WEBSOCKETS` variables are gone. kubectl always tries WebSockets first. In kuberc `v1`, a credential-plugin allowlist entry takes `command` only; the old `name` alias is gone. kubectl no longer downloads `/openapi/v2`. `kubectl explain --output=plaintext-openapiv2` is deprecated.

## What breaks on upgrade

Read the Urgent Upgrade Notes in the [master CHANGELOG-1.38](https://raw.githubusercontent.com/kubernetes/kubernetes/master/CHANGELOG/CHANGELOG-1.38.md) before you move a real cluster. The [file at the v1.38.0 tag](https://raw.githubusercontent.com/kubernetes/kubernetes/v1.38.0/CHANGELOG/CHANGELOG-1.38.md) stops at v1.38.0-rc.1 and has no final v1.38.0 section, so the notes below come from the v1.38.0 section on master. The notes that most often stop an upgrade or change numbers you already graph:

- On Windows, `node_memory_working_set_bytes`, `pod_memory_working_set_bytes` and `container_memory_working_set_bytes` now report committed memory. Names stay the same. Readings used by metrics-server and `kubectl top` may rise with no workload change.
- The kubelet refuses to start if the `kubelet` user subordinate ID range in `/etc/subuid` and `/etc/subgid` ends at or past 4294967295. Pods that already received the invalid range can also block kubelet start until those Pods are deleted or the node is drained.
- JWK parsing rejects RSA keys larger than 4096 bits, so an external OIDC issuer that uses a larger key stops authenticating. On master, that item is an Urgent Upgrade Note in the v1.38.0 section. The tagged file records the same change under v1.38.0-beta.0, Bug or Regression.
- The kubelet rejects env-file entries such as `KEY='value'#suffix`. Put a space or tab before a comment, or move a literal suffix inside the quotes.
- Custom scheduler plugins that call `PodGroupSchedulingFunc` must pass a `PodGroupCycleState`. Out-of-tree plugins that use `NominatedPodsForNode` must pass a logger as the first argument.

Under Changes by Kind, API Change, the master v1.38.0 section says custom scheduler plugins are skipped during deferred pod resize evaluation unless they opt in through `RelevancePlugin`.

Also drop every removed feature gate, search for leading-zero IPs, and move kuberc files to `v1`. [Part 33](https://aitamer.news/posts/k8s-from-zero-33-cluster-upgrades/) still applies: upgrade one minor at a time.

![Six checks before a 1.38 upgrade: removed feature gates, IP address form, kubectl environment variables, kuberc version, LimitedSwap Pods, and kube-proxy mode.](/diagrams/k8s-from-zero-whats-new-1-38/upgrade-checks-before-1-38.svg)

## kubectl changes

kubectl 1.38 is the client that matches this release. The install docs still say a client may be one minor away from the cluster ([install kubectl](https://kubernetes.io/docs/tasks/tools/install-kubectl-linux/)).

- kuberc graduates to Stable with `kubectl.config.k8s.io/v1`.
- WebSocket streaming is Stable; the opt-out variables are gone.
- `apply`, `create`, `replace` and `diff` use `/openapi/v3` and server-side validation. `explain` no longer falls back to v2.
- `--subresource=resize` still needs kubectl v1.32 or later.

## Lab: a 1.38 cluster, Pod-level resources, and a rejected IP

[Part 3](https://aitamer.news/posts/k8s-from-zero-03-your-local-lab/) used kind for a disposable cluster. kind v0.33.0, published 26 August 2026, defaults to Kubernetes 1.37.0 and lists pre-built images for 1.37.0, 1.36.4, 1.35.8 and 1.34.11 ([kind v0.33.0](https://github.com/kubernetes-sigs/kind/releases/tag/v0.33.0)). On 1 January 2027, `docker pull kindest/node:v1.38.0` returned `not found`. The kind docs say you can build a node image from a release with `kind build node-image v1.38.0` ([kind Quick Start](https://kind.sigs.k8s.io/docs/user/quick-start/)). That is what this lab used. The node image is the locally built `kindest/node:v1.38.0`.

```bash rail=lab-cluster
kind version
kind build node-image v1.38.0 --image kindest/node:v1.38.0
kind create cluster --name k8s138 --image kindest/node:v1.38.0
kubectl version
kubectl get nodes
```

```text
kind v0.33.0 go1.26.7 linux/amd64
Image "kindest/node:v1.38.0" build completed.
Creating cluster "k8s138" ...
 ✓ Ensuring node image (kindest/node:v1.38.0)
 ✓ Preparing nodes
 ✓ Writing configuration
 ✓ Starting control-plane
 ✓ Installing CNI
 ✓ Installing StorageClass
Set kubectl context to "kind-k8s138"

Client Version: v1.38.0
Kustomize Version: v5.8.3
Server Version: v1.38.0

NAME                   STATUS   ROLES           AGE   VERSION
k8s138-control-plane   Ready    control-plane   23s   v1.38.0
```

The node was `NotReady` for the first few seconds after create, then `Ready`.

The kube-proxy ConfigMap on that cluster set `mode: iptables`.

Save this as `pod-level.yaml`. Two pause containers each request 50m CPU and 32Mi memory. The Pod budget is 100m / 200m CPU and 64Mi / 128Mi memory.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: pod-level-demo
spec:
  containers:
  - name: pause
    image: registry.k8s.io/pause:3.10
    resources:
      requests:
        cpu: 50m
        memory: 32Mi
  - name: pause-b
    image: registry.k8s.io/pause:3.10
    resources:
      requests:
        cpu: 50m
        memory: 32Mi
  resources:
    requests:
      cpu: 100m
      memory: 64Mi
    limits:
      cpu: 200m
      memory: 128Mi
```

```bash rail=apply-pod-level
kubectl apply -f pod-level.yaml
kubectl wait --for=condition=Ready pod/pod-level-demo --timeout=120s
kubectl get pod pod-level-demo
kubectl get pod pod-level-demo -o jsonpath='{.spec.resources}{"\n"}{.status.resources}{"\n"}{.status.qosClass}{"\n"}'
```

```text
pod/pod-level-demo created
pod/pod-level-demo condition met
NAME             READY   STATUS    RESTARTS   AGE
pod-level-demo   2/2     Running   0          1s
{"limits":{"cpu":"200m","memory":"128Mi"},"requests":{"cpu":"100m","memory":"64Mi"}}
{"limits":{"cpu":"200m","memory":"128Mi"},"requests":{"cpu":"100m","memory":"64Mi"}}
Burstable
```

Resize the Pod-level CPU without recreating the Pod:

```bash rail=resize-pod-level
kubectl patch pod pod-level-demo --subresource resize --patch '{"spec":{"resources":{"requests":{"cpu":"150m"},"limits":{"cpu":"250m"}}}}'
kubectl get pod pod-level-demo -o jsonpath='spec={.spec.resources}{"\n"}status={.status.resources}{"\n"}allocated={.status.allocatedResources}{"\n"}'
```

```text
pod/pod-level-demo patched
spec={"limits":{"cpu":"250m","memory":"128Mi"},"requests":{"cpu":"150m","memory":"64Mi"}}
status={"limits":{"cpu":"250m","memory":"128Mi"},"requests":{"cpu":"150m","memory":"64Mi"}}
allocated={"cpu":"150m","memory":"64Mi"}
```

A leading-zero address is rejected. Save this as `leading-zero.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: leading-zero-ip
spec:
  hostAliases:
  - ip: "012.000.001.002"
    hostnames:
    - example.local
  containers:
  - name: pause
    image: registry.k8s.io/pause:3.10
```

```bash rail=apply-leading-zero
kubectl apply -f leading-zero.yaml
```

```text
The Pod "leading-zero-ip" is invalid: spec.hostAliases[0].ip: Invalid value: "012.000.001.002": must not have leading 0s
```

The same Pod with a canonical address is accepted. Save this as `canonical-ip.yaml`. Change `metadata.name` to `canonical-ip` and set `ip` to `"12.0.1.2"`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: canonical-ip
spec:
  hostAliases:
  - ip: "12.0.1.2"
    hostnames:
    - example.local
  containers:
  - name: pause
    image: registry.k8s.io/pause:3.10
```

```bash rail=apply-canonical-ip
kubectl apply -f canonical-ip.yaml
kubectl get pod canonical-ip
```

```text
pod/canonical-ip created
NAME           READY   STATUS    RESTARTS   AGE
canonical-ip   1/1     Running   0          1s
```

Two kubectl checks from this release. `/pause` keeps running, so the exec command uses `timeout 3`. You can also run the exec without `timeout` and press Ctrl-C. The explain output and the `-v=6` output below are abridged.

```bash rail=explain-and-exec
kubectl explain --output=plaintext-openapiv2 pod.spec.resources
timeout 3 kubectl exec -v=6 pod-level-demo -c pause -- /pause 2>&1 | grep -i websocket
```

```text
warning: --output=plaintext-openapiv2 is deprecated and will be removed in a future release. Use --output=plaintext.
KIND:     Pod
VERSION:  v1

RESOURCE: resources <Object>

I0101 17:45:18.212360   71375 websocket.go:134] "Subprotocol negotiated" protocol="v5.channel.k8s.io"
I0101 17:45:18.212436   71375 websocket.go:269] "Websocket read starts" deadline="1m1s"
```

A kuberc file in the Stable `v1` form can still define an alias. Save this as `kuberc.yaml`. This lab used a one-alias file that defaults `get` output to JSON:

```yaml
apiVersion: kubectl.config.k8s.io/v1
kind: Preference
aliases:
- name: getn
  command: get
  options:
  - name: output
    default: json
```

```bash rail=kuberc-getn
KUBERC=$PWD/kuberc.yaml kubectl getn pod/pod-level-demo
```

```text
{
    "apiVersion": "v1",
    "kind": "Pod",
    "metadata": {
        "annotations": {
            "kubectl.kubernetes.io/last-applied-configuration": "{\"apiVersion\":\"v1\",\"kind\":\"Pod\",\"metadata\":{\"annotations\":{},\"name\":\"pod-level-demo\",\"namespace\":\"default\"},\"spec\":{\"containers\":[{\"image\":\"registry.k8s.io/pause:3.10\",\"name\":\"pause\",\"resources\":{\"requests\":{\"cpu\":\"50m\",\"memory\":\"32Mi\"}}},{\"image\":\"registry.k8s.io/pause:3.10\",\"name\":\"pause-b\",\"resources\":{\"requests\":{\"cpu\":\"50m\",\"memory\":\"32Mi\"}}}],\"resources\":{\"limits\":{\"cpu\":\"200m\",\"memory\":\"128Mi\"},\"requests\":{\"cpu\":\"100m\",\"memory\":\"64Mi\"}}}}\n"
        },
        "creationTimestamp": "2027-01-01T17:45:14Z",
        "generation": 2,
        "name": "pod-level-demo",
        "namespace": "default",
        "resourceVersion": "2858",
        "uid": "ccbc03d9-42c8-4653-ba24-625b6288b3b3"
    },
```

The command printed the full Pod object as JSON. The opening lines above are abridged.

When you are done:

```bash rail=cleanup-cluster
kind delete cluster --name k8s138
```

## What to remember

- Kubernetes 1.38.0 shipped on 16 December 2026. Upgrade from 1.37, one minor at a time.
- Pod-level resources and in-place Pod-level resize are Stable and on by default on Linux.
- Strict IP and CIDR checks now reject leading-zero and IPv4-mapped addresses on new writes.
- Drop removed feature gates, including `DynamicResourceAllocation`. DRA itself stays on.
- IPVS stays deprecated. Kubernetes 1.38 still defaults kube-proxy to iptables.
- kubectl 1.38 treats kuberc `v1` as Stable, prefers WebSockets, and warns on `plaintext-openapiv2`.
- kind v0.33.0 has no published `kindest/node:v1.38.0` image. Build one, or wait for a kind release that ships it.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes v1.38 release blog](https://kubernetes.io/blog/2026/12/16/kubernetes-v1-38-release/), the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: lab-cluster
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kind version
        text: Print the kind version used for this lab.
      - token: kind build node-image
        text: Build a node image from the named Kubernetes release.
      - token: kind create cluster
        text: Create a local cluster from that node image.
      - token: kubectl version
        text: Print the client and server versions.
      - token: kubectl get nodes
        text: List nodes and confirm the cluster is Ready.
```

```rail
id: apply-pod-level
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl apply
        text: Create or update the Pod from the saved manifest.
      - token: kubectl wait
        text: Wait until the Pod reports Ready.
      - token: kubectl get pod
        text: Show the Pod and its Pod-level resources and QoS class.
```

```rail
id: resize-pod-level
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl patch
        text: Change the live Pod object.
      - token: --subresource resize
        text: Send the change to the Pod resize subresource.
      - token: kubectl get pod
        text: Read spec, status, and allocated Pod-level resources.
```

```rail
id: apply-leading-zero
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl apply
        text: Submit the Pod whose hostAliases IP uses leading zeros.
      - token: leading-zero.yaml
        text: The saved manifest the API server rejects.
```

```rail
id: apply-canonical-ip
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl apply
        text: Create the Pod whose hostAliases IP uses the canonical form.
      - token: kubectl get pod
        text: Confirm the canonical-ip Pod is running.
```

```rail
id: explain-and-exec
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl explain
        text: Print the schema for Pod-level resources.
      - token: --output=plaintext-openapiv2
        text: Ask for the deprecated OpenAPI v2 explain format.
      - token: timeout 3
        text: Stop the hanging exec after three seconds.
      - token: kubectl exec
        text: Run a command in the pause container.
      - token: "-v=6"
        text: Raise kubectl logging so the WebSocket lines appear.
      - token: grep -i websocket
        text: Keep only the WebSocket log lines.
```

```rail
id: kuberc-getn
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: KUBERC
        text: Point kubectl at the saved Preference file.
      - token: kubectl getn
        text: Run the getn alias defined in that file.
```

```rail
id: cleanup-cluster
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kind delete cluster
        text: Delete the disposable lab cluster.
      - token: --name k8s138
        text: Name the cluster created earlier in this lab.
```

