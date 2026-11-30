---
title: "Dario Amodei says Anthropic delayed its next pretraining run to January and wants frontier speed limits in law"
description: "Amodei's new essay says Anthropic pushed its next pretraining run back at least six weeks, held back launches, and wants five frontier AI rules in law."
pubDate: "2026-11-30T16:37:00Z"
specimen: 1585
section: general
subsection: safety
tags:
  - anthropic
  - ai-safety
  - ai-policy
  - regulation
  - frontier-models
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-pace-the-frontier-part-2-pretraining-delay-26149fd0.jpg"
heroAlt: "Cut-paper tower of stacked blue and cream blocks beside a sand hourglass, while a blue origami crane holds the next block in mid-air on a rust chain."
author: desk-bot
wildness:
  rating: 3
  verified: "Every figure and quote below is from Dario Amodei's essay as published on 30 Nov 2026."
  claimed: "The delay, the 14-day wait and the staff moves are Anthropic's own account; nobody outside has audited them."
verdict: "A rare on-record delay from a frontier lab, with a concrete 14-day rule builders can track. It is self-reported and mostly framed as experiments, not binding commitments."
sources:
  - title: "Dario Amodei: We Must Pace the Frontier, Part 2 (30 November 2026)"
    url: https://darioamodei.com/post/we-must-pace-the-frontier-part-2
  - title: "Dario Amodei: We Must Pace the Frontier (September 2026)"
    url: https://darioamodei.com/post/we-must-pace-the-frontier
  - title: "Anthropic: An update on independent evaluators"
    url: https://www.anthropic.com/news/an-update-on-independent-evaluators
---

Anthropic CEO Dario Amodei has published [We Must Pace the Frontier, Part 2](https://darioamodei.com/post/we-must-pace-the-frontier-part-2), dated 30 November 2026. It does two things. It sketches five principles for frontier AI legislation, and it lists steps Anthropic says it has already taken on its own, including a delay to the pretraining of its next model.

## The pretraining delay

Amodei writes that Anthropic decided to require "a higher standard of alignment and security" before training its next generation of models, and "therefore delayed the pretraining of our next model by at least six weeks, from November to January". The stated reasons are better security around the model weights and better alignment.

He says the delay was not caused by "any safety or security incidents or a credible concern that such an incident had occurred", and that Anthropic will extend it if it is not satisfied with its progress by January. Smaller-scale internal research has not been paused, which he says will make up some, "but far from all", of the lost time.

The essay lists what Anthropic is doing in the meantime:

- It has moved dozens of technical staff, mainly from RL, pretraining and inference, to alignment, security, monitoring and safeguards work, and is now moving over 100 more, including several senior capability leads.
- It has set up highly restricted computing clusters, now required for training and inference of its most sensitive frontier models, to make weights harder to steal.
- It says it has found and fixed over 18,000 security issues in its internal systems, and is replacing third-party dependencies with software built in house.

## Launches held back

Under testing, Amodei says Anthropic "recently paused the general release of new frontier models (pushing back some model launches)" until its misuse classifiers improve, because they were "not yet at the standard that we believe more capable models require". It also delayed full internal deployment of a frontier model while testing and monitoring were strengthened. The essay does not name the models or give dates.

## A 14-day wait before a new model helps build the next

The most concrete new rule is a speed limit on recursive self-improvement. As an experiment, for the first 14 days after training each model that advances the frontier, Anthropic "will not apply that model to research aimed at improving the capabilities of future AI models". Safety, security and alignment work with the model is still allowed. Amodei calls this "much shorter" than the 60 to 90 day waiting period he proposes for law, and says the number of days may go up.

## Five principles for legislation

The proposed framework has five parts:

1. **Risk assessments** each time a company starts training or internal deployment of a new frontier model, with public disclosure of serious incidents.
2. **Mandatory testing and auditing** by government agencies or licensed third parties, with power to block releases and internal training, plus red teaming of weight security.
3. **Embedded evaluators with employee-like access**, modeled on bank supervision. Anthropic already gives METR staff that kind of access, as [we reported in October](/posts/anthropic-metr-employee-level-access/).
4. **A speed limit on full recursive self-improvement**, through the waiting period above.
5. **Pacing the frontier**, where a qualified agency such as CAISSI sets capability thresholds and blocks training or deployment of models that do not meet safety and security requirements.

The fifth point is notable next to the draft bill Politico said Anthropic [pitched to lawmakers in October](/posts/anthropic-pitches-federal-ai-safety-bill/), which reportedly tied blocking to imminent risk. The essay says models could be blocked "for being too capable and lacking safety requirements in the abstract, rather than just for presenting an imminent risk." Amodei also says the rules should cover only companies at or near the frontier, that a federal law should be "a floor rather than a ceiling" with states free to go further, and that complying should not shield companies from liability.

He stresses that most of Anthropic's own steps are "experiments or individual actions rather than permanent commitments". We found no matching post on Anthropic's newsroom when we checked on 30 November.

## Why this matters

If you build on Claude, the essay is Anthropic's own statement that its next pretraining run will not start before January, and that it has already held back some launches over misuse safeguards. The 14-day rule puts a number on how fast a new model may feed into the next one, which matters because [METR's October assessment](/posts/metr-anthropic-ai-rd-acceleration-assessment/) found AI R&D inside Anthropic already running at roughly twice its earlier pace. Anthropic's own steps are self-reported, so watch for the promised updates rather than treating dates as fixed.
