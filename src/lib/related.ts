/**
 * Recommended reads (phase 1): build-time scoring and override handling. Pure, like `topics.ts`
 * and `series.ts`, so `node:test` and `scripts/generate-related.mjs` share one implementation.
 */
import { createHash } from 'node:crypto';
import type { SeriesMeta } from './series.ts';
import { seriesPlacements, type SeriesPlacement, type SeriesPost } from './series.ts';
import { topicKey } from './topics.ts';

export const RELATED_MODEL = 'rr-prototype-a';
export const RELATED_MAX = 4;
export const RELATED_MIN_SHOW = 1;

export type RelatedReason = 'habitat' | 'subsection' | 'tags' | 'pinned' | 'added';
export type RelatedSource = 'scored' | 'pin' | 'add';

export interface RelatedPick {
  slug: string;
  reason: RelatedReason;
  source: RelatedSource;
  score: number | null;
}

export interface RelatedPostOverrides {
  pin?: string[];
  add?: string[];
  /** Slugs to drop from this source's list (hand curation). */
  remove?: string[];
}

export interface RelatedOverrides {
  /** Removed from every source's recommendations. */
  blockEverywhere?: string[];
  posts?: Record<string, RelatedPostOverrides>;
}

export interface RelatedFile {
  version: 1;
  model: string;
  overrides: RelatedOverrides;
  generatedAt: string;
  posts: Record<string, RelatedPick[]>;
}

/** Fields the scorer needs from each live post. */
export interface RelatedPost {
  id: string;
  section: string;
  subsection?: string;
  tags: string[];
  series?: string;
  seriesOrder?: number;
  pubDate: Date;
  draft: boolean;
  withdrawn: boolean;
}

const WEIGHT_SECTION = 0.3;
const WEIGHT_SUBSECTION = 0.25;
const WEIGHT_TAGS = 0.45;

function roundScore(value: number): number {
  return Math.round(value * 10_000) / 10_000;
}

function normalizedTags(tags: readonly string[]): string[] {
  const out: string[] = [];
  const seen = new Set<string>();
  for (const tag of tags) {
    const key = topicKey(tag);
    if (!key || seen.has(key)) continue;
    seen.add(key);
    out.push(key);
  }
  return out;
}

function tagDocumentFrequency(posts: readonly RelatedPost[]): Map<string, number> {
  const df = new Map<string, number>();
  for (const post of posts) {
    const seen = new Set<string>();
    for (const key of normalizedTags(post.tags)) {
      if (seen.has(key)) continue;
      seen.add(key);
      df.set(key, (df.get(key) ?? 0) + 1);
    }
  }
  return df;
}

function tagOverlapScore(
  sourceTags: string[],
  candidateTags: string[],
  df: Map<string, number>,
  total: number,
): number {
  if (!sourceTags.length || !candidateTags.length) return 0;
  const shared = sourceTags.filter((tag) => candidateTags.includes(tag));
  if (!shared.length) return 0;
  let sum = 0;
  for (const tag of shared) {
    const count = df.get(tag) ?? 1;
    sum += Math.log(total / count);
  }
  const denom = Math.sqrt(sourceTags.length * candidateTags.length);
  return denom > 0 ? sum / denom : 0;
}

function maxTagOverlap(sourceTags: string[], candidateTags: string[]): number {
  const shared = sourceTags.filter((tag) => candidateTags.includes(tag)).length;
  const union = new Set([...sourceTags, ...candidateTags]).size;
  return union === 0 ? 0 : shared / union;
}

export interface RelatedBuildInput {
  posts: readonly RelatedPost[];
  catalog: readonly SeriesMeta[];
  now: Date;
  overrides?: RelatedOverrides;
}

function globalBlocks(overrides: RelatedOverrides | undefined): Set<string> {
  return new Set(overrides?.blockEverywhere ?? []);
}

function sourceRemoves(overrides: RelatedOverrides | undefined, sourceId: string): Set<string> {
  return new Set(overrides?.posts?.[sourceId]?.remove ?? []);
}

function sourcePins(overrides: RelatedOverrides | undefined, sourceId: string): string[] {
  return overrides?.posts?.[sourceId]?.pin ?? [];
}

function sourceAdds(overrides: RelatedOverrides | undefined, sourceId: string): string[] {
  return overrides?.posts?.[sourceId]?.add ?? [];
}

function seriesPostsForPlacements(posts: readonly RelatedPost[]): SeriesPost[] {
  return posts.map((post) => ({
    id: post.id,
    title: post.id,
    description: '',
    pubDate: post.pubDate,
    draft: post.draft,
    withdrawn: post.withdrawn,
    series: post.series,
    seriesOrder: post.seriesOrder,
  }));
}

function isEligibleTarget(
  sourceId: string,
  targetId: string,
  sourceSeries: string | undefined,
  targetSeries: string | undefined,
  placement: SeriesPlacement | undefined,
  blocks: Set<string>,
  removes: Set<string>,
  { scored = false }: { scored?: boolean } = {},
): boolean {
  if (sourceId === targetId) return false;
  if (blocks.has(targetId)) return false;
  if (removes.has(targetId)) return false;
  if (placement) {
    if (placement.prev?.id === targetId || placement.next?.id === targetId) return false;
    if (scored && sourceSeries && targetSeries === sourceSeries) return false;
  }
  return true;
}

function reasonForScore(section: boolean, subsection: boolean, tags: boolean): RelatedReason {
  if (tags) return 'tags';
  if (subsection) return 'subsection';
  return 'habitat';
}

function scoreCandidate(
  source: RelatedPost,
  sourceTags: string[],
  candidate: RelatedPost,
  candidateTags: string[],
  df: Map<string, number>,
  total: number,
): { score: number; reason: RelatedReason } {
  const sectionMatch = source.section === candidate.section ? 1 : 0;
  const subsectionMatch =
    source.subsection && candidate.subsection && source.subsection === candidate.subsection ? 1 : 0;
  const tagScore = tagOverlapScore(sourceTags, candidateTags, df, total);
  const raw =
    sectionMatch * WEIGHT_SECTION +
    subsectionMatch * WEIGHT_SUBSECTION +
    Math.min(tagScore, 1) * WEIGHT_TAGS;
  const reason = reasonForScore(sectionMatch === 1, subsectionMatch === 1, tagScore > 0);
  return { score: roundScore(raw), reason };
}

/**
 * Deterministic related lists for every non-withdrawn published post.
 */
export function buildRelatedLists({
  posts,
  catalog,
  now,
  overrides = {},
}: RelatedBuildInput): Record<string, RelatedPick[]> {
  const live = posts.filter((post) => !post.withdrawn);
  const liveIds = new Set(live.map((post) => post.id));
  const placements = seriesPlacements(seriesPostsForPlacements(live), catalog, now);
  const df = tagDocumentFrequency(live);
  const tagByPost = new Map(live.map((post) => [post.id, normalizedTags(post.tags)]));
  const blocks = globalBlocks(overrides);
  const lists: Record<string, RelatedPick[]> = {};

  for (const source of live) {
    const sourceTags = tagByPost.get(source.id) ?? [];
    const placement = placements.get(source.id);
    const removes = sourceRemoves(overrides, source.id);
    const pinSlugs = sourcePins(overrides, source.id).filter((slug) => liveIds.has(slug));
    const addSlugs = sourceAdds(overrides, source.id).filter((slug) => liveIds.has(slug));

    const scored: RelatedPick[] = [];
    for (const candidate of live) {
      if (
        !isEligibleTarget(
          source.id,
          candidate.id,
          source.series,
          candidate.series,
          placement,
          blocks,
          removes,
          { scored: true },
        )
      ) {
        continue;
      }
      const candidateTags = tagByPost.get(candidate.id) ?? [];
      const { score, reason } = scoreCandidate(source, sourceTags, candidate, candidateTags, df, live.length);
      if (score <= 0) continue;
      scored.push({ slug: candidate.id, reason, source: 'scored', score });
    }

    scored.sort((a, b) => {
      const diff = (b.score ?? 0) - (a.score ?? 0);
      return diff !== 0 ? diff : a.slug.localeCompare(b.slug);
    });

    const chosen: RelatedPick[] = [];
    const used = new Set<string>();

    const tryAdd = (pick: RelatedPick) => {
      if (chosen.length >= RELATED_MAX) return;
      if (used.has(pick.slug)) return;
      if (!liveIds.has(pick.slug)) return;
      chosen.push(pick);
      used.add(pick.slug);
    };

    for (const slug of pinSlugs) {
      if (!isEligibleTarget(source.id, slug, source.series, undefined, placement, blocks, removes)) continue;
      tryAdd({ slug, reason: 'pinned', source: 'pin', score: null });
    }

    for (const pick of scored) {
      if (chosen.length >= RELATED_MAX) break;
      if (used.has(pick.slug)) continue;
      let dominated = false;
      for (const existing of chosen) {
        if (existing.source !== 'scored') continue;
        const existingTags = tagByPost.get(existing.slug) ?? [];
        const pickTags = tagByPost.get(pick.slug) ?? [];
        if (maxTagOverlap(existingTags, pickTags) > 0.85) {
          dominated = true;
          break;
        }
      }
      if (!dominated) tryAdd(pick);
    }

    for (const slug of addSlugs) {
      if (!isEligibleTarget(source.id, slug, source.series, undefined, placement, blocks, removes)) continue;
      tryAdd({ slug, reason: 'added', source: 'add', score: null });
    }

    if (chosen.length > 0) {
      lists[source.id] = chosen.slice(0, RELATED_MAX);
    }
  }

  return lists;
}

export function parseRelatedFile(data: unknown): RelatedFile {
  if (data === null || typeof data !== 'object' || Array.isArray(data)) {
    throw new Error('related.json must be a JSON object');
  }
  const file = data as Record<string, unknown>;
  if (file.version !== 1) throw new Error('related.json version must be 1');
  if (typeof file.model !== 'string' || !file.model) throw new Error('related.json model must be a non-empty string');
  if (typeof file.generatedAt !== 'string') throw new Error('related.json generatedAt must be a string');
  if (file.posts === null || typeof file.posts !== 'object' || Array.isArray(file.posts)) {
    throw new Error('related.json posts must be an object');
  }
  const overrides = file.overrides;
  if (overrides === undefined) {
    return { version: 1, model: file.model, overrides: {}, generatedAt: file.generatedAt, posts: file.posts as Record<string, RelatedPick[]> };
  }
  if (overrides === null || typeof overrides !== 'object' || Array.isArray(overrides)) {
    throw new Error('related.json overrides must be an object');
  }
  return {
    version: 1,
    model: file.model,
    overrides: overrides as RelatedOverrides,
    generatedAt: file.generatedAt,
    posts: file.posts as Record<string, RelatedPick[]>,
  };
}

/** Stable cache fragment for incremental builds: list order and target content stamps. */
export function relatedCacheMark(
  sourceId: string,
  picks: readonly RelatedPick[] | undefined,
  stamps: ReadonlyMap<string, string>,
): string {
  if (!picks?.length) return 'related:none';
  const parts = picks.map((pick) => `${pick.slug}:${stamps.get(pick.slug) ?? 'missing'}`);
  const digest = createHash('sha256').update(parts.join('|')).digest('hex').slice(0, 12);
  return `related:${digest}`;
}