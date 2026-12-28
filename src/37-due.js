  /* ---------- 다음 버전 8: 메뉴와 기록하는 날 ---------- */
  function menuVals() { /* 이름 옆에 지금 상태를 적어, 들어가 보지 않아도 알게 */
    var put = function (id, t) { var n = $(id).querySelector('.miV'); if (n) { n.textContent = t || ''; } }, ok = !!D && mode !== 'load', gl = ok ? goalNow() : null;
    var m = ok && D.memos && typeof D.memos === 'object' ? Object.keys(D.memos).filter(function (x) { return YMD.test(x) && memoOf(x); }).length : 0, a = ok ? D.assets.filter(function (x) { return active(x, D.today); }).length : 0;
    var lr = ok && gl ? liveDay() || recList().pop() : null, nn = lr ? recSum(lr.vals, lr.date).net : null;
    put('mGoal', !ok ? '' : gl === null ? '정하기' : (nn > 0 && !hid() ? (nn >= gl ? '이뤘어요' : Math.floor(nn / gl * 100) + '%') + ' · ' : '') + vH(gl)); put('mAssets', a ? a + '개' : ''); put('mMemos', m ? m + '개' : ''); put('mDays', ok ? nearDay() : '');
    var yl = ok && trend && menuOpen ? yearList() : [], ys = yl.length ? yearSum(yl[yl.length - 1]) : null; put('mYear', ys ? ys.y + '년 ' + vSH(ys.chg) : '');
  }
  function nearDay() { /* 가장 가까운 날 하나: '적금 7일 뒤' */
    var L = myDays().concat(D.assets.filter(function (x) { return active(x, D.today) && x.end && YMD.test(x.end); }).map(function (x) { return { n: nmOf(x.name).replace(/\([^)]*\)$/, ''), d: x.end }; })).filter(function (x) { return x.d >= D.today; }).sort(function (x, y) { return x.d < y.d ? -1 : 1; }), n = L.length ? daysBetween(D.today, L[0].d) : 0;
    return !L.length ? '' : L[0].n + ' ' + (n === 0 ? '오늘' : n + '일 뒤');
  }
  /* 기록하는 날(또는 지난 날)에 열면 아래 버튼이 진하게 '오늘 기록하기'로 바뀌고, 아닌 날에는 옅게 쉬어요. 같은 단추 하나라 화면은 그대로예요 */
  var dueSeen = false;
  function dueLook(go, pk, dr) {
    var o = pk < 0 ? null : D.options[pk], n = o ? daysBetween(D.today, o.date) : 1, due = !!o && !o.recorded && n <= 0; prefSet('asset.due', o && !o.recorded ? o.date : '');
    go.classList.toggle('rest', !due && !dr); if (!due) { return; } if (n === 0 && !dr) { go.classList.remove('two'); go.textContent = '오늘 기록하기'; go.setAttribute('aria-label', '오늘 기록하기, ' + dlabel(o.date)); }
    if (!dueSeen && !calm()) { dueSeen = true; go.classList.add('call'); }
  }
