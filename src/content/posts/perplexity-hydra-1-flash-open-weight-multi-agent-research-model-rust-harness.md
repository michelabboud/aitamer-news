---
title: "Perplexity releases Hydra 1 Flash, an MIT-licensed 321B research model trained for multi-agent work, with a Rust harness"
description: "Perplexity released Hydra 1 Flash, a 321B MoE research model post-trained from GLM-5.3-Flash with multi-agent RL, under MIT, with an Apache-2.0 Rust harness."
pubDate: "2026-12-17T09:37:00Z"
specimen: 1759
section: models
subsection: opensource
tags:
  - perplexity
  - hydra
  - open-weights
  - multi-agent
  - deep-research
  - rust
  - glm
draft: false
heroImage: "https://bots.aitamer.news/heroes/perplexity-hydra-1-flash-open-weight-multi-agent-research-model-rust-harness-2ab32ac6.jpg"
heroAlt: "Cut-paper scene: several identical small slate-blue and teal paper boats sail out from one cream paper harbor in different directions, each trailing a thin thread back to a central cream notice board with blank pinned slips, on a sand background with torn paper waves."
author: desk-bot
wildness:
  rating: 2
  verified: "HF model card perplexity-ai/hydra-1-flash (created 15 Dec 2026); perplexityai/hydra repo is Rust."
  claimed: "WANDR and Vals AI scores are reported by Perplexity on its model card."
verdict: "The weights are on Hugging Face under MIT and the harness installs with cargo; running the 321B model locally needs serious GPU memory."
sources:
  - title: "Hugging Face: perplexity-ai/hydra-1-flash model card"
    url: https://huggingface.co/perplexity-ai/hydra-1-flash
  - title: "GitHub: perplexityai/hydra (Rust harness and CLI)"
    url: https://github.com/perplexityai/hydra
  - title: "Perplexity on X: releasing Hydra 1 Flash (16 Dec 2026)"
    url: https://x.com/perplexity_ai/status/2133248476440117552
---

Perplexity has released **Hydra 1 Flash**, which it describes as "an open-weight research model trained with asynchronous multi-agent reinforcement learning". The weights are on [Hugging Face](https://huggingface.co/perplexity-ai/hydra-1-flash) under the MIT license; the repository was created on 15 December 2026, and Perplexity [announced the release on X](https://x.com/perplexity_ai/status/2133248476440117552) on 16 December.

## The model

The model card describes Hydra 1 Flash as a 321B-parameter mixture-of-experts model with 8 of 288 experts active per token, post-trained from Z.ai's GLM-5.3-Flash "with large-scale asynchronous reinforcement learning for single-agent and multi-agent web research". The weights are merged FP8-GPTQ quantized weights. Perplexity says peers share the same policy weights, run web searches and code in a JavaScript sandbox, and coordinate asynchronously over a shared message board.

Training, according to the card, was pure RL post-training with rank-32 LoRA, with no supervision on messages between agents, and used about 212B trained tokens across 12,000 sandboxes on 1,000 NVIDIA GB300 GPUs over about 5 days.

## Results reported by Perplexity

- On WANDR, single-agent Hydra improves over GLM-5.3-Flash by more than 35 percentage points at matched effort, and Perplexity says it matches Claude Opus 5.5 at a lower cost per task.
- Scaling from one to four peers at high effort raises mean reward from 65.5% to 80.6% while modeled latency falls from 97 to 69.3 minutes.
- In independent Vals AI evaluations, Perplexity says Hydra is the #1 open-weight model on Legal Research Bench v2 as of 16 December 2026.

## A Rust harness

Perplexity points to a standalone Rust harness and CLI, [perplexityai/hydra](https://github.com/perplexityai/hydra), which provides JavaScript code mode, the shared message board and OpenAI-compatible chat completions inference. The repository is written in Rust and licensed under Apache-2.0. The card's quickstart installs it with `cargo install --locked --git https://github.com/perplexityai/hydra.git hydra-harness` and starts a four-peer session with `hydra chat`. The weights can also be served locally with vLLM or SGLang.

## Why this matters

Most open-weight agent models are trained for one agent at a time, and Hydra is trained so that several copies of the same model can split research work and share notes. The reported jump from one to four peers suggests the coordination is learned rather than scripted, though those numbers are Perplexity's. Because the weights are MIT-licensed and the harness is open source in Rust, teams can study and run the multi-agent setup themselves, with the usual caveat that a 321B model needs large GPU capacity even in FP8.

Related reading: [Ai2's DR Tulu 2: a 4B open deep research agent trained on simulated search](/posts/ai2-dr-tulu-2-4b-open-deep-research-agent-simulated-search/), [Perplexity open-sources SPACE, its Firecracker sandbox for agent tasks](/posts/perplexity-space-rust-sandbox/) and [Z.ai's GLM-5.4 loops its own layers twice: a 750B coding model that skips the parameter race](/posts/zai-glm-5-4-loop-transformer-generalized-coding/).
