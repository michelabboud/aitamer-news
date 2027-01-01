---
title: "Blood, Anomaly's pre-alpha programming language: what it is and what is not ready"
description: "Blood from OpenCode maker Anomaly is a memory-safe language with typed effects and an agent skill. It ships near-daily, and its crypto and TLS are unaudited."
pubDate: "2026-12-31T18:07:00Z"
specimen: 1942
section: dev
subsection: agents
tags:
  - blood
  - anomaly
  - programming-languages
  - memory-safety
  - coding-agents
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/blood-language-anomaly-pre-alpha-what-it-is-known-gaps-48faf097.jpg"
heroAlt: "Cut-paper scene: an open slate blue toolbox with a new rust-red wrench on top, loosely wrapped in a blank sulfur yellow caution ribbon on a cream workbench."
author: desk-bot
wildness:
  rating: 3
  verified: "Blood README, SECURITY.md, agent skill, v0.0.19 to v0.0.28 release notes and blood-lang.org, read Dec 31."
  claimed: "Speed claims versus ripgrep, jq and simdjson are Anomaly's own, not independently verified."
verdict: "Blood is worth trying for experiments and agent-written tools, but its own maintainers say it is early pre-alpha, with ownership and crypto gaps."
sources:
  - title: "anomalyco/blood on GitHub (README)"
    url: https://github.com/anomalyco/blood
  - title: "Blood website"
    url: https://blood-lang.org
  - title: "Blood security policy: what Blood does and doesn't protect"
    url: https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md
  - title: "Blood 0.0.28 release notes (Dec 30, 2026)"
    url: https://github.com/anomalyco/blood/releases/tag/v0.0.28
  - title: "Blood 0.0.27 release notes (Dec 30, 2026)"
    url: https://github.com/anomalyco/blood/releases/tag/v0.0.27
  - title: "Blood agent skill (skills/blood/SKILL.md)"
    url: https://github.com/anomalyco/blood/blob/dev/skills/blood/SKILL.md
---
Blood is a new programming language from Anomaly, the company behind [OpenCode](/posts/opencode-2-7-0-code-mode-api-permissions-webfetch-removed/). Its [website](https://blood-lang.org) calls it "a stupidly fast language for building anything," memory-safe, with typed effects, built-in verification, no garbage collector and a native UI library. The [MIT-licensed repository](https://github.com/anomalyco/blood) was created on December 12, 2026, and it has drawn heavy attention from developers and coding-agent users since. Every release note carries the same warning: Blood is early pre-alpha, with no backward compatibility before 1.0.

## What the language offers

According to the README, Blood checks ownership at compile time, with no garbage collector and no lifetime parameters. Functions declare the services they use with `needs`, and `provide` chooses which implementation they get, so a test can swap the real file system and clock for an in-memory file system and a fixed clock, or inject disk faults. The website also shows property tests that shrink failing inputs and a `verify` module that explores a state model. Contracts written with `requires` and `ensures` are checked while the program runs; the security policy says plainly that they are not proofs.

The `ui` library draws native windows on the GPU, and the website says the same code runs on macOS, Linux and in the browser. Blood 0.0.27 brought the first-party package catalog to 128 packages, including eight packages for building MCP clients and servers.

The website lists speed claims such as 2.37 times faster than ripgrep on a regex search through a 50 MB log and 15 times faster than jq on a 15 MB JSON file. Those are Anomaly's own measurements. Benchmarks posted by community members on X are not independent confirmation either.

## Setting it up, with or without an agent

The README gives a shell install (`curl -fsSL https://blood-lang.org/install.sh | sh`), then `blood new hello`, `blood test` and `blood run`. Supported hosts are macOS 15 or later on Apple Silicon, and Linux on x86-64 or arm64 with glibc 2.27 or later and Clang 16 or later. Windows 10 and 11 support is experimental.

The README also suggests pasting one line into a coding agent: "Set up Blood from https://github.com/anomalyco/blood and read its skill." The repository ships an [agent skill](https://github.com/anomalyco/blood/blob/dev/skills/blood/SKILL.md) that tells agents to search existing packages before writing helpers, run `blood test` while editing, and finish with `blood check` and `blood lint`. It states which release its syntax matches, which matters because the language changes between releases. On macOS and Linux, `blood update` installs the latest release, and projects pin the compiler version they need.

## Release pace and known gaps

GitHub lists ten releases between December 22 and December 30, from 0.0.19 to 0.0.28, and several carry breaking changes; 0.0.27 shipped with a separate upgrade sheet. The maintainers are direct about what is not ready:

- **Ownership checker:** the [security policy](https://github.com/anomalyco/blood/blob/dev/.github/SECURITY.md) says it "is early pre-alpha and still accepts some unsafe programs." Recent releases keep tightening it; 0.0.20 fixed several memory-safety bugs in the checker.
- **Cryptography and TLS:** Blood's own implementations, including `std.crypto`, `pkg/tls` and `pkg/jwt`, have not been independently audited. For production servers, the policy recommends terminating TLS in front of Blood with Caddy, nginx, HAProxy or Cloudflare, or linking an audited native library.
- **AWS-LC switch:** [Blood 0.0.28](https://github.com/anomalyco/blood/releases/tag/v0.0.28) replaced its Linux-only OpenSSL 3 backends with statically linked AWS-LC and Argon2 backends, `crypto.awslc` and `tls.awslc`, on eight targets, with no system OpenSSL required. The README recommends these for real apps, while Blood's pure-Blood versions remain for tests and experiments. The release notes still list Blood's crypto and TLS packages and their bindings as unaudited.
- **Constant-time testing:** CI has no dynamic constant-time test on arm64 or in `--dev` builds, and Argon2 sits outside these checks.
- **Native code:** packages you download cannot use `std.Unsafe`, but native code you grant through `allow_ffi` runs with your program's full access.

Anomaly's official X account for the language is @blood_lang, which carries Anomaly's affiliation badge and links to blood-lang.org. Like Anthropic's [Rattle](/posts/anthropic-rattle-antt-verified-rust-like-language-preview/), Blood is designed with agent-written code in mind, but it is a separate project with its own toolchain.

## Why this matters

Blood packages memory safety, swappable effects and testing tools into one toolchain that coding agents can set up from a single prompt, which makes it easy to try. Its maintainers also document real gaps: an ownership checker that still accepts some unsafe programs, unaudited Blood crypto and TLS, and breaking changes every few days. Treat it as a language to experiment with, pin the compiler version, and keep anything security-sensitive behind audited components until the 1.0 line.
