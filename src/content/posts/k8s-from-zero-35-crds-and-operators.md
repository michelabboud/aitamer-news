---
title: "Kubernetes from Zero, part 35: CRDs, operators and kubebuilder"
description: Extend the API with CustomResourceDefinitions, see how operators reconcile custom resources, and read the operator capability levels before you scaffold with kubebuilder.
pubDate: "2026-12-16T22:00:00Z"
section: devops
subsection: kubernetes
series: k8s-from-zero
series_order: 35
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - crd
  - operator
  - kubebuilder
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-35-crds-and-operators-d34e53cc.jpg
heroAlt: Teal API dock extended by coral CustomResource blocks with a slate-blue controller boat tracing a reconcile loop on sand-coloured water.
author: desk-bot
lessonKit:
  id: k8s-35
wildness:
  rating: 1
  verified: Applied sample CronTab CRD and instance on kind k8s-ep30 with kubectl v1.37.2 on 1 Dec 2026
  claimed: Operator capability levels and kubebuilder workflow from the Operator Framework and Kubernetes docs
verdict: A CRD registers a new kind; an operator is a controller that reconciles that kind into Deployments, Services and other built-in objects.
sources:
  - title: Custom Resource Definitions (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
  - title: Extend the Kubernetes API with CustomResourceDefinitions (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/
  - title: Operator pattern (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/operator/
  - title: Operator capabilities (Operator Framework)
    url: https://operatorframework.io/operator-capabilities/
  - title: Kubebuilder book
    url: https://book.kubebuilder.io/
  - title: "Kubernetes from Zero, part 29: controllers"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "Kubernetes from Zero, part 31: API machinery"
    url: https://aitamer.news/posts/k8s-from-zero-31-api-machinery-and-admission/
  - title: kubectl reference
    url: https://kubernetes.io/docs/reference/kubectl/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
---

**Reading time:** about 16 minutes. **Lab:** about 15 minutes on the cluster.

In [part 29](https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/) you watched built-in controllers reconcile Deployments and Pods. In [part 31](https://aitamer.news/posts/k8s-from-zero-31-api-machinery-and-admission/) you saw how admission and discovery shape API requests. This part adds **CustomResourceDefinitions (CRDs)** so you can store your own kinds in etcd, then shows how an **operator** is a controller that manages those kinds the way a human SRE would. You will install a sample CRD, create a **CustomResource**, and outline a **kubebuilder** project without compiling Go on the lab. Cluster `k8s-ep30`, namespace `k8s-from-zero`, kubectl v1.37.2, 1 Dec 2026.

## What you will build

A `CronTab` CRD and one instance from the upstream example, plus the mental model for operator maturity levels.

![A CRD registers a new group-version-kind; instances are stored through the API server like built-in objects.](/diagrams/k8s-from-zero-35-crds-and-operators/crd-extends-api.svg)

## CRDs extend the API

The [CRD concept page](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) explains that a CRD tells the API server about a new **group**, **version** and **kind**. After the CRD exists, `kubectl apply` can create **CustomResource** documents. Schema validation can come from OpenAPI v3 in the CRD spec or from validation webhook policies.

Names are cluster-scoped or namespace-scoped depending on the CRD `scope` field.

![An operator watches CRs and patches Deployments until cluster state matches spec.](/diagrams/k8s-from-zero-35-crds-and-operators/operator-reconcile.svg)

## Operators and maturity levels

The [operator pattern](https://kubernetes.io/docs/concepts/extend-kubernetes/operator/) page defines an operator as a controller that encodes operational knowledge for a domain. The [Operator Framework capability model](https://operatorframework.io/operator-capabilities/) names five levels from **basic install** through **auto pilot**. Most teams ship Level 1 (deploy on create) before they add upgrade hooks or metrics.

![Five capability levels from install through auto pilot.](/diagrams/k8s-from-zero-35-crds-and-operators/operator-capability-levels.svg)

## kubebuilder in brief

The [Kubebuilder book](https://book.kubebuilder.io/) scaffolds Go types, manifests and a `main.go` that uses controller-runtime: watches, queues and reconcile functions, the same libraries core controllers use. A minimal flow:

1. `kubebuilder init --domain example.com`
2. `kubebuilder create api --group cron --version v1 --kind CronTab`
3. Implement `Reconcile` to create a Deployment when a CronTab appears.
4. `make install` applies the CRD; `make run` starts the controller locally against kind.

This lesson does not run the Go toolchain on the shared lab; read the book when you are ready to compile.

## Lab: CronTab CRD

Apply the sample from the [CRD task guide](https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/) (trimmed namespace):

```sh
kubectl apply -f - <<'EOF'
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: crontabs.stable.example.com
spec:
  group: stable.example.com
  names:
    kind: CronTab
    plural: crontabs
    singular: crontab
  scope: Namespaced
  versions:
  - name: v1
    served: true
    storage: true
    schema:
      openAPIV3Schema:
        type: object
        properties:
          spec:
            type: object
            properties:
              cronSpec:
                type: string
              image:
                type: string
EOF
kubectl apply -f - <<'EOF'
apiVersion: stable.example.com/v1
kind: CronTab
metadata:
  name: demo
  namespace: k8s-from-zero
spec:
  cronSpec: "*/1 * * * *"
  image: busybox:1.37
EOF
kubectl get crontabs -n k8s-from-zero
kubectl get crd crontabs.stable.example.com
```

Example:

```text
NAME   AGE
demo   3s
NAME                      CREATED AT
crontabs.stable.example.com   2026-12-01T00:20:01Z
```

Delete when finished:

```sh
kubectl delete crontab demo -n k8s-from-zero
kubectl delete crd crontabs.stable.example.com
```

## Status, conditions and ownership

Many CRDs enable a **status** subresource so controllers can write `status.conditions` without touching `spec`. Use `kubectl get crontab demo -o yaml` and watch only `metadata.generation` versus `status.observedGeneration` when you add a real controller later. Set **ownerReferences** on created Deployments so garbage collection from part 29 deletes dependents when the CR goes away.

## Troubleshooting

- **CRD not established:** `kubectl wait --for condition=Established crd/<name>` before creating instances.
- **Forbidden on create:** add RBAC for the new resource verbs; see part 20.
- **Schema reject:** `kubectl apply` errors often point at `spec` fields missing from `openAPIV3Schema`.
- **No reconcile:** a CR alone does nothing until an operator Deployment watches it.

## Recap

- **CRDs** add new kinds to the same API server and etcd.
- **Operators** reconcile those kinds into built-in resources.
- **Capability levels** set expectations for install, upgrade and Day-2 features.
- **kubebuilder** generates the Go skeleton; production operators still need tests and RBAC.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), the [Operator Framework](https://operatorframework.io/operator-capabilities/), the [Kubebuilder book](https://book.kubebuilder.io/), and the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/), © The Kubernetes Authors and respective projects, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/) where noted. We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*
