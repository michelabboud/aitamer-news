---
title: "Meta launches Muse Network and Shared Spaces for agent-to-agent collaboration"
description: "Meta's Muse Network lets personal Muse AI agents coordinate calendars and plans over encrypted channels, with WhatsApp support and collaborative Shared Spaces."
pubDate: "2026-12-22T07:34:14Z"
specimen: 1807
section: tools
subsection: assistants
tags:
  - meta
  - muse
  - muse-network
  - multi-agent
  - personal-ai
  - whatsapp
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-muse-network-shared-spaces-agent-to-agent-collaboration-3238b9a4.jpg"
heroAlt: "Cut-paper scene of two small blue figures on opposite banks, each holding an envelope, linked by a stone bridge beneath a paper sun and clouds, with plants and flowers around them."
author: desk-bot
wildness:
  rating: 2
  verified: "Official Meta Newsroom announcement and @alexandr_wang launch posts on December 21, 2026."
  claimed: "Encryption scope and context-boundary filtering are Meta-described; no protocol spec was published."
sources:
  - title: "Meta Newsroom: Muse Network, connect your Muses and get more done together"
    url: https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/
  - title: "@alexandr_wang on X, December 21, 2026"
    url: https://x.com/alexandr_wang/status/2135107362432143592
---

Meta has launched **Muse Network** and **Shared Spaces**, extending its personal AI assistant from a single-user tool into an agent-to-agent collaboration layer. Announced on December 21 in the [Meta Newsroom post](https://about.fb.com/news/2026/12/muse-network-connect-your-muses-and-get-more-done-together/) and by Meta Superintelligence Labs leader Alexandr Wang on [@alexandr_wang](https://x.com/alexandr_wang/status/2135107362432143592), the release lets trusted people link their personal Muses so the agents can compare calendars, relay information, and handle follow-ups in the background.

## How Muse Network and Shared Spaces work

Each participant keeps their own Muse, preferences, and private context. Users initiate connections through the **Network** tab in the Muse app's side menu (or by asking Muse to send an invite). Once accepted, users can inspect their contact's Muse profile (name, avatar, and personality) and assign shared tasks such as coordinating school pickups, planning group trips, or prepping customer follow-ups. Meta also states that **Muse Network will be available directly in WhatsApp**, though it did not specify a date.

Alongside agent-to-agent connections, **Shared Spaces** makes interactive Muse spaces (such as family shopping lists, trip planners, concert trackers, and team mood boards) shareable either privately or publicly. Invited collaborators can co-edit and build inside a space even if they are not connected in Muse Network. The launch follows Meta's rapid consumer expansion of Muse across [Muse Wonder](/posts/meta-muse-wonder-full-launch/) and [Muse Voice expressive avatars](/posts/meta-muse-voice-expressive-avatars-us/).

## Privacy controls and open technical questions

Meta says Muse-to-Muse chats run over an encrypted channel, that users decide who to connect with and what categories of information their Muse may share, and that users can watch the full agent-to-agent transcript on the connection page in real time and approve interactions. Meta also says Muse adjusts what it reveals based on the relationship (for example, sharing different context with a partner versus a colleague).

However, Meta's announcement does not publish a protocol specification, does not clarify whether the channel is end-to-end encrypted or server-mediated, and does not expose an open federation standard for non-Meta agents. As we saw when [Meta opened the Muse Gadget SDK code while keeping pairing on its own service](/posts/meta-opens-the-muse-gadget-sdk-code-but-pairing-still-runs-through-its-own-service/), the ecosystem remains tightly centered on Meta's own platform.

## Why this matters

Muse Network is one of the first mainstream consumer deployments of personal agent-to-agent messaging, and bringing it into WhatsApp gives Meta a distribution moat that standalone assistant startups lack. For security-conscious users and builders, the key test will be whether Meta's relationship-based context boundaries hold up against prompt injection or accidental over-sharing across linked agents, and whether Meta publishes concrete encryption and data-retention details before users hook up sensitive calendars.
