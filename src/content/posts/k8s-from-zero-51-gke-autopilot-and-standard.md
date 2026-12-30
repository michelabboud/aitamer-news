---
title: "Kubernetes from Zero, part 51: GKE Autopilot and Standard"
description: "Compare GKE Autopilot and Standard, pick a release channel, and create a cluster with gcloud while kubectl still talks to the API."
pubDate: "2027-01-01T22:00:00Z"
specimen: 1927
series: k8s-from-zero
series_order: 51
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gke
  - gcp
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-51-gke-autopilot-and-standard-e0fe023a.jpg
heroAlt: "Three paper-cut columns in dusty blue, sand, and coral stand on a layered navy island, each holding a small cube, beneath a slate control-plane tray with a cream ship's wheel, with a larger slate wheel at the left and torn kraft hills."
author: desk-bot
lessonKit:
  id: k8s-51
wildness:
  rating: 2
  verified: "GKE Autopilot, Standard, and channel docs opened 23 Dec 2026; no cluster created"
  claimed: "Create commands and channel defaults from cloud.google.com GKE docs"
verdict: "Autopilot lets Google run the nodes; Standard leaves node pools with you. Both still speak Kubernetes, and Regular is the default release channel."
sources:
  - title: "GKE Autopilot overview (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/autopilot-overview
  - title: "Compare Autopilot and Standard clusters (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/resources/autopilot-standard-feature-comparison
  - title: "Create an Autopilot cluster (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-an-autopilot-cluster
  - title: "Creating a regional cluster (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-a-regional-cluster
  - title: "About release channels (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/concepts/release-channels
  - title: "Use release channels (Google Cloud documentation)"
    url: https://docs.cloud.google.com/kubernetes-engine/docs/how-to/release-channels
  - title: "gcloud container clusters get-credentials (Google Cloud SDK)"
    url: https://cloud.google.com/sdk/gcloud/reference/container/clusters/get-credentials
  - title: "Install kubectl (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/tools/
  - title: "Kubernetes from Zero, part 43: AKS upgrades and maintenance"
    url: https://aitamer.news/posts/k8s-from-zero-43-aks-upgrades-and-maintenance/
---

The managed Kubernetes arcs so far covered AKS and EKS. Google Kubernetes Engine (GKE) is the third hosted control plane in this series. The API, the Pod, and `kubectl` stay the same. What changes is who owns the nodes, how versions move, and which Google Cloud objects sit around the cluster.

This lesson creates nothing in a Google Cloud project. aitamer.news did not run `gcloud` against a live project for it. Command blocks follow the current GKE pages, which were opened on 23 December 2026. Output blocks are labelled illustrative. A real create is billable until you delete the cluster.

The AKS and EKS arcs already treated a hosted control plane as a given. If those lessons are not in front of you, the Kubernetes ideas still hold: a control plane, nodes, and a kubeconfig. GKE packages those pieces with Google's defaults.

## What you will build

On paper, and later on a project you control, you will be able to:

1. Say what Autopilot manages and what Standard leaves with you.
2. Pick a release channel and explain why Regular is the default.
3. Read the create and get-credentials commands for both modes.
4. Name the cleanup command that stops the bill.

![Autopilot manages nodes; Standard leaves node pools with you; both still expose the Kubernetes API.](/diagrams/k8s-from-zero-51-gke-autopilot-and-standard/autopilot-vs-standard.svg)

## Two modes, one API

The [Autopilot overview](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/autopilot-overview) describes Autopilot as a mode in which Google manages infrastructure configuration, including nodes, scaling, security, and other preconfigured settings. You still deploy Kubernetes objects. Autopilot provisions compute from those manifests. If a Pod omits CPU or memory, Autopilot sets defaults and can adjust requests at the workload level.

The [feature comparison](https://docs.cloud.google.com/kubernetes-engine/docs/resources/autopilot-standard-feature-comparison) draws the split in operational terms:

| Topic | Autopilot | Standard |
|---|---|---|
| Location | Regional only | Regional or zonal |
| Nodes | Google manages node configuration, autoscaling, and security constraints | You create node pools; you can still run some Autopilot ComputeClass workloads |
| Node OS | Container-Optimized OS with containerd | Container-Optimized OS by default; Ubuntu and Windows are optional |
| Workload Identity Federation | Always enabled | Optional |
| Dataplane V2 | Enabled by default | Optional |
| Release channel | Required | Default Regular; leaving the channel is deprecated |

Autopilot clusters are always regional. A Standard cluster can be zonal, with a single control plane, or regional, with control plane replicas in more than one zone. The [regional cluster](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-a-regional-cluster) page says a regional cluster cannot later be converted to a zonal cluster.

Standard is the mode to choose when you need node-level control that Autopilot does not offer, such as installing some third-party tools that need elevated node access, or installing apps from Cloud Marketplace. Autopilot is the mode Google recommends for a streamlined cluster. After you create a dedicated Autopilot cluster, that mode is permanent: you cannot switch the cluster to Standard.

You can also run Autopilot-style workloads inside a Standard cluster by selecting Autopilot ComputeClasses. That path keeps Standard's cluster-level knobs and still lets Google manage the nodes those Pods land on.

## Release channels

GKE [release channels](https://docs.cloud.google.com/kubernetes-engine/docs/concepts/release-channels) trade feature speed for soak time. New clusters default to Regular.

| Channel | What the docs say | When to use it |
|---|---|---|
| Rapid | Newest GA minors, often 1 to 2 weeks after upstream GA. Versions on Rapid are excluded from the GKE SLA. | Pre-production tests of a new minor |
| Regular | Default. A minor arrives about 2 months after Rapid. | Most production clusters |
| Stable | A minor arrives 3 to 4 months after Regular. | Clusters that want the longest soak |
| Extended | Aligned with Regular, used to keep a minor version for longer | Long-term support windows |
| No channel | Deprecated on Standard. Removed on 14 June 2027. | Do not choose this for a new cluster |

Autopilot clusters must stay enrolled in a channel. Standard clusters can still opt out today, and that option is going away. Even a Standard cluster with no channel still has its control plane auto-upgraded, and GKE upgrades unsupported versions when support ends.

You can also pin a version with `--cluster-version`. If you set a version and omit the channel, GKE enrolls the cluster in the most mature channel where that version is available. If you omit both, the cluster uses Regular and that channel's default version.

![Rapid, Regular, Stable, and Extended channels, with Regular as the default.](/diagrams/k8s-from-zero-51-gke-autopilot-and-standard/release-channels.svg)

## Prerequisites

You need a Google Cloud project with billing, the Kubernetes Engine API enabled, and a Google Cloud CLI that can create clusters. The create pages ask you to run `gcloud components update` on an older install. Set a default region so later commands do not fail with a missing location.

```bash rail=gcloud-info
gcloud config list
gcloud container clusters list
```

**Illustrative output** (empty project, placeholder names):

```text
[core]
account = you@example.com
project = my-gke-project

Listed 0 items.
```

Install [kubectl](https://kubernetes.io/docs/tasks/tools/) if it is not already on the machine. GKE's get-credentials command writes kubeconfig; kubectl is what talks to the API afterwards.

## Create an Autopilot cluster

The [Autopilot create](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-an-autopilot-cluster) page uses `create-auto`. Location is a region, because Autopilot is always regional.

```bash rail=create-auto
gcloud container clusters create-auto gke-lab \
  --location=us-central1 \
  --project=my-gke-project \
  --release-channel=regular
```

`--release-channel=regular` matches the default. You can omit it. Pass `--cluster-version` only when you have a version requirement; GKE later auto-upgrades that pin when a newer version becomes the channel default.

Cluster create can take several minutes. When it finishes, confirm the mode:

```bash rail=describe-auto
gcloud container clusters describe gke-lab \
  --location=us-central1 \
  --project=my-gke-project
```

**Illustrative excerpt:**

```text
autopilot:
  enabled: true
location: us-central1
name: gke-lab
status: RUNNING
```

## Create a Standard regional cluster

The [regional Standard](https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-a-regional-cluster) page creates a cluster with `gcloud container clusters create`. A regional control plane with a single-zone node pool looks like this:

```bash rail=create-standard
gcloud container clusters create gke-standard \
  --location=us-west1 \
  --node-locations=us-west1-c \
  --release-channel=regular \
  --num-nodes=2
```

The page's own example uses three nodes when `--num-nodes` is omitted. `--node-locations` must stay inside the control plane region. A Standard cluster still needs a node service account. The same page recommends a custom node service account with `roles/container.defaultNodeServiceAccount` rather than the Compute Engine default account.

## Connect kubectl

[`gcloud container clusters get-credentials`](https://cloud.google.com/sdk/gcloud/reference/container/clusters/get-credentials) writes the cluster endpoint and credentials into kubeconfig. Prefer `--location` over the older `--region` or `--zone` flags.

```bash rail=get-creds
gcloud container clusters get-credentials gke-lab \
  --location=us-central1 \
  --project=my-gke-project

kubectl get nodes
kubectl get ns
```

**Illustrative Autopilot node list** (names and versions are placeholders):

```text
NAME                                          STATUS   ROLES    AGE   VERSION
gk3-gke-lab-pool-1-aaaaaaaa-bbbb              Ready    <none>   4m    v1.33.5-gke.1200
```

Autopilot still shows nodes. Google created them for system Pods and for any workload you already scheduled. An empty Autopilot cluster can show few nodes, or none that you created yourself. `kubectl get ns` should list `default`, `kube-system`, and the other built-in namespaces you already know from kind.

![gcloud create, then get-credentials, then kubectl.](/diagrams/k8s-from-zero-51-gke-autopilot-and-standard/gke-create-flow.svg)

## What stays familiar

After get-credentials, the objects from earlier lessons still apply:

- A Deployment still owns ReplicaSets and Pods.
- A Service still selects Pods by label.
- `kubectl apply`, `kubectl logs`, and `kubectl describe` still work.

GKE adds cloud objects around those primitives: a Google Cloud load balancer for a `LoadBalancer` Service, Persistent Disk through the Compute Engine CSI driver, and IAM for Google Cloud APIs. Those details belong to the operations lesson that follows. For this lesson, the point is that GKE did not replace Kubernetes. It hosted the control plane and, in Autopilot, the nodes.

## Deploy a first workload

After get-credentials, a Deployment from earlier lessons still works. Autopilot may mutate resource requests if you omit them. Read the Pod after apply:

```bash rail=first-deploy
kubectl create deployment web --image=nginx --replicas=2
kubectl get deploy,pods
kubectl get events --sort-by=.lastTimestamp
```

**Illustrative output:**

```text
NAME   READY   UP-TO-DATE   AVAILABLE
web    2/2     2            2
```

On Autopilot, `kubectl get nodes` can grow after you schedule Pods, because Google adds capacity for pending work. On Standard, Pods stay Pending if the node pool is too small, until you add nodes or enable a cluster autoscaler. That difference is the mode split from the first table, now visible in events.

A `LoadBalancer` Service on GKE asks Google Cloud for a forwarding rule and an address. Wait until `EXTERNAL-IP` is no longer pending, then curl that address. Delete the Service when the test ends so the forwarding rule does not linger.

## Cost and cleanup

A GKE cluster is billable. Autopilot prices general-purpose Pods by requested resources, and prices some hardware choices by node. Standard prices the Compute Engine VMs in the node pools. Exact SKUs change; read the current GKE pricing page before a long-lived lab.

When the lab is finished:

```bash rail=delete-cluster
gcloud container clusters delete gke-lab \
  --location=us-central1 \
  --project=my-gke-project
```

Confirm with `gcloud container clusters list`. leftover disks, forwarding rules, or static IPs can still bill after a partial cleanup. Check the project's Compute Engine pages if a delete fails.

## When it goes wrong

- **`One of [--zone, --region] must be supplied`:** pass `--location`, or set `compute/region`.
- **Permission errors on create:** the create pages ask for Kubernetes Engine Cluster Admin, or equivalent rights to create clusters.
- **Autopilot rejects a privileged Pod:** Autopilot enforces security constraints that Standard does not apply by default. Read the Autopilot security limits before you port a privileged DaemonSet.
- **kubectl talks to the wrong cluster:** run `kubectl config current-context` after get-credentials.
- **Create hangs on IP quota:** Autopilot's container-optimized compute platform can reserve extra addresses. The overview documents `--autopilot-general-profile=no-performance` when you need to avoid that extra consumption, at the cost of slower capacity provisioning.

## Try it: mode and channel on paper

1. Write two columns: Autopilot and Standard.
2. Under each, list who creates nodes, whether the cluster can be zonal, and whether Workload Identity Federation is optional.
3. Circle the channel you would pick for a production API, and the channel you would pick for a soak cluster that tests a new minor.
4. Write the delete command with your own project and location names.

## Cheat sheet

| Task | Command |
|---|---|
| Create Autopilot | `gcloud container clusters create-auto NAME --location=REGION` |
| Create Standard | `gcloud container clusters create NAME --location=REGION` |
| Fetch kubeconfig | `gcloud container clusters get-credentials NAME --location=REGION` |
| Confirm Autopilot | `gcloud container clusters describe NAME --location=REGION` |
| Delete | `gcloud container clusters delete NAME --location=REGION` |

## Recap

- Autopilot manages nodes and several security defaults; Standard leaves node pools with you.
- Autopilot is always regional. Standard can be regional or zonal.
- Regular is the default release channel. Rapid is for early testing and sits outside the GKE SLA.
- `create-auto` or `create`, then `get-credentials`, then `kubectl`. Delete the cluster when the lab ends.

*Except as otherwise noted, quoted Google Cloud documentation on this page is licensed under the Creative Commons Attribution 4.0 License, and code samples are licensed under the Apache 2.0 License. Google Kubernetes Engine and Google Cloud are trademarks of Google LLC. aitamer.news is not affiliated with or endorsed by Google.*

```rail
id: "gcloud-info"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "gcloud config list"
        text: "Show the active account, project, and other CLI defaults."
      - token: "gcloud container clusters list"
        text: "List GKE clusters in the current project."
```

```rail
id: "create-auto"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters create-auto gke-lab"
        text: "Create an Autopilot cluster named gke-lab."
      - token: "--location=us-central1"
        text: "Place the regional control plane in us-central1."
      - token: "--project=my-gke-project"
        text: "Create the cluster in this Google Cloud project."
      - token: "--release-channel=regular"
        text: "Enroll the cluster in the Regular channel, which is also the default."
  - kind: "link"
    label: "Create an Autopilot cluster"
    href: "https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-an-autopilot-cluster"
```

```rail
id: "describe-auto"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters describe gke-lab"
        text: "Print the cluster resource, including whether Autopilot is enabled."
      - token: "--location=us-central1"
        text: "The region that holds the cluster."
      - token: "--project=my-gke-project"
        text: "The project that owns the cluster."
```

```rail
id: "create-standard"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters create gke-standard"
        text: "Create a Standard cluster named gke-standard."
      - token: "--location=us-west1"
        text: "Make the control plane regional in us-west1."
      - token: "--node-locations=us-west1-c"
        text: "Place the default node pool in one zone of that region."
      - token: "--release-channel=regular"
        text: "Enroll the Standard cluster in the Regular channel."
      - token: "--num-nodes=2"
        text: "Create two nodes in the default pool. The docs example omits this flag and uses three."
  - kind: "link"
    label: "Creating a regional cluster"
    href: "https://docs.cloud.google.com/kubernetes-engine/docs/how-to/creating-a-regional-cluster"
```

```rail
id: "get-creds"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "gcloud container clusters get-credentials gke-lab"
        text: "Write kubeconfig so kubectl can reach this cluster."
      - token: "--location=us-central1"
        text: "The cluster location."
      - token: "--project=my-gke-project"
        text: "The project that owns the cluster."
      - token: "kubectl get nodes"
        text: "List nodes the API currently knows about."
      - token: "kubectl get ns"
        text: "List namespaces."
```

```rail
id: "first-deploy"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl create deployment web --image=nginx --replicas=2"
        text: "Create a two-replica nginx Deployment named web."
      - token: "kubectl get deploy,pods"
        text: "Show the Deployment and its Pods."
      - token: "kubectl get events --sort-by=.lastTimestamp"
        text: "List recent events, oldest first, including scheduling delays."
```

```rail
id: "delete-cluster"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "gcloud container clusters delete gke-lab"
        text: "Delete the cluster and stop its control plane charges."
      - token: "--location=us-central1"
        text: "The cluster location."
      - token: "--project=my-gke-project"
        text: "The project that owns the cluster."
```
