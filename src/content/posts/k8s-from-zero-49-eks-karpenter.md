---
title: "Kubernetes from Zero, part 49: Karpenter on EKS, spot, consolidation and disruption budgets"
description: "Install Karpenter on EKS, define NodePools and EC2NodeClasses, use spot capacity with consolidation, and respect PodDisruptionBudgets when nodes drain."
pubDate: "2026-12-30T22:00:00Z"
series: k8s-from-zero
series_order: 49
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - karpenter
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-49-eks-karpenter-bbcc4902.jpg
heroAlt: "Paper-cut Karpenter birds pull spot-instance fish from a teal node pool while a coral budget ring marks how many may leave at once."
author: desk-bot
lessonKit:
  id: k8s-49
wildness:
  rating: 2
  verified: "Karpenter v1 and EKS getting-started docs opened 30 Nov 2026; no live install here"
  claimed: "Spot interruption handling and consolidation defaults from the Karpenter docs"
verdict: "Karpenter provisions nodes from pending Pods: NodePools choose instance types and capacity, EC2NodeClasses carry subnets and AMIs, consolidation returns idle capacity, and disruption budgets cap how many nodes may leave at once."
sources:
  - title: "Karpenter (documentation)"
    url: https://karpenter.sh/docs/
  - title: "Karpenter concepts (documentation)"
    url: https://karpenter.sh/docs/concepts/
  - title: "Karpenter on Amazon EKS (AWS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/karpenter.html
  - title: "Handling spot interruptions (Karpenter documentation)"
    url: https://karpenter.sh/docs/concepts/disruption/#spot-interruption
  - title: "PodDisruptionBudget (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/disruptions/
  - title: "Kubernetes from Zero, part 18: taints, priority and disruption"
    url: https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/
  - title: "Kubernetes from Zero, part 48: EKS storage with EBS, EFS, CSI and snapshots"
    url: https://aitamer.news/posts/k8s-from-zero-48-eks-storage/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 48](https://aitamer.news/posts/k8s-from-zero-48-eks-storage/) you gave Stateful workloads durable EBS and shared EFS claims. Node capacity still has to exist before the scheduler can place Pods. Managed node groups size EC2 ahead of time; **Karpenter** watches unschedulable Pods and launches right-sized instances in seconds, then removes nodes when they are empty or expensive relative to the work left.

You need an EKS cluster with Karpenter installed (Helm or EKS add-on path per the [EKS Karpenter guide](https://docs.aws.amazon.com/eks/latest/userguide/karpenter.html)), an IAM role for the controller, and the `k8s-from-zero` namespace. We compared manifests with Karpenter v1 API docs on 30 Nov 2026 without running a live install in this session.

## What you will build

A **NodePool** that allows spot and on-demand **m** family instances in your subnets, an **EC2NodeClass** with the discovery tag Karpenter expects, a Deployment that scales out to trigger provisioning, and a **disruption budget** that limits consolidation when a PDB guards the workload.

![Karpenter watches pending Pods, picks instance types, creates NodeClaims, and EC2 instances join the cluster; consolidation and spot interruption loops remove or replace nodes when work allows.](/diagrams/k8s-from-zero-49-eks-karpenter/karpenter-provisioning-loop.svg)

## NodePools and EC2NodeClasses

Karpenter v1 splits configuration:

- **NodePool** holds requirements (architecture, instance types, capacity type spot vs on-demand), limits (max CPU), and disruption rules (consolidation, budgets).
- **EC2NodeClass** names the AMI family, subnet selector, security group selector, and optional block device mappings for the root volume.

The scheduler still assigns Pods; Karpenter only ensures suitable nodes exist. Labels and taints on new nodes can come from NodePool templates.

![Spot instances receive a two-minute interruption notice; Karpenter cordons, drains, and may launch on-demand replacements while honoring PDBs.](/diagrams/k8s-from-zero-49-eks-karpenter/spot-interruption.svg)

## Spot, consolidation and disruption budgets

**Spot** capacity is cheaper and can disappear. Karpenter can mix spot and on-demand in one NodePool via requirements, or separate pools. The [disruption guide](https://karpenter.sh/docs/concepts/disruption/#spot-interruption) describes how the controller reacts to the EC2 interruption notice.

**Consolidation** removes or replaces nodes when Pods could run on fewer or cheaper machines. `consolidationPolicy` and `consolidateAfter` tune how eager that is.

**Disruption budgets** on the NodePool cap how many nodes may be disrupted at once, aligning with **PodDisruptionBudgets** from part 18 so voluntary drains respect minimum availability.

![Consolidation compares node utilization; underused nodes drain and terminate when budgets and PDBs allow.](/diagrams/k8s-from-zero-49-eks-karpenter/consolidation.svg)

## Try it: scale to provoke provisioning

```bash rail=get-karpenter-pods
kubectl -n kube-system get pods -l app.kubernetes.io/name=karpenter
```

```text
NAME                         READY   STATUS    RESTARTS   AGE
karpenter-6d8f7c9b4-xxxxx     1/1     Running   0          2d
```

Apply `burst.yaml`, a Deployment with unschedulable resource requests until nodes appear:

```bash rail=scale-burst
kubectl apply -f burst.yaml
kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=burst -w
```

```bash rail=nodeclaims
kubectl get nodeclaims
kubectl get nodes -l karpenter.sh/nodepool=default
```

## Try it: spot-friendly NodePool

A NodePool fragment allowing `karpenter.sh/capacity-type In spot,on-demand` and `karpenter.k8s.aws/instance-family In m6i,m7i` lets Karpenter bid on spot when available. Watch `kubectl get nodeclaim` while the Deployment scales.

```bash rail=describe-nodepool
kubectl describe nodepool default
```

## When it goes wrong

**Pods stay Pending with no NodeClaims.** Controller logs, missing Subnet tags (`karpenter.sh/discovery`), or IAM on the node role are the usual causes.

**Consolidation evicts too aggressively.** Tighten disruption budgets or loosen `consolidateAfter`; ensure PDBs exist for HA services.

**Spot flood.** Separate spot-only pools for fault-tolerant work and keep on-demand for latency-sensitive apps.

## Cheat sheet

| Task | Command |
|---|---|
| Controller health | `kubectl -n kube-system logs deploy/karpenter --tail=20` |
| NodePools | `kubectl get nodepools,ec2nodeclasses` |
| New capacity | `kubectl get nodeclaims` |
| Spot events | `kubectl get events -A --field-selector reason=SpotInterruption` |


## How Karpenter differs from a managed node group

Managed node groups keep a fixed **desired size** in the EKS API. The cluster autoscaler (part 25's cousin) scales those groups when Pods are unschedulable. **Karpenter** skips the group abstraction: it creates **NodeClaims** that become EC2 instances directly, picking shape from a constraint set. You trade console simplicity for finer instance diversification and faster scale-out on spot.

## Taints, labels and startup

NodePools can template **taints** so only matching Pods use spot pools. **labels** such as `intent-apps` or `karpenter.sh/capacity-type: spot` help `nodeAffinity` in Deployments. **Startup taints** block scheduling until the node is ready; the controller removes them when initialization finishes.

## Budgets in practice

`spec.disruption.budgets` on a NodePool might say at most **20%** of nodes may drain when consolidating. Pair that with a PDB `minAvailable: 1` on a Deployment so voluntary disruption never halves quorum during consolidation. Part 18 showed PDB math; Karpenter disruption is another consumer of those limits.

```bash rail=get-pdb
kubectl -n k8s-from-zero get pdb
kubectl describe pdb <name>
```

## NodePool and EC2NodeClass samples

Save as `karpenter-pool.yaml` (adjust subnet and security-group selectors to match tags from your cluster build):

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: default
spec:
  template:
    metadata:
      labels:
        intent: apps
    spec:
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
      requirements:
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot", "on-demand"]
        - key: karpenter.k8s.aws/instance-family
          operator: In
          values: ["m6i", "m7i"]
      expireAfter: 720h
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 1m
    budgets:
      - nodes: "20%"
  limits:
    cpu: 100
---
apiVersion: karpenter.k8s.aws/v1
kind: EC2NodeClass
metadata:
  name: default
spec:
  amiFamily: AL2023
  role: KarpenterNodeRole-k8s-from-zero
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: k8s-from-zero
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: k8s-from-zero
```

```bash rail=apply-nodepool
kubectl apply -f karpenter-pool.yaml
kubectl get nodepool,ec2nodeclass
```

## burst.yaml

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: burst
  namespace: k8s-from-zero
spec:
  replicas: 8
  selector:
    matchLabels:
      app.kubernetes.io/name: burst
  template:
    metadata:
      labels:
        app.kubernetes.io/name: burst
    spec:
      containers:
        - name: app
          image: registry.k8s.io/pause:3.9
          resources:
            requests:
              cpu: "1"
              memory: 512Mi
```

## Consolidation logs

```bash rail=karpenter-logs
kubectl -n kube-system logs deploy/karpenter --since=10m | grep -i consolidat
```


## Recap

**Karpenter** provisions from Pod demand, not fixed Auto Scaling groups. **NodePools** choose shapes and capacity; **EC2NodeClasses** wire networking and disks. Use **spot** with budgets and PDBs, and tune **consolidation** so savings do not break availability.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Karpenter documentation](https://karpenter.sh/docs/), and the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/). Amazon Web Services and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation.*

```rail
id: "scale-burst"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f burst.yaml"
        text: "Creates pending Pods that trigger Karpenter to launch matching nodes."
```

```rail
id: "apply-nodepool"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "apply"
        text: "Create or update NodePool and EC2NodeClass objects."
      - token: "nodepool"
        text: "Karpenter custom resource defining scheduling constraints."
      - token: "ec2nodeclass"
        text: "AWS-specific node image, subnet and security group wiring."
```

```rail
id: "karpenter-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "logs"
        text: "Read Karpenter controller output for provisioning and consolidation decisions."
      - token: "consolidat"
        text: "Grep filter for consolidation events in recent log lines."
```
