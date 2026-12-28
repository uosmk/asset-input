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
    menuVals(); ['mYear', 'mMemos', 'mHist', 'mGoal', 'mDays'].forEach(function (id) { $(id).disabled = !D || mode === 'load' || stale; });
    swSet('mSkip', skipOn());
    var v22 = !!D && has(D, 'paused'); $('mDev').classList.toggle('hide', !v22); $('mOutAll').classList.toggle('hide', v22); /* 서버 22부터 기기 목록. '모든 기기에서 로그아웃'은 그 안에 있어요 */
    ['mBk', 'mDev'].forEach(function (id) { $(id).disabled = !D || mode === 'load' || stale; });
    var bk = D && D.backup, bad1 = !!bk && !!bk.err; $('mBk').querySelector('.bkV').textContent = v22 && D.paused ? '저장 멈춤' : bad1 ? '백업 안 됨' : bk && bk.last ? dshort(bk.last) : ''; $('mBk').classList.toggle('bad', bad1 || (v22 && D.paused));
    $('mBuzz').classList.toggle('hide', !canBuzz()); /* 진동이 없는 기기(아이폰 등)에서는 안 보여요 */
    swSet('mBuzz', pref('asset.buzz', 'on') === 'on');
    if (window.THEME) { [].forEach.call($('mTheme').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.m === THEME.mode() ? 'true' : 'false'); }); }
    var qn = Q.count(), cn = CACHE.has() || Object.keys(DR).length > 0 || FLOW.count() > 0 || QTY.get() > 0; $('mWipe').classList.toggle('hide', !qn && !cn); /* B1: 맡긴 기록과 암호화해 둔 지난번 값을 함께 지워요 */
    $('mWipe').textContent = wipeArmed ? '한 번 더 누르면 지워요' : qn ? '아직 안 올린 기록 ' + qn + '개 지우기' : '이 폰에서 지우기';
    /* 묶음 안 항목이 모두 숨으면 묶음 이름도 숨겨요 */
    Array.prototype.forEach.call($('menu').querySelectorAll('.mgrp'), function (g) {
      var any = Array.prototype.some.call(g.querySelectorAll('.mi'), function (b) { return !b.classList.contains('hide'); });
      g.classList.toggle('hide', !any);
    });
  }
  function swSet(id, on) { var b = $(id); b.classList.toggle('on', on); b.setAttribute('aria-checked', on ? 'true' : 'false'); }
  var wipeArmed = false;
  function menuPage(p, focus) { var mb = $('menu').querySelector('.menuIn'), h0 = menuOpen && focus ? mb.offsetHeight : 0, dir = p === 'main' || p === 'set' && menuP === 'out' ? 'B' : 'F'; menuPage1(p, focus); if (h0) { growFrom(mb, h0); mb.removeAttribute('data-sw'); void mb.offsetWidth; mb.setAttribute('data-sw', dir); } else { mb.removeAttribute('data-sw'); } }
  function menuPage1(p, focus) { /* 화면 41: 자주 쓰는 것만 메뉴에, 한 번 정하면 그만인 것은 설정에 */
    menuP = p; guardLater(); $('menu').setAttribute('data-p', p); $('menuT').textContent = p === 'set' ? '설정' : p === 'out' ? '로그아웃·지우기' : '메뉴'; $('mBack').classList.toggle('hide', p === 'main'); $('mBack').setAttribute('aria-label', p === 'out' ? '설정으로' : '메뉴로'); menuSay('');
    outAllArmed = false; outArmed = false; updArmed = false; wipeArmed = false; offAsk = false; $('menu').querySelector('.menuIn').scrollTop = 0; fillMenu(); if (focus) { $(focus).focus(); }
  }
  $('mSet').onclick = function () { buzz(4); menuPage('set', 'mBack'); };
  function menuUp() { if (menuP === 'out') { menuPage('set', 'mAway'); } else { menuPage('main', 'mSet'); } }
  $('mBack').onclick = menuUp; $('mAway').onclick = function () { buzz(4); menuPage('out', 'mBack'); };
  $('mGoal').onclick = function () { fromMenu(openGoal, 'main'); }; $('mDays').onclick = function () { fromMenu(openDays, 'main'); };
  /* 메뉴에서 연 창은 ‹ 와 뒤로 가기로 메뉴에 돌아와요(온 길로). ✕는 바로 홈 */
  var VIA = '', popVia = '', goalVia = '', mgVia = '';
  function fromMenu(fn, page) { closeMenu(); VIA = page; fn(); VIA = ''; }
  function viaTake() { var v = VIA; VIA = ''; return v; }
  function viaBack(v) { if (v && D && !lockMode) { openMenu(); if (v === 'set') { menuPage('set'); } } }
  function openMenu() {
    VIA = '';
    if (lockMode) { return; }
    menuOpen = true; outAllArmed = false; outArmed = false; updArmed = false; wipeArmed = false; offAsk = false; menuPage('main');
    unshut('menu'); guardLater();
    $('mClose').focus();
  }
  function closeMenu() { if (!menuOpen) { return; } menuOpen = false; shut('menu'); guardLater(); }
  /* 로그아웃하면 닫혀 있는 창에 남은 금액까지 지워요. 글자 자리는 그대로 두어서 다시 들어오면 그 자리에 새로 적혀요 */
  function sheetsOff() {
    var won = /\d,\d{3}|\d\s*[만억]|\d{6}/, w; menuVals();
    [].forEach.call(document.querySelectorAll('.sheet, .menu'), function (b) {
      w = document.createTreeWalker(b, 4); while (w.nextNode()) { if (won.test(w.currentNode.data)) { w.currentNode.data = ''; } }
      [].forEach.call(b.querySelectorAll('[aria-label], [aria-valuetext]'), function (n) { ['aria-label', 'aria-valuetext'].forEach(function (a) { if (won.test(n.getAttribute(a) || '')) { n.removeAttribute(a); } }); });
      [].forEach.call(b.querySelectorAll('[data-s]'), function (n) { n.removeAttribute('data-s'); }); /* 바뀐 게 없으면 안 그리던 표시(금액이 들어 있어요) */
      [].forEach.call(b.querySelectorAll('input:not([type=range]), textarea'), function (n) { n.value = ''; });
    });
  }
  function resetScreen() {
    LEFT = {}; mgLeft = null; guardLater(); /* 적다 만 글자도 지워요 */
    LP = null; pendFresh = null; clearTimeout(pendTm); keepCarry = null; /* 화면 28: 받는 중이던 값은 버려요 */
    D = null; DRAFT.lock(); FLOW.lock(); QTY.lock(); cur = null; mode = 'load'; edited = false; trend = null; trendWait = null; trendBase = null; pendingPts = [];
    steps = []; stage = ''; typing = false; lastSave = null; busy = false;
    closeCharts(); closeMg(false); closeDates(); popClose(true); staleOn(false); wantAt = ''; stBlank('');
    haOff(); $('rows').textContent = ''; setTitle('자산 기록', false); $('dday').textContent = '';
    showBal(null, null, null, null);
    $('chartBtn').disabled = true; $('homeBtn').disabled = true; $('btns').textContent = ''; say(''); sheetsOff();
  }
  function loseList() { /* 로그아웃하거나 지우면 되살릴 수 없는 것 */
    DRAFT.flush(); var n = Q.count(), o = [], q = QTY.get();
    if (n) { o.push('안 올린 기록 ' + n + '개'); } if (Object.keys(DR).length || (edited && mode === 'edit')) { o.push('넣던 값'); } if (FLOW.only()) { o.push('못 보낸 넣은 돈'); }
    if (q) { o.push('비트코인 수량 ' + (q / 1e8).toFixed(8).replace(/\.?0+$/, '') + ' BTC(적어 두세요)'); } return o;
  }
  function loseText() { var o = loseList(); return o.length ? '지워지는 것: ' + o.join(', ') : ''; }
  function signOutHere(text) {
    if (S) { call({ action: 'logout', sid: S.sid }, 'bare'); }
    dropSession(); Q.wipe(); DRAFT.wipe(); FLOW.wipe(); QTY.wipe(); PREFS.wipe(); freshDev = []; idToken = null; tokenExp = 0; setupSkip = lockOffRead(); /* 잠금을 꺼 둔 기기는 다시 로그인해도 비밀번호를 묻지 않아요 */
    autoOff(); closeMenu(); resetScreen();
    showLogin(text); startGoogle();
  }
  $('menuBtn').onclick = openMenu;
  $('mClose').onclick = function () { closeMenu(); $('menuBtn').focus(); };
  $('menu').addEventListener('click', function (e) { if (e.target === $('menu')) { closeMenu(); } });
  document.addEventListener('keydown', function (e) { if (menuOpen && e.key === 'Escape') { if (menuP !== 'main') { menuUp(); return; } closeMenu(); $('menuBtn').focus(); } });
  $('mAssets').onclick = function () { fromMenu(openMg, 'main'); };
  $('mOrder').onclick = function () { fromMenu(openOrder, 'main'); };
  $('mYear').onclick = function () { fromMenu(openYear, 'main'); };
  $('mMemos').onclick = function () { fromMenu(openMemos, 'main'); };
  $('mHist').onclick = function () { fromMenu(openHist, 'main'); };
  $('mBk').onclick = function () { fromMenu(openKeep, 'set'); };
  $('mDev').onclick = function () { fromMenu(openDevices, 'set'); };
  $('mSkip').onclick = function () { var on = !skipOn(); prefSet('asset.skip', on ? null : 'off'); fillMenu(); buzz(8); if (stage === 'step') { showStep(at); } };
  /* 화면 30 메모 모아 보기: 최근 것부터. 누르면 그날 기록으로 */
  function openMemos() {
    if (!D) { return; }
    var ds = D.memos && typeof D.memos === 'object' ? Object.keys(D.memos).filter(function (d) { return YMD.test(d) && memoOf(d); }).sort().reverse() : [];
    popOpen('memos', '메모', function (body) {
      if (!ds.length) { body.appendChild(el('p', 'popP', '메모 없음')); return; }
      var L = el('div', 'whL'), rl = recList().map(function (o) { return o.date; });
      ds.forEach(function (d) {
        var ok = rl.indexOf(d) >= 0, b = el('button', 'mi memI', ''); b.type = 'button'; b.disabled = !ok;
        b.appendChild(el('span', 'memD', dlong(d))); b.appendChild(el('span', 'memT', memoOf(d)));
        var k = trend ? trend.dates.indexOf(d) : -1, p = k >= 0 ? prevFix(trend, k) : -1, c = p >= 0 && trend.net[k] !== null ? trend.net[k] - trend.net[p] : 0; if (c) { b.appendChild(el('span', 'memC ' + cls(c), vSH(c))); }
        b.onclick = function () { if (mode === 'edit' && edited) { if (!DRAFT.can()) { popSay('적던 값을 먼저 저장해 주세요', 'warn'); return; } DRAFT.flush(); } popClose(true); say(''); showHome(d); $('dateBtn').focus(); }; L.appendChild(b);
      });
      body.appendChild(L);
    });
  }
  /* 고친 이력(서버 21): 언제 무엇이 바뀌었는지. 전 값을 고르면 그날 입력 화면에 채워 두고, 저장을 눌러야 시트가 바뀌어요 */
  function openHist() {
    popOpen('hist', '고친 기록', function (body) {
      ask(body, 'hist', { action: 'hist' }, has(D, 'backup'), openHist, function (data) {
        var l = (Array.isArray(data.hist) ? data.hist : []).filter(function (h) { return h && Array.isArray(h.ch) && histRows(h).length; });
        if (!l.length) { return '고친 기록 없음'; }
        l.slice(0, 60).forEach(function (h) { body.appendChild(histCard(h)); });
      });
    });
  }
  /* 창 안에서 서버에 물어 보여 주기: 불러오는 중 → 내용. draw가 글자를 돌려주면 그 글만 보여요 */
  function ask(body, kind, req, known, again, draw) {
    var say1 = function (t) { body.textContent = ''; body.appendChild(el('p', 'popP', t)); }; say1('불러오는 중');
    if (!known) { say1('서버를 새 버전으로 올리면 보여요'); return; }
    withLogin(function () {
      call(req).then(function (res) {
        if (popKind !== kind) { return; } if (!res.ok) { if (AUTH_ERR.test(res.error)) { popClose(true); handleFail(res, again); return; } say1(failText(res)); return; }
        body.textContent = ''; var t = draw(res.data || {}); if (t) { say1(t); }
      });
    });
  }
  /* 이력 한 건 → 줄 [이름, 전, 뒤, 되돌릴 자산이면 true]. 처음 적은 기록의 금액은 고친 것이 아니라서 빼요. 새 종류를 더할 때는 HIST에 이름만 더하면 돼요 */
  var HIST = { asset: '', goal: '목표', targets: '목표 비율', restore: '되살림' }, HIST_AS = { add: '더함', cancel: '추가 취소' };
  function histRows(h) {
    var won = function (v) { return v === null || v === undefined || v === '' ? '빈칸' : typeof v === 'number' ? vF(v) : String(v); }, pc = function (v) { return v === null ? '없음' : v + '%'; }, plain = function (v) { return v === '' || v === null ? '없음' : YMD.test(v) ? dlong(v) : typeof v === 'number' ? vF(v) : String(v); };
    if (h.kind === 'save') {
      return h.ch.filter(function (x) { return x[1] !== null; }).map(function (x) { return [nmOf(x[0]), won(x[1]), won(x[2])]; })
        .concat(Array.isArray(h.memo) && h.memo[0] ? [['메모', h.memo[0], h.memo[1] || '지움']] : [], (Array.isArray(h.flow) ? h.flow : []).filter(function (x) { return x[1] !== null; }).map(function (x) { return [nmOf(x[0]) + ' 넣은 돈', won(x[1]), x[2] === null ? '저절로' : won(x[2])]; }));
    }
    if (h.kind === 'restore') { return h.ch.slice(0, 6).map(function (x) { return [x[0], '빈칸', won(x[2])]; }).concat(h.ch.length > 6 ? [['그 밖 ' + (h.ch.length - 6) + '칸', '', '']] : [], h.keep ? [['메모·목표 등 ' + h.keep + '칸', '', '']] : []); }
    return h.ch.map(function (x) { var f = h.kind === 'targets' ? pc : / %$/.test(x[0]) ? pc : plain; return [String(x[0]).replace(/ %$/, ''), f(x[1]), f(x[2])]; });
  }
  function histCard(h) {
    var c = el('div', 'hsC'), t = new Date(h.at + 9 * 3600000).toISOString(), hd = el('div', 'hsH'), sv1 = h.kind === 'save';
    hd.appendChild(el('b', '', sv1 ? dlong(h.date) : h.kind === 'asset' ? nmOf(h.name) + (HIST_AS[h.what] ? ' ' + HIST_AS[h.what] : '') : HIST[h.kind] || h.kind)); hd.appendChild(el('span', '', dshort(t.slice(0, 10)) )); c.appendChild(hd);
    histRows(h).forEach(function (x) { var r = el('div', 'hsR'); r.appendChild(el('span', 'hsN', x[0])); if (x[1] || x[2]) { r.appendChild(el('span', 'hsV', x[1] + ' → ' + x[2])); } c.appendChild(r); });
    var ch = sv1 ? h.ch.filter(function (x) { return x[1] !== null; }) : [], fl = sv1 && Array.isArray(h.flow) ? h.flow : [], mm = sv1 && Array.isArray(h.memo) ? h.memo : null;
    if (!sv1 || optIndex(h.date) < 0) { return c; }
    var b = popBtn('전 값으로 고치기', 'kb', function () {
      if (mode === 'edit' && edited) { if (!DRAFT.can()) { popSay('적던 값을 먼저 저장해 주세요', 'warn'); return; } DRAFT.flush(); }
      var v = {}; ch.forEach(function (x) { v[x[0]] = x[1]; }); popClose(true); buzz(8);
      if (mode === 'edit' && cur) { FLOW.leave(cur.date, edited); } cur = null; wantReview = true; openDate(optIndex(h.date), v);
      fl.forEach(function (x) { FLOW.set(h.date, x[0], x[1]); }); if (mm) { cur.memoNew = mm[0]; } edited = true; showReview(); say('전 값을 채웠어요. 저장해야 시트가 바뀌어요', 'warn');
    });
    c.appendChild(b); return c;
  }
  /* 화면 30 그래프에 표시할 날(전역 등): 이름과 날짜, 5개까지. 서버에도 둬서 폰을 바꿔도 그대로예요 */
  function openDays() {
    if (!D) { return; }
    popOpen('days', '만기·기념일', function (body, btns) {
      var L = el('div', 'whL'), paint = function () {
        L.textContent = ''; var a = myDays(), row = function (n, d) { var r = el('div', 'dayR'), t = el('span', 'memT', ''), q = daysBetween(D.today, d); t.appendChild(el('b', '', n)); t.appendChild(el('span', 'memD', dlong(d))); r.appendChild(t); r.appendChild(el('span', 'dN' + (q < 0 ? ' off' : ''), q === 0 ? '오늘' : q < 0 ? '지남' : q.toLocaleString('ko-KR') + '일 뒤')); r.dataset.d = d; return r; };
        a.forEach(function (x, j) { var r = row(x.n, x.d), del = popBtn('', 'mgB dx', function () { a.splice(j, 1); prefSet('asset.days', a.length ? JSON.stringify(a) : null); PREFS.mark('days'); buzz(6); paint(); popSay(''); if (chartsOpen) { draw(); } }); del.setAttribute('aria-label', x.n + ' 지우기'); r.appendChild(del); L.appendChild(r); });
        D.assets.forEach(function (x) { if (active(x, D.today) && YMD.test(x.end || '')) { L.appendChild(row(nmOf(x.name).replace(/\([^)]*\)$/, '') + ' 만기', x.end)); } });
        [].slice.call(L.children).sort(function (x, y) { return x.dataset.d < y.dataset.d ? -1 : 1; }).forEach(function (r) { L.appendChild(r); }); /* 가까운 날부터 한 줄로 */
      };
      paint(); body.appendChild(L);
      var g = el('div', 'dayF'), n = document.createElement('input'), d = document.createElement('input');
      n.type = 'text'; n.className = 'fi'; n.maxLength = 10; n.id = 'dayN'; n.placeholder = '이름'; n.setAttribute('aria-label', '이름'); n.autocomplete = 'off';
      d.type = 'date'; d.className = 'fi'; d.id = 'dayD'; d.setAttribute('aria-label', '날짜'); d.min = '2000-01-01'; d.max = '2099-12-31'; g.appendChild(n); g.appendChild(d); body.appendChild(g);
      btns.appendChild(popBtn('더하기', 'save', function () {
        var a = myDays(), nm = memoClean(n.value).slice(0, 10);
        if (!nm) { popSay('이름을 적어 주세요', 'bad'); n.focus(); return; } if (!YMD.test(d.value)) { popSay('날짜를 골라 주세요', 'bad'); d.focus(); return; } if (a.length >= 5) { popSay('5개까지예요', 'bad'); return; }
        a.push({ n: nm, d: d.value }); a.sort(function (x, y) { return x.d < y.d ? -1 : 1; }); prefSet('asset.days', JSON.stringify(a)); PREFS.mark('days'); n.value = ''; d.value = ''; buzz(12); paint(); popSay(''); if (chartsOpen) { draw(); }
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
    if (!wipeArmed) { wipeArmed = true; fillMenu(); menuSay((loseText() ? loseText() + '. ' : '') + '시트는 그대로예요', 'warn'); return; }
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
    var lose = loseText(); if (lose && !outArmed) { outArmed = true; menuSay(lose + '. 한 번 더 누르면 로그아웃', 'warn'); return; }
    signOutHere('로그아웃했어요. 다시 쓰려면 구글로 로그인해 주세요');
  };
  function outAll(tell) { /* 설정(서버 21까지)과 기기 창에서 같이 써요 */
    if (!outAllArmed) { outAllArmed = true; tell('모든 기기가 로그아웃돼요.' + (loseText() ? ' ' + loseText() + '.' : '') + ' 한 번 더 누르면 진행', 'warn'); return; }
    outAllArmed = false; tell('로그아웃하는 중');
    withLogin(function () {
      call({ action: 'logoutAll' }).then(function (res) {
        if (!res.ok) { tell(res.error === 'unknown_action' ? '서버가 아직 이 기능을 몰라요' : failText(res), 'bad'); return; }
        popClose(true); signOutHere('모든 기기에서 로그아웃했어요(' + ((res.data && res.data.n) || 0) + '대). 다시 쓰려면 구글로 로그인해 주세요');
      });
    });
  }
  $('mOutAll').onclick = function () { outAll(menuSay); };

