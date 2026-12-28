  /* ---------- 자산 하나의 기록과 셈 ---------- */
  function oneRoi(name, i0, i1) { /* 기록 i0 뒤부터 i1까지. 통장·빚은 번 돈이 없어서 보이지 않아요 */
    var k = -1, a = null; allA().forEach(function (x, j) { if (x.name === name && k < 0) { k = j; a = x; } }); if (!a || kindOf(a).all) { return null; }
    var told = isWild(a) || a.monthly > 0 || (a.mons || []).some(function (m) { return m[1] > 0; }) || Object.keys(FL).some(function (d) { return has(FL[d], name); }); if (!told) { return null; } /* 넣은 돈을 모르는 자산은 늘어난 만큼이 다 번 돈처럼 보여서 비율을 내지 않아요 */
    var ops = recOps(), L = []; for (var j = i0 + 1; j <= i1; j++) { var p = num(valsOf(ops[j - 1])[k]), v = num(valsOf(ops[j])[k]); if (p === null && v === null) { continue; } if (!L.length && !(p > 0) && v === null) { continue; } L.push({ p: p, v: v, f: flowOf(a, p, v, ops[j - 1].date, ops[j].date) }); }
    return RULES.roi(L);
  }
  function roiText(r) { return (r.pct > 0 ? '+' : r.pct < 0 ? '−' : '') + Math.abs(Math.round(r.pct * 10) / 10).toLocaleString('ko-KR') + '%'; }
  function recOps() { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded; }); }
  function partAdd(by, x) { var o = by[x.a.name] || (by[x.a.name] = { a: x.a, chg: 0, dep: 0, shr: 0, mkt: 0 }); o.chg += x.chg; o.dep += x.dep; o.shr += x.shr; o.mkt += x.mkt; }
  /* 다가오는 날: 자산 만기(시트 종료일)와 이 폰에 적어 둔 날(전역 등). 통계의 앞날과 홈 그래프에 점으로 보여요 */
  function myDays() { try { var a = JSON.parse(pref('asset.days', '[]')); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.n === 'string' && YMD.test(x.d); }).map(function (x) { return { n: memoClean(x.n).slice(0, 10), d: x.d }; }).filter(function (x) { return x.n; }).slice(0, 5) : []; } catch (x) { return []; } }
