import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import path from 'node:path';
import { createRequire } from 'node:module';
import { JSDOM } from 'jsdom';

const require = createRequire(import.meta.url);
const here = path.dirname(fileURLToPath(import.meta.url));
const T = require('../src/core/tables.js');

function page() {
  const html = readFileSync(path.join(here, 'fixtures', 'page-tables.html'), 'utf8');
  return new JSDOM(html, { url: 'https://report.example.com/sales' }).window.document;
}

test('收集表格：跳过排版用的单行表格，按内容量排序', () => {
  const tables = T.collectTables(page());
  assert.equal(tables.length, 2);
  assert.equal(tables[0].rowsCount, 5);
  assert.equal(tables[0].colsCount, 4);
  assert.equal(tables[1].colsCount, 2);
  assert.equal(tables[0].index, 0);
});

test('caption 和表头行数能被识别', () => {
  const [sales] = T.collectTables(page());
  assert.equal(sales.caption, '2026 年季度销售（万元）');
  assert.equal(sales.headerRows, 1);
});

test('rowspan / colspan 会被展开成矩形网格', () => {
  const [sales] = T.collectTables(page());
  assert.deepEqual(sales.rows[0], ['区域', 'Q1', 'Q2', '合计']);
  assert.deepEqual(sales.rows[2], ['华南', '80', '90', '170']);
  assert.deepEqual(sales.rows[3], ['', '70', '85', '155']);
  assert.deepEqual(sales.rows[4], ['备注：含税', '', '', '—']);
});

test('CSV：逗号、引号、换行都会被正确转义', () => {
  const rows = [['名称', '备注'], ['A, B', '他说"你好"'], ['换行\n内容', '普通']];
  const out = T.csv(rows, ',');
  assert.equal(out, '名称,备注\r\n"A, B","他说""你好"""\r\n"换行\n内容",普通');
});

test('TSV：单元格里的制表符和换行被压成空格', () => {
  const out = T.tsv([['a\tb', 'c\nd'], ['1', '2']]);
  assert.equal(out, 'a b\tc d\n1\t2');
});

test('Markdown：竖线转义 + 分隔行', () => {
  const out = T.markdown([['名称', '价格'], ['A|B', '12']]);
  assert.equal(out, '| 名称 | 价格 |\n| --- | --- |\n| A\\|B | 12 |');
});

test('JSON：第一行做键，重名列自动加后缀', () => {
  const out = JSON.parse(T.json([['名称', '数量', '数量'], ['苹果', '3', '4']]));
  assert.deepEqual(out, [{ '名称': '苹果', '数量': '3', '数量_2': '4' }]);
});

test('exportAs 分发到对应格式', () => {
  const rows = [['a', 'b'], ['1', '2']];
  assert.equal(T.exportAs(rows, 'csv'), T.csv(rows, ','));
  assert.equal(T.exportAs(rows, 'tsv'), T.tsv(rows));
  assert.equal(T.exportAs(rows, 'markdown'), T.markdown(rows));
  assert.equal(T.exportAs(rows, 'json'), T.json(rows));
  assert.equal(T.exportAs(rows, 'unknown'), T.csv(rows, ','));
});

test('空单元格和 <br> 的文本处理', () => {
  const doc = new JSDOM('<table><tr><td>第一行<br>第二行</td><td>  a   b  </td></tr></table>').window.document;
  const grid = T.buildGrid(doc.querySelector('table'));
  assert.deepEqual(grid[0], ['第一行 第二行', 'a b']);
});

test('整页没有表格时返回空数组，不会抛错', () => {
  const doc = new JSDOM('<p>没有表格</p>').window.document;
  assert.deepEqual(T.collectTables(doc), []);
});
