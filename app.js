/* 자산 기록 앱 (화면 버전 20)
   - 로그인 증명(ID 토큰)은 이 화면의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 로그인 유지(화면 17~): 구글 로그인 뒤 6자리 비밀번호를 정하면 30일 동안 비밀번호·지문으로 열어요(lock.js).
     지문 창이 뜨지 않고 멈추는 기기에서도 숫자·'잊었어요'를 누르면 기다림을 끝내고, 65초 뒤엔 저절로 풀려요.
     비밀번호 증명도 메모리에만 두고, 잠그면(5분 동안 안 만지거나, 1분 넘게 다른 앱에 있다 오면) 지워요.
   - 시트에서 온 글자는 모두 textContent로 넣어서, 시트 글자에 코드가 섞여도 실행되지 않아요.
   - 그래프는 서버가 '차트데이터' 시트의 숫자만 보내 주고(action trend), 화면이 숫자 모양을 확인한 뒤 SVG로 직접 그려요.
     입력 화면을 연 뒤 미리 받아 둬서 그래프 버튼을 누르면 바로 열려요.
   - 업데이트: version.json의 번호가 이 파일의 CLIENT_VERSION보다 크면 새 파일을 받아 다시 열어요.
     새 버전을 올릴 때는 CLIENT_VERSION, version.json, index.html의 ?v= 숫자를 같이 1 올려요. */
(function () {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = ''; return; } /* 다른 사이트 안에 끼워 넣으면 그리지 않아요 */

  var CLIENT_VERSION = 20;
  var cfg = window.APP_CONFIG || {};
  var D = null, cur = null, busy = false, confirmArmed = false, earlyArmed = false, mode = 'load', edited = false, updArmed = false;
  var fillBack = null, wantDate = null;
  var idToken = null, tokenExp = 0, pending = null, gisReady = false;
  var LK = window.LockKit || null;
  var S = LK ? LK.read() : null;            /* 이 기기의 로그인 유지 기록(열쇠·만료·지문 등록) */
  var proof = null, proofKind = 'pin';      /* 잠금을 푼 뒤 메모리에만 두는 증명 */
  var setupSkip = false, lastTouch = Date.now(), hiddenAt = 0;
  var IDLE_MS = 5 * 60000, AWAY_MS = 60000;
  var $ = function (id) { return document.getElementById(id); };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  var ERR = {
    no_token: '로그인이 필요해요.',
    not_allowed: '본인 구글 계정으로 로그인해 주세요.',
    busy: '잘못된 요청이 많아 10분 동안 잠겨 있어요. 잠시 뒤 다시 열어 주세요.',
    bad_request: '앱을 닫았다 다시 열어 주세요.',
    unknown_action: '서버가 아직 이 기능을 몰라요. 잠시 뒤 다시 해 주세요.',
    write_off: '저장은 아직 꺼져 있어요.',
    edit_off: '아직 준비 중이에요.',
    session_gone: '로그인 유지가 끝났어요. 구글로 다시 로그인해 주세요. 입력한 값은 그대로 있어요.',
    server: '서버에 문제가 생겼어요. 잠시 뒤 다시 해 주세요.',
    network: '인터넷 연결을 확인하고 다시 눌러 주세요.'
  };

  function fmt(n) { return (n === null || n === undefined || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR'); }
  function signed(n) { return (n === null || n === undefined || isNaN(n)) ? '' : (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(Math.round(n)).toLocaleString('ko-KR'); }
  function chgText(n) { return n === 0 ? '변화 없음' : signed(n); }
  function cls(n) { return n > 0 ? 'up' : n < 0 ? 'down' : ''; }
  function parts(s) { var p = s.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function dlabel(s) { var p = parts(s); var w = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); return p.m + '월 ' + p.d + '일 ' + WD[w] + '요일'; }
  function dshort(s) { var p = parts(s); return p.m + '월 ' + p.d + '일'; }
  function daysBetween(a, b) { var x = parts(a), y = parts(b); return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 86400000); }
  function monthsBetween(a, b) { var x = parts(a), y = parts(b); var m = (y.y - x.y) * 12 + (y.m - x.m); if (y.d < x.d) { m -= 1; } return Math.max(0, m); }
  function active(a, d) { return a.start !== '' && d >= a.start && (a.end === '' || d <= a.end); }
  function selfPart(a, v, d) { var r = (a.ratioDate && d >= a.ratioDate) ? a.ratio2 : a.ratio; if (v < 0) { return v * r; } return Math.max(0, v - a.excl) * r; }
  function readVal(el) { var t = el.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 13); return t === '' ? null : Number(t); }
  function setVal(el, n) { el.value = (n === null || n === undefined) ? '' : Math.round(n).toLocaleString('ko-KR'); }
  function say(t, kind) { $('msg').className = 'msg' + (kind ? ' ' + kind : ''); $('msg').textContent = t || ''; }
  function firstOf(a, b, c) { return (a !== undefined && a !== null) ? a : (b !== undefined && b !== null) ? b : c; }
  function el(tag, className, text) { var e = document.createElement(tag); if (className) { e.className = className; } if (text !== undefined) { e.textContent = text; } return e; }
  function warnRule(name) { var w = (D && D.config && D.config.warn) || {}; var p = (w.perAsset && Object.prototype.hasOwnProperty.call(w.perAsset, name) && w.perAsset[name]) || {}; return { ratio: firstOf(p.ratio, w.ratio, 2), minDiff: firstOf(p.minDiff, w.minDiff, 100000), zeroFrom: firstOf(p.zeroFrom, w.zeroFrom, 100000) }; }
  function bigJump(v, lastV, name) {
    if (lastV === null || lastV === undefined || v === null) { return ''; }
    var R = warnRule(name);
    if (v === 0 && lastV >= R.zeroFrom) { return '0원이 됐어요'; }
    if (lastV <= 0 || v <= 0 || Math.abs(v - lastV) < R.minDiff) { return ''; }
    var r = v / lastV;
    if (r >= R.ratio) { return '지난번의 ' + (r >= 10 ? Math.round(r) : Math.round(r * 10) / 10) + '배'; }
    if (r <= 1 / R.ratio) { return '지난번의 1/' + (1 / r >= 10 ? Math.round(1 / r) : Math.round(10 / r) / 10); }
    return '';
  }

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
    idToken = t; tokenExp = Number(claims(t).exp) || 0;
    $('auth').classList.add('hide');
    var next = pending || load; pending = null;
    if (!S && !setupSkip && LK && window.crypto && crypto.subtle) { showLock('set', next); return; } /* 처음이면 비밀번호부터 정해요 */
    next();
  }
  function showLogin(text) {
    $('authP').textContent = text || '';
    $('auth').classList.remove('hide');
    if (mode === 'load') { $('rows').classList.add('hide'); $('title').textContent = '자산 기록'; }
  }
  /* 로그인 증명이 필요할 때: 저장된 구글 로그인이 있으면 자동으로 받고, 없으면 버튼을 보여 줘요. */
  function needLogin(then, text) {
    pending = then || null;
    if (!gisReady) { showLogin(text); return; }
    try {
      google.accounts.id.prompt(function (n) {
        var skipped = n && ((n.isNotDisplayed && n.isNotDisplayed()) || (n.isSkippedMoment && n.isSkippedMoment()));
        if (skipped && !idToken) { showLogin(text); }
      });
    } catch (x) { showLogin(text); }
    showLogin(text);
  }
  function startGoogle() {
    if (!window.google || !google.accounts || !google.accounts.id) { setTimeout(startGoogle, 150); return; }
    google.accounts.id.initialize({
      client_id: cfg.CLIENT_ID,
      callback: onCredential,
      auto_select: true,
      cancel_on_tap_outside: false,
      context: 'signin',
      ux_mode: 'popup',
      use_fedcm_for_prompt: true
    });
    google.accounts.id.renderButton($('gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'ko', width: 260 });
    gisReady = true;
    if (!S) { needLogin(null); } /* 로그인 유지 중이면 구글을 부르지 않고 잠금 화면만 */
  }

  /* ---------- 서버 부르기 ---------- */
  /* how: 비우면 잠금을 푼 증명(없으면 구글 증명), 'google'은 구글 증명만, 'bare'는 보낸 그대로 */
  function call(body, how) {
    if (how !== 'bare') {
      if (how !== 'google' && S && proof) { body.sid = S.sid; body[proofKind] = proof; } else { body.idToken = idToken; }
    }
    return fetch(cfg.API_URL, { method: 'POST', body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'network' }; });
  }
  /* 증명이 곧 끝나면 먼저 다시 받고, 서버가 증명을 거절하면 다시 로그인한 뒤 같은 일을 이어서 해요. */
  function authReady() { return S ? !!proof : tokenFresh(); }
  function withLogin(run) {
    if (S) { if (proof) { run(); return true; } showLock('open', run); return false; }
    if (!tokenFresh()) { idToken = null; needLogin(run, '다시 로그인해 주세요. 입력한 값은 그대로 있어요.'); return false; }
    run(); return true;
  }
  function failText(res) { return res.error === 'sheet' ? String(res.message || '시트를 읽지 못했어요.') : (ERR[res.error] || '알 수 없는 문제가 생겼어요.'); }
  function handleFail(res, retry) {
    if (res.error === 'not_allowed') {
      /* 다른 계정으로 들어온 경우: 자동 로그인을 끄고 버튼만 보여 줘요(같은 계정으로 저절로 다시 시도하지 않게). */
      idToken = null;
      pending = retry;
      try { google.accounts.id.disableAutoSelect(); } catch (x) { /* 구글 버튼이 아직 없으면 그냥 버튼 안내 */ }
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
    if (res.error === 'pin_wrong' || res.error === 'bio_wrong' || res.error === 'bio_off') { proof = null; showLock('open', retry); return; }
    say(failText(res), 'bad');
  }

  /* ---------- 아래 큰 숫자: 누르면 순자산 ↔ 총합 (화면 18~). 고른 쪽은 이 기기에만 기억해요 ---------- */
  var balTot = false, balNow = { net: null, tot: null, netChg: null, totChg: null };
  try { balTot = localStorage.getItem('asset.bal') === 'tot'; } catch (x) { /* 저장소를 못 쓰면 순자산부터 */ }
  function showBal(net, tot, netChg, totChg) { balNow = { net: net, tot: tot, netChg: netChg, totChg: totChg }; drawBal(false); }
  function drawBal(flip) {
    var b = balNow, big = balTot ? b.tot : b.net, small = balTot ? b.net : b.tot, chg = balTot ? b.totChg : b.netChg;
    $('bL').textContent = balTot ? '총합' : '순자산';
    $('bOL').textContent = balTot ? '순자산' : '총합';
    $('bO').textContent = fmt(small);
    $('bV').textContent = fmt(big);
    $('bC').textContent = (chg === null || chg === undefined) ? '' : chgText(chg); $('bC').className = 'chg ' + cls(chg);
    $('bal').setAttribute('aria-label', (balTot ? '총합 ' : '순자산 ') + fmt(big) + '원' + ((chg === null || chg === undefined) ? '' : ', 지난 기록보다 ' + chgText(chg)) + '. 누르면 ' + (balTot ? '순자산' : '총합') + '을 크게 보여요');
    if (flip) { var v = $('bV'); v.classList.remove('flip'); void v.offsetWidth; v.classList.add('flip'); }
  }
  $('bal').onclick = function () { balTot = !balTot; try { localStorage.setItem('asset.bal', balTot ? 'tot' : 'net'); } catch (x) {} drawBal(true); };
  drawBal(false); /* 처음부터 고른 쪽 이름으로 */

  /* ---------- 입력 화면 ---------- */
  function load() {
    withLogin(function () {
      mode = 'load';
      $('rows').classList.remove('hide');
      $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', '불러오는 중'));
      call({ action: 'load' }).then(function (res) {
        if (res.ok) { init(res.data); return; }
        $('rows').textContent = '';
        $('title').textContent = '불러오지 못했어요';
        handleFail(res, load);
      });
    });
  }
  function init(data) {
    D = data; mode = 'edit'; trend = null; trendWait = null; selAt = -1;
    $('chartBtn').disabled = false;
    var sel = $('dateSel');
    sel.textContent = '';
    if (!D.options || !D.options.length) { $('title').textContent = '기록할 날짜가 없어요'; $('rows').textContent = ''; say('기록 시트에 다음 날짜 줄이 있는지 확인해 주세요', 'warn'); return; }
    D.options.forEach(function (o, i) { var op = el('option', '', dlabel(o.date) + (o.recorded ? ' (고치기)' : '')); op.value = String(i); sel.appendChild(op); });
    var pick = D.options.length - 1;
    D.options.forEach(function (o, i) { if (o.date === D.next) { pick = i; } });
    if (wantDate) { D.options.forEach(function (o, i) { if (o.date === wantDate) { pick = i; } }); wantDate = null; } /* 저장 뒤 '다시 고치기'로 왔으면 그 날짜를 열어요 */
    sel.value = String(pick);
    sel.onchange = function () { pickOption(+sel.value); };
    pickOption(pick);
    setTimeout(function () { getTrend(); }, 400); /* 그래프 숫자 미리 받기 (실패해도 입력엔 영향 없음) */
  }
  function footButtons(withExp) {
    var b = el('button', 'save', '저장'); b.type = 'button'; b.id = 'save'; b.disabled = true; b.onclick = onSave;
    var box = $('btns'); box.textContent = '';
    if (!withExp) { box.appendChild(b); return; }
    var pair = el('div', 'pair');
    var exp = el('button', 'ghost', '예상값 채우기'); exp.type = 'button'; exp.id = 'expBtn'; exp.onclick = fillExpected;
    pair.appendChild(exp); pair.appendChild(b); box.appendChild(pair);
  }
  function pickOption(i) {
    cur = D.options[i]; confirmArmed = false; earlyArmed = false; fillBack = null; mode = 'edit'; edited = false;
    var d = cur.date, many = D.options.length > 1;
    $('title').textContent = dlabel(d);
    $('title').classList.toggle('hide', many);
    $('dateSel').classList.toggle('hide', !many);
    var dd = $('dday');
    if (cur.recorded) { dd.textContent = '저장한 날이에요'; dd.className = 'dday edit'; }
    else { var g = daysBetween(D.today, d); dd.textContent = g > 0 ? 'D-' + g : g === 0 ? '오늘' : (-g) + '일 지남'; dd.className = 'dday'; }
    var base = cur.recorded ? cur.values : (D.last ? D.last.values : []);
    var box = $('rows');
    box.textContent = '';
    var anyExp = false;
    D.assets.forEach(function (a, k) {
      if (!active(a, d)) { return; } /* 그 날짜에 없는 자산은 줄을 만들지 않아요 */
      var row = el('label', 'row');
      var left = el('div');
      left.appendChild(el('div', 'n', a.name));
      left.appendChild(el('div', 'h'));
      var inp = document.createElement('input');
      inp.type = 'text'; inp.inputMode = 'numeric'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('pattern', '[0-9]*'); inp.setAttribute('enterkeyhint', 'next');
      inp.autocomplete = 'off'; inp.setAttribute('aria-label', a.name + ' 금액'); inp.dataset.k = String(k);
      var lastV = D.last ? D.last.values[k] : null;
      var start = (base[k] === null || base[k] === undefined) ? lastV : base[k];
      setVal(inp, start);
      inp.dataset.last = (lastV === null || lastV === undefined) ? '' : String(lastV);
      if (!cur.recorded && a.monthly > 0 && D.last && lastV !== null && lastV !== undefined) { var m = monthsBetween(D.last.date, d); if (m > 0) { inp.dataset.exp = String(lastV + a.monthly * m); anyExp = true; } }
      inp.addEventListener('input', function () {
        var pos = inp.selectionStart || 0; var before = inp.value.slice(0, pos).replace(/[^0-9]/g, '').length;
        setVal(inp, readVal(inp));
        var p2 = 0, seen = 0; while (p2 < inp.value.length && seen < before) { if (/[0-9]/.test(inp.value[p2])) { seen++; } p2++; }
        try { inp.setSelectionRange(p2, p2); } catch (x) {}
        confirmArmed = false; earlyArmed = false; edited = true; updArmed = false; update();
      });
      inp.addEventListener('focus', function () {
        setTimeout(function () { try { inp.select(); } catch (x) {} }, 0);
        setTimeout(function () { if (document.activeElement === inp && row.scrollIntoView) { row.scrollIntoView({ block: 'nearest' }); } }, 350); /* 키보드가 올라온 뒤 그 줄이 가려지지 않게 */
      });
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var all = inputs(); var at = all.indexOf(inp); if (at >= 0 && at < all.length - 1) { all[at + 1].focus(); } else { inp.blur(); var sb = $('save'); if (sb && !sb.disabled) { sb.focus(); } } } }); /* 마지막 칸에서 완료를 누르면 저장 버튼으로 */
      row.appendChild(left); row.appendChild(inp);
      box.appendChild(row);
    });
    var all = inputs();
    if (all.length) { all[all.length - 1].setAttribute('enterkeyhint', 'done'); }
    footButtons(anyExp);
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn');
    update();
  }
  /* 예상값 채우기는 한 번 더 누르면 채우기 전 값으로 돌아가요 */
  function fillExpected() {
    var all = inputs();
    if (fillBack) { all.forEach(function (inp, j) { inp.value = fillBack[j] || ''; }); fillBack = null; say(''); }
    else { fillBack = all.map(function (inp) { return inp.value; }); all.forEach(function (inp) { if (inp.dataset.exp) { setVal(inp, Number(inp.dataset.exp)); } }); say(''); }
    var b = $('expBtn'); if (b) { b.textContent = fillBack ? '채우기 전으로' : '예상값 채우기'; }
    confirmArmed = false; earlyArmed = false; edited = true; update();
  }
  function inputs() { return Array.prototype.slice.call(document.querySelectorAll('#rows input')); }
  function scan() {
    var d = cur.date, r = { tot: 0, net: 0, missing: 0, live: 0, changed: 0, flags: [] };
    inputs().forEach(function (inp) {
      r.live++;
      var a = D.assets[+inp.dataset.k], row = inp.parentNode, h = row.querySelector('.h');
      var v = readVal(inp);
      var lastV = inp.dataset.last === '' ? null : Number(inp.dataset.last);
      row.classList.toggle('err', v === null);
      row.classList.remove('flag');
      if (v === null) { r.missing++; h.textContent = '비어 있어요'; h.className = 'h warn'; row.classList.remove('changed'); return; }
      r.tot += v; r.net += selfPart(a, v, d);
      var diff = lastV === null ? null : v - lastV;
      if (diff) { r.changed++; }
      row.classList.toggle('changed', !!diff);
      var jump = bigJump(v, lastV, a.name);
      if (jump) { r.flags.push({ row: row, h: h, name: a.name, text: jump }); }
      h.textContent = diff ? signed(diff) : ''; /* 바뀐 칸만 차이를 보여요. 지난 값은 칸에 이미 들어 있어요 */
      h.className = 'h ' + (diff ? cls(diff) : '');
    });
    return r;
  }
  function update() {
    if (!cur || mode !== 'edit') { return; }
    var r = scan();
    if (confirmArmed) { r.flags.forEach(function (f) { f.row.classList.add('flag'); f.h.textContent = f.text + ', 맞나요?'; f.h.className = 'h warn'; }); }
    var chg = (cur.prevNet === null || cur.prevNet === undefined) ? null : r.net - cur.prevNet;
    var pt = cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null); /* 서버 12까지는 prevTotal이 없어요 */
    showBal(r.net, r.tot, chg, (pt === null || pt === undefined) ? null : r.tot - pt);
    var b = $('save');
    b.disabled = busy || r.live === 0;
    b.classList.toggle('dim', !busy && r.missing > 0); /* 빈 칸이 있어도 누를 수 있어요: 누르면 빈 칸으로 데려가요 */
    b.classList.toggle('warn', (confirmArmed || earlyArmed) && !busy);
    b.textContent = busy ? '저장하는 중' : confirmArmed ? '맞아요, 저장' : earlyArmed ? '그래도 지금 저장' : (cur.recorded ? dshort(cur.date) + ' 다시 저장' : dshort(cur.date) + ' 저장');
    if (!busy && !confirmArmed && !r.missing && $('msg').textContent.indexOf('빈 칸') === 0) { say(''); }
  }

  function onSave() {
    if (busy || !cur) { return; }
    var r = scan();
    if (!r.live) { update(); return; }
    if (r.missing) {
      var empty = inputs().filter(function (inp) { return readVal(inp) === null; })[0];
      if (empty) { empty.focus(); }
      say('빈 칸을 먼저 채워 주세요 (' + r.missing + '개)', 'warn'); return;
    }
    var ahead = cur.recorded ? 0 : daysBetween(D.today, cur.date);
    if (ahead > 3 && !earlyArmed) { /* 기록일이 한참 남았으면 한 번 더 물어요 */
      earlyArmed = true; update();
      say(dshort(cur.date) + '까지 ' + ahead + '일 남았어요. 지금 값으로 저장하려면 한 번 더 눌러 주세요', 'warn'); return;
    }
    if (r.flags.length && !confirmArmed) {
      confirmArmed = true; update();
      say('크게 바뀐 칸: ' + r.flags.map(function (f) { return f.name; }).join(', ') + '. 맞으면 한 번 더 눌러 주세요', 'warn');
      if (r.flags[0].row.scrollIntoView) { r.flags[0].row.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    var vals = {};
    inputs().forEach(function (inp) { vals[D.assets[+inp.dataset.k].name] = readVal(inp); });
    var entry = { date: cur.date, values: vals };
    var send = function () {
      busy = true; confirmArmed = false; earlyArmed = false; update(); say('');
      inputs().forEach(function (inp) { inp.blur(); });
      call({ action: 'save', entry: entry }).then(function (res) {
        busy = false;
        if (res.ok) { saved(res.data); return; }
        update(); handleFail(res, send);
      });
    };
    withLogin(send);
  }
  function saved(r) {
    busy = false; confirmArmed = false; mode = 'done'; edited = false;
    var ok = !(r.mismatch && r.mismatch.length);
    $('title').textContent = ok ? '저장했어요' : '확인이 필요해요';
    $('title').classList.remove('hide'); $('dateSel').classList.add('hide');
    $('dday').textContent = ok ? dshort(r.date) : '다르게 들어간 칸: ' + r.mismatch.join(', '); $('dday').className = ok ? 'dday' : 'dday edit';
    var box = $('rows'); box.textContent = '';
    D.assets.forEach(function (a, k) {
      if (!active(a, r.date)) { return; }
      var row = el('div', 'row');
      row.appendChild(el('div', 'n', a.name));
      row.appendChild(el('div', 'v', fmt(r.values[k])));
      box.appendChild(row);
    });
    var pt2 = cur && cur.date === r.date ? (cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null)) : null;
    showBal(r.net, r.total, r.chg, (pt2 === null || pt2 === undefined) ? null : r.total - pt2);
    var pair = el('div', 'pair three');
    var undo = el('button', 'ghost', '되돌리기'); undo.type = 'button';
    var fix = el('button', 'ghost', '다시 고치기'); fix.type = 'button';
    var again = el('button', 'save', '처음으로'); again.type = 'button';
    pair.appendChild(undo); pair.appendChild(fix); pair.appendChild(again);
    $('btns').textContent = ''; $('btns').appendChild(pair);
    say(ok ? '' : '시트를 열어 확인해 주세요', ok ? '' : 'bad');
    var ref = { respRow: r.respRow, stamp: r.stamp };
    var doUndo = function () {
      undo.disabled = true; fix.disabled = true; undo.textContent = '되돌리는 중';
      call({ action: 'undo', ref: ref }).then(function (res) {
        if (res.ok) { init(res.data); say('방금 기록을 지웠어요'); return; }
        undo.disabled = false; fix.disabled = false; undo.textContent = '다시 되돌리기';
        handleFail(res, doUndo);
      });
    };
    undo.onclick = function () { withLogin(doUndo); };
    again.onclick = function () { mode = 'load'; $('title').textContent = '자산 기록'; $('dday').textContent = ''; say(''); footButtons(false); load(); };
    fix.onclick = function () { wantDate = r.date; again.onclick(); };
  }

  /* ---------- 그래프 (화면 13부터: 서버는 숫자만 보내고, 그림은 여기서 SVG로 그려요) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  var trend = null, trendWait = null, view = 'trend', selAt = -1, chartsOpen = false;
  function sv(tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, String(attrs[k])); } } if (parent) { parent.appendChild(e); } return e; }
  function short(v) { /* 축과 짧은 글: 1억 2,345만 → 1.2억, 2,612만 */
    if (v === null || v === undefined || !isFinite(v)) { return '-'; }
    var s = v < 0 ? '−' : '', a = Math.abs(v);
    if (a >= 1e8) { return s + (Math.round(a / 1e7) / 10).toLocaleString('ko-KR') + '억'; }
    if (a >= 1e4) { return s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만'; }
    return s + Math.round(a).toLocaleString('ko-KR');
  }
  function sshort(v) { return (v > 0 ? '+' : '') + short(v); }
  /* 반올림한 몫의 합이 100이 되도록 (가장 큰 나머지부터 1씩 더해요) */
  function shares(vals, tot) {
    if (!(tot > 0)) { return vals.map(function () { return 0; }); }
    var raw = vals.map(function (v) { return v / tot * 100; }), out = raw.map(Math.floor);
    var left = 100 - out.reduce(function (a, b) { return a + b; }, 0);
    raw.map(function (r, k) { return { k: k, r: r - Math.floor(r) }; }).sort(function (a, b) { return b.r - a.r; }).slice(0, left).forEach(function (o) { out[o.k] += 1; });
    return out;
  }
  function dlong(s) { var p = parts(s); return (p.y % 100) + '년 ' + p.m + '월 ' + p.d + '일'; }
  function ms(s) { var p = parts(s); return Date.UTC(p.y, p.m - 1, p.d); }
  function niceTicks(lo, hi, want) { /* 눈금: 1·2·2.5·5 × 10ⁿ 간격, 0 포함 */
    if (hi <= lo) { hi = lo + 1; }
    var raw = (hi - lo) / want, mag = Math.pow(10, Math.floor(Math.log(raw) / Math.LN10)), step = mag;
    [1, 2, 2.5, 5, 10].some(function (m) { step = m * mag; return step >= raw; });
    var out = [], a = Math.floor(lo / step) * step;
    for (var v = a; v <= hi + step * 0.001; v += step) { out.push(Math.round(v)); }
    if (out[out.length - 1] < hi) { out.push(out[out.length - 1] + step); }
    return out;
  }
  function scale(lo, hi, want) { /* 축 범위는 자료에 딱 맞게(위아래 6% 여유), 눈금은 그 안에 든 것만 */
    if (hi <= lo) { hi = lo + 1; }
    var span = hi - lo, a = lo < 0 ? lo - span * 0.06 : lo, b = hi + span * 0.06;
    var t = niceTicks(lo, hi, want).filter(function (v) { return v >= a - 0.5 && v <= b + 0.5; });
    return { ticks: t.length ? t : [lo, hi], a: a, b: b };
  }
  /* 서버에서 온 숫자 확인: 모양이 하나라도 다르면 그리지 않아요 */
  function cleanTrend(d) {
    if (!d || !Array.isArray(d.dates) || !d.dates.length || d.dates.length > 1000) { return null; }
    var n = d.dates.length;
    if (!d.dates.every(function (x) { return typeof x === 'string' && YMD.test(x); })) { return null; }
    var nums = function (a) { return Array.isArray(a) && a.length === n && a.every(function (x) { return x === null || (typeof x === 'number' && isFinite(x)); }); };
    if (!nums(d.total) || !nums(d.net) || !nums(d.parent) || !nums(d.month)) { return null; }
    var cats = Array.isArray(d.cats) ? d.cats.filter(function (c) { return c && typeof c.name === 'string' && c.name.length <= 40 && nums(c.values); }).slice(0, 12) : [];
    if (cats.length > 8) { /* 색은 8개까지만: 9번째부터는 '그 밖'으로 합쳐요 */
      var rest = { name: '그 밖', values: d.dates.map(function (_, i) { return cats.slice(7).reduce(function (s, c) { return s + (c.values[i] || 0); }, 0); }) };
      cats = cats.slice(0, 7).concat([rest]);
    }
    return { dates: d.dates.slice(), t: d.dates.map(ms), total: d.total.slice(), net: d.net.slice(), parent: d.parent.slice(), month: d.month.slice(), cats: cats.map(function (c) { return { name: c.name, values: c.values.slice() }; }) };
  }
  function getTrend() { /* 한 번만 받아 두고 다시 써요. 입력 화면을 연 뒤 미리 받아 둬서 그래프가 바로 열려요 */
    if (trend) { return Promise.resolve({ ok: true }); }
    if (trendWait) { return trendWait; }
    if (!authReady()) { return Promise.resolve({ ok: false, error: 'no_token' }); }
    trendWait = call({ action: 'trend' }).then(function (res) {
      trendWait = null;
      if (!res.ok) { return res; }
      var t = cleanTrend(res.data);
      if (!t) { return { ok: false, error: 'sheet', message: '그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.' }; }
      trend = t; return { ok: true };
    });
    return trendWait;
  }
  function plotNote(t) { var p = $('plot'); p.textContent = ''; p.appendChild(el('p', 'note', t)); $('mix').hidden = true; $('keys').textContent = ''; }
  function openCharts() {
    if (!D || chartsOpen) { return; }
    chartsOpen = true;
    $('charts').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ charts: 1 }, ''); } catch (x) {} /* 폰 뒤로 가기로 닫히게 */
    $('chartClose').focus();
    if (trend) { draw(); return; }
    setHero('', '불러오는 중', ''); plotNote('');
    getTrend().then(function (res) {
      if (!chartsOpen) { return; }
      if (res.ok) { draw(); return; }
      if (/^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/.test(res.error)) { closeCharts(); handleFail(res, openCharts); return; }
      setHero('', '', ''); plotNote(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 그래프가 보여요.' : failText(res));
    });
  }
  function closeCharts(fromBack) {
    if (!chartsOpen) { return; }
    chartsOpen = false;
    $('charts').classList.add('hide'); $('app').removeAttribute('aria-hidden');
    if (!fromBack) { try { if (history.state && history.state.charts) { history.back(); } } catch (x) {} }
    $('chartBtn').focus();
  }
  function setHero(label, value, sub) { $('hL').textContent = label; $('hV').textContent = value; var s = $('hS'); s.textContent = ''; (Array.isArray(sub) ? sub : [sub]).forEach(function (x) { if (x) { s.appendChild(el('span', '', x)); } }); }
  function key(kind, cls, text) { var k = el('span', 'key'); var m = el('i', 'mk ' + kind + ' ' + cls); m.setAttribute('aria-hidden', 'true'); k.appendChild(m); k.appendChild(document.createTextNode(text)); return k; }
  function pick(list) { /* 보여 줄 수 있는 칸 중 sel에 가장 가까운 것 */
    if (!list.length) { return -1; }
    if (selAt < 0 || list.indexOf(selAt) < 0) { var best = list[list.length - 1]; if (selAt >= 0) { list.forEach(function (i) { if (Math.abs(i - selAt) < Math.abs(best - selAt)) { best = i; } }); } selAt = best; }
    return selAt;
  }
  var MONTH_L = 46;
  function frame() { var p = $('plot'); var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.floor(p.clientHeight)); return { W: W, H: H, l: MONTH_L, r: 12, t: 22, b: 24, lab: 2 }; } /* 세 그래프 모두 왼쪽에 눈금 글자 자리를 비워, 선·면이 글자를 덮지 않게 */
  function gridY(svg, f, ticks, y) { /* 가로 눈금선은 그래프 아래에, 눈금 글자는 labelsY로 맨 위에 */
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var yy = Math.round(y(v)) + 0.5; sv('line', { x1: f.lab, x2: f.W - f.r, y1: yy, y2: yy, 'class': v === 0 ? 'zero' : '' }, g); });
  }
  function labelsY(svg, f, ticks, y) {
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var tx = sv('text', { x: f.lab, y: Math.round(y(v)) - 5, 'class': 'tick halo' }, g); tx.textContent = short(v); });
  }
  function yearLabels(svg, f, pts) { /* x축 연도: 너무 붙으면 앞쪽 해를 빼고 최근 해를 남겨요 */
    var g = sv('g', { 'class': 'grid' }, svg), keep = [], nextX = 1e9;
    for (var j = pts.length - 1; j >= 0; j--) { if (nextX - pts[j].x >= 36) { keep.push(pts[j]); nextX = pts[j].x; } }
    keep.reverse().forEach(function (p) { var tx = sv('text', { x: Math.min(Math.max(p.x, f.l), f.W - f.r - 28), y: f.H - 6, 'class': 'tick xt' }, g); tx.textContent = String(p.yy); });
  }
  function yearTicks(svg, f, xs, dates) { /* 해가 바뀌는 첫 칸 */
    var pts = [], lastY = null;
    dates.forEach(function (d, i) { var y = parts(d).y; if (y === lastY) { return; } lastY = y; pts.push({ x: xs(i), yy: y }); });
    yearLabels(svg, f, pts);
  }
  function svgBox(f, label) {
    var svg = sv('svg', { viewBox: '0 0 ' + f.W + ' ' + f.H, width: f.W, height: f.H, role: 'img', 'aria-label': label });
    var p = $('plot'); p.textContent = ''; p.appendChild(svg); return svg;
  }
  function linePath(idx, x, y, vals) { var d = ''; idx.forEach(function (i, k) { d += (k ? 'L' : 'M') + x(i).toFixed(1) + ',' + y(vals[i]).toFixed(1); }); return d; }
  function table(caption, head, rows) {
    var t = $('tbl'); t.textContent = '';
    t.appendChild(el('caption', '', caption));
    var tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); t.appendChild(tr);
    rows.forEach(function (r) { var row = el('tr'); r.forEach(function (c) { row.appendChild(el('td', '', c)); }); t.appendChild(row); });
  }
  function dot(svg, x, y, cls) { sv('circle', { cx: x, cy: y, r: 6, 'class': 'ring' }, svg); sv('circle', { cx: x, cy: y, r: 4, 'class': cls }, svg); }
  function cross(svg, f, x) { sv('line', { x1: x, x2: x, y1: f.t - 6, y2: f.H - f.b, 'class': 'cross' }, svg); }
  function yearAgo(i, vals) { /* 1년 전 기록(±45일)과 비교 */
    var goal = trend.t[i] - 365 * 86400000, best = -1;
    trend.t.forEach(function (t, k) { if (k < i && vals[k] !== null && Math.abs(t - goal) <= 45 * 86400000 && (best < 0 || Math.abs(t - goal) < Math.abs(trend.t[best] - goal))) { best = k; } });
    return best;
  }

  /* 추이: 순자산(먹색 선과 옅은 면) + 총합(회색 선). 둘 사이가 부모님 몫 */
  function drawTrend() {
    var T = trend, idx = [];
    T.dates.forEach(function (_, i) { if (T.net[i] !== null && T.total[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('그릴 기록이 없어요'); return; }
    var i = pick(idx), f = frame();
    var hi = Math.max.apply(null, idx.map(function (k) { return Math.max(T.total[k], T.net[k]); }));
    var lo = Math.min(0, Math.min.apply(null, idx.map(function (k) { return T.net[k]; })));
    var sc = scale(lo, hi, 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]];
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, '총합과 순자산 추이, ' + dlong(T.dates[idx[0]]) + '부터 ' + dlong(T.dates[idx[idx.length - 1]]) + '까지');
    gridY(svg, f, ticks, y); yearTicks(svg, f, x, T.dates);
    var base = y(Math.max(0, sc.a));
    sv('path', { d: linePath(idx, x, y, T.net) + 'L' + x(idx[idx.length - 1]).toFixed(1) + ',' + base + 'L' + x(idx[0]).toFixed(1) + ',' + base + 'Z', 'class': 'wash' }, svg);
    sv('path', { d: linePath(idx, x, y, T.total), 'class': 'ln tot' }, svg);
    sv('path', { d: linePath(idx, x, y, T.net), 'class': 'ln net' }, svg);
    labelsY(svg, f, ticks, y);
    cross(svg, f, x(i));
    dot(svg, x(i), y(T.total[i]), 'pt tot'); dot(svg, x(i), y(T.net[i]), 'pt net');
    var last = idx[idx.length - 1], xe = x(last), yt = Math.max(14, y(T.total[last]) - 10), yn = y(T.net[last]) - 10;
    var k = $('keys'); k.textContent = '';
    if (yn - yt >= 18) { /* 선 끝에 이름을 붙여요. 너무 붙으면 아래 범례로 */
      sv('text', { x: xe, y: yt, 'text-anchor': 'end', 'class': 'end sub halo' }, svg).textContent = '총합 ' + short(T.total[last]);
      sv('text', { x: xe, y: yn, 'text-anchor': 'end', 'class': 'end halo' }, svg).textContent = '순자산 ' + short(T.net[last]);
    } else { k.appendChild(key('ln', 'net', '순자산')); k.appendChild(key('ln', 'tot', '총합 (부모님 몫 포함)')); }
    var prev = idx.indexOf(i) > 0 ? idx[idx.indexOf(i) - 1] : -1, ya = yearAgo(i, T.net);
    var s1 = (prev >= 0 ? '지난 기록보다 ' + sshort(T.net[i] - T.net[prev]) : '첫 기록') + (ya >= 0 ? ' · 1년 전보다 ' + sshort(T.net[i] - T.net[ya]) : '');
    setHero('순자산 · ' + dlong(T.dates[i]), fmt(T.net[i]), [s1, '총합 ' + short(T.total[i]) + ' · 부모님 몫 ' + short(T.parent[i] !== null ? T.parent[i] : T.total[i] - T.net[i])]);
    table('총합과 순자산 추이', ['날짜', '순자산', '총합', '부모님 몫'], idx.map(function (k2) { return [dlong(T.dates[k2]), fmt(T.net[k2]), fmt(T.total[k2]), fmt(T.parent[k2])]; }));
    return idx;
  }

  /* 월 변화: 한 달 기준 순자산 변화 막대. 늘면 위(먹색), 줄면 아래(빨강), 점선은 최근 12번 평균 */
  function drawMonth() {
    var T = trend, idx = [];
    T.dates.forEach(function (_, i) { if (T.month[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('월 변화 기록이 없어요'); return; }
    var i = pick(idx), f = frame(), n = idx.length;
    f.l = MONTH_L; /* 막대가 왼쪽 눈금 글자를 가리지 않게 글자 자리를 비워요 */
    var vals = idx.map(function (k) { return T.month[k]; });
    var recent = vals.slice(-12), avg = recent.reduce(function (s, v) { return s + v; }, 0) / recent.length;
    var sc = scale(Math.min(0, Math.min.apply(null, vals)), Math.max(0, Math.max.apply(null, vals)), 5), ticks = sc.ticks;
    var band = (f.W - f.l - f.r) / n, bw = Math.max(2, Math.min(24, band - 2)), rr = Math.min(4, bw / 2);
    var xc = function (k) { return f.l + band * (idx.indexOf(k) + 0.5); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, '한 달 기준 순자산 변화 막대 ' + n + '개');
    gridY(svg, f, ticks, y);
    var ypts = [], lastY = null; /* x축: 해가 바뀌는 첫 막대 아래 연도 */
    idx.forEach(function (k) { var yy = parts(T.dates[k]).y; if (yy === lastY) { return; } lastY = yy; ypts.push({ x: xc(k) - 10, yy: yy }); });
    yearLabels(svg, f, ypts);
    var y0 = y(0);
    idx.forEach(function (k) {
      var v = T.month[k], x0 = xc(k) - bw / 2, yv = y(v), h = Math.abs(yv - y0);
      if (h < 1) { h = 1; yv = v >= 0 ? y0 - 1 : y0 + 1; }
      var r = Math.min(rr, h), d;
      if (v >= 0) { d = 'M' + x0 + ',' + y0 + 'V' + (yv + r) + 'Q' + x0 + ',' + yv + ' ' + (x0 + r) + ',' + yv + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yv + ' ' + (x0 + bw) + ',' + (yv + r) + 'V' + y0 + 'Z'; }
      else { d = 'M' + x0 + ',' + y0 + 'V' + (yv - r) + 'Q' + x0 + ',' + yv + ' ' + (x0 + r) + ',' + yv + 'H' + (x0 + bw - r) + 'Q' + (x0 + bw) + ',' + yv + ' ' + (x0 + bw) + ',' + (yv - r) + 'V' + y0 + 'Z'; }
      sv('path', { d: d, 'class': 'bar ' + (v >= 0 ? 'up' : 'down') + (k === i ? ' on' : '') }, svg);
    });
    var ya = Math.round(y(avg)) + 0.5;
    sv('line', { x1: f.l, x2: f.W - f.r, y1: ya, y2: ya, 'class': 'ref' }, svg);
    labelsY(svg, f, ticks, y);
    var sv0 = T.month[i], tx = Math.min(Math.max(xc(i), f.l + 22), f.W - f.r - 22); /* 고른 막대 위(아래)에 그 값 */
    sv('text', { x: tx, y: sv0 >= 0 ? Math.max(14, y(sv0) - 7) : Math.min(f.H - f.b - 4, y(sv0) + 17), 'text-anchor': 'middle', 'class': 'vtag halo' }, svg).textContent = sshort(sv0);
    var k2 = $('keys'); k2.textContent = ''; k2.appendChild(key('sq', 'up', '늘어난 때')); k2.appendChild(key('sq', 'down', '줄어든 때')); k2.appendChild(key('dash', '', '최근 ' + recent.length + '번 평균 ' + sshort(avg)));
    var ym = function (k) { return (parts(T.dates[k]).y % 100) + '년 ' + parts(T.dates[k]).m + '월'; };
    var best = idx.reduce(function (b, k) { return T.month[k] > T.month[b] ? k : b; }, idx[0]);
    var worst = idx.reduce(function (b, k) { return T.month[k] < T.month[b] ? k : b; }, idx[0]);
    setHero('한 달 기준 순자산 변화 · ' + dlong(T.dates[i]), signed(T.month[i]), ['가장 많이 늘어난 때 ' + sshort(T.month[best]) + ' (' + ym(best) + ')', T.month[worst] < 0 ? '가장 많이 줄어든 때 ' + sshort(T.month[worst]) + ' (' + ym(worst) + ')' : '']);
    table('한 달 기준 순자산 변화', ['날짜', '변화'], idx.map(function (k) { return [dlong(T.dates[k]), signed(T.month[k])]; }));
    return idx;
  }

  /* 구성: 분류별 금액을 쌓은 면. 아래 목록은 짚은 날의 금액과 비율 */
  function drawMix() {
    var T = trend, C = T.cats, idx = [];
    if (!C.length) { plotNote('분류 칸이 없어요'); return; }
    T.dates.forEach(function (_, i) { if (C.some(function (c) { return c.values[i] !== null; })) { idx.push(i); } });
    if (!idx.length) { plotNote('그릴 기록이 없어요'); return; }
    var many = function (k) { return C.filter(function (c) { return c.values[k] !== null && c.values[k] > 0; }).length >= 2; };
    var from = -1; idx.some(function (k, j) { if (many(k)) { from = j; return true; } return false; });
    if (from > 0) { idx = idx.slice(from); } /* 분류 없이 합계만 적던 앞쪽 기록은 빼요(한 색으로 보이면 헷갈려서) */
    var i = pick(idx), f = frame();
    var pos = function (v) { return v !== null && v > 0 ? v : 0; };
    var tops = idx.map(function (k) { return C.reduce(function (s, c) { return s + pos(c.values[k]); }, 0); });
    var sc = scale(0, Math.max.apply(null, tops), 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]];
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var bands = [];
    var shown = C.filter(function (c) { return idx.some(function (k) { return pos(c.values[k]) > 0; }); }).length;
    var svg = svgBox(f, '분류별 자산 구성, 분류 ' + shown + '개');
    gridY(svg, f, ticks, y); yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; }));
    var below = idx.map(function () { return 0; });
    C.forEach(function (c, ci) {
      var top = idx.map(function (k, j) { return below[j] + pos(c.values[k]); });
      var d = '';
      idx.forEach(function (k, j) { d += (j ? 'L' : 'M') + x(k).toFixed(1) + ',' + y(top[j]).toFixed(1); });
      for (var j = idx.length - 1; j >= 0; j--) { d += 'L' + x(idx[j]).toFixed(1) + ',' + y(below[j]).toFixed(1); }
      sv('path', { d: d + 'Z', 'class': 'layer c' + ci }, svg);
      var jl = idx.length - 1, y1 = y(top[jl]), y2 = y(below[jl]);
      if (y2 - y1 >= 17) { bands.push({ name: c.name, y: (y1 + y2) / 2 + 4 }); } /* 두꺼운 띠에만 이름 */
      below = top;
    });
    labelsY(svg, f, ticks, y);
    bands.forEach(function (b) { sv('text', { x: f.W - f.r - 6, y: b.y, 'text-anchor': 'end', 'class': 'band halo' }, svg).textContent = b.name; });
    cross(svg, f, x(i));
    var tot = C.reduce(function (s, c) { return s + pos(c.values[i]); }, 0);
    var pcs = shares(C.map(function (c) { return pos(c.values[i]); }), tot); /* 합이 꼭 100%가 되게 */
    var list = $('mix'); list.textContent = ''; list.hidden = false;
    for (var ci = C.length - 1; ci >= 0; ci--) { /* 위에 쌓인 분류부터 */
      var v = C[ci].values[i], li = el('li', '');
      if (v === null || v <= 0) { continue; } /* 0원인 분류는 목록에서 빼요 */
      var m = el('i', 'mk sq c' + ci); m.setAttribute('aria-hidden', 'true'); li.appendChild(m);
      li.appendChild(el('span', 'nm', C[ci].name));
      li.appendChild(el('span', 'am', v === null ? '-' : fmt(v)));
      li.appendChild(el('span', 'pc', tot > 0 ? pcs[ci] + '%' : ''));
      list.appendChild(li);
    }
    $('keys').textContent = '';
    var big = C.reduce(function (b, c, k) { return pos(c.values[i]) > pos(C[b].values[i]) ? k : b; }, 0);
    setHero('분류별 합 · ' + dlong(T.dates[i]), fmt(tot), [tot > 0 ? '가장 큰 몫은 ' + C[big].name + ' ' + pcs[big] + '%' : '']);
    table('분류별 자산 구성', ['날짜'].concat(C.map(function (c) { return c.name; })), idx.map(function (k) { return [dlong(T.dates[k])].concat(C.map(function (c) { return fmt(c.values[k]); })); }));
    return idx;
  }
  var shown = [], xsOf = null;
  function draw() {
    if (!trend || !chartsOpen) { return; }
    Array.prototype.forEach.call($('seg').children, function (b) { b.setAttribute('aria-selected', b.dataset.v === view ? 'true' : 'false'); b.tabIndex = b.dataset.v === view ? 0 : -1; });
    $('mix').hidden = view !== 'mix'; $('keys').classList.toggle('hide', view === 'mix');
    shown = (view === 'trend' ? drawTrend() : view === 'month' ? drawMonth() : drawMix()) || [];
  }
  /* 손가락(또는 마우스)으로 그래프를 짚으면 그날 값이 위 큰 숫자에 나와요 */
  function nearestAt(clientX) {
    var svg = $('plot').querySelector('svg'); if (!svg || !shown.length) { return -1; }
    var r = svg.getBoundingClientRect(), f = frame(), px = clientX - r.left, best = shown[0], bd = Infinity;
    shown.forEach(function (k, j) {
      var x = view === 'month' ? MONTH_L + (f.W - MONTH_L - f.r) / shown.length * (j + 0.5)
        : f.l + 4 + (trend.t[shown[shown.length - 1]] === trend.t[shown[0]] ? 0.5 : (trend.t[k] - trend.t[shown[0]]) / (trend.t[shown[shown.length - 1]] - trend.t[shown[0]])) * (f.W - f.l - f.r - 4);
      if (Math.abs(x - px) < bd) { bd = Math.abs(x - px); best = k; }
    });
    return best;
  }
  (function scrub() {
    var p = $('plot'), down = false;
    var go = function (e) { var k = nearestAt(e.clientX); if (k >= 0 && k !== selAt) { selAt = k; draw(); } };
    p.addEventListener('pointerdown', function (e) { down = true; try { p.setPointerCapture(e.pointerId); } catch (x) {} go(e); });
    p.addEventListener('pointermove', function (e) { if (down || e.pointerType === 'mouse') { go(e); } });
    p.addEventListener('pointerup', function () { down = false; });
    p.addEventListener('pointercancel', function () { down = false; });
    p.addEventListener('keydown', function (e) {
      if (!shown.length) { return; }
      var at = Math.max(0, shown.indexOf(selAt));
      if (e.key === 'ArrowLeft') { at = Math.max(0, at - 1); } else if (e.key === 'ArrowRight') { at = Math.min(shown.length - 1, at + 1); }
      else if (e.key === 'Home') { at = 0; } else if (e.key === 'End') { at = shown.length - 1; } else { return; }
      e.preventDefault(); selAt = shown[at]; draw();
    });
  })();
  Array.prototype.forEach.call($('seg').children, function (b) {
    b.onclick = function () { view = b.dataset.v; draw(); };
    b.addEventListener('keydown', function (e) { /* 탭 사이는 좌우 화살표로 */
      var all = Array.prototype.slice.call($('seg').children), at = all.indexOf(b);
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
      e.preventDefault(); var nb = all[(at + (e.key === 'ArrowRight' ? 1 : all.length - 1)) % all.length]; view = nb.dataset.v; draw(); nb.focus();
    });
  });
  if (window.ResizeObserver) { new ResizeObserver(function () { if (chartsOpen && trend) { draw(); } }).observe($('plot')); }
  $('chartBtn').onclick = openCharts;
  $('chartClose').onclick = function () { closeCharts(false); };
  window.addEventListener('popstate', function () { if (chartsOpen) { closeCharts(true); } });
  document.addEventListener('keydown', function (e) { if (chartsOpen && e.key === 'Escape') { closeCharts(false); } });

  /* ---------- 잠금·로그인 유지 ---------- */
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
    set: ['비밀번호 6자리를 정해 주세요', '', '나중에'],
    set2: ['한 번 더 눌러 주세요', '', '처음부터'],
    open: ['비밀번호를 눌러 주세요', '', '비밀번호를 잊었어요'],
    offer: ['지문으로도 열까요?', '', '다음에']
  };
  function showLock(m, then, msg) {
    lockMode = m; if (then !== undefined) { lockThen = then || null; }
    bioStop(); pinBuf = ''; forgotArmed = false; lockBusy = false;
    if (m === 'set') { pinFirst = ''; }
    var tx = LOCK_TEXT[m];
    $('lockT').textContent = tx[0];
    $('lockP').textContent = tx[1];
    $('lockAlt').textContent = tx[2];
    $('pad').classList.toggle('hide', m === 'offer');
    $('dots').classList.toggle('hide', m === 'offer');
    $('lockYes').classList.toggle('hide', m !== 'offer');
    var bioKey = $('padBio');
    bioKey.classList.toggle('off', !(m === 'open' && S && S.bio));
    bioKey.disabled = !(m === 'open' && S && S.bio);
    bioKey.classList.remove('hint');
    lockSay(msg || '', msg ? 'bad' : '');
    drawDots();
    closeMenu();
    $('lock').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true'); $('charts').setAttribute('aria-hidden', 'true');
    setTimeout(function () { (m === 'offer' ? $('lockYes') : $('lockIn')).focus({ preventScroll: true }); }, 30); /* 첫 숫자에 테두리가 생기지 않게 판 전체에 */
  }
  function hideLock() {
    bioStop(); lockMode = ''; pinBuf = '';
    $('lock').classList.add('hide'); $('charts').removeAttribute('aria-hidden'); if (!chartsOpen) { $('app').removeAttribute('aria-hidden'); }
    lastTouch = Date.now();
  }
  function finishLock() { var t = lockThen; lockThen = null; hideLock(); if (t) { t(); } }
  function dropSession() { S = null; proof = null; if (LK) { LK.clear(); } }
  /* 지문을 등록한 기기: 앱을 열거나 다시 돌아오면 지문 창을 바로 띄워요 */
  function autoBio() { setTimeout(function () { if (!document.hidden && lockMode === 'open') { bioOpen(true); } }, 350); }
  function bioHint(on) { var k = $('padBio'); if (k) { k.classList.toggle('hint', !!on); } }
  function lockNow() { if (!S || lockMode || busy) { return; } proof = null; showLock('open', null); }

  function pinDone() {
    var pin = pinBuf;
    if (lockMode === 'set') { pinFirst = pin; showLock('set2'); return; }
    if (lockMode === 'set2') {
      if (pin !== pinFirst) { showLock('set', undefined, '두 번 누른 번호가 달라요. 다시 정해 주세요'); shake(); return; }
      lockBusy = true; lockSay('만드는 중');
      var sid = LK.newSid();
      LK.pinProof(pin, sid).then(function (p) {
        return call({ action: 'session', newSid: sid, newPin: p }, 'google').then(function (res) {
          if (!res.ok) {
            lockBusy = false;
            if (res.error === 'unknown_action') { setupSkip = true; lockSay('서버가 아직 로그인 유지를 몰라요. 이번엔 그냥 열어요'); setTimeout(finishLock, 1400); return; }
            if (res.error === 'not_allowed' || res.error === 'no_token') { setupSkip = false; hideLock(); handleFail(res, lockThen); return; }
            showLock('set', undefined, failText(res)); return;
          }
          S = { v: 1, sid: sid, exp: res.data.exp, bio: null };
          if (!LK.write(S)) { dropSession(); setupSkip = true; lockSay('이 브라우저가 기록을 막아 로그인 유지를 못 켰어요'); setTimeout(finishLock, 1600); return; }
          proof = p; proofKind = 'pin';
          LK.bioMaybe().then(function (can) { if (can) { showLock('offer'); } else { finishLock(); } });
        });
      }, function () { showLock('set', undefined, '이 브라우저에서는 비밀번호를 만들 수 없어요'); });
      return;
    }
    if (lockMode === 'open') {
      lockBusy = true; lockSay('확인하는 중');
      LK.pinProof(pin, S.sid).then(function (p) { tryProof('pin', p); }, function () { lockBusy = false; pinBuf = ''; drawDots(); lockSay('다시 눌러 주세요', 'bad'); });
    }
  }
  function tryProof(kind, p) {
    var save = proof, saveKind = proofKind;
    proof = p; proofKind = kind;
    call({ action: 'ping' }).then(function (res) {
      lockBusy = false; pinBuf = ''; drawDots();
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
      if (res.error === 'bio_off') { proof = null; S.bio = null; LK.write(S); showLock('open', undefined, '지문이 꺼져 있어요. 비밀번호로 열어 주세요'); return; }
      if (res.error === 'session_gone') {
        var then = lockThen; lockThen = null; dropSession(); hideLock();
        needLogin(then || load, '로그인 유지가 끝났어요(30일이 지났거나 5번 틀렸어요). 구글로 다시 로그인해 주세요');
        return;
      }
      proof = null;
      lockSay(failText(res), 'bad');
    });
  }
  function bioOpen(auto) {
    if (!S || !S.bio || lockMode !== 'open' || lockBusy) { return; }
    lockBusy = true; lockSay(auto ? '' : '지문을 확인해 주세요'); bioHint(false);
    var t0 = Date.now();
    var w = bioBegin(function () { if (lockMode === 'open') { lockSay('지문 창이 뜨지 않았어요. 비밀번호로 열어 주세요', 'bad'); bioHint(true); } });
    LK.bioGet(S.bio, w.ac ? w.ac.signal : undefined).then(function (p) { if (!bioMine(w)) { return; } lockSay('확인하는 중'); tryProof('bio', p); }, function (e) {
      if (!bioMine(w)) { return; }
      lockBusy = false;
      /* 자동으로 띄웠는데 창이 뜨지도 않고 바로 거절되면(폰이 '먼저 눌러야 해요'로 막은 경우) 지문 버튼만 살짝 깜빡여 알려요 */
      if (auto) { lockSay(''); if (Date.now() - t0 < 1000 && lockMode === 'open') { bioHint(true); } return; }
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
    if (lockMode === 'open' && bioStop()) { lockSay(''); } /* 지문 창을 기다리던 중이면 그만두고 비밀번호로 */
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
      if (lockMode === 'set') { setupSkip = true; finishLock(); return; }
      if (lockMode === 'set2') { showLock('set'); return; }
      if (lockMode === 'offer') { finishLock(); return; }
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
  function delIcon() {
    var s = document.createElementNS(SVGNS, 'svg'); s.setAttribute('viewBox', '0 0 24 24'); s.setAttribute('aria-hidden', 'true');
    ['M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z', 'M12.5 9.5l5 5', 'M17.5 9.5l-5 5'].forEach(function (d) {
      var p = document.createElementNS(SVGNS, 'path'); p.setAttribute('d', d); s.appendChild(p);
    });
    return s;
  }
  /* 자동 잠금: 5분 동안 안 만지거나, 1분 넘게 다른 앱에 있다 돌아오면 */
  ['pointerdown', 'keydown', 'input'].forEach(function (t) { document.addEventListener(t, function () { lastTouch = Date.now(); }, true); });
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) { lockNow(); }
    hiddenAt = 0;
    if (lockMode === 'open') { autoBio(); } /* 잠긴 채로 돌아왔으면(방금 잠겼든 전부터 잠겨 있었든) 지문 창부터 */
  });
  setInterval(function () { if (S && proof && !lockMode && Date.now() - lastTouch > IDLE_MS) { lockNow(); } }, 15000);

  /* ---------- 메뉴 ---------- */
  var menuOpen = false, outAllArmed = false, outArmed = false;
  function menuSay(t, kind) { var m = $('menuMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function fillMenu() {
    $('mLock').classList.toggle('hide', !S);
    $('mKeep').classList.toggle('hide', !!S || !idToken || !LK);
    $('mBio').classList.toggle('hide', !S);
    $('mBio').textContent = S && S.bio ? '지문으로 열기 끄기' : '지문으로 열기 켜기';
    $('mOut').disabled = !S && !idToken;
    $('mOutAll').disabled = !S && !idToken;
    $('mAssets').disabled = !D || mode === 'load';
  }
  function openMenu() {
    if (lockMode) { return; }
    menuOpen = true; outAllArmed = false; outArmed = false; updArmed = false; menuSay('');
    fillMenu();
    $('menu').classList.remove('hide');
    $('mClose').focus();
  }
  function closeMenu() { if (!menuOpen) { return; } menuOpen = false; $('menu').classList.add('hide'); }
  function resetScreen() {
    D = null; cur = null; mode = 'load'; edited = false; trend = null; trendWait = null;
    closeCharts(false); closeMg(false);
    $('rows').textContent = ''; $('dateSel').classList.add('hide'); $('title').textContent = '자산 기록'; $('title').classList.remove('hide'); $('dday').textContent = '';
    showBal(null, null, null, null);
    $('chartBtn').disabled = true; footButtons(false); say('');
  }
  function signOutHere(text) {
    if (S) { call({ action: 'logout', sid: S.sid }, 'bare'); }
    dropSession(); idToken = null; tokenExp = 0; setupSkip = false;
    try { google.accounts.id.disableAutoSelect(); } catch (x) { /* 구글 버튼이 아직 없으면 그대로 */ }
    closeMenu(); resetScreen();
    showLogin(text);
  }
  $('menuBtn').onclick = openMenu;
  $('mClose').onclick = function () { closeMenu(); $('menuBtn').focus(); };
  $('menu').addEventListener('click', function (e) { if (e.target === $('menu')) { closeMenu(); } });
  document.addEventListener('keydown', function (e) { if (menuOpen && e.key === 'Escape') { closeMenu(); $('menuBtn').focus(); } });
  $('mAssets').onclick = function () { closeMenu(); openMg(); };
  $('mLock').onclick = function () { closeMenu(); lockNow(); };
  $('mKeep').onclick = function () { closeMenu(); setupSkip = false; showLock('set', null); };
  $('mBio').onclick = function () {
    if (!S) { return; }
    if (S.bio) {
      menuSay('끄는 중');
      withLogin(function () {
        call({ action: 'bio', newBio: '' }).then(function (res) {
          if (!res.ok) { menuSay(failText(res), 'bad'); return; }
          S.bio = null; LK.write(S); fillMenu(); menuSay('지문으로 열기를 껐어요. 폰에 만든 잠금 열쇠는 폰 설정의 비밀번호 관리에서 지울 수 있어요');
        });
      });
      return;
    }
    menuSay('폰의 안내대로 지문을 대 주세요');
    bioOn(function (t, kind) { fillMenu(); menuSay(t, kind); });
  };
  $('mOut').onclick = function () {
    if (edited && mode === 'edit' && !outArmed) { outArmed = true; menuSay('입력한 값이 지워져요. 한 번 더 누르면 로그아웃해요', 'warn'); return; }
    signOutHere('로그아웃했어요. 다시 쓰려면 구글로 로그인해 주세요');
  };
  $('mOutAll').onclick = function () {
    if (!outAllArmed) { outAllArmed = true; menuSay('이 기기를 포함해 로그인 유지 중인 기기가 모두 로그아웃돼요. 한 번 더 누르면 진행해요', 'warn'); return; }
    outAllArmed = false; menuSay('로그아웃하는 중');
    withLogin(function () {
      call({ action: 'logoutAll' }).then(function (res) {
        if (!res.ok) { menuSay(res.error === 'unknown_action' ? '서버가 아직 이 기능을 몰라요' : failText(res), 'bad'); return; }
        signOutHere('모든 기기에서 로그아웃했어요(' + ((res.data && res.data.n) || 0) + '대). 다시 쓰려면 구글로 로그인해 주세요');
      });
    });
  };

  /* ---------- 종목 관리 (화면 18~): 더하기·추가 취소·빼기(종료일)·되살리기 ----------
     서버 버전 13이 D.manage를 보내 줘야 열려요. 시트에 실제로 쓰는 건 서버가 ASSET_EDIT를 켠 뒤에만이에요.
     화면 단계는 폰 뒤로 가기와 맞춰요: 목록(1) → 더하기(2) → 확인(3). */
  var mgOpen = false, mgView = 'list', mgBusy = false, mgEndFor = '', mgCancelArmed = false, mgUndo = null;
  var mgForm = null, mgErrs = {};
  var MG_LV = { list: 1, add: 2, check: 3 };
  var MG_SHARE = [{ v: '1', t: '전부 내 것' }, { v: '0.5', t: '반반' }, { v: '0', t: '부모님 것' }, { v: 'pct', t: '직접 입력' }];
  var AUTH_ERR = /^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/;
  function mgM() { return D && D.manage && Array.isArray(D.manage.list) ? D.manage : null; }
  function nkey(s) { return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function addDays(s, n) { var p = parts(s); return new Date(Date.UTC(p.y, p.m - 1, p.d + n)).toISOString().slice(0, 10); }
  function later(a, b) { return a > b ? a : b; }
  function kday(s) { var p = parts(s); return (p.y % 100) + '년 ' + p.m + '월 ' + p.d + '일'; }
  function mgSay(t, kind) { var m = $('mgMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function mgToast(text, undo) {
    var box = $('mgToast'); box.textContent = ''; mgUndo = undo || null;
    if (!text) { box.classList.add('hide'); return; }
    box.appendChild(el('span', '', text));
    if (undo) { var b = el('button', 'tb', '되돌리기'); b.type = 'button'; b.onclick = function () { var u = mgUndo; mgToast(''); if (u) { mgEnd(u.name, u.prev, true); } }; box.appendChild(b); }
    box.classList.remove('hide');
  }
  function assetOf(name) { var k = nkey(name); return (D && D.assets ? D.assets : []).filter(function (a) { return nkey(a.name) === k; })[0] || null; }
  function shareNow(a) { if (!a) { return 1; } return (a.ratioDate && D.today >= a.ratioDate) ? a.ratio2 : a.ratio; }
  function pctText(r) { var p = Math.round(r * 1000) / 10; return p === 100 ? '전부 내 것' : p === 0 ? '부모님 것' : '내 몫 ' + p + '%'; }
  /* 처음 입력 칸이 생기는 기록 날짜 */
  function firstRecord(start) { var o = (D.options || []).filter(function (x) { return x.date >= start; })[0]; return o ? o.date : ''; }
  function mgNameErr(raw) {
    var M = mgM(), max = (M && M.maxName) || 20, n = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!n) { return '이름을 적어 주세요.'; }
    if (n.length > max) { return '이름은 ' + max + '자까지 돼요.'; }
    if (/[\u0000-\u001f\u007f]/.test(n)) { return '이름에 쓸 수 없는 글자가 있어요.'; }
    if (/^[=+\-@'"]/.test(n)) { return '이름은 = + - @ 따옴표로 시작할 수 없어요.'; }
    if (/\(종료\)$/.test(n)) { return "이름 끝에 '(종료)'는 쓸 수 없어요."; }
    var k = nkey(n), taken = D.assets.map(function (a) { return nkey(a.name); }).concat(M ? M.list.map(function (a) { return nkey(a.name); }) : []);
    if (taken.indexOf(k) >= 0) { return '같은 이름이 이미 있어요. 다른 이름을 적어 주세요.'; }
    return '';
  }
  function startMin() { return D.last && D.last.date ? D.last.date : ''; }
  function startMax() { return addDays(D.today, 365); }
  function mgStartErr(s) {
    if (!YMD.test(s || '')) { return '시작일을 골라 주세요.'; }
    if (startMin() && s < startMin()) { return '시작일은 마지막 기록 날짜(' + kday(startMin()) + ')나 그 뒤로 골라 주세요.'; }
    if (s > startMax()) { return '시작일은 1년 안으로 골라 주세요.'; }
    return '';
  }
  function mgRatio() {
    if (mgForm.share !== 'pct') { return Number(mgForm.share); }
    var t = String(mgForm.pct).replace(/[^0-9.]/g, '');
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(t) || Number(t) > 100) { return NaN; }
    return Math.round(Number(t) * 100) / 10000;
  }
  function mgCheck() { /* 모두 맞으면 빈 객체 */
    var e = {}, M = mgM();
    var ne = mgNameErr(mgForm.name); if (ne) { e.name = ne; }
    if (!M || M.cats.indexOf(mgForm.cat) < 0) { e.cat = '분류를 골라 주세요.'; }
    if (isNaN(mgRatio())) { e.share = '0에서 100 사이 숫자로 적어 주세요.'; }
    var se = mgStartErr(mgForm.start); if (se) { e.start = se; }
    return e;
  }
  function mgFresh() {
    var st = D.next && D.next >= startMin() && D.next <= startMax() ? D.next : later(D.today, startMin());
    mgForm = { name: '', cat: '', share: '1', pct: '', start: st }; mgErrs = {};
  }
  /* 화면 단계 */
  function mgPush(v) { mgView = v; try { history.pushState({ mg: MG_LV[v] }, ''); } catch (x) {} mgRender(true); }
  function mgBack() { var s = history.state; if (s && s.mg > 1) { try { history.back(); return; } catch (x) {} } mgView = 'list'; mgRender(true); }
  function openMg() {
    if (!D || mgOpen || lockMode || !mgM()) { if (D && !mgM()) { say('서버를 새 버전으로 올리면 종목을 더하고 뺄 수 있어요', 'warn'); } return; }
    mgOpen = true; mgView = 'list'; mgEndFor = ''; mgCancelArmed = false; mgBusy = false; mgForm = null;
    mgSay(''); mgToast('');
    $('mg').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ mg: 1 }, ''); } catch (x) {}
    mgRender(false);
    $('mgClose').focus();
  }
  function closeMg(fromBack) {
    if (!mgOpen) { return; }
    mgOpen = false; mgBusy = false;
    $('mg').classList.add('hide'); if (!lockMode) { $('app').removeAttribute('aria-hidden'); }
    if (!fromBack) { var s = history.state; if (s && s.mg) { try { history.go(-s.mg); } catch (x) {} } }
    $('menuBtn').focus();
  }
  function mgDisable(on) { Array.prototype.forEach.call(document.querySelectorAll('#mg button, #mg input'), function (b) { if (b.id !== 'mgClose') { b.disabled = on || b.dataset.off === '1'; } }); }
  /* 서버에 쓰기: 성공하면 새 자료로 입력 화면까지 다시 그려요. 연결이 끊기면 결과를 모르니 목록을 다시 받아요. */
  function mgCall(body, done) {
    if (mgBusy) { return; }
    if (!S && !tokenFresh()) { closeMg(false); withLogin(openMg); return; } /* 구글 로그인 칸은 이 화면 밑에 있어서, 닫고 로그인한 뒤 다시 열어요 */
    var run = function () {
      if (!mgOpen) { return; }
      mgBusy = true; mgDisable(true); mgToast(''); mgSay('시트에 적는 중이에요');
      call(body).then(function (res) {
        mgBusy = false;
        if (!mgOpen) { if (res.ok && res.data) { applyData(res.data); } return; }
        if (res.ok && res.data) { applyData(res.data); mgSay(''); done((res.data && res.data.did) || {}); return; }
        if (AUTH_ERR.test(res.error)) { mgSay(''); closeMg(false); handleFail(res, openMg); return; }
        mgRender(false);
        if (res.error === 'network') { mgSay('연결이 끊겨서 시트에 적혔는지 몰라요. 목록을 다시 불러올게요', 'warn'); mgReload(); return; }
        mgSay(failText(res), 'bad');
      });
    };
    withLogin(run);
  }
  function mgReload() {
    call({ action: 'load' }).then(function (res) {
      if (!res.ok || !res.data) { mgSay('목록을 못 불러왔어요. 닫았다 다시 열어 주세요', 'bad'); return; }
      applyData(res.data);
      if (mgOpen) { mgView = 'list'; mgRender(false); mgSay('다시 불러왔어요. 바뀌었는지 목록에서 확인해 주세요', 'warn'); }
    });
  }
  /* 새 자료로 입력 화면을 다시 그려도, 고르던 날짜와 이미 적은 값은 이름으로 찾아 그대로 둬요 */
  function applyData(data) {
    if (mode !== 'edit' || !cur) { D = data; return; }
    var keep = {}, wasEdited = edited, date = cur.date;
    inputs().forEach(function (inp) { keep[D.assets[+inp.dataset.k].name] = inp.value; });
    wantDate = date; init(data);
    if (wasEdited) {
      inputs().forEach(function (inp) { var n = D.assets[+inp.dataset.k].name; if (Object.prototype.hasOwnProperty.call(keep, n)) { inp.value = keep[n]; } });
      edited = true; update();
    }
  }
  function mgEnd(name, date, isUndo) {
    var a = mgM() ? mgM().list.filter(function (x) { return x.name === name; })[0] : null;
    var prev = a ? a.end : '';
    mgCall({ action: 'assetEnd', name: name, date: date }, function (did) {
      mgEndFor = ''; mgView = 'list'; mgRender(false);
      var now = did.now !== undefined ? did.now : date, was = did.prev !== undefined ? did.prev : prev;
      if (isUndo) { mgSay('되돌렸어요'); return; }
      var t = "'" + name + "' " + (now === '' ? '되살렸어요' : was ? '종료일 바꿨어요' : '뺐어요');
      mgToast(t, { name: name, prev: was });
    });
  }
  function mgRender(focus) {
    var body = $('mgBody'), btns = $('mgBtns'); body.textContent = ''; btns.textContent = '';
    var M = mgM();
    $('mgT').textContent = mgView === 'add' ? '종목 더하기' : mgView === 'check' ? '이렇게 더할까요?' : '종목 관리';
    if (!M) { body.appendChild(el('p', 'mgNote', '서버를 새 버전으로 올리면 여기서 종목을 더하고 뺄 수 있어요.')); return; }
    if (mgView === 'add') { mgRenderAdd(body, btns, focus); return; }
    if (mgView === 'check') { if (Object.keys(mgCheck()).length) { mgView = 'add'; mgRenderAdd(body, btns, focus); return; } mgRenderCheck(body, btns, focus); return; }
    mgRenderList(body, btns, focus);
  }
  function mgBtn(text, cls, onClick, off) { var b = el('button', cls, text); b.type = 'button'; b.onclick = onClick; if (off) { b.disabled = true; b.dataset.off = '1'; } return b; }
  function mgRenderList(body, btns, focus) {
    var M = mgM(), ref = D.next || D.today, off = !M.on;
    if (off) { body.appendChild(el('p', 'mgNote', '아직 준비 중이에요')); }
    var list = M.list.slice().sort(function (x, y) { return x.slot - y.slot; });
    var live = list.filter(function (a) { return !(a.end && a.end < ref); }), done = list.filter(function (a) { return a.end && a.end < ref; });
    var group = function (title, items, ended) {
      if (!items.length) { return; }
      var h = el('h2', 'mgH', title + ' '); h.appendChild(el('span', '', String(items.length))); body.appendChild(h);
      var ul = el('ul', 'mgList'); body.appendChild(ul);
      items.forEach(function (a) {
        var li = el('li', 'mgRow'), isNew = M.cancel === a.name;
        var txt = el('div', 'mgTxt'), nm = el('div', 'mgName');
        nm.appendChild(el('span', 'nm', a.name));
        if (isNew) { nm.appendChild(el('span', 'tag', '방금 더함')); }
        txt.appendChild(nm);
        var bits = [a.cat || '분류 없음'];
        var sh = shareNow(assetOf(a.name)); if (sh !== 1) { bits.push(pctText(sh)); }
        if (a.end) { bits.push(ended ? kday(a.end) + ' 끝남' : kday(a.end) + '까지'); }
        var sub = el('div', 'mgSub'); /* 조각마다 한 덩어리로: 줄이 바뀌어도 날짜가 둘로 갈라지지 않게 */
        bits.forEach(function (b, bi) { sub.appendChild(el('span', '', (bi ? ' · ' : '') + b)); });
        txt.appendChild(sub);
        li.appendChild(txt);
        if (isNew) {
          li.appendChild(mgBtn(mgCancelArmed ? '한 번 더 눌러 취소' : '추가 취소', 'mgB warn', function () {
            if (!mgCancelArmed) { mgCancelArmed = true; mgRender(false); return; }
            mgCancelArmed = false;
            mgCall({ action: 'assetCancel', name: a.name }, function () { mgView = 'list'; mgRender(false); mgSay("'" + a.name + "' 취소했어요"); });
          }, off));
        } else if (ended) {
          li.appendChild(mgBtn('되살리기', 'mgB', function () { mgEnd(a.name, '', false); }, off));
        } else {
          li.appendChild(mgBtn(a.end ? '종료일' : '빼기', 'mgB', function () { mgEndFor = mgEndFor === a.name ? '' : a.name; mgCancelArmed = false; mgSay(''); mgRender(false); var d = $('mgEndD'); if (d) { d.focus(); } }, off));
        }
        ul.appendChild(li);
        if (mgEndFor === a.name && !off) { ul.appendChild(mgEndPanel(a)); }
      });
    };
    group('기록하는 자산', live, false);
    group('끝난 자산', done, true);
    var add = mgBtn('종목 더하기', 'save', function () { mgFresh(); mgEndFor = ''; mgCancelArmed = false; mgSay(''); mgToast(''); mgPush('add'); }, off || M.free <= 0 || !M.cats.length);
    btns.appendChild(add);
    var foot = M.free <= 0 ? '자산 칸이 다 찼어요' : M.free <= 5 ? '남은 칸 ' + M.free + '개' : '';
    if (foot) { body.appendChild(el('p', 'mgFine', foot)); }
    if (focus) { var h1 = body.querySelector('button') || add; if (h1 && !h1.disabled) { h1.focus(); } }
  }
  function mgEndPanel(a) {
    var box = el('li', 'mgEdit'), min = later(a.start || '', a.lastVal || '');
    var def = a.end || later(D.today, min);
    var lab = el('label', 'fl', '마지막으로 기록할 날'); lab.htmlFor = 'mgEndD'; box.appendChild(lab);
    var inp = document.createElement('input'); inp.type = 'date'; inp.id = 'mgEndD'; inp.className = 'fi'; inp.value = def; if (min) { inp.min = min; } box.appendChild(inp);
    var help = el('p', 'fh'); box.appendChild(help);
    var err = el('p', 'fe'); err.id = 'mgEndE'; box.appendChild(err);
    var explain = function () {
      var d = inp.value; err.textContent = ''; inp.removeAttribute('aria-invalid');
      if (!YMD.test(d)) { help.textContent = ''; return; }
      var nx = D.next || '';
      help.textContent = (nx && d < nx ? dshort(nx) + '부터 빠져요' : kday(d) + ' 뒤부터 빠져요');
    };
    inp.addEventListener('input', explain); explain();
    var row = el('div', 'pair');
    row.appendChild(mgBtn(a.end ? '종료일 지우기' : '그만두기', 'ghost', function () { if (a.end) { mgEnd(a.name, '', false); } else { mgEndFor = ''; mgRender(false); } }));
    row.appendChild(mgBtn(a.end ? '종료일 바꾸기' : '빼기', 'save', function () {
      var d = inp.value, e = '';
      if (!YMD.test(d)) { e = '날짜를 골라 주세요.'; }
      else if (a.start && d < a.start) { e = '시작일(' + kday(a.start) + ')이나 그 뒤로 골라 주세요.'; }
      else if (a.lastVal && d < a.lastVal) { e = kday(a.lastVal) + '에 적힌 값이 있어서, 그날이나 그 뒤로 골라 주세요.'; }
      else if (d === a.end) { e = '지금 종료일과 같아요.'; }
      if (e) { err.textContent = e; inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'mgEndE'); inp.focus(); return; }
      mgEnd(a.name, d, false);
    }));
    box.appendChild(row);
    return box;
  }
  function chips(name, items, val, onPick) {
    var g = el('div', 'chips'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
    items.forEach(function (it) {
      var b = el('button', 'chip', it.t); b.type = 'button'; b.setAttribute('aria-pressed', it.v === val ? 'true' : 'false');
      b.onclick = function () { onPick(it.v); }; g.appendChild(b);
    });
    return g;
  }
  function field(body, label, id, errKey) {
    var f = el('div', 'fld'); var l = el('label', 'fl', label); if (id) { l.htmlFor = id; } else { l = el('div', 'fl', label); } f.appendChild(l); body.appendChild(f);
    var e = el('p', 'fe', mgErrs[errKey] || ''); e.id = 'mgE_' + errKey;
    return { f: f, err: e };
  }
  function mgRenderAdd(body, btns, focus) {
    var M = mgM(), max = M.maxName || 20;
    /* 이름 */
    var F = field(body, '이름', 'mgName', 'name');
    var nb = el('div', 'fiWrap');
    var name = document.createElement('input'); name.type = 'text'; name.id = 'mgName'; name.className = 'fi'; name.maxLength = max; name.autocomplete = 'off'; name.setAttribute('enterkeyhint', 'done'); name.spellcheck = false;
    name.value = mgForm.name; name.placeholder = '예: 주택청약 2';
    var cnt = el('span', 'cnt'); cnt.setAttribute('aria-hidden', 'true');
    var sync = function () { cnt.textContent = name.value.length + '/' + max; };
    name.addEventListener('input', function () { mgForm.name = name.value; sync(); if (mgErrs.name) { delete mgErrs.name; F.err.textContent = ''; name.removeAttribute('aria-invalid'); } });
    name.addEventListener('blur', function () { var e = mgForm.name.trim() ? mgNameErr(mgForm.name) : ''; if (e) { mgErrs.name = e; F.err.textContent = e; name.setAttribute('aria-invalid', 'true'); } });
    name.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); name.blur(); } });
    sync(); nb.appendChild(name); nb.appendChild(cnt); F.f.appendChild(nb); F.f.appendChild(F.err);
    if (mgErrs.name) { name.setAttribute('aria-invalid', 'true'); }
    name.setAttribute('aria-describedby', F.err.id);
    /* 분류 */
    var C = field(body, '분류', '', 'cat');
    C.f.appendChild(chips('분류', M.cats.map(function (c) { return { v: c, t: c }; }), mgForm.cat, function (v) { mgForm.cat = v; delete mgErrs.cat; mgRender(false); var p = body.querySelector('[aria-label="분류"] [aria-pressed="true"]'); if (p) { p.focus(); } }));
    C.f.appendChild(C.err);
    /* 내 몫 */
    var R = field(body, '순자산에 넣을 몫', '', 'share');
    R.f.appendChild(chips('순자산에 넣을 몫', MG_SHARE, mgForm.share, function (v) { mgForm.share = v; delete mgErrs.share; mgRender(false); var p = v === 'pct' ? $('mgPct') : body.querySelector('[aria-label="순자산에 넣을 몫"] [aria-pressed="true"]'); if (p) { p.focus(); } }));
    if (mgForm.share === 'pct') {
      var pw = el('div', 'fiWrap pctWrap');
      var pct = document.createElement('input'); pct.type = 'text'; pct.id = 'mgPct'; pct.className = 'fi'; pct.inputMode = 'decimal'; pct.setAttribute('inputmode', 'decimal'); pct.autocomplete = 'off'; pct.value = mgForm.pct; pct.setAttribute('aria-label', '내 몫 퍼센트'); pct.placeholder = '0~100';
      pct.addEventListener('input', function () { mgForm.pct = pct.value; if (mgErrs.share) { delete mgErrs.share; R.err.textContent = ''; } });
      pw.appendChild(pct); pw.appendChild(el('span', 'cnt', '%')); R.f.appendChild(pw);
      pct.setAttribute('aria-describedby', R.err.id);
    }
    R.f.appendChild(R.err);
    /* 시작일 */
    var T = field(body, '시작일', 'mgStart', 'start');
    var st = document.createElement('input'); st.type = 'date'; st.id = 'mgStart'; st.className = 'fi'; st.value = mgForm.start; if (startMin()) { st.min = startMin(); } st.max = startMax();
    var sh = el('p', 'fh');
    var sx = function () { var fr = YMD.test(mgForm.start) ? firstRecord(mgForm.start) : ''; sh.textContent = !YMD.test(mgForm.start) ? '' : fr ? dshort(fr) + '부터 입력해요' : kday(mgForm.start) + ' 뒤부터 입력해요'; };
    st.addEventListener('input', function () { mgForm.start = st.value; sx(); if (mgErrs.start) { delete mgErrs.start; T.err.textContent = ''; st.removeAttribute('aria-invalid'); } });
    sx(); T.f.appendChild(st); T.f.appendChild(sh); T.f.appendChild(T.err);
    if (mgErrs.start) { st.setAttribute('aria-invalid', 'true'); }
    st.setAttribute('aria-describedby', T.err.id);
    var row = el('div', 'pair');
    row.appendChild(mgBtn('목록으로', 'ghost', mgBack));
    row.appendChild(mgBtn('다음', 'save', function () {
      mgErrs = mgCheck();
      var keys = ['name', 'cat', 'share', 'start'].filter(function (k) { return mgErrs[k]; });
      if (keys.length) { mgRender(false); var go = { name: 'mgName', start: 'mgStart', share: mgForm.share === 'pct' ? 'mgPct' : '' }[keys[0]]; var t = go ? $(go) : body.querySelector('.fe:not(:empty)'); if (t) { if (!go) { t.setAttribute('tabindex', '-1'); } t.focus(); } return; }
      mgForm.name = mgForm.name.replace(/\s+/g, ' ').trim();
      mgPush('check');
    }));
    btns.appendChild(row);
    if (focus) { name.focus(); }
  }
  function mgRenderCheck(body, btns, focus) {
    var r = mgRatio(), fr = firstRecord(mgForm.start);
    var dl = el('dl', 'sum');
    [['이름', mgForm.name], ['분류', mgForm.cat], ['순자산에 넣을 몫', r === 1 ? '전부(100%)' : r === 0 ? '없음, 부모님 것(0%)' : Math.round(r * 10000) / 100 + '%'], ['시작일', kday(mgForm.start)], ['입력 칸', fr ? dshort(fr) + ' 기록부터' : kday(mgForm.start) + ' 뒤 첫 기록부터']].forEach(function (p) {
      var d = el('div'); d.appendChild(el('dt', '', p[0])); d.appendChild(el('dd', '', p[1])); dl.appendChild(d);
    });
    body.appendChild(dl);
    var row = el('div', 'pair');
    row.appendChild(mgBtn('고치기', 'ghost', mgBack));
    var go = mgBtn('더하기', 'save', function () {
      var f = { name: mgForm.name, cat: mgForm.cat, ratio: r, start: mgForm.start };
      mgCall({ action: 'assetAdd', asset: f }, function (did) {
        var nm = did.name || f.name;
        mgForm = null; mgView = 'list';
        try { var s = history.state; if (s && s.mg > 1) { history.go(1 - s.mg); } } catch (x) {}
        mgRender(false);
        mgSay("'" + nm + "' 더했어요");
      });
    }, !mgM().on);
    row.appendChild(go);
    btns.appendChild(row);
    if (focus) { go.focus(); }
  }
  $('mgClose').onclick = function () { closeMg(false); };
  window.addEventListener('popstate', function () {
    if (!mgOpen) { return; }
    var s = history.state;
    if (!s || !s.mg) { closeMg(true); return; }
    if (mgBusy) { return; }
    var v = s.mg >= 3 ? 'check' : s.mg === 2 ? 'add' : 'list';
    if (v !== 'list' && !mgForm) { v = 'list'; }
    mgView = v; mgEndFor = ''; mgRender(true);
  });
  document.addEventListener('keydown', function (e) { if (mgOpen && !lockMode && e.key === 'Escape') { if (mgView !== 'list') { mgBack(); } else { closeMg(false); } } });

  /* ---------- 업데이트 ---------- */
  function latest() {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return (j && typeof j.version === 'number' && isFinite(j.version)) ? j : null; })
      .catch(function () { return null; });
  }
  function versions() { var s = D && D.config && D.config.app ? D.config.app.number : null; return '화면 ' + CLIENT_VERSION + (s ? ' · 서버 ' + s : ''); }
  $('updBtn').onclick = function () {
    if (busy) { return; }
    if (edited && mode === 'edit' && !updArmed) { updArmed = true; menuSay('입력한 값이 지워져요. 한 번 더 누르면 업데이트해요', 'warn'); return; }
    updArmed = false;
    menuSay('새 버전을 확인하는 중');
    latest().then(function (j) {
      if (!j) { menuSay('확인하지 못했어요. 인터넷 연결을 확인해 주세요', 'bad'); return; }
      if (j.version <= CLIENT_VERSION) { $('menuBtn').classList.remove('new'); $('updBtn').classList.remove('new'); menuSay('최신 버전이에요 (' + versions() + ')'); return; }
      menuSay('버전 ' + j.version + ' 받는 중');
      var v = '?v=' + j.version;
      Promise.all(['./', 'index.html', 'app.js' + v, 'app.css' + v, 'config.js' + v, 'lock.js' + v, 'fonts/pretendard.css' + v].map(function (u) {
        return fetch(u, { cache: 'reload', credentials: 'omit' }).catch(function () { return null; });
      })).then(function () { location.reload(); });
    });
  };
  latest().then(function (j) { if (j && j.version > CLIENT_VERSION) { $('menuBtn').classList.add('new'); $('menuBtn').setAttribute('aria-label', '메뉴 (새 버전 있음)'); $('updBtn').classList.add('new'); $('updBtn').textContent = '새 버전 받기'; } });

  if (!cfg.API_URL || !cfg.CLIENT_ID) { say('앱 설정이 비어 있어요.', 'bad'); return; }
  window.addEventListener('pageshow', function (e) { if (e.persisted && lockMode === 'open') { autoBio(); } }); /* 뒤로 가기 저장본에서 다시 열릴 때 */
  if (S) { showLock('open', load); autoBio(); } /* 로그인 유지 중: 잠금 화면부터 */
  startGoogle();
})();
