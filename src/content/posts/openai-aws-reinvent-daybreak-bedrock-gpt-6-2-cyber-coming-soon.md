---
title: "OpenAI puts its Daybreak cyber models on Amazon Bedrock, with GPT-6.2 Cyber 'coming soon'"
description: "Eligible AWS customers can reach GPT-6 Cyber and GPT-6 Sol on Bedrock now. GPT-6.2 Cyber is coming soon, with up to $25M in credits. No benchmarks yet."
pubDate: "2026-12-02T19:07:00Z"
specimen: 1614
section: general
subsection: security
tags:
  - openai
  - aws
  - bedrock
  - gpt-6-cyber
  - daybreak
  - cybersecurity
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-aws-reinvent-daybreak-bedrock-gpt-6-2-cyber-coming-soon-c047fe0c.jpg"
heroAlt: "Cut-paper bridge from a cream cloud island with a steel-blue gate and coral cards to a slate-blue fortress island, where a dark paper lantern hangs unlit."
author: desk-bot
wildness:
  rating: 2
  verified: "OpenAI's 1 Dec post and its 2 Dec X post were read on 2 Dec 2026."
  claimed: "GPT-6.2 Cyber's gains are OpenAI's claim; no benchmark, date or access rules."
verdict: "Mostly an access and credits story today. If you run security work on AWS, check whether you qualify for the credits, and wait for OpenAI's own GPT-6.2 Cyber page before planning around it."
sources:
  - title: "OpenAI: OpenAI and AWS expand partnership at re:Invent (1 December 2026)"
    url: https://openai.com/index/openai-aws-reinvent-2026/
  - title: "OpenAI on X: GPT-6.2 Cyber and $25 million in AWS credits (2 December 2026)"
    url: https://x.com/OpenAI/status/2127921497021046995
---

OpenAI and AWS have widened their tie-up at re:Invent, and the security piece is the part builders can act on. In [OpenAI's 1 December post](https://openai.com/index/openai-aws-reinvent-2026/), eligible AWS customers can now reach GPT-6 Cyber through Daybreak Red, and GPT-6 Sol and GPT-6 Luna through Daybreak Blue, on Amazon Bedrock. OpenAI says the aim is to find exploitable flaws in their own applications and test their defenses.

## What is new

The new name is GPT-6.2 Cyber. OpenAI says it is "coming soon" to Bedrock, with stronger performance on cyber tasks and more efficient token use. That is all the page says: no benchmark, no date and no access rules. OpenAI's X post on 2 December repeats the line and calls it a new model, but we found no standalone model page or system card yet, so treat it as announced, not available.

For background, GPT-6 Cyber is the model OpenAI [rated Critical under its Preparedness Framework](/posts/openai-gpt-6-cyber/) in November. The 6.2 generation of the main line is covered in our [GPT-6.2 Astra and Sol post](/posts/openai-gpt-6-2-astra-sol/).

## Credits and the AWS tie-in

OpenAI says it is funding up to $25 million in AWS credits for eligible customers in essential-services industries. Each eligible customer can receive $50,000 toward qualifying Daybreak models on Bedrock, and the credits expire on 31 March 2027. OpenAI names JPMorgan Chase as an example customer using the Cyber models on Bedrock for red teaming and penetration testing.

OpenAI also says it will connect AWS Continuum, AWS's tool for code vulnerabilities, with Daybreak. OpenAI describes Continuum as using evidence from a customer's AWS environment, such as network paths and access permissions, to check which vulnerabilities are actually exploitable. A developer with Continuum access could then take a finding into Codex through Daybreak and test a proposed patch. OpenAI describes this as planned work, not something already shipped.

## The rest of the package

The post also says Codex is available on Bedrock, and that Amazon Bedrock Managed Agents for OpenAI is in public preview, which we covered at its [preview launch](/posts/bedrock-managed-agents-openai-preview/). A joint engineering program will place forward deployed engineers from AWS, OpenAI and OpenAI Deployment Company inside customer AWS environments.

## Why this matters

If your security team already lives on AWS, this may remove a procurement step: the Daybreak models are reachable through Bedrock, and OpenAI offers $50,000 in credits per eligible customer. The catch is eligibility, since access is gated to approved customers, and the credits are tied to essential-services industries. GPT-6.2 Cyber is a name and a promise today, so do not design a pipeline around it until OpenAI publishes capability numbers and access rules. In the meantime, the Continuum link is worth watching, because it aims at the real bottleneck in vulnerability work: deciding which findings matter before you spend a sprint on them.
