// WidePane popup: three switches persisted in chrome.storage.sync + one localized status line.
const DEFAULTS = { enabled: true, showContext: true, enableShorts: true };
const enabledEl = document.getElementById('enabled');
const contextEl = document.getElementById('recs');
const shortsEl = document.getElementById('enableShorts');
const statusEl = document.getElementById('status');

function t(key, fallback = '') {
  try {
    return globalThis.chrome?.i18n?.getMessage?.(key) || fallback;
  } catch {
    return fallback;
  }
}

function applyI18n() {
  try {
    const lang = globalThis.chrome?.i18n?.getUILanguage?.();
    if (lang) document.documentElement.lang = lang;
  } catch {
    // Keep default lang="en".
  }
  document.title = t('brandShort', 'WidePane');
  for (const el of document.querySelectorAll('[data-i18n]')) {
    const msg = t(el.dataset.i18n, el.textContent.trim());
    if (msg) el.textContent = msg;
  }
}

const STATUS = {
  active: t('statusActive', 'Active on this tab'),
  viewport: t('statusViewport', 'Window too narrow — widen your browser window'),
  theater: t('statusTheater', 'Theater or fullscreen mode: native layout'),
  fullscreen: t('statusTheater', 'Theater or fullscreen mode: native layout'),
  disabled: t('statusDisabled', 'Turned off'),
  'shorts-disabled': t('statusShortsDisabled', 'Shorts wide layout turned off'),
  'unsupported-layout': t('statusUnsupported', 'Unsupported YouTube layout: using native view'),
  geometry: t('statusUnsupported', 'Unsupported YouTube layout: using native view'),
  missing: t('statusUnsupported', 'Unsupported YouTube layout: using native view'),
  pending: t('statusPending', 'Loading video…'),
  none: t('statusNone', 'Open a YouTube video or Short'),
};

function render(s) {
  const on = s.enabled !== false;
  enabledEl.checked = on;
  contextEl.checked = s.showContext !== false;
  contextEl.disabled = !on;
  shortsEl.checked = s.enableShorts !== false;
  shortsEl.disabled = !on;
}

// The tab the popup belongs to. In the real toolbar popup getCurrent() is undefined and the
// active tab of this window is the page. (When popup.html is opened as a tab, e.g. in tests,
// use the active tab of another window.)
async function targetTab() {
  const self = await chrome.tabs.getCurrent();
  const tabs = await chrome.tabs.query(self ? { active: true } : { active: true, currentWindow: true });
  return tabs.find((tab) => !self || tab.id !== self.id) ?? null;
}

async function refreshStatus() {
  let text = STATUS.none;
  try {
    const tab = await targetTab();
    if (tab?.id != null) {
      const res = await chrome.tabs.sendMessage(tab.id, { uw: 'status' });
      if (res) text = res.active ? STATUS.active : (STATUS[res.reason] ?? STATUS.none);
    }
  } catch {
    // No WidePane content script in that tab (not YouTube): keep the default hint.
  }
  statusEl.textContent = text;
}

async function init() {
  applyI18n();
  try {
    render(await chrome.storage.sync.get(DEFAULTS));
  } catch (e) {
    console.error('[WidePane] popup: failed to read settings', e);
  }
  await refreshStatus();
}

async function save(patch) {
  try {
    await chrome.storage.sync.set(patch);
  } catch (e) {
    console.error('[WidePane] popup: failed to save settings', e);
  }
}

enabledEl.addEventListener('change', () => {
  const on = enabledEl.checked;
  contextEl.disabled = !on;
  shortsEl.disabled = !on;
  save({ enabled: on });
});
contextEl.addEventListener('change', () => save({ showContext: contextEl.checked }));
shortsEl.addEventListener('change', () => save({ enableShorts: shortsEl.checked }));

chrome.storage.onChanged.addListener(async (changes, area) => {
  if (area !== 'sync' || !('enabled' in changes || 'showContext' in changes || 'enableShorts' in changes)) return;
  try {
    render(await chrome.storage.sync.get(DEFAULTS));
  } catch (e) {
    console.error('[WidePane] popup: failed to refresh settings', e);
  }
  // the page applies the change on its next frame; ask again shortly after
  setTimeout(refreshStatus, 250);
});

init();
