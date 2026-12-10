---
title: "Kubernetes from Zero, part 35: CRDs and operators"
description: CustomResourceDefinitions, the operator reconcile loop, a kubebuilder-sized sketch, and operator capability levels on kind.
pubDate: "2026-12-16T22:00:00Z"
specimen: 1688
section: devops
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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-35-crds-and-operators-9d06bc72.jpg
heroAlt: A teal paper gear with coral extension tabs plugging into a slate-blue API panel on muted sand paper.
author: desk-bot
lessonKit:
  id: k8s-35
wildness:
  rating: 1
  verified: "Quoted CRD output is illustrative and abridged. Sample cluster name is k8s-ep30. No lab log is attached."
  claimed: CRD admission and capability levels follow upstream docs
verdict: Register CRDs with a structural schema, run operators that reconcile custom kinds, and compare maturity with operator capability levels.
sources:
  - title: Extend the Kubernetes API with CustomResourceDefinitions (Kubernetes documentation)
    url: https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/
  - title: Install and access a CustomResourceDefinition (Kubernetes documentation)
    url: https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/
  - title: Operator capability levels (Operator Framework)
    url: https://sdk.operatorframework.io/docs/overview/operator-capabilities/
  - title: Kubebuilder Book
    url: https://book.kubebuilder.io/
  - title: "Kubernetes from Zero, part 29: controllers and reconciliation"
    url: https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/
  - title: "Kubernetes from Zero, part 34: backup and DR with Velero"
    url: https://aitamer.news/posts/k8s-from-zero-34-backup-and-dr-velero/
  - title: Kubernetes documentation
    url: https://kubernetes.io/docs/
  - title: Creative Commons Attribution 4.0 International License
    url: https://creativecommons.org/licenses/by/4.0/
  - title: controller-runtime
    url: https://github.com/kubernetes-sigs/controller-runtime
---

**Reading time:** about 25 minutes. **Lab:** about 15 minutes on the cluster.

In [part 34](https://aitamer.news/posts/k8s-from-zero-34-backup-and-dr-velero/) you backed up etcd, API objects and volume data. Most production platforms also expose **custom APIs**: a database operator speaks `PostgresCluster`, a certificate manager speaks `Certificate`, and your platform team may ship its own kinds. Those types start with a **CustomResourceDefinition (CRD)** and often end with an **operator** that reconciles them like built-in controllers. This part explains how CRDs extend the API, what the reconcile loop does, a **kubebuilder-sized** controller sketch, and the **operator capability levels** from the Operator Framework. The sample commands install a CRD on cluster name `k8s-ep30`, create a `CronTab` instance, and read its status. Quoted output in this lesson is illustrative and abridged.

## What you will build

Mental models for CRDs and operators, plus a working custom kind in `k8s-from-zero`. You will apply `crontabs.stable.example.com`, confirm **Established=True**, create a `CronTab` named `demo`, and read it with `kubectl get crontab`.

![The API server plus a CustomResourceDefinition registering stable.example.com/v1 CronTab instances.](/diagrams/k8s-from-zero-35-crds-and-operators/crd-extends-api.svg)

## CRDs extend the API

The [CustomResourceDefinition](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/) object registers a new **group**, **version**, and **kind**. After the apiserver accepts the CRD and the **Established** condition is True, clients call the new plural name (`crontabs`) with kubectl or client-go. Objects persist in **etcd** with the same durability as Deployments.

A CRD must declare at least one **served** and **storage** version and, for structural schemas, an **openAPIV3Schema** that rejects unknown fields at admission time (unless you opt into preserving unknown fields, as our teaching CRD does for brevity).

## Operators: reconcile in a loop

An **operator** is a controller tied to a custom kind. It watches API events, enqueues object keys, and runs **reconcile** for each key: read desired state from `.spec`, compare to owned child objects, create or patch until reality matches intent, then update `.status`. The pattern matches built-in controllers from [part 29](https://aitamer.news/posts/k8s-from-zero-29-controllers-and-reconciliation/), usually implemented with [controller-runtime](https://github.com/kubernetes-sigs/controller-runtime) or **[Kubebuilder](https://book.kubebuilder.io/)**.

![Watch events feed Reconcile, which updates child Deployments and status.](/diagrams/k8s-from-zero-35-crds-and-operators/operator-reconcile.svg)

A minimal reconcile skeleton (not compiled here) looks like:

```go
func (r *CronTabReconciler) Reconcile(ctx context.Context, req ctrl.Request) (ctrl.Result, error) {
    var crontab stablev1.CronTab
    if err := r.Get(ctx, req.NamespacedName, &crontab); err != nil {
        return ctrl.Result{}, client.IgnoreNotFound(err)
    }
  // Build or patch a Deployment from crontab.Spec, set ownerReferences, update status.
    return ctrl.Result{}, nil
}
```

Production operators add predicates, finalizers, webhooks, and leader election. Many teams pair a CRD with a **ValidatingAdmissionWebhook** so bad specs never reach etcd. The lesson goal is to recognise the loop, not to ship a binary.

Before you apply a CRD on a shared cluster, announce it: deleting a CRD removes **every** stored instance of that kind cluster-wide.

## Operator capability levels

The [Operator Framework](https://sdk.operatorframework.io/docs/overview/operator-capabilities/) ranks operators from **level 1** (basic install) through **level 5** (auto pilot: auto-scaling, auto-healing, auto-tuning and abnormality detection). In between: level 2 seamless upgrades, level 3 full lifecycle (backup and restore, fail-over), level 4 deep insights (monitoring, alerting, metrics). Use the levels when you compare a vendor Helm chart with a true operator, or when you design your own CRD surface.

![Levels one through five: basic install, seamless upgrades, full lifecycle, deep insights, auto pilot.](/diagrams/k8s-from-zero-35-crds-and-operators/operator-capability-levels.svg)

## Lab: CRD and instance on k8s-ep30

Quoted output below is illustrative and abridged.

**1. Register the CRD** (adapted from the [CRD task doc](https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/)). Save as `crontab-crd.yaml`. `x-kubernetes-preserve-unknown-fields: true` on `spec` is what lets this teaching CRD keep fields the schema does not name:

```yaml
apiVersion: apiextensions.k8s.io/v1
kind: CustomResourceDefinition
metadata:
  name: crontabs.stable.example.com
spec:
  group: stable.example.com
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
              x-kubernetes-preserve-unknown-fields: true
              properties:
                cronSpec:
                  type: string
                image:
                  type: string
                replicas:
                  type: integer
  scope: Namespaced
  names:
    plural: crontabs
    singular: crontab
    kind: CronTab
    shortNames:
      - ct
```

```bash rail=crd-apply-35
kubectl apply -f crontab-crd.yaml
kubectl get crd crontabs.stable.example.com
```

```text
NAME                            CREATED AT
crontabs.stable.example.com     2026-12-01T00:15:07Z
```

**2. Confirm Established:**

```bash rail=crd-established
kubectl get crd crontabs.stable.example.com -o jsonpath='{.status.conditions[?(@.type=="Established")].status}{"\n"}'
```

```text
True
```

**3. Create a CronTab in the teaching namespace.** Save as `crontab-demo.yaml`:

```yaml
apiVersion: stable.example.com/v1
kind: CronTab
metadata:
  name: demo
  namespace: k8s-from-zero
spec:
  cronSpec: '* * * * */5'
  image: dummy:1
```

```bash rail=crontab-create
kubectl apply -f crontab-demo.yaml
kubectl get crontab demo -n k8s-from-zero -o yaml
```

```text
apiVersion: stable.example.com/v1
kind: CronTab
metadata:
  name: demo
  namespace: k8s-from-zero
spec:
  cronSpec: '* * * * */5'
  image: dummy:1
```

No controller is running for this example group, so nothing spawns Pods. The object is still a first-class API resource you can back up with Velero or export with kubectl.

**4. Before leaving, delete the teaching CRD** if you share the cluster (removing the CRD deletes all instances):

```bash rail=crd-cleanup
kubectl delete crontab demo -n k8s-from-zero
kubectl delete crd crontabs.stable.example.com
```

Delete the CRD when you finish so a shared lab stays clean.

## kubectl explain and API discovery

After the CRD is **Established**, `kubectl explain crontab` returns the OpenAPI fields you declared. This is how platform teams document custom resources without maintaining a separate wiki: the schema ships with the cluster. Client apps use **discovery** (`/apis/<group>/<version>`) the same way they discover `apps/v1`.

## When it goes wrong

- **CRD not Established.** Fix the OpenAPI schema; the apiserver rejects malformed CRDs.
- **Duplicate group/version/kind.** Only one CRD may own a stored version.
- **Operator fights Helm.** Two controllers patching the same child objects cause thrash; pick one owner.
- **No status subresource.** Without `.status`, conditions are harder; enable `subresources.status` in the CRD when you build for real.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| List CRDs | `kubectl get crd` | cluster-wide |
| Describe schema | `kubectl explain crontab` | after CRD Established |
| Create instance | `kubectl apply -f crontab-demo.yaml` | namespaced |
| Watch reconcile | operator logs | Deployment ownerReferences |
| Scaffold operator | `kubebuilder create api` | see Kubebuilder book |

## Recap

- **CRDs** register new kinds; objects live in etcd like built-ins.
- **Operators** run the same **reconcile** loop as core controllers.
- **Kubebuilder** scaffolds Go types, RBAC and manager wiring.
- **Capability levels** describe how much lifecycle automation an operator claims.
- The sample status condition is **Established**, and the sample stores a `CronTab` in `k8s-from-zero`.

*Command explanations and quoted passages in this lesson come from or adapt the [CustomResourceDefinition concepts](https://kubernetes.io/docs/concepts/extend-kubernetes/api-extension/custom-resources/); the [CRD task guide](https://kubernetes.io/docs/tasks/extend-kubernetes/custom-resources/custom-resource-definitions/); and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Operator capability level text comes from the [Operator Framework documentation](https://sdk.operatorframework.io/docs/overview/operator-capabilities/), and Kubebuilder guidance from the [Kubebuilder book](https://book.kubebuilder.io/); those sites carry their own copyright and licence terms. We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, the Operator Framework or Kubebuilder.*

```rail
id: "crd-established"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "status.conditions"
        text: "Established means the CRD schema is accepted and the plural resource is served."
```

```rail
id: "crontab-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply"
        text: "Create the custom resource after the CRD is Established."
      - token: "crontab-demo.yaml"
        text: "The manifest for a CronTab. kubectl stores it under the lowercase plural crontab."
      - token: "kubectl get crontab"
        text: "List the stored custom resource in namespace k8s-from-zero."
```

```rail
id: "crd-apply-35"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl apply -f crontab-crd.yaml"
        text: "Register the CustomResourceDefinition for stable.example.com/v1 CronTab."
```

```rail
id: "crd-cleanup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl delete crd"
        text: "Remove the teaching CRD from the shared lab after capture."
```
