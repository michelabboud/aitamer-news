---
title: "Gemini API prices for Flash, text-to-speech and robotics models double on January 1"
description: "Google's Gemini API pricing page lists doubled paid rates from Jan 1, 2027 for Gemini 3.8 and 3.6 Flash, two TTS models and Gemini Robotics ER 2."
pubDate: "2026-12-31T16:37:00Z"
specimen: 1939
section: dev
subsection: api
tags:
  - google
  - gemini
  - api
  - pricing
  - text-to-speech
draft: false
heroImage: "https://bots.aitamer.news/heroes/gemini-api-flash-tts-robotics-prices-double-jan-1-2027-455af60d.jpg"
heroAlt: "Cut-paper scene: a paper balance scale holds one ivory disc on one side and two muted teal discs on the lowered other side, beside a closed slate blue ledger."
author: desk-bot
wildness:
  rating: 2
  verified: "Gemini API pricing page on ai.google.dev, read Dec 31, 2026."
  claimed: "Google lists the date only; the pricing page gives no hour or time zone for the change."
verdict: "Teams paying for the affected Gemini models should recalculate January budgets; the listed free tier for these models remains free of charge."
sources:
  - title: "Google AI for Developers: Gemini Developer API pricing"
    url: https://ai.google.dev/gemini-api/docs/pricing
---
Google will double the paid rates for several Gemini API models on January 1, 2027. The change is listed on the [Gemini Developer API pricing page](https://ai.google.dev/gemini-api/docs/pricing) and covers Gemini 3.8 Flash, Gemini 3.6 Flash, Gemini 3.8 Flash Text-to-Speech, Gemini 3.8 Flash-Lite Text-to-Speech, and Gemini Robotics ER 2 in its standard and streaming preview versions. The current rates apply through December 31, 2026. This is a scheduled increase already shown on the price page, and developers brought it up again on Hacker News on December 31.

## Gemini 3.8 Flash and 3.6 Flash

The two Flash models have the same prices. On the standard tier, input goes from $0.75 to $1.50 per million tokens, and output, including thinking tokens, goes from $3.75 to $7.50 per million tokens. Context caching rises from $0.075 to $0.15 per million tokens, and cache storage rises from $0.50 to $1.00 per million tokens per hour.

| Gemini 3.8 Flash and 3.6 Flash, per 1M tokens | Through Dec 31, 2026 | From Jan 1, 2027 |
|:--|:--|:--|
| Standard input | $0.75 | $1.50 |
| Standard output | $3.75 | $7.50 |
| Batch and Flex input | $0.375 | $0.75 |
| Batch and Flex output | $1.875 | $3.75 |
| Priority input | $1.35 | $2.70 |
| Priority output | $6.75 | $13.50 |

As an example, one million standard input tokens plus one million output tokens cost $4.50 in December and $9.00 from January. Our [guide to tokens and API costs](/posts/tokens-and-cost/) explains how input, output and caching add up on a bill.

Check which model ID an application actually calls. Google said earlier that requests to the deprecated `gemini-3.7-flash` ID [route automatically to Gemini 3.8 Flash](/posts/gemini-api-flash-auto-routing-deep-research-shutdown/), and that `gemini-3.5-flash` requests route to Gemini 3.6 Flash. That earlier post noted that Google had not said explicitly how routed requests are billed.

## Speech and robotics

For Gemini 3.8 Flash Text-to-Speech, standard text input goes from $0.50 to $1.00 per million tokens and audio output from $9.00 to $18.00. Gemini 3.8 Flash-Lite Text-to-Speech has the same text input change, and its audio output goes from $6.00 to $12.00. When [Google launched these speech models](/posts/gemini-3-8-flash-tts/) in September, we reported the same December end date for their launch prices.

Both Gemini Robotics ER 2 preview versions go from $1.00 to $2.00 per million input tokens and from $5.00 to $10.00 per million output tokens on the standard tier.

## What stays the same on the page

Google still lists the free tier as free of charge for standard input and output on all six affected listings. Grounding with Google Search keeps its listed allowance of 5,000 free search queries per month, shared across Gemini 3 and newer models, followed by $14 per 1,000 queries. The pricing sections for the newer Gemini 4 models, including Gemini 4 Carbon, Neon and Hydrogen, do not list a January 1 change. Google separately announced that [Gemini 4 cache writes will cost 1.25 times the input price from January 12](/posts/gemini-4-prompt-cache-writes-1-25x-january-12-5-minute-ttl-opt-out/).

## Why this matters

Applications that use the affected Flash models pay twice as much for the same number of tokens from January 1, across standard, batch, flex and priority processing, so monthly forecasts need to use the new rates. Thinking tokens count as output, which makes long reasoning runs part of that increase. Batch and Flex remain half the price of standard processing for the two Flash models and are an option for jobs that can wait, while workloads on the free tier show no change on Google's page.
