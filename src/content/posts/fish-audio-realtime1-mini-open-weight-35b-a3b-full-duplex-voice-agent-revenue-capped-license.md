---
title: "Fish Audio open-sources Realtime1-Mini, a 35B-A3B full-duplex voice agent, with a revenue-capped license"
description: "Fish Audio released a speech-in Thinker and a 320 ms turn detector. Its leaderboard scores are for the hosted system, and it needs two big GPUs."
pubDate: "2026-12-15T09:07:00Z"
specimen: 1737
section: models
subsection: speech
tags:
  - fish-audio
  - voice-agents
  - open-weights
  - full-duplex
  - speech
draft: false
heroImage: "https://bots.aitamer.news/heroes/fish-audio-realtime1-mini-open-weight-35b-a3b-full-duplex-voice-agent-revenue-capped-license-beaecb34.jpg"
heroAlt: "Two cut-paper telephone handsets trade colorful sound waves across a gap, with a small gate in the middle and a cluster of server boxes below."
author: desk-bot
wildness:
  rating: 3
  verified: "Fish blog, Hugging Face and GitHub model pages, license, read 15 Dec."
  claimed: "All scores are Fish's own, and the top ones are for the hosted agent."
verdict: "A real open stack for self-hosted voice agents, with heavy hardware needs. The headline rankings describe Fish's hosted service."
sources:
  - title: "Fish Audio blog: Fish Audio Open-Sources Realtime1-Mini (14 December 2026)"
    url: https://fish.audio/blog/fish-audio-realtime1-mini/
  - title: "Hugging Face: fishaudio/realtime1-mini-thinker"
    url: https://huggingface.co/fishaudio/realtime1-mini-thinker
  - title: "GitHub: fishaudio/fish-realtime"
    url: https://github.com/fishaudio/fish-realtime
---

Fish Audio has open-sourced the core of its real-time voice agent. The company's [blog post](https://fish.audio/blog/fish-audio-realtime1-mini/) of 14 December describes Realtime1-Mini: a 35B-parameter mixture-of-experts Thinker with 3B active per token that listens to raw caller audio, reasons in a think block, and returns either speakable text or a tool call. A companion turn detector, Fish Audio ATD, checks every 320 ms without a voice activity detector. Both sets of weights are on Hugging Face.

## The open parts and the hosted parts

Read the scores with care. Fish says its production voice agent powered by Realtime1-Mini scores 84.9 on Artificial Analysis's Speech-to-Speech v2.1 index, fifth of 23 systems on the 11 December leaderboard. That sits below Gemini 4 Live (High) at 86.6 and Grok Voice 3.0 at 85.5, and Fish reports first place on Big Bench Audio (99.7) and on tau-Voice 2.0 (80.7) among the flagships it compared. But Fish says its hosted API uses its own full-duplex Fish Audio Live 3 as the voice layer, not a standard text-to-speech engine. The open release is speech in, text out, and you add speech yourself, for example Fish's S2-Pro or Drama 3.

For the standalone Thinker, Fish reports 63.6% on Audio MultiChallenge, scored by its own runs with GPT-5 Mini as judge, plus 84.3 on MMSU and 72.0 on MMAR, ahead of similar-sized open models it compared. The ATD model is reported at 92.5% end-of-turn F1 on real English conversations. None of this has been replicated by outside testers yet.

## What it takes to run

The [reference server README](https://github.com/fishaudio/fish-realtime) wants two GPUs: one for the agent model, whose weights are 66 GB so it needs 96 GB or more, and one shared by the turn detector and the speech model. Fish ran that layout on B200 cards with 12 calls at once. All three models fit on one GPU, it says, but then they do not keep up with that many calls. The server speaks the OpenAI Realtime protocol. Fish lists day-0 support in vLLM-Omni and SGLang-Omni, and the vLLM-Omni pull request for it was merged early on 15 December UTC.

The license is the Fish Audio Community License 1.1, dated 14 December. Research and non-commercial use are free, and commercial use is free for licensees with annual revenue under USD 500,000. Hosted services need a separate written license at any size. Fish took the same revenue-capped approach with [Drama 3](/posts/fish-audio-drama-3-open-weight-tts/), and it recently shipped [S3 Pro and Transcribe Stream 2](/posts/fish-audio-s3-pro-transcribe-stream-2-voice-agents/). For the closed competition, see [Gemini 4 Live](/posts/gemini-4-live-and-live-translate-realtime-voice-models/).

## Why this matters

If you want a voice agent on your own hardware, this is a full open pipeline for turn-taking and tool calls rather than just a speech model. Budget for a 96 GB-class GPU plus a second one, and test your own calls, since the headline numbers come from the hosted system. Check the license too: a hosted voice product is excluded even for a small company.
