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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-49-eks-karpenter-684675f0.jpg
heroAlt: "Paper-cut Karpenter birds pull spot-instance fish from a teal node pool while a coral budget ring marks how many may leave at once."
author: desk-bot
lessonKit:
  id: k8s-49
wildness:
  rating: 2
  verified: "Karpenter getting-started and EKS autoscaling docs opened 16 Dec 2026; no live install here"
  claimed: "Spot, consolidation, and install steps from Karpenter and EKS docs; sample output is shaped, not from a subscription run"
verdict: "Karpenter provisions nodes from pending Pods: NodePools choose instance types and capacity, EC2NodeClasses carry subnets and AMIs, consolidation returns idle capacity, and disruption budgets cap how many nodes may leave at once."
sources:
  - title: "Getting started with Karpenter"
    url: https://karpenter.sh/docs/getting-started/getting-started-with-karpenter/
  - title: "Karpenter concepts (documentation)"
    url: https://karpenter.sh/docs/concepts/
  - title: "NodePools (Karpenter documentation)"
    url: https://karpenter.sh/docs/concepts/nodepools/
  - title: "Scale cluster compute with Karpenter and Cluster Autoscaler (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/autoscaling.html
  - title: "Karpenter best practices (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/best-practices/karpenter.html
  - title: "Handling disruptions (Karpenter documentation)"
    url: https://karpenter.sh/docs/concepts/disruption/
  - title: "PodDisruptionBudget (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/pods/disruptions/
  - title: "Kubernetes from Zero, part 18: taints, priority and disruption"
    url: https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/
  - title: "Kubernetes from Zero, part 48: EKS storage with EBS, EFS, CSI and snapshots"
    url: https://aitamer.news/posts/k8s-from-zero-48-eks-storage/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 48](https://aitamer.news/posts/k8s-from-zero-48-eks-storage/) you gave Stateful workloads durable EBS and shared EFS claims. Storage binds to Availability Zones and nodes; the scheduler still needs **capacity** before it can place a Pod. Managed node groups keep a fixed desired count in the EKS API. **Karpenter** watches Pods the scheduler cannot place, evaluates **NodePools** you define, and launches right-sized EC2 instances. When work shrinks or spot prices shift, Karpenter can **consolidate** workloads onto fewer nodes and terminate the rest, as long as **disruption budgets** on the NodePool and **PodDisruptionBudgets** on the workload allow it.

By the end you should install Karpenter on an existing EKS cluster (Helm or documented add-on path), wire **IAM** for the controller and node role, tag subnets and security groups for discovery, author a **NodePool** plus **EC2NodeClass**, provoke provisioning with a burst Deployment, read **NodeClaims**, tune spot versus on-demand requirements, and explain how consolidation interacts with PDBs from [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/). You need the EKS cluster from part 45, the `k8s-from-zero` namespace, `kubectl` through `aws eks update-kubeconfig`, and IAM permission to create instance profiles, pass roles, and run EC2 in worker subnets. We opened the [Karpenter getting-started guide](https://karpenter.sh/docs/getting-started/getting-started-with-karpenter/) and the [EKS autoscaling page](https://docs.aws.amazon.com/eks/latest/userguide/autoscaling.html) on **16 Dec 2026**. That getting-started page set example variables `KARPENTER_VERSION=1.15.4` and `K8S_VERSION=1.36` at read time; always copy the versions printed in the live guide before you install. **We did not run these commands on a billable cluster in this session.** Sample tables below are shaped examples until you verify them in your account.

## What you will build

A verified Karpenter controller in `kube-system`, discovery tags on subnets and security groups, a **default** NodePool that allows **spot** and **on-demand** instance families, a matching **EC2NodeClass** with Amazon Linux 2023, a **burst** Deployment that requests one CPU per replica to force scale-out, a **PodDisruptionBudget** that guards the burst app during consolidation drills, and an optional **spot-only** NodePool with taints for fault-tolerant batch work.

![Karpenter watches pending Pods, picks instance types, creates NodeClaims, and EC2 instances join the cluster; consolidation and spot interruption loops remove or replace nodes when work allows.](/diagrams/k8s-from-zero-49-eks-karpenter/karpenter-provisioning-loop.svg)

## How Karpenter differs from managed node groups

**Amazon EKS managed node groups** expose `minSize`, `maxSize`, and `desiredSize` on an Auto Scaling group. The cluster autoscaler adds nodes to those groups when Pods are unschedulable. Every instance in the group shares one launch template shape unless you add multiple groups by hand.

**Karpenter** provisions **NodeClaims** that become individual EC2 instances. Each launch can pick a different instance type that still satisfies requirements (CPU, memory, architecture, capacity type, zone). You express intent in Kubernetes objects instead of maintaining several parallel node groups. The scheduler still chooses a node for each Pod; Karpenter only ensures suitable nodes exist and removes them when disruption rules say they are unnecessary.

AWS documents Karpenter as open-source software you install and maintain: there is no AWS SLA for the controller itself, and you own upgrade testing for the chart and the Kubernetes minor under it. **EKS Auto Mode** builds on Karpenter ideas for a managed data plane; this lesson stays on self-managed Karpenter beside a small managed node group for system Pods, matching the usual getting-started shape.

## NodePools, EC2NodeClasses and NodeClaims

Karpenter v1 splits AWS wiring from scheduling policy:

| Object | Holds |
|---|---|
| **NodePool** | Requirements (instance families, zones, spot vs on-demand), template labels and taints, disruption (consolidation, budgets, expireAfter), CPU or memory limits |
| **EC2NodeClass** | AMI selector, instance profile role, subnet and security group selectors, optional root volume mappings |
| **NodeClaim** | One provisioning request; becomes a Node when EC2 and kubelet registration succeed |

The [NodePools concepts page](https://karpenter.sh/docs/concepts/nodepools/) states that Karpenter does nothing until at least one NodePool exists. For each unschedulable Pod it loops NodePools; a pool whose taints the Pod does not tolerate is skipped. When multiple pools match, **weight** on the NodePool picks a preferred pool.

**Startup taints** differ from normal taints: Karpenter applies them at launch but does not require the pending Pod to tolerate them. The controller assumes another component clears the taint when the node is ready.

![Spot instances receive a two-minute interruption notice; Karpenter cordons, drains, and may launch on-demand replacements while honoring PDBs.](/diagrams/k8s-from-zero-49-eks-karpenter/spot-interruption.svg)

## Spot, consolidation and disruption budgets

**Spot** capacity trades price for interruption risk. EC2 can reclaim capacity with roughly two minutes of notice. Karpenter reacts by cordoning the node, evicting Pods with respect to PDBs, and optionally launching replacement capacity from requirements that still allow on-demand. Keep fault-tolerant work on spot-heavy pools and latency-sensitive services on on-demand requirements or separate NodePools.

**Consolidation** returns cost when nodes are empty or underutilized. On the NodePool, `disruption.consolidationPolicy` chooses whether consolidation runs only when nodes are empty or also when workloads could fit elsewhere (`WhenEmptyOrUnderutilized` in the lab). `consolidateAfter` delays action so brief traffic spikes do not cause thrash.

**Disruption budgets** on the NodePool cap how many nodes Karpenter may disrupt at once. That is separate from **PodDisruptionBudget** objects, which cap unavailable Pods during evictions. Both must allow a drain: if a PDB needs three of four replicas up, Karpenter cannot finish consolidating that node until another replica is ready elsewhere.

![Consolidation compares node utilization; underused nodes drain and terminate when budgets and PDBs allow.](/diagrams/k8s-from-zero-49-eks-karpenter/consolidation.svg)

## Before you install: IAM and cluster settings

Prerequisites from the getting-started and EKS guides:

1. **Cluster endpoint** reachable from where you run Helm.
2. **OIDC** or **Pod Identity** so the controller ServiceAccount can assume an IAM role (same pattern as part 47).
3. **Karpenter node IAM role** with the policies the guide documents for worker nodes, plus permission for Karpenter to pass the role to new instances.
4. **Controller IAM policy** scoped to EC2, SSM, Pricing, SQS interruption (when enabled), and related actions.
5. **Subnets** in the cluster VPC with enough IP addresses for new instances.

```bash rail=check-karpenter-crds
kubectl api-resources | grep -i karpenter
```

```text
ec2nodeclasses                  karpenter.k8s.aws/v1          true    EC2NodeClass
nodeclaims                      karpenter.sh/v1               true    NodeClaim
nodepools                       karpenter.sh/v1               true    NodePool
```

If the CRDs are missing, finish install before applying NodePools from this lesson.

## Install Karpenter on EKS

The [getting-started guide](https://karpenter.sh/docs/getting-started/getting-started-with-karpenter/) installs Karpenter with **Helm** from the public ECR OCI chart. On 16 Dec 2026 that page used `KARPENTER_VERSION=1.15.4` against example cluster Kubernetes `1.36`. Copy the version variables from the live page; do not invent a chart version from memory. The guide also wires CloudFormation for IAM, tags discovery resources, and can enable an interruption queue for spot notices.

AWS also documents Karpenter beside managed node groups on the [autoscaling](https://docs.aws.amazon.com/eks/latest/userguide/autoscaling.html) page and in [best practices](https://docs.aws.amazon.com/eks/latest/best-practices/karpenter.html). Prefer the getting-started path for a first classroom cluster: keep one small managed node group for `kube-system`, then let Karpenter own application capacity.

After install, confirm the controller Pod is running and the ServiceAccount carries a role:

```bash rail=get-karpenter-pods
kubectl -n kube-system get pods -l app.kubernetes.io/name=karpenter
```

```text
NAME                         READY   STATUS    RESTARTS   AGE
karpenter-6d8f7c9b4-xxxxx     1/1     Running   0          12m
```

```bash rail=controller-sa-irsa
kubectl -n kube-system get sa karpenter -o yaml | grep eks.amazonaws.com/role-arn
```

```text
    eks.amazonaws.com/role-arn: arn:aws:iam::111122223333:role/KarpenterControllerRole-k8s-ep45
```

If the Pod is CrashLoopBackOff or the role annotation is absent, fix IAM trust and Helm values before debugging NodePools.

## Discovery tags on subnets and security groups

Karpenter discovers networking with selectors on **EC2NodeClass**. The usual AWS pattern tags worker subnets and the node security group with `karpenter.sh/discovery: <cluster-name>`.

```bash rail=tag-subnet-discovery
CLUSTER=k8s-ep45
for sid in subnet-0aaa subnet-0bbb subnet-0ccc; do
  aws ec2 create-tags --resources "$sid" --tags Key=karpenter.sh/discovery,Value="$CLUSTER"
done
aws ec2 create-tags --resources sg-0worker --tags Key=karpenter.sh/discovery,Value="$CLUSTER"
```

Replace subnet and security group ids with the ones your EKS cluster uses for nodes. If tags are wrong, Pods stay `Pending`, Karpenter logs mention no subnets, and **no NodeClaims** appear.

```bash rail=describe-ec2nodeclass
kubectl describe ec2nodeclass default
```

```text
Status:
  Conditions:
    Type    Status  Reason
    ----    ------  ------
    Ready   True    Ready
  Subnets:
    Id: subnet-0aaa
```

Ready=False on the class blocks every NodePool that references it.

## NodePool and EC2NodeClass lab

Save as `karpenter-pool.yaml`. Adjust role name, discovery tag value, and instance families to match your Region. AMI selection follows the current Karpenter NodeClass docs with `amiSelectorTerms` (the getting-started guide uses an `al2023@...` alias pinned to the AMI recommended for your Kubernetes minor).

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
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m", "r"]
        - key: karpenter.k8s.aws/instance-generation
          operator: Gt
          values: ["2"]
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
  role: KarpenterNodeRole-k8s-from-zero
  amiSelectorTerms:
    - alias: al2023@latest
  subnetSelectorTerms:
    - tags:
        karpenter.sh/discovery: k8s-ep45
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: k8s-ep45
```

For production, pin the alias to the AMI version string the getting-started guide resolves from SSM for your Kubernetes minor instead of `@latest`.

```bash rail=apply-nodepool
kubectl apply -f karpenter-pool.yaml
kubectl get nodepool,ec2nodeclass
```

```text
NAME      NODECLASS   NODES   READY   AGE
default   default     0       True    18s
NAME      READY   AGE
default   True    18s
```

```bash rail=describe-nodepool
kubectl describe nodepool default
```

When you add a second NodePool, set `weight` higher on the pool you prefer when both match. Keep pools mutually exclusive with taints or disjoint requirements when possible so debugging stays simple.

## Burst provisioning lab

Save as `burst.yaml`:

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

Each replica requests one CPU. If existing nodes cannot absorb eight new cores, the scheduler leaves Pods `Pending` and Karpenter creates NodeClaims.

```bash rail=scale-burst
kubectl apply -f burst.yaml
kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=burst -w
```

```bash rail=watch-burst-pods
kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=burst -o wide
```

```text
NAME                     READY   STATUS    NODE
burst-7d8f9c6b5-aaaa     1/1     Running   ip-10-0-1-11.ec2.internal
burst-7d8f9c6b5-bbbb     0/1     Pending   <none>
```

```bash rail=nodeclaims
kubectl get nodeclaims
kubectl get nodes -l karpenter.sh/nodepool=default
```

```bash rail=describe-nodeclaim
kubectl describe nodeclaim $(kubectl get nodeclaim -o jsonpath='{.items[0].metadata.name}')
```

Expect `Launched` or `Registered` conditions progressing toward ready nodes. Capacity type `spot` or `on-demand` appears in node labels when instances join.

```bash rail=scale-burst-down
kubectl -n k8s-from-zero scale deployment burst --replicas=1
kubectl get nodeclaims
```

After load drops, consolidation may remove empty nodes subject to `consolidateAfter` and disruption budgets.

## PodDisruptionBudget lab with consolidation

From [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/), a **PodDisruptionBudget** limits voluntary disruption during evictions. Karpenter consolidation and spot drains use the same eviction path.

```yaml
apiVersion: policy/v1
kind: PodDisruptionBudget
metadata:
  name: burst-pdb
  namespace: k8s-from-zero
spec:
  minAvailable: 6
  selector:
    matchLabels:
      app.kubernetes.io/name: burst
```

With eight burst replicas, at most two may be unavailable at once during eviction.

```bash rail=apply-pdb
kubectl apply -f burst-pdb.yaml
```

```bash rail=get-pdb
kubectl -n k8s-from-zero get pdb
kubectl describe pdb burst-pdb
```

```text
NAME        MIN AVAILABLE   ALLOWED DISRUPTIONS   AGE
burst-pdb   6               2                     22s
```

```bash rail=patch-disruption-budget
kubectl patch nodepool default --type=merge -p '{"spec":{"disruption":{"budgets":[{"nodes":"1"}]}}}'
```

```bash rail=karpenter-logs
kubectl -n kube-system logs deploy/karpenter --since=10m | grep -i consolidat
```

```bash rail=grep-consolidation
kubectl -n kube-system logs deploy/karpenter --since=15m | grep -E 'disrupt|consolidat|budget'
```

```text
INFO  disruption  budget allowing 1 nodes to disrupt
INFO  consolidation  launching replacement nodeclaim for underutilized node
```

Quoted log lines are illustrative; your controller version may phrase messages differently.

## Spot-only NodePool and taints

For batch work that tolerates loss, a separate pool improves clarity:

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: spot-batch
spec:
  weight: 10
  template:
    metadata:
      labels:
        karpenter.sh/capacity-type: spot
    spec:
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
      requirements:
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["spot"]
        - key: karpenter.k8s.aws/instance-category
          operator: In
          values: ["c", "m"]
      taints:
        - key: spot-only
          effect: NoSchedule
  disruption:
    consolidationPolicy: WhenEmpty
    consolidateAfter: 30s
```

```bash rail=apply-spot-pool
kubectl apply -f spot-batch-nodepool.yaml
```

Workloads need a matching toleration. Watch interruption signals and capacity labels:

```bash rail=spot-interruption-events
kubectl get events -A --field-selector reason=SpotInterruption
```

```bash rail=nodes-by-pool
kubectl get nodes -L karpenter.sh/nodepool,karpenter.sh/capacity-type
```

```text
NAME                          STATUS   NODEPOOL    CAPACITY-TYPE
ip-10-0-2-44.ec2.internal     Ready    spot-batch  spot
```

## Limits, coexistence, and storage during churn

Set NodePool `limits.cpu` (and memory when you need it) so a bad Deployment cannot launch unbounded capacity. Keep a small managed node group for CoreDNS, the Karpenter controller, and observability agents so system Pods do not depend on Karpenter to schedule Karpenter.

StatefulSets with EBS from part 48 still need **WaitForFirstConsumer** and AZ affinity after a drain: consolidation moves Pods; volumes reattach only in the same Availability Zone. Prefer on-demand requirements for quorum databases unless you have a multi-AZ storage story.

## Interruption queue and expireAfter

The getting-started guide can create an **SQS interruption queue** so Karpenter hears Spot interruption, rebalance, and instance-stop events before the node disappears. Wire `settings.interruptionQueue` in Helm to that queue name. Without the queue, Karpenter still reacts when the node becomes NotReady, but you lose the two-minute head start that lets drains finish cleanly.

**expireAfter** on the NodePool template (720h in the lab) forces eventual replacement even when consolidation is quiet. Use it to rotate AMIs and pick up security patches on a calendar. Shorten expireAfter in classrooms when you want to watch NodeClaim replacement without waiting a month.

## Observability signals while you learn

Watch three signals during every lab: **Pending Pod count**, **NodeClaim conditions**, and **controller logs**. Pending Pods without NodeClaims point at IAM or discovery. NodeClaims that stay Unregistered point at AMI, bootstrap, or the node role. Consolidation log lines that cite budgets explain why a node remains after you scale the burst Deployment down.

Keep DaemonSets for the VPC CNI and kube-proxy healthy on every new node before you blame Karpenter for Pending Pods that lack IPs. Part 46 covered prefix delegation and IP exhaustion; Karpenter can launch instances faster than a mis-sized subnet can assign addresses.

## When it goes wrong

| Symptom | Likely cause | What to check |
|---|---|---|
| Pods Pending, no NodeClaims | Controller IAM, tags, or Ready=False class | Controller logs; discovery tags; `kubectl describe ec2nodeclass` |
| NodeClaims never Register | Capacity, AMI, or node role | NodeClaim events; instance profile; AMI alias for the plane minor |
| Consolidation thrash | Budgets too loose or PDB missing | `consolidateAfter`; NodePool budgets; PDBs on quorum apps |
| Spot flood on critical apps | Capacity-type includes spot | Split NodePools; taints for batch |
| PDB blocks drain forever | `ALLOWED DISRUPTIONS` at zero | Scale replicas or relax `minAvailable` |

Trace one Pending Pod with `kubectl describe pod`, then `kubectl get events`, then NodeClaim status, then controller logs. That order separates scheduler decisions from AWS launch failures.

## Mapping table: Kubernetes to AWS

| Kubernetes | AWS |
|---|---|
| NodePool requirements | EC2 instance type filters and capacity type |
| EC2NodeClass role | IAM instance profile assumed by the worker |
| EC2NodeClass subnet selectors | VPC subnets tagged for discovery |
| NodeClaim | One EC2 RunInstances decision and its Node |
| Disruption / PDB | Cordon, drain, and TerminateInstances when budgets allow |

Coexistence with managed node groups is normal: system Pods on the managed group, application scale on Karpenter. Do not point two autoscalers at the same ASG. If you still run cluster autoscaler on a group, leave Karpenter NodePools disjoint from that group's labels and taints.

## Cheat sheet

| Task | Command |
|---|---|
| Controller health | `kubectl -n kube-system logs deploy/karpenter --tail=20` |
| NodePools | `kubectl get nodepools,ec2nodeclasses` |
| New capacity | `kubectl get nodeclaims` |
| Spot events | `kubectl get events -A --field-selector reason=SpotInterruption` |
| PDB floor | `kubectl get pdb -A` |

## Recap

**Karpenter** provisions from Pod demand, not fixed Auto Scaling group sizes. **NodePools** choose shapes, capacity types, and disruption rules; **EC2NodeClasses** wire subnets, security groups, AMIs, and the node IAM role. Use **spot** where tolerable, **consolidation** to reclaim idle capacity, and **disruption budgets** plus **PDBs** so savings do not break availability. Install with Pod Identity or IRSA, tag discovery on subnets, verify CRDs, then scale a lab Deployment and read NodeClaims before you trust production pools.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Karpenter documentation](https://karpenter.sh/docs/), and the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/). Amazon Web Services and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or Amazon Web Services.*

```rail
id: "check-karpenter-crds"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "api-resources"
        text: "List API resource types registered on the server."
      - token: "|"
        text: "Shell pipe."
      - token: "grep"
        text: "Filter lines."
      - token: "-i"
        text: "Case-insensitive match."
      - token: "karpenter"
        text: "Keep CRDs and resources from Karpenter API groups."
```

```rail
id: "get-karpenter-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace flag."
      - token: "kube-system"
        text: "Where the Karpenter controller runs."
      - token: "get"
        text: "Display resources."
      - token: "pods"
        text: "Pod objects."
      - token: "-l"
        text: "Label selector."
      - token: "app.kubernetes.io/name=karpenter"
        text: "Standard chart label for Karpenter."
```

```rail
id: "controller-sa-irsa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "kube-system"
        text: "Controller namespace."
      - token: "get"
        text: "Fetch the ServiceAccount."
      - token: "sa"
        text: "ServiceAccount resource (short name)."
      - token: "karpenter"
        text: "Default ServiceAccount name from the chart."
      - token: "-o"
        text: "Output format."
      - token: "yaml"
        text: "Print full object YAML."
      - token: "|"
        text: "Pipe to grep."
      - token: "grep"
        text: "Show the IRSA annotation line."
      - token: "eks.amazonaws.com/role-arn"
        text: "Links the ServiceAccount to an IAM role."
```

```rail
id: "tag-subnet-discovery"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "CLUSTER"
        text: "Shell variable set to your EKS cluster name."
      - token: "aws"
        text: "AWS CLI."
      - token: "ec2"
        text: "EC2 service."
      - token: "create-tags"
        text: "Apply tags to subnet or security group resources."
      - token: "karpenter.sh/discovery"
        text: "Tag key Karpenter subnet selectors match."
```

```rail
id: "describe-ec2nodeclass"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "describe"
        text: "Events and status for one object."
      - token: "ec2nodeclass"
        text: "AWS node class wiring subnets and AMIs."
      - token: "default"
        text: "Name from karpenter-pool.yaml."
```

```rail
id: "apply-nodepool"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create or update objects from a file."
      - token: "-f"
        text: "File path."
      - token: "karpenter-pool.yaml"
        text: "NodePool and EC2NodeClass manifests."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "List NodePool and EC2NodeClass to confirm READY."
      - token: "nodepool,ec2nodeclass"
        text: "Comma-separated types on one get line."
```

```rail
id: "describe-nodepool"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "describe"
        text: "Detailed status including requirements and disruption."
      - token: "nodepool"
        text: "Karpenter NodePool resource."
      - token: "default"
        text: "Pool name from the lab."
```

```rail
id: "scale-burst"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create the burst Deployment."
      - token: "-f"
        text: "Manifest file burst.yaml."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-w"
        text: "Watch mode: repeat get until you interrupt."
      - token: "Pending"
        text: "Scheduler state before nodes exist."
```

```rail
id: "watch-burst-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace k8s-from-zero."
      - token: "get"
        text: "List Pods."
      - token: "pods"
        text: "Pod resource."
      - token: "-l"
        text: "Label selector for burst app."
      - token: "app.kubernetes.io/name=burst"
        text: "Label on the Deployment template."
      - token: "-o"
        text: "Output."
      - token: "wide"
        text: "Include node column."
```

```rail
id: "nodeclaims"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List NodeClaim objects created during provisioning."
      - token: "nodeclaims"
        text: "Per-instance Karpenter claims."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nodes"
        text: "Worker Node objects registered with the API."
      - token: "-l"
        text: "Label selector."
      - token: "karpenter.sh/nodepool=default"
        text: "Label Karpenter sets linking the node to a NodePool."
```

```rail
id: "describe-nodeclaim"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "describe"
        text: "Events on one NodeClaim."
      - token: "$(kubectl get nodeclaim -o jsonpath='{.items[0].metadata.name}')"
        text: "Shell substitution: first claim name; replace when debugging a specific claim."
```

```rail
id: "scale-burst-down"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace."
      - token: "scale"
        text: "Change replica count."
      - token: "deployment"
        text: "Deployment workload."
      - token: "burst"
        text: "Lab Deployment name."
      - token: "--replicas=1"
        text: "Drop load so consolidation can remove nodes."
```

```rail
id: "apply-pdb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create PodDisruptionBudget burst-pdb."
      - token: "-f"
        text: "burst-pdb.yaml file."
```

```rail
id: "get-pdb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace k8s-from-zero."
      - token: "get"
        text: "List PDB objects."
      - token: "pdb"
        text: "PodDisruptionBudget short name."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe"
        text: "Shows current healthy pods versus minAvailable."
      - token: "burst-pdb"
        text: "PDB guarding the burst Deployment."
```

```rail
id: "patch-disruption-budget"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "patch"
        text: "Merge fields into NodePool default."
      - token: "nodepool"
        text: "Resource type."
      - token: "--type=merge"
        text: "Merge patch strategy."
      - token: "-p"
        text: "Patch body JSON."
```

```rail
id: "karpenter-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "kube-system namespace."
      - token: "logs"
        text: "Fetch controller container logs."
      - token: "deploy/karpenter"
        text: "Controller Deployment."
      - token: "--since=10m"
        text: "Only recent lines."
      - token: "|"
        text: "Pipe to grep."
      - token: "grep"
        text: "Filter for consolidation messages."
      - token: "-i"
        text: "Case-insensitive."
      - token: "consolidat"
        text: "Substring matching consolidate or consolidation."
```

```rail
id: "grep-consolidation"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "logs"
        text: "Controller log stream."
      - token: "--since=15m"
        text: "Wider time window."
      - token: "grep"
        text: "Extended regex filter."
      - token: "-E"
        text: "Extended regex."
      - token: "disrupt|consolidat|budget"
        text: "Disruption budget and consolidation keywords."
```

```rail
id: "apply-spot-pool"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Install spot-batch NodePool."
      - token: "-f"
        text: "spot-batch-nodepool.yaml."
```

```rail
id: "spot-interruption-events"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List events."
      - token: "events"
        text: "Cluster event stream."
      - token: "-A"
        text: "All namespaces."
      - token: "--field-selector"
        text: "Filter events."
      - token: "reason=SpotInterruption"
        text: "EC2 spot notice surfaced by Karpenter."
```

```rail
id: "nodes-by-pool"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List nodes."
      - token: "nodes"
        text: "Node objects."
      - token: "-L"
        text: "Add label columns to the table."
      - token: "karpenter.sh/nodepool"
        text: "NodePool that launched the node."
      - token: "karpenter.sh/capacity-type"
        text: "Spot or on-demand label."
```
