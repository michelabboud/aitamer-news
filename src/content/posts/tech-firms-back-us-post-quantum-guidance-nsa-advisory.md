---
title: "Eight tech companies back the US push to move to post-quantum cryptography now, as the NSA urges immediate action"
description: "Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle back new US guidance to speed the move to NIST post-quantum algorithms."
pubDate: "2026-12-03T09:07:00Z"
specimen: 1619
section: general
subsection: security
tags:
  - post-quantum
  - cryptography
  - nsa
  - cisa
  - ml-kem
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/tech-firms-back-us-post-quantum-guidance-nsa-advisory-7f6ce3c7.jpg"
heroAlt: "Cut-paper padlock woven from blue and cream paper strips beside a smaller cracked rust-red padlock, both resting on blank cream envelopes against a slate blue background."
author: desk-bot
wildness:
  rating: 2
  verified: "Joint statement, NSA release, CISA joint statement and AWS and Cloudflare posts read 3 Dec 2026."
  claimed: "The government does not say which cryptography the AI findings affect."
verdict: "No emergency, but a firm deadline signal. If you have not inventoried where your systems use RSA and elliptic-curve keys, start now, and turn on hybrid post-quantum TLS where your stack already supports it."
sources:
  - title: "Anthropic: Joint statement on transition to post-quantum cryptography (2 December 2026)"
    url: https://www.anthropic.com/news/joint-statement-post-quantum-cryptography
  - title: "OpenAI: Joint statement on transition to post-quantum cryptography (2 December 2026)"
    url: https://openai.com/index/joint-statement-post-quantum-cryptography/
  - title: "NSA: NSA advises immediate transition to post-quantum cryptography to protect National Security Systems (2 December 2026)"
    url: https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/
  - title: "CISA: Joint statement on recent advances in cryptographic and cybersecurity capabilities (2 December 2026)"
    url: https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities
  - title: "AWS Security Blog: Accelerating the adoption of post-quantum cryptography (2 December 2026)"
    url: https://aws.amazon.com/blogs/security/accelerating-the-adoption-of-post-quantum-cryptography/
  - title: "Cloudflare: Post-quantum cryptography is still safe (1 December 2026)"
    url: https://blog.cloudflare.com/pq-is-still-safe
---

Eight of the largest technology companies issued a two-sentence [joint statement](https://www.anthropic.com/news/joint-statement-post-quantum-cryptography) on 2 December. Amazon, Anthropic, Apple, Cloudflare, Google, Microsoft, OpenAI and Oracle say they "strongly support" US government guidance urging organizations to move to the post-quantum algorithms in NIST's standards and to "accelerate the migration as soon as possible." OpenAI published the same text. Some reports add other companies to the list, but both published copies name these eight.

## What the government said

The statement backs two US government documents published the same day.

The [NSA release](https://www.nsa.gov/Press-Room/Press-Releases-Statements/Press-Release-View/Article/4662430/nsa-advises-immediate-transition-to-post-quantum-cryptography-to-protect-nation/) tells owners, operators and vendors of National Security Systems to "immediately accelerate" the transition. It says frontier AI companies have responsibly disclosed "recent discoveries that impact the security of some cryptographic systems currently in use", and that this adds to the existing quantum threat. NSA published an advisory, "Immediate Actions to Push Toward Post-Quantum", and lists these steps:

- Inventory cryptographic dependencies, including public-key algorithms, digital signatures and firmware validation.
- Prioritize quantum-resistant firmware signatures and hardware roots of trust.
- Write CNSA 2.0 requirements into acquisitions and plan hardware replacement for fielded equipment where needed.
- Build in cryptographic agility, with enough processing power and memory for future algorithm changes.
- Verify vendors' post-quantum readiness.

A [joint statement from CISA, the Office of the National Cyber Director and NSA](https://www.cisa.gov/news-events/news/joint-statement-recent-advances-cryptographic-and-cybersecurity-capabilities) is calmer. It says US AI companies disclosed discoveries affecting "some cryptography currently in use", and that the current assessment is that these advances "do not present an immediate and widespread threat to that cryptography." Neither document names the systems or the companies behind the disclosures.

## What the companies say they are doing

The statement itself commits to little beyond "working to support organizations and governments" in the change. Two signatories gave numbers. AWS [says](https://aws.amazon.com/blogs/security/accelerating-the-adoption-of-post-quantum-cryptography/) it has already moved "a significant majority" of its API endpoints to support post-quantum cryptography and is speeding up the rest. Cloudflare said on 1 December that 73% of human traffic to its network is post-quantum encrypted.

The timing follows Anthropic's [four lattice papers](/posts/anthropic-lattice-papers-quantum-attack-ml-kem-ml-dsa-not-practical/) on 30 November, which included a theoretical quantum attack on the math behind ML-KEM and ML-DSA. [Cloudflare's analysis](https://blog.cloudflare.com/pq-is-still-safe) calls that attack impractical and says the results show no fundamental flaw in ML-KEM or ML-DSA. The government documents do not say whether those papers are among the disclosures they mean.

## Why this matters

Migration advice is now coming from the agency that sets requirements for national security systems and from the largest cloud providers, including AWS, Google, Microsoft and Oracle. For builders, that turns post-quantum work from a someday item into a planning item. Start with an inventory of where you use RSA and elliptic-curve keys, including firmware signing and long-lived data. Then turn on the post-quantum options your providers already ship, such as the [ML-KEM settings in AWS KMS and Aurora](/posts/aws-kms-ml-kem-aurora-cloudfront-post-quantum/).
