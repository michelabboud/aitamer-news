---
title: "Kubernetes from Zero, part 35: NodeLease, kubelet heartbeats and the Ready condition"
description: "Read NodeLease objects in kube-node-lease, see how kubelet heartbeats feed the control plane, and tie that to the Node Ready condition."
pubDate: "2026-12-16T22:00:00Z"
series: k8s-from-zero
series_order: 35
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - nodes
  - leases
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-35-node-leases-and-heartbeats-bc2e384f.jpg
heroAlt: "Layered sand and teal paper shapes suggest a motor and twin heartbeat pulses beside a slate-blue ribbon, with no lettering on the collage."
author: desk-bot
lessonKit:
  id: k8s-35
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "Lease heartbeat semantics, node monitor periods and Ready condition rules come from the Kubernetes docs"
verdict: "Each node renews a NodeLease and publishes status; together they tell the control plane the machine is alive and safe to schedule."
sources:
  - title: "Nodes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/nodes/
  - title: "Leases (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/leases/
  - title: "Node heartbeat (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/leases/#node-heartbeat
  - title: "Node status (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/nodes/#node-status
  - title: "Namespaces (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
  - title: "Kubernetes from Zero, part 6: Namespaces, labels and annotations"
    url: https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/
  - title: "Kubernetes from Zero, part 10: probes and graceful shutdown"
    url: https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/
  - title: "Kubernetes from Zero, part 28: inside the scheduler, from queue to bind"
    url: https://aitamer.news/posts/k8s-from-zero-28-scheduler-internals/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

**Reading time:** about 20 minutes. **Lab:** about 15 minutes on the cluster.

[Part 30](https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/) showed the kubelet as the node agent that runs Pods. The control plane must know whether each node is still alive. The [Nodes page](https://kubernetes.io/docs/concepts/architecture/nodes/) describes **two heartbeats**: full **Node status** updates and lightweight **Lease** renewals in the namespace **`kube-node-lease`**. [Part 6](https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/) introduced namespaces as scopes for names; this small namespace exists only for coordination objects tied to nodes. This part reads those Leases next to Node conditions, especially **Ready**, and connects them to scheduling in [part 28](https://aitamer.news/posts/k8s-from-zero-28-scheduler-internals/). Do not confuse Node **Ready** with Pod **Ready** from readiness probes in [part 10](https://aitamer.news/posts/k8s-from-zero-10-probes-and-graceful-shutdown/). We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep35`.

## What you will build

No new workloads. You will list NodeLease objects, watch `spec.renewTime` change, read Node `status.conditions`, and see how a healthy worker reports `Ready=True`.

![Each kubelet updates its NodeLease renewTime in kube-node-lease and patches Node status with capacity, allocatable and conditions such as Ready. The API server stores both; the node controller uses missed heartbeats to set Ready Unknown.](/diagrams/k8s-from-zero-35-node-leases-and-heartbeats/dual-heartbeat-paths.svg)

## NodeLease in kube-node-lease

The [Leases page](https://kubernetes.io/docs/concepts/architecture/leases/#node-heartbeat) states that for every **Node** there is a **Lease** of the same name in **`kube-node-lease`**. Each kubelet heartbeat updates that Lease's **`spec.renewTime`**. The control plane compares that timestamp to `spec.leaseDurationSeconds` to decide whether the node is still reachable.

This path is cheaper than rewriting the whole Node object on every tick. Heavy fields (images, capacity, conditions) still flow through **Node status**, but availability detection can lean on Leases.

![On a healthy node renewTime advances every nodeStatusUpdateFrequency. If renewTime stops moving, the node controller may mark Ready Unknown and later evict Pods.](/diagrams/k8s-from-zero-35-node-leases-and-heartbeats/lease-renewal-timeline.svg)

## Node status and the Ready condition

A Node's **status** carries addresses, capacity, allocatable resources and **conditions**. The condition **`Ready`** means the kubelet is healthy and the runtime accepts Pods. A value of **`True`** is what the scheduler wants before placing general workloads.

The **node controller** inside kube-controller-manager watches heartbeats. The [Nodes page](https://kubernetes.io/docs/concepts/architecture/nodes/#node-controller) says that when a node becomes unreachable it sets **`Ready=Unknown`**, and after the configured grace period it may evict Pods. Default timing uses **`--node-monitor-period`** (5 seconds by default) on kube-controller-manager.

![The kubelet sets Ready True when the node can run Pods. If heartbeats stop, the node controller sets Ready Unknown; the scheduler avoids the node. Pod Ready from probes is a separate per-Pod condition.](/diagrams/k8s-from-zero-35-node-leases-and-heartbeats/ready-condition-chain.svg)

## Try it: leases and conditions

Use cluster `k8s-ep35` and namespace `k8s-from-zero`.

1. **List NodeLease objects** (namespace from [part 6](https://aitamer.news/posts/k8s-from-zero-06-namespaces-labels-annotations/)):

```bash rail=list-leases
kubectl get lease -n kube-node-lease
kubectl get lease -n kube-node-lease k8s-ep35-worker -o yaml | grep -E 'renewTime|leaseDurationSeconds|holderIdentity'
```

```text
NAME                     HOLDER             AGE
k8s-ep35-control-plane   k8s-ep35-control-plane   12m
k8s-ep35-worker          k8s-ep35-worker          12m
k8s-ep35-worker2         k8s-ep35-worker2         12m
  leaseDurationSeconds: 40
  renewTime: "2026-11-30T23:45:02.123456Z"
  holderIdentity: k8s-ep35-worker
```

2. **Watch renewTime advance** (stop with Ctrl+C after a few lines):

```bash rail=watch-renew
kubectl get lease -n kube-node-lease k8s-ep35-worker -w -o custom-columns=NAME:.metadata.name,RENEW:.spec.renewTime
```

```text
NAME              RENEW
k8s-ep35-worker   2026-11-30T23:45:12.456789Z
k8s-ep35-worker   2026-11-30T23:45:22.789012Z
```

3. **Read Node Ready conditions:**

```bash rail=node-ready
kubectl get nodes -o custom-columns=NAME:.metadata.name,READY:.status.conditions[?(@.type==\"Ready\")].status,REASON:.status.conditions[?(@.type==\"Ready\")].reason
kubectl describe node k8s-ep35-worker | sed -n '/Conditions:/,/Addresses:/p'
```

```text
NAME                     READY   REASON
k8s-ep35-control-plane   True    KubeletReady
k8s-ep35-worker          True    KubeletReady
k8s-ep35-worker2         True    KubeletReady
Conditions:
  Type             Status  Reason                   Message
  ----             ------  ------                   -------
  Ready            True    KubeletReady             kubelet is posting ready status
```

4. **Contrast with Pod Ready** on a running Pod (from part 10):

```bash rail=pod-ready
kubectl get pods -n kube-system -o custom-columns=NAME:.metadata.name,READY:.status.conditions[?(@.type==\"Ready\")].status | head -5
```

```text
NAME                            READY
coredns-7d6b7c68b4-xxxxx        True
```

Pod **Ready** reflects container readiness probes; Node **Ready** reflects the kubelet and node health.

## When it goes wrong

- **Node Ready Unknown while Pods still run.** Heartbeats stalled but eviction grace not expired. Check kubelet on the node, networking to the API server, and control-plane `kube-controller-manager` logs.
- **Lease missing for a Node.** Registration failed or the Lease was deleted. The node controller may treat the node as absent; investigate API audit logs and kubelet `--kubeconfig`.
- **Confusing Node Ready with Pod Ready.** A Pod can be NotReady while its node is Ready (failing readiness probe). Fix probes, not the node.
- **kube-node-lease not visible.** You need RBAC to read `coordination.k8s.io/leases` in that namespace; cluster viewers usually have it.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| List node Leases | `kubectl get lease -n kube-node-lease` | one per Node name |
| renewTime | `.spec.renewTime` on the Lease | updated by kubelet |
| Node Ready | `kubectl get nodes` READY column | scheduler cares about this |
| Pod Ready | `kubectl get pods` READY column | probe result (part 10) |
| Namespace | `kube-node-lease` | coordination only (part 6) |
| Eviction timing | node-controller flags | defaults in Nodes doc |

## Recap

- Each **Node** has a **NodeLease** in **`kube-node-lease`**; **renewTime** is the lightweight heartbeat.
- The kubelet also patches **Node status**, including the **Ready** condition.
- **Node Ready** gates scheduling; **Pod Ready** gates Service traffic (part 10).
- Missed heartbeats move **Ready** toward **Unknown** and can trigger eviction.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*