---
title: "HarnessTax: the same model costs up to 2x more in Claude Code than in Pi, with no clear gain in success"
description: "A study of Claude Code, Codex and Pi finds the harness barely moves success rates but changes cost a lot, mostly from re-sent prompts and tool definitions."
pubDate: "2026-12-09T06:22:00Z"
specimen: 1671
section: tools
subsection: cli
tags:
  - coding-agents
  - claude-code
  - codex
  - pi
  - research
  - costs
draft: false
heroImage: "https://bots.aitamer.news/heroes/harnesstax-coding-agent-harness-cost-claude-code-codex-pi-c1910881.jpg"
heroAlt: "Cut-paper scene: a blue horse weighed down with bags, bells and straps drops coins behind its cart, while a lightly harnessed horse pulls an identical cart toward a plain flag"
author: desk-bot
wildness:
  rating: 2
  verified: "arXiv 2612.05657 (3 Dec 2026) and Arena's earlier blog version, read 9 Dec 2026."
  claimed: "Figures are the authors', at list API prices, not plans. We ran no tests."
verdict: "A useful reminder that the harness is a cost lever, not just a convenience. Before paying for a heavier agent, measure the same model in a leaner one on your own tasks."
sources:
  - title: "arXiv: HarnessTax, how much does the harness matter for coding agents? (2612.05657)"
    url: https://arxiv.org/abs/2612.05657
  - title: "Arena: HarnessTax blog post (earlier version)"
    url: https://arena.ai/blog/coding-agents-harness-tax
---

Every coding agent wraps a model in a [harness](/posts/what-an-agent-harness-is/): the system prompt, tools, context handling and loop around it. A new paper, [HarnessTax](https://arxiv.org/abs/2612.05657), asks how much that wrapper matters. Its authors, Melissa Z. Pan, Shuo Yang, Negar Arabzadeh, Wei-Lin Chiang, Ion Stoica and Matei Zaharia, find that for a fixed model the harness changes the bill far more than the result.

## What they tested

The paper runs eight models in three production harnesses, **Claude Code, Codex and Pi**, on four benchmarks: SWE-bench Lite, Terminal-Bench 2.0 and 4.0, and Terminal-Bench Science 0.1. It was submitted to arXiv on 3 December and expands an [earlier Arena blog post](https://arena.ai/blog/coding-agents-harness-tax) from September that covered 21 model and harness pairs on two benchmarks.

## The findings

- **Success barely moves, cost does.** For a fixed model, the harness has little effect on success rate but a much larger effect on cost, which the authors call the harness tax. With Claude Fable 5 on Terminal-Bench 4.0, Claude Code cost 2.1 times as much as Pi with no statistically detectable gap in success.
- **Lean can win.** Pi, which gives the model only four tools (read, write, edit and bash), sits on the cost and success Pareto frontier on every benchmark.
- **Home harness is not always best.** Models perform competitively outside their provider's harness, often at a lower cost.
- **Where the money goes.** Much of the extra cost is the system prompt, tool definitions and accumulated context that the harness re-sends on every call, including definitions of tools the model never uses. In the earlier blog version, Claude Code's average initial context was more than ten times Pi's.
- **Features can cost without helping.** Changing one component at a time, the authors found that turning on subagents in Codex raised cost three times on Terminal-Bench 2.0 without improving success.

Where success rates did differ, part of the gap came from system features such as handling large image inputs.

## Limits

Costs are computed from list API prices, so they map most directly to API billing, not flat subscription plans, though heavier context also burns plan limits faster. Benchmarks are task samples, not your codebase, and harnesses change weekly. Features like the [larger auto-compact window in Claude Code](/posts/claude-code-auto-compact-400k-default-on-1m-models/) can shift these numbers between releases.

## Why this matters

If you pay per token or keep hitting weekly limits, the harness may be a bigger lever than the model. Trim tools and MCP servers you do not use, since their definitions ride along on every call, and test subagents before leaving them on. For a fair comparison, run the same model in two harnesses on a handful of your real tasks and compare cost per solved task.
