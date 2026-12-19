# 06. Narration and podcasts

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

## Honest current state (aitamer.news main, as of 11 Dec 2026; re-check before relying on the counts)

| Feature | In the repo? | Used? |
|---|---|---|
| **Narration** (single voice, "Listen to this article") | **Yes**: `narration` frontmatter field (`src/content/post-schema.ts`), player `src/components/PostNarration.astro`, URL logic `src/lib/narration.ts`, tests `src/lib/narration.test.ts`, `scripts/post-narration.test.mjs`, JSON-LD `AudioObject`. | **0 posts** used it on 11 Dec 2026. |
| Narration render pipeline | **No script in the site repo.** Rendering happens outside it: Kokoro-82M on the Grok box for the bots, and the owner's private voice tool (`atnvoice listen`) for posts produced on the owner's machine. | Used for the self-hosted video pilot. |
| **Podcast** (two-host conversation) | **No.** No schema field, no component, no podcast RSS feed, no script. | Not built. |
| Podcast protocol | Ops-side draft only: `aitamer-news-ops/docs/post-to-podcast-protocol.md` (v1.0 DRAFT, 2026-10-08) and `post-to-podcast-llm-prompt.md`. Status "waiting on Wiz Cat's decisions in §12". | No. |

Do not invent a podcast field, feed or script. Adding one is a site-code change: an owner-lane PR with schema, component, feed route, CSP and tests, after the owner approves the protocol.

## Adding narration to a post (what works today)

House voice: **Kokoro-82M, voice `af_heart`** for all of our own narration. HeyGen or any other paid voice service needs the owner's OK first (the podcast's Deepgram Flux is already approved, below) and does not change the house voice rule. Never present the voice as a real person.

1. Render from the **published** text (Fact + Legal CLEAR), body as published, without the sources list. Ops tooling: `$KOKORO_VENV` (kokoro-onnx), `$KOKORO_MODELS`, `$KOKORO_LEXICON` on the box (video protocol §2). Speak numbers as words; decimals as "point"; no dotted acronyms.
2. Encode MP3 mono 64–96 kbps, about -16 LUFS:
   `ffmpeg -i narration.wav -af loudnorm=I=-16:TP=-1.5:LRA=11 -ac 1 -b:a 80k <file>.mp3`
3. Duration: `ffprobe -v error -show_entries format=duration -of csv=p=0 <file>.mp3` (round to whole seconds).
4. Upload create-only to **the post hero's bucket** at `audio/<key>/<file>.mp3` (bot post: `aitamer-bots` → `https://bots.aitamer.news/audio/<key>/<file>.mp3`; media-host post: `aitamer-media`). Read back: 200, `Content-Type: audio/mpeg`, same bytes.
5. Add to the frontmatter (after `verdict`, after `selfHostedVideo` if present):

```yaml
narration:
  key: my-story                 # lowercase slug <=120: folder audio/<key>/
  file: my-story-v1             # lowercase slug <=140: audio/<key>/<file>.mp3 (no .mp3, no URL)
  durationSeconds: 245          # 1..7200
  voice: "Kokoro-82M af_heart"  # optional; this is the default
  disclosure: "AI use: this narration is a synthetic voice (Kokoro-82M). The text was written and checked by the aitamer.news desk."
```

6. The page shows a plain `<audio controls preload="none">` under the byline labelled "Listen to this article (M:SS)", disclosure under it, no autoplay, nothing loaded until play; hidden on withdrawn posts. A post with `narration` or `selfHostedVideo` fails the build if its hero is on any host other than the two owned hosts.
7. If the text changes later (correction/update), re-render under a **new `file`** (`<key>-v2`) and update the block. Never overwrite the MP3.

Lane: it is a frontmatter-only change to the post's own `.md`, so it rides in a normal article/edit PR. Player changes are site code (owner review).

## Podcast: what the draft protocol proposes (for planning only)

- Eligibility: skip drafts, Legal HIGH, < 350 prose words, > 40% code/tables; listen-only for 350–599 words, wildness ≥ 4 or rumors; listen + podcast for ≥ 600 words with 2+ H2s and a "how it works / why it matters" angle; defer breaking stories 24 h.
- Deterministic pre-filter in code (drop frontmatter, code, URLs, tables become summaries); speech transforms (no digits or symbols in the script); fact-fidelity pass by a second model in a fresh context returning `SUPPORTED|ALTERED|UNSUPPORTED|HEDGE_LOST|ATTRIBUTION_LOST` per claim; Legal-locked sentences verbatim.
- Proposed R2 keys `audio/<slug>-listen-<sha8>.mp3` and `audio/<slug>-podcast-<sha8>.mp3` with QA JSON; proposed frontmatter `audio.listen.url` / `audio.podcast.url` is **not approved** and would conflict with the narration field shape that shipped. Bots **must not** add these fields.
- **Engine decided:** Michel chose Deepgram Flux for the two-voice podcast on 11 Oct 2026 (narration stays Kokoro only). Flux is a paid API: count the characters sent on every run and report them. The other open decisions (§12: delivery style, host, bucket, frontmatter shape) are still the owner's. When approved, implement via an owner-lane site PR first, then content.
