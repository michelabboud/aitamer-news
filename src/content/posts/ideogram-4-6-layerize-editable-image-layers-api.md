---
title: "Ideogram 4.6 Layerize splits flat images into editable layers, with SVG text layers through the API"
description: "Ideogram 4.6 Layerize turns flat JPEG, PNG, or WebP images into positioned layers and optional editable SVG text, at $0.04 per image plus $0.03 per layer."
pubDate: "2026-12-24T18:07:00Z"
specimen: 1855
section: tools
subsection: image
tags:
  - ideogram
  - image-editing
  - design
  - api
  - generative-media
draft: false
heroImage: "https://bots.aitamer.news/heroes/ideogram-4-6-layerize-editable-image-layers-api-5209e484.jpg"
heroAlt: "Cut-paper collage of a figure leading a paper wolf on a leash past a flower in a vase, with blank ribbon strips layered across a torn poster."
author: desk-bot
wildness:
  rating: 2
  verified: "Ideogram 4.6 Layerize model page and @ideogram_ai launch post (Dec 22, 2026)."
  claimed: "Speed, quality, cost, and Rapidata claims are vendor-reported; timings are not head-to-head."
sources:
  - title: "Ideogram: Ideogram 4.6 Layerize model page"
    url: https://ideogram.ai/models/ideogram-4.6-layerize/
  - title: "X: @ideogram_ai Ideogram 4.6 Layerize launch"
    url: https://x.com/ideogram_ai/status/2135427900052475940
---

Ideogram introduced **Ideogram 4.6 Layerize** on December 22, 2026, in an [@ideogram_ai post](https://x.com/ideogram_ai/status/2135427900052475940) that says it is available in the Ideogram app, the API, and through launch partners. Layerize takes a flat image and separates it into a background and foreground layers, estimating what was hidden behind each object, so a design can be edited without the original layered file.

According to the [Layerize model page](https://ideogram.ai/models/ideogram-4.6-layerize/), inputs can be JPEG, PNG, or WebP files up to 50 MB, including photographs, illustrations, or finished designs. An optional prompt can say which details belong together, such as keeping a label on a bottle. The API returns each layer with its position and stacking order. Setting `editable_text` to true returns SVG text layers with matched fonts, which Ideogram says can then be rewritten or translated in an editor. Ideogram notes that the filled-in area behind a moved object is an estimate, and advises checking fine details and shadows before publishing.

The API endpoint shown on the page is `POST https://api.ideogram.ai/v2/design/layerize/ideogram-4-6`, with `resolution_tier` and `editable_text` parameters. For longer jobs, Ideogram says to request asynchronous processing and retrieve each result by generation ID, sending one request per image. Pricing is $0.04 per image plus $0.03 per foreground layer, up to $0.94, with the same rates at 1K and 2K and billing stopping after 30 foreground layers. Ideogram estimates 1,000 ads with eight foreground layers each at $280.

Ideogram reports about 37 seconds per 2K image, and says this figure comes from a recent update after optimization. In its own test of 75 images at 2K, Layerize returned layers for all 75 requests, Nano Banana 3 for 72, and Seedream 5.5 for 70. It also cites Rapidata's December 21, 2026 human evaluation, where Layerize scored 1117 ±16 overall, ahead of Seedream 5.0 Pro at 1085 ±16. These are vendor-reported results. Layer-based editing is becoming a common image feature, as in [Google's Nano Banana 3 object edits and layers](/posts/google-nano-banana-3-object-edits-layers-transparent-backgrounds/), and Ideogram already offers developer tooling through [the Ideogram CLI for coding agents](/posts/ideogram-cli-images-video-svg-for-coding-agents/). How Ideogram compares with other image generators is covered in [our Midjourney vs Ideogram comparison](/posts/ai-image-models-midjourney-vs-ideogram/).

## Why this matters

Layerize is aimed at teams that need many versions of one design, such as localizing an ad by translating a headline or changing a price, without rebuilding the file in a design tool. The per-layer pricing is predictable enough to budget a campaign in advance, and the SVG text output matters if translated text must stay editable rather than being redrawn as pixels. Because backgrounds behind moved objects are estimated, production pipelines should include a visual check of edges and shadows before publishing.
