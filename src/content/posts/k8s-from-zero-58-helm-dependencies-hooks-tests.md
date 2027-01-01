---
title: "Kubernetes from Zero, part 58: Helm dependencies, hooks, tests and schemas"
description: "Add subcharts, lifecycle hooks, helm test and values.schema.json so a chart can depend, wait, and reject bad values."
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
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-58-helm-dependencies-hooks-tests-5ad7b3bb.jpg
heroAlt: "Three nested paper trays in navy, rust and cream sit under a kraft paper fan, with a slate ship's wheel at the lower right on a navy paper ground."
author: desk-bot
lessonKit:
  id: k8s-58
wildness:
  rating: 2
  verified: "Helm 4.3.3 local lab and helm install ran on kind v0.33.0 on 1 Jan 2027"
  claimed: "Hook order, test hooks and schema rules from helm.sh pages opened 1 Jan 2027"
verdict: "A parent chart can pull subcharts, wait on hooks, reject bad values with a schema, and prove a release with helm test."
sources:
  - title: "Helm charts"
    url: https://helm.sh/docs/topics/charts/
  - title: "Helm chart hooks"
    url: https://helm.sh/docs/topics/charts_hooks/
  - title: "Helm chart tests"
    url: https://helm.sh/docs/topics/chart_tests/
  - title: "Helm dependency best practices"
    url: https://helm.sh/docs/topics/chart_best_practices/dependencies/
  - title: "Helm v4.3.3 release"
    url: https://github.com/helm/helm/releases/tag/v4.3.3
  - title: "Kubernetes from Zero, part 57: Helm templating"
    url: https://aitamer.news/posts/k8s-from-zero-57-helm-templating/
---

[Part 57](https://aitamer.news/posts/k8s-from-zero-57-helm-templating/) opened the template language: the dot, named helpers, `include` with `nindent`, and whitespace trim. A real chart rarely stops at one Deployment. It often needs a cache, a database, a Job that runs before the rest of the release, a test that proves the Service answers, and a schema that refuses `replicaCount: 0`. This lesson adds those four pieces.

Helm `v4.3.3` ran on 1 January 2027. `helm dependency update`, `helm lint`, `helm template`, a schema failure, and `helm package` ran locally. The same chart then installed on a kind v0.33.0 cluster whose node reported Kubernetes v1.37.0. The [charts](https://helm.sh/docs/topics/charts/), [hooks](https://helm.sh/docs/topics/charts_hooks/), [tests](https://helm.sh/docs/topics/chart_tests/), and [dependency best practices](https://helm.sh/docs/topics/chart_best_practices/dependencies/) pages were opened the same day. Several of those pages still carry a Helm 4 warning, so this lesson sticks to behaviour that Helm 4.3.3 actually ran, plus hook and test rules that the current docs still print.

Reading time is about 20 minutes. The local Helm lab is about 15 minutes. An optional cluster install is separate and needs a working kubeconfig.

## What you will build

1. An umbrella chart `web` that depends on a `cache` subchart.
2. A `pre-install` hook Job with a weight and a delete policy.
3. A `values.schema.json` that rejects `replicaCount: 0`.
4. A reading of the scaffold `helm test` Pod.

![The web chart lists cache as a dependency. helm dependency update stores the archive under charts.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/umbrella-subcharts.svg)

## Chart dependencies

The [charts](https://helm.sh/docs/topics/charts/) page says one chart may depend on any number of other charts. You declare them in `Chart.yaml`, or you drop unpacked charts into `charts/` and manage them by hand.

A dependency entry needs a `name`, a `version`, and usually a `repository`. The repository can be an `https://` URL, an `@repo-name` alias after `helm repo add`, an `oci://` registry, or a `file://` path for a chart that lives next to the parent. The [dependency best practices](https://helm.sh/docs/topics/chart_best_practices/dependencies/) page prefers version ranges such as `~1.2.3` for published charts, and treats `file://` as a special case for a pipeline that assembles charts together.

Create two scaffold charts, then point `web` at `cache`:

```bash
helm create cache
helm create web
```

Add this block to `web/Chart.yaml`:

```yaml
dependencies:
  - name: cache
    version: "0.1.0"
    repository: "file://../cache"
    condition: cache.enabled
```

Add matching values to `web/values.yaml`:

```yaml
cache:
  enabled: true
```

Then fetch the dependency:

```bash
helm dependency update web
```

On 1 January 2027 Helm 4.3.3 printed `Saving 1 charts` and wrote `web/charts/cache-0.1.0.tgz`. `helm dependency build` is the related command that rebuilds from `Chart.lock` when that lock file exists.

Values for a subchart live under the subchart name. `cache.replicaCount` in the parent overrides `replicaCount` in the cache chart. Global values sit under `global` and are visible to every chart in the tree. The charts page notes that a parent global value takes precedence over a subchart global value.

`condition: cache.enabled` lets a consumer turn the subchart off. Tags group several optional subcharts under one switch. An `alias` lets the same chart appear twice under two names.

`helm lint web` reported `1 chart(s) linted, 0 chart(s) failed`, with an info line that an icon is recommended. `helm template demo ./web` rendered both releases' objects: `demo-web` and `demo-cache` ServiceAccounts, Services, and Deployments, plus both test Pods.

## Lifecycle hooks

A hook is a normal template with a `helm.sh/hook` annotation. The [hooks](https://helm.sh/docs/topics/charts_hooks/) page lists `pre-install`, `post-install`, `pre-delete`, `post-delete`, `pre-upgrade`, `post-upgrade`, `pre-rollback`, `post-rollback`, and `test`. The old `crd-install` hook is gone; CRDs belong in `crds/`.

![CRDs install first. pre-install hooks run and wait. Release resources load. post-install hooks run last.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/hook-lifecycle.svg)

For `helm install`, Helm installs CRDs, renders templates, runs `pre-install` hooks, loads the release resources, then runs `post-install` hooks. Hooks of one kind are sorted by weight from low to high, then by kind and name. Weights are strings and may be negative. The docs recommend setting a weight even when the order does not matter.

If the hook resource is a Job or a Pod, Helm waits until it succeeds. A failed hook fails the release. Other kinds are ready once Kubernetes accepts them.

Hook resources are not stored as part of the release. `helm uninstall` does not remove them unless you set `helm.sh/hook-delete-policy`. The default policy is `before-hook-creation`, which deletes the previous hook object before a new one is created. `hook-succeeded` and `hook-failed` delete after those outcomes. A Job TTL is another way to clean up.

A small pre-install Job looks like this:

```yaml
apiVersion: batch/v1
kind: Job
metadata:
  name: "{{ include "web.fullname" . }}-preinstall"
  annotations:
    "helm.sh/hook": pre-install
    "helm.sh/hook-weight": "-5"
    "helm.sh/hook-delete-policy": before-hook-creation,hook-succeeded
spec:
  template:
    spec:
      restartPolicy: Never
      containers:
        - name: wait
          image: busybox:1.37
          command: ["sh", "-c", "echo preinstall"]
```

`helm template demo ./web` included that Job and its three annotations. Subchart hooks also run. A parent chart cannot switch a subchart hook off.

Helm 4 sends hooks through post-renderers together with ordinary templates by default. That change matters when you later pipe `helm template` through Kustomize. Part 60 covers that path.

## Chart tests

The [tests](https://helm.sh/docs/topics/chart_tests/) page says a test is a Pod or Job under `templates/` with `helm.sh/hook: test`. The container must exit 0. `helm.sh/hook: test-success` is still accepted for older charts.

`helm create` already writes `templates/tests/test-connection.yaml`. The scaffold test is a Pod that runs `wget` against the chart Service. After a real install you would run:

```bash
helm install demo ./web
helm test demo
```

Those two commands need a cluster. On 1 January 2027 `helm install demo ./web` created the `demo-web` and `demo-cache` Deployments and both became Ready. The tests page warns that a test run immediately after install can fail while Pods are still starting, and that you should test again once the release is ready. If `helm test` fails, read the test Pod logs before you change the chart.

Tests are hooks, so `helm.sh/hook-weight` and `helm.sh/hook-delete-policy` apply to them too.

## Values schemas

A chart may ship `values.schema.json`. Helm checks the merged values against that JSON Schema before it renders. The charts page shows a draft-07 schema with types, nested objects, and numeric minima.

This lesson used a small schema:

```json
{
  "$schema": "https://json-schema.org/draft-07/schema#",
  "type": "object",
  "properties": {
    "replicaCount": { "type": "integer", "minimum": 1 }
  }
}
```

![Helm checks merged values against values.schema.json before render. helm test runs Pods or Jobs annotated helm.sh/hook test.](/diagrams/k8s-from-zero-58-helm-dependencies-hooks-tests/schema-and-test.svg)

`helm template demo ./web --set replicaCount=0` failed on Helm 4.3.3 with:

```text
Error: values don't meet the specifications of the schema(s) in the following chart(s):
web:
- at '/replicaCount': minimum: got 0, want 1
```

That failure happens before any YAML is printed. A schema is a contract with the chart consumer: bad values stop at the client.

Helm 4.3.3 is a security release. One of the advisories fixed in that version is remote `$ref` fetches from `values.schema.json`. Keep schemas local to the chart. Do not point `$ref` at a URL or a file outside the chart.

## Local lab

Work in an empty directory. You need Helm 4.3.3 on your PATH. `helm version` should report `v4.3.3`.

1. Run `helm create cache` and `helm create web`.
2. Add the `dependencies` block and `cache.enabled` value shown above.
3. Run `helm dependency update web` and confirm `web/charts/cache-0.1.0.tgz` exists.
4. Write `web/values.schema.json` with the replica minimum.
5. Run `helm lint web`, then `helm template demo ./web`.
6. Run `helm template demo ./web --set replicaCount=0` and confirm the schema error.
7. Add the pre-install Job, render again, and find the hook annotations.
8. Run `helm package web` and confirm `web-0.1.0.tgz` appears.

Expected results: lint passes, the template lists both `demo-web` and `demo-cache` objects, the schema command exits 1, and the package command writes a `.tgz`.

If `helm dependency update` cannot find `file://../cache`, check that both chart directories sit side by side and that `version` matches `cache/Chart.yaml`.

## Optional cluster lab

This lab needs a cluster and a kubeconfig. It creates a release named `demo` in the current namespace. Wait until both Deployments are Ready before `helm test`.

Safety: `helm install` creates Deployments, Services, and ServiceAccounts. `helm uninstall demo` removes the release resources. Hook Jobs stay behind unless a delete policy removes them. Delete leftover Jobs yourself.

```bash
helm install demo ./web
helm test demo
helm uninstall demo
```

If `helm test` fails, wait until `kubectl get pods` shows the web and cache Pods Ready, then run `helm test demo` again.

## Chart.lock, library charts, and globals

`helm dependency update` writes `Chart.lock` next to `Chart.yaml`. The lock records the exact versions that were fetched. `helm dependency build` reads that lock and rebuilds `charts/` without resolving ranges again. Commit the lock when a pipeline must reproduce the same subchart archives. Leave `charts/*.tgz` out of git if the pipeline can fetch them, or commit them if the pipeline has no network.

A chart with `type: library` is not installable. It exists to share named templates. An application chart can depend on a library chart and `include` its helpers. The charts page says an application chart can also be used as a library by setting `type: library`; Helm then renders helpers and skips resource objects.

Global values are the shared knobs. A parent `values.yaml` can set:

```yaml
global:
  imageRegistry: registry.example.com
cache:
  enabled: true
  replicaCount: 1
```

Templates in both charts can read `.Values.global.imageRegistry`. If the parent and the subchart both set the same global key, the parent wins. Prefer explicit subchart values for anything that is not truly global. A global image registry is a fair use. A global replica count usually is not.

`import-values` copies a subtree from a subchart into the parent values. Use it when the parent NOTES or a parent template must read a subchart default. Keep the mapping small. A large import hides where a value came from.

## Troubleshooting render and lint

`helm lint` catches missing `Chart.yaml` fields, invalid YAML, and some template errors. It does not prove the chart installs. After lint, always `helm template`.

If `helm template` fails with a nil pointer, a value path is missing. Print the path with a temporary `{{ .Values | toYaml }}` in a debug template, or pass `--debug`. If a subchart object is missing, check `condition` and `tags`. A false condition drops the whole subchart, including its tests.

If two releases collide, names are not using the release name. Part 57 already required `{{ include "web.fullname" . }}` for that reason. Subcharts get their own fullname helpers. Do not hard-code `cache` as a Service name if two parents might install the same subchart in one namespace. Use the alias when you need two copies.

Hook Jobs that reuse a fixed name fail on the second install unless the delete policy removes the old Job. `before-hook-creation` is the default for that reason. If you set only `hook-succeeded`, a failed Job stays and the next install can collide.

Schema errors name the JSON path, as the `replicaCount` failure above did. Fix the values or relax the schema. Do not delete `values.schema.json` to make a bad values file pass.

## What to remember

- Declare subcharts in `dependencies`, fetch them with `helm dependency update`, and pass their values under the subchart name.
- Hooks are annotated templates. Job and Pod hooks block until they succeed. Hook objects are not release resources.
- `helm test` runs resources annotated `helm.sh/hook: test`.
- `values.schema.json` rejects bad values before render. Keep `$ref` targets inside the chart.
