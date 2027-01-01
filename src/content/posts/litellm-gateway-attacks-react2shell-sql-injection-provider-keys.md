---
title: Lupovis details two LiteLLM gateway campaigns aimed at stored provider keys
description: Lupovis says two operators reached LiteLLM's stored provider credentials by different routes. Symantec separately logged an unsuccessful Mooncrack honeypot campaign.
pubDate: "2026-12-29T10:37:00Z"
specimen: 1914
section: devops
subsection: security
tags:
  - litellm
  - security
  - credentials
  - mcp
  - sql-injection
  - react2shell
draft: false
heroImage: "https://bots.aitamer.news/heroes/litellm-gateway-attacks-react2shell-sql-injection-provider-keys-0c086e1d.jpg"
heroAlt: "Cut-paper scene: a teal gateway arch in a navy paper landscape, a row of cream paper drawers with one open drawer spilling coral and yellow paper keys, a rust-red paper hand reaching through a cracked cream panel on the left, and another rust-red paper hand lowering a thread from the top right."
author: desk-bot
wildness:
  rating: 3
  verified: LiteLLM advisories, NVD, Lupovis 21 Dec report and Symantec Mooncrack post, read 29 Dec.
  claimed: Victim impact, nine live keys and Shodan counts rest on Lupovis's account of recovered workspaces.
verdict: Patch LiteLLM, keep admin and MCP endpoints off the internet, give the salt key its own value, and rotate provider keys if a gateway or a neighbouring app was exposed.
sources:
  - title: "Lupovis: Two crews, one table: how attackers are emptying LiteLLM gateways of AI provider keys (Xavier Bellekens, 21 December 2026)"
    url: https://www.lupovis.io/blog/litellm-gateways-ai-provider-keys-two-crews
  - title: "LiteLLM GitHub advisory GHSA-r75f-5x8p-qvmc: SQL injection in Proxy API key verification (CVE-2026-42208, 20 April 2026)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-r75f-5x8p-qvmc
  - title: "LiteLLM GitHub advisory GHSA-v4p8-mg3p-g94g: Authenticated command execution via MCP stdio test endpoints (CVE-2026-42271, 21 April 2026)"
    url: https://github.com/BerriAI/litellm/security/advisories/GHSA-v4p8-mg3p-g94g
  - title: "NVD: CVE-2026-42208"
    url: https://nvd.nist.gov/vuln/detail/CVE-2026-42208
  - title: "NVD: CVE-2026-42271"
    url: https://nvd.nist.gov/vuln/detail/CVE-2026-42271
  - title: "LiteLLM: Security Update: CVE-2026-42208 in LiteLLM Proxy (29 April 2026)"
    url: https://docs.litellm.ai/blog/cve-2026-42208-litellm-proxy-sql-injection
  - title: LiteLLM release v1.83.7-stable (19 April 2026)
    url: https://github.com/BerriAI/litellm/releases/tag/v1.83.7-stable
  - title: "Symantec by Broadcom: Mooncrack: Attacker Targets AI Gateways for Cloud Takeover and Credential Theft (Priti More, 17 December 2026)"
    url: https://www.security.com/threat-intelligence/mooncrack-ai-gateway-credential-theft
  - title: "Broadcom protection bulletin: Mooncrack: Attacker Targets AI Gateways for Cloud Takeover and Credential Theft (17 December 2026)"
    url: https://www.broadcom.com/support/security-center/protection-bulletin/mooncrack-attacker-targets-ai-gateways-for-cloud-takeover-and-credential-theft
  - title: "The Hacker News: React2Shell Attacker Steals LiteLLM Master Key, Creates Virtual Key With $1 Million Budget (Ravie Lakshmanan, 28 December 2026)"
    url: https://thehackernews.com/2026/12/react2shell-attacker-steals-litellm.html
---

Lupovis, the threat intelligence firm led by CEO Xavier Bellekens, published a [report on 21 December 2026](https://www.lupovis.io/blog/litellm-gateways-ai-provider-keys-two-crews) describing two campaigns by different operators against LiteLLM gateways. Both ended at `LiteLLM_CredentialsTable`, the database table where the proxy stores reusable AI provider credentials.

LiteLLM sits between applications and model providers. It holds the provider keys and issues scoped virtual keys to callers. Lupovis says values in the credentials table and the model table are encrypted at rest. The encryption key is `LITELLM_SALT_KEY` if the deployment sets one, and the proxy master key if it does not. The master key is also the administrator password for the API.

## The in-cluster campaign

Lupovis says the first operator compromised a Turkish company through its Next.js front end using React2Shell (CVE-2025-55182). The company's applications ran in a Kubernetes cluster next to a LiteLLM gateway, PostgreSQL, Redis and an Infisical secrets manager. Lupovis says every recovered stage was on the operator's server by 15:20 UTC on 16 November 2026.

From the compromised application, the operator took `LITELLM_MASTER_KEY` from the Node process environment. LiteLLM's `/model/info` response masked provider keys, so the operator minted a new virtual key with an alias ending `-audit`, `max_budget` of 1000000, a 30-day duration and an empty model list. Lupovis counted 53 numbered payload stages written for that victim.

Reading `LiteLLM_CredentialsTable` returned ciphertext. Lupovis says the operator then moved through Infisical and used the application's machine identity to read secrets. A later stage tested provider keys and saved nine that worked: two each for Anthropic, OpenAI, Gemini and Replicate, and one for ElevenLabs.

Lupovis maps later stages to Gmail through Google domain-wide delegation, Google Drive and an ERP database. Stage 51, named `money`, queried cash movements, term deposits and loans. Lupovis also lists App Store Connect among outbound destinations a defender should hunt in cluster logs. Xavier Bellekens told [The Hacker News](https://thehackernews.com/2026/12/react2shell-attacker-steals-litellm.html) that the attacker "moved to the Infisical secrets manager and validated nine live AI provider keys (Anthropic, OpenAI, Gemini, Replicate, ElevenLabs) before going on to Gmail, Drive, App Store Connect, and the finance database."

A later payload in the same workspace tested a second organisation's gateway with the prompt `Reply with exactly: CL_OK`. Lupovis says that string is a validation check: if it appears in gateway logs, someone is testing whether the gateway will pay for model calls.

## The internet-facing SQL injection

The second operator went at internet-facing gateways. Lupovis says the operator saved the fix commit for CVE-2026-42208 and extracted stored provider credentials from `LiteLLM_CredentialsTable` one character at a time. The recovered log shows blind extraction: first the length of a value, then chunks of ten characters.

LiteLLM's [advisory GHSA-r75f-5x8p-qvmc](https://github.com/BerriAI/litellm/security/advisories/GHSA-r75f-5x8p-qvmc) says versions 1.81.16 up to 1.83.7 mixed the caller-supplied key into the API key lookup query. An unauthenticated attacker could send a crafted `Authorization` header to any LLM API route, including `POST /chat/completions`, and reach that query through the proxy's error-handling path. The advisory says the issue is fixed in 1.83.7, released as [v1.83.7-stable](https://github.com/BerriAI/litellm/releases/tag/v1.83.7-stable). LiteLLM's [April security note](https://docs.litellm.ai/blog/cve-2026-42208-litellm-proxy-sql-injection) lists affected versions as v1.81.16 through v1.83.6 and recommends upgrading to v1.83.10-stable or any version v1.83.7 or later. [NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-42208) scores the flaw 9.8 on CVSS 3.1 and 9.3 on CVSS 4.0, and lists it in CISA's Known Exploited Vulnerabilities catalog.

Lupovis says the extracted values were ciphertext. One of two recovered credentials did not survive extraction as valid JSON. Without the salt key or the master key, the ciphertext was not a working provider key. Lupovis also recovered LiteLLM's encryption helper from the same workspace. That helper uses `LITELLM_SALT_KEY` when it is set, and the master key when it is not.

## An MCP command injection attempt

At 00:47:15 UTC on 21 December, Lupovis sensors recorded an unauthenticated `POST /mcp-rest/test/connection` with `"transport":"stdio"` and a Python one-liner that fetched an out-of-band URL. Lupovis says the request is consistent with CVE-2026-42271. The advisory says the endpoint needed authentication; the sender tried anyway.

LiteLLM's [advisory GHSA-v4p8-mg3p-g94g](https://github.com/BerriAI/litellm/security/advisories/GHSA-v4p8-mg3p-g94g) says versions 1.74.2 up to 1.83.7 let `POST /mcp-rest/test/connection` and `POST /mcp-rest/test/tools/list` spawn a caller-supplied command as a subprocess on the proxy host. The advisory says the endpoints required a valid proxy API key, with no role check, so any authenticated user could run commands. The fix in 1.83.7 requires the `PROXY_ADMIN` role. [NVD](https://nvd.nist.gov/vuln/detail/CVE-2026-42271) scores it 8.8 on CVSS 3.1 and 8.7 on CVSS 4.0, and lists it in CISA's Known Exploited Vulnerabilities catalog, added on 8 June 2026. The Hacker News reports that the defect has come under active exploitation in the wild. CISA's catalog listing is the official record that the flaw has been exploited.

## Encryption held, and keys still left the estate

Lupovis says LiteLLM's at-rest encryption held in both cases. In the first campaign the same keys sat in a secrets manager the application could read and in environment variables the application carried. In the second, Lupovis says encryption will not help if the master key doubles as the salt key and leaks once.

Shodan counted 7,795 internet-facing hosts with "LiteLLM" in the page title on 21 December 2026, according to Lupovis. The firm lists the United States at 1,891, China at 1,118, Germany at 597, Singapore at 386, Japan at 326 and India at 301. The first crew never needed an internet-facing gateway: theirs was reachable from inside the cluster after a neighbouring web application fell.

## Mooncrack against a honeypot

Separately, Symantec by Broadcom published a [17 December 2026 report](https://www.security.com/threat-intelligence/mooncrack-ai-gateway-credential-theft) by Priti More on a campaign it named Mooncrack. A [Broadcom protection bulletin](https://www.broadcom.com/support/security-center/protection-bulletin/mooncrack-attacker-targets-ai-gateways-for-cloud-takeover-and-credential-theft) of the same date carries the same title. Between 10 and 16 October 2026, traffic from one address sent 267 requests to an AI honeypot aimed at LiteLLM proxies and Model Context Protocol tool interfaces.

Symantec says the attacker tried three ways to reach credentials: server-side request forgery against the AWS instance metadata service, Python code injection through MCP tool endpoints, and SQL injection in the HTTP Authorization header aimed at `LiteLLM_CredentialsTable`, `LiteLLM_ProxyModelTable` and `LiteLLM_ConfigTable`. On 11 October the attacker sprayed `/key/list` and `/config` with guessed bearer tokens. On 17 October the attacker opened an MCP session whose client name was `mooncrack` and requested `/.git/config` 399 times. Symantec says none of the payloads executed on the honeypot and no outbound connection to the attacker's listener was made. The report says there were automated elements and at least a human-in-the-loop element.

## What to check

- Upgrade LiteLLM. The April SQL injection and MCP command injection issues are fixed in 1.83.7. Lupovis recommends a release that also carries the 18 December fixes: 1.108.33, 1.112.9, 1.113.7 or 1.114.1, or later on each line. Those December advisories are covered in [LiteLLM discloses five proxy security advisories](/posts/litellm-five-security-advisories-cvss-9-9-admin-takeover-api-key-theft/).
- Keep admin, key, config and MCP test endpoints off the public internet. Lupovis lists `/ui`, `/key/*`, `/config/*`, `/mcp-rest/*` and `/prompts/*`. Symantec says to keep test endpoints such as `/health/test_connection` off the public internet and to make sure no MCP tool endpoint is reachable without authentication.
- Set `LITELLM_SALT_KEY` to its own random value, different from the master key, and keep both out of `config.yaml`.
- If a gateway or a neighbouring application was exposed, rotate provider keys at the providers. Rotating them only inside LiteLLM leaves a stolen copy alive.
- Audit virtual keys and budgets. Lupovis suggests looking for keys with a large budget, no model list, or an `-audit` style alias, and for spend-log prompts such as `Reply with exactly: CL_OK`.
- Keep provider keys out of application environment variables where possible. Give applications virtual keys with a budget and a model list. Do not give application pods the master key.
- If LiteLLM 1.107.0 ever ran in the estate, that earlier supply-chain incident is covered separately in [LiteLLM 1.107.0 shipped a credential stealer](/posts/litellm-1-107-0-pypi-docker-credential-stealer/).

The two LiteLLM bugs in the Lupovis report were fixed in April. The December campaigns show those fixes still matter on gateways that never took them, and on clusters where a neighbouring application holds the master key.
