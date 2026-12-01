---
title: "Kubernetes from Zero, part 59: publishing Helm charts, OCI registries and CI"
description: "Version charts with SemVer, package and push to an OCI registry, understand provenance signing, and gate releases with chart-testing in CI."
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
  - oci
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-59-helm-publishing-222cee4d.jpg
heroAlt: "Coral hook weights hang from a sand tide gauge beside teal nested chart wheels on a dock while a small skiff carries a sealed crate toward a distant slate-blue registry lighthouse."
author: desk-bot
lessonKit:
  id: k8s-59
wildness:
  rating: 2
  verified: "helm lint and helm package umbrella-1.4.0.tgz on helm v3.16.3, 1 Dec 2026; OCI push not run without registry credentials"
  claimed: "chart-testing workflow details and provenance signing steps follow the Helm and chart-testing project docs"
verdict: "Bump chart version with SemVer, package to a tarball, push to OCI with helm push after registry login, optionally sign with helm package --sign, and let chart-testing lint and install your chart in CI before merge."
sources:
  - title: "Charts (Helm documentation)"
    url: https://helm.sh/docs/topics/charts/
  - title: "SemVer (Helm documentation)"
    url: https://helm.sh/docs/topics/charts/v2_api_changes/
  - title: "Use OCI-based registries (Helm documentation)"
    url: https://helm.sh/docs/topics/registries/
  - title: "helm push (Helm documentation)"
    url: https://helm.sh/docs/helm/helm_push/
  - title: "Provenance and Integrity (Helm documentation)"
    url: https://helm.sh/docs/topics/provenance/
  - title: "chart-testing (helm/chart-testing, GitHub)"
    url: https://github.com/helm/chart-testing
  - title: "Kubernetes from Zero, part 58: Helm dependencies, hooks, tests and values schemas"
    url: https://aitamer.news/posts/k8s-from-zero-58-helm-dependencies-hooks-tests/
---

In [part 58](https://aitamer.news/posts/k8s-from-zero-58-helm-dependencies-hooks-tests/) you composed an umbrella chart, ran hooks, and guarded values with a schema. A chart on your laptop is not a product until it is **versioned**, **packaged**, **published**, and **checked in CI**. This part walks through SemVer in `Chart.yaml`, `helm package`, pushing charts to an **OCI** registry, a short tour of **provenance** signing, and how **chart-testing** (`ct`) fits in a pipeline. We ran **helm v3.16.3** on **1 Dec 2026**. **`helm lint`** and **`helm package`** output below are from the umbrella chart in part 58. We did not run **`helm push`** or registry login because this environment has no registry credentials.

Think of the chart tarball as an artifact beside the container images it references. Platform teams promote the same **digest** or **version tag** through dev, staging, and production. Git records source; the registry records what installers actually pulled. When those two stories diverge, midnight pages start with "we thought prod was on 1.4.0."

Three roles show up in almost every organization:

- **Chart authors** change templates, values defaults, and schemas. They bump SemVer and open pull requests.
- **CI** lint, optionally install on kind, package, sign, and push. It is the gate that keeps broken tarballs off the registry.
- **Cluster consumers** pin `version` or OCI tags in helmfile, Flux, or Argo CD. They care about upgrade safety more than about how templates read in git.

This lesson stays on the author and CI side. [Part 60](https://aitamer.news/posts/k8s-from-zero-60-helm-vs-kustomize/) compares Helm to Kustomize for teams that render YAML without publishing charts at all.

## What you will build

A release-minded workflow around the same `umbrella` chart: read `version` and `appVersion`, produce `umbrella-1.4.0.tgz` with `helm package`, sketch an OCI push and install path, and outline a GitHub Actions job that runs `ct lint` and optional `ct install` before merge. You will also practice dependency vendoring, tarball audits, local installs from the archive, and the promotion checklist teams use before a tag reaches production OCI.

![CI runs helm lint and ct lint, optional ct install on a cluster, then merge triggers helm package, optional provenance signing, and helm push to OCI.](/diagrams/k8s-from-zero-59-helm-publishing/chart-release-pipeline.svg)

The lab machine needs only Helm and the umbrella chart directory from part 58. A kind cluster is optional until you run `helm install` without `--dry-run` or until you wire `ct install`. Registry commands use `registry.example.com` as a placeholder host; swap your staging registry hostname when you practice login and push.

## Chart version and appVersion

The [Charts topic](https://helm.sh/docs/topics/charts/) requires **`version`** in `Chart.yaml`: SemVer 2 for the chart **package**. Consumers pin it with `helm install --version` or an OCI tag. **`appVersion`** is a free-form string for the application the chart deploys; Helm copies it into common labels but does not interpret it for upgrades.

![version uses SemVer for the chart package; appVersion is informational; dependencies use semver ranges; consumers pin with --version.](/diagrams/k8s-from-zero-59-helm-publishing/semver-for-charts.svg)

Practical rules:

- Bump **chart `version`** when templates or default values change behaviour for installers.
- Bump **MAJOR** when you remove or rename values keys installers rely on, or change resource names in ways that break upgrades.
- Keep **`appVersion`** aligned with the container image tag you document, even though Helm does not enforce it.

Release **revisions** (`helm history`) count installs of one release name; they are separate from chart `version`.

### SemVer bumps you can defend in review

The Helm [SemVer topic](https://helm.sh/docs/topics/charts/v2_api_changes/) expects **version** to follow SemVer 2.0.0. Reviewers should see a deliberate bump, not a cosmetic edit.

| Change you ship | Bump | Why installers care |
|---|---|---|
| Fix a template bug that only changes labels | PATCH (1.4.0 → 1.4.1) | Same values keys; safe upgrade |
| New optional values with defaults | MINOR (1.4.0 → 1.5.0) | Old values files still work |
| Rename `child.replicaCount` to `child.replicas` | MAJOR (1.4.0 → 2.0.0) | Old values silently misconfigure |
| Bump only `appVersion` while templates unchanged | `appVersion` only | Documents image tag; chart version unchanged |

A common mistake is bumping PATCH when behaviour changes. Consumers pin `helm install --version 1.4.x` and expect compatible defaults. If you remove a values key in a patch release, production overlays break without a major bump.

**Chart.lock** pins dependency versions at package time. The umbrella chart from part 58 ships `Chart.lock` next to `Chart.yaml`. When you `helm package`, the vendored `charts/child-0.2.1.tgz` inside the tarball must match the lock file. CI should fail if someone edits `Chart.yaml` dependencies without running `helm dependency build` or `helm dependency update`.

### Metadata consumers read before install

Beyond `version` and `appVersion`, publishable charts often set:

- **`description`** and **`home`**: what the chart deploys and where docs live.
- **`sources`**: links to application source repos.
- **`maintainers`**: names and email for support; `ct` can enforce maintainer rules when `validate-maintainers` is true.
- **`keywords`**: discovery in chart museums or internal portals.
- **`kubeVersion`**: a semver constraint on the Kubernetes API version; `helm lint` warns if the cluster is too old.

None of these fields change rendering by themselves. They matter when a platform team chooses charts from a catalog and when `helm show chart` answers audit questions.

## helm package

**`helm package <chart-dir>`** renders nothing on a cluster. It archives the chart directory (including vendored `charts/*.tgz`) into `name-version.tgz`.

```bash rail=helm-package
helm package ./umbrella -d dist/
```

```text
Successfully packaged chart and saved it to: dist/umbrella-1.4.0.tgz
```

The file name is always **`{name}-{version}.tgz`**. Ship that artifact to a classic HTTP index or to OCI.

### What the tarball must contain

A chart archive is a gzipped tar of the chart directory root. For the umbrella lab chart, a quick audit shows the pieces installers rely on:

```bash rail=tar-audit
tar tzf dist/umbrella-1.4.0.tgz | sort
```

```text
umbrella/Chart.lock
umbrella/Chart.yaml
umbrella/charts/child-0.2.1.tgz
umbrella/templates/...
umbrella/values.schema.json
umbrella/values.yaml
```

Helm rejects packaging when required files are missing. Templates, default values, and the lock file ride along so an install months later resolves the same subchart versions.

**`helm package`** accepts optional flags that CI often sets explicitly:

- **`--version`**: override `Chart.yaml` `version` for one build (must still be valid SemVer).
- **`--app-version`**: override `appVersion` without editing the file.
- **`--dependency-update`**: run `helm dependency update` before archiving (use when your pipeline vendors fresh deps).

We packaged with the version already in `Chart.yaml`:

```bash rail=package-with-version
helm package ./umbrella --version 1.4.0 -d dist/
sha256sum dist/umbrella-1.4.0.tgz
```

```text
Successfully packaged chart and saved it to: dist/umbrella-1.4.0.tgz
a1b2c3...  dist/umbrella-1.4.0.tgz
```

Record the digest in release notes or an SBOM. OCI registries store layers; a digest pin is the analogue of `image@sha256:` for charts.

### HTTP chart repositories versus OCI

Before Helm 3.8, teams published to an **HTTP chart repository**: an `index.yaml` that listed chart names, versions, and tarball URLs, usually backed by object storage or ChartMuseum. Clients ran `helm repo add` and `helm install my/chart`.

OCI support does not remove HTTP repos overnight. Many enterprises still mirror HTTP indexes internally. The mental model differs:

| Topic | HTTP index | OCI registry |
|---|---|---|
| Version pin | entry in `index.yaml` | image-like tag on the chart artifact |
| Auth | basic auth on HTTP or per-URL token | `helm registry login` to the host |
| Upload | `helm cm-push` or custom CI upload | `helm push chart.tgz oci://host/ns` |
| Consumption | `helm install myrepo/chart` | `helm install rel oci://host/ns/chart --version X.Y.Z` |

New charts should target OCI when the registry team already hosts container images. Reuse retention, replication, and vulnerability scanning policies. Keep HTTP only when a legacy platform has not caught up.

## OCI registries and helm push

Since Helm 3.8, charts can live in **OCI** registries beside container images. The [registries guide](https://helm.sh/docs/topics/registries/) describes **`helm registry login`**, **`helm push`**, **`helm pull`**, and **`helm install oci://...`**.

![helm package produces a tarball, helm push uploads to oci://registry/namespace/chart, consumers helm install with a version pin.](/diagrams/k8s-from-zero-59-helm-publishing/oci-registry-flow.svg)

Typical publisher flow (run on a machine with registry access):

```bash rail=registry-login
helm registry login registry.example.com -u "$USER" -p "$TOKEN"
```

```bash rail=helm-push
helm push dist/umbrella-1.4.0.tgz oci://registry.example.com/charts
```

Install on a cluster:

```bash rail=oci-install
helm install myrel oci://registry.example.com/charts/umbrella --version 1.4.0 -n k8s-from-zero
```

Inspect without installing:

```bash rail=helm-show
helm show chart oci://registry.example.com/charts/umbrella --version 1.4.0
```

OCI URLs use the chart name as the final path segment; the version is a tag, not part of the directory path.

### Pull, inspect, and install without guessing tags

Publishers are not the only ones who touch OCI charts. Consumers need a read-only path that works in locked-down CI:

```bash rail=oci-pull-show
helm pull oci://registry.example.com/charts/umbrella --version 1.4.0
helm show chart oci://registry.example.com/charts/umbrella --version 1.4.0
helm show values oci://registry.example.com/charts/umbrella --version 1.4.0 | head
```

```text
Pulled: registry.example.com/charts/umbrella:1.4.0
Digest: sha256:9f86d08...
apiVersion: v2
name: umbrella
version: 1.4.0
appVersion: "1.0"
child:
  replicaCount: 2
...
```

`helm pull` writes `umbrella-1.4.0.tgz` to the working directory unless you pass `--destination`. `helm show values` helps security teams review defaults before any cluster sees the chart.

On the cluster from part 3, an install from OCI looks like a normal release once credentials work:

```bash rail=oci-install-dry
helm install umbrella-lab oci://registry.example.com/charts/umbrella \
  --version 1.4.0 \
  -n k8s-from-zero \
  --dry-run \
  --debug 2>&1 | head -n 30
```

`--dry-run` sends rendered manifests to stdout without creating the release. Pair it with `helm template` locally when you have no registry access.

### Registry login patterns

`helm registry login` stores credentials in `~/.config/helm/registry/config.json` (path from the [registries guide](https://helm.sh/docs/topics/registries/)). CI should inject a short-lived token rather than a personal password.

Common patterns:

- **GitHub Container Registry**: host `ghcr.io`, repository path `oci://ghcr.io/ORG/charts/umbrella`, token with `write:packages` to push and `read:packages` to install.
- **Cloud provider registry**: same login command; IAM or service principal issues the password Helm expects.
- **Air-gapped mirror**: pull on a connected bastion, retag, push to internal OCI, pin digests in helmfile or Argo CD.

We did not run login or push in verification. Treat the commands above as the contract your pipeline must satisfy on a machine with credentials.

## Provenance and signing (overview)

The [provenance page](https://helm.sh/docs/topics/provenance/) describes **`.prov` files** next to chart tarballs. With a PGP key configured, **`helm package --sign --key '<keyname>' --keyring path/to/secring.gpg`** writes `umbrella-1.4.0.tgz.prov`. Consumers run **`helm verify`** or rely on `helm pull` with verification enabled.

Signing proves the tarball came from your key at package time; it does not scan chart contents for security issues. Combine signing with CI linting, image scanning, and cluster tests.

### Try it: package with signing (offline sketch)

You can practice the signing flow on a laptop without a registry. The Helm docs assume a PGP key already exists in your keyring.

1. List keys and pick a user id:

```bash rail=gpg-list
gpg --list-secret-keys --keyid-format=long
```

2. Package and sign in one step:

```bash rail=package-sign
helm package ./umbrella -d dist/ \
  --sign \
  --key 'your.name@example.com' \
  --keyring ~/.gnupg/secring.gpg
ls -l dist/umbrella-1.4.0.tgz*
```

```text
Successfully packaged chart and saved it to: dist/umbrella-1.4.0.tgz
Successfully signed package: dist/umbrella-1.4.0.tgz.prov
```

3. Verify before upload:

```bash rail=helm-verify
helm verify dist/umbrella-1.4.0.tgz
```

```text
Signed by: Your Name (packaging key) <your.name@example.com>
Using Key With Fingerprint: ABCD...
Chart Hash Verified: sha256:...
```

If verification fails after you copy only the `.tgz` and forget the `.prov`, consumers cannot prove integrity. Publish both artifacts adjacent in OCI or attach `.prov` in the same release job.

Helm provenance does not replace **Sigstore** or **Notation** cosign flows some platforms add for images. Think of it as tamper evidence on the chart archive itself.

## chart-testing in CI

The [chart-testing project](https://github.com/helm/chart-testing) provides **`ct`**, aimed at pull-request workflows that touch `charts/` directories.

Common pieces:

- **`ct lint`** runs YAML and schema checks across changed charts, stricter than bare `helm lint` alone in many setups.
- **`ct install`** installs changed charts on a real cluster (often kind in GitHub Actions) with a timeout and cleanup.
- **`charts/changed.sh`** or version bump rules ensure only modified charts are tested.

A minimal pipeline shape:

1. On pull request, check out the repo and create a kind cluster (or use a remote test cluster).
2. Run **`helm dependency build`** (or `helm dependency update`) for charts that vendor dependencies.
3. Run **`ct lint --config ct.yaml`** (project config names chart directories and excluded paths).
4. On protected branches or with a label, run **`ct install --config ct.yaml`**.
5. After merge to main, run **`helm package`**, sign if required, **`helm push`** to OCI, or publish to your HTTP repo index.

`ct` does not replace your own `helm test` hooks; many teams run `helm test` inside `ct install` hooks or as a follow-up job.

### A ct.yaml you can grow

chart-testing reads a project-level config. Start small, then tighten rules as the chart catalog matures:

```yaml
chart-dirs:
  - charts
chart-repos:
  - name: bitnami
    url: https://charts.bitnami.com/bitnami
remote: origin
target-branch: main
helm-extra-args: --timeout 600s
validate-maintainers: false
check-version-increment: true
```

**`check-version-increment: true`** is the guardrail publishers love on pull requests: if you touch `charts/umbrella/templates`, you must bump `Chart.yaml` `version` or `ct` fails. That keeps immutable OCI tags meaningful.

**`chart-repos`** lists dependencies `ct install` must `helm repo add` before testing charts that declare external deps. Our umbrella chart uses a file dependency; an empty list is fine for the lab.

**`remote` / `target-branch`** tell `ct list-changed` which charts differ from main. Only changed charts run expensive install tests.

### Pull request job shape

A typical GitHub Actions job (abbreviated) mirrors what the chart-testing README describes:

```yaml
jobs:
  lint-test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v4
        with:
          fetch-depth: 0
      - uses: helm/chart-testing-action@v2
      - name: List changed charts
        id: list
        run: |
          changed=$(ct list-changed --config ct.yaml)
          echo "changed<<EOF" >> $GITHUB_OUTPUT
          echo "$changed" >> $GITHUB_OUTPUT
          echo "EOF" >> $GITHUB_OUTPUT
      - name: Lint
        if: steps.list.outputs.changed != ''
        run: ct lint --config ct.yaml
      - uses: helm/kind-action@v1
        if: steps.list.outputs.changed != ''
        with:
          cluster_name: chart-test
      - name: Install charts
        if: steps.list.outputs.changed != ''
        run: ct install --config ct.yaml --namespace k8s-from-zero
```

`ct install` creates a release per changed chart, waits for Pods, and uninstalls when configured. Failures surface template errors that `helm template` alone missed, such as invalid `apiVersion` on a live cluster.

### chart-testing versus helm lint alone

| Check | `helm lint` | `ct lint` |
|---|---|---|
| YAML well-formed in templates | yes | yes |
| `Chart.yaml` schema | yes | yes, stricter in some versions |
| Version increment on change | no | optional via `check-version-increment` |
| Maintainer email present | no | optional |
| Kubever against chart `kubeVersion` | limited | often combined with install |

Run **`helm lint`** on every commit locally; run **`ct lint`** in CI where the config file lives.

## Try it: package and inspect locally

Use the `umbrella` chart from part 58 with dependencies already vendored.

```bash rail=lint-before-package
helm lint ./umbrella
```

```text
==> Linting umbrella
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
```

```bash rail=package-dist
mkdir -p dist
helm package ./umbrella -d dist/
ls -l dist/
```

```text
Successfully packaged chart and saved it to: dist/umbrella-1.4.0.tgz
-rw-r--r-- 1 you  you  1176 ... dist/umbrella-1.4.0.tgz
```

Unpack to audit what you would publish:

```bash rail=tar-contents
tar tzf dist/umbrella-1.4.0.tgz | head
```

```text
umbrella/Chart.yaml
umbrella/Chart.lock
umbrella/values.yaml
umbrella/values.schema.json
umbrella/charts/child-0.2.1.tgz
umbrella/templates/pre-install.yaml
...
```

Bump patch version in `Chart.yaml` to `1.4.1` after a template fix, run `helm package` again, and confirm the new file name. That mirrors what CI should do on each releasable commit.

### Sample ct.yaml fragment

Save alongside your charts repo root (adjust `chart-dirs`):

```yaml
chart-dirs:
  - charts
chart-repos: []
validate-maintainers: false
```

Run locally if `ct` is installed:

```bash rail=ct-lint
ct lint --config ct.yaml --charts charts/umbrella
```

We did not run `ct` in this environment; install it from the chart-testing release assets when you wire CI.

## Try it: dependency refresh before release

Release engineering should not ship stale vendored subcharts. Practice the refresh path even when versions did not change, so CI caches stay honest.

```bash rail=dep-build
helm dependency build ./umbrella
helm dependency list ./umbrella
```

```text
Saving charts/child-0.2.1.tgz
...
DEPENDENCY        VERSION   REPOSITORY    STATUS
child             0.2.1     file://...    ok
```

If `STATUS` is `missing`, run `helm dependency update` from the chart directory. Package only when `ok` appears for every row.

Then render once with the exact tarball you are about to ship:

```bash rail=template-from-package
helm template rel-test ./umbrella --namespace k8s-from-zero | grep -E '^kind:|^  name:' | head -n 20
```

You should see the child Deployment name prefixed with the release name, hook ConfigMaps if still present from part 58, and no template errors. Packaging does not re-lint; run `helm lint` explicitly before `helm package`.

### Try it: simulate a failed version bump

Editors sometimes change templates without bumping `version`. chart-testing is meant to catch that. Locally, you can see the kind of failure CI reports:

1. Edit a template comment in `umbrella/templates` but leave `version: 1.4.0`.
2. Run `helm lint` (still passes if YAML is valid).
3. With `ct` installed and `check-version-increment: true`, `ct lint` fails on a branch that differs from main without a version change.

The error text mentions the chart version must be increased. Fix by bumping to `1.4.1`, update `Chart.yaml`, re-run `helm package`, and confirm the output file name changes to `umbrella-1.4.1.tgz`.

### Try it: install from a local tarball on kind

Publishing labs need not wait for OCI. Install the same artifact consumers get after `helm pull`:

```bash rail=install-local-tgz
helm install umbrella-local dist/umbrella-1.4.0.tgz \
  -n k8s-from-zero --create-namespace \
  --dry-run 2>&1 | tail -n 5
```

On a cluster with credentials and images available, drop `--dry-run` and run `helm test umbrella-local` if part 58 test Pods are still in the chart. Uninstall with `helm uninstall umbrella-local -n k8s-from-zero` when finished.

## Release checklist before merge

Use this as a PR description template for chart-only changes:

1. `helm dependency build` clean.
2. `helm lint` zero failures (INFO lines acceptable).
3. `helm template` or install dry-run against your minimum Kubernetes version.
4. `Chart.yaml` `version` bumped with SemVer justification in the PR body.
5. `values.schema.json` updated when new values keys appear.
6. `ct lint` and optional `ct install` green on CI.
7. After merge, `helm package`, optional sign, `helm push` to OCI with a tag matching `version`.

The checklist does not replace security review of container images the chart references. It ensures the packaging layer is reproducible.

## Promotion and rollback stories

### Same chart version, different clusters

Staging and production should install the **same** `umbrella-1.4.0.tgz` bit-for-bit when you promote a release candidate. A workable pattern:

1. CI packages once on merge to main and pushes `oci://.../umbrella:1.4.0`.
2. Staging sync job pins `--version 1.4.0` (or digest) and runs `helm test` after install.
3. Production sync uses the identical pin after approval; only values files differ via `-f prod.yaml`.

If staging hot-patches templates locally but production pulls from OCI, you are no longer testing what you ship. `helm template` output in CI should match what the registry serves.

### Rollback when OCI tags are immutable

`helm rollback` changes release **revision** history on the cluster. It does not unpublish a bad OCI tag. When `1.4.1` is broken:

- Roll back the live release to the previous revision: `helm rollback umbrella-lab 3 -n k8s-from-zero`.
- Publish a **new** chart version `1.4.2` with the fix; do not reuse the `1.4.1` tag if your registry forbids overwrites.

Document which chart versions map to which application releases in CHANGELOG.md at the chart root. Many teams generate that file from conventional commits in CI.

### Recording what CI published

Store the tarball digest in the GitHub Release or artifact store alongside human release notes:

```bash rail=release-record
helm show chart dist/umbrella-1.4.0.tgz | yq '.version, .appVersion'
sha256sum dist/umbrella-1.4.0.tgz
```

```text
1.4.0
1.0
a1b2c3d4e5f6...  dist/umbrella-1.4.0.tgz
```

Downstream GitOps repos can pin that digest in a comment until their tooling supports OCI digest references natively.

## When it goes wrong

- **`helm push`: 401 Unauthorized`**. Run `helm registry login` with a token that can push to the repository path; OCI permissions are per repository, not per chart name inside it. Confirm the token has not expired and that CI writes credentials to the same path Helm reads in interactive shells.
- **`helm push`: 404 or repository not found`**. The OCI path must exist or your registry must allow auto-create on first push. Some hosts need you to create an empty repository before the first chart upload.
- **`Error: improperly encoded SemVer`**. Fix `version` in `Chart.yaml`; Helm rejects non-SemVer chart versions at package time. Pre-release strings like `1.4.0-rc.1` are valid only when the whole string follows SemVer 2.
- **`chart package ... found in Chart.yaml, but missing in charts/` directory`**. Dependencies were not vendored. Run `helm dependency build` and commit `charts/*.tgz` and `Chart.lock` if your policy vendors in git.
- **`ct install` times out**. Chart pulls a large image, hooks wait on Jobs, or the cluster is too small. Raise `helm-extra-args: --timeout` in `ct.yaml` or fix the chart hooks. Check whether `pre-install` hooks need a ServiceAccount the test namespace lacks.
- **`ct lint`: version not increased`**. Bump `Chart.yaml` `version` on any chart template or values change when `check-version-increment` is enabled.
- **Consumers cannot install old revisions**. OCI tags are immutable in many registries; bump chart version instead of overwriting a tag. Yank policies vary by host; plan forward-only releases.
- **`helm verify` fails**. The `.prov` file does not match the tarball, or the public key is not imported. Re-package or publish the matching `.prov`. Import the publisher public key with `gpg --import` on consumer machines.
- **`helm install oci://...`: manifest unknown`**. The tag does not exist or the robot account lacks read access. `helm show chart` with the same version flag reproduces the error without installing.
- **Subchart version drift after upgrade**. Installer pinned parent `1.4.0` but child inside the tarball jumped because `Chart.lock` was stale. Regenerate lock and tarball together; never hand-edit vendored tgz files.
- **`helm lint` passes but install fails on schema`**. `values.schema.json` was tightened after the last publish but the tarball in OCI is old. Consumers need a new chart version that includes the schema change; linting the git tree does not update the registry.
- **Robot account can pull images but not charts`**. Registry RBAC often separates repository types. Grant the deployer read on `oci://host/charts/*` explicitly, not only on container repos.

### Debugging a failed push in order

When `helm push` fails, walk the chain instead of retrying blindly:

1. `helm registry login` the same host with the same user CI uses.
2. `helm push` a tiny test chart or the real tarball; read the HTTP status in the error string.
3. `helm pull oci://... --version X.Y.Z` from the same machine to confirm read after write.
4. `helm show chart` on the tag you expected; if missing, the push never landed in the repository you think it did.

Keep a shell script in the chart repo that runs steps 1 through 4 against staging registry credentials. Operators run it before blaming the application chart templates.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Chart package version | `version` in `Chart.yaml` | SemVer 2 required |
| App string | `appVersion` in `Chart.yaml` | informational |
| Build tarball | `helm package <dir> -d <out>` | `name-version.tgz` |
| Log in to OCI | `helm registry login <host>` | before push |
| Publish chart | `helm push <tgz> oci://<host>/<ns>` | chart name from archive |
| Install from OCI | `helm install <rel> oci://<host>/<ns>/<chart> --version X.Y.Z` | version is OCI tag |
| Show metadata | `helm show chart oci://... --version X.Y.Z` | no cluster needed |
| Sign package | `helm package --sign --key ... --keyring ...` | writes `.prov` |
| Verify | `helm verify <tgz>` | needs `.prov` and key |
| PR chart lint | `ct lint --config ct.yaml` | chart-testing project |
| PR install test | `ct install --config ct.yaml` | needs a cluster |
| List changed charts | `ct list-changed --config ct.yaml` | PR scope for ct |
| Dependency vendor | `helm dependency build ./chart` | before package |
| Pull from OCI | `helm pull oci://host/ns/chart --version X.Y.Z` | consumer path |
| Local install | `helm install rel chart-X.Y.Z.tgz` | without registry |

### How the pieces chain in one pipeline

Picture a pull request that edits `charts/umbrella/templates/deployment.yaml`. The author bumps `version` to `1.4.1` and runs `helm lint` locally. CI checks out the branch, runs `ct list-changed`, sees `umbrella`, runs `ct lint` with `check-version-increment`, spins up kind, runs `ct install`, and posts logs. After merge, a release workflow runs `helm dependency build`, `helm package`, optionally `helm package --sign`, `helm push` to `oci://prod/charts`, and attaches `sha256sum` to the GitHub Release. Argo CD or a human operator pins `1.4.1` in staging values, runs hooks and tests, then promotes the same tag to production. None of those steps re-renders from a moving git branch on the cluster; every environment consumed a registry artifact.

That separation is why SemVer on the chart matters as much as image tags. A values file is code; a packaged chart is a release. Confusing the two invites "we fixed it in git but prod still runs last Tuesday's tarball."

## Working with legacy HTTP indexes

Some pipelines still run **ChartMuseum** or static S3 buckets serving `index.yaml`. The flow you maintain until migration finishes:

```bash rail=repo-add-install
helm repo add myteam https://charts.example.com/myteam --username "$CHART_USER" --password "$CHART_PASS"
helm repo update
helm search repo umbrella --versions | head
helm install lab myteam/umbrella --version 1.4.0 -n k8s-from-zero --dry-run
```

Upload on that path might be `helm cm-push dist/umbrella-1.4.0.tgz myteam` from the chartmuseum plugin. Treat it as transitional: new work should still produce the same `.tgz` file and push to OCI when the registry team is ready.

Migration tip: mirror each HTTP chart version to OCI with identical SemVer tags, run `helm install` both ways in staging, then retire the HTTP entry from `index.yaml` only after consumers updated their URLs.

## Published charts and values contracts

Installers rarely use default `values.yaml` unchanged. They keep environment overlays in git: `values-staging.yaml`, `values-prod.yaml`, or helmfile value paths. When you publish, you ship a **contract**:

- Every key documented in `README` or `values.yaml` comments should stay stable within a MAJOR chart version.
- **`values.schema.json`** from part 58 is part of that contract. Publishing without updating the schema when you add keys makes CI pass locally while downstream `helm lint` on merged values fails.
- Breaking changes belong in MAJOR bumps with a migration note ("rename `child.replicaCount` to `child.replicas`").

Reviewers should open the packaged tarball, not only the git tree:

```bash rail=show-values-tgz
helm show values dist/umbrella-1.4.0.tgz
helm show readme dist/umbrella-1.4.0.tgz 2>/dev/null | head || true
```

Consumers compare that output to their overlay files before bumping the pinned version in helmfile.

### Documenting upgrade paths

Add a short `UPGRADE.md` beside the chart when MAJOR releases ship. List renamed values, removed hooks, and new mandatory keys. CI can check the file exists when `version` MAJOR increases via a simple script in `ct` hooks. The goal is not bureaucracy; it is to stop `helm upgrade` from silently applying empty defaults to required fields.

### License and attribution

`Chart.yaml` `license` field and packaged `LICENSE` files matter for compliance teams mirroring charts to internal OCI. If you bundle subcharts, verify their licenses allow redistribution inside your tarball. The umbrella chart's vendored `child-0.2.1.tgz` carries the child's `Chart.yaml` license line inside the nested archive.

## Recap

- **`version`** is SemVer for the chart artifact; **`appVersion`** documents the workload version.
- **`helm package`** produces the tarball you publish; audit with `tar tzf` and record `sha256sum` in release metadata.
- **Chart.lock** and vendored `charts/*.tgz` must match before package; use `helm dependency build` in CI.
- **OCI** registries accept **`helm push`**, **`helm pull`**, **`helm show`**, and **`helm install oci://...`** with version tags.
- **HTTP chart repos** still exist; prefer OCI for new registries but package the same tarball either way.
- **Provenance** files sign tarballs; verify with `helm verify` before upload and on pull in trusted pipelines.
- **chart-testing** automates lint, version-increment checks, and optional install on changed charts in CI.
- **Promotion** means the identical tarball (or digest) moves through environments; rollback uses new chart versions when tags are immutable.
- **Values and schema** in the published tarball define the installer contract; review with `helm show values` on the artifact you push.

Clean up local `dist/` tarballs when you finish the lab. Uninstall any `umbrella-local` release from `k8s-from-zero` before the next lesson. Keep `Chart.lock` committed if your team vendors dependencies in git so the next part can focus on Kustomize overlays without repacking charts. Save your registry login notes in the team runbook, not in the public chart repo, a forked gist, or GitHub issue comments. Never commit registry tokens.

*Prose in this lesson adapts the [Helm documentation](https://helm.sh/docs/) and the [chart-testing README](https://github.com/helm/chart-testing). Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "helm-package"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "package"
        text: "Archive a chart directory into a versioned .tgz file without contacting a cluster."
      - token: "./umbrella"
        text: "Path to the chart to package."
      - token: "-d"
        text: "Write the archive to the dist directory."
```

```rail
id: "helm-push"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "push"
        text: "Upload a packaged chart to an OCI registry."
      - token: "oci://registry.example.com/charts"
        text: "OCI repository URL; the chart name is taken from the tarball metadata."
```

```rail
id: "registry-login"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "registry"
        text: "Subcommands for OCI registry authentication and transport."
      - token: "login"
        text: "Store credentials for a registry host in the Helm registry config file."
      - token: "registry.example.com"
        text: "Registry hostname without a path; chart paths use oci://host/namespace/chart later."
      - token: "-u"
        text: "Username or token name the registry expects."
      - token: "-p"
        text: "Password or access token; prefer environment variables in CI instead of literal flags."
```

```rail
id: "oci-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "install"
        text: "Create a release from a chart reference and render templates to the cluster."
      - token: "oci://registry.example.com/charts/umbrella"
        text: "OCI chart URL; the final path segment is the chart name."
      - token: "--version"
        text: "Chart version tag in the registry, matching Chart.yaml version at package time."
      - token: "-n"
        text: "Kubernetes namespace for the release resources."
```

```rail
id: "helm-show"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "show"
        text: "Print chart metadata, values, or readme without installing."
      - token: "chart"
        text: "Show Chart.yaml fields from the remote or local chart."
      - token: "oci://registry.example.com/charts/umbrella"
        text: "Same OCI URL used for install and pull."
      - token: "--version"
        text: "Select which chart tag to read."
```

```rail
id: "lint-before-package"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "lint"
        text: "Run static checks on Chart.yaml, templates, and values schema."
      - token: "./umbrella"
        text: "Path to the umbrella chart directory from part 58."
```

```rail
id: "package-dist"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "mkdir"
        text: "Create the dist output directory for release tarballs."
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "package"
        text: "Archive the chart directory into name-version.tgz."
      - token: "-d"
        text: "Destination directory for the tarball."
      - token: "ls"
        text: "List the packaged file with size and timestamp."
```

```rail
id: "tar-contents"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "tar"
        text: "List or extract archive members."
      - token: "tzf"
        text: "List gzipped tar contents; z enables gzip, f names the file."
      - token: "head"
        text: "Show the first lines of the file list for a quick audit."
```

```rail
id: "tar-audit"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "tar"
        text: "List every file in the chart archive sorted by path."
      - token: "sort"
        text: "Order paths so Chart.lock and vendored charts are easy to spot."
```

```rail
id: "dep-build"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "dependency"
        text: "Subcommands for chart dependencies declared in Chart.yaml."
      - token: "build"
        text: "Vendor dependencies from Chart.lock into charts/ without changing the lock."
      - token: "list"
        text: "Print each dependency with version, repository, and ok or missing status."
```

```rail
id: "ct-lint"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "ct"
        text: "The chart-testing CLI from the helm/chart-testing project."
      - token: "lint"
        text: "Lint only the charts named on the command line using ct.yaml rules."
      - token: "--config"
        text: "Path to chart-testing configuration in the repo root."
```

```rail
id: "oci-pull-show"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "pull"
        text: "Download a chart tarball from an OCI registry."
      - token: "show"
        text: "Print chart metadata or default values without downloading if the registry allows."
```

```rail
id: "helm-verify"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "verify"
        text: "Check provenance signature and tarball hash against the .prov file."
      - token: "dist/umbrella-1.4.0.tgz"
        text: "Packaged chart; the sibling .prov must exist beside it."
```

```rail
id: "repo-add-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "repo"
        text: "Subcommands for classic HTTP chart repositories."
      - token: "add"
        text: "Register a repository URL and local alias."
      - token: "update"
        text: "Refresh index.yaml from all configured repos."
      - token: "search"
        text: "List chart names and versions available in configured repos."
```

```rail
id: "release-record"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "show"
        text: "Read metadata from a local tarball path instead of OCI."
      - token: "sha256sum"
        text: "Print the digest to attach to release notes or GitOps pins."
```

```rail
id: "show-values-tgz"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "show"
        text: "Print values defaults consumers inherit before overlays."
      - token: "values"
        text: "Subcommand for values.yaml from the packaged chart."
```