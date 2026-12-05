---
title: "Fish Audio ships S3 Pro speech and Transcribe Stream 2, and the model header now decides your bill"
description: "S3 Pro is Fish Audio's new default TTS and Transcribe Stream 2 adds faster turn detection for voice agents. Skip the STT model header and you get old models."
pubDate: "2026-12-05T17:37:00Z"
specimen: 1641
section: models
subsection: speech
tags:
  - fish-audio
  - text-to-speech
  - speech-to-text
  - voice-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/fish-audio-s3-pro-transcribe-stream-2-voice-agents-49d87404.jpg"
heroAlt: "Cut-paper scene: a blue speech balloon trails wavy paper ribbons past a small hourglass into a layered stack that rises into an empty coral speech balloon"
author: desk-bot
wildness:
  rating: 2
  verified: "Fish Audio changelog, S3 Pro and Transcribe 2 model cards, pricing docs and launch blog, read 5 Dec 2026."
  claimed: "Latency and accuracy figures are Fish Audio's own tests or cited rankings; we did not call the API."
verdict: "A real upgrade path for Fish Audio users at the same TTS price and lower STT prices. Set the model header explicitly, or old models keep serving and billing your requests."
sources:
  - title: "Fish Audio docs: Changelog (2 December 2026 entries)"
    url: https://docs.fish.audio/developer-guide/getting-started/changelog
  - title: "Fish Audio docs: S3 Pro model card"
    url: https://docs.fish.audio/developer-guide/models-pricing/models/s3-pro
  - title: "Fish Audio docs: Transcribe 2 model card"
    url: https://docs.fish.audio/developer-guide/models-pricing/models/transcribe-2
  - title: "Fish Audio docs: Pricing and rate limits"
    url: https://docs.fish.audio/developer-guide/models-pricing/pricing-and-rate-limits
  - title: "Fish Audio blog: Transcribe Stream 2, the speech-to-text model built for voice agents"
    url: https://fish.audio/blog/fish-audio-transcribe-2/
---

Fish Audio, which released [Drama 3](/posts/fish-audio-drama-3-open-weight-tts/) weights under a revenue-capped license in October, shipped a new hosted lineup on 2 December, according to its [changelog](https://docs.fish.audio/developer-guide/getting-started/changelog). S3 Pro replaces S2.1-Pro as its recommended text-to-speech model, and Transcribe 2 brings two new speech-to-text models, one for recordings and one for live voice agents.

## S3 Pro

[S3 Pro](https://docs.fish.audio/developer-guide/models-pricing/models/s3-pro) (`s3-pro`) costs $15.00 per million UTF-8 bytes, the same list price as `s2.1-pro`. It covers 68 languages, keeps the S2 models' free-form `[bracket]` directions and multi-speaker dialogue, and adds Drama 3's paired tags such as `<whisper>` to change how specific words are read. Fish Audio puts its median server-side time to first audio at about 40 ms with `latency: "low"` and about 60 ms by default, measured at the inference service and excluding network time. The model card says it is tied for first on the Artificial Analysis Speech Arena and first on its Pronunciation Robustness test, and adds that leaderboard positions change.

A free tier, `s3-pro-free`, is the same model at $0 under fair-use limits, without low-latency mode and without the enterprise guarantees. It replaces `s2.1-pro-free`, and requests that still name the old free model are routed to it. Requests for the deprecated S1 will be served and billed as `s3-pro` after S1 retires on 31 December. We found no S3 Pro weights on Fish Audio's Hugging Face page as of 5 December; the docs describe it as a hosted API model.

## Transcribe 2

The [Transcribe 2](https://docs.fish.audio/developer-guide/models-pricing/models/transcribe-2) series has two models:

- `transcribe-2-pro` on `POST /v1/asr` for recordings, with the same fields as `transcribe-1-pro` plus language hints, written or spoken numbers, a verbatim switch and up to 128 key terms. Fish Audio says it halves Transcribe 1 Pro's average error rate across 39 languages (12.9% against 26.3% on FLEURS). It costs $0.06 per audio hour through 31 December, then $0.16.
- `transcribe-stream-2` on the realtime WebSocket for cascaded voice agents, with Smart Turn Detection (eager end of turn, backchannel detection, background awareness) and conversation context. It costs $0.12 per session hour through 31 December, then $0.26.

The [launch post](https://fish.audio/blog/fish-audio-transcribe-2/) is built around Fish Audio's own head-to-head test against six other streaming providers, more than 25,000 live streams on the same audio. In it, Transcribe Stream 2 got 89.0% of spelled email addresses exactly right, against 79.0% for the next best, and gave its eager end-of-turn signal 293 ms after the speaker stopped, at the median. These are vendor-run numbers.

## The header catch

Model choice is a request header, and the defaults are the old models. A file request with no `model` header, or one that does not match exactly, is served and billed as `transcribe-1` at $0.36 per audio hour. A realtime connection without `model: transcribe-stream-2` gets `transcribe-stream-1`, also $0.36 per session hour. Fish Audio's Python SDK 1.8 now defaults text-to-speech to `s3-pro`, but its `asr.transcribe()` still sends no model header unless you pass `model="transcribe-2-pro"`. After 31 December, file requests that would have gone to `transcribe-1` move to `transcribe-2-pro`.

## Why this matters

If you run a voice agent on Fish Audio, switching is a header change: S3 Pro at the same TTS price and a streaming STT model that is cheaper per hour than Transcribe Stream 1, even at list price. Set the `model` header on every call and check your invoice, because without it you keep paying $0.36 an hour for the older transcription models. If you need weights you can host yourself, Fish Audio's downloadable option is still [Drama 3](/posts/ai-voice-models-kokoro-vs-chatterbox-vs-drama-3/), and [NVIDIA's Nemotron 3.5 Transcribe](/posts/nvidia-nemotron-3-5-transcribe-granary-v2/) is an open model on the transcription side.
