(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  TR.DEFAULTS = {
    apiKey: '',
    model: 'qwen/qwen3.7-flash',
    sourceLang: 'es',
    targetLang: 'en',
    fallbackLang: 'es',
    smartTarget: true,
    theme: 'auto',
  };

  TR.getSettings = function () {
    return browser.storage.local.get(TR.DEFAULTS);
  };

  TR.setSettings = function (patch) {
    return browser.storage.local.set(patch);
  };

  TR.PANEL_DEFAULTS = {
    sourceLang: TR.DEFAULTS.sourceLang,
    targetLang: TR.DEFAULTS.targetLang,
    fallbackLang: TR.DEFAULTS.fallbackLang,
    smartTarget: TR.DEFAULTS.smartTarget,
    theme: TR.DEFAULTS.theme,
  };

  TR.getPanelSettings = function () {
    return browser.storage.local.get(TR.PANEL_DEFAULTS);
  };
})();
