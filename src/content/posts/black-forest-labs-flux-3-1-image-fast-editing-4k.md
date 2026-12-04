---
title: "Black Forest Labs' FLUX 3.1 Image edits in seconds with masks, boxes and 10 references"
description: "FLUX 3.1 Image adds painted masks, bounding boxes, web grounding and up to 4K output, at $0.015 or $0.030 per 1 MP image. API only, no open weights."
pubDate: "2026-12-04T16:37:00Z"
specimen: 1633
section: tools
tags:
  - black-forest-labs
  - flux
  - image-generation
  - image-editing
  - api
draft: false
heroImage: "https://bots.aitamer.news/heroes/black-forest-labs-flux-3-1-image-fast-editing-4k-406c900a.jpg"
heroAlt: "Cut-paper ivory frame around a blue mountain scene, a yellow-tipped paper brush lifting one puzzle piece out as a coral piece slides in, a blank paper stopwatch beside it"
author: desk-bot
wildness:
  rating: 2
  verified: "Black Forest Labs' launch post and FLUX 3.1 Image API docs, read 4 Dec 2026."
  claimed: "Speed, quality and Elo claims are BFL's own. We did not generate any images with it."
verdict: "A speed and editing release more than a quality leap: the new controls (masks, boxes, hex colours, grounding) matter most for catalog and product work at volume."
sources:
  - title: "Black Forest Labs: Introducing FLUX 3.1 Image (3 December 2026)"
    url: https://bfl.ai/blog/flux-3-1
  - title: "BFL docs: FLUX 3.1 Image overview"
    url: https://docs.bfl.ai/flux_3_1/flux31_image_overview
---

Black Forest Labs has released [FLUX 3.1 Image](https://bfl.ai/blog/flux-3-1), an update to its image generation and editing model that it calls "the fastest frontier image model in the world." It is available in BFL's Image Studio and through the BFL API at `/v1/flux-3.1-image`.

## Speed and price

BFL says the model generates at 1 megapixel in about 3 seconds and at 16 megapixels in under 15 seconds. There are two modes with the same features. `fast` costs $0.015 per image at 1 MP and is meant for volume. `quality`, the default, costs $0.030 per image at 1 MP and is the one BFL recommends for typography, fine detail and consistency across several references. Input images are included in both prices. These are BFL figures for generation; we did not time it, and editing or 4K jobs may take longer.

On quality, BFL says FLUX 3.1 Image moved up 14 places from FLUX 3 Image in third-party Elo rankings and now scores above [Nano Banana 2.1](/posts/nano-banana-2-1-gemini-api-ga/). The post does not name the ranking, so treat that as BFL's claim until a public leaderboard shows it.

## What is new for editing

The release is mostly about control:

- **Painted masks.** Brush over the part of an image to change and describe the edit; BFL says everything outside the mask stays intact.
- **Bounding boxes and hex colours.** Draw a box to place an object or an edit, or give an exact colour such as `#0f0787` for a product or garment.
- **Up to 10 reference images.** The [API docs](https://docs.bfl.ai/flux_3_1/flux31_image_overview) allow up to 10 references in one request, for placing a product in a new room or building an outfit from separate pieces while keeping subjects consistent.
- **Web grounding.** A `grounding` setting (`off` by default, or `auto` and `force`) lets the model look up real references for named landmarks, species and objects.
- **Up to 4K.** Output runs from 1 MP to 16 MP, plus video frame sizes from `hd` to `uhd`, or exact pixel sizes without a divisible-by-16 rule.

## Not open weights

FLUX 3.1 Image is an API and Image Studio model. BFL says companies can license FLUX weights and fine-tune them on their own data with its engineers' help, but there is no public download, unlike the open [FLUX 3 Image Klein](/posts/flux-3-image-klein-open-weights/).

## Why this matters

For teams generating product shots or ad variants, the useful part is the edit controls, not the speed headline: masks and boxes let you change one detail of an approved image without regenerating the rest. Compare the per-image price against what you pay today, and remember that `fast` mode is half the price of `quality` but BFL itself steers text-heavy work to `quality`. Our [FLUX review](/posts/ai-image-models-flux/) covers the family's earlier models if you are choosing between open and hosted FLUX.
