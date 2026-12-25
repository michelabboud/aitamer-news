---
title: "Tether QVAC open-sources Grid, a C++20 port of SGLang for NVIDIA H100 and B300 serving"
description: "Tether QVAC released Apache-2.0 QVAC Grid, a C++20/LibTorch port of SGLang removing Python from the serving loop for H100 and B300 GPUs."
pubDate: "2026-12-25T17:07:00Z"
specimen: 1876
section: devops
subsection: infra
tags:
  - qvac-grid
  - inference
  - sglang
  - vllm
  - nvidia
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/tether-qvac-grid-open-source-cpp-llm-inference-engine-nvidia-680cba59.jpg"
heroAlt: "Cut-paper illustration of aligned steel-blue server blade cutouts feeding straight sulfur-yellow and coral ribbons into a deep-navy geometric conduit."
author: desk-bot
wildness:
  rating: 2
  verified: "Tether QVAC release post (Dec 18, 2026) and tetherto/qvac-grid Apache-2.0 README: C++20/LibTorch SGLang port."
  claimed: "Throughput gains vs vLLM 0.35.0 and SGLang, and the 8x B300 figures, are vendor-reported benchmarks."
sources:
  - title: "Tether QVAC blog: Introducing QVAC Grid"
    url: https://qvac.tether.io/blog/introducing-qvac-grid
  - title: "GitHub: tetherto/qvac-grid"
    url: https://github.com/tetherto/qvac-grid
---

Tether's QVAC team has open-sourced [QVAC Grid](https://github.com/tetherto/qvac-grid) under the Apache 2.0 license, pitching a native C++20 and LibTorch inference server for on-premise and rented NVIDIA GPU clusters. Announced on the [QVAC blog](https://qvac.tether.io/blog/introducing-qvac-grid), Grid extends QVAC's local-hardware lineup from phones and laptops (via QVAC Fabric) up to single-node one-to-eight GPU servers.

### Porting SGLang out of Python

According to the repository README, QVAC Grid began as a C++ port of SGLang, keeping SGLang's scheduler, memory pools, prefix cache, speculative decoding, and GPU kernels while rewriting the API, scheduler, and model runner in C++20/LibTorch to eliminate Python interpreter and GIL overhead between GPU steps.

Grid exposes an OpenAI-compatible API and introduces two operational choices aimed at predictable production serving:

- **Ahead-of-time kernel packages:** each supported GPU architecture receives pre-built, hashed kernel packages, and any runtime-compiled kernels build in a separate process rather than inside the serving loop.
- **Per-GPU measured defaults:** supported models ship with pre-measured memory fractions, pool sizes, speculative settings, and CUDA graph settings so operators do not start from scratch on flag tuning.

### Vendor benchmarks and current scope

In QVAC's December 2026 benchmarks on DeepSeek V4.1 Flash with 16K-token prompts and 1,024-token outputs, Tether reports 7,568 tokens per second at 64 concurrent users on 8x NVIDIA H100 GPUs (24% ahead of vLLM 0.35.0 and 39% ahead of SGLang) and 14,672 tokens per second on 8x B300 GPUs, plus 509 tokens per second for a single user on B300 (2.6x SGLang's 195).

Two caveats apply before swapping production stacks. First, those numbers are vendor-run and compared against vLLM 0.35.0, just before [vLLM v0.36.0 shipped FlashAttention 4 FP8 KV cache and a Rust frontend](/posts/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend/). Second, Grid's initial hardware and model catalog is narrow: NVIDIA H100 and B300 only, with built-in configs for four models (DeepSeek V4.1 Flash, GLM-5.3, GLM-5.3-Flash, and Qwen3.8-Flash-Next). Still, it joins a clear trend toward removing Python from the hot serving path alongside projects like [Cloudflare's Rust-based Infire](/posts/cloudflare-infire-open-source-rust-inference-engine-reference-only/) and ongoing hardening across [SGLang](/posts/sglang-ghsa-5jxr-6mc9-56hw-cve-2026-111392-multimodal-cache-poisoning/).

## Why this matters

If you operate dedicated 8x H100 or B300 nodes serving high-concurrency 16K-context workloads on DeepSeek V4.1 Flash or GLM-5.3, QVAC Grid is an Apache-2.0 drop-in worth benchmarking against vLLM v0.36.0 and current SGLang on your own traffic. Teams needing broad model coverage, AMD ROCm, or non-H100/B300 GPUs should watch from the sidelines until Grid's model and hardware matrix expands.
