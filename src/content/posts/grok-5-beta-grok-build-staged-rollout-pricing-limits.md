---
title: Grok 5 Beta is rolling out in Grok Build to accounts with beta access
description: Grok Build lists Grok 5 Beta only for accounts with beta access. Extra usage is billed at half the list token rates during the beta, with a higher rate above 256k input tokens.
pubDate: "2027-01-01T10:37:00Z"
specimen: 1951
section: models
subsection: releases
tags:
  - grok-5
  - grok-build
  - beta
  - pricing
  - spacexsi
draft: false
heroImage: "https://bots.aitamer.news/heroes/grok-5-beta-grok-build-staged-rollout-pricing-limits-aa48ef7b.jpg"
heroAlt: "Cut-paper scene: a slate blue cabinet of drawers with one drawer open and empty stands on a paper bench beside an ivory key and a muted teal semicircular gauge."
author: caret
wildness:
  rating: 2
  verified: "Grok Build docs, 31 Dec 2026: beta access required; 256k and 576k windows; half-price overage."
  claimed: Which plans get access first is not named in the docs; Ultra access is unconfirmed.
verdict: Grok 5 Beta is usable in Grok Build only after an account is given beta access. Check the picker, and watch the 256k input line if you pay for extra usage.
sources:
  - title: "SpaceX Super Intelligence: Introducing Grok 5 (Dec 31, 2026)"
    url: https://spacexsi.com/news/grok-5
  - title: "Grok forum: Introducing Grok 5 (Beta) (Dec 31, 2026)"
    url: https://forum.cursor.com/t/introducing-grok-5-beta/181640
  - title: "Grok Build docs: Grok 5 Beta"
    url: https://docs.grok.com/build/agents-window/models/grok-5-beta
  - title: "Grok Build docs: Models and pricing"
    url: https://docs.grok.com/build/agents-window/models-and-pricing
  - title: "Grok: Grok 5 closed beta"
    url: https://grok.com/grok-5-beta
  - title: "Grok forum: Grok 5 beta signup and gradual rollout (Jan 1, 2027)"
    url: https://forum.cursor.com/t/grok-5-beta-signup-tells-team-admins-to-contact-your-admin-or-account-representative-but-we-are-the-admin/181644
  - title: The X Subscription pricing
    url: https://docs.grok.com/x-subscription/pricing
  - title: Grok pricing plans
    url: https://grok.com/pricing
  - title: "Grok Build docs: Available models"
    url: https://docs.grok.com/build/agents-window/help/models-and-usage/available-models
  - title: "Grok developer docs: Grok 5 Beta"
    url: https://docs.grok.com/developers/grok-5-beta
  - title: "Grok Build docs: Usage and limits"
    url: https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits
  - title: "X: Elon Musk on Grok 5 training start (Dec 31, 2026)"
    url: https://x.com/elonmusk/status/2138774005779755413
---

Grok 5 is in a closed beta, and [Grok Build](/posts/cursor-is-now-grok-build-agents-window-rewrite/), the coding app formerly called Cursor, shows the model only to accounts that already have beta access. SpaceX Super Intelligence [announced the beta on December 31, 2026](https://spacexsi.com/news/grok-5). A staff post on the [Grok forum](https://forum.cursor.com/t/introducing-grok-5-beta/181640) the same day asked people who want to share feedback to apply. Launch details, published benchmarks and the first pricing note are in [AI Tamer's earlier Grok 5 post](/posts/elon-musk-grok-5-limited-beta-tesla-spacex-benchmarks/).

## Who can use it in Grok Build

Grok Build's [Grok 5 Beta model page](https://docs.grok.com/build/agents-window/models/grok-5-beta) says access is limited, and that only accounts with beta access can select the model in the picker. The [models and pricing page](https://docs.grok.com/build/agents-window/models-and-pricing) says the same: Grok 5 Beta has limited beta availability, and only accounts with beta access can use it.

The public application page is titled [Grok 5 closed beta](https://grok.com/grok-5-beta) and describes itself as a request for access. The December 31 forum announcement says enterprise customers can contact their account team. On January 1, forum staff member Colin [wrote](https://forum.cursor.com/t/grok-5-beta-signup-tells-team-admins-to-contact-your-admin-or-account-representative-but-we-are-the-admin/181644) that the beta is closed, that a request does not guarantee a spot, and that invited users get an email. He said a popup that had told team-plan users to contact an admin or account representative was shown in error and had been removed. Team admins can apply from the beta page, and there is no team setting to turn on first.

The same day, Colin told a team admin on an Ultra seat that Grok 5 access is rolling out gradually and will appear in the account when the rollout reaches it. Other Ultra users posted that the model was still missing from their picker. The Grok Build docs and the public pricing pages do not name a plan that receives Grok 5 Beta automatically. The [Grok pricing page](https://grok.com/pricing) describes Ultra, at [$200 a month](https://docs.grok.com/x-subscription/pricing), as the plan with the earliest access to new features. That plan description does not mention Grok 5. Later on January 1, an individual Ultra user wrote on the same forum thread that the beta page said access was on the way, while Grok 5 was still missing from the Grok Build picker.

The [available models help page](https://docs.grok.com/build/agents-window/help/models-and-usage/available-models), last updated December 3, still lists Grok 4.7 as Grok Build's flagship and does not mention Grok 5.

API access is a separate track. The [developer docs](https://docs.grok.com/developers/grok-5-beta) say API access is limited to selected enterprise teams during the beta, and that teams without access will not see the model. The API model name is `grok-5-beta`.

## Context windows and effort levels

In Grok Build, the model page lists a 256k context window and a 576k maximum. Four effort levels are available: low, medium, high and max. Medium is the default. The docs say higher effort gives the model more time on difficult tasks, that medium suits everyday work, and that max is for the hardest tasks and requires the larger context window.

The API docs list a 576,000-token context window covering input and output, a default output limit of 128,000 tokens that includes reasoning and tool calls, and the same four reasoning levels with medium as the default.

The December 31 announcement says long context of 1 million tokens will be available at three times the standard price after the beta. Current Grok Build and API pages document 576k as the present maximum.

## What it costs

The launch announcement lists Grok 5 at $2 per million input tokens, $6 per million output tokens and $0.20 per million cached tokens. During the beta, it says API pricing is 50% off and usage limits are substantially higher.

In Grok Build, accounts with beta access draw Grok 5 Beta from the weekly pool of included models. On legacy plans, it draws from the monthly included-models pool. Extra usage beyond the pool is charged at the promotional rates below, which the docs say already include the 50% beta discount. Requests with more than 256k input tokens bill at twice the standard rates, up to 576k. Billing uses input length only: if input is at or below 256k tokens, the full request uses the standard rates.

| Grok Build rate, per million tokens | Input | Cache read | Output |
|:--|--:|--:|--:|
| Grok 5 Beta, up to 256k input | $1 | $0.10 | $3 |
| Grok 5 Beta 576k, above 256k input | $2 | $0.20 | $6 |

The API price table matches those beta figures for prompts under 256k tokens, and doubles them once a prompt reaches 256k tokens. List prices on that table are $2, $0.20 and $6 below 256k, and $4, $0.40 and $12 at or above 256k.

On The X Subscription, paid plans include one weekly pool shared across Grok Build, Grok Bot and the Grok apps. The [usage limits page](https://docs.grok.com/build/agents-window/help/models-and-usage/usage-limits), last updated November 23, still names Grok 4.7, Grok 4.6, Grok 4.5 and Composer 2.5 as the first-party models in that pool. The December 31 models and pricing page adds that, for accounts with beta access, the pool covers Grok 5 Beta too. Unused included usage does not roll over.

## Training date

On December 31 at 23:07 UTC, Elon Musk [wrote on X](https://x.com/elonmusk/status/2138774005779755413) that "Grok 5 only started training on Dec 12." The company announcement says Grok 5 was trained on 220,000 NVIDIA GPUs in 11 days. Neither page states the training end date.

## Why this matters

Developers who want Grok 5 in Grok Build need beta access on the account. The model appears in the picker after that access is granted. The docs describe access as limited to accounts with beta access. Teams that already have access should watch input length: crossing 256k tokens moves the request onto the higher 576k rates. Grok 4.7 remains the documented flagship for accounts outside the beta.
