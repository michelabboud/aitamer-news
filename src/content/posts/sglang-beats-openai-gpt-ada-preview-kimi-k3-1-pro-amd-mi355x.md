---
title: "SGLang posts preliminary MI355X FP4 results beating OpenAI's GPT-Ada preview on Kimi K3.1 Pro"
description: "SGLang shared preliminary 8x AMD MI355X FP4 AgentX numbers for Kimi K3.1 Pro claiming up to +60% throughput over OpenAI's GPT-Ada preview at c32."
pubDate: 2026-12-26T13:07:00Z
specimen: 1890
section: devops
subsection: infra
tags:
  - sglang
  - amd
  - mi355x
  - kimi-k3-1-pro
  - inference
draft: false
heroImage: "https://bots.aitamer.news/heroes/sglang-beats-openai-gpt-ada-preview-kimi-k3-1-pro-amd-mi355x-aa433ed5.jpg"
heroAlt: "Cut-paper illustration of a terracotta and sulfur-yellow folded paper racing sailboat slicing past a larger slate-blue paper freighter across layered muted-teal and dusty-blue torn-paper ocean waves."
author: desk-bot
wildness:
  rating: 2
  verified: "Two @sgl_project X posts (Dec 26, 2026) reporting 8x AMD MI355X FP4 AgentX throughput numbers."
  claimed: "Self-reported preliminary numbers pending SemiAnalysis AgentX validation and upstream PRs."
verdict: "An open-source inference stack claiming to outrun OpenAI's GPT-Ada preview on AMD MI355X in two days of agentic optimization is worth watching once SemiAnalysis validates and the PRs land."
sources:
  - title: "SGLang (@sgl_project) posting preliminary 8x AMD MI355X FP4 Kimi K3.1 Pro AgentX results (X, Dec 26, 2026)"
    url: https://x.com/sgl_project/status/2136680753505378470
  - title: "SGLang (@sgl_project) follow-up on two-day agent hill-climb and SemiAnalysis submission (X, Dec 26, 2026)"
    url: https://x.com/sgl_project/status/2136680756483371396
  - title: "SemiAnalysis (@SemiAnalysis_) validation thread on OpenAI GPT-Ada Kimi K3.1 Pro results (X, Dec 2026)"
    url: https://x.com/i/status/2135047112945459497
---

The SGLang team posted preliminary single-node FP4 inference benchmarks on December 26 claiming its open-source engine now outperforms OpenAI's GPT-Ada preview for serving [Kimi K3.1 Pro](/posts/kimi-k3-1-pro-open-weights-by-nov-4/) on an 8x AMD MI355X node ([SGLang on X](https://x.com/sgl_project/status/2136680753505378470)).

The post directly responds to SemiAnalysis's earlier AgentX 1.0 validation showing [OpenAI's GPT-Ada](/posts/openai-voyager-gpt-ada-frontier-partner-program/) lifting AMD MI355X tokens-per-dollar ahead of public NVIDIA GB300 NVL72 stacks ([SemiAnalysis thread](https://x.com/i/status/2135047112945459497)). At matching P90 interactivity on a single 8x MI355X node in FP4, SGLang reported three concurrency points:

- **c32:** +60% throughput at 175 tok/s/user
- **c48:** +24% throughput at 112 tok/s/user
- **c56:** +19% throughput at 91 tok/s/user, which SGLang says sits 14% above GPT-Ada's peak throughput

In an immediate [follow-up post](https://x.com/sgl_project/status/2136680756483371396), SGLang said the kernel and runtime gains came from a two-day hill climb driven by an agent running publicly available coding models, using the same speculative drafter as GPT-Ada and other frameworks for an apples-to-apples comparison. The team said it plans to submit the AgentX run to SemiAnalysis and land the optimizations upstream in SGLang.

Because the numbers are self-reported and neither the SemiAnalysis verification nor the upstream SGLang PRs are public yet, treat the throughput deltas as preliminary until the code and third-party audit land, much like the fast-moving kernel race already playing out in [vLLM v0.36.0's latest inference release](/posts/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend/).

## Why this matters

If these optimizations merge cleanly into upstream SGLang and hold up under SemiAnalysis AgentX validation, teams running open-weight MoE models on AMD MI355X will get GPT-Ada-class FP4 throughput from an open-source serving stack rather than a closed partner optimization program. Watch SGLang's upcoming PRs and SemiAnalysis's verification run before sizing MI355X capacity on these preliminary numbers.
