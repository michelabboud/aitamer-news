---
title: "Kubernetes from Zero, part 58: Helm dependencies, hooks, tests and values schemas"
description: "Bundle subcharts under an umbrella chart, order lifecycle hooks, run helm test and helm lint, and reject bad values with values.schema.json."
pubDate: "2027-01-08T22:00:00Z"
series: k8s-from-zero
series_order: 58
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
  - charts
draft: true
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-58-helm-dependencies-hooks-tests-5ad7b3bb.jpg
heroAlt: "Teal and sand cut-paper harbor cranes stack nested chart boxes beside a tide gauge marked with hook weights, while a small test skiff waits at a coral buoy under a folded umbrella rigging."
author: desk-bot
lessonKit:
  id: k8s-58
wildness:
  rating: 2
  verified: "helm lint, helm template and helm package on helm v3.16.3, 1 Dec 2026; no cluster for install or helm test"
  claimed: "Hook phase ordering, condition and tags behaviour, and chart-testing notes come from the Helm docs"
verdict: "Declare dependencies in Chart.yaml, vendor them with helm dependency update, gate optional charts with condition and tags, isolate install-time work in weighted hooks, add values.schema.json so lint fails before bad releases, and keep test Pods under templates/tests for helm test."
sources:
  - title: "Chart Dependencies (Helm documentation)"
    url: https://helm.sh/docs/topics/charts/#chart-dependencies
  - title: "Hooks (Helm documentation)"
    url: https://helm.sh/docs/topics/charts_hooks/
  - title: "Chart Tests (Helm documentation)"
    url: https://helm.sh/docs/topics/chart_tests/
  - title: "The Chart Template Developers Guide: values.schema.json (Helm documentation)"
    url: https://helm.sh/docs/topics/charts/#schema-files
  - title: "helm lint (Helm documentation)"
    url: https://helm.sh/docs/helm/helm_lint/
  - title: "helm test (Helm documentation)"
    url: https://helm.sh/docs/helm/helm_test/
  - title: "helm upgrade (Helm documentation)"
    url: https://helm.sh/docs/helm/helm_upgrade/
  - title: "Kubernetes from Zero, part 57: Helm templates and values"
    url: https://aitamer.news/posts/k8s-from-zero-57-helm-templates-and-values/
---


In [part 57](https://aitamer.news/posts/k8s-from-zero-57-helm-templates-and-values/) you turned a folder of templates and a values file into rendered YAML with `helm template`. Real platforms rarely ship a single chart in isolation. They compose a parent chart with shared dependencies, optionally skip whole subcharts behind a boolean flag or a tag set, run one-off Jobs before or after install, prove a release with `helm test`, and catch mistakes early with `helm lint` and a JSON schema on values. This part builds that stack locally and walks through the same commands on your kind cluster from part 3. You will create a child chart and an umbrella parent, wire hooks with weights, add a test Pod manifest, tighten values with `values.schema.json`, then extend the parent with an optional cache subchart that responds to `condition` and `tags`. We ran every offline Helm command on a laptop with **helm v3.16.3** on **1 Dec 2026**. No Kubernetes cluster was available in that verification run, so install, hook execution, and `helm test` below are written for you to run with kubeconfig pointed at kind; `helm lint` and `helm template` need no cluster.

## What you will build

An **umbrella** chart called `umbrella` at version `1.4.0` that depends on a **child** chart at `0.2.1`. The parent passes `child.replicaCount: 2` into the subchart. Two hook ConfigMaps run at `pre-install` (weight `-5`) and `post-install` (weight `0`) with `hook-delete-policy: hook-succeeded`. A test Pod under `templates/tests/` carries `helm.sh/hook: test` for `helm test`. `values.schema.json` caps `child.replicaCount` between 1 and 5 so `helm lint` and `helm template` reject out-of-range values. In a second pass you add a tiny **cache** subchart gated by `condition: cache.enabled` and `tags: [observability]`, so one values flip includes or excludes an entire dependency tree without editing `Chart.yaml` again.

![Parent Chart.yaml lists a file dependency on child, helm dependency update vendors child under charts, merged child values render into the subchart Deployment, and parent hooks render beside it.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/umbrella-chart.svg)

Three ideas from the [Helm chart documentation](https://helm.sh/docs/topics/charts/) matter for the rest of the lesson. A **dependency** is another chart version your parent lists in `Chart.yaml`. Helm merges each subchart into the same release name and namespace, but values for that subchart live under the dependency **name** in the parent `values.yaml`. A **hook** is a normal manifest with extra annotations; Helm applies hooks in phases around install, upgrade, and delete instead of mixing them blindly with Deployments and Services. A **chart test** is also a hook, but only of type `test`, and nothing runs it until you call `helm test`.

## Chart dependencies and subcharts

The [chart dependencies section](https://helm.sh/docs/topics/charts/#chart-dependencies) lives in the parent `Chart.yaml` under `dependencies`. Each entry names the chart, a **semver constraint** on its version, and a **repository** URL. For charts you keep in the same repo, `repository: "file://../child"` is common. Helm does not read sibling folders until you vendor them.

After you edit dependencies, run **`helm dependency update`** (alias `helm dep up`). Helm downloads or copies matching charts into `charts/` as `.tgz` archives and writes **`Chart.lock`** with resolved versions. Commit `Chart.lock` when your team wants reproducible builds: the next developer or CI job should unpack the same dependency versions without guessing. Subchart templates render as if they belonged to the parent release, with values scoped under the dependency **name**. Our parent `values.yaml` sets `child.replicaCount`; inside the child chart that becomes top-level `.Values.replicaCount`.

Repository URLs fall into a few buckets the docs describe:

| Repository form | Typical use |
|---|---|
| `file://../other-chart` | Local sibling chart in the same git repo |
| `https://charts.example.com` | Classic Helm HTTP repository index |
| `oci://registry.example.com/charts` | OCI registry (part 59 covers publishing) |

This lesson uses `file://` only. The **version** field in each dependency entry is a constraint, not an exact pin. `"0.2.x"` accepts `0.2.1` and `0.2.9` but not `0.3.0`. When several versions match, `helm dependency update` picks the newest that satisfies the constraint and records the choice in `Chart.lock`.

Optional fields on a dependency entry include:

- **`condition`**: a values path that must be true for Helm to load the subchart at all.
- **`tags`**: a list of tag names; the subchart loads only when the matching entries under the top-level `tags:` map in values are true.
- **`alias`**: install the same upstream chart twice under different value keys.
- **`import-values`**: copy slices of parent or child values across the boundary (advanced; we only point at the docs here).

The primary lab keeps one unconditional **child** dependency. The extension section adds **cache** with both `condition` and `tags`.

![Install runs pre-install hooks by ascending hook-weight, applies the main manifest, then post-install hooks. Our pre hook uses weight minus five before the Deployment, post hook weight zero after.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/hook-order.svg)

### How Helm merges values into a subchart

Helm builds one values tree for the parent release, then passes each subchart the subtree under its dependency name (unless `alias` renames that key). Overrides follow the usual Helm order: chart defaults, parent `values.yaml`, dependency-specific defaults inside the subchart, then your `-f` files and `--set` flags. That is why a typo at the parent top level (`replicaCount: 2` instead of `child.replicaCount: 2`) silently leaves the child on its own default.

To inspect the merge without a cluster:

```bash rail=helm-template-show-only
helm template demo . --show-only charts/child/templates/deployment.yaml
```

On our chart, that Deployment shows `replicas: 2` when the parent sets `child.replicaCount: 2`.

## Optional dependencies: condition and tags

Large umbrella charts often bundle observability, ingress, or data stores that not every environment wants. Helm avoids `#ifdef` style template sprawl by skipping whole subcharts when a **condition** is false or when a **tag** is false.

### condition

Add `condition: cache.enabled` on the dependency entry. Helm evaluates that path in the **parent** values (after merge). When `cache.enabled` is false or absent, templates from the cache chart never render and no cache objects reach the cluster.

Parent fragment:

```yaml
dependencies:
  - name: cache
    version: "0.1.0"
    repository: "file://../cache"
    condition: cache.enabled
    tags:
      - observability
```

Parent `values.yaml`:

```yaml
cache:
  enabled: false
```

We verified on helm v3.16.3 that with `enabled: false`, `helm template demo .` prints no `Source: umbrella/charts/cache/` documents. With `--set cache.enabled=true`, a ConfigMap from cache appears:

```bash rail=condition-enable-cache
helm template demo . --set cache.enabled=true | grep -E '^# Source:|^  name:'
```

```text
# Source: umbrella/charts/cache/templates/cm.yaml
  name: demo-cache
# Source: umbrella/charts/child/templates/deployment.yaml
  name: demo-child
...
```

### tags

**Tags** group dependencies. Each dependency lists one or more tag names. The parent `values.yaml` carries a top-level map:

```yaml
tags:
  observability: true
```

Helm includes a tagged dependency only when **every** tag listed on that dependency is true in the merged values. Setting `tags.observability: false` drops the cache chart even if `cache.enabled` is true. That lets a single `observability: false` switch disable metrics, caches, and tracers that share the tag, without flipping three separate booleans.

```bash rail=tags-disable-observability
helm template demo . --set cache.enabled=true --set tags.observability=false | grep cache || echo "no cache manifests"
```

```text
no cache manifests
```

Tags and conditions combine: a subchart must pass **both** checks. Document that in your chart README so operators know they need `cache.enabled` **and** the observability tag for the cache layer.

### alias (same chart twice)

When two components need the same upstream chart with different settings (for example two Redis instances), set `alias: session` on one dependency and `alias: cache` on another. Values then use `session:` and `cache:` keys instead of repeating the upstream chart name. We do not install two copies in this lab, but the [dependencies page](https://helm.sh/docs/topics/charts/#chart-dependencies) shows the YAML shape.

## Lifecycle hooks

**Hooks** are normal manifests with extra annotations. The [hooks page](https://helm.sh/docs/topics/charts_hooks/) lists phases such as `pre-install`, `post-install`, `pre-upgrade`, `post-upgrade`, `pre-delete`, `post-delete`, `pre-rollback`, and `post-rollback`. Helm can register a resource in more than one phase by listing several hook types in one annotation, separated by commas.

Helm applies hook resources in a separate step from the main chart body. **`helm.sh/hook-weight`** orders hooks within a phase: lower numbers run first. Ties break by resource kind and name. **`helm.sh/hook-delete-policy`** controls cleanup. Common policies include `hook-succeeded`, `hook-failed`, `before-hook-creation`, and `hook-succeeded,before-hook-creation` together so a retrying upgrade does not inherit a stale hook object.

Hook resources are often Jobs that must reach `Complete` before Helm continues. ConfigMaps and Secrets can be hooks too when you only need to record state or pass data into later templates. Our lab uses lightweight ConfigMaps so offline `helm template` stays easy to read; on a real cluster you would usually run a Job that waits for CRDs, migrations, or an external API.

### Install and upgrade timeline

On **`helm upgrade --install`**, Helm roughly follows:

1. Render the full manifest, splitting hook resources by phase.
2. Run **pre-install** or **pre-upgrade** hooks (ascending weight).
3. Apply or patch the main resources (Deployments, Services, and the rest).
4. Wait for workloads to become ready according to Helm's built-in rules (Deployments, StatefulSets, and similar).
5. Run **post-install** or **post-upgrade** hooks.

Delete and rollback have their own pre/post phases. Understanding that timeline explains why a broken post-install hook leaves the main app running but marks the release **failed**.

`helm template` prints hook manifests with the rest of the release so you can review them offline. On install, Helm does not rely on the order of files inside the rendered YAML; it sorts by phase and weight.

## When hooks fail

Hook failures are among the noisiest Helm incidents because the app may look healthy while the release is not. The [hooks documentation](https://helm.sh/docs/topics/charts_hooks/) and [helm upgrade](https://helm.sh/docs/helm/helm_upgrade/) describe the behaviour; this section collects the failure modes operators see in practice.

### A hook Job never finishes

A `pre-install` Job that waits on DNS, a database socket, or a CRD that is not installed yet can sit in `Running` until Helm's hook timeout. The release stays pending; nothing from the main chart may appear (for pre hooks) or the upgrade may stall before post hooks. Fix the Job's command, increase resources, or move long waits into the main chart with proper readiness probes instead of an install gate.

Check hook pods while the command hangs:

```bash rail=kubectl-hooks-pending
kubectl get pods -n k8s-from-zero -l 'helm.sh/hook'
kubectl logs -n k8s-from-zero -l 'helm.sh/hook' --tail=30
```

### Wrong phase or weight

A migration annotated `post-install` runs **after** new Pods may already serve traffic. If the migration must happen first, use `pre-upgrade` with a low weight. Two hooks with the same weight run in an order you should not depend on; spread weights by at least one step.

Comparing `helm template` output before install catches typos such as `helm.sh/hooks` (plural) or `pre_install` (underscore). Helm ignores those keys and the hook never runs.

### hook-delete-policy surprises

With `hook-succeeded`, Helm deletes the hook object after success. The next upgrade creates a fresh hook. If you expected to `kubectl logs` an old hook pod, it may already be gone. Use `hook-failed` in the policy if you want failed hook resources kept for inspection (tradeoff: manual cleanup).

`before-hook-creation` deletes previous hook resources before creating new ones, which helps idempotent Jobs but can surprise you if you relied on a ConfigMap from the last run still existing.

### Failed hook marks the release failed

When any hook in the active phase fails, Helm records the release as **failed**. A Deployment created in step 3 may still be running. Operators see a green workload and a red `helm list` status. The fix is `helm upgrade` again with a corrected chart, or `helm rollback` if the previous revision was good. **`helm uninstall`** may still run **pre-delete** and **post-delete** hooks; a broken delete hook can block cleanup.

### Test hooks are not install hooks

Manifests under `templates/tests/` use `helm.sh/hook: test`. They do not run during install. A common mistake is to put smoke checks in a `post-install` Job and wonder why `helm test` says there are no tests. Keep install gates in install phases; keep contract checks in `templates/tests/`.

## helm test

[Chart tests](https://helm.sh/docs/topics/charts_tests/) are manifests under `templates/tests/` annotated with `helm.sh/hook: test`. They are not part of a normal install unless something runs them. **`helm test <release>`** creates those Pods, waits for completion, and passes or fails from exit codes. Use **`--logs`** to print failing container output. **`--timeout`** bounds how long Helm waits (default in v3.16 is five minutes per test pod).

Tests are useful in CI after `helm install` on a throwaway namespace. They differ from **readiness probes** (kubelet level, continuous) and from **install hooks** (which run during install). A chart can ship both: hooks prepare the environment; tests assert the environment still works minutes or days later.

A useful test Pod hits the Service you just installed:

```yaml
command: ['sh', '-c', 'wget -qO- http://{{ .Release.Name }}-child:8080/ || exit 1']
```

Our lab keeps the command trivial (`echo helm test ok`) so you see pass/fail mechanics without building a Service in the child chart.

![helm install creates the release, then helm test applies test hook Pods, watches them complete, and reports pass or fail from exit codes.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/test-pod-flow.svg)

## helm lint and values.schema.json

**`helm lint`** walks `Chart.yaml`, `values.yaml`, templates, and optional schema files. The [helm lint docs](https://helm.sh/docs/helm/helm_lint/) describe INFO, WARNING, and ERROR severities. A missing chart icon is INFO; schema violations are ERROR.

Place **`values.schema.json`** beside `values.yaml`. Helm validates merged values (defaults plus `--set` and `-f`) against that JSON Schema draft. The [schema files section](https://helm.sh/docs/topics/charts/#schema-files) notes that validation runs during `helm lint`, `helm install`, `helm upgrade`, and `helm template`. Tight schemas catch typos and dangerous numbers before anything reaches the API server.

Subcharts may ship their own `values.schema.json`. With **`helm lint . --with-subcharts`**, Helm validates each vendored chart too.

### Extended schema patterns

JSON Schema can express more than integer minima:

| Goal | Schema technique |
|---|---|
| Require a key when another is set | `dependencies` between properties or `if`/`then` (draft-07) |
| Allow only known keys | `"additionalProperties": false` on objects |
| Constrain strings | `"pattern"`, `"enum"`, `"minLength"` |
| Document fields | `"description"` on each property (shown in some IDE integrations) |
| Nested subchart blocks | Mirror the values tree: `child`, `cache`, `tags` |

Example fragment that rejects unknown top-level keys and requires `child` when the chart installs:

```json
{
  "$schema": "https://json-schema.org/draft-07/schema#",
  "type": "object",
  "additionalProperties": false,
  "properties": {
    "child": {
      "type": "object",
      "additionalProperties": false,
      "properties": {
        "replicaCount": {
          "type": "integer",
          "minimum": 1,
          "maximum": 5,
          "description": "Child Deployment size for this release"
        }
      },
      "required": ["replicaCount"]
    },
    "cache": {
      "type": "object",
      "properties": {
        "enabled": { "type": "boolean" }
      }
    },
    "tags": {
      "type": "object",
      "additionalProperties": { "type": "boolean" }
    }
  },
  "required": ["child"]
}
```

With `additionalProperties: false`, `helm template demo . --set rogue.key=1` fails lint or template because `rogue` is not in the schema. That catches `--set` typos in CI.

Conditional requirements using `if`/`then` (still draft-07) can express "when `cache.enabled` is true, `cache.redisUrl` must be a non-empty string". Keep schemas readable: deep nesting is hard to review in pull requests.

## Try it: umbrella chart lab

Create a working directory. The layout below matches what we used for the verified commands.

### 1. Child chart `child/`

`child/Chart.yaml`:

```yaml
apiVersion: v2
name: child
description: Demo subchart for lesson 58
type: application
version: 0.2.1
appVersion: "1.0"
```

`child/values.yaml`:

```yaml
replicaCount: 1
```

`child/templates/deployment.yaml`:

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ .Release.Name }}-child
spec:
  replicas: {{ .Values.replicaCount }}
  selector:
    matchLabels:
      app: child
  template:
    metadata:
      labels:
        app: child
    spec:
      containers:
        - name: app
          image: busybox:1.36
          command: ["sh", "-c", "sleep 3600"]
```

### 2. Parent chart `umbrella/`

`umbrella/Chart.yaml` (child only for the first install pass):

```yaml
apiVersion: v2
name: umbrella
description: Umbrella chart with dependencies for lesson 58
type: application
version: 1.4.0
appVersion: "1.0"
dependencies:
  - name: child
    version: "0.2.x"
    repository: "file://../child"
```

`umbrella/values.yaml`:

```yaml
child:
  replicaCount: 2
```

`umbrella/values.schema.json` (start with the smaller schema; extend later):

```json
{
  "$schema": "https://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "child": {
      "type": "object",
      "properties": {
        "replicaCount": { "type": "integer", "minimum": 1, "maximum": 5 }
      },
      "required": ["replicaCount"]
    }
  },
  "required": ["child"]
}
```

`umbrella/templates/pre-install.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}-pre
  annotations:
    helm.sh/hook: pre-install
    helm.sh/hook-weight: "-5"
    helm.sh/hook-delete-policy: hook-succeeded
data:
  phase: pre-install
```

`umbrella/templates/post-install.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ .Release.Name }}-post
  annotations:
    helm.sh/hook: post-install
    helm.sh/hook-weight: "0"
    helm.sh/hook-delete-policy: hook-succeeded
data:
  phase: post-install
```

`umbrella/templates/tests/test-connection.yaml`:

```yaml
apiVersion: v1
kind: Pod
metadata:
  name: "{{ .Release.Name }}-test"
  annotations:
    helm.sh/hook: test
spec:
  restartPolicy: Never
  containers:
    - name: wget
      image: busybox:1.36
      command: ['sh', '-c', 'echo helm test ok']
```

### 3. Vendor dependencies and lint

```bash rail=dep-update
cd umbrella
helm dependency update
```

```text
Saving 1 charts
Deleting outdated charts
```

`charts/child-0.2.1.tgz` and `Chart.lock` should exist. Open `Chart.lock` and confirm the resolved version is `0.2.1`.

```bash rail=helm-lint
helm lint .
```

```text
==> Linting .
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
```

Lint subcharts too when you change a dependency:

```bash rail=helm-lint-subcharts
helm lint . --with-subcharts
```

```text
==> Linting .
[INFO] Chart.yaml: icon is recommended

==> Linting charts/child-0.2.1.tgz
[INFO] Chart.yaml: icon is recommended

2 chart(s) linted, 0 chart(s) failed
```

Package to confirm the archive is self-contained (optional but matches part 59):

```bash rail=helm-package
helm package .
```

```text
Successfully packaged chart and saved it to: umbrella-1.4.0.tgz
```

### 4. Render and read the merge

```bash rail=helm-template
helm template demo .
```

```text
---
# Source: umbrella/charts/child/templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: demo-child
spec:
  replicas: 2
...
---
# Source: umbrella/templates/post-install.yaml
...
  annotations:
    helm.sh/hook: post-install
    helm.sh/hook-weight: "0"
...
---
# Source: umbrella/templates/pre-install.yaml
...
  annotations:
    helm.sh/hook: pre-install
    helm.sh/hook-weight: "-5"
...
---
# Source: umbrella/templates/tests/test-connection.yaml
...
  annotations:
    helm.sh/hook: test
```

The child Deployment name uses the release name `demo`. Replicas are **2** from parent values, not the child default of 1.

### 5. Schema rejection

```bash rail=schema-fail-template
helm template bad . --set child.replicaCount=99
```

```text
Error: values don't meet the specifications of the schema(s) in the following chart(s):
umbrella:
- child.replicaCount: Must be less than or equal to 5
```

```bash rail=schema-fail-lint
helm lint . -f /dev/stdin <<'EOF'
child:
  replicaCount: 0
EOF
```

```text
[ERROR] values.yaml: - child.replicaCount: Must be greater than or equal to 1
...
Error: 1 chart(s) linted, 1 chart(s) failed
```

### 6. Add the optional cache subchart

Create `cache/Chart.yaml` with `version: 0.1.0` and `cache/templates/cm.yaml` that emits a ConfigMap named `{{ .Release.Name }}-cache`. Append the cache dependency with `condition` and `tags` as shown in the **condition and tags** section. Bump the parent patch version if you repackage for real.

Run `helm dependency update` again. With `cache.enabled: false`, `helm template demo .` should match the earlier output (no cache). Flip `cache.enabled` and the tag map to see the cache manifest appear or disappear.

## Try it on your cluster: install, hooks, and helm test

These steps assume the **kind** cluster from part 3, namespace **`k8s-from-zero`**, and images already available on the node (busybox was used in earlier lessons). We did not run them in the 1 Dec 2026 verification environment; follow them on your machine and compare with the transcript shapes below.

### 1. Confirm context

```bash rail=kubectl-context
kubectl config current-context
kubectl get nodes
```

You should see your kind control plane `Ready`.

### 2. Install or upgrade the release

From `umbrella/`:

```bash rail=helm-install
helm upgrade --install demo . -n k8s-from-zero --create-namespace --wait --timeout 5m
```

```text
Release "demo" does not exist. Installing it now.
...
STATUS: deployed
```

`--wait` asks Helm to wait for Deployments and hook completion. On a slow cluster, raise `--timeout`.

### 3. Inspect hook and workload objects

```bash rail=helm-status
helm status demo -n k8s-from-zero
kubectl get deploy,cm -n k8s-from-zero -l 'app in (child)' -o wide
kubectl get cm -n k8s-from-zero | grep demo
```

After a successful install with `hook-succeeded`, pre and post hook ConfigMaps may already be deleted. If you temporarily remove `hook-delete-policy` for debugging, you would see `demo-pre` and `demo-post`. The child Deployment `demo-child` should show **2** ready replicas.

```bash rail=kubectl-rollout
kubectl -n k8s-from-zero rollout status deployment/demo-child --timeout=120s
```

```text
deployment "demo-child" successfully rolled out
```

### 4. Run chart tests

```bash rail=helm-test
helm test demo -n k8s-from-zero --logs
```

```text
NAME: demo
LAST DEPLOYED: ...
NAMESPACE: k8s-from-zero
STATUS: deployed
TEST SUITE:     demo-test
Last Started:   ...
Last Completed: ...
Phase:          Succeeded
```

The test Pod logs should include `helm test ok`. List completed test pods if you need the object name:

```bash rail=kubectl-test-pods
kubectl get pods -n k8s-from-zero -l 'helm.sh/hook=test'
```

### 5. Deliberate test failure (optional)

Change the test command to `exit 1`, run `helm upgrade` again, then:

```bash rail=helm-test-fail
helm test demo -n k8s-from-zero --logs
```

Helm should report **Failed** and print container logs. Restore the passing command before you commit.

### 6. History and cleanup

```bash rail=helm-history
helm history demo -n k8s-from-zero
```

```bash rail=helm-uninstall
helm uninstall demo -n k8s-from-zero
```

```text
release "demo" uninstalled
```

If uninstall hangs, check for hook Jobs still running (`kubectl get jobs -n k8s-from-zero`).

### 7. Wire chart tests into a CI job shape

You do not need a full chart-testing installation to copy the pattern. After `helm upgrade --install` in a throwaway namespace, run `helm test` with the same release name and fail the job on non-zero exit. Pair that with the offline gates from this lesson: `helm lint . --with-subcharts`, `helm template` using your production values file, and a schema check via intentional bad `--set` in a negative test script. That ordering catches template typos before anything talks to the API server, then catches runtime wiring only once per environment. Keep test Pods short-lived and avoid hitting production Services from hooks; tests should default to in-cluster DNS names scoped to the release.

On upgrade-heavy pipelines, add one `helm template` diff between the previous pinned chart version and the candidate commit so hook-only changes show up before merge. Release engineers often miss a new `pre-upgrade` Job until it blocks production; rendering both revisions locally takes seconds. Store the production values file beside the pipeline definition so every lint job merges the same keys Helm sees on install night.

## When it goes wrong

- **`Error: found in Chart.yaml, but missing in charts/ directory`**. You listed a dependency but never ran `helm dependency update`. Run it from the parent chart directory and commit the vendored `.tgz` if your repo policy requires reproducible builds.
- **Subchart values seem ignored**. Parent values must sit under the dependency **name** (`child:`), not at the top level of the parent chart unless you used `import-values` or subcharts export defaults.
- **Optional chart never appears**. Check both `condition` and every `tags` entry on that dependency. `cache.enabled=true` with `tags.observability=false` still skips the chart.
- **Optional chart appears when you expected it off**. A true condition with no `tags` block still installs. An empty `tags:` default may be interpreted differently than `false`; set booleans explicitly in environment values files.
- **Hooks never appear or run in the wrong order**. Check annotation keys (`helm.sh/hook`, not a typo), phase names, and weights. Compare with `helm template` before install.
- **Release failed but Pods look fine**. A post-install hook or test may have failed earlier. Read `helm status` notes and `kubectl get events -n k8s-from-zero`.
- **`helm test` fails immediately**. The release name or namespace is wrong, install did not finish, or the test command exits non-zero. `helm list -n <ns>` and `kubectl get pods -n <ns>` first.
- **`helm test` says no tests**. No manifest has `helm.sh/hook: test`, or files live outside `templates/tests/`.
- **Schema passes locally but fails in CI**. CI may pass extra `-f` files or `--set` flags. Lint in CI with the same values files you use for install.
- **`additionalProperties: false` breaks valid config**. Every legitimate values key must appear in the schema. Add new keys when you add features.
- **`Chart.lock` out of date after a friend bumped child`**. Their branch resolves `0.2.2` while you still have `0.2.1` in `charts/`. Run `helm dependency update` and commit the refreshed lock and archives together.

## Cheat sheet

| Task | Command or file | Note |
|---|---|---|
| Declare a subchart | `dependencies` in parent `Chart.yaml` | semver constraint + repository URL |
| Pin resolved deps | `Chart.lock` | commit for reproducible builds |
| Vendor subcharts | `helm dependency update` | writes `charts/*.tgz` |
| Skip a subchart | `condition` + values boolean | evaluated on parent values |
| Skip a tag group | `tags` on dependency + `tags:` map | all listed tags must be true |
| Pass values to a subchart | parent `values.yaml` under dependency name | e.g. `child.replicaCount` |
| Lint chart | `helm lint .` | add `--with-subcharts` |
| Reject bad values | `values.schema.json` | JSON Schema beside `values.yaml` |
| Pre/post install work | `helm.sh/hook` annotations | use `hook-weight` for order |
| Delete hook after success | `helm.sh/hook-delete-policy: hook-succeeded` | keeps the cluster tidy |
| Chart test Pod | `templates/tests/*.yaml` with `hook: test` | not installed until `helm test` |
| Run tests | `helm test <release> -n <ns> --logs` | needs a live release |
| Install with wait | `helm upgrade --install ... --wait` | waits for hooks and Deployments |
| Render offline | `helm template <release> .` | hooks and tests appear in output |

## Recap

- Parent charts list **dependencies** in `Chart.yaml`; **`helm dependency update`** vendors them under `charts/` and writes **`Chart.lock`**.
- Subchart values are nested under the dependency name in the parent **`values.yaml`**; inspect merges with **`helm template --show-only`**.
- **`condition`** and **`tags`** let umbrella charts omit whole subcharts without forking templates.
- **Hooks** run in phases; **`hook-weight`** orders them; policies control whether hook objects survive.
- Failed hooks can leave workloads running while the release status is **failed**; read **`helm status`** before you assume success.
- **`helm test`** runs manifests in `templates/tests/` annotated as test hooks.
- **`helm lint`** and **`values.schema.json`** catch chart and values errors before install; **`additionalProperties`** and **`if`/`then`** tighten CI gates.

*Command explanations in this lesson adapt the [Helm documentation](https://helm.sh/docs/) and the [Kubernetes documentation](https://kubernetes.io/docs/) where cluster commands apply. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*

```rail
id: "dep-update"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "dependency"
        text: "The command group for chart dependencies."
      - token: "update"
        text: "Rebuild the charts/ directory from Chart.yaml dependencies and refresh Chart.lock."
```

```rail
id: "helm-lint"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "lint"
        text: "Run static checks on Chart.yaml, values, templates, and values.schema.json."
      - token: "."
        text: "The chart directory to lint, here the umbrella chart."
```

```rail
id: "helm-lint-subcharts"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "lint"
        text: "Run static checks on Chart.yaml, values, templates, and values.schema.json."
      - token: "."
        text: "The umbrella chart directory."
      - token: "--with-subcharts"
        text: "Also lint each vendored dependency archive under charts/."
```

```rail
id: "helm-package"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "package"
        text: "Archive the chart directory into a versioned .tgz file for publishing or CI."
      - token: "."
        text: "Package the umbrella chart in the current directory."
```

```rail
id: "helm-template"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "template"
        text: "Render templates locally and print YAML to stdout without contacting a cluster."
      - token: "demo"
        text: "The release name used in object names and labels."
      - token: "."
        text: "The chart path to render."
```

```rail
id: "helm-template-show-only"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "template"
        text: "Render templates locally without a cluster."
      - token: "demo"
        text: "Release name for rendered object names."
      - token: "."
        text: "The umbrella chart path."
      - token: "--show-only"
        text: "Render only the named template file instead of the full chart."
      - token: "charts/child/templates/deployment.yaml"
        text: "The child Deployment template inside the vendored subchart."
```

```rail
id: "schema-fail-template"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "template"
        text: "Render templates locally; schema validation runs before rendering."
      - token: "bad"
        text: "Release name for this render attempt."
      - token: "."
        text: "The umbrella chart path."
      - token: "--set"
        text: "Override a single values key on the command line."
      - token: "child.replicaCount=99"
        text: "Sets replicas above the schema maximum of 5 to trigger failure."
```

```rail
id: "schema-fail-lint"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "lint"
        text: "Validate chart files and merged values."
      - token: "."
        text: "The umbrella chart directory."
      - token: "-f"
        text: "Load extra values from a file; here /dev/stdin for a heredoc."
      - token: "/dev/stdin"
        text: "Standard input; the shell feeds YAML with replicaCount 0."
```

```rail
id: "condition-enable-cache"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "template"
        text: "Render the chart locally to see which subcharts appear."
      - token: "demo"
        text: "Release name."
      - token: "."
        text: "Umbrella chart with optional cache dependency."
      - token: "--set"
        text: "Override values on the command line."
      - token: "cache.enabled=true"
        text: "Sets the condition path so the cache subchart is included."
```

```rail
id: "tags-disable-observability"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "template"
        text: "Render templates to verify tag gating."
      - token: "demo"
        text: "Release name."
      - token: "."
        text: "Umbrella chart path."
      - token: "--set"
        text: "Pass multiple overrides."
      - token: "cache.enabled=true"
        text: "Condition true."
      - token: "tags.observability=false"
        text: "Disables the observability tag so the cache chart is skipped despite enabled=true."
```

```rail
id: "kubectl-context"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "config"
        text: "Subcommands for kubeconfig and current context."
      - token: "current-context"
        text: "Print the active cluster, user, and namespace defaults."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List resources."
      - token: "nodes"
        text: "Show cluster nodes; Ready confirms the control plane is up."
```

```rail
id: "helm-install"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI for packaging and installing charts on Kubernetes."
      - token: "upgrade"
        text: "Upgrade a release or install it if missing."
      - token: "--install"
        text: "Install when the release name does not exist yet."
      - token: "demo"
        text: "Release name in namespace k8s-from-zero."
      - token: "."
        text: "Chart path, the umbrella directory."
      - token: "-n"
        text: "Namespace for the release."
      - token: "k8s-from-zero"
        text: "Namespace used throughout this series."
      - token: "--create-namespace"
        text: "Create the namespace if it is missing."
      - token: "--wait"
        text: "Wait until hooks and main resources reach ready state."
      - token: "--timeout"
        text: "Maximum wait time; 5m here."
      - token: "5m"
        text: "Five minutes before Helm gives up waiting."
```

```rail
id: "helm-status"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI."
      - token: "status"
        text: "Show revision, notes, and last deployment state for a release."
      - token: "demo"
        text: "Release name."
      - token: "-n"
        text: "Namespace scope."
      - token: "k8s-from-zero"
        text: "Series namespace."
```

```rail
id: "kubectl-rollout"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "-n"
        text: "Namespace scope."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "rollout"
        text: "Subcommands for workload rollouts."
      - token: "status"
        text: "Watch until the Deployment finishes or times out."
      - token: "deployment/demo-child"
        text: "Child Deployment installed by the umbrella chart."
      - token: "--timeout=120s"
        text: "Stop waiting after two minutes."
```

```rail
id: "helm-test"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI."
      - token: "test"
        text: "Run chart test hook Pods and report pass or fail from exit codes."
      - token: "demo"
        text: "Release to test."
      - token: "-n"
        text: "Namespace scope."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "--logs"
        text: "Print logs from failed or successful test containers."
```

```rail
id: "kubectl-test-pods"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List resources."
      - token: "pods"
        text: "Pod objects, including completed test hook pods."
      - token: "-n"
        text: "Namespace scope."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "-l"
        text: "Label selector."
      - token: "helm.sh/hook=test"
        text: "Label Helm sets on test hook pods."
```

```rail
id: "helm-test-fail"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI."
      - token: "test"
        text: "Re-run tests after you change the test Pod command to exit 1."
      - token: "demo"
        text: "Release name."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "--logs"
        text: "Show why the test container failed."
```

```rail
id: "kubectl-hooks-pending"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "get"
        text: "List hook pods while an install waits."
      - token: "pods"
        text: "Pod resource type."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "-l"
        text: "Label selector for Helm hook resources."
      - token: "helm.sh/hook"
        text: "Label present on hook pods."
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "kubectl"
        text: "The Kubernetes command-line client."
      - token: "logs"
        text: "Fetch container logs from hook pods."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Series namespace."
      - token: "-l"
        text: "Same hook label selector."
      - token: "helm.sh/hook"
        text: "Targets all hook pods."
      - token: "--tail=30"
        text: "Last thirty log lines per container."
```

```rail
id: "helm-history"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI."
      - token: "history"
        text: "List revision numbers for a release, including failed hook upgrades."
      - token: "demo"
        text: "Release name."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Series namespace."
```

```rail
id: "helm-uninstall"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm CLI."
      - token: "uninstall"
        text: "Remove a release and run delete hooks when present."
      - token: "demo"
        text: "Release name."
      - token: "-n"
        text: "Namespace."
      - token: "k8s-from-zero"
        text: "Series namespace."
```
