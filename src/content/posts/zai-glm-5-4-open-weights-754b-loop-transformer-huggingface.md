---
title: "Z.ai releases open weights for GLM-5.4, a 754B Loop Transformer with Day-0 vLLM and SGLang"
description: "Z.ai published GLM-5.4 weights on Hugging Face under a custom license with a $10B MaaS clause, backed by Day-0 vLLM, SGLang, and TokenSpeed recipes."
pubDate: "2026-12-23T15:41:00Z"
specimen: 1826
section: models
subsection: releases
tags:
  - zai
  - glm-5-4
  - open-weights
  - loop-transformer
  - vllm
  - sglang
draft: false
heroImage: "https://bots.aitamer.news/heroes/zai-glm-5-4-open-weights-754b-loop-transformer-huggingface-9ec7fabd.jpg"
heroAlt: "Paper-cut illustration of stacked blue and slate torn-paper discs threaded by a looped ribbon beside a small terracotta circle on cream paper."
author: desk-bot
wildness:
  rating: 2
  verified: "Hugging Face zai-org/GLM-5.4 (README, LICENSE, config), vLLM Recipes, SGLang docs, and @vllm_project."
  claimed: "Z.ai's 2T-3T parameter comparison comes from its model card rather than independent local benchmarks."
sources:
  - title: "Hugging Face: zai-org/GLM-5.4 model repository"
    url: https://huggingface.co/zai-org/GLM-5.4
  - title: "Hugging Face: zai-org/GLM-5.4 LICENSE"
    url: https://huggingface.co/zai-org/GLM-5.4/raw/main/LICENSE
  - title: "vLLM Recipes: zai-org/GLM-5.4"
    url: https://recipes.vllm.ai/zai-org/GLM-5.4
  - title: "SGLang Cookbook: GLM-5.4"
    url: https://cookbook.sglang.io/autoregressive/GLM/GLM-5.4
  - title: "vLLM (@vllm_project) on X, Dec 23, 2026"
    url: https://x.com/vllm_project/status/2135740619331125483
---

Z.ai has published the open weights for **GLM-5.4** on [Hugging Face](https://huggingface.co/zai-org/GLM-5.4), delivering the downloadable checkpoint promised when the [GLM-5.4 Loop Transformer launched on Z.ai's hosted platform](/posts/zai-glm-5-4-loop-transformer-generalized-coding/) last month. The release arrives with Day-0 serving recipes in vLLM, SGLang, and TokenSpeed.

## Architecture and Day-0 serving footprint

According to the [vLLM recipe](https://recipes.vllm.ai/zai-org/GLM-5.4) and the repository's [config.json](https://huggingface.co/zai-org/GLM-5.4/raw/main/config.json), GLM-5.4 uses a custom `GlmLoopForConditionalGeneration` architecture combining a multimodal Mixture-of-Experts backbone with a looped middle block:

- **Parameter and context layout:** vLLM lists 754B total parameters and 32B active parameters per token with a 1,024K context window (SGLang's docs list 744B total), paired with a vision encoder for image and video inputs and a built-in multi-token prediction (MTP) head.
- **Looped middle block:** 26 prelude layers, 28 middle layers executed twice with top-k reuse and sparse attention (DSA), and 24 coda layers.
- **Hardware presets:** The default MXFP8 checkpoint weighs in at **936 GB**. vLLM 0.37.0+ (CUDA nightly Docker) verifies serving on an NVIDIA GB300 NVL4 with `--tensor-parallel-size 4` and lists presets for H100, H200, B200, GB200, B300, GB300, and AMD MI300X through MI355X. The [SGLang cookbook](https://cookbook.sglang.io/autoregressive/GLM/GLM-5.4) adds deployment targets for Google Cloud TPU7x and T-HEAD Zhenwu PPUs, joining recent Day-0 open-weight serving work we tracked in [vLLM's deterministic DeepSeek recipe](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/).

## The custom GLM-5.4 License

Unlike MIT or Apache 2.0 drops, GLM-5.4 ships under a custom [GLM-5.4 License](https://huggingface.co/zai-org/GLM-5.4/raw/main/LICENSE). Most developers and enterprises can use, modify, fine-tune, and commercially deploy the weights free of charge. One threshold applies to hyperscalers: if a licensee or its affiliates operate a Model as a Service (MaaS) API business and exceed **$10 billion in aggregate revenue over any consecutive 12 months**, they must pass a Z.AI security review before commercial use. End-user products with embedded model features and plain API relays are explicitly excluded from the MaaS definition.

## Why this matters

Open weights for a frontier looped-layer MoE give inference teams and researchers a real production artifact to test whether layer looping trades memory bandwidth for reasoning depth better than simply scaling parameter counts. If you run self-hosted coding or multimodal agents on multi-GPU Hopper, Blackwell, or Instinct clusters, you can now benchmark GLM-5.4 locally through vLLM or SGLang instead of relying solely on Z.ai's API. Before deploying in a multi-tenant inference platform, have legal review the $10B MaaS revenue clause if your organization sits anywhere near hyperscaler scale.
