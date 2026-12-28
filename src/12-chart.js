  /* ---------- 그래프 (화면 13부터: 서버는 숫자만 보내고, 그림은 여기서 SVG로 그려요) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  var trend = null, trendWait = null, view = 'trend', selAt = -1, chartsOpen = false;
  /* 화면 22.4: 기간(1년·3년·전체)과 구성 보기 방식(분류별·자산별)은 이 기기에만 기억해요. 말풍선은 짚는 동안만 */
  var range = /^(1|3|all)$/.test(pref('asset.range', 'all')) ? pref('asset.range', 'all') : 'all';
  var mixBy = (function (v) { return v === 'asset' || v === 'card' ? v : 'cat'; })(pref('asset.mixBy', 'cat'));
  function cardOn() { return view === 'mix' && mixBy === 'card' && place === 'see'; }
  var tipOn = false, selA = -1, shownT = null, curA = false;
  function sv(tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, String(attrs[k])); } } if (parent) { parent.appendChild(e); } return e; }
  function short(v) { /* 축과 짧은 글: 1억 2,345만 → 1.2억, 2,612만 */
    if (v === null || v === undefined || !isFinite(v)) { return '-'; }
    var s = v < 0 ? '−' : '', a = Math.abs(v); if (hid()) { return DASH_S; }
    if (a >= 1e8) { return s + (Math.round(a / 1e7) / 10).toLocaleString('ko-KR') + '억'; }
    if (a >= 1e4) { return s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만'; }
    return s + Math.round(a).toLocaleString('ko-KR');
  }
  function sshort(v) { return (v > 0 && !hid() ? '+' : '') + short(v); }
  /* 반올림한 몫의 합이 100이 되도록 (가장 큰 나머지부터 1씩 더해요) */
  function shares(vals, tot, full) { full = full || 100; /* full 1000이면 소수 한 자리까지 */
    if (!(tot > 0)) { return vals.map(function () { return 0; }); }
    var raw = vals.map(function (v) { return v / tot * full; }), out = raw.map(Math.floor);
    var left = full - out.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, k) { return { k: k, r: r - Math.floor(r) }; }).sort(function (a, b) { return b.r - a.r; }).slice(0, left).forEach(function (o) { out[o.k] += 1; });
    return out;
  }
  function dlong(s) { var p = parts(s); return (p.y % 100) + '년 ' + p.m + '월 ' + p.d + '일'; }
  function ms(s) { var p = parts(s); return Date.UTC(p.y, p.m - 1, p.d); }
  function niceTicks(lo, hi, want) { /* 눈금: 1·2·2.5·5 × 10ⁿ 간격, 0 포함 */
    if (hi <= lo) { hi = lo + 1; }
    var raw = (hi - lo) / want, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), step = mag;
    [1, 2, 2.5, 5, 10].some(function (m) { step = m * mag; return step >= raw; });
    var out = [], a = Math.floor(lo / step) * step;
    for (var v = a; v <= hi + step * 0.001; v += step) { out.push(Math.round(v)); }
    if (out[out.length - 1] < hi) { out.push(out[out.length - 1] + step); }
    return out;
  }
  function scale(lo, hi, want) { if (!usd()) { return scale0(lo, hi, want); } var q = scale0(lo / FX.r, hi / FX.r, want); return { ticks: q.ticks.map(function (v) { return v * FX.r; }), a: q.a * FX.r, b: q.b * FX.r }; } /* 달러로 볼 땐 달러로 딱 떨어지는 눈금 */
  function scale0(lo, hi, want) { /* 축 범위는 자료에 딱 맞게(위아래 6% 여유), 눈금은 그 안에 든 것만 */
    if (hi <= lo) { hi = lo + 1; }
    var span = hi - lo, a = lo < 0 ? lo - span * 0.06 : lo, b = hi + span * 0.06;
    var t = niceTicks(lo, hi, want).filter(function (v) { return v >= a - 0.5 && v <= b + 0.5; });
    return { ticks: t.length ? t : [lo, hi], a: a, b: b };
  }
  /* 서버에서 온 숫자 확인: 모양이 하나라도 다르면 그리지 않아요 */
  function cleanTrend(d) {
    if (!d || !Array.isArray(d.dates) || !d.dates.length || d.dates.length > 1000) { return null; }
    var n = d.dates.length;
    if (!d.dates.every(function (x) { return typeof x === 'string' && YMD.test(x); })) { return null; }
    var nums = function (a) { return Array.isArray(a) && a.length === n && a.every(function (x) { return x === null || (typeof x === 'number' && isFinite(x)); }); };
    if (!nums(d.total) || !nums(d.net) || !nums(d.parent) || !nums(d.month)) { return null; }
    var cats = Array.isArray(d.cats) ? d.cats.filter(function (c) { return c && typeof c.name === 'string' && c.name.length <= 80 && nums(c.values); }).slice(0, 12) : [];
    if (cats.length > 8) { /* 색은 8개까지만: 9번째부터는 '그 밖'으로 합쳐요 */
      var rest = { name: '그 밖', values: d.dates.map(function (_, i) { return cats.slice(7).reduce(function (s, c) { return s + (c.values[i] || 0); }, 0); }) };
      cats = cats.slice(0, 7).concat([rest]);
    }
    return { dates: d.dates.slice(), t: d.dates.map(ms), total: d.total.slice(), net: d.net.slice(), parent: d.parent.slice(), month: d.month.slice(), cats: cats.map(function (c) { return { name: c.name, values: c.values.slice() }; }) };
  }
  /* 화면 21~: 그래프 = 확정 기록(trendBase, '차트데이터' 시트) + 아직 날짜가 안 된 저장(pendingPts, 서버 16이 보냄).
     저장하면 서버가 새 숫자를 함께 돌려줘서 다시 받지 않고 바로 다시 그려요. 예정 점은 점선·빈 점으로 구분해요. */
  var trendBase = null, pendingPts = [], trendErr = '';
  function cleanPending(list) {
    if (!Array.isArray(list)) { return []; }
    return list.filter(function (p) { return p && typeof p.date === 'string' && YMD.test(p.date) && num(p.total) !== null && num(p.net) !== null; }).slice(-3).map(function (p) {
      var cats = {};
      if (p.cats && typeof p.cats === 'object' && !Array.isArray(p.cats)) {
        Object.keys(p.cats).slice(0, 40).forEach(function (n) { if (n.length <= 80 && num(p.cats[n]) !== null) { cats[n] = p.cats[n]; } });
      }
      return { date: p.date, total: p.total, net: p.net, parent: num(p.parent) !== null ? p.parent : p.total - p.net, month: num(p.month), cats: cats };
    });
  }
  function mergeTrend(base, pend) {
    if (!base) { return null; }
    var T = { dates: base.dates.slice(), t: base.t.slice(), total: base.total.slice(), net: base.net.slice(), parent: base.parent.slice(), month: base.month.slice(),
      cats: base.cats.map(function (c) { return { name: c.name, values: c.values.slice() }; }), est: base.dates.map(function () { return false; }) };
    var lastD = T.dates[T.dates.length - 1], known = {};
    T.cats.forEach(function (c) { known[c.name] = true; });
    (pend || []).forEach(function (p) {
      if (p.date <= lastD) { return; } /* 이미 확정된 날짜(또는 순서가 어긋난 것)는 시트 쪽 숫자를 그대로 써요 */
      T.dates.push(p.date); T.t.push(ms(p.date)); T.total.push(p.total); T.net.push(p.net); T.parent.push(p.parent); T.month.push(p.month); T.est.push(true);
      var rest = 0, hasRest = false; /* 색이 8개를 넘어 '그 밖'으로 합친 분류 */
      Object.keys(p.cats).forEach(function (n) { if (!known[n]) { rest += p.cats[n]; hasRest = true; } });
      T.cats.forEach(function (c) { c.values.push(has(p.cats, c.name) ? p.cats[c.name] : (c.name === '그 밖' && hasRest ? rest : null)); });
      lastD = p.date;
    });
    return T;
  }
  function rebuildTrend() {
    trend = mergeTrend(trendBase, pendingPts);
    if (chartsOpen && trend) { draw(); }
  }
  function setTrend(data) { /* load·저장 결과에서: trend가 오면(서버 16) 그걸로, 안 오면(예전 서버) 따로 받은 걸 그대로 */
    pendingPts = cleanPending(data && data.pending);
    if (has(data, 'trend')) {
      var t = data.trend ? cleanTrend(data.trend) : null;
      trendBase = t;
      trendErr = t ? '' : (data.trend ? '그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.' : String(data.trendErr || '').slice(0, 200));
    }
    rebuildTrend();
  }
  function getTrend() { /* 서버 15까지, 또는 서버 16이 그래프 숫자를 못 읽었을 때만 따로 받아요 */
    if (trendBase) { return Promise.resolve({ ok: true }); }
    if (trendWait) { return trendWait; }
    if (!authReady()) { return Promise.resolve({ ok: false, error: 'no_token' }); }
    trendWait = call({ action: 'trend' }).then(function (res) {
      trendWait = null;
      if (!res.ok) { return res; }
      var t = cleanTrend(res.data);
      if (!t) { return { ok: false, error: 'sheet', message: '그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.' }; }
      trendBase = t; trendErr = ''; rebuildTrend(); return { ok: true };
    });
    return trendWait;
  }
  function tangents(pts) { /* 곡선의 점마다 기울기. 그리기(smooth)와 같은 금액 날짜 찾기(sameAs)가 함께 써요 */
    var n = pts.length;
    var dx = [], m = [], t = [], i;
    for (i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = dx[i] ? (pts[i + 1][1] - pts[i][1]) / dx[i] : 0; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) { t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2; }
    for (i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
      var a2 = t[i] / m[i], b2 = t[i + 1] / m[i], q = a2 * a2 + b2 * b2;
      if (q > 9) { var tau = 3 / Math.sqrt(q); t[i] = tau * a2 * m[i]; t[i + 1] = tau * b2 * m[i]; }
    }
    return { dx: dx, t: t };
  }
  function smooth(pts) { /* 점을 잇는 부드러운 곡선(단조 3차). 점과 점 사이에서 위아래로 튀지 않아 값이 부풀어 보이지 않아요 */
    var n = pts.length, f1 = function (v) { return v.toFixed(1); };
    if (!n) { return ''; }
    var d = 'M' + f1(pts[0][0]) + ',' + f1(pts[0][1]);
    if (n === 1) { return d; }
    var g = tangents(pts), dx = g.dx, t = g.t, i;
    for (i = 0; i < n - 1; i++) {
      if (!dx[i]) { d += 'L' + f1(pts[i + 1][0]) + ',' + f1(pts[i + 1][1]); continue; }
      var h3 = dx[i] / 3;
      d += 'C' + f1(pts[i][0] + h3) + ',' + f1(pts[i][1] + t[i] * h3) + ' ' + f1(pts[i + 1][0] - h3) + ',' + f1(pts[i + 1][1] - t[i + 1] * h3) + ' ' + f1(pts[i + 1][0]) + ',' + f1(pts[i + 1][1]);
    }
    return d;
  }
  function estPaths(idx, x, y, vals, T0) { /* 확정 점은 실선, 그 뒤 예정 점은 마지막 확정 점에서 이어지는 점선 */
    var solid = [], dash = [], lastFix = -1, T1 = T0 || trend;
    idx.forEach(function (k, j) { if (!T1.est[k]) { solid.push([x(k), y(vals[k])]); lastFix = j; } });
    idx.forEach(function (k) {
      if (!T1.est[k]) { return; }
      if (!dash.length && lastFix >= 0) { dash.push([x(idx[lastFix]), y(vals[idx[lastFix]])]); }
      dash.push([x(k), y(vals[k])]);
    });
    return { solid: smooth(solid), dash: dash.length > 1 ? smooth(dash) : '' };
  }
  function estTag(k, T) { return (T || trend).est[k] ? ' (예정)' : ''; }
  /* 기간 고르기: 마지막 점에서 1년·3년 안의 점만. 점이 2개보다 적으면 전체를 보여요 */
  function inRange(idx, T) {
    if (range === 'all' || idx.length < 3) { return idx; }
    var cut = T.t[idx[idx.length - 1]] - Number(range) * 365.25 * 86400000 - 15 * 86400000;
    var out = idx.filter(function (k) { return T.t[k] >= cut; });
    return out.length >= 2 ? out : idx;
  }
  function tw(t, px) { var w = 0; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); w += (c >= 0xAC00 && c <= 0xD7A3) ? px * 0.93 : c === 32 || c === 160 ? px * 0.3 : px * 0.6; } return w; }
  /* 짚은 곳 말풍선: 손가락에 가리지 않게 점 위에, 위가 모자라면 아래에. 화면 밖으로 나가지 않게 좌우를 맞춰요 */
  function drawTip(svg, f, x, y, l1, l2) {
    if (!tipOn) { return; }
    var w = Math.ceil(Math.max(tw(l1, 12), tw(l2, 15)) + 22), h = 44, gap = 18;
    var tx = Math.min(Math.max(x - w / 2, 2), f.W - w - 2), ty = y - gap - h;
    if (ty < 0) { ty = Math.min(y + gap, f.H - h - 2); }
    if (svg.classList) { svg.classList.add('tipping'); } /* 말풍선이 끝 이름표와 겹치지 않게, 떠 있는 동안 끝 이름표를 숨겨요 */
    var g = sv('g', { 'class': 'tip', 'aria-hidden': 'true' }, svg);
    sv('rect', { x: tx.toFixed(1), y: ty.toFixed(1), width: w, height: h, rx: 10, 'class': 'tipB' }, g);
    sv('text', { x: (tx + 11).toFixed(1), y: (ty + 17).toFixed(1), 'class': 'tipL' }, g).textContent = l1;
    sv('text', { x: (tx + 11).toFixed(1), y: (ty + 35).toFixed(1), 'class': 'tipV' }, g).textContent = l2;
  }
  function tipFade() { var t = $('plot').querySelector('.tip'), v = $('plot').querySelector('svg'); if (t && t.classList) { t.classList.add('out'); } if (v && v.classList) { v.classList.remove('tipping'); } tipOn = false; }
  function plotNote(t) { var p = $('plot'); p.textContent = ''; p.appendChild(el('p', 'note', t)); emptyGo(t || ''); $('mix').hidden = true; $('keys').textContent = ''; $('stepBox').classList.add('hide'); }
  var chartFrom = null, animNext = false, entering = false, wantAt = '', jumpAt = '';
  function openCharts(v, asset) {
    if (!D || chartsOpen || stale) { return; }
    if (typeof v === 'string') { view = v; selAt = -1; } /* 바로가기 칸: 그 그래프의 가장 최근 점부터 */
    futOff(); futReset(); oneA = typeof asset === 'string' ? asset : ''; cmpD = ''; cmpPre = ''; cmpTo = ''; place = 'see'; seeView = 'trend'; selA = -1; jumpAt = wantAt; edArmed = false;
    chartFrom = document.activeElement || null;
    chartsOpen = true; animNext = true;
    $('charts').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ charts: 1 }, ''); } catch (x) {} /* 폰 뒤로 가기로 닫히게 */
    $('chartClose').focus();
    if (trend) { draw(); return; }
    setHero('', '불러오는 중', ''); plotNote('');
    getTrend().then(function (res) {
      if (!chartsOpen) { return; }
      if (res.ok) { draw(); return; }
      if (AUTH_ERR.test(res.error)) { closeCharts(); handleFail(res, openCharts); return; }
      setHero('', '', ''); plotNote(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 그래프가 보여요.' : failText(res));
    });
  }
  function closeCharts(fromBack) {
    closeGoal(); if (popKind) { popClose(true); }
    if (!chartsOpen) { return; }
    chartsOpen = false;
    $('charts').classList.add('hide'); $('app').removeAttribute('aria-hidden');
    if (hideStale) { hideStale = false; if (mode === 'home') { showHome(homeK); chartFrom = null; } else if (mode === 'done') { doneHome(); chartFrom = null; } } /* 그래프에서 가리기를 바꿨으면 뒤 화면도 맞춰요 */
    if (!fromBack) { try { if (history.state && history.state.charts) { history.back(); } } catch (x) {} }
    var back = chartFrom; chartFrom = null;
    if (back && back.isConnected !== false && typeof back.focus === 'function' && back !== document.body) { try { back.focus(); return; } catch (x) {} }
    $('chartBtn').focus();
  }
  /* '한 달' 셈은 모두 여기로(월 변화·분석·돌아보기가 같은 숫자를 써요).
     - 큰 숫자는 늘 실제로 바뀐 금액. 기록 사이가 한 달과 많이 다르면 며칠 동안인지와 한 달로 치면 얼마인지를 작게 붙여요.
     - 평균은 실제로 바뀐 금액 ÷ 날수 × 한 달(30.4375일). 27일이 안 되면 평균을 내지 않아요(짧은 기간을 늘리면 부풀어요). */
  var MON = 30.4375;
  function dayN(T, i, j) { return daysBetween(T.dates[i], T.dates[j]); }
  function perMonth(d, days) { return days >= 27 ? d / days * MON : null; }
  function monLike(n) { return n >= 27 && n <= 32; }
  function monReal(T, i) { return i > 0 && T.net[i] !== null && T.net[i - 1] !== null ? T.net[i] - T.net[i - 1] : T.month[i]; } /* 실제로 바뀐 금액 */
  function monBar(T, i) { return i > 0 && monLike(dayN(T, i - 1, i)) ? monReal(T, i) : T.month[i]; } /* 막대: 기록 사이가 한 달쯤이면 실제 금액, 아니면 시트가 한 달로 고친 값 */
  function monSub(T, i) { if (i < 1) { return ''; } var n = dayN(T, i - 1, i); return monLike(n) || T.month[i] === null ? '' : n + '일 동안 · 한 달로 치면 ' + vSH(T.month[i]); }
  function setHero(label, value, sub) {
    var hv = $('hV'), was = hv.textContent; $('hL').textContent = label;
    if (chartsOpen && entering) { rollText(hv, value, 620, true); } /* 그래프를 열거나 탭을 바꾸면 숫자가 촤르륵 */
    else if (was !== value) { if (chartsOpen && was && !tipOn && !futSlide) { rollText(hv, value, 320); } else { stopRoll(hv); hv.textContent = value; } } /* 손가락으로 밀 때는 바로, ‹ ›로 옮길 때는 바뀐 자리만 굴려요 */
    var em = 0; String(value).split('').forEach(function (c) { em += /[0-9–$]/.test(c) ? 0.64 : /[+−]/.test(c) ? 0.62 : 0.3; }); hv.style.removeProperty('font-size'); /* 긴 금액은 화살표를 밀지 않게 글씨를 줄여요 */
    var fw = hv.clientWidth, f0 = parseFloat(getComputedStyle(hv).fontSize) || 0; if (fw && em && f0 * em > fw) { hv.style.setProperty('font-size', Math.max(20, Math.floor(fw / em)) + 'px'); }
    var s = $('hS'); s.textContent = ''; (Array.isArray(sub) ? sub : [sub]).forEach(function (x) { if (x) { var q = el('span', ''); String(x).split(' · ').forEach(function (t, j) { q.appendChild(el('i', '', (j ? '· ' : '') + t)); }); s.appendChild(q); } }); }
  function key(kind, cls, text) { var k = el('span', 'key'); var m = el('i', 'mk ' + kind + ' ' + cls); m.setAttribute('aria-hidden', 'true'); k.appendChild(m); k.appendChild(document.createTextNode(text)); return k; }
  function selGet() { return curA ? selA : selAt; }
  function selSet(k) { if (curA) { selA = k; } else { selAt = k; } }
  function pick(list) { /* 보여 줄 수 있는 칸 중 sel에 가장 가까운 것 (자산별 구성은 따로 기억해요: 날짜 줄이 달라서) */
    if (!list.length) { return -1; }
    var s0 = selGet();
    if (s0 < 0 || list.indexOf(s0) < 0) { var best = list[list.length - 1]; if (s0 >= 0) { list.forEach(function (i) { if (Math.abs(i - s0) < Math.abs(best - s0)) { best = i; } }); } selSet(best); }
    return selGet();
  }
  var MONTH_L = 52;
  function frame() { var p = $('plot'); var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(110, Math.floor(p.clientHeight)); return { W: W, H: H, l: MONTH_L, r: 12, t: 22, b: 24, lab: 2 }; } /* 세 그래프 모두 왼쪽에 눈금 글자 자리를 비워, 선·면이 글자를 덮지 않게 */
  function gridY(svg, f, ticks, y) { /* 가로 눈금선은 그래프 아래에, 눈금 글자는 labelsY로 맨 위에 */
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var yy = Math.round(y(v)) + 0.5; sv('line', { x1: f.l, x2: f.W - f.r, y1: yy, y2: yy, 'class': v === 0 ? 'zero' : '' }, g); });
  }
  function labelsY(svg, f, ticks, y) {
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var tx = sv('text', { x: f.l - 8, y: Math.round(y(v)) + 4, 'text-anchor': 'end', 'class': 'tick' }, g); tx.textContent = vAx(v); });
  }
  function yearLabels(svg, f, pts) { /* x축 연도: 너무 붙으면 앞쪽 해를 빼고 최근 해를 남겨요 */
    var g = sv('g', { 'class': 'grid' }, svg), keep = [], nextX = 1e9;
    for (var j = pts.length - 1; j >= 0; j--) { if (nextX - pts[j].x >= 46) { keep.push(pts[j]); nextX = pts[j].x; } }
    keep.reverse().forEach(function (p) { var tx = sv('text', { x: Math.min(Math.max(p.x, f.l), f.W - f.r - 28), y: f.H - 6, 'class': 'tick xt' }, g); tx.textContent = String(p.yy); });
  }
  function yearTicks(svg, f, xs, dates) { /* 해가 바뀌는 첫 칸 */
    var pts = [], lastY = null;
    dates.forEach(function (d, i) { var y = parts(d).y; if (y === lastY) { return; } lastY = y; pts.push({ x: xs(i), yy: y }); });
    yearLabels(svg, f, pts);
  }
  function svgBox(f, label) {
    var svg = sv('svg', { viewBox: '0 0 ' + f.W + ' ' + f.H, width: f.W, height: f.H, role: 'img', 'aria-label': label, 'class': entering ? 'enter' : 'still' });
    var p = $('plot'); p.textContent = ''; p.appendChild(svg); return svg;
  }
  function table(caption, head, rows) {
    var t = $('tbl'); t.textContent = '';
    t.appendChild(el('caption', '', caption));
    var tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); t.appendChild(tr);
    rows.forEach(function (r) { var row = el('tr'); r.forEach(function (c) { row.appendChild(el('td', '', c)); }); t.appendChild(row); });
  }
  function dot(svg, x, y, cls) { var g = sv('g', { 'class': 'sel' }, svg); sv('circle', { cx: x, cy: y, r: 9, 'class': cls.indexOf('tot') >= 0 ? 'glow gt' : 'glow gn' }, g); sv('circle', { cx: x, cy: y, r: 6, 'class': 'ring' }, g); sv('circle', { cx: x, cy: y, r: 4, 'class': cls }, g); }
  function cross(svg, f, x) { sv('line', { x1: x, x2: x, y1: f.t - 6, y2: f.H - f.b, 'class': 'cross' }, svg); }
  function gradient(svg) { /* 순자산 아래 면: 위는 진하고 아래로 갈수록 옅어지는 색 */
    var g = sv('linearGradient', { id: 'gw', x1: 0, y1: 0, x2: 0, y2: 1 }, sv('defs', {}, svg));
    sv('stop', { offset: 0, 'class': 'gs0' }, g); sv('stop', { offset: 1, 'class': 'gs1' }, g);
  }
  /* 화면 29: 지금(가장 최근 기록) 순자산이 과거 언제와 같았는지. 기록 사이는 그려진 곡선을 따라 가장 최근에 지난 날을 찾아요.
     돌려주는 값: { v 금액, t 그날(없으면 null), exact 기록한 날인지, none 'top'(가장 많음)·'low'(가장 적음) } */
  function sameAs(T, idx) {
    var n = idx.length; if (n < 2) { return null; }
    var pts = idx.map(function (k) { return [T.t[k], T.net[k]]; }), v = pts[n - 1][1], g = tangents(pts);
    for (var i = n - 2; i >= 0; i--) {
      var a = pts[i][1], b = pts[i + 1][1];
      if (i < n - 2 && (a - v) * (b - v) < 0) { /* 마지막 칸은 지금 값에서 끝나니 사이에서 다시 만나지 않아요(단조 곡선) */
        var lo = 0, hi = 1, h = g.dx[i];
        for (var q = 0; q < 40; q++) {
          var m = (lo + hi) / 2, m2 = m * m, m3 = m2 * m;
          var y = (2 * m3 - 3 * m2 + 1) * a + (m3 - 2 * m2 + m) * h * g.t[i] + (3 * m2 - 2 * m3) * b + (m3 - m2) * h * g.t[i + 1];
          if ((y - v) * (a - v) > 0) { lo = m; } else { hi = m; }
        }
        return { v: v, t: pts[i][0] + lo * h, exact: false, none: '' };
      }
      if (a === v) { return { v: v, t: pts[i][0], exact: true, none: '' }; }
    }
    return { v: v, t: null, exact: false, none: pts[0][1] < v ? 'top' : 'low' };
  }
  function sameText(s) {
    if (s.none) { return s.none === 'top' ? '지금이 최고' : '지금이 최저'; }
    return dlong(new Date(Math.round(s.t / 86400000) * 86400000).toISOString().slice(0, 10)) + (s.exact ? '' : '쯤') + '과 같음';
  }
  /* 이름표 자리: 점선 위·아래를 훑어 다른 글자와 선에 가장 덜 닿는 곳 */
  function drawSame(svg, f, s, text, x0, x1, yy, mark, lines) {
    var g = sv('g', { 'class': 'sameG' }, svg), w = Math.ceil(tw(text, 12)) + 4, boxes = [];
    [].forEach.call(svg.querySelectorAll('text'), function (n) { try { var b = n.getBBox(); boxes.push([b.x, b.y, b.x + b.width, b.y + b.height]); } catch (e) {} });
    var want = mark === null ? x0 + 6 : Math.min(Math.max(mark - w / 2, x0 + 2), x1 - w), best = null;
    for (var up = 1; up >= 0; up--) {
      var ty = up ? yy - 7 : yy + 16, y1 = ty - 12, y2 = ty + 4;
      if (y1 < 0 || y2 > f.H - f.b) { continue; }
      for (var tx = x0 + 2; tx <= x1 - w; tx += 6) {
        var c = Math.abs(tx - want) * 0.05 + (up ? 0 : 1);
        boxes.forEach(function (b) { if (b[0] < tx + w + 4 && b[2] > tx - 4 && b[1] < y2 + 3 && b[3] > y1 - 3) { c += 400; } });
        lines.forEach(function (p) { if (p[0] > tx - 3 && p[0] < tx + w + 3 && p[1] > y1 - 2 && p[1] < y2 + 2) { c += 4; } });
        if (!best || c < best.c) { best = { c: c, x: tx, y: ty }; }
      }
    }
    if (mark !== null) { sv('circle', { cx: mark.toFixed(1), cy: yy, r: 4.5, 'class': 'sameP' }, g); }
    if (best) { sv('text', { x: best.x.toFixed(1), y: best.y.toFixed(1), 'class': 'sameT halo' }, g).textContent = text; }
  }
  /* 화면 34 최고점: 분석에서만, 확정 기록 전체에서 가장 높은 곳을 다른 색 원으로. 아래 '최고점보다' 줄에 같은 색 점이 있어요 */
  function peakOf(T) { var p = []; T.net.forEach(function (v, k) { if (v !== null && !T.est[k]) { p.push(k); } }); return p.length < 2 ? -1 : p.reduce(function (m, k) { return T.net[k] >= T.net[m] ? k : m; }, p[0]); }
  /* 화면 34 분석의 달 이름: 가장 최근 기록의 달부터 같은 간격으로, 글자가 붙지 않을 만큼만. 해는 그 해의 첫 이름 아래에 */
  function monthLabels(svg, f, pts) { /* pts = [{ x, y 해, m 달 }] 왼쪽부터 */
    var ms0 = []; pts.forEach(function (q) { var n = q.y * 12 + q.m; if (!ms0.length || ms0[ms0.length - 1].n !== n) { ms0.push({ x: q.x, y: q.y, m: q.m, n: n }); } });
    var last = ms0[ms0.length - 1], keep = ms0;
    [1, 2, 3, 4, 6, 12, 24, 36, 60].some(function (st) { keep = ms0.filter(function (q) { return (last.n - q.n) % st === 0; }); return keep.every(function (q, j) { return !j || q.x - keep[j - 1].x >= 34; }); });
    var g = sv('g', { 'class': 'grid' }, svg), was = 0;
    keep.forEach(function (q) {
      var x = Math.min(q.x, f.W - 13); sv('text', { x: x.toFixed(1), y: f.H - 19, 'text-anchor': 'middle', 'class': 'tick mo' }, g).textContent = q.m + '월';
      if (q.y !== was) { was = q.y; sv('text', { x: x.toFixed(1), y: f.H - 5, 'text-anchor': 'middle', 'class': 'tick yr' }, g).textContent = (q.y % 100) + '년'; }
    });
  }
  function along(pts) { /* 이름표가 선을 피하게, 점 사이를 4px 간격으로 채워요 */
    var out = []; pts.forEach(function (p, j) { if (!j) { out.push(p); return; } var a = pts[j - 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])) / 4)); for (var q = 1; q <= n; q++) { out.push([a[0] + (p[0] - a[0]) * q / n, a[1] + (p[1] - a[1]) * q / n]); } });
    return out;
  }
  function yearAgo(i, vals, T0) { /* 1년 전 기록(±45일)과 비교 */
    var T1 = T0 || trend, goal = T1.t[i] - 365 * 86400000, best = -1;
    T1.t.forEach(function (t, k) { if (k < i && vals[k] !== null && Math.abs(t - goal) <= 45 * 86400000 && (best < 0 || Math.abs(t - goal) < Math.abs(T1.t[best] - goal))) { best = k; } });
    return best;
  }

