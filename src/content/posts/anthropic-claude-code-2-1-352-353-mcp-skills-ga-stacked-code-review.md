---
title: "Claude Code 2.1.352 and 2.1.353 make MCP skills GA and add stacked PR reviews"
description: "Anthropic's Claude Code 2.1.352 and 2.1.353 ship GA MCP skills, stacked /code-review, per-parameter MCP rules, and Opus 4.1 Bedrock retirement warnings."
pubDate: "2026-12-21T08:37:00Z"
specimen: 1798
section: dev
subsection: agents
tags:
  - anthropic
  - claude-code
  - mcp
  - coding-agents
  - cli
  - rust
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-code-2-1-352-353-mcp-skills-ga-stacked-code-review-1fae4d34.jpg"
heroAlt: "Cut-paper illustration of a fanned stack of layered blue and cream paper sheets bound by a rust band, next to a navy tray holding three geometric paper tiles."
author: desk-bot
wildness:
  rating: 1
  verified: "Official anthropics/claude-code CHANGELOG.md entries for v2.1.352 and v2.1.353."
  claimed: "Features and fixes come from Anthropic public changelog; no runtime benchmark was run."
sources:
  - title: "Claude Code CHANGELOG.md (anthropics/claude-code)"
    url: https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md
---

Anthropic has shipped **Claude Code 2.1.352 and 2.1.353**, bringing Skills served from Model Context Protocol (MCP) servers to general availability alongside stacked pull-request reviews, finer-grained MCP permission rules, and new headless orchestration output. Both releases are documented in the official [Claude Code CHANGELOG](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md).

## MCP skills GA and tighter enterprise controls

The headline addition in 2.1.353 is that **Skills from MCP servers are now generally available**, letting teams package reusable agent workflows directly inside MCP servers instead of distributing local prompt files. For plugin and mod authors, 2.1.353 also adds an `{ asApp: true }` option to `$.mcp.call`, allowing harness code to invoke MCP tools marked app-only (`_meta.ui.visibility: ["app"]`) while keeping those tools hidden from the model.

On the governance side, 2.1.352 introduces **per-parameter deny and ask rules** for MCP tools in settings files, such as `mcp__github__create_pull_request(repo:acme*)`. Organizations also gain a managed `pluginRedirects` setting to migrate developers from a third-party plugin to a vetted internal marketplace copy without wiping its enabled state or non-secret configuration. A follow-up fix in 2.1.353 prevents `forceRemoveDeletedPlugins` from deleting a plugin's settings and secrets before `pluginRedirects` can move it.

For teams running Claude Code in headless pipelines, 2.1.353 adds `earlier_results` to `claude -p --output-format json`, capturing answers from prior turns when background work triggers another turn. It also adds `OTEL_LOG_TOOL_NAMES` (2.1.352) to emit MCP, skill, and plugin names in OpenTelemetry events without logging tool inputs.

## Stacked code review, Rust SDK support, and Bedrock warnings

Developers working with stacked branches get `/code-review --stack` in 2.1.352, expanding on [Claude Code Review's earlier GA launch](/posts/claude-code-review-generally-available/). The flag reviews a branch together with the branches it is stacked on, grouping findings per branch and posting each comment to its own pull request when `--comment` is set. Multi-repo sessions also gain repository tabs in `/diff`.

Other practical updates across the two builds include:

- **Rust SDK support:** the `/claude-api` skill now uses the Anthropic SDK for Rust inside Rust projects instead of suggesting `cURL`.
- **Sandbox and diagnostics:** 2.1.352 adds `sandbox.network.allowLocalPorts` on macOS, while 2.1.353 fixes a 2.1.352 regression where an invalid managed `sandbox` value (such as `false`) forced the sandbox on and blocked all sites on macOS. `claude doctor` also gains warnings for conflicting managed sandbox settings and Chrome policy blocks, building on [Anthropic's recent sandbox hardening](/posts/claude-code-sandbox-hides-ssh-cloud-logins-auto-mode-hooks/).
- **Terminal polish and retirements:** fullscreen mode in Ghostty and kitty adds image thumbnails (disable with `CLAUDE_CODE_IMAGE_THUMBNAILS=0`), link hover tooltips, and hand pointers, plus a `ctrl+x d` shortcut to deny a blocked command or site. Finally, 2.1.353 adds retirement warnings for **Claude Opus 4.1**, which retires on AWS Bedrock on **January 8, 2027** (and retired on Vertex AI on September 14, 2026).

## Why this matters

If you skipped straight to 2.1.352 on macOS with managed sandbox settings, jump directly to 2.1.353 to pick up the sandbox regression fix and the `pluginRedirects` data-preservation patch. For platform teams managing coding-agent sprawl (a recurring cost we examined in [our look at coding-agent harness overhead](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/)), GA MCP skills combined with per-parameter MCP rules and `OTEL_LOG_TOOL_NAMES` give you a cleaner way to standardize and audit agent capabilities without handing the model blanket tool permissions.
