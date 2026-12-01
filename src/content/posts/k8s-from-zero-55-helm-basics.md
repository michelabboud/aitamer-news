---
title: "Kubernetes from Zero, part 55: Helm charts, releases, revisions and values"
description: "See Helm v3.22.1 add the Bitnami repository, pull nginx from that index and from an OCI registry, and follow how releases, revisions and value overrides fit together."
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
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-55-helm-basics-f5564a89.jpg
heroAlt: "A cream paper parcel tied with coral string sits on a slate-blue shelf beside three offset sand cards and a small steel-blue ship's wheel."
author: desk-bot
lessonKit:
  id: k8s-55
wildness:
  rating: 2
  verified: "helm v3.22.1 repo, pull, template and OCI pull on 1 Dec 2026"
  claimed: "helm install, upgrade and rollback were not sent to a cluster"
verdict: "A chart is the package, a release is one install of it, and each upgrade or rollback adds a revision. --set overrides -f, which overrides values.yaml."
sources:
  - title: "Using Helm"
    url: https://helm.sh/docs/intro/using_helm/
  - title: "Values files (Helm chart template guide)"
    url: https://helm.sh/docs/chart_template_guide/values_files/
  - title: "Use OCI-based registries"
    url: https://helm.sh/docs/topics/registries/
  - title: "Helm 4 Released"
    url: https://helm.sh/blog/helm-4-released/
  - title: "Helm 4 Overview"
    url: https://helm.sh/docs/overview/
  - title: "Kubernetes from Zero, part 54: bare metal Kubernetes"
    url: https://aitamer.news/posts/k8s-from-zero-54-bare-metal-kubernetes/
---

[Part 54](https://aitamer.news/posts/k8s-from-zero-54-bare-metal-kubernetes/) stayed on addresses, cluster lifecycle and disks. **Helm** is the client that packages the manifests you have been writing by hand. This lesson names the three objects Helm keeps apart, adds a chart repository, pulls a chart from that repository and from an OCI registry, and checks how value overrides merge. On this VM, `helm version` reported **v3.22.1**. We rendered charts with `helm template`. We did not run `helm install`, `helm upgrade` or `helm rollback`. This machine has no kubeconfig at `~/.kube/config`, so those three commands had nowhere to send objects even if we had typed them.

The work below used a clean Helm home so it would not mix with any other config on the machine:

```text
HELM_CONFIG_HOME=/tmp/helm-lab/config
HELM_CACHE_HOME=/tmp/helm-lab/cache
HELM_DATA_HOME=/tmp/helm-lab/data
```

Charts we created or pulled live under `/tmp/helm-lab`.

## What you will build

A working picture of chart, release and revision, a Bitnami repository on the Helm client, a pulled `nginx` chart archive from that repository and the same chart version from an OCI registry, and a precedence list you can reproduce with `helm template` and `--set`.

## The client we ran

```bash rail=helm-version
helm version
```

The process printed one line:

```text
version.BuildInfo{Version:"v3.22.1", GitCommit:"d6c1a0e4027caa6abc7892e7ea9f0cda7447baa3", GitTreeState:"clean", GoVersion:"go1.26.9"}
```

`helm version --short` printed `v3.22.1+gd6c1a0e`. The short form is the same commit, `d6c1a0e`, with the `g` prefix Git uses. The Go toolchain that built this binary is `go1.26.9`. Every command quoted later in this lesson, and in parts 56 and 57, used this binary.

The [values files page](https://helm.sh/docs/chart_template_guide/values_files/) warns that some of its text is written for Helm 3 and may lag Helm 4. The [registries page](https://helm.sh/docs/topics/registries/) carries the same warning. Everything we executed was checked with the v3.22.1 binary above.

## Chart, release, revision

![A chart is the package. A release is one named install. Each install, upgrade or rollback stores the next revision.](/diagrams/k8s-from-zero-55-helm-basics/chart-release-revision.svg)

From [Using Helm](https://helm.sh/docs/intro/using_helm/):

- A **chart** is the package: templates, default `values.yaml`, and `Chart.yaml`. It is a directory, or that directory packed into a `.tgz`. It is not yet anything in the cluster.
- `helm install` takes a **release name you choose** and a chart. That creates a release. The docs' walkthrough names one `happy-panda`. Omit the name and pass `--generate-name` if you want Helm to pick one. The release name is what you pass to `status`, `history`, `upgrade` and `rollback`. Two installs of the same chart are two releases if the names differ.
- A **revision** is the integer history of that release. The first revision is always 1. Every install, upgrade or rollback increments it by 1. A failed upgrade still occupies a number. The history is how you name the snapshot you want back.
- `helm status NAME` prints the current release. `helm history NAME` lists revision numbers.
- `helm rollback NAME 1` restores the contents of revision 1. The rollback itself is a new revision. `helm history --show-rollback-revision` adds a column for the revision a rollback targeted. Rolling back to 1 when you are on revision 4 does not rewind the integer to 1. It writes revision 5, whose manifests match revision 1.
- `helm upgrade` applies the least change that matches the new chart and values. The docs' example is `helm upgrade -f panda.yaml happy-panda bitnami/wordpress`.

Helm installs resources in a fixed kind order and returns before Pods are Ready. `--wait` holds until Deployments have their minimum ready Pods, PVCs are bound and Services have an IP, or until `--timeout` (default `5m0s`) marks the release failed. `helm uninstall` removes the release. In Helm 3 the release record goes with it unless you pass `--keep-history`. Without `--keep-history` there is no revision left to roll back to, because the release name itself is gone.

We did not execute install, upgrade, rollback or uninstall here. The revision rules are the using-helm page. The renders later in this lesson, and the chart directory in part 56, stop at `helm template`, which prints YAML and does not write a release.

## Add the Bitnami repository

Helm 3 ships with no default chart repository. `helm repo list` on a fresh config home is empty until you add one. With the config home above, this client printed:

```bash rail=helm-repo-add
helm repo add bitnami https://charts.bitnami.com/bitnami
helm repo list
```

```text
"bitnami" has been added to your repositories
NAME   	URL
bitnami	https://charts.bitnami.com/bitnami
```

`helm repo add` downloads that repository's `index.yaml` into the Helm cache and records the name `bitnami`. `helm repo list` reads the local config. It does not ask the network again. `helm repo update` is the command that refreshes the index later, when chart versions move.

`helm search repo` reads that local index. The rows this VM printed on 1 Dec 2026 for `bitnami/nginx`:

```text
NAME                            	CHART VERSION	APP VERSION	DESCRIPTION
bitnami/nginx                   	25.2.20      	1.31.10    	NGINX Open Source is a web server that can be a...
bitnami/nginx-ingress-controller	12.0.7       	1.13.1     	NGINX Ingress Controller is an Ingress controll...
bitnami/nginx-intel             	2.1.15       	0.4.9      	DEPRECATED NGINX Open Source for Intel is a lig...
```

The name `bitnami/nginx` is the repository name, a slash, and the chart name. Chart version `25.2.20` is the package version. App version `1.31.10` is the application the chart says it deploys. Those two numbers move on different clocks. A chart bump can change templates while the nginx image stays, or the image tag can move while the chart version stays. Read both columns. `bitnami/nginx-intel` is marked `DEPRECATED` in the description Helm printed. Search hits are not a recommendation. Chart versions move. Re-run `helm repo update` and `helm search repo` on your machine before you install anything.

`helm search hub` queries Artifact Hub and is a different index. We used `helm search repo`, which only sees repositories you have added.

## Pull the chart, then pull it again from OCI

![A classic chart repository serves index.yaml and tarballs. An OCI registry stores the same chart as a manifest with a content digest.](/diagrams/k8s-from-zero-55-helm-basics/oci-and-index.svg)

`helm pull` downloads a chart archive. It does not install it. From the Bitnami repository we added:

```bash rail=helm-pull
helm pull bitnami/nginx --destination /tmp/helm-lab/pulled-tgz
```

On Helm v3.22.1 this command printed nothing and exited 0. The destination directory then held:

```text
-rw-r--r-- 1 ubuntu ubuntu 62219 Dec  1 15:40 nginx-25.2.20.tgz
```

The filename is the chart name, a hyphen, and the chart version. 62219 bytes is the archive we got on 1 Dec 2026. Silence plus a file is success for this subcommand on this binary. A failure (unknown chart, network error, missing repo) prints an `Error:` line and a non-zero status. We also unpacked a copy with `helm pull bitnami/nginx --untar`. The unpacked `Chart.yaml` begins with annotations and then:

```yaml
apiVersion: v2
appVersion: 1.31.10
dependencies:
- name: common
  repository: oci://registry-1.docker.io/bitnamicharts
  tags:
  - bitnami-common
  version: 2.41.0
description: "NGINX Open Source is a web server that can be also used as a reverse proxy, load balancer, and HTTP cache. Recommended for high-demanding sites due to its ability to provide faster content."
name: nginx
version: 25.2.20
```

`version: 25.2.20` matches the search row. `appVersion: 1.31.10` matches the app version column. The dependency `common` at `2.41.0` is not in the Bitnami index we added. Its repository is `oci://registry-1.docker.io/bitnamicharts`. The chart you pull from a classic index can itself fetch libraries from a registry. That is why the next command matters even if you only ever type `bitnami/nginx`.

`helm show chart bitnami/nginx` printed the same identity lines (`name: nginx`, `version: 25.2.20`, `appVersion: 1.31.10`) without writing another tarball. `show` reads the chart. `pull` saves it.

The [registries page](https://helm.sh/docs/topics/registries/) says an OCI-based registry is the recommended place to store and share chart packages. A registry can hold zero or more Helm repositories, and each of those can hold zero or more packaged charts. The chart in the registry is an OCI manifest. The page's example manifest uses `application/vnd.cncf.helm.config.v1+json` for the config and `application/vnd.cncf.helm.chart.content.v1.tar+gzip` for the chart archive. A provenance file, when present, is a third layer, `application/vnd.cncf.helm.chart.provenance.v1.prov`.

Commands that accept `oci://` on that page are `helm pull`, `helm push`, `helm show`, `helm template`, `helm install` and `helm upgrade`. `helm push` only accepts a `.tgz` you already built with `helm package`. The reference you push to must start with `oci://` and must not include the chart name or the tag. Helm takes the name from `Chart.yaml` and the tag from the chart version. For download commands the reference does include the chart name. Installing by digest uses `@sha256:` on that reference. The page says a digest is immutable, and a chart whose digest does not match is not installed. The Helm 4 overview repeats that idea as a supply-chain feature: `helm install myapp oci://registry.example.com/charts/app@sha256:abc123...`.

`helm registry login` takes a hostname, optionally with a port. The registries page's table marks `ghcr.io` and `localhost:5000` valid, and marks `https://ghcr.io` and `ghcr.io/myrepo` invalid. The Helm 4 overview says the same rule as a breaking change: login is the domain only, so a later Helm can scope login at different levels of a registry. We did not log in. The Bitnami nginx chart we pulled is public.

```bash rail=helm-pull-oci
helm pull oci://registry-1.docker.io/bitnamicharts/nginx --version 25.2.20 --destination /tmp/helm-lab/oci
```

This one did print:

```text
Pulled: registry-1.docker.io/bitnamicharts/nginx:25.2.20
Digest: sha256:baacad1d9d2ebdd22c6e82dea5a06aa1fbecf2e339d992b01ce87463e8e86d29
```

The file next to that line was `nginx-25.2.20.tgz`, also 62219 bytes. Same chart version as the index pull, with a digest the classic `helm pull bitnami/nginx` line did not print. We did not `helm install` either archive.

Hosted registries the page lists include Amazon ECR, Azure Container Registry, Docker Hub, Google Artifact Registry, Harbor, and others. It also says Docker Registry or `zot` on a development computer is for testing. Moving an old index to OCI, on that page, is `helm pull` from the index and `helm push` of the resulting `.tgz`. A dependency can point at a registry without the chart basename:

```yaml
dependencies:
  - name: mychart
    version: "2.7.0"
    repository: "oci://localhost:5000/myrepo"
```

`helm dependency update` then fetches `oci://localhost:5000/myrepo/mychart:2.7.0`. The Bitnami `common` dependency we unpacked is that pattern against `registry-1.docker.io`.

## Helm 4, briefly, from helm.sh

The binary in this lesson is Helm 3. The project has published Helm 4, and the docs pages we used say they may lag it. The [release post](https://helm.sh/blog/helm-4-released/) is dated 17 November 2025 and says Helm v4.0.0 was released on Wednesday 12 November 2025 at KubeCon + CloudNativeCon, the first major version in six years. Features it lists:

- A redesigned plugin system that supports WebAssembly plugins.
- Post-renderers are plugins.
- Server-side apply.
- Resource waiting based on kstatus.
- Content-based caching of charts.
- Logging through slog.
- Reproducible chart archives.
- An updated SDK, with a new experimental chart API version described as coming soon at the time of that post.

The same post says Helm 3 keeps bug fixes until 8 July 2026 and security fixes until 11 November 2026, and that features are not backported aside from Kubernetes client libraries. The [Helm 4 overview](https://helm.sh/docs/overview/) adds that charts stay compatible: v2 charts continue to work, and a chart v3 format is experimental. It says new installs default to server-side apply, while upgrades and rollbacks follow the apply method the release already used, so a release created by Helm 3 stays on client-side apply unless you pass `--server-side`. It also says `helm registry login` refuses a full URL. We did not install Helm 4 on this VM. The commands and the stdout in this lesson are v3.22.1.

## What Helm 4 would change, from the pages we opened

The binary under test is v3.22.1. The [Helm 4 overview](https://helm.sh/docs/overview/) and the [12 November 2025 release post](https://helm.sh/blog/helm-4-released/) are the sources for this section. We did not install that client, so none of the following showed up in our stdout.

The release post calls v4.0.0 the first major version in six years and lists a redesigned plugin system with an optional WebAssembly runtime, post-renderers as plugins, server-side apply, waiting based on kstatus, content-based caching of charts, logging through slog, reproducible chart archives, and an SDK that can host more than one chart API. It keeps Helm 3 on bug fixes until 8 July 2026 and security fixes until 11 November 2026, and it says features are not backported aside from Kubernetes client libraries. Helm's own site, when we read it, listed a later feature release on the calendar. That calendar is not a version we ran.

The overview's breaking changes that touch commands from this lesson:

- Post-renderers are plugins. The overview says you no longer pass an executable path to the post-renderer flag. You pass a plugin name. Our renders did not use a post-renderer.
- `helm registry login` takes a domain, not a URL. The registries page shows the same table for the docs that still describe Helm 3: `ghcr.io` is valid, `https://ghcr.io` is not. We did not log in.
- New installs default to server-side apply. Upgrades and rollbacks follow the apply method the release already used, so a release created by Helm 3 stays on client-side apply unless you pass `--server-side`. We created no release, so there was no apply method to latch.
- Charts stay compatible. The overview says v2 charts continue to work and chart v3 is experimental. `demo-chart` and the Bitnami nginx chart we pulled are `apiVersion: v2`.

OCI digests are called out as a supply-chain feature: install `oci://registry.example.com/charts/app@sha256:...` and refuse a chart whose bytes do not match. Our OCI pull printed `sha256:baacad1d9d2ebdd22c6e82dea5a06aa1fbecf2e339d992b01ce87463e8e86d29` for `bitnamicharts/nginx:25.2.20`. We stopped at pull. We did not install by that digest. A tag can move. That digest names the bytes we downloaded on 1 Dec 2026.

Multi-document values files are listed as a Helm 4 feature. On v3.22.1 we passed two separate `-f` files, `a.yaml` and `b.yaml`, and the rightmost file won. That is the Helm 3 rule we measured. It is not the multi-document feature.

## The nginx chart we unpacked

`helm pull bitnami/nginx --untar` wrote a `Chart.yaml` whose annotations name the images the chart knows about. The block we read:

```yaml
annotations:
  images: |
    - name: git
      version: 2.56.1
      image: registry-1.docker.io/bitnami/git:latest
    - name: nginx
      version: 1.31.10
      image: registry-1.docker.io/bitnami/nginx:latest
    - name: nginx-exporter
      version: 1.5.3
      image: registry-1.docker.io/bitnami/nginx-exporter:latest
  licenses: Apache-2.0
name: nginx
version: 25.2.20
appVersion: 1.31.10
```

`appVersion` matches the nginx image's `version` field, `1.31.10`. The image reference in the annotation is `bitnami/nginx:latest`, not `:1.31.10`. The chart's values, not this annotation, decide the tag that would be deployed. We did not render `bitnami/nginx` with `helm template` in this lesson. Rendering that chart pulls in the `common` subchart from `oci://registry-1.docker.io/bitnamicharts` at version `2.41.0`, which `helm template` will fetch if it is not already in `charts/`. The unpacked tree we looked at already contained `charts/common`. Treat `latest` in an annotation as a pointer the publisher wrote, and the values file as the input you can override.

The registries page describes the OCI manifest for a chart as two layers at minimum: config `application/vnd.cncf.helm.config.v1+json`, and the archive `application/vnd.cncf.helm.chart.content.v1.tar+gzip`. A `.prov` file beside the tarball is uploaded on `helm push` as `application/vnd.cncf.helm.chart.provenance.v1.prov`. We did not push, and we did not create a provenance file. `helm pull` of the public chart did not require `helm registry login`.

## Which values win

![chart values.yaml, then a parent chart, then -f files from left to right, then --set.](/diagrams/k8s-from-zero-55-helm-basics/values-override-precedence.svg)

The [values files guide](https://helm.sh/docs/chart_template_guide/values_files/) lists sources from least specific to most specific:

1. The chart's `values.yaml`.
2. If this chart is a subchart, the parent chart's `values.yaml`.
3. Files passed with `-f` or `--values`. The rightmost file wins.
4. `--set` (and the same family of flags). `--set` is merged on top of `-f`.

Using Helm adds two operational notes: values passed with `--set` are stored on the release, `helm get values NAME` shows them, and `helm upgrade --reset-values` clears them. We did not create a release, so we did not observe that Secret. Helm 3 stores release data in a Secret in the release namespace. `helm get values` would read it. `helm template` has no release Secret to read, which is why the merge tests below are about the rendered YAML only.

We checked the merge with `helm template` on the scaffold from `helm create` (part 56 walks that directory). The files were:

```yaml
# /tmp/helm-lab/a.yaml
replicaCount: 2
```

```yaml
# /tmp/helm-lab/b.yaml
replicaCount: 4
```

Default `replicaCount` in `demo-chart/values.yaml` is 1.

```bash rail=helm-values-merge
helm template demo demo-chart -f a.yaml -f b.yaml
helm template demo demo-chart -f b.yaml --set replicaCount=9
helm template demo demo-chart --set replicaCount=3
```

Each command printed a Deployment whose `replicas:` line was:

```text
replicas: 4
replicas: 9
replicas: 3
```

The first command read `a.yaml` and then `b.yaml`. The rightmost file won, so 4 replaced both the chart default 1 and the earlier file's 2. The second command started from `b.yaml` (4) and then applied `--set replicaCount=9`, so the render showed 9. The third command had no `-f` file. `--set replicaCount=3` replaced the chart default and printed 3. That matches the documented order on this binary. The release name `demo` and the chart directory `demo-chart` are the same arguments part 56 uses. They do not change `replicaCount`. They change object names.

To drop a default key, set it to `null`. The values page shows why: Helm merges maps, so a new probe handler can sit beside the default `httpGet` unless you null the old key. Merging is why a small `-f` file does not have to repeat the whole `values.yaml`. It is also why a key you hoped to replace is still there when you only added a sibling.

`--set` has a syntax of its own for lists and nested keys (`replicaCount=9`, `image.tag=1.27`). Quoting gets sharp once a value contains a comma or a brace, because `--set` parses the string before YAML does. A values file does not have that second parser. When the value is a sentence, a certificate, or a list, `-f` is the form that stays YAML. We used `--set` for integers and for `service.type=LoadBalancer` in part 56, where the value is a single token.

## What this client is pointed at

`helm env` prints the paths and knobs the binary is using. With our three home variables set, the lines that place files were:

```text
HELM_CACHE_HOME="/tmp/helm-lab/cache"
HELM_CONFIG_HOME="/tmp/helm-lab/config"
HELM_DATA_HOME="/tmp/helm-lab/data"
HELM_PLUGINS="/tmp/helm-lab/data/plugins"
HELM_REGISTRY_CONFIG="/tmp/helm-lab/config/registry/config.json"
HELM_REPOSITORY_CACHE="/tmp/helm-lab/cache/repository"
HELM_REPOSITORY_CONFIG="/tmp/helm-lab/config/repositories.yaml"
```

`HELM_REPOSITORY_CONFIG` is the file `helm repo list` reads. `HELM_REPOSITORY_CACHE` is where the downloaded `index.yaml` for `bitnami` lives. `HELM_REGISTRY_CONFIG` is the OCI login store. We never ran `helm registry login`, so that file is only the path the client would use. The Kubernetes fields printed empty: `HELM_KUBEAPISERVER`, `HELM_KUBECONTEXT`, `HELM_KUBETOKEN`, `HELM_KUBECAFILE`. `HELM_NAMESPACE` was `default`. Empty kube fields match the missing kubeconfig. They are not a cluster.

```bash rail=helm-env
helm env
```

Refreshing the index:

```bash rail=helm-repo-update
helm repo update
```

```text
Hang tight while we grab the latest from your chart repositories...
...Successfully got an update from the "bitnami" chart repository
Update Complete. ⎈Happy Helming!⎈
```

The ship's-wheel glyphs are part of that success line on this binary. The sentence that matters is the successful update from the `bitnami` repository. `helm search repo bitnami/nginx --versions` then listed more than the one row from a plain search. The first lines on 1 Dec 2026:

```text
bitnami/nginx    25.2.20    1.31.10
bitnami/nginx    25.2.19    1.31.10
bitnami/nginx    25.2.18    1.31.9
bitnami/nginx    25.2.17    1.31.9
```

Chart `25.2.20` and `25.2.19` both say app version `1.31.10`. Chart `25.2.18` says app `1.31.9`. A chart version bump is not the same event as an application version bump. `helm pull` without `--version` takes the newest chart version in the index, which on this day was `25.2.20`. Pass `--version` when you need a row further down the list. We pulled `25.2.20` from the index and the same version from OCI.

`helm show values bitnami/nginx` prints the chart's default values without installing. The top of that file, on the copy we downloaded, is a Broadcom copyright, SPDX `APACHE-2.0`, and a `global` map: `imageRegistry` empty, `imagePullSecrets` an empty list, `defaultFips: restricted`, `clusterDomain: cluster.local`. Those are Bitnami's keys, not the keys in our `demo-chart`. The lesson's merge experiments stay on `demo-chart` because its `values.yaml` fits on a page. The Bitnami values file is the size of a real chart: image registry, security context, probes, service type, and a dependency's values under their own key. When you `-f` a file onto `bitnami/nginx`, you are merging into that tree, with the same rightmost-file rule.

## The Bitnami values we opened, next to the scaffold

`helm show values bitnami/nginx` wrote 1310 lines on this VM. We did not render that chart. We did read the image, replica and Service blocks, because they use the same words as `demo-chart` and they do not mean the same defaults.

The image block:

```yaml
image:
  registry: registry-1.docker.io
  repository: bitnami/nginx
  tag: latest
  digest: ""
  pullPolicy: IfNotPresent
```

`demo-chart` has no `registry` and no `digest`. Its tag is empty so the template falls back to `appVersion`. Bitnami's tag is the string `latest`, and `digest` is empty. An empty digest means the chart is not pinning the image by hash in the values we read. The annotation in `Chart.yaml` said nginx version `1.31.10` and image `bitnami/nginx:latest`. Those two lines can drift. `appVersion: 1.31.10` is the chart's claim about the application. `tag: latest` is what a render would put on the Pod unless a values file replaces it. We did not install, so no Pod pulled `latest`.

`replicaCount: 1` matches the scaffold. Bitnami also sets `revisionHistoryLimit: 10` and `updateStrategy.type: RollingUpdate`. The scaffold leaves strategy at the Kubernetes default by not mentioning it. Same replica count, different amount of Deployment spec.

The Service block starts:

```yaml
service:
  type: LoadBalancer
  ports:
    http: 80
    https: 443
  loadBalancerIP: ""
```

`demo-chart` defaults to `ClusterIP` on port 80. Bitnami defaults to `LoadBalancer` with HTTP and HTTPS. On a cloud cluster that type asks the cloud controller for an address. On the bare-metal layout in part 54, a `LoadBalancer` Service stays pending until MetalLB or kube-vip has a pool that can announce one. `loadBalancerIP: ""` does not reserve an address. It leaves the field unset. Part 54's pools are the place an address would come from, and we did not apply those pools either.

That is why this lesson's merges stay on `demo-chart`. A one-line `--set replicaCount=9` is readable there. The same flag on `bitnami/nginx` is valid, and it lands in a values tree that also sets image registry, FIPS, a LoadBalancer Service and a `common` subchart. Rightmost `-f` still wins. The blast radius of a small file is the keys you named, merged into everything you did not name.

## Two pulls of nginx 25.2.20, side by side

Both commands fetched chart version `25.2.20` on 1 Dec 2026. The files were the same size, 62219 bytes. The clients told different stories.

| | Index pull | OCI pull |
|---|---|---|
| Command | `helm pull bitnami/nginx` | `helm pull oci://registry-1.docker.io/bitnamicharts/nginx --version 25.2.20` |
| Stdout | empty, exit 0 | `Pulled:` and a digest |
| Digest printed | no | `sha256:baacad1d9d2ebdd22c6e82dea5a06aa1fbecf2e339d992b01ce87463e8e86d29` |
| Name in the reference | `bitnami/nginx` from `helm repo add` | registry host, repository, chart name |
| Version selection | newest index row, which was 25.2.20 | `--version 25.2.20` |

The index pull is quiet because this v3.22.1 binary does not print a digest for classic repositories. Success is the tarball plus exit 0. The OCI pull prints the digest because the registry manifest has one. The registries page says a digest is the immutable name, and an install that pins `@sha256:` refuses bytes that do not match. We did not install. We did record the digest of the bytes we pulled.

Inside the unpacked chart, `common` is not a second copy of that tarball. It is a dependency:

```yaml
dependencies:
- name: common
  repository: oci://registry-1.docker.io/bitnamicharts
  version: 2.41.0
```

The repository line has no chart basename. The registries page says `helm dependency update` adds the name and the version, fetching `oci://registry-1.docker.io/bitnamicharts/common:2.41.0`. Our unpacked tree already contained `charts/common`. A render of `bitnami/nginx` from the directory uses that vendored copy. A render straight from `bitnami/nginx` after `helm repo update` uses whatever the index says is current, which on a later day may not be 25.2.20. `--version` on the OCI command is how we forced the same chart version as the index's top row.

`helm show chart bitnami/nginx` printed `version: 25.2.20` and `appVersion: 1.31.10` without writing a third tarball. Use `show` when you want the nameplate. Use `pull` when you want the bytes. Use `template` when you want YAML. Use `install` only when a kubeconfig points at a cluster you mean to change. This VM has none, and `helm get values demo` already demonstrated the refusal.

## Map merge, measured on the scaffold

The values guide says Helm merges maps, so a new probe handler can sit beside the default `httpGet` unless you set the old key to `null`. We checked that on `demo-chart`, whose default liveness probe is `httpGet` path `/` on port `http`.

`/tmp/helm-lab/probe.yaml`:

```yaml
livenessProbe:
  exec:
    command: ["true"]
```

```bash rail=helm-probe-merge
helm template demo demo-chart -f probe.yaml --show-only templates/deployment.yaml
```

The container's liveness probe rendered as both handlers:

```yaml
livenessProbe:
  exec:
    command:
    - "true"
  httpGet:
    path: /
    port: http
```

The Deployment template does `toYaml` on `.Values.livenessProbe`. It does not choose one handler. The merge already happened in the values. Adding `exec` left `httpGet` in place. Kubernetes would reject a probe that sets two handlers. The template is faithful to a values map you did not mean to union.

`/tmp/helm-lab/probe-null.yaml` adds the null:

```yaml
livenessProbe:
  httpGet: null
  exec:
    command: ["true"]
```

The same template then rendered:

```yaml
livenessProbe:
  exec:
    command:
    - "true"
```

`httpGet` is gone. `readinessProbe` was untouched, because the file did not mention it, and it still has the chart's `httpGet`. Null is per key. It is not a replacement of every probe in the chart.

## A command that tried to reach an API

`helm template` does not need a cluster. Other subcommands do. We ran one of them once, to record the failure, and we did not run `helm install`, `helm upgrade` or `helm rollback`:

```bash rail=helm-get-values
helm get values demo
```

```text
Error: Kubernetes cluster unreachable: Get "http://localhost:8080/version": dial tcp [::1]:8080: connect: connection refused
```

Helm looked for an API server at `localhost:8080`, which is the client default when no kubeconfig is present. Nothing accepted the connection. There is no release named `demo` to read, because a release lives in the cluster. `helm template demo demo-chart` can still print YAML for the name `demo`. The name in a template command is an input to the renderer. The name in `helm get` is a lookup. They share a word and not a storage place.

## Upgrade and rollback, as a timeline

![Revision 1 is the install, revision 2 is an upgrade, revision 3 is a rollback to revision 1.](/diagrams/k8s-from-zero-55-helm-basics/helm-upgrade-rollback-timeline.svg)

When you do run this against a cluster, the commands from the using-helm page are:

```bash rail=helm-upgrade-rollback
helm upgrade -f panda.yaml happy-panda bitnami/wordpress
helm get values happy-panda
helm history happy-panda
helm rollback happy-panda 1
```

`--wait` and `--timeout` belong on install and upgrade when you want Helm to notice a Pod that never becomes Ready. Those four commands were not run on this VM. `happy-panda` and `bitnami/wordpress` are the documentation's names, not a release we created. `panda.yaml` is their values file, not a file in `/tmp/helm-lab`.

What the timeline is claiming, from that page:

1. `helm install` writes revision 1.
2. `helm upgrade -f panda.yaml` writes revision 2. The values in `panda.yaml` are part of that revision. `helm get values` shows the values stored for the current revision, including keys that arrived through `--set`.
3. `helm history` lists both integers.
4. `helm rollback happy-panda 1` writes a new revision whose chart and values match revision 1. History then shows three revisions, and the newest one's content is the old content.

`--reuse-values` on a later upgrade keeps the previous release's values and merges the new `--set` or `-f` on top. `--reset-values` drops back to the chart defaults and then applies only the flags on this command. We did not run either flag. They matter once a release exists, because the stored values are a fourth input the local `helm template` experiments do not have.

## Which subcommand touches the cluster

The commands in this lesson split on one fact we measured: some of them finished with no kubeconfig, and `helm get values` did not.

| Command | Talks to an API server on this VM | What we got |
|---|---|---|
| `helm version` | no | v3.22.1, commit d6c1a0e, go1.26.9 |
| `helm env` | no | homes under `/tmp/helm-lab`, kube fields empty |
| `helm repo add` / `repo update` / `search repo` | no, they talk to the chart repository | bitnami index, nginx 25.2.20 |
| `helm pull` index and OCI | no, they talk to the repository or the registry | two 62219-byte tarballs, one digest |
| `helm show chart` / `helm show values` | no | nameplate and the 1310-line values file |
| `helm template` | no | YAML, including the probe merge |
| `helm get values demo` | yes, it tried | `connection refused` to `http://localhost:8080/version` |
| `helm install`, `upgrade`, `rollback` | would, so we did not run them | no release, no revision |

`helm template` borrows the vocabulary of install (a release name, a chart, values) and stops before the client builds a REST call. That is why the release name `demo` can appear in labels while `helm get values demo` fails. The name is an argument to the renderer until a release object exists. Creating that object is `helm install`. We left it unrun.

## When it goes wrong

**`helm search repo` is empty.** Helm 3 has no built-in repository. `helm repo add` has to succeed first, and `helm repo update` has to refresh the index after the publisher pushes new charts. `helm search hub` will still return rows, because it talks to Artifact Hub, which is a different catalog.

**`helm pull bitnami/nginx` prints nothing.** On v3.22.1 that was success. Look for the `.tgz` and a zero exit status. The OCI form of the same chart version printed `Pulled:` and a `Digest:` line. Do not treat the quiet command as a hang if the file appeared.

**The chart version and the app version disagree with what you deployed.** Search showed chart `25.2.20` and app `1.31.10`. The unpacked `Chart.yaml` agrees. A running container can still be on another tag if a values file sets `image.tag`. The app version is the chart's default, not a promise about a cluster we never installed into.

**`--set` seemed to lose to a file.** On this binary it did not. `replicaCount=9` after `-f b.yaml` rendered 9. If a render shows the file's value, the `--set` key is probably nested under the wrong parent, or a later `--set` replaced it. The rightmost `-f` wins among files. `--set` wins over files.

**A values file did not remove a default key.** Maps merge. Set the old key to `null` when the new map should not keep the chart's default sibling. The values guide uses probe handlers as the example.

**Install, upgrade or rollback "succeeded" in a notebook without a cluster.** They did not run here. `helm get values demo` is the command we did run that needs a cluster, and it stopped at `connection refused` on `localhost:8080`. A release revision is a record in the cluster. `helm template` cannot create one, and it cannot roll one back.

**Two probe handlers on one container.** Adding `exec` under `livenessProbe` left the chart's `httpGet` in the render. Set `httpGet: null` in the same values file when the new handler should be the only one. We rendered both shapes.

**The newest chart version is not the app version you remember.** `--versions` showed chart `25.2.20` and `25.2.19` both advertising app `1.31.10`, and `25.2.18` advertising `1.31.9`. Pin `--version` on `helm pull` when the top row is not the row you read.

**Helm 4 docs and Helm 3 behavior.** The values and registries pages both warn that they may lag Helm 4. Server-side apply as the default for new installs, plugin post-renderers, and registry login without a URL scheme are Helm 4 overview items. This VM's binary is v3.22.1, inside the Helm 3 support window the release post describes (bug fixes through 8 July 2026, security fixes through 11 November 2026).

## Cheat sheet

| Task | Command | What we saw |
|---|---|---|
| Client version | `helm version` | v3.22.1, git d6c1a0e, go1.26.9 |
| Add a repo | `helm repo add bitnami https://charts.bitnami.com/bitnami` | "has been added to your repositories" |
| Search local index | `helm search repo bitnami/nginx` | nginx chart 25.2.20, app 1.31.10 |
| Pull from the index | `helm pull bitnami/nginx --destination ...` | no stdout, exit 0, `nginx-25.2.20.tgz` is 62219 bytes |
| Pull from OCI | `helm pull oci://registry-1.docker.io/bitnamicharts/nginx --version 25.2.20` | `Pulled:` plus digest `sha256:baacad1d...` |
| Render only | `helm template NAME CHART` | YAML, no API server |
| Rightmost file wins | `helm template ... -f a.yaml -f b.yaml` | `replicas: 4` |
| `--set` wins | `--set replicaCount=9` | `replicas: 9` |
| History | `helm history NAME` | docs only, no cluster here |

## Recap

- A **chart** is the package. A **release** is one named install. A **revision** increments on install, upgrade and rollback. A rollback writes a new revision. It does not reuse the old number.
- Helm 3 has no built-in chart repo. `helm repo add bitnami` against `https://charts.bitnami.com/bitnami` succeeded on this VM. Search showed `bitnami/nginx` at chart `25.2.20`, app `1.31.10`.
- `helm pull bitnami/nginx` wrote a 62219-byte tarball and printed nothing. `helm pull oci://registry-1.docker.io/bitnamicharts/nginx --version 25.2.20` printed a digest. The unpacked chart depends on `common` from that same OCI registry.
- Helm 4.0.0 shipped on 12 November 2025. This lesson's binary is still v3.22.1. Chart v2 packages remain the format we pulled.
- Value precedence we rendered: `values.yaml`, then `-f` left to right, then `--set`. The three renders printed `replicas: 4`, `replicas: 9` and `replicas: 3`.
- Install, upgrade and rollback were not run. There is no kubeconfig on this machine.

*Command behavior is from Helm v3.22.1 on 1 Dec 2026 and from [helm.sh/docs](https://helm.sh/docs/intro/using_helm/). OCI behavior is from the [registries page](https://helm.sh/docs/topics/registries/) and from the pull we ran. Helm 4 dates and features are from the [release post](https://helm.sh/blog/helm-4-released/) and the [overview](https://helm.sh/docs/overview/). Kubernetes® is a registered trademark of The Linux Foundation.*

```rail
id: "helm-version"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client. This VM's binary is v3.22.1."
      - token: "version"
        text: "Print build information. The full form includes Version, GitCommit, GitTreeState and GoVersion."
```

```rail
id: "helm-repo-add"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "repo"
        text: "The command group for classic chart repositories, the ones that publish an index.yaml."
      - token: "add"
        text: "Record a repository name and URL, and download its index into the local Helm cache."
      - token: "bitnami"
        text: "The local name. Later commands write bitnami/nginx, which is this name, a slash, and the chart name."
      - token: "https://charts.bitnami.com/bitnami"
        text: "The repository URL we added. helm repo list then printed this URL next to the name bitnami."
      - token: "list"
        text: "Print the repositories stored in HELM_CONFIG_HOME. It reads local config and does not refresh the index."
```

```rail
id: "helm-pull"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "pull"
        text: "Download a chart archive. It does not install the chart and does not create a release."
      - token: "bitnami/nginx"
        text: "Repository name bitnami and chart name nginx. Search showed chart version 25.2.20 on 1 Dec 2026."
      - token: "--destination"
        text: "Directory for the .tgz. Without it, Helm writes the archive in the current directory."
      - token: "/tmp/helm-lab/pulled-tgz"
        text: "The directory we used. The command printed nothing, exited 0, and left nginx-25.2.20.tgz of 62219 bytes."
```

```rail
id: "helm-pull-oci"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client. OCI pull is built in. This was not a plugin."
      - token: "pull"
        text: "Download a chart. The oci:// form also printed a digest."
      - token: "oci://registry-1.docker.io/bitnamicharts/nginx"
        text: "Registry host, repository bitnamicharts, chart name nginx. The basename is required on pull and omitted on push."
      - token: "--version"
        text: "The chart version to pull. We passed the same 25.2.20 the index search printed."
      - token: "25.2.20"
        text: "Chart version. The client printed the tag nginx:25.2.20 and a sha256 digest."
      - token: "--destination"
        text: "Directory for the archive. We used /tmp/helm-lab/oci. The file was again 62219 bytes."
      - token: "/tmp/helm-lab/oci"
        text: "Empty directory created for this pull so it would not mix with the index tarball."
```

```rail
id: "helm-values-merge"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the chart to YAML. It does not contact an API server and does not store a release."
      - token: "demo"
        text: "The release name. It becomes part of object names. It does not set replicaCount."
      - token: "demo-chart"
        text: "The chart directory from helm create, under /tmp/helm-lab. Part 56 walks the files."
      - token: "-f"
        text: "Short form of --values. A YAML file merged on top of the chart values. The rightmost -f file wins."
      - token: "a.yaml"
        text: "Sets replicaCount to 2. The first command also passed b.yaml, so this file lost."
      - token: "b.yaml"
        text: "Sets replicaCount to 4. The first render printed replicas: 4."
      - token: "--set"
        text: "Set a value on the command line. It is merged after every -f file."
      - token: "replicaCount=9"
        text: "Overrides replicaCount. The second render printed replicas: 9."
      - token: "replicaCount=3"
        text: "The third command had no -f file. The render printed replicas: 3, above the chart default of 1."
```

```rail
id: "helm-env"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client, v3.22.1."
      - token: "env"
        text: "Print the paths and flags this process is using, including the config, cache and data homes we set under /tmp/helm-lab."
```

```rail
id: "helm-repo-update"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "repo"
        text: "The classic repository command group."
      - token: "update"
        text: "Download a fresh index for each repo in repositories.yaml. The bitnami index updated successfully."
```

```rail
id: "helm-probe-merge"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the chart. The probe merge is visible in the Deployment YAML."
      - token: "demo"
        text: "Release name."
      - token: "demo-chart"
        text: "Scaffold chart whose default liveness probe is httpGet."
      - token: "-f"
        text: "Values file merged on top of values.yaml."
      - token: "probe.yaml"
        text: "Adds livenessProbe.exec and leaves httpGet in place. A second file sets httpGet to null and the httpGet block disappears."
      - token: "--show-only"
        text: "Print templates/deployment.yaml so the probe block is easy to read."
      - token: "templates/deployment.yaml"
        text: "The template passes .Values.livenessProbe through toYaml. It prints whatever map the merge produced."
```

```rail
id: "helm-get-values"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client. This subcommand talks to the API server. template does not."
      - token: "get"
        text: "Read a release stored in the cluster."
      - token: "values"
        text: "Print the values saved on that release."
      - token: "demo"
        text: "The release name we asked for. There is no such release here. The client failed before a lookup, with connection refused to localhost:8080."
```

```rail
id: "helm-upgrade-rollback"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client. These four commands were not run. There is no kubeconfig on this VM."
      - token: "upgrade"
        text: "Move an existing release to a new chart and values. The using-helm page says this writes the next revision."
      - token: "-f"
        text: "Values file merged for this upgrade. The docs' file is panda.yaml."
      - token: "panda.yaml"
        text: "The values file in the using-helm example. It is not a file we created."
      - token: "happy-panda"
        text: "The release name in that example."
      - token: "bitnami/wordpress"
        text: "A chart reference in that example. We added the bitnami repo and pulled nginx, not wordpress."
      - token: "get"
        text: "Read data stored on a release."
      - token: "values"
        text: "Print the values stored for the current revision, including keys that arrived through --set."
      - token: "history"
        text: "List revision numbers for the release. Install, upgrade and rollback each add one."
      - token: "rollback"
        text: "Write a new revision whose content matches an older revision. The integer does not go backwards."
      - token: "1"
        text: "The revision to copy. The first revision is always 1."
```
