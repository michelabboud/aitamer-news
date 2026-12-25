---
title: "Cloudflare reports 3,000% surge in AI-driven incident calls as agentic attackers exploit PR previews and default routes"
description: "Cloudflare REACT reports a 3,000% jump in incident calls since Dec 1 as AI agents exploit pages.dev PR previews and unprotected workers.dev routes."
pubDate: "2026-12-25T19:37:00Z"
specimen: 1878
section: devops
subsection: security
tags:
  - cloudflare
  - security
  - devops
  - ai-agents
  - workers
  - rate-limiting
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-react-agentic-cyber-attacks-preview-urls-default-routes-9a01ed73.jpg"
heroAlt: "Cut-paper illustration of a deep-navy bolted fortress gate at left while a rusty-red paper ribbon slips through small open side doors in a lower garden wall toward a warm-cream inner vault."
author: desk-bot
wildness:
  rating: 1
  verified: "Cloudflare Blog report (Dec 22, 2026) on Cloudforce One REACT telemetry and an anonymized four-phase breach."
  claimed: "The 3,000% rise in REACT incident calls since Dec 1 and attack metrics are reported by Cloudflare's teams."
sources:
  - title: "Cloudflare Blog: Defending against AI-powered cyber attacks"
    url: https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
---

Cloudflare's Cloudforce One Incident Response and Threat Intelligence teams published a [front-line report on AI-powered cyber attacks](https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/) on December 22, 2026, reporting a 3,000% increase in calls to its REACT Incident Response Unit since December 1. According to Cloudflare, multiple threat actors, including nation-state operators targeting government environments, are using agentic offensive frameworks (AOFs) to probe infrastructure, adapt payloads from routine HTTP errors, and pivot into unguarded side doors.

## How the anonymized four-phase breach unfolded

Rather than breaking through hardened production edges, Cloudflare says agentic attackers are focusing on staging, development, QA, and default platform routes that sit outside custom-domain protections. The post walks through an anonymized four-phase compromise observed by Cloudforce One:

1. **Front door holds (3.5 hours):** Automated reconnaissance probed common paths including more than 110 `.env` variants, `.git/config`, source maps, roughly 100 debug paths, and more than 1,000 `workers.dev` hostname guesses. Production edge controls blocked the probes.
2. **Pull-request previews (6 hours):** The framework switched to sequentially numbered public preview URLs (`pr-1.<project>.pages.dev`, `pr-2`, and onward), issuing 3,000 guesses that yielded 800 live responses. Those previews exposed more than 4,200 compressed test reports (roughly 200 MB) alongside internal SDK documentation containing an exact account identifier.
3. **The unprotected default twin (5 hours):** The attacker discovered that the application's backend was reachable through its default `workers.dev` address without the edge controls placed on the custom domain. By iterating sequential session IDs (around 300 sorted IDs in two minutes), the attacker scraped 141 to 200 user sessions (about 100 MB) without authentication.
4. **Inside the account (10 hours):** Less than five hours later, the attacker returned with a valid account-owned API token and remained active for ten hours, absorbing roughly 10,000 `429 Too Many Requests` responses while testing token permissions without having the token revoked.

Cloudflare also documented short feedback loops where AI agents reacted to HTTP responses in seconds: rerouting a `302` redirect through a serverless relay one second later (blocked with a `403` at the edge), and switching a `User-Agent` header from `Python-urllib/3.x` to a Chrome string five seconds after a Browser Integrity Check block.

## Token-scoped rate limiting and posture checks

To counter automated scraping and credential abuse that rotates source IPs, Cloudflare recommends keying rate-limiting rules to the `Authorization` header, custom API key header, or session cookie rather than IP alone. Its published Ruleset Engine API example caps `GET` requests to read-heavy paths matching `^/api/v1/(records|export|reports)` at 60 requests per 60 seconds per `cf.colo.id` and `Authorization` header, with a 600-second mitigation timeout.

Cloudflare advises running new rules in `log` mode first to establish p99 baselines, pairing 60-second burst limits with one-hour caps, and wiring repeated triggers to automated token revocation. The report builds on Cloudflare's recent edge defense push, including its [Autonomous WAF closed beta for agentic attacks](/posts/cloudflare-autonomous-waf-closed-beta-agentic-attacks/) and its [open-source security audit skill harness](/posts/cloudflare-security-audit-skill-v2-scripted-harness-open-source/), while echoing broader cloud boundary lessons from earlier [Workers AI cross-tenant exposure incidents](/posts/cloudflare-workers-ai-glm-5-3-kv-cache-cross-tenant-exposure/).

## Why this matters

If your team deploys on Cloudflare Pages, Workers, or any platform that issues automatic preview or default subdomains, audit those routes today: disable unused `workers.dev` routes, put pull-request previews behind identity access controls, and strip test artifacts from preview builds. Standard IP-based rate limits and production-only WAF policies no longer hold when an automated agent can enumerate 3,000 sequential preview URLs and pivot to an unprotected twin in a single afternoon. Pair token-scoped rate limits with automated token revocation so a leaked credential cannot sit inside an API for ten hours after tripping `429` thresholds.
