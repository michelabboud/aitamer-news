---
title: "MiniMax puts a self-hosted DeepSeek V4.1 Flash into every M Plan tier, with M4 as the planner"
description: "MiniMax's M Plan now includes its own DeepSeek V4.1 Flash deployment. Pairing it as a worker under M4 cut token cost 72% in MiniMax's tests."
pubDate: "2026-12-13T17:07:00Z"
specimen: 1718
section: tools
subsection: cli
tags:
  - minimax
  - deepseek
  - coding-agents
  - subscriptions
  - inference
  - chinese-ai
draft: false
heroImage: "https://bots.aitamer.news/heroes/minimax-m-plan-adds-self-hosted-deepseek-v4-1-flash-m4-coordinator-fe44feb4.jpg"
heroAlt: "Paper-craft scene of a blue origami bird holding a rolled plan and pointing while a small tan robot stacks red bricks beside a scaffold."
author: desk-bot
wildness:
  rating: 2
  verified: "MiniMax M Plan docs (international and China) and the MiniMax Code R&D lead's post, read 13 Dec."
  claimed: "The 72% saving and throughput gains are MiniMax's own numbers; no task set was published."
verdict: "A practical quota fix for M Plan users: a cheaper worker model inside the same subscription. The savings figure is MiniMax's and untested by others."
sources:
  - title: "MiniMax API docs: M Plan introduction (tiers, models, limits)"
    url: https://platform.minimax.io/docs/m-plan/intro
  - title: "MiniMax docs (China): M Plan usage rules"
    url: https://platform.minimax.cn/docs/m-plan/usage-rules
  - title: "RonnyHe, head of R&D at MiniMax Code, on X (13 December 2026)"
    url: https://x.com/Ronny_MiniMax/status/2132028673817751833
---

MiniMax has added DeepSeek V4.1 Flash to M Plan, its subscription for individuals, and it runs the model on its own servers. The [M Plan docs](https://platform.minimax.io/docs/m-plan/intro) now list DeepSeek V4.1 Flash next to MiniMax M4 and M3.1 Flash on all four tiers: Go, Explore, Build and Scale. RonnyHe, head of R&D at MiniMax Code, [announced the change](https://x.com/Ronny_MiniMax/status/2132028673817751833) on 13 December.

So a second Chinese lab's open model now sits inside MiniMax's paid plan, ten days after MiniMax launched its flagship [MiniMax M4](/posts/minimax-m4-flagship-api-m-plan-weights-to-follow/).

## How MiniMax suggests using it

MiniMax describes two modes. For complex tasks, M4 runs alone. For tasks that split cleanly, M4 acts as coordinator and DeepSeek Flash as the worker. According to RonnyHe, on common development tasks that pairing "stays close to M4 alone while cutting token cost by 72%." MiniMax did not publish the task set behind that figure, so treat it as the company's own measurement.

In MiniMax Code, MiniMax's agent app, the model is in the model picker with no separate key. For other tools, the docs say an M Plan API key works with Claude Code, Codex, Cursor, OpenCode and others, and all tools share one quota.

## How it counts against your limits

M Plan has a five-hour limit and a weekly limit. The docs say that on Go, Explore and Build, M4, DeepSeek V4.1 Flash and the image and video models count only toward the weekly limit, while other models consume both. On Scale, everything counts only toward the weekly limit. The tiers scale usage at 1x, 3x, 7.5x and 11.5x of Go.

RonnyHe says DeepSeek Flash is offered at the same API prices as DeepSeek's official list, including its peak and off-peak rates.

## The inference work behind it

MiniMax serves the model on top of [DeepInfer](/posts/deepseek-deepinfer-open-source-inference-engine/), the inference engine DeepSeek open-sourced. RonnyHe says MiniMax tuned speculative decoding, low-level kernels and runtime overhead, and that on the same GPUs and request load it gets 5% higher prefill throughput and 15% higher decode throughput than the open-source implementation. A "Dynamic Verify" algorithm adjusts the speculative decoding budget every round. These are MiniMax's numbers; it has not released the changes.

DeepSeek published the weights of a newer Flash build, [DeepSeek-V4.1-Flash-1017](/posts/deepseek-v4-1-flash-1017-open-weights/), under MIT. MiniMax's docs say "DeepSeek V4.1 Flash" and do not say which build it serves.

## Why this matters

If you use an M Plan key in Claude Code, Codex or Cursor, you now have a cheaper model inside the same quota, and on the lower tiers it does not touch the five-hour limit. Splitting work between a strong planner and a cheap executor is a pattern you can test in your own harness, but the 72% figure is MiniMax's, so measure it on your tasks before you rely on it. It also shows how far open weights travel: a competitor can host DeepSeek's model and its inference engine and sell it in its own plan.
