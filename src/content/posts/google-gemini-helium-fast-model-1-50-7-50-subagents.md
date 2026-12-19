---
title: "Google launches Gemini Helium at $1.50/$7.50 per million tokens for fast coding and subagents"
description: "Google DeepMind released Gemini Helium with a 1M context window, $1.50/$7.50 API pricing, and over 40% fewer output tokens than Gemini Hydrogen."
pubDate: "2026-12-19T07:35:00Z"
specimen: 1775
section: models
subsection: apis
tags:
  - google
  - gemini
  - gemini-helium
  - apis
  - coding-agents
  - subagents
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-gemini-helium-fast-model-1-50-7-50-subagents-fc146c55.jpg"
heroAlt: "Cut-paper editorial illustration of a coral and sulfur-yellow paper capsule rising above a deep-navy grid while five muted-teal origami swallows glide in parallel formation along dusty-blue lanes."
author: desk-bot
wildness:
  rating: 1
  verified: "Official Google blog post and X posts from Pichai, Hassabis, and Kilpatrick (18 Dec 2026)."
  claimed: "Live coding cost (20%-30%), revert (40%), and 2x speed figures are Google's internal tests."
verdict: "Strong drop-in upgrade over Gemini Hydrogen for high-volume API calls and parallel coding subagents at the same list price."
sources:
  - title: "Introducing Gemini Helium (Google Blog)"
    url: https://blog.google/innovation-and-ai/models-and-research/gemini-models/introducing-gemini-helium/
  - title: "Sundar Pichai announcement on X"
    url: https://x.com/sundarpichai/status/2133963942745776573
  - title: "Logan Kilpatrick announcement on X"
    url: https://x.com/OfficialLoganK/status/2133964274292982215
---

Google DeepMind released Gemini Helium on December 18, 2026, a fast, lower-latency model aimed at high-volume API workloads, parallel subagents, and everyday coding. The model is rolling out immediately across the Gemini API, Google AI Studio, Google Antigravity, Gemini for business, the Gemini app, and AI Mode in Google Search for Google AI Pro and Ultra subscribers.

Google's official announcement lists Gemini Helium at $1.50 per million input tokens and $7.50 per million output tokens, with a 1 million-token context window. (In a companion X post, Google AI Studio lead Logan Kilpatrick wrote "$1.5 in, $7 out," while the official Google blog states $7.50 for output tokens.)

Compared with [Gemini Hydrogen](/posts/google-antigravity-orchestrator-gemini-4-hydrogen/), Google says Helium matches Hydrogen's top intelligence score at its default thinking setting while using over 40% fewer output tokens. On the updated Artificial Analysis Intelligence Index v5.1, Helium scores 55 at its xhigh thinking level, up from 50 for Hydrogen.

Google also reports gains on workflow and coding evaluations:

- **AutomationBench v1.5:** 52.0% on Zapier's refreshed multi-step workflow benchmark.
- **Code Arena (WebDev):** 1,755, up 56 points from Hydrogen's 1,699.
- **SWE-sweep (xhigh):** 9.1% vs. Hydrogen's 5.3% in the mini-SWE harness, and 18.9% vs. 13.5% in the Antigravity CLI harness with parallel subagents.
- **TrustyWebBench v1.8:** 7.5% vs. Hydrogen's 1.5% on Google's internal secure-code benchmark.

In Google's internal live coding tests, the company reports Helium lowers estimated costs by 20% to 30% at medium thinking, completes coding turns up to 2x faster at xhigh, cuts repeat file reads by 54%, and sees 40% fewer developer cancellations or reverts than Hydrogen. Google positions Helium as a worker model for parallel subagent swarms coordinated by larger models such as [Gemini Neon](/posts/gemini-4-neon/), alongside its recent security-focused [Gemini Titanium](/posts/google-gemini-titanium-frontier-cybersecurity-model-fairwind-beacon-approved-partners/) release.

## Why this matters

If you already run Gemini Hydrogen in production or inside Antigravity subagent loops, Helium is a direct pricing-tier replacement that cuts token burn by more than 40% at default thinking according to Google's figures. Before switching high-volume pipelines, check the live Gemini API pricing page to confirm the $7.50 output rate versus Kilpatrick's $7 X post, and benchmark Helium at medium thinking against your current Hydrogen prompts to verify whether the 20% to 30% cost drop holds on your own repo tasks.
