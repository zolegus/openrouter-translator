(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  TR.AUTO = 'auto';
  TR.AUTO_LABEL = 'Detect language';

  TR.LANGUAGES = [
    { code: 'ar', name: 'Arabic', script: 'arabic' },
    { code: 'hy', name: 'Armenian', script: 'armenian' },
    { code: 'az', name: 'Azerbaijani', script: 'latin' },
    { code: 'be', name: 'Belarusian', script: 'cyrillic' },
    { code: 'bn', name: 'Bengali', script: 'bengali' },
    { code: 'bg', name: 'Bulgarian', script: 'cyrillic' },
    { code: 'ca', name: 'Catalan', script: 'latin' },
    { code: 'zh-Hans', name: 'Chinese (Simplified)', script: 'han' },
    { code: 'zh-Hant', name: 'Chinese (Traditional)', script: 'han' },
    { code: 'hr', name: 'Croatian', script: 'latin' },
    { code: 'cs', name: 'Czech', script: 'latin' },
    { code: 'da', name: 'Danish', script: 'latin' },
    { code: 'nl', name: 'Dutch', script: 'latin' },
    { code: 'en', name: 'English', script: 'latin' },
    { code: 'et', name: 'Estonian', script: 'latin' },
    { code: 'fi', name: 'Finnish', script: 'latin' },
    { code: 'fr', name: 'French', script: 'latin' },
    { code: 'ka', name: 'Georgian', script: 'georgian' },
    { code: 'de', name: 'German', script: 'latin' },
    { code: 'el', name: 'Greek', script: 'greek' },
    { code: 'he', name: 'Hebrew', script: 'hebrew' },
    { code: 'hi', name: 'Hindi', script: 'devanagari' },
    { code: 'hu', name: 'Hungarian', script: 'latin' },
    { code: 'id', name: 'Indonesian', script: 'latin' },
    { code: 'it', name: 'Italian', script: 'latin' },
    { code: 'ja', name: 'Japanese', script: 'kana' },
    { code: 'kk', name: 'Kazakh', script: 'cyrillic' },
    { code: 'ko', name: 'Korean', script: 'hangul' },
    { code: 'ky', name: 'Kyrgyz', script: 'cyrillic' },
    { code: 'lv', name: 'Latvian', script: 'latin' },
    { code: 'lt', name: 'Lithuanian', script: 'latin' },
    { code: 'ms', name: 'Malay', script: 'latin' },
    { code: 'no', name: 'Norwegian', script: 'latin' },
    { code: 'fa', name: 'Persian', script: 'arabic' },
    { code: 'pl', name: 'Polish', script: 'latin' },
    { code: 'pt', name: 'Portuguese', script: 'latin' },
    { code: 'ro', name: 'Romanian', script: 'latin' },
    { code: 'ru', name: 'Russian', script: 'cyrillic' },
    { code: 'sr', name: 'Serbian', script: 'cyrillic' },
    { code: 'sk', name: 'Slovak', script: 'latin' },
    { code: 'sl', name: 'Slovenian', script: 'latin' },
    { code: 'es', name: 'Spanish', script: 'latin' },
    { code: 'sv', name: 'Swedish', script: 'latin' },
    { code: 'th', name: 'Thai', script: 'thai' },
    { code: 'tr', name: 'Turkish', script: 'latin' },
    { code: 'uk', name: 'Ukrainian', script: 'cyrillic' },
    { code: 'ur', name: 'Urdu', script: 'arabic' },
    { code: 'uz', name: 'Uzbek', script: 'latin' },
    { code: 'vi', name: 'Vietnamese', script: 'latin' },
  ];

  const RTL_CODES = new Set(['ar', 'he', 'fa', 'ur']);

  TR.isRTL = function (code) {
    return RTL_CODES.has(code);
  };

  TR.languageName = function (code) {
    if (code === TR.AUTO) return TR.AUTO_LABEL;
    const lang = TR.LANGUAGES.find((l) => l.code === code);
    return lang ? lang.name : code;
  };

  const SCRIPT_TESTS = [
    ['cyrillic', /[\u0400-\u052F]/],
    ['han', /[\u3400-\u4DBF\u4E00-\u9FFF]/],
    ['kana', /[\u3040-\u30FF]/],
    ['hangul', /[\u1100-\u11FF\uAC00-\uD7AF]/],
    ['arabic', /[\u0600-\u06FF\u0750-\u077F]/],
    ['hebrew', /[\u0590-\u05FF]/],
    ['greek', /[\u0370-\u03FF]/],
    ['devanagari', /[\u0900-\u097F]/],
    ['bengali', /[\u0980-\u09FF]/],
    ['thai', /[\u0E00-\u0E7F]/],
    ['armenian', /[\u0530-\u058F]/],
    ['georgian', /[\u10A0-\u10FF]/],
    ['latin', /[A-Za-z\u00C0-\u024F]/],
  ];

  TR.scriptOf = function (text) {
    const sample = String(text || '').slice(0, 400);
    const tally = new Map();

    for (const ch of sample) {
      for (const [name, re] of SCRIPT_TESTS) {
        if (re.test(ch)) {
          tally.set(name, (tally.get(name) || 0) + 1);
          break;
        }
      }
    }

    let best = null;
    let bestCount = 0;
    for (const [name, count] of tally) {
      if (count > bestCount) {
        best = name;
        bestCount = count;
      }
    }
    return best;
  };

  TR.pickTarget = function (text, settings) {
    const target = settings.targetLang || 'en';
    if (!settings.smartTarget) return target;

    const lang = TR.LANGUAGES.find((l) => l.code === target);
    if (!lang || lang.script === 'latin') return target;

    return TR.scriptOf(text) === lang.script ? settings.fallbackLang || 'es' : target;
  };
})();
