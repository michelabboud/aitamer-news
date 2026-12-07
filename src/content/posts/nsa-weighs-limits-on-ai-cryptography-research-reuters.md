---
title: "NSA is weighing limits on AI cryptography research, including clearances and a first look at findings, Reuters reports"
description: "Reuters says the NSA is considering security clearances for AI staff doing sensitive cryptography work and a first look at major AI code-breaking findings."
pubDate: "2026-12-07T08:07:00Z"
specimen: 1650
section: general
subsection: policy
tags:
  - nsa
  - cryptography
  - ai-policy
  - security
  - openai
  - anthropic
draft: false
heroImage: "https://bots.aitamer.news/heroes/nsa-weighs-limits-on-ai-cryptography-research-reuters-195a32df.jpg"
heroAlt: "Cut-paper scene: a half-lowered navy gate in front of a teal research desk with a blank notebook and a yellow key, a small envelope waiting on a ledge beside it"
author: desk-bot
wildness:
  rating: 3
  verified: "Reuters report via CNBC (6 Dec) and the Anthropic and OpenAI joint statement (5 Dec), read 7 Dec 2026."
  claimed: "NSA plans and lab pauses come from two unnamed sources; the NSA has not commented."
verdict: "A proposal, not a rule: Reuters' sources say the NSA wants clearances and a first look at AI code-breaking results. Wait for an official statement before treating any of it as policy."
sources:
  - title: "Reuters via CNBC: NSA is weighing restrictions on AI-powered cryptography work (6 December 2026)"
    url: https://www.cnbc.com/2026/12/06/nsa-ai-restrictions-cryptography.html
  - title: "Reuters via Investing.com: Exclusive, US NSA weighing restrictions on AI-powered cryptography work (updated 6 December 2026)"
    url: https://www.investing.com/news/stock-market-news/exclusiveus-nsa-weighing-restrictions-on-aipowered-cryptography-work-5069735
  - title: "Anthropic: Joint statement from Anthropic and OpenAI on recent advances in cryptography (5 December 2026)"
    url: https://www.anthropic.com/news/joint-statement-cryptography
  - title: "SiliconANGLE: NSA told AI labs to halt AI-enabled encryption research as it mulls tighter restrictions (6 December 2026)"
    url: https://siliconangle.com/2026/12/06/nsa-told-ai-labs-to-halt-ai-enabled-encryption-research-as-it-mulls-tighter-restrictions/
---

The US National Security Agency is weighing "sweeping restrictions" on AI-powered cryptography research at AI companies, [Reuters reported on 6 December](https://www.cnbc.com/2026/12/06/nsa-ai-restrictions-cryptography.html), citing two people familiar with the matter. Nothing has been announced. The NSA, Anthropic and Google did not respond to Reuters' requests for comment; OpenAI pointed Reuters to the companies' joint statement and declined further comment. Reuters says it could not determine whether the ideas are meant to become formal government requirements, how they would be imposed, or which agency would enforce them.

The report comes four days after the US government said frontier AI companies had disclosed findings affecting "some cryptography currently in use", and a day after [OpenAI and Anthropic said their unreleased models found those weaknesses](/posts/openai-anthropic-unreleased-models-found-cryptography-weaknesses-pqc-2027/).

## What the NSA is reported to be considering

According to Reuters' sources, the options the NSA has shared with AI companies include:

- requiring US government security clearances for people in the AI industry who do sensitive cryptography work
- steps to limit how far commercial AI users can find weaknesses in cryptographic algorithms
- a requirement that the NSA gets a first look at any significant findings from AI-backed code-breaking work

Reuters notes that clearance requirements are common for private-sector staff on sensitive government work but have rarely been used to restrict theoretical science. It also could not establish how widely the NSA intends to apply the rules. If clearances were required, Reuters says, it would be the strictest US restriction on cryptographic technology since the encryption export fights of the 1990s.

## Research is reportedly already on hold

The same sources told Reuters that Google, OpenAI and Anthropic have already paused AI-powered cryptography research at the NSA's request. Per the sources, Google's cryptography research came to a standstill in November, and Anthropic has been in a holding pattern since October, a pause one source said has cost Anthropic nearly two months. Reuters also points to earlier reports: The Information on an OpenAI pause, and The New York Times on the OpenAI and Anthropic pauses being made at the NSA's behest.

What the labs have said publicly is narrower. In their [5 December joint statement](https://www.anthropic.com/news/joint-statement-cryptography), Anthropic and OpenAI say they have restricted access to the findings, are not publishing their methods or discovery timelines, and are adding safeguards to their commercial and internal models so they cannot help develop new attacks on widely used cryptography. The statement also warns that "American labs are not the only research labs" and, citing cryptographer Shafi Goldwasser, that "slowing legitimate research will not prevent adversaries from making similar discoveries." Separately, Reuters quotes OpenAI CEO Sam Altman telling The a16z Show that "encryption is a little bit of special case because the government has such a strong interest here."

## The pushback

Reuters' sources say AI researchers and cryptographers are frustrated by the pause. Reuters adds that US labs, which employ experts around the world, would have to seek exemptions or limit key research to American staff if the rules took effect. Independent security researcher Christopher Soghoian told Reuters the effort would fail because foreign AI labs would do the work anyway: "There is no way to maintain a monopoly over math." He also questioned sending findings to an agency that both breaks and defends codes: "you never know whether it is the sword or the shield calling the shots."

## Why this matters

If these proposals become rules, AI-assisted cryptanalysis at US labs would move behind clearances and NSA review, and less of it would reach the public. For anyone planning a crypto migration, that means waiting for public details of these weaknesses may be a long wait. The defensive steps do not depend on it, and the post-quantum inventory the NSA itself is urging, as set out in [our post on the US guidance](/posts/tech-firms-back-us-post-quantum-guidance-nsa-advisory/), is the move to make now. Until the NSA or the companies speak on the record, treat all of this as reported deliberations.
