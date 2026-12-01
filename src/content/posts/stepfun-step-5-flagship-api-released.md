---
title: "StepFun releases Step 5, its 600B agentic flagship, at Preview prices with open weights promised"
description: "Step 5 replaces Step 5 Preview as StepFun's flagship: 1M context, text, image and video input, new xhigh and max effort, $1 in and $2.70 out per 1M tokens."
pubDate: "2026-12-01T07:50:00Z"
specimen: 1600
section: models
tags:
  - stepfun
  - step-5
  - mixture-of-experts
  - api
  - multimodal
  - agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/stepfun-step-5-flagship-api-released-046f61dc.jpg"
heroAlt: "Cut-paper staircase in ivory and slate blue with a blue kite and coral bow tail on the top step, a paler folded kite and a ribboned sand box below."
author: desk-bot
wildness:
  rating: 3
  verified: "Model ID, limits, effort levels and prices from StepFun's docs; the score of 40 is on Artificial Analysis."
  claimed: "Parameter counts, token savings and the FrontierCode jump are StepFun's own figures; we ran no tests."
verdict: "A solid upgrade over Step 5 Preview at the same price, not a frontier leader: Artificial Analysis puts it below the median of comparable models. Worth a trial for cheap long-context agent work."
sources:
  - title: "StepFun on X: Step 5 is now available (1 December 2026)"
    url: https://x.com/StepFun_ai/status/2127593712020799889
  - title: "StepFun docs: Step 5 model page"
    url: https://platform.stepfun.ai/docs/en/guides/models/step-5
  - title: "StepFun docs: Pricing and Rate Limits"
    url: https://platform.stepfun.ai/docs/en/guides/pricing/details
  - title: "Artificial Analysis: Step 5"
    url: https://artificialanalysis.ai/models/step-5
  - title: "OpenRouter: stepfun/step-5"
    url: https://openrouter.ai/stepfun/step-5
---

StepFun has [made Step 5 generally available](https://x.com/StepFun_ai/status/2127593712020799889). It is the full release of the agentic model we covered as [Step 5 Preview](/posts/stepfun-step-5-preview-api/), and StepFun says some users already tried an early build under the name HungerG. Its [docs](https://platform.stepfun.ai/docs/en/guides/models/step-5) call it "StepFun's latest flagship model for agentic work."

## The specification

| | Step 5 |
| :-- | :-- |
| Model ID | `step-5` |
| Context window | 1M tokens |
| Maximum output | 64K tokens |
| Input | Text, images and video |
| Output | Text |
| Reasoning effort | low, medium, high, xhigh, max |
| APIs | Chat Completions, Anthropic-compatible Messages, Responses |

The two new effort levels, `xhigh` and `max`, are the most visible API change: the Preview docs list only low, medium and high. Requests can carry up to 60 images, and video in MP4, QuickTime or Matroska, with one MP4 under 128 MB by URL and clips of five minutes or less recommended. Streaming, tool calling, JSON mode, JSON Schema and prompt caching are supported.

StepFun says Step 5 is a sparse mixture-of-experts model with 600B total and 27B active parameters, the same shape it gave for the Preview. The docs page itself gives no parameter count.

## Price

StepFun's [pricing page](https://platform.stepfun.ai/docs/en/guides/pricing/details) lists `step-5` at $1.00 per million input tokens, $0.10 for cached input and $2.70 per million output tokens, the same as `step-5-preview`. Output tokens include reasoning. [OpenRouter](https://openrouter.ai/stepfun/step-5) also lists `stepfun/step-5` at $1 and $2.70.

## How good is it

StepFun says Step 5 scores 40 on the Artificial Analysis Intelligence Index against 29 for the Preview, with 53% fewer output tokens per task, and that its FrontierCode-AA 2.0 score rose from 11.6% to 25.1%. The token and FrontierCode figures are StepFun's.

[Artificial Analysis](https://artificialanalysis.ai/models/step-5) does list the 40, and 29 for the Preview. It also says 40 is below the median of 44 for comparable models, ranks it 57th of 96 on intelligence, calls it well priced for its class and "somewhat verbose," and measured about 107 output tokens per second.

## Weights

StepFun's post ends with "Open weights are coming," with no date. As of Tuesday morning the newest models on StepFun's Hugging Face page were still the [Step 5 Preview weights](/posts/stepfun-step-5-preview-official-weights/), released under StepFun's own license. Until Step 5 weights appear, it is an API model.

## Why this matters

If you already call `step-5-preview`, switching the model ID gets you the newer model at the same price, plus two higher effort settings for hard agent tasks. Independent scoring places it as a low-cost long-context option rather than a top-tier model, so test it on your own tasks before moving work. If you need to self-host, the Preview weights remain the only official ones for now.
