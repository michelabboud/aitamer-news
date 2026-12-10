---
title: "MiniMax Code report: eight harnesses on one model score within 4.3 points, but tokens per task vary nearly threefold"
description: "MiniMax ran its M4 model in eight harnesses on 230 tasks. Its open-source MiniMax Code nearly matched Claude Code using 57% fewer tokens, by MiniMax's own test."
pubDate: "2026-12-10T10:37:00Z"
specimen: 1682
section: tools
subsection: cli
tags:
  - minimax
  - coding-agents
  - agent-harness
  - claude-code
  - codex
  - opencode
  - benchmarks
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/minimax-code-report-eight-harnesses-same-model-token-gap-316e4189.jpg"
heroAlt: "Cut-paper scene: eight paper horses in a row, each in a differently coloured harness, above cream coin stacks of different heights"
author: desk-bot
wildness:
  rating: 4
  verified: "MiniMax Code technical report on arXiv (8 Dec 2026), GitHub README and release notes, read 10 Dec 2026."
  claimed: "All scores and token counts are MiniMax's own single run on its own task set."
verdict: "Read it as a second harness-cost study, not a win for one agent: on one model, the harness barely moved the score but changed token use by up to 2.8x. MiniMax Code and Codex sit close together."
sources:
  - title: "arXiv: MiniMax Code: Harness Engineering for Agent Efficiency (submitted 8 Dec 2026)"
    url: https://arxiv.org/abs/2612.13801
  - title: "GitHub: MiniMax-AI/minimax-code (README)"
    url: https://github.com/MiniMax-AI/minimax-code
  - title: "GitHub: MiniMax Code releases (v0.8.5, 7 Dec 2026)"
    url: https://github.com/MiniMax-AI/minimax-code/releases
---

MiniMax has published a [technical report](https://arxiv.org/abs/2612.13801) on MiniMax Code, its coding agent, which has been open source under the MIT licence since September. The headline claim is that MiniMax Code matches Claude Code's score while using 57% fewer tokens. The more useful finding is in the table behind it: run the same model inside eight different harnesses and the scores bunch together while token use spreads out.

## What MiniMax tested

MiniMax ran one checkpoint of its M4 model through eight harnesses, each on its default settings, over 230 tasks it picked from public suites. The tasks lean on the harness: software engineering, terminal work, computer use, cybersecurity, web search and multimodal work. It was a single run, scored by MiniMax.

| Harness | Score | Raw tokens per task |
|---|---|---|
| Claude Code 2.1.280 | 58.18% | 48.23M |
| oh-my-pi (omp) 18.2.7 | 57.64% | 23.82M |
| MiniMax Code 0.8.0 | 57.59% | 20.68M |
| OpenCode 1.18.32 | 56.96% | 25.70M |
| Codex 0.153.4 | 56.90% | 21.31M |
| DeepSeek Harness 0.2.0-rc.2 | 56.87% | 24.01M |
| pi 0.80.7 | 54.19% | 17.35M |
| Hermes Agent 0.18.2 | 53.89% | 23.62M |

The top six finish within 1.31 points of each other. MiniMax says the gap between MiniMax Code and each of the other five top-tier harnesses is within its 95% confidence intervals, so it does not claim to beat them on score. On tokens, MiniMax Code used 57.1% fewer than Claude Code, 19.6% fewer than OpenCode and only 3.0% fewer than Codex. Cache reads made up 94.5% to 97.7% of tokens in every harness; after weighting cached reads lower and output higher, MiniMax puts its saving against Claude Code at 55.1%.

## What is in the harness

MiniMax credits three kinds of saving. The main one for tokens is what it calls programmatic tool calling: instead of one tool call per turn, the model writes small JavaScript programs, run in a sandboxed QuickJS worker, that batch file reads, searches and fetches and return only compact results. MiniMax Code also uses compaction designed to keep cached prefixes intact, and a coordinator that hands work to cheaper models. The [README](https://github.com/MiniMax-AI/minimax-code) says it works with a MiniMax account or your own key over OpenAI, Anthropic and Gemini protocols, and ships a terminal app, a headless CLI for CI, TypeScript and Python SDKs and an editor server. The latest release is 0.8.5, from 7 December; the benchmark used 0.8.0.

## Caveats

These are MiniMax's numbers, on MiniMax's model and task set, from one run; no outside group has reproduced them. Each harness ran with its defaults on M4, MiniMax's own model. MiniMax also says it left out auxiliary calls to non-M4 models in some harnesses, which it argues makes its own lead conservative.

## Why this matters

This backs up the [HarnessTax study](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/) we covered yesterday, which found Claude Code cost up to 2.1 times as much as Pi on the same model with no clear gain in success. MiniMax's table shows the same pattern across eight harnesses: scores within 4.3 points, tokens per task varying 2.8 times. If you are choosing an agent, run two of them on the same model and a handful of your own tasks and compare tokens per accepted task, because [the harness](/posts/what-an-agent-harness-is/) decides how much context gets re-sent on every call.
