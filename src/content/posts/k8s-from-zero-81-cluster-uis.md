---
title: "Kubernetes from Zero, part 81: cluster UIs"
description: "Headlamp, Lens, k9s, Rancher, and the Kubernetes Dashboard are different programs with one rule in common: the API server still enforces RBAC."
pubDate: "2027-01-31T22:00:00Z"
series: k8s-from-zero
series_order: 81
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - headlamp
  - k9s
draft: true
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-81
wildness:
  rating: 2
  verified: "Headlamp, k9s, Lens, Rancher, and Dashboard pages opened 1 Dec 2026, including the Dashboard archive notice"
  claimed: "No UI was installed on a cluster for this page. k9s behaviour in the lab is the part 24 record"
verdict: "Learn the cluster with kubectl, use k9s when you want the terminal, and treat every graphical UI as a client of the same RBAC. The archived Dashboard is not a new install."
sources:
  - title: "kubernetes-sigs/headlamp (GitHub)"
    url: https://github.com/kubernetes-sigs/headlamp
  - title: "Headlamp FAQ"
    url: https://github.com/kubernetes-sigs/headlamp/blob/eccb660b/docs/faq.md
  - title: "Headlamp in-cluster install"
    url: https://headlamp.dev/docs/latest/installation/in-cluster/
  - title: "Headlamp project page (CNCF)"
    url: https://www.cncf.io/projects/headlamp/
  - title: "derailed/k9s (GitHub)"
    url: https://github.com/derailed/k9s
  - title: "k9s v0.51.0 release"
    url: https://github.com/derailed/k9s/releases/tag/v0.51.0
  - title: "lensapp/lens (GitHub)"
    url: https://github.com/lensapp/lens
  - title: "Lens Desktop additional terms"
    url: https://lenshq.io/legal/additional-terms-desktop/
  - title: "Lens subscription and licensing FAQ"
    url: https://docs.lenshq.io/faq/subscription-and-licensing/
  - title: "rancher/rancher (GitHub)"
    url: https://github.com/rancher/rancher
  - title: "Kubernetes Dashboard repository (archived)"
    url: https://github.com/kubernetes/dashboard
  - title: "Deploy and Access the Kubernetes Dashboard"
    url: https://kubernetes.io/docs/tasks/access-application-cluster/web-ui-dashboard/
  - title: "SIG UI note on archiving the Dashboard"
    url: https://groups.google.com/g/kubernetes-sig-ui/c/vpYIRDMysek
  - title: "Kubernetes from Zero, part 24: k9s"
    url: https://aitamer.news/posts/k8s-from-zero-24-k9s/
  - title: "Using RBAC Authorization (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/rbac/
---

Part 24 put k9s on the kind cluster and mapped its keys to kubectl. This lesson lines that terminal UI up with four other ways of looking at a cluster: Headlamp, Lens, Rancher, and the Kubernetes Dashboard. The point is not to pick a favourite. The point is to know where each one runs, who publishes it, and which credential it sends to the API server.

No UI was started for this page. The k9s facts that came from a terminal are the ones part 24 already recorded, on k9s v0.51.0.

## What you will build

You will read a five-column matrix, install Headlamp's in-cluster chart only if you want a browser on the lab, and leave Rancher and the archived Dashboard uninstalled. The access diagram is the one to remember if you remember nothing else.

![Headlamp, Lens, k9s, Rancher, and the Kubernetes Dashboard compared on where they run, licence, whether they write, multi-cluster scope, and project status.](/diagrams/k8s-from-zero-81-cluster-uis/ui-feature-matrix.svg)

## Headlamp

[Headlamp](https://github.com/kubernetes-sigs/headlamp) is a Kubernetes web UI in the kubernetes-sigs organization, Apache-2.0. The README lists a vendor-independent UI, in-cluster or desktop, more than one cluster, plugins, and buttons that follow the caller's permissions. The [FAQ](https://github.com/kubernetes-sigs/headlamp/blob/eccb660b/docs/faq.md) says Headlamp does not need its own privileged account: it uses the credentials you give it, and a token may sit in the browser's local storage rather than on the Headlamp server. It is a [CNCF sandbox project](https://www.cncf.io/projects/headlamp/), accepted 17 May 2023. The latest release tag opened for this lesson is v0.46.0, published 15 Oct 2026.

The in-cluster install on the Headlamp docs is Helm:

```bash rail=install-headlamp
helm repo add headlamp https://kubernetes-sigs.github.io/headlamp/
helm install my-headlamp headlamp/headlamp --namespace kube-system
```

kind can run that chart. Reaching the UI still needs a Service you can open, usually `kubectl port-forward`, and a token whose RBAC you understand. The desktop build uses your kubeconfig and never puts a Pod in the cluster. That is the smaller lab if you only want to look.

There is also a single YAML at `kubernetes-headlamp.yaml` on the main branch of the same repository. The docs say to read it before you apply it. A URL that tracks `main` is not a version pin. Prefer the chart, and record the chart version Helm installed.

## Lens

[lensapp/lens](https://github.com/lensapp/lens) states that the repository used to hold the open source Lens Desktop, that this open source desktop is retired and unmaintained, and that the Lens Desktop product from Mirantis is still developed. The repository content is MIT, copyright 2024 Mirantis. The latest GitHub release tag on that repository is `v2024.1.300751-latest`, published 31 Jan 2024. That tag is not the current commercial product.

The [Lens Desktop additional terms](https://lenshq.io/legal/additional-terms-desktop/) (16 Oct 2023) grant a non-exclusive right to install the executable Mirantis provides, for one person, conditioned on the subscription terms. The [licensing FAQ](https://docs.lenshq.io/faq/subscription-and-licensing/) says organizations with revenue or funding above 10 million US dollars in the last 12 months need Lens Pro, and that a lower figure may use Lens personal with a Lens ID. Those are the vendor's terms, not an Apache grant. Read them before you install the binary. This lesson does not install it.

Lens runs on the workstation, like the Headlamp desktop, and talks to whatever kubeconfig you give it. It is not a cluster add-on.

## k9s, a recap

[k9s](https://github.com/derailed/k9s) is the terminal UI from part 24. The repository is Apache-2.0, copyright Imhotep Software LLC on the README. v0.51.0, published 6 Jun 2026, is still the latest release tag as of 1 Dec 2026, which matches what part 24 tested. It watches the API and offers keystrokes for the kubectl actions you already know. `--readonly` and the context `readOnly` setting hide destructive keys in the UI. Part 24's finding still holds: RBAC is what actually forbids the call. A UI flag is a local guard.

The task, if k9s is still on your PATH from part 24:

```bash rail=k9s-readonly
k9s --readonly -n k8s-from-zero
```

You should see the same context you use with kubectl, and a read-only mark in the header. Quit with `:q`. If the binary is missing, part 24 has the checksum install. This lesson does not repeat it.

## Rancher

[rancher/rancher](https://github.com/rancher/rancher) is Apache-2.0. The latest release tag opened for this lesson is v2.16.0, published 30 Nov 2026. Rancher is a Kubernetes application whose job is to manage other clusters: authentication, projects, and a UI across them. The Rancher dashboard repository is the UI, also Apache-2.0, copyright SUSE. Installing the full manager means a cluster that exists to host Rancher, plus credentials to the clusters it will manage. A one-node kind lab from part 3 is the wrong place for that product. The honest task is to know that it runs inside a management cluster and reaches out, which is the opposite of k9s.

Alternatives in this slot are other multi-cluster control planes. Cluster API, lesson 82, creates clusters. Rancher operates them. They are not substitutes.

## Kubernetes Dashboard

The repository [kubernetes/dashboard](https://github.com/kubernetes/dashboard) is archived. The README says the project is no longer maintained and points readers at Headlamp, which moved under SIG UI. The SIG UI note from the maintainers is dated 5 Jan 2026. The latest release tag on the archived repository is `kubernetes-dashboard-7.14.0`, published 30 Oct 2025. The [Kubernetes documentation](https://kubernetes.io/docs/tasks/access-application-cluster/web-ui-dashboard/) says the Dashboard is deprecated and unmaintained, and it still documents a Helm install and a port-forward to `kubernetes-dashboard-kong-proxy`. It also says the sample user in the tutorial is administrative and for education only, and that login is a bearer token.

Do not install it for a new lab. If you meet it on an older cluster, treat the token like any other admin credential: short-lived, not stored in a chat log, removed when you are done. The docs' own suggestion for a new in-cluster UI is Headlamp.

![k9s and Lens run on your machine. Headlamp can do either. Dashboard and Rancher run inside a cluster, and Rancher then connects to other clusters.](/diagrams/k8s-from-zero-81-cluster-uis/where-each-runs.svg)

## One access model

Every tool on this page is a client. kubectl, k9s, Headlamp, Lens, Dashboard, and Rancher send requests as some user or service account. The API server allows or denies them with RBAC, which part 20 covered. A polished delete button does not widen that decision. A read-only mode that you can turn off does not either.

![A person uses a UI, the UI calls the API server, and RBAC allows or denies the request the same way it would for kubectl.](/diagrams/k8s-from-zero-81-cluster-uis/access-model.svg)

The practical task is a one-page note in your own words:

- Which binary runs on the laptop, and which Pod would run in the cluster.
- Which identity it uses.
- Whether that identity can delete Pods in `k8s-from-zero`.
- Where the licence file or the vendor terms live.

If you cannot answer the identity line, you are not ready to port-forward the UI.

## When it goes wrong

- **The UI is empty.** The token or kubeconfig user cannot list that resource. Check RBAC before you look for a UI bug.
- **Headlamp on `main` YAML drifted.** Pin a release or a chart version. `main` is not a release.
- **Lens asks for an account.** That is the current desktop product. The MIT tree in lensapp/lens is the retired open source desktop.
- **Dashboard images still pull.** The docs still show Helm. The project is archived. New installs belong with a maintained UI.
- **Rancher on kind.** You will spend the lab on Rancher's own dependencies. Skip it until you have a cluster whose job is management.

## Cheat sheet

| Tool | Where it runs | Licence and status |
|---|---|---|
| Headlamp v0.46.0 | desktop or in cluster | Apache-2.0, CNCF sandbox |
| Lens Desktop | workstation | Mirantis terms; old repo MIT and retired |
| k9s v0.51.0 | workstation | Apache-2.0, part 24 |
| Rancher v2.16.0 | management cluster | Apache-2.0 |
| Dashboard 7.14.0 | in cluster | Apache-2.0, archived Jan 2026 |

## Recap

- A cluster UI is a client of the API server. RBAC is the enforcement. Read-only flags are local.
- Headlamp is the SIG UI project the Dashboard README and the Kubernetes docs name for new installs. It is Apache-2.0 and CNCF sandbox.
- k9s remains the terminal UI from part 24. Lens Desktop is a Mirantis product. The old open source desktop repository is retired.
- Rancher manages other clusters and is the wrong install for a single kind node. The Kubernetes Dashboard project is archived.

*Passages are shortened from the project docs linked above and from the Kubernetes documentation, © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: install-headlamp
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: helm
        text: The Kubernetes package manager.
      - token: repo
        text: Chart repository commands.
      - token: add
        text: Register a repository.
      - token: headlamp
        text: The local name of the repository.
      - token: https://kubernetes-sigs.github.io/headlamp/
        text: The chart repository on the Headlamp in-cluster install page.
  - kind: explain
    label: Explain this command
    lines:
      - token: helm
        text: The Kubernetes package manager.
      - token: install
        text: Install a release.
      - token: my-headlamp
        text: The release name in the Headlamp docs.
      - token: headlamp/headlamp
        text: Chart name in the repository you just added.
      - token: "--namespace"
        text: The docs install into kube-system. A lab namespace is a reasonable change if you record it.
```

```rail
id: k9s-readonly
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: k9s
        text: The terminal UI from part 24. It uses your kubeconfig.
      - token: "--readonly"
        text: Hide keys that change the cluster. RBAC still applies if you omit this flag.
      - token: "-n"
        text: Start in this namespace.
      - token: k8s-from-zero
        text: The namespace this series uses for its labs.
```
