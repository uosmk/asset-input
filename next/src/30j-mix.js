  /* ---------- 다음 버전 10: 구성은 내 돈 기준, 큰 자산부터 ----------
     비율과 목표에 부모님 몫이 섞이지 않게 기본은 내 몫. '부모님 몫'을 누르면 총합으로 봐요.
     자산이 여덟 개를 넘으면 지금 금액이 큰 일곱 개에 이름을 줘요(끝난 자산이 앞자리를 차지하지 않게) */
  var mixAll = false;
  function mixHasPar() { return !!D && allA().some(function (a) { return a.ratio < 1 || a.excl > 0 || (a.ratioDate && a.ratio2 < 1); }); }
  function mixPart(a, v, d) { return v === null || mixAll ? v : selfPart(a, v, d); }
  function mixOrder() {
    var A = allA(), all = A.map(function (_, i) { return i; }), o; if (A.length <= 8) { return all; } o = recList().pop(); if (!o) { return all; }
    return all.sort(function (x, y) { return (num(o.vals[y]) || 0) - (num(o.vals[x]) || 0) || x - y; });
  }
  function mixCats() { /* 분류별: 시트의 분류 합에서 내 몫이 아닌 만큼을 빼요 */
    if (!trend || mixAll || !mixHasPar()) { return trend; } var A = allA(), T = {}; Object.keys(trend).forEach(function (k) { T[k] = trend[k]; });
    T.cats = trend.cats.map(function (c) { return { name: c.name, values: c.values.slice() }; });
    trend.dates.forEach(function (d, i) { var o = optAt(d); if (!o) { return; } var v = valsOf(o); A.forEach(function (a, k) { var x = num(v[k]); if (x === null) { return; } var off = x - selfPart(a, x, d); if (off) { T.cats.forEach(function (c) { if (c.name === a.cat && c.values[i] !== null) { c.values[i] = Math.max(0, c.values[i] - off); } }); } }); }); return T;
  }
  function mixParBtn() { var b = el('button', 'kb mixP', '부모님 몫'); b.type = 'button'; b.setAttribute('aria-pressed', mixAll ? 'true' : 'false'); b.setAttribute('aria-label', '부모님 몫까지 보기'); b.onclick = function () { mixAll = !mixAll; animNext = true; buzz(8); draw(); }; return b; }
  function restRow(df, n) { /* 분석: 다 못 보인 자산은 '나머지'로 묶어 합이 맞게. 누르면 모두 */
    var r = df.slice(n); if (!r.length) { return []; } if (r.length === 1) { return r; }
    return [{ k: 'rest', name: '나머지 ' + r.length + '개', d: r.reduce(function (s, x) { return s + x.d; }, 0), all: df }];
  }
  function openRest(df) { popOpen('rest', '자산별 변화', function (body, btns) { df.forEach(function (x) { var l = el('div', 'np two st fact restL'), n = el('span', 'nm', ''); n.appendChild(aIco(x.name)); n.appendChild(el('span', '', nmOf(x.name))); l.appendChild(n); l.appendChild(el('span', 'am ' + cls(x.d), vSH(x.d))); body.appendChild(l); }); btns.appendChild(popBtn('닫기', 'ghost', function () { popClose(); })); }); }
