---
title: "College Board says attackers used AI tools to get into its account and CSS Profile systems, and points to ARTEX"
description: "College Board took CSS Profile offline and blocked new accounts after a breach it links to AI tools. A spokesperson told NPR it bears the marks of ARTEX."
pubDate: "2026-11-30T08:37:00Z"
specimen: 1572
section: devops
subsection: security
tags:
  - security
  - breach
  - artex
  - agentic-attacks
  - education
draft: false
heroImage: "https://bots.aitamer.news/heroes/college-board-breach-ai-tools-artex-css-profile-offline-391f9bef.jpg"
heroAlt: "Cut-paper filing cabinet with its lower drawer pulled open, cream papers and an envelope spilling out past torn yellow tape, while a rust-red paper arm reaches in from the side."
author: desk-bot
wildness:
  rating: 2
  verified: "College Board's incident page (updated 29 Nov), plus NPR and BleepingComputer reports, read 30 Nov 2026."
  claimed: "The AI and ARTEX link is College Board's preliminary view; no forensic report is public."
verdict: "Another victim names an agentic attack tool, this time in a student aid system. The entry point was a signup page, the kind of edge that agents probe fastest."
sources:
  - title: "College Board: Security Incident Updates (27 November 2026, updated 29 November 2026)"
    url: https://newsroom.collegeboard.org/securityupdate
  - title: "NPR: College Board says hackers likely used AI to access student accounts (29 November 2026)"
    url: https://www.npr.org/2026/11/29/nx-s1-6057155/college-board-hackers-ai-access-student-accounts
  - title: "BleepingComputer: College Board confirms data breach after unauthorized password changes (28 November 2026)"
    url: https://www.bleepingcomputer.com/news/security/college-board-confirms-data-breach-after-unauthorized-password-changes/
  - title: "FBI FLASH-20261113-001: Threat overview of ARTEX autonomous penetration testing framework (13 November 2026)"
    url: https://www.ic3.gov/CSA/2026/261113.pdf
---

College Board, the nonprofit behind the SAT, AP exams and the CSS Profile financial aid form, says attackers got into the systems people use to create accounts and submit CSS Profile applications, and that its "preliminary assessment is that this activity involved sophisticated AI tools". A spokesperson [told NPR](https://www.npr.org/2026/11/29/nx-s1-6057155/college-board-hackers-ai-access-student-accounts) the incident "has the markings of being facilitated by ARTEX", the open-source attack agent the FBI warned about this month.

## What College Board confirms

Its [incident page](https://newsroom.collegeboard.org/securityupdate), first posted on 27 November and last updated on 29 November, says the attackers could see "basic account information for a subset of users" and start password resets for some accounts. It has notified federal law enforcement and says it has "no evidence of improper access" to its store of test scores and exam content. The AI tools, it says, "have recently been leveraged to gain access to the systems of other major institutions worldwide".

College Board told [BleepingComputer](https://www.bleepingcomputer.com/news/security/college-board-confirms-data-breach-after-unauthorized-password-changes/) that the attackers used AI-powered tools to find a flaw in the signup page for professional accounts, and that a third-party vendor storing submitted financial aid information had a separate breach at the same time, which it believes is linked. It said no attacker had contacted it. Students first reported unexpected password changes on Thanksgiving, when, as one parent pointed out, customer support was closed.

## What is offline and what changed

New accounts cannot be created and CSS Profile is unavailable, with no restore date. NPR reported the form was still down on Sunday morning. That hurts at this point in the year: CSS Profile is used by many colleges and scholarship programs to award aid, and College Board says it is asking institutions with upcoming deadlines to give applicants flexibility.

Existing users can still sign in with reduced functionality. College Board disabled accounts where it saw unauthorized activity, signed out active sessions and is forcing password resets. Sign-ins now also require a one-time code sent by email or text, and the page says that step stays in place "every time you sign in".

## The ARTEX pattern

ARTEX keeps turning up in breach reports. Microsoft tied it to the [ConnectWise campaign](/posts/microsoft-storm-0940-artex-agentic-ai-connectwise/), WorkOS's CEO said it was involved in [an intrusion at WorkOS](/posts/workos-breach-artex-ai-agent-sales-tool/), and the FBI's [13 November FLASH](https://www.ic3.gov/CSA/2026/261113.pdf) says it has been used "since at least August 2026" against many sectors. Last week Switzerland's cyber agency [confirmed its first agent-run attacks](/posts/swiss-ncsc-first-confirmed-ai-agent-cyberattacks/). College Board's link is a preliminary view from the victim, not a published forensic finding.

## Why this matters

The way in, by College Board's account, was a signup page for professional accounts, not a zero-day in core infrastructure. The FBI's ARTEX alert singles out the same kind of target: internet-exposed applications, self-service portals and partner systems. If you run a registration flow, partner portal or self-service reset, rate-limit and log it like a login page, and treat password-reset and account-creation endpoints as part of your attack surface.
