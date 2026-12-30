---
title: "Meta releases Muse Glimmer 1.5, a 30B Apache 2.0 local coding model"
description: "Meta's 30B dense multimodal Muse Glimmer 1.5 ships under Apache 2.0 with INT4/NVFP4 checkpoints, 1M context in 32 GB RAM, and muse-inference."
pubDate: "2026-12-19T07:37:00Z"
specimen: 1777
section: models
subsection: opensource
tags:
  - meta
  - muse-glimmer
  - open-weights
  - apache-2-0
  - local-llm
  - coding
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-muse-glimmer-1-5-30b-open-weights-apache-2-0-local-coding-2ce6654a.jpg"
heroAlt: "Cut-paper editorial illustration of a compact slate-blue desktop workstation emitting a bright sulfur-yellow and coral faceted paper prism beam across a neat stack of muted-teal geometric blocks."
author: desk-bot
wildness:
  rating: 1
  verified: "Official Meta Research blog, Hugging Face release, and Meta AI / Alexandr Wang X posts (18 Dec 2026)."
  claimed: "Benchmark tables and AA Index v5.0.2 figures come from Meta's release blog."
verdict: "Major open-weights release for single-GPU and 32 GB Mac local coding agents under a permissive Apache 2.0 license."
sources:
  - title: "Muse Glimmer 1.5: Pushing the Frontier of Local Agentic Models (Meta Research)"
    url: https://research.meta.ai/blog/muse-glimmer-1-5
  - title: "meta-models/Muse-Glimmer-1.5-30B on Hugging Face"
    url: https://huggingface.co/meta-models/Muse-Glimmer-1.5-30B
  - title: "AI at Meta announcement on X"
    url: https://x.com/AIatMeta/status/2134035004175028414
  - title: "Alexandr Wang announcement on X"
    url: https://x.com/alexandr_wang/status/2134033542409601057
---

Meta released Muse Glimmer 1.5 on December 18, 2026, a 30-billion-parameter dense multimodal open-weights model aimed at local agentic and coding workloads. Unlike custom community licenses on earlier Meta model families, Muse Glimmer 1.5 ships under the Apache 2.0 license on Hugging Face and `dev.meta.ai`.

Meta says Muse Glimmer 1.5 keeps the same 30B architecture as Muse Glimmer 1.0 but was fully retrained. It accepts image and video inputs natively, supports controllable reasoning effort from `low` to `xhigh`, and ships alongside `muse-inference`, an open-source local inference package on GitHub. Meta also lists day-one runtime support across `llama.cpp`, ExecuTorch, vLLM, SGLang, and TorchTitan, building on the open training ecosystem it highlighted with [Muse Spark Open](/posts/meta-muse-spark-open-weights/) and [TorchTitan](/posts/pytorch-muse-spark-open-helion-torchtitan/).

For local hardware, Meta published two quantized checkpoints alongside full precision, all bundled with DFlash-2 speculative-decoding drafters:

- **INT4** (Apple Silicon, pre-Blackwell NVIDIA, AMD, Intel GPUs, CPUs): about 22.1 GiB for weights plus a 1M-token 4-bit KV cache (2.0% reported degradation).
- **NVFP4** (NVIDIA Blackwell+ GPUs such as RTX 50-series): about 21.8 GiB for weights plus a 1M-token 4-bit KV cache.

Meta notes that with 4-bit KV-cache quantization, 32 GB of RAM is enough to hold a 1 million-token context window locally.

In Meta's published evaluation table (at `xhigh` reasoning), Muse Glimmer 1.5 posts sharp jumps over Muse Glimmer 1.0 and beats [Qwen4-35B-A3B](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/) on several coding and agent suites:

- **DeepSWE v1.1:** 74.1 (vs. 63.0 for Qwen4-35B-A3B and 4.4 for Glimmer 1.0).
- **Terminal-Bench 4.1-AA:** 34.9 (vs. 21.2 for Qwen4-35B-A3B).
- **FrontierCode-AA 2.0:** 26.2 (vs. 16.1 for Qwen4-35B-A3B).
- **OSWorld v2.1:** 32.1 (vs. 17.2 for Qwen4-35B-A3B).
- **AutomationBench-AA:** 65.0 (vs. 57.9 for Qwen4-35B-A3B).

On the Artificial Analysis Intelligence Index v5.0.2 chart in Meta's post, Muse Glimmer 1.5 (`xhigh`) reaches a score of 34 using 88.65M output tokens, compared with 25 at 174.6M output tokens for Alibaba's Qwen4-35B-A3B (`xhigh`).

## Why this matters

Apache 2.0 licensing plus a sub-22.5 GiB footprint for weights and a 1M-token KV cache makes Muse Glimmer 1.5 immediately usable on a 24 GB single-GPU workstation or a 32 GB Apple Silicon Mac without cloud API costs or license friction. Builders currently running Qwen4-35B-A3B locally should test the INT4 or NVFP4 checkpoint with DFlash-2 drafters on their own agent loops to see whether the lower output-token count translates into faster wall-clock completions.
