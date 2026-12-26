---
title: "Kubernetes from Zero, part 79: KEDA and Karpenter"
description: "KEDA scales Pods from events, including to zero. Karpenter provisions nodes for Pods that cannot schedule. One of those runs on kind. The other does not."
pubDate: "2027-01-29T22:00:00Z"
series: k8s-from-zero
series_order: 79
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - keda
  - karpenter
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-79
wildness:
  rating: 2
  verified: "KEDA 2.21.1 and Karpenter docs opened 1 Dec 2026: concepts, cron scaler, deploy page, NodePool"
  claimed: "No cluster run. KEDA 2.21 page lists Kubernetes 1.34 to 1.36; this series pins node v1.37.0"
verdict: "Use KEDA when the signal is a queue, a clock, or some other event, and keep Karpenter for a cloud cluster that can launch nodes. kind can host only the first."
sources:
  - title: "KEDA concepts, v2.21"
    url: https://keda.sh/docs/2.21/concepts/
  - title: "KEDA cron scaler, v2.21"
    url: https://keda.sh/docs/2.21/scalers/cron/
  - title: "Deploying KEDA, v2.21"
    url: https://keda.sh/docs/2.21/deploy/
  - title: "KEDA v2.21.1 release"
    url: https://github.com/kedacore/keda/releases/tag/v2.21.1
  - title: "KEDA project page (CNCF)"
    url: https://www.cncf.io/projects/keda/
  - title: "kedacore/keda (GitHub)"
    url: https://github.com/kedacore/keda
  - title: "Karpenter documentation"
    url: https://karpenter.sh/docs/
  - title: "Karpenter NodePools"
    url: https://karpenter.sh/docs/concepts/nodepools/
  - title: "Getting started with Karpenter"
    url: https://karpenter.sh/docs/getting-started/
  - title: "kubernetes-sigs/karpenter (GitHub)"
    url: https://github.com/kubernetes-sigs/karpenter
  - title: "aws/karpenter-provider-aws (GitHub)"
    url: https://github.com/aws/karpenter-provider-aws
  - title: "Horizontal Pod Autoscaling (Kubernetes documentation)"
    url: https://kubernetes.io/docs/concepts/workloads/autoscaling/
  - title: "Kubernetes from Zero, part 25: autoscaling Pods"
    url: https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/
---

Part 25 showed the HorizontalPodAutoscaler changing a replica count from CPU, and the VerticalPodAutoscaler advising on requests. This lesson stays on that subject and adds the two tools people reach for when CPU is the wrong signal, or when the cluster itself is too small. KEDA scales Pods from events. Karpenter asks a cloud provider for nodes when Pods are pending. They do not do the same job, and only one of them belongs on the kind cluster from part 3.

The commands below are copied from the versioned docs opened on 1 Dec 2026. This page has no command output, because those commands were not run on a cluster. Where a step needs a cloud API, the caveat says so before the YAML.

## What you will build

You will install KEDA 2.21 from its YAML release, then apply one cron ScaledObject that holds a Deployment at a fixed replica count during a window and at zero outside it. You will also read a Karpenter NodePool and stop there. The first diagram is the path from an event to a replica count. The second is the split between Pod scaling and node scaling.

![An event source feeds the KEDA operator, which moves a workload between zero and one replica, and the KEDA metrics API server, which the HPA reads when the count should go above one.](/diagrams/k8s-from-zero-79-keda-and-karpenter/event-driven-scaling.svg)

## What KEDA does

[KEDA](https://keda.sh/docs/2.21/concepts/) is Kubernetes-based Event Driven Autoscaling. The project was created by Microsoft and Red Hat. The concepts page says it scales workloads from real demand, such as messages in a queue, and that it works with the HorizontalPodAutoscaler rather than replacing it.

Three processes run in the cluster:

- `keda-operator` watches ScaledObjects and ScaledJobs. It creates and owns the HPA. It is also the piece that moves a workload between zero replicas and one.
- `keda-metrics-apiserver` exposes external metrics so the HPA can decide counts above one.
- `keda-admission-webhooks` reject bad objects at apply time, including two ScaledObjects aimed at the same workload.

Above one replica, the HPA does the arithmetic you already saw in part 25. Between zero and one, the operator acts directly, because an empty workload has no Pod metrics to publish.

The custom resources are `ScaledObject` (a Deployment, StatefulSet, or custom resource), `ScaledJob` (batch work, one Job per event), and `TriggerAuthentication` (how to reach the event source). CPU and memory triggers are the exception the concepts page calls out: KEDA still creates the HPA, and the HPA reads metrics-server, so scale-to-zero is not available. With no Pods running, there is nothing to measure and nothing to wake the workload back up.

KEDA is a [CNCF graduated project](https://www.cncf.io/projects/keda/) (accepted 12 Mar 2020, incubating 18 Aug 2021, graduated 22 Aug 2023). The [GitHub repository](https://github.com/kedacore/keda) is Apache-2.0. The latest release opened for this lesson is [v2.21.1](https://github.com/kedacore/keda/releases/tag/v2.21.1), published 15 Nov 2026. The [deploy page for 2.21](https://keda.sh/docs/2.21/deploy/) says KEDA 2.21 is tested with Kubernetes 1.34 to 1.36. This series pins kind node v1.37.0, which is outside that range. Treat a lab on the series cluster as untested by the project, not as a failure of the YAML.

Alternatives at this layer are the HPA with an external metrics adapter, and a custom controller. The HPA is enough when the signal is already CPU, memory, or a custom metric you publish yourself. KEDA is the packaged form of "watch this queue, and own the HPA for me."

## Install KEDA, with the version caveat

The deploy page shows Helm, Operator Hub, raw YAML, and MicroK8s. The YAML path is the one that does not add Helm. The page's copy-paste URL still names v2.21.0. The patch release v2.21.1 publishes the same asset names. Use the patch you mean to run. This lesson uses v2.21.1:

```bash rail=install-keda
kubectl apply --server-side -f https://github.com/kedacore/keda/releases/download/v2.21.1/keda-2.21.1.yaml
kubectl get pods -n keda
```

`--server-side` is what the deploy page uses so CRDs and webhooks merge on the API server. The core file without admission webhooks is `keda-2.21.1-core.yaml` on the same release. Expect Pods in the `keda` namespace. If they stay unready, read `kubectl describe` on the Pod before you change flags. Uninstall, from the same page, is `kubectl delete -f` on the file you applied.

kind can run this controller. It cannot prove the 1.34 to 1.36 test matrix. If the CRDs apply and the Pods become Ready, you have an install. You do not have the project's compatibility claim.

## One task: a cron window down to zero

The [cron scaler](https://keda.sh/docs/2.21/scalers/cron/) scales a workload for a time window. It does not run a task every few minutes. The page says to use a CronJob, or a ScaledJob with an event trigger, when you want a recurring Job. Start and end are Linux cron fields (minute, hour, day of month, month, day of week) and must differ. `timezone` is an IANA name.

Scale to zero by setting `minReplicaCount: 0` and putting the daytime count in `desiredReplicas`. The page says the other way around, `desiredReplicas: "0"`, is almost always a mistake. The default `cooldownPeriod` is 300 seconds, so the drop to zero happens after the `end` time plus that cooldown. If you add a CPU trigger as well, the HPA takes the metric that asks for more Pods, so `desiredReplicas` acts as a floor during the window.

```yaml
apiVersion: keda.sh/v1alpha1
kind: ScaledObject
metadata:
  name: office-hours
  namespace: k8s-from-zero
spec:
  scaleTargetRef:
    name: web
  minReplicaCount: 0
  maxReplicaCount: 10
  cooldownPeriod: 300
  triggers:
    - type: cron
      metadata:
        timezone: UTC
        start: 0 8 * * *
        end: 0 18 * * *
        desiredReplicas: "3"
```

Point `scaleTargetRef.name` at a Deployment you already have. Between 08:00 and 18:00 UTC the cron trigger asks for 3 replicas. Outside that window the minimum is 0, and the operator is what takes the Deployment there. `kubectl get hpa -n k8s-from-zero` should show an HPA owned by this ScaledObject once KEDA is up. `kubectl get scaledobject office-hours -n k8s-from-zero` shows whether the trigger is active. Remove it with `kubectl delete scaledobject office-hours -n k8s-from-zero`.

![A workload at zero replicas is raised to one by the operator, raised further by the HPA, then returned to zero after the cooldown.](/diagrams/k8s-from-zero-79-keda-and-karpenter/scale-to-zero.svg)

## What Karpenter does

[Karpenter](https://karpenter.sh/docs/) is a node lifecycle controller. The docs describe four steps: watch Pods the scheduler marked unschedulable, read their requests, selectors, affinities, tolerations, and topology spread, provision a node that fits, and disrupt nodes that are no longer needed. A NodePool constrains which nodes may exist. With no NodePool, Karpenter does nothing. The [NodePool page](https://karpenter.sh/docs/concepts/nodepools/) says each pool is considered in turn, taints must be tolerated, and overlapping pools should be mutually exclusive or weighted.

The core library lives in [kubernetes-sigs/karpenter](https://github.com/kubernetes-sigs/karpenter), Apache-2.0. The latest release tag opened for this lesson is v1.15.1, published 23 Oct 2026. The AWS provider is a separate module, [aws/karpenter-provider-aws](https://github.com/aws/karpenter-provider-aws), also Apache-2.0, latest tag v1.15.3 on 20 Nov 2026. Getting started on the docs site is an EKS path, an AKS path, and an Alibaba Cloud path. There is no kind path. Karpenter calls a cloud API to create machines. A kind node is a container. Applying a NodePool on the laptop cluster does not add capacity, and a controller pointed at AWS from a lab kubeconfig can create real instances.

The stable API group in the NodePool examples is `karpenter.sh/v1`. Kubelet settings moved from the NodePool to the cloud node class (EC2NodeClass on AWS), so a provider does not have to implement them.

This is a NodePool shape from those docs, for reading. Do not apply it on kind.

```yaml
apiVersion: karpenter.sh/v1
kind: NodePool
metadata:
  name: default
spec:
  template:
    spec:
      requirements:
        - key: kubernetes.io/arch
          operator: In
          values: ["amd64"]
        - key: karpenter.sh/capacity-type
          operator: In
          values: ["on-demand"]
      nodeClassRef:
        group: karpenter.k8s.aws
        kind: EC2NodeClass
        name: default
  limits:
    cpu: "20"
  disruption:
    consolidationPolicy: WhenEmptyOrUnderutilized
    consolidateAfter: 1m
```

`limits.cpu` is a ceiling on what this pool may provision. `consolidationPolicy` and `consolidateAfter` tell Karpenter when an underused node may be removed. The `nodeClassRef` is AWS-specific. Another provider has another kind. The task for this lesson is to name each field and to leave the object unapplied.

![Pod autoscalers change replica counts or requests. Node autoscalers change the machines those Pods run on. kind can do the first and cannot call a cloud API for the second.](/diagrams/k8s-from-zero-79-keda-and-karpenter/pod-vs-node-scaling-layers.svg)

The alternative at this layer is Cluster Autoscaler, which resizes node groups you already defined. Karpenter skips the group and picks an instance for the pending Pods. Both need a provider that can create nodes. On GKE and AKS the same idea shows up as a managed feature. On kind, neither runs.

## When it goes wrong

- **ScaledObject stays not ready.** `kubectl describe scaledobject` in the namespace. Two objects targeting one Deployment are rejected by the webhook. A cron `start` equal to `end` is invalid.
- **The Deployment never returns to zero.** A CPU trigger is also present, or `minReplicaCount` is 1 or more. Zero is an operator action and it needs an external signal.
- **You are on Kubernetes 1.37.** The 2.21 deploy page lists 1.34 to 1.36. If the install misbehaves, that gap is the first thing to say, not a guessed flag.
- **Karpenter Pods pending on kind.** Expected. There is no instance to launch, and the controller is the wrong tool for that cluster.
- **A NodePool applied "just to see".** If the controller has cloud credentials, "just to see" creates machines. Keep the manifest in git and off the lab cluster.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Install KEDA 2.21.1 | `kubectl apply --server-side -f .../keda-2.21.1.yaml` | tested by the project on 1.34 to 1.36 |
| See the controller | `kubectl get pods -n keda` | operator, metrics server, webhooks |
| Cron window to zero | `minReplicaCount: 0` and `desiredReplicas` | cooldown default 300s |
| Who owns the HPA | `kubectl get hpa -n k8s-from-zero` | KEDA creates it |
| Remove the example | `kubectl delete scaledobject office-hours -n k8s-from-zero` | the Deployment replica count drops back |
| Karpenter API | `karpenter.sh/v1` NodePool | do not apply on kind |
| Nothing to provision | no NodePool | docs: Karpenter does nothing |

## Recap

- KEDA turns an external signal into an HPA, and its operator covers the jump between zero and one replica.
- CPU and memory triggers cannot scale to zero. A cron trigger can, if the minimum is 0 and the desired count sits inside the window.
- KEDA 2.21.1 is Apache-2.0 and CNCF graduated. Its 2.21 deploy page lists Kubernetes 1.34 to 1.36.
- Karpenter provisions and removes cloud nodes for pending Pods. The core and the AWS provider are Apache-2.0. kind cannot host that job.

*Passages in this lesson are shortened from the KEDA docs and the Karpenter docs linked above, and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: install-keda
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: apply
        text: Create or update objects from a file or URL.
      - token: "--server-side"
        text: The KEDA 2.21 deploy page uses server-side apply so CRDs and webhooks merge on the API server.
      - token: "-f"
        text: Short form of --filename. Here it is the v2.21.1 release manifest.
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
      - token: get
        text: List resources.
      - token: pods
        text: The Pods to list.
      - token: "-n"
        text: Short form of --namespace. KEDA installs into the keda namespace.
      - token: keda
        text: The namespace named by the deploy page.
```
