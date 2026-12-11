---
title: "Zyphra's ZAYA1.5-8B-Diffusion drafts and checks its own tokens in one pass, under Apache 2.0"
description: "Zyphra's open ZAYA1.5-8B-Diffusion, 1.3B active, drafts tokens by diffusion and verifies them in the same pass. Zyphra reports up to 2.1x faster decoding."
pubDate: "2026-12-11T17:07:00Z"
specimen: 1700
section: models
subsection: opensource
tags:
  - zyphra
  - open-weights
  - diffusion-llm
  - speculative-decoding
  - moe
  - vllm
draft: false
heroImage: "https://bots.aitamer.news/heroes/zyphra-zaya1-5-8b-diffusion-self-speculative-open-weights-aacdfcd8.jpg"
heroAlt: "Cut-paper scene: a navy hand fans out a spread of blank ivory cards with one coral card in front, small tan squares drifting off and a mustard arrow pointing ahead"
author: desk-bot
wildness:
  rating: 3
  verified: "Zyphra's launch post, the Hugging Face card and repo licence tag, read 11 Dec 2026."
  claimed: "All speed and benchmark numbers are Zyphra's own. No technical report yet; we ran nothing."
verdict: "A small Apache 2.0 agent model with a real decoding idea behind it. The speedup needs Zyphra's vLLM image and fades under heavy load, so measure it on your own traffic."
sources:
  - title: "Zyphra: ZAYA1.5-8B-Diffusion (10 December 2026)"
    url: https://www.zyphra.com/our-work/zaya1.5-8b-diffusion
  - title: "Hugging Face: Zyphra/ZAYA1.5-8B-Diffusion model card"
    url: https://huggingface.co/Zyphra/ZAYA1.5-8B-Diffusion
---

Zyphra has released [ZAYA1.5-8B-Diffusion](https://www.zyphra.com/our-work/zaya1.5-8b-diffusion), an open-weight mixture-of-experts model for coding and agent work, under Apache 2.0. It has 8.8 billion total parameters and 1.3 billion active per token, and its trick is in decoding: the same weights write a rough draft of the next few tokens and check it, in one forward pass.

## How it decodes

Most speculative decoding setups, Zyphra notes, draft with a separate small model and check with the big one. ZAYA1.5 does both jobs itself. In each pass it checks seven drafted tokens the normal, one-token-at-a-time way, keeps them up to the first miss, and in the same pass uses masked diffusion to draft the next seven. A small "Markov head" corrects those drafts before they are used.

Because only verified tokens are kept, Zyphra says the output follows the same distribution as plain autoregressive decoding, at any temperature. On its own prompt set, 2.2 of the seven drafts are accepted per pass on average, so each pass commits 3.2 tokens. The card says it commits about 2.6 tokens per pass on new text and about 5 on repeated text, such as identifiers and tool output that agent sessions repeat.

It joins other diffusion language models we have covered, such as [Inception's Mercury 3](/posts/inception-mercury-3-diffusion-llm/), an API-only model, and [DiffuSpace's Clover-35B-A3B](/posts/diffuspace-clover-35b-a3b-diffusion-llm-open-weights/), which fills masked 32-token blocks. ZAYA1.5 is much smaller than Clover, at 1.3 billion active parameters against about 3 billion.

## What Zyphra reports

- **Speed:** up to 2.1 times faster than the same weights decoding normally at one request, falling to 1.4 times at 128 concurrent requests. On one NVIDIA B200, about 1,200 tokens a second for a single request and over 25,000 across 128, measured in FP8.
- **Agent work:** 61.1% on SWE-bench Verified, and a 49.5% average over 16 coding, agent and reasoning evals, which Zyphra says is level with Nemotron 3.5 Lightning.
- **Weak spot:** long-context reasoning. On AA-LCR it scores 57.7%, behind Qwen3.5-4B (64.0%) and Ling-3.0-Tiny (60.5%).

All of these are Zyphra's runs, with thinking forced on. A technical report "will follow."

## How to run it

The model is text only, with a 131,072-token context. The fast path needs vLLM's `zaya` images (`vllm/vllm-openai:zaya` for NVIDIA, a ROCm image for AMD) and `--speculative-config '{"method": "single_forward"}'`. Zyphra lists day-0 support on NVIDIA Blackwell, H200 and DGX Spark and on AMD Instinct MI355X. Hugging Face Transformers loads the checkpoint but decodes normally, skipping the draft heads, so you get no speedup there.

The weights are BF16 and the draft heads add 0.67 billion parameters, for 9.5 billion in the checkpoint. Zyphra says it trained on open-source data, filtered in house, plus synthetic data it generated.

## Why this matters

If you run small models as subagents, ZAYA1.5 offers a speculative speedup without serving a second draft model, and under Apache 2.0 rather than a capped licence like [EAGLE-4's](/posts/eagle-4-speculative-decoding-source-available/). Zyphra's own numbers show the gain is largest at low concurrency and shrinks as batches grow, so it fits single-user and agent-loop serving better than a busy shared endpoint. Until the technical report and outside tests arrive, treat the speed and benchmark figures as Zyphra's claims and measure on your own workload.
