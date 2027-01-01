---
title: "Kubernetes from Zero, part 84: the Argo family"
description: "Argo CD, Rollouts, Workflows, and Events: what each project does, how they connect, and the releases checked in December 2026."
pubDate: "2027-02-03T22:00:00Z"
series: k8s-from-zero
series_order: 84
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - argo
  - gitops
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-84-argo-family-d7079714.jpg
heroAlt: "Four paper stations sit on a slate conveyor: a cream square with a blue disc, a coral square with a cream boat, stacked cards, and a yellow square with a coral triangle."
author: desk-bot
lessonKit:
  id: k8s-84
wildness:
  rating: 2
  verified: "Argo CD, Rollouts, Workflows, and Events docs opened 25 Dec 2026; no Argo component installed"
  claimed: "Versions and CNCF status from the cited pages"
verdict: "Argo CD syncs Git to clusters. Rollouts shifts traffic. Workflows runs DAGs. Events turns outside signals into those actions."
sources:
  - title: "Argo CD overview"
    url: https://argo-cd.readthedocs.io/en/stable/
  - title: "Argo Rollouts"
    url: https://argo-rollouts.readthedocs.io/en/stable/
  - title: "Argo Workflows"
    url: https://argo-workflows.readthedocs.io/en/stable/
  - title: "Argo Events"
    url: https://argoproj.github.io/argo-events/
  - title: "Argo (CNCF)"
    url: https://www.cncf.io/projects/argo/
  - title: "Argo CD v3.6.7"
    url: https://github.com/argoproj/argo-cd/releases/tag/v3.6.7
  - title: "Argo Rollouts v1.11.0"
    url: https://github.com/argoproj/argo-rollouts/releases/tag/v1.11.0
  - title: "Argo Workflows v4.1.8"
    url: https://github.com/argoproj/argo-workflows/releases/tag/v4.1.8
  - title: "Argo Events v1.9.14"
    url: https://github.com/argoproj/argo-events/releases/tag/v1.9.14
---

Argo is one CNCF graduated project with several tools. This field guide covers four of them: Argo CD, Argo Rollouts, Argo Workflows, and Argo Events. Each tool has its own release line. The CNCF maturity applies to the Argo project as a whole.

aitamer.news did not install Argo for this lesson. Docs and releases were checked on 25 December 2026.

## What you will learn

1. What each of the four tools reconciles or runs.
2. How a canary Rollout differs from a Deployment rolling update.
3. How Workflows model a DAG of container steps.
4. How Events can start a Workflow or another Kubernetes action.

![Four Argo tools: CD, Rollouts, Workflows, and Events.](/diagrams/k8s-from-zero-84-argo-family/argo-projects-map.svg)

## Project standing

The [CNCF Argo page](https://www.cncf.io/projects/argo/) says Argo was accepted on 26 March 2020 at Incubating and graduated on 6 December 2022. The four repositories checked on 25 December 2026 are Apache-2.0.

| Tool | Job | Release checked |
|---|---|---|
| Argo CD | GitOps continuous delivery | v3.6.7, 15 Dec 2026 |
| Argo Rollouts | blue-green and canary updates | v1.11.0, 9 Dec 2026 |
| Argo Workflows | container-native workflows | v4.1.8, 18 Dec 2026 |
| Argo Events | event-driven triggers | v1.9.14, 14 Dec 2026 |

## Argo CD

The [Argo CD overview](https://argo-cd.readthedocs.io/en/stable/) says Argo CD is a declarative GitOps continuous delivery tool for Kubernetes. Application definitions live in Git. Manifests can be Kustomize, Helm, Jsonnet, plain YAML, or a config-management plugin. The controller compares live state with Git. A difference is `OutOfSync`. Sync can be manual or automatic.

The install example on that page is:

```shell
kubectl create namespace argocd
kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/stable/manifests/install.yaml
```

The docs say `--server-side --force-conflicts` is required because of CRD size. This lesson did not run the install.

## Argo Rollouts

The [Argo Rollouts](https://argo-rollouts.readthedocs.io/en/stable/) page says Rollouts is a controller and CRDs for blue-green, canary, canary analysis, and progressive delivery. It can use ingress controllers and service meshes to shift traffic, and it can query metrics to promote or roll back.

A Rollout manages ReplicaSets from `spec.template`, like a Deployment. `spec.strategy` decides how traffic and replicas move from the stable ReplicaSet to the new one. A canary can send a small percentage of traffic to the new version, pause, and continue or abort.

![A canary Rollout sends a fraction of traffic to the new ReplicaSet, then pauses.](/diagrams/k8s-from-zero-84-argo-family/rollout-canary.svg)

The Rollouts install example on that page is:

```shell
kubectl create namespace argo-rollouts
kubectl apply -n argo-rollouts -f https://github.com/argoproj/argo-rollouts/releases/latest/download/install.yaml
```

## Argo Workflows

The [Argo Workflows](https://argo-workflows.readthedocs.io/en/stable/) page says Workflows is a container-native workflow engine. Each step is a container. A workflow can be a sequence of tasks or a directed acyclic graph. The project lists machine learning, data processing, infrastructure automation, and CI/CD as use cases.

![A Workflow DAG starts two parallel steps, then joins them.](/diagrams/k8s-from-zero-84-argo-family/workflow-dag.svg)

## Argo Events

The [Argo Events](https://argoproj.github.io/argo-events/) page says Events triggers Kubernetes objects, Argo Workflows, and serverless workloads from sources such as webhooks, S3, schedules, and queues. It is CloudEvents compliant. Named triggers include Argo Workflows, Kubernetes objects, HTTP, AWS Lambda, NATS, Kafka, Slack, and Argo Rollouts.

A common path is: an event source receives a signal, a sensor applies a filter, and a trigger starts a Workflow or updates another object. Argo CD can then sync whatever Git change that Workflow wrote. The four tools stay separate installs.

## Try it on paper

These commands were not run here.

```shell
kubectl get applications -n argocd
kubectl get rollouts
kubectl get workflows
kubectl get eventsources
```

Each command lists one Argo API. An error about the resource type means that CRD is not installed.

## When it goes wrong

- **An Application stays OutOfSync.** Git, the target cluster credential, or a sync option may be wrong. Live edits also cause drift.
- **A canary never shifts traffic.** The Rollout may lack a traffic router, or the Service selector may still point only at the stable ReplicaSet.
- **A Workflow step stays Pending.** RBAC, resource quota, or a missing artifact repository can block the Pod.
- **A Sensor never fires.** The EventSource may not be receiving, or the filter may drop every event.

## Recap

- Argo is CNCF graduated. The four tools version independently.
- Argo CD syncs Git to clusters.
- Rollouts adds blue-green and canary strategies.
- Workflows runs container DAGs. Events starts work from outside signals.

*aitamer.news is not affiliated with or endorsed by the Argo project, the CNCF, or The Linux Foundation.*

```rail
id: "list-argo"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get applications -n argocd"
        text: "List Argo CD Application objects in the argocd namespace."
      - token: "kubectl get rollouts"
        text: "List Argo Rollouts in the current namespace."
```
