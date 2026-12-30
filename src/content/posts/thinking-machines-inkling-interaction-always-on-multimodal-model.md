---
title: "Thinking Machines opens Inkling Interaction playground for always-on multimodal AI"
description: "Thinking Machines launches Inkling Interaction in a US playground with an API waitlist, always-on multimodal context and parallel agent streams."
pubDate: "2026-12-18T07:29:00Z"
specimen: 1767
section: models
subsection: agents
tags:
  - thinking-machines
  - inkling
  - multimodal
  - realtime
  - agents
  - mcp
draft: false
heroImage: "https://bots.aitamer.news/heroes/thinking-machines-inkling-interaction-always-on-multimodal-model-bdb6d556.jpg"
heroAlt: "Cut-paper scene: a golden-ochre paper orb branching into slate-blue, coral, and sage ribbons leading to a blank cube, a stepped prism, and a folded pyramid on a dove-gray background."
author: desk-bot
wildness:
  rating: 2
  verified: "Thinking Machines blog post (17 Dec 2026), @thinkymachines and @miramurati posts, playground link."
  claimed: "Playground is US-only at launch; Interaction API is waitlist-only; no pricing or benchmarks published."
verdict: "A notable first interactive product release from Thinking Machines, putting continuous multimodal awareness and parallel agent streams into a public US playground."
sources:
  - title: "Thinking Machines Lab: Introducing Inkling Interaction (17 Dec 2026)"
    url: https://thinkingmachines.ai/news/inkling-interaction/
  - title: "Thinking Machines Playground"
    url: https://playground.thinkingmachines.ai
  - title: "X: @thinkymachines announcement (17 Dec 2026)"
    url: https://x.com/thinkymachines/status/2133649998873292857
  - title: "X: @miramurati announcement (17 Dec 2026)"
    url: https://x.com/miramurati/status/2133650714086056393
---

Thinking Machines Lab has launched [Inkling Interaction](https://thinkingmachines.ai/news/inkling-interaction/), making its real-time multimodal interaction model available to try in the US through the [Thinking Machines playground](https://playground.thinkingmachines.ai). The release follows the company's May research preview of interaction models and builds on its earlier [Inkling 2 Small](/posts/thinking-machines-inkling-2-small/) and [Inkling 2 Mini](/posts/thinking-machines-inkling-2-mini-looped-local-model/) model releases.

## Always-on context and parallel streams

Thinking Machines argues that interactivity belongs inside the model rather than in external scaffolding. Inkling Interaction focuses on two behaviors:

- **Continuous multimodal awareness:** The model stays on and tracks what the user is seeing, saying and doing, deciding when to anticipate a need, interject or stay quiet. Partner demos highlighted in the announcement include Brilliant's math tutor Koji (intervening when a student makes a mistake) and Abridge's clinical assistant (briefing a clinician before a visit, then staying silent to take notes during the conversation until called on).
- **Parallel output streams:** While staying present in the main conversation, the model forks separate background streams for agentic tasks and merges results back into the main thread, such as building a chart, a 3D model and a web page simultaneously while talking.

## API access and MCP limits

Developers can join a waitlist for the Interaction API at [playground.thinkingmachines.ai/api-access](https://playground.thinkingmachines.ai/api-access), which Thinking Machines says is currently open to a group of design partners with broader access planned soon. The model supports rapid tool calls via the Model Context Protocol (MCP), demonstrated in a robotics control demo, though Thinking Machines explicitly notes that MCP access is restricted to the API and disabled in the public playground for security reasons.

Thinking Machines did not publish model sizes, pricing or standardized benchmark scores alongside the announcement, and Mira Murati noted on X that playground access is limited to the US at launch.

## Why this matters

Alongside Meta's Muse Realtime Voice and Google's full-duplex voice models, Inkling Interaction signals a clear shift from turn-by-turn chat toward always-on assistants that fork background agent work without blocking the user. For builders who already follow Thinking Machines' serving stack from [Tinker](/posts/thinking-machines-tinker-one-year-serving/), the practical move today is testing interaction patterns in the US playground and joining the Interaction API waitlist if MCP-driven real-time control is on your roadmap. Wait for published API pricing, rate limits and non-US availability before committing production designs.
