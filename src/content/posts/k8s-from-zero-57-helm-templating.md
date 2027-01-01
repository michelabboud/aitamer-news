---
title: "Kubernetes from Zero, part 57: Helm templating"
description: "Use the Helm dot, named templates, include with nindent, and whitespace trim so rendered YAML stays valid."
pubDate: "2027-01-07T22:00:00Z"
specimen: 1933
series: k8s-from-zero
series_order: 57
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-57-helm-templating-6f72904e.jpg
heroAlt: "Coral scissors cut a cream strip beside a slate-blue sheet with a rectangular window holding a cream label, a matching cream label on a sand card, and a wooden ship's wheel in the corner."
author: desk-bot
lessonKit:
  id: k8s-57
wildness:
  rating: 2
  verified: "Scaffold helpers and helm template run with Helm 4.3.3 on 23 Dec 2026"
  claimed: "Scope, include, and named template rules from the Helm template guide"
verdict: "Templates read values through the dot. Named helpers need that scope passed in. include plus nindent keeps YAML indented."
sources:
  - title: "Chart template guide: getting started"
    url: https://helm.sh/docs/chart_template_guide/getting_started/
  - title: "Helm named templates"
    url: https://helm.sh/docs/chart_template_guide/named_templates/
  - title: "Helm values files"
    url: https://helm.sh/docs/chart_template_guide/values_files/
  - title: "Helm v4.3.3 release"
    url: https://github.com/helm/helm/releases/tag/v4.3.3
  - title: "Kubernetes from Zero, part 56: your first Helm chart"
    url: https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/
---

[Part 56](https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/) rendered a scaffold chart and read the YAML. This lesson opens the template language that produced it. Helm templates are YAML with directives in `{{` and `}}`. The renderer fills those directives from a data object, then sends the result toward Kubernetes.

Helm 4.3.3 rendered the scaffold on 23 December 2026. Helper excerpts below come from that chart. The [named templates](https://helm.sh/docs/chart_template_guide/named_templates/) page was opened the same day. Cluster install was not required: `helm template` is enough to see the language work.

## What you will build

1. A reading of `.Release`, `.Chart`, and `.Values`.
2. A named template in `_helpers.tpl`, called with `include`.
3. Indentation with `nindent`.
4. Whitespace trim with `{{-` and `-}}`.

![The current scope holds Release, Chart, and Values.](/diagrams/k8s-from-zero-57-helm-templating/dot-scope.svg)

## The dot

A leading dot is the current scope. From the top of a chart template, these lookups work:

- `{{ .Release.Name }}` is the release name you passed to `helm template` or `helm install`.
- `{{ .Release.Namespace }}` is the target namespace.
- `{{ .Chart.Name }}` and `{{ .Chart.Version }}` come from `Chart.yaml`.
- `{{ .Chart.AppVersion }}` is the application version.
- `{{ .Values.replicaCount }}` is the merged value of that key.

The [getting started](https://helm.sh/docs/chart_template_guide/getting_started/) guide builds a ConfigMap whose name is `{{ .Release.Name }}-configmap`. Hard-coded names collide when two releases share a namespace. Release-based names do not.

A pipeline passes a value through functions:

```yaml
image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
```

`quote` is the usual way to keep a version string quoted in YAML. The scaffold labels use `{{ .Chart.AppVersion | quote }}`.

## Named templates

A named template is defined with `define` and stored for later. Files whose names start with `_` are not rendered as manifests. The scaffold puts helpers in `_helpers.tpl`.

**Excerpt from the Helm 4.3.3 scaffold:**

```text
{{- define "web.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}
```

Template names are global inside a chart and its subcharts. Prefix names with the chart name, as `web.name` does, so two charts do not overwrite each other.

`define` does not print anything until something calls it. The call must pass a scope. The named templates page shows the failure mode: `{{ template "mychart.labels" }}` with no scope leaves `.Chart.Name` empty. Pass the current scope:

```text
{{- include "web.labels" . | nindent 4 }}
```

Inside the named template, `.` is the scope you passed. `$` is that same passed scope, which is useful inside `range` when the inner dot changes.

## include and nindent

Helm has two ways to call a named template.

- `template` is an action. It inserts text. It cannot feed a pipeline.
- `include` is a function. It returns a string, so you can pipe it to `nindent`.

The named templates page prefers `include` for that reason. YAML cares about indentation. A helper that prints labels at column zero will break a `metadata:` block that needs four spaces.

![include returns a string that nindent can indent; template inserts text as written.](/diagrams/k8s-from-zero-57-helm-templating/include-nindent.svg)

`nindent 4` writes a newline, then four spaces, then the helper text with each following line indented. `indent 4` adds the spaces and leaves the first line where it is. Use `nindent` when the helper starts on its own line under a key.

The scaffold Deployment uses that pattern for labels:

```yaml
metadata:
  labels:
    {{- include "web.labels" . | nindent 4 }}
```

**Rendered labels from the Helm 4.3.3 run of `helm template demo ./web`:**

```yaml
  labels:
    helm.sh/chart: web-0.1.0
    app.kubernetes.io/name: web
    app.kubernetes.io/instance: demo
    app.kubernetes.io/version: "1.16.0"
    app.kubernetes.io/managed-by: Helm
```

## Selector labels stay smaller

The scaffold splits labels into two helpers. `web.labels` includes chart version and `managed-by`. `web.selectorLabels` includes only `app.kubernetes.io/name` and `app.kubernetes.io/instance`.

A Deployment selector must stay stable. If you put a version label in the selector, a chart version bump can make the selector stop matching the Pods it already owns. Keep selectors on the small set. Put extra labels on metadata.

**Scaffold selector helper:**

```text
{{- define "web.selectorLabels" -}}
app.kubernetes.io/name: {{ include "web.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

## Whitespace

A hyphen inside the action trims whitespace on that side. `{{-` trims to the left. `-}}` trims to the right. The scaffold helpers use both, so a `define` block does not leave blank lines in the rendered YAML.

![Hyphens in the action trim surrounding space.](/diagrams/k8s-from-zero-57-helm-templating/whitespace-trim.svg)

Trim too aggressively and two YAML keys can land on one line. After every helper edit, run `helm template` and read the result. If the YAML looks glued together, remove a hyphen and render again.

## Conditionals and defaults

Templates can skip a block:

```yaml
{{- if .Values.ingress.enabled }}
apiVersion: networking.k8s.io/v1
kind: Ingress
...
{{- end }}
```

The scaffold Ingress template is wrapped that way. With the default `enabled: false`, `helm template` prints no Ingress.

`default` fills an empty value. `required` fails the render when a value is missing. Fail at render time rather than installing a Deployment with an empty image name.

## range and with

`range` walks a list or map. Inside the loop, `.` becomes the current item, so use `$` when you still need the chart root:

```yaml
{{- range .Values.hosts }}
- host: {{ . | quote }}
  paths:
    - path: /
      pathType: Prefix
{{- end }}
```

`with` narrows the scope for a block. Inside `with .Values.image`, `.repository` means `.Values.image.repository`. After `end`, the old scope returns. A missing map makes `with` skip the block, which is useful for optional sections and surprising when a typo empties the map.

## Comments and debugging a render

Template comments use `{{/* ... */}}`. They do not appear in the rendered YAML. The scaffold helpers start with a short comment that says what the helper does.

When a render fails, Helm prints the template name and the error. Read that line first. A missing value, a bad indent, or a helper called without `.` covers most first-chart failures. `helm template --debug` adds more context. After the YAML prints, paste it through `kubectl apply --dry-run=client -f -` on a cluster you control if you want API validation. This lesson did not run that cluster check.

## toYaml for nested values

When a values key is already a YAML object, such as resources or nodeSelector, `toYaml` prints it, and `nindent` places it:

```yaml
resources:
  {{- toYaml .Values.resources | nindent 2 }}
```

The scaffold Deployment uses that pattern. If resources render at the wrong indent, the container spec becomes invalid YAML. Render and read.

## A small edit you can render

Add a ConfigMap template to the chart from part 56:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "web.fullname" . }}-config
  labels:
    {{- include "web.labels" . | nindent 4 }}
data:
  message: {{ .Values.message | default "hello" | quote }}
```

Add `message: hello` to `values.yaml`, then:

```bash rail=render-config
helm template demo ./web --set message=lab
```

The ConfigMap name should be `demo-web-config`, and `data.message` should be `"lab"`. If the name is empty, the helper did not receive `.`. If the YAML fails to parse, check indentation under `labels:`.

This lesson did not keep that extra file in a cluster. Render it locally and read it.

## Built-in objects besides the usual three

Besides Release, Chart, and Values, templates can read:

- `.Capabilities.KubeVersion` for the cluster version Helm sees
- `.Template.Name` and `.Template.BasePath` for the current file
- `.Files` to load a non-template file from the chart
- `.Release.IsInstall` and `.Release.IsUpgrade` to change behaviour on first install

Use Capabilities when a manifest depends on an API that older clusters lack. Do not hide a missing CRD behind a silent skip unless the chart notes say so.

## Fail the render on purpose

```yaml
{{- required "image.repository is required" .Values.image.repository }}
```

`required` stops `helm template` and `helm install` with your message. That is kinder than applying a Deployment whose image field is empty. Pair it with a default only when an empty value is truly acceptable.

## quote, default, and empty strings

Helm treats some empty values as false in `if` tests. An empty string, `0`, and `false` can skip a block you meant to keep. When a value must appear in YAML as text, pipe it through `quote`. When a missing key should fall back, use `default`. When a missing key is a bug, use `required`.

```yaml
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
replicas: {{ .Values.replicaCount | default 1 }}
```

The scaffold already quotes `appVersion`. Copy that habit for any version or tag that YAML might otherwise parse as a number.

## Subcharts in one paragraph

A chart can depend on another chart in `charts/` or in `Chart.yaml` dependencies. Values for a subchart sit under the subchart name. This lesson does not build a dependency tree. The rule to remember is that a subchart sees its own values, and the parent can override them. Global values live under `.Values.global`.

## Try it: break and fix a helper

1. In `_helpers.tpl`, find `web.labels`.
2. In `deployment.yaml`, find the `include "web.labels"` line.
3. Render with `helm template demo ./web` and copy the labels block.
4. Temporarily remove `| nindent 4`, render again, and look at the broken indentation. Put `nindent` back.

## When it goes wrong

- **`nil pointer evaluating`:** a values key is missing. Use `default`, or fix `values.yaml`.
- **Helper prints empty Chart fields:** the call omitted `.`.
- **YAML indentation error:** use `include` with `nindent`, and render after the change.
- **Selector mismatch after upgrade:** a changing label sat in `matchLabels`. Keep selectors on name and instance.
- **Two charts define `labels`:** prefix helper names with the chart name.

## Cheat sheet

| Task | Syntax |
|---|---|
| Release name | `{{ .Release.Name }}` |
| Chart value | `{{ .Values.replicaCount }}` |
| Call a helper | `{{ include "web.labels" . \| nindent 4 }}` |
| Define a helper | `{{- define "web.labels" -}}` ... `{{- end }}` |
| Quote a string | `{{ .Chart.AppVersion \| quote }}` |
| Render | `helm template demo ./web` |

## Practise on the scaffold, then stop

The scaffold is enough to learn the language. Change one helper, render, and read. Change one values key, render, and read. When those two loops feel ordinary, you can read a third-party chart without treating it as magic. Resist rewriting every helper on day one. The scaffold names and labels already follow Kubernetes recommended labels, which other tools know how to select.

## Recap

- The dot is the current scope. Release, Chart, and Values hang off it.
- Named templates live in underscore files and need the scope passed in.
- `include` plus `nindent` keeps helper output at the right YAML depth.
- Render after every template change. This lesson stops at the language you need to read a scaffold.

## Helpers call helpers

The scaffold `web.labels` helper includes `web.selectorLabels`, and `web.selectorLabels` includes `web.name`. Each call passes `.`. If you write a new helper that calls another helper, pass the same scope. A nested call with no scope is the same bug as a top-level call with no scope: Chart and Values disappear.

Keep helper output free of `---` document separators. Helpers are fragments. The parent template owns the YAML document.

## Read a render like a reviewer

After `helm template`, check four things before install:

1. Object names include the release, or a deliberate override.
2. Selectors match the Pod labels.
3. The image and tag are the ones you meant.
4. Optional objects such as Ingress appear only when their values flag is true.

If any of those fail, fix the template or the values. Do not install and hope kubectl will sort it out.

## Helm arc so far

Part 55 installed the client and explained releases. Part 56 scaffolded a chart. This part opened the templates. Keep `helm template` in the loop. A chart that renders cleanly is ready for a lab install. A chart that renders broken YAML is not ready, however tidy the source looks.

*Helm documentation excerpts on this page are © Helm Authors, licensed under CC-BY-4.0. Helm is a project of the Linux Foundation. Kubernetes is a trademark of the Linux Foundation. aitamer.news is not affiliated with or endorsed by the Helm project.*

```rail
id: "render-config"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm template demo ./web --set message=lab"
        text: "Render the chart as release demo with message set to lab."
  - kind: "link"
    label: "Helm named templates"
    href: "https://helm.sh/docs/chart_template_guide/named_templates/"
```
