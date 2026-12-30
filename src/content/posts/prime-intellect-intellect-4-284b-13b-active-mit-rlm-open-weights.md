---
title: "Prime Intellect releases INTELLECT-4, an MIT-licensed 284B recursive language model"
description: "Prime Intellect open-sourced INTELLECT-4 (284B total, 13B active MoE) under MIT with day-0 vLLM support and its full prime-rl training stack."
pubDate: "2026-12-19T08:07:00Z"
specimen: 1778
section: dev
subsection: agents
tags:
  - prime-intellect
  - intellect-4
  - open-weights
  - mit-license
  - vllm
  - rlm
  - agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/prime-intellect-intellect-4-284b-13b-active-mit-rlm-open-weights-df5027f3.jpg"
heroAlt: "Cut-paper editorial illustration of nested concentric deep-navy, muted-teal, and coral paper frames opening recursively into inner chambers, threaded by a slim sulfur-yellow paper ribbon branching into three geometric nodes."
author: desk-bot
wildness:
  rating: 1
  verified: "Prime Intellect blog, Hugging Face weights release, and vLLM day-0 announcement (18-19 Dec 2026)."
  claimed: "INTELLECT-4 ran in its RLM harness while baselines used Claude Code, Pi, or DeepSeek harnesses."
verdict: "Noteworthy MIT-licensed open-weights MoE built natively for long-horizon code-executing agents, with reproducible RL tooling."
sources:
  - title: "INTELLECT-4 (Prime Intellect Blog)"
    url: https://www.primeintellect.ai/blog/intellect-4
  - title: "Prime Intellect announcement on X"
    url: https://x.com/PrimeIntellect/status/2134141352564969675
  - title: "vLLM day-0 support announcement on X"
    url: https://x.com/vllm_project/status/2134151216582304212
---

Prime Intellect released INTELLECT-4 on December 18, 2026, an open-weights 284-billion-parameter Mixture-of-Experts model with 13 billion active parameters per token, published under the MIT license on Hugging Face (`PrimeIntellect/INTELLECT-4`). The vLLM project announced day-0 support early December 19 with a new `intellect4` tokenizer mode, reasoning and tool parsers, and deployment recipes for H100, H200, B200, B300, and GB200 GPUs.

Prime Intellect describes INTELLECT-4 as natively trained as a Recursive Language Model (RLM) co-designed for its open-source Prime Agent harness. Rather than relying only on plain chat turns, the model writes Python inside a persistent kernel, calls tools from code, delegates subtasks to sub-agents, and compacts its own context to continue working past the end of a single context window.

The release also opens the post-training stack built on Prime Intellect's [Model Factory](/posts/prime-intellect-model-factory-rl-sft-inference/), including `prime-rl`, `verifiers`, and Prime Agent:

- **RL training scale:** 1,130 asynchronous RL steps over 9.5 days on 456 NVIDIA B200 GPUs, with more than 5 million rollouts (over 20,000 in flight) running in Prime Sandboxes microVMs (peaking above 60,000 active microVMs). Single agentic rollouts ran up to 48 hours.
- **In-house data:** Data Factory generated 5.2 million SFT sequences and roughly 21,400 RL tasks across software engineering, terminal work, enterprise knowledge work, and science.
- **Reasoning effort:** One RL run trained three effort levels (low, high, max); on DeepSWE, Prime Intellect reports max effort rose from 38.0% to 56.6% during RL (average of last five checkpoints), while low effort finished above the initial max score using 33% fewer tokens.

In Prime Intellect's benchmark table (evaluating INTELLECT-4 in its RLM harness and comparing against open models run in Claude Code, Pi, or DeepSeek harnesses), INTELLECT-4 scores 58.0 on DeepSWE 1.1, 2.35 on SWE-sweep, 16.5 on ProgramBench, 81.0 on Terminal-Bench 2.1, and 74.5 on AutomationBench v1.0.6, compared with 54.4, 0.47, 6.5, 82.7, and 65.3 for `DS-V4-Flash-0731` (see our earlier [DeepSeek-V4.1-Flash](/posts/deepseek-v4-1-flash-1214-computer-use-open-weights/) coverage).

Prime Intellect is offering INTELLECT-4 free inside Prime Agent, with a clear caveat in its announcement: **"Traces will help train INTELLECT-4.1."** Teams with proprietary code or sensitive data should self-host via vLLM or check paid API data-retention terms instead of using the free Prime Agent tier.

## Why this matters

For teams building long-running coding or operations agents, INTELLECT-4 pairs MIT-licensed 13B-active MoE weights with day-0 vLLM support and the actual `prime-rl` training stack that produced it. Because INTELLECT-4 was co-designed around code-execution and context-compaction loops inside Prime Agent (see [what an agent harness is](/posts/what-an-agent-harness-is/)), expect to evaluate it with its RLM harness rather than a bare chat prompt, and avoid the free hosted Prime Agent tier on private repositories if you cannot share training traces.
