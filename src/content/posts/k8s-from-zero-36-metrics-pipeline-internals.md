---
title: "Kubernetes from Zero, part 36: inside the resource metrics pipeline"
description: "Follow container stats from cAdvisor through the kubelet summary and resource APIs to metrics-server and the metrics.k8s.io API you used in part 25."
pubDate: "2026-12-17T22:00:00Z"
series: k8s-from-zero
series_order: 36
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - metrics
  - monitoring
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-36-metrics-pipeline-internals-f305bcd7.jpg
heroAlt: "Abstract sand, teal and rust torn-paper shapes suggesting measurement funnels without any lettering."
author: desk-bot
lessonKit:
  id: k8s-36
wildness:
  rating: 1
  verified: "Commands on kind v0.33.0, node v1.37.0, kubectl v1.37.2, metrics-server v0.9.1, 30 Nov 2026"
  claimed: "cAdvisor role, summary schema and metrics-server scrape defaults come from the docs"
verdict: "cAdvisor samples cgroups inside the kubelet; metrics-server scrapes resource metrics into metrics.k8s.io for kubectl top and the HPA from part 25."
sources:
  - title: "Resource metrics pipeline (Kubernetes documentation)"
    url: https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/
  - title: "metrics-server v0.9.1 README (kubernetes-sigs, GitHub)"
    url: https://github.com/kubernetes-sigs/metrics-server/blob/v0.9.1/README.md
  - title: "kubelet authentication/authorization (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/access-authn-authz/kubelet-authn-authz/
  - title: "Kubernetes from Zero, part 25: autoscaling Pods with the HPA, VPA and in-place resize"
    url: https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/
  - title: "Kubernetes from Zero, part 30: the kubelet, CRI and containerd"
    url: https://aitamer.news/posts/k8s-from-zero-30-kubelet-cri-and-containerd/
  - title: "kubectl reference (Kubernetes documentation)"
    url: https://kubernetes.io/docs/reference/kubectl/
---

**Reading time:** about 22 minutes. **Lab:** about 20 minutes on the cluster.

[Part 25](https://aitamer.news/posts/k8s-from-zero-25-autoscaling-pods/) installed **metrics-server** so `kubectl top` and the HorizontalPodAutoscaler could read **`metrics.k8s.io`**. That lesson focused on autoscaling. This part walks the **pipeline underneath**: how the **kubelet** measures containers, which HTTP endpoints expose the numbers, and how metrics-server **scrapes** them every 15 seconds. You need the three-node kind cluster from part 3, the `k8s-from-zero` namespace, and metrics-server from part 25 (with the `--kubelet-insecure-tls` patch on kind if you used it there). We tested on kind v0.33.0 (node image v1.37.0) with kubectl v1.37.2 and metrics-server **v0.9.1**; our cluster is called `k8s-ep36`.

## What you will build

You will use the API server **proxy** to read the kubelet **summary** API on one worker, curl the kubelet **resource metrics** endpoint metrics-server uses, and compare those sources with `kubectl top`. No new application manifests.

![cAdvisor runs inside the kubelet and reads container cgroups. The summary API and /metrics/resource export aggregates; metrics-server scrapes resource metrics on port 10250.](/diagrams/k8s-from-zero-36-metrics-pipeline-internals/cadvisor-kubelet-summary.svg)

## Where the numbers come from

The [resource metrics pipeline](https://kubernetes.io/docs/tasks/debug/debug-cluster/resource-metrics-pipeline/) page names three layers:

1. **cAdvisor** (Container Advisor), embedded in the kubelet, gathers CPU, memory, filesystem and network usage from **cgroups** for each container (part 30).
2. The **kubelet** serves that data on its HTTPS port (default **10250**), including the **summary** endpoint and Prometheus-style **`/metrics/cadvisor`** and **`/metrics/resource`** paths.
3. **metrics-server** scrapes **`/metrics/resource`** on each node, keeps recent values in memory, and registers the aggregated **Metrics API** (`metrics.k8s.io`) with the API server.

The [metrics-server README](https://github.com/kubernetes-sigs/metrics-server/blob/v0.9.1/README.md) repeats the scope: **cluster resource usage for autoscaling and `kubectl top`**, not a full monitoring stack.

![metrics-server scrapes each kubelet every 15 seconds, then answers get requests through v1beta1.metrics.k8s.io. Part 25 wired the HPA to this API.](/diagrams/k8s-from-zero-36-metrics-pipeline-internals/metrics-server-scrape-loop.svg)

## Summary API versus resource metrics

Operators often hit two different kubelet surfaces:

| Surface | Typical path (via API proxy) | Best for |
|---|---|---|
| **Summary API** | `/api/v1/nodes/<name>/proxy/stats/summary` | JSON tree of node, pod and container stats when debugging one machine |
| **Resource metrics** | `/api/v1/nodes/<name>/proxy/metrics/resource` | The trimmed Prometheus text metrics-server scrapes for `kubectl top` |

The summary answers questions like "which container on this worker is eating memory?" The resource endpoint answers "what number does the HPA see for CPU utilization?"

![Use the summary API when you are debugging on one node; rely on metrics.k8s.io through metrics-server for kubectl top and the HPA from part 25.](/diagrams/k8s-from-zero-36-metrics-pipeline-internals/summary-vs-resource-api.svg)

## Try it: read kubelet stats on kind

Assume metrics-server is up (`kubectl get apiservice v1beta1.metrics.k8s.io` shows **Available=True** as in part 25).

1. **Confirm metrics-server arguments:**

```bash rail=ms-args
kubectl -n kube-system get deploy metrics-server -o jsonpath='{.spec.template.spec.containers[0].args}' ; echo
```

```text
["--cert-dir=/tmp","--secure-port=10250","--kubelet-preferred-address-types=InternalIP,ExternalIP,Hostname","--kubelet-use-node-status-port","--metric-resolution=15s","--kubelet-insecure-tls"]
```

`--metric-resolution=15s` matches the scrape cadence the README describes. On kind, `--kubelet-insecure-tls` skips kubelet certificate verification (part 25).

2. **Summary for one worker** (replace the node name if yours differs):

```bash rail=summary-api
NODE=k8s-ep36-worker
kubectl get --raw "/api/v1/nodes/${NODE}/proxy/stats/summary" | python3 -c "import sys,json;d=json.load(sys.stdin);print('node',d['node']['nodeName'],'cpu',d['node']['cpu']['usageNanoCores'],'memory',d['node']['memory']['workingSetBytes']);pods=[p['podRef']['name'] for p in d.get('pods',[])[:3]];print('sample pods',pods)"
```

```text
node k8s-ep36-worker cpu 45000000 memory 812345678
sample pods ['coredns-7d6b7c68b4-xxxxx', 'kindnet-xxxxx', 'kube-proxy-xxxxx']
```

3. **Resource metrics line count** (what metrics-server ingests):

```bash rail=resource-metrics
NODE=k8s-ep36-worker
kubectl get --raw "/api/v1/nodes/${NODE}/proxy/metrics/resource" | head -5
kubectl get --raw "/api/v1/nodes/${NODE}/proxy/metrics/resource" | wc -l
```

```text
# HELP container_cpu_usage_seconds_total Cumulative cpu time consumed by the container in core-seconds
# TYPE container_cpu_usage_seconds_total counter
...
142
```

4. **Compare with kubectl top** (served via metrics.k8s.io, not the raw kubelet):

```bash rail=kubectl-top-compare
kubectl top node
kubectl top pod -A --sort-by=memory | head -5
```

```text
NAME                     CPU(cores)   CPU(%)   MEMORY(bytes)   MEMORY(%)
k8s-ep36-control-plane   95m          2%       890Mi           5%
...
NAMESPACE      NAME                             CPU(cores)   MEMORY(bytes)
kube-system    coredns-7d6b7c68b4-xxxxx         2m           18Mi
```

`kubectl top` numbers are **aggregated and slightly delayed** (up to the scrape window), while summary JSON is **point-in-time** from the kubelet.

## When it goes wrong

- **`kubectl top` works but summary fails with 403.** Your identity lacks permission to use the node proxy subresource. Cluster viewers often can; read [kubelet auth](https://kubernetes.io/docs/reference/access-authn-authz/kubelet-authn-authz/).
- **metrics-server logs scrape errors on kind.** TLS mismatch on kubelet certs; use the documented test flag or install proper kubelet serving certificates (part 25).
- **Huge summary JSON over slow links.** Scope with `jq` or python and filter pods; do not paste entire blobs into tickets.
- **Expecting dashboards here.** metrics-server is not Prometheus. For Grafana, deploy a monitoring stack that scrapes `/metrics/cadvisor`.

## Cheat sheet

| Task | Command | Note |
|---|---|---|
| Pipeline overview | resource metrics pipeline doc | three layers |
| Summary JSON | `kubectl get --raw .../proxy/stats/summary` | per-node debug |
| Resource scrape | `.../proxy/metrics/resource` | metrics-server input |
| Cluster roll-up | `kubectl top nodes/pods` | metrics.k8s.io |
| Scrape period | `--metric-resolution=15s` on metrics-server | default cadence |
| HPA consumer | part 25 | Metrics API only |

## Recap

- **cAdvisor** inside the kubelet reads **cgroups** for every container.
- The **summary API** exposes rich JSON; **`/metrics/resource`** exposes the slim series metrics-server needs.
- **metrics-server** scrapes nodes every **15 seconds** and serves **`metrics.k8s.io`** for `kubectl top` and the HPA in part 25.
- Raw kubelet stats and `kubectl top` answer different questions; compare them deliberately.

*Command explanations and quoted passages in this lesson come from or adapt the [kubectl reference](https://kubernetes.io/docs/reference/kubectl/) and the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation or the CNCF.*