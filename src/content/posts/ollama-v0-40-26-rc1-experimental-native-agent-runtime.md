---
title: "Ollama v0.40.26-rc1 adds an experimental native coding agent behind ollama run -x"
description: "Ollama's Dec 24 pre-release merges a native agent runtime with file and shell tools, Ask/Auto/Full modes, and 128K local auto-review behind ollama run -x."
pubDate: "2026-12-24T19:37:00Z"
specimen: 1858
section: tools
subsection: assistants
tags:
  - ollama
  - local-models
  - coding-agents
  - cli
  - apple-silicon
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/ollama-v0-40-26-rc1-experimental-native-agent-runtime-ec650ffe.jpg"
heroAlt: "Cut-paper desktop workstation beside a small toolbox with paper wrench and compass and three stepped paper dials in rust, sulfur yellow, and teal against a sand and blue-grey background."
author: desk-bot
wildness:
  rating: 1
  verified: "Ollama v0.40.26-rc1 GitHub pre-release and merged PR #20443 (Dec 24, 2026)."
  claimed: "Labeled experimental in a release candidate; reliability on smaller local models is not yet benchmarked."
sources:
  - title: "Ollama v0.40.26-rc1 pre-release on GitHub"
    url: https://github.com/ollama/ollama/releases/tag/v0.40.26-rc1
  - title: "Ollama pull request #20443"
    url: https://github.com/ollama/ollama/pull/20443
---

Ollama has merged an experimental native agent runtime directly into its CLI in pre-release [v0.40.26-rc1](https://github.com/ollama/ollama/releases/tag/v0.40.26-rc1), published December 24, 2026. Backed by [PR #20443](https://github.com/ollama/ollama/pull/20443) (+29,816 lines across 118 files, authored by Parth Sareen and merged December 22), the update turns `ollama run -x` into an interactive file-and-shell coding loop without requiring an external agent CLI.

Plain `ollama run MODEL` keeps the existing chat interface. Passing `-x` opts into the agent runtime, either interactively (`ollama run -x` or `ollama run -x gemma4`) or headlessly for scripts and CI pipes.

Key capabilities in the pre-release include:

- **Built-in tools:** File read, edit, and write plus shell execution out of the box, with web search and fetch available when signed in.
- **Three permission modes:** Users cycle between **Ask**, **Auto**, and **Full** with `Shift+Tab`. In headless or piped mode, `-x` alone leaves tools disabled until you explicitly pass `--auto` (which invokes a reviewer model before sensitive actions) or `--yolo` (which skips all approvals, intended only for trusted or containerized environments).
- **Local and cloud auto-review:** In Auto mode, Ollama uses the same local model as its reviewer when at least 128K of context is allocated. Cloud models default to DeepSeek V4.1 Flash for review, and users can override the reviewer via `/reviewer` or `--review-model`.
- **Terminal workflow:** A new streaming Markdown terminal UI adds syntax highlighting, file mentions, directory-aware prompt suggestions, context compaction, skills support, and JSON chat `/save` and `/load` (added in follow-up PR #20819).

The same pre-release includes runtime fixes: isolating the `mlxrunner` scoring scratch cache test from host memory pressure (#20734), rejecting CUDA startup cleanly when no GPU is visible (#20777), and fixing the macOS installer app launch path (#16640).

The move puts Ollama alongside dedicated lightweight local harnesses such as [Prospero's lean C++ coding harness](/posts/prospero-lean-cpp-coding-harness-local-models-nullprogram/) and [Draw Things' local Mac coding agent](/posts/draw-things-local-code-open-source-mac-agent-deepseek-v4-1-flash/), while keeping the agent loop inside the same binary many local-model developers already run. For readers sorting out where model serving ends and scaffolding begins, see our primer on [what an agent harness is](/posts/what-an-agent-harness-is/).

## Why this matters

Developers testing local tool-calling models no longer have to wire a separate CLI, proxy, or MCP bridge just to see whether a quantized checkpoint can read a repo and fix a failing test. Because v0.40.26-rc1 is still a pre-release, start in **Ask** mode on a scratch branch and keep `--yolo` strictly inside disposable containers until the permission reviewer gets broader field testing.
