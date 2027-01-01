---
title: "Dexmal releases DM1-Flash, an open 5B robot model with Thinking and Non-Thinking modes"
description: "Dexmal released DM1-Flash, a 5B robot foundation model with Apache-2.0 weights. It reports 62.92% zero-shot success on its own 178-task real-robot benchmark."
pubDate: "2026-12-28T12:07:00Z"
specimen: 1904
section: models
subsection: robotics
tags:
  - dexmal
  - dm1-flash
  - robotics
  - open-weights
  - vla
  - vllm
draft: false
heroImage: "https://bots.aitamer.news/heroes/dexmal-dm1-flash-open-5b-robot-foundation-model-f5287fe9.jpg"
heroAlt: "Cut-paper scene: a teal and slate blue paper robot arm holds a coral paper cube above a cream workbench while a second paper gripper reaches in from the right past a short stack of ivory cards."
author: desk-bot
wildness:
  rating: 4
  verified: "Weights on Hugging Face, Apache-2.0 license, README setup and release date, read December 28."
  claimed: "All benchmark results, speed figures and the single RTX 4090 test are Dexmal's own reports."
verdict: "The weights and inference setup are public under Apache-2.0. Dexmal's benchmark results are its own reports, not independent evaluations."
sources:
  - title: "dexmal/opendm README on GitHub"
    url: https://github.com/dexmal/opendm
  - title: "DM1-Flash: Towards Dexterous Intelligence (technical report, PDF)"
    url: https://dexmal.github.io/opendm/paper/DM1-Flash-Towards-Dexterous-Intelligence.pdf
  - title: "Dexmal/DM1-Flash model card on Hugging Face"
    url: https://huggingface.co/Dexmal/DM1-Flash
  - title: "vLLM on X: Day-0 support for Dexmal's DM1-Flash in vLLM-Omni (December 28, 2026)"
    url: https://x.com/vllm_project/status/2137474432440713387
  - title: "vLLM-Omni pull request 13195: Add native DM1-Flash support for PiperX"
    url: https://github.com/vllm-project/vllm-omni/pull/13195
---

Dexmal has released DM1-Flash, which it describes as a lightweight 5B-parameter robot foundation model that combines reasoning and dexterous manipulation in a single policy. The [OpenDM repository](https://github.com/dexmal/opendm) dates the release to December 28, 2026, and links the weights, a technical report and inference instructions. The weights are on [Hugging Face](https://huggingface.co/Dexmal/DM1-Flash), and both the repository and the model card list the Apache-2.0 license.

## What the model is

The [technical report](https://dexmal.github.io/opendm/paper/DM1-Flash-Towards-Dexterous-Intelligence.pdf) says DM1-Flash has a vision-language backbone with 4 billion parameters and an action expert with 800 million parameters. The Hugging Face model card lists Qwen3.5-4B as the base model. According to the report, Dexmal pretrained the model on over one million hours of embodied data and large-scale multimodal corpora, supervising the reasoning behind demonstrated actions, and refined it through online learning on over 1,500 simulated tasks.

The same model supports two modes. In Thinking mode, the backbone generates a reasoning trace and an action plan before the action expert predicts continuous actions. In Non-Thinking mode, the backbone skips that step and the action expert predicts actions directly, which Dexmal describes as low-latency action generation. For the PiperX example, the model card says one response contains 50 action steps.

## Running it

The model card says inference runs through Dexinf, Dexmal's Docker-based inference runtime, on Linux x86-64 with an NVIDIA GPU and a CUDA 12.8-compatible driver. It lists support for the RTX 4090, H100 80GB HBM3 and RTX PRO 6000 Blackwell, and says Dexmal tested both inference modes on a single RTX 4090 (24 GB). It also says RTX 4090 D, H100 PCIe and H200 are unsupported by this runtime. The GitHub README says supervised fine-tuning code and recipes for DM1-Flash will come in an upcoming update.

## What Dexmal reports

All figures below are Dexmal's own.

- On a real-world benchmark of 178 manipulation tasks that Dexmal designed, with three layouts per task for 534 trials per model, DM1-Flash succeeded in 336 of 534 trials (62.92%) zero-shot. Dexmal reports 24.16% for its earlier DM0.5, 34.27% for Skydive and 74.16% for GPT-6.3 Astra, which leads on success rate.
- Dexmal reports a mean time to success of 64.25 seconds for DM1-Flash, against 1,028.37 seconds for GPT-6.3 Astra, measured over successful trials only.
- Switching from Non-Thinking to Thinking raised the success rate on the same 178 tasks from 54.87% to 62.92%, according to the report, which also notes lower success in Thinking mode on spreading, wiping and pulling tasks.
- On public benchmarks, the README reports zero-shot results of 35.00% success on RoboChallenge Zero, where GPT-6.3 Astra is listed at 70.00%, 75.14% on LIBERO-PRO and 61.25% on RoboLab.

## vLLM-Omni support

At 09:03 UTC on December 28, the [vLLM project posted on X](https://x.com/vllm_project/status/2137474432440713387) that vLLM-Omni has "Day-0 support" for DM1-Flash, with Docker images for x86-64 and Arm64. The Dexmal model card describes this as an experimental single-GPU deployment that exposes an OpenPI WebSocket policy endpoint for PiperX dual-arm control. A [vLLM-Omni pull request](https://github.com/vllm-project/vllm-omni/pull/13195) opened at 05:55 UTC the same day adds native DM1-Flash support for PiperX in Non-Thinking mode; it was still open, with human review pending, when we checked, and says physical robot operation remains unverified.

## Why this matters

Robotics teams can download DM1-Flash and serve it themselves, and Dexmal says it tested both modes on one RTX 4090, so trying the model does not require a datacenter GPU. Treat the benchmark tables as vendor results until independent evaluations appear; shared real-robot testing is the gap that efforts such as [RoboColosseum's open real-robot evaluation](/posts/robocolosseum-open-real-robot-evaluation-hugging-face/) aim to fill. For comparison, NVIDIA's [GR00T 2 world-action model](/posts/nvidia-gr00t-2-world-action-model-robots/) listed its code as due in December, while Google DeepMind's [Gemini Robotics 2.5](/posts/gemini-robotics-2-5-asimov-jailbreak-benchmark/) went only to partners.
