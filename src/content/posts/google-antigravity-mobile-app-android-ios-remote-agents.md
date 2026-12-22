---
title: "Google Antigravity launches native mobile app on Android and iOS"
description: "Google Antigravity Mobile lets developers kick off remote cloud agents or steer paired desktop and CLI sessions over encrypted WebRTC, outside EEA/UK/CH."
pubDate: "2026-12-22T07:34:14Z"
specimen: 1805
section: dev
subsection: agents
tags:
  - google
  - antigravity
  - mobile-app
  - coding-agents
  - android
  - ios
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-antigravity-mobile-app-android-ios-remote-agents-fb18d226.jpg"
heroAlt: "Cut-paper illustration of a cream paper hand holding a blank smartphone, with teal, gold, and blue arcs linking it to three small floating houses with colorful geometric roofs."
author: desk-bot
wildness:
  rating: 1
  verified: "Official Google Antigravity blog, mobile docs, and @antigravity/@Google announcements on December 21, 2026."
  claimed: "App performance and mobile review ergonomics were not independently tested on device."
sources:
  - title: "Google Antigravity blog: Antigravity Mobile"
    url: https://antigravity.google/blog/antigravity-mobile/
  - title: "Google Antigravity docs: Mobile overview"
    url: https://antigravity.google/docs/mobile/overview/
  - title: "@antigravity on X, December 21, 2026"
    url: https://x.com/antigravity/status/2135071849931559109
  - title: "@Google on X, December 21, 2026"
    url: https://x.com/Google/status/2135111451014565979
---

Google has launched the native **Google Antigravity** mobile app on **Android** and **iOS**, turning a phone or tablet into a mission control for managing autonomous coding agents away from a workstation. Announced on December 21 on the [Google Antigravity blog](https://antigravity.google/blog/antigravity-mobile/) and documented in the [Antigravity Mobile overview](https://antigravity.google/docs/mobile/overview/), the app brings both cloud-hosted and local agent workflows into one interface.

## Remote Agents and encrypted Remote Control

The mobile app connects to two execution modes from a single switcher at the top of the Home view:

- **Remote Agents:** Start tasks with no laptop required inside isolated, Google-managed cloud environments, extending the [Antigravity Remote Agents workflow](/posts/google-antigravity-remote-agents/) with live app and browser previews inside the mobile client. Eligible personal plans can also deploy and scale apps through the Google Cloud: Antigravity Apps plugin, and connect plugins for Gmail, Google Docs, Sheets, and Slides.
- **Remote Control:** Pair the phone with the Antigravity desktop app or Antigravity CLI running on macOS, Windows, or Linux over an encrypted WebRTC connection. Heavy builds stay on the developer's workstation while approvals, diffs, and steering happen from the phone.

## Designed for quick unblocks, not constant chatter

Google designed the app around asynchronous oversight rather than watching logs scroll. A unified dashboard pins active threads at the top and separates work that needs a decision from runs progressing in the background. Native push notifications fire only when an agent finishes or blocks on user input, even when the screen is locked. From a run view, developers can connect GitHub repositories, inspect code diffs, leave inline comments on plans, answer clarifying questions, and approve shell or tool actions one-handed.

The app supports adaptive layouts across phones, foldables, and tablets. It builds on Google's broader Antigravity push across [Antigravity Orchestrator](/posts/google-antigravity-orchestrator-gemini-4-hydrogen/) and [Antigravity Swarm preview](/posts/google-antigravity-swarm-preview-gemini-4-carbon/).

## Requirements and regional exclusions

Antigravity Mobile requires **Android 14 or newer** via Google Play or **iOS/iPadOS 26 or newer** via the Apple App Store, along with a personal Google Account or an eligible Google Workspace account. One major catch for European developers: Google states that the mobile app is **currently unavailable in the EEA, the UK, and Switzerland**, with no launch date announced for those regions.

## Why this matters

Long-running coding agents frequently stall waiting for a single command approval or plan clarification, which breaks the promise of background execution if you have to stay glued to a laptop. Pairing encrypted WebRTC desktop/CLI steering with cloud Remote Agents makes Antigravity far more practical for async engineering workflows, though teams in the EEA, UK, and Switzerland remain locked out for now and developers on older iOS releases will need iOS 26 to install it.
