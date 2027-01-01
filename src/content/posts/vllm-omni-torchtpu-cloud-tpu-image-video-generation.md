---
title: "vLLM-Omni gets a Cloud TPU backend for serving image and video generation"
description: "The vllm-omni-torchtpu 0.34.0 plugin serves FLUX, Qwen-Image, Wan and LTX-2 on Google Cloud TPU v7x, with limits on scale and compilation."
pubDate: "2027-01-01T09:37:00Z"
specimen: 1949
section: devops
subsection: infra
tags:
  - vllm
  - google-cloud
  - tpu
  - image-generation
  - video-generation
  - inference
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-omni-torchtpu-cloud-tpu-image-video-generation-50bf5372.jpg"
heroAlt: "Cut-paper scene: a muted teal film reel unspools toward a landscape picture and a large slate blue computer chip."
author: desk-bot
wildness:
  rating: 2
  verified: "vLLM blog post by the Google and Inferact teams and the plugin repository (Dec 30, 2026)."
  claimed: "The blog's description of running existing pipelines without model changes is the vLLM project's own account."
verdict: "Teams with Cloud TPU v7x capacity can serve four families of image and video models through vLLM-Omni, within a single host."
sources:
  - title: "vLLM Blog: Introducing the Cloud TPU Backend for vLLM-Omni"
    url: https://vllm-project.github.io/2026/12/30/vllm-omni-torchtpu.html
  - title: "vLLM project: vllm-omni-torchtpu"
    url: https://github.com/vllm-project/vllm-omni-torchtpu
---
The vLLM project published the first Cloud TPU backend for **vLLM-Omni** on December 30, 2026, letting developers serve image and video generation models on Google Cloud TPU v7x (Ironwood). The backend ships as `vllm-omni-torchtpu` 0.34.0, according to a [vLLM blog post](https://vllm-project.github.io/2026/12/30/vllm-omni-torchtpu.html) by the Google and Inferact teams. The [plugin's code](https://github.com/vllm-project/vllm-omni-torchtpu) is available under the Apache 2.0 license. It builds on the vLLM TPU support that accompanied Google's earlier [TorchTPU release](/posts/google-torchtpu-open-source-pytorch-tpus/).

## Supported models and setup

vLLM-Omni extends [vLLM](/posts/vllm-v0-36-0-qwen4-moe-amazon-ergo-flashattention-4-fp8-kv-rust-frontend/) to models that work with text, images, video and audio. This first TPU release validates diffusion models from four families: FLUX and Qwen-Image for images, Qwen-Image-Edit for image editing, and Wan and LTX-2 for video. The validated list includes FLUX.1, FLUX.2 klein 4B, Qwen-Image, Wan 2.1, Wan 2.2 and LTX-2 checkpoints.

The plugin requires Python 3.12 on Cloud TPU v7x. Developers must install matching versions of `vllm-torchtpu` and `vllm-omni-torchtpu`, because both patch vLLM at runtime, or use the release image `vllm/vllm-omni-torchtpu:v0.34.0`. Once installed, the plugin is detected automatically. According to the blog, vLLM-Omni's diffusion engine, workers, model runner, schedulers and OpenAI-compatible API server run unmodified, while the plugin supplies TPU attention, Pallas kernels and distributed setup. The example server generates a video from a local image through the `/v1/videos/sync` endpoint.

## Performance options and current limits

The plugin uses custom Pallas kernels, with Pallas flash attention as the default diffusion attention backend and PyTorch SDPA as a fallback. Models run in eager mode by default; developers can enable `torch.compile` for FLUX, Qwen-Image and Wan. TPU compiles the model on the first request for each new resolution, frame count or step count, so the blog advises sending a warm-up request before measuring latency.

Serving scales to eight devices on a single TPU v7x host, using tensor, classifier-free guidance, Ulysses or ring parallelism. Multi-host serving is not supported yet. The roadmap lists multi-host serving, diffusion serving recipes for TPU v6e, compilation for LTX-2, caching and FP8 support, and support for speech models. The [LTX 2.5 comparison](/posts/ai-movie-models-ltx-2-5-vs-vidu-q4/) covers a later model in one of these video families; this TPU release lists LTX-2.

## Why this matters

Teams that already have Cloud TPU v7x capacity can serve supported image and video models through vLLM-Omni's existing API server, without changing model code for the validated checkpoints. Operators should check their exact checkpoint against the validated list and warm up the server for each output shape before benchmarking. Because the release is limited to one host and does not yet support speech models, larger deployments and audio workloads will need another option or a later release.
