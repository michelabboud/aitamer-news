import { choose, validate } from './ad-engine.js';

const MANIFEST_LIMIT = 256 * 1024;
const IMAGE_LIMIT = 5 * 1024 * 1024;
const REQUEST_TIMEOUT = 4000;
const WIDE = 728;
const LATE_MS = 250;

// Destination approval comes from the site build, independently of campaign JSON.
export function approvedShops(setting = '') {
  const domain = /^(?:[a-z0-9](?:[a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]{2,63}$/;
  const extra = setting.split(',').map((host) => host.trim().toLowerCase())
    .filter((host) => host.length <= 253 && domain.test(host));
  return [...new Set(['blackcats.clothing', ...extra])];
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
  target.searchParams.set('utm_campaign', campaign.id);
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
    const file = await download(directory + 'ads.json', MANIFEST_LIMIT);
    const manifest = validate(JSON.parse(await file.text()), approvedShops(import.meta.env.PUBLIC_AD_SHOPS));
    const config = manifest.placements;
    const slot = config[page];
    if (!manifest.enabled || slot === 'off') return;
    const home = page === 'home';
    const list = page === 'article' ? null : home ? document.querySelector('[data-home-feed-cards]') : document.querySelector('ul.cards.listing');
    if (page !== 'article' && !list) return;
    const container = list || marker.parentElement;
    const excluded = [];
    const card = slot === 'story-card' || slot === 'article-card';
    const formatFor = () => card ? 'card' : container.clientWidth >= WIDE ? '728x90' : '320x100';

    async function insert(before, since = started) {
      let format = formatFor();
      const campaign = choose(manifest, { habitat, slot, format, exclude: excluded });
      if (!campaign) return;
      excluded.push(campaign.id);
      const getImage = async (variant) => {
        const image = await photo(directory, campaign.images[variant], variant);
        image.dataset.format = variant;
        return image;
      };
      const image = await getImage(format);
      const anchor = before === marker ? marker.nextElementSibling : before;
      // Skip a late slot if it would push content the reader has reached.
      if (!before.isConnected || (anchor && performance.now() - since > LATE_MS && anchor.getBoundingClientRect().top < innerHeight)) return;
      const unit = placement(campaign, slot, habitat, image, before !== marker);
      before.before(unit);
      if (!card) {
        const resize = new ResizeObserver(async () => {
          const next = formatFor();
          if (next === format) return;
          format = next;
          try {
            const replacement = await getImage(next);
            if (next !== format) return;
            unit.replaceChildren(...placement(campaign, slot, habitat, replacement, before !== marker).childNodes);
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
    }

    if (!list || (home && !card)) {
      await insert(marker);
      return;
    }
    // Read only editorial list items. HomeFeed validates and deduplicates each
    // batch before appending. Never annotate or clone its cards or its counters.
    const seen = new Set();
    const render = (since) => {
      const stories = [...list.children].filter((item) => !item.classList.contains('sponsor'));
      if (!card) {
        const columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
        const deeper = ['devops', 'rust', 'general'].includes(habitat);
        const after = columns === 1 ? (deeper ? 6 : 4) : deeper ? (columns === 3 ? 9 : 8) : 6;
        if (stories.length >= after + columns) insert(stories[after], since).catch(omit);
        return;
      }
      for (let index = 0; index < config.maxCards; index++) {
        const after = config.firstPosition - 1 + index * config.everyPosts;
        if (!stories[after] || seen.has(index)) continue;
        seen.add(index);
        insert(stories[after], since).catch(omit);
      }
      if (seen.size === config.maxCards) observer.disconnect();
    };
    const observer = new MutationObserver(() => render(performance.now()));
    if (home && card) observer.observe(list, { childList: true });
    render(started);
  } catch (error) {
    omit(error);
  }
}
