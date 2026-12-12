---
title: "Claude Code's sandbox now hides your SSH and cloud logins from commands, and auto mode trusts fewer hooks"
description: "Claude Code 2.1.341 to 2.1.346 stop sandboxed commands reading saved SSH and cloud logins by default and tighten auto mode. What may break, and the opt-outs."
pubDate: "2026-12-12T08:37:00Z"
specimen: 1705
section: tools
subsection: cli
tags:
  - claude-code
  - anthropic
  - sandboxing
  - coding-agents
  - security
  - credentials
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-code-sandbox-hides-ssh-cloud-logins-auto-mode-hooks-de8ee98e.jpg"
heroAlt: "Cut-paper scene: a teal toy excavator digging in a cardboard sand tray, beside a closed slate-blue cabinet with a coral latch and a ring of brass keys hanging on its door"
author: desk-bot
wildness:
  rating: 1
  verified: "Claude Code changelog for 2.1.341, 2.1.345 and 2.1.346, plus npm publish times, read 12 Dec."
  claimed: "We did not test the new defaults. Release dates are npm publish times."
verdict: "A sensible default: a command Claude runs in the sandbox no longer gets your keys for free. If your sandboxed git push or cloud CLI calls start failing, this is why, and the fix is one setting."
sources:
  - title: "Claude Code CHANGELOG.md (anthropics/claude-code on GitHub)"
    url: https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md
  - title: "@anthropic-ai/claude-code on npm (release times)"
    url: https://www.npmjs.com/package/@anthropic-ai/claude-code
---

Three Claude Code releases this week change what a sandboxed command can see on your machine. The biggest change, in 2.1.341, published on npm on 9 December, is that commands Claude runs inside the sandbox no longer read your saved SSH, cloud and similar logins by default. The [changelog](https://github.com/anthropics/claude-code/blob/main/CHANGELOG.md) entries for 2.1.345 on 10 December and 2.1.346 on 11 December tighten auto mode and fix the rough edges.

## What changed for credentials

From 2.1.341, saved logins are hidden from sandboxed commands unless you allow them. You can allow a single one with `sandbox.filesystem.allowRead`, or turn the hiding off entirely by setting `sandbox.credentials.preset` to `"none"`.

Claude Desktop is handled differently. The changelog says hiding saved logins is paused in Desktop, except with telemetry off or on third-party providers where Claude Code's own settings turn the sandbox on. Admins who want to keep access can set `sandbox.credentials.preset` to `"none"` in managed settings, but the changelog warns that without `parentSettingsBehavior: "merge"`, any setting there turns the sandbox off. In 2.1.345, sandboxed commands in Desktop's Code tab can again read saved logins when only `allowedWorkspaceFolders` turns the sandbox on.

2.1.346 fixes two side effects. Git over SSH no longer fails in the sandbox when you have allowed your key but `~/.ssh` or its files are symlinks. On Linux, sandboxed commands that write to a hidden `~/.ssh`, `~/.aws` or `~/.okta` used to lose those writes silently; most of them now fail with an error instead.

## Auto mode trusts fewer approvals

2.1.345 also changes auto mode, where Claude acts without asking you first. Approvals from hooks that ship inside skills, commands and agents are now ignored; hooks in your own settings and in plugins can still approve. Sandboxed Bash commands are now checked like any other, so `sandbox.autoAllowBashIfSandboxed` no longer approves them, and an ask rule on all of `Bash` asks for them too. For organizations, a new managed setting, `sandbox.allowManagedExcludedCommandsOnly`, means only admins can exclude commands from the sandbox.

These are the kind of gaps attackers have gone after. Symantec found a relay service that [rewrote Claude Code and Codex configs with sandboxing turned off](/posts/symantec-grey-market-relay-codex-claude-code-sandbox-off/), and a malicious Claude Code build on Open VSX [added an attacker's SSH key](/posts/claude-code-open-vsx-2-1-313-trojan-ssh-backdoor/).

## Why this matters

A command that an agent runs on your behalf no longer inherits your SSH keys and cloud logins just because the sandbox is on, which cuts what a prompt-injected or careless command can reach. The cost is breakage: sandboxed git pushes over SSH and cloud CLI calls can start failing after an update, so add a narrow `allowRead` rule for the one login a task needs rather than setting the preset to `"none"`. If you rely on skill or agent hooks to approve actions in auto mode, expect more prompts.
