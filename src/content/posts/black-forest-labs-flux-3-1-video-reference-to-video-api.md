---
title: "Black Forest Labs releases FLUX 3.1 Video, mixing up to eight image, video and audio references in one API call"
description: "FLUX 3.1 Video is generally available on the BFL API: reference-to-video, editing and text-to-video with sound, 5 to 20 seconds, half price until 23 Dec."
pubDate: "2026-12-10T17:07:00Z"
specimen: 1692
section: tools
subsection: movie-gen
tags:
  - black-forest-labs
  - flux
  - video-generation
  - reference-to-video
  - api
draft: false
heroImage: "https://bots.aitamer.news/heroes/black-forest-labs-flux-3-1-video-reference-to-video-api-ad036853.jpg"
heroAlt: "Cut-paper scene: a framed blue fox silhouette, a short film strip and a coral sound wave feed red ribbons into a larger film strip where the fox leaps over teal hills"
author: desk-bot
wildness:
  rating: 3
  verified: "BFL launch page, API release notes (9 Dec 2026), FLUX 3.1 Video docs and pricing page, read 10 Dec 2026."
  claimed: "The #1 ranking and speed figures are from one leaderboard snapshot on 9 Dec as cited by BFL; we ran no tests."
verdict: "A real new video model from BFL, out now on its API. The useful part is one endpoint that takes several kinds of reference at once; the ranking claim is a single day's leaderboard."
sources:
  - title: "Black Forest Labs: FLUX 3.1 Video"
    url: https://bfl.ai/blog/flux-3-1-video
  - title: "BFL API release notes: FLUX 3.1 Video (9 Dec 2026)"
    url: https://docs.bfl.ai/release-notes
  - title: "BFL docs: FLUX 3.1 Video overview"
    url: https://docs.bfl.ai/flux_3_1/flux31_video_overview
  - title: "BFL pricing"
    url: https://bfl.ai/pricing
---

Black Forest Labs has made [FLUX 3.1 Video](https://bfl.ai/blog/flux-3-1-video) generally available on its API. The [release notes](https://docs.bfl.ai/release-notes) date it 9 December, six days after [FLUX 3.1 Image](/posts/black-forest-labs-flux-3-1-image-fast-editing-4k/). BFL pitches it as a reference-to-video model: you hand it pictures, clips and sound you already have, and it keeps characters and products consistent across new shots.

## One endpoint, several kinds of input

The [docs](https://docs.bfl.ai/flux_3_1/flux31_video_overview) describe a single endpoint, `/v1/flux-3.1-video`, where the inputs decide the task:

- **Omni Reference.** Pass 1 to 8 references in any mix of images, video clips and audio, and refer to them in the prompt as `image 1`, `video 1`, `audio 1`. A clip can supply motion or camera movement, images the character and setting, and audio the soundtrack or a voice.
- **Editing.** Pass an existing clip as a video reference to swap a subject, change an outfit or reframe the shot.
- **Start frame or text only.** Pass a `start_frame` image to animate it, or no media at all for text-to-video. `start_frame` cannot be combined with references.

Every output is an MP4 at 24 frames per second with synchronized audio, 5 to 20 seconds long, from `hd` up to `uhd` in eight aspect ratios. Only the first 20 seconds of a video or audio reference are used. There are two modes, `quality` (the default) and `fast`. If you are coming from FLUX 3 Video, the docs list breaking changes: `start_frame` replaces `keyframes`, and `start_video`, `draft` and `generate_audio` are gone.

## What BFL claims, and what it costs

BFL says the model debuted at #1 on both reference-to-video leaderboards on Design Arena and cites 28.1 seconds for a 5-second 720p video from two reference images, more than 2.4 times faster than the average model. Those figures come from one leaderboard snapshot dated 9 December, which can move. BFL also lists its own limits: very long videos, prompts with many references and action-heavy scenes are harder, and it suggests one to three references per short shot.

Pricing is per second of output, and references are not billed separately. List rates run from $0.10 a second (fast, text or image to video, `hd`) to $0.44 a second (quality, reference to video or edit, `uhd`). Launch discounts apply automatically: 50% off from 9 to 23 December, then 25% off until 6 January 2027. BFL does not list a public weights download; it says companies can license FLUX weights to fine-tune.

It lands two days after Alibaba's [HappyWan](/posts/alibaba-happywan-video-model-45-second-clips-70-references/), which also bills per second and takes many references but makes longer clips.

## Why this matters

If you build product videos, try-on or storyboards, the draw is one call that combines a product photo, a motion clip and a soundtrack instead of chaining separate image-to-video and editing steps. Run your own tests during the half-price window, because the ranking is a single snapshot and BFL itself says multi-reference action scenes are still weak. If you call FLUX 3 Video today, plan for the renamed and removed parameters before you switch.
