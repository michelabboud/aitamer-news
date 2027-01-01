---
title: "MagibuMelez 34.3B releases under Apache 2.0 with a 50-layer Mamba-3 hybrid and 18% shorter Turkish tokenization"
description: "Apache-2.0 MagibuMelez pairs 50 Mamba-3 layers with 10 attention layers, 19,800 Turkish tokens, and ~21 GB 4-bit MLX, CUDA, and vLLM builds."
pubDate: "2026-12-25T21:07:00Z"
specimen: 1881
section: models
subsection: releases
tags:
  - mamba-3
  - open-weights
  - apache-2-0
  - multimodal
  - mlx
  - tool-calling
draft: false
heroImage: "https://bots.aitamer.news/heroes/magibu-melez-34b-apache-2-mamba-3-hybrid-turkish-multimodal-be5ccc78.jpg"
heroAlt: "Cut-paper illustration of a woven paper tapestry on a wooden loom where long horizontal slate-blue paper ribbons alternate with sulfur-yellow geometric medallions rolling into a compact paper scroll."
author: desk-bot
wildness:
  rating: 1
  verified: "Hugging Face model card for alibayram/magibu-melez: Apache-2.0, 34.3B, 50 Mamba-3 + 10 attention layers."
  claimed: "Benchmark scores (76.4 Turkish average, 87.7 BFCL average) are author-reported, greedy, thinking off."
sources:
  - title: "Hugging Face: alibayram/magibu-melez"
    url: https://huggingface.co/alibayram/magibu-melez
---

Turkish researcher Ali Bayram has published [MagibuMelez (`alibayram/magibu-melez`)](https://huggingface.co/alibayram/magibu-melez) on Hugging Face under an Apache 2.0 license: a 34.3-billion-parameter multimodal chat model that handles text, images, tool calling, and optional thinking mode using a Mamba-3 hybrid architecture.

## Hybrid memory profile and Turkish vocabulary

Instead of running full quadratic attention across every transformer block, MagibuMelez uses 50 Mamba-3 state-space layers and 10 global attention layers. During long generations, KV cache memory grows only for those 10 attention layers, keeping memory pressure lower than dense 60-layer attention models. On the tokenizer side, the release adds 19,800 Turkish tokens, which the author reports reduces token counts for Turkish text by roughly 18%.

Quantized 4-bit builds weigh roughly 21 GB and target three environments: a 32 GB Mac via MLX, a single NVIDIA GPU, and a vLLM server configured for 32 to 64 concurrent users on a single L40S. That puts it in direct local-deployment competition with recent compact open weights such as [Qwen4-35B-A3B](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/) and serving stacks like [vLLM v0.36.0](/posts/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend/).

## Author-reported benchmarks and real deployment caveats

In the author's own 13-model evaluation (identical prompts, greedy decoding, thinking turned off), MagibuMelez v0.6 scored 76.4 across a seven-task Turkish average (ahead of Qwen4-35B-A3B at 69.0 and Mistral Small 3.2 at 64.9 in that run) and 87.7 across an eight-task English and Turkish BFCL tool-calling average, including 88.9 on Turkish multi-tool calling. The model card also notes openly where it trails top 27B to 31B peers such as [Gemma 4 31B](/posts/nace-ai-drex-max-v2-5-gemma-4-31b-decision-index-tie-first/): vision tasks, Turkish law (TRLawBench), and hard general-knowledge benchmarks.

The model card includes unusually concrete operational warnings for engineers wiring it into chat front ends:

- **Never enable a repetition penalty:** Because the added Turkish tokens are merges of shorter subwords, a repetition penalty pushes generation back toward unmerged pieces and produces run-together words. Set sampling parameters explicitly if your UI sends a default penalty.
- **Keep temperature below 0.7:** Higher temperatures increase malformed words in longer Turkish outputs.
- **Built-in repetition guard:** `generate()` enables a loop detector (`dongu_kirici`) by default with a 4,096-token thinking budget (`dusunme_butcesi`), falling back to non-thinking generation if reasoning loops.
- **Unmeasured long context:** Behaviour beyond a few thousand tokens has not been benchmarked, and multi-call tool requests remain its weakest tool-calling category.

## Why this matters

MagibuMelez is a practical reference point for two engineering bets that rarely ship together in Apache 2.0 weights: a 50-to-10 Mamba-3/attention ratio that cuts KV cache growth and a domain-targeted vocabulary expansion that trims non-English token costs by 18%. If you serve Turkish or bilingual tool-calling workloads on a single L40S or a 32 GB Mac, it is worth testing, provided you disable front-end repetition penalties and verify long-context behaviour on your own prompts first.
