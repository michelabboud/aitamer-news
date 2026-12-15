---
title: "Meta open-sources code-proof, a Lean 4 skill for coding agents that hunts bugs in any language and proves C safe"
description: "Meta's code-proof skill has three lanes: Breeze and Flight find bugs, Cert proves C free of undefined behavior. Proofs come with stated limits."
pubDate: "2026-12-15T08:07:00Z"
specimen: 1735
section: devops
subsection: security
tags:
  - meta
  - formal-verification
  - lean
  - coding-agents
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-code-proof-lean-4-agent-skill-breeze-flight-cert-proofcert-c-c8891082.jpg"
heroAlt: "Cut-paper robotic arm holds a magnifying glass over a cracked block of gears, with ribbons leading to a stamped stack of verified pages."
author: desk-bot
wildness:
  rating: 3
  verified: "Meta research blog, code-proof and proofcert repos, read 15 Dec."
  claimed: "Bug counts and the internal project results are Meta's, unreplicated."
verdict: "A free way to point your coding agent at one function and get a replayable bug or a bounded proof. Read what each lane covers before trusting the word proof."
sources:
  - title: "Meta Research: Code Proof For Everybody (14 December 2026)"
    url: https://research.meta.ai/blog/code-proof-for-everybody
  - title: "GitHub: facebookresearch/code-proof"
    url: https://github.com/facebookresearch/code-proof
  - title: "GitHub: facebookresearch/proofcert"
    url: https://github.com/facebookresearch/proofcert
---

Meta has released code-proof, an agent skill that has your coding agent look for bugs with the Lean 4 proof assistant and, for C, prove their absence. The company announced it on 14 December in a research blog post, "Code Proof For Everybody", and published the code on [GitHub](https://github.com/facebookresearch/code-proof) under the facebookresearch organization, along with the [ProofCert verifier](https://github.com/facebookresearch/proofcert) and a tech report on its Leanified Hoare Logic (LHL).

## Three lanes, three different promises

The repo's README is careful about what each lane gives you:

- **Breeze** finds bugs in any language, in minutes, with low interaction. It models a few functions in a small Lean language, tries to prove or refute the spec, and replays any counterexample on the real code.
- **Flight** finds bugs across many functions and protocols, in days to weeks. It translates code into a Lean semantics that is tested against the language's compiler or interpreter. The README lists 15 bootstrapped example languages, Rust among them, while the blog says 14.
- **Cert** proves the absence of bugs, but only for C, on Linux x86_64, and takes days to weeks. It checks undefined behavior and postconditions against CompCert's formal C semantics.

The README says Cert does not cover signed overflow, termination, stack overflow or unmodelled concurrency, and tells users never to call code verified without stating the lane, the scope and what stayed unchecked. A proof is only as good as the property someone chose to state.

## What Meta says it found

As its worked example, Meta used its Muse Code harness with the [Muse Wonder Full](/posts/meta-muse-wonder-full-launch/) model to prove something about Apache HTTP Server 2.4.51: when the request-path code returns a match, the result is the alias directory followed by a suffix with no `.` or `..` segments. Meta notes that this covers the path string Apache builds, not how a filesystem resolves it, for example through symbolic links.

Inside Meta, Flight covered about 62,000 lines of internal C++ in a service it calls Project Z, turned into about 252,000 lines of Lean, and found numerous bugs, some of high severity. Breeze, run on another internal project, found hundreds of bugs in its first pass, and Meta writes that agent-written fixes often introduced new ones. These numbers are Meta's own and not independently checked.

The install is one line for most harnesses, `npx skills add facebookresearch/code-proof`, and the README names Claude Code, Codex, Cursor, Gemini CLI, GitHub Copilot and OpenCode. Cert's C extractor is a Rust program that the preflight script builds with `rustc`. One licensing detail: the repo's LICENSE file opens with a line saying the codebase is not intended for training, fine-tuning, distilling or evaluating ML models, followed by the Apache 2.0 text, and GitHub lists the license as unrecognized.

This lands next to other verification pushes we covered, such as [DeepMind's AlphaProof Code on Signal](/posts/deepmind-alphaproof-code-signal-libsignal-lean-proofs/) and [Google's Anneal, a Rust verifier for Lean 4 proofs](/posts/google-anneal-rust-formal-verifier-lean-4-agent-skills-alpha/).

## Why this matters

Breeze is cheap to try. It runs unattended, leaves your source untouched, and hands back a counterexample you can replay, so one suspicious function costs minutes rather than a verification project. Cert is the only lane that claims absence of bugs, and only for sequential C within the limits Meta lists, so a Breeze or Flight result is a bug hunt, not a guarantee. Check the license line before wiring it into any pipeline that trains or evaluates models.
