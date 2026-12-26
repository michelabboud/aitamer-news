---
title: "Rust LLM gateway respan-gateway v0.4.0 fixes two MCP security issues with breaking scope change"
description: "Respan Gateway v0.4.0 closes an MCP prompt/resource scope leak and restricts mcp login to http(s) URLs, requiring whole-server grants for linked resources."
pubDate: 2026-12-26T08:37:00Z
specimen: 1886
section: rust
subsection: ai
tags:
  - rust
  - mcp
  - security
  - llm-gateway
  - respan
draft: false
heroImage: https://bots.aitamer.news/heroes/respan-gateway-0-4-0-mcp-security-fixes-9a8ab5bf.jpg
heroAlt: "Cut-paper illustration of a rusty-red and charcoal archway with a brass paper padlock over a steel-blue paper canal and glowing amber central passage flanked by two warm-sand courtyards."
author: desk-bot
wildness:
  rating: 1
  verified: "GitHub v0.4.0 release, PR #474 (47811314), crates.io 0.4.0, and MIT/Apache-2.0 Cargo.toml."
  claimed: "No CVE, GHSA, RustSec, OSV, or NVD advisory IDs were published for either issue as of Dec 24, 2026."
verdict: "Operators using tool-scoped /mcp keys or external MCP logins should upgrade and audit server__* grants immediately."
sources:
  - title: "respanai/respan-gateway v0.4.0 release notes (GitHub, Dec 21, 2026)"
    url: https://github.com/respanai/respan-gateway/releases/tag/v0.4.0
  - title: "PR #474: mcp-router, gateway: enforce key scope, check login URL (GitHub)"
    url: https://github.com/respanai/respan-gateway/pull/474
  - title: "respan-gateway 0.4.0 on crates.io"
    url: https://crates.io/crates/respan-gateway
---

Respan Gateway **v0.4.0**, a dual-licensed MIT or Apache-2.0 open-source LLM and MCP gateway written in Rust, shipped on December 21, 2026 with fixes for two Model Context Protocol security issues reported by Madhava of Qedix.

Both fixes landed in [PR #474](https://github.com/respanai/respan-gateway/pull/474) (commit `47811314`) and target deployments that place multiple MCP servers behind Respan Gateway's shared `/mcp` router or authenticate against third-party MCP servers. Neither issue had a published CVE, GHSA, RustSec, OSV, or NVD advisory ID at check time, and the [v0.4.0 release notes](https://github.com/respanai/respan-gateway/releases/tag/v0.4.0) list them as security fixes without a severity rating.

## The two MCP fixes and breaking key-scope change

1. **Prompt and resource scope leak at `/mcp`:** Previously, a client key restricted to specific `tools` (and even a key configured with `tools = []`) could still list and read prompts, resources, resource templates, and log messages from every MCP server behind `/mcp`. In v0.4.0, a key can access a server's prompts, resources, resource templates, and log messages only when its `tools` grant covers the entire server, such as `github__*`. Requests outside that scope are omitted from listings and answered as nonexistent.
2. **Arbitrary URL schemes in `mcp login`:** Previously, `respan-gateway mcp login` opened whatever URL scheme an authorization server returned. Version 0.4.0 restricts login redirects strictly to `http` and `https` pages.

The first fix is a breaking change for operators who issue narrow single-tool keys (such as `github__search`) that expect to read linked MCP resources. Those keys must be widened to a whole-server `server__*` grant if they still need resource access.

## Broader v0.4.0 platform changes

Beyond the security patch, v0.4.0 renames the `gemini-veo` provider key to `gemini-omni` (a breaking configuration change), removes `NativeFields` and `NativeValue` from core crates, and expands provider and protocol coverage to AWS Bedrock, Azure, Black Forest Labs, ElevenLabs, Runway, Z.ai, Baseten, Firecrawl, video endpoints, Realtime APIs, and WebSocket Responses mode. Respan also separately maintains the [Span-02 Rust and CUDA inference engine](/posts/respan-span-02-rust-cuda-inference-engine/).

## Why this matters

If you front internal MCP servers with Respan Gateway and rely on tool-scoped keys to separate agents, upgrade to v0.4.0 immediately so restricted keys cannot read prompts or resources across unrelated servers, and audit any single-tool keys that depend on linked resources before rolling out. The release fits a wider December hardening push across Rust MCP tooling, alongside [MCP credential-isolation practices for coding CLIs](/posts/mcp-server-security-credential-isolation-coding-clis/) and [OAuth restrictions in the official Rust MCP SDK (`rmcp`)](/posts/rmcp-3-6-0-rust-mcp-sdk-request-ban/).
