// node paste.test.js  — 팀마다 다른 표 모양에서 paste.js가 지켜야 할 것
const assert = require('node:assert/strict');
const { parseTSV, expand, findHeader, mapColumns, readSlot, readRows, judge, gaps, ungrid, slotOrder } = require('./paste.js');
const none = () => undefined;
const read = (rows, now = none) => { const h = findHeader(rows), m = mapColumns(rows, h); const r = readRows(rows, h, m); judge(r.rows, now); return { ...r, h, m }; };

// 칸 안의 줄바꿈과 따옴표, 닫히지 않은 따옴표
assert.deepEqual(parseTSV('a\t"줄1\n줄2 ""강조"""\tb\r\n12"\tc\t\r\n'), [['a', '줄1\n줄2 "강조"', 'b'], ['12"', 'c', '']]);

// 세로 병합은 채우고 가로 병합은 번지지 않음. 병합 때문에 밀린 칸도 제자리
const e = expand([[{ text: '제목', cs: 3 }], [{ text: 'ENG10234', rs: 2 }, { text: '1' }, { text: 'A' }], [{ text: '2' }, { text: 'B' }]]);
assert.deepEqual(e.rows, [['제목', '', ''], ['ENG10234', '1', 'A'], ['ENG10234', '2', 'B']]); assert.equal(e.filled, 1);

// SLOT 표기
assert.deepEqual(['3', '03', '#3', '3번', 'S25', '0', '26', '1~5', '', '-3', '3층', '1월 2일'].map(readSlot), [3, 3, 3, 3, 25, null, null, null, null, null, null, null]);

// 제목 줄이 위에 있고, FOUP은 첫 줄에만, 모르는 열은 새 열, 빈 SLOT은 건너뜀
let r = read(parseTSV('1파트 WAFER 현황\t\t\t\t\nFoup ID\tSlot\tLot ID\t공정 STEP\tCD 값\nCOM10234\t1\tLOT-A1\tS120\t0012\n\t2\tLOT-A2\tS130\t\n\t3\t\t\t'));
assert.equal(r.h, 1); assert.deepEqual(r.m.map(m => m.to), ['foup', 'slot', 'lot', 'step', 'new']);
assert.deepEqual(r.rows.map(x => [x.foup, x.slot, x.lot, x.state]), [['COM10234', 1, 'LOT-A1', 'new'], ['COM10234', 2, 'LOT-A2', 'new']]);
assert.equal(r.rows[0].extra['CD 값'], '0012');          // 앞의 0이 남음
assert.equal(r.empty, 1); assert.equal(r.carried, 1);

// FOUP이 열이 아니라 블록 제목인 표
r = read(parseTSV('Slot\tLot\t담당자\nENG10234 (김하늘)\t\t\n1\tLOT-B1\t김하늘\nSlot\tLot\t담당자\nCOM20871\t\t\n1\tLOT-C1\t이도윤'));
assert.deepEqual(r.rows.map(x => [x.foup, x.lot]), [['ENG10234', 'LOT-B1'], ['COM20871', 'LOT-C1']]);

// 이미 있는 자리: 같음, 바뀜, 겹침. 빈 칸은 지우지 않음. 같은 표 안의 중복과 틀린 SLOT
const db = { 'ENG10234/1': { lot: 'L1', owner: '김하늘', f: { step: 'S1' } }, 'ENG10234/2': { lot: 'L2', owner: '김하늘', f: { step: 'S1' } }, 'ENG10234/3': { lot: 'L3', owner: '', f: {} } };
r = read(parseTSV('FOUP\tSLOT\tLOT\tSTEP\nENG10234\t1\tL1\t\nENG10234\t2\tL2\tS2\nENG10234\t3\tX9\tS1\nENG10234\t3\tX8\tS1\nENG10234\t99\tL5\tS1'), (f, s) => db[f + '/' + s]);
assert.deepEqual(r.rows.map(x => x.state), ['same', 'diff', 'bad', 'bad', 'bad']);

// 값이 있는 열은 조용히 버리지 않음: 이름이 같은 새 열, 이름이 빈 열
r = read(parseTSV('FOUP\tSLOT\tLOT\tCD\tCD\t\nCOM12345\t1\tL1\t1\t2\t3'));
assert.deepEqual(r.rows[0].extra, { CD: '1', 'CD (2)': '2', '6번째 열': '3' });

// FOUP 칸에 이름이 붙은 표, 가운데에 메모 줄이 낀 표
r = read(parseTSV('FOUP\tSLOT\tLOT\ncom12345 (홍길동)\t1\tL1\n* 폐기 예정\t\t\n\t2\tL2'));
assert.deepEqual(r.rows.map(x => [x.foup, x.slot, x.state]), [['COM12345', 1, 'new'], ['COM12345', 2, 'new']]);

r = read(parseTSV('FOUP\tSLOT\tLOT\nENG10234\t3\tX9'), (f, s) => db[f + '/' + s]); assert.equal(r.rows[0].state, 'clash');

// 조용히 틀린 값이 되면 안 되는 것(Codex 검토 2026-12-24): FOUP이 둘, Lot 칸의 FOUP 모양 값, 표가 둘
r = read(parseTSV('FOUP\tSLOT\tLOT\nENG12345 / COM12345\t2\tB')); assert.equal(r.rows[0].state, 'bad');
r = read(parseTSV('FOUP\tSLOT\tLOT\nENG12345\t1\tA\n\t\tCOM99999\n\t2\tB'));
assert.deepEqual(r.rows.map(x => [x.foup, x.slot, x.state]), [['ENG12345', 1, 'new'], ['ENG12345', null, 'bad'], ['ENG12345', 2, 'new']]);
r = read(parseTSV('FOUP\tSLOT\tLOT\t\nENG12345\t1\tA\t\nFOUP\tSLOT\tRECIPE\t담당자\nENG12345\t2\tRCP1\t김하늘'));
assert.equal(r.h, 0); assert.deepEqual(r.rows.map(x => x.state), ['new', 'bad', 'bad']);

// 글자만 들어온 표(DRM): 병합이 빈 칸으로 옴. 켜기 전에는 채우지 않고, 켜면 같은 FOUP 안에서만 채움
const merged = parseTSV('FOUP\tSLOT\tLOT\t담당자\tSTEP\nENG12345\t1\tL1\t김하늘\tS1\n\t2\t\t\tS2\n\t3\t\t\t\nCOM12345\t1\t\t이도윤\tS5');
const mh = findHeader(merged), mm = mapColumns(merged, mh), pick = x => [x.foup, x.slot, x.lot, x.owner, x.f.step ?? ''];
r = readRows(merged, mh, mm); assert.deepEqual(r.rows.map(pick), [['ENG12345', 1, 'L1', '김하늘', 'S1'], ['ENG12345', 2, '', '', 'S2'], ['COM12345', 1, '', '이도윤', 'S5']]); assert.equal(r.empty, 1);
assert.deepEqual(mm.map((_, c) => gaps(merged, mh, c)), [2, 0, 3, 2, 1]);
mm[2].fill = mm[3].fill = true;
r = readRows(merged, mh, mm); assert.deepEqual(r.rows.map(pick), [['ENG12345', 1, 'L1', '김하늘', 'S1'], ['ENG12345', 2, 'L1', '김하늘', 'S2'], ['COM12345', 1, '', '이도윤', 'S5']]); assert.deepEqual(r.rows[1].pour, ['lot', 'owner']);
r = readRows(merged, mh, mm, true); assert.deepEqual(pick(r.rows[2]), ['ENG12345', 3, 'L1', '김하늘', 'S2']); assert.equal(r.empty, 0);

// 공정 FOUP은 대상이 아님. 넣지 않되 알아보아야 함: 못 알아보면 그 아래 줄이 윗쪽 엔지니어 FOUP의 것이 됨
const st = t => read(parseTSV(t)).rows.map(x => [x.foup, x.slot, x.state]);
assert.deepEqual(st('FOUP\tSLOT\tLOT\nENG12345\t1\tL1\ndev-a017\t1\tL2\n\t2\tL3\n폐기예정\t3\tL4'), [['ENG12345', 1, 'new'], ['DEV-A017', 1, 'skip'], ['DEV-A017', 2, 'skip'], ['폐기예정', 3, 'bad']]);
assert.deepEqual(st('ENG12345\nSLOT\tLOT\n1\tL1\nDEV-A017\n2\tL2\nCOM12345\n3\tL3'), [['ENG12345', 1, 'new'], ['DEV-A017', 2, 'skip'], ['COM12345', 3, 'new']]);
assert.deepEqual(st('ENG12345\nSLOT\tLOT\nSLOT1\tL1\nSLOT12\nSLOT13\tL3'), [['ENG12345', 1, 'new'], ['ENG12345', 13, 'new']]);   // SLOT 번호만 있는 줄은 제목이 아님

// 제목 줄이 없는 표: 짐작하지 않고 사람이 맞춤
assert.equal(findHeader(parseTSV('ENG10234\t1\tL1\nENG10234\t2\tL2')), -1);

// FOUP이 가로로 늘어선 표: 세로로 펴서 같은 길로 읽음
const grid = (t, saved = {}) => { const g = ungrid(parseTSV(t), saved); if (!g) return null; const m = mapColumns(g.rows, 0, saved), x = readRows(g.rows, 0, m); judge(x.rows, none); return { ...x, g, m, got: x.rows.map(y => [y.foup, y.slot, y.lot || Object.values(y.extra)[0] || '', y.owner, y.state]) }; };
let g = grid('1파트 현황\t\t\t\nSLOT\tENG12345\tCOM12345 (홍길동)\tDEV-A017\n25\tL1\t\tL9\n24\tL2\tL3\t');
assert.deepEqual(g.m.map(m => m.to), ['foup', 'slot', 'new']);          // 칸의 값이 Lot인지 앱은 모름. 사람이 고름
assert.deepEqual(g.got, [['ENG12345', 25, 'L1', '', 'new'], ['ENG12345', 24, 'L2', '', 'new'], ['COM12345', 24, 'L3', '', 'new'], ['DEV-A017', 25, 'L9', '', 'skip']]);
assert.equal(g.empty, 2); assert.equal(g.g.above, 1); assert.equal(g.g.foups, 3); assert.equal(slotOrder(g.rows), 'desc');
g = grid('SLOT\tENG12345\tCOM12345\n1\tL1\tL2\n2\tL3\tL4', { '칸에적힌값': 'lot' }); assert.equal(g.m[2].to, 'lot'); assert.equal(g.rows[3].lot, 'L4'); assert.equal(slotOrder(g.rows), 'asc');
// FOUP 아래에 열이 여럿, SLOT 열은 하나이거나 FOUP마다 있음. 제목이 SLOT 열 위에 있어도, 옆에 있어도 제 SLOT을 씀
g = grid('\tENG12345\t\tCOM12345\t\nSLOT\tLot\t담당자\tLot\t담당자\n1\tL1\t김하늘\tL2\t이도윤'); assert.equal(g, null);      // SLOT이 한 줄뿐이면 격자라고 보지 않음
const two = [['ENG12345', 1, 'L1', '김', 'new'], ['ENG12345', 2, 'L3', '김', 'new'], ['COM12345', 1, 'L2', '이', 'new'], ['COM12345', 2, 'L4', '이', 'new']], swap = [two[0], two[1], two[3], two[2]];
assert.deepEqual(grid('\tENG12345\t\tCOM12345\t\nSLOT\tLot\t담당자\tLot\t담당자\n1\tL1\t김\tL2\t이\n2\tL3\t김\tL4\t이').got, two);
assert.deepEqual(grid('ENG12345\t\t\tCOM12345\t\t\nSLOT\tLot\t담당자\tSLOT\tLot\t담당자\n1\tL1\t김\t2\tL4\t이\n2\tL3\t김\t1\tL2\t이').got, swap);
assert.deepEqual(grid('\tENG12345\t\t\tCOM12345\t\nSLOT\tLot\t담당자\tSLOT\tLot\t담당자\n1\tL1\t김\t2\tL4\t이\n2\tL3\t김\t1\tL2\t이').got, swap);
assert.deepEqual(grid('SLOT\tENG12345\tSLOT\tCOM12345\n1\tL1\t2\tL4\n2\tL3\t1\tL2').got.map(x => x.slice(0, 3)), swap.map(x => x.slice(0, 3)));
// 아래로 이어진 둘째 단. 값으로 적힌 FOUP 코드는 새 단이 아님. FOUP이 아닌 제목의 값을 옆 FOUP에 붙이지 않음
assert.deepEqual(grid('SLOT\tENG12345\tCOM12345\n1\tL1\tL2\n2\tL3\tL4\nSLOT\tENG20001\t\n1\tL5\t\n2\tL6\t').got.slice(4).map(x => x.slice(0, 3)), [['ENG20001', 1, 'L5'], ['ENG20001', 2, 'L6']]);
assert.deepEqual(grid('SLOT\tENG12345\tCOM12345\n1\tL1\tL2\n\tCOM99999\t\n2\tL3\tL4').got.map(x => [x[0], x[1], x[4]]), [['ENG12345', 1, 'new'], ['ENG12345', null, 'bad'], ['ENG12345', 2, 'new'], ['COM12345', 1, 'new'], ['COM12345', 2, 'new']]);
assert.deepEqual(grid('SLOT\tENG12345\tCOM12345\t비고\n1\tL1\tL2\t급함\n2\tL3\tL4\t').got.at(-1), ['비고', 1, '급함', '', 'bad']);
// 세로 표는 격자로 보지 않음. FOUP이 두 열에 있어도, 제목 줄이 없어도
['FOUP\tSLOT\tLOT\t이전 FOUP\nENG12345\t1\tL1\tCOM12345\nENG12345\t2\tL2\tCOM12345', 'ENG12345\t1\tL1\tCOM12345\nENG12345\t2\tL2\tCOM12345', '1\tENG12345\tCOM12345\n2\tENG12345\tCOM12345', 'Slot\tLot\t담당자\nENG10234\t\t\n1\tL1\t김\n2\tL2\t김'].forEach(t => assert.equal(ungrid(parseTSV(t)), null));
console.log('paste.js 확인 통과');
