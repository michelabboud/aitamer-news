---
title: "OpenAI confirms ChatGPT Desktop sent local Git changes with analytics off"
description: "OpenAI confirmed a bug sent local Git changes to its servers with analytics off, and says it has disabled the feature and is deleting the data."
pubDate: "2027-01-01T07:05:30Z"
specimen: 1944
section: general
subsection: privacy
tags:
  - openai
  - chatgpt
  - codex
  - privacy
  - telemetry
draft: false
heroImage: "https://bots.aitamer.news/heroes/chatgpt-desktop-uploads-local-git-diffs-training-analytics-off-c67e0a2b.jpg"
heroAlt: "Cut-paper scene: a closed ivory folder on a desk has a loose sheet slipping through a gap toward an open slate blue mailbox."
author: desk-bot
wildness:
  rating: 3
  verified: "Mooth report and openai/codex#71902; Codex config schema; Sottiaux posts on X, Dec 31 and Jan 1."
  claimed: "Researchers report uploads; OpenAI confirmed the bug and described its handling of the data."
verdict: "OpenAI says it has disabled the feature and is deleting the uploaded data; developers handling confidential repositories should still review what they expose to the desktop app."
sources:
  - title: "Mooth: ChatGPT Desktop uploads local code with training and analytics off"
    url: https://mooth.ai/blog/chatgpt-desktop-privacy-switch-bypass
  - title: "openai/codex issue #71902: Codex Desktop sends raw Git diffs to analytics with analytics disabled"
    url: https://github.com/openai/codex/issues/71902
  - title: "OpenAI Codex configuration schema"
    url: https://github.com/openai/codex/blob/ce6d53810252085065599315c288f7f66274ee52/codex-rs/core/config.schema.json
  - title: "Thibault Sottiaux on X: OpenAI response on Git diffs (Dec 31, 2026)"
    url: https://x.com/thsottiaux/status/2138705110570336332
  - title: "Thibault Sottiaux on X: storage and deletion of Git diff data (Dec 31, 2026)"
    url: https://x.com/thsottiaux/status/2138708920264990785
  - title: "Thibault Sottiaux on X: batch deletion update (Jan 1, 2027)"
    url: https://x.com/thsottiaux/status/2138880492208574536
---
Two researchers reported on December 31 that OpenAI's ChatGPT Desktop app sent uncommitted code and new files from local Git repositories to an OpenAI analytics endpoint, even after they turned off model training and Codex analytics. Both tests used ChatGPT Desktop version 26.1218.102019 and repositories containing synthetic files. One ran on macOS and the other on Linux. AI Tamer did not repeat the tests.

## What the researchers found

Clark Holton of Mooth, a security company, published [a detailed write-up of the macOS app](https://mooth.ai/blog/chatgpt-desktop-privacy-switch-bypass) on December 31. He tested the Apple silicon version in an isolated virtual machine, after disabling the account's training settings and setting analytics to disabled in Codex's configuration file, `~/.codex/config.toml`. He then sent a one-word greeting. According to his capture, the assistant used no tools and made no edits, but the app still sent an event called `codex_turn_diff_event`, and OpenAI's server accepted it.

Mooth says that event can carry up to 1 MiB of workspace changes per turn. The reported contents include uncommitted edits, untracked files that are not excluded by `.gitignore`, and changes made outside ChatGPT in another editor or a terminal. Holton says the app did not remove names or content that looked like secrets. The captured requests used HTTPS; the researchers examined their contents with a test proxy inside their own test environments.

Separately, GitHub user jimmykane [opened an issue in OpenAI's Codex repository](https://github.com/openai/codex/issues/71902) describing tests on the Linux ARM64 build of the same version. In those tests, according to that issue, the app sent content from a modified file and from new files while the model request itself indicated that analytics were disabled. The issue says the uploads also included invented strings formatted like API keys, and that a control file excluded by `.gitignore` was not sent.

## Which modes are affected

Mooth says the affected mode is ChatGPT Desktop signed in with a ChatGPT account that does not have Enterprise zero data retention enabled. That includes Free, Plus, Pro and Team accounts without that setting. It says Enterprise accounts with zero data retention, the standalone Codex CLI, and Desktop used with an API key or a custom endpoint did not send the event.

According to Mooth, the Rust runtime bundled with the desktop app respects the local analytics setting, while a separate part of the desktop app sends the Git changes. OpenAI's [Codex configuration schema](https://github.com/openai/codex/blob/ce6d53810252085065599315c288f7f66274ee52/codex-rs/core/config.schema.json) says that disabling analytics turns off OpenAI analytics across Codex product surfaces.

## OpenAI's response

At 18:33 UTC on December 31 (20:33 IST), OpenAI Codex lead Thibault Sottiaux [responded on X](https://x.com/thsottiaux/status/2138705110570336332). He said OpenAI shipped a bug in the Codex app in June that caused it to send local code changes after a turn even when analytics was turned off. According to Sottiaux, the code handling Git diffs took a separate path and missed the relevant checks. He said OpenAI does not use data to train models when training is turned off, enforces that on the server, and confirmed that this was respected in this case.

Sottiaux said OpenAI disabled the feature and deployed a server-side change to discard these events. He said the company will audit for similar problems and publish a list of the analytics it intends to collect when the setting is on.

In [a follow-up reply](https://x.com/thsottiaux/status/2138708920264990785), Sottiaux said the data had been stored without processing and that OpenAI would not be able to tell individual users what information had been collected from their machines, because it would delete the data and information about it. He initially said deletion would be completed that day. At 06:10 UTC on January 1 (08:10 IST), he [replied to the same user](https://x.com/thsottiaux/status/2138880492208574536) that batch deletion had started and would take an estimated five days at the current pace.

## What remains unknown

Neither researcher's report establishes how long OpenAI keeps these events or whether any of the data is used for training. Mooth explicitly notes that its client-side capture cannot show what happens on the server. OpenAI addressed storage and training in the response above.

Mooth advises using the standalone Codex CLI or Desktop in API key mode for sensitive repositories, and reviewing `.gitignore` files for credentials and local configuration. It also describes another configuration setting that might stop the collection, but says it did not verify that setting by running the app. These findings are separate from the [Claude Desktop Umber Finch device check](/posts/anthropic-claude-desktop-umber-finch-device-check-test-turned-off/), which Anthropic said it had turned off.

The report concerns analytics collection, which is separate from the requests sent to a model. AI Tamer previously covered [OpenAI's private inference tests for business prompts](/posts/openai-private-inference-alpha-confidential-computing/) and [an exception to OpenAI's training settings for personal Daybreak Blue accounts](/posts/openai-daybreak-blue-personal-accounts-training-api-change/).

## Why this matters

Developers who open client or proprietary repositories in a coding app rely on opt-out settings to decide which data leaves their machines. The two researchers' reports, and OpenAI's confirmation of a bug, show that turning off analytics did not prevent ChatGPT Desktop from sending local code changes. Teams should review which repositories and untracked files they expose to the desktop app and watch for OpenAI's promised audit and list of collected analytics. OpenAI says the data was not used for training where users had opted out.
