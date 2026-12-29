/*
  Excel에서 복사한 표를 장부의 행으로 바꾸는 순수 함수들. 서버와 화면을 모릅니다.
  규칙의 원본은 docs/architecture/02-data-pipeline.md 2절입니다. 확인: node paste.test.js
*/
const FOUP_CODE = /^(ENG|COM)[A-Z0-9]{3,}$/;                       // 엔지니어 FOUP. 늘 이 모양입니다
const LINE_FOUP = /^(?=.*\d)[A-Z][A-Z0-9_-]{3,19}$/;                 // 공정 FOUP. 이 앱의 대상이 아니지만, 알아보아야 그 아래 줄을 윗쪽 엔지니어 FOUP에 넣지 않습니다
const isFoup = v => FOUP_CODE.test(v) || LINE_FOUP.test(v);
/** "COM12345 (홍길동)", " com12345 " → COM12345. 코드가 아니면 적힌 그대로 돌려주어 판정에서 걸리게 합니다 */
const readFoup = v => { const t = String(v).trim().toUpperCase(), code = t.replace(/\s*\([^()]*\)$/, ''); return isFoup(code) ? code : t; };
const norm = s => String(s).toLowerCase().replace(/[\s_\-./()#:]/g, '');

// 열 이름의 다른 이름들. 장부마다 한 번 맞춘 짝은 여기에 앞섭니다(saved)
const ALIASES = {
  foup: ['foup', 'foupid', 'foupno', '풉', '풉id', 'carrier', 'carrierid'],
  slot: ['slot', 'slotno', 'slotid', '슬롯', '슬롯번호'],
  lot: ['lot', 'lotid', 'lotno', '랏', '로트'],
  owner: ['담당', '담당자', 'owner', '엔지니어', '이름', '사용자'],
  step: ['step', '공정', '공정step', '공정스텝', '현재step', '현재스텝', '현재공정'],
  purpose: ['목적', '용도', 'purpose'],
  recipe: ['recipe', '레시피', 'rcp', 'recipeid'],
  note: ['특징', '특이사항', '비고', 'remark'],
  eval: ['평가', '평가내용', '평가결과', '결과'],
};

/** 탭으로 나뉜 글. 줄바꿈이 든 칸은 Excel이 큰따옴표로 감쌉니다. 닫는 따옴표가 없으면 그냥 글자로 봅니다(예: 12" ) */
function parseTSV(text) {
  const src = text.replace(/\r\n?/g, '\n').replace(/\n$/, ''), rows = [[]];
  let i = 0;
  while (i <= src.length) {
    const quoted = src[i] === '"' && /^"((?:[^"]|"")*)"(?=\t|\n|$)/.exec(src.slice(i));
    let v;
    if (quoted) { v = quoted[1].replace(/""/g, '"'); i += quoted[0].length; }
    else { let j = i; while (j < src.length && src[j] !== '\t' && src[j] !== '\n') j++; v = src.slice(i, j); i = j; }
    rows.at(-1).push(v.trim());
    if (i >= src.length) break;
    if (src[i] === '\n') rows.push([]);
    i++;
  }
  return square(rows);
}
const square = rows => { const w = Math.max(...rows.map(r => r.length)); return rows.map(r => Array.from({ length: w }, (_, i) => r[i] ?? '')); };

/** 병합을 풉니다. 세로 병합은 아래로 채우고, 가로 병합은 첫 칸에만 둡니다(제목 줄이 온 열에 번지지 않게) */
function expand(cells) {
  const out = [];
  let filled = 0;
  cells.forEach((row, r) => {
    out[r] ??= [];
    let c = 0;
    for (const { text, rs = 1, cs = 1 } of row) {
      while (out[r][c] !== undefined) c++;
      for (let y = 0; y < rs && r + y < cells.length; y++) for (let x = 0; x < cs; x++) {
        (out[r + y] ??= [])[c + x] = x ? '' : text;
        if (y && !x && text) filled++;
      }
      c += cs;
    }
  });
  return { rows: square(out.map(r => Array.from(r, v => v ?? ''))), filled };
}

/** Excel이 클립보드에 함께 넣는 HTML 표. DOMParser는 스크립트를 실행하지 않고, 글자만 꺼냅니다 */
function fromHTML(html) {
  const table = new DOMParser().parseFromString(html, 'text/html').querySelector('table');
  if (!table) return null;
  return expand([...table.rows].map(tr => [...tr.cells].map(td => {
    td.querySelectorAll('br').forEach(b => b.replaceWith('\u0001'));
    return { text: td.textContent.replace(/\s+/g, ' ').replace(/ ?\u0001 ?/g, '\n').trim(), rs: td.rowSpan, cs: td.colSpan };
  })));
}

/** 앞의 10줄에서 아는 이름이 둘 이상인 첫 줄. 없으면 제목 줄이 없는 표입니다(-1).
    가장 많은 줄이 아니라 첫 줄입니다. 표를 둘 복사했을 때 뒤의 제목을 고르면 앞의 표가 사라집니다 */
const known = (r, saved) => new Set(r.map(h => guess(h, saved)).filter(Boolean)).size;
const findHeader = (rows, saved = {}) => rows.slice(0, 10).findIndex(r => known(r, saved) >= 2);
function guess(header, saved = {}) {
  const h = norm(header);
  if (!h) return null;
  return saved[h] ?? Object.keys(ALIASES).find(k => ALIASES[k].includes(h)) ?? null;
}

/** FOUP이 가로로 늘어선 표(왼쪽에 SLOT, 위에 FOUP)를 "FOUP, SLOT, 값"의 세로 표로 폅니다. 그런 표가 아니면 null.
    SLOT 열은 하나를 함께 쓰거나 FOUP마다 있습니다. 어느 FOUP의 것인지 모르는 열은 옆 FOUP에 붙이지 않고 따로 두어 "고칠 것"이 되게 합니다 */
const CELL = '칸에 적힌 값';                                       // 제목이 없는 값. Lot인지 앱은 모르므로 사람이 고르고 장부가 기억합니다
function ungrid(rows, saved = {}) {
  const codes = r => r.filter(v => isFoup(readFoup(v))), eng = r => r.some(v => FOUP_CODE.test(readFoup(v))), isSlot = v => guess(v, saved) === 'slot';
  const top = rows.slice(0, 10).findIndex(r => eng(r) && (codes(r).length > 1 || r.some(isSlot))), h = findHeader(rows, saved);
  if (top < 0 || h >= 0 && h < top) return null;                               // 제목 줄이 먼저 나오면 세로 표
  const names = [], out = [], foups = new Set(), slots = [];
  const col = n => { if (!names.includes(n)) names.push(n); return names.indexOf(n); };
  /** FOUP이 적힌 줄 하나로 열마다의 뜻을 정합니다 */
  const plan = at => {
    const head = rows[at], next = rows[at + 1] ?? [], sub = next.some(v => guess(v, saved)) && !codes(next).length ? next : null;
    const first = head.findIndex(v => isFoup(readFoup(v))), groups = [], left = [];
    let slot = -1, g = null;
    for (let c = first - 1; c >= 0 && slot < 0; c--) if (!readSlot(head[c]) && rows.slice(at + 1).filter(r => readSlot(r[c])).length > 1) slot = c;
    const shared = slot;
    head.forEach((v, c) => {
      if (isSlot(v) || sub && isSlot(sub[c])) { slot = c; g = v && !isSlot(v) || g ? { foup: isSlot(v) ? '' : v, slot, cols: [] } : null; if (g) groups.push(g); return; }
      if (v && c > shared && (g || c >= first)) groups.push(g = { foup: v, slot, cols: [] });
      if (c !== shared) (g ? g.cols : left).push([c, sub?.[c] || (g ? '' : v)]);
    });
    return { groups: groups.filter(x => x.cols.length), left, from: at + (sub ? 2 : 1) };
  };
  const seen = (p, a, b) => new Set(rows.slice(a, b).flatMap(r => p.groups.map(x => readSlot(r[x.slot] ?? '')).filter(Boolean)));
  for (let p = plan(top), end; p; p = end < rows.length ? plan(end) : null) {
    // 다음 단: SLOT 번호가 없는 줄에 FOUP이 있고, 그 아래에서 SLOT이 되풀이될 때. 아니면 값으로 적힌 코드입니다
    for (end = p.from; end < rows.length; end++) {
      if (!eng(rows[end]) || p.groups.some(x => readSlot(rows[end][x.slot] ?? ''))) continue;
      const q = plan(end), below = [...seen(q, q.from, q.from + 1)], before = seen(p, p.from, end);
      if (below.some(n => before.has(n))) break;
    }
    for (const x of p.groups) {
      foups.add(x.foup);
      const used = new Map(), put = x.cols.map(([c, n]) => { const base = n || CELL, k = (used.get(base) ?? 0) + 1; used.set(base, k); return [c, k > 1 ? `${base} (${k})` : base]; });
      for (const r of rows.slice(p.from, end)) {
        const text = r[x.slot] ?? '', full = put.some(([c]) => r[c]);
        if (!full && !readSlot(text)) continue;
        if (readSlot(text)) slots.push(text);
        const o = [];
        if (full) [...p.left, ...put].forEach(([c, n]) => { if (r[c]) o[col(n || `${c + 1}번째 열`)] = r[c]; });
        out.push([x.foup || 'FOUP 없음', text, ...o]);
      }
    }
  }
  if (new Set(slots).size < 2) return null;
  return { rows: square([['FOUP', 'SLOT', ...names], ...out].map(r => Array.from(r, v => v ?? ''))), foups: foups.size, above: rows.slice(0, top).filter(r => r.some(Boolean)).length };
}

/** 표에 SLOT이 적힌 순서. 같은 FOUP에서 이어진 두 줄을 견주어 많은 쪽. 알 수 없으면 null */
function slotOrder(rows) {
  let n = 0;
  rows.forEach((r, i) => { const b = rows[i - 1]; if (b && b.foup === r.foup && b.slot && r.slot) n += Math.sign(r.slot - b.slot); });
  return n > 0 ? 'asc' : n < 0 ? 'desc' : null;
}

/** 열마다 넣을 곳. 모르는 이름은 새 열, 같은 곳을 둘이 가리키면 뒤엣것도 새 열, 다 빈 열은 넣지 않음.
    값이 있는 열은 버리지 않습니다. 이름이 비었으면 "5번째 열", 새 열끼리 이름이 같으면 "CD (2)" */
function mapColumns(rows, header, saved = {}) {
  const used = new Set(), names = new Set();
  return rows[0].map((_, c) => {
    let name = header < 0 ? '' : rows[header][c]; const to = guess(name, saved);
    const body = rows.slice(header + 1).map(r => r[c]).filter(Boolean);
    if (!body.length) return { name, to: 'skip', sample: [] };
    const free = to && !used.has(to);
    if (free) used.add(to);
    if (!free) { const base = name || `${c + 1}번째 열`; name = base; for (let n = 2; names.has(norm(name)); n++) name = `${base} (${n})`; names.add(norm(name)); }
    return { name, to: free ? to : 'new', sample: [...new Set(body)].slice(0, 3) };
  });
}

/** "3", "03", "#3", "3번", "S03" → 3. 정해 둔 표기만 읽습니다. "-3", "1~5", "3층"은 짐작하지 않고 null */
function readSlot(v) { const n = /^(?:#|S|SLOT)?\s*0*(\d{1,2})번?$/i.exec(String(v).trim())?.[1]; return n >= 1 && n <= 25 ? +n : null; }

/** 표의 줄 → 행. FOUP이 빈 줄은 바로 위의 것을 잇고, FOUP 이름만 있는 줄은 그 아래 줄들의 제목으로 봅니다.
    제목으로 보는 것은 그 값이 FOUP 열에 있거나, FOUP 열이 없는 표의 첫 칸에 있을 때뿐입니다.
    글자만 들어온 표에서는 병합된 칸과 정말 빈 칸이 똑같이 비어 있습니다. 사람이 켠 때만 채웁니다.
      m.fill  그 열의 빈 칸을 같은 FOUP 안에서 윗줄 값으로    bare  SLOT 번호만 있는 줄을 윗줄과 같은 WAFER로 */
function readRows(rows, header, map, bare = false) {
  const at = k => map.findIndex(m => m.to === k), F = at('foup'), S = at('slot'), out = [];
  let foup = '', empty = 0, carried = 0, above = 0, other = false, poured = 0, last = {};
  rows.forEach((r, i) => {
    if (i === header || !r.some(Boolean)) return;
    if (header >= 0 && r.every((v, c) => v === rows[header][c])) return;         // 쪽마다 되풀이된 제목 줄
    if (header >= 0 && i > header && known(r) >= 3) { other = true; foup = ''; }     // 열이 다른 둘째 표
    const code = readFoup(r[Math.max(F, 0)]);
    if (r.filter(Boolean).length === 1 && (FOUP_CODE.test(code) || isFoup(code) && (F >= 0 || i > header && !readSlot(code)))) { foup = code; last = {}; return; }   // "COM10234 (홍길동)" 같은 블록 제목
    if (i < header) { above++; return; }
    const own = F >= 0 && r[F] ? readFoup(r[F]) : '';
    const row = { line: i + 1, foup: own || foup, slotText: S >= 0 ? r[S] : '', slot: S >= 0 ? readSlot(r[S]) : null, lot: '', owner: '', f: {}, extra: {}, carried: !own && !!foup, other, pour: [] };
    if (own && own !== foup) last = {};                                              // 다른 FOUP의 값을 끌어오지 않음
    const body = map.map((m, c) => ({ m, c })).filter(({ m }) => !['skip', 'foup', 'slot'].includes(m.to)), full = body.some(({ c }) => r[c]);
    const any = full || bare && row.slot && Object.keys(last).length > 0;
    if (any) body.forEach(({ m, c }) => {
      const v = r[c] || ((m.fill || !full) && last[c]) || '';
      if (!v) return;
      if (!r[c]) { row.pour.push(m.to === 'new' ? m.name : m.to); poured++; }
      if (m.to === 'lot' || m.to === 'owner') row[m.to] = v; else if (m.to === 'new') row.extra[m.name] = v; else row.f[m.to] = v;
      last[c] = v;
    });
    if (own && (any || isFoup(own))) foup = own;                             // "* 폐기 예정" 같은 메모 줄은 아래로 잇지 않음
    if (!any) { empty++; return; }                                                 // SLOT 번호만 있는 빈 자리
    if (row.carried) carried++;
    out.push(row);
  });
  return { rows: out, empty, carried, above, poured };
}

/** 행마다 판정. now(foup, slot)는 지금 그 자리에 있는 WAFER(없으면 undefined) */
function judge(rows, now) {
  const key = r => r.foup + '/' + r.slot, twice = new Map();
  rows.forEach(r => r.slot && twice.set(key(r), [...(twice.get(key(r)) ?? []), r.line]));
  for (const r of rows) {
    if (!r.other && isFoup(r.foup) && !FOUP_CODE.test(r.foup)) { r.state = 'skip'; r.why = '엔지니어 FOUP이 아닙니다'; continue; }
    r.why = r.other ? '열이 다른 둘째 표입니다. 따로 붙여 넣어 주십시오' : !r.foup ? 'FOUP이 없습니다' : !FOUP_CODE.test(r.foup) ? 'FOUP ID가 아닙니다' : !r.slot ? (r.slotText ? 'SLOT은 1~25 가운데 하나입니다' : 'SLOT이 없습니다') : '';
    const same = twice.get(key(r))?.filter(l => l !== r.line);                       // 어느 쪽이 맞는지 모르므로 둘 다 고칠 것
    if (!r.why && same.length) r.why = `${same.join(', ')}번째 줄과 자리가 같습니다`;
    if (r.why) { r.state = 'bad'; continue; }
    const w = now(r.foup, r.slot);
    if (!w) { r.state = 'new'; continue; }
    if (r.lot && w.lot && r.lot !== w.lot) { r.state = 'clash'; r.was = w.lot; continue; }
    // 빈 칸은 지금 값을 지우지 않습니다
    const diff = [['lot', w.lot, r.lot], ['owner', w.owner, r.owner], ...Object.entries(r.f).map(([k, v]) => [k, w.f[k] ?? '', v])].filter(([, a, b]) => b && a !== b);
    r.diff = diff.map(d => d[0]);
    r.state = diff.length || Object.keys(r.extra).length ? 'diff' : 'same';
  }
  return rows;
}

/** 글자만 들어온 표에서, 윗줄에 값이 있는데 비어 있는 칸의 수. 병합이었을 수 있는 열을 사람에게 알려 줍니다 */
const gaps = (rows, header, c) => { let seen = false, n = 0; rows.slice(header + 1).forEach(r => { if (!r.some(Boolean)) return; if (r[c]) seen = true; else if (seen) n++; }); return n; };

if (typeof module !== 'undefined') module.exports = { parseTSV, expand, findHeader, mapColumns, readSlot, readRows, judge, guess, gaps, ungrid, slotOrder, CELL };
