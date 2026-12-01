---
title: "Kubernetes from Zero, part 60: Helm, Kustomize and helmfile"
description: "Layer Kustomize bases and overlays with patches, compare Helm packaging to plain YAML workflows, and use helmfile to drive many releases from git."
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
  - helmfile
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-60-helm-vs-kustomize-f7e802f7.jpg
heroAlt: "Bronze and teal paper ship wheels face each other above stacked sand folders and layered coral overlays on a navy desk split by a forked path."
author: desk-bot
lessonKit:
  id: k8s-60
wildness:
  rating: 2
  verified: "Kustomize v5.5 build and kubectl v1.31.4 apply -k ran on kind v0.26.0 (node v1.31.4) on 28 Nov 2026"
  claimed: "helmfile behavior and Helm versus Kustomize tradeoffs follow the upstream docs; helmfile was not installed in the lab cluster"
verdict: "Kustomize keeps one shared base and renders per-environment overlays in git. Helm packages versioned charts with values. Pick Helm for publishable apps with hooks, Kustomize for fork-free YAML overlays, and helmfile when many Helm releases share one repo."
sources:
  - title: "Introduction to Kustomize (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/
  - title: "kubectl usage -k for kustomize (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_kustomize/
  - title: "Kustomize patches (Kustomize documentation)"
    url: https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/patches/
  - title: "Helm (helm.sh documentation)"
    url: https://helm.sh/docs/
  - title: "helmfile (helmfile documentation)"
    url: https://helmfile.readthedocs.io/
  - title: "Kubernetes from Zero, part 59: publishing Helm charts, OCI registries and CI"
    url: https://aitamer.news/posts/k8s-from-zero-59-helm-publishing/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

In [part 59](https://aitamer.news/posts/k8s-from-zero-59-helm-publishing/) you published a chart to an OCI registry with CI checks. This part compares that Helm workflow with **Kustomize**, the overlay tool built into `kubectl`, and shows where **helmfile** fits when one repository drives many releases. You will build a small base with dev and prod overlays, apply patches without copying YAML, render manifests to inspect diffs, and read a helmfile layout that could pin chart versions for several apps. You need the kind cluster from part 3 and the `k8s-from-zero` namespace. We tested the Kustomize and kubectl steps on kind v0.26.0 (node image v1.31.4) with Kustomize v5.5 and kubectl v1.31.4.

Two configuration philosophies collide in most platform teams. **Helm** treats Kubernetes objects as the output of a parameterized template; change the app by changing values and chart version. **Kustomize** treats the YAML itself as the source of truth; change the environment by layering edits on a shared base. Arguing which is "better" misses the point. The question is which tradeoffs your repositories already made and whether a second tool adds clarity or drift.

Helm shines when you ship software to strangers: chart semver, optional hooks, schema-validated values, and OCI tags from part 59. Kustomize shines when your own git repo already contains Deployments and Services and you only need staging to run two replicas while prod runs four. helmfile is the conductor when the music is ten Helm charts with pinned versions playing together.

This lesson is deliberately hands-on on the Kustomize side because those commands run entirely on your kind cluster without a registry. Helm and helmfile sections stay readable so you can map them to charts you already publish.

## What you will build

A directory tree under `manifests/web/`: a `base/` with a Deployment and Service, `overlays/dev/` and `overlays/prod/` that change replicas and image tags. A strategic merge patch and a JSON patch file that tweak the same Deployment. A `helmfile.yaml` sketch that lists two Helm releases with separate values files. Nothing in this lab replaces the cluster DNS or CNI from earlier parts; you only change how configuration reaches the API server. Budget about forty minutes if you type every manifest by hand and run both overlays plus the endpoint checks.

![A shared base holds deployment.yaml and service.yaml. Overlays for dev and prod list the base, set namespace, add labels, and patch replicas or image tags. kustomize build renders plain manifests per overlay.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/base-and-overlays.svg)

## Kustomize: base, overlay, kustomization.yaml

Kustomize does not use templates. You keep ordinary Kubernetes YAML in a **base**, and each **overlay** is another folder with a `kustomization.yaml` that lists resources to include and transformations to apply. The [Introduction to Kustomize](https://kubernetes.io/docs/tasks/manage-kubernetes-objects/kustomization/) describes the layout: `resources` point at local files or other kustomization roots; `namespace`, `namePrefix`, `commonLabels`, `images`, `configMapGenerator`, and `patches` change the output without editing the base by hand.

Each overlay is independent. `kustomize build overlays/dev` and `kustomize build overlays/prod` should both succeed from the repo root, and the only differences should be the ones you declared.

### Directory layout convention

Teams usually pick one of two repo shapes:

```
manifests/
  app/
    base/
    overlays/
      dev/
      staging/
      prod/
```

or

```
deploy/
  bases/
  environments/
```

The names differ; the invariant is **one base, many overlays, no duplicated Deployment YAML**. Code review should see only deltas in overlay pull requests. If a reviewer sees a full copy of `deployment.yaml` in prod, someone skipped Kustomize and forked files.

Remote bases are allowed: `resources` can list a URL to another repo's kustomization root (pin with refs in GitOps). That pattern shares a company-wide base while product teams own overlays.

### Built-in transformers versus patches

Before reaching for a patch file, check whether a transformer already expresses the change:

- Need three replicas in prod only? Use the `replicas` field in prod `kustomization.yaml` instead of patching `spec.replicas`.
- Need a newer image tag? Use `images` with `newTag` rather than a strategic merge on the whole container list.
- Need every object in a namespace? Set top-level `namespace` instead of repeating metadata in each patch.

Patches remain for changes transformers cannot express: probes, resource requests, volume mounts, or init containers.

## Patches: strategic merge and JSON

The [patches reference](https://kubectl.docs.kubernetes.io/references/kustomize/kustomization/patches/) lists three styles. A **strategic merge patch** is a partial object with the same `apiVersion`, `kind`, and `metadata.name` as the target; Kustomize merges it into the live shape (for Deployments, the merge knows how to combine `spec`). A **JSON patch** file lists RFC 6902 operations (`add`, `replace`, `remove`) against a specific target. **patchesJson6902** is the older name for JSON patches with an explicit target selector.

Strategic merge is readable for replica and env changes. JSON patch is precise when you must touch a single list entry without reshaping the whole document.

**Inline patches** are also valid: `patches` entries can use `patch: |-` YAML embedded in `kustomization.yaml` for tiny deltas. Move patch content to separate files when review noise grows; the lab uses files so `git blame` points at intentional env changes.

**Patch targets** with `target` selectors help when one patch file applies to multiple Deployments sharing a label. This lesson pins names instead to keep the first overlay easy to read. Graduate to label selectors when the base grows past a single Deployment.

### The Kustomization resource as a build file

`kustomization.yaml` is the Makefile of an overlay. Besides `resources` and `patches`, teams commonly enable:

| Field | What it changes | Example use |
|---|---|---|
| `namespace` | sets metadata.namespace on every object | dev vs prod isolation |
| `namePrefix` / `nameSuffix` | renames all resources | `dev-` prefix in shared clusters |
| `commonLabels` | adds labels to selectors and templates | `env: dev` for metrics |
| `replicas` | overrides replica count by resource name | scale prod without editing base Deployment |
| `images` | rewrites image name or tag | promote `busybox:1.37` in prod |
| `configMapGenerator` | builds ConfigMaps from files or literals | mount config without hand-editing base |
| `secretGenerator` | same for Secrets (often with SOPS encryption outside Kustomize) | credentials per overlay |
| `components` | reusable partial kustomizations | shared monitoring sidecar bolt-on |

`kubectl kustomize` (same as `kustomize build`) is deterministic: the same git commit renders the same YAML bytes. That property matters for GitOps drift detection.

### Components and configMapGenerator lab snippet

Add a **component** only when multiple overlays share the same extra resources. Example component `manifests/web/components/metrics/kustomization.yaml` might add a PodMonitor manifest. Overlays then list:

```yaml
components:
  - ../../components/metrics
```

For configuration without editing the base Deployment env list, a generator keeps the base clean:

```yaml
configMapGenerator:
  - name: web-kust-config
    literals:
      - FEATURE_FLAGS=metrics=on
```

Mount the generated ConfigMap in a strategic merge patch in the dev overlay. Generator names receive a content hash suffix unless you set `behavior: merge` and `disableNameSuffixHash: true` (use sparingly; hashes protect you from stale Pods).

## Helm in one paragraph

[Helm](https://helm.sh/docs/) installs **charts**: versioned packages of templated YAML plus a `values.yaml` file that fills holes in the templates. `helm install` sends rendered objects to the cluster and records a release. Hooks run Jobs or other resources at defined lifecycle points. Part 59 already walked chart layout; here the question is when that packaging beats plain manifests.

### What Helm stores on the cluster

Each install creates a **release** secret (modern storage driver) holding rendered manifests and revision history. `helm get manifest` prints what the cluster received; compare it to `helm template` locally when debugging drift. Labels such as `app.kubernetes.io/managed-by: Helm` tell you kubectl edits may be overwritten on the next `helm upgrade`.

Values layering order matters for Helm too, mirroring overlays:

```bash rail=helm-values-layer
helm template demo ./umbrella \
  -f values.yaml \
  -f values-prod.yaml \
  --set child.replicaCount=5 \
  -n k8s-from-zero | grep replicas:
```

Later `-f` files and `--set` override earlier keys. Document the order in README the same way you document overlay folders.

### When plain YAML beats charts

If your application manifests are already generated by a backend compiler or copied from a framework, adding Helm templates might duplicate logic. Kustomize lets you keep that compiler output as the base and patch only cluster-specific knobs. If instead your artifact is a semver chart tarball from part 59, Helm is the natural install path.

## helmfile: many releases, one manifest

[helmfile](https://helmfile.readthedocs.io/) is a separate CLI that reads a `helmfile.yaml` (or a directory of files) and drives `helm` for each **release**: chart name, version, repository, values files, and optional secrets backends. Teams use it to pin versions in git, sync staging and production from the same repo, and run `helmfile diff` before `helmfile sync`. It does not replace Kustomize; some pipelines render Helm to YAML, then pass the stream through a Kustomize overlay for cluster-specific labels.

![Helm fits versioned packages, values, hooks, and chart dependencies. Kustomize fits overlays on checked-in YAML and kubectl apply -k. Teams often combine upstream charts with per-env values and Kustomize patches.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/helm-vs-kustomize-matrix.svg)

## When Helm fits and when Kustomize fits

Use **Helm** when you ship a reusable application with semver, when consumers need one values file to tune replicas and images, when you rely on chart dependencies or lifecycle hooks, or when you publish to an OCI registry as in part 59. Use **Kustomize** when your source of truth is already plain YAML in git, when each environment is a small delta on a shared base, when you want `kubectl apply -k` without a separate templating language, or when you post-process manifests in CI with `kustomize build | kubectl diff -f -`. Many platforms use both: Helm renders the app; Kustomize adds labels, network policies, or monitoring sidecars the chart author did not include.

![Git holds helmfile.yaml and values paths. helmfile sync or template feeds Helm; a Kustomize overlay can post-process before kubectl apply or GitOps sync.](/diagrams/k8s-from-zero-60-helm-vs-kustomize/combined-workflow.svg)

### Helm template piped into Kustomize

A hybrid pipeline renders a chart, then patches the stream:

```bash rail=helm-kustomize-pipe
helm template metrics oci://registry.example.com/charts/umbrella --version 1.4.0 -n k8s-from-zero \
  > /tmp/rendered.yaml
kustomize create --resources /tmp/rendered.yaml --namespace k8s-from-zero -o /tmp/kust-out
```

In practice, teams commit a small overlay that lists a generated `helm-out.yaml` checked in by CI, or they use **helmfile** `hooks` to write rendered files before `kustomize build`. The lesson does not run the pipe here because part 59's umbrella chart may not be in your registry; the pattern is the takeaway.

### GitOps angles

**Argo CD** and **Flux** both apply Kustomize overlays directly from git paths. **Helm** releases are first-class in both tools: Argo CD's Helm source type and Flux's `HelmRelease` CR pin chart versions. Pick one owner per application: either the GitOps tool tracks a kustomization path or a Helm chart version, not both fighting over the same Deployment name.

## Worked example: patch mechanics in depth

Suppose the base Deployment exposes port 8080 only. Prod must add a second container port for a metrics sidecar you are not ready to put in the shared base yet.

**Strategic merge** patch file `patch-metrics-port.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-kust
spec:
  template:
    spec:
      containers:
        - name: app
          ports:
            - name: metrics
              containerPort: 9090
```

Kustomize merges the ports list into the existing `app` container by name. If you typo `name: api`, you get a second container instead of a merge, and the Pod fails validation.

**JSON patch** equivalent:

```yaml
- op: add
  path: /spec/template/spec/containers/0/ports/-
  value:
    name: metrics
    containerPort: 9090
```

JSON patch is brittle when someone adds an init container and index `0` no longer targets `app`. Prefer strategic merge for container-shaped changes unless you generate patches from code.

Add either patch to prod `kustomization.yaml`, run `kustomize build`, and inspect the Deployment ports list before apply.

## Try it: base, overlays, build and apply

Work from an empty directory on your laptop. Set the namespace for kubectl:

```bash rail=ctx-ns
kubectl config set-context --current --namespace=k8s-from-zero
```

Create the base files.

`manifests/web/base/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-kust
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: web-kust
  template:
    metadata:
      labels:
        app.kubernetes.io/name: web-kust
    spec:
      containers:
        - name: app
          image: busybox:1.36
          command: ["httpd", "-f", "-p", "8080", "-h", "/www"]
          ports:
            - containerPort: 8080
```

`manifests/web/base/service.yaml`:

```yaml
apiVersion: v1
kind: Service
metadata:
  name: web-kust
spec:
  selector:
    app.kubernetes.io/name: web-kust
  ports:
    - port: 80
      targetPort: 8080
```

`manifests/web/base/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
resources:
  - deployment.yaml
  - service.yaml
commonLabels:
  app.kubernetes.io/part-of: k8s-ep60
```

`manifests/web/overlays/dev/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: k8s-from-zero
resources:
  - ../../base
replicas:
  - name: web-kust
    count: 2
commonLabels:
  env: dev
patches:
  - path: patch-strategic.yaml
```

`manifests/web/overlays/dev/patch-strategic.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-kust
spec:
  template:
    spec:
      containers:
        - name: app
          env:
            - name: LOG_LEVEL
              value: debug
```

`manifests/web/overlays/prod/kustomization.yaml`:

```yaml
apiVersion: kustomize.config.k8s.io/v1beta1
kind: Kustomization
namespace: k8s-from-zero
resources:
  - ../../base
replicas:
  - name: web-kust
    count: 4
images:
  - name: busybox
    newTag: "1.37"
patches:
  - path: patch-json.yaml
    target:
      kind: Deployment
      name: web-kust
```

`manifests/web/overlays/prod/patch-json.yaml`:

```yaml
- op: add
  path: /spec/template/spec/containers/0/env/-
  value:
    name: LOG_LEVEL
    value: info
```

Render and check before you touch the cluster:

```bash rail=kustomize-build-dev
kustomize version
kustomize build manifests/web/overlays/dev | head -n 40
```

```text
v5.5.0
namespace: k8s-from-zero
...
  replicas: 2
  ...
        env:
        - name: LOG_LEVEL
          value: debug
```

```bash rail=kustomize-build-prod
kustomize build manifests/web/overlays/prod | grep -E 'replicas:|image:|LOG_LEVEL'
```

```text
  replicas: 4
          image: busybox:1.37
            value: info
```

Apply the dev overlay with kubectl's built-in Kustomize driver:

```bash rail=apply-k-dev
kubectl apply -k manifests/web/overlays/dev
kubectl rollout status deployment/web-kust --timeout=60s
kubectl get deploy,svc -l app.kubernetes.io/part-of=k8s-ep60
```

```text
deployment.apps/web-kust created
service/web-kust created
deployment "web-kust" successfully rolled out
NAME       READY   UP-TO-DATE   AVAILABLE   AGE
web-kust   2/2     2            2           12s
NAME       TYPE        CLUSTER-IP      EXTERNAL-IP   PORT(S)   AGE
web-kust   ClusterIP   10.96.137.220   <none>        80/TCP    12s
```

Preview a change with server-side diff:

```bash rail=diff-prod
kubectl diff -k manifests/web/overlays/prod || true
```

The command exits 1 when a diff exists, which is normal. It should show replica count and image tag changes compared to what is running.

Switch to prod output when you are satisfied:

```bash rail=apply-k-prod
kubectl apply -k manifests/web/overlays/prod
kubectl get deploy web-kust -o jsonpath='{.spec.replicas}{"\n"}{.spec.template.spec.containers[0].image}{"\n"}'
```

```text
deployment.apps/web-kust configured
4
busybox:1.37
```

Hit the Service from inside the cluster to confirm the httpd Pods answer:

```bash rail=curl-service
kubectl run curl-kust --rm -i --restart=Never --image=busybox:1.37 -- \
  wget -q -O- http://web-kust.k8s-from-zero.svc.cluster.local/ 2>&1 | head
```

You may see a directory listing or empty body depending on busybox httpd defaults; failure to connect points to endpoints or network policies, not Kustomize rendering.

### Server-side apply option

On Kubernetes 1.22 and newer, you can apply overlays with server-side apply to reduce conflicts when many fields are owned by different managers:

```bash rail=apply-ssa
kubectl apply -k manifests/web/overlays/dev --server-side --force-conflicts
```

Use this when controllers add labels or sidecars and you want kubectl to assert field ownership explicitly. The lab works fine with classic apply; SSA is common in multi-controller clusters.

### Try it: staging overlay as a copy exercise

Create `manifests/web/overlays/staging/kustomization.yaml` that references the same base with replicas `3`, `LOG_LEVEL=info`, and image tag `1.36` (same as base). Build and verify it sits between dev and prod:

```bash rail=build-staging
kustomize build manifests/web/overlays/staging | grep -E 'replicas:|image:|LOG_LEVEL'
```

```text
  replicas: 3
          image: busybox:1.36
            value: info
```

This exercise reinforces that overlays are cheap. Adding staging is a new folder, not a copy of the entire chart.

Clean up:

```bash rail=cleanup-web-kust
kubectl delete -k manifests/web/overlays/prod
```

### Verify labels and selectors stayed coherent

Kustomize rewrites labels when you use `commonLabels`, but selectors must still match template labels. After apply:

```bash rail=verify-selectors
kubectl get deploy web-kust -o jsonpath='{.spec.selector.matchLabels}{"\n"}{.spec.template.metadata.labels}{"\n"}'
kubectl get endpoints web-kust -o wide
```

```text
{"app.kubernetes.io/name":"web-kust","app.kubernetes.io/part-of":"k8s-ep60","env":"dev"}
{"app.kubernetes.io/name":"web-kust","app.kubernetes.io/part-of":"k8s-ep60","env":"dev"}
NAME       ENDPOINTS                     AGE
web-kust   10.244.0.12:8080,10.244.0.13:8080   2m
```

Empty endpoints usually mean selector drift, not image pull errors. Compare overlay `commonLabels` with the base `matchLabels` keys.

### Try it: configMapGenerator overlay

Add `manifests/web/overlays/dev/config-generator.yaml` inclusion by editing dev `kustomization.yaml`:

```yaml
configMapGenerator:
  - name: web-kust-banner
    literals:
      - MSG=dev-build
patches:
  - path: patch-mount-cm.yaml
```

`patch-mount-cm.yaml` strategically merges a volume and env from the generated ConfigMap name (include the hash suffix Kustomize prints in `kustomize build` output, or use `configMapGenerator` with `options.disableNameSuffixHash: true` for teaching only).

```bash rail=build-dev-cm
kustomize build manifests/web/overlays/dev | grep -A2 'kind: ConfigMap'
```

You should see a generated ConfigMap resource and the Deployment referencing it. This mirrors how teams inject feature flags without templating languages.

### Try it: compare dev and prod render side by side

```bash rail=diff-overlays
diff -u <(kustomize build manifests/web/overlays/dev | grep -E 'replicas:|image:|LOG_LEVEL|namespace:') \
        <(kustomize build manifests/web/overlays/prod | grep -E 'replicas:|image:|LOG_LEVEL|namespace:') || true
```

The diff should show replica count, image tag, and `LOG_LEVEL` only. If unrelated fields differ, a patch targeted the wrong object or an `images` transformer rewrote more than you intended.

## Try it: read a helmfile layout

You do not need helmfile installed to understand the file. Save this example as `helmfile.example.yaml` beside the Kustomize tree:

```yaml
repositories:
  - name: bitnami
    url: https://charts.bitnami.com/bitnami
releases:
  - name: metrics-demo
    namespace: k8s-from-zero
    chart: bitnami/nginx
    version: 15.4.2
    values:
      - values/metrics-demo.yaml
  - name: cache-demo
    namespace: k8s-from-zero
    chart: bitnami/redis
    version: 18.6.1
    values:
      - values/cache-demo.yaml
```

With helmfile on your PATH, `helmfile template` would print the rendered manifests for both releases; `helmfile sync` would install or upgrade them. In a GitOps repo you might instead commit the template output or pipe it through `kustomize build` for cluster-specific labels. The [helmfile documentation](https://helmfile.readthedocs.io/) describes environments, hooks, and secrets; treat this snippet as a map of how many charts share one entry point.

### helmfile environments and secrets (read-only tour)

Real helmfile repos split **environments**:

```yaml
environments:
  staging:
    values:
      - values/common.yaml
      - values/staging.yaml
  production:
    values:
      - values/common.yaml
      - values/production.yaml
```

Run `helmfile -e staging template` to render all releases for one environment. **helmfile secrets** integrations (vals, SOPS, age) decrypt secret values files in CI before sync. We did not install helmfile in verification; read the upstream docs before storing credentials beside `helmfile.yaml`.

### When helmfile helps

| Situation | helmfile benefit |
|---|---|
| Twelve Helm charts install on every staging refresh | one `helmfile sync` |
| Chart versions must match an audit spreadsheet | versions pinned in git |
| You need a pre-sync diff for change management | `helmfile diff` |
| Umbrella plus platform charts share namespaces | ordered `releases` with `needs` |

helmfile does not replace chart maintainers. It replaces twelve copy-pasted `helm upgrade` scripts.

### Annotated helmfile example lines

Line by line, the snippet from this lesson means:

- **`repositories`**: named Helm HTTP repos `helmfile` will add before sync. OCI-only shops may leave this empty and reference `oci://` chart URLs on each release instead.
- **`releases[].name`**: Helm release name in the namespace; must be unique per cluster namespace pair.
- **`chart`**: chart reference (`repo/chart` or absolute path or OCI URL).
- **`version`**: exact chart version pin from part 59's publishing story; no floating `latest`.
- **`values`**: ordered values files; later files override earlier keys, same as Helm CLI.

Add **`needs`** when release B requires release A's CRDs or namespaces:

```yaml
  - name: platform-crds
    chart: ./charts/crds
    version: 1.0.0
  - name: app
    chart: oci://registry.example.com/charts/umbrella
    version: 1.4.0
    needs:
      - k8s-from-zero/platform-crds
```

`helmfile sync` respects that ordering. Document it in README so on-call engineers know why a failed CRD release blocks app sync.

## When it goes wrong

- **`kustomize build` cannot find a resource.** Check relative paths in `resources`. From `overlays/dev`, `../../base` must reach a folder that contains its own `kustomization.yaml`.
- **Strategic merge patch did nothing.** The patch must match `apiVersion`, `kind`, and `metadata.name`. A typo in the container name leaves env blocks orphaned.
- **JSON patch fails with a path error.** List indices matter. Use `kubectl get deploy web-kust -o yaml` and count container index before writing `/spec/template/spec/containers/0/...`.
- **`kubectl apply -k` fights a live object.** A prior plain `kubectl apply -f` with different labels can confuse ownership. Delete the old objects or align `commonLabels` with what is already there.
- **Helm and Kustomize both manage the same release name.** Pick one owner per app. Mixing `helm upgrade` and `kubectl apply` on the same Deployment produces drift and surprise three-way merges.
- **Service has no endpoints after overlay apply.** `commonLabels` changed pod labels but the Service selector still matches only the base labels. Ensure commonLabels includes keys present in the Service `spec.selector` and the Pod template.
- **`images` transformer updated the wrong container.** The `name` field matches image repository string, not container name. Pin `name: busybox` exactly as in the base Deployment image.
- **`configMapGenerator` hash changed but Deployment not restarted.** Generated names include suffixes; deployments referencing old ConfigMap names stay mounted to stale data. Roll out after hash changes or use workarounds documented in Kustomize.
- **`helmfile sync` partial failure.** One release errors; later releases may not run depending on `helmfile.yaml` `needs` graph. Fix the failed release first; use `helmfile sync --concurrency 1` while debugging.
- **`kubectl diff -k` noise on immutable fields.** Server defaults and status fields create diff churn. Pipe through `kubectl apply -k --server-side` on newer clusters or compare only applied manifests in CI.

### Debugging overlay drift on a live cluster

1. `kubectl get deploy web-kust -o yaml > live.yaml`
2. `kustomize build manifests/web/overlays/dev > want.yaml`
3. Compare `spec.template` sections only; ignore `metadata.resourceVersion`.

If `want.yaml` is correct but the cluster is not, something else owns the object (Helm release, another overlay). Check `kubectl get deploy web-kust -o jsonpath='{.metadata.labels}'` for `app.kubernetes.io/managed-by`.

## Cheat sheet

| Task | Command or field | Note |
|---|---|---|
| Render overlay | `kustomize build overlays/dev` | plain YAML on stdout |
| Apply overlay | `kubectl apply -k overlays/dev` | uses embedded Kustomize |
| Diff before apply | `kubectl diff -k overlays/prod` | exit 1 when diff exists |
| List transforms | `kustomization.yaml` `patches`, `images`, `replicas` | no templates |
| Strategic patch | partial object + same name/kind | good for env and probes |
| JSON patch | `patches` with `target` + RFC 6902 list | good for one list slot |
| Helm install | `helm install <rel> ./chart -f values.yaml` | versioned release |
| Many Helm releases | `helmfile.yaml` `releases:` | pins chart versions in git |
| Inspect release | `helm list -n k8s-from-zero` | not used in the Kustomize lab |
| Generator CM | `configMapGenerator` in kustomization | hash suffix on name |
| Side-by-side overlays | `diff -u <(build dev) <(build prod)` | catch surprise deltas |
| Verify endpoints | `kubectl get endpoints` | selector drift check |
| helmfile render | `helmfile -e staging template` | needs helmfile CLI |
| Client validate | `kustomize build \| kubectl apply --dry-run=client -f -` | PR gate |
| SSA apply | `kubectl apply -k ... --server-side` | field ownership |
| Staging overlay | third folder under overlays/ | between dev and prod replica counts |

## Decision worksheet

Answer these before standardizing on Helm, Kustomize, or both:

1. Do external consumers install your app as a versioned package with hooks? If yes, lean Helm.
2. Is your source of truth plain Kubernetes YAML checked into git without templating? If yes, lean Kustomize.
3. Do you operate more than five Helm releases per cluster refresh? If yes, add helmfile.
4. Does a platform team wrap every chart with the same labels, NetworkPolicies, and quotas? If yes, Helm render plus Kustomize post-process or an internal overlay repo.
5. Does GitOps already sync a path with `kubectl apply -k`? If yes, avoid introducing a second owner with `helm upgrade` on the same names.

No answer is universal. The series uses both so you can read whichever tool a repository chooses.

## Replacements and future-facing Kustomize features

Kustomize **replacements** (stable in recent versions) copy field values from one object into another at build time, for example injecting a Service name into an Ingress rule without hardcoding in the base. The field path syntax is stricter than patches; start with patches until replacements are clearer in your version's docs.

**Validators** (when enabled) can refuse builds that produce invalid objects before apply. Pair `kustomize build` with client-side dry run in CI:

```bash rail=client-dry-run
kustomize build manifests/web/overlays/prod | kubectl apply --dry-run=client -f -
```

`--dry-run=client` validates schema without a server round trip; add `--dry-run=server` when the cluster is available to catch admission webhooks.

## Helm release hygiene when you choose Helm

When the same team installs Helm charts without Kustomize, conventions still matter:

```bash rail=helm-list-history
helm list -n k8s-from-zero
helm history metrics-demo -n k8s-from-zero 2>/dev/null || true
```

`helm upgrade --install` with pinned `--version` matches part 59's publishing story. Values files live beside helmfile or in `-f` paths; never rely on cluster defaults that were hand-edited with `kubectl edit`.

## Handoff to part 61

Kustomize and Helm answer how manifests reach the API server. [Part 61](https://aitamer.news/posts/k8s-from-zero-61-pod-network-model-and-cni/) asks what happens after the Deployment is accepted: Pod networking, CNI ADD calls, and whether Pod A reaches Pod B at Pod IP without NAT. Keep the `web-kust` Deployment running if you want to correlate Service endpoints with Pod IPs in the next lab, or delete it with `kubectl delete -k` to reduce clutter.

## Kustomize in CI without a cluster

Pull request checks for overlay repos typically run:

```bash rail=ci-kustomize
for d in manifests/web/overlays/*/; do
  echo "== $d"
  kustomize build "$d" | kubectl apply --dry-run=client -f -
done
```

Add `kubeconform` or `kubectl apply --dry-run=server` when a test cluster is available. Fail the job if any overlay does not build. Unlike Helm, there is no `version` field in Kustomize; the git commit is the version.

Store rendered manifests as CI artifacts when auditors want proof of what would have been applied. `kustomize build overlays/prod > manifest-prod.yaml` and upload the file beside the pipeline run id.

### Teaching comparison table (Helm vs Kustomize vs helmfile)

| Concern | Helm | Kustomize | helmfile |
|---|---|---|---|
| Unit of reuse | chart tarball | base kustomization | release block |
| Version pin | chart SemVer / OCI tag | git commit | chart version per release |
| Templating | Go templates in chart | patches and generators | none (delegates to Helm) |
| Primary CLI | `helm install` | `kubectl apply -k` | `helmfile sync` |
| Best test before prod | `helm template` + lint | `kustomize build` + dry-run | `helmfile diff` |
| Typical owner | app team shipping software | platform team wrapping YAML | platform team operating many charts |

Use the table in design reviews, not as a scorecard. Mixed cells are normal in mature orgs.

## Namespace and multi-tenancy notes

The lab sets `namespace: k8s-from-zero` in overlays. Platform teams sometimes leave namespace unset in the base so each overlay can target `team-a-staging` vs `team-a-prod`. RBAC then binds CI service accounts to specific namespaces.

Avoid putting cluster-scoped objects (ClusterRoles, CRDs) in the same kustomization as namespaced Deployments unless every overlay truly needs them. Split cluster bootstrap into a `bootstrap/` kustomization applied rarely by cluster admins, and application overlays applied frequently by app pipelines.

When two overlays target the same namespace on one cluster, `namePrefix` or distinct `nameSuffix` values prevent object name collisions. Without them, dev and prod overlays cannot coexist on a shared dev cluster; that is often desirable so nobody applies prod YAML into dev by mistake.

## Mental model check

Before you close the lesson, you should answer without looking at notes:

1. What three files live in the base folder for this lab?
2. Which overlay field changes only the busybox tag without a patch file?
3. Why does `kubectl diff -k` exit code 1 when prod differs from dev?
4. What problem does helmfile solve that `helm install` alone does not?
5. Why should Helm and Kustomize not manage the same Deployment name?

If question 2 stumps you, re-read the `images` transformer in the prod overlay. If question 5 stumps you, remember release ownership and three-way merge conflicts on the next upgrade.

## Sidecar injection without forking the chart

Platform teams often inject observability sidecars on every Pod. With Helm you wrap or fork the chart. With Kustomize you can use a **patch** or a **component** that adds a container to the Pod template:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: web-kust
spec:
  template:
    spec:
      containers:
        - name: log-shipper
          image: fluentd:1.16
          volumeMounts:
            - name: logs
              mountPath: /var/log
```

Apply that patch in every overlay through a shared component so dev and prod gain the sidecar consistently. The app container image stays under the base; only the platform layer changes. That pattern is why Kustomize remains popular even when applications ship as Helm charts upstream.

Document in your platform README whether sidecar patches are mandatory on every overlay. Onboarding breaks when a new service copies only the base and never enables the component that carries security context constraints or log shipping.

When you open a real repository after this lab, grep for `kustomization.yaml` and read one overlay diff against base before you edit. Habits from part 57 Helm templates still apply where charts live; habits from this part apply where plain YAML lives. Knowing which folder you are in prevents the common mistake of running `helm upgrade` on a path meant for `kubectl apply -k`. Keep the `manifests/web` tree in version control even if this lesson started from an empty directory; your future self will want `git diff` on overlay-only pull requests.

## Recap

- A Kustomize **base** holds shared YAML; **overlays** reference the base and add namespace, labels, replicas, images, and patches.
- **Strategic merge** and **JSON** patches change objects without forking the base file.
- **Helm** packages templated charts with values and hooks; **Kustomize** renders plain manifests from git overlays.
- **helmfile** drives multiple Helm releases from one file; it pairs well with version pins and optional Kustomize post-processing.
- **configMapGenerator** and **components** share configuration across overlays without templating languages.
- **CI** can validate every overlay with `kustomize build` and client dry-run before merge.
- **Patches** need correct apiVersion, kind, name, and container names; strategic merge is safer than JSON index math for container edits.
- **One owner per Deployment** prevents Helm and kubectl from fighting over the same object names.
- **Shared components** propagate platform sidecars and policies across overlays without duplicating Helm charts.

Clean up with `kubectl delete -k manifests/web/overlays/prod` when you are done. Remove the `manifests/` tree from your laptop if this was a throwaway lab directory. If you added a staging overlay for practice, delete that folder or wire it into CI so it does not drift from prod. Tag the git commit when you first apply prod successfully on a shared cluster for rollback reference later during on-call incidents; note the tag in your runbook too.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "ctx-ns"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "config"
        text: "Modify kubeconfig files."
      - token: "set-context"
        text: "Set a context field on the current context."
      - token: "--namespace=k8s-from-zero"
        text: "Default namespace for kubectl commands that omit -n."
```

```rail
id: "kustomize-build-dev"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kustomize"
        text: "Standalone Kustomize CLI; same renderer as kubectl apply -k."
      - token: "version"
        text: "Print the Kustomize build version for support tickets."
      - token: "build"
        text: "Render the dev overlay to stdout."
      - token: "head"
        text: "Show the first lines including namespace and replicas."
```

```rail
id: "kustomize-build-prod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kustomize"
        text: "Standalone Kustomize CLI."
      - token: "build"
        text: "Render the prod overlay."
      - token: "grep"
        text: "Filter for replicas, image, and LOG_LEVEL lines only."
```

```rail
id: "apply-k-dev"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply a configuration to a resource by file name or stdin."
      - token: "-k"
        text: "Process a kustomization directory before apply. Same engine as kustomize build."
      - token: "manifests/web/overlays/dev"
        text: "The overlay folder that lists the base and dev patches."
      - token: "rollout"
        text: "Wait until the Deployment reports available replicas."
      - token: "get"
        text: "List Deployment and Service with the part-of label from the base."
```

```rail
id: "diff-prod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "diff"
        text: "Diff the live object against a file or directory. With -k, the built manifests are compared."
      - token: "-k"
        text: "Build the prod overlay before diffing against the server."
      - token: "manifests/web/overlays/prod"
        text: "Prod overlay with four replicas and busybox:1.37."
      - token: "||"
        text: "Shell OR; diff exits 1 when differences exist, which is expected here."
```

```rail
id: "apply-k-prod"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "apply"
        text: "Apply the prod overlay after reviewing diff output."
      - token: "jsonpath"
        text: "Read replica count and image from the live Deployment."
```

```rail
id: "cleanup-web-kust"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "delete"
        text: "Remove resources declared in the built prod overlay."
      - token: "-k"
        text: "Build manifests from the overlay before deletion."
```

```rail
id: "verify-selectors"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "jsonpath"
        text: "Print selector labels and pod template labels for comparison."
      - token: "endpoints"
        text: "List backend Pod IPs registered for the Service."
```

```rail
id: "build-dev-cm"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kustomize"
        text: "Render dev overlay including configMapGenerator output."
      - token: "grep"
        text: "Show ConfigMap kind stanza in the build output."
```

```rail
id: "diff-overlays"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "diff"
        text: "Compare filtered build output from dev and prod overlays."
      - token: "kustomize"
        text: "Each process substitution runs kustomize build on one overlay."
```

```rail
id: "curl-service"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "run"
        text: "Start a temporary Pod for connectivity tests."
      - token: "wget"
        text: "Fetch the Service DNS name inside the cluster."
```

```rail
id: "ci-kustomize"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kustomize"
        text: "Build each overlay directory in a loop."
      - token: "kubectl"
        text: "Client-side dry-run validates schema without applying."
```

```rail
id: "helm-values-layer"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "Render templates locally without a release."
      - token: "template"
        text: "Print manifests with layered values files and --set overrides."
```