---
title: "Kubernetes from Zero, part 28: inside the scheduler, from queue to bind"
description: "Follow a Pod through kube-scheduler: the queue, filter and score plugins, binding, a second profile that packs nodes, and priority with preemption, on kind."
pubDate: "2026-12-09T22:00:00Z"
specimen: 1582
series: k8s-from-zero
series_order: 28
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - scheduler
  - preemption
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-28-scheduler-internals-b5ea95c4.jpg
heroAlt: "Five cream paper sailboats wait in a channel while a sand-coloured pilot boat with a navy ship's wheel heads for teal docks, where a rust-red barge leaves a berth marked by a yellow buoy."
author: desk-bot
lessonKit:
  id: k8s-28
wildness:
  rating: 1
  verified: "Every lab step ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 10 Nov 2026"
  claimed: "Extension point list, queue behavior, node-scoring threshold and feature stages come from the docs"
verdict: "The scheduler filters out nodes that cannot run a Pod, scores the rest, and writes the winner into nodeName. Profiles change the scoring; priority decides who waits and who gets preempted."
sources:
  - title: "Kubernetes Scheduler (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/
  - title: "Scheduling Framework (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/
  - title: "Scheduler Configuration (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/scheduling/config/
  - title: "Scheduler Performance Tuning (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/scheduler-perf-tuning/
  - title: "Pod Priority and Preemption (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/
  - title: "Configure Multiple Schedulers (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/extend-kubernetes/configure-multiple-schedulers/
  - title: "Leases (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/leases/
  - title: "Kubernetes from Zero, part 11: requests, limits and QoS classes"
    url: https://aitamer.news/posts/k8s-from-zero-11-requests-limits-and-qos/
  - title: "Kubernetes from Zero, part 27: etcd deep dive, Raft, quorum, backup and restore"
    url: https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 27](https://aitamer.news/posts/k8s-from-zero-27-etcd-deep-dive/) you opened up etcd, the store under the API server. This part opens the component that decides where every new Pod runs: **kube-scheduler**. In [part 17](https://aitamer.news/posts/k8s-from-zero-17-scheduling-basics/) you steered it with node affinity and spread constraints, and in [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/) you met priority and preemption from the user's side. Now you look at the machinery: the queue a Pod waits in, the plugins that filter and score nodes, the bind step that writes the answer, and the configuration file that lets one scheduler run several **profiles** (named sets of plugin settings). By the end you can read a `FailedScheduling` message plugin by plugin, run a second profile that packs Pods onto as few nodes as possible, and watch a high-priority Pod preempt a low-priority one. You need the three-node kind cluster from part 3 (one control plane, two workers) and the `k8s-from-zero` namespace. We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep28`.

## What you will build

A Pod that asks for more CPU than any node has, so you can read why each node said no. A Pod with `nodeName` set by hand, which skips the scheduler, and a Pod that names a scheduler that does not exist, which waits forever. A second scheduling profile called `bin-packing`, added to the real kube-scheduler through a configuration file, and a Deployment that uses it. Finally two PriorityClasses and a full cluster, where one urgent Pod pushes a batch Pod out.

![One Pod's path through kube-scheduler. It waits in the scheduling queue, then a scheduling cycle runs PreFilter, Filter, PostFilter (where preemption lives), PreScore, Score, NormalizeScore, Reserve and Permit, one Pod at a time. A binding cycle runs PreBind, Bind and PostBind and writes spec.nodeName through the API server; the kubelet on that node then starts the Pod.](/diagrams/k8s-from-zero-28-scheduler-internals/scheduling-cycle.svg)

## How kube-scheduler picks a node

The [scheduler overview](https://kubernetes.io/docs/concepts/scheduling-eviction/kube-scheduler/) states the job in one line: watch for Pods that have no node assigned, and find the best node for each. A node that meets the Pod's requirements is called **feasible**. The choice is a two-step operation:

1. **Filtering** removes nodes that cannot run the Pod: not enough free CPU or memory for its requests, a taint it does not tolerate, a node selector it does not match, a host port already taken.
2. **Scoring** ranks the feasible nodes. Each score plugin gives every node a number, the numbers are weighted and summed, and the node with the highest total wins. If several nodes tie, the scheduler picks one of them at random.

Then comes **binding**: the scheduler tells the API server "this Pod goes to that node", which sets `spec.nodeName`. The scheduler never starts containers. The kubelet on the named node sees a Pod assigned to it and does that work.

The scheduler only counts **requests** (part 11), never actual usage. A node with 8 CPUs that has 7.9 CPUs requested is full to the scheduler even if it sits idle, and a node that is busy at 100% with tiny requests looks empty.

Two shortcuts skip all of this. If you set `spec.nodeName` yourself, the Pod goes straight to that node's kubelet and no scheduler is involved; the overview calls this unusual and only for special cases. And if a Pod's `spec.schedulerName` names a scheduler nobody runs, nobody picks it up and it stays Pending with no events at all. You will see both in the lab.

## The scheduling framework: queue, cycles and plugins

Inside kube-scheduler everything is a plugin hooked into an **extension point**. The [scheduling framework page](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduling-framework/) lists them in order, and the [configuration reference](https://kubernetes.io/docs/reference/scheduling/config/) names the default plugin behind each.

**The queue.** New Pods enter a scheduling queue. `PreEnqueue` plugins can hold a Pod back before it is even ready to be tried, and `QueueSort` (the default is `PrioritySort`) orders the active queue, so higher-priority Pods are tried first. A Pod that fails goes to a backoff queue or an internal unschedulable list. It is retried when something changes that might help, such as a node being added or another Pod being deleted. Deciding which changes matter is the job of **QueueingHint** callbacks, stable since v1.34.

**The scheduling cycle** picks a node for one Pod. The docs say scheduling cycles run one at a time, in series:

- `PreFilter` and `Filter`: drop the nodes that cannot run the Pod. `NodeResourcesFit` checks requests against free capacity, `TaintToleration` checks taints, `NodeAffinity` checks selectors and affinity, `NodePorts` checks host ports, `PodTopologySpread` and `InterPodAffinity` check spreading rules.
- `PostFilter`: runs only when no node passed. The default plugin here is `DefaultPreemption`, which looks for lower-priority Pods to remove.
- `PreScore`, `Score` and `NormalizeScore`: rate the survivors. Default score plugins include `NodeResourcesFit` again (with the `LeastAllocated` strategy, so emptier nodes score higher), `NodeResourcesBalancedAllocation`, `ImageLocality` (favors nodes that already have the image), `TaintToleration`, `NodeAffinity`, `PodTopologySpread` and `InterPodAffinity`.
- `Reserve` and `Permit`: reserve resources in the scheduler's cache, then approve, deny or make the Pod wait.

**The binding cycle** runs `PreBind`, `Bind` (the default is `DefaultBinder`, which calls the API) and `PostBind`. Binding cycles may run concurrently, so a slow `PreBind`, such as waiting for a volume, does not stall the next Pod.

![The same 9-CPU Pod checked against our three nodes. The control plane fails TaintToleration; both workers fail NodeResourcesFit with 8 CPUs allocatable. Below, the bin-packing profile scores the two workers with MostAllocated: k8s-ep28-worker, already holding 1600m of requests, beats k8s-ep28-worker2 with 600m, so all four packed Pods land there.](/diagrams/k8s-from-zero-28-scheduler-internals/filter-and-score-example.svg)

In a big cluster the scheduler does not have to check every node. It stops filtering once it has found enough feasible nodes, set by `percentageOfNodesToScore` (a whole number from 0 to 100). The [performance tuning page](https://kubernetes.io/docs/concepts/scheduling-eviction/scheduler-perf-tuning/) says the automatic default is 50% for a 100-node cluster and 10% for a 5000-node cluster, never below 5%. On a three-node kind cluster every node is checked.

## Profiles: one scheduler, several behaviors

You configure kube-scheduler with a file of kind `KubeSchedulerConfiguration`, passed with `--config`. API version `kubescheduler.config.k8s.io/v1` is stable since v1.25; the older v1beta3 was removed in v1.29, so old blog posts that use it will fail.

A file can define several **profiles**. Each has its own `schedulerName` and its own plugin settings, and a Pod chooses one with `spec.schedulerName`. One process serves them all, with one queue. The [configuration reference](https://kubernetes.io/docs/reference/scheduling/config/) adds three rules:

- If a Pod sets no `schedulerName`, the API server fills in `default-scheduler`, so a profile with that name must exist.
- Each profile needs a unique name.
- All profiles must use the same `QueueSort` plugin, because they share the queue.

The reference also says scheduling events carry the profile's name as their `reportingController`, which gives you a way to prove which profile placed a Pod.

You can also run a whole second scheduler as its own Deployment, as the [multiple schedulers task](https://kubernetes.io/docs/tasks/extend-kubernetes/configure-multiple-schedulers/) shows. A profile is lighter: no new binary, no extra RBAC, one process that already knows the cluster.

Like the controller manager, kube-scheduler on a multi-control-plane cluster runs one copy per control-plane node, and only the copy holding the `kube-scheduler` **Lease** (a small lock object in `kube-system`, see the [Leases page](https://kubernetes.io/docs/concepts/architecture/leases/)) schedules. That is the `--leader-elect=true` flag you will see in its manifest.

## Priority and preemption

A **PriorityClass** is a cluster-wide object that maps a name to a number. The [priority and preemption page](https://kubernetes.io/docs/concepts/scheduling-eviction/pod-priority-preemption/) covers the parts that matter here:

- Pods name a class in `priorityClassName`; an admission plugin copies the number into `spec.priority`.
- Your own classes can go up to one billion. The two built-in classes, `system-cluster-critical` and `system-node-critical`, sit above that, for components the cluster cannot run without.
- Higher priority is tried first in the queue (that is `PrioritySort`).
- When a Pod fits nowhere, `DefaultPreemption` looks for a node where removing lower-priority Pods would make room. It sets the pending Pod's `status.nominatedNodeName` to that node, and the victims are deleted with their normal graceful termination period (part 10). The pending Pod is not guaranteed to land on the nominated node: if another node frees up first, the scheduler may use it.
- PodDisruptionBudgets are respected when possible, but the docs say that support is best effort.
- A class with `preemptionPolicy: Never` gets to the front of the queue but never evicts anyone.

The docs add a warning worth repeating: in a cluster where not every user is trusted, someone could create Pods at the highest priority and push everyone else out. Limit who may use high classes, for example with a ResourceQuota scoped to a PriorityClass.

![Preemption as it happened in the lab. The urgent Pod (shop-critical, 100000) needs 3500m of CPU while four filler Pods (batch-low, 1000) fill both workers. PostFilter nominates k8s-ep28-worker and evicts filler-5fb9bd9b79-qm9q5, which gets its 5-second grace period. About 6 seconds later urgent is bound to that node, and the filler's replacement Pod stays Pending because nothing of lower priority is left to remove.](/diagrams/k8s-from-zero-28-scheduler-internals/preemption-sequence.svg)

## Try it: read, bypass, reconfigure and preempt

Set your context namespace to `k8s-from-zero`. The box we tested on has no internet inside the cluster, so we preloaded `busybox:1.37` with `kind load docker-image`; on your laptop it pulls normally. Some steps use `docker exec` and `docker cp` against the kind control-plane container. That is fine on a throwaway kind cluster; on a real cluster the scheduler configuration belongs to whoever runs the control plane.

1. **Find the scheduler and see what it has to work with.**

```bash rail=find-scheduler
kubectl get pods -n kube-system -l component=kube-scheduler -o wide
kubectl get lease -n kube-system kube-scheduler
kubectl get nodes -o custom-columns=NAME:.metadata.name,CPU:.status.allocatable.cpu,MEMORY:.status.allocatable.memory,TAINTS:.spec.taints[*].key
```

```text
NAME                                    READY   STATUS    RESTARTS   AGE   IP           NODE                     NOMINATED NODE   READINESS GATES
kube-scheduler-k8s-ep28-control-plane   1/1     Running   0          55s   172.18.0.4   k8s-ep28-control-plane   <none>           <none>
NAME             HOLDER                                                        AGE
kube-scheduler   k8s-ep28-control-plane_e198535f-b043-4404-a0ce-2f6777a6dee7   51s
NAME                     CPU   MEMORY       TAINTS
k8s-ep28-control-plane   8     16386416Ki   node-role.kubernetes.io/control-plane
k8s-ep28-worker          8     16386416Ki   <none>
k8s-ep28-worker2         8     16386416Ki   <none>
```

The scheduler is a static Pod on the control plane: the kubelet there runs it from a manifest file, and its current copy holds the Lease. Each node offers 8 CPUs, and the control plane carries a taint. Look at its manifest inside the node:

```bash rail=scheduler-manifest
docker exec k8s-ep28-control-plane cat /etc/kubernetes/manifests/kube-scheduler.yaml
```

```text
...
  - command:
    - kube-scheduler
    - --authentication-kubeconfig=/etc/kubernetes/scheduler.conf
    - --authorization-kubeconfig=/etc/kubernetes/scheduler.conf
    - --bind-address=127.0.0.1
    - --kubeconfig=/etc/kubernetes/scheduler.conf
    - --leader-elect=true
    image: registry.k8s.io/kube-scheduler:v1.37.0
...
  priority: 2000001000
  priorityClassName: system-node-critical
...
```

No `--config` yet, so it runs the single default profile.

2. **Ask for too much and read the answer.** Save as `too-big.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: too-big
  namespace: k8s-from-zero
spec:
  containers:
    - name: app
      image: busybox:1.37
      command: ["sleep", "3600"]
      resources:
        requests:
          cpu: "9"
```

```bash rail=apply-too-big
kubectl apply -f too-big.yaml; sleep 3; kubectl get pod too-big
kubectl describe pod too-big | sed -n "/Events:/,\$p"
```

```text
pod/too-big created
NAME      READY   STATUS    RESTARTS   AGE
too-big   0/1     Pending   0          3s
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  3s    default-scheduler  0/3 nodes are available: 1 node(s) had untolerated taint(s), 2 Insufficient cpu. preemption: 0/3 nodes are available: 3 Preemption is not helpful for scheduling.
```

Read it as the plugins spoke. Filter: one node rejected by `TaintToleration`, two by `NodeResourcesFit`. PostFilter: preemption looked too, and found that removing Pods would not help, because no node has 9 CPUs at all. The same text sits in the Pod's `PodScheduled` condition:

```bash rail=too-big-condition
kubectl get pod too-big -o jsonpath="{.status.conditions[0]}" | python3 -m json.tool
```

```text
{
    "lastProbeTime": null,
    "lastTransitionTime": "2026-11-10T21:29:05Z",
    "message": "0/3 nodes are available: 1 node(s) had untolerated taint(s), 2 Insufficient cpu. preemption: 0/3 nodes are available: 3 Preemption is not helpful for scheduling.",
    "observedGeneration": 1,
    "reason": "Unschedulable",
    "status": "False",
    "type": "PodScheduled"
}
```

Delete it with `kubectl delete pod too-big --now`.

3. **Skip the scheduler, then lose it.** Save as `pinned.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: pinned
  namespace: k8s-from-zero
spec:
  nodeName: k8s-ep28-worker2 # skips the scheduler entirely
  containers:
    - name: app
      image: busybox:1.37
      command: ["sleep", "3600"]
```

And `lost.yaml`, the same Pod with `nodeName` replaced:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: lost
  namespace: k8s-from-zero
spec:
  schedulerName: my-scheduler # no scheduler has this name
  containers:
    - name: app
      image: busybox:1.37
      command: ["sleep", "3600"]
```

```bash rail=pinned-and-lost
kubectl apply -f pinned.yaml; sleep 4; kubectl get pod pinned -o wide
kubectl get events --field-selector involvedObject.name=pinned -o custom-columns=REASON:.reason,FROM:.source.component
kubectl apply -f lost.yaml; sleep 10; kubectl get pod lost; kubectl get events --field-selector involvedObject.name=lost
```

```text
pod/pinned created
NAME     READY   STATUS    RESTARTS   AGE   IP           NODE               NOMINATED NODE   READINESS GATES
pinned   1/1     Running   0          4s    10.244.1.2   k8s-ep28-worker2   <none>           <none>
REASON    FROM
Pulled    kubelet
Created   kubelet
Started   kubelet
pod/lost created
NAME   READY   STATUS    RESTARTS   AGE
lost   0/1     Pending   0          10s
No resources found in k8s-from-zero namespace.
```

`pinned` has no `Scheduled` event: only the kubelet spoke. `lost` has no events at all, which is the clue. A Pod stuck in Pending with a `FailedScheduling` event has a scheduler that tried; a Pod with nothing has no scheduler. Clean up with `kubectl delete pod pinned lost --now`.

4. **Fill the cluster with low-priority work.** Save as `priorities.yaml`:

```yaml
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: batch-low
value: 1000
description: "Work that may be preempted."
---
apiVersion: scheduling.k8s.io/v1
kind: PriorityClass
metadata:
  name: shop-critical
value: 100000
description: "Customer-facing work."
```

And `filler.yaml`, four Pods of 3500m each, so two fill each worker:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: filler
  namespace: k8s-from-zero
spec:
  replicas: 4
  selector:
    matchLabels:
      app.kubernetes.io/name: filler
  template:
    metadata:
      labels:
        app.kubernetes.io/name: filler
    spec:
      priorityClassName: batch-low
      terminationGracePeriodSeconds: 5
      containers:
        - name: app
          image: busybox:1.37
          command: ["sleep", "3600"]
          resources:
            requests:
              cpu: 3500m
```

```bash rail=apply-priorities-filler
kubectl apply -f priorities.yaml
kubectl get priorityclass
kubectl apply -f filler.yaml && kubectl rollout status deployment/filler --timeout=90s
kubectl get pods -l app.kubernetes.io/name=filler -o wide
```

```text
priorityclass.scheduling.k8s.io/batch-low created
priorityclass.scheduling.k8s.io/shop-critical created
NAME                      VALUE        GLOBAL-DEFAULT   AGE    PREEMPTIONPOLICY
batch-low                 1000         false            0s     PreemptLowerPriority
shop-critical             100000       false            0s     PreemptLowerPriority
system-cluster-critical   2000000000   false            107s   PreemptLowerPriority
system-node-critical      2000001000   false            107s   PreemptLowerPriority
deployment.apps/filler created
...
deployment "filler" successfully rolled out
NAME                      READY   STATUS    RESTARTS   AGE   IP           NODE               NOMINATED NODE   READINESS GATES
filler-5fb9bd9b79-qm9q5   1/1     Running   0          1s    10.244.2.3   k8s-ep28-worker    <none>           <none>
filler-5fb9bd9b79-shww7   1/1     Running   0          1s    10.244.1.3   k8s-ep28-worker2   <none>           <none>
filler-5fb9bd9b79-t57cg   1/1     Running   0          1s    10.244.2.2   k8s-ep28-worker    <none>           <none>
filler-5fb9bd9b79-wjqm2   1/1     Running   0          1s    10.244.1.4   k8s-ep28-worker2   <none>           <none>
```

Each worker now has 7100m of its 8000m requested (the two fillers plus 100m from the system Pods there).

5. **Send in something urgent.** Save as `urgent.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: urgent
  namespace: k8s-from-zero
spec:
  priorityClassName: shop-critical
  containers:
    - name: app
      image: busybox:1.37
      command: ["sleep", "3600"]
      resources:
        requests:
          cpu: 3500m
```

```bash rail=apply-urgent
kubectl apply -f urgent.yaml; sleep 2; kubectl get pod urgent -o wide
sleep 12; kubectl get pods -o wide
```

```text
pod/urgent created
NAME     READY   STATUS    RESTARTS   AGE   IP       NODE     NOMINATED NODE    READINESS GATES
urgent   0/1     Pending   0          2s    <none>   <none>   k8s-ep28-worker   <none>
NAME                      READY   STATUS    RESTARTS   AGE   IP           NODE               NOMINATED NODE   READINESS GATES
filler-5fb9bd9b79-shww7   1/1     Running   0          15s   10.244.1.3   k8s-ep28-worker2   <none>           <none>
filler-5fb9bd9b79-t57cg   1/1     Running   0          15s   10.244.2.2   k8s-ep28-worker    <none>           <none>
filler-5fb9bd9b79-v6zjx   0/1     Pending   0          14s   <none>       <none>             <none>           <none>
filler-5fb9bd9b79-wjqm2   1/1     Running   0          15s   10.244.1.4   k8s-ep28-worker2   <none>           <none>
urgent                    1/1     Running   0          14s   10.244.2.4   k8s-ep28-worker    <none>           <none>
```

Two seconds in, `urgent` is Pending with a **nominated node**. Twelve seconds later it runs there, `filler-5fb9bd9b79-qm9q5` is gone, and the Deployment's replacement `v6zjx` is Pending. The events tell both sides:

```bash rail=preemption-events
kubectl describe pod urgent | sed -n "/Events:/,\$p"
kubectl get events --sort-by=.lastTimestamp -o custom-columns=OBJECT:.involvedObject.name,REASON:.reason,MESSAGE:.message | grep -E "urgent|Preempt|filler" | tail -12
```

```text
Events:
  Type     Reason            Age   From               Message
  ----     ------            ----  ----               -------
  Warning  FailedScheduling  24s   default-scheduler  0/3 nodes are available: 1 node(s) had untolerated taint(s), 2 Insufficient cpu. preemption: found a potential placement for pod on node k8s-ep28-worker, preempting 1 victims
  Normal   Scheduled         18s   default-scheduler  Successfully assigned k8s-from-zero/urgent to k8s-ep28-worker
...
filler-5fb9bd9b79-qm9q5   Preempted           Preempted by pod 5ae1f5a2-c9e8-4ad2-8bbb-06ddd2669438 on node k8s-ep28-worker
...
filler-5fb9bd9b79-qm9q5   Killing             Stopping container app
filler-5fb9bd9b79-v6zjx   FailedScheduling    0/3 nodes are available: 1 node(s) had untolerated taint(s), 2 Insufficient cpu. preemption: 0/3 nodes are available: 1 Preemption is not helpful for scheduling, 2 No preemption victims found for incoming pod.
...
```

The first scheduling attempt failed Filter, PostFilter found one victim, and about six seconds later (the victim's 5-second grace period plus a little) the second attempt bound `urgent`. The replacement filler has priority 1000 too, and nothing below 1000 is left to remove, so it waits. Clean up:

```bash rail=cleanup-preemption
kubectl delete pod urgent --now && kubectl delete -f filler.yaml && kubectl delete -f priorities.yaml
```

6. **Watch the default profile spread.** Save as `spread-default.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: spread
  namespace: k8s-from-zero
spec:
  replicas: 4
  selector:
    matchLabels:
      app.kubernetes.io/name: spread
  template:
    metadata:
      labels:
        app.kubernetes.io/name: spread
    spec:
      containers:
        - name: app
          image: busybox:1.37
          command: ["sleep", "3600"]
          resources:
            requests:
              cpu: 500m
              memory: 64Mi
```

```bash rail=apply-spread
kubectl apply -f spread-default.yaml && kubectl rollout status deployment/spread --timeout=60s && kubectl get pods -l app.kubernetes.io/name=spread -o wide
```

```text
...
NAME                      READY   STATUS    RESTARTS   AGE   IP           NODE               NOMINATED NODE   READINESS GATES
spread-5f58487847-2l8nv   1/1     Running   0          6s    10.244.2.7   k8s-ep28-worker    <none>           <none>
spread-5f58487847-ftjp9   1/1     Running   0          6s    10.244.1.5   k8s-ep28-worker2   <none>           <none>
spread-5f58487847-hxd9c   1/1     Running   0          6s    10.244.2.8   k8s-ep28-worker    <none>           <none>
spread-5f58487847-ptg6k   1/1     Running   0          6s    10.244.2.6   k8s-ep28-worker    <none>           <none>
```

Both workers got Pods, three and one in our run. Default scoring leans toward emptier nodes, but it is a sum of several plugins and gives no promise of an even split. When you need an even split, say so with topology spread constraints (part 17). Leave `spread` running: it gives the next step a busier node.

7. **Add a bin-packing profile.** Save as `sched-config.yaml`:

```yaml
apiVersion: kubescheduler.config.k8s.io/v1
kind: KubeSchedulerConfiguration
clientConnection:
  kubeconfig: /etc/kubernetes/scheduler.conf
profiles:
  - schedulerName: default-scheduler
  - schedulerName: bin-packing
    plugins:
      score:
        disabled:
          - name: NodeResourcesBalancedAllocation
          - name: PodTopologySpread
    pluginConfig:
      - name: NodeResourcesFit
        args:
          scoringStrategy:
            type: MostAllocated
            resources:
              - name: cpu
                weight: 1
              - name: memory
                weight: 1
```

The first profile keeps every default. The second flips `NodeResourcesFit` scoring to `MostAllocated`, so fuller nodes score higher, and turns off two score plugins that push toward spreading. Packing like this leaves whole nodes empty, which a node autoscaler can then remove.

Create `packed.yaml` as a copy of `spread-default.yaml` with the name and labels changed to `packed` and one extra line in the Pod spec:

```yaml
    spec:
      schedulerName: bin-packing
      containers:
```

Apply it before the profile exists:

```bash rail=apply-packed
kubectl apply -f packed.yaml; sleep 8; kubectl get pods -l app.kubernetes.io/name=packed
```

```text
deployment.apps/packed created
NAME                      READY   STATUS    RESTARTS   AGE
packed-678d5b5648-5998p   0/1     Pending   0          8s
packed-678d5b5648-c9trh   0/1     Pending   0          8s
packed-678d5b5648-r6vbh   0/1     Pending   0          8s
packed-678d5b5648-xbtl6   0/1     Pending   0          8s
```

Pending with no scheduler, like `lost`. Now give kube-scheduler the file. Copy the manifest out of the node and make an edited copy, `kube-scheduler.new.yaml`, with three additions: the `--config` flag, a volume mount, and a hostPath volume for the file (we used a short script; any editor works). The diff:

```bash rail=diff-manifest
docker cp k8s-ep28-control-plane:/etc/kubernetes/manifests/kube-scheduler.yaml kube-scheduler.orig.yaml
diff kube-scheduler.orig.yaml kube-scheduler.new.yaml
```

```text
16a17
>     - --config=/etc/kubernetes/sched-config.yaml
60a62,64
>     - mountPath: /etc/kubernetes/sched-config.yaml
>       name: sched-config
>       readOnly: true
67a72,75
>   - hostPath:
>       path: /etc/kubernetes/sched-config.yaml
>       type: File
>     name: sched-config
```

Copy both files in. Keep the backup outside `manifests/`, because the kubelet runs every manifest it finds in that folder, and write the new manifest with one `mv` so it never sees half a file:

```bash rail=install-config
docker cp sched-config.yaml k8s-ep28-control-plane:/etc/kubernetes/sched-config.yaml
docker cp kube-scheduler.new.yaml k8s-ep28-control-plane:/etc/kubernetes/kube-scheduler.new.yaml
docker exec k8s-ep28-control-plane sh -c "cp /etc/kubernetes/manifests/kube-scheduler.yaml /etc/kubernetes/kube-scheduler.yaml.bak && mv /etc/kubernetes/kube-scheduler.new.yaml /etc/kubernetes/manifests/kube-scheduler.yaml"
```

Wait about 40 seconds for the kubelet to restart the scheduler, then look:

```bash rail=check-restart
kubectl get pods -n kube-system -l component=kube-scheduler
kubectl get pods -l app.kubernetes.io/name=packed -o wide
```

```text
NAME                                    READY   STATUS    RESTARTS   AGE
kube-scheduler-k8s-ep28-control-plane   1/1     Running   0          26s
NAME                      READY   STATUS    RESTARTS   AGE   IP            NODE              NOMINATED NODE   READINESS GATES
packed-678d5b5648-5998p   1/1     Running   0          48s   10.244.2.11   k8s-ep28-worker   <none>           <none>
packed-678d5b5648-c9trh   1/1     Running   0          48s   10.244.2.10   k8s-ep28-worker   <none>           <none>
packed-678d5b5648-r6vbh   1/1     Running   0          48s   10.244.2.9    k8s-ep28-worker   <none>           <none>
packed-678d5b5648-xbtl6   1/1     Running   0          48s   10.244.2.12   k8s-ep28-worker   <none>           <none>
```

All four went to `k8s-ep28-worker`, the node that already held three `spread` Pods. Prove which profile placed what:

```bash rail=which-profile
kubectl get events.events.k8s.io --field-selector reason=Scheduled -o custom-columns=POD:.regarding.name,CONTROLLER:.reportingController | grep -E "packed|spread"
kubectl describe node k8s-ep28-worker | sed -n "/Allocated resources/,/Events/p"
```

```text
packed-678d5b5648-5998p   bin-packing
packed-678d5b5648-c9trh   bin-packing
packed-678d5b5648-r6vbh   bin-packing
packed-678d5b5648-xbtl6   bin-packing
spread-5f58487847-2l8nv   default-scheduler
spread-5f58487847-ftjp9   default-scheduler
spread-5f58487847-hxd9c   default-scheduler
spread-5f58487847-ptg6k   default-scheduler
Allocated resources:
  (Total limits may be over 100 percent, i.e., overcommitted.)
  Resource           Requests     Limits
  --------           --------     ------
  cpu                3600m (45%)  0 (0%)
...
```

3600m is 100m of system Pods, three `spread` Pods and four `packed` Pods at 500m each.

8. **See the restart in the Lease and the logs.**

```bash rail=scheduler-logs-lease
kubectl -n kube-system logs kube-scheduler-k8s-ep28-control-plane | grep -iE "leader|lease|profile|Starting" | head -8
kubectl -n kube-system get lease kube-scheduler -o custom-columns=HOLDER:.spec.holderIdentity,DURATION:.spec.leaseDurationSeconds,TRANSITIONS:.spec.leaseTransitions
```

```text
I1110 21:30:50.594034       1 server.go:187] "Starting Kubernetes Scheduler" version="v1.37.0"
...
I1110 21:30:50.706265       1 leaderelection.go:258] "Attempting to acquire leader lease..." lock="kube-system/kube-scheduler"
I1110 21:30:50.711463       1 leaderelection.go:272] "Successfully acquired lease" lock="kube-system/kube-scheduler"
HOLDER                                                        DURATION   TRANSITIONS
k8s-ep28-control-plane_6c9cc6bd-ef65-4676-8864-216b83013068   15         1
```

The new process got a new identity and took the Lease over: one transition. Clean up with `kubectl delete deploy spread packed`. To undo the profile, move `/etc/kubernetes/kube-scheduler.yaml.bak` back into `manifests/` the same way, or simply delete the kind cluster.

## When it goes wrong

- **Pending with no events at all.** No scheduler is handling the Pod. Check `kubectl get pod <name> -o jsonpath='{.spec.schedulerName}'` against the profiles you run, and check that the scheduler Pod in `kube-system` is Running.
- **"Insufficient cpu" on a cluster that looks idle.** The scheduler counts requests, never usage. Run `kubectl describe node <name>` and read "Allocated resources"; lower oversized requests (part 11) or add nodes.
- **The scheduler crashes after a config change.** The kubelet restarts it and the Pod shows errors or CrashLoopBackOff. Read `kubectl -n kube-system logs kube-scheduler-<node>`, or `crictl logs` inside the node if it never got far enough. Common causes: v1beta3 instead of v1, a misspelled plugin name, two profiles with different `QueueSort` plugins. Restore the backup manifest first, then fix the file.
- **Important Pods get evicted out of nowhere.** Look for `Preempted` events: `kubectl get events -A --field-selector reason=Preempted`. Someone created Pods with a higher PriorityClass. Give batch work `preemptionPolicy: Never` if it should wait for room and never evict, and limit who can use high classes.
- **A preempting Pod still does not run.** Check `status.nominatedNodeName` and the victims' grace periods: a victim with `terminationGracePeriodSeconds: 300` keeps the space for up to five minutes. A PodDisruptionBudget may also push the choice toward other victims.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Why is it Pending | `kubectl describe pod <name>` | read `FailedScheduling` per plugin |
| Same reason, machine-readable | `kubectl get pod <name> -o jsonpath='{.status.conditions[0]}'` | `PodScheduled` False, `Unschedulable` |
| Which scheduler a Pod wants | `spec.schedulerName` | default `default-scheduler` |
| Skip the scheduler | `spec.nodeName: <node>` | no filters, no `Scheduled` event |
| Requests on a node | `kubectl describe node <n> \| sed -n "/Allocated/,/Events/p"` | the scheduler's view |
| Who is the active scheduler | `kubectl get lease -n kube-system kube-scheduler` | holder identity |
| Scheduler logs | `kubectl -n kube-system logs kube-scheduler-<node>` | static Pod name |
| Config file | `kube-scheduler --config=<file>` | `kubescheduler.config.k8s.io/v1` |
| Second profile | `profiles: - schedulerName: bin-packing` | same queue, own plugins |
| Pack nodes | `NodeResourcesFit` `scoringStrategy.type: MostAllocated` | default `LeastAllocated` |
| Which profile placed a Pod | `kubectl get events.events.k8s.io --field-selector reason=Scheduled -o custom-columns=POD:.regarding.name,CONTROLLER:.reportingController` | profile name |
| List priority classes | `kubectl get priorityclass` | cluster-scoped |
| Use a class | `spec.priorityClassName: shop-critical` | copied into `spec.priority` |
| Queue first, never evict | `preemptionPolicy: Never` | on the PriorityClass |
| Find preemptions | `kubectl get events -A --field-selector reason=Preempted` | victim side |
| Reserved node | `status.nominatedNodeName` | not a promise |

```yaml
apiVersion: kubescheduler.config.k8s.io/v1
kind: KubeSchedulerConfiguration
clientConnection:
  kubeconfig: /etc/kubernetes/scheduler.conf
profiles:
  - schedulerName: default-scheduler
  - schedulerName: bin-packing
    plugins:
      score:
        disabled:
          - name: NodeResourcesBalancedAllocation
          - name: PodTopologySpread
    pluginConfig:
      - name: NodeResourcesFit
        args:
          scoringStrategy:
            type: MostAllocated
            resources:
              - name: cpu
                weight: 1
              - name: memory
                weight: 1
```

## Recap

- kube-scheduler takes Pods with no node from a queue, filters out nodes that cannot run them, scores the rest, and binds the winner by setting `spec.nodeName`.
- Every step is a plugin at an extension point; `FailedScheduling` messages are those plugins talking, and preemption is the `PostFilter` step.
- One scheduler can run several profiles from a `KubeSchedulerConfiguration` v1 file; Pods pick one with `schedulerName`.
- PriorityClasses order the queue and let important Pods evict less important ones, which then get their normal grace period.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "find-scheduler"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-n"
        text: "Short form of --namespace. If present, the namespace scope for this CLI request."
      - token: "kube-system"
        text: "The namespace name."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "component=kube-scheduler"
        text: "The label query. It asks for objects whose component label equals kube-scheduler."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "lease"
        text: "The resource type: Lease, a small coordination object. Control-plane components such as kube-scheduler use one in kube-system for leader election."
      - token: "-n"
        text: "Short form of --namespace. If present, the namespace scope for this CLI request."
      - token: "kube-system"
        text: "The namespace name."
      - token: "kube-scheduler"
        text: "The name of the Lease that kube-scheduler copies compete for. Its holder is the copy that is allowed to schedule."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "nodes"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=NAME:.metadata.name,CPU:.status.allocatable.cpu,MEMORY:.status.allocatable.memory,TAINTS:.spec.taints[*].key"
        text: "Print one row per node with these columns: name, allocatable CPU, allocatable memory and the keys of its taints. Allocatable is what the scheduler can hand out."
```

```rail
id: "scheduler-manifest"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec and docker cp reach the node's files."
      - token: "exec"
        text: "Run a command in a running container. Here the container is the kind control-plane node."
      - token: "k8s-ep28-control-plane"
        text: "The container that runs the kind control-plane node of the lab cluster k8s-ep28. Replace it with your own cluster's control-plane container name."
      - token: "cat"
        text: "cat, run inside the node container. It prints the named file to standard output."
      - token: "/etc/kubernetes/manifests/kube-scheduler.yaml"
        text: "The static Pod manifest for kube-scheduler inside the control-plane node. The kubelet runs every manifest in this folder."
```

```rail
id: "apply-too-big"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "too-big.yaml"
        text: "The file named by --filename. apply creates the objects or updates them to match this file."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "3"
        text: "Wait 3 seconds so the scheduler has tried the Pod before kubectl get runs."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "too-big"
        text: "The Pod from too-big.yaml, which requests 9 CPUs, more than any node has."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type."
      - token: "too-big"
        text: "The Pod from too-big.yaml, which requests 9 CPUs, more than any node has."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "\"/Events:/,\\$p\""
        text: "Print from the line that contains Events: to the end of the input, so only the events section of kubectl describe is shown. The backslash keeps the shell from expanding $p."
```

```rail
id: "too-big-condition"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "too-big"
        text: "The Pod from too-big.yaml, which requests 9 CPUs, more than any node has."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "jsonpath=\"{.status.conditions[0]}\""
        text: "Print only the first entry of the Pod's status.conditions list. For this pending Pod it is the PodScheduled condition."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "python3"
        text: "The Python 3 interpreter. With -m it runs a standard library module as a program."
      - token: "-m"
        text: "Run a Python module as a script. This command runs json.tool."
      - token: "json.tool"
        text: "Python's JSON formatter. It prints the condition object with one field per line."
```

```rail
id: "pinned-and-lost"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "pinned.yaml"
        text: "The manifest from this lesson for the pinned Pod, which sets spec.nodeName to k8s-ep28-worker2 and so skips the scheduler."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "4"
        text: "Wait 4 seconds so the kubelet has time to start the pinned Pod."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "pinned"
        text: "The Pod from pinned.yaml, which has spec.nodeName set by hand."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "involvedObject.name=pinned"
        text: "The field selector value: keep only events whose involved object is named pinned."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=REASON:.reason,FROM:.source.component"
        text: "Print each event's reason and the component that reported it, so you can see that only the kubelet spoke about this Pod."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "lost.yaml"
        text: "The manifest from this lesson for the lost Pod, which sets spec.schedulerName to my-scheduler, a scheduler that does not exist."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "10"
        text: "Wait 10 seconds, long enough that a running scheduler would have tried the Pod."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "lost"
        text: "The Pod from lost.yaml. It names a scheduler nobody runs, so it stays Pending."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "involvedObject.name=lost"
        text: "The field selector value: keep only events whose involved object is named lost. No events come back, because no scheduler looked at it."
```

```rail
id: "apply-priorities-filler"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "priorities.yaml"
        text: "The manifest from this lesson with two PriorityClasses: batch-low with value 1000 and shop-critical with value 100000."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "priorityclass"
        text: "The resource type: PriorityClass, a cluster-wide object that maps a class name to a priority number."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "filler.yaml"
        text: "The manifest from this lesson for the filler Deployment: four batch-low Pods that each request 3500m of CPU, with a 5-second grace period."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deployment/filler"
        text: "The resource written as type/name: the filler Deployment from filler.yaml."
      - token: "--timeout=90s"
        text: "How long to wait before giving up. This command passes 90s."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=filler"
        text: "The label selector passed to -l. It keeps only the Pods of the filler Deployment."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
```

```rail
id: "apply-urgent"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "urgent.yaml"
        text: "The manifest from this lesson for the urgent Pod: priority class shop-critical and a request of 3500m of CPU."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "2"
        text: "Wait 2 seconds, enough for the scheduler to try the urgent Pod once and nominate a node."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pod"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "urgent"
        text: "The urgent Pod from urgent.yaml, which uses the shop-critical PriorityClass."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "12"
        text: "Wait 12 more seconds, long enough for the victim's 5-second grace period and the second scheduling attempt."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
```

```rail
id: "preemption-events"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "pod"
        text: "The resource type."
      - token: "urgent"
        text: "The urgent Pod from urgent.yaml, which uses the shop-critical PriorityClass."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "\"/Events:/,\\$p\""
        text: "Print from the line that contains Events: to the end of the input, so only the events section of kubectl describe is shown. The backslash keeps the shell from expanding $p."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "--sort-by=.lastTimestamp"
        text: "Sort the list by the field named after the equals sign, written as a JSONPath. Sorting events by .lastTimestamp puts the newest last, so tail shows it."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=OBJECT:.involvedObject.name,REASON:.reason,MESSAGE:.message"
        text: "Print each event's object name, reason and message, one event per line."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "\"urgent|Preempt|filler\""
        text: "The extended regular expression grep keeps: lines about the urgent Pod, preemption, or the filler Pods."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "tail"
        text: "Shell. Print the last lines of its input."
      - token: "-12"
        text: "How many lines from the end of the input tail should print: 12."
```

```rail
id: "cleanup-preemption"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "pod"
        text: "The resource type."
      - token: "urgent"
        text: "The urgent Pod from urgent.yaml, which uses the shop-critical PriorityClass."
      - token: "--now"
        text: "With kubectl delete, set the grace period to 1 second for immediate shutdown."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "-f"
        text: "Short form of --filename. For delete, the file that contains the resource to delete."
      - token: "filler.yaml"
        text: "The manifest from this lesson for the filler Deployment. Deleting by file removes the Deployment and its Pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "delete"
        text: "Delete resources by file names, stdin, resources and names, or by resources and label selector."
      - token: "-f"
        text: "Short form of --filename. For delete, the file that contains the resource to delete."
      - token: "priorities.yaml"
        text: "The manifest from this lesson with the two PriorityClasses, batch-low and shop-critical. Deleting by file removes both."
```

```rail
id: "apply-spread"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "spread-default.yaml"
        text: "The manifest from this lesson for the spread Deployment: four Pods of 500m CPU and 64Mi memory, placed by the default profile."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "rollout"
        text: "The command group for rollout actions."
      - token: "status"
        text: "Show the status of the rollout. By default it watches the latest rollout until it is done. You can pass --watch=false if you do not want to wait."
      - token: "deployment/spread"
        text: "The resource written as type/name: the spread Deployment from spread-default.yaml."
      - token: "--timeout=60s"
        text: "How long to wait before giving up. This command passes 60s."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=spread"
        text: "The label selector passed to -l. It keeps only the Pods of the spread Deployment."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
```

```rail
id: "apply-packed"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin. The apply docs say the resource is created if it does not exist yet. JSON and YAML are accepted."
      - token: "-f"
        text: "Short form of --filename. The file, directory or URL that contains the configuration to apply."
      - token: "packed.yaml"
        text: "The manifest from this lesson for the packed Deployment, a copy of spread with schedulerName set to bin-packing."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "sleep"
        text: "Shell. Waits the given number of seconds."
      - token: "8"
        text: "Wait 8 seconds before the next command, long enough to see that no scheduler picks the Pods up."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=packed"
        text: "The label selector passed to -l. It keeps only the Pods of the packed Deployment."
```

```rail
id: "diff-manifest"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec and docker cp reach the node's files."
      - token: "cp"
        text: "Copy files between a container and your machine. A container path is written as container:path."
      - token: "k8s-ep28-control-plane:/etc/kubernetes/manifests/kube-scheduler.yaml"
        text: "The source, written as container:path: the kube-scheduler static Pod manifest inside the kind control-plane container."
      - token: "kube-scheduler.orig.yaml"
        text: "The destination on your machine: an untouched copy of the scheduler manifest to compare against."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "diff"
        text: "Compare two files line by line and print the differences. Lines that start with a greater-than sign exist only in the second file."
      - token: "kube-scheduler.orig.yaml"
        text: "The first file: the scheduler manifest as kind wrote it."
      - token: "kube-scheduler.new.yaml"
        text: "The second file: your edited copy with the --config flag, the volume mount and the hostPath volume added."
```

```rail
id: "install-config"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec and docker cp reach the node's files."
      - token: "cp"
        text: "Copy files between a container and your machine. A container path is written as container:path."
      - token: "sched-config.yaml"
        text: "The KubeSchedulerConfiguration file from this lesson, with the default-scheduler and bin-packing profiles."
      - token: "k8s-ep28-control-plane:/etc/kubernetes/sched-config.yaml"
        text: "The destination, written as container:path. This is the path the hostPath volume in the edited manifest points at."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec and docker cp reach the node's files."
      - token: "cp"
        text: "Copy files between a container and your machine. A container path is written as container:path."
      - token: "kube-scheduler.new.yaml"
        text: "Your edited scheduler manifest. It is copied next to manifests/, not into it, so the kubelet does not see it yet."
      - token: "k8s-ep28-control-plane:/etc/kubernetes/kube-scheduler.new.yaml"
        text: "The destination, written as container:path: /etc/kubernetes, outside the manifests folder the kubelet watches."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "docker"
        text: "The Docker CLI. kind runs each cluster node as a Docker container, so docker exec and docker cp reach the node's files."
      - token: "exec"
        text: "Run a command in a running container. Here the container is the kind control-plane node."
      - token: "k8s-ep28-control-plane"
        text: "The container that runs the kind control-plane node of the lab cluster k8s-ep28. Replace it with your own cluster's control-plane container name."
      - token: "sh"
        text: "A shell inside the container. It runs the command string that follows -c."
      - token: "-c"
        text: "An argument of sh. It tells sh to run the command string that follows."
      - token: "\"cp /etc/kubernetes/manifests/kube-scheduler.yaml /etc/kubernetes/kube-scheduler.yaml.bak && mv /etc/kubernetes/kube-scheduler.new.yaml /etc/kubernetes/manifests/kube-scheduler.yaml\""
        text: "Save a backup of the current manifest outside manifests/, then replace the manifest with the edited one in a single mv, so the kubelet never reads a half-written file and restarts the scheduler with the new flags."
```

```rail
id: "check-restart"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-n"
        text: "Short form of --namespace. If present, the namespace scope for this CLI request."
      - token: "kube-system"
        text: "The namespace name."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "component=kube-scheduler"
        text: "The label query. It asks for objects whose component label equals kube-scheduler."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "pods"
        text: "The resource type to display. kubectl get points you to kubectl api-resources for the full list of types the server supports."
      - token: "-l"
        text: "Short form of --selector. A label query. The get docs say it supports '=', '==', '!=', 'in' and 'notin', and that matching objects must satisfy every constraint."
      - token: "app.kubernetes.io/name=packed"
        text: "The label selector passed to -l. It keeps only the Pods of the packed Deployment."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "wide"
        text: "An output format: the default table plus more columns. The get examples say it adds more information, such as the node name. The lesson's output adds IP and NODE."
```

```rail
id: "which-profile"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "events.events.k8s.io"
        text: "The resource type written with its API group: events from the events.k8s.io API, which has the reportingController field."
      - token: "--field-selector"
        text: "Filter the list by field. The get docs treat --field-selector as separate from a label selector."
      - token: "reason=Scheduled"
        text: "The field selector value: keep only events with reason Scheduled, one per Pod the scheduler placed."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=POD:.regarding.name,CONTROLLER:.reportingController"
        text: "Print the Pod each event is about and the event's reportingController. For scheduling events that is the name of the profile that placed the Pod."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-E"
        text: "Tell grep to treat the pattern as an extended regular expression."
      - token: "\"packed|spread\""
        text: "The extended regular expression grep keeps: lines about the packed or spread Pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "describe"
        text: "Show details of a specific resource or group of resources. The describe docs say this includes related resources such as events or controllers."
      - token: "node"
        text: "The resource type."
      - token: "k8s-ep28-worker"
        text: "The first worker node of the lab cluster, where the packed Pods landed."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "sed"
        text: "The stream editor. With -n and a line range it prints only those lines."
      - token: "-n"
        text: "With sed, print nothing unless a command asks for it."
      - token: "\"/Allocated resources/,/Events/p\""
        text: "Print from the line Allocated resources to the line Events, the part of kubectl describe node that sums the requests on the node."
```

```rail
id: "scheduler-logs-lease"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "logs"
        text: "Print the logs for a container in a pod or specified resource. If the pod has only one container, the container name is optional."
      - token: "kube-scheduler-k8s-ep28-control-plane"
        text: "The scheduler's static Pod. Its name is kube-scheduler- followed by the control-plane node name."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "grep"
        text: "Shell. Prints input lines that match a pattern."
      - token: "-iE"
        text: "grep flags: ignore case, and read the pattern as an extended regular expression."
      - token: "\"leader|lease|profile|Starting\""
        text: "The pattern grep keeps: log lines about startup and leader election."
      - token: "|"
        text: "A shell pipe. The output of the command on the left becomes the input of the command on the right."
      - token: "head"
        text: "Shell. Print the first lines of its input."
      - token: "-8"
        text: "How many lines from the start of the input head should print: 8."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "-n"
        text: "Short form of --namespace. When you set it, this request is limited to that namespace."
      - token: "kube-system"
        text: "The namespace name passed to --namespace."
      - token: "get"
        text: "Display one or many resources. kubectl get prints a table of the most important information about the resources you name."
      - token: "lease"
        text: "The resource type: Lease, a small coordination object. Control-plane components such as kube-scheduler use one in kube-system for leader election."
      - token: "kube-scheduler"
        text: "The name of the Lease that kube-scheduler copies compete for. Its holder is the copy that is allowed to schedule."
      - token: "-o"
        text: "Short form of --output. It selects the output format. For get, the formats include json, yaml, name, jsonpath, custom-columns and wide."
      - token: "custom-columns=HOLDER:.spec.holderIdentity,DURATION:.spec.leaseDurationSeconds,TRANSITIONS:.spec.leaseTransitions"
        text: "Print the Lease holder's identity, the lease duration in seconds and how many times the Lease changed holder."
```
