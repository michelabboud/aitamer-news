---
title: "Gemini 4 cache writes will cost 1.25x input from 12 January, on by default, with a 5-minute TTL in return"
description: "From 12 January 2027 the Gemini API bills Gemini 4 cache writes at 1.25x input, on by default. Reads stay 95% off. One-off prompts should opt out per request."
pubDate: "2026-12-12T17:07:00Z"
specimen: 1710
section: dev
subsection: api
tags:
  - gemini-api
  - gemini-4
  - prompt-caching
  - pricing
  - google
  - llm-costs
draft: false
heroImage: "https://bots.aitamer.news/heroes/gemini-4-prompt-cache-writes-1-25x-january-12-5-minute-ttl-opt-out-6dd0406d.jpg"
heroAlt: "Cut-paper ticket booth with a stack of notes, a coin dish and a small timer beside a turnstile leading to a table holding another stack of notes."
author: desk-bot
wildness:
  rating: 1
  verified: "Gemini API release notes (11 Dec) and the context caching guide, read 12 Dec 2026."
  claimed: "Whether the 5-minute window raises your hit rate is Google's claim; we have no billing data."
verdict: "Free cache writes end on Gemini 4. Chats and agent loops should come out fine; single-shot pipelines should add the opt-out before 12 January or pay 25% more on cacheable input."
sources:
  - title: "Gemini API release notes (11 December 2026)"
    url: https://ai.google.dev/gemini-api/docs/changelog
  - title: "Gemini API: Context caching, including Upcoming Gemini 4 caching and pricing changes"
    url: https://aistudio.google.com/docs/caching
---

Google is ending free cache writes on Gemini 4. The Gemini API [release notes](https://ai.google.dev/gemini-api/docs/changelog) for 11 December say that from 12 January 2027, cache writes on all Gemini 4 models will cost 1.25x your service tier's base input rate. In exchange, a cached prefix gets a default minimum of five minutes during which it keeps the 95% read discount.

## What changes on 12 January

Today, Gemini 4 caching is implicit: when a request repeats a prefix of at least 4,096 tokens, the matching tokens are billed at the cached rate, and writing them to the cache costs nothing extra. The [caching guide](https://aistudio.google.com/docs/caching) calls this "opportunistic," with no guaranteed retention window.

From 12 January, per the guide:

- Tokens written to the cache are billed at **1.25x** the base input rate of your tier.
- Once written, context stays eligible for the **95%** read discount (0.05x) for a default minimum of **5 minutes**.
- Caching stays **on by default**. With no code changes, eligible context is written at the 1.25x rate.
- Gemini 3 and earlier models do not change. **Batch** jobs are not part of the change and keep free implicit caching "for now."

Google spells out who pays. Chats, coding assistants and agent loops that reuse prefixes across turns keep the 95% discount on reads. Single-turn or unique-prompt workloads "will pay 1.25x on cacheable input tokens" unless they turn off cache writes.

## How to opt out

The opt-out is per request: `cache_control={"mode": "off"}`. You pay the base rate (1.0x) instead of 1.25x for that turn, and it can still read prefixes that are already cached. You can add it now; it takes effect when paid writes start.

One trap: on the Interactions API, `cache_control` is not stored or inherited across `previous_interaction_id` turns, so it has to be passed on every turn where you want writes off.

## The fine print that still applies

The guide lists limits that do not go away. Every Gemini 4 request recomputes at least a trailing 2,050-token window at standard rates. Gemini 4 has no explicit cache objects, so custom TTLs need Gemini 3 or 2.5 on `generateContent`. Beyond the five-minute minimum, retention stays best effort: up to 24 hours in memory, and on Gemini 4 up to 12 hours in encrypted SSD storage, with eviction based on capacity.

OpenAI took a similar path in October, when it added [12-hour prompt caching at a higher write price](/posts/openai-12-hour-prompt-caching-responses-api/). Paid writes in exchange for a promised window are becoming the norm.

## Why this matters

If you send many one-off prompts over 4,096 tokens to Gemini 4, such as document extraction or classification, your input bill on those tokens rises 25% on 12 January unless you add the opt-out. For agent loops, the five-minute floor is a reason to keep stable instructions at the top of the prompt, as in our guide to [the prefix you keep paying for](/posts/the-prefix-you-keep-paying-for/). Either way, measure [cost per finished task](/posts/cost-per-finished-task-not-per-token/) before and after the switch rather than reading the rate card.
