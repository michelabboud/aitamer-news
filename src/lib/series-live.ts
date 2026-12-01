/**
 * Series views for pages. The rules live in `series.ts`; this file is the only one that reads
 * the posts collection.
 */
import { getCollection, type CollectionEntry } from 'astro:content';
import { SERIES } from '../data/series.ts';
import { BUILD_TIME, entryStamp } from './site.ts';
import { seriesNextParts, seriesPlacements, seriesProblems, type SeriesNext, type SeriesPlacement, type SeriesPost } from './series.ts';

export function seriesPostOf(post: CollectionEntry<'posts'>): SeriesPost {
  return {
    id: post.id,
    title: post.data.title,
    description: post.data.description,
    heroImage: post.data.heroImage,
    heroAlt: post.data.heroAlt,
    pubDate: post.data.pubDate,
    draft: post.data.draft,
    withdrawn: Boolean(post.data.withdrawn),
    series: post.data.series,
    seriesOrder: post.data.series_order,
    stamp: entryStamp(post),
    updatedDate: post.data.updatedDate,
    corrections: post.data.corrections?.map((correction) => ({ date: correction.date })),
  };
}

export function placementsFor(posts: readonly CollectionEntry<'posts'>[], now = BUILD_TIME): Map<string, SeriesPlacement> {
  return seriesPlacements(posts.map(seriesPostOf), SERIES, now);
}

/** The "Next lesson" block for each live part. Reads every post, scheduled ones included. */
export async function nextPartsFor(placements: ReadonlyMap<string, SeriesPlacement>, now = BUILD_TIME): Promise<Map<string, SeriesNext>> {
  const posts = await getCollection('posts');
  return seriesNextParts(placements, posts.map(seriesPostOf), now);
}

/** Fail the build when a series slug is unknown or two posts share an order. */
export async function assertSeriesCollection(): Promise<void> {
  const posts = await getCollection('posts');
  const problems = seriesProblems(posts.map(seriesPostOf), SERIES);
  if (problems.length) throw new Error(problems.join('\n'));
}
