  /* ---------- 다음 버전 7: 그래프 색과 아래 숫자 ----------
     색은 그래프 화면 안에서만 써요. 한 색은 한 뜻: 먹색 지난 기록, 살구 앞날(예상), 빨강 줄어듦.
     자산마다의 색은 홈화면 아이콘과 같은 계열이라 이름을 안 읽어도 알아봐요. 색만으로 구분하지 않게 선 모양·자리·이름을 늘 함께 써요 */
  var KIND = ['btc', 'pig', 'bank', 'book', 'shield', 'house', 'sprout', 'chart', 'dollar', 'wallet', 'gold', 'umbrella', 'car', 'heart', 'star'];
  function kinds(list) { /* 아이콘이 겹치면 뒤의 것은 안 쓴 색으로 */
    var used = {}; list.forEach(function (k) { used[k] = (used[k] || 0) + 1; }); var free = KIND.filter(function (k) { return !used[k]; }), seen = {};
    return list.map(function (k) { if (k === 'etc') { return k; } if (seen[k]) { return free.shift() || k; } seen[k] = true; return k; });
  }
  function assetKind(name) { var A = allA(), l = kinds(A.map(function (a) { return icoOf(a.name); })), r = 'star'; A.forEach(function (a, i) { if (a.name === name) { r = l[i]; } }); return r; }
  function catKind(cat) { var r = ''; if (D && D.manage && Array.isArray(D.manage.list)) { D.manage.list.forEach(function (a) { if (!r && a.cat === cat) { r = icoOf(a.name); } }); } if (!r) { (D ? D.assets : []).forEach(function (a) { if (!r && a.cat === cat) { r = icoOf(a.name); } }); } return r || (/기타|그 밖/.test(cat) ? 'etc' : icoGuess(cat)); }
  /* 단순한 자산: 금액이 거의 안 바뀌었거나 기록이 두 번뿐이면 그래프 대신 숫자만 */
  function oneFlat(T) { var s = {}, n = 0; T.v.forEach(function (v) { if (v !== null) { n++; s[v] = 1; } }); return n < 3 || Object.keys(s).length < 3; }
