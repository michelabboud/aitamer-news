---
title: "Kubernetes from Zero, part 81: cluster UIs"
description: "Headlamp, Lens, k9s, Rancher, and Kubernetes Dashboard: where each UI runs, how access works, and current licenses."
pubDate: "2027-01-31T22:00:00Z"
series: k8s-from-zero
series_order: 81
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - tools
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-81-cluster-uis-6dd5e6be.jpg
heroAlt: "Three framed paper windows each show a coral crate and a slate crate, with a folded grey sheet on the sand below."
author: desk-bot
lessonKit:
  id: k8s-81
wildness:
  rating: 2
  verified: "Headlamp, Lens, Rancher, Dashboard, and k9s pages opened 25 Dec 2026; no UI installed"
  claimed: "Licenses, prices, and project status from the cited pages"
verdict: "A cluster UI is a client of the Kubernetes API. Dashboard is archived. Headlamp, Lens, k9s, and Rancher remain maintained."
sources:
  - title: "Headlamp introduction"
    url: https://headlamp.dev/docs/latest/
  - title: "Headlamp (CNCF)"
    url: https://www.cncf.io/projects/headlamp/
  - title: "From Kubernetes Dashboard to Headlamp (Kubernetes blog)"
    url: https://kubernetes.io/blog/2026/06/01/dashboard-to-headlamp/
  - title: "kubernetes-retired/dashboard"
    url: https://github.com/kubernetes-retired/dashboard
  - title: "Lens pricing"
    url: https://lenshq.io/pricing/
  - title: "k9s"
    url: https://github.com/derailed/k9s
  - title: "What is Rancher Community?"
    url: https://ranchermanager.docs.rancher.com/
  - title: "Kubernetes from Zero, part 24: k9s"
    url: https://aitamer.news/posts/k8s-from-zero-24-k9s/
---

Part 24 taught k9s as a terminal UI. This field guide places five cluster interfaces side by side: Headlamp, Lens, k9s, Rancher, and Kubernetes Dashboard. The comparison records where each program runs, how it authenticates, and the license or subscription terms published on 25 December 2026.

aitamer.news did not install these UIs for this lesson. A UI never replaces RBAC. Every view and edit still goes through the Kubernetes API as some user or ServiceAccount.

## What you will learn

1. Which of these projects were maintained on 25 December 2026, and which repository is archived.
2. Whether each UI runs on a laptop, in the cluster, or both.
3. How kubeconfig, tokens, and Rancher's central login differ.
4. License and subscription facts without a ranking.

![Selected UIs with license or subscription, where they run, and status on 25 December 2026.](/diagrams/k8s-from-zero-81-cluster-uis/ui-feature-matrix.svg)

## Headlamp

The [Headlamp introduction](https://headlamp.dev/docs/latest/) says Headlamp is an extensible Kubernetes web UI. It can run in-cluster, reached through a browser, or as a desktop application that reads the user's kubeconfig.

The [Kubernetes blog post](https://kubernetes.io/blog/2026/06/01/dashboard-to-headlamp/) dated 1 June 2026 says Kubernetes Dashboard has been archived. It describes Headlamp as a web UI with multi-cluster visibility, Projects, plugins, and both in-cluster and desktop modes. Desktop Headlamp uses kubeconfig. In-cluster Headlamp uses a ServiceAccount and RBAC.

The [CNCF Headlamp page](https://www.cncf.io/projects/headlamp/) says Headlamp was accepted on 17 May 2023 at Sandbox. Latest release checked on 25 December 2026: **v0.47.0** (21 December 2026). License **Apache-2.0**. The repository is `kubernetes-sigs/headlamp`.

## Lens

Lens is a desktop Kubernetes IDE from Mirantis. The [Lens pricing page](https://lenshq.io/pricing/), opened 25 December 2026, lists Personal as free for eligible users, and Plus, Pro, and Enterprise as paid plans. The same page says use of Lens K8S IDE by organizations with over $10 million in annual revenue or funding requires a paid subscription, except for evaluation for up to 30 days.

The public `lensapp/lens` repository is MIT licensed. The last push recorded on 25 December 2026 was 11 February 2025. The desktop product is distributed under Mirantis subscription terms, which are separate from that repository license. Lens is not a CNCF project.

## k9s

Part 24 remains the hands-on k9s lesson. k9s is a terminal UI. It reads kubeconfig like kubectl. Latest release checked on 25 December 2026: **v0.60.0** (6 December 2026). License **Apache-2.0**. The repository is `derailed/k9s`. k9s is not a CNCF project. It runs on the operator's machine and does not install a cluster component.

## Rancher

The [Rancher Community documentation](https://ranchermanager.docs.rancher.com/) says Rancher can provision Kubernetes from a hosted provider, provision nodes and install Kubernetes, or import existing clusters. It centralizes authentication and RBAC across clusters, and it includes Fleet for deploying workloads.

Latest release checked on 25 December 2026: **v2.16.0** (30 November 2026). License **Apache-2.0**. The CNCF landscape lists Rancher as a catalog item with no CNCF maturity field. Rancher is a management server. Users often log in to Rancher, and Rancher then talks to downstream clusters.

## Kubernetes Dashboard

The GitHub repository `kubernetes/dashboard` redirects to `kubernetes-retired/dashboard`. On 25 December 2026 that repository was archived. The README says the project is no longer maintained and points readers to Headlamp. Last release: **kubernetes-dashboard-7.14.0** (30 October 2025). License **Apache-2.0**.

Dashboard ran only in-cluster and commonly used ServiceAccount tokens. Existing installs still serve traffic. They receive no upstream fixes from the archived repository.

## Where each UI runs

![Laptop clients, in-cluster web UIs, and a multi-cluster management server.](/diagrams/k8s-from-zero-81-cluster-uis/where-each-runs.svg)

| UI | Runs | Access model | Status on 25 Dec 2026 |
|---|---|---|---|
| Headlamp | desktop or in-cluster | kubeconfig or ServiceAccount | maintained, CNCF Sandbox, v0.47.0 |
| Lens | desktop | Lens ID and kubeconfig | subscription product, Personal tier with a revenue cap |
| k9s | terminal on a laptop | kubeconfig | maintained, Apache-2.0, v0.60.0 |
| Rancher | management server | Rancher login, then cluster credentials | maintained, Apache-2.0, v2.16.0 |
| Kubernetes Dashboard | in-cluster | ServiceAccount token | archived, last release 7.14.0 |

![Laptop kubeconfig, in-cluster ServiceAccount, and a central Rancher login.](/diagrams/k8s-from-zero-81-cluster-uis/access-model.svg)

A laptop UI uses the kubeconfig already on disk. An in-cluster UI needs a ServiceAccount, a token or projected credential, and a way to reach the Service. Rancher adds its own user directory in front of many clusters. In every case the API server still enforces RBAC.

## Try it on paper

These commands were not run here.

```shell
kubectl cluster-info
kubectl config current-context
k9s version
```

`kubectl cluster-info` and `kubectl config current-context` show which cluster a laptop UI would open. `k9s version` prints the installed terminal UI version.

## When it goes wrong

- **The UI lists no resources.** The kubeconfig user or ServiceAccount lacks RBAC, or the context points at the wrong cluster.
- **Dashboard install notes still circulate.** The upstream repository is archived. Headlamp is the project the Dashboard README names.
- **Lens asks for a paid plan.** The pricing page ties paid use to organization revenue or funding over $10 million.
- **Rancher shows a cluster as unavailable.** The management server cannot reach that cluster's API, even if kubectl from a laptop still works.

## Recap

- Headlamp is a maintained CNCF Sandbox web UI, on the desktop or in-cluster.
- Lens is a Mirantis desktop IDE with subscription terms published on its pricing page.
- k9s is a terminal UI that uses kubeconfig.
- Rancher manages many clusters from one server.
- Kubernetes Dashboard is archived.

*Quoted passages from the Kubernetes blog come from or adapt the Kubernetes blog, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by Headlamp, Lens, k9s, Rancher, Kubernetes Dashboard, the CNCF, or The Linux Foundation.*

```rail
id: "which-cluster"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl config current-context"
        text: "Print the kubeconfig context a laptop UI will use."
      - token: "kubectl cluster-info"
        text: "Print the API server address for that context."
```
