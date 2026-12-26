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
// sys: 사내 전산이 말하는 사용 SLOT 수. null이면 아직 읽지 못함
const FOUPS = [
  { code: 'COM10234', owner: '김하늘', ledger: 'a', sys: 22 }, { code: 'ENG20871', owner: '이도윤', ledger: 'a', sys: 25 },
  { code: 'COM20871', owner: '이도윤', ledger: 'a', sys: 13 }, { code: 'ENG31556', owner: '박서준', ledger: 'a', sys: 18 },
  { code: 'COM40127', owner: '최지우', ledger: 'a', sys: 9 }, { code: 'ENG52390', owner: '정민재', ledger: 'a', sys: null },
  { code: 'COM60418', owner: '오세훈', ledger: 'b', sys: 16 }, { code: 'ENG71102', owner: '윤가람', ledger: 'b', sys: 11 },
  { code: 'ENG10234', owner: '김하늘', ledger: 'c', sys: 7 },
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
// 붙여 넣기를 해 볼 표. Excel이 클립보드에 넣는 HTML처럼 병합, 처음 보는 열, 틀린 SLOT, 이미 있는 자리가 섞여 있습니다
const SAMPLE = (() => {
  const at = (c, s) => WAFERS.find(w => w.foup === c && w.slot === s), td = (v, a = '') => `<td${a}>${v}</td>`;
  const same = WAFERS.filter(w => w.foup === 'COM20871').slice(0, 4), clash = at('COM40127', 1);
  const rows = [
    ...same.map((w, i) => ['COM20871', w.slot, w.lot, w.owner, i > 1 ? 'S140 CMP' : w.f.step, w.f.purpose, w.f.recipe, '', '45']),
    ...[1, 2, 3, 4, 5, 6].map(s => ['ENG63005', '#' + s, 'LOT-K5521', s < 4 ? '한소율' : '강다인', 'S120 ETCH', '두께 편차 분석', 'RCP_THK_04', s === 2 ? '가장자리<br>결함 있음' : '', '4' + s]),
    ['ENG63005', '6~8', 'LOT-K5522', '한소율', 'S120 ETCH', '두께 편차 분석', 'RCP_THK_04', '', '47'], ['ENG63005', '9', '', '', '', '', '', '', ''],
    ['COM40127', '1', 'LOT-Z9001', '최지우', 'S150 PHOTO', '기준 시료', 'RCP_CD_05', '', '44'],
  ];
  let html = `<table><tr>${td('계측 1파트 WAFER 현황 ', ' colspan=9')}</tr><tr>${['Foup ID', 'Slot', 'Lot ID', '담당자', '공정 STEP', '목적', 'Recipe', '특이사항', 'CD 값(nm)'].map(h => td(h)).join('')}</tr>`;
  rows.forEach((r, i) => { const first = !i || rows[i - 1][0] !== r[0], span = rows.filter(x => x[0] === r[0]).length; html += `<tr>${first ? td(r[0], ` rowspan=${span}`) : ''}${r.slice(1).map(v => td(v)).join('')}</tr>`; });
  return html + '</table>';
})();
