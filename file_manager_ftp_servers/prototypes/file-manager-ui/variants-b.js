/*
  PROTOTYPE (버릴 코드). 탭마다 둘째 시안(B). 1-two-pane.html이 읽습니다.
  맨 위 검은 줄의 A / B로 바꾸거나 주소 끝에 #files-B, #edit-B, #download-B, #jobs-B, #inform-B를 붙입니다.
  사용자가 고르면 쓰지 않는 쪽을 지웁니다. 비교는 docs/modern-ui/07-file-manager-ui.md 10절에 있습니다.
*/
Object.assign(S, { step: 1, omit: new Set(), mfab: null, mf: 'all', reg: null, hby: 'tool', hkey: null, hjob: null, thread: 'all', read: {},
  paste: { text: '', pick: {}, drop: new Set() } });
const pill = (act, on, label, dis = false) => `<button type="button" class="sk-nav-pill" aria-pressed="${on}" data-do="${act}" ${dis ? 'disabled' : ''}>${label}</button>`;

// ---------- 복사 B: 세 단계. 왼쪽에 고른 것이 늘 보이고, 대상은 장비 × 고른 것의 표. 대화상자가 없다 ----------
const stepOk = n => n === 1 || (S.sel.size > 0 && (n === 2 || T().length > 0));
function copyB(live) {
  const us = [...S.sel.values()], ts = T(), n = [3, 2, 1].find(n => n <= S.step && stepOk(n));
  const next = n === 1 ? btn('대상 고르기', 'step|2', { cls: 'sk-btn--primary', dis: !stepOk(2) }) : n === 2 ? btn('확인하기', 'step|3', { cls: 'sk-btn--primary', dis: !stepOk(3) }) : '';
  return `<nav class="steps" aria-label="단계">${['고르기', '대상', '확인'].map((t, i) => pill(`step|${i + 1}`, n === i + 1, `<span class="mono">${i + 1}</span> ${t}`, !stepOk(i + 1))).join(icon('chevron-right'))}</nav>
    <div class="withrail"><aside class="dashboard-surface rail" aria-label="고른 것">
      <div><span class="sk-label">원본</span><b class="mono">${S.src || '고르지 않음'}</b></div>
      <div><span class="sk-label">고른 것 ${us.length}개</span>${us.map(u => `<span class="pill"><b>${KIND[u.kind].split(' ')[0]}</b><span class="mono">${u.kind === 'idw' ? u.idw : u.name}</span><button type="button" data-do="drop|${idOf(u)}" aria-label="${u.name} 빼기">${icon('x')}</button></span>`).join('') || '<span class="sk-meta">아직 없습니다</span>'}</div>
      <div><span class="sk-label">대상 ${ts.length}대</span>${ts.length ? `<span>${byFab(ts)}</span>` : '<span class="sk-meta">아직 없습니다</span>'}</div>${next}</aside>
    <div class="stage">${n === 1 ? srcPane() + recipePane() : n === 2 ? matrix(us) : confirmB()}</div></div>${live}`;
}
const cellText = (s, u) => s.k === 'diff' ? `v${s.v}` : s.k === 'same' ? `v${s.v} 같음` : ['own', 'ok', 'part', 'bad', 'unc'].includes(s.k) ? `${s.v ? `v${s.v} ` : ''}${tag(ST[s.k][1], ST[s.k][0])}` : `<span class="sk-meta">${ST[s.k][0]}</span>`;
function matrix(us) {
  const fab = S.mfab || S.fab, q = (S.find.tgt || '').trim().toLowerCase(), ids = fabIds(fab).filter(t => (t + ' ' + tool(t).model).toLowerCase().includes(q)), kinds = t => us.map(u => at(t, u).k);
  const F = { all: '전부', ask: '확인 전', diff: '버전 다름', none: '없음', own: '따로 튜닝됨' }, count = k => ids.filter(t => k === 'all' || kinds(t).includes(k)).length;
  const mf = count(S.mf) ? S.mf : 'all', l = ids.filter(t => mf === 'all' || kinds(t).includes(mf)), on = l.filter(t => S.targets.has(t)).length, c = CHECK.get(fab), read = checkedAt(fab);
  return `<section class="dashboard-surface pane" aria-label="대상 장비"><header><h2 class="sk-heading">대상 장비</h2>${FABS.map(f => { const n = T().filter(t => tool(t).fab === f).length; return chip(`mfab|${f}`, f === fab, `${f}${n ? ` <small>${n}대 고름</small>` : ''}`, 'ink'); }).join('')}<span class="end">${read ? `<span class="sk-meta">${read}에 확인</span>` : ''}${c ? btn(spin(`${c.n}/${c.ids.length}대 읽는 중`), 'check', { cls: 'sm', dis: true }) : btn(read ? '다시 확인' : `${fab} 버전 확인`, `check|${fab}`, { cls: 'sm', ic: 'search' })}</span></header>
    <div class="line"><span class="sk-label">프리셋</span><div class="chips">${[...S.presets, lastJob()].filter(Boolean).map(p => chip(`preset|${p.id}`, isNow(p), `${esc(p.name)} <small>${less(p.tools).length}대</small>`)).join('')}</div></div>
    <div class="ver">${Object.entries(F).filter(([k]) => k === 'all' || count(k)).map(([k, t]) => chip(`mf|${k}`, k === mf, `${t} <small>${count(k)}대</small>`)).join('')}<span class="end">${find('tgt', '대상 장비 찾기', 'sm')}</span></div>
    <div class="mx"><table class="sk-table"><thead><tr><th class="fix"><label><input type="checkbox" data-do="mall|${l}" ${l.length && on === l.length ? 'checked' : ''} ${on && on < l.length ? 'data-mixed' : ''} aria-label="보이는 장비 모두 고르기"> 장비 ${l.length}대</label></th>${us.map(u => `<th title="${u.name}"><span class="mono">${u.name}</span>${u.ver && seen(S.src, u) ? `<small>원본 v${u.ver.v}</small>` : ''}</th>`).join('')}</tr></thead>
      <tbody>${l.map(t => { const on = S.targets.has(t); return `<tr class="${on ? 'on' : ''}" data-k="${t}"><td class="fix"><label class="mono"><input type="checkbox" data-do="target|${t}" ${on ? 'checked' : ''}> ${t}${pinsOn(t).length ? icon('message-square') : ''}</label></td>${us.map(u => { const off = S.omit.has(`${t}|${u.p}`); return `<td class="${off ? 'off' : ''}">${cellText(at(t, u), u)}${on ? `<button type="button" class="link" data-do="omit|${t}|${u.p}">${off ? '되돌리기' : '빼기'}</button>` : ''}</td>`; }).join('')}</tr>`; }).join('')}</tbody></table></div></section>`;
}
function confirmB() {
  const P = plan();
  const sends = P.units.map(u => { const ts = P.pairs.filter(x => x.u.p === u.p && x.u.kind === u.kind).map(x => x.t), no = T().filter(t => !ts.includes(t)); return `<tr><td class="mono">${u.name}</td><td class="num">${ts.length}대</td><td>${no.length ? `안 보내는 장비: ${few(no)}` : ''}</td></tr>`; }).join('');
  return `<section class="dashboard-surface pane" aria-label="확인"><header><h2 class="sk-heading">확인</h2><span class="sk-meta"><span class="mono">${S.src}</span> → ${byFab(T())}</span></header>${S.reading ? '' : `${notesBox(P)}<table class="sk-table"><thead><tr><th>보내는 것</th><th class="num">장비</th><th></th></tr></thead><tbody>${sends}</tbody></table>`}${askPanel(P)}<div class="right">${startBtn(P)}</div></section>`;
}

// ---------- 수정 B: 같은 이미지를 쓰는 묶음을 하나씩. 지금과 저장한 뒤를 나란히 ----------
function editB() {
  const e = opened(); if (!e || e.reading) return editPane(true);
  const groups = [...Map.groupBy(e.ps, p => p.region)].map(([r, l]) => ({ r, l, name: r ? pname(l.find(p => p.mother) || l[0]) : '수식', cut: l.filter(p => e.del.has(p.row)).length, snag: snags(e).filter(s => s.p.region === r).length }));
  const q = (S.find.prm || '').trim().toLowerCase(), shown = groups.filter(g => g.l.some(p => pname(p).toLowerCase().includes(q))), g = shown.find(g => g.r === S.reg) || shown[0];
  const left = g ? g.l.filter(p => !e.del.has(p.row)) : [], uses = g?.r ? e.ps.filter(p => p.refs?.some(n => g.l.some(x => x.row === n)) && !e.del.has(p.row)) : [];
  const row = (p, box) => `<div class="pr ${p.mother ? '' : 'son'} ${box && e.del.has(p.row) ? 'cut' : ''}">${box ? `<label><input type="checkbox" data-do="cut|${p.row}" ${e.del.has(p.row) ? 'checked' : ''}> ` : '<span>'}<span class="mono">${pname(p)}</span>${box ? '</label>' : '</span>'}<span class="sk-meta">${p.f ? calc(p, e.ps) : `${p.mother ? 'mother · ' : ''}측정점 ${p.pts}개`}</span></div>`;
  return `${srcPane()}${recipePane()}<section class="dashboard-surface pane" aria-label="파라미터">${editHead(e)}<div class="grp"><div class="glist">${find('prm', '파라미터 찾기', 'sm')}${shown.map(g2 => `<button type="button" class="gbtn" aria-pressed="${g2 === g}" data-do="reg|${g2.r}"><b class="mono">${g2.name}</b><span class="sk-meta">${g2.l.length}개${g2.cut ? ` · ${g2.cut}개 지움` : ''}</span>${g2.snag ? icon('triangle-alert') : ''}</button>`).join('') || empty('맞는 파라미터가 없습니다.')}</div>
    ${g ? `<div class="two"><div><h3 class="sk-title">지금 ${g.l.length}개</h3>${g.l.map(p => row(p, true)).join('')}</div><div><h3 class="sk-title">저장한 뒤 ${left.length}개</h3>${left.map(p => row(p, false)).join('') || '<p class="sk-meta">이 묶음은 남지 않습니다.</p>'}</div>${uses.length ? `<p class="wide">이 묶음의 값을 쓰는 수식: ${uses.map(p => `<b class="mono">${pname(p)}</b> <span class="mono">${calc(p, e.ps)}</span>`).join(', ')}</p>` : ''}</div>` : ''}</div></section>${editBar(e)}${editJobs()}`;
}

// ---------- 다운로드 B: 이름을 여러 줄 붙여 넣는다. 못 찾은 줄과 여러 개 나온 줄을 조용히 넘기지 않는다 ----------
function lines() {
  const got = new Set();
  return S.paste.text.split('\n').map(s => s.trim()).filter(Boolean).map(text => {
    const [cls, name] = text.includes('/') ? text.split('/') : [S.cls || '', text];
    const l = S.src ? RECIPES.filter(r => r.cls.toLowerCase() === cls.toLowerCase() && r.idp.toLowerCase() === name.toLowerCase() && verOf(S.src, r)) : [], r = l.length === 1 ? l[0] : l.find(r => r.p === S.paste.pick[text]);
    const drop = S.paste.drop.has(text), again = !drop && r && got.has(r.p); if (r && !drop) got.add(r.p);
    return { text, l, r, drop, again, open: !drop && !r };
  });
}
function downloadB() {
  const L = lines(), ok = L.filter(x => x.r && !x.drop && !x.again), open = L.filter(x => x.open);
  return `${srcPane()}<section class="dashboard-surface pane" aria-label="이름으로 받기"><header><h2 class="sk-heading">이름으로 받기</h2><span class="end"><span class="sk-label">class</span><select class="sk-input sm" data-in="pcls" aria-label="class">${classes().map(c => `<option ${c === S.cls ? 'selected' : ''}>${c}</option>`).join('')}</select>${btn('예시 넣기', 'sample', { cls: 'sm', ic: 'clipboard-paste' })}</span></header>
    <div class="paste"><textarea class="sk-input mono" data-in="paste" rows="12" spellcheck="false" placeholder="recipe 이름을 한 줄에 하나씩&#10;다른 class는 class/recipe" aria-label="recipe 이름">${esc(S.paste.text)}</textarea>
    <div class="res">${L.map(x => `<div class="rl ${x.open ? 'open' : ''}" data-k="${esc(x.text)}"><span class="mono">${esc(x.text)}</span>${x.drop ? `<span class="sk-meta">뺌</span><button type="button" class="link" data-do="undrop|${esc(x.text)}">되돌리기</button>`
      : x.again ? '<span class="sk-meta">위와 같음</span>' : x.l.length > 1 ? `<span class="chips">${x.l.map(r => chip(`dup|${esc(x.text)}|${r.p}`, x.r === r, `idw <span class="mono">${r.idw}</span>`, 'ink')).join('')}</span>` : x.r ? icon('check') : `<span>이 장비에 없습니다</span><button type="button" class="link" data-do="dropline|${esc(x.text)}">빼기</button>`}</div>`).join('') || empty('붙여 넣으면 찾은 결과가 나옵니다.')}</div></div></section>
    <div class="dashboard-surface act"><div class="picked"><b class="sk-body">${L.length}줄 · 받을 것 ${ok.length}개${open.length ? ` · 정할 것 ${open.length}줄` : ''}</b></div><span class="end">${btn(!L.length ? '이름을 붙여 넣으십시오' : open.length ? `정할 것 ${open.length}줄이 남았습니다` : `${ok.length}개 내려받기`, 'downlist', { cls: 'sk-btn--primary', ic: 'download', dis: !ok.length || open.length > 0 })}</span></div>
    ${downs.length ? `<section class="dashboard-surface" data-k="downs">${downs.map(downCard).join('')}</section>` : ''}`;
}

// ---------- 히스토리 B: 장비나 recipe 하나가 언제부터 달라졌나 ----------
const resultOf = (t, x) => { const b = t.bad.find(b => b.u.p === x.u.p); return t.st !== 'done' ? ['run', '진행 중'] : b ? (b.k === 'unc' ? ['warn', '불명확'] : ['bad', '일부 실패']) : t.why === '취소' ? ['idle', '취소됨'] : ['ok', x.u.kind === 'idp' ? 'idp 검증됨' : '검증됨']; };   // 작업 전체가 아니라 이 장비, 이 recipe의 결과
const events = () => jobs.flatMap(j => j.targets.flatMap(t => t.xs.filter(x => !x.u.via).map(x => ({ j, t, x, res: resultOf(t, x) })))).sort((a, b) => b.j.id - a.j.id);
function historyB() {
  const by = S.hby, key = e => by === 'tool' ? e.t.id : e.x.u.name, q = (S.find.hist || '').trim().toLowerCase(), G = [...Map.groupBy(events(), key)].filter(([k]) => k.toLowerCase().includes(q)), k = G.some(g => g[0] === S.hkey) ? S.hkey : G[0]?.[0], l = G.find(g => g[0] === k)?.[1] || [];
  const j = l.find(e => e.j.id === S.hjob)?.j || l[0]?.j; if (j) S.openJobs.set(j.id, true);
  const vers = ({ x, res }) => x.u.kind === 'idw' ? '' : `${x.was ? `v${x.was.v}` : '없음'} → ${res[0] === 'ok' ? `v${x.ver.v}` : '?'}`;
  return `<section class="dashboard-surface pane" aria-label="변경 이력"><header><h2 class="sk-heading">변경 이력</h2>${chip('hby|tool', by === 'tool', '장비별', 'ink')}${chip('hby|recipe', by === 'recipe', 'recipe별', 'ink')}<span class="end">${find('hist', by === 'tool' ? '장비 찾기' : 'recipe 찾기', 'sm')}</span></header>
    <div class="his"><div class="glist">${G.map(([g, es]) => `<button type="button" class="gbtn" aria-pressed="${g === k}" data-do="hkey|${g}"><b class="mono">${g}</b><span class="sk-meta">${es[0].j.at} · ${es.length}건</span>${es.some(e => ['bad', 'warn'].includes(e.res[0])) ? icon('triangle-alert') : ''}</button>`).join('') || empty('맞는 기록이 없습니다.')}</div>
    <div class="tl"><table class="sk-table"><thead><tr><th>시각</th><th>한 일</th><th>${by === 'tool' ? 'recipe' : '장비'}</th><th>버전</th><th>결과</th><th>누가</th></tr></thead><tbody>${l.map(e => `<tr class="${e.j === j ? 'on' : ''}" data-k="${e.j.id}${e.t.id}${e.x.u.p}"><td class="mono">${e.j.at}</td><td><button type="button" class="link" data-do="hjob|${e.j.id}">${e.j.edit ? `파라미터 ${e.j.edit.rows.length}개 지움` : `<span class="mono">${e.j.src}</span>에서 복사`}</button></td><td class="mono">${by === 'tool' ? e.x.u.name : e.t.id}</td><td class="mono">${vers(e)}</td><td>${tag(...e.res)}</td><td>${e.j.by}</td></tr>`).join('')}</tbody></table>${j ? jobCard(j) : ''}</div></div></section>`;
}

// ---------- 인폼 B: 장비·recipe·작업마다 글타래. 읽은 자리도 글타래마다 따로 둔다 ----------
const threadOf = m => m.ref ? `${m.ref.k}|${m.ref.v}` : 'all';
const unreadIn = k => informs.filter(m => threadOf(m) === k && m.by !== '나' && m.id > (S.read[k] ?? 4)).length;
const unreadB = () => [...new Set(informs.map(threadOf))].reduce((n, k) => n + unreadIn(k), 0);
function informB() {
  const G = Map.groupBy(informs, threadOf); ['all', ...(S.src ? [`tool|${S.src}`] : [])].forEach(k => G.has(k) || G.set(k, []));
  const keys = [...G.keys()].sort((a, b) => (b === 'all') - (a === 'all') || (G.get(b).at(-1)?.id || 0) - (G.get(a).at(-1)?.id || 0)), k = G.has(S.thread) ? S.thread : 'all', l = G.get(k), [kind, v] = k.split('|');
  if (document.hasFocus()) S.read[k] = l.at(-1)?.id ?? 0;
  const title = k => { const [kind, v] = k.split('|'); return k === 'all' ? '<b>모두에게</b>' : `<b class="mono">${kind === 'job' ? '#' : ''}${esc(v)}</b>`; };
  const work = kind === 'tool' ? jobs.filter(j => j.src === v || j.targets.some(t => t.id === v)).slice(0, 3) : [];
  return `<div class="his thr"><section class="dashboard-surface pane" aria-label="글타래"><header><h2 class="sk-heading">인폼</h2></header><div class="glist">${keys.map(x => `<button type="button" class="gbtn" aria-pressed="${x === k}" data-do="thread|${x}">${title(x)}<span class="sk-meta">${x === 'all' ? '' : REF[x.split('|')[0]]}</span>${unreadIn(x) ? tag('warn', `새 글 ${unreadIn(x)}`) : ''}<span class="last">${esc(G.get(x).at(-1)?.text || '아직 글이 없습니다')}</span></button>`).join('')}</div></section>
    <section class="dashboard-surface pane" aria-label="글"><header><h2 class="sk-heading">${k === 'all' ? '모두에게' : `${REF[kind]} <span class="mono">${kind === 'job' ? '#' : ''}${esc(v)}</span>`}</h2></header>
      ${work.length ? `<div class="chips">${work.map(j => `<button type="button" class="sk-chip" data-do="gojob|${j.id}"><span class="mono">#${j.id}</span> ${j.src === v && !j.edit ? '원본' : j.edit ? '수정' : '대상'} <small>${outcome(j)[1]}</small></button>`).join('')}</div>` : ''}
      <div class="msgs">${[...l].sort((a, b) => !!b.pin - !!a.pin || a.id - b.id).map(m => msgCard(m, m.pin)).join('') || empty('아직 글이 없습니다.')}</div>
      <div class="compose"><textarea id="say" class="sk-input" data-in="draft" maxlength="1000" placeholder="${k === 'all' ? '모두에게' : `${esc(v)}에`} 남길 글" aria-label="인폼">${esc(S.draft)}</textarea><div><span class="end">${btn('보내기', 'send', { cls: 'sk-btn--primary', ic: 'send', dis: !S.draft.trim() })}</span></div></div></section></div>`;
}

Object.assign(ACT, {
  step(n) { S.step = +n; if (S.step === 3) read(700); scrollTo(0, 0); },
  mfab(f) { S.mfab = f; S.mf = 'all'; }, mf(k) { S.mf = k; },
  mall(ids) { const l = ids.split(','), all = l.every(t => S.targets.has(t)); l.forEach(t => all ? S.targets.delete(t) : S.targets.add(t)); },
  omit(t, p) { const k = `${t}|${p}`; S.omit.has(k) ? S.omit.delete(k) : S.omit.add(k); },
  reg(r) { S.reg = +r; },
  pcls(c) { ACT.cls(c); }, paste(v) { S.paste = { text: v, pick: {}, drop: new Set() }; },
  sample() { const l = recipes(), twin = l.find((x, i) => l[i + 1]?.r.idp === x.r.idp); ACT.paste([l[3].r.idp, l[5].r.idp, twin.r.idp, 'GATE_CD_OLD_001', `DRAM_1B/${RECIPES.find(r => r.cls === 'DRAM_1B').idp}`, l[9].r.idp].join('\n')); },
  dup(t, p) { S.paste.pick[t] = p; }, dropline(t) { S.paste.drop.add(t); }, undrop(t) { S.paste.drop.delete(t); },
  downlist() { fetchZip(lines().filter(x => x.r && !x.drop && !x.again).map(x => unit('recipe', { r: x.r, ver: verOf(S.src, x.r) }))); ACT.paste(''); },
  hby(k) { S.hby = k; S.hkey = null; S.hjob = null; delete S.find.hist; }, hkey(k) { S.hkey = k; S.hjob = null; }, hjob(id) { S.hjob = +id; },
  thread(k, v) { S.thread = v ? `${k}|${v}` : k; }
});
