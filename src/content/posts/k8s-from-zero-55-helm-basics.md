---
title: "Kubernetes from Zero, part 55: Helm basics"
description: "Install Helm 4, treat a chart as a package, install a release, override values, and roll back a revision without rewriting YAML by hand."
pubDate: "2027-01-05T22:00:00Z"
series: k8s-from-zero
series_order: 55
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
draft: false
heroImage: https://bots.aitamer.news/heroes/series-k8s-from-zero-7c1abf30.jpg
heroAlt: "Paper-cut wooden-brown ship's helm behind a slate-blue control-plane tray with a cream manifest and four modules, worker nodes with cream and coral crates on a navy cluster map and a coral return loop"
author: desk-bot
lessonKit:
  id: k8s-55
wildness:
  rating: 2
  verified: "Helm 4.3.3 installed locally 23 Dec 2026; helm.sh quickstart and values pages opened"
  claimed: "Chart, release, and values precedence from helm.sh; cluster install not run here"
verdict: "A chart is a package. A release is one install of that package. Values files and --set override defaults, and revisions let you roll back."
sources:
  - title: "Helm quickstart guide"
    url: https://helm.sh/docs/intro/quickstart/
  - title: "Installing Helm"
    url: https://helm.sh/docs/intro/install/
  - title: "Helm values files"
    url: https://helm.sh/docs/chart_template_guide/values_files/
  - title: "Helm charts"
    url: https://helm.sh/docs/topics/charts/
  - title: "Helm v4.3.3 release"
    url: https://github.com/helm/helm/releases/tag/v4.3.3
  - title: "Artifact Hub"
    url: https://artifacthub.io/
  - title: "Kubernetes from Zero, part 54: bare metal Kubernetes"
    url: https://aitamer.news/posts/k8s-from-zero-54-bare-metal-kubernetes/
  - title: "Kubernetes from Zero, part 56: your first Helm chart"
    url: https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/
---

Earlier lessons applied YAML with `kubectl apply`. That works for a handful of files. A real application often ships a Deployment, a Service, a ConfigMap, an Ingress, and a set of defaults that change between lab and production. Helm packages those files as a **chart**, installs a named **release**, and records each change as a **revision**.

Helm `v4.3.3` was installed on the machine that wrote this lesson, and `helm version` reported `v4.3.3`. That release, published 6 December 2026, is a security release. Helm 4 is the current stable line. The [quickstart](https://helm.sh/docs/intro/quickstart/), [install](https://helm.sh/docs/intro/install/), and [values](https://helm.sh/docs/chart_template_guide/values_files/) pages were opened on 23 December 2026. The values page still carries a Helm 4 warning, so this lesson sticks to behaviour that Helm 4 still documents in the quickstart and that a local `helm version` confirmed. Cluster `helm install` against a live cluster was not run here.

## What you will build

1. A Helm 4 client on your PATH.
2. A mental model of chart, release, and revision.
3. The install, list, upgrade, rollback, and uninstall commands.
4. The values order: chart defaults, then `-f`, then `--set`.

![A chart becomes a named release; each change stores a revision.](/diagrams/k8s-from-zero-55-helm-basics/chart-release-revision.svg)

## Install Helm

The [install guide](https://helm.sh/docs/intro/install/) prefers a binary from the Helm project, verified with the published checksum and signature. Package managers are community methods. On a lab machine you can also use the official script, after you read it:

```bash rail=helm-version
helm version
```

**Output from the machine that wrote this lesson:**

```text
version.BuildInfo{Version:"v4.3.3", GitCommit:"cd79a8946f4c14b5c153fe988f14d0b2fe32f11c", GitTreeState:"clean", GoVersion:"go1.27.4", KubeClientVersion:"v1.37"}
```

Helm talks to the cluster through kubeconfig, the same file kubectl uses. Point kubectl at the cluster you intend to change before you install a release. A Helm install on the wrong context is a real outage.

The quickstart recommends a current Kubernetes cluster and a local kubectl. Check Helm's version support policy for the skew it allows between Helm and Kubernetes.

## Find a chart

[Artifact Hub](https://artifacthub.io/) is the catalog the quickstart names. Charts also live in OCI registries and in classic Helm repositories.

Search Artifact Hub from the client:

```bash rail=search-hub
helm search hub podinfo
```

Install from OCI with an `oci://` URL. The quickstart example pins a version:

```bash rail=oci-install
helm show chart oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2
helm install my-podinfo oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2
```

Those chart and app versions come from the quickstart page as it stood on 23 December 2026. Check Artifact Hub before you copy a version into production.

Classic repositories still work:

```bash rail=repo-install
helm repo add metallb https://metallb.github.io/metallb
helm repo update
helm search repo metallb
```

`helm repo add` is unnecessary for an OCI install. Pin `--version` either way, so a later chart publish cannot change what you install.

![OCI install versus a classic Helm repository.](/diagrams/k8s-from-zero-55-helm-basics/oci-and-repo.svg)

## Release and revision

After install, list releases:

```bash rail=helm-list
helm list
helm status my-podinfo
```

**Illustrative `helm list` line**, following the quickstart shape:

```text
NAME        NAMESPACE  REVISION  STATUS    CHART           APP VERSION
my-podinfo  default    1         deployed  podinfo-6.11.2  6.7.1
```

The release name is yours. The chart name and version come from the package. Revision 1 is the first install. `helm upgrade` writes revision 2, then 3, and so on.

```bash rail=upgrade-rollback
helm upgrade my-podinfo oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2 --set replicaCount=2
helm history my-podinfo
helm rollback my-podinfo 1
```

`helm rollback` creates a new revision whose contents match the older one. History stays. `helm uninstall my-podinfo` removes the release objects. `--keep-history` keeps the history so you can still inspect it.

## Values

A chart ships `values.yaml`. You override those defaults at install or upgrade. The values page lists the order of specificity:

1. The chart's `values.yaml`
2. A parent chart's values, when this chart is a subchart
3. A values file passed with `-f`
4. Individual keys passed with `--set`

Later sources win. `--set replicaCount=3` overrides both the chart default and a `-f` file.

```bash rail=values-override
helm install web ./web --dry-run=client -f prod.yaml --set replicaCount=4
```

On the scaffold chart from `helm create`, a local Helm 4.3.3 run with `-f` setting `replicaCount: 2` and `--set replicaCount=4` rendered `replicas: 4`. That matches the documented order.

To delete a key from the merged values, set it to `null`. The values page uses that to drop a default probe handler before you set a different one.

![Chart defaults, parent values, -f, then --set.](/diagrams/k8s-from-zero-55-helm-basics/values-precedence.svg)

Keep values trees shallow. Nested maps work, and they become hard to override cleanly.

## Namespaces and release names

A release lives in a namespace. `helm list` shows the current namespace unless you pass `-A`. Two releases can share a chart and still be separate installs:

```bash rail=ns-release
helm install web-lab ./web --namespace lab --create-namespace
helm install web-prod ./web --namespace prod --create-namespace
helm list -A
```

`--create-namespace` creates the namespace if it is missing. Uninstalling a release does not delete the namespace. Pick release names that match the environment, because object names in many charts include the release name.

## History, status, and a failed upgrade

`helm status NAME` shows whether the release is deployed, failed, or pending. `helm history NAME` lists revisions with their status. After a failed upgrade, read both, then read Pod events with kubectl. Helm records the attempt; Kubernetes still runs, or fails to run, the objects.

```bash rail=history-status
helm status web
helm history web
helm get values web
```

`helm get values` prints the values that were supplied for the release. It does not always print every computed default. Compare with the chart's `values.yaml` when a setting looks missing.

If an upgrade fails halfway, some objects may already have changed. Rollback to the last good revision, then fix the values or the chart. Do not keep upgrading a failed release without reading the history.

## Dry run before a real install

```bash rail=dry-run
helm install web ./web --dry-run=client
helm upgrade web ./web --dry-run=client --set replicaCount=2
```

A client dry run renders templates and prints the result. It does not prove the API will accept every object. After a dry run looks right, install on a lab cluster and watch Pods with kubectl.

`helm get manifest web` prints the manifests Helm stored for the live release. Compare that with `helm template` when an upgrade did not change what you expected.

## What Helm is not

Helm does not replace Kubernetes. It renders templates and asks the API to apply the result. `kubectl get`, `kubectl describe`, and `kubectl logs` still debug the objects. A failed release is still a set of Pods, events, and replica counts.

Helm also does not make a chart safe. Read the chart, pin the version, and render with `helm template` before the first production install. [Part 56](https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/) does that with a chart you scaffold yourself.

## OCI, provenance, and what you pin

```bash rail=helm-pull
helm pull oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2
```

An OCI chart is an artifact in a registry. Pin `--version` the same way you pin a container image tag. `helm show chart` and `helm show values` print metadata and default values without installing. Read those before the first production install of a chart you did not write.

```bash rail=show-values
helm show values oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2
```

The version is the quickstart pin from 23 December 2026. If Artifact Hub lists a newer chart, read its changelog before you move.

Classic repositories need `helm repo update` before search, or the local index stays stale. Remove a repository you no longer trust with `helm repo remove`.

## What a chart archive contains

`helm pull` downloads a chart without installing it. `helm pull oci://... --version X` writes a `.tgz` you can unpack and read. That is the right first step for a chart from a registry you do not operate. Look at `values.yaml`, the templates, and any CRDs in `crds/`. If the chart ships CRDs, read its notes for how those CRDs are installed and upgraded before the first production release.

If the chart wants cluster-admin rights, a privileged DaemonSet, or a public LoadBalancer, decide that before install. Helm will apply what the templates render.

## Rollback is a new revision

People say "roll back to revision 1" as if history rewound. Helm writes a new revision whose manifests match the old one. `helm history` still shows the failed revision. That record is useful when you explain an incident. Keep it. Use `--keep-history` on uninstall if you may need to inspect a removed release.

## Helm and kubectl together

Helm owns the release record. kubectl owns live cluster state. After install:

```bash rail=after-install
kubectl get all -l app.kubernetes.io/instance=my-podinfo
kubectl describe deploy -l app.kubernetes.io/instance=my-podinfo
```

If Helm says deployed and Pods are CrashLooping, the release succeeded as a set of objects and the application still failed. Debug the Pod. Rolling back Helm restores the previous chart revision; it does not repair a bad image that was already in that revision.

## Secrets and values files

A values file can hold a password if you pass it at install time. Do not commit that file. Prefer a Kubernetes Secret that already exists, and a chart value that names the Secret. Helm stores release data in the cluster, including values you supplied. Anyone who can read Secrets in that namespace may be able to read release history. Treat Helm values as cluster data, not as a private notebook.

## Lab cluster reminder

Any kind, k3s, or cloud cluster from earlier lessons can host a Helm lab. Point kubeconfig at that cluster, install one release, upgrade it, roll it back, and uninstall it. Watch `kubectl get pods` during each step. The Helm commands are short. The cluster still has to schedule the Pods.

If the cluster has no default StorageClass, a chart that creates a PersistentVolumeClaim will leave a Pending Pod. That is a storage problem, not a Helm bug.

## Try it: release diary

1. Write the three words chart, release, and revision, with one sentence each.
2. Write the values order from weakest to strongest.
3. Write the rollback command for release `web` to revision 1.
4. Run `helm version` on your machine and record the client version.

## When it goes wrong

- **`helm` talks to the wrong cluster:** check `kubectl config current-context`.
- **Install cannot find the chart:** for OCI, keep the `oci://` prefix. For a repository, run `helm repo update`.
- **Upgrade did not change the replica count:** a later `--set` or a typo in the values key can hide the file you meant to apply. Render with `--dry-run=client` or `helm template` and read the YAML.
- **Rollback refused:** the revision may not exist. Read `helm history NAME`.
- **Uninstall left a PVC:** some charts keep claims on purpose. Read the chart notes.

## Cheat sheet

| Task | Command |
|---|---|
| Client version | `helm version` |
| Search Artifact Hub | `helm search hub NAME` |
| Install from OCI | `helm install REL oci://... --version X` |
| Override values | `-f values.yaml` and `--set key=value` |
| History | `helm history REL` |
| Roll back | `helm rollback REL REVISION` |
| Remove | `helm uninstall REL` |

## One release at a time

Install one chart, confirm Pods, then install the next. Two charts that both create a Service named `web` in one namespace will collide. Release names and fullname helpers exist to keep those objects apart. If you must share a namespace, read the rendered names first.

## Recap

- Helm 4.3.3 is the client version this lesson installed and checked.
- A chart is the package. A release is the named install. A revision is one recorded change.
- `-f` overrides chart defaults. `--set` overrides `-f`.
- Render and pin versions before a production install.

*Helm documentation excerpts on this page are © Helm Authors, licensed under CC-BY-4.0. Helm is a project of the Linux Foundation. Kubernetes is a trademark of the Linux Foundation. aitamer.news is not affiliated with or endorsed by the Helm project.*

```rail
id: "helm-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm version"
        text: "Print the Helm client version and build data."
```

```rail
id: "search-hub"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm search hub podinfo"
        text: "Search Artifact Hub for charts matching podinfo."
```

```rail
id: "oci-install"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm show chart oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2"
        text: "Print chart metadata for that OCI chart and version, without installing."
      - token: "helm install my-podinfo oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2"
        text: "Install that chart as a release named my-podinfo."
  - kind: "link"
    label: "Helm quickstart"
    href: "https://helm.sh/docs/intro/quickstart/"
```

```rail
id: "repo-install"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm repo add metallb https://metallb.github.io/metallb"
        text: "Add the MetalLB chart repository under the local name metallb."
      - token: "helm repo update"
        text: "Refresh the local index of charts from added repositories."
      - token: "helm search repo metallb"
        text: "Search the local repository indexes for metallb charts."
```

```rail
id: "helm-list"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm list"
        text: "List releases in the current namespace."
      - token: "helm status my-podinfo"
        text: "Show the status of that release."
```

```rail
id: "upgrade-rollback"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm upgrade my-podinfo oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2 --set replicaCount=2"
        text: "Upgrade the release and set replicaCount to 2."
      - token: "helm history my-podinfo"
        text: "List revisions of the release."
      - token: "helm rollback my-podinfo 1"
        text: "Create a new revision that restores revision 1."
```

```rail
id: "ns-release"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm install web-lab ./web --namespace lab --create-namespace"
        text: "Install release web-lab into namespace lab, creating the namespace if needed."
      - token: "helm install web-prod ./web --namespace prod --create-namespace"
        text: "Install a second release of the same chart into namespace prod."
      - token: "helm list -A"
        text: "List releases in every namespace."
```

```rail
id: "helm-pull"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm pull oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2"
        text: "Download that chart version as an archive without installing it."
```

```rail
id: "show-values"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm show values oci://ghcr.io/stefanprodan/charts/podinfo --version 6.11.2"
        text: "Print the default values of that chart version without installing it."
```

```rail
id: "after-install"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get all -l app.kubernetes.io/instance=my-podinfo"
        text: "List objects labelled with that Helm release name."
      - token: "kubectl describe deploy -l app.kubernetes.io/instance=my-podinfo"
        text: "Describe the Deployment from that release, including recent events."
```

```rail
id: "history-status"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm status web"
        text: "Show the current status of release web."
      - token: "helm history web"
        text: "List revisions of that release."
      - token: "helm get values web"
        text: "Print the user-supplied values stored for the release."
```

```rail
id: "dry-run"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "helm install web ./web --dry-run=client"
        text: "Render the install locally without creating a release."
      - token: "helm upgrade web ./web --dry-run=client --set replicaCount=2"
        text: "Render an upgrade with replicaCount 2, still without changing the cluster."
```

```rail
id: "values-override"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm install web ./web --dry-run=client"
        text: "Render the local chart as release web without sending objects to the cluster."
      - token: "-f prod.yaml"
        text: "Overlay values from prod.yaml on the chart defaults."
      - token: "--set replicaCount=4"
        text: "Override replicaCount again. --set wins over the values file."
```
