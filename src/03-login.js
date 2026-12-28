  function draftOf(date) { /* 이미 시트에 같은 값이 있으면 넣던 값이 아니에요 */
    var e = DR[date]; if (!e) { return null; }
    if (savedIn(D, { date: date, values: e.v, memo: typeof e.memo === 'string' ? e.memo : undefined })) { DRAFT.drop(date); return null; }
    return optIndex(date) < 0 ? null : e;
  }
  function draftN(e) { return Object.keys(e.v).length; }
  function warnRule(name, a) { var w = (D && D.config && D.config.warn) || {}; var p = (w.perAsset && Object.prototype.hasOwnProperty.call(w.perAsset, name) && w.perAsset[name]) || {}; return { ratio: firstOf(p.ratio, a ? Math.min(firstOf(w.ratio, 2), kindOf(a).ratio) : w.ratio, 2), minDiff: firstOf(p.minDiff, w.minDiff, 100000), zeroFrom: firstOf(p.zeroFrom, w.zeroFrom, 100000) }; }
  function jumpText(j, due) { /* 셈은 RULES.jump, 여기서는 말로만 */
    if (!j) { return ''; } var x = function (r) { return r >= 10 ? Math.round(r) : Math.round(r * 10) / 10; };
    return j.k === 'zero' ? '0원이 됐어요' : j.k === 'up' ? '지난번의 ' + x(j.r) + '배' : j.k === 'down' ? '지난번의 1/' + x(j.r) : j.k === 'less' ? short(j.d) + ' 줄었어요' : (due ? '예상보다 ' : '') + short(j.d) + ' 늘었어요';
  }
  function assetNamed(n) { return (D ? allA() : []).filter(function (a) { return a.name === n; })[0] || { name: n, cat: '' }; }
  function bigJump(v, lastV, name) { var a = assetNamed(name); return jumpText(RULES.jump(a, v, lastV, null, 0, warnRule(name, a)), 0); }
  function jumpOf(s) { /* 입력 중인 자산: 매달 넣는 돈과 적어 둔 넣은 돈까지 봐요 */
    var due = dueOf(s); return jumpText(RULES.jump(s.a, rawV(s), s.prev === null ? null : s.prev * s.g, cur ? flowSet(s.a.name, cur.date) : null, due, warnRule(s.a.name, s.a)), due);
  }
  function dueOf(s) { return cur && s.prevDate ? RULES.due(s.a, s.prevDate, cur.date, GP[s.prevDate + '>' + cur.date]) : 0; }

  /* ---------- 로그인 ---------- */
  function claims(token) {
    try {
      var p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var json = decodeURIComponent(Array.prototype.map.call(atob(p), function (c) { return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2); }).join(''));
      return JSON.parse(json) || {};
    } catch (e) { return {}; }
  }
  function tokenFresh() { return !!idToken && tokenExp * 1000 - Date.now() > 120000; }
  function onCredential(resp) {
    var t = resp && resp.credential;
    if (!t) { return; }
    idToken = t; tokenExp = Number(claims(t).exp) || 0; prefSet('asset.noauto', null);
    $('auth').classList.add('hide');
    var next = pending || load; pending = null;
    if (!S && !setupSkip && LK && window.crypto && crypto.subtle) { showLock('set', next); return; } /* 처음이면 비밀번호부터 정해요 */
    keepOpen(next); /* 22.11: 잠금을 안 쓰는 폰도 로그인은 남겨요 */
  }
  function showLogin(text) {
    $('authP').textContent = text || '';
    $('auth').classList.remove('hide');
    if (mode === 'load') { $('rows').classList.add('hide'); $('title').textContent = '자산 기록'; }
  }
  /* 로그인 증명이 필요할 때: 저장된 구글 로그인이 있으면 자동으로 받고, 없으면 버튼을 보여 줘요. */
  function needLogin(then, text) {
    pending = then || null;
    if (!gisReady) { showLogin(text); startGoogle(); return; }
    try {
      google.accounts.id.prompt(function (n) {
        var skipped = n && ((n.isNotDisplayed && n.isNotDisplayed()) || (n.isSkippedMoment && n.isSkippedMoment()));
        if (skipped && !idToken) { showLogin(text); }
      });
    } catch (x) { showLogin(text); }
    showLogin(text);
  }
  /* 구글 로그인 코드는 로그인이 필요할 때만 받아요(로그인이 유지되는 동안엔 안 받아서 앱이 더 빨리 열려요) */
  function startGoogle() {
    if (gisReady || gisTag) { return; }
    if (window.google && google.accounts && google.accounts.id) { googleOn(); return; }
    var was = $('authP').textContent; gisTag = document.createElement('script'); gisTag.src = 'https://accounts.google.com/gsi/client'; gisTag.async = true;
    gisTag.onload = function () { gisTag = null; $('authP').textContent = was; if (window.google && google.accounts && google.accounts.id) { googleOn(); } };
    gisTag.onerror = function () { gisTag.remove(); gisTag = null; $('authP').textContent = '구글에 연결하지 못했어요. 인터넷을 확인해 주세요.'; setTimeout(function () { $('authP').textContent = was; startGoogle(); }, 5000); };
    document.head.appendChild(gisTag);
  }
  function autoOff() { prefSet('asset.noauto', '1'); if (gisReady) { google.accounts.id.disableAutoSelect(); } } /* 로그아웃한 뒤 같은 계정으로 저절로 다시 들어가지 않게 */
  function googleOn() {
    var noAuto = pref('asset.noauto', '') === '1';
    google.accounts.id.initialize({
      client_id: cfg.CLIENT_ID,
      callback: onCredential,
      auto_select: !noAuto,
      cancel_on_tap_outside: false,
      context: 'signin',
      ux_mode: 'popup',
      use_fedcm_for_prompt: true
    });
    google.accounts.id.renderButton($('gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'ko', width: 260 });
    gisReady = true;
    if (noAuto) { google.accounts.id.disableAutoSelect(); } else if (!S || pending) { needLogin(pending, $('authP').textContent); }
  }

  /* ---------- 서버 부르기 ---------- */
  var AUTH_ERR = /^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/; /* 다시 로그인하거나 잠금을 풀어야 하는 답 */
  /* how: 비우면 잠금을 푼 증명(없으면 구글 증명), 'google'은 구글 증명만, 'bare'는 보낸 그대로 */
  /* 화면 39: 답을 끝없이 기다리지 않아요. 저장 등은 20초, 시트를 통째로 읽는 일은 30초. 늦으면 '인터넷 안 됨'처럼 다루되 late 표시를 달아요 */
  function call(body, how) {
    if (how !== 'bare') {
      if (how !== 'google' && S && proof) { body.sid = S.sid; body[proofKind] = proof; } else { body.idToken = idToken; }
    }
    var ac = window.AbortController ? new AbortController() : null, tm = 0, opt = { method: 'POST', body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', cache: 'no-store' };
    if (ac) { opt.signal = ac.signal; }
    var got = fetch(cfg.API_URL, opt).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'network' }; });
    var late = new Promise(function (res) { tm = setTimeout(function () { res({ ok: false, error: 'network', late: true }); if (ac) { ac.abort(); } }, body.action === 'load' ? 30000 : 20000); });
    return Promise.race([got, late]).then(function (r) { clearTimeout(tm); if (r && r.ok && r.data) { norm(r.data); norm(r.data.read); } return r; });
  }
  /* 증명이 곧 끝나면 먼저 다시 받고, 서버가 증명을 거절하면 다시 로그인한 뒤 같은 일을 이어서 해요. */
  function authReady() { return S ? !!proof : tokenFresh(); }
  function withLogin(run) {
    if (S) { if (proof || useKey()) { run(); return true; } showLock('open', run); return false; }
    if (!tokenFresh()) { idToken = null; needLogin(run, '다시 로그인해 주세요. 입력한 값은 그대로 있어요.'); return false; }
    run(); return true;
  }
  function failText(res) { if (res.late) { return ERR.late; } return res.error === 'sheet' ? String(res.message || '시트를 읽지 못했어요.') : (ERR[res.error] || '알 수 없는 문제가 생겼어요.'); }
  function handleFail(res, retry) {
    if (res.error === 'not_allowed') {
      /* 다른 계정으로 들어온 경우: 자동 로그인을 끄고 버튼만 보여 줘요(같은 계정으로 저절로 다시 시도하지 않게). */
      idToken = null;
      pending = retry;
      autoOff();
      showLogin(ERR.not_allowed);
      return;
    }
    if (res.error === 'no_token') {
      idToken = null;
      if (S) { dropSession(); setupSkip = true; } /* 서버를 버전 11로 되돌린 경우: 로그인 유지 없이 구글 로그인만 써요 */
      needLogin(retry, '다시 로그인해 주세요. 입력한 값은 그대로 있어요.');
      return;
    }
    if (res.error === 'session_gone') { dropSession(); needLogin(retry, ERR.session_gone); return; }
    if (res.error === 'pin_wrong' || res.error === 'bio_wrong' || res.error === 'bio_off') {
      if (freeS()) { dropSession(); needLogin(retry, ERR.session_gone); return; } /* 이 폰의 열쇠를 서버가 더는 몰라요: 비밀번호를 묻지 않고 구글로 */
      proof = null; if (S && S.bio && res.error !== 'pin_wrong') { S.bio = null; LK.write(S); showLock('open', retry, '지문을 다시 켜야 해요. 비밀번호를 눌러 주세요'); return; } /* 24: 맞지 않는 지문 열쇠로 되풀이하지 않게 */
      showLock('open', retry); return;
    }
    say(failText(res), 'bad');
  }

