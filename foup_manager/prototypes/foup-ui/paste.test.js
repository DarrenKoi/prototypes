// node paste.test.js  — 팀마다 다른 표 모양에서 paste.js가 지켜야 할 것
const assert = require('node:assert/strict');
const { parseTSV, expand, findHeader, mapColumns, readSlot, readRows, judge } = require('./paste.js');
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

// 제목 줄이 없는 표: 짐작하지 않고 사람이 맞춤
assert.equal(findHeader(parseTSV('ENG10234\t1\tL1\nENG10234\t2\tL2')), -1);
console.log('paste.js 확인 통과');
