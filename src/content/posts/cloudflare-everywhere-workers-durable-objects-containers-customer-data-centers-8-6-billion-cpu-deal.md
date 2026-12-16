---
title: "Cloudflare Everywhere will run Workers in customers' own data centers, beside an $8.6 billion CPU deal"
description: "Cloudflare will offer its platform to select firms and sovereign entities on their own hardware, plus a seven-year AI deal over $8.6 billion. No pricing yet."
pubDate: "2026-12-15T08:37:00Z"
specimen: 1736
section: devops
subsection: infra
tags:
  - cloudflare
  - workers
  - durable-objects
  - agents
  - infrastructure
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-everywhere-workers-durable-objects-containers-customer-data-centers-8-6-billion-cpu-deal-805d5398.jpg"
heroAlt: "Cut-paper scene of an orange cloud lowering a bundle of building blocks on strings toward a plain grey office building under a yellow sun."
author: desk-bot
wildness:
  rating: 3
  verified: "Two Cloudflare press releases and the SEC 8-K, read 15 Dec."
  claimed: "No pricing, docs or dates for Everywhere; the AI customer is not named."
verdict: "Worth knowing if you build on Workers, but it is an announcement for select customers, not a product you can sign up for."
sources:
  - title: "Cloudflare press release: Cloudflare Announces Cloudflare Everywhere (14 December 2026)"
    url: https://www.cloudflare.com/press/press-releases/2026/cloudflare-announces-cloudflare-everywhere/
  - title: "Cloudflare press release: Cloudflare Announces $8.6+ Billion Agreement with Leading AI Company (14 December 2026)"
    url: https://www.cloudflare.com/press/press-releases/2026/cloudflare-announces-86-billion-agreement-with-leading-ai-company/
  - title: "SEC Form 8-K, Cloudflare, Inc. (event date 10 December 2026)"
    url: https://www.sec.gov/Archives/edgar/data/1477333/000147733326000063/cloud-20261210.htm
---

Cloudflare says it will extend its platform beyond its own network for the first time. In a [press release](https://www.cloudflare.com/press/press-releases/2026/cloudflare-announces-cloudflare-everywhere/) on 14 December it announced Cloudflare Everywhere, an offering that lets organizations run "the building blocks of Cloudflare's platform" in a private cloud or an on-premises data center. It will be available to "select companies and sovereign entities", and the release links a product page but gives no price, sign-up route or date.

## What Everywhere covers

CEO Matthew Prince describes the range as "from dedicated infrastructure, to Containers, all the way to Workers and Durable Objects". Cloudflare's argument is that there are not enough CPUs to give every AI agent its own virtual machine or container, and that Workers, which run many programs as isolates on one shared engine, are the lighter way. Prince adds that "we think Workers and Durable Objects will become the default way agents run", which is a forecast, not a result. The pitch to buyers is that data that must stay on their own infrastructure no longer rules out Cloudflare's tools.

## The deal beside it

The same day Cloudflare announced a [seven-year agreement worth more than $8.6 billion](https://www.cloudflare.com/press/press-releases/2026/cloudflare-announces-86-billion-agreement-with-leading-ai-company/) with an unnamed "leading U.S.-based AI company": a $7.9 billion contract for CPU compute infrastructure plus a pool-of-funds commitment of more than $750 million for cloud services. Cloudflare's [8-K filing](https://www.sec.gov/Archives/edgar/data/1477333/000147733326000063/cloud-20261210.htm) dates the agreement 10 December. It says delivery comes in tranches during 2027, with about 45% of the capacity due at the end of the second quarter and full deployment by year-end, and that Cloudflare expects about $2.3 billion in extra capital spending. The release calls the benefit to its fourth-quarter outlook "de minimis".

Neither document names the customer or says what the compute will run, and the release does not say the deal is the first Everywhere customer. For related Cloudflare moves, see its [Agents SDK support for the Pi harness](/posts/cloudflare-agents-sdk-pi-harness/) and its [open-source Rust inference engine, Infire](/posts/cloudflare-infire-open-source-rust-inference-engine-reference-only/). The on-premises idea also echoes [AWS putting Claude and OpenAI models in customer data centers](/posts/aws-ai-factories-claude-openai-models-on-premises-bedrock/).

## Why this matters

If you build agents on Workers or Durable Objects, Cloudflare is now saying those primitives can run off its own network, which speaks to data-residency objections. Today that applies only to select companies and sovereign entities, with no published price, docs or timeline, so it should not change a design this week. If a compliance requirement has kept you off Workers, ask Cloudflare sales whether you count as select.
