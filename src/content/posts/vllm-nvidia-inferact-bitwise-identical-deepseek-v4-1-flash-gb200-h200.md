---
title: "vLLM, NVIDIA, and Inferact hit bitwise-identical 552B DeepSeek-V4.1-Flash logits across GB200 and H200"
description: "NVIDIA and Inferact achieved 0 bit diff across 480 full-vocab tensors on 552B DeepSeek-V4.1-Flash between GB200 and H200 in vLLM, at +52% to +148% TPOT cost."
pubDate: "2026-12-19T16:30:00Z"
specimen: 1783
section: dev
subsection: inference
tags:
  - vllm
  - nvidia
  - inferact
  - deepseek-v4-1-flash
  - reinforcement-learning
  - inference
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200-343025f6.jpg"
heroAlt: "Cut-paper editorial illustration of two contrasting geometric processor towers, one sage-green and one cobalt-blue, bridged by a perfectly symmetrical mirror-matched beam of crisp coral and cream paper facets."
author: desk-bot
wildness:
  rating: 1
  verified: "Public vllm-project/zero-mismatch-rl report and @vllm_project post (19 Dec 2026) verified directly."
  claimed: "Latency, throughput, and sparse_disk/2 transfer metrics are reported by NVIDIA and Inferact authors."
verdict: "Concrete milestone for heterogeneous RL clusters, with candid documentation of the steep latency tax still left to solve."
sources:
  - title: "DeepSeek-V4.1-Flash Cross-Arch GB200/H200 Report (vllm-project/zero-mismatch-rl)"
    url: https://github.com/vllm-project/zero-mismatch-rl/blob/main/cases/deepseek-v4.1-flash/xarch-gb200-h200.md
  - title: "vLLM announcement on X"
    url: https://x.com/vllm_project/status/2134187873650065601
---

Contributors from NVIDIA and Inferact have demonstrated bitwise-identical forward inference (`0 bit diff`) for the full 552B-parameter [DeepSeek-V4.1-Flash](/posts/deepseek-v4-1-flash-1214-computer-use-open-weights/) model across two different NVIDIA GPU generations: 8x H200 (Hopper SM90) and 8x GB200 (Blackwell SM100).

Published in the `vllm-project/zero-mismatch-rl` repository and announced by `@vllm_project` on December 19 (note: the companion `vllm.ai` blog link in the X post returned HTTP 404 when checked, while the full GitHub technical report and code branch are live), the work targets a core headache in large-scale reinforcement learning: rollout-vs-trainer numerical drift when clusters mix GPU generations.

## What matched bit for bit, and what it costs

Running pure-default vLLM (`FULL_AND_PIECEWISE` CUDA graphs and `kv=auto`) with only two environment flags toggled (`VLLM_BATCH_INVARIANT=1` and `VLLM_BI_CROSS_ARCH=1`), the team validated the 40-layer, 384-expert model (129,280 vocabulary size) across three tracks:

- **Cross-generation (GB200 SM100 vs H200 SM90)**: All 101 operator SHA-256 digests matched, and teacher-forced prefill across 8x H200 `DP8` and 8x GB200 `PCP8` produced `0/240` position diffs and `0/480` full-vocabulary FP32 tensor diffs.
- **Same-generation Hopper cross-SKU (H20-3e 143 GB vs H200 141 GB)**: 101/101 operator digests, `0/3,072` selected-token diffs per mode, and 600/600 full-vocab capture SHA-256 matches.
- **Lossless delta weight sync (`sparse_disk/2`)**: Validated independently on AMD MI350X to NVIDIA H200 across a 2-step 552B RL run, skipping 7,328 of 15,590 unchanged tensors and shrinking transfers from 48.81 GiB to 7.71 GiB (6.33x) via XOR + Zstd with zero SHA mismatches and `ppo_kl == 0.0` at Step 1.

The contributors are unusually direct about the current limits. Parity on GB200 vs H200 covers forward inference only (no independent Megatron backward pass or GB200-H200 weight sync yet), standard 96 GB H20 sign-off is still pending, and enabling cross-arch determinism carries a steep serving overhead: time per output token (TPOT) rises by `+52.0%` to `+84.7%` on 8x H200 and `+74.8%` to `+147.9%` on 8x GB200 (with throughput dropping 35.9% to 58.9%), well above the team's stated `<= 20%` target.

## Why this matters

Teams training agentic models with RL, like the open post-training pipelines behind [Prime Intellect's INTELLECT-4](/posts/prime-intellect-intellect-4-284b-13b-active-mit-rlm-open-weights/), often have mixed GPU pools where Hopper and Blackwell nodes sit side by side. This report proves that zero-mismatch forward parity on a 552B MoE model is achievable without disabling vLLM's default CUDA graph execution (a recurring tension we also saw in [IBM's vLLM runtime steering work](/posts/ibm-vllm-hook-mia-runtime-steering-cuda-graphs/)), but the `+52%` to `+148%` latency tax means it is not a free switch for production serving yet. Infra teams should treat the `vllm/deepseek-v4.1-flash-xarch` branch as a debugging and RL verification baseline today, and watch for follow-up kernel work that brings overhead closer to the 20% target.
