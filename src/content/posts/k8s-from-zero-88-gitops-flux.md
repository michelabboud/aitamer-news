---
title: "Kubernetes from Zero, part 88: GitOps with Flux"
description: "Use Flux sources, Kustomizations, and HelmReleases to apply Git to a cluster, then close the loop with image automation."
pubDate: "2027-02-07T22:00:00Z"
series: k8s-from-zero
series_order: 88
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gitops
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-88-gitops-flux-147035cb.jpg
heroAlt: "Five paper gears sit in a row above a navy path, with cream cards leaving a slate tray and stacked crates on sand."
author: desk-bot
lessonKit:
  id: k8s-88
wildness:
  rating: 2
  verified: "Flux v2.10.2 installed; GitRepository and Kustomization applied"
  claimed: "Sample Git fetch needs working cluster DNS to github.com"
verdict: "Flux splits GitOps into sources, appliers, and optional image updates written back to Git."
sources:
  - title: "Flux documentation"
    url: https://fluxcd.io/flux/
  - title: "GitOps Toolkit components"
    url: https://fluxcd.io/flux/components/
  - title: "Flux GitRepository"
    url: https://fluxcd.io/flux/components/source/gitrepositories/
  - title: "Flux Kustomization"
    url: https://fluxcd.io/flux/components/kustomize/kustomization/
  - title: "Flux HelmRelease"
    url: https://fluxcd.io/flux/components/helm/helmreleases/
  - title: "Automate image updates to Git"
    url: https://fluxcd.io/flux/guides/image-update/
  - title: "Flux releases"
    url: https://github.com/fluxcd/flux2/releases/latest
  - title: "Flux CNCF project page"
    url: https://www.cncf.io/projects/flux/
  - title: "Kubernetes from Zero, part 87: GitOps with Argo CD"
    url: https://aitamer.news/posts/k8s-from-zero-87-gitops-argo-cd/
---

Part 87 used Argo CD as one GitOps controller with an Application object. Flux splits the same job across several controllers. A source controller fetches Git. A Kustomize or Helm controller applies the result. Image automation can write a new tag back to Git.

On 1 January 2027 this lab installed Flux **v2.10.2** from the release `install.yaml` and applied the GitRepository and Kustomization samples. The GitRepository did not become Ready while Pod DNS lookups for `github.com` timed out. YAML follows the cited docs.

Checked on 1 January 2027: Flux **v2.10.2** (10 December 2026), license **Apache-2.0**. The [Flux CNCF page](https://www.cncf.io/projects/flux/) records graduation on 30 November 2022. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. Which Flux controllers own sources, Kustomize, Helm, notifications, and image updates.
2. How a `GitRepository` becomes an Artifact that a `Kustomization` applies.
3. How a `HelmRelease` installs a chart from a source.
4. How image automation commits a new tag to Git, then lets Flux deploy that commit.

![Flux is a set of controllers, each owning its own custom resources.](/diagrams/k8s-from-zero-88-gitops-flux/flux-controllers.svg)

## Controllers and APIs

[Flux](https://fluxcd.io/flux/) keeps clusters in sync with sources of configuration, such as Git repositories, and can automate updates when new code is ready to deploy. The [GitOps Toolkit](https://fluxcd.io/flux/components/) lists:

- Source controllers: `GitRepository`, `OCIRepository`, `HelmRepository`, `HelmChart`, `Bucket`
- Kustomize controller: `Kustomization`
- Helm controller: `HelmRelease`
- Notification controller: `Provider`, `Alert`, `Receiver`
- Image automation: `ImageRepository`, `ImagePolicy`, `ImageUpdateAutomation`

```shell
kubectl get fluxcd -A
```

That command lists Flux resources across those APIs when the CRDs are installed.

## From source to cluster

![A GitRepository fetches a revision. A Kustomization applies that Artifact.](/diagrams/k8s-from-zero-88-gitops-flux/source-to-cluster.svg)

A [`GitRepository`](https://fluxcd.io/flux/components/source/gitrepositories/) fetches a Git revision and stores it as an Artifact:

```yaml
apiVersion: source.toolkit.fluxcd.io/v1
kind: GitRepository
metadata:
  name: podinfo
  namespace: default
spec:
  interval: 5m0s
  url: https://github.com/stefanprodan/podinfo
  ref:
    branch: master
```

`interval` is how often the source controller checks the remote. `status.artifact.revision` records the commit that was fetched.

A Flux [`Kustomization`](https://fluxcd.io/flux/components/kustomize/kustomization/) is not the same object as a `kustomization.yaml` file. It names a source, a path, and whether to prune:

```yaml
apiVersion: kustomize.toolkit.fluxcd.io/v1
kind: Kustomization
metadata:
  name: podinfo
  namespace: default
spec:
  interval: 10m
  targetNamespace: default
  sourceRef:
    kind: GitRepository
    name: podinfo
  path: "./kustomize"
  prune: true
  timeout: 1m
```

The Kustomization builds the path, applies the objects, and, when `prune` is true, deletes objects that left the current revision. On its interval it also dry-runs a server-side apply to detect drift.

## HelmRelease

A [`HelmRelease`](https://fluxcd.io/flux/components/helm/helmreleases/) tells the helm-controller to install or upgrade a chart. The chart comes from a `HelmRepository`, a `GitRepository`, or another supported source. Values can live in the HelmRelease or in a ConfigMap or Secret.

Use a Kustomization for plain YAML and Kustomize overlays. Use a HelmRelease when the desired state is a chart plus values. Both still pull from a source object.

## Image automation

![Image policy selects a tag. Automation commits it to Git. Flux deploys the commit.](/diagrams/k8s-from-zero-88-gitops-flux/image-update-loop.svg)

The [image update guide](https://fluxcd.io/flux/guides/image-update/) describes the loop:

1. Scan the registry and fetch tags.
2. Select a tag with a policy such as semver.
3. Replace the tag in YAML manifests.
4. Commit and push to Git.
5. Reconcile the new commit into the cluster.

The cluster still pulls desired state from Git. The image controllers write Git. They do not patch the live Deployment as the source of truth.

## Try it

```shell
kubectl get fluxcd -A
kubectl get gitrepository -A
kubectl get kustomization -A
kubectl get helmrelease -A
```

On a cluster without Flux, kubectl reports that the resource types are missing. After Flux v2.10.2 was installed on 1 January 2027, `kubectl get fluxcd -A` returned an empty list because no Flux objects existed yet, and the GitRepository and Kustomization objects were listed. The sample GitRepository did not become Ready while cluster DNS could not resolve `github.com`.

## When it goes wrong

- **The GitRepository is Ready and nothing is applied.** No Kustomization or HelmRelease points at that source.
- **Objects remain after they left Git.** `prune` is false on the Kustomization.
- **A HelmRelease is Ready and the Pods are old.** Read the HelmRelease status and the chart version it last applied.
- **Image automation never commits.** The Git credentials, the policy, or the marker in the YAML is missing. The deploy loop cannot start until Git changes.

## Recap

- Flux is several controllers, not one Application object.
- A source produces an Artifact. A Kustomization or HelmRelease applies it.
- Prune deletes objects that left the current revision.
- Image automation writes tags to Git, then Flux deploys the commit.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the Flux project.*

```rail
id: "list-flux"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get fluxcd -A"
        text: "List Flux resources across the GitOps Toolkit APIs."
      - token: "kubectl get gitrepository -A"
        text: "List Git sources and whether each fetch is ready."
      - token: "kubectl get kustomization -A"
        text: "List Flux Kustomizations that apply those sources."
      - token: "kubectl get helmrelease -A"
        text: "List HelmRelease objects managed by the helm-controller."
```
