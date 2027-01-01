---
title: "Kubernetes from Zero, part 82: Crossplane and Cluster API"
description: "Crossplane builds cloud APIs from Kubernetes. Cluster API manages cluster lifecycle. Compare scope, licenses, and status."
pubDate: "2027-02-01T22:00:00Z"
series: k8s-from-zero
series_order: 82
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - crossplane
  - cluster-api
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-82-crossplane-and-cluster-api-dd1ed562.jpg
heroAlt: "A slate paper control desk with a blank cream panel faces layered sand clouds, with a coral crate and a teal crate on the shore."
author: desk-bot
lessonKit:
  id: k8s-82
wildness:
  rating: 2
  verified: "Crossplane and Cluster API docs opened 25 Dec 2026; neither control plane installed"
  claimed: "Versions, licenses, and CNCF or SIG status from the cited pages"
verdict: "Crossplane exposes cloud resources as Kubernetes APIs. Cluster API manages Kubernetes cluster lifecycle from a management cluster."
sources:
  - title: "Crossplane documentation"
    url: https://docs.crossplane.io/latest/
  - title: "Composition (Crossplane)"
    url: https://docs.crossplane.io/latest/composition/
  - title: "Crossplane (CNCF)"
    url: https://www.cncf.io/projects/crossplane/
  - title: "Cluster API book"
    url: https://cluster-api.sigs.k8s.io/
  - title: "Cluster API concepts"
    url: https://cluster-api.sigs.k8s.io/user/concepts
  - title: "Crossplane v2.5.0"
    url: https://github.com/crossplane/crossplane/releases/tag/v2.5.0
  - title: "Cluster API v1.15.1"
    url: https://github.com/kubernetes-sigs/cluster-api/releases/tag/v1.15.1
---

Kubernetes already reconciles Deployments and Services. Crossplane and Cluster API apply that same control-loop idea to infrastructure. Crossplane is a control-plane framework for platform APIs, including cloud resources. Cluster API is a Kubernetes SIG Cluster Lifecycle project that manages the lifecycle of Kubernetes clusters.

aitamer.news did not install either project for this lesson. Pages were opened on 25 December 2026. Kubernetes remains **v1.38.0**.

## What you will learn

1. What Crossplane means by a control plane for cloud resources.
2. How Cluster API splits a management cluster from workload clusters.
3. What a Crossplane Composition does.
4. License, release, and CNCF or SIG standing for each project.

![Crossplane runs in a Kubernetes cluster and reconciles managed resources against cloud APIs.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/control-plane-for-cloud.svg)

## Crossplane

The [Crossplane documentation](https://docs.crossplane.io/latest/) describes Crossplane as a control plane framework for platform engineering. The docs for the current release are labelled Crossplane **v2.5**. Topics include Composition, Operations, Managed Resources, and Packages.

The [CNCF Crossplane page](https://www.cncf.io/projects/crossplane/) says Crossplane lets you build control planes without writing code, orchestrate applications and infrastructure, and define the declarative API the control plane offers. Crossplane was accepted on 25 June 2020, moved to Incubating on 14 September 2021, and graduated on 28 October 2025.

Latest release checked on 25 December 2026: **v2.5.0** (24 November 2026). License **Apache-2.0**.

A managed resource is a Kubernetes object that stands for one external thing, such as a database instance. Crossplane controllers call the provider API until the external thing matches the spec. Providers ship as packages.

## Composition

The [Composition](https://docs.crossplane.io/latest/composition/) page says Composition builds custom APIs by composing Kubernetes resources. The section lists Composite Resources, Composite Resource Definitions, Compositions, Composition Revisions, and Environment Configs.

A platform team publishes a Composite Resource Definition. Application teams create a composite resource. A Composition names the managed resources and other objects that composite resource should create. Composition Revisions keep older recipes available while a new recipe rolls out.

![A composite resource selects a Composition, which creates managed resources.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/composition.svg)

## Cluster API

The [Cluster API book](https://cluster-api.sigs.k8s.io/) says Cluster API is a Kubernetes sub-project that provides declarative APIs and tooling to provision, upgrade, and operate multiple Kubernetes clusters. The book opened on 25 December 2026 documents Cluster API **v1.15**.

The [concepts](https://cluster-api.sigs.k8s.io/user/concepts) page defines a management cluster as the Kubernetes cluster where Cluster API and its providers run. A Cluster custom resource represents a workload cluster. A Machine represents infrastructure that hosts a Node. MachineDeployments manage groups of Machines, similar to Deployments managing Pods. Machines are immutable: once created, they are replaced rather than edited, except for labels, annotations, and status. From Cluster API v1.12, extensions can allow in-place updates in defined cases.

Providers include infrastructure providers, control plane providers, and bootstrap providers. kubeadm is the default bootstrap provider. Managed control planes such as GKE, AKS, and EKS are listed as external control planes.

![The management cluster holds Cluster API objects. Workload clusters run applications.](/diagrams/k8s-from-zero-82-crossplane-and-cluster-api/capi-management-vs-workload.svg)

Cluster API is a Kubernetes SIG project. The CNCF landscape lists Cluster API related catalog items without a CNCF maturity field on the core project name checked on 25 December 2026. Latest release: **v1.15.1** (17 December 2026). License **Apache-2.0**.

## How the two projects differ

| Project | Main job | License | Standing on 25 Dec 2026 | Release checked |
|---|---|---|---|---|
| Crossplane | Cloud and platform APIs as Kubernetes objects | Apache-2.0 | CNCF graduated | v2.5.0 |
| Cluster API | Kubernetes cluster lifecycle | Apache-2.0 | SIG Cluster Lifecycle | v1.15.1 |

Crossplane can manage a Cluster API cluster as one more external resource if a provider exists for that path. Cluster API does not try to manage unrelated cloud databases. The Cluster API book lists managing infrastructure unrelated to running Kubernetes clusters as a non-goal.

## Try it on paper

These commands were not run here.

```shell
kubectl get compositions
kubectl get clusters.cluster.x-k8s.io
kubectl get machines
```

`compositions` lists Crossplane Composition objects. The Cluster API commands list Cluster and Machine objects on a management cluster.

## When it goes wrong

- **A managed resource stays unready.** Provider credentials, provider package health, or the external API may be failing.
- **A composite resource creates nothing.** No Composition matches, or a Composition Revision is paused.
- **Cluster API Machines never become Nodes.** Bootstrap data, infrastructure, or the control plane provider may be stuck.
- **A management cluster is also the only workload cluster.** Cluster API can run that way in a lab. Production docs treat the management cluster as a distinct control plane.

## Recap

- Crossplane builds platform APIs and reconciles managed resources against external systems.
- Composition turns one composite resource into a set of other resources.
- Cluster API uses a management cluster to create and upgrade workload clusters.
- Crossplane is CNCF graduated. Cluster API is a Kubernetes SIG project.

*aitamer.news is not affiliated with or endorsed by Crossplane, Cluster API, the CNCF, or The Linux Foundation.*

```rail
id: "list-capi"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get clusters.cluster.x-k8s.io"
        text: "List Cluster API Cluster objects on the management cluster."
      - token: "kubectl get machines"
        text: "List Machine objects that represent nodes' infrastructure."
```
