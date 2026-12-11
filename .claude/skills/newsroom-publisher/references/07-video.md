# 07. Videos

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Two kinds: **third-party YouTube embeds** (`video` field) and **our own self-hosted videos** (`selfHostedVideo` field). Repo truth: `POST.md` §2, `docs/guides/video-protocol.md`, `src/components/VideoEmbed.astro`, `src/components/SelfHostedVideo.astro`, `functions/videos/[[path]].js`. Ops truth: `aitamer-news-ops/youtube/embed-policy.md`, `allowlist.csv`, `legal-rulings.md`.

## A. YouTube embed (12 live posts used it on 11 Dec 2026)

```yaml
video:
  youtube: dQw4w9WgXcQ      # the 11-character id, never a URL
  title: "Launch keynote"
  channel: "Vendor X"
```

Gate (all must hold; YouTube Desk proposes, **Legal & Rights + EIC approve each embed**):

1. Uploader on the ops allow-list `allowlist.csv` with `verified_official = yes` (independent creators need their own cleared row).
2. Uploader is the rights holder (official company/event channel); no reuploads, mirrors, fan or clip channels. Media channels: Legal per video.
3. Embedding enabled: `https://www.youtube.com/oembed?url=https://www.youtube.com/watch?v=<ID>&format=json` returns 200 and `author_url` matches the allow-listed channel.
4. Not age-restricted; not Made for Kids.
5. The post stands on its own reporting (summary, written primary source, independent sources); short attributed quotes only.

Never: download, rehost, clip, cache, screen-record, extract captions or transcripts (**no `yt-dlp`**, not even `--skip-download`), overlay the player, use a YouTube thumbnail as a hero. Quotes come from the uploader's written sources or a human who watched.

How it renders: click-to-load button; only after a click does the `youtube-nocookie.com` iframe load. `VideoObject` JSON-LD is emitted. No ads on video-centric posts (`noAds` is a policy, not a field today).

## B. Our own explainer video (self-hosted; on 11 Dec 2026 one live post, the LEANN pilot)

Production is ops-side (`docs/guides/video-protocol.md` §6–7): script with claim list → Fact ruling → Legal ruling → Kokoro `af_heart` narration → 5–8 text-free house-style images → plates → clips → render 1920×1080 + 1280×720 H.264, AAC, `+faststart`, caption-free → WebVTT captions → QA (faster-whisper transcript, contact sheet, ffprobe, loudness). $0 tooling by default; paid tools need the owner's OK. 2–3 minutes, end card "Read more at aitamer.news", no third-party footage, logos or music.

R2 (the post hero's bucket), keys under `videos/<key>/`, each written once:

- per version: `<stem>-1080p.mp4`, `<stem>-720p.mp4`, `<stem>.en.vtt`, `<stem>.manifest.json` (with `supersedes`);
- per folder (first version only): `<key>-poster.webp`, `<key>-poster.jpg` (1280×720), `art/01.jpg`…

Upload create-only (no HEAD/GET first), then read back every key: 200, correct type, `immutable`, sha256 match, and **206** on a Range request for both MP4s; save `readback.txt`.

Frontmatter (only change in the repo):

```yaml
selfHostedVideo:
  key: leann-explainer
  stem: leann-explainer-v2        # optional, defaults to key; a re-cut gets a new stem
  title: "This vector index throws away its vectors"
  description: "A 2:32 explainer on how LEANN recomputes embeddings at search time."
  durationSeconds: 152
  uploadDate: "2026-10-27"
  disclosure: "AI use: narration is a synthetic voice (Kokoro-82M). The illustrations were made with AI for aitamer.news. The script was written and checked by the aitamer.news desk."
```

Disclosure line is Legal's exact text; do not shorten it. Captions are **never** placed under `public/`: the Pages Function captions proxy serves `/videos/<key>/<stem>.en.vtt` (bot bucket) or `/videos/media/<key>/<stem>.en.vtt` (media bucket), GET/HEAD only, ≤ 1 MB, upstream 200 only (`public/_routes.json` routes only `/videos/*` to it). CSP `media-src` allows both owned hosts (`scripts/csp-headers.mjs`). A video that changes facts on a live post also gets a dated `corrections` entry.

YouTube channel `@aitamernews` is pending; uploads need their own Legal gate, Private first, captions as a file; bots never hold the channel password.
