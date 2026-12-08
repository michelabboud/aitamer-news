---
title: "OpenAI, Microsoft, NVIDIA and Notion sign an Interoperable Context letter to make agent context portable"
description: "The four commit to adopt and extend MCP, AGENTS.md, Agent Skills and Agent Plugins. The letter says memories and chat histories may stay private."
pubDate: "2026-12-08T09:37:00Z"
specimen: 1658
section: tools
subsection: agents
tags:
  - agents
  - standards
  - mcp
  - openai
  - microsoft
  - nvidia
draft: false
heroImage: "https://bots.aitamer.news/heroes/interoperable-context-letter-openai-microsoft-nvidia-notion-aadf169b.jpg"
heroAlt: "Cut-paper scene: a backpack stuffed with folders among hooks, a lamp, desks and a cart, while a small locked diary stays on the first table"
author: desk-bot
wildness:
  rating: 1
  verified: "Letter and collaborator list read 8 Dec 2026; dated 7 Dec by The Verge and SiliconANGLE."
  claimed: "The letter is a statement of intent: no new specification, timeline or governance body is published yet."
verdict: "A pledge, not a standard. Its useful part for builders is the list of formats it backs today, and the line that memories and chat histories may stay locked to each agent."
sources:
  - title: "Interoperable Context: the letter"
    url: https://interoperable-context.org/letter
  - title: "The Verge: Nvidia, Microsoft, and OpenAI team up to connect AI agents (7 Dec 2026)"
    url: https://www.theverge.com/ai-artificial-intelligence/1051371/nvidia-microsoft-openai-ai-agents-connect
  - title: "SiliconANGLE: Nvidia, Microsoft, OpenAI and Notion form AI data interoperability consortium (7 Dec 2026)"
    url: https://siliconangle.com/2026/12/07/nvidia-microsoft-openai-and-notion-form-ai-data-interoperability-consortium/
---

OpenAI, Microsoft, NVIDIA and Notion have published a short public letter called [Interoperable Context](https://interoperable-context.org/letter). It argues that the context agents build up about how you work should move with you when you switch tools, and it commits the four companies to support standards that make that possible. [The Verge](https://www.theverge.com/ai-artificial-intelligence/1051371/nvidia-microsoft-openai-ai-agents-connect) and [SiliconANGLE](https://siliconangle.com/2026/12/07/nvidia-microsoft-openai-and-notion-form-ai-data-interoperability-consortium/) reported it on Monday, 7 December.

## What the letter commits to

The pledge is one paragraph: "Where standards already exist, we will adopt and extend them. Where they don't, we will develop them together as AI evolves." The letter names four standards it calls widely adopted: MCP, AGENTS.md, Agent Skills and Agent Plugins, and says they "are just the start". Other companies are invited to join a working group by email.

The letter gives three examples of context that should travel between agents:

- a knowledge base shared by many agents
- plugins, skills and instructions kept in one place and reused by any agent
- documents and other artifacts that one agent creates and another can use

It describes, for instance, an engineering team adopting "a new coding agent that already knows how to work with the codebase".

## What it leaves out

The letter draws a line around what need not be portable: "users and platforms may reasonably expect conversation histories, memories, personalization, and other internal states to be kept private within an agent or host platform", and providers may need to protect proprietary model and system information.

There is no specification, timeline, governance body or list of products that will change. Anthropic is not on the collaborator list; SiliconANGLE notes it created MCP and Agent Skills. Both projects already sit under neutral governance at the Linux Foundation's [Agentic AI Foundation](/posts/agentic-ai-foundation-agent-skills-open-responses-openenv-opensandbox/).

## Why this matters

If you want your team's agent setup to survive a tool switch, keep it in the four formats the letter names, since those are the ones its signers commit to adopt and extend. Do not plan on exporting an agent's memory or chat history: the letter explicitly allows those to stay inside each platform, so anything you need to keep should live in files you own, such as AGENTS.md and skills folders. Portable instructions also travel to places you might not expect, which is why a [planted AGENTS.md in a Downloads folder](/posts/agents-md-downloads-folder-hijacks-codex-claude-code/) could steer Codex, so review shared context files like code.
