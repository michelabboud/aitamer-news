---
title: "MiniMax opens a limited beta of its Internal Model, keeping the cyber and cryptanalysis skills it cut from public M4"
description: "MiniMax says public M4 has weakened cyber abilities, while its Internal Model keeps them and now opens to vetted institutions and researchers in a small beta."
pubDate: "2026-12-12T16:07:00Z"
specimen: 1708
section: devops
subsection: security
tags:
  - minimax
  - minimax-m4
  - cryptanalysis
  - ai-security
  - model-access
  - chinese-ai-labs
draft: false
heroImage: "https://bots.aitamer.news/heroes/minimax-internal-model-mim-limited-beta-cryptanalysis-m4-cyber-attenuated-4ca4a2c8.jpg"
heroAlt: "Cut-paper scene: an ornate brass key on a cushion inside a glass case with its door ajar, and a plain filed-down key, a file and shavings on the counter in front."
author: desk-bot
wildness:
  rating: 3
  verified: "MiniMax's 11 Dec beta notice, M4 launch post and 20 Nov cryptanalysis post, read 12 Dec."
  claimed: "All cryptanalysis results are MiniMax's own; no outside check is published yet."
verdict: "Treat public M4 as a general model with its cyber edge filed down on purpose. The strongest MiniMax model is now a gated beta, and the M4 weights are still not out."
sources:
  - title: "MiniMax: MiniMax Internal Model (MIM) opens a small-scale beta (11 December 2026, Chinese)"
    url: https://www.minimax.cn/news/mim
  - title: "MiniMax: MiniMax M4 launch post"
    url: https://www.minimax.io/blog/m4
  - title: "MiniMax Research: Practical cryptanalysis with MiniMax's latest Internal Model (20 November 2026)"
    url: https://www.minimax.io/blog/practical-cryptanalysis-with-minimaxs-latest-internal-model
  - title: "MiniMax-AI/Research on GitHub (technical reports and proof-of-concept code)"
    url: https://github.com/MiniMax-AI/Research
  - title: "MiniMaxAI on Hugging Face (model list, read 12 December 2026)"
    url: https://huggingface.co/MiniMaxAI
---

MiniMax now runs two versions of its newest model on purpose. On 11 December the Shanghai lab posted a [notice in Chinese](https://www.minimax.cn/news/mim) saying the public M4 has some frontier abilities restricted, while an internal model keeps them, and that this internal model is now open to a small beta for trusted institutions, companies and researchers.

## What MiniMax announced

The notice says that while building M4, the team saw abilities in some research areas that went beyond its own expectations, and it points to the cryptography work it had already disclosed. Its answer is a tiered release. In our translation: "When a model's frontier capabilities exceed our own understanding, we must analyse and protect against them," but those abilities "should not simply be sealed away" and should go to professional research institutions.

So the public M4 release limits some abilities "at the source" to prevent misuse, and the MiniMax Internal Model, or MIM, keeps the strongest abilities in some fields. MiniMax says it will keep updating MIM and its safeguards during the beta. The notice links application pages for companies and for individuals on MiniMax's China platform. It does not list prices, quotas or how applicants are vetted.

## What the M4 launch post already said

This was flagged at launch. The [M4 post](https://www.minimax.io/blog/m4) lists three things MiniMax saw during development: breaking several peer-reviewed cryptographic schemes that had no published attacks, finding many unknown high-severity bugs in production open-source code, and chaining bugs to escape sandboxes, gain host privileges and attack the company's own infrastructure. MiniMax says it hardened its systems in response, weakened some cybersecurity abilities in the public general-purpose model, and will offer a separate Cyber edition to compliant security research institutions.

The same post promises the M4 weights after internal and third-party safety checks, which it hoped to finish "within the next few weeks." As of 12 December, the newest models on [MiniMax's Hugging Face page](https://huggingface.co/MiniMaxAI) are from November, and none is M4. We covered the [M4 launch](/posts/minimax-m4-flagship-api-m-plan-weights-to-follow/) when it went live with the weights still pending.

## The cryptanalysis claims

MiniMax's [research post](https://www.minimax.io/blog/practical-cryptanalysis-with-minimaxs-latest-internal-model) from 20 November describes MIM's results in detail. The headline figures, all MiniMax's own:

- On the TII McEliece challenges, it says MIM recovered secret keys for 94 instances, 55 of them previously unsolved.
- It reports practical breaks of old NIST competition candidates, such as collisions for two SHA-3 candidates and practical attacks on two post-quantum candidates, plus more than a dozen unreported bugs in reference code.
- It reports a forgery attack on COLM, a CAESAR competition winner, and key recovery on a post-quantum signature scheme from ASIACRYPT 2025.

MiniMax stresses that the work covers academic designs, past candidates and public challenge parameters, and "does not affect deployed cryptographic standards." It says it told the scheme authors in advance and published technical reports and proof-of-concept code in its [Research repository](https://github.com/MiniMax-AI/Research). The English post invites researchers to apply for test access by email.

## The wider pattern

MiniMax is not alone in pulling back here. Anthropic has [banned using Claude to build new attacks on widely used cryptography](/posts/anthropic-usage-policy-bans-claude-for-new-cryptographic-attacks/), and Reuters reported that the [NSA is weighing limits on AI cryptography research](/posts/nsa-weighs-limits-on-ai-cryptography-research-reuters/). MiniMax's version is to keep the ability, but behind an application form.

## Why this matters

If you were planning security work on M4, the public model is the one MiniMax says it weakened for cyber tasks, so do not size a project from the launch post's examples. The stronger model is a gated beta with no published terms, and a separate Cyber edition is promised for vetted institutions only. Self-hosting is not an option yet either: the M4 weights are still not on Hugging Face.
