  /* ---------- 다음 버전 2: 시간 여행 ----------
     추이 그래프가 앞날까지 이어져요. 처음 보이는 그래프는 지금 그대로이고, 오른쪽 끝에 점선이 조금 나와 있어요.
     ›를 누르거나 손가락을 오른쪽 끝까지 밀면(또는 왼쪽으로 튕기면) 그래프가 한 번 옆으로 밀려 앞날이 나와요. ‹나 왼쪽 끝이면 돌아와요.
     - 가운데 점선: 지금 값에 매달 넣는 돈만 더한 선. 비트코인은 아래 '비트코인 값'이 정한 값으로 1년에 걸쳐 가고, 그 뒤로는 그대로
     - 띠: 비트코인이 1년에 50%쯤 흔들리고 넣는 돈이 20% 덜·더 들어갈 때의 사이. 멀수록 넓어져요. 맞히는 값이 아니라서 '예상'과 범위를 늘 함께 보여요
     - 깃발: 자산 만기와 '표시할 날'(이미 있던 것). 새로 적을 것은 없어요 */
  var fut = false, futP = 1, futRaf = 0, futWon = null, futPct = 0, futN = 24, futFrom = null, futSlide = false, futBox = null, futTop = [0, 0];
  var futMs = 86400000;
  function futLast() { var k = -1; if (trend) { trend.net.forEach(function (v, i) { if (v !== null) { k = i; } }); } return k; }
  function futCan() { return !!D && view === 'trend' && place === 'see' && !oneA && futLast() >= 0; }
  function share(a, d) { return a.ratioDate && d >= a.ratioDate ? a.ratio2 : a.ratio; }
  function futStart() { /* 앞날이 시작되는 곳: 오늘(시세를 얹은 값), 없으면 마지막 기록 */
    var k = futLast(), o = liveDay(), l = o || recList().pop(), net = trend.net[k], b = 0, d = trend.dates[k];
    if (o) { net = recSum(o.vals, o.date).net; d = o.date; }
    if (l) { D.assets.forEach(function (a, i) { var v = num(l.vals[i]); if (isBtc(a) && v !== null) { b += selfPart(a, v, d); } }); }
    return { d: d, t: ms(d), net: net, btc: b, live: !!o };
  }
  function futMon0() { return Math.round(D.assets.reduce(function (s, a) { return s + (active(a, D.today) ? monAt(a, D.today) * share(a, D.today) : 0); }, 0) / 1e4) * 1e4; } /* 지금 매달 넣는 돈(내 몫) */
  function futMon() { return futWon === null ? futMon0() : futWon; }
  function nth1(t, n) { var d = new Date(t); return Date.UTC(d.getUTCFullYear(), d.getUTCMonth() + n, 1); } /* n달 뒤 1일 */
  function futVal(S, t) {
    var a = new Date(S.t), b = new Date(t), m = (b.getUTCFullYear() - a.getUTCFullYear()) * 12 + b.getUTCMonth() - a.getUTCMonth(), y = Math.max(0, t - S.t) / (365.25 * futMs);
    var put = futMon() * m, g = S.btc * (1 + futPct * Math.min(1, y)), w = 0.5 * Math.sqrt(y), rest = S.net - S.btc;
    return { net: rest + put + g, lo: rest + put * 0.8 + g * Math.exp(-w), hi: rest + put * 1.2 + g * Math.exp(w) };
  }
  function futGoal(S) { /* 가운데 선이 목표에 닿는 때. 30년 안에 안 닿으면 null */
    var gl = goalNow(); if (gl === null) { return null; } if (S.net >= gl) { return S.t; }
    var p = S.t, v = S.net; for (var n = 1; n <= 360; n++) { var t = nth1(S.t, n), q = futVal(S, t).net; if (q >= gl) { return p + (t - p) * (gl - v) / (q - v || 1); } p = t; v = q; } return null;
  }
  function futEnd() { /* 1년 · 3년 · 전체(목표에 닿고 반년 뒤까지, 2~10년) */
    if (range === '1') { return 12; } if (range === '3') { return 36; }
    var S = futStart(), g = futGoal(S); return g === null ? 60 : Math.max(24, Math.min(120, Math.ceil((g - S.t) / futMs / MON) + 6));
  }
  function futEvs(a, b) { /* 만기와 표시할 날 */
    var o = myDays().map(function (x) { return { t: ms(x.d), n: x.n }; });
    D.assets.forEach(function (q) { if (q.end && YMD.test(q.end)) { o.push({ t: ms(q.end), n: nmOf(q.name).replace(/ \(종료\)$/, '').replace(/\([^)]*\)$/, '') + ' 만기' }); } });
    return o.filter(function (e) { return e.t > a && e.t <= b; }).sort(function (x, y) { return x.t - y.t; }).slice(0, 6);
  }
  function futTrend() { /* 기록 뒤에 앞날 점을 이어 붙인 자료. 짚기·‹ ›는 지금 있는 것이 그대로 읽어요 */
    var S = futStart(), T = { dates: trend.dates.slice(), t: trend.t.slice(), net: trend.net.slice(), total: trend.total.slice(), parent: trend.parent.slice(), month: trend.month.slice(), est: trend.est.slice(), cats: [], lo: {}, hi: {}, nm: {}, S: S, n0: trend.dates.length };
    var ts = S.live ? [S.t] : [], end = nth1(S.t, futN), evs = futEvs(S.t, end); T.evs = evs;
    for (var n = 1; n <= futN; n++) { ts.push(nth1(S.t, n)); } evs.forEach(function (e) { if (ts.indexOf(e.t) < 0) { ts.push(e.t); } }); ts.sort(function (a, b) { return a - b; });
    ts.forEach(function (t) {
      var i = T.dates.length, q = futVal(S, t), nm = evs.filter(function (e) { return e.t === t; }).map(function (e) { return e.n; }).join(' · ');
      T.dates.push(new Date(t).toISOString().slice(0, 10)); T.t.push(t); T.net.push(q.net); T.total.push(q.net); T.parent.push(0); T.month.push(null); T.est.push(true); T.lo[i] = q.lo; T.hi[i] = q.hi; T.nm[i] = nm || (S.live && t === S.t ? '오늘 시세로' : '');
    });
    return T;
  }
  function futOff() { cancelAnimationFrame(futRaf); futRaf = 0; fut = false; futP = 1; if (futBox) { futBox.hidden = true; } }
  function futOn() { if (fut && !futCan()) { futOff(); } return fut; }
  function futRun(to, done) { /* 그래프가 옆으로 밀리는 움직임. 한 번, 0.4초, 튕기지 않아요 */
    cancelAnimationFrame(futRaf); futRaf = 0; var from = futP, t0 = 0;
    if (calm() || document.hidden) { futP = to; done(); return; }
    var step = function (t) { if (!t0) { t0 = t; } var q = Math.min(1, (t - t0) / 400); futP = from + (to - from) * (1 - Math.pow(1 - q, 3)); if (q >= 1) { futRaf = 0; futP = to; done(); return; } futRaf = requestAnimationFrame(step); draw(); };
    futRaf = requestAnimationFrame(step);
  }
  function futEnter() {
    if (fut || !futCan()) { return; } futWon = null; futPct = 0; futN = futEnd(); fut = true; futP = 0; futTop = [0, 0]; /* 눈금 꼭대기: 미는 동안 줄었다 늘었다 하지 않게, 넘칠 때만 커져요 */ tipOn = false; animNext = false; selAt = trend.dates.length + (futStart().live ? 1 : 0); buzz(6); futCtl();
    draw(); futRun(1, function () { draw(); });
  }
  function futExit() { if (!fut) { return; } tipOn = false; animNext = false; buzz(6); if (futBox) { futBox.hidden = true; } selAt = futLast(); draw(); futRun(0, function () { futOff(); selAt = -1; draw(); }); }
  function futScrub(e, held) { /* 짚기 앞에서: 오른쪽 끝을 넘으면 앞날로, 왼쪽 끝을 넘으면 돌아오기 */
    if (futRaf) { return true; } if (!held || !futFrom) { return false; }
    var px = e.clientX - $('plot').getBoundingClientRect().left, f = frame();
    if (!fut && futCan() && px > futFrom.x + 14) { futEnter(); return true; }
    if (fut && px < f.l - 4) { futExit(); return true; }
    return false;
  }
  function futFlick(s, e) { /* 빠르게 튕기면 그 방향으로 */
    var dx = e.clientX - s.x, dy = e.clientY - s.y, dt = Date.now() - s.t; if (futRaf || dt > 300 || Math.abs(dx) < 56 || Math.abs(dy) * 2 > Math.abs(dx)) { return; }
    if (dx < 0 && !fut && futCan()) { futEnter(); } else if (dx > 0 && fut) { futExit(); }
  }
  function futCtl() { /* 앞날을 볼 때만 나오는 두 줄 */
    if (!futBox) {
      futBox = el('div', 'futC'); futBox.id = 'futC';
      var row = function (id, name, lo, hi, st, set) {
        var r = el('label', 'futR'), a = el('span', 'futK', name), i = document.createElement('input'), v = el('b', 'futV', ''); i.type = 'range'; i.id = id; i.min = lo; i.max = hi; i.step = st; v.id = id + 'V';
        i.addEventListener('input', function () { set(Number(i.value)); futFill(); futSlide = true; draw(); futSlide = false; });
        i.addEventListener('change', function () { draw(); });
        r.appendChild(a); r.appendChild(i); r.appendChild(v); futBox.appendChild(r); return i;
      };
      row('futM', '매달 넣는 돈', 0, 200, 5, function (x) { var b = Math.round(futMon0() / 1e4); futWon = Math.abs(x - b) < 5 ? null : x * 1e4; if (futWon === null) { buzz(4); } }); /* 지금 금액 가까이면 딱 맞춰요 */
      row('futB', '비트코인 값', -80, 200, 5, function (x) { var was = futPct; futPct = Math.abs(x) < 8 ? 0 : x / 100; if (was && !futPct) { buzz(4); } });
      $('mix').parentNode.insertBefore(futBox, $('mix'));
    }
    $('futM').max = Math.max(200, Math.ceil(futMon0() / 1e4 / 50) * 100); $('futM').value = futMon() / 1e4; $('futB').value = futPct * 100; futBox.hidden = false; futFill();
  }
  function futFill() {
    var m = futMon(), p = Math.round(futPct * 100), a = $('futMV'), b = $('futBV');
    a.textContent = hid() ? DASH_S : vH(m); b.textContent = p === 0 ? '지금 그대로' : (p > 0 ? '+' : '−') + Math.abs(p) + '%';
    $('futM').setAttribute('aria-valuetext', a.textContent); $('futB').setAttribute('aria-valuetext', p === 0 ? '지금 그대로' : '1년에 걸쳐 ' + b.textContent);
    [['futM', m / 1e4], ['futB', p]].forEach(function (z) { var i = $(z[0]); i.style.setProperty('--v', ((z[1] - i.min) / (i.max - i.min) * 100).toFixed(1) + '%'); });
  }
  function futYm(t) { var d = new Date(t); return (d.getUTCFullYear() % 100) + '년 ' + (d.getUTCMonth() + 1) + '월'; }
  function drawFut() {
    var T = futTrend(), S = T.S, k0 = futLast(), f = frame(), gl = goalNow(), back = range === '1' ? 4 : range === '3' ? 9 : 12, all = [], now = T.t[k0];
    shownT = T; T.net.forEach(function (v, k) { if (v !== null) { all.push(k); } });
    var idx = all.filter(function (k) { return T.t[k] >= now - back * MON * futMs; }), end = T.t[T.t.length - 1], hi = Math.max.apply(null, idx.map(function (k) { return T.net[k]; }));
    if (gl !== null && gl <= hi * 1.8) { hi = Math.max(hi, gl); }
    var W0 = futFrom || { t0: T.t[idx[0]], t1: now, a: 0, b: hi }, q = futP, mix = function (a, b) { return a + (b - a) * q; }, t0 = mix(W0.t0, T.t[idx[0]]), t1 = mix(W0.t1, end), top = futTop[0] = futTop[1] === futN ? Math.max(futTop[0], hi * 1.14) : hi * 1.14, vb = mix(W0.b, top), va = mix(W0.a, 0);
    futTop[1] = futN; axT1 = t1; var x = function (t) { return f.l + 4 + (t - t0) / (t1 - t0 || 1) * (f.W - f.l - f.r - 4); }, y = function (v) { return f.t + (1 - (v - va) / (vb - va)) * (f.H - f.t - f.b); }, i = pick(idx), done = q === 1;
    var svg = svgBox(f, '순자산, ' + dlong(T.dates[idx[0]]) + '부터 ' + futYm(end) + ' 예상까지'), cl = sv('clipPath', { id: 'futClip' }, sv('defs', {}, svg)); sv('rect', { x: f.l, y: 0, width: f.W - f.l - 4, height: f.H - f.b }, cl);
    var sc = scale(Math.max(0, va), vb / 1.06, 3), ticks = sc.ticks; gridY(svg, f, ticks, y); gradient(svg);
    var ys = [], y1 = new Date(t1).getUTCFullYear(); for (var yy = new Date(t0).getUTCFullYear(); yy <= y1; yy++) { var xj = x(Date.UTC(yy, 0, 1)); if (xj >= f.l - 1) { ys.push({ x: xj, yy: yy }); } else if (yy === y1 || x(Date.UTC(yy + 1, 0, 1)) > f.l + 46) { ys.push({ x: f.l + 4, yy: yy }); } } yearLabels(svg, f, ys);
    var g = sv('g', { 'clip-path': 'url(#futClip)' }, svg), past = all.filter(function (k) { return k < T.n0; }), ahead = all.filter(function (k) { return k >= T.n0; }), P = function (arr, key) { return arr.map(function (k) { return [x(T.t[k]), y(key === 'net' ? T.net[k] : T[key][k])]; }); };
    var pp = P(past, 'net'), base = y(Math.max(0, va)), join = [pp[pp.length - 1]], solid = smooth(pp);
    var up = [[x(S.t), y(S.net)]].concat(P(ahead.filter(function (k) { return T.t[k] > S.t; }), 'hi')), dn = P(ahead.filter(function (k) { return T.t[k] > S.t; }), 'lo').reverse();
    if (dn.length) { var bd = 'M' + up.concat(dn).map(function (p) { return p[0].toFixed(1) + ',' + p[1].toFixed(1); }).join('L') + 'Z'; sv('path', { d: bd, 'class': 'futA' }, g); }
    sv('path', { d: solid + 'L' + pp[pp.length - 1][0].toFixed(1) + ',' + base + 'L' + pp[0][0].toFixed(1) + ',' + base + 'Z', 'class': 'wash' }, g);
    if (!done) { sv('path', { d: smooth(past.map(function (k) { return [x(T.t[k]), y(T.total[k])]; })), 'class': 'ln tot', opacity: (1 - q).toFixed(2) }, g); }
    sv('path', { d: solid, 'class': 'ln net' }, g); sv('path', { d: smooth(join.concat(P(ahead, 'net'))), 'class': 'ln net est' }, g);
    var hit = futGoal(S), gy = gl !== null ? Math.round(y(gl)) + 0.5 : -99;
    if (gl !== null && gy > 12) {
      sv('line', { x1: f.l, x2: f.W - f.r, y1: gy, y2: gy, 'class': 'goal' }, svg);
      sv('text', { x: S.net >= gl ? f.W - f.r : f.l + 4, y: gy - 6, 'text-anchor': S.net >= gl ? 'end' : 'start', 'class': 'goalT halo' }, svg).textContent = '목표 ' + vH(gl) + (S.net >= gl ? '' : hit === null ? ' · 30년 안에는 안 닿아요' : ' · ' + futYm(hit) + '쯤');
      if (hit !== null && hit <= t1 && hit > S.t) { sv('circle', { cx: x(hit).toFixed(1), cy: gy, r: 4.5, 'class': 'futG' }, svg); }
    }
    labelsY(svg, f, ticks, y);
    futFlags(svg, f, T, x, y, i, q);
    if (done) { cross(svg, f, x(T.t[i])); } dot(svg, x(T.t[i]), y(T.net[i]), T.est[i] ? 'pt est' : 'pt net');
    $('keys').textContent = ''; $('mix').hidden = true; $('mix').textContent = '';
    if (i >= T.n0) { setHero(dlong(T.dates[i]) + (T.t[i] === S.t && S.live ? '' : ' 예상'), vF(T.t[i] === S.t ? T.net[i] : Math.round(T.net[i] / 1e5) * 1e5), [T.nm[i], T.t[i] === S.t ? '' : vH(T.lo[i]) + '~' + vH(T.hi[i]) + ' 사이'].filter(function (z) { return z; }).join(' · ')); }
    else { var pv = all.indexOf(i) > 0 ? all[all.indexOf(i) - 1] : -1; setHero(dlong(T.dates[i]) + estTag(i, T), vF(T.net[i]), pv >= 0 ? '지난번 ' + vSH(T.net[i] - T.net[pv]) : '첫 기록'); }
    if (done && !futSlide) { table('순자산 예상', ['날짜', '가운데', '낮으면', '높으면'], ahead.map(function (k) { return [dlong(T.dates[k]) + (T.nm[k] ? ' ' + T.nm[k] : ''), vF(Math.round(T.net[k] / 1e5) * 1e5), vH(T.lo[k] === undefined ? T.net[k] : T.lo[k]), vH(T.hi[k] === undefined ? T.net[k] : T.hi[k])]; })); }
    return idx;
  }
  function futFlags(svg, f, T, x, y, sel, q) { /* 아래 바닥에 꽂힌 깃발. 앞날 선 밑의 빈자리에 서서 선·목표 글자와 겹치지 않고, 붙어 있으면 앞의 것이 한 칸 높이 서요 */
    var ev = T.evs.map(function (e) { return { n: e.n, x: x(e.t), y: y(futVal(T.S, e.t).lo), w: tw(e.n, 12) + 11, on: T.t[sel] === e.t, lv: 0 }; }).filter(function (e) { return e.x < f.W - 2 && e.x > f.l; });
    for (var j = ev.length - 1; j >= 0; j--) { for (var k = j + 1; k < ev.length; k++) { if (ev[k].x < ev[j].x + ev[j].w + 6 && ev[j].lv <= ev[k].lv) { ev[j].lv = ev[k].lv + 1; } } }
    if (!ev.length) { return; }
    var base = f.H - f.b, low = Math.max.apply(null, ev.map(function (e) { return e.y; })), most = Math.max(0, Math.floor((base - low - 34) / 18)), g = sv('g', { 'class': 'futF', opacity: q.toFixed(2) }, svg);
    ev.forEach(function (e) {
      var ty = base - 20 - Math.min(e.lv, most) * 18, left = e.x + e.w > f.W - 2; sv('path', { d: 'M' + e.x.toFixed(1) + ',' + base + 'V' + ty.toFixed(1), 'class': 'futL' + (e.on ? ' on' : '') }, g);
      sv('path', { d: 'M' + e.x.toFixed(1) + ',' + (ty - 1).toFixed(1) + (left ? 'l-8,4l8,4z' : 'l8,4l-8,4z'), 'class': 'futT' + (e.on ? ' on' : '') }, g);
      if (e.lv <= most) { sv('text', { x: (left ? e.x - 11 : e.x + 11).toFixed(1), y: (ty + 7).toFixed(1), 'text-anchor': left ? 'end' : 'start', 'class': 'evT halo' + (e.on ? ' on' : '') }, g).textContent = e.n; }
    });
    svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 깃발: ' + T.evs.map(function (e) { return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0, 10)); }).join(', '));
  }
