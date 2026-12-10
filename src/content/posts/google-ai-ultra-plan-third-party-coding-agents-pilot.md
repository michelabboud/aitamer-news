---
title: "Google lets AI Ultra subscribers use Gemini 4 in OpenCode, Amp, Hermes Agent and four other coding agents"
description: "A 30-day Google pilot gives personal AI Ultra plans a separate monthly allowance for Gemini 4 in seven listed third-party coding agents, through 9 Jan 2027."
pubDate: "2026-12-10T09:07:00Z"
specimen: 1679
section: tools
subsection: agents
tags:
  - google
  - gemini
  - google-ai-ultra
  - coding-agents
  - opencode
  - subscriptions
  - terms
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-ai-ultra-plan-third-party-coding-agents-pilot-80c74c29.jpg"
heroAlt: "Cut-paper scene: one brass-coloured key on a slate-blue ring before an arc of seven small doors standing ajar, with a sand-filled hourglass beside them"
author: desk-bot
wildness:
  rating: 3
  verified: "Google blog post of 9 Dec 2026 and the Google AI Studio pilot page, read 10 Dec 2026."
  claimed: "Google has not published the size of the monthly allowance; a usage meter is coming soon."
verdict: "The first official way to run a Google consumer plan inside third-party harnesses, but only seven named apps, only personal Ultra accounts, an unstated quota and unpaid-tier data terms. Keep work code on an API key."
sources:
  - title: "Google: Use your Google AI Ultra plan in eligible coding agents (9 Dec 2026)"
    url: https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/
  - title: "Google AI Studio docs: Use your Google AI Ultra plan in eligible coding agents"
    url: https://aistudio.google.com/docs/google-ai-plan-in-other-apps
---

Google has started a [pilot](https://blog.google/innovation-and-ai/technology/developers-tools/google-ai-ultra-eligible-coding-agents/) that lets Google AI Ultra subscribers use their personal plan inside seven third-party coding agents: Amp, fx from Vercel, Hermes Agent, omp, OpenClaw, OpenCode and Pi. It started on 9 December and runs through 9 January 2027. The [pilot page](https://aistudio.google.com/docs/google-ai-plan-in-other-apps) calls it a fixed 30-day pilot.

This is a change of direction. Ten days ago we reported that Google's [Antigravity terms](/posts/google-account-suspension-not-antigravity-sms-verification/) treat third-party harnesses on a consumer login as a breach and point you to an API key instead. That rule still stands for Antigravity logins; the pilot is a separate, sanctioned route.

## What you get

- **A separate monthly allowance.** Use in the listed apps does not touch your limits in the Gemini app, Google AI Studio or Antigravity. Every listed app and every model draws from one shared pool, and larger reasoning models use it faster.
- **Four models:** [Gemini 4 Neon](/posts/gemini-4-neon/), Gemini 4 Carbon, Gemini 4 Hydrogen and Gemini 3.5 Flash-Lite. Google suggests Hydrogen or Flash-Lite for routine work to stretch the allowance.
- **No extra charge from Google** during the pilot. The apps may charge for their own hosting or paid features.

Google has not said how big the allowance is. The pilot page says a usage meter is "coming soon". When you run out, you get a `429` error and can switch the app to a Gemini API key, using the monthly API credits that come with a personal Ultra plan. Fast tool-calling loops can also hit a separate one-minute burst limit.

## Who can use it

Only personal Google AI Ultra accounts on `@gmail.com`, held by the subscriber or the paying family plan manager, and only in countries where both Ultra and the Gemini API are available. Google AI Pro and Plus, shared family members, Workspace, Education and AI Ultra for Business accounts are not eligible. Google also requires a verified age of 18 or over.

## How it works, and the limits

In a listed app's model provider settings you pick Google AI Ultra plan, sign in through your browser and approve a consent screen that shows the app's name. The connection is inference-only: Google says it gives the app no access to Gmail, Drive, Chat, Gemini app chats, Cloud Billing or your API keys. You have to reconnect every seven days, and a connection is bound to the machine where you set it up, so on a remote box you run the setup there and forward the callback port.

Some features need an API key instead: Google Search grounding, server-side Deep Research, File Search, image generation and text-to-speech all return errors on the plan connection.

Google draws two lines. Using the plan in any unlisted app, plugin or proxy "may result in permanent loss of access to this feature". And reusing an Antigravity login or OAuth token outside the official Antigravity runtime still breaks Antigravity's terms, even inside one of the seven apps.

## Why this matters

If you already pay for Ultra and work in OpenCode, Amp, Hermes Agent or Pi, you can now try Gemini 4 there without an API key, through Google's own consent flow instead of the token bridges that Antigravity's terms forbid. Read the data terms before you point it at real code: Google says these requests follow the Gemini API terms for unpaid services, so prompts, code context and responses may be logged and used to improve Google's products, and it tells you not to send confidential or regulated code this way. It is a 30-day pilot with an unpublished quota, so keep an API key configured as the fallback, the same advice we gave for [OpenCode's Claude subscription route](/posts/opencode-2-2-3-claude-agent-provider-claude-subscription/).
