/* 지어낸 데이터. 사람, FOUP, Lot, Recipe 이름은 모두 가짜입니다. 필드의 모양은 docs/architecture/01-system-architecture.md 4절입니다. */
const ME = '김하늘';
const COLS = [['step', '공정 스텝'], ['purpose', '목적'], ['recipe', 'Recipe'], ['note', '특징'], ['eval', '평가 내용']];
// 팀 명단. 실제 명단은 사무실에 있습니다. 화면에는 내 팀의 명단만 보입니다
const ROSTER = { 계측팀: ['김하늘', '이도윤', '박서준', '최지우', '정민재', '한소율', '강다인', '문시우', '서예린', '임도현'], 박막팀: ['오세훈', '윤가람', '조은별', '배준호'] };
const teamOf = n => Object.keys(ROSTER).find(t => ROSTER[t].includes(n));
// members의 첫 사람이 관리자입니다. team은 장부를 만든 사람의 팀입니다
const LEDGERS = [
  { id: 'a', name: '계측 1파트', team: '계측팀', members: ['김하늘', '이도윤', '박서준', '최지우', '정민재', '한소율'], cols: [...COLS], saved: {} },
  { id: 'b', name: '박막 공동 평가', team: '박막팀', members: ['오세훈', '윤가람', '김하늘'], cols: [...COLS, ['thk', '목표 두께']], saved: {} },
  { id: 'c', name: '내 장부', team: '계측팀', members: ['김하늘'], cols: [...COLS], saved: {} },
];
// sys: 마지막으로 측정했을 때 채워져 있던 SLOT 수, on: 그 측정이 며칠 전인지. null이면 측정한 적이 없음.
const FOUPS = [
  { code: 'COM10234', owner: '김하늘', ledger: 'a', sys: 22, on: 1 }, { code: 'ENG20871', owner: '이도윤', ledger: 'a', sys: 25, on: 2 },
  { code: 'COM20871', owner: '이도윤', ledger: 'a', sys: 13, on: 2 }, { code: 'ENG31556', owner: '박서준', ledger: 'a', sys: 18, on: 4 },
  { code: 'COM40127', owner: '최지우', ledger: 'a', sys: 9, on: 1 }, { code: 'ENG52390', owner: '정민재', ledger: 'a', sys: null },
  { code: 'COM60418', owner: '오세훈', ledger: 'b', sys: 16, on: 3 }, { code: 'ENG71102', owner: '윤가람', ledger: 'b', sys: 11, on: 6 },
  { code: 'ENG10234', owner: '김하늘', ledger: 'c', sys: 7, on: 2 },
];
const FILL = { COM10234: 22, ENG20871: 25, COM20871: 14, ENG31556: 18, COM40127: 9, ENG52390: 20, COM60418: 16, ENG71102: 11, ENG10234: 7 };
const STEPS = ['S110 DEPO', 'S120 ETCH', 'S130 CLEAN', 'S140 CMP', 'S150 PHOTO'];
const PURPOSE = ['선폭 산포 확인', 'Recipe 비교', '재현성 평가', '두께 편차 분석', '기준 시료'];
const NOTE = ['중앙부가 두꺼움', '가장자리 결함 있음', '재작업 1회', '', '', '노치 방향 확인 필요'];
const EVAL = ['기준 안', '3σ 1.2 nm', '재측정 예정', '', '산포 큼, 원인 확인 중', ''];
let seed = 7; const rnd = n => (seed = seed * 16807 % 2147483647) % n;
let nextId = 1;
const WAFERS = FOUPS.flatMap(f => {
  const team = LEDGERS.find(l => l.id === f.ledger).members, holes = 25 - FILL[f.code], out = [];
  const skip = new Set(); while (skip.size < holes) skip.add(holes > 12 ? 25 - skip.size : 1 + rnd(25));
  let lot = '', owner = '', p = 0, left = 0;
  for (let s = 1; s <= 25; s++) {
    if (skip.has(s)) continue;
    if (!left) { left = 2 + rnd(6); lot = 'LOT-' + 'ABCDEFGH'[rnd(8)] + (1000 + rnd(9000)); owner = rnd(5) < 2 ? f.owner : team[rnd(team.length)]; p = (s + f.code.charCodeAt(4) + team.indexOf(owner)) % 5; }
    left--;
    out.push({ id: nextId++, foup: f.code, slot: s, lot, owner, status: 'in', f: { step: STEPS[(p + (s % 7 === 0)) % 5], purpose: PURPOSE[p], recipe: `RCP_${['CD', 'OVL', 'THK'][p % 3]}_0${1 + p}`, note: NOTE[rnd(6)], eval: EVAL[rnd(6)], ...(f.ledger === 'b' ? { thk: 280 + rnd(9) * 5 + ' Å' } : {}) } });
  }
  return out;
});
// 폐기한 WAFER. 폐기한 날부터 1년 뒤에 지워집니다
const daysAgo = n => { const d = new Date(); d.setDate(d.getDate() - n); return d; };
[['COM10234', 6, '이도윤', 351], ['COM10234', 7, '이도윤', 351], ['ENG31556', 2, '박서준', 203], ['COM20871', 12, '최지우', 48], ['COM20871', 13, '김하늘', 48], ['ENG52390', 21, '정민재', 9]].forEach(([foup, slot, by, ago], i) =>
  WAFERS.push({ id: nextId++, foup, slot, lot: 'LOT-' + 'GDAEEB'[i] + (2107 + i * 731), owner: by, status: 'scrap', gone: { on: daysAgo(ago).toISOString(), by }, f: { step: STEPS[i % 5], purpose: PURPOSE[i % 5], recipe: 'RCP_CD_01', note: '', eval: EVAL[i % 5] } }));
// 사진. 원본은 여기 하나이고 WAFER에는 번호만 있습니다. 아래 그림은 지어낸 것입니다
const PICS = new Map();
const svg = s => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 360"><rect width="480" height="360" fill="#fff"/>${s}</svg>`);
const waferMap = k => svg('<circle cx="240" cy="180" r="166" fill="#eee" stroke="#999"/>' + Array.from({ length: 169 }, (_, i) => [i % 13 - 6, (i / 13 | 0) - 6]).filter(([x, y]) => x * x + y * y < 42).map(([x, y]) => `<rect x="${229 + x * 24}" y="${169 + y * 24}" width="22" height="22" fill="hsl(${Math.round(210 - Math.hypot(x - k % 3, y + k % 4) * 26)} 62% 58%)"/>`).join(''));
const lines = k => svg('<rect width="480" height="360" fill="#3a3a3a"/>' + Array.from({ length: 9 }, (_, i) => `<path d="M${20 + i * 54} 0q${k % 2 ? 7 : -5} 90 0 180t0 180h26q${k % 2 ? -4 : 6} -90 0 -180t0 -180z" fill="#b9b9b9"/>`).join(''));
[['COM10234', 9, 1], ['COM10234', 12, 2], ['COM10234', 7, 1], ['COM20871', 4, 1], ['ENG20871', 8, 1], ['COM40127', 7, 1], ['COM60418', 13, 1], ['COM60418', 7, 2]].forEach(([c, s, n], i) => {
  const w = WAFERS.find(w => w.status === 'in' && w.foup === c && w.slot === s); if (!w) return;
  w.img = Array.from({ length: n }, (_, j) => { const id = 'p' + (PICS.size + 1); PICS.set(id, { url: (i + j) % 2 ? lines(i) : waferMap(i), by: w.owner, on: daysAgo(1 + i).toISOString() }); return id; });
});
// 붙여 넣기를 해 볼 표. Excel이 클립보드에 넣는 HTML처럼 병합, 처음 보는 열, 틀린 SLOT, 이미 있는 자리가 섞여 있습니다
const SAMPLE = (() => {
  const at = (c, s) => WAFERS.find(w => w.foup === c && w.slot === s), td = (v, a = '') => `<td${a}>${v}</td>`;
  const same = WAFERS.filter(w => w.foup === 'COM20871').slice(0, 4), clash = at('COM40127', 1);
  const rows = [
    ...same.map((w, i) => ['COM20871', w.slot, w.lot, w.owner, i > 1 ? 'S140 CMP' : w.f.step, w.f.purpose, w.f.recipe, '', '45']),
    ...[1, 2, 3, 4, 5, 6].map(s => ['ENG63005', '#' + s, 'LOT-K5521', s < 4 ? '한소율' : '강다인', 'S120 ETCH', '두께 편차 분석', 'RCP_THK_04', s === 2 ? '가장자리<br>결함 있음' : '', '4' + s]),
    ['ENG63005', '6~8', 'LOT-K5522', '한소율', 'S120 ETCH', '두께 편차 분석', 'RCP_THK_04', '', '47'], ['ENG63005', '9', '', '', '', '', '', '', ''],
    ['COM40127', '1', 'LOT-Z9001', '최지우', 'S150 PHOTO', '기준 시료', 'RCP_CD_05', '', '44'],
    ...[3, 4].map(s => ['DEV-A017', s, 'LOT-Q7710', '박서준', 'S140 CMP', '기준 시료', 'RCP_CD_05', '', '43']),       // 공정 FOUP. 넣지 않습니다
  ];
  const title = '계측 1파트 WAFER 현황', head = ['Foup ID', 'Slot', 'Lot ID', '담당자', '공정 STEP', '목적', 'Recipe', '특이사항', 'CD 값(nm)'];
  let html = `<table><tr>${td(title, ' colspan=9')}</tr><tr>${head.map(h => td(h)).join('')}</tr>`;
  rows.forEach((r, i) => { const first = !i || rows[i - 1][0] !== r[0], span = rows.filter(x => x[0] === r[0]).length; html += `<tr>${first ? td(r[0], ` rowspan=${span}`) : ''}${r.slice(1).map(v => td(v)).join('')}</tr>`; });
  // 같은 표가 글자만 들어온 모습. FOUP, Lot, 담당자, 목적, Recipe를 병합해 쓰던 표라면 첫 줄에만 값이 남습니다
  const text = [[title, ...Array(8).fill('')], head, ...rows.map((r, i) => r.map((v, c) => [0, 2, 3, 5, 6].includes(c) && rows[i - 1]?.[0] === r[0] && rows[i - 1][c] === v ? '' : v.includes?.('<br>') ? `"${v.replace('<br>', '\n')}"` : v))].map(r => r.join('\t')).join('\n');
  return { html: html + '</table>', text };
})();
// FOUP이 가로로 늘어서고 SLOT이 25부터 적힌 표. 칸에는 값 하나뿐이라 그것이 Lot인지는 사람이 고릅니다
const GRID = [['계측 2파트 FOUP 현황', '', '', ''], ['SLOT', 'ENG64001', 'COM64002 (한소율)', 'DEV-A017'],
  ...Array.from({ length: 25 }, (_, i) => { const s = 25 - i; return [s, s < 19 ? `LOT-M${3100 + Math.ceil(s / 6)}` : '', s > 4 && s < 16 ? `LOT-N${4200 + Math.ceil(s / 5)}` : '', s < 3 ? 'LOT-Q7710' : '']; })].map(r => r.join('\t')).join('\n');
// 머문 기록: WAFER 한 장이 한 FOUP에 있던 동안이 한 줄. out이 없으면 지금 있음, vals는 나갈 때의 값, past는 있는 동안 지나간 값.
// slots는 그 FOUP 안에서 차례로 있던 자리, hops[i]는 slots[i]에서 slots[i+1]로 바꾼 때와 그때의 값. SLOT별 이력은 여기서 나옵니다
const STAYS = (() => {
  const out = [], iso = n => daysAgo(n).toISOString(), copy = w => ({ lot: w.lot, owner: w.owner, f: { ...w.f }, img: w.img }), book = c => FOUPS.find(f => f.code === c).ledger, moved = [];
  const free = (code, t, from, to) => !out.some(s => s.foup === code && s.slots[0] === t && s.in.on < to && (s.out?.on ?? '9') > from);      // 한 SLOT의 기간은 겹치지 않음
  const steps = w => { const i = STEPS.indexOf(w.f.step); return STEPS.slice(Math.max(0, i - 1 - rnd(2)), Math.max(0, i)).map(v => ['step', v]); };
  const scrapped = WAFERS.filter(w => w.status === 'scrap'), ago = d => Math.round((Date.now() - new Date(d)) / 864e5), began = {};
  scrapped.forEach(w => { const a = ago(w.gone.on); out.push({ w: w.id, lid: book(w.foup), foup: w.foup, slots: [w.slot], in: { on: iso(a + 20 + rnd(60)), by: w.owner, how: '새로 넣음' }, out: { on: w.gone.on, by: w.gone.by, how: '폐기' }, kind: 'scrap', vals: copy(w), past: steps(w) }); });
  WAFERS.filter(w => w.status === 'in').forEach(w => {      // 같은 Lot은 같은 날 함께 들어옴
    const top = Math.min(...scrapped.filter(x => x.foup === w.foup && x.slot === w.slot).map(x => ago(x.gone.on)), 200);
    const b = began[w.foup + w.lot] ??= { d: 3 + rnd(150), stay: 15 + rnd(80), from: rnd(3) ? null : FOUPS.filter(f => f.ledger === book(w.foup) && f.code !== w.foup)[rnd(3)]?.code }, d = Math.min(b.d, top - 1), past = steps(w);
    out.push({ w: w.id, lid: book(w.foup), foup: w.foup, slots: [w.slot], in: { on: iso(d), by: w.owner, how: b.from ? `${b.from}에서` : d > 90 ? '붙여 넣기' : '새로 넣음' }, past: b.from ? past.slice(1) : past });
    if (b.from) moved.push({ w, b, d, step: past[0]?.[1] ?? w.f.step, now: out.at(-1) });
  });
  moved.forEach(({ w, b, d, step, now }) => {
    const from = iso(d + b.stay), to = now.in.on, t = Array.from({ length: 25 }, (_, i) => (w.slot - 1 + i) % 25 + 1).find(t => free(b.from, t, from, to));
    if (!t) { now.in.how = '새로 넣음'; return; }
    out.push({ w: w.id, lid: book(w.foup), foup: b.from, slots: [t], in: { on: from, by: w.owner, how: '붙여 넣기' }, out: { on: to, by: w.owner, how: `${w.foup}(으)로` }, kind: 'move', vals: { ...copy(w), f: { ...w.f, step, eval: '' } }, past: [] });
  });
  // 그전에 다녀간 Lot. 기록만 남고 지금은 장부에 없음
  let gone = 0;
  FOUPS.forEach(f => [0, 1, 2].forEach(k => {
    const team = LEDGERS.find(l => l.id === f.ledger).members, by = team[rnd(team.length)], a = 1 + rnd(10), n = 5 + rnd(10), left = 110 + k * 80 + rnd(30), from = iso(left + 20 + rnd(35)), to = iso(left), p = rnd(5), lot = 'LOT-' + 'HJMN'[rnd(4)] + (1000 + rnd(9000));
    for (let t = a; t < a + n; t++) if (free(f.code, t, from, to)) out.push({ w: --gone, lid: f.ledger, foup: f.code, slots: [t], in: { on: from, by, how: '새로 넣음' }, out: { on: to, by, how: '장부 밖으로' }, kind: 'out', vals: { lot, owner: by, f: { step: STEPS[p], purpose: PURPOSE[p], recipe: `RCP_${['CD', 'OVL', 'THK'][p % 3]}_0${1 + p}`, note: '', eval: '' } }, past: [] });
  }));
  // 같은 FOUP 안에서 자리만 바꾼 WAFER 하나
  const h = out.find(s => s.foup === 'COM10234' && s.slots[0] === 8 && !s.out), days = ago(h.in.on), hop = iso(Math.floor(days / 2));
  if (free('COM10234', 2, h.in.on, hop)) { h.slots = [2, 8]; h.hops = [{ on: hop, by: h.in.by, vals: copy(WAFERS.find(w => w.id === h.w)) }]; }
  return out;
})();
