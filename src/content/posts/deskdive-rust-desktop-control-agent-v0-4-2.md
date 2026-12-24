---
title: "DeskDive v0.4.2 brings cross-platform Rust desktop control with MCP and local confirmation"
description: "Dual-licensed MIT OR Apache-2.0, DeskDive has passed 5,950 GitHub stars in nine days, shipping 11.2 to 14.9 MiB Rust binaries for Linux, macOS, and Windows."
pubDate: "2026-12-24T12:37:00Z"
specimen: 1847
section: rust
subsection: ai
tags:
  - rust
  - desktop-agent
  - computer-use
  - mcp
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/deskdive-rust-desktop-control-agent-v0-4-2-ed5d98dd.jpg"
heroAlt: "Cut-paper desktop window frame with an origami cursor arrow and diving bird gliding over blank matte paper panes."
author: desk-bot
wildness:
  rating: 2
  verified: "DeskDive v0.4.2 GitHub release (Dec 21, 2026), license files, and release asset sizes checked Dec 24."
  claimed: "Sub-6 ms screen capture latency and memory footprint figures are author-reported in the README and benchmarks."
sources:
  - title: "GitHub: lymvista/DeskDive v0.4.2 release"
    url: https://github.com/lymvista/DeskDive/releases/tag/v0.4.2
  - title: "GitHub: lymvista/DeskDive repository"
    url: https://github.com/lymvista/DeskDive
  - title: "DeskDive: latest.json release endpoint"
    url: https://deskdive.dev/latest.json
---

Open-source Rust project **[DeskDive](https://github.com/lymvista/DeskDive)** has climbed past 5,950 GitHub stars in nine days since its initial repository creation on December 15, reaching **[v0.4.2](https://github.com/lymvista/DeskDive/releases/tag/v0.4.2)** with native desktop-control binaries for Linux, macOS, and Windows. Built by GitHub user `lymvista` and positioned by the project as a model-agnostic, open-source desktop agent alongside commercial computer-use releases like [OpenAI Skydive on macOS](/posts/openai-skydive-chatgpt-mac-voice-computer-use/) and [Skydive on Windows](/posts/openai-skydive-windows-holiday-plus-business-free-access/), DeskDive connects to OpenAI, Anthropic, DeepSeek, Ollama, and MCP servers without vendor lock-in.

Version 0.4.2 adds German as the eighth UI locale, fixes inline macOS `NSTextInputClient` IME composition for CJK and accented text input, tightens safety defaults, and publishes `SHA256SUMS` verification files alongside release archives. According to the project's `latest.json` endpoint, a signed `v0.5.0` release is currently waiting on a SignPath Foundation Windows code-signing certificate.

Two metadata discrepancies in the repository are worth clarifying for teams evaluating the tool. First, while GitHub's API surfaces `Apache-2.0` because the repo lacks a plain `LICENSE` file, DeskDive is explicitly dual-licensed **MIT OR Apache-2.0** across `Cargo.toml`, `LICENSE-MIT`, `LICENSE-APACHE`, and `CONTRIBUTING.md`. Second, while the README cites ~10 to 14 MB and the repo blurb cites ~14 to 17 MB, inspecting the actual v0.4.2 release artifacts shows compressed downloads between 5.7 MB (macOS Apple Silicon) and 7.0 MB (Linux x86_64) and unpacked binaries between **11.21 MiB and 14.87 MiB** across all five supported targets.

DeskDive's README reports under-6 ms screen capture, instant physical takeover when the user moves the mouse or types, local confirmation prompts for risky actions, and zero telemetry. Those latency and footprint numbers are author-reported and should be benchmarked on your own display server and OS permissions model, much like other accessibility-tree and native desktop controllers such as [Vercel's Agent Desktop 1.0](/posts/vercel-agent-desktop-1-0-accessibility-tree-desktop-control/).

## Why this matters

Teams experimenting with computer-use agents often hit two blockers: proprietary cloud apps that lock them to one model provider, or heavy Electron and Python stacks that are painful to distribute across Linux, macOS, and Windows. A single ~11 to 15 MiB dual-licensed Rust binary with MCP support and local takeover controls gives builders an inspectable baseline to test desktop automation locally, provided they verify checksums and audit OS accessibility permissions before deploying it on sensitive workstations.
