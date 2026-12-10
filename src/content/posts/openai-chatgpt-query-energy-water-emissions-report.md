---
title: "OpenAI puts a median ChatGPT or Codex query at 0.33 Wh and 0.002 mL of data-center water"
description: "OpenAI's 9 Dec report measured July 2026 queries on sites covering over 27% of its inference fleet. Means run far above medians, pushed up by heavy users."
pubDate: "2026-12-10T09:37:00Z"
specimen: 1680
section: general
subsection: policy
tags:
  - openai
  - chatgpt
  - codex
  - energy
  - water
  - emissions
  - data-centers
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-chatgpt-query-energy-water-emissions-report-80325975.jpg"
heroAlt: "Cut-paper scene: a slate-blue scale weighs a small yellow lightning bolt against a blue water droplet under a blank speech bubble, with a factory and power pylons behind"
author: desk-bot
wildness:
  rating: 4
  verified: "OpenAI technical report and blog post, both dated 9 Dec 2026, read 10 Dec 2026."
  claimed: "All figures are OpenAI's own; an outside expert reviewed the method, not the data."
verdict: "The most detailed per-query numbers a lab has published, with both onsite and grid water. Read them as one month, about a quarter of the fleet, US-only for grid effects, and no training, API traffic or construction."
sources:
  - title: "OpenAI: Inference Water and Energy Use (technical report, 9 Dec 2026)"
    url: https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf
  - title: "OpenAI: How much water and electricity does AI use? (9 Dec 2026)"
    url: https://openai.com/index/how-much-water-and-electricity-does-ai-use
---

OpenAI has published a [technical report](https://cdn.openai.com/pdf/inference-energy-and-water-use.pdf) estimating the electricity, water and emissions behind a single ChatGPT or Codex query. The headline: in July 2026 the median query used 0.33 watt-hours and 0.002 millilitres of water at the data center. OpenAI's [blog post](https://openai.com/index/how-much-water-and-electricity-does-ai-use) says it believes this is the first industry study to report both the water a data center consumes and the water used to generate its electricity.

## The numbers

OpenAI's Table 1, per query:

| | Median | 90th percentile | Mean |
|---|---|---|---|
| Electricity | 0.33 Wh | 2.7 Wh | 2.9 Wh |
| Water at the data center | 0.002 mL | 1.0 mL | 0.97 mL |
| Water to generate the electricity (US only) | 0.91 mL | 11 mL | 11 mL |
| Same, counting no water for hydropower (US only) | 0.55 mL | 4.9 mL | 5.7 mL |
| Emissions (US only) | 0.15 g CO2e | 1.5 g | 1.5 g |

The mean is higher than the 90th percentile for electricity because a small share of long, heavy jobs pull the average up. OpenAI says power users, working on longer and harder tasks, use many more tokens, and that the median is the most representative figure for most users. The blog post warns that the medians should not be added together, because each one is a different query.

## How OpenAI counted

- **A query** is one user interaction plus every inference request made to answer it, including multiple steps, web searches, images and audio.
- **The sample** was 0.1% of all ChatGPT and Codex queries in July 2026, each traced to the servers that ran it. OpenAI combined hourly GPU energy with records from three cloud providers covering more than 27% of its inference capacity. Codex was underrepresented in that sample, so OpenAI weighted it up.
- **The boundary is broad.** All IT energy at a site, including CPUs, networking, spare capacity and idle machines, is spread across the requests it served, then facility overhead is added. That makes it a footprint per query, not the marginal cost of one more.
- **Grid water and emissions** were matched to the regional US grid in the hour each request ran. Emissions are location-based, so they ignore renewable energy purchases. For its Google sites, OpenAI says market-based emissions come out 89% lower.

## What is left out

The headline numbers exclude training, API traffic (which OpenAI says is under 10% of token volume), post-training, building data centers and making chips. As a separate figure, OpenAI estimates that pretraining one recent flagship model works out to 2.43 Wh per query as of 7 October, a number that falls as the model serves more traffic; it advises against adding that to the inference figures.

The report covers one month and only US grids for indirect water and emissions. It does not show OpenAI's total footprint or how any one data center affects a local water supply. An outside reviewer, Watershed's head of science, looked at the method but not the underlying data or code.

OpenAI also reports that from March to July 2026 mean energy per query fell 27% and mean data-center water per query fell 49%, while the average query used more tokens. It says most of that came from software improvements.

## Why this matters

If you build on ChatGPT or Codex, the report says tokens are the main driver of energy, and that long, heavy jobs push the average query far above the median, so agent loops that burn tokens cost energy as well as money. That makes [tokens per finished task](/posts/cost-per-finished-task-not-per-token/) the number to watch, and harness choice can move it, as the [HarnessTax study](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/) found for cost. If you report on AI's footprint, quote the median and the mean together and keep the scope limits attached: one month, about a quarter of the fleet, and no training or API traffic in the headline.
