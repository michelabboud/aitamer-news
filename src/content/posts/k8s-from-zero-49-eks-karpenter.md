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
  verified: "Karpenter v1 and EKS getting-started docs opened 30 Nov 2026; no live install here"
  claimed: "Spot interruption, consolidation, Helm install outline, and PDB interaction from Karpenter and EKS docs; lab output is reference-only"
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
In [part 48](https://aitamer.news/posts/k8s-from-zero-48-eks-storage/) you gave Stateful workloads durable EBS and shared EFS claims. Storage binds to Availability Zones and nodes; the scheduler still needs **capacity** before it can place a Pod. Managed node groups keep a fixed desired count in the EKS API. **Karpenter** watches Pods the scheduler cannot place, evaluates **NodePools** you define, and launches right-sized EC2 instances in seconds. When work shrinks or spot prices shift, Karpenter can **consolidate** workloads onto fewer nodes and terminate the rest, as long as **disruption budgets** on the NodePool and **PodDisruptionBudgets** on the workload allow it.

By the end you should be able to install Karpenter on an existing EKS cluster (Helm or add-on path), wire **IAM** for the controller and node role, tag subnets and security groups for discovery, author a **NodePool** plus **EC2NodeClass**, provoke provisioning with a burst Deployment, read **NodeClaims**, tune spot versus on-demand requirements, and explain how consolidation interacts with PDBs from [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/). You need the EKS cluster from part 45, the `k8s-from-zero` namespace, `kubectl` through `aws eks update-kubeconfig`, and IAM permission to create instance profiles, pass roles, and run EC2 in worker subnets. We aligned every manifest with Karpenter **v1** API shapes and the [EKS Karpenter guide](https://docs.aws.amazon.com/eks/latest/userguide/karpenter.html) on 30 Nov 2026. **We did not run these commands on a billable cluster in this session.** Sample tables below are shaped examples from the documentation until you verify them in your account.


## What you will build

A verified Karpenter controller in `kube-system`, discovery tags on subnets and security groups, a **default** NodePool that allows **spot** and **on-demand** **m** family instances, matching **EC2NodeClass** with AL2023, a **burst** Deployment that requests one CPU per replica to force scale-out, a **PodDisruptionBudget** that guards the burst app during consolidation drills, and an optional **spot-only** NodePool with taints for fault-tolerant batch work. Along the way you list NodeClaims while Pods sit `Pending`, read consolidation lines in controller logs, and watch events when EC2 sends a spot interruption notice.

![Karpenter watches pending Pods, picks instance types, creates NodeClaims, and EC2 instances join the cluster; consolidation and spot interruption loops remove or replace nodes when work allows.](/diagrams/k8s-from-zero-49-eks-karpenter/karpenter-provisioning-loop.svg)


## How Karpenter differs from managed node groups

**Amazon EKS managed node groups** expose `minSize`, `maxSize`, and `desiredSize` on an Auto Scaling group. The **cluster autoscaler** (see part 25 in this series) adds nodes to those groups when Pods are unschedulable. Every instance in the group shares one launch template shape unless you add multiple groups by hand.

**Karpenter** provisions **NodeClaims** that become individual EC2 instances. Each launch can pick a different instance type that still satisfies requirements (CPU, memory, architecture, capacity type, zone). You express intent in Kubernetes objects instead of maintaining several parallel node groups. The scheduler still chooses a node for each Pod; Karpenter only ensures suitable nodes exist and removes them when disruption rules say they are unnecessary.

Trade-offs are real. Managed groups are familiar in the AWS console and work without extra controllers. Karpenter shines when workloads are bursty, when spot savings matter, and when you want consolidation to chase bin-packing automatically. Operational cost moves into NodePool design, IAM, subnet tags, and reading controller logs.


## NodePools, EC2NodeClasses and NodeClaims

Karpenter v1 splits AWS wiring from scheduling policy:

| Object | Holds |
|---|---|
| **NodePool** | Requirements (instance families, zones, spot vs on-demand), template labels and taints, disruption (consolidation, budgets, expireAfter), cluster-wide CPU or memory limits |
| **EC2NodeClass** | AMI family, instance profile role, subnet and security group selectors, optional block device mappings for the root volume |
| **NodeClaim** | One provisioning request; becomes a Node when EC2 and kubelet registration succeed |

The [NodePools concepts page](https://karpenter.sh/docs/concepts/nodepools/) states that Karpenter does nothing until at least one NodePool exists. For each unschedulable Pod it loops NodePools; a pool whose taints the Pod does not tolerate is skipped. When multiple pools match, **weight** on the NodePool picks a preferred pool.

**Startup taints** are different from normal taints: Karpenter applies them at launch but does not require the pending Pod to tolerate them. The controller assumes another component (often a DaemonSet) clears the taint when the node is ready.

![Spot instances receive a two-minute interruption notice; Karpenter cordons, drains, and may launch on-demand replacements while honoring PDBs.](/diagrams/k8s-from-zero-49-eks-karpenter/spot-interruption.svg)


## Spot, consolidation and disruption budgets

**Spot** capacity trades price for interruption risk. EC2 can reclaim capacity with roughly two minutes of notice. Karpenter reacts by cordoning the node, evicting Pods with respect to PDBs, and optionally launching replacement capacity from requirements that still allow on-demand. The [disruption guide](https://karpenter.sh/docs/concepts/disruption/#spot-interruption) documents the controller flow; your job is to keep fault-tolerant work on spot-heavy pools and keep latency-sensitive services on on-demand requirements or separate NodePools.

**Consolidation** returns cost when nodes are empty or underutilized. On the NodePool, `disruption.consolidationPolicy` chooses whether consolidation runs only when nodes are empty or also when workloads could fit elsewhere (`WhenEmptyOrUnderutilized` in our lab). `consolidateAfter` delays action so brief traffic spikes do not cause thrash.

**Disruption budgets** on the NodePool cap how many nodes Karpenter may disrupt at once during consolidation, expiry, or voluntary disruption. That is separate from but related to **PodDisruptionBudget** objects, which cap unavailable Pods during evictions. Both must allow a drain: if a PDB needs three of four replicas up, Karpenter cannot evict a fourth Pod on that node until another replica is ready elsewhere.

![Consolidation compares node utilization; underused nodes drain and terminate when budgets and PDBs allow.](/diagrams/k8s-from-zero-49-eks-karpenter/consolidation.svg)


## Before you install: IAM and cluster settings

The [EKS Karpenter guide](https://docs.aws.amazon.com/eks/latest/userguide/karpenter.html) lists prerequisites you should complete before Helm or the add-on:

1. **Cluster endpoint** reachable from where you run Helm (public or private per your network design).
2. **OIDC provider** associated with the cluster for IRSA on the Karpenter controller ServiceAccount (same pattern as part 47).
3. **Karpenter node IAM role** with the policies AWS documents for worker nodes, plus what Karpenter needs to pass the role to new instances.
4. **Controller IAM policy** scoped to EC2, SSM, Pricing, and related actions Karpenter uses to launch and terminate instances in your account and Region.
5. **Subnets** in the cluster VPC with enough IP addresses for new instances; private subnets are typical for workers.

Record cluster name, Region, VPC id, and subnet ids. Replace placeholder names such as `k8s-ep45` and account id `111122223333` in snippets with your values.

```bash rail=check-karpenter-crds
kubectl api-resources | grep -i karpenter
```

```text
ec2nodeclasses                  karpenter.k8s.aws/v1          true    EC2NodeClass
nodeclaims                      karpenter.sh/v1               true    NodeClaim
nodepools                       karpenter.sh/v1               true    NodePool
```

If the CRDs are missing, the controller is not installed yet or the API version in your cluster is older than v1; finish install before applying NodePools from this lesson.


## Install Karpenter on EKS

AWS documents two common paths: **Helm** from the Karpenter chart repository and the **EKS managed add-on** where available for your Kubernetes version. Both install the controller Deployment in `kube-system` and register CRDs.

**Helm path (outline).** Create the controller IAM policy from the upstream JSON in the Karpenter repository, attach it to a role trusted by the Karpenter ServiceAccount via IRSA, create the node role and instance profile, then install the chart with values that set `settings.clusterName`, interruption queue (if you enable SQS for spot), and service account annotations. Exact flag names change between chart versions; copy from the guide for your chart version rather than from memory.

**Add-on path (outline).** In the EKS console or with `aws eks create-addon`, select `karpenter` (name per current AWS docs), associate the pod execution role, and complete the companion CloudFormation or Terraform for IAM if the guide supplies it.

After install, confirm the controller Pod is running:

```bash rail=get-karpenter-pods
kubectl -n kube-system get pods -l app.kubernetes.io/name=karpenter
```

```text
NAME                         READY   STATUS    RESTARTS   AGE
karpenter-6d8f7c9b4-xxxxx     1/1     Running   0          12m
```

Confirm IRSA on the controller ServiceAccount:

```bash rail=controller-sa-irsa
kubectl -n kube-system get sa karpenter -o yaml | grep eks.amazonaws.com/role-arn
```

```text
    eks.amazonaws.com/role-arn: arn:aws:iam::111122223333:role/KarpenterControllerRole-k8s-ep45
```

If the Pod is CrashLoopBackOff or the role annotation is absent, fix IAM trust and the add-on or Helm values before debugging NodePools. A missing controller policy shows up immediately as forbidden errors in logs.


## Discovery tags on subnets and security groups

Karpenter discovers networking with label selectors on **EC2NodeClass**. On AWS the usual pattern tags worker subnets and the node security group with `karpenter.sh/discovery: <cluster-name>` so one EC2NodeClass can match resources without hard-coding subnet ids in YAML.

```bash rail=tag-subnet-discovery
CLUSTER=k8s-ep45
for sid in subnet-0aaa subnet-0bbb subnet-0ccc; do
  aws ec2 create-tags --resources "$sid" --tags Key=karpenter.sh/discovery,Value="$CLUSTER"
done
aws ec2 create-tags --resources sg-0worker --tags Key=karpenter.sh/discovery,Value="$CLUSTER"
```

Replace subnet and security group ids with the ones your EKS cluster uses for nodes. If tags are wrong, Pods stay `Pending`, Karpenter logs mention no subnets, and **no NodeClaims** appear.

Describe what the EC2NodeClass selected:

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

Ready=False on the class is a precondition failure for every NodePool that references it.


## NodePool and EC2NodeClass lab

Save as `karpenter-pool.yaml`. Adjust role name, discovery tag value, and instance families to match your Region and capacity.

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
        karpenter.sh/discovery: k8s-ep45
  securityGroupSelectorTerms:
    - tags:
        karpenter.sh/discovery: k8s-ep45
```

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

Read `Requirements`, `Limits`, and `Disruption` in the describe output. They are the live interpretation of the YAML you applied.

**Weight and multiple pools.** When you add a second NodePool, set `weight` higher on the pool you prefer when both match. Keep pools mutually exclusive with taints or disjoint requirements when possible so debugging stays simple.


## burst.yaml and provisioning lab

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

Scale back when the lab ends:

```bash rail=scale-burst-down
kubectl -n k8s-from-zero scale deployment burst --replicas=1
kubectl get nodeclaims
```

After load drops, consolidation may remove empty nodes subject to `consolidateAfter` and disruption budgets.


## PodDisruptionBudget lab with consolidation

From [part 18](https://aitamer.news/posts/k8s-from-zero-18-taints-priority-and-disruption/), a **PodDisruptionBudget** limits voluntary disruption during evictions. Karpenter consolidation and spot drains use the same eviction path.

Save as `burst-pdb.yaml`:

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

Tighten the NodePool disruption budget if consolidation still moves faster than you want:

```bash rail=patch-disruption-budget
kubectl patch nodepool default --type=merge -p '{"spec":{"disruption":{"budgets":[{"nodes":"1"}]}}}'
```

Re-run the burst scale exercise and read controller logs while PDB and NodePool budgets compete for how many drains may proceed.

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
        - key: karpenter.k8s.aws/instance-family
          operator: In
          values: ["m6i", "c6i"]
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

Workloads need a toleration:

```yaml
tolerations:
  - key: spot-only
    operator: Exists
    effect: NoSchedule
```

Watch spot interruption signals:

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


## Taints, labels and kubelet settings

**Labels** on the NodePool template land on every provisioned node. Use them in `nodeSelector` or `nodeAffinity` so only intended apps land on spot hardware.

**Taints** repel Pods unless tolerated. Pair spot pools with explicit tolerations so production Deployments never drift onto interruptible capacity by accident.

**Kubelet-related settings** moved from NodePool to EC2NodeClass in v1 (per upstream release notes). When you need max pods density or reserved CPU, set them on the class your NodePool references.

**expireAfter** rotates nodes on a calendar rhythm. Long-lived nodes accumulate patch debt; expiry triggers replacement drains that also respect disruption budgets and PDBs.


## Limits and cost guardrails

`spec.limits.cpu` and `spec.limits.memory` on a NodePool stop Karpenter from provisioning past a ceiling. That protects accounts from runaway scale when a misconfigured Deployment requests huge replica counts.

Pair limits with AWS **Service Quotas** on EC2 instances and vCPUs. Karpenter can request shapes your account cannot launch; NodeClaims then fail with clear events while Pods remain Pending.

For mixed spot and on-demand in one pool, Karpenter prefers cheaper spot when requirements allow. If spot capacity is thin in an Availability Zone, it falls back to on-demand when listed in requirements.


## When it goes wrong

**Pods stay Pending with no NodeClaims.** Check controller logs, IAM on the controller role, instance profile on the node role, subnet and security group tags, and EC2NodeClass Ready status. Missing `karpenter.sh/discovery` tags are the most common classroom mistake.

**NodeClaims created but no Node.** Inspect the NodeClaim events for `InsufficientInstanceCapacity` or authorization failures. Pick additional instance families in requirements or another zone.

**Consolidation evicts too aggressively.** Loosen `consolidateAfter`, tighten NodePool disruption budgets, and add PDBs for services that need quorum. Remember StatefulSets with EBS from part 48: consolidation drains nodes; volumes detach and reattach on the same AZ constraints.

**Spot flood during interruption window.** Move critical Deployments to on-demand-only requirements. Keep batch Jobs on tainted spot pools.

**PDB blocked drain forever.** `ALLOWED DISRUPTIONS` at zero means evictions stop. Either scale up replicas, relax `minAvailable`, or accept that Karpenter will not finish consolidation on that node until another replica can schedule.


## Scenario walkthrough: trace one Pending Pod

1. `kubectl describe pod` shows `FailedScheduling` events from the default scheduler.
2. Karpenter binds the Pod to a NodePool that matches tolerations and requirements.
3. A NodeClaim appears; EC2 launches; the node joins; the Pod schedules.
4. When load falls, consolidation marks underutilized nodes after `consolidateAfter`.
5. Evictions respect PDB; the node drains; the NodeClaim deletes; EC2 terminates.

```bash rail=api-resources-karpenter
kubectl api-resources --api-group=karpenter.sh
kubectl api-resources --api-group=karpenter.k8s.aws
```

## Scenario: regulated clusters

Some teams forbid spot in production accounts. Use requirements that list only `on-demand` on production NodePools and spot only on a separate account or pool with explicit taints. Document which namespaces may tolerate spot taints.

## Scenario: GPU or arm64 silos

Add requirements on `kubernetes.io/arch` and vendor labels for accelerators. Keep GPU pools small with tight `limits` so expensive shapes do not launch for generic CPU Pods.


## Mapping table: Kubernetes to AWS

| Kubernetes | AWS artifact |
|---|---|
| EC2NodeClass | Launch template ingredients: AMI, subnets, security groups, instance profile |
| NodeClaim | Pending EC2 instance plus internal Karpenter state |
| Node | Registered kubelet with providerID pointing at `aws:///zone/i-instanceid` |
| NodePool disruption | Draining behavior before `TerminateInstances` |

## Connect to part 50

[Part 50](https://aitamer.news/posts/k8s-from-zero-50-eks-operations/) covers upgrades, extended support windows, add-on versions, observability, and cost review. Karpenter makes node churn faster; pair it with snapshot discipline from part 48 and dashboards on Pending Pods, NodeClaim age, and spot interruption rate.

## Workshop timing

Budget half a day on a lab cluster: one hour for IAM and install, one hour for NodePool and burst provisioning, one hour for PDB plus consolidation observation, remainder for spot pool exercises and cleanup.

## Glossary

| Term | Meaning |
|---|---|
| Consolidation | Karpenter-driven effort to remove or replace underused nodes |
| Disruption budget | NodePool cap on concurrent node disruptions |
| NodeClaim | Per-instance provisioning object |
| Capacity type | Spot, on-demand, or reserved per requirements |

## Cheat sheet

| Task | Command |
|---|---|
| Controller health | `kubectl -n kube-system logs deploy/karpenter --tail=20` |
| NodePools | `kubectl get nodepools,ec2nodeclasses` |
| New capacity | `kubectl get nodeclaims` |
| Spot events | `kubectl get events -A --field-selector reason=SpotInterruption` |
| PDB floor | `kubectl get pdb -A` |



## Helm install lab (reference manifests)

The upstream project publishes a Helm chart. Treat version numbers as examples; confirm the chart version against the [Karpenter install guide](https://karpenter.sh/docs/getting-started/getting-started-with-karpenter/) for your Kubernetes minor version before you paste values into production.

**Step 1: Export cluster identity.**

```bash rail=helm-env-cluster
export CLUSTER_NAME=k8s-ep45
export AWS_REGION=us-west-2
export KARPENTER_VERSION=1.0.6
aws eks describe-cluster --name "$CLUSTER_NAME" --query 'cluster.endpoint' --output text
```

```text
https://ABC123.gr7.us-west-2.eks.amazonaws.com
```

**Step 2: Install CRDs and chart (reference only).** Follow the guide for whether CRDs ship with the chart or apply separately in your version.

```bash rail=helm-install-karpenter
helm upgrade --install karpenter oci://public.ecr.aws/karpenter/karpenter \
  --version "${KARPENTER_VERSION}" \
  --namespace kube-system \
  --create-namespace \
  --set settings.clusterName="${CLUSTER_NAME}" \
  --set settings.interruptionQueue="" \
  --set serviceAccount.annotations."eks\.amazonaws\.com/role-arn"="arn:aws:iam::111122223333:role/KarpenterControllerRole-${CLUSTER_NAME}" \
  --wait
```

We left `interruptionQueue` empty here. When you enable the SQS interruption pipeline documented for spot, set the queue name so Karpenter receives EC2 interruption messages faster than watch polling alone.

**Step 3: Confirm chart resources.**

```bash rail=helm-list-karpenter
helm list -n kube-system | grep karpenter
kubectl -n kube-system get deploy karpenter -o wide
```

```text
NAME       NAMESPACE   REVISION  STATUS   CHART
karpenter  kube-system 1         deployed karpenter-1.0.6
```

If `--wait` times out, describe the Pod and fix image pull or IAM before continuing the NodePool lab.

## EKS add-on install path

When your control plane version supports the managed add-on, `aws eks describe-addon-versions --addon-name karpenter` lists compatible builds. Creating the add-on without the companion node role and instance profile leaves NodeClaims stuck in `Unknown` state forever in the classroom.

```bash rail=eks-describe-karpenter-addon
aws eks describe-addon-versions --addon-name karpenter --query 'addons[0].addonVersions[0].addonVersion' --output text
```

```text
v1.0.6-eksbuild.1
```

Use the CloudFormation or Terraform modules AWS links from the user guide so the controller role, node role, and interruption queue match what the add-on expects. Mixed manual IAM and automated add-on installs are a frequent source of `AccessDenied` in controller logs.

## EC2NodeClass depth: AMI, disk and role

**amiFamily** selects the EKS-optimized Amazon Linux lineage. AL2023 is the common default on new guides; match what your worker nodes already run so kubelet and containerd behavior stay consistent with managed node groups you might still operate during migration.

**role** names the instance profile role Karpenter passes to new instances. It must trust `ec2.amazonaws.com` and include `AmazonEKSWorkerNodePolicy`, `AmazonEKS_CNI_Policy`, and `AmazonEC2ContainerRegistryPullOnly` (or the equivalents your organization standardizes). Without the instance profile, EC2 launches but the node never registers.

**blockDeviceMappings** resize the root volume when small AMIs fill with pulled images during bursty scale-out:

```yaml
  blockDeviceMappings:
    - deviceName: /dev/xvda
      ebs:
        volumeSize: 80Gi
        volumeType: gp3
        encrypted: true
        deleteOnTermination: true
```

```bash rail=patch-ec2nodeclass-disk
kubectl apply -f ec2nodeclass-disk-patch.yaml
kubectl describe ec2nodeclass default | sed -n '/Block Device/,/Conditions/p'
```

Disk changes affect new NodeClaims only; existing nodes keep their original mapping until replaced by expiry or consolidation.

## Interruption queue and spot notices

Spot instances publish an interruption notice roughly two minutes before reclaim. Karpenter can subscribe to an SQS queue fed by EventBridge rules so drains start promptly. The [spot interruption section](https://karpenter.sh/docs/concepts/disruption/#spot-interruption) ties queue setup to Helm values or add-on parameters.

Even without a queue, Karpenter eventually observes the interruption through cloud provider signals, but the queue reduces tail latency for stateful Pods that need time to flush buffers. Pair queues with generous `terminationGracePeriod` on Pods and realistic PDBs.

```bash rail=check-interruption-queue
aws sqs get-queue-attributes --queue-url "$(aws sqs get-queue-url --queue-name Karpenter-${CLUSTER_NAME} --query QueueUrl --output text)" --attribute-names ApproximateNumberOfMessages
```

```text
{
    "Attributes": {
        "ApproximateNumberOfMessages": "0"
    }
}
```

During a real interruption drill, message count may rise briefly while the controller consumes events.

## Consolidation policies in depth

`consolidationPolicy: WhenEmpty` removes only nodes with no running Pods (other than DaemonSets that tolerate taints). It is conservative: you keep paying for partially empty nodes until every app Pod leaves.

`WhenEmptyOrUnderutilized` enables bin-packing. Karpenter simulates whether remaining Pods could schedule on fewer nodes. If yes, it picks victims, respects budgets, evicts through the API, and terminates backing instances.

`consolidateAfter` is a cooling period. Set it to `30s` in labs to watch behavior quickly; use `5m` or longer in production so short scale-down glitches do not delete nodes that will be needed again.

`disruption.budgets` entries accept `nodes: "20%"` or `nodes: "2"` style values. Multiple budget entries can time-box disruption (schedule windows) per upstream docs; start with a single percentage budget before you add cron-shaped rules.

```bash rail=consolidation-policy-whenempty
kubectl patch nodepool default --type=merge -p '{"spec":{"disruption":{"consolidationPolicy":"WhenEmpty","consolidateAfter":"2m"}}}'
```

After patch, underutilized but non-empty nodes should stop disappearing until you restore `WhenEmptyOrUnderutilized`.

## PodDisruptionBudget mathematics (part 18 recap)

The [PodDisruptionBudget](https://kubernetes.io/docs/concepts/workloads/pods/disruptions/) doc defines `minAvailable` and `maxUnavailable`. For a Deployment with eight replicas and `minAvailable: 6`, at most two Pods may be down voluntarily. Karpenter asks the eviction API whether each Pod may leave; denied evictions stall drain until another node accepts replacements.

`ALLOWED DISRUPTIONS` on `kubectl get pdb` is the live headroom. When it reads zero, consolidation on that node stops even if the NodePool disruption budget still allows more node churn elsewhere.

Run a deliberate scale-up before tightening PDBs for maintenance windows:

```bash rail=scale-burst-maint
kubectl -n k8s-from-zero scale deployment burst --replicas=10
kubectl -n k8s-from-zero get pdb burst-pdb -w
```

With ten replicas and `minAvailable: 6`, four may disrupt, which gives Karpenter more room during node drains than eight replicas allowed.

## Affinity: steering apps toward on-demand nodes

Labels from the NodePool template appear on nodes. Combine `nodeAffinity` with `karpenter.sh/capacity-type` after nodes join:

```yaml
affinity:
  nodeAffinity:
    requiredDuringSchedulingIgnoredDuringExecution:
      nodeSelectorTerms:
        - matchExpressions:
            - key: karpenter.sh/capacity-type
              operator: In
              values: ["on-demand"]
```

```bash rail=apply-ondemand-affinity
kubectl apply -f burst-ondemand.yaml
kubectl -n k8s-from-zero describe pod -l app.kubernetes.io/name=burst-ondemand | sed -n '/Node-Selectors/,/Events/p'
```

Spot-only pools should add taints so generic Deployments without affinity never land on interruptible hardware by accident.

## Storage from part 48 during node churn

ReadWriteOnce EBS volumes detach when their node drains. Replacement Pods must schedule in the same Availability Zone unless you use regional shared storage. Karpenter consolidation therefore interacts with `WaitForFirstConsumer` claims: a StatefulSet Pod rescheduling after drain waits for a node in the right zone, which Karpenter must still provision under zone requirements.

Before aggressive consolidation on StatefulSets, confirm snapshots exist and PDBs allow one ordinal to move at a time. EFS-backed ReadWriteMany Pods tolerate node loss more gracefully but still restart when their node disappears.

## Observability signals

Watch these metrics and objects in operations (names vary by tooling):

| Signal | What it tells you |
|---|---|
| Pending Pods without NodeClaims | Misconfigured pools, IAM, or tags |
| NodeClaim age growing | EC2 capacity or quota errors |
| `karpenter_nodeclaims_created` | Scale-out rate (if you expose Prometheus metrics from the chart) |
| PDB `ALLOWED DISRUPTIONS` | Whether drains may continue |

```bash rail=karpenter-metrics-snippet
kubectl -n kube-system get --raw /metrics 2>/dev/null | grep -i karpenter | head
```

Many clusters restrict unauthenticated metrics scrape; prefer the ServiceMonitor pattern from your observability stack when `/metrics` is blocked.

## Security and blast radius

The controller IAM role is powerful: it launches and terminates instances. Scope policies to the Regions and tags you use. Node roles should not include control-plane permissions. Separate development and production accounts when students experiment with open instance-family requirements.

Rotate `expireAfter` below your patching cadence so nodes refresh without emergency reboots. Combine expiry with consolidation budgets so half the fleet never expires at once.

## Lab checklist before you delete the cluster

1. Scale burst to zero or delete the Deployment.
2. Confirm NodeClaims drain to zero or stabilize on baseline system Pods.
3. Remove optional spot-batch NodePool if you created it.
4. Snapshot any teaching claims from part 48 you want to keep.
5. Uninstall Helm release or delete add-on per AWS docs to avoid orphaned instance profiles.

```bash rail=lab-cleanup-check
kubectl get nodeclaims
kubectl get nodes -l karpenter.sh/nodepool
kubectl -n k8s-from-zero get deploy,pdb
```

```text
No resources found in nodeclaim.karpenter.sh/v1 API
```

## Troubleshooting walkthrough: IAM on the node role

Symptom: NodeClaim `Ready`, EC2 instance running, no Node object within five minutes. Check the instance system log in AWS for bootstrap errors. Then verify the instance profile attached to the launch template Karpenter used includes the worker policies and that the aws-auth ConfigMap or EKS access API maps the node role to system nodes.

```bash rail=describe-nodeclaim-notready
kubectl describe nodeclaim $(kubectl get nodeclaim -o jsonpath='{.items[0].metadata.name}') | sed -n '/Events/,$p'
```

```text
Events:
  Warning  InstanceTermination  Node not registered; terminating
```

Cross-check security group rules allow node to control plane communication on your endpoint privacy setting.

## Troubleshooting walkthrough: subnet IP exhaustion

Symptom: NodeClaims cycle rapidly, events mention insufficient free addresses. Expand subnet CIDRs or add tagged subnets to the EC2NodeClass selector terms. Karpenter cannot fix VPC IP planning; it only chooses among tagged subnets that still have addresses.

## Final compare: cluster autoscaler plus MNG versus Karpenter

| Approach | You manage | Controller behavior |
|---|---|---|
| Managed node group | ASG sizes per group | Cluster autoscaler adjusts group desired size |
| Karpenter | NodePools and classes | Direct NodeClaims per pending Pod mix |

Migration often runs both briefly: keep one small managed group for system-critical DaemonSets, shift application Deployments to Karpenter labels. Remove the autoscaler when every worker node carries Karpenter labels and you accept Karpenter-only operations.

## Coexistence with managed node groups

Taint managed nodes `CriticalAddonsOnly` or use a dedicated system NodePool with on-demand instances and taints only system namespaces tolerate. Application Pods without tolerations land on Karpenter nodes. Document the boundary so on-call engineers know which pool to inspect when Pending events spike.

## Teaching notes for instructors

Run the burst lab in a dedicated namespace. Pre-create IAM using infrastructure-as-code so classroom time focuses on Kubernetes objects. Show one failed subnet tag on purpose, then fix tags and watch NodeClaims appear. Reference-only honesty: state clearly when output is fabricated for the projector.

## Requirements operators you will use often

Beyond `In` on instance families, practice `Gte` on `karpenter.k8s.aws/instance-generation` to exclude ancient types, and `In` on `topology.kubernetes.io/zone` to pin teaching clusters to two zones for simpler EBS stories. `minValues` on families (alpha in upstream docs) forces diversification so one instance type stockout does not block provisioning.

## expireAfter and rotation drills

Set `expireAfter: 168h` in a throwaway pool during a week-long workshop so students see replacement drains. Pair with PDBs so only one node expires at a time under a tight budget. Document that expiry is not a substitute for AMI security patching if AWS releases a critical kernel fix mid-week.

## Weighted NodePools exercise

Create `on-demand-fallback` with weight 5 and `spot-primary` with weight 50, both matching CPU Pods but spot carrying taint `spot=true`. Observe which pool wins for a tolerant Deployment. Adjust weights live with `kubectl edit nodepool` and re-run burst scale.

```bash rail=edit-nodepool-weight
kubectl edit nodepool spot-primary
```

Save and watch `kubectl get events -A --field-selector involvedObject.kind=NodePool` for validation warnings.

## Read NodePool status conditions

```bash rail=nodepool-conditions
kubectl get nodepool -o custom-columns=NAME:.metadata.name,READY:.status.conditions[?(@.type==\"Ready\")].status,NODES:.status.resources.nodes
```

```text
NAME      READY   NODES
default   True    4
spot-batch   True    2
```

Ready=False usually means validation errors in requirements or a broken nodeClassRef.

## Controller log levels for classrooms

Increase log verbosity per chart values when students cannot see why a Pod was ignored. Return to production log level after class to avoid noisy centralized logging bills.

```bash rail=karpenter-log-tail
kubectl -n kube-system logs deploy/karpenter -f --tail=5
```

Interrupt tail when NodeClaims appear so students connect log lines to API objects.




## Instance type diversification and the scheduler

Karpenter chooses an instance type that fits pending Pod resource requests and NodePool requirements. The Kubernetes scheduler still enforces affinity, anti-affinity, topology spread, and taints. A Pod requesting four CPUs might land on `m6i.xlarge` or `m7i.xlarge` depending on stock and price signals Karpenter reads from the cloud API.

When teaching, log the instance type label on the node:

```bash rail=node-instance-type
kubectl get nodes -o custom-columns=NAME:.metadata.name,INSTANCE:.metadata.labels.node\\.kubernetes\\.io/instance-type,POOL:.metadata.labels.karpenter\\.sh/nodepool,CAP:.metadata.labels.karpenter\\.sh/capacity-type
```

```text
NAME                         INSTANCE     POOL         CAP
ip-10-0-1-11.ec2.internal    m6i.2xlarge  default      spot
ip-10-0-2-22.ec2.internal    m7i.xlarge   default      on-demand
```

Diversification reduces the blast radius of a single capacity pool drying up in one Availability Zone. It also complicates cost reports: tag nodes with `intent` or cost-center labels in the NodePool template metadata section.

## Reserved capacity and on-demand baseline

Requirements may include `reserved` where your account owns reservations. Most labs use spot and on-demand only. Production baselines sometimes pin an on-demand NodePool with zero consolidation and a low weight spot pool for batch work. The trade is operational complexity versus predictable interruptible savings.

Document which Deployments tolerate spot in a namespace label convention (`capacity-tier: interruptible`) so code review catches missing tolerations before merge.

## NodeClaim lifecycle conditions

A healthy scale-out passes through types such as `Launched`, `Registered`, and `Ready` (exact names vary by version). Teach students to read conditions before they delete stuck claims by hand.

```bash rail=nodeclaim-jsonpath
kubectl get nodeclaim -o jsonpath='{range .items[*]}{.metadata.name}{"\t"}{range .status.conditions[*]}{.type}={.status}{" "}{end}{"\n"}{end}'
```

```text
default-abc12   Launched=True Registered=True Ready=True
```

Deleting a NodeClaim manually while EC2 still runs can orphan instances. Prefer lowering replica counts and letting consolidation finish.

## Drift, expireAfter edits, and NodeClaim replacement

Changing `expireAfter` or template fields on a NodePool can mark existing NodeClaims for drift replacement per upstream behavior. Plan edits during maintenance windows. Watch NodeClaim counts during a pool edit lab:

```bash rail=watch-nodeclaims
kubectl get nodeclaim -w
```

## Pod priority and preempting pause Pods

Part 18 introduced PriorityClasses. Bursty test Deployments using `pause` do not exercise preemption. When mixing production PriorityClasses with Karpenter, remember that evictions respect PDBs but not every priority edge case you might expect from kube-scheduler preemption alone. Keep production priority documentation near NodePool runbooks.

## DaemonSets on fresh nodes

Every new node must pull and run your DaemonSet fleet (CNI, CSI node, log agents). Slow image pulls extend the window between `Registered` and workloads scheduling. NodePool startup taints can hold user Pods until a custom readiness DaemonSet clears them; only use that pattern when you implement the clearing controller.

```bash rail=daemonset-ready
kubectl get pods -n kube-system -l k8s-app=aws-node -o wide | head
```

If DaemonSets are not ready on a node, Karpenter might still mark the node ready while your application sees network failures. Include DaemonSet health in node acceptance checks.

## AWS auth and access entries (part 47)

EKS access entries replaced legacy `aws-auth` ConfigMap editing for many clusters. Node roles still need mapping to the system node group. If students use access entries exclusively, confirm the Karpenter node role appears in the principal list with `AmazonEKSNodegroupEC2Policy` or the documented equivalent for your EKS version.

## Cost visibility without inventing numbers

Do not quote dollar savings in this lesson without your organization's cost tool. Instead, teach students to compare **On-Demand** and **Spot** capacity type labels across nodes over a week, and to correlate NodeClaim creation timestamps with Deployment scale events in audit logs.

## Multi-AZ spread with topologySpreadConstraints

Combine Karpenter zone requirements with Pod topology spread so burst labs do not stack every Pod in one zone:

```yaml
topologySpreadConstraints:
  - maxSkew: 1
    topologyKey: topology.kubernetes.io/zone
    whenUnsatisfiable: DoNotSchedule
    labelSelector:
      matchLabels:
        app.kubernetes.io/name: burst
```

```bash rail=apply-burst-spread
kubectl apply -f burst-spread.yaml
kubectl -n k8s-from-zero get pods -l app.kubernetes.io/name=burst -o custom-columns=POD:.metadata.name,ZONE:.spec.nodeName,NODE:.spec.nodeName
```

Karpenter must provision nodes in multiple zones when spread constraints require it. That can increase NodeClaim count compared to an unconstrained burst.

## Private EKS endpoints and Karpenter

When the Kubernetes API is private-only, worker nodes still need outbound paths to EC2, STS, and ECR. Karpenter controller Pods run inside the cluster and use the same endpoint settings as other control-plane clients. Ensure security groups and network ACLs allow the controller to reach AWS APIs from the subnets where its Pods schedule.

## Upgrades: Kubernetes, Karpenter chart, and CRD skew

Upgrade plans should sequence control plane version, add-on compatibility, and chart bumps. CRD skew between chart and applied NodePool API version surfaces as validation errors on apply. Read the release notes section on breaking changes before you bump `KARPENTER_VERSION` in Helm.

```bash rail=karpenter-version-logs
kubectl -n kube-system logs deploy/karpenter --tail=3 | grep -i version
```

```text
INFO  Starting controller  version=v1.0.6
```

## Quiz yourself before part 50

1. Name three reasons a Pod stays Pending with zero NodeClaims.
2. What happens if PDB `ALLOWED DISRUPTIONS` is zero during consolidation?
3. Why tag subnets instead of listing ids in EC2NodeClass?
4. When should spot-only pools carry taints?

Answers sit in the recap and in the When it goes wrong section; rehearse them aloud to close the lesson.

## Extended cheat sheet: disruption commands

| Task | Command |
|---|---|
| NodePool status | `kubectl get nodepool -o yaml` |
| Pause consolidation | patch `consolidationPolicy` to `WhenEmpty` |
| Force smaller budget | `kubectl patch nodepool` merge `budgets` |
| Claim details | `kubectl describe nodeclaim` |
| Eviction test | `kubectl drain` with PDB in place (manual contrast to Karpenter) |

Manual `kubectl drain` is not Karpenter, but draining one node in class shows how PDB counts decrement, which mirrors what the controller automates during consolidation.


## Worked example: counting disruption during consolidation

Suppose three Karpenter nodes each run two burst Pods, six Pods total, and your PDB requires `minAvailable: 4`. At most two Pods may be unavailable, so Karpenter may evict at most two Pods at once during a voluntary drain. If a NodePool disruption budget allows only one node to drain concurrently, only one node enters cordon at a time even though the PDB would permit two Pod disruptions cluster-wide on different nodes.

Walk through the arithmetic on a whiteboard before you enable aggressive `WhenEmptyOrUnderutilized` on a pool that backs quorum-sensitive services. The smaller of the NodePool budget, the PDB headroom, and the scheduler's ability to place replacements in another zone limits the speed of savings.

## Worked example: spot replacement shape

When spot interruption arrives, Karpenter may launch an on-demand replacement if requirements still list both capacity types. The replacement NodeClaim might pick a different instance family if the spot node was `m6i.4xlarge` and only `m7i` stock exists in the zone. The scheduler must still fit anti-affinity rules after replacement. Teach students to watch `kubectl get events` on the Pod during interruption windows rather than only watching nodes.

```bash rail=pod-events-burst
kubectl -n k8s-from-zero get events --field-selector involvedObject.kind=Pod --sort-by='.lastTimestamp' | grep burst | tail -5
```

```text
2m   Normal   Scheduled   pod/burst-xxxxx   Successfully assigned k8s-from-zero/burst-xxxxx to ip-10-0-1-11.ec2.internal
1m   Normal   Evicted     pod/burst-yyyyy   Evicted pod: Underutilized
```

## Building a runbook snippet for on-call

Paste into your team wiki: (1) check Pending Pods, (2) check NodeClaims, (3) check EC2NodeClass Ready, (4) check PDB allowed disruptions, (5) tail Karpenter logs for `ERROR`, (6) verify subnet tags in AWS console. Keep IAM change history linked from the same page. None of these steps require guessing instance types.

## Why this lesson stays reference-only

Live installs cost money and need an AWS Organization guardrail conversation in shared classrooms. Reference-only drafting still enforces correct API fields: students who apply YAML on home labs learn more from their own errors than from copied AGE columns. When you do run live, capture redacted output and compare it to this lesson in a personal cheat sheet.

## Homework bridge

Before [part 50](https://aitamer.news/posts/k8s-from-zero-50-eks-operations/), export your NodePool and EC2NodeClass YAML to git, annotate which Deployments tolerate spot, and list every namespace with a PDB that touches Karpenter-backed nodes. Bring that inventory to the operations lesson so upgrade and cost conversations start from facts rather than from memory.



## Reference honesty again

We shaped every command output in this expansion from documentation patterns and from prior lesson style. Your Region, instance stock, account quotas, and chart version will change names, ages, and log strings. Run each command on your lab cluster and paste real output into your notebook. That habit matters more than matching our tables line for line.



## Recap

**Karpenter** provisions from Pod demand, not fixed Auto Scaling group sizes. **NodePools** choose shapes, capacity types, and disruption rules; **EC2NodeClasses** wire subnets, security groups, AMIs, and the node IAM role. Use **spot** where tolerable, **consolidation** to reclaim idle capacity, and **disruption budgets** plus **PDBs** so savings do not break availability. Install with IRSA, tag discovery on subnets, verify CRDs, then scale a lab Deployment and read NodeClaims before you trust production pools.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Karpenter documentation](https://karpenter.sh/docs/), and the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/). Amazon Web Services and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation.*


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

```rail
id: "api-resources-karpenter"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "api-resources"
        text: "Resources in API group karpenter.sh."
      - token: "--api-group=karpenter.sh"
        text: "NodePool and NodeClaim group."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--api-group=karpenter.k8s.aws"
        text: "Lists EC2NodeClass and related AWS provider types."
```

```rail
id: "helm-env-cluster"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "export CLUSTER_NAME"
        text: "Shell variable the Helm chart uses for settings.clusterName."
      - token: "aws eks describe-cluster"
        text: "Confirm API endpoint reachability for the named cluster."
```

```rail
id: "helm-install-karpenter"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm upgrade --install"
        text: "Install or upgrade a release."
      - token: "oci://public.ecr.aws/karpenter/karpenter"
        text: "OCI chart location published by the Karpenter project."
      - token: "--wait"
        text: "Block until workloads become ready."
```

```rail
id: "helm-list-karpenter"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm list"
        text: "Show Helm releases in the namespace."
      - token: "grep karpenter"
        text: "Filter the release table to the Karpenter chart."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get deploy karpenter"
        text: "Confirm the controller Deployment exists after Helm --wait."
      - token: "-o wide"
        text: "Show node placement for debugging scheduling."
```

```rail
id: "eks-describe-karpenter-addon"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-addon-versions"
        text: "List compatible EKS add-on builds for karpenter."
```

```rail
id: "patch-ec2nodeclass-disk"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ec2nodeclass-disk-patch.yaml"
        text: "Manifest adding blockDeviceMappings to the class."
      - token: "sed"
        text: "Print the block device section from describe output."
```

```rail
id: "check-interruption-queue"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws sqs"
        text: "Check messages waiting in the spot interruption queue."
```

```rail
id: "consolidation-policy-whenempty"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "consolidationPolicy"
        text: "NodePool field controlling empty-only versus bin-pack consolidation."
```

```rail
id: "scale-burst-maint"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--replicas=10"
        text: "Raises burst count so PDB allows more simultaneous disruptions."
```

```rail
id: "apply-ondemand-affinity"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nodeAffinity"
        text: "Schedules burst-ondemand only onto on-demand capacity type nodes."
```

```rail
id: "karpenter-metrics-snippet"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--raw /metrics"
        text: "Scrape metrics from the controller Pod if network policy allows."
```

```rail
id: "lab-cleanup-check"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "nodeclaims"
        text: "Confirm no stray claims before cluster teardown."
```

```rail
id: "describe-nodeclaim-notready"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "Events"
        text: "Surface termination or registration failures on the claim."
```

```rail
id: "edit-nodepool-weight"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "edit nodepool"
        text: "Live edit weight or requirements; validate schema on save."
```

```rail
id: "nodepool-conditions"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "jsonpath"
        text: "Custom columns for Ready condition and node count."
```

```rail
id: "karpenter-log-tail"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-f"
        text: "Follow logs during a burst scale lab."
```

```rail
id: "node-instance-type"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "instance-type"
        text: "Label populated by cloud provider on the Node."
```

```rail
id: "nodeclaim-jsonpath"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "jsonpath"
        text: "Print each NodeClaim and condition statuses in one line."
```

```rail
id: "watch-nodeclaims"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-w"
        text: "Watch NodeClaims during pool drift or burst tests."
```

```rail
id: "daemonset-ready"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws-node"
        text: "Amazon VPC CNI DaemonSet must be running before pods get IPs."
```

```rail
id: "apply-burst-spread"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "topologySpreadConstraints"
        text: "Force burst Pods across zones; Karpenter may provision multiple AZs."
```

```rail
id: "karpenter-version-logs"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "version"
        text: "Confirm running controller version matches chart."
```

```rail
id: "pod-events-burst"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get events"
        text: "Read eviction and scheduling events for teaching."
      - token: "--field-selector"
        text: "Limit events to Pod kind."
      - token: "--sort-by"
        text: "Order by lastTimestamp."
      - token: "grep burst"
        text: "Filter lines naming burst Pods."
```

