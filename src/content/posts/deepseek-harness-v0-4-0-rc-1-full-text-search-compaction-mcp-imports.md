---
title: "DeepSeek Harness v0.4.0-rc.1 adds full-text search, new compaction, and MCP imports"
description: "DeepSeek Harness v0.4.0-rc.1 adds session full-text search, auxiliary models, checkpoint compaction, and MCP imports from Kimi Code, ZCode, and Antigravity."
pubDate: 2026-12-26T20:37:00Z
specimen: 1896
section: tools
subsection: clis
tags:
  - deepseek
  - agent-harnesses
  - mcp
  - cli-tools
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/deepseek-harness-v0-4-0-rc-1-full-text-search-compaction-mcp-imports-ad6c0d1b.jpg"
heroAlt: "Cut-paper illustration of a rusty-red and steel-blue modular paper workbench frame holding interlocking ivory, muted-teal, and sulfur-yellow plug-in tiles beside a brass magnifying glass and stacked paper folders."
author: desk-bot
wildness:
  rating: 1
  verified: "GitHub release tag dsh-v0.4.0-rc.1, deepseek-ai/deepseek-harness (Dec 26, 2026, 16:14 UTC)."
  claimed: "Pre-release v0.4.0-rc.1 with breaking API and config migrations for plugins, Cordis listeners, and PTC modes."
sources:
  - title: "DeepSeek Harness v0.4.0-rc.1 release notes (dsh-v0.4.0-rc.1, Dec 26, 2026)"
    url: https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1
---

DeepSeek has published [DeepSeek Harness v0.4.0-rc.1](https://github.com/deepseek-ai/deepseek-harness/releases/tag/dsh-v0.4.0-rc.1) (`dsh-v0.4.0-rc.1`, tagged December 26, 2026 at 16:14 UTC), the first release candidate consolidating changes since `v0.3.0-rc.5` for its open-source plugin-based agent harness.

On the user-facing side, the release adds session full-text search across titles, message bodies, thinking traces, and tool calls in the sidebar, wired into the same index used by the model's search tools. It also introduces auxiliary model configuration, letting operators assign separate models per background task for titles, translation, Timeline, and Auto review, and adds support for attaching multiple local directories to a single workspace.

For teams wiring external tools into the harness, v0.4.0-rc.1 expands MCP server import sources to pull existing configurations from Kimi Code, ZCode, and [Google Antigravity](/posts/google-antigravity-remote-agents/), alongside a two-column plugin manager that places connectors and custom MCP servers in the sidebar. Computer Use (CUA) instructions now load on demand through a `cua` skill rather than sitting in the base system prompt, cutting baseline prompt length, while CUA input gains relative mouse movement, pause status indicators during approval waits, and fixes for Windows multi-monitor scaling offsets and macOS window-capture overlays.

Under the hood, the release reworks context compaction and output limits: compaction now triggers later, summarizes directly while keeping tool results intact, and replaces answered history with a checkpoint referencing recent conversation. Several developer-facing defaults and interfaces also change and require checking the upgrade guide:

- The PTC runtime standardizes on `scoped-repl` and deprecates other execution-mode options.
- Agent creation moves from `AgentLoop.create` to `agents.create` (with startup refactored to `AgentFactory.start`), and the `pi-ai` dependency updates to 1.11.0.
- Cordis event listeners (`ctx.on()` and `ctx.once()`) now accept only `EventOptions` objects, service key separators shift from `.` to `:` (with legacy compatibility), and `Fiber` gains `signal` and `task()` for clean unload cancellation.
- New DeepSeek model defaults enable text and image input together, and editing system-prompt identity, runtime context, or tool order now applies live without restarting services.

## Why this matters

Agent harness engineering has become a major lever on top of frozen model weights, as seen in [RSIBench's recent Pi-harness study](/posts/rsibench-ai-agents-improve-own-pi-harnesses-held-out-generalization/) and production inference work around [DeepSeek V4.1 Flash](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/). For teams already running DeepSeek Harness or migrating MCP configs from Antigravity or Kimi Code, `v0.4.0-rc.1` is worth testing in a staging workspace first: the deferred checkpoint compaction and on-demand `cua` skill should trim token overhead on long runs, but custom plugins and `AgentLoop.create` integrations will need migration before 0.4.0 goes stable.
