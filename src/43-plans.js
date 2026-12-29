  /* ---------- 단순한 그래프 (화면 49. 사용자 12-29 "다 이상해. 심플하게. 너무 복잡해") ----------
     실제 앱에서는 늘 켜져 있어요(PL 1). 시험 화면에서만 ?plan=0이면 앞의 화면(48).
     홈 그래프와 통계가 같은 그림 하나를 써요: 선 하나, 옅은 눈금 두세 개, 시작과 끝 날짜, 기간 네 낱말.
     손을 대면 그날 금액과 그때까지 바뀐 돈이 위의 큰 숫자 자리에서 바뀌고, 떼면 잠깐 뒤 제자리로.
     '직접'을 누르면 처음부터 다 보이고 손잡이 두 개로 시작과 끝을 정해요. 통계 아래는 자산마다 바뀐 돈뿐.
     비중 · 넣은 돈과 번 돈 · 달마다 바뀐 돈 · 앞날과 목표는 통계 오른쪽 위 ⋯ 에 하나씩 있어요.
     PS: r 기간(12, 36, all, own) · a, b 직접 고른 두 날 · fut ⋯에서 앞날을 연 동안 */
  var PL = window.__pvIsolated && /[?&]plan=0/.test(location.search) ? 0 : 1, PS = { r: '12', a: '', b: '', fut: false }, PLC = {}, PL_L = 64, PL_R = 16;
  function plPref() { var v = pref('asset.plR', '12'); return /^(12|36|all)$/.test(v) ? v : '12'; }
  PS.r = plPref();
  function plWipe() { /* 로그아웃하면 그림과 목록, 기억한 값까지 지워요. 다시 들어오면 새로 만들어요 */
    ['h', 's'].forEach(function (n) { var c = PLC[n], b = $(n === 'h' ? 'plH' : 'plS'); if (c) { c.off(); } if (b) { b.remove(); } }); PLC = {}; PS.a = PS.b = ''; if (PS.r === 'own') { PS.r = plPref(); }
  }
  function plData() { /* 지난 기록과 오늘. L 날들의 자리, now 맨 끝 */
    var T = tlData(), S = T.S; T.now = S.live ? T.ah[0] : T.last; T.L = T.rec.concat(S.live ? [T.ah[0]] : []); T.v = T.net; return T;
  }
  function plOne() { /* 자산 하나 */ var r = ST.r, T; ST.r = 'all'; T = stData(); ST.r = r; T.L = T.idx; T.now = T.idx[T.idx.length - 1]; return T; }
  function plAt(T, d) { var r = -1; T.L.forEach(function (k) { if (T.dates[k] === d) { r = k; } }); return r; }
  function plSpan(T) { /* 보는 기간의 두 끝 */
    if (PS.r === 'own') { var a = plAt(T, PS.a), b = plAt(T, PS.b), I = function (k) { return T.L.indexOf(k); }; if (b < 0) { b = T.now; } if (a < 0 || I(a) >= I(b)) { a = T.L[Math.max(0, I(b) - 1)]; } return [a, b]; }
    if (PS.r === 'all') { return [T.L[0], T.now]; } var cut = T.t[T.now] - Number(PS.r) * MON * futMs - 15 * futMs; return [T.L.filter(function (k) { return T.t[k] >= cut; })[0], T.now];
  }
  function plSay(T, sp, k) { /* 바뀐 돈 옆의 말. 손을 대고 있으면 언제부터인지 */
    if (k !== sp[1]) { return futYm(T.t[sp[0]]) + '부터'; } if (PS.r === 'own') { return spanSay(T.t[sp[0]], T.t[sp[1]]) + ' 동안'; }
    var n = { 12: 365, 36: 1096 }[PS.r]; return !n || sp[0] === T.L[0] && (T.t[sp[1]] - T.t[sp[0]]) / futMs < n * 0.9 ? '처음부터' : PS.r === '12' ? '1년 동안' : '3년 동안';
  }
  function plChg(box, T, sp, k) { /* 큰 숫자 아래 한 줄 */
    var d = T.v[k] - T.v[sp[0]], w = plSay(T, sp, k); box.textContent = ''; if (k !== sp[0]) { box.appendChild(el('b', hid() ? '' : cls(d), d ? vSH(d) : '그대로')); } box.appendChild(el('span', 'plW', k === T.L[0] && T.L.length < 2 ? '첫 기록' : w)); return w + ' ' + (d ? vSH(d) : '그대로');
  }

  /* ---- 그림 하나. 홈(h)과 통계(s)가 같이 써요 ---- on(k): 손을 댄 날, 떼면 -1. set: 손잡이로 기간이 바뀔 때 */
  function plMake(id, on, set) {
    var c = { box: el('div', 'plG0'), k: -1, raf: 0, vw: null, out: 0, id: id }, st = null, hold = 0, I = function (k) { return c.T.L.indexOf(k); }; c.box.tabIndex = 0; PLC[id] = c;
    var X = function (k) { return c.x(c.T.t[k]); }, near = function (cx) { var x = cx - c.box.getBoundingClientRect().left, r = -1, m = 1e9; c.L.forEach(function (k) { var d = Math.abs(X(k) - x); if (d < m) { m = d; r = k; } }); return r; };
    c.set = function (T, W, H, how) { /* how: 'go'면 이어서 움직여요 */
      var sp = c.sp = plSpan(T), own = c.own = PS.r === 'own'; c.T = T; c.W = W; c.H = H; c.L = own ? T.L : T.L.slice(T.L.indexOf(sp[0]), T.L.indexOf(sp[1]) + 1); if (c.k >= 0 && c.L.indexOf(c.k) < 0) { c.k = -1; }
      var vs = c.L.map(function (k) { return T.v[k]; }), hi = Math.max.apply(null, vs), lo = Math.min.apply(null, vs), g = Math.max(hi - lo, Math.abs(hi) * 0.06, 1), to = { t0: T.t[c.L[0]], t1: Math.max(T.t[c.L[c.L.length - 1]], T.t[c.L[0]] + futMs), lo: lo - g * 0.12, hi: hi + g * 0.06, v: T.v }, a = c.vw, t = 0, last = 0; cancelAnimationFrame(c.raf); c.raf = 0;
      if (how !== 'go' || !a || a.v.length !== to.v.length || calm() || document.hidden) { c.vw = to; draw(to); return; }
      var step = function (ts) { c.raf = 0; if (!c.box.isConnected) { return; } t = Math.min(1, t + (last ? Math.min(0.034, (ts - last) / 1000) : 0.016) / 0.36); last = ts; var e = 1 - Math.pow(1 - t, 3), m = function (p, q) { return p + (q - p) * e; }, w = t >= 1 ? to : { t0: m(a.t0, to.t0), t1: m(a.t1, to.t1), lo: m(a.lo, to.lo), hi: m(a.hi, to.hi), v: to.v.map(function (y, i) { return y === null || a.v[i] === null || a.v[i] === undefined ? y : m(a.v[i], y); }) }; c.vw = w; draw(w); if (t < 1) { c.raf = requestAnimationFrame(step); } }; step(performance.now());
    };
    var draw = function (w) {
      var T = c.T, W = c.W, H = c.H, top = 16, base = H - 24, s, y = c.y = function (v) { return top + (w.hi - v) / (w.hi - w.lo) * (base - top); }, x = c.x = function (t) { return PL_L + (t - w.t0) / (w.t1 - w.t0) * (W - PL_L - PL_R - 8); }; c.top = top; c.base = base; c.box.textContent = '';
      s = c.s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': (ST.a && id === 's' ? nmOf(ST.a) : balTot ? '총합' : '순자산') + ' 흐름, ' + dlong(T.dates[c.sp[0]]) + '부터 ' + dlong(T.dates[c.sp[1]]) + '까지' }, c.box); var df = sv('defs', {}, s), clip = function (n, a, b) { return sv('rect', { x: a.toFixed(1), y: 0, width: Math.max(0, b - a).toFixed(1), height: H }, sv('clipPath', { id: 'pl' + id + n }, df)); };
      axList(w.lo, w.hi, base - top < 110 ? 1.6 : 2.4).slice(0, 4).forEach(function (v) { var Y = y(v); if (Y < top - 6 || Y > base - 6) { return; } sv('line', { x1: PL_L, x2: W, y1: Y.toFixed(1), y2: Y.toFixed(1), 'class': 'haY' }, s); stText(s, axSay(v), PL_R, Y + 4, 'start', 'plY'); });
      clip('a', PL_L - 3, W); var pts = T.L.filter(function (k, j) { return T.t[k] >= w.t0 - 1 || T.L[j + 1] !== undefined && T.t[T.L[j + 1]] >= w.t0; }).map(function (k) { return [x(T.t[k]), y(w.v[k])]; }), d = smooth(pts), g = sv('g', { 'clip-path': 'url(#pl' + id + 'a)' }, s); c.p = function (k) { return [x(T.t[k]), y(w.v[k])]; };
      if (c.own) { sv('path', { d: d, 'class': 'plL off' }, g); c.cb = clip('b', 0, W); g = sv('g', { 'clip-path': 'url(#pl' + id + 'b)' }, s); } if (pts.length > 1) { sv('path', { d: d, 'class': 'plL' }, g); }
      c.ta = stText(s, '', 0, H - 5, 'middle', 'plT'); c.tb = stText(s, '', 0, H - 5, 'middle', 'plT'); c.ml = sv('line', { x1: 0, x2: 0, y1: top - 8, y2: base, 'class': 'plM' }, s);
      if (c.own) { c.h = ['a', 'b'].map(function (n) { var m = sv('g', { 'class': 'plH2' }, s); sv('line', { x1: 0, x2: 0, y1: top - 8, y2: base, 'class': 'plM' }, m); m.__c = sv('circle', { r: 8, cx: 0, 'class': 'plK2' }, m); return m; }); c.dg = null; } else { c.dg = sv('circle', { r: 6, 'class': 'plD' }, s); } mark();
    };
    var mark = c.mark = function () { /* 점, 세로 금, 손잡이의 자리만 */
      var T = c.T, a = c.p(c.sp[0]), b = c.p(c.sp[1]), day = function (k) { return k === T.live || k === T.now && T.S && T.S.live ? '오늘' : futYm(T.t[k]); }, put = function (n, t, x) { var w = tw(t, 12) / 2; n.textContent = t; n.__w = w; n.__x = Math.max(PL_R + w, Math.min(c.W - PL_R - w, x)); };
      put(c.ta, day(c.sp[0]), a[0]); put(c.tb, day(c.sp[1]), b[0]); var gap = c.ta.__w + c.tb.__w + 8 - (c.tb.__x - c.ta.__x); if (gap > 0) { c.ta.__x -= gap / 2; c.tb.__x += gap / 2; var o = Math.max(0, c.tb.__x + c.tb.__w - c.W + PL_R); c.ta.__x -= o; c.tb.__x -= o; } [c.ta, c.tb].forEach(function (n) { n.setAttribute('x', n.__x.toFixed(1)); }); if (c.sp[0] === c.sp[1]) { c.ta.textContent = ''; }
      var q = c.k >= 0 ? c.k : id === 'h' && HA && c.L.indexOf(HA.k) >= 0 ? HA.k : c.sp[1]; /* 홈에서 지난 날을 골라 보고 있으면 점도 그날에 */
      c.ml.setAttribute('visibility', q !== c.sp[1] && !c.own || c.k >= 0 && !c.own ? 'visible' : 'hidden'); if (c.dg) { var p = c.p(q); c.dg.setAttribute('cx', p[0].toFixed(1)); c.dg.setAttribute('cy', p[1].toFixed(1)); c.ml.setAttribute('x1', p[0].toFixed(1)); c.ml.setAttribute('x2', p[0].toFixed(1)); }
      if (c.own) { [a, b].forEach(function (z, i) { c.h[i].setAttribute('transform', 'translate(' + z[0].toFixed(1) + ' 0)'); c.h[i].__c.setAttribute('cy', z[1].toFixed(1)); c.h[i].classList.toggle('hold', !!st && st.s === i); }); c.cb.setAttribute('x', a[0].toFixed(1)); c.cb.setAttribute('width', Math.max(0, b[0] - a[0]).toFixed(1)); }
    };
    c.off = function () { clearTimeout(hold); clearTimeout(c.out); cancelAnimationFrame(c.raf); st = null; c.T = c.vw = c.rows = null; c.L = []; };
    c.show = function (k, stay) { clearTimeout(c.out); if (k === c.k || !c.T) { return; } c.k = k; mark(); on(k); if (stay) { c.out = setTimeout(function () { c.show(-1); }, stay); } };
    var grab = function (cx) { if (!c.own) { c.show(near(cx)); buzz(3); return; } var x = cx - c.box.getBoundingClientRect().left, a = X(c.sp[0]), b = X(c.sp[1]); st.s = Math.abs(x - a) < Math.abs(x - b) ? 0 : 1; st.off = [a, b][st.s] - x; if (Math.abs(st.off) > 32) { st.off = 0; } go(cx); },
      go = function (cx) { if (!c.own) { var k0 = near(cx); if (k0 >= 0 && k0 !== c.k) { buzz(3); c.show(k0); } return; } var k = near(cx + st.off), o = c.sp[1 - st.s], i = I(k); if (st.s ? i <= I(o) : i >= I(o)) { i = I(o) + (st.s ? 1 : -1); k = c.T.L[i]; } if (k === undefined || k === c.sp[st.s]) { mark(); return; } c.sp[st.s] = k; PS.a = c.T.dates[c.sp[0]]; PS.b = c.T.dates[c.sp[1]]; buzz(3); mark(); set(); };
    c.box.addEventListener('pointerdown', function (e) { if (!e.isPrimary || !c.T || c.T.L.length < 2 || e.pointerType === 'mouse' && e.button) { return; } st = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX }; clearTimeout(c.out); c.on = false; clearTimeout(hold); hold = setTimeout(function () { if (st && !st.on) { st.on = c.on = true; grab(st.cx); } }, 140); });
    c.box.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) { return; } st.cx = e.clientX; if (!st.on) { var dx = Math.abs(e.clientX - st.x), dy = Math.abs(e.clientY - st.y); if (dy > 10 && dy >= dx) { clearTimeout(hold); st = null; return; } if (dx < 8) { return; } st.on = c.on = true; clearTimeout(hold); grab(st.x); } try { c.box.setPointerCapture(e.pointerId); } catch (x) {} go(e.clientX);
    });
    var up = function (e) { if (!st || e.pointerId !== st.id) { return; } clearTimeout(hold); var q = st; if (!q.on && e.type === 'pointerup') { grab(e.clientX); } st = null; c.on = false; if (c.own) { if (c.T) { mark(); } return; } if (c.k >= 0) { clearTimeout(c.out); c.out = setTimeout(function () { c.show(-1); }, e.type === 'pointerup' ? 1600 : 0); } };
    c.box.addEventListener('pointerup', up); c.box.addEventListener('pointercancel', up);
    c.box.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key]; if (!d || !c.T || !c.L.length) { return; } e.preventDefault(); e.stopPropagation(); var j = c.L.indexOf(c.k >= 0 ? c.k : c.sp[1]), k = c.L[Math.max(0, Math.min(c.L.length - 1, j + d))]; c.show(k === c.sp[1] ? -1 : k, 6000); });
    return c;
  }
  function plWords(go) { /* 기간 네 낱말 */
    var g = el('div', 'plR'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '보는 기간');
    [['12', '1년'], ['36', '3년'], ['all', '전체'], ['own', '직접']].forEach(function (z) { var b = el('button', '', z[1]); b.type = 'button'; b.dataset.r = z[0]; b.onclick = function () { if (PS.r === z[0]) { return; } if (z[0] === 'own') { var T = chartsOpen && ST.a ? plOne() : plData(), sp = plSpan(T); if (sp[0] === T.L[0] && T.L.length > 4) { sp[0] = T.L[Math.floor(T.L.length / 2)]; } PS.a = T.dates[sp[0]]; PS.b = T.dates[sp[1]]; } else { prefSet('asset.plR', z[0]); } PS.r = z[0]; buzz(6); go(); }; g.appendChild(b); }); return g;
  }
  function plWordsPaint(g, T) { /* 기록이 3년이 안 되면 '3년'은 '전체'와 같은 그림이라 쉬어요 */
    var m = (T.t[T.now] - T.t[T.L[0]]) / futMs / MON, n = 0; [].forEach.call(g.children, function (b) { b.hidden = b.dataset.r === '36' && m < 35; n += b.hidden ? 0 : 1; b.setAttribute('aria-pressed', b.dataset.r === PS.r || PS.r === '36' && m < 35 && b.dataset.r === 'all' ? 'true' : 'false'); }); g.style.setProperty('--n', String(n));
  }

  /* ---- 홈 ---- */
  function plOn() { return PL > 0 && !!HA; }
  function plHome(how) {
    var a = $('app'); a.dataset.pl = PL || ''; if (!PL) { return; } var sp = $('hSp'), b = $('plH'), c = PLC.h;
    if (!b) { b = el('div', 'plH'); b.id = 'plH'; c = plMake('h', plTouch, function () { plSaid(); }); b.appendChild(c.box); b.appendChild(plWords(function () { plHome('go'); plSaid(); })); b.lastChild.addEventListener('pointerdown', function (e) { e.stopPropagation(); }); sp.removeAttribute('role'); sp.removeAttribute('aria-label'); sp.removeAttribute('aria-valuetext'); sp.tabIndex = -1; sp.appendChild(b); } if (!HA) { b.hidden = true; return; } b.hidden = false;
    var T = plData(); c.set(T, haW(), Math.max(96, (haFold ? haFold.ch : 240) - 48), how); plWordsPaint(b.lastChild, T); plGeo();
  }
  function plGeo() { var b = $('plH'); if (!b || !PL) { return; } var q = Math.max(0, 1 - FD.p); b.style.setProperty('opacity', Math.max(0, Math.min(1, (q - 0.15) / 0.6)).toFixed(3)); b.style.setProperty('transform', 'translateY(' + (-(1 - q) * 28).toFixed(1) + 'px)'); }
  function plTouch(k) { /* 손을 댄 날을 제목, 큰 숫자, 자산 목록에 */ if (!HA) { return; } var c = PLC.h; if (c.k0 === undefined) { c.k0 = HA.k; } if (k < 0) { k = c.k0; c.k0 = undefined; } HA.go = null; HA.k = k; HA.m = HA.T.t[k]; haSay(k); }
  function plStill() { return !!PLC.h && PLC.h.k >= 0; }
  function plLet() { /* 다른 데로 가기 전에 손 댄 날을 놓아요 */ if (plStill()) { PLC.h.show(-1); } }
  function plSaid() { /* 큰 숫자 아래: 이 기간에 얼마 바뀌었는지. 접은 홈은 지난번보다 그대로 */
    if (!PL || !HA || FD.to === 1) { return; } var T = plData(), s = plSpan(T), k = HA.k, n = $('hWhy'), t = plStill(); if (!t && PLC.h && PLC.h.T && PLC.h.T.L.indexOf(k) >= 0) { PLC.h.mark(); } if (haSv && haSv.date === T.dates[k] && haSv.won) { return; } if (T.L.indexOf(k) < T.L.indexOf(s[0])) { s = [T.L[0], T.now]; } if (PS.r === 'own' && !t && k === T.now) { k = s[1]; }
    n.setAttribute('aria-label', plChg(n, T, s, k) + '. 누르면 통계'); if (t) { $('hNow').hidden = true; haAct(''); } if (PS.r === 'own' && !t && HA.k === T.now) { $('hNv').textContent = vF(T.v[k]); $('title').textContent = dnear(T.dates[k]); }
  }

  /* ---- 통계 ---- */
  function plStats(how) {
    var c = $('charts'), fut = PS.fut && !ST.a; c.dataset.pl = PL && !fut ? PL : ''; c.classList.toggle('plF', !!PL && fut); if (!PL) { return false; } if (fut) { ST.r = 'fut'; return false; } if (ST.r === 'fut') { ST.r = 'all'; }
    var T = ST.a ? plOne() : plData(), b = $('plS'), g = PLC.s; c.removeAttribute('data-e'); ST.T = ST.a ? T : stData(); if (!T.L.length) { return false; }
    if (!b) { b = el('div', 'plS'); b.id = 'plS'; g = plMake('s', function (k) { plSee1(k < 0 ? g.sp[1] : k); }, function () { plSee1(g.sp[1]); }); b.appendChild(g.box); b.appendChild(plWords(function () { plStats('go'); })); b.appendChild(el('div', 'plLs')); c.insertBefore(b, $('stBtns')); }
    c.dataset.a = ST.a ? 'on' : ''; c.removeAttribute('data-r'); c.removeAttribute('data-k'); c.style.removeProperty('--gn'); ntPaint(); $('stBtns').textContent = ''; if (ST.a && active(stAsset(ST.a), D.today) && nextPick() >= 0) { stRecBtn(); } [].forEach.call($('heroBox').querySelectorAll('.nts'), function (n) { n.classList.toggle('off', !!ST.a && (stAll() || !notMine(stAsset(ST.a), D.today))); }); $('stNow').hidden = true; $('stTag').textContent = ST.a ? shareTag(stAsset(ST.a), D.today) || (stAll() ? '부모님' : '') : '';
    if (how === 'in') { clearTimeout(g.out); g.k = -1; } var n = ST.a ? 6 : D.assets.filter(function (a) { return active(a, D.today); }).length, H = b.clientHeight || 560; g.set(T, c.clientWidth || 390, Math.round(Math.max(128, Math.min(248, H - 48 - 8 - Math.max(5, n) * 40))), how === 'go' || how === 'nt' ? 'go' : ''); plWordsPaint(b.children[1], T); g.rows = null; plSee1(g.k >= 0 ? g.k : g.sp[1], how); stTable(ST.T); return true;
  }
  function plSee1(k, how) { /* 고른 날을 제목, 큰 숫자, 목록에 */
    var g = PLC.s, T = g.T, hv = $('hV'), to = vF(T.v[k]), t = g.k >= 0, w = $('whatT'); w.textContent = ST.a ? nmOf(ST.a) : t ? dnear(T.dates[k]) : '통계'; w.style.removeProperty('font-size'); for (var z = 20; z >= 14 && w.scrollWidth > w.clientWidth + 1; z--) { w.style.setProperty('font-size', z + 'px'); } $('whatK').setAttribute('aria-label', ST.a ? nmOf(ST.a) + ', 누르면 다른 자산' : w.textContent);
    if (!how || how === 'go' || !hv.textContent) { stopRoll(hv); hv.textContent = to; } else if (hv.textContent !== to || hv.__roll) { rollText(hv, to, 380); } stHvFit(hv, to); plChg($('hS'), T, g.sp, k); if (t && ST.a) { $('hS').lastChild.textContent = dnear(T.dates[k]); } if (ST.a) { if (!g.rows) { g.rows = []; plPast(T); } return; } plList(T, g.sp[0], k);
  }
  function plVals(T, a, b) { /* 두 날의 자산마다 바뀐 돈. 자산별 기록이 없는 옛날이면 그 뒤 첫 기록부터 */
    var i = T.L.indexOf(a), j = T.L.indexOf(b), x = null; for (; i <= j && !(x = haVals(T, T.L[i])); i++) {} var y = haVals(T, b); if (!x || !y) { return null; } var s = T.L[i], o = Object.create(null), sum = 0;
    allA().forEach(function (g, n) { var p = part(g, num(x[n]), T.dates[s]), q = part(g, num(y[n]), T.dates[b]), d = Math.round((q || 0) - (p || 0)); sum += d; o[g.name] = { a: g, d: d, on: active(g, D.today) }; }); return { m: o, from: s, rest: Math.round(T.v[b] - T.v[a]) - sum };
  }
  function plList(T, a, b) { /* 자산마다 한 줄: 이름과 바뀐 돈. 줄과 순서는 그대로 두고 숫자만 바꿔요 */
    var g = PLC.s, L = $('plS').children[2], V = plVals(T, a, b), touch = g.k >= 0; if (touch && g.rows && V) { g.rows.forEach(function (r) { r.put(V); }); return; } L.textContent = ''; g.rows = []; if (!V) { L.appendChild(el('p', 'stN', '이때는 자산별 기록이 없어요')); return; }
    var l = Object.keys(V.m).map(function (n) { return V.m[n]; }).filter(function (x) { return x.on || x.d; }).sort(function (p, q) { return Math.abs(q.d) - Math.abs(p.d); }), it = l.map(function (x) { return { a: x.a, get: function (v) { return v.m[x.a.name].d; } }; }); if (Math.abs(V.rest) > 1) { it.push({ n: futYm(T.t[V.from]) + ' 전', get: function (v) { return v.rest; } }); }
    plFill(L, it, function (r) { return plRow(r, V); });
  }
  function plFill(L, it, make) { /* 줄 높이 36~48. 넘기지 않고, 모자라면 마지막 줄에 나머지 */
    var H = L.clientHeight || 400, fit = Math.max(2, Math.floor(H / 36)), cut = it.length > fit, n = cut ? fit - 1 : it.length; L.style.setProperty('--rh', Math.max(36, Math.min(48, Math.floor(H / Math.max(1, cut ? fit : n)))) + 'px'); it.slice(0, n).forEach(function (r) { L.appendChild(make(r)); });
    if (cut) { var q = it.slice(n); L.appendChild(make({ rest: q, get: function (v) { return q.reduce(function (s, r) { return s + r.get(v); }, 0); }, n: '나머지 ' + q.length + '개', all: function () { popOpen('rest', '바뀐 돈', function (body) { var z = el('div', 'plLs all'); z.style.setProperty('--rh', '44px'); body.appendChild(z); it.forEach(function (r) { z.appendChild(make(r)); }); }); } })); }
  }
  function plRow(r, V) {
    var go = r.a ? function () { if (popKind) { popClose(true); } stGo(r.a.name); } : r.all, b = el(go ? 'button' : 'div', 'plA1' + (r.a ? '' : ST.a ? ' rest day' : ' rest')), nm = r.a ? nmOf(r.a.name) : r.n, am = el('b', 'am', ''); if (go) { b.type = 'button'; b.onclick = go; } if (r.a || !ST.a) { b.appendChild(r.a ? aIco(r.a.name) : el('i', 'mk')); } b.appendChild(el('span', 'nm', nm)); b.appendChild(am);
    r.put = function (v) { var d = r.get(v); am.textContent = d ? vSH(d) : '0'; am.className = 'am ' + (d ? hid() ? '' : cls(d) : 'zero'); b.setAttribute('aria-label', nm + ' ' + (d ? vS(d) : '그대로') + (r.a ? '. 누르면 이 자산' : '')); }; r.put(V); if (!popKind) { PLC.s.rows.push(r); } return b;
  }
  function plPast(T) { /* 자산 하나의 지난 기록: 날짜와 바뀐 돈 */
    var L = $('plS').children[2]; L.textContent = ''; plFill(L, plSteps(T), function (r) { return r.rest ? plRow(r, null) : plDay(r, T); });
  }
  function plSteps(T) { return T.L.slice(1).map(function (k, j) { return { k: k, d: T.v[k] - T.v[T.L[j]], get: function () { return this.d; } }; }).filter(function (r) { return Math.round(r.d) && r.k !== T.live; }).reverse(); }
  function plDay(r, T) { var b = el('div', 'plA1 day'); b.appendChild(el('span', 'nm', dnear(T.dates[r.k]))); b.appendChild(el('b', 'am ' + (hid() ? '' : cls(r.d)), vSH(r.d))); return b; }

  /* ---- ⋯ 에 하나씩 ---- */
  function plMore() {
    popOpen('more', '더보기', function (body) {
      var L = el('div', 'mg1'), add = function (t, fn) { var b = el('button', 'mi', ''); b.type = 'button'; b.appendChild(el('span', 'mt', t)); b.onclick = function () { popClose(true); fn(); }; L.appendChild(b); };
      if (ST.a) { add('자세히', plFacts); } else { add('비중', plMix); add('넣은 돈과 번 돈', plDep); add('달마다 바뀐 돈', plMonths); add('앞날과 목표', function () { PS.fut = true; PS.tot = balTot; balTot = false; ST.d = ''; ST.vw = null; futReset(); guardLater(); stSlide('F'); draw('in'); }); }
      if (!ST.a || !oneFlat(ST.T)) { add('사진으로 저장', savePic); } body.appendChild(L);
    });
  }
  function plFutOff() { if (PS.fut) { PS.fut = false; balTot = PS.tot; ntPaint(); } } /* 앞날은 목표가 순자산이라 순자산으로 보여 주고, 나올 때 되돌려요 */
  function plUp() { if (PL && PS.fut && !ST.a) { plFutOff(); ST.r = 'all'; ST.vw = null; futReset(); guardLater(); stSlide('B'); draw('in'); return true; } return false; }
  function plFacts() { popOpen('facts', nmOf(ST.a), function (body) { var g = stFacts(ST.T, stPos(ST.T)); if (g) { body.appendChild(g); } else { body.appendChild(el('p', 'popP', '더 볼 것이 없어요')); } }); }
  function plDep() { var T = stData(), sp = PLC.s.sp, P = PLC.s.T, a = T.dates.indexOf(P.dates[sp[0]]), b = T.dates.indexOf(P.dates[sp[1]]), q = a >= 0 && b > a ? stParts(T, a, b) : null; popOpen('why', '넣은 돈과 번 돈', function (body) { if (!q) { body.appendChild(el('p', 'popP', '자산별 기록이 있는 때만 나눠 볼 수 있어요')); return; } partTable(body, q.l, null); }); }
  function plMonths() { var T = plData(); popOpen('months', '달마다 바뀐 돈', function (body) { var z = el('div', 'plLs all'); z.style.setProperty('--rh', '44px'); body.appendChild(z); plSteps(T).forEach(function (r) { z.appendChild(plDay(r, T)); }); }); }
  function plMix() {
    popOpen('mix', '비중', function (body, btns) {
      var z = el('div', 'plLs all'), by = el('button', 'ghost', ''); by.type = 'button'; z.style.setProperty('--rh', '44px'); body.appendChild(z); btns.appendChild(by);
      var put = function () {
        var T = plData(), k = PLC.s.sp[1], V = haVals(T, k), cat = ST.by === 'cat', tg = cat ? targetsNow() : {}, m = Object.create(null), l = []; z.textContent = ''; by.textContent = cat ? '자산별로 보기' : '분류별로 보기'; if (!V) { z.appendChild(el('p', 'popP', '이때는 자산별 기록이 없어요')); return; }
        allA().forEach(function (a, i) { var v = part(a, num(V[i]), T.dates[k]); if (!(v > 0)) { return; } if (!cat) { l.push({ a: a, n: nmOf(a.name), v: v }); return; } var c = a.cat || '기타'; if (!m[c]) { l.push(m[c] = { c: c, n: c, v: 0 }); } m[c].v += v; }); l.sort(function (x, y) { return y.v - x.v; }); var tot = l.reduce(function (s, x) { return s + x.v; }, 0), pc = shares(l.map(function (x) { return x.v; }), tot, 100), np = {}; l.forEach(function (x, i) { np[x.n] = pc[i]; });
        l.forEach(function (x, i) { var b = el('button', 'plA1 pcR' + (x.a ? '' : ' day')); b.type = 'button'; if (x.a) { b.appendChild(aIco(x.a.name)); } b.appendChild(el('span', 'nm', x.n)); b.appendChild(el('span', 'su', tg[x.c] !== undefined ? '목표 ' + tg[x.c] + '%' : vH(x.v))); b.appendChild(el('b', 'am', pc[i] + '%')); b.onclick = function () { popClose(true); if (x.a) { stGo(x.a.name); } else { openTargets(l.map(function (q) { return q.c; }), np); } }; z.appendChild(b); });
      }; by.onclick = function () { ST.by = ST.by === 'cat' ? 'asset' : 'cat'; prefSet('asset.mixBy', ST.by); buzz(6); put(); }; put();
    });
  }
  window.addEventListener('resize', function () { if (PL && chartsOpen && trend) { plStats(); } });
