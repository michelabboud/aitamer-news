# 05. Hero images and house art

> Reference implementation: aitamer.news. Paths, hosts, identities, ids and ADR numbers in this chapter are that site's. On another site, take each value from its `sites/<site>.md` and treat the rule, not the name, as the standard.

Repo truth: `docs/guides/hero-procedure.md` (the one procedure), `docs/guides/hero-image-style.txt` (the prompt), `docs/guides/grok-news-posting.md` §3–4, ADR 0020, 0024, 0028, 0038 (historical), 0039 (current: dual format by default), 0043, 0045.

## Rules

- Every public post has a hero. Section SVG covers (`public/covers/`) are an emergency fallback only.
- House style: hand-made **cut, torn and layered paper**, matte, soft shadows, muted ink-and-paper palette (slate/steel/dusty blue, muted teal, navy, cream, ivory, sand, rusty red, sulfur yellow, coral), one clear article-specific metaphor plus at most two supporting elements, generous negative space.
- Exclude: any lettering from the model (path B), logos, product UI, screenshots, flags, recognizable people, photorealism, glossy 3D, neon, busy circuitry, YouTube thumbnails, vendor images. Do not depict an announced feature as tested.
- Exactly **one** site mark: `© https://aitamer.news`, bottom-right, ~20 px, 24 px inset.
- Final JPEG exactly **1600×900**; WebP **960 wide** from the stamped JPEG; same basename and hash.
- Key: `heroes/<slug>-<first 8 hex of the stamped JPEG's SHA-256>.jpg` and `.webp`. Series heroes: `heroes/series-<slug>-<hash8>.jpg`.
- Bot posts use `https://bots.aitamer.news/` (bucket `aitamer-bots`); original/desk-writer media uses `https://media.aitamer.news/` (bucket `aitamer-media`). A bot never writes `aitamer-media`.
- `heroAlt`: one true sentence about the **uploaded** image after looking at it (write at most 290 characters; the schema maximum is 300). Fix wrong alt text without regenerating.
- **Never** re-stamp or re-upload a live hero; never overwrite or delete.

## Procedure (path B, deterministic stamp; used by Grok bots, Claude, Cursor)

```bash
set -euo pipefail
WORK=/path/to/run; SLUG=my-post
ORIGINAL="$WORK/hero-original.jpg"; PACKED="$WORK/hero-packed.jpg"
FINAL="$WORK/hero.jpg"; WEBP="$WORK/hero.webp"; RECEIPT="$WORK/hero-stamp-receipt.json"

# 1. Prompt = hero-image-style.txt with SITE MARK/EXCLUDE/OUTPUT swapped for the no-lettering
#    paragraphs (see its CALLER INSTRUCTIONS), plus one truthful SUBJECT: line. Save output untouched.
sha256sum "$ORIGINAL" | tee "$WORK/hero-original.sha256"

# 2. Pack a 16:9 source to exactly 1600x900 (any other ratio: regenerate)
test ! -e "$PACKED" && ffmpeg -v error -nostdin -i "$ORIGINAL" \
  -vf "scale=1600:900:force_original_aspect_ratio=increase:flags=lanczos,crop=1600:900" \
  -frames:v 1 -q:v 2 -map_metadata -1 -update 1 "$PACKED"

# 3. Stamp last (refuses existing lettering: regenerate, never bypass)
node scripts/stamp-hero.mjs --in "$PACKED" --out "$FINAL" --receipt "$RECEIPT"
ffprobe -v error -select_streams v:0 -show_entries stream=codec_name,width,height -of csv=p=0 "$FINAL"  # mjpeg,1600,900

# 4. Key
HASH=$(sha256sum "$FINAL" | cut -c1-8); KEY="heroes/${SLUG}-${HASH}.jpg"; WEBP_KEY="heroes/${SLUG}-${HASH}.webp"

# 5. WebP: lowest of q78/84/90/95 with SSIM >= 0.95 (copy the loop from hero-procedure.md "Web version")
```

Path A (model draws the mark) is for models that draw it reliably (Codex imagegen): up to three tries, then fall back to path B; never stamp a file that already has a mark.

Requirements: `ffmpeg` with `drawtext` (libfreetype), `ffprobe`, DejaVu Sans or Liberation Sans, Node ≥ 22.18, Python 3 + Pillow, AWS CLI v2. `npm test` runs `scripts/stamp-hero.test.mjs` and fails if these are missing.

## Upload (create-only), JPEG first, then WebP

```bash
export AWS_REQUEST_CHECKSUM_CALCULATION=WHEN_REQUIRED AWS_RESPONSE_CHECKSUM_VALIDATION=WHEN_REQUIRED
aws --profile "$AWS_PROFILE" --region auto --endpoint-url "$R2_ENDPOINT_URL" s3api put-object \
  --bucket "$R2_BOT_BUCKET" --key "$KEY" --body "$FINAL" --content-type image/jpeg \
  --cache-control 'public, max-age=31536000, immutable' --if-none-match '*' --no-cli-pager > "$WORK/upload-jpeg.json"
# same for $WEBP_KEY with --content-type image/webp
curl -fsS --dump-header "$WORK/h.txt" "https://bots.aitamer.news/$KEY" -o "$WORK/rb.jpg" && cmp "$FINAL" "$WORK/rb.jpg"
```

- Credentials: a bucket-scoped R2 S3 key in a private AWS profile (`aitamer-grok` for the Grok lane). Env names only: `AWS_PROFILE`, `R2_ENDPOINT_URL`, `R2_BOT_BUCKET`, `R2_MEDIA_BUCKET`. Never paste values anywhere.
- **Never HEAD/GET the WebP URL before uploading it**: Cloudflare caches the 404 for about four hours. If you did, read back with a throwaway `?verify=` query.
- 403 = credential/config problem (ask the owner). 412 = key exists: stop, compare sha256, never remove `--if-none-match`.
- Ops-side helper on the box: `node "$R2_PUT" <file> <key>` (create-only signer described in `docs/guides/video-protocol.md` §9). It is not in the repo.
- Keep the original, its `.sha256`, the packed file, the receipt and crops **with the run** (never in the repo, never on the media host).
- `npm run check:media` must show both formats 200 with the right types.

## How the site serves it

`heroImage` keeps the JPEG URL. Article, cards and homepage derive the WebP automatically (`src/lib/media.ts`, `src/lib/responsive-hero.ts`); JPEG is the fallback, social card and feed image. `src/lib/hero-webp-catalog.ts` and `src/data/prepared-heroes.json` are the historical/prepared-variant catalogs (ADR 0038 superseded by 0039, 0043/0045): **content lanes never edit them**. Offline previews: `PUBLIC_MEDIA_BASE=/media-local` (JPEG only).

## In-body images

Upload to `posts/<slug>/<name>.jpg` on the **original media host** and write `![What it shows](https://media.aitamer.news/posts/<slug>/<name>.jpg)`. Machine-author body images are limited to that host. Same style rules; one idea each; never a repeat of the hero.

## Owner-approved image updates (portraits, avatars, local assets)

Separate `images/<description>` PR; the owner runs **Actions → Approve image PR** (`image-approval.yml`) with the PR number and full head SHA (`docs/guides/owner-image-approval.md`). Never mixed with articles.
