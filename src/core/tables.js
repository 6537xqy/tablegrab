/*!
 * TableGrab · 表抓 — tables.js
 * 把网页里的 <table> 变成规整的二维数组（合并单元格会展开），再导出 CSV / TSV / Markdown / JSON。
 */
(function (root, factory) {
  var api = factory();
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.TableGrab = root.TableGrab || {};
  root.TableGrab.tables = api;
})(typeof globalThis !== 'undefined' ? globalThis : this, function () {
  'use strict';

  function clean(s) {
    return String(s == null ? '' : s).replace(/\u00a0/g, ' ').replace(/\s+/g, ' ').trim();
  }

  function cellText(cell) {
    var doc = cell.ownerDocument;
    var clone = cell.cloneNode(true);
    var junk = clone.querySelectorAll('script, style, noscript');
    for (var i = 0; i < junk.length; i++) junk[i].remove();
    var brs = clone.querySelectorAll('br');
    for (var j = 0; j < brs.length; j++) brs[j].replaceWith(doc.createTextNode(' '));
    return clean(clone.textContent);
  }

  function span(cell, attr) {
    var n = parseInt(cell.getAttribute(attr) || '1', 10);
    if (!n || n < 1) n = 1;
    return Math.min(n, 200);
  }

  /* 把一个 table 展开成矩形网格；rowspan / colspan 用空格补齐 */
  function buildGrid(table) {
    var rows = Array.prototype.slice.call(table.rows || []);
    var grid = [];

    for (var r = 0; r < rows.length; r++) {
      if (!grid[r]) grid[r] = [];
      var cells = Array.prototype.slice.call(rows[r].cells || []);
      var c = 0;
      for (var k = 0; k < cells.length; k++) {
        while (grid[r][c] !== undefined) c++;
        var cell = cells[k];
        var rs = span(cell, 'rowspan');
        var cs = span(cell, 'colspan');
        var text = cellText(cell);
        for (var i = 0; i < rs; i++) {
          if (!grid[r + i]) grid[r + i] = [];
          for (var j = 0; j < cs; j++) {
            grid[r + i][c + j] = i === 0 && j === 0 ? text : '';
          }
        }
        c += cs;
      }
    }

    var width = 0;
    for (var x = 0; x < grid.length; x++) width = Math.max(width, grid[x].length);
    if (!width) return [];

    return grid.map(function (row) {
      var out = [];
      for (var y = 0; y < width; y++) out.push(row[y] === undefined ? '' : row[y]);
      return out;
    });
  }

  /* 开头连续「整行都是 th」的行数，用来判断表头 */
  function headerRowCount(table) {
    var rows = table.rows || [];
    var n = 0;
    for (var i = 0; i < rows.length; i++) {
      var cells = rows[i].cells || [];
      if (!cells.length) break;
      var allTh = true;
      for (var j = 0; j < cells.length; j++) {
        if (String(cells[j].tagName).toUpperCase() !== 'TH') { allTh = false; break; }
      }
      if (!allTh) break;
      n++;
    }
    return n;
  }

  function captionOf(table) {
    var cap = table.caption ? clean(table.caption.textContent) : '';
    if (!cap) cap = clean(table.getAttribute('aria-label') || table.getAttribute('summary') || '');
    return cap;
  }

  function collectTables(doc) {
    var els = doc.querySelectorAll('table');
    var out = [];

    for (var i = 0; i < els.length; i++) {
      var t = els[i];
      if (t.parentElement && t.parentElement.closest && t.parentElement.closest('table')) continue; // 嵌套表格交给外层

      var grid = buildGrid(t);
      if (!grid.length) continue;

      var cols = grid[0].length;
      if (grid.length < 2 || cols < 2) continue; // 单行/单列的多半是排版用的

      var filled = 0;
      for (var r = 0; r < grid.length; r++) {
        for (var c = 0; c < cols; c++) if (grid[r][c]) filled++;
      }
      if (filled < 4) continue;

      out.push({
        caption: captionOf(t),
        rows: grid,
        headerRows: headerRowCount(t),
        rowsCount: grid.length,
        colsCount: cols,
        score: filled
      });
    }

    out.sort(function (a, b) { return b.score - a.score; });
    out.forEach(function (t, idx) { t.index = idx; });
    return out;
  }

  /* ---------------- 导出格式 ---------------- */

  function csvCell(value, delimiter) {
    var s = String(value == null ? '' : value);
    if (s.indexOf('"') !== -1 || s.indexOf(delimiter) !== -1 || /[\r\n]/.test(s)) {
      return '"' + s.replace(/"/g, '""') + '"';
    }
    return s;
  }

  function csv(rows, delimiter) {
    delimiter = delimiter || ',';
    return rows.map(function (row) {
      return row.map(function (c) { return csvCell(c, delimiter); }).join(delimiter);
    }).join('\r\n');
  }

  function tsv(rows) {
    return rows.map(function (row) {
      return row.map(function (c) { return String(c == null ? '' : c).replace(/[\t\r\n]+/g, ' '); }).join('\t');
    }).join('\n');
  }

  function markdown(rows) {
    if (!rows.length) return '';
    var esc = function (c) { return String(c == null ? '' : c).replace(/\|/g, '\\|').replace(/\r?\n/g, '<br>'); };
    var head = '| ' + rows[0].map(esc).join(' | ') + ' |';
    var sep = '| ' + rows[0].map(function () { return '---'; }).join(' | ') + ' |';
    var body = rows.slice(1).map(function (row) {
      return '| ' + row.map(esc).join(' | ') + ' |';
    });
    return [head, sep].concat(body).join('\n');
  }

  function uniqueKeys(row) {
    var seen = {};
    return row.map(function (h, i) {
      var key = clean(h) || ('列' + (i + 1));
      if (seen[key]) {
        seen[key]++;
        key = key + '_' + seen[key];
      } else {
        seen[key] = 1;
      }
      return key;
    });
  }

  function json(rows) {
    if (rows.length < 2) return JSON.stringify(rows, null, 2);
    var keys = uniqueKeys(rows[0]);
    var list = rows.slice(1).map(function (row) {
      var obj = {};
      for (var i = 0; i < keys.length; i++) obj[keys[i]] = row[i] == null ? '' : row[i];
      return obj;
    });
    return JSON.stringify(list, null, 2);
  }

  function exportAs(rows, format) {
    switch (format) {
      case 'csv': return csv(rows, ',');
      case 'tsv': return tsv(rows);
      case 'markdown': return markdown(rows);
      case 'json': return json(rows);
      default: return csv(rows, ',');
    }
  }

  return {
    collectTables: collectTables,
    buildGrid: buildGrid,
    headerRowCount: headerRowCount,
    captionOf: captionOf,
    cellText: cellText,
    csv: csv,
    tsv: tsv,
    markdown: markdown,
    json: json,
    exportAs: exportAs
  };
});
