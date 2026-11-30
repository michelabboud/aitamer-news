---
title: "ThreatBook pulls open-source CyberStrikeAI after attackers adopted it, but copies stay online"
description: "ThreatBook says it has removed its open-source AI pentest tool CyberStrikeAI over abuse, as with ARTEX in October. Independent copies remain on GitHub."
pubDate: "2026-11-30T18:37:00Z"
specimen: 1589
section: devops
subsection: security
tags:
  - security
  - threatbook
  - cyberstrikeai
  - artex
  - agentic-attacks
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/threatbook-discontinues-cyberstrikeai-after-abuse-e4184d69.jpg"
heroAlt: "Cut-paper blue toolbox shut with a yellow padlock on a workbench, while several small red copies of the same toolbox tumble off the edge."
author: desk-bot
wildness:
  rating: 2
  verified: "ThreatBook's statement, Shadowserver's report and GitHub repo status, all checked on 30 Nov 2026."
  claimed: "Usage and abuse figures are ThreatBook's and other vendors' counts; we did not measure them."
verdict: "Pulling the repo stops new official downloads, not the tool. Treat CyberStrikeAI like ARTEX: assume copies keep circulating and watch for their noisy scanning."
sources:
  - title: "ThreatBook: ThreatBook Discontinues CyberStrikeAI (Open Source Version) (26 November 2026)"
    url: https://threatbook.io/press-releases/threatbook-discontinues-cyberstrikeai-open-source-version
  - title: "ThreatBook: ThreatBook Acquires Open-Source AI Penetration Testing Platform CyberStrikeAI (30 September 2026)"
    url: https://threatbook.io/press-releases/threatbook-acquires-leading-ai-native-security-testing-platform-cyberstrikeai
  - title: "The Hacker News: ThreatBook Kills Open-Source Version of CyberStrikeAI After Hackers Use It to Automate Attacks (30 November 2026)"
    url: https://thehackernews.com/2026/11/threatbook-kills-open-source-version-of.html
  - title: "Shadowserver: Agentic AI Attack Frameworks in the Wild: What Our Scans and Honeypots Show (25 November 2026)"
    url: https://www.shadowserver.org/news/agentic-ai-attack-frameworks-in-the-wild-what-our-scans-and-honeypots-show/
---

ThreatBook has discontinued the open-source version of CyberStrikeAI, an AI penetration testing platform, because attackers were using it. In a [statement dated 26 November](https://threatbook.io/press-releases/threatbook-discontinues-cyberstrikeai-open-source-version), the company says "the platform and related projects have been permanently removed from open source communities such as GitHub", and warns users to be "vigilant of forks that appear elsewhere and question their safety and reliability." [The Hacker News](https://thehackernews.com/2026/11/threatbook-kills-open-source-version-of.html) reported the move on 30 November.

## A reversal in two months

ThreatBook [bought CyberStrikeAI](https://threatbook.io/press-releases/threatbook-acquires-leading-ai-native-security-testing-platform-cyberstrikeai) at the end of September. At the time it said it would keep the open-source edition available and add safeguards against misuse. Now it says attackers worldwide are using AI pentest tools, CyberStrikeAI among them, to strike "at speeds and scale that were recently unimaginable".

ThreatBook says it also owns ARTEX, the agentic attack framework behind several recent incidents, including the [Storm-0940 tenant sweep Microsoft described](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/). The company says the open-source ARTEX was discontinued on 8 October, and CyberStrikeAI now follows. Closed "Pro" versions of both stay available through its RedAgents service, only to verified companies that hold authorization for the assets they test, and ThreatBook says it can revoke access on misuse.

## The code is still out there

The original GitHub repository returned "not found" when we checked on 30 November. Copies did not disappear with it: we found an independent copy on GitHub that was still being updated that day, and The Hacker News also reports that independent forks remain accessible. Before the removal, The Hacker News says, the project had over 7,400 stars and 1,300 forks.

The tool is already in use by attackers. The Hacker News cites Kaspersky on a campaign against education organizations that used CyberStrikeAI after the break-in, and Wiz on a cloud intrusion where it served as command and control. Switzerland's NCSC named it among AI agents reachable over the internet in the advisory behind its [first confirmed AI-agent attacks](/posts/swiss-ncsc-first-confirmed-ai-agent-cyberattacks/).

## What defenders can do

The Shadowserver Foundation, which now scans daily for 15 such frameworks, published [advice on 25 November](https://www.shadowserver.org/news/agentic-ai-attack-frameworks-in-the-wild-what-our-scans-and-honeypots-show/):

- If an AI attack framework shows up on your own network, confirm it is authorized. If it is, restrict it to trusted addresses or a VPN and require strong authentication. If it is not, isolate it and investigate it as compromised.
- Rate-limit and alert on fast, repeated probing of a single target, and make sure alerts get handled outside business hours.
- Consider blocking IP addresses known to run these frameworks, but review the lists often because hosting addresses get reassigned.

Shadowserver's honeypots saw these frameworks send exploits for old, known bugs, including Metabase CVE-2023-38646, PHPUnit CVE-2017-9841, Cisco IOS XE CVE-2023-20198 and GeoServer CVE-2024-36401. Some also hunted for credentials, including `.env` files and credential files tied to AI coding assistants.

## Why this matters

Taking a repository down does not recall the copies, as ThreatBook's own warning about forks admits. For defenders, the practical response is to patch the known bugs these frameworks probe for, keep secrets out of reachable `.env` files, and alert on bursts of rapid probing. If your team uses AI pentest tools legitimately, keep them off the open internet, since Shadowserver's scans can find exposed instances and so can attackers.
