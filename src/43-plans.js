  /* ---------- 고르는 안 세 가지 (화면 49 시험. 사용자 12-29 "통계 보기 더 쉽게 혁신적 재구성", "홈화면 그래프도 마찬가지") ----------
     시험 화면에서만 켜져요(실제 앱에서는 PL이 늘 0). 하나를 고르시면 나머지는 지우고 그 안을 제자리에 넣어요.
     셋 다 같은 약속을 써요: 홈 = 지금 얼마 있나, 통계 = 얼마 늘었나. 그림을 톡 누르면 그날, 쓱 밀면 그 사이. 띠와 손잡이, 그림 고르기 단추는 없어요.
       1 달마다    홈 달마다 막대 · 통계 해마다 한 줄, 달마다 한 칸
       2 네 가지 답  홈 넣은 돈 위에 번 돈 · 통계 얼마나, 왜, 어디에, 목표까지. 누르면 그 답이 펼쳐져요
       3 그때와 지금 홈 두 날을 잡고 옮기기 · 통계 그때 금액에서 지금 금액까지 자산마다 한 칸씩
     PS: r 기간 · a, b 손으로 고른 두 날(빈칸이면 기간 그대로) · o 펼친 답 · y 1안에서 고른 해 */
  var PL = 0, PS = { r: '12', a: '', b: '', o: '', y: 0, go: '' }, PLV = null;
  if (window.__pvIsolated) { PL = Number((/[?&]plan=([0-3])/.exec(location.search) || [])[1] || pref('asset.plan', '2')) || 0; if (PL > 3) { PL = 0; } }
  var PL_L = 64, PL_R = 16;
  function plData() { /* 지난 기록 + 오늘 + 앞으로 1년(달마다) */
    var T = tlData(), S = T.S, end = nth1(S.t, 12); T.now = S.live ? T.ah[0] : T.last; T.past = T.rec.concat(S.live ? [T.ah[0]] : []);
    T.next = T.ah.filter(function (k) { return T.t[k] > S.t && T.t[k] <= end && new Date(T.t[k]).getUTCDate() === 1; }); T.all = T.past.concat(T.next); T.idx = T.all; T.v = T.net; T.live = S.live ? T.now : undefined; return T;
  }
  function plAt(T, d) { var r = -1; T.all.forEach(function (k) { if (T.dates[k] === d) { r = k; } }); return r; }
  function plBase(T, r) { /* 기간 단추가 뜻하는 두 날 */
    if (r === 'fut') { return [T.now, T.next[T.next.length - 1]]; } if (r === 'all') { return [T.past[0], T.now]; }
    var cut = T.t[T.now] - Number(r) * MON * futMs - 15 * futMs, l = T.past.filter(function (k) { return T.t[k] >= cut; }); return [l[0], T.now];
  }
  function plSpan(T) { var a = plAt(T, PS.a), b = plAt(T, PS.b); if (a >= 0 && b >= 0 && a !== b) { return T.all.indexOf(a) < T.all.indexOf(b) ? [a, b, true] : [b, a, true]; } if (b >= 0) { var j = T.all.indexOf(b); return [T.all[Math.max(0, j - 1)], b, true, true]; } return plBase(T, PS.r).concat([false]); }
  function plSee(T) { /* 그림에 보일 날들 */ var b = plBase(T, PS.r), i = T.all.indexOf(b[0]), j = T.all.indexOf(b[1]); if (PS.r === 'fut') { i = Math.max(0, i - 6); } return T.all.slice(i, j + 1); }
  function plReset() { PS.a = PS.b = ''; }
  function plEst(T, k) { return T.next.indexOf(k) >= 0; }
  function plWhen(T, sp) { /* 언제부터 언제까지 */
    var a = T.dates[sp[0]], b = T.dates[sp[1]]; if (!sp[2]) { var nm = { 6: 183, 12: 365, 36: 1096 }[PS.r]; if (nm && sp[0] === T.all[0] && (ms(b) - ms(a)) / 864e5 < nm * 0.9) { return '처음부터'; } /* 기록이 그만큼 없으면 */ return { 6: '6달 동안', 12: '1년 동안', 36: '3년 동안', all: '처음부터', fut: '1년 뒤 예상' }[PS.r]; }
    if (sp[3]) { return dnear(b); } return futYm(ms(a)) + '부터 ' + (sp[1] === T.now ? '지금까지' : (parts(a).y === parts(b).y ? parts(b).m + '월' : futYm(ms(b))) + '까지');
  }
  function plParts(T, a, b) { /* 두 날 사이의 넣은 돈과 번 돈, 자산마다. 앞날은 넣을 돈만. 자산별 기록이 없으면 null */
    var j = T.all.indexOf(T.now), ia = T.all.indexOf(a), ib = T.all.indexOf(b), r = ia < j ? stParts(T, a, ib <= j ? b : T.now) : { dep: 0, shr: 0, mkt: 0, by: Object.create(null), l: [] }; if (!r) { return null; }
    if (ib > j) { var s = ia > j ? a : T.now, x = haVals(T, s), y = haVals(T, b), m = Object.create(null); r.l.forEach(function (q) { m[q.a.name] = q; });
      allA().forEach(function (g, i) { var p = part(g, num(x[i]), T.dates[s]), q = part(g, num(y[i]), T.dates[b]), d = (q || 0) - (p || 0); if (!d || p === null && q === null || q === null) { return; } if (!m[g.name]) { m[g.name] = { a: g, chg: 0, dep: 0, shr: 0, mkt: 0 }; r.l.push(m[g.name]); } m[g.name].chg += d; m[g.name].dep += d; });
      r.dep = Math.round(T.v[b] - T.v[a]) - r.mkt - r.shr; r.l.sort(function (u, v) { return Math.abs(v.chg) - Math.abs(u.chg); }); }
    return r;
  }
  function plPct(d, v) { if (!(v > 0) || !d || hid()) { return ''; } var p = Math.abs(d) / v * 100; return p >= 300 ? (Math.round((v + d) / v * 10) / 10).toLocaleString('ko-KR') + '배' : (Math.round(p * 10) / 10).toLocaleString('ko-KR') + '%'; }

  /* ---- 그리는 틀 ---- */
  function plSvg(box, W, H, say) { box.textContent = ''; return sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': say || '' }, box); }
  function plAxis(s, W, base, top, lo, hi, y, n) { var q = axList(lo, hi, n); if (q.length > 2) { var k = Math.ceil(22 / Math.max(1, Math.abs(y(q[1]) - y(q[0])))); q = q.filter(function (v, i) { return i % k === 0; }); } q.forEach(function (v) { var Y = y(v); if (Y < top - 4 || Y > base + 0.5) { return; } sv('line', { x1: PL_L, x2: W, y1: Y.toFixed(1), y2: Y.toFixed(1), 'class': 'haY' }, s); if (Y < base - 6 || v === 0) { stText(s, axSay(v), PL_R, Y + (v === 0 ? 0 : 4), 'start', 'plY'); } }); }
  function plTicks(s, T, L, X, y, W, skip) { /* 달 이름. 붙지 않게, 해가 바뀌면 해 */
    var last = -99, yr = parts(T.dates[L[0]]).y; if (parts(T.dates[L[0]]).m === 1) { yr = 0; } L.forEach(function (k, j) { var p = parts(T.dates[k]), nw = p.y !== yr, t = nw ? p.y % 100 + '년' : p.m + '월', x = X(k, j); if (x - last < 42 && !(nw && x - last > 30) || x > W - 14 || x < PL_L || (skip || []).some(function (z) { return Math.abs(z - x) < 46; })) { return; } yr = p.y; last = x; stText(s, t, x, y, 'middle', 'plT' + (nw ? ' yr' : '')); });
  }
  function plEnd(s, T, x, y, k, W, not) { /* 고른 날의 이름 */ var t = k === T.now ? '지금' : futYm(T.t[k]), w = tw(t, 12) / 2; x = Math.max(PL_R + w, Math.min(W - PL_R - w, x)); if (not !== undefined && Math.abs(not - x) < w * 2 + 8) { return x; } stText(s, t, x, y, 'middle', 'plT on'); return x; }
  /* 1안: 막대. 키가 곧 금액이라 0부터 시작해요 */
  function plBars(box, T, W, H) {
    var L = plSee(T), sp = plSpan(T), hi = Math.max.apply(null, L.map(function (k) { return T.v[k]; }).concat(T.gl !== null && PS.r === 'fut' ? [T.gl] : [])), lo = Math.min(0, Math.min.apply(null, L.map(function (k) { return T.v[k]; }))), top = 26, base = H - 24, y = function (v) { return top + (hi - v) / (hi - lo || 1) * (base - top); };
    var s = plSvg(box, W, H, '달마다 금액, 막대 ' + L.length + '개'), bd = (W - PL_L - PL_R) / L.length, bw = Math.max(2, Math.min(22, bd * 0.64)), X = function (k, j) { return PL_L + bd * ((j === undefined ? L.indexOf(k) : j) + 0.5); }, ia = T.all.indexOf(sp[0]), ib = T.all.indexOf(sp[1]); plAxis(s, W, base, top, lo, hi, y, 3);
    L.forEach(function (k, j) { var v = T.v[k], x = X(k, j), Y = Math.min(y(v), y(0)), h = Math.max(2, Math.abs(y(v) - y(0))), i = T.all.indexOf(k), on = i >= ia && i <= ib, c = 'plB' + (plEst(T, k) ? ' est' : '') + (k === sp[1] ? ' end' : sp[2] && !sp[3] && k === sp[0] ? ' end' : on && sp[2] && !sp[3] ? ' in' : ''); var n = sv('rect', { x: (x - bw / 2).toFixed(1), y: Y.toFixed(1), width: bw.toFixed(1), height: h.toFixed(1), rx: Math.min(4, bw / 3).toFixed(1), 'class': c }, s); n.style.setProperty('--i', String(j)); });
    var xa = L.indexOf(sp[0]) < 0 ? -99 : X(sp[0]), xb = X(sp[1]), own = sp[2], lab = function (k, x) { var t = vH(T.v[k]), w = tw(t, 12) / 2; stText(s, t, Math.max(PL_L + w, Math.min(W - PL_R - w, x)), y(T.v[k]) - 7, 'middle', 'plV'); };
    if (T.gl !== null && PS.r === 'fut') { sv('line', { x1: PL_L, x2: W, y1: y(T.gl).toFixed(1), y2: y(T.gl).toFixed(1), 'class': 'stGl' }, s); stText(s, '목표', W - PL_R, y(T.gl) - 6, 'end', 'plT'); }
    if (own) { var q = plEnd(s, T, xb, H - 5, sp[1], W); if (!sp[3]) { plEnd(s, T, xa, H - 5, sp[0], W, q); if (xb - xa > 56) { lab(sp[0], xa); } } lab(sp[1], xb); plTicks(s, T, L, X, H - 5, W, sp[3] ? [xb] : [xa, xb]); } else { plTicks(s, T, L, X, H - 5, W); }
    PLV = { L: L, X: X, box: box };
  }
  /* 2안: 넣은 돈(점선) 위에 번 돈(초록). 두 선 사이가 곧 번 돈이에요 */
  function plGain(box, T, W, H, small) {
    var L = plSee(T), sp = plSpan(T), t0 = T.t[L[0]], t1 = T.t[L[L.length - 1]], C = plCost(T, sp), vs = L.map(function (k) { return T.v[k]; }).concat(C ? C.map(function (q) { return q[1]; }) : []), hi = Math.max.apply(null, vs), lo = Math.min.apply(null, vs), g = Math.max(hi - lo, hi * 0.05, 1); hi += g * 0.05; lo -= g * 0.12;
    var top = small ? 22 : 26, base = H - 24, y = function (v) { return top + (hi - v) / (hi - lo) * (base - top); }, x = function (t) { return PL_L + 4 + (t - t0) / (t1 - t0 || 1) * (W - PL_L - PL_R - 12); }, X = function (k) { return x(T.t[k]); }, s = plSvg(box, W, H, (balTot ? '총합' : '순자산') + ' 흐름과 그사이 넣은 돈'), P = L.map(function (k) { return [X(k), y(T.v[k])]; }), df = sv('defs', {}, s), own = sp[2] && !sp[3];
    plAxis(s, W, base, top, lo, hi, y, H < 150 ? 2 : 3); var xa = X(sp[0]), xb = X(sp[1]), id = small ? 'plgS' : 'plgH', cr = function (n, d) { sv('path', { d: d }, sv('clipPath', { id: id + n }, df)); };
    if (C && C.length > 1) {
      var cp = C.map(function (q) { return [x(q[0]), y(q[1])]; }), cd = 'M' + cp.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'), e = cp[cp.length - 1], f = cp[0], sel = L.filter(function (k) { return T.t[k] >= T.t[sp[0]] && T.t[k] <= T.t[sp[1]]; }).map(function (k) { return [X(k), y(T.v[k])]; }), ar = smooth(sel) + 'L' + cp.slice().reverse().map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L') + 'Z';
      cr('u', cd + 'L' + e[0] + ',0L' + f[0] + ',0Z'); cr('d', cd + 'L' + e[0] + ',' + H + 'L' + f[0] + ',' + H + 'Z'); sv('path', { d: cd + 'L' + e[0].toFixed(1) + ',' + base + 'L' + f[0].toFixed(1) + ',' + base + 'Z', 'class': 'plDep' }, s); sv('path', { d: ar, 'class': 'plWin', 'clip-path': 'url(#' + id + 'u)' }, s); sv('path', { d: ar, 'class': 'plLose', 'clip-path': 'url(#' + id + 'd)' }, s); sv('path', { d: cd, 'class': 'plCost' }, s);
    }
    var n = L.filter(function (k) { return !plEst(T, k); }).length, on = function (cl, q) { if (q.length > 1) { sv('path', { d: smooth(q), 'class': cl }, s); } }; on('plL' + (own ? ' off' : ''), P.slice(0, n)); if (n < P.length) { on('plL est', P.slice(Math.max(0, n - 1))); } if (own) { on('plL', L.filter(function (k) { return T.t[k] >= T.t[sp[0]] && T.t[k] <= T.t[sp[1]] && !plEst(T, k); }).map(function (k) { return [X(k), y(T.v[k])]; })); }
    if (own || sp[3]) { (sp[3] ? [xb] : [xa, xb]).forEach(function (z) { sv('line', { x1: z.toFixed(1), x2: z.toFixed(1), y1: top - 8, y2: base, 'class': 'plM' }, s); }); }
    sv('circle', { cx: xa.toFixed(1), cy: y(T.v[sp[0]]).toFixed(1), r: 4, 'class': 'plO' + (sp[3] ? ' hide' : '') }, s); sv('circle', { cx: xb.toFixed(1), cy: y(T.v[sp[1]]).toFixed(1), r: 6, 'class': 'plD' + (plEst(T, sp[1]) ? ' est' : '') }, s);
    if (sp[2]) { var q0 = plEnd(s, T, xb, H - 5, sp[1], W); if (own) { plEnd(s, T, xa, H - 5, sp[0], W, q0); } plTicks(s, T, L, X, H - 5, W, own ? [xa, xb] : [xb]); } else { plTicks(s, T, L, X, H - 5, W); }
    PLV = { L: L, X: X, box: box };
  }
  function plCost(T, sp) { /* 시작 금액에 그사이 넣은 돈만 더한 선 */
    var i = T.all.indexOf(sp[0]), j = T.all.indexOf(sp[1]), v = T.v[sp[0]], o = [[T.t[sp[0]], v]]; for (var n = i + 1; n <= j; n++) { var r = plEst(T, T.all[n]) ? { dep: T.v[T.all[n]] - T.v[T.all[n - 1]], shr: 0 } : stParts(T, T.all[n - 1], T.all[n]); if (!r) { return null; } v += r.dep + r.shr; o.push([T.t[T.all[n]], v]); } return o;
  }
  /* 3안: 처음부터 앞으로 1년까지 늘 다 보이고, 두 날을 잡고 옮겨요 */
  function plGrip(box, T, W, H, small) {
    var L = T.all, sp = plSpan(T), a = sp[0], b = sp[1], t0 = T.t[L[0]], t1 = T.t[L[L.length - 1]], vs = L.map(function (k) { return T.v[k]; }), hi = Math.max.apply(null, vs), lo = Math.min(0, Math.min.apply(null, vs)), top = 34, base = H - 34, y = function (v) { return top + (hi - v) / (hi - lo || 1) * (base - top); }, X = function (k) { return PL_L + 8 + (T.t[k] - t0) / (t1 - t0 || 1) * (W - PL_L - PL_R - 20); };
    var s = plSvg(box, W, H, '처음부터 앞으로 1년까지. 두 날을 옮길 수 있어요'), P = L.map(function (k) { return [X(k), y(T.v[k])]; }), n = T.past.length, xa = X(a), xb = X(b), df = sv('defs', {}, s); plAxis(s, W, base, top - 8, lo, hi, y, H < 170 ? 2 : 3); sv('rect', { x: xa.toFixed(1), y: 0, width: Math.max(0, xb - xa).toFixed(1), height: H }, sv('clipPath', { id: small ? 'plcS' : 'plcG' }, df));
    var d0 = smooth(P.slice(0, n)), d1 = smooth(P.slice(n - 1)), ar = function (q) { return smooth(q) + 'L' + q[q.length - 1][0].toFixed(1) + ',' + base + 'L' + q[0][0].toFixed(1) + ',' + base + 'Z'; }, g = sv('g', { 'clip-path': 'url(#' + (small ? 'plcS' : 'plcG') + ')' }, s);
    sv('path', { d: ar(P.slice(0, n)), 'class': 'plA' }, g); if (P.length > n) { sv('path', { d: ar(P.slice(n - 1)), 'class': 'plA est' }, g); sv('path', { d: d1, 'class': 'plL est off' }, s); sv('path', { d: d1, 'class': 'plL est' }, g); } sv('path', { d: d0, 'class': 'plL off' }, s); sv('path', { d: d0, 'class': 'plL' }, g);
    var pill = function (k, x, side) { var t = k === T.now ? '지금' : futYm(T.t[k]), w = tw(t, 13) + 18; return { k: k, x: x, t: t, w: w, c: Math.max(PL_R + w / 2, Math.min(W - PL_R - w / 2, x)), s: side }; }, A = pill(a, xa, 'a'), B = pill(b, xb, 'b'), gap = (A.w + B.w) / 2 + 6 - (B.c - A.c); if (gap > 0) { A.c -= gap / 2; B.c += gap / 2; if (B.c + B.w / 2 > W - PL_R) { var o = B.c + B.w / 2 - W + PL_R; B.c -= o; A.c -= o; } if (A.c - A.w / 2 < PL_R) { var u = PL_R - A.c + A.w / 2; A.c += u; B.c += u; } }
    [A, B].forEach(function (q) { var Y = y(T.v[q.k]), e = plEst(T, q.k) ? ' est' : '', h = PS.go === q.s ? ' hold' : '', m = sv('g', { 'class': 'plG' + e + h }, s); sv('line', { x1: q.x.toFixed(1), x2: q.x.toFixed(1), y1: Y.toFixed(1), y2: base + 6 }, m); sv('circle', { cx: q.x.toFixed(1), cy: Y.toFixed(1), r: 13, 'class': 'h' }, m); sv('circle', { cx: q.x.toFixed(1), cy: Y.toFixed(1), r: 7 }, m); sv('rect', { x: (q.c - q.w / 2).toFixed(1), y: base + 6, width: q.w.toFixed(1), height: 26, rx: 9 }, m); stText(m, q.t, q.c, base + 23.5, 'middle', 'plP'); });
    var la = vH(T.v[a]), lb = vH(T.v[b]), wa = tw(la, 13) / 2, wb = tw(lb, 13) / 2, ca = Math.max(PL_L + wa, xa - wa + 6), cb = Math.min(W - PL_R - wb, xb), Ya = y(T.v[a]) - 18, Yb = y(T.v[b]) - 18; if (!(Math.abs(ca - cb) < wa + wb + 6 && Math.abs(Ya - Yb) < 15)) { stText(s, la, ca, Ya, 'middle', 'plV'); } stText(s, lb, cb, Yb, 'middle', 'plV');
    PLV = { L: L, X: X, box: box, grip: [xa, xb, A, B, base] };
  }
  function plDraw1(box, T, W, H, small) { if (PL === 1) { plBars(box, T, W, H); } else if (PL === 2) { plGain(box, T, W, H, small); } else { plGrip(box, T, W, H, small); } }

  /* 기간: 네 낱말. 홈과 통계가 같은 것을 써요 */
  function plWords(go) {
    var g = el('div', 'plR'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '보는 기간');
    [['12', '1년'], ['36', '3년'], ['all', '전체'], ['fut', '앞날']].forEach(function (z) { var b = el('button', '', z[1]); b.type = 'button'; b.dataset.r = z[0]; b.onclick = function () { PS.r = z[0]; plReset(); buzz(6); go(); }; g.appendChild(b); }); return g;
  }
  function plWordsPaint(g) { var own = !!PS.b; [].forEach.call(g.children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === PS.r && !own ? 'true' : 'false'); b.classList.toggle('was', b.dataset.r === PS.r && own); }); }
  function plLeg(p, box, lose) { /* 넣은 돈 · 번 돈 */
    box.textContent = ''; if (!p) { return; } [['넣은 돈', p.dep + p.shr, 'dep'], [p.mkt < 0 ? '잃은 돈' : '번 돈', p.mkt, p.mkt < 0 ? 'lose' : 'win']].forEach(function (z) { var c = el('span', 'plK ' + z[2]); c.appendChild(el('i')); c.appendChild(el('span', '', z[0])); c.appendChild(el('b', '', z[1] ? vSH(z[1]) : '0')); box.appendChild(c); });
  }

  /* ---- 손가락 ---- 톡 = 그날, 쓱 = 그 사이. 3안은 가까운 손잡이를 잡아요 */
  function plNear(cx) { var V = PLV; if (!V) { return -1; } var x = cx - V.box.getBoundingClientRect().left, r = -1, d = 1e9; V.L.forEach(function (k, j) { var z = Math.abs(V.X(k, j) - x); if (z < d) { d = z; r = k; } }); return r; }
  function plDown(T, cx) { /* 끌기 시작 */
    var k = plNear(cx); if (k < 0) { return null; } if (PL !== 3) { return { T: T, a: k, b: k }; }
    var x = cx - PLV.box.getBoundingClientRect().left, G = PLV.grip, sp = plSpan(T), dA = Math.min(Math.abs(x - G[0]), Math.abs(x - G[2].c)), dB = Math.min(Math.abs(x - G[1]), Math.abs(x - G[3].c)), s = dA < dB ? 'a' : 'b'; return { T: T, s: s, a: sp[0], b: sp[1], off: G[s === 'a' ? 0 : 1] - x };
  }
  function plMove(g, cx) { /* 바뀌었으면 true */
    var T = g.T, k = plNear(cx + (PL === 3 && Math.abs(g.off) < 40 ? g.off : 0)), I = function (q) { return T.all.indexOf(q); }; if (k < 0) { return false; }
    if (PL === 3) { var o = g.s === 'a' ? g.b : g.a; if (g.s === 'a' ? I(k) >= I(o) : I(k) <= I(o)) { k = T.all[I(o) + (g.s === 'a' ? -1 : 1)]; } if (k === undefined) { return false; } if (g.s === 'a') { g.a = k; } else { g.b = k; } PS.go = g.s; } else { if (g.b === k && PS.b) { return false; } g.b = k; }
    var A = T.dates[g.a], B = T.dates[g.b]; if (PL !== 3 && g.a === g.b) { A = ''; } else if (I(g.a) > I(g.b)) { var z = A; A = B; B = z; } if (PS.a === A && PS.b === B) { return false; } PS.a = A; PS.b = B; buzz(3); return true;
  }
  function plTap(T, cx) { var k = plNear(cx); if (k < 0) { return; } if (PL === 3) { var g = plDown(T, cx); g.off = 0; plMove(g, cx); PS.go = ''; return; } if (PS.b === T.dates[k] && !PS.a) { plReset(); } else { PS.a = ''; PS.b = T.dates[k]; if (k === T.all[0]) { plReset(); } } }

  /* ---- 홈 ---- */
  function plOn() { return PL > 0 && !!HA; }
  function plHome() { /* 그래프 자리에 안의 그림을 */
    var a = $('app'); a.dataset.pl = PL || ''; if (!PL) { return; } var sp = $('hSp'), b = $('plH');
    if (!b) { b = el('div', 'plH'); b.id = 'plH'; b.appendChild(el('div', 'plG0')); b.appendChild(el('div', 'plLg')); b.appendChild(plWords(function () { plHomeSet(); })); b.lastChild.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); sp.appendChild(b); } if (!HA) { b.hidden = true; return; } b.hidden = false;
    var T = plData(), H = (haFold ? haFold.ch : 240) - 40, lg = PL === 2 && H >= 138; plDraw1(b.firstChild, T, haW(), Math.max(96, H - (lg ? 28 : 0))); b.children[1].hidden = !lg; if (lg) { var s = plSpan(T); plLeg(plParts(T, s[0], s[1]), b.children[1]); } plWordsPaint(b.lastChild); plGeo();
  }
  function plGeo() { var b = $('plH'); if (!b || !PL) { return; } var q = Math.max(0, 1 - FD.p); b.style.setProperty('opacity', Math.max(0, Math.min(1, (q - 0.15) / 0.6)).toFixed(3)); b.style.setProperty('transform', 'translateY(' + (-(1 - q) * 28).toFixed(1) + 'px)'); }
  function plHomeSet(rest) { /* 고른 날을 큰 숫자와 자산 목록에 */
    var T = plData(), k = plSpan(T)[1]; if (!HA) { return; } HA.go = null; HA.k = k; HA.m = T.t[k]; plHome(); if (rest === false) { haSay(k); } else { haRest(); }
  }
  function plSaid() { /* 큰 숫자 아래: 이 기간에 얼마 늘었는지 */
    if (!PL || !HA || FD.to === 1) { return; } var T = plData(), s = plSpan(T), d = T.v[s[1]] - T.v[s[0]], n = $('hWhy'), w = plWhen(T, s); n.textContent = ''; n.appendChild(el('b', hid() ? '' : cls(d), d ? vSH(d) : '그대로')); n.appendChild(el('span', 'plW', w)); n.setAttribute('aria-label', w + ' ' + (d ? vSH(d) : '그대로') + '. 누르면 통계'); $('hNow').hidden = !PS.b;
  }

  /* ---- 통계 ---- */
  function plStats(how) {
    var c = $('charts'); c.dataset.pl = PL && !ST.a ? PL : ''; if (!PL || ST.a) { return false; } var T = plData(), b = $('plS'); c.removeAttribute('data-e'); ST.T = stData();
    if (!b) { b = el('div', 'plS'); b.id = 'plS'; c.insertBefore(b, $('stBtns')); } ntPaint(); if (PL === 1 && !PS.b && !PS.y) { PS.y = yearOf(T.dates[T.now]); }
    var sp = plStSpan(T), d = T.v[sp[1]] - T.v[sp[0]], hv = $('hV'), to = d ? vS(d) : '그대로'; $('whatT').textContent = '통계'; $('whatT').style.removeProperty('font-size'); $('stTag').textContent = '';
    if (how === 'go' || !hv.textContent) { stopRoll(hv); hv.textContent = to; } else if (hv.textContent !== to || hv.__roll) { rollText(hv, to, 380); } stHvFit(hv, to); [].forEach.call($('heroBox').querySelectorAll('.nts'), function (n) { n.classList.remove('off'); });
    var s = $('hS'), pc = plPct(d, T.v[sp[0]]); s.textContent = ''; s.appendChild(el('span', 'hl', PL === 1 && sp[4] ? sp[4] : plWhen(T, sp))); if (pc) { s.appendChild(el('b', cls(d), pc)); } $('stNow').hidden = true;
    if (PL === 1) { plYears(b, T, sp, how); } else if (PL === 2) { plFour(b, T, sp, how); } else { plStair(b, T, sp, how); } return true;
  }
  function plStSpan(T) { if (PL !== 1 || PS.b) { return plSpan(T); } var Y = plYearOf(T, PS.y); return Y ? [Y.a, Y.b, true, false, PS.y + '년' + (Y.est ? ' 예상' : '')] : plSpan(T); }
  /* 그 달에 바뀐 돈의 달. 1일 기록은 지난달에 바뀐 돈이에요(한 해 돌아보기와 같은 셈) */
  function plMon(d) { var p = parts(d); return p.d === 1 ? (p.m === 1 ? { y: p.y - 1, m: 12 } : { y: p.y, m: p.m - 1 }) : { y: p.y, m: p.m }; }
  function plGridOf(T) { var o = [], by = {}; T.all.forEach(function (k, j) { if (!j) { return; } var q = plMon(T.dates[k]), y = by[q.y]; if (!y) { y = by[q.y] = { y: q.y, a: T.all[j - 1], b: k, m: {}, est: plEst(T, k) }; o.push(y); } y.b = k; y.d = T.v[k] - T.v[y.a]; var c = y.m[q.m] || (y.m[q.m] = { a: T.all[j - 1], b: k, m: q.m, y: q.y }); c.b = k; c.d = T.v[k] - T.v[c.a]; c.est = plEst(T, k); }); return o; }
  function plYearOf(T, y) { return plGridOf(T).filter(function (q) { return q.y === y; })[0] || null; }
  function plYears(b, T, sp, how) {
    var G = plGridOf(T).slice(-5), mx = [], ia = T.all.indexOf(sp[0]), ib = T.all.indexOf(sp[1]); G.forEach(function (y) { Object.keys(y.m).forEach(function (m) { mx.push(Math.abs(y.m[m].d)); }); }); mx.sort(function (u, v) { return v - u; }); var top = Math.max(1, mx.length > 4 && mx[0] > mx[1] * 1.8 ? mx[1] * 1.15 : mx[0] || 1);
    b.textContent = ''; var g = el('div', 'plYs'), H = Math.max(44, Math.min(84, Math.floor((b.clientHeight - 24 - 44 - Math.min(5, D.assets.length) * 40) / G.length))); g.style.setProperty('--yh', H + 'px'); b.appendChild(g); PLV = null; var hits = [];
    G.forEach(function (y) {
      var r = el('div', 'plYr' + (y.est ? ' est' : '') + (!PS.b && PS.y === y.y ? ' on' : '')), n = el('button', 'plYn'); n.type = 'button'; n.appendChild(el('b', '', y.y % 100 + '년')); n.appendChild(el('span', hid() ? '' : cls(y.d), y.d ? vSH(y.d) : '0')); n.setAttribute('aria-label', y.y + '년 ' + (y.est ? '예상 ' : '') + vSH(y.d)); n.onclick = function () { PS.y = y.y; plReset(); buzz(6); plStats(); }; r.appendChild(n); var c = el('div', 'plYc'); r.appendChild(c);
      var neg = Object.keys(y.m).some(function (m) { return y.m[m].d < 0; }), up = neg ? 0.74 : 0.92;
      for (var m = 1; m <= 12; m++) { var q = y.m[m], z = el('i', 'plYm'); z.style.setProperty('--m', String(m)); if (q) { var h = Math.max(0.03, Math.min(1, Math.abs(q.d) / top)), jb = T.all.indexOf(q.b), ja = T.all.indexOf(q.a), on = ja >= ia && jb <= ib; z.className = 'plYm has' + (q.d < 0 ? ' neg' : '') + (q.est ? ' est' : '') + (on ? ' on' : ''); z.style.setProperty('--h', (q.d < 0 ? h * (1 - up) : h * up).toFixed(3)); z.style.setProperty('--z', String(up)); hits.push({ el: z, q: q, y: y }); } else { z.style.setProperty('--z', String(up)); } c.appendChild(z); } g.appendChild(r);
    });
    var mo = el('div', 'plYr mo'); mo.appendChild(el('span', 'plYn', '')); var mc = el('div', 'plYc'); for (var i = 1; i <= 12; i++) { mc.appendChild(el('span', '', String(i))); } mo.appendChild(mc); mo.setAttribute('aria-hidden', 'true'); g.appendChild(mo); b.__hit = hits;
    plWhy(b, T, sp); if (how === 'in') { b.classList.add('enter'); }
  }
  function plWhy(b, T, sp) { /* 넣은 돈과 번 돈, 그 아래 자산마다 */
    var p = plParts(T, sp[0], sp[1]), lg = el('div', 'plLg'), L = el('div', 'plLs'); plLeg(p, lg); b.appendChild(lg); b.appendChild(L); if (!p) { L.appendChild(el('p', 'stN', '이때는 자산별 기록이 없어요')); return; } plRows(L, p.l);
  }
  function plRows(L, l, H) { /* 자산마다 한 줄: 먹색 넣은 돈, 초록 번 돈 */
    l = l.filter(function (x) { return Math.round(x.chg); }); if (!l.length) { L.appendChild(el('p', 'stN', '바뀐 자산이 없어요')); return; } H = H || L.clientHeight; var fit = Math.max(1, Math.floor(H / 36)), cut = l.length > fit, n = cut ? fit - 1 : l.length, rh = Math.max(36, Math.min(48, Math.floor(H / (cut ? fit : l.length)))), mx = l.reduce(function (m, x) { return Math.max(m, Math.abs(x.chg), Math.abs(x.dep + x.shr)); }, 1); L.style.setProperty('--rh', rh + 'px');
    l.slice(0, n).forEach(function (x) { L.appendChild(plRow(x, mx)); }); if (cut) { var s = l.slice(n).reduce(function (t, x) { return t + x.chg; }, 0), r = plRow({ rest: l.length - n, chg: s, dep: 0, shr: 0, mkt: 0 }, mx); r.onclick = function () { popOpen('rest', '자산마다', function (body) { var q = el('div', 'plLs all'); body.appendChild(q); q.style.setProperty('--rh', '44px'); l.forEach(function (x) { q.appendChild(plRow(x, mx)); }); }); }; L.appendChild(r); }
  }
  function plRow(x, mx) {
    var b = el('button', 'plA1' + (x.rest ? ' rest' : '')), nm = x.rest ? '나머지 ' + x.rest + '개' : nmOf(x.a.name), dep = x.dep + x.shr, w = function (v) { return (Math.max(0, v) / mx * 100).toFixed(1) + '%'; }; b.type = 'button'; b.appendChild(x.rest ? el('i', 'mk') : aIco(x.a.name)); b.appendChild(el('span', 'nm', nm)); var t = el('i', 'plBr'); t.setAttribute('aria-hidden', 'true');
    if (!x.rest) { if (x.chg >= 0 || dep > 0) { t.appendChild(plSeg('dep', w(Math.min(dep, dep + x.mkt)))); t.appendChild(plSeg(x.mkt < 0 ? 'lose' : 'win', w(Math.abs(x.mkt)))); } else { t.appendChild(plSeg('lose', w(Math.abs(x.chg)))); } } b.appendChild(t); b.appendChild(el('b', 'am ' + (hid() ? '' : cls(x.chg)), vSH(x.chg)));
    b.setAttribute('aria-label', nm + ' ' + vS(x.chg) + (x.rest ? '' : ', 넣은 돈 ' + vS(dep) + ', 번 돈 ' + vS(x.mkt) + '. 누르면 이 자산')); if (!x.rest) { b.onclick = function () { if (popKind) { popClose(true); } stGo(x.a.name); }; } return b;
  }
  function plSeg(c, w) { var i = el('i', c); i.style.setProperty('width', w); return i; }

  /* 2안 통계: 네 가지 답. 누르면 그 답이 펼쳐지고 나머지는 한 줄로 접혀요 */
  function plFour(b, T, sp, how) {
    var W = $('charts').clientWidth, first = !b.querySelector('.plF'); if (first) { b.textContent = ''; b.appendChild(el('div', 'plG0')); b.appendChild(plWords(function () { plStats('r'); })); ['why', 'mix', 'goal'].forEach(function (k) { var f = el('section', 'plF'); f.dataset.k = k; var h = el('button', 'plFh'); h.type = 'button'; h.appendChild(el('span', 'q', '')); h.appendChild(el('b', '', '')); h.appendChild(chevIcon()); h.onclick = function () { PS.o = PS.o === k ? '' : k; buzz(6); guardLater(); plStats('open'); }; f.appendChild(h); f.appendChild(el('div', 'plFb')); b.appendChild(f); }); }
    b.dataset.o = PS.o; plWordsPaint(b.children[1]); var F = {}, H = b.clientHeight, HW = 40, hd = 44, small = H < 470; [].forEach.call(b.querySelectorAll('.plF'), function (f) { F[f.dataset.k] = f; f.classList.toggle('open', PS.o === f.dataset.k); f.firstChild.setAttribute('aria-expanded', PS.o === f.dataset.k ? 'true' : 'false'); });
    var body = small ? 36 : 60, ch = PS.o ? 0 : Math.max(96, H - HW - 3 * (hd + body)); b.style.setProperty('--ch', ch + 'px'); b.style.setProperty('--fb', body + 'px'); var ob = H - (PS.o === 'goal' || PS.o === 'mix' ? 0 : HW) - 3 * hd; b.style.setProperty('--fo', (H - HW - 3 * hd) + 'px'); ob = H - HW - 3 * hd;
    if (ch) { plGain(b.firstChild, T, W, ch - 4, true); } else { b.firstChild.textContent = ''; }
    var put = function (k, q, v, c) { var h = F[k].firstChild; h.children[0].textContent = q; h.children[1].textContent = v; h.children[1].className = c || ''; h.setAttribute('aria-label', q + ' ' + v); F[k].lastChild.textContent = ''; return F[k].lastChild; };
    var p = plParts(T, sp[0], sp[1]), x = put('why', '왜 늘었나', p ? '' : '기록 없음'), d = T.v[sp[1]] - T.v[sp[0]]; F.why.firstChild.children[0].textContent = d < 0 ? '왜 줄었나' : '왜 늘었나';
    if (p) { var dep = p.dep + p.shr; F.why.firstChild.children[1].textContent = Math.abs(dep) >= Math.abs(p.mkt) ? (dep < 0 ? '돈을 뺐어요' : '돈을 넣어서') : p.mkt < 0 ? '값이 내려서' : '값이 올라서'; if (PS.o === 'why') { var lg = el('div', 'plLg'); plLeg(p, lg); x.appendChild(lg); var l = el('div', 'plLs'); x.appendChild(l); plRows(l, p.l, ob - 32); } else { var br = el('div', 'plB2'), su = Math.max(1, Math.abs(dep) + Math.abs(p.mkt)); br.appendChild(plSeg('dep', (Math.abs(dep) / su * 100).toFixed(1) + '%')); br.appendChild(plSeg(p.mkt < 0 ? 'lose' : 'win', (Math.abs(p.mkt) / su * 100).toFixed(1) + '%')); x.appendChild(br); if (!small) { var l2 = el('div', 'plLg'); plLeg(p, l2); x.appendChild(l2); } } }
    plMixIn(put, F, T, sp[1], ob, small); plGoalIn(put, T, ob, small, W); if (how === 'in') { b.classList.add('enter'); }
  }
  function plMixIn(put, F, T, k, ob, small) {
    var V = haVals(T, k), d = T.dates[k], l = !V ? [] : allA().map(function (a, i) { return { a: a, v: part(a, num(V[i]), d) }; }).filter(function (x) { return x.v > 0; }).sort(function (u, v) { return v.v - u.v; }), tot = l.reduce(function (s, x) { return s + x.v; }, 0), pc = shares(l.map(function (x) { return x.v; }), tot, 100), x = put('mix', '어디에 있나', l.length ? nmOf(l[0].a.name).replace(/\(.*$/, '') + ' ' + pc[0] + '%' : '기록 없음'); if (!l.length) { return; }
    var br = el('div', 'plB2 mix'); l.forEach(function (q, i) { var z = plSeg('', pc[i] + '%'); z.style.setProperty('--mk', 'var(--k-' + assetKind(q.a.name) + ')'); br.appendChild(z); }); x.appendChild(br);
    if (PS.o !== 'mix') { if (!small) { var g = el('div', 'plLg'); l.slice(0, 3).forEach(function (q, i) { var c = el('span', 'plK'), m = el('i'); m.style.setProperty('background', 'var(--k-' + assetKind(q.a.name) + ')'); c.appendChild(m); c.appendChild(el('span', '', nmOf(q.a.name).replace(/\(.*$/, ''))); c.appendChild(el('b', '', pc[i] + '%')); g.appendChild(c); }); x.appendChild(g); } return; }
    var L = el('div', 'plLs'), H = ob - 28, fit = Math.max(1, Math.floor(H / 36)), n = l.length > fit ? fit - 1 : l.length; L.style.setProperty('--rh', Math.max(36, Math.min(48, Math.floor(H / Math.min(fit, l.length)))) + 'px'); x.appendChild(L); var row = function (q, i) { return stRow({ a: q.a, n: nmOf(q.a.name), v: vF(q.v), p: pc[i] + '%', go: function () { stGo(q.a.name); } }); }; l.slice(0, n).forEach(function (q, i) { L.appendChild(row(q, i)); });
    if (n < l.length) { var r = l.slice(n); L.appendChild(stRow({ n: '나머지 ' + r.length + '개', c: 'rest', v: vF(r.reduce(function (s, q) { return s + q.v; }, 0)), p: pc.slice(n).reduce(function (s, q) { return s + q; }, 0) + '%', go: function () { popOpen('rest', '어디에 있나', function (body) { var q = el('div', 'stL all'); body.appendChild(q); l.forEach(function (z, i) { var y = row(z, i); y.onclick = function () { popClose(true); stGo(z.a.name); }; q.appendChild(y); }); }); } })); }
  }
  function plGoalIn(put, T, ob, small, W) { /* 목표는 순자산 기준 */
    futNet = true; var S = futStart(), gl = goalNow(), hit = gl === null ? null : futGoal(S), F = PS.o === 'goal' ? tlData() : null; futNet = false;
    if (gl === null) { var x0 = put('goal', '목표까지', '정하기'), b0 = el('button', 'ghost plGb', '목표 정하기'); b0.type = 'button'; b0.onclick = openGoal; x0.appendChild(b0); return; }
    var pc = Math.max(0, Math.min(100, S.net / gl * 100)), done = S.net >= gl, x = put('goal', '목표까지', done ? '이뤘어요' : hit === null ? '30년 넘게' : futYm(hit) + '쯤'), br = el('div', 'plB2 goal'); br.appendChild(plSeg('dep', (hid() ? 0 : pc).toFixed(1) + '%')); x.appendChild(br);
    if (!small || F) { var g = el('div', 'plLg two'); [['순자산 ' + vH(S.net), hid() ? '' : Math.floor(pc) + '%'], ['', done ? '' : vH(gl - S.net) + ' 남음']].forEach(function (z) { var c = el('span', 'plK'); if (z[0]) { c.appendChild(el('span', '', z[0])); } c.appendChild(el('b', '', z[1])); g.appendChild(c); }); x.appendChild(g); }
    if (!F) { return; } var gh = Math.max(110, Math.min(190, ob - 60 - 48 - 2 * 36)), c = el('div', 'plG0'); x.appendChild(c); plAhead(c, F, W, gh); var n = Math.max(0, Math.floor((ob - 60 - gh - 48) / 36)), L = el('div', 'plLs'); L.style.setProperty('--rh', '36px'); x.appendChild(L); F.evs.slice(0, n).forEach(function (e) { var r = el('div', 'plEv'); r.appendChild(el('span', '', e.n)); r.appendChild(el('b', '', dnear(new Date(e.t).toISOString().slice(0, 10)))); L.appendChild(r); });
    var b = el('button', 'ghost plGb', '목표 ' + vH(gl) + ' 고치기'); b.type = 'button'; b.onclick = openGoal; x.appendChild(b);
  }
  function plAhead(box, T, W, H) { /* 지금부터 목표까지 */
    var end = T.hit === null ? T.t1 : Math.min(T.t1, nth1(T.hit, 6)), L = T.ah.filter(function (k) { return T.t[k] <= end; }), P0 = [T.S.t, T.S.net], hi = Math.max(T.gl, T.net[L[L.length - 1]]), lo = T.S.net, g = Math.max(1, hi - lo), top = 24, base = H - 24, y, x = function (t) { return PL_L + (t - P0[0]) / (end - P0[0] || 1) * (W - PL_L - PL_R - 8); }; lo -= g * 0.15; hi += g * 0.05; y = function (v) { return top + (hi - v) / (hi - lo) * (base - top); };
    var s = plSvg(box, W, H, '지금부터 목표까지'), P = [[x(P0[0]), y(P0[1])]].concat(L.filter(function (k) { return T.t[k] > P0[0]; }).map(function (k) { return [x(T.t[k]), y(T.net[k])]; })), Y = y(T.gl); plAxis(s, W, base, top, lo, hi, y, 2); sv('line', { x1: PL_L, x2: W, y1: Y.toFixed(1), y2: Y.toFixed(1), 'class': 'stGl' }, s); stText(s, '목표 ' + vH(T.gl), PL_L, Y - 7, 'start', 'plV'); sv('path', { d: smooth(P), 'class': 'plL est' }, s); sv('circle', { cx: P[0][0].toFixed(1), cy: P[0][1].toFixed(1), r: 6, 'class': 'plD' }, s); if (T.hit !== null) { sv('circle', { cx: x(T.hit).toFixed(1), cy: Y.toFixed(1), r: 6, 'class': 'plD est' }, s); stText(s, futYm(T.hit), Math.min(W - PL_R - 24, x(T.hit)), H - 5, 'middle', 'plT on'); } stText(s, '지금', x(P0[0]) + 4, H - 5, 'middle', 'plT on');
  }

  /* 3안 통계: 위에서 두 날을 고르면, 아래는 그때 금액에서 지금 금액까지 자산마다 한 칸씩 */
  function plStair(b, T, sp, how) {
    var W = $('charts').clientWidth; if (!b.querySelector('.plQ')) { b.textContent = ''; b.appendChild(el('div', 'plG0')); b.appendChild(plWords(function () { plStats('r'); })); b.appendChild(el('div', 'plQ')); }
    var H = b.clientHeight, p = plParts(T, sp[0], sp[1]), l = p ? p.l.filter(function (x) { return Math.round(x.chg); }) : [], ups = l.filter(function (x) { return x.chg > 0; }), dns = l.filter(function (x) { return x.chg < 0; }), gh = Math.max(128, Math.min(210, H - 40 - 32 - (Math.max(5, D.assets.length) + 2) * 38)), q = b.children[2]; plGrip(b.firstChild, T, W, gh, true); plWordsPaint(b.children[1]); q.textContent = '';
    if (!p) { q.appendChild(el('p', 'stN', '이때는 자산별 기록이 없어요')); return; } var lg = el('div', 'plLg'); plLeg(p, lg); q.appendChild(lg); var L = el('div', 'plLs'); q.appendChild(L); var h = L.clientHeight || H - 40 - gh - 32, fit = Math.max(4, Math.floor(h / 34)), rows = ups.concat(dns), n = rows.length + 2 > fit ? fit - 3 : rows.length, rest = l.slice(n); if (rest.length && n < rows.length) { rows = l.slice(0, n); rows = rows.filter(function (x) { return x.chg > 0; }).concat([{ rest: rest.length, chg: rest.reduce(function (s, x) { return s + x.chg; }, 0), dep: rest.reduce(function (s, x) { return s + x.dep; }, 0), shr: rest.reduce(function (s, x) { return s + x.shr; }, 0), mkt: rest.reduce(function (s, x) { return s + x.mkt; }, 0) }], rows.filter(function (x) { return x.chg < 0; })); }
    L.style.setProperty('--rh', Math.max(34, Math.min(46, Math.floor(h / (rows.length + 2)))) + 'px'); var v0 = T.v[sp[0]], v1 = T.v[sp[1]], c = v0, lo = Math.min(v0, v1), hi = Math.max(v0, v1); rows.forEach(function (x) { var dep = x.dep + x.shr; [c + dep, c + x.chg].forEach(function (z) { lo = Math.min(lo, z); hi = Math.max(hi, z); }); c += x.chg; }); lo = Math.max(0, lo - (hi - lo) * 0.18); var X = function (v) { return Math.max(0, Math.min(100, (v - lo) / (hi - lo || 1) * 100)); };
    var line = function (nm, ic, segs, am, cl, go, k, at) { var r = el(go ? 'button' : 'div', 'plSt' + (k || '')); if (go) { r.type = 'button'; r.onclick = go; } r.appendChild(ic); r.appendChild(el('span', 'nm', nm)); var t = el('i', 'plTr'); t.setAttribute('aria-hidden', 'true'); segs.forEach(function (z) { var i = el('i', z[2]); i.style.setProperty('left', Math.min(X(z[0]), X(z[1])).toFixed(2) + '%'); i.style.setProperty('width', Math.max(0.8, Math.abs(X(z[1]) - X(z[0]))).toFixed(2) + '%'); t.appendChild(i); }); if (at !== undefined) { var cn = el('i', 'cn'); cn.style.setProperty('left', X(at).toFixed(2) + '%'); t.appendChild(cn); } r.appendChild(t); r.appendChild(el('b', 'am ' + (hid() ? '' : cl), am)); L.appendChild(r); }, day = function (k) { return k === T.now ? '지금' : futYm(T.t[k]); };
    line(day(sp[0]), el('i', 'mk'), [[lo, v0, 'tot was']], vH(v0), '', null, ' tt', v0); c = v0; rows.forEach(function (x) { var dep = x.dep + x.shr, s = []; if (dep) { s.push([c, c + dep, dep < 0 ? 'lose' : 'dep']); } if (Math.round(x.mkt)) { s.push([c + dep, c + dep + x.mkt, x.mkt < 0 ? 'lose' : 'win']); } line(x.rest ? '나머지 ' + x.rest + '개' : nmOf(x.a.name), x.rest ? el('i', 'mk') : aIco(x.a.name), s, vSH(x.chg), cls(x.chg), x.rest ? null : function () { stGo(x.a.name); }, '', c + x.chg); c += x.chg; }); line(day(sp[1]), el('i', 'mk'), [[lo, v1, 'tot' + (plEst(T, sp[1]) ? ' est' : '')]], vH(v1), '', null, ' tt');
  }

  (function () { /* 통계 그림의 손가락, 시험 화면의 안 바꾸기 */
    if (!window.__pvIsolated) { return; } var c = $('charts'), st = null, bar = function (e) { return e.target.closest && e.target.closest('#plS .plYc'); }, slot = function (cx, cy) { var b = $('plS'), r = null, d = 1e9; (b && b.__hit || []).forEach(function (h) { var o = h.el.getBoundingClientRect(), z = Math.abs(o.left + o.width / 2 - cx) + Math.max(0, Math.abs(o.top + o.height / 2 - cy) - o.height / 2) * 3; if (z < d) { d = z; r = h; } }); return r; };
    c.addEventListener('pointerdown', function (e) {
      if (!PL || ST.a || !e.isPrimary || e.pointerType === 'mouse' && e.button) { return; } var y = PL === 1 && bar(e), g = PL !== 1 && e.target.closest && e.target.closest('#plS > .plG0'); if (!y && !g) { return; } st = { id: e.pointerId, x: e.clientX, y: e.clientY, k: y ? slot(e.clientX, e.clientY) : null, T: plData() }; try { c.setPointerCapture(e.pointerId); } catch (x) {}
    });
    c.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) { return; } if (!st.on) { if (Math.abs(e.clientX - st.x) < 8) { return; } st.on = true; if (!st.k) { st.g = plDown(st.T, st.x); } }
      if (st.k) { var h = slot(e.clientX, st.k.el.getBoundingClientRect().top + 4); if (!h) { return; } plYSet(st.k, h); return; } if (st.g && plMove(st.g, e.clientX)) { plStats('go'); }
    });
    var up = function (e) { if (!st || e.pointerId !== st.id) { return; } var q = st; st = null; PS.go = ''; if (!q.on && e.type === 'pointerup') { buzz(6); if (q.k) { plYSet(q.k, q.k, true); } else { plTap(q.T, e.clientX); } } plStats('go'); };
    c.addEventListener('pointerup', up); c.addEventListener('pointercancel', up);
    var plYSet = function (p, q, tap) { var T = plData(), a = p.q, b = q.q; if (T.all.indexOf(a.a) > T.all.indexOf(b.a)) { var z = a; a = b; b = z; } var A = T.dates[a.a], B = T.dates[b.b]; if (PS.a === A && PS.b === B) { if (tap) { plReset(); } return; } PS.a = A; PS.b = B; PS.y = q.y.y; if (!tap) { buzz(3); plStats('go'); } };
    window.addEventListener('pvplan', function (e) { PL = Number(e.detail) || 0; prefSet('asset.plan', String(PL)); PS = { r: '12', a: '', b: '', o: '', y: 0, go: '' }; if ($('plS')) { $('plS').remove(); } var h = $('plH'); if (h) { h.remove(); } if (HA && mode === 'home') { quietHome(-1); haLast(); if (FD.to === 1 && !chartsOpen) { fdGo(0, 0, 1); } } if (chartsOpen) { ST.vw = null; draw('in'); } });
    window.addEventListener('resize', function () { if (PL && chartsOpen && !ST.a) { plStats(); } });
  })();
