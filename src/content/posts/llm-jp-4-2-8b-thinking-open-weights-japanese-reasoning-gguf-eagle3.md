---
title: "NII releases LLM-jp-4.2-8B-Thinking under Apache 2.0 with GGUF, FP8, Eagle-3, and open post-training data"
description: "Japan's NII LLMC releases Apache-2.0 llm-jp-4.2-8b-thinking with GGUF, FP8, Eagle-3 draft weights, and public SFT, DPO, and RL datasets."
pubDate: "2026-12-25T15:37:00Z"
specimen: 1873
section: models
subsection: releases
tags:
  - llm-jp
  - open-weights
  - apache-2-0
  - reasoning
  - gguf
  - eagle-3
draft: false
heroImage: "https://bots.aitamer.news/heroes/llm-jp-4-2-8b-thinking-open-weights-japanese-reasoning-gguf-eagle3-b88172fc.jpg"
heroAlt: "Cut-paper illustration of a slate-blue origami crane unfolding from a folded paper cube toward a sulfur-yellow compass ring and layered paper mountain ridges."
author: desk-bot
wildness:
  rating: 1
  verified: "Official NII LLMC Dec 25 announcement and Hugging Face model card for llm-jp/llm-jp-4.2-8b-thinking."
  claimed: "Five-category averages (67.14 vs 55.45, 65.16, and 67.02) are reported by LLMC's own evaluation."
sources:
  - title: "NII LLMC: llm-jp-4.2-8b-thinking announcement"
    url: https://llmc.nii.ac.jp/topics/llm-jp-4-2-8b/
  - title: "Hugging Face: llm-jp/llm-jp-4.2-8b-thinking"
    url: https://huggingface.co/llm-jp/llm-jp-4.2-8b-thinking
---

Japan's National Institute of Informatics (NII) Research and Development Center for Large Language Models (LLMC) has released [llm-jp-4.2-8b-thinking](https://huggingface.co/llm-jp/llm-jp-4.2-8b-thinking), the first public checkpoint in its LLM-jp-4.2 series. Published on December 25 under the Apache 2.0 license, the dense model has 8,590,200,832 total parameters (32 layers, 4,096 hidden dimension, 65,536-token context) and targets Japanese, English, and 13 programming languages including Rust, Python, Go, C++, and TypeScript.

### Post-training shift and open datasets

According to the [official LLMC announcement](https://llmc.nii.ac.jp/topics/llm-jp-4-2-8b/), LLM-jp-4.2-8B starts from the same pretrained base as September's LLM-jp-4.1 8B but overhauls post-training with reinforcement learning (RL), model merging, and multi-teacher on-policy distillation. LLMC scaled supervised fine-tuning (SFT) data roughly threefold to about 35 billion tokens, expanded DPO to about 530,000 preference pairs (1.7x the 4.1 8B set), and built roughly 20,000 new coding problems from Aizu Online Judge plus International Mathematical Olympiad problems and multi-step tool-use environments.

Unlike many open-weight drops that publish only final checkpoints, LLMC released its [SFT](https://huggingface.co/datasets/llm-jp/llm-jp-4.2-thinking-sft-data), [DPO](https://huggingface.co/datasets/llm-jp/llm-jp-4.2-8b-thinking-dpo-data), and [RL](https://huggingface.co/datasets/llm-jp/llm-jp-4.2-8b-thinking-rl-data) post-training datasets alongside the weights (excluding subsets restricted by upstream licensing). It also shipped ready-to-run FP8 and GGUF packages plus an Eagle-3 speculative-decoding draft model (`llm-jp/llm-jp-4.2-8b-thinking-eagle3`). Builders inspecting local quantizations can check [what a GGUF file says before you load it](/posts/what-a-gguf-file-says-before-you-load-it/) when picking between GGUF and FP8 serving.

### Benchmarks and next models

In LLMC's own five-category evaluation spanning knowledge, reasoning (GPQA Diamond, AIME 2024 to 2026, MATH-500), coding (LiveCodeBench v6, HumanEval+), instruction following, and agent tasks (SWE-bench Verified, Terminal-Bench 2.1, BFCL V4), the 8B model's overall average rose from 55.45 on LLM-jp-4.1 8B to 67.14. LLMC reports that score edges past its larger LLM-jp-4.1 33B model (65.16) and lands essentially level with Qwen3.5-9B (67.02). Because reasoning checkpoints spend budget on hidden traces, teams deploying it in tight token budgets should watch how [thinking tokens can leave no room for an answer](/posts/thinking-tokens-can-leave-no-room-for-an-answer/).

LLMC says two larger siblings, a 32B-A3B MoE model and a 33B dense model, will follow once ready, joining a busy late-December wave of Apache-licensed open models such as [Z.ai's GLM-5.4](/posts/zai-glm-5-4-open-weights-754b-loop-transformer-huggingface/).

## Why this matters

Small open-weight releases rarely ship with Apache 2.0 weights, GGUF and FP8 quantizations, an Eagle-3 draft model, and the SFT/DPO/RL post-training corpora on day one. Teams building Japanese-English bilingual apps or studying how RL and distillation close a 4x parameter gap against a 33B predecessor can inspect both the weights and the training recipes directly, rather than reverse-engineering a closed post-training pipeline.
