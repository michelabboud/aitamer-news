import { kindLabel } from '../lib/author-kinds.ts';
import { EXPLORE_FILTER_KEY, matchesStory, validStory, type ExploreStory } from '../lib/explore.ts';
import { LISTING_PAGE_SIZE } from '../lib/listing.ts';
import { wildnessLabel } from '../lib/wildness.ts';

function storyRow(story: ExploreStory): HTMLLIElement {
  const row = document.createElement('li');
  const heading = document.createElement('h2');
  const link = document.createElement('a');
  link.href = story.href;
  link.textContent = story.title;
  heading.append(link);
  const meta = document.createElement('p');
  const rating = story.rating === null ? 'Unrated · No verification notes'
    : `Wildness ${wildnessLabel(story.rating)} · Verification notes`;
  const sources = story.sources === 1 ? '1 listed source' : `${story.sources} listed sources`;
  meta.textContent = `${story.date} · ${kindLabel(story.kind)} · ${story.name} · ${rating} · ${sources}`;
  row.append(heading, meta);
  return row;
}

async function explore(root: HTMLElement) {
  const controls = root.querySelector('fieldset')!;
  const selects = controls.querySelectorAll('select');
  const summary = root.querySelector<HTMLElement>('[role=status]')!;
  const fallback = root.querySelector<HTMLElement>('#explore-fallback')!;
  const storageNotice = root.querySelector<HTMLElement>('#explore-storage')!;
  const list = root.querySelector('ul')!;
  const pager = root.querySelector('nav')!;
  const newer = pager.querySelector<HTMLButtonElement>('#newer')!;
  const older = pager.querySelector<HTMLButtonElement>('#older')!;
  let stories: ExploreStory[];
  let page = 1;

  function render() {
    const filters = {
      author: controls.querySelector<HTMLSelectElement>('[name=author]')!.value,
      rating: controls.querySelector<HTMLSelectElement>('[name=rating]')!.value,
      evidence: controls.querySelector<HTMLSelectElement>('[name=evidence]')!.value,
    };
    const matches = stories.filter(story => matchesStory(story, filters));
    const pages = Math.ceil(matches.length / LISTING_PAGE_SIZE);
    const start = (page - 1) * LISTING_PAGE_SIZE;
    list.replaceChildren(...matches.slice(start, start + LISTING_PAGE_SIZE).map(storyRow));
    summary.textContent = matches.length
      ? `${matches.length} ${matches.length === 1 ? 'story' : 'stories'} · Page ${page} of ${pages}`
      : 'No stories match. Try changing or clearing a filter.';
    pager.hidden = pages <= 1;
    newer.disabled = page === 1;
    older.disabled = page >= pages;
    window.dispatchEvent(new Event('atn:explore-results'));
    return filters;
  }

  function restore() {
    let saved;
    try {
      saved = JSON.parse(localStorage.getItem(EXPLORE_FILTER_KEY) ?? 'null');
      storageNotice.hidden = true;
    } catch {
      storageNotice.hidden = false;
    }
    for (const select of selects) {
      const value = saved?.[select.name];
      select.value = Array.from(select.options).some(option => option.value === value) ? value : 'all';
    }
    page = 1;
    render();
  }

  function update() {
    page = 1;
    const filters = render();
    try {
      if (Object.values(filters).every(value => value === 'all')) localStorage.removeItem(EXPLORE_FILTER_KEY);
      else localStorage.setItem(EXPLORE_FILTER_KEY, JSON.stringify(filters));
      storageNotice.hidden = true;
    } catch {
      storageNotice.hidden = false;
    }
  }

  fallback.hidden = true;
  summary.textContent = 'Loading stories…';
  try {
    const response = await fetch(root.dataset.index!);
    if (!response.ok) throw new Error(`Story index returned ${response.status}`);
    const rows: unknown = await response.json();
    if (!Array.isArray(rows) || !rows.every(validStory)) throw new Error('Invalid story index');
    stories = rows;
  } catch (error) {
    console.warn('Explore could not load the story index', error);
    summary.textContent = 'Stories could not load. Reload this page to try again.';
    fallback.replaceChildren(fallback.querySelector('a')!);
    fallback.hidden = false;
    return;
  }
  restore();
  controls.hidden = false;
  controls.addEventListener('change', update);
  controls.querySelector('button')!.addEventListener('click', () => {
    for (const select of selects) select.value = 'all';
    update();
  });
  for (const button of [newer, older]) {
    button.addEventListener('click', () => {
      page += button === newer ? -1 : 1;
      render();
      summary.focus({ preventScroll: true });
      summary.scrollIntoView({ block: 'start' });
    });
  }
  window.addEventListener('atn:reader-settings', restore);
  window.addEventListener('storage', event => {
    if (event.key === EXPLORE_FILTER_KEY || event.key === null) restore();
  });
}

const root = document.getElementById('explore');
if (root) void explore(root);
