---
title: "GitHub Copilot adds decision models for fast yes-no and routing calls in the SDK and CLI"
description: "Copilot can now ask up to 32 structured questions in one call and get probabilities back, via the SDK or copilot -p --decision. Public preview, all plans."
pubDate: "2026-12-14T08:07:00Z"
specimen: 1721
section: tools
subsection: copilot
tags:
  - github-copilot
  - decision-models
  - copilot-cli
  - copilot-sdk
  - agents
  - automation
draft: false
heroImage: "https://bots.aitamer.news/heroes/github-copilot-decision-models-sdk-cli-public-preview-4ca1645f.jpg"
heroAlt: "Cut-paper scene of a blue toy train nearing a track fork while a paper hand pulls a switch lever beside a balance scale with two gold pans, under layered hills."
author: desk-bot
wildness:
  rating: 2
  verified: "GitHub changelog: decision models (12 Dec), programmatic tool calling (10 Dec); read 14 Dec."
  claimed: "No prices, limits or accuracy figures were published for the two named decision models."
verdict: "A useful building block for scripts and agent workflows that already run on Copilot. Test calibration on your own labels before you let it route anything important."
sources:
  - title: "GitHub Changelog: Decision models in GitHub Copilot (12 December 2026)"
    url: https://github.blog/changelog/2026-12-12-decision-models-in-github-copilot-cli-and-sdk/
  - title: "GitHub Changelog: Programmatic tool calling in GitHub Copilot (10 December 2026)"
    url: https://github.blog/changelog/2026-12-10-programmatic-tool-calling-in-github-copilot/
---

GitHub has put [decision models into Copilot](https://github.blog/changelog/2026-12-12-decision-models-in-github-copilot-cli-and-sdk/) as a public preview on every Copilot plan. They are not chat models. They answer structured questions, such as yes or no, pick one of several options, or give a score, and return a probability for each answer in a single pass.

GitHub's pitch is the small calls that agents and automations make all the time: does this issue need escalating, which tool or workflow should run next, how good is this output. Today those calls often cost a full chat turn and a parse of free text.

## How you call them

There are two ways in, according to the changelog:

- **Copilot SDK:** a `decisions.ask` RPC, available in every Copilot SDK, takes up to 32 structured questions over one shared context in a single request. `models.list` shows which decision models you can use. GitHub names two: `gpt-6-luna-decisions` and `microsoft-decision-1-1`.
- **Headless from any Copilot client:** `copilot -p` with the `--decision` option, in boolean or multiple-choice mode, reads the shared context from standard input and prints short text or JSONL. That makes it easy to drop into shell scripts, skills and CI jobs.

Decision models are for programmatic and headless use only. They do not show up in the interactive model pickers.

## Part of a busy week for Copilot's agent plumbing

Two days earlier GitHub shipped [programmatic tool calling](https://github.blog/changelog/2026-12-10-programmatic-tool-calling-in-github-copilot/) as an opt-in preview in Copilot CLI, the Copilot app, VS Code and the SDK. The model writes a short JavaScript program that Copilot runs through a `run_program` tool, so it can chain calls and filter large outputs without a round trip per call. GitHub says the programs run in a restricted environment with no direct access to files, network or shell beyond Copilot's existing tools, and every call still goes through the normal permission prompts.

Decision models themselves are not new as a category. OpenAI opened a [Decisions API beta on gpt-6-luna](/posts/openai-decisions-api-public-beta/) in October, Google followed with [Gemini Decision 1](/posts/gemini-decision-1-decisions-api-calibrated-probabilities/), and Cloudflare moved its own model to [Clef 2](/posts/cloudflare-clef-2-decision-model-qwen4-workers-ai-open-weights/) this week. What GitHub adds is access through the Copilot seat a team already pays for, with no separate API account.

## What GitHub has not said

The changelog gives no prices, rate limits, context limits or accuracy numbers for either model, and does not say how decision calls count against Copilot usage. It also does not say what "scoring" questions return beyond probabilities per answer.

## Why this matters

If your scripts or agents already shell out to `copilot`, you can replace "ask the chat model, then regex the answer" with one call that returns probabilities you can threshold. Batching up to 32 questions over the same context should cut repeated prompt tokens for triage jobs. Because GitHub has published no accuracy or cost figures, run it against a labelled sample of your own issues or outputs before letting it route real work.
