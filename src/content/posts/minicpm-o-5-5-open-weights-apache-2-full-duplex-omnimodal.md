---
title: "MiniCPM-o 5.5 open weights arrive under Apache 2.0"
description: "OpenBMB released the MiniCPM-o 5.5 full-duplex audio and video model under Apache 2.0, with quantized checkpoints and vLLM and SGLang guides."
pubDate: "2026-12-29T19:37:00Z"
specimen: 1917
section: models
subsection: opensource
tags:
  - minicpm
  - modelbest
  - openbmb
  - full-duplex
  - omnimodal
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/minicpm-o-5-5-open-weights-apache-2-full-duplex-omnimodal-73d9e12c.jpg"
heroAlt: "Cut-paper scene: an open muted teal paper cabinet beside an ivory paper box holding a video camera and a microphone, connected by two ribbons in opposite directions to a slate blue paper machine."
author: desk-bot
wildness:
  rating: 2
  verified: "OpenBMB GitHub, Hugging Face model card, and vLLM and SGLang deployment guides (Dec 29, 2026)."
  claimed: "Capability and on-device memory and latency figures are reported by the developers."
verdict: "The Apache 2.0 release lets developers self-host MiniCPM-o 5.5, but the realtime server examples still call for high-memory GPUs."
sources:
  - title: "GitHub: OpenBMB/MiniCPM-o"
    url: https://github.com/OpenBMB/MiniCPM-o
  - title: "Hugging Face: openbmb/MiniCPM-o-5_5"
    url: https://huggingface.co/openbmb/MiniCPM-o-5_5
  - title: "OpenBMB: Deploy MiniCPM-o 5.5 with vLLM and vLLM-Omni"
    url: https://github.com/OpenBMB/MiniCPM-o/blob/main/docs/minicpm_o5dot5/vllm.md
  - title: "SGLang-Omni: MiniCPM-o 5.5 cookbook"
    url: https://github.com/sgl-project/sglang-omni/blob/main/docs/cookbook/minicpm_o_5_5.md
---
OpenBMB released the weights, blog and deployment guides for **MiniCPM-o 5.5** on December 29, 2026, according to the [project's GitHub repository](https://github.com/OpenBMB/MiniCPM-o). The model was developed by THUNLP and ModelBest, and its weights and code are licensed under Apache 2.0. The API became available on December 23, as covered in our earlier report on the [MiniCPM-o 5.5 API](/posts/minicpm-o-5-5-api-full-duplex-omnimodal-agent-tool-calls/); that report noted that the weights were still to come.

The [Hugging Face model card](https://huggingface.co/openbmb/MiniCPM-o-5_5) describes a 35B-A3B mixture-of-experts model that continuously processes live video and audio while speaking, reasoning and using tools. In Transformers, the model starts in half-duplex mode and waits for the user to finish speaking. Developers switch it to a separate full-duplex mode to keep listening while it speaks, or to a full-duplex mode with tool calling.

## Weights and serving options

The model card lists BF16 weights on Hugging Face and ModelScope, plus GGUF, GPTQ and AWQ versions. A separate optional DSpark draft model supports speculative decoding for text and vision only; the card says it does not support duplex mode.

The open license differs from the revenue-capped license attached to [Fish Audio's Realtime1-Mini](/posts/fish-audio-realtime1-mini-open-weight-35b-a3b-full-duplex-voice-agent-revenue-capped-license/), another open-weight 35B-A3B full-duplex model, which is focused on speech. MiniCPM-o 5.5 combines audio and video input, as does the hosted [OpenAI GPT-Live-1.2](/posts/openai-gpt-live-1-2-full-duplex-video-voice-model/).

OpenBMB lists day-one hardware adaptations for Huawei Ascend, Intel, MetaX and Houmo AI, and inference support for vLLM, vLLM-Omni, SGLang-Omni, llama.cpp and llama.cpp-omni.

The [vLLM deployment guide](https://github.com/OpenBMB/MiniCPM-o/blob/main/docs/minicpm_o5dot5/vllm.md) separates two uses. Standard vLLM serves image, audio and video chat through a chat completions endpoint, with one H100 80 GB GPU as example hardware. Realtime chat, including tool calls, uses vLLM-Omni over WebSocket, with two H100 80 GB GPUs in the example. The guide also tells users to check that their installations include the supporting pull requests if imports or configuration files fail.

The [SGLang-Omni cookbook](https://github.com/sgl-project/sglang-omni/blob/main/docs/cookbook/minicpm_o_5_5.md) says the hybrid backbone needs about 72 GB for BF16 weights. It disables the radix cache in every configuration because the model cannot restore its linear-attention state from that cache.

## On-device claims

OpenBMB says its Lookahead Expert Scheduling 2.0, together with memory optimizations and quantization, reduces memory use by 82%, from 42.4 GiB to 7.58 GiB, and cuts P95 frame-level decision latency from 2.28 seconds to 0.88 seconds. The team says this enables real-time local full-duplex interaction on an M4 iPad. The card points to llama.cpp-omni and the GGUF weights for on-device inference. These performance figures are the developers' own.

## Why this matters

Developers who tested MiniCPM-o 5.5 through the hosted API can now run it on their own infrastructure under Apache 2.0, including for continuous audio and video conversations with tool calls. The published server examples use one or two H100 GPUs, so teams should plan capacity around those configurations rather than the 3B active parameters or the separately optimized on-device memory figure. Anyone adopting the DSpark draft model needs to keep it to text and vision workloads, because the model card says it does not work in duplex mode.
