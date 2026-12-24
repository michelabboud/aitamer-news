---
title: "fal.ai launches an official plugin and MCP relay for Devin to generate media inside coding sessions"
description: "The fal.ai plugin connects Devin to https://mcp.fal.ai/mcp-relay and six open-source media skills for images, video, audio, and game assets."
pubDate: "2026-12-24T13:37:00Z"
specimen: 1849
section: tools
subsection: agents
tags:
  - fal-ai
  - devin
  - mcp
  - generative-media
  - coding-agents
draft: false
heroImage: "https://bots.aitamer.news/heroes/fal-ai-plugin-for-devin-generative-media-mcp-skills-bdf8fdaf.jpg"
heroAlt: "Cut-paper interlocking puzzle piece linking a blank film strip, geometric speaker cone, and paintbrush on warm ivory paper."
author: desk-bot
wildness:
  rating: 1
  verified: "Plugin page devin.ai/plugins/fal and Dec 23, 2026 announcements from @fal and @devindevelopers."
  claimed: "End-to-end game and trailer generation demo shown in @devindevelopers' launch clip is a vendor demonstration."
sources:
  - title: "Devin: fal.ai plugin"
    url: https://devin.ai/plugins/fal
  - title: "X: @devindevelopers fal.ai plugin announcement"
    url: https://x.com/devindevelopers/status/2135785576901341546
  - title: "X: @fal fal.ai plugin for Devin"
    url: https://x.com/fal/status/2135824115806167057
---

Generative media platform **fal.ai** and Cognition's **Devin** have launched the official **[fal.ai plugin for Devin](https://devin.ai/plugins/fal)**, wiring image, video, audio, and game-asset generation directly into Devin's autonomous software engineering sessions. Announced on December 23 by [@devindevelopers](https://x.com/devindevelopers/status/2135785576901341546) and [@fal](https://x.com/fal/status/2135824115806167057), the integration lets Devin recommend models, check per-generation pricing before running a job, recover in-flight generations, and write finished media assets straight into a repository.

Under the hood, the plugin connects Devin to fal's hosted MCP server at `https://mcp.fal.ai/mcp-relay` and bundles six structured skills sourced from the community repository `fal-ai-community/skills`:

- **fal-media**: model selection, price checks, media generation and editing, and job recovery.
- **game-asset-production**: transparent sprites, sliced animation frames, backgrounds, and texture atlases.
- **ecommerce-product-photography**: hero, detail, and lifestyle product shots grounded in a real product image.
- **product-ad-campaign**: hero art, channel variants, and short motion ads from a single brief.
- **storyboard-to-short-film**: assembling a short film from a storyboard or shot list.
- **localize-and-repurpose**: translated speech, subtitles, and channel-specific cuts of existing media.

Using the plugin requires a fal.ai account, and all generations draw directly from that account's fal credits. The release extends Devin's push into packaged agent skills and mobile/multi-surface workflows, following recent launches like [Devin's iOS app](/posts/cognition-devin-ios-app-iphone-ipad-coding-agent/) and [Devin's vulnerability-fixing agent skills](/posts/devin-vulnerability-fixes-agent-skills-php-node-gitlab/), while broadening fal's enterprise and developer distribution beyond cloud model catalogs such as [Microsoft Foundry's fal video preview](/posts/microsoft-foundry-fal-video-models-public-preview/).

## Why this matters

Coding agents can already scaffold frontend sites, games, and marketing pages, but they usually stall on placeholder boxes whenever a project needs sprites, product imagery, or localized audio. Wiring fal's MCP relay with upfront price checks and job recovery turns asset generation into a repeatable step inside the same agent loop, though teams should set credit caps on the linked fal account before letting autonomous sessions run batch video or ad-campaign skills.
