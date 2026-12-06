---
title: "Amazon releases Chronos-3, open-weight forecasting models you can steer with plain text"
description: "Chronos-3 comes in five sizes from 25M to 1.5B parameters under Apache 2.0, and takes notes like holidays or rollouts as text. Benchmark wins are Amazon's own."
pubDate: "2026-12-06T16:37:00Z"
specimen: 1647
section: models
subsection: opensource
tags:
  - amazon
  - chronos
  - time-series
  - forecasting
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/amazon-chronos-3-text-steered-forecasting-open-weights-2e20ed02.jpg"
heroAlt: "Cut-paper scene: a slate-blue ribbon line crosses cream paper and, at a blank note tied on with rust string, bends into a coral dip beside a faint dashed path running straight on"
author: desk-bot
wildness:
  rating: 3
  verified: "Amazon's blog, GitHub, PyPI and Hugging Face read 6 Dec; we ran the 25M model on CPU."
  claimed: "Benchmark ranks, error cuts and Bedrock cost figures are Amazon's own tests."
verdict: "Amazon's own tests put it ahead of Chronos-2, and the weights carry a plain Apache 2.0 license. The text steering needs an LLM translator, and the only one that ships today calls Claude on Bedrock."
sources:
  - title: "Amazon Science: Introducing Chronos-3, steering forecasts with natural language (4 December 2026)"
    url: https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language
  - title: "GitHub: amazon-science/chronos-forecasting (v3.0.0 release, 4 December 2026)"
    url: https://github.com/amazon-science/chronos-forecasting
  - title: "Hugging Face: amazon/chronos-3-base model card"
    url: https://huggingface.co/amazon/chronos-3-base
  - title: "PyPI: chronos-forecasting 3.0.0"
    url: https://pypi.org/project/chronos-forecasting/3.0.0/
---

Amazon's Chronos team released Chronos-3 on 4 December, according to its [Amazon Science blog post](https://www.amazon.science/blog/introducing-chronos-3-steering-forecasts-with-natural-language). It is the third generation of Amazon's time-series foundation model, which forecasts a series without task-specific training. The headline feature is forecast steering: you can hand the model a note in plain language, such as "next Monday is Easter Monday", and it adjusts the forecast. The weights are open under Apache 2.0, and version 3.0.0 of the `chronos-forecasting` Python package went up on PyPI the same day.

## Five sizes, all open

The [GitHub README](https://github.com/amazon-science/chronos-forecasting) lists five models:

- Tiny, 25M parameters, which Amazon recommends as fastest on CPU
- Mini, 46M parameters
- Small, 156M parameters
- Base, 473M parameters, which Amazon says needs a GPU
- Large, 1.5B parameters, also GPU only

All five handle univariate, multivariate and covariate-informed forecasting with up to 32K steps of context, and return 103 quantile levels from 0.001 to 0.999. The [Hugging Face model card](https://huggingface.co/amazon/chronos-3-base) lists the license as Apache 2.0 and gives a training cutoff of 15 January 2025. The package still loads Chronos-2, Chronos-Bolt and the original Chronos models.

## How steering with text works

Chronos-3 does not read free text directly. In the blog's description, Amazon trained it on synthetic series with injected events such as spikes, level shifts and trends, each described by a text template. Those templates form what Amazon calls a "restricted vocabulary". At inference time an LLM rewrites your note into that vocabulary, a frozen Qwen3-Embedding-0.6B encoder turns the statements into tokens, and the model reads them in front of the series history. The card says the text encoder downloads on first use and weighs 1.2GB.

In the 3.0.0 package, the translator is an abstract class, and the one implementation that ships, `BedrockTranslator`, calls Claude on Amazon Bedrock. The README example uses Claude Opus 5.5 and needs AWS credentials plus the `[text]` extra.

The release also adds an aggregation layer that forecasts the total, maximum or minimum over a whole horizon, so a question like "how many units next week?" gets its own answer instead of a sum of daily forecasts.

## Amazon's numbers

All of these figures come from Amazon's own evaluations in the blog post:

- Chronos-3 Large ranks first on fev-bench, GIFT-Eval and TIME among the models Amazon evaluated, and Base beats Chronos-2 on 90% of tasks. Amazon says even Tiny beats Chronos-2.
- On fev-text, a benchmark the Chronos team built, text context cuts forecast error by about 30% on average.
- With Opus 5.5 as translator, steering takes under 10 seconds per forecast against about 100 seconds when Opus 5.5 revises the forecast itself. The skill score is two to three points lower (59.1 against 62.1).
- At Bedrock on-demand prices, Amazon puts 1,000 steered forecasts at about $27, against about $1,120 when Opus 5.5 does the revision.
- The aggregation layer cuts error on fev-bench by up to 30% compared with combining per-step forecasts.

## What we checked

We installed `chronos-forecasting` 3.0.0 with the CPU build of PyTorch in a scratch environment and loaded `amazon/chronos-3-tiny`. It reported 24.7 million parameters, matching the 25M in the README. On a toy series, two weeks of hourly data following a clean daily sine wave, it returned a 24-step forecast in 0.04 seconds on CPU with a median error of 0.023 against an amplitude of 5. With `aggregation="max"` it put the next day's peak at 15.11, against a true peak of 15.0. A clean sine wave is an easy case, so this shows the package and the aggregation option run on CPU as documented. It says nothing about accuracy on real data. We did not test text steering, which needs Bedrock access.

## Why this matters

If you forecast demand, load or capacity, Chronos-3 lets you describe a planned event in a sentence instead of building a covariate for it, but each steered forecast costs an LLM call, and the shipped translator runs on Bedrock unless you write your own subclass. Next to [Mistral's Timestral](/posts/mistral-timestral-time-series/), whose weights carry a Modified MIT license with a revenue cap and top out at 209M parameters, Chronos-3 ships plain Apache 2.0 weights up to 1.5B, and our CPU run shows the 25M model is easy to try. Amazon reports that [Claude Haiku 5.5](/posts/claude-haiku-5-5/) as translator beats having Haiku forecast directly on both speed and accuracy, so start with the cheaper translator, and, as with [NVIDIA's Kumo Tabular](/posts/nvidia-kumo-tabular/) for tables, treat the vendor's own leaderboard wins as a reason to test on your data, not as a result.
