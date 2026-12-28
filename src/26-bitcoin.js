  /* A8 비트코인 수량: 수량을 넣으면 업비트 시세(서버가 받아 60초 동안 같은 값)로 금액을 셈해요. 수량은 서버로도 시트로도 보내지 않아요 */
  var btc = { p: null, at: 0, t: 0, wait: null, err: '' };
  function isBtc(a) { return !!a && /비트코인|bitcoin|btc/i.test(a.name); }
  function btcPrice() {
    if (btc.p && Date.now() - btc.t < 60000) { return Promise.resolve(true); }
    if (btc.wait) { return btc.wait; }
    btc.err = '';
    btc.wait = new Promise(function (done) {
      var run = function () {
        call({ action: 'price' }).then(function (r) {
          btc.wait = null;
          var p = r && r.ok && r.data ? r.data.price : null;
          if (typeof p === 'number' && isFinite(p) && p > 0 && p < 1e12) { btc.p = Math.round(p); btc.at = typeof r.data.at === 'number' && isFinite(r.data.at) ? r.data.at : Date.now(); btc.t = Date.now(); done(true); return; }
          btc.err = r && r.error === 'unknown_action' ? '서버를 새 버전으로 올리면 수량으로 넣을 수 있어요' : r && r.error === 'network' ? '인터넷이 안 돼서 시세를 못 받았어요' : '시세를 받지 못했어요. 금액으로 넣어 주세요';
          done(false);
        });
      };
      if (!withLogin(run)) { btc.wait = null; btc.err = '잠금을 푼 뒤 다시 눌러 주세요'; done(false); }
    });
    return btc.wait;
  }
  function hhmm(t) { var d = new Date(t + 9 * 3600000), h = d.getUTCHours(), m = d.getUTCMinutes(); return (h < 10 ? '0' : '') + h + ':' + (m < 10 ? '0' : '') + m; }
  /* 23 수량 넣기: 누르는 수량이 큰 숫자로 보이고, 바로 아래에 원으로 바꾼 값이 나와요. 시세는 '지난번' 자리에(누르면 새로 받아요).
     - 0 다음 숫자를 누르면 저절로 0.이 돼요: 0 1 2 → 0.12. 사토시로 바꾸면 소수점 없이 넣고, 만 자리는 000이에요.
     - 다 지우면 넣기 전 금액으로 돌아가요. 시세를 받기 전에는 다음으로 넘어가지 않아요(넣은 수량이 빠지지 않게).
     - 같은 자산에서 다시 누르면 넣던 수량부터, 다음 달에는 지난번 수량부터. 수량은 이 폰에만 암호로 두고 보내지 않아요(QTY) */
  var qSat = pref('asset.qunit', '') === 'sat';
  function qSats(s) { var n = s.qty ? parseFloat(s.qty) : 0; return isFinite(n) ? Math.round(qSat ? n : n * 1e8) : 0; } /* 모두 사토시(정수)로 셈해서 소수 오차가 없어요 */
  function satTo(n) { return n <= 0 ? '' : qSat ? String(n) : (n / 1e8).toFixed(8).replace(/\.?0+$/, ''); }
  function qShow(t) { var p = t.split('.'); return p[0].replace(/\B(?=(\d{3})+$)/g, ',') + (p.length > 1 ? '.' + p[1] : ''); }
  function qtyWait(s) { return !!s && !!s.qm && qSats(s) > 0 && !btc.p; }
  function qtyHold() {
    if (stage !== 'step' || !qtyWait(steps[at])) { return false; }
    say(btc.wait ? '시세 받는 중' : '시세를 못 받았어요', 'warn'); return true;
  }
  function paintQty(s, big) {
    var on = !!s.qty, u = qSat ? '사토시' : 'BTC', k = $('kr'), p = $('pv');
    big.firstChild.textContent = on ? qShow(s.qty) : '0'; big.lastChild.textContent = u; big.className = 'big typing' + (on ? '' : ' ph');
    var won = s.v === null ? '' : fmt(s.v) + '원';
    k.textContent = qtyWait(s) ? (btc.wait ? '시세 받는 중' : '시세를 못 받았어요') : qSats(s) ? '= ' + won : s.v === null ? '수량을 눌러 주세요' : '지금 ' + won;
    big.setAttribute('aria-label', s.a.name + ' 수량 ' + (on ? qShow(s.qty) : '0') + ' ' + u + ', ' + k.textContent);
    if (p) {
      p.textContent = btc.p ? '시세 ' + fmt(btc.p) + (window.innerWidth < 350 ? '' : ' · ' + hhmm(btc.at)) : btc.wait ? '시세 받는 중' : '시세 없음';
      p.disabled = !!btc.wait; p.classList.add('px'); p.classList.remove('back');
      p.setAttribute('aria-label', btc.p ? '업비트 시세 ' + fmt(btc.p) + '원, ' + hhmm(btc.at) + ' 기준. 누르면 새로 받아요' : p.textContent);
    }
  }
  function qtyPrice(s, fresh) { /* fresh: 사람이 눌러서 새로 받기 */
    if (fresh) { btc.t = 0; buzz(6); }
    var w = btcPrice(); if (stage === 'step' && steps[at] === s) { paintStep(); }
    w.then(function (ok) {
      if (stage !== 'step' || steps[at] !== s || !s.qm) { return; }
      if (ok) { if ($('msg').className.indexOf('warn') >= 0) { say(''); } qtyApply(s); } else { say(btc.err, 'warn'); } /* 실패해도 넣던 수량은 그대로 둬요 */
      paintStep();
    });
  }
  function qtyStart(s) {
    opEnd(s); s.qm = true; s.qbase = s.v; s.qtch = s.touched; s.qty = ''; typing = false; buzz(6);
    if (s.ql && s.ql.v === s.v) { s.qty = satTo(s.ql.n); s.qbase = s.ql.base; s.qtch = s.ql.tch; } /* 방금 넣은 수량을 이어서 */
    else if (QTY.get() && (!s.touched || s.auto) && (!cur.recorded || QTY.won() === s.v)) { s.qty = satTo(QTY.get()); } /* 지난번 수량부터: 바뀐 만큼만 고쳐요 */
    qtyPrice(s, false);
  }
  function qtyEnd(s) {
    if (s.qm && qSats(s) > 0 && btc.p) { s.ql = { n: qSats(s), v: s.v, base: s.qbase, tch: s.qtch }; }
    s.qm = false; s.qty = '';
  }
  /* 지난번에 넣은 수량이 이 폰에 있으면, 수량을 다시 치지 않고 지금 시세로 셈한 금액을 한 번에 넣어요 */
  function qtyNow() { return btc.p && QTY.get() ? Math.round(QTY.get() * btc.p / 1e8) : null; }
  function qtyCan(s) { return !!s && isBtc(s.a) && QTY.get() > 0 && !cur.recorded && !cur.old && !D.__cache; }
  function qtyPut(s) { var v = qtyNow(); if (v === null || s.v === v) { return false; } opEnd(s); qtyEnd(s); mark(s); s.ql = { n: QTY.get(), v: v, base: s.v, tch: s.touched }; s.v = v; s.touched = true; edited = true; typing = false; confirmArmed = false; earlyArmed = false; return true; }
  function qtyChip(s) { /* 입력 화면을 열 때 시세를 미리 받아 두었다가 칩으로 */
    if (!qtyCan(s) || s.qm) { return null; }
    if (qtyNow() === null) { if (!btc.wait && !btc.err) { btcPrice().then(function (ok) { if (ok && stage === 'step' && steps[at] === s && !s.qm) { paintStep(); } }); } return null; }
    return s.v === qtyNow() ? null : qtyNow();
  }
  function qtyKeep() { /* 저장했을 때: 수량으로 넣었으면 다음 달에 이어서 쓰게 이 폰에만 */
    var s = steps.filter(function (x) { return isBtc(x.a); })[0]; if (!s || !cur || cur.old || (D.last && D.last.date > cur.date)) { return; }
    var n = s.qm ? (btc.p ? qSats(s) : 0) : s.ql && s.ql.v === s.v ? s.ql.n : 0; if (n > 0) { QTY.set(n, s.v); }
  }
  function qtyUnit(s) { var n = qSats(s); qSat = !qSat; prefSet('asset.qunit', qSat ? 'sat' : null); s.qty = satTo(n); buzz(6); paintStep(); }
  function qtyApply(s) {
    if (!s.qm) { return; }
    var n = qSats(s); confirmArmed = false; earlyArmed = false;
    if (!n) { s.v = s.qbase; s.touched = s.qtch; return; } /* 비었으면 넣기 전 금액 그대로 */
    if (!btc.p) { s.v = s.qbase; return; }
    s.v = Math.round(n * btc.p / 1e8); s.touched = true; edited = true;
  }
  function qtyKey(s, k) {
    var t = s.qty || '';
    if (k === 'del') { t = t === '0.' ? '' : t.slice(0, -1); }
    else if (qSat) {
      if (k === '.') { if (!t || t.length > 9) { return; } t += '000'; }
      else { if (t.length >= 12 || (!t && k === '0')) { return; } t += k; }
    }
    else if (k === '.') { if (t.indexOf('.') >= 0) { return; } t = (t || '0') + '.'; }
    else {
      var dot = t.indexOf('.');
      if (t === '0') { t = '0.'; dot = 1; }
      if (dot >= 0 ? t.length - dot > 8 : t.length >= 4) { buzz(4); return; } /* 소수 8자리, 정수 4자리까지 */
      t += k;
    }
    s.qty = t; qtyApply(s); paintStep();
  }

