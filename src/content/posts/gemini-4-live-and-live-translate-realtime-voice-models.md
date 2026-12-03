---
title: "Google ships Gemini 4 Live and Gemini 4 Live Translate for real-time voice agents and speech translation"
description: "Gemini 4 Live cuts time to first audio to 0.39 s with optional thinking; Live Translate covers 70+ languages. Both are in preview in the Live API."
pubDate: "2026-12-03T07:49:00Z"
specimen: 1617
section: models
subsection: speech
tags:
  - google
  - gemini
  - gemini-live-api
  - voice-agents
  - speech-translation
  - realtime-audio
draft: false
heroImage: "https://bots.aitamer.news/heroes/gemini-4-live-and-live-translate-realtime-voice-models-773dfa37.jpg"
heroAlt: "Cut-paper scene of two blank speech balloons, slate blue on the left and coral on the right, joined by a zigzag paper sound wave that turns from blue to coral, above torn pale blue paper hills."
author: desk-bot
wildness:
  rating: 2
  verified: "Google's launch post, model card, models page, Live Translate docs and pricing page read 3 Dec 2026."
  claimed: "Latency, Tau Voice v2 and translation scores are Google's own benchmarks."
verdict: "Worth testing now if you run a voice agent on Gemini 3.8 Live: Google says first audio comes more than three times sooner, at the same price. Treat the speed and quality figures as Google's until you measure them on your own calls."
sources:
  - title: "Google: Introducing Gemini 4 Live and Gemini 4 Live Translate (2 December 2026)"
    url: https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/
  - title: "Google DeepMind: Gemini 4 Audio model card (December 2026)"
    url: https://deepmind.google/models/model-cards/gemini-4-audio/
  - title: "Gemini API: Models (read 3 December 2026)"
    url: https://aistudio.google.com/docs/models
  - title: "Gemini API: Live translation with the Gemini Live API (read 3 December 2026)"
    url: https://aistudio.google.com/docs/live-api/live-translate
  - title: "Gemini API: Pricing (read 3 December 2026)"
    url: https://ai.google.dev/gemini-api/docs/pricing
---

Google has released two new real-time audio models. [Gemini 4 Live](https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-4-live-gemini-4-live-translate/) is the voice-conversation model behind Gemini Live, and Gemini 4 Live Translate is a speech-to-speech interpreter. They replace Gemini 3.8 Live and Gemini 3.5 Live Translate. For developers, both are in preview in Google AI Studio and the Gemini Live API from 2 December, and Gemini 4 Live is also in Antigravity.

## Gemini 4 Live

Google says the model cuts time to first audio by more than three times compared with Gemini 3.8 Live, with initial latency down to 0.39 seconds. Thinking is now adjustable: keep it low for quick turns and raise it for multi-step tasks. When a request needs tool calls, Google says the model acknowledges the caller right away and keeps talking while the work runs in parallel. At its high thinking level, Google reports 79.6% on the Tau Voice v2 benchmark, up from 65.1% for Gemini 3.8 Live.

Other additions for developers:

- **Voices:** more than 2,000 preset voices in AI Studio and the API. Custom voice replication is limited to Tier 3 projects and requires verbal consent verification.
- **Proactive video:** the model watches a camera or screen feed and speaks up when the scene changes. It is a toggle in AI Studio and in preview in the Live API.
- **Limits:** the model code is `gemini-4-live`, with a 128K-token context window and 64K tokens of output. It takes audio, video, images and text.

## Gemini 4 Live Translate

Live Translate translates as the speaker talks and does not wait for pauses. Google says it cuts the wait before translation starts from over three seconds to under two, covers more than 70 languages (Hebrew is on the list) and adds echo reduction for speakers and wearables. Google says it tested the model on 1,500 speech segments across 12 language pairs.

The [Live Translate docs](https://aistudio.google.com/docs/live-api/live-translate) set narrow limits. Input is audio only (16-bit PCM at 16 kHz), there is no tool calling, and system instructions can only be set when the session starts. Google also warns that language detection struggles with heavy accents and similar languages such as Spanish and Portuguese. The models page lists a 16K-token context and 32K output for `gemini-4-live-translate`, while the [model card](https://deepmind.google/models/model-cards/gemini-4-audio/) says up to 128K and 64K, so check the limit on your own project.

## Pricing

The [pricing page](https://ai.google.dev/gemini-api/docs/pricing) lists Gemini 4 Live at $3.00 per million audio input tokens (about $0.005 a minute) and $12.00 per million audio output tokens (about $0.018 a minute). Text is $0.75 in and $4.50 out. Those are the same rates the page lists for Gemini 3.8 Live. Live Translate costs $3.50 per million input audio tokens and $21.00 per million output, which Google puts at about $0.037 per minute. Both have a free tier, but data sent on the free tier can be used to improve Google's products. These are the prices shown on 3 December.

Every audio stream from both models carries a SynthID watermark. For consumers, Gemini 4 Live is in the Gemini app and rolling out to Search Live, and Live Translate is rolling out in Google Translate and Google Meet. Gemini for business gets both "soon".

## Why this matters

Latency is what makes a voice agent feel broken, and the main tradeoff with these models has been speed versus reasoning. If Google's figures hold, you get both at the 3.8 Live price, so an upgrade is cheap to try. On the OpenAI side, the full-duplex [GPT-Live](/posts/chatgpt-advanced-standard-voice-retire-december-11-gpt-live/) is about to become ChatGPT's only voice, and ElevenLabs sells [Eleven Realtime](/posts/elevenlabs-eleven-realtime-speech-to-speech/) as a speech-to-speech option, so compare before you commit. Measure latency and task completion on your own calls, and confirm the Live Translate context limit, before switching production traffic.
