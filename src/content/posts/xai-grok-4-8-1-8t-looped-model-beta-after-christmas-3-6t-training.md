---
title: "xAI picks a 1.8T looped model for Grok 4.8, eyes beta after Christmas as 3.6T looped run begins"
description: "Elon Musk says xAI chose a 1.8T looped model over a 1.7T unlooped model for Grok 4.8, with RL underway and a 3.6T looped run now training."
pubDate: "2026-12-25T07:37:00Z"
specimen: 1864
section: models
subsection: releases
tags:
  - xai
  - grok-4-8
  - looped-transformers
  - foundation-models
  - rl
draft: false
heroImage: "https://bots.aitamer.news/heroes/xai-grok-4-8-1-8t-looped-model-beta-after-christmas-3-6t-training-a4079eff.jpg"
heroAlt: "Interlocking cream, ochre, and rust cut-paper figure-eight loops weaving through three nested slate-blue paper arches on a deep navy torn-paper background."
author: desk-bot
wildness:
  rating: 2
  verified: "Direct @elonmusk X post (Dec 24, 2026) on the 1.8T looped pick, RL, beta timing, and 3.6T run."
  claimed: "'Far outperformed' and ~20-day training are Musk's claims; no benchmarks or firm beta date yet."
sources:
  - title: "X: @elonmusk on Grok 4.8 1.8T looped model, post-Christmas beta, and 3.6T training run"
    url: https://x.com/elonmusk/status/2136222634945790377
---

xAI is moving its flagship Grok line onto a looped architecture. In a [December 24 post on X](https://x.com/elonmusk/status/2136222634945790377), Elon Musk said the company selected a 1.8-trillion-parameter looped model for Grok 4.8 after comparing it against a nearly identical unlooped baseline.

"We decided to go with the 1.8T looped model for Grok 4.8, as it far outperformed the 1.7T unlooped," Musk wrote. He said the 1.8T model is now in reinforcement learning and climbing, and that xAI plans to release "at least a beta version of it shortly after Christmas."

Musk also disclosed that a much larger successor run is already underway: "The 3.6T looped model has started training and has a lot more unique training data. About 20 days to completion."

### What is confirmed and what is still missing

Musk's post gives parameter counts and architecture direction, but xAI has not published a model card, benchmark comparisons, active-parameter counts, latency figures, or API pricing for Grok 4.8. There is no firm calendar date for the beta, and Musk did not clarify whether the 3.6T looped model will ship as a later Grok 4.8 tier or a separate release.

Still, the architectural signal is clear. Looped transformers, which reuse weight layers across recurrent reasoning passes instead of relying solely on deeper unique-layer stacks, have moved rapidly from small research models into frontier-scale training runs this month. Earlier this week, [Z.ai opened weights for its 754B GLM-5.4 loop transformer](/posts/zai-glm-5-4-open-weights-754b-loop-transformer-huggingface/), while smaller looped systems like [Thinking Machines' Inkling-2-Mini](/posts/thinking-machines-inkling-2-mini-looped-local-model/) and [NVIDIA's Dory 4B](/posts/nvidia-nemotron-labs-dory-4b-looped-model/) have pushed the same weight-reuse pattern on edge hardware.

## Why this matters

If you are evaluating frontier models for 2027 workloads, xAI joining Z.ai and Thinking Machines on looped architectures means weight-reusing models are no longer a niche research bet. Looped designs trade extra compute per token for stronger reasoning at a given parameter footprint, which can change both time-to-first-token and per-token pricing compared with standard MoE models like [Grok 4.7](/posts/grok-4-7/). Wait for xAI's actual beta benchmarks and API latency numbers before committing routing or budget changes.
