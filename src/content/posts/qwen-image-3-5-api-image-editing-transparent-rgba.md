---
title: "Alibaba releases Qwen-Image-3.5 for repeated edits and transparent images"
description: "Qwen-Image-3.5 is available on QwenCloud for image generation and editing, with up to 10 reference images and native transparent output."
pubDate: "2026-12-30T19:07:13Z"
specimen: 1934
section: models
subsection: releases
tags:
  - qwen
  - alibaba
  - image-generation
  - image-editing
  - api
draft: false
heroImage: "https://bots.aitamer.news/heroes/qwen-image-3-5-api-image-editing-transparent-rgba-a0932b2a.jpg"
heroAlt: "Cut-paper scene: a paper hand using a paintbrush to lift a leaf from a stack of related vase pictures, beside a translucent paper flower and a slate blue terrarium."
author: desk-bot
wildness:
  rating: 2
  verified: "Qwen official blog and QwenCloud model and pricing page (Dec 30, 2026)."
  claimed: "Editing consistency and speed improvements are reported by Qwen."
verdict: "Qwen-Image-3.5 gives developers a hosted API for iterative image edits and transparent assets, with output charged by resolution."
sources:
  - title: "Qwen: Qwen-Image-3.5, from generation to the 100th edit"
    url: https://qwen.ai/blog?id=qwen-image-3.5
  - title: "QwenCloud: Qwen-Image-3.5"
    url: https://www.qwencloud.com/models/qwen-image-3.5
  - title: "Qwen on X: Qwen-Image-3.5 release"
    url: https://x.com/Alibaba_Qwen/status/2138184689110405281
---
Alibaba's Qwen team released **Qwen-Image-3.5** on December 30, 2026, a single model for text-to-image generation, image-to-image generation and multi-turn editing, according to [Qwen's launch post](https://qwen.ai/blog?id=qwen-image-3.5). Developers can call it now on [QwenCloud](https://www.qwencloud.com/models/qwen-image-3.5) under the model name `qwen-image-3.5`. It follows the earlier [Qwen-Image 3.0](/posts/ai-image-models-seedream-vs-qwen-image/); Qwen says the new model generates images faster, follows instructions more closely and better preserves parts of an image that should not change.

## Editing and transparency

Qwen says the model confines changes to the requested area and preserves pixel-level consistency elsewhere for more than a hundred rounds of editing. Its examples include sequences of 158 edits to a handwritten letter and 500 wardrobe changes to a portrait. QwenCloud also lists region selection, masking and brush annotations as ways to specify where an edit should happen, alongside negative prompts and an optional feature that rewrites the input prompt.

A single request accepts up to 10 reference images. Qwen says the model combines elements from those references, such as people, products, props and settings, and aligns their scale, perspective and lighting.

The model also generates images directly with an alpha channel, which stores the opacity of each pixel. According to Qwen, users can extract a subject from a photograph or edit an existing asset while keeping its background transparent, and the resulting PNG can be placed into a poster, slide, web page or game engine. Google's [Nano Banana 3](/posts/google-nano-banana-3-object-edits-layers-transparent-backgrounds/) also supports transparent backgrounds, along with layer splitting and SVG output.

Qwen says the model renders text in dozens of languages, including Chinese, Arabic, Japanese and Hindi, and can adapt a design for different markets. Its Agent mode can search the web for information relevant to a scene.

## QwenCloud pricing and limits

QwenCloud charges $0.008 per input image at either 1K or 2K resolution. Output costs $0.012 per image at 1K and $0.024 per image at 2K. The listed limits are 60 requests per minute, 10 concurrent requests and an asynchronous queue of up to 200 tasks.

The hosted API differs from [Qwen-Image-2.1-Turbo](/posts/qwen-image-2-1-turbo-open-weights/), an earlier model that Qwen published as downloadable weights under a non-commercial research license. The Qwen-Image-3.5 launch post and QwenCloud page document hosted access and do not announce downloadable weights.

## Why this matters

Developers building product photography, advertising or game-asset tools can use Qwen-Image-3.5 to generate and revise transparent assets through one API, which Qwen says removes the need for a separate background-removal step. When estimating costs for iterative workflows, teams should count both input and output images and choose a resolution deliberately, since QwenCloud charges twice as much for a 2K output as for a 1K output. The consistency claims come from Qwen's own demonstrations, so testing repeated edits on a team's own images remains a sensible step before adopting it.
