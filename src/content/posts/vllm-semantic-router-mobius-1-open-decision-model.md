---
title: "vLLM Semantic Router releases MOBIUS 1.0, an Apache-2.0 multimodal decision model with six plug-in heads"
description: "MOBIUS 1.0 reads text, images, video, or PDFs once to answer up to 128 questions with calibrated probabilities under Apache-2.0 in BF16, FP8, and INT4."
pubDate: "2026-12-24T12:07:00Z"
specimen: 1846
section: models
subsection: opensource
tags:
  - vllm
  - open-weights
  - routing
  - multimodal
  - amd-instinct
  - apache-2-0
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-semantic-router-mobius-1-open-decision-model-39df37df.jpg"
heroAlt: "Cut-paper illustration of a folded Mobius ribbon focusing a single paper light beam into six neat geometric routing tabs."
author: desk-bot
wildness:
  rating: 2
  verified: "vLLM Semantic Router launch post (Dec 24, 2026) and Hugging Face model card vllm-sr/mobius-1 (Apache-2.0)."
  claimed: "Latency (299 ms, 333 ms, 1.5 s for 1, 8, 128 questions on one MI325X) and 0.03 ECE are author-reported."
sources:
  - title: "Hugging Face: vllm-sr/mobius-1 model card"
    url: https://huggingface.co/vllm-sr/mobius-1
  - title: "vLLM Semantic Router: MOBIUS 1.0 launch post"
    url: https://vllm-sr.ai/blog/mobius-1-0-one-read-every-decision/
  - title: "X: @vllm_project MOBIUS 1.0 announcement"
    url: https://x.com/vllm_project/status/2135950609862037546
---

The vLLM Semantic Router team has released **[MOBIUS 1.0](https://vllm-sr.ai/blog/mobius-1-0-one-read-every-decision/)**, an Apache-2.0 open-weight multimodal decision model hosted on [Hugging Face](https://huggingface.co/vllm-sr/mobius-1) in BF16, FP8, and INT4 formats. Rather than generating free-form tokens and forcing application code to parse JSON, MOBIUS reads a text, JSON payload, image, video, or PDF once in both directions and outputs typed, structured decisions with calibrated probabilities.

The model totals roughly 28.4 billion parameters including its vision tower (26.51B language backbone, vision tower and adapter, plus a 1.7M-parameter readout replacing the standard language-model head). Its frozen core handles three question types in plain words without fine-tuning or prompt templates: multiple choice, yes/no, and numeric scoring. Because each question block attends to the shared input and itself rather than other question blocks, asking many questions about the same document amortizes the read cost. On one AMD Instinct MI325X in BF16, the authors report median latencies of 299 ms for a single question, 333 ms for eight questions, and 1.5 seconds for 128 questions over a 2,000-token text, with an expected calibration error of 0.03 on a held-back half of their public suite.

MOBIUS 1.0 is structured around a frozen core plus six modular extensions (~0.1B parameters each, ~0.3B for relation, about 3.4 GB total) that run in a second pass over the same input: **Extract** (normalized field values), **Span** (labeled entity mentions), **Verify** (grounding an answer against its source), **Relation** (96 entity relation types, reported at 0.791 micro-F1), **Box** (object localization in images via 128 ordinal bins per edge), and **Track** (bounding boxes across video frames). According to the model card, loading any subset of extensions leaves the core model's outputs bit-for-bit identical.

The release builds directly on the team's recent [vLLM Semantic Router routing recipes](/posts/vllm-semantic-router-recipes-multi-model-agent-routing/) and joins a busy week of vLLM-ecosystem infrastructure work, alongside Cloudflare's [TEPD disaggregation on Workers AI](/posts/cloudflare-workers-ai-tepd-disaggregation-vllm-multimodal/) and vLLM's [bitwise-identical serving collaboration with NVIDIA and Inferact](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/). Serving BF16 weights requires a single 64 GB GPU on CUDA or ROCm, with FP8 and INT4 builds available for smaller footprints.

## Why this matters

Production agent pipelines routinely waste latency and tokens running separate LLM calls for routing, safety checks, field extraction, and citation verification on the exact same payload. An Apache-2.0 decision model that answers 8 to 128 structured questions in a single forward pass with calibrated probabilities gives platform engineers a concrete drop-in alternative to brittle prompt-and-parse classifier chains, though teams should validate calibration and tail latency on their own domain inputs before replacing existing guardrails.
