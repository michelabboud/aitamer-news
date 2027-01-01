---
title: "Anthropic says Claude Desktop's hidden Umber Finch device check was an anti-abuse test and is now off"
description: "Researchers found an encrypted Umber Finch device check in Claude Desktop. Anthropic says it was a test on some accounts to catch resellers and is now off."
pubDate: "2026-12-28T07:37:00Z"
specimen: 1902
updatedDate: "2026-12-31T15:04:00Z"
section: general
subsection: privacy
tags:
  - anthropic
  - claude
  - claude-desktop
  - privacy
  - device-fingerprinting
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-claude-desktop-umber-finch-device-check-test-turned-off-8af1fc19.jpg"
heroAlt: "Cut-paper scene: a small teal folded paper bird peeks from under the lid of a closed slate blue laptop, its wing touching a rust-red thread that leads to a plain switch flipped off, with an ivory magnifying glass on the cream desk."
author: desk-bot
wildness:
  rating: 2
  verified: "LiteLoaderCC report, Addy Osmani's X replies, and Claude Help Center article read Dec 29."
  claimed: "What the server stored or did with reports is unknown; the 136 fields come from an offline test run."
verdict: "Anthropic says the test reached fewer than 10% of personal accounts on Claude Desktop and is off, and that it is deleting the collected data."
sources:
  - title: "Addy Osmani on X: Umber Finch was a test on some Claude Desktop accounts and has been turned off (Dec 27, 2026)"
    url: https://x.com/addyosmani/status/2137276318526148657
  - title: "Addy Osmani on X: follow-up reply (Dec 28, 2026)"
    url: https://x.com/addyosmani/status/2137377593381032216
  - title: "LiteLoaderCC: Claude desktop device check umber-finch analysis report (Chinese, Dec 25, 2026)"
    url: https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md
  - title: "Claude Help Center: Removing a fraud prevention test from Claude"
    url: https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude
  - title: "CourtListener: Boswell v. Anthropic, PBC, 3:26-cv-17205 (N.D. Cal., filed Dec 30, 2026)"
    url: https://www.courtlistener.com/docket/75590402/boswell-v-anthropic-pbc/
  - title: "Hall Attorneys: Boswell et al. v. Anthropic, PBC class action complaint (ECF No. 1)"
    url: https://www.hallattorneys.com/dockets/anthropic
---

Developers who took apart Claude Desktop for Windows found an encrypted device-check module inside it called Umber Finch. On December 27, Addy Osmani, who works on Claude Code at Anthropic, [said on X](https://x.com/addyosmani/status/2137276318526148657) that it "was a test on some Claude Desktop accounts to help us catch account farms and people who resell access to Claude, which is against our policy." He added: "It didn't read your chats and we've turned off the test. We'll share more about how it works if we decide to make this part of our abuse prevention."

## What the researchers found

The [LiteLoaderCC project published its analysis](https://github.com/LiteLoaderCC/LiteloaderCC/blob/main/docs/device-check-umber-finch-conclusions.md) on December 25, in Chinese. According to that report:

- The check lives in an encrypted file, `resources/umber-finch.bin`, which is decrypted with a key that Anthropic's server sends after sign-in. The decrypted payload is a WebAssembly module.
- It runs only when you are signed in with a first-party Claude account. Third-party setups that route Claude through other providers do not trigger it. It is also gated by a remote switch and by account or organization conditions, and the researchers found no setting that lets a user turn it off.
- In one real capture on Windows version 20.3155.1, the server's response listed 26 check items, and the app then submitted a report that included 20 plain fields plus an encrypted block.
- In a separate offline run of the decrypted module, it made 153 native system queries and produced a report with 136 fields. The researchers say this run shows what the module can query; it does not show what a real Claude session reported.

The categories the report lists include machine identifiers such as the Windows MachineGuid and TPM public keys, CPU, GPU, disk and firmware details, Defender, Secure Boot and BitLocker state, signs of debuggers, virtual machines and hooking tools, proxy software, hosts file changes, and a five-second count of keyboard and mouse activity. The researchers say they still do not know how the server uses or stores the results.

## What Anthropic has and has not said

Osmani's reply is the only Anthropic statement we found. It confirms the test, its purpose and that it has been turned off. It leaves open which checks ran on real machines, how many accounts were included, and how long the test ran. In a [follow-up reply](https://x.com/addyosmani/status/2137377593381032216) early on December 28 (UTC), he wrote that he "was not involved in the set of changes here being made, but did push for them to be turned off as soon as I learned about them today," and that he had "asked that we hold a higher bar in the future."

The finding spread widely on X and reached the Hacker News front page, where one widely upvoted headline called the module a trojan. The researchers' report describes something narrower: a device check shipped by Anthropic itself, built to inspect the machine's configuration.

## Why this matters

If you run Claude Desktop signed in with a personal or team Claude account, this is a reminder that the app can inspect the machine it runs on when Anthropic's server asks it to, although Anthropic says this particular test is off. The researchers found no user-facing switch for the check, so for now the only signal about its status is Anthropic's own word, and Osmani said the company will share more only if it adopts the check for abuse prevention. Teams that manage developer machines may want to watch for that follow-up. Other client-side collection has come with clearer disclosure: [Hugging Face documented what its hf-xet client sends after each transfer](/posts/hf-xet-1-7-telemetry/). Undeclared behavior by an AI product has drawn scrutiny before, as when [Cequence reported that Meta's Muse did not identify itself as an AI agent](/posts/meta-muse-undeclared-agent-cequence-fingerprint/).

## Update, 29 December 2026: Anthropic explains the test and how to remove its code

In a [Claude Help Center article](https://support.claude.com/en/articles/19289096-removing-a-fraud-prevention-test-from-claude), Anthropic says the fraud prevention test ran in Claude Desktop from December 15 to 27 and reached fewer than 10% of Free, Pro, Max and Ultra accounts using the app. It says the test never ran on Team or Enterprise plans, API accounts, or Claude Code in the terminal, but a personal account used on a work device may have been included.

Anthropic says the collected details varied by device and included device identifiers, hardware information, system and security settings, network and region settings, whether a computer was accessed remotely or managed by an employer or school, and whether certain tools were present. It says device identifiers were hashed before the report was sent, except for a public key its app created, which it hashed before storing. The company says it did not read chats, documents, or anything users typed.

The company says it is deleting the data collected during the test, except in limited circumstances where it is legally required to keep it. It also acknowledges that the added code was broader than the test required and could have allowed access to data it did not collect. Anthropic says it will find ways to be more transparent when conducting similar tests in the future.

To remove the inactive code, Anthropic tells users to update Claude Desktop to the latest version. It names version 20.3155.2 on the stable channel, 20.9373.0 or higher on the latest channel, and 19.39161.8 or higher on the staggered channel. The app updates automatically unless the user is on Linux or an organization manages updates.

Anthropic adds that its iOS and Android apps included code related to a similar test, which is also turned off, and that it is deleting the associated data. Upcoming mobile updates will remove that code. Finally, it says that finding a file named Umber Finch does not mean the device check ran or that any data was collected: Claude Desktop created the file when it asked Anthropic's servers for permission, before collecting anything.

## Update, 31 December 2026: a proposed class action has been filed

On December 30, two Claude Desktop users, Ryan Boswell and James Downey, filed a proposed class action against Anthropic in the US District Court for the Northern District of California, San Francisco Division. The case is [Boswell v. Anthropic, PBC, No. 3:26-cv-17205](https://www.courtlistener.com/docket/75590402/boswell-v-anthropic-pbc/), and the plaintiffs are represented by Cutter Law and Hall Attorneys, which published [the 56-page complaint](https://www.hallattorneys.com/dockets/anthropic).

The complaint alleges that Anthropic installed Umber Finch through routine Claude Desktop updates and used it to inspect selected customers' computers without asking them. It brings 11 claims under California, Texas and Michigan law, including intrusion upon seclusion, invasion of privacy under the California Constitution, California's Comprehensive Computer Data Access and Fraud Act, fraudulent concealment and unfair competition. It asks the court to certify classes and award damages and restitution, and it demands a jury trial.

These are allegations only. The court has made no findings and no class has been certified. We found no public response from Anthropic to the lawsuit. The complaint concerns the Umber Finch test; it does not mention Sift, the separate fraud detection script that users have since reported in the app.
