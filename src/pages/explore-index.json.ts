import { getCollection } from 'astro:content';
import type { ExploreStory } from '../lib/explore.ts';
import { formatDate, getPublishedPosts, postHref } from '../lib/site';
import { isWildnessRating } from '../lib/wildness.ts';

/** Public listing metadata only. The same publication and withdrawal rules apply as on News. */
export async function GET() {
  const authors = new Map((await getCollection('authors')).map(author => [author.id, author.data]));
  const stories = (await getPublishedPosts()).map((post): ExploreStory => {
    const author = authors.get(post.data.author.id);
    if (!author) throw new Error(`Missing author for post ${post.id}`);
    const rating = post.data.wildness?.rating;
    return {
      href: postHref(post),
      title: post.data.title,
      date: formatDate(post.data.pubDate),
      kind: author.kind,
      name: author.name,
      rating: rating !== undefined && isWildnessRating(rating) ? rating : null,
      sources: post.data.sources?.length ?? 0,
    };
  });
  return Response.json(stories);
}
