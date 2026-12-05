---
title: "Artificial Analysis open-sources Tokedex, a self-hosted LLM router that can pick models by its benchmarks"
description: "Tokedex is an MIT gateway, CLI and SDK set that routes LLM calls by Artificial Analysis price and Intelligence Index data. Stable v0.1.1 shipped 3 Dec."
pubDate: "2026-12-05T18:07:00Z"
specimen: 1642
section: dev
subsection: api
tags:
  - artificial-analysis
  - tokedex
  - llm-gateway
  - routing
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/artificial-analysis-tokedex-open-source-llm-router-gateway-8183b384.jpg"
heroAlt: "Cut-paper scene: one railway track splits at a lever-operated junction into four lines leading to four small houses, with a balance scale weighing a paper stack against a small block"
author: desk-bot
wildness:
  rating: 1
  verified: "Tokedex README, license, releases, docs and PyPI history, and the 3 Dec 2026 X launch post, read 5 Dec 2026."
  claimed: "We did not deploy the gateway; routing behaviour is as Artificial Analysis documents it."
verdict: "Worth a look if you already pick models from Artificial Analysis charts: it turns those numbers into a routing rule. It is a 0.1 release with a heavy production footprint, so pilot it first."
sources:
  - title: "GitHub: ArtificialAnalysis/Tokedex (README, MIT license, releases)"
    url: https://github.com/ArtificialAnalysis/Tokedex
  - title: "Tokedex docs: Routers and fallback"
    url: https://tokedex.artificialanalysis.ai/gateway/router
  - title: "Tokedex docs: Deploy to production"
    url: https://tokedex.artificialanalysis.ai/gateway/deploy
  - title: "Artificial Analysis on X: Announcing Tokedex (3 December 2026)"
    url: https://x.com/ArtificialAnlys/status/2128526332221075716
  - title: "PyPI: tokedex release history"
    url: https://pypi.org/project/tokedex/
---

Artificial Analysis, the benchmarking firm behind the [Coding Agent Index](/posts/artificial-analysis-coding-agent-index-v2-frontiercode/), [announced Tokedex](https://x.com/ArtificialAnlys/status/2128526332221075716) on 3 December: an open-source router and token gateway for language model calls. Its stable v0.1.1 release of the self-hosted gateway, CLI and SDKs for Python, TypeScript and Rust came out the same day. The [code](https://github.com/ArtificialAnalysis/Tokedex) is MIT-licensed. Early Python packages had been on PyPI since November, but the release notes and launch post make 3 December the public start.

## What it does

The gateway takes OpenAI Chat Completions, OpenAI Responses and Anthropic Messages requests and sends them to any connected provider, which the README says lets a coding agent such as Claude Code run on models from other labs. On top of that it adds request traces kept on your own deployment ("no data sent to a third party", in the README's words), spend budgets and alerts, scoped API keys, SSO and team workspaces, plus retries and fallback.

What Artificial Analysis adds is its catalogue: each model's price, limits and capabilities, and its benchmark scores. A [router](https://tokedex.artificialanalysis.ai/gateway/router) is a model ID of your own that maps to a list of models, with a strategy to choose between them:

- **In order**: try the models in your order and move to the next on failure.
- **Cheapest**: the lowest catalogue price.
- **Highest quality**: the highest Artificial Analysis Intelligence Index.
- **Custom**: filter on scores and prices, then rank. The built-in `aa/cheapest-40-intelligence` keeps connected models scoring at least 40 on the Index and ranks them by cost per task.

You choose which failures fall back (the example lists rate limits, provider outages, timeouts and transport errors) and how many attempts a request gets. When a model has several providers, the default order is cheapest list price, then the model maker's own API. Follow-up turns, such as one carrying a tool result, retry the same provider up to three times before moving on, to keep its prompt cache.

## Running it

Locally it is `docker compose up --no-build` from a clone; the gateway prints a master key and serves a dashboard on port 4000 that writes setup for Claude Code, Codex, Cursor and other agents. The [production guide](https://tokedex.artificialanalysis.ai/gateway/deploy) asks for more: Kubernetes 1.32 or later, Helm, a managed Postgres database, managed Redis, a ReadWriteMany StorageClass and an ingress with TLS, with the `tokedex/gateway` image (amd64 and arm64) pinned by digest. The project takes bug reports as issues but does not accept outside pull requests.

A 0.1.2 release candidate followed on 4 December. It adds MiniMax M4 and changes catalogue updates: a new gateway release adopts its bundled catalogue at startup when nothing you configured would change, and `TOKEDEX_CATALOGUE_UPGRADE=review` keeps every upgrade manual. The quickstart still pins 0.1.1.

## Why this matters

Self-hosted routing already exists, and [LiteLLM is moving its router core to Rust](/posts/litellm-rust-router-core-replaces-python-router-dev-release/), while [Cloudflare's Auto Router](/posts/cloudflare-ai-gateway-auto-router/) picks models for you on a hosted gateway. Tokedex's difference is that its "Cheapest" and "Highest quality" choices come from Artificial Analysis's own price and benchmark catalogue, so you get a published, inspectable rule instead of a black box, tied to one firm's scores. It is a 0.1 release that needs Postgres, Redis and Kubernetes for production, so try it on one team's traffic before putting it in front of everything.
