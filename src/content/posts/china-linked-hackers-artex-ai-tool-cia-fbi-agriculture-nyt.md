---
title: "US officials say China-linked hackers likely used the ARTEX AI tool on CIA, FBI and USDA systems"
description: "The New York Times reports US officials now tie China-linked hackers using ARTEX to breaches at CIA, FBI and USDA systems. How deep they got is still unclear."
pubDate: "2026-12-05T07:47:00Z"
specimen: 1634
section: devops
subsection: security
tags:
  - security
  - breach
  - artex
  - agentic-attacks
  - government
draft: false
heroImage: "https://bots.aitamer.news/heroes/china-linked-hackers-artex-ai-tool-cia-fbi-agriculture-nyt-c6faa92c.jpg"
heroAlt: "Cut-paper rust-red jointed mechanical arm reaching from the left into an open drawer of three slate-blue filing cabinets on torn sand and navy paper"
author: desk-bot
wildness:
  rating: 3
  verified: "New York Times report (syndicated copy), read in full 5 Dec 2026; The Verge summary."
  claimed: "Attribution comes from unnamed US officials; no agency has confirmed it on the record."
verdict: "An open-source AI attack framework is now reported in intrusions at US national security agencies. The attribution is anonymous and the depth unknown, but it fits a month of warnings."
sources:
  - title: "The New York Times: Aided by AI, China is said to have hacked several US agencies (4 December 2026, syndicated by The Press Democrat)"
    url: https://www.pressdemocrat.com/2026/12/04/ai-china-computer-security/
  - title: "The Verge: China-linked hackers may have used AI to attack FBI and CIA, NYT reports"
    url: https://www.theverge.com/ai-artificial-intelligence/1050787/china-linked-hackers-may-have-used-ai-to-attack-fbi-and-cia-nyt-reports
---

US officials now believe hackers tied to China are most likely behind several recent intrusions into US government systems, including networks used by the CIA and the FBI, and that they used ARTEX, an open-source AI hacking framework. That is the account in a [New York Times report](https://www.pressdemocrat.com/2026/12/04/ai-china-computer-security/) published on 4 December, citing unnamed officials.

## What was reported

According to the Times, the targets include an unclassified CIA system for analyzing open-source intelligence, the FBI's National Crime Information Center and the Agriculture Department. The paper had reported the CIA breach a week earlier, when officials saw early signs such as the use of ARTEX. Officials say they are now more confident that China-affiliated hackers were behind it, and some officials and security experts told the paper the FBI and Agriculture Department compromises also appear to be the work of China-linked hackers using ARTEX.

SpyCloud, a Texas security company, shared research with the Times from a server the attackers appeared to rent in late October and November. It concluded with high confidence that victims included the Agriculture Department and Charter Communications, and pointed to activity matching working hours in China. Charter declined to comment.

## What is not known

The Times says it was not clear how significant any of the breaches were, whether data was taken, or whether this went beyond the opportunistic probing seen before. Officials told the paper AI more likely let the hackers pull off several intrusions in quick succession rather than signalling a change in intent.

The CIA declined to comment, and the FBI and the Agriculture Department did not respond to the Times. The Chinese Embassy in Washington said Beijing opposes "the dissemination of disinformation for political purposes and the use of cybersecurity issues to smear China." No US agency has publicly confirmed the attribution.

## How ARTEX fits in

The Times describes ARTEX as released this summer by a Chinese engineer, originally for cyberdefense, and since adapted by attackers. It largely automates attempts to exploit known, unpatched vulnerabilities across many targets at once. The paper cites a CISA alert this week on "agentic offensive frameworks" such as ARTEX, an FBI alert saying attackers have targeted organizations globally since at least August, and Microsoft's finding that state-aligned Chinese groups use it. Because of how ARTEX was built, researchers can identify and monitor its use relatively easily, the Times adds.

## Why this matters

This is the same tool that [Microsoft tied to Storm-0940](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/) in October and that [College Board said its attack bore the markings of](/posts/college-board-breach-ai-tools-artex-css-profile-offline/) last week, now reported against national security systems. ARTEX mostly speeds up exploitation of flaws that already have fixes, so the practical defence is unglamorous: shrink the time between a patch and its deployment on anything internet-facing, and alert on bursts of exploit attempts across many services at once. Switzerland's NCSC has already [confirmed AI-agent-run attacks](/posts/swiss-ncsc-first-confirmed-ai-agent-cyberattacks/) on its side, so this is no longer a US-only problem.
