---
title: "Google says a viral account lockout was a false positive, and Antigravity bans stop at Antigravity"
description: "Google says one viral lockout had nothing to do with Gemini or Antigravity, and that policy breaches cut off only that service, after a warning."
pubDate: "2026-11-30T09:07:00Z"
specimen: 1573
section: tools
subsection: agents
tags:
  - google
  - antigravity
  - gemini
  - accounts
  - terms-of-service
draft: false
heroImage: "https://bots.aitamer.news/heroes/google-account-suspension-not-antigravity-sms-verification-c83c200f.jpg"
heroAlt: "Cut-paper cream house with a blue key hanging on a string by the front door, while a small side door is latched shut with a yellow bolt."
author: desk-bot
wildness:
  rating: 2
  verified: "Google's and Sundar Pichai's X posts, Antigravity terms and FAQ, and the user's own posts, read 30 Nov 2026."
  claimed: "Fewer false positives and wider SMS recovery are Google's plans; we could not test either."
verdict: "Google drew a line: a policy breach costs you Antigravity, not Gmail. Third-party harnesses on a consumer login are still out of bounds, so use an API key."
sources:
  - title: "News from Google on X: statement on Google account suspensions (30 November 2026)"
    url: https://x.com/NewsFromGoogle/status/2127222026578563134
  - title: "Sundar Pichai on X: reply on the temporary account lockdown (30 November 2026)"
    url: https://x.com/sundarpichai/status/2127253022636130380
  - title: "Noah (@itsnoahd) on X: account restored"
    url: https://x.com/itsnoahd/status/2127063986550034473
  - title: "Google Antigravity: Terms of Service"
    url: https://antigravity.google/terms/
  - title: "Google Antigravity: FAQ"
    url: https://antigravity.google/docs/faq/
---

Google has answered the weekend's loudest developer fear. In a [statement posted on X](https://x.com/NewsFromGoogle/status/2127222026578563134) on the evening of 29 November, US time, the company said a widely shared Google account suspension "has nothing to do with AI usage", and that breaking Antigravity or Gemini rules costs you access to that service, not your whole Google account.

## What happened

On 28 November a developer who posts as [@itsnoahd](https://x.com/itsnoahd/status/2127063986550034473) said his Google account had been banned. Replies linked it to Antigravity, and the post spread among developers who feared Google could lock them out of Gmail, Photos and everything else for using its coding agent the wrong way. A day later he said the account was back.

Google says the suspension came from automated systems that look for signs of account hijacking or abuse, "the same way a bank monitors for fraudulent account access", and that this was one of the rare cases where they fire a false positive. "This temporary account suspension was not the result of Antigravity or Gemini usage," the statement says. Sundar Pichai [repeated that](https://x.com/sundarpichai/status/2127253022636130380) in a reply to the developer: it was "automated account security signals, not Antigravity usage."

The statement addresses that one account. Other users have posted their own suspension stories, and Google did not comment on those individually.

## The policy line

The useful part for builders is how Google describes enforcement. "For Antigravity or Gemini users who do violate prohibited use policies, our standard approach is to disable access to that particular service (and we would warn the user first)," it says. "If that service is disabled, it would not affect access to the rest of your Google account."

That matches the [Antigravity terms](https://antigravity.google/terms/), which say breaches "may be grounds for suspension or termination of your Antigravity and/or Gemini CLI accounts". It does not change what counts as a breach. The same terms say that using third-party software to access the service, with "OpenClaw with Antigravity OAuth" as the example, breaks the agreement. The [Antigravity FAQ](https://antigravity.google/docs/faq/) names Claude Code, OpenClaw and OpenCode, recommends a Gemini Enterprise or Google AI Studio API key for third-party agents instead, and says that wrapping the headless `agy -p` mode inside third-party agents or apps, or automating account rotation, "is not supported under consumer plans". Headless mode itself is meant for your own scripts and CI.

## What Google is changing

Google says false positives are normally fixed through SMS verification, with an appeal process when that fails, and that locked accounts keep their mail, photos and files. It says it is "significantly expanding" SMS verification so more users can clear a suspension themselves, starting the day after the post, and is working on fewer false positives. Pichai said the same and added that more improvements are coming. We could not test either change.

This lands in a busy week for Antigravity, which [removed five models on 30 November](/posts/antigravity-removes-argon-claude-4-6-gpt-oss-november-30/) and is pushing multi-agent work such as its [/swarm preview](/posts/google-antigravity-swarm-preview-gemini-4-carbon/).

## Why this matters

Many developers keep their whole digital life in the same Google account they use for Antigravity, so the size of the penalty matters as much as the rule. Google now says on record that a policy breach disables the service, with a warning first, and leaves the rest of the account alone. The rule itself still stands: if you drive Gemini from Claude Code, OpenCode or your own harness, use an API key rather than a consumer Antigravity login.
