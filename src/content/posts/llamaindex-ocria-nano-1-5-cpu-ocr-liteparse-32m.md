---
title: "LlamaIndex's OCRia-nano-1.5 grows its CPU parser nearly fourfold, to 32M parameters, for better text and tables"
description: "OCRia-nano-1.5 is LiteParse's new default CPU OCR, 32M parameters and 55 MB. LlamaIndex reports 5 to 8 points better text. The licence still limits big firms."
pubDate: "2026-12-11T09:07:00Z"
specimen: 1697
section: dev
subsection: rag
tags:
  - llamaindex
  - ocr
  - document-parsing
  - liteparse
  - rag
  - licensing
draft: false
heroImage: "https://bots.aitamer.news/heroes/llamaindex-ocria-nano-1-5-cpu-ocr-liteparse-32m-bf2515a4.jpg"
heroAlt: "Cut-paper scene: worn cream pages feed into a small slate-blue machine that outputs neat ivory sheets with teal table grids, a yellow magnifier leaning on it"
author: desk-bot
wildness:
  rating: 2
  verified: "LlamaIndex launch post, Hugging Face card and licence summary, LiteParse docs, read 11 Dec 2026."
  claimed: "All accuracy, speed and cost figures are LlamaIndex's own runs; we did not run the parser."
verdict: "A solid point release for anyone already on LiteParse: better text and tables, still on a CPU. The licence has not changed, so larger companies still need to talk to LlamaIndex."
sources:
  - title: "LlamaIndex: OCRia-nano-1.5: Open CPU OCR for LiteParse at 26 Pages/Sec (10 December 2026)"
    url: https://www.llamaindex.ai/blog/introducing-ocria-nano-1-5
  - title: "Hugging Face: llamaindex/OCRia-nano model card"
    url: https://huggingface.co/llamaindex/OCRia-nano
  - title: "LlamaIndex docs: OCRia-nano-1.5 in LiteParse"
    url: https://developers.llamaindex.ai/liteparse/guides/ocria-nano/
---

Less than three weeks after [OCRia-nano-1](/posts/llamaindex-ocria-nano-1-cpu-document-parser-license/), LlamaIndex has released [OCRia-nano-1.5](https://www.llamaindex.ai/blog/introducing-ocria-nano-1-5), the CPU OCR and layout pipeline behind its open-source LiteParse document parser. The models were rebuilt and are much larger: 32 million parameters and 55 MB, against 8.2 million and 31 MB for 1.0, though LlamaIndex says the pipeline is still small enough to run on a CPU.

## What changed

LlamaIndex lists four changes. LayoutNet, the table and layout model, gets a new visual encoder that reads a 768 by 768 page image. A small attention head now rebuilds table grids, including spanning headers and borderless tables, in under 2 ms per table. Text detection moves to a stronger backbone for dense text and footnotes, and the recognizers read 48-pixel text crops instead of 32-pixel ones, trained on a broader multilingual mix.

## What LlamaIndex reports

Against 1.0, LlamaIndex reports 5 to 8 more points on text across ParseBench-2 and OmniParseBench, 6 more on ParseBench-2 tables, and 6 more on olmOCR-bench's long tiny text subset. On ParseBench-2, text rises from 69.49 to 74.77 and tables from 61.42 to 67.74; formatting is flat at 84.67 against 84.99. ParseBench is LlamaIndex's own benchmark.

The blog also lists GPU parsers as reference points. PaddleOCR-VL-1.8, a pipeline roughly 30 times larger, still scores higher on ParseBench-2 text (77.31) and tables (80.79). The table also includes Baidu's [Unlimited-OCR-2](/posts/baidu-unlimited-ocr-2-long-document-parsing/) and IBM's [Granite-Docling-v2](/posts/ibm-granite-docling-v2-open-document-conversion-models/), both GPU models.

On speed, LlamaIndex's Modal runs over 500 documents, half of them scans, reached 26.4 pages a second on 16 cores at $10.63 per million pages, and 12.28 pages a second on 4 cores at $5.71. These runs used a different setup from the 1.0 launch figures, so do not compare them directly.

## How to get it, and the licence

OCRia-nano-1.5 runs only inside LiteParse. LiteParse 2.23 and later use it as the default OCR backend after `lit models pull ocria-nano`; if you pulled 1.0 before, run that command again after upgrading. A WebAssembly build runs it in the browser.

The licence is the same OCRia-nano Model License, based on Open RAIL-M. It is free for research, personal use, and commercial use by organisations under $2M in annual revenue and under $2M in total funding. Above those limits, or in any parsing or OCR product that competes with LlamaParse or LlamaCloud, you need a commercial licence from LlamaIndex.

## Why this matters

For a RAG pipeline, parsing is where tables and small print are won or lost, and 1.5 targets exactly those, by LlamaIndex's numbers. If you already run LiteParse, the upgrade is a version bump and a model re-pull, so test it on your own scanned documents before trusting the gains. If your company is above the $2M thresholds, nothing about the licence changed, so check it before you ship 1.5 in production.
