  /* ---------- 그래프 (화면 13부터: 서버는 숫자만 보내고, 그림은 여기서 SVG로 그려요) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  var trend = null, trendWait = null, chartsOpen = false;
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
  function tw(t, px) { var w = 0; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); w += (c >= 0xAC00 && c <= 0xD7A3) ? px * 0.93 : c === 32 || c === 160 ? px * 0.3 : px * 0.6; } return w; }
  /* '한 달' 셈은 모두 여기로(월 변화·분석·돌아보기가 같은 숫자를 써요).
     - 큰 숫자는 늘 실제로 바뀐 금액. 기록 사이가 한 달과 많이 다르면 며칠 동안인지와 한 달로 치면 얼마인지를 작게 붙여요.
     - 평균은 실제로 바뀐 금액 ÷ 날수 × 한 달(30.4375일). 27일이 안 되면 평균을 내지 않아요(짧은 기간을 늘리면 부풀어요). */
  var MON = 30.4375;
  function dayN(T, i, j) { return daysBetween(T.dates[i], T.dates[j]); }
  function perMonth(d, days) { return days >= 27 ? d / days * MON : null; }
  function monLike(n) { return n >= 27 && n <= 32; }
  function monReal(T, i) { return i > 0 && T.net[i] !== null && T.net[i - 1] !== null ? T.net[i] - T.net[i - 1] : T.month[i]; } /* 실제로 바뀐 금액 */
  function monBar(T, i) { return i > 0 && monLike(dayN(T, i - 1, i)) ? monReal(T, i) : T.month[i]; } /* 막대: 기록 사이가 한 달쯤이면 실제 금액, 아니면 시트가 한 달로 고친 값 */
  function table(caption, head, rows) {
    var t = $('tbl'); t.textContent = '';
    t.appendChild(el('caption', '', caption));
    var tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); t.appendChild(tr);
    rows.forEach(function (r) { var row = el('tr'); r.forEach(function (c) { row.appendChild(el('td', '', c)); }); t.appendChild(row); });
  }
  /* 확정 기록 가운데 가장 높은 곳 */
  function peakOf(T) { var p = []; T.v.forEach(function (v, k) { if (v !== null && !T.est[k]) { p.push(k); } }); return p.length < 2 ? -1 : p.reduce(function (m, k) { return T.v[k] >= T.v[m] ? k : m; }, p[0]); }
  function yearAgo(i, vals, T0) { /* 1년 전 기록(±45일)과 비교 */
    var T1 = T0 || trend, goal = T1.t[i] - 365 * 86400000, best = -1;
    T1.t.forEach(function (t, k) { if (k < i && vals[k] !== null && Math.abs(t - goal) <= 45 * 86400000 && (best < 0 || Math.abs(t - goal) < Math.abs(T1.t[best] - goal))) { best = k; } });
    return best;
  }

