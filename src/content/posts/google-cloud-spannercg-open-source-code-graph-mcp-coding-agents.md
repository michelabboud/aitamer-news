---
title: "Google Cloud open-sources SpannerCG to cut coding agent token costs with shared code graphs"
description: "Google Cloud released SpannerCG, an MIT-licensed code-graph indexer and MCP server on Spanner that cuts coding agent tokens by up to 50% in Google tests."
pubDate: "2026-12-20T16:00:00Z"
specimen: 1793
section: dev
subsection: agents
tags:
  - google-cloud
  - spanner
  - spannercg
  - mcp
  - coding-agents
  - code-graph
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-cloud-spannercg-open-source-code-graph-mcp-coding-agents-ac13424f.jpg"
heroAlt: "Cut-paper collage of folded indigo, cream, and yellow polyhedral nodes linked by thin twine across an origami map beside a paper compass and stacked cards."
author: desk-bot
wildness:
  rating: 1
  verified: "Google Cloud Blog (Dec 18, 2026), cloudspannerecosystem/spannercg README, and npm v0.1.19."
  claimed: "Up to 50% token and 65% tool-call cuts are from Google internal A/B tests; no 3rd-party evals yet."
sources:
  - title: "Google Cloud Blog: Cut AI coding agent token costs with code graphs on Spanner"
    url: https://cloud.google.com/blog/products/databases/cut-ai-coding-agent-token-costs-with-code-graphs-on-spanner
  - title: "cloudspannerecosystem/spannercg on GitHub"
    url: https://github.com/cloudspannerecosystem/spannercg
  - title: "@google-cloud/spannercg on npm"
    url: https://www.npmjs.com/package/@google-cloud/spannercg
---

Google Cloud has open-sourced [SpannerCG](https://github.com/cloudspannerecosystem/spannercg), a code-graph indexer and Model Context Protocol (MCP) server backed by Spanner Graph, aimed at stopping AI coding agents from burning most of their context window on repeated file scans.

Announced on December 18, 2026 by Google Cloud engineers Charlie Qian and Piyush Mathur on the [Google Cloud Blog](https://cloud.google.com/blog/products/databases/cut-ai-coding-agent-token-costs-with-code-graphs-on-spanner), SpannerCG is distributed under the MIT license and published on npm as [`@google-cloud/spannercg`](https://www.npmjs.com/package/@google-cloud/spannercg) (version 0.1.19). The repository notes that it is derived from Colby Mchenry's MIT-licensed CodeGraph project.

### How the shared code graph works

In large multi-service codebases, coding agents often spend 40% to 60% of their turns running `grep`, `find`, and full-file reads just to trace callers and dependencies. Because coding sessions are stateful, raw files loaded early in a task are re-sent on every subsequent turn.

SpannerCG shifts that discovery work into CI/CD. Platform teams index repositories once and keep the graph fresh on pull-request merges with `spannercg sync`, storing syntax structures, symbol definitions, call paths, and cross-repository dependencies inside a customer-managed Google Cloud Spanner instance. Source files stay inside the team's own perimeter, governed by existing CMEK and regional residency settings. Engineers who want a single-machine setup without Cloud Spanner can also run it locally against Spanner Omni.

Once indexed, agents connect over MCP (including Claude Code, OpenAI Codex, and [Google Antigravity](/posts/google-antigravity-remote-agents/)) to fetch exact code slices, caller chains, and blast-radius impact paths without checking out every microservice locally. The approach sits alongside other efforts to curb agent file-scan overhead, from local Rust search tools like [zvec-grep](/posts/zvec-grep-0-3-rust-rewrite-agent-local-search/) to read-only filesystem interfaces such as [OpenAI's mcpfs](/posts/openai-mcpfs-mcp-servers-as-read-only-filesystem/).

### Language support and reported savings

According to the project README, SpannerCG extracts cross-file graphs across 35 languages, including TypeScript, JavaScript, Python, Go, Rust, Java, C#, C/C++, Swift, Kotlin, Terraform/OpenTofu, and Astro. Teams can pass `--scip` compiler artifacts for compiler-verified resolution across TypeScript/JavaScript, Python, Java, Kotlin, C#, Go, Rust, Ruby, and C/C++, while other languages fall back to best-effort reference resolution.

In Google's internal A/B tests comparing standard agent file search against SpannerCG on open-source repositories, Google reported up to 50% fewer tokens and up to 65% fewer tool calls. Google notes that actual savings vary with codebase structure, language, model reasoning effort, and agent harness limits.

## Why this matters

Teams running Claude Code, Codex, or Antigravity across multi-repo services can now test a shared, MIT-licensed code graph without handing source files to a third-party SaaS indexer. Start by trying local Spanner Omni or a single staging repo with `--scip` artifacts in CI before committing to a production Cloud Spanner instance, and measure your own token drop against Google's internal 50% ceiling.
