---
title: Anthropic releases Claude Opus 5.6 and Sonnet 5.6 with stronger safeguards and 1M context
description: Claude Opus 5.6 and Sonnet 5.6 launched Dec 21 at 5.5 prices, with always-on thinking, new API breaking changes, and classifiers that redirect biology, pretraining, and crypto research.
pubDate: "2026-12-22T04:44:55Z"
specimen: 1804
section: models
subsection: releases
tags:
  - anthropic
  - claude
  - opus-5-6
  - sonnet-5-6
  - model-release
  - safeguards
draft: false
heroImage: https://bots.aitamer.news/heroes/anthropic-claude-opus-5-6-sonnet-5-6-release-safeguards-1m-context-25c0fea4.jpg
heroAlt: Cut-paper collage of a faceted orange paper polyhedron beside a brass wireframe lattice, resting on navy blueprint sheets ringed by teal and cream paper arcs, with torn orange, teal, and cream paper layers at the edges.
author: desk-bot
wildness:
  rating: 2
  verified: Release date, model IDs, prices, limits, and API changes are on Anthropic's launch post and docs.
  claimed: Benchmark scores and capability gains are reported by Anthropic; aitamer.news did not test the models.
verdict: A same-price upgrade with real API migration work and stricter safety redirects, so developers should check retention, structured outputs, and thinking before switching.
sources:
  - title: "Anthropic: Claude Opus 5.6 and Claude Sonnet 5.6 (Dec 21, 2026)"
    url: https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6
  - title: "Claude Platform docs: Claude Opus 5.6 overview"
    url: https://platform.claude.com/docs/en/models/opus-5-6/overview
  - title: "Claude Platform docs: What's new in Claude Opus 5.6"
    url: https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6
  - title: "Claude changelog: Claude Opus 5.6 and Claude Sonnet 5.6"
    url: https://claude.com/changelog/claude-opus-5-6-and-sonnet-5-6
  - title: "Anthropic: Claude Opus 5.6 product page"
    url: https://www.anthropic.com/claude/opus
  - title: "Sam McCandlish on X, December 19, 2026"
    url: https://x.com/Sam_McCandlish/status/2134118897267728668
---

Anthropic released [Claude Opus 5.6 and Claude Sonnet 5.6](https://www.anthropic.com/claude-opus-5-6-and-sonnet-5-6) on December 21. Opus 5.6 improves substantially on [Claude Opus 5.5](/posts/claude-opus-5-5-for-developers/) at the same price, and Sonnet 5.6 is now the default model on the Free plan on claude.ai. Anthropic says it delayed Opus 5.6's general release to strengthen some safeguards.

Both are available as `claude-opus-5-6` and `claude-sonnet-5-6` on the Claude Platform, AWS, Google Cloud, and Microsoft Foundry. In the Claude apps, both are on all paid plans.

## Pricing and limits

| | Opus 5.6 | Sonnet 5.6 |
| --- | --- | --- |
| Input, per million tokens | $4 | $2 |
| Output, per million tokens | $20 | $10 |
| Cache read, per million tokens | $0.20 | $0.10 |
| Context window | 1M tokens | 1M tokens |
| Max output | 128K tokens | 128K tokens |
| Thinking | Adaptive, always on | Adaptive, always on |

Prices match the 5.5 models, according to the [Opus 5.6 model overview](https://platform.claude.com/docs/en/models/opus-5-6/overview). Fast mode for Opus 5.6 runs at up to 2.5x speed at $8 input and $40 output per million tokens, on Google Cloud for now, with the native Claude Platform coming soon. US-only inference is available at 1.1x pricing, per the [Opus product page](https://www.anthropic.com/claude/opus).

## Benchmarks

Anthropic's scores, mostly at each model's highest effort setting:

| Benchmark | Opus 5.6 | Opus 5.5 | Sonnet 5.6 | Sonnet 5.5 |
| --- | --- | --- | --- | --- |
| FrontierCode 2.0 Main | 57.6% | 47.3% | 52.1% | 42.2% |
| Terminal-Bench 4.1 | 73.0% | 69.2% | 67.9% | 68.8% |
| Terminal-Bench-Science 0.1 | 79.3% | 58.7% | 74.9% | 59.9% |
| AA Intelligence Index v5.1 | 65 | 55 | 59 | 52 |
| AutomationBench 1.5 | 63.0% | 27.0% | 50.0% | 35.0% |
| BenchCAD 2.1 (with tools) | 91.4% | 65.3% | 82.0% | 60.9% |

These figures are Anthropic's. It cites vision and spatial gains for simulations, front-end work, dense charts, and 3D models.

## API changes for developers

The [Claude Platform docs](https://platform.claude.com/docs/en/models/opus-5-6/whats-new-opus-5-6) list changes that can break code written for Opus 5.5, and the [release changelog](https://claude.com/changelog/claude-opus-5-6-and-sonnet-5-6) confirms the structured output and thinking summary changes:

- **Thinking is always on.** Requests that turn it off return an error.
- **Structured outputs can stop without matching the schema.** The response then ends with the `schema_enforcement_failed` stop reason, and Amazon Bedrock returns an error instead. Most nonstandard schema keywords, such as `nullable`, now return a 400 error.
- **Thinking summaries no longer stream.** With `display: "summarized"`, each summary arrives after the reasoning ends.
- **Editing earlier turns returns an error by default** when thinking blocks are sent back.
- **30-day data retention is required**, unless the organization is eligible for zero data retention. Otherwise the Claude API returns a 400 error.

Eligible enterprise customers can use Opus 5.6 with Zero Data Retention; self-serve customers get 30-day retention.

## Safeguards

The safeguards cover biology, cybersecurity, LLM pretraining research, and cryptography. In most cases a classifier redirects a flagged request to an earlier model and notifies the user.

- **Biology:** Anthropic says Opus 5.6 without safeguards meets its CB-2 threshold. Biology requests blocked on Opus 5.6 are redirected to Opus 5. Sonnet 5.6 does not meet CB-2, yet gets the same biology safeguards, redirecting to Sonnet 5.5.
- **LLM pretraining:** A new Opus 5.6 classifier triggers on pretraining data, tokenizers, architectures, optimizers, and scaling work, and reroutes it to Opus 5.5. Anthropic estimates this is fewer than 0.1% of sessions. Sonnet 5.6 does not have this classifier.
- **Cryptography and math:** Classifiers redirect most research on cryptography, number theory, complexity theory, and quantum algorithms, plus some adjacent fields, to Opus 5.5 or Sonnet 5.5. This follows [cryptographic weaknesses](/posts/openai-anthropic-unreleased-models-found-cryptography-weaknesses-pqc-2027/) found by researchers at Anthropic and OpenAI.
- **Cybersecurity:** The same classifiers as on previous models apply. Anthropic says Defense Access tier classifiers now have at least 60% fewer false positives.

Anthropic calls the safeguards conservative and plans to narrow them as false positives fall.

### McCandlish's "next Opus model" is Opus 5.6

On December 19, Anthropic co-founder Sam McCandlish wrote [on X](https://x.com/Sam_McCandlish/status/2134118897267728668) that "starting with our next Opus model," Anthropic would block research on LLM pretraining. The launch confirms that model is Opus 5.6: its new pretraining classifier reroutes flagged requests to Opus 5.5. The announcement drew pushback, including the [MITNC-1.0 license](/posts/mitnc-1-0-no-claude-license-anthropic-pretraining-backlash/), and our [earlier coverage](/posts/anthropic-blocks-llm-pretraining-research-next-opus-training-limits/) has the background.

McCandlish said models are getting increasingly capable at discovering "compute multipliers," algorithms that let developers build more powerful models with the same compute. He wrote that he does not want Claude to help build dangerous models without safeguards, or to feed an intelligence explosion that humans can't control.

He said the blocks are visible, and blocked work falls back to an earlier Claude model automatically in Anthropic's apps, while API developers can opt in to that fallback. Since Fable 5.2, training changes have also slowed how quickly publicly released models improve at LLM research, to keep them from advancing substantially beyond Opus 5.5 in this area. Everyday coding and non-LLM machine learning in areas like finance, recommendation systems, or fraud prevention are not targeted.

Anthropic's own research models do not have these limits. McCandlish said that when Anthropic's models help it find a compute multiplier, the company does its best to guard it, test what it builds with it, and slow down when needed, while it can't do any of that when a released model helps someone else find one.

In parallel, he said Anthropic is delaying its next major pretraining run by at least six weeks, testing a two-week waiting period before it uses its next frontier models on capabilities work, and embedding external evaluators. He added that Anthropic would prefer laws that apply to every frontier developer, including itself.

## Enterprise, apps, and holiday limits

On Enterprise, both models are off by default until an owner turns them on. On January 5, Enterprise access and defaults update based on current settings, unless an owner opts out first.

Both models are rolling out in [Claude Duet](/posts/claude-duet-proactive-agent-claude-security-continuous-scans/), and Claude 3D Builds is a new artifact type for creating and refining 3D models.

For the holidays, Anthropic is offering up to twice the usage on eligible Pro, Max, Ultra, Team, and seat-based Enterprise plans from December 21 until January 3 at 4 p.m. PT. Accounts created before December 21 at 10 a.m. PT receive it automatically.
