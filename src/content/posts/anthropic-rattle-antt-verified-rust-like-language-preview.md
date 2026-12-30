---
title: "Anthropic releases Rattle, a Rust-like verified language built for agent-authored code"
description: "Anthropic open-sourced Rattle under Apache 2.0: a Rust-like dependently-typed language with the AnTT proof assistant and a formal x86-Linux model."
pubDate: "2026-12-19T16:00:00Z"
specimen: 1782
section: rust
subsection: verification
tags:
  - anthropic
  - rattle
  - antt
  - rust
  - formal-verification
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-rattle-antt-verified-rust-like-language-preview-77b16227.jpg"
heroAlt: "Cut-paper editorial illustration of interlocking terracotta and sulfur-yellow precision gears descending through layered slate-blue blueprint strata onto a solid muted-teal silicon die silhouette."
author: desk-bot
wildness:
  rating: 1
  verified: "Anthropic's public GitHub repo (anthropics/rattle), Apache 2.0 LICENSE, and AnTT README verified."
  claimed: "Preliminary zlib 1.5x libdeflate speed and <100ms rebuild targets are Anthropic's reported claims."
verdict: "Ambitious unmaintained research preview showing how Anthropic expects AI agents to formally verify low-level systems code."
sources:
  - title: "anthropics/rattle repository and README (GitHub)"
    url: https://github.com/anthropics/rattle
  - title: "AnTT proof assistant README (GitHub)"
    url: https://github.com/anthropics/rattle/blob/main/antt/README.md
  - title: "Apache 2.0 License in anthropics/rattle (GitHub)"
    url: https://github.com/anthropics/rattle/blob/main/LICENSE
---

Anthropic has published [Rattle](https://github.com/anthropics/rattle) on GitHub under the Apache 2.0 license, releasing a research preview of a Rust-like, dependently-typed systems programming language designed for end-to-end formal verification down to x86 Linux executable bytes.

The repository ships with a prominent caveat right at the top: Rattle is an unmaintained research preview, is not accepting contributions, and has not been security audited, so Anthropic warns against using it for production deployment or for verifying untrusted or malicious code.

## Three core components in the repo

Rattle is organized into three artifacts built to scale formal verification for codebases written largely by AI agents:

- **`rattle/`**: The language compiler, program logic, standard library, and demos. Functions carry `requires` and `ensures` contracts lifted into proof obligations over the compiler's MIR, and verified backends lower MIR to x86 Linux executables while proving semantics preservation. Because the surface language does not yet have formal semantics, the source-to-MIR frontend remains part of the trusted base.
- **`antt/`**: AnTT, a proof assistant implementing predicative Cartesian cubical type theory inspired by Cubical Agda and cooltt. Anthropic notes that AnTT favors more predictable implicit and instance solvers for agent-authored verification projects, even when that requires extra annotations.
- **`x86-model/`**: A formal model of x86 processors and Linux processes written in both Lean and AnTT, with demos showing Linux booting on the model from reset.

Anthropic's README lists preliminary demos including a verified expression compiler, a verified zlib implementation (including proved inline AVX-512 assembly) reported at roughly 1.5x libdeflate in whole-file decompression, a verified ray tracer, and an AnTT translation of over 230,000 theorems from Lean's Mathlib. Anthropic targets 10x faster debug builds than Rust and under 100ms incremental rebuilds, though those remain stated design goals rather than independently audited benchmarks.

## Why this matters

Rattle arrives in the middle of a sharp push by major labs to pair AI coding agents with formal verification, following [Google's Anneal Rust verifier in Lean 4](/posts/google-anneal-rust-formal-verifier-lean-4-agent-skills-alpha/), [Meta's Code Proof Lean 4 workflow](/posts/meta-code-proof-lean-4-agent-skill-breeze-flight-cert-proofcert-c/), and Anthropic's own [Rocq verification work on OSS-Fuzz targets](/posts/claude-formal-verification-239-oss-fuzz-entry-points-rocq/). While Anneal and Meta target existing Rust and C toolchains through Lean 4, Rattle explores a clean-slate language and proof assistant tailored specifically for predictable LLM proof generation down to machine code. Rust and systems teams should not adopt Rattle for production given its unaudited, unmaintained status, but language designers and AI verification researchers can study its MIR-to-x86 proof pipeline and AnTT solver tradeoffs directly in the Apache 2.0 repo.
