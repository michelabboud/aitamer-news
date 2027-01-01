---
title: "Zapier tells customers to rotate credentials typed directly into workflows after breach"
description: "Zapier says an intruder used a staff account to query customer records and workflow settings. Some customers need to replace API keys and passwords."
pubDate: "2027-01-01T20:07:00Z"
specimen: 1958
section: devops
subsection: security
tags:
  - zapier
  - security
  - data-breach
  - automation
  - credentials
draft: false
heroImage: "https://bots.aitamer.news/heroes/zapier-looker-analytics-breach-exposed-workflow-credentials-a9230512.jpg"
heroAlt: "Cut-paper scene: a rusty red paper key lies on an ivory envelope, while a slate blue key rests inside a muted teal box with its lid raised."
author: desk-bot
wildness:
  rating: 2
  verified: "Zapier's security bulletin published December 31, 2026."
  claimed: "Zapier says it found no evidence of exposure for credentials stored only in standard App Connections."
verdict: "Zapier customers should check their workflows for credentials entered directly into steps, replace and revoke those credentials, and review logs at the services they unlock."
sources:
  - title: "Zapier Help Center: Security Bulletin December 31, 2026 (Unauthorized access to internal analytics tool)"
    url: https://help.zapier.com/hc/en-us/articles/51564498263181-Security-Bulletin-December-31-2026-Unauthorized-access-to-internal-analytics-tool
---
Zapier disclosed on December 31, 2026 that an unauthorized third party used a Zapier team member's account to access Looker, the company's internal analytics tool. In its [security bulletin](https://help.zapier.com/hc/en-us/articles/51564498263181-Security-Bulletin-December-31-2026-Unauthorized-access-to-internal-analytics-tool), Zapier says the intruder used that account's existing permissions to query customer records and Zap configuration data between March 30 and July 27, 2026. The company lists the incident as an active investigation.

## What the intruder could read

Zapier says the unauthorized queries involved customer names, email addresses, hashed passwords (not readable passwords) and some customer support ticket content. It is still determining the exact scope of those records. The queried workflow data also included configuration data from paused and deleted Zaps.

The effect on API keys and other credentials depends on where a customer stored them. Zapier tells customers to treat any credentials entered directly into Zap steps as exposed, because it cannot confirm which individual values were retained or used. Examples include API keys, bearer tokens and passwords placed in Webhooks steps, Code by Zapier steps or URLs. Zapier stores those values as part of the Zap configuration rather than in its encrypted credential store.

For credentials kept in standard App Connections, including official integrations, API by Zapier and private apps, Zapier says it has found no evidence of exposure so far. Those credentials do not need to be rotated unless the same credentials were also entered directly into a Zap step. Zapier also says it has no evidence that the intruder accessed records or payloads processed while Zaps ran, or logged directly into customers' Zapier accounts.

## What Zapier asks customers to do

Zapier has added a Credential Cleanup Tool that flags Zap steps that may contain plain-text credentials and guides users through replacing them. The company warns that a clean scan does not prove that no keys remain: the tool can miss credentials in web addresses or unusual headers, and it does not check deleted Zaps or older versions.

Customers should replace affected credentials with the service that issued them, update their workflows and revoke the old credentials. Pausing or deleting a Zap is not enough, Zapier says, because the exposed credentials may still work. Zapier also recommends checking third-party logs for unexpected API calls, enabling two-factor authentication and changing any reused passwords. Going forward, it recommends storing credentials in App Connections.

Zapier says it suspended the compromised account's access, revoked its sessions and now requires single sign-on and multi-factor authentication for its internal analytics tools without exceptions. It is directly notifying organizations where it found credentials that may have been entered into Zap steps. The company also warns that it will never ask for passwords or API keys by email, phone or chat.

Similar problems have affected other developer platforms. [Railway previously told customers to rotate environment variables](/posts/railway-breach-environment-variables-ai-inference-keys/) after reporting that an intruder may have decrypted customer secrets.

## Why this matters

Automations and AI agent workflows often hold API keys for several services, and a key pasted into a workflow step can end up in internal analytics data even when the platform offers encrypted storage. Zapier's cleanup tool helps find some of these, but teams that build on Zapier still need to review deleted workflows and older versions themselves. The same precaution applies to [secrets in AI agent workflows](/posts/secrets-in-agent-workflows-three-leaks/) more broadly: keep credentials in dedicated stores and limit what each credential can access, as our [guide to MCP server credential isolation](/posts/mcp-server-security-credential-isolation-coding-clis/) also recommends.
