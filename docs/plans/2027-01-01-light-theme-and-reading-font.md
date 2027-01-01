# Light theme and a choice of reading font

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

The reading typography report (`docs/reports/2026-09-28-reading-typography.md`, sections 2.3 and 3.3) found that some readers do better with dark text on light, above all older readers and people in bright rooms, and that no single font is fastest for everyone. Both ideas have been in `BACKLOG.md` since 2026-09-28. Text size and line spacing have shipped since then, in the "Text settings" menu on articles. Theme and font are what is left.

## What exists today

- The site is dark only: `color-scheme: dark` in `global.css`, and a dark `theme-color` in `BaseLayout.astro`.
- Colors are tokens in `src/styles/bestiary-tokens.css`, but some components and pages still write their own values.
- `src/scripts/article-tools.ts` stores text settings in `localStorage` and restores them. The reader library's backup includes them.
- Diagrams, covers and sponsor images were drawn for the dark page.

## Scope

1. A light set of values for every color token, built on the pair the report names: `--night` text on `--bone`.
2. A Theme choice for the whole site: dark, light, or match the device.
3. A Font choice for article text: the current grotesk, or a serif.
4. Both saved in the browser and included in the library backup.

**Out of scope:** new artwork, a redesign of the masthead, and the separate clean-up of 10 px labels.

## Design

- Light values go under one attribute on `<html>`. Components keep using the same token names.
- A small script sets the attribute before the first paint, so a light page never flashes dark. It is the same text on every page, so the Content-Security-Policy gains one hash.
- The `localStorage` value for text settings is checked strictly today. The new settings use their own key, so old saved settings stay valid. The backup format gains a version, and version 1 backups still import.
- The serif is already on the site or is added as a local font file, never loaded from another host. It downloads only when chosen.
- Diagrams sit on a dark panel in the light theme, so none has to be redrawn.

## Steps

1. Replace hard-coded colors with tokens. This must not change a single pixel of the dark theme.
2. Light values, with the contrast of every text and background pair measured and recorded.
3. Theme control and the early script.
4. Font choice.
5. Check home, a listing, an article with code and diagrams, a series, search and the forms at phone and desktop widths, in both themes.

## Done when

- Every text pair passes WCAG AA in the light theme, including badges, wildness colors and code.
- The dark theme is unchanged in before-and-after screenshots.
- No flash on load with a saved light theme, and no layout shift when the font changes.

## Decisions for Michel

1. **Default:** stay dark unless the reader chooses (recommended, since dark is the site's look), or follow the device?
2. **Serif:** Newsreader, which the site already serves for headlines, or Literata, which the report names and would be a new font?
3. **Order:** ship both together, or the font first, since it is much smaller?
