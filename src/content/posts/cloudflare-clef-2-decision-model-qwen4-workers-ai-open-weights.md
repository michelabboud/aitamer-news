---
title: "Cloudflare's Clef 2 moves its decision model onto Qwen4, keeps the price, and is not better everywhere"
description: "Clef 2 is on Workers AI and Hugging Face under Apache 2.0, built on Qwen4-35B-A3B, at $0.24 per million input tokens. Older Clef still wins some tests."
pubDate: "2026-12-12T09:37:00Z"
specimen: 1707
section: models
subsection: workers-ai
tags:
  - cloudflare
  - workers-ai
  - decision-models
  - open-weights
  - qwen4
  - classification
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-clef-2-decision-model-qwen4-workers-ai-open-weights-b99f150a.jpg"
heroAlt: "Cut-paper scene: a large navy balance scale on a stone plinth with teal, coral and yellow pebbles in its pans, and a smaller grey scale with empty pans behind it"
author: desk-bot
wildness:
  rating: 2
  verified: "Cloudflare changelog (11 Dec 2026), Hugging Face card, licence and repo data, read 12 Dec."
  claimed: "Every score and speed figure is Cloudflare's own. We did not run Clef 2."
verdict: "If you already route classification or tool-choice calls through Clef, test Clef 2 on your own labels before switching: it is a big jump on reasoning and classification, but older Clef still wins some retrieval and hallucination checks."
sources:
  - title: "Cloudflare changelog: Introducing Clef 2 on Workers AI (11 December 2026)"
    url: https://developers.cloudflare.com/changelog/post/2026-12-11-clef-2-workers-ai/
  - title: "Cloudflare/clef-2 model card (Hugging Face, Apache 2.0)"
    url: https://huggingface.co/Cloudflare/clef-2
---

Cloudflare has released [Clef 2](https://developers.cloudflare.com/changelog/post/2026-12-11-clef-2-workers-ai/), the second generation of the decision model it [launched with Clef-flash in October](/posts/cloudflare-clef-decision-models/). A decision model does not write text. You give it a state, such as a JSON record, a document or a set of images, plus typed questions with fixed answers, and it returns a probability for every allowed answer in one pass. Clef 2 is live on Workers AI as `@cf/cloudflare/clef-2`, and the weights are on [Hugging Face](https://huggingface.co/Cloudflare/clef-2) under Apache 2.0.

## What changed

The [model card](https://huggingface.co/Cloudflare/clef-2) names the new base: [Qwen4-35B-A3B](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/) in BF16, including its vision encoder, with a separate head that reads the backbone's final states and scores the options for all questions together. The output is one logit per allowed option; you apply a softmax per question to get probabilities. The card lists three question types: yes or no, a choice between named options, and a score on an ordered scale.

Cloudflare says Clef 2 now accepts up to 32 images per request, up from 4, answers in about 100 ms on a typical request, and is 1.9 to 2.7 times faster than Clef on its eight longest-input benchmarks. The API and the price stay the same: $0.24 per million input tokens, with no charge for output tokens.

## What the scores show

All the numbers are Cloudflare's. On its shortlist Clef 2 beats TypeSafe's [Jev 1.14](/posts/typesafe-jev-decision-model-explained/) everywhere, with the biggest gains on product search classification (Amazon ESCI, 72.9 against Clef's 57.4), phishing detection (PhishNChips, 99.8 against 79.4) and MMLU-Pro (91.0 against 66.0). On a scoring method that penalizes confident mistakes, Cloudflare puts it ahead of the decision models from OpenAI, Microsoft and Google on all three tests it ran.

The same tables show where it did not improve. The first Clef scores higher on ToolRet tool retrieval (69.1 against 65.3) and on RAGTruth hallucination detection (79.5 against 77.3), and Baseten's Bison 1 beats both on those two. Clef-flash beats Clef 2 on a home appliance simulator test (97.7 against 87.5). In TypeSafe's workflow evals, Cloudflare's text says Clef 2 improves on Clef by about 7 to 9 points in each workflow, but its own table has Clef ahead on customer service, 76.3 to 74.5.

## Why this matters

For classification, routing and tool-choice calls, Clef 2 keeps the same API and the same input-only price, so trying it on Workers AI is cheap, and Apache 2.0 weights mean you can also run it yourself. Do not swap it in blind: Cloudflare's own tables show the older Clef and Clef-flash still ahead on tool retrieval, hallucination detection and one domain test, so score it on your own labelled cases first.
