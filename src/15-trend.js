  /* 추이: 순자산(먹색 선과 옅은 면) + 총합(회색 선). 둘 사이가 부모님 몫 */
  function drawTrend() {
    var one = !!oneA, T = one ? oneTrend(oneA) : trend, idx = []; /* 화면 30: one = 자산 하나만(총합·목표·메모 없이 그 자산 금액만) */
    if (!T) { oneA = ''; curA = false; one = false; T = trend; }
    if (!one && place === 'see' && tlOn()) { return tlDraw(); }
    shownT = T;
    T.dates.forEach(function (_, i) { if (T.net[i] !== null && T.total[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); return; }
    var all = idx, cmp = place === 'cmp';
    if (cmp && all.length < 2) { cmpD = ''; setHero('', '', ''); plotNote('기록이 두 번 이상이면 비교할 수 있어요'); return; }
    if (cmp) { cmpReady(T, all); }
    if (cmp) { idx = all.filter(function (k) { return T.t[k] >= cmpFrom; }); if (idx.length < 2) { idx = all; } } else { cmpD = ''; idx = inRange(all, T); }
    if (one && !cmp && oneFlat(T, all)) { return oneNums(T, all); }
    var i = pick(idx), f = frame(); if (cmp) { f.b = 40; } /* 달과 해 두 줄 자리 */ var gl = one || cmp ? null : goalNow(); /* 화면 32: 비교 중엔 선 하나와 두 날만(총합·목표·만기·같은 금액 점선은 쉬어요) */
    var hi = Math.max.apply(null, idx.map(function (k) { return cmp ? T.net[k] : Math.max(T.total[k], T.net[k]); }));
    var mn0 = Math.min.apply(null, idx.map(function (k) { return T.net[k]; })), lo = cmp && mn0 > 0 ? Math.max(0, mn0 - (hi - mn0) * 0.35) : Math.min(0, mn0); /* 비교는 짧은 기간의 차이도 보이게 아래를 조금 잘라요(눈금에 그대로 적혀요) */
    if (gl !== null && gl > hi && gl <= hi * 1.6) { hi = gl; } /* 목표가 가까우면 그래프 안에 목표선이 보이게 */
    var sc = scale(lo, hi, 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]], evs = cmp ? [] : dayLines(t0, t1);
    evs.forEach(function (e) { t1 = Math.max(t1, e.t); }); axT1 = t1; /* 화면 30: 다가오는 만기까지 그래프를 조금 늘려요 */
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var xt = function (tt) { return f.l + 4 + (t1 === t0 ? 0.5 : (tt - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, (one ? nmOf(oneA) + ' 추이, ' : '총합과 순자산 추이, ') + dlong(T.dates[idx[0]]) + '부터 ' + dlong(T.dates[idx[idx.length - 1]]) + '까지');
    gridY(svg, f, ticks, y); if (cmp) { monthLabels(svg, f, idx.map(function (k) { var d = parts(T.dates[k]); return { x: x(k), y: d.y, m: d.m }; })); } else { yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; })); }
    var base = y(Math.max(0, sc.a)), fix = idx.filter(function (k) { return !T.est[k]; });
    var pT = one || cmp ? {} : estPaths(idx, x, y, T.total), pN = estPaths(idx, x, y, T.net, T);
    evs.forEach(function (e) { sv('line', { x1: xt(e.t).toFixed(1), x2: xt(e.t).toFixed(1), y1: f.H - f.b - 8, y2: f.H - f.b, 'class': 'evL' }, svg); });
    gradient(svg);
    if (fix.length > 1) { sv('path', { d: pN.solid + 'L' + x(fix[fix.length - 1]).toFixed(1) + ',' + base + 'L' + x(fix[0]).toFixed(1) + ',' + base + 'Z', 'class': 'wash' }, svg); }
    if (pT.solid) { sv('path', { d: pT.solid, 'class': 'ln tot draw', pathLength: 1 }, svg); }
    if (pT.dash) { sv('path', { d: pT.dash, 'class': 'ln tot est' }, svg); }
    if (pN.solid) { sv('path', { d: pN.solid, 'class': 'ln net draw', pathLength: 1 }, svg); }
    if (pN.dash) { sv('path', { d: pN.dash, 'class': 'ln net est' }, svg); }
    if (gl !== null && gl >= sc.a && gl <= sc.b) { /* 목표선: 점선, 이름은 왼쪽 위 */
      var yg = Math.round(y(gl)) + 0.5;
      sv('line', { x1: f.l, x2: f.W - f.r, y1: yg, y2: yg, 'class': 'goal' }, svg);
      sv('text', { x: f.l + 6, y: yg - 6, 'class': 'goalT halo' }, svg).textContent = T.net[idx[idx.length - 1]] < gl ? '목표까지 ' + vH(gl - T.net[idx[idx.length - 1]]) : '목표 ' + vH(gl);
    }
    var same = cmp ? null : sameAs(T, all), ys = same ? Math.round(y(same.v)) + 0.5 : 0, xl = x(idx[idx.length - 1]), inView = !!same && same.t !== null && same.t >= t0; /* 화면 29: 지금 금액 가로점선 */
    if (same) { sv('line', { x1: f.l, x2: xl, y1: ys, y2: ys, 'class': 'same' }, svg); svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 지금 ' + (one ? '금액' : '순자산') + ': ' + sameText(same)); }
    labelsY(svg, f, ticks, y);
    if (!one) { idx.forEach(function (k) { /* A3: 메모가 있는 날은 바닥에 작은 표시 */
      if (!memoOf(T.dates[k])) { return; }
      sv('path', { d: 'M' + x(k).toFixed(1) + ',' + (f.H - f.b - 1) + 'l3,-4l-3,-4l-3,4Z', 'class': 'mtick' }, svg);
    }); }
    var last = idx[idx.length - 1], cm = cmp ? T.dates.indexOf(cmpD) : -1;
    if (cm >= 0) {
      var bx1 = Math.min(x(cm), x(i)), bx2 = Math.max(x(cm), x(i)); sv('rect', { x: bx1.toFixed(1), y: f.t - 6, width: (bx2 - bx1).toFixed(1), height: f.H - f.b - f.t + 6, 'class': 'cmpB' }, svg);
      [[cm, 'a'], [i, 'b']].forEach(function (h) { /* 손잡이: 세로선 + 바닥의 둥근 손잡이(움직이는 쪽은 진하게) */
        var hx = x(h[0]), g = sv('g', { 'class': 'grip' + (cmpAct === h[1] ? ' on' : '') }, svg); sv('line', { x1: hx, x2: hx, y1: f.t - 6, y2: f.H - f.b }, g); sv('circle', { cx: hx, cy: f.H - f.b, r: 8 }, g); sv('path', { d: 'M' + (hx - 2).toFixed(1) + ',' + (f.H - f.b - 3) + 'v6M' + (hx + 2).toFixed(1) + ',' + (f.H - f.b - 3) + 'v6' }, g);
        dot(svg, hx, y(T.net[h[0]]), 'pt net');
      });
      var near = bx2 - bx1 < 84, lft = x(cm) < x(i) ? cm : i, rgt = lft === cm ? i : cm; /* 두 금액: 왼쪽 날은 왼쪽으로, 오른쪽 날은 오른쪽으로 붙여 서로 안 겹치게 */
      [[lft, near ? 'end' : 'start', near ? -12 : 0], [rgt, near ? 'start' : 'end', near ? 12 : 0]].forEach(function (q) {
        var w = tw(vH(T.net[q[0]]), 13), qx = x(q[0]) + q[2], an = q[1]; if (an === 'end' && qx - w < f.l) { an = 'start'; qx = f.l + 2; } if (an === 'start' && qx + w > f.W - 2) { an = 'end'; qx = f.W - 2; }
        var qy = y(T.net[q[0]]) - 16; if (near && Math.abs(y(T.net[lft]) - y(T.net[rgt])) < 18 && q[0] === rgt && an === 'end') { qy -= 16; } sv('text', { x: qx.toFixed(1), y: Math.max(13, qy).toFixed(1), 'text-anchor': an, 'class': 'end halo' }, svg).textContent = vH(T.net[q[0]]);
      });
      var pk = peakOf(T); if (idx.indexOf(pk) >= 0) { sv('circle', { cx: x(pk).toFixed(1), cy: y(T.net[pk]).toFixed(1), r: 6.5, 'class': 'peakP' }, svg); svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 최고점 ' + dlong(T.dates[pk])); }
    } else if (i !== last) { cross(svg, f, x(i)); } /* 가장 최근 날엔 세로선이 필요 없어요 */
    if (cm < 0) { dot(svg, x(i), y(T.net[i]), T.est[i] ? 'pt est' : 'pt net'); }
    var k = $('keys'); k.textContent = '';
    if (!one && !cmp) { /* 화면 31: 그래프 안 글자는 총합·목표·같은 금액이던 날만. 순자산은 위 큰 숫자에 있어요 */
      var ty = Math.max(14, y(T.total[last]) - 10), gy = gl !== null && gl >= sc.a && gl <= sc.b ? y(gl) : -99;
      if (!(gy > ty - 14 && gy < ty + 5)) { sv('text', { x: x(last), y: ty, 'text-anchor': 'end', 'class': 'end sub halo' }, svg).textContent = '총합 ' + vH(T.total[last]); }
    }
    var lines = along(idx.map(function (q) { return [x(q), y(T.net[q])]; })).concat(one || cmp ? [] : along(idx.map(function (q) { return [x(q), y(T.total[q])]; })));
    if (same) {
      var xs = inView ? f.l + 4 + (same.t - t0) / (t1 - t0) * (f.W - f.l - f.r - 4) : null;
      drawSame(svg, f, same, sameText(same), f.l, f.W - f.r, ys, xs, lines);
    }
    if (!cmp) { drawTip(svg, f, x(i), Math.min(y(T.total[i]), y(T.net[i])), dlong(T.dates[i]) + estTag(i), (one ? '' : '순자산 ') + vH(T.net[i])); }
    if (idx.some(function (q) { return T.est[q]; })) { var ke = key('dash', '', '예정'); ke.setAttribute('aria-label', '예정, 그날이 되면 확정'); k.appendChild(ke); }
    evNames(svg, f, evs, xt);
    var prev = all.indexOf(i) > 0 ? all[all.indexOf(i) - 1] : -1, ya = yearAgo(i, T.net, T); /* 기간 밖의 앞 기록과도 비교해요 */
    /* 22.9: 큰 숫자 아래는 한 줄만(지난번·1년 전). 총합·부모님 몫·기간 변화는 선 끝 이름과 짚기 말풍선·읽어 주는 표에 있어요 */
    var s1 = (prev >= 0 ? '지난번 ' + vSH(T.net[i] - T.net[prev]) : '첫 기록') + (ya >= 0 ? ' · 1년 전 ' + vSH(T.net[i] - T.net[ya]) : '');
    if (cm >= 0) { compareHero(T, cm, i, one); }
    else {
      var ro = one ? oneRoi(oneA, all[0] > 0 ? all[0] - 1 : 0, i) : null; if (ro && Math.abs(ro.pct) >= 0.05) { s1 = '넣은 돈의 ' + roiText(ro) + ' · ' + s1; } /* 자산 하나: 얼마나 벌었는지 */
      setHero(dlong(T.dates[i]) + estTag(i, T), vF(T.net[i]), s1);
      if (one) { oneFacts(T, all, i); } else { memoLine(T, idx, i, one); } /* 화면 33: 풀이는 분석으로. 여기는 그날 메모만 */
    }
    if (one) { table(nmOf(oneA) + ' 추이', ['날짜', '금액'], idx.map(function (k3) { return [dlong(T.dates[k3]) + estTag(k3, T), vF(T.net[k3])]; })); return idx; }
    table('총합과 순자산 추이', ['날짜', '순자산', '총합', '부모님 몫'], idx.map(function (k2) { return [dlong(T.dates[k2]) + estTag(k2), vF(T.net[k2]), vF(T.total[k2]), vF(T.parent[k2])]; }));
    return idx;
  }

