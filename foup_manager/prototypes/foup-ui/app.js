/*
  PROTOTYPE (버릴 코드). 화면의 흐름과 규칙을 눈으로 보려고 만든 것입니다. 규칙은 docs/ui/03-screens.md에 있습니다.
  붙여 넣은 표는 이 페이지의 메모리에만 있고 어디로도 보내지 않습니다.
*/
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const S = { view: 'home', tab: 'table', q: '', H: { view: 'stay', foup: '', kind: '', key: '*', text: '', conds: [], from: '', to: '', lot: true }, mine: false, gap: false, empties: false, off: false, sel: new Set(), fresh: new Set(), editing: false, edit: null, slot: null, clash: null, paste: null, logs: [], synced: '방금' };
const ledger = id => LEDGERS.find(l => l.id === id), foup = c => FOUPS.find(f => f.code === c), at = (c, s) => WAFERS.find(w => w.status === 'in' && w.foup === c && w.slot === s);
const inside = c => WAFERS.filter(w => w.status === 'in' && w.foup === c), foupsOf = l => FOUPS.filter(f => f.ledger === l), get = (w, k) => k === 'lot' || k === 'owner' ? w[k] : w.f[k] ?? '';
const off = f => !f.stale && f.sys !== null && f.sys !== inside(f.code).length, clock = () => new Date().toTimeString().slice(0, 5);

// ---------- 바꾸는 길은 하나: 바꾸고, 전후를 묶음 하나로 남깁니다 ----------
const cut = w => ({ lot: w.lot, owner: w.owner, f: w.f, img: w.img });
const snap = w => w && JSON.stringify(w);
function commit(lid, who, text, ids, fn, how = {}) {
  const before = new Map(ids.map(i => [i, snap(WAFERS.find(w => w.id === i))])), made = fn() ?? [];
  made.forEach(i => before.set(i, undefined));
  const log = { id: S.logs.length + 1, day: ymd(new Date()).slice(5), at: clock(), who, lid, text, rows: [...before].map(([id, b]) => ({ id, b, a: snap(WAFERS.find(w => w.id === id)) })) };
  log.rows.forEach(r => { const [b, a] = [r.b, r.a].map(x => x && JSON.parse(x)); if (b?.foup !== a?.foup || b?.status !== a?.status) [b, a].forEach(w => w && (foup(w.foup).stale = true)); });   // 지난 측정은 이 변경보다 앞이므로 다시 측정할 때까지 견주지 않습니다
  if (!how.undo) log.rows.forEach(r => track(r, log, how));
  S.logs.unshift(log); S.fresh = new Set(log.rows.map(r => r.id)); setTimeout(() => S.fresh.clear(), 2600);
  return log;
}
// ---------- 머문 기록: 자리가 바뀔 때 함께 바뀝니다 ----------
function track({ id, b, a }, log, how) {
  b = b && JSON.parse(b); a = a && JSON.parse(a); const was = b?.status === 'in', is = a?.status === 'in', now = { on: new Date().toISOString(), by: log.who };
  let st = STAYS.find(s => s.w === id && !s.out);
  if (was && is && b.foup === a.foup) { if (b.slot !== a.slot) { st.slots.push(a.slot); (st.hops ??= []).push({ on: now.on, by: now.by, vals: cut(b) }); } }          // 같은 FOUP 안에서 자리만 바꿈: FOUP에는 그대로 있고, SLOT에서는 나가고 들어온 것
  else {
    if (was) Object.assign(st, { kind: is ? 'move' : a.status === 'scrap' ? 'scrap' : 'out', out: { ...now, how: is ? `${a.foup}(으)로` : a.status === 'scrap' ? '폐기' : how.out ?? '장부 밖으로' }, vals: cut(b), o: log.id });
    if (is) STAYS.push(st = { w: id, lid: log.lid, foup: a.foup, slots: [a.slot], in: { ...now, how: was ? `${b.foup}에서` : how.in ?? '새로 넣음' }, past: [], i: log.id });
  }
  if (was && is) ['lot', 'owner', ...Object.keys({ ...b.f, ...a.f })].forEach(k => { const v = get(b, k); if (v && v !== get(a, k)) st.past.push([k, v, log.id]); });
}
function untrack(log, ids) {      // 되돌린 이동은 없던 일이므로 머문 기록에 남기지 않습니다. "바뀐 것"에는 남습니다
  for (let i = STAYS.length; i--;) { const s = STAYS[i]; if (!ids.has(s.w)) continue; if (s.i === log.id) { STAYS.splice(i, 1); continue; } if (s.o === log.id) { delete s.out; delete s.kind; delete s.vals; delete s.o; } s.past = s.past.filter(p => p[2] !== log.id); }
  log.rows.filter(r => ids.has(r.id) && r.a && r.b).forEach(r => { const [b, a] = [JSON.parse(r.b), JSON.parse(r.a)]; if (b.foup === a.foup && b.slot !== a.slot && b.status === 'in' && a.status === 'in') { const s = STAYS.find(s => s.w === r.id && !s.out); s.slots.pop(); s.hops.pop(); } });
}
function undo(log) {   // 그 뒤에 다시 바뀐 WAFER는 건너뜁니다. 자리를 바꾼 묶음은 서로 걸려 있어 전부 아니면 전무입니다
  let done = 0, skipped = 0; const later = new Set(S.logs.slice(0, S.logs.indexOf(log)).filter(x => !x.undone && !x.undo).flatMap(x => x.rows.map(r => r.id)));
  const moved = log.rows.some(r => { const [b, a] = [r.b, r.a].map(x => x && JSON.parse(x)); return b && (b.foup !== a.foup || b.slot !== a.slot || b.status !== a.status); });
  const back = log.rows.filter(r => { const b = r.b && JSON.parse(r.b), there = b && b.status === 'in' && at(b.foup, b.slot); const ok = !later.has(r.id) && (!there || log.rows.some(x => x.id === there.id)); ok ? done++ : skipped++; return ok; });
  if (moved && skipped) return toast(`그 뒤에 ${skipped}장이 바뀌거나 자리가 차서 되돌리지 않았습니다.`);
  const x = commit(log.lid, ME, `되돌림: ${log.text}`, back.map(r => r.id), () => back.forEach(r => { const i = WAFERS.findIndex(w => w.id === r.id); r.b ? WAFERS[i] = JSON.parse(r.b) : WAFERS[i].status = 'undone'; }), { undo: true });
  untrack(log, new Set(back.map(r => r.id)));
  log.undone = x.undo = true; render(); toast(`${done}장을 되돌렸습니다.` + (skipped ? ` ${skipped}장은 그 뒤에 바뀌어 그대로 두었습니다.` : ''));
}
let toastT; function toast(text, log) { const t = $('#toast'); t.hidden = false; t.innerHTML = `<span>${esc(text)}</span>` + (log ? '<button type="button">되돌리기</button>' : ''); if (log) t.querySelector('button').onclick = () => undo(log); clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 7000); }

// ---------- 조각 ----------
const md = n => ymd(daysAgo(n)).slice(5);
const count = f => { const n = inside(f.code).length; return off(f) ? `<span class="sk-status sk-status--warn">장부 ${n} · 측정 ${f.sys}</span><span class="sk-meta">${md(f.on)}에 측정</span>` : `<span class="sk-meta">${f.sys === null ? '측정 이력 없음' : f.stale ? '바꾼 뒤 측정 없음' : `${md(f.on)} 측정과 장수 같음`}</span>`; };
const mini = c => `<div class="mini" role="img" aria-label="${c} 25칸 가운데 ${inside(c).length}칸 사용">${Array.from({ length: 25 }, (_, i) => { const w = at(c, 25 - i); return `<i class="${!w ? 'e' : w.owner === ME ? 'm' : ''}"></i>`; }).join('')}</div>`;
const pill = (on, attr, label, ic) => `<button type="button" class="sk-nav-pill" aria-pressed="${on}" ${attr}>${ic ? icon(ic) : ''}${label}</button>`;
const tab = (on, attr, label, ic) => `<button type="button" class="sk-tab" role="tab" aria-selected="${on}" ${attr}>${ic ? icon(ic) : ''}${label}</button>`;      // 같은 자리에서 보이는 것만 바꿈. 다른 곳으로 가는 것은 pill
const slotsOf = l => Array.from({ length: 25 }, (_, i) => l.desc ? 25 - i : i + 1);      // 표의 순서는 장부마다. FOUP 보기는 늘 실물처럼 위가 25
const chip = (key, label) => `<button type="button" class="sk-chip" aria-pressed="${S[key]}" data-flip="${key}">${label}</button>`;
const hit = w => (!S.mine || w.owner === ME) && (!S.q || [w.foup, w.lot, w.owner, ...Object.values(w.f)].join(' ').toLowerCase().includes(S.q.toLowerCase()));
const shown = l => foupsOf(l.id).filter(f => (!S.gap || inside(f.code).length < 25) && (!S.off || off(f)));

// ---------- 화면 ----------
let seen; const scroller = () => $('#app .sheet, #app .scroll');
function render() {
  const now = [S.view, S.tab, S.H.view].join(), y = now === seen && scroller()?.scrollTop; seen = now;
  $('#nav').innerHTML = pill(S.view === 'home', 'data-go="home"', '내 WAFER') + LEDGERS.map(l => pill(S.view === l.id || S.paste?.lid === l.id && S.view === 'paste', `data-go="${l.id}"`, esc(l.name))).join('') + `<button type="button" class="sk-btn ghost sm" data-do="newbook">${icon('plus')}새 장부</button>`;
  $('#app').innerHTML = S.view === 'home' ? home() : S.view === 'paste' ? paste() : book(ledger(S.view)); if (y) scroller().scrollTop = y;
  const n = S.sel.size; $('#bar').hidden = !n;
  if (n) $('#bar').innerHTML = `<b>WAFER ${n}장</b><button class="sk-btn sk-btn--primary" data-do="move">${icon('arrow-right')}옮기기</button><button class="sk-btn" data-do="scrap">${icon('trash-2')}폐기</button>${n === 1 ? (w => `<button class="sk-btn" data-slog="${w.foup}|${w.slot}">${icon('history')}내용과 이력</button>`)(WAFERS.find(w => S.sel.has(w.id))) : ''}<button class="sk-btn ghost" data-do="unsel" aria-label="선택 해제">${icon('x')}</button>`;
  $('#theme').innerHTML = icon(document.documentElement.classList.contains('dark') ? 'sun' : 'moon');
}
const editBtn = () => `<button type="button" class="sk-btn ${S.editing ? 'sk-btn--primary' : ''}" data-do="edit" aria-pressed="${S.editing}">${icon(S.editing ? 'check' : 'pencil')}${S.editing ? '수정 끝내기' : '수정'}</button>`;
const editNote = () => S.editing ? `<p class="edit-note">${icon('pencil')}<span>칸을 누르고 바로 적습니다. 칸을 떠나면 저장되어 다른 멤버에게도 보이고, 잘못 적은 것은 이력에서 되돌립니다. 사진은 줄 위에 끌어다 놓거나, 칸을 누른 채 Ctrl V로 붙입니다.</span></p>` : '';
const hint = () => toast('위의 "수정"을 누르면 칸을 고칠 수 있습니다.');
function home() {
  const mine = WAFERS.filter(w => w.status === 'in' && w.owner === ME), where = new Set(mine.map(w => w.foup));
  const warn = FOUPS.filter(off);
  const groups = FOUPS.map(f => ({ f, rows: slotsOf(ledger(f.ledger)).map(s => { const w = at(f.code, s); return w ? w.owner === ME && w : S.editing && f.owner === ME && { void: 1, slot: s }; }).filter(Boolean) })).filter(g => g.rows.length);
  const cols = [...new Map(LEDGERS.filter(l => groups.some(g => g.f.ledger === l.id)).flatMap(l => l.cols))];      // 내 WAFER가 있는 장부들의 모든 열
  return `<div class="head"><span class="sk-eyebrow">FOUP 장부</span><h1 class="sk-page-title">내 WAFER</h1><span class="sk-body">담당자가 나로 적힌 WAFER ${mine.length}장이 FOUP ${where.size}개에 있습니다.</span><div class="end">${editBtn()}</div></div>${editNote()}
  <div class="two"><section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">내 FOUP</h2></div><div class="mines">
  ${FOUPS.filter(f => f.owner === ME).map(f => { const n = inside(f.code).length, others = inside(f.code).filter(w => w.owner !== ME).length; return `<div class="mine-f">${mini(f.code)}<div><button class="link code" data-jump="${f.code}">${f.code}</button><span class="sk-body">${n}칸 사용, ${25 - n}칸 비어 있음</span><span class="sk-meta">${others ? `다른 사람의 WAFER ${others}장` : '내 WAFER만 있음'}</span></div></div>`; }).join('')}</div></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">확인할 FOUP</h2></div><ul class="todo">${warn.map(f => { const n = inside(f.code).length; return `<li><span><button class="link mono" data-jump="${f.code}">${f.code}</button> FOUP 소유자 ${esc(f.owner)}</span><span>장부에는 ${n}장, ${md(f.on)} 측정 때는 ${f.sys}장입니다. ${n > f.sys ? '나간 WAFER가 장부에 남아 있을 수 있습니다.' : '들어온 WAFER가 장부에 없을 수 있습니다.'}</span></li>`; }).join('') || '<li>측정과 다른 FOUP이 없습니다.</li>'}</ul></section></div>
  ${sheet(groups, [['lot', 'Lot ID'], ...cols], '담당자가 나로 적힌 WAFER가 없습니다. 장부의 표에서 담당자에 내 이름을 적거나, Excel에서 쓰던 표를 붙여 넣으십시오.')}`;
}
function book(l) {
  const tabs = [['table', '표', 'table-2'], ['foup', 'FOUP', 'archive'], ['log', '이력', 'history'], ['cfg', '설정', 'settings-2']];
  const bare = !foupsOf(l.id).length && (S.tab === 'table' || S.tab === 'foup'), tools = !bare && (S.tab === 'table' || S.tab === 'foup') ? `<div class="tools"><input class="sk-input" id="q" type="search" placeholder="Lot, Recipe, 담당자 찾기" aria-label="장부에서 찾기" value="${esc(S.q)}">${chip('mine', '내 WAFER만')}${chip('gap', '빈 자리 있는 FOUP')}${chip('off', '측정과 다른 FOUP')}${S.editing ? `<span class="tools end"><button type="button" class="sk-btn sm" data-do="addfoup">${icon('plus')}FOUP 추가</button><button type="button" class="sk-btn sm" data-do="addcol">${icon('plus')}열 추가</button></span>` : S.tab === 'table' ? `<label class="switch"><input type="checkbox" role="switch" data-flip="empties" ${S.empties ? 'checked' : ''}>빈 SLOT 함께</label>` + `<button class="sk-btn sm end" data-do="copy">${icon('copy')}표 복사</button>` : `<span class="legend end"><span>여러 장은 체크 상자로</span><span>SLOT 번호는 내용과 이력</span><span><i class="m"></i>내 WAFER</span><span><i></i>다른 사람</span><span><i class="e"></i>빈 자리</span></span>`}</div>` : '';
  return `<div class="head"><span class="sk-eyebrow">${esc(l.team)}</span><h1 class="sk-page-title">${esc(l.name)}</h1><div class="sk-tabs" role="tablist" aria-label="장부 보기">${tabs.map(([k, n, i]) => tab(S.tab === k, `data-tab="${k}"`, n, i)).join('')}</div><div class="end"><span class="sk-meta sync">${S.synced} 맞춤</span>${tools ? editBtn() : ''}${bare ? '' : `<button class="sk-btn ${S.editing && tools ? '' : 'sk-btn--primary'}" data-do="paste">${icon('clipboard-paste')}Excel에서 붙여 넣기</button>`}</div></div>${tools}${tools && editNote()}${bare ? start(l) : { table, foup: racks, log, cfg }[S.tab](l)}`;
}
/** FOUP이 하나도 없는 장부. 붙여 넣기는 시작하는 길의 하나일 뿐입니다 */
const start = l => `<section class="dashboard-surface"><div class="drop"><p class="sk-heading">아직 FOUP이 없습니다</p><p class="sk-body">FOUP을 더하면 빈 SLOT 25칸이 열리고, 거기에 WAFER를 바로 적습니다. 쓰던 Excel이 있으면 붙여 넣어도 됩니다.</p><div class="tools"><button class="sk-btn sk-btn--primary" data-do="addfoup">${icon('plus')}FOUP 추가</button><button class="sk-btn" data-do="paste">${icon('clipboard-paste')}Excel에서 붙여 넣기</button></div></div></section>`;
function addFoup(l) {
  const read = v => [...new Set(v.toUpperCase().split(/[\s,]+/).filter(Boolean))];
  const d = ask(`<h2 class="sk-heading" id="dlg-t">FOUP 추가</h2><label class="sk-body" for="fc">FOUP ID</label><input class="sk-input mono" id="fc" name="codes" required placeholder="예: ENG12345 COM12345" autocomplete="off"><p class="sk-body">ENG나 COM으로 시작하는 엔지니어 FOUP만 됩니다. 띄어 적으면 여러 개를 한 번에 더합니다.</p>${boss(l) ? `<label class="sk-body" for="fo">FOUP 소유자</label><select class="sk-input" id="fo" name="owner"><option value="">미정</option>${l.members.map(m => `<option>${esc(m)}</option>`).join('')}</select>` : ''}<div class="foot"><button class="sk-btn" value="no" formnovalidate>그만두기</button><button class="sk-btn sk-btn--primary" value="ok">추가</button></div>`,
    v => { const codes = read(v.get('codes')); commit(l.id, ME, `FOUP ${codes.join(', ')}을(를) 더함`, [], () => { FOUPS.push(...codes.map(code => ({ code, owner: v.get('owner') ?? '', ledger: l.id, sys: null }))); }).only = true;
      Object.assign(S, { q: '', mine: false, gap: false, off: false, editing: true }); S.sel.clear(); render(); document.getElementById(`g-${codes[0]}`)?.scrollIntoView({ block: 'start' }); const c = `${codes[0]}.${S.tab === 'foup' || l.desc ? 25 : 1}|lot`; focusCell(c); toast(`FOUP ${codes.length}개를 더했습니다. 빈 SLOT에 바로 적으십시오.`); });
  // 다른 장부에 있는 FOUP은 어느 장부인지 말하지 않습니다(불변식 6)
  const i = d.querySelector('#fc'); i.oninput = () => { const cs = read(i.value), bad = cs.find(c => !FOUP_CODE.test(c)), dup = cs.find(foup); i.setCustomValidity(!cs.length ? 'FOUP ID를 적어 주십시오.' : bad ? `${bad}은(는) 엔지니어 FOUP ID가 아닙니다.` : dup ? `${dup}은(는) ${foup(dup).ledger === l.id ? '이 장부에 있습니다' : '이미 등록된 FOUP입니다'}.` : ''); }; i.focus();
}
function table(l) {
  const groups = shown(l).map(f => ({ f, rows: slotsOf(l).map(s => at(f.code, s) ?? { void: 1, slot: s }).filter(w => w.void ? (S.empties || S.editing) && !S.q && !S.mine : hit(w)) })).filter(g => g.rows.length || !S.q && !S.mine);
  return sheet(groups, fields(l), '조건에 맞는 WAFER가 없습니다.', l);
}
/** 장부의 표와 내 WAFER가 함께 쓰는 표. book은 장부 하나를 볼 때만 있습니다 */
/** 여러 장 고르기는 줄 오른쪽 끝의 체크 상자로만. 줄을 누르는 것은 늘 한 장입니다 */
const tick = (code, w) => `<label class="tick"><input type="checkbox" data-sel="${w.id}" ${S.sel.has(w.id) ? 'checked' : ''} aria-label="${code} SLOT ${w.slot} 함께 고르기"></label>`;
function sheet(groups, F, none, book) {
  const span = F.length + (book ? 3 : 2);
  const body = groups.map(({ f, rows }) => `<tr class="grp" id="g-${f.code}"><td colspan="${span}"><div>${book ? `<span class="code">${f.code}</span>` : `<button class="link code" data-jump="${f.code}">${f.code}</button><span class="sk-value">${esc(ledger(f.ledger).name)}</span>`}<span class="sk-value">FOUP 소유자 ${esc(f.owner || '미정')}</span><span class="sk-value-num">${inside(f.code).length}/25</span>${count(f)}<button class="link" data-hfoup="${f.code}">이력</button></div></td></tr>` + rows.map(w => row(f, w, F, book)).join('')).join('');
  return `<section class="dashboard-surface sheet ${S.editing ? 'on' : ''}"><table class="sk-table" id="sheet"><thead><tr><th class="num">SLOT</th>${F.map(c => `<th>${esc(c[1])}</th>`).join('')}<th>사진</th>${book ? '<th class="pick"></th>' : ''}</tr></thead><tbody>${body || `<tr><td colspan="${span}"><p class="empty-l">${none}</p></td></tr>`}</tbody></table></section>`;
}
function row(f, w, F, book) {
  const l = ledger(f.ledger), on = S.sel.has(w.id), key = w.void ? `${f.code}.${w.slot}` : w.id, clash = w.void ? '' : conflict(w, l);
  return `<tr data-row data-w="${w.id ?? ''}" class="${on ? 'sel' : ''} ${w.void ? 'void' : ''} ${S.fresh.has(w.id) ? 'new' : ''}"><td class="num no">${slotBtn(f.code, w.slot)}</td>${F.map(([k]) => cell('td', key, k, w.void ? '' : get(w, k), !fields(l).some(c => c[0] === k))).join('')}<td class="ph">${picBtn(f.code, w)}</td>${book ? `<td class="pick">${w.void ? '' : tick(f.code, w)}</td>` : ''}</tr>` + (clash && `<tr><td colspan="${F.length + (book ? 3 : 2)}" style="height:auto">${clash}</td></tr>`);
}
const conflict = (w, l) => { const c = S.clash; return c?.id !== w.id ? '' : `<div class="conflict" role="alert">${icon('triangle-alert')}<span>고치는 사이에 ${esc(c.who)} 님이 ${esc(fields(l).find(x => x[0] === c.k)[1])} 칸에 <b>${esc(c.now) || '빈 칸'}</b>을(를) 저장했습니다.</span><button class="sk-btn sm" data-do="theirs">그대로 두기</button><button class="sk-btn sm" data-do="ours">내 값 "${esc(c.mine)}" 저장</button></div>`; };
const cell = (tag, key, k, v, na) => `<${tag} tabindex="0" data-c="${key}|${k}" class="${k === 'lot' || k === 'recipe' ? 'mono' : ''} ${na ? 'na' : ''}" title="${na ? '이 장부에 없는 열입니다' : esc(v)}"><span>${esc(v)}</span></${tag}>`;
const picBtn = (code, w) => w.img?.length ? `<button type="button" class="pic" data-slog="${code}|${w.slot}" aria-label="${code} SLOT ${w.slot} 사진 ${w.img.length}장 보기" title="사진 보기">${icon('image')}${w.img.length}</button>` : S.editing && !w.void ? `<button type="button" class="pic add" data-slog="${code}|${w.slot}" aria-label="${code} SLOT ${w.slot}에 사진 붙이기" title="사진 붙이기">${icon('image-plus')}</button>` : '';
const WIDE = { lot: 68, owner: 40, step: 74, purpose: 80, recipe: 76 };
function racks(l) {
  const F = fields(l), main = S.editing ? F : F.slice(0, 5), rest = F.slice(main.length), more = w => rest.map(([k]) => get(w, k)).filter(Boolean).join(' · ');      // 볼 때는 앞의 다섯 열은 칸으로, 나머지는 끝에 이어서. 빠지는 열은 없습니다
  const cols = main.map(([k], i) => S.editing ? (i < 5 ? `${(WIDE[k] ?? 80) + 34}px` : 'minmax(90px, 1fr)') : `${WIDE[k] ?? 80}px`).join(' ') + (S.editing ? ' 44px' : ' minmax(0, 1fr) auto');
  const head = `<div class="slot heads"><span></span><div class="wf">${main.map(c => `<span>${esc(c[1])}</span>`).join('')}${S.editing ? '<span>사진</span>' : `<span>${esc(rest.map(c => c[1]).join(' · '))}</span>`}</div></div>`;
  const slot = (f, s) => {
    const w = at(f.code, s), cls = `${w?.owner === ME ? 'mine' : ''} ${w && S.fresh.has(w.id) ? 'new' : ''}`, dim = !w || hit(w) ? '' : 'opacity:.3';
    if (S.editing) return `<div class="slot ${w ? '' : 'empty'} ${cls}" style="${dim}" data-row data-w="${w?.id ?? ''}">${slotBtn(f.code, s)}<div class="wf">${F.map(([k]) => cell('div', w ? w.id : `${f.code}.${s}`, k, w ? get(w, k) : '')).join('')}<span>${w ? picBtn(f.code, w) : ''}</span></div></div>${w ? conflict(w, l) : ''}`;
    if (!w) return `<div class="slot empty" data-hole="${f.code}|${s}">${slotBtn(f.code, s)}</div>`;
    return `<div draggable="true" data-drag="${w.id}" data-w="${w.id}" class="slot ${cls}" style="${dim}">${slotBtn(f.code, s)}<button type="button" class="wf" data-pick="${w.id}" aria-pressed="${S.sel.has(w.id)}" title="${esc(F.map(([k, n]) => get(w, k) && `${n}: ${get(w, k)}`).filter(Boolean).join('\n'))}">${main.map(([k]) => `<span class="${k === 'lot' || k === 'recipe' ? 'mono' : ''}">${esc(get(w, k))}</span>`).join('')}<span>${esc(more(w))}</span>${w.img?.length ? `<span class="has" title="사진 ${w.img.length}장">${icon('image')}${w.img.length}</span>` : ''}</button>${tick(f.code, w)}</div>`;
  };
  return `<div class="racks ${S.editing ? 'on' : ''}" style="--cols:${cols}">${shown(l).map(f => `<section class="dashboard-surface rack" id="g-${f.code}"><header><span class="code">${f.code}</span><span class="sk-value">${esc(f.owner || 'FOUP 소유자 미정')}</span><span class="end">${inside(f.code).length}/25</span></header><div class="cnt">${count(f)}<button class="link" style="margin-left:auto" data-hfoup="${f.code}">이력</button></div>
  <div class="shell">${head}${Array.from({ length: 25 }, (_, i) => slot(f, 25 - i)).join('')}</div></section>`).join('') || '<p class="empty-l">조건에 맞는 FOUP이 없습니다.</p>'}</div>`;
}
const ymd = d => new Date(d).toLocaleDateString('sv'), DAY = 864e5, KIND = { in: '지금 있음', move: '다른 FOUP으로', scrap: '폐기', out: '장부 밖으로' };
const vals = st => st.vals ?? WAFERS.find(w => w.id === st.w), has = (v, t) => String(v ?? '').toLowerCase().includes(t.toLowerCase());
const fields = l => [['lot', 'Lot ID'], ['owner', '담당자'], ...l.cols], conds = () => [...S.H.conds, ...(S.H.text.trim() ? [[S.H.key, S.H.text.trim()]] : [])];
/** 조건 하나에 맞는가. 있는 동안 지나간 값으로 맞았으면 그 값을 돌려주어 까닭을 보여 줍니다 */
function match(st, l, [k, t]) {
  if (k === 'who') return has(st.in.by, t) || has(st.out?.by, t);
  const v = vals(st), keys = k === '*' ? fields(l).map(f => f[0]) : [k]; if (keys.some(x => has(get(v, x), t))) return true;
  return st.past.find(p => keys.includes(p[0]) && has(p[1], t)) ?? false;
}
const wipe = s => { const end = new Date(s.out.on); end.setFullYear(end.getFullYear() + 1); const left = Math.ceil((end - Date.now()) / DAY); return left <= 30 ? `<span class="sk-status sk-status--warn">${left}일 뒤 지워짐</span>` : `<small>${ymd(end)}에 지워짐</small>`; };
const when = x => `<span class="mono">${ymd(x.on)}</span><small>${esc(x.how)}, ${esc(x.by)}</small>`;
/** SLOT 하나를 드나든 WAFER. 같은 FOUP 안에서 자리만 바꾼 것도 이 SLOT에서는 나가고 들어온 것입니다. 최근 것부터 */
const slotLog = (code, slot) => STAYS.filter(s => s.foup === code && s.lid === foup(code).ledger).flatMap(s => s.slots.flatMap((n, i) => { const h = s.hops ?? [];
  return n !== slot ? [] : [{ s, in: i ? { ...h[i - 1], how: `SLOT ${s.slots[i - 1]}에서` } : s.in, out: h[i] ? { ...h[i], how: `SLOT ${s.slots[i + 1]}(으)로` } : s.out, v: h[i]?.vals ?? vals(s), last: !h[i] }]; })).sort((a, b) => a.in.on < b.in.on ? 1 : -1);
const slotBtn = (code, s) => `<button type="button" class="sno" data-slog="${code}|${s}" title="SLOT ${s} 이력 보기" aria-label="${code} SLOT ${s} 이력 보기">${s}</button>`;
function slotDialog(code, slot) {
  const list = slotLog(code, slot), now = at(code, slot), d = $('#dlg'), cols = fields(ledger(foup(code).ledger)); d.onclose = () => { S.slot = null; }; d.className = 'wide'; S.slot = [code, slot];
  d.innerHTML = `<form method="dialog"><div class="card-h"><h2 class="sk-heading" id="dlg-t"><span class="mono">${code}</span> SLOT ${slot}</h2><span class="sk-body">${now ? `지금 ${esc(now.lot) || 'Lot을 적지 않은 WAFER'}` : '지금 비어 있음'}, 지금까지 ${new Set(list.map(x => x.s.w)).size}장</span><span class="tools end"><button type="button" class="sk-btn sm" data-slog="${code}|${slot - 1}" ${slot > 1 ? '' : 'disabled'}>SLOT ${Math.max(1, slot - 1)}</button><button type="button" class="sk-btn sm" data-slog="${code}|${slot + 1}" ${slot < 25 ? '' : 'disabled'}>SLOT ${Math.min(25, slot + 1)}</button></span></div>
  ${now ? `<label class="drop-s" data-drop="${now.id}">${icon('image-plus')}<span>지금 WAFER에 사진 붙이기: 스크린샷은 <kbd>Ctrl</kbd> <kbd>V</kbd>, 파일은 여기에 끌어다 놓거나 눌러서 고르기</span><input type="file" accept="${PIC_OK}" multiple data-file="${now.id}"></label>` : ''}
  <div class="scroll"><table class="sk-table hist"><thead><tr><th>들어온 날</th><th>나간 날</th>${cols.map(c => `<th>${esc(c[1])}</th>`).join('')}<th>사진</th></tr></thead><tbody>${list.map(x => `<tr><td>${when(x.in)}</td><td>${x.out ? when(x.out) + (x.last && x.s.kind === 'scrap' ? wipe(x.s) : '') : '<span class="sk-status st-in">지금 있음</span>'}</td>${cols.map(([k]) => `<td class="${k === 'lot' || k === 'recipe' ? 'mono' : ''}">${esc(get(x.v, k))}</td>`).join('')}<td><div class="thumbs">${(x.v.img ?? []).map((p, i) => `<button type="button" data-pic="${x.s.w}|${p}" aria-label="사진 ${i + 1} 크게 보기"><img src="${PICS.get(p).url}" alt=""></button>`).join('')}</div></td></tr>`).join('') || `<tr><td colspan="${cols.length + 3}"><p class="empty-l">이 SLOT에 들어온 WAFER가 아직 없습니다.</p></td></tr>`}</tbody></table></div>
  <div class="foot"><button class="sk-btn sk-btn--primary">닫기</button></div></form>`;
  if (!d.open) { d.returnValue = ''; d.showModal(); }
}
function log(l) {
  const H = S.H, F = fields(l), cs = conds(), name = k => k === '*' ? '모든 칸' : k === 'who' ? (H.view === 'stay' ? '넣고 뺀 사람' : '바꾼 사람') : F.find(f => f[0] === k)?.[1];
  const all = STAYS.filter(s => s.lid === l.id && (!H.foup || s.foup === H.foup)), codes = [...new Set([...foupsOf(l.id).map(f => f.code), ...STAYS.filter(s => s.lid === l.id).map(s => s.foup)])];
  const seen = [...new Set((H.key === '*' ? F.map(f => f[0]) : H.key === 'who' ? [] : [H.key]).flatMap(k => all.flatMap(s => [get(vals(s), k), ...s.past.filter(p => p[0] === k).map(p => p[1])])).concat(H.key === 'who' ? all.flatMap(s => [s.in.by, s.out?.by]) : []).filter(Boolean))].sort().slice(0, 200);
  const bar = `<div class="sk-tabs" role="tablist" aria-label="이력 보기">${tab(H.view === 'stay', 'data-hist="stay"', '들어오고 나간 WAFER')}${tab(H.view === 'log', 'data-hist="log"', '바뀐 것')}</div>
  <div class="tools find"><select class="sk-input" data-h="foup" aria-label="FOUP"><option value="">모든 FOUP</option>${codes.map(c => `<option ${H.foup === c ? 'selected' : ''}>${c}</option>`).join('')}</select>
  <span class="duo"><select class="sk-input" data-h="key" aria-label="찾을 칸">${[['*'], ...F, ['who']].map(([k]) => `<option value="${k}" ${H.key === k ? 'selected' : ''}>${esc(name(k))}</option>`).join('')}</select><input class="sk-input" id="ht" type="search" list="hv" value="${esc(H.text)}" placeholder="${H.key === '*' ? 'Recipe, 공정 스텝, 담당자, Lot' : esc(name(H.key))} 찾기" aria-label="이력에서 찾기" autocomplete="off"><datalist id="hv">${seen.map(v => `<option value="${esc(v)}">`).join('')}</datalist></span>
  <button class="sk-btn sm" data-do="cond" ${H.text.trim() ? '' : 'disabled'}>${icon('plus')}조건 더하기</button>
  <span class="dates"><input class="sk-input" type="date" data-h="from" value="${H.from}" aria-label="이 날부터"><span>~</span><input class="sk-input" type="date" data-h="to" value="${H.to}" aria-label="이 날까지"></span></div>
  ${H.conds.length ? `<div class="tools">${H.conds.map(([k, t], i) => `<button class="sk-chip" aria-pressed="true" data-uncond="${i}" aria-label="${esc(name(k))} ${esc(t)} 조건 빼기">${esc(name(k))}: ${esc(t)}${icon('x')}</button>`).join('')}<span class="sk-body">모두 맞는 것만 봅니다.</span></div>` : ''}`;
  if (H.view === 'log') {
    const hitRow = r => [r.b, r.a].filter(Boolean).map(x => JSON.parse(x)).some(w => (!H.foup || w.foup === H.foup) && cs.every(([k, t]) => k === 'who' || (k === '*' ? F.map(f => f[0]) : [k]).some(x => has(get(w, x), t))));
    const list = S.logs.filter(x => x.lid === l.id && cs.every(([k, t]) => k !== 'who' || has(x.who, t)) && (!(H.foup || cs.some(c => c[0] !== 'who')) || x.rows.some(hitRow)) && (!H.from || ymd(new Date()) >= H.from) && (!H.to || ymd(new Date()) <= H.to));
    return bar + `<section class="dashboard-surface"><ul class="log">${list.map(x => `<li><span class="mono">${x.day} ${x.at}</span><b>${esc(x.who)}</b><span>${esc(x.text)}</span>${x.undone ? '<span class="sk-meta">되돌림</span>' : x.undo || x.only ? '<span></span>' : `<button class="sk-btn sm" data-undo="${x.id}">${icon('rotate-ccw')}되돌리기</button>`}</li>`).join('') || `<li style="display:block" class="empty-l">${S.logs.some(x => x.lid === l.id) ? '조건에 맞는 것이 없습니다.' : '아직 바뀐 것이 없습니다. 표에서 칸을 고치거나 WAFER를 옮기면 여기에 남습니다.'}</li>`}</ul></section>`;
  }
  const found = all.filter(s => (!H.from || !s.out || ymd(s.out.on) >= H.from) && (!H.to || ymd(s.in.on) <= H.to)).map(s => ({ s, m: cs.map(c => match(s, l, c)) })).filter(x => x.m.every(Boolean)).sort((a, b) => (b.s.out ?? b.s.in).on < (a.s.out ?? a.s.in).on ? -1 : 1);
  const kindOf = s => s.kind ?? 'in', n = k => found.filter(x => kindOf(x.s) === k).length, list = found.filter(x => !H.kind || kindOf(x.s) === H.kind), cols = F;
  // 같은 Lot이 같은 날 같은 길로 들어오고 나갔으면 한 줄. 값이 갈리면 모두 적습니다
  const groups = [...list.reduce((g, x) => { const s = x.s, v = vals(s), key = H.lot && v.lot ? [s.foup, v.lot, v.owner, ymd(s.in.on), s.in.how, s.in.by, s.out && ymd(s.out.on), s.out?.how, s.out?.by].join('|') : g.size; return g.set(key, [...(g.get(key) ?? []), x]); }, new Map()).values()];
  const uniq = a => [...new Set(a.filter(Boolean))], val = (g, k) => { const past = uniq(g.flatMap(x => x.m.filter(p => p !== true && p[0] === k).map(p => p[1]))); return `${uniq(g.map(x => get(vals(x.s), k))).map(esc).join('<br>')}${past.length ? `<small>전에 ${esc(past.join(', '))}</small>` : ''}`; };
  const slots = g => { if (g.length === 1) return g[0].s.slots.join('→'); const n = g.map(x => x.s.slots.at(-1)).sort((a, b) => a - b), out = []; n.forEach(v => { const l = out.at(-1); l && l[1] === v - 1 ? l[1] = v : out.push([v, v]); }); return out.map(([a, b]) => a === b ? a : b === a + 1 ? `${a}, ${b}` : `${a}~${b}`).join(', '); };
  return bar + `<div class="tools"><button class="sk-chip" aria-pressed="${!H.kind}" data-kind="">전체 ${found.length}</button>${Object.entries(KIND).map(([k, t]) => n(k) ? `<button class="sk-chip" aria-pressed="${H.kind === k}" data-kind="${k}">${t} ${n(k)}</button>` : '').join('')}${H.foup || cs.length || H.from || H.to ? '<button class="link" data-do="hclear">조건 모두 지우기</button>' : ''}<label class="lots end"><input type="checkbox" data-h="lot" ${H.lot ? 'checked' : ''}>함께 움직인 Lot 묶기</label></div>
  <section class="dashboard-surface" style="overflow:hidden"><div class="scroll" style="margin-top:-16px;max-height:calc(100vh - 330px)"><table class="sk-table hist"><thead><tr>${H.foup ? '' : '<th>FOUP</th>'}<th>SLOT</th><th class="num">장</th>${cols.map(c => `<th>${esc(c[1])}</th>`).join('')}<th>들어온 날</th><th>나간 날</th></tr></thead><tbody>
  ${groups.slice(0, 300).map(g => { const s = g[0].s; return `<tr class="${s.out ? 'left' : ''}">${H.foup ? '' : `<td><button class="link mono" data-hfoup="${s.foup}">${s.foup}</button></td>`}<td class="mono slots">${slots(g)}</td><td class="num">${g.length}</td>${cols.map(([k]) => `<td class="${k === 'lot' || k === 'recipe' ? 'mono' : ''}">${val(g, k)}${k === 'lot' && g.some(x => vals(x.s).img?.length) ? `<small>사진 ${new Set(g.flatMap(x => vals(x.s).img ?? [])).size}장</small>` : ''}</td>`).join('')}<td><span class="mono">${ymd(s.in.on)}</span><small>${esc(s.in.how)}, ${esc(s.in.by)}</small></td><td>${s.out ? `<span class="mono">${ymd(s.out.on)}</span><small>${esc(s.out.how)}, ${esc(s.out.by)}</small>${s.kind === 'scrap' ? wipe(s) : ''}` : '<span class="sk-status st-in">지금 있음</span>'}</td></tr>`; }).join('') || `<tr><td colspan="${cols.length + 5}"><p class="empty-l">${all.length ? '조건에 맞는 WAFER가 없습니다.' : '아직 들어온 WAFER가 없습니다.'}</p></td></tr>`}</tbody></table></div>${groups.length > 300 ? '<p class="sk-body" style="padding-top:20px">최근 300건입니다. 조건을 더해 좁혀 주십시오.</p>' : ''}</section>`;
}
const boss = l => l.members[0] === ME, home1 = l => teamOf(ME) === l.team;
/** 열에 적힌 값이 있으면 그 까닭을, 없으면 빈 글을 줍니다. 나간 WAFER의 기록에만 있어도 지울 수 없습니다 */
function used(l, k) { const n = WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id && w.f[k]).length; return n ? `${n}장에 값 있음` : STAYS.some(s => s.lid === l.id && s.out && s.vals.f[k]) ? '지난 WAFER의 기록에 값 있음' : ''; }
function addCol(l) {
  const d = ask(`<h2 class="sk-heading" id="dlg-t">열 추가</h2><label class="sk-body" for="cn">이름</label><input class="sk-input" id="cn" name="name" required maxlength="30" placeholder="예: CD 값(nm)" autocomplete="off"><p class="sk-body">이 장부의 모든 FOUP에 생깁니다. 아무도 적지 않았을 때만 지울 수 있습니다.</p><div class="foot"><button class="sk-btn" value="no" formnovalidate>그만두기</button><button class="sk-btn sk-btn--primary" value="ok">추가</button></div>`,
    v => { const n = v.get('name').trim(); commit(l.id, ME, `열 "${n}"을(를) 더함`, [], () => { l.cols.push(['x' + norm(n), n]); }).only = true; render(); toast(`열 "${n}"을(를) 더했습니다.`); });
  const i = d.querySelector('#cn'); i.oninput = () => i.setCustomValidity(!norm(i.value) ? '이름을 적어 주십시오.' : ['slot', 'foup', ...fields(l).flatMap(([k, n]) => [k.replace(/^x/, ''), n])].some(n => norm(n) === norm(i.value)) ? '이미 있는 열입니다.' : ''); i.focus();
}
function delCol(l, k) {
  const c = l.cols.find(c => c[0] === k); if (used(l, k)) { render(); return toast(`그 사이에 "${c[1]}" 열에 값이 적혀 지우지 않았습니다.`); }
  commit(l.id, ME, `열 "${c[1]}"을(를) 지움`, [], () => { l.cols = l.cols.filter(x => x !== c); Object.keys(l.saved).forEach(n => l.saved[n] === k && delete l.saved[n]); }).only = true; render(); toast(`열 "${c[1]}"을(를) 지웠습니다.`);
}
function cfg(l) {
  return `<div class="cfg"><section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">멤버 ${l.members.length}명</h2>${home1(l) ? `<button class="sk-btn sm end" data-do="invite">${icon('plus')}초대</button>` : ''}</div><p class="sk-body">멤버는 이 장부의 모든 FOUP을 보고 고칠 수 있습니다. ${home1(l) ? `${esc(l.team)} 사람은 누구나 서로 초대할 수 있습니다.` : `${esc(l.team)}의 장부라서 초대는 ${esc(l.team)} 사람이 합니다.`}</p><ul>${l.members.map((m, i) => `<li><span class="avatar">${esc(m[0])}</span>${esc(m)}<span class="end sk-value">${teamOf(m) === l.team ? '' : `<span class="sk-status st-out">${esc(teamOf(m) ?? '다른 팀')}</span>`}${i ? '' : ' 관리자'}</span></li>`).join('')}</ul></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">열</h2><button class="sk-btn sm end" data-do="addcol">${icon('plus')}열 추가</button></div><p class="sk-body">SLOT, Lot ID, 담당자는 모든 장부에 있습니다. 나머지는 이 장부에서 정합니다. 한 칸이라도 적힌 열은 지울 수 없습니다.</p><ul>${l.cols.map(([k, n]) => { const u = used(l, k); return `<li>${esc(n)}<span class="end sk-meta">${u || ''}</span>${u ? '' : `<button class="sk-btn sm end" data-delcol="${esc(k)}" aria-label="${esc(n)} 열 지우기">${icon('trash-2')}지우기</button>`}</li>`; }).join('')}</ul></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">표의 SLOT 순서</h2></div><p class="sk-body">쓰던 Excel과 같게 두십시오. 이 장부의 모든 멤버에게 같게 보입니다. FOUP 보기는 실물처럼 늘 맨 위가 25입니다.</p><ul>${[['', 'SLOT 1부터'], ['1', 'SLOT 25부터']].map(([v, t]) => `<li><label class="lots"><input type="radio" name="ord" data-ord="${v}" ${!!l.desc === !!v ? 'checked' : ''}>${t}</label></li>`).join('')}</ul></section></div>`;
}

// ---------- 새 장부와 초대 ----------
function ask(html, done) { const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; d.className = ''; d.returnValue = ''; d.onclose = () => d.returnValue === 'ok' && done(new FormData(d.querySelector('form'))); d.querySelectorAll('[value=no]').forEach(b => { b.type = 'button'; b.onclick = () => d.close('no'); }); d.showModal(); return d; }      // Enter가 첫 단추인 "그만두기"를 누르지 않게
function newBook() {
  const d = ask(`<h2 class="sk-heading" id="dlg-t">새 장부</h2><label class="sk-body" for="bn">이름</label><input class="sk-input" id="bn" name="name" required maxlength="40" placeholder="예: 계측 2파트" autocomplete="off"><p class="sk-body">만든 사람만 볼 수 있는 상태로 시작합니다. 함께 볼 사람은 만든 다음에 초대합니다.</p><div class="foot"><button class="sk-btn" value="no" formnovalidate>그만두기</button><button class="sk-btn sk-btn--primary" value="ok">만들기</button></div>`,
    v => { const l = { id: 'n' + Date.now(), name: v.get('name').trim(), team: teamOf(ME), members: [ME], cols: [...COLS], saved: {} }; LEDGERS.push(l); Object.assign(S, { view: l.id, tab: 'table', editing: false, paste: null }); render(); toast('장부를 만들었습니다. 함께 볼 사람은 설정에서 초대합니다.'); });
  d.querySelector('#bn').focus();
}
function invite(l) {
  const rest = ROSTER[l.team].filter(n => !l.members.includes(n));
  const d = ask(`<h2 class="sk-heading" id="dlg-t">${esc(l.name)}에 초대</h2><p class="sk-body">초대한 사람은 이 장부의 FOUP ${foupsOf(l.id).length}개와 WAFER ${WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id).length}장을 모두 봅니다.</p>
  <input class="sk-input" id="who" type="search" placeholder="${esc(l.team)}에서 이름 찾기" aria-label="이름 찾기" autocomplete="off"><p class="sk-meta">명단은 한 달에 한 번 새로워집니다(${ymd(new Date()).slice(0, 8)}01 기준). 찾는 사람이 없으면 장부 관리자가 사번으로 초대할 수 있습니다.</p><div class="dests">${rest.map(n => `<label class="dest" style="grid-template-columns:auto auto 1fr"><input type="checkbox" name="m" value="${esc(n)}"><span class="avatar">${esc(n[0])}</span><span>${esc(n)}</span></label>`).join('') || `<p class="sk-body">${esc(l.team)} 사람이 모두 멤버입니다.</p>`}</div>
  ${boss(l) ? `<details class="other"><summary>다른 팀 사람 초대</summary><p class="sk-body">다른 팀에는 장부를 보이지 않는 것이 기본입니다. 파견이나 공동 평가처럼 필요할 때만 사번으로 초대하십시오. 관리자만 할 수 있습니다.</p><input class="sk-input mono" name="no" inputmode="numeric" placeholder="사번" aria-label="다른 팀 사람의 사번"></details>` : ''}
  <div class="foot"><button class="sk-btn" value="no">그만두기</button><button class="sk-btn sk-btn--primary" value="ok" disabled>초대</button></div>`, v => {
    const add = [...v.getAll('m'), ...(v.get('no')?.trim() ? [`사번 ${v.get('no').trim()}`] : [])]; if (!add.length) return;
    l.members.push(...add); commit(l.id, ME, `멤버로 초대: ${add.join(', ')}`, [], () => {}); S.logs[0].only = true; render(); toast(`${add.length}명을 초대했습니다. 바로 이 장부를 볼 수 있습니다.`); });
  const f = d.querySelector('form'), ok = f.querySelector('[value=ok]');
  f.oninput = () => { const q = $('#who').value.trim(); f.querySelectorAll('.dest').forEach(x => x.hidden = !!q && !x.innerText.includes(q)); const n = f.querySelectorAll('[name=m]:checked').length + (f.elements.no?.value.trim() ? 1 : 0); ok.disabled = !n; ok.textContent = n ? `${n}명 초대` : '초대'; };
}

// ---------- Excel에서 붙여 넣기 ----------
function takeTable(html, text) {
  const table = html && fromHTML(html), got = table || { rows: parseTSV(text), filled: 0 }, l = ledger(S.paste.lid), size = [got.rows.length, got.rows[0].length], grid = ungrid(got.rows, l.saved); if (grid) got.rows = grid.rows;      // 가로로 늘어선 FOUP은 세로로 편 다음 같은 길로
  if (got.rows.length < 2 && got.rows[0].length < 2) return toast('표를 찾지 못했습니다. Excel에서 제목 줄까지 골라 복사해 주십시오.');
  const h = grid ? 0 : findHeader(got.rows, l.saved); Object.assign(S.paste, { ...got, size, grid, plain: !table, bare: false, h, map: mapColumns(got.rows, h, l.saved), only: 'all', swap: false }); reread();
}
function reread() { const p = S.paste; Object.assign(p, { read: readRows(p.rows, p.h, p.map, p.bare) }); p.order = slotOrder(p.read.rows); judge(p.read.rows, at); foreign(p); render(); }
// 이미 다른 장부에 있는 FOUP은 넣을 수 없습니다. 누구의 어느 장부인지는 말하지 않습니다
const foreign = p => p.read.rows.forEach(r => { const f = foup(r.foup); if (r.state !== 'bad' && f && f.ledger !== p.lid) { r.state = 'bad'; r.why = '이미 등록된 FOUP입니다'; } });
function paste() {
  const p = S.paste, l = ledger(p.lid), top = `<div class="head"><span class="sk-eyebrow">${esc(l.name)}</span><h1 class="sk-page-title">Excel에서 붙여 넣기</h1><div class="end"><button class="sk-btn" data-go="${l.id}">그만두기</button></div></div>`;
  if (!p.rows) return top + `<section class="dashboard-surface"><div class="drop" tabindex="0" id="drop">${icon('clipboard-paste')}<p class="sk-heading">Excel에서 표를 복사한 다음 여기에서 <kbd>Ctrl</kbd> <kbd>V</kbd></p><p class="sk-body">제목 줄까지 함께 복사해 주십시오. 열의 순서와 이름은 달라도 됩니다.</p><div class="tools"><button class="sk-btn" data-do="sample">예시 표로 해 보기</button><button class="sk-btn" data-do="plain">글자만 들어온 예시</button><button class="sk-btn" data-do="grid">FOUP이 가로로 늘어선 예시</button></div></div></section>`;
  const rows = p.read.rows, n = k => rows.filter(r => r.state === k).length, label = { all: '전체', new: '새로 넣음', diff: '바뀜', same: '같음', clash: '자리 겹침', bad: '고칠 것', skip: '대상 아님' };
  const opts = [['foup', 'FOUP ID'], ['slot', 'SLOT'], ['lot', 'Lot ID'], ['owner', '담당자'], ...l.cols, ['new', '새 열로 추가'], ['skip', '넣지 않음']];
  const ready = n('new') + n('diff') + (p.swap ? n('clash') : 0), codes = new Set(rows.filter(r => r.state === 'new' && !foup(r.foup)).map(r => r.foup)), names = p.map.filter(m => m.to === 'new').map(m => m.name);
  const odd = [...new Set(rows.filter(r => r.state === 'skip').map(r => r.foup))], people = new Set(rows.filter(r => r.state !== 'skip').map(r => r.owner).filter(o => o && !l.members.includes(o)));
  const keys = [['lot', 'Lot ID'], ['owner', '담당자'], ...l.cols.filter(c => p.map.some(m => m.to === c[0]))], list = rows.filter(r => p.only === 'all' || r.state === p.only);
  return top + `<section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">열 맞추기</h2><span class="sk-body">${p.size[0]}줄 ${p.size[1]}열을 읽었습니다.${p.grid ? ` 가로로 늘어선 FOUP ${p.grid.foups}개를 세로로 폈습니다.` : ''}${p.order === 'desc' ? ' SLOT이 25부터 적힌 표입니다.' : ''}${p.filled ? ` 병합된 칸 ${p.filled}개를 채웠습니다.` : ''}${p.read.carried ? ` FOUP이 빈 ${p.read.carried}줄은 윗줄을 따랐습니다.` : ''}${p.read.empty ? ` 빈 SLOT ${p.read.empty}줄은 뺐습니다.` : ''}${p.grid?.above || p.read.above ? ` 제목 위의 ${p.grid?.above || p.read.above}줄은 읽지 않았습니다.` : ''}</span><button class="link end" data-do="repaste">다시 붙여 넣기</button></div>
  ${p.grid && p.map.some(m => m.name.startsWith(CELL) && m.to === 'new') ? `<div class="note">${icon('triangle-alert')}<p>FOUP 아래의 칸에 무엇이 적혀 있는지 앱은 모릅니다. "${CELL}"이 Lot ID라면 아래에서 골라 주십시오. 다음부터는 이 장부가 기억합니다.</p></div>` : ''}
  ${p.plain ? `<div class="note">${icon('triangle-alert')}<div><p>글자만 들어와서 어느 칸이 병합됐는지 알 수 없습니다. 병합해서 쓰던 열은 아래에서 "윗줄 값으로"를 켜 주십시오.</p>${p.read.empty || p.bare ? `<label class="lots"><input type="checkbox" id="bare" ${p.bare ? 'checked' : ''}>${p.bare ? 'SLOT 번호만 있는 줄을 윗줄과 같은 WAFER로 봅니다' : `SLOT 번호만 있는 ${p.read.empty}줄을 빈 자리로 보았습니다. 윗줄과 같은 WAFER라면 켜 주십시오`}</label>` : ''}</div></div>` : ''}
  <div class="maps">${p.map.map((m, i) => `<label class="map ${m.to === 'skip' ? 'off' : ''}"><b>${esc(m.name) || `${i + 1}번째 열`}</b><span class="sk-meta">${esc(m.sample.join(', ')) || '값 없음'}</span><select class="sk-input" data-map="${i}">${opts.map(([k, t]) => `<option value="${k}" ${m.to === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select>${p.plain && !['foup', 'slot', 'skip'].includes(m.to) && gaps(p.rows, p.h, i) ? `<span class="lots"><input type="checkbox" id="fill${i}" data-fill="${i}" ${m.fill ? 'checked' : ''}><span>빈 칸 ${gaps(p.rows, p.h, i)}개를 윗줄 값으로</span></span>` : ''}</label>`).join('')}</div></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">넣기 전 확인</h2><div class="tools">${Object.entries(label).map(([k, t]) => { const c = k === 'all' ? rows.length : n(k); return c || k === 'all' ? `<button type="button" class="sk-chip" aria-pressed="${p.only === k}" data-only="${k}">${t} ${c}</button>` : ''; }).join('')}</div></div>
  <div class="scroll" style="max-height:420px;margin-bottom:12px"><table class="sk-table"><thead><tr><th>상태</th><th>FOUP</th><th class="num">SLOT</th>${keys.map(k => `<th>${esc(k[1])}</th>`).join('')}${names.map(x => `<th>${esc(x)} (새 열)</th>`).join('')}</tr></thead><tbody>
  ${list.map(r => { const i = rows.indexOf(r), bad = r.state === 'bad'; return `<tr><td><span class="sk-status sk-status--${{ new: 'ok', bad: 'bad', clash: 'warn', diff: 'warn' }[r.state] ?? ''}" style="${r.state === 'same' ? 'border-color:var(--sk-border)' : ''}">${label[r.state]}</span>${r.why || r.was ? ` <span class="sk-value">${esc(r.why || `지금 ${r.was}`)}</span>` : ''}</td><td class="mono">${bad || r.state === 'skip' ? `<input class="sk-input mono" data-fix="${i}|foup" value="${esc(r.foup)}" aria-label="${r.line}번째 줄 FOUP">` : r.foup}</td><td class="num">${bad ? `<input class="sk-input mono" style="width:64px" data-fix="${i}|slot" value="${esc(r.slotText)}" aria-label="${r.line}번째 줄 SLOT">` : r.slot ?? esc(r.slotText)}</td>${keys.map(([k]) => `<td class="${r.diff?.includes(k) ? 'chg' : ''} ${r.pour.includes(k) ? 'pour' : ''}">${esc(k === 'lot' || k === 'owner' ? r[k] : r.f[k])}</td>`).join('')}${names.map(x => `<td class="${r.pour.includes(x) ? 'pour' : ''}">${esc(r.extra[x])}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
  <div class="foot">${n('clash') ? `<label><input type="checkbox" id="swap" ${p.swap ? 'checked' : ''}>자리가 겹친 ${n('clash')}장은 지금 WAFER를 "나감"으로 두고 넣기</label>` : ''}<span class="sk-body">${[odd.length && `엔지니어 FOUP이 아닌 ${odd.map(esc).join(', ')}의 ${n('skip')}줄은 넣지 않습니다`, p.read.poured && `점선은 윗줄에서 채운 값 ${p.read.poured}개`, codes.size && `새 FOUP ${[...codes].map(esc).join(', ')}`, names.length && `새 열 ${names.map(esc).join(', ')}`, people.size && `멤버가 아닌 담당자 ${[...people].map(esc).join(', ')}: 이름만 적어 둡니다`].filter(Boolean).join(' · ')}</span><button class="sk-btn sk-btn--primary" data-do="import" ${ready ? '' : 'disabled'}>WAFER ${ready}장 넣기</button></div></section>`;
}
function doImport() {
  const p = S.paste, l = ledger(p.lid), rows = p.read.rows.filter(r => r.state === 'new' || r.state === 'diff' || p.swap && r.state === 'clash'), left = p.read.rows.filter(r => r.state === 'bad').length, off = p.read.rows.filter(r => r.state === 'skip').length;
  p.map.filter(m => m.to === 'new').forEach(m => { m.key = 'x' + norm(m.name); if (!l.cols.some(c => c[0] === m.key)) l.cols.push([m.key, m.name]); });
  p.map.forEach(m => { if (m.name && m.to !== 'skip') l.saved[norm(m.name)] = m.key ?? m.to; });          // 다음에는 묻지 않습니다
  if (p.order && l.desc === undefined && !WAFERS.some(w => foup(w.foup)?.ledger === l.id)) l.desc = p.order === 'desc';      // 빈 장부의 첫 붙여 넣기만. 쓰던 장부의 순서를 한 사람이 뒤집지 않게
  const touched = rows.map(r => at(r.foup, r.slot)?.id).filter(Boolean);
  const x = commit(l.id, ME, `Excel에서 WAFER ${rows.length}장을 넣음`, touched, () => rows.flatMap(r => {
    if (!foup(r.foup)) FOUPS.push({ code: r.foup, owner: '', ledger: l.id, sys: null });
    const f = { ...r.f, ...Object.fromEntries(Object.entries(r.extra).map(([k, v]) => ['x' + norm(k), v])) }; let w = at(r.foup, r.slot);
    if (r.state === 'clash') { w.status = 'out'; w = null; }
    if (w) { Object.assign(w.f, f); w.lot = r.lot || w.lot; w.owner = r.owner || w.owner; return []; }
    WAFERS.push({ id: nextId, foup: r.foup, slot: r.slot, lot: r.lot, owner: r.owner, status: 'in', f }); return [nextId++];
  }), { in: '붙여 넣기', out: '자리를 비움' });
  S.view = l.id; S.tab = 'table'; S.paste = null; render(); toast(`WAFER ${rows.length}장을 넣었습니다.${left ? ` 고칠 것 ${left}줄은 넣지 않았습니다.` : ''}${off ? ` 엔지니어 FOUP이 아닌 ${off}줄은 뺐습니다.` : ''}`, x); $('.new')?.scrollIntoView({ block: 'center' });
}

// ---------- 칸 고치기: 본 값이 지금 값과 같을 때만 저장 ----------
const put = (w, k, v) => { k === 'lot' || k === 'owner' ? w[k] = v : w.f[k] = v; }, cellsOf = r => [...r.querySelectorAll('[data-c]')];
const fill = ([c, s]) => { const w = { id: nextId++, foup: c, slot: +s, lot: '', owner: ME, status: 'in', f: {} }; WAFERS.push(w); return w; };      // 빈 SLOT에 적으면 담당자는 나
const parts = td => { const [key, k] = td.dataset.c.split('|'), h = key.includes('.') && key.split('.'), w = h ? at(h[0], +h[1]) : WAFERS.find(w => w.id === +key); return { k, w, hole: w ? null : h }; };      // 방금 채운 빈 자리는 그 WAFER로 봄
function openCell(td, typed) {
  if (td.classList.contains('na')) return; const p = parts(td), from = p.w ? get(p.w, p.k) : '', l = ledger(foup(p.w ? p.w.foup : p.hole[0]).ledger); S.edit = { ...p, from, td }; td.classList.add('ed');
  td.innerHTML = `<input value="${esc(typed ?? from)}" aria-label="값" ${p.k === 'owner' ? 'list="mem"' : ''}>${p.k === 'owner' ? `<datalist id="mem">${l.members.map(m => `<option value="${esc(m)}">`).join('')}</datalist>` : ''}`; const i = td.firstChild; i.focus(); typed === undefined ? i.select() : i.setSelectionRange(9999, 9999);
  let done = false; const end = (save, dir) => { if (done) return; done = true; const v = i.value.trim(); S.edit = null; if (save && v !== from) saveCell(p, from, v); const c = td.dataset.c; if (dir === 'blur' && !S.clash) { td.classList.remove('ed'); td.innerHTML = `<span>${esc(p.hole ? v : get(p.w, p.k))}</span>`; return; } render(); focusCell(c, dir); };
  S.edit.stop = () => end(false); i.onblur = () => end(true, 'blur');   // 다른 단추를 누르는 중일 수 있어 화면을 통째로 다시 그리지 않습니다
  i.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); end(true, 'down'); } if (e.key === 'Tab') { e.preventDefault(); end(true, e.shiftKey ? 'left' : 'right'); } if (e.key === 'Escape') end(false); e.stopPropagation(); };
}
function saveCell({ w, k, hole }, from, v) {
  const lid = foup(w ? w.foup : hole[0]).ledger, name = fields(ledger(lid)).find(c => c[0] === k)[1];
  if (hole) return commit(lid, ME, `${hole[0]} SLOT ${hole[1]}에 WAFER를 넣음`, [], () => { const n = fill(hole); put(n, k, v); return [n.id]; });
  if (get(w, k) !== from) { S.clash = { id: w.id, k, w, mine: v, now: get(w, k), who: S.logs[0].who }; return; }
  commit(lid, ME, `${w.foup} SLOT ${w.slot} ${name}: ${from || '빈 칸'} → ${v || '빈 칸'}`, [w.id], () => { put(w, k, v); });
}
function focusCell(c, dir) {
  const [key, k] = c.split('|'), h = key.split('.'), w = h[1] && at(h[0], +h[1]); let td = document.querySelector(`[data-c="${w ? w.id : key}|${k}"]`); if (!td) return;
  if (dir && dir !== 'blur') { const rows = [...document.querySelectorAll('[data-row]')], y = rows.indexOf(td.closest('[data-row]')), x = cellsOf(rows[y]).indexOf(td), side = { left: -1, right: 1 }[dir]; td = (side ? cellsOf(rows[y])[x + side] : cellsOf(rows[y + (dir === 'down' ? 1 : -1)] ?? rows[y])[x]) ?? td; }
  td.focus({ preventScroll: true }); td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function pasteCells(c, text) {      // 표 안에 붙여 넣기: 고른 칸부터 아래로 오른쪽으로. 빈 SLOT이면 WAFER가 생김
  const td = document.querySelector(`[data-c="${c}"]`), rows = [...document.querySelectorAll('[data-row]')], y = rows.indexOf(td.closest('[data-row]')), x = cellsOf(rows[y]).indexOf(td), by = new Map(); let n = 0, last;
  parseTSV(text).forEach((r, i) => r.forEach((v, j) => { const t = rows[y + i] && cellsOf(rows[y + i])[x + j]; if (!t || t.classList.contains('na')) return; const p = parts(t); if (p.w ? get(p.w, p.k) === v : !v) return; n++; const lid = foup(p.w ? p.w.foup : p.hole[0]).ledger; by.set(lid, [...(by.get(lid) ?? []), [p, v]]); }));
  by.forEach((jobs, lid) => { last = commit(lid, ME, `칸 ${jobs.length}개를 붙여 넣음`, [...new Set(jobs.flatMap(([p]) => p.w ? [p.w.id] : []))], () => { const made = {}; jobs.forEach(([p, v]) => put(p.w ?? (made[p.hole] ??= fill(p.hole)), p.k, v)); return Object.values(made).map(w => w.id); }); });
  render(); focusCell(c); if (n) toast(`칸 ${n}개를 바꿨습니다.`, by.size === 1 && last);
}

// ---------- 사진: 원본은 하나, WAFER에는 번호만 ----------
const PIC_OK = 'image/png,image/jpeg,image/webp', PIC_MAX = 10e6;
async function attach(ids, files) {
  const add = []; let bad = 0; document.activeElement?.matches('[data-c] input') && document.activeElement.blur();      // 적던 칸을 먼저 저장
  for (const f of files) {
    try { if (!PIC_OK.includes(f.type) || !f.type || f.size > PIC_MAX) throw 0; (await createImageBitmap(f)).close(); } catch { bad++; continue; }      // 이름이 아니라 실제로 열리는지를 봅니다
    const id = 'p' + (PICS.size + 1); PICS.set(id, { url: URL.createObjectURL(f), by: ME, on: new Date().toISOString() }); add.push(id);
  }
  const no = bad ? `${bad}개는 사진으로 열리지 않아 뺐습니다. PNG, JPEG, WebP를 10 MB까지 받고, DRM으로 잠긴 파일은 열리지 않습니다.` : '';
  if (!add.length) return toast(no);
  const ws = ids.map(i => WAFERS.find(w => w.id === i)), where = ws.length === 1 ? `${ws[0].foup} SLOT ${ws[0].slot}` : `WAFER ${ws.length}장`;
  const x = commit(foup(ws[0].foup).ledger, ME, `${where}에 사진 ${add.length}장을 붙임`, ids, () => { ws.forEach(w => { w.img = [...(w.img ?? []), ...add]; }); });
  render(); if (S.slot) slotDialog(...S.slot); toast(`${where}에 사진 ${add.length}장을 붙였습니다. ${no}`, x);
}
function showPic(wid, pid) {
  const d = $('#pic'), w = WAFERS.find(w => w.id === +wid), p = PICS.get(pid), here = w?.status === 'in' && w.img?.includes(pid);
  d.innerHTML = `<form method="dialog"><img src="${p.url}" alt="${esc(w ? `${w.foup} SLOT ${w.slot} ${w.lot}의 사진` : '지난 WAFER의 사진')}"><div class="foot"><span class="sk-body">${esc(p.by)}, ${ymd(p.on)}에 붙임</span>${here ? `<button type="button" class="sk-btn" data-unpic="${wid}|${pid}">${icon('trash-2')}빼기</button>` : ''}<button class="sk-btn sk-btn--primary">닫기</button></div></form>`; d.showModal();
}
function unpic(wid, pid) { const w = WAFERS.find(w => w.id === +wid), x = commit(foup(w.foup).ledger, ME, `${w.foup} SLOT ${w.slot}에서 사진 1장을 뺌`, [w.id], () => { w.img = w.img.filter(p => p !== pid); }); $('#pic').close(); render(); if (S.slot) slotDialog(...S.slot); toast('사진을 뺐습니다.', x); }

// ---------- 옮기기와 폐기 ----------
function place(ids, code) { const free = Array.from({ length: 25 }, (_, i) => i + 1).filter(s => !at(code, s)), ws = ids.map(i => WAFERS.find(w => w.id === i)).sort((a, b) => a.slot - b.slot), out = []; ws.forEach(w => { const i = free.indexOf(w.slot); if (i >= 0) { out.push([w, w.slot]); free.splice(i, 1); } else out.push([w, null]); }); out.forEach(o => o[1] ??= free.shift()); return out; }
function move(ids, code, slot) {
  const w0 = WAFERS.find(w => w.id === ids[0]), from = foup(w0.foup), plan = slot ? [[w0, slot]] : place(ids, code);
  const to = ledger(foup(code).ledger);
  if (to.id !== from.ledger) {          // WAFER 한 줄은 한 장부에만 속합니다. 저쪽에 새 줄을 만들고 이쪽은 "나감"으로 둡니다
    const src = ledger(from.ledger), lost = src.cols.filter(c => !to.cols.some(t => t[1] === c[1]) && plan.some(([w]) => w.f[c[0]])).map(c => c[1]);
    commit(src.id, ME, `WAFER ${ids.length}장이 다른 장부로 나감`, ids, () => { plan.forEach(([w]) => { w.status = 'out'; }); }, { out: '다른 장부로' });
    commit(to.id, ME, `WAFER ${ids.length}장이 다른 장부에서 들어옴`, [], () => plan.map(([w, s]) => { const f = Object.fromEntries(to.cols.flatMap(t => { const c = src.cols.find(c => c[1] === t[1]); return c && w.f[c[0]] ? [[t[0], w.f[c[0]]]] : []; })); WAFERS.push({ id: nextId, foup: code, slot: s, lot: w.lot, owner: w.owner, status: 'in', f, img: w.img }); return nextId++; }), { in: '다른 장부에서' });
    S.sel.clear(); render(); return toast(`WAFER ${ids.length}장을 ${to.name}의 ${code}(으)로 옮겼습니다.${lost.length ? ` 그 장부에 없는 열(${lost.join(', ')})은 따라가지 않았습니다.` : ''} 전산에서도 옮겨 주십시오.`);
  }
  const text = ids.length === 1 ? `${w0.foup} SLOT ${w0.slot} → ${code} SLOT ${plan[0][1]}` : `WAFER ${ids.length}장을 ${code}(으)로 옮김`;
  const x = commit(from.ledger, ME, text, ids, () => { plan.forEach(([w, s]) => { w.foup = code; w.slot = s; }); }); S.sel.clear(); render(); toast(`${text}. 전산에서도 옮겨 주십시오.`, x);
}
function moveDialog() {
  const ids = [...S.sel], d = $('#dlg'), src = new Set(ids.map(i => WAFERS.find(w => w.id === i).foup));
  d.className = '';
  d.innerHTML = `<form method="dialog"><h2 class="sk-heading" id="dlg-t">WAFER ${ids.length}장을 어디로 옮길까요?</h2><div class="dests">${FOUPS.filter(f => !(src.size === 1 && src.has(f.code))).map(f => { const n = 25 - inside(f.code).length, no = n < ids.length; return `<label class="dest ${no ? 'no' : ''}"><input type="radio" name="to" value="${f.code}" ${no ? 'disabled' : ''}><span class="code">${f.code}</span><span>${esc(f.owner || 'FOUP 소유자 미정')}, ${esc(ledger(f.ledger).name)}</span><span>${n}칸 비어 있음</span></label>`; }).join('')}</div>
  <label class="dest" style="grid-template-columns:auto 1fr"><input type="radio" name="to" value="*"><span>내 장부에 없는 곳으로 나감</span></label><p class="sk-body">SLOT은 지금과 같은 번호로 두고, 차 있으면 가장 낮은 빈 자리에 둡니다.</p><div class="foot"><button class="sk-btn" value="no">그만두기</button><button class="sk-btn sk-btn--primary" value="ok" disabled>옮기기</button></div></form>`;
  const f = d.querySelector('form'); f.onchange = () => f.querySelector('[value=ok]').disabled = false;
  d.onclose = () => { const to = new FormData(f).get('to'); if (d.returnValue !== 'ok' || !to) return; to === '*' ? leave(ids, 'out', '장부 밖으로 내보냄') : move(ids, to); };
  d.returnValue = ''; d.showModal();
}
function leave(ids, status, word) { const w = WAFERS.find(w => w.id === ids[0]), x = commit(foup(w.foup).ledger, ME, `WAFER ${ids.length}장을 ${word}`, ids, () => { ids.forEach(i => { const w = WAFERS.find(w => w.id === i); w.status = status; w.gone = { on: new Date().toISOString(), by: ME }; }); }); S.sel.clear(); render(); toast(`WAFER ${ids.length}장을 ${word}. ${status === 'scrap' ? '기록은 1년 동안 이력에 남습니다.' : '기록은 이력에 남습니다.'}`, x); }

// ---------- 다른 사람이 고침 ----------
function remote() {
  if (!ledger(S.view) && !S.edit) { S.view = 'a'; S.tab = 'table'; render(); }
  const l = ledger(S.edit?.w ? foup(S.edit.w.foup).ledger : ledger(S.view) ? S.view : 'a'), who = l.members.find(m => m !== ME), e = S.edit; S.synced = '방금';
  if (!who) return toast('혼자 쓰는 장부라 고칠 다른 사람이 없습니다.');
  if (e?.w) { const v = e.k === 'owner' ? who : e.k === 'lot' ? 'LOT-R7700' : '재측정 완료'; commit(l.id, who, `${e.w.foup} SLOT ${e.w.slot} 값을 바꿈`, [e.w.id], () => { e.k === 'lot' || e.k === 'owner' ? e.w[e.k] = v : e.w.f[e.k] = v; }); return toast(`${who} 님이 지금 고치는 칸을 먼저 바꿨습니다. Enter로 저장해 보십시오.`); }
  const ws = WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id && w.owner === who).slice(0, 3);
  commit(l.id, who, `${ws[0].foup} WAFER ${ws.length}장의 평가 내용을 적음`, ws.map(w => w.id), () => { ws.forEach(w => w.f.eval = '재측정 완료, 기준 안'); }); render(); $('.new')?.scrollIntoView({ block: 'center' }); toast(`${who} 님이 WAFER ${ws.length}장을 고쳤습니다.`);
}

// ---------- 이벤트 ----------
document.addEventListener('click', e => {
  if (S.editing && e.target.closest('[data-c]')) return;
  const b = e.target.closest('[data-pic],[data-unpic],[data-delcol],[data-slog],[data-go],[data-tab],[data-hist],[data-kind],[data-uncond],[data-hfoup],[data-flip],[data-do],[data-jump],[data-pick],[data-only],[data-undo],#theme,#remote'); if (!b) return; const d = b.dataset;
  if (d.pic) return showPic(...d.pic.split('|')); if (d.unpic) return unpic(...d.unpic.split('|')); if (d.delcol) return delCol(ledger(S.view), d.delcol); if (d.slog) { const [c, n] = d.slog.split('|'); return slotDialog(c, +n); } if (b.id === 'remote') return remote(); if (b.id === 'theme') { document.documentElement.classList.toggle('dark'); return render(); }
  if (d.go) { e.preventDefault(); S.editing = false; S.sel.clear(); S.clash = null; S.paste = null; if (S.view !== d.go) Object.assign(S.H, { foup: '', kind: '', key: '*', text: '', conds: [], from: '', to: '' }); S.view = d.go; } else if (d.tab) { S.tab = d.tab; if (!['table', 'foup'].includes(d.tab)) S.editing = false; } else if (d.hist) S.H.view = d.hist; else if ('kind' in d) S.H.kind = d.kind; else if (d.uncond) S.H.conds.splice(+d.uncond, 1);
  else if (d.hfoup) { S.view = foup(d.hfoup).ledger; S.editing = false; S.tab = 'log'; Object.assign(S.H, { view: 'stay', foup: d.hfoup, kind: '' }); } else if (d.flip) S[d.flip] = !S[d.flip]; else if (d.only) S.paste.only = d.only;
  else if (d.pick) { const only = S.sel.size === 1 && S.sel.has(+d.pick); S.sel.clear(); if (!only) S.sel.add(+d.pick); render(); return $(`[data-pick="${d.pick}"]`)?.focus({ preventScroll: true }); } else if (d.undo) return undo(S.logs.find(x => x.id === +d.undo));
  else if (d.jump) { Object.assign(S, { view: foup(d.jump).ledger, tab: 'foup', editing: false, q: '', mine: false, gap: false, off: false }); render(); return $(`#g-${d.jump}`).scrollIntoView({ block: 'center' }); }
  else if (d.do) { const c = S.clash; switch (d.do) {
    case 'paste': S.paste = { lid: S.view }; S.view = 'paste'; S.sel.clear(); render(); return $('#drop').focus(); case 'repaste': S.paste = { lid: S.paste.lid }; break; case 'sample': return takeTable(SAMPLE.html, ''); case 'plain': return takeTable('', SAMPLE.text); case 'grid': return takeTable('', GRID); case 'import': return doImport();
    case 'edit': return setEdit(!S.editing); case 'addcol': return addCol(ledger(S.view)); case 'addfoup': return addFoup(ledger(S.view));
    case 'move': return moveDialog(); case 'scrap': return leave([...S.sel], 'scrap', '폐기로 표시함'); case 'cond': addCond(); break; case 'hclear': Object.assign(S.H, { foup: '', kind: '', key: '*', text: '', conds: [], from: '', to: '' }); break;
    case 'newbook': return newBook(); case 'invite': return invite(ledger(S.view)); case 'stub': return toast('시안에서는 동작하지 않습니다.'); case 'unsel': S.sel.clear(); break; case 'theirs': S.clash = null; break; case 'ours': S.clash = null; saveCell(c, c.now, c.mine); break;
    case 'copy': { const t = [...document.querySelectorAll('#sheet tr')].map(tr => tr.querySelector('.code') ? null : [...tr.children].slice(0, -2).map(x => x.innerText.trim()).join('\t')).filter(x => x !== null).join('\n'); navigator.clipboard?.writeText(t).then(() => toast('보이는 표를 복사했습니다. Excel에 붙여 넣을 수 있습니다.'), () => toast('복사하지 못했습니다.')); return; } } }
  render();
});
document.addEventListener('change', e => { const d = e.target.dataset; if ('ord' in d) { const l = ledger(S.view); commit(l.id, ME, `표의 SLOT 순서를 ${d.ord ? 25 : 1}부터로 바꿈`, [], () => { l.desc = !!d.ord; }).only = true; render(); } if (d.sel) { e.target.checked ? S.sel.add(+d.sel) : S.sel.delete(+d.sel); render(); $(`[data-sel="${d.sel}"]`)?.focus({ preventScroll: true }); } if (d.map) { const m = S.paste.map; if (!['new', 'skip'].includes(e.target.value)) m.forEach(x => { if (x.to === e.target.value) x.to = x.name ? 'new' : 'skip'; }); m[d.map].to = e.target.value; if (e.target.value === 'new') m[d.map].name ||= `${+d.map + 1}번째 열`; reread(); }
  if (e.target.id === 'bare') { S.paste.bare = e.target.checked; reread(); } if (d.fill) { S.paste.map[d.fill].fill = e.target.checked; reread(); }
  if (e.target.id === 'swap') { S.paste.swap = e.target.checked; render(); } if (d.fix) { const [i, k] = d.fix.split('|'), r = S.paste.read.rows[i]; if (k === 'foup') r.foup = e.target.value.trim().toUpperCase(); else { r.slotText = e.target.value; r.slot = readSlot(e.target.value); } judge(S.paste.read.rows, at); foreign(S.paste); render(); } });
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; if (e.isComposing) return; render(); const q = $('#q'); q.focus(); q.setSelectionRange(99, 99); } });
document.addEventListener('input', e => { if (e.target.id === 'ht') { S.H.text = e.target.value; if (!e.isComposing) typed(); } });
document.addEventListener('change', e => { const k = e.target.dataset.h; if (k) { S.H[k] = k === 'lot' ? e.target.checked : e.target.value; render(); document.querySelector(k === 'key' ? '#ht' : `[data-h="${k}"]`)?.focus(); } });
document.addEventListener('compositionend', e => { if (e.target.id === 'ht') typed(); if (e.target.id === 'q') { render(); $('#q').focus(); } });
function setEdit(on, c) {      // 줄이 늘거나 넓어져도 보던 FOUP에 머뭅니다
  const top = [...document.querySelectorAll('[id^="g-"]')], i = top.findIndex(g => g.getBoundingClientRect().bottom > 130), at0 = scroller()?.scrollTop || scrollY; S.editing = on; S.sel.clear(); render();
  if (c) { focusCell(c); openCell(document.querySelector(`[data-c="${c}"]`)); } else if (at0 > 40 && top[i]) document.getElementById(top[i].id)?.scrollIntoView({ block: 'start' });
}
// 누르는 순간에 엽니다. 떼는 순간(click)에 열면, 앞 칸이 저장되며 표가 움직여 누른 칸을 놓칩니다
document.addEventListener('mousedown', e => { const box = S.editing && e.button === 0 && e.target.closest('[data-c]'); if (!box || box.querySelector('input')) return; e.preventDefault(); const c = box.dataset.c; document.activeElement.blur(); const td = document.querySelector(`[data-c="${c}"]`); if (td) openCell(td); });
document.addEventListener('dblclick', e => { const td = e.target.closest('[data-c]'); if (td && !S.editing) setEdit(true, td.dataset.c); });
document.addEventListener('keydown', e => {
  const td = e.target.closest?.('[data-c]'); if (!td || S.edit || e.ctrlKey || e.metaKey) return; const c = td.dataset.c, dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key], open = e.key === 'Enter' || e.key === 'F2', types = e.key.length === 1 || e.key === 'Process';
  if (dir) { e.preventDefault(); focusCell(c, dir); }
  else if (!S.editing) { if (open) { e.preventDefault(); setEdit(true, c); } else if (types || e.key === 'Delete') { e.preventDefault(); hint(); } }
  else if (open) { e.preventDefault(); openCell(td); }
  else if (e.key === 'Delete') { const p = parts(td); if (p.w && !td.classList.contains('na') && get(p.w, p.k)) { saveCell(p, get(p.w, p.k), ''); render(); focusCell(c); } }
  else if (types) openCell(td, '');
});
document.addEventListener('paste', e => {
  const c = e.clipboardData, text = c.getData('text/plain'), pics = [...c.files].filter(f => f.type.startsWith('image/')), td = e.target.closest?.('[data-c]');
  if (S.view === 'paste' && !S.paste.rows) { e.preventDefault(); return takeTable(c.getData('text/html'), text); }
  if ($('#dlg').open) { const w = S.slot && at(...S.slot); if (w && pics.length) { e.preventDefault(); attach([w.id], pics); } return; }
  if (text) {      // Excel에서 복사하면 글과 그림이 함께 옵니다. 표에서는 글이 먼저입니다
    if (!td || e.target.matches('input') && !/[\t\n]/.test(text.trim())) return; e.preventDefault(); if (!S.editing) return hint(); const key = td.dataset.c; S.edit?.stop(); return pasteCells(key, text);
  }
  if (!pics.length) return; e.preventDefault(); const w = td && parts(td).w, ids = w ? [w.id] : [...S.sel]; ids.length ? attach(ids, pics) : toast('사진을 붙일 WAFER의 칸을 먼저 누르십시오.');
});
document.addEventListener('change', e => { const w = e.target.dataset.file; if (w) attach([+w], [...e.target.files]); });
const typed = () => { render(); const i = $('#ht'); i.focus(); i.setSelectionRange(99, 99); };
function addCond() { const t = S.H.text.trim(); if (t) S.H.conds.push([S.H.key, t]); S.H.text = ''; }
document.addEventListener('keydown', e => { if (e.target.id === 'ht' && e.key === 'Enter' && !e.isComposing) { addCond(); typed(); } });
$('#remote').addEventListener('mousedown', e => e.preventDefault());       // 고치던 칸을 잃지 않게
let drag; document.addEventListener('dragstart', e => { drag = +e.target.dataset?.drag; e.dataTransfer.effectAllowed = 'move'; });
const spot = e => e.dataTransfer.types.includes('Files') ? e.target.closest?.('[data-drop],[data-w]:not([data-w=""])') : drag ? e.target.closest?.('[data-hole]') : null;
document.addEventListener('dragover', e => { const h = spot(e); document.querySelectorAll('.over').forEach(x => x !== h && x.classList.remove('over')); if (e.dataTransfer.types.includes('Files')) e.preventDefault();      // 빗나가도 브라우저가 그 파일로 넘어가지 않게
  if (h) { e.preventDefault(); h.classList.add('over'); } });
document.addEventListener('drop', e => {
  const h = spot(e); document.querySelectorAll('.over').forEach(x => x.classList.remove('over'));
  if (e.dataTransfer.types.includes('Files')) { e.preventDefault(); if (S.view === 'paste') return toast('파일은 읽지 않습니다. Excel에서 표를 복사해 붙여 넣어 주십시오.'); if (!h) return toast('WAFER가 있는 줄 위에 놓아 주십시오.'); const id = +(h.dataset.drop ?? h.dataset.w); return attach(S.sel.has(id) ? [...S.sel] : [id], [...e.dataTransfer.files]); }
  if (h && drag) { e.preventDefault(); const [c, s] = h.dataset.hole.split('|'); move([drag], c, +s); } drag = 0;
});
render();
