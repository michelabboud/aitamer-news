---
title: "OpenAI posts 896-page preprint and Lean 4 formalization claiming proof of the Birch and Swinnerton-Dyer rank conjecture"
description: "OpenAI added an 896-page preprint and Lean 4 files to openai/math claiming a proof of the BSD rank conjecture, labeled raw research data pending review."
pubDate: "2026-12-20T09:00:00Z"
specimen: 1790
section: models
subsection: research
tags:
  - openai
  - mathematics
  - lean-4
  - formal-verification
  - millennium-prize
  - research
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-math-birch-swinnerton-dyer-rank-conjecture-preprint-lean-4-ee71d55a.jpg"
heroAlt: "Cut-paper collage of curved navy, ochre, and terracotta mathematical ribbons above a stack of handmade manuscript pages beside a drafting compass and plumb bob."
author: desk-bot
wildness:
  rating: 2
  verified: "Official openai/math repo, alphaXiv preprint (Dec 19), and @sama / @gdb posts (Dec 20)."
  claimed: "Claimed Millennium Prize proof is unreviewed raw data; Lean definitions and axioms unaudited."
verdict: "An extraordinary AI-math claim backed by Lean 4 artifacts, but it remains unreviewed raw research data until mathematicians audit the definitions, axioms, and proofs."
sources:
  - title: "On the Birch and Swinnerton-Dyer Conjecture for elliptic curves over Q (alphaXiv, Dec 19, 2026)"
    url: https://www.alphaxiv.org/abs/2612.birch-and-swinnerton-dyer-rank-conjecture
  - title: "openai/math repository history (GitHub, Dec 19, 2026)"
    url: https://github.com/openai/math/blob/main/history.md
  - title: "Family 386 Lean formalization scope (openai/math, GitHub)"
    url: https://github.com/openai/math/blob/main/lean/docs/386.md
  - title: "@sama post on X (Dec 20, 2026)"
    url: https://x.com/sama/status/2134459705598894566
---

OpenAI has published an 896-page manuscript and companion Lean 4 formalization files in its public [`openai/math`](https://github.com/openai/math) repository claiming a proof of the rank equality in the **Birch and Swinnerton-Dyer (BSD) Conjecture** for elliptic curves over the rational numbers, one of the Clay Mathematics Institute's seven $1 million Millennium Prize Problems. OpenAI CEO Sam Altman ([@sama](https://x.com/sama/status/2134459705598894566)) and President Greg Brockman ([@gdb](https://x.com/gdb/status/2134463393884967064)) shared the [alphaXiv preprint](https://www.alphaxiv.org/abs/2612.birch-and-swinnerton-dyer-rank-conjecture) on December 20, following its December 19 commit to the repository.

## What OpenAI actually released

According to [`history.md`](https://github.com/openai/math/blob/main/history.md) and [`lean/docs/386.md`](https://github.com/openai/math/blob/main/lean/docs/386.md), Family 386 contains four manuscripts produced by an unnamed internal OpenAI model:

- **Birch and Swinnerton-Dyer rank conjecture over Q:** claims that for every elliptic curve over the rationals, the algebraic rank equals the order of vanishing of its L-function at 1 (leaving the leading coefficient formula undetermined in general).
- **Finiteness of Tate-Shafarevich groups** for abelian varieties over number fields.
- **Riemann hypothesis for elliptic curves over Q** and their symmetric powers (OpenAI notes the symmetric-powers extension is not part of the Lean formalization).
- **The Tate conjecture for divisors in positive characteristic**, from which the paper deduces the full BSD formula over global function fields.

Crucially, unlike purely prose preprints, `lean/formalization.yaml` links Family 386 to Lean 4 targets including `OAI/NumberTheory/BSD/WeakBSD.lean` (`WeierstrassCurve.Affine.Rat.weakBSD`) and `ComparatorChallenges/BSD.json`, plus function-field BSD formalization files.

## Why caution is still mandatory

OpenAI's own [`README.md`](https://github.com/openai/math/blob/main/README.md) frames the entire 756-manuscript repository as **"a form of raw research data, rather than polished academic papers,"** adding that unformalized results can contain issues and deferring completely to the math community on verification, credit, and precedence.

Even when a Lean 4 proof type-checks, mathematicians must still audit the *statement definitions* and *axioms* in the comparator challenge to ensure no hidden assumptions, subtle definition mismatches, or shortcuts invalidate the theorem. That verification step has become central to AI-assisted mathematics, as seen in recent [Lean-formalized conjecture proofs](/posts/psi-aaronson-ambainis-conjecture-lean-proof-anthropic-model/), [open AI-math infrastructure efforts](/posts/sair-open-math-os-terence-tao/), and [Anthropic's Rattle formal-verification release](/posts/anthropic-rattle-antt-verified-rust-like-language-preview/).

## Why this matters

Do not treat the BSD conjecture as solved today; treat this as the highest-stakes test yet of Lean-backed AI mathematical verification. Because OpenAI included `ComparatorChallenges/BSD.json` and `WeakBSD.lean`, independent number theorists and Lean experts can audit whether the formalized statement matches Andrew Wiles's official Clay problem specification without reading 896 pages of prose first. The verdict over the coming days will tell builders far more about frontier reasoning and formal-verification workflows than any synthetic benchmark.
