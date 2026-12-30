---
title: "Anthropic publishes tools for a Lean golden library, with a quantum topology library of 421 pinnacles"
description: "David Jordan and Anthropic release a Lean library of quantum topology plus cataloger, author, referee, and auditor tools for checking formal definitions."
pubDate: "2026-12-24T17:37:00Z"
specimen: 1854
section: general
subsection: research
tags:
  - anthropic
  - lean
  - formal-mathematics
  - quantum-topology
  - research
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-david-jordan-quantum-topology-lean-golden-library-76202e93.jpg"
heroAlt: "Cut-paper library shelf with an open book sending up looped and braided paper strands, beside a small ruler and magnifying glass."
author: desk-bot
wildness:
  rating: 2
  verified: "Anthropic guest post (Dec 23, 2026) and formal-math-library/quantum-topology GitHub README."
  claimed: "Spot-check error rates are author-reported; adversarial flags are unconfirmed by human review."
sources:
  - title: "Anthropic: Tools for building a golden library for all of mathematics"
    url: https://www.anthropic.com/research/tools-for-a-golden-library
  - title: "GitHub: formal-math-library/quantum-topology"
    url: https://github.com/formal-math-library/quantum-topology
---

Anthropic published a guest post on December 23, 2026, [Tools for building a golden library for all of mathematics](https://www.anthropic.com/research/tools-for-a-golden-library), by David Jordan, a math professor and quantum topologist. With Anthropic engineers, Jordan built a Lean library covering much of quantum topology, along with a toolkit for building, testing, and auditing formal mathematics. The library is on GitHub at [formal-math-library/quantum-topology](https://github.com/formal-math-library/quantum-topology), where the README says it is maintained by David Jordan and Shayne Longpre and is not an officially supported Anthropic product.

The post argues that the hard part of formalizing mathematics at scale is getting definitions right, not only proving theorems. Fermat's Last Theorem and the Riemann Hypothesis could be stated with definitions already in Mathlib, Lean's community library. By contrast, the cobordism hypothesis, which Jordan calls the most foundational result in his field, needed 15,661 lines of Lean written just to state it. The post follows earlier Lean work we covered, including [Levent Alpöge's Lean proof of the Riemann Hypothesis](/posts/levent-alpoge-claude-riemann-hypothesis-lean-proof/) and [OpenAI's Lean proof related to Fermat's Last Theorem](/posts/openai-math-beal-conjecture-lean-proof-fermat-last-theorem/).

The blog describes 421 pinnacles, made up of 385 landmark theorems and statements of 36 high-profile conjectures, resting on 1,819 supporting proven theorems, 58 related conjectures, and 24,957 definitions in 356,248 Lean files and about 77 million lines. The repository README gives a more detailed status breakdown: of the 421 pinnacles, 380 are fully proved, including the geometric Langlands equivalence in characteristic zero in the library's own formulation; 34 contain conjectures stated without proof; in 5, Lean contradicts the authors' reading of a listed result or part of one; one contains a result left open; and one is a published result not yet proved there. The work used Claude Opus 5.5, Claude Opus 5.6, and Claude Fable 5.2. GitHub lists Apache-2.0 and CC-BY-4.0 licenses for the repository.

Jordan explains why definitions need separate checks. A Lean proof is checked by the Lean kernel, but a model that cannot prove a statement may instead strengthen its hypotheses or weaken its conclusion while translating it, and still produce a valid proof of something else. One serious failure is vacuity, where a theorem's hypotheses inherited from library definitions are contradictory, so the theorem is technically true but useless. In random spot checks of six outside AI-generated libraries conducted December 10, about 1% of 13,605 sampled theorems and definitions had a critical or major error on average, ranging from 0.2% to 1.6%. Adversarial audits of those six and five more flagged 3,916 theorems and definitions with a critical or major error, which the post says have not yet been confirmed by human inspection.

The toolkit has four parts built from Python scripts and Markdown files. The **cataloger** crawls the literature and turns source passages, examples, and facts into kernel-backed tests without seeing the Lean definitions. The **author** writes definitions, statements, and proofs, and statements and definitions are locked once proof work begins. The **referee** checks whether each definition and statement matches its source, plants deliberate errors to test the tests, and returns only one-word verdicts to the author. The **auditor** inspects finished modules for failed tests, undetected planted errors, and known Lean pitfalls. The repository also includes an offline wiki explaining the pinnacles in English. The broader question of how journals should treat machine-checked proofs is discussed in [our piece on math journal proposals for Lean-verified proofs](/posts/math-journal-proposal-lean-verified-proofs/).

## Why this matters

For anyone using AI to formalize mathematics or specifications, the useful output here is the checking process, not only the library: tests derived from the source before the author sees them, locked statements during proof work, and planted errors that confirm the tests can fail. Teams building formal libraries with coding agents can copy that separation of roles to catch definitions that quietly change what a theorem says. Before relying on a pinnacle, check its status in the repository tables, because the README shows that not all 421 are fully proved.
