---
title: "Kubernetes from Zero, part 91: Logs and traces"
description: "Collect container logs with a node agent, run them through OpenTelemetry Collector, and follow a request as trace spans."
pubDate: "2027-02-10T22:00:00Z"
series: k8s-from-zero
series_order: 91
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - observability
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-91-observability-logs-and-traces-c83a64ac.jpg
heroAlt: "Cream ribbons leave small crates, pass through a slate funnel, and land as stacked cards beside a paper tree."
author: desk-bot
lessonKit:
  id: k8s-91
wildness:
  rating: 2
  verified: "kubectl logs ran; Collector 0.167.0 validated the sample YAML"
  claimed: "Fluent Bit v5.2.3 and OpenTelemetry pages opened 1 Jan 2027"
verdict: "Ship stdout to a node agent, process it in a collector, and follow one request as spans."
sources:
  - title: "Kubernetes logging architecture"
    url: https://kubernetes.io/docs/concepts/cluster-administration/logging/
  - title: "OpenTelemetry Collector"
    url: https://opentelemetry.io/docs/collector/
  - title: "OpenTelemetry Collector configuration"
    url: https://opentelemetry.io/docs/collector/configuration/
  - title: "OpenTelemetry Collector releases"
    url: https://github.com/open-telemetry/opentelemetry-collector-releases/releases/latest
  - title: "OpenTelemetry CNCF project page"
    url: https://www.cncf.io/projects/opentelemetry/
  - title: "Fluent Bit documentation"
    url: https://docs.fluentbit.io/manual
  - title: "Fluent Bit releases"
    url: https://github.com/fluent/fluent-bit/releases/latest
  - title: "Jaeger documentation"
    url: https://www.jaegertracing.io/docs/
  - title: "Kubernetes from Zero, part 90: Observability metrics"
    url: https://aitamer.news/posts/k8s-from-zero-90-observability-metrics/
---

Part 90 covered metrics: numbers over time. Logs are event text. Traces follow one request across services. This lesson names the usual Kubernetes path for both.

On 1 January 2027 this lab ran `kubectl logs` against a `web` Deployment on kind. OpenTelemetry Collector **v0.167.0** validated the sample pipeline. Fluent Bit and Jaeger were not installed. YAML follows the cited docs.

Checked on 1 January 2027: OpenTelemetry Collector **v0.167.0**. The [OpenTelemetry CNCF page](https://www.cncf.io/projects/opentelemetry/) records graduation on 11 May 2026. Fluent Bit **v5.2.3** (31 December 2026), license **Apache-2.0**. Jaeger is Apache-2.0 and CNCF Graduated. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. Where container logs live, and why `kubectl logs` is not long-term storage.
2. How a node agent such as Fluent Bit ships those logs.
3. How OpenTelemetry Collector receives, processes, and exports telemetry.
4. How a trace is a tree of spans for one request.

![Receivers take telemetry in. Processors change it. Exporters send it out.](/diagrams/k8s-from-zero-91-observability-logs-and-traces/otel-collector-pipeline.svg)

## Logs from a container

The [Kubernetes logging architecture](https://kubernetes.io/docs/concepts/cluster-administration/logging/) says a container writes to stdout and stderr. The container runtime stores those streams on the node. `kubectl logs` reads that node-local store.

```shell
kubectl logs deploy/web
```

That command is for a live debug session. It is not a search index, and it disappears when the Pod and the node log rotate away.

A common cluster pattern is a node-level logging agent, usually a DaemonSet. The agent reads the container log files and ships them to a backend. [Fluent Bit](https://docs.fluentbit.io/manual) is one such agent. Other collectors can do the same job.

![A container writes stdout. The node stores the file. An agent ships it to a backend.](/diagrams/k8s-from-zero-91-observability-logs-and-traces/log-path-from-container.svg)

Log backends differ. Some store full text for search. Some store cheaper archives. Pick retention and access control before you pick a product name. Logs often contain request paths, user identifiers, and secrets that an application printed by mistake.

## OpenTelemetry Collector

The [OpenTelemetry Collector](https://opentelemetry.io/docs/collector/) receives telemetry, processes it, and exports it. One Collector can handle logs, metrics, and traces.

A [configuration](https://opentelemetry.io/docs/collector/configuration/) has three main sections:

- **receivers:** how data enters, such as OTLP or a file log receiver
- **processors:** batching, filtering, or adding attributes
- **exporters:** where data leaves, such as OTLP to a backend

```yaml
receivers:
  otlp:
    protocols:
      grpc:
      http:
processors:
  batch: {}
exporters:
  otlp_grpc:
    endpoint: tempo.observability.svc:4317
    tls:
      insecure: true
service:
  pipelines:
    traces:
      receivers: [otlp]
      processors: [batch]
      exporters: [otlp_grpc]
```

The [configuration](https://opentelemetry.io/docs/collector/configuration/) example uses the `otlp_grpc` exporter. Collector v0.144.0 renamed the old `otlp` exporter to `otlp_grpc` and kept `otlp` as a deprecated alias. The sample above validated with Collector v0.167.0 on 1 January 2027. The exporter endpoint is a placeholder. Point it at the backend you run. A pipeline that names a receiver or exporter that is not defined fails to start.

Applications can send OTLP straight to a Collector. A node agent can also forward logs into the same Collector, so one place owns batching and export.

## Traces

A trace is the story of one request. Each unit of work is a span: a name, a start time, a duration, and a parent. A frontend span can have child spans for an API call and a database query.

![One request becomes a tree of spans, each with a start time and a duration.](/diagrams/k8s-from-zero-91-observability-logs-and-traces/trace-spans.svg)

[Jaeger](https://www.jaegertracing.io/docs/) is a tracing backend that stores and displays those spans. Other backends accept OTLP as well. The application, or an instrumentation library, creates the spans. The Collector forwards them. The backend stores them.

A useful trace carries a trace ID that also appears in logs. Then a slow request in a dashboard can open the matching log lines.

## Try it

```shell
kubectl logs deploy/web
kubectl get daemonset -A
kubectl get opentelemetrycollector -A
```

On 1 January 2027, `kubectl logs deploy/web` printed nginx startup lines from a Deployment created for the lab. `kubectl get daemonset -A` listed `kindnet` and `kube-proxy`. `kubectl get opentelemetrycollector -A` failed because the OpenTelemetry Operator CRD was not installed.

The last command works only if the OpenTelemetry Operator CRD is installed. A DaemonSet list shows whether a node agent is present.

## When it goes wrong

- **`kubectl logs` is empty after a restart.** The previous container log is gone, or you need `--previous`.
- **A backend has no new logs.** The node agent is not running, or it cannot read the container log path.
- **The Collector pod CrashLoops.** The config names a missing receiver, processor, or exporter.
- **Traces appear and logs do not share an ID.** The application is not putting the trace ID into its log lines.

## Recap

- Containers write stdout and stderr. `kubectl logs` reads the node-local copy.
- A node agent ships logs off the node to a backend.
- OpenTelemetry Collector pipelines are receivers, processors, and exporters.
- A trace is a tree of spans for one request.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, the OpenTelemetry project, Fluent Bit, or Jaeger.*

```rail
id: "read-logs"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl logs deploy/web"
        text: "Read recent stdout and stderr from the web Deployment pods."
      - token: "kubectl get daemonset -A"
        text: "List DaemonSets, including a node-level logging agent."
      - token: "kubectl get opentelemetrycollector -A"
        text: "List OpenTelemetry Collector custom resources, if that CRD exists."
```
