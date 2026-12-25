---
title: "Tencent Hunyuan and CASIA unveil WorldVerse, a RankRoPE 3D world model built on Wan2.1-I2V-14B"
description: "Tencent Hunyuan and CASIA publish WorldVerse (arXiv 2612.39578), scoring 94.88 on WorldExam Scene Revisit with RankRoPE and 4-step streaming."
pubDate: "2026-12-25T17:37:00Z"
specimen: 1877
section: models
subsection: research
tags:
  - tencent-hunyuan
  - world-models
  - video-generation
  - 3dgs
  - rankrope
  - research
draft: false
heroImage: "https://bots.aitamer.news/heroes/worldverse-tencent-hunyuan-casia-video-diffusion-world-model-rankrope-7b57a7c3.jpg"
heroAlt: "Cut-paper illustration of a miniature courtyard archway observed by three floating folded-paper camera prisms connected by looping dusty-blue paper paths."
author: desk-bot
wildness:
  rating: 1
  verified: "arXiv 2612.39578v1 and the WorldVerse project page from Tencent Hunyuan and CASIA, plus the GitHub repo."
  claimed: "WorldExam 94.88, Orbia v1.1 77.41, DL3DV 18.52 PSNR, and Mip-NeRF 360 17.04 PSNR are author-reported."
sources:
  - title: "arXiv: WorldVerse (2612.39578)"
    url: https://arxiv.org/abs/2612.39578
  - title: "WorldVerse project page"
    url: https://world-verse.github.io/
  - title: "GitHub: YuxueYang1204/WorldVerse"
    url: https://github.com/YuxueYang1204/WorldVerse
  - title: "Hugging Face: Yuppie1204/WorldVerse"
    url: https://huggingface.co/Yuppie1204/WorldVerse
---

Researchers from Tencent Hunyuan and the Institute of Automation, Chinese Academy of Sciences (CASIA) have published [WorldVerse (arXiv:2612.39578)](https://arxiv.org/abs/2612.39578), a video-diffusion world model designed to unify sparse-view synthesis, continuous camera trajectories, and long-horizon 3D exploration in one pass. Built on the Wan2.1-I2V-14B backbone (40 transformer blocks) paired with a 20-block control branch, the system targets a persistent failure mode of trajectory-based video models: forgetting what a room or street looked like when the camera turns back around.

### Three architectural bets: frame-wise latents, RankRoPE, and 3DGS guidance

Standard video world models compress clips temporally in the VAE and assign sequential frame indices in 3D RoPE, which wastes compute on transition frames and pushes revisited camera poses far apart in index space. WorldVerse replaces that pipeline with three components detailed in the [HTML paper](https://arxiv.org/html/2612.39578v1):

- **Frame-wise VAE latents and bidirectional joint attention:** decoupling individual views removes rigid `4n+1` clip-length constraints so the model can synthesize discrete views, continuous paths, or hybrid layouts in a single pass up to 720p (1280x720).
- **RankRoPE:** instead of sequential frame indices, camera poses are sorted into permutation-invariant pose ranks so views from nearby 3D positions stay close in attention even when revisited much later.
- **Unified 3D rendering guidance and 4-step streaming:** the control branch accepts camera-only inputs, point clouds, or 3D Gaussian Splatting (3DGS) priors via Plucker rays, and a distilled autoregressive variant (WorldVerse-AR) generates 8-view chunks in four denoising steps without classifier-free guidance.

### Benchmark results and release status

In the authors' evaluations on WorldExam Scene Revisit, WorldVerse matched the 1.000 return success rate while scoring 94.88 overall, with 26.69 dB PSNR (+4.97 dB over NeoVerse), 0.819 SSIM, and 0.086 LPIPS. On the 720-case Orbia v1.1 leaderboard, the paper reports WorldVerse ranked second overall (77.41) and first among open-source models, ahead of WorldCrafter by 2.17 points, while also outperforming sparse-view baselines on DL3DV (18.52 PSNR) and Mip-NeRF 360 (17.04 PSNR).

WorldVerse extends Tencent's rapid December push in spatial AI following [HY-World 3](/posts/tencent-hunyuan-hy-world-3-editable-3d-world-model/) and [HY-NOMAS](/posts/tencent-hy-nomas-open-interactive-world-model/), alongside rivals like [Skywork Matrix-Game 4](/posts/skywork-matrix-game-4-world-model/). For builders: the [WorldVerse project page](https://world-verse.github.io/) links the [GitHub repository](https://github.com/YuxueYang1204/WorldVerse), which now includes the inference code, and its README says the WorldVerse and WorldVerse-AR checkpoints were released on December 25 on [Hugging Face](https://huggingface.co/Yuppie1204/WorldVerse) and ModelScope under the Apache 2.0 license.

## Why this matters

Spatial memory on camera revisits is what separates a short video demo from a usable 3D world model for robotics, games, and simulation. RankRoPE and frame-wise latents offer a concrete architectural recipe that avoids clip-length lock-in, and teams can now pull the public inference code and the WorldVerse and WorldVerse-AR checkpoints to try it on their own scenes.
