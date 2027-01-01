---
title: "Kubernetes from Zero, part 89: Progressive delivery"
description: "Shift traffic with blue/green and canary steps, then pause a rollout when an analysis gate fails its metric checks."
pubDate: "2027-02-08T22:00:00Z"
series: k8s-from-zero
series_order: 89
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - progressive-delivery
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-89-progressive-delivery-6e74e568.jpg
heroAlt: "Cream crates travel a navy track while others sit on a rust track under an open cream gate."
author: desk-bot
lessonKit:
  id: k8s-89
wildness:
  rating: 2
  verified: "Argo Rollouts v1.11.0 installed; blue-green and canary YAML applied"
  claimed: "Flagger release and docs opened 1 Jan 2027; Flagger was not installed"
verdict: "Move a slice of traffic, measure it, then continue. A failed analysis stops the shift."
sources:
  - title: "Argo Rollouts concepts"
    url: https://argo-rollouts.readthedocs.io/en/stable/concepts/
  - title: "Argo Rollouts blue-green"
    url: https://argo-rollouts.readthedocs.io/en/stable/features/bluegreen/
  - title: "Argo Rollouts canary"
    url: https://argo-rollouts.readthedocs.io/en/stable/features/canary/
  - title: "Argo Rollouts analysis"
    url: https://argo-rollouts.readthedocs.io/en/stable/features/analysis/
  - title: "Argo Rollouts releases"
    url: https://github.com/argoproj/argo-rollouts/releases/latest
  - title: "Flagger canary deployments"
    url: https://docs.flagger.app/usage/how-it-works
  - title: "Flagger releases"
    url: https://github.com/fluxcd/flagger/releases/latest
  - title: "Kubernetes Deployments"
    url: https://kubernetes.io/docs/concepts/workloads/controllers/deployment/
---

A Deployment rolling update replaces Pods. It does not, by itself, send a measured slice of traffic to the new version and stop if error rate rises. Progressive delivery adds that traffic split and a check. This lesson covers blue/green and canary with Argo Rollouts, and names Flagger as the Flux-family alternative.

On 1 January 2027 this lab installed Argo Rollouts **v1.11.0** with server-side apply, then applied the blue-green Rollout, the canary Rollout, and the AnalysisTemplate. Client-side `kubectl apply` of the Rollouts install manifest failed because the CRD annotations exceeded 262144 bytes. Flagger was not installed. YAML follows the cited docs.

Checked on 1 January 2027: Argo Rollouts **v1.11.0** (9 December 2026), license **Apache-2.0**. Flagger **v1.45.0** (1 September 2026), license **Apache-2.0**. The Flagger CNCF project page returned 404. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. How blue/green keeps an active Service and a preview Service.
2. How a canary strategy sets weight, pauses, and then continues.
3. How an analysis gate reads a metric and aborts the rollout.
4. How Flagger expresses the same idea with a Canary resource.

![Blue/green sends live traffic to one version and preview traffic to the other.](/diagrams/k8s-from-zero-89-progressive-delivery/blue-green.svg)

## Blue/green

[Argo Rollouts](https://argo-rollouts.readthedocs.io/en/stable/concepts/) uses a `Rollout` in place of a Deployment when you want these strategies. A [blue-green](https://argo-rollouts.readthedocs.io/en/stable/features/bluegreen/) strategy names two Services. The active Service receives live traffic. The preview Service receives the new ReplicaSet so you can test it before the switch.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: web
spec:
  replicas: 4
  strategy:
    blueGreen:
      activeService: web-active
      previewService: web-preview
      autoPromotionEnabled: false
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: example/web:2
```

With `autoPromotionEnabled: false`, the new ReplicaSet stays on preview until you promote it. Promotion moves the active Service selector to the new ReplicaSet. The old ReplicaSet remains for a rollback window.

```shell
kubectl get rollouts
```

That command lists Rollout objects when the CRD is installed.

## Canary steps

A [canary](https://argo-rollouts.readthedocs.io/en/stable/features/canary/) strategy shifts traffic in steps. `setWeight` is the percent sent to the new version. `pause` waits for a duration, or waits until you promote.

![A canary moves 20 percent, pauses, then 50 percent, then 100 percent.](/diagrams/k8s-from-zero-89-progressive-delivery/canary-steps.svg)

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Rollout
metadata:
  name: web
spec:
  replicas: 5
  strategy:
    canary:
      steps:
        - setWeight: 20
        - pause: {duration: 5m}
        - setWeight: 50
        - pause: {duration: 5m}
        - setWeight: 100
  selector:
    matchLabels:
      app: web
  template:
    metadata:
      labels:
        app: web
    spec:
      containers:
        - name: web
          image: example/web:2
```

Without a traffic router, weight is approximated by replica counts. With a supported ingress or mesh, Rollouts can set the actual traffic percent. Read the canary docs for the router you run.

## Analysis gates

An [analysis](https://argo-rollouts.readthedocs.io/en/stable/features/analysis/) step queries a metric provider such as Prometheus. The step has a success condition. A failed analysis aborts the rollout and returns traffic to the stable version.

![The analysis gate reads a metric. Pass continues the canary. Fail aborts it.](/diagrams/k8s-from-zero-89-progressive-delivery/analysis-gate.svg)

```yaml
apiVersion: argoproj.io/v1alpha1
kind: AnalysisTemplate
metadata:
  name: success-rate
spec:
  metrics:
    - name: success-rate
      interval: 1m
      successCondition: result[0] >= 0.95
      provider:
        prometheus:
          address: http://prometheus.monitoring.svc:9090
          query: |
            sum(rate(http_requests_total{status!~"5.."}[5m]))
            /
            sum(rate(http_requests_total[5m]))
```

A canary step can then run that template:

```yaml
- analysis:
    templates:
      - templateName: success-rate
```

The query above is an example shape. Use the metric names your application actually exports.

## Flagger

[Flagger](https://docs.flagger.app/usage/how-it-works) watches a Deployment and creates a canary Deployment. A `Canary` resource names the target, the analysis interval, the step weight, and the metric checks. Flagger talks to a mesh or ingress to shift traffic. It fits a Flux cluster that already has those pieces. Argo Rollouts fits a cluster that already uses Argo CD and wants a Rollout object.

Pick one progressive-delivery controller. Two controllers shifting the same Service fight each other.

## Try it

```shell
kubectl get rollouts
kubectl get analysistemplate
kubectl get canaries --all-namespaces
```

On a cluster without those CRDs, kubectl reports that the resource types are missing. After Argo Rollouts v1.11.0 was installed on 1 January 2027, `kubectl get rollouts` listed the sample Rollouts and `kubectl get analysistemplate` listed `success-rate`. `kubectl get canaries --all-namespaces` still failed because Flagger was not installed.

## When it goes wrong

- **The new version is live and preview is empty.** The Rollout already promoted, or `autoPromotionEnabled` is true.
- **Canary weight stays at 0.** The traffic router is missing, or the step is paused waiting for promotion.
- **Analysis never starts.** The AnalysisTemplate name does not match, or Prometheus is unreachable.
- **A failed analysis does not restore the old version.** Read the Rollout status. Abort and promotion settings decide what happens next.

## Recap

- Blue/green keeps active and preview Services and switches after a check.
- Canary steps set weight and pause between shifts.
- An analysis gate queries a metric and can abort the rollout.
- Flagger expresses the same loop with a Canary resource.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, the Argo project, or the Flagger project.*

```rail
id: "list-rollouts"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get rollouts"
        text: "List Argo Rollout objects and their current strategy status."
      - token: "kubectl get analysistemplate"
        text: "List AnalysisTemplate objects used as rollout gates."
      - token: "kubectl get canaries --all-namespaces"
        text: "List Flagger Canary objects in every namespace, if that CRD is installed."
```
