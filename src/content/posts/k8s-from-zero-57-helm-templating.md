---
title: "Kubernetes from Zero, part 57: Helm template scope, helpers and whitespace"
description: "Render scope-chart on Helm v3.22.1: with and the root dollar, include versus template, range, tpl, lookup, and a trim that glues two YAML keys."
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
  verified: "scope-chart renders on Helm v3.22.1, 1 Dec 2026"
  claimed: "No release was installed; glued YAML used helm template --debug"
verdict: "Inside with, the dot is the narrowed value and the root dollar still sees the release. include can be indented. A dash on both braces can glue YAML keys."
sources:
  - title: "Flow control (Helm chart template guide)"
    url: https://helm.sh/docs/chart_template_guide/control_structures/
  - title: "Named templates (Helm)"
    url: https://helm.sh/docs/chart_template_guide/named_templates/
  - title: "Function list (Helm)"
    url: https://helm.sh/docs/chart_template_guide/function_list/
  - title: "Kubernetes from Zero, part 56: your first Helm chart"
    url: https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/
---

[Part 56](https://aitamer.news/posts/k8s-from-zero-56-helm-first-chart/) rendered the starter chart Helm writes for you. The interesting lines were already wrapped in helpers. This lesson opens the mechanisms those files rely on: the **dot**, a **named template**, **whitespace**, and three functions the starter chart barely shows: `range`, `tpl` and `lookup`. We built a chart called `scope-chart` under `/tmp/helm-lab/scope-chart` and ran `helm template` on Helm **v3.22.1**. No release was installed. There is no kubeconfig on this machine.

`helm template` on the whole chart fails, on purpose. `templates/glued.yaml` trims a newline and produces a line Helm's YAML parser rejects. The successful renders below use `--show-only` after that file is out of the way, or they are the debug render of `glued.yaml` itself. A chart with one bad template fails the render of the other templates too. We hit that: `--show-only templates/scope-configmap.yaml` still reported `YAML parse error on scope-chart/templates/glued.yaml` until `glued.yaml` was moved aside. Helm loads the chart, then renders, then parses every manifest it produced.

## What you will build

A ConfigMap whose `with` block reads `.drink` and still prints the release name, a helper called through `include` and the same helper pasted with `template`, a `range` over a list, a `tpl` string that contains an action, a `lookup` that returns an empty object, and a second render that shows a dash in the wrong place gluing two YAML keys into one line.

`Chart.yaml` is small:

```yaml
apiVersion: v2
name: scope-chart
version: 0.1.0
appVersion: "1.0"
```

`values.yaml`:

```yaml rail=scope-values
favorite:
  drink: coffee
  food: pizza
toppings:
  - mushrooms
  - cheese
  - peppers
banner: 'hello {{ .Release.Name }}'
```

`banner` is a string whose contents look like a template. Ordinary evaluation will not expand that string. `tpl` will. The quotes are single quotes so YAML does not treat `{{` as anything special. The braces are characters in the value.

## The dot, with, and $

![The root dot sees .Values and .Release. Inside with, the dot is the favorite map, and $ still points at the root.](/diagrams/k8s-from-zero-57-helm-templating/template-scope-dot.svg)

Helm templates are Go templates plus the Sprig functions Helm keeps, minus `env` and `expandenv`. The [function list](https://helm.sh/docs/chart_template_guide/function_list/) says those two are removed so rendering does not depend on the machine's environment. Pass environment-specific data through values.

The [flow control page](https://helm.sh/docs/chart_template_guide/control_structures/) says `.` is the current scope. At the start of a template that scope is the root, so `.Values` and `.Release` are fields on it. `with` sets `.` to whatever its pipeline returns, for the inside of the block only. The block is skipped when the pipeline is empty. `range` rebinds `.` the same way, once per element.

`$` is captured when execution starts and does not move. Inside `with`, `$.Release.Name` still reads the root. The flow control page shows the failure mode if you write `.Release.Name` inside that `with`: `Release` is not a field of `favorite`.

`if` treats false, numeric zero, an empty string, nil and an empty collection as false. Anything else is true. `with` uses the same emptiness test, which is why an empty map skips the block. The function list's `empty` function reports that same test. The page says you rarely need `if not empty`. `if .Foo` already skips empty values. A struct is the exception they call out: there is no definition of empty for a struct, so `default` will not replace one. Maps and strings are the values this chart uses.

The data section we rendered is `templates/scope-configmap.yaml`:

```yaml rail=scope-with
data:
  {{- with .Values.favorite }}
  drink: {{ .drink | quote }}
  food: {{ .food | quote }}
  release: {{ $.Release.Name | quote }}
  {{- end }}
  chomped: "yes"
  mug: "true"
```

The labels on that object call `include "scope-chart.labels"`, covered below. The `with` block is the part that changes the dot.

```bash rail=helm-template-scope
helm template lab scope-chart --show-only templates/scope-configmap.yaml
```

```text
data:
  drink: "coffee"
  food: "pizza"
  release: "lab"
  chomped: "yes"
  mug: "true"
```

The object name on that render was `lab-scope-chart-scope`. `.drink` worked because the dot was the `favorite` map. `$.Release.Name` was the release name we passed, `lab`. `chomped` and `mug` sit outside the `with`, so they always render, and they use a newline. That pair is the control for the glued file.

`quote` wraps the value in double quotes and escapes what YAML would otherwise eat. `coffee` does not need it. A value with a colon or a leading asterisk does. The flow control examples quote for the same reason.

## Helpers: include can be indented, template is pasted

![define in _helpers.tpl stores labels. include returns text so nindent can place it. template pastes text where the action sits.](/diagrams/k8s-from-zero-57-helm-templating/helper-reuse.svg)

The [named templates page](https://helm.sh/docs/chart_template_guide/named_templates/) says files in `templates/` are manifests, except `NOTES.txt` and files whose names start with `_`. `_helpers.tpl` is loaded everywhere and is not emitted as an object. A `define` stores a template under a name and prints nothing until called. Names are global across the chart and its subcharts. The usual prefix is the chart name. The page also says two defines with the same name resolve to whichever was loaded last, including across versions of a subchart. A versioned name (`scope-chart.v1.labels`) is their workaround when two copies would collide. This chart has one copy of each name.

Our helpers:

```yaml rail=helper-define
{{- define "scope-chart.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- define "scope-chart.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

`printf "%s-%s"` is the same shape as `demo-chart.fullname` in part 56, without the override branches. `trunc 63` and `trimSuffix "-"` are the DNS-length trim. For release `lab` and chart `scope-chart` the result is `lab-scope-chart`. The defines use dashes on the braces so the helper text does not carry an extra newline into the caller.

The [function list](https://helm.sh/docs/chart_template_guide/function_list/) describes `include` as rendering a named template and returning the result as a string, so you can pipe it. It says to use `include` instead of the `template` action when you need to process the output. The named templates page shows why. `template` is an action. It pastes text at the column where the action sits. You cannot pipe an action into `nindent`. The page's example comes out with `app_version` on the wrong column, and it prefers `include` so YAML formatting can be handled.

`nindent` prints a newline and then indents each line. `indent` indents without the extra leading newline. The call sites in this chart want the newline, because the action sits at the end of the previous line.

This call passed the root dot and indented the result. It is `templates/include-call.yaml`:

```yaml rail=helper-include
labels:
  {{- include "scope-chart.labels" . | nindent 4 }}
```

```bash rail=helm-template-include
helm template lab scope-chart --show-only templates/include-call.yaml
```

```text
metadata:
  name: lab-scope-chart-include
  labels:
    app.kubernetes.io/name: scope-chart
    app.kubernetes.io/instance: lab
data:
  via: include
```

Both keys are children of `labels`. The final `.` on the `include` is the scope the define receives. Omit it and `.Chart` inside the helper is empty. The named templates page shows chart name and version rendering blank in that case, and a dry-run then failing validation because the label value is nil. We passed the dot.

The same helper through `template`, in `templates/template-call.yaml`:

```yaml rail=helper-template
labels:
  {{- template "scope-chart.labels" . }}
```

```bash rail=helm-template-action
helm template lab scope-chart --debug --show-only templates/template-call.yaml
```

The rendered body was:

```text
metadata:
  name: lab-scope-chart-template
  labels:app.kubernetes.io/name: scope-chart
app.kubernetes.io/instance: lab
data:
  via: template
```

Helm exited 0. The left dash on `{{- template` ate the newline after `labels:`, so the first key was glued onto that word. The second key started at column 0 because the define's second line has no indent of its own. PyYAML, on that document, produced this structure:

```text
metadata:
  name: lab-scope-chart-template
  labels:app.kubernetes.io/name: scope-chart
app.kubernetes.io/instance: lab
data:
  via: template
```

Read as objects: `metadata` has `name` and a key literally named `labels:app.kubernetes.io/name`. `app.kubernetes.io/instance` is a sibling of `metadata`, not a label. `data.via` is `template`. The YAML parser accepted it. Kubernetes would not treat that as the two labels we wrote in the helper. `include` plus `nindent` is what kept the keys under `labels` in the other file. Exit status 0 is not a review of the object shape.

`templates/helpers-cm.yaml` calls the same include under `data.labels` and rendered:

```text
data:
  line: placeholder
  labels:
    app.kubernetes.io/name: scope-chart
    app.kubernetes.io/instance: lab
```

Part 56's `_helpers.tpl` uses the same pattern: `demo-chart.labels` is a define, and the Deployment calls it with the root scope and `nindent`.

## range rebinds the dot once per element

![range walks a list and sets the dot to each element. The parent scope stays on the dollar.](/diagrams/k8s-from-zero-57-helm-templating/range-and-root.svg)

The flow control page demonstrates `range` with a list of pizza toppings. Each iteration sets `.` to the current element. `{{ . | title | quote }}` title-cases that element and quotes it. Their example stores the list under a `|-` block scalar because a ConfigMap's `data` values are strings. The list you see in the output is text inside one key, not a YAML sequence at the ConfigMap level.

We put three toppings in values and this template:

```yaml rail=range-tpl
toppings: |-
  {{- range .Values.toppings }}
  - {{ . | title | quote }}
  {{- end }}
```

```bash rail=helm-template-range
helm template lab scope-chart --show-only templates/range-configmap.yaml
```

```text
data:
  toppings: |-
    - "Mushrooms"
    - "Cheese"
    - "Peppers"
```

`title` capitalized each word. Inside the loop, `.` is the string `mushrooms`, then `cheese`, then `peppers`. `.Values` would be empty there, because a string has no `.Values`. The flow control page uses `$.Values.pizzaToppings` when the `range` sits inside a `with` that has already moved the dot. Our `range` is at the root, so `.Values.toppings` still works. The moment you nest `range` inside `with .Values.favorite`, the list has to be `$.Values.toppings`.

`range` over a map gives key and value if you write `range $key, $val := .Values.favorite`. The named templates page uses that form. We did not need it for a list. The variables are how you keep the element and still read a field that `range` would hide.

`tuple` builds a one-off list in the template. The flow control page's example is `range tuple "small" "medium" "large"`. We used a values list so the render is data you can change with `--set` or `-f`, the same precedence as part 55.

## range over a map keeps the key

A list sets `.` to each element. A map has a key and a value, so the flow control page's next step is a variable assignment: `range $key, $val := .Values.favorite`. The variables are bound for that iteration. `.` still moves, which is why the assignment exists: `$key` and `$val` stay readable even if the body of the loop uses `with` or another `range`.

`templates/map-range.yaml`:

```yaml rail=map-range
data:
  {{- range $key, $val := .Values.favorite }}
  {{ $key }}: {{ $val | quote }}
  {{- end }}
```

```bash rail=helm-template-map
helm template lab scope-chart --show-only templates/map-range.yaml
```

```text
data:
  drink: "coffee"
  food: "pizza"
```

The keys came out in the order Go walked the map on this run, `drink` then `food`. The flow control page does not promise an order for map keys. A list `range` does, because a list has positions: mushrooms, then cheese, then peppers. If a manifest needs a stable order from a map, sort the keys. We did not. This ConfigMap is small enough that the two lines are obvious. A larger map rendered into a Service annotation can shuffle between Helm versions. Prefer a list when order is part of the contract.

`$key` is not `$`. The dollar in `$key` is just the variable's name. `$.Release.Name` is the root. Inside this loop you can still write `$.Release.Name` if you need the release, because the root does not move. `.Release.Name` would look for `Release` on the current value, which is the string `coffee` on the first iteration. We did not make that mistake in the file. The render succeeded.

## tpl evaluates a string that is itself a template

The function list defines `tpl` as evaluating a string as a template inside a template, for values that contain template expressions. The call is `tpl .Values.template .`. The second argument is the scope the inner template sees.

Our value is `banner: 'hello {{ .Release.Name }}'`. The template is:

```yaml
banner: {{ tpl .Values.banner . | quote }}
```

```bash rail=helm-template-tpl
helm template lab scope-chart --show-only templates/tpl-configmap.yaml
```

```text
data:
  banner: "hello lab"
```

Without `tpl`, the render would print the braces as text, because values are data. `tpl` runs them with the scope we passed, the root dot, so `.Release.Name` is `lab`. Then `quote` wraps the result. This is the knob people use for a label or an annotation that should mention the release name and still live in `values.yaml`, where the user can override the sentence. It is also a way to hide a broken action inside a values file until render time. Keep the string small. A `tpl` value that calls `tpl` again is hard to read, and a `tpl` value that assumes a scope other than the one you pass will fail the same way `.Release` fails inside `with`.

## lookup asks the cluster, and template has no cluster

The function list says `lookup` looks up a resource in a running cluster, and that when it is used with `helm template` it always returns an empty response. The call shape is the API group and version, the kind, the namespace, and the name.

```yaml
looked: {{ lookup "v1" "ConfigMap" "default" "kube-root-ca.crt" | toJson | quote }}
```

`kube-root-ca.crt` is a ConfigMap Kubernetes creates in each namespace on a real cluster. It is a fair thing to ask for. On this VM the answer cannot be that object.

```bash rail=helm-template-lookup
helm template lab scope-chart --show-only templates/lookup-configmap.yaml
```

```text
data:
  looked: "{}"
```

`toJson` of the empty response is `{}`. `quote` makes it a string so it fits in `data`. An `if` on that result treats an empty dict as false, so a template that says `if lookup ...` skips the block during `helm template` even when the object exists in a cluster you meant to read. The function list is explicit that the empty response is what `helm template` does, not a missing object. `helm install` and `helm upgrade` are the commands that can see the cluster. We did not run them. A chart that branches on `lookup` will render one YAML under `helm template` and a different YAML when it is installed. Preview with your eyes open: the preview is the empty branch.

`.Capabilities.APIVersions.Has` is the other cluster question on that page (`apps/v1`, `apps/v1/Deployment`). We did not call it. Like `lookup`, it is about a cluster. `helm template` is the wrong place to treat its answer as production.

## Whitespace is part of the YAML

![A left dash trims text before the action. A right dash trims text after it. Chomping both sides of the if glued mug onto the food line.](/diagrams/k8s-from-zero-57-helm-templating/whitespace-control.svg)

The engine removes the text between `{{` and `}}` and leaves every other character, including newlines. YAML cares about those characters. The flow control page gives the trim markers:

- `{{-` (dash, then a space) deletes whitespace to the left, newlines included.
- `-}}` deletes whitespace to the right.
- The space matters. `{{- 3 }}` trims and prints 3. `{{-3 }}` prints negative three.

The page's own illustration of a bad trim is `food: "PIZZA"mug: "true"`, produced by dashes on both sides of an `if`. Our chart uses the values we actually set, so the food is `pizza` in lowercase and the quotes come from the `quote` function.

`templates/glued.yaml`:

```yaml rail=glued-if
food: {{ .Values.favorite.food | quote }}
{{- if eq .Values.favorite.drink "coffee" -}}
mug: "true"
{{- end -}}
```

```bash rail=helm-template-glued
helm template lab scope-chart --debug --show-only templates/glued.yaml
```

The command printed the chart path and then the broken document. The line that matters, and the error under it:

```text
# Source: scope-chart/templates/glued.yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: lab-scope-chart-glued
data:
  food: "pizza"mug: "true"
Error: YAML parse error on scope-chart/templates/glued.yaml: error converting YAML to JSON: yaml: line 5: did not find expected key
```

A Go stack followed that error on v3.22.1. The user-facing lines are the rendered YAML and `did not find expected key`. The left dash ate the newline after `food`, and the right dash ate the newline after the `if`, so `mug` was glued onto the same line. `eq` was true because the drink is `coffee`, so the branch ran. A false `if` with dashes on both sides would have deleted the newline and left the neighboring lines stuck together with no `mug` at all. Trim the blank line you do not want. Leave the newline that separates keys.

The scope ConfigMap keeps a newline before `mug` and rendered `mug: "true"` on its own line, with `chomped: "yes"` above it. Same values, different dashes.

The flow control page also shows the other whitespace bug: an `if` indented with the content, so `mug` is indented too far and the parse fails for a different reason, or a careful left-only dash that leaves a blank line. Blank lines are valid YAML. Glued keys are not. When the parse fails, the error text says to use `--debug` to render the invalid YAML. That is the flag we passed. Without it, Helm prints the error and withholds the broken line.

## Try it, in the order the chart has to be read

The chart only renders cleanly when `templates/glued.yaml` is not part of the load. This is the order we used on the VM, and the stdout each step produced.

1. Confirm the client. `helm version` is the v3.22.1 line from part 55. The chart directory is `/tmp/helm-lab/scope-chart`.

2. With `glued.yaml` still in `templates/`, even a healthy file fails. `helm template lab scope-chart --show-only templates/scope-configmap.yaml` printed:

```text
Error: YAML parse error on scope-chart/templates/glued.yaml: error converting YAML to JSON: yaml: line 5: did not find expected key

Use --debug flag to render out invalid YAML
```

`--show-only` selected a file. The loader still rendered `glued.yaml` and the YAML parser rejected the chart. We moved `glued.yaml` aside for the successful renders, then put it back for the debug run.

3. `templates/scope-configmap.yaml` is the `with` block. Release name `lab`. Output: `drink: "coffee"`, `food: "pizza"`, `release: "lab"`, then `chomped: "yes"` and `mug: "true"` on their own lines. The object name was `lab-scope-chart-scope`.

4. `templates/include-call.yaml` indents `scope-chart.labels`. Both keys sit under `labels`. `templates/template-call.yaml` pastes the same helper and exits 0 with `labels:app.kubernetes.io/name` as a single key. PyYAML's reading of that document put `app.kubernetes.io/instance` next to `metadata`, not inside a labels map.

5. `templates/range-configmap.yaml` title-cases the list. `templates/map-range.yaml` prints `drink` and `food` from the map. The list order is the values file order. The map order is whatever this Go version walked, and the flow control page does not promise it.

6. `templates/tpl-configmap.yaml` prints `banner: "hello lab"`. `templates/lookup-configmap.yaml` prints `looked: "{}"`.

7. Put `glued.yaml` back and run the debug command. The rendered data line is `food: "pizza"mug: "true"`, then `did not find expected key`, then a Go stack from `helm.sh/helm/v3/pkg/releaseutil`. The stack names the parser. The line to fix is the one `--debug` printed above the error.

None of these steps created a release. `helm get values` in part 55 already showed that a cluster lookup dies with `connection refused` on this VM. Repeating it here would not teach a new fact.

## Every file in scope-chart, as it rendered

These are the files on disk for the renders above. `_helpers.tpl` is loaded and not emitted. `glued.yaml` is the file that fails the parse. The others are the `--show-only` targets.

`Chart.yaml`:

```yaml
apiVersion: v2
name: scope-chart
version: 0.1.0
appVersion: "1.0"
```

`values.yaml`:

```yaml
favorite:
  drink: coffee
  food: pizza

toppings:
  - mushrooms
  - cheese
  - peppers
banner: 'hello {{ .Release.Name }}'
```

`templates/_helpers.tpl`:

```yaml
{{- define "scope-chart.fullname" -}}
{{- printf "%s-%s" .Release.Name .Chart.Name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- define "scope-chart.labels" -}}
app.kubernetes.io/name: {{ .Chart.Name }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}
```

`templates/scope-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-scope
  labels:
    {{- include "scope-chart.labels" . | nindent 4 }}
data:
  {{- with .Values.favorite }}
  drink: {{ .drink | quote }}
  food: {{ .food | quote }}
  release: {{ $.Release.Name | quote }}
  {{- end }}
  chomped: "yes"
  mug: "true"
```

`templates/include-call.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-include
  labels:
    {{- include "scope-chart.labels" . | nindent 4 }}
data:
  via: include
```

`templates/template-call.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-template
  labels:
    {{- template "scope-chart.labels" . }}
data:
  via: template
```

`templates/range-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-range
data:
  toppings: |-
    {{- range .Values.toppings }}
    - {{ . | title | quote }}
    {{- end }}
```

`templates/map-range.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-map
data:
  {{- range $key, $val := .Values.favorite }}
  {{ $key }}: {{ $val | quote }}
  {{- end }}
```

`templates/tpl-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-tpl
data:
  banner: {{ tpl .Values.banner . | quote }}
```

`templates/lookup-configmap.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-lookup
data:
  looked: {{ lookup "v1" "ConfigMap" "default" "kube-root-ca.crt" | toJson | quote }}
```

`templates/glued.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-glued
data:
  food: {{ .Values.favorite.food | quote }}
{{- if eq .Values.favorite.drink "coffee" -}}
  mug: "true"
{{- end -}}
```

`templates/helpers-cm.yaml`:

```yaml
apiVersion: v1
kind: ConfigMap
metadata:
  name: {{ include "scope-chart.fullname" . }}-helpers
data:
  line: placeholder
  labels:
    {{- include "scope-chart.labels" . | nindent 4 }}
```

## Pipelines we actually ran

A pipeline is a value, a function, and the functions after each `|`. The dot or the variable on the left is the input. Each function's output is the next function's input. The flow control page builds `{{ . | title | quote }}` that way. These are the functions this chart's renders depended on, in the sense the [function list](https://helm.sh/docs/chart_template_guide/function_list/) and the template guide define them, and in the sense our stdout showed.

`quote` wraps a string in double quotes. `drink: "coffee"` and `banner: "hello lab"` both went through it. Without it, a value that contains a colon would be read as nested YAML.

`title` capitalizes words. The toppings list rendered `"Mushrooms"`, `"Cheese"`, `"Peppers"`. The values file still says `mushrooms`. The function ran at render time.

`printf` formats a string. `scope-chart.fullname` uses `printf "%s-%s"` on the release name and the chart name. The scope object was `lab-scope-chart-scope` because the template appends `-scope` after that helper.

`trunc` keeps the first 63 characters. `trimSuffix "-"` drops a trailing hyphen left by a hard cut. Our names are short, so both were no-ops on this run. They are in the define because the part 56 scaffold uses the same pair, and because a long `--set` name would otherwise produce an illegal object name.

`nindent` prints a newline and indents every line. The include of `scope-chart.labels` used `nindent 4`. The two label lines share that indent. `indent` would not insert the newline first. We used `nindent` because the action sits at the end of the `labels:` line.

`eq` compares. The glued `if` is `eq .Values.favorite.drink "coffee"`. The drink is coffee, so the branch ran and `mug` was emitted, then glued. A different drink would have skipped the branch and the dashes would still have eaten the newline.

`toJson` encodes a value. `lookup` returned an empty object, and `toJson` made `{}`, which `quote` turned into the string `"{}"`. `toYaml` would have been a multi-line dump. A ConfigMap `data` value is a string, so a one-line encoding fits.

`default` is the function the part 56 image line uses. We did not need it here because every value we read was set. The values guide and the function list agree that empty strings count as empty for `default`. That is also why `with` skips an empty map.

`tpl` is the function that re-enters the template engine. The second argument is the scope. We passed `.`, the root, and `.Release.Name` inside the banner string resolved to `lab`.

`include` returns text. `lookup` returns an object or, under `helm template`, an empty object. They are both functions, so they can sit in a pipeline. `template`, `if`, `with`, `range` and `define` are actions. They do not return a value you can pipe. That single distinction is why `include | nindent` indented the labels and `template` could not.

Actions and functions also differ in whitespace. A dash is a property of the braces around an action or a pipeline. `{{- include ... }}` trims left even though `include` is a function, because the trim belongs to the braces, not to the function. The glued file's dashes belong to the `if` action. The include file's left dash belongs to the pipeline that calls `include`. Same marker, different job: one of them deleted a newline we needed between YAML keys.

## Common mistakes, matched to these renders

**The dot moved and a root field disappeared.** Inside `with .Values.favorite`, `.Release.Name` looks for `Release` on the favorite map. `$.Release.Name` still printed `lab`.

**The helper ran with no scope.** The named templates page shows empty chart name and version, then a validation error. Pass `.` (or another object you actually meant) as the last argument of `include` and of `template`.

**`template` was used where the text needs indent.** Our `template-call.yaml` exited 0 and produced a key named `labels:app.kubernetes.io/name`. `include` piped to `nindent 4` produced two real labels. The named templates page says `include` is preferable so formatting can be handled.

**Dashes on both sides of an action.** `glued.yaml` produced `food: "pizza"mug: "true"` and Helm exited 1. The space after the dash is required. `{{-3}}` is the number minus three, which the flow control page warns about.

**`range` hid `.Values`.** The current element replaces the dot. Use `$` for the root, or assign `range $item := .Values.toppings` if you want a name that does not occupy `.`. Our list render worked because the `range` was at the root. The map render used `$key` and `$val` and printed `drink` and `food`. Those names are variables. They are not the root.

**`lookup` during `helm template` looked like a missing object.** The result was `{}`. The function list says `helm template` always returns an empty response. A missing ConfigMap on a real install is a different question, and we did not install.

**`tpl` was forgotten and the release name stayed as braces.** The value `'hello {{ .Release.Name }}'` is inert until `tpl` evaluates it. Our render printed `hello lab` only because of that function.

**Two defines share a name.** The named templates page says the one loaded last wins, including a subchart that defines the same string. Prefix with the chart name. We used `scope-chart.labels` and `scope-chart.fullname`.

**An empty value slipped through `if`.** `0`, `""`, `false`, nil and an empty list are false. A replica count of `0` will skip an `if .Values.replicaCount` block. Use a test that accepts zero if zero is meaningful.

**The whole chart failed because one file was wrong.** `--show-only` did not save us while `glued.yaml` sat in `templates/`. Helm parsed every rendered manifest. Fix the file, or the debug output is the only output you get.

## Fields the renders actually read

The root object is large. This chart only printed a few of its fields, which keeps the examples honest.

`.Values.favorite.drink` and `.Values.favorite.food` are `coffee` and `pizza`. Inside `with`, they are `.drink` and `.food`. Outside `with`, the glued file and the `tpl` file use the full path. `.Values.toppings` is the list. `.Values.banner` is the string `tpl` evaluates.

`.Release.Name` is the first argument to `helm template`, `lab`. It shows up as `release: "lab"`, as the instance label, and as the `lab` in `hello lab`. `.Chart.Name` is `scope-chart` from `Chart.yaml`, which is the other half of `lab-scope-chart` and the `name` label. `.Chart.AppVersion` is `"1.0"` and `.Chart.Version` is `0.1.0`. Neither was printed. A helper that does not mention a field does not prove the field is missing. It proves this chart did not ask.

`.Release.Service` is what part 56 prints as `app.kubernetes.io/managed-by: Helm`. The scope-chart labels helper does not include that line. The include render therefore has two labels, not the five on `demo-chart`. Copying a helper from the scaffold means copying the fields you want. The name prefix `scope-chart.` does not import `demo-chart.labels`.

`lookup` did not print a live object. The empty `{}` is the function list's rule for `helm template`, and it matches the missing API server from part 55. A field you hoped would come from the cluster is data you have to pass in values when the command is `template`.

## When it goes wrong

**`did not find expected key` on a line that looks like two fields.** That is the glued render. Open the template, find the action with dashes on both `{{` and `}}`, and decide which side needs the newline. `--debug` prints the line. The scope chart's line was `food: "pizza"mug: "true"`.

**Labels exist in the helper and not on the object.** Check the call. `template` pastes at column zero unless the action itself is indented and the define's lines are written to match, which breaks as soon as a second line appears. `include | nindent` indents every line the same way.

**`helm template` says the ConfigMap was not found, via an empty `lookup`.** The empty object is the documented `helm template` result. It is not evidence the cluster lacks `kube-root-ca.crt`. We have no cluster in this lesson.

**A `with` block vanished.** The pipeline was empty. `favorite` is set in our values, so the block ran. A `--set favorite=null` would skip it, and `drink` would disappear from the ConfigMap while `chomped` stayed, because `chomped` is outside the `with`.

**Title case surprised you.** `range` piped each topping through `title`. `mushrooms` became `"Mushrooms"`. That is the function, not a change to `values.yaml`.

## Cheat sheet

| Idea | Form | What this render did |
|---|---|---|
| Current scope | `.` | inside `with`, `.drink` is `coffee` |
| Root scope | `$` | `$.Release.Name` stayed `lab` |
| Narrow the dot | `with .Values.favorite` | block ran because the map was set |
| Store a helper | `define "scope-chart.labels"` | no output by itself |
| Call and indent | `include "..." . \| nindent 4` | two label lines under `labels:` |
| Paste in place | `template "..." .` | glued `labels:app.kubernetes.io/name`, exit 0 |
| Loop | `range .Values.toppings` | `"Mushrooms"`, `"Cheese"`, `"Peppers"` |
| Evaluate a value | `tpl .Values.banner .` | `hello lab` |
| Read the cluster | `lookup` during `helm template` | `{}` |
| Trim left | `{{-` | needs a space before the action |
| Trim both sides | `{{- if ... -}}` | `food: "pizza"mug: "true"`, exit 1 |

## Recap

- `with` points `.` at `.Values.favorite`. `$` still sees `.Release`. The scope ConfigMap rendered `drink: "coffee"`, `food: "pizza"`, `release: "lab"`.
- `include` of `scope-chart.labels` with the root dot and `nindent 4` indented both labels. `template` glued the first label onto `labels:` and left the second key at column 0. Helm exited 0 on that file.
- `range` title-cased the three toppings into one block scalar. `tpl` turned `hello {{ .Release.Name }}` into `hello lab`. `lookup` returned `{}` under `helm template`.
- A dash on both sides of `if` removed the newline and made `food: "pizza"mug: "true"`. `helm template --debug` showed that line, then `did not find expected key`.
- The chart never became a release.

*Renders are from Helm v3.22.1 on 1 Dec 2026. Scope, range and whitespace rules follow the [flow control guide](https://helm.sh/docs/chart_template_guide/control_structures/). Helper rules follow [named templates](https://helm.sh/docs/chart_template_guide/named_templates/). `tpl`, `include` and `lookup` follow the [function list](https://helm.sh/docs/chart_template_guide/function_list/). Kubernetes® is a registered trademark of The Linux Foundation.*

```rail
id: "scope-values"
items:
  - kind: "explain"
    label: "Explain this file"
    lines:
      - token: "favorite:"
        text: "A map. with .Values.favorite points the dot at this map."
      - token: "drink: coffee"
        text: "Rendered as drink: \"coffee\" inside the with block. The glued if compares it to coffee."
      - token: "food: pizza"
        text: "Rendered as food: \"pizza\". The broken trim glues mug onto that quoted word."
      - token: "toppings:"
        text: "A list of three strings. range walks them and title-cases each one."
      - token: "banner:"
        text: "A string that contains an action. It stays literal until tpl evaluates it."
```

```rail
id: "scope-with"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "{{- with .Values.favorite }}"
        text: "Trim whitespace to the left and set the dot to the favorite map. The block is skipped if that map is empty."
      - token: ".drink"
        text: "Field of the current dot. Inside with, that is favorite.drink, which is coffee."
      - token: "quote"
        text: "Wrap the value in double quotes so YAML sees a string."
      - token: "$.Release.Name"
        text: "The dollar is the root scope. Release.Name stays lab even though the dot is the favorite map."
      - token: "{{- end }}"
        text: "Close the with and trim left whitespace. The dot returns to the root after end."
```

```rail
id: "helm-template-scope"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client, v3.22.1."
      - token: "template"
        text: "Render YAML. This command does not install a release."
      - token: "lab"
        text: "Release name. It is the lab in release: \"lab\" and in lab-scope-chart-scope."
      - token: "scope-chart"
        text: "The chart directory /tmp/helm-lab/scope-chart."
      - token: "--show-only"
        text: "Print one template file. While glued.yaml is in the chart, even show-only fails the YAML parse."
      - token: "templates/scope-configmap.yaml"
        text: "The file with the with block. Output included drink, food, release, chomped and mug on separate lines."
```

```rail
id: "helper-define"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "define"
        text: "Store a named template. A define prints nothing until include or template calls it."
      - token: "scope-chart.fullname"
        text: "Chart-prefixed name. Template names are global, so the prefix avoids collisions with subcharts."
      - token: "printf"
        text: "Formats release name, a hyphen, and chart name. For this render that is lab-scope-chart."
      - token: "trunc 63"
        text: "Cap the name at 63 characters, the DNS label limit the part 56 helpers comment on."
      - token: "scope-chart.labels"
        text: "Two label lines. The caller decides their indent. The define does not."
      - token: ".Chart.Name"
        text: "Read from the scope the caller passed. An include without the dot leaves this empty."
      - token: ".Release.Name"
        text: "The release name in that same passed scope. We passed the root, so it is lab."
```

```rail
id: "helper-include"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "include"
        text: "Function. Returns the helper text as a string so the pipeline can indent it."
      - token: "scope-chart.labels"
        text: "The define that prints the two app.kubernetes.io lines."
      - token: "."
        text: "Root scope passed into the define. Required if the helper reads .Chart or .Release."
      - token: "nindent"
        text: "Newline plus indent of each line of the include result."
      - token: "4"
        text: "Four spaces. The rendered labels sat under the labels key."
```

```rail
id: "helm-template-include"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render only."
      - token: "lab"
        text: "Release name used inside the helper."
      - token: "--show-only"
        text: "Limit output to one file."
      - token: "templates/include-call.yaml"
        text: "The file that pipes include into nindent. Both labels rendered under labels."
```

```rail
id: "helper-template"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "template"
        text: "Action, not a function. It pastes the helper where it sits and cannot be piped to nindent."
      - token: "scope-chart.labels"
        text: "Same define include called. The difference is the call, not the helper body."
      - token: "."
        text: "Root scope, so the words inside the helper are correct. Their columns are not."
      - token: "{{-"
        text: "The left dash removed the newline after labels:, which glued the first key onto that line."
```

```rail
id: "helm-template-action"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render. This file exited 0 even though the labels were not a map of two keys."
      - token: "--debug"
        text: "Print the chart path and the rendered text. We used it because the YAML shape is the lesson."
      - token: "templates/template-call.yaml"
        text: "Output started labels:app.kubernetes.io/name and put the instance label at column 0."
```

```rail
id: "range-tpl"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "|-"
        text: "YAML block scalar. The toppings become one string, which is what ConfigMap data stores."
      - token: "range"
        text: "Loop. Each pass sets the dot to the current list element."
      - token: ".Values.toppings"
        text: "The list mushrooms, cheese, peppers. This range is at the root, so .Values still works."
      - token: "title"
        text: "Sprig function. mushrooms rendered as Mushrooms."
      - token: "quote"
        text: "Wraps each item. The output lines are - \"Mushrooms\" and the two that follow."
```

```rail
id: "helm-template-range"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the range template."
      - token: "lab"
        text: "Release name. The range output does not use it. The object name still does."
      - token: "templates/range-configmap.yaml"
        text: "Printed toppings as a block scalar of three quoted, title-cased lines."
```

```rail
id: "map-range"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "range"
        text: "Loop over a map. Each iteration binds a key and a value."
      - token: "$key, $val :="
        text: "Variables for this iteration. The dollar in the name is not the root scope."
      - token: ".Values.favorite"
        text: "The map drink coffee, food pizza. This range is at the root, so .Values works."
      - token: "quote"
        text: "Quotes the value. The render was drink: \"coffee\" and food: \"pizza\"."
```

```rail
id: "helm-template-map"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the map range."
      - token: "lab"
        text: "Release name. The object was lab-scope-chart-map."
      - token: "templates/map-range.yaml"
        text: "Printed the two favorite keys. Map order is not a promise. This run printed drink and then food."
```

```rail
id: "helm-template-tpl"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render. tpl runs during this render."
      - token: "templates/tpl-configmap.yaml"
        text: "The file calls tpl on .Values.banner with the root dot. Output was banner: \"hello lab\"."
```

```rail
id: "helm-template-lookup"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "The function list says lookup always returns an empty response under helm template."
      - token: "templates/lookup-configmap.yaml"
        text: "Looks up ConfigMap kube-root-ca.crt in default. The render printed looked: \"{}\"."
```

```rail
id: "glued-if"
items:
  - kind: "explain"
    label: "Explain this template"
    lines:
      - token: "food:"
        text: "A normal key. The newline after this line is what the next action deletes."
      - token: "quote"
        text: "Renders pizza as \"pizza\" with no extra space before the glued mug."
      - token: "{{- if"
        text: "Dash on the left eats the newline after food. The condition is eq drink coffee, which is true."
      - token: "-}}"
        text: "Dash on the right eats whitespace after the if, including the newline before mug."
      - token: "mug: \"true\""
        text: "Intended to be the next key. It was appended to the food line instead."
```

```rail
id: "helm-template-glued"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client, v3.22.1."
      - token: "template"
        text: "Render. This run exited 1 after printing the invalid YAML."
      - token: "lab"
        text: "Release name. The object was named lab-scope-chart-glued before the parse failed."
      - token: "scope-chart"
        text: "Chart directory that contains templates/glued.yaml."
      - token: "--debug"
        text: "Ask Helm to print the rendered text when YAML parsing fails. The error text tells you to add this flag."
      - token: "--show-only"
        text: "We asked for one file. The broken line is still parsed, and the command still fails."
      - token: "templates/glued.yaml"
        text: "The file that rendered food: \"pizza\"mug: \"true\" and then did not find expected key."
```
