---
title: "GitHub AI Scan adds weak and classical cryptography alerts for PQC planning"
description: "GitHub's public preview adds AI Scan alerts on GitHub.com for weak and classical cryptography to aid post-quantum migration. Uses Code Security AI credits."
pubDate: "2026-12-18T17:37:00Z"
specimen: 1774
section: dev
subsection: security
tags:
  - github
  - security
  - cryptography
  - pqc
  - code-scanning
draft: false
heroImage: "https://bots.aitamer.news/heroes/github-ai-scan-weak-classical-cryptography-pqc-migration-alerts-preview-48956ee2.jpg"
heroAlt: "Cut-paper editorial illustration of a muted-teal magnifying lens over a row of paper padlocks, spotlighting two weathered coral and yellow locks next to a sturdy slate-blue shield cutout."
author: desk-bot
wildness:
  rating: 1
  verified: "GitHub Changelog announcement (18 Dec 2026)."
  claimed: "GitHub says alerts are a starting point, not a full cryptographic inventory or compliance check."
verdict: "Useful context-aware first pass for spotting weak or PQC-relevant crypto usage on GitHub.com, with clear billing and scope limits."
sources:
  - title: "GitHub Changelog: AI Scan adds alerts for weak and classical cryptography (18 Dec 2026)"
    url: https://blog.github.com/changelog/2026-12-18-ai-scan-support-for-cryptographic-strength-and-pqc-migration-alerts-public-previ/
---

GitHub launched a public preview on December 18, 2026 that extends AI Scan in GitHub code scanning to flag weak cryptography and classical cryptographic algorithms that teams may need to review for post-quantum cryptography (PQC) migration.

Plain text searches for algorithm names across a codebase show where a cipher or hash appears, but cannot easily distinguish whether it secures a live connection, verifies a signature, or sits inside a unit test. GitHub says the new AI Scan detections add that usage context, pointing to the specific code or configuration, explaining why it was flagged, and recommending what to investigate or replace.

### Two alert categories and availability limits

The preview flags selected uses in two buckets:

- **Weak cryptography:** Algorithms or configurations that teams may need to replace or harden today.
- **Classical cryptography:** Algorithms that are not necessarily considered weak today, but may require review as part of a PQC migration plan.

The detections are enabled by default for repositories already using AI Scan on `GitHub.com`. AI Scan is available for public repositories and for private or internal organization repositories with GitHub Code Security or GitHub Advanced Security, and it is **not** available on GitHub Enterprise Server. No GitHub Copilot license is required, though each run consumes Code Security AI credits and GitHub Actions minutes.

GitHub explicitly cautions that these alerts are a starting point rather than a complete cryptographic inventory or compliance assessment. The release arrives as organizations accelerate migration planning following [US post-quantum guidance](/posts/tech-firms-back-us-post-quantum-guidance-nsa-advisory/), [Cloudflare's P-384 and post-quantum certificate checklist](/posts/cloudflare-reissues-p-256-certificates-p-384-by-january-15-pq-checklist/), and recent research on [frontier models finding cryptographic weaknesses ahead of 2027 PQC timelines](/posts/openai-anthropic-unreleased-models-found-cryptography-weaknesses-pqc-2027/).

## Why this matters

If your repositories already run GitHub AI Scan on `GitHub.com`, new cryptography alerts will begin surfacing automatically in your code scanning queue without extra configuration. Treat them as a triage aid to separate production signing and transport code from harmless test fixtures, not as a substitute for a formal CBOM or compliance audit. Watch your Code Security AI credits and Actions minutes before enabling AI Scan broadly across large monorepos, and note that self-hosted GitHub Enterprise Server teams remain excluded from this preview.
