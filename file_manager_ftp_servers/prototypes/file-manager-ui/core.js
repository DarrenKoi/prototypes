/*
  PROTOTYPE (버릴 코드). 1-two-pane.html이 쓰는 지어낸 장비, 흉내 낸 전송 엔진, 공용 조각입니다.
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
  "download": "<g fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2'><path d='M12 15V3m9 12v4a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2v-4'/><path d='m7 10l5 5l5-5'/></g>",
  "unplug": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='m19 5l3-3M2 22l3-3m1.3 1.3a2.4 2.4 0 0 0 3.4 0L12 18l-6-6l-2.3 2.3a2.4 2.4 0 0 0 0 3.4Zm1.2-6.8L10 11m.5 5.5L13 14m-1-8l6 6l2.3-2.3a2.4 2.4 0 0 0 0-3.4l-2.6-2.6a2.4 2.4 0 0 0-3.4 0Z'/>",
  "message-square": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M22 17a2 2 0 0 1-2 2H6.828a2 2 0 0 0-1.414.586l-2.202 2.202A.71.71 0 0 1 2 21.286V5a2 2 0 0 1 2-2h16a2 2 0 0 1 2 2z'/>",
  "pin": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M12 17v5M9 10.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-.76a2 2 0 0 0-1.11-1.79l-1.78-.9A2 2 0 0 1 15 10.76V7a1 1 0 0 1 1-1a2 2 0 0 0 0-4H8a2 2 0 0 0 0 4a1 1 0 0 1 1 1z'/>",
  "pin-off": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M12 17v5m3-12.66V7a1 1 0 0 1 1-1a2 2 0 0 0 0-4H7.89M2 2l20 20M9 9v1.76a2 2 0 0 1-1.11 1.79l-1.78.9A2 2 0 0 0 5 15.24V16a1 1 0 0 0 1 1h11'/>",
  "send": "<path fill='none' stroke='currentColor' stroke-linecap='round' stroke-linejoin='round' stroke-width='2' d='M14.536 21.686a.5.5 0 0 0 .937-.024l6.5-19a.496.496 0 0 0-.635-.635l-19 6.5a.5.5 0 0 0-.024.937l7.93 3.18a2 2 0 0 1 1.112 1.11zm7.318-19.539l-10.94 10.939'/>"
};
const icon = (n, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;

// ---------- 지어낸 데이터 ----------
const YMD = '261222', TODAY = '12-22';
const hash = s => { let h = 2166136261; for (const c of s) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h ^= h >>> 15; h = Math.imul(h, 2246822507); return (h ^ (h >>> 13)) >>> 0; };
const TOOLS = [['FAB-A', 'ACD', 42], ['FAB-B', 'BCD', 28], ['FAB-C', 'CCD', 16]].flatMap(([fab, pre, n]) =>
  Array.from({ length: n }, (_, i) => ({ id: pre + String(i + 1).padStart(2, '0'), fab, model: (i + 1) % 4 ? 'CG6300' : 'CG7300' })));
const FABS = [...new Set(TOOLS.map(t => t.fab))], MODELS = ['CG6300', 'CG7300'];
const tool = id => TOOLS.find(t => t.id === id);
const DOWN = new Set(['ACD27', 'BCD07']);                          // 연결되지 않는 장비
const NO_CLASS = { ACD11: ['DRAM_1A', 'NAND_V8'], BCD05: ['DRAM_1A', 'DRAM_1B'] };
const NO_IDW = new Set(['ACD05|DRAM_1A/M1_SET', 'BCD06|DRAM_1A/GATE_SET', 'BCD06|DRAM_1A/M1_SET', 'CCD02|DRAM_1A/GATE_SET']);   // 대상에 .idw가 없는 경우
const LAYERS = { DRAM_1A: ['GATE', 'ACT', 'BLC', 'M1'], DRAM_1B: ['GATE', 'SNC', 'M1'], NAND_V8: ['CHN', 'SLT', 'M1'], DRAM_1C: ['GATE', 'ACT', 'SNC', 'M1', 'M2'], NAND_V9: ['CHN', 'SLT', 'STC'], LOGIC_A: ['FIN', 'GATE', 'M0', 'M1'], MONITOR: ['REF', 'PITCH'],
  DRAM_1Z: ['GATE', 'M1'], DRAM_1Y: ['GATE', 'M1'], NAND_V7: ['CHN', 'M1'], NAND_V6: ['CHN', 'M1'], LOGIC_B: ['FIN', 'M0'], LOGIC_C_EUV_DEV: ['FIN', 'M0'], QA: ['REF', 'GATE'] };
const CLASSES = Object.keys(LAYERS);
const WHEN = ['12-22 07:52', '12-22 07:31', '12-22 07:05', '12-22 06:48', '12-22 06:20', '12-21 17:40', '12-04 15:12', '12-03 13:55', '12-02 10:08',
  '12-01 16:30', '11-30 14:21', '11-28 11:02', '11-27 09:45', '11-25 15:33', '11-22 10:10', '11-19 13:27', '11-14 16:48', '11-08 09:12'];
const RECIPES = CLASSES.flatMap(cls => {
  const list = Array.from({ length: 34 }, (_, i) => {              // class 하나에 레시피 수십 개
    const layer = LAYERS[cls][i % LAYERS[cls].length], idw = `${layer}_SET`, idp = `${layer}_CD_${['ENG', 'STD', 'MON'][hash(cls + i) % 3]}_${100 + (hash(cls + 'n' + i) % 90) * 10 + i % 10}`;
    return { cls, idw, idp, mtime: WHEN[i] || `10-${String(30 - (i - 18)).padStart(2, '0')} ${String(8 + i % 10).padStart(2, '0')}:${10 + i}`, tuned: i < 6, fresh: i === 2, raw: i === 4 ? 3 : 0 };   // raw: 튜닝하면서 바뀐 이미지·condition 파일 수. 파라미터만 지웠으면 0
  });
  list.push({ cls, idw: `${LAYERS[cls].at(-1)}_SET`, idp: list[0].idp, mtime: '10-11 09:20' });   // 같은 idp가 다른 idw에도 있는 경우
  return list.map(r => { const files = 44 + hash(r.cls + r.idw + r.idp) % 96; return { ...r, p: `${r.cls}/${r.idw}/${r.idp}`, files, bytes: files * (21000 + hash(r.idp) % 24000) }; });
});
const sum = (a, f) => a.reduce((n, x) => n + f(x), 0);
const fmtN = n => n.toLocaleString('ko-KR');
const fmtB = b => b >= 1e9 ? (b / 1e9).toFixed(1) + ' GB' : b >= 1e6 ? (b / 1e6).toFixed(1) + ' MB' : Math.max(1, Math.round(b / 1e3)) + ' KB';
const esc = s => String(s).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
// 레시피 하나의 파일. .idp와 raw 폴더를 묶는다
const filesOf = r => [`${r.idp}.idp`, ...Array.from({ length: r.files - 1 }, (_, i) => `f${String(i + 1).padStart(3, '0')}${['.jpeg', '.txt', '.vp0', '.img3'][i % 4]}`)].map(name => ({ name }));
const hasFolder = u => u.kind === 'recipe';                        // raw 폴더까지 가는 것은 묶음뿐. idp는 .idp 파일 하나
const fileName = u => u.kind === 'idp' ? u.name + '.idp' : u.name;

// ---------- 버전 ----------
// 버전 하나 = (번호 v, 만든 시각 at). 장비 두 대가 따로 튜닝하면 번호는 같고 at이 다를 수 있다.
// 튜닝은 원본 장비에서 하므로 그 장비만 버전이 다른 것이 정상이다.
const SEEN = new Map();                                            // 단추를 눌러 장비에서 읽은 것. '원본|장비|경로' → 읽은 시각. 읽지 않은 버전은 화면에 내지 않는다
const seen = (t, u) => SEEN.get(`${S.src}|${t}|${u.p}`);
const LIVE = new Map();                                            // 이 앱이 보낸 결과. '장비|경로' → { st: ok | bad | unc, ver }
const TUNED_ON = 'ACD03';
const noClass = (t, cls) => (NO_CLASS[t] || []).includes(cls) && !LIVE.has(`${t}|${cls}`);
function verOf(t, r) {                                             // null이면 그 장비에 없음
  const live = LIVE.get(`${t}|${r.p}`); if (live?.ver) return live.ver;
  if ((NO_CLASS[t] || []).includes(r.cls) || NO_IDW.has(`${t}|${r.cls}/${r.idw}`)) return null;
  const v = 8 + hash(r.p) % 9, at = r.tuned ? '11-20 10:12' : r.mtime;
  if (t === TUNED_ON) return r.fresh ? { v: 1, at: r.mtime } : r.tuned ? { v: v + 1, at: r.mtime } : { v, at };
  if (r.fresh) return null;
  const h = hash(t + r.p) % 40, lag = tool(t).fab === 'FAB-C' && hash(r.p) % 3 === 0 ? 1 : 0;
  return h === 0 ? null : h < 3 ? { v: v - 1 - lag, at: '10-02 09:00' } : h === 3 ? { v: v + 1, at: '12-18 21:07' } : h === 4 ? { v: v + 2, at: '12-19 11:32' } : { v: v - lag, at: lag ? '10-02 09:00' : at };
}
// 대상의 raw 폴더에서 원본과 다른 파일 수. 확인할 때 장비에서 읽는다
const rawDiff = (t, r) => { const v = verOf(t, r); return !v || sameVer(v, verOf(S.src, r)) ? 0 : (S.src === TUNED_ON ? r.raw || 0 : 0) + (v.at === '10-02 09:00' ? 2 : 0); };
const sameVer = (a, b) => !!a && !!b && a.v === b.v && a.at === b.at;
const hasIdw = (t, w) => LIVE.has(`${t}|${w.p}`) || !((NO_CLASS[t] || []).includes(w.cls) || NO_IDW.has(`${t}|${w.key}`));
// 장비 한 대에 항목 하나를 놓고 본 상태. 원본의 버전과 견준다
function statusOf(t, u) {
  const live = LIVE.get(`${t}|${u.p}`), src = u.kind !== 'idw' && verOf(S.src, u.r), v = u.kind !== 'idw' && verOf(t, u.r);
  if (live && (!['ok', 'part'].includes(live.st) || u.kind === 'idw' || sameVer(src, v))) return { k: live.st, v: v?.v };
  if (!seen(t, u)) return { k: 'ask' };
  if (DOWN.has(t)) return { k: 'unknown' };
  if (u.kind === 'idw') return { k: hasIdw(t, u) ? 'has' : 'none' };
  return !v ? { k: 'none' } : sameVer(src, v) ? { k: 'same', v: v.v } : { k: v.v >= src.v ? 'own' : 'diff', v: v.v };
}
const isThere = (t, u) => u.kind === 'idw' ? hasIdw(t, u) : !!verOf(t, u.r);
// 이름, 색, 한 줄 설명(고른 것이 하나일 때), 여러 개를 합쳐 볼 때의 이름. 순서는 화면에 놓는 순서
const ST = {
  ok: ['검증됨', 'ok', '이 앱이 보내고 내용까지 확인했습니다', '모두 검증됨'],
  part: ['idp 검증됨', 'ok', '.idp만 보내고 확인했습니다. raw 폴더는 대조하지 않았습니다', 'idp만 검증된 것이 있음'],
  bad: ['일부 실패', 'bad', '지난 작업에서 일부만 갔습니다', '일부 실패한 것이 있음'],
  unc: ['불명확', 'warn', '앱이 결과를 모릅니다', '불명확한 것이 있음'],
  diff: ['버전 다름', 'idle', '', '버전 다름'],
  has: ['있음', 'idle', 'idw는 버전이 없어 있는지만 봅니다', '있음'],
  none: ['없음', 'none', '새로 만듭니다', '없는 것이 있음'],
  own: ['따로 튜닝됨', 'warn', '덮으면 그 장비의 튜닝이 사라집니다', '따로 튜닝된 것이 있음'],
  same: ['버전 같음', 'idle', '이미 원본과 같은 버전입니다', '모두 버전 같음'],
  ask: ['확인 전', 'none', '', '확인 전'],
  unknown: ['확인 불가', 'none', '장비에 연결하지 못했습니다', '확인 불가']
};

// ---------- 화면 상태 ----------
const S = { src: TUNED_ON, cls: 'DRAM_1A', sel: new Map(), targets: new Set(), mk: {}, own: {}, raw: {}, skip: new Set(), reading: false, retry: null, view: 'files', openJobs: new Map() };
const jobs = [];
const srcTool = () => tool(S.src);
let readTimer; const read = (ms = 650) => { S.reading = true; clearTimeout(readTimer); readTimer = setTimeout(() => { S.reading = false; render(); }, ms); };
let plan = () => ({ ready: false });                               // 화면이 정한다

// ---------- 흉내 낸 전송 엔진: 수집 → 대상 4대씩(백업 → 전송과 대조) → 결과 ----------
let seq = 11, minute = 12;
const clock = () => `08:${String(minute++).padStart(2, '0')}`;
const PARALLEL = 4;                                                // D7
function addJob(src, cls, pairs, o = {}) {
  pairs.forEach(x => { if (x.u.kind !== 'idw') x.was = verOf(x.t, x.u.r); });   // 덮기 전 버전. 히스토리가 쓴다
  const j = { id: seq++, by: '나', at: clock(), src, cls, phase: 'queued', got: 0, cancel: false, ...o };
  j.units = [...new Map(pairs.map(x => [x.u.p, x.u])).values()]; j.unique = sum(j.units, u => u.files);
  j.targets = [...Map.groupBy(pairs, x => x.t)].map(([id, xs]) => ({ id, xs, total: sum(xs, x => x.u.files), ok: 0, failed: 0, unc: 0, st: 'wait', tick: 0, bad: [] }));
  jobs.unshift(j); return j;
}
function start() {                                                 // job 하나 = 원본 장비 하나 + class 하나
  const P = plan(); if (!P.ready) return;
  const demo = !jobs.some(j => j.demo) && !S.retry;
  const made = [...Map.groupBy(P.pairs, x => x.u.r.cls)].map(([cls, xs]) => addJob(S.src, cls, xs, { demo, retry: S.retry }));
  S.sel.clear(); S.mk = {}; S.own = {}; S.raw = {}; S.skip.clear(); S.retry = null;
  tick(false); return made;
}
const unfinished = j => j.phase !== 'done';
const toolsIn = j => [j.src, ...j.targets.map(t => t.id)];
const blockers = j => jobs.filter(k => k.id < j.id && unfinished(k) && toolsIn(k).some(t => toolsIn(j).includes(t)));
const waitNo = j => jobs.filter(k => k.id < j.id && k.phase === 'queued').length + 1;
function finish(j, t) {
  t.st = 'done';
  t.xs.forEach(x => { const b = t.bad.find(b => b.u.p === x.u.p); if (b || !t.why) LIVE.set(`${t.id}|${x.u.p}`, b ? { st: b.k } : { st: x.u.kind === 'idp' ? 'part' : 'ok', ver: x.ver }); });
  if (!t.why) LIVE.set(`${t.id}|${j.cls}`, {});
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
      if (t.st === 'backup') { if (++t.tick >= 2) t.st = 'send'; return; }
      if (t.st !== 'send') return;
      if (j.cancel) { t.failed += t.total - t.ok - t.failed - t.unc; t.why = '취소'; return finish(j, t); }
      t.ok = Math.min(t.total - t.failed - t.unc, t.ok + Math.ceil(t.total / (j.slow || 4 + hash(t.id) % 4)));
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
  const pairs = (rs, ts) => ts.flatMap(t => rs.map(r => ({ t, u: { ...r, name: r.idp, kind: 'recipe', r }, over: !!verOf(t, r), ver: verOf('ACD03', r) })));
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
  view(v) { S.view = v; },
  mk(id, v) { S.mk[id] = v === '1'; }, mkAll(ids) { ids.split(',').forEach(t => S.mk[t] = true); },
  own(id, v) { S.own[id] = v === '1'; }, raw(p, v) { S.raw[p] = v === '1'; }, ownNone(ids) { ids.split(',').forEach(t => S.own[t] = false); },
  over(t, p) { const k = `${t}|${p}`; S.skip.has(k) ? S.skip.delete(k) : S.skip.add(k); },
  overAll(p) { const l = plan().over.filter(o => o.u.p === p), on = l.some(o => !o.on); l.forEach(o => on ? S.skip.delete(o.key) : S.skip.add(o.key)); },
  cancel(id) { jobs.find(j => j.id == id).cancel = true; }, close(id) { jobs.find(j => j.id == id).closed = true; },
  openJob(id) { S.openJobs.set(+id, !isOpen(jobs.find(j => j.id == id))); }
};

// ---------- 공용 조각 ----------
const btn = (label, act, { cls = '', ic = '', dis = false, title = '' } = {}) => `<button type="button" class="sk-btn ${cls}" data-do="${act}" ${dis ? 'disabled' : ''} ${title ? `title="${title}"` : ''}>${ic ? icon(ic) : ''}${label}</button>`;
const tag = (k, text) => `<span class="sk-status st-${k}">${text}</span>`;
const spin = text => `<span class="busy">${icon('loader-circle', 'spin')}${text}</span>`;
const empty = (title, text = '') => `<div class="empty"><p class="sk-body">${title}</p>${text ? `<p class="sk-meta">${text}</p>` : ''}</div>`;
const few = (l, n = 8) => `<span class="mono">${l.slice(0, n).join(', ')}</span>${l.length > n ? ` 외 ${l.length - n}대` : ''}`;   // 장비가 수십 대여도 한두 줄로
const countBy = (l, f) => [...Map.groupBy(l, f)].sort((a, b) => b[1].length - a[1].length);
// 덮어쓰기 상자: 켜진 채로 시작하고, 덮지 않을 장비만 끈다
function overBox(l, title, why) {
  if (!l.length) return '';
  const by = [...Map.groupBy(l, o => o.u.p)], on = l.filter(o => o.on).length, fold = by.length > 4;
  const how = l => l[0].u.kind === 'idw' ? `${l.filter(o => o.on).length}대` : `${countBy(l.filter(o => o.on), o => verOf(o.t, o.u.r).v).map(([v, x]) => `v${v} ${x.length}대`).join(', ') || '0대'} → v${verOf(S.src, l[0].u.r).v}`;
  return `<section class="q warn"><header>${icon('triangle-alert')}<h3 class="sk-title">${title} ${on}건${l.length > on ? ` <span class="sk-meta">(뺀 것 ${l.length - on}건)</span>` : ''}</h3></header>
    <p class="sk-meta">${why}쓰기 전에 대상 장비에 <span class="mono">이름_${YMD}</span>로 백업하고, 백업이 확인된 뒤에만 덮어씁니다.</p>
    ${fold ? `<details class="q-over"><summary>${icon('chevron-right')}<span class="sk-value">${by.length}개를 하나씩 보기</span></summary><div class="q-in">` : ''}${by.map(([p, l]) => `<details class="q-over"><summary>${icon('chevron-right')}<span class="mono sk-value">${fileName(l[0].u)}</span><span class="sk-meta">${how(l)}</span></summary>
      <div class="q-tools"><button type="button" class="link" data-do="overAll|${p}">${l.some(o => !o.on) ? '모두 켜기' : '모두 끄기'}</button>${l.map(o => `<label class="mono"><input type="checkbox" data-do="over|${o.t}|${p}" ${o.on ? 'checked' : ''}> ${o.t}</label>`).join('')}</div></details>`).join('')}${fold ? '</div></details>' : ''}</section>`;
}
// 사전 점검: 그대로 가도 되는 것은 한 줄로 줄이고, 정해야 할 것만 묻는다
function askPanel(P) {
  if (S.reading) return `<div class="empty">${spin('원본과 대상 장비에서 직접 읽는 중입니다.')}</div>`;
  const fresh = P.pairs.filter(x => !x.over).length;
  return `<div class="ask">
    <div class="tally"><div><b>${P.tools}</b><span>대상 장비</span></div><div><b>${P.units.length}</b><span>고른 것</span></div><div><b>${fmtN(P.files)}</b><span>보낼 파일</span></div><div><b>${fmtB(P.bytes)}</b><span>총 크기</span></div></div>
    ${P.own.length ? `<section class="q"><header>${icon('circle-help')}<h3 class="sk-title">따로 튜닝된 recipe가 있는 장비 ${P.own.length}대. 덮어쓸까요?</h3>${P.own.length > 1 ? `<button type="button" class="link" data-do="ownNone|${P.own.map(o => o.t).join(',')}">모두 덮지 않기</button>` : ''}</header>
      <p class="sk-meta">원본에 없는 튜닝이 들어 있습니다. 덮으면 그 장비에는 백업으로만 남습니다.</p>
      ${P.own.map(({ t, us }) => `<div class="q-row"><span class="mono sk-value">${t}</span><label><input type="radio" name="own-${t}" data-do="own|${t}|1" ${S.own[t] === true ? 'checked' : ''}> 덮어쓰기</label><label><input type="radio" name="own-${t}" data-do="own|${t}|0" ${S.own[t] === false ? 'checked' : ''}> 덮지 않기</label>${S.own[t] === false && P.pairs.some(x => x.t === t) ? '<span class="sk-meta">나머지는 보냄</span>' : ''}<span class="q-why">${us.slice(0, 2).map(u => { const a = verOf(t, u.r), b = verOf(S.src, u.r); return `<span class="mono">${u.name}</span> v${a.v}, ${a.at.slice(0, 5)}에 만듦${a.v === b.v ? ' (번호만 같음)' : ''}`; }).join('<br>')}${us.length > 2 ? `<br>외 ${us.length - 2}개` : ''}</span></div>`).join('')}</section>` : ''}
    ${P.raw.length ? `<section class="q"><header>${icon('circle-help')}<h3 class="sk-title">raw 폴더도 다른 idp ${P.raw.length}개. 함께 보낼까요?</h3></header>
      <p class="sk-meta">이미지나 condition 파일이 원본과 다릅니다. .idp만 보내면 새 파라미터가 쓰는 파일이 대상에 없을 수 있습니다.</p>
      ${P.raw.map(({ u, l }) => { const n = l.map(x => x.n), lo = Math.min(...n), hi = Math.max(...n); return `<div class="q-row"><span class="mono sk-value">${u.name}</span><label><input type="radio" name="raw-${u.p}" data-do="raw|${u.p}|1" ${S.raw[u.p] === true ? 'checked' : ''}> 다른 파일도 함께</label><label><input type="radio" name="raw-${u.p}" data-do="raw|${u.p}|0" ${S.raw[u.p] === false ? 'checked' : ''}> .idp만</label><span class="q-why">${l.length}대에서 ${lo === hi ? lo : `${lo}~${hi}`}개 다름</span></div>`; }).join('')}</section>` : ''}
    ${P.missing.length ? `<section class="q"><header>${icon('circle-help')}<h3 class="sk-title">class 폴더가 없는 장비 ${P.missing.length}대. 만들까요?</h3>${P.missing.length > 1 ? `<button type="button" class="link" data-do="mkAll|${P.missing.join(',')}">모두 만들기</button>` : ''}</header>
      ${P.missing.map(t => `<div class="q-row"><span class="mono sk-value">${t}</span><label><input type="radio" name="mk-${t}" data-do="mk|${t}|1" ${S.mk[t] === true ? 'checked' : ''}> 만들고 보내기</label><label><input type="radio" name="mk-${t}" data-do="mk|${t}|0" ${S.mk[t] === false ? 'checked' : ''}> 이번에는 빼기</label></div>`).join('')}</section>` : ''}
    ${overBox(P.over.filter(o => o.u.kind !== 'idw'), '덮어쓰기', '')}
    ${overBox(P.over.filter(o => o.u.kind === 'idw'), '공유 idw 덮어쓰기', '그 장비에서 같은 idw를 쓰는 다른 recipe에도 적용됩니다. ')}
    <ul class="notes">
      ${fresh ? `<li>${icon('check')}<span>대상에 없어 새로 만드는 것이 ${fresh}건입니다.</span></li>` : ''}
      ${P.down.length ? `<li class="bad">${icon('circle-x')}<span>연결하지 못해 이번 작업에서 뺀 장비: ${few(P.down)}</span></li>` : ''}
      ${P.noCls.length ? `<li class="bad">${icon('circle-x')}<span>class 폴더가 없어 idw만 보내는 것을 뺀 장비: ${few(P.noCls)}. recipe 묶음으로 고르면 폴더부터 만들 수 있습니다.</span></li>` : ''}
      ${P.noRecipe.length ? `<li class="bad">${icon('circle-x')}<span>그 recipe가 없어 idp만 보내는 것을 뺀 장비: ${few(P.noRecipe)}. .idp가 쓰는 이미지와 condition 파일이 대상에 없으므로 recipe 묶음으로 보내야 합니다.</span></li>` : ''}
      ${P.otherFab.length ? `<li>${icon('info')}<span>다른 팹에 같은 이름의 class가 있습니다: ${few(P.otherFab)}. 같은 공정인지 확인하십시오.</span></li>` : ''}
      ${P.model.length ? `<li>${icon('info')}<span>원본(<span class="mono">${srcTool().model}</span>)과 모델이 다릅니다: ${few(P.model)}</span></li>` : ''}
    </ul></div>`;
}
const startLabel = P => S.reading ? '읽는 중' : P.ask ? `정할 것 ${P.ask}개가 남았습니다` : !P.pairs.length ? '보낼 것이 없습니다' : `${P.tools}대에 복사 시작`;
const startBtn = P => btn(startLabel(P), 'start', { cls: 'sk-btn--primary', dis: !P.ready });

const bar = (o, total) => `<div class="bar" role="img" aria-label="검증 ${o.ok}, 실패 ${o.failed}, 불명확 ${o.unc}, 전체 ${total}"><i class="b-ok" style="width:${o.ok / total * 100}%"></i><i class="b-bad" style="width:${o.failed / total * 100}%"></i><i class="b-unc" style="width:${o.unc / total * 100}%"></i></div>`;
const KIND = { recipe: 'recipe 묶음', idw: 'idw', idp: 'idp' };
const unitText = l => Object.entries(KIND).map(([k, n]) => [n, l.filter(u => u.kind === k && !u.via).length]).filter(x => x[1]).map(([n, c]) => `${n} ${c}개`).join(', ');   // via: 묶음에 딸려 가는 .idw
const TS = { backup: '백업 중', send: '전송·대조 중' };
const isOpen = j => S.openJobs.get(j.id) ?? (needsMe(j) || (j.by === '나' && unfinished(j)));   // 내가 돌리는 것과 내가 볼 것만 펼쳐 둔다
function jobCard(j) {                                              // 대상이 수십 대여도 줄로 펴는 것은 움직이는 장비와 문제가 있는 장비뿐
  const open = isOpen(j), [k, label] = outcome(j), T = { ok: sum(j.targets, t => t.ok), failed: sum(j.targets, t => t.failed), unc: sum(j.targets, t => t.unc) }, total = sum(j.targets, t => t.total);
  const handled = T.ok + T.failed + T.unc, mine = j.by === '나', done = j.targets.filter(t => t.st === 'done'), clean = done.filter(t => !t.failed && !t.unc), stopped = done.filter(t => t.why === '취소' && !t.ok), bl = j.phase === 'queued' ? blockers(j) : [];
  const rows = j.targets.filter(t => t.st !== 'wait' && !clean.includes(t) && !stopped.includes(t)), wait = j.targets.filter(t => t.st === 'wait');
  const backups = sum(j.targets, t => ['send', 'done'].includes(t.st) && t.why !== '취소' ? t.xs.filter(x => x.over).length : 0);
  return `<article class="job" data-k="job${j.id}">
    <header><button type="button" class="link job-t" aria-expanded="${open}" data-do="openJob|${j.id}">${icon(open ? 'chevron-down' : 'chevron-right')}<span class="mono">#${j.id}</span></button>
      ${tag(k, label)}<span class="sk-value"><span class="mono">${j.src}</span> ${j.edit ? '' : `${icon('arrow-right')} ${j.targets.length}대`}</span><span class="sk-value mono">${j.edit ? j.edit.name : j.cls}</span><span class="sk-value">${j.edit ? `파라미터 ${j.edit.rows.length}개 지움` : unitText(j.units)}</span>
      <span class="sk-meta">${j.at} · ${j.by}${j.retry ? ` · #${j.retry}에서 다시 보냄` : ''}</span>
      <span class="job-a">${needsMe(j) ? btn('실패한 대상만 다시', `retry|${j.id}`, { ic: 'rotate-ccw' }) : ''}${mine && unfinished(j) ? btn('취소', `cancel|${j.id}`, { dis: j.cancel, title: '지금 올리는 파일까지만 끝내고 멈춥니다' }) : ''}${j.edit && j.phase === 'done' ? btn('다른 장비에 복사', `spread|${j.id}`, { ic: 'arrow-right' }) : ''}${mine && !unfinished(j) ? btn('인폼 남기기', `note|${j.id}`, { ic: 'message-square' }) : ''}${mine && !unfinished(j) && !j.closed ? btn('닫기', `close|${j.id}`) : ''}</span></header>
    ${j.phase === 'collect' ? `<p class="sk-meta">원본에서 ${fmtN(j.got)}/${fmtN(j.unique)}개를 받았습니다. 다 받은 뒤 대상에 쓰기 시작합니다.</p>` : j.phase === 'queued' ? `<p class="sk-meta">${bl.length ? `앞선 작업(${bl.map(b => `#${b.id}`).join(', ')})이 같은 장비를 쓰고 있어 기다립니다.` : '곧 시작합니다.'}</p>`
      : `${bar(T, total)}<p class="job-n"><span>처리 <b class="mono">${Math.floor(handled / total * 100)}%</b></span><span>끝난 장비 <b class="mono">${done.length}</b>대</span><span>검증 <b class="mono">${fmtN(T.ok)}</b></span>${T.failed ? `<span>실패 <b class="mono">${fmtN(T.failed)}</b></span>` : ''}${T.unc ? `<span>불명확 <b class="mono">${T.unc}</b></span>` : ''}<span class="sk-meta">전체 <span class="mono">${fmtN(total)}</span>개${backups ? ` · 백업 ${backups}건` : ''}</span></p>`}
    ${open && ['send', 'done'].includes(j.phase) ? `<div class="job-b">
      ${rows.map(t => t.st === 'done' ? `<div class="t-bad" data-k="${t.id}"><div class="t-row"><span class="mono sk-value">${t.id}</span>${t.unc ? tag('warn', '불명확') : t.why ? tag('idle', t.why) : tag('bad', '일부 실패')}<span class="sk-meta">검증 ${fmtN(t.ok)}/${fmtN(t.total)}${t.unc ? ' · 앱이 결과를 모릅니다. 장비에서 직접 확인하십시오.' : ''}</span></div>
          ${t.bad.map(b => `<div class="t-file"><span class="mono">${fileName(b.u)}${hasFolder(b.u) ? '/' + b.name : ''}</span><span>${b.why}</span></div>`).join('')}</div>`
        : `<div class="t-row" data-k="${t.id}"><span class="mono sk-value">${t.id}</span><span class="t-st">${TS[t.st]}</span>${bar(t, t.total)}<span class="mono sk-value">${fmtN(t.ok + t.failed + t.unc)}/${fmtN(t.total)}</span></div>`).join('')}
      ${wait.length ? `<div class="t-clean" data-k="wait">${icon('clock')}<span>차례를 기다림 ${wait.length}대</span>${few(wait.map(t => t.id), 14)}</div>` : ''}
      ${stopped.length ? `<div class="t-clean" data-k="stop">${icon('x')}<span>취소되어 보내지 않음 ${stopped.length}대</span>${few(stopped.map(t => t.id), 14)}</div>` : ''}
      ${clean.length ? `<div class="t-clean good" data-k="clean">${icon('circle-check')}<span>전부 검증됨 ${clean.length}대</span>${few(clean.map(t => t.id), 14)}</div>` : ''}</div>` : ''}
  </article>`;
}
const jobList = l => l.length ? l.map(j => jobCard(j)).join('') : empty('작업이 없습니다.');
const visibleJobs = () => jobs.filter(j => !j.closed);
const shell = (nav, body, alt = '') => `<div class="proto">시안 <span>지어낸 데이터이며 장비에 닿지 않습니다</span>${alt}</div>
  <header class="top"><a class="brand" href="#" title="SKEWNONO로 돌아가기"><svg viewBox="0 0 32 32" aria-hidden="true"><rect x=".8" y=".8" width="30.4" height="30.4" rx="4.5" class="l0"/><line x1="9" y1="24" x2="18" y2="8" class="l1"/><line x1="16" y1="24" x2="25" y2="8" class="l2"/></svg>SKEWNONO</a><h1 class="sk-title">HITACHI CD-SEM FILE MANAGER</h1><nav aria-label="기능">${nav}</nav>
    <span class="top-r"><button type="button" class="sk-btn ghost" data-do="theme" aria-label="밝은 화면과 어두운 화면 바꾸기">${icon('moon', 'only-light')}${icon('sun', 'only-dark')}</button><span class="sk-btn ghost"><span class="avatar">MI</span>계정</span></span></header>
  <main class="sk-page">${body}</main>`;
const viewPill = (v, label) => `<button type="button" class="sk-nav-pill" aria-pressed="${S.view === v}" data-do="view|${v}">${label}</button>`;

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
  else if ((a.nodeName === 'INPUT' || a.nodeName === 'TEXTAREA') && document.activeElement !== a) a.value = a.nodeName === 'TEXTAREA' ? a.textContent : b.value;   // textarea의 글은 위에서 a로 옮겨 왔다
  else if (a.nodeName === 'SELECT') a.value = b.value;
}
const paint = (el, html) => { const n = el.cloneNode(false); n.innerHTML = html; morph(el, n); };
let draw = () => {};                                               // 시안마다 정한다
function render() { draw(); }
addEventListener('click', e => { const b = e.target.closest?.('[data-do]'); if (!b || b.disabled) return; const [f, ...a] = b.dataset.do.split('|'); ACT[f](...a); render(); });
const onIn = e => { const f = e.target.dataset?.in; if (f) { ACT[f](e.target.value, e.target.dataset.id); render(); } };
addEventListener('input', onIn);
setInterval(tick, 500);
