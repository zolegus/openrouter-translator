(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  TR.API_BASE = 'https://openrouter.ai/api/v1';

  TR.TranslateError = class TranslateError extends Error {
    constructor(message, code) {
      super(message);
      this.name = 'TranslateError';
      this.code = code || 'error';
    }
  };

  function systemPrompt(from, to) {
    const source =
      from && from !== TR.AUTO ? `from ${TR.languageName(from)} ` : 'from whatever language it is in ';
    const target = TR.languageName(to);

    return [
      `You are a translation engine. Translate the user's text ${source}into ${target}.`,
      'Rules:',
      '- Output ONLY the translation. No preamble, no notes, no quotes wrapped around it.',
      '- Preserve line breaks, list markers, numbering, code, URLs and markup exactly as given.',
      '- Keep proper nouns, brand names and identifiers untranslated unless a standard ' +
        `${target} form exists.`,
      `- If the text is already in ${target}, return it unchanged.`,
    ].join('\n');
  }

  const HTTP_MESSAGES = {
    400: 'OpenRouter rejected the request. Check the model id in settings.',
    401: 'Invalid API key. Check it in settings.',
    402: 'Out of OpenRouter credits.',
    403: 'Request refused by OpenRouter (moderation, or a restricted key).',
    404: 'Model not found. Check the model id in settings.',
    408: 'OpenRouter timed out. Try again.',
    429: 'Rate limited. Wait a moment and try again.',
    502: 'The model provider is unavailable right now.',
    503: 'The model provider is unavailable right now.',
  };

  async function httpError(res) {
    let detail = '';
    try {
      const body = await res.json();
      detail = (body && body.error && body.error.message) || '';
    } catch {}
    const base = HTTP_MESSAGES[res.status] || `OpenRouter error ${res.status}.`;
    return new TR.TranslateError(detail ? `${base} (${detail})` : base, `http_${res.status}`);
  }

  function headers(apiKey) {
    return {
      Authorization: `Bearer ${apiKey}`,
      'Content-Type': 'application/json',
      'X-Title': 'OpenRouter Translator',
    };
  }

  TR.translate = async function ({ text, from, to, settings, signal, onDelta }) {
    if (!settings.apiKey) {
      throw new TR.TranslateError('No API key yet — open settings and paste your OpenRouter key.', 'no_key');
    }

    let res;
    try {
      res = await fetch(`${TR.API_BASE}/chat/completions`, {
        method: 'POST',
        signal,
        headers: headers(settings.apiKey),
        body: JSON.stringify({
          model: settings.model || TR.DEFAULTS.model,
          stream: true,
          temperature: 0.2,
          max_tokens: 4096,
          messages: [
            { role: 'system', content: systemPrompt(from, to) },
            { role: 'user', content: text },
          ],
        }),
      });
    } catch (err) {
      if (err && err.name === 'AbortError') throw err;
      throw new TR.TranslateError('Network error — could not reach openrouter.ai.', 'network');
    }

    if (!res.ok) throw await httpError(res);
    if (!res.body) throw new TR.TranslateError('OpenRouter returned an empty response.', 'empty');

    return readStream(res.body, onDelta);
  };

  const DONE_SENTINEL = Symbol('done');

  function parseLine(rawLine) {
    const line = rawLine.trim();
    if (!line || line.startsWith(':') || !line.startsWith('data:')) return '';

    const payload = line.slice(5).trim();
    if (payload === '[DONE]') return DONE_SENTINEL;

    let frame;
    try {
      frame = JSON.parse(payload);
    } catch {
      return '';
    }

    if (frame.error) {
      throw new TR.TranslateError(frame.error.message || 'Upstream model error.', 'upstream');
    }

    const delta = frame.choices && frame.choices[0] && frame.choices[0].delta;
    return (delta && delta.content) || '';
  }

  async function readStream(body, onDelta) {
    const reader = body.getReader();
    const decoder = new TextDecoder();
    let buffer = '';
    let out = '';

    const consume = (line) => {
      const chunk = parseLine(line);
      if (chunk === DONE_SENTINEL) return true;
      if (chunk) {
        out += chunk;
        if (onDelta) onDelta(chunk);
      }
      return false;
    };

    try {
      for (;;) {
        const { done, value } = await reader.read();
        if (done) break;

        buffer += decoder.decode(value, { stream: true });

        let nl;
        while ((nl = buffer.indexOf('\n')) !== -1) {
          const line = buffer.slice(0, nl);
          buffer = buffer.slice(nl + 1);
          if (consume(line)) return out;
        }
      }

      if (buffer) consume(buffer);
    } finally {
      reader.cancel().catch(() => {});
    }

    return out;
  }

  TR.listModels = async function () {
    const res = await fetch(`${TR.API_BASE}/models`);
    if (!res.ok) throw new Error(`models request failed: ${res.status}`);
    const body = await res.json();
    return (body.data || []).map((m) => m.id).sort();
  };

  TR.testKey = async function (settings) {
    const res = await fetch(`${TR.API_BASE}/chat/completions`, {
      method: 'POST',
      headers: headers(settings.apiKey),
      body: JSON.stringify({
        model: settings.model || TR.DEFAULTS.model,
        max_tokens: 1,
        messages: [{ role: 'user', content: 'ping' }],
      }),
    });
    if (!res.ok) throw await httpError(res);
    return true;
  };
})();
