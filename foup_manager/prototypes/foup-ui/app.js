/*
  PROTOTYPE (버릴 코드). 화면의 흐름과 규칙을 눈으로 보려고 만든 것입니다. 규칙은 docs/ui/03-screens.md에 있습니다.
  붙여 넣은 표는 이 페이지의 메모리에만 있고 어디로도 보내지 않습니다.
*/
const $ = s => document.querySelector(s), esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c]);
const icon = n => `<svg class="ic" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n]}</svg>`;
const S = { view: 'home', tab: 'table', hist: 'log', q: '', mine: false, gap: false, empties: false, off: false, sel: new Set(), fresh: new Set(), edit: null, clash: null, paste: null, logs: [], synced: '방금' };
const ledger = id => LEDGERS.find(l => l.id === id), foup = c => FOUPS.find(f => f.code === c), at = (c, s) => WAFERS.find(w => w.status === 'in' && w.foup === c && w.slot === s);
const inside = c => WAFERS.filter(w => w.status === 'in' && w.foup === c), foupsOf = l => FOUPS.filter(f => f.ledger === l), get = (w, k) => k === 'lot' || k === 'owner' ? w[k] : w.f[k] ?? '';
const off = f => !f.stale && f.sys !== null && f.sys !== inside(f.code).length, clock = () => new Date().toTimeString().slice(0, 5);

// ---------- 바꾸는 길은 하나: 바꾸고, 전후를 묶음 하나로 남깁니다 ----------
const snap = w => w && JSON.stringify(w);
function commit(lid, who, text, ids, fn) {
  const before = new Map(ids.map(i => [i, snap(WAFERS.find(w => w.id === i))])), made = fn() ?? [];
  made.forEach(i => before.set(i, undefined));
  const log = { id: S.logs.length + 1, day: ymd(new Date()).slice(5), at: clock(), who, lid, text, rows: [...before].map(([id, b]) => ({ id, b, a: snap(WAFERS.find(w => w.id === id)) })) };
  log.rows.forEach(r => { const [b, a] = [r.b, r.a].map(x => x && JSON.parse(x)); if (b?.foup !== a?.foup || b?.status !== a?.status) [b, a].forEach(w => w && (foup(w.foup).stale = true)); });   // 전산 값이 이 변경보다 오래됐으므로 다시 읽을 때까지 견주지 않습니다
  S.logs.unshift(log); S.fresh = new Set(log.rows.map(r => r.id)); setTimeout(() => S.fresh.clear(), 2600);
  return log;
}
function undo(log) {   // 그 뒤에 다시 바뀐 WAFER는 건너뜁니다. 자리를 바꾼 묶음은 서로 걸려 있어 전부 아니면 전무입니다
  let done = 0, skipped = 0; const later = new Set(S.logs.slice(0, S.logs.indexOf(log)).filter(x => !x.undone && !x.undo).flatMap(x => x.rows.map(r => r.id)));
  const moved = log.rows.some(r => { const [b, a] = [r.b, r.a].map(x => x && JSON.parse(x)); return b && (b.foup !== a.foup || b.slot !== a.slot || b.status !== a.status); });
  const back = log.rows.filter(r => { const b = r.b && JSON.parse(r.b), there = b && b.status === 'in' && at(b.foup, b.slot); const ok = !later.has(r.id) && (!there || log.rows.some(x => x.id === there.id)); ok ? done++ : skipped++; return ok; });
  if (moved && skipped) return toast(`그 뒤에 ${skipped}장이 바뀌거나 자리가 차서 되돌리지 않았습니다.`);
  const x = commit(log.lid, ME, `되돌림: ${log.text}`, back.map(r => r.id), () => back.forEach(r => { const i = WAFERS.findIndex(w => w.id === r.id); r.b ? WAFERS[i] = JSON.parse(r.b) : WAFERS[i].status = 'undone'; }));
  log.undone = x.undo = true; render(); toast(`${done}장을 되돌렸습니다.` + (skipped ? ` ${skipped}장은 그 뒤에 바뀌어 그대로 두었습니다.` : ''));
}
let toastT; function toast(text, log) { const t = $('#toast'); t.hidden = false; t.innerHTML = `<span>${esc(text)}</span>` + (log ? '<button type="button">되돌리기</button>' : ''); if (log) t.querySelector('button').onclick = () => undo(log); clearTimeout(toastT); toastT = setTimeout(() => t.hidden = true, 7000); }

// ---------- 조각 ----------
const count = f => { const n = inside(f.code).length; return off(f) ? `<span class="sk-status sk-status--warn">장부 ${n} · 전산 ${f.sys}</span>` : `<span class="sk-meta">${f.stale ? '바꾼 뒤 전산 확인 전' : f.sys === null ? '전산 확인 전' : '전산과 같음'}</span>`; };
const mini = c => `<div class="mini" role="img" aria-label="${c} 25칸 가운데 ${inside(c).length}칸 사용">${Array.from({ length: 25 }, (_, i) => { const w = at(c, 25 - i); return `<i class="${!w ? 'e' : w.owner === ME ? 'm' : ''}"></i>`; }).join('')}</div>`;
const pill = (on, attr, label, ic) => `<button type="button" class="sk-nav-pill" aria-pressed="${on}" ${attr}>${ic ? icon(ic) : ''}${label}</button>`;
const chip = (key, label) => `<button type="button" class="sk-chip" aria-pressed="${S[key]}" data-flip="${key}">${label}</button>`;
const hit = w => (!S.mine || w.owner === ME) && (!S.q || [w.foup, w.lot, w.owner, ...Object.values(w.f)].join(' ').toLowerCase().includes(S.q.toLowerCase()));
const shown = l => foupsOf(l.id).filter(f => (!S.gap || inside(f.code).length < 25) && (!S.off || off(f)));

// ---------- 화면 ----------
function render() {
  $('#nav').innerHTML = pill(S.view === 'home', 'data-go="home"', '내 WAFER') + LEDGERS.map(l => pill(S.view === l.id || S.paste?.lid === l.id && S.view === 'paste', `data-go="${l.id}"`, esc(l.name))).join('') + `<button type="button" class="sk-btn ghost sm" data-do="newbook">${icon('plus')}새 장부</button>`;
  $('#app').innerHTML = S.view === 'home' ? home() : S.view === 'paste' ? paste() : book(ledger(S.view));
  const n = S.sel.size; $('#bar').hidden = !n;
  if (n) $('#bar').innerHTML = `<b>WAFER ${n}장</b><button class="sk-btn sk-btn--primary" data-do="move">${icon('arrow-right')}옮기기</button><button class="sk-btn" data-do="scrap">${icon('trash-2')}폐기</button><button class="sk-btn ghost" data-do="unsel" aria-label="선택 해제">${icon('x')}</button>`;
  $('#theme').innerHTML = icon(document.documentElement.classList.contains('dark') ? 'sun' : 'moon');
}
function home() {
  const mine = WAFERS.filter(w => w.status === 'in' && w.owner === ME), where = new Set(mine.map(w => w.foup));
  const warn = FOUPS.filter(off);
  return `<div class="head"><h1 class="sk-page-title">내 WAFER</h1><span class="sk-body">FOUP ${where.size}개에 ${mine.length}장이 있습니다.</span></div>
  <div class="two"><section class="dashboard-surface" style="overflow:hidden"><div class="scroll" style="margin-top:-16px"><table class="sk-table"><thead><tr><th>FOUP</th><th class="num">SLOT</th><th>Lot ID</th><th>공정 스텝</th><th>목적</th><th>Recipe</th><th>장부</th></tr></thead><tbody>
  ${mine.map((w, i) => { const f = foup(w.foup), first = mine[i - 1]?.foup !== w.foup; return `<tr><td class="mono">${first ? `<button class="link mono" data-jump="${w.foup}">${w.foup}</button>` : ''}</td><td class="num">${w.slot}</td><td class="mono">${esc(w.lot)}</td><td>${esc(w.f.step)}</td><td>${esc(w.f.purpose)}</td><td class="mono">${esc(w.f.recipe)}</td><td>${first ? esc(ledger(f.ledger).name) : ''}</td></tr>`; }).join('')}
  </tbody></table></div></section>
  <div class="side"><section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">내 FOUP</h2></div>
  ${FOUPS.filter(f => f.owner === ME).map(f => { const n = inside(f.code).length, others = inside(f.code).filter(w => w.owner !== ME).length; return `<div class="mine-f">${mini(f.code)}<div><button class="link code" data-jump="${f.code}">${f.code}</button><span class="sk-body">${n}칸 사용, ${25 - n}칸 비어 있음</span><span class="sk-meta">${others ? `다른 사람의 WAFER ${others}장` : '내 WAFER만 있음'}</span></div></div>`; }).join('')}</section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">확인할 FOUP</h2></div><ul class="todo">${warn.map(f => { const n = inside(f.code).length; return `<li><span><button class="link mono" data-jump="${f.code}">${f.code}</button> 주인 ${esc(f.owner)}</span><span>장부에는 ${n}장, 전산에는 ${f.sys}장입니다. ${n > f.sys ? '나간 WAFER가 장부에 남아 있을 수 있습니다.' : '들어온 WAFER가 장부에 없을 수 있습니다.'}</span></li>`; }).join('') || '<li>전산과 다른 FOUP이 없습니다.</li>'}</ul></section></div></div>`;
}
function book(l) {
  const tabs = [['table', '표', 'table-2'], ['foup', 'FOUP', 'archive'], ['log', '이력', 'history'], ['cfg', '설정', 'settings-2']];
  const tools = S.tab === 'table' || S.tab === 'foup' ? `<div class="tools"><input class="sk-input" id="q" type="search" placeholder="Lot, Recipe, 담당자 찾기" aria-label="장부에서 찾기" value="${esc(S.q)}">${chip('mine', '내 WAFER만')}${chip('gap', '빈 자리 있는 FOUP')}${chip('off', '전산과 다른 FOUP')}${S.tab === 'table' ? chip('empties', '빈 SLOT 함께') + `<button class="sk-btn sm end" data-do="copy">${icon('copy')}표 복사</button>` : `<span class="legend end"><span><i class="m"></i>내 WAFER</span><span><i></i>다른 사람</span><span><i class="e"></i>빈 자리</span></span>`}</div>` : '';
  return `<div class="head"><h1 class="sk-page-title">${esc(l.name)}</h1><span class="sk-meta sync">${S.synced} 맞춤</span><div class="end"><div class="tabs">${tabs.map(([k, n, i]) => pill(S.tab === k, `data-tab="${k}"`, n, i)).join('')}</div><button class="sk-btn sk-btn--primary" data-do="paste">${icon('clipboard-paste')}Excel에서 붙여 넣기</button></div></div>${tools}${{ table, foup: racks, log, cfg }[S.tab](l)}`;
}
function table(l) {
  const span = l.cols.length + 4;
  const body = shown(l).map(f => {
    const slots = Array.from({ length: 25 }, (_, i) => at(f.code, i + 1)).map((w, i) => w ? hit(w) && w : S.empties && !S.q && !S.mine && { void: 1, slot: i + 1 }).filter(Boolean);
    if (!slots.length && (S.q || S.mine)) return '';
    return `<tr class="grp" id="g-${f.code}"><td colspan="${span}"><div><span class="code">${f.code}</span><span class="sk-value">주인 ${esc(f.owner || '미정')}</span><span class="sk-value-num">${inside(f.code).length}/25</span>${count(f)}</div></td></tr>` + slots.map(w => row(l, f, w)).join('');
  }).join('');
  return `<section class="dashboard-surface sheet"><table class="sk-table" id="sheet"><thead><tr><th></th><th class="num">SLOT</th><th>Lot ID</th><th>담당자</th>${l.cols.map(c => `<th>${esc(c[1])}</th>`).join('')}</tr></thead><tbody>${body || `<tr><td colspan="${span}"><p class="empty-l">${foupsOf(l.id).length ? '조건에 맞는 WAFER가 없습니다.' : '아직 FOUP이 없습니다. Excel에서 쓰던 표를 붙여 넣어 시작하십시오.'}</p></td></tr>`}</tbody></table></section>`;
}
function row(l, f, w) {
  const keys = ['lot', 'owner', ...l.cols.map(c => c[0])], on = S.sel.has(w.id), key = w.void ? `${f.code}.${w.slot}` : w.id;
  const tr = `<tr class="${on ? 'sel' : ''} ${w.void ? 'void' : ''} ${S.fresh.has(w.id) ? 'new' : ''}"><td class="pick">${w.void ? '' : `<input type="checkbox" data-sel="${w.id}" ${on ? 'checked' : ''} aria-label="${f.code} SLOT ${w.slot} 고르기">`}</td><td class="num no"><span>${w.slot}</span></td>${keys.map(k => cell(key, k, w.void ? '' : get(w, k))).join('')}</tr>`;
  const c = S.clash; if (!c || c.id !== w.id) return tr;
  return tr + `<tr><td colspan="${keys.length + 2}" style="height:auto"><div class="conflict" role="alert">${icon('triangle-alert')}<span>고치는 사이에 ${esc(c.who)} 님이 ${esc({ lot: 'Lot ID', owner: '담당자' }[c.k] ?? l.cols.find(x => x[0] === c.k)[1])} 칸에 <b>${esc(c.now) || '빈 칸'}</b>을(를) 저장했습니다.</span><button class="sk-btn sm" data-do="theirs">그대로 두기</button><button class="sk-btn sm" data-do="ours">내 값 "${esc(c.mine)}" 저장</button></div></td></tr>`;
}
const cell = (key, k, v) => `<td tabindex="0" data-c="${key}|${k}" class="${k === 'lot' || k === 'recipe' ? 'mono' : ''}" title="${esc(v)}"><span>${esc(v)}</span></td>`;
function racks(l) {
  return `<div class="racks">${shown(l).map(f => `<section class="dashboard-surface rack" id="g-${f.code}"><header><span class="code">${f.code}</span><span class="sk-value">${esc(f.owner || '주인 미정')}</span><span class="end">${inside(f.code).length}/25</span></header><div class="cnt">${count(f)}</div>
  <div class="shell">${Array.from({ length: 25 }, (_, i) => 25 - i).map(s => { const w = at(f.code, s); return w ? `<button type="button" draggable="true" class="slot ${w.owner === ME ? 'mine' : ''} ${S.fresh.has(w.id) ? 'new' : ''}" style="${hit(w) ? '' : 'opacity:.3'}" data-pick="${w.id}" aria-pressed="${S.sel.has(w.id)}" title="${esc([w.lot, w.owner, ...Object.values(w.f)].filter(Boolean).join(' · '))}"><span class="mono">${s}</span><span class="mono">${esc(w.lot)}</span><span>${esc(w.f.step)}</span><span>${esc(w.owner)}</span></button>` : `<div class="slot empty" data-hole="${f.code}|${s}"><span class="mono">${s}</span></div>`; }).join('')}</div></section>`).join('') || '<p class="empty-l">조건에 맞는 FOUP이 없습니다.</p>'}</div>`;
}
const ymd = d => new Date(d).toLocaleDateString('sv'), DAY = 864e5;
function log(l) {
  const mine = S.logs.filter(x => x.lid === l.id), gone = WAFERS.filter(w => w.status === 'scrap' && foup(w.foup)?.ledger === l.id).sort((a, b) => a.gone.on < b.gone.on ? 1 : -1);
  const pick = `<div class="tabs">${pill(S.hist === 'log', 'data-hist="log"', '바뀐 것')}${pill(S.hist === 'gone', 'data-hist="gone"', `폐기한 WAFER ${gone.length}`)}</div>`;
  if (S.hist === 'gone') return pick + `<section class="dashboard-surface"><p class="sk-body" style="margin-bottom:8px">폐기한 날부터 1년 동안 두고, 그 뒤에 지웁니다. 지운 기록은 되살릴 수 없습니다.</p><div class="scroll"><table class="sk-table"><thead><tr><th>Lot ID</th><th>있던 자리</th><th>담당자</th><th>공정 스텝</th><th>목적</th><th>평가 내용</th><th>폐기한 날</th><th>폐기한 사람</th><th>지워지는 날</th></tr></thead><tbody>
  ${gone.map(w => { const end = new Date(w.gone.on); end.setFullYear(end.getFullYear() + 1); const left = Math.ceil((end - Date.now()) / DAY); return `<tr><td class="mono">${esc(w.lot)}</td><td class="mono">${w.foup} ${w.slot}</td><td>${esc(w.owner)}</td><td>${esc(w.f.step)}</td><td>${esc(w.f.purpose)}</td><td>${esc(w.f.eval)}</td><td class="mono">${ymd(w.gone.on)}</td><td>${esc(w.gone.by)}</td><td class="mono">${ymd(end)}${left <= 30 ? ` <span class="sk-status sk-status--warn">${left}일 남음</span>` : ''}</td></tr>`; }).join('') || '<tr><td colspan="9"><p class="empty-l">폐기한 WAFER가 없습니다.</p></td></tr>'}</tbody></table></div></section>`;
  return pick + `<section class="dashboard-surface"><ul class="log">${mine.map(x => `<li><span class="mono">${x.day} ${x.at}</span><b>${esc(x.who)}</b><span>${esc(x.text)}</span>${x.undone ? '<span class="sk-meta">되돌림</span>' : x.undo || x.only ? '<span></span>' : `<button class="sk-btn sm" data-undo="${x.id}">${icon('rotate-ccw')}되돌리기</button>`}</li>`).join('') || '<li style="display:block" class="empty-l">아직 바뀐 것이 없습니다. 표에서 칸을 고치거나 WAFER를 옮기면 여기에 남습니다.</li>'}</ul></section>`;
}
const boss = l => l.members[0] === ME, home1 = l => teamOf(ME) === l.team;
function cfg(l) {
  return `<div class="cfg"><section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">멤버 ${l.members.length}명</h2>${home1(l) ? `<button class="sk-btn sm end" data-do="invite">${icon('plus')}초대</button>` : ''}</div><p class="sk-body">멤버는 이 장부의 모든 FOUP을 보고 고칠 수 있습니다. ${home1(l) ? `${esc(l.team)} 사람은 누구나 서로 초대할 수 있습니다.` : `${esc(l.team)}의 장부라서 초대는 ${esc(l.team)} 사람이 합니다.`}</p><ul>${l.members.map((m, i) => `<li><span class="avatar">${esc(m[0])}</span>${esc(m)}<span class="end sk-value">${teamOf(m) === l.team ? '' : `<span class="sk-status st-out">${esc(teamOf(m) ?? '다른 팀')}</span>`}${i ? '' : ' 관리자'}</span></li>`).join('')}</ul></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">열</h2><button class="sk-btn sm end" data-do="stub">${icon('plus')}열 추가</button></div><p class="sk-body">SLOT, Lot ID, 담당자는 모든 장부에 있습니다. 나머지는 이 장부에서 정합니다.</p><ul>${l.cols.map(c => `<li>${esc(c[1])}<span class="end sk-meta">${WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id && w.f[c[0]]).length}장에 값 있음</span></li>`).join('')}</ul></section></div>`;
}

// ---------- 새 장부와 초대 ----------
function ask(html, done) { const d = $('#dlg'); d.innerHTML = `<form method="dialog">${html}</form>`; d.returnValue = ''; d.onclose = () => d.returnValue === 'ok' && done(new FormData(d.querySelector('form'))); d.showModal(); return d; }
function newBook() {
  const d = ask(`<h2 class="sk-heading" id="dlg-t">새 장부</h2><label class="sk-body" for="bn">이름</label><input class="sk-input" id="bn" name="name" required maxlength="40" placeholder="예: 계측 2파트" autocomplete="off"><p class="sk-body">만든 사람만 볼 수 있는 상태로 시작합니다. 함께 볼 사람은 만든 다음에 초대합니다.</p><div class="foot"><button class="sk-btn" value="no" formnovalidate>그만두기</button><button class="sk-btn sk-btn--primary" value="ok">만들기</button></div>`,
    v => { const l = { id: 'n' + Date.now(), name: v.get('name').trim(), team: teamOf(ME), members: [ME], cols: [...COLS], saved: {} }; LEDGERS.push(l); Object.assign(S, { view: l.id, tab: 'cfg', paste: null }); render(); toast('장부를 만들었습니다. 함께 볼 사람을 초대하거나 Excel에서 붙여 넣으십시오.'); });
  d.querySelector('#bn').focus();
}
function invite(l) {
  const rest = ROSTER[l.team].filter(n => !l.members.includes(n));
  const d = ask(`<h2 class="sk-heading" id="dlg-t">${esc(l.name)}에 초대</h2><p class="sk-body">초대한 사람은 이 장부의 FOUP ${foupsOf(l.id).length}개와 WAFER ${WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id).length}장을 모두 봅니다.</p>
  <input class="sk-input" id="who" type="search" placeholder="${esc(l.team)}에서 이름 찾기" aria-label="이름 찾기" autocomplete="off"><div class="dests">${rest.map(n => `<label class="dest" style="grid-template-columns:auto auto 1fr"><input type="checkbox" name="m" value="${esc(n)}"><span class="avatar">${esc(n[0])}</span><span>${esc(n)}</span></label>`).join('') || `<p class="sk-body">${esc(l.team)} 사람이 모두 멤버입니다.</p>`}</div>
  ${boss(l) ? `<details class="other"><summary>다른 팀 사람 초대</summary><p class="sk-body">다른 팀에는 장부를 보이지 않는 것이 기본입니다. 파견이나 공동 평가처럼 필요할 때만 사번으로 초대하십시오. 관리자만 할 수 있습니다.</p><input class="sk-input mono" name="no" inputmode="numeric" placeholder="사번" aria-label="다른 팀 사람의 사번"></details>` : ''}
  <div class="foot"><button class="sk-btn" value="no">그만두기</button><button class="sk-btn sk-btn--primary" value="ok" disabled>초대</button></div>`, v => {
    const add = [...v.getAll('m'), ...(v.get('no')?.trim() ? [`사번 ${v.get('no').trim()}`] : [])]; if (!add.length) return;
    l.members.push(...add); commit(l.id, ME, `멤버로 초대: ${add.join(', ')}`, [], () => {}); S.logs[0].only = true; render(); toast(`${add.length}명을 초대했습니다. 바로 이 장부를 볼 수 있습니다.`); });
  const f = d.querySelector('form'), ok = f.querySelector('[value=ok]');
  f.oninput = () => { const q = $('#who').value.trim(); f.querySelectorAll('.dest').forEach(x => x.hidden = !!q && !x.innerText.includes(q)); const n = f.querySelectorAll('[name=m]:checked').length + (f.elements.no?.value.trim() ? 1 : 0); ok.disabled = !n; ok.textContent = n ? `${n}명 초대` : '초대'; };
}

// ---------- Excel에서 붙여 넣기 ----------
function takeTable(html, text) {
  const got = (html && fromHTML(html)) || { rows: parseTSV(text), filled: 0 }, l = ledger(S.paste.lid);
  if (got.rows.length < 2 && got.rows[0].length < 2) return toast('표를 찾지 못했습니다. Excel에서 제목 줄까지 골라 복사해 주십시오.');
  const h = findHeader(got.rows, l.saved); Object.assign(S.paste, { ...got, h, map: mapColumns(got.rows, h, l.saved), only: 'all', swap: false }); reread();
}
function reread() { const p = S.paste; Object.assign(p, { read: readRows(p.rows, p.h, p.map) }); judge(p.read.rows, at); foreign(p); render(); }
// 이미 다른 장부에 있는 FOUP은 넣을 수 없습니다. 누구의 어느 장부인지는 말하지 않습니다
const foreign = p => p.read.rows.forEach(r => { const f = foup(r.foup); if (r.state !== 'bad' && f && f.ledger !== p.lid) { r.state = 'bad'; r.why = '이미 등록된 FOUP입니다'; } });
function paste() {
  const p = S.paste, l = ledger(p.lid), top = `<div class="head"><h1 class="sk-page-title">Excel에서 붙여 넣기</h1><span class="sk-body">${esc(l.name)}</span><div class="end"><button class="sk-btn" data-go="${l.id}">그만두기</button></div></div>`;
  if (!p.rows) return top + `<section class="dashboard-surface"><div class="drop" tabindex="0" id="drop">${icon('clipboard-paste')}<p class="sk-heading">Excel에서 표를 복사한 다음 여기에서 <kbd>Ctrl</kbd> <kbd>V</kbd></p><p class="sk-body">제목 줄까지 함께 복사해 주십시오. 열의 순서와 이름은 달라도 됩니다.</p><button class="sk-btn" data-do="sample">예시 표로 해 보기</button></div></section>`;
  const rows = p.read.rows, n = k => rows.filter(r => r.state === k).length, label = { all: '전체', new: '새로 넣음', diff: '바뀜', same: '같음', clash: '자리 겹침', bad: '고칠 것' };
  const opts = [['foup', 'FOUP ID'], ['slot', 'SLOT'], ['lot', 'Lot ID'], ['owner', '담당자'], ...l.cols, ['new', '새 열로 추가'], ['skip', '넣지 않음']];
  const ready = n('new') + n('diff') + (p.swap ? n('clash') : 0), codes = new Set(rows.filter(r => r.state === 'new' && !foup(r.foup)).map(r => r.foup)), names = p.map.filter(m => m.to === 'new').map(m => m.name);
  const people = new Set(rows.map(r => r.owner).filter(o => o && !l.members.includes(o)));
  const keys = [['lot', 'Lot ID'], ['owner', '담당자'], ...l.cols.filter(c => p.map.some(m => m.to === c[0]))], list = rows.filter(r => p.only === 'all' || r.state === p.only);
  return top + `<section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">열 맞추기</h2><span class="sk-body">${p.rows.length}줄 ${p.rows[0].length}열을 읽었습니다.${p.filled ? ` 병합된 칸 ${p.filled}개를 채웠습니다.` : ''}${p.read.carried ? ` FOUP이 빈 ${p.read.carried}줄은 윗줄을 따랐습니다.` : ''}${p.read.empty ? ` 빈 SLOT ${p.read.empty}줄은 뺐습니다.` : ''}${p.read.above ? ` 제목 위의 ${p.read.above}줄은 읽지 않았습니다.` : ''}</span><button class="link end" data-do="repaste">다시 붙여 넣기</button></div>
  <div class="maps">${p.map.map((m, i) => `<label class="map ${m.to === 'skip' ? 'off' : ''}"><b>${esc(m.name) || `${i + 1}번째 열`}</b><span class="sk-meta">${esc(m.sample.join(', ')) || '값 없음'}</span><select class="sk-input" data-map="${i}">${opts.map(([k, t]) => `<option value="${k}" ${m.to === k ? 'selected' : ''}>${esc(t)}</option>`).join('')}</select></label>`).join('')}</div></section>
  <section class="dashboard-surface"><div class="card-h"><h2 class="sk-heading">넣기 전 확인</h2><div class="tools">${Object.entries(label).map(([k, t]) => { const c = k === 'all' ? rows.length : n(k); return c || k === 'all' ? `<button type="button" class="sk-chip" aria-pressed="${p.only === k}" data-only="${k}">${t} ${c}</button>` : ''; }).join('')}</div></div>
  <div class="scroll" style="max-height:420px;margin-bottom:12px"><table class="sk-table"><thead><tr><th>상태</th><th>FOUP</th><th class="num">SLOT</th>${keys.map(k => `<th>${esc(k[1])}</th>`).join('')}${names.map(x => `<th>${esc(x)} (새 열)</th>`).join('')}</tr></thead><tbody>
  ${list.map(r => { const i = rows.indexOf(r), bad = r.state === 'bad'; return `<tr><td><span class="sk-status sk-status--${{ new: 'ok', bad: 'bad', clash: 'warn', diff: 'warn' }[r.state] ?? ''}" style="${r.state === 'same' ? 'border-color:var(--sk-border)' : ''}">${label[r.state]}</span>${r.why || r.was ? ` <span class="sk-value">${esc(r.why || `지금 ${r.was}`)}</span>` : ''}</td><td class="mono">${bad ? `<input class="sk-input mono" data-fix="${i}|foup" value="${esc(r.foup)}" aria-label="${r.line}번째 줄 FOUP">` : r.foup}</td><td class="num">${bad ? `<input class="sk-input mono" style="width:64px" data-fix="${i}|slot" value="${esc(r.slotText)}" aria-label="${r.line}번째 줄 SLOT">` : r.slot}</td>${keys.map(([k]) => `<td class="${r.diff?.includes(k) ? 'chg' : ''}">${esc(k === 'lot' || k === 'owner' ? r[k] : r.f[k])}</td>`).join('')}${names.map(x => `<td>${esc(r.extra[x])}</td>`).join('')}</tr>`; }).join('')}</tbody></table></div>
  <div class="foot">${n('clash') ? `<label><input type="checkbox" id="swap" ${p.swap ? 'checked' : ''}>자리가 겹친 ${n('clash')}장은 지금 WAFER를 "나감"으로 두고 넣기</label>` : ''}<span class="sk-body">${[codes.size && `새 FOUP ${[...codes].map(esc).join(', ')}`, names.length && `새 열 ${names.map(esc).join(', ')}`, people.size && `멤버가 아닌 담당자 ${[...people].map(esc).join(', ')}는 이름만 적어 둡니다`].filter(Boolean).join(' · ')}</span><button class="sk-btn sk-btn--primary" data-do="import" ${ready ? '' : 'disabled'}>WAFER ${ready}장 넣기</button></div></section>`;
}
function doImport() {
  const p = S.paste, l = ledger(p.lid), rows = p.read.rows.filter(r => r.state === 'new' || r.state === 'diff' || p.swap && r.state === 'clash'), left = p.read.rows.filter(r => r.state === 'bad').length;
  p.map.filter(m => m.to === 'new').forEach(m => { m.key = 'x' + norm(m.name); if (!l.cols.some(c => c[0] === m.key)) l.cols.push([m.key, m.name]); });
  p.map.forEach(m => { if (m.name && m.to !== 'skip') l.saved[norm(m.name)] = m.key ?? m.to; });          // 다음에는 묻지 않습니다
  const touched = rows.map(r => at(r.foup, r.slot)?.id).filter(Boolean);
  const x = commit(l.id, ME, `Excel에서 WAFER ${rows.length}장을 넣음`, touched, () => rows.flatMap(r => {
    if (!foup(r.foup)) FOUPS.push({ code: r.foup, owner: '', ledger: l.id, sys: null });
    const f = { ...r.f, ...Object.fromEntries(Object.entries(r.extra).map(([k, v]) => ['x' + norm(k), v])) }; let w = at(r.foup, r.slot);
    if (r.state === 'clash') { w.status = 'out'; w = null; }
    if (w) { Object.assign(w.f, f); w.lot = r.lot || w.lot; w.owner = r.owner || w.owner; return []; }
    WAFERS.push({ id: nextId, foup: r.foup, slot: r.slot, lot: r.lot, owner: r.owner, status: 'in', f }); return [nextId++];
  }));
  S.view = l.id; S.tab = 'table'; S.paste = null; render(); toast(`WAFER ${rows.length}장을 넣었습니다.${left ? ` 고칠 것 ${left}줄은 넣지 않았습니다.` : ''}`, x); $('.new')?.scrollIntoView({ block: 'center' });
}

// ---------- 칸 고치기: 본 값이 지금 값과 같을 때만 저장 ----------
const parts = td => { const [key, k] = td.dataset.c.split('|'); const hole = key.includes('.') && key.split('.'); return { k, hole, w: hole ? null : WAFERS.find(w => w.id === +key) }; };
function openCell(td, typed) {
  const p = parts(td), from = p.w ? get(p.w, p.k) : ''; S.edit = { ...p, from, td }; td.classList.add('ed');
  td.innerHTML = `<input value="${esc(typed ?? from)}" aria-label="값">`; const i = td.firstChild; i.focus(); typed === undefined ? i.select() : i.setSelectionRange(9999, 9999);
  let done = false; const end = (save, dir) => { if (done) return; done = true; const v = i.value.trim(); S.edit = null; if (save && v !== from) saveCell(p, from, v); const c = td.dataset.c; if (dir === 'blur' && !S.clash) { td.classList.remove('ed'); td.innerHTML = `<span>${esc(p.hole ? v : get(p.w, p.k))}</span>`; return; } render(); focusCell(c, dir); };
  i.onblur = () => end(true, 'blur');   // 다른 단추를 누르는 중일 수 있어 화면을 통째로 다시 그리지 않습니다
  i.onkeydown = e => { if (e.isComposing) return; if (e.key === 'Enter') { e.preventDefault(); end(true, 'down'); } if (e.key === 'Tab') { e.preventDefault(); end(true, e.shiftKey ? 'left' : 'right'); } if (e.key === 'Escape') end(false); e.stopPropagation(); };
}
function saveCell({ w, k, hole }, from, v) {
  const lid = S.view, name = { lot: 'Lot ID', owner: '담당자' }[k] ?? ledger(lid).cols.find(c => c[0] === k)[1], put = (w, x) => k === 'lot' || k === 'owner' ? w[k] = x : w.f[k] = x;
  if (hole) return commit(lid, ME, `${hole[0]} SLOT ${hole[1]}에 WAFER를 넣음`, [], () => { const n = { id: nextId++, foup: hole[0], slot: +hole[1], lot: '', owner: ME, status: 'in', f: {} }; put(n, v); WAFERS.push(n); return [n.id]; });
  if (get(w, k) !== from) { S.clash = { id: w.id, k, w, mine: v, now: get(w, k), who: S.logs[0].who }; return; }
  commit(lid, ME, `${w.foup} SLOT ${w.slot} ${name}: ${from || '빈 칸'} → ${v || '빈 칸'}`, [w.id], () => { put(w, v); });
}
function focusCell(c, dir) {
  let td = document.querySelector(`[data-c="${c}"]`); if (!td) return;
  if (dir && dir !== 'blur') { const all = [...td.parentNode.querySelectorAll('[data-c]')], i = all.indexOf(td); if (dir === 'left' || dir === 'right') td = all[i + (dir === 'right' ? 1 : -1)] ?? td; else { let tr = td.parentNode; do tr = dir === 'down' ? tr.nextElementSibling : tr.previousElementSibling; while (tr && !tr.querySelector('[data-c]')); td = tr?.querySelectorAll('[data-c]')[i] ?? td; } }
  td.focus({ preventScroll: true }); td.scrollIntoView({ block: 'nearest', inline: 'nearest' });
}
function pasteCells(td, text) {      // 표 안에 붙여 넣기: 고른 칸부터 아래로 오른쪽으로
  const m = parseTSV(text), rows = [...document.querySelectorAll('#sheet tr')].filter(r => r.querySelector('[data-c]')), y = rows.indexOf(td.parentNode), x = [...td.parentNode.querySelectorAll('[data-c]')].indexOf(td), ids = [], jobs = [];
  m.forEach((r, i) => r.forEach((v, j) => { const c = rows[y + i]?.querySelectorAll('[data-c]')[x + j]; if (!c) return; const p = parts(c); if (p.w && get(p.w, p.k) !== v) { ids.push(p.w.id); jobs.push([p, v]); } }));
  if (!jobs.length) return; const c = td.dataset.c, x2 = commit(S.view, ME, `칸 ${jobs.length}개를 붙여 넣음`, [...new Set(ids)], () => jobs.forEach(([p, v]) => p.k === 'lot' || p.k === 'owner' ? p.w[p.k] = v : p.w.f[p.k] = v) && undefined); render(); focusCell(c); toast(`칸 ${jobs.length}개를 바꿨습니다.`, x2);
}

// ---------- 옮기기와 폐기 ----------
function place(ids, code) { const free = Array.from({ length: 25 }, (_, i) => i + 1).filter(s => !at(code, s)), ws = ids.map(i => WAFERS.find(w => w.id === i)).sort((a, b) => a.slot - b.slot), out = []; ws.forEach(w => { const i = free.indexOf(w.slot); if (i >= 0) { out.push([w, w.slot]); free.splice(i, 1); } else out.push([w, null]); }); out.forEach(o => o[1] ??= free.shift()); return out; }
function move(ids, code, slot) {
  const w0 = WAFERS.find(w => w.id === ids[0]), from = foup(w0.foup), plan = slot ? [[w0, slot]] : place(ids, code);
  const to = ledger(foup(code).ledger);
  if (to.id !== from.ledger) {          // WAFER 한 줄은 한 장부에만 속합니다. 저쪽에 새 줄을 만들고 이쪽은 "나감"으로 둡니다
    const src = ledger(from.ledger), lost = src.cols.filter(c => !to.cols.some(t => t[1] === c[1]) && plan.some(([w]) => w.f[c[0]])).map(c => c[1]);
    commit(src.id, ME, `WAFER ${ids.length}장이 다른 장부로 나감`, ids, () => { plan.forEach(([w]) => { w.status = 'out'; }); });
    commit(to.id, ME, `WAFER ${ids.length}장이 다른 장부에서 들어옴`, [], () => plan.map(([w, s]) => { const f = Object.fromEntries(to.cols.flatMap(t => { const c = src.cols.find(c => c[1] === t[1]); return c && w.f[c[0]] ? [[t[0], w.f[c[0]]]] : []; })); WAFERS.push({ id: nextId, foup: code, slot: s, lot: w.lot, owner: w.owner, status: 'in', f }); return nextId++; }));
    S.sel.clear(); render(); return toast(`WAFER ${ids.length}장을 ${to.name}의 ${code}(으)로 옮겼습니다.${lost.length ? ` 그 장부에 없는 열(${lost.join(', ')})은 따라가지 않았습니다.` : ''} 전산에서도 옮겨 주십시오.`);
  }
  const text = ids.length === 1 ? `${w0.foup} SLOT ${w0.slot} → ${code} SLOT ${plan[0][1]}` : `WAFER ${ids.length}장을 ${code}(으)로 옮김`;
  const x = commit(from.ledger, ME, text, ids, () => { plan.forEach(([w, s]) => { w.foup = code; w.slot = s; }); }); S.sel.clear(); render(); toast(`${text}. 전산에서도 옮겨 주십시오.`, x);
}
function moveDialog() {
  const ids = [...S.sel], d = $('#dlg'), src = new Set(ids.map(i => WAFERS.find(w => w.id === i).foup));
  d.innerHTML = `<form method="dialog"><h2 class="sk-heading" id="dlg-t">WAFER ${ids.length}장을 어디로 옮길까요?</h2><div class="dests">${FOUPS.filter(f => !(src.size === 1 && src.has(f.code))).map(f => { const n = 25 - inside(f.code).length, no = n < ids.length; return `<label class="dest ${no ? 'no' : ''}"><input type="radio" name="to" value="${f.code}" ${no ? 'disabled' : ''}><span class="code">${f.code}</span><span>${esc(f.owner || '주인 미정')}, ${esc(ledger(f.ledger).name)}</span><span>${n}칸 비어 있음</span></label>`; }).join('')}</div>
  <label class="dest" style="grid-template-columns:auto 1fr"><input type="radio" name="to" value="*"><span>내 장부에 없는 곳으로 나감</span></label><p class="sk-body">SLOT은 지금과 같은 번호로 두고, 차 있으면 가장 낮은 빈 자리에 둡니다.</p><div class="foot"><button class="sk-btn" value="no">그만두기</button><button class="sk-btn sk-btn--primary" value="ok" disabled>옮기기</button></div></form>`;
  const f = d.querySelector('form'); f.onchange = () => f.querySelector('[value=ok]').disabled = false;
  d.onclose = () => { const to = new FormData(f).get('to'); if (d.returnValue !== 'ok' || !to) return; to === '*' ? leave(ids, 'out', '장부 밖으로 내보냄') : move(ids, to); };
  d.returnValue = ''; d.showModal();
}
function leave(ids, status, word) { const w = WAFERS.find(w => w.id === ids[0]), x = commit(foup(w.foup).ledger, ME, `WAFER ${ids.length}장을 ${word}`, ids, () => { ids.forEach(i => { const w = WAFERS.find(w => w.id === i); w.status = status; w.gone = { on: new Date().toISOString(), by: ME }; }); }); S.sel.clear(); render(); toast(`WAFER ${ids.length}장을 ${word}. ${status === 'scrap' ? '기록은 1년 동안 이력에 남습니다.' : '기록은 이력에 남습니다.'}`, x); }

// ---------- 다른 사람이 고침 ----------
function remote() {
  if (!ledger(S.view)) { S.view = 'a'; S.tab = 'table'; render(); }
  const l = ledger(S.view), who = l.members.find(m => m !== ME), e = S.edit; S.synced = '방금';
  if (!who) return toast('혼자 쓰는 장부라 고칠 다른 사람이 없습니다.');
  if (e?.w) { const v = e.k === 'owner' ? who : e.k === 'lot' ? 'LOT-R7700' : '재측정 완료'; commit(l.id, who, `${e.w.foup} SLOT ${e.w.slot} 값을 바꿈`, [e.w.id], () => { e.k === 'lot' || e.k === 'owner' ? e.w[e.k] = v : e.w.f[e.k] = v; }); return toast(`${who} 님이 지금 고치는 칸을 먼저 바꿨습니다. Enter로 저장해 보십시오.`); }
  const ws = WAFERS.filter(w => w.status === 'in' && foup(w.foup).ledger === l.id && w.owner === who).slice(0, 3);
  commit(l.id, who, `${ws[0].foup} WAFER ${ws.length}장의 평가 내용을 적음`, ws.map(w => w.id), () => { ws.forEach(w => w.f.eval = '재측정 완료, 기준 안'); }); render(); $('.new')?.scrollIntoView({ block: 'center' }); toast(`${who} 님이 WAFER ${ws.length}장을 고쳤습니다.`);
}

// ---------- 이벤트 ----------
document.addEventListener('click', e => {
  const b = e.target.closest('[data-go],[data-tab],[data-hist],[data-flip],[data-do],[data-jump],[data-pick],[data-only],[data-undo],#theme,#remote'); if (!b) return; const d = b.dataset;
  if (b.id === 'remote') return remote(); if (b.id === 'theme') { document.documentElement.classList.toggle('dark'); return render(); }
  if (d.go) { e.preventDefault(); S.sel.clear(); S.clash = null; S.paste = null; S.view = d.go; } else if (d.tab) S.tab = d.tab; else if (d.hist) S.hist = d.hist; else if (d.flip) S[d.flip] = !S[d.flip]; else if (d.only) S.paste.only = d.only;
  else if (d.pick) S.sel.has(+d.pick) ? S.sel.delete(+d.pick) : S.sel.add(+d.pick); else if (d.undo) return undo(S.logs.find(x => x.id === +d.undo));
  else if (d.jump) { Object.assign(S, { view: foup(d.jump).ledger, tab: 'foup', q: '', mine: false, gap: false, off: false }); render(); return $(`#g-${d.jump}`).scrollIntoView({ block: 'center' }); }
  else if (d.do) { const c = S.clash; switch (d.do) {
    case 'paste': S.paste = { lid: S.view }; S.view = 'paste'; S.sel.clear(); render(); return $('#drop').focus(); case 'repaste': S.paste = { lid: S.paste.lid }; break; case 'sample': return takeTable(SAMPLE, ''); case 'import': return doImport();
    case 'move': return moveDialog(); case 'scrap': return leave([...S.sel], 'scrap', '폐기로 표시함'); case 'newbook': return newBook(); case 'invite': return invite(ledger(S.view)); case 'stub': return toast('시안에서는 동작하지 않습니다.'); case 'unsel': S.sel.clear(); break; case 'theirs': S.clash = null; break; case 'ours': S.clash = null; saveCell(c, c.now, c.mine); break;
    case 'copy': { const t = [...document.querySelectorAll('#sheet tr')].map(tr => tr.querySelector('.code') ? null : [...tr.children].slice(1).map(x => x.innerText.trim()).join('\t')).filter(x => x !== null).join('\n'); navigator.clipboard?.writeText(t).then(() => toast('보이는 표를 복사했습니다. Excel에 붙여 넣을 수 있습니다.'), () => toast('복사하지 못했습니다.')); return; } } }
  render();
});
document.addEventListener('change', e => { const d = e.target.dataset; if (d.sel) { e.target.checked ? S.sel.add(+d.sel) : S.sel.delete(+d.sel); render(); } if (d.map) { const m = S.paste.map; if (!['new', 'skip'].includes(e.target.value)) m.forEach(x => { if (x.to === e.target.value) x.to = x.name ? 'new' : 'skip'; }); m[d.map].to = e.target.value; if (e.target.value === 'new') m[d.map].name ||= `${+d.map + 1}번째 열`; reread(); }
  if (e.target.id === 'swap') { S.paste.swap = e.target.checked; render(); } if (d.fix) { const [i, k] = d.fix.split('|'), r = S.paste.read.rows[i]; if (k === 'foup') r.foup = e.target.value.trim().toUpperCase(); else { r.slotText = e.target.value; r.slot = readSlot(e.target.value); } judge(S.paste.read.rows, at); foreign(S.paste); render(); } });
document.addEventListener('input', e => { if (e.target.id === 'q') { S.q = e.target.value; if (e.isComposing) return; render(); const q = $('#q'); q.focus(); q.setSelectionRange(99, 99); } });
document.addEventListener('compositionend', e => { if (e.target.id === 'q') { render(); $('#q').focus(); } });
document.addEventListener('dblclick', e => { const td = e.target.closest('[data-c]'); if (td && !S.edit) openCell(td); });
document.addEventListener('keydown', e => { const td = e.target.closest?.('td[data-c]'); if (!td || S.edit || e.ctrlKey || e.metaKey) return; const dir = { ArrowUp: 'up', ArrowDown: 'down', ArrowLeft: 'left', ArrowRight: 'right' }[e.key]; if (dir) { e.preventDefault(); focusCell(td.dataset.c, dir); } else if (e.key === 'Enter' || e.key === 'F2') { e.preventDefault(); openCell(td); } else if (e.key === 'Delete') { const p = parts(td); if (p.w) { saveCell(p, get(p.w, p.k), ''); render(); focusCell(td.dataset.c); } } else if (e.key.length === 1 || e.key === 'Process') { openCell(td, ''); } });
document.addEventListener('paste', e => { if (e.target.closest('input')) return; const c = e.clipboardData, td = e.target.closest?.('td[data-c]'); if (S.view === 'paste' && !S.paste.rows) { e.preventDefault(); takeTable(c.getData('text/html'), c.getData('text/plain')); } else if (td) { e.preventDefault(); pasteCells(td, c.getData('text/plain')); } });
$('#remote').addEventListener('mousedown', e => e.preventDefault());       // 고치던 칸을 잃지 않게
let drag; document.addEventListener('dragstart', e => { drag = +e.target.dataset?.pick; e.dataTransfer.effectAllowed = 'move'; });
document.addEventListener('dragover', e => { const h = e.target.closest?.('[data-hole]'); document.querySelectorAll('.over').forEach(x => x !== h && x.classList.remove('over')); if (h && drag) { e.preventDefault(); h.classList.add('over'); } });
document.addEventListener('drop', e => { const h = e.target.closest?.('[data-hole]'); if (h && drag) { e.preventDefault(); const [c, s] = h.dataset.hole.split('|'); move([drag], c, +s); } drag = 0; });
render();
