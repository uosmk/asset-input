  /* 월 변화 풀이(화면 22.4): 짚은 날 많이 바뀐 자산 3개. 바로 앞 기록과 비교한 금액(부모님 몫 포함 총액)이에요 */
  function optAt(date) { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded && o.date === date; })[0] || null; }
  /* 비중도 지금 고른 쪽(순자산이면 내 몫, 총합이면 전부)으로 셈해요 */
  function mixPart(a, v, d) { return v === null || balTot ? v : selfPart(a, v, d); }
  function mixOrder() { /* 이름을 줄 순서: 여덟 개까지는 시트 순서, 넘으면 최근 금액이 큰 것부터(끝난 자산이 앞자리를 차지하지 않게) */
    var A = allA(), o = recList().pop(), v = o ? A.map(function (a, k) { var x = num(o.vals[k]); return x === null ? 0 : mixPart(a, x, o.date); }) : A.map(function () { return 0; }), t = RULES.topIdx(v, 8); return (t.rest.length ? t.keep.reverse() : t.keep).concat(t.rest); /* 목록은 쌓인 순서대로 위에서부터라, 큰 자산이 먼저 보이게 뒤집어요 */
  }
  function mixCats() { /* 분류별: 시트의 분류 합에서 내 몫이 아닌 만큼을 빼요 */
    if (!trend || balTot || !hasShare()) { return trend; } var A = allA(), T = Object.assign({}, trend);
    T.cats = trend.cats.map(function (c) { return { name: c.name, values: c.values.slice() }; });
    trend.dates.forEach(function (d, i) {
      var o = optAt(d); if (!o) { return; } var v = valsOf(o);
      A.forEach(function (a, k) { var x = num(v[k]), off = x === null ? 0 : x - selfPart(a, x, d); if (!off) { return; } var c = T.cats.filter(function (q) { return q.name === a.cat; })[0] || T.cats.filter(function (q) { return q.name === '그 밖'; })[0]; if (c && c.values[i] !== null) { c.values[i] = Math.max(0, c.values[i] - off); } });
    });
    return T;
  }
  /* 자산별 구성(화면 22.4): 기록 날짜마다 자산 금액을 쌓아요. 8개가 넘으면 최근 금액이 큰 일곱 개와 '그 밖'(색이 겹치지 않게) */
  function assetTrend() {
    var A = allA(), ops = (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded; });
    if (!ops.length || !A.length) { return null; }
    var keep = A.length > 8 ? 7 : A.length, T = { dates: [], t: [], est: [], cats: [] };
    var O = T.src = mixOrder(); O.slice(0, keep).forEach(function (j) { T.cats.push({ name: nmOf(A[j].name), values: [] }); });
    if (A.length > keep) { T.cats.push({ name: '그 밖', values: [] }); }
    ops.forEach(function (o) {
      var v = valsOf(o); T.dates.push(o.date); T.t.push(ms(o.date)); T.est.push(o.fixed === false);
      for (var k = 0; k < keep; k++) { T.cats[k].values.push(mixPart(A[O[k]], num(v[O[k]]), o.date)); }
      if (A.length > keep) { var r = 0, any = false; for (var q = keep; q < A.length; q++) { var x = mixPart(A[O[q]], num(v[O[q]]), o.date); if (x !== null) { r += x; any = true; } } T.cats[keep].values.push(any ? r : null); }
    });
    return T;
  }

  function mixDebt(date) { var o = optAt(date), t = 0; if (o) { var v = valsOf(o); allA().forEach(function (a, k) { var x = num(v[k]); if (x !== null && x < 0) { t += mixPart(a, x, date); } }); } return Math.round(t); } /* 그날 빚(음수). 비율에는 넣지 않고 따로 한 줄 */
  /* 화면 35 자산 카드: 자산별 원그래프(가운데 총합)와 분류 막대를 한 장에. 화면의 카드와 저장되는 사진을 같은 함수가 그려요.
     화면 36: 바탕·글자·자산 색은 지금 앱 화면 모드의 색 그대로. 화면에서는 제목을 위 큰 글씨가 맡고, 사진에는 제목과 날짜가 들어가요 */
  var CARD_G = [.9, .58, .36, .22, .13], cardD = null;
  function cardData(T, i) {
    var date = T.dates[i], a = [], tot = 0, ti = trend.dates.indexOf(date), c = [];
    T.cats.forEach(function (q, k) { var v = q.values[i]; if (v !== null && v > 0) { a.push({ n: q.name, v: v, c: k % 8 }); tot += v; } });
    if (!(tot > 0)) { return null; }
    var pa = shares(a.map(function (q) { return q.v; }), tot, 1000); a.forEach(function (q, k) { q.p = pa[k] / 10; }); a.sort(function (x, y) { return y.v - x.v; });
    if (ti >= 0) { mixCats().cats.forEach(function (q) { var v = q.values[ti]; if (v !== null && v > 0) { c.push({ n: q.name, v: v }); } }); }
    var ct = c.reduce(function (m, q) { return m + q.v; }, 0), pc = shares(c.map(function (q) { return q.v; }), ct, 1000); c.forEach(function (q, k) { q.p = pc[k] / 10; }); c.sort(function (x, y) { return y.v - x.v; });
    return { date: dlong(date) + estTag(i, T), ymd: date, tot: tot, a: a, c: c };
  }
  function pct1(p) { return p.toFixed(1) + '%'; }
  function fitFont(x, t, w, wt, px, min, FF) { for (; px > min; px -= 0.5) { x.font = wt + ' ' + px + 'px ' + FF; if (x.measureText(t).width <= w) { break; } } x.font = wt + ' ' + px + 'px ' + FF; return px; }
  function paintCard(x, W, H, d, bare) {
    var cs = getComputedStyle($('charts')), cv = function (n) { return cs.getPropertyValue(n).trim(); };
    var FF = getComputedStyle(document.body).fontFamily || 'sans-serif', INK = cv('--ink'), MUTE = cv('--mute'), BG = cv('--paper'), P = bare ? 0 : 20, R = W - P, gap = 24, colW = (R - P - gap) / 2;
    var say = function (t, px, py, font, col, al) { x.font = font + FF; x.fillStyle = col; x.textAlign = al || 'left'; x.fillText(t, px, py); };
    var name = function (t, px, py, w, mx) { var np = fitFont(x, t, w, 600, mx, 9, FF), nm = t; while (nm.length > 1 && x.measureText(nm).width > w) { nm = nm.replace(/…$/, '').slice(0, -1) + '…'; } say(nm, px, py, '600 ' + np + 'px ', MUTE); };
    x.textBaseline = 'alphabetic'; x.fillStyle = BG; x.fillRect(0, 0, W, H);
    if (!bare) { say('자산 구성', P, P + 14, '750 16px ', INK); say(d.date, R, P + 14, '600 12px ', MUTE, 'right'); }
    /* 아래: 분류 막대. 이름이 한 줄에 들어가면 한 줄로, 아니면 위 자산 이름과 같은 두 칸으로 */
    x.font = '600 12px ' + FF; var m = d.c.length, ws = d.c.map(function (q) { return x.measureText(q.n + ' ' + pct1(q.p)).width + 14; }), one = ws.reduce(function (a, b) { return a + b; }, 0) + (m - 1) * 12 <= R - P, cr = one ? Math.min(1, m) : Math.ceil(m / 2);
    var by = m ? H - P - cr * 22 - 14 : H - P, bx = P, bw = R - P - (m - 1) * 2;
    var sq = function (k, px, py, z) { x.globalAlpha = CARD_G[Math.min(k, CARD_G.length - 1)]; x.fillStyle = INK; x.fillRect(px, py, z, z === 8 ? 8 : 10); x.globalAlpha = 1; };
    d.c.forEach(function (q, k) { var w = Math.max(1, bw * q.p / 100); sq(k, bx, by, w === 8 ? 8.01 : w); bx += w + 2; });
    if (one) { var cx = P; d.c.forEach(function (q, k) { sq(k, cx, by + 20, 8); say(q.n + ' ' + pct1(q.p), cx + 14, by + 28, '600 12px ', MUTE); cx += ws[k] + 12; }); }
    else { d.c.forEach(function (q, k) { var lx = P + Math.floor(k / cr) * (colW + gap), ly = by + 28 + (k % cr) * 22; sq(k, lx, ly - 8, 8); say(pct1(q.p), lx + colW, ly, '600 12px ', MUTE, 'right'); name(q.n, lx + 14, ly, colW - 14 - x.measureText(pct1(q.p)).width - 8, 12); }); }
    /* 가운데: 세로가 넉넉하면 원 아래 두 칸 이름, 모자라면 원 옆 한 칸 이름 */
    var top = bare ? 8 : P + 34, zone = by - 24 - top, n = d.a.length, rows = Math.ceil(n / 2), rh = Math.max(24, Math.min(32, (zone - (R - P) * .78 - 24) / rows)), dia = Math.min((R - P) * .78, zone - rows * rh - 24), side = dia < 140;
    if (side) { dia = Math.min(zone, (R - P) * .46); colW = R - (P + dia + gap); rh = Math.min(30, zone / n); }
    var used = dia + 24 + rows * rh, oy = top + Math.max(0, (zone - used) / 2), ox = side ? P + dia / 2 : W / 2, cyy = side ? top + zone / 2 : oy + dia / 2, ro = dia / 2, ri = ro * .64, ang = -Math.PI / 2;
    d.a.forEach(function (q) { var e = ang + q.v / d.tot * Math.PI * 2; x.beginPath(); x.arc(ox, cyy, ro, ang, e); x.arc(ox, cyy, ri, e, ang, true); x.closePath(); x.fillStyle = cv('--c' + q.c); x.fill(); if (n > 1) { x.lineWidth = q.v / d.tot < .01 ? .5 : 2; x.strokeStyle = BG; x.stroke(); } ang = e; });
    var tt = bare ? pct1(d.a[0].p) : vF(d.tot), tp = fitFont(x, tt, ri * 1.66, 800, side ? 18 : 28, 9, FF); say(tt, ox, cyy + tp * .62, '800 ' + tp + 'px ', INK, 'center'); var th = bare ? nmOf(d.a[0].n) : balTot || mixDebt(d.ymd) ? '총합' : '순자산', hp = fitFont(x, th, ri * 1.5, 600, side ? 11 : 13, 9, FF); say(th, ox, cyy - tp * .5, '600 ' + hp + 'px ', MUTE, 'center');
    d.a.forEach(function (q, k) {
      var col = side ? 0 : Math.floor(k / rows), row = side ? k : k % rows, lx = side ? P + dia + gap : P + col * (colW + gap), ly = (side ? top + (zone - rh * n) / 2 : oy + dia + 24) + rh * row + rh / 2 + 4.5, pt = pct1(q.p);
      x.fillStyle = cv('--c' + q.c); x.fillRect(lx, ly - 9.5, 10, 10); say(pt, lx + colW, ly, '700 13px ', INK, 'right');
      name(q.n, lx + 16, ly, colW - 16 - x.measureText(pt).width - 8, 13);
    });
  }
  function cardCanvas(W, H, k, d, bare) { var c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); var x = c.getContext('2d'); x.scale(k, k); paintCard(x, W, H, d, bare); return c; }
