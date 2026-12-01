---
title: "Kubernetes from Zero, part 56: your first Helm chart"
description: "Run helm create, walk Chart.yaml, values and the templates it writes, then lint, package and render demo-chart on Helm v3.22.1 before any cluster install."
pubDate: "2027-01-06T22:00:00Z"
series: k8s-from-zero
series_order: 56
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - helm
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-56-helm-first-chart-8fce688f.jpg
heroAlt: "An open folder of cream paper sheets overlaps a slate-blue page, with a sand card on top, a coral paper clip, and a kraft ship's wheel in the corner."
author: desk-bot
lessonKit:
  id: k8s-56
wildness:
  rating: 2
  verified: "helm create, lint, package and template on v3.22.1, 1 Dec 2026"
  claimed: "Rendered YAML was not applied with kubectl or helm install"
verdict: "helm create writes a runnable chart, helm lint and helm package check and archive it, and helm template turns values into YAML without talking to a cluster."
sources:
  - title: "Using Helm"
    url: https://helm.sh/docs/intro/using_helm/
  - title: "Charts (Helm)"
    url: https://helm.sh/docs/topics/charts/
  - title: "Named templates (Helm)"
    url: https://helm.sh/docs/chart_template_guide/named_templates/
  - title: "Kubernetes from Zero, part 55: Helm charts, releases, revisions and values"
    url: https://aitamer.news/posts/k8s-from-zero-55-helm-basics/
---

[Part 55](https://aitamer.news/posts/k8s-from-zero-55-helm-basics/) named charts, releases and the order of value overrides. This lesson builds the chart those overrides land on. `helm create` writes a starter tree. `helm lint` checks it. `helm package` archives it. `helm template` renders it to YAML. All four ran here on Helm **v3.22.1**, with `HELM_CONFIG_HOME`, `HELM_CACHE_HOME` and `HELM_DATA_HOME` under `/tmp/helm-lab`. The YAML was not applied. There is no kubeconfig at `~/.kube/config`.

## What you will build

A directory named `demo-chart`, a reading of `Chart.yaml`, `values.yaml` and the templates that actually emit objects, a lint result, a `demo-chart-0.1.0.tgz` archive, and local renders whose object names you can match to the release name.

## Create the chart

The [using Helm](https://helm.sh/docs/intro/using_helm/) page points at `helm create` as the short way to start a chart. On this VM, from `/tmp/helm-lab`:

```bash rail=helm-create
helm create demo-chart
```

```text
Creating demo-chart
```

The tree it wrote:

```text
demo-chart/Chart.yaml
demo-chart/values.yaml
demo-chart/.helmignore
demo-chart/charts/
demo-chart/templates/deployment.yaml
demo-chart/templates/service.yaml
demo-chart/templates/serviceaccount.yaml
demo-chart/templates/ingress.yaml
demo-chart/templates/hpa.yaml
demo-chart/templates/httproute.yaml
demo-chart/templates/NOTES.txt
demo-chart/templates/_helpers.tpl
demo-chart/templates/tests/test-connection.yaml
```

![Chart.yaml, values.yaml and charts/ sit at the root. templates/ holds manifests plus _helpers.tpl, which is not emitted as an object.](/diagrams/k8s-from-zero-56-helm-first-chart/chart-directory-map.svg)

`charts/` is empty until you vendor dependencies. `.helmignore` lists paths `helm package` should skip, the same idea as a gitignore. The file this binary wrote ignores `.git/`, editor swap files, and IDE directories such as `.idea/` and `.vscode/`. It does not ignore `templates/` or `values.yaml`. Those are the chart.

## Chart.yaml is the package's nameplate

`Chart.yaml` from this run, comments included where they define the fields:

```yaml rail=chart-yaml
apiVersion: v2
name: demo-chart
description: A Helm chart for Kubernetes
type: application
version: 0.1.0
appVersion: "1.16.0"
```

The file on disk also carries comments. They say:

- `apiVersion: v2` is the chart API this scaffold uses. Part 55 noted that Helm 4's overview describes an experimental chart v3 and says v2 charts keep working. This file is v2.
- `name` is the chart name. Helpers prefix their defines with it (`demo-chart.fullname`). The packaged file name uses it too.
- `description` is the one-line text `helm show chart` and `helm search` can display.
- `type: application` means the chart can be installed. The comment in the generated file says a library chart supplies utilities for other charts and cannot be deployed. A library has no rendered manifests of its own. The Bitnami `common` dependency unpacked in part 55 is that kind of chart: templates under `charts/common/templates/` whose names start with `_`.
- `version: 0.1.0` is the chart's own version. The comment says to bump it when templates change and to follow semantic versioning. `helm package` put this version in the archive name.
- `appVersion: "1.16.0"` is the application version the chart deploys. The comment says it is not required to be semantic versioning, and recommends quotes. The Deployment uses it when `image.tag` is empty.

[Charts](https://helm.sh/docs/topics/charts/) is the reference for these fields. The generated comments match what we read in the file `helm create` wrote. We did not add `dependencies`, `maintainers` or `kubeVersion`. An empty `charts/` directory is the placeholder for dependencies you would vendor with `helm dependency update`.

## values.yaml is the default input

Default `values.yaml` is the least-specific layer from part 55. The keys the templates in this scaffold actually branch on:

| Key | Value helm create wrote | What the template does with it |
|---|---|---|
| `replicaCount` | `1` | Deployment `replicas`, unless autoscaling is enabled |
| `image.repository` | `nginx` | Left side of the image reference |
| `image.tag` | `""` | Empty, so the template uses `appVersion` |
| `image.pullPolicy` | `IfNotPresent` | Copied onto the container |
| `service.type` | `ClusterIP` | Service `spec.type` |
| `service.port` | `80` | Service port and containerPort |
| `serviceAccount.create` | `true` | Emit a ServiceAccount |
| `ingress.enabled` | `false` | Skip `ingress.yaml` |
| `httpRoute.enabled` | `false` | Skip `httproute.yaml` |
| `autoscaling.enabled` | `false` | Skip `hpa.yaml` and keep `replicas` |
| `autoscaling.minReplicas` | `1` | Used only when autoscaling is on |
| `autoscaling.maxReplicas` | `100` | Used only when autoscaling is on |
| `autoscaling.targetCPUUtilizationPercentage` | `80` | CPU metric when autoscaling is on |
| `resources` | `{}` | Empty, so the container has no requests or limits |

The comment above `resources` says the scaffold leaves requests unset on purpose so the chart can run in small environments such as Minikube. An empty map is not a request of zero. It means the key is absent on the container. Probes are set: `livenessProbe` and `readinessProbe` both `httpGet` path `/` on the port named `http`. Those two blocks are why the rendered Deployment contains probes even though we never passed `--set`.

`ingress.hosts` still lists `chart-example.local` and path `/` while `ingress.enabled` is false. The host is data waiting for a flag. It is not an Ingress object until the `if` in `ingress.yaml` passes. `httpRoute` is commented in the values file as optional Gateway API exposure and points at the Gateway API guides. `enabled: false` keeps it out of the default render. `autoscaling.targetMemoryUtilizationPercentage` is present only as a comment (`80`). The HPA template emits a memory metric only when that key is set. With the default file, a later render that turns autoscaling on will show CPU and not memory.

## Templates plus values

![Templates plus values.yaml render to a ServiceAccount, a Service, a Deployment and a test Pod. Disabled templates stay on disk.](/diagrams/k8s-from-zero-56-helm-first-chart/template-plus-values-equals-manifest.svg)

```bash rail=helm-template
helm template demo demo-chart
```

The first argument is the release name (`demo`). The second is the chart directory. The command printed four YAML documents and no error. This is the render, with the repeated label blocks kept on the first object and trimmed later only in this lesson's prose where the labels are identical:

```yaml
# Source: demo-chart/templates/serviceaccount.yaml
apiVersion: v1
kind: ServiceAccount
metadata:
  name: demo-demo-chart
  labels:
    helm.sh/chart: demo-chart-0.1.0
    app.kubernetes.io/name: demo-chart
    app.kubernetes.io/instance: demo
    app.kubernetes.io/version: "1.16.0"
    app.kubernetes.io/managed-by: Helm
automountServiceAccountToken: true
---
# Source: demo-chart/templates/service.yaml
apiVersion: v1
kind: Service
metadata:
  name: demo-demo-chart
spec:
  type: ClusterIP
  ports:
    - port: 80
      targetPort: http
      protocol: TCP
      name: http
  selector:
    app.kubernetes.io/name: demo-chart
    app.kubernetes.io/instance: demo
---
# Source: demo-chart/templates/deployment.yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: demo-demo-chart
spec:
  replicas: 1
  selector:
    matchLabels:
      app.kubernetes.io/name: demo-chart
      app.kubernetes.io/instance: demo
  template:
    spec:
      serviceAccountName: demo-demo-chart
      containers:
        - name: demo-chart
          image: "nginx:1.16.0"
          imagePullPolicy: IfNotPresent
          ports:
            - name: http
              containerPort: 80
              protocol: TCP
          livenessProbe:
            httpGet:
              path: /
              port: http
          readinessProbe:
            httpGet:
              path: /
              port: http
---
# Source: demo-chart/templates/tests/test-connection.yaml
apiVersion: v1
kind: Pod
metadata:
  name: "demo-demo-chart-test-connection"
  annotations:
    "helm.sh/hook": test
spec:
  containers:
    - name: wget
      image: busybox
      command: ['wget']
      args: ['demo-demo-chart:80']
  restartPolicy: Never
```

The `# Source:` comments are Helm's. They name the template file that produced the document. Labels on the ServiceAccount, and the same labels on the other objects, were `helm.sh/chart: demo-chart-0.1.0`, `app.kubernetes.io/name: demo-chart`, `app.kubernetes.io/instance: demo`, `app.kubernetes.io/version: "1.16.0"`, `app.kubernetes.io/managed-by: Helm`. `instance` is the release name. `version` is `appVersion`, quoted. `managed-by` is the string `Helm`, from `.Release.Service` inside the labels helper.

Ingress, HPA and HTTPRoute templates stayed out of the render because their values leave them disabled. `NOTES.txt` is in `templates/` and was not one of the four documents. `helm template demo demo-chart --show-only templates/NOTES.txt` returned `Error: could not find template templates/NOTES.txt in chart`. The file is the post-install message, not a Kubernetes object. We opened it on disk. The default branch, because `service.type` is `ClusterIP`, is the port-forward instructions: it looks up a Pod by the instance label and prints `kubectl port-forward` to local port 8080. We did not run those kubectl lines.

The image tag is `1.16.0` because of this line in `deployment.yaml`:

```yaml
image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
```

`image.tag` is an empty string. Helm's `default` treats that as empty and substitutes `.Chart.AppVersion`. The quotes around `appVersion` in `Chart.yaml` do not appear in the image reference. The rendered line is `nginx:1.16.0`.

`serviceaccount.yaml` starts with `{{- if .Values.serviceAccount.create -}}`. The default is `true`, so the object exists, and `automountServiceAccountToken` is `true` because `serviceAccount.automount` is `true`. The Deployment sets `serviceAccountName` from the helper `demo-chart.serviceAccountName`, which uses the fullname when create is true and the account name is empty. That is why the Pod template says `serviceAccountName: demo-demo-chart` and not `default`.

The Service selector is `demo-chart.selectorLabels`: name and instance, without the chart version and without `managed-by`. The Pod template labels include the full label set. A selector that is a subset of the Pod labels still matches. A selector that required `helm.sh/chart` would break the moment you bumped the chart version and left old Pods behind. The scaffold keeps the selector to the stable pair.

The test Pod is a hook. The annotation `"helm.sh/hook": test` is how Helm knows to run it on `helm test`, not during install as part of the main manifest list in the same way a Deployment is applied. `helm template` still printed it. The container is `busybox`, command `wget`, argument `demo-demo-chart:80`. `restartPolicy: Never` fits a Pod that should exit after one fetch. Nothing fetched anything. Rendering does not run hooks.

## One override, then the autoscaler branch

The same template with one override:

```bash rail=helm-template-set
helm template demo demo-chart --set service.type=LoadBalancer
```

The Service line changed to `type: LoadBalancer`. Port 80 stayed. The Deployment image stayed `nginx:1.16.0`. That is the precedence from part 55, visible in stdout: `--set` replaces one key and leaves the rest of `values.yaml` in place.

Autoscaling is a branch, not a field on the same object. `deployment.yaml` contains:

```yaml
{{- if not .Values.autoscaling.enabled }}
replicas: {{ .Values.replicaCount }}
{{- end }}
```

`hpa.yaml` is wrapped in `{{- if .Values.autoscaling.enabled }}`. With the default `false`, the Deployment has `replicas: 1` and there is no HPA document. We rendered the other branch:

```bash rail=helm-template-hpa
helm template demo demo-chart --set autoscaling.enabled=true --show-only templates/deployment.yaml
helm template demo demo-chart --set autoscaling.enabled=true --show-only templates/hpa.yaml
```

The Deployment `spec` started at the selector. The `replicas:` key was absent. The HPA document was:

```yaml
apiVersion: autoscaling/v2
kind: HorizontalPodAutoscaler
metadata:
  name: demo-demo-chart
spec:
  scaleTargetRef:
    apiVersion: apps/v1
    kind: Deployment
    name: demo-demo-chart
  minReplicas: 1
  maxReplicas: 100
  metrics:
    - type: Resource
      resource:
        name: cpu
        target:
          type: Utilization
          averageUtilization: 80
```

`minReplicas`, `maxReplicas` and `averageUtilization` are the defaults in `values.yaml` (`1`, `100`, `80`). Memory stayed out because `targetMemoryUtilizationPercentage` is commented out. The HPA names the Deployment through the same fullname helper, so the scale target is `demo-demo-chart`, matching `metadata.name` on the Deployment. We did not apply this HPA. Part 25 of the series is where an HPA ran against metrics-server. This render only shows the YAML the chart would submit.

`helm template demo demo-chart --set ingress.enabled=true` added a fifth kind, `Ingress`, from `templates/ingress.yaml`, and still emitted the ServiceAccount, Service, Deployment and test Pod. The ingress template's first line is `{{- if .Values.ingress.enabled -}}`. Inside it, `ingressClassName` is emitted only `with .Values.ingress.className`, and TLS is emitted only when `ingress.tls` is set. The default `className` is `""` and `tls` is `[]`, so those blocks stay quiet until you set them. We did not quote the whole Ingress here. The fact we checked is that the kind appears once `enabled` is true and is absent when it is false.

## Helpers: why the name is demo-demo-chart

`_helpers.tpl` defines `demo-chart.name`, `demo-chart.fullname`, `demo-chart.chart`, `demo-chart.labels`, `demo-chart.selectorLabels` and `demo-chart.serviceAccountName`. The [named templates page](https://helm.sh/docs/chart_template_guide/named_templates/) says a file whose name begins with `_` is not rendered as a Kubernetes object. These defines print nothing until a template calls them. Names are global across the chart and its subcharts, so the prefix is the chart name.

`demo-chart.fullname` is why the objects are `demo-demo-chart`. The logic in the file:

1. If `fullnameOverride` is set, use it, truncated to 63 characters, with a trailing hyphen trimmed.
2. Otherwise take `nameOverride` or the chart name. If the release name already contains that string, use the release name alone.
3. Otherwise `printf "%s-%s"` the release name and the chart name, then the same 63-character trim.

Release `demo` does not contain `demo-chart`, so the printf runs: `demo-demo-chart`. The 63-character cap is the comment's nod to DNS label length on names Kubernetes stores. `demo-chart.chart` prints `demo-chart-0.1.0` by joining chart name and version and replacing `+` with `_`. That is the `helm.sh/chart` label. `demo-chart.labels` calls the chart helper and the selector helper, adds `app.kubernetes.io/version` when `AppVersion` is set, and sets `app.kubernetes.io/managed-by` from `.Release.Service`.

Part 57 is where `include`, `template` and the dot get their own chart. The pattern is already this file: every call site passes the root dot (`.`) and pipes `include` through `nindent`.

## The helper file, as helm create wrote it

`_helpers.tpl` is 62 lines in this scaffold. It is the whole naming policy. The rendered names are this file plus the release name you pass to `helm template`.

```yaml
{{/*
Expand the name of the chart.
*/}}
{{- define "demo-chart.name" -}}
{{- default .Chart.Name .Values.nameOverride | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "demo-chart.fullname" -}}
{{- if .Values.fullnameOverride }}
{{- .Values.fullnameOverride | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- $name := default .Chart.Name .Values.nameOverride }}
{{- if contains $name .Release.Name }}
{{- .Release.Name | trunc 63 | trimSuffix "-" }}
{{- else }}
{{- printf "%s-%s" .Release.Name $name | trunc 63 | trimSuffix "-" }}
{{- end }}
{{- end }}
{{- end }}

{{- define "demo-chart.chart" -}}
{{- printf "%s-%s" .Chart.Name .Chart.Version | replace "+" "_" | trunc 63 | trimSuffix "-" }}
{{- end }}

{{- define "demo-chart.labels" -}}
helm.sh/chart: {{ include "demo-chart.chart" . }}
{{ include "demo-chart.selectorLabels" . }}
{{- if .Chart.AppVersion }}
app.kubernetes.io/version: {{ .Chart.AppVersion | quote }}
{{- end }}
app.kubernetes.io/managed-by: {{ .Release.Service }}
{{- end }}

{{- define "demo-chart.selectorLabels" -}}
app.kubernetes.io/name: {{ include "demo-chart.name" . }}
app.kubernetes.io/instance: {{ .Release.Name }}
{{- end }}

{{- define "demo-chart.serviceAccountName" -}}
{{- if .Values.serviceAccount.create }}
{{- default (include "demo-chart.fullname" .) .Values.serviceAccount.name }}
{{- else }}
{{- default "default" .Values.serviceAccount.name }}
{{- end }}
{{- end }}
```

`define` blocks are trimmed with dashes so a caller that writes `include ... | nindent 4` does not inherit a blank line from the helper itself. `demo-chart.name` is `nameOverride` or the chart name, truncated. `demo-chart.labels` calls `include` on two other defines and passes `.` each time. A label helper that forgot the dot would call `demo-chart.chart` with an empty scope. Part 57 shows that failure mode on a smaller chart. Here every call passes the root.

`replace "+" "_"` in `demo-chart.chart` matters when a version is `1.2.3+build`. The label value cannot keep the plus. Our version is `0.1.0`, so the rendered label is `demo-chart-0.1.0` with nothing replaced. The pipeline is still there.

`app.kubernetes.io/managed-by` is `.Release.Service`. For this client that string is `Helm`. It is not the chart name and not the release name.

## image.tag and nameOverride, rendered

```bash rail=helm-image-tag
helm template demo demo-chart --set image.tag=1.27.4 --show-only templates/deployment.yaml
```

The container line became `image: "nginx:1.27.4"`. `default` only substitutes `appVersion` when `image.tag` is empty. A set tag wins, which is the same precedence as `replicaCount`. The repository stayed `nginx` because we did not set `image.repository`.

```bash rail=helm-name-override
helm template demo demo-chart --set nameOverride=web --show-only templates/service.yaml
```

```text
name: demo-web
labels:
  helm.sh/chart: demo-chart-0.1.0
  app.kubernetes.io/name: web
  app.kubernetes.io/instance: demo
```

`nameOverride` changes `demo-chart.name`. The fullname helper then prints `demo-web`, because the release name `demo` does not contain `web`. The name label becomes `web`. The chart label stays `demo-chart-0.1.0`, because `demo-chart.chart` reads `.Chart.Name` from `Chart.yaml`, not `nameOverride`. Three different strings, three different fields. `fullnameOverride` (below) replaces the object name only. `nameOverride` changes the name that gets combined with the release. Neither one edits `Chart.yaml`.

## The values file and the Deployment, quoted from disk

Read the quoted `values.yaml` against the four-document render. `replicaCount: 1` is the Deployment's `replicas: 1`. `image.repository: nginx` and an empty `image.tag` become `nginx:1.16.0` only because `deployment.yaml` pipes the empty tag through `default .Chart.AppVersion`, and `Chart.yaml` says `"1.16.0"`. `service.type: ClusterIP` and `service.port: 80` are the Service. `ingress.enabled: false`, `httpRoute.enabled: false` and `autoscaling.enabled: false` are why those three templates emitted nothing. `resources: {}` is why the container has no resources block: the `with` in the Deployment treats an empty map as false. The probe maps are not empty, so both `httpGet` probes are in the render, path `/`, port name `http`, which matches the container port name in the same file.

The quoted NOTES file is the other half of `service.type`. Its last branch is ClusterIP, and that is the branch the default values select. It shells out to `kubectl` only after an install, which we did not do. The LoadBalancer branch in the same file is what you would see if the Service type render from `--set service.type=LoadBalancer` had been installed. The template and the values disagree until render time, and NOTES is rendered with the same values as the Service.



`helm create` writes comments into `values.yaml` that point at Kubernetes docs for replicas, images, Services, probes and autoscaling. The file on this VM is the input every default render used. Quoting it keeps the later `--set` experiments attached to a real default. The generated comments are the chart's, not ours.

```yaml
# Default values for demo-chart.
# This is a YAML-formatted file.
# Declare variables to be passed into your templates.

# This will set the replicaset count more information can be found here: https://kubernetes.io/docs/concepts/workloads/controllers/replicaset/
replicaCount: 1

# This sets the container image more information can be found here: https://kubernetes.io/docs/concepts/containers/images/
image:
  repository: nginx
  # This sets the pull policy for images.
  pullPolicy: IfNotPresent
  # Overrides the image tag whose default is the chart appVersion.
  tag: ""

# This is for the secrets for pulling an image from a private repository more information can be found here: https://kubernetes.io/docs/tasks/configure-pod-container/pull-image-private-registry/
imagePullSecrets: []
# This is to override the chart name.
nameOverride: ""
fullnameOverride: ""

# This section builds out the service account more information can be found here: https://kubernetes.io/docs/concepts/security/service-accounts/
serviceAccount:
  # Specifies whether a service account should be created
  create: true
  # Automatically mount a ServiceAccount's API credentials?
  automount: true
  # Annotations to add to the service account
  annotations: {}
  # The name of the service account to use.
  # If not set and create is true, a name is generated using the fullname template
  name: ""

# This is for setting Kubernetes Annotations to a Pod.
# For more information checkout: https://kubernetes.io/docs/concepts/overview/working-with-objects/annotations/
podAnnotations: {}
# This is for setting Kubernetes Labels to a Pod.
# For more information checkout: https://kubernetes.io/docs/concepts/overview/working-with-objects/labels/
podLabels: {}

podSecurityContext: {}
  # fsGroup: 2000

securityContext: {}
  # capabilities:
  #   drop:
  #   - ALL
  # readOnlyRootFilesystem: true
  # runAsNonRoot: true
  # runAsUser: 1000

# This is for setting up a service more information can be found here: https://kubernetes.io/docs/concepts/services-networking/service/
service:
  # This sets the service type more information can be found here: https://kubernetes.io/docs/concepts/services-networking/service/#publishing-services-service-types
  type: ClusterIP
  # This sets the ports more information can be found here: https://kubernetes.io/docs/concepts/services-networking/service/#field-spec-ports
  port: 80

# This block is for setting up the ingress for more information can be found here: https://kubernetes.io/docs/concepts/services-networking/ingress/
ingress:
  enabled: false
  className: ""
  annotations: {}
    # kubernetes.io/ingress.class: nginx
    # kubernetes.io/tls-acme: "true"
  hosts:
    - host: chart-example.local
      paths:
        - path: /
          pathType: ImplementationSpecific
  tls: []
  #  - secretName: chart-example-tls
  #    hosts:
  #      - chart-example.local

# -- Expose the service via gateway-api HTTPRoute
# Requires Gateway API resources and suitable controller installed within the cluster
# (see: https://gateway-api.sigs.k8s.io/guides/)
httpRoute:
  # HTTPRoute enabled.
  enabled: false
  # HTTPRoute annotations.
  annotations: {}
  # Which Gateways this Route is attached to.
  parentRefs:
  - name: gateway
    sectionName: http
    # namespace: default
  # Hostnames matching HTTP header.
  hostnames:
  - chart-example.local
  # List of rules and filters applied.
  rules:
  - matches:
    - path:
        type: PathPrefix
        value: /headers
  #   filters:
  #   - type: RequestHeaderModifier
  #     requestHeaderModifier:
  #       set:
  #       - name: My-Overwrite-Header
  #         value: this-is-the-only-value
  #       remove:
  #       - User-Agent
  # - matches:
  #   - path:
  #       type: PathPrefix
  #       value: /echo
  #     headers:
  #     - name: version
  #       value: v2

resources: {}
  # We usually recommend not to specify default resources and to leave this as a conscious
  # choice for the user. This also increases chances charts run on environments with little
  # resources, such as Minikube. If you do want to specify resources, uncomment the following
  # lines, adjust them as necessary, and remove the curly braces after 'resources:'.
  # limits:
  #   cpu: 100m
  #   memory: 128Mi
  # requests:
  #   cpu: 100m
  #   memory: 128Mi

# This is to setup the liveness and readiness probes more information can be found here: https://kubernetes.io/docs/tasks/configure-pod-container/configure-liveness-readiness-startup-probes/
livenessProbe:
  httpGet:
    path: /
    port: http
readinessProbe:
  httpGet:
    path: /
    port: http

# This section is for setting up autoscaling more information can be found here: https://kubernetes.io/docs/concepts/workloads/autoscaling/
autoscaling:
  enabled: false
  minReplicas: 1
  maxReplicas: 100
  targetCPUUtilizationPercentage: 80
  # targetMemoryUtilizationPercentage: 80

# Additional volumes on the output Deployment definition.
volumes: []
# - name: foo
#   secret:
#     secretName: mysecret
#     optional: false

# Additional volumeMounts on the output Deployment definition.
volumeMounts: []
# - name: foo
#   mountPath: "/etc/foo"
#   readOnly: true

nodeSelector: {}

tolerations: []

affinity: {}
```


`templates/deployment.yaml` is the file that turns `replicaCount`, `image`, the probes and the empty `resources` map into the Deployment we rendered. The `if not .Values.autoscaling.enabled` around `replicas` is the branch we flipped later. `toYaml` on probes, resources, selectors and affinity is why an empty map disappears and a merged probe map is printed whole.

```yaml
apiVersion: apps/v1
kind: Deployment
metadata:
  name: {{ include "demo-chart.fullname" . }}
  labels:
    {{- include "demo-chart.labels" . | nindent 4 }}
spec:
  {{- if not .Values.autoscaling.enabled }}
  replicas: {{ .Values.replicaCount }}
  {{- end }}
  selector:
    matchLabels:
      {{- include "demo-chart.selectorLabels" . | nindent 6 }}
  template:
    metadata:
      {{- with .Values.podAnnotations }}
      annotations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      labels:
        {{- include "demo-chart.labels" . | nindent 8 }}
        {{- with .Values.podLabels }}
        {{- toYaml . | nindent 8 }}
        {{- end }}
    spec:
      {{- with .Values.imagePullSecrets }}
      imagePullSecrets:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      serviceAccountName: {{ include "demo-chart.serviceAccountName" . }}
      {{- with .Values.podSecurityContext }}
      securityContext:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      containers:
        - name: {{ .Chart.Name }}
          {{- with .Values.securityContext }}
          securityContext:
            {{- toYaml . | nindent 12 }}
          {{- end }}
          image: "{{ .Values.image.repository }}:{{ .Values.image.tag | default .Chart.AppVersion }}"
          imagePullPolicy: {{ .Values.image.pullPolicy }}
          ports:
            - name: http
              containerPort: {{ .Values.service.port }}
              protocol: TCP
          {{- with .Values.livenessProbe }}
          livenessProbe:
            {{- toYaml . | nindent 12 }}
          {{- end }}
          {{- with .Values.readinessProbe }}
          readinessProbe:
            {{- toYaml . | nindent 12 }}
          {{- end }}
          {{- with .Values.resources }}
          resources:
            {{- toYaml . | nindent 12 }}
          {{- end }}
          {{- with .Values.volumeMounts }}
          volumeMounts:
            {{- toYaml . | nindent 12 }}
          {{- end }}
      {{- with .Values.volumes }}
      volumes:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.nodeSelector }}
      nodeSelector:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.affinity }}
      affinity:
        {{- toYaml . | nindent 8 }}
      {{- end }}
      {{- with .Values.tolerations }}
      tolerations:
        {{- toYaml . | nindent 8 }}
      {{- end }}
```


`templates/NOTES.txt` is the post-install message. `helm template` did not print it. The file is still a template: it branches on `httpRoute`, then ingress, then Service type. The ClusterIP branch, which is the one our default values select, tells the reader to port-forward. We did not run that kubectl.

```text
1. Get the application URL by running these commands:
{{- if .Values.httpRoute.enabled }}
{{- if .Values.httpRoute.hostnames }}
    export APP_HOSTNAME={{ .Values.httpRoute.hostnames | first }}
{{- else }}
    export APP_HOSTNAME=$(kubectl get --namespace {{(first .Values.httpRoute.parentRefs).namespace | default .Release.Namespace }} gateway/{{ (first .Values.httpRoute.parentRefs).name }} -o jsonpath="{.spec.listeners[0].hostname}")
  {{- end }}
{{- if and .Values.httpRoute.rules (first .Values.httpRoute.rules).matches (first (first .Values.httpRoute.rules).matches).path.value }}
    echo "Visit http://$APP_HOSTNAME{{ (first (first .Values.httpRoute.rules).matches).path.value }} to use your application"

    NOTE: Your HTTPRoute depends on the listener configuration of your gateway and your HTTPRoute rules.
    The rules can be set for path, method, header and query parameters.
    You can check the gateway configuration with 'kubectl get --namespace {{(first .Values.httpRoute.parentRefs).namespace | default .Release.Namespace }} gateway/{{ (first .Values.httpRoute.parentRefs).name }} -o yaml'
{{- end }}
{{- else if .Values.ingress.enabled }}
{{- range $host := .Values.ingress.hosts }}
  {{- range .paths }}
  http{{ if $.Values.ingress.tls }}s{{ end }}://{{ $host.host }}{{ .path }}
  {{- end }}
{{- end }}
{{- else if contains "NodePort" .Values.service.type }}
  export NODE_PORT=$(kubectl get --namespace {{ .Release.Namespace }} -o jsonpath="{.spec.ports[0].nodePort}" services {{ include "demo-chart.fullname" . }})
  export NODE_IP=$(kubectl get nodes --namespace {{ .Release.Namespace }} -o jsonpath="{.items[0].status.addresses[0].address}")
  echo http://$NODE_IP:$NODE_PORT
{{- else if contains "LoadBalancer" .Values.service.type }}
     NOTE: It may take a few minutes for the LoadBalancer IP to be available.
           You can watch its status by running 'kubectl get --namespace {{ .Release.Namespace }} svc -w {{ include "demo-chart.fullname" . }}'
  export SERVICE_IP=$(kubectl get svc --namespace {{ .Release.Namespace }} {{ include "demo-chart.fullname" . }} --template "{{"{{ range (index .status.loadBalancer.ingress 0) }}{{.}}{{ end }}"}}")
  echo http://$SERVICE_IP:{{ .Values.service.port }}
{{- else if contains "ClusterIP" .Values.service.type }}
  export POD_NAME=$(kubectl get pods --namespace {{ .Release.Namespace }} -l "app.kubernetes.io/name={{ include "demo-chart.name" . }},app.kubernetes.io/instance={{ .Release.Name }}" -o jsonpath="{.items[0].metadata.name}")
  export CONTAINER_PORT=$(kubectl get pod --namespace {{ .Release.Namespace }} $POD_NAME -o jsonpath="{.spec.containers[0].ports[0].containerPort}")
  echo "Visit http://127.0.0.1:8080 to use your application"
  kubectl --namespace {{ .Release.Namespace }} port-forward $POD_NAME 8080:$CONTAINER_PORT
{{- end }}
```


## Names: override, or let the release swallow the chart name

The fullname helper has three outcomes. We rendered two of them besides the default `demo-demo-chart`.

```bash rail=helm-names
helm template demo demo-chart --set fullnameOverride=custom-name --show-only templates/service.yaml
helm template demo-chart demo-chart --show-only templates/service.yaml
```

`fullnameOverride=custom-name` set the Service name to `custom-name`. The labels did not all follow. `app.kubernetes.io/instance` stayed `demo`, because that value is `.Release.Name`, and `helm.sh/chart` stayed `demo-chart-0.1.0`, because that value is the chart name and chart version. The override replaces the computed fullname. It does not rename the release or the chart.

The second command uses release name `demo-chart` and chart name `demo-chart`. The helper sees that the release name already contains the chart name, so it uses the release name alone. The Service `metadata.name` rendered as `demo-chart`, not `demo-chart-demo-chart`. The comment in `_helpers.tpl` describes this branch as the way to avoid a doubled name. It compares strings. Release `demo-chart-extra` also contains `demo-chart`, so it would take the same branch and the name would be the whole release name, truncated at 63 characters. Release `demo` does not contain `demo-chart`, which is why the default render inserts the hyphen.

`nameOverride` changes the chart name used inside that test, not the release name. We left it empty. An empty string is the chart's own name, via `default`.

## What lint says when the chart cannot be loaded

The successful lint was an info line. A chart with no `version` is an error. We copied `demo-chart` to `/tmp/helm-lab/bad-chart` and deleted the `version:` line from its `Chart.yaml`. The original chart was left intact.

```bash rail=helm-lint-bad
helm lint bad-chart
```

```text
==> Linting bad-chart
[ERROR] Chart.yaml: version is required
[INFO] Chart.yaml: icon is recommended
[ERROR] templates/: validation: chart.metadata.version is required
[ERROR] : unable to load chart
	validation: chart.metadata.version is required

Error: 1 chart(s) linted, 1 chart(s) failed
```

Exit status was 1. `[ERROR]` and `failed` are the words to trust. The icon info is still printed on a chart that already failed. `version` is required because the package name, the `helm.sh/chart` label and the release history all need a chart version. We did not package `bad-chart`.

## How the files on disk become the four documents

`serviceaccount.yaml` is wrapped in `if .Values.serviceAccount.create`. Inside, the name comes from `demo-chart.serviceAccountName`, the labels from `demo-chart.labels`, and `automountServiceAccountToken` from `serviceAccount.automount`. All three defaults are on, so the rendered account is `demo-demo-chart` with automount true. Set `serviceAccount.create` to false and this document disappears. The Deployment would then use `serviceAccount.name` or the string `default`, which is the `else` branch of the helper. We did not render that branch. The `if` is the same shape as ingress and the HPA: the file is in the chart either way.

`service.yaml` is unconditional. `type` and `port` are values. `targetPort: http` is a literal in the template, and it matches the container port name `http`, not a number. The selector is `selectorLabels` only. If you add a label to the Pod through `podLabels`, it shows up on the Pod and not in the selector, so the Service still matches. If you change `selectorLabels` without changing the Pod labels, the Service matches nothing. The scaffold keeps those two helpers tied together.

`deployment.yaml` writes `replicas` only when autoscaling is off. The selector is indented `nindent 6` because it sits under `matchLabels`. The Pod labels use `nindent 8` because they sit deeper. Those integers are the YAML columns, not a Helm setting. `imagePullSecrets`, `podSecurityContext`, `securityContext`, `resources`, `volumeMounts`, `volumes`, `nodeSelector`, `affinity` and `tolerations` are all `with` blocks on empty defaults (`{}` or `[]`). An empty collection is false, so the blocks are omitted. That is why the rendered Deployment has no `resources:` key at all. Part 11 of this series is where requests and limits change scheduling. This chart ships them unset, and the comment in `values.yaml` says that is deliberate so a small cluster such as Minikube can still run the chart.

`tests/test-connection.yaml` builds the Pod name with `printf`-style include: `"{{ include "demo-chart.fullname" . }}-test-connection"`. The wget argument uses the same fullname and `.Values.service.port`, which rendered as `demo-demo-chart:80`. The hook annotation is a string, `"helm.sh/hook": test`. `helm template` includes hook manifests in the output. It does not execute them.

`NOTES.txt` is a template that is not a Kubernetes object. The branch order in the file we opened is `httpRoute`, then `ingress`, then `NodePort`, then `LoadBalancer`, then `ClusterIP`. The ClusterIP branch prints a `kubectl port-forward` to 127.0.0.1:8080. The LoadBalancer branch says the IP may take a few minutes and shows a `kubectl get svc` template. Those strings are what Helm would print after a successful install. `helm template` did not print them, and `--show-only` could not find `templates/NOTES.txt` or `NOTES.txt`. We read the file from the directory.

`.helmignore` uses shell globs, one pattern per line, with `!` as negation. The generated patterns skip VCS directories and editor files. They do not skip `tests/` or files whose names start with `_`. Both are in the tarball we listed. Ignore rules decide what goes into the archive. They do not decide what `helm template` renders. A stray `*.bak` next to `values.yaml` would be left out of the package and would still confuse you when you render the directory. We had no such file.

## Lint and package

![helm lint reads the chart, helm package writes a tarball, helm template prints YAML. helm install would be the step that talks to the cluster.](/diagrams/k8s-from-zero-56-helm-first-chart/render-pipeline.svg)

```bash rail=helm-lint
helm lint demo-chart
```

```text
==> Linting demo-chart
[INFO] Chart.yaml: icon is recommended

1 chart(s) linted, 0 chart(s) failed
```

`[INFO]` is not a failure. The summary line is `0 chart(s) failed`. The missing `icon` is a URL `Chart.yaml` can carry so catalogs can show a picture. The scaffold does not set one. A failed lint is a non-zero exit and the word `failed` in that count. We did not have one.

```bash rail=helm-package
helm package demo-chart
```

```text
Successfully packaged chart and saved it to: /tmp/helm-lab/demo-chart-0.1.0.tgz
```

The file:

```text
-rw-r--r-- 1 ubuntu ubuntu 4922 Dec  1 15:39 /tmp/helm-lab/demo-chart-0.1.0.tgz
```

The archive name is `name` plus `version` from `Chart.yaml`. 4922 bytes is this scaffold, not the Bitnami nginx chart from part 55 (that one was 62219 bytes and includes a dependency). `tar -tzf demo-chart-0.1.0.tgz` listed:

```text
demo-chart/Chart.yaml
demo-chart/values.yaml
demo-chart/templates/NOTES.txt
demo-chart/templates/_helpers.tpl
demo-chart/templates/deployment.yaml
demo-chart/templates/hpa.yaml
demo-chart/templates/httproute.yaml
demo-chart/templates/ingress.yaml
demo-chart/templates/service.yaml
demo-chart/templates/serviceaccount.yaml
demo-chart/templates/tests/test-connection.yaml
demo-chart/.helmignore
```

`charts/` was empty, so it does not appear. Disabled templates are still in the archive. Packaging does not apply the `if` flags. Those flags run at render time. `.helmignore` itself is inside the tarball this `helm package` wrote. The patterns in it apply to files being considered for the archive. They do not describe a cluster install.

`sha256sum` of that file printed `fcabcd7c73b19a96cf472e828a653e268be570caf6559833f0ccabc459592e2f`. That hash is this build of this directory on this VM. A later edit to a template changes it. Helm 4's release notes mention reproducible archives. We packaged with v3.22.1 and recorded the hash we got. We did not compare it to a second machine.

The using-helm page lists the sources Helm accepts when you do install: a repository chart (`bitnami/nginx`), a `.tgz`, an unpacked directory, or an `https://` URL of a chart archive. `demo-chart` and `demo-chart-0.1.0.tgz` are the second and third of those, sitting in `/tmp/helm-lab`. `helm install demo ./demo-chart` would send the rendered manifests to the API server and store revision 1. We did not run it.

## When it goes wrong

**The image tag looks like a chart version.** `nginx:1.16.0` is `appVersion`, and `0.1.0` is the chart version. They meet in different places: the image reference, and the `helm.sh/chart` label `demo-chart-0.1.0`. Setting `image.tag` replaces only the image side.

**`replicas` disappeared.** `autoscaling.enabled=true` removes the key instead of setting it to zero. The HPA is then the object that owns the count. A render that shows neither `replicas` nor an HPA means the two templates disagree about the flag, which this scaffold does not do.

**Lint said INFO and you treated it as an error.** The line we got is `[INFO] Chart.yaml: icon is recommended` and `0 chart(s) failed`. Add an `icon` if a catalog needs one. The chart still packaged.

**`helm template --show-only templates/NOTES.txt` failed.** That was the error string on v3.22.1. NOTES is not in the manifest list `show-only` searched. Read the file, or install into a cluster and let Helm print it. We did the first and not the second.

**The test Pod is not a running check.** `helm template` prints the hook. `helm test` would run it, after an install, against the Service DNS name. wget to `demo-demo-chart:80` needs that Service to exist in a cluster. Ours does not.

**Package included the ingress you thought was disabled.** The tarball lists `ingress.yaml` because the file is part of the chart. `ingress.enabled` is a value, applied when the template runs. `helm package` does not ask for values.

**Lint failed closed.** `bad-chart` without `version` printed `[ERROR] Chart.yaml: version is required` and `1 chart(s) failed`. The icon info line was still there. Read the summary count.

**fullnameOverride renamed the object and not the release.** The Service became `custom-name` while `app.kubernetes.io/instance` stayed `demo`. A release name that already contains the chart name, which we tried with release `demo-chart`, drops the extra prefix and renders `demo-chart`.

## Cheat sheet

| Path or command | Role on this run |
|---|---|
| `helm create demo-chart` | printed `Creating demo-chart` |
| `Chart.yaml` | `version: 0.1.0`, `appVersion: "1.16.0"`, `type: application` |
| `values.yaml` | `replicaCount: 1`, nginx, ClusterIP port 80, autoscaling off |
| `templates/_helpers.tpl` | named templates, not a manifest |
| `helm template demo demo-chart` | four documents, names `demo-demo-chart` |
| image line | `nginx:1.16.0` |
| `--set service.type=LoadBalancer` | Service type only |
| `--set autoscaling.enabled=true` | no `replicas` key, HPA min 1 max 100 CPU 80 |
| `helm lint demo-chart` | 0 failed, icon recommended |
| `helm package demo-chart` | `demo-chart-0.1.0.tgz`, 4922 bytes |

## Recap

- `helm create` on v3.22.1 wrote Chart.yaml, values, an empty `charts/` directory, `.helmignore`, and the templates listed above.
- `helm template demo demo-chart` rendered a ServiceAccount, a ClusterIP Service, a Deployment at one replica of `nginx:1.16.0`, and a test hook Pod. Ingress, HPA and HTTPRoute stayed out.
- Turning autoscaling on removed `replicas` from the Deployment and rendered an `autoscaling/v2` HPA at 1 to 100 replicas, CPU utilization 80.
- `helm lint` reported zero failures and an info line about `icon`. `helm package` wrote `/tmp/helm-lab/demo-chart-0.1.0.tgz`.
- Nothing was applied. Install remains a cluster step.

*Output quoted here is from Helm v3.22.1 on 1 Dec 2026. Chart fields follow [helm.sh/docs/topics/charts](https://helm.sh/docs/topics/charts/) and the Chart.yaml comments helm create wrote. Helper rules follow [named templates](https://helm.sh/docs/chart_template_guide/named_templates/). Kubernetes® is a registered trademark of The Linux Foundation.*

```rail
id: "helm-create"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client, v3.22.1 on this VM."
      - token: "create"
        text: "Write a starter chart directory: Chart.yaml, values.yaml, .helmignore, charts/, and templates/."
      - token: "demo-chart"
        text: "The directory name and the chart name. The command printed Creating demo-chart."
```

```rail
id: "chart-yaml"
items:
  - kind: "explain"
    label: "Explain this file"
    lines:
      - token: "apiVersion: v2"
        text: "Chart API version used by this scaffold. Helm 4's overview says v2 charts continue to work."
      - token: "name: demo-chart"
        text: "Chart name. It is the prefix on helper defines and part of the packaged filename."
      - token: "type: application"
        text: "This chart can be installed. A library chart only supplies helpers and cannot be deployed."
      - token: "version: 0.1.0"
        text: "The chart version. helm package used it in demo-chart-0.1.0.tgz. Bump it when templates change."
      - token: "appVersion: \"1.16.0\""
        text: "Application version. The Deployment uses it as the image tag when image.tag is empty."
```

```rail
id: "helm-template"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Merge templates and values and print YAML. It does not call the API server."
      - token: "demo"
        text: "Release name. With this chart it is the first half of demo-demo-chart."
      - token: "demo-chart"
        text: "Path to the unpacked chart. The second half of the object name is the chart name."
```

```rail
id: "helm-template-set"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render only. The Service type change exists in stdout, not in the cluster."
      - token: "demo"
        text: "Release name, unchanged from the default render."
      - token: "demo-chart"
        text: "The same chart directory."
      - token: "--set"
        text: "Override one value after values.yaml. Part 55 showed --set winning over -f files."
      - token: "service.type=LoadBalancer"
        text: "Sets the Service type. The rendered spec said type: LoadBalancer and kept port 80."
```

```rail
id: "helm-template-hpa"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the chart. --show-only limits which template file is printed."
      - token: "--set"
        text: "Turn on the branch both templates test."
      - token: "autoscaling.enabled=true"
        text: "Deployment omits replicas. hpa.yaml emits a HorizontalPodAutoscaler."
      - token: "--show-only"
        text: "Print one template. We ran it twice, once for the Deployment and once for the HPA."
      - token: "templates/deployment.yaml"
        text: "The rendered spec had a selector and no replicas key."
      - token: "templates/hpa.yaml"
        text: "autoscaling/v2 HPA named demo-demo-chart, minReplicas 1, maxReplicas 100, CPU averageUtilization 80."
```

```rail
id: "helm-image-tag"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render the Deployment. The image line is the check."
      - token: "--set"
        text: "Set image.tag. values.yaml leaves that key empty so appVersion is used."
      - token: "image.tag=1.27.4"
        text: "The rendered image was nginx:1.27.4. appVersion 1.16.0 was not used."
      - token: "templates/deployment.yaml"
        text: "The template builds the image from repository, a colon, and tag or AppVersion."
```

```rail
id: "helm-name-override"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "--set"
        text: "Set nameOverride. This is not fullnameOverride."
      - token: "nameOverride=web"
        text: "demo-chart.name becomes web. The Service was named demo-web. The name label was web. The chart label stayed demo-chart-0.1.0."
      - token: "templates/service.yaml"
        text: "The Service name comes from demo-chart.fullname, which uses nameOverride when fullnameOverride is empty."
```

```rail
id: "helm-names"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "template"
        text: "Render. Both commands print a Service and do not install it."
      - token: "--set"
        text: "Override fullnameOverride for the first command only."
      - token: "fullnameOverride=custom-name"
        text: "The Service name became custom-name. The instance label stayed demo, the release name."
      - token: "demo-chart"
        text: "Used once as the chart path and once as the release name. When the release name contains the chart name, the Service is named demo-chart."
      - token: "--show-only"
        text: "Print templates/service.yaml so the metadata.name line is the thing to read."
      - token: "templates/service.yaml"
        text: "The template sets the name from demo-chart.fullname."
```

```rail
id: "helm-lint-bad"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "lint"
        text: "Validate the chart. This run failed."
      - token: "bad-chart"
        text: "A copy of demo-chart with the version line removed from Chart.yaml. Output: version is required, and 1 chart(s) failed. Exit status 1."
```

```rail
id: "helm-lint"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "lint"
        text: "Check that the chart is well formed. It does not install the chart."
      - token: "demo-chart"
        text: "The chart directory. The run printed an INFO that icon is recommended, and 0 chart(s) failed."
```

```rail
id: "helm-package"
items:
  - kind: "explain"
    label: "Explain this command"
    lines:
      - token: "helm"
        text: "The Helm client."
      - token: "package"
        text: "Write a versioned .tgz of the chart. The using-helm page lists a .tgz as one of the sources helm install accepts."
      - token: "demo-chart"
        text: "The directory to archive. Output was /tmp/helm-lab/demo-chart-0.1.0.tgz, 4922 bytes. Disabled templates are inside the archive."
```
