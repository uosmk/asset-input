  /* ---------- 통계 아래쪽: '무엇' (화면 47) ----------
     바뀐 돈 = 위에서 고른 두 날 사이에 넣은 돈과 시세·이자, 자산마다 얼마. 비중 = 고른 날의 자산마다 몇 %.
     자산을 누르면 그 자산 화면으로 이어져요. 넘기지 않고 한 화면에: 다 못 들어가면 마지막 줄이 '나머지 몇 개' */
  function stList(T, P, how) {
    var L = $('mix'), tabs = $('stTabs'), fut = stFut(), one = !!ST.a; tabs.hidden = fut || one; $('stBtns').textContent = '';
    if (fut) { if (how === 'fut' || how === 'go') { stGoalRow(T); return; } L.textContent = ''; stFutList(T, L); return; } L.textContent = ''; L.classList.toggle('enter', how === 'in' && !calm()); if (one) { stOne(T, P, L); return; }
    [].forEach.call(tabs.querySelectorAll('[role="tab"]'), function (b) { var on = b.dataset.v === ST.tab; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1; });
    var by = $('stBy'); by.hidden = ST.tab !== 'mix'; by.textContent = ST.by === 'cat' ? '자산별' : '분류별'; if (ST.tab === 'mix') { stMix(T, P, L); } else { stChg(T, P, L); }
  }
  function stParts(T, lo, hi) { /* 두 날 사이: 넣은 돈·몫 바뀜·시세 합과 자산마다. 자산별 기록이 없는 옛날이 끼면 셈하지 않아요 */
    var r = { dep: 0, shr: 0, mkt: 0, by: Object.create(null) }, L = T.idx, bad = false;
    L.slice(L.indexOf(lo) + 1, L.indexOf(hi) + 1).forEach(function (k) {
      if (bad) { return; } var l;
      if (k === T.live) { var o = liveDay(), p = recList().pop(); l = allA().map(function (a, j) { var x = num(p.vals[j]), z = num(o.vals[j]), c = x === null || z === null ? 0 : part(a, z, o.date) - part(a, x, o.date); return { a: a, chg: c, dep: 0, shr: 0, mkt: c }; }); }
      else { l = splitA(T.dates[k]); if (!l) { bad = true; return; } if (balTot) { l = l.map(function (x) { return { a: x.a, chg: x.raw, dep: x.f, shr: 0, mkt: x.raw - x.f }; }); } }
      l.forEach(function (x) { partAdd(r.by, x); r.dep += x.dep; r.shr += x.shr; r.mkt += x.mkt; });
    });
    if (bad) { return null; } r.dep = Math.round(r.dep); r.shr = Math.round(r.shr); r.mkt = Math.round(T.v[hi] - T.v[lo]) - r.dep - r.shr; r.l = Object.keys(r.by).map(function (n) { return r.by[n]; }).filter(function (x) { return Math.round(x.chg) || Math.round(x.dep) || Math.round(x.mkt); }).sort(function (x, y) { return Math.abs(y.chg) - Math.abs(x.chg); }); return r;
  }
  function stRow(o) { /* 한 줄: 그림, 이름, (막대), 금액, (비율) */
    var b = el(o.go ? 'button' : 'div', 'stR' + (o.c ? ' ' + o.c : '')); if (o.go) { b.type = 'button'; b.onclick = o.go; }
    if (o.a) { b.appendChild(aIco(o.a.name)); } else { var m = el('i', 'mk'); m.setAttribute('aria-hidden', 'true'); if (o.k) { m.style.setProperty('--mk', 'var(--k-' + o.k + ')'); } b.appendChild(m); }
    if (o.a) { b.style.setProperty('--mk', 'var(--k-' + assetKind(o.a.name) + ')'); } var n = el('span', 'nm', o.n); if (o.s) { n.appendChild(el('small', '', o.s)); } b.appendChild(n);
    if (o.w !== undefined) { var t = el('i', 'stW1'); t.setAttribute('aria-hidden', 'true'); t.style.setProperty('--w', o.w.toFixed(1) + '%'); b.appendChild(t); }
    b.appendChild(el('b', 'am' + (o.cl ? ' ' + o.cl : ''), o.v)); if (o.p !== undefined) { b.appendChild(el('b', 'pc', o.p)); if (o.g) { b.lastChild.appendChild(el('small', '', o.g)); } } if (o.say) { b.setAttribute('aria-label', o.say); } return b;
  }
  function stFill(L, rows, rest, gap) { /* 남은 높이에 맞게: 줄 높이는 36~48. 모자라면 마지막 줄에 나머지를 모아요 */
    var used = 0; [].forEach.call(L.children, function (c) { used += c.offsetHeight; }); var H = Math.max(36, L.clientHeight - used - (gap || 0)), n = rows.length, fit = Math.max(1, Math.floor(H / 36)), cut = n > fit; if (cut) { n = Math.max(1, fit - 1); }
    L.style.setProperty('--rh', Math.max(36, Math.min(48, Math.floor(H / (cut ? n + 1 : Math.max(1, n))))) + 'px'); rows.slice(0, n).forEach(function (r, j) { var q = stRow(r); q.style.setProperty('--i', String(j)); L.appendChild(q); }); if (cut) { var x = rest(rows.slice(n)); x.c = 'rest'; x.go = function () { stAllRows(rows); }; L.appendChild(stRow(x)); }
  }
  function stAllRows(rows) { popOpen('rest', ST.tab === 'mix' ? '비중' : '바뀐 돈', function (body) { var b = el('div', 'stL all'); body.appendChild(b); rows.forEach(function (r) { var go = r.go; b.appendChild(stRow(Object.assign({}, r, { go: go && function () { popClose(true); go(); } }))); }); }); }
  function stChg(T, P, L) {
    if (P.i === P.f) { L.appendChild(el('p', 'stN', '견줄 앞 기록이 없어요')); return; } var q = stParts(T, P.f, P.i); if (!q) { L.appendChild(el('p', 'stN', '이때는 자산별 기록이 없어요')); return; }
    var near = T.idx.indexOf(P.i) - T.idx.indexOf(P.f) === 1 && P.i !== T.live, h = el('button', 'stS'); h.type = 'button'; h.id = 'stS'; [['넣은 돈', q.dep, 'dep']].concat(q.shr ? [['몫 바뀜', q.shr, 'shr']] : [], [['시세·이자', q.mkt, 'mkt']]).forEach(function (z) { var c = el('span', 'stS1'); c.appendChild(el('span', 'k', z[0])); c.appendChild(el('b', hid() || z[2] === 'dep' ? '' : cls(z[1]), z[1] ? vSH(z[1]) : '0')); h.appendChild(c); });
    h.appendChild(chevIcon()); h.setAttribute('aria-label', '넣은 돈 ' + vS(q.dep) + ', 시세와 이자 ' + vS(q.mkt) + '. 누르면 자산마다'); h.onclick = function () { if (near && !balTot) { openWhy(T.dates[P.i]); } else { popOpen('why', '넣은 돈과 시세·이자', function (body) { partTable(body, q.l, null); }); } }; L.appendChild(h);
    var mx = q.l.reduce(function (m, x) { return Math.max(m, Math.abs(x.chg)); }, 1), rows = q.l.filter(function (x) { return Math.round(x.chg); }).map(function (x) { return { a: x.a, n: nmOf(x.a.name), v: vSH(x.chg), cl: hid() ? '' : cls(x.chg), w: Math.max(3, Math.abs(x.chg) / mx * 100), c: x.chg < 0 ? 'neg' : '', d: x.chg, go: function () { stGo(x.a.name); }, say: nmOf(x.a.name) + ' ' + vS(x.chg) + '. 누르면 이 자산' }; });
    if (!rows.length) { L.appendChild(el('p', 'stN', '바뀐 자산이 없어요')); return; } stFill(L, rows, function (r) { var s = r.reduce(function (t, x) { return t + x.d; }, 0); return { n: '나머지 ' + r.length + '개', v: s ? vSH(s) : '0', cl: hid() ? '' : cls(s) }; });
  }
  function stMix(T, P, L) {
    var V = stVals(T, P.i), d = T.dates[P.i], A = allA(); if (!V) { L.appendChild(el('p', 'stN', '이때는 자산별 기록이 없어요')); return; }
    var l = A.map(function (a, k) { return { a: a, v: part(a, num(V[k]), d) }; }).filter(function (x) { return x.v !== null && x.v !== 0; }), owe = l.filter(function (x) { return x.v < 0; }), cat = ST.by === 'cat', tg = cat ? targetsNow() : Object.create(null); l = l.filter(function (x) { return x.v > 0; });
    if (cat) { var m = Object.create(null); l.forEach(function (x) { var c = x.a.cat || '기타'; m[c] = (m[c] || 0) + x.v; }); l = Object.keys(m).map(function (c) { return { c: c, v: m[c] }; }); } l.sort(function (x, y) { return y.v - x.v; });
    var tot = l.reduce(function (s, x) { return s + x.v; }, 0), pc = shares(l.map(function (x) { return x.v; }), tot, 1000), ck = cat ? kinds(l.map(function (x) { return catKind(x.c); })) : null, bar = el('div', 'stBr'); bar.setAttribute('aria-hidden', 'true'); if (!l.length) { L.appendChild(el('p', 'stN', '금액이 없어요')); return; }
    if (cat) { var np = {}; l.forEach(function (x, j) { np[x.c] = Math.round(pc[j] / 10); }); tgArgs = { names: l.map(function (x) { return x.c; }), pc: np }; }
    l.forEach(function (x, j) { var i = el('i'); i.style.setProperty('--w', String(pc[j])); i.style.setProperty('--mk', 'var(--k-' + (cat ? ck[j] : assetKind(x.a.name)) + ')'); bar.appendChild(i); }); L.appendChild(bar);
    var rows = l.map(function (x, j) { var p = (pc[j] / 10).toLocaleString('ko-KR') + '%', n = cat ? x.c : nmOf(x.a.name), t = cat ? tg[x.c] : undefined; return { a: x.a, k: cat ? ck[j] : '', n: n, v: vF(x.v), p: p, pv: pc[j], d: x.v, g: t !== undefined ? '목표 ' + t : '', c: t !== undefined && Math.abs(pc[j] / 10 - t) > 5 ? 'off' : '', go: cat ? function () { openTargets(tgArgs.names, tgArgs.pc); } : function () { stGo(x.a.name); }, say: n + ' ' + vF(x.v) + vU() + ', ' + p + (t !== undefined ? ', 목표 ' + t + '%' : '') + (cat ? '. 누르면 목표 비율' : '. 누르면 이 자산') }; });
    if (owe.length) { var o = owe.reduce(function (s, x) { return s + x.v; }, 0); rows.push({ k: 'etc', n: '빚', v: vF(o), cl: 'down', p: '', d: o, pv: 0 }); }
    stFill(L, rows, function (r) { return { n: '나머지 ' + r.length + '개', v: vF(r.reduce(function (t, x) { return t + x.d; }, 0)), p: (r.reduce(function (t, x) { return t + x.pv; }, 0) / 10).toLocaleString('ko-KR') + '%' }; });
  }
  var tgArgs = null;
  /* 자산 하나: 알맞은 숫자 넷과 지난 기록. 맨 아래에서 바로 기록하러 가요 */
  function stFacts(T, P) { /* 알맞은 숫자 넷 */
    var a = stAsset(ST.a), last = T.idx[T.idx.length - 1], v = T.v[P.i], on = active(a, D.today), mon = on ? monAt(a, D.today) * (balTot || stAll() ? 1 : shareAt(a, D.today)) : 0, V = stVals(T, P.i), tot = V ? sumBy(V, T.dates[P.i]) : 0, mx = peakOf(T), end = a.end && YMD.test(a.end) && a.end >= D.today ? a.end : '', C = [], add = function (k, x, c, s) { C.push([k, x, c || '', s || '']); };
    var r0 = recOps(), i0 = -1, i1 = -1; r0.forEach(function (o, j) { if (o.date === T.dates[P.f]) { i0 = j; } if (o.date === T.dates[P.i]) { i1 = j; } }); if (P.i === T.live) { i1 = r0.length - 1; } var ro = i0 >= 0 && i1 > i0 ? oneRoi(ST.a, i0, i1) : null;
    if (ro && ro.gain) { add('번 돈', vSH(ro.gain * (balTot || stAll() ? 1 : shareAt(a, D.today))), cls(ro.gain), roiText(ro)); } if (mon > 0) { add('매달', vH(mon)); }
    if (end) { var left = daysBetween(D.today, end); add('만기', left ? left + '일 남음' : '오늘', '', dnear(end)); if (mon > 0) { add('만기 때', vH(T.v[last] + mon * Math.max(0, Math.round(left / MON))), '', '예상'); } }
    if (tot > 0 && v > 0 && !(stAll() && !balTot)) { add('비중', (Math.round(v / tot * 1000) / 10).toLocaleString('ko-KR') + '%'); } if (mx >= 0 && T.v[mx] > v) { var p = parts(T.dates[mx]); add('최고점보다', vSH(v - T.v[mx]), 'down', p.y % 100 + '년 ' + p.m + '월'); }
    var g = el('div', 'stG'); C.slice(0, 4).forEach(function (z) { var c = el('div', 'stG1'); c.appendChild(el('span', 'k', z[0])); c.appendChild(el('b', hid() ? '' : z[2], z[1])); if (z[3]) { c.appendChild(el('small', '', z[3])); } g.appendChild(c); }); return C.length ? g : null;
  }
  function stRecBtn() { var go = navBtn('기록하기', 'save', 'stRec', function () { var n = ST.a; closeCharts(); goInput(n); }); go.setAttribute('aria-label', nmOf(ST.a) + ' 기록하기'); $('stBtns').appendChild(go); }
  function stOne(T, P, L) {
    var last = T.idx[T.idx.length - 1], g = stFacts(T, P); if (g) { L.appendChild(g); }
    L.style.setProperty('--rh', '40px'); var rows = T.idx.filter(function (k) { return k !== T.live; }).map(function (k) { var q = T.idx[T.idx.indexOf(k) - 1], d = q === undefined ? null : T.v[k] - T.v[q]; return { k: k, d: d }; }).filter(function (x) { return x.d !== 0; }).reverse(), used = g ? g.offsetHeight : 0, room = Math.max(0, Math.floor((L.clientHeight - used) / 40)); /* 바뀐 때만 */
    rows.slice(0, room).forEach(function (x) { var b = el('button', 'stR his'), day = T.dates[x.k]; b.type = 'button'; b.appendChild(el('span', 'nm', dnear(day))); b.appendChild(el('span', 'dl ' + (x.d === null || hid() ? '' : cls(x.d)), x.d === null ? '첫 기록' : vSH(x.d))); b.appendChild(el('b', 'am', vF(T.v[x.k]))); if (x.k === P.i) { b.classList.add('on'); } b.onclick = function () { ST.d = x.k === last ? '' : day; buzz(6); draw('go'); }; L.appendChild(b); }); L.style.setProperty('--rh', '40px');
    if (active(stAsset(ST.a), D.today) && nextPick() >= 0) { stRecBtn(); }
  }
  function stGoalRow(T) { /* 앞날 맨 위 줄: 목표에 닿는 때 */
    var b = $('stGoal'); if (!b) { return; } b.textContent = ''; var gl = goalNow(), t = futTot() ? '순자산에서 보여요' : gl === null ? '정하기' : T.S.net >= gl ? '이뤘어요' : T.hit === null ? '30년 넘게' : futYm(T.hit); b.appendChild(el('span', 'futK', gl === null ? '목표' : '목표 ' + vH(gl))); b.appendChild(el('b', 'futV', t)); b.appendChild(chevIcon()); b.setAttribute('aria-label', '목표 ' + (gl === null ? '정하기' : vH(gl) + ', ' + t + '. 누르면 고쳐요'));
  }
  function stFutList(T, L) {
    var b = el('button', 'futR fq'); b.type = 'button'; b.id = 'stGoal'; b.onclick = openGoal; L.appendChild(b); stGoalRow(T); futCtl(L);
    var room = Math.max(0, Math.floor((L.clientHeight - 152) / 40)); L.style.setProperty('--rh', '40px'); T.evs.slice(0, room).forEach(function (e) { var r = el('button', 'stR his'); r.type = 'button'; r.appendChild(el('span', 'nm', e.n)); r.appendChild(el('span', 'dl', '')); r.appendChild(el('b', 'am', dnear(new Date(e.t).toISOString().slice(0, 10)))); r.onclick = function () { ST.d = new Date(e.t).toISOString().slice(0, 10); buzz(6); draw('go'); }; L.appendChild(r); });
  }
  (function () {
    [].forEach.call($('stTabs').querySelectorAll('[role="tab"]'), function (b) { b.onclick = function () { if (ST.tab === b.dataset.v) { return; } ST.tab = b.dataset.v; buzz(6); draw(); }; b.addEventListener('keydown', function (e) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); var o = $('stTabs').querySelector('[role="tab"][aria-selected="false"]'); o.click(); o.focus(); } }); });
    $('stBy').onclick = function () { ST.by = ST.by === 'cat' ? 'asset' : 'cat'; prefSet('asset.mixBy', ST.by); buzz(6); draw(); };
  })();
  function openWhat() { /* 자산 화면의 이름: 다른 자산으로 바로 */
    popOpen('what', '자산', function (body) {
      var L = el('div', 'stL all'); body.appendChild(L); var add = function (name, text, v, a, c) { var q = stRow({ a: a, k: 'etc', n: text, v: v, c: ST.a === name ? 'cur' : c || '', go: function () { popClose(true); if (ST.a !== name) { ST.a = name; ST.via = false; ST.d = ''; ST.fd = ''; ST.vw = null; guardLater(); buzz(8); draw('in'); } } }); L.appendChild(q); };
      var R = recList(), l = liveDay() || R[R.length - 1], old = []; add('', '전체', vH(l ? sumBy(l.vals, l.date) : 0), null);
      ordSort(allA().map(function (a, k) { return { a: a, k: k }; }), function (x) { return x.a.name; }).forEach(function (x) { var v = l ? num(l.vals[x.k]) : null; if (v !== null) { add(x.a.name, nmOf(x.a.name), vH(part(x.a, v, l.date, shareAt(x.a, l.date) === 0)), x.a); } else if (R.some(function (o) { return num(o.vals[x.k]) !== null; })) { old.push(x.a); } });
      old.forEach(function (a) { add(a.name, nmOf(a.name), '', a, 'rest'); }); /* 끝난 자산은 아래에 옅게 */
    });
  }
