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
  verified: "EKS kubernetes-versions, upgrade, add-on, and CloudWatch observability guides opened 16 Dec 2026; no live upgrade here"
  claimed: "Support calendar, skew limits, and extended support from AWS and Kubernetes docs at read time; sample CLI output is shaped"
verdict: "Upgrade the control plane first, then nodes and add-ons; standard support covers roughly 14 months and extended support adds another year at higher cost; Container Insights and AMP close the operations loop."
sources:
  - title: "Understand the Kubernetes version lifecycle on EKS (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html
  - title: "Update existing cluster control plane (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html
  - title: "Update a managed node group (Amazon EKS documentation)"
    url: https://docs.aws.amazon.com/eks/latest/userguide/update-managed-node-group.html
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

By the end you should read the [kubernetes-versions](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) calendar for standard and extended support dates, bump the control plane one minor version at a time, roll managed node groups or refresh Karpenter AMIs without breaking skew, pin EKS add-on builds from `describe-addon-versions`, and stand up Container Insights plus a minimal Amazon Managed Service for Prometheus (AMP) scrape path. You need cluster admin access, the AWS CLI configured for the cluster Region, and IAM permission to change cluster version, add-ons, and CloudWatch resources. We read the EKS upgrade, version lifecycle, add-on, and observability guides on **16 Dec 2026**. Treat sample CLI output as shaped examples until you verify them in your account; we did not run a control plane upgrade on a subscription in this session.

## What you will build

A written **upgrade sequence** for your cluster, a map of **standard versus extended support** on the 26-month lifecycle, checks for **add-on compatibility** after each plane bump, alarms on Pod restart rate and API server errors during change windows, and a quarterly **support calendar** export stored beside your runbook. Many commands are read-only inventory steps you can run on any cluster you administer.

![Upgrade order: bump the control plane API version, refresh node groups or Karpenter AMIs, then update EKS add-ons and application manifests within skew rules.](/diagrams/k8s-from-zero-50-eks-operations/eks-upgrade-sequence.svg)

## The Kubernetes version runway on EKS

The [version lifecycle](https://docs.aws.amazon.com/eks/latest/userguide/kubernetes-versions.html) page states how AWS aligns with upstream releases. Kubernetes ships a new **minor** version on average every four months. A minor is under **standard support** for the **first 14 months** after it is released on EKS. After end of standard support, the version enters **extended support** for the **next 12 months**. Combined, that is **26 months** of lifecycle per minor on EKS before AWS forces movement.

| Phase | Duration (typical) | What AWS provides |
|---|---|---|
| Standard support | 14 months from EKS release | Security patches, default pricing tier |
| Extended support | 12 months after standard ends | Continued control plane patches, add-on builds, and optimized AMIs at higher hourly cost |
| After extended | Auto-upgrade | Control plane moves to earliest supported version; nodes and add-ons stay your responsibility |

As of the documentation we opened on **16 Dec 2026**, **standard support** versions were **`1.37`**, **`1.36`**, and **`1.35`**. **Extended support** versions were **`1.34`**, **`1.33`**, and **`1.32`**. Calendar rows on that page (UTC+0) included:

| Kubernetes version | Amazon EKS release | End of standard support | End of extended support |
|---|---|---|---|
| 1.37 | October 1, 2026 | December 1, 2027 | December 1, 2028 |
| 1.36 | June 2, 2026 | August 2, 2027 | August 2, 2028 |
| 1.35 | January 27, 2026 | March 27, 2027 | March 27, 2028 |
| 1.34 | October 2, 2025 | December 2, 2026 | December 2, 2027 |
| 1.33 | May 29, 2025 | July 29, 2026 | July 29, 2027 |
| 1.32 | January 23, 2025 | March 23, 2026 | March 23, 2027 |

Billing for extended support starts at the beginning of the day a version reaches end of standard support. Re-check the live table before every planning meeting; AWS updates exact dates when they are known.

![Standard support covers about 14 months after a version reaches EKS; extended support adds roughly 12 more months before the version falls off the calendar.](/diagrams/k8s-from-zero-50-eks-operations/support-lifecycle-26-months.svg)

**Extended support** is **enabled by default** through the cluster **upgrade policy** set to `EXTENDED`. If you disable extended support, clusters on a version that leaves standard support are **auto-upgraded** on AWS's schedule rather than sitting on extended pricing. Create clusters on the **latest available** Kubernetes version EKS supports unless an application pins an older minor. Nitro Sandboxes on EKS require Kubernetes **1.36 or later** per the same documentation page.

### Upgrade policy and the seven-day rollback window

```bash rail=cluster-upgrade-policy
aws eks describe-cluster --name k8s-from-zero --query 'cluster.upgradePolicy'
```

```text
{
    "type": "EXTENDED"
}
```

Clusters upgraded in place can roll back to the previous minor within **seven days** of the upgrade completing. To roll back to a version that exists only in extended support, the cluster upgrade policy must be `EXTENDED`. Clusters that were automatically upgraded at the end of extended support **cannot** be rolled back. Rolling back the plane does **not** downgrade nodes or add-ons automatically.

AWS publishes end-of-standard-support notices through the **AWS Health Dashboard** about 12 months after a version's EKS release, at least 60 days before standard support ends. At end of extended support, automatic control plane updates may happen **any time** after that date. Prefer proactive upgrades over relying on automatic movement.

## Version skew: control plane, kubelet, and clients

The kubelet on a node may be up to **three minor versions** behind the control plane, but running nodes persistently three minors behind is not recommended. EKS recommends matching **control plane and node** minor versions. Align add-ons that embed kube-proxy and your admin `kubectl` within the supported band before you declare the upgrade done.

| Component | Practical rule on EKS |
|---|---|
| Control plane | One minor bump per `update-cluster-version` call |
| Managed node group / kubelet | Same minor as plane when possible |
| Karpenter nodes | New instances pick up AMI/kubelet matching your NodeClass; cycle nodes after plane bump |
| Fargate | Delete and recreate Pods so new Fargate nodes get the plane's kubelet |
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

## Control plane upgrades

The [update cluster](https://docs.aws.amazon.com/eks/latest/userguide/update-cluster.html) guide sets the order: update the **control plane** one minor version at a time, then **node groups** (or replace Karpenter nodes on a new AMI), then **add-ons**, then **application manifests** that reference removed APIs.

Before you start: read Kubernetes release notes for API removals, grep Git for deprecated `apiVersion` values, confirm third-party operators publish a matrix for your target minor, snapshot StatefulSets with PVCs from part 48, and announce a change window.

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

The first command answers where the plane sits today. The second answers which VPC CNI build AWS lists for the minor you target. Run the pair before every production bump. Do not skip minors: jumping two minors in one API call is not supported.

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

While status is `InProgress`, expect brief API latency spikes. A failed update leaves diagnostics in the `errors` field; fix the root cause before retrying.

## Node upgrades after the plane

Nodes never ride the control plane job.

**Managed node groups** use rolling updates: launch nodes on the target AMI and Kubernetes version, cordon old nodes, drain workloads, terminate old instances. PodDisruptionBudgets from part 18 and Karpenter disruption budgets from part 49 still apply.

```bash rail=nodegroup-update
aws eks update-nodegroup-version --cluster-name k8s-from-zero --nodegroup-name apps --kubernetes-version 1.36
aws eks describe-nodegroup --cluster-name k8s-from-zero --nodegroup-name apps --query 'nodegroup.{status:status,version:version,releaseVersion:releaseVersion}'
kubectl get nodes -o custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion,AMI:.status.nodeInfo.osImage
```

Keep at least one **system** node group outside Karpenter for platform Pods when your policy requires stable on-demand capacity. Refresh that group before worker pools so DNS and the Karpenter controller stay healthy while workers roll.

**Karpenter** nodes refresh when new NodeClaims use an `EC2NodeClass` that points at a newer EKS optimized AMI alias after you bump the plane. Consolidation and drains from part 49 replace instances; you may also roll deliberately by bumping the alias.

**Fargate** does not upgrade kubelet in place. Delete Pods or roll Deployments so replacements schedule on Fargate infrastructure with the plane's kubelet.

**Certificate authorities** rotate on a long calendar. After activation, refresh kubeconfigs with `aws eks update-kubeconfig` and grep infrastructure repos for hard-coded CA bundles.

```bash rail=ca-status
aws eks describe-cluster --name k8s-from-zero --query 'cluster.certificateAuthority.data' --output text | wc -c
kubectl config view --minify -o jsonpath='{.clusters[0].cluster.certificate-authority-data}' | wc -c
```

## Extended support and cost

Extended support carries a **higher per-cluster hourly** charge on top of the standard control plane price. Exact dollars belong on the [Amazon EKS pricing page](https://aws.amazon.com/eks/pricing/). Finance teams often model hours in extended times cluster count, not only EC2 spend.

Reasons teams briefly stay on extended include a vendor matrix lagging one minor or a regulatory freeze. Reasons to leave early include predictable cost, access to new platform features, and avoiding surprise auto-upgrades. If you disable extended support intentionally, document who owns the automatic upgrade timeline.

```bash rail=support-calendar
aws eks describe-cluster-versions --query 'clusterVersions[?status==`STANDARD_SUPPORT`].{version:clusterVersion,status:status,endStd:endOfStandardSupportDate}' --output table
aws eks describe-cluster-versions --query 'clusterVersions[?status==`EXTENDED_SUPPORT`].{version:clusterVersion,endExt:endOfExtendedSupportDate}' --output table
```

Store the table in your wiki with today's date. Re-run quarterly or when AWS posts a new Kubernetes version article. Turn on Cost and Usage Reports with split cost allocation for Amazon EKS where your organization allows, so control plane surcharges stay visible beside EC2 worker cost.

## Managed add-ons

**EKS add-ons** package operational software AWS tests against each Kubernetes minor: VPC CNI, kube-proxy, CoreDNS, metrics-server, CSI drivers, the CloudWatch observability bundle, and others. After the plane reaches `Successful`:

1. `aws eks describe-addon-versions --kubernetes-version <plane>` for each installed add-on.
2. Update with `aws eks update-addon`, choosing `resolve-conflicts` (`OVERWRITE` or `PRESERVE`) to match GitOps expectations.
3. Confirm `addon.status` is `ACTIVE` and Pods in `kube-system` are ready.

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

Update order that usually fails least: VPC CNI, kube-proxy, CoreDNS, CSI drivers, then observability. Pin versions in Git for production instead of relying on `LATEST`. Self-managed Helm charts (AWS Load Balancer Controller, ADOT) still need the same compatibility matrix checks against the new plane minor.

## Observability: Container Insights and AMP

Operations without metrics during upgrades are guesswork. **Container Insights** for EKS aggregates node, Pod, and cluster metrics in CloudWatch. Install the **amazon-cloudwatch-observability** EKS add-on (or the documented agent path), then confirm node CPU, memory pressure, and Pod restart counts stream while nodes roll.

![Metrics flow from kubelets and cAdvisor through the CloudWatch agent or Prometheus scrapers to dashboards, alarms and AMP workspaces.](/diagrams/k8s-from-zero-50-eks-operations/observability-stack.svg)

```bash rail=insights-pods
kubectl get ns amazon-cloudwatch 2>/dev/null
kubectl -n amazon-cloudwatch get pods -o wide
kubectl -n amazon-cloudwatch get daemonsets
```

| Signal | Where | Why |
|---|---|---|
| API server 5xx rate | Container Insights | Bad webhook or APF during upgrades |
| Pod restart rate | CloudWatch or AMP | Crash loops on new kubelet |
| Node not ready | Prometheus or Insights | Stuck CNI or skew |
| Extended support spend | Cost Explorer EKS split | Budget surprise before calendar end |

**Amazon Managed Service for Prometheus (AMP)** is a Prometheus-compatible remote storage and query tier. Typical EKS patterns install ADOT or a Prometheus agent, scrape kubelet and node metrics, and `remote_write` to AMP.

```bash rail=amp-workspace
aws amp list-workspaces --region us-east-1
aws amp create-workspace --alias k8s-from-zero-ops --region us-east-1
```

After Karpenter replaces a node, new instances must pass the same IRSA or Pod Identity role from part 47 for agents. If metrics flatline mid-upgrade while nodes look healthy, compare the agent ServiceAccount annotation to the live role trust policy.

## Try it: inspect upgrade path (read-only)

On a workbook cluster, run inventory without mutating production. Re-use the support calendar commands above, then list add-on versions and confirm Container Insights agents are present. Export a baseline dashboard JSON before the first production bump so you can compare restart rates afterward.

## Change windows and dry-run checklist

1. Freeze GitOps applications except the upgrade PR.
2. Snapshot StatefulSets with PVCs from part 48.
3. Bump control plane; wait `Successful`.
4. Refresh node AMIs or Karpenter `EC2NodeClass` AMI aliases.
5. Update add-ons in dependency order.
6. Run smoke tests on Ingress from part 46 and identity checks from part 47.

| Step | Check |
|---|---|
| APIs removed | Manifests and conversion dry runs |
| CRDs | Operator compatibility matrices |
| CSI | Snapshot controller matches driver |
| Ingress | AWS Load Balancer Controller release notes |
| Observability | Baseline dashboard exported |
| Cost | Extended support end date on calendar |

## When it goes wrong

| Symptom | Likely cause | What to do |
|---|---|---|
| Addon update failed after plane bump | Incompatible `addonVersion` | Roll the add-on back one version with `update-addon` |
| Nodes on old kubelet | Node group or Karpenter AMI not refreshed | Cordon, drain, roll or expire nodes |
| Metrics gap mid-upgrade | Agent DaemonSet or IAM on new nodes | Check Insights Pods and role trust |
| Plane Failed | Webhook or dependency blocked update | Read `describe-update` errors; fix; retry one minor |
| Stuck on extended cost | Policy EXTENDED past calendar | Plan plane bump before end of extended |

**Compliance freeze:** document the end of extended date and the owner who will approve the forced bump. **GitOps owns add-on versions:** commit desired `addonVersion` strings and use `PRESERVE` when ConfigMap edits must survive. **Multi-cluster fleet:** upgrade canaries first; never bump every Region in the same window without a rollback owner.

## Cheat sheet

| Task | Command |
|---|---|
| Support calendar | `aws eks describe-cluster-versions` |
| Upgrade policy | `aws eks describe-cluster --query 'cluster.upgradePolicy'` |
| Start plane bump | `aws eks update-cluster-version --kubernetes-version <minor>` |
| Poll update | `aws eks describe-update --update-id <id>` |
| Node group roll | `aws eks update-nodegroup-version` |
| Add-on versions | `aws eks describe-addon-versions --kubernetes-version <minor>` |
| Insights agents | `kubectl -n amazon-cloudwatch get pods` |

## Recap

Upgrade **control plane**, then **nodes**, then **add-ons**. Watch the **26-month support window** (14 months standard plus 12 months extended) and exit extended support before cost spikes or automatic bumps. In-place plane upgrades can roll back within **seven days** when the previous minor is still supported and policy allows. **Container Insights** and **AMP** give signals to trust during change windows. Managed node groups and Karpenter both need an AMI or kubelet plan that respects skew. Fargate needs rolling restarts. CA rotation and observability permissions belong in the same runbook as the version bump.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Amazon EKS User Guide](https://docs.aws.amazon.com/eks/latest/userguide/), and Amazon CloudWatch documentation cited above. Amazon Web Services, AWS, and Amazon EKS are trademarks of Amazon.com, Inc. or its affiliates. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or Amazon Web Services.*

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
