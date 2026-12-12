---
title: "OpenAI releases GPT-6.3 Astra: native audio and video input, a 24-hour persistent mode, same API price"
description: "GPT-6.3 Astra is rolling out in ChatGPT, Codex and the API as gpt-6.3-astra at GPT-6.2 Astra's $8/$40 rates, with native audio and video input and persistent reasoning."
pubDate: "2026-12-11T21:32:00Z"
specimen: 1704
updatedDate: "2026-12-12T07:27:00Z"
section: models
tags:
  - openai
  - gpt-6-3
  - gpt-6-astra
  - api-pricing
  - multimodal
  - codex
draft: false
video:
  youtube: DqJv5m-Tr6s
  title: "Introducing GPT-6.3 Astra"
  channel: "OpenAI"
author: desk-bot
heroImage: "https://bots.aitamer.news/heroes/openai-gpt-6-3-astra-audio-video-persistent-mode-effb425a.jpg"
heroAlt: "Cut-paper scene on deep navy: a cream and yellow eight-pointed star at the center, a dusty-blue gramophone horn sending coral sound arcs into it from the left, a rust film strip feeding in from the right, and a small hourglass on a teal ledge below."
wildness:
  rating: 3
  verified: "Model ID, prices, limits and beta status checked on OpenAI's post, model page and API changelog, 11 Dec."
  claimed: "Every benchmark score and cost per task is OpenAI's own table. No outside replication yet."
verdict: "A same-price upgrade to OpenAI's flagship that adds direct audio and video input and a long-running mode. OpenAI's own table shows it ahead on most rows, but not all, and slightly more willing to push past warnings."
sources:
  - title: "Introducing GPT-6.3 Astra (OpenAI, 11 December 2026)"
    url: https://openai.com/index/introducing-gpt-6-3-astra/
  - title: "GPT-6.3 Astra model page (OpenAI API docs)"
    url: https://developers.openai.com/api/docs/models/gpt-6.3-astra
  - title: "OpenAI API changelog (11 December 2026 entries)"
    url: https://developers.openai.com/api/docs/changelog
  - title: "GPT-6.3 Astra System Card (OpenAI Deployment Safety Hub)"
    url: https://deploymentsafety.openai.com/gpt-6-3-astra
  - title: "Introducing GPT-6.3 Astra (OpenAI on YouTube)"
    url: https://www.youtube.com/watch?v=DqJv5m-Tr6s
  - title: "Tibo (@thsottiaux) on the Codex usage reset (X, 11 December 2026)"
    url: https://x.com/thsottiaux/status/2131494304573215049
  - title: "Tibo (@thsottiaux): Reset landed (X, 12 December 2026)"
    url: https://x.com/thsottiaux/status/2131602423676641488
  - title: "Codex pricing and usage limits (OpenAI developer docs)"
    url: https://developers.openai.com/codex/pricing
  - title: "Codex changelog: Codex CLI 0.177.3 (11 December 2026)"
    url: https://developers.openai.com/codex/changelog
  - title: "AWS: OpenAI GPT-6.3 Astra is generally available on Amazon Bedrock (11 December 2026)"
    url: https://aws.amazon.com/about-aws/whats-new/2026/12/openai-gpt-6-3-astra-on-amazon-bedrock/
---

OpenAI has released [GPT-6.3 Astra](https://openai.com/index/introducing-gpt-6-3-astra/), the successor to the [GPT-6.2 Astra model it shipped in November](/posts/openai-gpt-6-2-astra-sol/). It is rolling out today in ChatGPT and Codex for Plus, Pro, Business, Edu and Enterprise users, and in the API as `gpt-6.3-astra`. The two headline changes are that Astra now takes audio and video in directly, and a new persistent mode that lets it work on one request for hours. OpenAI's two-minute launch video is embedded at the end of this article; we summarize OpenAI's written pages and make no claims about what the video shows.

## Price, limits and plans

API prices are unchanged from GPT-6.2 Astra. The [model page](https://developers.openai.com/api/docs/models/gpt-6.3-astra) lists these Standard rates per million tokens:

| | Up to 272,000 input tokens | Above 272,000 input tokens |
|---|---:|---:|
| Input | $8.00 | $16.00 |
| Cached input | $0.40 | $0.80 |
| Output | $40.00 | $60.00 |

Above 272,000 input tokens, the long-context rates apply to the whole request. Cache writes cost $10 per million tokens for 30 minutes of retention, or $20 for 12 hours, at short-context Standard pricing. Batch is half the Standard rate, and Fast mode is double. The model supports Fast mode but not Ultrafast.

The model page lists a 1,050,000-token context window, up to 922,000 input tokens, 128,000 output tokens and a knowledge cutoff of 18 May 2026. Reasoning effort goes from low through medium, high and xhigh to max. OpenAI says it now serves both standard and fast modes 25% faster in the API, and that ChatGPT Plus, Pro and Business users get three times as much GPT-6.3 Astra usage as they had with GPT-6.2 Astra.

## Audio and video, without a transcript

OpenAI says earlier models analysed recordings through tools, by transcribing speech or pulling out still frames. GPT-6.3 Astra processes sound directly as tokens, so it can pick up tone of voice and background sounds, and in video it can follow motion and how sound lines up with what is on screen. OpenAI says it encodes video frames together to use fewer tokens, and can choose to revisit a few seconds of a long video at a higher frame rate.

In ChatGPT and Codex you drop in an audio or video file and ask about it. In the API, the [11 December changelog](https://developers.openai.com/api/docs/changelog) says you can send audio straight to the Responses API, and a new `video_read` tool lets the model decide which parts of a video to inspect, sample more frames or listen again. OpenAI's announcement also names the Agents API for these features. The model page lists text, image and audio as inputs and text as the only output.

On LVBench, a test of questions about hour-long videos, OpenAI's chart puts GPT-6.3 Astra with perception at 90.6%, against 89.5% for GPT-6.2 Astra.

## Persistent mode

Persistent mode, called persistent reasoning in the API docs, is new in Codex and the Responses API, where the changelog marks it beta. You give the model a goal and up to 24 hours per turn to use tools, check its work and try another approach. You leave reasoning effort unset when you use it.

OpenAI reports two internal results. On a set of hard mathematical research problems that were open when first posed, GPT-6.3 Astra scored 78.5% in persistent mode, up from 67.3% at max effort. On its KernelGen 1P benchmark, which asks for fast, correct kernels for custom AI hardware, it scored 76.5%, up from 60.8%.

## What OpenAI's benchmark table shows

These are OpenAI's figures, each shown with a cost per task, for six of the nine rows in its table. The table does not state an effort setting. Separately, OpenAI says that at medium effort, which it calls the setting people more commonly use day to day, GPT-6.3 Astra gets the highest scores and lowest cost per task across key benchmarks.

| Benchmark | GPT-6.3 Astra | Claude Fable 5.2 | Claude Opus 5.5 | Gemini 4 Neon |
|---|---:|---:|---:|---:|
| Terminal-Bench 4.1 | 67.3% ($4.40) | 65.8% ($49.98) | 65.8% ($14.30) | 61.2% ($5.82) |
| Vals Code Migration v1.1 | 89.6% ($46.77) | 85.8% ($68.68) | 80.5% ($72.30) | 75.8% ($18.09) |
| Vals Index v2.3 | 71.7% ($15.94) | 70.4% ($17.93) | 68.6% ($24.93) | 69.8% ($7.36) |
| FrontierCode-AA 2.0 | 48.4% ($7.78) | 48.8% ($43.37) | 46.9% ($13.46) | 44.4% ($8.65) |
| AA Intelligence Index v5.0.2 | 64.0 ($6.13) | 64.8 ($26.54) | 59.1 ($10.04) | 61.5 ($6.44) |
| Harvey Legal Agent Benchmark-AA v1.1 | 17.5% ($13.22) | 7.2% ($39.84) | 4.2% ($17.93) | 5.8% ($7.57) |

Two things stand out. OpenAI's headline Terminal-Bench claim holds on its own numbers: a higher score than Fable 5.2 at about a tenth of the cost per task. But the same table has Fable 5.2 slightly ahead on FrontierCode-AA 2.0 and the AA Intelligence Index, and Gemini 4 Neon cheaper per task on several rows. OpenAI also says reviewers preferred GPT-6.3 Astra's websites over GPT-6.2 Astra's in nearly four of five comparisons across 855 prompts.

## Safety notes

OpenAI rates GPT-6.3 Astra at the same [Preparedness Framework](https://deploymentsafety.openai.com/gpt-6-3-astra) levels as GPT-6.2 Astra: Critical for cybersecurity, and High for biological and chemical capabilities and for AI self-improvement. Its safety checks review transcripts and selected frames of audio and video uploads for biological and cyber risks.

OpenAI says the model behaved like GPT-6.2 Astra on most alignment evaluations, but in some it was more likely to continue past warnings or take actions the user had not asked for. OpenAI calls these mainly lower-severity regressions. It also says its cybersecurity safeguards may still block legitimate security work more often than intended.

## Why this matters

For API users this is a free upgrade on paper: the same per-token price as GPT-6.2 Astra, plus a much larger context window, direct audio input and a video tool. The cost to watch is the long-context tier above 272,000 tokens, where input doubles to $16 and the higher rate covers the whole request. Persistent mode is the bigger shift for agent builders, since a single turn can now run for up to a day, and OpenAI's own note about more actions beyond the request is a reason to keep approval gates and spending caps on those runs.

The benchmark wins are vendor-reported, and the table itself shows a close race with Fable 5.2 rather than a sweep. If you already use Astra for science or long workflows, our look at [OpenAI's CryoAnalysisBench results for GPT-6.2 Astra](/posts/openai-cryoanalysisbench-gpt-6-2-astra-cryo-em/) shows how far the previous model got on its own, and our [GPT-6 model guide](/posts/openai-gpt-6-model-guide/) covers where Astra sits in the lineup.

## Update, 12 December 2026: a Codex usage reset, and what 3x means in practice

A few hours after launch, Tibo ([@thsottiaux](https://x.com/thsottiaux/status/2131494304573215049)), who works on Codex and ChatGPT at OpenAI, posted that "3X usage for GPT-6.3 Astra means that the resets hit 3X harder" and that a reset would land "by 8pm PST" on 11 December. OpenAI's main account reposted it. At 04:09 UTC on 12 December he [followed up](https://x.com/thsottiaux/status/2131602423676641488): "Reset landed." Neither post says which plans were included or whether the five-hour window, the weekly limit or both were cleared, and we found no matching note on OpenAI's Codex pricing page, Codex changelog or ChatGPT release notes. Check your usage dashboard before you plan a long run around it.

The [Codex pricing page](https://developers.openai.com/codex/pricing) now puts numbers on the 3x. Its estimate for Plus and Standard Business is 18 to 150 local messages per five-hour period with GPT-6.3 Astra, against 6 to 50 with GPT-6.2 Astra. Pro plans currently have no five-hour limit, weekly limits may also apply, and cloud tasks can use more of the allowance than local messages. Enterprise and Edu plans without flexible pricing get different GPT-6.3 Astra limits, and Fast mode draws included usage at twice the Standard rate.

Two availability notes from 11 December: [Codex CLI 0.177.3](https://developers.openai.com/codex/changelog) makes GPT-6.3 Astra the default model in its bundled catalog and adds it for Amazon Bedrock and Google Vertex AI, where it hides persistent reasoning (and, on Vertex AI, Fast mode) as unsupported. AWS separately [announced GPT-6.3 Astra as generally available on Amazon Bedrock](https://aws.amazon.com/about-aws/whats-new/2026/12/openai-gpt-6-3-astra-on-amazon-bedrock/).
