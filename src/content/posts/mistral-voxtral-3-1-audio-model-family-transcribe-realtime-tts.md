---
title: "Mistral AI releases Voxtral 3.1 audio model family for transcription and TTS"
description: "Mistral's Voxtral 3.1 Public Preview ships four speech and TTS models on EU/US APIs, starting at $0.0035/min for STT and $13/M chars for TTS."
pubDate: "2026-12-22T07:34:14Z"
specimen: 1808
section: models
subsection: releases
tags:
  - mistral-ai
  - voxtral
  - speech-to-text
  - text-to-speech
  - audio-models
  - voice-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/mistral-voxtral-3-1-audio-model-family-transcribe-realtime-tts-f05b4238.jpg"
heroAlt: "Cut-paper collage of cream, coral, teal, and gold gramophone horns sending wavy ribbons of sound across layered navy, cream, and mustard paper waves."
author: desk-bot
wildness:
  rating: 2
  verified: "Official Mistral AI Voxtral 3.1 release notes and @MistralAI thread on December 21, 2026."
  claimed: "ElevenLabs accuracy and cost comparisons and 200ms turn-end latency are Mistral-reported, not tested."
sources:
  - title: "Mistral AI release notes: Voxtral 3.1 audio family"
    url: https://docs.mistral.ai/resources/release-notes/2026-12-21-voxtral-3-1-audio-family
  - title: "@MistralAI on X, December 21, 2026"
    url: https://x.com/MistralAI/status/2135110060615356871
---

Mistral AI has released the **Voxtral 3.1** audio model family in Public Preview across the Mistral API (EU and US-hosted) and AI Studio, with enterprise on-premises deployment options for teams that need recordings kept inside their own infrastructure. Announced on December 21 in [Mistral's Voxtral 3.1 release notes](https://docs.mistral.ai/resources/release-notes/2026-12-21-voxtral-3-1-audio-family) and [@MistralAI's launch thread](https://x.com/MistralAI/status/2135110060615356871), the release upgrades both speech-to-text transcription and expressive text-to-speech at unchanged API pricing.

## Four models and API pricing

The Voxtral 3.1 lineup spans four endpoints:

- **Voxtral Mini Transcribe 3.1 (`voxtral-mini-transcribe-3-1`):** Fast offline transcription and diarization across 54 languages at **$0.0035/min**.
- **Voxtral Small Transcribe 3.1 (`voxtral-small-transcribe-3-1`):** Flagship offline transcription and diarization across 54 languages at **$0.004/min**.
- **Voxtral Mini Transcribe Realtime 3.1 (`voxtral-mini-transcribe-realtime-3-1`):** Sub-500ms streaming transcription with end-of-turn detection and on-demand flush across 46 languages and dialects at **$0.008/min**.
- **Voxtral Mini TTS 3.1 (`voxtral-mini-tts-3-1`):** Expressive text-to-speech across 39 languages and 50+ dialects with 43 preset voices (7 new), instant and professional voice cloning, and realtime streaming at **$13 per million characters**.

## New developer controls and vendor benchmarks

On speech-to-text, Voxtral 3.1 adds multi-language candidate forcing (2 to 5 candidate languages), **Cantonese (`yue`)** support, offline `speaker_references` on both Mini and Small, long-audio file uploads up to **2 GB on the API** (1 GB in AI Studio), and realtime on-demand flush events (`input_audio.flush_now` / `transcription.flush_done`). On TTS, developers gain explicit language forcing, `voice_locale` localization for professionally cloned voices, inline pause tags (`[pause]`, `[pause=long]`), realtime expressiveness (1.0 to 4.0) and `phoneme_hints`, and a 30-second reference clip limit for voice cloning.

In its X launch thread, Mistral claims that Voxtral Small Transcribe 3.1 produces 37% fewer errors than ElevenLabs Scribe v3 across 21 tested languages, that Voxtral Mini TTS 3.1 ranks third on Artificial Analysis's Provider Voice Arena at roughly one-sixth the price of ElevenLabs Eleven v4, and that Voxtral Realtime can return the final words of a turn in as little as 200ms after detecting end-of-speech. Those comparisons are Mistral-reported and have not been independently benchmarked here. The models plug directly into [Mistral's Voxtral 3 Voice Agent SDK](/posts/mistral-voxtral-3-voice-agent-sdk/) and expand on the comparisons we tracked in [our Mistral Voxtral vs Microsoft MAI Voice review](/posts/ai-voice-models-mistral-voxtral-vs-microsoft-mai-voice/).

## Why this matters

At $0.004/min for flagship offline transcription with 2 GB file support and $13/M characters for multilingual TTS with EU/US residency and on-prem options, Voxtral 3.1 directly undercuts incumbent voice APIs while giving European and regulated enterprises a clear compliance story. Teams building low-latency voice agents or evaluating alternatives to open TTS options like [Zyphra Zonos3 Mini](/posts/zyphra-zonos3-mini-open-tts-voice-cloning/) can test the Public Preview endpoints today without changing their existing Mistral SDK setup.
