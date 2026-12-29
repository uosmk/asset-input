  /* ---------- 뒤로 가기 한곳 (화면 46) ----------
     홈에서 몇 겹 들어와 있는지 세고(depth), 브라우저 기록도 딱 그만큼만 쌓아 둬요. 뒤로 가기 한 번 = 맨 위 한 겹 닫기.
     - 쌓는 것은 사용자가 눌러서 들어갈 때만. 뒤로 가는 중에는 쌓지 않아요(크롬은 손대지 않고 쌓은 칸을 건너뛰어 앱이 꺼져요)
     - 새 화면이나 창을 더할 때: depth()에 한 줄, backOne()에 한 줄, 열고 닫는 곳에 guardLater() */
  var bkN = (function () { var s = history.state; return s && typeof s.n === 'number' ? s.n : 0; })(), bkWait = 0, bkTm = 0;
  function viaN(v) { return v === 'set' ? 2 : v ? 1 : 0; } /* 메뉴에서 온 창은 돌아갈 메뉴까지 세요 */
  function depth() {
    var n = 0;
    if (mode === 'edit' && cur && steps.length) { n = canHome() ? 1 : 0; if (stage === 'step') { n += viaList || stepIn ? 1 : 0; if (!viaList) { for (var j = prevIdx(at); j >= 0; j = prevIdx(j)) { n++; } } } }
    else if (mode === 'done' && lastSave) { n = 1; }
    return n + (menuOpen ? { main: 1, set: 2, out: 3 }[menuP] || 1 : 0) + (qOpen ? 1 : 0) + (chartsOpen ? (ST.a && ST.via ? 2 : 1) + (PL && PS.o && (!ST.a || ST.via) ? 1 : 0) : 0) + (mgOpen ? (MG_LV[mgView] || 1) + viaN(mgVia) : 0) + (dsOpen ? 1 : 0) + (popKind ? 1 + viaN(popVia) : 0) + (goalOpen ? 1 + viaN(goalVia) : 0);
  }
  function backOne() { /* 맨 위 한 겹. 닫지 않았으면 false */
    if (lockMode) { return false; }
    if (goalOpen) { goalBackTo(); } else if (popKind) { popBackTo(); } else if (dsOpen) { closeDates(function () { (chartsOpen ? $('whatK') : $('dateBtn')).focus(); }); }
    else if (mgOpen) { if (mgBusy) { return false; } if (mgView === 'list') { mgOut(); } else { mgBack(); } }
    else if (chartsOpen) { stUp(); } else if (qOpen) { closeQ(); } else if (menuOpen) { if (menuP === 'main') { closeMenu(); } else { menuUp(); } }
    else if (busy) { return false; } else { goPrev(); }
    return true;
  }
  var lateT = 0;
  function guardLater() { clearTimeout(lateT); lateT = setTimeout(syncGuard, 0); } /* 창을 닫고 바로 다른 창을 여는 일이 많아서 한 박자 뒤에 한 번만 맞춰요 */
  function syncGuard() {
    if (bkWait || lockMode) { return; } var w = depth(), k = w - bkN; if (!k) { return; }
    try {
      if (k > 0) { while (bkN < w) { history.pushState({ n: bkN + 1 }, ''); bkN++; } return; }
      bkWait = 1; bkN = w; clearTimeout(bkTm); bkTm = setTimeout(function () { bkWait = 0; syncGuard(); }, 1500); history.go(k); /* 화면의 단추로 닫았으면 쌓인 칸도 그만큼 빼요 */
    } catch (x) { bkWait = 0; }
  }
  window.addEventListener('popstate', function () {
    var s = history.state, n = s && typeof s.n === 'number' ? s.n : 0;
    if (bkWait) { bkWait = 0; clearTimeout(bkTm); bkN = n; guardLater(); return; }
    bkN = n; for (var i = 0; i < 40 && depth() > n; i++) { var d = depth(); if (!backOne() || depth() >= d) { break; } } guardLater();
  });
  /* 적던 글자 남겨 두기: 확인하지 않고 닫은 창을 다시 열면 이어서. 이 앱이 떠 있는 동안만, 로그아웃하면 지워요 */
  var LEFT = {};
  function leftIn(box) { return [].slice.call(box.querySelectorAll('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea')); }
  function leftKey(kind, title) { return kind + '|' + title + '|' + (cur ? cur.date + '|' + (stage === 'step' ? at : '') : ''); }
  function leftBack(key, box) {
    var l = leftIn(box), o = LEFT[key]; delete LEFT[key]; l.forEach(function (n, i) { n.__was = n.value; if (o && o.length === l.length && o[i] !== null) { n.value = o[i]; n.dispatchEvent(new Event('input', { bubbles: true })); } });
  }
  function leftKeep(key, box) { var l = leftIn(box); if (l.some(function (n) { return n.value !== n.__was; })) { LEFT[key] = l.map(function (n) { return n.value !== n.__was ? n.value : null; }); } }
