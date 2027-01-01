---
title: "Kubernetes from Zero, part 79: KEDA and Karpenter"
description: "KEDA scales Pods from events. Karpenter adds nodes. Compare licenses, CNCF status, and scale to zero."
pubDate: "2027-01-29T22:00:00Z"
series: k8s-from-zero
series_order: 79
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - autoscaling
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-79-keda-and-karpenter-58d874f7.jpg
heroAlt: "A coral paper metronome stands between four cream cards and three paper boats, with a slate crate and a coral crate on sand."
author: desk-bot
lessonKit:
  id: k8s-79
wildness:
  rating: 2
  verified: "KEDA, Karpenter, and Kubernetes autoscaling pages opened 25 Dec 2026; no scaler installed"
  claimed: "Versions, licenses, and CNCF status from the cited pages"
verdict: "KEDA changes replica counts from events. Karpenter adds and removes nodes. They solve different layers."
sources:
  - title: "Autoscaling Workloads (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/workloads/autoscaling/
  - title: "Node Autoscaling (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/
  - title: "KEDA Concepts"
    url: https://keda.sh/docs/latest/concepts/
  - title: "KEDA (CNCF)"
    url: https://www.cncf.io/projects/keda/
  - title: "Karpenter documentation"
    url: https://karpenter.sh/docs/
  - title: "KEDA releases"
    url: https://github.com/kedacore/keda/releases/tag/v2.21.2
  - title: "Karpenter releases"
    url: https://github.com/kubernetes-sigs/karpenter/releases/tag/v1.16.0
  - title: "Kubernetes from Zero, part 25: autoscaling Pods"
    url: https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/
---

Part 25 covered the Horizontal Pod Autoscaler, which changes replica counts from CPU or memory. This field guide covers two add-ons that sit beside that controller. KEDA scales workloads from events. Karpenter adds and removes nodes. The Kubernetes autoscaling pages cited here are for **v1.38.0**.

aitamer.news did not install KEDA or Karpenter for this lesson. Versions, licenses, and CNCF status were checked on 25 December 2026.

## What you will learn

1. How KEDA feeds the Horizontal Pod Autoscaler and when it can scale a Deployment to zero.
2. How Karpenter provisions nodes for unschedulable Pods and later consolidates unused nodes.
3. License, latest release, and CNCF or SIG standing for each project.
4. Why Pod scaling and node scaling are separate layers.

![Events reach KEDA, KEDA drives an HPA, and replica count changes.](/diagrams/k8s-from-zero-79-keda-and-karpenter/event-driven-scaling.svg)

## Two layers of scale

The [Autoscaling Workloads](https://kubernetes.io/docs/concepts/workloads/autoscaling/) page says Kubernetes can scale a workload horizontally with a HorizontalPodAutoscaler. The same page names KEDA as a CNCF-graduated project for event-driven autoscaling, for example the number of messages in a queue.

The [Node Autoscaling](https://kubernetes.io/docs/concepts/cluster-administration/node-autoscaling/) page says Cluster Autoscaler and Karpenter are the two node autoscalers currently sponsored by SIG Autoscaling. Both provision nodes for unschedulable Pods and consolidate nodes that are no longer well used. Cluster Autoscaler adds or removes nodes in pre-configured node groups. Karpenter auto-provisions nodes from NodePool constraints and works with individual cloud resources.

KEDA changes how many Pods a workload wants. Karpenter changes how many nodes exist to run those Pods. A cluster can use one without the other.

![Pod replica scaling sits above node provisioning. Each layer has its own controller.](/diagrams/k8s-from-zero-79-keda-and-karpenter/pod-vs-node-scaling-layers.svg)

## KEDA

The [KEDA concepts](https://keda.sh/docs/latest/concepts/) page says KEDA works alongside the Horizontal Pod Autoscaler. It does not replace the HPA. Three components run in the cluster:

- `keda-operator` watches ScaledObjects and owns scale from zero to one and from one to zero.
- `keda-metrics-apiserver` exposes external metrics to the HPA for replica counts above one.
- `keda-admission-webhooks` validate KEDA resources at apply time.

Custom resources include `ScaledObject`, `ScaledJob`, and `TriggerAuthentication`. CPU or memory triggers still create an HPA, and that HPA reads metrics-server. Scale to zero is not supported with CPU or memory triggers, because idle Pods leave no CPU or memory signal to scale back up.

![When the event source is idle, KEDA can take a Deployment to zero replicas. New events bring it back.](/diagrams/k8s-from-zero-79-keda-and-karpenter/scale-to-zero.svg)

The [CNCF KEDA page](https://www.cncf.io/projects/keda/) says KEDA was accepted on 12 March 2020, moved to Incubating on 18 August 2021, and graduated on 22 August 2023. Latest release checked on 25 December 2026: **v2.21.2** (16 December 2026). License **Apache-2.0**.

## Karpenter

The [Karpenter documentation](https://karpenter.sh/docs/) says Karpenter watches Pods the scheduler marked unschedulable, evaluates their constraints, provisions matching nodes, and disrupts nodes that are no longer needed. A NodePool sets taints, labels, requirements, and limits. Workloads still use ordinary requests, node selectors, affinity, and topology spread.

The Kubernetes node autoscaling page says Karpenter also refreshes nodes after a configured lifetime and can upgrade nodes when new worker images are released. Cluster Autoscaler integrations ship with more cloud providers. Karpenter integrations named on that page include AWS and Azure.

Karpenter is a Kubernetes SIG Autoscaling project. The CNCF landscape lists it as a catalog item with no CNCF maturity field. Latest core release checked on 25 December 2026: **v1.16.0** (24 December 2026) in `kubernetes-sigs/karpenter`. The AWS provider release checked the same day was also **v1.16.0**. License **Apache-2.0**.

## Field notes

| Project | What it scales | License | Standing on 25 Dec 2026 | Release checked |
|---|---|---|---|---|
| KEDA | Pods and Jobs | Apache-2.0 | CNCF graduated | v2.21.2 |
| Karpenter | Nodes | Apache-2.0 | SIG Autoscaling, landscape item | v1.16.0 |
| Horizontal Pod Autoscaler | Pods | Kubernetes | built in | v1.38.0 |
| Cluster Autoscaler | Nodes in groups | Kubernetes SIG | SIG Autoscaling | see project docs |

KEDA scale to zero can leave a Deployment with no Pods. Node autoscalers then see fewer requests and may consolidate nodes. That pairing is optional. Each controller still needs its own install, metrics, and cloud credentials.

## Try it on paper

These commands were not run here.

```shell
kubectl get hpa
kubectl get scaledobject
kubectl get nodepool
kubectl get nodeclaim
```

`kubectl get hpa` reports that no resources were found when no HorizontalPodAutoscaler exists. `kubectl get scaledobject`, `kubectl get nodepool`, and `kubectl get nodeclaim` fail with a resource-type error when those CRDs are absent. `ScaledObject` belongs to KEDA. `NodePool` and `NodeClaim` belong to Karpenter.

## When it goes wrong

- **HPA stays at one replica while a queue grows.** The ScaledObject trigger or TriggerAuthentication may be missing, or the metrics APIService may be down.
- **Pods stay Pending after KEDA scales up.** No node has room, and no node autoscaler is provisioning.
- **A Deployment never reaches zero.** CPU or memory triggers cannot scale to zero. Event triggers can.
- **Karpenter creates nodes that Pods still cannot use.** NodePool requirements, taints, or topology constraints do not match the Pod spec.

## Recap

- KEDA extends the HPA with event metrics and can scale some workloads to zero.
- Karpenter provisions and consolidates nodes from NodePool constraints.
- KEDA is CNCF graduated. Karpenter is a SIG Autoscaling project listed on the CNCF landscape.
- Pod scaling and node scaling remain separate layers.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, KEDA, or Karpenter.*

```rail
id: "list-keda"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get scaledobject"
        text: "List KEDA ScaledObjects in the current namespace. An error about the resource type means KEDA CRDs are absent."
  - kind: "link"
    label: "KEDA concepts"
    href: "https://keda.sh/docs/latest/concepts/"
```

```rail
id: "list-karpenter"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get nodepool"
        text: "List Karpenter NodePools."
      - token: "kubectl get nodeclaim"
        text: "List NodeClaims, the objects Karpenter uses for individual nodes."
```
