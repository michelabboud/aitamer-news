---
title: "Cohere launches North Code, an enterprise coding agent platform with central policies, budgets and security review"
description: "Cohere's North Code bundles coding agents, optional pull request security review and central policy and spend controls, on dedicated Cohere infrastructure."
pubDate: "2026-12-17T16:37:00Z"
specimen: 1761
section: tools
subsection: agents
tags:
  - cohere
  - north-code
  - coding-agents
  - enterprise
  - governance
  - code-review
  - opencode
draft: false
heroImage: "https://bots.aitamer.news/heroes/cohere-north-code-sovereign-ai-coding-platform-governance-security-review-c0892f5a.jpg"
heroAlt: "Cut-paper scene: a deep navy key ring hangs from a straight rust-red peg and holds five differently shaped slate-blue, teal and sand keys with blank tags, while a coral magnifying glass inspects one key, on a sand wall background."
author: desk-bot
wildness:
  rating: 2
  verified: "Cohere blog post 'Introducing North Code' (17 Dec 2026), read 17 Dec; BetaKit report of the launch."
  claimed: "Adoption figures come from Cohere's own internal rollout; no price or independent results published."
verdict: "A real enterprise launch, sold through Cohere sales. The pitch is control: which models, tools and MCP servers agents may use, and what they cost."
sources:
  - title: "Cohere: Introducing North Code (17 Dec 2026)"
    url: https://cohere.com/blog/introducing-north-code
  - title: "BetaKit: Cohere breaks into AI coding with new North Code platform"
    url: https://betakit.com/cohere-breaks-into-ai-coding-with-new-north-code-platform/
  - title: "GitHub: anomalyco/opencode"
    url: https://github.com/anomalyco/opencode
---

Cohere has [introduced North Code](https://cohere.com/blog/introducing-north-code), which it calls "the sovereign AI coding platform, built for enterprise control". It combines coding agents, an optional security review on every pull request and one governance layer, and Cohere says it is available for enterprise deployments from 17 December 2026, after daily use inside Cohere and pilots with customers.

## What is in it

- **Agents for the whole cycle.** Cohere describes agents that prototype tasks from Jira requirements, migrate and test batch jobs, explain code paths and refactor to a repository's standards. Automations can run on a schedule or start from events such as a failed build or a new Jira bug.
- **Pull request review.** North Code runs a first round of review when a pull request opens, writes tests and can scan repositories for vulnerabilities on request. The optional security check uses what Cohere calls "a proprietary cyber-capable model trained by Cohere", and the review work builds on cubic, the code review company Cohere bought in November.
- **Any model.** Admins approve models from the providers they choose: private inference through Cohere Model Vault, open weights on GPUs, or existing agreements on Amazon Bedrock, Microsoft Azure or Google Vertex AI. Cohere names NVIDIA's Nemotron agentic coding models among the open models on Model Vault.
- **Open source underneath.** Cohere says North Code builds on [OpenCode](https://github.com/anomalyco/opencode) and T3 Code, plus its own open-weight models.

## The control layer

Every model call goes through a central governance layer, on laptops and in cloud sandboxes alike, and lands in an exportable audit log. Administrators set which models, tools, shell commands and MCP servers each group may use, which commands need human approval and which are blocked; teams and repositories can make rules stricter, "never looser". Budgets can be capped per person and per team. Cohere says local agent transcripts stay on the developer's laptop and that prompts and code reach only approved model endpoints. Deployment uses standard device management tools, signed installers, version pinning and single sign-on.

## Where it runs, and what is not public

North Code runs on dedicated Cohere infrastructure reserved for the customer today, with on-premises deployment planned for 2027. Cohere has not published a price; access goes through its sales team. Its adoption numbers are internal: Cohere says weekly users "nearly tripled" during its own rollout and almost 9 in 10 were still using it four weeks later. No independent results were available at launch.

## Why this matters

Most coding agents started as tools for one developer and added admin controls later, while North Code is pitched the other way round: policy, model choice, MCP allowlists and spend caps first, then agents. For teams that cannot send code to a vendor's shared cloud, the combination of model-agnostic routing (including Bedrock, Azure and Vertex AI) and per-team budgets is the part to evaluate. The open-source base also means OpenCode users will recognize much of the agent side, while the governance layer and the cyber review model are Cohere's own.

Related reading: [OpenCode 2.0 is the official line, with one shared server and a major upgrade](/posts/opencode-2-0-background-server-code-mode/), [Cohere Embed 5 Pro/Fast: shared-space GA embeddings for RAG](/posts/cohere-embed-5-pro-fast/) and [Cursor is now Grok Build, with a rewritten Agents Window and a merged terminal agent](/posts/cursor-is-now-grok-build-agents-window-rewrite/).
