/*
  PROTOTYPE (버릴 코드). 보관한 시안 2, 3이 함께 쓰는(2026-12-22에 멈춘 사본) 지어낸 장비, 흉내 낸 전송 엔진, 공용 조각입니다.
  서버와 장비를 부르지 않습니다. 장비·class·레시피 이름은 모두 지어낸 것입니다.
  화면에 그대로 옮길 규칙은 docs/modern-ui/07-file-manager-ui.md에 있습니다.
*/

// ---------- 아이콘 (Lucide, ISC License) ----------
const ICONS = {
  "folder": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M20 20a2 2 0 0 0 2-2V8a2 2 0 0 0-2-2h-7.9a2 2 0 0 1-1.69-.9L9.6 3.9A2 2 0 0 0 7.93 3H4a2 2 0 0 0-2 2v13a2 2 0 0 0 2 2Z'/>",
  "file": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='M6 22a2 2 0 0 1-2-2V4a2 2 0 0 1 2-2h8a2.4 2.4 0 0 1 1.704.706l3.588 3.588A2.4 2.4 0 0 1 20 8v12a2 2 0 0 1-2 2z'/><path d='M14 2v5a1 1 0 0 0 1 1h5'/></g>",
  "layers": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='M12.83 2.18a2 2 0 0 0-1.66 0L2.6 6.08a1 1 0 0 0 0 1.83l8.58 3.91a2 2 0 0 0 1.66 0l8.58-3.9a1 1 0 0 0 0-1.83z'/><path d='M2 12a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 12'/><path d='M2 17a1 1 0 0 0 .58.91l8.6 3.91a2 2 0 0 0 1.65 0l8.58-3.9A1 1 0 0 0 22 17'/></g>",
  "search": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='m21 21l-4.34-4.34'/><circle cx='11' cy='11' r='8'/></g>",
  "chevron-right": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m9 18l6-6l-6-6'/>",
  "chevron-down": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m6 9l6 6l6-6'/>",
  "arrow-right": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M5 12h14m-7-7l7 7l-7 7'/>",
  "arrow-up": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m5 12l7-7l7 7m-7 7V5'/>",
  "x": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M18 6L6 18M6 6l12 12'/>",
  "check": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M20 6L9 17l-5-5'/>",
  "triangle-alert": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m21.73 18l-8-14a2 2 0 0 0-3.48 0l-8 14A2 2 0 0 0 4 21h16a2 2 0 0 0 1.73-3M12 9v4m0 4h.01'/>",
  "circle-check": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='10'/><path d='m9 12l2 2l4-4'/></g>",
  "circle-x": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='10'/><path d='m15 9l-6 6m0-6l6 6'/></g>",
  "loader-circle": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M21 12a9 9 0 1 1-6.219-8.56'/>",
  "moon": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M20.985 12.486a9 9 0 1 1-9.473-9.472c.405-.022.617.46.402.803a6 6 0 0 0 8.268 8.268c.344-.215.825-.004.803.401'/>",
  "sun": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='4'/><path d='M12 2v2m0 16v2M4.93 4.93l1.41 1.41m11.32 11.32l1.41 1.41M2 12h2m16 0h2M6.34 17.66l-1.41 1.41M19.07 4.93l-1.41 1.41'/></g>",
  "rotate-ccw": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='M3 12a9 9 0 1 0 9-9a9.75 9.75 0 0 0-6.74 2.74L3 8'/><path d='M3 3v5h5'/></g>",
  "clipboard-paste": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='M11 14h10M16 4h2a2 2 0 0 1 2 2v1.344M17 18l4-4l-4-4'/><path d='M8 4H6a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h12a2 2 0 0 0 1.793-1.113'/><rect width='8' height='4' x='8' y='2' rx='1'/></g>",
  "archive": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><rect width='20' height='5' x='2' y='3' rx='1'/><path d='M4 8v11a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2V8m-10 4h4'/></g>",
  "info": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='10'/><path d='M12 16v-4m0-4h.01'/></g>",
  "monitor": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><rect width='20' height='14' x='2' y='3' rx='2'/><path d='M8 21h8m-4-4v4'/></g>",
  "clock": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='10'/><path d='M12 6v6l4 2'/></g>",
  "circle-help": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><circle cx='12' cy='12' r='10'/><path d='M9.09 9a3 3 0 0 1 5.83 1c0 2-3 3-3 3m.08 4h.01'/></g>",
  "bookmark": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M17 3a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z'/>",
  "bookmark-plus": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M12 7v6m3-3H9m8-7a2 2 0 0 1 2 2v15a1 1 0 0 1-1.496.868l-4.512-2.578a2 2 0 0 0-1.984 0l-4.512 2.578A1 1 0 0 1 5 20V5a2 2 0 0 1 2-2z'/>",
  "trash-2": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M10 11v6m4-6v6m5-11v14a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2V6M3 6h18M8 6V4a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2'/>",
  "unplug": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m19 5l3-3M2 22l3-3m1.3 1.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6l-2.3 2.3a2.4 2.4 0 0 0 0 3.4Zm1.2-6.8L10 11m.5 5.5L13 14m-1-8l6 6l2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z'/>"
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// ---------- 지어낸 데이터 ----------
const YMD = '261222', TODAY = '12-22';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const TOOLS = [['FAB-A', 'ACD', 12], ['FAB-B', 'BCD', 8], ['FAB-C', 'CCD', 6]].flatMap(([fab, pre, n]) =>
  Array.from({ length: n }, (_, i) => ({ id: pre + String(i + 1).padStart(2, '0'), fab, model: (i + 1) % 4 ? 'CG6300' : 'CG7300' })));
const FABS = [...new Set(TOOLS.map(t => t.fab))];
const tool = id => TOOLS.find(t => t.id === id);
const DOWN = new Set(['BCD07']);                                   // 닿지 않는 장비. 명부로는 알 수 없고 읽어 봐야 드러난다
const NO_CLASS = { ACD11: ['DRAM_1A', 'NAND_V8'], BCD05: ['DRAM_1A', 'DRAM_1B'] };
const NO_IDW = new Set(['ACD05|DRAM_1A/M1_SET', 'BCD06|DRAM_1A/GATE_SET', 'BCD06|DRAM_1A/M1_SET', 'CCD02|DRAM_1A/GATE_SET']);   // 대상에 .idw가 없는 경우
const CLASSES = ['DRAM_1A', 'DRAM_1B', 'NAND_V8', 'DRAM_1C', 'NAND_V9', 'LOGIC_A', 'MONITOR'];
const LAYERS = { DRAM_1A: ['GATE', 'ACT', 'BLC', 'M1'], DRAM_1B: ['GATE', 'SNC', 'M1'], NAND_V8: ['CHN', 'SLT', 'M1'], DRAM_1C: ['GATE', 'ACT', 'SNC', 'M1', 'M2'], NAND_V9: ['CHN', 'SLT', 'STC'], LOGIC_A: ['FIN', 'GATE', 'M0', 'M1'], MONITOR: ['REF', 'PITCH'] };
const WHEN = ['12-22 07:52', '12-22 07:31', '12-22 07:05', '12-22 06:48', '12-22 06:20', '12-21 17:40', '12-21 15:12', '12-21 13:55', '12-21 10:08',
  '12-20 16:30', '12-19 14:21', '12-18 11:02', '12-17 09:45', '12-15 15:33', '12-12 10:10', '12-09 13:27', '12-04 16:48', '11-28 09:12'];
const RECIPES = CLASSES.flatMap(cls => {
  const list = WHEN.map((mtime, i) => {
    const layer = LAYERS[cls][i % LAYERS[cls].length], idw = `${layer}_SET`, idp = `${layer}_CD_${['ENG', 'STD', 'MON'][hash(cls + i) % 3]}_${100 + (hash(cls + 'n' + i) % 90) * 10 + i % 10}`;
    return { cls, idw, idp, mtime };
  });
  list.push({ cls, idw: `${LAYERS[cls].at(-1)}_SET`, idp: list[0].idp, mtime: '12-11 09:20' });   // 같은 idp가 다른 idw에도 있는 경우
  return list.map(r => { const files = 44 + hash(r.cls + r.idw + r.idp) % 96; return { ...r, p: `${r.cls}/${r.idw}/${r.idp}`, files, bytes: files * (21000 + hash(r.idp) % 24000) }; });
});
const recipe = p => RECIPES.find(r => r.p === p);
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const fmtN = n => n.toLocaleString('ko-KR');
const fmtB = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);

// 레시피 하나의 파일. .idp와 raw 폴더를 묶어 "레시피"라고 부른다
function filesOf(r) {
  const each = Math.round(r.bytes / r.files), ext = ['.img3', '.jpeg', '.txt', '.vp0'];
  const out = [{ p: `${r.p}/${r.idp}.idp`, name: `${r.idp}.idp`, note: 'data/' + r.idw + '/' }];
  for (let i = 1; i < r.files; i++) out.push({ p: `${r.p}/f${String(i).padStart(3, '0')}`, name: i % 17 === 0 ? `cond${i}` : `f${String(i).padStart(3, '0')}${ext[i % 4]}`, note: r.idp + '/' });
  return out.map(f => ({ ...f, kind: 'file', files: 1, bytes: each - 6000 + hash(f.p) % 12000, mtime: r.mtime, r }));
}
// 경로 하나의 목록. '' → class, 'cls' → idw, 'cls/idw' → 레시피, 'cls/idw/idp' → 파일
function listing(p) {
  const seg = p ? p.split('/') : [], group = (key, kind) => [...Map.groupBy(RECIPES.filter(r => !p || r.p.startsWith(p + '/')), key)].map(([path, rs]) =>
    ({ p: path, name: path.split('/').pop(), kind, files: sum(rs, r => r.files), bytes: sum(rs, r => r.bytes), mtime: rs.map(r => r.mtime).sort().pop(), rs }));
  if (!seg.length) return group(r => r.cls, 'class');
  if (seg.length === 1) return group(r => `${r.cls}/${r.idw}`, 'idw');
  if (seg.length === 2) return RECIPES.filter(r => r.p.startsWith(p + '/')).map(r => ({ ...r, name: r.idp, kind: 'recipe', r })).sort((a, b) => b.mtime.localeCompare(a.mtime));
  return filesOf(recipe(p));
}
const hasFolder = u => u.kind === 'recipe' || u.kind === 'idp';          // .idp와 raw 폴더를 함께 가진 항목
const unitName = u => u.kind === 'file' ? `${u.r.idp}/${u.name}` : u.name;

// ---------- 대상의 상태 (장비에서 읽었다고 치는 값) ----------
const LIVE = new Map();                                            // 이 앱이 보낸 결과. '장비|경로' → ok | diff | unc
const noClass = (t, cls) => (NO_CLASS[t] || []).includes(cls) && !LIVE.has(`${t}|${cls}`);
const noIdw = (t, k) => NO_IDW.has(`${t}|${k}`);
function stateOf(t, row) {                                         // none 없음, diff 크기 다름, same 크기 같음, ok 이 앱이 검증함
  const r = row.r || row, own = LIVE.get(`${t}|${row.p}`) || (row.kind === 'file' && LIVE.get(`${t}|${r.p}`));
  if (own) return own;
  if ((NO_CLASS[t] || []).includes(r.cls) || noIdw(t, `${r.cls}/${r.idw}`)) return 'none';
  const h = hash(t + r.p) % 10, base = r.mtime.startsWith(TODAY) ? (h < 8 ? 'none' : 'diff') : h < 3 ? 'none' : h < 7 ? 'diff' : 'same';
  return row.kind === 'file' && base === 'diff' ? (hash(t + row.p) % 3 ? 'same' : 'diff') : base;
}
const STATE = { none: '없음', diff: '크기 다름', same: '크기 같음', ok: '검증됨', unc: '불명확', down: '연결 안 됨' };
function cellOf(t, row) {
  if (DOWN.has(t)) return ['down', STATE.down];
  if (row.kind === 'class') return noClass(t, row.p) ? ['none', '폴더 없음'] : ['same', '폴더 있음'];
  if (row.kind === 'idw') { const n = row.rs.filter(r => stateOf(t, r) !== 'none').length; return [n === 0 ? 'none' : n < row.rs.length ? 'diff' : 'same', `${n}/${row.rs.length}`]; }
  const s = stateOf(t, row); return [s, STATE[s]];
}

// ---------- 화면 상태 ----------
const S = { src: 'ACD03', cls: 'DRAM_1A', path: 'DRAM_1A/GATE_SET', sel: new Map(), targets: new Set(), mk: {}, skip: new Set(), idw: false, reading: false, retry: null, view: 'files', openJobs: new Map() };
const jobs = [];
const srcTool = () => tool(S.src);
const covered = p => { const s = p.split('/'); for (let i = 1; i < s.length; i++) if (S.sel.has(s.slice(0, i).join('/'))) return true; return false; };
function toggle(row, on = !S.sel.has(row.p)) {                     // 폴더를 고르면 그 안에서 고른 것은 폴더 하나로 합친다(D5)
  if (covered(row.p)) return;
  if (!on) return void S.sel.delete(row.p);
  [...S.sel.keys()].forEach(k => k.startsWith(row.p + '/') && S.sel.delete(k));
  S.sel.set(row.p, row);
}
let readTimer; const read = (ms = 650) => { S.reading = true; clearTimeout(readTimer); readTimer = setTimeout(() => { S.reading = false; render(); }, ms); };

// 고른 것을 "선택 항목"으로 편다. class·idw를 통째로 고르면 그 안의 레시피마다 확인하고 백업한다(D6)
const units = () => [...S.sel.values()].flatMap(row => row.rs ? row.rs.map(r => ({ ...r, name: r.idp, kind: 'recipe', r })) : [row]);
function plan() {
  const us = units(), P = { units: us, pairs: [], over: [], missing: [], otherFab: [], model: [], down: [], ask: 0 }, src = srcTool();
  for (const id of S.targets) {
    const t = tool(id); if (DOWN.has(id)) { P.down.push(id); continue; }
    const cls = [...new Set(us.map(u => u.r.cls))], miss = cls.filter(c => noClass(id, c));
    if (miss.length) { P.missing.push(id); if (S.mk[id] === undefined) P.ask++; if (!S.mk[id]) continue; }
    else if (t.fab !== src.fab && us.length) P.otherFab.push(id);
    if (t.model !== src.model && us.length) P.model.push(id);
    for (const u of us) {
      const over = stateOf(id, u) !== 'none', key = `${id}|${u.p}`;
      if (over) P.over.push({ t: id, u, on: !S.skip.has(key), key });
      if (!over || !S.skip.has(key)) P.pairs.push({ t: id, u, over });
    }
  }
  P.tools = new Set(P.pairs.map(x => x.t)).size; P.files = sum(P.pairs, x => x.u.files); P.bytes = sum(P.pairs, x => x.u.bytes); P.backups = P.pairs.filter(x => x.over).length;
  P.ready = P.pairs.length > 0 && !P.ask && !S.reading;
  return P;
}

// ---------- 흉내 낸 전송 엔진: 수집 → 대상 4대씩(백업 → 전송과 대조) → 결과 ----------
let seq = 11, minute = 12;
const clock = () => `08:${String(minute++).padStart(2, '0')}`;
const PARALLEL = 4;                                                // D7
function addJob(src, cls, pairs, o = {}) {
  const j = { id: seq++, by: '나', at: clock(), src, cls, phase: 'queued', got: 0, cancel: false, ...o };
  j.units = [...new Map(pairs.map(x => [x.u.p, x.u])).values()]; j.unique = sum(j.units, u => u.files);
  j.targets = [...Map.groupBy(pairs, x => x.t)].map(([id, xs]) => ({ id, xs, total: sum(xs, x => x.u.files), ok: 0, failed: 0, unc: 0, st: 'wait', tick: 0, bad: [] }));
  jobs.unshift(j); return j;
}
function start() {                                                 // job 하나 = 원본 장비 하나 + class 하나
  const P = plan(); if (!P.ready) return;
  const demo = !jobs.some(j => j.demo) && !S.retry;
  const made = [...Map.groupBy(P.pairs, x => x.u.r.cls)].map(([cls, xs]) => addJob(S.src, cls, xs, { demo, retry: S.retry }));
  S.sel.clear(); S.targets.clear(); S.mk = {}; S.skip.clear(); S.retry = null; S.idw = false;
  tick(false); return made;
}
const unfinished = j => j.phase !== 'done';
const toolsIn = j => [j.src, ...j.targets.map(t => t.id)];
const blockers = j => jobs.filter(k => k.id < j.id && unfinished(k) && toolsIn(k).some(t => toolsIn(j).includes(t)));
const waitNo = j => jobs.filter(k => k.id < j.id && k.phase === 'queued').length + 1;
function finish(j, t) {
  t.st = 'done';
  t.xs.forEach(x => { const b = t.bad.find(b => b.u.p === x.u.p); LIVE.set(`${t.id}|${x.u.p}`, b ? (b.k === 'unc' ? 'unc' : 'diff') : t.why ? 'diff' : 'ok'); });
  LIVE.set(`${t.id}|${j.cls}`, 'ok');
}
function tick(draw = true) {
  let moved = false;
  for (const j of [...jobs].sort((a, b) => a.id - b.id)) {
    if (!unfinished(j)) continue; moved = true;
    if (j.cancel && j.phase !== 'send') { j.phase = 'done'; j.targets.forEach(t => { t.st = 'done'; t.failed = t.total; t.why = '취소'; }); continue; }
    if (j.phase === 'queued') { if (!blockers(j).length) j.phase = 'collect'; continue; }
    if (j.phase === 'collect') { j.got = Math.min(j.unique, j.got + Math.ceil(j.unique / 5)); if (j.got === j.unique) j.phase = 'send'; continue; }
    j.targets.filter(t => t.st === 'wait').slice(0, Math.max(0, PARALLEL - j.targets.filter(t => ['backup', 'send'].includes(t.st)).length))
      .forEach(t => { if (j.cancel) { t.failed = t.total; t.why = '취소'; t.st = 'done'; } else t.st = t.xs.some(x => x.over) ? 'backup' : 'send'; });
    j.targets.forEach((t, i) => {
      if (t.st === 'backup') { if (++t.tick >= 3) t.st = 'send'; return; }
      if (t.st !== 'send') return;
      if (j.cancel) { t.failed += t.total - t.ok - t.failed - t.unc; t.why = '취소'; return finish(j, t); }
      t.ok = Math.min(t.total - t.failed - t.unc, t.ok + Math.ceil(t.total / (j.slow || 11 + hash(t.id) % 5)));
      if (j.demo && t.ok > t.total / 2 && !t.bad.length) {         // 시안에서 늘 보이도록 둘째 대상은 실패, 넷째 대상은 불명확
        const u = t.xs[0].u, f = hasFolder(u) ? filesOf(u.r) : [u];
        if (i === 1) { t.failed = Math.min(2, f.length); t.bad = f.slice(-t.failed).map(x => ({ u, name: x.name, why: '해시 불일치', k: 'bad' })); }
        if (i === 3) { t.unc = 1; t.bad = [{ u, name: f[0].name, why: '이름을 바꾼 뒤 응답이 오지 않음', k: 'unc' }]; }
        t.ok = Math.min(t.ok, t.total - t.failed - t.unc);
      }
      if (t.ok + t.failed + t.unc >= t.total) finish(j, t);
    });
    if (j.targets.every(t => t.st === 'done')) j.phase = 'done';
  }
  if (moved && draw) render();
}
function outcome(j) {
  if (j.phase === 'queued') return ['idle', `대기 ${waitNo(j)}번째`];
  if (j.phase === 'collect') return ['run', '원본 수집 중'];
  if (j.phase === 'send') return ['run', j.cancel ? '멈추는 중' : '전송 중'];
  if (j.targets.some(t => t.unc)) return ['warn', '불명확'];
  if (j.targets.some(t => t.why === '취소')) return ['idle', '취소됨'];
  return j.targets.some(t => t.failed) ? ['bad', '일부 실패'] : ['ok', '전부 검증됨'];
}
const needsMe = j => j.by === '나' && !j.closed && j.phase === 'done' && j.targets.some(t => t.failed || t.unc);
{ // 처음 화면에 있는 작업들
  const pairs = (rs, ts) => ts.flatMap(t => rs.map(r => ({ t, u: { ...r, name: r.idp, kind: 'recipe', r }, over: stateOf(t, r) !== 'none' })));
  const of = c => RECIPES.filter(r => r.cls === c);
  const done = (j, badAt) => { j.phase = 'done'; j.got = j.unique; j.targets.forEach((t, i) => { if (i === badAt) { t.failed = 1; t.bad = [{ u: t.xs[0].u, name: 'f031.txt', why: '연결 실패', k: 'bad' }]; } t.ok = t.total - t.failed; finish(j, t); }); };
  minute = 1;
  done(addJob('ACD03', 'NAND_V8', pairs(of('NAND_V8').slice(5, 8), ['ACD01', 'ACD02', 'ACD04', 'ACD05', 'ACD07', 'ACD08']), { at: '07:12' }));
  done(addJob('ACD03', 'DRAM_1B', pairs(of('DRAM_1B').slice(0, 2), ['ACD01', 'ACD02', 'ACD04', 'ACD10']), { at: '07:35' }), 3);
  addJob('BCD01', 'DRAM_1B', pairs(of('DRAM_1B').slice(4, 9), ['BCD02', 'BCD03', 'BCD04']), { by: '동료', slow: 90 });
  minute = 12;
}

// ---------- 동작 ----------
const ACT = {
  theme() { document.documentElement.classList.toggle('dark'); },
  src(v) { S.src = v; S.targets.delete(v); S.sel.clear(); S.retry = null; read(); },
  target(id) { S.targets.has(id) ? S.targets.delete(id) : S.targets.add(id); read(450); },
  targets(ids) { const l = ids.split(',').filter(t => t !== S.src), all = l.every(t => S.targets.has(t)); l.forEach(t => all ? S.targets.delete(t) : S.targets.add(t)); read(450); },
  setTargets(ids) { S.targets = new Set(ids.split(',').filter(t => t && t !== S.src)); read(450); },
  mk(id, v) { S.mk[id] = v === '1'; },
  mkAll(ids) { ids.split(',').forEach(t => S.mk[t] = true); },
  over(t, p) { const k = `${t}|${p}`; S.skip.has(k) ? S.skip.delete(k) : S.skip.add(k); },
  overAll(p) { const l = plan().over.filter(o => o.u.p === p), on = l.some(o => !o.on); l.forEach(o => on ? S.skip.delete(o.key) : S.skip.add(o.key)); },
  idw() { S.idw = !S.idw; },
  unpick(p) { S.sel.delete(p); },
  start() { start(); },
  cancel(id) { jobs.find(j => j.id == id).cancel = true; },
  close(id) { jobs.find(j => j.id == id).closed = true; },
  openJob(id) { S.openJobs.set(+id, !isOpen(jobs.find(j => j.id == id))); },
  retry(id) {                                                      // 실패·불명확 대상만. 사전 점검부터 다시 거친다
    const j = jobs.find(x => x.id == id), bad = j.targets.filter(t => t.failed || t.unc);
    S.src = j.src; S.cls = j.cls; S.targets = new Set(bad.map(t => t.id)); S.sel.clear(); S.skip.clear(); S.mk = {}; S.retry = j.id;
    bad.flatMap(t => t.bad.length ? t.bad.map(b => b.u) : t.xs.map(x => x.u)).forEach(u => S.sel.set(u.p, u)); read(); afterRetry();
  }
};
let afterRetry = () => {};                                         // 시안마다 다시 보내기가 열리는 자리가 다르다

// ---------- 공용 조각 ----------
const btn = (label, act, { cls = '', ic = '', dis = false, title = '' } = {}) => `<button type="button" class="sk-btn ${cls}" data-do="${act}" ${dis ? 'disabled' : ''} ${title ? `title="${title}"` : ''}>${ic ? icon(ic) : ''}${label}</button>`;
const tag = (k, text) => `<span class="sk-status st-${k}">${text}</span>`;
const spin = text => `<span class="busy">${icon('loader-circle', 'spin')}${text}</span>`;
const empty = (title, text = '') => `<div class="empty"><p class="sk-body">${title}</p>${text ? `<p class="sk-meta">${text}</p>` : ''}</div>`;
const cell = (t, row) => { const [s, l] = cellOf(t, row); return `<span class="cell c-${s}">${l}</span>`; };
const srcSelect = () => `<select class="sk-input mono" data-in="src" aria-label="원본 장비">${FABS.map(f => `<optgroup label="${f}">${TOOLS.filter(t => t.fab === f).map(t => `<option value="${t.id}" ${t.id === S.src ? 'selected' : ''}>${t.id} · ${t.model}</option>`).join('')}</optgroup>`).join('')}</select>`;
function toolPicker() {                                            // fab → 모델 묶음 → 장비. 원본은 고를 수 없다
  return `<div class="picker">${FABS.map(fab => { const inFab = TOOLS.filter(t => t.fab === fab && t.id !== S.src);
    return `<div class="pick-fab"><span class="sk-label">${fab}</span>${['CG6300', 'CG7300'].map(m => { const l = inFab.filter(t => t.model === m), n = l.filter(t => S.targets.has(t.id)).length;
      return `<div class="pick-row"><button type="button" class="link mono" data-do="targets|${l.map(t => t.id).join(',')}">${m} <span class="sk-meta">${n}/${l.length} ${n === l.length ? '해제' : '전부'}</span></button>
        <div class="chips">${l.map(t => `<button type="button" class="sk-chip mono" aria-pressed="${S.targets.has(t.id)}" data-do="target|${t.id}">${t.id}</button>`).join('')}</div></div>`; }).join('')}</div>`; }).join('')}</div>`;
}
// 덮어쓰기 상자: 켜진 채로 시작하고, 덮지 않을 장비만 끈다
function overBox(l, title, why) {
  if (!l.length) return '';
  const by = [...Map.groupBy(l, o => o.u.p)], on = l.filter(o => o.on).length, fold = by.length > 4;
  return `<section class="q warn"><header>${icon('triangle-alert')}<h3 class="sk-title">${title} ${on}건${l.length > on ? ` <span class="sk-meta">(뺀 것 ${l.length - on}건)</span>` : ''}</h3></header>
    <p class="sk-meta">${why}쓰기 전에 대상 장비에 <span class="mono">이름_${YMD}</span>로 백업하고, 백업이 확인된 뒤에만 덮어씁니다. 덮지 않을 장비는 체크를 끕니다.</p>
    ${fold ? `<details class="q-over"><summary>${icon('chevron-right')}<span class="sk-value">${by.length}개를 하나씩 보기</span></summary><div class="q-in">` : ''}${by.map(([p, l]) => `<details class="q-over"><summary>${icon('chevron-right')}<span class="mono sk-value">${unitName(l[0].u)}</span><span class="sk-meta">이미 있는 ${l.length}대 중 ${l.filter(o => o.on).length}대에 덮어씀</span></summary>
      <div class="q-tools"><button type="button" class="link" data-do="overAll|${p}">${l.some(o => !o.on) ? '모두 켜기' : '모두 끄기'}</button>${l.map(o => `<label class="mono"><input type="checkbox" data-do="over|${o.t}|${p}" ${o.on ? 'checked' : ''}> ${o.t}</label>`).join('')}</div></details>`).join('')}${fold ? '</div></details>' : ''}</section>`;
}
// 사전 점검: 그대로 가도 되는 것은 한 줄로 줄이고, 정해야 할 것만 묻는다
function askPanel(P = plan()) {
  if (S.reading) return `<div class="empty">${spin('대상 장비에서 읽는 중입니다.')}</div>`;
  const fresh = P.pairs.filter(x => !x.over).length, partial = P.units.some(u => u.kind === 'file');
  const ids = l => l.map(t => `<span class="mono">${t}</span>`).join(', ');
  return `<div class="ask">
    <div class="tally"><div><b>${P.tools}</b><span>대상 장비</span></div><div><b>${P.units.length}</b><span>선택 항목</span></div><div><b>${fmtN(P.files)}</b><span>보낼 파일</span></div><div><b>${fmtB(P.bytes)}</b><span>총 크기</span></div></div>
    ${P.missing.length ? `<section class="q"><header>${icon('circle-help')}<h3 class="sk-title">class 폴더가 없는 장비 ${P.missing.length}대. 만들까요?</h3>${P.ask > 1 ? `<button type="button" class="link" data-do="mkAll|${P.missing.join(',')}">모두 만들기</button>` : ''}</header>
      ${P.missing.map(t => `<div class="q-row"><span class="mono sk-value">${t}</span><label><input type="radio" name="mk-${t}" data-do="mk|${t}|1" ${S.mk[t] === true ? 'checked' : ''}> 만들고 보내기</label><label><input type="radio" name="mk-${t}" data-do="mk|${t}|0" ${S.mk[t] === false ? 'checked' : ''}> 이번에는 빼기</label></div>`).join('')}</section>` : ''}
    ${overBox(P.over.filter(o => o.u.kind !== 'idw'), '덮어쓰기', '')}
    ${overBox(P.over.filter(o => o.u.kind === 'idw'), '공유 idw 덮어쓰기', '그 장비에서 같은 idw를 쓰는 다른 레시피에도 적용됩니다. ')}
    <ul class="notes">
      ${fresh ? `<li>${icon('check')}<span>새로 만드는 것 ${fresh}건은 물을 것이 없습니다.</span></li>` : ''}
      ${P.down.length ? `<li class="bad">${icon('circle-x')}<span>${ids(P.down)}에 연결하지 못해 이번 작업에서 뺐습니다.</span></li>` : ''}
      ${P.noCls?.length ? `<li class="bad">${icon('circle-x')}<span>${ids(P.noCls)}에는 class 폴더가 없어 idw만, idp만 보내는 것은 뺐습니다. recipe 묶음으로 고르면 폴더부터 만들 수 있습니다.</span></li>` : ''}
      ${P.noIdw?.length ? `<li class="bad">${icon('triangle-alert')}<span>짝이 되는 idw가 대상에 없습니다: ${[...Map.groupBy(P.noIdw, x => x.idw)].map(([w, l]) => `<span class="mono">${w}</span>(${ids([...new Set(l.map(x => x.t))])})`).join(', ')}. idp만 보내면 그 장비에서 쓰지 못할 수 있습니다.</span></li>` : ''}
      ${P.otherFab.length ? `<li>${icon('info')}<span>다른 팹에 같은 이름의 class가 있습니다: ${ids(P.otherFab)}. 같은 공정인지 확인하십시오.</span></li>` : ''}
      ${P.model.length ? `<li>${icon('info')}<span>원본(<span class="mono">${srcTool().model}</span>)과 모델이 다릅니다: ${ids(P.model)}</span></li>` : ''}
      ${partial ? `<li>${icon('info')}<span>레시피의 일부만 보냅니다. 결과에는 "선택한 파일"로 적습니다.</span></li>` : ''}
    </ul>
    ${P.byCol ? '' : `<label class="opt"><input type="checkbox" data-do="idw" ${S.idw ? 'checked' : ''}> <span><span class="mono">.idw</span>도 함께 보내기 <span class="sk-meta">같은 idw를 쓰는 다른 레시피도 영향을 받습니다.</span></span></label>`}
  </div>`;
}
const startLabel = P => S.reading ? '읽는 중' : P.ask ? `정할 것 ${P.ask}개가 남았습니다` : !P.pairs.length ? '보낼 것이 없습니다' : `${P.tools}대에 복사 시작`;
const startBtn = P => btn(startLabel(P), 'start', { cls: 'sk-btn--primary', dis: !P.ready });

const bar = (o, total) => `<div class="bar" role="img" aria-label="검증 ${o.ok}, 실패 ${o.failed}, 불명확 ${o.unc}, 전체 ${total}"><i class="b-ok" style="width:${o.ok / total * 100}%"></i><i class="b-bad" style="width:${o.failed / total * 100}%"></i><i class="b-unc" style="width:${o.unc / total * 100}%"></i></div>`;
const KIND = { recipe: '레시피', idw: 'idw', idp: 'idp', file: '선택한 파일' };
const unitText = l => Object.entries(KIND).map(([k, n]) => [n, l.filter(u => u.kind === k && !u.via).length]).filter(x => x[1]).map(([n, c]) => `${n} ${c}개`).join(', ');   // via: 묶음에 딸려 가는 .idw
const TS = { wait: '차례를 기다림', backup: '백업 중', send: '전송·대조 중' };
const isOpen = j => S.openJobs.get(j.id) ?? (needsMe(j) || (j.by === '나' && unfinished(j)));   // 내가 돌리는 것과 내가 볼 것만 펼쳐 둔다
function jobCard(j) {
  const open = isOpen(j), [k, label] = outcome(j), T = { ok: sum(j.targets, t => t.ok), failed: sum(j.targets, t => t.failed), unc: sum(j.targets, t => t.unc) }, total = sum(j.targets, t => t.total);
  const handled = T.ok + T.failed + T.unc, mine = j.by === '나', clean = j.targets.filter(t => t.st === 'done' && !t.failed && !t.unc), rest = j.targets.filter(t => !clean.includes(t)), bl = j.phase === 'queued' ? blockers(j) : [];
  const backups = sum(j.targets, t => ['send', 'done'].includes(t.st) && t.why !== '취소' ? t.xs.filter(x => x.over).length : 0);
  return `<article class="job" data-k="job${j.id}">
    <header><button type="button" class="link job-t" aria-expanded="${open}" data-do="openJob|${j.id}">${icon(open ? 'chevron-down' : 'chevron-right')}<span class="mono">#${j.id}</span></button>
      ${tag(k, label)}<span class="sk-value"><span class="mono">${j.src}</span> ${icon('arrow-right')} ${j.targets.length}대</span><span class="sk-value mono">${j.cls}</span><span class="sk-value">${unitText(j.units)}</span>
      <span class="sk-meta">${j.at} · ${j.by}${j.retry ? ` · #${j.retry}에서 다시 보냄` : ''}</span>
      <span class="job-a">${needsMe(j) ? btn('실패한 대상만 다시', `retry|${j.id}`, { ic: 'rotate-ccw' }) : ''}${mine && unfinished(j) ? btn('취소', `cancel|${j.id}`, { dis: j.cancel, title: '지금 올리는 파일까지만 끝내고 멈춥니다' }) : ''}${mine && !unfinished(j) ? btn('닫기', `close|${j.id}`) : ''}</span></header>
    ${j.phase === 'collect' ? `<p class="sk-meta">원본에서 ${fmtN(j.got)}/${fmtN(j.unique)}개를 받았습니다. 다 받은 뒤 대상에 쓰기 시작합니다.</p>` : j.phase === 'queued' ? `<p class="sk-meta">${bl.length ? `앞선 작업(${bl.map(b => `#${b.id}`).join(', ')})이 같은 장비를 쓰고 있어 기다립니다.` : '곧 시작합니다.'}</p>`
      : `${bar(T, total)}<p class="job-n"><span>처리 <b class="mono">${Math.floor(handled / total * 100)}%</b></span><span>검증 <b class="mono">${fmtN(T.ok)}</b></span>${T.failed ? `<span>실패 <b class="mono">${fmtN(T.failed)}</b></span>` : ''}${T.unc ? `<span>불명확 <b class="mono">${T.unc}</b></span>` : ''}<span class="sk-meta">전체 <span class="mono">${fmtN(total)}</span>개${backups ? ` · 백업 ${backups}건` : ''}</span></p>`}
    ${open && ['send', 'done'].includes(j.phase) ? `<div class="job-b">
      ${rest.map(t => t.st === 'done' ? `<div class="t-bad"><div class="t-row"><span class="mono sk-value">${t.id}</span>${t.unc ? tag('warn', '불명확') : t.why ? tag('idle', t.why) : tag('bad', '일부 실패')}<span class="sk-meta">검증 ${fmtN(t.ok)}/${fmtN(t.total)}${t.unc ? ' · 앱이 결과를 모릅니다. 장비에서 직접 확인하십시오.' : ''}</span></div>
          ${t.bad.map(b => `<div class="t-file"><span class="mono">${unitName(b.u)}${hasFolder(b.u) ? '/' + b.name : ''}</span><span>${b.why}</span></div>`).join('')}</div>`
        : `<div class="t-row"><span class="mono sk-value">${t.id}</span><span class="t-st ${t.st}">${TS[t.st]}</span>${bar(t, t.total)}<span class="mono sk-value">${fmtN(t.ok + t.failed + t.unc)}/${fmtN(t.total)}</span></div>`).join('')}
      ${clean.length ? `<div class="t-clean">${icon('circle-check')}<span>전부 검증됨 ${clean.length}대</span><span class="mono">${clean.map(t => t.id).join(' ')}</span></div>` : ''}</div>` : ''}
  </article>`;
}
const jobList = l => l.length ? l.map(j => jobCard(j)).join('') : empty('작업이 없습니다.');
const visibleJobs = () => jobs.filter(j => !j.closed);
const PAGES = [['../../file-manager-ui/1-two-pane.html', '두 창(정한 화면)'], ['2-workbench.html', '작업대'], ['3-job-cards.html', '작업 카드']];
const shell = (n, body) => `<div class="proto">시안 <nav>${PAGES.map(([h, t], i) => `<a href="${h}" ${i + 1 === n ? 'aria-current="page"' : ''}>${i + 1} ${t}</a>`).join('')}</nav><span>고르지 않아 보관한 시안입니다. 지어낸 데이터이며 장비에 닿지 않습니다</span></div>
  <header class="top"><a class="brand" href="#" title="SKEWNONO로 돌아가기"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x=".8" y=".8" width="30.4" height="30.4" rx="4.5" class="l0"/><line x1="9" y1="24" x2="18" y2="8" class="l1"/><line x1="16" y1="24" x2="25" y2="8" class="l2"/></svg>SKEWNONO</a>
    <span class="top-r"><button type="button" class="sk-btn ghost" data-do="theme" aria-label="밝은 화면과 어두운 화면 바꾸기">${icon('moon', 'only-light')}${icon('sun', 'only-dark')}</button><span class="sk-btn ghost"><span class="avatar">MI</span>계정</span></span></header>
  <main class="sk-page ${n < 3 ? 'wide' : ''}">${body}</main>`;
const metaBar = (pills, right) => `<section class="dashboard-surface meta-bar"><span class="sk-eyebrow">Hitachi CD-SEM · FTP</span><h1 class="sk-page-title">레시피 파일 관리</h1>${pills ? `<i class="vr"></i><nav>${pills}</nav>` : ''}<span class="meta-r">${right}</span></section>`;
const viewPill = (v, label) => `<button type="button" class="sk-nav-pill" aria-pressed="${S.view === v}" data-do="view|${v}">${label}</button>`;
ACT.view = v => { S.view = v; };

// ---------- 그리기: 바뀐 곳만 고쳐 초점, 스크롤, 누르던 단추를 지킨다 ----------
function morph(a, b) {
  if (a.nodeType !== b.nodeType || a.nodeName !== b.nodeName || a.dataset?.k !== b.dataset?.k) return a.replaceWith(b);
  if (a.nodeType === 3) { if (a.data !== b.data) a.data = b.data; return; }
  if (a.nodeType !== 1) return;
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name) && name !== 'open') a.removeAttribute(name);
  for (const { name, value } of b.attributes) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  const A = [...a.childNodes], B = [...b.childNodes];
  B.forEach((n, i) => A[i] ? morph(A[i], n) : a.append(n)); A.slice(B.length).forEach(n => n.remove());
  if (a.type === 'checkbox' || a.type === 'radio') { a.checked = b.hasAttribute('checked'); a.indeterminate = b.hasAttribute('data-mixed'); }
  else if ((a.nodeName === 'INPUT' || a.nodeName === 'TEXTAREA') && document.activeElement !== a) a.value = b.value;
  else if (a.nodeName === 'SELECT') a.value = b.value;
}
const paint = (el, html) => { const n = el.cloneNode(false); n.innerHTML = html; morph(el, n); };
let draw = () => {};                                               // 시안마다 정한다
function render() { draw(); }
addEventListener('click', e => { const b = e.target.closest?.('[data-do]'); if (!b || b.disabled) return; const [f, ...a] = b.dataset.do.split('|'); ACT[f](...a); render(); });
const onIn = e => { const f = e.target.dataset?.in; if (f) { ACT[f](e.target.value, e.target.dataset.id); render(); } };
addEventListener('input', onIn);
setInterval(tick, 500);
