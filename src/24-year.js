  function editFromChart(oi) {
    if (busy || !D || !D.options[oi]) { return; }
    var same = cur && D.options[oi] === cur && mode === 'edit';
    closeCharts();
    setTimeout(function () { /* 그래프 닫기(뒤로 가기)가 끝난 뒤에 열어요 */
      if (same) { showReview(); } else { lastSave = null; wantReview = true; openDate(oi); }
    }, 120);
  }

  /* 한 해 돌아보기. 1월 1일 기록은 지난해의 마지막이자 새해의 처음이라, 한 해 = 1월 1일(또는 그 앞 마지막 기록)부터 다음 1월 1일(또는 그 앞 마지막 기록)까지예요 */
  function yearFrom(y) { return y + '-01-01'; }
  function yearOf(d) { var y = parts(d).y; return d === yearFrom(y) ? y - 1 : y; }
  function yearFx() { var o = []; if (trend) { trend.dates.forEach(function (d, k) { if (!trend.est[k] && trend.net[k] !== null) { o.push(k); } }); } return o; }
  function yearSpan(fx, y) { /* [처음 점, 끝 점]. 그해 기록이 모자라면 null */
    var T = trend, b = -1, e = -1; fx.forEach(function (k) { if (T.dates[k] <= yearFrom(y)) { b = k; } if (yearOf(T.dates[k]) === y) { if (b < 0) { b = k; } e = k; } });
    return e > b && b >= 0 ? [b, e] : null;
  }
  function yearList() { var fx = yearFx(), o = []; if (fx.length) { for (var y = yearOf(trend.dates[fx[0]]); y <= yearOf(trend.dates[fx[fx.length - 1]]); y++) { if (yearSpan(fx, y)) { o.push(y); } } } return o; }
  function yearSum(y) {
    var T = trend, fx = yearFx(), sp = yearSpan(fx, y); if (!sp) { return null; }
    var b = sp[0], e = sp[1], chg = T.net[e] - T.net[b], r = { y: y, from: T.dates[b], to: T.dates[e], chg: chg, pct: T.net[b] > 0 ? chg / T.net[b] * 100 : null, dep: 0, shr: 0, mkt: 0, by: Object.create(null), sp: false, best: -1, avg: perMonth(chg, dayN(T, b, e)), gain: [] };
    fx.forEach(function (k) {
      if (k <= b || k > e) { return; }
      var p = prevFix(T, k), s = p >= 0 ? split(T.dates[k], T.net[k] - T.net[p]) : null;
      if (s) { r.dep += s.dep; r.shr += s.shr; r.mkt += s.mkt; r.sp = true; splitA(T.dates[k]).forEach(function (x) { partAdd(r.by, x); }); }
      if (p >= 0 && dayN(T, p, k) >= 27 && T.month[k] !== null && (r.best < 0 || monBar(T, k) > monBar(T, r.best))) { r.best = k; }
    });
    /* 가장 많이 번 자산과 잃은 자산: 넣은 돈을 뺀 시세·이자(내 몫)로. 적금을 많이 넣은 것은 '번 것'이 아니에요 */
    var g = Object.keys(r.by).map(function (n) { return { name: n, d: Math.round(r.by[n].mkt) }; }).sort(function (u, v) { return v.d - u.d; });
    r.gain = g.filter(function (q) { return q.d > 0; }).slice(0, 2); r.lost = g.filter(function (q) { return q.d < 0; }).slice(-1); /* 폰 한 줄에 들게 번 것 두 개, 잃은 것 하나 */
    return r;
  }
  function openYear() {
    if (!D) { return; }
    var go = function () {
      var ys = yearList(), last = ys[ys.length - 1], y = last;
      if (parts(D.today).m === 1 && ys.indexOf(parts(D.today).y - 1) >= 0) { y = parts(D.today).y - 1; } /* 1월에는 지난해부터 */
      popOpen('year', '돌아보기', function (body, btns) {
        var r0 = null;
        var paint = function () {
          var r = r0 = ys.length ? yearSum(y) : null; body.textContent = ''; $('popT').textContent = r ? y + '년' : '돌아보기';
          if (!r) { body.appendChild(el('p', 'popP', '기록이 더 필요해요')); return; }
          if (ys.length > 1) {
            var sm = ys.slice(-4).map(yearSum), top = Math.max.apply(null, sm.map(function (q) { return Math.abs(q.chg); })) || 1, g = el('div', 'yrB'); /* 해마다 막대. 막대가 곧 해 고르기 */ g.setAttribute('role', 'group'); g.setAttribute('aria-label', '해 고르기');
            sm.forEach(function (s) { var q = s.y, b = el('button', '', ''), h = el('i', s.chg < 0 ? 'm' : ''); b.type = 'button'; b.appendChild(el('span', 'v', vSH(s.chg))); h.style.height = hid() ? '8px' : Math.max(4, Math.round(Math.abs(s.chg) / top * 64)) + 'px'; b.appendChild(h); b.appendChild(el('span', 'y', String(q))); b.setAttribute('aria-pressed', q === y ? 'true' : 'false'); b.onclick = function () { if (q === y) { return; } y = q; buzz(6); paint(); body.querySelector('[aria-pressed="true"]').focus(); }; g.appendChild(b); });
            body.appendChild(g);
          }
          body.appendChild(el('p', 'yrV ' + cls(r.chg), r.chg === 0 ? '±0' : vS(r.chg)));
          if (r.pct !== null) { body.appendChild(el('p', 'yrS ' + cls(r.chg), (r.pct >= 0 ? '+' : '−') + Math.abs(Math.round(r.pct * 10) / 10) + '%')); }
          var dl = el('ul', 'yrL');
          var add = function (k, v, c) { var li = el('li', ''); li.appendChild(el('span', 'k', k)); li.appendChild(el('span', 'v' + (c ? ' ' + c : ''), v)); dl.appendChild(li); };
          if (r.sp) { add('넣은 돈', vSH(r.dep), cls(r.dep)); if (r.shr) { add('몫 바뀜', vSH(r.shr), cls(r.shr)); } add('시세·이자', r.mkt === 0 ? '0' : vSH(r.mkt), cls(r.mkt)); }
          if (r.avg !== null) { add('한 달 평균', vSH(r.avg), cls(r.avg)); }
          var bv = r.best >= 0 ? monBar(trend, r.best) : 0; if (bv > 0) { add('최고', parts(addDays(trend.dates[r.best], -1)).m + '월 ' + vSH(bv), cls(bv)); }
          [[r.gain, '번 자산'], [r.lost, '잃은 자산']].forEach(function (z) { if (z[0].length) { add(z[1], z[0].map(function (q) { return nmOf(q.name) + ' ' + vSH(q.d); }).join('\n'), ''); } });
          body.appendChild(dl);
        };
        paint();
        btns.appendChild(popBtn('통계 보기', 'save', function () { popClose(true); openCharts('', r0 ? r0.from : '', r0 ? r0.to : ''); }));
      });
    };
    if (trend) { go(); return; }
    var v = VIA; getTrend().then(function () { VIA = v; go(); VIA = ''; });
  }

