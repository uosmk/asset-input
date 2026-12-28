  /* ---------- 다음 버전 1: 살아 있는 홈화면 ----------
     홈화면 맨 뒤에 '오늘' 한 장이 더 있어요. 마지막 기록에 지금 비트코인 시세만 얹은 값이에요.
     이 폰에 둔 비트코인 수량이 있고, 시세를 받았고, 오늘 기록이 아직 없을 때만 나와요. 하나라도 없으면 지금과 똑같아요.
     보기만 해요: 시트에도 서버에도 쓰지 않아요. */
  var liveT = 0;
  function liveDay() {
    if (!D || !btc.p || !QTY.get() || !D.today) { return null; }
    var l = recList().pop(), k = -1; if (!l || D.today <= l.date) { return null; }
    D.assets.forEach(function (a, i) { if (k < 0 && isBtc(a) && active(a, D.today)) { k = i; } });
    if (k < 0 || num(l.vals[k]) === null) { return null; }
    var v = l.vals.slice(); v[k] = Math.round(QTY.get() * btc.p / 1e8);
    return { date: D.today, vals: v, live: true, k: k };
  }
  function homeList() { var l = recList(), o = liveDay(); if (o) { l.push(o); } return l; }
  function livePull() { /* 시세가 오면 '오늘'로 바꾸고 비트코인 숫자만 굴려요. 지난 기록을 보고 있으면 건드리지 않아요 */
    if (!D || !QTY.get() || !recList().length || D.today <= recList().pop().date) { return; }
    btcPrice().then(function (ok) {
      if (!ok || liveT === btc.t || !D) { return; } if (homeHold()) { setTimeout(livePull, 700); return; } liveT = btc.t;
      if (chartsOpen) { if (view === 'trend' && !tipOn && !(TL && (TL.go || tlGrab))) { animNext = false; draw(); } }
      if (mode === 'edit' && lookNow() !== '0' && stage === 'review' && !edited && !LED && !busy && !popKind && cur && !cur.recorded) { openDate(optIndex(cur.date), null); return; } /* 입력장이 열려 있으면 비트코인 줄도 오늘 시세로 */
      if (mode !== 'home' || stale || !atRest() || homeK < recList().length - 1) { return; }
      var find = function () { var i = $('rows').querySelector('.dn:not(.away) .rowB .ai-btc'); return i ? i.closest('.rowB').querySelector('.va') : null; };
      var a = find(), was = a ? a.textContent : '', app = $('app'); app.classList.add('quiet');
      showHome(-1); quietOff(app); var b = find(); if (b && was && was !== b.textContent) { var to = b.textContent; b.textContent = was; rollText(b, to, 520); }
    });
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden && mode === 'home') { livePull(); } });
