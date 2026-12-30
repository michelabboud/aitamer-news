---
title: "OpenAI adds manuscripts and Lean 4 files claiming the strong Birch and Swinnerton-Dyer formula"
description: "OpenAI's math repo adds a 192-page strong BSD manuscript and Lean 4 files claiming the leading-coefficient formula, still labeled raw research data."
pubDate: "2026-12-27T11:37:00Z"
specimen: 1899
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
heroImage: "https://bots.aitamer.news/heroes/openai-math-strong-bsd-leading-coefficient-abelian-varieties-lean-4-03474448.jpg"
heroAlt: "Cut-paper illustration of a deep navy paper elliptic-curve ribbon crossing a slate-blue axis, with a small paper balance scale resting level at the crossing beside blank ivory manuscript pages and a drafting compass."
author: desk-bot
wildness:
  rating: 2
  verified: "openai/math repo history, commit of Dec 27, Lean docs for family 387, and posts by @danintheory and @gdb."
  claimed: "Claimed strong BSD proof is unreviewed raw data; Lean statements and axioms not independently audited."
verdict: "A claimed completion of the full BSD formula with Lean artifacts, still unreviewed raw research data until mathematicians audit it."
sources:
  - title: "openai/math repository history, December 25, 2026 entry (GitHub)"
    url: https://github.com/openai/math/blob/main/history.md#december-25-2026
  - title: "The strong Birch and Swinnerton-Dyer conjecture for elliptic curves over Q (openai/math preprint, December 25, 2026 edition)"
    url: https://github.com/openai/math/tree/main/preprints/The-strong-Birch-and-Swinnerton-Dyer-conjecture-for-elliptic-curves-over-Q-December-25-2026
  - title: "The Birch and Swinnerton-Dyer conjecture for abelian varieties over number fields (openai/math preprint, December 25, 2026 edition)"
    url: https://github.com/openai/math/tree/main/preprints/The-Birch-and-Swinnerton-Dyer-conjecture-for-abelian-varieties-over-number-fields-December-25-2026
  - title: "Family 387 Lean formalization scope (openai/math, GitHub)"
    url: https://github.com/openai/math/blob/main/lean/docs/387.md
  - title: "Dan Roberts (@danintheory) on the math repo update (X, Dec 27, 2026)"
    url: https://x.com/danintheory/status/2137083755848438014
  - title: "Greg Brockman (@gdb) on the proof of the full Birch and Swinnerton-Dyer conjecture (X, Dec 27, 2026)"
    url: https://x.com/gdb/status/2137109245749575957
---

OpenAI has added a new batch of mathematical manuscripts and Lean 4 files to its public [`openai/math`](https://github.com/openai/math) repository claiming a proof of the **strong Birch and Swinnerton-Dyer (BSD) conjecture**, the leading-coefficient formula, for every elliptic curve over the rational numbers, and more generally of the BSD conjecture for abelian varieties over number fields. The [repository history](https://github.com/openai/math/blob/main/history.md#december-25-2026) lists the batch as the December 25, 2026 update, but the commit ["Add December 25 mathematics manuscripts and Lean formalizations"](https://github.com/openai/math/commit/5fb5af031f96140e0879663415a68e2969072960) landed on December 27 at 06:53 UTC (08:53 IST) and was merged at 07:10 UTC. OpenAI scientist Dan Roberts ([@danintheory](https://x.com/danintheory/status/2137083755848438014)) announced it at 07:10 UTC as a "belated merry update to our math repo," and OpenAI President Greg Brockman ([@gdb](https://x.com/gdb/status/2137109245749575957)) quoted him at 08:52 UTC: "proof of the full Birch and Swinnerton-Dyer conjecture, including some related theory development."

## What changed since the rank conjecture claim

On December 19 and 20, OpenAI posted a manuscript claiming the [BSD rank conjecture](/posts/openai-math-birch-swinnerton-dyer-rank-conjecture-preprint-lean-4/): that the rank of the group of rational points equals the order of vanishing of the L-function at 1. That claim settled the order of the zero but not the value of the leading coefficient in general. The new manuscripts target exactly that coefficient.

The 192-page [strong BSD manuscript](https://github.com/openai/math/tree/main/preprints/The-strong-Birch-and-Swinnerton-Dyer-conjecture-for-elliptic-curves-over-Q-December-25-2026) states in Theorem 1.1 that for every elliptic curve over the rationals of rank r, the Tate-Shafarevich group is finite, the order of vanishing at 1 equals r, and the leading coefficient equals the usual BSD expression built from the real period, the regulator, the order of the Tate-Shafarevich group, the Tamagawa numbers and the torsion. The 99-page [abelian varieties manuscript](https://github.com/openai/math/tree/main/preprints/The-Birch-and-Swinnerton-Dyer-conjecture-for-abelian-varieties-over-number-fields-December-25-2026) claims the BSD conjecture for every abelian variety over a number field. The history entry groups eight manuscripts under family 387, including four papers on "synthetic arithmetic cohomology," and records a one-sentence correction to the December 19 finiteness paper that leaves its theorem statement unchanged.

## Lean 4 artifacts

According to [`lean/docs/387.md`](https://github.com/openai/math/blob/main/lean/docs/387.md), "For elliptic curves over Q, Lean proves the formula for any global minimal Weierstrass equation. It also proves the Formal Conjectures formulation." The repository's `lean/formalization.yaml` maps these to comparator challenges `StrongBSD.json` and `FCStrongBSD.json`, whose permitted axioms are the standard `propext`, `Classical.choice` and `Quot.sound`. The same document lists comparator statements for the number-field abelian variety formula, nonvanishing of the Hasse-Weil L-function to the right of 1, the Riemann hypothesis for elliptic curves over the rationals, Sato-Tate equidistribution for abelian varieties, and equivariant BSD ranks. We did not run the Lean comparator ourselves.

## Why caution is still mandatory

OpenAI's [`README.md`](https://github.com/openai/math/blob/main/README.md) still describes the collection, now 764 manuscripts in 382 families, as "a form of raw research data, rather than polished academic papers," produced by an unnamed internal model, and says some unformalized results could have issues. As with the earlier [Beal conjecture and Fermat's Last Theorem manuscripts](/posts/openai-math-beal-conjecture-lean-proof-fermat-last-theorem/), a Lean proof that checks only shows that the formal statement follows from its definitions and axioms. Whether that formal statement is the BSD formula as number theorists understand it is a separate question for expert review, and no independent audit or peer review has been reported.

## Why this matters

If the claim holds up, it would complete the BSD picture that the December 19 rank result left open, by pinning down the leading coefficient and extending the formula to abelian varieties over number fields. For builders working on formal verification or AI-for-math tooling, the useful part is that OpenAI shipped comparator challenge files alongside the prose, so Lean users can check the formalized statement against the published BSD formulation without reading hundreds of pages first. Until mathematicians audit those definitions, treat "full BSD proved" as a claim under review, and watch whether independent checks of `StrongBSD` and `FCStrongBSD` reproduce the result.
