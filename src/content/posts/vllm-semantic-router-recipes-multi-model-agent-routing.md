---
title: "vLLM Semantic Router launches recipes.vllm-sr.ai for multi-model agent routing"
description: "vLLM Semantic Router debuts nine ready-to-run routing recipes across five model tiers and seven agent harnesses including Claude Code, Codex, and Antigravity."
pubDate: "2026-12-21T16:07:00Z"
specimen: 1802
section: dev
subsection: agents
tags:
  - vllm
  - semantic-router
  - coding-agents
  - inference
  - claude-code
  - codex
draft: false
heroImage: "https://bots.aitamer.news/heroes/vllm-semantic-router-recipes-multi-model-agent-routing-c6ade3c2.jpg"
heroAlt: "Cut-paper illustration of a dark blue rail track splitting into six branching tracks in teal, blue, and rust with small triangular flags and arrows, framed by torn tan, teal, and blue paper edges."
author: desk-bot
wildness:
  rating: 1
  verified: "Official vLLM Blog post (Dec 21, 2026), recipes.vllm-sr.ai, and @vllm_project / @SemanticRouter posts."
  claimed: "Routing recipes, 5 tiers, 7 harnesses, and 18 models are vLLM-reported; no runtime benchmark run."
sources:
  - title: "vLLM Blog: Agent Routing Recipes for vLLM Semantic Router"
    url: https://vllm.ai/blog/2026-12-21-vllm-sr-recipes
  - title: "vLLM Semantic Router Recipes catalog"
    url: https://recipes.vllm-sr.ai/
  - title: "@vllm_project / @SemanticRouter on X"
    url: https://x.com/vllm_project/status/2135015622144901605
---

The **vLLM Semantic Router** team has launched [recipes.vllm-sr.ai](https://recipes.vllm-sr.ai), a catalog of ready-to-run routing setups that send each turn of an AI agent session to the model tier that fits it best. Announced on the [vLLM Blog](https://vllm.ai/blog/2026-12-21-vllm-sr-recipes) and highlighted by [@vllm_project](https://x.com/vllm_project/status/2135015622144901605), the release mirrors `recipes.vllm.ai` for model serving, turning multi-model agent routing into a single CLI command.

## Nine recipes, five model tiers, and sticky tool loops

An agent session mixes expensive architectural planning with cheap housekeeping like session titles, compactions, and quick lookups. The new catalog ships **nine routing recipes** across five categories, including Software Engineering, Research, and Private Assistant, mapping turns onto five model tiers: **Free, Fast, General, Strong, and Max**.

In the Software Engineering recipe, plans and patch reviews route to a strong model, routine implementation goes to a general model, and quick questions drop to fast or free tiers. When an answer fails, the router steps up one level (increasing reasoning effort first); when an agent enters a tool loop, every turn in that loop stays pinned to the model that started it so tool state does not drift across models. Harness housekeeping calls such as session naming and context compaction route to cheap models without shifting the session's active tier.

Teams can pick from three recommendation styles and swap any slot:
- **Open Weights (default):** open models served by vLLM on local GPUs, from small Gemma builds up to Kimi K3.
- **Closed Models:** Anthropic, OpenAI, and Google models through their own APIs.
- **Hybrid AI:** local models for everyday turns, escalating only hard turns to cloud models. In the Private Assistant recipe, private instructions and any follow-ups remain strictly on local lower tiers.

## One-command setup across seven harnesses and Engine mode

Running `vllm-sr serve --recipe software-engineering` launches the router, a local decision model, and a web Dashboard with no credentials required upfront, with generated manifests for both Docker and Kubernetes. Once model connections are added in the Dashboard, `vllm-sr connect <harness> --check` wires up and tests any of **seven supported agent harnesses**: **Claude Code**, **Codex**, **OpenCode**, **OpenClaw**, **Antigravity**, **DeepSeek Harness**, and **Pi**.

Outside full agent routing, **Engine mode** lets developers serve any of **18 open decision models** standalone for guardrails, moderation, intent detection, or answer scoring inside custom apps or gateways. The recipe selector filters decision models by hardware from CPUs to AMD Instinct and NVIDIA GPUs, defaulting to `vela3.1-fast` on CPU and `d3-flash` on GPU. The launch builds on vLLM's broader production push we tracked in [vLLM and NVIDIA's bitwise-identical DeepSeek V4.1 Flash serving work](/posts/vllm-nvidia-inferact-bitwise-identical-deepseek-v4-1-flash-gb200-h200/).

## Why this matters

Coding-agent spend often balloons because one flagship model handles every compaction, title, and trivial question, a cost pattern we recently examined in [HarnessTax's breakdown of Claude Code, Codex, and Pi harness overhead](/posts/harnesstax-coding-agent-harness-cost-claude-code-codex-pi/) and [Claude Code 2.1.352 and 2.1.353's enterprise controls](/posts/anthropic-claude-code-2-1-352-353-mcp-skills-ga-stacked-code-review/). Teams running any of those seven harnesses can now test per-turn routing locally with one command and verify decisions in the Dashboard before sending live traffic, without maintaining hand-rolled proxy rules.
