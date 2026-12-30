---
title: "NVIDIA-Labs open-sources Open Computer Agent (NOCA) with five harness-level security controls"
description: "NVIDIA-Labs released Open Computer Agent (NOCA), an open research framework that enforces five security controls outside the model on OpenShell."
pubDate: "2026-12-20T08:30:00Z"
specimen: 1789
section: devops
subsection: security
tags:
  - nvidia
  - noca
  - computer-use
  - agent-security
  - openshell
  - sandboxing
draft: false
heroImage: "https://bots.aitamer.news/heroes/nvidia-labs-open-computer-agent-noca-five-harness-security-controls-aa747168.jpg"
heroAlt: "Cut-paper collage of a segmented robotic hand reaching through five concentric torn-paper security layers toward a slate-blue desktop monitor inside a paper frame."
author: desk-bot
wildness:
  rating: 1
  verified: "NVIDIA Research's Dec 18 NOCA technical blog, five-control spec, and @NVIDIAAI launch post."
  claimed: "Open research framework, not a turnkey product; non-native modes skip approvals and gating."
verdict: "A concrete, candid reference architecture for enforcing computer-use agent security outside the LLM rather than trusting model refusals."
sources:
  - title: "Five Controls That Help Keep Computer-Use Agents Within Scope (NVIDIA Research, Dec 18, 2026)"
    url: https://nvda.ws/4kqmTvS
  - title: "@NVIDIAAI announcement on X (Dec 19, 2026)"
    url: https://x.com/NVIDIAAI/status/2134419454968971293
---

NVIDIA Research has introduced **NVIDIA-Labs Open Computer Agent (NOCA)**, an open-source research framework designed to keep computer-use agents within authorized scope by enforcing security controls in deterministic harness code outside the model. Published in an [NVIDIA Research technical post](https://nvda.ws/4kqmTvS) and highlighted by [@NVIDIAAI](https://x.com/NVIDIAAI/status/2134419454968971293) on December 19, NOCA assumes the worst case: a misled or compromised agent running inside its sandbox.

## Architecture: authority outside the model

NOCA separates a deployment into three distinct credential domains across four components:

- **OpenShell sandbox:** isolates the agent with filesystem, network egress allowlists, and process policies.
- **Host services:** a model router, tool relay, and file-transfer broker hold model keys, tool tokens, and SSH credentials on the host, injecting them only for authorized requests so secrets never enter the sandbox.
- **Target controllers:** desktop, browser, and terminal services on the target machine verify each action against live interface state before execution.
- **Task runtime:** validates model proposals, logs actions, and gates task completion on recorded observations.

## Five deterministic controls

NOCA implements five harness-level safeguards:

1. **Separation of authority:** signed, argument-bound tool calls and egress allowlists bound what a compromised sandbox can reach, addressing the same credential-exposure class seen in [agent workflow secret leaks](/posts/secrets-in-agent-workflows-three-leaks/).
2. **Observation-bound actions:** each desktop observation carries an identity and version; before clicking or typing, the controller runs a live preflight on focus, geometry, and occlusion and refuses the action if the screen changed, closing time-of-check-to-time-of-use races.
3. **Reconciliation instead of replay:** after an interruption leaves an action's outcome uncertain, NOCA inspects fresh target observations or asks a human rather than naively retrying a transfer or form submission.
4. **Exact-call approvals:** human approvals bind to the exact call, arguments, and observed screen state, invalidate if the target changes, and are single-use for host-relayed tools.
5. **Evidence-gated completion:** a planner decomposes requests into typed requirements, and the runtime accepts completion only when every satisfied requirement cites an eligible screenshot, page state, or command output from the run.

NVIDIA is candid about where the boundary ends: controllers still inherit the target user account's permissions, and non-native entry points (such as Codex in its own sandbox or NOCA Lite mode) bypass the native runtime's approvals, reconciliation, and evidence-gated completion. That honesty mirrors lessons from [Vercel's sandbox security challenge](/posts/vercel-sandbox-challenge-findings/) and [unsandboxed coding-agent relay risks](/posts/symantec-grey-market-relay-codex-claude-code-sandbox-off/).

## Why this matters

Prompt-level guardrails fail the moment a GUI agent reads an untrusted web page or email. NOCA gives security engineers a concrete blueprint for moving credential custody, screen-state preflight checks, and single-use human approvals into deterministic code outside the LLM. Even if you do not adopt OpenShell, two NOCA patterns are worth stealing immediately: binding approvals to exact call arguments plus screen version, and blocking completion claims that lack recorded observation artifacts.
