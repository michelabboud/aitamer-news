---
title: "ByteDance launches Doubao-Seed-2.2-turbo with 1M context and native audio on Ark"
description: "ByteDance's Doubao-Seed-2.2-turbo and Coze-2.2-turbo arrive on Volcano Engine Ark with 1,024K context, 256K reasoning output, and native audio input."
pubDate: "2026-12-21T09:07:00Z"
specimen: 1799
section: models
subsection: releases
tags:
  - bytedance
  - doubao
  - seed-2-2
  - volcano-engine
  - chinese-labs
  - multimodal
draft: false
heroImage: "https://bots.aitamer.news/heroes/bytedance-doubao-seed-2-2-turbo-1m-context-audio-volcano-engine-ark-7e3abf97.jpg"
heroAlt: "Cut-paper collage of golden concentric sound rings and a coral origami bird above a long accordion-folded strip of teal, cream and blue paper, over layered paper hills."
author: desk-bot
wildness:
  rating: 1
  verified: "Volcano Engine Ark docs (Dec 19): model IDs, 1024K context, 256K output, limits, capabilities."
  claimed: "RMB pricing and FORCE debut dates are DigIntoAI reports; Ark billing console not checked."
sources:
  - title: "Volcano Engine Ark: Coze/Seed-2.2-Turbo model docs"
    url: https://ark.volcengine.com/region:cn-beijing/docs/coze-seed-2-2-turbo
  - title: "DigIntoAI: Doubao-Seed-2.2-turbo launch and pricing"
    url: https://digintoai.com/en/articles/doubao-seed-2-2-turbo-launch-pricing-1m-context-audio-cache-e7dd7b1160fd
---

ByteDance has rolled out **Doubao-Seed-2.2-turbo** (`doubao-seed-2-2-turbo-261215`) alongside **Coze-2.2-turbo** (`coze-2-2-turbo-261215`) on its Volcano Engine Ark platform, expanding its flagship reasoning-and-agent line to a **1,024K-token context window** and adding native audio understanding alongside text, image, video, and PDF inputs.

## What the Volcano Engine Ark documentation confirms

According to the official [Volcano Engine Ark model documentation](https://ark.volcengine.com/region:cn-beijing/docs/coze-seed-2-2-turbo) (updated December 19, 2026), both `doubao-seed-2-2-turbo-261215` and `coze-2-2-turbo-261215` support:

- **1,024K context and max input length**, paired with up to **256K max reasoning chain (chain-of-thought)** and **256K max output tokens**.
- **High-throughput API limits** of up to 30,000 requests per minute (RPM) and 5,000,000 tokens per minute (TPM).
- **Full multimodal and agentic primitives**, including adjustable deep thinking, image, video, audio, and PDF understanding, structured JSON output, function calling, GUI task handling from screenshots, context caching, and **context editing via the Responses API** to clear old tool-call results out of long histories.

ByteDance positions the pair for cross-module code edits, engineering troubleshooting, multimodal document analysis, and multi-step long-horizon agents.

## Pricing and broader ByteDance December rollout

[DigIntoAI](https://digintoai.com/en/articles/doubao-seed-2-2-turbo-launch-pricing-1m-context-audio-cache-e7dd7b1160fd) reports that ByteDance launched Doubao-Seed-2.2-turbo on Volcano Engine Ark on the evening of December 15, 2026 (Beijing time), followed by its formal stage debut at the FORCE conference in Shanghai on December 16. In the same December 16 coverage, DigIntoAI reports that Doubao-Seed-2.2-turbo keeps the RMB 3 per 1M input / RMB 15 per 1M output base pricing of Seed 2.1-turbo with flat pricing across the 1M context window, adds audio input at RMB 45 per 1M tokens, and cuts non-audio cache reads by 75% to RMB 0.15 per 1M tokens. Those figures have not been independently verified against Ark's billing console here.

Seed 2.2 Turbo lands alongside a busy December for ByteDance's Seed division, which also shipped [Seedance 2.6 with native 4K video generation and editing](/posts/bytedance-seedance-2-6-video-flagship-flash-editing-extension-native-4k/) and [Seed Audio 1.5 for video dubbing and stems](/posts/bytedance-seed-audio-1-5-video-dubbing-stems-six-minutes/). It also intensifies competition among Chinese closed-weight APIs following [Alibaba's Qwen4 Max launch](/posts/qwen4-max-closed-weights-flagship-open-weights-family/).

## Why this matters

For teams building long-context agents or multimodal workflows on Chinese cloud APIs, the two standout engineering additions in Seed 2.2 Turbo are 1,024K input with 256K reasoning/output ceilings and built-in Responses API context editing to prune stale tool outputs. Because Doubao-Seed-2.2-turbo is closed-weight and hosted on Volcano Engine Ark, teams outside mainland China should verify regional endpoint availability and confirm live token pricing in the Ark console before committing production traffic.
