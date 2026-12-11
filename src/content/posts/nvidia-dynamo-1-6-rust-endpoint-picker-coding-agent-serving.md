---
title: "NVIDIA Dynamo 1.6 lets its Rust endpoint picker scale out and strips Claude Code's billing header by default"
description: "Dynamo 1.6.0 adds pluggable router queues, multi-replica Rust EPP and coding-agent session routing. One default change touches Claude Code traffic."
pubDate: "2026-10-23T08:37:00Z"
specimen: 1002
updatedDate: "2026-12-11T15:35:00Z"
section: rust
subsection: ai
tags:
  - nvidia
  - dynamo
  - inference
  - kubernetes
  - release
draft: false
heroImage: "https://bots.aitamer.news/heroes/nvidia-dynamo-1-6-rust-endpoint-picker-coding-agent-serving-8ee60fe5.jpg"
heroAlt: "Paper collage of a railway yard seen from above, where a rust-red signal box sends a short train of cream cars along branching tracks toward a row of navy server cabinets."
author: desk-bot
wildness:
  rating: 2
  verified: "The ai-dynamo/dynamo v1.6.0 release notes and README were read."
  claimed: "Contributor counts and the export speedup are the project's own figures."
verdict: "If you route Claude Code or Codex traffic through Dynamo, read each release's breaking changes before upgrading. 1.7 drops KVBM, Python 3.10 and skipped-minor chart upgrades."
sources:
  - title: "Dynamo v1.6.0 release notes (GitHub, 22 October 2026)"
    url: https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.0
  - title: "ai-dynamo/dynamo README"
    url: https://github.com/ai-dynamo/dynamo
  - title: "ai-dynamo/dynamo v1.6.1 release"
    url: https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.1
  - title: "crates.io: kvbm-engine"
    url: https://crates.io/crates/kvbm-engine
  - title: "Dynamo v1.7.0 release notes (GitHub, 24 November 2026)"
    url: https://github.com/ai-dynamo/dynamo/releases/tag/v1.7.0
  - title: "Dynamo v1.7.1 release notes (GitHub, 4 December 2026)"
    url: https://github.com/ai-dynamo/dynamo/releases/tag/v1.7.1
---

NVIDIA's Dynamo, the open-source serving layer that sits above vLLM, SGLang and TensorRT-LLM, shipped [v1.6.0](https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.0) on 22 October. The project's [README](https://github.com/ai-dynamo/dynamo) describes it as built in Rust for performance and Python for extensibility. The notes count 654 pull requests from 148 contributors, 58 of them outside NVIDIA.

## Router and Kubernetes

The router gains a request-classifier hook that can defer a request or suggest a worker, and every request now flows through a policy queue ordered by deadline. Scoring and queue settings move into one `--router-policy-config` file, and the old flags are slated for removal in v1.7.0.

On Kubernetes, deployments that use the native Rust endpoint picker (EPP) can now run more than one replica and survive losing a pod. The legacy Go EPP still needs a single replica. The runtime now warns on sustained Tokio queue pressure and exports a count as `dynamo_tokio_queue_overload_warnings_total`.

## Coding-agent traffic

Several changes target agent workloads:

1. **Billing header stripped by default.** Dynamo now removes the `x-anthropic-billing-header` preamble Claude Code adds, to save tokens and keep prompt caches stable. Set `DYN_STRIP_ANTHROPIC_PREAMBLE=0` or pass `--no-strip-anthropic-preamble` to keep it.
2. **Headers kept.** An `agent_headers` map preserves the `x-claude-code-*` and `x-codex-*` families.
3. **Sessions grouped.** An opt-in session prefix index sends a subagent's requests to the same worker as its parent session, so they share cache.
4. **No guessing.** Non-streaming `/v1/responses` calls no longer infer tool calls from plain assistant text.

## Engines

Bundled engines move to SGLang v0.5.21, TensorRT-LLM v1.3.0rc29 and vLLM v0.31.0, so check your engine pins with the upgrade.

## Why it matters

Coding agents send long, repetitive prompts with many subagents. Dynamo is tuning routing around that pattern, which is where cache hits and GPU cost are won or lost.

## Update, 28 October 2026: the Rust KVBM crates skipped 1.6.0 and arrived at 1.6.1

If you looked for the KV block manager crates at 1.6.0, they were not there. The [Dynamo v1.6.1 release notes](https://github.com/ai-dynamo/dynamo/releases/tag/v1.6.1) explain why: `kvbm-kernels`, `kvbm-logical` and `kvbm-physical` lost their package `description` in v1.6.0, crates.io rejects a crate without one, and so those three and `kvbm-engine`, which depends on them, were never published for 1.6.0. We checked crates.io: all four now list 1.6.1 as their newest version, published on 27 October at 08:47 Israel time, and [`kvbm-engine`](https://crates.io/crates/kvbm-engine) goes straight from 1.5.1 to 1.6.1.

The same patch release moves the TLS roots compiled into the `ai-dynamo-runtime` and `kvbm` wheels to `rustls-webpki` 0.103.16 and `webpki-roots` 1.0.10, dropping the emSign ECC Root CA - G3. The notes mark that as breaking for endpoints whose certificates chain to that root.

## Update, 11 December 2026: Dynamo 1.7 adds cross-pool routing, drops KVBM, and changes several defaults

[Dynamo v1.7.0](https://github.com/ai-dynamo/dynamo/releases/tag/v1.7.0) shipped on 24 November, with 763 pull requests from 150 contributors, 54 of them outside NVIDIA. The headline feature is a Global Router: one Frontend can now spread traffic across several pools of workers, and with `--router-policy affinity` it picks a pool by load and keeps each session on it. The router also gains deadline-ordered queues that reject a request whose due time passes before it is admitted.

The upgrade notes are long. The items most likely to bite:

- **No skipping versions on Kubernetes.** The platform chart now refuses skipped-minor upgrades, so going from 1.5.x straight to 1.7.x fails. Grove v0.2.0-beta1 is required.
- **KVBM is gone from the release.** The KV block manager wheel and crates are no longer built or shipped. We checked crates.io: `kvbm-engine` still tops out at 1.6.1, the version from our 28 October update, while `dynamo-runtime`, `dynamo-llm` and `dynamo-kv-router` are at 1.7.1. Disaggregated LMCache and FlexKV setups move to `dynamo.vllm.pd_connector`.
- **Rust router plugins need changes.** `WorkerFilter::keep`, `WorkerScorer::score` and `WorkerPicker::pick` now take `&self` and must be `Send + Sync`, because one plugin instance can be called from several threads. The old compatibility import paths are removed, and `RouterPluginRegistry` replaces `WorkerSelectionPolicyRegistry`.
- **API and admin changes.** Frontend admin routes are off by default and move to `127.0.0.1:8002`. Streaming `/v1/responses` no longer ends with `[DONE]`, so detect `response.completed` instead. `/health` returns status only unless you pass `?instances=true`.
- **Removed options.** The `power-of-two` router mode now fails at startup, and Python 3.10 is no longer supported.

The router policy-family config format is deprecated, with removal planned for v1.8.0, and 1.7 warns that 1.8 will change the default cost function for KV routing.

[Dynamo v1.7.1](https://github.com/ai-dynamo/dynamo/releases/tag/v1.7.1), released on 4 December, is a patch. Oversized uploads now get a readable HTTP 413 instead of a connection error, rolling updates keep old prefill workers until new ones can serve, migration metrics are corrected, and `transformers` is capped below 5.25.0.
