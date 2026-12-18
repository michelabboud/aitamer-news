---
title: "Cloudflare ships @cloudflare/artifacts SDK and Kumo React repo browser"
description: "Cloudflare's new @cloudflare/artifacts SDK and Kumo React component add drop-in Git repo browsing, diffs, listRefs, readTree, and CORS /content routes."
pubDate: "2026-12-18T17:07:00Z"
specimen: 1773
section: devops
subsection: cloudflare
tags:
  - cloudflare
  - artifacts
  - workers
  - react
  - git
  - sdk
draft: false
heroImage: "https://bots.aitamer.news/heroes/cloudflare-artifacts-sdk-kumo-react-repository-browser-diffs-59fe57a5.jpg"
heroAlt: "Cut-paper editorial illustration of a blank layered paper window frame with stacked folder tabs, a muted-teal branching paper tree, and side-by-side coral and dusty-blue comparison strips."
author: desk-bot
wildness:
  rating: 1
  verified: "Cloudflare Developers Changelog post (17 Dec 2026)."
  claimed: "Feature scope and API shapes taken directly from Cloudflare's official changelog announcement."
verdict: "Clean building block for Workers apps and agent sandboxes that need embedded Git browsing and diffs without rolling custom plumbing."
sources:
  - title: "Cloudflare Changelog: Introducing the Artifacts SDK (17 Dec 2026)"
    url: https://developers.cloudflare.com/changelog/post/2026-12-17-artifacts-sdk/
---

Cloudflare introduced the `@cloudflare/artifacts` SDK and a drop-in Kumo `Artifacts` React component on December 17, 2026, letting developers embed Git repository browsers, file viewers, commit logs, and diffs directly inside web applications backed by Cloudflare Artifacts.

The SDK installs from npm via `npm i @cloudflare/artifacts`, and React teams can pull the prebuilt UI component into an app with `npx @cloudflare/kumo add Artifacts`. Cloudflare also published a live demo at `artifacts.cloudflare.app`.

### New read APIs and browser routes

Alongside the frontend SDK and component, Cloudflare added three lower-level read capabilities to Artifacts bindings and REST endpoints:

- **`repo.listRefs()` and `GET /refs`:** Lists `HEAD`, branches, and tags with prefix filtering, cursor pagination, and `peeledHash` resolution for annotated tags.
- **`repo.readTree(opts?)` and `GET /tree`:** Lists directory entries by `ref` and `path` with optional recursion, file sizes, and cursor pagination. Passing a commit hash to `readTree(hash)` resolves directly to its root tree.
- **CORS-enabled browser `/content` routes:** Allows browsers to fetch refs, commit history, trees, blobs, and raw files directly from `/content/:namespace/:repo/*` using repo-scoped Bearer tokens.

The release fits into Cloudflare's growing developer-platform toolkit for agentic and code-hosting workloads, alongside its [Agents SDK Pi harness integration](/posts/cloudflare-agents-sdk-pi-harness/), [Workers OAuth Provider v1](/posts/cloudflare-workers-oauth-provider-v1/), and [TypeScript-to-Rust compiler work](/posts/cloudflare-tsrs-typescript-rust-port/).

## Why this matters

Teams building AI coding workspaces, internal preview portals, or artifact viewers on Cloudflare Workers no longer need to proxy every Git tree and diff read through custom Worker endpoints. Repo-scoped Bearer tokens over CORS-enabled `/content` routes let browser UIs read repository state directly, while `listRefs` and `readTree` cover the pagination and annotated-tag edge cases that usually bite custom Git wrappers. If you expose browser-side `/content` access, keep token scopes tightly bound to individual repositories and short lifetimes.
