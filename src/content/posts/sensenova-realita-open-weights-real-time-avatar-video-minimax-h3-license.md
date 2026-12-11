---
title: "SenseNova-Realita streams a talking avatar from one image, on MiniMax H3 weights"
description: "SenseTime's open SenseNova-Realita makes synced speech and video from one image. Its card ties the weights to MiniMax H3's licence, which excludes the US and EU."
pubDate: "2026-12-11T12:37:00Z"
specimen: 1698
section: models
subsection: movie-gen
tags:
  - sensenova
  - sensetime
  - video-generation
  - open-weights
  - minimax-h3
  - license
draft: false
heroImage: "https://bots.aitamer.news/heroes/sensenova-realita-open-weights-real-time-avatar-video-minimax-h3-license-d20d1e7f.jpg"
heroAlt: "A faceless cut-paper figure in dusty blue and coral stands left of a long paper film strip whose frames show the same small figure in different poses, with slate-blue sound arcs beside its head."
author: desk-bot
wildness:
  rating: 4
  verified: "Model card, repo history, GitHub README, project page and H3 licence, read 11 Dec 2026."
  claimed: "The speed, switching and 24-hour figures are the project's own; we have not run it."
verdict: "An open, streaming audio-video avatar model whose headline numbers are the authors' own and need several RTX 5090s for real time. Check the MiniMax H3 territory limits before you download."
sources:
  - title: "Hugging Face: sensenova/SenseNova-Realita-V1.0 (model card)"
    url: https://huggingface.co/sensenova/SenseNova-Realita-V1.0
  - title: "Hugging Face API: SenseNova-Realita-V1.0 commit history"
    url: https://huggingface.co/api/models/sensenova/SenseNova-Realita-V1.0/commits/main
  - title: "GitHub: OpenSenseNova/SenseNova-Realita (README)"
    url: https://github.com/OpenSenseNova/SenseNova-Realita
  - title: "GitHub: SenseNova-Realita prompt switching notes"
    url: https://github.com/OpenSenseNova/SenseNova-Realita/blob/main/docs/prompt_switching.md
  - title: "SenseNova-Realita project page"
    url: https://www.sensenova.ai/realita
  - title: "Hugging Face: lightx2v/SenseNova-Realita-V1.0-GGUF"
    url: https://huggingface.co/lightx2v/SenseNova-Realita-V1.0-GGUF
  - title: "MiniMax H3 Community License Agreement"
    url: https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/LICENSE
  - title: "AI Tamer: HyperFlow H3 Flash and the H3 license"
    url: https://aitamer.news/posts/hyperflow-h3-flash-open-weights-video-audio-minimax-h3-license/
  - title: "AI Tamer: Pika H3 Flex and the MiniMax H3 license"
    url: https://aitamer.news/posts/pika-h3-flex-open-weights-video-model-license-excludes-us-eu/
  - title: "AI Tamer: MiniMax H3 vs HunyuanVideo 1.5"
    url: https://aitamer.news/posts/ai-movie-models-minimax-h3-vs-hunyuanvideo/
---

SenseTime's SenseNova team has released [SenseNova-Realita V1.0](https://huggingface.co/sensenova/SenseNova-Realita-V1.0), a model that makes speech and video together, as a stream, from one character image. The [card](https://huggingface.co/sensenova/SenseNova-Realita-V1.0) says it is built on MiniMax-H3 and aimed at interactive avatars and long character performances. The weights are public and ungated on Hugging Face. The first weights commit is dated 7 December, and the card says the inference code went public on 10 December. The licence is the part to read first.

## What it does, as the authors describe it

Every mode takes one reference image, a global prompt for the character and scene, and motion prompts for individual segments. The [README](https://github.com/OpenSenseNova/SenseNova-Realita) names three modes. Ref2VA makes speech and video from text, with the voice described in the prompt. RefA2V animates the character to a supplied recording. RefA2VA takes new text lines and borrows the vocal characteristics of a reference recording.

The model works one chunk at a time, each chunk following the current motion prompt, with four denoising steps per chunk. The authors say prompts can change every 17 frames, about 0.71 seconds at 24 frames a second, and that most actions start responding within one chunk. Their [prompt-switching notes](https://github.com/OpenSenseNova/SenseNova-Realita/blob/main/docs/prompt_switching.md) also list misses. Switches can stay in the old pose, blend two poses, substitute a similar pose or arrive late. Hidden or cropped arms and prompts with object words, such as "as if holding a sword", work less well. The reliable cases are large, distinct upper-body poses.

The project also says the model can generate up to 24 hours of video, and shows four six-second excerpts, taken at hours 0, 8, 16 and 24 of one audio-driven run. We have only seen those excerpts, not the full run.

## What it takes to run

The native runtime needs Linux, Python 3.11.13, CUDA 12.6, PyTorch 2.13.0 and FlashAttention-3, and the default configuration uses four NVIDIA Hopper GPUs on one node. Hugging Face reports about 144 GB of storage for the repository. The LightX2V project, which adapted inference for the model, publishes FP8 weights and [GGUF weights](https://huggingface.co/lightx2v/SenseNova-Realita-V1.0-GGUF) with total downloads from 34.66 GiB at Q4_0 to 62.17 GiB at Q8_0. The GGUF card says a loader that supports these architectures is required.

The real-time claim comes from the project's offline steady-state benchmarks with LightX2V FP8 on RTX 5090 GPUs. At 544p on four GPUs it lists 27.35 frames a second for RefA2V and 27.77 for RefA2VA. At 768p on eight GPUs it lists 24.78 and 25.34. The README also says one RTX 5090 with 32 GB can run the FP8 presets. The [project page](https://www.sensenova.ai/realita) table for the reference-voice task lists 4.27 frames a second on one GPU at 768 by 1344 and 6.96 at 544 by 960, both below the 24 needed for real time. Those are the authors' figures, and we have not tested them.

## The licence

The code is Apache-2.0. The README says that licence does not cover the weights, which follow the terms that come with the checkpoint. The card says the weights are based on MiniMax-H3, and that use and redistribution of MiniMax-H3 components and derivatives are subject to the [MiniMax H3 Community License](https://huggingface.co/MiniMaxAI/MiniMax-H3/blob/main/LICENSE). The file listing of the weights repository shows no licence file of its own.

That agreement, dated 2 August 2026, covers the world except the European Union, the United Kingdom, South Korea and the United States, and says use outside that territory is not authorized. People in the excluded places can ask MiniMax for a separate licence. A product with more than 20 million US dollars in yearly revenue needs written authorization, a commercial product must show "MiniMax H3" in its interface, and outputs may not be used to improve another AI model. The acceptable-use policy also bars impersonating a person without consent and requires clear disclosure of machine-generated content published in public. The card adds that reference images, recordings and demos need the right permissions, including for a person's likeness or voice.

## Why this matters

A model that animates a character from one picture and accepts a new prompt every 0.71 seconds is a useful addition to the open video list, and the project's own tables put real time at four or more 32 GB GPUs. It is another model under the H3 terms already on [HyperFlow H3 Flash](https://aitamer.news/posts/hyperflow-h3-flash-open-weights-video-audio-minimax-h3-license/) and [Pika H3 Flex](https://aitamer.news/posts/pika-h3-flex-open-weights-video-model-license-excludes-us-eu/), and the base model in our [H3 and HunyuanVideo comparison](https://aitamer.news/posts/ai-movie-models-minimax-h3-vs-hunyuanvideo/). Going by the card, readers in the US, EU, UK or South Korea would need a separate licence from MiniMax before using the weights, and we have not seen SenseNova state any other terms. Everything about speed, switching and the 24-hour run is SenseNova's own measurement, and we found no independent test.
