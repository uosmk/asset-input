  /* ---------- 앞날 ----------
     지금 값에 매달 넣는 돈만 더한 선(끝나는 적금은 끝나는 날까지만). 비트코인은 '비트코인' 줄이 정한 값으로 1년에 걸쳐 가고, 그 뒤로는 그대로.
     띠: 비트코인이 1년에 50%쯤 흔들리고 넣는 돈이 20% 덜·더 들어갈 때의 사이. 맞히는 값이 아니라서 '예상'이라고 늘 함께 보여요.
     홈 그래프(38-timeline)와 통계의 '앞날'(15-stats)이 같은 자료(tlData)를 써요. 순자산·총합은 지금 고른 쪽으로 셈하고, 목표는 순자산 기준이라 총합에서는 쉬어요 */
  var futWon = null, futPct = 0, futMs = 86400000, futNet = false; /* futNet: 목표 창은 고른 쪽과 상관없이 순자산으로 */
  function futLast() { var k = -1; if (trend) { trend.net.forEach(function (v, i) { if (v !== null && trend.total[i] !== null) { k = i; } }); } return k; }
  function futTot() { return balTot && !futNet; }
  function goalT() { return futTot() ? null : goalNow(); }
  var planTry; /* 목표 창에서 적는 중인 '매달 모을 돈'. 없으면 정해 둔 것(planNow) */
  function futPl() { return planTry === undefined ? planNow() : planTry; }
  function futStart() { /* 앞날이 시작되는 곳: 오늘(시세를 얹은 값), 없으면 마지막 기록 */
    var k = futLast(), o = liveDay(), l = o || recList().pop(), tot = futTot(), net = tot ? trend.total[k] : trend.net[k], b = 0, d = trend.dates[k], r = o && recSum(o.vals, o.date);
    if (o) { net = tot ? r.tot : r.net; d = o.date; }
    if (l) { D.assets.forEach(function (a, i) { var v = num(l.vals[i]); if (isBtc(a) && v !== null) { b += tot ? v : selfPart(a, v, d); } }); }
    return { d: d, t: ms(d), net: net, btc: b, live: !!o };
  }
  function futPlan(open) { /* 매달 넣는 돈(내 몫). 끝나는 날이 있는 적금은 그날까지만 세요. 빚 갚는 돈은 통장에서 나가는 돈이라 세지 않아요. '매달 모을 돈'을 정했으면 그 돈 하나로 */
    var pl = futPl(); if (pl !== null) { return open ? [{ m: pl, end: null }] : []; }
    return D.assets.filter(function (a) { return !isDebt(a) && active(a, D.today) && monAt(a, D.today) > 0 && (YMD.test(a.end || '') ? !open : open); }).map(function (a) { return { m: monAt(a, D.today) * (futTot() ? 1 : shareAt(a, D.today)), end: open ? null : ms(a.end) }; });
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
    var gl = want || goalT(); if (gl === null) { return null; } if (S.net >= gl) { return S.t; }
    var p = S.t, v = S.net; for (var n = 1; n <= 360; n++) { var t = nth1(S.t, n), q = futVal(S, t, base).net; if (q >= gl) { return p + (t - p) * (gl - v) / (q - v || 1); } p = t; v = q; } return null;
  }
  function futEnd(S) { /* 목표에 닿고 1년 뒤까지, 3~10년. 목표가 없으면 5년 */
    var a = futGoal(S), b = futGoal(S, true); if (goalT() === null) { return 60; }
    return Math.max(36, Math.min(120, Math.ceil(((a === null || b === null ? S.t + 120 * MON * futMs : Math.max(a, b)) - S.t) / futMs / MON) + 12));
  }
  function futEvs(a, b) { /* 만기와 표시할 날 */
    var o = myDays().map(function (x) { return { t: ms(x.d), n: x.n }; });
    D.assets.forEach(function (q) { if (q.end && YMD.test(q.end)) { o.push({ t: ms(q.end), n: nmOf(q.name).replace(/ \(종료\)$/, '').replace(/\([^)]*\)$/, '') + ' 만기' }); } });
    return o.filter(function (e) { return e.t > a && e.t <= b; }).sort(function (x, y) { return x.t - y.t; }).slice(0, 6);
  }
  function tlData() { /* 기록 뒤에 앞날 점을 이어 붙인 자료. 앞쪽 번호는 trend와 같아요 */
    var S = futStart(), T = { dates: trend.dates.slice(), t: trend.t.slice(), net: (futTot() ? trend.total : trend.net).slice(), total: trend.total.slice(), est: trend.est.slice(), lo: {}, hi: {}, nm: {}, S: S, n0: trend.dates.length };
    var ts = S.live ? [S.t] : [], n = futEnd(S), evs = futEvs(S.t, nth1(S.t, n)); T.evs = evs;
    for (var q = 1; q <= n; q++) { ts.push(nth1(S.t, q)); } evs.forEach(function (e) { if (ts.indexOf(e.t) < 0) { ts.push(e.t); } }); ts.sort(function (a, b) { return a - b; });
    T.rec = []; T.ah = []; T.net.forEach(function (v, i) { if (v !== null && T.total[i] !== null) { T.rec.push(i); } });
    ts.forEach(function (t) {
      var i = T.dates.length, z = futVal(S, t), nm = evs.filter(function (e) { return e.t === t; }).map(function (e) { return e.n; }).join(' · ');
      T.dates.push(new Date(t).toISOString().slice(0, 10)); T.t.push(t); T.net.push(z.net); T.total.push(z.net); T.est.push(true); T.lo[i] = z.lo; T.hi[i] = z.hi; T.nm[i] = nm; T.ah.push(i);
    });
    var cv = function (p) { return { p: p, g: p.length > 1 ? tangents(p) : null }; }, last = T.rec[T.rec.length - 1];
    T.idx = T.rec.concat(T.ah); T.last = last; T.t0 = T.t[T.rec[0]]; T.t1 = T.t[T.idx[T.idx.length - 1]];
    T.cA = cv(T.rec.map(function (k) { return [T.t[k], T.net[k]]; }));
    T.cB = cv([last].concat(T.ah).map(function (k) { return [T.t[k], T.net[k]]; })); T.hit = futGoal(S); T.hit0 = futGoal(S, true); T.gl = goalT(); T.v = T.net;
    return T;
  }
  function curveAt(c, t) { /* 그려진 곡선 위의 값(그리는 곡선 smooth와 같은 셈) */
    var p = c.p, n = p.length; if (n < 2 || t <= p[0][0]) { return p[0][1]; } if (t >= p[n - 1][0]) { return p[n - 1][1]; }
    var i = 0; while (p[i + 1][0] < t) { i++; } var h = c.g.dx[i], m = (t - p[i][0]) / h, m2 = m * m, m3 = m2 * m;
    return (2 * m3 - 3 * m2 + 1) * p[i][1] + (m3 - 2 * m2 + m) * h * c.g.t[i] + (3 * m2 - 2 * m3) * p[i + 1][1] + (m3 - m2) * h * c.g.t[i + 1];
  }
  function tlY(T, t) { return curveAt(t <= T.t[T.last] ? T.cA : T.cB, t); }
  function tlNear(T, t) { return T.idx.reduce(function (b, k) { return Math.abs(T.t[k] - t) < Math.abs(T.t[b] - t) ? k : b; }, T.idx[0]); }
  function futReset() { futWon = null; futPct = 0; }
  function futYm(t) { var d = new Date(t); return (d.getUTCFullYear() % 100) + '년 ' + (d.getUTCMonth() + 1) + '월'; }
  /* 통계의 '앞날' 아래: 목표까지, 매달 넣는 돈과 비트코인 값을 밀어 보는 줄, 다가오는 날 */
  function futCtl(box) {
    var row = function (id, name, lo, hi, st, set) {
      var r = el('label', 'futR'), a = el('span', 'futK', name), i = document.createElement('input'), v = el('b', 'futV', ''); i.type = 'range'; i.id = id; i.min = lo; i.max = hi; i.step = st; v.id = id + 'V';
      i.addEventListener('input', function () { set(Number(i.value)); futFill(); draw('fut'); }); i.addEventListener('change', function () { ST.hold = 0; draw('fut'); });
      r.appendChild(a); r.appendChild(i); r.appendChild(v); box.appendChild(r); return i;
    };
    row('futM', '매달', 0, Math.max(200, Math.ceil(futMon0() / 1e4 / 50) * 100), 5, function (x) { var b = Math.round(futMon0() / 1e4); futWon = Math.abs(x - b) < 5 ? null : x * 1e4; if (futWon === null) { buzz(4); } }); /* 지금 금액 가까이면 딱 맞춰요 */
    if (futStart().btc > 0) { row('futB', '비트코인', -80, 200, 5, function (x) { var was = futPct; futPct = Math.abs(x) < 8 ? 0 : x / 100; if (was && !futPct) { buzz(4); } }); $('futB').value = futPct * 100; }
    $('futM').value = futMon() / 1e4; futFill();
  }
  function futFill() {
    var m = futMon(), p = Math.round(futPct * 100), a = $('futMV'), b = $('futBV') || el('b'), at = function (v, i) { return ((v - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'; };
    a.textContent = hid() ? DASH_S : vH(m); b.textContent = p === 0 ? '0%' : (p > 0 ? '+' : '−') + Math.abs(p) + '%';
    $('futM').setAttribute('aria-valuetext', a.textContent); if ($('futB')) { $('futB').setAttribute('aria-valuetext', p === 0 ? '지금 그대로' : '1년에 걸쳐 ' + b.textContent); }
    [['futM', m / 1e4, futMon0() / 1e4], ['futB', p, 0]].forEach(function (z) { var i = $(z[0]); if (!i) { return; } i.style.setProperty('--v', at(Math.max(z[1], z[0] === 'futB' ? 0 : -1), i)); if (z[0] === 'futB') { i.style.setProperty('--va', at(Math.min(z[1], 0), i)); } i.style.setProperty('--zf', String((z[2] - i.min) / (i.max - i.min))); }); /* --zf = 지금 자리 눈금 */
  }
