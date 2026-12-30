export type Story = { slug: string; title: string };
export type Recent = Story & { progress: number };
export type Library = { remember: boolean; saved: Story[]; recent: Recent[] };
export type Preferences = {
  type: { size: number; spacing: number } | null;
  filter: { author: string; rating: string; evidence: string } | null;
};
export type Backup = { version: 1; library: Library; preferences: Preferences };

export const HISTORY_LIMIT = 100;
export const SAVED_LIMIT = 2000;
export const MAX_FILE_BYTES = 8 * 1024 * 1024;
export const emptyLibrary = (remember = true): Library => ({ remember, saved: [], recent: [] });

export function visit(library: Library, story: Story) {
  if (!library.remember) return;
  const previous = library.recent.find(item => item.slug === story.slug);
  library.recent = [
    { ...story, progress: previous?.progress ?? 0 },
    ...library.recent.filter(item => item.slug !== story.slug),
  ].slice(0, HISTORY_LIMIT);
}

function check(valid: unknown): asserts valid {
  if (!valid) throw new Error('Invalid AI Tamer reader backup');
}

function fields(value: unknown, keys: string[]): asserts value is Record<string, unknown> {
  check(value && typeof value === 'object' && !Array.isArray(value));
  check(Object.keys(value).length === keys.length && keys.every(key => Object.hasOwn(value, key)));
}

function validateStories(items: unknown, history: boolean) {
  check(Array.isArray(items) && items.length <= (history ? HISTORY_LIMIT : SAVED_LIMIT));
  const slugs = new Set<string>();
  for (const item of items) {
    fields(item, history ? ['slug', 'title', 'progress'] : ['slug', 'title']);
    const { slug, title, progress } = item;
    check(typeof slug === 'string' && /^[a-z0-9][a-z0-9-]{0,254}$/.test(slug) && !slugs.has(slug));
    check(typeof title === 'string' && title.trim() && title.length <= 512 && !/[\u0000-\u001f]/.test(title));
    if (history) check(typeof progress === 'number' && Number.isInteger(progress) && progress >= 0 && progress <= 100);
    slugs.add(slug);
  }
}

export function validateBackup(value: unknown): asserts value is Backup {
  fields(value, ['version', 'library', 'preferences']);
  const { version, library, preferences } = value;
  check(version === 1);
  fields(library, ['remember', 'saved', 'recent']);
  check(typeof library.remember === 'boolean');
  validateStories(library.saved, false);
  validateStories(library.recent, true);
  check(library.remember || (Array.isArray(library.recent) && !library.recent.length));
  fields(preferences, ['type', 'filter']);
  const { type, filter } = preferences;
  if (type !== null) {
    fields(type, ['size', 'spacing']);
    const { size, spacing } = type;
    check(typeof size === 'number' && Number.isInteger(size) && size >= 16 && size <= 26);
    check(typeof spacing === 'number' && Number.isInteger(spacing * 10) && spacing >= 1.4 && spacing <= 2);
  }
  if (filter !== null) {
    fields(filter, ['author', 'rating', 'evidence']);
    check(typeof filter.author === 'string' && ['all', 'human', 'ai', 'bot'].includes(filter.author));
    check(typeof filter.rating === 'string' && ['all', '1', '2', '3', '4', '5', 'unrated'].includes(filter.rating));
    check(typeof filter.evidence === 'string' && ['all', 'notes', 'no-notes', 'sources', 'no-sources'].includes(filter.evidence));
  }
}
