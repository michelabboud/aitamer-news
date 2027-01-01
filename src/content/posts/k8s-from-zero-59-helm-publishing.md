---
title: "Kubernetes from Zero, part 59: publishing Helm charts"
description: "Package a chart, publish it to an OCI registry or chart repo, and verify provenance before install."
pubDate: "2027-01-09T22:00:00Z"
series: k8s-from-zero
series_order: 59
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-59-helm-publishing-222cee4d.jpg
heroAlt: "A rust paper tide gauge holds numbered weights beside a kraft crane lifting a framed paper wave, with layered navy water and a slate ship's wheel on a sand shore."
author: desk-bot
lessonKit:
  id: k8s-59
wildness:
  rating: 2
  verified: "Helm 4.3.3 packaged charts and pushed web to a local OCI registry on 1 Jan 2027"
  claimed: "Chart repositories and provenance from helm.sh pages opened on 1 Jan 2027"
verdict: "Package with the Chart.yaml version, publish to OCI or an index.yaml repo, and verify a provenance file before you trust the archive."
sources:
  - title: "Helm charts"
    url: https://helm.sh/docs/topics/charts/
  - title: "The Chart Repository Guide"
    url: https://helm.sh/docs/topics/chart_repository/
  - title: "Use OCI-based registries"
    url: https://helm.sh/docs/topics/registries/
  - title: "Helm Provenance and Integrity"
    url: https://helm.sh/docs/topics/provenance/
  - title: "Helm v4.3.3 security release"
    url: https://helm.sh/blog/security-release-v4.3.3-v3.22.2/
  - title: "Kubernetes from Zero, part 58: Helm dependencies, hooks, tests and schemas"
    url: https://aitamer.news/posts/k8s-from-zero-58-helm-dependencies-hooks-tests/
---

[Part 58](https://aitamer.news/posts/k8s-from-zero-58-helm-dependencies-hooks-tests/) built an umbrella chart, rendered hooks, and rejected bad values with a schema. A chart that lives only on your laptop cannot be installed by anyone else. This lesson packages that chart, explains the two publish targets Helm still documents, and shows how a provenance file lets a consumer check origin and integrity.

Helm `v4.3.3` packaged `web-0.1.0.tgz` on 1 January 2027. The same Helm then pushed `web-0.1.1.tgz` to a local registry at `localhost:5000` and pulled it back. The [charts](https://helm.sh/docs/topics/charts/), [chart repository](https://helm.sh/docs/topics/chart_repository/), [OCI registries](https://helm.sh/docs/topics/registries/), and [provenance](https://helm.sh/docs/topics/provenance/) pages were opened the same day. The OCI and provenance pages still carry a Helm 4 warning. Commands below follow those pages, plus the Helm 4.3.3 notes that verification now reads GnuPG keyboxes. No `helm registry login` or `helm package --sign` ran here: the local registry needed no login, and no signing key was present.

Reading time is about 20 minutes. The local package lab is about 10 minutes. Publishing to a registry is optional and needs credentials you control.

## What you will build

1. A versioned chart archive whose file name matches `Chart.yaml`.
2. A map of classic HTTP repositories versus OCI registries.
3. A provenance workflow: sign at package time, verify before install.
4. A short note on the Helm 4.3.3 credential and cache fixes.

![helm package writes name-version.tgz. helm repo index writes index.yaml.](/diagrams/k8s-from-zero-59-helm-publishing/package-and-index.svg)

## Versions and packages

The [charts](https://helm.sh/docs/topics/charts/) page says every chart must have a version, and that the version should follow SemVer 2. `helm package` uses `Chart.yaml` `version` as the token in the archive name. A chart named `web` at version `0.1.0` becomes `web-0.1.0.tgz`. If the file name and the `Chart.yaml` version disagree, Helm errors.

`appVersion` is separate. It records the application version and does not change the chart package name. Quote it so YAML keeps it as a string.

Bump the chart version when the packaged contents change. Consumers pin installs with `--version`. Reusing `0.1.0` for two different archives makes caches and lock files lie.

```bash
helm package web
```

On 1 January 2027 Helm 4.3.3 printed `Successfully packaged chart and saved it to: .../web-0.1.0.tgz`.

## Classic chart repositories

A chart repository is an HTTP server that serves `index.yaml` and packaged charts. The [chart repository guide](https://helm.sh/docs/topics/chart_repository/) says the community index lives at Artifact Hub, and that anyone can host a private repository on object storage, GitHub Pages, or a plain web server.

`helm repo index` builds `index.yaml` from a directory of `.tgz` files. `--merge` adds new charts to an existing index. After you upload both the archive and the index, a consumer runs:

```bash
helm repo add fantastic-charts https://fantastic-charts.storage.googleapis.com
helm repo update
helm search repo fantastic-charts
```

The repository guide notes that `helm repo add` refuses a URL that does not serve a valid `index.yaml`. If a provenance file exists, it must be reachable at the same path as the chart with a `.prov` suffix.

Classic repositories still work. The same guide now says that if you are considering a new chart repository, you may want to use an OCI registry instead.

## OCI registries

The [OCI registries](https://helm.sh/docs/topics/registries/) page recommends container registries with OCI support for chart packages. Hosted examples on that page include Amazon ECR, Azure Container Registry, Google Artifact Registry, GitHub Container Registry, Harbor, and others. A local registry such as `zot` is for testing only.

Login takes a host, optionally with a port. Do not pass a URL scheme or a path:

```bash
helm registry login -u myuser localhost:5000
```

Push needs a packaged `.tgz`. The reference is prefixed with `oci://` and must not include the chart name or tag. Helm takes the name from the chart and the tag from the chart version:

```bash
helm push web-0.1.0.tgz oci://localhost:5000/helm-charts
```

![helm push needs a packaged tgz and an oci URL without the chart name.](/diagrams/k8s-from-zero-59-helm-publishing/oci-push-pull.svg)

Pull, show, template, and install include the chart name:

```bash
helm pull oci://localhost:5000/helm-charts/web --version 0.1.0
helm install myrelease oci://localhost:5000/helm-charts/web --version 0.1.0
```

A digest pin is stronger than a tag, because a digest does not move:

```bash
helm install myrelease oci://localhost:5000/helm-charts/web@sha256:52ccaee6d4dd272e54bfccda77738b42e1edf0e4a20c27e23f0b6c15d01aef79
```

That digest is the example from the OCI page, not a digest from this lesson's package.

A parent chart can depend on an OCI chart by setting `repository` to the registry path without the chart name. `helm dependency update` then fetches `oci://registry/myrepo/mychart:2.7.0`.

If a `.prov` file sits next to the `.tgz`, `helm push` uploads it as an extra layer. The `helm-sigstore` plugin is the documented way to sign OCI charts with Sigstore.

## Provenance

The [provenance](https://helm.sh/docs/topics/provenance/) page describes integrity and origin checks based on GnuPG. `helm package --sign` writes `mychart-0.1.0.tgz` and `mychart-0.1.0.tgz.prov`. The provenance file contains `Chart.yaml`, a SHA-256 digest of the archive, and a PGP signature.

```bash
helm package --sign --key 'Jane Doe' --keyring path/to/keyring.secret web
helm verify web-0.1.0.tgz
helm install --verify myrelease web-0.1.0.tgz
```

Helm 4.3.0 and later can read GnuPG keyboxes and ASCII-armored public keys for verification. Signing still needs the private key exported to a keyring file.

![helm package --sign writes a .prov file. helm verify or install --verify checks it.](/diagrams/k8s-from-zero-59-helm-publishing/provenance-verify.svg)

Verification fails when the `.prov` file is missing, the signing key is not in your keyring, the signature is bad, or the digest does not match. A failed `--verify` install stops before the chart is rendered.

Helm does not act as a certificate authority for chart signers. You decide which public keys you trust.

## Helm 4.3.3 publish notes

The [Helm 4.3.3 security release](https://helm.sh/blog/security-release-v4.3.3-v3.22.2/) fixed seven advisories. Three of them matter when you publish or consume charts:

- `--username` and `--password` now go only to the registry host named on the command line, not to every registry a dependency names.
- `helm dependency build --verify` now requires a provenance file. Earlier builds accepted a dependency with no `.prov`.
- Helm 4 content-cache poisoning was fixed only on the v4 line. After upgrade, clear the Helm 4 content cache if you fetched untrusted charts.

Helm 3 receives security fixes only until 10 February 2027. New work in this series uses Helm 4.3.3.

## What a consumer should pin

A consumer who installs from your registry should pin a version or a digest. `helm install web oci://registry.example.com/charts/web` without `--version` depends on how the registry and Helm resolve an untagged reference. The OCI page's examples always pass `--version` or a digest. Copy that habit into runbooks.

`helm upgrade --install` is the usual CD command. It still needs the chart reference and the version. Values files stay outside the chart so one archive can serve lab and production. Part 55 already covered values precedence. Publishing does not change that order: chart defaults, then files, then `--set`.

If you publish both a classic repository and an OCI registry, keep the chart version identical in both places. A consumer who searches Artifact Hub and a consumer who pulls OCI should see the same `0.1.1`. Two different archives with one version is a supply-chain bug.

## Keep a release record

After a publish, write down the chart version, the archive digest, the registry path, and the git commit that produced them. `helm push` prints a digest. Store that digest in the deploy repo. A later incident can then answer which archive ran, without guessing from a moving tag.

## Local lab

1. Start from the `web` chart in part 58, or run `helm create web`.
2. Confirm `version: 0.1.0` in `Chart.yaml`.
3. Run `helm package web` and check that `web-0.1.0.tgz` exists.
4. Change `version` to `0.1.1`, package again, and confirm the new file name.
5. Optional: `helm repo index . --url https://example.com/charts` in a directory that holds the archives, then read `index.yaml`.

Expected results: each package command writes one `.tgz` whose name matches the chart name and version.

## Optional publish lab

This lab needs a registry you control and credentials that never go into git.

Safety: `helm registry login` stores credentials in the Helm registry config. Log out when you finish. Do not pass a password on a shared shell history if you can type it at the prompt.

```bash
helm registry login registry.example.com
helm push web-0.1.1.tgz oci://registry.example.com/charts
helm pull oci://registry.example.com/charts/web --version 0.1.1
helm registry logout registry.example.com
```

If push fails, check that the repository path exists when the registry requires it, and that the URL has no chart name or tag.

## Inspect before you publish

`helm show chart ./web` prints `Chart.yaml`. `helm show values ./web` prints default values. `helm show all ./web` prints chart metadata, values, and README. Run those after `helm package` against the archive as well:

```bash
helm show chart web-0.1.0.tgz
helm template smoke web-0.1.0.tgz
```

If the archive renders differently from the directory, the package step picked up extra files or missed a dependency archive. `.helmignore` works like `.gitignore` and keeps local junk out of the `.tgz`. The scaffold ignore file already drops `.git` and backup files.

`helm pull` downloads a chart without installing it. Use it to inspect a published version before you roll it into a cluster:

```bash
helm pull oci://registry.example.com/charts/web --version 0.1.1
tar -tzf web-0.1.1.tgz | head
```

## CI sketch

A small pipeline for this series chart looks like this:

1. `helm lint`
2. `helm template` with the production values file
3. `helm package`
4. optional `helm package --sign` when a key is available
5. `helm push` to the environment registry
6. deploy by digest or by the new chart version

chart-testing (`ct`) is a common extra gate for chart repositories. It was not installed here. If you add it, pin its version the same way you pin Helm.

Never put registry passwords in the chart, the values file, or git. `helm registry login` prompts for the password. In CI, feed the password on stdin from the secret store. After Helm 4.3.3, `--username` and `--password` stay on the registry host named on that command. A dependency that lives on another host needs its own credentials.

## Troubleshooting publish

`helm push` fails if you pass a chart directory instead of a `.tgz`. Package first.

`helm push` fails if the OCI URL includes the chart name or the tag. The docs are strict: `oci://localhost:5000/helm-charts`, not `oci://localhost:5000/helm-charts/web:0.1.0`.

A local registry that speaks plain HTTP needs `--plain-http` on `helm push` and `helm pull`. Without that flag Helm 4.3.3 tried HTTPS and failed against `localhost:5000`.

`helm pull` fails if you omit `--version` and the registry has no `latest` tag. Helm uses the chart version as the tag. Ask for that version.

`helm repo add` fails if `index.yaml` is missing or served with the wrong content type. The repository guide asks for `text/yaml` or `text/x-yaml`.

`helm verify` fails if the public key is missing from the keyring. Import the signer's public key before you verify. A missing `.prov` file is also a failure, not a skip.

If a consumer still installs an old chart after you published a new one, check the version pin, the repo cache, and whether they pulled by tag or by digest. `helm repo update` refreshes classic repository indexes. OCI pulls ask the registry.

## What to remember

- `helm package` names the archive from `Chart.yaml` `name` and `version`.
- Classic repositories serve `index.yaml`. New publish targets should prefer OCI.
- `helm push` takes a `.tgz` and an `oci://` URL without the chart name.
- Provenance is a `.prov` file. `--verify` fails closed.
- Upgrade to Helm 4.3.3 before you pull untrusted charts or pass registry passwords.
