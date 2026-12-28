---
title: "Singapore police and CSA: recent data breaches involved agentic offensive frameworks such as ARTEX"
description: "Singapore's police and CSA say recent data breaches involved agentic offensive frameworks such as ARTEX, and list steps to lock down, find and fix."
pubDate: "2026-12-28T20:37:00Z"
specimen: 1909
section: devops
subsection: security
tags:
  - singapore
  - artex
  - agentic-ai
  - security
  - advisory
draft: false
heroImage: "https://bots.aitamer.news/heroes/singapore-spf-csa-advisory-artex-agentic-offensive-frameworks-b415e645.jpg"
heroAlt: "Cut-paper scene: coral paper arrows on folded jointed arms bounce off a slate blue paper shield, in front of a blank ivory paper notice, with a navy paper magnifier at right."
author: desk-bot
wildness:
  rating: 3
  verified: "SPF news release and the joint advisory PDF linked from CSA, both dated December 27, read December 28."
  claimed: "The advisory names no affected organisations and says investigations are ongoing."
verdict: "An official joint advisory that ties recent Singapore data breaches to agentic offensive frameworks and centers its advice on basic security hygiene."
sources:
  - title: "Singapore Police Force: Joint Advisory by the SPF and CSA on investigations into the cyberattacks in Singapore, including the use of agentic offensive frameworks such as ARTEX (December 27, 2026)"
    url: https://www.police.gov.sg/media-hub/news/2026/12/20261227_joint_advisory_by_the_singapore_police_force_spf_and_the_cyber_security_agency_of_singapore_csa_on_investigations_into_the_cyberattacks_in_singapore_including_the_use_of_agentic_offensive_frameworks_such_as_artex
  - title: "Cyber Security Agency of Singapore: Joint Advisory by the SPF and CSA (AD-2026-021, December 27, 2026)"
    url: https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-021/
---

The Singapore Police Force (SPF) and the Cyber Security Agency of Singapore (CSA) issued a [joint advisory](https://www.police.gov.sg/media-hub/news/2026/12/20261227_joint_advisory_by_the_singapore_police_force_spf_and_the_cyber_security_agency_of_singapore_csa_on_investigations_into_the_cyberattacks_in_singapore_including_the_use_of_agentic_offensive_frameworks_such_as_artex) on December 27. They say they "have established that the recent spate of data breaches against organisations in Singapore involved the use of AI-enabled tools, including Agentic Offensive Frameworks (AOFs)." The tools "are believed to have been deployed by threat actors based overseas." The [CSA advisory page](https://www.csa.gov.sg/alerts-and-advisories/advisories/ad-2026-021/) links the same advisory as a PDF.

## What the advisory says about agentic offensive frameworks

The advisory describes AOFs as software frameworks that can integrate AI models and agents with cybersecurity tools, and names ARTEX, CyberStrikeAI and Cairn as examples. It says they can automate offensive activities such as searching for and abusing default or compromised credentials, scanning for exposed systems, exploiting vulnerabilities and misconfigurations, exploiting weaknesses in system design and APIs, moving within networks and extracting data.

AOFs "are largely designed for legitimate cybersecurity testing," the advisory says, but cybercriminals can misuse them to plan attack sequences, execute tools, analyse results and adapt their approaches, launching attacks "at greater speed and scale" and targeting multiple organisations at once.

The investigations found that cybercriminals involved in the recent incidents "used AOFs, particularly ARTEX." According to the advisory, these frameworks were used to discover and exploit "fundamental security weaknesses," including credentials or secrets exposed in publicly accessible assets, misconfigured systems, and inadequately secured internet-facing applications and APIs.

The SPF says it has established the identity of individuals who may be linked to select attacks and has sought help from foreign law enforcement counterparts. It says no further details can be disclosed while investigations are ongoing. The advisory does not name the affected organisations.

## Recommended steps for organisations

The advisory groups its advice under three headings.

**Lock Down: harden systems and reduce attack surfaces**
- Enforce multi-factor authentication on all remote access and administrator accounts, and review them regularly.
- Use CAPTCHA or rate limiting on internet-facing applications and services to detect and restrict suspicious automated activity, such as excessive requests and repeated login attempts.
- Remove internet access from systems that do not need it, such as admin panels, databases and cloud storage, and disable or remove unused systems, remote access and administrator accounts, including those of former staff and vendors.
- Keep backups of critical data offline, not permanently connected to the main network, and practise restoring services.

**Find First: discover vulnerabilities before they are exploited**
- Regularly assess systems for vulnerabilities, misconfigurations, weak or default credentials and design weaknesses, using automated vulnerability scanning and AI-enabled security assessment tools.
- Deploy endpoint and network detection and response, and centralise and monitor logs and alerts with SIEM tools. Organisations with limited resources may consider managed security service providers.

**Fix Fast: shorten the time to mitigate risk**
- Patch critical vulnerabilities in internet-facing systems such as VPNs, firewalls, routers and web applications as soon as practically possible, starting with those known to be actively exploited.
- Where a system cannot be patched immediately, restrict access to it, disable non-critical affected services, or take it offline until it is fixed.
- Revoke and replace passwords, API keys and access tokens that may have been exposed in code repositories, configuration files or shared drives.

## Advice for the public

The advisory warns that scammers use stolen personal information, such as names, contact details and records of past transactions, to make scams more convincing. It gives travel and hotel booking scams, government official impersonation scams, and jewellery and precious metals scams as examples. It urges people not to assume a caller or sender is genuine just because they know personal details, and points to ScamShield.

Organisations that suspect a breach are advised to contain it, preserve logs and evidence, and report to SingCERT or the Cyber Incident Helpline, and to assess notification duties under the Personal Data Protection Act.

## Why this matters

The advisory's main message for builders is that the weaknesses it says these frameworks exploited are basic ones: exposed credentials and secrets, misconfigured systems, and poorly secured internet-facing applications and APIs. Its fix list starts with multi-factor authentication, rate limiting, removing unneeded exposure, and revoking exposed keys and tokens. ARTEX has come up before in [Microsoft's report on Storm-0940 and the ConnectWise breach](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/) and in [WorkOS's sales tool breach](/posts/workos-breach-artex-ai-agent-sales-tool/), and [Cloudflare has written about why per-request WAF rules miss agentic scanning patterns](/posts/agentic-scanning-stateful-web-defense-artex-waf/).
