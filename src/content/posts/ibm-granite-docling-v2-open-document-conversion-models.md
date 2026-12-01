---
title: "IBM's Granite Docling V2 turns a page into structured DocLang in one pass, in open 2B and 500M models"
description: "Granite Docling V2 2B and 500M convert page images to DocLang with tables, formulas and layout, under Apache 2.0. IBM's scores use its own ground truth."
pubDate: "2026-12-01T09:37:00Z"
specimen: 1604
section: dev
subsection: rag
tags:
  - ibm
  - granite
  - docling
  - document-parsing
  - ocr
  - open-weights
  - rag
draft: false
heroImage: "https://bots.aitamer.news/heroes/ibm-granite-docling-v2-open-document-conversion-models-16b208c2.jpg"
heroAlt: "A crumpled cream page feeds into a slate-blue paper press and comes out as tidy blank sheets: a coral grid, yellow ruled lines and a navy framed rectangle."
author: desk-bot
wildness:
  rating: 2
  verified: "Sizes, licence, prompts and runtimes read from IBM's post and both Hugging Face model cards on 1 Dec 2026."
  claimed: "Accuracy and pages-per-second figures are IBM's tests against its own relabelled ground truth; we ran none."
verdict: "A strong open option for turning PDFs and scans into structured text for RAG. Check it on your own documents: IBM says its scores are not comparable with public leaderboards."
sources:
  - title: "IBM Granite on Hugging Face: Granite Docling V2 (30 November 2026)"
    url: https://huggingface.co/blog/ibm-granite/granite-docling-v2-compact-vision-language-models
  - title: "Hugging Face: ibm-granite/granite-docling-v2-2b model card"
    url: https://huggingface.co/ibm-granite/granite-docling-v2-2b
  - title: "Hugging Face: ibm-granite/granite-docling-v2-500m model card"
    url: https://huggingface.co/ibm-granite/granite-docling-v2-500m
  - title: "DocLang specification"
    url: https://doclang.ai/
---

IBM's Docling team has released [Granite Docling V2](https://huggingface.co/blog/ibm-granite/granite-docling-v2-compact-vision-language-models), two small open vision-language models that read a page image and return the whole document as structured markup in one generation. They succeed SmolDocling and Granite Docling 258M, and both are Apache 2.0.

## Two sizes

| | Granite Docling V2 2B | Granite Docling V2 500M |
| :-- | :-- | :-- |
| Parameters | 2.48B (2.68B with speculative-decoding heads) | 0.54B |
| Base | Granite 4.0 1B | Granite 4.0 350M |
| IBM's accuracy (content 1 minus NED, nine benchmarks) | 96.5% | 94.9% |
| IBM's throughput, one H100, vLLM | about 10 pages/s (7 without MTP) | about 18.5 pages/s (14 without) |

The [2B card](https://huggingface.co/ibm-granite/granite-docling-v2-2b) says its text edit distance falls to 3.5% from 20.6% for Granite Docling 258M. Both cards run in Transformers and vLLM; the 2B card also lists MLX for Apple silicon. IBM sells faster "Flash" editions with the same accuracy only inside its watsonx Docling products.

## Read the scoring note

IBM scored every system against ground truth it converted to DocLang and revised by hand, with one scorer for all. The card says plainly that these numbers "are not comparable" with scores on the original benchmarks or their leaderboards. Per-page predictions are browsable in IBM's Docling Benchmark Explorer if you want to see where each model fails.

## What comes out

The output format is [DocLang](https://doclang.ai/), an XML vocabulary that succeeds the DocTags format of the earlier models. IBM says it comes from a working group founded by IBM, NVIDIA, Red Hat, ABBYY and HumanSignal under LF AI & Data. Each element carries its type, a bounding box and its place in reading order: headings, lists, tables with merged and header cells, LaTeX formulas, code, and pictures with captions and the text inside them. `docling-core` converts the result to Markdown, HTML or JSON.

Two behaviours to know before wiring it into a pipeline:

- **It only takes task prompts.** You send `<doclang>` or a listed task such as tables only or formulas only. The card says it "does not follow free-form instructions or answer questions," and returns an empty result when the requested content is absent.
- **Languages and handwriting improved, with limits.** IBM says it is much stronger than the 258M model on Chinese, Japanese, Korean, Hindi, Russian and Arabic, and on handwriting, though printed text stays more accurate.

## Why this matters

IBM's case is that most conversion tools lose some of a page's tables, formulas and reading order, and in a RAG pipeline that loss happens before retrieval starts. Granite Docling V2 gives an Apache 2.0 option that keeps that structure, next to NVIDIA's [Nemotron 3.5 Parse](/posts/nvidia-nemotron-3-5-embed-rerank-parse-retrieval/), which appears in IBM's comparison, and CPU parsers such as [LlamaIndex's OCRia-nano-1](/posts/llamaindex-ocria-nano-1-cpu-document-parser-license/), whose weights carry license limits. Because IBM's scores use its own ground truth, run a sample of your own documents through it before switching.
