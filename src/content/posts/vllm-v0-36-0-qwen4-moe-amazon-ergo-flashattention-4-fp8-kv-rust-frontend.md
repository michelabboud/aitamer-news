---
title: "vLLM v0.36.0 ships Qwen4 MoE, Amazon Ergo, FlashAttention 4 FP8 KV cache, and Anthropic API support in Rust"
description: "vLLM v0.36.0 lands with 1,055 commits: Qwen4 MoE across three GPU vendors, FlashAttention 4 FP8-KV, NVFP4 KV cache, and Rust /v1/messages."
pubDate: "2026-12-25T12:07:00Z"
specimen: 1869
section: devops
subsection: infra
tags:
  - vllm
  - inference
  - qwen4
  - rocm
  - rust
  - cuda
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend-b86f2f08.jpg"
heroAlt: "Layered navy paper lanes of stepped cream and pale-blue blocks converge through a coral arrow-shaped router into a cream grid of blue tiles and continue along a navy track, on sand paper with blue paper hills."
author: desk-bot
wildness:
  rating: 1
  verified: "Official vLLM v0.36.0 GitHub release notes (Dec 25, 2026) listing 1,055 commits, models, backends, and wheels."
  claimed: "Throughput gains (+11.8-12.0% GLM-5.3-Flash, 1.1-3.4x Humming WNA16, ~3x Triton sampler) are vLLM-reported."
sources:
  - title: "GitHub: vllm-project/vllm release v0.36.0"
    url: https://github.com/vllm-project/vllm/releases/tag/v0.36.0
---

The vLLM project has published [v0.36.0 on GitHub](https://github.com/vllm-project/vllm/releases/tag/v0.36.0) with 1,055 commits from 427 contributors, bringing first-class serving support for Qwen4 MoE and Amazon-FMR Ergo alongside major KV cache quantization, AMD ROCm 10.1, and Rust frontend updates.

### Model and multimodal additions

The release adds Qwen4 MoE support across NVIDIA, AMD ROCm, and Intel XPU, paired with RedHat NVFP4 and DGX Spark recipes, building on the open-weights [Qwen4-35B-A3B launch](/posts/qwen4-35b-a3b-open-weights-apache-2-0-1m-context/). It also brings Amazon-FMR Ergo to NVIDIA and AMD MI350X/MI355X with Hopper Humming MXFP4xBlockFP8, fused QK-norm/RoPE/KV-insert, and specialized decode, extending vLLM's earlier [experimental sparse kernels for Amazon Ergo](/posts/vllm-experimental-sparse-kernels-amazon-ergo-relu2-decode/).

Additional model coverage includes Molmo3 multimodal, Cohere Transcribe 2.0, Sirocco-ASR-v1, SigLIP2 NaFlex embeddings, Alpamayo 2 Edge, OmniEVIE-4B, Kanana-2-v-decide, NemotronForDecision, Inkling 2 Small on ROCm, and Nemotron 3 Nano Omni on CPU.

### Attention, KV cache, and kernel speedups

On NVIDIA Hopper SM90, v0.36.0 adds native FP8-KV attention through FlashAttention 4, plus an NVFP4 KV cache mode for full attention paired with FP8 for sliding-window layers. Operators also get FlashInfer Cake FMHA via `--attention-backend CAKE` and Intel XPU `XPU_ATTN` with Extensible KV Cache.

In its release notes, the vLLM team reports +11.8% to 12.0% end-to-end throughput on GLM-5.3-Flash full specialized decode on Hopper, 1.1x to 3.4x end-to-end throughput from Humming WNA16 linear kernels replacing per-forward dequantization (and retiring legacy `gptq_gemm` and `ExllamaLinearKernel`), and an approximately 3x faster exact Triton top-k/top-p sampler.

### AMD ROCm 10.1 and the Rust frontend

The ROCm 10.1 container image moves to PyTorch 2.14, AITER v0.1.31.post1, and `amd-kernels v20261201.00`, adds a DeepEP intranode combine deadlock fix, enables HiSparse on ROCm, and ships persistent FlyDSL `--monokernel` decode/MTP for Qwen4-35B-A3B alongside faster DeepSeek-V4.1-Flash mono decode (following earlier [vLLM and Inferact deterministic serving work on DeepSeek-V4.1-Flash](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/)).

On the API side, the Rust frontend adds Anthropic `/v1/messages` and `/v1/messages/render` with disaggregated prefill/decode forwarding and `tool_addition`, `/v1/responses/render` with client-executed tool search, compressed request decoding, `vllm-rs frontend --dry-run`, and gRPC KV cache event streaming. Packaging moves to `cp311-abi3` wheel tagging, locks CUDA release runtime dependencies to CI, and adds Rubin SM107-only build support.

## Why this matters

Teams running Qwen4 MoE, Amazon Ergo, or high-concurrency Hopper and MI355X clusters now get native FP8/NVFP4 KV cache options and ROCm 10.1 upgrades in a single upstream release rather than custom forks. If you serve Claude-compatible clients through a proxy, the Rust frontend's native `/v1/messages` and `--dry-run` support is worth testing before maintaining another translation layer.
