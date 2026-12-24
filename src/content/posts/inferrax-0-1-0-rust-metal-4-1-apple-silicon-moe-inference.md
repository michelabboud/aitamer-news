---
title: "Inferrax v0.1.0 brings pure-Rust and Metal 4.1 MoE inference to Apple Silicon without Python"
description: "MIT-licensed Inferrax reads MLX SafeTensors via mmap in Rust and Metal 4.1, streaming MoE experts to fit a 95B-A7B model in 23.19 GiB with zero swap."
pubDate: "2026-12-24T09:07:00Z"
specimen: 1842
section: dev
subsection: agents
tags:
  - rust
  - apple-silicon
  - metal
  - local-llm
  - moe
  - inference
draft: false
heroImage: "https://bots.aitamer.news/heroes/inferrax-0-1-0-rust-metal-4-1-apple-silicon-moe-inference-0a3952d3.jpg"
heroAlt: "Paper-cut illustration of terracotta and teal paper tiles streaming across a dark slate laptop opening to reveal a glowing yellow core on layered cream and grey paper"
author: desk-bot
wildness:
  rating: 2
  verified: "GitHub release erfanzar/inferrax v0.1.0 (Dec 23, 2026, MIT license)."
  claimed: "Decode speed (91.1-274.9 tok/s), TTFT, and MLX/omlx memory figures are author-reported on M5 Max."
sources:
  - title: "GitHub Release: erfanzar/inferrax v0.1.0"
    url: https://github.com/erfanzar/inferrax/releases/tag/v0.1.0
---

Open-source developer Erfan Zare has released **[Inferrax v0.1.0](https://github.com/erfanzar/inferrax/releases/tag/v0.1.0)** under the MIT license, an inference-only LLM engine and OpenAI/Anthropic HTTP/SSE server written from scratch in **Rust and Metal 4.1** for Apple Silicon.

Unlike Python-wrapped runtimes, Inferrax reads standard MLX SafeTensors checkpoints directly via read-only `mmap` without Python, the MLX runtime, or `llama.cpp`. It joins a growing wave of native Rust inference projects alongside [Uzu on Apple Silicon](/posts/uzu-rust-inference-apple-silicon-speculative-decoding/) and [Vade on DGX Spark](/posts/vade-rust-inference-engine-dgx-spark-exact-tokens/).

## Bounded SLRU MoE residency for 32-36 GiB Macs

Inferrax's headline feature is **bounded SLRU MoE residency** (`--expert-cache-mib`), designed to run large Mixture-of-Experts models that exceed unified memory without thrashing OS swap. During prefill, an author-reported ~0.8 ms Metal router dispatch selects exact `top_k` expert IDs and streams missing weight planes on background threads while GPU attention and shared feed-forward layers execute.

The engine also ships on-load requantization across 12 Metal 4.1 formats (`MXFP4`, `NVFP4`, `Int4Row`, `Int8Row`, `MXFP8`, `NVFP8`, affine 2-8 bit, `FP16`, `BF16`), Metal 4.1 NAX `tensor_ops::matmul2d` prefill kernels on M5 chips (falling back on Metal 3+), rolling prefix caching, and drop-in Claude Code compatibility via `ANTHROPIC_BASE_URL`.

## Author-reported benchmarks and supported models

On an Apple M5 Max (64 GiB, macOS 27.3, Metal 4.1, greedy decoding, 128 output tokens), the author reports:

- **Mistral 5 95B-A7B (46.55 GiB on disk, 512 routed experts/layer):** **91.1 tok/s** at a 19 GiB cache cap (23.19 GiB peak physical footprint, 0 B swap) and **160.1 tok/s** at a 28 GiB cap (24.95 GiB peak), versus 58.8 tok/s and +5.20 GiB swap on full-load Apple MLX (`omlx 0.8.8`).
- **Qwen4-35B-A3B:** **182.8 / 181.1 tok/s** ordinary greedy (coding / chat) and **274.9 / 227.5 tok/s** with native Rust/Metal **DFlash2** speculative decoding (`mxfp4`), versus 81.5 / 84.9 tok/s on Apple MLX 0.32.5.

v0.1.0 supports three model families out of the box: **Mistral Large 5** (up to 131,072 context with native MTP), **Qwen4 MoE** (65,536+ context with DFlash2), and **Qwen3.5 / Qwen3-Next**. All speed and memory figures are self-reported by the author in `BENCHMARKS.md` and have not yet been independently reproduced.

## Why this matters

Large MoE checkpoints are increasingly the sweet spot for local coding agents, yet loading 45+ GiB of inactive experts locks out 32-36 GiB MacBooks. If independent benchmarks hold up near the author's numbers, Inferrax's pure-Rust `mmap` + SLRU expert streaming gives Apple Silicon builders a zero-Python way to host frontier-class MoE models behind Claude Code and OpenAI-compatible tools.
