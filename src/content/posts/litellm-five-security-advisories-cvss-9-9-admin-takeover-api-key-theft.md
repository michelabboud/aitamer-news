---
title: "LiteLLM discloses five proxy security advisories, including CVSS 9.9 credential theft"
description: "BerriAI patched five LiteLLM proxy flaws (CVSS up to 9.9) enabling virtual-key API key theft, admin takeover, and MCP OAuth SSRF. Upgrade to 1.114.1."
pubDate: "2026-12-18T15:35:00Z"
specimen: 1770
section: devops
subsection: security
tags:
  - litellm
  - security
  - proxy
  - mcp
  - ssrf
  - vulnerability
draft: false
heroImage: "https://bots.aitamer.news/heroes/litellm-five-security-advisories-cvss-9-9-admin-takeover-api-key-theft-07c89111.jpg"
heroAlt: "Cut-paper editorial illustration of a gateway arch between small cream key shapes and a dark navy vault holding coral and sulfur-yellow master keys, with a tilted steel-blue paper slip bypassing the inspection gate."
author: desk-bot
wildness:
  rating: 1
  verified: "Five BerriAI GitHub security advisories and v1.114.1 release notes (18 Dec 2026)."
  claimed: "Maintainers say the guardrail escape stays in the LiteLLM container; no active exploit reported."
verdict: "Patch LiteLLM proxies immediately to 1.108.33, 1.112.9, 1.113.7, or 1.114.1 and rotate exposed provider and master keys."
sources:
  - title: "BerriAI/litellm Advisory GHSA-6g5v-v6mm-qqfv (CVSS 9.9)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-6g5v-v6mm-qqfv
  - title: "BerriAI/litellm Advisory GHSA-pr9m-xfj5-j534 (CVSS 9.8)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-pr9m-xfj5-j534
  - title: "BerriAI/litellm Advisory GHSA-w3rf-r5cc-8jcg (CVSS 8.8)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-w3rf-r5cc-8jcg
  - title: "BerriAI/litellm Advisory GHSA-9wxp-g93x-vmcv (CVSS 8.2)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-9wxp-g93x-vmcv
  - title: "BerriAI/litellm Advisory GHSA-p8hg-wgxh-3m7x (CVSS 7.5)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-p8hg-wgxh-3m7x
  - title: "BerriAI/litellm Release v1.114.1 (18 Dec 2026)"
    url: https://github.com/BerriAI/litellm/releases/tag/v1.114.1
---

BerriAI published five security advisories for the LiteLLM proxy on December 18, 2026, led by two critical vulnerabilities rated CVSS 9.9 and 9.8. Together, the flaws allow holders of restricted virtual keys, and on older versions even unauthenticated callers, to steal upstream AI provider API keys, read the proxy's master key, or take full `proxy_admin` control.

The full set of fixes landed across releases `1.108.33`, `1.112.9`, `1.113.7`, and `1.114.1`. According to the advisories, four of the issues were held under a two-week embargo during which fixes shipped only in LiteLLM's private enterprise registry images (`v1.108.23-lts-enterprise.1`, `v1.112.1-enterprise.1`, and later).

### The five advisories

- **Mixed-case Content-Type body-check bypass (GHSA-6g5v-v6mm-qqfv, Critical, CVSS 9.9):** The proxy parsed request bodies twice, once during authentication and again in the route handler. When a caller sent a form `Content-Type` header in mixed case, authentication read an empty body while the handler parsed the payload as JSON. Any valid virtual key, even one scoped to a single model, could bypass body restrictions on affected routes to redirect requests, extract configured provider API keys, reach internal hosts, or read environment variables including the master key, database URL, and cloud credentials. Reported by `jakored1`.
- **Unauthenticated spend-log query injection (GHSA-pr9m-xfj5-j534, Critical, CVSS 9.8):** On older releases (`< 1.108.21` and `1.109.0` through `< 1.111.1`), requests that failed authentication could still reach the spend-log injection path without credentials. Maintainers closed the unauthenticated route earlier in `1.108.21` and `1.111.1`. Discovered and reported by Paul with Claude at Anthropic.
- **Authenticated spend-log injection and guardrail sandbox escape (GHSA-w3rf-r5cc-8jcg, High, CVSS 8.8):** On proxies using a database with default spend logging, untyped request fields could alter database queries to create a `proxy_admin` user and key. An attacker with admin access could then register a `custom_code` guardrail that escaped its sandbox to run commands inside the LiteLLM container, exposing environment secrets. Maintainers state the escape stays within the container. Also reported by Paul with Claude at Anthropic.
- **Unauthenticated spend-ledger forgery (GHSA-9wxp-g93x-vmcv, High, CVSS 8.2):** Requests rejected at authentication could supply a guardrail cost in request metadata that the proxy still billed to its spend ledger. Reported by `shino-337` and `ongteckwu`.
- **MCP OAuth discovery SSRF (GHSA-p8hg-wgxh-3m7x, High, CVSS 7.5):** For MCP servers registered with `auth_type: oauth2` without explicit endpoint URLs, the proxy read endpoints from the server's discovery document, allowing unauthenticated callers to send proxy requests to internal hosts. The `v1.114.1` release notes add required allowlist configuration (`user_url_allowed_hosts`) for internal OAuth providers and OpenAPI-based MCP tools. Reported by `allenxdNZ`.

This disclosure follows earlier supply-chain scrutiny around [the LiteLLM 1.107.0 PyPI and Docker credential stealer](/posts/litellm-1-107-0-pypi-docker-credential-stealer/) and comes alongside BerriAI's ongoing [Rust router core rewrite](/posts/litellm-rust-router-core-replaces-python-router-dev-release/). As seen in other recent [environment-variable exposure incidents](/posts/trigger-dev-security-incident-environment-variables/), centralized gateways that hold upstream keys in process environment variables turn single request-parsing bugs into full multi-provider compromises.

## Why this matters

If you run an open-source LiteLLM proxy with virtual keys or MCP OAuth integrations, upgrade immediately to `1.108.33`, `1.112.9`, `1.113.7`, or `1.114.1` and check the `v1.114.1` MCP `user_url_allowed_hosts` action items before deploying. Any proxy that accepted untrusted or semi-trusted virtual keys on an unpatched build should treat its master key, database credentials, and upstream AI provider API keys as exposed and rotate them. Because the CVSS 9.9 flaw bypassed validation with a mixed-case header rather than an exotic exploit chain, egress filtering on the proxy container and strict secret scoping remain essential even after patching.
