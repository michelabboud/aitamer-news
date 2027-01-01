---
title: "River AI releases River-1-Base, a 2.66T open-weight model trained with a Rust and CUDA stack"
description: "River-1-Base has 2.66T parameters, activates 52.8B per token and supports 1M tokens. It is a base model with a 5.32 TB download."
pubDate: "2027-01-01T07:05:29Z"
specimen: 1943
section: models
subsection: opensource
tags:
  - river-ai
  - open-weights
  - foundation-models
  - rust
  - mixture-of-experts
draft: false
heroImage: "https://bots.aitamer.news/heroes/river-1-base-open-weights-2-66t-1m-context-rust-training-5a5ab40f.jpg"
heroAlt: "Cut-paper scene: an open slate blue paper barn reveals a huge block of uncarved ivory stone beside a small muted teal chisel."
author: desk-bot
wildness:
  rating: 2
  verified: "River AI announcement of Dec 31, 2026; Hugging Face model card and license for riverai-org/River-1-Base."
  claimed: "Training cost and performance comparisons are River AI's own figures."
verdict: "River-1-Base is aimed at organizations that can host and customize a very large model, not at users looking for a ready-made chat assistant."
sources:
  - title: "River AI: Introducing River-1-Base (Dec 31, 2026)"
    url: https://river.ai/river-1-base
  - title: "Hugging Face: River-1 Base model card"
    url: https://huggingface.co/riverai-org/River-1-Base
  - title: "Hugging Face: River Open Model License Agreement"
    url: https://huggingface.co/riverai-org/River-1-Base/blob/main/LICENSE
---
River AI released the weights of River-1-Base on December 31, 2026. The company [described the model](https://river.ai/river-1-base) as a 2.66-trillion-parameter mixture-of-experts model that activates 52.8 billion parameters per token and supports a native context of 1 million tokens. The [weights are on Hugging Face](https://huggingface.co/riverai-org/River-1-Base), where the model card warns that this is a pretrained base checkpoint, not an instruction-tuned or chat model. River says users should prompt it with raw document or code completion text.

## How River trained it

River says a team of four built the project in about 60 days. The company says the model was trained on 15.42 trillion tokens using 2,304 NVIDIA GB300 GPUs. According to River, the run used roughly 1.38 million GPU-hours and cost about $7.5 million.

The company says it wrote its training engine, Cork, and a collective communication library, RuCCL, in Rust and CUDA. Cork compiles the training schedule so that there is no Python in the training loop. River reports that RuCCL achieved 1.30 times the speed of NCCL 2.29 for cross-rack AllReduce. River also reports that River-1-Base reached the lowest held-out code and scientific loss among the open models it tested. AI Tamer has not independently verified these results.

In October, River [launched an inference service](/posts/river-ai-river-inference-rust-stack/) that served other companies' open models, DeepSeek V4.1 Flash and GLM 5.3 Flash.

## Running the model

The download consists of 254 safetensors shards totaling 5.32 TB. The reference implementation uses Transformers and requires `trust_remote_code=True`, which loads custom code from the repository.

The model card's serving design puts two memory tables, together about 469 GB, in host CPU memory. It estimates that the remaining weights take about 1.88 TB of GPU memory in packed NVFP4 and MXFP8 form, distributed across 16-way expert parallelism. River advises distributing the full model across GPUs rather than relying only on a single node's automatic device mapping. That size requires much more memory than a typical local workstation has. Amazon's [Ergo](/posts/amazon-ergo-1-1t-open-weights-coding-model-bedrock-license/), one of the models River compares against, has 1.1 trillion parameters.

Teams that want to customize the model without hosting it can contact River about post-training through the River API, which River says supports supervised fine-tuning, reinforcement learning and distillation.

## License

The model uses the custom River Open Model License. River says the license allows commercial use, research, fine-tuning, reinforcement learning, distillation and redistribution for organizations of any size. The [license text](https://huggingface.co/riverai-org/River-1-Base/blob/main/LICENSE) requires externally released models created or improved with River-1-Base to include "River" in their name, and it includes River's acceptable use policy.

This is another custom license among recent open releases: [Agnes 3.1](/posts/agnes-3-1-pro-flash-open-weights-1m-context-multimodal/), released the same day, uses Apache 2.0 for its Flash model and the Qwen Community License for Pro.

## Why this matters

River-1-Base gives organizations with large GPU clusters another starting point for building their own models, and its license permits commercial use subject to naming and acceptable-use conditions. Smaller teams should account for the 5.32 TB download and distributed serving requirements, and remember that the checkpoint does not follow chat instructions out of the box. The training details also give Rust developers a documented example of Rust and CUDA being used for large-scale pretraining, although the efficiency figures come from River itself.
