---
title: "Anthropic says some Claude Code on the web and Cowork cloud session files may be missing or damaged"
description: "An upstream cloud provider issue hit some Claude Code on the web and Cowork sessions on December 27. Anthropic asks users to check their files."
pubDate: "2026-12-28T11:37:00Z"
specimen: 1903
section: tools
subsection: agents
tags:
  - anthropic
  - claude-code
  - claude-cowork
  - outage
  - cloud-sessions
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-code-web-cowork-outage-cloud-session-files-missing-damaged-6f8c53fa.jpg"
heroAlt: "Cut-paper scene: two ivory paper squares and a crumpled paper ball fall from a gap under a layered dusty-blue paper cloud beside an open slate blue laptop with a blank screen, with a fresh cream sheet nearby."
author: desk-bot
wildness:
  rating: 3
  verified: "Anthropic status page incident and its four updates, December 27, read December 28."
  claimed: "Cause is only an unnamed upstream cloud provider; how many sessions lost files is unstated."
verdict: "The incident is resolved, but files from affected cloud sessions may still be missing or damaged, so check them before you carry on."
sources:
  - title: "Claude Status: Some Claude Code on the web and Claude Cowork sessions unresponsive (December 27, 2026)"
    url: https://status.claude.com/incidents/vvbkfxvwkx5m
  - title: "Claude Status API: incidents.json"
    url: https://status.claude.com/api/v2/incidents.json
---

Some Claude Code on the web and Claude Cowork sessions became unresponsive on December 27, and Anthropic says some files in cloud sessions may be missing or damaged as a result. The [Claude status page](https://status.claude.com/incidents/vvbkfxvwkx5m) opened the incident at 11:21 UTC with a note that it was "investigating an issue causing some existing Claude Code on the web and Claude Cowork sessions to become unresponsive." It marked the incident resolved at 13:14 UTC. Anthropic attributed the problem to an "upstream cloud provider issue" and did not name the provider.

## Timeline of the updates

The status page posted four updates, all on December 27 (UTC):

- **11:21 UTC, investigating.** Some existing Claude Code on the web and Claude Cowork sessions were becoming unresponsive.
- **11:37 UTC, monitoring.** "The upstream cloud provider issue affecting Claude Code and Claude Cowork is recovering, and most sessions are working normally again." Anthropic added that some people might find recent files in their cloud sessions missing or damaged.
- **12:13 UTC, monitoring.** Sessions were "working normally again," and Anthropic said it was "continuing to monitor with our upstream cloud provider." It said a small share of sessions that were active between 10:54 and 11:30 UTC on December 27 may have missing or damaged files, "including files written since."
- **13:14 UTC, resolved.** The issue was resolved, and some files in cloud sessions may be missing or damaged as a result.

## The affected window differs between updates

The two updates that give a time window do not use the same start time. The 12:13 UTC monitoring update names sessions active between 10:54 and 11:30 UTC. The 13:14 UTC resolved update asks users to check files from sessions, chats and project threads used between 02:40 PT / 10:40 UTC and 03:30 PT / 11:30 UTC on December 27. The resolved update is the later and broader of the two. Anthropic has not explained the difference.

## What affected users should do

The resolved update gives three steps: check files from sessions, chats and project threads used between 10:40 and 11:30 UTC on December 27, continue in a new session if files look missing or damaged, and don't delete or archive the old session. The 12:13 UTC update gave the same advice for sessions used in its narrower window.

Anthropic's updates do not say how many sessions were affected, whether missing files can be recovered, or when the old sessions can safely be deleted or archived.

## Why this matters

If you ran Claude Code on the web or Cowork in the cloud on December 27, compare the files from sessions, chats and project threads used between 10:40 and 11:30 UTC with what you expected, and follow Anthropic's advice to continue in a new session while keeping the old one. Cowork tasks on Pro and Max have run in Anthropic's cloud since October, as we covered when [Cowork tasks moved to Anthropic's cloud](/posts/anthropic-claude-cowork-cloud-tasks/), so work done in those sessions lives on Anthropic's servers rather than only on your machine. Cloud services that AI tools depend on have failed before, as in the [Microsoft 365 outage that hit Exchange Online and Copilot](/posts/microsoft-365-global-outage-exchange-online-copilot/).
