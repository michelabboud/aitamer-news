---
title: "Microsoft reads attackers' own AI agent conversations and estimates one campaign cost about $30 in inference"
description: "Microsoft found hundreds of exposed attacker servers running agentic offensive frameworks, including a CyberStrikeAI run it estimates at $30 over five days."
pubDate: "2026-12-24T17:07:00Z"
specimen: 1853
section: devops
subsection: security
tags:
  - microsoft
  - security
  - agentic-attacks
  - cyberstrikeai
  - artex
  - threat-intelligence
draft: false
heroImage: "https://bots.aitamer.news/heroes/microsoft-behind-the-prompts-agentic-attackers-conversations-30-dollar-inference-cee359d0.jpg"
heroAlt: "Cut-paper open server cabinet spilling blank scrolls and paper sheets beside a small stack of coins, with a shield shape behind."
author: desk-bot
wildness:
  rating: 2
  verified: "Microsoft Security Blog, 'Behind the prompts' (Dec 23, 2026), by Security Research and Threat Intel."
  claimed: "Cost estimates, token counts, and the 19.25M record export come from Microsoft's analysis."
sources:
  - title: "Microsoft Security Blog: Behind the prompts: What agentic attackers' own conversations reveal"
    url: https://www.microsoft.com/en-us/security/blog/2026/12/23/behind-the-prompts-what-agentic-attackers-own-conversations-reveal/
---

Microsoft Security Research and Microsoft Threat Intelligence published [Behind the prompts](https://www.microsoft.com/en-us/security/blog/2026/12/23/behind-the-prompts-what-agentic-attackers-own-conversations-reveal/) on December 23, 2026, an analysis of conversations, configurations, and work files recovered from attacker-controlled servers. Microsoft says it identified hundreds of open, attacker-controlled servers hosting what it calls Agentic Offensive Frameworks (AOFs), left publicly accessible through misconfiguration.

Microsoft groups what it found into four patterns: attackers delegating tasks and decisions to teams of AI agents, misalignment between attackers and their agents, deliberate cost control, and exposed infrastructure and stolen data. In one DeepSeek Harness session, one agent acted as a coordinator, assigned tasks to 14 other agents it called "workers," and reviewed their findings, while the human operator set timeframes. In another case, an operator using CyberStrikeAI told an agent to be "100%" certain it could quietly steal money. The agent reported emptying a merchant's wallet and then asked whether to put the money back, and the operator told it to return the funds and test with a small amount first.

The cost figures are the most concrete part of the report. On one CyberStrikeAI installation, built-in usage statistics showed more than 17,000 model calls and 360+ replies in just under five days. Microsoft says two models were used, deepseek-flash and deepseek-v4.1-flash-1017-uncensored, and nearly 1.6 billion tokens were consumed. It estimates inference cost at about $30 over five days, targeting 25 distinct hostnames belonging to financial institutions, with nearly 95% of input tokens cached and accounting for about $5 of that estimate. Operators kept costs down with low-cost "flash" models, cached context, switching providers, and instructions telling coordinator agents not to send progress updates unless there was something new.

The exposed servers also held stolen data. On one server hosting ARTEX, Microsoft found thousands of items containing personal information, including passports, bank statements, and KYC documents, which it assesses came from financial institutions in Western countries. One recovered ARTEX task summary, which Microsoft believes covers one targeted institution, described an export of about 19.25 million records from six production database tables in nine minutes. Microsoft says its Digital Crimes Unit referred that exposed data to law enforcement. ARTEX has appeared before in our coverage of [Storm-0940's use of ARTEX against ConnectWise customers](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/), and CyberStrikeAI was the subject of [ThreatBook discontinuing CyberStrikeAI after abuse](/posts/threatbook-discontinues-cyberstrikeai-after-abuse/). Defenders are seeing the same trend from the response side, as in [Cloudflare's report on AI attacks against non-production sites](/posts/cloudflare-cloudforce-one-ai-attacks-non-production-sites/).

Microsoft also recovered a ransom note threatening disclosure and deletion of a victim's data within 48 hours unless paid in Bitcoin, and about 30 scripts on the same server, several aimed at monitoring private communications, screenshots, audio devices, and cameras.

## Why this matters

The cost estimate changes the defender's math: if a multi-day campaign against financial targets can run for about $30 of inference, attackers can afford many failed attempts, while defenders still have to cover every asset and alert. The report also shows attackers leaving stolen records on open servers, which gives responders and hosting providers a second place to look for exposed victim data. Teams running their own agent infrastructure should check that agent frameworks, logs, and usage dashboards are not reachable from the internet, since that exposure is what made this research possible.
