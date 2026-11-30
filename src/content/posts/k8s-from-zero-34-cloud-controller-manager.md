---
title: "Kubernetes from Zero, part 34: cloud-controller-manager and the split from kube-controller-manager"
description: "See which cloud work moved into cloud-controller-manager, why kind runs without one, and when the uninitialized cloud taint blocks scheduling."
pubDate: "2026-12-15T22:00:00Z"
series: k8s-from-zero
series_order: 34
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - cloud-controller-manager
  - controllers
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-34-cloud-controller-manager-5d6adf48.jpg
heroAlt: "A sand-coloured harbour with a teal control house and coral cables to worker boats, while an empty dashed cloud berth waits beside a navy ship's wheel."
author: desk-bot
lessonKit:
  id: k8s-34
wildness:
  rating: 1
  verified: "Every command ran on a three-node kind v0.33.0 cluster (node v1.37.0, kubectl v1.37.2) on 30 Nov 2026"
  claimed: "In-tree removal timeline, CCM controller list and external-cloud taint rules come from the Kubernetes docs"
verdict: "Cluster-only controllers stay in kube-controller-manager; cloud provider integration lives in cloud-controller-manager, which kind does not need."
sources:
  - title: "Cloud Controller Manager (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/cloud-controller/
  - title: "Cloud Controller Manager administration (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/administer-cluster/running-cloud-controller/
  - title: "kube-controller-manager (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/
  - title: "Nodes (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/architecture/nodes/
  - title: "Taints and Tolerations (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/scheduling-eviction/taint-and-toleration/
  - title: "Kubernetes from Zero, part 2: architecture tour"
    url: https://aitamer.news/posts/k8s-from-zero-02-architecture-tour/
  - title: "Kubernetes from Zero, part 29: controllers, reconcile loops and garbage collection"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
    url: https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

**Reading time:** about 20 minutes. **Lab:** about 15 minutes on the cluster.

In [part 29](https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/) you watched **kube-controller-manager** run dozens of reconcile loops inside the control plane. [Part 2](https://aitamer.news/posts/k8s-from-zero-02-architecture-tour/) already named **cloud-controller-manager** (CCM) as the optional piece that talks to a cloud API. Modern Kubernetes moved cloud-specific loops out of kube-controller-manager into CCM binaries shipped by each provider. This part shows what moved, what stayed, and how a managed cluster wires an external CCM. On **kind** there is no cloud, so you will confirm that no CCM runs and that nodes never carry the **uninitialized** cloud taint. You need the three-node kind cluster from part 3 and the `k8s-from-zero` namespace. We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2; our cluster is called `k8s-ep34`.

## What you will build

Nothing new to deploy. You will list control-plane Pods, read kube-controller-manager flags, inspect Node objects for `providerID` and taints, and compare what a cloud cluster would add. The diagrams summarise the split and the external-cloud initialisation path.

![Before Kubernetes 1.24, kube-controller-manager also ran in-tree cloud loops for nodes, routes, services and volumes. Those loops now live in cloud-controller-manager with a provider plugin, while kube-controller-manager keeps ReplicaSet, Deployment, Job and the rest.](/diagrams/k8s-from-zero-34-cloud-controller-manager/in-tree-vs-cloud-split.svg)

## Why the split matters

The [Cloud Controller Manager page](https://kubernetes.io/docs/concepts/architecture/cloud-controller/) describes CCM as the control-plane component that embeds **cloud-specific control logic**. The goal is separation: kube-controller-manager should reconcile Kubernetes objects inside the cluster, while CCM reconciles cluster state with an external cloud (instance IDs, routes, load balancers, disk attachments).

That separation lets cloud vendors ship features on their own cadence and keeps the core Kubernetes project free of vendor APIs. It also shrinks the blast radius of cloud credentials: only CCM needs IAM roles that can create load balancers or query instances, not every controller in kube-controller-manager.

Historically, the same binary ran **in-tree** cloud loops. Those loops were **removed** from kube-controller-manager; clusters on AWS, GCP, Azure and others run a **provider's CCM** as a Deployment, static Pod, or host process. The [kube-controller-manager reference](https://kubernetes.io/docs/reference/command-line-tools-reference/kube-controller-manager/) still lists many `--controllers` toggles, but the cloud ones are gone from core.

## What CCM does

The documentation groups CCM controllers into three familiar areas:

- **Node controller:** when a server appears in the cloud, CCM updates the Node with `spec.providerID`, cloud labels and addresses, and (on external clouds) finishes initialisation by removing the uninitialized taint. If the VM is gone, CCM may delete the Node object.
- **Route controller:** configures cloud networking so Pods on different nodes can reach each other; some providers also hand out Pod CIDR blocks.
- **Service controller:** watches `Service` objects and calls the cloud API when `type: LoadBalancer` (or provider-specific annotations) needs a load balancer or health checks.

CCM shares the same reconcile pattern as other controllers (part 29): watch API objects, compare desired and actual state, patch through the API server.

![On k8s-ep34-control-plane, static manifests under /etc/kubernetes/manifests start etcd, kube-apiserver, kube-controller-manager and kube-scheduler. kind does not install cloud-controller-manager because there is no cloud API. Mirror Pods exist only for those four components.](/diagrams/k8s-from-zero-34-cloud-controller-manager/kind-control-plane-without-ccm.svg)

## kind: cluster manager only

A laptop cluster has no cloud API. [Part 2](https://aitamer.news/posts/k8s-from-zero-02-architecture-tour/) already noted that optional box is absent on kind. The lab confirms it in three places:

1. **Static manifests** on the control-plane node list only etcd, API server, controller manager and scheduler (part 30).
2. **`kubectl get pods -n kube-system`** has no `cloud-controller-manager` Pod.
3. **Node objects** have empty `spec.providerID` and no cloud zone labels beyond what kind sets.

Routes and load balancers are simulated differently: kindnet handles networking; `Service type: LoadBalancer` stays `<pending>` unless you install a bare-metal controller (part 19).

That is expected. CCM is not a requirement for learning; it is a requirement for **integrating** a real cloud.

## External cloud: the uninitialized taint

On a managed cluster you typically run the kubelet with **`--cloud-provider=external`**. The [Running cloud-controller-manager](https://kubernetes.io/docs/tasks/administer-cluster/running-cloud-controller/) task explains the contract: kube-controller-manager and kubelet must agree that cloud work is **external**, not in-tree.

When the kubelet registers a Node with `--cloud-provider=external`, Kubernetes adds a **taint**:

```
node.cloudprovider.kubernetes.io/uninitialized=true:NoSchedule
```

The effect is **NoSchedule**: the scheduler must not place new Pods on that Node until CCM's node controller sets `providerID`, fills addresses and cloud labels, and **removes** the taint. CCM's own manifest often tolerates this taint so it can bootstrap on a fresh node.

![With --cloud-provider=external, the kubelet registers a Node with the uninitialized NoSchedule taint. cloud-controller-manager sets providerID and cloud metadata, removes the taint, and the scheduler can place Pods. On kind the kubelet does not use external cloud provider, so this taint never appears.](/diagrams/k8s-from-zero-34-cloud-controller-manager/cloud-taint-initialisation.svg)

The same task notes that if CCM never starts, nodes can remain **unschedulable** with the taint stuck. DaemonSets that need to run before CCM (CNI, CCM itself) ship tolerations for `node.cloudprovider.kubernetes.io/uninitialized`.

On our kind nodes the kubelet config has **no** external cloud provider, so you should not see this taint in the lab.

## Try it: inventory on kind

Set your context to the `k8s-ep34` cluster and namespace `k8s-from-zero`.

1. **Confirm no CCM Pod.**

```bash rail=no-ccm-pod
kubectl get pods -n kube-system -o custom-columns=NAME:.metadata.name,COMPONENT:.metadata.labels.component
kubectl get pods -n kube-system | grep -i cloud || echo "no cloud-controller-manager pod"
```

```text
NAME                                                    COMPONENT
etcd-k8s-ep34-control-plane                           etcd
kube-apiserver-k8s-ep34-control-plane                   kube-apiserver
kube-controller-manager-k8s-ep34-control-plane          kube-controller-manager
kube-scheduler-k8s-ep34-control-plane                   kube-scheduler
coredns-7d6b7c68b4-xxxxx                                coredns
kindnet-xxxxx                                           kindnet
kube-proxy-xxxxx                                        kube-proxy
no cloud-controller-manager pod
```

2. **List static manifest sources** on the control plane (container name matches the node):

```bash rail=static-manifests
docker exec k8s-ep34-control-plane ls -1 /etc/kubernetes/manifests/
```

```text
etcd.yaml
kube-apiserver.yaml
kube-controller-manager.yaml
kube-scheduler.yaml
```

3. **Read kube-controller-manager cloud flags.**

```bash rail=kcm-cloud-flags
docker exec k8s-ep34-control-plane ps aux | grep kube-controller-manager | tr ' ' '\n' | grep -E 'cloud-provider|controllers' | head -20
```

```text
--cloud-provider=
--controllers=*,bootstrapsigner,tokencleaner
```

An empty `--cloud-provider=` means no in-tree provider. All running controllers are cluster-local.

4. **Inspect Node cloud fields and taints.**

```bash rail=node-cloud-fields
kubectl get nodes -o custom-columns=NAME:.metadata.name,PROVIDER:.spec.providerID,TAINTS:.spec.taints
kubectl describe node k8s-ep34-worker | grep -A6 "Taints:"
```

```text
NAME                     PROVIDER   TAINTS
k8s-ep34-control-plane   <none>     <none>
k8s-ep34-worker          <none>     <none>
k8s-ep34-worker2         <none>     <none>
Taints:             <none>
Unschedulable:      false
```

5. **Optional:** create a `LoadBalancer` Service and watch it stay pending (same behaviour as part 19):

```bash rail=lb-pending
kubectl create deployment lb-demo --image=nginx:1.29-alpine -n k8s-from-zero
kubectl expose deployment lb-demo --port=80 --type=LoadBalancer -n k8s-from-zero
kubectl get svc lb-demo -n k8s-from-zero
```

```text
NAME     TYPE           CLUSTER-IP     EXTERNAL-IP   PORT(S)        AGE
lb-demo  LoadBalancer   10.96.xxx.x    <pending>     80:3xxxx/TCP   5s
```

No CCM means no cloud load balancer. Delete the demo when finished: `kubectl delete svc,deploy lb-demo -n k8s-from-zero`.

## When it goes wrong

- **`LoadBalancer` pending forever on a cloud cluster.** CCM is not running, not leader-elected, or lacks IAM rights. Check `kubectl get pods -n kube-system` for your provider's CCM and its logs.
- **Nodes stuck `NotReady` with uninitialized taint.** CCM did not remove the taint. Confirm kubelet has `--cloud-provider=external`, CCM tolerates the taint, and the node controller can match the VM in the cloud API.
- **Duplicate or missing routes in hybrid setups.** Route controller is provider-specific; mismatched Pod CIDR or firewall rules show up as cross-node `ping` failures, not as Kubernetes events.
- **Looking for CCM on kind.** You will not find it. Use a cloud sandbox or provider docs when you need to see `EXTERNAL-IP` populate.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| List CCM | `kubectl get pods -A \| grep cloud-controller` | absent on kind |
| Static sources | `ls /etc/kubernetes/manifests/` | four files on kind |
| KCM cloud flag | `--cloud-provider=` on kube-controller-manager | empty on kind |
| Cloud node ID | `spec.providerID` | set by CCM on clouds |
| Init taint | `node.cloudprovider.kubernetes.io/uninitialized` | only with external provider |
| CCM roles | node, route, service controllers | per provider docs |
| LB Services | `type: LoadBalancer` | needs CCM or addon |

## Recap

- **kube-controller-manager** runs cluster-local controllers; cloud loops moved out of core.
- **cloud-controller-manager** links the cluster to a cloud API through provider plugins.
- **kind** has no CCM, no `providerID`, and no uninitialized cloud taint.
- **External cloud** clusters use `--cloud-provider=external` and depend on CCM to clear the uninitialized taint before scheduling.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "no-ccm-pod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get pods"
        text: "List Pods; -n kube-system limits to the system namespace."
      - token: "grep -i cloud"
        text: "Filter lines for cloud-controller-manager; expect no match on kind."
```

```rail
id: "node-cloud-fields"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get nodes"
        text: "List Nodes cluster-wide."
      - token: "-o custom-columns"
        text: "Print providerID and taints columns; both empty on kind."
```