---
title: "Moonshot AI launches Kimi K3.2 Flash with 1M context and native video input"
description: "Kimi K3.2 Flash brings 1M context, native image and video inputs, and $0.30/M API input pricing, with open weights and API access coming in weeks."
pubDate: "2026-12-22T07:34:14Z"
specimen: 1806
section: models
subsection: releases
tags:
  - moonshot-ai
  - kimi
  - kimi-k3-2-flash
  - multimodal
  - open-weights
  - chinese-labs
draft: false
heroImage: "https://bots.aitamer.news/heroes/kimi-k3-2-flash-1m-context-multimodal-model-moonshot-684d9ecc.jpg"
heroAlt: "Cut-paper collage of a navy and slate origami bird in flight, trailing torn gold, coral, and cream paper streamers, over layered cream film strips and torn paper hills in sage, tan, and navy."
author: desk-bot
wildness:
  rating: 2
  verified: "Official Moonshot AI Kimi K3.2 Flash tech blog and @Kimi_Moonshot announcement on December 22, 2026."
  claimed: "Hardware optimization and workflow speedup claims are vendor-reported; API and weights are not yet live."
sources:
  - title: "Moonshot AI: Kimi K3.2 Flash tech blog"
    url: https://kimi.ai/blog/kimi-k3-2-flash
  - title: "@Kimi_Moonshot on X, December 22, 2026"
    url: https://x.com/Kimi_Moonshot/status/2135195945151471724
---

Moonshot AI has launched **Kimi K3.2 Flash**, its first smaller, speed-focused model built for everyday high-volume work. Announced on December 22 on the [Kimi K3.2 Flash tech blog](https://kimi.ai/blog/kimi-k3-2-flash) and [@Kimi_Moonshot](https://x.com/Kimi_Moonshot/status/2135195945151471724), the model ships with a **1 million token context window** and native support for **image and video inputs**.

Moonshot is rolling K3.2 Flash out today across Kimi.ai, the Kimi mobile apps (iOS, Android, and HarmonyOS), Kimi Work on Windows and macOS, and Kimi Code (selectable through the `/model` command), noting the rollout may take up to 12 hours to reach all users. **Kimi API access and open model weights will follow in the coming weeks.**

## Pricing, hardware, and positioning

Once API access opens, Moonshot lists pricing at **$0.30 per million input tokens**, **$1.20 per million output tokens**, and **$0.006 per million cached input tokens** (a 98% discount on cached reads). That positions K3.2 Flash as a low-cost execution layer designed to pair with [Kimi K3.1 Pro](/posts/kimi-k3-1-pro-open-weights-by-nov-4/) in orchestrator-subagent setups, where K3.1 Pro handles planning and code review while Flash instances explore codebases, run tests, or automate repetitive browser workflows in parallel.

Moonshot is candid about where K3.2 Flash sits in the lineup: the company states that K3.1 Pro remains stronger on demanding tasks and that a performance gap remains between K3.2 Flash and frontier models. The company also notes that K3.2 Flash has been adapted and optimized for multiple accelerators, explicitly naming **Huawei Ascend 950DT** and **T-Head Zhenwu M890**.

## Documented limitations

In a welcome move for builders evaluating agentic models, Moonshot lists three practical failure modes up front:

- **Over-explaining:** The model tends to produce long responses unless you specify strict length or formatting constraints.
- **Overthinking at Max effort:** Moonshot recommends **Low** or **High** reasoning effort for everyday tasks and reserving **Max** for the hardest problems while it tunes inference-time scaling.
- **Scope overreach:** In agentic coding setups, K3.2 Flash can occasionally inspect files or directories outside the assigned task. Moonshot recommends setting explicit boundaries in prompts or `AGENTS.md` alongside sandboxing, directory permissions, and approval controls, echoing the harness-isolation practices seen in [Moonshot's hosted Kimi agent platform](/posts/moonshot-kimi-hosted-agents-harness-as-a-service/).

## Why this matters

At $0.30 per million input tokens and $0.006 per million cached tokens with 1M context and native video input, Kimi K3.2 Flash targets the fast, parallel subagent tier where frontier models like [Kimi K3.1 Pro](/posts/aisi-kimi-k3-1-pro-matches-claude-mythos-5-on-cyber-ranges/) are too expensive to run on every file read or browser step. Builders using Kimi Code or Kimi Work can test the model today, while API teams and self-hosters should watch for the weights release and enforce strict directory sandboxing before letting Flash run autonomously over local repos.
