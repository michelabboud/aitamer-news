---
title: "Kubernetes from Zero, part 52: GKE identity, networking and upgrades"
description: "Use Workload Identity Federation, keep VPC-native networking, read Dataplane V2, and plan GKE control plane and node upgrades."
pubDate: "2027-01-02T22:00:00Z"
specimen: 1928
series: k8s-from-zero
series_order: 52
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gke
  - operations
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-52-gke-operations-7bd222dd.jpg
heroAlt: "A slate-blue hexagonal badge with a cream ship's wheel sits on stacked navy paper, a cream key on a kraft tag beside it, and a cream cloud holding a small tile tied with a coral cord, against torn blue waves and kraft clouds."
author: desk-bot
lessonKit:
  id: k8s-52
wildness:
  rating: 2
  verified: "GKE identity, VPC-native, Dataplane V2, upgrade docs opened 23 Dec 2026"
  claimed: "Pool name, drain limits, and upgrade order from cloud.google.com GKE docs"
verdict: "Give Pods Google Cloud access through Workload Identity Federation, keep VPC-native networking, and upgrade the control plane before the nodes."
sources:
  - title: "About Workload Identity Federation for GKE (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/workload-identity
  - title: "Authenticate to Google Cloud APIs from GKE workloads (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/how-to/workload-identity
  - title: "VPC-native clusters (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/alias-ips
  - title: "GKE Dataplane V2 (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/dataplane-v2
  - title: "Standard cluster upgrades (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades
  - title: "Autopilot cluster upgrades (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades-autopilot
  - title: "Manually upgrade a cluster (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/how-to/upgrading-a-cluster
  - title: "Kubernetes from Zero, part 51: GKE Autopilot and Standard"
    url: https://aitamer.news/posts/k8s-from-zero-51-gke-autopilot-and-standard/
  - title: "Kubernetes from Zero, part 37: scaling down the cluster"
    url: https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/
---

[Part 51](https://aitamer.news/posts/k8s-from-zero-51-gke-autopilot-and-standard/) created the cluster on paper and connected kubectl. Day-to-day GKE work is identity, networking, and upgrades. Those three decide whether a Pod can call a Google Cloud API, whether Pod IPs route inside the VPC, and whether a version bump drains workloads the way you practised on kind in [part 37](https://aitamer.news/posts/k8s-from-zero-37-scaling-down-the-cluster/).

This lesson runs no `gcloud` command against a project. The pages cited here were opened on 23 December 2026. Command output is illustrative.

## What you will build

1. A map from a Kubernetes ServiceAccount to Google Cloud APIs through Workload Identity Federation for GKE.
2. A short reading of VPC-native clusters and GKE Dataplane V2.
3. An upgrade order: control plane first, then nodes, with maintenance windows around automatic upgrades.

![A Pod uses a Kubernetes ServiceAccount; GKE maps it into the project workload pool.](/diagrams/k8s-from-zero-52-gke-operations/identity-flow.svg)

## Workload Identity Federation for GKE

Applications on GKE often need Compute Engine, Cloud Storage, or another Google Cloud API. The older pattern downloaded a service account key into a Secret. The [Workload Identity Federation overview](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/workload-identity) recommends a different path: IAM grants a Kubernetes workload access to specific APIs, and the Pod receives short-lived tokens.

GKE creates a workload identity pool named `PROJECT_ID.svc.id.goog` for the project. A Kubernetes ServiceAccount in a namespace becomes a member of that pool. You then bind IAM roles to that member. The Pod does not hold a JSON key file.

On Autopilot, Workload Identity Federation for GKE is always enabled. On Standard, enable it on the cluster first:

```bash rail=enable-wi
gcloud container clusters update gke-standard \
  --location=us-west1 \
  --workload-pool=my-gke-project.svc.id.goog
```

The [how-to](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/workload-identity) says existing node pools stay unchanged, and new node pools pick up the setting. You then enable the metadata server on the node pools that will run the workloads. After that, create a Kubernetes ServiceAccount, annotate or bind it to an IAM identity as the how-to describes, and run the Pod as that ServiceAccount.

Two names to keep apart:

- A **Kubernetes** ServiceAccount is a namespaced object that identifies processes in Pods.
- An **IAM** service account is a Google Cloud identity that can call Google Cloud APIs.

Workload Identity Federation links the first to Google Cloud permissions. It does not merge the two objects into one.

The how-to also asks you to enable the IAM Service Account Credentials API, and it lists `roles/container.admin` and `roles/iam.serviceAccountAdmin` among the roles the operator needs. If an API is not supported by Workload Identity Federation, the same page documents linking a Kubernetes ServiceAccount to IAM as an alternative.

## VPC-native clusters

[VPC-native clusters](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/alias-ips) give Pods IP addresses that route inside the VPC without custom static routes. In IPv4 and dual-stack clusters, that uses alias IP ranges. The page says VPC-native is the default network mode for new clusters.

That default matters for planning:

- Pod addresses are reserved before Pods start, which helps you avoid collisions with other VPC resources.
- Firewall rules can target Pod ranges rather than every address on the nodes.
- Some features, including network endpoint groups, work only with VPC-native clusters.

A routes-based cluster is the older alternative. New labs should stay on the VPC-native default unless a network team has a documented reason to do otherwise. Plan node, Pod, and Service ranges with the people who own the VPC. Overlapping CIDRs are expensive to unwind after create.

## Dataplane V2

[GKE Dataplane V2](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/dataplane-v2) is a dataplane built on eBPF. Packets are processed in the kernel by programs that can see Kubernetes metadata. GKE runs the Dataplane V2 controller as a DaemonSet named `anetd` in `kube-system`.

The Dataplane V2 page states:

- Dataplane V2 is enabled by default for all new Autopilot clusters.
- Kubernetes NetworkPolicy is always on in clusters that use Dataplane V2.
- Dataplane V2 can be enabled only when the cluster is created. An existing cluster cannot be upgraded onto it.
- Custom eBPF programs on those nodes are not supported, because they can interfere with GKE's programs.

The legacy GKE dataplane used Calico and iptables for NetworkPolicy. On a new Autopilot cluster you do not install a separate policy add-on. On Standard, Dataplane V2 is optional, so check the cluster description before you assume NetworkPolicy is enforced.

![VPC-native alias IPs, and Dataplane V2 with anetd.](/diagrams/k8s-from-zero-52-gke-operations/vpc-native-dataplane.svg)

## Upgrades: control plane, then nodes

GKE upgrades the control plane before the nodes. The [Standard upgrades](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades) page says a zonal cluster keeps workloads running during a control plane upgrade, while API changes wait until the upgrade finishes. A regional cluster upgrades one control plane replica at a time, so the API stays available.

On a release channel, nodes run the same GKE version as the cluster, except for a short window after the control plane moves and before the node pool upgrade starts, or after a manual control plane upgrade.

Patch upgrades of the control plane are one step. For minor version 1.33 and later, GKE can use a two-step control plane upgrade with soak time and rollback. Manual upgrades can use one step or two steps, depending on the version change.

Node upgrades recreate nodes. Surge upgrades add capacity, cordon a node, drain it, and delete it. That is the same eviction path as part 37, run by GKE rather than by your `kubectl drain`.

The [Autopilot upgrades](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/cluster-upgrades-autopilot) page adds Autopilot-specific limits:

- Automatic upgrades stay enabled. You cannot turn them off. Maintenance windows and exclusions control timing.
- Autopilot uses surge upgrades and can upgrade up to 20 nodes in a group at once.
- During drain, a PodDisruptionBudget is respected for 1 hour.
- `terminationGracePeriodSeconds` is capped at 600 seconds for most Pods, and at 25 seconds for Spot Pods.
- Pods with no workload controller are ignored during drain and are not recreated.

Standard clusters can also choose node upgrade strategies, including surge and blue-green, as the node upgrade strategy docs describe. Autopilot manages surge for you.

![Control plane upgrade, then surge, cordon, and drain.](/diagrams/k8s-from-zero-52-gke-operations/gke-upgrade-order.svg)

## Manual upgrade commands

The [manual upgrade](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/upgrading-a-cluster) page says Autopilot lets you upgrade the control plane. You cannot manually upgrade Autopilot node versions, except through declarative node version, which that page marks Preview. Standard lets you upgrade the control plane and the node pools.

List versions the cluster can move to, then upgrade the control plane:

```bash rail=upgrade-master
gcloud container clusters get-server-config --location=us-central1

gcloud container clusters upgrade gke-lab \
  --location=us-central1 \
  --master \
  --cluster-version=1.34.1-gke.100
```

The version string above is a placeholder. Use a version that `get-server-config` lists for your location and channel. After the control plane moves, Standard node pools still need their own upgrade unless auto-upgrade is doing that work.

```bash rail=upgrade-nodes
gcloud container clusters upgrade gke-standard \
  --location=us-west1 \
  --node-pool=default-pool \
  --cluster-version=1.34.1-gke.100
```

Again, the version is a placeholder. Match the node pool version to a supported target for that cluster.

## Maintenance windows

Automatic upgrades can start at any time unless you set a maintenance window. An exclusion blocks automatic upgrades in a named range, which is the tool for a sales event or a freeze. Manual upgrades are not blocked by those policies. If a window ends before an automatic upgrade finishes, GKE tries to pause and resume in the next window.

GKE can also delay upgrades when it detects a deprecated API that the next minor removes. Treat that delay as a signal to fix the manifests, not as a permanent pin.

## Read the cluster before you change it

Before an identity or upgrade change, record what the cluster already is:

```bash rail=inspect-gke
gcloud container clusters describe gke-lab --location=us-central1 \
  --format='yaml(name,location,currentMasterVersion,releaseChannel,workloadIdentityConfig,networkConfig,autopilot)'
kubectl get pdb -A
kubectl get nodes
```

**Illustrative excerpt:**

```text
currentMasterVersion: 1.33.5-gke.1200
releaseChannel:
  channel: REGULAR
workloadIdentityConfig:
  workloadPool: my-gke-project.svc.id.goog
```

The version string is a placeholder. Copy the real values into the change ticket. If `workloadPool` is empty on a Standard cluster, Workload Identity Federation is not enabled yet. If Autopilot is enabled, the pool should already be present.

`kubectl get pdb -A` is the same pre-flight as part 37. A drain during a GKE node upgrade still talks to those budgets.

## Private clusters in one paragraph

The Autopilot overview says public networking is the default: workloads can reach each other and the internet. Private nodes and authorized networks are optional. A private cluster changes how you reach the API and how nodes pull images. Do not flip those settings on a lab cluster without a network plan. This lesson stays on the public default so get-credentials keeps working from Cloud Shell or a laptop with the Google Cloud CLI.

## Try it: operations checklist

1. Write the workload identity pool name for a project you control, in the form `PROJECT_ID.svc.id.goog`.
2. Confirm whether a planned cluster is Autopilot or Standard, and whether Dataplane V2 will be on at create time.
3. List every PodDisruptionBudget that a node drain would have to honour.
4. Pick a maintenance window that matches the quiet hours of the service.

## When it goes wrong

- **Pod cannot call a Google Cloud API:** check that the Pod uses the intended Kubernetes ServiceAccount, that the cluster has the workload pool, and that IAM grants the role to that pool member.
- **NetworkPolicy has no effect:** on Standard, confirm Dataplane V2 or another policy provider is enabled. On Autopilot, Dataplane V2 is already on.
- **Upgrade stuck on drain:** a PodDisruptionBudget or a long grace period can hold eviction. Autopilot stops honouring the budget after 1 hour.
- **Cannot enable Dataplane V2 later:** create a new cluster. The feature is create-time only.
- **Node upgrade fails on quota:** surge needs spare Compute Engine quota. The Autopilot upgrade page suggests keeping instance quota from sitting above 90 percent before a large upgrade.

## Cheat sheet

| Task | Command or setting |
|---|---|
| Enable WI on Standard | `gcloud container clusters update NAME --workload-pool=PROJECT_ID.svc.id.goog` |
| Pool name | `PROJECT_ID.svc.id.goog` |
| Dataplane V2 | Default on new Autopilot; create-time only |
| Upgrade control plane | `gcloud container clusters upgrade NAME --master --cluster-version=VERSION` |
| Upgrade a Standard pool | `gcloud container clusters upgrade NAME --node-pool=POOL --cluster-version=VERSION` |

## Recap

- Workload Identity Federation for GKE gives Pods Google Cloud access without key files. Autopilot always enables it.
- VPC-native is the default network mode. Dataplane V2 is default on new Autopilot clusters and cannot be added later.
- GKE upgrades the control plane first, then nodes. Maintenance windows steer automatic upgrades. Drain still honours disruption budgets, with Autopilot time limits.

*Except as otherwise noted, quoted Google Cloud documentation on this page is licensed under the Creative Commons Attribution 4.0 License, and code samples are licensed under the Apache 2.0 License. Google Kubernetes Engine and Google Cloud are trademarks of Google LLC. aitamer.news is not affiliated with or endorsed by Google.*

```rail
id: "enable-wi"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters update gke-standard"
        text: "Change settings on an existing Standard cluster."
      - token: "--location=us-west1"
        text: "The cluster location."
      - token: "--workload-pool=my-gke-project.svc.id.goog"
        text: "Enable Workload Identity Federation with this project's pool name."
  - kind: "link"
    label: "Authenticate to Google Cloud APIs from GKE workloads"
    href: "https://docs.cloud.google.com/kubernetes-engine/docs/how-to/workload-identity"
```

```rail
id: "upgrade-master"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "gcloud container clusters get-server-config --location=us-central1"
        text: "List versions available in this location."
      - token: "gcloud container clusters upgrade gke-lab"
        text: "Start a cluster upgrade."
      - token: "--location=us-central1"
        text: "The cluster location."
      - token: "--master"
        text: "Upgrade the control plane."
      - token: "--cluster-version=1.34.1-gke.100"
        text: "Placeholder target. Use a version get-server-config lists."
```

```rail
id: "inspect-gke"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "gcloud container clusters describe gke-lab --location=us-central1"
        text: "Read the cluster resource."
      - token: "--format='yaml(name,location,currentMasterVersion,releaseChannel,workloadIdentityConfig,networkConfig,autopilot)'"
        text: "Keep the version, channel, identity pool, network, and Autopilot fields."
      - token: "kubectl get pdb -A"
        text: "List PodDisruptionBudgets that a node drain must honour."
      - token: "kubectl get nodes"
        text: "List nodes and their versions."
```

```rail
id: "upgrade-nodes"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters upgrade gke-standard"
        text: "Upgrade a Standard cluster."
      - token: "--location=us-west1"
        text: "The cluster location."
      - token: "--node-pool=default-pool"
        text: "Upgrade this node pool rather than the control plane."
      - token: "--cluster-version=1.34.1-gke.100"
        text: "Placeholder target. Match a supported version for the pool."
  - kind: "link"
    label: "Manually upgrade a cluster"
    href: "https://docs.cloud.google.com/kubernetes-engine/docs/how-to/upgrading-a-cluster"
```
