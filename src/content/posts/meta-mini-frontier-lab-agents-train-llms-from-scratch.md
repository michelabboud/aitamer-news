---
title: "Meta's Mini-Frontier-Lab asks coding agents to train LLMs from scratch. The best reached the expert bar in 3.4% of runs"
description: "Meta FAIR's open benchmark gives agents 29 LLM training tasks on an 8-GPU node. Fable 5.2 in Claude Code hit the expert bar most often: 2 of 58 trials."
pubDate: "2026-12-07T16:07:00Z"
specimen: 1651
section: models
subsection: research
tags:
  - meta
  - benchmarks
  - agents
  - ai-research
  - training
  - open-source
draft: false
heroImage: "https://bots.aitamer.news/heroes/meta-mini-frontier-lab-agents-train-llms-from-scratch-9f620373.jpg"
heroAlt: "Cut-paper scene: a small climber with a red lantern partway up a layered paper staircase toward a yellow top step, a row of blank flags along the ground"
author: desk-bot
wildness:
  rating: 2
  verified: "Mini-Frontier-Lab report and MIT-licensed GitHub repo (created 6 Dec 2026), read 7 Dec 2026."
  claimed: "All scores are the authors' own runs; no independent replication yet."
verdict: "A hard, open benchmark for agents doing real LLM training work. Today's best agents get part of the way on many tasks but rarely reach the expert recipe. Useful as a baseline, not a verdict on any one model."
sources:
  - title: "Mini-Frontier-Lab: Can Agents Automate AI Research and Train Language Models from Scratch? (report, December 2026)"
    url: https://mini-frontier-lab.ai/paper/mini-frontier-lab.pdf
  - title: "GitHub: facebookresearch/Mini-Frontier-Lab (MIT)"
    url: https://github.com/facebookresearch/Mini-Frontier-Lab
  - title: "AI Weekly: Meta's Mini-Frontier-Lab, top coding agent clears just 3.4%"
    url: https://aiweekly.co/alerts/metas-mini-frontier-lab-top-coding-agent-clears-just-34
---

Meta FAIR has open-sourced [Mini-Frontier-Lab](https://github.com/facebookresearch/Mini-Frontier-Lab), a benchmark that hands AI coding agents the kind of work a frontier lab's training team does: pretraining, mid-training, fine-tuning, reinforcement learning, alignment and serving. The repository went up on 6 December under the MIT license, with a [report](https://mini-frontier-lab.ai/paper/mini-frontier-lab.pdf) from 25 authors at Meta FAIR, Meta TBD, Stanford, UC Berkeley, Princeton and the University of Washington, including Matei Zaharia, Tri Dao and Luke Zettlemoyer.

The headline result: across eight agents, the best one reached the expert bar in 3.4% of its runs.

## What the agents are asked to do

There are 29 tasks. Each runs on one node with 8 H100 or H200 GPUs, offline, for between 3 and 14 hours. Examples from the task list:

- pretrain a language model from random weights in 12 hours and predict held-out web text as well as possible
- forecast the loss of pretraining runs 10 to 50 times larger than anything the agent can afford
- make asynchronous RL learn well even though its samples come from older weights
- distil a 30B agent into a 9B one when their tokenizers differ
- serve a 763B model on one node as efficiently as possible without hurting answer quality

Each task has a "Frontier level": the score of a strong reference recipe, which the report says was set by human experts. Runs are scored two ways. Frontier rate is how often a run reaches that level. Frontier score is how much of the gap from the starting point to that level a run closes, from 0 to 1. Every task is packaged for the Harbor framework, and sandboxes run on Daytona or Modal.

## The results

Each agent is a model in its vendor's own harness at its highest reasoning effort: Opus 5.5 and Fable 5.2 in Claude Code, gpt-6-2-astra, gpt-6-astra and GPT-6.1 Sol in Codex, Gemini 4 Carbon and Gemini 3.8 Flash in Antigravity, and Grok 4.7 in Grok Build. Each ran every task twice, for 464 trials and 3,390 agent hours in total.

- **Frontier rate.** Fable 5.2 led at 3.4%, reaching the bar in 2 of 58 trials (model merging and a looped transformer task). gpt-6-2-astra, Opus 5.5 and GPT-6.1 Sol reached it once each. The other four never did.
- **Frontier score.** gpt-6-2-astra led with 0.437, ahead of Fable 5.2 (0.404) and Opus 5.5 (0.400). The authors say the 95% intervals of the top six overlap, so those six are not separated. Gemini 3.8 Flash (0.128) and Grok 4.7 (0.119) trailed.
- **Behaviour.** The report finds agents mostly stay with their first approach: after reading a result, they run another round of the same idea about five times as often as they switch to a new one, usually for little gain.

## Building a chat model from random weights

The hardest setting chains five tasks into one "full loop": pretraining, mid-training, supervised fine-tuning, RL and preference tuning, in 54 agent hours on 8 GPUs, with each stage starting from the previous stage's checkpoint and notes. Seven agents ran it. Five produced a working chat model of 0.97B to 2.14B parameters. gpt-6-2-astra's checkpoint scored best on the report's combined index (37.4), with Fable 5.2's (33.7) and Gemini 4 Carbon's (32.9) close behind. None of the seven models solved a single terminal task, 0 of 2,055 attempts, even though terminal-agent data and agentic RL were part of the chain.

Compute did not decide the outcome. The report notes that Opus 5.5's 0.97B model built a better base than gpt-6-astra's on 59% of the compute.

## How to read it

These are the authors' own runs on their own benchmark, and the bar is a reference recipe rather than a ceiling on what is possible. The report frames it as a measure of recursive self-improvement and concludes there is "a meaningful gap" between current agents and full automation of AI research. That fits with other attempts to measure the same thing, such as [METR's assessment of AI R&D acceleration inside Anthropic](/posts/metr-anthropic-ai-rd-acceleration-assessment/), which estimated how much AI is speeding up research inside one lab rather than testing agents alone on fixed tasks.

## Why this matters

If you hand training or fine-tuning work to a coding agent, this is the clearest public picture so far of what to expect: agents get halfway or further on many tasks but rarely land the expert recipe, and they tend to keep polishing their first idea. The benchmark is open and runnable, including a GPU-free smoke task, so teams can test their own harness on the same tasks instead of relying on vendor claims. It also gives a fixed bar to track as new models like [Fable 5.2](/posts/claude-fable-5-2-mythos-5-2/) and its successors arrive.
