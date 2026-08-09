(function () {
  'use strict';

  const TR = globalThis.TR;

  const el = {
    apiKey: document.getElementById('apiKey'),
    reveal: document.getElementById('reveal'),
    model: document.getElementById('model'),
    models: document.getElementById('models'),
    test: document.getElementById('test'),
    testStatus: document.getElementById('testStatus'),
    targetLang: document.getElementById('targetLang'),
    fallbackLang: document.getElementById('fallbackLang'),
    sourceLang: document.getElementById('sourceLang'),
    smartTarget: document.getElementById('smartTarget'),
    theme: document.getElementById('theme'),
    saved: document.getElementById('saved'),
  };

  function fillLanguages() {
    for (const lang of TR.LANGUAGES) {
      el.targetLang.append(new Option(lang.name, lang.code));
      el.fallbackLang.append(new Option(lang.name, lang.code));
      el.sourceLang.append(new Option(lang.name, lang.code));
    }
    el.sourceLang.prepend(new Option(TR.AUTO_LABEL, TR.AUTO));
  }

  async function load() {
    const settings = await TR.getSettings();

    el.apiKey.value = settings.apiKey;
    el.model.value = settings.model;
    el.targetLang.value = settings.targetLang;
    el.fallbackLang.value = settings.fallbackLang;
    el.sourceLang.value = settings.sourceLang;
    el.smartTarget.checked = settings.smartTarget;
    el.theme.value = settings.theme;
  }

  let savedTimer = null;

  async function save() {
    await TR.setSettings({
      apiKey: el.apiKey.value.trim(),
      model: el.model.value.trim() || TR.DEFAULTS.model,
      targetLang: el.targetLang.value,
      fallbackLang: el.fallbackLang.value,
      sourceLang: el.sourceLang.value,
      smartTarget: el.smartTarget.checked,
      theme: el.theme.value,
    });

    el.saved.hidden = false;
    clearTimeout(savedTimer);
    savedTimer = setTimeout(() => {
      el.saved.hidden = true;
    }, 1400);
  }

  function setTestStatus(text, kind) {
    el.testStatus.textContent = text;
    el.testStatus.className = `status${kind ? ` ${kind}` : ''}`;
  }

  async function test() {
    const apiKey = el.apiKey.value.trim();
    if (!apiKey) {
      setTestStatus('Paste an API key first.', 'error');
      return;
    }

    el.test.disabled = true;
    setTestStatus('Checking…');

    try {
      await TR.testKey({ apiKey, model: el.model.value.trim() || TR.DEFAULTS.model });
      setTestStatus('Key works.', 'ok');
    } catch (err) {
      setTestStatus((err && err.message) || 'Request failed.', 'error');
    } finally {
      el.test.disabled = false;
    }
  }

  async function loadModels() {
    try {
      const ids = await TR.listModels();
      const frag = document.createDocumentFragment();
      for (const id of ids) {
        const option = document.createElement('option');
        option.value = id;
        frag.append(option);
      }
      el.models.append(frag);
    } catch {}
  }

  el.reveal.addEventListener('click', () => {
    const hidden = el.apiKey.type === 'password';
    el.apiKey.type = hidden ? 'text' : 'password';
    el.reveal.textContent = hidden ? 'Hide' : 'Show';
  });

  el.test.addEventListener('click', test);

  for (const node of [
    el.apiKey,
    el.model,
    el.targetLang,
    el.fallbackLang,
    el.sourceLang,
    el.smartTarget,
    el.theme,
  ]) {
    node.addEventListener('change', save);
  }

  fillLanguages();
  load();
  loadModels();
})();
