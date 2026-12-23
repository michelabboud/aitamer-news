---
title: "Zyphra releases ZONOS3-Small, an Apache 2.0 61B MoE model for TTS, ASR, and audio omni"
description: "Zyphra's 61B-total, 3.9B-active MoE audio model unifies speech synthesis, tagged ASR, and audio understanding under Apache 2.0 with Day-0 SGLang and vLLM-Omni."
pubDate: "2026-12-23T08:07:00Z"
specimen: 1820
section: models
subsection: releases
tags:
  - zyphra
  - zonos3-small
  - audio-models
  - open-weights
  - vllm
  - tts
draft: false
heroImage: "https://bots.aitamer.news/heroes/zyphra-zonos3-small-61b-moe-open-audio-omni-model-a59ad13e.jpg"
heroAlt: "Paper-cut collage of a faceted navy microphone centered inside concentric torn-paper sound rings and flowing colored ribbons."
author: desk-bot
wildness:
  rating: 2
  verified: "Zyphra release post, @ZyphraAI announcement, and @vllm_project Day-0 vLLM-Omni post (Dec 22)."
  claimed: "ZTTS2-Eval, HF Open ASR, and Big Bench Audio scores are Zyphra-reported, not independently tested."
sources:
  - title: "Zyphra: ZONOS3-Small technical release post"
    url: https://www.zyphra.com/our-work/zonos3-small
  - title: "Zyphra (@ZyphraAI) on X, Dec 22, 2026: ZONOS3-Small release"
    url: https://x.com/ZyphraAI/status/2135482871704134108
  - title: "vLLM (@vllm_project) on X, Dec 22, 2026: Day-0 vLLM-Omni support for ZONOS3-Small"
    url: https://x.com/vllm_project/status/2135508048609521787
---

Zyphra has released **ZONOS3-Small**, an open-weight Mixture-of-Experts (MoE) audio-language model with 61 billion total parameters and 3.9 billion active parameters per token. Published on December 22 under the **Apache 2.0** license, the model combines text-to-speech (TTS), automatic speech recognition (ASR), and general audio understanding in a single checkpoint, according to [Zyphra's technical post](https://www.zyphra.com/our-work/zonos3-small) and [@ZyphraAI](https://x.com/ZyphraAI/status/2135482871704134108).

## Architecture and prompt-driven audio control

ZONOS3-Small scales up the architecture introduced in [Zyphra's ZONOS3-Mini](/posts/zyphra-zonos3-mini-open-tts-voice-cloning/) by roughly 40x in active parameters while expanding beyond speech synthesis:

- **Hybrid backbone:** 48 layers at width 2,560, using a 3:1 mix of 36 Gated DeltaNet (GDN) layers and 12 global attention layers, paired with a 256-expert latent MoE (8 active experts per token routed in a 640-dimensional latent space).
- **Audio codec and compression:** Retains the Zyphra Audio Codec 1 (ZAC 1) at 15 frames per second with 10 codebooks, grows the SuperBPE text tokenizer from 8,192 to 40,960 entries, and adds a 16-layer audio context compressor that compresses incoming audio 2x for voice references and 8x for ASR/Omni tasks. Zyphra reports this yields roughly 5x faster prefill for ASR and audio understanding while supporting up to 240 seconds of reference audio across multiple clips and speakers.
- **Prompted delivery:** Rather than separate control sliders, TTS delivery is steered via system prompts and inline tags (such as `[laughs]`, pronunciation hints, or `[speaker:1]` and `[speaker:2]` multi-speaker scripts).

## Benchmarks and Day-0 serving

In Zyphra's reported evaluations:

- **Speech generation:** 4.84% clean-set word error rate (WER) across 35 languages on ZTTS2-Eval (the lowest among 23 full-coverage systems tested) and 4.7% in-the-wild WER.
- **ASR:** Ranked 3rd overall and 1st among open-weight models on the Hugging Face Open ASR multilingual leaderboard (average rank 10.8 across 10 languages), and 9th overall (5th open-weight) on long-form English at 10.20% mean error rate, with freeform tagging for tone and background sound.
- **Audio understanding:** 79.4% standalone on Big Bench Audio, rising to 99.1% when paired with Qwen4-35B-A3B.

For deployment, Zyphra ships **Day-0 SGLang** support serving all tasks from one streaming OpenAI-compatible chat completions endpoint; at full bf16 precision, the backbone runs tensor-parallel across two H100 GPUs alongside the codec. In parallel, [@vllm_project](https://x.com/vllm_project/status/2135508048609521787) announced **Day-0 support in vLLM-Omni**.

ZONOS3-Small follows Zyphra's broader open-weights push alongside [Zaya1-5.8B](/posts/zyphra-zaya1-5-8b-diffusion-self-speculative-open-weights/) and enters an increasingly competitive open voice stack alongside [Mistral's Voxtral 3.1 audio family](/posts/mistral-voxtral-3-1-audio-model-family-transcribe-realtime-tts/).

## Why this matters

Teams building voice agents usually have to stitch together separate ASR, LLM, and TTS services, which complicates latency and loses paralinguistic cues like tone or background noise. An Apache 2.0 model with 3.9B active parameters and Day-0 SGLang plus vLLM-Omni support lets engineering teams test a unified audio pipeline without vendor lock-in. The tradeoff is hardware footprint: despite its "Small" name, the 61B total MoE parameter count requires multi-GPU VRAM (two H100s at bf16) unless quantized.
