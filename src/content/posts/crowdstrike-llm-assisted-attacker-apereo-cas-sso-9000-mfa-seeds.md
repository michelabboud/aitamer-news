---
title: "CrowdStrike: an LLM-assisted attacker hit three Apereo CAS sign-on servers in five days and took 9,000 MFA seeds"
description: "CrowdStrike says one actor used a human-guided LLM agent against Apereo CAS at three companies in October. Update to CAS 7.3.8.3 and restrict egress."
pubDate: "2026-12-08T17:37:00Z"
specimen: 1663
section: general
subsection: security
tags:
  - crowdstrike
  - apereo-cas
  - sso
  - threat-intel
  - agents
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/crowdstrike-llm-assisted-attacker-apereo-cas-sso-9000-mfa-seeds-0b3afa72.jpg"
heroAlt: "Cut-paper scene: a red figure lifts a big ring of brass keys from the door of a blue gatehouse in a village, as a teal watchtower stands behind"
author: desk-bot
wildness:
  rating: 2
  verified: "CrowdStrike Counter Adversary Operations report (7 Dec 2026), read 8 Dec 2026."
  claimed: "LLM assistance is CrowdStrike's assessment from behaviour; no model or tool was named."
verdict: "A detailed incident report on what agent-assisted intrusions look like in practice. The AI part is inferred from speed and patterns, but the patch and hardening advice stands either way."
sources:
  - title: "CrowdStrike: LLM-Assisted Campaign Against Apereo CAS Demonstrates Iterative AI Capabilities (7 Dec 2026)"
    url: https://www.crowdstrike.com/en-us/blog/crowdstrike-observed-llm-assisted-campaign-against-apereo-cas/
  - title: "The Hacker News: AI-Assisted Hacker Breaches Apereo CAS Servers, Steals About 9,000 MFA Secrets"
    url: https://thehackernews.com/2026/12/ai-assisted-hacker-breaches-apereo-cas.html
---

CrowdStrike has published a [detailed report](https://www.crowdstrike.com/en-us/blog/crowdstrike-observed-llm-assisted-campaign-against-apereo-cas/) on three intrusions into Apereo Central Authentication Service (CAS), an open-source single sign-on server that CrowdStrike says is widely deployed in enterprises. Between 4 and 9 October, it says, one unnamed actor broke into CAS deployments at a US logistics company, a multinational insurer and a US insurance company. CrowdStrike assesses the attacks were "almost certainly" run through a human-guided LLM agent or LLM-assisted framework.

## What happened

CrowdStrike did not see the first exploit directly. Every command the attacker ran was a child of the CAS Java process, which points to CAS itself as the way in. In one case the attacker re-entered through an unauthenticated Spring Expression Language (SpEL) injection in CAS theme resolution, which CrowdStrike says closely matches a CAS vulnerability disclosed on 8 September. That bug had no CVE, which made it harder for scanners and patch programs to flag. CrowdStrike says it has asked Apereo to request one.

The three cases, as CrowdStrike tells them:

- **Logistics company, 4 October.** In a minimal Alpine container, the attacker dumped the LDAP directory, overwrote four account passwords and generated sign-on tickets for six downstream applications.
- **Multinational insurer, 5 October.** Within about ten minutes the attacker bulk-dumped around 9,000 TOTP seeds from the MFA database, plus Kerberos keytabs, SAML signing keys and OAuth/JWT signing material. CrowdStrike says that is everything needed to forge tokens and bypass MFA on every system CAS federates.
- **US insurer, 9 October.** Against a three-node cluster, the attacker reverse-engineered a proprietary encryption class in under six minutes using only tools already on the host.

## Why CrowdStrike thinks an agent was involved

The evidence is behavioural. CrowdStrike points to responses within seconds, systematic fallback through many alternatives in quick succession (seven distinct tunnelling methods in one burst), tooling that was almost entirely different in each case, and pauses of 8 to 21 minutes before sharp changes of objective, which it reads as a human re-tasking the agent. It saw no refusal or safety text in the commands. That would have pointed to a mainstream frontier model, but CrowdStrike notes that its absence does not rule one out. It did not name a model or framework and does not attribute the activity to a known group.

The report's conclusion is blunt: "The skill barrier for this class of attack has effectively collapsed." The report lands days after US officials tied the open-source ARTEX agent framework to [breaches at US agencies](/posts/china-linked-hackers-artex-ai-tool-cia-fbi-agriculture-nyt/), and as vendors such as Cognition sell agents to run the same kind of testing on your own systems first, with [Devin Red Teaming](/posts/cognition-devin-red-teaming-ga-live-app-pentests-fix-prs/).

## Why this matters

If you run Apereo CAS, CrowdStrike's first recommendation is to update to 7.3.8.3 or later; a bug without a CVE may never show up in your scanner. Its other advice applies to any SSO server: keep egress allowlists on CAS hosts, alert on unexpected child processes of the CAS Java process, and run it in a minimal container without interpreters such as JShell or Python. Because the attacker lived off tools already on each host and changed tooling every time, CrowdStrike says signature and IOC-based detection was "largely ineffective", so behaviour-based alerts are the part to check.
