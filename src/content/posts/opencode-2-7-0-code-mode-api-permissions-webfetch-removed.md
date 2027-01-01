---
title: "OpenCode 2.7.0 moves web fetching into Code Mode and adds an API permission"
description: "OpenCode 2.7.0 removes the standalone webfetch tool, adds opencode_api permissions, and makes several previously experimental features permanent."
pubDate: "2026-12-29T11:37:00Z"
specimen: 1915
section: tools
subsection: cli
tags:
  - opencode
  - coding-agents
  - cli
  - permissions
draft: false
heroImage: "https://bots.aitamer.news/heroes/opencode-2-7-0-code-mode-api-permissions-webfetch-removed-afed7c4a.jpg"
heroAlt: "Cut-paper scene: a muted teal paper hand passing a rolled ivory paper letter through a small gate in a slate blue paper cabinet, beside a coral paper key."
author: desk-bot
wildness:
  rating: 2
  verified: "Official OpenCode v2.7.0 release notes on GitHub, read December 29, 2026."
  claimed: "Feature and upgrade details come from OpenCode; we did not test the release."
verdict: "OpenCode 2.7.0 changes how agents fetch web pages and call OpenCode's own API, so teams with custom agents should review permissions before upgrading."
sources:
  - title: "OpenCode v2.7.0 release notes on GitHub (December 29, 2026)"
    url: https://github.com/anomalyco/opencode/releases/tag/v2.7.0
---
OpenCode published version 2.7.0 on December 29, 2026, at 08:51 UTC (10:51 IST). The [release notes on GitHub](https://github.com/anomalyco/opencode/releases/tag/v2.7.0) describe changes to Code Mode, new permission rules, and several experimental features that are now always enabled. Code Mode arrived with [OpenCode 2.0](/posts/opencode-2-0-background-server-code-mode/).

## Web fetching and API calls in Code Mode

OpenCode removed its standalone `webfetch` tool. Web fetching now uses `fetch()` inside Code Mode and is still controlled by the `webfetch` permission. The built-in `explore` agent now allows `execute` by default. The release notes say custom agents that deny `execute` need to allow it to fetch URLs directly.

Scripts in Code Mode can also call allowlisted OpenCode API routes using `fetch("opencode:///api/...")`. A new `opencode_api` permission controls these requests, replacing the use of `shell` rules for `opencode api`. The built-in `plan` agent denies `opencode_api` by default. Requests targeting other directories check `external_directory`, and saved approvals match the specific route pattern. OpenCode tells users to add an `opencode_api` rule if they restrict `shell` or run locked-down custom agents.

## Subagents, config flags and project IDs

Subagents now wait for their background work before reporting. Setting `persistent: true` keeps servers running, and compaction checkpoints retain subagents and active jobs. Interrupting a session stops background compaction.

Five features are now always on: `subagent_join`, `codemode_shell_timeout`, `opencode_api`, `compaction_jobs` and `litellm_gateways`. The `no_project` flag was replaced by the experimental Desktop Home folder setting. Leftover experimental flag entries in configuration files are ignored, so setting one to `false` no longer opts out. Code Mode shell commands default to a 10-minute timeout, which users can disable by passing `0`.

Repositories with mixed-case remotes on major hosts, or with userless SCP remotes, now share one project ID. OpenCode says sessions, automations, saved permissions and local artifacts move automatically.

## Other changes

Users can connect multiple named LiteLLM gateways, each with its own sign-in and model catalog. The `opencode api` command no longer appends a trailing newline when its output is not a terminal, and custom provider or model headers now override default auth and content-type headers.

The Desktop and Web clients also get performance changes. On Desktop, Markdown tables are cleaner, and the app falls back automatically to the CPU renderer after repeated GPU launch crashes. The release removes the experimental SDK endpoint `client.experimental.location.scratch`. The previous [OpenCode 2.6 release](/posts/opencode-2-6-drops-electron-native-rust-desktop-rune-gui-plugins/) moved the desktop app to a native Rust client.

## Why this matters

Teams that run OpenCode with custom agents should check their permission and experimental configuration settings when upgrading to 2.7.0, because web fetching, API access and several feature flags now behave differently. In particular, a locked-down setup needs an explicit `opencode_api` rule if the team wants to control the new API route from Code Mode. The changes in the release notes affect scripts that depended on the removed tools as well, including SDK code using the removed scratch endpoint.
