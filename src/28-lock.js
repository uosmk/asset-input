  /* ---------- 잠금·로그인 유지 ---------- */
  var lockBack = null; /* 잠금 판을 닫은 뒤 포커스를 돌려줄 버튼 */
  var lockMode = '', lockThen = null, pinBuf = '', pinFirst = '', lockBusy = false, forgotArmed = false;
  var bioWait = null; /* 지문 창을 기다리는 중: 숫자·'잊었어요'·'다음에'를 누르면 기다림을 끝내요 */
  var BIO_WAIT_MS = 65000;
  function bioBegin(onLate) {
    var w = { ac: window.AbortController ? new AbortController() : null, timer: 0 };
    w.timer = setTimeout(function () { if (bioWait === w) { bioStop(); if (onLate) { onLate(); } } }, BIO_WAIT_MS);
    bioWait = w; return w;
  }
  function bioMine(w) { if (bioWait !== w) { return false; } bioWait = null; clearTimeout(w.timer); return true; }
  function bioStop() {
    if (!bioWait) { return false; }
    var w = bioWait; bioWait = null; clearTimeout(w.timer);
    if (w.ac) { try { w.ac.abort(); } catch (e) { /* 이미 끝남 */ } }
    lockBusy = false; return true;
  }
  function lockSay(t, kind) { var m = $('lockMsg'); m.className = 'lockMsg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function drawDots() {
    var d = $('dots'); d.textContent = '';
    for (var i = 0; i < 6; i++) { d.appendChild(el('i', i < pinBuf.length ? 'on' : '')); }
    d.setAttribute('aria-label', pinBuf.length + '자리 눌렀어요');
  }
  function shake() { var d = $('dots'); d.classList.remove('shake'); void d.offsetWidth; d.classList.add('shake'); }
  var LOCK_TEXT = {
    set: ['비밀번호 6자리를 정해 주세요', '', '잠금 없이 쓰기'],
    set2: ['한 번 더 눌러 주세요', '', '처음부터'],
    open: ['비밀번호를 눌러 주세요', '', '비밀번호를 잊었어요'],
    off: ['잠금을 끄려면 비밀번호를 눌러 주세요', '', '취소'],
    on: ['잠금을 켜려면 쓰던 비밀번호를 눌러 주세요', '', '취소'],
    offer: ['지문으로도 열까요?', '', '다음에']
  };
  function showLock(m, then, msg) {
    lockMode = m; if (then !== undefined) { lockThen = then || null; }
    bioStop(); pinBuf = ''; forgotArmed = false; lockBusy = false;
    if (m === 'set') { pinFirst = ''; }
    var tx = LOCK_TEXT[m];
    $('lockT').textContent = tx[0];
    $('lockP').textContent = tx[1] || lockDue(m);
    $('lockAlt').textContent = tx[2];
    $('pad').classList.toggle('hide', m === 'offer');
    $('dots').classList.toggle('hide', m === 'offer');
    $('lockYes').classList.toggle('hide', m !== 'offer');
    var bioKey = $('padBio');
    bioKey.classList.toggle('off', !(opening(m) && S && S.bio));
    bioKey.disabled = !(opening(m) && S && S.bio);
    bioKey.classList.remove('hint');
    lockSay(msg || '', msg ? 'bad' : '');
    drawDots();
    closeMenu(); if (popKind) { popClose(true); }
    $('lock').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true'); $('charts').setAttribute('aria-hidden', 'true');
    setTimeout(function () { (m === 'offer' ? $('lockYes') : $('lockIn')).focus({ preventScroll: true }); }, 30); /* 첫 숫자에 테두리가 생기지 않게 판 전체에 */
  }
  function hideLock() {
    bioStop(); lockMode = ''; pinBuf = '';
    $('lock').classList.add('hide'); $('charts').removeAttribute('aria-hidden'); if (!chartsOpen) { $('app').removeAttribute('aria-hidden'); }
    lastTouch = Date.now();
    var ae = document.activeElement; /* 잠금 판을 닫으면 손가락(포커스)이 갈 곳을 잃지 않게: 메뉴에서 왔으면 메뉴 버튼, 아니면 날짜 */
    if (!ae || ae === document.body || $('lock').contains(ae)) { var to = lockBack || $('dateBtn'); lockBack = null; if (to && to.offsetParent !== null) { try { to.focus(); } catch (x) {} } } else { lockBack = null; }
  }
  function opening(m) { return m === 'open' || m === 'off' || m === 'on'; } /* 'off'는 잠금을 끄기 전 본인 확인: 여는 것과 똑같이 확인해요 */
  function finishLock() { var t = lockThen; lockThen = null; hideLock(); if (t) { t(); } refreshOld(); }
  function dropSession() { keepCarry = null; S = null; proof = null; if (lockOffRead()) { setupSkip = true; } if (LK) { LK.clear(); } CACHE.wipe(); DRAFT.lock(); FLOW.lock(); QTY.lock(); } /* 화면 39: 로그인 유지가 끝나도 맡긴 기록·넣던 값은 암호로 남겨요. 지우는 것은 직접 로그아웃할 때만(signOutHere) */
  /* 지문을 등록한 기기: 앱을 열거나 다시 돌아오면 지문 창을 바로 띄워요 */
  /* 24: 기다리지 않고 바로 띄워요. 폰 브라우저는 앱이 앞에 나와 있어야(포커스) 지문 창을 허락해서, 아직이면 나오는 순간에 띄워요 */
  var bioSoon = 0, bioTry = 0;
  function autoBio() {
    bioTry = 0; clearTimeout(bioSoon);
    var go = function () { clearTimeout(bioSoon); window.removeEventListener('focus', go); if (!document.hidden && opening(lockMode)) { bioOpen(true); } };
    if (!document.hasFocus || document.hasFocus()) { go(); return; }
    window.addEventListener('focus', go); bioSoon = setTimeout(go, 600);
  }
  function bioHint(on) { var k = $('padBio'); if (k) { k.classList.toggle('hint', !!on); } }
  function lockNow() { if (!S || freeS() || lockMode || busy) { return; } proof = null; showLock('open', null); }

  function pinDone() {
    var pin = pinBuf;
    if (lockMode === 'set') { pinFirst = pin; showLock('set2'); return; }
    if (lockMode === 'set2') {
      if (pin !== pinFirst) { showLock('set', undefined, '두 번 누른 번호가 달라요. 다시 정해 주세요'); shake(); return; }
      lockBusy = true; lockSay('만드는 중');
      var sid = LK.newSid();
      LK.pinProof(pin, sid).then(function (p) {
        return call({ action: 'session', newSid: sid, newPin: p, dev: devKind() }, 'google').then(function (res) {
          if (!res.ok) {
            lockBusy = false;
            if (res.error === 'unknown_action') { setupSkip = true; lockSay('서버가 아직 로그인 유지를 몰라요. 이번엔 그냥 열어요'); setTimeout(finishLock, 1400); return; }
            if (S && res.error === 'no_token') { var th = lockThen; hideLock(); idToken = null; needLogin(function () { showLock('set', th); }, '잠금을 켜려면 구글로 한 번만 확인해 주세요'); return; } /* 쓰던 로그인은 그대로 */
            if (res.error === 'not_allowed' || res.error === 'no_token') { setupSkip = false; hideLock(); handleFail(res, lockThen); return; }
            showLock('set', undefined, failText(res)); return;
          }
          var was = S; S = { v: 1, sid: sid, exp: res.data.exp, bio: null };
          if (was && was.sid !== sid) { call({ action: 'logout', sid: was.sid }, 'bare'); } /* 잠금 없이 쓰던 열쇠는 서버에서도 지워요 */
          if (!LK.write(S)) { dropSession(); setupSkip = true; lockSay('이 브라우저가 기록을 막아 로그인 유지를 못 켰어요'); setTimeout(finishLock, 1600); return; }
          askPersist(); proof = p; proofKind = 'pin'; lockOffWrite(false); /* 잠금을 다시 켰어요 */
          LK.bioMaybe().then(function (can) { if (can) { showLock('offer'); } else { finishLock(); } });
        });
      }, function () { showLock('set', undefined, '이 브라우저에서는 비밀번호를 만들 수 없어요'); });
      return;
    }
    if (opening(lockMode)) {
      lockBusy = true; lockSay('확인하는 중');
      LK.pinProof(pin, S.sid).then(function (p) { tryProof('pin', p); }, function () { lockBusy = false; pinBuf = ''; drawDots(); lockSay('다시 눌러 주세요', 'bad'); });
    }
  }
  function tryProof(kind, p) {
    var save = proof, saveKind = proofKind;
    proof = p; proofKind = kind;
    var viaLoad = lockThen === load; /* 앱을 열 때: 확인과 불러오기를 한 번에(서버를 두 번 부르지 않게) */
    call({ action: viaLoad ? 'load' : 'ping' }).then(function (res) {
      lockBusy = false; pinBuf = ''; drawDots();
      if (res.ok && viaLoad) { takeSess(res); lockThen = null; hideLock(); boxesLoad().then(function () { initFresh(res.data); qCheck(); }); return; }
      if (!res.ok && viaLoad && res.error === 'sheet') { /* 증명은 맞았고 시트만 못 읽었어요 */
        lockThen = null; hideLock(); $('rows').textContent = ''; setTitle('불러오지 못했어요', false); retryBtn(); say(failText(res), 'bad'); return;
      }
      if (res.ok) {
        if (res.data && typeof res.data.exp === 'number') { S.exp = res.data.exp; }
        if (res.data && res.data.bio === false && S.bio) { S.bio = null; }
        LK.write(S); finishLock(); return;
      }
      proof = save; proofKind = saveKind;
      if (res.error === 'pin_wrong' || res.error === 'bio_wrong') {
        proof = null; shake();
        lockSay((kind === 'pin' ? '비밀번호가 맞지 않아요. ' : '지문 확인 값이 맞지 않아요. ') + (res.left ? res.left + '번 더 틀리면 구글로 다시 로그인해야 해요' : ''), 'bad');
        return;
      }
      if (res.error === 'no_token' || res.error === 'unknown_action') { /* 로그인 유지를 모르는 예전 서버 */
        var then0 = lockThen; lockThen = null; proof = null; dropSession(); setupSkip = true; hideLock();
        needLogin(then0 || load, '구글로 로그인해 주세요');
        return;
      }
      if (res.error === 'bio_off') { proof = null; S.bio = null; LK.write(S); showLock(lockMode === 'off' || lockMode === 'on' ? lockMode : 'open', undefined, '지문이 꺼져 있어요. 비밀번호를 눌러 주세요'); return; }
      if (res.error === 'session_gone') {
        var then = lockThen; lockThen = null; dropSession(); hideLock();
        needLogin(then || load, '로그인 유지가 끝났어요(오래 쓰지 않았거나 5번 틀렸어요). 구글로 다시 로그인해 주세요');
        return;
      }
      proof = null;
      lockSay(failText(res), 'bad');
    });
  }
  /* 24 지문은 폰이 이미 본인을 확인했으니 바로 열어요. 서버 확인은 뒤에서 하고, 그동안은 폰에 암호화해 둔 지난번 값을 옅게(누를 수 없게) 보여 줘요.
     서버가 거절하면 곧바로 다시 잠가요. 비밀번호는 전처럼 서버가 맞는지 확인한 뒤에만 열려요 */
  function bioFast(p) {
    var t = lockThen; lockThen = null; proof = p; proofKind = 'bio'; pinBuf = ''; lockBusy = false; hideLock();
    if (t === load || !D || mode === 'load') { (t || load)(); return; }
    if (t) { t(); return; } /* 하려던 일(저장 등)이 서버에 물어요 */
    call({ action: 'ping' }).then(function (res) {
      if (res.ok) { if (S && res.data && typeof res.data.exp === 'number') { S.exp = res.data.exp; LK.write(S); } return; }
      if (AUTH_ERR.test(res.error)) { handleFail(res, null); }
    });
  }
  function bioOpen(auto) {
    if (!S || !S.bio || !opening(lockMode) || lockBusy) { return; }
    lockBusy = true; lockSay(auto ? '' : '지문을 확인해 주세요'); bioHint(false);
    var t0 = Date.now();
    var w = bioBegin(function () { if (opening(lockMode)) { lockSay('지문 창이 뜨지 않았어요. 비밀번호를 눌러 주세요', 'bad'); bioHint(true); } });
    LK.bioGet(S.bio, w.ac ? w.ac.signal : undefined).then(function (p) { if (!bioMine(w)) { return; } if (lockMode === 'open') { bioFast(p); return; } lockSay('확인하는 중'); tryProof('bio', p); }, function (e) {
      if (!bioMine(w)) { return; }
      lockBusy = false;
      /* 자동으로 띄웠는데 창이 뜨지도 않고 바로 거절되면(폰이 '먼저 눌러야 해요'로 막은 경우) 지문 버튼만 살짝 깜빡여 알려요 */
      if (auto) {
        lockSay(''); if (Date.now() - t0 >= 1000 || !opening(lockMode)) { return; }
        bioHint(true);
        if (!bioTry++) { bioSoon = setTimeout(function () { if (!document.hidden && opening(lockMode) && !pinBuf && !lockBusy) { bioOpen(true); } }, 300); } /* 너무 일찍이라 거절됐을 수 있어서 한 번만 더 */
        return;
      }
      lockSay(e && e.message === 'noprf' ? '이 폰에서 지문 값을 받지 못했어요. 비밀번호로 열어 주세요' : '지문 확인을 멈췄어요. 다시 누르거나 비밀번호로 열어요', 'bad');
    });
  }
  function bioOn(after, signal) { /* 비밀번호로 연 상태에서만 */
    if (!S || !proof || proofKind !== 'pin') { after('비밀번호로 연 뒤에 켤 수 있어요', 'warn'); return; }
    LK.bioCreate(signal).then(function (r) {
      return call({ action: 'bio', newBio: r.proof }).then(function (res) {
        if (!res.ok) { after(failText(res), 'bad'); return; }
        S.bio = r.bio; LK.write(S); after('이제 지문으로도 열어요');
      });
    }, function (e) {
      after(e && e.message === 'noprf' ? '이 폰은 지문 잠금에 필요한 기능을 지원하지 않아요. 비밀번호로 열면 돼요' : '지문 등록을 멈췄어요', 'warn');
    });
  }
  function padPress(k) {
    lastTouch = Date.now();
    if (opening(lockMode) && bioStop()) { lockSay(''); } /* 지문 창을 기다리던 중이면 그만두고 비밀번호로 */
    if (lockBusy || !lockMode || lockMode === 'offer') { return; }
    if (k === 'del') { pinBuf = pinBuf.slice(0, -1); drawDots(); return; }
    if (!/^[0-9]$/.test(k) || pinBuf.length >= 6) { return; }
    pinBuf += k; drawDots();
    if (lockMsgSticky()) { lockSay(''); }
    if (pinBuf.length === 6) { setTimeout(pinDone, 120); }
  }
  function lockMsgSticky() { return $('lockMsg').textContent !== '' && pinBuf.length === 1; }
  (function buildPad() {
    var pad = $('pad');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'bio', '0', 'del'].forEach(function (k) {
      var b = el('button', 'pk' + (k === 'bio' || k === 'del' ? ' fn' : '')); b.type = 'button';
      if (k === 'bio') { b.id = 'padBio'; b.setAttribute('aria-label', '지문으로 열기'); b.appendChild(fingerIcon()); b.onclick = function () { bioOpen(false); }; }
      else if (k === 'del') { b.setAttribute('aria-label', '하나 지우기'); b.appendChild(delIcon()); b.onclick = function () { padPress('del'); }; }
      else { b.textContent = k; b.onclick = function () { padPress(k); }; }
      pad.appendChild(b);
    });
    document.addEventListener('keydown', function (e) {
      if (!lockMode || lockMode === 'offer') { return; }
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); padPress(e.key); } else if (e.key === 'Backspace') { e.preventDefault(); padPress('del'); }
    });
    $('lockAlt').onclick = function () {
      if (bioStop()) { lockSay(''); } /* 지문 창을 기다리던 중이면 그만두고 이 버튼대로 */
      if (lockBusy) { return; }
      if (lockMode === 'set') { /* 22.11: 잠금 없이 써도 로그인은 남겨요 */
        if (S) { finishLock(); return; }
        setupSkip = true; lockOffWrite(true); var go = lockThen; lockThen = null; hideLock(); keepOpen(go || function () {}); return;
      }
      if (lockMode === 'set2') { showLock('set'); return; }
      if (lockMode === 'offer') { finishLock(); return; }
      if (lockMode === 'off' || lockMode === 'on') { lockThen = null; hideLock(); proof = offSaved.proof; proofKind = offSaved.kind; offSaved = { proof: null, kind: 'pin' }; return; } /* 취소: 끄지 않고 그대로 */
      if (!forgotArmed) { forgotArmed = true; lockSay('이 기기의 로그인 유지를 지우고 구글로 다시 로그인해요. 맞으면 한 번 더 눌러 주세요', 'warn'); return; }
      var then = lockThen; lockThen = null;
      if (S) { call({ action: 'logout', sid: S.sid }, 'bare'); }
      dropSession(); hideLock();
      needLogin(then || load, '구글로 로그인하면 새 비밀번호를 정해요');
    };
    $('lockYes').onclick = function () {
      if (lockBusy) { return; }
      lockBusy = true; lockSay('폰의 안내대로 지문을 대 주세요');
      var w = bioBegin(function () { if (lockMode === 'offer') { lockSay('지문 창이 뜨지 않았어요. 다음에 해도 돼요', 'warn'); } });
      bioOn(function (t, kind) { if (!bioMine(w)) { return; } lockBusy = false; lockSay(t, kind); setTimeout(finishLock, kind ? 2200 : 900); }, w.ac ? w.ac.signal : undefined);
    };
  })();
  function fingerIcon() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    ['M6.5 6.4A7.6 7.6 0 0 1 19.6 11', 'M4.4 9.6a7.7 7.7 0 0 0-.2 2.6c0 2 .5 3.8 1.3 5.4', 'M8.1 19.3a12 12 0 0 1-1.7-6.9 5.6 5.6 0 0 1 11.2 0v.6', 'M10.8 20.6a14 14 0 0 1-1.9-8 3.1 3.1 0 0 1 6.2 0c0 2.6.4 4.8 1.3 6.6', 'M12 12.5c0 3 .6 5.6 1.8 7.8', 'M19.6 14.5a17 17 0 0 0 .3 3.4'].forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.appendChild(p);
    });
    return s;
  }
  function icoBack(fn, aria) { var b = navBtn('', 'ghost ico', 'prevBtn', fn); b.setAttribute('aria-label', aria); b.appendChild(chevIcon()); return b; }
  function chevIcon() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', 'M14.5 5.5 8 12l6.5 6.5'); s.appendChild(p); return s;
  }
  function delIcon() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    ['M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z', 'M12.5 9.5l5 5', 'M17.5 9.5l-5 5'].forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.appendChild(p);
    });
    return s;
  }
  /* 자동 잠금: 5분 동안 안 만지거나, 1분 넘게 다른 앱에 있다 돌아오면 */
  ['pointerdown', 'keydown', 'input'].forEach(function (t) { document.addEventListener(t, function () { lastTouch = Date.now(); }, true); });
  /* 앱을 벗어나는 순간 로고만 보이게(최근 앱 목록의 작은 화면에 금액이 남지 않게). 돌아오면 바로 걷어요 */
  function cover(on) { $('cover').classList.toggle('hide', !on); }
  window.addEventListener('pagehide', function () { cover(true); }); window.addEventListener('pageshow', function () { cover(false); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); cover(true); return; }
    if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) { lockNow(); }
    hiddenAt = 0; cover(false); refreshOld(); /* 화면 39 */
    if (opening(lockMode)) { autoBio(); } /* 잠긴 채로 돌아왔으면(방금 잠겼든 전부터 잠겨 있었든) 지문 창부터 */
  });
  setInterval(function () { if (S && proof && !freeS() && !lockMode && Date.now() - lastTouch > IDLE_MS) { lockNow(); } }, 15000);

