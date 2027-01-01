---
title: "Kubernetes from Zero, part 60: Helm, Kustomize and helmfile"
description: "Compare Helm packaging with Kustomize overlays, then use helmfile when many releases must stay in git."
pubDate: "2027-01-10T22:00:00Z"
series: k8s-from-zero
series_order: 60
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
  - kustomize
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-60-helm-vs-kustomize-f7e802f7.jpg
heroAlt: "A coral paper ship's wheel stands on a sand path that forks toward stacked sand islands topped by a navy paper obelisk, among teal paper plants on navy water."
author: desk-bot
lessonKit:
  id: k8s-60
wildness:
  rating: 2
  verified: "kubectl kustomize v5.8.1 and helmfile 1.10.0 template ran on 1 Jan 2027"
  claimed: "Helm post-render rules from helm.sh; helmfile apply still needs a live cluster"
verdict: "Helm packages and records releases. Kustomize patches plain YAML. helmfile keeps many Helm releases in one git spec."
sources:
  - title: "Kustomize"
    url: https://kustomize.io/
  - title: "The Kustomization File"
    url: https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/
  - title: "Advanced Helm Techniques"
    url: https://helm.sh/docs/topics/advanced/
  - title: "Helmfile"
    url: https://helmfile.readthedocs.io/en/latest/
  - title: "Kubernetes from Zero, part 59: publishing Helm charts"
    url: https://aitamer.news/posts/k8s-from-zero-59-helm-publishing/
---

[Part 59](https://aitamer.news/posts/k8s-from-zero-59-helm-publishing/) packaged a chart and explained how consumers fetch it. Teams still have to choose how they customise Kubernetes YAML. Helm renders templates from values and records a release. Kustomize starts from plain YAML and applies overlays. helmfile sits above Helm and keeps many releases in one declarative file. This lesson compares those three tools and runs a Kustomize overlay locally.

`kubectl` v1.37.2 reported Kustomize `v5.8.1` on 1 January 2027. `kubectl kustomize` rendered the lab overlay that day, and `kubectl apply -k` created Deployment `lab-web` with two Ready replicas. The [Kustomize](https://kustomize.io/) home page, the [kustomization file](https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/) reference, the [advanced Helm](https://helm.sh/docs/topics/advanced/) page, and the [helmfile](https://helmfile.readthedocs.io/en/latest/) docs were opened the same day. The Helm advanced page still carries a Helm 4 warning; the post-render section on that page does describe Helm 4 hook behaviour. helmfile `v1.10.0` ran `helmfile template` against the local chart. `helmfile apply` was not run.

Reading time is about 20 minutes. The Kustomize lab is about 15 minutes. A helmfile apply is optional and needs Helm plus a cluster.

## What you will build

1. A comparison you can use when a chart, a pile of YAML, or a fleet of releases is the real problem.
2. A Kustomize base and a `lab` overlay with `namePrefix`, labels, and replicas.
3. A reading of Helm post-renderers and Helm 4 hook streams.
4. A first `helmfile.yaml` with two releases.

![Helm renders templates from values into a named release. Kustomize starts from plain YAML bases and applies overlays.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/helm-vs-kustomize.svg)

## When Helm is the right tool

Helm is a package manager. A chart is a versioned archive. A release is one install of that archive, with history stored in the cluster. Parts 55 to 59 used that model: values, templates, dependencies, hooks, tests, and publish.

Choose Helm when you need a named release, rollback, chart dependencies, or a package other people can install. The cost is a template language and a release record. A values file is the supported way to change a chart you do not own.

## When Kustomize is the right tool

[Kustomize](https://kustomize.io/) customises Kubernetes YAML without a template language. It is built into `kubectl` as `kubectl apply -k` and `kubectl kustomize`. A `kustomization.yaml` lists resources and transformers.

The [kustomization file](https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/) reference describes a base as a directory with its own `kustomization.yaml`, and an overlay as a kustomization that lists that base under `resources`. Overlays add prefixes, labels, patches, and replica counts.

A typical layout:

```text
base/
  kustomization.yaml
  deployment.yaml
overlays/
  lab/
    kustomization.yaml
```

`base/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
```

`overlays/lab/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - ../../base
namePrefix: lab-
labels:
  - pairs:
      env: lab
replicas:
  - name: web
    count: 2
```

`commonLabels` still works, and `kubectl kustomize` printed `Warning: 'commonLabels' is deprecated. Please use 'labels' instead.` The `labels` field is the current form.

![The base holds a Deployment. The lab overlay sets namePrefix lab-, labels env=lab, and replicas 2.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/kustomize-base-overlay.svg)

On 1 January 2027, `kubectl kustomize overlays/lab` printed a Deployment named `lab-web` with `replicas: 2` and label `env: lab` on the object, the selector, and the Pod template. `kubectl apply -k overlays/lab` then created that Deployment, and both replicas became Ready.

Kustomize has no release history of its own. Git is the history. Rollback is `git revert` plus another apply. That is enough when you own the YAML and do not need chart packaging.

## Helm and Kustomize together

The [advanced Helm](https://helm.sh/docs/topics/advanced/) page documents post-renderers. A post-renderer is any executable that reads rendered manifests on stdin and writes valid manifests on stdout. Helm can call it on `install`, `upgrade`, and `template`:

```bash
helm template myrelease ./web --post-renderer ./kustomize-wrapper.sh
```

That path lets you patch a chart you do not want to fork. Everyone who upgrades the release must use the same renderer, or the live objects drift.

Helm 4 sends hooks and templates to the post-renderer together by default (`combined`). Helm 3 never sent hooks to post-renderers. If a Kustomize patch targets a resource that exists only in templates, the Helm docs say to use the `nohooks` strategy. Flux helm-controller defaults to `nohooks` for that reason. The strategy is a Go SDK option; the CLI still takes `--post-renderer`.

Kustomize also has a `helmCharts` generator that inflates a chart into a kustomization. That is useful when the rest of the stack is already Kustomize. You then lose Helm's release object unless you still install with Helm.

## helmfile for many releases

[Helmfile](https://helmfile.readthedocs.io/en/latest/) is a declarative spec for Helm releases. The docs homepage still tells v0.x users to upgrade to v1.1, and it says helmfile supports Helm 3 and Helm 4. On 1 January 2027 the latest GitHub release was helmfile `v1.10.0`. The `helmfile` binary calls `helm`, so Helm must already be installed. helmfile `v1.1.9` failed against Helm 4.3.3 because that Helm no longer accepts `helm version --client`. Use a helmfile release that supports Helm 4.

A small file:

```yaml
repositories:
  - name: prometheus-community
    url: https://prometheus-community.github.io/helm-charts

releases:
  - name: my-prometheus
    namespace: monitoring
    createNamespace: true
    chart: prometheus-community/prometheus
    values:
      - server:
          persistentVolume:
            enabled: false
```

![helmfile.yaml lists repositories and releases. helmfile apply calls helm.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/helmfile-releases.svg)

The documented loop is `helmfile diff` to preview, then `helmfile apply` to install or upgrade what changed. `helmfile destroy` removes the releases. Selectors such as `--selector tier=frontend` limit which releases run.

helmfile can also apply kustomizations. Use it when git should declare a set of Helm releases and environments. Use plain Helm when you have one chart. Use plain Kustomize when you have YAML and no chart.

## How to choose

| Need | Tool |
|---|---|
| Versioned package, rollback, hooks | Helm |
| Patch YAML you already have | Kustomize |
| Patch a rendered chart without a fork | Helm post-renderer |
| Many Helm releases in one git spec | helmfile |

A common production split is Helm for third-party charts, Kustomize for first-party YAML, and helmfile or a GitOps controller when the cluster has dozens of releases.

## A first-party app, start to finish

Suppose the web app from earlier lessons is yours. You write the Deployment, Service, and ConfigMap as plain YAML. Kustomize is a good fit: one base, a `lab` overlay with one replica, a `prod` overlay with three replicas, a PodDisruptionBudget, and a production image tag. Git holds the overlays. `kubectl apply -k overlays/prod` or a GitOps controller applies them.

Suppose instead you install a third-party database. The vendor ships a Helm chart with dozens of values, CRDs, and a test hook. Helm is a good fit: pin the chart version, keep a values file in git, and `helm upgrade --install`. Forking that chart into Kustomize YAML throws away the vendor's upgrade path.

Suppose the cluster has twenty Helm releases across monitoring, ingress, and certificates. helmfile or a GitOps Helm controller keeps the list, the versions, and the values in git. A wiki page of `helm upgrade` commands does not.

That split is the practical answer to "Helm or Kustomize". Use each tool on the objects it owns. Use a post-renderer only when you must patch a chart you cannot change and you can keep the renderer identical on every upgrade.

## Read the rendered YAML

Whether you use Helm or Kustomize, the last check is the rendered YAML. `helm template` and `kubectl kustomize` both print what would be applied. Read names, labels, image tags, and replica counts before you touch a cluster. A tool that hides the render makes incidents slower.

## Local lab

1. Create the `base` and `overlays/lab` files shown above. Put a one-replica `web` Deployment in `base/deployment.yaml` with label `app: web`.
2. Run `kubectl kustomize overlays/lab`.
3. Confirm the Deployment name is `lab-web`, `replicas` is `2`, and `env: lab` appears on the selector.
4. Change the overlay replica count to `3`, render again, and confirm the new count.
5. Run `helm template demo ./web` from part 58 if that chart is still on disk, and compare the templated names with the Kustomize names.

Expected results: Kustomize prints YAML only. It does not contact a cluster. The overlay changes name, labels, and replicas without editing the base file.

## helmfile template ran here

On 1 January 2027 helmfile `v1.10.0` ran `helmfile template` for a release that pointed at the local `web` chart. The render included the cache subchart objects. `helmfile diff` and `helmfile apply` were not executed. If you try them, install Helm first, pin helmfile `v1.10.0` or a later Helm 4 compatible release, and run `helmfile diff` before `apply`.

## Optional cluster lab

Safety: `kubectl apply -k` creates or updates objects in the current namespace. `kubectl delete -k overlays/lab` removes them.

```bash
kubectl apply -k overlays/lab
kubectl get deploy lab-web
kubectl delete -k overlays/lab
```

## Patches and images

Overlays often need a patch, not only a replica count. A strategic merge patch can change the container image:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web
spec:
  template:
    spec:
      containers:
        - name: web
          image: nginx:1.27.4
```

Save that as `overlays/lab/image-patch.yaml` and add it under `patches` in the overlay kustomization. The patch `metadata.name` must match the base name `web`, because `namePrefix` runs as a transformer after resources are loaded. If you patch `lab-web`, Kustomize will not find the object.

The `images` field is the shorter way to retag:

```yaml
images:
  - name: nginx
    newTag: "1.27.4"
```

`configMapGenerator` builds a ConfigMap and can append a content hash to the name, so a config change rolls the Pods that mount it. That hash suffix is one reason people keep first-party YAML in Kustomize even when third-party apps arrive as Helm charts.

## GitOps and drift

Kustomize and Helm both show up in GitOps controllers. Flux and Argo CD can apply a kustomization or install a Helm chart. The controller, not your laptop, becomes the apply loop. Keep the git spec complete: values files, overlay patches, and chart versions. A manual `kubectl edit` on a GitOps-managed object is drift and will be overwritten or flagged.

helmfile fits the same git habit. `helmfile diff` is the preview. `helmfile apply` is the converge. Environments in helmfile select different values files for lab and production without copying the whole release list.

If a team already stores everything as Helm releases, adding Kustomize on top without a rule creates two sources of truth. Pick one owner per object. A Helm release owns its objects. A Kustomize apply owns its objects. Mixing both on the same Deployment produces field-manager fights.

## Troubleshooting Kustomize

`kubectl kustomize` fails if `resources` points at a missing file. Paths are relative to the kustomization file.

A patch that does not apply usually has the wrong `kind`, `name`, or container `name`. Render the base first, then the overlay, and compare.

`commonLabels` still mutates selectors. The deprecation warning is the signal to move to `labels`. The lab overlay in this lesson already uses `labels`.

`kubectl apply -k` needs a cluster. `kubectl kustomize` does not. Render first, read the YAML, then apply.

## What to remember

- Helm packages charts and records releases. Kustomize overlays plain YAML.
- Prefer `labels` over deprecated `commonLabels`.
- Helm post-renderers can run Kustomize on rendered manifests. Helm 4 includes hooks in that stream by default.
- helmfile declares many Helm releases and calls `helm` to apply them.
- Helm, Kustomize, and helmfile solve different jobs: package a release, patch YAML, or declare many releases in git.
