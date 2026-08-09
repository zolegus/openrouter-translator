(function () {
  'use strict';

  const TR = globalThis.TR || (globalThis.TR = {});

  TR.PANEL_CSS = `
:host {
  --bg: rgba(46, 46, 48, 0.93);
  --edge: rgba(255, 255, 255, 0.10);
  --text: #ffffff;
  --muted: #c7c7cc;
  --pill: #4a4a4d;
  --pill-hover: #57575a;
  --field: rgba(255, 255, 255, 0.16);
  --field-focus: #8e99a8;
  --hover: rgba(255, 255, 255, 0.10);
  --btn: #a9a9af;
  --btn-hover: #bdbdc2;
  --btn-text: #1c1c1e;
  --danger: #ff7a75;
  --shadow: 0 12px 40px rgba(0, 0, 0, 0.45), 0 0 0 0.5px rgba(0, 0, 0, 0.55);
  color-scheme: dark;
}

:host([data-theme="light"]) {
  --bg: rgba(246, 246, 248, 0.94);
  --edge: rgba(0, 0, 0, 0.10);
  --text: #1c1c1e;
  --muted: #6e6e73;
  --pill: #ffffff;
  --pill-hover: #f0f0f3;
  --field: rgba(0, 0, 0, 0.16);
  --field-focus: #6f7785;
  --hover: rgba(0, 0, 0, 0.06);
  --btn: #d7d7dc;
  --btn-hover: #c9c9cf;
  --btn-text: #1c1c1e;
  --danger: #c72c22;
  --shadow: 0 12px 40px rgba(0, 0, 0, 0.20), 0 0 0 0.5px rgba(0, 0, 0, 0.12);
  color-scheme: light;
}

@media (prefers-color-scheme: light) {
  :host([data-theme="auto"]) {
    --bg: rgba(246, 246, 248, 0.94);
    --edge: rgba(0, 0, 0, 0.10);
    --text: #1c1c1e;
    --muted: #6e6e73;
    --pill: #ffffff;
    --pill-hover: #f0f0f3;
    --field: rgba(0, 0, 0, 0.16);
    --field-focus: #6f7785;
    --hover: rgba(0, 0, 0, 0.06);
    --btn: #d7d7dc;
    --btn-hover: #c9c9cf;
    --btn-text: #1c1c1e;
    --danger: #c72c22;
    --shadow: 0 12px 40px rgba(0, 0, 0, 0.20), 0 0 0 0.5px rgba(0, 0, 0, 0.12);
    color-scheme: light;
  }
}

* {
  box-sizing: border-box;
  margin: 0;
  padding: 0;
}

[hidden] {
  display: none !important;
}

.panel {
  width: 380px;
  max-width: calc(100vw - 24px);
  padding: 14px 16px 12px;
  display: flex;
  flex-direction: column;
  gap: 10px;

  background: var(--bg);
  -webkit-backdrop-filter: blur(30px) saturate(180%);
  backdrop-filter: blur(30px) saturate(180%);
  border: 1px solid var(--edge);
  border-radius: 18px;
  box-shadow: var(--shadow);

  color: var(--text);
  font: 400 13px/1.35 system-ui, -apple-system, "Segoe UI", Cantarell, "Noto Sans", sans-serif;
  letter-spacing: normal;
  word-spacing: normal;
  text-align: left;
  text-indent: 0;
  text-transform: none;
  direction: ltr;
  white-space: normal;
  visibility: visible;
  opacity: 1;
  user-select: none;
  -webkit-user-select: none;
}

.head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  cursor: grab;
}

.head.dragging {
  cursor: grabbing;
}

.title {
  font-size: 15px;
  font-weight: 600;
  letter-spacing: -0.01em;
}

.gear {
  flex: none;
  width: 26px;
  height: 26px;
  display: grid;
  place-items: center;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--muted);
  cursor: pointer;
}

.gear:hover {
  background: var(--hover);
  color: var(--text);
}

.langs {
  display: grid;
  grid-template-columns: 1fr 1fr;
  gap: 10px;
}

.field {
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 5px;
}

.label {
  font-size: 12px;
  color: var(--text);
  opacity: 0.85;
}

.sel {
  position: relative;
}

.sel::after {
  content: "";
  position: absolute;
  top: 50%;
  right: 12px;
  width: 7px;
  height: 7px;
  border-right: 1.6px solid var(--muted);
  border-bottom: 1.6px solid var(--muted);
  transform: translateY(-70%) rotate(45deg);
  pointer-events: none;
}

select {
  width: 100%;
  height: 36px;
  padding: 0 30px 0 11px;
  appearance: none;
  -webkit-appearance: none;
  border: 1px solid transparent;
  border-radius: 9px;
  background: var(--pill);
  color: var(--text);
  font: inherit;
  font-size: 14px;
  text-overflow: ellipsis;
  cursor: pointer;
}

select:hover {
  background: var(--pill-hover);
}

select:focus-visible {
  outline: 2px solid var(--field-focus);
  outline-offset: 1px;
}

.result {
  border: 1.5px solid var(--field);
  border-radius: 10px;
  transition: border-color 0.12s ease;
}

.result:focus-within {
  border-color: var(--field-focus);
}

textarea {
  display: block;
  width: 100%;
  height: 132px;
  padding: 10px 12px;
  resize: none;
  border: 0;
  outline: 0;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 15px;
  line-height: 1.4;
  user-select: text;
  -webkit-user-select: text;
  scrollbar-width: thin;
}

textarea::placeholder {
  color: var(--muted);
  opacity: 0.75;
}

.status {
  font-size: 12px;
  line-height: 1.3;
  color: var(--muted);
}

.status.error {
  color: var(--danger);
}

.foot {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 10px;
}

.link {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  margin-left: -8px;
  padding: 6px 8px;
  border: 0;
  border-radius: 7px;
  background: transparent;
  color: var(--text);
  font: inherit;
  font-size: 14px;
  cursor: pointer;
}

.link:hover {
  background: var(--hover);
}

.link:disabled {
  opacity: 0.45;
  cursor: default;
  background: transparent;
}

.done {
  flex: none;
  padding: 8px 18px;
  border: 0;
  border-radius: 9px;
  background: var(--btn);
  color: var(--btn-text);
  font: inherit;
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}

.done:hover {
  background: var(--btn-hover);
}

@media (prefers-reduced-motion: reduce) {
  .result {
    transition: none;
  }
}
`;
})();
