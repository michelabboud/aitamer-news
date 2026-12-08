---
title: "Kubernetes from Zero, part 37: scaling down the cluster, drains and node removal"
description: "Shrink safely: cordon and drain a node, respect PodDisruptionBudgets, remove a kind worker, and read how Cluster Autoscaler scale-down works in the cloud."
pubDate: "2026-12-18T22:00:00Z"
series: k8s-from-zero
series_order: 37
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - drain
  - nodes
  - cluster-autoscaler
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-37-scaling-down-the-cluster-277747d5.jpg
heroAlt: "A sand-coloured paper-cut pier holds two wooden rafts, each carrying a coral crate, while a slate-blue crane lifts a third coral crate and a rust-red hook on ropes raises an empty third raft away over dusty-blue layered water."
author: desk-bot
lessonKit:
  id: k8s-37
wildness:
  rating: 1
  verified: "Lab on kind v0.33.0 (v1.37.0, kubectl v1.37.2, containerd 2.3.4): cordon, drain, remove node, 30 Nov 2026"
  claimed: "Cluster Autoscaler defaults come from kubernetes.io and the Cluster Autoscaler FAQ on GitHub"
verdict: "Scaling down is voluntary disruption: cordon so nothing new lands, drain so workloads move with respect to PDBs, then delete the Node and the machine behind it."
sources:
  - title: "Nodes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/nodes/
  - title: "Safely Drain a Node (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/
  - title: "Pod Disruption Budget (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/disruptions/
  - title: "Node Autoscaling (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/
  - title: "FAQ (Kubernetes Autoscaler, GitHub)"
    url: https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md
  - title: "Kubernetes from Zero, part 18: taints, priority and disruption"
    url: https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/
  - title: "Kubernetes from Zero, part 29: controllers, reconcile loops and garbage collection"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/) you met **voluntary disruption**: an action someone chooses on purpose, such as draining a node for an upgrade or **scaling down the cluster**. That is different from a crash or a cloud VM that disappears. In the Under the Hood arc you have traced etcd, the scheduler, controllers, and the kubelet; this is lesson 11 of 12 in that arc. This part closes the shrink side of node life: how to remove a worker without surprising the apps on it. By the end you can cordon a node, drain it with the Eviction API, see a PodDisruptionBudget block an unsafe drain, remove a kind worker container, and explain what Cluster Autoscaler does on AKS or EKS when a node has been empty too long. You need kind v0.33.0, kubectl v1.37.2, and Docker so you can delete a kind node container. We tested on a three-node cluster named `k8s-ep37` (one control plane, two workers) and the namespace `k8s-from-zero`.

## What you will build

A four-replica `web` Deployment on `registry.k8s.io/pause:3.10`, spread across two workers. You cordon and drain one worker, watch evictions recreate Pods on the survivor, then delete the drained node from the API and remove its kind container. You add a `PodDisruptionBudget` with `minAvailable: 4` and run `kubectl drain` with `--dry-run=server` to read the PDB error. Finally you read the Cluster Autoscaler scale-down rules from the docs (kind does not ship CA).

![Three steps: cordon marks the node SchedulingDisabled; drain evicts web Pods through the eviction API and the Deployment replaces them on the other worker; docker rm and kubectl delete node remove the machine from the cluster.](/diagrams/k8s-from-zero-37-scaling-down-the-cluster/voluntary-scale-down-flow.svg)

## Voluntary scale-down in order

The [safely drain a node task](https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/) describes the sequence operators follow before a node leaves:

1. **Cordon** (`kubectl cordon`) sets `spec.unschedulable` so no new Pods are placed on the node. Running Pods stay.
2. **Drain** (`kubectl drain`) evicts remaining Pods (respecting DaemonSets unless you pass `--ignore-daemonsets`, and respecting PDBs). The Eviction API gives each Pod a graceful termination.
3. **Delete the Node object** so the API no longer lists the machine. On a cloud cluster you also delete the VM or remove it from the node group; on kind you remove the Docker container that backs the node.

The [safely drain a node task](https://kubernetes.io/docs/tasks/administer-cluster/safely-drain-node/) also applies when you remove a worker from the API: drain first so controllers can reschedule stateless Pods elsewhere. Stateful workloads need extra care (volumes, ordering), which this lesson does not cover.

**Safety banner.** These commands are for your local kind cluster only. Do not cordon or drain nodes in a shared or production cluster without a change ticket and an owner who approved the maintenance window.

## Lab: three nodes, drain one, remove it

Create a cluster with two workers (the same shape as part 28):

```bash rail=kind-config-ep37
cat <<'EOF' | kind create cluster --name k8s-ep37 --config -
kind: Cluster
apiVersion: kind.x-k8s.io/v1alpha4
nodes:
- role: control-plane
- role: worker
- role: worker
EOF
kubectl create namespace k8s-from-zero
kubectl -n k8s-from-zero create deployment web --image=registry.k8s.io/pause:3.10 --replicas=4
```

Wait until all nodes are `Ready` and four Pods are `Running`:

```bash rail=get-nodes-pods-ep37
kubectl get nodes
kubectl get pods -n k8s-from-zero -o wide
```

```text
NAME                     STATUS   ROLES           AGE   VERSION
k8s-ep37-control-plane   Ready    control-plane   30s   v1.37.0
k8s-ep37-worker          Ready    <none>          21s   v1.37.0
k8s-ep37-worker2         Ready    <none>          21s   v1.37.0
```

Illustrative output from our 30 Nov reference run: four `web` Pods split across `k8s-ep37-worker` and `k8s-ep37-worker2` (two on each). Your Pod names differ; the pattern is what matters.

Cordon and drain `worker2`:

```bash rail=drain-worker2
kubectl cordon k8s-ep37-worker2
kubectl drain k8s-ep37-worker2 --ignore-daemonsets --delete-emptydir-data --grace-period=30 --timeout=120s
```

```text
node/k8s-ep37-worker2 cordoned
Warning: ignoring DaemonSet-managed Pods: kube-system/kindnet-fn2v7, kube-system/kube-proxy-5kst9
evicting pod k8s-from-zero/web-678fc4f97c-tp74l
evicting pod k8s-from-zero/web-678fc4f97c-p922n
pod/web-678fc4f97c-tp74l evicted
pod/web-678fc4f97c-p922n evicted
node/k8s-ep37-worker2 drained
```

List nodes and Pods again. `worker2` shows `SchedulingDisabled` until you delete it. All four `web` Pods run on `k8s-ep37-worker`:

```bash rail=after-drain
kubectl get nodes
kubectl get pods -n k8s-from-zero -o wide
```

Remove the kind node container, then delete the Node object:

```bash rail=delete-kind-node
docker rm -f k8s-ep37-worker2
kubectl delete node k8s-ep37-worker2
kubectl get nodes
```

```text
k8s-ep37-worker2
node "k8s-ep37-worker2" deleted
NAME                     STATUS   ROLES           AGE   VERSION
k8s-ep37-control-plane   Ready    control-plane   39s   v1.37.0
k8s-ep37-worker          Ready    <none>          30s   v1.37.0
```

The cluster now has two nodes and four healthy Pods. That is a voluntary scale-down on a laptop: one fewer worker, same workload.

![After worker2 is gone, four web Pods sit on worker. Draining worker with minAvailable 4 leaves no allowed disruption; the Eviction API returns a PDB violation. maxUnavailable 1 allows one eviction at a time.](/diagrams/k8s-from-zero-37-scaling-down-the-cluster/pdb-blocks-drain.svg)

## PodDisruptionBudgets during drain

The [Pod disruption](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) page splits evictions into voluntary (drain, delete) and involuntary (node failure). A **PodDisruptionBudget** limits how many Pods of a guarded selector may be down at once during voluntary disruption.

Apply a PDB that requires at least four `web` Pods available, then dry-run a drain of the only worker that still runs them:

```bash rail=pdb-block-drain
kubectl apply -f - <<'YAML'
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: web-pdb
  namespace: k8s-from-zero
spec:
  minAvailable: 4
  selector:
    matchLabels:
      app: web
YAML
kubectl drain k8s-ep37-worker --ignore-daemonsets --delete-emptydir-data --dry-run=server 2>&1 | head -20
```

Reference output (trimmed; illustrative, from 30 Nov):

```text
error when evicting pods/"web-678fc4f97c-jz689" -n "k8s-from-zero" (will retry after 5s): Cannot evict pod as it would violate the pod's disruption budget.
...
```

`kubectl drain` keeps retrying until the timeout unless you use `--disable-eviction` (not recommended). The fix is to lower the PDB, scale the Deployment down first, or add another node so evictions stay within `minAvailable`. Delete the PDB when you finish the exercise: `kubectl delete pdb web-pdb -n k8s-from-zero`.

## Cluster Autoscaler scale-down (read the docs)

Managed clusters often run the **Cluster Autoscaler** (CA). The [node autoscaling overview](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) says CA adds nodes when Pods are unschedulable, and removes nodes that have been underutilized. The [FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md) gives defaults: a node must be unneeded for longer than `--scale-down-unneeded-time` (10 minutes by default) and pass PDB and local-storage checks. CA cordons the node, drains it, then calls the cloud API to delete the instance. kind has no CA, so this part is reading only.

![An underused node after the unneeded timer; Cluster Autoscaler cordons, drains, and requests deletion from the cloud provider.](/diagrams/k8s-from-zero-37-scaling-down-the-cluster/cluster-autoscaler-scale-down.svg)

## When it goes wrong

- **Drain hangs on DaemonSet Pods.** Pass `--ignore-daemonsets` as the drain task documents, or set `--timeout` if you need drain to stop retrying.
- **Drain waits forever on PDB.** Check `kubectl get pdb -A`, reduce `minAvailable`, or add capacity before maintenance.
- **Pods stay on a cordoned node.** Something with a static `nodeName`, a DaemonSet, or a finished Job may remain. List Pods on the node with a field selector and delete or move them by hand.
- **You deleted the Node but the VM still runs.** On kind, always `docker rm` the node container. On a cloud provider, deleting the Node object alone does not always terminate the billable instance; follow the provider node pool delete path too.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Stop new Pods on a node | `kubectl cordon <node>` | Sets unschedulable |
| Allow scheduling again | `kubectl uncordon <node>` | Undo cordon |
| Evict and empty a node | `kubectl drain <node> --ignore-daemonsets --delete-emptydir-data` | Respects PDB |
| Preview drain | `kubectl drain <node> --dry-run=server` | Server-side simulation |
| Remove Node from API | `kubectl delete node <node>` | After drain |
| Remove kind worker | `docker rm -f <node-container-name>` | Names match node name |
| List PDBs | `kubectl get pdb -A` | Check minAvailable |

## Recap

- Voluntary scale-down is cordon, then drain, then delete the Node and the machine behind it.
- Drain uses the Eviction API and honours PodDisruptionBudgets; a tight PDB can block drain until you change capacity or the budget.
- On kind, deleting the worker container and the Node object shrinks the cluster; Cluster Autoscaler does the same pattern in the cloud after an unneeded timer.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Default timings and flags cited from the [Cluster Autoscaler FAQ](https://github.com/kubernetes/autoscaler/blob/master/cluster-autoscaler/FAQ.md) in the kubernetes/autoscaler repository are licensed under [Apache-2.0](https://www.apache.org/licenses/LICENSE-2.0). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "kind-config-ep37"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "cat"
        text: "Shell. Read a file and print it to stdout."
      - token: "<<'EOF'"
        text: "A here document: everything until EOF on its own line is stdin for the command on the left."
      - token: "kind"
        text: "The kind CLI for local Kubernetes clusters in Docker."
      - token: "create"
        text: "Create a new kind cluster from the config on stdin."
      - token: "cluster"
        text: "The subcommand that creates or deletes a full cluster."
      - token: "--name"
        text: "Names the cluster k8s-ep37 in Docker and in kubectl context."
      - token: "k8s-ep37"
        text: "The cluster name used throughout this lesson."
      - token: "--config"
        text: "Read cluster topology from the YAML on stdin instead of the default single-node cluster."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "create"
        text: "Create a resource using a subcommand such as namespace or deployment."
      - token: "namespace"
        text: "The resource type for a namespace."
      - token: "k8s-from-zero"
        text: "The namespace the series uses for lab objects."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Short form of --namespace. Limits the command to k8s-from-zero."
      - token: "k8s-from-zero"
        text: "The namespace name."
      - token: "create"
        text: "Create a resource."
      - token: "deployment"
        text: "Create a Deployment, which owns a ReplicaSet and keeps Pod count steady."
      - token: "web"
        text: "The Deployment name."
      - token: "--image=registry.k8s.io/pause:3.10"
        text: "The pause sandbox image kind nodes already use; minimal Pods that sleep."
      - token: "--replicas=4"
        text: "Ask for four Pods so drain moves two at a time across workers."
```

```rail
id: "drain-worker2"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "cordon"
        text: "Mark the node unschedulable. The Nodes doc says new Pods do not land; running Pods stay."
      - token: "k8s-ep37-worker2"
        text: "The worker node this lesson removes."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "drain"
        text: "Cordon if needed and evict Pods through the Eviction API."
      - token: "k8s-ep37-worker2"
        text: "The node to empty."
      - token: "--ignore-daemonsets"
        text: "Skip DaemonSet Pods that would return immediately on the same node."
      - token: "--delete-emptydir-data"
        text: "Allow evictions that delete emptyDir data."
      - token: "--grace-period=30"
        text: "Seconds each Pod has to terminate after eviction."
      - token: "--timeout=120s"
        text: "Stop retrying blocked evictions after 120 seconds."
```

```rail
id: "delete-kind-node"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI; kind runs each node as a container."
      - token: "rm"
        text: "Remove a container."
      - token: "-f"
        text: "Force removal while running."
      - token: "k8s-ep37-worker2"
        text: "Container name matching the Node name."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "delete"
        text: "Delete a resource."
      - token: "node"
        text: "The Node API object."
      - token: "k8s-ep37-worker2"
        text: "The drained worker to remove from the API."
```
