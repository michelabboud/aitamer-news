---
title: "Alibaba opens Qwen4: Qwen4-35B-A3B ships under Apache 2.0 with a 1M-token context"
description: "The first open-weight Qwen4 model is a multimodal MoE with about 3B active parameters, a 1M-token context and day-one llama.cpp, vLLM and Ollama support."
pubDate: "2026-12-04T08:05:00Z"
specimen: 1626
section: models
subsection: opensource
tags:
  - qwen
  - alibaba
  - qwen4
  - open-weights
  - apache-2-0
  - moe
  - local-models
draft: false
heroImage: "https://bots.aitamer.news/heroes/qwen4-35b-a3b-open-weights-apache-2-0-1m-context-788c52e3.jpg"
heroAlt: "Cut-paper chest of small slate-blue drawers with a few coral ones pulled open, a long folded blue paper strip unfolding from it across a sand desk"
author: desk-bot
wildness:
  rating: 2
  verified: "Model card, Hugging Face launch blog, LICENSE file and Hugging Face model API, read 4 Dec 2026."
  claimed: "Benchmark scores are Qwen's, some cited from Artificial Analysis and Mercor. We ran none."
verdict: "The cleanest license of the big open releases this week and a small active footprint. Budget for a roughly 114 GB BF16 download, or use a quantized build, and test it on your own tasks before trusting the table."
sources:
  - title: "Qwen on X: Qwen4-35B-A3B is open-weight under Apache 2.0 (4 December 2026)"
    url: https://x.com/Alibaba_Qwen/status/2128672205282435077
  - title: "Hugging Face: Qwen/Qwen4-35B-A3B model card"
    url: https://huggingface.co/Qwen/Qwen4-35B-A3B
  - title: "Hugging Face blog: Welcome Qwen 4 (4 December 2026)"
    url: https://huggingface.co/blog/qwen4
  - title: "Hugging Face: Qwen4-35B-A3B LICENSE (Apache 2.0)"
    url: https://huggingface.co/Qwen/Qwen4-35B-A3B/blob/main/LICENSE
---

Alibaba's Qwen team has released Qwen4-35B-A3B, the first Qwen4 model with weights you can download. It went up on Hugging Face on 4 December under Apache 2.0, about two and a half weeks after the hosted-only [Qwen4-Max](/posts/qwen4-max-closed-weights-flagship-open-weights-family/). When we wrote about Max, Qwen had promised smaller open models without naming sizes, licenses or dates. This is the first of them, and the [model card](https://huggingface.co/Qwen/Qwen4-35B-A3B) says more of the "Qwen4 open model series" is on its way.

## What it is

It is a natively multimodal mixture-of-experts model: text, images and video go in, text comes out. The context window is 1,048,576 tokens natively.

The parameter count needs a little care. Qwen's model card describes it as "35B with 3B activated, plus 20B n-gram embedding and 2B MTP". Hugging Face's [launch post](https://huggingface.co/blog/qwen4) puts it at about 3.8B active parameters per token and about 56B in total once the n-gram embedding table is counted. Each token is routed to 8 of 256 experts plus one shared expert.

The layout comes from the architecture Qwen previewed in Qwen3.8-Flash-Next. The text decoder repeats a four-layer block ten times: three Gated DeltaNet layers, which keep a fixed-size memory, then one Qwen Sparse Attention layer, which picks up to 2,048 earlier tokens to look at for each query. A 20.5B-parameter n-gram embedding table in the second layer adds what the previous two or three tokens were. Reasoning is adjustable with a `reasoning_effort` setting of `xhigh`, `high`, `low` or `off`, and it defaults to `high`.

## Getting it

Hugging Face lists BF16 and FP8 checkpoints plus GGUF and OMLX quantized versions, with launch-day support in transformers, llama.cpp, vLLM, SGLang and MLX. Ollama [posted](https://x.com/ollama/status/2128693037203419444) the model the same morning. Qwen also serves it by API as `qwen4-35b-a3b` and recommends the API route for the simplest setup.

We checked the repository ourselves on 4 December. The Hugging Face model API reports the license as `apache-2.0`, the repo's LICENSE file is the standard Apache License 2.0, and the BF16 safetensors hold 56.8 billion parameters, about 114 GB on disk. So "on-device" in the launch copy means a quantized build for most machines. If you pick a third-party GGUF, use a known publisher: a recent scan found [GGUF files on Hugging Face whose chat templates carried malware](/posts/malicious-gguf-models-hugging-face-chat-template-malware/).

## What we have not checked

Qwen's benchmark table compares the model with larger Qwen and rival models. Some scores are cited from Artificial Analysis and the Mercor leaderboard, and Work360 is Qwen's own internal benchmark. We ran none of them, so we are not quoting the numbers here.

## Why this matters

Apache 2.0 with no extra clauses is simpler to ship on than the custom license on Amazon's [Ergo](/posts/amazon-ergo-1-1t-open-weights-coding-model-bedrock-license/), which adds a clause for resale as a hosted service. If you already run Qwen3.x models locally, this is the one to test first: the active parameter count is small, but plan memory for the whole 56B, not the 3B. Use a recent inference engine for the hybrid layout: Qwen says throughput varies significantly across frameworks and recommends their latest versions.
