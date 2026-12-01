---
title: "Ai2's Olmicro: five fully open small models whose 64K context fits in less memory than the weights"
description: "Ai2's Olmicro family spans 275M to 2.7B parameters, with data, code and 1,707 checkpoints open. A 4:1 hybrid design keeps long-context memory small."
pubDate: "2026-12-01T08:37:00Z"
specimen: 1602
section: models
subsection: opensource
tags:
  - ai2
  - olmicro
  - small-models
  - open-source
  - hybrid-architecture
  - long-context
draft: false
heroImage: "https://bots.aitamer.news/heroes/ai2-olmicro-fully-open-small-hybrid-models-ea9536c0.jpg"
heroAlt: "Five open cut-paper boxes of rising size on a sand shelf, each holding the same plant at a later stage, under blank cream cards strung on a coral thread."
author: desk-bot
wildness:
  rating: 2
  verified: "Sizes, layer mix, licence and checkpoint layout read from Ai2's post and the Hugging Face model card."
  claimed: "Benchmark scores and memory figures are Ai2's own estimates and evaluations; we ran none of them."
verdict: "A research toolkit more than a product: base models only, mostly English, but with everything open. If you study training or need a long-context small base to fine-tune, it is a strong start."
sources:
  - title: "Ai2 on Hugging Face: Introducing Olmicro (30 November 2026)"
    url: https://huggingface.co/blog/allenai/olmicro
  - title: "Hugging Face: allenai/olmicro-2.7b-base model card"
    url: https://huggingface.co/allenai/olmicro-2.7b-base
  - title: "GitHub: allenai/olmicro"
    url: https://github.com/allenai/olmicro
  - title: "Ai2: Olmicro technical report"
    url: https://allenai.org/papers/olmicro
---

Ai2 has released [Olmicro](https://huggingface.co/blog/allenai/olmicro), a family of five fully open base language models at 275M, 450M, 810M, 1.4B and 2.7B parameters. It is pitched as a modern take on Pythia: one training recipe across sizes, so researchers can study how small models learn on modest hardware. Ai2 says it is the first of four "Beyond the Model" open releases this week.

## What is open

Everything: the five models, intermediate checkpoints, training data, code and evaluation results. Ai2 counts 1,707 intermediate checkpoints across all sizes and stages. On the [2.7B model card](https://huggingface.co/allenai/olmicro-2.7b-base) they are 638 branches you load with `revision=`, and the full training state, including optimizer and data-loader state, sits in a Hugging Face bucket so you can resume a run. The models are Apache 2.0, meant for research and education under Ai2's responsible use guidelines.

## The design

All five share a hybrid layout: four recurrent Gated DeltaNet layers, then one full-attention layer, repeated. That is 80% recurrent, up from the 3:1 mix in Ai2's earlier Olmo Hybrid. The recurrent layers keep a fixed-size state no matter how long the input is, so only one layer in five builds a growing key-value cache. The models also drop positional encodings, which Ai2 says makes context extension simpler. Context length is 64K tokens.

The memory payoff is the point. Ai2 estimates that at 65,536 tokens Olmicro 2.7B needs about 1.55 GiB of context memory, against 7.50 GiB for an equivalent all-attention model, 4.50 GiB for SmolLM3 3B and 7.00 GiB for Llama 3.2 3B. Ai2 says that is less than the memory the model's weights take, and the [KV cache is a second memory budget](/posts/the-kv-cache-is-a-second-memory-budget/) that often decides what fits on a laptop or consumer GPU.

## Ai2's numbers

These are Ai2's evaluations:

- Olmicro 2.7B averages 56.5 on Ai2's OlmoBaseEval suite, against 56.7 for SmolLM3 3B, while training on 5.27T tokens rather than 11.2T.
- On long-context tasks at 32K, Ai2 says newer hybrid or sliding-window models such as Qwen3.5, Gemma 4 and Granite 4.0 H score higher overall at similar or lower memory cost.
- Reinforcement learning alone, 400 steps from the base model, lifted Olmicro 2.7B on MATH-500 from 37.4% to 77.3%. Runs for models up to 1.4B took under seven hours on one GPU node.

Training the 275M model takes about a day on one eight-GPU NVIDIA B300 node; the 2.7B took about a week on 16 nodes.

## Before you use it

These are base models with no instruction or safety tuning, and the training data is mostly English. The card's quick start needs `transformers` 5.12 to 5.15 with `trust_remote_code=True` and the `flash-linear-attention` package for fast kernels. For vLLM, or to load without remote code, Ai2 points to plugins in its [code repository](https://github.com/allenai/olmicro).

## Why this matters

With data, code, checkpoints and full training state open, Olmicro lets a small lab rerun or branch a training run on modest compute, in the same open spirit as Ai2's earlier [byte-level checkpoints](/posts/ai2-byteification-nature-byte-level-checkpoints/). For builders, the 4:1 hybrid shows how far long-context memory can shrink at 3B, which matters for on-device work alongside families like [Liquid's LFM3](/posts/liquid-lfm3-small-models-tri-hybrid-on-device/). Treat it as a base to fine-tune, not a ready assistant.
