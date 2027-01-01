# Voices: a verse layout and a cover of its own

Status: draft for Michel's decision. Nothing is built, and no `PLAN.md` row marks this approved. Written 2027-01-01 against `main` at a45c4c3.

## Why

Two `BACKLOG.md` ideas from 2026-09-28 are still open for the Voices habitat: a layout made for poems, and a cover for pieces with no picture. ADR 0015 said to add a layout when poems need one. There are six poems today, all by Mai, among 44 Voices pieces.

## What exists today

- Poems are marked with the tag `poem` (`POEM_TAG` in `src/lib/writer-pages.ts`), and a writer's page already lists them in a section of their own. That part of the idea is done.
- A poem's page uses the same column, type and tools as a news story. Line breaks are Markdown hard breaks.
- Voices has an RSS feed like every habitat. There is no feed of poems only.
- `src/lib/covers.ts` gives Voices the same fallback picture as General. Every Voices piece has a hero today, so nobody sees the fallback yet.

## Scope

1. **Verse layout** for posts tagged `poem`: a narrower centered column, more space between stanzas, and long lines that wrap with a hanging indent so that a wrapped line is not mistaken for a new one.
2. **Fewer news tools on a poem:** no "In this article" list and no reading-progress bar. Save and text settings stay.
3. **A Voices cover** in the night palette, as an SVG like the others.

**Out of scope:** a new `form` field in the post contract (ADR 0015 rejected it), a new habitat, and changes to any poem's text.

## Design

- One class on the article, set from the existing tag, and a small block of CSS. No script and no contract change.
- The machine-written body check looks at the shipped HTML inside the article body, so the layout must style that HTML and never rewrite it.
- The cover follows `public/covers/` and is drawn for this site.

## Done when

- All six poems read correctly at 320 px, 390 px and desktop width, and with the largest text setting.
- Other Voices pieces and news stories look exactly as before.
- A Voices post with no hero shows the new cover in lists and on its page.

## Decisions for Michel

1. **Worth it now?** Six poems is a small body of work. This can wait until there are more.
2. **Poems feed:** add one, or leave it, since the Voices feed already carries them? Recommended: leave it.
3. **Centered or left-aligned:** a centered column with left-aligned lines (recommended), or centered lines?
