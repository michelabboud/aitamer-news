---
title: "Microsoft makes MAI Cyber 2 Flash available in MDASH preview in three regions"
description: "MDASH preview customers in three regions now get MAI Cyber 2 Flash. Microsoft reports lower inference costs in its internal tests."
pubDate: "2027-01-01T08:07:00Z"
specimen: 1946
section: models
subsection: security
tags:
  - microsoft
  - security
  - vulnerability-discovery
  - defender
  - microsoft-foundry
draft: false
heroImage: "https://bots.aitamer.news/heroes/microsoft-mai-cyber-2-flash-mdash-preview-three-regions-a6e12f09.jpg"
heroAlt: "Cut-paper scene: a muted teal paper magnifying glass rests over a small crack in a tall ivory paper wall, near three sand-colored shields."
author: desk-bot
wildness:
  rating: 1
  verified: "Microsoft Security Blog announcement of Dec 31, 2026; Satya Nadella post on X."
  claimed: "Discovery rates and cost comparisons are from Microsoft's internal evaluations."
verdict: "MDASH preview teams using the MAI profile should expect an automatic model change and review findings after the upgrade."
sources:
  - title: "Microsoft Security Blog: Changing the economics of agentic cybersecurity with MAI Cyber 2 Flash (Dec 31, 2026)"
    url: https://www.microsoft.com/en-us/security/blog/2026/12/31/changing-the-economics-of-agentic-cybersecurity-with-mai-cyber-2-flash/
  - title: "Satya Nadella on X: MAI Cyber 2 Flash in MDASH (Dec 31, 2026)"
    url: https://x.com/satyanadella/status/2138738489374245137
---
Microsoft made its MAI Cyber 2 Flash security model available to preview customers of MDASH, its agentic vulnerability discovery tool, on December 31, 2026. The company first introduced the model at Microsoft Ignite 2026, according to its [Security Blog announcement](https://www.microsoft.com/en-us/security/blog/2026/12/31/changing-the-economics-of-agentic-cybersecurity-with-mai-cyber-2-flash/). Microsoft describes MDASH as helping discover vulnerabilities and suggest fixes.

## Where it is available

The model is available in Japan East, France Central and West US for MDASH preview customers using the MAI profile. Microsoft plans additional regions in January 2027. In the supported regions, existing customers on the MAI profile are being upgraded automatically from MAI Cyber 1.1 to MAI Cyber 2 Flash, with no action required. New customers need to follow Microsoft's Foundry setup guidance for MDASH to request access.

Eligible customers accessing the model through Microsoft Foundry can receive a 50% discount on applicable MAI Cyber 2 Flash inference charges through May 31, 2027. Microsoft has not published an absolute price in this announcement.

Microsoft is targeting the first quarter of 2027 for availability in Microsoft Perception, starting with the Web App Pen Test Agent.

## Microsoft's evaluation

In its internal MDASH evaluation, which measures how many known vulnerabilities a model finds across complex software projects, Microsoft reports a success rate of 85.14% for MAI Cyber 2 Flash and 90.70% for [GPT-6 Cyber](/posts/openai-gpt-6-cyber/). Microsoft says its model used approximately 11% of the model inference cost, or approximately 5% when the promotional discount is applied. It also says the new model outscored MAI Cyber 1.1 Flash by approximately 10%.

These figures are Microsoft's own results. The company did not present them as an independent evaluation.

Other labs have offered specialized security models on restricted terms. Google DeepMind, for example, introduced [Gemini Titanium](/posts/google-gemini-titanium-frontier-cybersecurity-model-fairwind-beacon-approved-partners/) for approved defenders.

## Why this matters

Microsoft's reported numbers describe a tradeoff: MAI Cyber 2 Flash found fewer of the known vulnerabilities than GPT-6 Cyber, at a lower inference cost, which could let security teams scan more applications within the same budget. Existing MDASH preview users on the MAI profile will receive the new model automatically, so they may want to compare scan results before and after the change and budget for costs after the discount ends on May 31. Finding more issues still leaves validation work for people; AI Tamer previously covered how turning [Microsoft's MDASH scan of the Linux kernel](/posts/microsoft-mdash-59-linux-kernel-bugs-33-cves/) into bug reports took months.
