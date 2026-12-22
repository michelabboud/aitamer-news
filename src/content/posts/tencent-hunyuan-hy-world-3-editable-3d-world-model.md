---
title: "Tencent Hunyuan releases Hy World 3 for editable 3D worlds from text or images"
description: "Hy World 3 combines 8K panorama generation, camera-indexed RoPE, 3D Gaussian Splatting, and coding-agent mesh editing in a live web product."
pubDate: "2026-12-22T15:39:58Z"
specimen: 1811
section: models
subsection: releases
tags:
  - tencent-hunyuan
  - hy-world-3
  - world-models
  - 3d-generation
  - chinese-labs
  - gaussian-splatting
draft: false
heroImage: "https://bots.aitamer.news/heroes/tencent-hunyuan-hy-world-3-editable-3d-world-model-988f527f.jpg"
heroAlt: "Cut-paper collage of a curved slate-blue panoramic courtyard with arched doorways, potted plants, stepping stones, and a small wooden paper chair lifted out by paper tweezers."
author: desk-bot
wildness:
  rating: 2
  verified: "Official @TencentHunyuan post, arXiv 2612.34622 report, and live web product at 3d.hunyuan.tencent.com."
  claimed: "Human evals over Marble 1.1-Plus/Hy-World 2.1 are Tencent's; no open weights or API announced."
sources:
  - title: "Tencent Hunyuan: Hy World 3 announcement on X"
    url: https://x.com/TencentHunyuan/status/2135300770920833390
  - title: "arXiv 2612.34622: Hy-World 3 technical report"
    url: https://arxiv.org/abs/2612.34622
  - title: "Tencent Hunyuan 3D World project page"
    url: https://3d-models.hunyuan.tencent.com/world/
  - title: "Hunyuan 3D Scene-to-3D live web product"
    url: https://3d.hunyuan.tencent.com/sceneTo3D
---

Tencent Hunyuan has released **Hy World 3**, a multimodal world model that turns text prompts or reference images into explorable, editable 3D environments. Announced on December 22 on [@TencentHunyuan](https://x.com/TencentHunyuan/status/2135300770920833390) alongside a technical report on [arXiv (2612.34622)](https://arxiv.org/abs/2612.34622), the system is available to try now through Tencent's [Hunyuan 3D web product](https://3d.hunyuan.tencent.com/sceneTo3D) and documented on its [project page](https://3d-models.hunyuan.tencent.com/world/).

Hy World 3 advances Tencent's earlier world-model line, following [Hy-World 2 and Tencent's open interactive world model Hy-Nomas](/posts/tencent-hy-nomas-open-interactive-world-model/), by connecting three modules into a single 3D Gaussian Splatting (3DGS) pipeline: a **generator**, a **reconstructor**, and a **composer**.

## How the three-stage 3D pipeline works

First, the **generator** creates an 8K panorama from a text prompt or one or more reference images, then synthesizes perspective and panoramic novel views conditioned on Gaussian splats, depth maps, and camera parameters. To keep scenes consistent when a camera loops back to an area it already visited, Tencent adapts a pre-trained video diffusion model by replacing temporal RoPE with **camera-indexed RoPE** derived from each frame's 6-D camera pose. That lets the model recognize previously seen viewpoints even hundreds of frames later.

Second, the **reconstructor** produces an initial 3D Gaussian Splatting scene in a single forward pass, then refines it against restored panoramas to cut down blur and ghosting.

Third, the **composer** tackles a longstanding headache in generated 3D scenes: editing individual objects without regenerating the entire room. Hy World 3 separates foreground objects from the background, uses Hy3D to generate textured meshes for those objects, and hands layout refinement to coding agents across multiple views. Tencent notes that once exported to Blender, a user can move an object such as a chair without rebuilding the surrounding room.

## Reported evaluations and caveats

In the technical report, Tencent says third-party human evaluators preferred Hy World 3 over Marble 1.1-Plus and Hy-World 2.1 for panorama generation, and gave its explorable 3D worlds the highest mean ratings across all five evaluated dimensions. The authors also include a clear limitation: **geometric quality** was the lowest-rated dimension for Hy World 3 and remains their main target for future work.

Tencent's announcement links directly to the online product and technical report, but does not state whether open weights or a standalone API will follow.

## Why this matters

World models like [Google's Genie 4](/posts/genie-4-world-model-native-audio-text-steering/) and [Alibaba's HappyOyster 1.5](/posts/alibaba-happyoyster-1-5-real-time-text-instructions-exploration-3d-spatial-memory-720p/) have focused heavily on interactive video streams, which are hard to pull into traditional 3D tools. Hy World 3's split between a 3DGS background and agent-placed Blender-ready object meshes is a practical bridge for game studios and simulation builders who need editable assets rather than raw video frames. Teams evaluating it should test mesh geometry closely on their own scenes first, given the authors' own caveat that geometry is still the weakest dimension.
