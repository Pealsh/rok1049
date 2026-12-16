// 1049王国 データ — data/ の CSV を読んで描く。計算の部分は node のテストからも使う。
(function (root) {
  'use strict';

  // ---------- 計算（テストあり） ----------
  const N = (v) => { const n = +v; return Number.isFinite(n) ? n : 0; };

  function parseCSV(text) {
    text = String(text).replace(/^﻿/, '');
    const out = []; let row = []; let cell = ''; let q = false;
    for (let i = 0; i < text.length; i++) {
      const c = text[i];
      if (q) {
        if (c === '"') { if (text[i + 1] === '"') { cell += '"'; i++; } else q = false; }
        else cell += c;
      } else if (c === '"') q = true;
      else if (c === ',') { row.push(cell); cell = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(cell); out.push(row); row = []; cell = '';
      } else cell += c;
    }
    if (cell !== '' || row.length) { row.push(cell); out.push(row); }
    const lines = out.filter((r) => !(r.length === 1 && r[0].trim() === '') && !String(r[0]).startsWith('#'));
    if (!lines.length) return [];
    const head = lines[0].map((h) => h.trim());
    return lines.slice(1).map((r) => Object.fromEntries(head.map((h, i) => [h, r[i] === undefined ? '' : r[i]])));
  }

  const members = (rows) => rows.filter((r) => /^\d+$/.test(String(r.id || '').trim()));

  function jp(n) {
    n = N(n);
    const a = Math.abs(n);
    const t = (x, d) => (+x.toFixed(d)).toLocaleString('ja-JP');
    if (a >= 1e12) return t(n / 1e12, 2) + '兆';
    if (a >= 1e8) return t(n / 1e8, a >= 1e10 ? 0 : 2) + '億';
    if (a >= 1e4) return t(n / 1e4, a >= 1e6 ? 0 : 1) + '万';
    return n.toLocaleString('ja-JP');
  }

  function md(s) { const m = String(s || '').match(/^(\d{4})[-/](\d{1,2})[-/](\d{1,2})/); return m ? `${+m[2]}/${+m[3]}` : '—'; }

  function sum(rows) {
    const s = { kill: 0, collect: 0, help: 0, dead: 0, active: 0 };
    rows.forEach((r) => {
      s.kill += N(r.kill); s.collect += N(r.collect); s.help += N(r.help); s.dead += N(r.dead);
      if (N(r.kill) > 0 || N(r.collect) > 0 || N(r.help) > 0) s.active += 1;
    });
    return s;
  }

  const top = (rows, f, n) => rows.slice().sort((a, b) => N(b[f]) - N(a[f])).filter((r) => N(r[f]) > 0)
    .slice(0, n).map((r) => ({ label: r.name, value: N(r[f]) }));

  function filterSort(rows, st) {
    const q = String(st.q || '').trim().toLowerCase();
    const list = q ? rows.filter((r) => String(r.name).toLowerCase().includes(q) || String(r.id).includes(q)) : rows.slice();
    list.sort((a, b) => st.key === 'name'
      ? st.dir * String(a.name).localeCompare(String(b.name), 'ja', { sensitivity: 'base' })
      : st.dir * (N(a[st.key]) - N(b[st.key])));
    return list;
  }

  function rally(rows, want) {
    const weeks = [...new Set(rows.map((r) => r.week).filter(Boolean))].sort().reverse();
    const week = weeks.includes(want) ? want : (weeks[0] || null);
    const list = rows.filter((r) => r.week === week).sort((a, b) => N(a.rank) - N(b.rank));
    return { weeks, week, list };
  }

  const killOk = (r) => Math.abs(N(r.t1) * 0.2 + N(r.t2) * 2 + N(r.t3) * 4 + N(r.t4) * 10 + N(r.t5) * 20 - N(r.kill)) < 1;

  const api = { N, parseCSV, members, jp, md, sum, top, filterSort, rally, killOk };
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (typeof document === 'undefined') return;

  // ---------- 画面 ----------
  const $ = (s, el = document) => el.querySelector(s);
  const h = (tag, attrs = {}, ...kids) => {
    const e = document.createElement(tag);
    Object.entries(attrs).forEach(([k, v]) => { if (k === 'class') e.className = v; else if (v !== null && v !== undefined) e.setAttribute(k, v); });
    kids.flat().forEach((k) => e.append(k instanceof Node ? k : String(k)));
    return e;
  };
  const LABEL = { kill: '撃破ポイント', collect: '資源採集量', help: '同盟支援（援助回数）', dead: '戦死', power: '戦力' };

  async function load(name) {
    try {
      const r = await fetch(`data/${name}?v=${Date.now()}`, { cache: 'no-store' });
      if (!r.ok) return { ok: false, rows: [] };
      return { ok: true, rows: parseCSV(await r.text()) };
    } catch (e) { return { ok: false, rows: [] }; }
  }

  // 横棒グラフ（棒の横に数字を書く）
  function bars(el, list, opt = {}) {
    el.replaceChildren();
    if (!list.length) { el.append(h('p', { class: 'muted' }, opt.empty || 'データがありません')); return; }
    const max = Math.max(...list.map((d) => d.value)) || 1;
    const fmt = opt.fmt || jp;
    el.append(h('ol', { class: 'bars' + (opt.tone ? ' ' + opt.tone : '') + (opt.noRank ? ' nork' : ''), 'aria-label': opt.aria || '' },
      list.map((d, i) => h('li', { title: `${d.label}：${N(d.value).toLocaleString('ja-JP')}` },
        opt.noRank ? '' : h('span', { class: 'rk' }, i + 1),
        h('span', { class: 'nm' }, d.label),
        h('span', { class: 'track' }, h('span', { class: 'bar', style: `width:${Math.max(1, (d.value / max) * 100).toFixed(1)}%` })),
        h('span', { class: 'v' }, fmt(d.value))))));
  }

  function card(label, value, sub) {
    return h('div', { class: 'card' }, h('div', { class: 'lbl' }, label), h('div', { class: 'big' }, value), sub ? h('div', { class: 'chg' }, sub) : '');
  }

  function table(wrap, rows, cols, st, onChange) {
    const tbl = h('table');
    const tr = h('tr', {}, h('th', {}, '順位'));
    cols.forEach(([k, label, left]) => {
      const th = h('th', { class: left ? 'l' : '', 'data-k': k }, label);
      if (k === st.key) th.setAttribute('aria-sort', st.dir < 0 ? 'descending' : 'ascending');
      if (k !== 'id') {
        th.tabIndex = 0; th.classList.add('sort');
        const go = () => { st.dir = st.key === k ? -st.dir : (k === 'name' ? 1 : -1); st.key = k; onChange(); };
        th.addEventListener('click', go);
        th.addEventListener('keydown', (e) => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); go(); } });
      }
      tr.append(th);
    });
    const body = h('tbody');
    filterSort(rows, st).forEach((r, i) => {
      body.append(h('tr', {}, h('td', {}, i + 1), cols.map(([k, , left]) => {
        if (left) return h('td', { class: 'l' }, r[k]);
        const n = N(r[k]);
        return h('td', { class: n ? '' : 'zero', title: n.toLocaleString('ja-JP') }, jp(n));
      })));
    });
    tbl.append(h('thead', {}, tr), body);
    wrap.replaceChildren(tbl);
  }

  function memberTable(sec, rows, cols, st) {
    const input = h('input', { type: 'search', class: 'search', placeholder: '名前かIDでさがす', 'aria-label': '名前かIDでさがす' });
    const count = h('span', { class: 'muted' });
    const wrap = h('div', { class: 'twrap' });
    const draw = () => {
      st.q = input.value;
      table(wrap, rows, cols, st, draw);
      count.textContent = `${rows.length}人中 ${filterSort(rows, st).length}人を表示`;
    };
    input.addEventListener('input', draw);
    sec.append(h('div', { class: 'bar' }, input, count), wrap);
    draw();
  }

  const ACT_COLS = [['name', '名前', true], ['kill', '撃破pt'], ['t5', 'T5撃破'], ['t4', 'T4撃破'], ['dead', '戦死'], ['collect', '資源採集'], ['help', '同盟支援'], ['power', '戦力'], ['id', 'ID', true]];

  function activity(sec, res) {
    sec.replaceChildren();
    if (!res.ok) { sec.append(h('p', { class: 'muted' }, 'データを読み込めませんでした')); return; }
    const rows = members(res.rows);
    const r0 = rows[0] || {};
    sec.append(h('p', { class: 'muted' }, `${md(r0.from)}〜${md(r0.to)} に増えた分です。期間の初日の前日と最終日の両方で、王国の戦力上位1200人に入っていた人だけが載ります（公式ツールの仕様）。`));
    const s = sum(rows);
    sec.append(h('div', { class: 'cards sm' },
      card('撃破ポイント 合計', jp(s.kill)), card('資源採集量 合計', jp(s.collect)), card('同盟支援 合計', jp(s.help) + '回'),
      card('戦死 合計', jp(s.dead)), card('動いた人数', `${s.active}人`)));
    const grid = h('div', { class: 'two' });
    ['kill', 'collect', 'help', 'dead'].forEach((f) => {
      const c = h('div', { class: 'card' }, h('h3', {}, `${LABEL[f]} 上位10人`));
      const g = h('div'); c.append(g); grid.append(c);
      bars(g, top(rows, f, 10), { aria: `${LABEL[f]}の上位10人`, empty: 'この期間は該当者なし', tone: f === 'dead' ? 'red' : '', fmt: f === 'help' ? (v) => jp(v) + '回' : jp });
    });
    sec.append(grid);
    memberTable(sec, rows, ACT_COLS, { q: '', key: 'kill', dir: -1 });
  }

  function leaderLine(week, snap) {
    const p = $('#lead'); p.replaceChildren();
    if (!week.length) { p.textContent = ''; return; }
    const best = (rows, f) => { const t = top(rows, f, 1)[0]; return t ? [h('b', {}, t.label), `（${jp(t.value)}${f === 'help' ? '回' : ''}）`] : ['なし']; };
    const r0 = week[0];
    p.append(`直近1週間（${md(r0.from)}〜${md(r0.to)}）で撃破ポイントを一番稼いだのは `, ...best(week, 'kill'),
      '、資源採集の1位は ', ...best(week, 'collect'), '、同盟支援の1位は ', ...best(week, 'help'), '。');
    if (snap.length) p.append('いま戦力1位は ', ...best(snap, 'power'), ' です。');
  }

  function kingdom(res, grades) {
    const el = $('#kingdom-cards'); el.replaceChildren();
    const rows = res.rows; const get = (k) => rows.find((r) => r.key === k);
    if (!res.ok || !rows.length) { el.append(h('p', { class: 'muted' }, 'データを読み込めませんでした')); return; }
    [['power', '総戦力'], ['kill', '撃破ポイント'], ['dead', '戦死'], ['collect', '資源採集量'], ['latest_kvk_kill', '直近KvKの撃破ポイント']].forEach(([k, label]) => {
      const r = get(k); if (!r) return;
      el.append(card(label, jp(r.value), k === 'latest_kvk_kill' ? 'KvKごとに更新' : (r.change !== '' ? `前回から +${jp(r.change)}` : '')));
    });
    bars($('#tiers'), ['t5', 't4', 't3', 't2', 't1'].map((k) => get(k)).filter(Boolean).map((r) => ({ label: r.key.toUpperCase(), value: N(r.value) })), { aria: '兵士の段階別の撃破数', noRank: true });
    const g = $('#grades'); g.replaceChildren();
    grades.rows.forEach((r) => g.append(h('div', { class: 'grade' }, h('span', {}, r.label), h('b', {}, r.grade))));
  }

  function rallyTab(sec, res) {
    let want = null;
    const draw = () => {
      sec.replaceChildren(h('p', { class: 'muted' }, '毎週の集結ランキングの画像から書き写しています（公式ツールには集結の数字がないため）。'));
      const r = rally(res.rows, want);
      if (!r.weeks.length) { sec.append(h('div', { class: 'empty' }, 'まだ載っていません。週ごとにここに載ります。')); return; }
      const sel = h('select', { 'aria-label': '週をえらぶ' }, r.weeks.map((w) => { const o = h('option', { value: w }, `${md(w)} までの1週間`); if (w === r.week) o.selected = true; return o; }));
      sel.addEventListener('change', () => { want = sel.value; draw(); });
      const c = h('div', { class: 'card' }, h('h3', {}, '集結回数 上位'));
      const g = h('div'); c.append(g);
      sec.append(h('div', { class: 'bar' }, sel), c);
      bars(g, r.list.slice(0, 15).map((x) => ({ label: x.name, value: N(x.count) })), { aria: '集結回数の上位', fmt: (v) => `${N(v).toLocaleString('ja-JP')}回` });
      const body = h('tbody', {}, r.list.map((x) => h('tr', {}, h('td', {}, x.rank), h('td', { class: 'l' }, x.name), h('td', {}, N(x.count).toLocaleString('ja-JP') + '回'))));
      sec.append(h('div', { class: 'twrap' }, h('table', {}, h('thead', {}, h('tr', {}, h('th', {}, '順位'), h('th', { class: 'l' }, '名前'), h('th', {}, '集結回数'))), body)));
    };
    draw();
  }

  function tabs() {
    const btns = [...document.querySelectorAll('[data-tab]')];
    const open = (id) => btns.forEach((b) => { const on = b.dataset.tab === id; b.setAttribute('aria-selected', on); $('#' + b.dataset.tab).hidden = !on; });
    btns.forEach((b) => b.addEventListener('click', () => { open(b.dataset.tab); history.replaceState(null, '', '#' + b.dataset.tab); }));
    const hash = location.hash.slice(1);
    open(btns.some((b) => b.dataset.tab === hash) ? hash : 'tab-week');
  }

  async function main() {
    tabs();
    const [week, period, snap, king, grades, ral] = await Promise.all(
      ['members_week.csv', 'members_period.csv', 'members_snapshot.csv', 'kingdom_1049.csv', 'kingdom_grades_1049.csv', 'rally.csv'].map(load));
    const snapRows = members(snap.rows);
    $('#asof').textContent = `王国の数字は ${md((king.rows[0] || {}).as_of)} 時点、メンバーの戦力は ${md((snapRows[0] || {}).as_of)} 時点。`;
    leaderLine(members(week.rows), snapRows);
    kingdom(king, grades);
    activity($('#tab-week'), week);
    activity($('#tab-period'), period);
    const pw = $('#tab-power'); pw.replaceChildren();
    const c = h('div', { class: 'card' }, h('h3', {}, '戦力 上位20人')); const g = h('div'); c.append(g); pw.append(c);
    bars(g, top(snapRows, 'power', 20), { aria: '戦力の上位20人' });
    memberTable(pw, snapRows, [['name', '名前', true], ['power', '戦力'], ['max_power', '最高戦力'], ['id', 'ID', true]], { q: '', key: 'power', dir: -1 });
    rallyTab($('#tab-rally'), ral);
  }
  document.addEventListener('DOMContentLoaded', main);
})(typeof window !== 'undefined' ? window : globalThis);
