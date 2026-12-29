  /* ---------- 홈화면: 시간 줄 ---------- */
  function lookAfter(o) { /* 홈화면의 뼈대가 그려진 뒤(showHome) 시간 줄로 */
    var w = $('rows').querySelector('.dn'); if (!w) { return; } w.classList.add('hA'); haShow(o); haSvShow(o);
  }

  /* 지금 얼마(큰 숫자) · 지난번보다 얼마(그 아래 한 줄과 자산마다 막대) · 앞날(점선). 목표는 그래프의 목표 선이나 점을 누르면
     - 1년·3년: 종이를 끌면 손잡이는 제자리, 종이가 1:1로 따라와요. 전체: 종이는 그대로, 손잡이가 손가락을 1:1로 따라가요
     - 앞날은 매달 넣는 돈만 더한 예상이라 끝자리까지 보이지 않고 '약 3,460만'처럼 적어요
     HA: T 자료 · m 손잡이의 시각 · k 가장 가까운 날 · pm 한 달의 폭 · f 전체로 본 정도(0~1) */
  /* 화면 48: 보는 기간은 1년·3년·전체 말고도 아래 띠에서 시작과 끝을 바로 정할 수 있어요(haR 'own', wa~wb). 그때는 전체처럼 종이가 가만히 있고 손잡이가 움직여요.
     왼쪽에 금액 눈금, 기록한 날마다 작은 점, 띠 아래에 시작·끝과 그 사이 바뀐 돈 */
  var HA = null, HA_X = 0.62, HA_B = 28, HA_BD = 68, HA_L = 64, HA_R = 24, haBand = null, haPre = '1', haOwn = null, haFold = null, haSv = null, haBack = null, haR = (function () { var r = pref('asset.hR', '1'); return /^(1|3|all)$/.test(r) ? r : '1'; })();
  function haEnd(T) { var t = Math.max(T.hit0 === null ? 0 : T.hit0, nth1(T.S.t, 24)); return T.ah.filter(function (k) { return T.t[k] <= Math.min(nth1(T.S.t, 60), t + 190 * futMs); }); }
  function haVals(T, k) { /* 그날의 자산별 금액. 앞날은 매달 넣는 돈만 더한 예상 */
    if (k < T.n0) { var r = recList().filter(function (o) { return o.date === T.dates[k]; })[0]; return r ? r.vals : null; }
    var b = homeList().pop(), a = new Date(T.S.t), z = new Date(T.t[k]), m = (z.getUTCFullYear() - a.getUTCFullYear()) * 12 + z.getUTCMonth() - a.getUTCMonth();
    return b.vals.map(function (v, i) { var q = D.assets[i]; if (num(v) === null || !q) { return v; } if (!active(q, D.today)) { return null; } if (isDebt(q)) { return v; } var n = m; if (q.end && YMD.test(q.end) && q.end < T.dates[k]) { var e = new Date(ms(q.end)); n = Math.max(0, (e.getUTCFullYear() - a.getUTCFullYear()) * 12 + e.getUTCMonth() - a.getUTCMonth()); } return v + monAt(q, D.today) * n; });
  }
  /* 자산 목록은 두 칸. 열 개(5·5)가 꽉 차는 크기가 기본이고, 열 개까지는 몇 개든 줄 높이와 글자가 같아요. 열한 개부터는 같은 자리에 6·6, 7·7로 줄여요.
     한 줄이 36px 아래로 내려가면 두 줄 글자가 겹쳐요. 그 뒤부터는 줄을 더 줄이지 않고 목록만 위아래로 넘겨요 */
  var HA_ROW = 36;
  function haFit() { /* 편 홈과 접은 홈의 칸 크기를 함께 셈해요. 접으면 그래프 자리까지 자산이 나눠 가져요 */
    var r = $('rows'), sp = $('hSp'), l = r.querySelector('.dn .dnl'), tot = r.clientHeight + sp.clientHeight, B = l ? [].slice.call(l.querySelectorAll('.rowB')) : [], n = B.length; if (!n || !r.clientHeight) { return; } l.classList.add('two');
    var ex = 0; [].forEach.call(l.parentNode.children, function (c) { if (c !== l && !c.classList.contains('dsp')) { ex += c.offsetHeight + 16; } });
    if (!haFold || haFold.n !== n || Math.abs(haFold.tot - tot) > 3 && !(HA && HA.g) && !fdMoving()) {
      var av = tot - 12 - ex, R = Math.max(40, Math.min(60, Math.floor((av - 28) * 0.6 / 5))), ch = Math.max(96, av - Math.max(R * 5, Math.ceil(n / 2) * HA_ROW) - 1); haFold = { bd: ch >= 210 ? HA_BD : 0, cols: haFold ? haFold.cols : 0, n: n, tot: tot, L: Math.max(120, Math.min(Math.max(R * 5, Math.ceil(n / 2) * HA_ROW), av - ch)), ch: ch, A: av }; sp.style.setProperty('--ch', ch + 'px'); $('hBd').hidden = !haFold.bd; /* 아주 작은 폰에는 띠 대신 두 손가락 */
    }
    var F = haFold, wide = !$('app').classList.contains('hF') || !l.classList.contains('one'), cols = wide ? l.children.length > 2 && l.children[2].offsetTop === l.children[0].offsetTop ? 3 : 2 : F.cols || 2, N = Math.ceil(n / cols), h = Math.max(HA_ROW, Math.floor(F.L / Math.max(5, N) * 10) / 10), z = h < 40 ? [12, 14, 16] : h < 46 ? [13, 15, 18] : [14, 16, 20];
    var one = F.A / n >= 30, h1 = one ? Math.min(112, Math.floor(F.A / n * 10) / 10) : Math.max(h, Math.min(N < 3 ? 128 : FD_ROW, Math.floor(F.A / N * 10) / 10)), S = Math.max(1, Math.min(1.46, 1 + (h1 / h - 1) * 0.72)), q = Math.min(1, (h1 - 30) / 34), e = Math.max(0, Math.min(1, (h1 - 64) / 32));
    var y = one ? [14 + 2 * q + e, 15 + 3 * q + 1.5 * e, Math.round(20 + 8 * q + 4 * e), 8, 12 + q] : [z[0] * S, z[1] * S, z[2] * S, 6 * S, 12], tight = one && h1 < 44; /* 접은 줄: 이름, 금액, 그림, 그림 옆 여백, 바뀐 금액 */
    FD.m = null; F.h = h; F.h1 = h1; F.one = one; F.cols = cols; F.long = h * N > F.L + 1; F.rows = l.children; var P = { '--rh0': h + 'px', '--rh1': h1 + 'px', '--f1': z[0] + 'px', '--f2': z[1] + 'px', '--ic': z[2] + 'px', '--v1': y[1].toFixed(2) + 'px', '--i1': y[2].toFixed(2) + 'px', '--g1': y[3].toFixed(2) + 'px', '--d1': y[4].toFixed(2) + 'px' }; Object.keys(P).forEach(function (k) { l.style.setProperty(k, P[k]); });
    l.classList.toggle('one', one); l.classList.toggle('tight', tight); l.classList.toggle('long', F.long && FD.p < 1 || h1 * (one ? n : N) > F.A + 1); var W = l.clientWidth - 32, cw = (W - 16 * (cols - 1)) / cols;
    B.forEach(function (b) { /* 긴 이름은 자리에 맞게 조금만 작게(12까지). 접은 때와 편 때를 따로 셈해요 */
      var t = b.querySelector('.nt'), v = b.querySelector('.va').textContent, d = b.querySelector('.vd'), dw = d ? tw(d.textContent, y[4]) + 4 : 0, vw = tw(v, y[1]), now = parseFloat(getComputedStyle(t).fontSize) || z[0], u = (t.scrollWidth + 1) / now, a = Math.max(12, Math.min(z[0], (cw - z[2] - 6) / u)), r = one ? W - 16 - (tight ? vw + dw + 8 : Math.max(vw, dw)) : cw, c = Math.max(12, Math.min(y[0], (r - y[2] - y[3]) / u));
      t.style.setProperty('--fo', a.toFixed(2) + 'px'); t.style.setProperty('--ff', (one ? c : Math.max(a, c)).toFixed(2) + 'px');
    });
  }
  function haRefit() { /* 아래 버튼이나 알림 줄이 늦게 자리 잡으면 한 번 더 */
    var was = haFold && haFold.tot; if (!HA || HA.g || HA.go !== null || fdMoving() || mode !== 'home') { return; } haFit(); if (haFold && haFold.tot !== was) { haDraw(); haPaint(true); }
  }
  function haShow(o) { /* 접힌 홈에서는 숫자만 굴러 바뀌어요 */
    var n = $('hNv'), was = !$('hTop').hidden && fdShut() && !n.__roll ? n.textContent : '', to; haShow1(o); to = n.textContent; if (was && to && was !== to && !hid() && !calm() && !document.hidden) { n.textContent = was; rollText(n, to, 520); }
  }
  function haShow1(o) {
    ntPaint(); var h = $('hTop'); h.hidden = false; if (!trend || futLast() < 0) { HA = null; haWipe(); plHome(); $('hNv').textContent = hF(sumBy(o.vals, o.date)); $('hWhy').hidden = $('hPer').hidden = $('hNow').hidden = $('hFold').hidden = true; FD.p = 1; FD.go = null; fdPaint(); haFit(); return; }
    $('hWhy').hidden = $('hPer').hidden = $('hFold').hidden = false; haBars(); fdLook(); haFit(); requestAnimationFrame(haRefit);
    futReset(); var T = tlData(), A = haEnd(T), old = HA, k = -1; T.ah = A; T.idx = T.rec.concat(A); T.t1 = T.t[T.idx[T.idx.length - 1]]; if (T.gl !== null && T.hit !== null && T.hit > T.t1) { T.far = T.hit; T.hit = null; }
    T.idx.forEach(function (i) { if (T.dates[i] === o.date) { k = i; } }); if (k < 0) { k = T.last; }
    HA = { T: T, m: old ? old.m : T.t[k], k: k, go: null, v: 0, raf: old ? old.raf : 0, g: old ? old.g : null, lo: old ? old.lo : undefined, hi: old ? old.hi : undefined, f: old ? old.f : haR === 'all' ? 1 : 0, zm: null, aim: old ? old.aim : -1, va: old ? old.va : T.t0, ez: old ? old.ez : false }; HA.pm = old && old.pm ? old.pm : haPm(haR); if (!old || !old.zm) { if (!HA.ez) { HA.pm = haPm(haR); HA.f = haR === 'all' || haR === 'own' ? 1 : 0; HA.va = haA0(haR); } } haDraw();
    if (old && old.m !== T.t[k] && !HA.g) { haGo(k, 0); } else { HA.m = HA.g ? HA.m : T.t[k]; haPaint(true); } fdPaint(); plHome(); haHint();
  }
  function haW() { return Math.max(240, $('hSp').clientWidth); }
  function haA0(r) { return r === 'own' && haOwn ? haOwn[0] : HA.T.t0; } /* 종이가 가만히 있을 때 왼쪽 끝 */
  function haLim() { var T = HA.T; return haR === 'own' && haOwn ? [Math.max(T.t0, haOwn[0]), Math.min(T.t1, haOwn[1])] : [T.t0, T.t1]; }
  function haIn(k) { var l = haLim(), t = HA.T.t[k]; return t >= l[0] - futMs && t <= l[1] + futMs; }
  function haView() { /* 지금 그림에 보이는 시작과 끝 */ var h = HA, mx = haMx(); return [h.m - (mx - HA_L * h.f) / h.px, h.m + (h.W - mx - HA_R * h.f) / h.px]; }
  function haSet(a, b, end) { /* 띠에서 정한 기간 */
    if (!HA) { return; } var T = HA.T; if (haR !== 'own') { if (haR !== 'all' || !haBack) { haPre = haR === 'all' ? '1' : haR; } haR = 'own'; haBack = null; if (HA.f === 0) { HA.va = a; } HA.zm = null; } haOwn = [a, b]; HA.go = null; HA.m = Math.max(a, Math.min(b, HA.m)); HA.ez = true; haRPaint();
    if (end && a <= T.t0 + 15 * futMs && b >= T.t1 - 15 * futMs) { haRange('all'); haGo(haStop(T, HA.m), 0); return; } if (end) { buzz(6); haGo(haStop(T, HA.m), 0); } else { haKick(); }
  }
  function haPm(r) { var T = HA.T, W = haW(), all = (W - HA_L - HA_R) / Math.max(6, (T.t1 - T.t0) / futMs / MON); if (r === 'own' && haOwn) { return (W - HA_L - HA_R) / Math.max(1, (haOwn[1] - haOwn[0]) / futMs / MON); } return r === 'all' || r === 'own' ? all : Math.max(all, W * HA_X / (r === '3' ? 37 : 13)); }
  function haRange(r, keep) { /* 보던 날은 그대로 두고 종이만 넓히고 좁혀요 */
    haR = r; if (!keep) { haBack = null; if (r !== 'own') { prefSet('asset.hR', r); } } haRPaint(); if (!HA) { return; } HA.ez = false; buzz(6); var a = HA.pm, f = HA.f, b = haPm(r), g = r === 'all' || r === 'own' ? 1 : 0, va = haA0(r); if (f === 0) { HA.va = va; } if (calm() || document.hidden) { HA.pm = b; HA.f = g; HA.va = va; haDraw(); haPaint(true); return; } HA.zm = { a: a, b: b, f: f, g: g, t: 0, va: HA.va, vb: va }; haKick();
  }
  function haRPaint() { var b = $('hPer'), t = { 1: '1년', 3: '3년', all: '전체' }[haR] || (haOwn ? spanSay(haOwn[0], haOwn[1]) : ''); b.lastChild.textContent = t; b.dataset.span = haR; b.setAttribute('aria-label', '보는 기간 ' + t + '. 누르면 다음 기간'); $('hSp').setAttribute('aria-label', '날짜 손잡이. 옆으로 끌면 지난 기록과 앞날'); }
  function haDraw() { /* 선과 면은 한 번 그려 두고, 끌고 넓힐 때는 자리와 배율만 바꿔요(가로 100 = 한 달, 세로 1 = 만원) */
    var p = $('hSv'), T = HA.T, W = haW(), H = haFold ? haFold.ch - haFold.bd : 160, base = H - HA_B, px = HA.pm / (MON * futMs), x = function (t) { return (t - T.t0) * px; }, ux = function (t) { return (t - T.t0) / (MON * futMs) * 100; }; p.textContent = '';
    var s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' }, p), df = sv('defs', {}, s), G = function (id, x2, y2, st, c) { var g = sv('linearGradient', { id: id, x1: 0, y1: 0, x2: x2, y2: y2 }, df); st.forEach(function (q) { sv('stop', { offset: q[0], 'class': c, 'stop-opacity': q[1] }, g); }); return 'url(#' + id + ')'; };
    var clip = function (id) { return sv('rect', { x: 0, y: 0, width: W, height: H }, sv('clipPath', { id: id }, df)); }; HA.cl = clip('haCL'); HA.cr = clip('haCR'); HA.sz = [sv('rect', { x: 0, y: 0, width: W, height: base }, sv('clipPath', { id: 'haCB' }, df))];
    var fade = G('haM1', 0, 1, [[0, 1], [0.35, 0.8], [1, 0]], 'haWh'); HA.sz.push(sv('rect', { x: 0, y: 0, width: W, height: base, fill: fade }, sv('mask', { id: 'haMk', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: base }, df)));
    var P = function (a, f) { return a.map(function (k) { return [ux(T.t[k]), f(k) / 1e4]; }); }, net = function (k) { return T.net[k]; }, recs = T.S.live ? T.rec.concat(T.ah[0]) : T.rec, pn = P(recs, net), e = pn[pn.length - 1], fu = [e].concat(P(T.ah, net)), up = [e].concat(P(T.ah, function (k) { return T.hi[k]; })), dn = P(T.ah, function (k) { return T.lo[k]; }).reverse();
    var mv = HA.mv = [], grp = function (par, at) { var g = sv('g', at || {}, par); mv.push(g); return g; }, line = function (g, d, c) { return sv('path', { d: d, 'class': c, 'vector-effect': 'non-scaling-stroke' }, g); }, area = function (q) { return smooth(q) + 'L' + q[q.length - 1][0] + ',0L' + q[0][0] + ',0Z'; };
    var pap = function () { var g = sv('g', { 'class': 'haP' }, s); HA.px0.push(g); return g; }; HA.px0 = []; var txt = function (q, tx, ax, ay, an, c) { var n = sv('text', { x: ax.toFixed(1), y: ay.toFixed(1), 'text-anchor': an, 'class': c }, q); n.textContent = tx; return n; };
    HA.yg = sv('g', {}, s); HA.yt = [];
    var ru = HA.ru = sv('g', { 'class': 'haP' }, s), body = sv('g', { 'clip-path': 'url(#haCB)' }, s), L = sv('g', { 'clip-path': 'url(#haCL)' }, body), R = sv('g', { 'clip-path': 'url(#haCR)', 'class': 'haDim' }, body), bnd = grp(body); body.insertBefore(bnd, L);
    if (T.ah.length) { sv('path', { d: 'M' + up.concat(dn).map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L') + 'Z', 'class': 'haB' }, bnd); }
    [L, R].forEach(function (q, i) {
      var m = sv('g', { mask: 'url(#haMk)' }, q), ga = grp(m), gl = grp(q);
      sv('path', { d: area(pn), 'class': 'haA' }, ga); if (!i) { line(gl, smooth(pn), 'haL glow'); } line(gl, smooth(pn), 'haL'); line(gl, smooth(fu), 'haL est');
    });
    /* 날짜: 글자가 붙지 않을 간격으로(1년이면 석 달마다). 해가 바뀌는 곳에만 옅은 세로 금 */
    var st = [1, 3, 6, 12, 24, 60].filter(function (n) { return n * HA.pm >= 52; })[0] || 120, a = new Date(T.t0), n = a.getUTCFullYear() * 12 + a.getUTCMonth() + (a.getUTCDate() > 1 ? 1 : 0), z = new Date(T.t1), end = z.getUTCFullYear() * 12 + z.getUTCMonth();
    HA.yl = sv('g', { 'class': 'haP' }, sv('g', { 'clip-path': 'url(#haCB)' }, s)); HA.px0.push(HA.yl); HA.tk = []; for (; n <= end; n++) { var tx0 = x(Date.UTC(Math.floor(n / 12), n % 12, 1)); if (n % st === 0) { HA.tk.push({ x: tx0, n: txt(ru, n % 12 ? n % 12 + 1 + '월' : Math.floor(n / 12) % 100 + '년', tx0, H - 3, 'middle', 'tick' + (n % 12 ? '' : ' yr')) }); if (n % 12 === 0) { sv('line', { x1: tx0.toFixed(1), x2: tx0.toFixed(1), y1: 16, y2: base, 'class': 'haY' }, HA.yl); } } }
    HA.gl = T.gl === null ? null : sv('line', { x1: HA_L, x2: W, y1: 0, y2: 0, 'class': 'haG' }, s); var g = pap(); HA.rd = HA.pm < 11 ? [] : T.rec.map(function (k) { return { x: x(T.t[k]), v: T.net[k], n: sv('circle', { r: 2.5, 'class': 'haR' }, g) }; }); haEvs(g, T, x, base, txt); HA.now = sv('g', { 'class': 'haO' }, g); sv('circle', { r: 4 }, HA.now); 
    HA.hx = null; if (T.gl !== null && T.hit !== null && T.hit > T.S.t) { HA.hx = x(T.hit); HA.hg = sv('g', {}, g); sv('circle', { r: 9, 'class': 'haH2' }, HA.hg); sv('circle', { r: 4.5, 'class': 'haH' }, HA.hg); }
    var eg = G('haF', 1, 0, [[0, 0], [0.92, 0], [1, 1]], 'haS'), el0 = G('haFl', 1, 0, [[0, 1], [0.62, 1], [1, 0]], 'haS'); HA.ed = sv('rect', { x: 0, y: 0, width: W, height: base, fill: eg }, s); HA.eS = sv('rect', { x: 0, y: 0, width: 0, height: base, 'class': 'haPp' }, s); HA.eL = sv('rect', { x: 0, y: 0, width: HA_L + 28, height: base, fill: el0 }, s); /* 왼쪽은 금액 눈금 자리 */ HA.gt = T.gl === null ? null : txt(s, '목표 ' + vH(T.gl), W - 16, 0, 'end', 'haT halo'); var yq = HA.yq = sv('g', {}, s); for (var yi = 0; yi < 6; yi++) { HA.yt.push({ l: sv('line', { x1: 0, x2: W, y1: 0, y2: 0, 'class': 'haY' }, HA.yg), t: txt(yq, '', 16, 0, 'start', 'haT halo') }); }
    var mk = HA.mk = sv('g', {}, s), mg = G('haM2', 0, 1, [[0, 0], [0.4, 0.5], [1, 0.5]], 'haK2'); HA.ml = sv('rect', { x: -0.75, y: 4, width: 1.5, height: base - 4, fill: mg }, mk); HA.dg = sv('g', { 'class': 'haD' }, mk); sv('circle', { r: 14, 'class': 'haD2' }, HA.dg); sv('circle', { r: 7 }, HA.dg);
    var h = HA.kh = sv('g', { 'class': 'haK' }, mk); sv('rect', { x: -20, y: -11, width: 40, height: 22, rx: 11 }, h); HA.ar = [sv('path', { d: 'M-7,-4l-4,4l4,4' }, h), sv('path', { d: 'M7,-4l4,4l-4,4' }, h)]; /* 손잡이: 양쪽 화살이 끌 수 있다는 표시. 끝에 닿으면 그쪽이 흐려져요 */
    HA.tx = txt(s, '', 0, 0, 'middle', 'haV halo'); HA.x = x; HA.W = W; HA.base = base; HA.px = px; HA.H = H; HA.sv = s; if (HA.hi === undefined) { var q = haDom(); HA.lo = q.lo; HA.hi = q.hi; }
  }
  function haDom() { /* 보이는 곳에 맞는 위아래 눈금. 끄는 동안 천천히 따라가서 선이 늘 화면을 채워요 */
    var h = HA, T = h.T, m = Math.max(T.t0, Math.min(T.t1, h.m)), mx = haMx(), a = Math.min(T.t1, Math.max(T.t0, m - mx / h.px)), b = Math.max(T.t0, Math.min(T.t1, m + (h.W - mx) / h.px)), hi = Math.max(tlY(T, a), tlY(T, b)), lo = Math.min(tlY(T, a), tlY(T, b)); T.idx.forEach(function (k) { if (T.t[k] >= a && T.t[k] <= b) { hi = Math.max(hi, T.net[k]); lo = Math.min(lo, T.net[k]); } });
    if (T.gl !== null && T.gl > hi) { hi += (T.gl - hi) * Math.max(0, Math.min(1, (1.42 - T.gl / hi) / 0.14)); } var g = Math.max(hi - lo, hi * 0.25, 1), l = Math.max(0, lo - g * 0.45); return { lo: l, hi: hi + (hi - l) * 0.04 };
  }
  function haYv(v) { var h = HA; return (30 + (1 - (v - h.lo) / (h.hi - h.lo)) * (h.base - 40)) * h.q; } /* q: 펴진 정도(1 = 다 폄). 접는 동안 자리만 납작해지고 선 굵기와 글자는 그대로예요 */
  /* 앞날의 일(만기·전역·기념일): 예상 선 위의 작은 점. 붙어 있는 일은 점 하나로 모으고 이름은 손잡이가 그날에 닿았을 때만 나와요 */
  function haEvs(g, T, x, base, txt) {
    var L = []; T.evs.filter(function (e) { return e.t <= T.t1; }).forEach(function (e) { var q = L[L.length - 1], X = x(e.t); if (q && X - q.x1 < 9) { q.x1 = X; q.ev.push(e); } else { L.push({ x0: X, x1: X, ev: [e] }); } });
    HA.ev = L.map(function (q) { /* 점의 자리와 높이 */
      var o = sv('g', {}, g), n = q.ev.length; sv('circle', { r: 4.5, 'class': 'haE' }, o); q.g = o; q.x = (q.x0 + q.x1) / 2; q.v = 0; q.ev.forEach(function (e) { q.v += T.net[T.t.indexOf(e.t)] / n; }); return q;
    });
  }
  function haEvPaint(off, mx) {
    (HA.ev || []).forEach(function (q) { q.g.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + haYv(q.v).toFixed(1) + ')'); q.g.setAttribute('visibility', Math.abs(q.x + off - mx) < 10 ? 'hidden' : 'inherit'); });
  }
  function haStop(T, t) { /* 설 날: 가장 가까운 달. 바로 곁에 만기나 전역 같은 날이 있으면 그날에 서요 */
    var lm = haLim(); t = Math.max(lm[0], Math.min(lm[1], t)); var k = tlNear(T, t), b = k; if (haR === 'own' && !haIn(k)) { var ok = T.idx.filter(haIn); if (ok.length) { k = b = ok.reduce(function (x, j) { return Math.abs(T.t[j] - t) < Math.abs(T.t[x] - t) ? j : x; }, ok[0]); } } if (T.nm[k] || k < T.n0) { return k; } T.ah.forEach(function (j) { if (T.nm[j] && haIn(j) && Math.abs(T.t[j] - T.t[k]) * HA.px < 5 && (b === k || Math.abs(T.t[j] - t) < Math.abs(T.t[b] - t))) { b = j; } }); return b;
  }
  function haMx() { var h = HA; return (1 - h.f) * h.W * HA_X + h.f * (HA_L + (h.m - h.va) * h.px); }
  function haGeo(rest) { /* 그림의 자리만. 끌기·접기 어느 쪽이든 이것 하나로 */
    var h = HA, T = h.T, mx = haMx(), off = mx - h.x(h.m), cv = tlY(T, Math.max(T.t0, Math.min(T.t1, h.m))); if (rest || calm()) { var q = haDom(); h.lo = q.lo; h.hi = q.hi; }
    h.q = Math.max(0, 1 - FD.p); var b = h.base * h.q, on = function (a, z) { return Math.max(0, Math.min(1, (h.q - a) / (z - a))).toFixed(3); };
    h.sz.forEach(function (r) { r.setAttribute('height', b.toFixed(1)); }); h.ed.setAttribute('height', b.toFixed(1)); [h.eL, h.eS].forEach(function (n) { n.setAttribute('height', b.toFixed(1)); }); h.eS.setAttribute('width', ((HA_L - 5) * h.f).toFixed(1)); h.eL.setAttribute('width', (HA_L - 2 + 30 * (1 - h.f)).toFixed(1)); h.ml.setAttribute('height', Math.max(0, b - 4).toFixed(1)); h.kh.setAttribute('transform', 'translate(0 ' + b.toFixed(1) + ')'); h.kh.setAttribute('opacity', on(0.4, 0.75)); h.sv.setAttribute('opacity', on(0.02, 0.4));
    h.ru.setAttribute('transform', 'translate(' + off.toFixed(2) + ' ' + ((h.H - 3) * (h.q - 1)).toFixed(1) + ')'); [h.ru, h.gt, h.tx].forEach(function (n) { if (n) { n.setAttribute('opacity', on(0.55, 0.9)); } });
    var dy = haYv(cv), my = -(h.base - 40) / (h.hi - h.lo) * 1e4 * h.q, mt = 'matrix(' + h.pm / 100 + ' 0 0 ' + my + ' ' + off.toFixed(2) + ' ' + haYv(0).toFixed(2) + ')', est = h.m > T.S.t + 1; h.mv.forEach(function (g) { g.setAttribute('transform', mt); }); h.px0.forEach(function (g) { g.setAttribute('transform', 'translate(' + off.toFixed(2) + ' 0)'); });
    haAxis(on); (h.tk || []).forEach(function (q) { var z = q.x + off; q.n.setAttribute('visibility', z < HA_L - 8 || z > h.W - 14 ? 'hidden' : 'inherit'); }); /* 끝에 걸려 잘린 날짜는 쉬어요 */ (h.rd || []).forEach(function (r) { r.n.setAttribute('cx', r.x.toFixed(1)); r.n.setAttribute('cy', haYv(r.v).toFixed(1)); });
    if (haBand) { var bx = $('hBd'); bx.style.setProperty('transform', 'translateY(' + ((h.H + HA_BD) * (h.q - 1)).toFixed(1) + 'px)'); bx.style.setProperty('opacity', on(0.7, 1)); if (haFold && haFold.bd && h.q > 0.5) { haBand.paint(); haCap(); } }
    h.cl.setAttribute('width', Math.max(0, mx).toFixed(2)); h.cr.setAttribute('x', mx.toFixed(2)); h.cr.setAttribute('width', Math.max(0, h.W - mx).toFixed(2)); h.mk.setAttribute('transform', 'translate(' + mx.toFixed(2) + ' 0)'); h.dg.setAttribute('transform', 'translate(0 ' + dy.toFixed(2) + ')'); h.dg.setAttribute('class', 'haD' + (est ? ' est' : ''));
    var gy = h.gl ? haYv(T.gl) : -99, g1 = h.gl ? h.q ? gy / h.q : 99 : -99; if (h.gl) { h.gl.setAttribute('transform', 'translate(0 ' + gy.toFixed(2) + ')'); h.gt.setAttribute('y', (gy - 9).toFixed(1)); } if (h.hg) { h.hg.setAttribute('transform', 'translate(' + h.hx.toFixed(1) + ' ' + gy.toFixed(1) + ')'); h.hg.setAttribute('visibility', g1 < 14 ? 'hidden' : 'inherit'); }
    h.ed.setAttribute('opacity', (1 - h.f).toFixed(2)); if (h.gt) { h.gt.setAttribute('visibility', g1 < 22 || h.hx !== null && h.hx + off > h.W - 150 && h.hx + off < h.W + 40 ? 'hidden' : 'visible'); } h.now.setAttribute('transform', 'translate(' + h.x(T.S.t).toFixed(1) + ' ' + haYv(T.S.net).toFixed(1) + ')'); h.now.setAttribute('visibility', Math.abs(h.x(h.m) - h.x(T.S.t)) < 30 ? 'hidden' : 'visible');
    h.ar[0].setAttribute('opacity', h.m <= haLim()[0] + 1 ? 0.3 : 1); h.ar[1].setAttribute('opacity', h.m >= haLim()[1] - 1 ? 0.3 : 1); haEvPaint(off, mx); plGeo(); return { cv: cv, dy: dy, mx: mx, est: est, gy: gy };
  }
  function haAxis(on) { /* 왼쪽 금액 눈금. 위아래 끝에 닿으면 쉬어요 */
    var h = HA, l = axList(h.lo, h.hi, Math.max(2, Math.min(4, h.base / 44))); h.yg.setAttribute('opacity', on(0.55, 0.9)); h.yq.setAttribute('opacity', on(0.55, 0.9)); h.yl.setAttribute('opacity', on(0.55, 0.9));
    h.yt.forEach(function (o, i) { var v = l[i], y = v === undefined ? -99 : haYv(v), off = y < 14 || y > h.base * h.q - 4, t = off ? '' : axSay(v); o.l.setAttribute('visibility', off ? 'hidden' : 'inherit'); o.l.setAttribute('transform', 'translate(0 ' + y.toFixed(1) + ')'); if (o.t.textContent !== t) { o.t.textContent = t; } o.t.setAttribute('y', (y + 4).toFixed(1)); });
  }
  function haCap() { /* 띠 아래: 시작, 그사이 바뀐 돈, 끝. 끝이 앞날이면 예상 */
    var h = HA, T = h.T, v = haBand && haR === 'own' && haOwn ? haOwn : haView(), a = Math.max(T.t0, v[0]), b = Math.min(T.t1, v[1]), x = tlY(T, a), d = tlY(T, b) - x, est = b > T.S.t + futMs, r = Math.round(d / 1e4) * 1e4, p = x > 0 && !hid() ? Math.round(Math.abs(d) / x * 100) : 0, C = $('hCap').children, put = function (n, t) { if (n.textContent !== t) { n.textContent = t; } };
    put(C[0], futYm(a)); put(C[1].firstChild, (est ? '예상 ' : '') + (r ? vSH(r) : '그대로')); put(C[1].lastChild, p && p < 1000 ? p + '%' : ''); C[1].className = 'hCm' + (hid() || !r ? '' : ' ' + cls(r)); put(C[2], futYm(b));
  }
  function haWipe() { $('hSv').textContent = ''; if (haBand) { haBand.wipe(); [].forEach.call($('hCap').querySelectorAll('span, b, small'), function (n) { if (!n.children.length) { n.textContent = ''; } }); } }
  function haPaint(rest) {
    var h = HA, T = h.T, G = haGeo(rest), cv = G.cv, est = G.est, dy = G.dy, gy = G.gy;
    var k = h.go !== null && h.show ? h.k : tlNear(T, h.m), last = T.S.live ? T.ah[0] : T.last, tx = k !== last && T.nm[k] || '', w = tw(tx, 14) / 2 + 6, ty = dy - 18; /* 손잡이가 만기나 전역 같은 날에 닿았을 때만 그 이름 */
    if (gy > 0 && ty - 12 < gy && ty + 3 > gy - 20) { ty = dy + 32 < h.base - 14 ? dy + 32 : ty; } if (ty < 12) { ty = dy + 32; } h.tx.textContent = tx; h.tx.setAttribute('x', Math.max(w + 2, Math.min(h.W - w - 2, G.mx)).toFixed(1)); h.tx.setAttribute('y', ty.toFixed(1));
    if (!rest && h.said !== undefined) { var bg = est ? vH(cv) : vF(Math.round(cv / 1e4) * 1e4); if (h.said !== k || h.moved) { $('hNv').textContent = bg; } h.moved = true; } /* 끄는 동안 큰 숫자가 선을 따라 흘러요. 서면 그날 기록의 값 그대로 */
    if (!rest && k === h.k && h.said === k) { return; } if (h.g && h.said !== undefined && k !== h.said) { buzz(3); } h.k = k; h.said = k; var keep = !rest && $('hNv').textContent; haSay(k); if (keep) { $('hNv').textContent = keep; }
  }
  /* 숫자 아래 한 줄: 보이는 것은 금액 하나(색이 늘고 줆), 앞말과 넣은 돈은 읽어 주는 이름에. 누르면 무엇이 바뀌었는지 창에서 다 보여요 */
  function haCell(say, b, c, act) { var n = $('hWhy'); n.textContent = ''; n.appendChild(el('b', c || '', b)); n.setAttribute('aria-label', say + '. ' + act); }
  /* 날짜 옆 작은 말: 앞날은 '예상', 방금 저장했으면 '저장했어요', 지난 기록은 적어 둔 메모만. 오늘은 날짜로 알 수 있어 비워요 */
  function homeTag(s, d) { var n = $('dday'); n.dataset.s = s; n.className = 'dday'; n.textContent = s === 'saved' ? '저장했어요' : s === 'est' ? '예상' : s === 'rec' ? memoOf(d) || '' : ''; }
  function haAct(d) { /* 지난 기록을 보고 있으면 아래 단추가 그 기록을 고치는 단추가 돼요. 오늘과 앞날에서는 다시 기록하기 */
    var b = $('homeGo'); if (!b || (b.__d || '') === d) { return; } if (!b.__o) { b.__o = { t: b.textContent, a: b.getAttribute('aria-label') || b.textContent, r: b.classList.contains('rest'), f: b.onclick, x: b.disabled }; } var o = b.__o; b.__d = d;
    b.textContent = d ? '이 기록 고치기' : o.t; b.setAttribute('aria-label', d ? dlabel(d) + ' 기록 고치기' : o.a); b.classList.toggle('rest', d ? true : o.r); b.disabled = d ? false : o.x; b.onclick = d ? function () { if (!D || busy || stale) { return; } say(''); openDate(optIndex(d), null); } : o.f;
  }
  function haSay(k) { /* 제목·큰 숫자·두 칸·자산 줄을 그날 것으로. 줄은 새로 만들지 않고 글자만 바꿔요 */
    var h = HA, T = h.T, ah = k >= T.n0, now = ah && T.S.live && T.t[k] === T.S.t, est = ah && !now, lastI = T.S.live ? T.ah[0] : T.last, net = T.net[k], at = T.rec.indexOf(k), pi = now ? T.last : at > 0 ? T.rec[at - 1] : -1, big = est ? vH(net) : vF(net), S = T.S;
    var sd = haSv && k === at && haSv.date === T.dates[k]; $('title').textContent = dnear(T.dates[k]); homeTag(sd ? 'saved' : now ? 'now' : est ? 'est' : 'rec', T.dates[k]);
    $('hSp').setAttribute('aria-valuetext', dlong(T.dates[k]) + (now ? ' 오늘' : est ? ' 예상' : '') + ' ' + big); if ($('hNv').__roll) { stopRoll($('hNv')); } $('hNv').textContent = big; $('hNb').setAttribute('aria-label', (hasShare() ? (balTot ? '총합 ' : '순자산 ') : '') + big + vU() + ', 누르면 ' + (hasShare() ? (balTot ? '순자산' : '총합') : '통계')); $('app').classList.toggle('haFut', est); $('hNow').hidden = k === lastI; haAct(!ah && k !== lastI && optAt(T.dates[k]) ? T.dates[k] : '');
    /* 큰 숫자 아래 한 줄. 어느 날이든 한 줄이라 끌어도 그래프와 목록이 흔들리지 않아요 */
    var q = !ah && pi >= 0 && !balTot ? split(T.dates[k], net - T.net[pi]) : null, won = haSv && haSv.date === T.dates[k] && haSv.won; if (h.aim !== k) { h.aim = -1; }
    if (won) { haCell(won[0] + (won[1] ? ', ' + won[1] : ''), won[0], '', '누르면 통계'); }
    else if (h.aim === k) { var left = T.gl - S.net; var pc = S.net > 0 && !hid() ? Math.floor(S.net / T.gl * 100) + '%' : ''; haCell('목표 ' + vH(T.gl) + (left > 0 ? '까지 ' + vH(left) : '보다 ' + vSH(-left)) + (pc ? ', 지금 ' + pc : ''), left > 0 ? vH(left) + ' 남음' : vSH(-left), '', '누르면 통계'); }
    else if (est) { haCell('오늘보다 ' + vSH(net - S.net) + ', 낮으면 ' + vH(T.lo[k]) + ', 높으면 ' + vH(T.hi[k]), hSH(net - S.net), '', '누르면 통계'); }
    else if (pi < 0) { haCell('첫 기록', '첫 기록', '', '누르면 통계'); }
    else { var df0 = net - T.net[pi]; haCell('지난번보다 ' + (df0 ? vSH(df0) : '그대로') + (q ? ', 넣은 돈 ' + (q.dep ? vSH(q.dep) : '없음') : ''), df0 ? hSH(df0) : '그대로', df0 && !hid() ? cls(df0) : '', '누르면 통계'); }
    var v = haVals(T, k), pv = now ? haVals(T, T.last) : ah ? homeList().pop().vals : at > 0 ? haVals(T, T.rec[at - 1]) : null, pd = now ? T.dates[T.last] : ah ? homeList().pop().date : at > 0 ? T.dates[T.rec[at - 1]] : '', A = allA(); if (!v) { return; }
    [].forEach.call($('rows').querySelectorAll('.dn .rowB'), function (r) { /* 폈을 때는 이름과 금액만, 접은 한 줄에는 바뀐 금액도 */
      var i = -1; A.forEach(function (a, j) { if (a.name === r.dataset.a) { i = j; } }); var g = A[i], all = g && shareAt(g, T.dates[k]) === 0, n = g ? part(g, num(v[i]), T.dates[k], all) : null, was = pv && g ? part(g, num(pv[i]), pd, all) : null, d = n === null || was === null ? 0 : n - was, a = r.querySelector('.va'), t = n === null ? '-' : hF(n), x = r.querySelector('.vd');
      if (a.__roll) { stopRoll(a); } if (!x !== !d || !d) { if (x) { x.remove(); x = null; } FD.m = null; } a.classList.toggle('zero', !n); a.textContent = t; if (d) { if (!x) { x = el('span', 'vd'); a.parentNode.appendChild(x); FD.m = null; } x.className = 'vd ' + cls(d); x.textContent = hSH(d); } r.setAttribute('aria-label', r.querySelector('.n').textContent + ' ' + (est && d ? '예상 ' : '') + t + (d ? (ah ? ', 지금보다 ' : ', 지난번보다 ') + hSH(d) : '') + '. 누르면 이 자산');
    }); plSaid();
  }
  function haBars() { /* 짝이 비면 다음 칸은 '자산 추가' */
    var l = $('rows').querySelector('.dn .dnl'); if (!l) { return; }
    if (l.querySelectorAll('.rowB').length % 2 && !l.querySelector('.addR')) { var a = el('button', 'row addR'); a.type = 'button'; a.setAttribute('aria-label', '자산 추가'); a.appendChild(el('span', '', '+')); a.onclick = function () { if (!swiped() && !stale && D && !D.__cache) { openMg(); } }; l.appendChild(a); }
  }
  function haGoal() { /* 목표 선이나 점을 누르면: 닿는 날로 가고, 남은 돈과 퍼센트를 숫자 아래 줄에. 닿는 날이 없으면 그 자리에서 글만 */
    var T = HA.T, t = T.S.net >= T.gl ? null : T.hit !== null ? T.hit : T.far ? T.t1 : null, j = t === null ? HA.k : T.idx.filter(function (k) { return T.t[k] >= t - 1; })[0]; if (j === undefined) { j = T.idx[T.idx.length - 1]; }
    HA.aim = j; if (j === HA.k) { haSay(j); return; } haGo(j, 0); if (haR !== 'all') { haBack = haR; haRange('all', true); } /* 여기서 거기까지 가는 길이 한눈에 */
  }
  function haOnGoal(X, Y) { /* 손가락이 목표 점, 목표 글자, 목표 선 위인지. 기록 선과 가까우면 날짜로 봐요 */
    var h = HA, T = h.T; if (T.gl === null) { return false; } var y = haYv(T.gl), off = haMx() - h.x(h.m); if (y < 8 || Math.abs(Y - y) > 26) { return false; }
    if (h.hx !== null && Math.abs(X - h.hx) < 22) { return true; } if (X + off > h.W - 24 - tw(h.gt.textContent, 11) && Y < y + 6 && h.gt.getAttribute('visibility') !== 'hidden') { return true; }
    var t = Math.max(T.t0, Math.min(T.t1, h.m + (X - h.x(h.m)) / h.px)); return Math.abs(Y - y) < 14 && Math.abs(Y - haYv(tlY(T, t))) > 24;
  }
  function wroteText(d) { /* 기록 날짜와 다른 날 적었으면 언제 적은 금액인지(서버 22) */ var w = D.wrote && D.wrote[d]; return typeof w === 'string' && YMD.test(w) ? ' · ' + (w.slice(0, 7) === d.slice(0, 7) ? parts(w).d + '일' : dshort(w)) + '에 적음' : ''; }
  function haWhy() { openCharts('', '', HA && HA.k < HA.T.n0 ? HA.T.dates[HA.k] : ''); } /* 숫자든 바뀐 돈이든 누르면 그날의 통계 */
  function haGo(k, v) { var h = HA; if (haR === 'own' && !haIn(k)) { haRange(haPre); } h.k = k; h.show = !v; if (calm() || document.hidden || fdShut()) { h.m = h.T.t[k]; h.go = null; haRest(); return; } h.end = false; h.go = h.T.t[k]; h.v = v || 0; h.z = v ? 0.82 : 1; h.om = 6.283 / (0.36 + Math.min(0.34, Math.abs(h.go - h.m) * h.px / 1500)); haKick(); }
  function haKick() { if (HA && !HA.raf) { HA.ts = 0; HA.raf = requestAnimationFrame(haStep); } }
  function haStep(ts) {
    var h = HA; if (!h) { return; } h.raf = 0; if (mode !== 'home') { h.go = null; h.zm = null; return; } var d0 = Math.min(0.034, h.ts ? (ts - h.ts) / 1000 : 0.016), dt = d0 / 4; h.ts = ts;
    if (h.zm) { var z = h.zm; z.t = Math.min(1, z.t + d0 / 0.36); var e = 1 - Math.pow(1 - z.t, 3); h.pm = z.a * Math.pow(z.b / z.a, e); h.f = z.f + (z.g - z.f) * e; h.va = z.va + (z.vb - z.va) * e; if (z.t >= 1) { h.zm = null; } haDraw(); }
    else if (h.ez) { var kz = calm() ? 1 : 1 - Math.exp(-d0 / 0.05), pt = haPm('own'), a1 = haA0('own'); h.pm += (pt - h.pm) * kz; h.f += (1 - h.f) * kz; h.va += (a1 - h.va) * kz; if (Math.abs(pt - h.pm) < pt * 0.002 && 1 - h.f < 0.002 && Math.abs(a1 - h.va) * h.px < 0.3) { h.pm = pt; h.f = 1; h.va = a1; h.ez = false; } haDraw(); } /* 띠를 끄는 동안 그림이 바짝 따라와요 */
    if (h.go !== null) { for (var i = 0; i < 4; i++) { h.v += (-h.om * h.om * (h.m - h.go) - 2 * h.z * h.om * h.v) * dt; h.m += h.v * dt; } if (Math.abs(h.m - h.go) * h.px < 0.35 && Math.abs(h.v) * h.px < 8) { h.m = h.go; h.go = null; h.end = true; } }
    var q = haDom(), k0 = 1 - Math.exp(-d0 / 0.09); h.lo += (q.lo - h.lo) * k0; h.hi += (q.hi - h.hi) * k0; var set = Math.abs(q.hi - h.hi) < q.hi * 0.002 && Math.abs(q.lo - h.lo) < q.hi * 0.002;
    if (h.end && set && h.go === null && !h.g && !h.zm && !h.ez) { h.end = false; haRest(); return; }
    haPaint(false); if (h.go !== null || h.zm || h.ez || !set || h.end) { h.raf = requestAnimationFrame(haStep); }
  }
  function haRest() { /* 기록한 날에 서면 그 기록을 정식으로 다시 그려요(그날 있던 자산과 메모까지) */
    var h = HA, T = h.T, k = h.k, d = T.dates[k], i = -1; h.go = null; homeList().forEach(function (o, j) { if (o.date === d) { i = j; } }); haPaint(true);
    if (i < 0 && homeK !== homeList().length - 1) { var m = h.m; quietHome(-1); HA.m = m; HA.go = null; HA.end = false; HA.k = k; haPaint(true); return; } /* 앞날은 지금 있는 자산으로. 끝난 자산 줄은 빼요 */
    if (i >= 0 && i !== homeK) { quietHome(i); }
  }
  function haLast() { plReset(); plHome(); var T = HA.T; haGo(T.S.live ? T.ah[0] : T.last, 0); if (haBack) { var b = haBack; haBack = null; haRange(b, true); } }
  function haHint() { /* 처음 한 번만: 종이가 살짝 밀렸다 돌아와 끌 수 있다는 걸 보여요 */
    if (PL || FD.p > 0 || haHint.on || calm() || pref('asset.hSeen', '') === '1') { return; } haHint.on = true;
    setTimeout(function () { haHint.on = false; if (FD.p > 0 || fdMoving() || !HA || HA.go !== null || HA.g || mode !== 'home' || chartsOpen || popKind || document.hidden) { return; } prefSet('asset.hSeen', '1'); var h = HA; h.show = true; h.go = h.m; h.v = -560 / h.px; h.z = 0.7; h.om = 9; haKick(); }, 1200);
  }
  /* 저장한 뒤: 따로 뜨는 화면 없이 홈으로 와서 종이가 새 기록까지 밀리고, 큰 숫자가 구르고, 동전이 쌓여요. 되돌리기와 고치기는 아래에 남아요 */
  function haSaved(r) {
    if (!lastSave || !lastSave.fresh || (r.mismatch && r.mismatch.length) || !recList().some(function (o) { return o.date === r.date; })) { return; }
    var l = recList(), i = -1; l.forEach(function (o, j) { if (o.date === r.date) { i = j; } }); var p = l[i - 1], was = p ? sumBy(p.vals, p.date) : null, now = sumBy(l[i].vals, l[i].date);
    var tw0 = i === l.length - 1 ? towerBox(r.date, l[i].vals) : null, tt = tw0 && tw0.classList.contains('fresh') ? tw0.querySelector('.towT') : null; haSv = { date: r.date, D: D, last: lastSave, btns: [].slice.call($('btns').children), tow: tw0, won: tt ? [tt.children[0].textContent, tt.children[1] ? tt.children[1].textContent : ''] : null, note: $('msg') ? $('msg').textContent : '' };
    if (HA && p) { HA.m = ms(p.date); HA.go = null; HA.g = null; } showHome(r.date); swapIn('B'); if (was !== null && was !== now && !hid() && !calm()) { var n = $('hNv'), to = vF(now); stopRoll(n); n.textContent = vF(was); rollText(n, to, 700); }
  }
  function haOff() { /* 로그아웃하거나 로그인이 끊기면: 홈 위쪽의 순자산·그래프·읽어 주는 말까지 비우고 숨겨요. 다시 들어오면 haShow1이 새로 그려요 */
    var t = $('hTop'), n = $('hNv'), tw0 = $('hTl').querySelector('.tow'); stopRoll(n); if (HA && HA.raf) { cancelAnimationFrame(HA.raf); } HA = null; haSv = null; LED = null; if (tw0) { tw0.remove(); } $('app').classList.remove('haSv', 'led');
    n.textContent = ''; $('hWhy').textContent = ''; $('hWhy').removeAttribute('aria-label'); $('hNb').removeAttribute('aria-label'); haWipe(); if (stBand) { stBand.wipe(); } if (haR === 'own') { haR = haPre; } haOwn = null; $('hSp').removeAttribute('aria-valuetext'); t.hidden = true;
  }
  function haSvShow(o) { /* 다른 날로 가거나 새 값을 받으면 끝나요 */
    var old = $('hTl').querySelector('.tow'); if (haSv && (haSv.date !== o.date || haSv.D !== D)) { haSv = null; } $('app').classList.toggle('haSv', !!haSv); if (!haSv) { if (old) { old.remove(); } return; }
    lastSave = haSv.last; if (haSv.tow && old !== haSv.tow) { if (old) { old.remove(); } $('hTl').appendChild(haSv.tow); } var b = $('btns'); b.textContent = ''; haSv.btns.forEach(function (n) { b.appendChild(n); }); var ok = $('againBtn'); if (ok) { ok.textContent = '확인'; ok.onclick = function () { haSv = null; showHome(o.date); }; } say(haSv.note);
  }
  (function () {
    var a = $('app'), t = el('div', 'hT'), btn = function (c, id, fn) { var b = el('button', c, ''); b.type = 'button'; b.id = id; b.onclick = function () { if (!swiped()) { fn(); } }; return b; }; t.id = 'hTop'; t.hidden = true;
    t.appendChild(ntMake(el('div', 'hNt'))); var nb = btn('hN', 'hNb', function () { if (!ntFlip()) { haWhy(); } }); var v = el('b', 'hNv', ''); v.id = 'hNv'; nb.appendChild(v); t.appendChild(nb);
    var tl = el('div', 'hTl'), nw = el('button', 'hPl', ''), pr = btn('hPl', 'hPer', function () { haRange({ 1: '3', 3: 'all', all: '1' }[haR]); }); tl.id = 'hTl';
    /* 홈에 늘 있는 단추는 날짜·통계·금액 가리기·메뉴·기간뿐 */
    nw.type = 'button'; nw.id = 'hNow'; nw.setAttribute('aria-label', '오늘로'); nw.onclick = function () { buzz(6); haLast(); }; nw.hidden = true; nw.appendChild(el('span', '', '오늘')); pr.appendChild(el('span', '', '')); tl.appendChild(curMake('hCur')); tl.appendChild(pr); t.appendChild(tl);
    t.appendChild(btn('hCe', 'hWhy', haWhy)); var fd = btn('hFd', 'hFold', fdTap), fs = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true' }, fd); sv('path', { d: 'M6,9l6,6l6,-6' }, fs); fd.setAttribute('aria-label', '그래프'); fd.setAttribute('aria-controls', 'hSp'); var rt = el('div', 'hRt'); rt.appendChild(nw); rt.appendChild(fd); t.appendChild(rt);
    var sp = el('div', 'hSp'); sp.id = 'hSp'; sp.tabIndex = 0; sp.setAttribute('role', 'slider'); sp.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key]; if (!d || !HA) { return; } e.preventDefault(); e.stopPropagation(); var x = HA.T.idx, j = x.indexOf(HA.k); haGo(x[Math.max(0, Math.min(x.length - 1, j + d))], 0); }); t.appendChild(sp);
    var hs = el('div', ''), bd = el('div', 'hBd'), cp = el('div', 'hCap'), cm = el('b', 'hCm'); hs.id = 'hSv'; bd.id = 'hBd'; cp.id = 'hCap'; sp.appendChild(hs); sp.appendChild(bd); cm.appendChild(el('span', '')); cm.appendChild(el('small', '')); cp.appendChild(el('span', '')); cp.appendChild(cm); cp.appendChild(el('span', ''));
    haBand = bandMake(bd, { id: 'hB', data: function () { if (!HA) { return null; } var T = HA.T; return { t0: T.t0, t1: T.t1, now: T.S.t, p: T.idx.map(function (k) { return [T.t[k], T.net[k]]; }) }; }, win: function () { return haR === 'own' && haOwn ? haOwn : haView(); }, put: haSet,
      shift: function (dt, how) { /* 1년·3년으로 보는 중에는 가운데를 끌면 날짜가 움직여요 */ if (!HA || haR === 'own') { return false; } if (haR === 'all') { return true; } if (how === 'end') { HA.g = null; HA.bm = null; haGo(haStop(HA.T, HA.m), 0); return true; } if (how === 'tap') { haGo(haStop(HA.T, HA.m + dt), 0); return true; } if (typeof HA.bm !== 'number') { HA.bm = HA.m; HA.go = null; HA.g = true; } HA.m = Math.max(HA.T.t0, Math.min(HA.T.t1, HA.bm + dt)); haKick(); return true; } });
    bd.appendChild(cp); bd.addEventListener('pointerdown', function (e) { e.stopPropagation(); });
    a.insertBefore(t, $('rows')); haRPaint();
    /* 홈 아무 데나 옆으로 끌면 날짜가 움직여요. 위아래 움직임과 톡 누르기·꾹 누르기는 그대로. 그래프에서 두 손가락을 벌리면 기간이 바뀌어요 */
    var st = null, pin = null, dir = function () { return HA.f > 0.5 ? -1 : 1; }, on = function (e) { return mode === 'home' && !stale && !busy && HA && !holdD && (t.contains(e.target) || $('rows').contains(e.target)); };
    a.addEventListener('pointerdown', function (e) {
      if (st && !e.isPrimary && HA && !PL && !holdD && FD.p === 0 && sp.contains(e.target)) { pin = { a: { id: st.id, x: st.lx, y: st.ly }, b: { id: e.pointerId, x: e.clientX, y: e.clientY }, w: haView() }; pin.d = Math.max(24, Math.hypot(pin.a.x - pin.b.x, pin.a.y - pin.b.y)); st = null; HA.g = true; HA.go = null; HA.zm = null; swAt = Date.now(); return; }
      if (pin) { return; } st = null; if (fdDown(e)) { return; } if (!on(e) || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; } var run = HA.go !== null && sp.contains(e.target); if (run) { HA.go = null; } st = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, bx: e.clientX, m: HA.m, on: run, v: [[e.timeStamp, e.clientX]], sp: sp.contains(e.target) }; if (run) { HA.g = true; } });
    window.addEventListener('pointermove', function (e) {
      if (fdMove(e)) { return; }
      if (pin && HA) { var q = e.pointerId === pin.a.id ? pin.a : e.pointerId === pin.b.id ? pin.b : null; if (!q) { return; } q.x = e.clientX; q.y = e.clientY; var T0 = HA.T, r0 = pin.d / Math.max(24, Math.hypot(pin.a.x - pin.b.x, pin.a.y - pin.b.y)), c0 = (pin.w[0] + pin.w[1]) / 2, h0 = Math.max(31 * futMs, (pin.w[1] - pin.w[0]) / 2 * r0); swAt = Date.now(); haSet(Math.max(T0.t0, c0 - h0), Math.min(T0.t1, c0 + h0), false); return; } /* 두 손가락: 벌리면 짧은 기간, 오므리면 긴 기간 */
      if (!st || e.pointerId !== st.id || !HA) { return; } st.lx = e.clientX; st.ly = e.clientY; if (holdD) { st = null; HA.g = null; return; } var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { fdGrab(e, st.y + (dy > 0 ? 10 : -10)); st = null; return; } if (Math.abs(dx) <= 10 || FD.p > 0) { return; } if (plOn()) { if (!st.sp) { st = null; return; } if (!st.pg) { st.pg = plDown(plData(), st.x); swAt = Date.now(); } if (st.pg && plMove(st.pg, e.clientX)) { plHomeSet(false); } return; } st.on = true; st.bx = st.x + (dx > 0 ? 10 : -10); HA.go = null; HA.g = true; st.m = HA.m; swAt = Date.now(); }
      st.v.push([e.timeStamp, e.clientX]); while (st.v.length > 2 && e.timeStamp - st.v[0][0] > 90) { st.v.shift(); }
      var lm = haLim(), m = st.m - dir() * (e.clientX - st.bx) / HA.px, c1 = Math.max(lm[0], Math.min(lm[1], m)), ov = (m - c1) * HA.px, w = HA.f > 0.5 ? 60 : HA.W; HA.m = c1 + (ov < 0 ? -1 : 1) * Math.abs(ov) * w * 0.55 / (w + 0.55 * Math.abs(ov)) / HA.px; haKick();
    });
    var end = function (e, cancel) {
      if (fdUp(e, cancel)) { return; }
      if (pin && (e.pointerId === pin.a.id || e.pointerId === pin.b.id)) { pin = null; swAt = Date.now(); if (HA) { HA.g = null; if (haR === 'own' && haOwn) { haSet(haOwn[0], haOwn[1], true); } } return; }
      if (!st || e.pointerId !== st.id) { return; } var q = st; st = null; if (!HA) { return; } HA.g = null; if (q.pg) { swAt = Date.now(); PS.go = ''; plHomeSet(); return; }
      if (q.on) { swAt = Date.now(); var f = q.v[0], dt = e.timeStamp - f[0], v = !cancel && dt > 8 && dt < 220 ? dir() * (e.clientX - f[1]) / dt * 1000 : 0, T = HA.T; haGo(haStop(T, Math.max(T.t0, Math.min(T.t1, HA.m - v * 0.499 / HA.px))), -v / HA.px); return; }
      if (q.sp && FD.p === 0 && !cancel && Math.abs(e.clientX - q.x) <= 10 && Math.abs(e.clientY - q.y) <= 10) { buzz(6); if (plOn()) { plTap(plData(), e.clientX); plHomeSet(); return; } var X = e.clientX - sp.getBoundingClientRect().left - haMx() + HA.x(HA.m), ev = null; if (haOnGoal(X, e.clientY - sp.getBoundingClientRect().top)) { haGoal(); return; } (HA.ev || []).forEach(function (o) { if (X > o.x0 - 14 && X < o.x1 + 14 && o.ev.length > 1) { ev = o.ev.filter(function (z) { return z.t > HA.m + 1; })[0] || o.ev[0]; } }); /* 모인 점은 누를 때마다 다음 일로 */
        haGo(ev ? HA.T.t.indexOf(ev.t) : haStop(HA.T, HA.m + (X - HA.x(HA.m)) / HA.px), 0); }
    };
    window.addEventListener('pointerup', function (e) { end(e, false); }); window.addEventListener('pointercancel', function (e) { end(e, true); });
    window.addEventListener('resize', function () { if (HA && mode === 'home') { haFit(); HA.pm = haPm(haR); haDraw(); haPaint(true); fdPaint(); } });
  })();
