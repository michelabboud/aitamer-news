---
title: "ByteDance's Seed Audio 1.5 adds video references, six-minute generation and stem separation"
description: "Seed Audio 1.5 generates dialogue, music and effects from video and voice references, dubs 30+ languages and splits stems. Runway lists it at $0.15 a minute."
pubDate: "2026-12-02T18:37:00Z"
specimen: 1613
section: tools
subsection: speech
tags:
  - bytedance
  - seed-audio
  - voice
  - dubbing
  - audio-generation
  - runway
draft: false
heroImage: "https://bots.aitamer.news/heroes/bytedance-seed-audio-1-5-video-dubbing-stems-six-minutes-898769d3.jpg"
heroAlt: "Cut-paper cream film strip of three blank frames, four wavy ribbons in coral, teal, yellow and navy peeling away beneath it, and a paper microphone at left."
author: desk-bot
wildness:
  rating: 2
  verified: "CapCut's launch post and Runway's pricing page were read on 2 Dec 2026."
  claimed: "Quality and dubbing scores are ByteDance's own subjective tests."
verdict: "A useful step for video makers who want dialogue, effects and stems in one tool. Try it on your own footage before you rely on the dubbing or stem claims, and note the rollout is gradual."
sources:
  - title: "ByteDance Seed: Introducing Seed Audio 1.5 (30 November 2026)"
    url: https://seed.bytedance.com/en/seedaudio1_5
  - title: "CapCut newsroom: Introducing Dola Seed Audio 1.5 for CapCut and Dreamina (30 November 2026)"
    url: https://www.capcut.com/newsroom/seed-audio-1-5-launch
  - title: "Runway Dev: API pricing (read 2 December 2026)"
    url: https://dev.runway.com/pricing
  - title: "Runway on X: Seed Audio 1.5 is now live on Runway (1 December 2026)"
    url: https://x.com/runwayml/status/2127909636233888212
---

ByteDance Seed has released [Seed Audio 1.5](https://seed.bytedance.com/en/seedaudio1_5), the next version of its audio model, which turns text, audio and video references into dialogue, music and sound effects. The big changes are video input, longer output and separate tracks. It is already on third-party platforms, which matters because ByteDance's own apps are rolling it out in stages.

## What it does

ByteDance says the model can generate dialogue and sound effects directly from a reference video. You can also give it up to six audio clips in one request as voice references. It places text, audio and video on a single timeline, so you can specify dialogue turns, impacts, ambience and where a musical passage starts and ends. One generation can run up to six minutes.

It also dubs video into more than 30 languages. For editing, it can output voices, sound effects and ambience as separate tracks, split further by character or sound type, and you can ask for one character's voice or a combination such as effects and music.

## What ByteDance admits

ByteDance lists its own limits. In long, complex generations the model may miss parts of an instruction. Low-resource languages and accents need more data. Separated tracks may still contain some leakage from other sounds, and complex timestamp instructions need work.

ByteDance's evaluation figures are its own subjective tests. It says Seed Audio 1.5 beat the other models it evaluated on dubbing quality, isolated speech with an availability rate above 96%, and kept availability above 85% and high-quality rates above 73% on timestamp control. The post does not publish a full list of competitors or test data, so treat these as a vendor claim.

## Where you can use it

In ByteDance's apps, CapCut calls it Dola Seed Audio 1.5. It is rolling out to paid CapCut and Dreamina users from 2 December, and US users get it "in the coming weeks." CapCut says output carries an invisible watermark and C2PA Content Credentials, and some video may show a visible label.

For API use, [Runway's developer pricing page](https://dev.runway.com/pricing) lists Seed Audio 1.5 at $0.15 per minute to generate, $0.015 per second to translate and $0.05 per minute per stem to split. Runway said on 1 December that the model is live there. Those prices are what the page showed on 2 December and can change.

## Why this matters

Audio is the stage where AI video workflows usually stall: you get a clip, then hand-build speech, effects and music. Video-referenced generation plus stems puts those steps in one request and leaves you editable tracks, which is what a post-production tool needs. For builders, the practical points are the price per minute on Runway, the six-reference limit and the watermark and C2PA labelling that comes with the CapCut route. Compare it against [ElevenLabs Eleven v4](/posts/elevenlabs-eleven-v4/) for speech-only work. For the picture side of the same workflow, see our [Seedance 2.5 comparison](/posts/ai-movie-models-seedance-2-5-vs-wan-3/). Test dubbing on your own languages first, since ByteDance names accents and low-resource languages as weak spots.
