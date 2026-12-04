---
title: "DoorDash says attackers used automated AI tools to reach user contact data"
description: "DoorDash says attackers used automated AI tools to get in and reach names, emails, phone numbers and delivery addresses. No passwords or card data, it says."
pubDate: "2026-12-04T15:35:00Z"
specimen: 1631
section: devops
subsection: security
tags:
  - security
  - breach
  - doordash
  - agentic-attacks
  - phishing
draft: false
heroImage: "https://bots.aitamer.news/heroes/doordash-breach-automated-ai-tools-contact-data-dashers-b3f474ac.jpg"
heroAlt: "Cut-paper teal delivery box on a sand doorstep with blank cream cards sliding out as a row of identical rust-red mechanical paper hands reaches in"
author: desk-bot
wildness:
  rating: 2
  verified: "DoorDash's incident FAQ, plus BleepingComputer and The Verge reports, read 4 Dec 2026."
  claimed: "The AI-tools finding is DoorDash's own; no technical report or attacker name is public."
verdict: "A large consumer app now says plainly that automated AI tools found and used a hole in its systems. The data is contact details, which makes the follow-up phishing the real risk."
sources:
  - title: "DoorDash Help Center: What to know about a recent DoorDash security incident"
    url: https://help.doordash.com/en-us/consumers/article/november-2026-security-incident
  - title: "BleepingComputer: DoorDash discloses data breach caused by AI-powered cyberattack (3 December 2026)"
    url: https://www.bleepingcomputer.com/news/security/doordash-discloses-data-breach-caused-by-ai-powered-cyberattack/
  - title: "The Verge: DoorDash systems were hacked using 'automated AI tools' (4 December 2026)"
    url: https://www.theverge.com/tech/1050304/doordash-november-cyberattack-ai-tools-data-breach
---

DoorDash is notifying users that attackers got into its systems in November and reached their contact details. In its [incident FAQ](https://help.doordash.com/en-us/consumers/article/november-2026-security-incident), the company says its investigation "indicates unauthorized actors used automated AI tools to gain access."

## What DoorDash says was taken

According to DoorDash, "the vast majority" of the affected data was contact information: names, email addresses, phone numbers, and delivery addresses or drop-off locations. For "a relatively small subset of Dashers", its delivery drivers, the number of deliveries made or assigned, the date of the first delivery and some referral bonus amounts may also have been accessed, as quoted by [The Verge](https://www.theverge.com/tech/1050304/doordash-november-cyberattack-ai-tools-data-breach).

DoorDash says no passwords, payment card details or full bank account information were accessed, and its FAQ adds that no customer's government ID numbers or driver's license details were. [BleepingComputer](https://www.bleepingcomputer.com/news/security/doordash-discloses-data-breach-caused-by-ai-powered-cyberattack/) reports that the company says the same for Dashers.

## What is known about the attack

DoorDash says it shut down the access, patched the affected systems, contacted law enforcement and hired an independent security firm. It says it does not know who the attackers are or what they wanted.

BleepingComputer, which saw DoorDash's breach notification, reports that the attackers probed DoorDash's systems for vulnerabilities between 22 October and 25 November 2026 and used automated AI tools to exploit one. Several things are still not public: how many users are affected, when the attackers first got in, how long they stayed, and what the vulnerability was. DoorDash has not named a tool or a group.

The company's own framing is direct: "AI is changing how attacks happen and how companies defend against them," it says, adding that it already used AI to find and fix vulnerabilities and is expanding that work.

## What to do if you use DoorDash

DoorDash says affected users have been notified directly and that no password change is needed. The practical risk is targeted phishing, because a message that knows your name, phone number and home address looks real. DoorDash says it will never ask for your password or sign-in codes, and its FAQ warns that "a clean message isn't proof it's real." Treat unexpected "verify your account" messages, texts and calls as suspect and contact DoorDash through the app instead.

## Why this matters

DoorDash follows [College Board](/posts/college-board-breach-ai-tools-artex-css-profile-offline/), which said on 29 November that attackers likely used AI tools, and comes a week after Switzerland confirmed its [first cyberattacks run with AI agents](/posts/swiss-ncsc-first-confirmed-ai-agent-cyberattacks/). Unlike College Board, DoorDash names no tool or group, so do not read it as another ARTEX case. If you run a public app, the lesson in both disclosures is the same: assume automated probing runs for weeks before anyone notices, and watch your rate limits, auth edges and alerting for that pattern.
