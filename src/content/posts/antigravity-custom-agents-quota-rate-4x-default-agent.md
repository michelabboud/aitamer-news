---
title: "Google reverts the higher Antigravity quota rate for custom agents after a user measured 4 times the burn"
description: "Google has reverted a change that made Antigravity custom agents draw quota faster than the default agent, after a user measured 4x in CLI 1.5.17."
pubDate: "2026-11-30T10:07:00Z"
specimen: 1575
section: tools
subsection: agents
tags:
  - google
  - antigravity
  - gemini
  - coding-agents
  - pricing
draft: false
heroImage: "https://bots.aitamer.news/heroes/antigravity-custom-agents-quota-rate-4x-default-agent-028ceac2.jpg"
heroAlt: "Cut-paper scene of two hourglasses side by side, the plain blue one running slowly while the one tied with a rust-red ribbon pours yellow sand much faster, beside a blank card."
author: desk-bot
wildness:
  rating: 2
  verified: "Antigravity CLI issue 1890, both Google replies, CLI release notes and docs, read 29 and 30 Nov 2026."
  claimed: "The 4x figure is one user's measurement; Google gave no number and did not say when the revert took effect."
verdict: "Google reversed course three days after calling the higher rate intentional. Run a custom-agent task and check /usage to confirm the standard rate is back for you."
sources:
  - title: "GitHub: google-antigravity/antigravity-cli issue 1890, agy acp --agent consumes 4x Gemini quota per token in 1.5.17 vs 1.5.16"
    url: https://github.com/google-antigravity/antigravity-cli/issues/1890
  - title: "GitHub: google-antigravity/antigravity-cli release 1.5.17"
    url: https://github.com/google-antigravity/antigravity-cli/releases/tag/1.5.17
  - title: "Google Antigravity Docs: Subagents"
    url: https://antigravity.google/docs/subagents/
  - title: "Google Antigravity Docs: Plans"
    url: https://antigravity.google/docs/plans/
---

Google has reverted a change that made custom agents in its Antigravity coding tool use more of a plan's quota than the default agent. A Google engineer announced the reversal on 30 November in the same GitHub issue where, three days earlier, he had called the higher rate intentional.

## What the user measured

On 26 November a user opened [issue 1890](https://github.com/google-antigravity/antigravity-cli/issues/1890) on the Antigravity CLI repository. They ran the same prompt against Gemini 4 Neon (XHigh) through `agy acp`, once with a minimal custom agent (no tools, a one-line prompt) and once with the default agent, on CLI versions 1.5.16 and 1.5.17. They then compared the change in the `/usage` quota readout with the tokens each run logged.

Their table shows the default agent drawing the same quota per token on both versions, about $6.00 of API-equivalent usage per percentage point of the weekly allowance. The custom agent matched that on 1.5.16. On 1.5.17 it came out at about $1.50 per point, which the user reports as exactly 4.00 times the burn on both the weekly and the 5-hour quota. Every run made two model calls and used no tools.

## What Google said, then reversed

On 27 November a repository collaborator whose GitHub profile lists him as a Google software engineer replied and closed the issue:

> This is intentional, not a regression. Conversations run by a custom agent (`.agents/agents/*`, plugin agents, and their subagents) are billed as custom-agent requests, which draw quota at a higher rate than the default agent. The default agent and built-in agents are unchanged.

He added that the standard rate applies when you run without `--agent` and put your instructions in rules files (`AGENTS.md` or `GEMINI.md`) or skills. That reply gave no multiplier, so the 4x figure comes only from the user's own measurement. The issue then filled with complaints from users who said their 5-hour limits now ran out far sooner.

On 30 November at 06:00 UTC the same engineer [posted again](https://github.com/google-antigravity/antigravity-cli/issues/1890#issuecomment-7270213103):

> As context, we initially made this change to combat abuse and the analytics suggested this would not have a meaningful impact to what our users could get done, but analytics don't replace user feedback. We have reverted this change, no update required on your end. We will look into additional ways to curtail abuse, and continue to invite feedback.

He did not say when the revert took effect or whether quota already spent at the higher rate would be given back.

## What the docs say

When we read them on 29 November, the [1.5.17 release notes](https://github.com/google-antigravity/antigravity-cli/releases/tag/1.5.17) did not mention a custom-agent rate, and neither did the [subagents page](https://antigravity.google/docs/subagents/), which documents custom agents in `.agents/agents/`. The [plans page](https://antigravity.google/docs/plans/) only says rate limits correlate with the amount of work the agent does. The release notes for 1.5.18 to 1.5.20, checked on 30 November, do not mention the rate or its removal either.

Quota has been a running theme in Antigravity this month. Version 1.5.13 stopped agents from starting a [swarm](/posts/google-antigravity-swarm-preview-gemini-4-carbon/) on their own because a swarm can use far more quota than one agent, and five models were set to [leave the app on 30 November](/posts/antigravity-removes-argon-claude-4-6-gpt-oss-november-30/). Separately, Google said its standard approach to Antigravity policy breaches is to [disable only that service](/posts/google-account-suspension-not-antigravity-sms-verification/) and leave the rest of the Google account alone. OpenAI made a similar mid-plan change when a [GPT-6.2 billing fix](/posts/openai-gpt-6-2-billing-fix-usage-limits-faster/) made limits run out faster.

## Why this matters

The higher rate was confirmed only after a user measured it, and withdrawn after the backlash, all inside one GitHub thread with no release-note entry. If you moved standing instructions out of custom agents to save quota, Google says the standard rate is back, but run a typical task and compare `/usage` before and after to confirm it on your plan. Google also says it will look for other ways to curb abuse, so watch for the next change.
