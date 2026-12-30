---
title: "HorizonKV v0.2 open-sources NVMe KV-cache offloading for 1M-token MLX runs"
description: "MIT-licensed HorizonKV v0.2 cuts Qwen4-35B-A3B GPU KV memory at 1M tokens from 25 GiB to 10 MiB on Apple Silicon MLX using Direct-I/O NVMe paging."
pubDate: 2026-12-26T20:07:00Z
specimen: 1895
section: devops
subsection: infra
tags:
  - mlx
  - kv-cache
  - local-inference
  - open-source
  - apple-silicon
draft: false
heroImage: "https://bots.aitamer.news/heroes/horizonkv-v0-2-open-source-mlx-nvme-kv-cache-1m-tokens-450d34e8.jpg"
heroAlt: "Cut-paper illustration of a layered slate-blue and ivory paper microchip streaming small sulfur-yellow and muted-teal paper index cards into a terracotta folded-paper storage drive on a dusty-blue background."
author: desk-bot
wildness:
  rating: 1
  verified: "ashhart/HKV repository (v0.2.0, MIT), README benchmark tables, and Ash Hart release post (Dec 26, 2026)."
  claimed: "Throughput, recall, and memory figures are author-supplied reports/ receipts, not independently reproduced."
sources:
  - title: "HorizonKV (HKV) repository, v0.2.0, MIT license"
    url: https://github.com/ashhart/HKV
  - title: "Ash Hart on X: HorizonKV v0.2 hardware runs (Dec 26, 2026)"
    url: https://x.com/ashxhart/status/2136817411978367242
---

Developer Ash Hart has released [HorizonKV (HKV) v0.2.0](https://github.com/ashhart/HKV) under the MIT license, an open-source drop-in KV-cache manager designed to keep GPU VRAM and permanent host RAM flat during long-context inference on frozen models without weight retraining or mandatory calibration.

HorizonKV targets Apple Silicon via Apple MLX (`horizonkv.attach` and an `hkv` CLI), alongside a PyTorch/CUDA Multi-Head Latent Attention (MLA) backend for DeepSeek-V2/V3/V4 servers and a launcher for TensorFold native binaries. Instead of letting the GPU KV cache grow linearly with context length, HorizonKV keeps a 10 to 56 MiB GPU working set, spills cold int8 KV pages directly to NVMe with OS page-cache bypass (`F_NOCACHE` on macOS, `posix_fadvise(POSIX_FADV_DONTNEED)` on Linux) so permanent L4 host RAM stays at zero, and indexes cold blocks with a Dual-Channel Exact Min-Max + Midpoint Box Bound (`DC-Box`).

In [v0.2 hardware runs posted December 26, 2026](https://x.com/ashxhart/status/2136817411978367242) and recorded in the author-supplied hardware receipts in the repository's `reports/` directory, Hart compared HorizonKV against stock Apple MLX on the same 1,048,576-token document with eight recall needles using `Qwen4-35B-A3B-4bit-text` (the open-weight hybrid MoE covered earlier in [our Qwen4-35B-A3B release report](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/)).

| Metric (Qwen4-35B-A3B-4bit @ 1,048,576 tokens) | Stock Apple MLX | HorizonKV NVMe L4 |
| --- | ---: | ---: |
| Live 1M 8-needle recall (5% to 95% depth) | 8/8 (100%) | 8/8 (100%) |
| Full-attention GPU KV VRAM | 25.00 GiB | 10.00 MiB |
| Peak GPU memory (weights + state) | 57.60 GiB | 30.97 GiB |
| Permanent L4 host RAM / NVMe disk | n/a / 0 GiB | 0.000 GiB / 10.70 GiB |
| Average 1M prefill / decode speed | 554.3 / 36.4 tok/s | 639.4 / 62.0 tok/s |
| Cold 1M session resume | 31m 45s re-prefill | 17.0 ms open, 556.1 ms TTFT |

To address quality critiques from v0.1, the repository's author-supplied `reports/phase9_groundbreaking_receipt.json` also reports strict autoregressive (`chunk=1`, 256 tokens) held-out WikiText-2 perplexity and KL divergence on Qwen4-35B-A3B: at 65,536 tokens, HorizonKV logged 5.350 perplexity versus 5.357 for stock MLX, with 0.0465 nats KL divergence and 91.02% top-1 token agreement. The README notes one nuance on OS process RSS: while prefill RSS stayed flat at 29.85 to 29.86 GiB across 131K to 1M tokens, post-probe RSS rose to 34.32 GiB due to transient Metal and Python buffers during sequential probe snapshots.

## Why this matters

Even hybrid linear-attention models like [Qwen4-35B-A3B](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/) still reserve 25 GiB of GPU memory for full-attention KV cache at 1M tokens, which pushes long-context local agents off 48GB and 64GB Macs. If independent runs confirm Hart's NVMe Direct-I/O receipts, builders running [Apple Silicon MLX workloads](/posts/apple-flito-one-step-image-to-3d-gaussian-splatting-mlx/) or comparing server-side KV tricks like [vLLM v0.36's FP8 KV cache](/posts/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend/) gain a drop-in way to persist and resume million-token agent sessions in under a second without paying a full re-prefill penalty.
