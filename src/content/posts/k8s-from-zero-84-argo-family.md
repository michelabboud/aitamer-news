---
title: "Kubernetes from Zero, part 84: the Argo family"
description: "Argo CD syncs Git to the cluster. Rollouts shifts traffic in steps. Workflows run a DAG of Pods. Events starts those runs from an outside signal. Each install is separate."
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
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-84
wildness:
  rating: 2
  verified: "Argo CD v3.6.3, Rollouts v1.10.2, Workflows v4.1.7, and Events v1.9.11 release pages opened 1 Dec 2026"
  claimed: "No Argo controller was installed and no canary traffic split was measured"
verdict: "Install the one Argo project that matches the job. A Git sync, a canary, a workflow DAG, and an event trigger are four controllers, not one binary."
sources:
  - title: "Argo graduation announcement (CNCF)"
    url: https://www.cncf.io/announcements/2022/12/06/the-cloud-native-computing-foundation-announces-argo-has-graduated/
  - title: "Argo CD v3.6.3 release"
    url: https://github.com/argoproj/argo-cd/releases/tag/v3.6.3
  - title: "argoproj/argo-cd (GitHub)"
    url: https://github.com/argoproj/argo-cd
  - title: "Argo Rollouts v1.10.2 release"
    url: https://github.com/argoproj/argo-rollouts/releases/tag/v1.10.2
  - title: "argoproj/argo-rollouts (GitHub)"
    url: https://github.com/argoproj/argo-rollouts
  - title: "Argo Workflows v4.1.7 release"
    url: https://github.com/argoproj/argo-workflows/releases/tag/v4.1.7
  - title: "argoproj/argo-workflows (GitHub)"
    url: https://github.com/argoproj/argo-workflows
  - title: "Argo Events v1.9.11 release"
    url: https://github.com/argoproj/argo-events/releases/tag/v1.9.11
  - title: "argoproj/argo-events (GitHub)"
    url: https://github.com/argoproj/argo-events
  - title: "Kubernetes from Zero, part 7: Deployments and ReplicaSets"
    url: https://aitamer.news/posts/k8s-from-zero-07-deployments-and-replicasets/
---

A Deployment from part 7 rolls out Pods when you change the template. The Argo project is four controllers that sit beside that idea. Argo CD makes Git the spec. Argo Rollouts replaces the Deployment when the rollout has steps and analysis. Argo Workflows runs a graph of containers to completion. Argo Events connects an outside signal to a workflow or another resource. The [CNCF graduation announcement](https://www.cncf.io/announcements/2022/12/06/the-cloud-native-computing-foundation-announces-argo-has-graduated/) of 6 Dec 2022 lists those four sub-projects and says they can be used independently. This lesson treats them that way. None of the installs was executed.

## What you will build

You will pin four versions, apply nothing, and write one Workflow DAG and one Rollout step list that you can explain without a cluster. kind can run all four controllers later. A canary that splits real traffic needs an ingress or a mesh this lab does not add.

![Argo CD syncs Git, Rollouts steps a release, Workflows runs a DAG, and Events turns an outside signal into a trigger.](/diagrams/k8s-from-zero-84-argo-family/argo-projects-map.svg)

## Four repositories, one project

All four GitHub repositories checked here are Apache-2.0.

| Project | Release | Published | Install manifest on the release |
|---|---|---|---|
| Argo CD | [v3.6.3](https://github.com/argoproj/argo-cd/releases/tag/v3.6.3) | 24 Nov 2026 | `manifests/install.yaml` in namespace `argocd` |
| Argo Rollouts | [v1.10.2](https://github.com/argoproj/argo-rollouts/releases/tag/v1.10.2) | 4 Nov 2026 | see that repository's install docs |
| Argo Workflows | [v4.1.7](https://github.com/argoproj/argo-workflows/releases/tag/v4.1.7) | 25 Nov 2026 | `install.yaml` in namespace `argo` |
| Argo Events | [v1.9.11](https://github.com/argoproj/argo-events/releases/tag/v1.9.11) | 13 Jul 2026 | `install.yaml` in namespace `argo-events` |

The CD release page gives the commands directly. They use server-side apply:

```bash rail=install-argocd
kubectl create namespace argocd
kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.3/manifests/install.yaml
```

That manifest is the non-HA install from the v3.6.3 release notes. The same page lists a high-availability manifest under `manifests/ha/install.yaml`. v3.6.3 also lists several security fixes, including a crash from one unauthenticated request and Helm release names that must now be literal Helm names. Read that list before you expose the API server. The UI and the CLI are clients. The controller is what syncs.

Workflows v4.1.7 publishes:

```bash rail=install-workflows
kubectl create namespace argo
kubectl apply -n argo -f https://github.com/argoproj/argo-workflows/releases/download/v4.1.7/install.yaml
```

Events v1.9.11 publishes the same shape of command for namespace `argo-events`, plus an optional validating webhook. Rollouts has its own install file in its docs. This lesson does not paste a URL for Rollouts that the v1.10.2 release notes did not include. v1.10.2's notes describe a security fix related to CVE-2026-111943. Upgrade notes live on that release. Read them before you point the controller at a production namespace.

kind can apply these files. They pull images and add CRDs and admin services. Do it when you have time to delete the namespaces. This page records the URLs and stops.

## Argo CD

Argo CD's job is GitOps: the Git commit is the desired state, the cluster is the actual state, and the controller reconciles. An `Application` names a repository, a path, and a destination cluster and namespace. Sync can be manual or automatic. A drift between Git and the cluster is a diff you can read. It is the part 29 loop with Git as the spec.

The task, without a server: write an Application on paper for the `web` Deployment of this series. Repository, revision, path, destination namespace `k8s-from-zero`. If any of those four is "whatever is running", it is not an Application yet. Alternatives are Flux, and a pipeline that runs `kubectl apply` from CI. CI apply does not keep watching the cluster after the job ends. A GitOps controller does.

## Rollouts

A Rollout is the object you use instead of a Deployment when you want canary or blue-green steps. The controller still owns ReplicaSets, which is why part 7 matters. Steps move weight. An analysis template can pause or abort. Weight only moves packets if a traffic manager is configured: a pair of Services, an ingress, or a mesh from part 83. On kind, with only ClusterIP and no weights in the data plane, you can watch replica counts change and you cannot claim a percentage of requests moved.

![A stable Service and a canary Service sit in front of steps. Analysis can pause the steps. Without a traffic manager, the weights are numbers on the object, not a split of packets.](/diagrams/k8s-from-zero-84-argo-family/rollout-canary.svg)

A step list you can explain:

```yaml
spec:
  strategy:
    canary:
      steps:
        - setWeight: 20
        - pause: {}
        - setWeight: 50
        - pause: {duration: 60}
        - setWeight: 100
```

`pause: {}` waits until a person promotes. A duration continues on its own. Do not apply this fragment alone. It needs the rest of a Rollout: the Pod template, the services, and the strategy's canary service name. The task is to say who resumes the empty pause, and what "20" refers to. If you cannot name the traffic manager, the answer is "the object records 20, and the packets may all still go to the stable Pods."

## Workflows

A Workflow is a Pod graph. `dag` tasks name dependencies. The controller starts a task's Pod when the tasks it depends on have succeeded. This shape is the diagram:

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Workflow
metadata:
  generateName: build-
  namespace: argo
spec:
  entrypoint: main
  templates:
    - name: main
      dag:
        tasks:
          - name: fetch
            template: echo
          - name: build
            depends: fetch
            template: echo
          - name: test
            depends: fetch
            template: echo
          - name: publish
            depends: build && test
            template: echo
    - name: echo
      container:
        image: busybox:1.37
        command: [echo, done]
```

`generateName` lets the API add a suffix so each run is a new object. `depends: build && test` is the join. A failed `test` does not start `publish` unless you change that expression. The Workflow is finished when the graph is finished. It is not a Deployment and it does not keep replicas.

![Task A has no dependency. B and C depend on A. D depends on B and C. Each task is a Pod.](/diagrams/k8s-from-zero-84-argo-family/workflow-dag.svg)

## Events

Argo Events is the remaining controller: an EventSource watches something (a webhook, a queue, a calendar), a Sensor matches, and a trigger creates a Workflow or another resource. The v1.9.11 install is a namespace and `install.yaml`, with an optional validating webhook. It does not, by itself, sync Git or roll out your app. People pair it with Workflows. KEDA, from part 79, also reacts to events, and it changes replica counts. Events starts a run. Say which of those you mean.

## When it goes wrong

- **The Application is OutOfSync.** Someone edited the cluster, or Git moved. Decide which side is the spec before you sync.
- **A Rollout pauses forever.** `pause: {}` is a manual gate. Promote it, or put a duration in the step.
- **Canary weight and equal traffic.** No ingress weights and no mesh means the percentage is not a packet share.
- **Workflow Pods in the wrong namespace.** The install namespace and the Workflow namespace are choices. The example uses `argo`.
- **CD v3.6.3 and a templated Helm release name.** The release notes say release names are now literal and must be valid Helm names. A name that used template syntax fails manifest generation.

## Cheat sheet

| Job | Project | Object |
|---|---|---|
| Git is the spec | Argo CD v3.6.3 | Application |
| Stepped rollout | Rollouts v1.10.2 | Rollout |
| Graph of Pods | Workflows v4.1.7 | Workflow |
| Start a run from an event | Events v1.9.11 | EventSource and Sensor |
| Ordinary rolling update | Kubernetes | Deployment, part 7 |

## Recap

- Argo is one CNCF graduated project and four Apache-2.0 repositories. Install the one you need.
- Argo CD reconciles Git. Rollouts adds steps a Deployment does not have, and the steps need a traffic manager before the weights mean packets.
- A Workflow DAG is dependencies between Pods. Events fires work. KEDA scales work that is already running.
- The install URLs above are the release pages opened on 1 Dec 2026. They were not applied here.

*Passages are shortened from the Argo release pages linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: install-argocd
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: create
        text: Create a resource.
      - token: namespace
        text: The resource type.
      - token: argocd
        text: The namespace named on the Argo CD v3.6.3 release page.
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: apply
        text: Create or update objects from the manifest URL.
      - token: "-n"
        text: Apply into the argocd namespace.
      - token: "--server-side"
        text: The v3.6.3 release page uses server-side apply.
      - token: "--force-conflicts"
        text: The same page sets this flag so the apply can take ownership of fields.
```

```rail
id: install-workflows
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: create
        text: Create a resource.
      - token: namespace
        text: The resource type.
      - token: argo
        text: The namespace on the Workflows v4.1.7 release page.
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: apply
        text: Create or update objects from a URL.
      - token: "-n"
        text: Namespace for the apply.
      - token: "-f"
        text: The v4.1.7 install.yaml asset.
```
