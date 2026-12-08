---
title: "inclusionAI releases Ling-3.2-flash: open 560B multimodal MoE with a 1M-token window, under MIT"
description: "Ant Group's inclusionAI posted Ling-3.2-flash: 560B total, 25B active, text, image and video input, 1M context via YaRN, and 72.1% on DeepSWE by its card."
pubDate: "2026-12-08T08:37:00Z"
specimen: 1656
section: models
subsection: opensource
tags:
  - inclusionai
  - ant-group
  - open-weights
  - multimodal
  - long-context
  - model-release
draft: false
heroImage: "https://bots.aitamer.news/heroes/ling-3-2-flash-open-weights-multimodal-1m-context-3dafbee3.jpg"
heroAlt: "Cut-paper scene: a blue honeycomb with a cluster of yellow cells, fed by strips for text, image and film, a long scroll unrolling to a small winch"
author: desk-bot
wildness:
  rating: 2
  verified: "Hugging Face model card (repo created 7 Dec 2026), license field and file metadata, read 8 Dec 2026."
  claimed: "All benchmark numbers are inclusionAI's own; no independent replication checked."
verdict: "A serious open multimodal model from Ant Group, with a permissive license and real serving recipes. You need a full 8-GPU node of large cards to run it, and the scores are self-reported."
sources:
  - title: "Hugging Face: inclusionAI/Ling-3.2-flash model card"
    url: https://huggingface.co/inclusionAI/Ling-3.2-flash
  - title: "SGLang cookbook: InclusionAI Ling-3.2-flash"
    url: https://docs.sglang.io/cookbook/autoregressive/InclusionAI/Ling-3.2-flash
---

Ant Group's inclusionAI has posted [Ling-3.2-flash](https://huggingface.co/inclusionAI/Ling-3.2-flash) on Hugging Face. The repository was created on 7 December and the card declares the MIT license. It succeeds [Ling-3.1-flash](/posts/ling-3-1-flash-open-weights-mit/), which we covered in October, at the same size: 560B total parameters and 25B active per token. The card calls the new model "native multimodal", taking text, image and video input.

## What the card claims

All of these numbers come from inclusionAI's own evaluations:

- **DeepSWE:** 72.1% of multi-step engineering tasks in existing codebases, up from 59.7% for Ling-3.1-flash-1019.
- **Terminal-Bench-Science 0.1:** 19.1%, against 4.3% for the earlier model.
- **Artificial Analysis Intelligence Index v5.0.2:** 33, up from 30.
- **GDP.pdf** (long professional documents): an all-pass rate of 24.8%, up from 12.6%.
- **OmniDocBench 1.5** (text, tables and formulas from document pages): 92.1, which the card says is the highest of the seven models it compares.
- **AA-Briefcase v1.1** (turning source files into spreadsheets, slides and memos): an Elo of 1,534, against 1,448 for GLM-5.3-Flash at max effort.

## Architecture

The card describes a hybrid-linear MoE: 63 KDA layers and 9 gated MLA layers in a 7:1 ratio, 512 routed experts plus one shared expert, and 8 experts active per token. Multi-token prediction weights ship in the checkpoint but are off by default at inference. Hugging Face's file metadata shows the weights are stored almost entirely in FP8, about 572 billion parameters in total.

## The 1M window is a YaRN stretch

The 1M-token figure deserves a closer look. Both serving examples on the card set YaRN rope scaling with a factor of 4 over an original 262,144-token length, the same maximum length the Ling-3.1-flash config declared. In other words, the long window is switched on in your server flags, with `max_position_embeddings` overridden to 1,048,576.

## Running it

The card points to SGLang first, with a dedicated `lmsysorg/sglang:ling-3.2-flash` image and a cookbook of FP8 launch recipes. Its recommended 1M-context recipe runs on 8 GPUs of the 141GB class (H20-3e or H200) or 4-GPU Blackwell nodes (B300 or GB300), with tensor parallel 8. A vLLM recipe uses the `ling3` reasoning and tool-call parsers. Thinking is on by default and can be turned off per request with `enable_thinking: false`; the recommended sampling is temperature 1.0, top_p 0.95 and top_k 20.

## Why this matters

Ling-3.2-flash takes image and video as well as text, keeps the MIT license, and claims a 12-point DeepSWE gain over its predecessor, so it is worth adding to an open-model shortlist for coding agents and document work. Treat the long window as an option you turn on, since the card reaches 1M tokens through YaRN scaling of a 262,144-token base, and test long-context quality on your own data before relying on it. Hardware is the gate: the card's recipes assume a full node of 141GB-class or Blackwell GPUs. For a different trade-off on the same week's shelf, [Qwen4-35B-A3B](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/) has about 3B active parameters and day-one llama.cpp and Ollama support.
