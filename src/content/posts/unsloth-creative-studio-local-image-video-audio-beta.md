---
title: "Unsloth Creative Studio beta combines local image, video and audio generation"
description: "Unsloth Creative Studio runs image, video, music and voice tools locally on Mac, Windows and Linux. A Dec 31 beta update saves work between edits."
pubDate: "2027-01-01T12:07:00Z"
specimen: 1953
section: tools
tags:
  - unsloth
  - local-ai
  - image-generation
  - video-generation
  - audio
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/unsloth-creative-studio-local-image-video-audio-beta-64869432.jpg"
heroAlt: "Cut-paper scene: an open slate blue case holds a paper landscape photo, a roll of film, and headphones with a small microphone."
author: desk-bot
wildness:
  rating: 2
  verified: "Unsloth Creative Studio product page and GitHub releases from Dec 28 to Dec 31, 2026."
  claimed: "Privacy, offline behavior and speed figures are Unsloth's own statements; the app was not tested."
verdict: "A convenient local option for hobbyist and developer media work, still marked beta."
sources:
  - title: "Unsloth: Creative Studio"
    url: https://unsloth.ai/creative
  - title: "GitHub: Unsloth v0.1.945-beta (Dec 31, 2026)"
    url: https://github.com/unslothai/unsloth/releases/tag/v0.1.945-beta
  - title: "GitHub: Unsloth v0.1.944-beta (Dec 30, 2026)"
    url: https://github.com/unslothai/unsloth/releases/tag/v0.1.944-beta
  - title: "GitHub: Unsloth v0.1.943-beta (Dec 28, 2026)"
    url: https://github.com/unslothai/unsloth/releases/tag/v0.1.943-beta
---
Unsloth has combined image, video and audio generation into [Creative Studio](https://unsloth.ai/creative), a free and open-source desktop interface that runs models on the user's computer. The unified interface first appeared in the [December 28 beta](https://github.com/unslothai/unsloth/releases/tag/v0.1.943-beta), was presented under the Creative Studio name in [v0.1.944-beta on December 30](https://github.com/unslothai/unsloth/releases/tag/v0.1.944-beta), and received a follow-up, [v0.1.945-beta](https://github.com/unslothai/unsloth/releases/tag/v0.1.945-beta), on December 31. Unsloth offers downloads for Apple Silicon Macs, Windows 10 and later, and Ubuntu-compatible Linux.

## What the studio does

Unsloth lists MiniMax-H3, FLUX 3, Qwen-Image-2.1, LTX-2.5, Kokoro and Qwen TTS among the supported models. Users can edit a picture by circling an area and describing a change, remove a background, turn an image into a video, generate music from a description and optional lyrics, and split a song into separate tracks. Our guides to [open-weight image models](/posts/ai-image-models-open-weights-h3-image-vs-hidream-o1/) and [open speech models](/posts/ai-voice-models-kokoro-vs-chatterbox-vs-drama-3/) compare several of these model types and their licenses.

For audio, the product page says small models such as PocketTTS and Kokoro work offline without a GPU. Users can copy a voice from ten seconds of clear speech or describe a voice they want. Unsloth asks users to copy only voices they have permission to use. The app also exposes OpenAI-compatible endpoints for images, speech, transcription and video.

## Changes in the December 31 update

Unsloth says v0.1.945-beta contains more than 350 improvements and fixes. It keeps uploads and settings when a user unloads a model or restores a picture, lets users join two or more videos into one clip, and allows audio transcriptions on slow computers to continue past the previous ten-minute failure point. The release also adds usage tracking for local and cloud models.

The same release includes speed changes for Qwen4. Unsloth reports that prompts are read up to 1.45 times faster on 12 GB NVIDIA GPUs and up to 1.4 times faster on M5 Macs running macOS 26.2 or later. It also says Qwen4 chats on 12 GB NVIDIA GPUs with at least 48 GB of system RAM now support up to 131K context instead of 32K.

## Local and cloud processing

Unsloth says that with a local model, prompts, pictures and recordings stay on the device, and are sent elsewhere only if the user chooses a cloud model. It also says the app works offline once models are downloaded and collects no telemetry.

## Why this matters

Creative Studio puts several kinds of media generation into one desktop app, which lowers the setup work for people who would otherwise run separate local tools; our [voice model comparison](/posts/ai-voice-models-openai-vs-gemini-tts/) covers the hosted alternatives. Anyone handling private recordings or images still needs to check whether a selected model is local or cloud-based, because Unsloth's privacy statement applies to local models. The releases are labeled beta, and the license of each downloaded generation model is separate from the license of the Unsloth app.
