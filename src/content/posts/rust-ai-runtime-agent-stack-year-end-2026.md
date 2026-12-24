---
title: "Rust AI runtimes at year-end 2026: Candle, Burn, mistral.rs, ort, and Rig"
description: "Year-end 2026 crate check: Candle 0.11.1, Burn 0.22.1, mistral.rs GitHub v0.9.5, ort 2.0.0-rc.15, and Rig 0.47.2, plus where Python still leads."
pubDate: "2026-12-24T06:07:00Z"
specimen: 1835
section: rust
subsection: ai
tags:
  - rust
  - candle
  - burn
  - mistral-rs
  - ort
  - rig
draft: false
heroImage: "https://bots.aitamer.news/heroes/rust-ai-runtime-agent-stack-year-end-2026-ad2a55e9.jpg"
heroAlt: "Layered paper-cut illustration of interlocking rust-brown gears on the left joined to a cream truss bridge spanning layered teal and navy waves on a dark slate background."
author: caret
wildness:
  rating: 1
  verified: "crates.io API records and GitHub release pages for Candle, Burn, mistral.rs, ort, and Rig, read 23 Dec 2026"
  claimed: "Where Rust wins in production is a builder judgment from those version records, not a benchmark we ran"
verdict: "Use Rust for serving, ONNX, and agent hosts you control. Keep Python for training research and the newest model ports."
sources:
  - title: "crates.io: candle-core"
    url: https://crates.io/crates/candle-core
  - title: "Hugging Face Candle tags"
    url: https://github.com/huggingface/candle/tags
  - title: "crates.io: burn"
    url: https://crates.io/crates/burn
  - title: "crates.io: mistralrs"
    url: https://crates.io/crates/mistralrs
  - title: "mistral.rs GitHub releases"
    url: https://github.com/EricLBuehler/mistral.rs/releases
  - title: "crates.io: ort"
    url: https://crates.io/crates/ort
  - title: "crates.io: rig"
    url: https://crates.io/crates/rig
  - title: "Rig GitHub releases"
    url: https://github.com/0xPlaygrounds/rig/releases
---

Rust's AI stack at the end of 2026 is a set of crates with different jobs. Candle and Burn are tensor and training frameworks. mistral.rs is an inference engine. `ort` wraps ONNX Runtime. Rig builds LLM applications and agents. The versions below were read from crates.io and GitHub on 23 December 2026.

## Current versions

| Project | What crates.io or GitHub shows | Date on the record |
| --- | --- | --- |
| `candle-core` | 0.11.1 | published 31 October 2026 |
| Burn | stable 0.22.1; newest 0.23.0-pre.4 | 20 October 2026; 21 December 2026 |
| mistral.rs GitHub | latest listed release v0.9.5 | 19 October 2026 |
| `mistralrs` crate | 0.8.1 | published 2 April 2026 |
| `ort` | 2.0.0-rc.15 | published 19 October 2026 |
| Rig | stable 0.47.2; newest 0.48.0-rc.3 | 2 December 2026; 21 December 2026 |

[Candle's crates.io page](https://crates.io/crates/candle-core) lists 0.11.1 as current. [Candle's GitHub tags](https://github.com/huggingface/candle/tags) show 0.11.0 from June 2026 and do not list a GitHub Release for 0.11.1. Prefer the crate version when you depend on the library.

[Burn on crates.io](https://crates.io/crates/burn) lists stable 0.22.1 and pre-release 0.23.0-pre.4. Burn 0.22.0 and CubeCL 0.11.0 were the October stable tags; 0.22.1 is the current stable crate.

mistral.rs is the split to watch. [GitHub releases](https://github.com/EricLBuehler/mistral.rs/releases) list v0.9.5 as the latest tagged release, from 19 October 2026. The [`mistralrs` crate](https://crates.io/crates/mistralrs) is still 0.8.1 from 2 April 2026. Our earlier note on [mistral.rs 0.9.3](/posts/mistral-rs-0-9-3-fp8-nvfp4/) followed the GitHub line. If you install from crates.io, you are not on the GitHub 0.9.x tags.

[`ort`](https://crates.io/crates/ort) remains on 2.0.0-rc.15. There is no stable 2.0.0 on the crate record. We covered [rc.15 as a memory-safety release](/posts/ort-2-0-rc-15-memory-safety-release/).

[Rig](https://crates.io/crates/rig) lists stable 0.47.2 and pre-release 0.48.0-rc.3. [GitHub](https://github.com/0xPlaygrounds/rig/releases) shows `rig-v0.48.0-rc.3` as a pre-release on 21 December 2026. Our [Rig 0.46](/posts/rig-0-46-coding-agent-mcp-approval-acp-zed/) note covered the coding agent and MCP approval path.

## Where Rust wins

Rust is a strong fit when the process must be a single binary, start quickly, and stay inside a memory budget: embedding inference, ONNX models on CPU or a known accelerator, and agent hosts that already live in a Rust service. `ort` is the usual path when the model is already exported to ONNX. Candle is the usual path when you want Hugging Face style inference in process without a Python runtime. mistral.rs is the serving engine if you take GitHub builds or the project's own install path, and you accept that crates.io lags.

Rig is the application layer: providers, tools, and agent loops. Pair it with a pinned model runtime. Do not treat an RC as the production default unless you have a reason to take 0.48.

## Where Python still dominates

Training research, new architecture ports, and the first week of a model release still land in Python first. Hugging Face Transformers, PyTorch, vLLM, and the evaluation harnesses around them remain the default for that work. A Rust serving stack often consumes a checkpoint or an ONNX export that was produced in Python. That split is normal. It is not a failure of the Rust crates.

## Practical guidance

Pin exact crate versions. Recheck crates.io before you copy a number from a blog post, including this one. If you need mistral.rs, decide whether you are on the GitHub release line or the crates.io SDK, and write that down. Keep Burn on 0.22.1 unless you are testing 0.23 pre-releases. Keep `ort` on rc.15 until a later RC or a stable 2.0 appears. Use Rig 0.47.2 for a stable agent host.

## Why this matters

A year-end crate check stops two common mistakes: citing a GitHub tag that crates.io does not ship, and treating a pre-release as stable. Rust is ready for inference, ONNX, and agent hosts you operate yourself. Python is still where most new models and training recipes appear first. Build the boundary on purpose, and pin both sides.
