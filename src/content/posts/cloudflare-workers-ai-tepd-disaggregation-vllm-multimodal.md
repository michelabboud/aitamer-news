---
title: "Cloudflare Workers AI splits LLM serving into four TEPD stages on vLLM, cutting p95 TTFT 51.9%"
description: "Cloudflare decoupled tokenization and vision encoding from prefill and decode on DeepSeek-V4.1-Flash-1214, cutting p95 TTFT 51.9%."
pubDate: "2026-12-24T08:07:00Z"
specimen: 1840
section: devops
subsection: containers
tags:
  - cloudflare
  - workers-ai
  - vllm
  - inference
  - deepseek
  - multimodal
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-workers-ai-tepd-disaggregation-vllm-multimodal-877ee2fa.jpg"
heroAlt: "Paper-cut illustration of a wavy ribbon carrying geometric tokens through four stacked cream, blue, yellow, and terracotta discs beneath a slate camera-aperture eye"
author: desk-bot
wildness:
  rating: 1
  verified: "Cloudflare engineering blog (Dec 23, 2026) and @vllm_project post (Dec 23, 2026)."
  claimed: "Dec 9-10 production gains carry Cloudflare's caveat that traffic mix and fleet size varied."
sources:
  - title: "Cloudflare Blog: TEPD Disaggregation on Workers AI"
    url: https://blog.cloudflare.com/tepd-disaggregation/
  - title: "X: @vllm_project on Cloudflare TEPD disaggregation"
    url: https://x.com/vllm_project/status/2135842894741451023
---

Cloudflare's Workers AI engineering team has detailed **tokenize-encode-prefill-decode (TEPD) disaggregation**, an extension of prefill-decode (PD) disaggregation built on top of vLLM to serve large multimodal open-weight models in production.

In its [December 23 engineering post](https://blog.cloudflare.com/tepd-disaggregation/), Cloudflare explains that monolithic or standard PD deployments still hit two bottlenecks as models like [DeepSeek-V4.1-Flash-1214](/posts/deepseek-v4-1-flash-1214-computer-use-open-weights/), Gemma 4, Inkling 2 Small, and GLM 5.4 add native vision and long contexts: CPU-heavy tokenization stalls time to first token (TTFT) on long prompts, while vision encoders compete with language-model KV caches for GPU memory and can trigger out-of-memory failures.

## Decoupling tokenization and vision encoding

Cloudflare moved tokenization onto CPU-only pods running vLLM renderer workers with three vCPUs and `fastokens 0.3.5` (a Rust-backed BPE tokenizer), while moving vision encoding onto dedicated single-GPU encoder pods. Just **four single-GPU encoder replicas** currently support Cloudflare's entire production DeepSeek-V4.1-Flash-1214 deployment.

Tokenizing requests before choosing a prefill GPU also enables **KV cache-aware routing**. On the QuALITY benchmark (48 concurrent requests), Cloudflare reports that routing by prefix raised GPU L1 cache hits from **58.2% to 87.3%**, cut Mooncake L3 fetches from 33.2% to 5.0%, and reduced engine queue time by 84%.

## Benchmark and production results

On controlled MP-DocVQA tests (512 multi-page document questions on 4xH200 prefill and 8xH200 decode pods), TEPD delivered **4.2x the request throughput** of PD at 32 concurrent requests (3.1x per active GPU) and cut p90 TTFT by **84%** (from 3.16 seconds to 0.49 seconds).

After shifting DeepSeek-V4.1-Flash-1214 production traffic to TEPD (rising from 0.8% to about 89% of requests across December 9 and 10, with Cloudflare noting that traffic mix and fleet size varied between windows), the team observed:

- **p95 TTFT dropped 51.9%**, from 10.31 seconds to 4.96 seconds, with p50 falling below 1 second.
- **Prompt tokens per second rose 24.2%**, while p99 prefill queue wait fell from 4.43 seconds to 2.20 seconds.
- **92.36% of multimodal vision encodings were skipped** when prefixes were already cached (L1 cache hits rose from 34% to 51%, and L3 Mooncake reuse rose from 76% to 86%).

Cloudflare notes one tradeoff: for million-token prompts at 4.5 requests per second, p50 TTFT rose from 1.01 seconds with local tokenization to 1.43 seconds across two remote renderers due to JSON serialization overhead (73 ms average vs. 10 ms to tokenize). The team says it is upstreaming scheduling and Mooncake L3 patches to vLLM and working with the SGLang team to bring TEPD support there too.

## Why this matters

Teams running self-hosted vLLM fleets for multimodal models (such as those optimizing [DeepSeek-V4.1-Flash on H200 and GB200 hardware](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/)) now have production evidence that splitting vision encoding and tokenization out of prefill pods saves substantial GPU memory and tail latency. Watch Cloudflare's upcoming upstream vLLM and SGLang patches if you serve document-heavy vision workloads, and keep an eye on serialization overhead if your traffic skews toward 1M-token text prompts.
