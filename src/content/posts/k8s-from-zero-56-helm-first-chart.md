---
title: "Kubernetes from Zero, part 56: your first Helm chart"
description: "Run helm create, walk the chart directory Helm writes, and render manifests with helm template before any cluster install."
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
  verified: "helm create demo-chart and helm template on Helm v3.22.1, 1 Dec 2026"
  claimed: "Rendered YAML was not applied with kubectl or helm install"
verdict: "helm create writes a runnable chart, and helm template turns that chart plus values into YAML without talking to a cluster."
sources:
  - title: "Using Helm"
    url: https://helm.sh/docs/intro/using_helm/
  - title: "Named templates (Helm)"
    url: https://helm.sh/docs/chart_template_guide/named_templates/
  - title: "Charts (Helm)"
    url: https://helm.sh/docs/topics/charts/
  - title: "Kubernetes from Zero, part 55: Helm charts, releases, revisions and values"
    url: https://aitamer.news/posts/k8s-from-zero-55-helm-basics/
---

[Part 55](https://aitamer.news/posts/k8s-from-zero-55-helm-basics/) named charts, releases and the order of value overrides. This lesson builds the chart those overrides land on. `helm create` writes a starter tree. `helm template` renders it to YAML. Both commands ran here on Helm **v3.22.1**. The YAML was not applied.

## What you will build

A directory named `demo-chart`, a reading of `Chart.yaml` and the default values, and a local render whose object names you can match to the release name.

## Create the chart

The [using Helm](https://helm.sh/docs/intro/using_helm/) page points at `helm create` as the short way to start a chart. On this VM:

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

![Chart.yaml, values.yaml and charts/ sit at the root. templates/ holds manifests plus _helpers.tpl, which is not emitted.](/diagrams/k8s-from-zero-56-helm-first-chart/chart-directory-map.svg)

`Chart.yaml` from this run:

```yaml rail=chart-yaml
apiVersion: v2
name: demo-chart
description: A Helm chart for Kubernetes
type: application
version: 0.1.0
appVersion: "1.16.0"
```

`version` is the chart's own version. The file's comment says to bump it when templates change, and that it should follow semantic versioning. `appVersion` is the application version the chart deploys. Here it is the string `"1.16.0"`. `type: application` means the chart can be installed. The same file's comment says a library chart only supplies helpers and cannot be deployed.

`charts/` is empty until you vendor dependencies. `.helmignore` lists paths `helm package` should skip, the same idea as a gitignore.

Default `values.yaml` starts with `replicaCount: 1`, an image repository of `nginx` with an empty `tag`, and a Service `type: ClusterIP` on port `80`. Ingress is `enabled: false`. This Helm also writes an `httpRoute` block, commented as optional Gateway API exposure. Lesson 57 is where the `{{ }}` actions inside the templates get their own treatment. Here we treat the files as inputs to the renderer.

## Templates plus values

![Templates plus values.yaml render to a ServiceAccount, a Service, a Deployment and a test Pod. --set can change the Service type.](/diagrams/k8s-from-zero-56-helm-first-chart/template-plus-values-equals-manifest.svg)

```bash rail=helm-template
helm template demo demo-chart
```

The first argument is the release name (`demo`). The second is the chart directory. The command printed four YAML documents and no error. The kinds and names:

```text
# Source: demo-chart/templates/serviceaccount.yaml
kind: ServiceAccount
  name: demo-demo-chart
# Source: demo-chart/templates/service.yaml
kind: Service
  name: demo-demo-chart
# Source: demo-chart/templates/deployment.yaml
kind: Deployment
  name: demo-demo-chart
# Source: demo-chart/templates/tests/test-connection.yaml
kind: Pod
  name: "demo-demo-chart-test-connection"
```

The Service and the Deployment spec, trimmed to the fields we checked:

```yaml rail=rendered-service
spec:
  type: ClusterIP
  ports:
    - port: 80
      targetPort: http
      protocol: TCP
      name: http
```

```yaml rail=rendered-deploy
spec:
  replicas: 1
  template:
    spec:
      serviceAccountName: demo-demo-chart
      containers:
        - name: demo-chart
          image: "nginx:1.16.0"
          imagePullPolicy: IfNotPresent
```

The image tag is the chart `appVersion` because `image.tag` in values is empty. Labels on every object included `app.kubernetes.io/instance: demo` and `app.kubernetes.io/managed-by: Helm`. The test Pod carries the annotation `"helm.sh/hook": test` and runs `wget` against `demo-demo-chart:80`. Ingress, HPA and HTTPRoute templates stayed out of the render because their values leave them disabled.

The same template with one override:

```bash rail=helm-template-set
helm template demo demo-chart --set service.type=LoadBalancer
```

The Service line changed to `type: LoadBalancer`. Port 80 stayed. That is the precedence from part 55, visible in stdout.

`_helpers.tpl` defines `demo-chart.name`, `demo-chart.fullname`, `demo-chart.chart`, `demo-chart.labels`, `demo-chart.selectorLabels` and `demo-chart.serviceAccountName`. The [named templates page](https://helm.sh/docs/chart_template_guide/named_templates/) says a file whose name begins with `_` is not rendered as a Kubernetes object. The fullname helper is why the objects are `demo-demo-chart`: release name, then chart name.

## The render stops before the API

![helm template loads helpers, merges values and prints YAML. helm install would be the step that talks to the cluster.](/diagrams/k8s-from-zero-56-helm-first-chart/render-pipeline.svg)

`helm template` did not need a kubeconfig. `helm install demo ./demo-chart` would send those manifests to the API server and store revision 1, which is the release record from part 55. `helm package demo-chart` would write `demo-chart-0.1.0.tgz` from the chart version in `Chart.yaml`. `helm lint` checks the chart is well formed. We ran create and template only.

When you do install, the using-helm page lists the sources Helm accepts: a repository chart (`bitnami/nginx`), a `.tgz`, an unpacked directory, or an `https://` URL of a chart archive.

## Cheat sheet

| Path or command | Role on this run |
|---|---|
| `helm create demo-chart` | printed `Creating demo-chart` |
| `Chart.yaml` | `version: 0.1.0`, `appVersion: "1.16.0"` |
| `values.yaml` | `replicaCount: 1`, nginx, ClusterIP port 80 |
| `templates/_helpers.tpl` | named templates, not a manifest |
| `helm template demo demo-chart` | four documents, names `demo-demo-chart` |
| image line | `nginx:1.16.0` |
| `--set service.type=LoadBalancer` | Service type only, in the render |

## Recap

- `helm create` on v3.22.1 wrote Chart.yaml, values, an empty `charts/` directory and the templates listed above.
- `helm template demo demo-chart` rendered a ServiceAccount, a ClusterIP Service, a Deployment at one replica, and a test hook Pod.
- The container image in that render was `nginx:1.16.0`.
- Nothing was applied. Install remains a cluster step.

*Output quoted here is from Helm v3.22.1 on 1 Dec 2026. Chart fields follow [helm.sh/docs/topics/charts](https://helm.sh/docs/topics/charts/). Kubernetes® is a registered trademark of The Linux Foundation.*
