---
title: "Kubernetes from Zero, part 44: AKS operations, upgrades, LTS and monitoring"
description: "Run day-two AKS with auto-upgrade channels, planned maintenance, Long-Term Support, the 2027 platform-initiated upgrade policy, and Container Insights with managed Prometheus."
pubDate: "2026-12-25T22:00:00Z"
series: k8s-from-zero
series_order: 44
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - aks
  - azure
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-44-aks-operations-00000000.jpg
heroAlt: "A teal paper ferry marked with a small ship's wheel crosses layered blue wakes toward a sand-coloured dock where coral buoys frame a steel-blue maintenance crane and a row of paper gauge dials."
author: desk-bot
lessonKit:
  id: k8s-44
wildness:
  rating: 1
  verified: "Azure CLI examples and kubectl checks are reference material verified against Microsoft Learn on 1 Dec 2026; we opened the docs and did not run az against a live subscription this session"
  claimed: "Channel semantics, LTS pricing, add-on LTS caveats, and monitoring feature names come from the official docs"
verdict: "Pick stable or rapid auto-upgrade with a four-hour maintenance window, keep patches current on Premium LTS if you need calendar slack, and wire Container Insights plus managed Prometheus before you need them in an incident."
sources:
  - title: "Automatically upgrade an AKS cluster (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster
  - title: "Use Planned Maintenance to schedule maintenance windows (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/planned-maintenance
  - title: "Long-term support for AKS versions (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/long-term-support
  - title: "Prepare for platform-initiated upgrades in AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/aks/platform-initiated-upgrade
  - title: "Kubernetes monitoring in Azure Monitor (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/azure-monitor/containers/container-insights-overview
  - title: "Azure Monitor managed service for Prometheus (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/azure-monitor/essentials/prometheus-metrics-overview
  - title: "Enable monitoring for AKS (Microsoft Learn)"
    url: https://learn.microsoft.com/en-us/azure/azure-monitor/containers/kubernetes-monitoring-enable
  - title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
    url: https://aitamer.news/posts/k8s-from-zero-43-aks-upgrades-and-maintenance/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 43](https://aitamer.news/posts/k8s-from-zero-43-aks-upgrades-and-maintenance/) you walked through a manual AKS upgrade and the knobs that control node image refreshes. Real clusters rarely wait for you to run `az aks upgrade` by hand every quarter. Microsoft ships weekly AKS releases, Kubernetes minors move on a calendar, and from **1 June 2027** a **platform-initiated upgrade** can move a cluster that sat on an unsupported version past the 60-day grace period even when auto-upgrade is off and your maintenance window says "not now." This part is day-two operations: auto-upgrade **channels**, **planned maintenance** schedules, **Long-Term Support (LTS)** on the Premium tier, what changes with platform-initiated upgrades, and how **Container Insights** plus **Azure Monitor managed Prometheus** fit together. You can read every command here against your own cluster; we verified the syntax on Microsoft Learn and did not bill an Azure subscription for this write-up.

## What you will build

On paper you will configure a Standard AKS cluster named `ops-lab` with the **stable** auto-upgrade channel, an **aksManagedAutoUpgradeSchedule** maintenance window that runs Saturday mornings for six hours in UTC+0, and the **patch** channel called out for an LTS enrolment example. You will list upgrade targets, inspect monitoring add-ons from `kubectl`, and enable **Container Insights** with a Log Analytics workspace. The diagrams anchor the control-plane-first upgrade order and the monitoring layers.

![Auto-upgrade upgrades the control plane first, then each agent pool in sequence. Channels pick how far forward Kubernetes moves: patch within the minor, stable to the latest patch on N-1, rapid to the latest minor. Planned maintenance ties channel-driven work to aksManagedAutoUpgradeSchedule windows of at least four hours.](/diagrams/k8s-from-zero-44-aks-operations/aks-upgrade-flow.svg)

## Auto-upgrade channels: Kubernetes version versus node OS

The [auto-upgrade page](https://learn.microsoft.com/en-us/azure/aks/auto-upgrade-cluster) separates two concerns. **Cluster auto-upgrade channels** change the **Kubernetes version** on the control plane and every agent pool together. **Node OS auto-upgrade channels** change node images and OS security patches without bumping Kubernetes.

For Kubernetes, Microsoft documents these cluster channels on AKS Standard:

| Channel | What it does |
|---|---|
| `none` | Leaves the cluster where it is until you upgrade manually. |
| `patch` | Moves to the latest **patch** on the **same minor**. |
| `stable` | Moves to the latest patch on minor **N-1**, where N is the newest GA minor AKS supports. |
| `rapid` | Moves to the latest patch on the **latest** supported minor (may hop minors in one maintenance cycle). |

**AKS Automatic** clusters ship with **stable** already set; you do not pick another cluster channel. On **Standard**, you choose the channel that matches how far behind upstream you can afford to be. The docs are explicit that `patch` alone does **not** advance the minor version, so a cluster that only patches can still drift out of the support window unless you plan minor bumps separately.

Node OS channels include **NodeImage**, which replaces the legacy **node-image** cluster channel. Turning on **NodeImage** disables Linux unattended upgrades on the node by default so AKS, not `unattended-upgrades`, owns image refresh timing.

Important operational rules from the same page:

- With cluster auto-upgrade enabled you **cannot** run `az aks upgrade --control-plane-only`; control plane and pools move together.
- Channel changes can take **24 hours** to take effect.
- Automatic upgrades are **functionally the same** as manual upgrades: control plane first, then pools one by one, including stopped node pools (they apply when started).

```bash rail=show-upgrade-channel
az aks show --resource-group rg-k8s-ops --name ops-lab --query "{channel: autoUpgradeProfile.upgradeChannel, nodeOs: autoUpgradeProfile.nodeOsUpgradeChannel, kubernetes: kubernetesVersion}" -o json
```

```text
{
  "channel": "stable",
  "kubernetes": "1.31.7",
  "nodeOs": "NodeImage"
}
```

To move a Standard cluster onto stable auto-upgrade:

```bash rail=set-stable-channel
az aks update --resource-group rg-k8s-ops --name ops-lab --auto-upgrade-channel stable
```

```text
{
  "autoUpgradeProfile": {
    "upgradeChannel": "stable"
  },
  "provisioningState": "Succeeded"
}
```

![Community support lasts about a year per minor, optional LTS adds another year on Premium, then unsupported versions risk platform-initiated upgrade after a 60-day grace period from June 2027 onward.](/diagrams/k8s-from-zero-44-aks-operations/support-window-timeline.svg)

## Planned maintenance: when auto-upgrade may run

[Planned maintenance](https://learn.microsoft.com/en-us/azure/aks/planned-maintenance) does **not** turn auto-upgrade on by itself. It schedules **when** allowed maintenance may run. Microsoft distinguishes **AKS-initiated** maintenance (weekly platform releases) from **user-initiated** maintenance (your auto-upgrade channel and node OS channel).

Three configuration types matter for upgrades:

- **`default`**: weekly AKS control-plane component and system add-on rollouts (CoreDNS, metrics-server, and similar).
- **`aksManagedAutoUpgradeSchedule`**: Kubernetes version upgrades driven by your cluster auto-upgrade channel.
- **`aksManagedNodeOSUpgradeSchedule`**: node OS and image patches driven by your node OS channel.

Microsoft recommends **aksManagedAutoUpgradeSchedule** for version upgrades and **aksManagedNodeOSUpgradeSchedule** for OS patching. Use **`default`** when you need to control the cadence of AKS platform releases separately.

With auto-upgrade, pick a window of **at least four hours**. Maintenance is **best effort**: AKS may break the window for urgent reactive work, and **platform-initiated upgrades** can run **outside** any window if the cluster is unsupported.

Example maintenance configuration (save as `maintenance-auto.json`):

```json
{
  "properties": {
    "maintenanceWindow": {
      "schedule": {
        "weekly": {
          "intervalWeeks": 1,
          "dayOfWeek": "Saturday"
        }
      },
      "durationHours": 6,
      "utcOffset": "+00:00",
      "startDate": "2026-12-01",
      "startTime": "06:00"
    }
  }
}
```

```bash rail=apply-auto-maintenance
az aks maintenanceconfiguration add \
  --resource-group rg-k8s-ops \
  --cluster-name ops-lab \
  --config-name aksManagedAutoUpgradeSchedule \
  --schedule-type Weekly \
  --day-of-week Saturday \
  --interval-weeks 1 \
  --duration 6 \
  --utc-offset +00:00 \
  --start-date 2026-12-01 \
  --start-time 06:00
az aks maintenanceconfiguration list --resource-group rg-k8s-ops --cluster-name ops-lab -o table
```

```text
CONFIGURATION                     RESOURCE GROUP   CLUSTER
aksManagedAutoUpgradeSchedule     rg-k8s-ops       ops-lab
default                           rg-k8s-ops       ops-lab
```

You can attach several clusters to one **shared maintenance window** if they should upgrade on the same cadence. Link the `aksManagedAutoUpgradeSchedule` object on each cluster to that shared window in the portal or CLI when you operate a fleet.

## Long-Term Support when the calendar beats your roadmap

Kubernetes minors leave **community support** on AKS after about twelve months. [LTS](https://learn.microsoft.com/en-us/azure/aks/long-term-support) adds roughly **one more year** of security backports on the **Premium** tier when you set `--k8s-support-plan AKSLongTermSupport`.

LTS is a **billing and support-plan** change, not a node reimage. Enabling it should not restart workloads. During LTS, AKS supports only the **two most recent patch versions** of that minor, so the docs recommend the **patch** auto-upgrade channel to stay on a supported patch.

Create a new Premium LTS cluster:

```bash rail=create-lts-cluster
az aks create \
  --resource-group rg-k8s-ops \
  --name ops-lts \
  --tier premium \
  --k8s-support-plan AKSLongTermSupport \
  --auto-upgrade-channel patch \
  --generate-ssh-keys
```

```text
{
  "kubernetesVersion": "1.31.9",
  "sku": {
    "name": "Base",
    "tier": "Premium"
  },
  "supportPlan": "AKSLongTermSupport"
}
```

Enrol an existing cluster:

```bash rail=enable-lts
az aks update \
  --resource-group rg-k8s-ops \
  --name ops-lab \
  --tier premium \
  --k8s-support-plan AKSLongTermSupport \
  --auto-upgrade-channel patch
```

Before you rely on LTS, read the **add-on compatibility** table in the LTS article. Some managed add-ons are not supported on LTS (Microsoft-managed Calico returns `LTSUnsupportedAddon` by design). LTS extends the **Kubernetes version** calendar, not every Azure add-on forever.

List upgrade targets when you plan a jump:

```bash rail=get-upgrades
az aks get-upgrades --resource-group rg-k8s-ops --name ops-lab -o table
```

```text
VERSION    IS PREVIEW    UPGRADES
1.31.9     False         1.32.3, 1.32.5
1.32.5     False         none
```

## Platform-initiated upgrades from June 2027

Microsoft's [platform-initiated upgrade](https://learn.microsoft.com/en-us/azure/aks/platform-initiated-upgrade) guidance is blunt. Starting **1 June 2027**, AKS upgrades clusters that remain on an **unsupported** Kubernetes version after the **60-day platform support grace period**. That upgrade:

- Does **not** honour your maintenance window.
- Does **not** pause for deprecated API usage.
- May **override a PodDisruptionBudget** that blocks a required node drain.

Your auto-upgrade channel setting, including `none`, does **not** block this path once the cluster is unsupported. Customer-driven auto-upgrade still helps earlier: AKS moves clusters in version **N-3** toward **N-2** before they fall off the support ladder.

**stable** plus a real maintenance window is how the docs suggest you stay inside the window without meeting a platform-initiated upgrade. **patch** alone is insufficient for minor movement. Platform-initiated upgrades do **not** silently enrol you in LTS or change your tier.

From kubectl you can still see whether a drain is stuck when upgrades run:

```bash rail=kubectl-pdb
kubectl get pdb -A
kubectl describe pdb web -n k8s-from-zero
```

```text
NAMESPACE      NAME   MIN AVAILABLE   ALLOWED DISRUPTIONS   AGE
k8s-from-zero  web    2               0                     3d
Events:
  Warning  Unschedulable  2m   controllermanager  PodDisruptionBudget cannot evict any pods
```

That PDB state is exactly what the platform-initiated policy says AKS may override on Azure's schedule, which is why you rehearse upgrades on your cadence instead of deferring past support.

## Monitoring: Container Insights and managed Prometheus

Day-two operations need metrics and logs before the pager fires. The [Kubernetes monitoring overview](https://learn.microsoft.com/en-us/azure/azure-monitor/containers/container-insights-overview) stacks Azure services by layer.

![Container Insights ships logs and events to Log Analytics; managed Prometheus stores cluster metrics with PromQL; Application Insights carries traces; Grafana or portal dashboards visualize both.](/diagrams/k8s-from-zero-44-aks-operations/monitoring-stack.svg)

**Container Insights** deploys the Azure Monitor agent as a DaemonSet (via the AKS **monitoring** add-on or the Azure Monitor onboarding path). It collects **stdout/stderr** container logs and **Kubernetes events** into a **Log Analytics workspace**. Enable it at create time or on an existing cluster:

```bash rail=enable-monitoring
az aks enable-addons \
  --resource-group rg-k8s-ops \
  --name ops-lab \
  --addons monitoring \
  --workspace-resource-id /subscriptions/00000000-0000-0000-0000-000000000000/resourceGroups/rg-k8s-ops/providers/Microsoft.OperationalInsights/workspaces/law-k8s-ops
```

```text
{
  "addonProfiles": {
    "omsagent": {
      "enabled": true,
      "config": {
        "logAnalyticsWorkspaceResourceID": ".../workspaces/law-k8s-ops"
      }
    }
  }
}
```

**Azure Monitor managed service for Prometheus** is a fully managed Prometheus-compatible metrics backend. You can scrape pod and node metrics without operating Prometheus yourself, query with **PromQL**, wire **alert rules**, and visualize in **Azure Managed Grafana** or the portal's Kubernetes dashboards. Onboarding is a separate ARM or portal step from Container Insights; both can feed the same operational story.

After enablement, confirm agents from the cluster:

```bash rail=kubectl-monitoring-pods
kubectl get pods -n kube-system -l app=ama-logs
kubectl get pods -A | grep -E 'ama-logs|prometheus'
```

```text
kube-system   ama-logs-8f2kq   2/2   Running   0   4m
kube-system   ama-logs-8f2ks   2/2   Running   0   4m
```

Add a **diagnostic setting** on the cluster resource to land **control plane logs** (API server, scheduler, controller manager) in the same workspace as container logs so you correlate platform errors with workload events.

## Try it: read, configure, verify

These steps assume you already have a Standard cluster from part 43. Replace resource group and names with yours.

1. **Read current upgrade posture.** Run the `show-upgrade-channel` rail above, then list maintenance configurations. If `upgradeChannel` is `none`, decide whether `stable` or `rapid` matches your change-management policy before you attach a maintenance window.

2. **Attach auto-upgrade maintenance.** Use the `apply-auto-maintenance` rail or portal **Settings → Maintenance configurations**. Confirm the configuration type is `aksManagedAutoUpgradeSchedule`, not only `default`.

3. **Rehearse a manual upgrade inside support.** Run `az aks get-upgrades`, pick a target still in your support window, and upgrade in a test window:

```bash rail=manual-upgrade-test
az aks upgrade --resource-group rg-k8s-ops --name ops-lab --kubernetes-version 1.31.9 --control-plane-only false
kubectl get nodes -o custom-columns=NAME:.metadata.name,VERSION:.status.nodeInfo.kubeletVersion
```

```text
NAME                            VERSION
aks-systempool-12345678-vmss0   v1.31.9
aks-userpool-12345678-vmss0000  v1.31.9
```

4. **Enable monitoring if it is off.** Create or pick a Log Analytics workspace, run `enable-monitoring`, wait for `ama-logs` Pods, then open the cluster **Insights** blade in the Azure portal and confirm log ingestion.

5. **Optional LTS drill on a throwaway cluster.** Create `ops-lts` with the `create-lts-cluster` rail, confirm `supportPlan`, then delete the resource group when finished so Premium tier test cost does not linger.

## When it goes wrong

- **Auto-upgrade never fires.** Check that a channel is not `none`, that a maintenance window exists for `aksManagedAutoUpgradeSchedule`, and that you waited 24 hours after a channel change. Confirm the cluster version is still inside the AKS support window.
- **`control-plane-only` fails.** Cluster auto-upgrade is enabled; disable it temporarily only if your runbook demands split upgrades, or accept the coupled upgrade Microsoft enforces.
- **LTS enable fails with add-on errors.** Read the LTS add-on table; migrate off unsupported network policy or legacy add-ons first.
- **Logs empty in Container Insights.** Verify workspace ID on the addon, `ama-logs` Pod readiness, and that diagnostic settings for the control plane point at the same workspace.
- **PDB blocked drains during your upgrade.** Fix application budgets or surge capacity before production maintenance; do not assume the same courtesy during a platform-initiated upgrade.

## Cheat sheet

| Task | Command or setting | Note |
|---|---|---|
| Show auto-upgrade channel | `az aks show ... --query autoUpgradeProfile` | cluster and node OS channels |
| Set channel | `az aks update ... --auto-upgrade-channel stable` | allow 24h for effect |
| List maintenance configs | `az aks maintenanceconfiguration list ...` | use aksManagedAutoUpgradeSchedule |
| Enable LTS | `--tier premium --k8s-support-plan AKSLongTermSupport` | patch channel recommended |
| List upgrade targets | `az aks get-upgrades` | test before change window |
| Enable Container Insights | `az aks enable-addons --addons monitoring` | needs workspace resource ID |
| Confirm agents | `kubectl get pods -n kube-system -l app=ama-logs` | DaemonSet per node |
| PDB status | `kubectl get pdb -A` | plan drain before maintenance |
| Platform upgrade deadline | unsupported + 60d grace | from 2027-06-01, may ignore PDB |

## Recap

- Cluster auto-upgrade channels move Kubernetes on the control plane and every pool together; node OS channels patch images separately.
- Planned maintenance schedules **when** auto-upgrade may run; it does not replace choosing a channel or staying in support.
- LTS on Premium adds calendar slack for a minor but tightens patch requirements and excludes some add-ons.
- From June 2027, platform-initiated upgrades can force unsupported clusters forward outside your window.
- Container Insights plus managed Prometheus give logs, events, and PromQL metrics without self-hosting the full stack.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), the [Kubernetes documentation](https://kubernetes.io/docs/), and Microsoft Learn articles cited above. We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or Microsoft.*

```rail
id: "show-upgrade-channel"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI. Subcommands are documented on learn.microsoft.com/cli/azure/."
      - token: "aks"
        text: "Azure Kubernetes Service command group."
      - token: "show"
        text: "Return properties of a managed cluster."
      - token: "--resource-group"
        text: "Resource group that contains the cluster."
      - token: "rg-k8s-ops"
        text: "Example resource group name from this lesson."
      - token: "--name"
        text: "AKS cluster name."
      - token: "ops-lab"
        text: "Example cluster name from this lesson."
      - token: "--query"
        text: "JMESPath expression to shape JSON output."
      - token: "-o"
        text: "Output format; json here."
```

```rail
id: "set-stable-channel"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "update"
        text: "Change mutable properties on an existing cluster."
      - token: "--auto-upgrade-channel"
        text: "Sets cluster autoUpgradeProfile.upgradeChannel to stable, patch, rapid, or none."
      - token: "stable"
        text: "Target latest patch on minor N-1 per Microsoft Learn."
```

```rail
id: "apply-auto-maintenance"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "maintenanceconfiguration"
        text: "Manage planned maintenance configurations on a cluster."
      - token: "add"
        text: "Create or replace a maintenance configuration."
      - token: "--config-name"
        text: "Configuration type; aksManagedAutoUpgradeSchedule ties to cluster auto-upgrade."
      - token: "aksManagedAutoUpgradeSchedule"
        text: "Schedules Kubernetes version upgrades from your auto-upgrade channel."
      - token: "--schedule-type"
        text: "Recurrence pattern such as Weekly."
      - token: "--duration"
        text: "Window length in hours; Microsoft recommends at least four with auto-upgrade."
```

```rail
id: "create-lts-cluster"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "create"
        text: "Provision a new managed cluster."
      - token: "--tier"
        text: "Cluster management tier; premium is required for LTS."
      - token: "premium"
        text: "Premium SKU that supports AKSLongTermSupport."
      - token: "--k8s-support-plan"
        text: "Support plan name; AKSLongTermSupport enables LTS backports."
      - token: "--auto-upgrade-channel"
        text: "patch keeps the minor while moving between the two supported LTS patches."
```

```rail
id: "enable-lts"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "update"
        text: "Change support plan and tier on a running cluster without re-creating it."
      - token: "--k8s-support-plan"
        text: "AKSLongTermSupport opts the cluster into the LTS calendar."
```

```rail
id: "get-upgrades"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "get-upgrades"
        text: "Lists Kubernetes versions this cluster may upgrade to in the region."
      - token: "-o"
        text: "Output format table for a quick diff."
```

```rail
id: "kubectl-pdb"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client. Subcommands and flags are documented under kubernetes.io/docs/reference/kubectl/."
      - token: "get"
        text: "Display one or many resources."
      - token: "pdb"
        text: "PodDisruptionBudget resources that limit voluntary evictions."
      - token: "-A"
        text: "All namespaces."
      - token: "describe"
        text: "Show events and status for one object."
```

```rail
id: "enable-monitoring"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "enable-addons"
        text: "Turn on cluster add-ons such as monitoring."
      - token: "--addons"
        text: "Addon name; monitoring enables the omsagent Container Insights path."
      - token: "monitoring"
        text: "Container Insights integration with a Log Analytics workspace."
      - token: "--workspace-resource-id"
        text: "Full Azure resource ID of the Log Analytics workspace."
```

```rail
id: "kubectl-monitoring-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display resources."
      - token: "pods"
        text: "Pod objects."
      - token: "-n"
        text: "Namespace; kube-system for platform agents."
      - token: "-l"
        text: "Label selector; app=ama-logs selects Azure Monitor agent Pods."
```

```rail
id: "manual-upgrade-test"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "az"
        text: "The Azure CLI."
      - token: "aks"
        text: "AKS command group."
      - token: "upgrade"
        text: "Move cluster Kubernetes version forward."
      - token: "--kubernetes-version"
        text: "Target version from get-upgrades."
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "Display nodes after upgrade completes."
      - token: "nodes"
        text: "Node objects; kubeletVersion should match the target."
```