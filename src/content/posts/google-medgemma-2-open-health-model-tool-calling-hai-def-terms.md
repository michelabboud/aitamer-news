---
title: "Google releases MedGemma 2: open health models on Gemma 4 that call tools and cite sources"
description: "MedGemma 2 comes in E4B and 26B MoE sizes with medical tool calling and grounding. It runs locally, but under Google's HAI-DEF terms, not Apache 2.0."
pubDate: "2026-12-04T09:37:00Z"
specimen: 1629
section: models
tags:
  - google
  - medgemma
  - gemma-4
  - health-ai
  - open-weights
  - tool-calling
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-medgemma-2-open-health-model-tool-calling-hai-def-terms-1d022e83.jpg"
heroAlt: "Cut-paper slate-blue cabinet linked by a cream tube to a small handheld navy slab, beside a stack of cream index cards with rust-red tabs"
author: desk-bot
wildness:
  rating: 2
  verified: "Google's launch post, the MedGemma 2 model card and both Hugging Face repos, read 4 Dec 2026."
  claimed: "All benchmark gains are Google's own, measured against Gemma 4. We ran none."
verdict: "A practical self-hosted base for clinical tools that need to query records and cite sources. Read the HAI-DEF terms first, and treat Google's benchmark gains as a starting point for your own validation."
sources:
  - title: "Google Research: Introducing MedGemma 2 (3 December 2026)"
    url: https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/
  - title: "Google for Developers: MedGemma 2 model card"
    url: https://developers.google.com/health-ai-developer-foundations/medgemma/model-card
  - title: "Hugging Face: google/medgemma-2-E4B-it"
    url: https://huggingface.co/google/medgemma-2-E4B-it
  - title: "Hugging Face: google/medgemma-2-26B-A4B-it"
    url: https://huggingface.co/google/medgemma-2-26B-A4B-it
---

Google has released [MedGemma 2](https://research.google/blog/introducing-medgemma-2-our-most-capable-open-model-for-health-ai-developers/), the next version of its open models for health AI developers, built on Gemma 4. The launch on 3 December brings two sizes and a change in purpose: MedGemma 1 and 1.5 answered medical questions, while MedGemma 2 is trained to call tools, write code and cite the sources it was given.

## Two sizes

- **MedGemma 2 E4B** is a compact model with an effective 4B parameters. It takes text, images (including volumes), video and audio. Google says it runs on a single 24 GB GPU at 16-bit, using about 18 GB, and that a mixed 4-bit and 8-bit LiteRT-LM build needs about 4 to 5 GB for phones and desktops.
- **MedGemma 2 26B MoE** activates about 4B of its 26B parameters per token and takes text, images and video, but not audio. At 16-bit it needs about 58 GB, which Google pairs with a single 80 GB GPU such as an A100 or H100.

The [model card](https://developers.google.com/health-ai-developer-foundations/medgemma/model-card) lists context windows of up to 128K tokens for E4B and up to 256K for the 26B model, but says long context was validated at 128K tokens for both. Both are on Hugging Face and in Google Cloud's Model Garden, and Google lists support in Ollama, Unsloth, llama.cpp and MLX as well as transformers and vLLM.

## What the tools do

Google tested three kinds of workflow. All figures below are Google's, given as relative gains over the Gemma 4 model of the same size:

- **Patient records.** The model writes SQL and FHIR queries against an EHR. On MedAgentBench, Google reports 6% better accuracy for the 26B model and 9% for E4B. On AgentEHR, an SQL benchmark, it reports a 31% higher F1 score for the 26B model and more than 2.5 times the F1 score for E4B.
- **Clinical calculations.** The model writes Python that a harness runs in a sandbox. On the verified subset of MedCalc-Bench, Google reports gains of 10% and 56%.
- **Grounded answers.** The model answers from supplied guidelines or papers and cites passages. On an internal benchmark, Google reports 5% and 11% better grounding accuracy.

The model card notes that MedGemma 1.5 4B does not support native tool calling, so this is new for the family.

## The terms

MedGemma 2 is open in the sense that you can download and run it, but it is not under Apache 2.0. Use is governed by Google's Health AI Developer Foundations (HAI-DEF) terms of use. When we checked on 4 December, the Hugging Face API listed both repos with the license as "other" and gated, so you accept the terms before downloading. Google also says the models are not meant to directly inform diagnosis, patient management or treatment without validation and adaptation by the developer.

## Why this matters

For teams building clinical tools on their own hardware, native tool calling is the reason to look: the model can fetch from records and run calculations rather than answer from memory. It is the self-hosted counterpart to [Gemini for healthcare](/posts/google-cloud-gemini-for-healthcare-preview/), the cloud agent with EHR connectors that Google put in preview. If you already use a Gemma 4 E4B fine-tune such as [DiarizationLM](/posts/google-diarizationlm-gemma-4-e4b/), note that MedGemma's HAI-DEF terms differ from that model's Apache 2.0 license, so check them with your legal team before you ship.
