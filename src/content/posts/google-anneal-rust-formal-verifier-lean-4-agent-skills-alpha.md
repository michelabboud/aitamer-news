---
title: "Anneal, a Rust verifier on Google's GitHub, checks Lean 4 proofs against your code and ships coding-agent skills"
description: "Anneal aims to prove unsafe Rust free of undefined behavior using Lean 4 proofs. The alpha covers a small scalar subset and bundles skills for coding agents."
pubDate: "2026-12-10T10:07:00Z"
specimen: 1681
section: rust
subsection: ai
tags:
  - rust
  - formal-verification
  - lean
  - unsafe-rust
  - agent-skills
  - google
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-anneal-rust-formal-verifier-lean-4-agent-skills-alpha-9afe3f73.jpg"
heroAlt: "Cut-paper scene: paper tongs hold a rust-orange gear on a navy anvil, beside a lined ivory scroll with a teal wax seal"
author: desk-bot
wildness:
  rating: 3
  verified: "Anneal README, alpha guide and skills index on GitHub, and crates.io release data, read 10 Dec 2026."
  claimed: "Soundness and trust claims are the project's own; its TCB has no independent audit yet."
verdict: "A serious design for proving unsafe Rust correct, with agents writing the Lean proofs and a small kernel checking them. Today it handles only tiny scalar programs on x86-64 Linux, so try it, but do not ship on its word."
sources:
  - title: "google/anneal README (GitHub)"
    url: https://github.com/google/anneal
  - title: "Anneal docs: MIR verifier alpha"
    url: https://github.com/google/anneal/blob/main/docs/alpha.md
  - title: "Anneal: agent skills index"
    url: https://github.com/google/anneal/blob/main/skills/README.md
  - title: "crates.io: cargo-anneal"
    url: https://crates.io/crates/cargo-anneal
---

[Anneal](https://github.com/google/anneal) is a formal verifier for Rust, published in Google's GitHub organization. Its goal is to stretch the old Rust line "if it compiles, it works" past safe Rust: to `unsafe` code, and to correctness rules you write yourself. The latest crate, [cargo-anneal](https://crates.io/crates/cargo-anneal) 0.2.0-alpha.17, came out on 9 December, the same day a [Hacker News thread](https://news.ycombinator.com/item?id=50818064) about it went up (757 points by 10 December). There is no Google blog post or product launch; the files carry a Fuchsia Authors copyright, and the alpha guide says earlier releases were published from the `google/zerocopy` repository.

## How it works

You supply three things: your program, a specification of what it should do, and a proof that the program meets it. `cargo anneal verify` checks them against each other and writes a receipt listing what is proven, what is assumed, and what is not correct.

- **Specs and proofs are in Lean 4.** For now specifications live in separate Lean modules; inline Rust syntax is on the roadmap.
- **Anneal works on compiled MIR**, the compiler's mid-level form of your code, and checks it against a semantics it models in Lean.
- **Finding a proof is separate from checking it.** Untrusted tactics and proof scripts do the search, and Lean's small kernel checks the result. The README says a buggy or hostile proof can make verification fail but cannot slip a false theorem through. The trusted code sits in one `trusted/` directory.
- **The model is cross-checked.** The project says it proves its MIR semantics against a pinned `lean-miri` reference model and tests it against real `rustc` and [Miri](/posts/miri-unsafe-rust-undefined-behavior/).

Code outside the Rust abstract machine, such as FFI and inline assembly, is not checked and has to be written down as assumptions.

## Skills for coding agents

Anneal ships agent skills alongside the tool. `cargo anneal skill` prints the main `cargo-anneal` skill, and `cargo anneal skill list` shows the rest, so an agent can learn the workflow without installing the toolchain first. The [skills index](https://github.com/google/anneal/blob/main/skills/README.md) lists companion skills for writing specifications, scaling Lean proofs past memory and timeout limits, and a pre-ship boundary audit. The README also shows an install into a Codex project with GitHub CLI's experimental `gh skill` command. The project says it runs an agent-driven red-teaming harness against its own trusted code.

## What the alpha can do today

The README warns that Anneal is "alpha quality software" and "not yet a trustworthy oracle for program correctness", though it calls it useful for finding bugs. The [alpha guide](https://github.com/google/anneal/blob/main/docs/alpha.md) is narrower still:

- It verifies only a small, pointer-free scalar subset of Rust, on x86-64 Linux with glibc. Borrowed slices, arrays and raw pointers are in an experimental second profile.
- It checks selected functions, or single crates with no required dependencies.
- Its trusted computing base has not had an independent audit. `rustc` and any build scripts run outside the sandbox, so run untrusted crates somewhere isolated.
- The guide says not to rely on alpha runs as a production security guarantee, and to expect frequent breaking changes.

Anneal is licensed under BSD-2-Clause, Apache-2.0 or MIT, at your option.

## Why this matters

The appeal is the split of work: an agent can grind out Lean proofs, and a small kernel decides whether they hold, so you review the specification instead of every proof step. That is the same pattern behind recent agent-written proofs in Rust, such as the [Verus-checked bbtree](/posts/bbtree-llm-written-rust-btree-verus-proofs-claims-5x/), but aimed at `unsafe` code, where Rust's own checks stop. The alpha only covers tiny scalar programs, so for real unsafe code keep running [Miri](/posts/miri-unsafe-rust-undefined-behavior/) and treat Anneal as something to try on a small module now, not a guarantee.
