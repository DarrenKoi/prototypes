/*
  PROTOTYPE (버릴 코드). 수정 탭의 "명단 붙여 넣기". 아직 사용자가 정하지 않은 `제안`입니다.
  답하려는 질문: docs/param-cleanup/tickets/09-screen-prototype.md
  붙여 넣기와 기준 장비 → 점검(걸린 이유별 목록) → 삭제 → 횡전개.
  1-two-pane.html의 paramsOf, snags, chip, find 등을 부릅니다. core.js 다음, 화면 스크립트 앞에 싣습니다.
*/
const L = S.list = { on: false, text: '', step: 1, items: null, read: 0, view: null, cur: null, src: [], fab: 'FAB-A', to: new Set(), seen: null, over: new Set(), pause: false, log: [], id: null, copied: false, reply: null, sent: false };
const inList = () => S.view === 'edit' && L.on, srcId = () => inList() ? '' : S.src;
{ let copy = S.targets; Object.defineProperty(S, 'targets', { get: () => inList() ? L.to : copy, set(v) { inList() ? L.to = v : copy = v; } }); }   // 복사 탭에서 고른 대상과 섞이지 않게

// ---------- 붙여 넣은 글자 읽기: recipe 이름, 파라미터, 삭제 여부(O/X) ----------
const lsMark = s => /^[oO○◯]$/.test(s) ? 'O' : /^[xX×]$/.test(s) ? 'X' : '?';      // O와 X가 아니면 지우지 않고 묻는다
function lsRows(text) {
  const rows = [], once = new Set(); let twice = 0, bad = 0;
  for (const s of text.split(/\r?\n/)) {
    const [recipe = '', param = '', mark = ''] = s.split(/[\t,|]/).map(x => x.trim());
    if (!recipe && !param && !mark) continue;
    if (/^파라미터/.test(param) || /삭제/.test(mark)) continue;                        // 제목 줄
    if (!recipe || !param) { bad++; continue; }
    const m = lsMark(mark), key = `${recipe}|${param}|${m}`.toLowerCase();
    if (once.has(key)) twice++; else { once.add(key); rows.push({ recipe, param, mark: m }); }
  }
  return { text, rows, twice, bad, by: [...Map.groupBy(rows, r => r.recipe.toLowerCase()).values()], n: k => rows.filter(r => r.mark === k).length };
}
let lsMemo = {};
const lsParse = () => lsMemo.text === L.text ? lsMemo : lsMemo = lsRows(L.text);

// ---------- 점검: recipe 하나가 항목 하나. 질문이 하나라도 있으면 그 recipe는 통째로 기다린다(두 번 고치면 버전도 횡전개도 두 번) ----------
const LSWHY = { dup: '같은 이름이 여럿', mark: '삭제 여부를 알 수 없음', gone: 'idp에 없는 파라미터', many: '같은 이름의 recipe가 여럿' };
const lsParams = r => { const l = paramsOf('', r); if (hash('d' + r.p) % 45 === 0) l.find(p => p.name === 'TOP_L').name = 'TOP_LWR'; return l; };   // 시안: 이름이 겹치는 idp를 섞는다
function lsJudge(it) {
  Object.assign(it, { q: [], mark: new Map(), del: new Set(), auto: {}, st: 'hold', why: '' });
  const hits = RECIPES.filter(r => r.idp.toLowerCase() === it.name.toLowerCase()), r = hits.length > 1 ? hits.find(r => r.p === it.pickP) : hits[0];
  if (!hits.length) return Object.assign(it, { st: 'skip', why: '고른 기준 장비에 없는 recipe입니다' });
  if (!r) { it.q.push({ k: 'many', hits }); return it; }
  if (it.r !== r) Object.assign(it, { r, have: TOOLS.filter(t => !DOWN.has(t.id)).map(t => ({ t: t.id, ver: verOf(t.id, r) })).filter(x => x.ver) });
  const base = L.src.map(t => it.have.find(x => x.t === t)).find(Boolean);                // 고른 순서대로 찾는다. 없으면 묻지 않고 뺀다
  if (!base) return Object.assign(it, { src: null, ps: null, st: 'skip', why: '고른 기준 장비에 없는 recipe입니다' });
  Object.assign(it, { src: base.t, ver: base.ver, ps: lsParams(r) });
  for (const ws of Map.groupBy(it.rows, w => w.param.toLowerCase()).values()) {
    const w = ws[0].param, a = it.ans[w] || {}, l = it.ps.filter(p => p.name.toLowerCase() === (a.as || w).toLowerCase()), ms = new Set(ws.map(x => x.mark)), m = a.mark || (ms.size === 1 ? ws[0].mark : '?');
    if (a.drop) continue;
    if (!l.length) { if (m !== 'X') it.q.push({ k: 'gone', w }); continue; }
    if (l.length > 1 && m !== 'X' && !a.rows) it.q.push({ k: 'dup', w, l });
    else if (m === '?' && !a.rows) it.q.push({ k: 'mark', w, l, both: ms.size > 1 });
    l.forEach(p => it.mark.set(p.row, a.rows ? (a.rows.includes(p.row) ? 'O' : 'X') : l.length > 1 && m !== 'X' ? '?' : m));
  }
  it.ps.forEach(p => it.mark.get(p.row) === 'O' && it.del.add(p.row));
  // 묻지 않고 보존한다(사용자). Dummy와 Align, 상대 이동으로 이어진 것은 늘 유지하고, 수식과 수식이 쓰는 파라미터는 수식이 함께 O여도 지우지 않는다
  it.ps.forEach(p => { const k = lockKey(it.ps, p) || (p.f ? 'form' : ''); if (k && it.del.delete(p.row)) it.auto[p.row] = k; });
  // son이 남는 mother. 수식 때문에 남긴 son도 mother를 붙들므로 수식을 본 다음에 본다
  for (let l; (l = snags(it)).length;) l.forEach(({ p }) => { it.del.delete(p.row); it.auto[p.row] = 'son'; });
  if (it.q.length) return it;
  it.st = it.del.size && it.del.size < it.ps.length ? 'ready' : 'skip';
  if (it.st === 'skip') it.why = it.del.size ? '파라미터가 하나도 남지 않습니다' : '지울 파라미터가 없습니다';
  return it;
}
const lsOf = p => `<b class="mono">${pname(p)}</b>`;
const lsNear = (it, w) => { const same = n => { let i = 0; while (i < n.length && n[i]?.toLowerCase() === w[i]?.toLowerCase()) i++; return i; }; return it.ps.filter(p => p.name && same(p.name) >= 4).sort((a, b) => same(b.name) - same(a.name)).slice(0, 2); };
// 질문 하나의 문장과 답. bulk가 있는 답만 같은 이유에 한꺼번에 적용한다: 덜 지우는 답. 더 지우는 답은 하나씩
function lsAsk(it, q = it.q[0]) {
  const say = (w, o) => () => { it.ans[w] = o; };
  if (q.k === 'many') return { text: `<b class="mono">${it.name}</b> recipe가 ${q.hits.length}곳에 있습니다. 명단에는 class가 없습니다. 어느 것입니까?`, opts: q.hits.map(r => ({ t: `${r.cls} · ${r.idw}`, go() { it.pickP = r.p; } })) };
  if (q.k === 'gone') return { text: `이 idp에 없는 파라미터입니다: <b class="mono">${esc(q.w)}</b>. 이미 지웠거나 이름이 다를 수 있습니다.`, opts: [{ t: '빼고 진행', bulk: '빼고 진행', go: say(q.w, { drop: true }) }, ...lsNear(it, q.w).map(p => ({ t: `${p.name}로 보고 지우기`, go: say(q.w, { as: p.name }) }))] };
  if (q.k === 'mark') return { text: `<b class="mono">${esc(q.w)}</b>의 삭제 여부가 ${q.both ? 'O와 X 둘 다 적혀 있습니다' : 'O도 X도 아닙니다'}.`, opts: [{ t: '남기기', bulk: '남기기', go: say(q.w, { mark: 'X' }) }, { t: '지우기', go: say(q.w, { mark: 'O' }) }] };
  return { text: `이름이 <b class="mono">${esc(q.w)}</b>인 파라미터가 ${q.l.length}개입니다. 지울 것을 고르십시오.`, opts: [{ t: '모두 남기기', go: say(q.w, { rows: [] }) }, ...q.l.map(p => ({ t: `P_No ${p.row}만 지우기`, go: say(q.w, { rows: [p.row] }) })), { t: '모두 지우기', go: say(q.w, { rows: q.l.map(p => p.row) }) }] };
}
const lsKept = (it, k) => (it.ps || []).filter(p => k ? it.auto[p.row] === k : it.auto[p.row]);
const lsKeptN = k => sum(L.items, i => lsKept(i, k).length);
const lsHeld = () => (L.items || []).filter(i => i.st === 'hold');
const lsTodo = () => lsHeld().filter(i => !i.out);                                      // 앱에서 답하는 사람은 CD-SEM 엔지니어다. out은 명단을 준 사람에게 물어보기로 한 것(사용자)
const lsAsked = it => it.q.filter(q => q.w).map(q => ({ ...q, mark: it.rows.filter(w => w.param === q.w).map(w => w.mark).filter(m => m !== '?').join('/') }));
const lsPlain = it => lsAsked(it).map(q => [it.name, q.w, q.mark, lsAsk(it, q).text.replace(/<[^>]+>/g, '')].join('\t'));
function lsCopy(text) { const t = Object.assign(document.createElement('textarea'), { value: text }); document.body.append(t); t.select(); const ok = document.execCommand('copy'); t.remove(); return ok; }   // execCommand는 HTTPS가 아니어도 된다
const LSSETS = [{ name: 'idp 백업 장비', tools: ['ACD01', 'BCD02'] }];                     // 지어낸 묶음. 대상 프리셋(D8)처럼 팀이 함께 쓴다
const LSKEPT = { rel: '상대 이동으로 이어짐', son: '같은 이미지를 쓰는 son이 남음', calc: '수식이 이 값을 씀', form: '수식으로 계산하는 파라미터', keep: '늘 유지하는 파라미터' };   // 명단에는 O(삭제)인데 앱이 묻지 않고 보존한 이유. 반드시 알린다(사용자)
const LSVIEW = { out: '명단 준 사람에게 확인', ready: '바로 가능', said: '답한 것', skip: '지우지 않음' };
const lsIn = v => (L.items || []).filter(i => v === 'ready' ? i.st === 'ready' && !i.said : v === 'said' ? i.st === 'ready' && i.said : v === 'skip' ? i.st === 'skip' : v === 'out' ? i.st === 'hold' && i.out : LSKEPT[v] ? Object.values(i.auto).includes(v) : i.st === 'hold' && !i.out && i.q[0].k === v);
const lsView = () => L.view && lsIn(L.view).length ? L.view : [...Object.keys(LSWHY), ...Object.keys(LSKEPT), ...Object.keys(LSVIEW)].find(v => lsIn(v).length);
const lsDels = l => sum(l, i => i.del.size), lsWait = () => L.items.filter(i => i.st === 'ready' && !i.go);

// ---------- 삭제와 횡전개를 흉내 낸다 ----------
// 견주는 것은 기준 장비의 "지우기 전" 버전(번호와 만든 시각)이다. 지운 뒤의 번호는 하나 올라가 다른 장비와 우연히 같아질 수 있다
const lsDest = i => i.have.filter(x => x.t !== i.src && L.to.has(x.t)), lsKey = () => [...L.to].sort().join();
const lsOwn = i => lsDest(i).filter(x => x.ver.v > i.ver.v || (x.ver.v === i.ver.v && x.ver.at !== i.ver.at)), lsOld = i => lsDest(i).filter(x => x.ver.v < i.ver.v);
const lsTo = i => i.sent ?? lsDest(i).length - lsOwn(i).filter(x => !L.over.has(x.t)).length;   // 새 버전인 곳은 엔지니어가 승인한 장비만 덮는다(사용자)
setInterval(() => {
  if (L.read) { L.read = Math.min(L.items.length, L.read + Math.ceil(L.items.length / 8)); if (L.read === L.items.length) { L.read = 0; L.step = 2; } return render(); }
  if (!L.items || L.pause) return;
  const q = L.items.filter(i => i.go === 'wait'), roll = L.items.filter(i => i.roll === 'wait');
  if (q.length) q.slice(0, Math.ceil(L.items.length / 40)).forEach(i => { i.go = hash('c' + i.name) % 120 === 0 ? 'changed' : 'done'; L.log.unshift(i); });
  else if (roll.length) roll.slice(0, Math.ceil(L.items.length / 40)).forEach(i => { i.roll = 'done'; });
  else return;
  render();
}, 350);

Object.assign(ACT, {
  lson(v) { L.on = v === '1'; }, lsstep(n) { L.step = +n; scrollTo(0, 0); }, lstext(v) { L.text = v; },
  lsclear() { Object.assign(L, { text: '', step: 1, items: null, view: null, cur: null, to: new Set(), seen: null, over: new Set(), pause: false, log: [], id: null, copied: false, reply: null, sent: false }); },
  lssample() {                                                                       // recipe 수백 개, 열에 하나쯤은 걸리게
    const twin = r => RECIPES.filter(x => x.idp === r.idp).length > 1, rs = RECIPES.filter(r => /^(DRAM|NAND|LOGIC_A)/.test(r.cls) && (!twin(r) || r.cls === 'DRAM_1A'));
    const rows = rs.flatMap(r => {
      const ps = lsParams(r), odd = hash('k' + r.p) % 40, last = ps.filter(p => p.mother && ps.some(x => x.region === p.region && !x.mother)).at(-1);
      return ps.filter(p => p.name).map(p => {
        const safe = p.region && !p.mother && p.name !== 'TOP_SP';                  // 이름 없는 수식이 쓴다
        const o = (safe && (p.name === 'TOP_LWR' || hash(p.name + r.p + 'o') % 3 === 0) && p.region !== (odd < 2 ? last.region : 0)) || (odd < 2 && p === last) || (odd > 1 && odd < 4 && p.name === 'TOP_SP') || (odd === 6 && !!p.f) || (fixed(p) && hash('z' + r.p) % 4 === 0) || (relTo(ps, p).length > 0 && hash('y' + p.name + r.p) % 3 === 0);
        return [r.idp, odd === 5 && p.name === 'TOP_LWR' ? p.name + '2' : p.name, odd === 4 && p.name === 'TOP_LWR' ? '' : o ? 'O' : 'X'].join('\t');
      });
    });
    L.text = ['recipe 이름\t파라미터\t삭제 여부', ...rows, 'GATE_CD_OLD_001\tTOP_CD\tO', 'ACT_CD_TEST_77\tMID_SP\tO'].join('\n');
  },
  lsfab(f) { L.fab = f; }, lssrc(t) { L.src = L.src.includes(t) ? L.src.filter(x => x !== t) : [...L.src, t]; }, lsset(i) { L.src = [...LSSETS[i].tools]; L.fab = tool(L.src[0]).fab; },
  lscheck() { L.items = lsParse().by.map((rows, k) => lsJudge({ k, name: rows[0].recipe, rows, ans: {} })); L.read = 1; L.view = null; },
  lskept() { L.step = 2; ACT.lsview(Object.keys(LSKEPT).find(lsKeptN)); },
  lsview(v) { L.view = v; L.cur = null; delete S.find.lsr; }, lscur(k) { L.cur = +k; },
  lsans(k, i) { const it = L.items[k], v = lsView(); lsAsk(it).opts[i].go(); it.said = true; it.out = false; lsJudge(it); L.view = v; },
  lsout(k) { L.items[k].out = true; L.sent = false; }, lsoutall(k) { lsIn(k).forEach(i => { i.out = true; }); L.sent = false; }, lsback(k) { const it = L.items[k]; it.out = false; L.view = it.q[0].k; L.cur = it.k; },
  lssend() { L.sent = lsCopy(['recipe 이름\t파라미터\t삭제 여부\t확인할 것', ...lsIn('out').flatMap(lsPlain)].join('\n')); },
  lsreply(v) { L.reply = v; }, lsreplyon() { L.reply = L.reply === null ? '' : null; },
  lsapply() {                                                                       // 온 답으로 물어본 줄만 바꾼다. 답이 모자라면 나머지는 다시 답할 것으로 돌아온다
    const by = Map.groupBy(lsRows(L.reply).rows, r => r.recipe.toLowerCase());
    lsIn('out').forEach(it => {
      const ws = by.get(it.name.toLowerCase()); if (!ws) return;
      const asked = lsAsked(it).map(q => q.w.toLowerCase()), gone = new Set([...ws.map(w => w.param.toLowerCase()), ...(ws.length >= asked.length ? asked : [])]);
      it.rows = [...it.rows.filter(w => !gone.has(w.param.toLowerCase())), ...ws]; Object.keys(it.ans).forEach(k => gone.has(k.toLowerCase()) && delete it.ans[k]);
      it.out = false; it.said = true; lsJudge(it);
    });
    L.reply = null;
  },
  lsbulk(k) { lsIn(k).forEach(it => { let o; while (it.q.length && it.q[0].k === k && (o = lsAsk(it).opts.find(o => o.bulk))) { o.go(); lsJudge(it); } it.said = true; }); },
  lsredo(k) { const it = L.items[k]; Object.assign(it, { ans: {}, said: false, out: false, pickP: null }); lsJudge(it); if (it.st === 'hold') { L.view = it.q[0].k; L.cur = it.k; } },
  lsask() { dlg.showModal(); },
  lsgo() { dlg.close(); L.id ??= seq++; lsWait().forEach(i => { i.go = 'wait'; }); L.step = 3; scrollTo(0, 0); },
  lspause() { L.pause = !L.pause; }, lsread() { L.seen = lsKey(); L.over.clear(); read(900); },
  lsover(t) { L.over.has(t) ? L.over.delete(t) : L.over.add(t); }, lsoverall(ts) { const l = ts.split(','), all = l.every(t => L.over.has(t)); l.forEach(t => all ? L.over.delete(t) : L.over.add(t)); },
  lsroll() { L.items.forEach(i => { if (i.go === 'done' && !i.roll) { i.sent = lsTo(i); i.roll = 'wait'; } }); },
  lsopen() { S.view = 'edit'; L.on = true; },
  lscopy() {                                                                        // 받은 명단에 결과 열 하나를 붙인다
    const res = (it, w) => it.st === 'hold' ? (it.out ? '명단 준 사람에게 확인 중' : '답을 기다림') : lsKept(it).filter(p => p.name.toLowerCase() === w.param.toLowerCase()).map(p => `삭제 안 함: ${LSKEPT[it.auto[p.row]]}`)[0] || (it.st === 'skip' && (w.mark === 'X' ? '남김' : it.why)) || (it.ans[w.param]?.drop ? 'idp에 없음' : !it.ps.some(p => p.name.toLowerCase() === (it.ans[w.param]?.as || w.param).toLowerCase() && it.del.has(p.row)) ? '남김' : it.go === 'changed' ? '쓰지 않음: 점검 뒤에 바뀜' : it.roll === 'done' ? `삭제, ${lsTo(it) + 1}대` : it.go === 'done' ? `삭제, ${it.src}만` : '삭제 전');
    L.copied = lsCopy(['recipe 이름\t파라미터\t삭제 여부\t결과', ...L.items.flatMap(it => it.rows.map(w => [w.recipe, w.param, w.mark === '?' ? '' : w.mark, res(it, w)].join('\t')))].join('\n'));
  }
});

// ---------- 그리기 ----------
const lsMode = () => `<div class="head">${tabs('지울 파라미터', [['lson|0', !L.on, '직접 고르기'], ['lson|1', L.on, '명단 붙여 넣기']])}${L.on ? lsSteps() : editSteps()}</div>`;
const lsSteps = () => `<div class="steps" role="tablist" aria-label="단계">${['붙여 넣기', '점검', '삭제', '횡전개'].map((t, i) => pill(`lsstep|${i + 1}`, L.step === i + 1, `<span class="mono">${i + 1}</span> ${t}`, [false, !L.items || L.read, !L.items?.some(x => x.go), !L.items?.some(x => x.go === 'done') || L.items.some(x => x.go === 'wait')][i])).join(icon('chevron-right'))}</div>`;
const lsTally = l => `<div class="tally">${l.map(([n, t]) => `<div><b>${fmtN(n)}</b><span>${t}</span></div>`).join('')}</div>`;
function lsPaste() {
  const P = lsParse(), locked = !!L.id, warn = [[P.n('?'), '삭제 여부가 O도 X도 아닌 줄', '점검에서 묻습니다'], [P.bad, 'recipe나 파라미터가 빈 줄', '점검에서 빠집니다'], [P.twice, '똑같이 겹친 줄', '한 번만 셌습니다']].filter(x => x[0]);
  return `<section class="dashboard-surface pane" aria-label="명단"><header><h2 class="sk-heading">삭제 명단</h2><span class="sk-meta">엑셀에서 recipe 이름, 파라미터, 삭제 여부 세 열을 복사해 붙여 넣으십시오</span><span class="end">${L.text ? btn(locked ? '새 명단' : '비우기', 'lsclear', { cls: 'sm' }) : ''}</span></header>
    <div class="lspaste"><textarea class="sk-input mono" data-in="lstext" spellcheck="false" ${locked ? 'readonly' : ''} placeholder="recipeA&#9;parameter1&#9;O&#10;recipeA&#9;parameter2&#9;X&#10;recipeB&#9;parameter1&#9;O" aria-label="삭제 명단">${esc(L.text)}</textarea>
    <div>${!P.rows.length ? empty('붙여 넣으면 recipe별로 묶어 보여 줍니다.', 'O는 삭제, X는 남김입니다.') : `${lsTally([[P.rows.length + P.twice + P.bad, '읽은 줄'], [P.by.length, 'recipe'], [P.n('O'), '삭제(O)'], [P.n('X'), '남김(X)']])}
      ${warn.map(([n, t, d]) => `<div class="hint">${icon('triangle-alert')}<span><b>${t} ${n}개</b> ${d}.</span></div>`).join('')}
      <table class="sk-table lsprev"><thead><tr><th>recipe</th><th>삭제(O)</th><th>남김(X)</th></tr></thead><tbody>${P.by.slice(0, 9).map(ws => { const l = k => ws.filter(w => w.mark === k); return `<tr data-k="${esc(ws[0].recipe)}"><td class="mono">${esc(ws[0].recipe)}</td><td class="mono">${l('O').map(w => esc(w.param)).join(', ')}</td><td>${l('X').length}개</td></tr>`; }).join('')}</tbody></table>${P.by.length > 9 ? `<p class="sk-meta">외 recipe ${P.by.length - 9}개</p>` : ''}`}</div></div></section>
  <section class="dashboard-surface pane" aria-label="기준 장비"><header><h2 class="sk-heading">기준 장비</h2>${L.src.map((t, i) => `<span class="pill"><span class="mono">${i + 1}. ${t}</span>${locked ? '' : `<button type="button" data-do="lssrc|${t}" aria-label="${t} 빼기">${icon('x')}</button>`}</span>`).join('')}<span class="sk-meta">${L.src.length > 1 ? '앞의 장비에 없는 recipe는 다음 장비에서 찾습니다' : '이 장비의 idp에서 먼저 지우고 횡전개합니다. 여러 대를 고를 수 있습니다'}</span></header>
    ${locked ? '' : `<div class="line"><span class="sk-label">묶음</span><div class="chips">${LSSETS.map((x, i) => chip(`lsset|${i}`, x.tools.join() === L.src.join(), `${x.name} <small>${x.tools.join(', ')}</small>`)).join('')}</div></div>
    <div class="line"><span class="sk-label">팹</span><div class="chips">${FABS.map(f => chip(`lsfab|${f}`, f === L.fab, `${f} <small>${TOOLS.filter(t => t.fab === f).length}대</small>`, 'ink')).join('')}</div></div>
    <div class="line"><span class="sk-label">장비</span><div class="many">${MODELS.map(m => `<div data-k="${m}"><span class="sk-meta mono">${m}</span>${TOOLS.filter(t => t.fab === L.fab && t.model === m).map(t => chip(`lssrc|${t.id}`, L.src.includes(t.id), t.id, 'mono')).join('')}</div>`).join('')}</div></div>`}</section>
  <div class="dashboard-surface act"><span class="sk-meta">${L.read ? '' : '점검은 장비에서 읽기만 합니다. 장비의 파일은 바뀌지 않습니다.'}</span><span class="end">${L.read ? spin(`장비에서 읽는 중 ${fmtN(L.read)}/${fmtN(L.items.length)}`) : btn(!P.rows.length ? '명단을 붙여 넣으십시오' : !L.src.length ? '기준 장비를 고르십시오' : L.items ? '다시 점검' : '점검 시작', 'lscheck', { cls: 'sk-btn--primary', dis: !P.rows.length || !L.src.length || locked })}</span></div>`;
}
const LSM = { O: '<b class="lso">삭제</b>', X: '남김', '?': '<b>?</b>' };
function lsTable(it) {
  const ask = it.q[0], near = new Set([ask?.p, ...(ask?.l || [])].filter(Boolean).map(p => p.row));
  return `<table class="sk-table prm lsprm"><thead><tr><th class="num">P_No</th><th>명단</th><th>파라미터</th><th></th><th class="num">측정점</th></tr></thead><tbody>${it.ps.map(p => { const m = it.ps.find(x => x.mother && x.region === p.region); return `<tr class="${it.del.has(p.row) ? 'cut' : ''} ${p.mother || !p.region ? 'first' : ''} ${near.has(p.row) ? 'near' : ''}" data-k="${p.row}"><td class="num">${p.row}</td><td>${it.auto[p.row] ? '<b>삭제 안 함</b>' : LSM[it.mark.get(p.row)] || '<span class="sk-meta">없음</span>'}</td><td class="mono ${p.region && !p.mother ? 'son' : ''}">${pname(p)}</td><td>${p.f ? `<span class="mono">${calc(p, it.ps)}</span>` : p.mother ? 'mother' : m ? `<span class="mono">${pname(m)}</span> 이미지` : ''}${it.auto[p.row] ? `<b> · ${LSKEPT[it.auto[p.row]]}</b>` : ''}</td><td class="num">${p.pts}</td></tr>`; }).join('')}</tbody></table>`;
}
const lsKeptText = it => lsKept(it).length ? ` ${lsKept(it).map(p => `${lsOf(p)} 삭제 안 함(${LSKEPT[it.auto[p.row]]})`).join(', ')}.` : '';
const lsHead = it => it.r ? `<span class="sk-meta">${it.r.cls} · ${it.src ? `기준 장비 <span class="mono">${it.src}</span> v${it.ver.v}` : ''}</span>` : '';
const lsOpts = it => lsAsk(it).opts.map((o, i) => btn(o.t, `lsans|${it.k}|${i}`, { cls: o.bulk ? 'sm lssafe' : 'sm' })).join('');
const lsOutBtn = it => it.q[0].w ? (it.out ? btn('답할 것으로 되돌리기', `lsback|${it.k}`, { cls: 'sm' }) : btn('명단 준 사람에게 확인', `lsout|${it.k}`, { cls: 'sm', ic: 'send' })) : '';
const lsBulk = k => { const n = lsIn(k).length, o = n > 1 && lsAsk(lsIn(k)[0]).opts.find(o => o.bulk); return `${o ? btn(`${n}건 모두 ${o.bulk}`, `lsbulk|${k}`, { cls: 'sm' }) : ''}${n > 1 && lsIn(k)[0].q[0].w ? btn(`${n}건 모두 확인 요청`, `lsoutall|${k}`, { cls: 'sm' }) : ''}`; };
// 명단 준 사람에게: 표로 복사해 보내고, 온 답은 같은 세 열로 붙여 넣는다
const lsOutBox = () => { const n = lsIn('out').length, P = L.reply === null ? null : lsRows(L.reply), hit = P ? P.by.filter(ws => lsIn('out').some(i => i.name.toLowerCase() === ws[0].recipe.toLowerCase())).length : 0; return `<div class="lsout"><div class="lsopts"><span class="sk-body">${L.sent ? '복사했습니다. 메일이나 메신저에 붙여 넣으십시오.' : `recipe ${n}개를 명단 준 사람에게 확인합니다. 나머지는 계속 진행합니다.`}</span><span class="end">${btn('표로 복사', 'lssend', { cls: 'sm', ic: 'clipboard-paste' })}${btn(L.reply === null ? '온 답 붙여 넣기' : '닫기', 'lsreplyon', { cls: 'sm' })}</span></div>
  ${P ? `<textarea class="sk-input mono" data-in="lsreply" spellcheck="false" placeholder="recipe 이름&#9;파라미터&#9;O 또는 X" aria-label="온 답">${esc(L.reply)}</textarea><div class="lsopts"><span class="sk-meta">${P.rows.length ? `${P.rows.length}줄을 읽었습니다. 기다리던 recipe ${hit}개에 해당합니다.${P.by.length > hit ? ` 기다리지 않는 recipe ${P.by.length - hit}개는 쓰지 않습니다.` : ''}` : '확인한 줄만 붙여 넣으면 됩니다. 명단 전체를 다시 넣지 않아도 됩니다.'}</span><span class="end">${btn(`recipe ${hit}개 다시 점검`, 'lsapply', { cls: 'sm sk-btn--primary', dis: !hit })}</span></div>` : ''}</div>`; };
function lsList() {                                                                   // 이유 → recipe → 파라미터
  const v = lsView(), q = (S.find.lsr || '').trim().toLowerCase(), l = lsIn(v).filter(i => i.name.toLowerCase().includes(q)), it = l.find(i => i.k === L.cur) || l[0];
  const tab = (k, t) => { const n = lsIn(k).length; return n ? `<button type="button" class="gbtn" aria-pressed="${k === v}" data-do="lsview|${k}"><span>${t}</span><span class="sk-meta mono">${n}</span></button>` : ''; };
  return `<section class="dashboard-surface pane" aria-label="점검"><div class="ls3"><div class="glist"><h3 class="sk-label">답할 것</h3>${Object.entries(LSWHY).map(x => tab(...x)).join('') || '<p class="sk-meta">없습니다.</p>'}${lsKeptN() ? '<h3 class="sk-label">삭제하지 않는 사유</h3>' : ''}${Object.entries(LSKEPT).map(x => tab(...x)).join('')}<h3 class="sk-label">그 밖에</h3>${Object.entries(LSVIEW).map(x => tab(...x)).join('')}</div>
    <div class="lsl">${find('lsr', 'recipe 찾기')}<div class="glist">${l.slice(0, 80).map(i => `<button type="button" class="gbtn" aria-pressed="${i === it}" data-do="lscur|${i.k}" data-k="${i.k}"><span class="mono">${esc(i.name)}</span></button>`).join('') || empty('맞는 recipe가 없습니다.')}${l.length > 80 ? `<p class="sk-meta">외 ${l.length - 80}개. 이름으로 찾으십시오.</p>` : ''}</div></div>
    <div class="lsr">${v === 'out' ? lsOutBox() : ''}${!it ? '' : `<header><b class="mono">${esc(it.name)}</b>${lsHead(it)}${LSWHY[v] ? `<span class="end">${lsBulk(v)}</span>` : it.said && !it.go ? `<span class="end">${btn('다시 정하기', `lsredo|${it.k}`, { cls: 'sm' })}</span>` : ''}</header>
      ${it.q.length ? `<div class="hint snag">${icon('triangle-alert')}<span>${lsAsk(it).text}</span></div><div class="lsopts">${lsOpts(it)}${lsOutBtn(it)}</div>` : it.why ? `<p class="sk-body">${it.why}.${lsKeptText(it)}</p>` : `<p class="sk-body">파라미터 ${it.ps.length}개 가운데 ${it.del.size}개를 지웁니다.${lsKeptText(it)}</p>`}${it.ps ? lsTable(it) : ''}`}</div></div></section>`;
}
function lsCheckPane() {
  const w = lsWait(), held = lsTodo().length, out = lsIn('out').length;
  return `<section class="dashboard-surface pane">${lsTally([[lsIn('ready').length + lsIn('said').length, '지울 수 있는 recipe'], [held, '답할 것'], [lsDels(L.items.filter(i => i.st === 'ready')), '지울 파라미터'], [lsKeptN(), '삭제하지 않는 파라미터']])}${lsKeptNote()}</section>${lsList()}
  <div class="dashboard-surface act"><span class="sk-meta">${held ? `답할 것 ${held}건은 기다리고, 나머지를 먼저 지울 수 있습니다.` : out ? '' : '모두 답했습니다.'}${out ? ` 명단 준 사람에게 확인 ${out}건.` : ''}</span><span class="end">${btn(w.length ? `recipe ${fmtN(w.length)}개, 파라미터 ${fmtN(lsDels(w))}개 삭제` : '지울 것이 없습니다', 'lsask', { cls: 'danger', dis: !w.length })}</span></div>`;
}
const lsKeptNote = () => lsKeptN() ? `<div class="hint snag">${icon('info')}<span>명단에는 삭제로 되어 있지만 <b>지우지 않는 파라미터가 ${lsKeptN()}개</b> 있습니다. 사유: ${Object.entries(LSKEPT).filter(([k]) => lsKeptN(k)).map(([k, t]) => `${t} ${lsKeptN(k)}개`).join(', ')}.</span><span class="end"><button type="button" class="link" style="margin:0" data-do="lskept">보기${icon('chevron-right')}</button></span></div>` : '';
const lsMore = () => lsTodo().length ? `<div class="hint snag">${icon('circle-help')}<span>답할 것 ${lsTodo().length}건이 남아 있습니다. 진행 중에도 답할 수 있습니다.</span><span class="end"><button type="button" class="link" style="margin:0" data-do="lsstep|2">답하러 가기${icon('chevron-right')}</button></span></div>` : lsWait().length ? `<div class="hint snag">${icon('info')}<span>새로 지울 수 있는 recipe가 ${lsWait().length}개 있습니다.</span><span class="end"><button type="button" class="link" style="margin:0" data-do="lsstep|2">승인하러 가기${icon('chevron-right')}</button></span></div>` : '';
function lsDelPane() {
  const all = L.items.filter(i => i.go), done = all.filter(i => i.go === 'done'), chg = all.filter(i => i.go === 'changed'), end = done.length + chg.length === all.length;
  const row = i => `<tr data-k="${i.k}"><td class="mono">${i.src}</td><td class="mono">${esc(i.name)}</td><td class="mono">${i.ps.filter(p => i.del.has(p.row)).map(pname).join(', ')}</td><td>${i.go === 'changed' ? tag('warn', '쓰지 않음') : `<span class="mono">v${i.ver.v} → v${i.ver.v + 1}</span>`}</td></tr>`;
  return `<section class="dashboard-surface pane" aria-label="삭제"><header><h2 class="sk-heading">${end ? '삭제를 마쳤습니다' : L.pause ? '멈췄습니다' : '기준 장비에서 지우는 중입니다'}</h2><span class="sk-meta">recipe마다 백업, 삭제, 다시 읽어 대조</span><span class="end">${end ? '' : btn(L.pause ? '계속' : '멈추기', 'lspause', { cls: 'sm' })}</span></header>
    ${bar({ ok: done.length, failed: 0, unc: chg.length }, all.length)}<div class="job-n"><span>검증 <b>${fmtN(done.length)}</b></span>${chg.length ? `<span>점검 뒤에 바뀌어 쓰지 않음 <b>${chg.length}</b></span>` : ''}<span class="sk-meta">전체 ${fmtN(all.length)}개</span></div>
    <table class="sk-table"><thead><tr><th>기준 장비</th><th>recipe</th><th>지운 파라미터</th><th>버전</th></tr></thead><tbody>${L.log.slice(0, 8).map(row).join('')}</tbody></table>${lsKeptNote()}${lsMore()}</section>
  <div class="dashboard-surface act"><span class="sk-meta">${end ? '아직 기준 장비만 바뀌었습니다. 횡전개하기 전에 장비 화면에서 열어 볼 수 있습니다.' : ''}</span><span class="end">${btn('횡전개로', 'lsstep|4', { cls: 'sk-btn--primary', dis: !end })}</span></div>`;
}
// 삭제는 실행하기 전에 엔지니어가 승인한다(사용자)
const lsDialog = () => { const w = lsWait(), by = countBy(w, i => i.src); return `<div class="dlg"><div><h2 class="sk-heading" id="dlg-t">삭제하기 전에 확인합니다</h2><p class="sk-body">기준 장비의 idp에서만 지웁니다. 횡전개는 다음 단계에서 따로 승인합니다.</p></div>
  ${lsTally([[w.length, 'recipe'], [lsDels(w), '지울 파라미터'], [sum(w, i => lsKept(i).length), '삭제하지 않는 파라미터'], [lsHeld().length, '답을 기다림']])}
  <ul class="notes"><li>${icon('layers')}<span>기준 장비: ${by.map(([t, l]) => `<b class="mono">${t}</b> recipe ${fmtN(l.length)}개`).join(', ')}</span></li><li>${icon('archive')}<span>지우기 전에 recipe(.idp와 raw 폴더)를 같은 장비에 <span class="mono">이름_${YMD}</span>로 백업합니다.</span></li><li>${icon('info')}<span>답을 기다리는 recipe와 지우지 않는 recipe는 건드리지 않습니다.</span></li></ul></div>
  <div class="dlg-f">${btn('닫기', 'no')}${btn(`승인하고 ${fmtN(w.length)}개 삭제`, 'lsgo', { cls: 'danger' })}</div>`; };
// 대상: 복사 탭의 프리셋을 그대로 쓴다. 고르면 버전을 읽고, 새 버전인 곳은 경고한다
function lsTargets(wait) {
  const fab = S.mfab || L.fab, all = TOOLS.filter(t => t.fab === fab), rest = L.src.filter(t => !L.to.has(t) && wait.some(i => i.src !== t && i.have.some(x => x.t === t)));
  return `${presetBar()}
    <div class="line"><span class="sk-label">팹</span><div class="chips">${FABS.map(f => { const n = [...L.to].filter(t => tool(t).fab === f).length; return chip(`mfab|${f}`, f === fab, `${f}${n ? ` <small>${n}대 고름</small>` : ''}`, 'ink'); }).join('')}<button type="button" class="link" style="margin:0" data-do="mall|${all.map(t => t.id)}">${all.every(t => L.to.has(t.id)) ? `${fab} 모두 빼기` : `${fab} 모두 고르기`}</button></div></div>
    <div class="line"><span class="sk-label">장비</span><div class="many">${MODELS.map(m => `<div data-k="${m}"><span class="sk-meta mono">${m}</span>${all.filter(t => t.model === m).map(t => chip(`target|${t.id}`, L.to.has(t.id), t.id, 'mono')).join('')}</div>`).join('')}</div></div>
    ${L.to.size && rest.length ? `<div class="hint snag">${icon('triangle-alert')}<span>기준 장비로 고른 <b class="mono">${rest.join(', ')}</b>에도 같은 recipe가 있는데 대상에 없습니다. 빼면 그 장비에는 옛 idp가 남습니다.</span><span class="end">${btn('함께 넣기', `mall|${rest}`, { cls: 'sm' })}</span></div>` : ''}`;
}
function lsRollPane() {
  const l = L.items.filter(i => i.go === 'done'), wait = l.filter(i => !i.roll), going = l.filter(i => i.roll), ok = l.filter(i => i.roll === 'done'), pairs = a => sum(a, lsTo), end = going.length && ok.length === going.length, seen = L.seen === lsKey() && L.to.size > 0;
  const own = countBy(wait.flatMap(i => lsOwn(i).map(x => ({ i, x }))), o => o.x.t), old = sum(wait, i => lsOld(i).length), none = sum(wait, i => [...L.to].filter(t => t !== i.src && !DOWN.has(t) && !i.have.some(x => x.t === t)).length), down = [...L.to].filter(t => DOWN.has(t));
  const check = !wait.length || !seen ? '' : S.reading ? `<div class="empty">${spin('대상 장비에서 버전을 읽어 견주는 중입니다.')}</div>` : `${lsTally([[wait.length, 'recipe'], [L.to.size - down.length, '대상 장비'], [pairs(wait), '보낼 .idp'], [sum(own, o => o[1].length), '새 버전이라 경고']])}
      ${own.length ? `<section class="q warn"><header>${icon('triangle-alert')}<h3 class="sk-title">기준 장비보다 새 버전인 장비 ${own.length}대</h3><button type="button" class="link" data-do="lsoverall|${own.map(o => o[0])}">${own.every(o => L.over.has(o[0])) ? '모두 취소' : '모두 승인'}</button></header>
        <p class="sk-meta">덮으면 그 장비의 새 내용이 기준 장비의 내용으로 바뀝니다. 승인한 장비만 덮어쓰고, 승인하지 않으면 그 recipe만 빠지고 나머지는 갑니다.</p>
        <div class="lsown">${own.map(([t, o]) => `<label class="q-row" data-k="${t}"><input type="checkbox" data-do="lsover|${t}" ${L.over.has(t) ? 'checked' : ''}><b class="mono">${t}</b><span>recipe ${o.length}개</span><span class="q-why">${o.slice(0, 2).map(({ i, x }) => `<span class="mono">${i.name}</span> v${x.ver.v}, 기준 v${i.ver.v}`).join(' · ')}${o.length > 2 ? ` 외 ${o.length - 2}개` : ''}</span></label>`).join('')}</div></section>` : ''}
      <ul class="notes">${old ? `<li>${icon('info')}<span>기준 장비보다 옛 버전인 곳 ${fmtN(old)}건은 이번에 기준 장비와 같아집니다. 지난 횡전개가 빠진 곳일 수 있습니다.</span></li>` : ''}${none ? `<li>${icon('info')}<span>recipe가 없는 곳 ${fmtN(none)}건은 빠집니다.</span></li>` : ''}${down.length ? `<li>${icon('unplug')}<span>연결되지 않아 빠지는 장비: <span class="mono">${down.join(', ')}</span></span></li>` : ''}<li>${icon('archive')}<span>덮기 전에 장비마다 <span class="mono">이름_${YMD}.idp</span>로 백업합니다.</span></li></ul>`;
  return `<section class="dashboard-surface pane" aria-label="횡전개"><header><h2 class="sk-heading">${!going.length ? '어디로 횡전개합니까' : end ? '횡전개를 마쳤습니다' : '횡전개하는 중입니다'}</h2></header>
    ${going.length ? `${bar({ ok: pairs(ok), failed: 0, unc: 0 }, pairs(going) || 1)}<div class="job-n"><span>검증 <b>${fmtN(pairs(ok))}</b></span><span class="sk-meta">전체 ${fmtN(pairs(going))}건 · recipe ${fmtN(going.length)}개</span></div>` : ''}
    ${wait.length ? lsTargets(wait) : ''}</section>${check ? `<section class="dashboard-surface pane" aria-label="버전 확인">${check}</section>` : ''}${lsMore() ? `<section class="dashboard-surface pane">${lsMore()}</section>` : ''}
  <div class="dashboard-surface act"><span class="sk-meta">${L.copied ? '복사했습니다. 엑셀에 붙여 넣으십시오.' : end ? `받은 명단에 결과 열을 붙인 표입니다.${lsKeptN() ? ` 삭제하지 않은 ${lsKeptN()}개의 사유도 들어 있습니다.` : ''}` : ''}</span><span class="end">${end ? btn('결과 표 복사', 'lscopy', { ic: 'clipboard-paste', cls: wait.length ? '' : 'sk-btn--primary' }) : ''}${!wait.length ? '' : !L.to.size ? btn('대상을 고르십시오', 'here', { cls: 'sk-btn--primary', dis: true }) : !seen ? btn(`${L.to.size}대 버전 확인`, 'lsread', { cls: 'sk-btn--primary' }) : btn(S.reading ? '읽는 중' : pairs(wait) ? `${fmtN(pairs(wait))}건 횡전개 승인` : '보낼 것이 없습니다', 'lsroll', { cls: 'sk-btn--primary', dis: S.reading || !pairs(wait) })}</span></div>`;
}
const listPane = () => `${[lsPaste, lsCheckPane, lsDelPane, lsRollPane][L.step - 1]()}`;
const lsSample = () => S.view === 'edit' && L.on && L.step === 1 && !L.text ? '<span class="alt"><button type="button" data-do="lssample">예시 명단 넣기</button></span>' : '';   // 시안에만 있는 단추
// 히스토리: 명단 하나가 카드 하나. recipe 수백 개의 작업이 다른 기록을 덮지 않게 한다
const lsCard = () => { if (!L.id) return ''; const all = L.items.filter(i => i.go), d = all.filter(i => i.go !== 'wait').length, r = all.filter(i => i.roll === 'done').length, held = lsTodo().length; return `<article class="job" data-k="list${L.id}"><header><span class="mono sk-value">#${L.id}</span>${d < all.length ? tag('run', L.pause ? '멈춤' : '지우는 중') : held ? tag('warn', `답할 것 ${held}`) : tag(r && r === all.filter(i => i.go === 'done').length ? 'ok' : 'idle', r ? '횡전개' : '삭제 끝')}<span class="sk-value">삭제 명단</span><span class="sk-value">recipe ${fmtN(L.items.length)}개</span><span class="sk-meta">나</span><span class="job-a">${btn('열기', 'lsopen')}</span></header>${bar({ ok: d, failed: 0, unc: 0 }, all.length)}<div class="job-n"><span>삭제 <b>${fmtN(d)}</b></span><span>횡전개 <b>${fmtN(r)}</b></span><span class="sk-meta">승인한 recipe ${fmtN(all.length)}개</span></div></article>`; };
