  /* ---------- 다음 버전 7: 그래프 색과 아래 숫자 ----------
     색은 그래프 화면 안에서만 써요. 한 색은 한 뜻: 파랑 순자산, 청록 부모님 몫, 보라 앞날(예상), 주황 비트코인·시세, 빨강 줄어듦.
     자산마다의 색은 홈화면 아이콘과 같은 계열이라 이름을 안 읽어도 알아봐요. 색만으로 구분하지 않게 선 모양·자리·이름을 늘 함께 써요 */
  var KIND = ['btc', 'pig', 'bank', 'book', 'shield', 'house', 'sprout', 'chart', 'dollar', 'wallet', 'gold', 'umbrella', 'car', 'heart', 'star'];
  function kinds(list) { /* 아이콘이 겹치면 뒤의 것은 안 쓴 색으로 */
    var used = {}; list.forEach(function (k) { used[k] = (used[k] || 0) + 1; }); var free = KIND.filter(function (k) { return !used[k]; }), seen = {};
    return list.map(function (k) { if (k === 'etc') { return k; } if (seen[k]) { return free.shift() || k; } seen[k] = true; return k; });
  }
  function assetKind(name) { var A = allA(), l = kinds(A.map(function (a) { return icoOf(a.name); })), r = 'star'; A.forEach(function (a, i) { if (a.name === name) { r = l[i]; } }); return r; }
  function catKind(cat) { var r = ''; if (D && D.manage && Array.isArray(D.manage.list)) { D.manage.list.forEach(function (a) { if (!r && a.cat === cat) { r = icoOf(a.name); } }); } if (!r) { (D ? D.assets : []).forEach(function (a) { if (!r && a.cat === cat) { r = icoOf(a.name); } }); } return r || (/기타|그 밖/.test(cat) ? 'etc' : icoGuess(cat)); }
  function graphTint() { /* 그리기 전에 색 이름표만 바꿔 달아요 */
    var c = $('charts'), one = oneA && view === 'trend' && place === 'see' && oneTrend(oneA); if (!c.style || !c.style.setProperty) { return; }
    c.setAttribute('data-one', !one ? '' : oneFlat(one) ? 'flat' : 'on'); if (oneA && view === 'trend') { c.style.setProperty('--gn', 'var(--k-' + assetKind(oneA) + ')'); } else { c.style.removeProperty('--gn'); }
    if (view !== 'mix' || !trend) { return; } var A = allA(), l = mixBy === 'cat' ? kinds(trend.cats.map(function (q) { return catKind(q.name); })) : kinds(mixOrder().map(function (j) { return icoOf(A[j].name); }));
    for (var i = 0; i < 8; i++) { c.style.setProperty('--c' + i, 'var(--k-' + (mixBy !== 'cat' && A.length > 8 && i === 7 ? 'etc' : l[i] || 'etc') + ')'); }
  }
  /* 단순한 자산: 금액이 거의 안 바뀌었거나 기록이 두 번뿐이면 그래프 대신 숫자만. 나머지도 그래프는 작게, 아래에 도움 되는 숫자 */
  function oneFlat(T) { var s = {}, n = 0; T.net.forEach(function (v) { if (v !== null) { n++; s[v] = 1; } }); return n < 3 || Object.keys(s).length < 3; }
  function factRow(name, small, v, cl) { var li = el('li', 'np two st fact'); li.appendChild(el('span', 'nm', name)); if (small) { li.lastChild.appendChild(el('span', 'stD', small)); } li.appendChild(el('span', 'am' + (cl ? ' ' + cl : ''), v)); $('mix').appendChild(li); }
  function factsOn() { var m = $('mix'); m.textContent = ''; m.hidden = false; m.classList.toggle('enter', entering); }
  function oneFacts(T, all, i) {
    factsOn(); var a = D.assets.filter(function (q) { return q.name === oneA; })[0], last = all[all.length - 1], v = T.net[i], mon = a && i === last ? monAt(a, D.today) : 0, o = optAt(T.dates[i]), tot = o ? recSum(valsOf(o), o.date).tot : 0, mx = peakOf(T), end = a && a.end && YMD.test(a.end) && a.end >= D.today ? a.end : '', rows = [];
    if (end) { var left = daysBetween(D.today, end); rows.push(['만기', left ? left + '일 남음' : '오늘', dlong(end)]); }
    if (mon > 0) { rows.push(['매달 넣는 돈', '', vH(mon)]); var n = end ? Math.max(0, Math.round(daysBetween(D.today, end) / MON)) : 12; if (n > 0) { rows.push([end ? '만기 때' : '이대로 1년 뒤', '예상', vH(v + mon * n)]); } }
    if (i === last && all.length > 1) { var ya = yearAgo(i, T.net, T), b = ya >= 0 ? ya : all[0], d = v - T.net[b]; rows.push([ya >= 0 ? '지난 1년' : '처음부터', ya >= 0 ? '' : dlong(T.dates[b]), d ? vSH(d) : '그대로']); }
    if (mx >= 0 && T.net[mx] > v) { var p = parts(T.dates[mx]); rows.push(['최고점보다', (p.y % 100) + '년 ' + p.m + '월', vSH(v - T.net[mx]), 'down']); }
    if (tot > 0) { rows.push(['비중', '', (Math.round(v / tot * 1000) / 10).toLocaleString('ko-KR') + '%']); }
    rows.slice(0, 5).forEach(function (r) { factRow(r[0], r[1], r[2], r[3]); });
  }
  function oneNums(T, all) { /* 그래프 없이 */
    var i = all[all.length - 1], from = i, n = 1; selA = i; $('plot').textContent = ''; $('keys').textContent = '';
    for (var j = all.length - 2; j >= 0 && T.net[all[j]] === T.net[i]; j--) { from = all[j]; n++; }
    setHero(dnear(T.dates[i]) + estTag(i, T), vF(T.net[i]), n > 1 ? dlong(T.dates[from]) + '부터 그대로' : '첫 기록'); oneFacts(T, all, i);
    table(nmOf(oneA) + ' 추이', ['날짜', '금액'], all.map(function (k) { return [dlong(T.dates[k]) + estTag(k, T), vF(T.net[k])]; })); return [i];
  }
  function monFacts(T, idx) { /* 월 변화 아래: 보는 기간에 얼마나 자주 늘었는지, 가장 크게 바뀐 때 */
    factsOn(); var r = idx.filter(function (k) { return !T.est[k] && monReal(T, k) !== null; }); if (r.length < 3) { $('mix').hidden = true; return; }
    var by = function (s) { return r.reduce(function (b, k) { return s * monReal(T, k) > s * monReal(T, b) ? k : b; }, r[0]); }, up = r.filter(function (k) { return monReal(T, k) > 0; }).length, hi = by(1), lo = by(-1);
    var ym = function (k) { var p = parts(T.dates[k]); return p.y % 100 + '년 ' + p.m + '월'; }; factRow('늘어난 달', '', up + '/' + r.length); factRow('최고', ym(hi), vSH(monReal(T, hi))); if (monReal(T, lo) < 0) { factRow('최저', ym(lo), vSH(monReal(T, lo)), 'down'); }
  }
