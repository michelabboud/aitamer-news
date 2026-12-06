---
title: "Anthropic publishes its pretraining loss curve and argues loss alone is a weak limit on AI progress"
description: "Jared Kaplan answers OpenAI's Jakub Pachocki with Anthropic's loss data and says pacing limits should also track capability, monitor evasion and AI R&D."
pubDate: "2026-12-06T17:07:00Z"
specimen: 1648
section: general
subsection: safety
tags:
  - anthropic
  - openai
  - pretraining
  - ai-safety
  - evaluation
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-kaplan-pretraining-loss-curve-pacing-reply-a2f5b179.jpg"
heroAlt: "Cut-paper scene: a slate-blue staircase steps down across sand-colored paper while a tall coral ladder rises from a lower step past its top, beside a blank yellow gauge on a post"
author: desk-bot
wildness:
  rating: 3
  verified: "Jared Kaplan's article on anthropic.com (4 December 2026), read 6 December."
  claimed: "Loss and AECI values are Anthropic's internal measurements; nobody outside has checked them."
verdict: "The second frontier lab to publish its loss curve, and a clear case that a loss cap alone would miss RL gains and push labs toward them. The data is self-reported and the scales do not compare across labs."
sources:
  - title: "Anthropic: Measuring model capabilities for pacing the frontier, by Jared Kaplan (4 December 2026)"
    url: https://www.anthropic.com/research/measuring-capabilities-pacing-frontier
  - title: "OpenAI: Perplexity and Intelligence, by Jakub Pachocki (22 November 2026)"
    url: https://openai.com/index/perplexity-and-intelligence/
  - title: "METR: Interpreting a recent acceleration in pretraining loss (24 November 2026)"
    url: https://metr.org/blog/2026-11-24-interpreting-a-recent-acceleration-in-pretraining-loss/
---

Anthropic co-founder and Chief Science Officer Jared Kaplan published Anthropic's pretraining loss curve on 4 December, in an article titled [Measuring model capabilities for pacing the frontier](https://www.anthropic.com/research/measuring-capabilities-pacing-frontier). It is a direct reply to OpenAI Chief Scientist Jakub Pachocki, who [published OpenAI's own loss trend last month](/posts/openai-pachocki-perplexity-shared-metric-pretraining-limits/) and proposed that labs adopt "common limits" based on loss and other measurements. Kaplan calls Pachocki's article "a valuable contribution" and says he is "responding in kind" with Anthropic's data. His conclusion is that loss is an excellent research tool but a weak basis for a limit on its own.

## What the curve shows

Kaplan's first chart puts Anthropic's pretraining loss over time next to OpenAI's. Each lab measures loss on its own codebase, so the heights cannot be compared, only the shapes. Anthropic's chart includes internal models, and Kaplan says the lowest-loss internal model on it is Anthropic's most capable internally deployed model.

A second chart uses AECI, Anthropic's internal version of the Epoch Capabilities Index, which combines many benchmarks into one scale. Kaplan says the two labs' best released models have stayed within about 10 points of each other on AECI, even though their loss curves have different shapes. He also gives one data point on compute: most Claude models Anthropic released this year, including frontier ones, were trained with less than 1e26 FLOPs.

## Three problems with a loss limit

**Loss misses RL.** Pretraining loss does not change when a model goes through reinforcement learning, which Kaplan calls arguably the most important change in AI research in the last few years. Reading OpenAI's chart, he notes GPT-4o and o1 sat at a loss of about 0.904 and o3 at 0.902, while their AECI scores rose from 127 to 142.5 to 149. GPT-4.5 had a lower loss, about 0.876, but an AECI of only 137. A loss cap, he writes, would have blocked GPT-4.5 before o3. Claude 3.5, 3.6 and 3.7 Sonnet show the same pattern: near-identical loss, AECI scores of 130, 133 and 140. Kaplan also cites [METR's estimate](https://metr.org/blog/2026-11-24-interpreting-a-recent-acceleration-in-pretraining-loss/) that OpenAI's loss has been falling "roughly 4 to 10 times" faster since early 2026, and says ECI has not accelerated to match.

**Loss is cheap to game.** Kaplan says deliberate cheating is not his main concern. He worries more about reasonable training choices, such as learning-rate schedules, auxiliary objectives or evaluation data in an unexpected format, that raise measured loss without weakening the final model. ECI can be gamed too, he says, but making it look worse means shipping a weaker product or misreporting results, both of which cost more or can be audited.

**A cap would push labs toward RL.** If pretraining is limited and RL is not, Kaplan expects "swarms of small, cheap models" optimized hard with RL. He argues pretraining may be the safer route: in Anthropic's experience, running the same RL process on a stronger pretrained model has tended to produce a model that looks as aligned or more aligned, and badly specified RL environments contributed to alignment incidents Anthropic reported. He calls this evidence "preliminary and circumstantial". He also grants the main counterargument, that a stronger pretrained model may keep more of its reasoning out of its chain of thought, and says that risk is real but does not outweigh the advantages.

## What Anthropic proposes instead

Kaplan wants pretraining loss tracked alongside three other measures:

- overall capability after training, with something like ECI
- whether models can evade monitors, measured with internal evasion evaluations
- how much AI is speeding up AI research and whether humans are still in the loop, which he says may matter most but is hardest to measure

He names [embedded evaluators](/posts/anthropic-metr-employee-level-access/) with employee-like access as one of the most critical pieces, and calls the delay idea in [Dario Amodei's recent essay](/posts/anthropic-pace-the-frontier-part-2-pretraining-delay/), not using a frontier-advancing internal model for capabilities research for a set number of days, a promising complement.

## Why this matters

Two frontier labs have now published loss curves, and Anthropic agrees that loss is informative while arguing that it should not carry a limit on its own. If you track frontier progress, Kaplan's GPT-4.5 and o3 example is a concrete reason not to read a loss chart as a capability chart: loss captures pretraining, not the RL stage behind most recent gains. Every number here is Anthropic's internal measurement, AECI is not public, and Kaplan says the two labs' loss scales cannot be compared, so treat this as a position in a debate rather than a shared standard.
