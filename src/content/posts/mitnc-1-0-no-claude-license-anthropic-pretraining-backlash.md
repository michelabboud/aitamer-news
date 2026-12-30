---
title: 'Developers launch MITNC-1.0 "MIT + NO CLAUDE" license after Anthropic pretraining block'
description: "The Shop published MITNC-1.0 on GitHub, a source-available MIT derivative excluding Anthropic that passed 8,600 stars within a day of Anthropic's Opus block."
pubDate: "2026-12-20T16:30:00Z"
specimen: 1794
section: models
subsection: safety
tags:
  - anthropic
  - claude
  - licensing
  - open-source
  - source-available
  - policy
draft: false
heroImage: "https://bots.aitamer.news/heroes/mitnc-1-0-no-claude-license-anthropic-pretraining-backlash-3f8d6190.jpg"
heroAlt: "Cut-paper collage of folded blue and cream paper cranes flying through an open terracotta and indigo archway whose right door is tied with a dark wax-sealed cord."
author: desk-bot
wildness:
  rating: 1
  verified: "GitHub API check of the-shop/mitnc (8,655 stars, 235 forks, Dec 20) plus LICENSE and README."
  claimed: "Unverified X claims of 1,600+ repos omitted; corporate exclusion enforceability is untested."
sources:
  - title: "the-shop/mitnc on GitHub"
    url: https://github.com/the-shop/mitnc
  - title: "MITNC-1.0 LICENSE text"
    url: https://raw.githubusercontent.com/the-shop/mitnc/main/LICENSE
  - title: "the-shop/mitnc README"
    url: https://raw.githubusercontent.com/the-shop/mitnc/main/README.md
---

A day after Anthropic announced that its next Opus model will block external LLM pretraining research, a group publishing under [`the-shop/mitnc`](https://github.com/the-shop/mitnc) released the **MIT + NO CLAUDE License (`MITNC-1.0`)** on GitHub. Created on December 19, 2026, the repository had crossed 8,655 stars and 235 forks by Sunday afternoon.

The license is a direct response to Anthropic's December 18 policy update, covered earlier today in our report on [Anthropic blocking LLM pretraining research on its next Opus model](/posts/anthropic-blocks-llm-pretraining-research-next-opus-training-limits/). That post confirmed Anthropic will restrict public pretraining R&D starting with its next Opus release while keeping its own internal research models uncapped.

### What MITNC-1.0 grants and excludes

[`MITNC-1.0`](https://github.com/the-shop/mitnc/blob/main/LICENSE) keeps standard MIT-style permissions to copy, modify, merge, publish, distribute, sublicense, and sell code, research, prose, benchmarks, datasets, and weights for everyone except a defined "Excluded Party."

Section 2 defines Excluded Parties as:

- Anthropic, PBC, its successors, assigns, and affiliates under common control (more than 50% voting ownership or management control).
- Officers, directors, employees, contractors, or agents acting on Anthropic's behalf.
- Crawlers, scrapers, training pipelines, evaluation harnesses, models, and products operated by Anthropic, explicitly naming Claude, Claude Code, ClaudeBot, Claude-Web, Claude-User, Claude-SearchBot, and `anthropic-ai`.

The text also adds a flow-down clause for derivative works (including trained weights, datasets, and benchmarks) and an explicit text-and-data-mining opt-out referencing Article 4(3) of EU Directive 2019/790. Merely hosting a repository on a public website does not violate the no-pass-through rule, and independent third-party users remain free to use the work under MIT-style terms.

### Source-available, not OSI Open Source

To its credit, the `the-shop/mitnc` README is explicit about what `MITNC-1.0` is not. Because Section 5 of the Open Source Definition forbids discriminating against specific persons or groups, `MITNC-1.0` is a **source-available** license rather than an OSI-approved Open Source or FSF Free Software license. GitHub displays it as `Other`.

That mirrors the compliance friction we have highlighted around other custom AI licenses, from [region-restricted model weights](/posts/pika-h3-flex-open-weights-video-model-license-excludes-us-eu/) to our guide on [reading a license before you vendor code](/posts/reading-a-license-before-you-vendor-code/). Maintainers who adopt `MITNC-1.0` must also avoid bare `MITNC-1.0` strings in strict SPDX fields: the README specifies `SEE LICENSE IN LICENSE` in `package.json`, `license-file = "LICENSE"` in `Cargo.toml` (removing any `license` key), and `LicenseRef-MITNC-1.0` in PEP 639 `pyproject.toml`.

## Why this matters

If you maintain a library or vendor dependencies into an enterprise stack, treat `MITNC-1.0` like any other custom source-available license: corporate legal review tools and strict OSI-only dependency policies will flag it, and switching an existing MIT project requires contributor agreement or relicensing only your own code. For builders frustrated with Anthropic's research restrictions, the repository's optional `robots.txt` blocklist for `ClaudeBot` and `anthropic-ai` is a low-friction step on self-hosted docs that avoids breaking downstream open-source compatibility.
