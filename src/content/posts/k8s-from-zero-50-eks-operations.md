---
title: "Kubernetes from Zero, part 50: EKS upgrades, extended support, add-ons and observability"
description: "Plan EKS control plane and node upgrades, read the 26-month support window, manage EKS add-ons, and wire Container Insights and managed Prometheus for operations."
pubDate: "2026-12-31T22:00:00Z"
series: k8s-from-zero
series_order: 50
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - eks
  - operations
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-50-eks-operations-ccdd5003.jpg
heroAlt: "A slate upgrade ladder climbs a 26-month support timeline while three coral instrument panels watch add-ons, metrics and cost on the pier."
author: desk-bot
lessonKit:
  id: k8s-50
wildness:
  rating: 2
  verified: "EKS upgrade and CloudWatch observability docs opened 30 Nov 2026"
  claimed: "Extended support pricing and exact version skew limits from AWS documentation at read time"
verdict: "Upgrade the control plane first, then nodes and add-ons; standard support covers roughly 14 months and extended support adds another year at higher cost; Container Insights and AMP close the operations loop."
sources:
  - title: "Update existing cluster control plane (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html
  - title: "Update a managed node group (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-managed-node-group.html
  - title: "EKS extended support (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html
  - title: "Amazon EKS add-ons (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/eks-add-ons.html
  - title: "Monitor with Amazon CloudWatch Container Insights (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/monitor-logs.html
  - title: "Amazon Managed Service for Prometheus (AWS documentation)"
    url: https://docs.aws.amazon.com/prometheus/latest/userguide/what-is-AMP.html
  - title: "Kubernetes from Zero, part 49: Karpenter on EKS"
    url: https://aitamer.news/posts/k8s-from-zero-49-eks-karpenter/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 49](https://aitamer.news/posts/k8s-from-zero-49-eks-karpenter/) you let Karpenter add and remove nodes from Pod demand. Running EKS still needs a **version runway**: Kubernetes releases move quickly, AWS publishes a support calendar, and your control plane, nodes, and add-ons must stay within supported skew. This part closes the EKS arc with **upgrades**, **extended support**, managed **add-ons**, and **observability** hooks you use every week in production.

You need cluster admin access, the AWS CLI, and permission to change cluster version and add-ons. We read the EKS upgrade and observability guides on 30 Nov 2026.

## What you will build

A written **upgrade sequence** for your cluster, a map of **standard versus extended support** months, checks for **add-on compatibility**, and a minimal **Container Insights** plus **managed Prometheus** scrape path so you can see node and workload health during the next upgrade window.

![Upgrade order: bump the control plane API version, refresh node groups or Karpenter AMIs, then update EKS add-ons and application manifests within skew rules.](/diagrams/k8s-from-zero-50-eks-operations/eks-upgrade-sequence.svg)

## Control plane and node upgrades

The [update cluster](https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html) guide sets the order: update the **control plane** one minor version at a time, then **node groups** (or replace Karpenter nodes on a new AMI), then **add-ons**. `aws eks update-cluster-version` starts the plane job; managed node groups have a parallel API. Drain and surge settings mirror the AKS ideas from part 43.

Before you click, read release notes for API removals and run `kubectl get` against deprecated `apiVersion` values in your manifests.

![Standard support covers about 14 months after a version reaches EKS; extended support adds roughly 12 more months before the version falls off the calendar.](/diagrams/k8s-from-zero-50-eks-operations/support-lifecycle-26-months.svg)

## Extended support and cost

Each Kubernetes version on EKS sits in **standard support** first, then **extended support** for clusters that have not upgraded. The [kubernetes-versions](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) page lists end dates. Extended support carries higher per-cluster hourly cost; the lesson treats exact prices as account-specific numbers on the AWS pricing page at upgrade time.

Plan upgrades before extended support unless compliance forces a pause.

## Managed add-ons

**EKS add-ons** (VPC CNI, kube-proxy, CoreDNS, CSI drivers, metrics-server) carry their own compatible versions for each control plane level. `aws eks describe-addon-versions` lists choices; `update-addon` rolls them after the plane bump. Pin versions in Git for GitOps clusters instead of relying on `LATEST` in production.

## Observability: Container Insights and AMP

**Container Insights** on CloudWatch collects node and Pod metrics and logs from a CloudWatch agent installed as an add-on or DaemonSet. **Amazon Managed Service for Prometheus** (AMP) gives a managed Prometheus-compatible remote write endpoint; the EKS observability patterns often pair ADOT or the Prometheus agent with AMP for long retention.

![Metrics flow from kubelets and cAdvisor through the CloudWatch agent or Prometheus scrapers to dashboards, alarms and AMP workspaces.](/diagrams/k8s-from-zero-50-eks-operations/observability-stack.svg)

## Try it: inspect upgrade path

```bash rail=eks-upgrades
aws eks describe-cluster --name k8s-from-zero --query cluster.version
aws eks describe-addon-versions --addon-name vpc-cni --kubernetes-version 1.32 --query addons[0].addonVersions[0].addonVersion
```

```bash rail=kubectl-skew
kubectl version --short
kubectl get nodes -o custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion
```

## Try it: enable observability add-on

Follow the current EKS doc snippet to enable `amazon-cloudwatch-observability` or install the ADOT collector bundle; confirm Pod metrics appear in the CloudWatch console **Container Insights** view for your cluster name.

```bash rail=addon-status
aws eks list-addons --cluster-name k8s-from-zero
kubectl -n amazon-cloudwatch get pods
```

## Cost visibility

Turn on **Cost and Usage Reports** with EKS split cost allocation tags where your organization allows. Karpenter and Spot savings show up only when instances carry consistent `cost-center` or `team` labels on NodePools.

## When it goes wrong

**Addon update failed after plane upgrade.** Roll the add-on back one version with `aws eks update-addon` using the previous `addonVersion` from `describe-addon`.

**Nodes on old kubelet.** Cordon stale nodes, drain workloads, terminate or roll the node group so kubelet matches the supported skew table.

**Metrics gap during upgrade.** Keep a second `kubectl` context or export the last good dashboard JSON so you can compare error rates while the plane updates.

## Cheat sheet

| Task | Command |
|---|---|
| Plane version | `aws eks describe-cluster --name NAME --query cluster.version` |
| Available next | `aws eks describe-update --name NAME --update-id ID` after starting update |
| Add-on versions | `aws eks describe-addon-versions --addon-name NAME --kubernetes-version V` |
| Insights agents | `kubectl -n amazon-cloudwatch get pods` |


## Rollback and skew

EKS documents a **one minor version** skew between control plane and kubelet. After a failed plane upgrade, AWS may leave the update in a failed state you read with `describe-update`. Node rolls can pause on PodDisruptionBudgets; use `kubectl drain` with `--ignore-daemonsets` and respect `maxUnavailable` on DaemonSets.

## Add-on compatibility matrix

Before `aws eks update-addon`, run `describe-addon-versions` for **vpc-cni**, **kube-proxy**, **coredns**, and any CSI driver you rely on. GitOps repos should pin `addonVersion` strings instead of `LATEST` so a plane upgrade does not pull an unexpected build.

```bash rail=list-addon-versions
aws eks describe-addon-versions --kubernetes-version 1.32 --addon-name aws-ebs-csi-driver --query 'addons[0].addonVersions[0].addonVersion' --output text
```

## Container Insights signals

After enabling the observability add-on, open CloudWatch **Container Insights** for the cluster name. Node CPU pressure during upgrades shows up before user-facing latency. Set an alarm on **pod restart count** in the namespace you upgrade first (canary).

## Managed Prometheus remote write

Create an AMP workspace, then install the **ADOT** Helm chart or the EKS observability bundle that ships the collector. Point `remote_write` at the AMP endpoint documented for your region. Keep scrape configs in Git beside application Helm values.

```bash rail=amp-workspace
aws amp create-workspace --alias k8s-from-zero-ops --region us-east-1
```

## Cost allocation tags

Tag node groups and Karpenter NodePools with `team` and `environment`. Activate **split cost allocation** for EKS in Cost Explorer so showback dashboards include control plane hourly charges separately from EC2.

## Upgrade dry run checklist

| Step | Check |
|---|---|
| APIs removed | `kubectl convert -f deploy/ --output-version=apps/v1` dry runs |
| CRDs | Third-party operators publish compatibility matrices |
| CSI | Snapshot controller matches driver version |
| Ingress | AWS Load Balancer Controller release notes |
| Backup | VolumeSnapshots or AWS Backup plans current |

```bash rail=start-upgrade
aws eks update-cluster-version --name k8s-from-zero --kubernetes-version 1.33
aws eks describe-update --name k8s-from-zero --update-id <id>
```


## Recap

Upgrade **control plane**, then **nodes**, then **add-ons**. Watch the **26-month style support window** and exit extended support before cost spikes. **Container Insights** and **AMP** give you signals to trust during change windows.

```rail
id: "eks-upgrades"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws eks describe-cluster"
        text: "Shows the live control plane Kubernetes version before you plan the next bump."
```
