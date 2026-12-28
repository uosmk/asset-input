  /* 월 변화: 한 달 기준 순자산 변화 막대. 늘면 위(먹색), 줄면 아래(빨강), 점선은 최근 1년 평균(날수로) */
  var tgArgs = null;
  var monBy = pref('asset.monBy', 'each') === 'sum' ? 'sum' : 'each';
  function monToggle() {
    var g = el('span', 'mixBy'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '월 변화 보기 방식');
    [['each', '월별'], ['sum', '누적']].forEach(function (o) {
      var b = el('button', 'kb', o[1]); b.type = 'button'; b.setAttribute('aria-pressed', monBy === o[0] ? 'true' : 'false');
      b.onclick = function () { if (monBy === o[0]) { return; } monBy = o[0]; prefSet('asset.monBy', monBy); animNext = true; tipOn = false; buzz(8); draw(); }; g.appendChild(b);
    });
    return g;
  }
  /* 화면 30 누적: 보는 기간의 첫 기록부터 순자산이 늘어난 돈을 '넣은 돈'과 '시세·이자'로 나눠 쌓아요 */
  function drawSum() {
    var T = trend, all = []; T.dates.forEach(function (_, i) { if (T.net[i] !== null) { all.push(i); } });
    var idx = inRange(all, T), sp = {}, from = 0;
    idx.forEach(function (k, j) { if (!j) { return; } sp[k] = split(T.dates[k], T.net[k] - T.net[idx[j - 1]]); if (!sp[k]) { from = j; } });
    idx = idx.slice(from); if (idx.length < 2) { plotNote('기록이 더 필요해요'); $('keys').appendChild(monToggle()); return; }
    var dep = {}, shr = {}, mkt = {}, a = 0, s = 0, b = 0; idx.forEach(function (k, j) { if (j) { a += sp[k].dep; s += sp[k].shr; b += sp[k].mkt; } dep[k] = a; shr[k] = s; mkt[k] = b; });
    var i = pick(idx), f = frame(), vs = idx.map(function (k) { return dep[k]; }).concat(idx.map(function (k) { return mkt[k]; }));
    var sc = scale(Math.min(0, Math.min.apply(null, vs)), Math.max(1, Math.max.apply(null, vs)), 3), t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]], last = idx[idx.length - 1];
    var x = function (k) { return f.l + 4 + (T.t[k] - t0) / (t1 - t0) * (f.W - f.l - f.r - 4); }, y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, '넣은 돈과 시세·이자 누적'); gridY(svg, f, sc.ticks, y); yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; }));
    var pa = estPaths(idx, x, y, dep), pb = estPaths(idx, x, y, mkt);
    sv('path', { d: pa.solid, 'class': 'ln tot draw', pathLength: 1 }, svg); if (pa.dash) { sv('path', { d: pa.dash, 'class': 'ln tot est' }, svg); }
    sv('path', { d: pb.solid, 'class': 'ln net draw', pathLength: 1 }, svg); if (pb.dash) { sv('path', { d: pb.dash, 'class': 'ln net est' }, svg); }
    labelsY(svg, f, sc.ticks, y); if (i !== last) { cross(svg, f, x(i)); } dot(svg, x(i), y(dep[i]), 'pt tot'); dot(svg, x(i), y(mkt[i]), 'pt net');
    var lines = along(idx.map(function (k) { return [x(k), y(dep[k])]; })).concat(along(idx.map(function (k) { return [x(k), y(mkt[k])]; }))), used = [];
    [[dep, '넣은 돈', 'end sub halo'], [mkt, '시세·이자', 'end halo']].forEach(function (o) { /* 이름은 제 선 끝 가까이에서 선과 다른 이름에 가장 덜 닿는 자리에 */
      var tx = o[1], w = tw(tx, 13), y0 = y(o[0][last]), x2 = x(last), best = null;
      for (var yy = 14; yy <= f.H - f.b - 4; yy += 4) {
        var c = Math.abs(yy - 4 - y0) * 0.12; lines.forEach(function (p) { if (p[0] > x2 - w - 16 && p[0] < x2 - 10 && p[1] > yy - 14 && p[1] < yy + 5) { c += 2; } }); if (used.some(function (u) { return Math.abs(u - yy) < 18; })) { c += 500; }
        if (!best || c < best.c) { best = { c: c, y: yy }; }
      }
      used.push(best.y); sv('text', { x: x2 - 12, y: best.y, 'text-anchor': 'end', 'class': o[2] }, svg).textContent = tx;
    });
    drawTip(svg, f, x(i), Math.min(y(dep[i]), y(mkt[i])), dlong(T.dates[i]) + estTag(i), vSH(dep[i]) + ' · ' + vSH(mkt[i]));
    $('keys').textContent = ''; $('keys').appendChild(monToggle());
    setHero(dlong(T.dates[idx[0]]) + ' → ' + dlong(T.dates[i]) + estTag(i), dep[i] + shr[i] + mkt[i] === 0 ? '±0' : vS(dep[i] + shr[i] + mkt[i]), '');
    var list = $('mix'); list.textContent = ''; list.classList.toggle('enter', entering); barRows(list, partRows({ dep: dep[i], shr: shr[i], mkt: mkt[i] }));
    table('넣은 돈과 시세·이자 누적', ['날짜', '넣은 돈', '시세·이자'], idx.map(function (k) { return [dlong(T.dates[k]) + estTag(k), vF(dep[k]), vF(mkt[k])]; }));
    return idx;
  }
  function drawMonth() {
    if (monBy === 'sum') { return drawSum(); }
    var T = trend, idx = [];
    T.dates.forEach(function (_, i) { if (T.month[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); return; }
    idx = inRange(idx, T);
    var i = pick(idx), f = frame(), n = idx.length;
    f.l = MONTH_L; /* 막대가 왼쪽 눈금 글자를 가리지 않게 글자 자리를 비워요 */
    var val = function (k) { return monBar(T, k); }, vals = idx.map(val);
    var fixK = idx.filter(function (k) { return !T.est[k] && T.net[k] !== null; }), last = fixK[fixK.length - 1], from = -1, avg = null; /* 평균: 확정 기록만, 최근 1년(보는 기간 안)의 실제 변화를 날수로 */
    if (fixK.length) { T.dates.forEach(function (_, k) { if (from < 0 && k >= Math.max(0, fixK[0] - 1) && T.net[k] !== null && T.t[last] - T.t[k] <= 380 * 86400000) { from = k; } }); if (from >= 0 && from < last) { avg = perMonth(T.net[last] - T.net[from], dayN(T, from, last)); } }
    var sc = scale(Math.min(0, Math.min.apply(null, vals)), Math.max(0, Math.max.apply(null, vals)), 3), ticks = sc.ticks;
    var band = (f.W - f.l - f.r) / n, bw = Math.max(2, Math.min(24, band - 2)), rr = Math.min(4, bw / 2);
    var xc = function (k) { return f.l + band * (idx.indexOf(k) + 0.5); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, '순자산 월 변화 막대 ' + n + '개');
    gridY(svg, f, ticks, y);
    var ypts = [], lastY = null; /* x축: 해가 바뀌는 첫 막대 아래 연도 */
    idx.forEach(function (k) { var yy = parts(T.dates[k]).y; if (yy === lastY) { return; } lastY = yy; ypts.push({ x: xc(k) - 10, yy: yy }); });
    yearLabels(svg, f, ypts);
    var y0 = y(0);
    idx.forEach(function (k) {
      var v = val(k), x0 = xc(k) - bw / 2, yv = y(v), h = Math.abs(yv - y0);
      if (h < 1) { h = 1; yv = v >= 0 ? y0 - 1 : y0 + 1; }
      var r = Math.min(rr, h), d;
      if (v >= 0) { d = 'M' + x0 + ',' + y0 + 'V' + (yv + r) + 'Q' + x0 + ',' + yv + ' ' + (x0 + r) + ',' + yv + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yv + ' ' + (x0 + bw) + ',' + (yv + r) + 'V' + y0 + 'Z'; }
      else { d = 'M' + x0 + ',' + y0 + 'V' + (yv - r) + 'Q' + x0 + ',' + yv + ' ' + (x0 + r) + ',' + yv + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yv + ' ' + (x0 + bw) + ',' + (yv - r) + 'V' + y0 + 'Z'; }
      var bar = sv('path', { d: d, 'class': 'bar ' + (v >= 0 ? 'up' : 'down') + (T.est[k] ? ' est' : '') + (k === i ? ' on' : '') }, svg);
      if (entering && bar.style) { bar.style.setProperty('--i', String(Math.max(0, idx.indexOf(k) - n + 30))); } /* 최근 30개가 차례로 */
    });
    var ya = avg === null ? 0 : Math.round(y(avg)) + 0.5;
    if (avg !== null) { sv('line', { x1: f.l, x2: f.W - f.r, y1: ya, y2: ya, 'class': 'ref' }, svg); }
    labelsY(svg, f, ticks, y);
    if (avg !== null) { (function () { /* 평균 글자는 막대와 덜 겹치는 자리로: 오른쪽 위 → 왼쪽 위 → 오른쪽 아래 → 왼쪽 아래(22.8.8) */
      var lw = 84, spots = [[1, -1], [0, -1], [1, 1], [0, 1]].map(function (c) {
        var x1 = c[0] ? f.W - f.r - lw : f.l + 4, tyy = c[1] < 0 ? ya - 5 : ya + 13;
        if (tyy < f.t + 10 || tyy > f.H - f.b - 2) { return { c: c, x1: x1, y: tyy, hit: 1e9 }; }
        var hit = 0; idx.forEach(function (k) { var cx = xc(k); if (cx + bw / 2 < x1 || cx - bw / 2 > x1 + lw) { return; } var a = Math.min(y0, y(val(k))), b = Math.max(y0, y(val(k))); if (b >= tyy - 12 && a <= tyy + 2) { hit++; } });
        return { c: c, x1: x1, y: tyy, hit: hit };
      });
      var bst = spots.reduce(function (b, q) { return q.hit < b.hit ? q : b; }, spots[0]);
      sv('text', { x: bst.c[0] ? f.W - f.r - 2 : f.l + 6, y: bst.y, 'text-anchor': bst.c[0] ? 'end' : 'start', 'class': 'refT halo' }, svg).textContent = (T.t[last] - T.t[from] > 330 * 86400000 ? '1년 평균 ' : '평균 ') + vSH(avg);
    })(); }
    var sv0 = val(i), real = monReal(T, i);
    drawTip(svg, f, xc(i), Math.min(y(sv0), y0), dlong(T.dates[i]) + estTag(i), sv0 === 0 ? '변화 없음' : vSH(sv0));
    var k2 = $('keys'); k2.textContent = ''; k2.appendChild(monToggle()); /* 22.9: 늘어난 때·줄어든 때 범례는 빼요(0 위·아래로 갈라져 보여요). 평균은 그래프 안 점선 이름에 */
    if (idx.some(function (q) { return T.est[q]; })) { k2.appendChild(key('sq', 'est', '예정')); }
    setHero(dlong(T.dates[i]) + estTag(i), real === 0 ? '±0' : vS(real), monSub(T, i));
    table('순자산 변화', ['날짜', '실제 변화', '한 달 기준'], idx.map(function (k) { return [dlong(T.dates[k]) + estTag(k), vS(monReal(T, k)), vS(T.month[k])]; }));
    $('mix').hidden = true;
    return idx;
  }

