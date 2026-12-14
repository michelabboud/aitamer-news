---
title: "Meta Muse Ember 1.1: about half the cost per task, 30% lower token prices, free until 15 Dec"
description: "Meta's Muse Ember 1.1 small model scores higher than 1.0 on agent and coding tests at about half the cost per task, with no long-context premium."
pubDate: "2026-12-09T05:22:00Z"
specimen: 1669
updatedDate: "2026-12-14T07:45:00Z"
section: models
subsection: agents
tags:
  - meta
  - muse-ember
  - small-models
  - pricing
  - coding-agents
  - api
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-muse-ember-1-1-half-cost-per-task-price-cut-d882f5fe.jpg"
heroAlt: "Cut-paper scene: a small lantern with a glowing ember drives a geared conveyor of blue parcels toward a balance scale with one coin on the high side and a stack on the low side"
author: desk-bot
wildness:
  rating: 2
  verified: "Meta AI Research blog (8 Dec 2026) and Meta developer blog (dated 7 Dec 2026), read 9 Dec 2026."
  claimed: "Scores, costs and the Rust recipe result are Meta's own figures. We ran no tests. Fixes per a Meta X post."
verdict: "A cheap worker model for high-volume agent subtasks, priced to undercut Haiku-class options. Use the free window to test it as a subagent under your current planner."
sources:
  - title: "Meta AI Research: Muse Ember 1.1, pushing the intelligence-efficiency frontier (8 Dec 2026)"
    url: https://research.meta.ai/blog/muse-ember-1-1
  - title: "Meta for Developers: Build for everyday coding and agent workflows with Muse Ember 1.1"
    url: https://dev.meta.ai/resources/blog/build-with-muse-ember-1-1
---
**Update, 14 December 2026:** Meta's chief AI officer, Alexandr Wang, [said on X](https://x.com/alexandr_wang/status/2132157242015400331) on 13 December that Ember 1.1's early-stopping and cache-hit-rate issues are now fixed. Meta has not published a blog or changelog entry about the fixes, and gave no numbers. The free window still ends on 15 December.


Meta has released [Muse Ember 1.1](https://research.meta.ai/blog/muse-ember-1-1), an update to the small, low-cost model it [launched last month](/posts/meta-muse-ember-small-agent-model/). Meta says it is smarter across agents, coding and multimodal work "at about half the cost per task". It is available in Muse Code and on the Meta Model API as `muse-ember-1.1`.

## Prices

Meta's [developer post](https://dev.meta.ai/resources/blog/build-with-muse-ember-1-1) lists regular prices per million tokens of **$0.07 input, $0.35 output and $0.002 for cached input**, with no long-context premium. The research post says that is a 30% cut on new input and output tokens and a 50% cut on cached reads compared with 1.0. The model is free on Muse Code plans and Meta Model API accounts until 11:59 pm PST on 15 December, and Meta lists Google Cloud (subject to capacity), OpenCode, OpenRouter, Oracle and Vercel as places to try it. Standard rates and rate limits apply after that.

## Meta's numbers

Meta's table compares Ember 1.1 at maximum reasoning with Ember 1.0, Claude Haiku 5.5 and GPT-6 Luna, mostly on Artificial Analysis evaluations:

- **Artificial Analysis Intelligence Index:** 41, against 36 for Ember 1.0 and 37 for Haiku 5.5, at a cost of about $0.077 per task.
- **Terminal-Bench 4.1:** 54.0, up from 41.9.
- **Coding Agent Index:** 46, up from 40.
- **FrontierCode 2.0.1:** 29.7, behind Haiku 5.5's 34.9, the one row in Meta's table where Ember 1.1 does not lead.

Meta also says long contexts now cost much less to serve: at 256K tokens, Ember 1.1 costs about as much per generated token as 1.0 did at 48K.

## Built to be a subagent

Meta pitches Ember as the worker under a bigger planner such as Muse Wonder. Agent workloads are clearly Meta's focus this month; its [Mini-Frontier-Lab benchmark](/posts/meta-mini-frontier-lab-agents-train-llms-from-scratch/) asks coding agents to train LLMs from scratch. One recipe in the developer post has a single Ember 1.1 agent port 16 Pygments lexers from Python to Rust, building its own lexing engine, checker and benchmark and passing all 62 held-out files. Meta says that run cost $0.24 at list price, against $5.78 for its earlier 1.0 recipe with a planner and 41 parallel workers.

On safety, Meta says it tested Ember 1.1 under its Superintelligence Scaling Framework and found it below the high-risk thresholds for chemical and biological, cyber and loss-of-control risks after mitigation. Meta's posts do not mention downloadable weights.

## Why this matters

If your agents spend most of their tokens on small edits, tool calls and document extraction, the worker model's price matters more than the planner's. Ember 1.1 is free to test until 15 December, so run it on your own subagent workloads and compare the cost per finished task, not per token. Treat the benchmark wins as Meta's until independent runs confirm them.
