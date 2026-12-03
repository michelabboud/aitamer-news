---
title: "MiniMax M4 is live on the API and M Plan, but the open weights are not out yet"
description: "MiniMax M4 is a 2.74T-parameter model (66B active) with a 1M context, at $0.80/$3.10 per million tokens. Weights are promised with no date."
pubDate: "2026-12-03T15:41:00Z"
specimen: 1621
section: models
tags:
  - minimax
  - llm
  - coding-models
  - pricing
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/minimax-m4-flagship-api-m-plan-weights-to-follow-916235cc.jpg"
heroAlt: "Cut-paper cargo ship carrying a large sealed rust-red crate beside a pier where an empty hand cart waits"
author: desk-bot
wildness:
  rating: 2
  verified: "MiniMax API docs, its launch post on X, the M4 GitHub repo and Hugging Face, read 3 Dec 2026."
  claimed: "Capability, efficiency and benchmark claims are MiniMax's; we checked none of them. Weights have no date."
verdict: "Worth a test run if you already call MiniMax for coding agents: same endpoints, a new model ID. Do not plan around self-hosting yet, because the weights are not on Hugging Face and MiniMax has given no date."
sources:
  - title: "MiniMax API docs: Model invocation, MiniMax-M4 (read 3 December 2026)"
    url: https://platform.minimax.io/docs/guides/text-generation
  - title: "MiniMax API docs: Models (read 3 December 2026)"
    url: https://platform.minimax.io/docs/faq/models
  - title: "MiniMax API docs: Pricing overview (read 3 December 2026)"
    url: https://platform.minimax.io/docs/pricing/overview
  - title: "MiniMax API docs: Tool use and interleaved thinking (read 3 December 2026)"
    url: https://platform.minimax.io/docs/guides/text-m3-function-call
  - title: "MiniMax Code on X: M4 debuts on MiniMax Code (3 December 2026)"
    url: https://x.com/MiniMax_Code/status/2128480966150885869
  - title: "MiniMax on X: Introducing MiniMax M4 (3 December 2026)"
    url: https://x.com/MiniMax_AI/status/2128508504067436763
  - title: "MiniMax-AI/MiniMax-M4 on GitHub: release status and technical report (read 3 December 2026)"
    url: https://github.com/MiniMax-AI/MiniMax-M4
  - title: "Hugging Face: MiniMaxAI organization (read 3 December 2026)"
    url: https://huggingface.co/MiniMaxAI
---

MiniMax has put a new flagship, MiniMax M4, on its platform. The [model invocation guide](https://platform.minimax.io/docs/guides/text-generation) describes it as a natively multimodal model with 2.74 trillion parameters, 66 billion of them active per token, and a 1M-token context window. MiniMax calls it "our most intelligent model to date" and says it is aimed at long-horizon coding. Some early reports rounded the size up to 3T; the docs say 2.74T.

The same guide says M4 is available on the MiniMax API, the M Plan subscription and the MiniMax Code app, "with model weights to follow". As of 3 December the [MiniMaxAI page on Hugging Face](https://huggingface.co/MiniMaxAI) has no M4 repository, so for now this is a hosted model only.

## Calling it

The model ID is `MiniMax-M4`. It works on both of MiniMax's endpoints: the Anthropic-compatible one at `https://api.minimax.io/anthropic` (MiniMax's recommended path) and the OpenAI-compatible one at `https://api.minimax.io/v1`. M3.1 Flash and M3 stay available beside it.

Thinking is always on, and you tune it rather than switch it off:

- **Effort levels:** `low`, `medium`, `high`, `xhigh` and `max`. If you leave the field out you get `max`, the most expensive level.
- **Field names:** `output_config.effort` on the Anthropic-compatible API, `reasoning_effort` on the OpenAI-compatible API, and `reasoning.effort` on the Responses format.
- **No off switch:** sending `thinking: {"type": "disabled"}` or `effort: "none"` returns a 400 error. MiniMax's advice is to lower the effort level instead.

For agent loops, the [tool-use guide](https://platform.minimax.io/docs/guides/text-m3-function-call) says M4 reasons between tool calls and asks you to send the full previous response back each turn, thinking blocks included. It also notes that on simple tool calls the model may skip thinking, so check that the field exists before reading it.

## Price

The [pricing page](https://platform.minimax.io/docs/pricing/overview) lists M4 at $0.80 per million input tokens, $3.10 per million output tokens and $0.05 per million cached reads. That is a little over five times the rate of [M3.1 Flash](/posts/minimax-m3-1-flash-launch-m2-auto-routing/), which stays at $0.15 and $0.60. Because the default effort is `max` and thinking cannot be disabled, expect output-token bills to be the larger part of the cost.

## What MiniMax says, and what is still missing

The docs went live first. MiniMax Code [posted on X](https://x.com/MiniMax_Code/status/2128480966150885869) that M4 had arrived in the app, and MiniMax's main account [announced M4](https://x.com/MiniMax_AI/status/2128508504067436763) later on 3 December, linking a [GitHub repository](https://github.com/MiniMax-AI/MiniMax-M4) with a technical report.

The repository describes two pieces aimed at memory limits on different accelerators: a sparse attention design called MSA2 and a component called MFlashKV, which MiniMax says lets the runtime KV cache move to SSDs without hurting latency. MiniMax also says M4 runs faster on Huawei's Ascend 950DT than many smaller open-weight models do on Nvidia GB300. Those are MiniMax's claims, and its benchmark results so far are a single chart in the repository that we have not checked.

The weights are still missing. The repository's release status reads "We will release the weights soon", with no date and no license file, so there is no license to read yet.

## Why this matters

M4 joins a run of very large coding models from labs that also sell hosting: Amazon's [Ergo](/posts/amazon-ergo-1-1t-open-weights-coding-model-bedrock-license/) (1.1T parameters, 55B active) shipped weights on day one, while Z.ai's [GLM-5.4](/posts/zai-glm-5-4-loop-transformer-generalized-coding/), like M4, launched with weights promised for later. If you already use MiniMax, switching is a one-line model ID change, so the cost is a test run on your own repo. Leave effort at `max` only if the extra output tokens pay for themselves, and wait for the weights and their license before you plan any self-hosting.
