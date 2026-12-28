  /* ---------- 다음 버전 2: 끌어서 보는 시간 줄 ----------
     순자산 추이는 지난 기록과 앞날이 한 줄로 이어진 종이예요. 옆으로 끌면 손가락을 1:1로 따라오고, 놓으면 그 속도로 미끄러지다 가장 가까운 달에 붙어요.
     - 세로선은 제자리에 있고 종이가 움직여요. 세로선이 가리키는 날의 값이 위 큰 숫자예요
     - 톡 누르면 그날로, 0.2초 꾹 짚은 채 움직이면 종이는 그대로 두고 세로선이 따라와요(짚어서 값 보기). ‹ ›는 한 칸씩
     - 앞날의 가운데 선: 지금 값에 매달 넣는 돈만 더한 선(끝나는 적금은 끝나는 날까지만). 비트코인은 아래 '비트코인 값'이 정한 값으로 1년에 걸쳐 가고, 그 뒤로는 그대로
     - 띠: 비트코인이 1년에 50%쯤 흔들리고 넣는 돈이 20% 덜·더 들어갈 때의 사이. 맞히는 값이 아니라서 '예상'과 범위를 늘 함께 보여요
     - 1년·3년·전체는 확대예요. 어느 쪽이든 끝(목표에 닿고 1년 뒤)까지 갈 수 있어요
     TL = 지금 보이는 자리: L 왼쪽 끝의 시각, m 세로선의 시각, sp 그림 폭이 담는 시간, top·lo 위아래 눈금, open 앞날을 보는 정도(0~1) */
  var TL = null, tlT = null, tlRaf = 0, tlGrab = null, futWon = null, futPct = 0, futBox = null, futSlide = false, futMs = 86400000, TL_X = 0.78;
  function futLast() { var k = -1; if (trend) { trend.net.forEach(function (v, i) { if (v !== null && trend.total[i] !== null) { k = i; } }); } return k; }
  function tlOn() { return !!D && chartsOpen && view === 'trend' && place === 'see' && !oneA && futLast() >= 0; }
  var planTry; /* 목표 창에서 적는 중인 '매달 모을 돈'. 없으면 정해 둔 것(planNow) */
  function futPl() { return planTry === undefined ? planNow() : planTry; }
  function futStart() { /* 앞날이 시작되는 곳: 오늘(시세를 얹은 값), 없으면 마지막 기록 */
    var k = futLast(), o = liveDay(), l = o || recList().pop(), net = trend.net[k], b = 0, d = trend.dates[k];
    if (o) { net = recSum(o.vals, o.date).net; d = o.date; }
    if (l) { D.assets.forEach(function (a, i) { var v = num(l.vals[i]); if (isBtc(a) && v !== null) { b += selfPart(a, v, d); } }); }
    return { d: d, t: ms(d), net: net, btc: b, live: !!o };
  }
  function futPlan(open) { /* 매달 넣는 돈(내 몫). 끝나는 날이 있는 적금은 그날까지만 세요. 빚 갚는 돈은 통장에서 나가는 돈이라 세지 않아요. '매달 모을 돈'을 정했으면 그 돈 하나로 */
    var pl = futPl(); if (pl !== null) { return open ? [{ m: pl, end: null }] : []; }
    return D.assets.filter(function (a) { return !isDebt(a) && active(a, D.today) && monAt(a, D.today) > 0 && (YMD.test(a.end || '') ? !open : open); }).map(function (a) { return { m: monAt(a, D.today) * shareAt(a, D.today), end: open ? null : ms(a.end) }; });
  }
  function futMon0() { return Math.round(futPlan(true).reduce(function (s, x) { return s + x.m; }, 0) / 1e4) * 1e4; } /* 끝이 없는 매달 넣는 돈. 아래 줄로 바꿔 보는 것도 이 돈이에요 */
  function futMs1(S, t) { /* 시작에서 t까지 몇 달. 달 중간의 깃발 날도 선이 계단지지 않게 */
    var a = new Date(S.t), b = new Date(t); if (t <= S.t) { return 0; } return Math.max(0, (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth()) + Math.min(b.getUTCDate() - 1, (t - S.t) / futMs) / 30.4;
  }
  function futMon() { return futWon === null ? futMon0() : futWon; }
  function futMoved() { return futWon !== null || futPct !== 0; }
  function nth1(t, n) { var d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1); } /* n달 뒤 1일 */
  function futVal(S, t, base) { /* base = 아래 두 줄을 안 움직였을 때 */
    var y = Math.max(0, t - S.t) / (365.25 * futMs), put = (base ? futMon0() : futMon()) * futMs1(S, t); futPlan(false).forEach(function (x) { put += x.m * futMs1(S, Math.min(t, x.end)); });
    var g = S.btc * (1 + (base ? 0 : futPct) * Math.min(1, y)), w = 0.5 * Math.sqrt(y), rest = S.net - S.btc;
    return { net: rest + put + g, lo: rest + put * 0.8 + g * Math.exp(-w), hi: rest + put * 1.2 + g * Math.exp(w) };
  }
  function futGoal(S, base, want) { /* 가운데 선이 목표에 닿는 때. 30년 안에 안 닿으면 null */
    var gl = want || goalNow(); if (gl === null) { return null; } if (S.net >= gl) { return S.t; }
    var p = S.t, v = S.net; for (var n = 1; n <= 360; n++) { var t = nth1(S.t, n), q = futVal(S, t, base).net; if (q >= gl) { return p + (t - p) * (gl - v) / (q - v || 1); } p = t; v = q; } return null;
  }
  function futEnd(S) { /* 목표에 닿고 1년 뒤까지, 3~10년. 목표가 없으면 5년 */
    var a = futGoal(S), b = futGoal(S, true); if (goalNow() === null) { return 60; }
    return Math.max(36, Math.min(120, Math.ceil(((a === null || b === null ? S.t + 120 * MON * futMs : Math.max(a, b)) - S.t) / futMs / MON) + 12));
  }
  function futEvs(a, b) { /* 만기와 표시할 날 */
    var o = myDays().map(function (x) { return { t: ms(x.d), n: x.n }; });
    D.assets.forEach(function (q) { if (q.end && YMD.test(q.end)) { o.push({ t: ms(q.end), n: nmOf(q.name).replace(/ \(종료\)$/, '').replace(/\([^)]*\)$/, '') + ' 만기' }); } });
    return o.filter(function (e) { return e.t > a && e.t <= b; }).sort(function (x, y) { return x.t - y.t; }).slice(0, 6);
  }
  function tlData() { /* 기록 뒤에 앞날 점을 이어 붙인 자료. 앞쪽 번호는 trend와 같아요 */
    var S = futStart(), T = { dates: trend.dates.slice(), t: trend.t.slice(), net: trend.net.slice(), total: trend.total.slice(), parent: trend.parent.slice(), est: trend.est.slice(), lo: {}, hi: {}, nm: {}, S: S, n0: trend.dates.length };
    var ts = S.live ? [S.t] : [], n = futEnd(S), evs = futEvs(S.t, nth1(S.t, n)); T.evs = evs;
    for (var q = 1; q <= n; q++) { ts.push(nth1(S.t, q)); } evs.forEach(function (e) { if (ts.indexOf(e.t) < 0) { ts.push(e.t); } }); ts.sort(function (a, b) { return a - b; });
    T.rec = []; T.ah = []; T.net.forEach(function (v, i) { if (v !== null && T.total[i] !== null) { T.rec.push(i); } });
    ts.forEach(function (t) {
      var i = T.dates.length, z = futVal(S, t), nm = evs.filter(function (e) { return e.t === t; }).map(function (e) { return e.n; }).join(' · ');
      T.dates.push(new Date(t).toISOString().slice(0, 10)); T.t.push(t); T.net.push(z.net); T.total.push(z.net); T.parent.push(0); T.est.push(true); T.lo[i] = z.lo; T.hi[i] = z.hi; T.nm[i] = nm; T.ah.push(i);
    });
    var cv = function (p) { return { p: p, g: p.length > 1 ? tangents(p) : null }; }, last = T.rec[T.rec.length - 1];
    T.idx = T.rec.concat(T.ah); T.last = last; T.t0 = T.t[T.rec[0]]; T.t1 = T.t[T.idx[T.idx.length - 1]];
    T.cA = cv(T.rec.map(function (k) { return [T.t[k], T.net[k]]; })); T.cT = cv(T.rec.map(function (k) { return [T.t[k], T.total[k]]; }));
    T.cB = cv([last].concat(T.ah).map(function (k) { return [T.t[k], T.net[k]]; })); T.hit = futGoal(S); T.hit0 = futGoal(S, true); T.gl = goalNow();
    return T;
  }
  function curveAt(c, t) { /* 그려진 곡선 위의 값(그리는 곡선 smooth와 같은 셈) */
    var p = c.p, n = p.length; if (n < 2 || t <= p[0][0]) { return p[0][1]; } if (t >= p[n - 1][0]) { return p[n - 1][1]; }
    var i = 0; while (p[i + 1][0] < t) { i++; } var h = c.g.dx[i], m = (t - p[i][0]) / h, m2 = m * m, m3 = m2 * m;
    return (2 * m3 - 3 * m2 + 1) * p[i][1] + (m3 - 2 * m2 + m) * h * c.g.t[i] + (3 * m2 - 2 * m3) * p[i + 1][1] + (m3 - m2) * h * c.g.t[i + 1];
  }
  function tlY(T, t) { return curveAt(t <= T.t[T.last] ? T.cA : T.cB, t); }
  function tlNear(T, t) { return T.idx.reduce(function (b, k) { return Math.abs(T.t[k] - t) < Math.abs(T.t[b] - t) ? k : b; }, T.idx[0]); }
  function tlSpan(T) { var h = Math.max(T.t[T.last] - T.t0, 240 * futMs), y = range === 'all' ? Infinity : Number(range) * 365.25 * futMs; return Math.min(h, y) / TL_X; }
  function tlLim(T, sp, mx) { return [Math.min(T.t0, T.t[T.last] - TL_X * sp), T.t1 - mx * sp]; } /* 왼쪽 끝이 갈 수 있는 곳 */
  function tlFit(T, L, sp) { /* 보이는 곳에 맞는 위아래 눈금 */
    var R = L + sp, hi = Math.max(1, tlY(T, Math.min(R, T.t1))), mn = 0, a = T.t[T.last]; if (L < a) { hi = Math.max(hi, curveAt(T.cT, L)); }
    T.idx.forEach(function (k) { if (T.t[k] < L || T.t[k] > R) { return; } hi = Math.max(hi, k < T.n0 ? T.total[k] : Math.min(T.hi[k], T.net[k] * 1.3), T.net[k]); mn = Math.min(mn, T.net[k]); });
    if (T.gl !== null && T.gl > hi) { hi += (T.gl - hi) * Math.max(0, Math.min(1, (1.9 - T.gl / hi) / 0.35)); } /* 목표가 가까워지면 목표선까지 보이게 */
    return { top: Math.max(hi * 1.13, TL && TL.hold || 0), lo: mn * 1.08 };
  }
  function tlStop() { cancelAnimationFrame(tlRaf); tlRaf = 0; }
  function futOff() { tlStop(); TL = null; tlT = null; tlGrab = null; if (futBox) { futBox.hidden = true; } }
  function futReset() { futWon = null; futPct = 0; }
  function tlSet(g, v, thrown) { /* 갈 곳을 정하고 움직이기 시작. v = 놓은 순간의 속도(시간/초) */
    var s = TL; if (calm() || document.hidden) { s.L = g.L; s.m = g.m; s.sp = g.sp; s.go = null; tlRest(); return; }
    var far = Math.abs(g.L - s.L) / s.sp; s.go = g; s.v = { L: v || 0, m: v || 0, sp: 0 }; s.om = 6.283 / (0.36 + Math.min(0.34, far * 0.3)); s.z = thrown ? 0.82 : 1; tlKick();
  }
  function tlKick() { if (!tlRaf && TL && !document.hidden) { TL.ts = 0; tlRaf = requestAnimationFrame(tlStep); } else if (document.hidden && TL) { tlRest(); } }
  function tlStep(ts) {
    var s = TL; tlRaf = 0; if (!s || !tlT || !tlOn()) { return; }
    var dt = Math.min(0.034, s.ts ? (ts - s.ts) / 1000 : 0.016), still = true, w = tlW(); s.ts = ts;
    if (s.go) {
      var h = dt / 4; for (var n = 0; n < 4; n++) { ['L', 'm', 'sp'].forEach(function (k) { s.v[k] += (-s.om * s.om * (s[k] - s.go[k]) - 2 * s.z * s.om * s.v[k]) * h; s[k] += s.v[k] * h; }); }
      if (['L', 'm', 'sp'].every(function (k) { return Math.abs(s[k] - s.go[k]) / s.sp * w < 0.35 && Math.abs(s.v[k]) / s.sp * w < 8; })) { s.L = s.go.L; s.m = s.go.m; s.sp = s.go.sp; s.go = null; } else { still = false; }
    }
    var f = tlFit(tlT, s.L, s.sp), e = 1 - Math.exp(-dt / 0.085), op = s.m > tlT.t[tlT.last] + 1 ? 1 : 0;
    s.top += (f.top - s.top) * e; s.lo += (f.lo - s.lo) * e; s.open += (op - s.open) * e;
    if (Math.abs(f.top - s.top) < f.top * 0.002 && Math.abs(op - s.open) < 0.02) { s.top = f.top; s.lo = f.lo; s.open = op; } else { still = false; }
    if (still && !tlGrab) { tlRest(); return; }
    tlPaint(true); if (!still) { tlRaf = requestAnimationFrame(tlStep); }
  }
  function tlRest() { /* 멈춘 자리: 읽어 주는 표까지 다시 */
    tlStop(); if (TL) { TL.go = null; if (futMoved() && TL.m <= tlT.t[tlT.last]) { futReset(); } } draw();
  }
  function tlTo(k, keep) { /* k번 점으로. keep = 종이는 그대로 두고 세로선만 */
    var T = tlT, s = TL; if (!s || !T || k < 0) { return; }
    var sp = tlSpan(T), l = tlLim(T, sp, TL_X), g = { m: T.t[k], sp: keep ? s.sp : sp, L: keep ? s.L : Math.max(l[0], Math.min(l[1], T.t[k] - TL_X * sp)) };
    selAt = k; s.show = k; tlSet(g, 0, false); if (TL && TL.go) { tlHero(k, false); stepSync(); }
  }
  function tlHome() { if (tlT) { tlTo(tlT.last); } }
  function tlRange() { /* 1년·3년·전체: 보던 날은 그대로 두고 확대·축소 */
    var T = tlT, s = TL; if (!s) { draw(); return; } var k = tlNear(T, s.m); Array.prototype.forEach.call($('rng').children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === range ? 'true' : 'false'); }); tlTo(k);
  }
  function tlW() { return Math.max(240, Math.floor($('plot').clientWidth)) - MONTH_L; }
  function tlDraw() {
    var T = tlT = tlData(), s = TL, k, fresh = !s; shownT = T; futCtl();
    if (fresh) { k = selAt >= 0 && selAt < T.n0 && T.rec.indexOf(selAt) >= 0 ? selAt : T.last; var sp = tlSpan(T), l = tlLim(T, sp, TL_X); s = TL = { m: T.t[k], sp: sp, L: Math.max(l[0], Math.min(l[1], T.t[k] - TL_X * sp)), go: null, open: 0, show: k }; }
    else if (!s.go && !tlGrab) { k = tlNear(T, s.m); s.m = T.t[k]; l = tlLim(T, s.sp, (s.m - s.L) / s.sp); s.L = Math.max(l[0], Math.min(l[1], s.L)); }
    if (!s.go && !tlGrab) { var f = tlFit(T, s.L, s.sp); s.top = f.top; s.lo = f.lo; s.open = s.m > T.t[T.last] + 1 ? 1 : 0; s.show = -1; selAt = k; tlFacts(); }
    tlPaint(!!s.go || !!tlGrab); tlKeys(true); $('mix').hidden = true;
    if (!s.go && !tlGrab && !futSlide) {
      table('순자산 추이와 예상', ['날짜', '순자산', '총합', '낮으면', '높으면'], T.idx.map(function (q) { var a = q >= T.n0; return [dlong(T.dates[q]) + (a ? ' 예상' + (T.nm[q] ? ' ' + T.nm[q] : '') : estTag(q, T)), vF(a ? Math.round(T.net[q] / 1e5) * 1e5 : T.net[q]), a ? '' : vF(T.total[q]), a ? vH(T.lo[q]) : '', a ? vH(T.hi[q]) : '']; }));
      if (fresh && entering) { tlNudge(); }
    }
    return T.idx;
  }
  function tlNudge() { /* 처음 한 번만: 종이가 살짝 밀렸다 돌아와 끌 수 있다는 걸 보여요 */
    if (calm() || pref('asset.tlSeen', '') === '1') { return; }
    setTimeout(function () { if (!TL || TL.go || tlGrab || !tlOn() || document.hidden || selAt !== tlT.last) { return; } prefSet('asset.tlSeen', '1'); TL.show = selAt; TL.go = { L: TL.L, m: TL.m, sp: TL.sp }; TL.v = { L: 620 / tlW() * TL.sp, m: 0, sp: 0 }; TL.om = 9; TL.z = 0.7; tlKick(); }, 1300);
  }
  function tlSay(T, k) { /* 그날을 말하는 글: 제목, 큰 숫자, 두 줄. 홈화면의 시간 줄도 같은 말을 써요 */
    var S = T.S, ahead = k >= T.n0, now = ahead && S.live && T.t[k] === S.t, v = T.net[k], pi = T.rec.indexOf(k), pv = pi > 0 ? T.rec[pi - 1] : -1, a, b = '';
    if (now) { a = '오늘 비트코인 시세로 셈한 값'; } else if (ahead) { a = vH(T.lo[k]) + '~' + vH(T.hi[k]) + ' 사이'; }
    else { var ya = yearAgo(k, trend.net, trend); a = (pv >= 0 ? '지난번 ' + vSH(v - T.net[pv]) : '첫 기록') + (ya >= 0 ? ' · 1년 전 ' + vSH(v - T.net[ya]) : ''); }
    if (T.gl !== null) {
      b = v >= T.gl ? '목표보다 ' + vSH(v - T.gl) : '목표까지 ' + vH(T.gl - v); var ch = ahead ? tlShift(T) : '';
      b += ch ? ' · ' + ch : v < T.gl && v > 0 && !hid() ? ' · ' + Math.floor(v / T.gl * 100) + '%' : '';
    }
    return { l: dlong(T.dates[k]) + (now ? ' 오늘' : ahead ? ' 예상' : estTag(k, T)) + (T.nm[k] ? ' · ' + T.nm[k] : !ahead && memoOf(T.dates[k]) ? ' · ' + memoOf(T.dates[k]) : ''), v: vF(ahead && !now ? Math.round(v / 1e5) * 1e5 : v), a: a, b: b };
  }
  function tlHero(k, quick) { var q = tlSay(tlT, k); futSlide = quick; setHero(q.l, q.v, [q.a, q.b]); futSlide = false; }
  function tlShift(T) { /* 아래 두 줄을 움직였을 때 목표에 닿는 때가 얼마나 달라지는지 */
    if (!futMoved()) { return ''; } if (T.hit === null) { return '30년 안엔 안 닿아요'; } if (T.hit0 === null) { return futYm(T.hit) + '에 닿아요'; }
    var n = Math.round((T.hit0 - T.hit) / futMs / MON); return n === 0 ? '' : Math.abs(n) + '달 ' + (n > 0 ? '빨리' : '늦게');
  }
  function tlKeys(force) { /* 오른쪽 아래: 다른 날을 볼 때만 [오늘] */
    var ks = $('keys'), away = selAt !== tlT.last || TL.sp !== tlSpan(tlT), b = $('tlNow'); if (!force && !!b === away) { return; } ks.textContent = ''; if (!away) { return; }
    b = el('button', 'kb tlNow', '오늘로'); b.type = 'button'; b.id = 'tlNow'; b.setAttribute('aria-label', '가장 최근 기록으로 돌아가기'); b.onclick = function () { buzz(6); tlHome(); $('plot').focus(); }; ks.appendChild(b);
  }
  function futYm(t) { var d = new Date(t); return (d.getUTCFullYear() % 100) + '년 ' + (d.getUTCMonth() + 1) + '월'; }
  function tlPaint(moving) {
    var T = tlT, S = T.S, s = TL, f = frame(); f.b = 28; f.r = 0; f.t = 26;
    var w = f.W - f.l, x = function (t) { return f.l + (t - s.L) / s.sp * w; }, y = function (v) { return f.t + (1 - (v - s.lo) / (s.top - s.lo)) * (f.H - f.t - f.b); }, P = function (arr, key) { return arr.map(function (k) { return [x(T.t[k]), y(T[key][k])]; }); };
    var k = s.go && s.show >= 0 ? s.show : tlNear(T, s.m), was = selAt; selAt = k; futSlide = moving || futSlide;
    var svg = svgBox(f, moving ? '순자산' : '순자산 추이, ' + dlong(T.dates[T.rec[0]]) + '부터 ' + futYm(T.t1) + ' 예상까지. 옆으로 끌면 날짜가 움직여요'), df = sv('defs', {}, svg), cl = sv('clipPath', { id: 'tlC' }, df); sv('rect', { x: f.l, y: 0, width: w, height: f.H - f.b + 1 }, cl);
    gradient(svg); var g1 = sv('linearGradient', { id: 'tlF', x1: 0, y1: 0, x2: 1, y2: 0 }, df); sv('stop', { offset: 0, 'class': 'tlF0' }, g1); sv('stop', { offset: 1, 'class': 'tlF1' }, g1);
    var ticks = scale(Math.min(0, s.lo), s.top / 1.06, 3).ticks; gridY(svg, f, ticks, y); tlMonths(svg, f, s, x, moving);
    var g = sv('g', { 'clip-path': 'url(#tlC)' }, svg), base = y(Math.max(0, s.lo)), pn = P(T.rec, 'net'), pt = P(T.rec, 'total'), end = pn[pn.length - 1], fx = estPaths(T.rec, function (q) { return x(T.t[q]); }, y, T.net, T), up = [end].concat(P(T.ah, 'hi')), dn = P(T.ah, 'lo').reverse();
    var both = T.rec.some(function (q) { return T.total[q] - T.net[q] > 1; }), poly = function (a) { return a.map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L'); };
    sv('path', { d: 'M' + poly(up.concat(dn)) + 'Z', 'class': 'futA' }, g);
    if (pn.length > 1) {
      if (both) { sv('path', { d: smooth(pt) + 'L' + poly([end]) + smooth(pn.slice().reverse()).replace(/^M/, 'L') + 'Z', 'class': 'parA' }, g); sv('path', { d: smooth(pt), 'class': 'ln tot' }, g); }
      sv('path', { d: smooth(pn) + 'L' + end[0].toFixed(1) + ',' + base.toFixed(1) + 'L' + pn[0][0].toFixed(1) + ',' + base.toFixed(1) + 'Z', 'class': 'wash' }, g);
    }
    if (T.gl !== null && y(T.gl) > 10) { /* 목표선과, 가운데 선이 닿는 곳 */
      var gy = Math.round(y(T.gl)) + 0.5; sv('line', { x1: f.l, x2: f.W, y1: gy, y2: gy, 'class': 'goal' }, svg);
      if (s.open > 0.5 && T.hit0 !== null && futMoved()) { sv('circle', { cx: x(T.hit0).toFixed(1), cy: gy, r: 4, 'class': 'futG was' }, g); }
      if (T.hit !== null && T.hit > S.t) { sv('circle', { cx: x(T.hit).toFixed(1), cy: gy, r: 5, 'class': 'futG' }, g); }
    }
    if (futMoved()) { sv('path', { d: smooth([end].concat(T.ah.map(function (q) { return [x(T.t[q]), y(futVal(S, T.t[q], true).net)]; }))), 'class': 'ln was' }, g); }
    var solid = sv('path', { d: fx.solid, 'class': 'ln net' + (entering ? ' draw' : '') }, g); if (entering) { solid.setAttribute('pathLength', '1'); } if (fx.dash) { sv('path', { d: fx.dash, 'class': 'ln net est' }, g); }
    sv('path', { d: smooth([end].concat(P(T.ah, 'net'))), 'class': 'ln fut est' }, g);
    T.rec.forEach(function (q) { if (memoOf(T.dates[q]) && x(T.t[q]) > f.l) { sv('path', { d: 'M' + x(T.t[q]).toFixed(1) + ',' + (f.H - f.b - 1) + 'l3,-4l-3,-4l-3,4Z', 'class': 'mtick' }, g); } });
    sv('rect', { x: f.W - 30, y: 0, width: 31, height: f.H - f.b, fill: 'url(#tlF)' }, svg); /* 오른쪽 끝이 흐려져서 더 이어진다는 걸 보여요 */
    labelsY(svg, f, ticks, y);
    var mx = x(s.m), my = y(tlY(T, s.m)), used = tlFlags(svg, f, T, x, k, y);
    sv('line', { x1: mx.toFixed(1), x2: mx.toFixed(1), y1: 6, y2: f.H - f.b, 'class': 'tlM' }, svg);
    dot(svg, mx.toFixed(1), my.toFixed(1), s.m > T.t[T.last] + 1 ? 'pt fut' : 'pt net');
    tlLabels(svg, f, T, s, x, y, both, k, mx, my, moving, used);
    if (k !== was || !moving) { var fresh = !moving || s.go && s.show >= 0; if (moving && k !== was && tlGrab) { buzz(3); } if (!(s.go && s.show >= 0)) { tlHero(k, moving || !fresh); } if (moving) { stepSync(); } }
    tlKeys(false); futSlide = false; if (futBox) { futBox.style.setProperty('--o', s.open.toFixed(2)); futBox.classList.toggle('ahead', s.open > 0.5); }
  }
  function tlLabels(svg, f, T, s, x, y, both, k, mx, my, moving) { /* 글자는 셋까지: 목표, 총합(지난 기록을 볼 때), 달라진 금액(앞날을 볼 때) */
    var gl = T.gl, gy = gl === null ? -99 : y(gl), xl = x(T.t[T.last]), yt = y(T.total[T.last]), yn = y(T.net[T.last]), put = function (tx, ax, ay, an, cls) { sv('text', { x: ax.toFixed(1), y: ay.toFixed(1), 'text-anchor': an, 'class': cls }, svg).textContent = tx; };
    if (gl !== null && gy > 10) {
      var gt = '목표 ' + vH(gl) + (s.open > 0.5 && T.S.net < gl ? T.hit === null ? '' : ' · ' + futYm(T.hit) + '쯤' : ''), left = y(tlY(T, s.L + s.sp * 0.25)) > gy + 14; put(gt, left ? f.l + 4 : f.W - 34, gy - 7, left ? 'start' : 'end', 'goalT halo');
    }
    if (both && xl > f.l + 96 && xl < f.W + 60) {
      var ex = Math.min(xl, f.W - 34), ty = yt - 9; if (Math.abs(ty - (gy - 7)) < 15 || (gy > ty - 13 && gy < ty + 4)) { ty = Math.max(gy + 16, ty); } if (ty < yt - 4 || ty < yn - 20) { put('총합 ' + vH(T.total[T.last]), ex, ty, 'end', 'end sub halo'); }
      for (var px = ex - 8; !moving && px > f.l + 72; px -= 10) { /* 두 선 사이에 글자가 들어가는 가장 오른쪽 자리 */
        var hi = -1e9, lo = 1e9; for (var j = 0; j <= 4; j++) { var tt = s.L + (px - 56 + 14 * j - f.l) / (f.W - f.l) * s.sp; hi = Math.max(hi, y(curveAt(T.cT, tt))); lo = Math.min(lo, y(curveAt(T.cA, tt))); }
        if (lo - hi >= 20) { put('부모님 몫', px, (hi + lo) / 2 + 4, 'end', 'parT'); break; }
      }
    }
    if (futMoved() && s.m > T.S.t) { var d = futVal(T.S, s.m).net - futVal(T.S, s.m, true).net; if (Math.abs(d) >= 5e4) { var tx = '지금대로보다 ' + vSH(Math.round(d / 1e4) * 1e4), l = mx - tw(tx, 13) - 14 > f.l, by = d > 0 ? my - 14 : my + 24; put(tx, l ? mx - 12 : mx + 12, Math.max(16, Math.min(f.H - f.b - 8, by)), l ? 'end' : 'start', 'end halo'); } }
  }
  function tlMonths(svg, f, s, x) { /* 1월에는 해, 사이에는 달. 종이에 붙어 있어서 함께 움직여요 */
    var g = sv('g', { 'class': 'grid' }, svg), pm = (x(MON * futMs) - x(0)), st = [1, 3, 6, 12, 24, 60].filter(function (n) { return n * pm >= 46; })[0] || 120, a = new Date(s.L), n = a.getUTCFullYear() * 12 + a.getUTCMonth(), z = new Date(s.L + s.sp), e = z.getUTCFullYear() * 12 + z.getUTCMonth();
    for (n = Math.floor(n / st) * st; n <= e; n += st) { var xx = x(Date.UTC(Math.floor(n / 12), n % 12, 1)); if (xx < f.l + 8 || xx > f.W - 14) { continue; } sv('text', { x: xx.toFixed(1), y: f.H - 6, 'text-anchor': 'middle', 'class': 'tick' + (n % 12 ? ' mo' : ' yr') }, g).textContent = n % 12 ? n % 12 + 1 + '월' : Math.floor(n / 12) % 100 + '년'; }
  }
  function tlFlags(svg, f, T, x, sel, y) { /* 앞날의 일: 예상 선 위의 작은 점. 붙어 있으면 하나로 모으고, 짚은 날에는 그 이름을 적어요 */
    var ev = T.evs.map(function (e) { return { n: e.n, x: x(e.t), y: y(T.net[T.t.indexOf(e.t)]), on: T.t[sel] === e.t }; }).filter(function (e) { return e.x < f.W - 4 && e.x > f.l + 2; });
    svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 앞날의 일: ' + T.evs.map(function (e) { return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0, 10)); }).join(', ')); if (!ev.length) { return; }
    var g = sv('g', { 'class': 'futF' }, svg), last = -99; ev.forEach(function (e) { if (e.x - last >= 9 || e.on) { sv('circle', { cx: e.x.toFixed(1), cy: e.y.toFixed(1), r: 4.5, 'class': 'futT' + (e.on ? ' on' : '') }, g); last = e.x; } });
    var o = ev.filter(function (e) { return e.on; })[0] || ev[0], tx = o.on ? o.n : o.n + (ev.length > 1 ? ' 외 ' + (ev.length - 1) : ''), w = tw(tx, 12), ty = o.y + 24; if (ty > f.H - f.b - 4) { ty = o.y - 14; }
    var tx0 = Math.max(f.l, Math.min(o.x - 4, f.W - w - 4)), cx = x(T.t[sel]); /* 짚은 날의 세로선과 겹치면 그 오른쪽에 짧게, 그래도 안 되면 이름은 쉬어요 */
    if (!o.on && cx > tx0 - 6 && cx < tx0 + w + 6) { if (cx + 6 + w > f.W - 2) { tx = o.n; w = tw(tx, 12); } tx0 = Math.max(cx + 6, Math.min(o.x - 4, f.W - w - 2)); if (tx0 + w > f.W) { return; } }
    sv('text', { x: tx0.toFixed(1), y: ty.toFixed(1), 'text-anchor': 'start', 'class': 'evT halo' + (o.on ? ' on' : '') }, g).textContent = tx;
  }
  /* 그래프 아래 두 줄 자리. 지난 기록을 볼 때는 '목표'와 '지난 1년', 앞날을 볼 때는 '매달 넣는 돈'과 '비트코인 값'. 자리가 늘 같아서 그래프가 흔들리지 않아요 */
  function futCtl() {
    if (!futBox) {
      futBox = el('div', 'futC'); futBox.id = 'futC'; var A = el('div', 'futS'), B = el('div', 'futQ'); B.id = 'futQ'; A.id = 'futS';
      var row = function (id, name, lo, hi, st, set) {
        var r = el('label', 'futR'), a = el('span', 'futK', name), i = document.createElement('input'), v = el('b', 'futV', ''); i.type = 'range'; i.id = id; i.min = lo; i.max = hi; i.step = st; v.id = id + 'V';
        i.addEventListener('input', function () { set(Number(i.value)); futFill(); if (!tlOn() || !TL) { return; } TL.hold = TL.hold || TL.top; /* 미는 동안 눈금은 커지기만 해요 */ if (calm() || document.hidden) { draw(); return; } tlT = tlData(); shownT = tlT; tlStop(); TL.go = null; TL.show = -1; futSlide = true; tlPaint(true); tlKick(); tlHero(tlNear(tlT, TL.m), true); });
        i.addEventListener('change', function () { if (!tlOn() || !TL) { return; } TL.hold = 0; if (calm() || document.hidden) { draw(); } else { tlKick(); } });
        r.appendChild(a); r.appendChild(i); r.appendChild(v); A.appendChild(r); return i;
      };
      row('futM', '매달 넣는 돈', 0, 200, 5, function (x) { var b = Math.round(futMon0() / 1e4); futWon = Math.abs(x - b) < 5 ? null : x * 1e4; if (futWon === null) { buzz(4); } }); /* 지금 금액 가까이면 딱 맞춰요 */
      row('futB', '비트코인 값', -80, 200, 5, function (x) { var was = futPct; futPct = Math.abs(x) < 8 ? 0 : x / 100; if (was && !futPct) { buzz(4); } });
      futBox.appendChild(B); futBox.appendChild(A); $('mix').parentNode.insertBefore(futBox, $('mix'));
    }
    $('futM').max = Math.max(200, Math.ceil(futMon0() / 1e4 / 50) * 100); $('futM').value = futMon() / 1e4; $('futB').value = futPct * 100; futBox.hidden = false; futFill();
  }
  function futFill() {
    var m = futMon(), p = Math.round(futPct * 100), a = $('futMV'), b = $('futBV'), at = function (v, i) { return ((v - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'; };
    a.textContent = hid() ? DASH_S : vH(m); b.textContent = p === 0 ? '지금 그대로' : (p > 0 ? '+' : '−') + Math.abs(p) + '%';
    $('futM').setAttribute('aria-valuetext', a.textContent); $('futB').setAttribute('aria-valuetext', p === 0 ? '지금 그대로' : '1년에 걸쳐 ' + b.textContent);
    [['futM', m / 1e4, futMon0() / 1e4], ['futB', p, 0]].forEach(function (z) { var i = $(z[0]); i.style.setProperty('--v', at(Math.max(z[1], z[0] === 'futB' ? 0 : -1), i)); if (z[0] === 'futB') { i.style.setProperty('--va', at(Math.min(z[1], 0), i)); } i.style.setProperty('--zf', String((z[2] - i.min) / (i.max - i.min))); }); /* --zf = 지금 자리 눈금 */
  }
  function tlFacts() { /* 누르면 그 자리로 가는 두 줄 */
    var B = $('futQ'), T = tlT, sig, add = function (n, v, fn, aria) { var b = el('button', 'futR fq', ''); b.type = 'button'; b.appendChild(el('span', 'futK', n)); b.appendChild(el('b', 'futV', v)); b.appendChild(chevIcon()); b.setAttribute('aria-label', aria); b.onclick = function () { buzz(6); fn(); }; B.appendChild(b); };
    var ya = yearAgo(T.last, trend.net, trend), from = ya >= 0 ? ya : T.rec[0], d = T.net[T.last] - T.net[from]; sig = [T.gl, T.hit0, d, hid(), usd()].join('|'); if (B.dataset.s === sig) { return; } B.dataset.s = sig; B.textContent = '';
    if (T.gl === null) { add('목표', '정하기', openGoal, '목표 금액 정하기'); }
    else if (T.S.net >= T.gl) { add('목표 ' + vH(T.gl), '이뤘어요', openGoal, '목표를 이뤘어요. 새 목표 정하기'); }
    else { add('목표 ' + vH(T.gl), T.hit0 === null ? '30년 넘게 걸려요' : futYm(T.hit0) + '쯤', function () { if (tlT.hit0 === null) { openGoal(); return; } tlTo(tlNear(tlT, Math.min(tlT.t1, nth1(tlT.hit0, 1)))); }, '목표에 닿는 때로 가기'); }
    if (T.rec.length > 1) { add(ya >= 0 ? '지난 1년' : '처음부터', vSH(d), function () { cmpPre = ya >= 0 ? '12' : 'all'; goPlace('cmp'); }, '무엇이 달라졌는지 분석 보기'); }
  }
  /* 손가락. 이 그래프에서만 아래의 예전 짚기보다 먼저 받아요 */
  (function () {
    var c = $('charts'), p = $('plot'), hold = 0, st = null;
    var mine = function (e) { return tlOn() && TL && tlT && p.contains(e.target); }, live = function (e) { return st && st.id === e.pointerId; };
    var at = function (cx) { return TL.L + (cx - p.getBoundingClientRect().left - MONTH_L) / tlW() * TL.sp; };
    var read = function (cx) { var k = tlNear(tlT, Math.max(TL.L, Math.min(TL.L + TL.sp * 0.97, at(cx)))); if (k === selAt && TL.m === tlT.t[k]) { return; } TL.m = tlT.t[k]; tlKick(); };
    c.addEventListener('pointerdown', function (e) {
      if (!mine(e)) { return; } e.stopPropagation(); if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; }
      var run = !!TL.go; if (run) { TL.go = null; } st = tlGrab = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: e.clientX, L: TL.L, mx: (TL.m - TL.L) / TL.sp, on: run ? 'pan' : '', cx: e.clientX, v: [[e.timeStamp, e.clientX]] }; TL.show = -1;
      try { p.setPointerCapture(e.pointerId); } catch (x) {} $('heroBox').setAttribute('aria-busy', 'true'); clearTimeout(hold);
      hold = setTimeout(function () { if (st && !st.on && TL) { st.on = 'read'; buzz(8); c.classList.add('reading'); read(st.cx); } }, 220);
    }, true);
    c.addEventListener('pointermove', function (e) {
      if (!live(e)) { if (mine(e)) { e.stopPropagation(); } return; } e.stopPropagation(); if (!TL) { return; } st.cx = e.clientX; var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st.on = 'no'; clearTimeout(hold); } else if (Math.abs(dx) > 10) { clearTimeout(hold); st.on = 'pan'; st.bx = st.x + (dx > 0 ? 10 : -10); } }
      if (st.on === 'read') { read(e.clientX); return; } if (st.on !== 'pan') { return; }
      st.v.push([e.timeStamp, e.clientX]); while (st.v.length > 2 && e.timeStamp - st.v[0][0] > 90) { st.v.shift(); }
      var w = tlW(), l = tlLim(tlT, TL.sp, st.mx), L = st.L - (e.clientX - st.bx) / w * TL.sp, in_ = Math.max(l[0], Math.min(l[1], L)), over = (L - in_) / TL.sp * w; /* 끝에서는 고무줄처럼 버텨요 */
      TL.L = in_ + (over < 0 ? -1 : 1) * Math.abs(over) * w * 0.55 / (w + 0.55 * Math.abs(over)) / w * TL.sp; TL.m = in_ + st.mx * TL.sp; tlKick();
    }, true);
    var end = function (e, cancel) {
      if (!live(e)) { return; } e.stopPropagation(); var a = st; st = tlGrab = null; clearTimeout(hold); c.classList.remove('reading'); $('heroBox').removeAttribute('aria-busy'); if (!TL || !tlT || !tlOn()) { return; }
      if (a.on === 'pan') {
        var f = a.v[0], dt = e.timeStamp - f[0], v = !cancel && dt > 8 && dt < 220 ? (e.clientX - f[1]) / dt * 1000 : 0, w = tlW(), sp = tlSpan(tlT), l = tlLim(tlT, sp, a.mx), per = TL.sp / w;
        var stop = TL.m - v * 0.499 * per, k = tlNear(tlT, Math.max(l[0] + a.mx * sp, Math.min(l[1] + a.mx * sp, stop))), t = tlT.t[k]; /* 관성으로 멈출 자리에서 가장 가까운 점 */
        tlSet({ L: Math.max(l[0], Math.min(l[1], t - a.mx * sp)), m: t, sp: sp }, -v * per, Math.abs(v) > 60); return;
      }
      if (!a.on && !cancel) { k = tlNear(tlT, at(e.clientX)); if (at(e.clientX) > TL.L) { if (k !== selAt) { buzz(6); } tlTo(k, true); return; } }
      tlRest();
    };
    c.addEventListener('pointerup', function (e) { end(e, false); }, true); c.addEventListener('pointercancel', function (e) { end(e, true); }, true);
    c.addEventListener('pointerleave', function (e) { if (mine(e)) { e.stopPropagation(); } }, true);
    c.addEventListener('keydown', function (e) {
      if (!mine(e) || !shown.length) { return; } var d = { ArrowLeft: -1, ArrowRight: 1 }[e.key];
      if (d) { e.preventDefault(); e.stopPropagation(); stepBy(d); } else if (e.key === 'Home') { e.preventDefault(); e.stopPropagation(); tlTo(tlT.rec[0]); } else if (e.key === 'End') { e.preventDefault(); e.stopPropagation(); tlHome(); }
    }, true);
    document.addEventListener('visibilitychange', function () { if (document.hidden && TL && (TL.go || st)) { st = tlGrab = null; if (TL.go) { TL.L = TL.go.L; TL.m = TL.go.m; TL.sp = TL.go.sp; TL.go = null; } if (tlOn() && tlT) { tlRest(); } } });
  })();
