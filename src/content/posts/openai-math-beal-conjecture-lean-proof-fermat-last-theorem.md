---
title: "OpenAI's math repo claims a proof of Beal's conjecture and says its Lean proof also gives Fermat's Last Theorem"
description: "OpenAI added manuscripts dated 14 December claiming a proof of Beal's conjecture, with a separate Lean proof of Beal and Fermat's Last Theorem."
pubDate: "2026-12-15T14:07:00Z"
specimen: 1747
section: models
subsection: research
tags:
  - openai
  - math
  - lean
  - formal-verification
  - number-theory
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-math-beal-conjecture-lean-proof-fermat-last-theorem-9f0f93c6.jpg"
heroAlt: "Cut-paper scene: three cream paper block towers of two, three and five cubes stand in a loop of rust-red ribbon, joined by a translucent pale-blue paper arc, on torn sand, blue and teal paper."
author: desk-bot
wildness:
  rating: 3
  verified: "openai/math history, README, Beal manuscript, Lean scope note and Comparator files, read 15 Dec."
  claimed: "The proof is OpenAI's claim; we found no independent expert check or outside Lean run yet."
verdict: "A big claim with a machine-checkable core. The Lean proof covers Beal's conjecture and Fermat's Last Theorem, not the companion results, and outside checks are still to come."
sources:
  - title: "openai/math: history (December 14, 2026 entry)"
    url: https://github.com/openai/math/blob/main/history.md
  - title: "openai/math: Beal's conjecture and primes of order three (manuscript)"
    url: https://github.com/openai/math/tree/main/preprints/Beals-conjecture-and-primes-of-order-three-December-14-2026
  - title: "openai/math: Lean formalization scope for family 385"
    url: https://github.com/openai/math/blob/main/lean/docs/385.md
  - title: "openai/math: Beal.lean Comparator statement"
    url: https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Beal.lean
  - title: "openai/math: computational supplement for the Beal manuscript"
    url: https://github.com/openai/math/blob/main/preprints/Beals-conjecture-and-primes-of-order-three-December-14-2026/verification/README.md
  - title: "openai/math README"
    url: https://github.com/openai/math/blob/main/README.md
  - title: "GitHub: pull request #9, Add December 14 mathematics manuscripts and Lean formalizations"
    url: https://github.com/openai/math/pull/9
---

OpenAI has added manuscripts to its public [math repository](https://github.com/openai/math) that claim a proof of Beal's conjecture. The repo's [history](https://github.com/openai/math/blob/main/history.md) dates the batch 14 December 2026, and the [pull request](https://github.com/openai/math/pull/9) that added the files was merged on 15 December at 07:46 UTC. The [README](https://github.com/openai/math/blob/main/README.md) says the manuscripts were produced by "an unnamed internal OpenAI model."

## What is claimed

Beal's conjecture says that if x to the power i, plus y to the power j, equals z to the power k, in positive integers with all three exponents at least 3, then x, y and z share a common prime divisor. The main manuscript, [Beal's conjecture and primes of order three](https://github.com/openai/math/tree/main/preprints/Beals-conjecture-and-primes-of-order-three-December-14-2026), opens with "We prove Beal's conjecture." It notes that the case of equal exponents gives Fermat's Last Theorem, and it also reports solutions of the Nagell-Ljunggren equation in positive integers and of the signed Catalan equation over the rationals.

The history entry groups this paper with three companions under the family "Beal's conjecture and powerful progressions", which it says also settle the Erdős-Mollin-Walsh conjecture on three consecutive powerful integers. The height bounds the proof uses rely on two of those companions.

The batch builds on twelve manuscripts the repo added on 12 December. Its history lists, among them, papers titled "The abc conjecture", "Schanuel's conjecture" and "The extended Riemann hypothesis for Dedekind zeta functions", which the entry describes as an explicit bound for integer triples in the abc conjecture and a proof that the nontrivial zeros of every number field's Dedekind zeta function lie on the critical line, adding that the case of the rational numbers gives the Riemann hypothesis. Those are OpenAI's claims too, and we have not seen outside checks of them either.

## What the Lean proof covers

OpenAI's [scope note](https://github.com/openai/math/blob/main/lean/docs/385.md) says "Lean proves Beal's conjecture" and that, for equal exponents, this gives Fermat's Last Theorem. It adds that the Lean proof "differs from the proof in the first paper, and the formalization does not cover the main results of the other three papers." The target statement in [Beal.lean](https://github.com/openai/math/blob/main/lean/ComparatorChallenges/Beal.lean) is credited to the Formal Conjectures project and asks that the greatest common divisor of the three bases be greater than 1. A [computational supplement](https://github.com/openai/math/blob/main/preprints/Beals-conjecture-and-primes-of-order-three-December-14-2026/verification/README.md) replays the manuscript's finite searches, but says its programs do not verify the height inequalities.

We did not build or run the Lean project ourselves. The note is OpenAI's own account of what its formalization proves.

## The caveats OpenAI states

The README says the collection holds results "at different stages of verification", that "some of the unformalized results could have issues", and that the manuscripts are "best understood as a form of raw research data, rather than polished academic papers." It now lists 752 manuscripts in 380 families, with about 42% of top-line results formalized. We found no public check of this batch by outside number theorists as of 15 December.

## Why this matters

For builders, the useful lesson is about checking AI-written proofs: a Lean statement that anyone can rerun is a stronger signal than a long manuscript, but only for the statements it covers. Read the scope note before repeating "Lean verified". The repo has already [withdrawn three manuscripts after errors](/posts/openai-math-withdraws-three-manuscripts/), and its earlier [smooth 4D Poincaré claim](/posts/openai-model-disproves-smooth-4d-poincare-conjecture-preprints/) came with the same advice to wait for independent checks. Independent Lean checks of AI-assisted proofs do happen quickly, as with [Levent Alpöge's Claude-assisted Riemann Hypothesis proof](/posts/levent-alpoge-claude-riemann-hypothesis-lean-proof/).
