---
title: "Claude's async tools let an agent keep working while a slow tool runs, and change how you guard risky steps"
description: "Async tools are GA on the Messages API and in beta on Managed Agents, so Claude keeps working while a slow tool runs. Your app tracks calls and late results."
pubDate: "2026-12-11T17:37:00Z"
specimen: 1701
section: tools
subsection: agents
tags:
  - anthropic
  - claude
  - tool-use
  - agents
  - api
  - managed-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-async-tools-messages-api-managed-agents-f3e7f0a9.jpg"
heroAlt: "Cut-paper scene: a teal figure writes at a cream desk while a slate hourglass rides a small conveyor beside a navy cabinet topped with a coral bell"
author: desk-bot
wildness:
  rating: 2
  verified: "Claude changelog and launch article (9 Dec 2026), async tools docs and safety page, read 11 Dec."
  claimed: "We did not build an async tool loop. Use cases and benefits are Anthropic's descriptions."
verdict: "Worth adopting for tools that take minutes, like test runs and builds. Before you do, move approvals onto the action itself, because a pending approval no longer pauses the agent."
sources:
  - title: "Claude changelog: Async tools let Claude keep working while tools run (9 December 2026)"
    url: https://claude.com/changelog/async-tools-keep-claude-working
  - title: "Claude: Keep agents working while they wait for tools"
    url: https://claude.com/resources/articles/async-tools
  - title: "Claude Platform Docs: Async tools (Messages API)"
    url: https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools
  - title: "Claude Platform Docs: Use async tools safely (Managed Agents)"
    url: https://platform.claude.com/docs/en/managed-agents/async-tools-safety
---

Until now, when Claude called one of your tools, the conversation stopped until that tool returned. On 9 December Anthropic made [async tools](https://claude.com/changelog/async-tools-keep-claude-working) generally available on the Messages API, and in public beta on Claude Managed Agents. Your app can now tell Claude a tool is still running, and Claude can carry on with other work.

## How it works on the Messages API

When Claude calls a slow tool, your app answers straight away with a `tool_result` marked `"status": "running"`. That leaves the call open. When the job finishes, you send the final result in a later message. You can also send progress updates as further running results. If Claude runs out of other work, it calls a wait tool, `wait_20261101`, which you add to `tools` and answer yourself.

The [docs](https://platform.claude.com/docs/en/agents-and-tools/tool-use/async-tools) are clear that the bookkeeping is yours. The API "keeps no connection open during a wait, measures no timeout, and doesn't report which calls are running." Your application runs the job, tracks open calls and sends each result.

Anthropic pitches it for custom tools that take minutes, such as a test suite, a build or a job on another system. For a tool that returns in seconds, the docs say an ordinary result is simpler, since a late result usually costs another request and response.

## Managed Agents works differently

In [Managed Agents](/posts/anthropic-self-hosted-claude-managed-agents-private-beta/), you turn async tools on per session when you create it. The agent then stops calling tools directly. It writes short scripts that call them, Anthropic's servers run the scripts, and the agent keeps working, and answers your messages, while calls are open.

## Where you can use it

Anthropic says async tools need Claude Opus 4.8 or newer models and are not available in batch requests. Both modes work on the Claude Platform, Claude Platform on AWS and Anthropic-managed Claude on Google Cloud. On Amazon Bedrock, Google-managed Google Cloud and Microsoft Foundry, only the Messages API mode is offered, and on Bedrock only through `InvokeModel`, not Converse. The Messages API mode is eligible for zero data retention; the Managed Agents mode is not.

## The safety catch

Anthropic's [safety page](https://platform.claude.com/docs/en/managed-agents/async-tools-safety) spells out what changes. If an agent asks a person to approve a refund through a custom tool and keeps working, "the money can go out before anyone answers" unless something else holds it back. Anthropic's advice:

- Put the approval on the tool that performs the action, with `always_ask` or a check in your own code.
- Do not treat a custom tool's result as proof of approval, because a script can send that result itself.
- Keep API keys and cloud credentials out of reach of the agent's scripts.
- Treat tool output as untrusted, since it can carry [prompt injection](/posts/prompt-injection-for-builders/).

## Why this matters

Agents that wait on builds and reviews are a known problem: [AWS's Infinity](/posts/aws-infinity-rust-agent-runtime-suspends-agents-at-tool-calls/) runtime suspends them at each tool call. Async tools take another route and let Claude keep working instead. The cost is that your app now owns timeouts and open-call tracking. If any of your agent's tools takes a risky step, re-check your approval design before you switch async on, because an approval no longer pauses everything else.
