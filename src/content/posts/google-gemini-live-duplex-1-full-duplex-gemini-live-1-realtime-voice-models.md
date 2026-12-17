---
title: "Google releases Gemini Live Duplex 1, which can see, listen and talk at once, and Gemini Live 1 for voice agents"
description: "Google DeepMind released Gemini Live Duplex 1, its first full-duplex voice model, and Gemini Live 1 for production voice agents. Both are in AI Studio."
pubDate: "2026-12-17T07:52:00Z"
specimen: 1755
section: models
subsection: speech
tags:
  - google
  - google-deepmind
  - gemini
  - gemini-live
  - full-duplex
  - voice-agents
  - realtime-audio
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-gemini-live-duplex-1-full-duplex-gemini-live-1-realtime-voice-models-e28f86b9.jpg"
heroAlt: "Cut-paper scene: a slate-blue and a coral paper speech ribbon weave past each other at the same time between two facing paper profile heads, beneath a small teal paper eye watching a cream sketch, while a smaller pair of ribbons takes turns to the right, on a sand background with torn paper hills."
author: desk-bot
wildness:
  rating: 2
  verified: "Google DeepMind blog, 16 Dec 2026; model IDs gemini-live-duplex-1 and gemini-live-1."
  claimed: "Leaderboard ranks, latency and benchmark figures are Google's own or from the named leaderboards."
verdict: "Developers can try both models in Google AI Studio now. Duplex 1 is built for overlapping, interruptible conversation; Live 1 is the production voice-agent model."
sources:
  - title: "Google DeepMind: Pushing the frontier of natural conversations with Gemini Live 1 and Gemini Live Duplex 1 (16 Dec 2026)"
    url: https://deepmind.google/blog/introducing-gemini-live-duplex-1-and-gemini-live-1/
  - title: "Google Blog: Gemini Live Duplex 1"
    url: https://blog.google/innovation-and-ai/models-and-research/gemini-models/gemini-live-duplex-1/
---

Google DeepMind has released two new real-time voice models, **Gemini Live 1** and **Gemini Live Duplex 1**. Its [announcement](https://deepmind.google/blog/introducing-gemini-live-duplex-1-and-gemini-live-1/), dated 16 December 2026, says both models share "an upgraded foundation from our Gemini 4 Live model", with more natural voices and real-time video and screen understanding, and that they adopt the naming system introduced with Gemini Transcribe 1.

The two models have different jobs:

- **Gemini Live Duplex 1** is, in Google's words, "our first full-duplex model that can see, listen, and talk at the same time". It is built as a collaborator that keeps listening while it speaks, gives short listening cues, and reacts to what you show it. Google says it is "primarily optimized for English" and supports 2000+ voices.
- **Gemini Live 1** is "the next generation of our production-grade real-time dialogue model to power voice agents at global scale across 70+ languages and 2000+ voices", with stronger multilingual task completion and smoother narration while it thinks and runs multi-step tool calls.

## Availability

Google says both models can be tried in Google AI Studio and used through the Live Interactions API. The Duplex model ID is `gemini-live-duplex-1`, with async tool calling and Google Search grounding; Live 1 is `gemini-live-1` in the Gemini API. Gemini Live 1 also powers Gemini Live on mobile in the Gemini app, which Google says is "rolling out now". Google lists Agora, Fishjam, LiveKit, Pipecat, Stream Agents and Vercel as platforms that integrate the Gemini Live API.

Both models now support implicit context caching, with what Google calls a 95% discount on cached input tokens, which it says lowers costs for long, multi-turn voice agent sessions.

## What full duplex changes

Google describes turn-taking voice AI as rigid: if you drop in a quick "yeah" while the model talks, it stops and waits. It says Duplex 1 instead shares the conversational floor, so you can think out loud, pause mid-sentence or add acknowledgements without halting it, and it can interject to catch a mistake or push back in a debate. Both models can see your camera and screen when granted access, but Google says Duplex 1 "keeps watching even while it speaks".

## Benchmarks, as reported by Google

- On the Artificial Analysis Speech-to-Speech Index, Google says Gemini Live Duplex 1 debuts at #1 overall and Gemini Live 1 climbs to #3.
- Both models lead Hume's overall Real World VoiceEQ leaderboard, according to Google.
- Google says Duplex 1 leads Full-Duplex-Bench v1.5 with an 88.4% average across its four tasks.
- For Live 1, Google reports multilingual task completion of 88.0% on Sierra's Tau-Bench 3.0 Voice, up from 79.2% for its previous model.

Google also introduced LiveAV-Bench, a benchmark for real-time conversation that combines audio and live video.

## Safety

Google says full-duplex audio and live video bring new safety questions, such as making sure brief listening cues do not affirm harmful content, and that it adapted its evaluations and guardrails. Every audio stream from both models carries an imperceptible SynthID watermark, Google says.

## Why this matters

Voice agents built on turn-taking models have to wait for the user to stop talking, and a short acknowledgement can cut them off. A full-duplex model that keeps listening and watching while it speaks changes that interaction, which matters for live coaching, support and screen-sharing assistants. For production voice agents, the practical change is Gemini Live 1 in the Gemini API, plus context caching that Google says cuts cached input costs by 95%. Builders should note that Duplex 1 is optimized mainly for English, while Live 1 covers 70+ languages.

Related reading: [Google ships Gemini 4 Live and Gemini 4 Live Translate for real-time voice agents and speech translation](/posts/gemini-4-live-and-live-translate-realtime-voice-models/), [Google's Gemini Transcribe 1 and Transcribe Live 1: speech-to-text for 8-hour files and live phone calls](/posts/google-gemini-transcribe-1-live-speech-to-text-8-hours/) and [Fish Audio open-sources Realtime1-Mini, a 35B-A3B full-duplex voice agent, with a revenue-capped license](/posts/fish-audio-realtime1-mini-open-weight-35b-a3b-full-duplex-voice-agent-revenue-capped-license/).
