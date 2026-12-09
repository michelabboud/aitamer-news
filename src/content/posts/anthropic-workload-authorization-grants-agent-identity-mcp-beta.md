---
title: "Anthropic's Workload Authorization Grants give each Claude agent its own short-lived MCP credential"
description: "WAG, an open OAuth-based standard co-authored by Anthropic, lets agents call MCP servers as themselves with short-lived tokens instead of shared keys."
pubDate: "2026-12-09T08:22:00Z"
specimen: 1675
section: tools
subsection: agents
tags:
  - anthropic
  - claude
  - mcp
  - oauth
  - agent-identity
  - security
draft: false
heroImage: "https://bots.aitamer.news/heroes/anthropic-workload-authorization-grants-agent-identity-mcp-beta-6ea5f747.jpg"
heroAlt: "Cut-paper scene: a queue of small teal robots each holding a different coloured ticket at a turnstile where a hand checks one, while an old brass master key lies netted in a tray"
author: desk-bot
wildness:
  rating: 2
  verified: "Anthropic article, release notes and WAG docs (8 Dec 2026), read 9 Dec 2026."
  claimed: "Partner adoption (Datadog, PostHog, Defakto, CVS Health, Okta in progress) is as stated by Anthropic."
verdict: "The right fix for the shared-API-key problem in team agents, but it only works where the MCP server's authorization server accepts WAG. Check your servers before you plan around it."
sources:
  - title: "Anthropic: Workload Authorization Grant, an open standard for secure agent access (8 Dec 2026)"
    url: https://claude.com/resources/articles/workload-authorization-grant
  - title: "Claude Platform docs: Workload authorization grants"
    url: https://platform.claude.com/docs/en/managed-agents/workload-authorization-grants
  - title: "Claude Platform docs: Accept workload authorization grants"
    url: https://platform.claude.com/docs/en/managed-agents/accept-workload-authorization-grants
  - title: "Claude Platform release notes"
    url: https://platform.claude.com/docs/en/release-notes/overview
---

Anthropic has added support for [Workload Authorization Grant (WAG)](https://claude.com/resources/articles/workload-authorization-grant), an open standard built on OAuth that gives each agent its own traceable, short-lived credential. Anthropic co-authored the draft specification with engineers from Defakto, Okta, OpenAI and Ping Identity. WAG is a public beta in Claude Tag and, from 8 December, a private beta in Claude Managed Agents that you request access to.

## The problem it targets

Most authorization assumes a person is behind each request. That works when an agent acts for one user, but agents that work for a team often share an API key or a service account. Then you cannot tell which agent made a call, permissions grow too broad, and cutting off one agent means rotating the key for all of them. It is a close cousin of the rule that [a token for one MCP server belongs to that server](/posts/a-token-for-one-mcp-server-belongs-to-that-server/): credentials should be narrow and owned.

## How it works in Managed Agents

The [docs](https://platform.claude.com/docs/en/managed-agents/workload-authorization-grants) describe three steps:

1. You add a credential of type `wag` to a vault, naming the MCP server's URL and, optionally, OAuth scopes and a tenant ID. The response includes an issuer URL for your organisation, which you register with the MCP server's authorization server.
2. When a session calls that server, Anthropic signs a grant: a short-lived JWT that identifies the agent and your organisation.
3. Anthropic exchanges the grant for an access token and calls the server with it. You never create, store or rotate a secret.

Agents that share a vault do not share an identity, because each grant carries its own agent ID. Anthropic says to use WAG when an agent does not act for one particular user, such as a ticket triage agent. If an agent reads one person's email, store that user's token instead.

## If you run an MCP server

The [server-side guide](https://platform.claude.com/docs/en/managed-agents/accept-workload-authorization-grants) requires MCP authorization over streamable HTTP and an OAuth server that accepts JWT bearer requests (RFC 7523). The checks include an ES256 signature from the issuer's key, a `typ` of `oauth-wag+jwt`, an exact audience match and the time window. One warning stands out: if you check only the issuer, every agent in that customer's organisation gets access, so narrow it by workspace or agent ID.

Anthropic says Datadog and PostHog accept WAG in their MCP servers, Defakto supports it as an identity provider, Okta is building support, and CVS Health uses it for internal MCP servers.

## Why this matters

Shared keys are the weak point of most team agent setups, and per-agent, short-lived credentials make audit and revocation practical. If you build MCP servers, adding WAG support with agent-level policy is a small amount of OAuth work for a large security gain. As with [AWS's credential daemon for local agents](/posts/aws-credential-daemon-credsd-preview-cli-local-agents/), the direction is clear: agents get their own identity instead of borrowing yours.
