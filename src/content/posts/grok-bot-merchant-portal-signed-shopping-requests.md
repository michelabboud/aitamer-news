---
title: "Grok Bot adds a merchant portal for websites that want to serve shopping agents"
description: "Merchants can claim their websites, add product catalogs and identify Grok Bot's signed requests through a new portal announced December 30."
pubDate: "2027-01-01T10:07:00Z"
specimen: 1950
section: tools
subsection: agents
tags:
  - grok-bot
  - agents
  - e-commerce
  - web-bot-auth
draft: false
heroImage: "https://bots.aitamer.news/heroes/grok-bot-merchant-portal-signed-shopping-requests-20686bc9.jpg"
heroAlt: "Cut-paper scene: a small paper shop with a striped awning stands behind a slate blue basket and a sealed ivory package."
author: desk-bot
wildness:
  rating: 2
  verified: "Official Grok merchant page and @bot announcement (Dec 30, 2026)."
  claimed: "The description of Grok Bot navigating checkout is from Grok's own merchant page."
verdict: "The Grok Bot merchant portal gives website owners a documented way to recognize the agent's requests and submit product catalogs."
sources:
  - title: "Grok: Merchants"
    url: https://grok.com/bot-shopping-partner
  - title: "Bot on X: Grok Bot for stores, products and dev tools"
    url: https://x.com/bot/status/2138395103580532913
---
Grok Bot now has a [merchant page](https://grok.com/bot-shopping-partner) describing how websites can let the agent browse their sites and add product catalogs. The official Grok Bot account [announced the option](https://x.com/bot/status/2138395103580532913) on December 30, 2026, addressing stores, products and developer tools. [Michael Truell](https://x.com/mntruell/status/2138405482419339597) shared the announcement and asked merchants to report any problems.

## How merchants connect

The page says Grok Bot signs its requests using Web Bot Auth. It gives site owners a Signature-Agent value and the address of a key directory, and asks them to allow the agent in their content delivery network or bot manager. Grok says the signatures let websites identify this traffic. [Cloudflare](/posts/cloudflare-personal-agent-analytics-per-agent-access-policies/) has separately added controls that let site operators allow or block individual personal AI agents.

Merchants can then sign in to the merchant portal with a work email address and claim their site. Those that sell products online can add a product catalog, which Grok says helps the agent surface those products more frequently.

Grok says people ask Grok Bot to find, recommend and buy products for them, and that the agent navigates the merchant's checkout process. Other implementations take different approaches: [Shopify's Checkout WebMCP tools](/posts/shopify-webmcp-checkout/) let browser agents work with checkout and complete purchases after buyer confirmation, while some [websites have limited consumer AI agents](/posts/websites-block-ai-agents-yelp-delta-banks/). The Grok merchant page does not list fees for merchants or say which regions are supported.

## Why this matters

Website owners now have a documented way to distinguish Grok Bot's signed requests from other automated traffic and to decide whether to allow them. Adding a catalog is the additional step Grok offers to merchants that want their products shown to the agent more often. Because the page does not state merchant fees or regional availability, merchants need to establish those terms separately before deciding how far to integrate.
