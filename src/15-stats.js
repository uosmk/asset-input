  /* ---------- 통계 (화면 47) ----------
     탭 없이 한 화면이에요. 위는 '언제'(날짜·큰 숫자·그림·기간), 아래는 '무엇'(바뀐 돈·비중). 어디를 눌러도 큰 숫자는 늘 '고른 날의 금액'이에요.
     ST  a 자산 하나를 볼 때 그 이름('' = 전체) · via 통계에서 들어왔는지(뒤로 가면 통계) · r 기간 · k 그림(line 흐름, bar 달마다, coin 동전)
         tab 아래 목록(chg 바뀐 돈, mix 비중) · by 비중 묶음(asset, cat) · d 고른 날('' = 가장 최근) · fd 견줄 첫날('' = 기간의 처음)
     r 기간은 단추(6달~앞날)거나, 그림 아래 띠에서 시작과 끝을 정한 것('own', wa~wb. 화면 48).
     그림을 짚고 끌면 날짜가, 왼쪽 동그라미를 끌면 견줄 첫날이 움직여요. 두 손가락이면 두 날을 한 번에 */
  var ST = {
    a: '', via: false, k: pref('asset.stK', 'line'), tab: 'chg', by: pref('asset.mixBy', 'asset') === 'cat' ? 'cat' : 'asset', d: '', fd: '', wa: 0, wb: 0, hold: 0, vw: null, raf: 0,
    r: (function (v) { v = { 1: '12', 3: '36' }[v] || v; return /^(6|12|36|all)$/.test(v) ? v : '12'; })(pref('asset.range', '12'))
  }, stBack = null, wantAt = ''; if (!/^(line|bar|coin)$/.test(ST.k)) { ST.k = 'line'; }
  function stFut() { return ST.r === 'fut' && !ST.a; }
  function stKind() { return stFut() ? 'line' : ST.a && ST.k === 'coin' ? 'line' : ST.k; }
  function stAll() { var a = ST.a ? stAsset(ST.a) : null; return !!a && shareAt(a, D.today) === 0; } /* 내 몫이 없는 자산은 전체 금액으로 보여요 */
  /* 자료: 날짜 차례의 금액(v). 오늘 시세로 셈한 '오늘'이 있으면 맨 뒤에 붙여, 홈의 숫자를 눌러 들어와도 같은 숫자예요 */
  function stData() {
    if (stFut()) { var F = tlData(), a0 = F.t[F.last] - 366 * futMs; F.see = F.idx.filter(function (k) { return F.t[k] >= a0; }); return F; }
    var o = liveDay(), T, k = -1, all = stAll();
    if (ST.a) {
      allA().forEach(function (a, j) { if (a.name === ST.a && k < 0) { k = j; } }); var ops = recOps(), A = allA()[k];
      T = { dates: ops.map(function (q) { return q.date; }), t: ops.map(function (q) { return ms(q.date); }), est: ops.map(function (q) { return q.fixed === false; }), v: ops.map(function (q) { return part(A, num(valsOf(q)[k]), q.date, all); }) };
    } else { T = { dates: trend.dates.slice(), t: trend.t.slice(), est: trend.est.slice(), v: (balTot ? trend.total : trend.net).slice() }; }
    if (o && T.t.length && ms(o.date) > T.t[T.t.length - 1]) { T.live = T.t.length; T.dates.push(o.date); T.t.push(ms(o.date)); T.est.push(true); T.v.push(ST.a ? part(allA()[k], num(o.vals[k]), o.date, all) : sumBy(o.vals, o.date)); }
    T.idx = []; T.v.forEach(function (v, i) { if (v !== null) { T.idx.push(i); } });
    var L = T.idx, last = L[L.length - 1]; T.see = L; if (L.length > 2 && ST.r === 'own') { var w0 = L.filter(function (i) { return T.t[i] >= ST.wa - futMs && T.t[i] <= ST.wb + futMs; }); if (w0.length > 1) { T.see = w0; } else { var n0 = L.indexOf(L.reduce(function (b, i) { return Math.abs(T.t[i] - ST.wb) < Math.abs(T.t[b] - ST.wb) ? i : b; }, L[0])); n0 = Math.max(1, n0); T.see = [L[n0 - 1], L[n0]]; } }
    else if (L.length > 2 && ST.r !== 'all' && ST.r !== 'fut') { var cut = T.t[last] - Number(ST.r) * MON * 86400000 - 15 * 86400000, s = L.filter(function (i) { return T.t[i] >= cut; }); if (s.length > 1) { T.see = s; } }
    return T;
  }
  function stVals(T, i) { /* 그날의 자산별 금액(적은 그대로) */ if (i === T.live) { return liveDay().vals; } if (T.n0 && i >= T.n0) { return haVals(T, i); } var o = optAt(T.dates[i]); return o ? valsOf(o) : null; }
  function stPos(T) { /* 고른 날과 견줄 첫날의 자리 */
    var L = T.idx, S = T.see, i = T.dates.indexOf(ST.d), last = stFut() ? (T.hit0 !== null && T.hit0 !== undefined && T.hit0 > T.S.t ? tlNear(T, Math.min(T.t1, nth1(T.hit0, 1))) : S[S.length - 1]) : ST.r === 'own' ? S[S.length - 1] : L[L.length - 1];
    if (i < 0 || L.indexOf(i) < 0) { i = last; ST.d = ''; } var p = L.indexOf(i), f = T.dates.indexOf(ST.fd);
    if (stFut()) { f = T.last; if (T.S.live) { f = T.ah[0]; } if (i < f) { f = L[Math.max(0, p - 1)]; } }
    else if (stKind() === 'bar') { f = L[Math.max(0, p - 1)]; }
    else { if (f < 0 || L.indexOf(f) < 0 || f > i) { f = S[0]; ST.fd = ''; } if (f > i) { f = L[0]; } }
    return { i: i, f: f, last: last };
  }
  function openCharts(asset, from, to) { /* asset '' = 전체. from·to를 주면 그 두 날을 견줘요 */
    if (!D || chartsOpen || stale) { return; }
    ST.a = typeof asset === 'string' ? asset : ''; ST.via = false; ST.fd = typeof from === 'string' ? from : ''; ST.d = typeof to === 'string' ? to : ''; ST.tab = 'chg'; ST.vw = null; futReset(); if (ST.r === 'fut' || ST.r === 'own') { ST.r = '12'; } if (from) { ST.r = 'all'; ST.k = 'line'; }
    if (ST.d && !from && recList().length && recList().pop().date === ST.d && !(HA && HA.T.S.live)) { ST.d = ''; } /* 맨 끝 기록에서 들어오면 '지금': 조금 뒤 시세가 와도 오늘을 따라가요 */
    if (!ST.d && wantAt && recList().length && wantAt !== homeList()[homeList().length - 1].date) { ST.d = wantAt; } /* 지난 날을 보던 홈에서 들어오면 그날 */
    stBack = document.activeElement || null; chartsOpen = true; unshut('charts'); $('app').setAttribute('aria-hidden', 'true'); guardLater(); $('chartClose').focus();
    if (trend) { draw('in'); return; }
    stBlank('불러오는 중');
    getTrend().then(function (res) {
      if (!chartsOpen) { return; } if (res.ok) { draw('in'); return; }
      if (AUTH_ERR.test(res.error)) { closeCharts(); handleFail(res, openCharts); return; }
      stBlank(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 통계가 보여요' : failText(res));
    });
  }
  function stBlank(t) { $('mix').textContent = ''; $('stBtns').textContent = ''; $('charts').setAttribute('data-e', '1'); $('whatT').textContent = '통계'; $('stTag').textContent = ''; $('hV').textContent = ''; $('hS').textContent = ''; $('stNow').hidden = true; var p = $('plot'); p.textContent = ''; p.appendChild(el('p', 'note', t)); }
  function closeCharts() {
    closeGoal(); if (popKind) { popClose(true); } if (!chartsOpen) { return; }
    chartsOpen = false; guardLater(); cancelAnimationFrame(ST.raf); ST.raf = 0; futReset(); shut('charts'); $('app').removeAttribute('aria-hidden');
    if (hideStale) { hideStale = false; if (mode === 'home') { quietHome(homeK); stBack = null; } else if (mode === 'done') { doneHome(); stBack = null; } } /* 통계에서 고른 쪽이나 가리기를 바꿨으면 뒤 화면도 맞춰요 */
    var back = stBack; stBack = null; if (back && back.isConnected !== false && typeof back.focus === 'function' && back !== document.body) { try { back.focus(); return; } catch (x) {} } $('chartBtn').focus();
  }
  function stGo(name) { /* 통계 → 자산 하나 */ ST.a = name; ST.via = true; if (ST.r === 'fut') { ST.r = '12'; } buzz(8); guardLater(); stSlide('F'); draw('in'); $('whatK').focus(); }
  function stUp() { /* 뒤로 한 겹: 자산 하나 → 통계 → 온 곳 */ if (ST.a && ST.via) { ST.a = ''; ST.via = false; guardLater(); stSlide('B'); draw('in'); return; } closeCharts(); }
  function stSlide(d) { var c = $('charts'); c.removeAttribute('data-sw'); if (calm() || document.hidden) { return; } void c.offsetWidth; c.setAttribute('data-sw', d); setTimeout(function () { c.removeAttribute('data-sw'); }, 340); }
  function stAsset(n) { return allA().filter(function (a) { return a.name === n; })[0] || null; }

  /* 그리기. how: 'in' 처음 열거나 화면을 옮김 · 'nt' 순자산↔총합 · 'r' 기간이 바뀜 · 'go' 손가락으로 고르는 중 · 'fut' 앞날 줄을 미는 중 · 없으면 그 자리에서 다시 */
  function draw(how) {
    if (!trend || !chartsOpen) { return; } if (ST.a && !stAsset(ST.a)) { ST.a = ''; }
    var c = $('charts'), T = ST.T = stData(); if (!T.idx.length) { stBlank('기록 없음'); stEmpty(); return; } c.removeAttribute('data-e'); ntPaint();
    var P = stPos(T), kd = stKind(), flat = !!ST.a && oneFlat(T); c.setAttribute('data-a', ST.a ? flat ? 'flat' : 'on' : ''); c.setAttribute('data-k', kd); c.setAttribute('data-r', ST.r);
    if (ST.a) { c.style.setProperty('--gn', 'var(--k-' + assetKind(ST.a) + ')'); } else { c.style.removeProperty('--gn'); }
    [].forEach.call($('rng').children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === ST.r ? 'true' : 'false'); if (b.dataset.r === 'fut') { b.hidden = !!ST.a; } });
    [].forEach.call($('stKind').children, function (b) { b.setAttribute('aria-pressed', b.dataset.k === kd ? 'true' : 'false'); if (b.dataset.k === 'coin') { b.hidden = !!ST.a; } }); $('stKind').hidden = stFut();
    stHero(T, P, how); if (how !== 'go' && how !== 'fut') { stFit(T); } if (flat) { $('plot').textContent = ''; ST.vw = null; } else if (kd === 'coin') { stCoin(T, P); } else if (kd === 'bar') { stBars(T, P, how); } else { stMove(T, P, how); }
    stBandPaint(T, kd, flat); stList(T, P, how); if (how !== 'go') { stTable(T); }
  }
  /* 그림 아래 띠: 시작과 끝을 끌어서 정해요. 끄는 동안 기록이 하나 들고 날 때마다 그림과 아래 목록이 따라 바뀌어요 */
  var stBand = null;
  function stBandPaint(T, kd, flat) {
    var b = $('stBand'); b.hidden = flat || stFut() || kd === 'coin' || T.idx.length < 4; if (b.hidden) { return; }
    if (!stBand) { stBand = bandMake(b, { id: 'stB', min: 25 * futMs, data: function () { var D0 = ST.T, L = D0.idx; return { t0: D0.t[L[0]], t1: D0.t[L[L.length - 1]], now: D0.t[L[L.length - 1]], p: L.map(function (k) { return [D0.t[k], D0.v[k]]; }) }; }, win: function () { var S = ST.T.see; return [ST.T.t[S[0]], ST.T.t[S[S.length - 1]]]; }, put: stSpan }); } stBand.paint();
  }
  function stSpan(a, b, end) {
    var was = ST.T.see, L = ST.T.idx, all = end && a <= ST.T.t[L[0]] + futMs && b >= ST.T.t[L[L.length - 1]] - futMs; ST.r = all ? 'all' : 'own'; ST.wa = a; ST.wb = b; ST.fd = ''; ST.d = ''; ST.hold = 0; var S = stData().see; if (!end && S[0] === was[0] && S[S.length - 1] === was[was.length - 1] && ST.T.r === 'own') { return; } draw('own'); ST.T.r = 'own'; if (end) { buzz(6); }
  }
  function stHero(T, P, how) {
    var v = T.v[P.i], d = v - T.v[P.f], ah = T.n0 && P.i >= T.n0 && !(T.S.live && P.i === T.ah[0]), now = P.i === T.live || T.S && T.S.live && P.i === T.ah[0], hv = $('hV'), to = ah ? vF(Math.round(v / 1e5) * 1e5) : vF(v), day = T.dates[P.i], w = $('whatT');
    w.textContent = ST.a ? nmOf(ST.a) : dnear(day); w.style.removeProperty('font-size'); for (var z = 20; z >= 14 && w.scrollWidth > w.clientWidth + 1; z--) { w.style.setProperty('font-size', z + 'px'); }
    $('whatK').setAttribute('aria-label', ST.a ? nmOf(ST.a) + ', 누르면 다른 자산' : dlong(day) + ', 누르면 다른 날'); $('stTag').textContent = ST.a ? shareTag(stAsset(ST.a), D.today) || (stAll() ? '부모님' : '') : now ? '오늘' : ah ? '예상' : memoOf(day); $('stTag').classList.toggle('est', !!ah && !ST.a);
    if (how === 'go' || how === 'fut' || how === 'own' || !hv.textContent) { stopRoll(hv); hv.textContent = to; } else if (hv.textContent !== to || hv.__roll) { rollText(hv, to, how === 'in' ? 480 : 380); }
    stHvFit(hv, to); [].forEach.call($('heroBox').querySelectorAll('.nts'), function (n) { n.classList.toggle('off', !!ST.a && (stAll() || !notMine(stAsset(ST.a), D.today))); });
    var s = $('hS'), base = T.v[P.f], pc = base > 0 && d ? Math.abs(d) / base * 100 : 0, say = pc >= 300 ? (Math.round(v / base * 10) / 10).toLocaleString('ko-KR') + '배' : pc ? (Math.round(pc * 10) / 10).toLocaleString('ko-KR') + '%' : ''; s.textContent = ''; var flatA = ST.a && oneFlat(T) ? dnear(T.dates[T.idx[0]]) + '부터 그대로' : '';
    if (P.i === P.f) { s.appendChild(el('span', 'hl', P.i === T.idx[0] ? '첫 기록' : dnear(day))); }
    else { if (flatA) { s.appendChild(el('span', 'hl', flatA)); } else { s.appendChild(el('b', hid() ? '' : cls(d), d ? vSH(d) : '그대로')); } if (say && !hid()) { s.appendChild(el('span', 'hp', say)); } if (!flatA) { s.appendChild(el('span', 'hl', stWhen(T, P))); } }
    $('stNow').hidden = P.i === P.last && !ST.fd; $('stNow').textContent = stFut() ? '목표' : '최근'; if (stFut() && !T.gl) { $('stNow').textContent = '끝'; }
  }
  function stHvFit(hv, to) { /* 긴 금액은 글씨를 줄여 한 줄에 */
    var em = 0; String(to).split('').forEach(function (c) { em += /[0-9–$]/.test(c) ? 0.64 : /[+−]/.test(c) ? 0.62 : 0.3; }); hv.style.removeProperty('font-size'); var fw = hv.clientWidth, f0 = parseFloat(getComputedStyle(hv).fontSize) || 0; if (fw && em && f0 * em > fw) { hv.style.setProperty('font-size', Math.max(20, Math.floor(fw / em)) + 'px'); }
  }
  function stWhen(T, P) { /* 바뀐 돈 옆의 말: 언제부터 언제까지인지 */
    var a = dnear(T.dates[P.f]), last = P.i === T.idx[T.idx.length - 1]; if (stFut()) { var h = tlShift(T); return P.i >= T.n0 ? (h || '오늘부터') : a + '부터'; }
    if (ST.r === 'own' && !ST.fd) { return spanSay(T.t[P.f], T.t[P.i]) + ' 동안'; } if (stKind() === 'bar') { return a + '부터'; } if (last && !ST.fd) { return P.f === T.idx[0] ? '처음부터' : { 6: '6달 동안', 12: '1년 동안', 36: '3년 동안' }[ST.r] || '처음부터'; }
    return ST.a && !last ? dshort(T.dates[P.f]) + ' → ' + dnear(T.dates[P.i]) : a + '부터';
  }
  function tlShift(T) { /* 두 줄을 움직였을 때 목표에 닿는 때가 얼마나 달라지는지 */
    if (!futMoved() || T.gl === null) { return ''; } if (T.hit === null) { return '30년 안엔 안 닿아요'; } if (T.hit0 === null) { return futYm(T.hit) + '에 닿아요'; }
    var n = Math.round((T.hit0 - T.hit) / futMs / MON); return n === 0 ? '' : '목표 ' + Math.abs(n) + '달 ' + (n > 0 ? '빨리' : '늦게');
  }
  function stFit(T) { /* 그림과 목록이 남은 높이를 나눠 가져요. 목록이 다 들어갈 만큼 먼저 주고, 나머지는 그림. 기간이나 목록을 바꿔도 높이가 그대로예요 */
    var A = $('plot').offsetHeight + $('mix').offsetHeight, n = D.assets.filter(function (a) { return active(a, D.today); }).length, want = 64 + Math.max(4, n) * 42, ph = Math.max(Math.min(210, Math.round(A * 0.42)), Math.min(300, A - want)); if (stFut()) { ph = Math.max(150, Math.min(340, A - 152 - T.evs.length * 40)); } $('charts').style.setProperty('--ph', Math.max(120, ph) + 'px');
  }

  /* ---- 그림: 흐름 ---- 보이는 창(t0~t1, lo~hi)과 금액이 이어서 바뀌어요. 그래서 기간을 바꾸면 당겨지고, 순자산↔총합은 선이 오르내려요 */
  function stView(T, P) {
    var S = T.see, vs = S.map(function (k) { return T.v[k]; }), hi = Math.max.apply(null, vs), lo = Math.min.apply(null, vs), t0 = T.t[S[0]], t1 = T.t[S[S.length - 1]];
    if (stFut()) { S.forEach(function (k) { if (T.hi[k] !== undefined) { hi = Math.max(hi, Math.min(T.hi[k], T.v[k] * 1.25)); } }); if (T.gl !== null) { hi = Math.max(hi, T.gl); } hi = Math.max(hi, ST.hold); if (futMoved()) { ST.hold = hi; } }
    var g = Math.max(hi - lo, Math.abs(hi) * 0.06, 1); return { t0: t0, t1: Math.max(t1, t0 + 86400000), lo: lo - g * 0.06, hi: hi + g * 0.02, v: T.v };
  }
  function stMove(T, P, how) {
    var to = stView(T, P), a = ST.vw, key = (ST.a || '') + (stFut() ? '|f' : ''); cancelAnimationFrame(ST.raf); ST.raf = 0;
    if (!a || how === 'go' || calm() || document.hidden || (a.key !== key && !((how === 'r' || how === 'own') && !ST.a)) || how === undefined || how === 'in') { to.key = key; ST.vw = to; stLine(T, P, to, how === 'in' && !calm()); return; }
    var va = a.v.length === to.v.length ? a.v : to.v, t = 0, last = 0; if (how === 'fut') { to.key = key; ST.vw = to; stLine(T, P, to); return; }
    var step = function (ts) {
      ST.raf = 0; if (!chartsOpen || stKind() !== 'line') { return; } t = Math.min(1, t + (last ? Math.min(0.034, (ts - last) / 1000) : 0.016) / 0.38); last = ts; var e = 1 - Math.pow(1 - t, 3), m = function (x, y) { return x + (y - x) * e; };
      var w = t >= 1 ? to : { t0: m(a.t0, to.t0), t1: m(a.t1, to.t1), lo: m(a.lo, to.lo), hi: m(a.hi, to.hi), v: to.v.map(function (y, i) { return y === null || va[i] === null || va[i] === undefined ? y : m(va[i], y); }) }; w.key = key; ST.vw = w; stLine(ST.T, stPos(ST.T), w); if (t < 1) { ST.raf = requestAnimationFrame(step); }
    }; step(performance.now());
  }
  var ST_P = 16, ST_T = 30, ST_B = 24;
  function stBox(label, cl) { var p = $('plot'), W = Math.max(240, p.clientWidth), H = Math.max(100, p.clientHeight), s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, role: 'img', 'aria-label': label, 'class': cl || '' }); p.textContent = ''; p.appendChild(s); return { s: s, W: W, H: H, b: H - ST_B }; }
  function stText(s, t, x, y, an, c) { var n = sv('text', { x: x.toFixed(1), y: y.toFixed(1), 'text-anchor': an, 'class': c }, s); n.textContent = t; return n; }
  function stLine(T, P, w, enter) {
    var fut = stFut(), a = ST.a ? nmOf(ST.a) : balTot ? '총합' : '순자산', S = T.see, B = stBox(a + ' 흐름, ' + dlong(T.dates[S[0]]) + '부터 ' + dlong(T.dates[S[S.length - 1]]) + '까지', enter ? 'enter' : ''), s = B.s, W = B.W, base = B.b;
    var x = function (t) { return ST_P + (t - w.t0) / (w.t1 - w.t0) * (W - 2 * ST_P); }, y = function (v) { return ST_T + (1 - (v - w.lo) / (w.hi - w.lo)) * (base - ST_T - 6); }, pt = function (k) { return [x(T.t[k]), y(w.v[k])]; };
    var rec = fut ? (T.S.live ? T.rec.concat(T.ah[0]) : T.rec) : T.idx, vis = rec.filter(function (k, j) { return T.t[k] >= w.t0 - 1 || j + 1 < rec.length && T.t[rec[j + 1]] >= w.t0; }), L = vis.map(pt), xi = x(T.t[P.i]), xf = x(T.t[P.f]), df = sv('defs', {}, s);
    var g = sv('linearGradient', { id: 'stG', x1: 0, y1: 0, x2: 0, y2: 1 }, df); sv('stop', { offset: 0, 'class': 'gs0' }, g); sv('stop', { offset: 1, 'class': 'gs1' }, g);
    var clip = function (id, x1, x2) { sv('rect', { x: Math.min(x1, x2).toFixed(1), y: 0, width: Math.max(0.1, Math.abs(x2 - x1)).toFixed(1), height: B.H }, sv('clipPath', { id: id }, df)); return 'url(#' + id + ')'; };
    stTicks(s, B, w, x); var ax = stGrid(s, B, w.lo, w.hi, y); var dl = smooth(L), y0 = y(w.v[P.f]);
    if (!fut && P.f !== P.i) { sv('line', { x1: xf.toFixed(1), x2: W, y1: y0.toFixed(1), y2: y0.toFixed(1), 'class': 'stB0' }, s); }
    if (fut) { stAhead(T, s, B, w, x, y, clip); }
    var see = clip('stC', fut ? -4 : xf, fut ? W : xi), m = sv('g', { 'clip-path': see }, s); if (L.length > 1) { sv('path', { d: dl + 'L' + L[L.length - 1][0].toFixed(1) + ',' + base + 'L' + L[0][0].toFixed(1) + ',' + base + 'Z', 'class': 'stA' }, m); if (!fut) { sv('path', { d: dl, 'class': 'stL0' }, s); } sv('path', { d: dl, 'class': 'stL1' + (enter ? ' draw' : ''), pathLength: 1 }, sv('g', { 'clip-path': see }, s)); }
    if (vis.length > 2 && (W - 2 * ST_P) / vis.length >= 11) { vis.forEach(function (k, j) { sv('circle', { cx: L[j][0].toFixed(1), cy: L[j][1].toFixed(1), r: 2.5, 'class': 'stR0' }, s); }); }
    var occ = []; if (!fut && !enter && ST.raf === 0) { occ = stEnds(T, s, B, S, x, y, P); }
    stGridSay(s, ax, occ.concat(fut || P.f === P.i ? [] : [[xf, y0]]));
    if (!fut && P.f !== P.i) { sv('circle', { cx: xf.toFixed(1), cy: y0.toFixed(1), r: 4.5, 'class': 'stF' }, s); }
    var yi = y(w.v[P.i]), est = fut && P.i >= T.n0 && !(T.S.live && P.i === T.ah[0]), memo = ST.a ? '' : fut ? T.nm[P.i] || '' : memoOf(T.dates[P.i]), lab = ST.go ? (ST.a || memo ? dnear(T.dates[P.i]) + (memo ? ' ' + memo : '') : '') : memo;
    if (ST.go || P.i !== P.last || fut) { sv('line', { x1: xi.toFixed(1), x2: xi.toFixed(1), y1: 20, y2: base, 'class': 'stM' + (ST.go ? ' on' : '') }, s); } if (ST.go === 'f') { sv('line', { x1: xf.toFixed(1), x2: xf.toFixed(1), y1: 20, y2: base, 'class': 'stM on' }, s); lab = ''; stText(s, dnear(T.dates[P.f]), Math.max(ST_P, Math.min(W - 80, xf)), 13, 'start', 'stX'); }
    if (lab) { var lw = tw(lab, 12) / 2; stText(s, lab, Math.max(ST_P + lw, Math.min(W - ST_P - lw, xi)), 13, 'middle', 'stX'); }
    var d = sv('g', { 'class': 'stD' + (est ? ' est' : '') }, s); sv('circle', { cx: xi.toFixed(1), cy: yi.toFixed(1), r: 11, 'class': 'g' }, d); sv('circle', { cx: xi.toFixed(1), cy: yi.toFixed(1), r: 6 }, d);
    ST.xs = S.map(function (k) { return { k: k, x: x(T.t[k]) }; }); ST.xf = fut || P.f === P.i ? -99 : xf; ST.xi = xi;
  }
  function stEnds(T, s, B, S, x, y, P) { /* 이 기간의 가장 많을 때와 적을 때. 다른 글자나 고른 날과 겹치면 쉬어요 */
    var occ = []; if (S.length < 5) { return occ; } var mx = S.reduce(function (b, k) { return T.v[k] > T.v[b] ? k : b; }, S[0]), mn = S.reduce(function (b, k) { return T.v[k] < T.v[b] ? k : b; }, S[0]); if (T.v[mx] === T.v[mn]) { return occ; }
    [[mx, -10], [mn, 18]].forEach(function (z) { var X = x(T.t[z[0]]), Y = y(T.v[z[0]]) + z[1], t = vH(T.v[z[0]]), h = tw(t, 12) / 2; if (z[0] === P.i || Math.abs(X - x(T.t[P.i])) < h + 14 && Math.abs(Y - y(T.v[P.i])) < 26 || Y > B.b - 2) { return; } stText(s, t, Math.max(ST_P + h, Math.min(B.W - ST_P - h, X)), Y, 'middle', 'stE'); occ.push([X - h, Y]); }); return occ;
  }
  function stGrid(s, B, lo, hi, y) { /* 세로축: 옅은 가로 금과 왼쪽 금액 */
    var g = sv('g', {}, s); return axList(lo, hi, 3.2).map(function (v) { return [v, y(v)]; }).filter(function (q) { return q[1] > 24 && q[1] < B.b - 3; }).map(function (q) { sv('line', { x1: 0, x2: B.W, y1: q[1].toFixed(1), y2: q[1].toFixed(1), 'class': 'haY' }, g); return q; });
  }
  function stGridSay(s, l, occ) { l.forEach(function (q) { var t = axSay(q[0]), Y = q[1] - 5; if (!t || occ.some(function (o) { return o[0] < ST_P + tw(t, 11) + 8 && Math.abs(o[1] - Y) < 14; })) { return; } stText(s, t, ST_P, Y, 'start', 'stY'); }); }
  function stTicks(s, B, w, x) { /* 아래 날짜: 글자가 붙지 않을 간격으로. 1월에는 해 */
    var pm = (x(MON * 86400000) - x(0)), st = [1, 2, 3, 6, 12, 24, 60].filter(function (n) { return n * pm >= 58; })[0] || 120, a = new Date(w.t0), n = a.getUTCFullYear() * 12 + a.getUTCMonth(), z = new Date(w.t1), e = z.getUTCFullYear() * 12 + z.getUTCMonth();
    for (n = Math.ceil(n / st) * st; n <= e; n += st) { var X = x(Date.UTC(Math.floor(n / 12), n % 12, 1)); if (X < ST_P + 8 || X > B.W - ST_P - 6) { continue; } stText(s, n % 12 ? n % 12 + 1 + '월' : Math.floor(n / 12) % 100 + '년', X, B.H - 5, 'middle', 'tick' + (n % 12 ? '' : ' yr')); }
  }
  function stAhead(T, s, B, w, x, y, clip) { /* 앞날: 띠, 점선, 목표, 다가오는 날 */
    var P = function (f) { return T.ah.map(function (k) { return [x(T.t[k]), y(f(k))]; }); }, end = T.S.live ? T.ah[0] : T.last, e = [x(T.t[end]), y(w.v[end])], J = function (a) { return a.map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L'); };
    var g = sv('g', { 'clip-path': clip('stH0', 0, B.W) }, s); sv('path', { d: 'M' + J([e].concat(P(function (k) { return Math.min(T.hi[k], w.hi * 2); }), P(function (k) { return T.lo[k]; }).reverse())) + 'Z', 'class': 'futA' }, g);
    if (T.gl !== null) { var gy = y(T.gl); sv('line', { x1: 0, x2: B.W, y1: gy.toFixed(1), y2: gy.toFixed(1), 'class': 'stGl' }, s); stText(s, '목표 ' + vH(T.gl), B.W - ST_P, gy - 7, 'end', 'stE'); }
    if (futMoved()) { sv('path', { d: smooth([e].concat(T.ah.map(function (k) { return [x(T.t[k]), y(futVal(T.S, T.t[k], true).net)]; }))), 'class': 'stW' }, g); }
    sv('path', { d: smooth([e].concat(P(function (k) { return w.v[k]; }))), 'class': 'stL1 est' }, g);
    T.evs.forEach(function (v) { sv('circle', { cx: x(v.t).toFixed(1), cy: y(w.v[T.t.indexOf(v.t)]).toFixed(1), r: 4, 'class': 'stV' }, s); });
    if (T.gl !== null && T.hit !== null && T.hit > T.S.t && T.hit <= T.t1) { sv('circle', { cx: x(T.hit).toFixed(1), cy: y(T.gl).toFixed(1), r: 5, 'class': 'stV on' }, s); }
  }

  /* ---- 그림: 달마다 바뀐 돈 ---- */
  function stBars(T, P, how) {
    ST.vw = null; var L = T.idx, S = T.see.filter(function (k) { return L.indexOf(k) > 0; }), B = stBox('기록마다 바뀐 돈, 막대 ' + S.length + '개', how === 'in' || how === 'r' || how === 'k' ? 'enter' : ''), s = B.s; if (!S.length) { $('plot').textContent = ''; $('plot').appendChild(el('p', 'note', '기록이 더 필요해요')); return; }
    var d = {}, hi = 0, lo = 0; S.forEach(function (k) { d[k] = T.v[k] - T.v[L[L.indexOf(k) - 1]]; hi = Math.max(hi, d[k]); lo = Math.min(lo, d[k]); }); var top = ST_T, bot = B.b - 6, y = function (v) { return top + (hi - v) / (hi - lo || 1) * (bot - top); }, band = (B.W - 2 * ST_P) / S.length, bw = Math.max(2, Math.min(28, band * 0.66)), y0 = y(0);
    sv('line', { x1: ST_P, x2: B.W - ST_P, y1: y0.toFixed(1), y2: y0.toFixed(1), 'class': 'stZ' }, s); var ax = stGrid(s, B, lo, hi, y).filter(function (q) { return q[0]; });
    var fx = S.filter(function (k) { return !T.est[k]; }), a0 = fx.length ? L[L.indexOf(fx[0]) - 1] : -1, z0 = fx[fx.length - 1], avg = fx.length > 2 ? perMonth(T.v[z0] - T.v[a0], daysBetween(T.dates[a0], T.dates[z0])) : null;
    ST.xs = S.map(function (k, j) {
      var v = d[k], X = ST_P + band * (j + 0.5), Y = y(v), h = Math.max(1.5, Math.abs(Y - y0)), r = Math.min(4, bw / 2, h), u = v >= 0 ? -1 : 1, x1 = X - bw / 2, x2 = X + bw / 2, e = y0 + u * h;
      var b = sv('path', { d: 'M' + x1.toFixed(1) + ',' + y0.toFixed(1) + 'V' + (e - u * r).toFixed(1) + 'Q' + x1.toFixed(1) + ',' + e.toFixed(1) + ' ' + (x1 + r).toFixed(1) + ',' + e.toFixed(1) + 'H' + (x2 - r).toFixed(1) + 'Q' + x2.toFixed(1) + ',' + e.toFixed(1) + ' ' + x2.toFixed(1) + ',' + (e - u * r).toFixed(1) + 'V' + y0.toFixed(1) + 'Z', 'class': 'bar ' + (v >= 0 ? 'up' : 'down') + (k === P.i ? ' on' : '') }, s); if (b.style) { b.style.setProperty('--i', String(Math.max(0, j - S.length + 24))); } return { k: k, x: X };
    });
    if (avg !== null && avg < hi && avg > lo) { var ya = y(avg); sv('line', { x1: ST_P, x2: B.W - ST_P, y1: ya.toFixed(1), y2: ya.toFixed(1), 'class': 'stGl' }, s); stText(s, '평균 ' + vSH(avg), ST_P, 13, 'start', 'stE'); }
    stGridSay(s, ax, avg !== null && avg < hi && avg > lo ? [[ST_P, 13]] : []); var lastX = -99, was = 0; S.forEach(function (k, j) { var q = parts(T.dates[k]), X = ST.xs[j].x, yr = q.y !== was, t = yr ? q.y % 100 + '년' : q.m + '월'; if (X - lastX < 44 && !(yr && X - lastX >= 34) || X > B.W - 12) { return; } was = q.y; lastX = X; stText(s, t, X, B.H - 5, 'middle', 'tick' + (yr ? ' yr' : '')); });
    ST.xf = -99;
  }
  /* ---- 그림: 동전 ---- */
  function stCoin(T, P) {
    ST.vw = null; ST.xs = []; var p = $('plot'), A = assetTrend(), i = A ? A.dates.indexOf(T.dates[P.i]) : -1; if (A && i < 0 && P.i === T.live) { i = A.dates.length - 1; }
    if (i < 0) { p.textContent = ''; p.appendChild(el('p', 'note', '자산별 기록 없음')); cardD = null; return; } cardD = cardData(A, i); coinStage(p, Math.max(240, p.clientWidth - 32), Math.max(110, p.clientHeight - 8), A, i);
  }
  function stEmpty() { emptyGo('기록'); }
  function stTable(T) { table((ST.a ? nmOf(ST.a) : balTot ? '총합' : '순자산') + ' 기록', ['날짜', '금액'], T.see.map(function (k) { return [dlong(T.dates[k]) + (T.n0 && k >= T.n0 ? ' 예상' : k === T.live ? ' 오늘' : ''), vF(T.v[k])]; })); }

  /* ---- 손가락 ---- 살짝 닿은 것으로는 안 움직여요. 톡 누르거나, 0.15초 짚거나, 옆으로 10px 넘게 끌 때부터. 위아래로 먼저 움직이면 아무것도 안 해요 */
  (function () {
    $('stTl').appendChild(curMake('stCur')); var p = $('plot'), st = null, two = null, hold = 0;
    var near = function (cx) { var X = cx - p.getBoundingClientRect().left, b = null; (ST.xs || []).forEach(function (q) { if (!b || Math.abs(q.x - X) < Math.abs(b.x - X)) { b = q; } }); return b ? b.k : -1; };
    var put = function (cx) { var k = near(cx), T = ST.T; if (k < 0 || !T) { return; } var d = T.dates[k]; if (st && st.f) { var P = stPos(T); if (k >= P.i || d === T.dates[P.f] && ST.go === 'f') { ST.go = 'f'; return; } ST.fd = k === T.see[0] ? '' : d; ST.go = 'f'; } else { if (d === ST.d && ST.go) { return; } ST.d = d; ST.go = 'd'; } buzz(3); draw('go'); };
    var arm = function () { if (st && !st.on && !st.no) { st.on = true; put(st.cx); } };
    var end = function () { clearTimeout(hold); st = two = null; if (ST.go) { ST.go = ''; if (ST.T) { var P = stPos(ST.T); if (P.i === P.last) { ST.d = ''; } } draw('go'); } };
    var both = function () { var a = near(Math.min(two.xa, two.xb)), b = near(Math.max(two.xa, two.xb)); if (a < 0 || a === b) { return; } ST.fd = ST.T.dates[a]; ST.d = ST.T.dates[b]; ST.go = 'd'; draw('go'); };
    p.addEventListener('pointerdown', function (e) {
      if (!chartsOpen || !ST.T || stKind() === 'coin' || (e.pointerType === 'mouse' && e.button !== 0)) { return; }
      if (!e.isPrimary) { if (st && !two && stKind() === 'line' && !stFut()) { clearTimeout(hold); two = { a: st.id, b: e.pointerId, xa: st.cx, xb: e.clientX }; st.no = true; both(); } return; }
      if (ST.raf) { cancelAnimationFrame(ST.raf); ST.raf = 0; draw(); } var X = e.clientX - p.getBoundingClientRect().left; st = { id: e.pointerId, x: e.clientX, y: e.clientY, cx: e.clientX, f: Math.abs(X - ST.xf) < 24 && Math.abs(X - ST.xi) > 30 }; try { p.setPointerCapture(e.pointerId); } catch (x) {} clearTimeout(hold); hold = setTimeout(arm, 150);
    });
    p.addEventListener('pointermove', function (e) {
      if (two) { if (e.pointerId === two.a) { two.xa = e.clientX; } else if (e.pointerId === two.b) { two.xb = e.clientX; } both(); return; } if (!st || e.pointerId !== st.id || st.no) { return; } st.cx = e.clientX; var dx = Math.abs(e.clientX - st.x), dy = Math.abs(e.clientY - st.y);
      if (!st.on) { if (dy > 10 && dy > dx) { st.no = true; clearTimeout(hold); return; } if (dx > 10) { clearTimeout(hold); arm(); } return; } put(e.clientX);
    });
    p.addEventListener('pointerup', function (e) { if (two) { if (e.pointerId === two.a || e.pointerId === two.b) { end(); } return; } if (!st || e.pointerId !== st.id) { return; } if (!st.on && !st.no) { st.f = false; put(e.clientX); } end(); });
    p.addEventListener('pointercancel', function (e) { if (st && e.pointerId === st.id || two) { end(); } });
    p.addEventListener('keydown', function (e) {
      var T = ST.T, S = T && T.see, d = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key]; if (!d || !S || !S.length) { return; } e.preventDefault(); e.stopPropagation(); var j = S.indexOf(stPos(T).i); j = Math.max(0, Math.min(S.length - 1, j + d)); ST.d = T.dates[S[j]]; if (S[j] === stPos(T).last) { ST.d = ''; } buzz(4); draw('go');
    });
    [].forEach.call($('rng').children, function (b) { b.onclick = function () { var r = b.dataset.r; if (ST.r === r) { return; } var f = stFut(); ST.r = r; ST.fd = ''; ST.hold = 0; if (f || r === 'fut') { ST.d = ''; futReset(); } if (r !== 'fut') { prefSet('asset.range', r); } buzz(8); draw('r'); }; });
    [].forEach.call($('stKind').children, function (b) { b.onclick = function () { var k = b.dataset.k; if (stKind() === k) { return; } ST.k = k; ST.vw = null; prefSet('asset.stK', k); if (k === 'coin') { ST.tab = 'mix'; } buzz(8); draw('k'); }; });
    $('stNow').onclick = function () { ST.d = ''; ST.fd = ''; buzz(6); draw('r'); }; $('chartClose').onclick = stUp; $('chartBtn').onclick = function () { openCharts(''); }; $('whatK').onclick = function () { if (ST.a) { openWhat(); } else { openStDates(); } };
    document.addEventListener('keydown', function (e) { if (chartsOpen && !popKind && !goalOpen && !dsOpen && e.key === 'Escape') { stUp(); } });
    if (window.ResizeObserver) { var was = ''; new ResizeObserver(function () { var n = $('charts').clientWidth + 'x' + $('charts').clientHeight; if (chartsOpen && trend && n !== was) { was = n; ST.vw = null; draw(); } }).observe($('charts')); }
  })();
