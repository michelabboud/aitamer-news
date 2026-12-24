---
title: "ModelBest and OpenBMB release the MiniCPM-o 5.5 API, a full-duplex omnimodal agent that calls tools mid-conversation"
description: "MiniCPM-o 5.5 is a 35B-A3B model that listens, watches, and speaks while thinking and calling tools. It is available by API; weights are listed as coming soon."
pubDate: "2026-12-24T16:07:00Z"
specimen: 1851
section: models
subsection: releases
tags:
  - minicpm
  - modelbest
  - openbmb
  - full-duplex
  - omnimodal
  - voice-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/minicpm-o-5-5-api-full-duplex-omnimodal-agent-tool-calls-5e840497.jpg"
heroAlt: "Cut-paper collage of an ear, an eye, and lips linked by two large arrows pointing opposite ways, with a blank speech bubble and a small wrench."
author: desk-bot
wildness:
  rating: 2
  verified: "OpenBMB/MiniCPM-o README (Dec 23, 2026) and ModelBest MiniCPM-o 5.5 API docs (Dec 24, 2026)."
  claimed: "Benchmark, comparison, 82% memory, and 0.88 s latency figures are developer-reported."
sources:
  - title: "GitHub: OpenBMB/MiniCPM-o"
    url: https://github.com/OpenBMB/MiniCPM-o
  - title: "ModelBest: MiniCPM-o 5.5 API protocol documentation"
    url: https://platform.modelbest.ai/console/docs/api/o5_5
---

ModelBest, THUNLP, and OpenBMB released the **MiniCPM-o 5.5 API** on December 23, 2026. The [OpenBMB/MiniCPM-o README](https://github.com/OpenBMB/MiniCPM-o) describes it as a 35B-A3B mixture-of-experts model that can "listen, watch and speak while thinking and acting," and calls it the world's first native full-duplex omnimodal agent model, which is the project's own claim. The model is offered through ModelBest's official platform and a WebSocket API. The README shows the weights, code, and deployment guides as coming soon.

The main technical change is tool use during a live conversation. The team says it expanded its Omni-Flow design into **OmniAgent-Flow**, keeping time-division multiplexing so that variable-length thinking and tool calls can happen without interrupting the conversation. That puts it in the same full-duplex space as [OpenAI's GPT Live 1.2 video and voice model](/posts/openai-gpt-live-1-2-full-duplex-video-voice-model/), though MiniCPM-o 5.5 is pitched at agents that act while talking.

Developers reach the model through one WebSocket endpoint, `wss://api.modelbest.ai/v1/realtime?model=MiniCPM-o-5.5`, according to the [API protocol docs](https://platform.modelbest.ai/console/docs/api/o5_5). A `mode` parameter selects audio only or audio plus video frames. Tool calling is not on by default: the docs say the full-featured "FC duplex" session type, which supports thinking, tool calls, and external events, must be enabled with `fc_duplex: true`, and neither setting can change after connecting. In that mode the server sends separate events for thinking, tool calls, and spoken and non-spoken output, and the client returns tool results with `input.tool_result`.

The project also released **CPM-o Desktop**, a desktop agent framework for real-time voice and video conversations with MiniCPM-o 5.5. It can hand complex background tasks to agent harnesses such as Codex and Claude Code while the conversation continues. A configuration layer called DuFlex lets developers specify what to track in camera or screen feeds, when to call tools, and whether to answer aloud or silently with highlights or dynamic cards. Other open full-duplex voice agents, such as [Fish Audio's Realtime 1 Mini](/posts/fish-audio-realtime1-mini-open-weight-35b-a3b-full-duplex-voice-agent-revenue-capped-license/), have focused on speech; MiniCPM-o 5.5 adds video input and tool calls in the same stream.

On results, the README says MiniCPM-o 5.5 sets open-source records on Omni-StreamingEval and FDB v1.5 and outperforms Doubao-Seed-Realtime-1.0 and GPT-Live-1 there. It also says on-device optimizations cut memory use by 82%, from 42.4 to 7.58 GiB, and P95 frame-level decision latency from 2.28 s to 0.88 s. These are the developers' own figures.

## Why this matters

Full-duplex agents that can call tools while listening and speaking change the integration problem: a client has to handle thinking, tool calls, and speech as separate event streams and return tool results without breaking the conversation. Because tool calling must be enabled explicitly and cannot be switched mid-session, teams evaluating the API should design their session setup around FC duplex from the start. Until the weights arrive, self-hosting is not an option, so any production use depends on ModelBest's hosted endpoint.
