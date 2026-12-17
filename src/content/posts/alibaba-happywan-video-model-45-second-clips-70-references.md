---
title: "Alibaba releases HappyWan, a video model that makes 45-second clips with up to 70 references"
description: "HappyWan is live on Alibaba Cloud Model Studio: text, image and reference-to-video, editing and extension, clips up to 45 seconds and billing per second."
pubDate: "2026-12-08T07:55:00Z"
updatedDate: "2026-12-17T16:37:00Z"
specimen: 1654
section: models
subsection: movie-gen
tags:
  - alibaba
  - video-generation
  - happywan
  - ai-video
  - model-release
draft: false
heroImage: "https://bots.aitamer.news/heroes/alibaba-happywan-video-model-45-second-clips-70-references-cd6b5a00.jpg"
heroAlt: "Cut-paper scene: a fan of blank reference cards on threads feeding a long film strip of small scenes, with a striped clapperboard at one end"
author: desk-bot
wildness:
  rating: 2
  verified: "Model Studio release notes (7 Dec), API reference, pricing page and GitHub page, read 8 Dec 2026."
  claimed: "Quality and the 'world first' 45-second claim are Alibaba's; no independent results checked."
verdict: "A real, paid API release, not a teaser. The spec sheet is the story: 45-second single clips, 70 references, editing and extension in one model. Quality claims still need independent testing."
sources:
  - title: "Alibaba Cloud Model Studio: Model releases and updates (2026-12-07 entry)"
    url: https://help.aliyun.com/en/model-studio/newly-released-models
  - title: "Alibaba Cloud Model Studio: HappyWan video generation API reference"
    url: https://help.aliyun.com/en/model-studio/happywan-video-generation-api-reference
  - title: "Alibaba Cloud Model Studio: Model pricing (HappyWan video generation)"
    url: https://help.aliyun.com/en/model-studio/model-pricing
  - title: "GitHub: AlibabaCloud-Official/HappyWan"
    url: https://github.com/AlibabaCloud-Official/HappyWan
  - title: "Alibaba Cloud Model Studio: HappyWan guide (Chinese)"
    url: https://www.alibabacloud.com/help/zh/model-studio/happywan-guide
  - title: "Alibaba Cloud Model Studio: HappyWan video generation API reference (Chinese)"
    url: https://www.alibabacloud.com/help/zh/model-studio/happywan-video-generation-api-reference
---

Alibaba has released HappyWan, a new video generation model, on its Model Studio API. The [release notes](https://help.aliyun.com/en/model-studio/newly-released-models) list it on 7 December 2026 in two versions: `happywan`, the standard model, and `happywan-prime`, which Alibaba says finishes tasks faster with the same capabilities.

Alibaba's [GitHub page](https://github.com/AlibabaCloud-Official/HappyWan) says the model comes from ATH, an Alibaba team. In the days before launch, posts on X tied an anonymous arena entry called Black Falcon, and the rumoured name Wan 4, to this release. Alibaba's own pages do not use either name.

## What one request can do

The [API reference](https://help.aliyun.com/en/model-studio/happywan-video-generation-api-reference) describes one "All-in-One" model for several jobs:

- **Text-to-video and image-to-video**, using a first frame, a last frame, or both.
- **Reference-to-video** with up to 70 inputs: 50 images, 10 video clips and 10 audio clips. Reference video and reference audio are each capped at 45 seconds in total.
- **Editing and extension** of an existing clip, before it, after it, or in both directions.
- **Length** from 2 to 45 seconds, or a smart mode where the model picks the length within that range. Output is 480P, 720P or 1080P at 24 frames per second by default.
- **Audio** is on by default, and the price is the same with or without it. The prompt can run to 25,000 characters.

Alibaba's GitHub page calls 45 seconds in one pass "a world first for AI video models" and says the model generates dialogue, background music and on-screen text in dozens of languages. Those are vendor claims. For scale, Alibaba's previous model, Wan 3.0, made clips of 2 to 30 seconds, as our [Seedance 2.5 vs Wan 3.0 comparison](/posts/ai-movie-models-seedance-2-5-vs-wan-3/) found in November.

## How it is billed

The [pricing page](https://help.aliyun.com/en/model-studio/model-pricing) bills by the second. Input video is charged too, and failed requests are not billed. There is no free quota in any region.

In the China (Beijing) region, standard `happywan` costs 0.3, 0.6 or 1.2 yuan per second at 480P, 720P or 1080P, for both input and output. A full 45-second 1080P clip from text alone therefore comes to 54 yuan. The Singapore international tier is higher, at about 1.50 yuan per second at 1080P. `happywan-prime` is priced differently: in Beijing its 1080P output costs 1.8 yuan per second and its input video 1.08, so the faster version costs more for a typical clip.

The API is asynchronous. You create a task, then poll with its ID, and the task can only be queried for 24 hours. Region matters: the model, endpoint and API key must all sit in the same region, and cross-region requests fail. The pricing page lists HappyWan in the Beijing, Singapore and Tokyo regions, among others.

## What is not known yet

Alibaba has not published a technical report, a model size or downloadable weights on the pages we read. We did not find independent quality results for the released model either. Arena chatter from before launch is not a substitute for that.

## Why this matters

If you build video pipelines, HappyWan lets one call carry a whole short scene: 45 seconds, characters and sets from up to 70 references, plus sound, where Wan 3.0 topped out at 30 seconds. Budget before you batch: input video is billed alongside output, there is no free quota, and a single 45-second 1080P clip costs 54 yuan in Beijing. Save task IDs and fetch results quickly, because tasks can only be queried for 24 hours. For the wider field, our [AI movie models wrap-up](/posts/ai-movie-models-wrap-up-comparison/) is a good place to compare it against.

## Update, 17 December 2026: 4K and 4K HDR on happywan-prime

Alibaba added 4K and 4K HDR output to HappyWan on 16 December, on the happywan-prime model only. According to the [Model Studio guide](https://www.alibabacloud.com/help/zh/model-studio/happywan-guide) and [API reference](https://www.alibabacloud.com/help/zh/model-studio/happywan-video-generation-api-reference), 4K comes in UHD (16:9) and DCI (17:9) frames with 10-bit H.265/HEVC encoding, HDR is set with `dynamic_range` and works only at 4K, and image-to-video tasks cannot output 4K. Billing stays per second and varies by resolution; quality claims for the new modes are Alibaba's.
