(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  if (window.__trTranslatorLoaded) return;
  window.__trTranslatorLoaded = true;

  const SVG_NS = 'http://www.w3.org/2000/svg';
  const SVG_TAGS = new Set(['svg', 'path', 'circle', 'rect']);

  function el(tag, attrs, children) {
    const node = SVG_TAGS.has(tag)
      ? document.createElementNS(SVG_NS, tag)
      : document.createElement(tag);

    if (attrs) {
      for (const [name, value] of Object.entries(attrs)) {
        if (name === 'text') node.textContent = value;
        else node.setAttribute(name, value);
      }
    }
    if (children) node.append(...children);
    return node;
  }

  function gearIcon() {
    return el(
      'svg',
      {
        viewBox: '0 0 20 20',
        width: '17',
        height: '17',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.5',
        'stroke-linecap': 'round',
      },
      [
        el('circle', { cx: '10', cy: '10', r: '2.7' }),
        el('path', {
          d:
            'M10 2.3v1.7M10 16v1.7M17.7 10H16M4 10H2.3' +
            'M15.4 4.6l-1.2 1.2M5.8 14.2l-1.2 1.2M15.4 15.4l-1.2-1.2M5.8 5.8L4.6 4.6',
        }),
      ]
    );
  }

  function copyIcon() {
    return el(
      'svg',
      {
        viewBox: '0 0 20 20',
        width: '15',
        height: '15',
        fill: 'none',
        stroke: 'currentColor',
        'stroke-width': '1.4',
        'stroke-linecap': 'round',
        'stroke-linejoin': 'round',
      },
      [
        el('rect', { x: '7', y: '7', width: '9', height: '9.5', rx: '2' }),
        el('path', { d: 'M13 4.2H6A1.8 1.8 0 0 0 4.2 6v7' }),
      ]
    );
  }

  function languageField(label, id, selectClass) {
    const select = el('select', { class: selectClass, 'aria-labelledby': id });
    return {
      select,
      node: el('div', { class: 'field' }, [
        el('span', { class: 'label', id, text: label }),
        el('div', { class: 'sel' }, [select]),
      ]),
    };
  }

  let host = null;
  let ui = null;
  let sheet = null;

  let settings = null;
  let sourceText = '';
  let requestId = 0;
  let port = null;
  let lastRange = null;
  let copyTimer = null;
  let manualTarget = null;

  document.addEventListener(
    'selectionchange',
    () => {
      const sel = document.getSelection();
      if (!sel || sel.isCollapsed || !sel.rangeCount) return;
      lastRange = sel.getRangeAt(0).cloneRange();
    },
    true
  );

  function anchorRect() {
    const sel = document.getSelection();
    const range =
      sel && !sel.isCollapsed && sel.rangeCount ? sel.getRangeAt(0) : lastRange;
    if (!range) return null;

    let rect;
    try {
      rect = range.getBoundingClientRect();
    } catch {
      return null;
    }
    return rect && (rect.width || rect.height) ? rect : null;
  }

  function build() {
    host = document.createElement('div');
    host.setAttribute('data-theme', 'auto');

    const pin = {
      all: 'initial',
      position: 'fixed',
      top: '0px',
      left: '0px',
      width: 'auto',
      height: 'auto',
      margin: '0',
      padding: '0',
      border: '0',
      'z-index': '2147483647',
      display: 'none',
      'pointer-events': 'auto',
      isolation: 'isolate',
    };
    for (const [prop, value] of Object.entries(pin)) {
      host.style.setProperty(prop, value, 'important');
    }

    const shadow = host.attachShadow({ mode: 'closed' });

    try {
      sheet = new CSSStyleSheet();
      sheet.replaceSync(TR.PANEL_CSS);
      shadow.adoptedStyleSheets = [sheet];
    } catch {
      const style = document.createElement('style');
      style.textContent = TR.PANEL_CSS;
      shadow.append(style);
    }

    const gear = el('button', { class: 'gear', type: 'button', title: 'Settings', 'aria-label': 'Settings' }, [
      gearIcon(),
    ]);
    const head = el('div', { class: 'head' }, [
      el('div', { class: 'title', text: 'Translation' }),
      gear,
    ]);

    const from = languageField('From', 'tr-from-label', 'from');
    const to = languageField('To', 'tr-to-label', 'to');
    const langs = el('div', { class: 'langs' }, [from.node, to.node]);

    const out = el('textarea', { class: 'out', spellcheck: 'false', 'aria-label': 'Translation' });
    const result = el('div', { class: 'result' }, [out]);

    const status = el('div', { class: 'status', hidden: '' });

    const copyLabel = el('span', { class: 'copy-label', text: 'Copy' });
    const copyButton = el('button', { class: 'link copy', type: 'button' }, [copyIcon(), copyLabel]);
    const done = el('button', { class: 'done', type: 'button', text: 'Done' });
    const foot = el('div', { class: 'foot' }, [copyButton, done]);

    const panel = el('div', { class: 'panel' }, [head, langs, result, status, foot]);
    shadow.append(panel);

    ui = {
      panel,
      head,
      gear,
      from: from.select,
      to: to.select,
      out,
      status,
      copy: copyButton,
      copyLabel,
      done,
    };

    fillLanguages();
    wire();

    document.documentElement.append(host);
  }

  function fillLanguages() {
    ui.from.append(new Option(TR.AUTO_LABEL, TR.AUTO));
    for (const lang of TR.LANGUAGES) {
      ui.from.append(new Option(lang.name, lang.code));
      ui.to.append(new Option(lang.name, lang.code));
    }
  }

  function wire() {
    ui.done.addEventListener('click', close);
    ui.gear.addEventListener('click', () => {
      browser.runtime.sendMessage({ type: 'OPEN_OPTIONS' }).catch(() => {});
    });

    ui.from.addEventListener('change', run);
    ui.to.addEventListener('change', () => {
      manualTarget = ui.to.value;
      run();
    });

    ui.copy.addEventListener('click', copy);

    ui.panel.addEventListener('keydown', (event) => {
      if (event.key === 'Escape') {
        event.stopPropagation();
        close();
      }
    });

    enableDrag();
  }

  function enableDrag() {
    let origin = null;

    ui.head.addEventListener('pointerdown', (event) => {
      if (event.button !== 0 || ui.gear.contains(event.target)) return;

      const rect = host.getBoundingClientRect();
      origin = { x: event.clientX - rect.left, y: event.clientY - rect.top };
      ui.head.classList.add('dragging');
      ui.head.setPointerCapture(event.pointerId);
      event.preventDefault();
    });

    ui.head.addEventListener('pointermove', (event) => {
      if (!origin) return;
      place(event.clientX - origin.x, event.clientY - origin.y);
    });

    const end = (event) => {
      if (!origin) return;
      origin = null;
      ui.head.classList.remove('dragging');
      try {
        ui.head.releasePointerCapture(event.pointerId);
      } catch {}
    };
    ui.head.addEventListener('pointerup', end);
    ui.head.addEventListener('pointercancel', end);
  }

  function place(left, top) {
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = host.offsetWidth;
    const h = host.offsetHeight;

    const x = Math.min(Math.max(8, left), Math.max(8, vw - w - 8));
    const y = Math.min(Math.max(8, top), Math.max(8, vh - h - 8));

    host.style.setProperty('left', `${x}px`, 'important');
    host.style.setProperty('top', `${y}px`, 'important');
  }

  function anchor() {
    const vw = document.documentElement.clientWidth;
    const vh = document.documentElement.clientHeight;
    const w = host.offsetWidth;
    const h = host.offsetHeight;

    const rect = anchorRect();
    if (!rect) {
      place((vw - w) / 2, Math.max(8, (vh - h) / 3));
      return;
    }

    let top = rect.bottom + 10;
    if (top + h > vh - 8) top = rect.top - h - 10;

    place(rect.left + rect.width / 2 - w / 2, top);
  }

  async function open(text) {
    sourceText = text;
    if (!settings) settings = await TR.getPanelSettings();

    if (!host) build();

    host.setAttribute('data-theme', settings.theme || 'auto');
    ui.from.value = settings.sourceLang || TR.AUTO;
    ui.to.value = manualTarget || TR.pickTarget(text, settings);

    host.style.setProperty('display', 'block', 'important');
    host.style.setProperty('visibility', 'hidden', 'important');
    anchor();
    host.style.setProperty('visibility', 'visible', 'important');

    run();
  }

  function close() {
    if (!host) return;

    host.style.setProperty('display', 'none', 'important');
    requestId++;

    if (port) {
      port.disconnect();
      port = null;
    }
  }

  function isOpen() {
    return Boolean(host) && host.style.display !== 'none';
  }

  document.addEventListener(
    'pointerdown',
    (event) => {
      if (!isOpen()) return;
      const path = typeof event.composedPath === 'function' ? event.composedPath() : [];
      if (event.target === host || path.includes(host)) return;
      close();
    },
    true
  );

  window.addEventListener(
    'keydown',
    (event) => {
      if (event.key === 'Escape' && isOpen()) close();
    },
    true
  );

  function connect() {
    if (port) return port;

    port = browser.runtime.connect({ name: 'translate' });
    port.onMessage.addListener(onPortMessage);
    port.onDisconnect.addListener(() => {
      port = null;
    });
    return port;
  }

  function run() {
    if (!sourceText) return;

    const id = ++requestId;
    const to = ui.to.value;

    ui.out.value = '';
    ui.out.dir = TR.isRTL(to) ? 'rtl' : 'ltr';
    ui.out.placeholder = 'Translating…';
    ui.copy.disabled = true;
    setStatus('');

    const message = { type: 'TRANSLATE', id, text: sourceText, from: ui.from.value, to };

    try {
      connect().postMessage(message);
    } catch {
      port = null;
      try {
        connect().postMessage(message);
      } catch (err) {
        setStatus((err && err.message) || 'Could not reach the extension background page.', 'error');
      }
    }
  }

  function onPortMessage(msg) {
    if (!msg || msg.id !== requestId) return;

    if (msg.type === 'DELTA') {
      ui.out.placeholder = '';
      ui.out.value += msg.chunk;
      ui.out.scrollTop = ui.out.scrollHeight;
      ui.copy.disabled = false;
      return;
    }

    if (msg.type === 'DONE') {
      ui.out.placeholder = '';
      if (msg.cached || !ui.out.value) ui.out.value = msg.text || '';
      ui.copy.disabled = !ui.out.value;
      setStatus(ui.out.value ? '' : 'The model returned nothing. Try another model in settings.');
      return;
    }

    if (msg.type === 'ERROR') {
      ui.out.placeholder = '';
      ui.copy.disabled = !ui.out.value;
      setStatus(
        msg.message,
        'error',
        msg.code === 'no_key' ? { label: 'Open settings', type: 'OPEN_OPTIONS' } : null
      );
    }
  }

  function setStatus(text, kind, action) {
    ui.status.textContent = '';
    ui.status.classList.toggle('error', kind === 'error');

    if (!text) {
      ui.status.hidden = true;
      return;
    }

    ui.status.hidden = false;
    ui.status.append(document.createTextNode(text));

    if (action) {
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'link';
      button.style.padding = '2px 6px';
      button.style.marginLeft = '2px';
      button.style.fontSize = '12px';
      button.textContent = action.label;
      button.addEventListener('click', () => {
        browser.runtime.sendMessage({ type: action.type }).catch(() => {});
      });
      ui.status.append(button);
    }
  }

  async function copy() {
    const text = ui.out.value;
    if (!text) return;

    try {
      await navigator.clipboard.writeText(text);
    } catch {
      ui.out.focus();
      ui.out.select();
      document.execCommand('copy');
    }

    ui.copyLabel.textContent = 'Copied';
    clearTimeout(copyTimer);
    copyTimer = setTimeout(() => {
      ui.copyLabel.textContent = 'Copy';
    }, 1200);
  }

  browser.runtime.onMessage.addListener((msg) => {
    if (!msg || msg.type !== 'OPEN_PANEL') return undefined;

    const live = (document.getSelection() || '').toString().trim();
    const text = live || (msg.text || '').trim();
    if (!text) return Promise.resolve({ ok: false });

    return open(text).then(
      () => ({ ok: true }),
      (err) => ({ ok: false, error: String(err) })
    );
  });

  browser.storage.onChanged.addListener((changes, area) => {
    if (area !== 'local' || !settings) return;

    for (const [key, change] of Object.entries(changes)) {
      if (key in TR.PANEL_DEFAULTS) settings[key] = change.newValue;
    }
    if (host) host.setAttribute('data-theme', settings.theme || 'auto');
  });
})();
