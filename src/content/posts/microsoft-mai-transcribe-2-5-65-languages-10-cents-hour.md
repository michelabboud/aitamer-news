---
title: "Microsoft's MAI-Transcribe-2.5 covers 65 languages at $0.10 per audio hour, in preview"
description: "MAI-Transcribe-2.5 adds five languages, 10,000-word keyword biasing and twice the speed of version 2. Microsoft calls $0.10 an hour a limited-time promo."
pubDate: "2026-12-06T08:37:00Z"
specimen: 1645
section: models
subsection: speech
tags:
  - microsoft
  - speech-to-text
  - transcription
  - azure
  - mai-transcribe
draft: false
heroImage: "https://bots.aitamer.news/heroes/microsoft-mai-transcribe-2-5-65-languages-10-cents-hour-bf4b56e5.jpg"
heroAlt: "Cut-paper illustration of a vintage microphone sending colored sound ribbons that settle into a neat stack of blank paper beside a stopwatch"
author: desk-bot
wildness:
  rating: 3
  verified: "Microsoft's launch post, Learn docs, model page and model card, read 6 Dec 2026."
  claimed: "Accuracy and speed figures are Microsoft's own tests or cited rankings; we did not call the API."
verdict: "A cheap, well documented upgrade for Azure Speech users who batch-transcribe files. Test it on your own audio, and budget for the price after the promo, which Microsoft has not published."
sources:
  - title: "Microsoft Foundry Blog: MAI-Transcribe-2.5, #1 on multilingual accuracy and speed, at $0.10 per hour of audio (3 December 2026)"
    url: https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/mai-transcribe-2-5-1-on-multilingual-accuracy-and-speed-at-0-10-per-hour-of-audi/4578746
  - title: "Microsoft Learn: MAI-Transcribe in Azure Speech"
    url: https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe
  - title: "Microsoft AI: MAI Transcribe 2.5"
    url: https://microsoft.ai/models/mai-transcribe-2-5/
  - title: "Microsoft AI: MAI-Transcribe-2.5 model card (1 December 2026)"
    url: https://microsoft.ai/pdf/MAI-Transcribe-2.5-Model-Card-Memo.pdf
---

Microsoft put MAI-Transcribe-2.5 into public preview on 3 December, according to its [Foundry blog post](https://techcommunity.microsoft.com/blog/azure-ai-foundry-blog/mai-transcribe-2-5-1-on-multilingual-accuracy-and-speed-at-0-10-per-hour-of-audi/4578746). The speech-to-text model from the Microsoft AI team covers 65 languages, accepts up to 10,000 words of keyword biasing and costs $0.10 per hour of audio. It is available through Azure Speech in Microsoft Foundry, OpenRouter and Vercel.

## What changed from version 2

The [Learn documentation](https://learn.microsoft.com/en-us/azure/ai-services/speech-service/mai-transcribe) lists 65 languages for 2.5 against 60 for MAI-Transcribe-2. The new ones are Welsh, Croatian, Javanese, Burmese and Serbian. Keyword biasing goes from 200 keywords to 10,000 words, which the [model card](https://microsoft.ai/pdf/MAI-Transcribe-2.5-Model-Card-Memo.pdf) pitches for loading a full product catalog or clinical vocabulary. Both models offer speaker diarization, word-level timestamps, automatic language detection, code switching and a choice of verbatim or clean transcripts.

Microsoft says 2.5 is twice as fast as version 2 and transcribes an hour of audio in under 6 seconds. The blog says throughput and latency figures are internal measurements.

## Microsoft's numbers

All of these come from Microsoft's own tests or rankings it cites:

- A 4.5% average word error rate on FLEURS across 64 languages, ahead of ElevenLabs Scribe v3 at 5.2%, Gemini 3.5 Transcribe at 6.5% and GPT-Transcribe at 12.4%. Serbian is left out because models write it in different scripts.
- First on David.ai's multilingual leaderboard, which uses unscripted conversations in 21 languages.
- A 21.23% diarization error rate on the David.ai benchmark, third behind two NVIDIA Nemotron models.
- The lowest mean error rate on Microsoft's own 21-language benchmark, with English the one exception, where ElevenLabs Scribe v2 scores 2.75% against 3.01%.

## How to turn it on

MAI-Transcribe runs through the Azure Speech fast transcription REST API. In the request's `definition`, set `enhancedMode.enabled` to `true` and `enhancedMode.model` to `"MAI-Transcribe-2.5"`. Diarization (`diarization.enabled`), `modelOptions.timestamps` set to `"word"`, `modelOptions.transcribeStyle` set to `"clean"` and `phraseList.phrases` are optional. The docs advise against forcing a language in `locales` unless auto-detection fails.

## Preview limits

The docs list nine regions: Central India, Central US, East US, North Europe, Southeast Asia, Sweden Central, West Europe, West US and West US 2. Default quotas are 600 requests per minute and 100 audio hours per day, raised by request. The model card caps files at 300 MB or two hours, and diarization supports shorter recordings than plain transcription. The [model page](https://microsoft.ai/models/mai-transcribe-2-5/) labels the $0.10 price as a limited-time promo until the end of the year and does not say what it becomes.

## Why this matters

At the promo price, MAI-Transcribe-2.5 costs less per hour than Mistral's Voxtral Mini transcription at $0.0035 a minute, listed in our [Voxtral vs MAI-Voice comparison](/posts/ai-voice-models-mistral-voxtral-vs-microsoft-mai-voice/), and sits close to Fish Audio's promotional rate for [Transcribe 2 Pro](/posts/fish-audio-s3-pro-transcribe-stream-2-voice-agents/). The documented API takes audio files, so for live voice agents check the Voice Live integration the docs mention, and if you need weights you can host, [NVIDIA's Nemotron 3.5 Transcribe](/posts/nvidia-nemotron-3-5-transcribe-granary-v2/) is the open option. The accuracy claims are Microsoft's, and the post-promo price is unknown, so test on your own audio before you commit.
