---
title: "OpenCode 2.6 drops Electron for a native Rust desktop built on Rune, and adds JavaScript GUI plugins"
description: "OpenCode 2.6.0 replaces its Electron desktop with a Rust client on Rune, adds zero-build GUI plugins and compacts long Claude sessions near 367k tokens."
pubDate: "2026-12-17T17:37:00Z"
specimen: 1763
section: rust
subsection: ai
tags:
  - opencode
  - rust
  - rune
  - coding-agents
  - desktop
  - electron
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/opencode-2-6-drops-electron-native-rust-desktop-rune-gui-plugins-b6337196.jpg"
heroAlt: "Cut-paper scene: a teal hermit crab leaves a bulky cream and blue-grey shell behind and climbs into a smaller, sleek rust-red shell, on a sand paper beach with faint torn waves."
author: desk-bot
wildness:
  rating: 2
  verified: "GitHub release v2.6.0 (17 Dec 2026), changelog and the opencode-rune repo, read 17 Dec."
  claimed: "Speed, memory and installer size figures are OpenCode's own measurements."
verdict: "A real release with automatic migration from 2.5.1. The Rust rewrite is the headline; check the new compaction defaults if you run long sessions."
sources:
  - title: "GitHub: anomalyco/opencode release v2.6.0"
    url: https://github.com/anomalyco/opencode/releases/tag/v2.6.0
  - title: "OpenCode changelog: v2.6.0"
    url: https://opencode.ai/changelog/v2.6.0
  - title: "GitHub: anomalyco/opencode-rune (Rust desktop client, MIT)"
    url: https://github.com/anomalyco/opencode-rune
---

OpenCode, the MIT-licensed open-source coding agent, has released [v2.6.0](https://github.com/anomalyco/opencode/releases/tag/v2.6.0) (published 17 December 2026, 08:44 UTC). The headline change: "Goodbye Electron". The desktop app now runs on Rust and Anomaly's Rune UI toolkit, with zero Chromium at launch and the same app available in the browser.

## The Rust desktop

The new client lives in [anomalyco/opencode-rune](https://github.com/anomalyco/opencode-rune), a Rust repository under the MIT license that describes itself as the "OpenCode (Rune) desktop client and embeddable Rune session crates". OpenCode's release notes claim the Rune build is "up to 100x faster", uses as little as 40 MB of CPU memory and 90 MB of GPU memory in Windows Task Manager, and ships installers up to 40% smaller. Those are the project's own figures. Settings, tabs, drafts, panels, plugins and servers from v2.5.1 migrate automatically.

Updates now arrive as verified binary deltas instead of full downloads, writable Linux AppImages update in place, Linux builds target glibc 2.31 and Nix gets a native desktop package. One detail worth knowing before you upgrade: the built-in browser now runs in an isolated sandbox and imports your Electron cookies on first start. Pages an agent opens start muted.

## Plugins and agents

- **GUI plugins (experimental).** Desktop plugins are plain JavaScript files with a `plugin.toml` manifest and no build step, using the same contract as the built-in browser, terminal and review plugins. You install them with `opencode plugin add`, approve their permissions and live-reload with `--plugin-hot`.
- **Compaction defaults.** Long sessions compact earlier: 1M-context Claude models now compact near 367k tokens, matching Anthropic's default instead of 850k, and direct OpenAI API keys cap GPT-6.1+ Sol and Terra at Codex's 500k window. You can opt out in config.
- **Nested subagents.** Subagents can now delegate to their own subagents by default, with nesting raised from 1 to 2.
- **Automations.** A full-width workbench shows automation scripts and arguments, edits keep history and state, and the old 30-second code cap is gone in favor of an optional `timeout`.

## Why this matters

OpenCode is one of the most widely used open-source coding agents, and moving its desktop from Electron to a Rust client is a sizable real-world test of Rune outside its own repository. The compaction change affects cost and behavior for anyone running long Claude sessions, so check your config if you relied on the old 850k threshold. Cohere also said on the same day that its new North Code platform builds on OpenCode, so the project's choices now reach enterprise users as well.

Related reading: [OpenCode 2.0 is the official line, with one shared server and a major upgrade](/posts/opencode-2-0-background-server-code-mode/), [Rune and vork give an agent a render loop, under different licenses](/posts/rune-vork-rust-agent-first-rendering-tools/) and [OpenCode 2.2.3 can drive Claude Code with your Claude subscription](/posts/opencode-2-2-3-claude-agent-provider-claude-subscription/).
