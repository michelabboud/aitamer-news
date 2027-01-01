---
title: "Google adds cryptanalysis safeguards to Gemini Carbon and Neon, with a policy update to follow"
description: "Google DeepMind is rolling out safeguards that stop Gemini Carbon and Neon helping break widely used cryptography. Defensive and textbook work stays allowed."
pubDate: "2026-12-27T19:37:00Z"
specimen: 1901
section: general
subsection: security
tags:
  - google
  - gemini
  - google-deepmind
  - cryptography
  - usage-policy
  - security
  - post-quantum
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-gemini-cryptanalysis-safeguards-carbon-neon-prohibited-use-policy-6bedbabe.jpg"
heroAlt: "Cut-paper scene: a slate blue gate stops a rust-red crowbar short of a cream padlock, while a new lattice-built lock and a closed book sit on a teal workbench behind it."
author: desk-bot
wildness:
  rating: 1
  verified: "Google DeepMind post and Google's Prohibited Use Policy page, both read 27 Dec 2026."
  claimed: "The 'limited number of very specific requests' impact is Google's own estimate."
verdict: "Same idea as Anthropic's December rule, with live safeguards first and the policy text still to come. Post-quantum migration work is explicitly fine; novel attack research on Gemini is not."
sources:
  - title: "Google DeepMind: Dedicated cryptanalysis safeguards for Gemini (27 Dec 2026)"
    url: https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/
  - title: "Google Generative AI Prohibited Use Policy"
    url: https://policies.google.com/terms/generative-ai/use-policy
  - title: "IACR Board statement on AI and the future of open cryptographic research (21 Dec 2026)"
    url: https://iacr.org/policy/ai_statement.html
---

Google DeepMind says it has [started rolling out dedicated cryptanalysis safeguards](https://deepmind.google/blog/dedicated-cryptanalysis-safeguards-for-gemini/) on its latest Gemini models, which it names as Carbon and Neon. The guardrails are meant to stop people using Gemini to break widely used cryptographic schemes. Google says it will also update its Generative AI Prohibited Use Policy to make that ban more explicit.

## What gets blocked

Google lists three things the safeguards are intended to prevent:

- breaking widely used cryptographic schemes,
- weakening the hardness assumptions that cryptography relies on, and
- reducing the gap between computational complexity classes in ways that affect cryptography.

The company ties the move to the 2 December advisory from the NSA, CISA and the Office of the National Cyber Director urging a faster move to post-quantum encryption, and to the pledge it made with seven other companies to support that transition, which we [covered at the time](/posts/tech-firms-back-us-post-quantum-guidance-nsa-advisory/).

## What stays allowed

Google says it tried to keep the impact small and expects the guardrails to affect "a limited number of very specific requests". It gives no figure. According to the post:

- Defenders can still use Gemini to port code to post-quantum cryptography and to secure software with cryptographic libraries.
- Security reviews, hardening rewrites and defensive security operations continue as before.
- Educational and textbook study of cryptography and cryptanalysis algorithms stays supported, as does help generating and checking mathematical proofs. Google points to its [formal verification of the Signal protocol with AlphaProof Code](/posts/deepmind-alphaproof-code-signal-libsignal-lean-proofs/).

Google admits that guardrails like these "can occasionally result in unnecessary refusals" and says it is refining them to cut false positives. It also says it keeps working with defenders through its Fairwind Program, the same trusted-partner track that got [Gemini 4 Carbon first](/posts/gemini-4-carbon-cyber-defenders-first/).

## The policy text is not there yet

The post says Google "will be updating" the policy, so the safeguards come first. When we checked the [Generative AI Prohibited Use Policy](https://policies.google.com/terms/generative-ai/use-policy) on 27 December, it still showed "Last Modified: December 17, 2024" and had no cryptography-specific section.

## Not everyone agrees with filters like this

Six days earlier, the board of the International Association for Cryptologic Research [published a statement](https://iacr.org/policy/ai_statement.html) on AI and open cryptographic research. It does not name Google. It argues that automated safeguards "cannot reliably distinguish" design, evaluation and attack work "by examining individual queries", and that they risk obstructing foundational mathematics and computer science.

## Why this matters

Google now matches the line [Anthropic drew for Claude on 8 December](/posts/anthropic-usage-policy-bans-claude-for-new-cryptographic-attacks/), with one difference builders should note: Anthropic published its policy text and an impact estimate together, while Google switched on safeguards before the policy wording exists. If you use Gemini for post-quantum migration or crypto library work, nothing in Google's post says that should change. If your work touches number theory, complexity theory or new cipher analysis, expect some refusals on Carbon and Neon, and watch the policy page for the final wording.
