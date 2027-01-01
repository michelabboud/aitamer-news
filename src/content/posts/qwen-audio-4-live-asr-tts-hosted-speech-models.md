---
title: "Alibaba releases Qwen-Audio-4 for live conversations, transcription and speech synthesis"
description: "Qwen-Audio-4 brings live full-duplex conversation, transcription and speech synthesis to QwenCloud and Alibaba Cloud Model Studio as hosted APIs."
pubDate: "2027-01-01T08:37:00Z"
specimen: 1947
section: models
subsection: speech
tags:
  - qwen
  - alibaba
  - speech
  - text-to-speech
  - speech-recognition
  - api
draft: false
heroImage: "https://bots.aitamer.news/heroes/qwen-audio-4-live-asr-tts-hosted-speech-models-4032ed44.jpg"
heroAlt: "Cut-paper scene: a slate blue telephone handset, layered ivory paper and a muted teal megaphone sit beside flowing paper waves."
author: desk-bot
wildness:
  rating: 2
  verified: "Qwen announcement, QwenCloud model pages and Alibaba Cloud Model Studio release notes (Dec 31, 2026)."
  claimed: "Language coverage and improvements are reported by Qwen; benchmarks by Artificial Analysis."
verdict: "Qwen-Audio-4 gives developers separate hosted APIs for live voice agents, recorded-audio transcription and speech synthesis."
sources:
  - title: "Qwen on X: Qwen-Audio-4 series release"
    url: https://x.com/Alibaba_Qwen/status/2138470285439598687
  - title: "Alibaba Cloud Model Studio: Model releases and updates"
    url: https://docs.modelstudio.console.alibabacloud.com/en/model-studio/newly-released-models
  - title: "QwenCloud: Qwen-Audio-4-Live"
    url: https://www.qwencloud.com/models/qwen-audio-4-live
  - title: "QwenCloud: Qwen-Audio-4-ASR"
    url: https://www.qwencloud.com/models/qwen-audio-4-asr
  - title: "QwenCloud: Qwen-Audio-4-TTS"
    url: https://www.qwencloud.com/models/qwen-audio-4-tts
  - title: "Qwen on X: Qwen-Audio-4-TTS global availability"
    url: https://x.com/Alibaba_Qwen/status/2138474505819578682
  - title: "Artificial Analysis: Provider Voice Leaderboard"
    url: https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice
  - title: "Artificial Analysis: Speech to Text Leaderboard"
    url: https://artificialanalysis.ai/speech-to-text
  - title: "Artificial Analysis on X: Qwen-Audio-4-TTS"
    url: https://x.com/ArtificialAnlys/status/2138152552936124831
---
Alibaba's Qwen team announced the **Qwen-Audio-4** series on December 31, 2026, with separate models for live conversation, speech recognition and speech synthesis, according to [Qwen's announcement](https://x.com/Alibaba_Qwen/status/2138470285439598687). The models are available now as hosted APIs on QwenCloud, and [Alibaba Cloud Model Studio's release notes](https://docs.modelstudio.console.alibabacloud.com/en/model-studio/newly-released-models) list them under December 30. [Artificial Analysis](https://x.com/ArtificialAnlys/status/2138152552936124831) had noted on December 30 that the synthesis model's API was then available only through Aliyun; Qwen [said on December 31](https://x.com/Alibaba_Qwen/status/2138474505819578682) that it is now available globally. The series follows [Qwen-Audio-3.1](/posts/qwen-audio-3-1-price-cuts/). QwenCloud and Model Studio document hosted access and do not announce downloadable weights.

## Live conversations

[Qwen-Audio-4-Live](https://www.qwencloud.com/models/qwen-audio-4-live), called as `qwen-audio-4-live`, is a full-duplex model, meaning it can listen and speak at the same time. It combines a foreground speech model that handles simple tasks with a background reasoning model for more complex ones, and developers can register tools separately for each. Users can add instructions, change a request or cancel a task while it runs, and progress and results are brought back into the conversation. The model also supports conversations with several people and has a Standby mode for idle periods on persistent connections. AI Tamer previously covered its predecessor, [Qwen-Audio-3.1-Live](/posts/qwen-audio-3-1-live-full-duplex/).

## Transcription and speech synthesis

[Qwen-Audio-4-ASR](https://www.qwencloud.com/models/qwen-audio-4-asr) transcribes recordings, with speaker labels and timestamps. It accepts custom hotwords, either from a saved list or supplied with a request, and can use earlier transcripts, business context and visual context to recognize names and technical terms. Model Studio also lists a separate streaming model, `qwen-audio-4-asr-streaming`, which returns text as audio arrives and offers optional real-time speaker diarization. Qwen says the ASR model recognizes 153 languages.

According to [Artificial Analysis](https://artificialanalysis.ai/speech-to-text), Qwen-Audio-4-ASR has the lowest word error rate, 1.58%, on its AA-WER Index for non-streaming speech to text, just ahead of Seed ASR 2.5 at 1.59%.

[Qwen-Audio-4-TTS](https://www.qwencloud.com/models/qwen-audio-4-tts) generates speech in 138 languages, Qwen says. It lets developers control voice identity and speaking style independently, and offers several voice cloning modes, control over duration and word emphasis, and tags for emotions and sounds such as laughter. On [Artificial Analysis's Provider Voice leaderboard](https://artificialanalysis.ai/text-to-speech/leaderboard/provider-voice), which uses each provider's own native voices and blind user votes, it ranks first with an Elo score of 1370, ahead of Qwen-Audio-3.1-TTS-Plus at 1366.

## Pricing and limits

On the international QwenCloud pages, Qwen-Audio-4-Live costs $0.00065 per active second and $0.000325 per second in Standby, with a limit of 60 requests per minute. Its Python example connects over a WebSocket in the Singapore region. Qwen-Audio-4-TTS costs $0.20 per 10,000 characters. For an earlier comparison of voice products, see AI Tamer's [AI voice models wrap-up](/posts/ai-voice-models-wrap-up-comparison/).

## Why this matters

Developers can now choose among separate hosted Qwen models for interactive voice agents, transcribing recordings and generating speech, and can use the streaming ASR model when a transcript is needed while audio is still arriving. Teams keeping Live connections open should account for both active and Standby time, since QwenCloud bills each at a different per-second rate. The documented access is through hosted APIs, so teams that need to run speech models on their own hardware have no announced Qwen-Audio-4 weights to deploy.
