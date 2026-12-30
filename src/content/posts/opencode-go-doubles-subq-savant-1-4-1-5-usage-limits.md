---
title: "OpenCode Go doubles usage limits for SubQ Savant 1.4 and 1.5"
description: "OpenCode says SubQ Savant 1.4 and 1.5 usage limits are now doubled in OpenCode Go. It did not say how long the increase will last."
pubDate: "2026-12-29T08:37:00Z"
specimen: 1913
section: tools
subsection: cli
tags:
  - opencode
  - subq
  - subquadratic
  - usage-limits
  - coding-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/opencode-go-doubles-subq-savant-1-4-1-5-usage-limits-35016865.jpg"
heroAlt: "Cut-paper scene: two matching tall stacks of muted teal paper cards flanking an open slate blue paper box holding coral cards."
author: desk-bot
wildness:
  rating: 2
  verified: "First-party X post from @opencode, December 28, 2026, and OpenCode Go documentation, read December 29."
  claimed: "The announcement names OpenCode Go and two models; duration and differences between Go plans are unstated."
verdict: "OpenCode Go users get doubled limits on two long-context coding models, for an unspecified period."
sources:
  - title: "OpenCode (@opencode) on doubled SubQ Savant usage limits in OpenCode Go (X)"
    url: https://x.com/opencode/status/2137657622224634331
  - title: "OpenCode docs: Go"
    url: https://opencode.ai/docs/go/
---
OpenCode has doubled the usage limits for SubQ Savant 1.4 and 1.5 in OpenCode Go. The official [OpenCode account](https://x.com/opencode/status/2137657622224634331) posted at 21:11 UTC on December 28, 2026 (23:11 IST): "SubQ Savant 1.4 and 1.5 usage limits are now doubled in OpenCode Go".

The post names only those two models and OpenCode Go. It does not say whether the increase is temporary, give the resulting allowance amounts, or distinguish between Go plans. Subquadratic released [Savant 1.5](/posts/subquadratic-subq-savant-1-5-coding-agents-4m-context/), a model with a 4-million-token context window pitched for coding agents, on December 21. It followed [Savant 1.4](/posts/subquadratic-subq-savant-1-4-4m-token-context-preview/), which launched in early December.

## How OpenCode Go counts usage

The [OpenCode Go documentation](https://opencode.ai/docs/go/) describes Go as access to open coding models. It lists Go at $10 per month, Go Plus at $40 per month and Go Teams at $20 per member per month.

According to the docs, paid models on Go share one allowance, while each Go Teams member has a separate allowance across models. Each model's monthly limit is the amount of usage a plan covers if you use only that model for the month. In the docs' example, $1.50 of usage on a model with a $15 limit consumes 10% of the monthly allowance. The 5-hour limit is 20% of the monthly allowance, and the weekly limit is 50%; the weekly limit resets on Monday at 00:00 UTC. The docs do not explain how the new doubling interacts with these windows for the two Savant models.

## Using the models

The docs say to run `/models` in the OpenCode terminal interface to select a model available through Go. For both Savant 1.4 and 1.5, the privacy section says prompts and completions are not used to train models. Data is retained for 30 days, and content flagged for safety review may be kept longer.

## Why this matters

Developers using Savant 1.4 or 1.5 through OpenCode Go now have doubled usage limits for those two models, according to OpenCode; the announcement does not name other models. Because Go models share an allowance, check your usage when switching between them and other models. Unlike [Anthropic's holiday doubling of Claude usage, which runs through January 3](/posts/anthropic-claude-holiday-2026-2x-usage-limits-one-time-reset/), OpenCode did not state an end date, so treat the duration as unknown.
