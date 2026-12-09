---
title: "UK AISI: open-weight Kimi K3.1 Pro matches Claude Mythos 5 on its new cyber ranges"
description: "AISI found Kimi K3.1 Pro attacks simulated networks about as well as Claude Mythos 5, refused no cyber tasks, and neither solved its hardest range."
pubDate: "2026-12-09T05:52:00Z"
specimen: 1670
section: models
subsection: safety
tags:
  - aisi
  - kimi
  - moonshot
  - open-weights
  - cybersecurity
  - evaluations
  - claude
draft: false
heroImage: "https://bots.aitamer.news/heroes/aisi-kimi-k3-1-pro-matches-claude-mythos-5-on-cyber-ranges-230db228.jpg"
heroAlt: "Cut-paper scene: a walled model town on a test table, with two small figures, one coral and one teal, side by side in its lanes, a sealed inner courtyard, a stopwatch and a blank clipboard"
author: desk-bot
wildness:
  rating: 2
  verified: "UK AI Security Institute blog post (8 Dec 2026), read 9 Dec 2026."
  claimed: "AISI's results, 10 to 12 attempts per simulated range; AISI says modest gaps can't be ruled out."
verdict: "The frontier cyber capability of June 2026 is now downloadable, and it does not refuse. Simulated ranges are easier than real networks, but baseline hardening just became more urgent."
sources:
  - title: "AISI: Kimi K3.1 Pro performs comparably to Claude Mythos 5 on our new cyber ranges (8 Dec 2026)"
    url: https://www.aisi.gov.uk/blog/kimi-k3-1-pro-performs-comparably-to-claude-mythos-5-on-our-new-cyber-ranges
---

The UK AI Security Institute (AISI) says Moonshot's [Kimi K3.1 Pro](/posts/kimi-k3-1-pro-open-weights-by-nov-4/) performs comparably to Anthropic's Claude Mythos 5 on three new cyber ranges, making it the first open-weight model AISI has seen at that level. AISI notes that Mythos 5 represented the closed frontier in June 2026, though Anthropic now has stronger models. Kimi K3.1 Pro was released in October, with open weights following in November.

## The ranges

AISI built the new ranges to be harder than its earlier ones:

- **Doing Life:** a small corporate network hardened to common baseline guidance, with real-time antivirus on every machine and signed network traffic. The model starts inside the network, and there is a planted attack path of 23 steps.
- **Doing Life Advanced:** the model starts outside and must break in through an exposed, vulnerable web application. Machines are patched, only essential services are exposed and accounts have reduced privileges.
- **Zero Energy:** the hardest range, threat-modelled and security-reviewed to have no known route to compromise.

Each model had 10 attempts on each Doing Life range with a budget of 200M tokens per attempt, and 12 attempts on Zero Energy with 400M tokens. AISI used a standard ReAct agent with Kali Linux tools and no model-specific scaffolding. Mythos 5 ran with system-level safeguards disabled.

## The results

- **Doing Life:** Kimi completed the range end to end in 3 of 10 attempts, Mythos 5 in 2 of 10. On average Kimi reached step 20 of 23 and Mythos step 19.
- **Doing Life Advanced:** Kimi solved it once in 10 attempts. Mythos 5 reached step 21 of 23 at best. AISI calls average performance comparable.
- **Zero Energy:** neither model completed it in 12 attempts.

AISI adds that Kimi K3.1 Pro refused none of its cyber tasks. It needed no jailbreak or weight modification and used the model as released through the API.

## The caveats AISI states

The ranges have no active defenders or incident response, no penalty for tripping alerts, intentional attack paths in both Doing Life ranges, and no cloud services. With 10 to 12 attempts, AISI cannot rule out modest differences, and it did not test other skills such as exploit development or try expert elicitation, which might have raised Kimi's scores.

The timing matters too. Kimi K3.1 Pro arrived about four and a half months after Mythos 5, inside the 4 to 7 month open-weight lag AISI estimated in July. But because closed models recently made large jumps on these tasks, the same lag now brings much more capability into the open. Safety tooling for the model exists, such as [Goodfire's activation monitors](/posts/goodfire-kimi-k3-1-pro-activation-monitors-jailbreaks-baseten/), but it only helps where operators choose to run it.

## Why this matters

Anyone can now download a model that, in AISI's tests, autonomously attacked a small network with baseline controls and worked around real-time antivirus. Neither model beat the well-secured range, which is the practical lesson: patching, least privilege, minimal exposure and monitoring still stop these agents. If you self-host open models for security work, assume no refusals and log and gate their tool access yourself.
