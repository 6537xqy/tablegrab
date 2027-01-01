/*!
 * TableGrab · 表抓 — popup.js
 */
'use strict';

const $ = (sel) => document.querySelector(sel);

const CORE_FILES = ['src/core/tables.js', 'src/content.js'];
const PREVIEW_ROWS = 6;
const PREVIEW_COLS = 8;

let tables = [];
let current = 0;

function show(id) {
  ['loading', 'error', 'empty', 'content'].forEach((k) => {
    const el = document.getElementById(k);
    if (el) el.hidden = k !== id;
  });
}

function fail(text) {
  $('#error-text').textContent = text || '这个页面暂时读不了呢';
  show('error');
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (e) {
    const ta = document.createElement('textarea');
    ta.value = text;
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (err) { ok = false; }
    ta.remove();
    return ok;
  }
}

function flash(btn, text) {
  const original = btn.textContent;
  btn.textContent = text;
  setTimeout(() => { btn.textContent = original; }, 1400);
}

function renderChips() {
  const box = $('#chips');
  box.innerHTML = '';
  tables.forEach((t, i) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'chip';
    b.setAttribute('aria-selected', String(i === current));
    const name = t.caption ? t.caption.slice(0, 14) : '表格 ' + (i + 1);
    b.textContent = name + ' · ' + t.rowsCount + '×' + t.colsCount;
    b.title = t.caption || ('表格 ' + (i + 1));
    b.addEventListener('click', () => { current = i; renderChips(); renderPreview(); });
    box.appendChild(b);
  });
}

function renderPreview() {
  const t = tables[current];
  if (!t) return;

  const wrap = $('#preview');
  wrap.innerHTML = '';

  const rows = t.rows.slice(0, PREVIEW_ROWS);
  const cols = Math.min(t.colsCount, PREVIEW_COLS);

  rows.forEach((row, r) => {
    const tr = document.createElement('tr');
    for (let c = 0; c < cols; c++) {
      const cell = document.createElement(r === 0 ? 'th' : 'td');
      cell.textContent = row[c] == null ? '' : row[c];
      tr.appendChild(cell);
    }
    wrap.appendChild(tr);
  });

  const bits = [];
  if (t.rowsCount > PREVIEW_ROWS) bits.push('只预览前 ' + PREVIEW_ROWS + ' 行');
  if (t.colsCount > PREVIEW_COLS) bits.push('只预览前 ' + PREVIEW_COLS + ' 列');
  if (t.truncated) bits.push('表格太大，只取了前 2000 行');
  $('#preview-note').textContent = bits.join('；') || ('共 ' + t.rowsCount + ' 行 × ' + t.colsCount + ' 列');

  $('#summary').textContent = '找到 ' + tables.length + ' 张表格，当前：' + t.rowsCount + ' 行 × ' + t.colsCount + ' 列';
}

function downloadCSV() {
  const t = tables[current];
  if (!t) return;
  const text = '\uFEFF' + window.TableGrab.tables.csv(t.rows, ',');
  const blob = new Blob([text], { type: 'text/csv;charset=utf-8' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  const stamp = new Date().toISOString().slice(0, 10);
  a.href = url;
  a.download = 'table-' + (current + 1) + '-' + stamp + '.csv';
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

async function boot() {
  let tab;
  try {
    const tabs = await chrome.tabs.query({ active: true, currentWindow: true });
    tab = tabs[0];
  } catch (e) {
    return fail();
  }
  if (!tab || !tab.id) return fail();
  if (/^(chrome|edge|about|chrome-extension|devtools):/i.test(tab.url || '')) {
    return fail('这个页面不允许扩展读取呢');
  }

  try {
    await chrome.scripting.executeScript({ target: { tabId: tab.id }, files: CORE_FILES });
    const res = await chrome.tabs.sendMessage(tab.id, { type: 'tablegrab:scan' });
    if (!res || !res.ok) return fail(res && res.error);
    tables = res.tables || [];
    if (!tables.length) return show('empty');
    current = 0;
    renderChips();
    renderPreview();
    show('content');
  } catch (e) {
    fail(String((e && e.message) || e));
  }
}

document.querySelectorAll('[data-fmt]').forEach((btn) => {
  btn.addEventListener('click', async () => {
    const t = tables[current];
    if (!t) return;
    const text = window.TableGrab.tables.exportAs(t.rows, btn.dataset.fmt);
    const ok = await copyText(text);
    flash(btn, ok ? '已复制 ✓' : '复制失败');
  });
});

$('#download').addEventListener('click', downloadCSV);

boot();
