const typeKey = 'atn.reader.type.v1';

function textSettings(panel: HTMLElement, body: HTMLElement) {
  const size = panel.querySelector<HTMLInputElement>('[data-reader-size]')!;
  const spacing = panel.querySelector<HTMLInputElement>('[data-reader-spacing]')!;
  const status = panel.querySelector<HTMLElement>('[role=status]')!;

  function apply(defaults = false) {
    body.toggleAttribute('data-reader-custom', !defaults);
    body.style.setProperty('--reader-size', defaults ? null : size.value + 'px');
    body.style.setProperty('--reader-spacing', defaults ? null : spacing.value);
  }

  function restore() {
    size.value = size.defaultValue;
    spacing.value = spacing.defaultValue;
    status.textContent = '';
    try {
      const value = JSON.parse(localStorage.getItem(typeKey) ?? 'null');
      // Reject malformed data instead of letting range inputs silently clamp it.
      if (Number.isInteger(value?.size) && typeof value.spacing === 'number' &&
          value.size >= Number(size.min) && value.size <= Number(size.max) &&
          value.spacing >= Number(spacing.min) && value.spacing <= Number(spacing.max) &&
          Number.isInteger(value.spacing * 10)) {
        size.valueAsNumber = value.size;
        spacing.valueAsNumber = value.spacing;
        apply();
        return;
      }
    } catch {
      status.textContent = 'Saved settings unavailable. Using defaults.';
    }
    apply(true);
  }

  function update(reset: boolean) {
    if (reset) {
      size.value = size.defaultValue;
      spacing.value = spacing.defaultValue;
    }
    apply(reset);
    try {
      if (reset) localStorage.removeItem(typeKey);
      else localStorage.setItem(typeKey, JSON.stringify({ size: size.valueAsNumber, spacing: spacing.valueAsNumber }));
      status.textContent = reset ? 'Text reset.' : '';
    } catch {
      status.textContent = 'Settings apply to this page only.';
    }
  }

  restore();
  panel.addEventListener('input', () => update(false));
  panel.querySelector('[data-reader-reset]')!.addEventListener('click', () => update(true));
  window.addEventListener('storage', event => {
    if (!event.key || event.key === typeKey) restore();
  });
  window.addEventListener('atn:reader-settings', restore);
  window.addEventListener('pageshow', event => { if (event.persisted) restore(); });
  panel.hidden = false;
}

function trackReading(progress: HTMLProgressElement, body: HTMLElement) {
  let frame = 0;
  function draw() {
    frame = 0;
    const bottom = body.getBoundingClientRect().bottom;
    const distance = window.scrollY + bottom - window.innerHeight;
    progress.value = distance <= 0 ? 100 : Math.round(100 * Math.min(1, Math.max(0, window.scrollY / distance)));
    progress.hidden = progress.value === 0;
  }
  function schedule() {
    if (!frame) frame = requestAnimationFrame(draw);
  }
  window.addEventListener('scroll', schedule, { passive: true });
  window.addEventListener('resize', schedule);
  if ('ResizeObserver' in window) new ResizeObserver(schedule).observe(body.closest('article')!);
  draw();
}

function enableZoom(article: HTMLElement, viewer: HTMLDialogElement) {
  const trigger = article.querySelector<HTMLButtonElement>('[data-reader-zoom]');
  const cover = article.querySelector<HTMLImageElement>('.article__figure img');
  if (!trigger || !cover || typeof viewer.showModal !== 'function') return;
  const canvas = viewer.querySelector<HTMLElement>('[data-reader-canvas]')!;
  trigger.addEventListener('click', () => {
    const image = new Image();
    image.alt = cover.alt;
    image.src = cover.src;
    canvas.replaceChildren(image);
    viewer.showModal();
  });
  viewer.addEventListener('click', event => {
    if (event.target === viewer) viewer.close();
  });
  viewer.addEventListener('close', () => canvas.replaceChildren());
  trigger.hidden = false;
}

const article = document.querySelector<HTMLElement>('article.article[data-pagefind-body]');
const body = article?.querySelector<HTMLElement>('.article__body');
if (article && body) {
  textSettings(article.querySelector('[data-reader-type]')!, body);
  trackReading(article.querySelector('[data-reader-progress]')!, body);
  enableZoom(article, article.querySelector('[data-reader-viewer]')!);
}

export {};
