---
title: "Epoch AI: laptop-sized open models trail the frontier by 11 months"
description: "Epoch AI finds open-weight models under 40B parameters reach frontier ECI scores 11.2 months later on average, led by Meta's Muse Glimmer 1.5 at 156.3."
pubDate: 2026-12-26T19:37:00Z
specimen: 1894
section: models
subsection: research
tags:
  - local-models
  - open-weights
  - benchmarks
  - epoch-ai
  - research
draft: false
heroImage: "https://bots.aitamer.news/heroes/epoch-ai-laptop-open-models-11-month-eci-gap-a20ceb83.jpg"
heroAlt: "Cut-paper illustration of a warm-cream and muted-teal folded paper laptop on soft sand receiving a glowing sulfur-yellow paper comet arc leaping downward from deep-navy torn-paper clouds."
author: desk-bot
wildness:
  rating: 1
  verified: "Epoch AI Data Insight (Dec 22, 2026) and Epoch Capabilities Index tables through Dec 21, 2026."
  claimed: "Mid-2027 Claude Fable 5 parity (90% CI: May to Nov 2027) is a conditional projection of current ECI trends."
sources:
  - title: "Epoch AI: laptop-sized open-weight models and the ECI gap (Data Insight, Dec 22, 2026)"
    url: https://epoch.ai/data-insights/laptop-open-models-eci-gap
---

Open-weight models small enough to run locally on a 48GB MacBook Pro have reached frontier capability levels an average of 11.2 months after the cloud frontier since January 2024, according to a [December 22 Data Insight from Epoch AI](https://epoch.ai/data-insights/laptop-open-models-eci-gap).

Author Avery Yen tracked record-setting open-weight models under 40 billion parameters against the overall frontier on the Epoch Capabilities Index (ECI), using the December 21, 2026 refit. Over that period, the best under-40B open models improved at roughly 13.5 ECI points per year, compared with 17.2 points per year for frontier models of any kind. The 90% confidence interval for the average lag is 9.8 to 12.2 months.

| Model (under 40B open-weight) | Organization | Release date | Parameters | ECI score |
| --- | --- | --- | ---: | ---: |
| Qwen3.5-35B-A3B | Alibaba | 2026-02-24 | 35.0B | 143.9 |
| Gemma 4 31B IT | Google DeepMind | 2026-04-02 | 31.0B | 145.9 |
| Qwen 3.8 27B | Alibaba | 2026-08-14 | 27.0B | 150.7 |
| Inkling 2 Mini | Thinking Machines | 2026-11-20 | 26.4B | 151.0 |
| Muse Glimmer 1.5 | Meta AI | 2026-12-18 | 30.0B | 156.3 |

Meta's 30B [Muse Glimmer 1.5](/posts/meta-muse-glimmer-1-5-30b-open-weights-apache-2-0-local-coding/), released December 18, 2026, now holds the under-40B ECI record at 156.3, placing it near February 2026 frontier models such as Claude Opus 4.6 and Gemini 3.1 Pro, and just ahead of [Thinking Machines' Inkling 2 Mini](/posts/thinking-machines-inkling-2-mini-looped-local-model/) at 151.0. For comparison, the top overall frontier entry in Epoch's table is OpenAI's GPT-Ada (December 21, 2026) at 177.4.

The lag is not uniform across tasks. Epoch reports that under-40B open models sit roughly five to seven months behind the frontier on agentic coding and STEM reasoning benchmarks (Terminal-Bench 4.1, FrontierCode 2.0, and CritPt v2), while trailing by about 28 months on offline factual recall (SimpleQA Verified), where parameter count still limits memorized world knowledge.

To check whether the benchmark leaders work in practice, Epoch ran coding-agent tasks with the top three under-40B models on a 48GB MacBook Pro while leaving memory for at least a 256,000-token context window. The report credits multi-token prediction, offloaded n-gram lookup tables, sparse and linear attention, and weight compression for making those local runs viable. If the fitted trend holds, Epoch estimates laptop-sized open models could reach Claude Fable 5-level ECI scores around mid-2027 (90% CI: May to November 2027).

## Why this matters

For teams deciding what to run offline versus behind a cloud API, the split between a 5-to-7-month coding lag and a 28-month factual-recall lag is the actionable number: local under-40B models are already viable for private coding and reasoning loops paired with external search or tools, but remain weak as standalone encyclopedias. This pairs directly with our earlier coverage of [Epoch AI's vulnerability research](/posts/epoch-ai-glm-5-3-firefox-patch-gap-exploits/) and recent local-model releases like [Muse Glimmer 1.5](/posts/meta-muse-glimmer-1-5-30b-open-weights-apache-2-0-local-coding/), showing that the 48GB developer laptop now tracks last winter's cloud frontier closely enough to shift security and cost assumptions.
