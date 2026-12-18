---
title: "Meta brings Muse Realtime Voice speech-to-speech model to the Meta Model API"
description: "Meta's Muse Realtime Voice launches on Meta Model API at $0.02/min plus delegation tokens, with 200+ voices, 11 languages and background agent hand-offs."
pubDate: "2026-12-18T07:29:00Z"
specimen: 1765
section: voices
subsection: speech
tags:
  - meta
  - muse
  - voice-agents
  - speech-to-speech
  - api
  - realtime
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-muse-realtime-voice-speech-to-speech-meta-model-api-a9679393.jpg"
heroAlt: "Cut-paper scene: a charcoal and terracotta microphone sending curved teal and apricot paper sound waves toward three blank folded origami cards on a warm sand background."
author: desk-bot
wildness:
  rating: 2
  verified: "Meta Model API blog and docs (17 Dec 2026), @AIatMeta and @alexandr_wang launch posts."
  claimed: "'Top-tier performance at much lower cost' and 'millions of conversations' are Meta's own claims."
verdict: "A practical architecture for voice agents: keep your existing text agent and tools, and pay $0.02/min for a WebSocket speech layer that delegates heavy work."
sources:
  - title: "Meta Model API Blog: Muse Realtime Voice: Give a voice to your agent (17 Dec 2026)"
    url: https://dev.meta.ai/resources/blog/introducing-muse-realtime-voice
  - title: "Meta Model API Docs: Speech to speech with Muse Realtime Voice"
    url: https://dev.meta.ai/docs/muse-realtime-voice
  - title: "X: @AIatMeta announcement (17 Dec 2026)"
    url: https://x.com/AIatMeta/status/2133626130967965841
  - title: "X: @alexandr_wang launch thread (17 Dec 2026)"
    url: https://x.com/alexandr_wang/status/2133624759003001014
---

Meta has released [Muse Realtime Voice](https://dev.meta.ai/resources/blog/introducing-muse-realtime-voice) to developers through the Meta Model API, opening the speech-to-speech system that already powers voice conversations inside Muse. The release follows Meta's [Muse Video 2 and Muse Image 2 API launch](/posts/meta-muse-video-2-muse-image-2-multi-shot-video-audio-editing-meta-model-api/) earlier this week and lands the same day Google shipped [Gemini Live Duplex 1](/posts/google-gemini-live-duplex-1-full-duplex-gemini-live-1-realtime-voice-models/).

## How delegation works

Rather than forcing one audio model to handle both low-latency speech and complex tool use, Muse Realtime Voice separates the two layers. According to the [Meta Model API documentation](https://dev.meta.ai/docs/muse-realtime-voice), the voice model manages live spoken turns over a single WebSocket connection and delegates lookups, deeper reasoning or actions to a backend:

- **Client-side delegation:** Connect your own existing agent, keeping your current tools, policies and workflow intact.
- **Server-side delegation:** Give a Muse reasoning model your tools and let it run tasks in the background while Muse Realtime Voice keeps talking.
- **Background execution:** Delegated work can run multiple tool calls concurrently while the conversation continues, with results folded back in between turns rather than talking over the user.

## Pricing, languages and turn controls

Meta prices Muse Realtime Voice at **$0.02 per minute** of connected session time (metered per second), plus reasoning tokens from any delegated backend calls. Developers can pick from more than 200 voices across 11 languages: English, French, German, Spanish, Portuguese, Italian, Mandarin, Japanese, Korean, Hindi and Malay.

Sessions are configured in the initial WebSocket handshake JSON frame, including instructions, voice, persona and turn-taking sensitivity. Developers can tune how long the model waits before replying to avoid cutting in during mid-thought pauses, and Meta says the model stops speaking and resumes from what the user actually heard if interrupted.

## Why this matters

Teams building production voice interfaces often struggle with [turn-taking in voice agents](/posts/turn-taking-in-voice-agents/) and the cost of cramming tool-heavy reasoning into a single audio-native model. Separating the conversational speech front end ($0.02/min) from a bring-your-own text agent lets engineering teams reuse existing guardrails and tool connectors instead of rebuilding them for voice. Builders comparing realtime voice APIs should benchmark both session latency and total cost including delegated reasoning tokens against Gemini Live Duplex 1 and other WebSocket voice stacks.
