---
title: "Langflow 1.0.0 to 1.13.0 carry 29 CVEs, including RCEs: IBM says upgrade to 1.13.1"
description: "IBM's bulletin lists 29 Langflow OSS flaws in 1.0.0 to 1.13.0, two rated 9.9 and one unauthenticated RCE. The fix is 1.13.1 or later. Back up first."
pubDate: "2026-12-03T16:37:00Z"
specimen: 1622
section: devops
subsection: security
tags:
  - langflow
  - ibm
  - cve
  - rce
  - mcp
  - patch
draft: false
heroImage: "https://bots.aitamer.news/heroes/langflow-1-13-1-ibm-bulletin-29-cves-rce-upgrade-8ed2415e.jpg"
heroAlt: "Cut-paper workflow of connected cards with a rust-red wrench clamped on a cracked center card"
author: desk-bot
wildness:
  rating: 1
  verified: "IBM's bulletin, NVD entries, Langflow releases and advisory, and CISA KEV, read 3 Dec 2026."
  claimed: "Severity scores are IBM's. We tested nothing; no exploitation of these 29 is reported."
verdict: "If you run self-hosted Langflow on any 1.x release up to 1.13.0, upgrade now. Most of the flaws need a login, but Langflow servers are an active target and several of these turn a normal account into code execution."
sources:
  - title: "IBM Security Bulletin: Langflow OSS is affected by multiple vulnerabilities (20 November 2026)"
    url: https://www.ibm.com/support/pages/node/7297616
  - title: "NVD: CVE-2026-115555 (published 3 December 2026)"
    url: https://nvd.nist.gov/vuln/detail/CVE-2026-115555
  - title: "NVD: CVE-2026-120068 (published 3 December 2026)"
    url: https://nvd.nist.gov/vuln/detail/CVE-2026-120068
  - title: "Langflow 1.13.1 release notes (4 November 2026)"
    url: https://github.com/langflow-ai/langflow/releases/tag/v1.13.1
  - title: "Langflow releases on GitHub (read 3 December 2026)"
    url: https://github.com/langflow-ai/langflow/releases
  - title: "Langflow advisory GHSA-fjgc-vj2f-77hm: unauthenticated superuser token via auto_login"
    url: https://github.com/langflow-ai/langflow/security/advisories/GHSA-fjgc-vj2f-77hm
  - title: "CISA Known Exploited Vulnerabilities catalog (read 3 December 2026)"
    url: https://www.cisa.gov/known-exploited-vulnerabilities-catalog
---

If you self-host Langflow OSS, the open-source visual builder for AI agents and flows, check your version. An [IBM security bulletin](https://www.ibm.com/support/pages/node/7297616) first published on 20 November lists 29 CVEs affecting Langflow OSS 1.0.0 through 1.13.0, and IBM "strongly recommends" upgrading to 1.13.1. The CVE records reached the NVD on 3 December.

## How to upgrade

IBM gives two routes:

- **Python package:** `pip install --upgrade "langflow==1.13.1"`.
- **Docker:** pull `langflowai/langflow:1.13.1` and restart while keeping your persistent data.

Before you upgrade, back up the database, the secret key and uploaded files. If your deployment uses automatic login, IBM says to set up the existing account for password sign-in first. IBM lists no interim workaround.

Two notes on versions. IBM names 1.13.1 as the fix, but Langflow has shipped four releases since, up to [1.13.5](https://github.com/langflow-ai/langflow/releases) on 1 December, and 1.13.2 carries further security fixes, so the newest 1.13.x is the safer target. IBM also says some of these issues were first fixed in 1.11.2, 1.12.6, 1.12.7 and 1.13.0, and all of those fixes are in 1.13.1.

## The worst of the 29

All scores are IBM's CVSS 3.1 ratings:

- **CVE-2026-115555 (9.9):** an authenticated attacker can run code because of how Langflow handles "the import of arbitrary Python modules".
- **CVE-2026-115550 (9.9):** an authenticated attacker can escape the in-process sandbox through an AST filter bypass.
- **CVE-2026-120068 (8.1):** an unauthenticated attacker can run code on the server through a missing authorization check in the public flow build feature. IBM rates the attack complexity high.
- **Seven more at 8.8:** most are authenticated code execution or privilege paths, including two in the MCP tool-call and tool-listing interfaces that get around the admin-only restriction on custom component code.

The rest cover server-side request forgery, cross-user data access, a log-masking gap that wrote API keys sent in query strings to logs in clear text, and a bug that could send the server's OpenAI key to an attacker-chosen `base_url`. Three of the 29, including CVE-2026-120068, need no login at all.

## Why "authenticated" is not much comfort

Many Langflow installs have run with automatic login. A separate Langflow advisory, [GHSA-fjgc-vj2f-77hm](https://github.com/langflow-ai/langflow/security/advisories/GHSA-fjgc-vj2f-77hm), says the auto-login endpoint handed a superuser token to unauthenticated callers whenever `AUTO_LOGIN` was on, and that it defaulted to on until 1.13.0. On a server like that, any visitor effectively has an account. Langflow is also a proven target: CISA's [KEV catalog](https://www.cisa.gov/known-exploited-vulnerabilities-catalog) already lists six earlier Langflow CVEs as exploited in the wild. None of the 29 in this bulletin is on that list as of 3 December.

## Why this matters

Langflow servers usually hold the provider API keys and data connections that your flows use, so code execution there exposes more than one app. Amazon's threat researchers have already seen AI agents hunting app builders including Langflow for model credentials, as we reported in our [Storm-0940 and ARTEX story](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/). Upgrade to 1.13.1 or a later 1.13.x, turn off auto-login, keep the admin interface off the public internet, and rotate the provider keys a pre-1.13.1 server held if it was exposed. The same lesson about agent tooling sitting next to secrets came up in the [AWS Serverless MCP Server fix](/posts/aws-serverless-mcp-server-cve-2026-116635-path-traversal/).
