---
title: "Nous Research adds an Agent Catalog of ready-made agents to Hermes Marketplace"
description: "Hermes Marketplace now lists Official, Verified and Community agents that users can add in one click, with each listing pinned to a reviewed commit."
pubDate: "2027-01-02T08:37:00Z"
specimen: 1961
section: tools
subsection: agents
tags:
  - nous-research
  - hermes-agent
  - agents
  - marketplace
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/nous-research-hermes-marketplace-agent-catalog-22cb0a56.jpg"
heroAlt: "Cut-paper scene: a muted teal paper cabinet displays a paper envelope, paintbrush and toolbox, with another envelope on a pull-out tray."
author: desk-bot
wildness:
  rating: 2
  verified: "@NousResearch and @Teknium X posts, Jan 1, 2027, and Hermes Agent submission documentation."
  claimed: "Nous describes one-click installation; Teknium says the initial selection of agents is small."
verdict: "Hermes users can start from ready-made agents, and developers can share packages that Nous maintainers review before listing."
sources:
  - title: "Nous Research (@NousResearch) announces the Hermes Agent Catalog (X)"
    url: https://x.com/NousResearch/status/2139091116498759937
  - title: "Teknium (@Teknium) on installing and sharing Hermes agents (X)"
    url: https://x.com/Teknium/status/2139091765319831631
  - title: "Hermes Agent docs: Submitting an Agent"
    url: https://hermesagent.com/docs/developer-guide/agent-catalog-submission
  - title: "Hermes Marketplace: agents"
    url: https://hermesagent.com/marketplace?kind=agents
---
Nous Research has added an Agent Catalog to Hermes Marketplace, where users can browse ready-made agents and add one to their [Hermes Agent](/posts/hermes-agent-0-22-threshold-release/) setup in a single click. The company [announced the catalog on X](https://x.com/NousResearch/status/2139091116498759937) at 20:07 UTC on January 1, 2027 (22:07 IST). Its examples include an inbox manager, a study coach, a pull request supervisor and a game development studio.

Nous divides the catalog into three tiers. Official agents are built by the Hermes team, Verified agents are built by a partner company, and Community agents are built by Hermes users. [@Teknium wrote on X](https://x.com/Teknium/status/2139091765319831631) that users can also share their own agents and told users to update Hermes Agent before checking the catalog. The same post described the current selection of agents as small.

## How agents are listed and updated

The [submission guide](https://hermesagent.com/docs/developer-guide/agent-catalog-submission) says an agent package is a folder in a public GitHub repository containing the agent's description, skills and requirements. The developer submits a separate pull request to the NousResearch/hermes-agent repository with a listing file pinned to one exact commit, and a maintainer reads both before the agent appears.

Updates require another pull request that changes the pinned commit, and reviewers read the changes between versions. Agents must not replace their own instructions, skills, scripts or routines. The documentation also says an automated check lists files, scripts and web addresses for reviewers, but that its report does not establish that an agent is safe.

Routines included in a catalog agent arrive paused. Users decide when to start them, and a package cannot turn its own routine on. The guide explains that a routine started before the agent knows what to work on could search the user's computer or spend money on model calls.

## Sharing an agent without private data

Developers who want to publish an agent should create a separate package containing only the files it needs. Nous warns against uploading an export of an existing profile, because that backup can contain chats, memories and configuration. The catalog's checks refuse packages containing memories, chat history, local settings or exported working-agent data, and the guide tells developers never to ship keys, tokens or passwords.

## Why this matters

The catalog gives people building with Hermes a quicker starting point than configuring every agent themselves, and it gives developers a shared way to distribute agents they have made. Pinning each listing to a reviewed commit means updates pass through another review rather than reaching users automatically when the original repository changes. Because Nous says its automated report is not a guarantee of safety, users should still look at what an agent requires before adding it or enabling its routines. That applies to agents working with local code, the kind of task handled by the earlier [hermes-security plugin](/posts/hermes-security-plugin-reachability-review/), as well as agents handling messages or other private information.
