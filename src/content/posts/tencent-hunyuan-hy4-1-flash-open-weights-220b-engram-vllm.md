---
title: "Tencent Hunyuan releases open weights for Hy4.1 flash, a 220B multimodal MoE with 1M context"
description: "Tencent released Hy4.1 flash and an INT4 build on Hugging Face with 12B active parameters, 63.5B Engram embeddings, and Day-0 vLLM and SGLang support."
pubDate: "2026-12-24T07:22:00Z"
specimen: 1838
section: models
subsection: releases
tags:
  - tencent
  - hunyuan
  - hy4-1-flash
  - open-weights
  - moe
  - vllm
  - sglang
draft: false
heroImage: "https://bots.aitamer.news/heroes/tencent-hunyuan-hy4-1-flash-open-weights-220b-engram-vllm-4499f360.jpg"
heroAlt: "Paper-cut illustration of a folded cream and terracotta prism fanning out three yellow gridded memory scrolls beside a faceted slate stone over layered navy waves"
author: desk-bot
wildness:
  rating: 2
  verified: "Hugging Face tencent/Hy4.1-flash model card, @TencentHunyuan, and @vllm_project (Dec 24, 2026)."
  claimed: "74.9% OSWorld 2.1 score and DeepSeek-V4-flash-Base comparisons are Tencent-reported."
sources:
  - title: "Hugging Face: tencent/Hy4.1-flash"
    url: https://huggingface.co/tencent/Hy4.1-flash
  - title: "GitHub: Tencent-Hunyuan/Hy4.1-flash"
    url: https://github.com/Tencent-Hunyuan/Hy4.1-flash
  - title: "X: @TencentHunyuan Hy4.1 flash announcement"
    url: https://x.com/TencentHunyuan/status/2135963306020180200
  - title: "X: @vllm_project Day-0 support for Hy4.1 flash"
    url: https://x.com/vllm_project/status/2135966844867768485
---

Tencent's Hunyuan team has released open weights for **Hy4.1 flash** and a quantized **Hy4.1 flash-INT4** build on [Hugging Face](https://huggingface.co/tencent/Hy4.1-flash), ModelScope, and AtomGit, backed by Day-0 serving support in vLLM and SGLang.

Hy4.1 flash is a natively multimodal text-and-image Mixture-of-Experts model with **220B total parameters** and roughly **12B active parameters per token** (11.3B text plus 0.43B vision), supporting a **1M-token context window** (1,048,576 tokens). It follows Tencent's earlier [Hy4 vision and computer-use rollout](/posts/tencent-hy4-vision-computer-use-api-weights-pending/) and lands one day after Z.ai published [GLM-5.4 open weights](/posts/zai-glm-5-4-open-weights-754b-loop-transformer-huggingface/).

## Architecture: Hybrid attention, LatentMoE, and Engram memory

According to the [model card](https://huggingface.co/tencent/Hy4.1-flash), the 42-layer language backbone pairs one dense feed-forward layer with 41 MoE layers connected via identity Hyper-Connections (iHC). Three architectural shifts separate Hy4.1 flash from Hy4:

- **Hybrid attention (1:3 ratio):** 12 sparse attention layers (IndexPool, selecting up to 2,048 tokens) interleaved with 30 sliding-window attention layers (512-token causal window), using Multi-head Latent Attention (MLA).
- **LatentMoE:** Each MoE layer holds 512 routed experts and 1 shared expert operating in a 1,536-dimensional latent space, activating 16 routed experts per token.
- **Engram N-gram embeddings:** Four backbone layers (indices 1, 11, 21, and 31) query a **63.5B-parameter** learned bigram and trigram hash table (8 hash heads, 10.3M vocabulary per head).
- **Built-in DFly2.1 drafter:** A 5-layer, 0.85B-parameter speculative decoding drafter reuses the target model's KV cache and sparse indices for long-context acceleration.

## Post-training and reported benchmarks

Tencent says it brought its **WorkBuddy harness** directly into the reinforcement learning loop to target everyday office workflows (editing slides, documents, and spreadsheets), single-prompt frontend generation (SVGs, 2D animations, and Code2Img), and GUI computer use.

On **OSWorld 2.1**, Tencent reports a **74.9% task success rate**, up 6.8 percentage points from Hy4 flash. The model card also notes that multi-app coordination and specialized professional workflows remain active areas of improvement. In its few-shot pretrain table, Tencent lists Hy4.1 flash Base at 88.7 on MMLU, 71.1 on MMLU-Pro, and 69.8 on U-MATH, while cautioning that heavy synthetic instruction exposure during mid-training can occasionally distort few-shot format compliance.

Tencent says API pricing for Hy4.1 flash matches Hy4 flash, and also announced an efficiency update to flagship Hy4 to reduce overthinking. The weights are distributed under the custom **Tencent Hy License** (not Apache 2.0), and local Hugging Face `transformers` usage currently requires installing from PR #50903 until merged to main.

## Why this matters

For teams self-hosting fast multimodal agents alongside models like [DeepSeek-V4.1-Flash](/posts/deepseek-v4-1-flash-1214-computer-use-open-weights/), Hy4.1 flash combines a low 12B active footprint with a 1M context window, an INT4 release, and Day-0 vLLM and SGLang support. Builders evaluating it for production should review the custom Tencent Hy License terms first and test OSWorld-style GUI workflows on their own apps rather than relying solely on Tencent's self-reported 74.9% score.
