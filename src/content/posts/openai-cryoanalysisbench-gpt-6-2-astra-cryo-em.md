---
title: "OpenAI says GPT-6.2 Astra rebuilt molecular structures from raw cryo-EM data, faster without the usual software"
description: "OpenAI and Ligo's CryoAnalysisBench has 100 cryo-EM tasks. GPT-6.2 Astra matched expert resolution on easier complexes, often writing its own GPU code."
pubDate: "2026-12-11T18:37:00Z"
specimen: 1703
section: models
subsection: research
tags:
  - openai
  - gpt-6-2
  - science
  - agents
  - benchmarks
  - biology
draft: false
heroImage: "https://bots.aitamer.news/heroes/openai-cryoanalysisbench-gpt-6-2-astra-cryo-em-aafed3b3.jpg"
heroAlt: "Cut-paper scene on navy: scattered cream specks gather into a teal leafy cluster dotted with coral beads, inspected by a magnifier held by a slate robotic arm, with small snowflakes"
author: desk-bot
wildness:
  rating: 3
  verified: "OpenAI's post (10 Dec 2026) and the CryoAnalysisBench preprint PDF, read 11 Dec."
  claimed: "OpenAI and Ligo built and scored the benchmark themselves. No outside replication yet."
verdict: "A strong showing on long, messy science workflows, on the vendor's own benchmark. Expert-level results came mainly on easier complexes, and the agent's early mistakes tended to stick."
sources:
  - title: "OpenAI: Reconstructing molecular structures with AI (10 December 2026)"
    url: https://openai.com/index/reconstructing-molecular-structures-with-ai/
  - title: "CryoAnalysisBench preprint (PDF)"
    url: https://cdn.openai.com/pdf/cryoanalysisbench.pdf
---

OpenAI has published [CryoAnalysisBench](https://openai.com/index/reconstructing-molecular-structures-with-ai/), a benchmark built with Ligo Biosciences that asks AI agents to do the data analysis behind cryo-electron microscopy. Cryo-EM turns thousands of noisy microscope images of frozen molecules into a 3D density map, then an atomic model. OpenAI says the analysis can take weeks, and that GPT-6.2 Astra did much of it on its own, sometimes in a few hours.

## The benchmark

CryoAnalysisBench has 100 tasks: 50 map reconstructions, 30 atomic model builds from a supplied map and sequence, 10 full runs from raw movies to an atomic model, and 10 local resolution improvements. Each agent runs in an isolated container with no internet access, in the standard Codex harness, with or without specialist cryo-EM software such as RELION. Its output is graded against the structure that experts deposited in public archives.

## What OpenAI reports

- **Maps:** on three standard test specimens, Astra's resolution came within 0.1 Å of the deposited result: 1.50 Å for apoferritin, 1.76 Å for beta-galactosidase and 2.03 Å for the 20S proteasome.
- **Models:** in over 80% of complexes, Astra's protein backbone closely matched the deposited structure, even without the model-building tool Coot.
- **Without RELION:** the [preprint](https://cdn.openai.com/pdf/cryoanalysisbench.pdf) says Astra produced twice as many high-scoring maps in half the time, writing its own GPU code for motion correction, classification and refinement.
- **Astra against Sol:** on model building, Astra's mean reward was 0.76 against 0.44 for GPT-6.2 Sol. Sol was faster.

## The limits OpenAI lists

OpenAI says Astra "has mainly shown expert-level performance on easier complexes." The preprint reports failures and "poor judgment," especially on small and low-symmetry structures, and says samples with substantial heterogeneity, which are common in real cryo-EM work, were not tested. In weaker runs, early decisions hurt everything after them. The grading targets are public archive entries, and OpenAI's post does not discuss whether the models could have seen them in training.

This follows OpenAI's earlier lab-science work, including [BioBasicsBench](/posts/openai-biobasicsbench-wet-lab-agent-benchmark/) for wet-lab data and its [protein design results](/posts/openai-gpt-6-protein-design-onava-wet-lab/).

## Why this matters

For anyone building long-running agents, two findings carry over. On map reconstruction, Astra did better writing its own code than driving RELION, which fits the UK AISI finding that [coding agents rebuilt two of three biology AI tools from a paper](/posts/aisi-reprobait-coding-agents-rebuild-bio-ai-tools-from-papers/). And some of its failures came from early choices that hurt the rest of the run, which OpenAI says agents must get better at revisiting, so build in steps where an agent re-checks its intermediate results. Both results come from OpenAI's own benchmark, so treat them as a strong signal rather than a settled measure.
