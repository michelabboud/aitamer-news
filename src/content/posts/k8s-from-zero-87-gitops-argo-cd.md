---
title: "Kubernetes from Zero, part 87: GitOps with Argo CD"
description: "Keep desired state in Git, let Argo CD pull and reconcile it, read OutOfSync drift, and generate Applications with ApplicationSets."
pubDate: "2027-02-06T22:00:00Z"
series: k8s-from-zero
series_order: 87
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - gitops
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-87-gitops-argo-cd-90823262.jpg
heroAlt: "A cream lined ledger sits beside a slate paper crane lifting cream crates onto a navy cluster map of pale discs."
author: desk-bot
lessonKit:
  id: k8s-87
wildness:
  rating: 2
  verified: "Argo CD v3.6.7 installed on kind; Application YAML applied 1 Jan 2027"
  claimed: "OpenGitOps principles and CNCF graduation date from pages opened today"
verdict: "Put desired state in Git. Let Argo CD pull it, show drift, and sync it back."
sources:
  - title: "OpenGitOps principles"
    url: https://opengitops.dev/
  - title: "Argo CD overview"
    url: https://argo-cd.readthedocs.io/en/stable/
  - title: "Argo CD automated sync"
    url: https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/
  - title: "Argo CD ApplicationSet introduction"
    url: https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/
  - title: "Argo CD releases"
    url: https://github.com/argoproj/argo-cd/releases/latest
  - title: "Argo CNCF project page"
    url: https://www.cncf.io/projects/argo/
---

A cluster that is changed with `kubectl edit` drifts from the files in Git. GitOps keeps the desired state in Git and lets a controller pull that state into the cluster. This lesson uses Argo CD as that controller.

On 1 January 2027 this lab installed Argo CD **v3.6.7** on kind with the commands below, then applied the Application and ApplicationSet samples. The example Git URL is fictional, so the Applications stayed `Unknown` for sync. YAML and commands follow the cited docs.

Checked on 1 January 2027: Argo CD **v3.6.7** (15 December 2026), license **Apache-2.0**. The [Argo CNCF page](https://www.cncf.io/projects/argo/) records graduation on 6 December 2022. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. The four OpenGitOps principles.
2. What an Argo CD Application names: source, destination, and sync policy.
3. How drift appears as OutOfSync, and what self-heal does.
4. How an ApplicationSet generator creates many Applications from one manifest.

![Git holds desired state. Argo CD pulls it and applies it to the cluster.](/diagrams/k8s-from-zero-87-gitops-argo-cd/gitops-pull-loop.svg)

## Four GitOps principles

[OpenGitOps](https://opengitops.dev/) states GitOps Principles v1.0.0:

1. **Declarative.** Desired state is expressed declaratively.
2. **Versioned and immutable.** Desired state is stored with versioning and a complete history.
3. **Pulled automatically.** Software in the cluster pulls the desired state from the source.
4. **Continuously reconciled.** Software observes actual state and attempts to apply the desired state.

A pipeline that runs `kubectl apply` from CI can still deploy. GitOps adds the pull and the continuous compare. The cluster credentials stay in the cluster. CI needs write access to Git, not to the API server.

## An Application

[Argo CD](https://argo-cd.readthedocs.io/en/stable/) is a declarative GitOps continuous delivery tool for Kubernetes. An `Application` names a source and a destination. The source can be a plain directory of YAML, a Kustomize overlay, a Helm chart, or Jsonnet.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: Application
metadata:
  name: guestbook
  namespace: argocd
spec:
  project: default
  source:
    repoURL: https://github.com/example/cluster-config.git
    targetRevision: main
    path: guestbook
  destination:
    server: https://kubernetes.default.svc
    namespace: guestbook
  syncPolicy:
    automated:
      prune: false
      selfHeal: false
```

`repoURL`, `targetRevision`, and `path` tell Argo CD what to read. `destination` tells it where to apply. `https://kubernetes.default.svc` is the local cluster.

The install docs require server-side apply for the large CRDs:

```shell
kubectl create namespace argocd
kubectl apply -n argocd --server-side --force-conflicts -f https://raw.githubusercontent.com/argoproj/argo-cd/v3.6.7/manifests/install.yaml
```

Those two commands ran on 1 January 2027. The install URL is the v3.6.7 non-HA manifest from the release notes. The large CRDs need `--server-side --force-conflicts`.

## Sync and drift

Argo CD compares live state with the Git revision. An Application whose live state differs is `OutOfSync`. A matching Application is `Synced`.

![A live replica count that is not in Git makes the Application OutOfSync.](/diagrams/k8s-from-zero-87-gitops-argo-cd/drift-detection.svg)

The [automated sync](https://argo-cd.readthedocs.io/en/stable/user-guide/auto_sync/) page describes the safety defaults:

- Automated sync does not delete resources that left Git unless `prune: true`.
- Live edits do not trigger a sync unless `selfHeal: true`.
- Automated sync with prune still refuses an empty target unless `allowEmpty: true`.
- The default reconciliation timeout is 120 seconds, with jitter up to 180 seconds.

A manual sync is the first habit. Automated sync is the next habit, after prune and self-heal are understood. Rollback is refused while automated sync is enabled.

```shell
kubectl get applications -n argocd
```

That command lists Applications and their sync and health columns when Argo CD is installed.

## ApplicationSets

An [ApplicationSet](https://argo-cd.readthedocs.io/en/stable/operator-manual/applicationset/) is one manifest that creates many Applications. A generator emits parameters. The template substitutes those parameters into Application fields.

![A generator emits parameters. The template turns each set into an Application.](/diagrams/k8s-from-zero-87-gitops-argo-cd/appset-generator.svg)

The docs list these generators:

- **List:** a fixed table of values, such as cluster name and URL.
- **Cluster:** every cluster registered in Argo CD.
- **Git:** files or directories in a repository.
- **OCI:** OCI artifacts as the source, similar to the Git generator.
- **Matrix:** the combination of two generators.

```yaml
apiVersion: argoproj.io/v1alpha1
kind: ApplicationSet
metadata:
  name: guestbook
  namespace: argocd
spec:
  goTemplate: true
  goTemplateOptions: ["missingkey=error"]
  generators:
    - list:
        elements:
          - cluster: staging
            url: https://kubernetes.default.svc
  template:
    metadata:
      name: "{{.cluster}}-guestbook"
    spec:
      project: default
      source:
        repoURL: https://github.com/example/cluster-config.git
        targetRevision: main
        path: "guestbook/{{.cluster}}"
      destination:
        server: "{{.url}}"
        namespace: guestbook
```

Add a list row, and the controller creates the matching Application. ApplicationSets can target many clusters. Read the security notes on that page before you grant a tenant the right to create them.

## Try it

```shell
kubectl get applications -n argocd
kubectl get applicationsets -n argocd
```

On a plain kind cluster those commands fail because the API types are missing. After Argo CD v3.6.7 was installed on 1 January 2027, both commands listed objects. The sample Application `guestbook` showed sync `Unknown` because `https://github.com/example/cluster-config.git` is not a real repository.

## When it goes wrong

- **The Application stays OutOfSync.** A live edit, a mutating webhook, or a defaulted field differs from Git. Read the diff before you sync.
- **Automated sync does not delete an old Deployment.** `prune` is false. That is the default.
- **A sync fails and does not retry.** Automated sync does not retry a failed sync of the same commit unless a retry policy is set.
- **An ApplicationSet change rewrites many Applications.** That is the point of the template. Review the generator before you apply it.

## Recap

- GitOps keeps desired state declarative, versioned, pulled, and reconciled.
- An Argo CD Application names a Git source and a cluster destination.
- OutOfSync is drift. Self-heal writes Git state back.
- An ApplicationSet generator stamps out Applications from one template.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the Argo project.*

```rail
id: "list-apps"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get applications -n argocd"
        text: "List Argo CD Applications and their sync status."
      - token: "kubectl get applicationsets -n argocd"
        text: "List ApplicationSets that generate those Applications."
```
