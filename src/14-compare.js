  /* ---------- 화면 30: 자산 하나만 보기 · 두 날짜 비교 · 다가오는 날 선 ---------- */
  var oneA = '', cmpD = '', axT1 = 0;
  function oneTrend(name) { /* 자산 하나의 기록(적은 금액 그대로, 부모님 몫 포함). 날짜 순서는 자산별 구성과 같아요 */
    var k = -1; allA().forEach(function (a, j) { if (a.name === name && k < 0) { k = j; } }); if (k < 0) { return null; }
    var ops = recOps(); if (!ops.length) { return null; }
    var v = ops.map(function (o) { return num(valsOf(o)[k]); });
    return { dates: ops.map(function (o) { return o.date; }), t: ops.map(function (o) { return ms(o.date); }), est: ops.map(function (o) { return o.fixed === false; }), net: v, total: v, parent: v };
  }
  function oneRoi(name, i0, i1) { /* 기록 i0 뒤부터 i1까지. 통장·빚은 번 돈이 없어서 보이지 않아요 */
    var k = -1, a = null; allA().forEach(function (x, j) { if (x.name === name && k < 0) { k = j; a = x; } }); if (!a || kindOf(a).all) { return null; }
    var told = isWild(a) || a.monthly > 0 || (a.mons || []).some(function (m) { return m[1] > 0; }) || Object.keys(FL).some(function (d) { return has(FL[d], name); }); if (!told) { return null; } /* 넣은 돈을 모르는 자산은 늘어난 만큼이 다 번 돈처럼 보여서 비율을 내지 않아요 */
    var ops = recOps(), L = []; for (var j = i0 + 1; j <= i1; j++) { var p = num(valsOf(ops[j - 1])[k]), v = num(valsOf(ops[j])[k]); if (p === null && v === null) { continue; } if (!L.length && !(p > 0) && v === null) { continue; } L.push({ p: p, v: v, f: flowOf(a, p, v, ops[j - 1].date, ops[j].date) }); }
    return RULES.roi(L);
  }
  function roiText(r) { return (r.pct > 0 ? '+' : r.pct < 0 ? '−' : '') + Math.abs(Math.round(r.pct * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function recOps() { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded; }); }
  function paintHead() { /* 화면 31: 머리 제목이 곧 고르기. 추이에서만 자산을 골라요 */
    var b = $('whatK'), on = view === 'trend', t = on && oneA ? nmOf(oneA) : view === 'mix' && mixAll ? '총합' : '순자산';
    var w = $('whatT'); w.textContent = t; w.style.removeProperty('font-size'); for (var z = 20; z >= 13 && w.scrollWidth > w.clientWidth + 1; z--) { w.style.setProperty('font-size', z + 'px'); } b.disabled = !on; b.setAttribute('aria-label', on ? t + ', 누르면 다른 자산' : t);
  }
  function openWhat() {
    popOpen('what', '자산 고르기', function (body) {
      var ul = el('div', 'whL'), ops = recOps(), add = function (name, text, v) {
        var b = el('button', 'mi whI', ''); b.type = 'button'; b.setAttribute('aria-pressed', oneA === name ? 'true' : 'false');
        if (name) { b.appendChild(aIco(name)); } b.appendChild(el('span', 'mt', text)); b.appendChild(el('span', 'whV', v));
        b.onclick = function () { popClose(true); if (oneA !== name) { if (place === 'cmp') { cmpTo = (shownT || trend).dates[selGet()] || ''; } else { cmpD = ''; } oneA = name; selA = -1; selAt = -1; animNext = true; buzz(8); draw(); } var w = $('whatK'); if (w) { w.focus(); } }; ul.appendChild(b);
      };
      var ln = -1; trend.net.forEach(function (v, k) { if (v !== null) { ln = k; } });
      add('', '순자산', ln >= 0 ? vH(trend.net[ln]) : '');
      ordSort(allA().map(function (a, k) { return { a: a, k: k }; }), function (x) { return x.a.name; }).forEach(function (x) {
        var vs = ops.map(function (o) { return num(valsOf(o)[x.k]); }).filter(function (v) { return v !== null; }); if (!vs.length || !x.a.name) { return; }
        add(x.a.name, nmOf(x.a.name), vH(vs[vs.length - 1]));
      });
      body.appendChild(ul);
    });
  }
  /* ---------- 화면 32 두 날짜 비교 ----------
     그래프에 손잡이가 둘 있어요. 짚거나 끌면 가까운 쪽이 따라오고, 두 손가락을 대면 바로 두 날을 비교해요.
     cmpD = 첫째 손잡이의 날짜, 고른 날(sel) = 둘째 손잡이, cmpAct = 화살표가 움직이는 손잡이, cmpFrom = 비교하는 동안 보이는 첫날 */
  var cmpAct = 'b', cmpFrom = 0, cmpPre = '', cmpTo = '';
  /* 화면 33: 통계를 두 곳으로 나눠요. see = 그래프 보기(추이·월 변화·구성), cmp = 분석(두 날짜 비교와 이유). 맨 아래 막대로 오가요 */
  var place = 'see', seeView = 'trend';
  function goPlace(w) {
    if (w === place) { return; }
    buzz(8); tipOn = false; animNext = true;
    if (w === 'cmp') {
      var T = shownT || trend, d = T.dates[selGet()], far = shown.length && selGet() !== (tlOn() ? futLast() : shown[shown.length - 1]);
      seeView = view; place = 'cmp'; cmpD = ''; cmpTo = ''; if (view !== 'trend') { oneA = ''; }
      if (far && d) { var L = []; T.dates.forEach(function (x, k) { if (trend.dates.indexOf(x) >= 0 && (T.net ? T.net[k] !== null : true)) { L.push(x); } }); var q = L.indexOf(d); if (q > 0) { cmpD = L[q - 1]; cmpTo = d; cmpPre = ''; } } /* 지난 날을 보고 있었으면 그날과 바로 앞 기록 */
      view = 'trend';
    } else { place = 'see'; cmpD = ''; cmpTo = ''; selAt = -1; selA = -1; view = seeView; }
    draw();
  }
  function prePref() { var v = pref('asset.cmpPre', 'prev'); return /^(prev|6|12|year|all)$/.test(v) ? v : 'prev'; }
  function cmpReady(T, all) { /* 분석을 처음 열 때·자산을 바꿀 때: 보던 두 날짜가 있으면 그대로, 없으면 지난번에 고른 기간 */
    var a = T.dates.indexOf(cmpD), b = cmpTo ? T.dates.indexOf(cmpTo) : selGet();
    if (a >= 0 && b >= 0 && a !== b && all.indexOf(a) >= 0 && all.indexOf(b) >= 0) { if (cmpTo) { cmpTo = ''; cmpSet(a, b, cmpPre); } return; }
    cmpTo = ''; var p = cmpPre || prePref(), k = cmpBase(T, all, p); if (k < 0) { p = 'all'; k = all[0]; } cmpSet(k, all[all.length - 1], p);
  }
  function cmpList() { var T = shownT || trend, o = []; T.net.forEach(function (v, k) { if (v !== null && T.total[k] !== null) { o.push(k); } }); return o; }
  function cmpOpen(a, b, pre) { cmpSet(a, b, pre); draw(); }
  function cmpSet(a, b, pre) { /* a·b = 점 번호. 두 날이 너무 붙지 않게, 사이 간격에 맞춰 앞쪽을 조금 더 보여 줘요 */
    var T = shownT || trend, L = cmpList(), lo = Math.min(a, b), hi = Math.max(a, b), pos = L.indexOf(lo), span = T.t[hi] - T.t[lo];
    var f = L[Math.max(0, Math.min(pos - 1, L.length - 6))]; cmpFrom = Math.min(T.t[f], T.t[lo] - span * 0.15);
    cmpD = T.dates[a]; selSet(b); cmpAct = a < b ? 'a' : 'b'; cmpPre = pre || ''; tipOn = false; animNext = false;
  }
  function cmpBase(T, L, pre) { /* 미리 정한 기간의 첫 점. 맞는 기록이 없으면 -1 */
    var last = L[L.length - 1]; if (L.length < 2) { return -1; } if (pre === 'all') { return L[0]; } if (pre === 'prev') { return L[L.length - 2]; } if (typeof pre === 'string' && pre !== 'year') { pre = Number(pre); }
    if (pre === 'year') { var y0 = yearFrom(yearOf(T.dates[last])), r = -1; L.forEach(function (k) { if (k !== last && T.dates[k] <= y0) { r = k; } }); return r; }
    var goal = T.t[last] - pre * MON * 86400000, best = -1; L.forEach(function (k) { if (k !== last && (best < 0 || Math.abs(T.t[k] - goal) < Math.abs(T.t[best] - goal))) { best = k; } });
    return Math.abs(T.t[best] - goal) <= 45 * 86400000 ? best : -1;
  }
  function cmpMove(k) { /* 움직이는 손잡이를 k로. 두 손잡이는 같은 날에 겹치지 않아요 */
    var T = shownT || trend, a = T.dates.indexOf(cmpD), b = selGet(), me = cmpAct === 'a' ? a : b, ot = cmpAct === 'a' ? b : a;
    if (k < 0 || k === me || k === ot) { return false; } if (cmpAct === 'a') { cmpD = T.dates[k]; } else { selSet(k); } cmpPre = ''; return true;
  }
  function cmpNear(clientX) { var T = shownT || trend, a = T.dates.indexOf(cmpD), b = selGet(), k = nearestAt(clientX), pa = shown.indexOf(a), pb = shown.indexOf(b), pk = shown.indexOf(k); if (pa !== pb && pk >= 0) { cmpAct = Math.abs(pk - pa) < Math.abs(pk - pb) || (Math.abs(pk - pa) === Math.abs(pk - pb) && cmpAct === 'a') ? 'a' : 'b'; } return k; }
  function cmpRow() { /* 그래프 아래 줄: 비교 중엔 기간 대신 미리 정한 비교 */
    var on = place === 'cmp' && !!cmpD, box = $('cmpP'); $('rng').classList.toggle('hide', place === 'cmp' || cardOn() || $('charts').getAttribute('data-one') === 'flat'); box.classList.toggle('hide', !on); if (!on) { return; }
    var T = shownT || trend, L = cmpList(); box.textContent = '';
    [['prev', '지난번'], ['6', '6달'], ['12', '1년'], ['year', '올해'], ['all', '처음']].forEach(function (o) {
      var base = cmpBase(T, L, o[0]), b = el('button', '', o[1]); b.type = 'button'; b.disabled = base < 0; b.dataset.p = o[0];
      b.setAttribute('aria-pressed', cmpPre === o[0] ? 'true' : 'false'); b.setAttribute('aria-label', (o[0] === 'all' ? '처음 기록' : o[0] === 'year' ? '지난해 마지막 기록' : o[0] === 'prev' ? '바로 앞 기록' : o[1] + ' 전') + '과 지금 비교');
      b.onclick = function () { buzz(8); prefSet('asset.cmpPre', o[0]); cmpOpen(base, L[L.length - 1], o[0]); var n = box.querySelector('[data-p="' + o[0] + '"]'); if (n) { n.focus(); } }; box.appendChild(b);
    });
  }
  function cmpHead(T, lo, hi, c) { /* 큰 숫자 위 두 날짜: 누르면 그쪽 손잡이를 화살표로 옮겨요 */
    var p = $('hL'); p.textContent = '';
    [lo, hi].forEach(function (k, j) {
      var who = k === c ? 'a' : 'b', b = el('button', 'cmpDt', dlong(T.dates[k])); b.type = 'button'; b.setAttribute('aria-pressed', cmpAct === who ? 'true' : 'false'); b.setAttribute('aria-label', dlong(T.dates[k]) + ', ' + (j ? '뒤' : '앞') + ' 날짜 옮기기');
      b.onclick = function () { cmpAct = who; buzz(6); draw(); var q = $('hL').querySelectorAll('button')[j]; if (q) { q.focus(); } };
      if (j) { p.appendChild(el('span', 'cmpAr', '→')); } p.appendChild(b);
    });
  }
  function splitSum(T, lo, hi) { /* 두 날짜 사이의 넣은 돈·몫 바뀜·시세 합과 자산마다의 합(by). 하나라도 셈할 수 없으면 null */
    var r = { dep: 0, shr: 0, mkt: 0, by: Object.create(null) }, p = lo;
    for (var k = lo + 1; k <= hi; k++) {
      if (T.net[k] === null) { continue; } var q = split(T.dates[k], T.net[k] - T.net[p]); if (!q) { return null; }
      r.dep += q.dep; r.shr += q.shr; r.mkt += q.mkt; p = k; splitA(T.dates[k]).forEach(function (x) { partAdd(r.by, x); });
    }
    return r;
  }
  function partAdd(by, x) { var o = by[x.a.name] || (by[x.a.name] = { a: x.a, chg: 0, dep: 0, shr: 0, mkt: 0 }); o.chg += x.chg; o.dep += x.dep; o.shr += x.shr; o.mkt += x.mkt; }
  function partRows(q) { return [{ k: 'sp', name: '넣은 돈', d: q.dep }].concat(q.shr ? [{ k: 'sp', name: '몫 바뀜', d: q.shr }] : [], [{ k: 'sp', name: '시세·이자', d: q.mkt }]); } /* 몫 바뀜은 있을 때만 */
  function mineDiff(a, b) { /* 두 기록 사이 자산마다 내 몫이 얼마 바뀌었는지, 많이 바뀐 순서로 */
    var av = valsOf(a), bv = valsOf(b); return allA().map(function (x, k) { return { k: 'as', name: x.name, d: Math.round(selfPart(x, num(bv[k]) || 0, b.date) - selfPart(x, num(av[k]) || 0, a.date)) }; }).filter(function (q) { return q.d; }).sort(function (u, v) { return Math.abs(v.d) - Math.abs(u.d); });
  }
  function compareHero(T, c, i, one) {
    var lo = Math.min(c, i), hi = Math.max(c, i), d = T.net[hi] - T.net[lo], list = $('mix'); list.textContent = ''; list.classList.toggle('enter', entering);
    var days = dayN(T, lo, hi), avg = perMonth(d, days), pc = T.net[lo] > 0 ? Math.round(d / T.net[lo] * 1000) / 10 : null;
    setHero(dlong(T.dates[lo]) + ' → ' + dlong(T.dates[hi]), d === 0 ? '±0' : vS(d), [(avg === null ? days + '일 동안' : '한 달 평균 ' + vSH(avg)) + (pc === null ? '' : pc >= 300 ? ' · ' + (Math.round(T.net[hi] / T.net[lo] * 10) / 10).toLocaleString('ko-KR') + '배' : ' · ' + (pc > 0 ? '+' : pc < 0 ? '−' : '') + Math.abs(pc).toLocaleString('ko-KR') + '%')]);
    cmpHead(T, lo, hi, c); if (one) { peakRows(T, one, hi); return; }
    var rows = [], sp = splitSum(T, lo, hi), a = optAt(T.dates[lo]), b = optAt(T.dates[hi]);
    if (sp) { rows = partRows(sp); }
    var df = a && b ? mineDiff(a, b) : [], n = window.innerHeight < 600 ? 1 : window.innerHeight <= 700 ? 2 : 3; /* 작은 폰은 한 화면에 들어가는 만큼만 */
    if (df.length > n + 1 && n > 1 && window.innerHeight < 780) { n--; }
    if (df.length > n + 1) { rows = rows.concat(df.slice(0, n), [{ k: 'sp more', name: '나머지 ' + (df.length - n) + '개', d: df.slice(n).reduce(function (t, q) { return t + q.d; }, 0) }]); } else { rows = rows.concat(df); }
    if (rows.length) { barRows(list, rows); } else { list.appendChild(el('li', 'cap more', '자산별 기록 없음')); }
    if (df.length) { moreBtn(list, dlong(T.dates[lo]) + '부터 ' + dlong(T.dates[hi]) + '까지 자산마다 보기', function () { openParts(dshort(T.dates[lo]) + ' → ' + dshort(T.dates[hi]), sp ? Object.keys(sp.by).map(function (q) { return sp.by[q]; }) : df.map(function (q) { return { a: assetNamed(q.name), chg: q.d }; })); }); }
    peakRows(T, one, hi);
  }
  function moreBtn(list, label, go) { /* 풀이 목록 전체가 하나의 버튼이에요(줄이 얇아서 줄마다 버튼을 두지 않아요) */
    var li = el('li', 'allB'), b = el('button', '', ''); b.type = 'button'; b.id = 'partsBtn'; b.setAttribute('aria-label', label); b.onclick = go; li.appendChild(b); list.insertBefore(li, list.firstChild);
  }
  function peakRows(T, one, hi) { /* 분석 맨 아래: 뒤 날짜를 최고·최저와 견줘요. 자산 하나면 총합에서 차지하는 몫도 */
    var list = $('mix'), all = []; T.net.forEach(function (v, k) { if (v !== null && !T.est[k]) { all.push(k); } }); if (all.length < 2) { return; }
    var mx = peakOf(T), mn = all.reduce(function (b, k) { return T.net[k] < T.net[b] ? k : b; }, all[0]);
    var ds = function (k) { var p = parts(T.dates[k]); return (p.y % 100) + '년 ' + p.m + '월'; }, o = optAt(T.dates[hi]), tot = o ? recSum(valsOf(o), o.date).tot : 0;
    var add = function (n, m, v, c) { var li = el('li', 'np two st'); li.appendChild(el('span', 'nm', n)); li.lastChild.appendChild(el('span', 'stD', m)); li.appendChild(el('span', 'am' + (c ? ' ' + c : ''), v)); list.appendChild(li); };
    var dx = T.net[hi] - T.net[mx]; add('최고점보다', ds(mx), dx ? vSH(dx) : '지금이 최고', dx ? cls(dx) : ''); var pd = el('i', 'mk pkD'); pd.setAttribute('aria-hidden', 'true'); list.lastChild.firstChild.insertBefore(pd, list.lastChild.firstChild.firstChild); /* 그래프의 원과 같은 색 */
    if (one) { var q0 = T.dates.indexOf(cmpD), q1 = selGet(), rr = oneRoi(oneA, Math.min(q0, q1), Math.max(q0, q1)); if (rr) { add('넣은 돈 ' + vH(rr.base) + '에 견줘', '', (rr.gain ? vSH(rr.gain) + ' ' : '') + roiText(rr), cls(rr.gain)); } }
    var sm = hi === all[all.length - 1] ? sameAs(T, all) : null; if (sm && !sm.none) { add('지금과 같던 때', '', sameText(sm).replace('과 같음', '')); } /* 추이의 가로점선이 하던 말을 여기로 */
    if (!one) { return; }
    var dn = T.net[hi] - T.net[mn]; add('최저점보다', ds(mn), dn ? vSH(dn) : '지금이 최저', cls(dn)); if (tot > 0) { add('총합에서 차지하는 몫', '', (Math.round(T.net[hi] / tot * 1000) / 10).toLocaleString('ko-KR') + '%'); }
  }
  function memoLine(T, idx, i, one) { /* 메모가 하나라도 있으면 한 줄 자리를 늘 비워 둬요(날짜를 옮길 때 그래프 높이가 흔들리지 않게) */
    var list = $('mix'); list.textContent = ''; list.hidden = one || !idx.some(function (k) { return memoOf(T.dates[k]); }); if (list.hidden) { return; }
    var memo = memoOf(T.dates[i]), li = el('li', 'np memo'), m = el('i', 'mk' + (memo ? ' memo' : '')); m.setAttribute('aria-hidden', 'true'); li.appendChild(m); li.appendChild(el('span', 'nm', memo || '\u00a0')); if (memo) { li.setAttribute('aria-label', '메모: ' + memo); } else { li.setAttribute('aria-hidden', 'true'); } list.appendChild(li);
  }
  /* 다가오는 날: 자산 만기(시트 종료일)와 이 폰에 적어 둔 날(전역 등). 마지막 기록 뒤로는 120일 안, 그래프 폭의 1/4까지만 늘려요 */
  function myDays() { try { var a = JSON.parse(pref('asset.days', '[]')); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.n === 'string' && YMD.test(x.d); }).map(function (x) { return { n: memoClean(x.n).slice(0, 10), d: x.d }; }).filter(function (x) { return x.n; }).slice(0, 5) : []; } catch (x) { return []; } }
  function dayLines(t0, t1) {
    var ext = Math.min(120 * 86400000, Math.max((t1 - t0) * 0.25, 45 * 86400000)), out = [];
    myDays().forEach(function (x) { out.push({ t: ms(x.d), n: x.n }); });
    (D && Array.isArray(D.assets) ? D.assets : []).forEach(function (a) { if (a.end && YMD.test(a.end) && ms(a.end) > t1 && (!oneA || a.name === oneA)) { out.push({ t: ms(a.end), n: nmOf(a.name).replace(/ \(종료\)$/, '') + ' 만기' }); } });
    return out.filter(function (e) { return e.t > t0 && e.t <= t1 + ext; }).sort(function (a, b) { return a.t - b.t; }).slice(0, 8);
  }
  function evNames(svg, f, evs, xt) { /* 이름은 빈자리에만. 자리가 없으면 선만 두고 읽어 주는 말에 남겨요 */
    var boxes = []; [].forEach.call(svg.querySelectorAll('text, .sel'), function (n) { try { var b = n.getBBox(); boxes.push([b.x, b.y, b.x + b.width, b.y + b.height]); } catch (e) {} });
    evs.filter(function (e) { return e.t >= Date.now() - 86400000 || evs.length === 1; }).slice(0, 1).forEach(function (e) { /* 화면 32: 이름은 가장 가까운 하나만, 나머지는 바닥 표시만 */
      var w = tw(e.n, 12) + 4, ex = xt(e.t), done = false;
      [true, false].forEach(function (strict) { /* 먼저 다른 세로선도 피해 보고, 자리가 없으면 글자끼리만 피해요 */
        for (var yy = f.H - f.b - 14; yy > f.t + 8 && !done; yy -= 8) {
          [[ex - 4 - w, 'end', ex - 4], [ex + 4, 'start', ex + 4]].forEach(function (c) {
            if (done || c[0] < f.l || c[0] + w > f.W - 2) { return; }
            var q = [c[0] - 2, yy - 11, c[0] + w + 2, yy + 4];
            if (boxes.some(function (b) { return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] + 3 && b[3] > q[1] - 3; }) || (strict && evs.some(function (o) { var ox = xt(o.t); return o !== e && ox > q[0] && ox < q[2]; }))) { return; }
            sv('text', { x: c[2].toFixed(1), y: yy, 'text-anchor': c[1], 'class': 'evT halo' }, svg).textContent = e.n; boxes.push(q); done = true;
          });
        }
      });
    });
    if (evs.length) { svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 표시한 날: ' + evs.map(function (e) { return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0, 10)); }).join(', ')); }
  }

