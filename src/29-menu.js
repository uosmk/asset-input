  /* ---------- 메뉴 ---------- */
  var menuP = 'main', menuOpen = false, outAllArmed = false, outArmed = false, offAsk = false;
  function menuSay(t, kind) { var m = $('menuMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function fillMenu() {
    var fr = freeS(); $('mLock').classList.toggle('hide', !S || fr);
    $('mOff').classList.toggle('hide', !S || fr);
    $('mKeep').classList.toggle('hide', !LK || !(fr || (!S && idToken)));
    $('mBio').classList.toggle('hide', !S || fr);
    swSet('mBio', !!(S && S.bio));
    $('mOut').disabled = !S && !idToken;
    $('mOutAll').disabled = !S && !idToken;
    $('mAssets').disabled = !D || mode === 'load' || stale || !!D.__cache; /* 화면 28: 자산 관리는 서버 값을 받은 뒤에 */
    $('mOrder').disabled = !D || mode === 'load' || stale;
    ['mYear', 'mMemos', 'mHist'].forEach(function (id) { $(id).disabled = !D || mode === 'load' || stale; });
    swSet('mSkip', skipOn());
    var bk = D && D.backup, bt = !bk ? '' : bk.err ? dshort(bk.err) + '부터 안 됨' : bk.last ? dlong(bk.last) : bk.wait ? '한 시간 안에' : '';
    $('mBk').lastChild.textContent = bt; $('mBk').classList.toggle('hide', !bt); $('mBk').classList.toggle('bad', !!bk && !!bk.err); /* 서버 21: 드라이브 '자산관리 백업' 폴더의 마지막 사본 */
    $('mBuzz').classList.toggle('hide', !canBuzz()); /* 진동이 없는 기기(아이폰 등)에서는 안 보여요 */
    swSet('mBuzz', pref('asset.buzz', 'on') === 'on');
    if (window.THEME) { [].forEach.call($('mTheme').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.m === THEME.mode() ? 'true' : 'false'); }); }
    var qn = Q.count(), cn = CACHE.has() || Object.keys(DR).length > 0 || FLOW.count() > 0 || QTY.get() > 0; $('mWipe').classList.toggle('hide', !qn && !cn); /* B1: 맡긴 기록과 암호화해 둔 지난번 값을 함께 지워요 */
    $('mWipe').textContent = wipeArmed ? '한 번 더 누르면 지워요' : qn ? '맡긴 기록 ' + qn + '개 지우기' : '이 폰에 둔 값 지우기';
    /* 묶음 안 항목이 모두 숨으면 묶음 이름도 숨겨요 */
    Array.prototype.forEach.call($('menu').querySelectorAll('.mgrp'), function (g) {
      var any = Array.prototype.some.call(g.querySelectorAll('.mi'), function (b) { return !b.classList.contains('hide'); });
      g.classList.toggle('hide', !any);
    });
  }
  function swSet(id, on) { var b = $(id); b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  var wipeArmed = false;
  function menuPage(p, focus) { /* 화면 41: 자주 쓰는 것만 메뉴에, 한 번 정하면 그만인 것은 설정에 */
    menuP = p; $('menu').setAttribute('data-p', p); $('menuT').textContent = p === 'set' ? '설정' : '메뉴'; $('mBack').classList.toggle('hide', p !== 'set'); menuSay('');
    outAllArmed = false; outArmed = false; updArmed = false; wipeArmed = false; offAsk = false; $('menu').querySelector('.menuIn').scrollTop = 0; fillMenu(); if (focus) { $(focus).focus(); }
  }
  $('mSet').onclick = function () { buzz(4); menuPage('set', 'mBack'); };
  $('mBack').onclick = function () { menuPage('main', 'mSet'); };
  function openMenu() {
    if (lockMode) { return; }
    menuOpen = true; outAllArmed = false; outArmed = false; updArmed = false; wipeArmed = false; offAsk = false; menuPage('main');
    $('menu').classList.remove('hide'); guardLater();
    $('mClose').focus();
  }
  function closeMenu() { if (!menuOpen) { return; } menuOpen = false; $('menu').classList.add('hide'); guardLater(); }
  function resetScreen() {
    LP = null; pendFresh = null; clearTimeout(pendTm); keepCarry = null; /* 화면 28: 받는 중이던 값은 버려요 */
    D = null; DRAFT.lock(); FLOW.lock(); QTY.lock(); cur = null; mode = 'load'; edited = false; trend = null; trendWait = null; trendBase = null; pendingPts = []; trendErr = '';
    steps = []; stage = ''; typing = false; lastSave = null; busy = false;
    closeCharts(false); closeMg(false); closeDates(); popClose(true); staleOn(false); wantAt = ''; jumpAt = '';
    $('rows').textContent = ''; setTitle('자산 기록', false); $('dday').textContent = '';
    showBal(null, null, null, null);
    $('chartBtn').disabled = true; $('homeBtn').disabled = true; $('btns').textContent = ''; say('');
  }
  function loseText() { DRAFT.flush(); var n = Q.count(); return n ? '아직 안 올린 기록 ' + n + '개가' : Object.keys(DR).length || (edited && mode === 'edit') ? '넣던 값이' : FLOW.only() ? '아직 못 보낸 넣은 돈이' : ''; }
  function signOutHere(text) {
    if (S) { call({ action: 'logout', sid: S.sid }, 'bare'); }
    dropSession(); Q.wipe(); DRAFT.wipe(); FLOW.wipe(); QTY.wipe(); idToken = null; tokenExp = 0; setupSkip = lockOffRead(); /* 잠금을 꺼 둔 기기는 다시 로그인해도 비밀번호를 묻지 않아요 */
    autoOff(); closeMenu(); resetScreen();
    showLogin(text); startGoogle();
  }
  $('menuBtn').onclick = openMenu;
  $('mClose').onclick = function () { closeMenu(); $('menuBtn').focus(); };
  $('menu').addEventListener('click', function (e) { if (e.target === $('menu')) { closeMenu(); } });
  document.addEventListener('keydown', function (e) { if (menuOpen && e.key === 'Escape') { if (menuP === 'set') { menuPage('main', 'mSet'); return; } closeMenu(); $('menuBtn').focus(); } });
  $('mAssets').onclick = function () { closeMenu(); openMg(); };
  $('mOrder').onclick = function () { closeMenu(); openOrder(); };
  $('mYear').onclick = function () { closeMenu(); openYear(); };
  $('mMemos').onclick = function () { closeMenu(); openMemos(); };
  $('mHist').onclick = function () { closeMenu(); openHist(); };
  $('mSkip').onclick = function () { var on = !skipOn(); prefSet('asset.skip', on ? null : 'off'); fillMenu(); buzz(8); if (stage === 'step') { showStep(at); } };
  /* 화면 30 메모 모아 보기: 최근 것부터. 누르면 그날 기록으로 */
  function openMemos() {
    if (!D) { return; }
    var ds = D.memos && typeof D.memos === 'object' ? Object.keys(D.memos).filter(function (d) { return YMD.test(d) && memoOf(d); }).sort().reverse() : [];
    popOpen('memos', '메모 모아 보기', function (body) {
      if (!ds.length) { body.appendChild(el('p', 'popP', '메모 없음')); return; }
      var L = el('div', 'whL'), rl = recList().map(function (o) { return o.date; });
      ds.forEach(function (d) {
        var ok = rl.indexOf(d) >= 0, b = el('button', 'mi memI', ''); b.type = 'button'; b.disabled = !ok;
        b.appendChild(el('span', 'memD', dlong(d))); b.appendChild(el('span', 'memT', memoOf(d)));
        b.onclick = function () { if (mode === 'edit' && edited) { if (!DRAFT.can()) { popSay('적던 값을 먼저 저장해 주세요', 'warn'); return; } DRAFT.flush(); } popClose(true); say(''); showHome(d); $('dateBtn').focus(); }; L.appendChild(b);
      });
      body.appendChild(L);
    });
  }
  /* 고친 이력(서버 21): 언제 무엇이 바뀌었는지. 전 값을 고르면 그날 입력 화면에 채워 두고, 저장을 눌러야 시트가 바뀌어요 */
  function openHist() {
    popOpen('hist', '고친 이력', function (body) {
      var say1 = function (t) { body.textContent = ''; body.appendChild(el('p', 'popP', t)); }; say1('불러오는 중');
      if (!has(D, 'backup')) { say1('서버를 새 버전으로 올리면 보여요'); return; }
      withLogin(function () {
        call({ action: 'hist' }).then(function (res) {
          if (popKind !== 'hist') { return; } if (!res.ok) { if (AUTH_ERR.test(res.error)) { popClose(true); handleFail(res, openHist); return; } say1(failText(res)); return; }
          var l = (res.data && Array.isArray(res.data.hist) ? res.data.hist : []).filter(function (h) { return h && h.ch.length && (h.kind === 'asset' || h.ch.some(function (c) { return c[1] !== null; })); });
          if (!l.length) { say1('고친 기록 없음'); return; }
          body.textContent = ''; l.slice(0, 40).forEach(function (h) { body.appendChild(histCard(h)); });
        });
      });
    });
  }
  function histCard(h) {
    var c = el('div', 'hsC'), t = new Date(h.at + 9 * 3600000).toISOString(), hd = el('div', 'hsH'), as = h.kind === 'asset', won = function (v) { return v === null || v === '' ? '빈칸' : typeof v === 'number' ? vF(v) : String(v); };
    hd.appendChild(el('b', '', as ? nmOf(h.name) : dlong(h.date))); hd.appendChild(el('span', '', dshort(t.slice(0, 10)) + ' ' + t.slice(11, 16) + '에 고침')); c.appendChild(hd);
    var ch = h.ch.filter(function (x) { return as || x[1] !== null; });
    ch.forEach(function (x) { var r = el('div', 'hsR'); r.appendChild(el('span', 'hsN', as ? x[0] : nmOf(x[0]))); r.appendChild(el('span', 'hsV', won(x[1]) + ' → ' + won(x[2]))); c.appendChild(r); });
    if (as || optIndex(h.date) < 0) { return c; }
    var b = popBtn('전 값으로 고치기', 'kb', function () {
      if (mode === 'edit' && edited) { if (!DRAFT.can()) { popSay('적던 값을 먼저 저장해 주세요', 'warn'); return; } DRAFT.flush(); }
      var v = {}; ch.forEach(function (x) { v[x[0]] = x[1]; }); popClose(true); buzz(8);
      cur = null; wantReview = true; openDate(optIndex(h.date), v); say('전 값을 채웠어요. 저장해야 시트가 바뀌어요', 'warn');
    });
    c.appendChild(b); return c;
  }
  /* 화면 30 그래프에 표시할 날(전역 등): 이 폰에만 두는 이름과 날짜, 5개까지 */
  function openDays() {
    if (!D) { return; }
    popOpen('days', '표시할 날', function (body, btns) {
      var L = el('div', 'whL'), paint = function () {
        L.textContent = ''; var a = myDays();
        a.forEach(function (x, j) { var r = el('div', 'dayR'); r.appendChild(el('span', 'memT', x.n)); r.appendChild(el('span', 'memD', dlong(x.d))); var del = popBtn('지우기', 'mgB', function () { a.splice(j, 1); prefSet('asset.days', a.length ? JSON.stringify(a) : null); buzz(6); paint(); popSay(''); if (chartsOpen) { draw(); } }); del.setAttribute('aria-label', x.n + ' 지우기'); r.appendChild(del); L.appendChild(r); });
      };
      paint(); body.appendChild(L);
      var g = el('div', 'dayF'), n = document.createElement('input'), d = document.createElement('input');
      n.type = 'text'; n.className = 'fi'; n.maxLength = 10; n.id = 'dayN'; n.placeholder = '이름 (예: 전역)'; n.setAttribute('aria-label', '이름'); n.autocomplete = 'off';
      d.type = 'date'; d.className = 'fi'; d.id = 'dayD'; d.setAttribute('aria-label', '날짜'); d.min = '2000-01-01'; d.max = '2099-12-31'; g.appendChild(n); g.appendChild(d); body.appendChild(g);
      btns.appendChild(popBtn('더하기', 'save', function () {
        var a = myDays(), nm = memoClean(n.value).slice(0, 10);
        if (!nm) { popSay('이름을 적어 주세요', 'bad'); n.focus(); return; } if (!YMD.test(d.value)) { popSay('날짜를 골라 주세요', 'bad'); d.focus(); return; } if (a.length >= 5) { popSay('5개까지예요', 'bad'); return; }
        a.push({ n: nm, d: d.value }); a.sort(function (x, y) { return x.d < y.d ? -1 : 1; }); prefSet('asset.days', JSON.stringify(a)); n.value = ''; d.value = ''; buzz(12); paint(); popSay(''); if (chartsOpen) { draw(); }
      }));
    });
  }
  if (window.THEME) { /* 화면 36 화면 모드 */
    [].forEach.call($('mTheme').querySelectorAll('button'), function (b) { b.onclick = function () { THEME.set(b.dataset.m); buzz(8); fillMenu(); }; });
    THEME.onchange = function () { if (chartsOpen && trend) { draw(); } }; /* 카드는 그림이라 새 색으로 다시 그려요 */
  }
  $('mBuzz').onclick = function () { var on = pref('asset.buzz', 'on') !== 'on'; prefSet('asset.buzz', on ? 'on' : 'off'); fillMenu(); if (on) { buzz(12); } };
  $('mWipe').onclick = function () {
    var qn0 = Q.count();
    if (!wipeArmed) { wipeArmed = true; fillMenu(); menuSay((qn0 ? '아직 시트에 안 올린 기록도 지워져요' : loseText() ? loseText() + ' 지워져요. 시트는 그대로예요' : '시트는 그대로예요'), 'warn'); return; }
    wipeArmed = false; Promise.all([Q.wipe(), CACHE.wipe(), DRAFT.wipe(), FLOW.wipe(), QTY.wipe()]).then(function () { fillMenu(); menuSay(qn0 ? '맡긴 기록을 이 폰에서 지웠어요' : '이 폰에 둔 값을 지웠어요'); });
  };
  $('mLock').onclick = function () { closeMenu(); lockBack = $('menuBtn'); lockNow(); };
  $('mKeep').onclick = function () {
    closeMenu(); lockBack = $('menuBtn');
    if (freeS() && !S.np) { offSaved = { proof: proof, kind: proofKind }; showLock('on', lockOnDone); return; }
    if (freeS() && !tokenFresh()) { needLogin(function () { $('auth').classList.add('hide'); showLock('set', null); }, '잠금을 켜려면 구글로 한 번만 확인해 주세요'); return; }
    setupSkip = false; showLock('set', null);
  };
  /* 잠금 끄기: 지금 비밀번호나 지문으로 한 번 더 확인한 뒤에만 꺼요(폰 화면 잠금을 끌 때와 같은 방식).
     끄면 로그인 유지는 그대로 두고(무작위 열쇠를 이 폰에 둠), 맡긴 기록은 지워요(지난번 값은 화면 28부터 그대로). 다음부터는 잠금 없이 열려요. */
  var offSaved = { proof: null, kind: 'pin' };
  $('mOff').onclick = function () {
    if (!S) { return; }
    if (busy) { menuSay('저장하는 중이에요. 끝난 뒤에 다시 눌러 주세요', 'warn'); return; }
    if (Q.count() && !offAsk) { offAsk = true; menuSay('아직 안 올린 기록 ' + Q.count() + '개가 지워져요. 한 번 더 누르면 잠금 끄기', 'warn'); return; } offAsk = false;
    offSaved = { proof: proof, kind: proofKind }; proof = null; lockBack = $('menuBtn');
    showLock('off', lockOffDone);
    if (S.bio) { autoBio(); }
  };
  function lockOffDone() { /* 22.11: 로그인은 그대로 두고 잠금만 꺼요(전엔 로그인 기록까지 지워서 다시 들어갈 때마다 풀렸어요) */
    offSaved = { proof: null, kind: 'pin' };
    if (!S || !proof) { return; }
    var done = function (key) {
      S.key = key; S.kk = 'bio'; S.bio = null; delete S.np;
      if (!LK.write(S)) { delete S.key; delete S.kk; say('이 브라우저가 기록을 막아 잠금을 끄지 못했어요', 'bad'); return; }
      useKey(); lockOffWrite(true); askPersist(); Q.wipe(); say('잠금을 껐어요. 로그인은 그대로예요'); /* 맡긴 기록은 잠금이 켜진 폰에만 둬요. 지난번 값(암호화)은 화면 28부터 그대로 */
    };
    if (proofKind === 'bio') { done(proof); return; } /* 지문으로 확인했으면 서버가 이미 아는 지문 열쇠를 그대로 */
    var key = LK.newSid();
    call({ action: 'bio', newBio: key }).then(function (res) { if (res.ok) { done(key); return; } say('잠금을 끄지 못했어요. ' + failText(res), 'bad'); });
  }
  function lockOnDone() { /* 쓰던 비밀번호가 맞으면: 폰에 둔 열쇠를 서버와 폰에서 지우고 다시 잠가요 */
    offSaved = { proof: null, kind: 'pin' };
    if (!S || !proof) { return; }
    call({ action: 'bio', newBio: '' }).then(function (res) {
      if (!res.ok) { useKey(); say('잠금을 켜지 못했어요. ' + failText(res), 'bad'); return; }
      delete S.key; delete S.kk; S.bio = null; LK.write(S); lockOffWrite(false); setupSkip = false; say('잠금을 켰어요');
    });
  }
  $('mBio').onclick = function () {
    if (!S) { return; }
    if (S.bio) {
      menuSay('끄는 중');
      withLogin(function () {
        call({ action: 'bio', newBio: '' }).then(function (res) {
          if (!res.ok) { menuSay(failText(res), 'bad'); return; }
          S.bio = null; LK.write(S); fillMenu(); menuSay('지문을 껐어요');
        });
      });
      return;
    }
    menuSay('폰의 안내대로 지문을 대 주세요');
    bioOn(function (t, kind) { fillMenu(); menuSay(t, kind); });
  };
  $('mOut').onclick = function () {
    var lose = loseText(); if (lose && !outArmed) { outArmed = true; menuSay(lose + ' 지워져요. 한 번 더 누르면 로그아웃', 'warn'); return; }
    signOutHere('로그아웃했어요. 다시 쓰려면 구글로 로그인해 주세요');
  };
  $('mOutAll').onclick = function () {
    if (!outAllArmed) { outAllArmed = true; menuSay('모든 기기가 로그아웃돼요.' + (loseText() ? ' ' + loseText() + ' 지워져요.' : '') + ' 한 번 더 누르면 진행', 'warn'); return; }
    outAllArmed = false; menuSay('로그아웃하는 중');
    withLogin(function () {
      call({ action: 'logoutAll' }).then(function (res) {
        if (!res.ok) { menuSay(res.error === 'unknown_action' ? '서버가 아직 이 기능을 몰라요' : failText(res), 'bad'); return; }
        signOutHere('모든 기기에서 로그아웃했어요(' + ((res.data && res.data.n) || 0) + '대). 다시 쓰려면 구글로 로그인해 주세요');
      });
    });
  };

