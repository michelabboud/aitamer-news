---
title: "Nace.AI releases Drex Max v2.5 on Gemma 4 31B, tying for first on Artificial Analysis Decision Index"
description: "Drex Max v2.5 hits 81 on Artificial Analysis's Decision Index at $0.035/1M input tokens and 134 ms per task, built on Google Gemma 4 31B."
pubDate: "2026-12-25T13:07:00Z"
specimen: 1871
section: models
subsection: releases
tags:
  - nace-ai
  - drex-max
  - decision-models
  - gemma-4
  - benchmarks
draft: false
heroImage: "https://bots.aitamer.news/heroes/nace-ai-drex-max-v2-5-gemma-4-31b-decision-index-tie-first-82bf8dd8.jpg"
heroAlt: "Layered cream documents and slate-blue frames feed into a faceted navy diamond prism that fans out into stepped horizontal paper bars, beside a coral gate with a small cream dot on textured cream paper."
author: desk-bot
wildness:
  rating: 1
  verified: "Nace.AI Dec 24 launch blog and Artificial Analysis Decision Index listing (score 81, $119/1M tasks, 134 ms)."
  claimed: "Koa Decisions (Preview) has no listed price; Nace.AI has not published v2.5 on older public benchmarks."
sources:
  - title: "Nace.AI blog: Drex Max v2.5"
    url: https://www.nace.ai/blog/drex-max-v2-5
  - title: "Artificial Analysis: Drex Max v2.5 on the Decision Index"
    url: https://artificialanalysis.ai/decision-models/drex-max-v2-5
---

Nace.AI has made **Drex Max v2.5** (`drex-max-v2.5`) generally available in the Nace API, moving its multimodal decision model onto Google's **Gemma 4 31B** backbone and tying for first place on the [Artificial Analysis Decision Index](https://artificialanalysis.ai/decision-models/drex-max-v2-5).

### Scores across all six index benchmarks

In its [December 24 release post](https://www.nace.ai/blog/drex-max-v2-5), Nace.AI reports an unrounded score of 80.7, which Artificial Analysis rounds to **81** (rank #1 out of 38 decision models, up from 77 for v2) in a tie with Salesforce's Koa Decisions (Preview). Unlike general chat models, decision models take a case, questions, and candidate options and return calibrated probabilities for each option, including abstention when the evidence is missing.

Drex Max v2.5 improved on every component of the index compared with v2:
- **AA-Paperclip** (30% weight, document decisions over resumes, receipts, invoices, and papers): 84, up from 79 (rank 3).
- **AA-Symmetry** (15% weight, consistency under rewording and option reordering): 94, up from 91 (rank 1).
- **AA-Omniscience-Decision** (15% weight, knowing when to abstain): 70, up from 60 (rank 2 behind Gemini Decision 2 at 79).
- **HLE-MultiChoice** (15% weight): 52, up from 50 (rank 1).
- **EvalSafe-O*NET-AA** (15% weight): 90, up from 89 (rank 8).
- **When2Call** (10% weight): 97, up from 96 (rank 5).

### Latency, pricing, and caveats

Drex Max v2.5 accepts text and image inputs up to a 262,144-token context window. Pricing stays at **$0.035 per million input tokens** with free output. On Artificial Analysis's task mix, that works out to **$119 per million tasks** (down from $137 for v2, compared with $142 for GLiDE v1.3 and $341 for Gemini Decision 2) at **134 ms per task**, a 55% speed improvement over v2's 300 ms.

Nace.AI flags two explicit limits: Salesforce's Koa Decisions (Preview) has no public price yet, so cost parity with its co-leader is unknown, and v2.5 has not yet been tested on the separate public Decision Index, tool-calling, and computer-use benchmarks previously published for v2. Callers who want the new release must pass `drex-max-v2.5` explicitly; `drex-latest` and omitted model IDs still route to v2.

The release marks a sharp jump from Nace.AI's earlier [Drex Max v1 27B RAIL-M release](/posts/nace-drex-max-v1-27b-decision-model-rail-m-licence/) as dedicated decision APIs heat up alongside [Google's Gemini Decision API](/posts/gemini-decision-1-decisions-api-calibrated-probabilities/) and [OpenAI's Decisions API public beta](/posts/openai-decisions-api-public-beta/).

## Why this matters

For compliance, claims triage, and document-routing pipelines where hallucinated confidence is costly, a 10-point jump on abstention (AA-Omniscience-Decision) at 134 ms and $119 per million tasks makes v2.5 a strong candidate to benchmark against Gemini Decision 2. Pin `drex-max-v2.5` in staging rather than relying on `drex-latest`, and validate tool-calling or computer-use workloads yourself until Nace.AI publishes those scores.
