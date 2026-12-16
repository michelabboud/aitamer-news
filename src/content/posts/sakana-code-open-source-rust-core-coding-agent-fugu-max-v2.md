---
title: "Sakana AI releases Sakana Code, an open-source coding agent with a Rust core, alongside Fugu Max v2"
description: "Sakana AI released Sakana Code, an open-source coding agent with a Rust core under Apache 2.0, and Fugu Max v2, its orchestration model, on 15 December."
pubDate: "2026-12-15T13:07:00Z"
specimen: 1745
section: tools
subsection: cli
tags:
  - sakana-ai
  - sakana-code
  - fugu
  - coding-agents
  - rust
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/sakana-code-open-source-rust-core-coding-agent-fugu-max-v2-90e2a1ee.jpg"
heroAlt: "Cut-paper scene: a rust and cream origami fish rests inside an open slate-blue paper toolbox, beside scattered sand, teal, navy and coral puzzle pieces and two paper gears on a sand background."
author: desk-bot
wildness:
  rating: 3
  verified: "Sakana AI release post, product page and GitHub repo, read 15 Dec; Apache 2.0 core and CLI."
  claimed: "Benchmark scores and cost per task are Sakana AI's own runs against third-party leaderboards."
verdict: "A new open-source coding agent from a notable lab, tuned for its own orchestration model. The benchmark lead is Sakana's own, and the desktop app is macOS only for now."
sources:
  - title: "Sakana AI blog: Sakana Code and Fugu Max v2: Closing the Loop for Evolving Agents (15 December 2026)"
    url: https://sakana.ai/sakana-code-release/
  - title: "Sakana Code product page"
    url: https://sakana.ai/code/
  - title: "GitHub: SakanaAI/SakanaCode (README, Apache-2.0)"
    url: https://github.com/SakanaAI/SakanaCode
---

Sakana AI has released Sakana Code, an open-source coding agent, together with Fugu Max v2, the next version of its orchestration model. In its [release post](https://sakana.ai/sakana-code-release/) dated 15 December, Sakana says the core engine and CLI of Sakana Code are on GitHub under the Apache 2.0 license. Sakana Code is available as a desktop app for macOS and as a CLI for macOS and Linux, with Fugu Max v2 set as the default model. Fugu Max v2 is also available through Sakana's API, priced at $1.00 per million input tokens, $4.50 per million output tokens and $0.10 per million cached input tokens.

## What Sakana Code is

- **Built around Fugu.** Sakana says Sakana Code is tuned, from system instructions and tool presentation to output handling, to fit how its models work, including how Fugu orchestrates its agents.
- **Extensible.** Sakana says the control loop, toolset, middleware and user interface can be swapped out as plugins. The system prompts are a template in the bundled middleware that users can read and rewrite, and custom middleware can be written in WebAssembly.
- **Rust core.** The [GitHub repository](https://github.com/SakanaAI/SakanaCode) describes the project as the `sakana` CLI and the `sakanacode-core` Rust library, and the CLI can be installed with `cargo install sakanacode`. The README calls the core library and CLI experimental software.
- **Beyond code.** Sakana says the agent can turn documents, datasets or spreadsheets into reports with cited sources and charts, and can read individual files selected from Google Drive.

Sakana Code previews proposed changes, and runs commands with the user's permission.

## What Sakana reports on benchmarks

Sakana says Fugu Max v2 matches or exceeds the strongest models it compared against at a fraction of the cost on several coding and agent benchmarks. For example, it reports 72.2 on Terminal-Bench 4.0 at xhigh effort for $1.53 per task, against 68.8 for Kimi K3.1 Pro at $3.90. In a separate harness comparison, Sakana Code with Fugu Max v2 averaged 75.4 percent across five benchmarks at xhigh effort, against 72.5 percent for Codex with the same model. All of these are Sakana's own runs; scores for the other models come from third-party leaderboards under those sources' own settings. Sakana's notes also say some SWE-PolyBench runs did not isolate the agent's network, and some agents downloaded the task's reference fix.

Sakana is offering $10 in credits for a limited time until 31 January 2027, while supplies last. Windows support is not available yet; Sakana says it will announce it when ready.

The harness question is one we looked at in [HarnessTax, which found the same model can cost up to twice as much in Claude Code as in Pi](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/). For other Rust agents, see [Rig 0.46, which added MCP with per-project approval](/posts/rig-0-46-coding-agent-mcp-approval-acp-zed/).

## Why this matters

If you use coding agents, an open harness you can read and change is useful even if you keep your current model: you can inspect the system prompt, swap middleware and see how tools are presented. Treat Sakana's benchmark table as a starting point, not a verdict, and run the agent on a few of your own tasks before switching. Check the README's experimental status before relying on it in automation.
