  /* 월 변화 풀이(화면 22.4): 짚은 날 많이 바뀐 자산 3개. 바로 앞 기록과 비교한 금액(부모님 몫 포함 총액)이에요 */
  function optAt(date) { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded && o.date === date; })[0] || null; }
  /* 구성은 내 몫 기준이에요. '부모님'을 누르면 부모님 몫까지(총합) 봐요. 비율·목표도 같은 기준 */
  var mixAll = false;
  function mixHasPar() { return !!D && allA().some(function (a) { return a.ratio < 1 || a.excl > 0 || (a.ratioDate && a.ratio2 < 1); }); }
  function mixPart(a, v, d) { return v === null || mixAll ? v : selfPart(a, v, d); }
  function mixOrder() { /* 이름을 줄 순서: 여덟 개까지는 시트 순서, 넘으면 최근 금액이 큰 것부터(끝난 자산이 앞자리를 차지하지 않게) */
    var A = allA(), o = recList().pop(), v = o ? A.map(function (a, k) { var x = num(o.vals[k]); return x === null ? 0 : mixPart(a, x, o.date); }) : A.map(function () { return 0; }), t = RULES.topIdx(v, 8); return (t.rest.length ? t.keep.reverse() : t.keep).concat(t.rest); /* 목록은 쌓인 순서대로 위에서부터라, 큰 자산이 먼저 보이게 뒤집어요 */
  }
  function mixCats() { /* 분류별: 시트의 분류 합에서 내 몫이 아닌 만큼을 빼요 */
    if (!trend || mixAll || !mixHasPar()) { return trend; } var A = allA(), T = Object.assign({}, trend);
    T.cats = trend.cats.map(function (c) { return { name: c.name, values: c.values.slice() }; });
    trend.dates.forEach(function (d, i) {
      var o = optAt(d); if (!o) { return; } var v = valsOf(o);
      A.forEach(function (a, k) { var x = num(v[k]), off = x === null ? 0 : x - selfPart(a, x, d); if (!off) { return; } var c = T.cats.filter(function (q) { return q.name === a.cat; })[0] || T.cats.filter(function (q) { return q.name === '그 밖'; })[0]; if (c && c.values[i] !== null) { c.values[i] = Math.max(0, c.values[i] - off); } });
    });
    return T;
  }
  function mixParBtn() { var b = el('button', 'kb mixP', '부모님'); b.type = 'button'; b.setAttribute('aria-pressed', mixAll ? 'true' : 'false'); b.setAttribute('aria-label', '부모님 몫까지 보기'); b.onclick = function () { mixAll = !mixAll; animNext = true; buzz(8); draw(); }; return b; }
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
  /* 구성: 분류별(또는 자산별) 금액을 쌓은 면. 아래 목록은 짚은 날의 금액과 비율 */
  function mixToggle() { /* 분류별 ↔ 자산별 */
    var g = el('span', 'mixBy'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '구성 보기 방식');
    [['cat', '분류', '분류별'], ['asset', '자산', '자산별'], ['card', '카드', '한 장 카드']].forEach(function (o) {
      var b = el('button', 'kb', o[1]); b.type = 'button'; b.setAttribute('aria-label', o[2]); b.setAttribute('aria-pressed', mixBy === o[0] ? 'true' : 'false');
      b.onclick = function () { if (mixBy === o[0]) { return; } mixBy = o[0]; prefSet('asset.mixBy', mixBy); selA = -1; animNext = true; buzz(8); draw(); };
      g.appendChild(b);
    });
    if (mixHasPar()) { g.appendChild(mixParBtn()); }
    return g;
  }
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
    var cs = getComputedStyle(document.documentElement), cv = function (n) { return cs.getPropertyValue(n).trim(); };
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
    var tt = bare ? pct1(d.a[0].p) : vF(d.tot), tp = fitFont(x, tt, ri * 1.66, 800, side ? 18 : 28, 9, FF); say(tt, ox, cyy + tp * .62, '800 ' + tp + 'px ', INK, 'center'); var th = bare ? nmOf(d.a[0].n) : mixAll || mixDebt(d.ymd) ? '총합' : '순자산', hp = fitFont(x, th, ri * 1.5, 600, side ? 11 : 13, 9, FF); say(th, ox, cyy - tp * .5, '600 ' + hp + 'px ', MUTE, 'center');
    d.a.forEach(function (q, k) {
      var col = side ? 0 : Math.floor(k / rows), row = side ? k : k % rows, lx = side ? P + dia + gap : P + col * (colW + gap), ly = (side ? top + (zone - rh * n) / 2 : oy + dia + 24) + rh * row + rh / 2 + 4.5, pt = pct1(q.p);
      x.fillStyle = cv('--c' + q.c); x.fillRect(lx, ly - 9.5, 10, 10); say(pt, lx + colW, ly, '700 13px ', INK, 'right');
      name(q.n, lx + 16, ly, colW - 16 - x.measureText(pt).width - 8, 13);
    });
  }
  function cardCanvas(W, H, k, d, bare) { var c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); var x = c.getContext('2d'); x.scale(k, k); paintCard(x, W, H, d, bare); return c; }
  function drawCard() {
    var T = assetTrend(), idx = [], ks = $('keys'); ks.textContent = ''; cardD = null;
    if (T) { T.dates.forEach(function (_, i) { if (cardData(T, i)) { idx.push(i); } }); }
    if (!idx.length) { plotNote('자산별 기록 없음'); ks.appendChild(mixToggle()); return; }
    shownT = T; var i = pick(idx), d = cardData(T, i), p = $('plot'); cardD = d; $('mix').hidden = true;
    p.textContent = ''; var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(110, Math.min(Math.floor(p.clientHeight), Math.round(W * 1.7)));
    var c = cardCanvas(W, H, Math.max(2, Math.min(4, window.devicePixelRatio || 1)), d, true); c.className = 'cardC' + (entering ? ' enter' : ''); c.style.setProperty('width', W + 'px'); c.style.setProperty('height', H + 'px');
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', d.date + ' 자산 구성. ' + d.a.map(function (q) { return q.n + ' ' + pct1(q.p); }).join(', ')); p.appendChild(c);
    var g = el('span', 'mixBy picB'); var b1 = el('button', 'kb', '사진으로 저장'); b1.type = 'button'; b1.id = 'cardSave'; b1.setAttribute('aria-label', '갤러리에 사진으로 저장'); b1.onclick = savePic; g.appendChild(b1);
    if (canShare()) { var b2 = el('button', 'kb', '공유'); b2.type = 'button'; b2.id = 'cardShare'; b2.setAttribute('aria-label', '사진 공유'); b2.onclick = sharePic; g.appendChild(b2); }
    ks.appendChild(g); ks.appendChild(mixToggle());
    setHero(d.date, vF(d.tot), ''); /* 화면 40: 다른 탭과 같은 자리에 날짜와 총합. 원 가운데는 가장 큰 자산 */
    table('자산 구성', ['자산', '금액', '비율'], d.a.map(function (q) { return [q.n, vF(q.v), pct1(q.p)]; }));
    return idx;
  }
  function drawMix() {
    if (cardOn()) { return drawCard(); }
    var T = curA ? assetTrend() : mixCats(), C = T ? T.cats : [], idx = [], byA = curA, et = function (k) { return estTag(k, T); };
    $('keys').textContent = ''; $('keys').appendChild(mixToggle());
    if (!C.length) { plotNote(byA ? '자산별 기록 없음' : '분류 없음'); $('keys').appendChild(mixToggle()); return; }
    T.dates.forEach(function (_, i) { if (C.some(function (c) { return c.values[i] !== null; })) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); $('keys').appendChild(mixToggle()); return; }
    var many = function (k) { return C.filter(function (c) { return c.values[k] !== null && c.values[k] > 0; }).length >= 2; };
    var from = -1; idx.some(function (k, j) { if (many(k)) { from = j; return true; } return false; });
    if (from > 0) { idx = idx.slice(from); } /* 분류 없이 합계만 적던 앞쪽 기록은 빼요(한 색으로 보이면 헷갈려서) */
    idx = inRange(idx, T); shownT = T;
    var i = pick(idx), f = frame();
    var pos = function (v) { return v !== null && v > 0 ? v : 0; };
    var tops = idx.map(function (k) { return C.reduce(function (s, c) { return s + pos(c.values[k]); }, 0); });
    var sc = scale(0, Math.max.apply(null, tops), 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]];
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var shown = C.filter(function (c) { return idx.some(function (k) { return pos(c.values[k]) > 0; }); }).length;
    var svg = svgBox(f, byA ? '자산별 구성, 자산 ' + shown + '개' : '분류별 자산 구성, 분류 ' + shown + '개');
    gridY(svg, f, ticks, y); yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; }));
    var below = idx.map(function () { return 0; }), stack = sv('g', { 'class': 'stack' }, svg);
    C.forEach(function (c, ci) {
      var top = idx.map(function (k, j) { return below[j] + pos(c.values[k]); });
      var d = '';
      idx.forEach(function (k, j) { d += (j ? 'L' : 'M') + x(k).toFixed(1) + ',' + y(top[j]).toFixed(1); });
      for (var j = idx.length - 1; j >= 0; j--) { d += 'L' + x(idx[j]).toFixed(1) + ',' + y(below[j]).toFixed(1); }
      var ly = sv('path', { d: d + 'Z', 'class': 'layer c' + ci }, stack);
      if (entering && ly.style) { ly.style.setProperty('--i', String(ci)); }
      below = top;
    });
    labelsY(svg, f, ticks, y);
    if (i !== idx[idx.length - 1]) { cross(svg, f, x(i)); }
    var tot = C.reduce(function (s, c) { return s + pos(c.values[i]); }, 0);
    var pcs = shares(C.map(function (c) { return pos(c.values[i]); }), tot); /* 합이 꼭 100%가 되게 */
    var tg = byA ? Object.create(null) : targetsNow(), offN = 0; /* A9: 분류별 목표 비율 */
    if (!byA) {
      var nowPc = {}; C.forEach(function (c, k) { nowPc[c.name] = tot > 0 ? pcs[k] : 0; });
      tgArgs = { names: C.map(function (c) { return c.name; }), pc: nowPc }; /* 목표 비율은 머리의 더보기에서 */
    }
    var list = $('mix'); list.textContent = ''; list.hidden = false; list.classList.toggle('enter', entering); var li0 = 0;
    list.classList.toggle('tgt', !byA && Object.keys(tg).length > 0); /* 목표가 있으면 두 줄 */
    for (var ci = C.length - 1; ci >= 0; ci--) { /* 위에 쌓인 분류부터 */
      var v = C[ci].values[i], li = el('li', '');
      if (v === null || v <= 0) { continue; } /* 0원인 분류는 목록에서 빼요 */
      var m = el('i', 'mk sq c' + ci); m.setAttribute('aria-hidden', 'true'); li.appendChild(m);
      li.appendChild(el('span', 'nm', C[ci].name));
      li.appendChild(el('span', 'am', v === null ? '-' : vF(v)));
      li.appendChild(el('span', 'pc', tot > 0 ? pcs[ci] + '%' : ''));
      var tv = tg[C[ci].name];
      if (tv !== undefined && tot > 0) {
        var off = Math.abs(pcs[ci] - tv) > 5; if (off) { li.classList.add('off'); offN++; }
        var gap = tot * tv / 100 - v, gt = Math.abs(gap) < tot * 0.005 ? '맞음' : vH(Math.abs(gap)) + (gap > 0 ? ' 부족' : ' 넘침'); /* 목표에 맞추려면 얼마가 모자라거나 넘치는지 */
        li.children[2].appendChild(el('span', 'tg', gt)); li.children[3].appendChild(el('span', 'tg', '목표 ' + tv + '%')); /* 금액 아래에 모자란 금액, 비율 아래에 목표 */
        li.setAttribute('aria-label', C[ci].name + ' ' + vF(v) + vU() + ', ' + pcs[ci] + '%, 목표 ' + tv + '%, ' + gt + (off ? ', 5%p 넘게 벗어남' : ''));
      }
      if (li.style) { li.style.setProperty('--i', String(li0++)); }
      list.appendChild(li);
    }
    var owe = mixDebt(T.dates[i]); if (owe) { var dv = el('li', 'owe'); dv.appendChild(el('i', 'mk')); dv.appendChild(el('span', 'nm', '빚')); dv.appendChild(el('span', 'am down', vF(owe))); dv.appendChild(el('span', 'pc', '')); list.appendChild(dv); }
    drawTip(svg, f, x(i), y(tot), dlong(T.dates[i]) + et(i), (byA ? '자산 합 ' : '분류 합 ') + vH(tot));
    setHero(dlong(T.dates[i]) + et(i), vF(tot + owe), ''); /* 22.9: 가장 큰 몫은 아래 목록 첫 줄이 보여 줘요 */
    table(byA ? '자산별 구성' : '분류별 자산 구성', ['날짜'].concat(C.map(function (c) { return c.name; })), idx.map(function (k) { return [dlong(T.dates[k]) + et(k)].concat(C.map(function (c) { return vF(c.values[k]); })); }));
    return idx;
  }
