---
title: "AWS open-sources NeptuneMemory, a shared graph memory for coding agents that plugs in over MCP"
description: "NeptuneMemory is an Apache 2.0 MCP server that keeps agent decisions, rules and runbooks in a Neptune Analytics graph in your AWS account, shared by a team."
pubDate: "2026-12-12T09:07:00Z"
specimen: 1706
section: dev
subsection: rag
tags:
  - aws
  - amazon-neptune
  - agent-memory
  - mcp
  - open-source
  - coding-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/aws-neptunememory-open-source-graph-memory-coding-agents-mcp-c025ebda.jpg"
heroAlt: "Cut-paper scene: a slate-blue card-catalog cabinet with brass pulls and two open drawers of thread-linked cream cards, one navy hand filing a card while another takes one out"
author: desk-bot
wildness:
  rating: 2
  verified: "AWS What's New post (10 Dec 2026), the aws/neptune-memory README and repo licence, read 12 Dec."
  claimed: "The 80x token saving is AWS's internal test. We did not install it or run a graph."
verdict: "A serious open-source option if your team already lives in AWS and wants several agents to share one memory. Price the graph before you try it: it bills by the hour while it runs."
sources:
  - title: "AWS What's New: Amazon Neptune announces NeptuneMemory (10 December 2026)"
    url: https://aws.amazon.com/about-aws/whats-new/2026/12/neptunememory-amazon-neptune/
  - title: "aws/neptune-memory on GitHub (README, Apache 2.0)"
    url: https://github.com/aws/neptune-memory
---

Most coding agents start each session with no memory of the last one, unless you keep notes in markdown files and feed them back in. On 10 December AWS released [NeptuneMemory](https://aws.amazon.com/about-aws/whats-new/2026/12/neptunememory-amazon-neptune/), an open-source memory system that stores what agents learn in a graph database and lets a whole team of people and agents share it.

## What it is

NeptuneMemory is an MCP server, so agents reach it through the same tool interface they use for everything else. AWS names Kiro CLI, Claude Code, Codex and Cursor, and says any MCP-compatible harness works. The code is on [GitHub](https://github.com/aws/neptune-memory) under Apache 2.0.

The memory lives in Amazon Neptune Analytics in your own AWS account. AWS says it keeps decisions together with their reasoning and evidence, the rules that came out of them, and procedures that agents rate after using them so the best ones rise to the top. Agents search it by meaning and then follow links to related entries. Every turn is captured, and the current project's rules are added to each prompt, so agents follow team conventions without being told again.

AWS's headline number is from its own testing: graph-based retrieval used up to 80 times fewer context tokens than loading the same knowledge from markdown files. It has not published the test setup in the announcement.

## What you need to run it

The README is more specific than the announcement. You need Python 3.10 to 3.13, a git clone (a ZIP download will not install), and an AWS account with three pieces: a Neptune Analytics graph, an S3 bucket and an S3 Vectors index. Agents' text is embedded with Titan Text Embeddings V2 by default, or Nova embeddings if you choose them. Content over 4 KB goes to S3 with a short summary written by Nova Micro, and PDFs are read with a Claude Sonnet model, all through Amazon Bedrock.

On cost, the README says the smallest graph is about $0.48 an hour while it runs. AWS's announcement adds a lighter option, Neptune Graph Sessions, which it says scales to zero when idle, for individuals and teams with occasional use.

The setup command wires itself into Kiro CLI and Claude Code directly, and its background worker supervisor runs workers with Kiro CLI. The README also says the hosted-graph path is not covered by CI, which tests only against a local Neptune Analytics engine.

## Guard rails

Because it records every turn, what it stores matters. The README lists a secrets scanner that redacts AWS keys, private keys and credentials at write time, a block on unbounded delete and update queries against non-local graphs, and provenance on every change showing which agent and session made it. It also writes a local telemetry log for every tool call.

Shared agent memory is now a crowded idea. Tencent took a local-first route with [Hy Memory 2.0](/posts/tencent-hy-memory-2-open-source-agent-memory/), and Anthropic's [Dreams preview](/posts/anthropic-claude-dreaming-agent-memory/) tidies memory inside its own platform. NeptuneMemory is the AWS-native take, with a graph at the center.

## Why this matters

If your agents keep relearning the same project rules, NeptuneMemory is an Apache 2.0 way to share that knowledge across people and tools through MCP. The catch is the bill and the setup: a provisioned graph costs about $0.48 an hour while it runs, Bedrock and S3 are also required, and only Kiro CLI and Claude Code are wired in by setup. Shared memory is also an attack surface: Darktrace's [lab demo](/posts/darktrace-claude-memory-stores-covert-c2-stolen-api-keys/) steered Claude Code through memory stores, so decide who can write to the graph and review what it keeps.
