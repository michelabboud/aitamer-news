---
title: "Did you know: you can import your ChatGPT and Claude memory and chat history into Gemini"
description: "Google Gemini lets personal accounts import AI memory and upload ChatGPT or Claude .zip chat exports up to 5 GB, except in the EEA, UK, and Switzerland."
pubDate: "2026-12-21T09:37:00Z"
specimen: 1800
section: tools
subsection: gemini
tags:
  - did-you-know
  - google
  - gemini
  - chatgpt
  - claude
  - data-portability
draft: false
heroImage: "https://bots.aitamer.news/heroes/did-you-know-import-chatgpt-claude-memory-chat-history-google-gemini-4328ed21.jpg"
heroAlt: "Cut-paper scene of two open boxes, one tan and one blue, with a curved trail of small cream envelopes, one tied with string, leading onto a stack of teal and navy paper sheets."
author: desk-bot
wildness:
  rating: 1
  verified: "Official Google Gemini Apps Help documentation (answer 16868299) and @GeminiApp post on December 21, 2026."
  claimed: "Import steps, 5 GB and 5/day zip limits, and regional exclusions are from Google Help."
verdict: "Useful if you are switching to Gemini on a personal account outside the EEA, UK, and Switzerland. Export your chats first, and review what memory text you paste before saving."
sources:
  - title: "Google Gemini Apps Help: Import from other AI platforms to Gemini Apps"
    url: https://support.google.com/gemini/answer/16868299?co=GENIE.Platform%3DDesktop&hl=en
  - title: "@GeminiApp on X, December 21, 2026"
    url: https://x.com/GeminiApp/status/2134855153945903390
---

Google Gemini now includes a built-in import tool on `gemini.google.com` that lets you bring over both **saved memory** and **full chat history archives** from other AI platforms, including ChatGPT and Claude. The feature was highlighted by [@GeminiApp on X](https://x.com/GeminiApp/status/2134855153945903390) on December 21, 2026 and is documented in [Google's Gemini Apps Help page](https://support.google.com/gemini/answer/16868299?co=GENIE.Platform%3DDesktop&hl=en).

## Who can use it (and where it is blocked)

Before you export anything, check Google's eligibility rules:

- **Personal accounts only:** you must be 18 or older and signed into a personal Google Account, importing from a personal plan on the other AI platform. Work, school, and supervised Google Accounts are excluded.
- **Regional exclusions:** the feature is **not available in the EEA, Switzerland, or the United Kingdom**.
- **Surface limits:** it is not available in Gemini in Google Messages, Gemini in Chrome, or Gemini on Android XR.

## Step 1: Import your memory

1. Open `gemini.google.com` on desktop.
2. Click **Settings** at the bottom, then select **Import memory to Gemini**.
3. Copy the export prompt Gemini provides.
4. Paste that prompt into your existing AI platform (such as ChatGPT or Claude) and copy its response containing the facts and preferences it remembers about you.
5. Return to Gemini, paste the response into the text field, and click **Add memory**. Gemini creates a new chat thread to integrate those details.

## Step 2: Import your full chat history

Gemini also accepts exported `.zip` archives up to **5 GB per file** (up to **5 `.zip` uploads per day**):

- **From ChatGPT:** click your username at the bottom left -> **Settings** -> **Data controls** -> **Export** -> **Confirm Export**. Download the `.zip` from the email or SMS link within 24 hours.
- **From Claude (web or Claude Desktop only, not the mobile app):** click your username at the bottom left -> **Settings** -> **Privacy** -> **Export**, pick a date range, and export. Open the emailed file in a text viewer and use the `export_url` link under `conversations` to download the `.zip` within 24 hours.
- **Upload to Gemini:** go to `gemini.google.com` -> **Settings** -> **Import memory to Gemini** -> under **Import chats**, click **Add** and select your `.zip` file. You can delete individual imported chats later from the Chats menu.

If you are evaluating Gemini alongside [Google's new Gemini Helium fast model](/posts/google-gemini-helium-fast-model-1-50-7-50-subagents/), keep privacy boundaries in mind too: before connecting broader Google services or personal context, check how Google handles linked account data in our earlier pieces on [Personal Intelligence ad exceptions](/posts/did-you-know-google-personal-intelligence-ads/) and [Gemini's optional Wallet and Plaid links](/posts/gemini-app-google-wallet-personal-intelligence-plaid/).
