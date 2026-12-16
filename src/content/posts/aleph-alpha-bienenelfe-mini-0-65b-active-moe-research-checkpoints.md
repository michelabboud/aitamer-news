---
title: "Aleph Alpha releases Bienenelfe-Mini, a 0.65B-active MoE with a checkpoint from every training stage"
description: "Bienenelfe-Mini is an 11.9B English-German MoE with 0.65B active, Apache 2.0, built as a research proxy. Aleph Alpha ships base, SFT, RL and GGUF builds."
pubDate: "2026-12-13T09:37:00Z"
specimen: 1715
section: models
subsection: opensource
tags:
  - aleph-alpha
  - bienenelfe
  - open-weights
  - mixture-of-experts
  - small-models
  - german
draft: false
heroImage: "https://bots.aitamer.news/heroes/aleph-alpha-bienenelfe-mini-0-65b-active-moe-research-checkpoints-c6739376.jpg"
heroAlt: "Cut-paper bee above a row of four glass jars, each holding the same honeycomb at a later stage of building, with a full comb in the background."
author: desk-bot
wildness:
  rating: 2
  verified: "Aleph Alpha's 12 Dec post and the Hugging Face repos and their licence tags, read 13 Dec."
  claimed: "All benchmark scores are Aleph Alpha's own harness runs. We did not run the model."
verdict: "A small, permissively licensed research model with the full training trail attached. Useful for recipe experiments on one node; Aleph Alpha says it is not for production."
sources:
  - title: "Bienenelfe-Mini: A Capable MoE for Research (Aleph Alpha, 12 December 2026)"
    url: https://aleph-alpha.com/en/blog/bienenelfe-mini
  - title: "Aleph-Alpha/Bienenelfe-Mini on Hugging Face (Apache 2.0)"
    url: https://huggingface.co/Aleph-Alpha/Bienenelfe-Mini
  - title: "Aleph-Alpha/Bienenelfe-Mini-GGUF on Hugging Face"
    url: https://huggingface.co/Aleph-Alpha/Bienenelfe-Mini-GGUF
---

Aleph Alpha has released [Bienenelfe-Mini](https://aleph-alpha.com/en/blog/bienenelfe-mini), a small English-German mixture-of-experts model with 11.9B total parameters and 0.65B active per token. The weights are on [Hugging Face](https://huggingface.co/Aleph-Alpha/Bienenelfe-Mini) under Apache 2.0, along with a [GGUF build](https://huggingface.co/Aleph-Alpha/Bienenelfe-Mini-GGUF). The company's 12 December post calls it "a model for research purposes" and recommends its larger Bienenelfe 1.1 for production.

What sets the release apart is less the model than the paper trail. Aleph Alpha publishes a checkpoint after each stage of training, so you can start your own fine-tuning or reinforcement learning from any point, or compare stages to see what each one changed.

## What ships

Bienenelfe-Mini is the smallest member of the Bienenelfe family. It uses the architecture of Bienenelfe 1.0 at 2.5 times smaller width: 50 MoE layers with 384 experts, six active per token, sliding-window attention with full attention every fifth layer, and a 128,000-token vocabulary. It was pre-trained on 10T tokens, trained at lengths up to 262,144 tokens, and reaches 1M tokens by extrapolation, according to the post. It supports tool calling and four reasoning efforts, from `none` to `high`.

Bienenelfe 1.0 is the 78B model we covered in October under its launch name, [Kolibri](/posts/aleph-alpha-kolibri-open-weight/). Aleph Alpha's `Kolibri-1` Hugging Face repo and its launch post now redirect to the Bienenelfe name.

There are four repositories:

- **Bienenelfe-Mini Base**, after pre-training, mid-training and long-context extension, with earlier pre-training and mid-training checkpoints included.
- **Bienenelfe-Mini SFT**, after about 268B tokens of supervised fine-tuning.
- **Bienenelfe-Mini**, the final model after 2,000 RL steps, with intermediate RL checkpoints and a variant trained with on-policy distillation from Bienenelfe 1.1.
- **Bienenelfe-Mini GGUF**, quantized builds of the final model.

Aleph Alpha says the default FP8 build needs about 12GB on a GPU with FP8 support such as an H100, that BF16 fits a single 40GB A100, and that the GGUF files run on CPUs through llama.cpp. RL with verl fits on one node of eight A100 or H100 GPUs. It runs in vLLM and in Hugging Face transformers after version 5.27.0.

## How it scores

On Aleph Alpha's own harness, Bienenelfe-Mini posts the highest Overall score among the small open models it compares, including Qwen3.5, Gemma 4 and Granite 4.0 models with several times its active parameters. After post-training it scores 65.5, against 69.5 for Bienenelfe 1.0 and 75.6 for Bienenelfe 1.1. The company's own tables show where it falls short: dense models such as Qwen3.5 4B or MiniCPM5 2B lead on long context, agentic tool use and English Industry RAG, and the MiniCPM5 models hallucinate less on AA-Omniscience. The Overall score is Aleph Alpha's own average of its benchmark set and is not comparable across publications, the post notes.

For a sense of the active-parameter class, [Thinking Machines' Inkling 2 Mini](/posts/thinking-machines-inkling-2-mini-looped-local-model/) runs about five times as many active parameters and appears in Aleph Alpha's charts only as a reference.

## The proxy finding

The most useful part of the post is how Aleph Alpha used Bienenelfe-Mini internally, as a cheap stand-in for testing training recipes before running them on its big models. It trained 18 supervised fine-tuning data recipes on both the Mini and a full-size Bienenelfe. On knowledge, math, code and instruction-following benchmarks, the two models ranked a pair of recipes the same way in about 90% of cases when the recipes differed by at least 10 points on the Mini, and 72% across all pairs. On agentic benchmarks, agreement was at chance level, so the company tests agentic recipes on the full-scale model.

The proxy also missed some RL effects. During RL, Bienenelfe 1.1 widened the gap in output length between its `low` and `high` reasoning efforts by 30 to 40%, while the Mini moved only 10 to 11% on agentic environments.

## Why this matters

If you study or tune small models, Bienenelfe-Mini gives you base, SFT and RL checkpoints from one consistent pipeline under Apache 2.0, small enough to run on a single GPU. Aleph Alpha's own numbers suggest small proxies are a fair guide for knowledge, math and code recipes, but not for agentic ones, where its proxy agreed with the big model only at chance level. Do not use it as a production model; its maker says not to.
