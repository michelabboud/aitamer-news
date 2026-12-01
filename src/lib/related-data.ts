/**
 * Load the committed `related.json` shape at build time.
 */
import relatedFile from '../data/related.json' with { type: 'json' };
import { parseRelatedFile, type RelatedFile, type RelatedPick } from './related.ts';

export const RELATED_DATA: RelatedFile = parseRelatedFile(relatedFile);

export function relatedPicksFor(slug: string): RelatedPick[] {
  return RELATED_DATA.posts[slug] ?? [];
}