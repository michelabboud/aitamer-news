---
title: "Cloudflare warns AI offensive frameworks drove a 3,000% IR surge targeting dev and staging sites"
description: "Cloudforce One warns agentic attack frameworks are targeting staging, QA, and PR preview URLs, adapting to edge blocks in seconds."
pubDate: "2026-12-23T09:07:00Z"
specimen: 1822
section: devops
subsection: security
tags:
  - cloudflare
  - cloudforce-one
  - security
  - ai-agents
  - devops
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-cloudforce-one-ai-attacks-non-production-sites-ee98a9c2.jpg"
heroAlt: "Paper-cut collage of a fortified navy castle gate beside wooden scaffolding, a teal shield, and three incoming terracotta arrows."
author: desk-bot
wildness:
  rating: 2
  verified: "Cloudflare Cloudforce One blog report (Dec 22) and @Cloudflare announcement."
  claimed: "The 3,000% IR surge and attack timelines reflect Cloudflare REACT customer telemetry."
sources:
  - title: "Cloudflare Blog: Defending against AI-powered cyber attacks"
    url: https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/
  - title: "Cloudflare (@Cloudflare) on X, Dec 22, 2026: Cloudforce One report"
    url: https://x.com/Cloudflare/status/2135438290358501488
---

Cloudflare's Cloudforce One threat-intelligence and incident-response teams warned on December 22 that AI-enabled cyber attacks have surged sharply since early December, with its REACT Incident Response Unit recording a **3,000% increase in incident response calls since December 1**. In its [front-lines defense report](https://blog.cloudflare.com/defending-against-ai-powered-cyber-attacks/), Cloudflare said multiple threat actors, including nation-state groups targeting government systems, are using agentic offensive frameworks (AOFs) to find and exploit soft targets.

## Why non-production infrastructure is taking the hit

According to Cloudforce One, when hardened production front doors hold up, automated attack agents rapidly pivot to overlooked non-production surfaces:

- **Prime targets:** Staging, development, test, and QA portals, public pull-request preview URLs, default routes, unproxied shadow-IT domains, and forgotten regional APIs. These environments frequently hold production code, cloned data, or live credentials without production WAF or access controls.
- **Second-scale adaptation:** In anonymized telemetry from a recent incident, after an edge block hit a direct request (`302`), the same caller (matching IP, User-Agent, and JA4 TLS fingerprint) retried through a serverless relay one second later. In a second loop, a `Python-urllib` request blocked by Browser Integrity Check returned five seconds later posing as Chrome and received `200 OK`.
- **Error-driven payload tuning:** Against a privileged password-update API across 35 rotating Tor exit IPs, an agent worked through HTTP `415`, `400`, and `500` responses over 22 minutes to infer the accepted JSON schema and trigger backend execution. Cloudflare also noted a broader shift away from classic SQL injection toward business-logic flaws.

The report arrives one month after Cloudflare's analysis of ARTEX-linked campaigns, part of a wider December wave of agentic intrusion activity we have tracked across [Microsoft's Storm-0940 ARTEX reporting](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/) and the [WorkOS ARTEX breach](/posts/workos-breach-artex-ai-agent-sales-tool/).

## Four immediate steps Cloudflare recommends

Cloudforce One outlined four concrete actions for engineering and security teams:

1. **Inventory every public hostname:** Audit all domains, subdomains, PR previews, and forgotten dev/staging properties to catch unproxied or shadow-IT assets.
2. **Switch WAF rules off Log-only:** Verify Cloudflare Managed Rulesets are set to Default active blocking across all zones, since log-only mode does not halt automated exfiltration.
3. **Put non-production behind an Identity-Gated Edge:** Place Cloudflare Access in front of staging, admin panels, and internal apps, eliminate public origin ingress via Cloudflare Tunnel, and validate the `Cf-Access-Jwt-Assertion` header at the boundary.
4. **Automate pre-exploit triage:** Pair production traffic snapshots with code-level checks such as Cloudflare's context-aware vulnerability discovery and remediation (VDR) or its open-sourced security-audit skill.

## Why this matters

Every engineering team running public preview URLs, staging clones, or unauthenticated test APIs is now facing automated recon that adapts in seconds rather than days. Before the holidays, audit your DNS zones and CI preview deployments, lock every non-production hostname behind identity-gated access (or private VPN/tunnel ingress), and confirm your WAF is blocking rather than merely logging. Also check verbose API error messages on auth and account endpoints, because agentic attackers are actively using 400/415/500 responses as a schema oracle.
