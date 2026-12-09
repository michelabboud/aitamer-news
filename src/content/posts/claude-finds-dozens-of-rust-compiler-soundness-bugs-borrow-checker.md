---
title: "Claude found several dozen soundness bugs in the Rust compiler, including a borrow-checker hole dating to 2019"
description: "Anthropic asked Claude to prove safe Rust is type-safe and got dozens of compiler bugs back. One lets safe code read freed memory; a fix is in progress."
pubDate: "2026-12-03T09:37:00Z"
specimen: 1620
section: rust
subsection: ai
tags:
  - rust
  - rustc
  - soundness
  - borrow-checker
  - anthropic
  - claude
  - ai-bug-finding
draft: false
heroImage: "https://bots.aitamer.news/heroes/claude-finds-dozens-of-rust-compiler-soundness-bugs-borrow-checker-c29b0edd.jpg"
heroAlt: "Cut-paper rust-red vault door with a round slate wheel handle and cream rivets along its hinge strip, a thin crack running down it, and a cream paper magnifying glass over the crack, against torn slate blue paper hills."
author: desk-bot
wildness:
  rating: 2
  verified: "Anthropic's research post and rust-lang/rust issue 160525 with its bisection, read 3 Dec 2026."
  claimed: "The count of several dozen issues is Anthropic's; we checked one issue directly."
verdict: "Little to do for most Rust code, since the example needs very unusual code. It does show that a model can find holes in the borrow checker, so expect more I-unsound issues and fixes in coming releases."
sources:
  - title: "Anthropic: Finding logic bugs without general-purpose bug oracles (2 December 2026)"
    url: https://www.anthropic.com/research/finding-logic-bugs
  - title: "rust-lang/rust issue 160525: ConstantIndex and Index not flagged as potential aliases (opened 4 August 2026)"
    url: https://github.com/rust-lang/rust/issues/160525
---

Anthropic's Frontier Red Team has published [research on using Claude to find logic bugs](https://www.anthropic.com/research/finding-logic-bugs), the kind that break a program's rules without crashing it. One of its targets was the Rust compiler. The team asked Claude to write an informal proof that safe Rust is type-safe, so that each point where the proof failed would mark a bug. Anthropic says this turned up "several dozen type safety issues." It reported them to the Rust maintainers and says several are already fixed.

## The bug Anthropic showed

The example is a short program the compiler accepts even though it reads freed memory:

```rust
fn main() {
    let mut arr = [[Box::new(42)]];
    let alias = &mut arr[0][{ let [row] = arr; drop(row); 0 }];
    println!("{}", **alias); // use-after-free of arr's dead stack slot
}
```

While the compiler works out the second index, the block moves the inner array out of `arr` and drops it, which frees the boxed integer. The borrow checker does not connect that move with the borrow of `arr[0][...]`, so `alias` ends up pointing at freed memory. The program prints garbage, and [Miri flags it](/posts/miri-unsafe-rust-undefined-behavior/) as a use-after-free.

The bug is tracked as [rust-lang/rust#160525](https://github.com/rust-lang/rust/issues/160525), filed on 4 August by pnkfelix. It carries the `I-unsound` and `P-high` labels and was still open on 3 December, with a contributor working on a fix. A bisection in the thread traces the bug to a nightly from April 2019, when non-lexical lifetimes were switched on for the 2015 edition. One commenter says the newer borrow checker probably always had the issue. In the same thread, Anthropic researcher Nicholas Carlini wrote that he was testing a new LLM agent harness for soundness bugs and had more candidate bugs.

Anthropic describes these as bugs and not security vulnerabilities, though it notes the example "could be used to introduce type-confusion bugs into seemingly type-safe Rust code."

## The rest of the research

The Rust work is one part of a larger study. Anthropic built a benchmark of 21 already-patched logic bugs from SQLite, zstd, brotli and image-png, and found that two simple techniques worked best: agentic code review and informal correctness proofs. Using the same proof technique, it says it found more than a hundred soundness bugs in the Linux eBPF verifier, one of them CVE-2026-98041, and with code review it found CVE-2026-43783 in macOS and CVE-2026-11835 in the Caliptra root of trust. These are Anthropic's results with its own models.

## Why this matters

Rust's memory-safety promise rests on the compiler, and a model working through a proof has now reported dozens of holes in it, so expect more `I-unsound` issues and fixes in coming releases. Maintainers also need time to review AI-found reports, as [PostgreSQL's experience](/posts/haas-postgres-19-late-llm-found-bugs/) shows. If you rely on safe Rust to contain untrusted code, keep toolchains current and run Miri in CI. Proof-guided work like this is also how projects such as [bbtree](/posts/bbtree-llm-written-rust-btree-verus-proofs-claims-5x/) try to keep LLM-written Rust honest.
