---
title: "Kubernetes from Zero, part 95: Multi-cluster"
description: "Run more than one cluster with a fleet pattern, GitOps fan-out, and a failover plan that includes data."
pubDate: "2027-02-14T22:00:00Z"
series: k8s-from-zero
series_order: 95
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - multicluster
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-95-multi-cluster-fa6a05fc.jpg
heroAlt: "A slate paper hub tray tied with cream ropes to three smaller trays, with a coral paper flag on the hub."
author: desk-bot
lessonKit:
  id: k8s-95
wildness:
  rating: 3
  verified: "kubeconfig contexts ran; Argo CD 3.6.7 CRDs applied 1 Jan 2027"
  claimed: "Argo CD v3.6.7 and Fleet v0.17.1 from project release pages"
verdict: "A second cluster is a second control plane. Fan out GitOps, and plan failover with data."
sources:
  - title: "Introduction to ApplicationSet controller (Argo CD)"
    url: https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/
  - title: "Fleet overview"
    url: https://fleet.rancher.io/
  - title: "Submariner"
    url: https://submariner.io/
  - title: "Argo CD GitHub releases"
    url: https://github.com/argoproj/argo-cd/releases
  - title: "Fleet GitHub releases"
    url: https://github.com/rancher/fleet/releases
  - title: "kubeconfig files (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/configuration/organize-cluster-access-kubeconfig/
  - title: "Argo CD v3.6.7 install manifest"
    url: https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml
---

One cluster is one control plane, one etcd, and one upgrade window. Teams add clusters for region isolation, tenant isolation, or a smaller blast radius. This lesson covers why a fleet exists, how GitOps fans out to many clusters, and what failover still needs besides a second Deployment.

`kubectl config get-contexts` ran on a kind cluster. Argo CD v3.6.7 CRDs were applied with server-side apply, and `kubectl get applications` and `kubectl get applicationsets` listed empty results. No spoke cluster, Fleet, or Submariner install ran.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**.

## What you will learn

1. Why a second cluster is a second failure domain, and what it costs.
2. How independent, hub-and-spoke, and mesh fleets differ.
3. How ApplicationSets and Fleet stamp the same desired state onto many clusters.
4. What failover needs: health checks, data, and a practised runbook.

![Clusters can stand alone, sit behind a hub, or form a mesh. Each shape trades isolation for shared control.](/diagrams/k8s-from-zero-95-multi-cluster/fleet-topologies.svg)

## Why many clusters

A zone spread inside one cluster still shares that cluster's API server and etcd. A control-plane incident, a bad CRD, or a cluster-wide admission webhook can take every namespace at once. A second cluster isolates that class of failure.

The cost is real. Each cluster needs nodes, upgrades, certificates, backups, and observability. Identity and GitOps credentials multiply. Start with a reason you can name: region, tenant, or blast radius.

List the contexts in the local kubeconfig:

```shell
kubectl config get-contexts
```

Each context points at one cluster API. A human switching context is not a fleet strategy. The fleet needs a controller that applies desired state to every registered cluster.

## Fleet shapes

Independent clusters share nothing. Each has its own GitOps or its own operators. Isolation is high. Drift is also high unless a shared repo still exists.

Hub and spoke puts GitOps on a hub. Spoke clusters register with the hub. The hub holds credentials for every spoke. Treat those kubeconfigs as high-value secrets.

A mesh adds cross-cluster networking so Pods and Services can talk across clusters. That is a different problem from GitOps fan-out. Many fleets use hub-and-spoke GitOps and add mesh only where the application needs it.

## ApplicationSets and Fleet

![A hub cluster holds Argo CD or Fleet. ApplicationSets or GitRepos stamp Applications onto spoke clusters.](/diagrams/k8s-from-zero-95-multi-cluster/hub-and-spoke-gitops.svg)

[Argo CD](https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/) is a CNCF graduated project, license Apache-2.0. The current release on 1 January 2027 is **v3.6.7**. The ApplicationSet controller ships with Argo CD. One ApplicationSet can target many clusters.

Generators include list, cluster, and git. The list generator holds a fixed set of cluster names and URLs. The cluster generator uses clusters already registered in Argo CD. The git generator reads files or folders in a repository. The controller renders the template once per parameter set and creates an Application for each.

Install Argo CD from the pinned release manifest. The ApplicationSet CRD is too large for a client-side apply, so use server-side apply:

```shell
kubectl create namespace argocd
```

```shell
kubectl apply --server-side -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml
```

List Applications and ApplicationSets in the Argo CD namespace:

```shell
kubectl get applications -n argocd
```

```shell
kubectl get applicationsets -n argocd
```

[Fleet](https://fleet.rancher.io/) manages GitOps for one cluster or many. The current release on 1 January 2027 is **v0.17.1**. It accepts raw YAML, Helm, Kustomize, or a combination. Fleet turns those sources into Helm charts and uses Helm as the deploy engine.

Both tools solve fan-out. Pick one control plane for GitOps. Running two writers against the same cluster invites drift.

## Cross-cluster networking and failover

[Submariner](https://submariner.io/) connects Pods and Services in different Kubernetes clusters. It is CNCF sandbox. It offers cross-cluster L3 connectivity, service discovery, and `subctl`. It is designed to work with different CNI plugins, including clusters with overlapping CIDRs.

GitOps can recreate Deployments on a second cluster. It cannot invent unreplicated data. Failover needs a health check, a DNS or load-balancer shift, and a data plan.

![Traffic shifts from a failed cluster to a healthy cluster. Data and DNS decide whether the shift is safe.](/diagrams/k8s-from-zero-95-multi-cluster/failover.svg)

A failover runbook names the detector, the fence for the failed cluster, the traffic shift, and the SLO check after the shift. Practise the shift before a region actually fails.

## Commands from this lesson

```shell
kubectl config get-contexts
```

```shell
kubectl create namespace argocd
```

```shell
kubectl apply --server-side -n argocd -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml
```

```shell
kubectl get applications -n argocd
```

```shell
kubectl get applicationsets -n argocd
```

## Troubleshooting

- **ApplicationSet creates no Applications.** The generator matched nothing. For a cluster generator, confirm the spoke is registered in Argo CD.
- **Spoke sync fails with unauthorized.** The hub secret for that cluster is missing or expired. Rotate the credential. Do not paste it into Git.
- **Failover brings Pods up and the app still fails.** Data did not follow. Check replication lag and the write path.
- **Two GitOps tools fight.** One Application and one Fleet Bundle own the same objects. Pick one owner.

## Recap

- A second cluster isolates control-plane failure. It also doubles operational work.
- Hub-and-spoke GitOps fans one repo out to many clusters.
- ApplicationSets and Fleet both stamp desired state. Use one writer per cluster.
- Failover needs traffic shift and data, plus a practised runbook.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "fleet-contexts"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl config get-contexts"
        text: "List kubeconfig contexts. Each context names one cluster API."
      - token: "kubectl get applicationsets -n argocd"
        text: "List ApplicationSets on the hub. Each one can stamp Applications onto spokes."
  - kind: "link"
    label: "ApplicationSet controller"
    href: "https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/"
```
