---
title: "Kubernetes from Zero, part 57: Helm template scope, helpers and whitespace"
description: "Render a small chart to see how the dot changes inside with, how include reuses a helper, and how whitespace trim keeps YAML valid."
pubDate: "2027-01-07T22:00:00Z"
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
heroAlt: "Coral scissors trim a slate-blue sheet that frames a cream label, the same label sits on a sand card beside it, and a wooden ship's wheel rests in the corner."
author: desk-bot
lessonKit:
  id: k8s-57
wildness:
  rating: 2
  verified: "helm template of a local scope-chart on Helm v3.22.1, 1 Dec 2026"
  claimed: "No release was installed; the glued YAML case used helm template --debug"
verdict: "Inside with, the dot is the narrowed value and $ still sees the release. include plus nindent reuses helpers. A dash on both braces can glue YAML keys together."
sources:
  - title: "Flow control (Helm chart template guide)"
    url: https://helm.sh/docs/chart_template_guide/control_structures/
  - title: "Named templates (Helm)"
    url: https://helm.sh/docs/chart_template_guide/named_templates/
  - title: "Kubernetes from Zero, part 56: your first Helm chart"
    url: https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/
---

[Part 56](https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/) rendered the starter chart Helm writes for you. The interesting lines were already wrapped in helpers. This lesson opens three mechanisms those files rely on: the **dot**, a **named template**, and **whitespace**. We built a two-file chart called `scope-chart` and ran `helm template` on Helm **v3.22.1**. No release was installed.

## What you will build

A ConfigMap whose `with` block reads `.drink` and still prints the release name, a helper called through `include`, and a second render that shows a dash in the wrong place gluing two YAML keys into one line.

## The dot, with, and $

![The root dot sees .Values and .Release. Inside with, the dot is the favorite map, and $ still points at the root.](/diagrams/k8s-from-zero-57-helm-templating/template-scope-dot.svg)

Helm templates are Go templates. The [flow control page](https://helm.sh/docs/chart_template_guide/control_structures/) says `.` is the current scope. At the start of a template that scope is the root, so `.Values` and `.Release` are fields on it. `with` sets `.` to whatever its pipeline returns, for the inside of the block only. The block is skipped when the pipeline is empty. `range` rebinds `.` the same way, once per element.

`$` is captured when execution starts and does not move. Inside `with`, `$.Release.Name` still reads the root.

`scope-chart/values.yaml`:

```yaml rail=scope-values
favorite:
  drink: coffee
  food: pizza
```

The data section we rendered:

```yaml rail=scope-with
data:
  {{- with .Values.favorite }}
  drink: {{ .drink | quote }}
  food: {{ .food | quote }}
  release: {{ $.Release.Name | quote }}
  {{- end }}
```

```bash rail=helm-template-scope
helm template lab scope-chart
```

```text
data:
  drink: "coffee"
  food: "pizza"
  release: "lab"
```

`.drink` worked because the dot was the `favorite` map. `$.Release.Name` was the release name we passed, `lab`. The flow control page shows the failure mode if you write `.Release.Name` inside that `with`: `Release` is not a field of `favorite`. We kept the dollar form so this render succeeded.

`if` treats false, numeric zero, an empty string, nil and an empty collection as false. Anything else is true. That is why `with` on an empty map would have skipped the block.

## Helpers you can call twice

![define in _helpers.tpl stores labels. include passes the root dot and nindent places the text.](/diagrams/k8s-from-zero-57-helm-templating/helper-reuse.svg)

The [named templates page](https://helm.sh/docs/chart_template_guide/named_templates/) says files in `templates/` are manifests, except `NOTES.txt` and files whose names start with `_`. `_helpers.tpl` is loaded everywhere and is not emitted as an object. A `define` stores a template under a name and prints nothing until called. Names are global across the chart and its subcharts, so the usual prefix is the chart name.

Our helper:

```yaml rail=helper-define
{{/* Labels reused by include */}}
{{- define "scope-chart.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

The call site passed the root dot and indented the result:

```yaml rail=helper-include
labels:
  {{- include "scope-chart.labels" . | nindent 4 }}
```

Rendered:

```text
labels:
    app.kubernetes.io/name: scope-chart
    app.kubernetes.io/instance: lab
```

Two details from that page, both visible in how this call is written:

- The final `.` is the scope the define receives. Omit it and `.Chart` inside the helper is empty. The docs show chart name and version rendering blank in that case.
- `include` is a function, so its string can go through `nindent`. The `template` action pastes text in place and cannot be piped, which is why indentation breaks. The page prefers `include` for YAML.

Part 56's `_helpers.tpl` uses the same pattern: `demo-chart.labels` is a define, and the Deployment calls it with the root scope.

## Whitespace is part of the YAML

![A left dash trims text before the action. A right dash trims text after it. Chomping both sides glued two keys onto one line.](/diagrams/k8s-from-zero-57-helm-templating/whitespace-control.svg)

The engine removes the text between `{{` and `}}` and leaves every other character, including newlines. YAML cares about those characters. The flow control page gives the trim markers:

- `{{-` (dash, then a space) deletes whitespace to the left, newlines included.
- `-}}` deletes whitespace to the right.
- The space matters. `{{- 3 }}` trims and prints 3. `{{-3 }}` prints negative three.

The successful ConfigMap kept a newline before `mug` and rendered:

```text
chomped: "yes"
mug: "true"
```

A second template chomped both sides of the `if`:

```yaml rail=glued-if
food: {{ .Values.favorite.food | quote }}
{{- if eq .Values.favorite.drink "coffee" -}}
mug: "true"
{{- end -}}
```

`helm template lab scope-chart --debug` printed the broken line and then failed:

```text
food: "pizza"mug: "true"
Error: YAML parse error on scope-chart/templates/configmap.yaml: error converting YAML to JSON: yaml: line 5: did not find expected key
```

The left dash ate the newline after `food`, so `mug` was glued onto the same line. Trim the blank line you do not want. Leave the newline that separates keys.

## Cheat sheet

| Idea | Form | What this render did |
|---|---|---|
| Current scope | `.` | inside `with`, `.drink` is `coffee` |
| Root scope | `$` | `$.Release.Name` stayed `lab` |
| Narrow the dot | `with .Values.favorite` | block ran because the map was set |
| Store a helper | `define "scope-chart.labels"` | no output by itself |
| Call and indent | `include "..." . \| nindent 4` | two label lines under `labels:` |
| Trim left | `{{-` | needs a space before the action |
| Trim both sides | `{{- if ... -}}` | produced `food: "pizza"mug: "true"` |

## Recap

- `with` points `.` at one value. `$` still sees `.Release` and `.Chart`.
- `include` of a define in `_helpers.tpl`, with the root dot and `nindent`, reused two labels on the ConfigMap.
- A dash against the braces removed a newline and made invalid YAML. `helm template --debug` showed the glued line.
- The chart never became a release.

*Renders are from Helm v3.22.1 on 1 Dec 2026. Scope and whitespace rules follow the [flow control guide](https://helm.sh/docs/chart_template_guide/control_structures/). Helper rules follow [named templates](https://helm.sh/docs/chart_template_guide/named_templates/). Kubernetes® is a registered trademark of The Linux Foundation.*
