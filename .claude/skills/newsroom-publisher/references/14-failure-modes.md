# 14. Failure modes and fixes

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

| Symptom | Cause | Fix |
|---|---|---|
| Every deploy red after a merge | A post merged on red (e.g. repo hero path `public/heroes/`, missing diagram, bad frontmatter) | Never merge on red. Revert/fix in a new PR immediately; a red `main` stops publishing for everyone. |
| `publisher-paths` fails: `outside the … lane` | A file the lane does not allow (test, code, pins from Grok, series + post mixed in `series/`) | Split into the right lane; code goes to the owner lane. |
| `is a bot branch (cursor/)` | Path rules apply to Cursor branches | Only ADR 0055 publishing data may change. |
| `this event's sender is someone else` | Wrong identity pushed | Only the lane's App pushes its branch. |
| `criss-cross` | Branch merged another branch | Rebuild from current main, cherry-pick commits. |
| `no post is named <slug>` | Diagrams before their post | Merge the post first. |
| `series_order N is outside the arc plan` | Course arcs not extended | Owner-lane PR changing `series.json` **and** `src/lib/series.test.ts`. |
| `stamp-hero` exit 2 "existing lettering" | Art has text | Regenerate clean art; never crop/blur to bypass. |
| WebP 404 right after upload | URL was requested before upload (edge cached 404 ~4 h) | Read back with `?verify=`; recheck later; never re-upload. |
| R2 412 | Key exists | Stop; compare sha256; same = already uploaded; different = new hash/stem. |
| R2 403 | Credential scope/config | Owner fixes the scoped key. |
| Builder exit 1 | Schema, style, word count, dead/unsourced links | Give `retryPrompt` to the writer, `--attempt 2`; then hand off. |
| `check:candidate` stale | Corrections not committed | Commit, re-run. |
| Admission restarted | Someone pushed during admission | Do not push while it runs. |
| Admission 504 / queued runner | GitHub service | Wait; inspect the run; finalizer retries every 5 min. Never bypass. |
| Merged but not live | Future `pubDate`, late cron, or deploy failed | Check pubDate; owner/editor may dispatch `scheduled-publish.yml`; check the deploy run for the merge SHA. |
| Pin still showing after `until` | Static site, no rebuild yet | Nightly 00:10 Israel build or any merge clears it. |
| Reader-text warnings | Working notes in public text | Remove before PR. |
| Deploy secrets guard tripped | A literal secret variable name in a post | Write "an API token passed as an environment variable". |
| Repo guide contradicts another | Docs drift (see `sites/aitamer-news.md` "Known doc drift") | Newest ADR + enforced script wins; report the drift. |
