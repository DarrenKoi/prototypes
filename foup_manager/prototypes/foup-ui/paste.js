/*
  Excel에서 복사한 표를 장부의 행으로 바꾸는 순수 함수들. 서버와 화면을 모릅니다.
  규칙의 원본은 docs/architecture/02-data-pipeline.md 2절입니다. 확인: node paste.test.js
*/
const FOUP_CODE = /^(ENG|COM)[A-Z0-9]{3,}$/;
/** "COM12345 (홍길동)", " com12345 " → COM12345. 코드가 아니면 적힌 그대로 돌려주어 판정에서 걸리게 합니다 */
const readFoup = v => { const t = String(v).trim().toUpperCase(), code = t.replace(/\s*\([^()]*\)$/, ''); return FOUP_CODE.test(code) ? code : t; };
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
    제목으로 보는 것은 그 값이 FOUP 열에 있거나, FOUP 열이 없는 표의 첫 칸에 있을 때뿐입니다 */
function readRows(rows, header, map) {
  const at = k => map.findIndex(m => m.to === k), F = at('foup'), S = at('slot'), out = [];
  let foup = '', empty = 0, carried = 0, above = 0, other = false;
  rows.forEach((r, i) => {
    if (i === header || !r.some(Boolean)) return;
    if (header >= 0 && r.every((v, c) => v === rows[header][c])) return;         // 쪽마다 되풀이된 제목 줄
    if (header >= 0 && i > header && known(r) >= 3) { other = true; foup = ''; }     // 열이 다른 둘째 표
    const code = readFoup(r[Math.max(F, 0)]);
    if (r.filter(Boolean).length === 1 && FOUP_CODE.test(code)) { foup = code; return; }   // "COM10234 (홍길동)" 같은 블록 제목
    if (i < header) { above++; return; }
    const own = F >= 0 && r[F] ? readFoup(r[F]) : '';
    const row = { line: i + 1, foup: own || foup, slotText: S >= 0 ? r[S] : '', slot: S >= 0 ? readSlot(r[S]) : null, lot: '', owner: '', f: {}, extra: {}, carried: !own && !!foup, other };
    let any = false;
    map.forEach((m, c) => {
      if (!r[c] || m.to === 'skip' || m.to === 'foup' || m.to === 'slot') return;
      any = true;
      if (m.to === 'lot' || m.to === 'owner') row[m.to] = r[c]; else if (m.to === 'new') row.extra[m.name] = r[c]; else row.f[m.to] = r[c];
    });
    if (own && (any || FOUP_CODE.test(own))) foup = own;                             // "* 폐기 예정" 같은 메모 줄은 아래로 잇지 않음
    if (!any) { empty++; return; }                                                 // SLOT 번호만 있는 빈 자리
    if (row.carried) carried++;
    out.push(row);
  });
  return { rows: out, empty, carried, above };
}

/** 행마다 판정. now(foup, slot)는 지금 그 자리에 있는 WAFER(없으면 undefined) */
function judge(rows, now) {
  const key = r => r.foup + '/' + r.slot, twice = new Map();
  rows.forEach(r => r.slot && twice.set(key(r), [...(twice.get(key(r)) ?? []), r.line]));
  for (const r of rows) {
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

if (typeof module !== 'undefined') module.exports = { parseTSV, expand, findHeader, mapColumns, readSlot, readRows, judge, guess };
