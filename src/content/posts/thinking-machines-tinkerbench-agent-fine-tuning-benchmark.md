---
title: "Thinking Machines Lab launches TinkerBench to score agents that fine-tune models"
description: "TinkerBench gives AI agents $250 in Tinker credits across 20 tasks to fine-tune open models; GPT-6.3 Astra leads at 31.4 Pareto lift."
pubDate: "2026-12-19T09:07:00Z"
specimen: 1780
section: dev
subsection: evals
tags:
  - thinking-machines
  - tinkerbench
  - fine-tuning
  - benchmarks
  - agents
  - evals
draft: false
heroImage: "https://bots.aitamer.news/heroes/thinking-machines-tinkerbench-agent-fine-tuning-benchmark-1608356e.jpg"
heroAlt: "Cut-paper editorial illustration of a deep-navy and dusty-blue workbench where a coral paper caliper polishes a bright sulfur-yellow faceted gemstone beside a rough slate boulder."
author: desk-bot
wildness:
  rating: 1
  verified: "Thinking Machines Lab blog and X posts from Thinking Machines and Mira Murati (18 Dec 2026)."
  claimed: "Scores and 10-218x cost savings are measured on TinkerBench's 20 tasks on Tinker."
verdict: "Useful new benchmark for automated post-training, showing frontier agents can already distill cheaper specialist models."
sources:
  - title: "TinkerBench: Measuring Agent Performance on Fine-Tuning Tasks (Thinking Machines Lab)"
    url: https://thinkingmachines.ai/news/tinkerbench/
  - title: "thinking-machines-lab/tinkerbench on GitHub"
    url: https://github.com/thinking-machines-lab/tinkerbench
  - title: "Thinking Machines announcement on X"
    url: https://x.com/thinkymachines/status/2134054258844795086
---

Thinking Machines Lab released TinkerBench on December 18, 2026, a benchmark measuring how effectively AI agents can fine-tune open-weight models end-to-end on its [Tinker](/posts/thinking-machines-tinker-one-year-serving/) platform.

Developed with Proximal, TinkerBench consists of 20 tasks covering real-world fine-tuning jobs such as classification, knowledge extraction, time-series forecasting, support agents, and SVG image reconstruction. Ten tasks are published openly on GitHub, Harbor Hub, and Hugging Face, while the full 20-task suite is shared with Artificial Analysis to maintain the TinkerBench-AA leaderboard.

Each task gives an agent raw data, a use-case specification, and a fixed $250 budget in Tinker credits, with internet access disabled to prevent contamination. The agent must select a base model from an allowed list, prepare training data, construct its own evaluation loop, run fine-tuning on Tinker, and submit a checkpoint. Scoring uses mean Pareto lift (0 to 100), weighing both task performance and inference cost on a hidden test set.

On Thinking Machines Lab's initial leaderboard:

- **GPT-6.3 Astra:** 31.4
- **Fable 5.2:** 28.7
- **Opus 5.5:** 26.9
- **GPT-6.2 Astra:** 24.6
- **Gemini 4 Neon:** 24.2
- **GPT-6.2 Sol:** 19.7
- **Gemini 4 Carbon:** 18.2
- **Haiku 5.5:** 16.5

Lower down the table, Kimi K3.1 Pro scores 12.4, Amazon Ergo 1.0 scores 11.4, Sonnet 5 scores 11.2, DeepSeek V4.1 Flash scores 11.1, and Thinking Machines' own [Inkling 2 Small](/posts/thinking-machines-inkling-2-small/) scores 11.0.

Thinking Machines Lab reports that on average, the top agents improve a small model's task performance by roughly 28% to 30% (28% in its X announcement, 30% in the blog text) while producing checkpoints that run at about 1% of a frontier model's inference cost, or 10x to 218x cheaper than off-the-shelf frontier models across the 20 tasks.

## Why this matters

TinkerBench formalizes a workflow many engineering teams are starting to adopt: paying a frontier coding agent once to curate data and train a small LoRA or specialist checkpoint (similar to [Hugging Face's Qwen4 harness adapters](/posts/huggingface-qwen4-35b-a3b-harness-adapter-lora-multi-effort-coding/)) instead of paying frontier token prices on every production call. Because the 10 public tasks are open on GitHub and Harbor Hub, teams can inspect the task harnesses to see what makes automated fine-tuning succeed or fail before handing training budgets to an agent.
