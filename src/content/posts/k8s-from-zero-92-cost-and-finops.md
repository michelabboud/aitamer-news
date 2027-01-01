---
title: "Kubernetes from Zero, part 92: Cost and FinOps"
description: "Rightsize CPU and memory requests, allocate spend with OpenCost, and mix on-demand nodes with spot capacity."
pubDate: "2027-02-11T22:00:00Z"
series: k8s-from-zero
series_order: 92
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - finops
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-92-cost-and-finops-f8b01056.jpg
heroAlt: "A paper balance holds two large crates on the left and three smaller crates on the right, above a navy node map with one idle node and loose crates on sand."
author: desk-bot
lessonKit:
  id: k8s-92
wildness:
  rating: 2
  verified: "Request Pod applied; kubectl describe nodes ran on kind 1 Jan 2027"
  claimed: "OpenCost v1.122.0 and install requirements from pages opened today"
verdict: "Pay for requested capacity, allocate that cost, and pack work onto the nodes you keep."
sources:
  - title: "Resource management for Pods and containers"
    url: https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/
  - title: "Kubernetes scheduler"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/
  - title: "OpenCost documentation"
    url: https://www.opencost.io/docs/
  - title: "OpenCost installation"
    url: https://www.opencost.io/docs/installation/install
  - title: "OpenCost releases"
    url: https://github.com/opencost/opencost/releases/latest
  - title: "OpenCost CNCF project page"
    url: https://www.cncf.io/projects/opencost/
  - title: "Kubernetes from Zero, part 90: Observability metrics"
    url: https://aitamer.news/posts/k8s-from-zero-90-observability-metrics/
---

A cluster bill is mostly node time. Kubernetes places Pods by their requests, not by the CPU they happen to use this minute. Idle requested capacity is still reserved. This lesson covers rightsizing, cost allocation, bin-packing, and spot nodes.

On 1 January 2027 this lab applied the request Pod below and ran `kubectl describe nodes` on kind. OpenCost was not installed. YAML follows the cited docs.

Checked on 1 January 2027: OpenCost **v1.122.0**, license **Apache-2.0**. The [OpenCost CNCF page](https://www.cncf.io/projects/opencost/) lists Incubating, moved 25 October 2024. The [install docs](https://www.opencost.io/docs/installation/install) say OpenCost requires Kubernetes 1.21 or later, officially supports Kubernetes 1.28 as of v1.105, and requires Prometheus. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. Why the scheduler uses requests, and why oversized requests waste node space.
2. How OpenCost allocates cluster cost to namespaces and workloads.
3. How bin-packing fills nodes, and how idle nodes still cost money.
4. How a mix of on-demand and spot nodes changes risk and price.

![Cluster spend is split by namespace and workload from usage and request data.](/diagrams/k8s-from-zero-92-cost-and-finops/cost-allocation.svg)

## Requests decide placement

[Resource management](https://kubernetes.io/docs/concepts/configuration/manage-resources-containers/) defines `requests` and `limits` for CPU and memory. The [scheduler](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) filters nodes by the Pod's requests. The kubelet enforces limits.

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: web
spec:
  containers:
    - name: web
      image: example/web:1
      resources:
        requests:
          cpu: "250m"
          memory: "256Mi"
        limits:
          cpu: "500m"
          memory: "512Mi"
```

If a Deployment requests 2 CPU and uses 0.2 CPU, the scheduler still reserves 2 CPU on a node. Other Pods cannot use that reserved amount. Rightsizing means setting requests near observed use, with headroom for spikes, then watching throttling and OOM kills.

![Oversized requests leave unused reserved space. Fitted requests pack more Pods on the same node.](/diagrams/k8s-from-zero-92-cost-and-finops/rightsizing-before-after.svg)

```shell
kubectl top pods -A
kubectl describe nodes
```

`kubectl top` shows current use. `kubectl describe nodes` shows allocated requests and limits. Compare those two views before you change a request.

## OpenCost

[OpenCost](https://www.opencost.io/docs/) allocates Kubernetes cost using usage, requests, and cloud pricing. The [install docs](https://www.opencost.io/docs/installation/install) require Prometheus. OpenCost reads metrics and pricing, then reports cost by namespace, Deployment, and other keys.

Allocation is a model. A namespace that requests a large share of a node is charged a large share of that node, even if the CPU graph is quiet. That is why rightsizing and cost reports belong together.

```shell
kubectl get pods -n opencost
```

That command lists OpenCost pods when the project is installed in that namespace.

## Bin-packing and idle cost

Bin-packing means placing Pods so fewer nodes are needed. The scheduler already packs by requests. Waste appears when:

- requests are far above use
- nodes cannot be scaled down because a Pod cannot move
- a DaemonSet or a local volume pins work to a node
- a cluster keeps spare nodes for a spike that never comes

Idle cost is node time with little useful work. Cluster autoscaling can remove empty or underused nodes when Pods can reschedule. A PodDisruptionBudget that is too tight can block that drain.

## Spot mix

Spot or preemptible nodes cost less and can disappear with short notice. Run interruptible work there: batch Jobs, extra replicas, CI runners. Keep a baseline of on-demand or reserved nodes for the control plane add-ons and for services that cannot restart quickly.

![A node pool mixes cheaper spot nodes with a stable on-demand baseline.](/diagrams/k8s-from-zero-92-cost-and-finops/spot-mix.svg)

A spot node that vanishes is a drain. Pods need to reschedule. Work that stores state on the node disk does not belong on spot.

## Try it

```shell
kubectl top pods -A
kubectl describe nodes
kubectl get pods -n opencost
```

On 1 January 2027, `kubectl describe nodes` printed allocated requests and limits. `kubectl get pods -n opencost` printed `No resources found in opencost namespace.` `kubectl top pods -A` failed with `Metrics API not available`.

## When it goes wrong

- **Pods stay Pending after a request increase.** No node has enough unreserved CPU or memory.
- **A cost report blames a quiet namespace.** That namespace still holds large requests.
- **Nodes do not scale down.** A Pod cannot be evicted, or requests still fill the node.
- **Spot nodes vanish and a service drops.** That service needed an on-demand baseline.

## Recap

- The scheduler places Pods by requests. Oversized requests waste node space.
- OpenCost allocates cluster cost from metrics and pricing.
- Idle nodes and unschedulable spare capacity still cost money.
- Spot nodes are cheaper and interruptible. Keep a stable baseline for critical work.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the OpenCost project.*

```rail
id: "read-cost"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl top pods -A"
        text: "Show current Pod CPU and memory use in every namespace."
      - token: "kubectl describe nodes"
        text: "Show allocated requests and limits on each node."
      - token: "kubectl get pods -n opencost"
        text: "List OpenCost pods when that namespace exists."
```
