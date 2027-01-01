/*!
 * TableGrab · 表抓 — content.js
 * 扫描当前页面的表格，把结果交给 popup。
 */
(function () {
  'use strict';
  if (window.__tablegrabReady) return;
  window.__tablegrabReady = true;

  var MAX_ROWS = 2000;

  chrome.runtime.onMessage.addListener(function (msg, sender, sendResponse) {
    if (!msg || msg.type !== 'tablegrab:scan') return;
    try {
      var all = window.TableGrab.tables.collectTables(document);
      var tables = all.slice(0, 40).map(function (t) {
        return {
          index: t.index,
          caption: t.caption,
          headerRows: t.headerRows,
          rowsCount: t.rowsCount,
          colsCount: t.colsCount,
          rows: t.rows.slice(0, MAX_ROWS),
          truncated: t.rowsCount > MAX_ROWS
        };
      });
      sendResponse({ ok: true, tables: tables, total: all.length, url: location.href, title: document.title });
    } catch (e) {
      sendResponse({ ok: false, error: String((e && e.message) || e) });
    }
  });
})();
