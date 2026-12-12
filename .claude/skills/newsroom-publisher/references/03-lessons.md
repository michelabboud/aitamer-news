# 03. Adding a lesson

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `docs/guides/series-and-diagrams-for-bots.md`, `docs/guides/lesson-kits.md`, `scripts/lessonkit/README.md`, `docs/guides/lesson-review.md`, `docs/guides/code-rails.md`, `POST.md` ("Diagrams", §10, §11).

A lesson is an ordinary post with `series` + `series_order`, usually with diagrams, code rails and a lesson kit. The series row must already exist (ch. 04).

## 1. The post

- File: `src/content/posts/<series-prefix>-<NN>-<topic>.md`, e.g. `k8s-from-zero-30-kubelet-cri-and-containerd.md`, `containers-from-zero-07-a-small-multi-container-app.md`.
- Frontmatter additions:

```yaml
series: k8s-from-zero
series_order: 30
section: devops
subsection: kubernetes
tags: [k8s-from-zero, kubernetes, tutorial, kubelet]
lessonKit:
  id: k8s-30
```

- `series_order`: unique in the series (drafts and scheduled parts included), starting at 1, no gaps. If the series has `arcs`, the order must sit inside the arc plan or the build fails.
- `pubDate`: one part per day at the series slot. On aitamer.news lessons use `T22:00:00Z` (00:00 Israel winter time). Merging early is fine; publishing early is not.
- **No teasers in the body**: no "Next: part 8 tomorrow", "stay tuned", closing link to the next part. The page renders the next lesson itself. `npm run check:teasers` (in `check:posts`, warning) lists them. References inside an explanation ("part 5 covers JSONPath") are fine.
- Wildness for lessons: usually 1, with `verified` stating what was checked (docs) and that sample output is illustrative when no lab log is attached.
- Lesson shape and the publication quality gate: `docs/guides/lesson-review.md` §7 (no open P0/P1, commands inspected, destructive steps labeled with how to reverse, prerequisites with pinned versions, expected results and troubleshooting, a short exercise, date audit). Findings go to the series issue register (`docs/reviews/k8s-from-zero-issue-register.md` for K8s).

## 2. Code boxes and code rails

Plain fenced blocks with a language. Optional left-hand rail (explain / link / calc):

````markdown
```bash rail=get-nodes
kubectl get nodes -o wide
```

```rail
id: get-nodes
items:
  - kind: explain
    label: Explain this command
    lines:
      - token: kubectl
        text: The Kubernetes command-line client.
  - kind: link
    label: kubectl get reference
    href: https://kubernetes.io/docs/reference/kubectl/generated/kubectl_get/
```
````

Rules: `rail=<id>` lowercase slug unique in the post; every rail id needs one sidecar and vice versa (mismatch fails the build); values are plain text (quote values with `:` or `#`); never raw HTML `<pre>` in a post with rails. `calc` is a stub. Registry: `RAIL_REGISTRY` in `src/lib/code-rail.ts`.

## 3. Diagrams

- Path: `public/diagrams/<post-slug>/<name>.svg` (one folder per post, lowercase hyphen names).
- In the post: `![What the diagram shows, in a sentence](/diagrams/<post-slug>/<name>.svg)`; alt describes the idea, not the shapes; place after the first paragraph of the section it explains.
- Allowed: shapes, text, gradients, markers, clip paths, masks, patterns, simple filters; `href="#id"` and `url(#id)` only; one `<style>` with plain CSS, `@keyframes`, `@media`.
- Refused: links, `<use>`, embedded images, `foreignObject`, scripts, event handlers, SMIL (`animate`, `set`, `animateTransform`), external fonts, CSS comments/escapes, child combinator `>`, vendor prefixes, `transition`, animation in `style=""`.
- Animation must stop under `prefers-reduced-motion: reduce` (same selector after the rule, a global `* { animation: none !important; }`, or animate only under `no-preference`).
- Draw your own background or add `@media (prefers-color-scheme: dark)`; add a `viewBox`.
- Limits: 200 kB, 4,000 elements, 64 nesting levels per file; 20 MB and 2,000 diagrams site-wide.
- `npm run check:diagrams` names every problem; the build ships the checker's clean rewrite (`check:diagrams:dist`).
- **Deadline:** a live post with a missing diagram fails the deploy's link check and stops publishing for everyone. Diagrams must be on `main` at least one hour before `pubDate`; if not, move the `pubDate` first.

## 4. Lesson kits (cheat sheet, homework, answer key PDFs with QR codes)

| Path | What |
|---|---|
| `src/lessonkits/<id>.json` | Kit copy (e.g. `k8s-30.json`, `containers-07.json`). Copy `k8s-02.json` as the template. |
| `src/lessonkits/<id>/lab/` | Optional lab files, zipped as `aitamer-<id>-lab.zip`. |
| `src/lessonkits/art/` | Legacy committed cover art. **New JPEGs here are rejected by kits admission**; use the cache or hero fetch. |
| `.cache/lessonkit-art/` | Gitignored cover-art cache. |
| `public/lessonkits/aitamer-<id>-{cheatsheet,homework,answer-key}.pdf` | Built PDFs, committed. |
| `scripts/lessonkit/` | `build.mjs`, `render.mjs`, `art.mjs`, `series.mjs`, `shellwrap.mjs`, `utm.mjs`, `templates/`. |

Steps:

1. Copy `src/lessonkits/k8s-02.json` to `src/lessonkits/<id>.json`; rewrite it from the lesson post. Copy facts and commands **verbatim**; drop an exercise whose answer the post does not support.
2. `art.file`: a logical path like `art/art-<id>.jpg`; the builder resolves committed file → `.cache/lessonkit-art/<basename>` → downloads the lesson post's `heroImage` via `lesson.source`. The build stamps `art.credit` (`© https://aitamer.news`); never bake it in.
3. `lesson.seriesSlug` + `lesson.number` = the post's `series` + `series_order`; the build prints the badge label from `src/data/series.json` ("Kubernetes from Zero · Under the Hood 4 of 12 · Lesson 30") and fails if the series or arc is missing. Labels say Lesson, never Part. `kit.place` in the series row sets "Cluster"/"Host".
4. `next`: `title`, `summary`, `url`. Until the next lesson is live, point `url` at the series page; timeless wording, no "tomorrow".
5. Build (needs Chrome/Chromium; `puppeteer-core` downloads none):

```bash
CHROME_PATH=/usr/bin/google-chrome npm run build:lesson-kits -- k8s-30 --preview   # review copy, never commit
CHROME_PATH=/usr/bin/google-chrome npm run build:lesson-kits -- k8s-30             # final
# --out-dir /tmp/out for dry runs, --keep-html for debugging
```

6. Open every page. Every page carries the lesson URL with UTM tags (`utm_source=lessonkit`, `utm_medium=pdf`, `utm_campaign=<id>`, `utm_content=cheatsheet|homework|answer-key`), a QR code of the same URL, "Free to share with credit: © aitamer.news", and the next-lesson teaser. **Decode every QR** (e.g. `pdftoppm -r 200 -png file.pdf p && zbarimg p-1.png`) and confirm it matches the printed URL.
7. The page lists only files that exist; no files means no box.

## 5. How a lesson ships (lanes)

ADR 0055: `grok/*` (Grok App) and owner-account `cursor/*` PRs may carry, besides the post: `src/lessonkits/<slug>.json`, `public/lessonkits/<slug>-{answer-key,cheatsheet,homework}.pdf`, `public/diagrams/<post-slug>/<name>.svg` and `src/data/series.json`. Max 200 assets, 20 MiB each. No deletes, symlinks, executables, scripts, workflows or other site code. PDFs are structure-checked with `pdfinfo`. The older separate lanes (`series/<name>`, `diagrams/<post-slug>`, Grok App only) still work. Weekly K8s batches on aitamer.news are 7 lessons per PR, merged in order.
