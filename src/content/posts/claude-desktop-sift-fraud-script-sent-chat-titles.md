---
title: "Claude Desktop's Sift fraud script sent a private chat title, a user's cache files show"
description: "Cache files from Claude Desktop show Anthropic's fraud vendor Sift receiving a chat title, chat URL and account IDs. Message text was not included."
pubDate: "2026-12-31T17:07:00Z"
specimen: 1940
updatedDate: "2027-01-01T07:05:00Z"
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
heroImage: "https://bots.aitamer.news/heroes/claude-desktop-sift-fraud-script-sent-chat-titles-9ddffbdd.jpg"
heroAlt: "Cut-paper scene: a blank ivory tag on a rust-red thread trails from a slate blue laptop, whose screen shows a closed envelope, toward a small sand-colored mailbox."
author: desk-bot
wildness:
  rating: 2
  verified: "Bellamy's raw cache files (hashes and contents checked by us) and Sulat's own script test, Dec 31."
  claimed: "Bellamy's 'hundreds of requests' is his account; one beacon is public; Anthropic is silent on Sift."
verdict: "One published request shows a Claude chat title reaching Sift; how often this happens, and why titles are not filtered, is still unexplained."
sources:
  - title: "David Bellamy on X: Sift received Claude chat titles (Dec 31, 2026)"
    url: https://x.com/DavidRBellamy/status/2138458339247833340
  - title: "David Bellamy: claude-sift-beacon-evidence (raw Claude Desktop cache files)"
    url: https://github.com/DavidBellamy/claude-sift-beacon-evidence
  - title: "Sulat: Claude sent a private chat title to Sift, a fraud detection firm (Dec 31, 2026)"
    url: https://news.sulat.com/2026/12/31/claude-chat-titles-sift/
  - title: "DailyAI: Anthropic's trust problem, two more Claude checks and a refund row (Dec 30, 2026)"
    url: https://dailyai.com/2026/12/anthropic-trust-problem-claude-sift-glistening-summit-refund/
  - title: "CourtListener: Boswell v. Anthropic, PBC, 3:26-cv-17205 (N.D. Cal.)"
    url: https://www.courtlistener.com/docket/75590402/boswell-v-anthropic-pbc/
  - title: "Claude Help Center: Chat titles and location data erroneously shared with our fraud prevention provider"
    url: https://support.claude.com/en/articles/19350237-chat-titles-and-location-data-erroneously-shared-with-our-fraud-prevention-provider
  - title: "X: @AnthropicAI, Rahul Patil on privacy incidents (Jan 1, 2027)"
    url: https://x.com/AnthropicAI/status/2138823724597948788
---
On December 31, AI research scientist David Bellamy [posted on X](https://x.com/DavidRBellamy/status/2138458339247833340) that Claude Desktop on his Mac had sent the titles of his private conversations to Sift, a US fraud detection company, through an address on Anthropic's own domain. A few hours later he published two raw cache files from the app in a [GitHub repository](https://github.com/DavidBellamy/claude-sift-beacon-evidence) so that others could check the claim.

This is a different mechanism from Umber Finch, the device check that Anthropic switched off in December. [Our earlier report](/posts/anthropic-claude-desktop-umber-finch-device-check-test-turned-off/) covers that test, Anthropic's explanation and the class action filed over it.

## What the cache files show

We downloaded both files and confirmed that their SHA-256 hashes match the ones Bellamy published. The first file records a request from the app to `s-cdn.anthropic.com/images/497750.gif` on September 11, 2026. The request address carries a `t` parameter holding the chat's title, which in this case describes a personal health question, along with the chat's web address and account and session identifiers. The server answered with HTTP 200, and the TLS certificate saved in the same file belongs to Sift Science, Inc. The file also names a `hexagon-cdn.com` host.

Bellamy's write-up says the beacon also carried about 75 browser and hardware fingerprint values, and that the second file is a cached copy of Sift's script, served from the same Anthropic address and bundling the FingerprintJS2 library. The message text of the conversation was not in the request, and Bellamy says so too. He says he chose this file for illustration and that it is not the most sensitive data of his that went to Sift; only this one beacon file is public.

## An independent test

JP Caparas of [Sulat](https://news.sulat.com/2026/12/31/claude-chat-titles-sift/) checked the file field by field and then ran Sift's script against a test page with a made-up chat title. The script sent the title and did not send any messages. According to Sulat, Claude gives Sift's script a list of things to remove from web addresses, including search words and prompts, but nothing removes the page title. When Caparas set the page title to plain "Claude" before the script ran, that is all it sent.

Sulat also disputes part of Bellamy's framing. It found that nothing separate is installed: the script loads with Claude's web page inside the desktop app, and the app caches it like any other page resource. The address uses Anthropic's domain but leads to Sift's server.

## What Anthropic has disclosed

Bellamy and Sulat both say Sift appears on Anthropic's published subprocessor list for fraud and abuse detection. Sulat found that Anthropic's privacy policy and cookie table do not name Sift or say that chat titles go to it, and that Sift's own privacy notice lists page title and URL among the data it collects. [DailyAI reported](https://dailyai.com/2026/12/anthropic-trust-problem-claude-sift-glistening-summit-refund/) on December 30 that a privacy audit by Kaamel had spotted the Sift script in the Mac app in October.

We found no public statement from Anthropic about Sift or chat titles. Anthropic's statement that the Umber Finch test "did not read your chats" covers only that test. The [proposed class action](https://www.courtlistener.com/docket/75590402/boswell-v-anthropic-pbc/) filed against Anthropic on December 30 is about Umber Finch; its complaint does not mention Sift.

## What you can do now

- Rename sensitive chats to neutral titles. Sulat notes that this limits what is sent the next time the page loads, but it cannot recall titles already sent.
- On a Mac, Bellamy's repository includes a command that searches your own Claude Desktop cache for these requests. Remove the account and session identifiers before sharing any output.
- If you manage Claude accounts for a team, assume chat titles may name clients, projects or people, and raise the question of Sift with Anthropic and your privacy team.

## Why this matters

A chat title is generated from the conversation, so it can reveal the subject of a private question even when the message text stays put. The evidence shows a title reaching Sift in at least one request from Claude Desktop, while Anthropic's public disclosures name Sift only as a subprocessor and say nothing about titles. Builders who put client or health details into Claude chats should treat titles as data that may leave Anthropic until the company explains what Sift receives and keeps. As with [hf-xet's transfer telemetry](/posts/hf-xet-1-7-telemetry/) and [Cequence's report on Meta's Muse](/posts/meta-muse-undeclared-agent-cequence-fingerprint/), the useful question is what the client actually sends.

## Update, 1 January 2027: Anthropic confirms sharing titles and some location data with Sift

Anthropic has published a [Help Center article](https://support.claude.com/en/articles/19350237-chat-titles-and-location-data-erroneously-shared-with-our-fraud-prevention-provider) saying it unintentionally sent chat, project and artifact titles to Sift, and in some limited cases shared mobile location data. The article says chat titles can quote prompts word for word. Anthropic says full conversations were not shared, and that Sift assured it that it does not use the title data to train its models.

The affected products include Claude on the web and Claude Desktop on all plans from June 2024 to December 2026, as well as Claude Code on the web, Claude Code on Claude Desktop and Claude Duet for shorter periods. Anthropic also says page addresses sent to Sift may have contained pre-filled prompts or Console search text, while API requests and responses were not shared. If a user had given the Claude mobile app location access, Sift may have collected the device's location on apps released between September 2025 and July 2026.

Anthropic says it is fixing the issue for all users and that Sift is working with it to delete the relevant data. It asks iOS and Android users to make sure their app is version 1.260709 or later, and asks users of Claude or Claude Duet on the web or Claude Desktop to refresh open tabs and restart Claude Desktop. It says the investigation is continuing.

At 02:24 UTC on January 1 (04:24 IST), the official Anthropic account [posted an apology](https://x.com/AnthropicAI/status/2138823724597948788) from Rahul Patil, who said he leads engineering at Anthropic. Addressing both the Sift incident and the [Umber Finch test](/posts/anthropic-claude-desktop-umber-finch-device-check-test-turned-off/), he said the company had been too slow to communicate. He promised to publish privacy principles, audit vendor relationships and the company's own data collection, and increase staffing and infrastructure for this work.
