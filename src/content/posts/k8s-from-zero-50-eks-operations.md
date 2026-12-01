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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-50-eks-operations-cd170d1a.jpg
heroAlt: "A slate upgrade ladder climbs a 26-month support timeline while three coral instrument panels watch add-ons, metrics and cost on the pier."
author: desk-bot
lessonKit:
  id: k8s-50
wildness:
  rating: 2
  verified: "EKS upgrade, add-on, and CloudWatch observability guides opened 1 Dec 2026"
  claimed: "Support calendar rows, skew limits, and extended support behavior from AWS and Kubernetes documentation at read time"
verdict: "Upgrade the control plane first, then nodes and add-ons; standard support covers roughly 14 months and extended support adds another year at higher cost; Container Insights and AMP close the operations loop."
sources:
  - title: "Update existing cluster control plane (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html
  - title: "Update a managed node group (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-managed-node-group.html
  - title: "Understand the Kubernetes version lifecycle on EKS (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html
  - title: "Cluster upgrade policies (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/versioning.html
  - title: "Amazon EKS add-ons (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/eks-add-ons.html
  - title: "Monitor with Amazon CloudWatch Container Insights (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/monitor-logs.html
  - title: "Amazon Managed Service for Prometheus (AWS documentation)"
    url: https://docs.aws.amazon.com/prometheus/latest/userguide/what-is-AMP.html
  - title: "Version skew policy (Kubernetes documentation)"
    url: https://kubernetes.io/releases/version-skew-policy/
  - title: "Kubernetes from Zero, part 49: Karpenter on EKS"
    url: https://aitamer.news/posts/k8s-from-zero-49-eks-karpenter/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---
In [part 49](https://aitamer.news/posts/k8s-from-zero-49-eks-karpenter/) you let Karpenter add and remove nodes from Pod demand. Running EKS still needs a **version runway**: Kubernetes releases move quickly, AWS publishes a support calendar, and your control plane, nodes, and add-ons must stay within supported skew. Network paths from part 46, identity from part 47, storage from part 48, and Karpenter from part 49 all assume a cluster whose Kubernetes version AWS still patches. This part closes the EKS arc with **upgrades**, **extended support**, managed **add-ons**, **observability**, and the **cost** signals that tell you when pause is expensive.

By the end you should be able to read the [kubernetes-versions](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) calendar for standard and extended support dates, bump the control plane one minor version at a time, roll managed node groups or refresh Karpenter AMIs without breaking skew, pin EKS add-on builds from `describe-addon-versions`, and stand up Container Insights plus a minimal Amazon Managed Service for Prometheus (AMP) scrape path so you can trust dashboards during the next change window. You need cluster admin access, the AWS CLI configured for the cluster Region, and IAM permission to change cluster version, add-ons, and CloudWatch resources. We read the EKS upgrade, add-on, and observability guides on **1 Dec 2026**; treat sample CLI output as shaped examples until you verify them in your account.

## What you will build

A written **upgrade sequence** for your cluster, a map of **standard versus extended support** months on the 26-month style runway, checks for **add-on compatibility** after each plane bump, alarms on Pod restart rate and API server errors during change windows, and a quarterly **support calendar** export stored beside your runbook. You will not mutate a production cluster in this lesson unless your own lab policy allows it; many commands are read-only inventory steps you can run on any cluster you administer.

![Upgrade order: bump the control plane API version, refresh node groups or Karpenter AMIs, then update EKS add-ons and application manifests within skew rules.](/diagrams/k8s-from-zero-50-eks-operations/eks-upgrade-sequence.svg)

## The Kubernetes version runway on EKS

The [Understand the Kubernetes version lifecycle on EKS](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) page states how AWS aligns with upstream releases. Kubernetes ships a new **minor** version (such as `1.37`) on average every four months. EKS follows that cadence for versions it offers in each Region. A minor version is under **standard support** for the **first 14 months** after it is released on EKS. After **end of standard support**, the version enters **extended support** for the **next 12 months**. Combined, that is **26 months** of lifecycle per minor on EKS before AWS forces movement.

| Phase | Duration (typical) | What AWS provides |
|---|---|---|
| Standard support | 14 months from EKS release | Security patches, default pricing tier, three or more minor versions in standard at once |
| Extended support | 12 months after standard ends | Continued control plane patches, add-on builds, and optimized AMIs at higher hourly cost |
| After extended | Auto-upgrade | Control plane moves to earliest supported version; nodes and add-ons stay on your responsibility |

As of the documentation we opened on 1 Dec 2026, **standard support** versions included `1.34`, `1.35`, `1.36`, and `1.37`. **Extended support** still offered `1.31`, `1.32`, and `1.33`. Dates in the release calendar use UTC+0; billing for extended support starts at the beginning of the day a version reaches end of standard support.

![Standard support covers about 14 months after a version reaches EKS; extended support adds roughly 12 more months before the version falls off the calendar.](/diagrams/k8s-from-zero-50-eks-operations/support-lifecycle-26-months.svg)

**Extended support** is **enabled by default** for new and existing clusters through the cluster **upgrade policy** set to `EXTENDED`, unless you change it. If you disable extended support, clusters on a version that leaves standard support are **auto-upgraded** on AWS’s schedule rather than sitting on extended pricing. The same page recommends creating clusters on the **latest available** Kubernetes version EKS supports unless an application pins an older minor.

### Upgrade policy: STANDARD versus EXTENDED

The [versioning guide](https://docs.aws.amazon.com/eks/latest/userguide/versioning.html) ties **upgrade policy** to whether a cluster may remain on a version in extended support. With `EXTENDED`, you may keep the control plane on a minor that left standard support until extended support ends, paying the surcharge. With `STANDARD` only, you must upgrade before standard support ends or accept an automatic plane bump. **Version rollback** within seven days of an in-place upgrade requires `EXTENDED` policy if the previous minor is only available under extended support.

Read policy before a deliberate rollback:

```bash rail=cluster-upgrade-policy
aws eks describe-cluster --name k8s-from-zero --query 'cluster.upgradePolicy'
```

```text
{
    "type": "EXTENDED"
}
```

### Notifications and auto-upgrade at end of life

AWS publishes end-of-standard-support notices through the **AWS Health Dashboard** about 12 months after a version’s EKS release, at least 60 days before standard support ends. At **end of extended support**, AWS **cannot** promise a fixed hour: automatic control plane updates may happen **any time** after that date, without a final warning. The FAQ explicitly recommends proactive upgrades instead of relying on automatic control plane movement. After auto-upgrade, you still must refresh nodes, add-ons, and Fargate profiles yourself.

## Version skew: control plane, kubelet, and clients

EKS and Kubernetes both care about **skew**. The EKS FAQ on the same page summarizes the Kubernetes rule: the kubelet on a node may be up to **three minor versions** behind the control plane, but running nodes **persistently** three minors behind the plane is not recommended. EKS recommends matching **control plane and node** minor versions.

The [Kubernetes version skew policy](https://kubernetes.io/releases/version-skew-policy/) adds detail for `kubectl` and other clients. For production change windows, align **nodes**, **add-ons that embed kube-proxy**, and your admin `kubectl` within the supported band before you declare the upgrade done.

| Component | Practical rule on EKS |
|---|---|
| Control plane | One minor bump per `update-cluster-version` call |
| Managed node group / kubelet | Same minor as plane when possible |
| Karpenter nodes | New instances pick up AMI/kubelet matching your NodeClass; cycle nodes after plane bump |
| Fargate | Pods are not auto-upgraded; delete and recreate so new Fargate nodes get the plane’s kubelet |
| Self-managed nodes | You patch AMIs or packages; console does not flash “update available” for unmanaged groups |
| EKS add-ons | Must match plane minor per `describe-addon-versions` |

```bash rail=kubectl-skew
kubectl version
kubectl get nodes -o custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion,KUBE_PROXY:.status.nodeInfo.kubeProxyVersion
```

```text
Client Version: v1.37.2
Kustomize Version: v5.7.1
Server Version: v1.36.3-eks-1234567
NAME                          VERSION               KUBE_PROXY
ip-10-0-1-14.ec2.internal    v1.36.3-eks-...       v1.36.3-eks-...
```

If `Server Version` and kubelet columns diverge by more than one minor, finish node rolls before you touch application API migrations that assume new beta APIs.
## Control plane upgrades

The [update cluster](https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html) guide sets the order operators follow in every mature account: update the **control plane** one minor version at a time, then **node groups** (or replace Karpenter nodes on a new AMI), then **add-ons**, then **application manifests** that reference removed beta APIs.

`aws eks update-cluster-version` starts an asynchronous update. Poll `aws eks describe-update` until `status` is `Successful` or `Failed`. A failed update leaves diagnostics in the `errors` field; fix the root cause before retrying. Do not skip minors: jumping two minors in one API call is not supported.

Before you start:

1. Read **Kubernetes release notes** for API removals and behavioral changes.
2. Grep Git for deprecated `apiVersion` values (`extensions/v1beta1`, old Ingress classes, etc.).
3. Confirm third-party operators publish a matrix for your target minor.
4. Snapshot StatefulSets with PVCs from part 48.
5. Announce a change window and freeze nonessential GitOps merges.

```bash rail=eks-upgrades
aws eks describe-cluster --name k8s-from-zero --query 'cluster.{version:version,status:status,platformVersion:platformVersion}'
aws eks describe-addon-versions --addon-name vpc-cni --kubernetes-version 1.36 --query 'addons[0].addonVersions[0].addonVersion' --output text
```

```text
1.35
```

```text
v1.19.2-eksbuild.1
```

The first command answers “where is the plane today?” The second answers “which VPC CNI build does AWS recommend for the minor I target?” Run the pair **before** every production bump.

### In-place upgrade flow

Typical sequence:

```bash rail=start-upgrade
aws eks update-cluster-version --name k8s-from-zero --kubernetes-version 1.36
UPDATE_ID=$(aws eks describe-cluster --name k8s-from-zero --query 'cluster.updateId' --output text 2>/dev/null || true)
aws eks list-updates --name k8s-from-zero --query 'updateIds[0]' --output text
```

```bash rail=wait-update
UPDATE_ID=$(aws eks list-updates --name k8s-from-zero --query 'updateIds[0]' --output text)
aws eks describe-update --name k8s-from-zero --update-id "$UPDATE_ID" --query 'update.{status:status,type:type,params:params,errors:errors}'
```

```text
Successful
```

While status is `InProgress`, expect brief API latency spikes. Webhooks and admission plugins should stay idempotent. If you use **API Priority and Fairness** tuning, watch 429 rates in Container Insights during the window.

### Rollback within seven days

If the new minor misbehaves and the previous minor is still supported, EKS allows **rollback** to the prior control plane version within **seven days** of completing the upgrade. Clusters on extended support need upgrade policy `EXTENDED` to roll back to an extended-only minor. Automatic upgrades at end of extended support **cannot** roll back.

Document the rollback decision in the same ticket as the forward upgrade. Rolling back does **not** downgrade nodes or add-ons automatically.

## Node upgrades after the plane

Nodes never ride the control plane job. The EKS FAQ is explicit: managed node groups, self-managed EC2, hybrid nodes, and Fargate each need a **separate** plan.

### Managed node groups

The [update managed node group](https://docs.aws.amazon.com/eks/latest/userguide/update-managed-node-group.html) page describes **rolling updates**: launch nodes on the target AMI and Kubernetes version, cordon old nodes, drain workloads, terminate old instances. `updateConfig.maxUnavailable` caps simultaneous unavailable nodes. PodDisruptionBudgets from part 18 and Karpenter disruption budgets from part 49 still apply to workloads on those nodes.

```bash rail=nodegroup-update
aws eks update-nodegroup-version --cluster-name k8s-from-zero --nodegroup-name apps --kubernetes-version 1.36
aws eks describe-nodegroup --cluster-name k8s-from-zero --nodegroup-name apps --query 'nodegroup.{status:status,version:version,releaseVersion:releaseVersion}'
kubectl get nodes -o custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion,AMI:.status.nodeInfo.osImage
```

Keep at least one **system** node group outside Karpenter for platform Pods (CoreDNS controller, Karpenter, observability agents) if your policy requires stable on-demand capacity. Refresh that group **before** worker pools so DNS and the Karpenter webhook stay healthy while workers roll.

### Karpenter and self-managed nodes

**Karpenter** nodes refresh when new NodeClaims use an `EC2NodeClass` that points at a newer **EKS optimized AMI** alias after you bump the plane. Consolidation and drains from part 49 replace instances; you may also roll nodes deliberately by bumping the alias and letting disruption budgets churn the fleet.

**Self-managed** nodes need your runbook: build a new AMI or run `yum`/`dnf` kubelet upgrades, cordon, drain, and replace. The EKS console **Compute** tab still shows kubelet version per node so you can find stragglers.

### Fargate

Fargate does **not** upgrade kubelet in place when the plane moves. Delete Pods (or roll a Deployment) so replacements schedule on Fargate infrastructure with the plane’s kubelet. The EKS FAQ recommends Deployments with rolling restarts across the fleet.

## Certificate authority and client trust

EKS cluster certificate authorities rotate on a long calendar documented under [certificate rotation](https://docs.aws.amazon.com/eks/latest/userguide/certificate-rotation.html). External CI jobs and emergency kubeconfigs that embed `certificate-authority-data` need a refresh after activation. Laptops should run `aws eks update-kubeconfig` after rotation; grep infrastructure repos for hard-coded CA bundles before you activate a rotation window.

```bash rail=ca-status
aws eks describe-cluster --name k8s-from-zero --query 'cluster.certificateAuthority.data' --output text | wc -c
kubectl config view --minify -o jsonpath='{.clusters[0].cluster.certificate-authority-data}' | wc -c
```

Matching character counts between the API response and kubeconfig are a quick sanity check that your context still trusts the live CA.

## Extended support and cost

Each Kubernetes version on EKS sits in **standard support** first, then **extended support** for clusters that have not upgraded. Extended support carries a **higher per-cluster hourly** charge on top of the standard control plane price. Exact dollars belong on the [Amazon EKS pricing page](https://aws.amazon.com/eks/pricing/) and the AWS blog post on extended support pricing at the time you plan upgrades. Finance teams often model **hours in extended** times **cluster count**, not only EC2 spend.

Reasons teams briefly stay on extended include a vendor matrix lagging one minor or a regulatory freeze. Reasons to **leave** extended early include predictable cost, access to new platform features (such as Nitro Sandboxes requiring 1.36+ per the December 2026 doc), and avoiding surprise auto-upgrades.

Plan upgrades before extended support unless compliance forces a pause. If you disable extended support intentionally, document who owns the automatic upgrade timeline.

### Cost visibility beyond the control plane

Turn on **Cost and Usage Reports** with **split cost allocation for Amazon EKS** where your organization allows. That view separates **EKS control plane** hours from **EC2** worker cost. Karpenter and Spot savings appear in EC2 lines only when instances carry consistent labels. Tag node groups and Karpenter NodePools with `team` and `environment`. Activate resource tags in Cost Explorer so showback dashboards include both plane surcharges and worker fleets.

| Cost bucket | What moves it |
|---|---|
| EKS control plane | Cluster hours, extended support multiplier |
| EC2 workers | Instance type, Spot, consolidation |
| EBS / EFS | StatefulSets after upgrades |
| CloudWatch Logs | Verbose Container Insights log fields |
| AMP | Ingested samples and rule evaluations |
| Data transfer | Cross-AZ scrape paths, remote_write egress |

```bash rail=support-calendar
aws eks describe-cluster-versions --query 'clusterVersions[?status==`STANDARD_SUPPORT`].{version:clusterVersion,status:status,endStd:endOfStandardSupportDate}' --output table
aws eks describe-cluster-versions --query 'clusterVersions[?status==`EXTENDED_SUPPORT`].{version:clusterVersion,endExt:endOfExtendedSupportDate}' --output table
```

Store the table in your wiki with today’s date. Re-run quarterly or when AWS posts a new Kubernetes version article.
## Managed add-ons

**EKS add-ons** package operational software AWS tests against each Kubernetes minor: **amazon-vpc-cni-k8s**, **kube-proxy**, **coredns**, **metrics-server**, CSI drivers, the **amazon-cloudwatch-observability** bundle, and others listed in the [EKS add-ons](https://docs.aws.amazon.com/eks/latest/userguide/eks-add-ons.html) guide. Each add-on publishes compatible `addonVersion` strings per plane level.

Workflow after the plane reaches `Successful`:

1. `aws eks describe-addon-versions --kubernetes-version <plane>` for each installed add-on.
2. Update with `aws eks update-addon`, choosing `resolve-conflicts` (`OVERWRITE` or `PRESERVE`) to match GitOps expectations.
3. Confirm `addon.status` is `ACTIVE` and Pods in `kube-system` are ready.

Pin versions in Git for GitOps clusters instead of relying on `LATEST` in production. An unexpected `LATEST` pull during a plane bump is a common source of CNI outages.

```bash rail=list-addon-versions
for a in vpc-cni coredns kube-proxy aws-ebs-csi-driver; do
  echo "== $a =="
  aws eks describe-addon-versions --kubernetes-version 1.36 --addon-name "$a" \
    --query 'addons[0].addonVersions[0].addonVersion' --output text
done
```

```bash rail=addon-status
aws eks list-addons --cluster-name k8s-from-zero
for a in $(aws eks list-addons --cluster-name k8s-from-zero --output text); do
  aws eks describe-addon --cluster-name k8s-from-zero --addon-name "$a" \
    --query 'addon.{name:addonName,version:addonVersion,status:status}'
done
kubectl -n amazon-cloudwatch get pods 2>/dev/null || kubectl -n kube-system get pods -l 'app.kubernetes.io/name in (vpc-cni,coredns,kube-proxy)'
```

### Dependency order

| Order | Add-on | Why earlier |
|---|---|---|
| 1 | VPC CNI | Pod networking must work before workloads surge on new nodes |
| 2 | kube-proxy | Service routing matches plane minor |
| 3 | CoreDNS | Name resolution for webhooks and scrapers |
| 4 | CSI drivers | Volumes from part 48 after nodes ready |
| 5 | Observability bundle | Agents need IAM and CNI on new nodes |

### Conflict resolution and GitOps

`update-addon --resolve-conflicts PRESERVE` keeps your ConfigMap edits for CoreDNS or kube-proxy where EKS allows. `OVERWRITE` replaces fields with the add-on defaults. Flux and Argo CD users often commit desired `addonVersion` and use `PRESERVE` so Helm values for logging stay intact.

When an add-on update fails:

```bash
aws eks update-addon --cluster-name k8s-from-zero --addon-name vpc-cni \
  --addon-version <previous-from-describe> --resolve-conflicts PRESERVE
```

Roll back **one** add-on version after confirming plane and kubelet skew remain valid. Add-on rollback does not fix a bad plane version.

## Self-managed add-ons and marketplace charts

Clusters that install CNI or ingress controllers through Helm outside EKS add-ons still owe the same **compatibility matrix**. The AWS Load Balancer Controller from part 46 and ADOT collectors each publish release notes against Kubernetes minors. Treat Helm release versions like `addonVersion` strings: bump in staging, run smoke tests on Ingress and IRSA Pods from part 47, then promote.

## Observability: Container Insights

Operations without metrics during upgrades are guesswork. **Container Insights** for EKS aggregates node, Pod, and cluster metrics in CloudWatch. The [monitor logs](https://docs.aws.amazon.com/eks/latest/userguide/monitor-logs.html) guide describes installing the **amazon-cloudwatch-observability** EKS add-on or the legacy CloudWatch agent DaemonSet path.

After install, open CloudWatch **Container Insights**, pick your cluster name, and confirm node CPU, memory pressure, and Pod restart counts stream while nodes roll.

![Metrics flow from kubelets and cAdvisor through the CloudWatch agent or Prometheus scrapers to dashboards, alarms and AMP workspaces.](/diagrams/k8s-from-zero-50-eks-operations/observability-stack.svg)

```bash rail=insights-pods
kubectl get ns amazon-cloudwatch 2>/dev/null
kubectl -n amazon-cloudwatch get pods -o wide
kubectl -n amazon-cloudwatch get daemonsets
```

Agents run per node. After Karpenter replaces a node, new instances must pass the same **IRSA or Pod Identity** role from part 47. If metrics flatline mid-upgrade while nodes look healthy, compare the agent ServiceAccount annotation to the live role trust policy.

### Alarms worth keeping

| Signal | Where | Why |
|---|---|---|
| API server 5xx rate | CloudWatch Container Insights | Bad webhook or APF during upgrades |
| Pod restart rate | CloudWatch or AMP | Crash loops on new kubelet |
| Node not ready | Prometheus `kube_node_status_condition` or Insights | Stuck CNI or skew |
| Extended support flag | Cost Explorer EKS split | Budget surprise before calendar end |
| AMP ingest gaps | AMP alert manager | Scrapers died during drain |

Set a canary **Pod restart** alarm on the namespace you upgrade first. Node **NotReady** alerts often fire before user-facing latency if CNI failed on new instances.

### Logs versus metrics

Container Insights can emit **performance log events** with detailed fields. Verbose logging increases **CloudWatch Logs** ingest cost. Start with metrics dashboards, add log fields when debugging a specific upgrade failure, and drop verbosity after the window.

## Amazon Managed Service for Prometheus (AMP)

**AMP** is a managed, Prometheus-compatible remote storage and query tier. The [what is AMP](https://docs.aws.amazon.com/prometheus/latest/userguide/what-is-AMP.html) page positions it for long retention and AWS-native IAM integration. EKS patterns install the **AWS Distro for OpenTelemetry (ADOT)** collector or a Prometheus agent via Helm, scrape kubelet/cAdvisor/node metrics, and `remote_write` to AMP.

```bash rail=amp-workspace
aws amp list-workspaces --region us-east-1
aws amp create-workspace --alias k8s-from-zero-ops --region us-east-1
```

Keep scrape configs and recording rules in Git beside application Helm values. Correlate AMP charts with Container Insights during upgrades: CloudWatch excels at integrated EKS views; AMP excels at PromQL you already use in Grafana.

Ingest gaps after node drains usually mean scrapers lost targets or IAM expired on new nodes. Check collector Pod logs and the AMP workspace **active series** graph before rolling add-ons back.

## Try it: inspect upgrade path (read-only)

On a workbook cluster, run inventory without mutating production:

```bash rail=support-calendar
aws eks describe-cluster-versions --query 'clusterVersions[?status==`STANDARD_SUPPORT`].{version:clusterVersion,status:status,end:endOfStandardSupportDate}' --output table
aws eks list-addons --cluster-name k8s-from-zero
for a in vpc-cni coredns kube-proxy aws-ebs-csi-driver; do
  echo "== $a =="
  aws eks describe-addon --cluster-name k8s-from-zero --addon-name "$a" --query 'addon.{version:addonVersion,status:status}' 2>/dev/null || echo "not installed"
done
```

## Try it: enable observability add-on

Follow the current EKS doc snippet to create the `amazon-cloudwatch-observability` add-on (or install ADOT from the observability guide). Confirm Pod metrics appear in the CloudWatch console **Container Insights** view for your cluster name within one scrape interval after agents become ready.

## Change windows and communication

Treat EKS upgrades like AKS maintenance from parts 43 and 44: announce the window, confirm backups and snapshots from part 48, and watch error budgets on the canary namespace. Publish a short runbook:

1. Freeze GitOps applications except the upgrade PR.
2. Snapshot StatefulSets with PVCs.
3. Bump control plane; wait `Successful`.
4. Refresh node AMIs or Karpenter `EC2NodeClass` AMI aliases.
5. Update add-ons in dependency order.
6. Run smoke tests on Ingress from part 46 and identity checks from part 47.

## Upgrade dry run checklist

| Step | Check |
|---|---|
| APIs removed | `kubectl api-resources` and conversion dry runs on manifests |
| CRDs | Third-party operators publish compatibility matrices |
| CSI | Snapshot controller matches driver version |
| Ingress | AWS Load Balancer Controller release notes |
| Backup | VolumeSnapshots or AWS Backup plans current |
| Observability | Baseline dashboard JSON exported |
| Cost | Extended support end date on calendar |

## Lab: export a baseline dashboard

Before the first production bump, export Container Insights or Grafana dashboard JSON and store it in Git. After the upgrade, diff error rates and restart counts against the baseline. Operators who skip this step debate whether latency rose because of the new minor or because Friday traffic always rises.

## Lab: canary namespace upgrade order

Upgrade a **canary** namespace deployment first on new nodes while the majority stays on the old node group, or use a single Deployment replica on the new AMI before rolling the fleet. Pair with PodDisruptionBudgets so the canary does not take the only replica offline.

## When it goes wrong

**Addon update failed after plane upgrade.** Roll the add-on back one version with `aws eks update-addon` using the previous `addonVersion` from `describe-addon-versions`.

**Nodes on old kubelet.** Cordon stale nodes, drain workloads, terminate or roll the node group so kubelet matches the supported skew table.

**Metrics gap during upgrade.** Keep a second `kubectl` context or exported dashboard JSON. Check observability agent DaemonSets and IAM first.

**Webhook timeouts after plane bump.** Admission webhooks must speak TLS versions the new API server expects. Update webhook deployments and caBundle references.

**Stuck `Terminating` nodes during drain.** DaemonSets without `PodDisruptionBudget` exemptions block drains; use `kubectl drain --ignore-daemonsets` and respect platform DaemonSet update strategy.

## When observability fails mid-upgrade

If Container Insights stops reporting while nodes roll, check the agent DaemonSet first: IRSA or Pod Identity from part 47 must still match the role after node replacement. AMP remote write failures often show up as cardinality or permission errors in collector logs. Roll back one add-on version only after you confirm plane and kubelet skew are still valid.

## Scenario: compliance freeze on extended support

A team must stay on `1.33` while a vendor certifies `1.34`. Enable extended support explicitly, document the surcharge in the change ticket, and set a calendar reminder before **end of extended support** so you are not surprised by an automatic plane bump.

## Scenario: GitOps owns add-on versions

Argo CD Application manifests pin `addonVersion` for vpc-cni. CI runs `describe-addon-versions` when AWS ships a new plane minor and opens a PR with tested versions. Human approval merges after staging cluster smoke tests pass.

## Scenario: multi-cluster fleet

The EKS console **fleet** view and `aws eks list-clusters` loops help platform teams. Standardize the support-calendar script in a pipeline that opens tickets when any cluster is fewer than 90 days from end of standard support.

## Mapping table: task to API

| Goal | Primary API |
|---|---|
| Read plane version | `eks:DescribeCluster` |
| Start plane bump | `eks:UpdateClusterVersion` |
| Track async job | `eks:DescribeUpdate` |
| List support calendar | `eks:DescribeClusterVersions` |
| Roll nodes | `eks:UpdateNodegroupVersion` |
| Pin CNI build | `eks:UpdateAddon` |
| AMP workspace | `aps:CreateWorkspace` |

## Glossary

**Standard support:** First 14 months of an EKS Kubernetes minor; default control plane pricing tier.

**Extended support:** Following 12 months with surcharge; continued patches for plane, selected add-ons, and optimized AMIs.

**Platform version:** EKS build of a Kubernetes minor (`eks.*`); distinct from kubelet patch on nodes.

**Addon version:** AWS-published build string compatible with a plane minor.

**In-place upgrade:** Async control plane version change without new cluster creation.

## Cheat sheet

| Task | Command |
|---|---|
| Plane version | `aws eks describe-cluster --name NAME --query cluster.version` |
| Available updates | `aws eks list-updates --name NAME` |
| Track update | `aws eks describe-update --name NAME --update-id ID` |
| Add-on versions | `aws eks describe-addon-versions --addon-name NAME --kubernetes-version V` |
| Insights agents | `kubectl -n amazon-cloudwatch get pods` |
| Support calendar | `aws eks describe-cluster-versions` |

## Cheat sheet (extended)

| Task | Command or resource | Note |
|---|---|---|
| Start plane bump | `aws eks update-cluster-version` | One minor at a time |
| Roll node group | `aws eks update-nodegroup-version` | Respects PDBs |
| Pin add-on | `aws eks update-addon --resolve-conflicts PRESERVE` | GitOps clusters |
| Upgrade policy | `aws eks describe-cluster --query cluster.upgradePolicy` | EXTENDED vs STANDARD |
| AMP workspace | `aws amp list-workspaces` | Regional |
| Kubeconfig CA | `aws eks update-kubeconfig` | After CA rotation |

## API migration before the bump

Every minor removes or promotes API groups. The upstream **Kubernetes deprecation guide** and the **EKS what’s new** section for each minor list `flowcontrol.apiserver.k8s.io` moves, Ingress API promotions, and cgroup driver defaults. Your Git repos should be free of `apiextensions.k8s.io/v1beta1` CustomResourceDefinitions and deprecated `batch/v1beta1` CronJobs.

A lightweight audit loop before the change window:

```bash
kubectl api-resources | sort
kubectl get validatingwebhookconfigurations,mutatingwebhookconfigurations
```

Failures after a bump often show up as Deployments that never reach `Available` because the API server rejects old `apiVersion` values. Fix manifests in staging before touching production. If you use **Kustomize**, run `kustomize build` and `kubectl apply --dry-run=server` against the staging API after the plane already runs the target minor.

Third-party operators (cert-manager, external-dns, service mesh control planes) publish **minimum Kubernetes** versions on their release pages. Treat them like EKS add-ons: upgrade the operator chart only after its matrix includes your target minor.

## EKS platform version versus Kubernetes patch

The control plane reports both a **Kubernetes patch** (`1.36.3`) and an EKS **platform version** (`eks.7` style build). Platform versions carry AWS-specific fixes on top of upstream patch releases. `describe-cluster` returns both. When AWS support asks for “cluster version,” give the full EKS output from `kubectl version` and `describe-cluster`, not only the minor digit you typed into `update-cluster-version`.

Nodes carry a related **releaseVersion** on managed node groups: an AMI identifier tied to kubelet patch and OS packages. `describe-nodegroup` `releaseVersion` changes when you roll nodes even if the Kubernetes minor string already matched the plane.

## Auto Mode and operator-managed nodes

**EKS Auto Mode** shifts some node lifecycle responsibilities to AWS. When Auto Mode is enabled, check whether node software updates follow a different schedule than self-managed node groups. Your upgrade runbook should state who owns AMI refresh: platform, Karpenter, managed node groups, Auto Mode, or Fargate-only fleets.

Regardless of provisioner, the **FAQ** still applies: Fargate kubelet tracks the control plane only after Pod replacement; hybrid nodes from the [hybrid nodes upgrade guide](https://docs.aws.amazon.com/eks/latest/userguide/hybrid-nodes-upgrade.html) stay your responsibility when the plane moves.

## Nitro Sandboxes and feature gates

The December 2026 kubernetes-versions page notes **Nitro Sandboxes** requires Kubernetes **1.36 or later** and supports only the **two latest** minors. If your roadmap includes confidential or isolated sandboxes, your calendar must keep at least that floor. EKS does not enable new **beta** API groups by default on new minors; alpha features remain unsupported on EKS.

## Deep dive: vpc-cni during upgrades

The VPC CNI is the highest-risk add-on bump because it touches every Pod IP. After `update-addon`, watch `aws-node` (or the current DaemonSet name) for readiness on new nodes. IP address exhaustion during a surge of Karpenter nodes is a frequent false alarm: cross-check the CNI log for ENI limits and your subnet free address space from part 46 networking design.

Use `describe-addon-versions` with `addon-name vpc-cni` and compare **compatibilities** fields when multiple builds exist. AWS sometimes publishes several builds for the same minor when a hotfix patch addresses a CVE. Security patches in extended support still land for vpc-cni per the extended support FAQ.

## Deep dive: CoreDNS and kube-proxy

**CoreDNS** outages surface as `ImagePullBackOff` that is actually DNS failure. After kube-proxy updates, watch **Service** connectivity between namespaces, especially Prometheus scrapers that target Pod IPs across zones. kube-proxy `addonVersion` must stay within the matrix for your plane minor; mismatched proxy manifests when using `PRESERVE` can leave iptables or IPVS rules from an older pattern.

For clusters with **CoreDNS** autoscaler, verify the autoscaler manifest still matches the API version the new plane serves. A stuck autoscaler leaves DNS under-provisioned right when upgrade traffic spikes.

## Deep dive: metrics-server and the metrics API

The **metrics-server** add-on (when installed as EKS add-on) feeds **Horizontal Pod Autoscaler** decisions. During node drains, brief gaps in metrics API responses are normal; sustained `Metrics API not available` means the add-on Pods are not scheduled or RBAC broke. Include `kubectl top nodes` in smoke tests after node rolls complete.

## Container Insights: fields that matter during upgrades

Focus dashboards on:

- **node_cpu_reserved_capacity** and **node_memory_reserved_capacity** to see scheduling pressure when new nodes join.
- **pod_number_of_container_restarts** segmented by namespace.
- **apiserver_request_latencies** or bundled EKS control plane metrics if your organization enables them in the same account.

Export a **PNG or JSON** snapshot one day before the window and attach it to the change ticket. Incident reviews without that baseline confuse pre-existing noise with upgrade regression.

## AMP: scrape paths on EKS

Typical scrape jobs include:

- `kube-state-metrics` for object counts and Pod phases.
- Node exporter or cAdvisor paths exposed through the ADOT collector defaults.
- `kubelet` metrics when your security policy allows it.

Use **recording rules** to pre-aggregate heavy series before remote_write. AMP charges for ingested samples; cardinality explosions from unbounded label values on `pod` metrics appear first during bad Helm chart upgrades, not only during EKS bumps.

Wire **Alertmanager** or SNS through AMP managed alerting when you outgrow console-only monitoring. Even one alert on **Pending Pods > N** for ten minutes catches CNI or add-on failures faster than pager duty noticing HTTP 500s.

## IAM for observability after IRSA changes

Part 47 installed **Pod Identity** or **IRSA** for workloads. Observability agents use the same mechanisms. After CA rotation or node replacement, confirm:

```bash
kubectl -n amazon-cloudwatch get sa -o yaml | grep role-arn
kubectl describe sa cloudwatch-agent -n amazon-cloudwatch
```

Trust policies must include the cluster OIDC provider or Pod Identity association you still use. Upgrades do not change OIDC automatically, but rebuilding a cluster from backup would; keep identity inventory beside the support calendar export.

## FinOps rhythm: quarterly calendar review

Platform teams often run a **quarterly** job:

1. `describe-cluster-versions` table to Slack.
2. Join with `describe-cluster` for every production cluster minor.
3. Flag any cluster fewer than 120 days from end of standard support.
4. Open a single epic ticket per outlier cluster with cost of extended support attached.

Pair with **AWS Budgets** on the EKS service dimension where available. Finance prefers one slide with **count of clusters on extended** over raw JSON dumps.

## Comparison to in-cluster upgrades you already know

Part 43 and 44 covered **AKS** planned maintenance and **GKE** release channels. EKS differs in three ways worth memorizing:

| Topic | EKS pattern |
|---|---|
| Schedule | You choose when to call `update-cluster-version`; AWS may auto-upgrade only at end of extended support |
| Node coupling | Nodes never auto-follow the plane |
| Extended pricing | Explicit 12-month extended phase with surcharge |

The **order** (plane, nodes, add-ons, apps) matches other clouds even when the APIs differ.

## Lab: document skew in a spreadsheet

Export node kubelet versions to a CSV for change-review boards:

```bash
kubectl get nodes -o json | python3 -c "
import json,sys,csv
w=csv.writer(sys.stdout)
w.writerow(['node','kubelet','os'])
for n in json.load(sys.stdin)['items']:
 w.writerow([n['metadata']['name'],n['status']['nodeInfo']['kubeletVersion'],n['status']['nodeInfo']['osImage']])
"
```

Paste into the ticket next to the `describe-cluster-versions` table. Reviewers sign faster when skew is visible.

## Lab: timed describe-update loop

In staging, measure how long your account needs for a plane bump:

```bash
while true; do
  aws eks describe-update --name k8s-from-zero --update-id "$UPDATE_ID" --query 'update.status' --output text
  sleep 30
done
```

Record minutes to `Successful`. Future windows inherit that duration for maintenance communications.

## Security patching narrative

AWS backports **CVE** fixes to supported control plane minors during standard and extended support. Running past **end of extended support** removes that safety net: the FAQ states AWS will not leave unsupported planes indefinitely. Security review boards should treat extended support as a **timeboxed exception**, not a permanent hosting tier.

Worker nodes still need **SSM Patch Manager**, golden AMI pipelines, or EKS optimized AMI releases even when the plane is patched by AWS.

## Regional and partition notes

`describe-cluster-versions` answers per **Region**. A global company may run `1.36` in Europe and `1.35` in Asia during staggered rollouts. Central platform teams still publish one **minimum supported minor** policy, but implementation times differ by Region API availability.

GovCloud and China partitions publish their own EKS version lists; the commands are the same but URLs and endpoints differ. This lesson’s links point at the standard partition docs opened 1 Dec 2026.

## Troubleshooting walkthrough: plane Failed

When `describe-update` shows `Failed`:

1. Read `errors` messages literally; IAM and subnet misconfigurations are rare for in-place upgrades but appear when automating at scale.
2. Confirm no second `InProgress` update is stuck from a canceled attempt.
3. Open an AWS Support case with cluster id, update id, and target version.
4. Do not advance nodes while the plane is in an unknown state.

If AWS completes a rollback automatically, re-run `describe-cluster` before retrying.

## Troubleshooting walkthrough: add-on ACTIVE but unhealthy

`describe-addon` may show `ACTIVE` while DaemonSets crash loop. `kubectl describe pod` on CNI or observability agents remains mandatory. Common causes: wrong IAM role, missing ENI policy on nodes, conflicting Helm values when using `PRESERVE`, or insufficient CPU requests on small nodes during double DaemonSet surge (old and new during maxUnavailable rolls).

## RBAC and access entries during upgrades

Access entries from part 47 are independent of Kubernetes minor, but **bootstrap** cluster roles for new APIs sometimes ship in add-ons. After add-on updates, verify CI service accounts can still `list pods` in `kube-system` if your smoke tests depend on that permission.

## PodDisruptionBudget examples for platform namespaces

Platform namespaces (`kube-system`, `karpenter`, `amazon-cloudwatch`) benefit from PDBs that allow **one** unavailable replica during node rolls so drains do not block forever, while still protecting HA pairs. Document maxUnavailable for each platform Deployment beside the upgrade runbook.

## Stateful workload ordering

Upgrades should not delete etcd you do not control on EKS, but **your** StatefulSets still restart when nodes drain. Order drains so quorum services lose fewer than half members at once. For single-replica databases, snapshot before drain from part 48.

## Ingress and Load Balancer smoke tests

From part 46, run an HTTP check against a public Ingress and an internal Service after each phase: plane done, nodes half rolled, add-ons done. TLS secrets referenced by Ingress must still match the controller version you installed.

## Identity smoke tests

From part 47, run a Pod that calls `sts:GetCallerIdentity` or accesses S3 with Pod Identity after node rolls. Identity regressions are independent of Kubernetes API version but correlate with bad node AMIs missing the agent.

## Backup and restore expectations

EKS does not snapshot your **application** data during `update-cluster-version`. AWS Backup and VolumeSnapshot objects from part 48 remain your responsibility. The plane bump does not replace backup hygiene.

## Communication templates

**Before window:** target minor, expected plane duration from staging, rollback deadline (seven days), owner on call.

**During window:** link to Container Insights dashboard, `#incidents` thread with `describe-update` status every 30 minutes.

**After window:** skew table, final add-on versions, AMP screenshot, ticket closed with baseline diff.

## FAQ style notes from AWS docs

The kubernetes-versions FAQ clarifies that EKS aims to keep **at least three** minors in standard support at any time, that Amazon notifies via Health Dashboard about 12 months after release, and that new **beta** APIs are not enabled by default on EKS clusters. Quoting those sentences in internal wiki pages reduces repeated leadership questions.

## Extended support patch scope

Extended support includes patches for **VPC CNI**, **kube-proxy**, **CoreDNS**, **EKS optimized AMIs**, and Fargate nodes for the extended minor, per AWS. It does **not** replace upgrading application dependencies on your own schedule.

## Disable extended support consciously

Teams that choose **STANDARD** policy only should document who accepts automatic plane movement. Run `aws eks update-cluster-config` only after change review; mis-clicks have stranded teams on surprise upgrades.

## Hybrid operations desk checklist

| Desk question | Command |
|---|---|
| What minor is live? | `describe-cluster --query cluster.version` |
| Are we in extended billing? | Compare minor to `describe-cluster-versions` status |
| Any update running? | `list-updates` |
| Node skew? | `kubectl get nodes` custom columns |
| CNI version? | `describe-addon --addon-name vpc-cni` |
| Metrics flowing? | Container Insights console |

## Final readiness quiz (self-check)

Before you sign off on an upgrade ticket, you should answer yes to:

1. Staging completed the same minor hop successfully.
2. Every installed EKS add-on has a target `addonVersion` from `describe-addon-versions`.
3. Karpenter AMIs or node group release versions are pinned.
4. Observability dashboards show data in the last hour.
5. Rollback owner and seven-day window are named in the ticket.

## Historical note in the series

Parts 45 through 49 built the cluster, network, identity, storage, and elasticity layers. Part 50 is deliberately **operational**: fewer new Kubernetes objects, more AWS APIs and calendar discipline. Lesson 51 pivots to another cloud; carry this runbook template with you.

## Control plane request path during upgrades

The managed control plane components upgrade in place on the AWS side. Your `kubectl` continues to hit the same endpoint DNS name. Short blips in watch streams and LIST latency are common. Controllers in the cluster, including Karpenter, should retry watches on `410 Gone` the way client-go does by default.

Admission webhooks that call Services inside the cluster can amplify latency when CoreDNS or kube-proxy is mid-roll. Temporarily raise webhook timeout values only with an explicit revert step in the ticket.

## Worker fleet strategies side by side

| Strategy | Best when | Upgrade note |
|---|---|---|
| Managed node group | Steady pools with predictable size | `update-nodegroup-version` drives rolls |
| Karpenter | Variable CPU demand | Refresh `EC2NodeClass` AMI alias |
| Self-managed ASG | Custom AMIs or hardening | Replace instances manually |
| Fargate | Bursty stateless jobs | Rolling restart Deployments |
| Mixed | System on MNG, apps on Karpenter | Upgrade system pool first |

## Observability cost controls

Turn down Container Insights log verbosity after the window. In AMP, drop high-cardinality labels from relabel configs. Use S3 export for long archival only when compliance requires years of retention; for upgrade postmortems, seven days of AMP and CloudWatch metrics usually suffice.

Tag AMP workspaces with the same `team` and `environment` keys you use on nodes so chargeback can compare observability spend to compute spend in the same Cost Explorer view.

## aws-auth and access API coexistence

Clusters mid-migration from the aws-auth ConfigMap to EKS access entries should finish access migration before major upgrades so emergency break-glass accounts still work if webhook auth misbehaves. `describe-cluster` reports `authenticationMode`. Document which break-glass IAM role still maps to cluster admin for the weekend window.

## Self-study: read the release calendar row for your minor

Open the kubernetes-versions page and locate the row for your live minor. Copy **end of standard support** and **end of extended support** into your team calendar as all-day reminders 90, 60, and 30 days ahead. Link the AWS Health Dashboard notification article in the same calendar entry so on-call engineers know where proactive alerts appear. This step costs no API calls and prevents most executive escalations about surprise extended support invoices.

When you outgrow one cluster, repeat the same calendar discipline per Region. A **fleet** spreadsheet with columns for account, Region, cluster name, live minor, standard support end date, and observability on/off fits on one Confluence page and becomes the authoritative answer when audit asks how many environments still run a minor with fewer than six months of runway.

## Connect to lesson 51

The series continues to **GKE and edge** patterns in lesson 51. The discipline you built here, calendar-driven upgrades, pinned platform add-ons, and observability-backed change windows, transfers to any hosted control plane. EKS-specific details are the `describe-cluster-versions` table and the add-on APIs.

## Workshop timing

Budget half a day for a first **staging** end-to-end upgrade (plane, one node group, three add-ons, smoke tests). Production windows often split **plane** and **nodes** across two evenings so rollback stays inside the seven-day window if needed.

## Recap

Upgrade **control plane**, then **nodes**, then **add-ons**. Watch the **26-month style support window** and exit extended support before cost spikes or automatic bumps. **Container Insights** and **AMP** give signals to trust during change windows. Managed node groups and Karpenter both need an AMI or kubelet plan that respects skew. Fargate needs rolling restarts. CA rotation and observability permissions belong in the same runbook as the version bump.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/), and Amazon CloudWatch documentation cited above. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation.*
```rail
id: "eks-upgrades"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS Command Line Interface for calling service APIs in the configured account and Region."
      - token: "eks"
        text: "Amazon Elastic Kubernetes Service."
      - token: "describe-cluster"
        text: "Return cluster configuration including Kubernetes version, status, and endpoints."
      - token: "--name"
        text: "EKS cluster name filter."
      - token: "k8s-from-zero"
        text: "The lab cluster name used across this EKS arc."
      - token: "--query"
        text: "JMESPath expression to shape JSON output."
      - token: "cluster.{version:version,status:status,platformVersion:platformVersion}"
        text: "Print control plane Kubernetes minor, cluster lifecycle status, and EKS platform build."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-addon-versions"
        text: "List add-on builds AWS publishes for a given Kubernetes version."
      - token: "--addon-name"
        text: "Add-on identifier such as vpc-cni or aws-ebs-csi-driver."
      - token: "vpc-cni"
        text: "The Amazon VPC CNI add-on that assigns Pod IP addresses."
      - token: "--kubernetes-version"
        text: "Target control plane minor you plan to run."
      - token: "1.36"
        text: "Example minor; substitute the version your calendar lists in standard support."
      - token: "--output"
        text: "Output format."
      - token: "text"
        text: "Print a single string instead of JSON for easy scripting."
```

```rail
id: "kubectl-skew"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "version"
        text: "Print client and server (control plane) Kubernetes versions."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display one or many resources."
      - token: "nodes"
        text: "Worker nodes registered to the API server."
      - token: "-o"
        text: "Short form of --output."
      - token: "custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion,KUBE_PROXY:.status.nodeInfo.kubeProxyVersion"
        text: "Table of node name, kubelet version, and kube-proxy build to compare against the control plane."
```

```rail
id: "addon-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "eks"
        text: "Amazon EKS API."
      - token: "list-addons"
        text: "Names of EKS add-ons installed on a cluster."
      - token: "--cluster-name"
        text: "Cluster whose add-ons you inventory."
      - token: "k8s-from-zero"
        text: "Lab cluster name."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-addon"
        text: "Return addonVersion, status, and health for one installed add-on."
      - token: "for a in $(aws eks list-addons ...)"
        text: "Shell loop: run describe-addon for every installed add-on."
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Short form of --namespace."
      - token: "amazon-cloudwatch"
        text: "Namespace where the amazon-cloudwatch-observability add-on often runs agents."
      - token: "get"
        text: "Display resources."
      - token: "pods"
        text: "Check agent Pods after install or upgrade."
      - token: "||"
        text: "Shell OR: if the observability namespace is absent, fall back to kube-system CNI or DNS Pods."
```

```rail
id: "list-addon-versions"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "for a in vpc-cni coredns kube-proxy aws-ebs-csi-driver"
        text: "Shell loop over core platform add-ons you upgrade after a plane bump."
      - token: "describe-addon-versions"
        text: "Query compatible builds per add-on for the target Kubernetes minor."
      - token: "--kubernetes-version"
        text: "Control plane minor the cluster will run after upgrade."
      - token: "1.36"
        text: "Example target minor from the December 2026 standard support list."
      - token: "--query"
        text: "JMESPath filter on the addons array."
      - token: "addons[0].addonVersions[0].addonVersion"
        text: "First listed compatible build; verify in staging before production pin."
```

```rail
id: "amp-workspace"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "amp"
        text: "Amazon Managed Service for Prometheus control plane APIs."
      - token: "list-workspaces"
        text: "Show existing AMP workspaces in the Region."
      - token: "--region"
        text: "Regional endpoint; AMP workspaces are Regional resources."
      - token: "us-east-1"
        text: "Example Region; match your EKS cluster Region for lower remote_write latency."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "create-workspace"
        text: "Provision a new Prometheus-compatible workspace."
      - token: "--alias"
        text: "Human-readable workspace name in the console."
      - token: "k8s-from-zero-ops"
        text: "Example alias for operations metrics from this lab cluster."
```

```rail
id: "start-upgrade"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "update-cluster-version"
        text: "Start an in-place control plane minor version upgrade. Async until status Successful or Failed."
      - token: "--kubernetes-version"
        text: "Target minor exactly one step above the current plane version."
      - token: "1.36"
        text: "Example target; must be offered in standard or extended support for your policy."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-updates"
        text: "Return update IDs for recent cluster operations including version bumps."
      - token: "--query"
        text: "JMESPath on the response."
      - token: "updateIds[0]"
        text: "Most recent update id for describe-update polling."
```

```rail
id: "nodegroup-update"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "update-nodegroup-version"
        text: "Roll managed EC2 nodes to a new kubelet version and EKS optimized AMI."
      - token: "--nodegroup-name"
        text: "Managed node group to update."
      - token: "apps"
        text: "Example worker node group name."
      - token: "--kubernetes-version"
        text: "Should match the control plane minor after a successful plane bump."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-nodegroup"
        text: "Read status, version, and releaseVersion during the rolling update."
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "nodes"
        text: "Confirm kubelet columns match the target minor per node."
      - token: "osImage"
        text: "AMI description column helps verify new instances joined the cluster."
```

```rail
id: "ca-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-cluster"
        text: "Return cluster.certificateAuthority.data, base64-encoded PEM."
      - token: "|"
        text: "Shell pipe."
      - token: "wc"
        text: "Count characters in the CA blob for comparison with kubeconfig."
      - token: "-c"
        text: "Character count."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "config"
        text: "Subcommands for kubeconfig files."
      - token: "view"
        text: "Merge and print kubeconfig."
      - token: "--minify"
        text: "Restrict to the current context only."
      - token: "jsonpath"
        text: "Print the certificate-authority-data field from the active cluster entry."
```

```rail
id: "wait-update"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-updates"
        text: "Find the update id if you did not capture it from the update-cluster-version response."
      - token: "UPDATE_ID=$(...)"
        text: "Shell variable holding the id you pass to describe-update."
      - token: "describe-update"
        text: "Poll status, params, and errors for the control plane version job."
      - token: "update.{status:status,type:type,params:params,errors:errors}"
        text: "JMESPath shape showing whether the bump succeeded and any error messages."
```

```rail
id: "insights-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "ns"
        text: "Short name for Namespace."
      - token: "amazon-cloudwatch"
        text: "Observability add-on namespace when EKS installs the bundle."
      - token: "2>/dev/null"
        text: "Suppress error output if the namespace does not exist yet."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "-n"
        text: "Namespace flag."
      - token: "amazon-cloudwatch"
        text: "Where CloudWatch agent or Fluent Bit Pods typically run."
      - token: "get"
        text: "Display resources."
      - token: "pods"
        text: "Agent Pods that should be Running on every node after install."
      - token: "-o"
        text: "Output format."
      - token: "wide"
        text: "Include node name and IP to spot DaemonSet gaps after node rolls."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "get"
        text: "Display resources."
      - token: "daemonsets"
        text: "List DaemonSets to confirm one agent controller manages per-node agents."
```

```rail
id: "support-calendar"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "describe-cluster-versions"
        text: "AWS-published standard and extended support dates per Kubernetes minor."
      - token: "clusterVersions[?status==`STANDARD_SUPPORT`]"
        text: "JMESPath filter: only minors still in the default pricing tier."
      - token: "endOfStandardSupportDate"
        text: "Deadline to upgrade before extended surcharge or auto-move, depending on policy."
      - token: "--output"
        text: "Format."
      - token: "table"
        text: "Human-readable columns for wiki paste."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "list-addons"
        text: "Which EKS add-ons are installed on the cluster before you plan version pins."
      - token: "describe-addon"
        text: "Read live addonVersion and status for each name in the loop."
      - token: "2>/dev/null"
        text: "Skip cleanly when an add-on from the template list is not installed."
      - token: "|| echo \"not installed\""
        text: "Print a readable line instead of a CLI error."
```

```rail
id: "cluster-upgrade-policy"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "aws"
        text: "The AWS CLI."
      - token: "eks"
        text: "Amazon EKS APIs."
      - token: "describe-cluster"
        text: "Return full cluster configuration."
      - token: "--query"
        text: "JMESPath expression."
      - token: "cluster.upgradePolicy"
        text: "EXTENDED allows remaining on extended-support minors; STANDARD forces earlier movement."
```
