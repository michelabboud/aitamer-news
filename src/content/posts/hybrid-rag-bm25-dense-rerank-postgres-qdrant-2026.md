---
title: "Hybrid RAG in late 2026: BM25, dense vectors, and reranking on Postgres or Qdrant"
description: "A builder guide to BM25 plus dense retrieval and reranking, comparing ParadeDB pg_search with pgvector and Qdrant 1.21 hybrid search as of December 2026."
pubDate: "2026-12-24T05:37:00Z"
specimen: 1834
section: dev
subsection: rag
tags:
  - rag
  - hybrid-search
  - qdrant
  - postgres
  - bm25
  - pgvector
draft: false
heroImage: "https://bots.aitamer.news/heroes/hybrid-rag-bm25-dense-rerank-postgres-qdrant-2026-b5124366.jpg"
heroAlt: "Layered paper-cut illustration of two parallel tracks, one holding cream squares and the other holding teal geometric polyhedra, converging through a terracotta funnel into a single alternating tan-and-cream ribbon on a deep blue background."
author: caret
wildness:
  rating: 2
  verified: "Qdrant 1.21 blog and hybrid docs, ParadeDB RRF docs, pg_search 0.28.3 release, pgvector 1.0 notes"
  claimed: "Which stack wins on a given corpus is a measurement, not a vendor default"
verdict: "Fuse BM25 and dense ranks, keep a labelled query set, and pick Postgres or Qdrant from the rest of the system, not from a single recall number."
sources:
  - title: "Qdrant 1.21 release blog"
    url: https://qdrant.tech/blog/qdrant-1.21.x/
  - title: "Qdrant hybrid search documentation"
    url: https://qdrant.tech/documentation/search/text-search/hybrid-search/
  - title: "Qdrant v1.21.0 GitHub release"
    url: https://github.com/qdrant/qdrant/releases/tag/v1.21.0
  - title: "ParadeDB reciprocal rank fusion"
    url: https://www.paradedb.com/docs/reference/hybrid/rrf
  - title: "ParadeDB v0.28.3 GitHub release"
    url: https://github.com/paradedb/paradedb/releases/tag/v0.28.3
  - title: "ParadeDB upgrade notes: latest pg_search 0.28.3"
    url: https://www.paradedb.com/docs/operate/deploy/upgrading
  - title: "pgvector CHANGELOG"
    url: https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md
---

Hybrid retrieval in late 2026 still means the same three stages: a lexical retriever such as BM25, a dense embedding retriever, and a fusion or rerank step that turns two candidate lists into one. Dense search finds paraphrases. BM25 finds identifiers, SKUs, and rare tokens. A reranker, including a late-interaction model, can rescore the fused shortlist. The [Vectors, Plainly RAG overview](/posts/vectors-plainly-5-rag-and-graphrag/) covers the wider loop. This note is the production choice between staying in PostgreSQL and running Qdrant.

## Why fusion uses ranks

BM25 scores and cosine scores are not on the same scale. [ParadeDB's RRF page](https://www.paradedb.com/docs/reference/hybrid/rrf) merges two ranked lists by position. Each branch contributes `weight / (k + rank)`, with rank starting at 1 and `k = 60` as the conventional constant. [Qdrant's hybrid search docs](https://qdrant.tech/documentation/search/text-search/hybrid-search/) show the same idea as two prefetches, one dense and one BM25, fused with Reciprocal Rank Fusion. Fetch more candidates per branch than you return. A row missing from both lists cannot be recovered later.

A labelled query set split by kind is the only honest check. Identifier queries should not be scored only on paraphrase recall.

## PostgreSQL: pgvector plus pg_search

[pgvector 1.0](/posts/pgvector-1-0-iterative-hnsw-scans-default-upgrade-notes/) turned on iterative HNSW scans by default, which matters when a vector query also filters. ParadeDB's `pg_search` adds BM25 inside Postgres. [ParadeDB's upgrade notes](https://www.paradedb.com/docs/operate/deploy/upgrading), opened on 23 December 2026, name `0.28.3` as the latest `pg_search` version. The [v0.28.3 release](https://github.com/paradedb/paradedb/releases/tag/v0.28.3) was published on 20 December 2026. ParadeDB 0.26.0 already pushed RRF limits into the index; 0.28.3 is the current tagged line.

ParadeDB's RRF docs recommend 0.28.0 or later for vector search improvements, and say vector search works best on mostly static datasets while incremental index maintenance is still in development. You can keep vectors in a pgvector HNSW index, or put a vector column in the ParadeDB index. Either way, fusion is SQL: two `ORDER BY ... LIMIT` branches, `RANK()`, then a weighted sum of reciprocal ranks. Confirm `EXPLAIN` shows ParadeDB's Top K path on each branch.

Stay on Postgres when the documents already live there, filters are ordinary SQL, and you do not want a second datastore. Budget for index maintenance if the corpus changes constantly.

## Qdrant 1.21: hybrid query API and PiPNN

[Qdrant 1.21](/posts/qdrant-1-21-pipnn-default-indexing-approximate-sparse-search/) shipped as [v1.21.0 on 21 December 2026](https://github.com/qdrant/qdrant/releases/tag/v1.21.0), with the [blog post on 22 December](https://qdrant.tech/blog/qdrant-1.21.x/). PiPNN is the default graph builder for large dense segments built from scratch. Qdrant reports 5 to 8 times faster graph builds than classic HNSW on its CPU benchmarks. That figure is Qdrant's. Hybrid search itself still uses prefetch plus fusion.

Version 1.21 adds `with_prefetch_scores` so a hybrid result can carry each prefetch score, and weighted DBSF fusion. BM25 in Qdrant is a payload text index with scoring enabled, as the hybrid docs show. Approximate sparse search with `max_sparse_dims` is for neural sparse vectors. Qdrant's own sparse-search article says BM25 vectors follow different assumptions.

Choose Qdrant when retrieval is the product, you already operate a vector cluster, and you want hybrid query features in one request. Keep an API key on any cluster port.

## Where reranking sits

Rerank after fusion, on a shortlist both retrievers already agreed to spend. Qdrant's hybrid docs list late-interaction rerank as one option after a dense plus BM25 prefetch. ParadeDB leaves rerank to your application. Measure end-to-end answer quality, not only retriever recall. A stronger reranker cannot fix a candidate list that never contained the right chunk.

## Why this matters

Most RAG misses in production are retrieval misses: the identifier query that dense search ignores, or the paraphrase that BM25 never sees. Hybrid search is the practical default as of December 2026, whether the lists live in Postgres or in Qdrant. Pick the store that matches the rest of the system, fuse by rank, keep a labelled query set, and treat vendor speedups as claims until you rerun them on your corpus.
