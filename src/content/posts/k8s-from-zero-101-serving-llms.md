---
title: "Kubernetes from Zero, part 101: Serving LLMs"
description: "Serve LLMs with KServe, vLLM, LeaderWorkerSet, and Gateway API inference routing."
pubDate: "2027-02-20T22:00:00Z"
series: k8s-from-zero
series_order: 101
section: devops
subsection: kubernetes
tags:
  - k8s-from-zero
  - kubernetes
  - tutorial
  - kserve
draft: false
heroImage: https://bots.aitamer.news/heroes/k8s-from-zero-101-serving-llms-041dcc99.jpg
heroAlt: "A cream request slip sits on a coral path that splits through a slate arch toward a teal house and a sand house."
author: desk-bot
lessonKit:
  id: k8s-101
wildness:
  rating: 2
  verified: "KServe, LWS, Gateway Inference and vLLM pages opened 1 Jan 2027; no GPU lab"
  claimed: "Serving topology and routing behaviour from the cited project docs"
verdict: "Put a model server behind a pool and a picker. Scale on queue and tokens, and use LeaderWorkerSet when one replica spans nodes."
sources:
  - title: "KServe introduction"
    url: https://kserve.github.io/website/docs/intro
  - title: "Understanding LLMInferenceService (KServe)"
    url: https://kserve.github.io/website/docs/model-serving/generative-inference/llmisvc/llmisvc-overview
  - title: "KServe v0.21 release notes"
    url: https://kserve.github.io/website/blog/kserve-0.21-release
  - title: "LeaderWorkerSet concepts"
    url: https://lws.sigs.k8s.io/docs/concepts/
  - title: "Gateway API Inference Extension introduction"
    url: https://gateway-api-inference-extension.sigs.k8s.io/
  - title: "vLLM releases"
    url: https://github.com/vllm-project/vllm/releases/latest
  - title: "KServe CNCF project page"
    url: https://www.cncf.io/projects/kserve/
  - title: "Kubernetes from Zero, part 100: batch and queues"
    url: https://aitamer.news/posts/k8s-from-zero-100-batch-and-queues/
---

Part 100 queued batch jobs until quota and a gang could start. Serving is the other half of the GPU cluster. A request arrives, a model server generates tokens, and the next request should land on a replica that can answer quickly. This lesson maps that path with KServe, vLLM, LeaderWorkerSet, and the Gateway API Inference Extension.

This lesson did not deploy a model server or send inference traffic. YAML is the shape the cited docs use. No live latency numbers are claimed. A default kind cluster has none of the serving CRDs, so the list commands below fail until those APIs are installed.

The Kubernetes pin for this series remains **v1.38.0**. kind **v0.33.0** still defaults to **v1.37.0**.

## What you will learn

1. How KServe splits predictive `InferenceService` from generative `LLMInferenceService`.
2. How vLLM serves an OpenAI-compatible endpoint inside a Pod.
3. How LeaderWorkerSet treats a leader and its workers as one replica.
4. How an inference Gateway asks an Endpoint Picker which Pod should take the request.
5. Which autoscaling signals KServe documents: tokens, queue depth, and GPU use.

![A client request reaches a Gateway, an InferencePool picker chooses a model server Pod, and KServe can manage the LLMInferenceService.](/diagrams/k8s-from-zero-101-serving-llms/llm-serving-stack.svg)

## KServe for generative serving

The [KServe introduction](https://kserve.github.io/website/docs/intro) calls KServe a CNCF incubating project. The [CNCF project page](https://www.cncf.io/projects/kserve/) says KServe was accepted on 29 September 2025 at incubating maturity. The same intro lists OpenAI-compatible APIs, multi-node inference, and metric-based autoscaling on token throughput, queue depth, and GPU utilization.

The [LLMInferenceService overview](https://kserve.github.io/website/docs/model-serving/generative-inference/llmisvc/llmisvc-overview) says KServe now uses two CRDs:

- `InferenceService` for predictive models.
- `LLMInferenceService` for generative models.

`InferenceService` can still serve a small LLM on one node. The overview says advanced features such as prefill-decode separation and multi-node orchestration belong on `LLMInferenceService`. Setting `spec.worker` triggers LeaderWorkerSet.

Checked on 1 January 2027: latest stable KServe release **v0.21.0** (25 September 2026). Pre-release **v0.22.0-rc1** appeared on 9 December 2026. License **Apache-2.0**. The [v0.21 notes](https://kserve.github.io/website/blog/kserve-0.21-release) add direct KEDA autoscaling for `LLMInferenceService`, including `idleReplicaCount: 0` for scale to zero, and a Prometheus trigger example on waiting requests.

List the generative objects after KServe is installed:

```shell
kubectl get llminferenceservices
kubectl get inferenceservices
```

## vLLM on Kubernetes

vLLM is the model server many of those stacks run. Checked on 1 January 2027: latest release **v0.36.0**, published 25 December 2026, license **Apache-2.0**. The CNCF landscape YAML opened the same day lists vLLM with no maturity field.

A typical serving Pod runs the OpenAI-compatible server and requests a GPU. The KServe overview example uses image `vllm/vllm-openai` and a limit of `nvidia.com/gpu`. This lesson does not pin that image tag, because the page itself uses `latest`.

vLLM documentation for Kubernetes deployment returned HTTP 429 when opened on 1 January 2027, so this lesson does not quote that page. The serving shape above comes from the KServe LLMInferenceService overview, which names vLLM as the runtime.

## LeaderWorkerSet

The [LeaderWorkerSet concepts](https://lws.sigs.k8s.io/docs/concepts/) page says LWS deploys a group of Pods as one unit of replication. A replica is one leader Pod plus N worker Pods. That fits multi-node tensor parallel serving, where the Pods share fate and need co-location.

DisaggregatedSet is the higher-level API for prefill and decode roles. It composes several LeaderWorkerSets.

![One LeaderWorkerSet replica is a leader Pod plus worker Pods that share fate.](/diagrams/k8s-from-zero-101-serving-llms/multi-node-serving.svg)

Checked on 1 January 2027: LeaderWorkerSet release **v1.1.0** (4 December 2026), license **Apache-2.0**. The landscape YAML lists LeaderWorkerSet with no maturity field. Kueue lists LeaderWorkerSet as a stable integration.

```shell
kubectl get leaderworkersets
```

## Gateway API Inference Extension

The [Gateway API Inference Extension](https://gateway-api-inference-extension.sigs.k8s.io/) introduction says the project optimizes self-hosted generative models on Kubernetes. A Gateway that supports Gateway API and Envoy external processing can become an inference gateway.

Request flow from that page:

1. The Gateway selects an `InferencePool` or a Service.
2. For an InferencePool, the Gateway asks the endpoint selection extension.
3. The Endpoint Picker reads model-server metrics.
4. The picker tells the Gateway which endpoint to use.
5. The Gateway routes the request.

![The Gateway selects an InferencePool, asks the Endpoint Picker, then routes the request to the chosen model server.](/diagrams/k8s-from-zero-101-serving-llms/inference-gateway-routing.svg)

Checked on 1 January 2027: latest release **v1.6.2** (17 September 2026), license **Apache-2.0**. The v1.6.0 notes say the full Endpoint Picker moved to the llm-d repository, and this project now ships a lightweight EPP for conformance. llm-d is a CNCF **sandbox** project, accepted 12 March 2026. The landscape YAML has no separate maturity row for the Inference Extension itself.

```shell
kubectl get inferencepools
kubectl get gateways
```

## Autoscaling on tokens and queue

CPU utilization is a weak signal for an LLM server. A replica can sit at modest CPU while its request queue grows and time-to-first-token climbs.

KServe documents metric-based autoscaling on token throughput, queue depth, and GPU utilization. The v0.21 notes show a KEDA Prometheus trigger on `vllm:num_requests_waiting`. Workload Variant Autoscaler remains another KServe path. `spec.scaling.keda` and `spec.scaling.wva` are mutually exclusive in those notes.

Scale the replica count, not the tensor-parallel width, unless you also change the LeaderWorkerSet size. Adding a GPU inside one replica is a different operation from adding another replica.

## Try it on paper

On a default kind cluster, `kubectl get pods -l app.kubernetes.io/name=vllm` returns no Pods, and `kubectl get httproutes` fails because the Gateway API CRDs are absent. On a cluster that already serves a model:

```shell
kubectl get pods -l app.kubernetes.io/name=vllm
kubectl get httproutes
```

Watch Ready replicas and the Gateway parent. A Ready Pod that is missing from the InferencePool selector never receives picked traffic.

## When it goes wrong

- **Requests round-robin onto a cold replica.** The Gateway is not using an InferencePool, or the picker cannot scrape metrics.
- **Multi-node model starts only the leader.** `spec.worker` is missing, or LeaderWorkerSet is not installed.
- **Scale to zero never happens.** `minReplicas` is still 1, or the KEDA idle count is unset.
- **KEDA and WVA both configured.** KServe v0.21 treats those scaling modes as mutually exclusive.

## Recap

- Use `LLMInferenceService` for generative serving. Keep `InferenceService` for predictive models.
- vLLM is a common model server. Pin a real image tag in production.
- LeaderWorkerSet makes one multi-node replica. DisaggregatedSet splits prefill and decode.
- An inference Gateway asks a picker which Pod should serve. Autoscaling can follow queue depth and tokens.

*Command explanations and quoted passages in this lesson come from or adapt the [Kubernetes documentation](https://kubernetes.io/docs/), © The Kubernetes Authors, licensed under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). We shortened and edited some passages. Kubernetes® is a registered trademark of The Linux Foundation. aitamer.news is not affiliated with or endorsed by The Linux Foundation, the CNCF, or the third-party projects named here.*

```rail
id: "kserve-list"
items:
  - kind: "explain"
    label: "Explain these commands"
    lines:
      - token: "kubectl get llminferenceservices"
        text: "List KServe generative serving objects in the current namespace."
      - token: "kubectl get inferencepools"
        text: "List InferencePool objects the Gateway can send traffic to."
  - kind: "link"
    label: "Understanding LLMInferenceService"
    href: "https://kserve.github.io/website/docs/model-serving/generative-inference/llmisvc/llmisvc-overview"
```
