import { AUTHOR_KINDS, type AuthorKind } from './author-kinds.ts';
import { isWildnessRating, type WildnessRating } from './wildness.ts';

export const EXPLORE_FILTER_KEY = 'atn.reader.filter.v1';

export interface ExploreStory {
  href: string;
  title: string;
  date: string;
  kind: AuthorKind;
  name: string;
  rating: WildnessRating | null;
  sources: number;
}

export interface ExploreFilters {
  author: string;
  rating: string;
  evidence: string;
}

export function validStory(item: unknown): item is ExploreStory {
  if (!item || typeof item !== 'object') return false;
  const story = item as ExploreStory;
  return typeof story.href === 'string' && /^\/(?!\/)[^\\\s?#]*posts\/[^\\\s?#]+\/$/.test(story.href)
    && [story.title, story.date, story.name].every(value => typeof value === 'string')
    && AUTHOR_KINDS.includes(story.kind)
    && (story.rating === null || isWildnessRating(story.rating))
    && Number.isSafeInteger(story.sources) && story.sources >= 0;
}

export function matchesStory(story: ExploreStory, filters: ExploreFilters): boolean {
  if (filters.author !== 'all' && story.kind !== filters.author) return false;
  if (filters.rating !== 'all' && String(story.rating ?? 'unrated') !== filters.rating) return false;
  // A rating always comes with both editorial notes under the post schema.
  switch (filters.evidence) {
    case 'notes': return story.rating !== null;
    case 'no-notes': return story.rating === null;
    case 'sources': return story.sources > 0;
    case 'no-sources': return story.sources === 0;
    default: return filters.evidence === 'all';
  }
}
