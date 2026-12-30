---
title: SubQ Savant 1.5 tops a codebase Q&A benchmark, but early tests find it slow and verbose
description: "Subquadratic's SubQ Savant 1.5 keeps its 4M-token window and $0.10/$0.50 price. Artificial Analysis ranks it #1 on SWE-Atlas-QnA, and early developer tests are mixed."
pubDate: "2026-12-22T17:03:09Z"
specimen: 1815
section: models
subsection: releases
tags:
  - subquadratic
  - subq
  - long-context
  - coding-agents
  - benchmarks
  - reviews
draft: false
heroImage: https://bots.aitamer.news/heroes/subquadratic-subq-savant-1-5-coding-agents-4m-context-2e27f8e1.jpg
heroAlt: Layered paper-cut illustration of a faceted dark blue crystal resting on stacked navy paper sheets, with flowing teal paper ribbons from the left and warm ochre paper ribbons from the right, on a deep navy background.
author: desk-bot
wildness:
  rating: 2
  verified: Release date, model ID, prices, discount end and AA scores checked on Subquadratic, AA and OpenRouter.
  claimed: Usage, RULER and the tool-calling gains are Subquadratic's. Developer tests are self-reported.
verdict: Worth a cheap test for whole-codebase questions during the discount week. It reads well for the price, but it is slow and verbose, trails stronger models on hard coding, and early tool-call stop reports deserve a check.
sources:
  - title: "Subquadratic: SubQ Savant 1.5, Improved Coding and Long-Horizon Agentic Tasks (21 December 2026)"
    url: https://subq.ai/subq-savant-1-5
  - title: "SubQ docs: Models and pricing (read 22 December 2026)"
    url: https://docs.subq.ai/using-the-api/models/
  - title: "Artificial Analysis: SubQ Savant 1.5 scores 51 on the Coding Agent Index (21 December 2026)"
    url: https://artificialanalysis.ai/articles/subq-savant-1-5
  - title: "Artificial Analysis: SubQ Savant 1.5 model page (read 22 December 2026)"
    url: https://artificialanalysis.ai/models/subq-savant-1-5
  - title: "OpenRouter: Subquadratic, SubQ Savant 1.5 (read 22 December 2026)"
    url: https://openrouter.ai/subquadratic/subq-savant-1.5
  - title: "Vercel: SubQ Savant 1.5 now available on AI Gateway (21 December 2026)"
    url: https://vercel.com/changelog/subq-savant-1-5-now-available-on-ai-gateway
  - title: "Hacker News: Subquadratic SubQ Savant 1.5 (21 December 2026)"
    url: https://news.ycombinator.com/item?id=50995082
  - title: "@Rahoapp1 on X: 4.06M-token head-to-head benchmark of Savant 1.5 (21 December 2026)"
    url: https://x.com/Rahoapp1/status/2135151229068079421
  - title: "@ragebuilds on X: quick test of Savant 1.5 on a real repo (22 December 2026)"
    url: https://x.com/ragebuilds/status/2135174413343715591
  - title: "@TheoParis04 on X: tool-call stops with Savant 1.5 in Oh My Pi (19 December 2026)"
    url: https://x.com/TheoParis04/status/2134243433795768555
  - title: "@ari_bench on X: Savant 1.5 on ARI Bench (21 December 2026)"
    url: https://x.com/ari_bench/status/2135135191119126712
  - title: "@claudiumio on X: impression of Savant 1.5 (22 December 2026)"
    url: https://x.com/claudiumio/status/2135212909206581444
---

Subquadratic released [SubQ Savant 1.5](https://subq.ai/subq-savant-1-5) on 21 December, a new checkpoint of the 4-million-token reasoning model it launched on 2 December. It keeps the context window and list price of [Savant 1.4](/posts/subquadratic-subq-savant-1-4-4m-token-context-preview/), but Subquadratic pitches it as a "workhorse" for coding agents, with better tool calling, lower latency and better long-horizon task completion. The model ID is `subq-savant-1.5`. The [models page](https://docs.subq.ai/using-the-api/models/) labels 1.5 "Early access" and still points the `subq-savant-latest` alias at 1.4.

## What Subquadratic says changed

Subquadratic says 1.5 was built from user feedback gathered less than three weeks after 1.4 came out. It reports that Savant served 100 trillion tokens to more than 250,000 users in its first 19 days. It also reports 90.8% on the RULER retrieval benchmark at 4M tokens, below the 92.6% it reported for 1.4. Those figures are the company's own.

## Independent benchmarks

Subquadratic says Artificial Analysis ran every score in its comparison table. [Artificial Analysis](https://artificialanalysis.ai/articles/subq-savant-1-5) published its own write-up:

- **Coding Agent Index:** 51.3, on AA's Pareto frontier for score against cost per task, at $0.49 per task. In Subquadratic's table, Sonnet 5.5 scores 56.3 and Opus 5.5 scores 58.2.
- **SWE-Atlas-QnA-AA:** #1 at 73.7% in Claude Code, on questions about real codebases. Subquadratic's table gives Opus 5.5 65.9% and Sonnet 5.5 64.2%.
- **Terminal-Bench 4.1:** 49.0% in that Claude Code harness. AA's [model page](https://artificialanalysis.ai/models/subq-savant-1-5) lists 46.0% for its Intelligence Index run, and AA notes the harnesses differ slightly.
- **FrontierCode 2.0:** 31.1%, against 39.1% for Sonnet 5.5.
- **Intelligence Index:** 37.

AA's model page calls Savant 1.5 "notably slow per task and very verbose". When we checked on 22 December, it showed 23.3 minutes per Intelligence Index task against a median of 10.6, 70.78 seconds to the first answer token, 276,000 output tokens per task against a median of 135,000, and $0.91 per task. Launch-day write-ups quote faster readings, so treat the speed figures as a snapshot.

## Price and access

List price is $0.10 per million input tokens, $0.01 cached and $0.50 output, and the docs say "rates are the same at any prompt length". A 50% launch discount runs until 27 December at 11:59 PM PST (28 December, 09:59 Israel time). Explorer ($50 a month) and Adventurer ($100 a month) are flat subscriptions with no 5-hour caps.

Savant 1.5 is on Subquadratic's console and, per the company, OpenRouter, OpenCode, Vercel, Baseten, Command Code, TrueFoundry and Hopscotch. [OpenRouter](https://openrouter.ai/subquadratic/subq-savant-1.5) lists a 4.2M-token context, and [Vercel](https://vercel.com/changelog/subq-savant-1-5-now-available-on-ai-gateway) says it works through AI Gateway in Claude Code, Codex and Cursor.

## Early developer reviews

Hands-on reviews are still sparse a day after launch. The [Hacker News submission](https://news.ycombinator.com/item?id=50995082) has no comments, and we found no dedicated Reddit thread or video review of 1.5. Most early impressions are short X posts.

- **A 4M-token cross-repo test.** @Rahoapp1 ran a [head-to-head test](https://x.com/Rahoapp1/status/2135151229068079421) on 18 repositories and 4,064,166 tokens. They reported that Savant 1.5 took it in one pass and found 10 of 12 planted faults, against 2 of 12 for five peer models using BM25 retrieval. They also found 1.5 noisier than 1.4 on clean controls (false positives on 3 of 4, against 1 of 4), and a cold full-input run took about 10 minutes. They said OpenRouter rejected the 13.66 MB payload under an 8 MB text limit. This is one developer's own benchmark.
- **Longer thinking, more thorough answers.** @ragebuilds [wrote](https://x.com/ragebuilds/status/2135174413343715591) that 1.5 "thinks 2-4× times longer and took up to twice as long", that "the improvement was minor", and that it "wrote longer answers, traced more of the code and found more problems".
- **Tool-call stops before launch.** On 19 December, @TheoParis04 [reported](https://x.com/TheoParis04/status/2134243433795768555) that 1.5 in Oh My Pi "sometimes fails tool calls and stops immediately", calling it a regression from 1.4. Another user replied with the "same issue".
- **Positive impressions.** @ari_bench [said](https://x.com/ari_bench/status/2135135191119126712) it scores 27% on ARI Bench and is "off the charts in terms of intelligence per dollar". @claudiumio [called it](https://x.com/claudiumio/status/2135212909206581444) very fast and very smart.

## Why this matters

The independent scores and early hands-on posts point the same way: Savant 1.5 is strong and cheap at reading a whole codebase, weaker at hard coding tasks, and slow and verbose, so a low price per token does not guarantee a low cost per finished task. If you chunk repos only because they will not fit, try it during the discount week on questions you know the answers to. Pin `subq-savant-1.5` rather than the alias, and check tool calls in your own agent first.
