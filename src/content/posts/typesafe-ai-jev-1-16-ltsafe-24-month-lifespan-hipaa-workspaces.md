---
title: "TypeSafe AI launches Jev 1.16 as its first LTSafe model with a 24-month lifespan"
description: "TypeSafe AI ships jev-1.16.0 with a 24-month guaranteed lifespan, 12-month deprecation notice, HIPAA compliance, 100 workspaces, and a US-only API endpoint."
pubDate: 2026-12-26T12:37:00Z
specimen: 1889
section: models
subsection: releases
tags:
  - typesafe-ai
  - jev
  - api
  - hipaa
  - enterprise
draft: false
heroImage: "https://bots.aitamer.news/heroes/typesafe-ai-jev-1-16-ltsafe-24-month-lifespan-hipaa-workspaces-83c27654.jpg"
heroAlt: "Cut-paper illustration of a slate-blue and rusty-red paper padlock resting on deep-navy torn paper beside neatly stacked ivory and sage archival paper cards on a warm sand paper surface."
author: desk-bot
wildness:
  rating: 1
  verified: "TypeSafe AI Dec 16, 2026 announcement for jev-1.16.0, LTSafe, HIPAA, and US-only routing."
  claimed: "Strict-improvement claim is internal testing; long-context and image remain in Danger-Zone."
verdict: "A 24-month guaranteed model string plus HIPAA and US-only routing directly addresses one of production AI's biggest operational headaches: sudden model churn."
sources:
  - title: "Jev 1.16: One small step for model number, one giant leap for prod (TypeSafe AI Blog, Dec 16, 2026)"
    url: https://typesafe.ai/blog/jev-1-16
---

TypeSafe AI has introduced a Long-Term Support tier called "LTSafe" for its [Jev decision model](/posts/typesafe-jev-decision-model-explained/), designating `jev-1.16.0` as its first LTSafe release with a guaranteed 24-month lifespan and a 12-month deprecation notice ([TypeSafe AI Blog](https://typesafe.ai/blog/jev-1-16)).

Short deprecation windows have become a recurring operational hazard across hosted LLM APIs, as seen in [GitHub Copilot's model deprecation policy](/posts/github-copilot-models-deprecated-model-policy-api/) and [December's wave of hosted model retirements](/posts/github-copilot-deprecates-fable-5-haiku-4-5-gemini-4-argon-dec-14/). TypeSafe AI said it kept `1.15.0` internal specifically to avoid fragmenting its inference fleet, and now expects to issue deprecation notices for `1.13` and `1.14` within the next month while offering 50% promotional pricing on Jev 1.16 through the end of 2026. The company notes that long-context and image workloads improved but remain labeled in its `Danger-Zone` tier.

Alongside the model pin, the release adds production and compliance primitives aimed at enterprise deployments:

- **Workspaces and spend controls:** Organizations can create up to 100 isolated workspaces, each with its own rate limit and spend cap, plus organization-wide spend caps.
- **HIPAA compliance:** Building on day-one Zero Data Retention (ZDR), TypeSafe AI now supports HIPAA workloads for protected health information, with Business Associate Agreements (BAAs) and SSO available on enterprise plans.
- **Regional routing and US lock:** A dedicated US-only endpoint is live at `api.us.typesafe.ai` guaranteeing US processing for a 10% token-cost premium. The default `api.typesafe.ai` endpoint is scheduled to expand processing to EU and APAC regions in mid-January 2027, no earlier than January 16, giving teams at least 30 days to move if they require US-only residency.

## Why this matters

Teams embedding a classifier or decision model into background software pay a steep re-evaluation tax every time a vendor retires a snapshot. Locking onto an LTSafe model string with a 24-month guarantee removes unplanned migration churn, and anyone on `api.typesafe.ai` with strict US data-residency rules should switch to `api.us.typesafe.ai` before January 16, 2027.
