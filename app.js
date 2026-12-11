/* 자산 기록 앱 (3-2 설치형 화면)
   - 화면과 동작은 예전 입력 화면(버전 6)과 같아요. 다른 점은 구글 로그인 증명으로 서버를 부른다는 것뿐이에요.
   - 로그인 증명(ID 토큰)은 이 화면의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 시트에서 온 글자는 모두 textContent로 넣어서, 시트 글자에 코드가 섞여도 실행되지 않아요.
   - 로그인이 만료돼도 입력하던 값은 그대로 두고, 다시 로그인하면 누르던 일을 이어서 해요. */
(function () {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = ''; return; } /* 다른 사이트 안에 끼워 넣으면 그리지 않아요 */

  var cfg = window.APP_CONFIG || {};
  var D = null, cur = null, busy = false, confirmArmed = false, mode = 'load';
  var idToken = null, tokenExp = 0, pending = null, gisReady = false;
  var $ = function (id) { return document.getElementById(id); };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];

  var ERR = {
    no_token: '로그인이 필요해요.',
    not_allowed: '이 계정으로는 열 수 없어요. 본인 구글 계정으로 로그인해 주세요.',
    busy: '잘못된 요청이 많아 10분 동안 잠겨 있어요. 잠시 뒤 다시 열어 주세요.',
    bad_request: '보낸 값의 모양이 맞지 않아요. 앱을 닫았다 다시 열어 주세요.',
    unknown_action: '아직 열리지 않은 기능이에요.',
    write_off: '이 앱의 저장은 12월 16일 시험 때 켜요. 그 전에는 예전 입력 화면에서 저장해 주세요.',
    server: '서버에서 문제가 생겼어요. 잠시 뒤 다시 해 주세요.',
    network: '인터넷 연결이 끊긴 것 같아요. 연결을 확인하고 다시 눌러 주세요.'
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
    if (v === 0 && lastV >= R.zeroFrom) { return '0원'; }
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
    var next = pending; pending = null;
    if (next) { next(); } else { load(); }
  }
  function showLogin(text) {
    $('authP').textContent = text || '본인 계정으로 로그인하면 시트 값을 불러와요. 로그인 정보는 이 앱에 저장하지 않아요.';
    $('auth').classList.remove('hide');
    if (mode === 'load') { $('rows').classList.add('hide'); $('title').textContent = '자산 기록'; $('note').textContent = '로그인하면 바로 불러와요'; }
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
    needLogin(null);
  }

  /* ---------- 서버 부르기 ---------- */
  function call(body) {
    body.idToken = idToken;
    return fetch(cfg.API_URL, { method: 'POST', body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', cache: 'no-store' })
      .then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'network' }; });
  }
  /* 증명이 곧 끝나면 먼저 다시 받고, 서버가 증명을 거절하면 다시 로그인한 뒤 같은 일을 이어서 해요. */
  function withLogin(run) {
    if (!tokenFresh()) { idToken = null; needLogin(run, '로그인이 끝나서 다시 확인이 필요해요. 입력한 값은 그대로 있어요.'); return false; }
    run(); return true;
  }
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
      needLogin(retry, '다시 로그인해 주세요. 입력한 값은 그대로 있어요.');
      return;
    }
    say(res.error === 'sheet' ? String(res.message || '시트를 읽다가 문제가 생겼어요.') : (ERR[res.error] || '알 수 없는 문제가 생겼어요.'), 'bad');
  }

  /* ---------- 화면 ---------- */
  function load() {
    withLogin(function () {
      mode = 'load';
      $('rows').classList.remove('hide');
      $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', '시트에서 지난 값을 가져오고 있어요'));
      $('note').textContent = '불러오는 중이에요';
      call({ action: 'load' }).then(function (res) {
        if (res.ok) { init(res.data); return; }
        $('rows').textContent = '';
        $('title').textContent = '불러오지 못했어요';
        handleFail(res, load);
      });
    });
  }
  function renderMeta() {
    var m = $('meta'); m.textContent = '';
    if (!D) { return; }
    var checks = D.checks || [];
    checks.forEach(function (t) { m.appendChild(el('span', 'w', '시트 점검: ' + t)); });
    var a = D.config && D.config.app;
    var email = idToken ? (claims(idToken).email || '') : '';
    m.appendChild(el('span', '', (a ? '버전 ' + a.number + ' (' + dshort(a.date) + ')' : '') + (checks.length ? '' : (a ? '. ' : '') + '시트 구성 이상 없음') + (email ? '. ' + email : '')));
  }
  function init(data) {
    D = data; mode = 'edit'; renderMeta();
    var sel = $('dateSel');
    sel.textContent = '';
    if (!D.options || !D.options.length) { $('title').textContent = '기록할 날짜가 없어요'; $('rows').textContent = ''; $('note').textContent = '기록 시트에 다음 날짜 줄이 있는지 확인해 주세요'; $('save').disabled = true; return; }
    D.options.forEach(function (o, i) { var op = el('option', '', dshort(o.date) + (o.recorded ? ' 고치기' : ' 새 기록')); op.value = String(i); sel.appendChild(op); });
    var pick = D.options.length - 1;
    D.options.forEach(function (o, i) { if (o.date === D.next) { pick = i; } });
    sel.value = String(pick);
    sel.onchange = function () { pickOption(+sel.value); };
    pickOption(pick);
  }
  function saveButton() {
    var b = el('button', 'save', '저장'); b.type = 'button'; b.id = 'save'; b.disabled = true; b.onclick = onSave;
    $('btns').textContent = ''; $('btns').appendChild(b);
  }
  function pickOption(i) {
    cur = D.options[i]; confirmArmed = false; mode = 'edit';
    var d = cur.date;
    $('title').textContent = dlabel(d);
    var dd = $('dday');
    if (cur.recorded) { dd.textContent = '기록한 날'; dd.className = 'dday edit'; }
    else { var g = daysBetween(D.today, d); dd.textContent = g > 0 ? 'D-' + g : g === 0 ? '오늘' : (-g) + '일 지남'; dd.className = 'dday'; }
    var base = cur.recorded ? cur.values : (D.last ? D.last.values : []);
    var box = $('rows');
    box.textContent = '';
    var anyExp = false;
    D.assets.forEach(function (a, k) {
      var on = active(a, d);
      var row = el('label', 'row' + (on ? '' : ' off'));
      var left = el('div');
      left.appendChild(el('div', 'n', a.name));
      var h = el('div', 'h');
      left.appendChild(h);
      var inp = document.createElement('input');
      inp.type = 'text'; inp.inputMode = 'numeric'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('pattern', '[0-9]*'); inp.setAttribute('enterkeyhint', 'next');
      inp.autocomplete = 'off'; inp.setAttribute('aria-label', a.name + ' 금액'); inp.dataset.k = String(k);
      if (!on) { inp.disabled = true; inp.value = '이 날짜엔 없음'; h.textContent = '기간 밖'; }
      else {
        var lastV = D.last ? D.last.values[k] : null;
        var start = (base[k] === null || base[k] === undefined) ? lastV : base[k];
        setVal(inp, start);
        inp.dataset.last = (lastV === null || lastV === undefined) ? '' : String(lastV);
        if (a.monthly > 0 && D.last && lastV !== null && lastV !== undefined) { var m = monthsBetween(D.last.date, d); if (m > 0) { inp.dataset.exp = String(lastV + a.monthly * m); anyExp = true; } }
        inp.addEventListener('input', function () {
          var pos = inp.selectionStart || 0; var before = inp.value.slice(0, pos).replace(/[^0-9]/g, '').length;
          setVal(inp, readVal(inp));
          var p2 = 0, seen = 0; while (p2 < inp.value.length && seen < before) { if (/[0-9]/.test(inp.value[p2])) { seen++; } p2++; }
          try { inp.setSelectionRange(p2, p2); } catch (x) {}
          confirmArmed = false; update();
        });
        inp.addEventListener('focus', function () { setTimeout(function () { try { inp.select(); } catch (x) {} }, 0); });
        inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var all = inputs().filter(function (x) { return !x.disabled; }); var at = all.indexOf(inp); if (at >= 0 && at < all.length - 1) { all[at + 1].focus(); } else { inp.blur(); } } });
      }
      row.appendChild(left); row.appendChild(inp);
      box.appendChild(row);
    });
    var many = D.options.length > 1;
    $('dateSel').classList.toggle('hide', !many);
    $('note').classList.toggle('hide', many);
    $('note').textContent = cur.recorded ? '저장한 값이에요' : (D.last ? dshort(D.last.date) + ' 값이에요. 바뀐 칸만 고치세요' : '');
    $('fillExp').classList.toggle('hide', !anyExp);
    saveButton();
    say('');
    update();
  }
  function inputs() { return Array.prototype.slice.call(document.querySelectorAll('#rows input')); }
  function scan() {
    var d = cur.date, r = { tot: 0, net: 0, missing: 0, live: 0, changed: 0, flags: [] };
    inputs().forEach(function (inp) {
      if (inp.disabled) { return; }
      r.live++;
      var a = D.assets[+inp.dataset.k], row = inp.parentNode, h = row.querySelector('.h');
      var v = readVal(inp);
      var lastV = inp.dataset.last === '' ? null : Number(inp.dataset.last);
      row.classList.toggle('err', v === null);
      row.classList.remove('flag');
      if (v === null) { r.missing++; h.textContent = '금액을 넣어 주세요'; h.className = 'h warn'; row.classList.remove('changed'); return; }
      r.tot += v; r.net += selfPart(a, v, d);
      var diff = lastV === null ? null : v - lastV;
      if (diff) { r.changed++; }
      row.classList.toggle('changed', !!diff);
      var jump = bigJump(v, lastV, a.name);
      if (jump) { r.flags.push({ row: row, h: h, name: a.name, text: jump }); }
      var txt = lastV === null ? '지난 기록 없음' : '지난 ' + fmt(lastV);
      if (diff) { txt += '  ' + signed(diff); }
      else if (inp.dataset.exp) { txt += ' · 예상 ' + fmt(Number(inp.dataset.exp)); }
      h.textContent = txt; h.className = 'h ' + (diff ? cls(diff) : '');
    });
    return r;
  }
  function update() {
    if (!cur || mode !== 'edit') { return; }
    var r = scan();
    if (confirmArmed) { r.flags.forEach(function (f) { f.row.classList.add('flag'); f.h.textContent = f.text + '\n맞는지 봐 주세요'; f.h.className = 'h warn'; }); }
    $('sTot').textContent = fmt(r.tot);
    $('sNet').textContent = fmt(r.net);
    var chg = (cur.prevNet === null || cur.prevNet === undefined) ? null : r.net - cur.prevNet;
    $('sChg').textContent = chgText(chg); $('sChg').className = 'chg ' + cls(chg);
    var b = $('save');
    b.disabled = busy || r.missing > 0 || r.live === 0;
    b.classList.toggle('warn', confirmArmed && !busy);
    b.textContent = busy ? '저장하는 중' : confirmArmed ? '맞아요, 저장할게요' : (cur.recorded ? dshort(cur.date) + ' 기록 고치기' : dshort(cur.date) + ' 기록 저장');
    if (!busy && !confirmArmed && $('msg').className.indexOf('bad') < 0) { say(r.missing ? '빈 칸이 ' + r.missing + '개 있어요' : (!r.changed && !cur.recorded ? '지난번과 같은 값이에요. 그대로 저장해도 돼요' : '')); }
  }
  $('fillExp').onclick = function () { inputs().forEach(function (inp) { if (!inp.disabled && inp.dataset.exp) { setVal(inp, Number(inp.dataset.exp)); } }); confirmArmed = false; say(''); update(); };

  function onSave() {
    if (busy || !cur) { return; }
    var r = scan();
    if (r.missing || !r.live) { update(); return; }
    if (r.flags.length && !confirmArmed) {
      confirmArmed = true; update();
      say('크게 바뀐 칸이 있어요: ' + r.flags.map(function (f) { return f.name; }).join(', ') + '. 맞으면 한 번 더 눌러 주세요.', 'warn');
      if (r.flags[0].row.scrollIntoView) { r.flags[0].row.scrollIntoView({ block: 'nearest' }); }
      return;
    }
    var vals = {};
    inputs().forEach(function (inp) { if (!inp.disabled) { vals[D.assets[+inp.dataset.k].name] = readVal(inp); } });
    var entry = { date: cur.date, values: vals };
    var send = function () {
      busy = true; confirmArmed = false; update(); say('시트에 저장하고 있어요');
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
    busy = false; confirmArmed = false; mode = 'done';
    var ok = !(r.mismatch && r.mismatch.length);
    $('title').textContent = ok ? dshort(r.date) + ' 기록했어요' : '일부 값이 다르게 들어갔어요';
    $('dday').textContent = ''; $('dday').className = 'dday';
    $('dateSel').classList.add('hide'); $('fillExp').classList.add('hide'); $('note').classList.remove('hide');
    $('note').textContent = ok ? '시트 ' + r.sheetRow + '행에서 다시 읽은 값이에요' : '다른 칸: ' + r.mismatch.join(', ');
    var box = $('rows'); box.textContent = '';
    D.assets.forEach(function (a, k) {
      var on = active(a, r.date);
      var row = el('div', 'row' + (on ? '' : ' off'));
      row.appendChild(el('div', 'n', a.name));
      row.appendChild(el('div', 'v', on ? fmt(r.values[k]) : '-'));
      box.appendChild(row);
    });
    $('sNet').textContent = fmt(r.net); $('sTot').textContent = fmt(r.total);
    $('sChg').textContent = chgText(r.chg); $('sChg').className = 'chg ' + cls(r.chg);
    var pair = el('div', 'pair');
    var undo = el('button', 'ghost', '되돌리기'); undo.type = 'button';
    var again = el('button', 'save', '처음으로'); again.type = 'button';
    pair.appendChild(undo); pair.appendChild(again);
    $('btns').textContent = ''; $('btns').appendChild(pair);
    say(ok ? '잘못 넣었다면 지금 되돌릴 수 있어요' : '시트를 열어 확인해 주세요', ok ? '' : 'bad');
    var ref = { respRow: r.respRow, stamp: r.stamp };
    var doUndo = function () {
      undo.disabled = true; undo.textContent = '되돌리는 중';
      call({ action: 'undo', ref: ref }).then(function (res) {
        if (res.ok) { init(res.data); say('방금 기록을 지웠어요. 시트가 저장 전으로 돌아갔어요.'); return; }
        undo.disabled = false; undo.textContent = '다시 되돌리기';
        handleFail(res, doUndo);
      });
    };
    undo.onclick = function () { withLogin(doUndo); };
    again.onclick = function () { mode = 'load'; $('title').textContent = '자산 기록'; say(''); saveButton(); load(); };
  }

  if (!cfg.API_URL || !cfg.CLIENT_ID) { say('앱 설정이 비어 있어요.', 'bad'); return; }
  startGoogle();
})();
