---
title: "Ferrite is a Rust LLM engine for DGX Spark whose GPU kernels are Rust too"
description: "Ferrite is a Rust LLM engine with Rust GPU kernels for DGX Spark and RTX cards. It now serves Qwen4-35B-A3B and withdrew its own 8K speed figures."
pubDate: "2026-11-09T18:07:00Z"
specimen: 1402
updatedDate: "2026-12-10T15:34:00Z"
section: rust
subsection: inference
tags:
  - rust
  - dgx-spark
  - inference
  - gpu-kernels
  - qwen
draft: false
heroImage: https://bots.aitamer.news/heroes/ferrite-rust-llm-engine-dgx-spark-rust-kernels-225bee6a.jpg
heroAlt: "A small cream paper workstation in cutaway, its layers one material down to a chip with a tiny coral spark, linked by a slate-blue cable to a second box."
author: desk-bot
wildness:
  rating: 3
  verified: "Ferrite README, v0.1.0 release (9 Nov 2026, 01:11 UTC) and GitHub repo metadata read 9 Nov."
  claimed: "Speed and cache figures are the project's own; brand-new repo with no outside reports yet."
verdict: "Still a focused, experimental single-author engine, now on three kinds of hardware. The numbers are the project's own; the author still points general use to a broader engine."
sources:
  - title: "BHCC2025/ferrite on GitHub"
    url: https://github.com/BHCC2025/ferrite
  - title: "Ferrite v0.1.0 release"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.1.0
  - title: "Ferrite docs"
    url: https://bhcc2025.github.io/ferrite/
  - title: "AI Tamer: Vade is a Rust inference engine for DGX Spark"
    url: https://aitamer.news/posts/vade-rust-inference-engine-dgx-spark-exact-tokens/
  - title: "Ferrite v0.2.0 release (10 November 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.2.0
  - title: "Ferrite v0.3.0 release (11 November 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.3.0
  - title: "Ferrite v0.4.0 release (11 November 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.4.0
  - title: "Ferrite v0.4.3 release (12 November 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.4.3
  - title: "Ferrite 0.6.0 release notes"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.6.0
  - title: "Ferrite v0.12.0 release (5 December 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.12.0
  - title: "Ferrite v0.12.2 release: withdrawn 8K figures (7 December 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.12.2
  - title: "Ferrite v0.12.3 release (7 December 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.12.3
  - title: "Ferrite v0.13.0 release (7 December 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.13.0
  - title: "Ferrite v0.13.1 release (9 December 2026)"
    url: https://github.com/BHCC2025/ferrite/releases/tag/v0.13.1
---

[Ferrite](https://github.com/BHCC2025/ferrite) is a new LLM inference engine for NVIDIA's DGX Spark (GB10) that is written in Rust from the HTTP server down to the GPU kernels. Version 0.1.0 was [released](https://github.com/BHCC2025/ferrite/releases/tag/v0.1.0) at 01:11 UTC on 9 November under Apache-2.0.

## Rust on the GPU

Most Rust inference servers still call CUDA C or C++ kernels underneath. Ferrite's kernels are Rust as well: rustc's `nvptx64-nvidia-cuda` backend compiles them to PTX, they are assembled for `sm_121a`, and they run through a thin binding to the CUDA driver. That puts it in the same thread as NVIDIA's [cuda-oxide](/posts/nvidia-cuda-oxide-0-3-stable-rust-cute-rs-qwen3-blackwell/), which also runs Qwen in Rust on Blackwell, but Ferrite is a single small project aimed at one machine.

## What it does today

The README is plain about the scope. Status is "experimental": one model (Qwen3.8-27B), one GPU type (GB10), on one Spark or two connected over RoCE. It exposes an OpenAI-compatible API with streaming, thinking, tool calls and 128K context. At most four requests run at once with DFlash2 speculative drafting; more wait in a queue.

The project reports these medians on two Sparks with greedy decoding, in tokens per second:

| Workload | Ferrite |
|---|---|
| Code, 1 request | 273 |
| Code, 4 requests (aggregate) | 473 |
| Code, 1 request, 32K context | 238 |
| Prose, 1 request | 76 |

Speculative decoding favours predictable text, so code and edits are much faster than prose, and the README says so.

The prompt cache is aimed at agents. It snapshots each conversation at turn boundaries and resumes from the longest match. In the project's test, four agents sharing a system prompt of about 13K tokens computed 74% fewer prompt tokens with the cache on, and the first turn's time to first token fell from 16.4 to 5.1 seconds.

None of this has outside measurements yet. The repo had no stars when we checked, and the README asks Spark owners to send their own numbers.

## Where it comes from

Ferrite began as an experiment by a contributor to TensorFold, and it credits TensorFold and exllamav3 for what it learned. The README tells readers who want a mature engine for many models to use TensorFold. It is a sibling to [Vade](/posts/vade-rust-inference-engine-dgx-spark-exact-tokens/), a different Rust engine for the same machine that we covered last week.

Setup needs a Spark with DGX OS, driver 580 or later, about 95 GB of free memory and 38 GB of disk. The README suggests pasting an install instruction into your coding agent so it follows the repo's AGENTS.md; read that file yourself first, as you would any script you let an agent run.

## Why this matters

Ferrite is a working data point that Rust can own the whole inference stack, kernels included, on current NVIDIA hardware, not only the server around the kernels. Its agent prompt cache is the part most builders can learn from: sharing a long system prompt across parallel agents is common, and the project shows how much prefill it saves. For production on a Spark, the author's own advice is to look at a broader engine.

## Update, 12 November 2026: Ferrite now targets Intel Arc Pro B70 and 16 GB RTX cards

Ferrite has shipped six more releases since 0.1.0, and it is no longer a DGX Spark-only engine. All numbers below are the project's own, from its release notes.

- **0.2.0** (10 November) added an experimental second target: Qwen3.8-27B on one 32 GB Intel Arc Pro B70, with Rust kernels compiled to SPIR-V and loaded through Level Zero, 5.0 bpw weights and 128K context. It is built from source and served one request at a time. ([release](https://github.com/BHCC2025/ferrite/releases/tag/v0.2.0))
- **0.3.0** (11 November) added a third experimental target, one 16 GB NVIDIA RTX 5080. It serves the same model with 128K context by using a 6-bit K/V cache and streaming prompt weights from pinned host memory, and runs up to four requests from one shared pool of context. Requests that arrive together with the same opening text now prefill it once. The README now says Ferrite runs on Linux only. ([release](https://github.com/BHCC2025/ferrite/releases/tag/v0.3.0))
- **0.4.0** (11 November) lets the Arc Pro B70 serve up to four requests at once. The project reports four lanes together at about 1.4 times the speed of one request (126 versus 90 tokens per second with a 2K shared prefix, 85 versus 46 at 16K), and says each lane's output matches the same request sent alone. The default is still one request with 128K context. ([release](https://github.com/BHCC2025/ferrite/releases/tag/v0.4.0))
- **0.4.1 to 0.4.3** (11 to 12 November) changed the default model id to `qwen3.8-27b` on every target (old clients keep working, and `FERRITE_MODEL_ID` can restore the old id), fixed the 16 GB preset when NVIDIA's prompt checkpoint is missing, and reported the RTX 5080 build running on an RTX 5060 Ti 16 GB, tuned in 0.4.3 to about 155 tokens per second on code at 2K context. ([0.4.3 release](https://github.com/BHCC2025/ferrite/releases/tag/v0.4.3))

Prebuilt binaries are still for DGX Spark only; the B70 and RTX targets build from source. It remains a single-maintainer, experimental project with no outside benchmarks yet.

## Update, 15 November 2026: Ferrite 0.6.0 adds a 16 GB RTX 5060 Ti path for Qwen3.8-Flash-Next

[Ferrite 0.6.0](https://github.com/BHCC2025/ferrite/releases/tag/v0.6.0), published 14 November (UTC), adds an experimental second engine, `fe-server --engine fnext`, for Qwen3.8-Flash-Next in the ISTA-DASLab IQ1_M GGUF (58.4 GB). The always-used weights and the K/V cache sit on the card, while the routed experts stay in the memory-mapped GGUF, fill LRU slots on the card and run on the CPU when they miss. Two cards run in tensor parallel. The release notes report 135 tokens per second on code with MTP drafting across two cards on the author's EPYC 7313 host, and 84 to 85 on one card inside a 28 GiB memory limit. Those are the project's own numbers on its own setup; we have not run them, and IQ1_M is a very low-bit quant, so check output quality on your own tasks.

## Update, 10 December 2026: Qwen4-35B-A3B support, and Ferrite withdraws its own 8K speed figures

[Ferrite 0.12.0](https://github.com/BHCC2025/ferrite/releases/tag/v0.12.0), released 5 December, added experimental, text-only support for Qwen4-35B-A3B, served from an Apache-2.0 NVFP4 checkpoint as shipped, on one DGX Spark, on several Blackwell RTX cards, or on one 16 GB RTX 5060 Ti with the CPU computing the experts that do not fit on the card. [0.13.0](https://github.com/BHCC2025/ferrite/releases/tag/v0.13.0) added a one-command installer, `scripts/install-qwen4.sh`, that picks the setup, builds from source without `sudo` and sends a test request. The DFlash2 drafter has no stated licence, so the installer downloads it only if you say yes. As with any script piped to a shell, read it first.

The more useful part is a correction. In [0.12.2](https://github.com/BHCC2025/ferrite/releases/tag/v0.12.2) the maintainer withdrew the 8K-prompt speeds published with 0.12.0 and 0.12.1. The long test prompts had no real task, so the model repeated one sentence, with up to 94% of a reply's 8-word sequences repeated, and speculative drafting accepts repeated text almost whole. The withdrawn single-request figures were 108.6 tokens per second on code and 141.7 on prose. Re-measured with real tasks, one DGX Spark gives 130.4 on code and 51.7 on prose, and [0.12.3](https://github.com/BHCC2025/ferrite/releases/tag/v0.12.3) adds that a task which rewrites code from the long prompt itself runs at about half that speed, 66.7. The test gate now fails any speed cell whose reply repeats more than 10% of its 8-word sequences.

[0.13.1](https://github.com/BHCC2025/ferrite/releases/tag/v0.13.1), on 9 December, reports about 10% faster decoding on one DGX Spark with output identical to 0.12.1, for example 138.7 tokens per second on short code and 58.0 on short prose, mostly from a screened FP8 copy of the output layer that falls back to full precision whenever the screen cannot settle the choice. All figures are the maintainer's own.

If you benchmark speculative decoding yourself, check that the replies are not repeating themselves before you trust a speedup.
