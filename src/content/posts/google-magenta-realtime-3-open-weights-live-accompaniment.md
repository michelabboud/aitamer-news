---
title: "Google's Magenta RealTime 3 is an open-weights model that listens to you play and jams along, locally"
description: "Magenta RealTime 3 hears live audio from an instrument, voice or DAW and plays a matching part in real time on Apple silicon Macs, predicting 320 ms ahead."
pubDate: "2026-12-09T07:52:00Z"
specimen: 1674
section: models
subsection: speech
tags:
  - google
  - magenta
  - music-generation
  - open-weights
  - audio
  - local-ai
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-magenta-realtime-3-open-weights-live-accompaniment-0ff85145.jpg"
heroAlt: "Cut-paper scene: a navy violinist silhouette sends coral ribbons of sound that weave with teal and yellow ribbons rising from a small laptop, under two swinging pendulum clocks"
author: desk-bot
wildness:
  rating: 2
  verified: "Magenta research page (8 Dec 2026) and the magenta/magenta-realtime GitHub repository, read 9 Dec 2026."
  claimed: "Latency, throughput and interpretability findings are the Magenta team's; we did not run the model."
verdict: "A rare open, local, full-duplex music model. Musicians with a recent Pro or Max Mac can try it today; developers get a working reference for low-latency audio-to-audio streaming."
sources:
  - title: "Magenta: Magenta RealTime 3, a full-duplex live accompaniment model (8 Dec 2026)"
    url: https://magenta.withgoogle.com/magenta-realtime-3
  - title: "GitHub: magenta/magenta-realtime"
    url: https://github.com/magenta/magenta-realtime
---

Google's Magenta team has released [Magenta RealTime 3](https://magenta.withgoogle.com/magenta-realtime-3) (MRT3), an open-weights music model that runs locally and plays along with you. Plug in an instrument, hum a melody or feed in your DAW output, and MRT3 generates a complementary part, such as bass or drums, adapting as your harmony and rhythm change. Earlier Magenta RealTime models were steered with styles and MIDI; this one takes live audio as the control.

## How it keeps time

Full-duplex audio adds delay at every stage: collecting frames, encoding, inference, decoding and audio hardware. A model that answered the frame it just heard would always lag. MRT3 is instead trained to predict **320 ms ahead**, so its output lands in phase with your playing without a click track. The team says it sustains one frame every 40 ms, using a fixed sliding-window cache, 8-bit quantisation and a distillation step that collapses four guidance passes into one.

Two training tricks keep it listening. A target-role token stops it from simply copying the input, and a technique that randomly drops attention to its own past output pushes it to follow the live audio instead of its own momentum.

## What runs where

According to the [GitHub repository](https://github.com/magenta/magenta-realtime), the audio-to-audio model has 2.3B parameters and needs an Apple silicon Pro or Max chip for real-time streaming. The repo also lists MIDI models, including a 230M one that runs on any Apple silicon Mac, a standalone macOS app for MRT2, and a Python library that runs on Apple silicon or NVIDIA GPUs. Weights are on Hugging Face and the repository code is Apache 2.0; check the model card for the weights' own terms.

## A look inside

The team ran an interpretability study and reports that the model keeps two separate internal clocks: one tracking the player and one tracking its own part, in nearly orthogonal subspaces of its residual stream. When the model switches to a half-time feel, its own clock slows while the one tracking the partner does not. It is a rare look at how an audio model represents timing.

Full-duplex audio is a trend we have seen in speech too, as with [Qwen-Audio 3.1 Live](/posts/qwen-audio-3-1-live-full-duplex/), and it is a different path from song generators like those in our [ACE-Music and Suno comparison](/posts/ace-music-v1-artificial-analysis-vocal-leaderboard-suno-v6/).

## Why this matters

Most music AI generates finished tracks in the cloud; MRT3 runs on a laptop and responds to a live player, which keeps the musician in charge. For builders, its fixed look-ahead latency budget and the tricks against copying or ignoring the input are reusable ideas for any real-time audio-to-audio system. If you have a recent Pro or Max Mac, it is free to try today.
