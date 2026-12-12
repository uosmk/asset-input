/* 자산 기록 앱 (화면 버전 11)
   - 로그인 증명(ID 토큰)은 이 화면의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 시트에서 온 글자는 모두 textContent로 넣어서, 시트 글자에 코드가 섞여도 실행되지 않아요.
   - 그래프는 서버가 시트 도표를 PNG 그림으로 보내 주고, 화면은 그림 주소 모양을 확인한 뒤에만 보여 줘요.
   - 업데이트: version.json의 번호가 이 파일의 CLIENT_VERSION보다 크면 새 파일을 받아 다시 열어요.
     새 버전을 올릴 때는 CLIENT_VERSION, version.json, index.html의 ?v= 숫자를 같이 1 올려요. */
(function () {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = ''; return; } /* 다른 사이트 안에 끼워 넣으면 그리지 않아요 */

  var CLIENT_VERSION = 11;
  var cfg = window.APP_CONFIG || {};
  var D = null, cur = null, busy = false, confirmArmed = false, mode = 'load', edited = false, updArmed = false;
  var idToken = null, tokenExp = 0, pending = null, gisReady = false;
  var charts = null, chartAt = 0, chartsBusy = false, chartsOpen = false;
  var $ = function (id) { return document.getElementById(id); };
  var WD = ['일', '월', '화', '수', '목', '금', '토'];
  var PNG = /^data:image\/png;base64,[A-Za-z0-9+/]+={0,2}$/;

  var ERR = {
    no_token: '로그인이 필요해요.',
    not_allowed: '본인 구글 계정으로 로그인해 주세요.',
    busy: '잘못된 요청이 많아 10분 동안 잠겨 있어요. 잠시 뒤 다시 열어 주세요.',
    bad_request: '앱을 닫았다 다시 열어 주세요.',
    unknown_action: '서버가 아직 이 기능을 몰라요. 잠시 뒤 다시 해 주세요.',
    write_off: '저장은 12월 16일에 켜요. 그 전엔 예전 입력 화면에서 저장해 주세요.',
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
    var next = pending; pending = null;
    if (next) { next(); } else { load(); }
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
      needLogin(retry, '다시 로그인해 주세요. 입력한 값은 그대로 있어요.');
      return;
    }
    say(failText(res), 'bad');
  }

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
    D = data; mode = 'edit'; charts = null;
    $('chartBtn').disabled = false;
    var sel = $('dateSel');
    sel.textContent = '';
    if (!D.options || !D.options.length) { $('title').textContent = '기록할 날짜가 없어요'; $('rows').textContent = ''; say('기록 시트에 다음 날짜 줄이 있는지 확인해 주세요', 'warn'); return; }
    D.options.forEach(function (o, i) { var op = el('option', '', dlabel(o.date) + (o.recorded ? ' (고치기)' : '')); op.value = String(i); sel.appendChild(op); });
    var pick = D.options.length - 1;
    D.options.forEach(function (o, i) { if (o.date === D.next) { pick = i; } });
    sel.value = String(pick);
    sel.onchange = function () { pickOption(+sel.value); };
    pickOption(pick);
  }
  function footButtons(withExp) {
    var b = el('button', 'save', '저장'); b.type = 'button'; b.id = 'save'; b.disabled = true; b.onclick = onSave;
    var box = $('btns'); box.textContent = '';
    if (!withExp) { box.appendChild(b); return; }
    var pair = el('div', 'pair');
    var exp = el('button', 'ghost', '예상값 채우기'); exp.type = 'button'; exp.onclick = fillExpected;
    pair.appendChild(exp); pair.appendChild(b); box.appendChild(pair);
  }
  function pickOption(i) {
    cur = D.options[i]; confirmArmed = false; mode = 'edit'; edited = false;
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
        confirmArmed = false; edited = true; updArmed = false; update();
      });
      inp.addEventListener('focus', function () {
        setTimeout(function () { try { inp.select(); } catch (x) {} }, 0);
        setTimeout(function () { if (document.activeElement === inp && row.scrollIntoView) { row.scrollIntoView({ block: 'nearest' }); } }, 350); /* 키보드가 올라온 뒤 그 줄이 가려지지 않게 */
      });
      inp.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); var all = inputs(); var at = all.indexOf(inp); if (at >= 0 && at < all.length - 1) { all[at + 1].focus(); } else { inp.blur(); } } });
      row.appendChild(left); row.appendChild(inp);
      box.appendChild(row);
    });
    var all = inputs();
    if (all.length) { all[all.length - 1].setAttribute('enterkeyhint', 'done'); }
    footButtons(anyExp);
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn');
    update();
  }
  function fillExpected() { inputs().forEach(function (inp) { if (inp.dataset.exp) { setVal(inp, Number(inp.dataset.exp)); } }); confirmArmed = false; edited = true; say(''); update(); }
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
    $('sTot').textContent = fmt(r.tot);
    $('sNet').textContent = fmt(r.net);
    var chg = (cur.prevNet === null || cur.prevNet === undefined) ? null : r.net - cur.prevNet;
    $('sChg').textContent = chg === null ? '' : chgText(chg); $('sChg').className = 'chg ' + cls(chg);
    var b = $('save');
    b.disabled = busy || r.missing > 0 || r.live === 0;
    b.classList.toggle('warn', confirmArmed && !busy);
    b.textContent = busy ? '저장하는 중' : confirmArmed ? '맞아요, 저장' : (cur.recorded ? dshort(cur.date) + ' 고치기' : dshort(cur.date) + ' 저장');
    if (!busy && !confirmArmed && r.missing && $('msg').className.indexOf('bad') < 0) { say('빈 칸이 ' + r.missing + '개 있어요'); }
    else if (!busy && !confirmArmed && !r.missing && $('msg').textContent.indexOf('빈 칸') === 0) { say(''); }
  }

  function onSave() {
    if (busy || !cur) { return; }
    var r = scan();
    if (r.missing || !r.live) { update(); return; }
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
      busy = true; confirmArmed = false; update(); say('');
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
    $('dday').textContent = ok ? dshort(r.date) + ', 시트 ' + r.sheetRow + '행' : '다르게 들어간 칸: ' + r.mismatch.join(', '); $('dday').className = ok ? 'dday' : 'dday edit';
    var box = $('rows'); box.textContent = '';
    D.assets.forEach(function (a, k) {
      if (!active(a, r.date)) { return; }
      var row = el('div', 'row');
      row.appendChild(el('div', 'n', a.name));
      row.appendChild(el('div', 'v', fmt(r.values[k])));
      box.appendChild(row);
    });
    $('sNet').textContent = fmt(r.net); $('sTot').textContent = fmt(r.total);
    $('sChg').textContent = chgText(r.chg); $('sChg').className = 'chg ' + cls(r.chg);
    var pair = el('div', 'pair');
    var undo = el('button', 'ghost', '되돌리기'); undo.type = 'button';
    var again = el('button', 'save', '처음으로'); again.type = 'button';
    pair.appendChild(undo); pair.appendChild(again);
    $('btns').textContent = ''; $('btns').appendChild(pair);
    say(ok ? '지금은 되돌릴 수 있어요' : '시트를 열어 확인해 주세요', ok ? '' : 'bad');
    var ref = { respRow: r.respRow, stamp: r.stamp };
    var doUndo = function () {
      undo.disabled = true; undo.textContent = '되돌리는 중';
      call({ action: 'undo', ref: ref }).then(function (res) {
        if (res.ok) { init(res.data); say('방금 기록을 지웠어요'); return; }
        undo.disabled = false; undo.textContent = '다시 되돌리기';
        handleFail(res, doUndo);
      });
    };
    undo.onclick = function () { withLogin(doUndo); };
    again.onclick = function () { mode = 'load'; $('title').textContent = '자산 기록'; say(''); footButtons(false); load(); };
  }

  /* ---------- 그래프 ---------- */
  function stageNote(t) { var s = $('stage'); s.textContent = ''; s.appendChild(el('p', 'note', t)); }
  function openCharts() {
    if (!D || chartsOpen) { return; }
    chartsOpen = true;
    $('charts').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ charts: 1 }, ''); } catch (x) {} /* 폰 뒤로 가기로 닫히게 */
    $('chartClose').focus();
    if (charts) { showChart(chartAt); return; }
    loadCharts();
  }
  function closeCharts(fromBack) {
    if (!chartsOpen) { return; }
    chartsOpen = false;
    $('charts').classList.add('hide'); $('app').removeAttribute('aria-hidden');
    if (!fromBack) { try { if (history.state && history.state.charts) { history.back(); } } catch (x) {} }
    $('chartBtn').focus();
  }
  function loadCharts() {
    if (chartsBusy) { return; }
    $('chips').textContent = '';
    stageNote('불러오는 중');
    if (!tokenFresh()) { closeCharts(); withLogin(openCharts); return; }
    chartsBusy = true;
    call({ action: 'charts' }).then(function (res) {
      chartsBusy = false;
      if (res.ok && res.data && Array.isArray(res.data.charts)) {
        var list = res.data.charts.filter(function (c) { return c && typeof c.title === 'string' && typeof c.img === 'string' && PNG.test(c.img); });
        if (!list.length) { stageNote('보여 줄 도표가 없어요'); return; }
        charts = list; chartAt = 0;
        renderChips(); showChart(0);
        return;
      }
      if (res.error === 'not_allowed' || res.error === 'no_token') { closeCharts(); handleFail(res, openCharts); return; }
      stageNote(failText(res));
    });
  }
  function renderChips() {
    var box = $('chips'); box.textContent = '';
    charts.forEach(function (c, i) {
      var b = el('button', 'chip', c.title); b.type = 'button'; b.setAttribute('role', 'tab');
      b.onclick = function () { showChart(i); };
      box.appendChild(b);
    });
  }
  function showChart(i) {
    if (!charts || !charts.length) { return; }
    chartAt = (i + charts.length) % charts.length;
    Array.prototype.forEach.call($('chips').children, function (b, k) { b.setAttribute('aria-selected', k === chartAt ? 'true' : 'false'); });
    var s = $('stage'); s.textContent = '';
    var img = new Image(); img.alt = charts[chartAt].title; img.decoding = 'async'; img.src = charts[chartAt].img;
    s.appendChild(img);
  }
  (function swipe() { /* 그래프를 옆으로 밀어서 다음·이전 도표 */
    var x0 = null, y0 = null;
    $('stage').addEventListener('touchstart', function (e) { if (e.touches.length === 1) { x0 = e.touches[0].clientX; y0 = e.touches[0].clientY; } }, { passive: true });
    $('stage').addEventListener('touchend', function (e) {
      if (x0 === null || !e.changedTouches.length) { return; }
      var dx = e.changedTouches[0].clientX - x0, dy = e.changedTouches[0].clientY - y0; x0 = null;
      if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.5) { showChart(chartAt + (dx < 0 ? 1 : -1)); }
    }, { passive: true });
  })();
  $('chartBtn').onclick = openCharts;
  $('chartClose').onclick = function () { closeCharts(false); };
  window.addEventListener('popstate', function () { if (chartsOpen) { closeCharts(true); } });
  document.addEventListener('keydown', function (e) {
    if (!chartsOpen) { return; }
    if (e.key === 'Escape') { closeCharts(false); }
    else if (e.key === 'ArrowRight') { showChart(chartAt + 1); }
    else if (e.key === 'ArrowLeft') { showChart(chartAt - 1); }
  });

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
    if (edited && mode === 'edit' && !updArmed) { updArmed = true; say('입력한 값이 지워져요. 한 번 더 누르면 업데이트해요', 'warn'); return; }
    updArmed = false;
    say('새 버전을 확인하는 중');
    latest().then(function (j) {
      if (!j) { say('확인하지 못했어요. 인터넷 연결을 확인해 주세요', 'bad'); return; }
      if (j.version <= CLIENT_VERSION) { $('updBtn').classList.remove('new'); say('최신 버전이에요 (' + versions() + ')'); return; }
      say('버전 ' + j.version + '으로 바꾸는 중');
      var v = '?v=' + j.version;
      Promise.all(['./', 'index.html', 'app.js' + v, 'app.css' + v, 'config.js' + v].map(function (u) {
        return fetch(u, { cache: 'reload', credentials: 'omit' }).catch(function () { return null; });
      })).then(function () { location.reload(); });
    });
  };
  latest().then(function (j) { if (j && j.version > CLIENT_VERSION) { $('updBtn').classList.add('new'); $('updBtn').setAttribute('aria-label', '업데이트 (새 버전 있음)'); } });

  if (!cfg.API_URL || !cfg.CLIENT_ID) { say('앱 설정이 비어 있어요.', 'bad'); return; }
  startGoogle();
})();
