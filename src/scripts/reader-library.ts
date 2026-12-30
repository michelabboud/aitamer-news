import {
  emptyLibrary, MAX_FILE_BYTES, SAVED_LIMIT, validateBackup, visit,
  type Backup, type Library, type Preferences,
} from '../lib/reader-library.ts';
import { openReaderStore, readPreferences, updateLibrary } from '../lib/reader-store.ts';

const dialog = document.querySelector<HTMLDialogElement>('#reader-library')!;
const status = dialog.querySelector<HTMLElement>('[data-library-status]')!;
const controls = dialog.querySelector('fieldset')!;
const remember = dialog.querySelector<HTMLInputElement>('[data-library-history]')!;
const fileInput = dialog.querySelector<HTMLInputElement>('input[type=file]')!;
const save = document.querySelector<HTMLButtonElement>('[data-reader-save]');
const tools = document.querySelector<HTMLElement>('[data-reader-slug]');
const body = document.querySelector('.article__body');
const slug = tools?.dataset.readerSlug;
const title = document.querySelector('.article__title')?.textContent?.trim();
const story = slug && title ? { slug, title } : null;
const resume = document.createElement('button');
resume.type = 'button';
resume.hidden = true;
resume.dataset.readerResume = '';
save?.after(resume);

let library = emptyLibrary();
let db: IDBDatabase;
let resumeAt = 0;
const path = (id: string) => dialog.dataset.posts + id + '/';
const progressOf = (id: string) => library.recent.find(item => item.slug === id)?.progress ?? 0;
const progressText = (percent: number) => percent === 100 ? 'Read' : percent ? percent + '% read' : 'Opened';

function markCards() {
  const labels = new Map(library.recent.map(item => [path(item.slug), progressText(item.progress)]));
  for (const item of library.saved) {
    const previous = labels.get(path(item.slug));
    labels.set(path(item.slug), previous ? 'Saved · ' + previous : 'Saved');
  }
  for (const link of document.querySelectorAll<HTMLAnchorElement>('.card__title a, .related__card, #explore li h2 a')) {
    const heading = link.querySelector('.related__headline') ?? link;
    const next = heading.nextElementSibling;
    const marker = next?.matches('.reader-indicator') ? next : document.createElement('span');
    const label = labels.get(link.pathname);
    if (!label) {
      marker.remove();
      continue;
    }
    marker.className = 'reader-indicator';
    marker.textContent = label;
    heading.after(marker);
  }
}

function renderList(key: 'saved' | 'recent') {
  const list = dialog.querySelector<HTMLElement>('[data-library-' + key + ']')!;
  list.replaceChildren();
  if (!library[key].length) {
    const empty = document.createElement('li');
    empty.textContent = key === 'saved' ? 'Use Save on an article to keep it here.' :
      library.remember ? 'Articles you open will appear here.' : 'Reading history is off.';
    list.append(empty);
  }
  for (const item of library[key]) {
    const row = document.createElement('li');
    const link = document.createElement('a');
    link.href = path(item.slug);
    link.textContent = item.title;
    const percent = progressOf(item.slug);
    if (percent) {
      const label = document.createElement('small');
      label.textContent = progressText(percent);
      link.append(label);
    }
    const remove = document.createElement('button');
    remove.type = 'button';
    remove.textContent = key === 'saved' ? 'Unsave' : 'Forget';
    remove.setAttribute('aria-label', remove.textContent + ' ' + item.title);
    remove.onclick = async () => {
      const index = [...list.children].indexOf(row);
      if (await change(data => {
        const pos = data[key].findIndex(entry => entry.slug === item.slug);
        if (pos !== -1) data[key].splice(pos, 1);
      })) {
        status.textContent = key === 'saved' ? 'Removed from saved articles.' : 'Removed from recent articles.';
        const buttons = list.querySelectorAll('button');
        (buttons[index] ?? buttons[index - 1] ?? remember).focus();
      }
    };
    row.append(link, remove);
    list.append(row);
  }
}

function render() {
  remember.checked = library.remember;
  if (save && story) {
    const saved = library.saved.some(item => item.slug === story.slug);
    save.textContent = saved ? 'Saved' : 'Save';
    save.setAttribute('aria-pressed', String(saved));
    save.hidden = false;
    if (!progressOf(story.slug)) resumeAt = 0;
    resume.hidden = !resumeAt || resumeAt >= 100;
    resume.textContent = 'Resume at ' + resumeAt + '%';
  }
  markCards();
  if (dialog.open) {
    renderList('saved');
    renderList('recent');
  }
}

function showError(message: string) {
  status.textContent = message;
  if (!dialog.open) dialog.showModal();
}

async function change(action?: (data: Library) => void, preferences?: Preferences) {
  try {
    library = await updateLibrary(db, action, preferences);
  } catch {
    remember.checked = library.remember;
    showError('Could not update browser storage. Check available space and permissions.');
    return false;
  }
  status.textContent = '';
  if (preferences) {
    resumeAt = slug ? progressOf(slug) : 0;
    window.dispatchEvent(new Event('atn:reader-settings'));
  }
  render();
  return true;
}

for (const button of document.querySelectorAll<HTMLElement>('[data-library-open]')) button.hidden = false;
document.addEventListener('click', event => {
  if (event.target instanceof Element && event.target.closest('[data-library-open]')) {
    dialog.showModal();
    if (db) void change();
  }
});

save?.addEventListener('click', () => {
  if (!story) return;
  const saved = library.saved.some(item => item.slug === story.slug);
  if (!saved && library.saved.length >= SAVED_LIMIT) {
    showError('Library full. Remove a saved article first.');
    return;
  }
  void change(data => {
    data.saved = data.saved.filter(item => item.slug !== story.slug);
    if (!saved && data.saved.length < SAVED_LIMIT) data.saved.unshift(story);
  });
});

remember.onchange = () => {
  const enabled = remember.checked;
  if (!enabled && !confirm('Turn off history and erase recent articles and reading positions? Saved articles will stay.')) {
    remember.checked = true;
    return;
  }
  void change(data => {
    data.remember = enabled;
    if (!enabled) data.recent = [];
    else if (story) visit(data, story);
  });
};

dialog.querySelector<HTMLButtonElement>('[data-library-export]')!.onclick = async () => {
  if (!await change()) return;
  try {
    const backup: Backup = { version: 1, library, preferences: readPreferences() };
    validateBackup(backup);
    const file = new Blob([JSON.stringify(backup)], { type: 'application/json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(file);
    link.download = 'ai-tamer-library.json';
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 30_000);
  } catch {
    status.textContent = 'Export failed. Check your saved settings and storage permissions.';
  }
};

dialog.querySelector<HTMLButtonElement>('[data-library-import]')!.onclick = () => fileInput.click();
fileInput.onchange = async () => {
  const file = fileInput.files?.[0];
  fileInput.value = '';
  if (!file) return;
  let backup: unknown;
  try {
    if (file.size > MAX_FILE_BYTES) throw new Error('File too large');
    backup = JSON.parse(await file.text());
    validateBackup(backup);
  } catch {
    status.textContent = 'Invalid library backup. Choose an AI Tamer JSON file up to 8 MB.';
    return;
  }
  const { library: replacement, preferences } = backup;
  if (!confirm('Replace saved articles, history and settings with this backup?')) return;
  if (await change(data => Object.assign(data, replacement), preferences)) status.textContent = 'Library restored.';
};

dialog.querySelector<HTMLButtonElement>('[data-library-clear]')!.onclick = async () => {
  if (!confirm('Clear saved articles, reading positions, history, text settings and filters? History will turn off.')) return;
  if (await change(data => Object.assign(data, emptyLibrary(false)), { type: null, filter: null })) {
    status.textContent = 'Library cleared. History is off.';
  }
};

function trackPosition() {
  if (!body || !slug) return;
  const distance = () => scrollY + body.getBoundingClientRect().bottom - innerHeight;
  resume.onclick = () => {
    scrollTo(0, distance() * resumeAt / 100);
    resume.hidden = true;
    resumeAt = 0;
  };
  let timer: number | undefined;
  function record() {
    if (!timer || !slug || !library.remember) return;
    clearTimeout(timer);
    timer = undefined;
    const end = distance();
    const percent = end <= 0 || scrollY >= end - 1 ? 100 : Math.floor(100 * scrollY / end);
    if (percent <= progressOf(slug)) return;
    void updateLibrary(db, data => {
      const item = data.recent.find(entry => entry.slug === slug);
      if (data.remember && item) item.progress = Math.max(item.progress, percent);
    }).then(updated => {
      library = updated;
      resumeAt = 0;
      resume.hidden = true;
    }).catch(() => { status.textContent = 'Unable to save reading position.'; });
  }
  window.addEventListener('scroll', () => {
    clearTimeout(timer);
    timer = window.setTimeout(record, 350);
  }, { passive: true });
  window.addEventListener('pagehide', record);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) record();
  });
}

async function init() {
  try {
    db = await openReaderStore();
    library = await updateLibrary(db);
  } catch {
    status.textContent = 'Your browser blocked local storage. You can still read every article.';
    return;
  }
  controls.disabled = false;
  status.textContent = '';
  if (story && library.remember) {
    try {
      library = await updateLibrary(db, data => {
        if (!data.remember) return false;
        visit(data, story);
      });
    } catch {
      status.textContent = 'Could not save this visit. You can still export or remove saved articles.';
    }
  }
  resumeAt = slug ? progressOf(slug) : 0;
  render();
  trackPosition();
  const feed = document.querySelector('[data-home-feed-cards]');
  if (feed) new MutationObserver(markCards).observe(feed, { childList: true });
  window.addEventListener('atn:explore-results', markCards);
  const refresh = () => { if (!document.hidden) void change(); };
  document.addEventListener('visibilitychange', refresh);
  window.addEventListener('focus', refresh);
  window.addEventListener('pageshow', event => { if (event.persisted) void change(); });
}

void init();
