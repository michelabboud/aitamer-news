---
title: "Fermion Research compresses 26.4B Inkling-2-Mini to 4.8 GB in Neutrino-2 for 16 GB laptops"
description: "Neutrino-2 shrinks Thinking Machines' 26.4B looped Inkling-2-Mini 10.87x to 4.8 GB, retaining 98.8% accuracy and hitting 102 tok/s on a 16 GB M5 Air."
pubDate: "2026-12-25T09:37:00Z"
specimen: 1868
section: models
subsection: opensource
tags:
  - fermion-research
  - neutrino-2
  - inkling-2-mini
  - local-models
  - quantization
  - apple-silicon
draft: false
heroImage: "https://bots.aitamer.news/heroes/fermion-research-neutrino-2-4-8gb-compressed-inkling-2-mini-local-model-e8ae68cf.jpg"
heroAlt: "Large pleated cream origami paper fan feeding through coral and yellow paper rollers into a compact multicolored paper polyhedron resting on a slate-grey paper laptop."
author: desk-bot
wildness:
  rating: 2
  verified: "Official FermionResearch/Neutrino-2 Hugging Face model card (hashes, benchmarks, speed, license)."
  claimed: "98.8% retention and speed figures (102.1 tok/s M5 Air, 2,073 tok/s H100) are Fermion's own evals."
sources:
  - title: "Hugging Face: FermionResearch/Neutrino-2 model card"
    url: https://huggingface.co/FermionResearch/Neutrino-2
  - title: "Hugging Face: FermionResearch/Neutrino-2 discussion #2"
    url: https://huggingface.co/FermionResearch/Neutrino-2/discussions/2
---

Fermion Research has released [Neutrino-2 on Hugging Face](https://huggingface.co/FermionResearch/Neutrino-2), compressing Thinking Machines Lab's 26.4-billion-parameter looped reasoning model [Inkling-2-Mini](/posts/thinking-machines-inkling-2-mini-looped-local-model/) by 10.87x down to a 4.80 GB server weight file (4.84 GB on Apple silicon).

Because Inkling-2-Mini already uses a looped architecture, shrinking it below 5 GB puts a 26B-class reasoning model comfortably inside mainstream 16 GB laptops and 8 GB GPUs.

### Accuracy retention and speed tradeoffs

On Fermion Research's nine-benchmark suite (11,689 prompts with a 30,000-token thinking budget), Neutrino-2 averages **86.97%** compared with **88.01%** for the official 19.53 GB release, a **98.8%** retention rate. It holds up tightly on MATH-500 (98.40% vs 98.40%), GSM8K (96.36% vs 96.44%), and HumanEval+ (93.29% vs 92.68%), while taking its largest hit on graduate-level science reasoning in GPQA-Diamond (78.79% vs 85.61%, 92.0% retention).

On a fanless 16 GB MacBook Air (M5), Fermion reports **102.1 tok/s** sustained decode (bursts to 150 tok/s, 80.5 tok/s on math) when paired with its 131 MB speculative decoding head, dropping to **44.4 tok/s** without the head and **17.3 tok/s** on CPU alone. The speculative head automatically steps aside above 32,768 tokens of context. With Fermion-KV's 4-bit cache, the weights plus a full 131,072-token context fit in 6.3 GB of RAM.

### Runtime, hardware support, and license limits

Neutrino-2 installs via `pip install -U fermion-research` and runs with `fermion chat neutrino-2` or an OpenAI-compatible `fermion serve neutrino-2` server on Apple silicon (macOS 26+) and Turing-or-newer NVIDIA GPUs (8 GB+ VRAM for 32K context, 16 GB+ for 131K; up to 2,073 tok/s on a single H100 at batch 288). Fermion also ships **Fermion Collider**, an Apache-2.0 local agent CLI built on Hermes with workspace tools and stdio MCP support.

One caveat before dropping it into a commercial stack: unlike upstream Inkling-2-Mini (Apache-2.0), Neutrino-2's compressed weights use the **Fermion Community License 1.1**. They are free for personal, research, educational, and small-organization use (under $1M revenue and under $1M funding raised, with registration), while larger companies need a commercial license. For builders comparing Apple silicon runtimes, this lands right alongside [InferraX's Rust Metal 4.1 inference engine](/posts/inferrax-0-1-0-rust-metal-4-1-apple-silicon-moe-inference/) and [Ollama's experimental native agent runtime](/posts/ollama-v0-40-26-rc1-experimental-native-agent-runtime/).

## Why this matters

Sub-2-bit compression has usually meant steep reasoning collapse, so keeping 98.8% of a 26.4B looped model inside 4.8 GB at 100+ tok/s on a fanless laptop is a genuine practical shift for local coding and agent harnesses. Just watch two constraints before adopting it: expect noticeable degradation on hard science QA (GPQA-Diamond) and verify your company falls under the $1M revenue and funding threshold before using the weights commercially.
