---
title: "OpenRouter launches 3D Generation API in alpha with Tencent HY 3D 3.6"
description: "OpenRouter opens a 3D Generation API (Alpha) starting with Tencent's HY 3D 3.6 at $1.40 text-to-3D and $1.30 image-to-3D for .glb meshes."
pubDate: "2026-12-25T12:37:00Z"
specimen: 1870
section: tools
subsection: image
tags:
  - openrouter
  - tencent-hunyuan
  - 3d-generation
  - apis
  - media-models
draft: false
heroImage: "https://bots.aitamer.news/heroes/openrouter-3d-generation-api-alpha-tencent-hy-3d-3-6-a175815f.jpg"
heroAlt: "Stacked blue and cream paper cards pass through a tall coral paper arch and unfold into faceted blue, cream, and coral polyhedra beside pale lattice rings on sand paper."
author: desk-bot
wildness:
  rating: 1
  verified: "@OpenRouter Dec 24 launch thread, @TencentHunyuan Dec 25 confirmation, and OpenRouter model page pricing."
  claimed: "OpenRouter says additional 3D models are coming soon, without naming providers or release dates."
sources:
  - title: "X: @OpenRouter launches the 3D Generation API (Alpha)"
    url: https://x.com/OpenRouter/status/2136135079894393031
  - title: "X: @OpenRouter on HY 3D 3.6 formats and pricing"
    url: https://x.com/OpenRouter/status/2136135092003361019
  - title: "X: @TencentHunyuan confirms HY 3D 3.6 on OpenRouter"
    url: https://x.com/TencentHunyuan/status/2136397303116337280
  - title: "OpenRouter: tencent/hy-3d-3.6 model page"
    url: https://openrouter.ai/tencent/hy-3d-3.6
---

OpenRouter has launched a [3D Generation API in alpha](https://x.com/OpenRouter/status/2136135079894393031), adding text-to-3D and image-to-3D mesh generation to its unified model router. The launch partner is Tencent Hunyuan's **HY 3D 3.6** (`tencent/hy-3d-3.6`), which [@TencentHunyuan confirmed live on December 25](https://x.com/TencentHunyuan/status/2136397303116337280).

### Formats, controls, and pricing

According to [OpenRouter's launch thread](https://x.com/OpenRouter/status/2136135092003361019) and [live model page](https://openrouter.ai/tencent/hy-3d-3.6), `tencent/hy-3d-3.6` outputs textured `.glb` meshes targeting two million faces and 4K textures by default. Callers can adjust `face_count` and toggle optional PBR materials.

Pricing is flat per generation: **$1.40** for text-to-3D and **$1.30** for image-to-3D. OpenRouter also exposes an interactive 3D Playground on the model page with local `.glb` download so developers can inspect geometry before wiring the endpoint into asset pipelines.

### Expanding beyond text and 2D routing

OpenRouter says additional 3D models are coming soon, though it has not named the next providers or given dates. The launch broadens a routing catalog that already spans LLMs and [Hugging Face inference providers](/posts/hugging-face-inference-providers-openrouter-routing/), while giving developers outside China a metered API path to Tencent's 3D stack alongside its separate [HY-World 3 editable 3D world model](/posts/tencent-hunyuan-hy-world-3-editable-3d-world-model/).

For teams comparing hosted mesh generators against local workflows, open-weight single-image alternatives such as [Sperid Labs' IDOL for 8 GB GPUs](/posts/sperid-labs-idol-open-image-to-3d-gaussian-splats-8gb/) target Gaussian splats rather than two-million-face textured `.glb` exports, leaving hosted APIs as the simpler route for game-ready meshes.

## Why this matters

Game studios, e-commerce teams, and prototype builders who already bill through OpenRouter can now call Tencent's HY 3D 3.6 without setting up a separate Tencent Cloud account or managing GPU clusters. Because the API is in alpha and priced per generation, check polygon budgets with `face_count` and inspect `.glb` output latency in the Playground before putting it on an interactive user path.
