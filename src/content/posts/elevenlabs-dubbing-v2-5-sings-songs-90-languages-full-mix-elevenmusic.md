---
title: "ElevenLabs launches Dubbing v2.5, which it says can dub songs as well as speech in 90+ languages"
description: "ElevenLabs launched Dubbing v2.5, which it says dubs songs as well as speech in 90+ languages, taking a full mix in and returning a full mix out."
pubDate: "2026-12-15T12:07:00Z"
specimen: 1743
section: tools
subsection: speech
tags:
  - elevenlabs
  - dubbing
  - voice
  - music
  - localization
  - elevenmusic
draft: false
heroImage: "https://bots.aitamer.news/heroes/elevenlabs-dubbing-v2-5-sings-songs-90-languages-full-mix-elevenmusic-65251009.jpg"
heroAlt: "Cut-paper scene: layered blue sound waves pass through a folded screen of cream, sand and slate panels and come out as coral and sulfur-yellow waves, with a blank film strip curling below on torn sand paper."
author: desk-bot
wildness:
  rating: 3
  verified: "ElevenLabs launch post, read 15 Dec; availability in ElevenCreative, ElevenAPI and ElevenMusic."
  claimed: "Accuracy and singing quality are ElevenLabs' internal evaluations and partner quotes."
verdict: "A dubbing update aimed at music-heavy video. The singing claim and accuracy gains are ElevenLabs' own, and no pricing is given."
sources:
  - title: "ElevenLabs blog: Eleven Dubbing V2.5: Natural Sounding Dubs In 90+ Languages"
    url: https://elevenlabs.io/blog/eleven-dubbing-v2-5
---

ElevenLabs has launched Eleven Dubbing v2.5, a dubbing model that it says keeps the original speaker's emotion and performance across more than 90 languages. Its [launch post](https://elevenlabs.io/blog/eleven-dubbing-v2-5) calls it "as far as we know, the first dubbing model that can sing". The model is available in ElevenCreative, ElevenAPI and ElevenMusic. Vimeo, monday.com and eToro are named as launch partners.

## What ElevenLabs says changed

- **Songs.** ElevenLabs says the model handles music directly: you pass in a full-mix audio or video file and get back a full mix with localized vocals, without stem separation or vocal isolation. It says the model keeps rhythm and pitch so dubbed vocals stay aligned with the music, and leaves the instrumental and other tracks unchanged.
- **Accuracy.** In its internal evaluations, ElevenLabs says dubbed audio follows the translated script more closely and leaves fewer gaps where speech stays in the source language, with better loudness, timing and likeness to the original speaker than Dubbing v2.
- **Accents.** ElevenLabs says accent leakage from the source language is reduced, so a dubbed speaker sounds more like a native speaker of the target language while still sounding like the original person.

These are the company's own claims, backed by quotes from launch partners, including Vimeo's AI lead saying the model "stays perfectly in tune during songs". The post gives no benchmark numbers, no pricing, and no list of which of the 90+ languages support singing. Enterprise API customers get transcript editing, audio regeneration, cloning-strength control and multi-speaker handling.

Dubbing sits next to other localization tools we have covered, such as [ByteDance's Seed Audio 1.5 with video references and stem separation](/posts/bytedance-seed-audio-1-5-video-dubbing-stems-six-minutes/), and ElevenLabs' own [Eleven v4 speech model](/posts/elevenlabs-eleven-v4/).

## Why this matters

If you localize video with songs, ads or music, a single pass that takes a full mix and returns a full mix could remove a stem-separation step. Treat the singing claim as untested until you hear it on your own material: run one song and one dialogue clip in your target languages, compare with your current pipeline, and check the price in your plan before switching.
