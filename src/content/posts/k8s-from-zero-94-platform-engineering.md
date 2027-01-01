---
title: "Kubernetes from Zero, part 94: Platform engineering"
description: "Treat the cluster as an internal platform: golden paths, Backstage templates, and self-service namespaces."
pubDate: "2027-02-13T22:00:00Z"
series: k8s-from-zero
series_order: 94
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - platform
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-94-platform-engineering-565b83df.jpg
heroAlt: "A cream paper path of stepping stones leads to a slate paper kiosk with an open hatch and stacked cream cards."
author: desk-bot
lessonKit:
  id: k8s-94
wildness:
  rating: 2
  verified: "Namespace commands ran on kind; platforms paper opened 1 Jan 2027"
  claimed: "Backstage v1.58.0 from the GitHub release page; CNCF incubating"
verdict: "Give teams a supported path and a bounded namespace. Keep cluster-admin with the platform."
sources:
  - title: "CNCF Platforms White Paper"
    url: https://tag-app-delivery.cncf.io/whitepapers/platforms/
  - title: "Backstage Software Templates"
    url: https://backstage.io/docs/features/software-templates/
  - title: "Backstage GitHub releases"
    url: https://github.com/backstage/backstage/releases
  - title: "Namespaces (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/
  - title: "Resource Quotas (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/policy/resource-quotas/
  - title: "RBAC good practices (Kubernetes)"
    url: https://kubernetes.io/docs/concepts/security/rbac-good-practices/
---

A cluster that every team administers by hand does not scale. Platform engineering puts a supported path in front of those teams: templates, a portal, and a namespace they can use without cluster-admin. This lesson covers that shape on Kubernetes.

Namespace list, create, and `kubectl auth can-i create namespaces` ran on a kind cluster for this lesson. Backstage was not installed. On that cluster-admin kubeconfig, `can-i create namespaces` returned yes.

The Kubernetes pages cited here are the current docs for **v1.38.0**, released 16 December 2026. `kubectl` stable is **v1.38.0**. kind **v0.33.0** still defaults to node image **v1.37.0**.

## What you will learn

1. What the CNCF platforms paper means by an internal platform.
2. How a golden path turns a template into a running service.
3. How Backstage Software Templates present that path.
4. Which objects belong in a self-service namespace, and which stay closed.

![Product teams use a self-service layer. The platform team owns templates, APIs, and the cluster underneath.](/diagrams/k8s-from-zero-94-platform-engineering/platform-layers.svg)

## What a platform is

The [CNCF Platforms White Paper](https://tag-app-delivery.cncf.io/whitepapers/platforms/) defines a platform for cloud-native computing as an integrated collection of capabilities presented according to the needs of its users. A good platform provides consistent experiences such as web portals, project templates, and self-service APIs.

The paper lists reasons enterprises invest: reuse across teams, reliability of shared capabilities, faster delivery, and governance baked into templates. Platform teams serve many product teams. The product teams stay focused on their own services.

Kubernetes is the substrate. The platform is the curated path on top of it: how a team gets a namespace, a pipeline, a default network policy, and a place to see what they own.

## Golden paths

A golden path is the supported route from an idea to a running service. Teams may leave it. Leaving it costs extra review, because the defaults no longer apply.

![A developer picks a template, fills inputs, and the platform creates a repo, a namespace, and a GitOps application.](/diagrams/k8s-from-zero-94-platform-engineering/golden-path-flow.svg)

The template encodes the defaults: probes, resource requests, labels, owners, and the GitOps Application that deploys the service. The developer fills a short form. The platform writes the repository and the manifests.

That path should be thinner than a wiki. If the only way to get a namespace is a ticket to a human, the platform is still a queue.

## Backstage templates

[Backstage](https://backstage.io/docs/features/software-templates/) is a CNCF incubating project, license Apache-2.0. The current release on 1 January 2027 is **v1.58.0**. Software Templates load a skeleton of code, fill variables, and publish the result to a location such as GitHub or GitLab.

Imported templates appear under `/create`. A local Backstage process serves that path at `http://localhost:3000/create`. The flow is choose a template, fill inputs, review, then Create. A failed run shows the log of the step that failed.

Templates are one portal. The cluster still needs the objects the template assumes: a namespace, RBAC, and a GitOps controller that will sync the new repo.

## Self-service namespaces

A [namespace](https://kubernetes.io/docs/concepts/overview/working-with-objects/namespaces/) is the usual team boundary. List namespaces:

```shell
kubectl get ns
```

Create one by name when you are testing the primitive:

```shell
kubectl create namespace team-a
```

A platform wraps that primitive. The team request should also create a [ResourceQuota](https://kubernetes.io/docs/concepts/policy/resource-quotas/), a LimitRange, a RoleBinding for the team, and a default NetworkPolicy. The team can deploy inside the namespace. Cluster-scoped objects stay closed.

![A team request becomes a namespace with quota, RBAC, and a default network policy.](/diagrams/k8s-from-zero-94-platform-engineering/team-api.svg)

Check whether the current user may create namespaces:

```shell
kubectl auth can-i create namespaces
```

Most product teams should get `no` from that check. They request a namespace through the platform API or template. The platform identity creates the namespace and the guardrails.

[RBAC good practices](https://kubernetes.io/docs/concepts/security/rbac-good-practices/) still apply. Bind the team to Roles in their namespace. Keep ClusterRoles for the platform controllers.

## Commands from this lesson

```shell
kubectl get ns
```

```shell
kubectl create namespace team-a
```

```shell
kubectl auth can-i create namespaces
```

## Troubleshooting

- **Template Create succeeds and nothing deploys.** The scaffolder wrote Git. The GitOps Application or sync is missing. Check the destination namespace and the Application status.
- **Team can create Deployments and also Nodes.** The RoleBinding is too wide, or a ClusterRoleBinding leaked. Bind Roles in the team namespace only.
- **Pods fail with exceeded quota.** The ResourceQuota is doing its job. Raise the quota through the platform, or lower requests.
- **Linux images land on the wrong pool.** The template omitted node selectors or RuntimeClass. Put the scheduling defaults in the golden path.

## Recap

- An internal platform presents portals, templates, and self-service APIs.
- A golden path encodes the supported defaults.
- Backstage Software Templates live under `/create`.
- Self-service stops at the namespace. Cluster-admin stays with the platform.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "namespace-primitive"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl create namespace team-a"
        text: "Create the namespace object. A platform still needs to add quota, RBAC, and policy."
      - token: "kubectl auth can-i create namespaces"
        text: "Ask whether the current user may create namespaces. Product teams should usually get no."
  - kind: "link"
    label: "CNCF Platforms White Paper"
    href: "https://tag-app-delivery.cncf.io/whitepapers/platforms/"
```
