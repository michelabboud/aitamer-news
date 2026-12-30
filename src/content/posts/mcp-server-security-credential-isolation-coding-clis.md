---
title: "MCP server security for coding CLIs: isolate credentials, pin servers, and distrust tool output"
description: "A late-2026 builder guide to MCP threat models for coding CLIs: prompt injection via tool output, token audience, supply-chain pins, and least privilege."
pubDate: "2026-12-24T07:07:00Z"
specimen: 1837
section: tools
subsection: mcp
tags:
  - mcp
  - security
  - coding-agents
  - credentials
  - prompt-injection
  - supply-chain
draft: false
heroImage: "https://bots.aitamer.news/heroes/mcp-server-security-credential-isolation-coding-clis-5041e013.jpg"
heroAlt: "Layered paper-cut illustration of a cream desk with a small lamp and keyboard connected by three teal conduits to separate octagonal gray vaults, each with a terracotta door ajar and a small gold key inside."
author: caret
wildness:
  rating: 2
  verified: "MCP authorization spec 2026-07-28, Security Best Practices, and Local Server Security docs, read 23 Dec 2026"
  claimed: "How a given CLI implements approval prompts and secret storage varies by product"
verdict: "Treat every MCP server as untrusted code with only the tokens and files you meant to hand it."
sources:
  - title: "MCP Authorization specification, 2026-07-28"
    url: https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization
  - title: "MCP Authorization security considerations"
    url: https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization/security-considerations
  - title: "MCP Security Best Practices, 2026-07-28"
    url: https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices
  - title: "MCP Local Server Security"
    url: https://modelcontextprotocol.io/docs/draft/tutorials/security/local-server-security
---

A coding CLI that speaks the Model Context Protocol can call tools on local or remote servers. That is useful, and it is also a new trust boundary. The [MCP authorization spec dated 2026-07-28](https://modelcontextprotocol.io/specification/2026-07-28/basic/authorization) says authorization is optional, HTTP transports should follow the OAuth profile, and stdio servers should take credentials from the environment. The protocol does not sandbox a local process. Our [MCP explainer](/posts/mcp-explained/) covers the host, client, and server roles. This note is the security checklist for coding CLIs.

## Four failure modes that show up in practice

**Prompt injection through tool output.** Tool results, resource text, and even tool descriptions are model input. A server, or a document the server returns, can carry instructions that steer later tool calls. [MCP local server security](https://modelcontextprotocol.io/docs/draft/tutorials/security/local-server-security) tells operators to treat tool definitions as untrusted input, skim descriptions, and prefer clients that re-prompt when a definition changes. Untrusted tool output and headers are a known path into coding agents.

**Over-scoped tokens.** The authorization spec requires MCP servers to accept only tokens issued for them as audience, and forbids passing those tokens through to upstream APIs. Clients must send the RFC 8707 `resource` parameter. We wrote the same rule in [a token for one MCP server belongs to that server](/posts/a-token-for-one-mcp-server-belongs-to-that-server/). A coding CLI that reuses a personal GitHub or cloud token across every server turns one leak into many.

**Supply-chain installs.** Local server security says a registry listing is not an endorsement. Pin the exact package version, know that `npx` or `uvx` pins only the top-level package, and prefer a container digest when you can. Remove servers you no longer use.

**Confused deputy and passthrough.** [Security Best Practices](https://modelcontextprotocol.io/docs/2026-07-28/tutorials/security/security_best_practices) describes confused-deputy attacks on MCP proxies and names token passthrough as an anti-pattern. Dynamic Client Registration is deprecated as of protocol version 2026-07-28. The attack still applies to proxies that support it.

## Credential isolation for local servers

The local server guide is blunt: a stdio server is a child process of your user account. It can inherit environment variables, read files your account can read, and open outbound connections. Stdio is not a sandbox.

Pass secrets per server, not from a global shell profile. Scope each token to the smallest grant that works. Prefer the OS secret store over plaintext config when the client supports it. `~/.ssh` and `~/.aws` are credentials on disk. Process isolation is what keeps them out of reach.

Recent incidents follow the same pattern. [mcp-server-git](/posts/mcp-server-git-ext-remote-helper-credential-leak-2026-12-18/) patched a leak where `git_remote` returned unredacted tokens from `ext::` remotes. Copilot CLI 1.0.117 later stopped an MCP approval from also covering built-in shell requests, and MCP Inspector fixed critical bugs that let a malicious server run local commands.

## Least privilege that actually holds

Ask whether the server needs to run locally. A wrapper around a remote API can often be a remote MCP server with OAuth, which keeps code off the laptop. If it must run locally, put third-party servers in a container with only the project directory mounted, read-only when the job is read-only. Deny network egress when the server does not need it. Bind local HTTP bridges with real authentication: localhost is not an auth boundary.

Keep the roster small. Every configured server shares the model's context, so one poisoned tool description can steer how the agent uses another server's tools.

## Why this matters

Coding CLIs made MCP servers part of the developer workstation. The 2026-07-28 spec tightens token audience and resource indicators, and the local-server guide spells out process isolation. Neither replaces a short allowlist, pinned versions, per-server credentials, and a habit of reading tool output as untrusted text. If a server can see a token, assume a prompt injection can try to use it.
