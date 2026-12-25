---
title: "Apple releases FLiTo open-weight one-step image-to-3D Gaussian splatting model for MLX and CUDA"
description: "Apple ML Research publishes FLiTo (ICLR 2027) checkpoints on Hugging Face: 1-step image-to-3D Gaussian splatting in 0.2s on H100/B200 and 3.2s on M5 Max."
pubDate: "2026-12-25T20:07:00Z"
specimen: 1879
section: models
subsection: releases
tags:
  - apple
  - image-to-3d
  - gaussian-splatting
  - mlx
  - open-weights
  - iclr-2027
draft: false
heroImage: "https://bots.aitamer.news/heroes/apple-flito-one-step-image-to-3d-gaussian-splatting-mlx-a90061c2.jpg"
heroAlt: "Cut-paper illustration of a flat paper card on warm sand with a three-dimensional faceted origami bird rising out of it surrounded by muted-teal and sulfur-yellow paper dots."
author: desk-bot
wildness:
  rating: 1
  verified: "Apple FLiTo model card on Hugging Face, arXiv 2612.29504, and GitHub apple-aiml-research/ml-flito."
  claimed: "Latencies (0.2s on B200/H100, 3.2s on M5 Max) are Apple's 50-object averages, excluding prep and export."
sources:
  - title: "Hugging Face: apple/FLiTo"
    url: https://huggingface.co/apple/FLiTo
  - title: "arXiv: FLiTo (2612.29504)"
    url: https://arxiv.org/abs/2612.29504
  - title: "GitHub: apple-aiml-research/ml-flito"
    url: https://github.com/apple-aiml-research/ml-flito
---

Apple ML Research has released [FLiTo on Hugging Face](https://huggingface.co/apple/FLiTo) alongside its [ICLR 2027 paper](https://arxiv.org/abs/2612.29504) and [ml-flito repository](https://github.com/apple-aiml-research/ml-flito), providing open-weight checkpoints for fast single-step image-to-3D generation on both Apple silicon (MLX) and NVIDIA GPUs.

## Architecture, checkpoints, and reported runtimes

FLiTo distills Apple's earlier LiTo flow-matching teacher (Surface Light Field Tokenization, ICLR 2026) using image-space supervision so the generator produces LiTo latent tokens in one or four steps instead of 25 Heun steps. Those latent tokens decode into 3D Gaussians with view-dependent appearance and can also feed a fine-tuned voxel decoder for SDF and PBR meshes.

All released generators accept 518 x 518 input images and pair with Meta's stock DINOv2 image encoder (downloaded at runtime via `torch.hub`). Apple's model card lists the primary checkpoints and average inference times across 50 Objaverse objects (excluding background removal and saving):

- **`flito_1step.ckpt` (4.1 GB):** 1-step generator, reported at 0.2 s on NVIDIA B200 and H100, and 3.2 s on a MacBook with M5 Max.
- **`flito_4step_dmdinit.ckpt` (3.6 GB):** 4-step DMD-initialized generator, 0.3 s on B200, 0.4 s on H100, and 8.5 s on M5 Max.
- **`flito_4step_mfinit.ckpt` (4.1 GB):** 4-step MeanFlow-initialized generator, 0.4 s on B200, 0.5 s on H100, and 9 s on M5 Max.
- **`flito_teacher_fm.ckpt` (3.6 GB):** 25-step LiTo flow-matching teacher (5.1 s on B200, 6.5 s on H100, 188 s on M5 Max).
- **Mesh and training artifacts:** `lito_new_ft_voxel.ckpt` (1.1 GB) for mesh occupancy, an experimental `lito_ovoxel_head.ckpt` (0.33 GB) enabled via `--enable_pbr_mesh`, and teacher/stage-1 training checkpoints.

Running the local FastAPI demo takes a single command (`pixi run python demos/flito/fastapi_flito_demo.py --port 8000`), with automatic one-time downloads into `artifacts/checkpoints/`.

## Licensing caveats builders must check

The FLiTo and LiTo checkpoints are published under the Apple Machine Learning Research Model license (`apple-amlr`), not Apache 2.0 or MIT. Runtime dependencies keep their own licenses: DINOv2 is Apache 2.0, while the demo's default background remover, BRIA RMBG-2.0, is restricted to non-commercial use. Teams evaluating FLiTo alongside commercial-friendly 3D pipelines such as [Sperid Labs' IDOL 8 GB Gaussian splat release](/posts/sperid-labs-idol-open-image-to-3d-gaussian-splats-8gb/) or [Tencent's Hunyuan HY-World 3](/posts/tencent-hunyuan-hy-world-3-editable-3d-world-model/) will need to review `apple-amlr` terms and swap out the default background remover before any commercial deployment.

## Why this matters

Single-step distillation drops image-to-3D Gaussian splatting from roughly three minutes on a MacBook (188 seconds for the 25-step teacher) down to 3.2 seconds on M5 Max and 0.2 seconds on H100/B200, making interactive local 3D preview loops practical on Apple silicon alongside recent [Apple silicon local inference work](/posts/uzu-rust-inference-apple-silicon-speculative-decoding/). Before integrating FLiTo into a tool or studio pipeline, check the `apple-amlr` license terms and replace the non-commercial BRIA RMBG-2.0 background remover in the default FastAPI demo.
