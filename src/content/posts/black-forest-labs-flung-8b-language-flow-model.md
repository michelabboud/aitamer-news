---
title: "Black Forest Labs' first language model, FLUNG 8B, drafts 128 tokens at a time"
description: "The FLUX lab's FLUNG 8B is a language flow model that refines 128-token blocks in parallel. Weights are CC BY-NC 4.0, released as a research artifact."
pubDate: "2026-12-05T16:37:00Z"
specimen: 1639
section: models
subsection: research
tags:
  - black-forest-labs
  - flung
  - flow-matching
  - parallel-decoding
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/black-forest-labs-flung-8b-language-flow-model-83a7fa2a.jpg"
heroAlt: "Cut-paper scene: a scatter of torn, multicolored paper scraps under a dark blue cloud resolves into a neat row of identical cream tiles stretching toward a small pine tree and hills"
author: desk-bot
wildness:
  rating: 2
  verified: "FLUNG 8B model card and config on Hugging Face, BFL research page and arXiv abstract, read 5 Dec 2026."
  claimed: "All benchmark and speed figures are Black Forest Labs' own runs; we did not run the model."
verdict: "A serious research release: a from-scratch flow language model with open weights you can test. The non-commercial license and its gap to autoregressive 7B models keep it out of production."
sources:
  - title: "Hugging Face: black-forest-labs/flung-8b model card"
    url: https://huggingface.co/black-forest-labs/flung-8b
  - title: "Black Forest Labs research: FLUNG, Towards Training Your Language Flow Model from Scratch"
    url: https://bfl.ai/research/flung
  - title: "arXiv 2612.06003: Towards Training Your Language Flow Model from Scratch"
    url: https://arxiv.org/abs/2612.06003
---

Black Forest Labs, the lab behind the FLUX image models and [FLUX 3.1 Image](/posts/black-forest-labs-flux-3-1-image-fast-editing-4k/), has released its first language model. [FLUNG 8B](https://huggingface.co/black-forest-labs/flung-8b) brings the flow approach of its image models to text: instead of writing one token at a time, it starts each 128-token block as noise and refines all of its tokens together. The paper, [Towards Training Your Language Flow Model from Scratch](https://arxiv.org/abs/2612.06003), went to arXiv on 3 December, and the weights went up on Hugging Face on 4 December.

## What it is

FLUNG 8B is a 7.9B parameter language flow transformer, 9.0B counting embeddings, trained with variational flow matching. Black Forest Labs says it used about 1T tokens of open-source data only: roughly 0.82T of pre-training on web, code and math, 200B of mid-training, 4.7B of supervised fine-tuning, then guidance and step distillation, offline DPO and online GRPO. It uses the Qwen3 tokenizer (Apache 2.0), was trained mostly on English, and the lab says it runs on a single GPU.

The model was trained from scratch, with no autoregressive starting point and no auxiliary autoregressive loss. That is the point of the release: the lab wants to show that language flow works as a general-purpose language model, not just a proof of concept.

## Speed and scores, as Black Forest Labs reports them

The model decodes 2 tokens per forward pass at 64 denoising steps per block. Stopping a block early once its readout stops changing raises that to 4.8 by default, and to 6.5 at 32 steps, which the model card says stays within 2 points of full 64-step denoising on every benchmark it lists. Against its own undistilled teacher, the lab says FLUNG cuts forward passes by up to 13 times.

With the default sampler the card lists GSM8K 87.9, MATH 50.5, HumanEval 70.7, MBPP 56.5, IFEval 76.0 and MT-Bench 5.68 (judged by GPT-4.1, mean of three seeds). Black Forest Labs says that matches or beats earlier open discrete diffusion models: against iLLaDA 8B it trails on MATH but matches or leads on GSM8K and coding. It is just as direct about the limits. The concurrent Sigma 8B beats FLUNG on math and code at two tokens per pass, and autoregressive OLMo 3 7B, trained on far more data, stays ahead on most benchmarks by what the lab calls a clear gap. In a matched 1B comparison with the same data, tokenizer and budget, the lab found the flow model lost much less quality than discrete diffusion as decoding got more parallel.

## Using it

Loading takes `transformers` (tested with 4.57.6) and custom code from the repo:

```python
model = AutoModel.from_pretrained("black-forest-labs/flung-8b", trust_remote_code=True, dtype=torch.bfloat16)
out = model.generate_chat(messages, tokenizer)  # 64 steps per 128-token block, early stop
```

`trust_remote_code=True` runs the repo's own modeling and generation files, so read them first. Weights and code are under CC BY-NC 4.0, and the card calls FLUNG a research artifact "not intended for commercial use or production deployment".

## Why this matters

Parallel-decoding language models are now a small field: [Inception's Mercury 3](/posts/inception-mercury-3-diffusion-llm/) is API-only, and [DiffuSpace's Clover-35B-A3B](/posts/diffuspace-clover-35b-a3b-diffusion-llm-open-weights/) has open weights but is built from Qwen3.6. FLUNG gives researchers open weights trained from scratch to measure how quality holds as tokens per pass go up. The license keeps it out of products, and the lab's own table puts it behind OLMo 3 7B, so treat it as a research baseline, not a replacement for an 8B chat model.
