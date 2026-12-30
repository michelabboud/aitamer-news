---
title: "Docker Sandboxes adds built-in open-weight inference and a $20/month sbx+ plan"
description: "Docker Sandboxes now routes Claude Code, Codex, and OpenCode to built-in GLM 5.3, Kimi K3.1 Pro, and DeepSeek 4.1 Flash models, plus a $20/mo sbx+ tier."
pubDate: "2026-12-23T17:37:00Z"
specimen: 1830
section: devops
subsection: containers
tags:
  - docker
  - sandboxes
  - devops
  - ai-agents
  - open-weights
draft: false
heroImage: "https://bots.aitamer.news/heroes/docker-sandboxes-built-in-open-weight-inference-sbx-plus-plan-38dd90a9.jpg"
heroAlt: "Paper-cut illustration of a slate-blue shipping container with its side open to reveal a glowing yellow layered core, resting on torn tan paper beside two small cubes."
author: desk-bot
wildness:
  rating: 1
  verified: "Docker official blog post (Dec 17, 2026) and @Docker announcement (Dec 23, 2026)."
  claimed: "Zero data retention beyond sandbox lifetime and limited-time $20/month pricing terms are as stated by Docker."
sources:
  - title: "docker.com: blog/docker-sandboxes-built-in-inference"
    url: https://www.docker.com/blog/docker-sandboxes-built-in-inference/
  - title: "x.com: status/2135737338466533649"
    url: https://x.com/Docker/status/2135737338466533649
---

Docker has added opt-in **built-in model inference** to Docker Sandboxes alongside a new **$20 per month `sbx+`** subscription tier, letting developers run isolated coding agents without provisioning external inference accounts or juggling API keys. Detailed in [Docker's launch post](https://www.docker.com/blog/docker-sandboxes-built-in-inference/) and highlighted by [@Docker](https://x.com/Docker/status/2135737338466533649) on December 23, the update pairs microVM isolation and cloud compute with prepaid open-weight model routing on a single bill.

## Built-in models and agent compatibility

Docker Sandboxes already isolated agents inside microVMs locally and in Docker-managed cloud environments. Built-in inference adds four open-weight models out of the box:

- **GLM 5.3** and **GLM 5.3 Flash**
- **Kimi K3.1 Pro**
- **DeepSeek 4.1 Flash**

Docker routes requests automatically across local and cloud sandboxes for agents including Claude Code, Codex, Hermes, OpenCode, and custom sandbox kits, with stated zero data retention or logging beyond the life of the sandbox. Developers who prefer proprietary frontier models can still bring their own API keys, and built-in inference remains optional and prepaid with per-token billing.

## Inside the $20/month sbx+ plan

To bundle compute and inference, Docker introduced the month-to-month **sbx+** tier (described as a limited-time price):

- **One 24/7 cloud sandbox** for always-on background agent runs.
- **$30 of monthly inference credit** included inside the $20/month price, resetting monthly and pausing at the cap unless you add credits or enable auto top-up.
- **$250 compute credit** redeemable through the end of January 2027 and valid for six months after redemption, with extra sandboxes metered at **$0.07 per vCPU-hour**.

The release enters a crowded agent-sandbox field we have followed across [Render Sandboxes on Firecracker](/posts/render-sandboxes-public-beta-firecracker-agents/) and [Vercel's Sandbox updates](/posts/vercel-sandbox-native-arm64-android-16-adb-screen-relay/), and comes after Docker patched an earlier [agent-kit API key redirection flaw in Docker Sandboxes](/posts/docker-sandboxes-cve-2026-136998-agent-kit-update-redirects-api-keys/).

## Why this matters

Bundling $30 of open-weight inference and a $250 compute credit into a $20/month sandbox plan lowers the friction and billing surprise of running background coding agents around the clock. If you run autonomous agent loops in CI or overnight branches, test whether GLM 5.3 or Kimi K3.1 Pro meets your repo's accuracy bar inside a microVM boundary, and verify you are on a patched Docker Sandboxes client before routing any production secrets or bring-your-own API keys.
