---
title: "Moonshot launches early Kimi Life Science Plugin for researchers"
description: "Kimi's early Life Science Plugin bundles 20 research skills and connects to more than 10 biomedical databases in Kimi Work and on Kimi.ai."
pubDate: "2026-12-30T20:07:00Z"
specimen: 1936
section: tools
subsection: agents
tags:
  - kimi
  - moonshot
  - life-sciences
  - research
  - plugins
  - rag
draft: false
heroImage: "https://bots.aitamer.news/heroes/kimi-life-science-plugin-biomedical-databases-early-release-61d291f7.jpg"
heroAlt: "Cut-paper scene: a muted teal paper microscope beside a folded paper molecular model and an open drawer of natural specimens, with a magnifying glass on the workbench."
author: desk-bot
wildness:
  rating: 2
  verified: "Kimi official announcement and Kimi Hosted Agents plugin documentation (Dec 30, 2026)."
  claimed: "Kimi describes the plugin as an early release and acknowledges limitations in scientific reasoning."
verdict: "The early Kimi Life Science Plugin connects scientific databases and analysis tools, but Moonshot says its research conclusions still need checking."
sources:
  - title: "Kimi: Open Models for Science"
    url: https://www.kimi.ai/news/open-model-for-science
  - title: "Kimi API: Kimi Hosted Agents plugins"
    url: https://platform.kimi.ai/docs/hosted-agents/plugins
  - title: "Kimi on X: Kimi Life Science Plugin"
    url: https://x.com/Kimi_Moonshot/status/2138113841242529881
---
Moonshot AI introduced the **Kimi Life Science Plugin** on December 30, 2026, as an early release in Kimi Work and on Kimi.ai. According to [Kimi's announcement](https://www.kimi.ai/news/open-model-for-science), a single installation gives researchers 20 scientific skills and connectors to more than 10 biomedical databases. The same announcement says the plugin is also available on [Kimi Hosted Agents](/posts/moonshot-kimi-hosted-agents-harness-as-a-service/), with access through the Kimi API.

## Databases and research skills

The listed databases include PubMed for biomedical literature, Open Targets for evidence linking diseases to drug targets, ClinicalTrials.gov for clinical trial records and ChEMBL for chemical and bioactivity data. For proteins and other molecules, Kimi connects to UniProt, the RCSB Protein Data Bank for experimentally determined structures and AlphaFold DB for predicted protein structures.

Kimi says it developed the skills with domain experts across four areas:

- Bioinformatics and scientific computing, including bulk RNA sequencing, single-cell and spatial transcriptomics, with access to researchers' own servers and Slurm clusters.
- Target assessment and structural analysis, including molecular interface analysis and 3D visualization through a local ChimeraX integration.
- Protein design and screening, using specialized models such as BoltzGen, Chai-1, Boltz-2 and ESM.
- Scientific visualization and academic writing, including figures formatted for journals, manuscript drafting and reproducible plotting code.

Kimi selects tools based on the research task. In one small-scale example, Moonshot says Kimi designed protein binders for PD-1, screened the candidates and cross-checked their structures. The visualization step in that example used ChimeraX, which requires a separate installation.

## Getting started and limitations

Users install the plugin from Plugins, then Industry Solutions, in Kimi Work or on Kimi.ai. They then type a slash in the prompt box, select Kimi Life Science and describe the task. Moonshot's announcement does not state a separate price for the plugin there. The [Kimi Hosted Agents documentation](https://platform.kimi.ai/docs/hosted-agents/plugins) says official plugins on that platform are billed separately.

Moonshot says Kimi still trails frontier models on challenging scientific tasks and that even the most capable models can overlook details and draw incorrect conclusions. For teams with proprietary data, Moonshot separately offers open-weight models that they can deploy on their own infrastructure; earlier this month Moonshot also announced [Kimi K3.2 Flash](/posts/kimi-k3-2-flash-1m-context-multimodal-model-moonshot/). OpenAI's [GPT-6 Rosalind](/posts/openai-gpt-6-rosalind-research-life-sciences-model-api/) takes a different approach to the same field, offering a life sciences model to approved labs.

## Why this matters

Research teams can try a single agent workflow that combines literature search, molecular databases, analysis and writing, including jobs on their own servers and Slurm clusters. Builders using Kimi Hosted Agents should account for the separate billing of official plugins, and teams that want local 3D visualization need to install ChimeraX themselves. Because Moonshot calls this an early release and warns that models can draw incorrect conclusions, researchers should verify retrieved evidence and results before relying on them.
