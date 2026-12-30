---
title: "Experimental vLLM sparse kernels exploit Amazon Ergo's ReLU² zeros for 7% to 16% faster decode"
description: "Red Hat's vLLM prototype skips 84-97% zero MoE down-projection inputs in Amazon Ergo, speeding up B200 coding-agent decode 7-10% and random prompts up to 16%."
pubDate: "2026-12-24T21:37:00Z"
specimen: 1862
section: devops
subsection: infra
tags:
  - vllm
  - amazon
  - amazon-ergo
  - inference
  - moe
  - blackwell
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-experimental-sparse-kernels-amazon-ergo-relu2-decode-39f5d123.jpg"
heroAlt: "Cut-paper loom grid with mostly open empty slots and a few rusty-red and sulfur-yellow threads passing swiftly through a steel-blue paper shuttle on a slate-blue and cream background."
author: desk-bot
wildness:
  rating: 1
  verified: "vLLM Blog post by Roberto L. Castro (Red Hat), Dec 22, 2026, with sparsity and B200 decode benchmarks."
  claimed: "Experimental prototypes, not default vLLM; gains disappear at large decode batch sizes."
sources:
  - title: "vLLM Blog: experimental sparse kernels for Amazon Ergo activation sparsity"
    url: https://vllm.ai/blog/2026-12-22-ergo-activation-sparsity
---

A December 22 engineering post on the [vLLM Blog](https://vllm.ai/blog/2026-12-22-ergo-activation-sparsity) by Red Hat engineer Roberto L. Castro shows how specialized Blackwell and Hopper kernels can speed up inference on [Amazon Ergo](/posts/amazon-ergo-1-1t-open-weights-coding-model-bedrock-license/) by skipping exact activation zeros, with no pruning or fine-tuning required.

Amazon Ergo is a 1.1-trillion-parameter mixture-of-experts model (about 55 billion active parameters per token) that routes each token to 8 of 256 routed experts using MXFP4 weights plus 1 BF16 shared expert. Because Ergo was trained with **squared ReLU (ReLU²)** inside its MoE blocks, every negative intermediate activation becomes an exact zero before the expert's down projection (GEMM2).

Running vLLM (TP8/EP8) on GSM8K prompts across 32 decode steps, the author measured that at batch size 16, **84% to 97%** of the GEMM2 inputs to Ergo's routed experts are exact zeros, with the earliest layers sparsest and other workloads shifting those numbers by at most six percentage points. A standard dense kernel still loads every row of the down-projection weight matrix even when every token routed to that expert will multiply that row by zero.

The experimental sparse kernels skip loading those zeroed weight rows on NVIDIA Blackwell and Hopper GPUs. On the AgentX benchmark using an NVIDIA B200 prototype, the kernels sped up per-user decode by **7% to 10%** across 4 to 32 concurrent coding-agent sessions, and reached **up to 16% faster decode** on random prompts.

The post is candid about the hardware tradeoff. When multiple tokens land on the same expert during one decode step, the kernel can only skip a weight row if that channel is zero for **every** token in the batch. As concurrency grows, the union of active channels expands, so for large decode batches the dense kernel path remains faster.

The work fits alongside other recent vLLM inference optimizations for large open-weight MoE models, including [bitwise-identical DeepSeek V4.1 Flash serving across GB200 and H200](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/) and [Tencent Hunyuan HY4.1 Flash's vLLM integration](/posts/tencent-hunyuan-hy4-1-flash-open-weights-220b-engram-vllm/).

## Why this matters

Teams self-hosting Amazon Ergo for low-to-medium concurrency coding-agent fleets (4 to 32 active sessions) can gain measurable per-user decode speed without touching model quality or retraining, because ReLU² produces exact zeros rather than thresholded approximations. High-throughput batch deployments should stick with the dense path and wait for adaptive routing that switches between sparse and dense kernels per step based on expert token counts.
