---
title: "Google says an attacker copied Gemini 4 Hydrogen and Carbon code"
description: "Google disclosed a December 24-25 intrusion in which an attacker copied Gemini model code. It says there are no signs of customer data access."
pubDate: "2026-12-29T15:02:00Z"
specimen: 1916
section: general
subsection: security
tags:
  - google
  - gemini
  - security
  - data-breach
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-gemini-4-hydrogen-carbon-code-exfiltrated-testing-environment-33cdea19.jpg"
heroAlt: "Cut-paper scene: a rusty red paper hand drawing two ivory paper folders out of an open slate blue paper cabinet in a small workshop, beside a closed muted teal paper safe."
author: desk-bot
wildness:
  rating: 2
  verified: "Official Google blog disclosure by Heather Adkins and Chris Betz, read December 29, 2026."
  claimed: "Details of the intrusion and its scope are Google's own account; the investigation is ongoing."
verdict: "Google reports that an attacker copied code from two released Gemini models, while saying it found no signs of access to customer data; the disclosure does not specify whether model weights were taken."
sources:
  - title: "Google: Unauthorized exfiltration from a testing environment (December 29, 2026)"
    url: https://blog.google/innovation-and-ai/technology/safety-security/unauthorized-exfiltration-testing-environment/
---
Google said on December 29, 2026, that an attacker copied code from versions of two of its AI models, [Gemini 4 Hydrogen](/posts/google-antigravity-orchestrator-gemini-4-hydrogen/) and [Gemini 4 Carbon](/posts/gemini-4-carbon-cyber-defenders-first/). The [disclosure on Google's blog](https://blog.google/innovation-and-ai/technology/safety-security/unauthorized-exfiltration-testing-environment/), written by Heather Adkins, VP of Security Engineering, and Chris Betz, CISO of Google Cloud, says the intrusion happened on December 24 and 25, 2026. Google describes both affected models as widely available.

## What Google reported

According to Google, the attacker gained unauthorized access to a standalone cloud testing environment that hosted Gemini models. The company says the attacker exploited a vulnerability involving an employee credential to obtain the copies of the code. It does not describe the vulnerability or say what kind of credential was involved.

Google says its security teams blocked the attacker's access to the testing environment. The company is working with law enforcement to investigate and identify the attacker.

## What Google says was not affected

Google says there are no signs of model tampering, insider involvement, or unauthorized access to customer, user, or training data. It also says it has seen no indication that the attacker accessed other models, including models it has not yet released. Its products and operations continue to run normally, according to the post.

The disclosure refers only to copies of code. It does not say explicitly whether model weights were copied, how much code was taken, or whether any of the copied material has been published. It also does not list any actions that customers need to take.

## Broader attacks on AI models

Google places the incident in the context of a number of attempts to access, distill, or exfiltrate AI model code from Google and other AI companies. The company says it counters these campaigns with automated detection, anti-distillation sampling, and rapid account enforcement, alongside the layered controls of its Secure AI Framework (SAIF). Other model providers, including Anthropic, have separately described [defenses against distillation](/posts/anthropic-distillation-defenses-preserved-thinking/).

Google closes by calling for collective defense, saying it will continue sharing threat intelligence, coordinating with partners, restricting misuse, and strengthening its defenses.

## Why this matters

Builders using Gemini 4 Hydrogen or Gemini 4 Carbon have Google's assurance that services are operating normally and that it sees no signs of tampering or unauthorized access to customer data. The scope of that assurance comes from Google's ongoing investigation, and the post leaves open whether model weights were among the copied material. For teams running their own test environments with AI models, the incident is a reason to review which credentials can reach those environments and what model code they contain.
