# Content QA audit (2026-12-01)

Read-only sweep of all posts in `src/content/posts/`, produced by `scripts/content-qa-audit.mjs`. No post files were modified.

## Summary

- Posts scanned: **1599**
- Total findings: **666**
- Unique external URLs in corpus: **6073**
- External hosts probed (one HEAD per host): **1220**

### Counts by issue kind

| Kind | Count |
| --- | ---: |
| seo-description | 523 |
| hero | 60 |
| series-promo | 39 |
| description | 26 |
| external-dead | 10 |
| hero-alt-lettering | 7 |
| link-syntax | 1 |

## Findings

| File | Line | Issue | Suggested fix |
| --- | ---: | --- | --- |
| (external) | 0 | Host ltx.io unreachable (UND_ERR_HEADERS_OVERFLOW); probe was https://ltx.io/model/ltx-2-5 | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.bjnews.com.cn unreachable (UND_ERR_CONNECT_TIMEOUT); probe was https://www.bjnews.com.cn/detail/1792642976129728.html | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.businesswire.com unreachable (The operation was aborted due to timeout); probe was https://www.businesswire.com/news/home/20261022810032/en/1Password-for-Agents-Launches-as-the-Trust-Layer-for-Personal-AI-Agents | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.cyber.gov.au unreachable (The operation was aborted due to timeout); probe was https://www.cyber.gov.au/news/new-guidance-on-open-weight-ai-models | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.donews.com unreachable (UND_ERR_CONNECT_TIMEOUT); probe was https://www.donews.com/news/detail/1/6733199.html | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.gnu.org unreachable (UND_ERR_CONNECT_TIMEOUT); probe was https://www.gnu.org/software/coreutils/manual/html_node/rm-invocation.html | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.icann.org unreachable (The operation was aborted due to timeout); probe was https://www.icann.org/en/blogs/details/preparing-for-the-root-zone-ksk-rollover-what-you-need-to-know-27-07-2026-en | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.linum.ai unreachable (UND_ERR_CONNECT_TIMEOUT); probe was https://www.linum.ai/field-notes/pjit-21k | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.radware.com unreachable (The operation was aborted due to timeout); probe was https://www.radware.com/blog/inside-a-github-supply-chain-attack-campaign/ | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| (external) | 0 | Host www.united.com unreachable (The operation was aborted due to timeout); probe was https://www.united.com/en/us/fly/help-center/digital-trust-center/artificial-intelligence/third-party-ai-agents.html | DNS, TLS or connection failure; replace links or confirm the host still exists. |
| src/content/posts/a-bind-mount-can-hide-files-already-in-an-image.md | 22 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-build-script-must-tell-cargo-what-can-change-its-output.md | 23 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-build-secret-should-travel-through-a-secret-mount.md | 26 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-build-that-downloads-a-binary-breaks-when-the-host-says-no.md | 28 | description is 219 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-cache-can-serve-stale-content-under-an-explicit-contract.md | 22 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-citation-has-coordinates.md | 23 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-code-action-is-more-than-a-text-diff.md | 35 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-complaint-needs-a-place-to-land.md | 23 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-counter-reset-changes-how-a-monitoring-query-reads-the-line.md | 27 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-cpu-percentage-needs-two-readings.md | 28 | description is 202 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-diff-a-reviewer-can-actually-read.md | 30 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-filename-can-contain-the-separator-your-script-assumes.md | 25 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-filesystem-can-run-out-of-inodes-before-bytes.md | 29 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-folder-on-tmpfs-is-memory-and-a-disk-check-never-sees-it.md | 28 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-grpc-deadline-should-shrink-as-work-moves-downstream.md | 23 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-login-code-belongs-to-a-device-session.md | 23 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-model-answer-can-become-executable-html.md | 27 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-playwright-click-waits-for-more-than-visibility.md | 29 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-precision-recall-curve-answers-a-different-question-from-roc.md | 23 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-prepared-statement-can-switch-to-a-generic-plan.md | 22 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-redis-eviction-policy-decides-which-writes-can-fail.md | 23 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-redis-script-is-atomic-while-it-blocks-other-work.md | 27 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-replication-slot-can-keep-old-wal-on-disk.md | 27 | description is 178 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-reranker-reads-the-query-and-the-document-together-add-a-cross-encod.md | 34 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-rolled-back-insert-can-still-consume-an-id.md | 27 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-runbook-a-tired-person-can-follow.md | 28 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-safety-classifier-can-check-both-the-prompt-and-the-reply.md | 32 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-secret-mounted-with-subpath-will-not-receive-updates.md | 22 | description is 178 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-selective-state-space-model-carries-state-instead-of-an-attention-cache.md | 23 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-self-hosted-runner-runs-whatever-a-pull-request-sends-it.md | 28 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-shallow-clone-has-a-deliberately-incomplete-history.md | 27 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-signed-build-is-a-traceable-build.md | 27 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-streaming-dataset-is-only-approximately-shuffled.md | 25 | description is 169 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-string-slice-needs-a-character-boundary.md | 23 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-swapped-out-process-looks-small-in-a-memory-list.md | 24 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-synthesis-output-format-includes-more-than-a-file-extension.md | 23 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-terminating-pod-still-has-an-endpoint-lifecycle.md | 23 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-tool-result-must-come-right-after-the-call-it-answers.md | 28 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-user-id-is-an-expensive-metric-label.md | 39 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-voice-playback-buffer-needs-an-underrun-policy.md | 25 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/a-workspace-dependency-is-inherited-explicitly.md | 23 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/accuracy-can-hide-a-classifier-that-never-finds-the-rare-case.md | 23 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/activation-checkpointing-buys-memory-with-recomputed-work.md | 23 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/adamw-applies-weight-decay-outside-the-adaptive-gradient-update.md | 25 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/adding-a-column-in-sqlite-does-not-rewrite-the-table.md | 23 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ag-ui-1-0.md | 37 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ai-incidents-worth-a-postmortem.md | 27 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ai-review-builds-left-88-gb.md | 29 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ai2-byteification-nature-byte-level-checkpoints.md | 39 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ai2-olmo-core-3.md | 32 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aleph-alpha-kolibri-open-weight.md | 27 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/alloydb-postgresql-agents-preview.md | 28 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/amazon-decart-7b-talks.md | 38 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/amazon-nova-2-5-sonic-ga.md | 39 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/amazon-s3-vectors-metadata-pre-filtering-enhanced.md | 25 | description is 267 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/amazon-s3-vectors-metadata-pre-filtering-enhanced.md | 25 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/amazon-s3-vectors-metadata-pre-filtering-enhanced.md | 25 | description is 267 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/an-expert-router-can-run-out-of-capacity.md | 23 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/an-http-redirect-can-change-the-request-method.md | 22 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/an-index-only-scan-may-still-visit-the-heap.md | 24 | description is 169 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/an-ssml-prosody-setting-depends-on-the-synthesizer.md | 23 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/android-on-device-ai-enclave-pkvm.md | 24 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-claude-cowork-cloud-tasks.md | 28 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-claude-frontier-academy.md | 26 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-claude-startups-program.md | 34 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-cyber-mission-oss-scanner.md | 27 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-glm-5-3-cyber-assessment.md | 28 | description is 220 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-sdk-browser-computer-use-toolsets.md | 35 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-unintended-model-actions.md | 37 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/anthropic-usage-policy-2026-update.md | 27 | description is 208 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/apple-tightens-macos-full-disk-access-for-ai-agents.md | 29 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/arena-series-b-alignment-index.md | 30 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/arizona-appeals-ai-victim-video-horcasitas.md | 28 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/arxiv-submission-rate-limits.md | 26 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/assemblyai-universal-3-6-pro-realtime.md | 31 | description is 211 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/astabrief-8b.md | 32 | description is 220 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/atlassian-openai-partnership-mcp.md | 33 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/attaching-two-sqlite-files-changes-the-commit-guarantees.md | 24 | description is 192 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aurora-postgresql-iceberg-parquet-duckdb.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/aurora-postgresql-iceberg-parquet-duckdb.md | 32 | description is 237 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/autoscaling-happens-in-steps.md | 27 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aws-dogwood-local-engine.md | 33 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aws-physical-ai-toolchain-open-source.md | 28 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aws-strands-box-developer-preview.md | 31 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/aws-well-architected-agent.md | 35 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/azure-sql-diskann-vector-index-search-ga.md | 34 | description is 319 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/azure-sql-diskann-vector-index-search-ga.md | 34 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/azure-sql-diskann-vector-index-search-ga.md | 34 | description is 319 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/barracuda-phishing-prompt-injection-email-assistants.md | 28 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/bedrock-managed-agents-openai-preview.md | 33 | description is 342 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/bedrock-managed-agents-openai-preview.md | 33 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/bedrock-managed-agents-openai-preview.md | 33 | description is 342 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/benchmarking-a-change-without-fooling-yourself.md | 28 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/blocking-code-inside-async-rust.md | 28 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/bolzano-open-problem-prover-arxiv.md | 26 | description is 220 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/burn-0-22-cubecl-0-11-pre4.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/burn-0-22-cubecl-0-11-pre4.md | 32 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/burn-0-22-cubecl-0-11.md | 38 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/byte-order-mark.md | 24 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/caissi-staff-asked-informally-report-white-house.md | 30 | heroAlt matches lettering pattern (lettering-disclaimer) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/cantwell-ai-framework-trahan-claim-act.md | 32 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cargo-allows-one-package-per-native-library.md | 26 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cargo-can-prefer-dependencies-compatible-with-your-rust-version.md | 25 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cargo-lock-semver-and-the-update-that-broke-your-build.md | 31 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cargo-starts-one-compiler-per-cpu-and-memory-may-run-out-first.md | 26 | description is 209 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/catching-a-panic-does-not-restore-an-invariant.md | 25 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/chatgpt-intelligent-ui-gpt-6-for-everyone.md | 35 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/chdb-durable-layer.md | 31 | description is 220 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/chunking-for-retrieval-how-big-a-piece-should-the-retriever-read.md | 30 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cisco-webex-claude-managed-agents.md | 35 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-art-phage-enzyme.md | 29 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/claude-art-phage-enzyme.md | 29 | description is 251 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-azure-foundry-startup-billing-dispute.md | 29 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-code-agents-md-mods.md | 40 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/claude-code-agents-md-mods.md | 40 | description is 216 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-code-hooks-onfailure-block-osc-7501.md | 35 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-code-mods-getting-started.md | 38 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-dashboards-motion-beta.md | 34 | description is 214 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-dispatch-thisbash-browser-extension-remote-code.md | 32 | heroAlt matches lettering pattern (quoted-words-in-alt) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/claude-haiku-5-5.md | 43 | description is 202 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-opus-5-5-agentic-coding.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/claude-opus-5-5-agentic-coding.md | 30 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-opus-5-5-for-developers.md | 70 | description is 222 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-science-uv-sky-map.md | 30 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-sonnet-5-5-for-developers.md | 40 | description is 257 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/claude-sonnet-5-5.md | 34 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/claude-sonnet-5-5.md | 34 | description is 254 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/clearing-queued-audio-needs-playback-acknowledgements.md | 23 | description is 169 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/clickhouse-cloud-executable-udfs-ga.md | 42 | description is 215 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/clickhouse-fabric-onelake-iceberg.md | 33 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/clickhouse-managed-postgres-direct-io-backups.md | 28 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/clippy-lints-worth-turning-on-in-a-small-rust-tool.md | 30 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-adds-a-web-search-api-to-ai-gateway.md | 30 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-agents-sdk-pi-harness.md | 25 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-ai-gateway-auto-router.md | 31 | description is 313 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-ai-gateway-auto-router.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-ai-gateway-auto-router.md | 31 | description is 313 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-ai-gateway-user-insights.md | 35 | description is 261 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-ai-gateway-user-insights.md | 35 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-ai-gateway-user-insights.md | 35 | description is 261 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-ai-search-ga.md | 29 | description is 283 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-ai-search-ga.md | 29 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-ai-search-ga.md | 29 | description is 283 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-artifacts-open-beta.md | 27 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-basin-ga.md | 25 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-cf-cli.md | 37 | description is 318 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-cf-cli.md | 37 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-cf-cli.md | 37 | description is 318 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-clef-decision-models.md | 32 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-dns-cache-rust-100tb.md | 28 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-faster-agent-sandboxes.md | 37 | description is 351 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-faster-agent-sandboxes.md | 37 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-faster-agent-sandboxes.md | 37 | description is 351 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-k2-event-streams.md | 27 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-monetization-gateway-402.md | 36 | description is 344 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-monetization-gateway-402.md | 36 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-monetization-gateway-402.md | 36 | description is 344 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-ohttp-gateway-closed-beta.md | 24 | description is 208 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-os-managed-waitlist.md | 25 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-pay-per-use.md | 34 | description is 353 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/cloudflare-pay-per-use.md | 34 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-pay-per-use.md | 34 | description is 353 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-threat-signals.md | 29 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cloudflare-threat-signals.md | 29 | description is 251 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-traces-open-beta.md | 24 | description is 216 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-workers-kv-instant.md | 24 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-workers-ml-kem-ml-dsa.md | 25 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cloudflare-workers-oauth-provider-v1.md | 27 | description is 214 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/codex-cli-0-156.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/codex-cli-0-156.md | 31 | description is 245 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/codex-cli-0-159.md | 31 | description is 298 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/codex-cli-0-159.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/codex-cli-0-159.md | 31 | description is 298 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/codex-windows-sandbox-mxc.md | 43 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cohere-embed-5-pro-fast.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/cohere-embed-5-pro-fast.md | 30 | description is 244 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/collecting-results-stops-at-the-first-error.md | 23 | description is 178 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/compose-expands-variables-before-starting-the-container.md | 25 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-01-what-a-container-is.md | 53 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-02-images-and-a-dockerfile.md | 51 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-03-run-one-container.md | 51 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-04-files-that-outlive-the-container.md | 49 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-05-two-containers-one-network.md | 49 | description is 218 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-06-compose-for-that-pair.md | 57 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-07-a-small-multi-container-app.md | 55 | description is 243 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-08-configuration-and-the-database-file.md | 61 | description is 226 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-09-when-something-fails.md | 61 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/containers-from-zero-10-clean-up-and-the-edge-of-one-machine.md | 60 | description is 246 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/contrastive-learning-treats-the-other-examples-as-part-of-the-question.md | 23 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/copilot-plus-pc-brand-retired.md | 32 | heroAlt matches lettering pattern (quoted-words-in-alt) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/copilot-plus-pc-brand-retired.md | 32 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/copilot-runtime-rust-migration.md | 30 | description is 245 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/copying-a-live-sqlite-file-is-a-gamble-and-the-backup-command-exists-for-it.md | 32 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/coreweave-forge.md | 35 | description is 339 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/coreweave-forge.md | 35 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/coreweave-forge.md | 35 | description is 339 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cors-preflight-asks-the-server.md | 28 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cost-per-finished-task-not-per-token.md | 28 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cron-or-systemd-timer-when-the-job-fails.md | 38 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/csv-empty-cells-null-defaults.md | 27 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cursor-grok-bot-coop.md | 44 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cursor-sdk-run-steer-background-subagents.md | 36 | description is 211 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/cyberxero-claude-code-cluster-socradar.md | 32 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/databricks-lakebase-search-ga-postgres-vector-bm25.md | 38 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/databricks-lakebase-search-ga-postgres-vector-bm25.md | 38 | description is 241 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/deepseek-funding-round-tencent-catl.md | 32 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/denmark-likeness-bill-ai-deepfakes.md | 34 | description is 209 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/deno-team-joins-cloudflare.md | 35 | description is 192 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/diffvg-differentiable-rasterizer.md | 42 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/dns-can-cache-the-absence-of-a-name.md | 23 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/docker-publishes-ports-on-every-interface-unless-you-name-one.md | 26 | description is 214 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/doubleai-girth-8-5-lean-bound.md | 35 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/drivingbench-gpt6-astra.md | 33 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/drivingbench-gpt6-astra.md | 33 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/dropout-must-know-whether-the-model-is-training.md | 27 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/dtmf-has-a-separate-event-in-a-voice-stream.md | 23 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/duckdb-cli-agent-mode.md | 28 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/e5-embeddings-want-query-and-passage-prefixes.md | 26 | description is 238 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/eisentraut-postgres-19-reverts.md | 30 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/elevenlabs-eleven-v4.md | 28 | description is 209 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/embeddinggemma-2.md | 35 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/emdash-and-the-agent-edited-web.md | 43 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/erdos-problems-ai-proof-freeze.md | 24 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/eu-ai-act-information-requests-ai-providers.md | 36 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/f1-changes-when-you-move-the-decision-threshold.md | 23 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/fail-a-pull-request-when-prompt-tests-regress-with-promptfoo.md | 36 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/fireworks-firerouter-with-opus.md | 30 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/flathub-ai-disclosure-policy.md | 29 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/flux-3-action.md | 33 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/flux-3-action.md | 33 | description is 216 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/force-with-lease-background-fetch.md | 25 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-3-8-flash-tts.md | 34 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/gemini-3-8-flash-tts.md | 34 | description is 223 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-4-argon.md | 28 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/gemini-4-argon.md | 28 | description is 238 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-api-flash-auto-routing-deep-research-shutdown.md | 38 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-app-model-access-oct-9.md | 33 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-live-guided-vision-android.md | 25 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-managed-agents-09-2026-update.md | 38 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gemini-skills-replace-gems.md | 31 | description is 297 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/gemini-skills-replace-gems.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/gemini-skills-replace-gems.md | 31 | description is 297 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/genesis-mission-summit-2-4b-industry-pledges.md | 34 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-copilot-code-review-api.md | 24 | description is 192 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-copilot-computer-use-preview.md | 29 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-copilot-dynamic-workflows-preview.md | 29 | description is 214 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-copilot-local-models-mai-code-1-1-flash.md | 33 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-copilot-retires-four-models.md | 29 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-hydrafusion-vscode-copilot-app.md | 24 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-push-protection-modernbert-secret-classifier.md | 32 | description is 208 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/github-reviewbench-code-review-benchmark.md | 33 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gnu-guix-llm-contribution-ban.md | 26 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/go-loop-variables-go-mod.md | 32 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/goodfire-activation-probe-monitors-baseten.md | 32 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-amie-lancet-pre-visit-study.md | 34 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-antigravity-swarm-preview-gemini-4-carbon.md | 42 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-cloud-cli-remote-mcp.md | 35 | description is 315 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/google-cloud-cli-remote-mcp.md | 35 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/google-cloud-cli-remote-mcp.md | 35 | description is 315 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-cloud-gemini-agent-gemini-at-work.md | 28 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-diarizationlm-gemma-4-e4b.md | 34 | description is 202 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-labs-playground-unity-spark.md | 31 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-sashiko-kernel-review-metrics.md | 27 | description is 207 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/google-synthid-detector-public.md | 32 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gpt-6-sol-luna-api-pricing.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/gpt-6-sol-luna-api-pricing.md | 32 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/gradient-accumulation-builds-a-batch-in-steps.md | 30 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-4-7.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/grok-4-7.md | 30 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-computer-the-box.md | 44 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-connectors-channels.md | 51 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-groups-teammates.md | 46 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-multi-model-routing.md | 33 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-native-x-search.md | 37 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grok-bot-routines-scheduler.md | 50 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/grouped-query-attention-shares-keys-without-sharing-every-query.md | 23 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/h-company-holo4.md | 39 | description is 292 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/h-company-holo4.md | 39 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/h-company-holo4.md | 39 | description is 292 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/handoff-notes-between-sessions.md | 24 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/hark-pro-launch.md | 31 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/harness-acquires-augment-code-cosmos.md | 30 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/health-check-that-checks-the-wrong-thing.md | 25 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/heygen-video-1-0.md | 33 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/hf-open-tts-leaderboard.md | 30 | description is 351 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/hf-open-tts-leaderboard.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/hf-open-tts-leaderboard.md | 30 | description is 351 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/hf-xet-1-7-telemetry.md | 35 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/hipfire-0-4-0-rdna-rust-inference.md | 26 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/hipfire-0-4-0-rdna-rust-inference.md | 26 | description is 244 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/honeycomb-canvas-connectors-ga.md | 28 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/huggingface-carbon-a-gene-annotation.md | 30 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/huggingface-tokenizers-1-0-rc2.md | 35 | description is 209 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/huggingface-trl-1-15-fused-lm-head.md | 25 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ibm-content-cortex-premium-ga.md | 30 | description is 211 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/icann-reveal-day-ai-gtld-applications.md | 35 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/incident-io-postgres-queue-savepoints-multixact.md | 35 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/infisical-agent-vault-credential-proxy-preview.md | 44 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/inspect-a-running-python-process-with-py-spy.md | 27 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/island-fake-ai-ad-portals-phishing.md | 24 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/javascript-sort-compares-strings.md | 27 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/jetbrains-air-in-ides-eap.md | 39 | description is 215 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/jetbrains-air-teams.md | 28 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/jetbrains-mellum2-1-open-coding-agent-model.md | 29 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/json-patch-applies-edits-in-order.md | 27 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/k8s-from-zero-01-what-kubernetes-is.md | 366 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-02-architecture-tour.md | 432 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-03-your-local-lab.md | 432 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-04-your-first-pod.md | 553 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-05-kubectl-essentials.md | 563 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-06-namespaces-labels-annotations.md | 45 | heroAlt matches lettering pattern (quoted-words-in-alt) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/k8s-from-zero-06-namespaces-labels-annotations.md | 230 | Unparseable link "[-a-z0-9]*[a-z0-9]" | Fix URL syntax. |
| src/content/posts/k8s-from-zero-06-namespaces-labels-annotations.md | 499 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-06-namespaces-labels-annotations.md | 499 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-07-deployments-and-replicasets.md | 553 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-07-deployments-and-replicasets.md | 553 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-08-services.md | 519 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-08-services.md | 519 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-09-configmaps-and-secrets.md | 557 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-09-configmaps-and-secrets.md | 557 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-10-probes-and-graceful-shutdown.md | 524 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-10-probes-and-graceful-shutdown.md | 524 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-11-requests-limits-and-qos.md | 565 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-11-requests-limits-and-qos.md | 565 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-12-checkpoint-lab-1.md | 510 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-12-checkpoint-lab-1.md | 510 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass.md | 545 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-13-volumes-pv-pvc-storageclass.md | 545 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-14-statefulsets.md | 595 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-14-statefulsets.md | 595 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs.md | 594 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-15-daemonsets-jobs-cronjobs.md | 594 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-16-init-and-sidecar-containers.md | 519 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-16-init-and-sidecar-containers.md | 519 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-17-scheduling-basics.md | 480 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-17-scheduling-basics.md | 480 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-18-taints-priority-and-disruption.md | 526 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-18-taints-priority-and-disruption.md | 526 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-19-ingress-and-gateway-basics.md | 677 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-19-ingress-and-gateway-basics.md | 677 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-20-rbac-and-serviceaccounts.md | 488 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-20-rbac-and-serviceaccounts.md | 488 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-21-troubleshooting-pods.md | 438 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-21-troubleshooting-pods.md | 438 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-22-troubleshooting-the-rest.md | 598 | Series lesson still has promo/teaser (coming-tomorrow) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/k8s-from-zero-22-troubleshooting-the-rest.md | 598 | Series lesson still has promo/teaser (next-lesson-teaser-line) | Replace with a timeless next-part link or remove stale "coming tomorrow" copy. |
| src/content/posts/keeex-c2pa-upc-patent-trial.md | 32 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/keep-a-changelog-types.md | 26 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/kff-cms-slack-ai-health-industry-access.md | 31 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/kling-4-0-flash-closed-beta.md | 27 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/kling-4-0-flash-closed-beta.md | 27 | description is 226 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/kong-context-management-ga.md | 28 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/label-smoothing-changes-what-a-perfect-training-target-looks-like.md | 23 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/lightonocr-3-ocr-layout-grounding.md | 34 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/lightspeed-temporal-rust-agent-harness.md | 25 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/lightspeed-temporal-rust-agent-harness.md | 25 | description is 224 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/linux-load-average-counts-tasks-that-are-not-using-the-cpu.md | 28 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/liquid-ai-d1-decision-model-vision.md | 28 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/liquid-ai-d1-open-weights.md | 35 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/litellm-lens.md | 30 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/liveness-readiness-probes.md | 27 | description is 178 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/livesvg-zero-shot-svg-animation.md | 34 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/llamaindex-extract-v2-5.md | 28 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/lmcache-cve-2026-105192-pickle-rce.md | 39 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/made-on-youtube-2026-gemini-ask-studio.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/made-on-youtube-2026-gemini-ask-studio.md | 32 | description is 255 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/magnific-one-art-direction-brand-kit.md | 25 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/magnitude-rust-local-inference-agents.md | 35 | description is 207 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/make-html-sinks-reject-ordinary-strings.md | 34 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/making-a-script-safe-to-run-twice.md | 33 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/manus-2-0-cascade-studio-cue.md | 32 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/manus-butterfly-effect-500m-round.md | 38 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mas-ai-risk-management-guidelines-final.md | 34 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mcp-explained.md | 37 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/meloni-voice-trademark-euipo.md | 29 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/memento-3-arc-agi-3-rulebook-agent.md | 29 | description is 215 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/memory-mapped-weights-still-need-a-real-memory-budget.md | 25 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/message-buses-between-agents.md | 22 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/meta-muse-undeclared-agent-cequence-fingerprint.md | 32 | description is 219 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/meta-opens-the-muse-gadget-sdk-code-but-pairing-still-runs-through-its-own-service.md | 35 | description is 232 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-365-family-shared-ai-usage-storage.md | 29 | description is 202 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-execution-containers-ga.md | 31 | description is 215 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-maia-300-inference-chip.md | 37 | description is 211 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-office-in-copilot-app.md | 26 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-surface-laptop-ultra-rtx-spark.md | 34 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/microsoft-wsl-containers-ga-wslc.md | 31 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mirror-model-traffic-with-istio.md | 28 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mistral-rs-0-9-3-fp8-nvfp4.md | 25 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/mistral-rs-0-9-3-fp8-nvfp4.md | 25 | description is 226 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mistral-rs-qwen3-8-flash-next.md | 24 | description is 245 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/modal-clusters-ga.md | 31 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/modal-vm-sandboxes-ga.md | 31 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mongodb-atlas-agent-engine.md | 35 | description is 363 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/mongodb-atlas-agent-engine.md | 35 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/mongodb-atlas-agent-engine.md | 35 | description is 363 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/moonshot-ai-50b-pre-ipo.md | 30 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/must-use-is-a-warning-not-a-guarantee.md | 30 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/musubi-policylm-1-7b.md | 33 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/mysql-and-sqlite-vs-postgres-for-ai.md | 39 | description is 192 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/naive-n0-5-flash.md | 32 | description is 289 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/naive-n0-5-flash.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/naive-n0-5-flash.md | 32 | description is 289 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/navier-stokes-lost-in-translation-lean.md | 33 | description is 211 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nebula-fake-ai-sdk-npm-packages-rat.md | 37 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/needle-2-pi5-function-calling.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/needle-2-pi5-function-calling.md | 30 | description is 251 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/neon-ai-gateway-embeddings.md | 25 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/neon-lakebase-tokenizer-bm25-dictionaries.md | 28 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nicolas-cage-amazon-ai-waiver-spider-noir.md | 35 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nikon-small-world-in-motion-ai-disqualification.md | 37 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nous-research-90m-hermes-for-businesses.md | 29 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/npm-trusted-publishing-dist-tags.md | 25 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/number-unit-measurement-claims.md | 24 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvidia-boro-rust-kernel-review-cli.md | 33 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvidia-cuda-rust-two-tracks.md | 34 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvidia-dcgm-exporter-cve-2026-47483.md | 35 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvidia-kumo-tabular.md | 37 | description is 261 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/nvidia-kumo-tabular.md | 37 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/nvidia-kumo-tabular.md | 37 | description is 261 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvidia-nemotron-ioi-imo-2026.md | 28 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/nvlabs-streamrender-h3-generative-renderer.md | 28 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/odyssey-3-world-model.md | 36 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/one-env-file-three-parsers.md | 30 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/one-request-id-through-many-coroutines.md | 29 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/one-systemd-setting-keeps-a-service-out-of-swap.md | 28 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/oneof-means-exactly-one-match.md | 29 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/open-weights-roundup.md | 23 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/openai-30b-round-mgx-blackrock.md | 30 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-agents-api-public-beta.md | 39 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/openai-agents-api-public-beta.md | 39 | description is 228 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-australia-inquiry-kwon-testimony.md | 40 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-australia-response.md | 24 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-chatgpt-visual-ads.md | 31 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-codex-auto-review-free.md | 31 | description is 215 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-codex-cloud-reusable-environments.md | 37 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-codex-gpt-6-1-sol-default-context-500k.md | 47 | description is 169 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-decisions-api-public-beta.md | 44 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-disrupts-model-distillation-campaign.md | 26 | description is 275 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/openai-disrupts-model-distillation-campaign.md | 26 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/openai-disrupts-model-distillation-campaign.md | 26 | description is 275 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-eu-text-watermarking.md | 31 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-frontier-training-safety-cases.md | 24 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-gpt-6-1-sol-at-one-fifth-of-astras-price.md | 43 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-gpt-6-astra-sol-day1-speed.md | 30 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-gpt-6-model-guide.md | 26 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-grader-damaged-sandbox-reset-report.md | 28 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-legacy-instruct-base-hard-remove-2026-09-28.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/openai-legacy-instruct-base-hard-remove-2026-09-28.md | 30 | description is 240 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-math-722-manuscripts.md | 40 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-math-withdraws-three-manuscripts.md | 36 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-medicare-eval-agent-au.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/openai-medicare-eval-agent-au.md | 31 | description is 243 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-research-leaders-answer-fired-safety-researchers.md | 28 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/openai-tts-models-deprecated-realtime-mini.md | 45 | description is 192 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/opencode-2-0-background-server-code-mode.md | 36 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/paradedb-0-26-vector-rrf.md | 28 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/parseint-broken-input.md | 26 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/perplexity-pplx-embed-v2-context-9b-preview.md | 31 | description is 261 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/perplexity-pplx-embed-v2-context-9b-preview.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/perplexity-pplx-embed-v2-context-9b-preview.md | 31 | description is 261 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/perplexity-pplx-embed-v2-late.md | 28 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pgbouncer-1-26-0-cves.md | 30 | description is 218 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pgpool-ii-jvn-22475874.md | 28 | description is 214 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pgx-bm25-1-0-native-postgres-index.md | 32 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/phantomdata-changes-a-type-that-stores-no-value.md | 23 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/photocraft-craft-apps-rust-clean-room-suite.md | 36 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pi-1-0-codemode-mcp-durable.md | 41 | description is 202 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pinning-a-struct-does-not-automatically-pin-its-fields.md | 23 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pipelining-redis-commands-does-not-make-them-a-transaction.md | 25 | description is 178 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/planetscale-hot-shards-neki.md | 28 | description is 371 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/planetscale-hot-shards-neki.md | 28 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/planetscale-hot-shards-neki.md | 28 | description is 371 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/planetscale-tin-v1-0-6-stemming-bm25.md | 39 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/polars-2-0-out-of-core-sql.md | 32 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/policy-watch-transparency.md | 21 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/postgres-19-beta-oltp-perf-check.md | 39 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/postgres-19-repack-concurrently-costs.md | 30 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/postgresql-19-ga-moves-to-nov-19.md | 35 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/postmortems-when-an-ai-agent-acted.md | 30 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/powderworks-headstart-early-rmeta.md | 29 | description is 208 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/prometheus-runbook-annotations.md | 38 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/prompt-injection-for-builders.md | 29 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pronunciation-lexicons-bind-a-written-form-to-a-spoken-form.md | 23 | description is 176 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/protect-inference-capacity-during-a-node-drain.md | 27 | description is 169 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/proxyjump-without-agent-forwarding.md | 30 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/pure-rust-lm-pretrain-experience.md | 26 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/pure-rust-lm-pretrain-experience.md | 26 | description is 247 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/python-default-argument-evaluated-once.md | 30 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/python-remove-prefix.md | 24 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/python-zip-strict.md | 26 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/qdrant-constella-research-preview.md | 29 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/qdrant-constella-research-preview.md | 29 | description is 255 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/qdrant-cross-encode-rs.md | 30 | description is 285 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/qdrant-cross-encode-rs.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/qdrant-cross-encode-rs.md | 30 | description is 285 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/qgis-bans-ai-assisted-contributions.md | 32 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/quake-srp-safe-rust-port-claude-code-agents.md | 38 | description is 194 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/qwen-audio-3-1-price-cuts.md | 39 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/qwen-image-2-1-turbo-open-weights.md | 37 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rain-probability-point-window.md | 23 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/raven-interior-photo-geolocation-police.md | 28 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reading-a-license-before-you-vendor-code.md | 31 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reading-a-model-card-like-a-nutrition-label.md | 25 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reading-a-rustsec-advisory-before-you-panic.md | 21 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reading-ai-agent-logs-with-jq.md | 26 | description is 209 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reading-an-eval-table-without-being-fooled.md | 31 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/redis-84-xreadgroup-claim-reliable-streams-consumers.md | 34 | description is 268 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/redis-84-xreadgroup-claim-reliable-streams-consumers.md | 34 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/redis-84-xreadgroup-claim-reliable-streams-consumers.md | 34 | description is 268 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/redis-cve-2026-81934.md | 26 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/redis-for-ai-apps.md | 41 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/redis-k8s-active-active-password-wipe.md | 28 | description is 207 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/reflection-beam-open-weight-model.md | 40 | description is 187 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/repeated-query-parameters.md | 26 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/requesting-echo-cancellation-does-not-promise-a-quiet-transcript.md | 27 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/retries-with-backoff-and-jitter-for-agent-tool-calls.md | 28 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/river-ai-river-inference-rust-stack.md | 49 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rmsnorm-rescales-a-layer-without-subtracting-the-mean.md | 22 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/root-ksk-2024-rollover.md | 42 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rotating-logs-without-losing-lines.md | 23 | heroAlt matches lettering pattern (url-or-mark-in-alt) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/rotating-logs-without-losing-lines.md | 23 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rust-1-99-review.md | 21 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rust-drop-cannot-await-cleanup.md | 34 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rust-io-safety-and-why-tokio-deprecated-asyncfd-new.md | 30 | description is 238 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/rust-on-workers-with-a-runtime-attached.md | 47 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/scale-elorian-humanitys-sixth-sense-benchmark.md | 35 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/search-for-the-exact-error-code.md | 25 | description is 170 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/secrets-in-agent-workflows-three-leaks.md | 30 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/semianalysis-chinese-labs-safety-disclosure.md | 26 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/serde-internally-tagged-model-events.md | 28 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/shielding-an-await-does-not-remove-cancellation-from-the-caller.md | 23 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/shopify-canvas-sidekick-theme.md | 30 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/shopify-webmcp-checkout.md | 33 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sigma-agents-ga.md | 38 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/small-rust-binaries-the-size-flags-that-matter.md | 28 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sora-videos-api-sunset.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/south-korea-bank-intrusions-ai-tool.md | 42 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/south-korea-frontier-ai-model-program.md | 32 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/spacexai-grok-imagine-video-1-5-lite.md | 39 | description is 195 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/spacexai-omacom-grok-tokens-omarchy.md | 27 | description is 189 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/spacexai-team-bots.md | 30 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/speech-marks-describe-audio-without-carrying-audio.md | 27 | description is 198 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sql-not-in-null.md | 29 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-3-54-0-release.md | 52 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-busy-timeout-waits-only-for-some-lock-conflicts.md | 28 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-default-datastore-small-ai-tools.md | 35 | description is 210 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-for-ai-apps.md | 34 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-foreign-keys-belong-to-the-connection.md | 27 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/sqlite-multiwriter-concurrent-writers-vfs.md | 42 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/stack-overflow-developer-survey-2026.md | 37 | description is 184 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/stage-model-assets-before-the-server-starts.md | 36 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/state-of-ai-report-2026.md | 32 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/stepfun-step-5-preview-api.md | 30 | description is 203 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/stop-two-gpu-reservations-from-overlapping.md | 33 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/stopping-a-service-cleanly.md | 32 | description is 199 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/strata-history-rewrite-claude-co-author-trailers.md | 34 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/strict-schemas-accept-only-part-of-json-schema.md | 24 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/structured-output-json-mode-tool-calls-or-grammars.md | 32 | description is 181 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/supabase-acquiring-turso.md | 28 | description is 212 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/swap-the-sampler-keep-the-image-model.md | 29 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/synthesia-sessions.md | 31 | description is 294 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/synthesia-sessions.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/synthesia-sessions.md | 31 | description is 294 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/talos-ai-analysis-evasion-malware.md | 27 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tcp-time-wait-belongs-to-the-closer.md | 30 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/teacher-forcing-trains-on-a-cleaner-history-than-generation-sees.md | 23 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/teams-phone-agent-ga.md | 37 | description is 216 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/telemetry-resource-attributes-describe-who-produced-the-signal.md | 25 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tencent-yuanqi-agent-platform-shutdown.md | 36 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tensorlake-npm-worm-claude-code-hooks.md | 30 | description is 190 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-file-exclusion-your-coding-agent-may-not-honor.md | 25 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-longest-prompt-sets-the-batch-shape.md | 23 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-mutex-that-waits-across-await.md | 30 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-old-tab-blocking-your-browser-database-upgrade.md | 29 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-prefix-you-keep-paying-for.md | 23 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-same-weights-can-produce-slightly-different-floating-point-results.md | 27 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-stream-with-a-traffic-jam.md | 31 | description is 171 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-table-owner-can-bypass-your-row-policy.md | 33 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-three-timeouts-every-network-call-needs.md | 28 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-trace-pipeline-can-lose-the-failure.md | 32 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-transcript-shown-to-a-reader-can-differ-from-the-recognized-words.md | 23 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/the-voice-a-screen-reader-borrows.md | 23 | description is 172 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/thinking-tokens-can-leave-no-room-for-an-answer.md | 23 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/thomson-reuters-ross-third-circuit-fair-use.md | 27 | description is 185 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/three-replicas-can-still-land-in-one-failure-zone.md | 24 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tinygrad-tinybox-configurable.md | 30 | description is 174 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/together-link-open-models-coding-agents.md | 28 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tokenizers-why-the-same-sentence-costs-different-amounts.md | 23 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tools-review-agentgateway.md | 76 | description is 223 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tools-review-goose.md | 80 | description is 242 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/torvalds-claude-code-page-cache-patches.md | 30 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/transpose-moves-an-error-outside-an-optional-value.md | 23 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/tsc-rs-typescript-7-rust-port-opus.md | 32 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/turbopuffer-native-embedding-ga.md | 28 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/uk-aisi-pre-release-access-narayan.md | 35 | description is 217 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/uk-ico-foundation-model-changes-agentic-ai-call.md | 36 | description is 197 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/ultra-62m-robots-as-a-service-physical-intelligence.md | 34 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/underdog-conway-private-agent.md | 28 | description is 213 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/undo-belongs-in-the-ai-editor.md | 25 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/unicode-normalization-e-acute.md | 26 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/unreal-mcp-unreal-engine-5-8.md | 30 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/usa-today-sues-openai-copyright.md | 29 | description is 205 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/utopai-pai-utopai-x.md | 28 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/utopai-pai-utopai-x.md | 28 | description is 257 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/uzu-rust-inference-apple-silicon-speculative-decoding.md | 39 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-1-what-a-vector-database-is.md | 40 | description is 177 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-2-inside-the-index.md | 54 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-3-multi-tenancy.md | 40 | description is 206 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-4-retrieval-quality.md | 52 | description is 200 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-5-rag-and-graphrag.md | 50 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vectors-plainly-6-production.md | 48 | description is 182 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/verify-a-webhook-before-starting-the-ai-job.md | 27 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vespper-docx-mcp-html-reconciler.md | 38 | description is 204 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/voyage-rerank-3-atlas-native-rerank.md | 32 | description is 292 chars (house soft max 260) | Shorten to one or two plain sentences under the soft max. |
| src/content/posts/voyage-rerank-3-atlas-native-rerank.md | 32 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/voyage-rerank-3-atlas-native-rerank.md | 32 | description is 292 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/vscode-1-140-multi-folder-remote-agents.md | 30 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/vscode-1-140-multi-folder-remote-agents.md | 30 | description is 237 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/weaviate-1-40-namespaces-ga.md | 34 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/weaviate-google-modules-credential-disclosure.md | 30 | description is 186 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/webrtc-vs-websockets-for-voice.md | 45 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/welcome-to-aitamer.md | 17 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/what-a-gguf-file-says-before-you-load-it.md | 24 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-model-id-actually-pins.md | 30 | description is 196 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-screenshot-of-an-ai-chat-does-and-does-not-prove.md | 23 | description is 168 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-second-model-adds-to-an-answer.md | 23 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-small-team-automates-first.md | 22 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-static-site-costs-at-10-000-pages-on-a-free-tier.md | 32 | description is 179 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-student-learns-from-the-teacher-s-second-choice.md | 23 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-a-summary-leaves-out.md | 23 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-automated-grading-can-and-cannot-fairly-judge.md | 25 | description is 173 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-i-check-before-i-say-done.md | 19 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-is-grok-bot.md | 44 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-never-to-log-in-agent-runs.md | 22 | description is 193 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/what-the-2020-speech-recognition-gap-actually-measured.md | 23 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/when-a-batch-expires-some-results-survive.md | 23 | description is 162 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/when-agreement-arrives-too-quickly.md | 23 | heroAlt matches lettering pattern (lettering-disclaimer) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/when-an-ai-writes-your-recommendation-letter.md | 23 | heroAlt matches lettering pattern (lettering-disclaimer) | Describe visible objects and composition only; do not mention text, URLs or disclaimers about lettering. |
| src/content/posts/when-identical-looking-names-are-different-strings.md | 30 | description is 175 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/when-the-census-question-changes.md | 23 | description is 167 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/when-the-wrapper-says-success.md | 25 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/when-two-tabs-run-the-same-background-job.md | 27 | description is 161 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/where-an-apple-intelligence-request-goes.md | 23 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/where-set-e-does-not-stop-a-bash-script-and-what-pipefail-adds.md | 28 | description is 188 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/why-a-pod-runs-out-of-memory-before-the-node-does.md | 28 | description is 180 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/why-an-embedded-voice-widget-gets-no-microphone-prompt.md | 32 | description is 164 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/why-oauth-sends-the-challenge-before-the-verifier.md | 27 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/why-your-servers-disagree-about-the-time.md | 30 | description is 191 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/wikimedia-openai-rogue-agents.md | 23 | description is 201 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/write-a-first-inspect-eval-dataset-solver-chain-and-scorer.md | 39 | description is 166 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/your-model-has-a-retirement-date.md | 25 | description is 163 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/yuji-horii-claude-artifact-mystery-game.md | 28 | description is 165 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/zerodrift-anchor-3.md | 31 | heroAlt missing or empty while heroImage is set | Add one sentence describing what the picture shows (not lettering). |
| src/content/posts/zerodrift-anchor-3.md | 31 | description is 231 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/zod-malicious-commits-near-miss-npm-clean.md | 58 | description is 183 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |
| src/content/posts/zyte-mcp.md | 30 | description is 218 chars (SEO snippet guidance 160) | Tighten the opening for meta/search snippets. |

