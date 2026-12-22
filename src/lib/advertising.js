import { choose, validate, manifestLimit } from './ad-engine.js';

const IMAGE_LIMIT = 5 * 1024 * 1024;
const REQUEST_TIMEOUT = 4000;
const WIDE = 728;
const LATE_MS = 250;
const FEED_CARD_LOOKAHEAD = 1500;
const FEED_CARD_ROOT_MARGIN = `0px 0px ${FEED_CARD_LOOKAHEAD}px 0px`;

// Destination approval comes from the site build, independently of campaign JSON.
export function approvedShops(setting = '') {
  const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  const extra = setting.split(',').map((host) => host.trim().toLowerCase())
    .filter((host) => host.length <= 253 && domain.test(host));
  return [...new Set(['blackcats.clothing', ...extra])];
}

export function chooseMiddleHeading(headings, height) {
  if (height <= 0) return -1;
  const middle = height / 2;
  const quarter = height / 4;
  for (const tag of ['h2', 'h3']) {
    let closest = -1;
    let distance = Infinity;
    for (const [index, heading] of headings.entries()) {
      const gap = Math.abs(heading.top - middle);
      if (heading.tag === tag && gap <= quarter && gap < distance) {
        closest = index;
        distance = gap;
      }
    }
    if (closest !== -1) return closest;
  }
  return -1;
}

function editorialStories(items) {
  return [...items].filter((item) => !item.classList.contains('sponsor'));
}

export function feedCardTargets(items, { firstPosition, everyPosts, maxCards }) {
  const stories = editorialStories(items);
  const targets = [];
  for (let index = firstPosition - 1; index < stories.length && targets.length < maxCards; index += everyPosts) {
    targets.push(stories[index]);
  }
  return targets;
}

function middleHeading(body) {
  const bounds = body.getBoundingClientRect();
  const headings = [...body.querySelectorAll(':scope > h2, :scope > h3')];
  const positions = headings.map((heading) => {
    const rect = heading.getBoundingClientRect();
    return { tag: heading.localName, top: rect.height ? rect.top - bounds.top : NaN };
  });
  return headings[chooseMiddleHeading(positions, bounds.height)];
}

// Public files only. Bound decoded response bytes even if a length was omitted.
async function download(url, limit) {
  const response = await fetch(url, {
    mode: 'same-origin', credentials: 'omit', redirect: 'error',
    referrerPolicy: 'no-referrer', signal: AbortSignal.timeout(REQUEST_TIMEOUT),
  });
  if (!response.ok || !response.body) throw Error('Unavailable sponsor file');
  const reader = response.body.getReader();
  const chunks = [];
  let size = 0;
  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if ((size += value.length) > limit) {
      await reader.cancel();
      throw Error('Oversized sponsor file');
    }
    chunks.push(value);
  }
  return new Blob(chunks, { type: response.headers.get('content-type')?.split(';')[0] });
}

async function photo(directory, key, format) {
  const file = await download(directory + key, IMAGE_LIMIT);
  if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) throw Error('Invalid artwork type');
  // The site's image policy permits data URLs. Never hand the DOM a remote URL.
  const img = new Image();
  img.src = await new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
  await img.decode();
  if (format !== 'card' && format !== img.naturalWidth + 'x' + img.naturalHeight) throw Error('Unexpected banner size');
  return img;
}

function element(name, text) {
  const node = document.createElement(name);
  if (text) node.textContent = text;
  return node;
}

function placement(campaign, slot, habitat, image, inList) {
  const unit = element(inList ? 'li' : 'div');
  unit.className = 'sponsor sponsor--' + slot;
  unit.dataset.pagefindIgnore = '';
  const target = new URL(campaign.href);
  target.searchParams.set('utm_source', 'aitamer.news');
  target.searchParams.set('utm_medium', 'banner');
  target.searchParams.set('utm_campaign', campaign.groupId ?? campaign.id);
  target.searchParams.set('utm_content', habitat + '_' + slot + '_' + image.dataset.format);
  const link = element('a');
  link.rel = 'sponsored noopener noreferrer';
  link.href = target.href;
  image.alt = campaign.alt;
  const label = element('small', 'Advertisement · ' + campaign.advertiser);
  if (image.dataset.format === 'card') {
    const copy = element('div');
    copy.className = 'sponsor-copy';
    copy.append(label, element('strong', campaign.product),
      element('span', (campaign.price ? campaign.price + ' · ' : '') + 'Shop now →'));
    link.append(image, copy);
  } else {
    link.append(label, image);
  }
  unit.append(link);
  return unit;
}

function omit(error) {
  // Advertising failure must leave the ordinary article or feed intact.
  console.warn('[sponsor] Skipped placement:', error.name);
}

export async function mountSponsor(marker) {
  try {
    const { sponsorSlot: page, habitat, directory } = marker.dataset;
    const started = performance.now();
    const file = await download(directory + 'ads.json', manifestLimit);
    const manifest = validate(JSON.parse(await file.text()), approvedShops(import.meta.env.PUBLIC_AD_SHOPS));
    const config = manifest.placements;
    const slot = config[page];
    const lazyCards = slot === 'story-card' && typeof IntersectionObserver === 'function';
    if (!manifest.enabled || (page !== 'article' && slot === 'off')) return;
    const home = page === 'home';
    const list = page === 'article' ? null : home ? document.querySelector('[data-home-feed-cards]') : document.querySelector('ul.cards.listing');
    if (page !== 'article' && !list) return;
    const excluded = [];

    async function insert(before, slot, since = started, end) {
      const container = list || before.parentElement;
      if (!container) return;
      const middle = page === 'article' && before !== marker;
      const inList = Boolean(list && before !== marker);
      const card = slot === 'story-card' || slot === 'article-card';
      const formatFor = () => card ? 'card' : container.clientWidth >= WIDE ? '728x90' : '320x100';
      let format = formatFor();
      const pick = () => choose(manifest, { habitat, slot, format, exclude: excluded });
      let campaign = pick();
      // If the end unit reserved the only eligible product, retry if it could not mount.
      if (!campaign && end && !(await end)) {
        format = formatFor();
        campaign = pick();
      }
      if (!campaign) return;
      excluded.push(campaign.id);
      const getImage = async (variant) => {
        const image = await photo(directory, campaign.images[variant], variant);
        image.dataset.format = variant;
        return image;
      };
      let unit;
      try {
        const image = await getImage(format);
        const target = middle ? middleHeading(container) : before;
        const anchor = target === marker ? marker.nextElementSibling : target;
        if (!target?.isConnected) return;
        // Keep the late rule and catch jumps past a lazy card within the grace period.
        const late = performance.now() - since > LATE_MS;
        if (anchor && (late || lazyCards) && anchor.getBoundingClientRect().top < (late ? innerHeight : 0)) return;
        unit = placement(campaign, slot, habitat, image, inList);
        target.before(unit);
      } finally {
        if (page === 'article' && !unit?.isConnected) excluded.splice(excluded.indexOf(campaign.id), 1);
      }
      if (!card) {
        const resize = new ResizeObserver(async () => {
          const next = formatFor();
          if (next === format) return;
          format = next;
          try {
            const replacement = await getImage(next);
            if (next !== format) return;
            unit.replaceChildren(...placement(campaign, slot, habitat, replacement, inList).childNodes);
          } catch (error) {
            if (next === format) {
              resize.disconnect();
              unit.remove();
              omit(error);
            }
          }
        });
        resize.observe(container);
      }
      return true;
    }

    if (page === 'article') {
      const end = slot === 'off' ? undefined : insert(marker, slot).catch(omit);
      const middleSlot = config.articleMiddle ?? 'off';
      const body = middleSlot !== 'off' && marker.hasAttribute('data-sponsor-middle')
        ? marker.closest('article')?.querySelector(':scope > .article__body')
        : null;
      const heading = body && middleHeading(body);
      await Promise.all([end, heading && insert(heading, middleSlot, started, end).catch(omit)]);
      return;
    }
    const card = slot === 'story-card';
    if (home && !card) {
      await insert(marker, slot);
      return;
    }
    if (!card) {
      const stories = editorialStories(list.children);
      const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
      const deeper = ['devops', 'rust', 'general'].includes(habitat);
      const after = columns === 1 ? (deeper ? 6 : 4) : deeper ? (columns === 3 ? 9 : 8) : 6;
      if (stories.length >= after + columns) insert(stories[after], slot).catch(omit);
      return;
    }

    const pending = new Set();
    const intersection = lazyCards ? new IntersectionObserver((entries, observer) => {
      for (const { target, isIntersecting } of entries) {
        if (!pending.has(target)) continue;
        // Recheck live geometry in case the reader jumped after the entry was queued.
        const top = target.getBoundingClientRect().top;
        const passed = !target.isConnected || top < 0;
        if (!passed && (!isIntersecting || top > innerHeight + FEED_CARD_LOOKAHEAD)) continue;
        observer.unobserve(target);
        pending.delete(target);
        if (!passed) insert(target, slot, performance.now()).catch(omit);
      }
      if (!pending.size) observer.disconnect();
    }, { rootMargin: FEED_CARD_ROOT_MARGIN }) : null;

    // Read only editorial list items. HomeFeed validates and deduplicates each
    // batch before appending. Never annotate or clone its cards or its counters.
    // The homepage total includes the lead, which is outside this list.
    const plannedStories = home ? Number(list.closest('[data-home-feed]')?.dataset.plannedCount) - 1 : 0;
    let scheduled = 0;
    const mutations = home ? new MutationObserver(() => render(performance.now())) : null;
    function render(since) {
      const targets = feedCardTargets(list.children, config);
      for (; scheduled < targets.length; scheduled++) {
        const target = targets[scheduled];
        if (intersection) {
          pending.add(target);
          intersection.observe(target);
        } else {
          insert(target, slot, since).catch(omit);
        }
      }
      const nextPosition = config.firstPosition + scheduled * config.everyPosts;
      if (scheduled === config.maxCards || nextPosition > plannedStories) mutations?.disconnect();
    }
    mutations?.observe(list, { childList: true });
    render(started);
  } catch (error) {
    omit(error);
  }
}
