---
title: "Subquadratic's SubQ Savant 1.4 reads 4M tokens in one request, at $0.10 in and $0.50 out"
description: "SubQ Savant 1.4 is a preview reasoning model with a 4M-token window on sparse attention, priced the same at any prompt length. Also on Vercel AI Gateway."
pubDate: "2026-12-03T17:07:00Z"
specimen: 1623
section: models
tags:
  - subquadratic
  - subq
  - long-context
  - sparse-attention
  - llm
  - pricing
draft: false
heroImage: "https://bots.aitamer.news/heroes/subquadratic-subq-savant-1-4-4m-token-context-preview-7c85ae1d.jpg"
heroAlt: "Long cut-paper scroll with a red thread running along it to a magnifying glass, over layered blue paper hills"
author: desk-bot
wildness:
  rating: 3
  verified: "Subquadratic's launch post, SubQ API docs and Vercel's changelog, read 3 Dec 2026."
  claimed: "Benchmarks, latency, FLOP savings and the Sonnet comparison are Subquadratic's. We ran nothing."
verdict: "Worth a test if you chunk large repos or document sets only because they will not fit. It is a preview from a young company, so check the limits, the fixed temperature and the data retention terms before you send it anything sensitive."
sources:
  - title: "Subquadratic: Introducing SubQ Savant, an Ultra-Long Context Reasoning Model (2 December 2026)"
    url: https://subq.ai/introducing-subq-savant
  - title: "SubQ docs: Models and pricing (read 3 December 2026)"
    url: https://docs.subq.ai/using-the-api/models/
  - title: "SubQ docs: Release notes (read 3 December 2026)"
    url: https://docs.subq.ai/using-the-api/release-notes/
  - title: "SubQ docs: Chat Completions API (read 3 December 2026)"
    url: https://docs.subq.ai/endpoints/chat-completions-api/
  - title: "SubQ docs: Rate limits (read 3 December 2026)"
    url: https://docs.subq.ai/using-the-api/rate-limits/
  - title: "SubQ docs: Data retention (read 3 December 2026)"
    url: https://docs.subq.ai/using-the-api/data-retention/
  - title: "SubQ docs: Savant FAQ (read 3 December 2026)"
    url: https://docs.subq.ai/using-the-api/savant-faq/
  - title: "Vercel: SubQ Savant 1.4 now available on AI Gateway (2 December 2026)"
    url: https://vercel.com/changelog/subq-savant-1-4-now-available-on-ai-gateway
---

Subquadratic has opened its long-context model to self-serve API users. [SubQ Savant](https://subq.ai/introducing-subq-savant), launched on 2 December, is a reasoning model that reads up to 4 million tokens in one request. The company says that is possible because of its Subquadratic Sparse Attention (SSA), which picks the positions each token attends to based on content, so the cost of attention grows linearly with length instead of with its square. Savant 1.4 first went into early access on 11 November, according to the [release notes](https://docs.subq.ai/using-the-api/release-notes/), and the [models page](https://docs.subq.ai/using-the-api/models/) still labels it a preview.

## What Subquadratic claims

These are Subquadratic's own numbers, from its launch post:

- **Retrieval:** 92.6% on the 13-task RULER benchmark at 4M tokens, and 98.0% at 128K.
- **Reasoning and coding:** 84.5% on AA-LCR, 68% on LongBench V2, 66.4 on DeepSWE and 92.4 on GPQA Diamond. In the same table, Sonnet 5.5 scores 71.0 on DeepSWE and 95.6 on GPQA Diamond.
- **Speed:** first token after 10.28 seconds at 1M tokens of input and 45 seconds at 4M.
- **Compute:** SSA needs 575 times fewer FLOPs per attention layer than dense grouped-query attention during prefill at 4M tokens, and 23 times fewer at 128K.

Subquadratic sums this up as "intelligence approaching the Sonnet class of models at the economics of the Haiku class". Its own table shows Savant behind Sonnet 5.5 on DeepSWE, Fin-RATE and GPQA Diamond, so read that as a cost claim more than a quality one.

## Price and access

The price is $0.10 per million input tokens, $0.01 per million cached input tokens and $0.50 per million output tokens, and the docs say "rates are the same at any prompt length". By that list price, a full 4M-token prompt costs about $0.40 before output. Reasoning tokens bill as output.

The model ID is `subq-savant-1.4`, with a `subq-savant-latest` alias that moves to newer versions. It works on SubQ's OpenAI-compatible Chat Completions and Responses endpoints and accepts text and images, with files, function calling and structured outputs listed as features. Vercel added it to [AI Gateway](https://vercel.com/changelog/subq-savant-1-4-now-available-on-ai-gateway) on the same day as `subquadratic/subq-savant-1.4`, where Vercel says it has the largest context window on the gateway.

## Limits to check first

The [Chat Completions docs](https://docs.subq.ai/endpoints/chat-completions-api/) list a few behaviors that differ from most models:

- **Reasoning is always on:** effort can be `low`, `high` (the default) or `max`, and sending `none` returns a 400 error.
- **Temperature is fixed at 1:** any other value returns a 400 error.
- **One shared window:** input and output share the 4M tokens, and reasoning comes out of the same `max_tokens` allowance. A request can return 200 with empty content and `finish_reason: "length"`, which is billed with nothing to show. Our guide to [budgeting max_tokens](/posts/budget-max-tokens-against-the-context-window-you-have-left/) covers how to handle that stop reason.
- **Rate limits:** the default for Savant is 250 requests and 500,000 output tokens a minute, with 10 requests in flight per organization, per the [rate limits page](https://docs.subq.ai/using-the-api/rate-limits/).
- **Data retention:** Chat Completions inputs and outputs are deleted within 60 days. A PDF or Word file sent inline is stored and "the API can't delete it", so upload files through the Files API if you want to delete them later. Zero data retention is available on request, per the [data retention page](https://docs.subq.ai/using-the-api/data-retention/).

The [FAQ](https://docs.subq.ai/using-the-api/savant-faq/) adds that a 12M-token window is "a research result that's still in development".

## Why this matters

Most teams handle big repos and document piles with chunking and a retriever, as in our guide to [chunking for retrieval](/posts/chunking-for-retrieval-how-big-a-piece-should-the-retriever-read/), because long prompts are slow and expensive. Savant's flat pricing makes sending the whole thing cheap enough to test against your pipeline, but a large window does not guarantee the model uses all of it, as we covered in [more context isn't better](/posts/more-context-isnt-better/). Run your own questions at full length, compare against your retrieval setup, and weigh a 45-second first token and a 10-request concurrency cap before you plan production around it.
