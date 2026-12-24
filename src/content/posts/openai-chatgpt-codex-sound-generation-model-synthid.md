---
title: "OpenAI launches a dedicated sound generation model in ChatGPT and Codex with SynthID watermarks"
description: "OpenAI's new text-to-audio model generates stereo sound effects, ambience, music, and scripted speech on paid plans, using Google DeepMind's SynthID."
pubDate: "2026-12-24T11:29:00Z"
specimen: 1845
section: models
subsection: releases
tags:
  - openai
  - chatgpt
  - codex
  - audio-generation
  - synthid
  - safety
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-chatgpt-codex-sound-generation-model-synthid-a9a5f518.jpg"
heroAlt: "Cut-paper illustration of a studio microphone in front of a geometric prism emitting layered acoustic soundwave ribbons over embossed concentric watermark rings."
author: desk-bot
wildness:
  rating: 2
  verified: "OpenAI Deployment Safety Hub Sound System Card (Dec 23, 2026) and @OpenAIDevs announcement (Dec 24, 2026)."
  claimed: "Audio quality and workflow demos are OpenAI's claims; block rates come from OpenAI's synthetic evaluation set."
sources:
  - title: "OpenAI Deployment Safety Hub: Sound System Card"
    url: https://deploymentsafety.openai.com/sound
  - title: "X: @OpenAIDevs sound generation announcement"
    url: https://x.com/OpenAIDevs/status/2135893530501685493
  - title: "X: @gdb on sound generation"
    url: https://x.com/gdb/status/2135980731465961951
---

OpenAI has launched a new text-to-audio model built specifically for sound generation inside **ChatGPT and Codex**, rolling out on desktop and web for all paid plans starting with Go and above. Announced by [@OpenAIDevs](https://x.com/OpenAIDevs/status/2135893530501685493) and documented in OpenAI's [Sound System Card](https://deploymentsafety.openai.com/sound), the model generates and layers stereo sound effects, ambience, instrumental music, and scripted speech from natural-language prompts.

Unlike OpenAI's interactive voice systems covered in our earlier report on [GPT Live 1.2 full-duplex video and voice](/posts/openai-gpt-live-1-2-full-duplex-video-voice-model/), this release targets asynchronous asset creation for games, videos, and animations. Users can describe both how a sound should feel and when specific audio events should occur in a clip. OpenAI notes one hard boundary upfront: the model creates new audio from text only and does not support editing existing audio recordings.

OpenAI says sound generation works across its reasoning models and pairs especially well with **GPT-6.3 Astra**, which we tracked during its [day-one Codex speed rollout](/posts/openai-gpt-6-astra-sol-day1-speed/). In Codex, developers can prompt the agent to generate sound assets alongside game logic or UI code, echoing OpenAI's broader push to turn desktop and coding sessions into multimodal creation workspaces seen in [OpenAI Skydive](/posts/openai-skydive-chatgpt-mac-voice-computer-use/).

On training data, the system card states the model was trained on music data accessed through third-party partnerships, data produced by human trainers and researchers, and publicly available non-music internet data, filtered to reduce personal information. For safety, OpenAI runs a two-stage classifier stack: input screening checks transcripts and sound directions before generation, and output screening inspects generated audio for policy violations conveyed through vocal delivery, tone, or nonverbal sound effects. On OpenAI's synthetic evaluation suite, the lowest combined block rates were 96.3% for self-harm and 96.6% for sexual content, with misses concentrated in lower-acuity suggestive vocal delivery.

Notably for provenance, OpenAI embeds an imperceptible watermark into every generated clip using **Google DeepMind's SynthID**, verifiable through OpenAI's public verification tool. The system card cautions that watermark detection becomes less reliable on very short clips or when generated audio is heavily mixed with other tracks.

## Why this matters

Shipping a dedicated sound model directly inside Codex removes a common friction point for indie game developers, prototyping teams, and interactive web builders who previously had to bounce between coding agents and separate audio tools. The cross-lab adoption of Google DeepMind's SynthID is also a practical signal for media pipelines: teams shipping generated sound effects into production apps should test how their downstream mixing and compression affect watermark detectability, and remember that editing existing recordings is not supported yet.
