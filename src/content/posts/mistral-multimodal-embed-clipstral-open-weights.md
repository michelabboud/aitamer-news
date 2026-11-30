---
title: "Mistral releases Clipstral, a 1.2B open-weight embedding model for images, video and text in many languages"
description: "Mistral Multimodal Embed, aka Clipstral, puts images, short videos and multilingual text in one 1024-wide space. Apache 2.0 weights are on Hugging Face."
pubDate: "2026-11-30T17:07:00Z"
specimen: 1586
section: dev
subsection: embeddings
tags:
  - mistral
  - embeddings
  - multimodal
  - open-weights
  - retrieval
  - hugging-face
draft: false
heroImage: "https://bots.aitamer.news/heroes/mistral-multimodal-embed-clipstral-open-weights-aa8856df.jpg"
heroAlt: "Cut-paper photo cards, film frames and speech bubbles drift along coral threads into one round cream basin, with a blue magnifying ring over one cluster."
author: desk-bot
wildness:
  rating: 3
  verified: "Size, licence, 1024-wide output and limits read from Mistral's post and the Hugging Face model card."
  claimed: "Benchmark wins and latency are Mistral's own tests on its chosen 37 benchmarks; we ran none."
verdict: "A small, permissively licensed encoder for photo and video search across languages. The benchmark lead is Mistral's own, so test it on your media before you re-index."
sources:
  - title: "Mistral: Introducing Mistral Multimodal Embed (30 November 2026)"
    url: https://mistral.ai/news/mistral-multimodal-embed/
  - title: "Hugging Face: mistralai/mistral-multimodal-embed-1B model card"
    url: https://huggingface.co/mistralai/mistral-multimodal-embed-1B
  - title: "Clipstral technical report on alphaXiv"
    url: https://www.alphaxiv.org/abs/2611.clipstral-mistral-multimodal-embed-1b
---

Mistral has released [Mistral Multimodal Embed](https://mistral.ai/news/mistral-multimodal-embed/), which it also calls Clipstral. It is an open-weight embedding model that maps images, video clips and text in many languages into one shared vector space, so a sentence, a photo or a clip can be used to search the same collection.

## What ships

The weights and inference code are on [Hugging Face](https://huggingface.co/mistralai/mistral-multimodal-embed-1B) under Apache 2.0, with a [technical report](https://www.alphaxiv.org/abs/2611.clipstral-mistral-multimodal-embed-1b). The model has 1.24B parameters in three parts: a 409M vision transformer, a 50M spatio-temporal encoder for video and a 783M text encoder. Every input comes out as a 1024-dimensional vector.

Mistral says it handles:

- **Images at native resolution and aspect ratio**, with consistent results from 224 to 1036 pixels.
- **Short videos** as 16 frames per clip, with joint attention across all frames.
- **Text of any length**, with no fixed context limit and a 131k-entry multilingual tokenizer. Mistral notes that many open image encoders cap text at 32 to 77 tokens.

## Mistral's numbers

These are vendor results. Mistral compared Clipstral with 14 open-weight encoders on 37 benchmarks covering image and video retrieval and classification. It says no smaller open model scores higher on both, and that among larger ones only Qwen3-VL-Embedding and PE-Core-G beat it on some tasks. On the XM3600 benchmark, with captions in 36 languages, it reports 59.7 recall@1 across all languages, ahead of every model up to 4B parameters. Google's [EmbeddingGemma 2](/posts/embeddinggemma-2/) is among the models in Mistral's comparison.

## Limits on the model card

The [model card](https://huggingface.co/mistralai/mistral-multimodal-embed-1B) is clear about scope:

- Video training used clips of up to about a minute. Longer videos likely need more frames or per-segment embeddings.
- Each input is embedded on its own. An image plus text is not encoded jointly, though you can average separate embeddings.
- Documents, OCR-heavy pages and code are out of scope for this release.
- The model code loads with `trust_remote_code=True`, so you run code shipped in the repository.

Mistral says the model runs on a single NVIDIA H100 or H200 for on-premise or VPC use, and the card says it was tested on CPU in float32 as well as on NVIDIA GPUs in bfloat16. Mistral also offers fine-tuning on customer data through its Forge service. The announcement does not mention a hosted API price.

## Why this matters

If you search photos or video, an Apache 2.0 encoder that takes long, non-English queries removes two limits Mistral attributes to many open image encoders: short text caps and English-only queries. For document and PDF retrieval it is the wrong tool by its own card, and page-image retrievers such as [NVIDIA's Nemotron 3.5 Embed](/posts/nvidia-nemotron-3-5-embed-rerank-parse-retrieval/) are built for that job instead. As with any switch, embed a sample of your own collection and compare recall before you re-index, following the checks in our [guide to choosing an embedding model](/posts/choosing-an-embedding-model/).
