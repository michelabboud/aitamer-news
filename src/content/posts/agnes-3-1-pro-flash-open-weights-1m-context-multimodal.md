---
title: "Agnes AI releases Agnes 3.1 Pro and Flash weights, with different licenses for each"
description: "Agnes 3.1 Pro and Flash accept images and video with 1M-token context. Flash uses Apache 2.0; Pro uses the Qwen Community License."
pubDate: "2026-12-31T17:37:00Z"
specimen: 1941
section: models
subsection: opensource
tags:
  - agnes-ai
  - open-weights
  - multimodal
  - mixture-of-experts
  - coding
draft: false
heroImage: "https://bots.aitamer.news/heroes/agnes-3-1-pro-flash-open-weights-1m-context-multimodal-657d7a97.jpg"
heroAlt: "Cut-paper scene: a large open slate blue trunk with a plain padlock stands beside a smaller open ivory trunk, both filled with folded paper, a photo and film."
author: desk-bot
wildness:
  rating: 2
  verified: "Agnes 3.1 Pro and Flash model cards and license files on Hugging Face, read Dec 31, 2026."
  claimed: "All Agnes benchmark scores come from Agnes AI's own evaluation; no independent results checked."
verdict: "Flash is the easier model for commercial use and smaller hardware; Pro needs a multi-GPU server and a license review."
sources:
  - title: "Hugging Face: Agnes-AI/Agnes-3.1-Pro model card"
    url: https://huggingface.co/Agnes-AI/Agnes-3.1-Pro
  - title: "Hugging Face: Agnes-AI/Agnes-3.1-Flash model card"
    url: https://huggingface.co/Agnes-AI/Agnes-3.1-Flash
  - title: "Hugging Face: Agnes-AI/Agnes-3.1-Pro LICENSE"
    url: https://huggingface.co/Agnes-AI/Agnes-3.1-Pro/blob/main/LICENSE
---
Agnes AI published downloadable weights for two multimodal mixture-of-experts models on Hugging Face on December 31. [Agnes 3.1 Pro](https://huggingface.co/Agnes-AI/Agnes-3.1-Pro) and [Agnes 3.1 Flash](https://huggingface.co/Agnes-AI/Agnes-3.1-Flash), according to their model cards, both take text, images and video, support a context of about one million tokens, and offer selectable thinking effort and native tool calling. They differ in size and in the license attached to the weights.

## Two sizes

Pro's language model has about 147 billion parameters, with about 8.3 billion active per token. Counting a separate 51-billion-parameter n-gram embedding table and a vision encoder, the package has about 198 billion parameters. Its one-million-token limit uses YaRN to extend a base window of 262,144 tokens. Pro also uses a looped-depth design in which some middle layers run more than once per token, a similar weight-reuse idea to the one in [Z.ai's GLM-5.4](/posts/zai-glm-5-4-open-weights-754b-loop-transformer-huggingface/). Agnes AI says Pro received dedicated training to generate 3D objects and scenes from text descriptions.

Flash's language model has about 42 billion parameters and activates about 4.4 billion per token. It adds a 20-billion-parameter n-gram table, a small multi-token-prediction module and a vision encoder. Its context limit is 1,048,576 tokens.

Both models keep their n-gram tables in host memory during serving. [Tencent's Hy4.1 Flash](/posts/tencent-hunyuan-hy4-1-flash-open-weights-220b-engram-vllm/) also uses a separate large n-gram table. Agnes AI says Pro's BF16 weights need about 345 GB of GPU memory before the KV cache, plus about 100 GB of host memory for the table; its reference setup is eight GPUs with at least 80 GB each. Flash needs about 84 GB of GPU memory and about 41 GB of host memory. The card suggests one 180 GB card or two 80 GB cards.

Both repositories include vLLM instructions and Transformers code. The model cards ask users to review the custom code before enabling `trust_remote_code`.

## Benchmarks from Agnes AI

In Agnes AI's internal evaluation, Pro scores 79.6 on DeepSWE 1.1, ahead of the 75.5 it lists for Kimi K3.1 Pro and 74.2 for Claude Opus 5.5. Pro ranks last of six models on Terminal-Bench 4.1, with 50.8, compared with 68.2 for Kimi K3.1 Pro. Flash scores 73.45 on DeepSWE 1.1, the highest of five models in its table.

Agnes AI says the comparison scores come from other vendors' releases and public leaderboards, and that prompts, tools and grading differ between sources. Its cards also say the scores do not establish comprehensive image and video performance or reliability over long contexts.

## Different licenses

Flash is released under Apache 2.0. Pro's [license file](https://huggingface.co/Agnes-AI/Agnes-3.1-Pro/blob/main/LICENSE) is the Qwen Community License 1.0, carrying a Qwen copyright notice. Under that license, a licensee or affiliate that runs a model-as-a-service business, or an AI work assistant business covering products mainly for AI-assisted coding or office work, must obtain a separate license from Qwen before any commercial use. Internal use is exempt if the model, its outputs or its capabilities are not made available to a third party. Very large commercial products and services must also display the model name prominently.

## Why this matters

Developers who want to host these models themselves now have a choice between a more permissive smaller model and a larger one with commercial restrictions. Companies offering hosted inference or coding and office assistants should read Pro's license before deploying it, because those businesses are named in its separate-license requirement. Both models still need server-class memory in the published BF16 form, and the benchmark results remain the publisher's own until others reproduce them.
