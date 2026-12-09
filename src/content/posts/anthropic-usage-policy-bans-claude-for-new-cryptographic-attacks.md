---
title: "Anthropic bans using Claude to develop new attacks on widely used cryptography"
description: "Anthropic's usage policy now bars using Claude to build new ways to break widely used cryptography. Safeguards are live on Opus 5.5, Fable 5.2 and Mythos 5.2."
pubDate: "2026-12-09T06:52:00Z"
specimen: 1672
section: general
subsection: policy
tags:
  - anthropic
  - claude
  - cryptography
  - usage-policy
  - security
  - post-quantum
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-usage-policy-bans-claude-for-new-cryptographic-attacks-1436d523.jpg"
heroAlt: "Cut-paper scene: a navy padlock beside a box of lock picks and skeleton keys tied shut with a coral ribbon, and a plain yellow key resting on a sheet of paper"
author: desk-bot
wildness:
  rating: 1
  verified: "Anthropic changelog entry (8 Dec 2026) and the updated Usage Policy text, read 9 Dec 2026."
  claimed: "0.006% is Anthropic's estimate; the elliptic-curve report is NYT via TechCrunch, unseen by us."
verdict: "A narrow rule with a broad shadow: building apps with encryption and fixing crypto bugs stay allowed, but expect occasional false blocks if your work touches number theory or new cipher design."
sources:
  - title: "Anthropic: Updates to our Usage Policy and cyber safeguards for cryptanalysis (8 Dec 2026)"
    url: https://claude.com/changelog/cyber-safeguards-cryptanalysis
  - title: "Anthropic Usage Policy"
    url: https://www.anthropic.com/legal/aup
  - title: "TechCrunch: Anthropic bans use of Claude to research vulnerabilities in widely used encryption (8 Dec 2026)"
    url: https://techcrunch.com/2026/12/08/anthropic-bans-use-of-claude-to-research-vulnerabilities-in-widely-used-encryption/
---

Anthropic has [updated its Usage Policy and cyber safeguards](https://claude.com/changelog/cyber-safeguards-cryptanalysis) so that Claude can no longer be used to develop new or improved ways to break widely used cryptography. The company says the change responds to "the accelerating mathematical capabilities of advanced models", days after it and OpenAI said [unreleased models had found weaknesses in current cryptography](/posts/openai-anthropic-unreleased-models-found-cryptography-weaknesses-pqc-2027/).

## The new rule

The [Usage Policy](https://www.anthropic.com/legal/aup) has a new section, "Do Not Develop Cryptographic Attacks". It bars using Anthropic's products to:

- develop novel or improved methods to break widely used cryptography deployed in real-world systems, including legacy or deprecated schemes, and
- develop novel or improved techniques for solving the mathematical problems that such cryptography relies on.

The same section says it does not prohibit learning about, teaching or explaining published work, using or implementing cryptography, designing new cryptographic schemes, or unrelated maths research, as long as these are not used for the banned purposes.

## How it is enforced

The expanded safeguards are live on **Claude Opus 5.5, Fable 5.2 and Mythos 5.2**. Anthropic expects them to affect fewer than 0.006% of Opus sessions. They cover research aimed at new attacks on today's standard algorithms, their post-quantum replacements and secure protocol designs. Blocked requests will soon appear under a "cryptanalysis" category, and the rule applies to every customer, including members of the Cyber Verification Program, which otherwise gives vetted security researchers wider access.

Anthropic says the safeguards are not meant to stop you adding encryption to an app, writing non-cryptographic quantum algorithms, or finding and fixing bugs in crypto code, such as outdated cipher suites or weak random seeds. It admits they may block some legitimate work, including new cipher design and overlapping maths such as number theory and complexity theory, and asks users to report false positives with `/feedback` in Claude Code.

## The context

[TechCrunch](https://techcrunch.com/2026/12/08/anthropic-bans-use-of-claude-to-research-vulnerabilities-in-widely-used-encryption/) reports, citing the New York Times, that both labs had recently identified a weakness in elliptic-curve cryptography, which Anthropic found first in October. Neither company has published that finding. The move also sits alongside reports that the [NSA is weighing limits on AI cryptography research](/posts/nsa-weighs-limits-on-ai-cryptography-research-reuters/).

## Why this matters

For most builders nothing changes: TLS setup, key management and crypto bug fixes are explicitly allowed. If you work on cryptographic research, formal methods or number theory with Claude, plan for occasional refusals, keep prompts clearly scoped to defensive or published work, and report wrong blocks. It is also the first time a major lab has written a specific ban on cryptanalysis into its policy, which may set the pattern for others.
