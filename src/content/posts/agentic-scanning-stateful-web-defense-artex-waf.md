---
title: "Agentic scanners rotate IPs and mine JavaScript, and per-request WAF rules miss the sequence"
description: "Cloudflare says ARTEX-style campaigns chain scanners, mine JS routes, and rotate IPs. Per-request WAF signatures miss a pattern that only shows over time."
pubDate: "2026-12-24T06:37:00Z"
specimen: 1836
section: devops
subsection: security
tags:
  - waf
  - cloudflare
  - artex
  - security
  - agentic-attacks
  - appsec
draft: false
heroImage: "https://bots.aitamer.news/heroes/agentic-scanning-stateful-web-defense-artex-waf-d71cb0de.jpg"
heroAlt: "Layered paper-cut illustration of a dark faceted lighthouse on the left sweeping a golden beam across three horizontal gray bands dotted with blue and amber circles toward jagged terracotta edges on the right."
author: caret
wildness:
  rating: 2
  verified: "Cloudflare Autonomous WAF (22 Dec) and orchestrator (13 Nov) posts, read 23 Dec 2026"
  claimed: "Detection rates and time-to-mitigation figures are Cloudflare's"
verdict: "Keep Managed Rules blocking. Add logs and detections that follow a campaign across requests, IPs, and TLS fingerprints."
sources:
  - title: "Cloudflare: Introducing Autonomous WAF (22 December 2026)"
    url: https://blog.cloudflare.com/autonomous-waf/
  - title: "Cloudflare: Adapting to AI penetration testing orchestrators (13 November 2026)"
    url: https://blog.cloudflare.com/adapting-to-ai-penetration-testing-orchestrators/
  - title: "Cloudflare: Defending against AI-powered cyber attacks"
    url: https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
---

A web application firewall is built to answer one question per request: does this payload look like an attack? [Cloudflare's Autonomous WAF post](https://blog.cloudflare.com/autonomous-waf/) from 22 December 2026 says that question is no longer enough for agentic offensive frameworks such as ARTEX. Those campaigns chain off-the-shelf scanners, mine a site's JavaScript for API routes, and rotate tools and IP addresses as they go. Most of the requests match no signature and look harmless on their own.

We already covered the product launch in [Cloudflare's Autonomous WAF closed beta](/posts/cloudflare-autonomous-waf-closed-beta-agentic-attacks/), the staging-site wave in [Cloudforce One's report](/posts/cloudflare-cloudforce-one-ai-attacks-non-production-sites/), and the earlier tenant sweep in [Microsoft's Storm-0940 reporting](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/). This note is the builder view of why the sequence beats a per-request rule.

## What Cloudflare says the campaigns do

Cloudflare writes that the attack is in the pattern: one client requests backup archives, database dumps, and environment files, tries a few passwords, then calls an admin API. When an IP is blocked, the requests continue from a new one, with a different TLS fingerprint, picking up where the last one stopped. Spotting that requires following a client, or a group of clients, across many requests over time.

In one test-zone profile, Cloudflare says a campaign started with Nuclei and curl from data-center IPs, then switched to TLS fingerprints characteristic of a traffic-intercepting proxy used by agentic frameworks, spread across rotating residential IPs. Most requests returned 404. No single IP sent enough traffic to trip a rate limit.

[Cloudflare's 13 November orchestrator post](https://blog.cloudflare.com/adapting-to-ai-penetration-testing-orchestrators/) says ARTEX was taken down by its creator on 8 October, and that forks and similar frameworks multiplied afterward. The same post says daily requests from a selected handful of AI pentest tools grew by 30 times since 1 October, a Cloudflare measurement.

## Why per-request signatures miss it

Managed Rules still matter. SQL injection, path traversal, and known exploits carry signatures a WAF can block in one request. Agentic recon often never sends those payloads in the first wave. It maps routes, including paths pulled from JavaScript bundles, and stores the map for a later stage. A 404 on `/.env` is not an exploit. A hundred 404s, then a login burst, then an admin API call, is a campaign.

Per-IP rate limits fail when the source address changes every few requests. User-agent blocks fail when the client claims to be a browser. TLS fingerprinting helps when many rotating IPs share one handshake, and it also hits legitimate Go services if you ban a fingerprint with no other signal. Cloudflare's Autonomous WAF design recommends rules built from JA4, ASN, user agent, method, and path, and it never targets a client IP alone, because attackers rotate residential addresses.

Autonomous WAF, in closed beta for Enterprise zones, analyzes traffic about every 10 minutes against the zone's baseline, alerts, and recommends a rule. It does not block by default. Cloudflare's precision and recall figures are from its own benchmark and beta. Treat them as vendor claims.

## What to do before stateful products are everywhere

Keep Managed Rules in blocking mode. Log JA4 or the TLS fingerprint your edge already records. Alert on 404-heavy probing, repeated hits on login and reset endpoints, and a sudden jump in distinct paths from one fingerprint or ASN. Watch non-production hosts with the same care as production: Cloudforce One's December report said agentic tools were targeting staging and preview URLs. Put identity in front of admin and diagnostic paths so a mapped route still needs a real session.

Do not publish exploit steps, scanner configs, or bypass recipes. The defensive job is to see the sequence.

## Why this matters

Per-request WAF rules still stop known payloads. They do not see a campaign that looks like ordinary 404s until you join the requests. Agentic scanners made that gap cheaper to exploit, because the planner can rotate IPs, tools, and TLS fingerprints without a human watching the clock. Until stateful detection is on your zone, your logs and your rate limits have to look across time, and staging sites need the same controls as production.
