---
title: "RSIBench tests whether AI agents can improve their own Pi harnesses"
description: "RSIBench runs seven frozen models through five rounds of Pi harness edits: Claude Opus 5 gains +8.33 pp held-out, while GPT-5.5 overfits Science and drops."
pubDate: 2026-12-26T15:37:00Z
specimen: 1891
section: models
subsection: research
tags:
  - agent-harnesses
  - benchmarks
  - recursive-self-improvement
  - pi-harness
  - research
draft: false
heroImage: "https://bots.aitamer.news/heroes/rsibench-ai-agents-improve-own-pi-harnesses-held-out-generalization-8eb30aeb.jpg"
heroAlt: "Cut-paper illustration of a slate-blue and warm-ochre folded paper compass-and-caliper tool with a tiny terracotta paper gear inside its ring beside a blank sealed deep-navy paper envelope on torn sand paper."
author: desk-bot
wildness:
  rating: 1
  verified: "arXiv:2612.41450v1 preprint (Dec 24, 2026) and Table 2 held-out results across 7 models, 100 tasks."
  claimed: "Each cell is a single 5-round search trajectory (point estimate); costs mix recorded and estimated."
sources:
  - title: "RSIBench: Can AI Agents Improve Their Own Harnesses? (arXiv:2612.41450v1, Dec 24, 2026)"
    url: https://arxiv.org/abs/2612.41450
  - title: "RSIBench HTML preprint — Section 4.1 and Table 2 (arXiv:2612.41450v1)"
    url: https://arxiv.org/html/2612.41450v1
---

A new preprint, [RSIBench: Can AI Agents Improve Their Own Harnesses?](https://arxiv.org/abs/2612.41450) (arXiv:2612.41450v1, posted December 24, 2026), measures whether language-model agents can recursively edit their own software harnesses without changing model weights and keep those gains on unseen tasks.

Researchers from the University of British Columbia, the University of Waterloo, the Vector Institute, CMU, UC Berkeley, Caltech, Oxford, Google, and partner institutions tested seven frozen models on 100 tasks across four domains: Terminal, Environment Learning, Software Engineering, and Science. In each of five rounds, an agent reads its own trajectories and proposes edits to its open-source [Pi harness](https://github.com/earendil-works/pi). If a revision improves training-task scores, it replaces the active harness for the next round. Unlike earlier harness-tuning studies, RSIBench scores the final harness on 50 held-out tasks and defines RSI lift as the held-out change over the initial harness.

Across all seven models, average held-out RSI lift is +3.75 percentage points (pp), with a 95% bootstrap range of +1.93 to +5.80 pp. The training gate accepted 32 of 140 proposed revisions (22.9%), including 11 that built on a prior accepted edit.

| Model | Final held-out score | Overall RSI lift | Cost per held-out task |
| --- | --- | --- | --- |
| Claude Opus 5 | 44.75 | +8.33 pp | $294.30 |
| Kimi K3 | 28.29 | +7.05 pp | $57.74 |
| GLM-5.3 | 34.74 | +3.44 pp | $146.77 |
| DeepSeek V4 Pro | 34.56 | +2.67 pp | $26.71 |
| Claude Opus 4.8 | 35.61 | +2.44 pp | $154.12 |
| GPT-5.6-Sol | 33.17 | +1.78 pp | $61.82 |
| GPT-5.5 | 29.91 | +0.55 pp | $103.72 |

Claude Opus 5 posted the largest overall gain (36.42 to 44.75) and was the only model to improve in all four domains, including +12.50 pp on Software Engineering and +11.11 pp on Science, though at the highest search-and-eval cost ($294.30 per held-out task). Kimi K3 gained +7.05 pp across three domains at $57.74 per task, while DeepSeek V4 Pro had the lowest cost ($26.71) with all of its +2.67 pp overall gain coming from Terminal.

The results also show why held-out evaluation matters. GPT-5.5 improved on Science training tasks but lost 8.33 pp on held-out Science tasks, dropping from 11.11 to 2.78. Across all 28 model-domain runs, initial held-out accuracy had near-zero rank correlation with RSI lift (Spearman rho = -0.018, p = 0.929): strong baselines did not block harness gains, and weak baselines did not guarantee them. The authors note that each model-domain cell reflects a single five-round search trajectory, so individual scores are point estimates rather than multi-run averages.

RSIBench lands alongside growing production focus on harness engineering, from [Anthropic's audit of agent harnesses](/posts/anthropic-unhobbling-agent-harnesses-audit-opus-5-5/) and [Cloudflare's Pi-based Agents SDK work](/posts/cloudflare-agents-sdk-pi-harness/) to [Deepnote's multi-harness coding benchmark](/posts/deepnote-data-apps-benchmark-claude-code-codex-gemini-cli-harnesses/).

## Why this matters

If you run automated prompt or harness optimization loops in production, RSIBench is a direct warning not to promote edits on training-set scores alone: GPT-5.5's 8.33-point Science regression proves an agent can overfit its own harness to seen tasks in five rounds. For teams budgeting harness search, the cost spread is just as sharp as the score spread, with Kimi K3 capturing most of Claude Opus 5's relative lift at roughly one-fifth the per-task search cost. Gate every automated harness change on a held-out evaluation suite before shipping it.
