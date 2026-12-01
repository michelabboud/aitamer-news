import type { CollectionEntry } from 'astro:content';
import { BUILD_TIME, habitatOfPost, withBase } from './site.ts';
import { isLive } from './schedule.ts';
import type { RelatedPick } from './related.ts';
import type { SeriesPlacement } from './series.ts';

export interface RecommendedCard {
  slug: string;
  href: string;
  title: string;
  habitat: { slug: string; name: string; code: string };
  pubDate: Date;
  heroJpeg: string;
  heroAlt: string;
  seriesLabel?: string;
}

export function resolveRecommendedCards(
  picks: readonly RelatedPick[],
  posts: ReadonlyMap<string, CollectionEntry<'posts'>>,
  placements: ReadonlyMap<string, SeriesPlacement>,
): RecommendedCard[] {
  const cards: RecommendedCard[] = [];
  for (const pick of picks) {
    const post = posts.get(pick.slug);
    if (!post) continue;
    if (!isLive(post.data, BUILD_TIME) || post.data.withdrawn) continue;
    const habitat = habitatOfPost(post);
    const placement = placements.get(pick.slug);
    cards.push({
      slug: pick.slug,
      href: withBase(`/posts/${pick.slug}/`),
      title: post.data.title,
      habitat: { slug: habitat.slug, name: habitat.name, code: habitat.code },
      pubDate: post.data.pubDate,
      heroJpeg: post.data.heroImage?.trim() ?? '',
      heroAlt: post.data.heroAlt ?? '',
      ...(placement ? { seriesLabel: placement.label } : {}),
    });
  }
  return cards;
}