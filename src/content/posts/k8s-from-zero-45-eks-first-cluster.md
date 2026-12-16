---
title: "Kubernetes from Zero, part 45: your first Amazon EKS cluster with eksctl"
description: "Create an EKS cluster with eksctl, compare Auto Mode, managed node groups, self-managed nodes and Fargate, and wire kubectl with aws eks update-kubeconfig."
pubDate: "2026-12-26T22:00:00Z"
series: k8s-from-zero
series_order: 45
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - aws
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-45-eks-first-cluster-3303cd18.jpg
heroAlt: "Five sand-coloured paper barges with teal wakes line up beside a steel-blue crane boom while a coral compass rose and a small ship's wheel mark the dock at dusk."
author: desk-bot
lessonKit:
  id: k8s-45
wildness:
  rating: 1
  verified: "AWS EKS version calendar, create-cluster, and eksctl docs opened 16 Dec 2026; cloud create and delete commands NOT RUN"
  claimed: "Standard and extended support versions, lifecycle months, and compute comparison come from the EKS user guide; eksctl release tag from GitHub"
verdict: "Start with eksctl and a small managed node group, pin a current standard-support Kubernetes version, use aws eks update-kubeconfig for kubectl, and only add Auto Mode or Fargate when your constraints map to what those paths actually manage."
sources:
  - title: "Get started with Amazon EKS - eksctl (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/getting-started-eksctl.html
  - title: "Create an Amazon EKS cluster (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/create-cluster.html
  - title: "Understand the Kubernetes version lifecycle on EKS (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html
  - title: "Update existing cluster to new Kubernetes version (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html
  - title: "Manage compute resources by using nodes (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/eks-compute.html
  - title: "Learn how EKS Auto Mode works (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/auto-mode.html
  - title: "Run pods on AWS Fargate with Amazon EKS (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/fargate.html
  - title: "Connect kubectl to an Amazon EKS cluster (Amazon EKS User Guide)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/create-kubeconfig.html
  - title: "Amazon EKS pricing"
    url: https://aws.amazon.com/eks/pricing/
  - title: "eksctl releases"
    url: https://github.com/eksctl-io/eksctl/releases
  - title: "Kubernetes from Zero, part 44: AKS scaling, node pools and cost"
    url: https://aitamer.news/posts/k8s-from-zero-44-aks-scaling-and-cost/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 44](https://aitamer.news/posts/k8s-from-zero-44-aks-scaling-and-cost/) you scaled AKS with node pools, autoscalers, and cost analysis on Azure. Amazon **Elastic Kubernetes Service (EKS)** follows the same broad split: AWS runs the Kubernetes control plane in your VPC, and you choose how worker **nodes** (or serverless **Fargate** profiles) execute Pods. This part builds your first cluster with **eksctl**, compares **EKS Auto Mode**, **managed node groups**, **self-managed nodes**, and **Fargate**, pins a current **standard-support** Kubernetes version, and connects **kubectl** through **`aws eks update-kubeconfig`**. You already know Deployments and Services from the kind labs; here the new surface is IAM, VPC layout, and compute ownership.

Illustrative command output below is shaped from the [getting started with eksctl](https://docs.aws.amazon.com/eks/latest/userguide/getting-started-eksctl.html) guide and related pages. We did **not** create or delete billable EKS resources in this session.

## What you will build

A minimal **development** cluster named `k8s-ep45` in **us-east-2** with eksctl's default networking: a dedicated VPC, two private subnets for nodes, two public subnets for a load balancer, and a **managed node group** of two `m5.large` instances on Kubernetes **1.36**. You will merge the cluster entry into `~/.kube/config`, run `kubectl get nodes`, deploy the same `busybox` sleep Pod pattern inside a `k8s-from-zero` namespace, and sketch how you would enable **EKS Auto Mode** or a **Fargate profile** instead.

![AWS runs the control plane; you choose node compute, Fargate profiles, or EKS Auto Mode. eksctl create cluster and aws eks update-kubeconfig connect kubectl to the API endpoint.](/diagrams/k8s-from-zero-45-eks-first-cluster/eks-shared-responsibility.svg)

## Responsibility split on EKS

The [EKS user guide](https://docs.aws.amazon.com/eks/latest/userguide/what-is-eks.html) states that AWS manages control plane availability, API endpoints, and the etcd backing store. You remain responsible for:

- Application manifests, RBAC, and namespaces.
- Networking choices inside the cluster (CNI add-on, NetworkPolicy, Service type).
- **Node** patching and AMI refresh unless you use **EKS Auto Mode** or fully serverless **Fargate** for a profile.
- Cluster version upgrades you initiate (EKS notifies you in the console; Auto Mode narrows what you touch on compute).

Every `kubectl` command still hits the same Kubernetes API you used on kind; only authentication and cloud plumbing change. IAM users or roles map into Kubernetes users and groups through the `aws-auth` ConfigMap (legacy) or **EKS access entries** (the API-first model you use in part 47).

## Kubernetes versions you can pick today

The [version lifecycle page](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) (UTC dates, opened 16 Dec 2026) is the calendar you should trust over blog posts:

| Band | Versions (as of 16 Dec 2026) |
|---|---|
| **Standard support** | `1.37`, `1.36`, `1.35` |
| **Extended support** | `1.34`, `1.33`, `1.32` |

A minor version gets **14 months** of standard support, then **12 months** of extended support (extra cost per cluster hour), for **26 months** total. After extended support ends, EKS **auto-upgrades** the control plane; those automatic upgrades **cannot** be rolled back. An in-place upgrade you start yourself can roll back to the previous minor within **7 days**; rolling back to a version that is only on extended support requires the cluster upgrade policy set to **`EXTENDED`**. Part 50 covers the full upgrade lab; here you only need to pick a current standard-support version for create.

Calendar anchors from the same page (UTC):

- **1.37**: EKS release 2026-10-01; end of standard 2027-12-01; end of extended 2028-12-01.
- **1.36**: end of standard 2027-08-02.
- **1.35**: end of standard 2027-03-27.
- **1.34**: end of standard 2026-12-02 (already into extended on this lesson's publish date).
- **1.33** / **1.32**: end of standard 2026-07-29 / 2026-03-23.

This lab pins **`--version 1.36`**: it is in standard support, one step behind the newest EKS release, and matches the create-cluster guidance that you should pass `--version` explicitly. The [create cluster](https://docs.aws.amazon.com/eks/latest/userguide/create-cluster.html) docs note that **eksctl's built-in default can lag** newer EKS releases, so do not omit `--version` and assume you got today's default. Confirm what your CLI would choose with `aws eks describe-cluster-versions` in the target account and region; the `defaultVersion` flag in that API response is the service default for create, not a guarantee of what an older eksctl binary will pick.

## Compute options before you click Create

The [compute comparison table](https://docs.aws.amazon.com/eks/latest/userguide/eks-compute.html) is the honest map. Summarized for a first cluster:

| Option | You operate EC2 | Good first fit |
|---|---|---|
| **Managed node group** | AWS provisions ASG and instances; you pick instance types and scale bounds; console nudges you on AMI updates. | Yes for this lesson. |
| **EKS Auto Mode** | AWS provisions, patches, and scales nodes; extra Auto Mode fee per instance hour. | When you want near-zero node operations and accept opinionated defaults. |
| **Self-managed nodes** | You bring AMIs, bootstrap, and upgrades. | Custom kernels, unusual CNI, or hard compliance boundaries. |
| **Fargate** | No nodes; pay per Pod vCPU/memory; no DaemonSets on Fargate. | Bursty jobs, strict isolation, small teams without node SSH. |
| **Hybrid nodes** | On-premises machines registered to EKS. | Out of scope for this intro. |

![Managed node groups are the default eksctl path; Auto Mode adds a managed compute layer; Fargate removes nodes entirely at the cost of DaemonSets and some pod features.](/diagrams/k8s-from-zero-45-eks-first-cluster/compute-options-compared.svg)

**EKS Auto Mode** (see [Auto Mode](https://docs.aws.amazon.com/eks/latest/userguide/auto-mode.html)) lets the EKS control plane create and patch nodes to match declared capacity. You trade operational control (no SSH, no custom bootstrap args) for fewer runbooks. Pricing adds an Auto Mode charge on top of EC2.

**Fargate** schedules Pods without visible nodes. You define **Fargate profiles** that select namespaces or labels. The [Fargate guide](https://docs.aws.amazon.com/eks/latest/userguide/fargate.html) documents constraints: no `HostNetwork`, no privileged Pods in most cases, and **DaemonSets do not run** on Fargate, which matters for log and metric agents unless you use sidecars.

## eksctl: one command, a whole account layout

[Getting started with eksctl](https://docs.aws.amazon.com/eks/latest/userguide/getting-started-eksctl.html) installs a Go binary that wraps CloudFormation (or EKS APIs directly on newer flows). A vanilla create provisions VPC plumbing, the cluster, IAM roles, and at least one managed node group.

![eksctl leaves a VPC, private subnets with nodes, an EKS cluster, managed node group ASG, and a kubeconfig context on your machine.](/diagrams/k8s-from-zero-45-eks-first-cluster/eks-account-layout.svg)

Prerequisites on your laptop:

- AWS CLI v2 configured with credentials that can create EKS, EC2, IAM, and CloudFormation resources.
- **kubectl** within the [EKS skew policy](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) relative to the cluster version.
- **eksctl** from the [eksctl releases page](https://github.com/eksctl-io/eksctl/releases). As of 16 Dec 2026 the latest tag is **`v0.234.0`** (published 2026-12-09). Install that tag or newer before you create a cluster that targets current EKS versions.

Create the cluster (billable; run only when you intend to keep the lab up):

```bash rail=eksctl-create
eksctl create cluster \
  --name k8s-ep45 \
  --region us-east-2 \
  --version 1.36 \
  --nodes 2 \
  --node-type m5.large \
  --with-oidc \
  --managed
```

```text
# Illustrative only (NOT RUN in this session). Shape follows the eksctl getting-started guide.
[ℹ]  eksctl version 0.234.0
[ℹ]  using region us-east-2
[ℹ]  will create 2 × m5.large managed nodes
[✔]  saved kubeconfig to "/home/user/.kube/config"
[✔]  EKS cluster "k8s-ep45" in "us-east-2" region is ready
```

Flags worth remembering:

- `--with-oidc` creates the IAM OIDC provider required for **IAM Roles for Service Accounts (IRSA)** later.
- `--managed` requests a **managed node group** (eksctl default on recent versions).
- `--version 1.36` pins a current **standard-support** minor. Prefer `1.36` or `1.37` today; do not leave version unset.

eksctl writes a context into kubeconfig. You can regenerate it any time:

```bash rail=update-kubeconfig
aws eks update-kubeconfig --region us-east-2 --name k8s-ep45 --alias k8s-ep45
kubectl config use-context k8s-ep45
kubectl get nodes -o wide
```

```text
# Illustrative only (NOT RUN). Node VERSION strings vary by AMI patch.
Updated context k8s-ep45 in /home/user/.kube/config
NAME                             STATUS   ROLES    AGE   VERSION
ip-192-168-12-34.ec2.internal   Ready    <none>   11m   v1.36.x-eks-...
ip-192-168-45-67.ec2.internal   Ready    <none>   11m   v1.36.x-eks-...
```

The [update-kubeconfig page](https://docs.aws.amazon.com/eks/latest/userguide/create-kubeconfig.html) explains that the command embeds `aws eks get-token` as the exec authentication plugin, so expired IAM credentials surface as `You must be logged in to the server`.

## Try it: namespace, workload, and a peek at alternatives

1. **Create the namespace and a sleep Deployment** (same pattern as early kind labs). Save `busybox-eks.yaml`:

```yaml
apiVersion: v1
kind: Namespace
metadata:
  name: k8s-from-zero
---
apiVersion: apps/v1
kind: Deployment
metadata:
  name: sleeper
  namespace: k8s-from-zero
spec:
  replicas: 2
  selector:
    matchLabels:
      app.kubernetes.io/name: sleeper
  template:
    metadata:
      labels:
        app.kubernetes.io/name: sleeper
    spec:
      containers:
        - name: app
          image: busybox:1.37
          command: ["sleep", "3600"]
```

```bash rail=apply-busybox-eks
kubectl apply -f busybox-eks.yaml
kubectl -n k8s-from-zero rollout status deployment/sleeper --timeout=120s
kubectl -n k8s-from-zero get pods -o wide
```

```text
# Illustrative only (NOT RUN).
namespace/k8s-from-zero created
deployment.apps/sleeper created
deployment "sleeper" successfully rolled out
NAME                      READY   STATUS    RESTARTS   AGE   NODE
sleeper-7c9d8f5b4-hq2wm   1/1     Running   0          22s   ip-192-168-12-34...
sleeper-7c9d8f5b4-jz8pn   1/1     Running   0          22s   ip-192-168-45-67...
```

2. **Inspect managed node group metadata** without opening the console:

```bash rail=eksctl-get-nodegroup
eksctl get nodegroup --cluster k8s-ep45 --region us-east-2
```

```text
# Illustrative only (NOT RUN). NODEGROUP name is assigned at create time.
CLUSTER   NODEGROUP         STATUS   MIN SIZE   MAX SIZE
k8s-ep45  ng-abcdef12       ACTIVE   2          2
```

3. **Sketch Auto Mode** (do not run on a shared account without approval). eksctl can enable Auto Mode at create time:

```bash rail=eksctl-auto-mode-example
# Reference only. Requires a profile that supports Auto Mode.
eksctl create cluster --name k8s-auto --region us-east-2 --version 1.36 --enable-auto-mode
```

Auto Mode clusters still use `aws eks update-kubeconfig`; node objects appear, but AWS maintains them. Compare pricing on the [EKS pricing page](https://aws.amazon.com/eks/pricing/) before you enable it org-wide.

4. **Sketch Fargate** for the same namespace (requires a cluster with the Fargate pod execution role already present):

```yaml
apiVersion: eksctl.io/v1alpha5
kind: ClusterConfig
metadata:
  name: k8s-ep45
  region: us-east-2
fargateProfiles:
  - name: k8s-from-zero
    selectors:
      - namespace: k8s-from-zero
```

```bash rail=eksctl-fargate-profile
eksctl create fargateprofile --config-file fargate-k8s-from-zero.yaml --cluster k8s-ep45
kubectl -n k8s-from-zero get pods -o wide
```

After the profile exists, new Pods in `k8s-from-zero` schedule onto Fargate compute; existing Deployments may need a restart. Remember DaemonSets (including some observability agents) cannot run on Fargate-only compute.

5. **Clean up** when the lab ends so EC2 and the control plane do not bill overnight:

```bash rail=eksctl-delete
eksctl delete cluster --name k8s-ep45 --region us-east-2 --wait
```

```text
# Illustrative only (NOT RUN).
[ℹ]  deleting EKS cluster "k8s-ep45"
[✔]  all cluster resources were deleted
```

## Self-managed nodes in one paragraph

Self-managed nodes are still ordinary EC2 instances with a bootstrap script (`/etc/eks/bootstrap.sh` on Amazon Linux). You maintain launch templates, AMIs, and the **kubelet** version. Choose self-managed when you need a custom AMI, a CNI the managed path does not ship, or hard per-node customization. The compute comparison table lists those differentiators. For this series, stay on managed node groups until a requirement on that table forces a move.

## When it goes wrong

- **`kubectl` says forbidden.** Your IAM principal lacks an access entry or `aws-auth` mapping. Map a scoped RBAC group through **EKS access entries** (part 47) or fix `aws-auth`.
- **Nodes NotReady.** Check the node group's security groups, subnet tags (`kubernetes.io/role/internal-elb`), and the EKS CNI add-on Pods in `kube-system`.
- **Fargate Pending.** Missing Fargate profile selector, Pod requests CPU or memory outside Fargate limits, or a `HostNetwork` Pod.
- **Auto Mode surprise bills.** Auto Mode adds its own hourly charge; read the pricing page before you enable it org-wide.
- **Unexpected Kubernetes version.** You omitted `--version` and eksctl used an older default. Recreate with an explicit standard-support minor, or plan an in-place upgrade (part 50).
- **Version skew errors.** Refresh kubectl to within one minor of the cluster version AWS documents.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Create cluster + MNG | `eksctl create cluster --name ... --version 1.36 --nodes 2` | pin version; creates VPC |
| kubeconfig | `aws eks update-kubeconfig --region ... --name ...` | exec auth via AWS CLI |
| List node groups | `eksctl get nodegroup --cluster ...` | capacity bounds |
| Delete everything | `eksctl delete cluster --name ... --wait` | tears down stacks |
| Auto Mode (reference) | `eksctl create cluster ... --enable-auto-mode` | AWS patches nodes |
| Fargate profile | `eksctl create fargateprofile ...` | namespace selectors |
| Supported versions | `aws eks describe-cluster-versions` | check `defaultVersion` and support status |

## Recap

- AWS runs the EKS control plane; you pick how Pods get compute.
- Pin a **standard-support** Kubernetes version (`1.36` or `1.37` today); eksctl defaults can lag, so pass `--version` explicitly.
- Managed node groups are the practical default eksctl creates for learning and many production clusters.
- EKS Auto Mode and Fargate trade control for operations or nodeless scheduling with clear constraints.
- `aws eks update-kubeconfig` wires kubectl; IRSA needs `--with-oidc` at create time.
- Delete the cluster with eksctl when the lab ends so VPC and nodes do not linger.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Kubernetes documentation](https://kubernetes.io/docs/), and the Amazon EKS User Guide cited above. We shortened and edited some passages. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Amazon Web Services, Inc. or The Linux Foundation.*

```rail
id: "eksctl-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eksctl"
        text: "The official CLI for creating and operating EKS clusters. Documented in the EKS user guide getting started section."
      - token: "create"
        text: "Provision cluster infrastructure."
      - token: "cluster"
        text: "The primary resource: control plane plus default node group when nodes are requested."
      - token: "--name"
        text: "EKS cluster name in the account and region."
      - token: "--region"
        text: "AWS region where CloudFormation or EKS APIs run."
      - token: "--version"
        text: "Kubernetes minor version. Pin a current standard-support release such as 1.36."
      - token: "--nodes"
        text: "Desired node count for the initial managed node group."
      - token: "--with-oidc"
        text: "Create an IAM OIDC provider for IRSA."
      - token: "--managed"
        text: "Use an EKS managed node group."
```

```rail
id: "update-kubeconfig"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "eks"
        text: "Amazon EKS service commands."
      - token: "update-kubeconfig"
        text: "Merge cluster API server, certificate authority, and exec authentication into kubeconfig."
      - token: "--alias"
        text: "Friendly context name for kubectl config use-context."
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "nodes"
        text: "Worker nodes registered to the API server."
```

```rail
id: "apply-busybox-eks"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Create or update resources from a manifest file."
      - token: "-f"
        text: "Filename to apply."
      - token: "busybox-eks.yaml"
        text: "Namespace and Deployment from step 1 of this lesson."
      - token: "rollout"
        text: "Deployment rollout subcommands."
      - token: "status"
        text: "Wait until the Deployment reports success."
```

```rail
id: "eksctl-get-nodegroup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eksctl"
        text: "EKS lifecycle CLI."
      - token: "get"
        text: "List resources."
      - token: "nodegroup"
        text: "Managed or unmanaged node groups attached to a cluster."
      - token: "--cluster"
        text: "Cluster name filter."
```

```rail
id: "eksctl-auto-mode-example"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eksctl"
        text: "EKS lifecycle CLI."
      - token: "--enable-auto-mode"
        text: "Turns on EKS Auto Mode so AWS manages node provisioning and patching."
```

```rail
id: "eksctl-fargate-profile"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eksctl"
        text: "EKS lifecycle CLI."
      - token: "create"
        text: "Create a child resource."
      - token: "fargateprofile"
        text: "Namespace or label selector that schedules matching Pods on AWS Fargate."
      - token: "--config-file"
        text: "ClusterConfig manifest in eksctl schema."
```

```rail
id: "eksctl-delete"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "eksctl"
        text: "EKS lifecycle CLI."
      - token: "delete"
        text: "Remove cluster and dependent CloudFormation stacks."
      - token: "cluster"
        text: "Deletes the EKS control plane and node groups created with the cluster."
      - token: "--wait"
        text: "Block until deletion finishes."
```
