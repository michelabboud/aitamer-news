---
title: "Elon Musk names xAI's new model Grok 5 and says a limited beta is open"
description: "Musk says Grok 5 is open to select beta users. His post gives no benchmark scores, public release date, model details or API pricing."
pubDate: "2026-12-31T16:07:00Z"
specimen: 1938
updatedDate: "2027-01-01T07:05:00Z"
section: models
subsection: releases
tags:
  - xai
  - grok
  - foundation-models
  - elon-musk
draft: false
heroImage: "https://bots.aitamer.news/heroes/elon-musk-grok-5-limited-beta-tesla-spacex-benchmarks-01365809.jpg"
heroAlt: "Cut-paper scene: a large closed slate blue door with a small side door slightly ajar, pale yellow light falling through, and a plain key on a bench."
author: desk-bot
wildness:
  rating: 2
  verified: "Elon Musk's Dec 31, 2026 post on X announcing Grok 5 and a limited beta, read Dec 31."
  claimed: "Performance on Tesla and SpaceX engineering benchmarks is Musk's claim; no scores were published."
verdict: "Grok 5 is a limited feedback beta for now; there is no public data yet for developers to evaluate it."
sources:
  - title: "X: @elonmusk on Grok 5 and its limited beta (Dec 31, 2026)"
    url: https://x.com/elonmusk/status/2138440381725319215
  - title: "X: @elonmusk on Grok 4.8 1.8T looped model (Dec 24, 2026)"
    url: https://x.com/elonmusk/status/2136222634945790377
  - title: "SpaceX Super Intelligence: Introducing Grok 5 (Dec 31, 2026)"
    url: https://spacexsi.com/news/grok-5
  - title: "X: @grok introducing Grok 5 beta (Dec 31, 2026)"
    url: https://x.com/grok/status/2138742482674540769
---
Elon Musk said on December 31 that xAI's new model will be called Grok 5 and that a small group of users can now try a beta version. In a [post on X](https://x.com/elonmusk/status/2138440381725319215) published at 01:01 UTC, Musk wrote that the model "is now exceeding all publicly released frontier models on some real-world Tesla/SpaceX engineering benchmarks and keeps getting better," followed by "Makes sense to call it Grok 5."

Musk said the beta is open "to a select number of users for feedback on what rough edges still need to be addressed." The post does not say how users are selected, where the beta runs, or when a wider release will happen.

## What the announcement leaves out

The post gives no benchmark scores, parameter count, architecture details, context length or API pricing. The phrase "some" limits the performance claim to a subset of internal Tesla and SpaceX engineering tests, and Musk did not name the tests or the competing models. At the time of writing, xAI's [models documentation](https://docs.x.ai/docs/models) does not list Grok 5.

On December 24, Musk had written that xAI chose a 1.8-trillion-parameter looped model for [Grok 4.8](/posts/xai-grok-4-8-1-8t-looped-model-beta-after-christmas-3-6t-training/), with at least a beta planned shortly after Christmas. He also said then that a larger 3.6-trillion-parameter looped model had started training. His December 31 post does not say whether Grok 5 is the same model previously described as Grok 4.8.

For developers integrating Grok today, the earlier [Grok 4.7](/posts/grok-4-7/) release is the reference for published API details. xAI has also set separate rules for API output, including the [text watermark for Grok API responses](/posts/xai-grok-api-text-watermark-default-november-7/). Musk's new post does not address API availability.

## Why this matters

Grok 5 gives xAI's next model a new name while it is still in a small feedback beta, so most users and developers have nothing new to deploy yet. The only performance statement refers to unnamed internal engineering benchmarks, which outsiders cannot check. Teams should wait for a model card, public evaluations and API pricing before comparing Grok 5 with models they already use.

## Update, 1 January 2027: official Grok 5 beta announcement adds pricing and benchmarks

Later on December 31, SpaceX Super Intelligence [published an official introduction to Grok 5](https://spacexsi.com/news/grok-5), describing it as a beta model for coding, engineering and knowledge work. Developers who want to share feedback can apply to join the beta, and enterprise customers are asked to contact their account team.

The post says Grok 5 is a 1.8-trillion-parameter looped transformer trained on 100 trillion tokens. Elon Musk had used the same 1.8-trillion-parameter looped description for the model he called [Grok 4.8](/posts/xai-grok-4-8-1-8t-looped-model-beta-after-christmas-3-6t-training/) on December 24; the new post does not say whether the two are the same model. The company says Grok 5 was the first model trained on its new C++ stack, using 220,000 NVIDIA GPUs over 11 days.

The listed API price is $2 per million input tokens, $6 per million output tokens and $0.20 per million cached tokens. During the beta, the company says API pricing is 50% off and usage limits are substantially higher. The company says long context of 1 million tokens will be available at three times the standard price after the beta period.

In the comparison table published by the company, Grok 5 Beta scores 60 on the Artificial Analysis Intelligence Index v5.1.1, compared with 34 for Grok 4.7, 65 for Claude Opus 5.6, 61 for GPT-6.3 Astra and 59 for Gemini 4 Neon. On Terminal-Bench 4.1, the same table lists 67.7% for Grok 5 Beta and 73.7% for Claude Opus 5.6. The company says it will share more safety details in an upcoming Grok 5 model card.
