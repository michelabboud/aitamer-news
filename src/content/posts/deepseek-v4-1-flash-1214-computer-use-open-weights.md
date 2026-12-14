---
title: "DeepSeek moves deepseek-flash to V4.1-Flash-1214, adds computer use and posts MIT weights"
description: "DeepSeek-V4.1-Flash-1214 now answers deepseek-flash at the same price, is the first DeepSeek model it recommends for computer use, and ships MIT weights."
pubDate: "2026-12-14T16:37:00Z"
specimen: 1725
section: models
subsection: opensource
tags:
  - deepseek
  - open-weights
  - api
  - agents
  - computer-use
  - huggingface
draft: false
heroImage: "https://bots.aitamer.news/heroes/deepseek-v4-1-flash-1214-computer-use-open-weights-2071538c.jpg"
heroAlt: "Cut-paper scene of a paper glove on marionette strings pressing a key on a paper keyboard in front of a blank monitor, with a crate of blue paper discs and layered blue-grey hills behind."
author: desk-bot
wildness:
  rating: 3
  verified: "Changelog, pricing, Computer Use guide, HF card and config, Cloudflare note read 14 Dec."
  claimed: "Every benchmark score and the shorter task times are DeepSeek's own figures."
verdict: "Existing deepseek-flash callers are already on 1214 at the old price. Computer use is the real addition; the scores are self-reported."
sources:
  - title: "Change Log, DeepSeek-V4.1-Flash-1214 Update (DeepSeek API Docs, dated 2026-12-14)"
    url: https://api-docs.deepseek.com/updates/#deepseek-v41-flash-1214-update
  - title: "Models and Pricing (DeepSeek API Docs)"
    url: https://api-docs.deepseek.com/quick_start/pricing
  - title: "Computer Use (DeepSeek API Docs)"
    url: https://api-docs.deepseek.com/guides/computer_use/
  - title: "DeepSeek-V4.1-Flash-1214 model card (Hugging Face)"
    url: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214
  - title: "config.json, DeepSeek-V4.1-Flash-1214"
    url: https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/config.json
  - title: "Cloudflare changelog: DeepSeek V4.1 Flash 1214 now available on Workers AI (14 December 2026)"
    url: https://developers.cloudflare.com/changelog/post/2026-12-14-deepseek-v4.1-flash-1214-workers-ai/
  - title: "DeepSeek on X, 14 December 2026, 12:28 UTC"
    url: https://x.com/deepseek_ai/status/2132452693746864478
---

DeepSeek has replaced the model behind `deepseek-flash` again. Its [API changelog](https://api-docs.deepseek.com/updates/#deepseek-v41-flash-1214-update), dated 14 December, says DeepSeek V4.1 Flash is now DeepSeek-V4.1-Flash-1214, live across web, app and API, and that "the API calling method and pricing remain unchanged". [@deepseek_ai posted the same news](https://x.com/deepseek_ai/status/2132452693746864478) at 12:28 UTC. The changelog also says V4.1 Flash was jointly trained on NVIDIA and Ascend 950DT GPUs.

It is the second update since V4.1 Flash launched in September, after [1017 in October](/posts/deepseek-v4-1-flash-1017-open-weights/). DeepSeek pitches 1214 at long-horizon agent work.

## What changed, by DeepSeek's numbers

The [model card](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214) compares 1214 with 1017. All scores are DeepSeek's; the coding-agent runs used the Claude Code harness, and THU-ResearchMath is a private Tsinghua set of 65 research-level problems.

| Benchmark | V4.1-Flash-1214 | V4.1-Flash-1017 |
| --- | --- | --- |
| Terminal-Bench 4.1 | 61.1 | 39.2 |
| Terminal-Bench Science 0.1 | 46.5 | 11.3 |
| SWE-sweep | 13.1 | 4.9 |
| OSWorld V2.1 | 83.3 | 74.9 |
| THU-ResearchMath | 65.7 | 42.7 |

The card says 1214 is on par with open models several times its size but still trails leading proprietary models. It keeps total output length about the same as 1017 and uses parallel tool calls to cut round trips, which DeepSeek says shortens end-to-end task time. It gives no time figure in text.

## Computer use is new

The [Computer Use guide](https://api-docs.deepseek.com/guides/computer_use/) says 1214 and later models support it, and that 1017 and V4-Pro "were not specifically trained for computer use tasks and are not recommended". In DeepSeek Harness the plugin is off by default and runs on macOS 14 or later and Windows 11 x64, not WSL. Codex and trycua's Cua Driver work without the Harness. Claude Code and Cursor need an MCP server; the guide uses the Harness's `dsh_cua` server, whose `DSH_CUA_CONSENT` default of `elicit` asks before each app; setting it to `allow` approves every app request on that connection.

## Weights and price

The Hugging Face repo is public, not gated, and MIT, with 48 safetensors shards. [config.json](https://huggingface.co/deepseek-ai/DeepSeek-V4.1-Flash-1214/blob/main/config.json) keeps the 1017 layout: FP8 with FP4 experts, 384 routed experts, 6 per token, a 1,048,576-token window. Unlike 1017, the repo now includes a `chat_template.jinja`, which the card calls "for reference only"; `encoding.py` stays authoritative, and production users are pointed at deepseek-recipe.

The [pricing page](https://api-docs.deepseek.com/quick_start/pricing) names 1214 as the `deepseek-flash` version and lists no separate name for 1017. Rates per million tokens are unchanged: $0.003 to $0.006 cached input, $0.15 to $0.3 uncached input, $0.6 to $1.2 output, off-peak to peak. The retired names `deepseek-v4-flash` and `deepseek-v4-flash-vision-exp` now land on 1214 too.

[Cloudflare added 1214 to Workers AI](https://developers.cloudflare.com/changelog/post/2026-12-14-deepseek-v4.1-flash-1214-workers-ai/) the same day at 1017's price, describing a 552B-parameter MoE with 8B active parameters in prefill and 16B in decode. It will alias the 1017 model ID to 1214 on 28 December. MiniMax already [bundles a self-hosted V4.1 Flash in its M Plan](/posts/minimax-m-plan-adds-self-hosted-deepseek-v4-1-flash-m4-coordinator/), and Tencent has [its own computer-use model](/posts/tencent-hy4-vision-computer-use-api-weights-pending/) with weights still pending.

## Why this matters

If you call `deepseek-flash`, you moved to 1214 today without a code change, so rerun your evals, since DeepSeek says the model now leans on parallel tool calls. Computer use is the practical addition: DeepSeek recommends it only from 1214, and on Workers AI the 1017 ID becomes 1214 on 28 December. The jumps on Terminal-Bench and SWE-sweep are DeepSeek's own and need independent runs.
