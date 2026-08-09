(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  const MENU_ID = 'tr-translate';
  const MENU_TITLE = 'Translate';

  const CONTENT_FILES = [
    'src/common/languages.js',
    'src/common/settings.js',
    'src/content/panel-styles.js',
    'src/content/content.js',
  ];

  async function ensureMenu() {
    await browser.menus.removeAll();
    browser.menus.create({
      id: MENU_ID,
      title: MENU_TITLE,
      contexts: ['selection'],
    });
  }

  browser.runtime.onInstalled.addListener(ensureMenu);
  browser.runtime.onStartup.addListener(ensureMenu);

  browser.menus.onClicked.addListener(async (info, tab) => {
    if (info.menuItemId !== MENU_ID || !tab) return;

    const message = { type: 'OPEN_PANEL', text: info.selectionText || '' };
    const options = typeof info.frameId === 'number' ? { frameId: info.frameId } : undefined;

    try {
      await browser.tabs.sendMessage(tab.id, message, options);
      return;
    } catch {}

    try {
      const target = { tabId: tab.id };
      if (options) target.frameIds = [info.frameId];
      await browser.scripting.executeScript({ target, files: CONTENT_FILES });
      await browser.tabs.sendMessage(tab.id, message, options);
    } catch (err) {
      console.warn('[translator] cannot open the panel here:', err && err.message);
    }
  });

  const MAX_CACHED_CHARS = 20000;
  const MAX_MEM_ENTRIES = 200;
  const memCache = new Map();
  const hasSessionStore = Boolean(browser.storage && browser.storage.session);

  function fnv1a(str) {
    let h = 0x811c9dc5;
    for (let i = 0; i < str.length; i++) {
      h ^= str.charCodeAt(i);
      h = Math.imul(h, 0x01000193);
    }
    return (h >>> 0).toString(36);
  }

  function cacheKey(model, from, to, text) {
    return `${model}|${from}|${to}|${text}`;
  }

  async function cacheGet(fullKey) {
    const slot = `tc:${fnv1a(fullKey)}`;

    const local = memCache.get(slot);
    if (local) return local.k === fullKey ? local.t : null;

    if (!hasSessionStore) return null;
    try {
      const stored = await browser.storage.session.get(slot);
      const entry = stored[slot];
      return entry && entry.k === fullKey ? entry.t : null;
    } catch {
      return null;
    }
  }

  async function cacheSet(fullKey, translation) {
    if (fullKey.length > MAX_CACHED_CHARS) return;

    const slot = `tc:${fnv1a(fullKey)}`;
    const entry = { k: fullKey, t: translation };

    memCache.set(slot, entry);
    if (memCache.size > MAX_MEM_ENTRIES) {
      memCache.delete(memCache.keys().next().value);
    }

    if (!hasSessionStore) return;
    try {
      await browser.storage.session.set({ [slot]: entry });
    } catch {}
  }

  function post(port, message) {
    try {
      port.postMessage(message);
    } catch {}
  }

  browser.runtime.onConnect.addListener((port) => {
    if (port.name !== 'translate') return;

    let inFlight = null;

    port.onDisconnect.addListener(() => {
      if (inFlight) inFlight.abort();
      inFlight = null;
    });

    port.onMessage.addListener(async (msg) => {
      if (!msg) return;

      if (msg.type === 'CANCEL') {
        if (inFlight) inFlight.abort();
        inFlight = null;
        return;
      }
      if (msg.type !== 'TRANSLATE') return;

      if (inFlight) inFlight.abort();
      const controller = new AbortController();
      inFlight = controller;

      const { id, text, from, to } = msg;

      try {
        const settings = await TR.getSettings();
        const key = cacheKey(settings.model, from, to, text);

        const cached = await cacheGet(key);
        if (cached != null) {
          if (!controller.signal.aborted) post(port, { type: 'DONE', id, text: cached, cached: true });
          return;
        }

        const translation = await TR.translate({
          text,
          from,
          to,
          settings,
          signal: controller.signal,
          onDelta: (chunk) => post(port, { type: 'DELTA', id, chunk }),
        });

        if (controller.signal.aborted) return;
        await cacheSet(key, translation);
        post(port, { type: 'DONE', id, text: translation });
      } catch (err) {
        if (controller.signal.aborted || (err && err.name === 'AbortError')) return;
        post(port, {
          type: 'ERROR',
          id,
          message: (err && err.message) || String(err),
          code: (err && err.code) || 'error',
        });
      } finally {
        if (inFlight === controller) inFlight = null;
      }
    });
  });

  browser.runtime.onMessage.addListener((msg) => {
    if (msg && msg.type === 'OPEN_OPTIONS') {
      return browser.runtime.openOptionsPage().then(() => ({ ok: true }));
    }
    return undefined;
  });
})();
