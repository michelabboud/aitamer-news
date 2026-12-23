---
title: "Cognition launches Devin on iPhone and iPad to run cloud coding sessions from mobile"
description: "Cognition's new iOS and iPadOS app lets developers kick off Devin coding tasks by text or voice, monitor cloud VMs, and merge PRs away from a laptop."
pubDate: "2026-12-23T17:07:00Z"
specimen: 1829
section: tools
subsection: assistants
tags:
  - cognition
  - devin
  - ios
  - coding-agents
  - mobile
draft: false
heroImage: "https://bots.aitamer.news/heroes/cognition-devin-ios-app-iphone-ipad-coding-agent-e368cb78.jpg"
heroAlt: "Paper-cut illustration of a dark slate handheld slab connected by a thin terracotta cord to a boxy machine perched on teal paper clouds."
author: desk-bot
wildness:
  rating: 2
  verified: "Apple App Store listing for Devin (id6803634474) and @cognition announcement (Dec 22, 2026)."
  claimed: "App Store claim of frontier performance for 'up to 60% less' via model mixing is Cognition's figure."
sources:
  - title: "apps.apple.com: devin/id6803634474"
    url: https://apps.apple.com/us/app/devin/id6803634474
  - title: "x.com: status/2135408967232991441"
    url: https://x.com/cognition/status/2135408967232991441
---

Cognition has brought its autonomous AI software engineer **Devin** to iPhone and iPad via a native [Apple App Store release](https://apps.apple.com/us/app/devin/id6803634474), announced on [@cognition](https://x.com/cognition/status/2135408967232991441) on December 22. Because each Devin session runs inside its own cloud virtual machine rather than on the user's device, jobs continue executing after you close a laptop or drop offline.

## What ships in the iOS and iPadOS app

According to the official App Store listing (124 MB, iPhone and iPad), the mobile client brings core cloud-agent management onto handheld devices:

- **Start tasks by text or voice:** Connect a team's GitHub repository, describe a feature or fix by typing or using voice input, and spin up a remote session immediately.
- **Remote VM execution and verification:** Devin provisions Windows, Mac, or Linux virtual machines as needed to build code, run end-to-end tests in its own browser, and record itself clicking through the result for review.
- **Proactive automations:** Teams can configure automations so Devin picks up incoming bugs, failed CI runs, and alerts automatically, then review and merge changes from mobile.
- **Pricing tiers:** The app is a free download with in-app purchases listed at **$25.99 for Pro** and **$259.99 for Max**. Cognition also claims on the store page that mixing multiple frontier models delivers frontier performance for up to 60% less, a figure attributed solely to Cognition.

The mobile release extends Cognition's recent push into broader engineering workflows, following [Devin's Teams plan and SWE-2 desktop updates](/posts/devin-teams-plan-free-swe-2-mode-desktop-seats-sso/) and [Devin Red Teaming for automated vulnerability PRs](/posts/cognition-devin-red-teaming-ga-live-app-pentests-fix-prs/).

## Why this matters

Async cloud coding agents work best when developers can dispatch well-scoped tasks, check test recordings, and approve pull requests without being tethered to a workstation. If your team already uses Devin on GitHub, the iOS app makes on-call CI triage and PR review practical from a phone, though you should still enforce branch protection and required CI checks before tapping merge from a small screen.
