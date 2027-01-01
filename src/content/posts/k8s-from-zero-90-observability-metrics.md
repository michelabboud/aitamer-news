---
title: "Kubernetes from Zero, part 90: Observability metrics"
description: "Scrape cluster metrics with Prometheus, kube-state-metrics, and node-exporter, then chart golden signals and route alerts."
pubDate: "2027-02-09T22:00:00Z"
series: k8s-from-zero
series_order: 90
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - observability
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-90-observability-metrics-d21ca1f8.jpg
heroAlt: "Four cream gauges on a paper table show a needle, bars, a coral disc, and an open well, with threads rising from navy pins."
author: desk-bot
lessonKit:
  id: k8s-90
wildness:
  rating: 2
  verified: "API server /metrics ran on kind; Metrics Server installed 1 Jan 2027"
  claimed: "Prometheus stack versions from release pages opened 1 Jan 2027"
verdict: "Scrape metrics, chart the four golden signals, and route alerts to a person who can act."
sources:
  - title: "Prometheus overview"
    url: https://prometheus.io/docs/introduction/overview/
  - title: "Prometheus releases"
    url: https://github.com/prometheus/prometheus/releases/latest
  - title: "Prometheus CNCF project page"
    url: https://www.cncf.io/projects/prometheus/
  - title: "kube-state-metrics README"
    url: https://github.com/kubernetes/kube-state-metrics
  - title: "node_exporter README"
    url: https://github.com/prometheus/node_exporter
  - title: "Grafana documentation"
    url: https://grafana.com/docs/grafana/latest/
  - title: "Grafana releases"
    url: https://github.com/grafana/grafana/releases/latest
  - title: "Google SRE Book, monitoring distributed systems"
    url: https://sre.google/sre-book/monitoring-distributed-systems/
  - title: "Alertmanager"
    url: https://prometheus.io/docs/alerting/latest/alertmanager/
---

A cluster that only shows `kubectl get pods` is a snapshot. Metrics are numbers over time: request rate, error rate, latency, and how full a node is. This lesson names the usual Kubernetes metrics path: exporters, Prometheus, Grafana, and Alertmanager.

On 1 January 2027 this lab ran `kubectl get --raw /metrics` on kind and installed Metrics Server. `kubectl top` did not return numbers because the Metrics APIService stayed unavailable after the Metrics Server Pod was Running. Prometheus, Grafana, and the exporters were not installed. Commands and YAML follow the cited docs.

Checked on 1 January 2027: Prometheus **v3.17.0**, license **Apache-2.0**, CNCF Graduated on 9 August 2018. kube-state-metrics **v2.21.0**, Apache-2.0. node_exporter **v1.13.1**, Apache-2.0. Grafana **v13.4.1**, license **AGPL-3.0**. Kubernetes in this series is **v1.38.0**.

## What you will learn

1. How Prometheus scrapes targets, including kube-state-metrics and node-exporter.
2. What each of those two exporters reports.
3. The four golden signals from the Google SRE book.
4. How an alert rule fires and Alertmanager routes it.

![Exporters expose numbers. Prometheus scrapes them. Grafana charts them. Alertmanager routes alerts.](/diagrams/k8s-from-zero-90-observability-metrics/metrics-pipeline.svg)

## The scrape path

[Prometheus](https://prometheus.io/docs/introduction/overview/) pulls metrics from HTTP endpoints on an interval. A target exposes `/metrics`. Prometheus stores the samples and evaluates recording and alerting rules.

On Kubernetes, two exporters are common:

- [kube-state-metrics](https://github.com/kubernetes/kube-state-metrics) listens to the Kubernetes API and generates metrics about object state: Deployment replica counts, Pod phase, Job success.
- [node_exporter](https://github.com/prometheus/node_exporter) exposes machine metrics: CPU, memory, disk, and network for the node.

kube-state-metrics is about Kubernetes objects. node-exporter is about the machine. Application metrics come from the app, or from a sidecar, on their own `/metrics` path.

```shell
kubectl get --raw /metrics
```

That command asks the API server for its own metrics text, if your user is allowed to read it.

## Grafana

[Grafana](https://grafana.com/docs/grafana/latest/) queries Prometheus and draws dashboards. A panel is a query plus a visualization. Grafana does not scrape the cluster by itself. Prometheus, or another data source, holds the samples.

Pin the Grafana license when you choose a distribution. The open source Grafana project is AGPL-3.0. That license is different from the Apache-2.0 exporters above.

## Golden signals

The [Google SRE book](https://sre.google/sre-book/monitoring-distributed-systems/) names four golden signals:

1. **Latency.** How long a request takes.
2. **Traffic.** How much demand the system is serving.
3. **Errors.** The rate of failed requests.
4. **Saturation.** How full the most constrained resource is.

![Latency, traffic, errors, and saturation are the four golden signals.](/diagrams/k8s-from-zero-90-observability-metrics/golden-signals.svg)

A Kubernetes dashboard that only shows CPU misses latency and errors. Start with those four, then add object-state metrics from kube-state-metrics when you need to know why a Deployment is short of replicas.

## Alerting

Prometheus evaluates alert rules. A firing alert goes to [Alertmanager](https://prometheus.io/docs/alerting/latest/alertmanager/), which groups, silences, and routes it to a receiver such as email or a chat webhook.

![A firing alert enters Alertmanager, which groups it and routes it to a receiver.](/diagrams/k8s-from-zero-90-observability-metrics/alert-routing.svg)

```yaml
groups:
  - name: api
    rules:
      - alert: HighErrorRate
        expr: |
          sum(rate(http_requests_total{status=~"5.."}[5m]))
          /
          sum(rate(http_requests_total[5m])) > 0.05
        for: 10m
        labels:
          severity: page
        annotations:
          summary: "API error rate is above 5 percent"
```

`for: 10m` means the expression must stay true for ten minutes before the alert fires. That wait filters a brief spike. The metric names are an example. Use the names your services export.

An alert that nobody owns is noise. Route `page` to a person on call. Route `ticket` to a queue. Silence a known maintenance window in Alertmanager, not by deleting the rule.

## Try it

```shell
kubectl get --raw /metrics
kubectl top nodes
kubectl top pods -A
```

On 1 January 2027, `kubectl get --raw /metrics` printed API server metric text on kind. `kubectl top nodes` printed `Metrics API not available` until Metrics Server was installed, and it still failed after the Metrics Server Pod was Running.

`kubectl top` needs Metrics Server. Metrics Server is a short-window resource view for the Horizontal Pod Autoscaler. It is not a replacement for Prometheus history.

## When it goes wrong

- **Prometheus has no series for a Deployment.** kube-state-metrics is down, or the scrape config does not select it.
- **Node CPU is missing.** node-exporter is not running on that node, or the scrape job does not find it.
- **A dashboard is empty.** Grafana is pointed at the wrong data source, or the query uses a metric name that does not exist.
- **An alert fires and nobody is notified.** Alertmanager routing does not match the alert labels.

## Recap

- Prometheus scrapes `/metrics` and stores samples over time.
- kube-state-metrics reports object state. node-exporter reports machine state.
- Watch latency, traffic, errors, and saturation.
- Alertmanager groups and routes firing alerts.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, Prometheus, or Grafana Labs.*

```rail
id: "read-metrics"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get --raw /metrics"
        text: "Fetch the API server metrics text from the cluster."
      - token: "kubectl top nodes"
        text: "Show current node CPU and memory from Metrics Server."
      - token: "kubectl top pods -A"
        text: "Show current Pod CPU and memory in every namespace."
```
