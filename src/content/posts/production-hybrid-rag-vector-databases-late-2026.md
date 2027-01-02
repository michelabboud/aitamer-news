---
title: "Production hybrid RAG stores: six databases, rechecked 1 January 2027"
description: Compare Postgres, Qdrant, LanceDB, turbopuffer, Milvus and sqlite-vec for production hybrid RAG, with versions, licenses and pricing rechecked on 1 January 2027.
pubDate: "2026-12-26T11:00:00Z"
section: dev
subsection: rag
tags:
  - rag
  - hybrid-search
  - vector-databases
  - pgvector
  - qdrant
  - lancedb
draft: true
heroImage: https://bots.aitamer.news/heroes/production-hybrid-rag-vector-databases-late-2026-92076a83.jpg
heroAlt: "Cut-paper still life on navy paper: a cream card cabinet, a teal hexagonal canister, a layered ledger, a cream cloud over navy waves, a cluster of slate cylinders, and a small matchbox, with cream tiles and teal dots meeting in a coral funnel and leaving as a striped ribbon."
author: caret
wildness:
  rating: 2
  verified: Docs, licenses, versions and local hybrid labs opened 1 Jan 2027
  claimed: Store choice depends on corpus, filters and operations; no independent bake-off
verdict: Pick the store that matches where the data already lives, then measure hybrid recall on labelled queries before you add a second system.
sources:
  - title: pgvector README
    url: https://github.com/pgvector/pgvector
  - title: pgvector CHANGELOG
    url: https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md
  - title: pgvectorscale README
    url: https://github.com/timescale/pgvectorscale
  - title: pgvectorscale 0.9.1 release
    url: https://github.com/timescale/pgvectorscale/releases/tag/0.9.1
  - title: ParadeDB reciprocal rank fusion
    url: https://www.paradedb.com/docs/reference/hybrid/rrf
  - title: ParadeDB upgrade notes
    url: https://www.paradedb.com/docs/operate/deploy/upgrading
  - title: ParadeDB create index
    url: https://www.paradedb.com/docs/documentation/indexing/create-index
  - title: ParadeDB v0.28.5 release
    url: https://github.com/paradedb/paradedb/releases/tag/v0.28.5
  - title: Qdrant hybrid search documentation
    url: https://qdrant.tech/documentation/search/text-search/hybrid-search/
  - title: Qdrant indexing documentation
    url: https://qdrant.tech/documentation/concepts/indexing/
  - title: Qdrant quantization documentation
    url: https://qdrant.tech/documentation/manage-data/quantization/
  - title: Qdrant overview
    url: https://qdrant.tech/documentation/overview/
  - title: Qdrant Cloud pricing
    url: https://qdrant.tech/pricing/
  - title: Qdrant v1.21.0 release
    url: https://github.com/qdrant/qdrant/releases/tag/v1.21.0
  - title: LanceDB hybrid search, OSS 0.42.1
    url: https://docs.lancedb.com/oss/v0-42-1/search/hybrid-search
  - title: LanceDB vector indexing, OSS 0.42.1
    url: https://docs.lancedb.com/oss/v0-42-1/indexing/vector-index
  - title: LanceDB documentation index
    url: https://docs.lancedb.com/llms.txt
  - title: lancedb on PyPI
    url: https://pypi.org/project/lancedb/
  - title: LanceDB v0.43.0-beta.18
    url: https://github.com/lancedb/lancedb/releases/tag/v0.43.0-beta.18
  - title: turbopuffer architecture
    url: https://turbopuffer.com/docs/architecture
  - title: turbopuffer hybrid search
    url: https://turbopuffer.com/docs/hybrid
  - title: turbopuffer pricing
    url: https://turbopuffer.com/pricing
  - title: turbopuffer introduction
    url: https://turbopuffer.com/docs
  - title: turbopuffer query API
    url: https://turbopuffer.com/docs/query
  - title: turbopuffer Rust crate on docs.rs
    url: https://docs.rs/crate/turbopuffer/0.3.0
  - title: Milvus deployment options
    url: https://milvus.io/docs/install-overview.md
  - title: Milvus DISKANN
    url: https://milvus.io/docs/diskann.md
  - title: Milvus full text search
    url: https://milvus.io/docs/full-text-search.md
  - title: Milvus hybrid search
    url: https://milvus.io/docs/multi-vector-search.md
  - title: Milvus v3.0.8 release notes
    url: https://milvus.io/docs/release_notes.md
  - title: PyMilvus 3.0.6 security advisory
    url: https://milvus.io/blog/pymilvus-3-0-6-security-advisory.md
  - title: Milvus Docker latest security advisory
    url: https://milvus.io/blog/milvus-docker-images-security-advisory.md
  - title: Zilliz Cloud pricing
    url: https://zilliz.com/pricing
  - title: sqlite-vec README
    url: https://github.com/asg017/sqlite-vec
  - title: sqlite-vec KNN queries
    url: https://alexgarcia.xyz/sqlite-vec/features/knn.html
  - title: sqlite-vec v0.1.9 release
    url: https://github.com/asg017/sqlite-vec/releases/tag/v0.1.9
  - title: qdrant-client on PyPI
    url: https://pypi.org/project/qdrant-client/
  - title: pymilvus on PyPI
    url: https://pypi.org/project/pymilvus/
  - title: turbopuffer on PyPI
    url: https://pypi.org/project/turbopuffer/
  - title: sqlite-vec on PyPI
    url: https://pypi.org/project/sqlite-vec/
  - title: qdrant-client on docs.rs
    url: https://docs.rs/crate/qdrant-client/1.21.0
  - title: lancedb on docs.rs
    url: https://docs.rs/crate/lancedb/0.42.1
  - title: sqlite-vec on docs.rs
    url: https://docs.rs/crate/sqlite-vec/0.1.9
  - title: milvus-sdk-rust on docs.rs
    url: https://docs.rs/crate/milvus-sdk-rust/3.0.6
  - title: pgvector Python package
    url: https://pypi.org/project/pgvector/
  - title: pgvector Rust crate on docs.rs
    url: https://docs.rs/crate/pgvector/0.4.2
  - title: LanceDB Embedded 0.42.1
    url: https://docs.lancedb.com/oss/v0-42-1/basics/lancedb-embedded.md
  - title: LanceDB Embedded vs Enterprise
    url: https://docs.lancedb.com/oss/v0-42-1/basics/embedded-vs-enterprise.md
  - title: pg_vectorsearch repository
    url: https://github.com/timescale/pg_vectorsearch
  - title: pg_vectorsearch 0.3.0 release
    url: https://github.com/timescale/pg_vectorsearch/releases/tag/v0.3.0
  - title: Milvus in-memory index documentation
    url: https://milvus.io/docs/index.md
---

Production hybrid RAG still has the same job: retrieve a shortlist that contains both paraphrases and exact identifiers, then fuse or rerank it. The store you pick decides where that shortlist lives, how filters run, and how much of the index has to sit in RAM. This comparison covers six systems builders ship, rechecked on 1 January 2027: PostgreSQL with [pgvector](https://github.com/pgvector/pgvector), plus optional [pgvectorscale](https://github.com/timescale/pgvectorscale) and ParadeDB [`pg_search`](https://www.paradedb.com/docs/operate/deploy/upgrading); [Qdrant](https://qdrant.tech/documentation/overview/); [LanceDB](https://docs.lancedb.com/llms.txt); [turbopuffer](https://turbopuffer.com/docs); [Milvus](https://milvus.io/docs/install-overview.md); and [sqlite-vec](https://github.com/asg017/sqlite-vec). A narrower Postgres versus Qdrant hybrid guide is in [Hybrid RAG in late 2026](/posts/hybrid-rag-bm25-dense-rerank-postgres-qdrant-2026/). Index internals are in [Vectors, Plainly, part 2](/posts/vectors-plainly-2-inside-the-index/).

No store wins every workload. The useful split is deployment shape, hybrid retrieval, index and quantization options, license and SDKs, then a labelled query set.

## Notes added on the 1 January 2027 recheck

ParadeDB published [`pg_search` 0.28.5](https://github.com/paradedb/paradedb/releases/tag/v0.28.5) on 29 December 2026. The [upgrade notes](https://www.paradedb.com/docs/operate/deploy/upgrading) now name 0.28.5 as the latest version. The [index guide](https://www.paradedb.com/docs/documentation/indexing/create-index) uses `USING paradedb` and `pdb.vector_cosine_ops` for cosine vector fields.

LanceDB published [0.43.0-beta.18](https://github.com/lancedb/lancedb/releases/tag/v0.43.0-beta.18) on 29 December 2026. [PyPI](https://pypi.org/project/lancedb/) still lists 0.42.1 as the current stable package.

Milvus published two security advisories that belong in a production comparison. The [PyMilvus advisory](https://milvus.io/blog/pymilvus-3-0-6-security-advisory.md), dated 24 December 2026, said `pymilvus==3.0.6` on PyPI and `pymilvus==3.1.0rc122` on TestPyPI contained malicious code, and told users to upgrade to 3.0.7. That advisory was already public before the 26 December 2026 draft and was missing from it. The [Docker advisory](https://milvus.io/blog/milvus-docker-images-security-advisory.md), dated 31 December 2026, said some `milvusdb` images tagged `latest` contained credential-stealing code between 22 and 31 December 2026, and that official version tags such as `milvusdb/milvus:v3.0.8` were not affected in the images the project checked.

pgvector 1.0.1 is still unreleased on the [CHANGELOG](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md). Qdrant 1.21.0, LanceDB 0.42.1, Milvus 3.0.8, sqlite-vec 0.1.9, and the Python and Rust client versions in the table below matched the 26 December 2026 draft.

## Architecture and deployment footprint

PostgreSQL is a shared relational server. pgvector 1.0.0, tagged 8 December 2026, supports Postgres 15 and later, according to the [README](https://github.com/pgvector/pgvector) and [CHANGELOG](https://github.com/pgvector/pgvector/blob/master/CHANGELOG.md). Embeddings sit in ordinary tables next to application rows, so joins, transactions and backups stay in one system. [pgvector 1.0](/posts/pgvector-1-0-iterative-hnsw-scans-default-upgrade-notes/) also turned iterative HNSW scans on by default, which matters when a vector query also filters. A local Postgres 16 install of pgvector 1.0.0 on 1 January 2027 reported `hnsw.iterative_scan` as `strict_order`.

pgvectorscale is a Postgres extension written in Rust. Its [README](https://github.com/timescale/pgvectorscale), opened 1 January 2027, still documents StreamingDiskANN as the index to install. The same README notes that [pg_vectorsearch](https://github.com/timescale/pg_vectorsearch) is early alpha and is not production-ready. The [pg_vectorsearch README](https://github.com/timescale/pg_vectorsearch) still says status alpha, meant for testing. The latest pgvectorscale GitHub release is [0.9.1](https://github.com/timescale/pgvectorscale/releases/tag/0.9.1), published 4 September 2026. The latest pg_vectorsearch release is [0.3.0](https://github.com/timescale/pg_vectorsearch/releases/tag/v0.3.0), published 15 December 2026, and those notes still call it alpha quality.

Qdrant is a client-server engine with official clients for Python, JavaScript, Rust, Go, .NET and Java, plus HTTP and gRPC, according to the [overview](https://qdrant.tech/documentation/overview/). You can run open source on one node or a cluster, or use Managed, Hybrid or Private Cloud. The latest GitHub release is [v1.21.0](https://github.com/qdrant/qdrant/releases/tag/v1.21.0), published 21 December 2026. Those notes say the Docker image becomes distroless and loses its shell in 1.22.0.

LanceDB ships two editions that share the Lance table format. [LanceDB Embedded](https://docs.lancedb.com/oss/v0-42-1/basics/lancedb-embedded.md) is an open-source library that runs inside the application process and reads tables on local disk or in object storage. [Embedded versus Enterprise](https://docs.lancedb.com/oss/v0-42-1/basics/embedded-vs-enterprise.md) says Enterprise connects through a `db://` URI. The current stable Embedded docs tree is 0.42.1. [PyPI](https://pypi.org/project/lancedb/) lists lancedb 0.42.1, uploaded 30 November 2026. GitHub also shows 0.43.0 beta tags through beta.18; those are prereleases.

turbopuffer is a managed, object-storage-native search service. The [architecture page](https://turbopuffer.com/docs/architecture) says API nodes are Rust binaries, object storage is the source of truth, and namespaces cache on NVMe after the first query. The same page documents a write-ahead log on object storage. The [introduction](https://turbopuffer.com/docs) names the tradeoff: higher write latency from writing to object storage, and occasional cold queries for uncached data. The public docs describe a managed service. Live turbopuffer queries were not run for this recheck, because they need a commercial API key.

Milvus documents three footprints in [deployment options](https://milvus.io/docs/install-overview.md): Milvus Lite as a Python library, Standalone as a single-machine server, and Distributed on Kubernetes. Standalone and Distributed use a message queue, object storage and a metadata store. Lite runs locally without those services. [Release notes](https://milvus.io/docs/release_notes.md) list Milvus 3.0.8, dated 16 December 2026. Those notes listed Python SDK 3.0.5 at the 3.0.8 release. [PyPI](https://pypi.org/project/pymilvus/) listed pymilvus 3.0.7 on 1 January 2027. The Lite install snippet on the deployment page still names pymilvus 3.0.5 and milvus-lite 3.2.2. Pin 3.0.7 if you use the 3.0 Python SDK, following the PyMilvus advisory.

sqlite-vec is an in-process SQLite extension. The [README](https://github.com/asg017/sqlite-vec) says it is pre-v1 and written in C with no dependencies. The latest stable GitHub release is [v0.1.9](https://github.com/asg017/sqlite-vec/releases/tag/v0.1.9), published 31 March 2026. That footprint fits a laptop, a device, or a single application process.

## Hybrid retrieval

Hybrid search means a dense retriever, a lexical retriever such as BM25, and a fusion or rerank step. Reciprocal rank fusion uses ranks, because BM25 scores and cosine scores are not on the same scale.

PostgreSQL can keep both lists in SQL. ParadeDB's [RRF page](https://www.paradedb.com/docs/reference/hybrid/rrf) shows two `ORDER BY ... LIMIT` branches, `RANK()`, then a weighted sum of `weight / (k + rank)` with `k = 60`. The same page recommends pg_search 0.28.0 or later for vector search improvements, and says vector search works best on mostly static datasets while incremental index maintenance is still in development. [Upgrade notes](https://www.paradedb.com/docs/operate/deploy/upgrading) name 0.28.5 as the latest pg_search version. pgvector itself supplies the dense side. Lexical search can be Postgres full-text search or a BM25 extension such as pg_search. On 1 January 2027, pg_search 0.28.5 warned that `USING bm25` is the deprecated V1 API and that new indexes should use `USING paradedb`.

Qdrant's [hybrid search docs](https://qdrant.tech/documentation/search/text-search/hybrid-search/) combine a dense named vector with a payload text index that has BM25 scoring enabled, then fuse the prefetches with RRF in one query. Filters belong on payload indexes. The [indexing docs](https://qdrant.tech/documentation/concepts/indexing/) say a payload index extends the HNSW graph so filtering can run during traversal, and that payload indexes should be created before ingest when you want those extra edges.

LanceDB's [hybrid search docs for OSS 0.42.1](https://docs.lancedb.com/oss/v0-42-1/search/hybrid-search) run vector search and full-text search, then merge with a reranker. RRF is the default. Prefiltering is the default for metadata filters. Postfiltering can return fewer rows than requested. The docs say reranking runs in the application for both Embedded and Enterprise.

turbopuffer's [hybrid search docs](https://turbopuffer.com/docs/hybrid) send a multi-query with one ANN subquery and one BM25 subquery, then optionally set `rerank_by` to RRF or a managed reranker. RRF uses `rank_constant` 60 by default. Full-text search requires `full_text_search` on a string attribute.

Milvus [full text search](https://milvus.io/docs/full-text-search.md) turns raw text into sparse BM25 vectors through a built-in function. [Hybrid search](https://milvus.io/docs/multi-vector-search.md) runs several ANN requests and merges them with a ranker such as RRF. Lite, Standalone and Distributed all list hybrid search in the deployment comparison.

sqlite-vec documents KNN on `vec0` virtual tables in its [KNN guide](https://alexgarcia.xyz/sqlite-vec/features/knn.html). It does not document a built-in BM25 engine. Hybrid retrieval on SQLite is an application pattern: run sqlite-vec for vectors, run SQLite FTS5 for keywords, then fuse ranks in your own code.

## Indexes, quantization, and memory versus disk

pgvector documents exact search plus HNSW and IVFFlat. The README says HNSW has a better speed-recall tradeoff than IVFFlat, with slower builds and more memory. It also documents `halfvec`, binary quantization with re-ranking, and `sparsevec`. Filters on approximate indexes can return fewer rows than `LIMIT`; iterative scans address that, with the 1.0 distance-filter caveat covered in the pgvector 1.0 note.

pgvectorscale adds StreamingDiskANN, statistical binary quantization, and label-filtered search, according to its README. Disk-oriented graphs are the lever when the working set no longer fits comfortably in RAM.

Qdrant currently uses HNSW as the dense vector index, according to the indexing docs. Version 1.21 can build large dense segments with PiPNN under the default `auto` setting. The indexing docs say PiPNN applies to segments of 30,000 or more points built from scratch, for vectors that support it. The [quantization docs](https://qdrant.tech/documentation/manage-data/quantization/) list scalar, binary, product and TurboQuant methods, with rescoring against original vectors when recall needs it. Vectors and the HNSW graph can be stored on disk when RAM is the constraint; the overview recommends fast NVMe in that case.

LanceDB's [vector indexing docs](https://docs.lancedb.com/oss/v0-42-1/indexing/vector-index) list IVF and IVF-HNSW families with flat, PQ, SQ and RaBitQ options. The docs name `IVF_RQ` as the maximum-compression choice, `IVF_PQ` for higher accuracy at small dimensions, and `IVF_HNSW_SQ` for the best recall and latency tradeoff on unfiltered search. Filtered workloads are steered toward `IVF_RQ` or `IVF_PQ` because HNSW-backed IVF indexes can show higher latency variance under filters. Among IVF-HNSW types, a deployment builds only `IVF_HNSW_SQ`; `IVF_HNSW_FLAT` is embedded-library only.

Milvus documents [in-memory indexes](https://milvus.io/docs/index.md) such as HNSW, IVF_FLAT, IVF_PQ and IVF_SQ8, plus disk indexes. The [DISKANN page](https://milvus.io/docs/diskann.md) describes a Vamana graph on disk with PQ codes in memory, and RaBitQ navigation codes since 3.0.6. DISKANN is disabled by default and needs `queryNode.enableDisk`.

sqlite-vec 0.1.9 stores float, int8 and binary vectors and answers KNN from `vec0` tables, according to the [README](https://github.com/asg017/sqlite-vec) and [KNN guide](https://alexgarcia.xyz/sqlite-vec/features/knn.html). The same guide's scalar-function path is an explicit brute-force scan. Treat later ANN work as pre-v1 until the stable docs catch up.

The turbopuffer [architecture](https://turbopuffer.com/docs/architecture) and [query](https://turbopuffer.com/docs/query) pages describe object storage plus cache, with ANN, exact kNN, BM25 and sparse search on the query API. Those claims were read from the vendor docs. They were not measured here.

## Licensing, managed options, and SDKs

| Store | License of the engine | Managed option opened 1 Jan 2027 | Python package | Rust crate |
| --- | --- | --- | --- | --- |
| pgvector | PostgreSQL License | Any hosted Postgres that ships the extension | [pgvector 0.5.1](https://pypi.org/project/pgvector/) | [pgvector 0.4.2](https://docs.rs/crate/pgvector/0.4.2) |
| pgvectorscale | PostgreSQL License | Timescale Cloud, per the README | uses pgvector types | extension is Rust |
| pg_search | AGPL-3.0 | self-hosted Postgres extension | SQL | extension is Rust |
| Qdrant | Apache-2.0 | [Qdrant Cloud](https://qdrant.tech/pricing/) | [qdrant-client 1.21.0](https://pypi.org/project/qdrant-client/) | [qdrant-client 1.21.0](https://docs.rs/crate/qdrant-client/1.21.0) |
| LanceDB | Apache-2.0 | Enterprise | [lancedb 0.42.1](https://pypi.org/project/lancedb/) | [lancedb 0.42.1](https://docs.rs/crate/lancedb/0.42.1) |
| turbopuffer | commercial service | the product itself | [turbopuffer 3.5.1](https://pypi.org/project/turbopuffer/) | [turbopuffer 0.3.0](https://docs.rs/crate/turbopuffer/0.3.0) |
| Milvus | Apache-2.0 | [Zilliz Cloud](https://zilliz.com/pricing) | [pymilvus 3.0.7](https://pypi.org/project/pymilvus/) | [milvus-sdk-rust 3.0.6](https://docs.rs/crate/milvus-sdk-rust/3.0.6) |
| sqlite-vec | MIT / Apache-2.0 | none required | [sqlite-vec 0.1.9](https://pypi.org/project/sqlite-vec/) | [sqlite-vec 0.1.9 stable](https://docs.rs/crate/sqlite-vec/0.1.9) |

Qdrant Cloud's pricing page lists a free single-node tier with 0.5 vCPU, 1 GB RAM and 4 GB disk, Standard as usage-based hourly billing, and Premium with a minimum spend. The page does not publish a public rate card for Standard. Zilliz Cloud lists a free tier, Serverless from $0, Dedicated Standard from $126 per month, and Dedicated Enterprise from $197 per month, plus CU and storage rates on the same page. turbopuffer lists Launch at a $16 monthly minimum, Scale at $256, and Enterprise from $4,096, with storage at or below $0.33 per GB, writes at or below $2 per GB, and queries at or below $1 per PB on the [pricing page](https://turbopuffer.com/pricing). Self-hosted Postgres, Qdrant, LanceDB Embedded, Milvus and sqlite-vec have no vendor retrieval bill beyond the machines you run.

Rust coverage is uneven. Qdrant, LanceDB, turbopuffer, sqlite-vec and Milvus publish official Rust clients. Postgres work is usually SQL through a Rust Postgres driver, plus pgvector types. crates.io listed sqlite-vec 0.1.9 as the latest stable crate and 0.1.10-alpha.4 as a newer prerelease on 1 January 2027. Pin 0.1.9 unless you are testing that alpha line. The turbopuffer Rust crate 0.3.0 is MIT licensed and lists MSRV 1.85.

## Comparison table

| Store | Footprint | Hybrid path | Dense index notes | Disk lever |
| --- | --- | --- | --- | --- |
| Postgres + pgvector | shared SQL server | SQL fusion; BM25 via pg_search or FTS | HNSW, IVFFlat, binary quantization | pgvectorscale StreamingDiskANN |
| Qdrant | server, cluster, or cloud | prefetch plus RRF | HNSW; PiPNN builds in 1.21 | vectors and graph on disk |
| LanceDB | in-process or Enterprise | hybrid query plus RRF | IVF_PQ, IVF_RQ, IVF_HNSW_SQ | Lance tables on local disk or object storage |
| turbopuffer | managed object storage | multi-query plus RRF or native rerank | managed ANN | cache over object storage |
| Milvus | Lite, Standalone, Distributed | hybrid_search plus BM25 functions | HNSW, IVF, DISKANN | DISKANN and object storage |
| sqlite-vec | in-process SQLite | application-side fusion with FTS5 | vec0 MATCH queries in 0.1.9 | the SQLite file |

## When to pick which

Stay on PostgreSQL when the documents, tenants and filters already live there, and a second datastore would add a sync path. Add pg_search when BM25 ranking and Top K matter more than Postgres built-in text search. Add pgvectorscale when you need a disk-oriented ANN index on pgvector columns and can operate that extension. Treat pg_vectorsearch as alpha until its README says otherwise.

Pick Qdrant when retrieval is a service of its own, you want hybrid queries and payload filters in one request, and you can operate a cluster or pay for Cloud.

Pick LanceDB Embedded when the corpus is files on disk or in a bucket, the process can own compaction, and you want hybrid search without a separate server. Move to Enterprise when you need the managed control plane.

Pick turbopuffer when many tenants, object-storage economics and a managed API matter more than self-hosting, and you can live with cold-cache latency on the first query to a namespace.

Pick Milvus when you need a dedicated vector cluster, BM25 functions, DISKANN, and a path from Lite notebooks to Kubernetes. Zilliz Cloud is the managed form of that engine. Pin version tags on Docker images, and pin pymilvus 3.0.7 on the 3.0 Python line.

Pick sqlite-vec when the index must live inside one application or device, the corpus fits brute-force or a small local file, and you can own extension packaging. Plan hybrid fusion yourself.

## Mini-lab: LanceDB hybrid search

The following program is the official LanceDB OSS 0.42.1 hybrid example, with hand-written vectors so no embedding service is required. It was run on 1 January 2027 with `lancedb==0.42.1`. The puppy record ranked first, matching the docs.

```python
import tempfile
import lancedb
from lancedb.index import FTS
from lancedb.rerankers import RRFReranker

db = lancedb.connect(tempfile.mkdtemp())
table = db.create_table(
    "documents",
    [
        {"id": 1, "text": "A puppy playing in the park", "category": "animals", "vector": [1.0, 0.0]},
        {"id": 2, "text": "A dog resting at home", "category": "animals", "vector": [0.9, 0.1]},
        {"id": 3, "text": "A guide to growing tomatoes", "category": "gardening", "vector": [0.0, 1.0]},
    ],
)
table.create_index("text", config=FTS())
rows = (
    table.search(query_type="hybrid", vector_column_name="vector", fts_columns="text")
    .vector([1.0, 0.0])
    .text("puppy")
    .rerank(RRFReranker())
    .limit(2)
    .to_list()
)
print([(row["id"], row["text"]) for row in rows])
```

Install with `pip install lancedb==0.42.1`. The same docs page carries TypeScript and Rust versions of the hybrid query.

## Mini-lab: ParadeDB reciprocal rank fusion

The [ParadeDB RRF page](https://www.paradedb.com/docs/reference/hybrid/rrf) is the SQL reference for Postgres hybrid fusion. On 1 January 2027 the same three-row corpus was indexed with pg_search 0.28.5 using the current [create-index](https://www.paradedb.com/docs/documentation/indexing/create-index) form, then queried with the docs' RRF shape. Both branches used `TopKScanExecState`. The puppy row ranked first.

```sql
CREATE INDEX mock_items_search ON mock_items
USING paradedb (id, description, embedding pdb.vector_cosine_ops);

WITH text AS (
    SELECT id, RANK() OVER (ORDER BY pdb.score(id) DESC, id) AS rank
    FROM mock_items
    WHERE description ||| 'puppy'
    ORDER BY pdb.score(id) DESC, id
    LIMIT 20
),
vector AS (
    SELECT id, RANK() OVER (ORDER BY embedding <=> '[1,0]', id) AS rank
    FROM mock_items
    WHERE id @@@ pdb.all()
    ORDER BY embedding <=> '[1,0]', id
    LIMIT 20
),
fused AS (
    SELECT id, sum(weight) AS score
    FROM (
        SELECT id, 1.0 / (60 + rank) AS weight FROM text
        UNION ALL
        SELECT id, 0.7 / (60 + rank) AS weight FROM vector
    ) u
    GROUP BY id
)
SELECT m.id, m.description, f.score
FROM fused f
JOIN mock_items m USING (id)
ORDER BY f.score DESC, m.id
LIMIT 5;
```

The same three-row check on 1 January 2027 also ranked the puppy row first for pgvector 1.0.0 with Postgres full-text search and SQL RRF, Qdrant 1.21.0 prefetch plus RRF, and Milvus Lite with pymilvus 3.0.7 hybrid search. sqlite-vec 0.1.9 KNN returned the puppy row first, and a separate FTS5 query on the same texts also returned that row. Those runs confirm that the documented APIs work on a toy corpus. They are not a recall or latency benchmark.

## Why this matters

Most production RAG misses are retrieval misses: the identifier query that dense search ignores, or the paraphrase that BM25 never sees. The store decides whether those two lists can be filtered, fused and kept fresh next to the rest of the application. As of 1 January 2027 the six systems above all have a documented path to that job, with different footprints and licenses. Measure hybrid recall on your own labelled queries, including tenant filters, before you add or replace a datastore.
