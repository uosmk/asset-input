  /* ---------- 다음 버전 9: 홈화면 세 가지 방향 (미리보기에서만 고르기) ----------
     0 지금 · a 시간 줄(홈에서 끌면 그날의 모든 금액이 함께 바뀜) · b 기록장(홈이 곧 입력장) · c 돈 지도(칸 크기 = 금액).
     고른 값은 이 폰의 미리보기 칸에만 남아요. 저장·보안·셈은 모두 지금 것을 그대로 불러 써요 */
  var LOOKS = [['0', '지금'], ['a', '시간 줄'], ['b', '기록장'], ['c', '돈 지도']], lookV = (function () { var m = /[?&]h=([0abc])/.exec(location.search); if (m) { prefSet('asset.look', m[1]); return m[1]; } var p = pref('asset.look', 'a'); return /^[0abc]$/.test(p) ? p : 'a'; })();
  function lookFold() { return lookV !== 'b' || window.innerHeight < 700; }
  function lookNow() { return lookV; }
  function dueIdx() { if (!D) { return -1; } var pk = nextPick(), o = pk < 0 ? null : D.options[pk]; return o && !o.recorded && o.date <= D.today ? pk : -1; }
  function lookSet(v) { if (v === lookV) { return; } if (mode === 'edit' && edited && DRAFT.can()) { DRAFT.flush(); } lookV = v; prefSet('asset.look', v); buzz(8); HA = null; edited = false; cur = null; pickPaint(); balFold = lookFold(); paintFold(); init(D); }
  function pickPaint() {
    var a = $('app'); a.setAttribute('data-look', lookV); if (!/[?&]pick/.test(location.search)) { return; } var p = $('pvPick');
    if (!p) { p = el('div', 'pvP'); p.id = 'pvPick'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', '미리보기 홈화면 고르기'); LOOKS.forEach(function (l) { var b = el('button', '', l[1]); b.type = 'button'; b.dataset.h = l[0]; b.onclick = function () { lookSet(l[0]); }; p.appendChild(b); }); a.insertBefore(p, a.firstChild); }
    [].forEach.call(p.children, function (b) { b.setAttribute('aria-pressed', b.dataset.h === lookV ? 'true' : 'false'); });
  }
  function lookBefore(k) { /* 기록장: 기록하는 날에는 홈이 곧 그날 장 */
    if (lookV !== 'b' || ledSkip || (k !== undefined && k !== -1)) { return false; } var i = dueIdx(); if (i < 0) { return false; } ledHome = true; openDate(i, null); ledHome = false; livePull(); return true;
  }
  function lookAfter(o, list) { /* 홈화면이 다 그려진 뒤 방향에 맞게 */
    var w = $('rows').querySelector('.dn:not(.away)'); if (!w) { return; } if (lookV !== 'a') { $('hTop').hidden = lookV !== 'c'; }
    if (lookV === 'a') { w.classList.add('hA'); haShow(o); haSvShow(o); } else if (lookV === 'b') { w.classList.add('hB'); ledPage(w, o, list); } else if (lookV === 'c') { w.classList.add('hC'); var sm = recSum(o.vals, o.date), pr = list[homeK - 1]; $('hNv').textContent = hF(sm.net); $('hNow').hidden = true; mapShow(w, o, list); }
  }

  /* ----- a 시간 줄 -----
     한 화면에서 세 가지에 답해요: 지금 얼마(큰 숫자) · 무엇이 바꿨나(왼쪽 칸과 자산마다 막대) · 이대로면(오른쪽 칸과 점선)
     - 1년·3년: 종이를 끌면 손잡이는 제자리, 종이가 1:1로 따라와요. 전체: 종이는 그대로, 손잡이가 손가락을 1:1로 따라가요
     - 앞날은 매달 넣는 돈만 더한 예상이라 끝자리까지 보이지 않고 '약 3,460만'처럼 적어요
     HA: T 자료 · m 손잡이의 시각 · k 가장 가까운 날 · pm 한 달의 폭 · f 전체로 본 정도(0~1) */
  var HA = null, HA_X = 0.62, HA_B = 28, haDrawn = false, haG = (/[?&]g=([bc])/.exec(location.search) || [])[1] || 'a', haFold = null, haSv = null, haBack = null, haR = (function () { var r = pref('asset.hR', '1'); return /^(1|3|all)$/.test(r) ? r : '1'; })();
  function haEnd(T) { var t = Math.max(T.hit0 === null ? 0 : T.hit0, nth1(T.S.t, 24)); return T.ah.filter(function (k) { return T.t[k] <= Math.min(nth1(T.S.t, 60), t + 190 * futMs); }); }
  function haVals(T, k) { /* 그날의 자산별 금액. 앞날은 매달 넣는 돈만 더한 예상 */
    if (k < T.n0) { var r = recList().filter(function (o) { return o.date === T.dates[k]; })[0]; return r ? r.vals : null; }
    var b = homeList().pop(), a = new Date(T.S.t), z = new Date(T.t[k]), m = (z.getUTCFullYear() - a.getUTCFullYear()) * 12 + z.getUTCMonth() - a.getUTCMonth();
    return b.vals.map(function (v, i) { var q = D.assets[i]; if (num(v) === null || !q) { return v; } if (!active(q, D.today)) { return null; } var n = m; if (q.end && YMD.test(q.end) && q.end < T.dates[k]) { var e = new Date(ms(q.end)); n = Math.max(0, (e.getUTCFullYear() - a.getUTCFullYear()) * 12 + e.getUTCMonth() - a.getUTCMonth()); } return v + monAt(q, D.today) * n; });
  }
  function haTwo() { return true; }
  /* 자산 목록은 두 칸. 열 개(5·5)가 꽉 차는 크기가 기본이고, 열 개까지는 몇 개든 줄 높이와 글자가 같아요. 열한 개부터는 같은 자리에 6·6, 7·7로 줄여요.
     한 줄이 36px 아래로 내려가면 두 줄 글자가 겹쳐요. 그 뒤부터는 줄을 더 줄이지 않고 목록만 위아래로 넘겨요 */
  var HA_ROW = 36;
  function haFit() {
    var r = $('rows'), sp = $('hSp'), l = r.querySelector('.dn:not(.away) .dnl'), tot = r.clientHeight + sp.clientHeight, n = l ? l.querySelectorAll('.rowB').length : 0; if (!n || !r.clientHeight) { return; }
    var ex = 0; [].forEach.call(l.parentNode.children, function (c) { if (c !== l && !c.classList.contains('dsp')) { ex += c.offsetHeight + 16; } });
    if (!haFold || Math.abs(haFold.tot - tot) > 3 && !(HA && HA.g)) {
      var av = tot - 12 - ex, R = Math.max(40, Math.min(60, Math.floor(av * 0.6 / 5))), ch = Math.max(96, av - R * 5 - 1); haFold = { tot: tot, L: Math.max(120, Math.min(R * 5, av - ch)) }; sp.style.setProperty('height', ch + 'px');
    }
    var h = Math.max(HA_ROW, Math.floor(haFold.L / Math.max(5, Math.ceil(n / 2)) * 10) / 10); l.style.setProperty('--rh', h + 'px'); l.classList.toggle('m2', h < 46); l.classList.toggle('m3', h < 40); l.classList.toggle('long', h * Math.ceil(n / 2) > haFold.L + 1);
  }
  function haRefit() { /* 아래 버튼이나 알림 줄이 늦게 자리 잡으면 한 번 더 */
    var was = haFold && haFold.tot; if (!HA || HA.g || HA.go !== null || mode !== 'home' || lookV !== 'a') { return; } haFit(); if (haFold && haFold.tot !== was) { fitList(); haDraw(); haPaint(true); }
  }
  function haShow(o) {
    var h = $('hTop'); h.hidden = false; if (!trend || futLast() < 0) { HA = null; $('hSp').textContent = ''; var s0 = recSum(o.vals, o.date); $('hNv').textContent = hF(s0.net); $('hWhy').hidden = $('hAim').hidden = $('hPer').hidden = $('hNow').hidden = true; return; }
    $('hWhy').hidden = $('hAim').hidden = $('hPer').hidden = false; haBars(); haFit(); requestAnimationFrame(haRefit);
    futReset(); var T = tlData(), A = haEnd(T), old = HA, k = -1; T.ah = A; T.idx = T.rec.concat(A); T.t1 = T.t[T.idx[T.idx.length - 1]]; if (T.gl !== null && T.hit !== null && T.hit > T.t1) { T.far = T.hit; T.hit = null; }
    T.idx.forEach(function (i) { if (T.dates[i] === o.date) { k = i; } }); if (k < 0) { k = T.last; }
    HA = { T: T, m: old ? old.m : T.t[k], k: k, go: null, v: 0, raf: old ? old.raf : 0, g: old ? old.g : null, lo: old ? old.lo : undefined, hi: old ? old.hi : undefined, rv: old ? old.rv : undefined, rt: old ? old.rt : 0, f: old ? old.f : haR === 'all' ? 1 : 0, zm: null }; HA.pm = old && old.pm ? old.pm : haPm(haR); if (!old || !old.zm) { HA.pm = haPm(haR); HA.f = haR === 'all' ? 1 : 0; } haDraw();
    if (old && old.m !== T.t[k] && !HA.g) { haGo(k, 0); } else { HA.m = HA.g ? HA.m : T.t[k]; haPaint(true); } haHint(); if (!haDrawn && !calm() && !document.hidden) { haDrawn = true; HA.rv = 0; haPaint(true); haKick(); }
  }
  function haW() { return Math.max(240, $('hSp').clientWidth); }
  function haPm(r) { var T = HA.T, W = haW(), all = (W - 48) / Math.max(6, (T.t1 - T.t0) / futMs / MON); return r === 'all' ? all : Math.max(all, W * HA_X / (r === '3' ? 37 : 13)); }
  function haRange(r, keep) { /* 보던 날은 그대로 두고 종이만 넓히고 좁혀요 */
    haR = r; if (!keep) { haBack = null; prefSet('asset.hR', r); } haRPaint(); if (!HA) { return; } buzz(6); var a = HA.pm, f = HA.f, b = haPm(r), g = r === 'all' ? 1 : 0; if (calm() || document.hidden) { HA.pm = b; HA.f = g; haDraw(); haPaint(true); return; } HA.zm = { a: a, b: b, f: f, g: g, t: 0 }; haKick();
  }
  function haRPaint() { var b = $('hPer'), t = { 1: '1년', 3: '3년', all: '전체' }[haR]; b.lastChild.textContent = t; b.dataset.span = haR; b.setAttribute('aria-label', '보는 기간 ' + t + '. 누르면 다음 기간'); $('hSp').setAttribute('aria-label', '날짜 손잡이. 옆으로 끌면 지난 기록과 앞날'); }
  function haDraw() { /* 선과 면은 한 번 그려 두고, 끌고 넓힐 때는 자리와 배율만 바꿔요(가로 100 = 한 달, 세로 1 = 만원) */
    var p = $('hSp'), T = HA.T, W = haW(), H = Math.max(96, p.clientHeight), base = H - HA_B, px = HA.pm / (MON * futMs), x = function (t) { return (t - T.t0) * px; }, ux = function (t) { return (t - T.t0) / (MON * futMs) * 100; }; p.textContent = '';
    var s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' }, p), df = sv('defs', {}, s), G = function (id, x2, y2, st, c) { var g = sv('linearGradient', { id: id, x1: 0, y1: 0, x2: x2, y2: y2 }, df); st.forEach(function (q) { sv('stop', { offset: q[0], 'class': c, 'stop-opacity': q[1] }, g); }); return 'url(#' + id + ')'; };
    var clip = function (id) { return sv('rect', { x: 0, y: 0, width: W, height: H }, sv('clipPath', { id: id }, df)); }; HA.cl = clip('haCL'); HA.cr = clip('haCR'); sv('rect', { x: 0, y: 0, width: W, height: base }, sv('clipPath', { id: 'haCB' }, df));
    var fade = G('haM1', 0, 1, [[0, 1], [0.35, 0.8], [1, 0]], 'haWh'); sv('rect', { x: 0, y: 0, width: W, height: base, fill: fade }, sv('mask', { id: 'haMk', maskUnits: 'userSpaceOnUse', x: 0, y: 0, width: W, height: base }, df));
    var P = function (a, f) { return a.map(function (k) { return [ux(T.t[k]), f(k) / 1e4]; }); }, net = function (k) { return T.net[k]; }, recs = T.S.live ? T.rec.concat(T.ah[0]) : T.rec, pn = P(recs, net), e = pn[pn.length - 1], fu = [e].concat(P(T.ah, net)), up = [e].concat(P(T.ah, function (k) { return T.hi[k]; })), dn = P(T.ah, function (k) { return T.lo[k]; }).reverse();
    var mv = HA.mv = [], grp = function (par, at) { var g = sv('g', at || {}, par); mv.push(g); return g; }, line = function (g, d, c) { return sv('path', { d: d, 'class': c, 'vector-effect': 'non-scaling-stroke' }, g); }, area = function (q) { return smooth(q) + 'L' + q[q.length - 1][0] + ',0L' + q[0][0] + ',0Z'; };
    var pap = function () { var g = sv('g', { 'class': 'haP' }, s); HA.px0.push(g); return g; }; HA.px0 = []; var txt = function (q, tx, ax, ay, an, c) { var n = sv('text', { x: ax.toFixed(1), y: ay.toFixed(1), 'text-anchor': an, 'class': c }, q); n.textContent = tx; return n; };
    var ru = pap(), body = sv('g', { 'clip-path': 'url(#haCB)' }, s), L = sv('g', { 'clip-path': 'url(#haCL)' }, body), R = sv('g', { 'clip-path': 'url(#haCR)', 'class': 'haDim' }, body), bnd = grp(body); body.insertBefore(bnd, L);
    if (T.ah.length) { sv('path', { d: 'M' + up.concat(dn).map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L') + 'Z', 'class': 'haB' }, bnd); }
    var btcOf = function (k) { var v = haVals(T, k), q = 0; if (v) { D.assets.forEach(function (a, i) { if (isBtc(a) && num(v[i]) !== null) { q += selfPart(a, num(v[i]), T.dates[k]); } }); } return q; };
    [L, R].forEach(function (q, i) {
      var m = sv('g', { mask: 'url(#haMk)' }, q), ga = grp(m), gl = grp(q);
      if (haG === 'c') { recs.forEach(function (k) { line(gl, 'M' + ux(T.t[k]) + ',0V' + T.net[k] / 1e4, 'haC').style.setProperty('stroke-width', Math.max(2, Math.min(14, HA.pm * 0.56)) + 'px'); }); T.ah.forEach(function (k) { if (!T.nm[k]) { line(gl, 'M' + ux(T.t[k]) + ',0V' + T.net[k] / 1e4, 'haC est').style.setProperty('stroke-width', Math.max(2, Math.min(14, HA.pm * 0.56)) + 'px'); } }); return; }
      if (haG === 'b') { var rest = P(recs, function (k) { return T.net[k] - btcOf(k); }), re = rest[rest.length - 1], fr = [re].concat(P(T.ah, function (k) { return T.net[k] - T.S.btc; })); sv('path', { d: area(rest), 'class': 'haA k1' }, ga); sv('path', { d: smooth(pn) + smooth(rest.slice().reverse()).replace(/^M/, 'L') + 'Z', 'class': 'haA k2' }, gl); sv('path', { d: area(fr), 'class': 'haA k3' }, ga); line(gl, smooth(rest), 'haL k1'); line(gl, smooth(pn), 'haL k2'); line(gl, smooth(fu), 'haL est'); return; }
      sv('path', { d: area(pn), 'class': 'haA' }, ga); if (!i) { line(gl, smooth(pn), 'haL glow'); } line(gl, smooth(pn), 'haL'); line(gl, smooth(fu), 'haL est');
    });
    /* 자: 달마다 짧은 금, 이름 있는 달은 긴 금 */
    var st = [1, 3, 6, 12, 24, 60].filter(function (n) { return n * HA.pm >= 44; })[0] || 120, a = new Date(T.t0), n = a.getUTCFullYear() * 12 + a.getUTCMonth() + (a.getUTCDate() > 1 ? 1 : 0), z = new Date(T.t1), end = z.getUTCFullYear() * 12 + z.getUTCMonth(), d1 = '', d2 = '';
    for (; n <= end; n++) { var tx0 = x(Date.UTC(Math.floor(n / 12), n % 12, 1)); if (n % st) { if (HA.pm > 5) { d1 += 'M' + tx0.toFixed(1) + ',' + (base + 3) + 'v3'; } } else { d2 += 'M' + tx0.toFixed(1) + ',' + (base + 3) + 'v6'; txt(ru, n % 12 ? n % 12 + 1 + '월' : Math.floor(n / 12) % 100 + '년', tx0, H - 3, 'middle', 'tick' + (n % 12 ? '' : ' yr')); } }
    sv('path', { d: d1, 'class': 'haR' }, ru); sv('path', { d: d2, 'class': 'haR on' }, ru);
    HA.gl = T.gl === null ? null : sv('line', { x1: 0, x2: W, y1: 0, y2: 0, 'class': 'haG' }, s); var g = pap(); haEvs(g, T, x, base, txt); HA.now = sv('g', { 'class': 'haO' }, g); sv('circle', { r: 4 }, HA.now); HA.nt = txt(HA.now, '오늘', 0, 19, 'middle', 'haT halo');
    HA.hx = null; HA.ht = null; if (T.gl !== null && T.hit !== null && T.hit > T.S.t) { HA.hx = x(T.hit); HA.hg = sv('g', {}, g); sv('circle', { r: 9, 'class': 'haH2' }, HA.hg); sv('circle', { r: 4.5, 'class': 'haH' }, HA.hg); HA.ht = txt(HA.hg, futYm(T.hit) + '쯤', 0, -14, 'middle', 'haT halo'); HA.hw = tw(HA.ht.textContent, 12) / 2; }
    var eg = G('haF', 1, 0, [[0, 1], [0.08, 0], [0.92, 0], [1, 1]], 'haS'); HA.ed = sv('rect', { x: 0, y: 0, width: W, height: base, fill: eg }, s); HA.gt = T.gl === null ? null : txt(s, '목표 ' + vH(T.gl), 16, 0, 'start', 'haT halo');
    var mk = HA.mk = sv('g', {}, s), mg = G('haM2', 0, 1, [[0, 0], [0.4, 0.5], [1, 0.5]], 'haK2'); sv('rect', { x: -0.75, y: 4, width: 1.5, height: base - 4, fill: mg }, mk); HA.dg = sv('g', { 'class': 'haD' }, mk); sv('circle', { r: 14, 'class': 'haD2' }, HA.dg); sv('circle', { r: 7 }, HA.dg);
    var h = sv('g', { 'class': 'haK', transform: 'translate(0 ' + base + ')' }, mk); sv('rect', { x: -20, y: -11, width: 40, height: 22, rx: 11 }, h); HA.ar = [sv('path', { d: 'M-7,-4l-4,4l4,4' }, h), sv('path', { d: 'M7,-4l4,4l-4,4' }, h)]; /* 손잡이: 양쪽 화살이 끌 수 있다는 표시. 끝에 닿으면 그쪽이 흐려져요 */
    HA.tx = txt(s, '', 0, 0, 'middle', 'haV halo'); HA.x = x; HA.W = W; HA.base = base; HA.px = px; HA.at = p.clientWidth + 'x' + p.clientHeight; if (HA.hi === undefined) { var q = haDom(); HA.lo = q.lo; HA.hi = q.hi; }
  }
  function haDom() { /* 보이는 곳에 맞는 위아래 눈금. 끄는 동안 천천히 따라가서 선이 늘 화면을 채워요 */
    var h = HA, T = h.T, m = Math.max(T.t0, Math.min(T.t1, h.m)), mx = haMx(), a = Math.max(T.t0, m - mx / h.px), b = Math.min(T.t1, m + (h.W - mx) / h.px), hi = Math.max(tlY(T, a), tlY(T, b)), lo = Math.min(tlY(T, a), tlY(T, b)); T.idx.forEach(function (k) { if (T.t[k] >= a && T.t[k] <= b) { hi = Math.max(hi, T.net[k]); lo = Math.min(lo, T.net[k]); } });
    if (T.gl !== null && T.gl > hi) { hi += (T.gl - hi) * Math.max(0, Math.min(1, (1.42 - T.gl / hi) / 0.14)); } var g = Math.max(hi - lo, hi * 0.25, 1), l = haG === 'c' ? 0 : Math.max(0, lo - g * 0.45); return { lo: l, hi: hi + (hi - l) * 0.04 };
  }
  function haYv(v) { var h = HA; return 30 + (1 - (v - h.lo) / (h.hi - h.lo)) * (h.base - 40); }
  /* 앞날의 일(만기·전역·기념일): 예상 선 위의 작은 점. 붙어 있는 일은 점 하나로 모으고 이름은 가까운 것 하나만 적어요. 손잡이가 그날에 닿으면 손잡이 위에 이름이 나와요 */
  var haEk = (/[?&]e=([abc])/.exec(location.search) || [])[1] || 'a';
  function haEvs(g, T, x, base, txt) {
    var L = []; T.evs.filter(function (e) { return e.t <= T.t1; }).forEach(function (e) { var q = L[L.length - 1], X = x(e.t); if (q && X - q.x1 < (haEk === 'c' ? 26 : 9)) { q.x1 = X; q.ev.push(e); } else { L.push({ x0: X, x1: X, ev: [e] }); } });
    HA.ev = L.map(function (q) { var o = sv('g', {}, g), c = (q.x0 + q.x1) / 2, n = q.ev.length, r = haEk === 'c' && n > 1 ? 9 : 4.5; q.x = c; q.v = 0; q.ev.forEach(function (e) { q.v += T.net[T.t.indexOf(e.t)] / n; });
      if (haEk === 'b') { q.ev.forEach(function (e) { sv('path', { d: 'M' + x(e.t).toFixed(1) + ',' + (base - 1) + 'v-9', 'class': 'haEb' }, o); }); } else { sv('circle', { r: r, 'class': 'haE' + (r > 5 ? ' on' : '') }, o); if (r > 5) { txt(o, String(n), 0, 4, 'middle', 'haEn'); } }
      q.g = o; return q; });
    var all = T.evs.filter(function (e) { return e.t <= T.t1; }); HA.et = null; if (all.length) { var nm = all[0].n + (all.length > 1 ? ' 외 ' + (all.length - 1) : ''); HA.et = txt(g, nm, 0, 0, 'start', 'haT halo'); HA.ew = tw(nm, 11); HA.e0 = x(all[0].t); HA.e1 = x(all[all.length - 1].t); }
  }
  function haEvPaint(off, mx, tb) { /* tb: 손잡이 글자가 점 아래에 있으면 그 아래 끝 */
    var h = HA, T = h.T; if (!h.ev || !h.ev.length) { return; } var y0 = 0; h.ev.forEach(function (q, i) { var y = haEk === 'b' ? 0 : haYv(q.v); if (haEk !== 'b') { q.g.setAttribute('transform', 'translate(' + q.x.toFixed(1) + ' ' + y.toFixed(1) + ')'); } if (!i) { y0 = y; } q.g.setAttribute('visibility', haEk !== 'b' && Math.abs(q.x + off - mx) < 10 ? 'hidden' : 'inherit'); });
    var L = h.e0 + off, y = haEk === 'b' ? h.base - 16 : y0 + 21, x = Math.min(L - 4, h.W - (h.f > 0.5 ? 6 : 28) - h.ew); if (haEk !== 'b' && tb && x < tb.r + 1 && y - 10 < tb.b) { x = tb.r + 1; }
    var near = mx > L - 14 && mx < h.e1 + off + 14; h.et.setAttribute('x', (x - off).toFixed(1)); h.et.setAttribute('y', Math.min(y, h.base - 6).toFixed(1)); h.et.setAttribute('visibility', near || h.m > T.evs[T.evs.length - 1].t || L > h.W - 20 ? 'hidden' : 'inherit');
  }
  function haStop(T, t) { /* 설 날: 가장 가까운 달. 바로 곁에 만기나 전역 같은 날이 있으면 그날에 서요 */
    var k = tlNear(T, t), b = k; if (T.nm[k] || k < T.n0) { return k; } T.ah.forEach(function (j) { if (T.nm[j] && Math.abs(T.t[j] - T.t[k]) * HA.px < 5 && (b === k || Math.abs(T.t[j] - t) < Math.abs(T.t[b] - t))) { b = j; } }); return b;
  }
  function haMx() { var h = HA, xm = h.x(h.m); return (1 - h.f) * h.W * HA_X + h.f * (24 + xm); }
  function haPaint(rest) {
    var h = HA, T = h.T, mx = haMx(), off = mx - h.x(h.m), cv = tlY(T, Math.max(T.t0, Math.min(T.t1, h.m))), rv = h.rv === undefined ? 1 : h.rv; if (rest || calm()) { var q = haDom(); h.lo = q.lo; h.hi = q.hi; }
    var dy = haYv(cv), my = -(h.base - 40) / (h.hi - h.lo) * 1e4, mt = 'matrix(' + h.pm / 100 + ' 0 0 ' + my + ' ' + off.toFixed(2) + ' ' + haYv(0).toFixed(2) + ')', now = Math.abs(h.m - T.S.t) < 1, est = h.m > T.t[T.last] + 1 && !now; h.mv.forEach(function (g) { g.setAttribute('transform', mt); }); h.px0.forEach(function (g) { g.setAttribute('transform', 'translate(' + off.toFixed(2) + ' 0)'); });
    h.cl.setAttribute('width', Math.max(0, mx * rv).toFixed(2)); h.cr.setAttribute('x', mx.toFixed(2)); h.cr.setAttribute('width', Math.max(0, (h.W - mx) * rv).toFixed(2)); h.mk.setAttribute('transform', 'translate(' + mx.toFixed(2) + ' 0)'); h.dg.setAttribute('transform', 'translate(0 ' + dy.toFixed(2) + ')'); h.dg.setAttribute('class', 'haD' + (est ? ' est' : ''));
    var gy = h.gl ? haYv(T.gl) : -99; if (h.gl) { h.gl.setAttribute('transform', 'translate(0 ' + gy.toFixed(2) + ')'); h.gt.setAttribute('y', (gy - 9).toFixed(1)); } if (h.hg) { h.hg.setAttribute('transform', 'translate(' + h.hx.toFixed(1) + ' ' + gy.toFixed(1) + ')'); h.hg.setAttribute('visibility', gy < 14 ? 'hidden' : 'inherit'); h.ht.setAttribute('visibility', gy < 14 || Math.abs(h.hx + off - mx) < 56 ? 'hidden' : 'inherit'); var ex = h.W - h.hx - off; h.ht.setAttribute('x', ex > -12 ? Math.min(0, ex - h.hw - (h.f > .5 ? 4 : 30)).toFixed(1) : 0); }
    h.ed.setAttribute('opacity', (1 - h.f).toFixed(2)); if (h.gt) { h.gt.setAttribute('visibility', gy < 22 || h.hx !== null && h.hx + off < 150 && h.hx + off > -40 ? 'hidden' : 'visible'); } h.now.setAttribute('transform', 'translate(' + h.x(T.S.t).toFixed(1) + ' ' + haYv(T.S.net).toFixed(1) + ')'); h.now.setAttribute('visibility', Math.abs(h.x(h.m) - h.x(T.S.t)) < 30 ? 'hidden' : 'visible');
    h.ar[0].setAttribute('opacity', h.m <= T.t0 + 1 ? 0.3 : 1); h.ar[1].setAttribute('opacity', h.m >= T.t1 - 1 ? 0.3 : 1);
    var k = h.go !== null && h.show ? h.k : tlNear(T, h.m), last = T.S.live ? T.ah[0] : T.last, tx = k === last ? '오늘' : (k >= T.n0 ? '약 ' : '') + vH(T.net[k]), w = tw(tx, 14) / 2 + 6, ty = dy - 18; if (T.nm[k] && k !== last) { tx = T.nm[k]; w = tw(tx, 14) / 2 + 6; } if (k === T.last && !T.S.live && T.dates[k] !== D.today) { tx = '지난 기록'; w = tw(tx, 14) / 2 + 6; }
    if (gy > 0 && ty - 12 < gy && ty + 3 > gy - 20) { ty = dy + 32 < h.base - 14 ? dy + 32 : ty; } if (ty < 12) { ty = dy + 32; } h.tx.textContent = tx; h.tx.setAttribute('x', Math.max(w + 2, Math.min(h.W - w - 2, mx)).toFixed(1)); h.tx.setAttribute('y', ty.toFixed(1)); var nx = h.x(T.S.t) + off, ny = haYv(T.S.net) + 19; h.nt.setAttribute('visibility', Math.abs(nx - mx) < w + 14 && Math.abs(ny - ty) < 18 ? 'hidden' : 'inherit'); haEvPaint(off, mx, ty > dy ? { b: ty + 4, r: mx + w } : null); /* 금액이 점을 따라다녀요. 목표선과 부딪치면 점 아래로 */
    if (!rest && h.said !== undefined) { var bg = est ? '약 ' + vH(cv) : vF(Math.round(cv / 1e4) * 1e4); if (h.said !== k || h.moved) { $('hNv').textContent = bg; } h.moved = true; } /* 끄는 동안 큰 숫자가 선을 따라 흘러요. 서면 그날 기록의 값 그대로 */
    if (!rest && k === h.k && h.said === k) { return; } if (h.g && h.said !== undefined && k !== h.said) { buzz(3); } h.k = k; h.said = k; var keep = !rest && $('hNv').textContent; haSay(k); if (keep) { $('hNv').textContent = keep; }
  }
  function haCell(id, a, b, c, say) { var n = $(id); n.textContent = ''; var t = el('span', 'hC1', a + ' '); t.appendChild(el('b', '', b)); n.appendChild(t); n.appendChild(el('span', 'hC2', c)); n.setAttribute('aria-label', a + ' ' + b + (c ? ', ' + c : '') + '. ' + say); }
  function haSay(k) { /* 제목·큰 숫자·두 칸·자산 줄을 그날 것으로. 줄은 새로 만들지 않고 글자만 바꿔요 */
    var h = HA, T = h.T, ah = k >= T.n0, now = ah && T.S.live && T.t[k] === T.S.t, est = ah && !now, lastI = T.S.live ? T.ah[0] : T.last, p = parts(T.dates[k]), net = T.net[k], at = T.rec.indexOf(k), pi = now ? T.last : at > 0 ? T.rec[at - 1] : -1, big = est ? '약 ' + vH(net) : vF(net), S = T.S;
    $('title').textContent = (p.y === parts(D.today).y ? '' : p.y % 100 + '년 ') + dhead(T.dates[k]); $('dday').textContent = haSv && k === at && haSv.date === T.dates[k] ? '저장했어요' : now ? '오늘 시세로' : est ? '예상' + (T.nm[k] ? ' · ' + T.nm[k] : '') : agoText(T.dates[k]) + (memoOf(T.dates[k]) ? ' · ' + memoOf(T.dates[k]) : '');
    $('hSp').setAttribute('aria-valuetext', dlong(T.dates[k]) + (now ? ' 오늘' : est ? ' 예상' : '') + ' ' + big); if ($('hNv').__roll) { stopRoll($('hNv')); } $('hNv').textContent = big; $('app').classList.toggle('haFut', est); $('hNow').hidden = k === lastI;
    var pct = T.gl !== null && net > 0 && !hid() ? Math.floor(net / T.gl * 100) + '%' : '', q = !ah && pi >= 0 ? split(T.dates[k], net - T.net[pi]) : null;
    if (est) { haCell('hWhy', '오늘보다', vSH(net - S.net), '매달 넣는 돈만 더해서', '누르면 그래프'); } else if (pi < 0) { haCell('hWhy', '첫 기록', '', '', '누르면 그래프'); } else { haCell('hWhy', '지난번보다', net === T.net[pi] ? '그대로' : vSH(net - T.net[pi]), now ? '비트코인 시세만 바뀜' : q ? '넣은 돈 ' + (q.dep ? vSH(q.dep) : '없음') : '', now ? '누르면 그래프' : '누르면 자산마다 봐요'); }
    var hit = T.hit !== null ? T.hit : T.far || null, sv0 = haSv && haSv.date === T.dates[k] && haSv.won;
    if (sv0) { haCell('hAim', '', sv0[0], sv0[1], '누르면 목표에 닿는 날'); } else if (est) { haCell('hAim', '낮으면', vH(T.lo[k]), '높으면 ' + vH(T.hi[k]), '누르면 오늘로'); } else if (k !== lastI) { haCell('hAim', '오늘까지', vSH(S.net - net), pct ? '이때 목표의 ' + pct : '', '누르면 오늘로'); }
    else if (T.gl === null) { var y1 = haYear(T); haCell('hAim', '1년 뒤', '약 ' + vH(T.net[y1]), '이대로 넣으면', '누르면 그날로'); } else if (net >= T.gl) { haCell('hAim', '목표보다', vSH(net - T.gl), '목표 ' + vH(T.gl), '누르면 앞날로'); } else { haCell('hAim', '이대로면', hit === null ? '30년 넘게' : futYm(hit), '목표까지 ' + vH(T.gl - net) + (pct ? ' · ' + pct : ''), '누르면 그날로'); }
    var v = haVals(T, k), pv = now ? haVals(T, T.last) : ah ? homeList().pop().vals : at > 0 ? haVals(T, T.rec[at - 1]) : null, A = allA(); if (!v) { return; }
    var L = [].map.call($('rows').querySelectorAll('.dn:not(.away) .rowB'), function (r) { var i = -1; A.forEach(function (a, j) { if (a.name === r.dataset.a) { i = j; } }); var n = num(v[i]), was = pv ? num(pv[i]) : null; return { r: r, n: n, d: n === null || was === null ? 0 : n - was }; }), hi = 0, lo = 0; L.forEach(function (o) { hi = Math.max(hi, o.d); lo = Math.min(lo, o.d); });
    L.forEach(function (o) {
      var r = o.r, n = o.n, df = o.d, a = r.querySelector('.va'), d = r.querySelector('.vd'), b = r.querySelector('.dB'); if (a.__roll) { stopRoll(a); } a.classList.toggle('zero', !n); a.textContent = n === null ? '-' : est && df ? '약 ' + vH(n) : hF(n);
      if (!d) { d = el('span', 'vd'); r.querySelector('.v').appendChild(d); } d.className = 'vd ' + (df ? cls(df) : ''); d.textContent = df ? hSH(df) : '';
      if (b) { b.className = 'dB ' + (df && !hid() ? cls(df) : 'none'); b.style.setProperty('--w', (Math.abs(df) / Math.max(hi, -lo, Math.abs(net) * 0.03, 1) * 100).toFixed(1) + '%'); }
    });
  }
  function haBars() { /* 자산마다 바뀐 만큼 아래 줄에 막대: 모두 같은 눈금이라 어느 자산이 움직였는지 바로 견줘져요. 열 개가 안 되면 다음 칸은 '자산 추가' */
    var l = $('rows').querySelector('.dn:not(.away) .dnl'); if (!l) { return; } [].forEach.call(l.querySelectorAll('.rowB'), function (r) { if (r.querySelector('.dB')) { return; } var b = el('span', 'dB none'); b.setAttribute('aria-hidden', 'true'); r.appendChild(b); });
    if (l.querySelectorAll('.rowB').length % 2 && !l.querySelector('.addR')) { var a = el('button', 'row addR'); a.type = 'button'; a.appendChild(el('span', '', '+ 자산 추가')); a.onclick = function () { if (!swiped() && !stale && D && !D.__cache) { openMg(); } }; l.appendChild(a); }
  }
  function haYear(T) { return tlNear(T, nth1(T.S.t, 12)); }
  function haAim() { /* 오른쪽 칸: 오늘을 볼 때는 목표에 닿는 날로, 다른 날을 볼 때는 오늘로 */
    var T = HA && HA.T; if (!T) { return; } buzz(6); var last = T.S.live ? T.ah[0] : T.last; if (HA.k !== last && !(haSv && haSv.date === T.dates[HA.k])) { haLast(); return; }
    var t = T.gl === null || T.S.net >= T.gl ? nth1(T.S.t, 12) : T.hit !== null ? T.hit : T.t1, j = T.idx.filter(function (k) { return T.t[k] >= t - 1; })[0]; haGo(j === undefined ? T.idx[T.idx.length - 1] : j, 0); if (haR !== 'all') { haBack = haR; haRange('all', true); } /* 여기서 거기까지 가는 길이 한눈에 */
  }
  function haWhy() { var T = HA && HA.T, k = HA ? HA.k : -1, at = T ? T.rec.indexOf(k) : -1; if (at > 0) { openWhy(T.dates[k], T.net[k] - T.net[T.rec[at - 1]]); } else { openCharts('trend'); } }
  function haGo(k, v) { var h = HA; h.k = k; h.show = !v; if (calm() || document.hidden) { h.m = h.T.t[k]; h.go = null; haRest(); return; } h.end = false; h.go = h.T.t[k]; h.v = v || 0; h.z = v ? 0.82 : 1; h.om = 6.283 / (0.36 + Math.min(0.34, Math.abs(h.go - h.m) * h.px / 1500)); haKick(); }
  function haKick() { if (HA && !HA.raf) { HA.ts = 0; HA.raf = requestAnimationFrame(haStep); } }
  function haStep(ts) {
    var h = HA; if (!h) { return; } h.raf = 0; if (mode !== 'home' || lookV !== 'a') { h.go = null; h.zm = null; return; } var d0 = Math.min(0.034, h.ts ? (ts - h.ts) / 1000 : 0.016), dt = d0 / 4; h.ts = ts;
    if (h.zm) { var z = h.zm; z.t = Math.min(1, z.t + d0 / 0.36); var e = 1 - Math.pow(1 - z.t, 3); h.pm = z.a * Math.pow(z.b / z.a, e); h.f = z.f + (z.g - z.f) * e; if (z.t >= 1) { h.zm = null; } haDraw(); }
    if (h.go !== null) { for (var i = 0; i < 4; i++) { h.v += (-h.om * h.om * (h.m - h.go) - 2 * h.z * h.om * h.v) * dt; h.m += h.v * dt; } if (Math.abs(h.m - h.go) * h.px < 0.35 && Math.abs(h.v) * h.px < 8) { h.m = h.go; h.go = null; h.end = true; } }
    var q = haDom(), k0 = 1 - Math.exp(-d0 / 0.09); h.lo += (q.lo - h.lo) * k0; h.hi += (q.hi - h.hi) * k0; var set = Math.abs(q.hi - h.hi) < q.hi * 0.002 && Math.abs(q.lo - h.lo) < q.hi * 0.002; if (h.rv !== undefined) { h.rt = Math.min(1, (h.rt || 0) + d0 / 0.7); h.rv = 1 - Math.pow(1 - h.rt, 3); if (h.rt >= 1) { h.rv = undefined; } }
    if (h.end && set && h.go === null && !h.g && !h.zm) { h.end = false; haRest(); if (h.rv === undefined) { return; } }
    haPaint(false); if (h.go !== null || h.zm || !set || h.end || h.rv !== undefined) { h.raf = requestAnimationFrame(haStep); }
  }
  function haRest() { /* 기록한 날에 서면 그 기록을 정식으로 다시 그려요(그날 있던 자산과 메모까지) */
    var h = HA, T = h.T, k = h.k, d = T.dates[k], i = -1; h.go = null; homeList().forEach(function (o, j) { if (o.date === d) { i = j; } }); haPaint(true);
    if (i < 0 && homeK !== homeList().length - 1) { var ap = $('app'), m = h.m; ap.classList.add('quiet'); showHome(-1); quietOff(ap); HA.m = m; HA.go = null; HA.end = false; HA.k = k; HA.rv = undefined; haPaint(true); return; } /* 앞날은 지금 있는 자산으로. 끝난 자산 줄은 빼요 */
    if (i >= 0 && i !== homeK) { var app = $('app'); app.classList.add('quiet'); showHome(i); quietOff(app); }
  }
  function haLast() { var T = HA.T; haGo(T.S.live ? T.ah[0] : T.last, 0); if (haBack) { var b = haBack; haBack = null; haRange(b, true); } }
  function haHint() { /* 처음 한 번만: 종이가 살짝 밀렸다 돌아와 끌 수 있다는 걸 보여요 */
    if (haHint.on || calm() || pref('asset.hSeen', '') === '1') { return; } haHint.on = true;
    setTimeout(function () { haHint.on = false; if (!HA || HA.go !== null || HA.g || mode !== 'home' || chartsOpen || popKind || document.hidden) { return; } prefSet('asset.hSeen', '1'); var h = HA; h.show = true; h.go = h.m; h.v = -560 / h.px; h.z = 0.7; h.om = 9; haKick(); }, 1200);
  }
  /* 저장한 뒤: 따로 뜨는 화면 없이 홈으로 와서 종이가 새 기록까지 밀리고, 큰 숫자가 구르고, 동전이 쌓여요. 되돌리기와 고치기는 아래에 남아요 */
  function haSaved(r) {
    if (lookV !== 'a' || !lastSave || !lastSave.fresh || (r.mismatch && r.mismatch.length) || !recList().some(function (o) { return o.date === r.date; })) { return; }
    var l = recList(), i = -1; l.forEach(function (o, j) { if (o.date === r.date) { i = j; } }); var p = l[i - 1], was = p ? recSum(p.vals, p.date).net : null, now = recSum(l[i].vals, l[i].date).net;
    var tw0 = i === l.length - 1 ? towerBox(r.date, l[i].vals) : null, tt = tw0 && tw0.classList.contains('fresh') ? tw0.querySelector('.towT') : null; haSv = { date: r.date, D: D, last: lastSave, btns: [].slice.call($('btns').children), tow: tw0, won: tt ? [tt.children[0].textContent, tt.children[1] ? tt.children[1].textContent : ''] : null, note: $('msg') ? $('msg').textContent : '' };
    if (HA && p) { HA.m = ms(p.date); HA.go = null; HA.g = null; } showHome(r.date); if (was !== null && was !== now && !hid() && !calm()) { var n = $('hNv'), to = vF(now); n.textContent = vF(was); rollText(n, to, 700); }
  }
  function haSvShow(o) { /* 다른 날로 가거나 새 값을 받으면 끝나요 */
    var old = $('hTl').querySelector('.tow'); if (haSv && (haSv.date !== o.date || haSv.D !== D)) { haSv = null; } $('app').classList.toggle('haSv', !!haSv); if (!haSv) { if (old) { old.remove(); } return; }
    lastSave = haSv.last; if (haSv.tow && old !== haSv.tow) { if (old) { old.remove(); } $('hTl').appendChild(haSv.tow); } var b = $('btns'); b.textContent = ''; haSv.btns.forEach(function (n) { b.appendChild(n); }); var ok = $('againBtn'); if (ok) { ok.textContent = '확인'; ok.onclick = function () { haSv = null; showHome(o.date); }; } say(haSv.note);
  }
  (function () {
    var a = $('app'), t = el('div', 'hT'), btn = function (c, id, fn) { var b = el('button', c, ''); b.type = 'button'; b.id = id; b.onclick = function () { if (!swiped()) { fn(); } }; return b; }; t.id = 'hTop'; t.hidden = true;
    var nb = btn('hN', 'hNb', function () { openCharts('trend'); }); nb.setAttribute('aria-label', '순자산. 누르면 그래프'); nb.appendChild(el('span', 'hNl', '순자산')); nb.firstChild.appendChild(function () { var g = sv('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, nb.firstChild); sv('path', { d: 'M6 3.5 10.5 8 6 12.5' }, g); return g; }()); var v = el('b', 'hNv', ''); v.id = 'hNv'; nb.appendChild(v); t.appendChild(nb);
    var tl = el('div', 'hTl'), e = el('button', 'tool ico', ''), nw = el('button', 'hPl', ''), pr = btn('hPl', 'hPer', function () { haRange({ 1: '3', 3: 'all', all: '1' }[haR]); }); tl.id = 'hTl';
    /* 홈에 늘 있는 단추는 날짜·금액 가리기·메뉴·기간뿐. 달러는 그래프 화면 위에, 그래프는 순자산을 누르면 */
    e.type = 'button'; e.id = 'hEye'; e.setAttribute('aria-label', '금액 가리기'); e.appendChild($('hideBtn').firstChild.cloneNode(true)); e.onclick = function () { $('hideBtn').click(); e.setAttribute('aria-label', $('hideBtn').getAttribute('aria-label')); e.setAttribute('aria-pressed', $('hideBtn').getAttribute('aria-pressed')); }; $('menuBtn').parentNode.insertBefore(e, $('menuBtn'));
    nw.type = 'button'; nw.id = 'hNow'; nw.onclick = function () { buzz(6); haLast(); }; nw.hidden = true; nw.appendChild(el('span', '', '오늘로')); pr.appendChild(el('span', '', '')); tl.appendChild(nw); tl.appendChild(pr); t.appendChild(tl);
    var ce = el('div', 'hCs'); ce.appendChild(btn('hCe', 'hWhy', haWhy)); ce.appendChild(btn('hCe', 'hAim', haAim)); t.appendChild(ce);
    var sp = el('div', 'hSp'); sp.id = 'hSp'; sp.tabIndex = 0; sp.setAttribute('role', 'slider'); sp.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key]; if (!d || !HA) { return; } e.preventDefault(); e.stopPropagation(); var x = HA.T.idx, j = x.indexOf(HA.k); haGo(x[Math.max(0, Math.min(x.length - 1, j + d))], 0); }); t.appendChild(sp);
    a.insertBefore(t, $('rows')); haRPaint();
    /* 홈 아무 데나 옆으로 끌면 날짜가 움직여요. 위아래 움직임과 톡 누르기·꾹 누르기는 그대로. 그래프에서 두 손가락을 벌리면 기간이 바뀌어요 */
    var st = null, pin = null, dir = function () { return HA.f > 0.5 ? -1 : 1; }, on = function (e) { return lookV === 'a' && mode === 'home' && !stale && !busy && HA && !holdD && (t.contains(e.target) || $('rows').contains(e.target)); };
    a.addEventListener('pointerdown', function (e) {
      if (st && !e.isPrimary && HA && !holdD && sp.contains(e.target)) { pin = { a: { id: st.id, x: st.lx, y: st.ly }, b: { id: e.pointerId, x: e.clientX, y: e.clientY }, pm: HA.pm }; pin.d = Math.max(24, Math.hypot(pin.a.x - pin.b.x, pin.a.y - pin.b.y)); st = null; HA.g = true; HA.go = null; HA.zm = null; swAt = Date.now(); return; }
      if (pin) { return; } st = null; if (!on(e) || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; } var run = HA.go !== null && t.contains(e.target); if (run) { HA.go = null; } st = { id: e.pointerId, x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, bx: e.clientX, m: HA.m, on: run, v: [[e.timeStamp, e.clientX]], sp: sp.contains(e.target) }; if (run) { HA.g = true; } });
    window.addEventListener('pointermove', function (e) {
      if (pin && HA) { var q = e.pointerId === pin.a.id ? pin.a : e.pointerId === pin.b.id ? pin.b : null; if (!q) { return; } q.x = e.clientX; q.y = e.clientY; var lo = haPm('all'), up = haPm('1') * 1.4; HA.pm = Math.max(lo, Math.min(up, pin.pm * Math.hypot(pin.a.x - pin.b.x, pin.a.y - pin.b.y) / pin.d)); HA.f = Math.max(0, Math.min(1, 1 - Math.log(HA.pm / lo) / Math.log(1.6))); haDraw(); haPaint(false); return; }
      if (!st || e.pointerId !== st.id || !HA) { return; } st.lx = e.clientX; st.ly = e.clientY; if (holdD) { st = null; HA.g = null; return; } var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { st = null; return; } if (Math.abs(dx) <= 10) { return; } st.on = true; st.bx = st.x + (dx > 0 ? 10 : -10); HA.go = null; HA.g = true; st.m = HA.m; swAt = Date.now(); }
      st.v.push([e.timeStamp, e.clientX]); while (st.v.length > 2 && e.timeStamp - st.v[0][0] > 90) { st.v.shift(); }
      var T = HA.T, m = st.m - dir() * (e.clientX - st.bx) / HA.px, c1 = Math.max(T.t0, Math.min(T.t1, m)), ov = (m - c1) * HA.px, w = HA.f > 0.5 ? 60 : HA.W; HA.m = c1 + (ov < 0 ? -1 : 1) * Math.abs(ov) * w * 0.55 / (w + 0.55 * Math.abs(ov)) / HA.px; haKick();
    });
    var end = function (e, cancel) {
      if (pin && (e.pointerId === pin.a.id || e.pointerId === pin.b.id)) { pin = null; swAt = Date.now(); if (HA) { HA.g = null; var best = ['1', '3', 'all'].reduce(function (x, r) { return Math.abs(Math.log(haPm(r) / HA.pm)) < Math.abs(Math.log(haPm(x) / HA.pm)) ? r : x; }, '1'); haRange(best); } return; }
      if (!st || e.pointerId !== st.id) { return; } var q = st; st = null; if (!HA) { return; } HA.g = null;
      if (q.on) { swAt = Date.now(); var f = q.v[0], dt = e.timeStamp - f[0], v = !cancel && dt > 8 && dt < 220 ? dir() * (e.clientX - f[1]) / dt * 1000 : 0, T = HA.T; haGo(haStop(T, Math.max(T.t0, Math.min(T.t1, HA.m - v * 0.499 / HA.px))), -v / HA.px); return; }
      if (q.sp && !cancel && Math.abs(e.clientX - q.x) <= 10 && Math.abs(e.clientY - q.y) <= 10) { buzz(6); var X = e.clientX - sp.getBoundingClientRect().left - haMx() + HA.x(HA.m), ev = null; (HA.ev || []).forEach(function (o) { if (X > o.x0 - 14 && X < o.x1 + 14 && o.ev.length > 1) { ev = o.ev.filter(function (z) { return z.t > HA.m + 1; })[0] || o.ev[0]; } }); /* 모인 점은 누를 때마다 다음 일로 */
        haGo(ev ? HA.T.t.indexOf(ev.t) : tlNear(HA.T, HA.m + (X - HA.x(HA.m)) / HA.px), 0); }
    };
    window.addEventListener('pointerup', function (e) { end(e, false); }); window.addEventListener('pointercancel', function (e) { end(e, true); });
    window.addEventListener('resize', function () { if (HA && mode === 'home' && lookV === 'a') { haFit(); fitList(); HA.pm = haPm(haR); haDraw(); haPaint(true); } });
    [].forEach.call($('pvN').children, function (b) { var n = (/[?&]n=(\d+)/.exec(location.search) || [0, '7'])[1]; b.setAttribute('aria-pressed', b.dataset.n === n ? 'true' : 'false'); b.onclick = function () { location.search = '?n=' + b.dataset.n; }; }); /* 미리보기에서만 */
    pickPaint(); balFold = lookFold(); paintFold();
  })();

  /* ----- b 기록장 ----- */
  var ledSkip = false, ledHome = false, LED = null;
  function ledHead(a, b) { var h = el('div', 'ledH'); h.appendChild(el('span', '', '')); h.appendChild(el('span', '', a)); h.appendChild(el('span', '', b)); return h; }
  function ledPage(w, o, list) { /* 지난 장: 앞 기록과 나란히 */
    var p = list[homeK - 1] || null, l = w.querySelector('.dnl'), A = allA(); w.classList.toggle('nop', !p || ($('app').clientWidth || 360) < 350); w.insertBefore(ledHead(p ? dshort(p.date) : '', o.live ? '오늘 시세' : dshort(o.date)), l);
    [].forEach.call(l.children, function (r) { var i = -1; A.forEach(function (a, j) { if (a.name === r.dataset.a) { i = j; } }); var v = p ? num(p.vals[i]) : null; r.insertBefore(el('span', 'pvC', v === null ? '' : hF(v)), r.lastChild); });
    var nw = $('homeNew'); if (nw && homeK === list.length - 1 && nextPick() >= 0) { nw.disabled = false; nw.setAttribute('aria-label', '다음 장, 새로 적기'); nw.onclick = goInput; }
  }
  /* 새 입력장(세 방향이 함께 써요): 열자마자 매달 넣는 돈과 오늘 시세가 채워져 있고, 다른 것만 그 자리에서 고쳐 저장해요 */
  function ledOpen() {
    var l = gapList(), p = prevOf(cur); if (l.length) { FLOW.gap(p.date + '>' + cur.date, l.map(function (x) { return x.a.name; })); l.forEach(function (x) { x.exp = x.prev + x.mon; x.still = false; }); }
    LED = null; steps.forEach(fillAuto); edited = false; sameOk = true; showReview(); if (!ledHome) { matSoon(); } /* 홈으로 열린 장에서는 창을 먼저 띄우지 않아요. 만기 줄은 목록에 있어요 */
  }
  function ledRow(j) { return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j]; }
  function ledPick(j) {
    if (busy || !steps[j]) { return; } var s = steps[j]; if (LED && LED.j !== j) { ledPaint(); } LED = { j: j, typed: false }; buzz(6); [].forEach.call($('rows').querySelectorAll('.rr.pick'), function (r) { r.classList.remove('pick'); }); ledRow(j).classList.add('pick');
    var box = $('btns'), bar = el('div', 'ledB'), pad = el('div', 'kp ledK'), chip = function (t, fn, id) { var b = el('button', 'kb', t); b.type = 'button'; if (id) { b.id = id; } b.onclick = function () { buzz(6); fn(); }; bar.appendChild(b); return b; }; box.textContent = '';
    if (s.prev !== null) { chip('지난번 그대로', function () { ledPut(s.prev); ledGap(s, false); }, 'ledPrev'); }
    if (isBtc(s.a) && s.exp !== null) { chip('오늘 시세', function () { ledPut(s.exp); }, 'ledExp'); } else if (s.mon > 0 && s.prev !== null) { chip('+' + kr(s.mon).replace(/ ?원$/, ''), function () { ledPut(s.prev + s.mon); ledGap(s, true); }, 'ledExp'); }
    chip('자세히', function () { LED = null; editOne(j); }, 'ledMore'); /* 더하기·빼기, 수량, 넣은 돈 적기는 여기 */
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'man', '0', 'del'].forEach(function (q) { var b = el('button', 'pk' + (q === 'man' || q === 'del' ? ' fn' : ''), q === 'man' ? '만' : q === 'del' ? '' : q); b.type = 'button'; if (q === 'del') { b.appendChild(delIcon()); b.setAttribute('aria-label', '하나 지우기'); } if (q === 'man') { b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); } b.onclick = function () { ledKey(q); }; pad.appendChild(b); });
    var ok = navBtn('확인', 'save', 'ledOk', function () { buzz(8); LED = null; showReview(); }); box.appendChild(bar); box.appendChild(pad); box.appendChild(ok); $('app').classList.add('led'); var r = ledRow(j); if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
  }
  function ledGap(s, on) { var p = prevOf(cur); if (!p || !(s.mon > 0) || monthsBetween(p.date, cur.date) > 0) { return; } var key = p.date + '>' + cur.date, n = (GP[key] || []).filter(function (x) { return x !== s.a.name; }); if (on) { n.push(s.a.name); } FLOW.gap(key, n); }
  function ledPut(v) { var s = steps[LED.j]; mark(s); s.v = v; s.touched = true; LED.typed = false; edited = true; confirmArmed = false; earlyArmed = false; ledPaint(); }
  function ledKey(q) {
    var s = steps[LED.j], t = LED.typed && s.v ? String(s.v) : ''; if (!LED.typed) { mark(s); } if (q === 'del') { t = (LED.typed ? t : String(s.v === null ? '' : s.v)).slice(0, -1); } else if (q === 'man') { if (!t || t.length > 9) { return; } t += '0000'; } else { if (t.length > 12) { return; } t += q; }
    s.v = t === '' ? null : Number(t); s.touched = true; LED.typed = true; edited = true; confirmArmed = false; earlyArmed = false; ledPaint();
  }
  function ledPaint() { /* 고친 줄만 */
    var s = steps[LED.j], r = ledRow(LED.j), d = s.v === null || s.prev === null ? 0 : s.v - s.prev; if (!r) { return; } r.classList.remove('asis', 'idl', 'empty'); r.querySelector(':scope > .v').textContent = s.v === null ? '비어 있어요' : fmt(s.v); r.querySelector(':scope > .s').textContent = bigJump(s.v, s.prev, s.a.name) || ''; var c = r.querySelector(':scope > .c'); c.className = 'c ' + (d ? cls(d) : ''); c.textContent = d ? sshort(d) : ''; paintBal(totals());
  }
  function ledSave(b) { /* 저장 버튼 아래 줄: 그대로 두는 자산이 몇 개인지 저장 전에 알려요 */
    if (b) { b.classList.remove('two'); } if (lookV === '0' || busy || confirmArmed || earlyArmed || cur.recorded || !b) { return; } var n = 0, m = 0, x = 0; steps.forEach(function (s) { if (s.v === null) { x++; } else if (s.v === s.prev) { m++; } else { n++; } }); if (x || !prevOf(cur)) { return; }
    b.textContent = ''; b.classList.add('two'); b.appendChild(el('span', 'b1', saveLabel())); b.appendChild(el('span', 'b2', m ? '바뀜 ' + n + ' · 그대로 ' + m : '모두 바뀜'));
  }
  function ledReview() { $('app').classList.remove('led'); LED = null; if (lookV === '0') { return; } $('hTop').hidden = true; [].forEach.call($('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)'), function (r, j) { var s = steps[j]; r.insertBefore(el('span', 'pvC', s.prev === null ? '' : fmt(s.prev)), r.querySelector(':scope > .v')); }); var p = prevOf(cur), t = $('rows').querySelector('.rvT'), h = ledHead(p ? dshort(p.date) : '', dshort(cur.date)), w = $('rows').querySelector('.rv'); w.classList.toggle('nop', !p || ($('app').clientWidth || 360) < 350); if (!p) { [].forEach.call(w.querySelectorAll('.rr.empty > .v'), function (v) { v.textContent = '적기'; }); w.classList.add('first'); } if (t) { t.parentNode.replaceChild(h, t); h.replaceChild(t, h.firstChild); } else { w.insertBefore(h, w.firstChild); } fitNames(w); }

  /* ----- c 돈 지도 ----- */
  function mapTiles(vs, W, H) { /* 넓이 = 금액. 되도록 네모반듯하게(squarify) */
    var tot = vs.reduce(function (a, b) { return a + b; }, 0), q = vs.map(function (v) { return Math.max(v, tot * 0.035); }), qt = q.reduce(function (a, b) { return a + b; }, 0), A = q.map(function (v) { return v / qt * W * H; }), out = [], x = 0, y = 0, w = W, h = H, i = 0;
    while (i < A.length) {
      var s = Math.min(w, h), row = [], sum = 0, best = 1e9; while (i + row.length < A.length) { var n = A[i + row.length], s2 = sum + n, worst = 0; row.concat([n]).forEach(function (a) { var t = s2 / s, l = a / t; worst = Math.max(worst, t / l, l / t); }); if (worst > best) { break; } best = worst; row.push(n); sum = s2; }
      var t = sum / s, o = 0; row.forEach(function (a) { var l = a / t; out.push(w <= h ? { x: x + o, y: y, w: l, h: t } : { x: x, y: y + o, w: t, h: l }); o += l; }); if (w <= h) { y += t; h -= t; } else { x += t; w -= t; } i += row.length;
    } return out;
  }
  var mapAt = null;
  function mapShow(w, o, list) {
    var l = w.querySelector('.dnl'), p = list[homeK - 1] || null, A = allA(), m = el('div', 'map'), it = []; l.hidden = true;
    A.forEach(function (a, i) { var v = num(o.vals[i]); if (v !== null && v > 0 && active(a, o.date)) { it.push({ a: a, v: v, d: p && num(p.vals[i]) !== null ? v - num(p.vals[i]) : 0 }); } }); it.sort(function (x, y) { return y.v - x.v; });
    w.insertBefore(m, l); var W = Math.max(240, m.clientWidth), H = Math.max(200, m.clientHeight), R = mapTiles(it.map(function (x) { return x.v; }), W, H), tot = it.reduce(function (s, x) { return s + x.v; }, 0), was = mapAt, now = {};
    it.forEach(function (x, i) {
      var r = R[i], b = el('button', 'tile' + (r.w < 96 || r.h < 100 ? ' s' : '') + (r.w < 66 || r.h < 76 ? ' xs' : '') + (r.w >= 108 && r.h < 76 ? ' w' : '')), put = function (z) { ['left', 'top', 'width', 'height'].forEach(function (k, n) { b.style.setProperty(k, [z.x + 2, z.y + 2, z.w - 4, z.h - 4][n].toFixed(1) + 'px'); }); }; b.type = 'button';
      b.appendChild(aIco(x.a.name)); b.appendChild(el('span', 'tN', nmOf(x.a.name).replace(/\([^)]*\)$/, ''))); b.appendChild(el('b', 'tV', vH(x.v))); b.appendChild(el('span', 'tD ' + (x.d ? cls(x.d) : ''), x.d ? hSH(x.d) : '')); b.setAttribute('aria-label', nmOf(x.a.name) + ' ' + hF(x.v) + vU() + ', 전체의 ' + Math.round(x.v / tot * 100) + '%' + (x.d ? ', 지난번보다 ' + hS(x.d) : '') + '. 누르면 자세히');
      now[x.a.name] = r; if (was && was[x.a.name] && !calm()) { put(was[x.a.name]); void b.offsetWidth; requestAnimationFrame(function () { put(r); }); } else { put(r); }
      b.onclick = function () { if (swiped()) { return; } mapOpen(m, x, tot, r, W, H, b); }; m.appendChild(b);
    }); mapAt = now;
  }
  function mapOpen(m, x, tot, r, W, H, from) { /* 칸이 지도만큼 커지며 그 자산 이야기를 보여요 */
    buzz(6); var c = el('div', 'tile open'), T = null, put = function (z) { ['left', 'top', 'width', 'height'].forEach(function (k, n) { c.style.setProperty(k, [z.x + 2, z.y + 2, z.w - 4, z.h - 4][n].toFixed(1) + 'px'); }); }, close = function () { buzz(4); put(r); c.classList.remove('on'); setTimeout(function () { c.remove(); if (from.isConnected) { from.focus(); } }, calm() ? 0 : 280); };
    var hd = el('div', 'tH'); hd.appendChild(aIco(x.a.name)); hd.appendChild(el('b', '', nmOf(x.a.name))); var cb = el('button', 'xB', ''); cb.type = 'button'; cb.setAttribute('aria-label', '닫기'); cb.appendChild($('mClose').firstChild.cloneNode(true)); cb.onclick = close; hd.appendChild(cb); c.appendChild(hd); c.appendChild(el('b', 'tBv', hF(x.v)));
    c.appendChild(el('p', 'tBs', [x.d ? '지난번보다 ' + hSH(x.d) : '지난번과 같음', '전체의 ' + Math.round(x.v / tot * 1000) / 10 + '%', monAt(x.a, D.today) > 0 && !x.a.end ? '매달 ' + vH(monAt(x.a, D.today)) : x.a.end && x.a.end >= D.today ? '만기 ' + dlong(x.a.end) : ''].filter(Boolean).join(' · ')));
    T = oneTrend(x.a.name); if (T && !oneFlat(T)) { var g = sv('svg', { viewBox: '0 0 300 120', preserveAspectRatio: 'none', 'aria-hidden': 'true', 'class': 'tG' }, c), P = [], mx = Math.max.apply(null, T.net.map(function (v) { return v || 0; })) || 1, t0 = T.t[0], t1 = T.t[T.t.length - 1]; T.net.forEach(function (v, i) { if (v !== null) { P.push([(T.t[i] - t0) / (t1 - t0 || 1) * 300, 116 - v / mx * 108]); } }); sv('path', { d: smooth(P), 'class': 'haL', 'vector-effect': 'non-scaling-stroke' }, g); }
    var gb = el('button', 'ghost', '그래프'); gb.type = 'button'; gb.onclick = function () { openCharts('trend', x.a.name); }; c.appendChild(gb); put(r); m.appendChild(c); void c.offsetWidth; put({ x: 0, y: 0, w: W, h: H }); c.classList.add('on'); cb.focus();
  }
