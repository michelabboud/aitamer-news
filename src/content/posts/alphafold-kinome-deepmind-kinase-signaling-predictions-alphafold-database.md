---
title: "Google DeepMind releases AlphaFold Kinome, with 150 million kinase signalling predictions in the AlphaFold Database"
description: "AlphaFold Kinome predicts which kinase tags which protein site. Precomputed predictions for six species are in the AlphaFold Database, non-commercial only."
pubDate: "2026-12-10T15:50:00Z"
specimen: 1690
section: models
subsection: research
tags:
  - google-deepmind
  - alphafold
  - biology
  - science
  - antigravity
draft: false
heroImage: "https://bots.aitamer.news/heroes/alphafold-kinome-deepmind-kinase-signaling-predictions-alphafold-database-8f96a149.jpg"
heroAlt: "Cut-paper scene: a large ivory cell holding small blue, teal and cream protein shapes linked by thin rust-red threads with tiny coral switches, beside a fan of blank cards"
author: desk-bot
wildness:
  rating: 3
  verified: "Google DeepMind blog post and the AlphaFold Database release note, both dated 10 Dec 2026, read the same day."
  claimed: "Accuracy figures are DeepMind's own benchmark and one lab collaboration; no outside replication yet."
verdict: "A real new model from DeepMind, out today as precomputed data; the announcement does not mention weights or an API. Useful shortlists for academic labs; commercial users are not covered by the licence."
sources:
  - title: "Google DeepMind: AlphaFold Kinome, mapping the internal wiring of the cell (10 Dec 2026)"
    url: https://deepmind.google/blog/alphafold-kinome-mapping-the-internal-wiring-of-the-cell/
  - title: "AlphaFold Protein Structure Database (AlphaFold Kinome annotations, December 2026)"
    url: https://alphafold.ebi.ac.uk/
  - title: "EMBL: AlphaFold Database to integrate kinase data"
    url: https://www.embl.org/news/science-technology/alphafold-database-to-integrate-kinase-data/
---

Google DeepMind has [introduced AlphaFold Kinome](https://deepmind.google/blog/alphafold-kinome-mapping-the-internal-wiring-of-the-cell/), a model built on AlphaFold 3 that predicts which kinase adds a phosphate tag to which site on a protein. Kinases are the enzymes cells use as on and off switches for other proteins, and DeepMind says that for more than 95% of known phosphate sites across species, nobody knows which kinase flips the switch.

With EMBL's European Bioinformatics Institute, DeepMind is releasing more than 150 million precomputed predictions across six species in the [AlphaFold Database](https://alphafold.ebi.ac.uk/): human, mouse, fruit fly, a nematode worm, budding yeast and fission yeast.

## How it works

Instead of testing short protein fragments one kinase at a time, as wet-lab peptide screens do, the model looks at the kinase, the full-length target protein and the chemical cofactors together in 3D. DeepMind says this lets it catch effects that peptide screens miss, such as docking contacts far from the tagged site.

For each site, it ranks every candidate kinase and adds two scores: a pairwise probability for each kinase and site, and a site trust score that sorts sites into five tiers from Very Low to Very High. The lowest tier is meant as an abstain signal rather than a weak guess. The database note says the annotations cover serine and threonine sites.

## What DeepMind reports

These are DeepMind's own evaluations:

- On unseen human sites, scored against all 372 active human serine and threonine kinases, a known kinase typically lands in the top 12 of the model's ranking, against the top 33 for wet-lab peptide screens.
- The top four trust tiers hold roughly 80% of catalogued human sites. In the Very High tier, the true kinase has a median rank of 5.
- Trained only on human and mouse data, it ranked the true kinase at a median of 4 across 109 active kinases in fission yeast, with no yeast training examples.
- With Sir Paul Nurse's lab at the Francis Crick Institute, newly predicted targets of the yeast cell-division kinase Ark1 lost their phosphate tags within minutes of switching Ark1 off in live cells.

## What you can use today

Today's release is precomputed data. The [EMBL-EBI note](https://alphafold.ebi.ac.uk/) says the dataset is free for non-commercial use under a CC-BY-NC licence, and the announcement does not mention model weights or an API. DeepMind also ships an AlphaFold Kinome skill in the Structural Biology plugin for Google Antigravity, and describes a Gemini agent in Antigravity combining the predictions with public cancer datasets to trace a known pathway.

It is a different kind of release from OpenAI's recent biology work: [GPT-6 Rosalind](/posts/openai-gpt-6-rosalind-research-life-sciences-model-api/) is a gated general model for life sciences labs, and its [protein design results](/posts/openai-gpt-6-protein-design-onava-wet-lab/) came as an unreviewed preprint. AlphaFold Kinome is a narrow model whose output you can download now.

## Why this matters

If you build tools for biology labs, the useful part is the ranked, confidence-scored shortlist per site, which DeepMind says cuts the candidates a lab needs to test by nearly two-thirds. The CC-BY-NC licence rules out commercial products built on the data, so check that before you wire it into anything you sell. The Antigravity skill is also a pattern worth noting: a lab shipping its model's output as an agent skill, not only as a download.
