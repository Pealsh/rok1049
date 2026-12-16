// node --test site/test_app.js
const test = require('node:test');
const assert = require('node:assert');
const A = require('./app.js');

test('CSV を読める（BOM・改行・引用符・空行）', () => {
  const rows = A.parseCSV('﻿id,name,kill\r\n1,"a,b",10\r\n2,"say ""hi""",0\r\n\r\n');
  assert.deepStrictEqual(rows, [{ id: '1', name: 'a,b', kill: '10' }, { id: '2', name: 'say "hi"', kill: '0' }]);
});

test('先頭の # 行は読み飛ばす', () => {
  const rows = A.parseCSV('# 2026/12/09 2026/12/15\nid,name\n5,x\n');
  assert.deepStrictEqual(rows, [{ id: '5', name: 'x' }]);
});

test('ID のない行（公式の表の下の印など）は落とす', () => {
  const rows = A.members(A.parseCSV('id,name,kill\n1,a,5\n__enhanced_table_bottom_tip__,,\n,b,3\n'));
  assert.strictEqual(rows.length, 1);
});

test('日本語の単位', () => {
  assert.strictEqual(A.jp(5.8e9), '58億');
  assert.strictEqual(A.jp(110539007), '1.11億');
  assert.strictEqual(A.jp(95640282), '9,564万');
  assert.strictEqual(A.jp(12345), '1.2万');
  assert.strictEqual(A.jp(734), '734');
  assert.strictEqual(A.jp(1.3519e12), '1.35兆');
  assert.strictEqual(A.jp('x'), '0');
});

test('日付は月/日', () => {
  assert.strictEqual(A.md('2026-12-09'), '12/9');
  assert.strictEqual(A.md(''), '—');
});

test('期間の合計と動いた人数', () => {
  const s = A.sum([
    { id: '1', kill: '10', collect: '0', help: '0', dead: '2' },
    { id: '2', kill: '0', collect: '5', help: '1', dead: '0' },
    { id: '3', kill: '0', collect: '0', help: '0', dead: '0' },
  ]);
  assert.deepStrictEqual(s, { kill: 10, collect: 5, help: 1, dead: 2, active: 2 });
});

test('上位N人（0の人は出さない）', () => {
  const t = A.top([{ name: 'a', kill: '1' }, { name: 'b', kill: '9' }, { name: 'c', kill: '0' }], 'kill', 10);
  assert.deepStrictEqual(t.map((x) => x.label), ['b', 'a']);
});

test('検索と並べ替え', () => {
  const rows = [{ id: '11', name: 'Bob', kill: '5' }, { id: '22', name: 'alice', kill: '9' }, { id: '33', name: 'Carl', kill: '1' }];
  assert.deepStrictEqual(A.filterSort(rows, { q: '', key: 'kill', dir: -1 }).map((r) => r.id), ['22', '11', '33']);
  assert.deepStrictEqual(A.filterSort(rows, { q: 'AL', key: 'kill', dir: -1 }).map((r) => r.id), ['22']);
  assert.deepStrictEqual(A.filterSort(rows, { q: '33', key: 'kill', dir: -1 }).map((r) => r.id), ['33']);
  assert.deepStrictEqual(A.filterSort(rows, { q: '', key: 'name', dir: 1 }).map((r) => r.name), ['alice', 'Bob', 'Carl']);
});

test('集結ランキングは新しい週が先、週の中は順位順', () => {
  const r = A.rally([
    { week: '2026-12-08', rank: '1', name: 'x', count: '3' },
    { week: '2026-12-15', rank: '2', name: 'y', count: '5' },
    { week: '2026-12-15', rank: '1', name: 'z', count: '9' },
  ], null);
  assert.deepStrictEqual(r.weeks, ['2026-12-15', '2026-12-08']);
  assert.strictEqual(r.week, '2026-12-15');
  assert.deepStrictEqual(r.list.map((x) => x.name), ['z', 'y']);
  assert.strictEqual(A.rally([], null).list.length, 0);
});

test('撃破ポイントの式チェック', () => {
  assert.strictEqual(A.killOk({ kill: '80', t1: '0', t2: '0', t3: '0', t4: '8', t5: '0' }), true);
  assert.strictEqual(A.killOk({ kill: '81', t1: '0', t2: '0', t3: '0', t4: '8', t5: '0' }), false);
});
