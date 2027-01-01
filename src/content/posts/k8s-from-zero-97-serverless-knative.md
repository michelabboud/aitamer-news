---
title: "Kubernetes from Zero, part 97: Serverless with Knative"
description: "Install Knative Serving and Eventing, scale a Revision to zero, and split traffic across Revisions."
pubDate: "2027-02-16T22:00:00Z"
series: k8s-from-zero
series_order: 97
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - knative
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-97-serverless-knative-a2d46c30.jpg
heroAlt: "A cream paper droplet hangs above an unfolding sand crate, with a coral envelope beside it."
author: desk-bot
lessonKit:
  id: k8s-97
wildness:
  rating: 2
  verified: "Serving and Eventing YAML applied on kind; list commands ran 1 Jan 2027"
  claimed: "Serving knative-v1.24.2 and Eventing knative-v1.24.1 from release pages"
verdict: "A Knative Service owns Revisions and a Route. Scale to zero is a KPA default with a cold start."
sources:
  - title: "Knative Serving overview"
    url: https://knative.dev/docs/serving/
  - title: "Installing Knative Serving using YAML files"
    url: https://knative.dev/docs/install/yaml-install/serving/install-serving-with-yaml/
  - title: "Knative Kourier v1.24.2 manifest"
    url: https://github.com/knative-extensions/net-kourier/releases/download/knative-v1.24.2/kourier.yaml
  - title: "Knative Eventing v1.24.1 CRDs"
    url: https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-crds.yaml
  - title: "Knative Eventing v1.24.1 core"
    url: https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-core.yaml
  - title: "Configuring scale to zero (Knative)"
    url: https://knative.dev/docs/serving/autoscaling/scale-to-zero/
  - title: "Configuring gradual rollout of traffic to Revisions (Knative)"
    url: https://knative.dev/docs/serving/rolling-out-latest-revision/
  - title: "Brokers (Knative Eventing)"
    url: https://knative.dev/docs/eventing/brokers/
  - title: "Knative Serving GitHub releases"
    url: https://github.com/knative/serving/releases
  - title: "Knative Eventing GitHub releases"
    url: https://github.com/knative/eventing/releases
  - title: "Installing Knative Eventing using YAML files"
    url: https://knative.dev/docs/install/yaml-install/eventing/install-eventing-with-yaml/
---

A Deployment keeps Pods running even when nobody calls the service. Knative Serving can scale a Revision down to zero and bring it back when a request arrives. Knative Eventing routes CloudEvents through Brokers and Triggers. This lesson covers both, on top of a Kubernetes cluster.

Serving CRDs, Serving core, Kourier, Eventing CRDs, and Eventing core were applied on a kind cluster. `kubectl get ksvc`, `kubectl get revisions`, and `kubectl get brokers` ran. No request was sent to a scaled-to-zero Revision.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**. Knative is a CNCF graduated project as of 11 September 2025, license Apache-2.0.

## What you will learn

1. The Serving objects: Service, Configuration, Revision, and Route.
2. How to install Serving from the pinned YAML release.
3. How scale to zero works, and when to keep a minimum replica.
4. How Eventing Brokers and Triggers deliver CloudEvents.

![A request hits the activator when replicas are zero, then the autoscaler brings a Revision Pod up.](/diagrams/k8s-from-zero-97-serverless-knative/knative-request-path.svg)

## Serving objects

The [Serving overview](https://knative.dev/docs/serving/) names four resources. A `service.serving.knative.dev` Service manages the lifecycle of the workload. A Configuration holds desired state. Each change creates an immutable Revision. A Route maps a network endpoint to one or more Revisions, including fractional traffic.

The current Serving release on 1 January 2027 is **knative-v1.24.2**. Install the CRDs, then the core components:

```shell
kubectl apply -f https://github.com/knative/serving/releases/download/knative-v1.24.2/serving-crds.yaml
```

```shell
kubectl apply -f https://github.com/knative/serving/releases/download/knative-v1.24.2/serving-core.yaml
```

Serving also needs a networking layer such as Kourier, Contour, or Istio. Install Kourier and set it as the ingress class, as the Serving install docs show:

```shell
kubectl apply -f https://github.com/knative-extensions/net-kourier/releases/download/knative-v1.24.2/kourier.yaml
```

```shell
kubectl patch configmap/config-network --namespace knative-serving --type merge --patch '{"data":{"ingress-class":"kourier.ingress.networking.knative.dev"}}'
```

After install, watch the Serving Pods:

```shell
kubectl get pods -n knative-serving
```

List Knative Services:

```shell
kubectl get ksvc
```

## Scale to zero

[Scale to zero](https://knative.dev/docs/serving/autoscaling/scale-to-zero/) can be enabled only with the Knative Pod Autoscaler, and only globally. The ConfigMap key is `enable-scale-to-zero`. The default is `true`. There is no per-revision setting for that flag.

When the last replica is gone, a new request hits the activator. The autoscaler scales the Revision up, and the Pod serves the request. That path is a cold start. If latency matters, set a minimum scale on the Revision so at least one Pod stays up.

`scale-to-zero-pod-retention-period` is the minimum time the last Pod stays after the autoscaler decides to scale to zero. The default is `0s`. It can be set globally or per Revision.

## Traffic split and gradual rollout

![A Route can send a percent of traffic to the latest Revision and pin the rest to a named Revision.](/diagrams/k8s-from-zero-97-serverless-knative/revision-traffic-split.svg)

A Route can pin a percent of traffic to a named Revision and send the rest to the latest ready Revision. The [gradual rollout](https://knative.dev/docs/serving/rolling-out-latest-revision/) page says that when traffic points at a Configuration, a newly ready Revision takes 100% of that target at once. The annotation `serving.knative.dev/rollout-duration` shifts that latest traffic gradually, starting at 1%.

List Revisions:

```shell
kubectl get revisions
```

## Eventing

The current Eventing release on 1 January 2027 is **knative-v1.24.1**. Install the Eventing CRDs, then the core components:

```shell
kubectl apply -f https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-crds.yaml
```

```shell
kubectl apply -f https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-core.yaml
```

A [Broker](https://knative.dev/docs/eventing/brokers/) is a namespaced event mesh. Producers POST CloudEvents to the Broker. Triggers filter events and deliver them to sinks.

![Producers POST CloudEvents to a Broker. Triggers filter events and deliver them to sinks.](/diagrams/k8s-from-zero-97-serverless-knative/eventing-broker.svg)

One Broker per namespace is enough for most teams. Separate Brokers can help when audit rules differ, for example between events that contain personal data and events that do not.

List Brokers:

```shell
kubectl get brokers
```

Sources emit events. Delivery details depend on the Broker class. The producer still sees a discoverable HTTP endpoint.

## Commands from this lesson

```shell
kubectl apply -f https://github.com/knative/serving/releases/download/knative-v1.24.2/serving-crds.yaml
```

```shell
kubectl apply -f https://github.com/knative/serving/releases/download/knative-v1.24.2/serving-core.yaml
```

```shell
kubectl apply -f https://github.com/knative-extensions/net-kourier/releases/download/knative-v1.24.2/kourier.yaml
```

```shell
kubectl patch configmap/config-network --namespace knative-serving --type merge --patch '{"data":{"ingress-class":"kourier.ingress.networking.knative.dev"}}'
```

```shell
kubectl get pods -n knative-serving
```

```shell
kubectl get ksvc
```

```shell
kubectl get revisions
```

```shell
kubectl apply -f https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-crds.yaml
```

```shell
kubectl apply -f https://github.com/knative/eventing/releases/download/knative-v1.24.1/eventing-core.yaml
```

```shell
kubectl get brokers
```

## Troubleshooting

- **ksvc stays not Ready.** Check Serving Pods, then the networking layer. A missing ingress class leaves Routes without an address.
- **First request times out after idle.** That is a cold start. Raise min scale, or lengthen the client timeout.
- **New Revision takes all traffic at once.** The Service points at latest, and `rollout-duration` is unset.
- **Events never reach the sink.** The Trigger filter does not match, or the Broker is not Ready. Describe both objects.

## Recap

- A Knative Service owns Configuration, Revisions, and a Route.
- Scale to zero is a global KPA setting, default true, with a cold start.
- Split traffic by percent, and use `rollout-duration` for a gradual latest shift.
- Eventing Brokers accept CloudEvents. Triggers deliver them to sinks.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "ksvc"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl get ksvc"
        text: "List Knative Services, their URLs, and the latest ready Revision."
      - token: "kubectl get revisions"
        text: "List immutable Revisions created from Configuration changes."
  - kind: "link"
    label: "Knative Serving overview"
    href: "https://knative.dev/docs/serving/"
```
