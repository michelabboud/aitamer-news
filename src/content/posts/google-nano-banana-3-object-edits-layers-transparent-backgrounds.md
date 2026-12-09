---
title: "Google Nano Banana 3: object-level edits, image layers, transparent backgrounds and SVG output"
description: "Google released Nano Banana 3 on 8 Dec in Gemini, Search, Flow and the Gemini API, adding tap-to-isolate edits, layer splitting, transparency and SVG output."
pubDate: "2026-12-09T04:56:00Z"
specimen: 1668
section: models
subsection: gemini
tags:
  - google
  - gemini
  - nano-banana
  - image-generation
  - image-editing
  - synthid
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-nano-banana-3-object-edits-layers-transparent-backgrounds-a6ad0fd1.jpg"
heroAlt: "Cut-paper scene: tweezers lift a coral teapot off a layered landscape picture, beside a grey checkered patch and a fan of muted colour swatches"
author: desk-bot
wildness:
  rating: 2
  verified: "Google model launch post and Gemini app post, both 8 Dec 2026, read 9 Dec 2026."
  claimed: "Quality claims are Google's; the posts publish no benchmarks and we ran no tests."
verdict: "The headline is editing control, not raw image quality: isolate an object, split a flat image into layers, export with transparency or as SVG. Worth testing if you build design or asset pipelines."
sources:
  - title: "Google: Introducing Nano Banana 3 (8 Dec 2026)"
    url: https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/
  - title: "Google: Nano Banana 3 brings new image tools to Gemini (8 Dec 2026)"
    url: https://blog.google/innovation-and-ai/products/gemini-app/nano-banana-3-gemini-app/
---

Google has released [Nano Banana 3](https://blog.google/innovation-and-ai/models-and-research/gemini-models/nano-banana-3/), which it calls its best and most precise image model yet. The pitch is control: the model recognises the separate objects in an image, so you can change one piece without regenerating the rest. It follows [Nano Banana 2.1](/posts/nano-banana-2-1-gemini-api-ga/).

## What is new

- **Isolate anything.** Pick an object with a tap, a doodle or a text description, and the model finds its pixel boundary so you can edit it alone.
- **Split an image into layers.** Ask for background, objects and text as separate layers. Google says the model fills in what was hidden behind each piece.
- **Exact colour and fonts.** Recolour an object with a hex code, or restyle text by naming a font.
- **Transparent backgrounds,** for stickers, icons and cut-out subjects.
- **SVG output** in the API and Google Flow, with editable text and what Google calls scene-aware effects, such as labels that follow curved surfaces.

Google also lists improvements to multi-turn consistency, character and product consistency, text rendering and translation inside images, and style control from multiple reference images. Output is native 1K and 2K, with upscaling to 4K and 8K. These are Google's descriptions; the posts include no benchmark tables.

## Where you can use it

Google says it is rolling out globally from 8 December:

- **Everyone 18+:** the Gemini app, Google Search and Gemini Notebook, with limits that depend on your plan. Pro and Ultra subscribers also get it in Docs, Slides, Drive and Google Pics.
- **Creatives:** Google Flow, plus partner tools including Adobe, Comfy and Figma Weave.
- **Developers:** the Gemini API paid tier, Google AI Studio with a paid key or a Pro or Ultra plan, and Google Antigravity.

The Gemini app also gets a redesigned image editor, a style gallery and saved custom styles you can call with tags like @mybrand. Pro and Ultra users can generate up to 10 images at once, up from four.

## Provenance

Every image made or edited with Nano Banana 3 carries an invisible SynthID watermark and C2PA Content Credentials, Google says. You can check an image in the Gemini app, Search, Gemini in Chrome or the [SynthID Detector](/posts/google-synthid-detector-public/). Google did not publish API pricing in either post.

## Why this matters

Layer splitting, transparency and SVG output are the parts that change workflows: they turn a generated image into an editable asset instead of a flat picture you have to redo. If you run a design, e-commerce or game-asset pipeline, test whether layered and SVG outputs survive your own edit steps before you swap tools. Check the API price on the Gemini pricing page before you move volume, because the launch posts do not state it.
