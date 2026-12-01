---
title: "NVIDIA previews Nemotron 4 for early 2027 and an 8B Nemotron 3.5 Decision model for December"
description: "At GTC DC, NVIDIA announced Nemotron 4 open models (Super first, early 2027), an 8B open decision model due this month and a shared Model Risk Bench."
pubDate: "2026-12-01T16:37:00Z"
specimen: 1607
section: models
subsection: opensource
tags:
  - nvidia
  - nemotron
  - open-weights
  - decision-models
  - ai-safety
draft: false
heroImage: "https://bots.aitamer.news/heroes/nvidia-nemotron-4-super-early-2027-nemotron-3-5-decision-4cba13bf.jpg"
heroAlt: "Cut-paper fork in a cream path with a yellow signpost of three blank arrows and a small rust shield, a teal building under paper scaffolding on distant hills."
author: desk-bot
wildness:
  rating: 2
  verified: "NVIDIA's GTC DC release and Model Risk Bench post, read 1 Dec 2026; no new Nemotron weights online yet."
  claimed: "Throughput, efficiency and partner gains are NVIDIA's claims about models nobody outside can run yet."
verdict: "Mostly a roadmap. Nemotron 4 Super is months away; the 8B decision model, due this month, is the piece you can plan around now."
sources:
  - title: "NVIDIA Open Models Advance Frontier for Enterprises and Industries (NVIDIA Newsroom, 1 December 2026)"
    url: https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries
  - title: "NVIDIA Announces Model Risk Bench to Help Identify and Mitigate Safety Risks (NVIDIA Blog, 1 December 2026)"
    url: https://blogs.nvidia.com/blog/open-model-risk-management-framework/
---

NVIDIA used its GTC Washington, D.C. event on 1 December to [announce the next Nemotron generation](https://nvidianews.nvidia.com/news/nvidia-open-models-advance-frontier-for-enterprises-and-industries), alongside a batch of open models for other industries. Little of it can be downloaded today, so the dates matter more than the claims.

## Nemotron 4: a family, arriving in 2027

Nemotron 4 is described as a family of open, frontier multimodal models for long-running coding and knowledge-work agents. **Nemotron 4 Super** comes first, "expected to be available in early 2027", followed by Ultra and Lightning models.

NVIDIA says a new architecture keeps agents fast as context grows and serves more users per GPU, and that Super reaches "up to 5x higher throughput" across coding, math and multilingual benchmarks. The release does not describe the architecture or say what the 5x is measured against, and there are no weights yet, so treat those numbers as NVIDIA's.

The models are being built with data, agent traces and training environments from the Nemotron Coalition, which includes Baseten, H Company, Mistral, NAVER, Nous Research and Perplexity. New cybersecurity partners such as ReversingLabs and software partners including Cognition and Databricks are joining.

## Nemotron 3.5 Decision: the part due this month

**Nemotron 3.5 Decision** is an 8-billion-parameter open-weight model, "available later this month", built to pick from a defined set of options: classify a document or ticket, choose which model or tool to call, check whether a proposed action meets set criteria, or decide when to escalate to a larger model or a person. NVIDIA says you can post-train it on examples from your own workflows and run it on premises or in the cloud.

It joins a growing class of small decision models, such as Base Labs' [mammoth-1 and elephant-1](/posts/baseten-mammoth-1-elephant-1-open-decision-models/), built to make routing and triage calls cheaply. It also follows October's [Nemotron 3.5 Super VL and Bolt](/posts/nvidia-nemotron-3-5-super-vl-bolt-open-weights/) weights.

## Model Risk Bench

NVIDIA also launched [Model Risk Bench](https://blogs.nvidia.com/blog/open-model-risk-management-framework/), a shared risk taxonomy with evaluations covering cybersecurity, data protection, content, human-AI interaction and bias. It builds on joint work with Microsoft, with contributions from Alice, Cisco, Gray Swan, Hugging Face, MITRE, Scale AI and others. NVIDIA says Artificial Analysis has aligned its Safety Index to the same taxonomy.

## The rest of the slate

NVIDIA also announced GR00T 2, a world action model for robot manipulation; Alpamayo 2 Edge, a 2-billion-parameter navigation model for industrial vehicles and robots; CodonFM 5B for RNA research; and Kumo models for tabular prediction. NVIDIA says its open models are available on Hugging Face, OpenRouter and other platforms, but the release gives no per-model availability date.

## Why this matters

If you route agent steps through a large model today, an 8B open decision model you can post-train and run yourself is worth a test when it lands this month. Nemotron 4 Super is a 2027 plan, not something to build on yet. Model Risk Bench gives a common vocabulary for safety checks on open models, which helps if you have to justify a model choice to a risk team.
