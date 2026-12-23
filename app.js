/* 자산 기록 앱 (화면 버전 40)
   - 화면 40: 닫기·알림·줄 높이·금액 표기·말을 한 규칙으로. 알림이 떠도 버튼이 움직이지 않아요
   - 화면 39: 맡긴 기록을 말없이 지우지 않기, 이어서 넣기, 답 기다리는 시간 끝내기와 저장 확인, 오래 열어 두면 다시 읽기,
     한 달이 안 되는 기록의 넣은 돈 묻기, 손맛 값 한 곳에 모으기. 시험은 tests/에 있어요.
   - 화면 41: 넣은 돈과 시세·이자를 자산마다 가르는 셈법(FLOW·splitA), 저장 뒤 한눈에, 마치는 길 하나, 아래에서 올라오는 창, 메뉴 두 쪽, 많은 자산 두 칸.
   - 화면 22: 날짜 전에 저장해도 바로 확정 기록(서버 17 '앱 저장' 표시), 지난 기록 모두 앱에서 고치기
     (해 탭 + 3칸 날짜판, 앱 줄 전에 끝난 자산도 그 날짜면 단계로, 원래 비어 있던 칸은 비워 둬도 돼요).
   - 화면 21: 한 자산씩 넣는 입력(이전·지금 저장·다음), 앱 안 날짜 고르기, 같은 날짜 다시 저장은 덮어쓰기,
     저장하면 그래프도 바로 새 값으로(아직 날짜가 안 된 저장은 '예정'), 잠금 끄기, 열 때 서버를 한 번만 불러요.
   - 로그인 증명(ID 토큰)은 이 화면의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 로그인 유지(화면 17~): 구글 로그인 뒤 6자리 비밀번호를 정하면 90일 동안 비밀번호·지문으로 열어요(lock.js). 쓸 때마다 서버가 다시 90일로 늘려요(서버 19~).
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

  var CLIENT_VERSION = 41;
  var cfg = window.APP_CONFIG || {};
  var D = null, cur = null, busy = false, confirmArmed = false, earlyArmed = false, mode = 'load', edited = false, updArmed = false;
  var fillBack = null, wantDate = null;
  var idToken = null, tokenExp = 0, pending = null, gisReady = false;
  var LK = window.LockKit || null;
  var S = LK ? LK.read() : null;            /* 이 기기의 로그인 유지 기록(열쇠·만료·지문 등록) */
  var proof = null, proofKind = 'pin';      /* 잠금을 푼 뒤 메모리에만 두는 증명 */
  /* 잠금 끄기(화면 21~): 메뉴에서 끄면 이 기기는 비밀번호를 묻지 않고 구글 로그인으로만 열어요. 고른 것만 이 기기에 기억해요. */
  var LOCK_OFF_KEY = 'asset.lockOff';
  function lockOffRead() { try { return localStorage.getItem(LOCK_OFF_KEY) === '1'; } catch (x) { return false; } }
  function lockOffWrite(on) { try { if (on) { localStorage.setItem(LOCK_OFF_KEY, '1'); } else { localStorage.removeItem(LOCK_OFF_KEY); } } catch (x) { /* 저장소를 못 쓰면 이번만 */ } }
  /* 22.11 잠금 없이 로그인 유지: 잠금을 꺼도 구글 로그인은 풀리지 않아요. 사람이 누르는 비밀번호 대신, 이 폰이 만든 긴 무작위 열쇠(S.key)로 서버에 확인받아요.
     S.kk = 서버의 어느 칸에 맞춰 보는 열쇠인지('pin'|'bio'), S.np = 사람이 정한 비밀번호가 없는 기록. 비밀번호나 비밀번호 증명은 저장하지 않아요 */
  function freeS() { return !!(S && typeof S.key === 'string' && /^[A-Za-z0-9_-]{43}$/.test(S.key)); }
  function useKey() { if (!freeS()) { return false; } proof = S.key; proofKind = S.kk === 'pin' ? 'pin' : 'bio'; return true; }
  function askPersist() { try { if (navigator.storage && navigator.storage.persist) { navigator.storage.persist().catch(function () {}); } } catch (x) { /* 없으면 그대로 */ } } /* 폰이 저장 공간을 비울 때 로그인 기록이 지워지지 않게 부탁해요 */
  var keepN = 0;
  function keepOpen(next) { /* 구글로 로그인한 직후: 비밀번호 없이 로그인 유지를 만들어요. 못 만들면 이번만 그냥 열어요 */
    if (S || keepN >= 2 || !LK || !tokenFresh() || !(window.crypto && crypto.subtle)) { next(); return; }
    keepN++; /* 서버가 열쇠를 자꾸 거절하면 되풀이하지 않고 구글 로그인만으로 열어요 */
    var sid = LK.newSid(), key = LK.newSid();
    call({ action: 'session', newSid: sid, newPin: key }, 'google').then(function (res) {
      if (res.ok && res.data && typeof res.data.exp === 'number') {
        S = { v: 1, sid: sid, exp: res.data.exp, bio: null, key: key, kk: 'pin', np: 1 };
        if (LK.write(S)) { useKey(); askPersist(); } else { S = null; call({ action: 'logout', sid: sid }, 'bare'); }
      } else if (res.error === 'not_allowed') { handleFail(res, next); return; }
      next();
    });
  }
  var setupSkip = !S && lockOffRead(), lastTouch = Date.now(), hiddenAt = 0;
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
    network: '인터넷 연결을 확인하고 다시 눌러 주세요.',
    late: '서버 답이 늦어요. 다시 눌러 주세요.'
  };

  /* 화면 30 금액 가리기: 금액 글자를 만드는 곳(fmt·signed·kr·short)에서 한꺼번에 가려요. 넣는 중인 화면은 보여야 해서 빼요. 이 폰에만 기억 */
  var hideOn = false; try { hideOn = localStorage.getItem('asset.hide') === '1'; } catch (x) { /* 저장소를 못 쓰면 이번만 */ }
  /* 화면 33: 점 대신 점선. 숫자가 있던 자리를 같은 글씨 크기로 채워요. 길이는 금액과 상관없이 늘 같아서 자릿수도 안 보여요 */
  var DASH = '–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–', DASH_S = '–\u00a0–\u00a0–\u00a0–';
  function hid() { return hideOn && (mode !== 'edit' || chartsOpen); }
  function fmt(n) { if (hid() && typeof n === 'number') { return DASH; } return (n === null || n === undefined || isNaN(n)) ? '-' : Math.round(n).toLocaleString('ko-KR'); }
  function signed(n) { if (hid() && n) { return DASH; } return (n === null || n === undefined || isNaN(n)) ? '' : (n > 0 ? '+' : n < 0 ? '−' : '±') + Math.abs(Math.round(n)).toLocaleString('ko-KR'); }
  function chgText(n) { return n === 0 ? '변화 없음' : signed(n); }
  function cls(n) { return n > 0 ? 'up' : n < 0 ? 'down' : ''; }
  /* ---------- 화면 37 원 ↔ 달러로 보기 ----------
     자료(D·trend)와 입력·저장은 언제나 원 그대로예요. 달러는 '보기 전용' 글자를 만들 때만 나눠요.
     그래서 입력·확인·목표·만기 화면은 fmt·signed(원)를, 홈화면은 hF·hS·hC를, 그래프·올해 돌아보기는 v로 시작하는 것을 써요.
     환율은 하루 한 번 받은 값 하나로 모든 날짜를 바꿔요(유럽중앙은행 기준). 금액·날짜는 밖으로 보내지 않아요 */
  var FX = { r: 0, d: '', t: 0 }, curUsd = false, fxBusy = false;
  function fxOk(q) { return !!q && typeof q.r === 'number' && q.r > 300 && q.r < 10000 && /^\d{4}-\d{2}-\d{2}$/.test(q.d); }
  (function () { try { var q = JSON.parse(localStorage.getItem('asset.fx') || 'null'); if (fxOk(q)) { FX = { r: q.r, d: q.d, t: Number(q.t) || 0 }; } curUsd = localStorage.getItem('asset.cur') === 'usd'; } catch (e) { /* 원으로 */ } })();
  function usd() { return curUsd && FX.r > 0; }
  function dol(n) { return '$' + Math.round(Math.abs(n) / FX.r).toLocaleString('en-US'); }
  function bad(n) { return n === null || n === undefined || isNaN(n); }
  function vF(n) { return !usd() || hid() || bad(n) ? fmt(n) : (Math.round(n / FX.r) < 0 ? '−' : '') + dol(n); }
  function vS(n) { if (!usd() || hid() || bad(n)) { return signed(n); } var q = Math.round(n / FX.r); return (q > 0 ? '+' : q < 0 ? '−' : '±') + dol(n); }
  function vC(n) { return n === 0 ? '변화 없음' : vS(n); }
  function vH(n) { if (!usd() || hid() || bad(n) || !isFinite(n)) { return short(n); } var a = Math.abs(n) / FX.r; return a >= 999999.5 ? (n < 0 ? '−' : '') + '$' + (Math.round(a / 1e4) / 100).toLocaleString('en-US') + 'M' : vF(n); }
  function vSH(n) { return !usd() || hid() ? sshort(n) : (Math.round(n / FX.r) > 0 ? '+' : '') + vH(n); }
  function vAx(n) { if (!usd() || hid()) { return short(n); } var a = Math.abs(n) / FX.r, g = n < 0 ? '−$' : '$', k = function (x) { return (Math.round(x * 10) / 10).toLocaleString('en-US'); }; return a < 0.5 ? '0' : a >= 1e6 ? g + k(a / 1e6) + 'M' : a >= 1e3 ? g + k(a / 1e3) + 'K' : g + Math.round(a); }
  function vU() { return usd() ? '' : '원'; }
  function hF(n) { return mode === 'home' ? vF(n) : fmt(n); } function hS(n) { return mode === 'home' ? vS(n) : signed(n); } function hSH(n) { return mode === 'home' ? vSH(n) : sshort(n); } function hC(n) { return mode === 'home' ? vC(n) : chgText(n); }
  function fxGet(done) { /* 12시간 안에 받은 환율이 있으면 그대로. 못 받으면 지난번 환율이라도 */
    if (FX.r > 0 && Math.abs(Date.now() - FX.t) < 432e5) { done(true); return; } if (fxBusy) { return; } fxBusy = true;
    var fin = false, end = function (ok) { if (fin) { return; } fin = true; fxBusy = false; done(ok || FX.r > 0); };
    setTimeout(function () { end(false); }, 8000);
    try {
      fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW', { credentials: 'omit', referrerPolicy: 'no-referrer' }).then(function (x) { return x.json(); }).then(function (j) {
        var q = { r: j && j.rates ? Number(j.rates.KRW) : 0, d: j ? String(j.date) : '', t: Date.now() }; if (fin) { return; } if (fxOk(q)) { FX = q; prefSet('asset.fx', JSON.stringify(q)); end(true); } else { end(false); }
      }).catch(function () { end(false); });
    } catch (e) { end(false); }
  }
  /* A1 한글로 읽기: 3120000 → '312만 원', 123456789 → '1억 2,345만 6,789원' */
  function kr(n) {
    if (n === null || n === undefined || isNaN(n)) { return ''; }
    if (hid()) { return DASH; }
    var v = Math.round(Math.abs(n)), e = Math.floor(v / 1e8), m = Math.floor((v % 1e8) / 1e4), r = v % 1e4, p = [];
    if (!v) { return '0원'; }
    if (e) { p.push(e.toLocaleString('ko-KR') + '억'); }
    if (m) { p.push(m.toLocaleString('ko-KR') + '만'); }
    if (r) { p.push(r.toLocaleString('ko-KR')); }
    return (n < 0 ? '−' : '') + p.join(' ') + (r ? '원' : ' 원');
  }
  function parts(s) { var p = s.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function dlabel(s) { var p = parts(s); var w = new Date(Date.UTC(p.y, p.m - 1, p.d)).getUTCDay(); return p.m + '월 ' + p.d + '일 ' + WD[w] + '요일'; }
  function dhead(s) { return dlabel(s).replace('요일', ''); } /* 22.10: 맨 위는 '12월 16일 수'로 짧게(옆에 '홈화면' 자리) */
  function dshort(s) { var p = parts(s); return p.m + '월 ' + p.d + '일'; }
  function daysBetween(a, b) { var x = parts(a), y = parts(b); return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 86400000); }
  function monthsBetween(a, b) { var x = parts(a), y = parts(b); var m = (y.y - x.y) * 12 + (y.m - x.m); if (y.d < x.d && y.d !== new Date(Date.UTC(y.y, y.m, 0)).getUTCDate()) { m -= 1; } return Math.max(0, m); } /* 화면 39: 1월 31일 → 2월 28일처럼 말일이면 한 달로 */
  function active(a, d) { return a.start !== '' && d >= a.start && (a.end === '' || d <= a.end); }
  /* A4: 만기(끝나는 날)까지 남은 날. 오늘부터 30일 안이면 0~30, 아니면 -1. 입력 단계·확인 줄·날짜판이 같은 값을 써요 */
  function soonDays(a) { if (!a || !a.end || !D || !D.today || !YMD.test(a.end)) { return -1; } var g = daysBetween(D.today, a.end); return g >= 0 && g <= 30 ? g : -1; }
  function selfPart(a, v, d) { var r = (a.ratioDate && d >= a.ratioDate) ? a.ratio2 : a.ratio; if (v < 0) { return v * r; } return Math.max(0, v - a.excl) * r; }
  function readVal(el) { var t = el.value.replace(/[^0-9]/g, '').replace(/^0+(?=\d)/, '').slice(0, 13); return t === '' ? null : Number(t); }
  function setVal(el, n) { el.value = (n === null || n === undefined) ? '' : Math.round(n).toLocaleString('ko-KR'); }
  function say(t, kind) { var m = $('msg'), was = m.textContent; m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; if (stage === 'step' && !was !== !t) { fitScreen(); } } /* 22.9.3: 알림 한 줄이 생기거나 사라지면 숫자판이 가려지지 않게 다시 맞춰요 */
  function firstOf(a, b, c) { return (a !== undefined && a !== null) ? a : (b !== undefined && b !== null) ? b : c; }
  function el(tag, className, text) { var e = document.createElement(tag); if (className) { e.className = className; } if (text !== undefined) { e.textContent = text; } return e; }
  /* ---------- 작은 도구 (화면 22.4~) ----------
     - pref: 이 기기에만 기억하는 화면 설정(금액은 담지 않아요). 진동·글씨 크기·그래프 기간·구성 보기 방식 같은 것만.
     - buzz: 저장·탭 바꾸기·오류 때 아주 짧게 진동(폰이 지원하고, 메뉴에서 끄지 않았을 때만).
     - rollText: 숫자가 바뀔 때 앞 숫자에서 새 숫자까지 촤르륵 굴러가요. 움직임 줄이기 설정이면 바로 바꿔요. */
  function pref(k, d) { try { var v = localStorage.getItem(k); return v === null ? d : v; } catch (x) { return d; } }
  function prefSet(k, v) { try { if (v === null) { localStorage.removeItem(k); } else { localStorage.setItem(k, v); } } catch (x) { /* 저장소를 못 쓰면 이번만 */ } }
  function calm() { try { return !!(window.matchMedia && window.matchMedia('(prefers-reduced-motion: reduce)').matches); } catch (x) { return false; } }
  function canBuzz() { try { return typeof navigator.vibrate === 'function'; } catch (x) { return false; } }
  function buzz(p) { if (!canBuzz() || pref('asset.buzz', 'on') !== 'on') { return; } try { navigator.vibrate(p); } catch (x) { /* 못 하면 조용히 */ } }
  var ROLL = /^([+−±]?)(\d{1,3}(?:,\d{3})*)$/;
  function rollNum(t) { var m = ROLL.exec(t || ''); if (!m) { return null; } var n = Number(m[2].replace(/,/g, '')); return { sign: m[1], n: m[1] === '−' ? -n : n }; }
  function stopRoll(node) { if (node && node.__roll) { node.__roll.stop = true; if (node.__roll.live) { node.__roll.live.removeAttribute('aria-busy'); } node.__roll = null; } }
  function rollText(node, to, ms, from0) {
    if (!node) { return; }
    stopRoll(node);
    var a = rollNum(node.textContent), b = rollNum(to);
    if (!a && from0 && b) { a = { sign: b.sign, n: 0 }; }
    if (!a || !b || a.n === b.n || calm() || document.hidden || typeof requestAnimationFrame !== 'function') { node.textContent = to; return; }
    var job = { stop: false }, t0 = 0, dur = ms || 520, live = node.closest ? node.closest('[aria-live]') : null;
    job.live = live; node.__roll = job; if (live) { live.setAttribute('aria-busy', 'true'); }
    var put = function (v) { node.textContent = b.sign ? signed(v) : fmt(v); };
    var step = function (t) {
      if (job.stop) { return; }
      if (!t0) { t0 = t; }
      var q = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - q, 3);
      if (q >= 1) { node.textContent = to; node.__roll = null; if (live) { live.removeAttribute('aria-busy'); } return; }
      put(a.n + (b.n - a.n) * e);
      requestAnimationFrame(step);
    };
    put(a.n); requestAnimationFrame(step);
  }
  /* 20 인터넷 없을 때 입력: 저장이 인터넷 문제로 안 되면 '폰에 맡기기'. 앱 잠금이 켜져 있고 풀린 때만 맡겨요.
     - 금액은 이 폰 안(IndexedDB)에 AES-GCM 256으로 암호를 걸어 둬요. 암호 키는 밖으로 꺼낼 수 없는 키라 이 앱 안에서만 풀려요.
     - 몇 개 맡겼는지(숫자만)는 기기 저장에 남겨 메뉴·시작할 때 써요. 금액·날짜는 거기에 안 남겨요.
     - 지우는 때(화면 39): 다 올렸을 때, 메뉴에서 지울 때, 로그아웃·잠금 끄기(먼저 한 번 물어요). 오래 안 열었거나, 로그인 유지가 끝났거나,
       읽지 못했을 때는 지우지 않아요. 시트에 없는 단 하나의 기록일 수 있어서예요. */
  var Q = (function () {
    var NAME = (window.__pvIsolated ? 'pv22:' : '') + 'asset-q', MAX = 5;
    function ok() { try { return !!(window.indexedDB && window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder); } catch (x) { return false; } }
    function open() {
      return new Promise(function (res, rej) {
        var r = indexedDB.open(NAME, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error || new Error('idb')); };
        r.onblocked = function () { rej(new Error('blocked')); };
      });
    }
    function use(fn) { return open().then(function (d) { return Promise.resolve().then(function () { return fn(d); }).then(function (v) { d.close(); return v; }, function (e) { d.close(); throw e; }); }); }
    function tx(d, mode, fn) {
      return new Promise(function (res, rej) {
        var t = d.transaction('kv', mode), rq = fn(t.objectStore('kv'));
        t.oncomplete = function () { res(rq ? rq.result : undefined); };
        t.onerror = t.onabort = function () { rej(t.error || new Error('idb')); };
      });
    }
    function get(d, k) { return tx(d, 'readonly', function (st) { return st.get(k); }); }
    function keyOf(d) {
      return get(d, 'key').then(function (k) {
        if (k) { return k; }
        return crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) {
          return tx(d, 'readwrite', function (st) { st.put(nk, 'key'); }).then(function () { return nk; });
        });
      });
    }
    function valid(e) { return !!e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !!e.values && typeof e.values === 'object' && !!e.base && typeof e.base === 'object'; }
    function readAll(d) {
      return Promise.all([get(d, 'box'), get(d, 'key')]).then(function (r) {
        var b = r[0], k = r[1];
        if (!b) { return []; } if (!k) { throw new Error('unread'); }
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b.iv }, k, b.ct).then(function (pt) {
          var a = JSON.parse(new TextDecoder().decode(pt)); return Array.isArray(a) ? a.filter(valid) : [];
        });
      });
    }
    function writeAll(d, list) {
      if (!list.length) { return tx(d, 'readwrite', function (st) { st.delete('box'); }); }
      return keyOf(d).then(function (k) {
        var iv = crypto.getRandomValues(new Uint8Array(12));
        return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(list))).then(function (ct) {
          return tx(d, 'readwrite', function (st) { st.put({ iv: iv, ct: ct }, 'box'); });
        });
      });
    }
    function count() { var n = parseInt(pref('asset.qn', '0'), 10); return n > 0 ? n : 0; }
    function setN(n) { prefSet('asset.qn', n > 0 ? String(n) : null); }
    function wipe() {
      setN(0);
      if (!ok()) { return Promise.resolve(); }
      return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(NAME); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (x) { res(); } });
    }
    function edit(fn) { /* 읽고 → 바꾸고 → 다시 써요. 읽지 못하면 아무것도 바꾸지 않고 그대로 둬요 */
      return use(function (d) {
        return readAll(d).then(function (list) {
          var out = fn(list.slice());
          return writeAll(d, out).then(function () { setN(out.length); return out; });
        });
      });
    }
    return {
      ok: ok, count: count, wipe: wipe, none: function () { setN(0); },
      can: function () { return ok() && !!S && !!proof && !lockOffRead(); }, /* 잠금을 꺼 둔 폰에는 맡기지 않아요 */
      add: function (entry) {
        return edit(function (list) {
          list = list.filter(function (e) { return e.date !== entry.date; }); /* 같은 날짜는 새 값으로 바꿔요 */
          if (list.length >= MAX) { throw new Error('full'); }
          list.push(entry); list.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); return list;
        }).then(function (l) { return l.length; });
      },
      list: function () { if (!count() || !ok()) { return Promise.resolve([]); } return use(readAll); },
      drop: function (date) { if (!count()) { return Promise.resolve(0); } return edit(function (list) { return list.filter(function (e) { return e.date !== date; }); }).then(function (l) { if (!l.length) { wipe(); } return l.length; }, function () { return 0; }); }
    };
  })();
  prefSet('asset.seen', null); /* 화면 39: '14일 넘게 안 열면 지우기'를 없앴어요(한 달에 한 번 쓰는 앱이라 맡긴 기록이 말없이 사라졌어요) */

  /* 화면 39 이어서 넣기: 넣던 값을 날짜마다 하나씩 폰에 암호로 둬요(맡긴 기록과 같은 AES-GCM, 꺼낼 수 없는 키, 따로 칸).
     - 두는 것: 바꾼 자산의 금액, 메모, 만기 옮기기 장부, 보던 자산. 비트코인 수량은 두지 않아요.
     - 지우는 때: 그 날짜를 저장하거나 맡겼을 때, '처음부터', 메뉴에서 지울 때, 직접 로그아웃할 때.
     - DR = 메모리에 풀어 둔 것(잠금을 푼 뒤에만 읽어요) */
  var DR = Object.create(null);
  var DRAFT = (function () {
    var NAME = (window.__pvIsolated ? 'pv22:' : '') + 'asset-draft', MAX = 5, tm = 0, line = Promise.resolve(), sig = '', ready = null;
    function ok() { return Q.ok() && !!S && !!proof; } /* 지난번 값(CACHE)을 두는 조건과 같아요 */
    function open() { return new Promise(function (res, rej) { var r = indexedDB.open(NAME, 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { res(r.result); }; r.onerror = r.onblocked = function () { rej(new Error('idb')); }; }); }
    function run(mode, fn) { return open().then(function (d) { return new Promise(function (res, rej) { var t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = function () { d.close(); res(q ? q.result : undefined); }; t.onerror = t.onabort = function () { d.close(); rej(t.error || new Error('idb')); }; }); }); }
    function valid(e) { return !!e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !!e.v && typeof e.v === 'object'; }
    function put() {
      line = line.then(function () { return ok() ? load() : null; }).then(function () { return ready; }).then(function () { /* 폰에 있던 것을 먼저 읽고 합쳐요(다른 날짜에 넣던 값을 덮지 않게) */
        if (!ok()) { return; }
        var list = Object.keys(DR).map(function (k) { return DR[k]; }).sort(function (a, b) { return b.at - a.at; }).slice(0, MAX), text = JSON.stringify(list);
        prefSet('asset.dn', list.length ? String(list.length) : null);
        if (!list.length) { return run('readwrite', function (st) { st.delete('box'); }); }
        return run('readonly', function (st) { return st.get('key'); }).then(function (k) {
          return k || crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) { return run('readwrite', function (st) { st.put(nk, 'key'); }).then(function () { return nk; }); });
        }).then(function (k) {
          var iv = crypto.getRandomValues(new Uint8Array(12));
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text)).then(function (ct) { return run('readwrite', function (st) { st.put({ iv: iv, ct: ct }, 'box'); }); });
        });
      }).catch(function () { /* 못 두면 이번 화면에만 있어요 */ });
      return line;
    }
    function load() { /* 처음 한 번만. 늦거나 못 읽어도 앱은 그대로 열려요 */
      if (!ok()) { return Promise.resolve(); } if (ready) { return ready; }
      if (!(parseInt(pref('asset.dn', '0'), 10) > 0)) { ready = Promise.resolve(); return ready; }
      var get = Promise.all([run('readonly', function (st) { return st.get('box'); }), run('readonly', function (st) { return st.get('key'); })]).then(function (r) {
        if (!r[0] || !r[1]) { return; }
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: r[0].iv }, r[1], r[0].ct).then(function (pt) { JSON.parse(new TextDecoder().decode(pt)).filter(valid).forEach(function (e) { if (!DR[e.date]) { DR[e.date] = e; } }); });
      }).catch(function () {});
      ready = get; return Promise.race([get, new Promise(function (res) { setTimeout(res, 1500); })]);
    }
    function snap() { /* 지금 화면 → DR. 바뀐 게 있을 때만 true */
      if (mode !== 'edit' || !cur || !steps.length) { return false; }
      var d = cur.date;
      if (!edited || !(steps.some(function (x) { return x.touched; }) || memoChanged() || Object.keys(matDone).length)) { if (!DR[d]) { return false; } delete DR[d]; return true; }
      var mv = {}; steps.forEach(function (x) { if (x.mv) { mv[x.a.name] = { m: x.mv, h: x.hist, o: x.okV }; } });
      var e = { date: d, v: touchedMap(), memo: memoChanged() ? cur.memoNew : null, mat: matDone, mm: matMemo, mv: mv, on: stage === 'step' && steps[at] && !viaList ? steps[at].a.name : '', base: baseOf(cur), rec: !!cur.recorded };
      var g = JSON.stringify(e); if (DR[d] && sig === g) { return false; } sig = g; e.at = Date.now(); DR[d] = JSON.parse(JSON.stringify(e)); return true;
    }
    function flush() { clearTimeout(tm); tm = 0; return snap() ? put() : line; }
    return {
      can: ok, load: load, flush: flush,
      soon: function () { if (!tm && ok()) { tm = setTimeout(flush, 300); } },
      drop: function (d) { clearTimeout(tm); tm = 0; if (!DR[d]) { return; } delete DR[d]; put(); }, /* DR은 늘 읽은 뒤의 모습이라 지운 날짜가 되살아나지 않아요 */
      wipe: function () {
        clearTimeout(tm); tm = 0; DR = Object.create(null); sig = ''; prefSet('asset.dn', null);
        line = line.then(function () { return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(NAME); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (x) { res(); } }); }); return line;
      },
      lock: function () { DR = Object.create(null); ready = null; sig = ''; }
    };
  })();
  document.addEventListener('visibilitychange', function () { if (document.hidden) { DRAFT.flush(); } });
  window.addEventListener('pagehide', function () { DRAFT.flush(); });
  /* 화면 41 넣은 돈 장부: 날짜 → 자산 이름 → 그사이 넣은(뺀) 돈. 비트코인을 더 산 달에 산 돈과 오른 돈을 갈라요.
     서버엔 아직 자리가 없어 이 폰에만, 임시 저장과 똑같이 암호화해서 둬요(앱 잠금이 켜져 있을 때만) */
  var FL = Object.create(null);
  var FLOW = (function () {
    var NAME = (window.__pvIsolated ? 'pv22:' : '') + 'asset-flow', MAX = 80, line = Promise.resolve(), ready = null;
    function ok() { return Q.ok() && !!S && !!proof; }
    function run(mode, fn) {
      return new Promise(function (res, rej) { var r = indexedDB.open(NAME, 1); r.onupgradeneeded = function () { r.result.createObjectStore('kv'); }; r.onsuccess = function () { res(r.result); }; r.onerror = r.onblocked = function () { rej(new Error('idb')); }; }).then(function (d) {
        return new Promise(function (res, rej) { var t = d.transaction('kv', mode), q = fn(t.objectStore('kv')); t.oncomplete = function () { d.close(); res(q ? q.result : undefined); }; t.onerror = t.onabort = function () { d.close(); rej(t.error || new Error('idb')); }; });
      });
    }
    function clean(o) { /* 날짜와 정수만. 이상한 값은 버려요 */
      var r = Object.create(null); if (!o || typeof o !== 'object') { return r; }
      Object.keys(o).filter(function (d) { return YMD.test(d) && o[d] && typeof o[d] === 'object'; }).sort().slice(-MAX).forEach(function (d) {
        var m = Object.create(null), n = 0; Object.keys(o[d]).forEach(function (k) { var v = o[d][k]; if (typeof v === 'number' && Math.floor(v) === v && Math.abs(v) < 1e13) { m[k] = v; n++; } }); if (n) { r[d] = m; }
      }); return r;
    }
    function load() {
      if (!ok()) { return Promise.resolve(); } if (ready) { return ready; }
      if (pref('asset.fn', '') !== '1') { ready = Promise.resolve(); return ready; }
      var get = Promise.all([run('readonly', function (st) { return st.get('box'); }), run('readonly', function (st) { return st.get('key'); })]).then(function (r) {
        if (!r[0] || !r[1]) { return; }
        return crypto.subtle.decrypt({ name: 'AES-GCM', iv: r[0].iv }, r[1], r[0].ct).then(function (pt) {
          var o = clean(JSON.parse(new TextDecoder().decode(pt))); Object.keys(o).forEach(function (d) { if (!FL[d]) { FL[d] = o[d]; } });
        });
      }).catch(function () {});
      ready = get; return Promise.race([get, new Promise(function (res) { setTimeout(res, 1500); })]);
    }
    function put() {
      line = line.then(function () { return ok() ? load() : null; }).then(function () { return ready; }).then(function () {
        if (!ok()) { return; }
        var o = clean(FL), n = Object.keys(o).length, text = JSON.stringify(o); prefSet('asset.fn', n ? '1' : null);
        if (!n) { return run('readwrite', function (st) { st.delete('box'); }); }
        return run('readonly', function (st) { return st.get('key'); }).then(function (k) {
          return k || crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) { return run('readwrite', function (st) { st.put(nk, 'key'); }).then(function () { return nk; }); });
        }).then(function (k) {
          var iv = crypto.getRandomValues(new Uint8Array(12));
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(text)).then(function (ct) { return run('readwrite', function (st) { st.put({ iv: iv, ct: ct }, 'box'); }); });
        });
      }).catch(function () { /* 못 두면 앱이 떠 있는 동안만 */ });
      return line;
    }
    return {
      can: ok, load: load,
      set: function (date, name, v) { /* v가 null이면 지워요(다시 저절로 셈) */
        if (v === null) { if (FL[date]) { delete FL[date][name]; if (!Object.keys(FL[date]).length) { delete FL[date]; } } }
        else { if (!FL[date]) { FL[date] = Object.create(null); } FL[date][name] = v; }
        return put();
      },
      count: function () { return Object.keys(FL).length; },
      wipe: function () { FL = Object.create(null); prefSet('asset.fn', null); line = line.then(function () { return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(NAME); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (x) { res(); } }); }); return line; },
      lock: function () { FL = Object.create(null); ready = null; }
    };
  })();
  function draftOf(date) { /* 이미 시트에 같은 값이 있으면 넣던 값이 아니에요 */
    var e = DR[date]; if (!e) { return null; }
    if (savedIn(D, { date: date, values: e.v, memo: typeof e.memo === 'string' ? e.memo : undefined })) { DRAFT.drop(date); return null; }
    return optIndex(date) < 0 ? null : e;
  }
  function draftN(e) { return Object.keys(e.v).length; }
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
  /* 화면 39: 답을 끝없이 기다리지 않아요. 저장 등은 20초, 시트를 통째로 읽는 일은 30초. 늦으면 '인터넷 안 됨'처럼 다루되 late 표시를 달아요 */
  function call(body, how) {
    if (how !== 'bare') {
      if (how !== 'google' && S && proof) { body.sid = S.sid; body[proofKind] = proof; } else { body.idToken = idToken; }
    }
    var ac = window.AbortController ? new AbortController() : null, tm = 0, opt = { method: 'POST', body: JSON.stringify(body), redirect: 'follow', credentials: 'omit', cache: 'no-store' };
    if (ac) { opt.signal = ac.signal; }
    var got = fetch(cfg.API_URL, opt).then(function (r) { return r.json(); }).catch(function () { return { ok: false, error: 'network' }; });
    var late = new Promise(function (res) { tm = setTimeout(function () { res({ ok: false, error: 'network', late: true }); if (ac) { ac.abort(); } }, body.action === 'load' ? 30000 : 20000); });
    return Promise.race([got, late]).then(function (r) { clearTimeout(tm); return r; });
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
    if (res.error === 'pin_wrong' || res.error === 'bio_wrong' || res.error === 'bio_off') {
      if (freeS()) { dropSession(); needLogin(retry, ERR.session_gone); return; } /* 이 폰의 열쇠를 서버가 더는 몰라요: 비밀번호를 묻지 않고 구글로 */
      proof = null; if (S && S.bio && res.error !== 'pin_wrong') { S.bio = null; LK.write(S); showLock('open', retry, '지문을 다시 켜야 해요. 비밀번호를 눌러 주세요'); return; } /* 24: 맞지 않는 지문 열쇠로 되풀이하지 않게 */
      showLock('open', retry); return;
    }
    say(failText(res), 'bad');
  }

  /* ---------- 아래 큰 숫자: 누르면 순자산 ↔ 총합 (화면 18~). 고른 쪽은 이 기기에만 기억해요 ---------- */
  var balTot = false, balNow = { net: null, tot: null, netChg: null, totChg: null };
  try { balTot = localStorage.getItem('asset.bal') === 'tot'; } catch (x) { /* 저장소를 못 쓰면 순자산부터 */ }
  function showBal(net, tot, netChg, totChg) { balNow = { net: net, tot: tot, netChg: netChg, totChg: totChg }; drawBal(false); }
  function drawBal(flip) {
    var b = balNow, big = balTot ? b.tot : b.net, small = balTot ? b.net : b.tot, chg = balTot ? b.totChg : b.netChg;
    $('bal').classList.toggle('sm', stage === 'step'); /* 금액을 넣는 동안엔 아래 합계를 작게 해서 넣는 숫자가 먼저 보이게 */
    $('bL').textContent = balTot ? '총합' : '순자산';
    $('bOL').textContent = balTot ? '순자산' : '총합';
    $('bO').textContent = hF(small);
    var bt = $('bO').parentNode, bl = bt.parentNode; if (bl.scrollWidth > bl.clientWidth + 1 || bt.getBoundingClientRect().right > bl.getBoundingClientRect().right + 1 || bt.getBoundingClientRect().left < bt.previousElementSibling.getBoundingClientRect().right + 4) { $('bO').textContent = mode === 'home' ? vH(small) : short(small); } /* 아주 큰 금액은 좁은 폰에서 짧게(12.3억) */
    if (flip) { stopRoll($('bV')); $('bV').textContent = hF(big); } else { rollText($('bV'), hF(big), 380); } /* 값이 바뀌면 촤르륵(순자산↔총합 바꿀 때는 뒤집기만) */
    $('bC').textContent = (chg === null || chg === undefined) ? '' : chg === 0 ? '변화 없음' : hSH(chg); $('bC').className = 'chg ' + cls(chg);
    $('bal').setAttribute('aria-label', (balTot ? '총합 ' : '순자산 ') + hF(big) + (mode === 'home' ? vU() : '원') + ((chg === null || chg === undefined) ? '' : ', 지난 기록보다 ' + hC(chg)) + '. 누르면 ' + (balTot ? '순자산' : '총합') + '을 크게 보여요');
    if (flip) { var v = $('bV'); v.classList.remove('flip'); void v.offsetWidth; v.classList.add('flip'); }
  }
  $('bal').onclick = function () { balTot = !balTot; try { localStorage.setItem('asset.bal', balTot ? 'tot' : 'net'); } catch (x) {} drawBal(true); };
  drawBal(false); /* 처음부터 고른 쪽 이름으로 */
  /* 22.11 합계 접기: 평소엔 접혀 있고(금액이 안 보이고 그 자리를 카드가 써요), 볼 때만 펼쳐요. 앱을 다시 열면 다시 접혀요 */
  var balFold = true;
  function paintFold() {
    $('balW').classList.toggle('fold', balFold);
    var b = $('foldBtn'); b.setAttribute('aria-expanded', balFold ? 'false' : 'true'); b.setAttribute('aria-label', balFold ? '순자산·총합 펼치기' : '순자산·총합 접기');
    $('foldT').textContent = balFold ? '순자산·총합' : '';
  }
  $('foldBtn').onclick = function () { balFold = !balFold; buzz(6); paintFold(); if (stage === 'step') { fitScreen(); } else { fitList(); } };
  paintFold();
  function paintHide() {
    ['hideBtn', 'hideBtn2'].forEach(function (id) { var b = $(id); b.setAttribute('aria-pressed', hideOn ? 'true' : 'false'); b.setAttribute('aria-label', hideOn ? '금액 보이기' : '금액 가리기'); });
    document.documentElement.classList.toggle('hid', hideOn);
  }
  function toggleHide() {
    hideOn = !hideOn; prefSet('asset.hide', hideOn ? '1' : null); buzz(8); paintHide();
    if (chartsOpen) { hideStale = mode !== 'edit'; animNext = false; draw(); return; }
    if (mode === 'home') { showHome(homeK); say(''); }
  }
  var hideStale = false;
  function paintCur() { ['curBtn', 'curBtn2'].forEach(function (id) { var b = $(id), on = usd(); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-busy', fxBusy ? 'true' : 'false'); b.setAttribute('aria-label', on ? '원으로 보기' : '달러로 보기'); }); }
  function curRedraw() { paintCur(); if (chartsOpen) { hideStale = mode !== 'edit'; animNext = false; draw(); } else if (mode === 'home' && !stale && D) { showHome(homeK); } }
  function curSay(t, kind) { if (chartsOpen) { chartSay(t, kind); } else { say(t, kind); } }
  function toggleCur() {
    buzz(8); if (fxBusy) { return; }
    if (usd()) { curUsd = false; prefSet('asset.cur', null); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); } return; }
    curUsd = false; fxGet(function (ok) {
      if (!ok) { paintCur(); curSay('환율을 받지 못했어요', 'bad'); return; }
      curUsd = true; prefSet('asset.cur', 'usd'); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); }
    }); paintCur();
  }
  $('curBtn').onclick = toggleCur; $('curBtn2').onclick = toggleCur; paintCur();
  if (curUsd) { var fx0 = FX.r; fxGet(function (ok) { if (ok && FX.r !== fx0) { curRedraw(); } paintCur(); }); } /* 달러로 보던 폰: 열 때 새 환율로 */
  $('hideBtn').onclick = toggleHide; $('hideBtn2').onclick = toggleHide; paintHide();

  /* ---------- 입력 화면 (화면 21~): 한 자산씩 → 확인 → 저장 ----------
     - 자산 하나가 한 단계예요. 위 막대를 누르면 그 자산으로 바로 가요. 숫자는 앱 안 숫자판으로 넣어요(폰 키보드가 화면을 가리지 않게).
     - 숫자판의 '만'은 앞에 넣은 숫자에 10,000을 곱해요. 그 뒤에 누른 숫자는 만 아래 자리(1~9,999)에 들어가요: 1218 만 5000 → 12,185,000
     - 아래 버튼: [이전] [다음]. 마지막 자산에서 다음은 '확인'이 되고, 확인 화면에서 저장해요. 폰 뒤로 가기도 이전과 같아요.
     - 이미 저장한 날짜를 다시 저장하면 그 줄을 덮어써요(서버가 같은 줄에 새 값을 씀). 화면에 '덮어쓰기'로 분명히 보여요.
     - 저장하면 서버가 새 값과 그래프 숫자를 함께 돌려줘서, 다시 불러오지 않고 바로 다음 화면·그래프에 반영해요. */
  var steps = [], at = 0, stage = '', typing = false, wantReview = false, offArmed = false;
  var guard = false, guardSkip = 0;
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function setTitle(t, choose) {
    $('title').textContent = t; $('homeBtn').removeAttribute('aria-current'); /* 홈화면만 다시 표시해요(showHome) */
    var b = $('dateBtn'), mc = choose ? missed().length : 0; b.disabled = !choose;
    b.classList.toggle('miss', mc > 0); /* 빠진 기록이 있으면 날짜 옆에 작은 점 */
    b.setAttribute('aria-label', choose ? t + (mc ? ', 빠진 기록 ' + mc + '개' : '') + ', 누르면 기록할 날짜를 바꿔요' : t);
  }
  function takeSess(res) { /* 서버 16: load가 로그인 유지 정보(만료·지문)도 함께 보내요 */
    var s = res && res.sess;
    if (!S || !s || typeof s !== 'object') { return; }
    if (typeof s.exp === 'number') { S.exp = s.exp; }
    if (s.bio === false && S.bio) { S.bio = null; }
    if (LK) { LK.write(S); }
  }
  function loading(t) { mode = 'load'; stage = ''; $('rows').classList.remove('hide'); $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', t)); $('btns').textContent = ''; }
  function retryBtn() {
    var b = el('button', 'ghost wide', '다시 불러오기'); b.type = 'button'; b.onclick = load;
    $('btns').textContent = ''; $('btns').appendChild(b);
  }
  /* 화면 28 바로 열기(사용자 12-16 "앱을 킬때마다 불러오는게 너무 느려. 바로 화면이 나오도록 개선하자"):
     폰에 암호화해 둔 지난번 값으로 화면을 바로 보여 주고 그대로 쓸 수 있어요(옅게 막지 않아요). 서버 값이 오면
     - 같으면: 화면은 그대로, 서버 값이라는 표시만 바꿔요
     - 다르면: 손대지 않은 화면이면 조용히 새 값으로 다시 그려요. 적던 날짜의 값이 그대로면 적던 화면 그대로 뒤의 자료만 바꿔요.
       적던 날짜의 시트 값이 바뀌었으면 적던 값은 그대로 두고, 손을 떼거나 저장할 때 새 값으로 다시 맞춘 뒤 확인을 부탁해요
     시트에 쓰는 일(저장·목표·목표 비율)은 서버 값이 온 뒤에만 해요. 기다리는 동안 누르면 받자마자 이어서 해요 */
  var LP = null, pendFresh = null, pendTm = 0, keepCarry = null, WAIT_NOTE = '새 값 받는 중', SAVE_WAIT = '새 값을 받으면 바로 저장해요';
  function canon(v) {
    if (Array.isArray(v)) { return '[' + v.map(canon).join(',') + ']'; }
    if (v && typeof v === 'object') { return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; }
    return JSON.stringify(v === undefined ? null : v);
  }
  function cmpKey(d) { var o = {}; Object.keys(d || {}).forEach(function (k) { if (k !== 'manage' && k !== '__cache' && k !== 'sess') { o[k] = d[k]; } }); return canon(o); }
  function curKey(d, date) { /* 적던 날짜 하나에 쓰이는 값만: 자산 목록·그 날짜 줄(지난번 값 포함)·마지막 기록·그 날 메모 */
    if (!d || !date) { return ''; }
    var o = (Array.isArray(d.options) ? d.options : []).filter(function (x) { return x && x.date === date; })[0] || null;
    var m = d.memos && typeof d.memos === 'object' && has(d.memos, date) ? d.memos[date] : '';
    return canon({ a: d.assets, p: d.past, o: o ? optPlain(o) : null, l: d.last, m: m });
  }
  function optPlain(o) { var c = {}; Object.keys(o).forEach(function (k) { if (k !== 'memoNew') { c[k] = o[k]; } }); return c; } /* 화면에서 고치던 메모는 빼고 */
  function whenFresh(job) { /* 서버 값을 받는 중이면 받은 뒤로 미뤄요(같은 일은 마지막 것 하나만) */
    if (!(D && D.__cache && LP && !LP.done)) { return false; }
    LP.after = LP.after.filter(function (x) { return x.kind !== job.kind; }).concat([job]); return true;
  }
  function saveSnap() { return canon({ d: cur ? cur.date : '', t: touchedMap(), m: cur && typeof cur.memoNew === 'string' ? cur.memoNew : null }); }
  function atRest() {
    if (busy || popKind || dsOpen || qOpen || mgOpen || lockMode) { return false; }
    if (mode === 'home') { return true; }
    var s = steps[at];
    return mode === 'edit' && !edited && !typing && !(s && (s.op || s.qm));
  }
  /* 화면 39 다시 읽기: 서버 값을 언제 받았는지 기억해 두고, 10분이 넘었거나 날짜가 바뀌면 돌아올 때·저장하기 전에 새로 받아요.
     받는 동안은 '지난번 값'과 똑같이 다뤄서(D.__cache), 넣던 값은 그대로 두고 바뀐 것이 있으면 저장 전에 알려요 */
  var SEEN = new WeakMap(), OLD_MS = 600000;
  function seoulDay(t) { return Math.floor((t + 9 * 3600000) / 86400000); }
  function oldD(ms) { if (!D || D.__cache) { return false; } var t = SEEN.get(D); if (!t) { SEEN.set(D, Date.now()); return false; } return Date.now() - t > (ms || OLD_MS) || seoulDay(t) !== seoulDay(Date.now()); }
  function refresh() {
    if (!D || D.__cache || busy || lockMode || mode === 'load' || !authReady() || (LP && !LP.done)) { return false; }
    var lp = LP = { done: false, after: [], cj: cmpKey(D), tm: 0 }; pendFresh = null; clearTimeout(pendTm);
    D.__cache = SEEN.get(D) || Date.now();
    call({ action: 'load' }).then(function (res) {
      if (lp !== LP) { return; } lp.done = true;
      var after = lp.after; lp.after = [];
      if (res.ok) { takeSess(res); if (D && D.__cache) { freshIn(res.data, lp.cj, after); } if (mode === 'home') { qCheck(); } return; }
      if (res.error === 'network') { if (after.length || mode === 'edit') { offNote(); } return; }
      handleFail(res, function () { if (D) { delete D.__cache; SEEN.set(D, 1); refresh(); } });
    });
    return true;
  }
  function refreshOld() { if (oldD()) { refresh(); } }
  /* 화면 41: 그사이 시트에서 고친 값을 덮지 않게, 저장할 때는 1분 안에 받은 값이어야 해요. 기다리지 않게 마치기 직전 화면에서 미리 읽어 둬요 */
  var SAVE_MS = 60000;
  function preRead() { if (mode === 'edit' && !busy && oldD(SAVE_MS / 2)) { refresh(); } }
  function offNote() { var d0 = new Date(D.__cache + 9 * 3600000); say('인터넷이 없어요. ' + (d0.getUTCMonth() + 1) + '월 ' + d0.getUTCDate() + '일에 받은 값이에요', 'warn'); }
  function waitNoteOff() { var t = $('msg').textContent; if (t === WAIT_NOTE || t === SAVE_WAIT) { say(''); } }
  function dropCache(data) { /* 지난번 값 = 서버 값: 화면은 그대로 두고 서버 값으로 표시만 바꿔요 */
    delete D.__cache; SEEN.set(D, Date.now()); if (has(data, 'manage')) { D.manage = data.manage; } remember(data); waitNoteOff(); menuAgain();
  }
  function menuAgain() { if (menuOpen) { fillMenu(); } } /* 메뉴가 열려 있으면 자산 관리 등을 새 값에 맞게 */
  function swapUnder(data) { /* 적던 날짜 값이 그대로일 때: 적던 화면(단계·적은 값)은 그대로, 뒤의 자료만 새 값으로 */
    var oc = cur, ns = oc && Array.isArray(data.options) ? data.options.filter(function (x) { return x && x.date === oc.date; })[0] : null;
    if (!ns) { return false; }
    if (typeof oc.memoNew === 'string') { ns.memoNew = oc.memoNew; }
    D = data; cur = ns; setTrend(data); remember(data); waitNoteOff(); paintDday();
    $('homeBtn').disabled = !recList().length; if (chartsOpen) { animNext = false; draw(); } menuAgain();
    return true;
  }
  function applyFresh(data) { /* 손대지 않은 화면: 새 값으로 다시 그려요(보던 기록·날짜·자산 그대로). 다시 그릴 때 등장 움직임은 끄고(화면이 다시 튀지 않게), 바뀐 숫자만 촤르륵 */
    var app = $('app'); app.classList.add('quiet');
    try { applyData(data); waitNoteOff(); if (chartsOpen) { animNext = false; draw(); } menuAgain(); }
    finally { quietOff(app); }
  }
  function quietOff(app) {
    if (typeof requestAnimationFrame !== 'function') { app.classList.remove('quiet'); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { app.classList.remove('quiet'); }); });
  }
  function freshIn(data, cj, after) {
    if (cj && cj === cmpKey(data)) { dropCache(data); }
    else if (atRest()) { applyFresh(data); }
    else if (mode === 'edit' && cur && curKey(JSON.parse(cj || '{}'), cur.date) === curKey(data, cur.date) && swapUnder(data)) { /* 적던 화면 그대로 */ }
    else { pendFresh = data; pendWatch(); }
    runAfter(after);
  }
  function runAfter(list) {
    (list || []).forEach(function (job) {
      if (job.kind === 'save') { if (mode === 'edit' && cur && !busy && saveSnap() === job.snap) { onSave(); } else { waitNoteOff(); } return; } /* 그사이 값을 바꿨으면 이어서 저장하지 않아요 */
      if (typeof job.fn === 'function') { job.fn(); }
    });
  }
  function pendWatch() { /* 다른 값을 쥐고 있는 동안: 손을 떼면(홈화면으로 감·창 닫음 등) 바로 새 값으로 */
    clearTimeout(pendTm);
    pendTm = setTimeout(function () { if (!pendFresh || !D || !D.__cache) { pendFresh = null; return; } if (atRest()) { var d = pendFresh; pendFresh = null; applyFresh(d); return; } pendWatch(); }, 500);
  }
  function flushPend() { /* 저장할 때: 쥐고 있던 새 값으로 다시 맞춰요. 지금 적는 날짜 값이 그대로면 그대로 이어서 저장 */
    if (!pendFresh) { return true; }
    var d = pendFresh; pendFresh = null; clearTimeout(pendTm);
    if (mode === 'edit' && cur && curKey(D, cur.date) === curKey(d, cur.date) && swapUnder(d)) { return true; }
    applyData(d); if (chartsOpen) { animNext = false; draw(); } menuAgain();
    say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn');
    return false;
  }
  function initFresh(data) { /* 로그인 문제로 다시 불러온 뒤: 지난번 값으로 적던 값이 있으면 그대로 */
    var kc = keepCarry; keepCarry = null;
    if (kc && Date.now() - kc.at < 600000) { wantDate = kc.date; init(data, kc.map); return; }
    init(data);
  }
  function load() {
    withLogin(function () {
      var t0 = pnow(), got = false, shown = false, lp = LP = { done: false, after: [], cj: '', tm: 0 };
      pendFresh = null; clearTimeout(pendTm);
      loading('불러오는 중'); say('');
      Promise.all([CACHE.get(), DRAFT.load(), FLOW.load()]).then(function (z) {
        var c = z[0]; if (got || !c || mode !== 'load' || lp !== LP) { return; }
        shown = true; lp.cj = cmpKey(c); staleOn(false); init(c);
        lp.tm = setTimeout(function () { if (LP === lp && !lp.done && D && D.__cache && !$('msg').textContent) { say(WAIT_NOTE); } }, 1200); /* 금방 오면 알림 없이 */
      });
      call({ action: 'load' }).then(function (res) {
        if (lp !== LP) { return; } /* 로그아웃했거나 다시 불러오는 중이면 버려요 */
        got = true; lp.done = true; clearTimeout(lp.tm);
        var after = lp.after; lp.after = [];
        if (res.ok) {
          takeSess(res); staleOn(false); if (t0 >= 0) { perfAdd(pnow() - t0); }
          if (shown && D && D.__cache) { freshIn(res.data, lp.cj, after); qCheck(); return; }
          Promise.all([DRAFT.load(), FLOW.load()]).then(function () { if (lp === LP) { initFresh(res.data); qCheck(); } }); return;
        }
        if (shown && D && D.__cache && res.error === 'network') { /* 인터넷이 안 될 때: 지난번 값으로 넣고 폰에 맡겨요(올릴 때 시트와 비교) */
          staleOn(false); offNote(); return;
        }
        if (shown && D && D.__cache && mode === 'edit' && edited && cur) { keepCarry = { date: cur.date, map: touchedMap(), at: Date.now() }; }
        staleOn(false); if (shown) { closeCharts(false); closeDates(); popClose(true); D = null; mode = 'load'; stage = ''; steps = []; cur = null; $('chartBtn').disabled = true; $('homeBtn').disabled = true; }
        $('rows').textContent = '';
        setTitle('불러오지 못했어요', false);
        retryBtn();
        handleFail(res, load);
      });
    });
  }
  function init(data, carry) {
    D = data; mode = 'edit'; selAt = -1; wantAt = ''; perfOpen(); remember(data);
    $('rows').classList.remove('hide'); /* 로그인 화면이 숨겨 둔 입력 칸을 다시 보여요 */
    setTrend(data);
    $('chartBtn').disabled = false; $('homeBtn').disabled = !recList().length;
    /* 화면 25: 앱을 열면 홈화면(가장 최근 기록). 고치던 날짜로 돌아가야 할 때(되돌리기·이전·새 자료로 다시 그리기)와
       '기록하기' 바로가기(?go=input)는 입력 화면으로 바로 가요 */
    var wantIn = goWant === 'input'; if (wantIn) { goWant = ''; } /* 화면 28: 지난번 값으로도 바로 가요 */
    if (!carry && !wantDate && !wantReview && !wantIn && showHome()) { /* 홈화면 */ }
    else if (!D.options || !D.options.length) {
      steps = []; stage = ''; setTitle('기록할 날짜가 없어요', false); $('dday').textContent = '';
      $('rows').textContent = ''; $('btns').textContent = '';
      say('시트에 다음 날짜 줄이 없어요', 'warn'); syncGuard(); return;
    } else {
      var pick = nextPick();
      if (wantDate) { D.options.forEach(function (o, i) { if (o.date === wantDate) { pick = i; } }); wantDate = null; }
      openDate(pick, carry || null);
    }
    if (!trendBase && !has(D, 'trend')) { setTimeout(function () { getTrend(); }, 400); } /* 서버 15까지: 그래프 숫자를 따로 받아요 */
    if (goWant) { var gw = goWant; goWant = ''; if (gw === 'charts') { setTimeout(function () { openCharts('trend'); }, 60); } } /* A5: 홈 아이콘 길게 눌러 '그래프' */
  }
  /* A5 바로가기: ?go=charts(그래프) 또는 ?go=input(기록하기). 주소에서 바로 지워요(새로 고침해도 다시 열리지 않게) */
  var goWant = (function () { try { var m = /[?&]go=(charts|input)\b/.exec(location.search); if (!m) { return ''; } var u = location.pathname + location.search.replace(/([?&])go=(charts|input)&?/, '$1').replace(/[?&]$/, '') + location.hash; history.replaceState(history.state, '', u); return m[1]; } catch (x) { return ''; } })();
  /* 서버 17: 앱 줄 전에 끝난 자산(past)도 지난 기록을 고칠 때 단계로 나와요. 값은 values 뒤에 pvals로 이어 붙여요 */
  function allA() { return D.assets.concat(Array.isArray(D.past) ? D.past : []); }
  /* 22.9(사용자 "이름 임의로 바꾸지 말고, 시트에 있는 이름 그대로"): 화면에 보이는 이름은 시트 11행에 적힌 그대로(label).
     끝난 자산은 시트가 붙인 ' (종료)'까지 보여요. 맞춰 보기·저장에는 지금처럼 name을 써요. 예전 서버(label 없음)면 name */
  /* 긴 이름은 '…'로 자르지 않고 글씨를 조금씩 줄여 한 줄에 다 보이게(12px까지). 그래도 넘치면 그때만 '…' */
  function fitNames(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.anN, .rr .n, .two .rowB .n'), function (n) {
      if (!n.style) { return; }
      n.style.removeProperty('font-size');
      var fs = parseFloat(getComputedStyle(n).fontSize) || 0, k = 0;
      while (fs > 12 && n.scrollWidth > n.clientWidth + 1 && k++ < 12) { fs -= 1; n.style.setProperty('font-size', fs + 'px'); }
    });
  }
  function nmOf(n) {
    var a = D ? allA().filter(function (x) { return x.name === n; })[0] : null;
    return a && typeof a.label === 'string' && a.label.trim() !== '' ? a.label : n;
  }
  function valsOf(o) { return o && Array.isArray(o.values) ? o.values.concat(Array.isArray(o.pvals) ? o.pvals : []) : []; }
  /* 지난번 값: 서버 16은 날짜마다 바로 앞 기록(prev)을 보내요. 예전 서버면 마지막 기록으로 */
  function prevOf(o) {
    var p = o && o.prev;
    if (p && typeof p.date === 'string' && YMD.test(p.date) && Array.isArray(p.values)) { return p; }
    if (!o.recorded && D.last && Array.isArray(D.last.values)) { return D.last; }
    return null;
  }
  function paintDday() { /* 날짜 옆 작은 글: 지난 기록·덮어쓰기·며칠 남음(화면 28: 새 값의 '오늘'로 다시 그릴 때도 써요) */
    var dd = $('dday'), d = cur.date;
    if (cur.old) { var yy = parts(d).y; dd.textContent = (yy !== parts(D.today).y ? yy + '년 기록 고치기' : '지난 기록 고치기'); dd.className = 'dday edit'; }
    else if (cur.recorded) { dd.textContent = '저장한 날 · 덮어써요'; dd.className = 'dday edit'; }
    else { var g = daysBetween(D.today, d); dd.textContent = g > 0 ? 'D-' + g : g === 0 ? '' : (-g) + '일 지났어요'; dd.className = g < 0 ? 'dday late' : 'dday'; } /* 오늘이면 날짜만, 지났을 때만 붉게 */
  }
  /* 화면 30: 최근 세 번(지난번 포함) 금액이 똑같은 자산은 '다음'에서 건너뛰고 확인 목록에서 한 번에 봐요. 막대나 목록을 누르면 언제든 열려요 */
  function skipOn() { return pref('asset.skip', 'on') === 'on'; }
  function stillOf(k, pv, d) {
    if (pv === null) { return false; }
    var h = (Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded && o.date < d; }).slice(-3).map(function (o) { return num(valsOf(o)[k]); });
    return h.length === 3 && h.every(function (v) { return v === pv; });
  }
  function skips(x) { return !!x && x.still && !x.touched && x.v === x.prev && skipOn(); }
  function nextIdx(i) { for (var j = i + 1; j < steps.length; j++) { if (!skips(steps[j])) { return j; } } return -1; }
  function prevIdx(i) { for (var j = i - 1; j >= 0; j--) { if (!skips(steps[j])) { return j; } } return -1; }
  function firstIdx() { var j = nextIdx(-1); return j < 0 ? 0 : j; }
  /* 화면 30 되돌리기: 값이 바뀌기 바로 앞 모습을 자산마다 쌓아 둬요(최대 20번) */
  function mark(s) { if (s.v === null) { return; } var h = s.hist, l = h[h.length - 1]; if (l && l.v === s.v) { return; } h.push({ v: s.v, t: s.touched }); if (h.length > 20) { h.shift(); } }
  function undoStep() {
    var s = steps[at]; if (stage !== 'step' || busy || !s || !s.hist.length) { return; }
    opEnd(s); qtyEnd(s); var h = s.hist.pop(); while (h && h.v === s.v && s.hist.length) { h = s.hist.pop(); }
    s.v = h.v; s.touched = h.t; s.hi = null; s.low = ''; typing = false; s.okV = undefined; confirmArmed = false; earlyArmed = false; matCheck(s);
    edited = steps.some(function (x) { return x.touched; }) || memoChanged();
    buzz(6); clearWarn(); paintStep();
  }
  var viaList = false, sameOk = false; /* viaList: 목록에서 한 자산만 고치는 중(다음 = 목록으로). sameOk: '모두 같아요'를 이미 확인함 */
  function listMode() { return pref('asset.inMode', 'step') === 'list' || !!(cur && cur.recorded); } /* 저장한 날을 고칠 땐 늘 목록부터 */
  function openDate(i, carry) {
    if (carry && cur && D.options[i] && cur.date !== D.options[i].date) { DRAFT.flush(); }
    var dr = null; if (!carry) { DRAFT.flush(); dr = D.options[i] ? draftOf(D.options[i].date) : null; if (dr) { carry = dr.v; cur = null; } } /* 화면 39: 넣던 값이 있으면 이어서 */
    if (!(carry && cur && mode === 'edit' && D.options[i] && D.options[i].date === cur.date)) { matReset(); steps = []; }
    var olds = steps; viaList = false; sameOk = false;
    cur = D.options[i]; at = 0; typing = false; confirmArmed = false; earlyArmed = false; offArmed = false; fillBack = null; mode = 'edit'; edited = false; homeArmed = false;
    if (cur) { delete cur.memoNew; } /* A3: 고치던 메모는 날짜를 다시 열면 버려요(저장한 메모가 기준) */
    var d = cur.date, prev = prevOf(cur), pvs = valsOf(prev), cvs = valsOf(cur);
    steps = [];
    allA().forEach(function (a, k) {
      if (!active(a, d)) { return; } /* 그 날짜에 없는 자산은 단계를 만들지 않아요 */
      var pv = prev ? num(pvs[k]) : null;
      var sv0 = cur.recorded ? num(cvs[k]) : null;
      var exp = null;
      if (!cur.recorded && a.monthly > 0 && prev && pv !== null) { var m = paidM(a, prev.date, d); if (m > 0) { exp = pv + a.monthly * m; } }
      /* 지난 기록(old)에서 원래 비어 있던 칸은 비워 둬도 돼요(서버 17이 그 칸은 건드리지 않아요) */
      var opt = !!cur.old && cur.recorded && sv0 === null;
      /* 아직 저장 안 한 날짜라도 시트에 손으로 적어 둔 값이 있으면 그 값부터 보여 줘요(서버 17이 그 줄 값을 보내요) */
      var sh = !cur.recorded ? num(cvs[k]) : null;
      var s = { k: k, a: a, prev: pv, prevDate: prev ? prev.date : '', saved: sv0, sheet: sh, exp: exp, opt: opt, v: cur.recorded ? (sv0 !== null || opt ? sv0 : pv) : (sh !== null ? sh : pv), touched: false, hi: null, low: '', hist: [], still: false };
      s.still = !cur.recorded && sh === null && exp === null && soonDays(a) < 0 && stillOf(k, pv, d);
      if (carry && has(carry, a.name) && (carry[a.name] === null || num(carry[a.name]) !== null)) { s.v = carry[a.name]; s.touched = true; edited = true; }
      olds.forEach(function (o) { if (o.a.name === a.name && o.mv && o.mv.v === s.v) { s.mv = o.mv; s.hist = o.hist; s.okV = o.okV; } });
      steps.push(s);
    });
    steps = ordSort(steps, function (x) { return x.a.name; }); /* A2: 이 폰에서 정한 입력 순서 */
    setTitle(dhead(d), true); /* 화면 22: 날짜가 하나뿐이어도 날짜판을 열 수 있어요(어떤 날짜가 있는지 보이게) */
    paintDday();
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn');
    if (!steps.length) { stage = ''; $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', '이 날짜에 넣을 자산이 없어요')); $('btns').textContent = ''; syncGuard(); return; }
    if (dr) { /* 메모·만기 장부·보던 자산까지 그대로 */
      if (typeof dr.memo === 'string') { cur.memoNew = memoClean(dr.memo); } edited = true;
      Object.keys(dr.mat || {}).forEach(function (n) { matDone[n] = dr.mat[n]; }); matMemo = dr.mm || '';
      steps.forEach(function (x) { var z = dr.mv && has(dr.mv, x.a.name) ? dr.mv[x.a.name] : null; if (z && z.m && z.m.v === x.v) { x.mv = z.m; x.hist = z.h || []; x.okV = z.o; } });
      var to = -1; steps.forEach(function (x, j) { if (x.a.name === dr.on) { to = j; } });
      if (wantReview || listMode() || to < 0) { wantReview = false; showReview(); } else { showStep(to); }
      if (dr.rec !== !!cur.recorded || canon(dr.base) !== canon(baseOf(cur))) { say('그사이 시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn'); }
      matSoon(); return;
    }
    if (wantReview || listMode()) { wantReview = false; showReview(); } else { showStep(firstIdx()); }
    gapSoon();
  }
  function totals() {
    var r = { tot: 0, net: 0, missing: 0, changed: 0, flags: [] }, d = cur.date;
    steps.forEach(function (s) {
      if (s.v === null) { if (!s.opt) { r.missing++; } return; }
      r.tot += s.v; r.net += selfPart(s.a, s.v, d);
      if (s.prev !== null && s.v !== s.prev) { r.changed++; }
      var j = bigJump(s.v, s.prev, s.a.name); if (j) { r.flags.push({ s: s, text: j }); }
    });
    return r;
  }
  /* 화면 39 한 달이 안 되는 기록(12월 16일 → 1월 1일): 달로 세면 0이라, 그사이 매달 넣는 돈을 넣었는지 한 번 물어요.
     답(자산 이름만)은 이 폰에 두고, 예상 금액과 '넣은 돈·시세' 풀이에 함께 써요. 달 수가 1 이상이면 묻지 않아요 */
  var GAP_KEY = 'asset.gap';
  function gapAll() { try { var o = JSON.parse(pref(GAP_KEY, '{}')); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (x) { return {}; } }
  function gapPut(k, names) { var o = gapAll(), n = {}; o[k] = names; Object.keys(o).sort().slice(-12).forEach(function (x) { n[x] = o[x]; }); prefSet(GAP_KEY, JSON.stringify(n)); }
  function paidM(a, prevDate, date) { /* 앞 기록부터 이 날짜까지 매달 넣는 돈이 몇 번인지 */
    var from = a.start && a.start > prevDate ? a.start : prevDate, m = monthsBetween(from, date);
    if (m > 0 || from !== prevDate) { return m; }
    var y = gapAll()[prevDate + '>' + date]; return Array.isArray(y) && y.indexOf(a.name) >= 0 ? 1 : 0;
  }
  function gapList() {
    var p = cur && !cur.recorded && !cur.old ? prevOf(cur) : null; if (!p || !YMD.test(p.date || '') || p.date.slice(0, 7) === cur.date.slice(0, 7) || p.date >= cur.date || monthsBetween(p.date, cur.date) > 0) { return []; }
    return steps.filter(function (x) { return x.a.monthly > 0 && x.prev !== null && x.sheet === null && !x.touched && !(x.a.start && x.a.start > p.date); });
  }
  function gapSoon() {
    if (!gapList().length) { matSoon(); return; }
    var d0 = cur.date;
    setTimeout(function () { if (mode === 'edit' && cur && cur.date === d0 && !popKind && !mgOpen && !chartsOpen && !lockMode && !dsOpen && !qOpen && !menuOpen && !busy && gapList().length) { openGap(); } }, 420);
  }
  function openGap() {
    var l = gapList(), p = prevOf(cur), key = p.date + '>' + cur.date, on = {}; l.forEach(function (x) { on[x.a.name] = true; });
    popOpen('gap', '그사이 넣은 돈', function (body, btns) {
      body.appendChild(el('p', 'popP', dshort(p.date) + ' 뒤에 넣은 것만 켜 주세요'));
      l.forEach(function (x) {
        var b = el('button', 'mi gapI on', ''); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'true');
        b.appendChild(aIco(x.a.name)); b.appendChild(el('span', 'mt', nmOf(x.a.name))); b.appendChild(el('span', 'gapV', '+' + kr(x.a.monthly))); var w = el('span', 'sw'); w.setAttribute('aria-hidden', 'true'); b.appendChild(w);
        b.onclick = function () { on[x.a.name] = !on[x.a.name]; b.classList.toggle('on', on[x.a.name]); b.setAttribute('aria-checked', on[x.a.name] ? 'true' : 'false'); yes.disabled = !l.some(function (z) { return on[z.a.name]; }); buzz(6); };
        body.appendChild(b);
      });
      var done = function (names) {
        gapPut(key, names); popClose(true);
        l.forEach(function (x) { if (names.indexOf(x.a.name) < 0) { return; } x.exp = x.prev + x.a.monthly; x.still = false; fillAuto(x); });
        if (stage === 'step') { showStep(at); } else if (stage === 'review') { showReview(); } matSoon();
      };
      var no = popBtn('안 넣었어요', 'ghost', function () { done([]); }), yes = popBtn('더하기', 'save', function () { buzz(12); done(l.map(function (x) { return x.a.name; }).filter(function (n) { return on[n]; })); });
      no.id = 'gapNo'; yes.id = 'gapYes';
      var row = el('div', 'pair'); row.appendChild(no); row.appendChild(yes); btns.appendChild(row);
    });
  }
  function paintBal(r) {
    DRAFT.soon(); /* 화면 39: 값이 바뀔 때마다 지나는 곳 */
    var chg = (cur.prevNet === null || cur.prevNet === undefined) ? null : r.net - cur.prevNet;
    var pt = cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null);
    showBal(r.net, r.tot, chg, (pt === null || pt === undefined) ? null : r.tot - pt);
  }
  function saveLabel() {
    if (busy) { return '저장하는 중'; }
    if (confirmArmed) { return '맞아요, 저장'; }
    if (earlyArmed) { return '그래도 저장'; } /* 22.9.3: 360 폭에서 두 줄로 꺾여서 짧게 */
    if (offArmed) { return '폰에 맡기기'; }
    return cur.recorded ? dshort(cur.date) + ' 덮어쓰기' : dshort(cur.date) + ' 저장';
  }
  function navBtn(text, cls, id, fn) { var b = el('button', cls, text); b.type = 'button'; b.id = id; b.onclick = fn; return b; }

  function pvText(s) {
    /* 지난번 날짜는 모든 자산이 같아서 빼고, 이 자산만 다른 날짜일 때만 붙여요 */
    return s.prev === null ? (cur.recorded ? '' : '지난 기록 없음') : '지난번 ' + fmt(s.prev) + (s.prevDate && prevOf(cur) && s.prevDate !== prevOf(cur).date ? ' · ' + dshort(s.prevDate) : '');
  }
  /* 한 자산 단계 */
  function showStep(i) {
    stage = 'step'; at = Math.max(0, Math.min(i, steps.length - 1)); typing = false; homeArmed = false;
    var s = steps[at]; s.hi = null; s.low = ''; opEnd(s); steps.forEach(qtyEnd); /* A8: 다른 단계로 가면 수량 넣기는 끝나요(수량은 앱이 떠 있는 동안만 기억하고 저장하지 않아요) */
    var box = $('rows'); box.textContent = '';
    var wrap = el('div', 'stp');
    var prog = el('div', 'prog'); prog.id = 'prog'; prog.setAttribute('role', 'group'); prog.setAttribute('aria-label', '자산 단계');
    steps.forEach(function (x, j) {
      var b = el('button', 'sg'); b.type = 'button'; b.dataset.i = String(j);
      b.onclick = function () { goTo(j); };
      prog.appendChild(b);
    });
    var lb = el('button', 'tbk', '목록'); lb.type = 'button'; lb.id = 'toList'; lb.setAttribute('aria-label', '목록, 골라 넣기'); lb.onclick = function () { if (busy || qtyHold()) { return; } if (!viaList) { prefSet('asset.inMode', 'list'); } buzz(6); showReview(); }; if (!viaList) { prog.appendChild(lb); } /* 화면 30 */
    prog.appendChild(el('span', 'pc sr', (at + 1) + '/' + steps.length)); /* 몇 번째인지는 막대가 보여 줘서 글자는 화면 읽기용으로만 */
    wrap.appendChild(prog);
    var card = el('div', 'card'); card.id = 'card';
    var an = el('div', 'an'), sd = soonDays(s.a);
    if (sd >= 0) { var dot = el('span', 'soon'); dot.setAttribute('aria-hidden', 'true'); an.appendChild(dot); } /* A4: 만기·끝나는 날 30일 전부터 붉은 점 */
    an.appendChild(aIco(s.a.name)); an.appendChild(el('span', 'anN', nmOf(s.a.name))); /* 22.8.16 자산 아이콘 */
    if (sd >= 0) { var st = el('span', 'soonT', sd === 0 ? '오늘 만기' : '만기 D-' + sd); st.setAttribute('aria-label', sd === 0 ? '오늘 끝나요' : sd + '일 뒤 끝나요'); an.appendChild(st); }
    card.appendChild(an);
    var pv = el(s.prev === null ? 'div' : 'button', 'pv'); pv.id = 'pv'; /* 22.8.13 사용자 '버튼 수 줄이기': '지난번 값' 칩 대신 이 줄을 누르면 지난번 값으로 */
    if (s.prev !== null || isBtc(s.a)) { if (s.prev === null) { pv = el('button', 'pv'); pv.id = 'pv'; } pv.type = 'button'; pv.onclick = function () { var x = steps[at]; if (x.qm) { qtyPrice(x, true); return; } if (x.prev !== null && x.v !== x.prev) { setV(x.prev, true); buzz(6); } }; }
    pv.textContent = pvText(s);
    card.appendChild(pv);
    var big = el('div', 'big'); big.id = 'big'; big.setAttribute('aria-live', 'polite');
    big.appendChild(el('b', '', '')); big.appendChild(el('span', 'u', '원'));
    card.appendChild(big);
    var ub = el('button', 'undo'); ub.type = 'button'; ub.id = 'undoV'; ub.setAttribute('aria-label', '방금 바꾼 금액 되돌리기'); ub.onclick = undoStep;
    var us = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, ub); sv('path', { d: 'M8 5 4 9l4 4' }, us); sv('path', { d: 'M4.5 9H14a5.5 5.5 0 0 1 0 11h-4' }, us);
    card.appendChild(ub); /* 화면 30 */
    var kr = el('div', 'kr'); kr.id = 'kr'; kr.setAttribute('aria-hidden', 'true'); card.appendChild(kr); /* A1: 넣은 숫자를 '312만 원'처럼 한글로 */
    var dl = el('div', 'dl'); dl.id = 'dl'; card.appendChild(dl);
    var wn = el('div', 'wn'); wn.id = 'wn'; card.appendChild(wn);
    wrap.appendChild(card);
    var ch = el('div', 'chips sc'); ch.id = 'chips'; wrap.appendChild(ch);
    wrap.appendChild(kpad());
    box.appendChild(wrap); fitNames(box);
    var btns = $('btns'); btns.textContent = '';
    var row = el('div', 'pair nav');
    row.appendChild(icoBack(goPrev, viaList ? '목록으로' : prevIdx(at) < 0 && canHome() ? '홈화면으로' : '이전 자산')); /* 22.8.13: '이전'은 작은 화살표로. 화면 25: 첫 자산에선 홈화면으로 */
    row.appendChild(navBtn(viaList || nextIdx(at) < 0 ? '확인' : '다음', 'save', 'nextBtn', goNext));
    btns.appendChild(row);
    paintStep();
    syncGuard();
    fitScreen(); if (!viaList && nextIdx(at) < 0) { preRead(); }
  }
  function paintStep() { paintStep0(); fitScreen(); } /* 22.8.8: 칸이 줄바꿈되면 높이가 바뀌어서 그릴 때마다 한 화면에 맞는지 다시 봐요 */
  function paintStep0() {
    if (stage !== 'step') { return; }
    var s = steps[at], r = totals();
    Array.prototype.forEach.call($('prog').querySelectorAll('.sg'), function (b, j) {
      var x = steps[j], f = bigJump(x.v, x.prev, x.a.name);
      b.className = 'sg' + (skips(x) ? ' still' : '') + (j === at ? ' on' : j < at ? ' past' : '') + (x.v === null ? (x.opt ? ' skip' : ' empty') : f ? ' flag' : (x.prev !== null && x.v !== x.prev) || (x.prev === null && x.touched) ? ' chg' : ' same');
      b.setAttribute('aria-label', (j + 1) + '번째 ' + x.a.name + (x.v === null ? (x.opt ? ', 비워 둠' : ', 비어 있음') : ', ' + fmt(x.v) + '원') + (skips(x) ? ', 늘 같아서 건너뛰어요' : '') + (j === at ? ', 지금 보는 자산' : ''));
      if (j === at) { b.setAttribute('aria-current', 'step'); } else { b.removeAttribute('aria-current'); }
    });
    var big = $('big');
    big.firstChild.textContent = s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v);
    big.className = 'big' + (s.v === null ? ' empty' : '') + (typing ? ' typing' : '');
    big.lastChild.textContent = '원';
    big.setAttribute('aria-label', s.a.name + ' ' + (s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v) + '원, ' + kr(s.v)));
    $('kr').textContent = s.v === null ? '' : kr(s.v);
    if (s.qm) { paintQty(s, big); }
    $('card').classList.toggle('hasU', s.hist.length > 0 && !s.qm); $('undoV').classList.toggle('hide', !s.hist.length || !!s.qm);
    fitBig();
    var dl = $('dl'), diff = (s.v === null || s.prev === null) ? null : s.v - s.prev;
    if (s.qm) { dl.textContent = diff && qSats(s) ? signed(diff) : ''; dl.className = 'dl ' + (diff && qSats(s) ? cls(diff) : ''); }
    else if (s.op) { dl.textContent = (s.base === s.prev ? '' : fmt(s.base) + ' ') + (s.op === '+' ? '+' : '−') + ' ' + (s.ov === null ? '얼마?' : fmt(s.ov)) + (s.under ? ' (0보다 작아질 수 없어요)' : ''); dl.className = 'dl' + (s.under ? ' warn' : ''); }
    else if (s.hi !== null) { dl.textContent = fmt(s.hi) + '만' + (s.low ? ' + ' + fmt(Number(s.low)) : ' 단위로 넣는 중'); dl.className = 'dl'; }
    else if (s.v === null && s.opt) { dl.textContent = ''; dl.className = 'dl'; }
    else if (s.v === null) { dl.textContent = ''; dl.className = 'dl warn'; }
    else if (diff === null) { dl.textContent = ''; dl.className = 'dl'; }
    else if (diff === 0) { dl.textContent = ''; dl.className = 'dl same'; } /* 같으면 위 '지난번' 숫자와 똑같아서 말하지 않아요 */
    else {
      dl.textContent = ''; dl.className = 'dl ' + cls(diff); dl.appendChild(el('span', 'dlV', signed(diff)));
      if (canFlow(s.a, s.prev, s.v) && s.prevDate) { /* 화면 41: 바뀐 돈 가운데 넣은 돈이 얼마인지 */
        var fw = flowSet(s.a.name, cur.date), fb = el('button', 'flB' + (fw !== null ? ' on' : ''), fw === null ? '넣은 돈' : (fw < 0 ? '뺀 돈 ' : '넣은 돈 ') + short(Math.abs(fw))); fb.type = 'button'; fb.id = 'flowB';
        fb.setAttribute('aria-label', fw === null ? '이 가운데 넣은 돈 적기' : (fw < 0 ? '뺀 돈 ' : '넣은 돈 ') + fmt(Math.abs(fw)) + '원. 누르면 고쳐요'); fb.onclick = function () { if (!busy) { openFlow(s.a, s.prev, s.v, cur.date, function () { if (stage === 'step') { paintStep(); } }); } }; dl.appendChild(fb);
      }
    }
    var j = bigJump(s.v, s.prev, s.a.name);
    $('wn').textContent = j && !typing && !s.op && !s.qm || (j && s.ask && s.okV === s.v) ? j : ''; /* 수량을 누르는 중(0.까지)에도 뜨지 않게 */
    /* 화면 30: 0을 하나 더 쳤을 때는 누르는 바로 그때 알려요(지난번의 5배 넘게) */
    var t10 = typing && !s.op && !s.qm && tenX(s) > 1;
    if (t10) { $('wn').textContent = j; if (!s.told) { s.told = true; buzz([12, 50, 12]); } } else if (!typing) { s.told = false; }
    $('card').classList.toggle('qm', !!s.qm); /* 경고는 누르는 중이 아니라 다 넣고 나서 알려요 */
    var ch = $('chips'), chK = at + '|' + (s.op || '') + '|' + (s.qm ? 1 : 0) + (qSat ? 1 : 0); ch.classList.toggle('now', ch.dataset.k !== undefined && ch.dataset.k !== chK); ch.dataset.k = chK; ch.textContent = '';
    var chip = function (t, v, aria) { var b = el('button', 'chip', t); b.type = 'button'; if (aria) { b.setAttribute('aria-label', aria); } b.onclick = function () { setV(v, true); }; ch.appendChild(b); return b; };
    if (s.prev !== null) { /* 22.10: 늘 맨 앞 같은 자리(수량 넣는 동안엔 쉬게만 해요). 지난번 값에 더하기·빼기: 누른 뒤 숫자판으로 더할(뺄) 금액을 넣어요 */
      ['+', '-'].forEach(function (o) {
        var b = el('button', 'chip op', o === '+' ? '+' : '−'); b.type = 'button'; /* 22.8.13: 칸 한 줄에 들어가게 기호만(읽기 이름은 그대로) */
        b.setAttribute('aria-pressed', s.op === o ? 'true' : 'false'); b.setAttribute('aria-label', '지난번 값 ' + fmt(s.prev) + '원에서 ' + (o === '+' ? '더하기' : '빼기'));
        b.onclick = function () { if (s.op === o) { opEnd(s); paintStep(); return; } opStart(s, o); };
        b.disabled = !!s.qm; ch.appendChild(b);
      });
    }
    if (isBtc(s.a)) { /* A8: 비트코인은 수량으로도 넣어요 */
      /* 화면 40: '금액으로·사토시로'처럼 누르면 바뀔 말 대신, 지금 무엇으로 넣는지 보이는 고르기 */
      var us = el('div', 'unit'); us.setAttribute('role', 'group'); us.setAttribute('aria-label', '넣는 단위');
      [['won', '원'], ['btc', 'BTC'], ['sat', '사토시']].forEach(function (z) {
        var k = z[0], on = k === 'won' ? !s.qm : !!s.qm && (k === 'sat') === qSat; if (k === 'sat' && !s.qm) { return; } /* 사토시는 수량으로 넣을 때만 */
        var qb = el('button', k === 'won' ? 'won' : k === 'sat' ? 'sat' : 'qm', z[1]); qb.type = 'button'; qb.setAttribute('aria-pressed', on ? 'true' : 'false');
        qb.setAttribute('aria-label', k === 'won' ? '원으로 넣기' : k === 'btc' ? 'BTC, 비트코인 수량으로 넣기, 업비트 시세로 금액을 셈해요' : '사토시로 넣기, 1억 사토시가 1비트코인이에요');
        qb.onclick = function () {
          if (on) { return; }
          if (k === 'won') { if (qtyWait(s)) { s.qty = ''; } qtyEnd(s); typing = false; paintStep(); return; }
          if (s.qm) { qtyUnit(s); return; } qtyStart(s);
        };
        us.appendChild(qb);
      });
      ch.appendChild(us);
      if (s.qm) {
        if (!btc.p && !btc.wait) { var rt = el('button', 'chip', '시세 다시'); rt.type = 'button'; rt.id = 'qRetry'; rt.onclick = function () { qtyPrice(s, true); }; ch.appendChild(rt); }
      }
    }
    if (s.qm) { paintKeys(s); paintBal(r); $('prevBtn').disabled = (!viaList && prevIdx(at) < 0 && !canHome()) || busy; $('nextBtn').disabled = busy; return; }
    if ($('pv')) { $('pv').textContent = pvText(s); }
    if ($('pv') && s.prev === null) { $('pv').disabled = true; $('pv').classList.remove('px', 'back'); }
    var pv = $('pv'); if (pv && s.prev !== null) { var back = s.v !== s.prev; pv.classList.toggle('back', back); pv.classList.remove('px'); pv.disabled = !back; pv.setAttribute('aria-label', back ? '지난번 값 ' + fmt(s.prev) + '원으로 되돌리기' : '지난번 값 ' + fmt(s.prev) + '원, 지금과 같아요'); }
    if (s.saved !== null && s.v !== s.saved) { chip('저장한 값', s.saved, '저장해 둔 값 ' + fmt(s.saved) + '원으로'); }
    if (s.sheet !== null && s.v !== s.sheet) { chip('시트 값', s.sheet, '시트에 적어 둔 값 ' + fmt(s.sheet) + '원으로'); }
    if (s.exp !== null && s.v !== s.exp) { chip('예상 ' + short(s.exp), s.exp, '매달 넣는 돈으로 계산한 예상 ' + fmt(s.exp) + '원으로'); }
    var rest = viaList ? 0 : restLeft(), auto = rest ? restAuto().length : 0; /* 22.10: '나머지 그대로'는 늘 맨 끝 오른쪽 */
    if (rest && (!s.op || (s.ov !== null && !s.under))) { var rb = el('button', 'chip rest', isBtc(s.a) && window.innerWidth < 350 ? '나머지' : auto ? '나머지 채우기' : '나머지 그대로'); rb.type = 'button'; rb.setAttribute('aria-label', rb.textContent + ', 남은 자산 ' + rest + '개는 ' + (auto ? '매달 넣는 금액을 더하거나 ' : '') + '지난번 값 그대로 두고 확인으로'); rb.onclick = restAsk; ch.appendChild(rb); }
    paintKeys(s);
    var man = $('kpMan'); if (man) { man.disabled = s.op ? !(s.ohi === null && s.ov !== null && s.ov > 0 && s.ov < 1e9) : !(typing && s.hi === null && s.v !== null && s.v > 0 && s.v < 1e9); }
    paintBal(r);
    $('prevBtn').disabled = (!viaList && prevIdx(at) < 0 && !canHome()) || busy;
    var xb = $('nextBtn'), ask = !!s.ask && s.okV === s.v; xb.disabled = busy; xb.textContent = ask ? '맞아요' : viaList ? '확인' : nextIdx(at) < 0 ? '확인' : '다음'; xb.classList.toggle('warn', ask);
  }
  function paintKeys(s) { /* 수량 넣기 동안 '만' 자리는 소수점이에요 */
    var man = $('kpMan'); if (!man) { return; }
    if (s.qm && qSat) { man.textContent = '000'; man.setAttribute('aria-label', '0 세 개'); man.disabled = !s.qty || s.qty.length > 9; }
    else if (s.qm) { man.textContent = '.'; man.setAttribute('aria-label', '소수점'); man.disabled = (s.qty || '').indexOf('.') >= 0; }
    else if (man.textContent !== '만') { man.textContent = '만'; man.setAttribute('aria-label', '앞 숫자에 만 곱하기'); }
  }
  /* 큰 숫자 맞추기: 카드 폭에 맞게 글자 크기를 정해요(짧은 금액은 크게, 긴 금액은 잘리지 않게). 화면 높이가 낮으면 상한을 낮춰요 */
  function fitBig() {
    var big = $('big'); if (!big || !big.firstChild) { return; }
    var b = big.firstChild, w = big.clientWidth;
    if (!w || big.className.indexOf('empty') >= 0) { b.style.removeProperty('--fs'); return; }
    var u = big.lastChild, uw = u && u.offsetWidth ? u.offsetWidth + 8 : 26;
    var t = b.textContent || '', dg = (t.match(/[0-9]/g) || []).length, em = dg * 0.6 + (t.length - dg) * 0.32 + 0.1;
    var hmax = document.documentElement.classList.contains('fit3') || (window.innerHeight || 800) <= 600 ? 32 : (window.innerHeight || 800) <= 700 ? 38 : 46; /* 22.8.8 사용자 '입력 글자 좀만 줄이자': 56→46 */
    var fs = Math.max(24, Math.min(hmax, Math.floor((w - uw - 4) / Math.max(em, 3))));
    b.style.setProperty('--fs', fs + 'px');
    for (var k = 0; k < 8 && b.scrollWidth > b.clientWidth + 1 && fs > 24; k++) { fs -= 2; b.style.setProperty('--fs', fs + 'px'); } /* 어림이 빗나가면 실제 폭을 보고 줄여요 */
  }
  window.addEventListener('resize', function () { if (stage === 'step') { fitBig(); } });
  function setV(v, fromChip) {
    var s = steps[at];
    if (v !== s.v && (fromChip || !typing)) { mark(s); } /* 화면 30: 되돌리기 */
    if (fromChip) { opEnd(s); qtyEnd(s); }
    s.v = v; s.touched = true; s.hi = null; s.low = ''; typing = !fromChip && v !== null;
    edited = true; confirmArmed = false; earlyArmed = false; updArmed = false;
    if ($('msg').className.indexOf('warn') >= 0 && !(D.checks && D.checks.length)) { say(''); }
    paintStep();
  }
  function kpDigit(dg) {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, dg); return; }
    if (s.op) { opKey(s, dg); return; }
    if (s.hi !== null) { if (s.low.length >= 4) { return; } var lo = (s.low + dg).replace(/^0+(?=\d)/, ''), hi = s.hi; setV(hi * 10000 + Number(lo), false); s.hi = hi; s.low = lo; paintStep(); return; }
    var base = (typing && s.v !== null && s.v !== 0) ? String(s.v) : '';
    var t = base + dg;
    if (t.length > 13) { return; }
    setV(Number(t), false);
  }
  function kpMan() {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, '.'); return; }
    if (s.op) { opKey(s, 'man'); return; }
    if (!typing || s.hi !== null || s.v === null || !(s.v > 0) || s.v >= 1e9) { return; }
    var hi = s.v; setV(hi * 10000, false); s.hi = hi; s.low = ''; paintStep();
  }
  function kpDel() {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, 'del'); return; }
    if (s.op) { opKey(s, 'del'); return; }
    if (s.hi !== null) {
      if (s.low.length) { var lo = s.low.slice(0, -1), hi = s.hi; setV(hi * 10000 + Number(lo || 0), false); s.hi = hi; s.low = lo; paintStep(); return; }
      setV(s.hi, false); return; /* '만'을 누르기 전으로 */
    }
    if (s.v === null) { return; }
    if (!typing) { setV(null, false); typing = false; paintStep(); return; } /* 22.8.13: 불러온 값(아직 안 누름)에서 지우기는 통째로. 숫자를 누르면 어차피 새로 써요 */
    var t = String(s.v).slice(0, -1);
    setV(t === '' ? null : Number(t), false);
    typing = true; paintStep();
  }
  /* 22.8.13 길게 눌러 모두 지우기: 0.5초 누르고 있으면 이 값을 비워요(눌렀다 떼면 하나만) */
  function holdClear(b) {
    var tm = null, fired = false;
    var stop = function () { if (tm) { clearTimeout(tm); tm = null; } };
    b.addEventListener('pointerdown', function () { fired = false; stop(); tm = setTimeout(function () { tm = null; if (stage !== 'step' || busy) { return; } var s = steps[at]; if (s.qm) { if (s.qty) { fired = true; s.qty = ''; qtyApply(s); paintStep(); buzz(12); } return; } if (s.op || s.v === null) { return; } fired = true; if (typing) { mark(s); } setV(null, false); typing = false; paintStep(); buzz(12); }, 500); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { b.addEventListener(t, stop); });
    b.addEventListener('click', function (e) { if (fired) { fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  /* 10 더하기 입력: [+ 더하기]를 누르고 숫자를 넣으면 지난번 값 + 그 금액이 돼요(만도 써요). 다시 누르거나 다른 칩을 누르면 끝나요 */
  function opStart(s, o) { mark(s); qtyEnd(s); s.op = o; s.base = s.prev; s.ov = null; s.ohi = null; s.olow = ''; s.under = false; typing = false; s.v = s.base; s.touched = true; edited = true; confirmArmed = false; earlyArmed = false; buzz(6); paintStep(); }
  function opEnd(s) { s.op = null; s.base = null; s.ov = null; s.ohi = null; s.olow = ''; s.under = false; }
  function opKey(s, k) {
    var ov = s.ov, hi = s.ohi, lo = s.olow;
    if (k === 'man') { if (hi !== null || ov === null || !(ov > 0) || ov >= 1e9) { return; } hi = ov; lo = ''; ov = hi * 10000; }
    else if (k === 'del') {
      if (hi !== null) { if (lo.length) { lo = lo.slice(0, -1); ov = hi * 10000 + Number(lo || 0); } else { ov = hi; hi = null; } }
      else if (ov !== null) { var t0 = String(ov).slice(0, -1); ov = t0 === '' ? null : Number(t0); }
    } else if (hi !== null) { if (lo.length >= 4) { return; } lo = (lo + k).replace(/^0+(?=\d)/, ''); ov = hi * 10000 + Number(lo); }
    else { var t = (ov !== null && ov !== 0 ? String(ov) : '') + k; if (t.length > 13) { return; } ov = Number(t); }
    var res = ov === null ? s.base : s.op === '+' ? s.base + ov : s.base - ov;
    s.under = res < 0; s.ov = ov; s.ohi = hi; s.olow = lo;
    if (!s.under) { s.v = res; }
    s.touched = true; edited = true; confirmArmed = false; earlyArmed = false; updArmed = false;
    paintStep();
  }
  /* 11 나머지 그대로: 이 뒤 자산 중 아직 안 건드린 것은 지난번 값으로 두고 바로 확인 화면으로 */
  function restLeft() {
    if (at >= steps.length - 1) { return 0; }
    return steps.filter(function (x, j) { return j > at && !x.touched; }).length;
  }
  /* 화면 30 자동 납입: 매달 넣는 자산(아직 안 건드렸고 시트에 적어 둔 값이 없는 것)은 지난번 값이 아니라 예상 금액으로 채워요 */
  function autoV(x) { return !x.touched && x.sheet === null && x.saved === null && x.exp !== null && x.v === x.prev && x.exp !== x.v ? x.exp : null; }
  function restAuto() { return steps.filter(function (x, j) { return j > at && autoV(x) !== null; }); }
  function fillAuto(x) { var v = autoV(x); if (v === null) { return false; } mark(x); x.v = v; x.touched = true; edited = true; return true; }
  function restSame() {
    if (busy || stage !== 'step') { return; }
    steps.forEach(function (x, j) { if (j <= at) { return; } if (fillAuto(x)) { return; } if (!x.touched && x.v === null && x.prev !== null && !x.opt) { x.v = x.prev; } });
    sameOk = true; opEnd(steps[at]); buzz(8); showReview();
  }
  /* 22.8.16 사용자 "나머지 그대로 누르면 이 정보가 맞으시나요? 한 번 묻기": 채워질 값을 먼저 보여 주고 '맞아요'에서만 채워요 */
  function restPlan() {
    return steps.map(function (x, j) {
      if (j < at) { return x.touched || (x.v !== null && x.v !== x.prev) ? { n: x.a.name, v: x.v, p: x.prev, k: 'set', opt: x.opt } : { n: x.a.name, v: x.v, p: x.prev, k: x.v === null ? 'empty' : 'same', opt: x.opt }; }
      if (j === at) { return { n: x.a.name, v: x.v, p: x.prev, k: 'now', opt: x.opt }; }
      if (x.touched) { return { n: x.a.name, v: x.v, p: x.prev, k: 'set', opt: x.opt }; }
      var av = autoV(x); if (av !== null) { return { n: x.a.name, v: av, p: x.prev, k: 'auto', opt: x.opt }; }
      var v = x.v !== null ? x.v : (x.prev !== null && !x.opt ? x.prev : null);
      return { n: x.a.name, v: v, p: x.prev, k: v === null ? 'empty' : 'same', opt: x.opt };
    }).filter(function (r) { return r; });
  }
  function restAsk() {
    if (busy || stage !== 'step') { return; }
    preRead(); var plan = restPlan(); buzz(6);
    popOpen('rest', '이대로 저장할까요?', function (body, btns) {
      var ul = el('ul', 'rsL');
      plan.forEach(function (r) {
        var li = el('li', 'rsI' + (r.k === 'now' ? ' now' : ''));
        var rn = el('span', 'rsN', ''); rn.appendChild(aIco(r.n)); rn.appendChild(document.createTextNode(nmOf(r.n))); li.appendChild(rn);
        li.appendChild(el('span', 'rsV' + (r.v === null ? ' none' : ''), r.v === null ? (r.opt ? '비워 둠' : '비어 있어요') : fmt(r.v) + '원'));
        var df = r.v === null || r.p === null || r.p === undefined ? null : r.v - r.p; /* 화면 30: 지난번보다 얼마 바뀌는지 */
        li.appendChild(el('span', 'rsD ' + (df ? cls(df) : ''), df === null ? '' : df === 0 ? '' : sshort(df)));
        ul.appendChild(li);
      });
      body.appendChild(ul);
      var row = el('div', 'pair');
      var ls = popBtn('목록 보기', 'ghost', function () { popClose(true); restSame(); }); ls.id = 'restList'; row.appendChild(ls);
      var ok = popBtn(saveLabel(), 'save', function () { popClose(true); restSame(); onSave(); }); /* 화면 41: 여기서 다 봤으니 한 번에 저장. 크게 바뀐 값이 있으면 확인 화면에서 멈춰 물어요 */
      ok.id = 'restOk'; row.appendChild(ok); btns.appendChild(row);
    });
    setTimeout(function () { var b = $('restOk'); if (b && popKind === 'rest') { try { b.focus(); } catch (x) {} } }, 40);
  }
  var KP = null;
  function kpad() {
    if (KP) { return KP; }
    KP = el('div', 'kp'); KP.setAttribute('role', 'group'); KP.setAttribute('aria-label', '숫자판');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'man', '0', 'del'].forEach(function (k) {
      var b = el('button', 'pk' + (k === 'man' || k === 'del' ? ' fn' : '')); b.type = 'button';
      if (k === 'man') { b.id = 'kpMan'; b.textContent = '만'; b.classList.add('man'); b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); b.onclick = kpMan; }
      else if (k === 'del') { b.id = 'kpDel'; b.setAttribute('aria-label', '하나 지우기, 길게 누르면 모두 지우기'); b.appendChild(delIcon()); b.onclick = kpDel; holdClear(b); } /* 22.8.13: '지우기' 칩 대신 길게 누르기 */
      else { b.textContent = k; b.onclick = function () { kpDigit(k); }; }
      KP.appendChild(b);
    });
    return KP;
  }
  function goTo(j) { if (busy || qtyHold()) { return; } say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn'); showStep(j); }
  function editOne(j) { if (busy || qtyHold()) { return; } viaList = true; goTo(j); } /* 화면 30: 목록에서 한 자산만 고치고 목록으로 */
  /* 화면 30: 지난번의 5배 이상이면 그 배수(+), 1/5 이하면 음수로. 금액 차이가 작으면 0 */
  function tenX(s) {
    if (s.v === null || !(s.v > 0) || !(s.prev > 0) || Math.abs(s.v - s.prev) < warnRule(s.a.name).minDiff) { return 0; }
    var r = s.v / s.prev; return r >= 5 ? r : r <= 0.2 ? -1 / r : 0;
  }
  function tenStop() { /* 자릿수가 달라 보이면 넘어가기 전에 한 번 멈춰요. 같은 값으로 한 번 더 누르면 지나가요 */
    var s = steps[at]; if (stage !== 'step' || !s.touched || s.okV === s.v || !tenX(s)) { return false; }
    s.okV = s.v; s.ask = true; buzz([20, 60, 20]); paintStep(); return true; /* 화면 31: 안내 글 대신 다음 단추가 '맞아요'로 바뀌어요. 지우기 한 번이면 잘못 친 0만 지워져요 */
  }
  function clearWarn() { var t = $('msg').textContent; if (t && t !== WAIT_NOTE && t !== SAVE_WAIT && !(D && D.checks && D.checks.length)) { say(''); } }
  function goNext() {
    if (busy || qtyHold() || tenStop()) { return; } clearWarn();
    var n = viaList ? -1 : nextIdx(at); if (n >= 0) { showStep(n); } else { showReview(); }
  }
  function goPrev() {
    if (busy) { return; }
    if (stage === 'review') { if (listMode()) { if (canHome()) { goHome(); } return; } var l = prevIdx(steps.length); showStep(l < 0 ? 0 : l); return; }
    if (stage === 'step' && qtyHold()) { return; }
    if (stage === 'step' && viaList) { showReview(); return; }
    var pi = stage === 'step' ? prevIdx(at) : -1;
    if (pi >= 0) { showStep(pi); return; }
    if (stage === 'step') { goHome(); return; } /* 화면 25: 첫 자산의 이전은 홈화면(넣은 값이 있으면 한 번 더 물어요) */
    if (stage === 'done') { doneBack(); }
  }

  /* ---------- 화면 30 만기된 돈 옮기기 ----------
     지난 기록에는 있었는데 이번 날짜 전에 끝난 자산은 입력 단계에서 사라져요. 그 돈을 어디로 옮겼는지 한 번 물어서 받는 자산에 더해 둬요.
     - 시트 구조와 서버는 그대로예요. 바뀌는 건 이번 날짜에 넣을 자산 금액(그리고 비어 있으면 메모 한 줄)뿐이고, 저장을 눌러야 시트에 적혀요.
     - 두 번 더해지지 않게: 다시 정하면 먼저 더한 만큼 빼고, 받는 자산에 이미 금액을 적었으면 '이미 들어간 잔액'인지 물어요.
     - 부모님과 나눈 자산은 내 몫과 부모님 몫을 처음부터 두 줄로 나눠요. 정하지 않고 저장하면 한 번 더 물어요. */
  var matDone = Object.create(null), matAsked = false, matMemo = '', matBack = false;
  function matReset() { matDone = Object.create(null); matAsked = false; matMemo = ''; }
  function matList() {
    if (!cur || cur.recorded || !D) { return []; }
    var p = prevOf(cur); if (!p || !YMD.test(p.date || '')) { return []; } var pv = valsOf(p), d = cur.date, out = [];
    allA().forEach(function (a, k) { var v = num(pv[k]); if (v > 0 && a.end && YMD.test(a.end) && a.end >= p.date && a.end < d && active(a, p.date)) { out.push({ a: a, pv: v, date: p.date }); } });
    return out;
  }
  function matLeft() { return matList().filter(function (m) { return !matDone[m.a.name]; }); }
  function stepOf(name) { return steps.filter(function (x) { return x.a.name === name; })[0] || null; }
  function matSoon() {
    if (matAsked || !matLeft().length) { return; } matAsked = true;
    setTimeout(function () { var l = matLeft(); if (l.length && mode === 'edit' && !popKind && !mgOpen && !chartsOpen && !lockMode && !dsOpen && !qOpen && !busy) { openMat(l[0]); } }, 420);
  }
  /* 자산마다 '만기로 더한 돈' 장부(s.mv): v 더한 뒤 금액, was·wasT 더하기 전 모습, L 무엇에서 얼마를 더했는지(순서대로).
     금액을 손으로 고치면(s.v !== s.mv.v) 장부는 쉬고, 그 금액을 그대로 믿어요 */
  function mvLive(s) { return !!s.mv && s.mv.L.length > 0 && s.v === s.mv.v; }
  function mvAdd(s, name, amt) {
    opEnd(s); qtyEnd(s);
    if (!mvLive(s)) { s.mv = { v: null, was: s.v, wasT: s.touched, L: [], h: s.hist.slice() }; }
    mark(s); s.v = (s.v === null ? (s.prev || 0) : s.v) + amt; s.touched = true; s.okV = s.v; s.mv.L.push({ n: name, a: amt }); s.mv.v = s.v;
  }
  function mvCut(s, name) { /* 이 만기에서 더한 만큼만 빼요. 손으로 고친 뒤라면 건드리지 않아요 */
    if (!mvLive(s)) { if (s.mv) { s.mv.L = s.mv.L.filter(function (x) { return x.n !== name; }); } return; }
    s.mv.L = s.mv.L.filter(function (x) { if (x.n !== name) { return true; } s.v -= x.a; return false; }); s.mv.v = s.v; s.okV = s.v;
    /* 되돌리기 기록도 다시 맞춰요: 이미 뺀 만기가 들어 있던 옛 금액으로 돌아가지 않게 */
    s.hist = s.mv.h.slice(); var run = s.mv.was, rt = s.mv.wasT; s.mv.L.forEach(function (x) { if (run !== null && !(s.hist.length && s.hist[s.hist.length - 1].v === run)) { s.hist.push({ v: run, t: rt }); } run = (run === null ? (s.prev || 0) : run) + x.a; rt = true; });
    if (!s.mv.L.length) { s.v = s.mv.was; s.touched = s.mv.wasT; s.okV = undefined; s.mv = null; }
  }
  function matCheck(s) { /* 되돌리기로 더한 돈이 빠졌으면 그 만기는 '아직 안 정함'으로(다른 자산에 나눠 넣은 몫도 함께 빼요) */
    var m = s.mv; if (!m || !m.L.length || s.v === m.v) { return; }
    var l = m.L[m.L.length - 1]; if (s.v !== m.v - l.a && s.v !== m.was) { return; }
    var gone = s.v === m.was ? m.L.map(function (x) { return x.n; }) : [l.n]; m.L = s.v === m.was ? [] : m.L.slice(0, -1); m.v = s.v; if (!m.L.length) { s.mv = null; }
    gone.forEach(matUndo);
  }
  function matUndo(name) {
    if (!matDone[name]) { return; } delete matDone[name];
    steps.forEach(function (x) { mvCut(x, name); });
    if (matMemo && cur && cur.memoNew === matMemo) { delete cur.memoNew; } matMemo = '';
  }
  function matWhere(d) { var o = []; d.rows.forEach(function (r) { var t = r.to === '-' ? '쓴 돈' : nmOf(r.to); if (o.indexOf(t) < 0) { o.push(t); } }); return o.join(', '); }
  function matRows(wrap) {
    matList().forEach(function (m) {
      var d = matDone[m.a.name], b = el('button', 'rr mat' + (d ? '' : ' flag')); b.type = 'button'; b.onclick = function () { if (!busy) { openMat(m); } };
      var nm = el('span', 'n', ''); nm.appendChild(aIco(m.a.name)); nm.appendChild(document.createTextNode(nmOf(m.a.name))); b.appendChild(nm);
      b.appendChild(el('span', 'v', fmt(m.pv))); b.appendChild(el('span', 's', dshort(m.a.end) + ' 만기')); b.appendChild(el('span', 'c', d ? '→ ' + matWhere(d) : '고르기'));
      b.setAttribute('aria-label', nmOf(m.a.name) + ' 만기 ' + fmt(m.pv) + '원, ' + (d ? matWhere(d) + '으로 정함' : '어디로 갔는지 아직 안 정했어요') + '. 누르면 정해요');
      wrap.appendChild(b);
    });
  }
  function openMat(m) {
    var name = m.a.name, old = matDone[name] ? matDone[name].rows.map(function (r) { return { l: r.l, amt: r.amt, to: r.to }; }) : null;
    var mine = Math.round(selfPart(m.a, m.pv, m.date)), rows = old || (mine > 0 && mine < m.pv ? [{ l: '내 몫', amt: mine, to: '' }, { l: '부모님 몫', amt: m.pv - mine, to: '' }] : [{ l: '받은 돈', amt: m.pv, to: '' }]);
    /* 이 만기에서 먼저 더한 금액을 뺀 상태로 셈해요. t = 손으로 적은 금액인지(만기로 더해진 것은 손으로 적은 게 아니에요) */
    var clean = function (st) { if (!mvLive(st)) { return { v: st.v, t: st.touched }; } var own = 0; st.mv.L.forEach(function (x) { if (x.n === name) { own += x.a; } }); return { v: st.mv.L.every(function (x) { return x.n === name; }) ? st.mv.was : st.v - own, t: st.mv.wasT }; };
    var already = false, alTouched = false;
    popOpen('mat', '만기된 돈', function (body, btns) {
      var hd = el('div', 'matH'); hd.appendChild(aIco(name)); var ht = el('div', 'matT'); ht.appendChild(el('b', '', nmOf(name))); ht.appendChild(el('span', '', dlong(m.a.end) + ' · ' + fmt(m.pv) + '원')); hd.appendChild(ht); body.appendChild(hd);
      var box = el('div', 'matB'), note = el('div', 'matN'), chk = el('button', 'mi matC', ''); chk.type = 'button'; chk.setAttribute('role', 'switch');
      chk.appendChild(el('span', 'mt', '적은 금액에 이미 포함')); var sw = el('span', 'sw'); sw.setAttribute('aria-hidden', 'true'); chk.appendChild(sw);
      var paintN = function () {
        var sum = {}, ord = [], tc = false; rows.forEach(function (r) { var st = r.to && r.to.charAt(0) !== '-' ? stepOf(r.to) : null; if (!st) { return; } var c = clean(st); if (c.t) { tc = true; } if (!has(sum, r.to)) { sum[r.to] = { from: c.v === null ? (st.prev || 0) : c.v, add: 0 }; ord.push(r.to); } sum[r.to].add += r.amt || 0; });
        if (!alTouched) { already = tc; } if (!tc) { already = false; }
        chk.classList.toggle('hide', !tc); chk.classList.toggle('on', already); chk.setAttribute('aria-checked', already ? 'true' : 'false');
        note.textContent = ''; ord.forEach(function (t) { var x = sum[t]; note.appendChild(el('p', '', nmOf(t) + ' ' + fmt(x.from) + (already ? '원 그대로' : ' → ' + fmt(x.from + x.add) + '원'))); });
      };
      chk.onclick = function () { alTouched = true; already = !already; buzz(6); paintN(); };
      var paintR = function () {
        box.textContent = '';
        rows.forEach(function (r, j) {
          var w = el('div', 'matR'), lb = el('label', 'fl', r.l), inp = document.createElement('input'), sel = document.createElement('select');
          inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'fi'; inp.autocomplete = 'off'; inp.id = 'matA' + j; lb.htmlFor = inp.id; setVal(inp, r.amt);
          inp.addEventListener('input', function () { var v = readVal(inp); r.amt = v; setVal(inp, v); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} paintN(); popSay(''); });
          sel.className = 'fi'; sel.id = 'matS' + j; sel.setAttribute('aria-label', r.l + '을 받은 곳');
          var op = function (v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
          op('', '받은 곳'); steps.forEach(function (x) { op(x.a.name, nmOf(x.a.name)); }); op('-', '쓴 돈'); if (mgM() && !D.__cache) { op('-new', '+ 새 자산'); }
          sel.value = r.to; sel.addEventListener('change', function () {
            if (sel.value === '-new') { popClose(true); matBack = true; openMg(); if (mgOpen) { mgFresh(); mgPush('add'); } else { matBack = false; } return; }
            r.to = sel.value; paintN(); popSay('');
          });
          w.appendChild(lb); w.appendChild(inp); w.appendChild(sel); box.appendChild(w);
        });
        if (rows.length < 4) { var ad = el('button', 'kb', '+ 나누기'); ad.type = 'button'; ad.id = 'matAdd'; ad.onclick = function () { rows.push({ l: '나눈 돈', amt: null, to: '' }); buzz(6); paintR(); paintN(); $('matA' + (rows.length - 1)).focus(); }; box.appendChild(ad); }
      };
      paintR(); paintN(); body.appendChild(box); body.appendChild(chk); body.appendChild(note);
      var row = el('div', 'pair'); row.appendChild(popBtn('나중에', 'ghost', function () { popClose(true); if (stage === 'review') { showReview(); } }));
      var ok = popBtn('옮기기', 'save', function () {
        var use = rows.filter(function (r) { return r.amt || r.to; }), bad = -1; rows.forEach(function (r, j) { if (bad < 0 && (r.amt || r.to) && (!r.amt || !r.to)) { bad = j; } });
        if (!use.length) { popSay('금액과 받은 곳이 필요해요', 'bad'); return; }
        if (bad >= 0) { popSay(rows[bad].amt ? '받은 곳을 골라 주세요' : '금액을 적어 주세요', 'bad'); $((rows[bad].amt ? 'matS' : 'matA') + bad).focus(); return; }
        var tot = use.reduce(function (a, r) { return a + r.amt; }, 0); if (tot >= m.pv * 5 && !ok.dataset.ok) { ok.dataset.ok = '1'; ok.textContent = '맞아요'; popSay('지난번의 ' + Math.round(tot / m.pv) + '배', 'warn'); return; }
        matUndo(name);
        var out = use.map(function (r) {
          var st = r.to === '-' ? null : stepOf(r.to), q = { l: r.l, amt: r.amt, to: r.to, add: false };
          if (st && !already) { q.add = true; mvAdd(st, name, r.amt); }
          return q;
        });
        matDone[name] = { rows: out }; edited = true; confirmArmed = false; earlyArmed = false;
        if (!memoNow()) { matMemo = memoClean(nmOf(name) + ' 만기 → ' + matWhere(matDone[name])); cur.memoNew = matMemo; }
        buzz(12); popClose(true); if (stage === 'step') { showStep(at); } else { showReview(); }
        var nx = matLeft()[0]; if (nx) { openMat(nx); }
      });
      row.appendChild(ok); btns.appendChild(row);
    });
  }

  /* 확인 화면: 모든 자산을 한눈에. 줄을 누르면 그 자산으로 가요 */
  function showReview() {
    stage = 'review'; typing = false; homeArmed = false; viaList = false;
    var r = totals(), box = $('rows'); box.textContent = '';
    var wrap = el('div', 'rv');
    if (!cur.recorded) { /* 화면 30: 한 줄 도구: 예상 금액 채우기 · 하나씩 넣기 */
      var tl = el('div', 'rvT'), au = steps.filter(function (x) { return autoV(x) !== null; });
      if (au.length) { var ab = el('button', 'kb', '매달 넣는 돈 채우기'); ab.type = 'button'; ab.id = 'autoAll'; ab.onclick = function () { if (busy) { return; } steps.forEach(fillAuto); buzz(8); showReview(); }; tl.appendChild(ab); }
      if (edited) { var nb = el('button', 'kb', '처음부터'); nb.type = 'button'; nb.id = 'draftNo'; nb.onclick = function () { if (busy) { return; } if (!nb.dataset.armed) { nb.dataset.armed = '1'; nb.textContent = '한 번 더 누르면 비워요'; return; } var i0 = optIndex(cur.date); edited = false; delete cur.memoNew; DRAFT.drop(cur.date); steps = []; cur = null; buzz(8); say(''); wantReview = true; openDate(i0, null); }; tl.appendChild(nb); }
      var ob = el('button', 'tbk', '하나씩'); ob.type = 'button'; ob.id = 'toStep'; ob.setAttribute('aria-label', '하나씩 넘기며 넣기'); ob.onclick = function () { if (busy) { return; } prefSet('asset.inMode', 'step'); buzz(6); showStep(firstIdx()); }; tl.appendChild(ob);
      wrap.appendChild(tl);
    }
    matRows(wrap);
    /* 평소엔 안내 상자 없이: 바뀐 줄은 왼쪽 막대와 변화 금액이 알려 줘요(화면 22.7) */
    steps.forEach(function (s, j) {
      var f = bigJump(s.v, s.prev, s.a.name), diff = (s.v === null || s.prev === null) ? null : s.v - s.prev;
      /* B4 지난 기록 고치기: 저장해 둔 값과 다르면 '이전 → 새'로. 변화 금액도 저장한 값 기준 */
      var mod = cur.recorded && s.v !== s.saved && !(s.saved === null && s.opt && s.v === null);
      if (mod && s.saved !== null && s.v !== null) { diff = s.v - s.saved; }
      var b = el('button', 'rr' + (s.v === null ? (s.opt ? ' skip' : ' empty') : f ? ' flag' : mod ? ' chg mod' : diff ? ' chg' : ''));
      b.type = 'button'; b.onclick = function () { editOne(j); };
      var nm = el('span', 'n', ''), sd = soonDays(s.a); nm.appendChild(aIco(s.a.name));
      if (sd >= 0) { var dt = el('span', 'soon'); dt.setAttribute('aria-hidden', 'true'); nm.appendChild(dt); } /* A4: 입력 화면과 같은 점 */
      nm.appendChild(document.createTextNode(nmOf(s.a.name))); b.appendChild(nm);
      b.appendChild(el('span', 'v', s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v)));
      b.appendChild(el('span', 's', s.v === null ? (s.opt ? '' : '') : f ? f : mod ? '이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved)) : ''));
      b.appendChild(el('span', 'c ' + (diff ? cls(diff) : ''), diff === null || diff === 0 ? '' : sshort(diff))); /* 홈화면과 같은 짧은 표기. 정확한 금액은 눌러서 봐요 */
      if (!cur.recorded && !s.touched && !diff && s.v !== null) { b.classList.add('asis'); } /* 아직 안 건드린 지난번 값은 옅게 */
      b.setAttribute('aria-label', s.a.name + (sd >= 0 ? (sd === 0 ? ', 오늘 끝나요' : ', ' + sd + '일 뒤 끝나요') : '') + ' ' + (s.v === null ? (s.opt ? '비워 둠' : '비어 있음') : fmt(s.v) + '원') + (mod ? ', 이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved) + '원') + '에서 바꿈' : diff ? ', 지난번보다 ' + signed(diff) : '') + (f ? ', ' + f : '') + '. 누르면 고쳐요');
      wrap.appendChild(b);
    });
    /* A3: 맨 아래 메모 한 줄 */
    var mt = memoNow(), mb = el('button', 'rr memo' + (memoChanged() ? ' chg mod' : '')); mb.type = 'button'; mb.id = 'memoRow'; mb.onclick = openMemo;
    mb.appendChild(el('span', 'n', '메모')); mb.appendChild(el('span', 'v' + (mt ? '' : ' ph'), mt || '한 줄 남기기'));
    mb.setAttribute('aria-label', mt ? '메모 ' + mt + '. 누르면 고쳐요' : '메모 없음. 누르면 한 줄 남겨요');
    wrap.appendChild(mb);
    box.appendChild(wrap); fitNames(box);
    var btns = $('btns'); btns.textContent = '';
    var row = el('div', 'pair nav');
    row.appendChild(icoBack(goPrev, listMode() ? '홈화면으로' : '마지막 자산으로')); /* 22.8.13: 이전은 작은 화살표 */
    row.appendChild(navBtn('', 'save', 'save', onSave));
    btns.appendChild(row);
    paintReview();
    syncGuard(); fitList(); preRead();
  }
  function paintReview() {
    if (stage !== 'review') { return; }
    var r = totals(); paintBal(r);
    var b = $('save');
    b.textContent = saveLabel(); b.disabled = busy; $('prevBtn').disabled = busy || (listMode() && !canHome());
    b.classList.toggle('warn', (confirmArmed || earlyArmed) && !busy);
    b.classList.toggle('dim', !busy && r.missing > 0);
  }
  function repaint() { if (stage === 'step') { paintStep(); } else if (stage === 'review') { paintReview(); } }

  function onSave() {
    if (busy || !cur || !steps.length || qtyHold()) { return; }
    var r = totals();
    if (r.missing) {
      var j = 0; steps.some(function (s, k) { if (s.v === null && !s.opt) { j = k; return true; } return false; });
      if (stage === 'review') { viaList = true; } showStep(j);
      say('비어 있는 자산 ' + r.missing + '개', 'warn'); return;
    }
    /* 화면 22: 저장한 날(지난 기록 포함)을 열고 아무것도 안 바꿨으면 시트에 다시 쓰지 않아요 */
    /* 확정된 날(지난 날짜·앱으로 저장한 날)만 막아요. 시트에 손으로 다 적어 둔 날짜 전 줄은 그대로 저장해도 '앱 저장'으로 확정돼요 */
    var settled = !!cur.old || cur.fixed === true || (cur.fixed === undefined && cur.recorded);
    if (cur.recorded && settled && !steps.some(function (s) { return s.v !== s.saved; }) && !memoChanged()) { say('바꾼 값이 없어요', 'warn'); return; }
    if (offArmed) { stash(); return; }
    if (oldD(SAVE_MS)) { refresh(); } /* 화면 39: 받은 지 오래됐으면 저장하기 전에 새로 읽어요 */
    if (D.__cache && !flushPend()) { return; } /* 화면 28: 쥐고 있던 서버 값으로 다시 맞춘 뒤 확인을 부탁해요 */
    if (D.__cache && whenFresh({ kind: 'save', snap: saveSnap() })) { say(SAVE_WAIT); return; } /* 화면 28: 받자마자 이어서 저장 */
    if (D.__cache) { /* B1: 서버 값을 못 받은 채(지난번 값으로) 넣었을 때는 바로 쓰지 않고 맡겨요. 올릴 때 시트와 비교해요 */
      if (Q.can()) { stash(); return; }
      say('서버 값을 못 받았어요', 'bad'); retryBtn(); return;
    } /* 인터넷이 안 돼서 한 번 실패한 뒤: 이 폰에 맡겨요 */
    var ahead = settled ? 0 : daysBetween(D.today, cur.date);
    /* 기록일이 한참 남았거나 크게 바뀐 자산이 있으면, 이유를 한 줄로 모아 한 번만 더 물어요(두 번 묻지 않게) */
    var early = ahead > 3, why = [];
    
    r.flags = r.flags.filter(function (f) { return f.s.okV === undefined || f.s.okV !== f.s.v; }); /* 넣을 때 이미 확인한 값은 다시 묻지 않아요 */
    matLeft().forEach(function (m) { why.push(nmOf(m.a.name) + ' 만기 돈 빠짐'); });
    if (!cur.recorded && !sameOk && !r.changed && !steps.some(function (x) { return x.touched; })) { why.push('지난번과 같음'); }
    if (r.flags.length) { why.push('크게 바뀜: ' + r.flags.map(function (f) { return f.s.a.name; }).join(', ')); }
    if ((early || why.length) && !confirmArmed && !earlyArmed) { /* 남은 날은 머리의 D-며칠에 이미 있어요 */
      if (r.flags.length) { confirmArmed = true; } else { earlyArmed = true; }
      repaint();
      say(why.join(' · '), 'warn'); return; /* 무엇을 누를지는 버튼 글자('그래도 저장')가 알려 줘요 */
    }
    var vals = {};
    steps.forEach(function (s) { vals[s.a.name] = s.v; });
    var entry = { date: cur.date, values: vals };
    if (memoChanged()) { entry.memo = cur.memoNew; } /* A3: 바꿨을 때만 보내요(빈 글자 = 메모 지우기) */
    var send = function () {
      busy = true; confirmArmed = false; earlyArmed = false; repaint(); say('');
      call({ action: 'save', entry: entry }).then(function (res) {
        busy = false;
        if (res.ok) { offArmed = false; saved(res.data); buzz(15); return; }
        if (res.error === 'network') { checkSaved(entry, res, send); return; }
        buzz([20, 60, 20]); repaint(); handleFail(res, send);
      });
    };
    withLogin(send);
  }

  /* 화면 39: 저장을 보냈는데 답을 못 받았을 때. 시트에 적혔을 수도 있어서 다시 읽어 보고 말해요 */
  var netFails = 0;
  function savedIn(data, e) { /* 이 값이 시트에 이미 그대로 있는지(빈 값은 서버가 건드리지 않는 칸이라 세지 않아요) */
    if (!data || !Array.isArray(data.options)) { return false; }
    var o = data.options.filter(function (x) { return x && x.date === e.date; })[0]; if (!o || !o.recorded) { return false; }
    var names = data.assets.concat(Array.isArray(data.past) ? data.past : []).map(function (a) { return a.name; }), v = valsOf(o);
    if (!Object.keys(e.values).every(function (n) { var k = names.indexOf(n); return e.values[n] === null || (k >= 0 && num(v[k]) === e.values[n]); })) { return false; }
    return typeof e.memo !== 'string' || memoClean(e.memo) === memoClean(data.memos && has(data.memos, e.date) ? data.memos[e.date] : '');
  }
  function checkSaved(entry, was, again) {
    busy = true; repaint(); say('저장됐는지 확인하는 중');
    call({ action: 'load' }).then(function (res) {
      busy = false;
      if (!res.ok) {
        if (res.error !== 'network') { buzz([20, 60, 20]); repaint(); handleFail(res, again); return; }
        buzz([20, 60, 20]);
        if (Q.can()) { offArmed = true; repaint(); say(was.late || res.late ? '서버 답이 없어요' : '인터넷이 안 돼요', 'warn'); return; }
        repaint(); say(failText(was.late ? was : res) + (DRAFT.can() ? ' 넣던 값은 폰에 남아 있어요' : ''), 'bad'); return;
      }
      takeSess(res); var d = res.data, wasRec = !!(cur && cur.recorded);
      if (savedIn(d, entry)) {
        var o = d.options.filter(function (x) { return x.date === entry.date; })[0]; D = d; var t = recSum(valsOf(o), o.date);
        saved({ date: o.date, values: o.values, pvals: o.pvals, total: t.tot, net: t.net, chg: o.prevNet === null || o.prevNet === undefined ? null : t.net - o.prevNet, mismatch: [], overwrote: wasRec, fixed: o.fixed, read: d, noUndo: true });
        buzz(15); return;
      }
      netFails++; buzz([20, 60, 20]);
      if (cur && curKey(D, cur.date) === curKey(d, cur.date) && swapUnder(d)) { if (netFails > 1 && Q.can()) { offArmed = true; } repaint(); say('저장되지 않았어요. 다시 눌러 주세요', 'warn'); return; }
      applyData(d); say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn');
    });
  }
  function baseOf(o) { var b = {}, cv = valsOf(o); allA().forEach(function (a, k) { b[a.name] = num(cv[k]); }); return b; }
  function stash() {
    if (!Q.can()) { offArmed = false; repaint(); say('로그인이 유지될 때만 폰에 맡길 수 있어요', 'bad'); return; }
    var vals = {}; steps.forEach(function (s) { vals[s.a.name] = s.v; });
    var e = { date: cur.date, values: vals, base: baseOf(cur), recorded: !!cur.recorded, at: Date.now() };
    if (memoChanged()) { e.memo = cur.memoNew; }
    busy = true; repaint();
    Q.add(e).then(function (n) {
      busy = false; offArmed = false; edited = false; DRAFT.drop(e.date); repaint(); buzz(12);
      say('폰에 맡겼어요');
    }, function (err) {
      busy = false; repaint();
      say(err && err.message === 'full' ? '맡긴 기록이 5개라 더 맡길 수 없어요. 인터넷이 되면 먼저 올려 주세요' : Q.count() ? '먼저 맡긴 기록을 읽지 못해 더 맡기지 못했어요. 넣던 값은 그대로 있어요' : '이 폰에 맡기지 못했어요. 이 브라우저가 기기 저장을 막았을 수 있어요', 'bad');
    });
  }
  /* 맡긴 기록 올리기: 불러오기가 끝난 뒤(잠금을 푼 상태) 먼저 물어봐요. 그사이 시트가 바뀐 날은 덮어쓰지 않아요 */
  var qOpen = false, qList = [], qBusy = false, qClrArmed = false, qState = {};
  function qConflict(e) {
    var i = -1; D.options.forEach(function (o, k) { if (o.date === e.date) { i = k; } });
    if (i < 0) { return '시트에 이 날짜 줄이 없어요'; }
    var o = D.options[i], now = baseOf(o), names = allA().map(function (a) { return a.name; }), ch = [];
    Object.keys(e.values).forEach(function (n) { if (names.indexOf(n) < 0 && ch.indexOf(n) < 0) { ch.push(n); } });
    names.forEach(function (n) { if ((has(e.base, n) ? e.base[n] : null) !== now[n]) { ch.push(n); } });
    if (!!o.recorded !== !!e.recorded && !ch.length) { ch.push('저장 여부'); }
    return ch.length ? '그사이 시트가 바뀌었어요: ' + ch.slice(0, 3).join(', ') + (ch.length > 3 ? ' 외' : '') : '';
  }
  function qCheck() {
    if (!Q.count()) { return; }
    if (!authReady()) { return; } /* 화면 39: 로그인이 확인된 뒤에만 읽고, 여기서 지우지는 않아요 */
    Q.list().then(function (l) {
      if (!l.length) { Q.none(); say('맡긴 기록이 이 폰에 남아 있지 않아요. 다시 넣어 주세요', 'warn'); return; } /* 브라우저가 저장 공간을 비운 경우 */
      if (!D || lockMode) { return; }
      var had = l.length; l = l.filter(function (e) { if (!savedIn(D, e)) { return true; } Q.drop(e.date); return false; }); /* 화면 39: 답만 못 받고 이미 저장된 것 */
      if (l.length < had) { say('맡긴 기록 ' + (had - l.length) + '개는 이미 저장돼 있어요'); } if (!l.length) { return; }
      qList = l; qState = {}; l.forEach(function (e) { var w = qConflict(e); if (w) { qState[e.date] = { bad: true, text: w }; } }); openQ(); /* 바뀐 날은 열 때부터 알려요 */
    }, function () { say('맡긴 기록을 못 읽었어요. 앱을 다시 열어 주세요', 'bad'); });
  }
  window.addEventListener('online', function () { if (offArmed) { offArmed = false; repaint(); say('인터넷이 다시 돼요'); } if (Q.count() && D && !lockMode && !qOpen && mode !== 'load') { qCheck(); } }); /* 인터넷이 돌아오면 바로 물어요 */
  function qSay(t, kind) { var m = $('qMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openQ() {
    if (qOpen) { qPaint(); return; }
    qOpen = true; qBusy = false; qClrArmed = false; qSay('');
    closeMenu(); qPaint();
    $('qBox').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    setTimeout(function () { var b = $('qBtns').querySelector('.save') || $('qBtns').firstChild; if (b) { b.focus(); } }, 30);
  }
  function closeQ() { if (!qOpen) { return; } qOpen = false; $('qBox').classList.add('hide'); $('app').removeAttribute('aria-hidden'); $('dateBtn').focus(); }
  /* 맡긴 기록에 무엇이 들었는지 한 줄로: 바로 앞 기록과 다른 자산(최대 2개)과 나머지 개수. 올리기 전에 알아볼 수 있게 */
  function qWhat(e) {
    var o = D && D.options ? D.options.filter(function (x) { return x.date === e.date; })[0] : null, p = o ? prevOf(o) : null;
    if (!p) { return ''; }
    var pv = valsOf(p), ch = [], same = 0;
    allA().forEach(function (a, k) {
      if (!has(e.values, a.name) || e.values[a.name] === null) { return; }
      var b = num(pv[k]);
      if (b !== null && e.values[a.name] !== b) { ch.push(a.name + ' ' + signed(e.values[a.name] - b)); } else { same++; }
    });
    if (!ch.length) { return '지난번과 같은 값'; }
    return ch.slice(0, 2).join(', ') + (ch.length > 2 ? ' 외 ' + (ch.length - 2) + '개' : '') + (same ? ' · 그대로 ' + same + '개' : '');
  }
  function qPaint() {
    var conf = qList.filter(function (e) { return qState[e.date] && qState[e.date].bad; }).length;
    $('qP').textContent = conf ? '덮어쓰지 않은 기록이 ' + conf + '개 있어요. 어떻게 할지 골라 주세요.' : '맡겨 둔 기록 ' + qList.length + '개를 올릴까요?';
    var ul = $('qL'); ul.textContent = '';
    qList.forEach(function (e) {
      var li = el('li', 'qI'), st = qState[e.date] || {};
      var n = Object.keys(e.values).filter(function (k) { return e.values[k] !== null; }).length;
      li.appendChild(el('span', 'qD', dlabel(e.date)));
      li.appendChild(el('span', 'qS' + (st.bad ? ' bad' : ''), st.text || (qWhat(e) || ('자산 ' + n + '개')) + (typeof e.memo === 'string' ? (e.memo ? ' · 메모 ‘' + e.memo + '’' : ' · 메모 지움') : '') + ' · ' + (e.recorded ? '덮어쓰기' : '새로 저장')));
      if (st.bad) {
        var row = el('div', 'qR');
        var again = el('button', 'ghost', '앱에서 다시 넣기'); again.type = 'button'; again.onclick = function () { qRedo(e); };
        var drop = el('button', 'ghost', '맡긴 값 버리기'); drop.type = 'button'; drop.onclick = function () { qDrop(e, drop); };
        row.appendChild(again); row.appendChild(drop); li.appendChild(row);
      }
      ul.appendChild(li);
    });
    var bx = $('qBtns'); bx.textContent = '';
    var pend = qList.filter(function (e) { return !(qState[e.date] && qState[e.date].bad); }).length;
    var later = el('button', 'ghost', '나중에'); later.type = 'button'; later.onclick = closeQ;
    var clr = el('button', 'ghost danger', qClrArmed ? '한 번 더 누르면 지워요' : '모두 지우기'); clr.type = 'button';
    clr.onclick = function () { if (!qClrArmed) { qClrArmed = true; qPaint(); return; } Q.wipe(); qList = []; closeQ(); say('맡긴 기록을 이 폰에서 지웠어요'); };
    var up = el('button', 'save', qBusy ? '올리는 중' : '올리기'); up.type = 'button'; up.disabled = qBusy || !pend; up.onclick = qUpload;
    var r = el('div', 'pair three'); r.appendChild(later); r.appendChild(clr); r.appendChild(up); bx.appendChild(r);
    later.disabled = qBusy; clr.disabled = qBusy;
  }
  function qUpload() {
    if (qBusy) { return; }
    qBusy = true; qClrArmed = false; qSay(''); qPaint();
    var todo = qList.filter(function (e) { return !(qState[e.date] && qState[e.date].bad); }), done = 0;
    var next = function () {
      var e = todo.shift();
      if (!e) {
        qBusy = false;
        qList = qList.filter(function (x) { return qState[x.date] && qState[x.date].bad; });
        if (!qList.length) { closeQ(); init(D); buzz(15); say('맡겨 둔 기록 ' + done + '개를 올렸어요'); return; }
        qPaint(); if (done) { qSay(done + '개는 올렸어요'); } return;
      }
      if (savedIn(D, e)) { done++; Q.drop(e.date).then(next); return; }
      var why = qConflict(e);
      if (why) { qState[e.date] = { bad: true, text: why }; next(); return; }
      var en = { date: e.date, values: e.values }; if (typeof e.memo === 'string') { en.memo = memoClean(e.memo); }
      call({ action: 'save', entry: en }).then(function (res) {
        if (res.ok) {
          done++;
          var f = res.data && res.data.read; if (f && Array.isArray(f.options) && Array.isArray(f.assets)) { D = f; setTrend(f); remember(f); }
          Q.drop(e.date).then(next); return;
        }
        qBusy = false; qList = qList.filter(function (x) { return x === e || todo.indexOf(x) >= 0 || (qState[x.date] && qState[x.date].bad); });
        if (/^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/.test(res.error)) { closeQ(); handleFail(res, function () { qCheck(); }); return; }
        qPaint(); qSay(res.error === 'network' ? '아직 인터넷이 안 돼요. 맡긴 기록은 그대로 있어요' : failText(res), 'bad');
      });
    };
    next();
  }
  function qRedo(e) { /* 맡긴 값을 들고 그 날짜를 열어요. 저장하면 맡긴 기록에서 빠져요 */
    var i = -1; D.options.forEach(function (o, k) { if (o.date === e.date) { i = k; } });
    if (i < 0) { qSay('시트에 그 날짜 줄이 없어서 열 수 없어요', 'bad'); return; }
    var carry = {}; allA().forEach(function (a) { if (has(e.values, a.name)) { carry[a.name] = e.values[a.name]; } });
    closeQ(); openDate(i, carry); if (typeof e.memo === 'string') { cur.memoNew = memoClean(e.memo); }
    say('맡긴 값이에요. 시트 값과 비교해 주세요', 'warn');
  }
  function qDrop(e, btn) {
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = '한 번 더 누르면 버려요'; return; }
    Q.drop(e.date).then(function () { qList = qList.filter(function (x) { return x !== e; }); delete qState[e.date]; if (!qList.length) { closeQ(); say('맡긴 값을 버렸어요'); return; } qPaint(); });
  }
  document.addEventListener('keydown', function (e) { if (qOpen && !qBusy && e.key === 'Escape') { closeQ(); } });

  /* 저장한 뒤: 그래프로 바로가기(추이·월 변화·구성)와 저장한 값. [되돌리기] [이전] [처음으로] */
  var lastSave = null;
  function saved(r) {
    busy = false; confirmArmed = false; earlyArmed = false; edited = false; typing = false; mode = 'done'; stage = 'done';
    var fresh = r && r.read && Array.isArray(r.read.options) && Array.isArray(r.read.assets) ? r.read : null;
    lastSave = { date: r.date, fresh: !!fresh }; netFails = 0; DRAFT.drop(r.date);
    if (Q.count()) { Q.drop(r.date); } /* 같은 날짜를 맡겨 둔 기록이 있었다면 이제 필요 없어요 */
    if (fresh) { D = fresh; setTrend(fresh); remember(fresh); } /* 서버 16: 저장 뒤 새 값·그래프 숫자가 함께 와요 */
    else { trendBase = null; trendWait = null; pendingPts = []; rebuildTrend(); setTimeout(function () { getTrend(); }, 300); }
    var ok = !(r.mismatch && r.mismatch.length);
    setTitle(ok ? (r.overwrote ? '덮어써서 저장했어요' : '저장했어요') : '확인이 필요해요', false);
    $('dday').textContent = ok ? dlabel(r.date) : '다르게 들어간 자산: ' + r.mismatch.join(', '); $('dday').className = ok ? 'dday' : 'dday edit';
    var date = r.date;
    doneBody(date, valsOf(r), fresh ? (typeof r.chg === 'number' ? r.chg : null) : undefined);
    var pt2 = cur && cur.date === r.date ? (cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null)) : null;
    showBal(r.net, r.total, r.chg, (pt2 === null || pt2 === undefined) ? null : r.total - pt2);
    var row3 = el('div', 'pair three');
    var undo = navBtn('되돌리기', 'ghost', 'undoBtn', null);
    var back = icoBack(doneBack, '이 날짜 다시 고치기');
    var again = navBtn('홈화면', 'save', 'againBtn', doneHome); /* 화면 25: 처음으로 → 홈화면 */
    row3.className = 'pair three nav'; row3.appendChild(back); if (!r.noUndo) { row3.appendChild(undo); } else { row3.className = 'pair nav'; } row3.appendChild(again); /* 22.8.13: 이전은 화살표로 앞에 */
    $('btns').textContent = ''; $('btns').appendChild(row3);
    /* 서버 17: fixed = 시트가 이 줄을 확정으로 셈(대시보드·그래프에 들어감). 날짜 전 저장인데 확정이 아니면 그날 들어간다고 알려요 */
    var when = r.fixed === false ? dshort(r.date) + '에 반영돼요' : ''; /* 화면 31: 잘 됐을 땐 제목으로 충분해요 */
    say(ok ? when : '시트를 열어 확인해 주세요', ok ? '' : 'bad');
    var ref = { respRow: r.respRow, stamp: r.stamp };
    var doUndo = function () {
      undo.disabled = true; back.disabled = true; undo.textContent = '되돌리는 중';
      call({ action: 'undo', ref: ref }).then(function (res) {
        if (res.ok) { lastSave = null; wantDate = date; init(res.data); say('방금 저장을 되돌렸어요'); return; } /* 고치던 날짜로 돌아가요 */
        undo.disabled = false; back.disabled = false; undo.textContent = '다시 되돌리기';
        handleFail(res, doUndo);
      });
    };
    undo.onclick = function () { withLogin(doUndo); };
    syncGuard(); fitList();
  }
  /* 저장 완료 화면과 홈화면이 같은 몸통을 써요: 그래프로 바로가기 · 넣은 돈/시세·이자/메모 · 자산별 값.
     chg === undefined 이면(저장 뒤 새 값이 안 온 경우) 풀이·메모 없이 값만 보여요 */
  function doneBody(date, rv, chg) {
    var box = $('rows'); box.textContent = '';
    var wrap = el('div', 'dn');
    var mm = chg !== undefined ? memoOf(date) : ''; /* 화면 31: 홈화면엔 자산과 메모만. 넣은 돈·시세는 그래프에 */
    var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss) { wrap.appendChild(ss); }
    if (mm) { var dsp = el('div', 'dsp'); dsp.id = 'dsp'; dsp.appendChild(el('span', 'spT', mm)); wrap.appendChild(dsp); }
    var list = el('div', 'dnl'), before = recList().filter(function (o) { return o.date < date; }).pop() || null; /* 화면 30: 자산마다 지난번보다 얼마 */
    ordSort(allA().map(function (a, k) { return { a: a, k: k }; }), function (x) { return x.a.name; }).forEach(function (x) {
      var a = x.a, k = x.k;
      if (!active(a, date) || rv[k] === null || rv[k] === undefined) { return; }
      var row = el('button', 'row rowB'), dn = el('span', 'n', ''); row.type = 'button'; dn.appendChild(aIco(a.name)); dn.appendChild(document.createTextNode(nmOf(a.name))); row.appendChild(dn);
      var pb = before ? num(before.vals[k]) : null, df = pb === null ? null : rv[k] - pb, vb = el('span', 'v', ''); vb.appendChild(el('span', 'va', hF(rv[k])));
      if (df) { vb.appendChild(el('span', 'vd ' + cls(df), hSH(df))); }
      row.appendChild(vb); row.setAttribute('aria-label', nmOf(a.name) + ' ' + hF(rv[k]) + (mode === 'home' ? vU() : '원') + (df ? ', 지난번보다 ' + hS(df) : df === 0 ? ', 지난번과 같아요' : '') + '. 누르면 이 자산 그래프');
      row.onclick = function () { if (swiped()) { return; } openCharts('trend', a.name); };
      list.appendChild(row);
    });
    wrap.appendChild(list);
    wantAt = date; /* B3: 그래프를 열면 이 날을 짚어요 */
    box.appendChild(wrap);
  }
  function doneBack() { /* 방금 저장한 날짜의 확인 화면으로(값을 고쳐 다시 저장하면 덮어써요) */
    if (!lastSave) { doneHome(); return; }
    wantDate = lastSave.date; wantReview = true;
    if (lastSave.fresh) { say(''); init(D); return; }
    loading('불러오는 중'); say(''); load();
  }
  function doneHome() {
    var f = lastSave && lastSave.fresh; lastSave = null; say('');
    if (f) { init(D); return; }
    load();
  }
  /* ---------- 날짜 고르기 (화면 22~): 위에 해 탭, 아래 3칸 날짜판. 저장한 날짜를 누르면 그 기록을 고쳐요 ---------- */
  var dsOpen = false, dsThen = null, dsYear = '';
  function dsBase() { var h = mode === 'home' ? recList()[homeK] : null; return h ? h.date : cur ? cur.date : ''; } /* 화면 30: 지금 보는 날짜(홈화면이면 보던 기록) */
  function dsYears() { var ys = []; D.options.forEach(function (o) { var y = o.date.slice(0, 4); if (ys.indexOf(y) < 0) { ys.push(y); } }); return ys; }
  function dsTag(o) { var g = daysBetween(D.today, o.date); return o.recorded ? '' : g > 0 ? 'D-' + g : g === 0 ? '오늘' : '빠짐'; }
  /* 15 빠진 기록: 날짜가 지났는데 아직 저장 안 한 날 */
  function missed() { return D && D.options ? D.options.filter(function (o) { return !o.recorded && o.date < D.today; }) : []; }

  function paintYears(focusIt) {
    var ys = dsYears(), box = $('dateYears'); box.textContent = '';
    box.classList.toggle('hide', ys.length < 2);
    $('dateList').setAttribute('role', ys.length < 2 ? 'group' : 'tabpanel');
    ys.forEach(function (y, j) {
      var b = el('button', '', y + '년'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'dateList'); b.dataset.y = y;
      var on = y === dsYear; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      b.onclick = function () { dsYear = y; paintYears(true); paintDates(); };
      b.onkeydown = function (e) {
        var to = e.key === 'ArrowRight' ? j + 1 : e.key === 'ArrowLeft' ? j - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ys.length - 1 : -2;
        if (to === -2) { return; } e.preventDefault(); to = Math.max(0, Math.min(ys.length - 1, to)); dsYear = ys[to]; paintYears(true); paintDates();
      };
      box.appendChild(b);
    });
    if (focusIt) { var f = box.querySelector('[aria-selected="true"]'); if (f) { f.focus(); } }
  }
  function paintDates() {
    var list = $('dateList'); list.textContent = '';
    list.setAttribute('aria-label', dsYear + '년 기록 날짜');
    D.options.forEach(function (o, i) {
      if (o.date.slice(0, 4) !== dsYear) { return; }
      var p = parts(o.date), now = o.date === dsBase(), t = dsTag(o);
      var late = !o.recorded && o.date < D.today;
      var b = el('button', 'dc' + (o.recorded ? ' done' : late ? ' todo miss' : ' todo') + (now ? ' on' : '')); b.type = 'button';
      b.appendChild(el('span', 'd1', p.m + '월 ' + p.d + '일'));
      if (t) { b.appendChild(el('span', 'tag' + (o.recorded ? ' done' : late ? ' miss' : ''), t)); }
      b.setAttribute('aria-label', p.y + '년 ' + dlabel(o.date) + ', ' + (t || '저장함') + (now ? ', 지금 보는 날짜' : ''));
      if (now) { b.setAttribute('aria-current', 'date'); }
      b.onclick = function () { pickDate(i); };
      list.appendChild(b);
    });
  }
  function openDates() {
    if (!D || !D.options || !D.options.length || busy || dsOpen) { return; }
    dsOpen = true;
    var ys = dsYears();
    dsYear = dsBase() ? dsBase().slice(0, 4) : ys[ys.length - 1];
    if (ys.indexOf(dsYear) < 0) { dsYear = ys[ys.length - 1]; }
    paintYears(false); paintDates();
    $('datesMsg').className = 'msg'; $('datesMsg').textContent = edited ? '저장 안 한 날을 고르면 넣던 값도 옮겨요' : '';
    $('dates').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ ds: 1 }, ''); } catch (x) {}
    var list = $('dateList'), on = list.querySelector('.on') || list.firstChild; if (on) { on.focus(); }
  }
  function hideDates() { if (!dsOpen) { return; } dsOpen = false; $('dates').classList.add('hide'); $('app').removeAttribute('aria-hidden'); }
  function closeDates(then) { /* 뒤로 가기 기록을 먼저 지우고(popstate) 그다음 할 일을 해요 */
    if (!dsOpen) { if (then) { then(); } return; }
    var st = history.state;
    if (st && st.ds) { dsThen = then || null; try { history.back(); return; } catch (x) {} }
    hideDates(); if (then) { then(); }
  }
  function touchedMap() { var o = {}; steps.forEach(function (s) { if (s.touched) { o[s.a.name] = s.v; } }); return o; }
  function pickDate(i) {
    /* 넣던 값은 아직 저장 안 한 날짜로만 옮겨요. 저장한 날(지난 기록)로는 옮기지 않아서, 이번 달 값이 옛 기록을 덮지 않아요 */
    if (mode === 'home') { var hd = D.options[i]; closeDates(function () { if (hd.recorded) { showHome(hd.date); } else { openDate(i, null); } $('dateBtn').focus(); }); return; }
    var carry = edited && !D.options[i].recorded ? touchedMap() : null;
    closeDates(function () { if (cur && D.options[i].date === cur.date) { $('dateBtn').focus(); return; } if (carry && cur) { var od = cur.date, om = cur.memoNew; edited = false; cur = null; DRAFT.drop(od); openDate(i, carry); if (typeof om === 'string') { cur.memoNew = om; if (stage === 'review') { showReview(); } } $('dateBtn').focus(); return; } openDate(i, null); $('dateBtn').focus(); });
  }
  $('dateBtn').onclick = openDates;
  $('datesClose').onclick = function () { closeDates(function () { $('dateBtn').focus(); }); };
  $('dates').addEventListener('click', function (e) { if (e.target === $('dates')) { closeDates(null); } });
  document.addEventListener('keydown', function (e) { if (dsOpen && e.key === 'Escape') { e.preventDefault(); closeDates(function () { $('dateBtn').focus(); }); } });

  /* ---------- 폰 뒤로 가기 = 이전 (화면 21~) ----------
     자산 단계 2번째부터·확인 화면에서는 기록을 하나({st:1}) 쌓아 두고, 뒤로 가기가 오면 '이전'을 해요. */
  function needGuard() { return (!chartsOpen && !mgOpen && !lockMode && (menuOpen || !!popKind)) || (mode === 'edit' && ((stage === 'step' && (viaList || prevIdx(at) >= 0 || canHome())) || (stage === 'review' && (!listMode() || canHome())))) || /* 화면 25: 첫 자산에서 뒤로 가기 = 홈화면 */ (mode === 'done' && stage === 'done' && !!lastSave); }
  var lateT = 0;
  function guardLater() { clearTimeout(lateT); lateT = setTimeout(syncGuard, 0); } /* 메뉴를 닫고 바로 다른 창을 여는 일이 많아서 한 박자 뒤에 한 번만 맞춰요 */
  function syncGuard() {
    var need = needGuard();
    if (need && !guard) { try { history.pushState({ st: 1 }, ''); guard = true; } catch (x) {} }
    else if (!need && guard) { guard = false; try { if (history.state && history.state.st) { guardSkip++; history.back(); } } catch (x) {} }
  }
  window.addEventListener('popstate', function () {
    var st = history.state || {};
    if (dsOpen || dsThen) { var f = dsThen; dsThen = null; hideDates(); if (f) { f(); } return; }
    if (chartsOpen && (popKind || goalOpen) && !st.charts) { if (goalOpen) { closeGoal(); } else { popClose(); } try { history.pushState({ charts: 1 }, ''); } catch (x) {} chartKeep = true; return; } /* 화면 31: 그래프 위 작은 창만 닫아요 */
    if (guardSkip > 0) { guardSkip--; if (guard && !st.st) { guard = false; syncGuard(); } return; }
    if (st.st && !guard && !needGuard() && !chartsOpen && !mgOpen) { guardSkip++; try { history.back(); } catch (x) {} return; } /* 남은 빈 칸은 건너뛰어요 */
    if (st.st || st.charts || st.mg || st.ds) { return; }
    if (!guard) { return; }
    guard = false;
    if (lockMode || busy || chartsOpen || mgOpen) { syncGuard(); return; }
    if (popKind) { popClose(); syncGuard(); return; }
    if (qOpen) { closeQ(); syncGuard(); return; }
    if (menuOpen) { if (menuP === 'set') { menuPage('main', 'mSet'); } else { closeMenu(); } syncGuard(); return; }
    goPrev();
    syncGuard();
  });
  /* 컴퓨터 자판: 숫자·지우기·Enter(다음)·좌우 화살표 */
  document.addEventListener('keydown', function (e) {
    if (lockMode || menuOpen || chartsOpen || mgOpen || dsOpen || popKind || qOpen || stale || mode !== 'edit' || busy) { return; }
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) { return; }
    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
    if (stage === 'step') {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); kpDigit(e.key); return; }
      if (e.key === '.' && steps[at] && steps[at].qm) { e.preventDefault(); kpMan(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); kpDel(); return; }
      if (e.key === 'Enter' && !(t && t.tagName === 'BUTTON' && t !== document.body)) { e.preventDefault(); goNext(); return; }
    }
    if ((stage === 'step' || stage === 'review') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault(); if (e.key === 'ArrowRight') { if (stage === 'step') { goNext(); } } else { goPrev(); }
    }
  });

  /* ---------- 그래프 (화면 13부터: 서버는 숫자만 보내고, 그림은 여기서 SVG로 그려요) ---------- */
  var SVGNS = 'http://www.w3.org/2000/svg';
  var YMD = /^\d{4}-\d{2}-\d{2}$/;
  var trend = null, trendWait = null, view = 'trend', selAt = -1, chartsOpen = false;
  /* 화면 22.4: 기간(1년·3년·전체)과 구성 보기 방식(분류별·자산별)은 이 기기에만 기억해요. 말풍선은 짚는 동안만 */
  var range = /^(1|3|all)$/.test(pref('asset.range', 'all')) ? pref('asset.range', 'all') : 'all';
  var mixBy = (function (v) { return v === 'asset' || v === 'card' ? v : 'cat'; })(pref('asset.mixBy', 'cat'));
  function cardOn() { return view === 'mix' && mixBy === 'card' && place === 'see'; }
  var tipOn = false, selA = -1, shownT = null, curA = false;
  function sv(tag, attrs, parent) { var e = document.createElementNS(SVGNS, tag); for (var k in attrs) { if (Object.prototype.hasOwnProperty.call(attrs, k)) { e.setAttribute(k, String(attrs[k])); } } if (parent) { parent.appendChild(e); } return e; }
  function short(v) { /* 축과 짧은 글: 1억 2,345만 → 1.2억, 2,612만 */
    if (v === null || v === undefined || !isFinite(v)) { return '-'; }
    var s = v < 0 ? '−' : '', a = Math.abs(v); if (hid()) { return DASH_S; }
    if (a >= 1e8) { return s + (Math.round(a / 1e7) / 10).toLocaleString('ko-KR') + '억'; }
    if (a >= 1e4) { return s + Math.round(a / 1e4).toLocaleString('ko-KR') + '만'; }
    return s + Math.round(a).toLocaleString('ko-KR');
  }
  function sshort(v) { return (v > 0 && !hid() ? '+' : '') + short(v); }
  /* 반올림한 몫의 합이 100이 되도록 (가장 큰 나머지부터 1씩 더해요) */
  function shares(vals, tot, full) { full = full || 100; /* full 1000이면 소수 한 자리까지 */
    if (!(tot > 0)) { return vals.map(function () { return 0; }); }
    var raw = vals.map(function (v) { return v / tot * full; }), out = raw.map(Math.floor);
    var left = full - out.reduce(function (a, b) { return a + b; }, 0);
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
  function scale(lo, hi, want) { if (!usd()) { return scale0(lo, hi, want); } var q = scale0(lo / FX.r, hi / FX.r, want); return { ticks: q.ticks.map(function (v) { return v * FX.r; }), a: q.a * FX.r, b: q.b * FX.r }; } /* 달러로 볼 땐 달러로 딱 떨어지는 눈금 */
  function scale0(lo, hi, want) { /* 축 범위는 자료에 딱 맞게(위아래 6% 여유), 눈금은 그 안에 든 것만 */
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
    var cats = Array.isArray(d.cats) ? d.cats.filter(function (c) { return c && typeof c.name === 'string' && c.name.length <= 80 && nums(c.values); }).slice(0, 12) : [];
    if (cats.length > 8) { /* 색은 8개까지만: 9번째부터는 '그 밖'으로 합쳐요 */
      var rest = { name: '그 밖', values: d.dates.map(function (_, i) { return cats.slice(7).reduce(function (s, c) { return s + (c.values[i] || 0); }, 0); }) };
      cats = cats.slice(0, 7).concat([rest]);
    }
    return { dates: d.dates.slice(), t: d.dates.map(ms), total: d.total.slice(), net: d.net.slice(), parent: d.parent.slice(), month: d.month.slice(), cats: cats.map(function (c) { return { name: c.name, values: c.values.slice() }; }) };
  }
  /* 화면 21~: 그래프 = 확정 기록(trendBase, '차트데이터' 시트) + 아직 날짜가 안 된 저장(pendingPts, 서버 16이 보냄).
     저장하면 서버가 새 숫자를 함께 돌려줘서 다시 받지 않고 바로 다시 그려요. 예정 점은 점선·빈 점으로 구분해요. */
  var trendBase = null, pendingPts = [], trendErr = '';
  function cleanPending(list) {
    if (!Array.isArray(list)) { return []; }
    return list.filter(function (p) { return p && typeof p.date === 'string' && YMD.test(p.date) && num(p.total) !== null && num(p.net) !== null; }).slice(-3).map(function (p) {
      var cats = {};
      if (p.cats && typeof p.cats === 'object' && !Array.isArray(p.cats)) {
        Object.keys(p.cats).slice(0, 40).forEach(function (n) { if (n.length <= 80 && num(p.cats[n]) !== null) { cats[n] = p.cats[n]; } });
      }
      return { date: p.date, total: p.total, net: p.net, parent: num(p.parent) !== null ? p.parent : p.total - p.net, month: num(p.month), cats: cats };
    });
  }
  function mergeTrend(base, pend) {
    if (!base) { return null; }
    var T = { dates: base.dates.slice(), t: base.t.slice(), total: base.total.slice(), net: base.net.slice(), parent: base.parent.slice(), month: base.month.slice(),
      cats: base.cats.map(function (c) { return { name: c.name, values: c.values.slice() }; }), est: base.dates.map(function () { return false; }) };
    var lastD = T.dates[T.dates.length - 1], known = {};
    T.cats.forEach(function (c) { known[c.name] = true; });
    (pend || []).forEach(function (p) {
      if (p.date <= lastD) { return; } /* 이미 확정된 날짜(또는 순서가 어긋난 것)는 시트 쪽 숫자를 그대로 써요 */
      T.dates.push(p.date); T.t.push(ms(p.date)); T.total.push(p.total); T.net.push(p.net); T.parent.push(p.parent); T.month.push(p.month); T.est.push(true);
      var rest = 0, hasRest = false; /* 색이 8개를 넘어 '그 밖'으로 합친 분류 */
      Object.keys(p.cats).forEach(function (n) { if (!known[n]) { rest += p.cats[n]; hasRest = true; } });
      T.cats.forEach(function (c) { c.values.push(has(p.cats, c.name) ? p.cats[c.name] : (c.name === '그 밖' && hasRest ? rest : null)); });
      lastD = p.date;
    });
    return T;
  }
  function rebuildTrend() {
    trend = mergeTrend(trendBase, pendingPts);
    if (chartsOpen && trend) { draw(); }
  }
  function setTrend(data) { /* load·저장 결과에서: trend가 오면(서버 16) 그걸로, 안 오면(예전 서버) 따로 받은 걸 그대로 */
    pendingPts = cleanPending(data && data.pending);
    if (has(data, 'trend')) {
      var t = data.trend ? cleanTrend(data.trend) : null;
      trendBase = t;
      trendErr = t ? '' : (data.trend ? '그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.' : String(data.trendErr || '').slice(0, 200));
    }
    rebuildTrend();
  }
  function getTrend() { /* 서버 15까지, 또는 서버 16이 그래프 숫자를 못 읽었을 때만 따로 받아요 */
    if (trendBase) { return Promise.resolve({ ok: true }); }
    if (trendWait) { return trendWait; }
    if (!authReady()) { return Promise.resolve({ ok: false, error: 'no_token' }); }
    trendWait = call({ action: 'trend' }).then(function (res) {
      trendWait = null;
      if (!res.ok) { return res; }
      var t = cleanTrend(res.data);
      if (!t) { return { ok: false, error: 'sheet', message: '그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.' }; }
      trendBase = t; trendErr = ''; rebuildTrend(); return { ok: true };
    });
    return trendWait;
  }
  function tangents(pts) { /* 곡선의 점마다 기울기. 그리기(smooth)와 같은 금액 날짜 찾기(sameAs)가 함께 써요 */
    var n = pts.length;
    var dx = [], m = [], t = [], i;
    for (i = 0; i < n - 1; i++) { dx[i] = pts[i + 1][0] - pts[i][0]; m[i] = dx[i] ? (pts[i + 1][1] - pts[i][1]) / dx[i] : 0; }
    t[0] = m[0]; t[n - 1] = m[n - 2];
    for (i = 1; i < n - 1; i++) { t[i] = m[i - 1] * m[i] <= 0 ? 0 : (m[i - 1] + m[i]) / 2; }
    for (i = 0; i < n - 1; i++) {
      if (m[i] === 0) { t[i] = 0; t[i + 1] = 0; continue; }
      var a2 = t[i] / m[i], b2 = t[i + 1] / m[i], q = a2 * a2 + b2 * b2;
      if (q > 9) { var tau = 3 / Math.sqrt(q); t[i] = tau * a2 * m[i]; t[i + 1] = tau * b2 * m[i]; }
    }
    return { dx: dx, t: t };
  }
  function smooth(pts) { /* 점을 잇는 부드러운 곡선(단조 3차). 점과 점 사이에서 위아래로 튀지 않아 값이 부풀어 보이지 않아요 */
    var n = pts.length, f1 = function (v) { return v.toFixed(1); };
    if (!n) { return ''; }
    var d = 'M' + f1(pts[0][0]) + ',' + f1(pts[0][1]);
    if (n === 1) { return d; }
    var g = tangents(pts), dx = g.dx, t = g.t, i;
    for (i = 0; i < n - 1; i++) {
      if (!dx[i]) { d += 'L' + f1(pts[i + 1][0]) + ',' + f1(pts[i + 1][1]); continue; }
      var h3 = dx[i] / 3;
      d += 'C' + f1(pts[i][0] + h3) + ',' + f1(pts[i][1] + t[i] * h3) + ' ' + f1(pts[i + 1][0] - h3) + ',' + f1(pts[i + 1][1] - t[i + 1] * h3) + ' ' + f1(pts[i + 1][0]) + ',' + f1(pts[i + 1][1]);
    }
    return d;
  }
  function estPaths(idx, x, y, vals, T0) { /* 확정 점은 실선, 그 뒤 예정 점은 마지막 확정 점에서 이어지는 점선 */
    var solid = [], dash = [], lastFix = -1, T1 = T0 || trend;
    idx.forEach(function (k, j) { if (!T1.est[k]) { solid.push([x(k), y(vals[k])]); lastFix = j; } });
    idx.forEach(function (k) {
      if (!T1.est[k]) { return; }
      if (!dash.length && lastFix >= 0) { dash.push([x(idx[lastFix]), y(vals[idx[lastFix]])]); }
      dash.push([x(k), y(vals[k])]);
    });
    return { solid: smooth(solid), dash: dash.length > 1 ? smooth(dash) : '' };
  }
  function estTag(k, T) { return (T || trend).est[k] ? ' (예정)' : ''; }
  /* 기간 고르기: 마지막 점에서 1년·3년 안의 점만. 점이 2개보다 적으면 전체를 보여요 */
  function inRange(idx, T) {
    if (range === 'all' || idx.length < 3) { return idx; }
    var cut = T.t[idx[idx.length - 1]] - Number(range) * 365.25 * 86400000 - 15 * 86400000;
    var out = idx.filter(function (k) { return T.t[k] >= cut; });
    return out.length >= 2 ? out : idx;
  }
  function tw(t, px) { var w = 0; for (var i = 0; i < t.length; i++) { var c = t.charCodeAt(i); w += (c >= 0xAC00 && c <= 0xD7A3) ? px * 0.93 : c === 32 || c === 160 ? px * 0.3 : px * 0.6; } return w; }
  /* 짚은 곳 말풍선: 손가락에 가리지 않게 점 위에, 위가 모자라면 아래에. 화면 밖으로 나가지 않게 좌우를 맞춰요 */
  function drawTip(svg, f, x, y, l1, l2) {
    if (!tipOn) { return; }
    var w = Math.ceil(Math.max(tw(l1, 12), tw(l2, 15)) + 22), h = 44, gap = 18;
    var tx = Math.min(Math.max(x - w / 2, 2), f.W - w - 2), ty = y - gap - h;
    if (ty < 0) { ty = Math.min(y + gap, f.H - h - 2); }
    if (svg.classList) { svg.classList.add('tipping'); } /* 말풍선이 끝 이름표와 겹치지 않게, 떠 있는 동안 끝 이름표를 숨겨요 */
    var g = sv('g', { 'class': 'tip', 'aria-hidden': 'true' }, svg);
    sv('rect', { x: tx.toFixed(1), y: ty.toFixed(1), width: w, height: h, rx: 10, 'class': 'tipB' }, g);
    sv('text', { x: (tx + 11).toFixed(1), y: (ty + 17).toFixed(1), 'class': 'tipL' }, g).textContent = l1;
    sv('text', { x: (tx + 11).toFixed(1), y: (ty + 35).toFixed(1), 'class': 'tipV' }, g).textContent = l2;
  }
  function tipFade() { var t = $('plot').querySelector('.tip'), v = $('plot').querySelector('svg'); if (t && t.classList) { t.classList.add('out'); } if (v && v.classList) { v.classList.remove('tipping'); } tipOn = false; }
  function plotNote(t) { var p = $('plot'); p.textContent = ''; p.appendChild(el('p', 'note', t)); $('mix').hidden = true; $('keys').textContent = ''; $('stepBox').classList.add('hide'); }
  var chartFrom = null, animNext = false, entering = false, wantAt = '', jumpAt = '';
  function openCharts(v, asset) {
    if (!D || chartsOpen || stale) { return; }
    if (typeof v === 'string') { view = v; selAt = -1; } /* 바로가기 칸: 그 그래프의 가장 최근 점부터 */
    oneA = typeof asset === 'string' ? asset : ''; cmpD = ''; cmpPre = ''; cmpTo = ''; place = 'see'; seeView = 'trend'; selA = -1; jumpAt = wantAt; edArmed = false;
    chartFrom = document.activeElement || null;
    chartsOpen = true; animNext = true;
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
    closeGoal(); if (popKind) { popClose(true); }
    if (!chartsOpen) { return; }
    chartsOpen = false;
    $('charts').classList.add('hide'); $('app').removeAttribute('aria-hidden');
    if (hideStale) { hideStale = false; if (mode === 'home') { showHome(homeK); chartFrom = null; } else if (mode === 'done') { doneHome(); chartFrom = null; } } /* 그래프에서 가리기를 바꿨으면 뒤 화면도 맞춰요 */
    if (!fromBack) { try { if (history.state && history.state.charts) { history.back(); } } catch (x) {} }
    var back = chartFrom; chartFrom = null;
    if (back && back.isConnected !== false && typeof back.focus === 'function' && back !== document.body) { try { back.focus(); return; } catch (x) {} }
    $('chartBtn').focus();
  }
  /* 화면 40: 월 변화는 한 달(30일)로 고친 값이에요. 기록 사이가 한 달과 많이 다르면(12월 16일 → 1월 1일) 실제로 바뀐 금액도 함께 보여요 */
  function monSub(T, i) { if (i < 1) { return ''; } var n = daysBetween(T.dates[i - 1], T.dates[i]); return n >= 27 && n <= 32 ? '' : n + '일 동안 실제 ' + vSH(T.net[i] - T.net[i - 1]); }
  function setHero(label, value, sub) {
    var hv = $('hV'), was = hv.textContent; $('hL').textContent = label;
    if (chartsOpen && entering) { rollText(hv, value, 620, true); } /* 그래프를 열거나 탭을 바꾸면 숫자가 촤르륵 */
    else { stopRoll(hv); hv.textContent = value; if (chartsOpen && was && was !== value && hv.classList) { hv.classList.remove('bump'); void hv.offsetWidth; hv.classList.add('bump'); } }
    var em = 0; String(value).split('').forEach(function (c) { em += /[0-9–$]/.test(c) ? 0.64 : /[+−]/.test(c) ? 0.62 : 0.3; }); hv.style.removeProperty('font-size'); /* 긴 금액은 화살표를 밀지 않게 글씨를 줄여요 */
    var fw = hv.clientWidth, f0 = parseFloat(getComputedStyle(hv).fontSize) || 0; if (fw && em && f0 * em > fw) { hv.style.setProperty('font-size', Math.max(20, Math.floor(fw / em)) + 'px'); }
    var s = $('hS'); s.textContent = ''; (Array.isArray(sub) ? sub : [sub]).forEach(function (x) { if (x) { var q = el('span', ''); String(x).split(' · ').forEach(function (t, j) { q.appendChild(el('i', '', (j ? '· ' : '') + t)); }); s.appendChild(q); } }); }
  function key(kind, cls, text) { var k = el('span', 'key'); var m = el('i', 'mk ' + kind + ' ' + cls); m.setAttribute('aria-hidden', 'true'); k.appendChild(m); k.appendChild(document.createTextNode(text)); return k; }
  function selGet() { return curA ? selA : selAt; }
  function selSet(k) { if (curA) { selA = k; } else { selAt = k; } }
  function pick(list) { /* 보여 줄 수 있는 칸 중 sel에 가장 가까운 것 (자산별 구성은 따로 기억해요: 날짜 줄이 달라서) */
    if (!list.length) { return -1; }
    var s0 = selGet();
    if (s0 < 0 || list.indexOf(s0) < 0) { var best = list[list.length - 1]; if (s0 >= 0) { list.forEach(function (i) { if (Math.abs(i - s0) < Math.abs(best - s0)) { best = i; } }); } selSet(best); }
    return selGet();
  }
  var MONTH_L = 52;
  function frame() { var p = $('plot'); var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.floor(p.clientHeight)); return { W: W, H: H, l: MONTH_L, r: 12, t: 22, b: 24, lab: 2 }; } /* 세 그래프 모두 왼쪽에 눈금 글자 자리를 비워, 선·면이 글자를 덮지 않게 */
  function gridY(svg, f, ticks, y) { /* 가로 눈금선은 그래프 아래에, 눈금 글자는 labelsY로 맨 위에 */
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var yy = Math.round(y(v)) + 0.5; sv('line', { x1: f.l, x2: f.W - f.r, y1: yy, y2: yy, 'class': v === 0 ? 'zero' : '' }, g); });
  }
  function labelsY(svg, f, ticks, y) {
    var g = sv('g', { 'class': 'grid' }, svg);
    ticks.forEach(function (v) { var tx = sv('text', { x: f.l - 8, y: Math.round(y(v)) + 4, 'text-anchor': 'end', 'class': 'tick' }, g); tx.textContent = vAx(v); });
  }
  function yearLabels(svg, f, pts) { /* x축 연도: 너무 붙으면 앞쪽 해를 빼고 최근 해를 남겨요 */
    var g = sv('g', { 'class': 'grid' }, svg), keep = [], nextX = 1e9;
    for (var j = pts.length - 1; j >= 0; j--) { if (nextX - pts[j].x >= 46) { keep.push(pts[j]); nextX = pts[j].x; } }
    keep.reverse().forEach(function (p) { var tx = sv('text', { x: Math.min(Math.max(p.x, f.l), f.W - f.r - 28), y: f.H - 6, 'class': 'tick xt' }, g); tx.textContent = String(p.yy); });
  }
  function yearTicks(svg, f, xs, dates) { /* 해가 바뀌는 첫 칸 */
    var pts = [], lastY = null;
    dates.forEach(function (d, i) { var y = parts(d).y; if (y === lastY) { return; } lastY = y; pts.push({ x: xs(i), yy: y }); });
    yearLabels(svg, f, pts);
  }
  function svgBox(f, label) {
    var svg = sv('svg', { viewBox: '0 0 ' + f.W + ' ' + f.H, width: f.W, height: f.H, role: 'img', 'aria-label': label, 'class': entering ? 'enter' : 'still' });
    var p = $('plot'); p.textContent = ''; p.appendChild(svg); return svg;
  }
  function table(caption, head, rows) {
    var t = $('tbl'); t.textContent = '';
    t.appendChild(el('caption', '', caption));
    var tr = el('tr'); head.forEach(function (h) { tr.appendChild(el('th', '', h)); }); t.appendChild(tr);
    rows.forEach(function (r) { var row = el('tr'); r.forEach(function (c) { row.appendChild(el('td', '', c)); }); t.appendChild(row); });
  }
  function dot(svg, x, y, cls) { var g = sv('g', { 'class': 'sel' }, svg); sv('circle', { cx: x, cy: y, r: 9, 'class': cls.indexOf('tot') >= 0 ? 'glow gt' : 'glow gn' }, g); sv('circle', { cx: x, cy: y, r: 6, 'class': 'ring' }, g); sv('circle', { cx: x, cy: y, r: 4, 'class': cls }, g); }
  function cross(svg, f, x) { sv('line', { x1: x, x2: x, y1: f.t - 6, y2: f.H - f.b, 'class': 'cross' }, svg); }
  function gradient(svg) { /* 순자산 아래 면: 위는 진하고 아래로 갈수록 옅어지는 색 */
    var g = sv('linearGradient', { id: 'gw', x1: 0, y1: 0, x2: 0, y2: 1 }, sv('defs', {}, svg));
    sv('stop', { offset: 0, 'class': 'gs0' }, g); sv('stop', { offset: 1, 'class': 'gs1' }, g);
  }
  /* 화면 29: 지금(가장 최근 기록) 순자산이 과거 언제와 같았는지. 기록 사이는 그려진 곡선을 따라 가장 최근에 지난 날을 찾아요.
     돌려주는 값: { v 금액, t 그날(없으면 null), exact 기록한 날인지, none 'top'(가장 많음)·'low'(가장 적음) } */
  function sameAs(T, idx) {
    var n = idx.length; if (n < 2) { return null; }
    var pts = idx.map(function (k) { return [T.t[k], T.net[k]]; }), v = pts[n - 1][1], g = tangents(pts);
    for (var i = n - 2; i >= 0; i--) {
      var a = pts[i][1], b = pts[i + 1][1];
      if (i < n - 2 && (a - v) * (b - v) < 0) { /* 마지막 칸은 지금 값에서 끝나니 사이에서 다시 만나지 않아요(단조 곡선) */
        var lo = 0, hi = 1, h = g.dx[i];
        for (var q = 0; q < 40; q++) {
          var m = (lo + hi) / 2, m2 = m * m, m3 = m2 * m;
          var y = (2 * m3 - 3 * m2 + 1) * a + (m3 - 2 * m2 + m) * h * g.t[i] + (3 * m2 - 2 * m3) * b + (m3 - m2) * h * g.t[i + 1];
          if ((y - v) * (a - v) > 0) { lo = m; } else { hi = m; }
        }
        return { v: v, t: pts[i][0] + lo * h, exact: false, none: '' };
      }
      if (a === v) { return { v: v, t: pts[i][0], exact: true, none: '' }; }
    }
    return { v: v, t: null, exact: false, none: pts[0][1] < v ? 'top' : 'low' };
  }
  function sameText(s) {
    if (s.none) { return s.none === 'top' ? '지금이 최고' : '지금이 최저'; }
    return dlong(new Date(Math.round(s.t / 86400000) * 86400000).toISOString().slice(0, 10)) + (s.exact ? '' : '쯤') + '과 같음';
  }
  /* 이름표 자리: 점선 위·아래를 훑어 다른 글자와 선에 가장 덜 닿는 곳 */
  function drawSame(svg, f, s, text, x0, x1, yy, mark, lines) {
    var g = sv('g', { 'class': 'sameG' }, svg), w = Math.ceil(tw(text, 12)) + 4, boxes = [];
    [].forEach.call(svg.querySelectorAll('text'), function (n) { try { var b = n.getBBox(); boxes.push([b.x, b.y, b.x + b.width, b.y + b.height]); } catch (e) {} });
    var want = mark === null ? x0 + 6 : Math.min(Math.max(mark - w / 2, x0 + 2), x1 - w), best = null;
    for (var up = 1; up >= 0; up--) {
      var ty = up ? yy - 7 : yy + 16, y1 = ty - 12, y2 = ty + 4;
      if (y1 < 0 || y2 > f.H - f.b) { continue; }
      for (var tx = x0 + 2; tx <= x1 - w; tx += 6) {
        var c = Math.abs(tx - want) * 0.05 + (up ? 0 : 1);
        boxes.forEach(function (b) { if (b[0] < tx + w + 4 && b[2] > tx - 4 && b[1] < y2 && b[3] > y1) { c += 400; } });
        lines.forEach(function (p) { if (p[0] > tx - 3 && p[0] < tx + w + 3 && p[1] > y1 - 2 && p[1] < y2 + 2) { c += 4; } });
        if (!best || c < best.c) { best = { c: c, x: tx, y: ty }; }
      }
    }
    if (mark !== null) { sv('circle', { cx: mark.toFixed(1), cy: yy, r: 4.5, 'class': 'sameP' }, g); }
    if (best) { sv('text', { x: best.x.toFixed(1), y: best.y.toFixed(1), 'class': 'sameT halo' }, g).textContent = text; }
  }
  /* 화면 34 최고점: 분석에서만, 확정 기록 전체에서 가장 높은 곳을 다른 색 원으로. 아래 '최고점보다' 줄에 같은 색 점이 있어요 */
  function peakOf(T) { var p = []; T.net.forEach(function (v, k) { if (v !== null && !T.est[k]) { p.push(k); } }); return p.length < 2 ? -1 : p.reduce(function (m, k) { return T.net[k] >= T.net[m] ? k : m; }, p[0]); }
  /* 화면 34 분석의 달 이름: 가장 최근 기록의 달부터 같은 간격으로, 글자가 붙지 않을 만큼만. 해는 그 해의 첫 이름 아래에 */
  function monthLabels(svg, f, pts) { /* pts = [{ x, y 해, m 달 }] 왼쪽부터 */
    var ms0 = []; pts.forEach(function (q) { var n = q.y * 12 + q.m; if (!ms0.length || ms0[ms0.length - 1].n !== n) { ms0.push({ x: q.x, y: q.y, m: q.m, n: n }); } });
    var last = ms0[ms0.length - 1], keep = ms0;
    [1, 2, 3, 4, 6, 12, 24, 36, 60].some(function (st) { keep = ms0.filter(function (q) { return (last.n - q.n) % st === 0; }); return keep.every(function (q, j) { return !j || q.x - keep[j - 1].x >= 34; }); });
    var g = sv('g', { 'class': 'grid' }, svg), was = 0;
    keep.forEach(function (q) {
      var x = Math.min(q.x, f.W - 13); sv('text', { x: x.toFixed(1), y: f.H - 19, 'text-anchor': 'middle', 'class': 'tick mo' }, g).textContent = q.m + '월';
      if (q.y !== was) { was = q.y; sv('text', { x: x.toFixed(1), y: f.H - 5, 'text-anchor': 'middle', 'class': 'tick yr' }, g).textContent = (q.y % 100) + '년'; }
    });
  }
  function along(pts) { /* 이름표가 선을 피하게, 점 사이를 4px 간격으로 채워요 */
    var out = []; pts.forEach(function (p, j) { if (!j) { out.push(p); return; } var a = pts[j - 1], n = Math.max(1, Math.ceil(Math.max(Math.abs(p[0] - a[0]), Math.abs(p[1] - a[1])) / 4)); for (var q = 1; q <= n; q++) { out.push([a[0] + (p[0] - a[0]) * q / n, a[1] + (p[1] - a[1]) * q / n]); } });
    return out;
  }
  function yearAgo(i, vals, T0) { /* 1년 전 기록(±45일)과 비교 */
    var T1 = T0 || trend, goal = T1.t[i] - 365 * 86400000, best = -1;
    T1.t.forEach(function (t, k) { if (k < i && vals[k] !== null && Math.abs(t - goal) <= 45 * 86400000 && (best < 0 || Math.abs(t - goal) < Math.abs(T1.t[best] - goal))) { best = k; } });
    return best;
  }

  /* 목표: 서버에 하나만 둬요(만 원 단위로 받아 원으로). 달성 예상은 확정 기록 최근 1년의 기울기로 */
  function goalNow() { var g = D ? num(D.goal) : null; return g !== null && g >= 10000 ? g : null; }
  function goalEta(T) {
    var gl = goalNow(); if (gl === null || !T) { return ''; }
    var fx = []; T.dates.forEach(function (_, k) { if (!T.est[k] && T.net[k] !== null) { fx.push(k); } });
    if (!fx.length) { return ''; }
    var last = fx[fx.length - 1];
    if (T.net[last] >= gl) { return '이미 넘었어요'; }
    var win = fx.filter(function (k) { return T.t[last] - T.t[k] <= 366 * 86400000; });
    if (win.length < 3 || T.t[last] - T.t[win[0]] < 90 * 86400000) { return '기록이 더 쌓이면 예상해요'; }
    var n = win.length, mx = 0, my = 0, sxy = 0, sxx = 0;
    win.forEach(function (k) { mx += T.t[k] / n; my += T.net[k] / n; });
    win.forEach(function (k) { var dx = T.t[k] - mx; sxy += dx * (T.net[k] - my); sxx += dx * dx; });
    var slope = sxx > 0 ? sxy / sxx : 0; /* 원/ms */
    if (slope <= 0) { return '최근 1년은 늘지 않았어요'; }
    /* B6: 기울기의 표준오차만큼 빠르게·느리게 잡아 범위로 말해요(점 하나로 말하면 너무 단정해 보여서) */
    var rss = 0, b0 = my - slope * mx; win.forEach(function (k) { var e = T.net[k] - (b0 + slope * T.t[k]); rss += e * e; });
    var se = n > 2 && sxx > 0 ? Math.sqrt(rss / (n - 2) / sxx) : 0, gap = gl - T.net[last], LIM = 50 * 365.25 * 86400000;
    var when = function (sl) { return sl > 0 ? T.t[last] + gap / sl : Infinity; };
    var mid = when(slope), early = when(slope + se), late = when(slope - se);
    if (mid - T.t[last] > LIM) { return '50년 넘게 걸려요'; }
    var ym = function (t) { var d = new Date(t + 9 * 3600000); return { y: d.getUTCFullYear() % 100, m: d.getUTCMonth() + 1 }; }; /* 한국 날짜로 */
    var a = ym(early), b = ym(late);
    if (late - T.t[last] > LIM) { return '이 속도면 ' + a.y + '년 ' + a.m + '월 이후'; }
    if (a.y === b.y && a.m === b.m) { return '이 속도면 ' + a.y + '년 ' + a.m + '월쯤'; }
    return '이 속도면 ' + a.y + '년 ' + a.m + '월~' + (a.y === b.y ? '' : b.y + '년 ') + b.m + '월쯤';
  }
  var goalOpen = false, goalBusy = false, goalBack = null, goalClrArmed = false;
  function goalSay(t, kind) { var m = $('goalMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openGoal() {
    if (!D || goalOpen) { return; }
    goalOpen = true; goalBusy = false; goalClrArmed = false; goalBack = document.activeElement || null;
    var gl = goalNow();
    $('goalIn').value = gl === null ? '' : String(Math.round(gl / 10000));
    $('goalClr').classList.toggle('hide', gl === null); $('goalClr').textContent = '목표 지우기';
    goalHint(); goalSay('');
    $('goalBox').classList.remove('hide'); $('charts').setAttribute('aria-hidden', 'true');
    setTimeout(function () { try { $('goalIn').focus(); } catch (x) {} }, 30);
  }
  function closeGoal() {
    if (!goalOpen) { return; }
    goalOpen = false; $('goalBox').classList.add('hide'); $('charts').removeAttribute('aria-hidden');
    var to = goalBack; goalBack = null; if (to && to.focus && to.offsetParent !== null) { try { to.focus(); } catch (x) {} } else { $('plot').focus(); }
  }
  function goalVal() { /* 만 원 단위 숫자만. 1만 원 ~ 10억 만 원(10조 원) */
    var t = String($('goalIn').value || '').replace(/[,\s]/g, '');
    if (!/^\d{1,9}$/.test(t)) { return null; }
    var v = +t; return v >= 1 ? v * 10000 : null;
  }
  function goalHint() { /* 지금 목표 그대로면 달성 예상도 함께(22.9: 그래프 위 목표 글에서 옮김) */
    var v = goalVal(), eta = v !== null && v === goalNow() ? goalEta(trend) : '';
    $('goalHint').textContent = v === null ? '만 원 단위로 적어요. 3억이면 30000' : '= ' + fmt(v) + '원' + (eta ? ' · ' + eta : '');
  }
  function goalSend(v) {
    if (goalBusy) { return; }
    if (whenFresh({ kind: 'goal', fn: function () { if (goalOpen) { goalSend(v); } else { goalBusy = false; } } })) { goalSay('새 값 받는 중'); return; } /* 화면 28 */
    goalBusy = true; goalSay(v === null ? '지우는 중' : '정하는 중');
    var run = function () {
      call({ action: 'goal', goal: v }).then(function (res) {
        goalBusy = false;
        if (!res.ok) {
          if (/^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/.test(res.error)) { closeGoal(); handleFail(res, function () { openGoal(); }); return; }
          goalSay(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 목표를 정할 수 있어요.' : failText(res), 'bad'); buzz([20, 60, 20]); return;
        }
        D.goal = res.data && res.data.goal !== undefined ? res.data.goal : v; if (pendFresh) { pendFresh.goal = D.goal; } /* 화면 28: 쥐고 있던 새 값에도 */
        buzz(12); closeGoal(); animNext = false; draw();
      });
    };
    if (!withLogin(run)) { goalBusy = false; goalSay(''); }
  }
  $('goalIn').addEventListener('input', function () { goalHint(); goalSay(''); });
  $('goalIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('goalOk').click(); } });
  $('goalOk').onclick = function () { var v = goalVal(); if (v === null) { goalSay('숫자로 적어 주세요', 'bad'); return; } goalSend(v); };
  $('goalClr').onclick = function () {
    if (!goalClrArmed) { goalClrArmed = true; $('goalClr').textContent = '한 번 더 누르면 지워요'; return; }
    goalSend(null);
  };
  $('goalNo').onclick = closeGoal;
  document.addEventListener('keydown', function (e) { if (goalOpen && e.key === 'Escape') { e.stopPropagation(); closeGoal(); } }, true);

  /* ---------- 화면 30: 자산 하나만 보기 · 두 날짜 비교 · 다가오는 날 선 ---------- */
  var oneA = '', cmpD = '', axT1 = 0;
  function oneTrend(name) { /* 자산 하나의 기록(적은 금액 그대로, 부모님 몫 포함). 날짜 순서는 자산별 구성과 같아요 */
    var k = -1; allA().forEach(function (a, j) { if (a.name === name && k < 0) { k = j; } }); if (k < 0) { return null; }
    var ops = recOps(); if (!ops.length) { return null; }
    var v = ops.map(function (o) { return num(valsOf(o)[k]); });
    return { dates: ops.map(function (o) { return o.date; }), t: ops.map(function (o) { return ms(o.date); }), est: ops.map(function (o) { return o.fixed === false; }), net: v, total: v, parent: v };
  }
  function recOps() { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded; }); }
  function paintHead() { /* 화면 31: 머리 제목이 곧 고르기. 추이에서만 자산을 골라요 */
    var b = $('whatK'), on = view === 'trend', t = on && oneA ? nmOf(oneA) : view === 'mix' ? '총합' : '순자산';
    var w = $('whatT'); w.textContent = t; w.style.removeProperty('font-size'); for (var z = 20; z >= 13 && w.scrollWidth > w.clientWidth + 1; z--) { w.style.setProperty('font-size', z + 'px'); } b.disabled = !on; b.setAttribute('aria-label', on ? t + ', 누르면 다른 자산' : t);
  }
  function openWhat() {
    popOpen('what', '자산 고르기', function (body) {
      var ul = el('div', 'whL'), ops = recOps(), add = function (name, text, v) {
        var b = el('button', 'mi whI', ''); b.type = 'button'; b.setAttribute('aria-pressed', oneA === name ? 'true' : 'false');
        if (name) { b.appendChild(aIco(name)); } b.appendChild(el('span', 'mt', text)); b.appendChild(el('span', 'whV', v));
        b.onclick = function () { popClose(true); if (oneA !== name) { if (place === 'cmp') { cmpTo = (shownT || trend).dates[selGet()] || ''; } else { cmpD = ''; } oneA = name; selA = -1; selAt = -1; animNext = true; buzz(8); draw(); } var w = $('whatK'); if (w) { w.focus(); } }; ul.appendChild(b);
      };
      var ln = -1; trend.net.forEach(function (v, k) { if (v !== null) { ln = k; } });
      add('', '순자산', ln >= 0 ? vH(trend.net[ln]) : '');
      ordSort(allA().map(function (a, k) { return { a: a, k: k }; }), function (x) { return x.a.name; }).forEach(function (x) {
        var vs = ops.map(function (o) { return num(valsOf(o)[x.k]); }).filter(function (v) { return v !== null; }); if (!vs.length || !x.a.name) { return; }
        add(x.a.name, nmOf(x.a.name), vH(vs[vs.length - 1]));
      });
      body.appendChild(ul);
    });
  }
  /* ---------- 화면 32 두 날짜 비교 ----------
     그래프에 손잡이가 둘 있어요. 짚거나 끌면 가까운 쪽이 따라오고, 두 손가락을 대면 바로 두 날을 비교해요.
     cmpD = 첫째 손잡이의 날짜, 고른 날(sel) = 둘째 손잡이, cmpAct = 화살표가 움직이는 손잡이, cmpFrom = 비교하는 동안 보이는 첫날 */
  var cmpAct = 'b', cmpFrom = 0, cmpPre = '', cmpTo = '';
  /* 화면 33: 통계를 두 곳으로 나눠요. see = 그래프 보기(추이·월 변화·구성), cmp = 분석(두 날짜 비교와 이유). 맨 아래 막대로 오가요 */
  var place = 'see', seeView = 'trend';
  function goPlace(w) {
    if (w === place) { return; }
    buzz(8); tipOn = false; animNext = true;
    if (w === 'cmp') {
      var T = shownT || trend, d = T.dates[selGet()], far = shown.length && selGet() !== shown[shown.length - 1];
      seeView = view; place = 'cmp'; cmpD = ''; cmpTo = ''; if (view !== 'trend') { oneA = ''; }
      if (far && d) { var L = []; T.dates.forEach(function (x, k) { if (trend.dates.indexOf(x) >= 0 && (T.net ? T.net[k] !== null : true)) { L.push(x); } }); var q = L.indexOf(d); if (q > 0) { cmpD = L[q - 1]; cmpTo = d; cmpPre = ''; } } /* 지난 날을 보고 있었으면 그날과 바로 앞 기록 */
      view = 'trend';
    } else { place = 'see'; cmpD = ''; cmpTo = ''; selAt = -1; selA = -1; view = seeView; }
    draw();
  }
  function prePref() { var v = pref('asset.cmpPre', 'prev'); return /^(prev|6|12|year|all)$/.test(v) ? v : 'prev'; }
  function cmpReady(T, all) { /* 분석을 처음 열 때·자산을 바꿀 때: 보던 두 날짜가 있으면 그대로, 없으면 지난번에 고른 기간 */
    var a = T.dates.indexOf(cmpD), b = cmpTo ? T.dates.indexOf(cmpTo) : selGet();
    if (a >= 0 && b >= 0 && a !== b && all.indexOf(a) >= 0 && all.indexOf(b) >= 0) { if (cmpTo) { cmpTo = ''; cmpSet(a, b, cmpPre); } return; }
    cmpTo = ''; var p = cmpPre || prePref(), k = cmpBase(T, all, p); if (k < 0) { p = 'all'; k = all[0]; } cmpSet(k, all[all.length - 1], p);
  }
  function cmpList() { var T = shownT || trend, o = []; T.net.forEach(function (v, k) { if (v !== null && T.total[k] !== null) { o.push(k); } }); return o; }
  function cmpOpen(a, b, pre) { cmpSet(a, b, pre); draw(); }
  function cmpSet(a, b, pre) { /* a·b = 점 번호. 두 날이 너무 붙지 않게, 사이 간격에 맞춰 앞쪽을 조금 더 보여 줘요 */
    var T = shownT || trend, L = cmpList(), lo = Math.min(a, b), hi = Math.max(a, b), pos = L.indexOf(lo), span = T.t[hi] - T.t[lo];
    var f = L[Math.max(0, Math.min(pos - 1, L.length - 6))]; cmpFrom = Math.min(T.t[f], T.t[lo] - span * 0.15);
    cmpD = T.dates[a]; selSet(b); cmpAct = a < b ? 'a' : 'b'; cmpPre = pre || ''; tipOn = false; animNext = false;
  }
  function cmpBase(T, L, pre) { /* 미리 정한 기간의 첫 점. 맞는 기록이 없으면 -1 */
    var last = L[L.length - 1]; if (L.length < 2) { return -1; } if (pre === 'all') { return L[0]; } if (pre === 'prev') { return L[L.length - 2]; } if (typeof pre === 'string' && pre !== 'year') { pre = Number(pre); }
    if (pre === 'year') { var y = parts(T.dates[last]).y, r = -1; L.forEach(function (k) { if (parts(T.dates[k]).y < y) { r = k; } }); return r; }
    var goal = T.t[last] - pre * 30.4375 * 86400000, best = -1; L.forEach(function (k) { if (k !== last && (best < 0 || Math.abs(T.t[k] - goal) < Math.abs(T.t[best] - goal))) { best = k; } });
    return Math.abs(T.t[best] - goal) <= 45 * 86400000 ? best : -1;
  }
  function cmpMove(k) { /* 움직이는 손잡이를 k로. 두 손잡이는 같은 날에 겹치지 않아요 */
    var T = shownT || trend, a = T.dates.indexOf(cmpD), b = selGet(), me = cmpAct === 'a' ? a : b, ot = cmpAct === 'a' ? b : a;
    if (k < 0 || k === me || k === ot) { return false; } if (cmpAct === 'a') { cmpD = T.dates[k]; } else { selSet(k); } cmpPre = ''; return true;
  }
  function cmpNear(clientX) { var T = shownT || trend, a = T.dates.indexOf(cmpD), b = selGet(), k = nearestAt(clientX), pa = shown.indexOf(a), pb = shown.indexOf(b), pk = shown.indexOf(k); if (pa !== pb && pk >= 0) { cmpAct = Math.abs(pk - pa) < Math.abs(pk - pb) || (Math.abs(pk - pa) === Math.abs(pk - pb) && cmpAct === 'a') ? 'a' : 'b'; } return k; }
  function cmpRow() { /* 그래프 아래 줄: 비교 중엔 기간 대신 미리 정한 비교 */
    var on = place === 'cmp' && !!cmpD, box = $('cmpP'); $('rng').classList.toggle('hide', place === 'cmp' || cardOn()); box.classList.toggle('hide', !on); if (!on) { return; }
    var T = shownT || trend, L = cmpList(); box.textContent = '';
    [['prev', '지난번'], ['6', '6달'], ['12', '1년'], ['year', '올해'], ['all', '처음']].forEach(function (o) {
      var base = cmpBase(T, L, o[0]), b = el('button', '', o[1]); b.type = 'button'; b.disabled = base < 0; b.dataset.p = o[0];
      b.setAttribute('aria-pressed', cmpPre === o[0] ? 'true' : 'false'); b.setAttribute('aria-label', (o[0] === 'all' ? '처음 기록' : o[0] === 'year' ? '지난해 마지막 기록' : o[0] === 'prev' ? '바로 앞 기록' : o[1] + ' 전') + '과 지금 비교');
      b.onclick = function () { buzz(8); prefSet('asset.cmpPre', o[0]); cmpOpen(base, L[L.length - 1], o[0]); var n = box.querySelector('[data-p="' + o[0] + '"]'); if (n) { n.focus(); } }; box.appendChild(b);
    });
  }
  function cmpHead(T, lo, hi, c) { /* 큰 숫자 위 두 날짜: 누르면 그쪽 손잡이를 화살표로 옮겨요 */
    var p = $('hL'); p.textContent = '';
    [lo, hi].forEach(function (k, j) {
      var who = k === c ? 'a' : 'b', b = el('button', 'cmpDt', dlong(T.dates[k])); b.type = 'button'; b.setAttribute('aria-pressed', cmpAct === who ? 'true' : 'false'); b.setAttribute('aria-label', dlong(T.dates[k]) + ', ' + (j ? '뒤' : '앞') + ' 날짜 옮기기');
      b.onclick = function () { cmpAct = who; buzz(6); draw(); var q = $('hL').querySelectorAll('button')[j]; if (q) { q.focus(); } };
      if (j) { p.appendChild(el('span', 'cmpAr', '→')); } p.appendChild(b);
    });
  }
  function splitSum(T, lo, hi) { /* 두 날짜 사이의 넣은 돈·시세 합. 하나라도 셈할 수 없으면 null */
    var r = { dep: 0, mkt: 0 }, p = lo;
    for (var k = lo + 1; k <= hi; k++) { if (T.net[k] === null) { continue; } var q = split(T.dates[k], T.net[k] - T.net[p]); if (!q) { return null; } r.dep += q.dep; r.mkt += q.mkt; p = k; }
    return r;
  }
  function compareHero(T, c, i, one) {
    var lo = Math.min(c, i), hi = Math.max(c, i), d = T.net[hi] - T.net[lo], list = $('mix'); list.textContent = ''; list.classList.toggle('enter', entering);
    var mon = (T.t[hi] - T.t[lo]) / 86400000 / 30.4375, pc = T.net[lo] > 0 ? Math.round(d / T.net[lo] * 1000) / 10 : null;
    setHero(dlong(T.dates[lo]) + ' → ' + dlong(T.dates[hi]), d === 0 ? '±0' : vS(d), ['한 달 평균 ' + vSH(d / Math.max(mon, 1)) + (pc === null ? '' : pc >= 300 ? ' · ' + (Math.round(T.net[hi] / T.net[lo] * 10) / 10).toLocaleString('ko-KR') + '배' : ' · ' + (pc > 0 ? '+' : pc < 0 ? '−' : '') + Math.abs(pc).toLocaleString('ko-KR') + '%')]);
    cmpHead(T, lo, hi, c); if (one) { peakRows(T, one, hi); return; }
    var rows = [], sp = splitSum(T, lo, hi), a = optAt(T.dates[lo]), b = optAt(T.dates[hi]);
    if (sp) { rows.push({ k: 'sp', name: '넣은 돈', d: sp.dep }); rows.push({ k: 'sp', name: '시세·이자', d: sp.mkt }); }
    if (a && b) {
      var av = valsOf(a), bv = valsOf(b), df = []; allA().forEach(function (x, k) { var q = (num(bv[k]) || 0) - (num(av[k]) || 0); if (q) { df.push({ k: 'as', name: x.name, d: q }); } });
      df.sort(function (u, v) { return Math.abs(v.d) - Math.abs(u.d); }); rows = rows.concat(df.slice(0, window.innerHeight < 600 ? 1 : window.innerHeight <= 700 ? 2 : 3)); /* 작은 폰은 한 화면에 들어가는 만큼만 */
    }
    if (rows.length) { barRows(list, rows); } else { list.appendChild(el('li', 'cap more', '자산별 기록 없음')); }
    peakRows(T, one, hi);
  }
  function peakRows(T, one, hi) { /* 분석 맨 아래: 뒤 날짜를 최고·최저와 견줘요. 자산 하나면 총합에서 차지하는 몫도 */
    var list = $('mix'), all = []; T.net.forEach(function (v, k) { if (v !== null && !T.est[k]) { all.push(k); } }); if (all.length < 2) { return; }
    var mx = peakOf(T), mn = all.reduce(function (b, k) { return T.net[k] < T.net[b] ? k : b; }, all[0]);
    var ds = function (k) { var p = parts(T.dates[k]); return (p.y % 100) + '년 ' + p.m + '월'; }, o = optAt(T.dates[hi]), tot = o ? recSum(valsOf(o), o.date).tot : 0;
    var add = function (n, m, v, c) { var li = el('li', 'np two st'); li.appendChild(el('span', 'nm', n)); li.lastChild.appendChild(el('span', 'stD', m)); li.appendChild(el('span', 'am' + (c ? ' ' + c : ''), v)); list.appendChild(li); };
    var dx = T.net[hi] - T.net[mx]; add('최고점보다', ds(mx), dx ? vSH(dx) : '지금이 최고', dx ? cls(dx) : ''); var pd = el('i', 'mk pkD'); pd.setAttribute('aria-hidden', 'true'); list.lastChild.firstChild.insertBefore(pd, list.lastChild.firstChild.firstChild); /* 그래프의 원과 같은 색 */
    if (!one) { return; }
    var dn = T.net[hi] - T.net[mn]; add('최저점보다', ds(mn), dn ? vSH(dn) : '지금이 최저', cls(dn)); if (tot > 0) { add('총합에서 차지하는 몫', '', (Math.round(T.net[hi] / tot * 1000) / 10).toLocaleString('ko-KR') + '%'); }
  }
  function memoLine(T, idx, i, one) { /* 메모가 하나라도 있으면 한 줄 자리를 늘 비워 둬요(날짜를 옮길 때 그래프 높이가 흔들리지 않게) */
    var list = $('mix'); list.textContent = ''; list.hidden = one || !idx.some(function (k) { return memoOf(T.dates[k]); }); if (list.hidden) { return; }
    var memo = memoOf(T.dates[i]), li = el('li', 'np memo'), m = el('i', 'mk' + (memo ? ' memo' : '')); m.setAttribute('aria-hidden', 'true'); li.appendChild(m); li.appendChild(el('span', 'nm', memo || '\u00a0')); if (memo) { li.setAttribute('aria-label', '메모: ' + memo); } else { li.setAttribute('aria-hidden', 'true'); } list.appendChild(li);
  }
  /* 다가오는 날: 자산 만기(시트 종료일)와 이 폰에 적어 둔 날(전역 등). 마지막 기록 뒤로는 120일 안, 그래프 폭의 1/4까지만 늘려요 */
  function myDays() { try { var a = JSON.parse(pref('asset.days', '[]')); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.n === 'string' && YMD.test(x.d); }).map(function (x) { return { n: memoClean(x.n).slice(0, 10), d: x.d }; }).filter(function (x) { return x.n; }).slice(0, 5) : []; } catch (x) { return []; } }
  function dayLines(t0, t1) {
    var ext = Math.min(120 * 86400000, Math.max((t1 - t0) * 0.25, 45 * 86400000)), out = [];
    myDays().forEach(function (x) { out.push({ t: ms(x.d), n: x.n }); });
    (D && Array.isArray(D.assets) ? D.assets : []).forEach(function (a) { if (a.end && YMD.test(a.end) && ms(a.end) > t1 && (!oneA || a.name === oneA)) { out.push({ t: ms(a.end), n: nmOf(a.name).replace(/ \(종료\)$/, '') + ' 만기' }); } });
    return out.filter(function (e) { return e.t > t0 && e.t <= t1 + ext; }).sort(function (a, b) { return a.t - b.t; }).slice(0, 8);
  }
  function evNames(svg, f, evs, xt) { /* 이름은 빈자리에만. 자리가 없으면 선만 두고 읽어 주는 말에 남겨요 */
    var boxes = []; [].forEach.call(svg.querySelectorAll('text, .sel'), function (n) { try { var b = n.getBBox(); boxes.push([b.x, b.y, b.x + b.width, b.y + b.height]); } catch (e) {} });
    evs.filter(function (e) { return e.t >= Date.now() - 86400000 || evs.length === 1; }).slice(0, 1).forEach(function (e) { /* 화면 32: 이름은 가장 가까운 하나만, 나머지는 바닥 표시만 */
      var w = tw(e.n, 12) + 4, ex = xt(e.t), done = false;
      [true, false].forEach(function (strict) { /* 먼저 다른 세로선도 피해 보고, 자리가 없으면 글자끼리만 피해요 */
        for (var yy = f.H - f.b - 14; yy > f.t + 8 && !done; yy -= 8) {
          [[ex - 4 - w, 'end', ex - 4], [ex + 4, 'start', ex + 4]].forEach(function (c) {
            if (done || c[0] < f.l || c[0] + w > f.W - 2) { return; }
            var q = [c[0] - 2, yy - 11, c[0] + w + 2, yy + 4];
            if (boxes.some(function (b) { return b[0] < q[2] && b[2] > q[0] && b[1] < q[3] && b[3] > q[1]; }) || (strict && evs.some(function (o) { var ox = xt(o.t); return o !== e && ox > q[0] && ox < q[2]; }))) { return; }
            sv('text', { x: c[2].toFixed(1), y: yy, 'text-anchor': c[1], 'class': 'evT halo' }, svg).textContent = e.n; boxes.push(q); done = true;
          });
        }
      });
    });
    if (evs.length) { svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 표시한 날: ' + evs.map(function (e) { return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0, 10)); }).join(', ')); }
  }

  /* 추이: 순자산(먹색 선과 옅은 면) + 총합(회색 선). 둘 사이가 부모님 몫 */
  function drawTrend() {
    var one = !!oneA, T = one ? oneTrend(oneA) : trend, idx = []; /* 화면 30: one = 자산 하나만(총합·목표·메모 없이 그 자산 금액만) */
    if (!T) { oneA = ''; curA = false; one = false; T = trend; }
    shownT = T;
    T.dates.forEach(function (_, i) { if (T.net[i] !== null && T.total[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); return; }
    var all = idx, cmp = place === 'cmp';
    if (cmp && all.length < 2) { cmpD = ''; setHero('', '', ''); plotNote('기록이 두 번 이상이면 비교할 수 있어요'); return; }
    if (cmp) { cmpReady(T, all); }
    if (cmp) { idx = all.filter(function (k) { return T.t[k] >= cmpFrom; }); if (idx.length < 2) { idx = all; } } else { cmpD = ''; idx = inRange(all, T); }
    var i = pick(idx), f = frame(); if (cmp) { f.b = 40; } /* 달과 해 두 줄 자리 */ var gl = one || cmp ? null : goalNow(); /* 화면 32: 비교 중엔 선 하나와 두 날만(총합·목표·만기·같은 금액 점선은 쉬어요) */
    var hi = Math.max.apply(null, idx.map(function (k) { return cmp ? T.net[k] : Math.max(T.total[k], T.net[k]); }));
    var mn0 = Math.min.apply(null, idx.map(function (k) { return T.net[k]; })), lo = cmp && mn0 > 0 ? Math.max(0, mn0 - (hi - mn0) * 0.35) : Math.min(0, mn0); /* 비교는 짧은 기간의 차이도 보이게 아래를 조금 잘라요(눈금에 그대로 적혀요) */
    if (gl !== null && gl > hi && gl <= hi * 1.6) { hi = gl; } /* 목표가 가까우면 그래프 안에 목표선이 보이게 */
    var sc = scale(lo, hi, 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]], evs = cmp ? [] : dayLines(t0, t1);
    evs.forEach(function (e) { t1 = Math.max(t1, e.t); }); axT1 = t1; /* 화면 30: 다가오는 만기까지 그래프를 조금 늘려요 */
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var xt = function (tt) { return f.l + 4 + (t1 === t0 ? 0.5 : (tt - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, (one ? nmOf(oneA) + ' 추이, ' : '총합과 순자산 추이, ') + dlong(T.dates[idx[0]]) + '부터 ' + dlong(T.dates[idx[idx.length - 1]]) + '까지');
    gridY(svg, f, ticks, y); if (cmp) { monthLabels(svg, f, idx.map(function (k) { var d = parts(T.dates[k]); return { x: x(k), y: d.y, m: d.m }; })); } else { yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; })); }
    var base = y(Math.max(0, sc.a)), fix = idx.filter(function (k) { return !T.est[k]; });
    var pT = one || cmp ? {} : estPaths(idx, x, y, T.total), pN = estPaths(idx, x, y, T.net, T);
    evs.forEach(function (e) { sv('line', { x1: xt(e.t).toFixed(1), x2: xt(e.t).toFixed(1), y1: f.H - f.b - 8, y2: f.H - f.b, 'class': 'evL' }, svg); });
    gradient(svg);
    if (fix.length > 1) { sv('path', { d: pN.solid + 'L' + x(fix[fix.length - 1]).toFixed(1) + ',' + base + 'L' + x(fix[0]).toFixed(1) + ',' + base + 'Z', 'class': 'wash' }, svg); }
    if (pT.solid) { sv('path', { d: pT.solid, 'class': 'ln tot draw', pathLength: 1 }, svg); }
    if (pT.dash) { sv('path', { d: pT.dash, 'class': 'ln tot est' }, svg); }
    if (pN.solid) { sv('path', { d: pN.solid, 'class': 'ln net draw', pathLength: 1 }, svg); }
    if (pN.dash) { sv('path', { d: pN.dash, 'class': 'ln net est' }, svg); }
    if (gl !== null && gl >= sc.a && gl <= sc.b) { /* 목표선: 점선, 이름은 왼쪽 위 */
      var yg = Math.round(y(gl)) + 0.5;
      sv('line', { x1: f.l, x2: f.W - f.r, y1: yg, y2: yg, 'class': 'goal' }, svg);
      sv('text', { x: f.l + 6, y: yg - 6, 'class': 'goalT halo' }, svg).textContent = T.net[idx[idx.length - 1]] < gl ? '목표까지 ' + vH(gl - T.net[idx[idx.length - 1]]) : '목표 ' + vH(gl);
    }
    var same = cmp ? null : sameAs(T, all), ys = same ? Math.round(y(same.v)) + 0.5 : 0, xl = x(idx[idx.length - 1]), inView = !!same && same.t !== null && same.t >= t0; /* 화면 29: 지금 금액 가로점선 */
    if (same) { sv('line', { x1: f.l, x2: xl, y1: ys, y2: ys, 'class': 'same' }, svg); svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 지금 ' + (one ? '금액' : '순자산') + ': ' + sameText(same)); }
    labelsY(svg, f, ticks, y);
    if (!one) { idx.forEach(function (k) { /* A3: 메모가 있는 날은 바닥에 작은 표시 */
      if (!memoOf(T.dates[k])) { return; }
      sv('path', { d: 'M' + x(k).toFixed(1) + ',' + (f.H - f.b - 1) + 'l3,-4l-3,-4l-3,4Z', 'class': 'mtick' }, svg);
    }); }
    var last = idx[idx.length - 1], cm = cmp ? T.dates.indexOf(cmpD) : -1;
    if (cm >= 0) {
      var bx1 = Math.min(x(cm), x(i)), bx2 = Math.max(x(cm), x(i)); sv('rect', { x: bx1.toFixed(1), y: f.t - 6, width: (bx2 - bx1).toFixed(1), height: f.H - f.b - f.t + 6, 'class': 'cmpB' }, svg);
      [[cm, 'a'], [i, 'b']].forEach(function (h) { /* 손잡이: 세로선 + 바닥의 둥근 손잡이(움직이는 쪽은 진하게) */
        var hx = x(h[0]), g = sv('g', { 'class': 'grip' + (cmpAct === h[1] ? ' on' : '') }, svg); sv('line', { x1: hx, x2: hx, y1: f.t - 6, y2: f.H - f.b }, g); sv('circle', { cx: hx, cy: f.H - f.b, r: 8 }, g); sv('path', { d: 'M' + (hx - 2).toFixed(1) + ',' + (f.H - f.b - 3) + 'v6M' + (hx + 2).toFixed(1) + ',' + (f.H - f.b - 3) + 'v6' }, g);
        dot(svg, hx, y(T.net[h[0]]), 'pt net');
      });
      var near = bx2 - bx1 < 84, lft = x(cm) < x(i) ? cm : i, rgt = lft === cm ? i : cm; /* 두 금액: 왼쪽 날은 왼쪽으로, 오른쪽 날은 오른쪽으로 붙여 서로 안 겹치게 */
      [[lft, near ? 'end' : 'start', near ? -12 : 0], [rgt, near ? 'start' : 'end', near ? 12 : 0]].forEach(function (q) {
        var w = tw(vH(T.net[q[0]]), 13), qx = x(q[0]) + q[2], an = q[1]; if (an === 'end' && qx - w < f.l) { an = 'start'; qx = f.l + 2; } if (an === 'start' && qx + w > f.W - 2) { an = 'end'; qx = f.W - 2; }
        var qy = y(T.net[q[0]]) - 16; if (near && Math.abs(y(T.net[lft]) - y(T.net[rgt])) < 18 && q[0] === rgt && an === 'end') { qy -= 16; } sv('text', { x: qx.toFixed(1), y: Math.max(13, qy).toFixed(1), 'text-anchor': an, 'class': 'end halo' }, svg).textContent = vH(T.net[q[0]]);
      });
      var pk = peakOf(T); if (idx.indexOf(pk) >= 0) { sv('circle', { cx: x(pk).toFixed(1), cy: y(T.net[pk]).toFixed(1), r: 6.5, 'class': 'peakP' }, svg); svg.setAttribute('aria-label', svg.getAttribute('aria-label') + '. 최고점 ' + dlong(T.dates[pk])); }
    } else if (i !== last) { cross(svg, f, x(i)); } /* 가장 최근 날엔 세로선이 필요 없어요 */
    if (cm < 0) { dot(svg, x(i), y(T.net[i]), T.est[i] ? 'pt est' : 'pt net'); }
    var k = $('keys'); k.textContent = '';
    if (!one && !cmp) { /* 화면 31: 그래프 안 글자는 총합·목표·같은 금액이던 날만. 순자산은 위 큰 숫자에 있어요 */
      var ty = Math.max(14, y(T.total[last]) - 10), gy = gl !== null && gl >= sc.a && gl <= sc.b ? y(gl) : -99;
      if (!(gy > ty - 14 && gy < ty + 5)) { sv('text', { x: x(last), y: ty, 'text-anchor': 'end', 'class': 'end sub halo' }, svg).textContent = '총합 ' + vH(T.total[last]); }
    }
    var lines = along(idx.map(function (q) { return [x(q), y(T.net[q])]; })).concat(one || cmp ? [] : along(idx.map(function (q) { return [x(q), y(T.total[q])]; })));
    if (same) {
      var xs = inView ? f.l + 4 + (same.t - t0) / (t1 - t0) * (f.W - f.l - f.r - 4) : null;
      drawSame(svg, f, same, sameText(same), f.l, f.W - f.r, ys, xs, lines);
    }
    if (!cmp) { drawTip(svg, f, x(i), Math.min(y(T.total[i]), y(T.net[i])), dlong(T.dates[i]) + estTag(i), (one ? '' : '순자산 ') + vH(T.net[i])); }
    if (idx.some(function (q) { return T.est[q]; })) { var ke = key('dash', '', '예정'); ke.setAttribute('aria-label', '예정, 그날이 되면 확정'); k.appendChild(ke); }
    evNames(svg, f, evs, xt);
    var prev = all.indexOf(i) > 0 ? all[all.indexOf(i) - 1] : -1, ya = yearAgo(i, T.net, T); /* 기간 밖의 앞 기록과도 비교해요 */
    /* 22.9: 큰 숫자 아래는 한 줄만(지난번·1년 전). 총합·부모님 몫·기간 변화는 선 끝 이름과 짚기 말풍선·읽어 주는 표에 있어요 */
    var s1 = (prev >= 0 ? '지난번 ' + vSH(T.net[i] - T.net[prev]) : '첫 기록') + (ya >= 0 ? ' · 1년 전 ' + vSH(T.net[i] - T.net[ya]) : '');
    if (cm >= 0) { compareHero(T, cm, i, one); }
    else {
      setHero(dlong(T.dates[i]) + estTag(i, T), vF(T.net[i]), s1);
      memoLine(T, idx, i, one); /* 화면 33: 풀이는 분석으로. 여기는 그날 메모만 */
    }
    if (one) { table(nmOf(oneA) + ' 추이', ['날짜', '금액'], idx.map(function (k3) { return [dlong(T.dates[k3]) + estTag(k3, T), vF(T.net[k3])]; })); return idx; }
    table('총합과 순자산 추이', ['날짜', '순자산', '총합', '부모님 몫'], idx.map(function (k2) { return [dlong(T.dates[k2]) + estTag(k2), vF(T.net[k2]), vF(T.total[k2]), vF(T.parent[k2])]; }));
    return idx;
  }

  /* 월 변화: 한 달 기준 순자산 변화 막대. 늘면 위(먹색), 줄면 아래(빨강), 점선은 최근 12번 평균 */
  var tgArgs = null;
  var monBy = pref('asset.monBy', 'each') === 'sum' ? 'sum' : 'each';
  function monToggle() {
    var g = el('span', 'mixBy'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '월 변화 보기 방식');
    [['each', '월별'], ['sum', '누적']].forEach(function (o) {
      var b = el('button', 'kb', o[1]); b.type = 'button'; b.setAttribute('aria-pressed', monBy === o[0] ? 'true' : 'false');
      b.onclick = function () { if (monBy === o[0]) { return; } monBy = o[0]; prefSet('asset.monBy', monBy); animNext = true; tipOn = false; buzz(8); draw(); }; g.appendChild(b);
    });
    return g;
  }
  /* 화면 30 누적: 보는 기간의 첫 기록부터 순자산이 늘어난 돈을 '매달 넣기로 정한 돈'과 '나머지(시세·이자, 따로 넣은 돈)'로 나눠 쌓아요 */
  function drawSum() {
    var T = trend, all = []; T.dates.forEach(function (_, i) { if (T.net[i] !== null) { all.push(i); } });
    var idx = inRange(all, T), sp = {}, from = 0;
    idx.forEach(function (k, j) { if (!j) { return; } sp[k] = split(T.dates[k], T.net[k] - T.net[idx[j - 1]]); if (!sp[k]) { from = j; } });
    idx = idx.slice(from); if (idx.length < 2) { plotNote('기록이 더 필요해요'); $('keys').appendChild(monToggle()); return; }
    var dep = {}, mkt = {}, a = 0, b = 0; idx.forEach(function (k, j) { if (j) { a += sp[k].dep; b += sp[k].mkt; } dep[k] = a; mkt[k] = b; });
    var i = pick(idx), f = frame(), vs = idx.map(function (k) { return dep[k]; }).concat(idx.map(function (k) { return mkt[k]; }));
    var sc = scale(Math.min(0, Math.min.apply(null, vs)), Math.max(1, Math.max.apply(null, vs)), 3), t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]], last = idx[idx.length - 1];
    var x = function (k) { return f.l + 4 + (T.t[k] - t0) / (t1 - t0) * (f.W - f.l - f.r - 4); }, y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var svg = svgBox(f, '넣은 돈과 시세·이자 누적'); gridY(svg, f, sc.ticks, y); yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; }));
    var pa = estPaths(idx, x, y, dep), pb = estPaths(idx, x, y, mkt);
    sv('path', { d: pa.solid, 'class': 'ln tot draw', pathLength: 1 }, svg); if (pa.dash) { sv('path', { d: pa.dash, 'class': 'ln tot est' }, svg); }
    sv('path', { d: pb.solid, 'class': 'ln net draw', pathLength: 1 }, svg); if (pb.dash) { sv('path', { d: pb.dash, 'class': 'ln net est' }, svg); }
    labelsY(svg, f, sc.ticks, y); if (i !== last) { cross(svg, f, x(i)); } dot(svg, x(i), y(dep[i]), 'pt tot'); dot(svg, x(i), y(mkt[i]), 'pt net');
    var lines = along(idx.map(function (k) { return [x(k), y(dep[k])]; })).concat(along(idx.map(function (k) { return [x(k), y(mkt[k])]; }))), used = [];
    [[dep, '매달 넣은 돈', 'end sub halo'], [mkt, '그 밖', 'end halo']].forEach(function (o) { /* 이름은 제 선 끝 가까이에서 선과 다른 이름에 가장 덜 닿는 자리에 */
      var tx = o[1], w = tw(tx, 13), y0 = y(o[0][last]), x2 = x(last), best = null;
      for (var yy = 14; yy <= f.H - f.b - 4; yy += 4) {
        var c = Math.abs(yy - 4 - y0) * 0.12; lines.forEach(function (p) { if (p[0] > x2 - w - 16 && p[0] < x2 - 10 && p[1] > yy - 14 && p[1] < yy + 5) { c += 2; } }); if (used.some(function (u) { return Math.abs(u - yy) < 18; })) { c += 500; }
        if (!best || c < best.c) { best = { c: c, y: yy }; }
      }
      used.push(best.y); sv('text', { x: x2 - 12, y: best.y, 'text-anchor': 'end', 'class': o[2] }, svg).textContent = tx;
    });
    drawTip(svg, f, x(i), Math.min(y(dep[i]), y(mkt[i])), dlong(T.dates[i]) + estTag(i), vSH(dep[i]) + ' · ' + vSH(mkt[i]));
    $('keys').textContent = ''; $('keys').appendChild(monToggle());
    setHero(dlong(T.dates[idx[0]]) + ' → ' + dlong(T.dates[i]) + estTag(i), dep[i] + mkt[i] === 0 ? '±0' : vS(dep[i] + mkt[i]), '');
    var list = $('mix'); list.textContent = ''; list.classList.toggle('enter', entering); barRows(list, [{ k: 'sp', name: '매달 넣은 돈', d: dep[i] }, { k: 'sp', name: '그 밖에 늘어난 돈', d: mkt[i] }]);
    table('넣은 돈과 시세·이자 누적', ['날짜', '넣은 돈', '시세·이자'], idx.map(function (k) { return [dlong(T.dates[k]) + estTag(k), vF(dep[k]), vF(mkt[k])]; }));
    return idx;
  }
  function drawMonth() {
    if (monBy === 'sum') { return drawSum(); }
    var T = trend, idx = [];
    T.dates.forEach(function (_, i) { if (T.month[i] !== null) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); return; }
    idx = inRange(idx, T);
    var i = pick(idx), f = frame(), n = idx.length;
    f.l = MONTH_L; /* 막대가 왼쪽 눈금 글자를 가리지 않게 글자 자리를 비워요 */
    var vals = idx.map(function (k) { return T.month[k]; });
    var fixV = idx.filter(function (k) { return !T.est[k]; }).map(function (k) { return T.month[k]; }); /* 평균·최고·최저는 확정 기록만 */
    var recent = (fixV.length ? fixV : vals).slice(-12), avg = recent.reduce(function (s, v) { return s + v; }, 0) / recent.length;
    var sc = scale(Math.min(0, Math.min.apply(null, vals)), Math.max(0, Math.max.apply(null, vals)), 3), ticks = sc.ticks;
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
      var bar = sv('path', { d: d, 'class': 'bar ' + (v >= 0 ? 'up' : 'down') + (T.est[k] ? ' est' : '') + (k === i ? ' on' : '') }, svg);
      if (entering && bar.style) { bar.style.setProperty('--i', String(Math.max(0, idx.indexOf(k) - n + 30))); } /* 최근 30개가 차례로 */
    });
    var ya = Math.round(y(avg)) + 0.5;
    sv('line', { x1: f.l, x2: f.W - f.r, y1: ya, y2: ya, 'class': 'ref' }, svg);
    labelsY(svg, f, ticks, y);
    (function () { /* 평균 글자는 막대와 덜 겹치는 자리로: 오른쪽 위 → 왼쪽 위 → 오른쪽 아래 → 왼쪽 아래(22.8.8) */
      var lw = 84, spots = [[1, -1], [0, -1], [1, 1], [0, 1]].map(function (c) {
        var x1 = c[0] ? f.W - f.r - lw : f.l + 4, tyy = c[1] < 0 ? ya - 5 : ya + 13;
        if (tyy < f.t + 10 || tyy > f.H - f.b - 2) { return { c: c, x1: x1, y: tyy, hit: 1e9 }; }
        var hit = 0; idx.forEach(function (k) { var cx = xc(k); if (cx + bw / 2 < x1 || cx - bw / 2 > x1 + lw) { return; } var a = Math.min(y0, y(T.month[k])), b = Math.max(y0, y(T.month[k])); if (b >= tyy - 12 && a <= tyy + 2) { hit++; } });
        return { c: c, x1: x1, y: tyy, hit: hit };
      });
      var bst = spots.reduce(function (b, q) { return q.hit < b.hit ? q : b; }, spots[0]);
      sv('text', { x: bst.c[0] ? f.W - f.r - 2 : f.l + 6, y: bst.y, 'text-anchor': bst.c[0] ? 'end' : 'start', 'class': 'refT halo' }, svg).textContent = '평균 ' + vSH(avg);
    })();
    var sv0 = T.month[i];
    drawTip(svg, f, xc(i), Math.min(y(sv0), y0), dlong(T.dates[i]) + estTag(i), sv0 === 0 ? '변화 없음' : vSH(sv0));
    var k2 = $('keys'); k2.textContent = ''; k2.appendChild(monToggle()); /* 22.9: 늘어난 때·줄어든 때 범례는 빼요(0 위·아래로 갈라져 보여요). 평균은 그래프 안 점선 이름에 */
    if (idx.some(function (q) { return T.est[q]; })) { k2.appendChild(key('sq', 'est', '예정')); }
    setHero(dlong(T.dates[i]) + estTag(i), vS(T.month[i]), monSub(T, i));
    table('한 달 기준 순자산 변화', ['날짜', '변화'], idx.map(function (k) { return [dlong(T.dates[k]) + estTag(k), vS(T.month[k])]; }));
    $('mix').hidden = true;
    return idx;
  }

  /* 월 변화 풀이(화면 22.4): 짚은 날 많이 바뀐 자산 3개. 바로 앞 기록과 비교한 금액(부모님 몫 포함 총액)이에요 */
  function optAt(date) { return (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded && o.date === date; })[0] || null; }
  /* 자산별 구성(화면 22.4): 기록 날짜마다 자산 금액을 쌓아요. 8개가 넘으면 8번째부터 '그 밖'으로 합쳐요(색이 겹치지 않게) */
  function assetTrend() {
    var A = allA(), ops = (D && Array.isArray(D.options) ? D.options : []).filter(function (o) { return o.recorded; });
    if (!ops.length || !A.length) { return null; }
    var keep = A.length > 8 ? 7 : A.length, T = { dates: [], t: [], est: [], cats: [] };
    A.slice(0, keep).forEach(function (a) { T.cats.push({ name: nmOf(a.name), values: [] }); });
    if (A.length > keep) { T.cats.push({ name: '그 밖', values: [] }); }
    ops.forEach(function (o) {
      var v = valsOf(o); T.dates.push(o.date); T.t.push(ms(o.date)); T.est.push(o.fixed === false);
      for (var k = 0; k < keep; k++) { T.cats[k].values.push(num(v[k])); }
      if (A.length > keep) { var r = 0, any = false; for (var q = keep; q < A.length; q++) { var x = num(v[q]); if (x !== null) { r += x; any = true; } } T.cats[keep].values.push(any ? r : null); }
    });
    return T;
  }

  /* 구성: 분류별(또는 자산별) 금액을 쌓은 면. 아래 목록은 짚은 날의 금액과 비율 */
  function mixToggle() { /* 분류별 ↔ 자산별 */
    var g = el('span', 'mixBy'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', '구성 보기 방식');
    [['cat', '분류', '분류별'], ['asset', '자산', '자산별'], ['card', '카드', '한 장 카드']].forEach(function (o) {
      var b = el('button', 'kb', o[1]); b.type = 'button'; b.setAttribute('aria-label', o[2]); b.setAttribute('aria-pressed', mixBy === o[0] ? 'true' : 'false');
      b.onclick = function () { if (mixBy === o[0]) { return; } mixBy = o[0]; prefSet('asset.mixBy', mixBy); selA = -1; animNext = true; buzz(8); draw(); };
      g.appendChild(b);
    });
    return g;
  }
  /* 화면 35 자산 카드: 자산별 원그래프(가운데 총합)와 분류 막대를 한 장에. 화면의 카드와 저장되는 사진을 같은 함수가 그려요.
     화면 36: 바탕·글자·자산 색은 지금 앱 화면 모드의 색 그대로. 화면에서는 제목을 위 큰 글씨가 맡고, 사진에는 제목과 날짜가 들어가요 */
  var CARD_G = [.9, .58, .36, .22, .13], cardD = null;
  function cardData(T, i) {
    var date = T.dates[i], a = [], tot = 0, ti = trend.dates.indexOf(date), c = [];
    T.cats.forEach(function (q, k) { var v = q.values[i]; if (v !== null && v > 0) { a.push({ n: q.name, v: v, c: k % 8 }); tot += v; } });
    if (!(tot > 0)) { return null; }
    var pa = shares(a.map(function (q) { return q.v; }), tot, 1000); a.forEach(function (q, k) { q.p = pa[k] / 10; }); a.sort(function (x, y) { return y.v - x.v; });
    if (ti >= 0) { trend.cats.forEach(function (q) { var v = q.values[ti]; if (v !== null && v > 0) { c.push({ n: q.name, v: v }); } }); }
    var ct = c.reduce(function (m, q) { return m + q.v; }, 0), pc = shares(c.map(function (q) { return q.v; }), ct, 1000); c.forEach(function (q, k) { q.p = pc[k] / 10; }); c.sort(function (x, y) { return y.v - x.v; });
    return { date: dlong(date) + estTag(i, T), ymd: date, tot: tot, a: a, c: c };
  }
  function pct1(p) { return p.toFixed(1) + '%'; }
  function fitFont(x, t, w, wt, px, min, FF) { for (; px > min; px -= 0.5) { x.font = wt + ' ' + px + 'px ' + FF; if (x.measureText(t).width <= w) { break; } } x.font = wt + ' ' + px + 'px ' + FF; return px; }
  function paintCard(x, W, H, d, bare) {
    var cs = getComputedStyle(document.documentElement), cv = function (n) { return cs.getPropertyValue(n).trim(); };
    var FF = getComputedStyle(document.body).fontFamily || 'sans-serif', INK = cv('--ink'), MUTE = cv('--mute'), BG = cv('--paper'), P = bare ? 0 : 20, R = W - P, gap = 24, colW = (R - P - gap) / 2;
    var say = function (t, px, py, font, col, al) { x.font = font + FF; x.fillStyle = col; x.textAlign = al || 'left'; x.fillText(t, px, py); };
    var name = function (t, px, py, w, mx) { var np = fitFont(x, t, w, 600, mx, 9, FF), nm = t; while (nm.length > 1 && x.measureText(nm).width > w) { nm = nm.replace(/…$/, '').slice(0, -1) + '…'; } say(nm, px, py, '600 ' + np + 'px ', MUTE); };
    x.textBaseline = 'alphabetic'; x.fillStyle = BG; x.fillRect(0, 0, W, H);
    if (!bare) { say('자산 구성', P, P + 14, '750 16px ', INK); say(d.date, R, P + 14, '600 12px ', MUTE, 'right'); }
    /* 아래: 분류 막대. 이름이 한 줄에 들어가면 한 줄로, 아니면 위 자산 이름과 같은 두 칸으로 */
    x.font = '600 12px ' + FF; var m = d.c.length, ws = d.c.map(function (q) { return x.measureText(q.n + ' ' + pct1(q.p)).width + 14; }), one = ws.reduce(function (a, b) { return a + b; }, 0) + (m - 1) * 12 <= R - P, cr = one ? Math.min(1, m) : Math.ceil(m / 2);
    var by = m ? H - P - cr * 22 - 14 : H - P, bx = P, bw = R - P - (m - 1) * 2;
    var sq = function (k, px, py, z) { x.globalAlpha = CARD_G[Math.min(k, CARD_G.length - 1)]; x.fillStyle = INK; x.fillRect(px, py, z, z === 8 ? 8 : 10); x.globalAlpha = 1; };
    d.c.forEach(function (q, k) { var w = Math.max(1, bw * q.p / 100); sq(k, bx, by, w === 8 ? 8.01 : w); bx += w + 2; });
    if (one) { var cx = P; d.c.forEach(function (q, k) { sq(k, cx, by + 20, 8); say(q.n + ' ' + pct1(q.p), cx + 14, by + 28, '600 12px ', MUTE); cx += ws[k] + 12; }); }
    else { d.c.forEach(function (q, k) { var lx = P + Math.floor(k / cr) * (colW + gap), ly = by + 28 + (k % cr) * 22; sq(k, lx, ly - 8, 8); say(pct1(q.p), lx + colW, ly, '600 12px ', MUTE, 'right'); name(q.n, lx + 14, ly, colW - 14 - x.measureText(pct1(q.p)).width - 8, 12); }); }
    /* 가운데: 세로가 넉넉하면 원 아래 두 칸 이름, 모자라면 원 옆 한 칸 이름 */
    var top = bare ? 8 : P + 34, zone = by - 24 - top, n = d.a.length, rows = Math.ceil(n / 2), rh = Math.max(24, Math.min(32, (zone - (R - P) * .78 - 24) / rows)), dia = Math.min((R - P) * .78, zone - rows * rh - 24), side = dia < 140;
    if (side) { dia = Math.min(zone, (R - P) * .46); colW = R - (P + dia + gap); rh = Math.min(30, zone / n); }
    var used = dia + 24 + rows * rh, oy = top + Math.max(0, (zone - used) / 2), ox = side ? P + dia / 2 : W / 2, cyy = side ? top + zone / 2 : oy + dia / 2, ro = dia / 2, ri = ro * .64, ang = -Math.PI / 2;
    d.a.forEach(function (q) { var e = ang + q.v / d.tot * Math.PI * 2; x.beginPath(); x.arc(ox, cyy, ro, ang, e); x.arc(ox, cyy, ri, e, ang, true); x.closePath(); x.fillStyle = cv('--c' + q.c); x.fill(); if (n > 1) { x.lineWidth = q.v / d.tot < .01 ? .5 : 2; x.strokeStyle = BG; x.stroke(); } ang = e; });
    var tt = bare ? pct1(d.a[0].p) : vF(d.tot), tp = fitFont(x, tt, ri * 1.66, 800, side ? 18 : 28, 9, FF); say(tt, ox, cyy + tp * .62, '800 ' + tp + 'px ', INK, 'center'); var th = bare ? nmOf(d.a[0].n) : '총합', hp = fitFont(x, th, ri * 1.5, 600, side ? 11 : 13, 9, FF); say(th, ox, cyy - tp * .5, '600 ' + hp + 'px ', MUTE, 'center');
    d.a.forEach(function (q, k) {
      var col = side ? 0 : Math.floor(k / rows), row = side ? k : k % rows, lx = side ? P + dia + gap : P + col * (colW + gap), ly = (side ? top + (zone - rh * n) / 2 : oy + dia + 24) + rh * row + rh / 2 + 4.5, pt = pct1(q.p);
      x.fillStyle = cv('--c' + q.c); x.fillRect(lx, ly - 9.5, 10, 10); say(pt, lx + colW, ly, '700 13px ', INK, 'right');
      name(q.n, lx + 16, ly, colW - 16 - x.measureText(pt).width - 8, 13);
    });
  }
  function cardCanvas(W, H, k, d, bare) { var c = document.createElement('canvas'); c.width = Math.round(W * k); c.height = Math.round(H * k); var x = c.getContext('2d'); x.scale(k, k); paintCard(x, W, H, d, bare); return c; }
  function drawCard() {
    var T = assetTrend(), idx = [], ks = $('keys'); ks.textContent = ''; cardD = null;
    if (T) { T.dates.forEach(function (_, i) { if (cardData(T, i)) { idx.push(i); } }); }
    if (!idx.length) { plotNote('자산별 기록 없음'); ks.appendChild(mixToggle()); return; }
    shownT = T; var i = pick(idx), d = cardData(T, i), p = $('plot'); cardD = d; $('mix').hidden = true;
    p.textContent = ''; var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.min(Math.floor(p.clientHeight), Math.round(W * 1.7)));
    var c = cardCanvas(W, H, Math.max(2, Math.min(4, window.devicePixelRatio || 1)), d, true); c.className = 'cardC' + (entering ? ' enter' : ''); c.style.setProperty('width', W + 'px'); c.style.setProperty('height', H + 'px');
    c.setAttribute('role', 'img'); c.setAttribute('aria-label', d.date + ' 자산 구성. ' + d.a.map(function (q) { return q.n + ' ' + pct1(q.p); }).join(', ')); p.appendChild(c);
    var g = el('span', 'mixBy picB'); var b1 = el('button', 'kb', '사진으로 저장'); b1.type = 'button'; b1.id = 'cardSave'; b1.setAttribute('aria-label', '갤러리에 사진으로 저장'); b1.onclick = savePic; g.appendChild(b1);
    if (canShare()) { var b2 = el('button', 'kb', '공유'); b2.type = 'button'; b2.id = 'cardShare'; b2.setAttribute('aria-label', '사진 공유'); b2.onclick = sharePic; g.appendChild(b2); }
    ks.appendChild(g); ks.appendChild(mixToggle());
    setHero(d.date, vF(d.tot), ''); /* 화면 40: 다른 탭과 같은 자리에 날짜와 총합. 원 가운데는 가장 큰 자산 */
    table('자산 구성', ['자산', '금액', '비율'], d.a.map(function (q) { return [q.n, vF(q.v), pct1(q.p)]; }));
    return idx;
  }
  function drawMix() {
    if (cardOn()) { return drawCard(); }
    var T = curA ? assetTrend() : trend, C = T ? T.cats : [], idx = [], byA = curA, et = function (k) { return estTag(k, T); };
    $('keys').textContent = ''; $('keys').appendChild(mixToggle());
    if (!C.length) { plotNote(byA ? '자산별 기록 없음' : '분류 없음'); $('keys').appendChild(mixToggle()); return; }
    T.dates.forEach(function (_, i) { if (C.some(function (c) { return c.values[i] !== null; })) { idx.push(i); } });
    if (!idx.length) { plotNote('기록 없음'); $('keys').appendChild(mixToggle()); return; }
    var many = function (k) { return C.filter(function (c) { return c.values[k] !== null && c.values[k] > 0; }).length >= 2; };
    var from = -1; idx.some(function (k, j) { if (many(k)) { from = j; return true; } return false; });
    if (from > 0) { idx = idx.slice(from); } /* 분류 없이 합계만 적던 앞쪽 기록은 빼요(한 색으로 보이면 헷갈려서) */
    idx = inRange(idx, T); shownT = T;
    var i = pick(idx), f = frame();
    var pos = function (v) { return v !== null && v > 0 ? v : 0; };
    var tops = idx.map(function (k) { return C.reduce(function (s, c) { return s + pos(c.values[k]); }, 0); });
    var sc = scale(0, Math.max.apply(null, tops), 3), ticks = sc.ticks, t0 = T.t[idx[0]], t1 = T.t[idx[idx.length - 1]];
    var x = function (k) { return f.l + 4 + (t1 === t0 ? 0.5 : (T.t[k] - t0) / (t1 - t0)) * (f.W - f.l - f.r - 4); };
    var y = function (v) { return f.t + (1 - (v - sc.a) / (sc.b - sc.a)) * (f.H - f.t - f.b); };
    var shown = C.filter(function (c) { return idx.some(function (k) { return pos(c.values[k]) > 0; }); }).length;
    var svg = svgBox(f, byA ? '자산별 구성, 자산 ' + shown + '개' : '분류별 자산 구성, 분류 ' + shown + '개');
    gridY(svg, f, ticks, y); yearTicks(svg, f, function (j) { return x(idx[j]); }, idx.map(function (k) { return T.dates[k]; }));
    var below = idx.map(function () { return 0; }), stack = sv('g', { 'class': 'stack' }, svg);
    C.forEach(function (c, ci) {
      var top = idx.map(function (k, j) { return below[j] + pos(c.values[k]); });
      var d = '';
      idx.forEach(function (k, j) { d += (j ? 'L' : 'M') + x(k).toFixed(1) + ',' + y(top[j]).toFixed(1); });
      for (var j = idx.length - 1; j >= 0; j--) { d += 'L' + x(idx[j]).toFixed(1) + ',' + y(below[j]).toFixed(1); }
      var ly = sv('path', { d: d + 'Z', 'class': 'layer c' + ci }, stack);
      if (entering && ly.style) { ly.style.setProperty('--i', String(ci)); }
      below = top;
    });
    labelsY(svg, f, ticks, y);
    if (i !== idx[idx.length - 1]) { cross(svg, f, x(i)); }
    var tot = C.reduce(function (s, c) { return s + pos(c.values[i]); }, 0);
    var pcs = shares(C.map(function (c) { return pos(c.values[i]); }), tot); /* 합이 꼭 100%가 되게 */
    var tg = byA ? Object.create(null) : targetsNow(), offN = 0; /* A9: 분류별 목표 비율 */
    if (!byA) {
      var nowPc = {}; C.forEach(function (c, k) { nowPc[c.name] = tot > 0 ? pcs[k] : 0; });
      tgArgs = { names: C.map(function (c) { return c.name; }), pc: nowPc }; /* 목표 비율은 머리의 더보기에서 */
    }
    var list = $('mix'); list.textContent = ''; list.hidden = false; list.classList.toggle('enter', entering); var li0 = 0;
    list.classList.toggle('tgt', !byA && Object.keys(tg).length > 0); /* 목표 칸이 있을 때만 다섯째 칸 */
    for (var ci = C.length - 1; ci >= 0; ci--) { /* 위에 쌓인 분류부터 */
      var v = C[ci].values[i], li = el('li', '');
      if (v === null || v <= 0) { continue; } /* 0원인 분류는 목록에서 빼요 */
      var m = el('i', 'mk sq c' + ci); m.setAttribute('aria-hidden', 'true'); li.appendChild(m);
      li.appendChild(el('span', 'nm', C[ci].name));
      li.appendChild(el('span', 'am', v === null ? '-' : vF(v)));
      li.appendChild(el('span', 'pc', tot > 0 ? pcs[ci] + '%' : ''));
      var tv = tg[C[ci].name];
      if (tv !== undefined && tot > 0) {
        var off = Math.abs(pcs[ci] - tv) > 5; if (off) { li.classList.add('off'); offN++; }
        li.appendChild(el('span', 'tg', '목표 ' + tv + '%'));
        li.setAttribute('aria-label', C[ci].name + ' ' + vF(v) + vU() + ', ' + pcs[ci] + '%, 목표 ' + tv + '%' + (off ? ', 5%p 넘게 벗어남' : ''));
      }
      if (li.style) { li.style.setProperty('--i', String(li0++)); }
      list.appendChild(li);
    }
    drawTip(svg, f, x(i), y(tot), dlong(T.dates[i]) + et(i), (byA ? '자산 합 ' : '분류 합 ') + vH(tot));
    setHero(dlong(T.dates[i]) + et(i), vF(tot), ''); /* 22.9: 가장 큰 몫은 아래 목록 첫 줄이 보여 줘요 */
    table(byA ? '자산별 구성' : '분류별 자산 구성', ['날짜'].concat(C.map(function (c) { return c.name; })), idx.map(function (k) { return [dlong(T.dates[k]) + et(k)].concat(C.map(function (c) { return vF(c.values[k]); })); }));
    return idx;
  }
  var shown = [], drawnAt = '';
  /* 그래프 아래 풀이 목록(그날·넣은 돈·메모·자산)은 그리면서 채워져 그림 칸 높이를 바꿔요.
     잰 높이와 달라졌으면 그 자리에서 한 번 더 그려, 그림이 목록 위로 넘치지 않게(22.8 화면 점검에서 찾음) */
  function draw() {
    var free = function () { var m = $('mix'); if (m.style) { m.style.removeProperty('min-height'); } };
    drawPass(); free();
    if (!trend || !chartsOpen) { return; }
    if ($('plot').clientWidth + 'x' + $('plot').clientHeight !== drawnAt) { animNext = entering; drawPass(); free(); } /* 처음 열 때(목록이 비어 있던 때)·목록 줄 수가 바뀐 때 */
  }
  function drawPass() {
    if (!trend || !chartsOpen) { return; }
    entering = animNext; animNext = false; drawnAt = $('plot').clientWidth + 'x' + $('plot').clientHeight;
    var segI = ['trend', 'month', 'mix'].indexOf(view); if ($('seg').style) { $('seg').style.setProperty('--si', String(Math.max(0, segI))); }
    Array.prototype.forEach.call($('seg').children, function (b) { b.setAttribute('aria-selected', b.dataset.v === view ? 'true' : 'false'); b.tabIndex = b.dataset.v === view ? 0 : -1; });
    if (entering) { tipOn = false; }
    var cb = $('charts'); cb.setAttribute('data-place', place); cb.setAttribute('data-v', view); if (view === 'mix') { var mt = assetTrend(); cb.style.setProperty('--rows', String(Math.max(trend.cats.length, mt ? mt.cats.filter(function (q) { return q.values.some(function (v) { return v > 0; }); }).length : 0, 1))); } /* 화면 36: 분류와 자산의 그래프 높이가 같게 */
    curA = (view === 'mix' && mixBy !== 'cat') || (view === 'trend' && !!oneA); shownT = trend; axT1 = 0;
    if (jumpAt && !curA) { var jk = trend.dates.indexOf(jumpAt); if (jk >= 0) { selAt = jk; } jumpAt = ''; } /* B3: 방금 저장한 날을 짚고 열어요 */
    if (jumpAt && curA && view === 'trend') { var ja = jumpAt; jumpAt = ''; recOps().forEach(function (o, q) { if (o.date === ja) { selA = q; } }); }
    var mx = $('mix'), mh = mx.hidden ? 0 : mx.offsetHeight; if (mh && mx.style) { mx.style.setProperty('min-height', mh + 'px'); } /* 비우는 동안에도 목록 높이를 붙잡아, 그림 칸을 목록이 있는 높이로 재요 */
    mx.hidden = false; mx.textContent = ''; mx.classList.remove('tgt'); $('keys').classList.remove('hide'); /* 추이에서도 아래에 그날 풀이 */
    Array.prototype.forEach.call($('rng').children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === range ? 'true' : 'false'); });
    shown = (view === 'trend' ? drawTrend() : view === 'month' ? drawMonth() : drawMix()) || [];
    stepSync(); paintHead(); cmpRow();
    $('seg').classList.toggle('hide', place === 'cmp'); ['Seen', 'Cmp'].forEach(function (n) { var on = (n === 'Cmp') === (place === 'cmp'); $('plc' + n).setAttribute('aria-pressed', on ? 'true' : 'false'); });
    entering = false;
  }
  /* 화면 29: 이전·다음 기록으로 한 칸씩. 손가락으로 짚기 어려운 촘촘한 날도 정확히 골라요 */
  function stepSync() {
    var c = view === 'trend' && cmpD ? (shownT || trend).dates.indexOf(cmpD) : -1, me = c >= 0 && cmpAct === 'a' ? c : selGet(), ot = c < 0 ? -1 : cmpAct === 'a' ? selGet() : c, at = shown.indexOf(me);
    var can = function (d) { var t = at + d; if (t >= 0 && t < shown.length && shown[t] === ot) { t += d; } return at >= 0 && t >= 0 && t < shown.length ? t : -1; };
    $('stepBox').classList.toggle('hide', shown.length < 2);
    stepTo = { '-1': can(-1), '1': can(1) };
    $('stepPrev').setAttribute('aria-disabled', stepTo['-1'] < 0 ? 'true' : 'false');
    $('stepNext').setAttribute('aria-disabled', stepTo['1'] < 0 ? 'true' : 'false');
  }
  var stepTo = {};
  function stepBy(d) {
    var to = stepTo[String(d)]; if (!trend || !(to >= 0)) { return; }
    if (view === 'trend' && cmpD) { cmpMove(shown[to]); } else { selSet(shown[to]); } tipOn = false; edArmed = false; buzz(6); draw();
  }
  $('stepPrev').onclick = function () { stepBy(-1); };
  $('stepNext').onclick = function () { stepBy(1); };
  function goView(v, focusTab) { /* 탭 바꾸기: 누르기·화살표·밀기가 모두 여기로 */
    if (v === view) { return; }
    view = v; animNext = true; tipOn = false; buzz(8); draw();
    if (focusTab) { Array.prototype.forEach.call($('seg').children, function (b) { if (b.dataset.v === v) { b.focus(); } }); }
  }
  /* 손가락(또는 마우스)으로 그래프를 짚으면 그날 값이 위 큰 숫자에 나와요 */
  function nearestAt(clientX) {
    var svg = $('plot').querySelector('svg'); if (!svg || !shown.length) { return -1; }
    var r = svg.getBoundingClientRect(), f = frame(), px = clientX - r.left, best = shown[0], bd = Infinity;
    shown.forEach(function (k, j) {
      var tt = (shownT || trend).t, a = tt[shown[0]], b = axT1 || tt[shown[shown.length - 1]];
      var x = view === 'month' && monBy === 'each' ? MONTH_L + (f.W - MONTH_L - f.r) / shown.length * (j + 0.5)
        : f.l + 4 + (b === a ? 0.5 : (tt[k] - a) / (b - a)) * (f.W - f.l - f.r - 4);
      if (Math.abs(x - px) < bd) { bd = Math.abs(x - px); best = k; }
    });
    return best;
  }
  (function scrub() {
    var p = $('plot'), down = false, fadeT = 0, grab = false, two = null;
    var go = function (e) {
      if (view === 'trend' && cmpD) { /* 비교: 짚은 곳에서 가까운 손잡이가 따라와요 */
        clearTimeout(fadeT); tipOn = false; if (e.pointerType === 'mouse' && !down) { return; }
        var kc = nearestAt(e.clientX); if (!grab) { grab = true; cmpNear(e.clientX); } if (cmpMove(kc)) { if (e.pointerType !== 'mouse') { buzz(4); } draw(); } return;
      }
      var k = nearestAt(e.clientX), was = tipOn; tipOn = true; clearTimeout(fadeT);
      if (k >= 0 && (k !== selGet() || !was)) { if (k !== selGet() && e.pointerType !== 'mouse') { buzz(4); } selSet(k); draw(); }
    };
    var later = function (ms) { clearTimeout(fadeT); fadeT = setTimeout(tipFade, ms); }; /* 손을 떼면 말풍선이 살짝 머물다 사라져요 */
    /* 22.9(사용자 "터치로 너무 쉽게 그래프가 움직여"): 손가락이 닿자마자 움직이지 않아요.
       살짝 누르고 떼면(탭) 그 점을 고르고, 짚은 채 0.15초 머물거나 옆으로 10px 넘게 끌 때부터 따라가요.
       위아래로 먼저 움직이면 짚기가 아니라고 보고 아무것도 바꾸지 않아요. 마우스는 올리기만 해도 따라가요 */
    var st = null, holdT = 0, HOLD = 150, SLOP = 10;
    var twoGo = function () {
      var a = nearestAt(Math.min(two.xa, two.xb)), b = nearestAt(Math.max(two.xa, two.xb)); if (a < 0 || a === b) { return; }
      var T = shownT || trend; if (cmpD === T.dates[a] && selGet() === b) { return; }
      cmpD = T.dates[a]; selSet(b); cmpAct = 'b'; cmpPre = ''; tipOn = false; animNext = false; draw();
    };
    var arm = function () { if (st && !st.on) { st.on = true; go(st.last); } };
    p.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') { down = true; grab = false; go(e); return; }
      if (!e.isPrimary) { /* 둘째 손가락: 두 손가락 자리의 두 날을 바로 비교 */
        if (place !== 'cmp' || !st || two || shown.length < 2) { return; }
        clearTimeout(holdT); two = { a: st.id, b: e.pointerId, xa: st.last.clientX, xb: e.clientX }; st.dead = true; try { p.setPointerCapture(e.pointerId); } catch (x) {} twoGo(); return;
      }
      grab = false;
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), on: false, dead: false, last: { clientX: e.clientX, pointerType: e.pointerType } };
      try { p.setPointerCapture(e.pointerId); } catch (x) {}
      clearTimeout(holdT); holdT = setTimeout(arm, HOLD);
    });
    p.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') { go(e); return; }
      if (two) { if (e.pointerId === two.a) { two.xa = e.clientX; } else if (e.pointerId === two.b) { two.xb = e.clientX; } else { return; } twoGo(); return; }
      if (!st || st.dead) { return; }
      st.last = { clientX: e.clientX, pointerType: e.pointerType };
      var dx = Math.abs(e.clientX - st.x), dy = Math.abs(e.clientY - st.y);
      if (!st.on) {
        if (dy > SLOP && dy > dx) { st.dead = true; clearTimeout(holdT); return; } /* 위아래 움직임: 짚기 아님 */
        if (dx > SLOP) { clearTimeout(holdT); arm(); }
        return;
      }
      go(e);
    });
    var stop = function (e, cancel) {
      if (two) { if (e.pointerId === two.a || e.pointerId === two.b) { two = null; st = null; clearTimeout(holdT); } return; }
      clearTimeout(holdT);
      if (e.pointerType === 'mouse') { down = false; later(2500); return; }
      var s0 = st; st = null; if (!s0) { return; }
      if (!cancel && !s0.on && !s0.dead && Math.abs(e.clientX - s0.x) <= SLOP && Math.abs(e.clientY - s0.y) <= SLOP) { go(e); } /* 탭: 그 점 고르기 */
      if (s0.on || !cancel) { later(1400); }
    };
    p.addEventListener('pointerup', function (e) { stop(e, false); });
    p.addEventListener('pointercancel', function (e) { stop(e, true); });
    p.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { later(400); } });
    p.addEventListener('blur', function () { later(200); });
    p.addEventListener('keydown', function (e) {
      if (!shown.length) { return; }
      if (view === 'trend' && cmpD) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); stepBy(e.key === 'ArrowLeft' ? -1 : 1); } return; }
      var at = Math.max(0, shown.indexOf(selGet()));
      if (e.key === 'ArrowLeft') { at = Math.max(0, at - 1); } else if (e.key === 'ArrowRight') { at = Math.min(shown.length - 1, at + 1); }
      else if (e.key === 'Home') { at = 0; } else if (e.key === 'End') { at = shown.length - 1; } else { return; }
      e.preventDefault(); selSet(shown[at]); tipOn = true; draw();
    });
  })();
  var VIEWS = ['trend', 'month', 'mix'];
  Array.prototype.forEach.call($('seg').children, function (b) {
    b.onclick = function () { goView(b.dataset.v, false); };
    b.addEventListener('keydown', function (e) { /* 탭 사이는 좌우 화살표로 */
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
      e.preventDefault(); var at = VIEWS.indexOf(view); goView(VIEWS[(at + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length], true);
    });
  });
  Array.prototype.forEach.call($('rng').children, function (b) { /* 기간: 1년·3년·전체 */
    b.onclick = function () { if (range === b.dataset.r) { return; } range = b.dataset.r; prefSet('asset.range', range); animNext = true; tipOn = false; buzz(8); draw(); };
  });
  function toLatest() { /* 22.11: 짚어 둔 날을 풀고 가장 최근 날로 */
    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; } /* 비교 중엔 빈 곳을 눌러도 그대로 */
    var moved = selGet() !== shown[shown.length - 1] || tipOn;
    selAt = -1; selA = -1; tipOn = false; edArmed = false;
    if (moved) { buzz(6); draw(); }
  }
  (function outside() { /* 그래프 밖 빈 곳·글자·목록을 가볍게 누르면 최근으로. 버튼과 탭은 제 할 일만 하고, 밀기(10px 넘게)는 아니에요 */
    var c = $('charts'), p0 = null;
    c.addEventListener('pointerdown', function (e) {
      p0 = null; if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; }
      for (var n = e.target; n && n !== c; n = n.parentNode) { if (n.id === 'plot' || n.id === 'seg' || n.id === 'rng' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }
      p0 = { x: e.clientX, y: e.clientY };
    });
    c.addEventListener('pointerup', function (e) { var a = p0; p0 = null; if (a && Math.abs(e.clientX - a.x) <= 10 && Math.abs(e.clientY - a.y) <= 10) { toLatest(); } });
    c.addEventListener('pointercancel', function () { p0 = null; });
  })();
  (function swipe() { /* 그래프 밖(큰 숫자·아래 막대)을 옆으로 크게 밀면 탭이 바뀌어요.
    22.9: 그래프 안에서는 밀어도 탭이 바뀌지 않아요(짚다가 잘못 넘어가지 않게). 밖에서도 96px 넘게, 거의 수평으로, 0.5초 안에 밀어야 해요 */
    var c = $('charts'), st = null;
    c.addEventListener('pointerdown', function (e) {
      st = null;
      if (e.pointerType === 'mouse' || !e.isPrimary) { return; }
      for (var n = e.target; n && n !== c; n = n.parentNode) { if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.tagName === 'BUTTON') { return; } }
      if (place === 'cmp') { return; }
      st = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    var end = function (e) {
      if (!st) { return; } var dx = e.clientX - st.x, dy = e.clientY - st.y, dt = Date.now() - st.t; st = null;
      if (Math.abs(dx) < 96 || Math.abs(dy) > Math.abs(dx) * 0.4 || dt > 500) { return; }
      var at = VIEWS.indexOf(view), to = at + (dx < 0 ? 1 : -1);
      if (to < 0 || to >= VIEWS.length) { return; } /* 끝에서는 돌지 않아요 */
      goView(VIEWS[to], false);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', function () { st = null; });
  })();
  if (window.ResizeObserver) { new ResizeObserver(function () { /* 크기가 정말 바뀐 때만 다시 그려요(여는 순간 그리며 나타나기가 끊기지 않게) */
    if (chartsOpen && trend && $('plot').clientWidth + 'x' + $('plot').clientHeight !== drawnAt) { draw(); } }).observe($('plot')); }
  /* 18 그림으로 저장: 위 큰 숫자 + 그래프 + 아래 목록을 PNG 한 장으로. 금액이 담기니 한 번 더 눌러야 저장해요 */
  var picBusy = false, sayT = 0;
  function chartSay(t, kind) { var m = $('chartMsg'); m.className = 'cmsg' + (kind ? ' ' + kind : '') + (t ? ' on' : ''); m.textContent = t || ''; clearTimeout(sayT); if (t) { sayT = setTimeout(function () { m.classList.remove('on'); }, 5200); } }
  var PIC_P = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'text-anchor', 'stop-color', 'stop-opacity'];
  function picInline(a, b) { /* 화면 CSS를 그림 안 속성으로 옮겨요(그림 파일은 바깥 CSS를 못 읽어서) */
    var oa = [a].concat([].slice.call(a.querySelectorAll('*'))), ob = [b].concat([].slice.call(b.querySelectorAll('*')));
    oa.forEach(function (n, i) {
      var m = ob[i]; if (!m) { return; } var cs = getComputedStyle(n);
      PIC_P.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) { m.setAttribute(p, v); } });
      m.removeAttribute('class'); m.removeAttribute('style');
    });
  }
  function picText(ctx, t, x, y, font, color, align) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.fillText(t, x, y); }
  function makePic() {
    var svg = $('plot').querySelector('svg');
    if (!svg || !window.XMLSerializer || !document.createElement('canvas').getContext) { return Promise.reject(new Error('none')); }
    var vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number), W = vb[2] || svg.clientWidth, H = vb[3] || svg.clientHeight;
    var cl = svg.cloneNode(true); picInline(svg, cl);
    [].slice.call(cl.querySelectorAll('*')).forEach(function (n) { if (n.getAttribute('opacity') === '0') { n.parentNode.removeChild(n); } });
    cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', W); cl.setAttribute('height', H);
    var xml = new XMLSerializer().serializeToString(cl);
    var ink = getComputedStyle($('hV')).color, mute = getComputedStyle($('hL')).color, bg = getComputedStyle($('charts')).backgroundColor; if (!bg || /rgba(.*,s*0)/.test(bg)) { bg = '#ffffff'; }
    var items = $('mix').hidden ? [] : [].slice.call($('mix').children).slice(0, 9);
    var P = 20, HERO = 92, LI = 24, FOOT = 34, sc = 2, CW = W + P * 2, CH = P + HERO + H + 10 + items.length * LI + FOOT;
    var FF = (getComputedStyle(document.body).fontFamily || '') || '"Pretendard Variable", system-ui, sans-serif'; // 화면에 쓰는 글꼴 그대로
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = CW * sc; c.height = CH * sc;
          var x = c.getContext('2d'); x.scale(sc, sc);
          x.fillStyle = bg; x.fillRect(0, 0, CW, CH);
          picText(x, $('whatT').textContent + ' · ' + $('hL').textContent, P, P + 14, '600 13px ' + FF, mute);
          picText(x, $('hV').textContent, P, P + 50, '800 32px ' + FF, ink);
          picText(x, [].map.call($('hS').children, function (n) { return n.textContent; }).join(' · '), P, P + 76, '500 13px ' + FF, mute);
          x.drawImage(img, P, P + HERO, W, H);
          var y = P + HERO + H + 10;
          items.forEach(function (li) {
            var mk = li.querySelector('.mk'), nm = li.querySelector('.nm'), am = li.querySelector('.am'), pc = li.querySelector('.pc');
            if (mk) { x.fillStyle = getComputedStyle(mk).backgroundColor; x.fillRect(P, y + 6, 10, 10); }
            picText(x, nm ? nm.textContent : li.textContent, P + (mk ? 18 : 0), y + 15, '500 13px ' + FF, nm ? ink : mute);
            if (am) { picText(x, am.textContent, CW - P - (pc && pc.textContent ? 46 : 0), y + 15, '650 13px ' + FF, getComputedStyle(am).color, 'right'); }
            if (pc && pc.textContent) { picText(x, pc.textContent, CW - P, y + 15, '500 13px ' + FF, mute, 'right'); }
            y += LI;
          });
          picText(x, '자산 기록 · ' + dlong(D.today) + ' 만듦', P, CH - 14, '500 11px ' + FF, mute);
          c.toBlob(function (b) { if (b) { res(b); } else { rej(new Error('blob')); } }, 'image/png');
        } catch (e) { rej(e); }
      };
      img.onerror = function () { rej(new Error('img')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  function cardFile() { /* 저장용 사진: 화면 크기와 상관없이 늘 가로 1080, 세로 1350 */
    var d = cardD; if (!d) { return Promise.reject(new Error('none')); }
    return new Promise(function (res, rej) { try { cardCanvas(360, 450, 3, d).toBlob(function (b) { if (b) { res(b); } else { rej(new Error('blob')); } }, 'image/png'); } catch (e) { rej(e); } });
  }
  function canShare() { try { return !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); } catch (e) { return false; } }
  function sharePic() { /* 폰의 공유 창: 블로그·메신저로 바로 */
    if (picBusy || !cardD) { return; } var name = '자산구성-' + cardD.ymd + '.png'; picBusy = true;
    cardFile().then(function (b) { return navigator.share({ files: [new File([b], name, { type: 'image/png' })] }); }).then(function () { picBusy = false; }, function (e) { picBusy = false; if (!e || e.name !== 'AbortError') { chartSay('공유하지 못했어요', 'bad'); } });
  }
  function savePic() {
    if (picBusy || !trend) { return; }
    picBusy = true;
    var card = cardOn() && cardD; (card ? cardFile() : makePic()).then(function (blob) {
      picBusy = false;
      var name = card ? '자산구성-' + card.ymd + '.png' : '자산그래프-' + D.today + '.png', a = document.createElement('a');
      if ('download' in a && window.URL && URL.createObjectURL) {
        var u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
        buzz(12); chartSay('사진으로 저장했어요'); return;
      }
      chartSay('이 브라우저는 그림 저장을 못 해요', 'bad');
    }, function () { picBusy = false; chartSay('그림을 만들지 못했어요', 'bad'); });
  };
  $('chartBtn').onclick = openCharts;
  /* 화면 29: 손가락으로 쓰는 중인지 표시해요. 그래프를 닫거나 폰 뒤로 가기로 돌아올 때 머리 버튼에 테두리가 남지 않게 */
  document.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { document.documentElement.removeAttribute('data-touch'); } else { document.documentElement.setAttribute('data-touch', ''); } }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') { document.documentElement.removeAttribute('data-touch'); } }, true);
  $('plcSeen').onclick = function () { goPlace('see'); }; $('plcCmp').onclick = function () { goPlace('cmp'); };
  $('chartClose').onclick = function () { closeCharts(false); };
  $('whatK').onclick = openWhat;
  /* 화면 31 더보기: 가끔 쓰는 일은 여기 한곳에 */
  $('chartMore').onclick = function () {
    if (!trend) { return; }
    popOpen('more', '더보기', function (body) {
      var L = el('div', 'whL'), add = function (t, fn) { var b = el('button', 'mi', t); b.type = 'button'; b.onclick = function () { fn(b); }; L.appendChild(b); };
      var T = shownT || trend, d = T.dates[selGet()], oi = d && optAt(d) ? optIndex(d) : -1, risky = edited && mode === 'edit' && !(cur && D.options[oi] === cur);
      if (oi >= 0) { add(dshort(d) + ' 기록 고치기', function (b) { if (risky && !edArmed) { edArmed = true; b.textContent = '적던 값 지우고 고치기'; b.classList.add('danger'); return; } popClose(true); editFromChart(oi); }); }
      add('목표 금액', function () { popClose(true); openGoal(); });
      if (view === 'mix' && tgArgs) { add('목표 비율', function () { popClose(true); openTargets(tgArgs.names, tgArgs.pc); }); }
      add('표시할 날', function () { popClose(true); openDays(); });
      add('그림으로 저장', function () { popClose(true); savePic(); });
      body.appendChild(L);
    });
  };
  var chartKeep = false;
  window.addEventListener('popstate', function () { if (chartKeep) { chartKeep = false; return; } if (chartsOpen) { closeCharts(true); } });
  document.addEventListener('keydown', function (e) { if (chartsOpen && e.key === 'Escape') { closeCharts(false); } });

  /* ---------- 화면 22.8: 서로 이어진 새 기능 ----------
     모든 기능이 같은 자료(D·trend)에서 나와요: 만기 점·목표 테두리·옅은 값·넣은 돈 풀이·올해 돌아보기 */
  var CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
  function memoClean(t) { return String(t === null || t === undefined ? '' : t).replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function memoOf(date) { var m = D && D.memos && typeof D.memos === 'object' && has(D.memos, date) ? D.memos[date] : ''; return typeof m === 'string' ? memoClean(m) : ''; }
  function memoNow() { return cur && typeof cur.memoNew === 'string' ? cur.memoNew : cur ? memoOf(cur.date) : ''; }
  function memoChanged() { return !!cur && typeof cur.memoNew === 'string' && cur.memoNew !== memoOf(cur.date); }
  function optIndex(date) { var i = -1; if (D && Array.isArray(D.options)) { D.options.forEach(function (o, k) { if (o.date === date) { i = k; } }); } return i; }

  /* 같이 쓰는 작은 창(입력 순서·메모·올해 돌아보기·목표 비율) */
  var popKind = '', popBack = null, popUnder = null;
  function popSay(t, kind) { var m = $('popMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function popOpen(kind, title, build) {
    if (popKind) { popClose(true); }
    popKind = kind; popBack = document.activeElement || null;
    popUnder = chartsOpen ? $('charts') : $('app');
    $('popT').textContent = title; $('popBody').textContent = ''; $('popBtns').textContent = ''; popSay('');
    $('popClose').hidden = kind === 'mat' || kind === 'gap'; /* 22.8.16: 확인 창은 '다시 볼게요'가 닫기라 머리 닫기는 숨겨요(버튼 수 줄이기) */
    $('pop').classList.toggle('bot', has(BOT, kind)); $('pop').querySelector('.menuIn').style.removeProperty('transform'); $('pop').querySelector('.menuIn').classList.remove('held', 'glide');
    $('pop').setAttribute('data-k', kind); /* 22.9.2: 순서 창은 알림 한 줄 자리를 미리 잡아 버튼이 안 움직여요 */
    build($('popBody'), $('popBtns'));
    guardLater(); $('pop').classList.remove('hide'); popUnder.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!popKind) { return; } var f = $('pop').querySelector('input') || $('popClose'); if (f) { try { f.focus(); } catch (x) {} } }, 30);
  }
  /* 화면 41: 글자를 치지 않는 창은 엄지가 닿는 아래에서 올라와요. 머리를 잡고 내리면 닫혀요(손가락을 1:1로 따라오고, 놓은 속도로 정해요).
     글자를 치는 창은 자판에 가리지 않게 위에 있어요 */
  var BOT = { rest: 1, gap: 1, why: 1 };
  (function () {
    var p = $('pop'), box = p.querySelector('.menuIn'), st = null, tm = 0;
    var put = function (y) { if (y) { box.style.setProperty('transform', 'translateY(' + y.toFixed(1) + 'px)'); } else { box.style.removeProperty('transform'); } };
    var nowY = function () { try { return new DOMMatrix(getComputedStyle(box).transform).m42 || 0; } catch (x) { return 0; } };
    p.addEventListener('pointerdown', function (e) {
      if (!p.classList.contains('bot') || !e.isPrimary || calm() || (e.target.closest && (e.target.closest('button') || !e.target.closest('.menuHead, .grab')))) { return; }
      clearTimeout(tm); var y = nowY(); box.classList.remove('glide'); box.classList.add('held'); put(y); st = { id: e.pointerId, y0: e.clientY, b: y, on: Math.abs(y) > 1, l: [[e.timeStamp, e.clientY]] };
    });
    p.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) { return; } var d = e.clientY - st.y0;
      if (!st.on) { if (Math.abs(d) < 10) { return; } st.on = true; st.y0 += d > 0 ? 10 : -10; d = e.clientY - st.y0; try { box.setPointerCapture(e.pointerId); } catch (x) {} }
      st.l.push([e.timeStamp, e.clientY]); if (st.l.length > 6) { st.l.shift(); }
      var y = st.b + d; put(y >= 0 ? y : -40 * (1 - 1 / (1 - y * 0.55 / 40)));
    });
    var end = function (e) {
      if (!st || e.pointerId !== st.id) { return; } var s = st; st = null; if (!s.on) { box.classList.remove('held'); return; }
      var a = s.l[0], z = s.l[s.l.length - 1], v = e.type === 'pointerup' && z[0] > a[0] && e.timeStamp - z[0] < 80 ? (z[1] - a[1]) / (z[0] - a[0]) : 0, y = nowY(), h = box.offsetHeight;
      box.classList.add('glide'); void box.offsetWidth;
      if (e.type === 'pointerup' && y + v * 160 > h * 0.4) { put(h + 24); tm = setTimeout(function () { box.classList.remove('glide', 'held'); if (popKind) { popClose(); } }, 200); }
      else { put(0); tm = setTimeout(function () { box.classList.remove('glide'); }, 380); /* held는 남겨 둬요. 떼면 올라오는 움직임이 다시 나와요 */ }
    };
    p.addEventListener('pointerup', end); p.addEventListener('pointercancel', end);
  })();
  function popClose(quiet) {
    if (!popKind) { return; }
    popKind = ''; guardLater(); $('pop').classList.add('hide'); $('popBody').textContent = ''; $('popBtns').textContent = '';
    if (popUnder && !lockMode) { popUnder.removeAttribute('aria-hidden'); } popUnder = null;
    var to = popBack; popBack = null;
    if (!quiet && to && to.focus && to.isConnected !== false && to.offsetParent !== null) { try { to.focus(); } catch (x) {} }
  }
  $('popClose').onclick = function () { popClose(); };
  $('pop').addEventListener('click', function (e) { if (e.target === $('pop')) { popClose(); } });
  document.addEventListener('keydown', function (e) { if (popKind && e.key === 'Escape') { e.stopPropagation(); popClose(); } }, true);
  function popBtn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }


  /* ---------- 기록 목록·합계(홈화면이 써요) ---------- */
  function recSum(vals, date) { /* 자산별 값 → 총합·순자산(입력 화면과 같은 셈) */
    var t = { tot: 0, net: 0, n: 0 };
    allA().forEach(function (a, k) { var v = num(vals[k]); if (v === null) { return; } t.n++; t.tot += v; t.net += selfPart(a, v, date); });
    return t;
  }
  function recList() { /* 적어 둔 날만, 오래된 것부터. 예전 서버(날짜 하나만 보냄)면 마지막 기록을 넣어요 */
    if (!D) { return []; }
    var out = (Array.isArray(D.options) ? D.options : []).filter(function (o) { return o && o.recorded; }).map(function (o) { return { date: o.date, vals: valsOf(o) }; });
    if (D.last && D.last.date && Array.isArray(D.last.values) && !out.some(function (o) { return o.date === D.last.date; })) { out.push({ date: D.last.date, vals: D.last.values }); }
    return out.filter(function (o) { return o.vals.some(function (v) { return num(v) !== null; }); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function agoText(date) { var n = daysBetween(date, D.today); return n === 0 ? '오늘' : n > 0 ? n + '일 전' : -n + '일 뒤'; }
  /* ---------- 화면 25 홈화면 (사용자 12-16 "최근 기록이 입력 완료하였을 때의 화면이면 좋겠어 … 최근 기록은 홈화면으로 라고 이름 붙이고
     홈화면이 기본 화면이 되게 해주고, 홈화면에서 입력화면으로 넘어가는 버튼도 만들어줘")
     앱을 열면 가장 최근 기록을 저장 완료 화면과 같은 모양으로 보여요. 아래 [‹ 이전 기록] [› 다음 기록] [○월 ○일 입력하기].
     보기만 해요: 서버에 묻거나 쓰지 않아요. 기록이 하나도 없으면 예전처럼 입력 화면부터. ---------- */
  var homeK = -1, homeArmed = false;
  function canHome() { return !!D && recList().length > 0; }
  function nextPick() { /* 입력하기가 여는 날짜: 다음 기록할 날(D.next), 없으면 맨 끝 날짜 */
    if (!D || !Array.isArray(D.options) || !D.options.length) { return -1; }
    var pick = D.options.length - 1;
    D.options.forEach(function (o, i) { if (o.date === D.next) { pick = i; } });
    return pick;
  }
  function showHome(k) {
    var list = recList(); if (!list.length) { return false; }
    if (typeof k === 'string') { var want = k; k = -1; list.forEach(function (o, i) { if (o.date === want) { k = i; } }); }
    homeK = (typeof k !== 'number' || k < 0 || k >= list.length) ? list.length - 1 : k;
    busy = false; confirmArmed = false; earlyArmed = false; offArmed = false; edited = false; typing = false; homeArmed = false;
    mode = 'home'; stage = 'home'; lastSave = null; cur = null; steps = []; at = 0; selAt = -1;
    var o = list[homeK], p = list[homeK - 1] || null, now = recSum(o.vals, o.date), was = p ? recSum(p.vals, p.date) : null, y = parts(o.date).y;
    setTitle((y === parts(D.today).y ? '' : (y % 100) + '년 ') + dhead(o.date), true); /* 입력 화면처럼 짧게(옆에 머리 버튼 세 개). 화면 30: 누르면 날짜를 골라 바로 가요 */
    $('dateBtn').setAttribute('aria-label', dlabel(o.date) + ' 기록, 누르면 다른 날짜로 가요');
    $('dday').textContent = agoText(o.date); $('dday').className = 'dday';
    doneBody(o.date, o.vals, was ? now.net - was.net : null);
    showBal(now.net, now.tot, was ? now.net - was.net : null, was ? now.tot - was.tot : null);
    var row = el('div', 'pair nav home');
    var older = icoBack(function () { homeStep(-1); }, '이전 기록'), newer = icoBack(function () { homeStep(1); }, '다음 기록');
    older.id = 'homeOld'; newer.id = 'homeNew'; newer.classList.add('fwd');
    older.disabled = homeK === 0; newer.disabled = homeK === list.length - 1;
    var pk = nextPick(), dr = pk < 0 ? null : draftOf(D.options[pk].date), word = dr ? ' 이어서 넣기' : ' 입력하기', go = navBtn(pk < 0 ? '입력하기' : dshort(D.options[pk].date) + word, 'save', 'homeGo', goInput);
    go.disabled = pk < 0;
    if (pk >= 0) { /* 화면 30: 이번 기록을 했는지 버튼에서 바로 */
      var gd = daysBetween(D.today, D.options[pk].date), gt = dr ? (draftN(dr) ? draftN(dr) + '개 넣음' : '메모 넣음') : D.options[pk].recorded || gd > 0 ? '' : gd === 0 ? '오늘' : -gd + '일 지남'; /* 오늘이거나 지났을 때만 */
      if (gt) { go.textContent = ''; go.classList.add('two'); go.appendChild(el('span', 'b1', dshort(D.options[pk].date) + word)); go.appendChild(el('span', 'b2', gt)); }
    }
    var ms0 = missed().filter(function (x) { return pk < 0 || x.date !== D.options[pk].date; });
    if (ms0.length) { /* 화면 30: 빠진 기록은 가장 오래된 날부터 채우게 */
      var mb = el('button', 'missB', ''); mb.type = 'button'; mb.id = 'missBtn';
      mb.appendChild(el('span', '', '빠진 기록' + (ms0.length > 1 ? ' ' + ms0.length : ''))); mb.appendChild(el('span', 'm2', dshort(ms0[0].date)));
      mb.setAttribute('aria-label', '빠진 기록 ' + ms0.length + '개, ' + dshort(ms0[0].date) + ' 채우기');
      mb.onclick = function () { if (busy || stale) { return; } say(''); openDate(optIndex(ms0[0].date), null); };
      var dn0 = $('rows').querySelector('.dn'); if (dn0) { dn0.insertBefore(mb, dn0.firstChild); }
    }
    var dl = Object.keys(DR).sort().filter(function (d) { return (pk < 0 || d !== D.options[pk].date) && !!draftOf(d); }).pop(); /* 화면 39: 다른 날짜에 넣던 값 */
    if (dl) {
      var db = el('button', 'missB drB', ''); db.type = 'button'; db.id = 'draftBtn'; db.appendChild(el('span', '', '넣던 기록')); db.appendChild(el('span', 'm2', dshort(dl)));
      db.setAttribute('aria-label', dlabel(dl) + '에 넣던 기록 이어서 넣기'); db.onclick = function () { if (busy || stale) { return; } say(''); openDate(optIndex(dl), null); };
      var dn1 = $('rows').querySelector('.dn'); if (dn1) { dn1.insertBefore(db, dn1.firstChild); }
    }
    row.appendChild(older); row.appendChild(newer); row.appendChild(go);
    $('btns').textContent = ''; $('btns').appendChild(row);
    $('homeBtn').setAttribute('aria-current', 'page');
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : (pk < 0 ? '시트에 다음 날짜 줄이 없어요' : ''), 'warn');
    syncGuard(); fitList();
    return true;
  }
  function homeStep(d) {
    if (mode !== 'home' || busy || stale) { return; }
    var n = recList().length, t = homeK + d; if (t < 0 || t >= n) { return; }
    buzz(4); homeSlide(d, 0, false);
    var f = $(d < 0 ? 'homeOld' : 'homeNew'); if (f && f.disabled) { f = $(d < 0 ? 'homeNew' : 'homeOld'); } if (f && !f.disabled) { try { f.focus(); } catch (x) {} } /* 끝에 닿아 버튼이 꺼져도 손이 갈 곳을 남겨요 */
  }
  /* 화면 30: 홈화면을 옆으로 밀면 이전·다음 기록 */
  var swAt = 0;
  function swiped() { return Date.now() - swAt < 400; }
  /* 화면 39 손맛: 손가락을 1:1로 따라오고, 끝에서는 점점 버텨요. 놓으면 그 속도로 멈출 자리를 어림해 넘길지 정하고,
     기록은 민 방향 그대로 들어와요. 들어오는 중에도 다시 잡을 수 있어요. 움직임 줄이기면 밀림 없이 바로 바뀌어요 */
  var homeSlide = (function () {
    var r = $('rows'), st = null, v = [], tm = 0;
    var pane = function () { return r.querySelector('.dn:not(.away)'); };
    var put = function (d, x) { if (d && d.style) { if (x) { d.style.setProperty('transform', 'translateX(' + x.toFixed(1) + 'px)'); } else { d.style.removeProperty('transform'); } } };
    var nowX = function (d) { try { var m = new DOMMatrix(getComputedStyle(d).transform); return m.m41 || 0; } catch (x) { return 0; } };
    var clean = function () { clearTimeout(tm); [].forEach.call(r.querySelectorAll('.dn.away'), function (n) { n.remove(); }); var d = pane(); if (d) { d.classList.remove('glide', 'throw'); } r.classList.remove('sliding'); };
    var glide = function (d, x, thrown) { void d.offsetWidth; d.classList.add('glide'); if (thrown) { d.classList.add('throw'); } put(d, x); };
    var ends = function (dx) { return (dx > 0 && homeK <= 0) || (dx < 0 && homeK >= recList().length - 1); };
    var stretch = function (dx) { var w = r.clientWidth || 320, a = Math.abs(dx); return (dx < 0 ? -1 : 1) * a * 0.55 * w / (w + 0.55 * a); };
    var turn = function (dir, x0, thrown) { /* dir 1 = 다음(왼쪽으로 밂) */
      var old = pane(), w = r.clientWidth || 320, ghost = null; clean();
      if (!calm() && old) { ghost = old.cloneNode(true); ghost.classList.add('away'); ghost.setAttribute('aria-hidden', 'true'); ghost.setAttribute('inert', ''); [].forEach.call(ghost.querySelectorAll('[id]'), function (n) { n.removeAttribute('id'); }); }
      showHome(homeK + dir); var d = pane(); if (!ghost || !d) { return; }
      r.classList.add('sliding'); r.appendChild(ghost); put(ghost, x0 || 0.01); put(d, x0 + dir * w); glide(d, 0, thrown); glide(ghost, -dir * w, false);
      tm = setTimeout(clean, 420);
    };
    r.addEventListener('pointerdown', function (e) {
      if (mode !== 'home' || !e.isPrimary || e.pointerType === 'mouse') { st = null; return; }
      var d = pane(), x = d ? nowX(d) : 0; st = { x: e.clientX, y: e.clientY, on: false, b: x }; v = [{ x: e.clientX, t: e.timeStamp }];
      if (d && Math.abs(x) > 1) { clean(); put(d, x); st.on = true; } /* 움직이는 중에 잡기: 보이는 자리에서 이어 가요 */
    });
    r.addEventListener('pointermove', function (e) {
      if (!st || !e.isPrimary) { return; } var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.abs(dy) > 10 && Math.abs(dy) > Math.abs(dx)) { st = null; return; } if (Math.abs(dx) > 10) { st.on = true; st.x += dx > 0 ? 10 : -10; dx = e.clientX - st.x; } else { return; } }
      v.push({ x: e.clientX, t: e.timeStamp }); while (v.length > 2 && e.timeStamp - v[0].t > 90) { v.shift(); }
      var x = st.b + dx; put(pane(), calm() ? 0 : ends(x) ? stretch(x) : x);
    });
    var fin = function (e, cancel) {
      var a = st; st = null; if (!a || !a.on) { return; } swAt = Date.now();
      var d = pane(), x = a.b + e.clientX - a.x, f = v[0], dt = e.timeStamp - f.t, sp = dt > 8 && dt < 200 ? (e.clientX - f.x) / dt : 0, stop = x + sp * 160, w = r.clientWidth || 320; /* 속도 × 0.16초 = 멈출 자리 */
      if (cancel || ends(x) || Math.abs(stop) < w * 0.35 || stop * x < 0) { if (d) { glide(d, 0, !cancel); clearTimeout(tm); tm = setTimeout(clean, 420); } return; }
      buzz(4); turn(x > 0 ? -1 : 1, calm() ? 0 : x, true);
    };
    r.addEventListener('pointerup', function (e) { fin(e, false); });
    r.addEventListener('pointercancel', function (e) { fin(e, true); });
    return turn;
  })();
  function goInput() { /* 홈화면 → 입력 화면(다음 기록할 날) */
    if (!D || busy || stale) { return; }
    var pk = nextPick(); if (pk < 0) { say('시트에 다음 날짜 줄이 없어요', 'warn'); return; }
    say(''); openDate(pk, null);
  }
  function goHome() { /* 머리 [홈화면] 또는 첫 자산에서 이전(‹)·폰 뒤로 가기 */
    if (!D || stale || busy || !canHome()) { return; }
    if (mode === 'edit' && edited && DRAFT.can()) { DRAFT.flush(); } /* 화면 39: 넣던 값은 남아 있어서 묻지 않아요 */
    else if (mode === 'edit' && edited && !homeArmed) { homeArmed = true; say('적은 값이 지워져요. 한 번 더 누르면 나가요', 'warn'); return; }
    say(''); showHome();
    var ae = document.activeElement; if (!ae || ae === document.body || ae.isConnected === false) { var f = $('homeGo'); if (f && !f.disabled) { try { f.focus(); } catch (x) {} } } /* 누른 ‹ 버튼이 사라졌으면 입력하기로 */
  }
  $('homeBtn').onclick = goHome;
  document.addEventListener('keydown', function (e) { /* 컴퓨터 자판: 홈화면에서 좌우 화살표로 기록 넘기기 */
    if (mode !== 'home' || lockMode || menuOpen || chartsOpen || mgOpen || dsOpen || popKind || qOpen || stale || busy) { return; }
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) { return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); homeStep(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); homeStep(1); }
  });

  /* A2 입력 순서: 이 기기에만 기억해요(이름 목록). 모르는 이름(새 자산)은 원래 순서대로 뒤에 */
  var ORD_KEY = 'asset.order';
  function ordGet() { try { var a = JSON.parse(pref(ORD_KEY, '[]')); return Array.isArray(a) ? a.filter(function (n) { return typeof n === 'string' && n.length <= 80; }).slice(0, 60) : []; } catch (x) { return []; } }
  function ordSet(a) { prefSet(ORD_KEY, a && a.length ? JSON.stringify(a.slice(0, 60)) : null); }
  function ordSort(list, nameOf) {
    var r = Object.create(null); ordGet().forEach(function (n, i) { if (r[n] === undefined) { r[n] = i; } });
    return list.map(function (x, i) { var k = r[nameOf(x)]; return { x: x, r: k === undefined ? 1e6 + i : k }; }).sort(function (a, b) { return a.r - b.r; }).map(function (p) { return p.x; });
  }
  function reorder() { /* 22.9.2: 정한 순서가 없으면(시트 순서로) 시트 순서로 되돌려요. 이미 넣기 시작했으면 보던 자산을 그대로, 아직 아무것도 안 넣었으면 새 순서의 첫 자산부터(22.8 점검) */
    if (mode === 'home') { showHome(homeK); return; } /* 화면 25: 홈화면 목록도 새 순서로 */
    if (!steps.length || mode !== 'edit') { return; }
    var s0 = steps[at], fresh = !steps.some(function (x) { return x.touched; }); steps = ordSort(steps.slice().sort(function (p, q) { return p.k - q.k; }), function (s) { return s.a.name; }); at = fresh ? 0 : Math.max(0, steps.indexOf(s0));
    if (stage === 'step') { showStep(at); } else if (stage === 'review') { showReview(); }
  }
  function openOrder(back) {
    if (!D || !Array.isArray(D.assets)) { return; }
    var base = function () { return D.assets.filter(function (a) { return a.end === '' || a.end >= D.today; }).map(function (a) { return a.name; }); };
    var names = ordSort(base(), function (n) { return n; });
    popOpen('order', '입력 순서·아이콘', function (body, btns) {
      var ol = el('ol', 'ord'); ol.id = 'ordList'; body.appendChild(ol);
      var paint = function (focusName) {
        ol.textContent = '';
        names.forEach(function (n, j) {
          var li = el('li', 'orow');
          var ib = popBtn('', 'ghost oic', function () { openIcon(n); }); ib.setAttribute('aria-label', nmOf(n) + ' 아이콘 바꾸기, 지금 ' + AIC[icoOf(n)][0]); ib.appendChild(aIco(n)); li.appendChild(ib); /* 22.8.16 */
          li.appendChild(el('span', 'onm', nmOf(n)));
          var gp = el('button', 'og'); gp.type = 'button'; gp.appendChild(gripIcon());
          gp.setAttribute('aria-label', nmOf(n) + ', ' + (j + 1) + '번째. 끌거나 위아래 화살표로 옮겨요');
          gp.addEventListener('keydown', function (e) {
            if (e.key !== 'ArrowUp' && e.key !== 'ArrowDown') { return; }
            e.preventDefault(); move(j, e.key === 'ArrowUp' ? -1 : 1);
          });
          gp.addEventListener('pointerdown', function (e) { dragStart(e, j, li, gp); });
          gp.addEventListener('click', function (e) { e.preventDefault(); }); /* 손잡이는 누르기만으로는 아무 일도 안 해요 */
          li.appendChild(gp); ol.appendChild(li);
          if (n === focusName) { setTimeout(function () { try { gp.focus(); } catch (x) {} }, 0); }
        });
      };
      var commit = function (from, to) {
        if (to === from) { paint(''); return; }
        var n = names.splice(from, 1)[0]; names.splice(to, 0, n);
        ordSet(names); paint(n); reorder(); popSay(n + ' ' + (to + 1) + '번째');
      };
      var move = function (j, d) { /* 키보드: 한 칸씩 */
        var t = j + d; if (t < 0 || t >= names.length) { return; }
        buzz(6); commit(j, t);
      };
      /* 22.9 끌어서 옮기기(사용자 "드래그해서 옮길 수 있게, 움직이는 애니메이션이 매우 부드럽게"):
         끄는 줄은 손가락을 그대로 따라오고, 나머지 줄은 빈자리를 만들며 부드럽게 비켜요. 놓으면 제자리로 스르륵 들어간 뒤 저장해요.
         창 위·아래 끝에 가까이 끌면 목록이 저절로 따라 움직여요. 움직임 줄이기 설정이면 비키는 움직임 없이 바로 바뀌어요 */
      var dg = null;
      var scroller = function () { for (var n = ol.parentNode; n && n !== document.body; n = n.parentNode) { if (n.classList && n.classList.contains('menuIn')) { return n; } } return null; };
      var dragStart = function (e, j, li, gp) {
        if (dg || (e.pointerType === 'mouse' && e.button !== 0) || !e.isPrimary) { return; }
        e.preventDefault();
        var rows = Array.prototype.slice.call(ol.children), sc = scroller();
        var h = rows.length > 1 ? rows[1].offsetTop - rows[0].offsetTop : li.offsetHeight;
        dg = { from: j, to: j, li: li, rows: rows, h: h, y0: e.clientY, s0: sc ? sc.scrollTop : 0, sc: sc, y: e.clientY, id: e.pointerId, gp: gp, raf: 0 };
        try { gp.setPointerCapture(e.pointerId); } catch (x) {}
        li.classList.add('drag'); ol.classList.add('dragging'); buzz(8);
        gp.addEventListener('pointermove', dragMove); gp.addEventListener('pointerup', dragEnd); gp.addEventListener('pointercancel', dragCancel);
        dg.raf = requestAnimationFrame(edge);
      };
      var place = function () {
        var d = dg, dy = d.y - d.y0 + (d.sc ? d.sc.scrollTop - d.s0 : 0), n = d.rows.length;
        dy = Math.max(-d.from * d.h, Math.min((n - 1 - d.from) * d.h, dy));
        if (d.li.style) { d.li.style.setProperty('transform', 'translateY(' + dy.toFixed(1) + 'px)'); }
        var to = Math.max(0, Math.min(n - 1, d.from + Math.round(dy / d.h)));
        if (to !== d.to) { d.to = to; buzz(4); }
        d.rows.forEach(function (r, k) {
          if (k === d.from || !r.style) { return; }
          var sh = d.from < k && k <= to ? -d.h : to <= k && k < d.from ? d.h : 0;
          r.style.setProperty('transform', sh ? 'translateY(' + sh + 'px)' : 'none');
        });
      };
      var dragMove = function (e) { if (!dg || e.pointerId !== dg.id) { return; } dg.y = e.clientY; place(); };
      var edge = function () { /* 창 끝 가까이: 목록이 저절로 따라 움직여요 */
        if (!dg) { return; }
        if (dg.sc) {
          var r = dg.sc.getBoundingClientRect(), zone = 48, v = 0;
          if (dg.y < r.top + zone) { v = -Math.ceil((r.top + zone - dg.y) / 6); } else if (dg.y > r.bottom - zone) { v = Math.ceil((dg.y - r.bottom + zone) / 6); }
          if (v) { var was = dg.sc.scrollTop; dg.sc.scrollTop = was + v; if (dg.sc.scrollTop !== was) { place(); } }
        }
        dg.raf = requestAnimationFrame(edge);
      };
      var cleanup = function () {
        var d = dg; dg = null; cancelAnimationFrame(d.raf);
        d.gp.removeEventListener('pointermove', dragMove); d.gp.removeEventListener('pointerup', dragEnd); d.gp.removeEventListener('pointercancel', dragCancel);
        return d;
      };
      var dragEnd = function (e) {
        if (!dg || e.pointerId !== dg.id) { return; }
        dg.y = e.clientY; place();
        var d = cleanup(), quiet = calm();
        d.li.classList.remove('drag'); d.li.classList.add('settle');
        if (d.li.style) { d.li.style.setProperty('transform', 'translateY(' + ((d.to - d.from) * d.h) + 'px)'); }
        if (d.to !== d.from) { buzz(10); }
        setTimeout(function () { ol.classList.remove('dragging'); commit(d.from, d.to); }, quiet ? 0 : 380);
      };
      var dragCancel = function () {
        if (!dg) { return; }
        var d = cleanup(); d.li.classList.remove('drag'); d.li.classList.add('settle');
        d.rows.forEach(function (r) { if (r.style) { r.style.setProperty('transform', 'none'); } });
        setTimeout(function () { ol.classList.remove('dragging'); paint(''); }, calm() ? 0 : 260);
      };
      paint('');
      if (back) { setTimeout(function () { if (popKind !== 'order') { return; } var k = names.indexOf(back), t = k >= 0 ? ol.children[k] && ol.children[k].firstChild : null; if (t) { try { t.focus(); } catch (x) {} } }, 40); }
      var row = el('div', 'pair');
      row.appendChild(popBtn('시트 순서로', 'ghost', function () { ordSet(null); names = base(); paint(''); reorder(); }));
      row.appendChild(popBtn('다 했어요', 'save', function () { popClose(); }));
      btns.appendChild(row);
    });
  }
  function gripIcon() { var g = sv('svg', { viewBox: '0 0 20 20', width: 20, height: 20, 'aria-hidden': 'true', focusable: 'false', 'class': 'oi' }); sv('path', { d: 'M4 6.5h12M4 10h12M4 13.5h12' }, g); return g; }

  /* 22.8.16 자산 아이콘(사용자 "이름 옆에 어울리는 아이콘, 귀엽게"): 앱 안에서 직접 그린 그림만(밖 그림·글꼴 없음).
     처음엔 이름으로 골라 두고, '입력 순서·아이콘'에서 바꾸면 이 폰에만 기억해요(시트는 그대로) */
  var ICO_KEY = 'asset.icons';
  var AIC = {
    btc: ['비트코인', [['circle', { cx: 12, cy: 12, r: 8.5, 'class': 'c' }], ['path', { 'class': 'ws', d: 'M10.2 7.6v8.8M10.2 7.9h3a2 2 0 0 1 0 4h-3M10.2 11.9h3.5a2.25 2.25 0 0 1 0 4.5h-3.5M11.4 6.4v1.4M13.2 6.4v1.4M11.4 16.3v1.4M13.2 16.3v1.4' }], ['path', { 'class': 'ws', d: 'M6.4 9.6a6.2 6.2 0 0 1 2.2-2.8', opacity: '.6' }]]],
    pig: ['저금통', [['circle', { cx: 12, cy: 4.6, r: 2.3, 'class': 'g' }], ['path', { 'class': 'c', d: 'M5 13.2c0-3.4 3.2-5.9 7.2-5.9 3.3 0 5.6 1.6 6.6 3.8l1.6.2v3.6l-1.7.4c-.5 1-1.3 1.9-2.3 2.5V20h-2.4v-1.5h-3.4V20H8.2v-2.2C6.2 16.7 5 15.1 5 13.2z' }], ['path', { 'class': 'c', d: 'M9.4 8.4 8.8 5.8l2.6 1.5z' }], ['circle', { cx: 14.6, cy: 11.4, r: 1, 'class': 'k' }], ['circle', { cx: 16.4, cy: 13.6, r: 1.1, 'class': 'w', opacity: '.55' }], ['path', { 'class': 'ks', d: 'M10.2 9.6h2.8' }], ['path', { 'class': 'ks', d: 'M5.1 12.4c-1.3-.3-1.6-1.6-.6-2' }]]],
    bank: ['은행', [['path', { 'class': 'c cr', d: 'M4.4 9.6 12 4.6l7.6 5z' }], ['circle', { cx: 12, cy: 7.8, r: 1.1, 'class': 'w' }], ['rect', { x: 6, y: 10.8, width: 2.3, height: 6.4, rx: 1, 'class': 'c' }], ['rect', { x: 10.85, y: 10.8, width: 2.3, height: 6.4, rx: 1, 'class': 'c' }], ['rect', { x: 15.7, y: 10.8, width: 2.3, height: 6.4, rx: 1, 'class': 'c' }], ['rect', { x: 4.4, y: 17.8, width: 15.2, height: 2.4, rx: 1.2, 'class': 'c' }]]],
    book: ['통장', [['rect', { x: 5.5, y: 3.8, width: 13, height: 16.4, rx: 2.6, 'class': 'c' }], ['rect', { x: 5.5, y: 3.8, width: 3.2, height: 16.4, rx: 1.6, 'class': 'k', opacity: '.16' }], ['rect', { x: 10.4, y: 6.8, width: 6, height: 3.4, rx: 1.2, 'class': 'w' }], ['circle', { cx: 11.9, cy: 14.1, r: .95, 'class': 'k' }], ['circle', { cx: 15.1, cy: 14.1, r: .95, 'class': 'k' }], ['path', { 'class': 'ks', d: 'M12.4 16.1q1.1.9 2.2 0' }]]],
    house: ['집', [['rect', { x: 15.2, y: 5.4, width: 2.3, height: 4.2, rx: .9, 'class': 'c' }], ['path', { 'class': 'c cr', d: 'M4.8 11.4 12 5.2l7.2 6.2V19a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 19z' }], ['path', { 'class': 'w', d: 'M12 17.8 9.8 15.7a1.35 1.35 0 0 1 2.2-1.6 1.35 1.35 0 0 1 2.2 1.6z' }]]],
    shield: ['방패', [['path', { 'class': 'c cr', d: 'M12 3.8 18.6 6.4v5.1c0 4.1-2.8 7-6.6 8.7-3.8-1.7-6.6-4.6-6.6-8.7V6.4z' }], ['path', { 'class': 'w', d: 'm12 8.2 1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z' }]]],
    sprout: ['새싹', [['path', { 'class': 'ls', d: 'M12 12.6V8.6' }], ['path', { 'class': 'l', d: 'M12 9.2C11.6 6.6 9.6 5.2 7 5.4c.2 2.6 2.2 4.2 5 3.8z' }], ['path', { 'class': 'l', d: 'M12 8.4c.4-2.4 2.3-3.8 4.9-3.6-.2 2.5-2.1 4-4.9 3.6z' }], ['path', { 'class': 'c', d: 'M7.2 13.6h9.6l-1.1 5.5a1.4 1.4 0 0 1-1.4 1.1H9.7a1.4 1.4 0 0 1-1.4-1.1z' }], ['rect', { x: 6.2, y: 12.2, width: 11.6, height: 2.6, rx: 1.3, 'class': 'c' }], ['circle', { cx: 10.6, cy: 16.7, r: .85, 'class': 'k' }], ['circle', { cx: 13.4, cy: 16.7, r: .85, 'class': 'k' }]]],
    chart: ['주식', [['rect', { x: 5, y: 13.2, width: 3.6, height: 6.6, rx: 1.4, 'class': 'c', opacity: '.5' }], ['rect', { x: 10.2, y: 10.4, width: 3.6, height: 9.4, rx: 1.4, 'class': 'c', opacity: '.75' }], ['rect', { x: 15.4, y: 7.4, width: 3.6, height: 12.4, rx: 1.4, 'class': 'c' }], ['path', { 'class': 'ks', d: 'M4.8 10.4 8.8 7l3 2 5.2-4.6M14.4 4.2h2.8V7' }]]],
    dollar: ['달러', [['circle', { cx: 12, cy: 12, r: 8.5, 'class': 'c' }], ['path', { 'class': 'ws', d: 'M14.6 8.9c-.5-.9-1.5-1.4-2.6-1.4-1.5 0-2.6.8-2.6 2s1.1 1.7 2.6 2 2.7.8 2.7 2.1-1.2 2.1-2.7 2.1c-1.2 0-2.2-.5-2.7-1.5M12 6.2v1.3M12 16.5v1.3' }]]],
    wallet: ['지갑', [['rect', { x: 6.4, y: 4.2, width: 9.4, height: 4.4, rx: 1, 'class': 'l' }], ['rect', { x: 4, y: 6.8, width: 16, height: 12.8, rx: 3, 'class': 'c' }], ['rect', { x: 4, y: 6.8, width: 16, height: 3.4, rx: 1.7, 'class': 'k', opacity: '.14' }], ['rect', { x: 14, y: 11.6, width: 6.8, height: 4.4, rx: 2.2, 'class': 'w' }], ['circle', { cx: 16.5, cy: 13.8, r: 1, 'class': 'k' }]]],
    gold: ['금', [['path', { 'class': 'c cr', d: 'M4 19.4l1.7-4.6h5l1.7 4.6z' }], ['path', { 'class': 'c cr', d: 'M11.6 19.4l1.7-4.6h5l1.7 4.6z' }], ['path', { 'class': 'c cr', d: 'M7.8 13.4l1.7-4.6h5l1.7 4.6z' }], ['path', { 'class': 'ws', d: 'M10.6 11.6l.6-1.4', opacity: '.8' }], ['path', { 'class': 'g', d: 'm18.6 3.8.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z' }]]],
    umbrella: ['우산', [['path', { 'class': 'ks', d: 'M12 12.2v5.8a1.8 1.8 0 0 1-3.6 0M12 4.4V3' }], ['path', { 'class': 'c cr', d: 'M3.8 12.4a8.2 8.2 0 0 1 16.4 0c-.9-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.9-.9-2.2-.9-3.2 0z' }]]],
    car: ['자동차', [['path', { 'class': 'c cr', d: 'M3.6 15.2v-2.4l2-4.2a2 2 0 0 1 1.8-1.2h9.2a2 2 0 0 1 1.8 1.2l2 4.2v2.4a1.2 1.2 0 0 1-1.2 1.2H4.8a1.2 1.2 0 0 1-1.2-1.2z' }], ['path', { 'class': 'w', d: 'M7.3 11.6l1.3-2.7h6.8l1.3 2.7z' }], ['circle', { cx: 7.6, cy: 16.6, r: 2, 'class': 'k' }], ['circle', { cx: 16.4, cy: 16.6, r: 2, 'class': 'k' }]]],
    heart: ['하트', [['path', { 'class': 'c cr', d: 'M12 19.6 5.3 13.1a4.1 4.1 0 0 1 6.7-4.7 4.1 4.1 0 0 1 6.7 4.7z' }], ['circle', { cx: 8.6, cy: 11.4, r: 1.1, 'class': 'w', opacity: '.7' }]]],
    star: ['별', [['path', { 'class': 'c cr', d: 'm12 3.8 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.1 7.2 18.7l.9-5.4-3.9-3.8 5.4-.8z' }], ['circle', { cx: 10.5, cy: 11.4, r: .85, 'class': 'k' }], ['circle', { cx: 13.5, cy: 11.4, r: .85, 'class': 'k' }], ['path', { 'class': 'ks', d: 'M11 13.4q1 .8 2 0' }]]]
  };
  var AIC_ORDER = ['btc', 'pig', 'bank', 'book', 'chart', 'sprout', 'shield', 'house', 'dollar', 'gold', 'wallet', 'umbrella', 'car', 'heart', 'star'];
  /* 이름으로 고르기: 앞 규칙이 먼저예요('도약계좌'는 새싹, '통장(+외화)'는 통장) */
  var AIC_GUESS = [[/비트|btc|코인|이더|eth|가상\s*자산|암호\s*화폐|crypto/i, 'btc'], [/적금|저금|^저축/, 'pig'], [/예금|정기|은행|뱅크|bank|파킹|cma/i, 'bank'],
    [/청약|주택|아파트|부동산|전세|월세|보증금|집/, 'house'], [/공제|군인|교원/, 'shield'], [/도약|청년|isa|irp|연금|노후|퇴직/i, 'sprout'],
    [/주식|etf|펀드|증권|투자|나스닥|s&p|코스피|미국/i, 'chart'], [/통장|계좌|입출금|월급|생활비/, 'book'], [/외화|달러|usd|엔화|유로|환전/i, 'dollar'],
    [/현금|지갑|비상금|용돈/, 'wallet'], [/^금($|[\s(·]|현물|통장|투자)|금괴|금현물|골드|gold|실버/i, 'gold'], [/보험/, 'umbrella'], [/자동차|차량|^차$/, 'car'], [/부모|가족|엄마|아빠|선물/, 'heart']];
  function icoGuess(n) { n = String(n || ''); for (var i = 0; i < AIC_GUESS.length; i++) { if (AIC_GUESS[i][0].test(n)) { return AIC_GUESS[i][1]; } } return 'star'; }
  function icoMap() { try { var o = JSON.parse(pref(ICO_KEY, '{}')); return o && typeof o === 'object' && !Array.isArray(o) ? o : {}; } catch (x) { return {}; } }
  function icoPicked(n) { var m = icoMap(); return has(m, n) && typeof m[n] === 'string' && has(AIC, m[n]) ? m[n] : ''; }
  function icoOf(n) { return icoPicked(n) || icoGuess(n); }
  function icoSet(n, id) {
    var m = icoMap(), o = {}, k = 0;
    Object.keys(m).forEach(function (x) { if (k < 59 && x !== n && x.length <= 60 && typeof m[x] === 'string' && has(AIC, m[x])) { o[x] = m[x]; k++; } });
    if (id && has(AIC, id) && String(n).length <= 60) { o[n] = id; }
    prefSet(ICO_KEY, Object.keys(o).length ? JSON.stringify(o) : null);
  }
  function icoSvg(id) {
    var d = AIC[has(AIC, id) ? id : 'star'], g = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' });
    d[1].forEach(function (p) { sv(p[0], p[1], g); });
    return g;
  }
  function aIco(name, extra) { var id = icoOf(name), sp = el('span', 'aic ai-' + id + (extra ? ' ' + extra : '')); sp.setAttribute('aria-hidden', 'true'); sp.appendChild(icoSvg(id)); return sp; }
  function openIcon(name) {
    var lab = function (id) { return AIC[id][0]; };
    popOpen('icon', name + ' 아이콘', function (body, btns) {
      var grid = el('div', 'icoG'); grid.setAttribute('role', 'group'); grid.setAttribute('aria-label', name + ' 아이콘 고르기'); body.appendChild(grid);
      var paint = function (pop) {
        var nowId = icoOf(name); grid.textContent = '';
        AIC_ORDER.forEach(function (id) {
          var b = popBtn('', 'icoB' + (id === nowId ? ' on' : '') + (id === pop ? ' pop' : ''), function () { icoSet(name, id === icoGuess(name) ? null : id); buzz(6); paint(id); repaintIcons(); popSay(lab(id) + '(으)로 바꿨어요'); var f = grid.querySelector('.on'); if (f) { try { f.focus(); } catch (x) {} } });
          b.setAttribute('aria-pressed', id === nowId ? 'true' : 'false'); b.setAttribute('aria-label', lab(id) + (id === icoGuess(name) ? ', 이름에 맞는 것' : ''));
          var t = el('span', 'aic ai-' + id); t.setAttribute('aria-hidden', 'true'); t.appendChild(icoSvg(id)); b.appendChild(t); grid.appendChild(b);
        });
      };
      paint('');
      var row = el('div', 'pair');
      row.appendChild(popBtn('이름대로', 'ghost', function () { icoSet(name, null); buzz(6); paint(icoGuess(name)); repaintIcons(); popSay('이름에 맞는 ' + lab(icoGuess(name)) + '(으)로 돌려놨어요'); }));
      row.appendChild(popBtn('다 했어요', 'save', function () { openOrder(name); }));
      btns.appendChild(row);
    });
    setTimeout(function () { var f = document.querySelector('#pop .icoB.on'); if (f && popKind === 'icon') { try { f.focus(); } catch (x) {} } }, 40);
  }
  function repaintIcons() { /* 고른 아이콘을 바로 보이게(창 아래 화면도) */
    if (stage === 'step' && steps.length) { var o = document.querySelector('#card .an .aic'); if (o && o.parentNode) { o.parentNode.replaceChild(aIco(steps[at].a.name), o); } }
    else if (stage === 'review') { showReview(); }
    else if (stage === 'home') { showHome(homeK); }
  }

  /* A3 메모: 날짜마다 한 줄(40자). 확인 화면에서 남기고, 저장할 때 같이 보내요(값을 안 바꿔도 메모만 저장돼요) */
  function openMemo() {
    if (!cur || busy) { return; }
    popOpen('memo', dshort(cur.date) + ' 메모', function (body, btns) {
      var inp = el('input', 'gin'); inp.id = 'memoIn'; inp.setAttribute('aria-label', '메모 한 줄, 40자까지'); inp.placeholder = '예: 보너스 들어옴'; inp.type = 'text'; inp.maxLength = 40; inp.setAttribute('maxlength', '40'); inp.autocomplete = 'off'; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('enterkeyhint', 'done');
      inp.value = memoNow(); body.appendChild(inp);
      var hint = el('p', 'ghint', ''); hint.id = 'memoHint'; body.appendChild(hint);
      var paint = function () { var t = memoClean(inp.value); hint.textContent = t.length + '/40'; };
      inp.addEventListener('input', paint); paint();
      var ok = function () { cur.memoNew = memoClean(inp.value); edited = true; confirmArmed = false; earlyArmed = false; buzz(8); popClose(true); showReview(); try { $('memoRow').focus(); } catch (x) {} };
      inp.addEventListener('keydown', function (e) { if (e.key !== 'Enter') { return; } e.preventDefault(); if (e.isComposing) { /* 한글 조합 중 Enter: 마지막 글자가 들어간 뒤에 정해요 */ var once = function () { inp.removeEventListener('compositionend', once); setTimeout(ok, 0); }; inp.addEventListener('compositionend', once); return; } ok(); });
      var row = el('div', 'pair gb'); /* 닫기는 머리에 하나만(22.8 점검: 닫기 두 개) */
      if (memoNow()) { row.appendChild(popBtn('지우기', 'ghost danger', function () { inp.value = ''; ok(); })); }
      row.appendChild(popBtn('확인', 'save', ok));
      btns.appendChild(row);
    });
  }

  /* 넣은 돈과 시세·이자(화면 41에서 셈법을 바로잡음). 자산마다 '그사이 넣은(뺀) 돈'을 정하고, 남은 변화가 시세·이자예요.
     1) 직접 적은 넣은 돈이 있으면 그 금액 2) 새로 생긴 자산은 전부 넣은 돈, 끝나거나 0원이 된 자산은 전부 뺀 돈
     3) 현금(통장)은 바뀐 만큼 전부 넣거나 쓴 돈 4) 매달 넣는 자산은 매달 금액 × 지난 달 수 5) 나머지는 0
     그래서 통장에서 빼서 비트코인을 사면 −와 +가 서로 지워져요 */
  function isCash(n) { var M = mgM(), c = ''; if (M) { M.list.some(function (x) { if (x.name === n) { c = x.cat || ''; return true; } return false; }); } return /현금|통장|입출금/.test(c); }
  function flowSet(n, date) { return FL[date] && has(FL[date], n) ? FL[date][n] : null; }
  function flowOf(a, p, v, from, date) { /* 자산 전체 금액 기준(내 몫 곱하기 전) */
    var f = flowSet(a.name, date); if (f !== null) { return f; }
    if (!p || !v) { return (v || 0) - (p || 0); }
    if (isCash(a.name)) { return v - p; }
    return a.monthly > 0 && active(a, date) ? a.monthly * paidM(a, from, date) : 0;
  }
  function splitA(date) { /* 자산마다 [넣은 돈, 시세·이자](내 몫). 셈할 수 없으면 null */
    var o = optAt(date); if (!o || !o.prev || typeof o.prev.date !== 'string' || !YMD.test(o.prev.date)) { return null; }
    var vv = valsOf(o), pp = valsOf(o.prev), out = [];
    allA().forEach(function (a, k) {
      var v = num(vv[k]), p = num(pp[k]); if (v === null && p === null) { return; }
      var chg = selfPart(a, v || 0, date) - selfPart(a, p || 0, o.prev.date), f = flowOf(a, p, v, o.prev.date, date), whole = f === (v || 0) - (p || 0);
      var r = a.ratioDate && date >= a.ratioDate ? a.ratio2 : a.ratio, dep = whole ? chg : f * r;
      out.push({ a: a, p: p, v: v, raw: (v || 0) - (p || 0), f: f, chg: chg, dep: dep, mkt: chg - dep });
    });
    return out;
  }
  function split(date, change) {
    if (change === null || change === undefined || !isFinite(change)) { return null; }
    var l = splitA(date); if (!l) { return null; }
    var dep = Math.round(l.reduce(function (t, x) { return t + x.dep; }, 0));
    return { dep: dep, mkt: Math.round(change) - dep, change: Math.round(change) };
  }
  /* 넣은 돈 적기: 지난번보다 바뀐 금액을 '넣은 돈'과 '시세·이자'로 갈라요. 적으면 바로 남아요(시트엔 안 가요) */
  function openFlow(a, p, v, date, after) {
    var raw = v - (p || 0), was = flowSet(a.name, date), cur0 = was !== null ? was : 0, neg = cur0 < 0 || (was === null && raw < 0);
    popOpen('flow', '넣은 돈', function (body, btns) {
      var hd = el('div', 'flH'); hd.appendChild(aIco(a.name)); hd.appendChild(el('b', '', nmOf(a.name))); hd.appendChild(el('span', cls(raw), signed(raw))); body.appendChild(hd);
      var sg = el('div', 'unit flS'); sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', '넣었는지 뺐는지'); body.appendChild(sg);
      var inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'gin'; inp.id = 'flowIn'; inp.autocomplete = 'off'; inp.placeholder = '0'; inp.setAttribute('aria-label', '그사이 넣거나 뺀 돈, 원'); setVal(inp, was === null ? null : Math.abs(was));
      var rs = el('div', 'flR'); rs.id = 'flowRs'; rs.setAttribute('aria-live', 'polite');
      var now = function () { var x = readVal(inp) || 0; return neg ? -x : x; };
      var paint = function () {
        sg.textContent = ''; [[false, '넣은 돈'], [true, '뺀 돈']].forEach(function (z) { var b = el('button', '', z[1]); b.type = 'button'; b.setAttribute('aria-pressed', neg === z[0] ? 'true' : 'false'); b.onclick = function () { if (neg === z[0]) { return; } neg = z[0]; buzz(6); paint(); }; sg.appendChild(b); });
        rs.textContent = ''; var m = raw - now(); rs.appendChild(el('span', '', '시세·이자')); rs.appendChild(el('b', cls(m), m ? signed(m) : '0'));
      };
      inp.addEventListener('input', function () { setVal(inp, readVal(inp)); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} paint(); });
      body.appendChild(inp);
      var qk = el('div', 'flQ'); var all = el('button', 'kb', '전부 ' + (raw < 0 ? '뺀 돈' : '넣은 돈')); all.type = 'button'; all.id = 'flowAll'; all.onclick = function () { neg = raw < 0; setVal(inp, Math.abs(raw)); buzz(6); paint(); }; qk.appendChild(all); body.appendChild(qk);
      body.appendChild(rs); paint();
      if (!FLOW.can()) { popSay('앱 잠금이 꺼져 있어서 앱을 닫으면 지워져요', 'warn'); }
      var done = function (x) { FLOW.set(date, a.name, x); buzz(12); popClose(true); after(); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(now()); } });
      var row = el('div', 'pair'); if (was !== null) { row.appendChild(popBtn('지우기', 'ghost', function () { done(null); })); }
      var ok = popBtn('확인', 'save', function () { done(now()); }); ok.id = 'flowOk'; row.appendChild(ok); btns.appendChild(row);
    });
  }
  function canFlow(a, p, v) { return p !== null && v !== null && !!p && !!v && p !== v && !isCash(a.name); }
  /* 저장한 뒤 한눈에: 순자산이 얼마 바뀌었고, 그중 넣은 돈과 시세·이자가 얼마인지. 누르면 자산마다 */
  function sumStrip(date, chg) {
    var q = split(date, chg); if (!q) { return null; }
    var b = el('button', 'sumS'); b.type = 'button'; b.id = 'sumS';
    [['지난번보다', q.change], ['넣은 돈', q.dep], ['시세·이자', q.mkt]].forEach(function (z) { var c = el('span', 'sumC'); c.appendChild(el('span', 'sumK', z[0])); c.appendChild(el('b', hid() ? '' : cls(z[1]), hid() ? DASH_S : z[1] ? hSH(z[1]) : '0')); b.appendChild(c); });
    b.setAttribute('aria-label', '순자산이 지난번보다 ' + (q.change ? hS(q.change) : '그대로') + ', 넣은 돈 ' + (q.dep ? hS(q.dep) : '없음') + ', 시세와 이자 ' + (q.mkt ? hS(q.mkt) : '없음') + '. 누르면 자산마다 봐요');
    b.onclick = function () { openWhy(date, chg); }; return b;
  }
  function openWhy(date, chg) {
    var l = (splitA(date) || []).filter(function (x) { return x.raw; }).sort(function (x, y) { return Math.abs(y.chg) - Math.abs(x.chg); });
    popOpen('why', dshort(date) + ' 변화', function (body) {
      if (!l.length) { body.appendChild(el('p', 'popP', '바뀐 자산이 없어요')); return; }
      var hd = el('div', 'whR whH'); ['', '넣은 돈', '시세·이자'].forEach(function (t) { hd.appendChild(el('span', '', t)); }); hd.setAttribute('aria-hidden', 'true'); body.appendChild(hd);
      var box = el('div', 'whL'); body.appendChild(box);
      l.forEach(function (x) {
        var can = canFlow(x.a, x.p, x.v), r = el(can ? 'button' : 'div', 'whR'), n = el('span', 'whN'); if (can) { r.type = 'button'; }
        n.appendChild(aIco(x.a.name)); n.appendChild(el('span', 'whT', nmOf(x.a.name))); r.appendChild(n);
        [x.dep, x.mkt].forEach(function (z) { z = Math.round(z); r.appendChild(el('span', 'whV ' + (hid() ? '' : cls(z)), hid() ? DASH_S : z ? hSH(z) : '0')); });
        if (can) { r.classList.add('can'); r.setAttribute('aria-label', nmOf(x.a.name) + ', 넣은 돈 ' + (x.dep ? hS(x.dep) : '0') + ', 시세와 이자 ' + (x.mkt ? hS(x.mkt) : '0') + '. 누르면 넣은 돈을 적어요'); r.onclick = function () { openFlow(x.a, x.p, x.v, date, function () { if (mode === 'done' && lastSave) { var o = $('sumS'), nb = sumStrip(date, chg); if (o && nb) { o.replaceWith(nb); } } openWhy(date, chg); }); }; }
        box.appendChild(r);
      });
    });
  }
  function prevFix(T, k) { for (var j = k - 1; j >= 0; j--) { if (!T.est[j] && T.net[j] !== null) { return j; } } return -1; }

  /* 그래프 '이날 자세히': 추이를 열면 가장 최근 점의 풀이가 바로 나와요. 점을 짚으면 그날로 바뀌어요 */
  var edArmed = false;
  /* 그래프 아래 풀이(22.9, 사용자 "그래프에 글이 너무 많아. 도표와 그래프가 위주"): 글 목록 대신 가운데에서 좌우로 뻗는 막대.
     늘면 오른쪽(먹색), 줄면 왼쪽(빨강). 막대 길이는 이 목록 안에서 가장 큰 변화에 맞춰요. 날짜는 위 큰 숫자 줄에 있어 다시 적지 않아요 */
  function barRows(list, rows) {
    var mx = rows.reduce(function (m, r) { return Math.max(m, Math.abs(r.d || 0)); }, 0);
    rows.forEach(function (r, j) {
      var li = el('li', 'bx ' + r.k);
      if (r.k === 'as') { li.appendChild(aIco(r.name)); } else { var m = el('i', 'mk sq flat'); m.setAttribute('aria-hidden', 'true'); li.appendChild(m); }
      li.appendChild(el('span', 'nm', r.k === 'as' ? nmOf(r.name) : r.name));
      var tr = el('span', 'btr'), bar = el('i', 'bb ' + (r.d > 0 ? 'up' : r.d < 0 ? 'down' : 'flat'));
      bar.setAttribute('aria-hidden', 'true');
      var w = mx > 0 ? Math.max(r.d ? 4 : 0, Math.round(Math.abs(r.d) / mx * 1000) / 10) : 0; /* 반쪽 폭 대비 % */
      if (bar.style) { bar.style.setProperty('--w', String(w / 2)); }
      tr.appendChild(bar); li.appendChild(tr);
      li.appendChild(el('span', 'am ' + (r.d > 0 ? 'up' : r.d < 0 ? 'down' : ''), r.d ? vSH(r.d) : '0'));
      li.setAttribute('aria-label', (r.k === 'as' ? nmOf(r.name) : r.name) + ' ' + (r.d ? vS(r.d) + vU() : '변화 없음'));
      if (li.style) { li.style.setProperty('--i', String(j)); }
      list.appendChild(li);
    });
  }
  function editFromChart(oi) {
    if (busy || !D || !D.options[oi]) { return; }
    var same = cur && D.options[oi] === cur && mode === 'edit';
    edArmed = false; closeCharts(false);
    setTimeout(function () { /* 그래프 닫기(뒤로 가기)가 끝난 뒤에 열어요 */
      if (same) { showReview(); } else { lastSave = null; wantReview = true; openDate(oi); }
    }, 120);
  }

  /* A6 올해 돌아보기: 확정 기록 중 가장 최근 해. 바로 앞 해의 마지막 기록부터 셈해요 */
  function yearSum() {
    var T = trend; if (!T) { return null; }
    var fx = []; T.dates.forEach(function (d, k) { if (!T.est[k] && T.net[k] !== null) { fx.push(k); } });
    if (fx.length < 2) { return null; }
    var e = fx[fx.length - 1], y = parts(T.dates[e]).y, inY = fx.filter(function (k) { return parts(T.dates[k]).y === y; });
    var b = prevFix(T, inY[0]); if (b < 0) { b = inY[0]; }
    if (b === e) { return null; }
    var r = { y: y, from: T.dates[b], to: T.dates[e], chg: T.net[e] - T.net[b], pct: T.net[b] > 0 ? (T.net[e] - T.net[b]) / T.net[b] * 100 : null, net: T.net[e], dep: 0, mkt: 0, sp: false, best: -1, gain: [] };
    inY.forEach(function (k) {
      if (k === b) { return; }
      var p = prevFix(T, k), s = p >= 0 ? split(T.dates[k], T.net[k] - T.net[p]) : null;
      if (s) { r.dep += s.dep; r.mkt += s.mkt; r.sp = true; }
      if (T.month[k] !== null && (r.best < 0 || T.month[k] > T.month[r.best])) { r.best = k; }
    });
    var m = monthsBetween(r.from, r.to); r.avg = m > 0 ? r.chg / m : null;
    var ob = optAt(r.from), oe = optAt(r.to);
    if (ob && oe) {
      var bv = valsOf(ob), ev = valsOf(oe);
      allA().forEach(function (a, k) { var x = num(ev[k]), z = num(bv[k]); if (x === null && z === null) { return; } var d = (x || 0) - (z || 0); if (d > 0) { r.gain.push({ name: a.name, d: d }); } });
      r.gain.sort(function (u, v) { return v.d - u.d; }); r.gain = r.gain.slice(0, 2); /* 폰 한 줄에 들게 두 개까지 */
    }
    var gl = goalNow(); r.goal = gl === null ? null : gl - r.net;
    return r;
  }
  function openYear() {
    if (!D) { return; }
    var go = function () {
      var r = yearSum();
      popOpen('year', r ? r.y + '년 돌아보기' : '올해 돌아보기', function (body, btns) {
        if (!r) { body.appendChild(el('p', 'popP', '기록이 더 필요해요')); }
        else {
          var hv = el('p', 'yrV ' + cls(r.chg), (r.chg === 0 ? '±0' : vS(r.chg)) + vU()); body.appendChild(hv);
          body.appendChild(el('p', 'yrS', '순자산 ' + (parts(r.to).y !== parts(r.from).y ? dlong(r.from) + ' → ' + dlong(r.to) : dshort(r.from) + ' → ' + dshort(r.to)) + (r.pct !== null ? ' · ' + (r.pct >= 0 ? '+' : '−') + Math.abs(Math.round(r.pct * 10) / 10) + '%' : '')));
          var dl = el('ul', 'yrL');
          var add = function (k, v, c) { var li = el('li', ''); li.appendChild(el('span', 'k', k)); li.appendChild(el('span', 'v' + (c ? ' ' + c : ''), v)); dl.appendChild(li); };
          if (r.sp) { add('넣은 돈', vSH(r.dep), cls(r.dep)); add('시세·이자', r.mkt === 0 ? '0' : vSH(r.mkt), cls(r.mkt)); }
          if (r.avg !== null) { add('한 달 평균', vSH(r.avg), cls(r.avg)); }
          if (r.best >= 0 && trend.month[r.best] > 0) { add('가장 많이 늘어난 달', parts(trend.dates[r.best]).m + '월 ' + vSH(trend.month[r.best]), cls(trend.month[r.best])); }
          if (r.gain.length) { add('많이 늘어난 자산', r.gain.map(function (g) { return nmOf(g.name) + ' ' + vSH(g.d); }).join('\n'), ''); }
          if (r.goal !== null) { add('목표까지', r.goal <= 0 ? '넘었어요' : vH(r.goal) + ' 남음', ''); }
          body.appendChild(dl);
        }
        var row = el('div', 'pair');
        row.appendChild(popBtn('그래프 보기', 'save', function () { popClose(true); if (!chartsOpen) { openCharts('trend'); } else { goView('trend', false); } }));
        btns.appendChild(row);
      });
    };
    if (trend) { go(); return; }
    getTrend().then(function () { go(); });
  }

  /* A9 분류별 목표 비율: 서버에 하나만. 구성 목록에서 5%p 넘게 벗어나면 목표 글자를 진하게 */
  function targetsNow() { var t = D && D.targets && typeof D.targets === 'object' && !Array.isArray(D.targets) ? D.targets : {}; var o = Object.create(null); Object.keys(t).forEach(function (k) { var n = t[k]; if (typeof n === 'number' && isFinite(n) && n > 0 && n <= 100) { o[k] = Math.round(n); } }); return o; }
  var tgBusy = false;
  function openTargets(names, nowPc) {
    if (!D) { return; }
    names = names.filter(function (n) { return typeof n === 'string' && n.length > 0 && n.length <= 80; }).slice(0, 12); /* 22.9: 분류 이름을 자르지 않아요(서버 17도 80자까지) */
    var cur0 = targetsNow();
    popOpen('targets', '분류별 목표 비율', function (body, btns) {
      var ul = el('ul', 'tgL'), ins = [];
      names.forEach(function (n, j) {
        var li = el('li', ''), lab = el('label', 'tnm', n); lab.setAttribute('for', 'tg' + j); li.appendChild(lab);
        li.appendChild(el('span', 'tnow', '지금 ' + (nowPc[n] !== undefined ? nowPc[n] : 0) + '%'));
        var inp = el('input', 'tin'); inp.id = 'tg' + j; inp.type = 'text'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('maxlength', '3'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('aria-label', n + ' 목표 비율(%)');
        inp.value = cur0[n] !== undefined ? String(cur0[n]) : ''; li.appendChild(inp); li.appendChild(el('span', 'tu', '%'));
        inp.addEventListener('input', function () { inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 3); paint(); });
        ins.push({ n: n, i: inp }); ul.appendChild(li);
      });
      body.appendChild(ul);
      var sum = el('p', 'ghint', ''); sum.id = 'tgSum'; body.appendChild(sum);
      var read = function () { var o = {}, s = 0, bad = false; ins.forEach(function (x) { if (x.i.value === '') { return; } var v = parseInt(x.i.value, 10); if (!(v >= 0 && v <= 100)) { bad = true; return; } if (v > 0) { o[x.n] = v; s += v; } }); return { o: o, s: s, bad: bad || s > 100 }; };
      var paint = function () { var r = read(); sum.textContent = '합계 ' + r.s + '%' + (r.s > 100 ? ' · 100%를 넘어요' : r.s < 100 && r.s > 0 ? ' · ' + (100 - r.s) + '% 남음' : ''); sum.className = 'ghint' + (r.s > 100 ? ' bad' : ''); };
      paint();
      var send = function (o) {
        if (tgBusy) { return; }
        if (whenFresh({ kind: 'targets', fn: function () { if (popKind === 'targets') { send(o); } } })) { popSay('새 값 받는 중'); return; } /* 화면 28 */
        tgBusy = true; popSay('정하는 중');
        var run = function () {
          call({ action: 'targets', targets: o }).then(function (res) {
            tgBusy = false;
            if (!res.ok) {
              if (AUTH_ERR.test(res.error)) { popClose(true); handleFail(res, function () { openTargets(names, nowPc); }); return; }
              popSay(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 목표 비율을 정할 수 있어요.' : failText(res), 'bad'); buzz([20, 60, 20]); return;
            }
            D.targets = res.data && res.data.targets && typeof res.data.targets === 'object' ? res.data.targets : o; remember(D); if (pendFresh) { pendFresh.targets = D.targets; } /* 화면 28 */
            buzz(12); popClose(); animNext = false; draw();
          });
        };
        if (!withLogin(run)) { tgBusy = false; popSay(''); }
      };
      var row = el('div', 'pair gb');
      if (Object.keys(cur0).length) { row.appendChild(popBtn('모두 지우기', 'ghost danger', function () { send({}); })); }
      row.appendChild(popBtn('저장', 'save', function () { var r = read(); if (r.bad) { popSay('합이 100%를 넘어요', 'bad'); return; } send(r.o); }));
      btns.appendChild(row);
    });
  }

  /* A8 비트코인 수량: 수량을 넣으면 업비트 시세(서버가 받아 60초 동안 같은 값)로 금액을 셈해요. 수량은 저장하거나 보내지 않아요 */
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
     - 같은 자산에서 다시 누르면 넣던 수량부터. 앱이 떠 있는 동안만 기억하고 저장·전송하지 않아요 */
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
    qtyPrice(s, false);
  }
  function qtyEnd(s) {
    if (s.qm && qSats(s) > 0 && btc.p) { s.ql = { n: qSats(s), v: s.v, base: s.qbase, tch: s.qtch }; }
    s.qm = false; s.qty = '';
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

  /* B1 마지막 값 미리 보여 주기: 폰 안에서 암호화(맡긴 기록과 같은 방식, 꺼낼 수 없는 열쇠).
     잠금이 켜진 폰은 잠금을 푼 뒤에만, 잠금을 끈 폰은 열자마자 보여 주고(화면 28, 사용자 '둘다해'), 서버 값이 오면 바꿔요.
     30일 지난 것은 버려요. 로그아웃·이 폰 지우기에 같이 지워요(맡긴 기록 Q는 지금처럼 잠금이 켜진 폰에만) */
  var CACHE = (function () {
    var NAME = (window.__pvIsolated ? 'pv22:' : '') + 'asset-c', KEEP = 30 * 86400000;
    function ok() { return Q.ok(); }
    function open() {
      return new Promise(function (res, rej) {
        var r = indexedDB.open(NAME, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = function () { rej(r.error || new Error('idb')); };
        r.onblocked = function () { rej(new Error('blocked')); };
      });
    }
    function tx(d, mode, fn) {
      return new Promise(function (res, rej) {
        var t = d.transaction('kv', mode), rq = fn(t.objectStore('kv'));
        t.oncomplete = function () { res(rq ? rq.result : undefined); };
        t.onerror = t.onabort = function () { rej(t.error || new Error('idb')); };
      });
    }
    function use(fn) { return open().then(function (d) { return Promise.resolve().then(function () { return fn(d); }).then(function (v) { d.close(); return v; }, function (e) { d.close(); throw e; }); }); }
    function wipe() {
      prefSet('asset.cn', null);
      if (!ok()) { return Promise.resolve(); }
      return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(NAME); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (x) { res(); } });
    }
    function can() { return ok() && !!S && !!proof; } /* 화면 28(사용자 '둘다해'): 잠금을 끈 폰도 지난번 값을 암호화해 둬요 */
    function put(data) {
      if (!can() || !data || !Array.isArray(data.options)) { return Promise.resolve(false); }
      var keep = {}; Object.keys(data).forEach(function (k) { if (k !== 'manage') { keep[k] = data[k]; } }); /* 자산 관리 칸은 서버 값으로만 */
      return use(function (d) {
        return tx(d, 'readonly', function (st) { return st.get('key'); }).then(function (k) {
          return k || crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) { return tx(d, 'readwrite', function (st) { st.put(nk, 'key'); }).then(function () { return nk; }); });
        }).then(function (k) {
          var iv = crypto.getRandomValues(new Uint8Array(12));
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify({ at: Date.now(), d: keep }))).then(function (ct) {
            return tx(d, 'readwrite', function (st) { st.put({ iv: iv, ct: ct }, 'box'); });
          });
        });
      }).then(function () { prefSet('asset.cn', '1'); return true; }, function () { return wipe().then(function () { return false; }); });
    }
    function get() {
      if (!can() || pref('asset.cn', '') !== '1') { return Promise.resolve(null); }
      return use(function (d) {
        return Promise.all([tx(d, 'readonly', function (st) { return st.get('box'); }), tx(d, 'readonly', function (st) { return st.get('key'); })]).then(function (r) {
          if (!r[0] || !r[1]) { return null; }
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: r[0].iv }, r[1], r[0].ct).then(function (pt) {
            var o = JSON.parse(new TextDecoder().decode(pt));
            if (!o || typeof o.at !== 'number' || Date.now() - o.at > KEEP || o.at > Date.now() + 60000 || !o.d || !Array.isArray(o.d.options) || !Array.isArray(o.d.assets)) { throw new Error('old'); }
            o.d.__cache = o.at; return o.d;
          });
        });
      }).catch(function () { return wipe().then(function () { return null; }); });
    }
    return { put: put, get: get, wipe: wipe, has: function () { return pref('asset.cn', '') === '1'; } };
  })();
  function remember(data) { if (data && !data.__cache) { if (!SEEN.has(data)) { SEEN.set(data, Date.now()); } CACHE.put(data); } }
  var stale = false;
  function staleOn(on) {
    stale = !!on; $('app').classList.toggle('stale', stale);
    ['rows', 'btns'].forEach(function (id) { if (stale) { $(id).setAttribute('inert', ''); } else { $(id).removeAttribute('inert'); } });
    $('chartBtn').disabled = stale || !D; $('homeBtn').disabled = stale || !D || !recList().length;
  }

  /* B7 여는 시간·불러오는 시간: 최근 5번을 이 폰에만. 메뉴 '이 폰'에 가운데 값 */
  var PERF_KEY = 'asset.perf', perfOpenMs = -1;
  function pnow() { try { return window.performance && performance.now ? performance.now() : -1; } catch (x) { return -1; } }
  function perfOpen() { if (perfOpenMs < 0) { perfOpenMs = Math.max(0, Math.round(pnow())); } }
  function perfGet() { try { var a = JSON.parse(pref(PERF_KEY, '[]')); return Array.isArray(a) ? a.filter(function (x) { return x && typeof x.o === 'number' && typeof x.l === 'number' && x.o >= 0 && x.l >= 0 && x.o < 6e5 && x.l < 6e5; }).slice(-5) : []; } catch (x) { return []; } }
  function perfAdd(loadMs) { if (perfOpenMs < 0 || loadMs < 0) { return; } var a = perfGet(); a.push({ o: perfOpenMs, l: Math.round(loadMs) }); prefSet(PERF_KEY, JSON.stringify(a.slice(-5))); }
  function median(a) { var b = a.slice().sort(function (x, y) { return x - y; }); var n = b.length; return n ? (n % 2 ? b[(n - 1) / 2] : (b[n / 2 - 1] + b[n / 2]) / 2) : null; }
  function perfText() {
    var a = perfGet(); if (!a.length) { return ''; }
    var s = function (ms) { return (Math.round(ms / 100) / 10).toLocaleString('ko-KR') + '초'; };
    return '여는 데 ' + s(median(a.map(function (x) { return x.o; }))) + ' · 불러오기 ' + s(median(a.map(function (x) { return x.l; }))) + ' (최근 ' + a.length + '번 가운데 값)';
  }

  /* B8 화면 오류 기록: 오류 종류·화면 이름·앱 버전·기기 종류만(금액·날짜·이름 없음). 로그인한 주인만, 한 번 열 때 5개까지, 결과는 보지 않아요 */
  var errN = 0;
  function devKind() { var u = (navigator && navigator.userAgent) || ''; var k = /Android/i.test(u) ? 'android' : /iPhone|iPad|iPod/i.test(u) ? 'ios' : 'desktop'; try { if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) { k += ' app'; } } catch (x) {} return k; }
  function errWhere() { return chartsOpen ? 'chart ' + (place === 'cmp' ? 'cmp' : view) : popKind ? 'pop ' + popKind : lockMode ? 'lock' : mgOpen ? 'manage' : (mode || 'none') + ' ' + (stage || 'none'); }
  function errSend(kind) {
    if (errN >= 5 || !((S && proof) || tokenFresh())) { return; }
    errN++;
    var k = String(kind || 'Error').replace(/[^A-Za-z]/g, '').slice(0, 40) || 'Error';
    try { call({ action: 'log', log: { kind: k, where: errWhere().replace(/[^a-z ]/g, ''), ver: CLIENT_VERSION + '.8', dev: devKind() } }); } catch (x) {}
  }
  window.addEventListener('error', function (e) { errSend(e && e.error && e.error.name ? e.error.name : 'Error'); });
  window.addEventListener('unhandledrejection', function (e) { errSend(e && e.reason && e.reason.name ? e.reason.name : 'Rejection'); });

  /* B2 글자를 크게 쓰는 폰: 입력 화면이 넘치면 여백부터, 그래도 넘치면 한글 읽기 줄을 줄여요 */
  function fitList() { /* 화면 41: 자산이 많아 한 화면을 넘으면 두 칸으로. 줄 높이(48)는 지켜요 */
    [].forEach.call($('rows').querySelectorAll('.dn:not(.away) .dnl, .rv'), function (b) { b.classList.remove('two'); if (b.querySelectorAll('.rowB, .rr:not(.memo)').length > 5 && b.scrollHeight > b.clientHeight + 1) { b.classList.add('two'); fitNames(b); } });
  }
  window.addEventListener('resize', fitList);
  function fitScreen() {
    var h = document.documentElement, w = $('rows').querySelector('.stp');
    h.classList.remove('fit1', 'fit2', 'fit3', 'fit4');
    if (!w || stage !== 'step') { return; }
    fitBig(); /* 숫자 크기를 fit3 없이 다시 재고 시작해요 */
    var c = w.querySelector('.card');
    /* 22.8.8: 칸이 두 줄이 되면 카드가 눌려 이름과 숫자가 겹쳤어요. 묶음이 넘치는지와 카드 안이 넘치는지를 함께 봐요 */
    var over = function () { return w.scrollHeight > w.clientHeight + 1 || (!!c && c.scrollHeight > c.clientHeight + 1); };
    if (!over()) { return; } h.classList.add('fit1');
    if (!over()) { return; } h.classList.add('fit2');
    if (!over()) { return; } h.classList.add('fit3'); fitBig();
    if (!over()) { return; } h.classList.add('fit4');
  }
  window.addEventListener('resize', function () { if (stage === 'step') { fitScreen(); } });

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
    $('lockP').textContent = tx[1];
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
    closeMenu(); if (popKind) { popClose(true); } perfOpen();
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
  function dropSession() { keepCarry = null; S = null; proof = null; if (lockOffRead()) { setupSkip = true; } if (LK) { LK.clear(); } CACHE.wipe(); DRAFT.lock(); FLOW.lock(); } /* 화면 39: 로그인 유지가 끝나도 맡긴 기록·넣던 값은 암호로 남겨요. 지우는 것은 직접 로그아웃할 때만(signOutHere) */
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
        return call({ action: 'session', newSid: sid, newPin: p }, 'google').then(function (res) {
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
      if (res.ok && viaLoad) { takeSess(res); lockThen = null; hideLock(); Promise.all([DRAFT.load(), FLOW.load()]).then(function () { initFresh(res.data); qCheck(); }); return; }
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
  document.addEventListener('visibilitychange', function () {
    if (document.hidden) { hiddenAt = Date.now(); return; }
    if (hiddenAt && Date.now() - hiddenAt > AWAY_MS) { lockNow(); }
    hiddenAt = 0; refreshOld(); /* 화면 39 */
    if (opening(lockMode)) { autoBio(); } /* 잠긴 채로 돌아왔으면(방금 잠겼든 전부터 잠겨 있었든) 지문 창부터 */
  });
  setInterval(function () { if (S && proof && !freeS() && !lockMode && Date.now() - lastTouch > IDLE_MS) { lockNow(); } }, 15000);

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
    ['mYear', 'mMemos'].forEach(function (id) { $(id).disabled = !D || mode === 'load' || stale; });
    swSet('mSkip', skipOn());
    $('mPerf').classList.add('hide'); /* 화면 31: 여는 시간은 화면에 적지 않아요 */
    $('mBuzz').classList.toggle('hide', !canBuzz()); /* 진동이 없는 기기(아이폰 등)에서는 안 보여요 */
    swSet('mBuzz', pref('asset.buzz', 'on') === 'on');
    if (window.THEME) { [].forEach.call($('mTheme').querySelectorAll('button'), function (b) { b.setAttribute('aria-pressed', b.dataset.m === THEME.mode() ? 'true' : 'false'); }); }
    var qn = Q.count(), cn = CACHE.has() || Object.keys(DR).length > 0 || FLOW.count() > 0; $('mWipe').classList.toggle('hide', !qn && !cn); /* B1: 맡긴 기록과 암호화해 둔 지난번 값을 함께 지워요 */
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
    D = null; cur = null; mode = 'load'; edited = false; trend = null; trendWait = null; trendBase = null; pendingPts = []; trendErr = '';
    steps = []; stage = ''; typing = false; lastSave = null; busy = false;
    closeCharts(false); closeMg(false); closeDates(); popClose(true); staleOn(false); wantAt = ''; jumpAt = '';
    $('rows').textContent = ''; setTitle('자산 기록', false); $('dday').textContent = '';
    showBal(null, null, null, null);
    $('chartBtn').disabled = true; $('homeBtn').disabled = true; $('btns').textContent = ''; say('');
  }
  function loseText() { DRAFT.flush(); var n = Q.count(); return n ? '아직 안 올린 기록 ' + n + '개가' : Object.keys(DR).length || (edited && mode === 'edit') ? '넣던 값이' : FLOW.count() ? '적어 둔 넣은 돈이' : ''; }
  function signOutHere(text) {
    if (S) { call({ action: 'logout', sid: S.sid }, 'bare'); }
    dropSession(); Q.wipe(); DRAFT.wipe(); FLOW.wipe(); idToken = null; tokenExp = 0; setupSkip = lockOffRead(); /* 잠금을 꺼 둔 기기는 다시 로그인해도 비밀번호를 묻지 않아요 */
    try { google.accounts.id.disableAutoSelect(); } catch (x) { /* 구글 버튼이 아직 없으면 그대로 */ }
    closeMenu(); resetScreen();
    showLogin(text);
  }
  $('menuBtn').onclick = openMenu;
  $('mClose').onclick = function () { closeMenu(); $('menuBtn').focus(); };
  $('menu').addEventListener('click', function (e) { if (e.target === $('menu')) { closeMenu(); } });
  document.addEventListener('keydown', function (e) { if (menuOpen && e.key === 'Escape') { if (menuP === 'set') { menuPage('main', 'mSet'); return; } closeMenu(); $('menuBtn').focus(); } });
  $('mAssets').onclick = function () { closeMenu(); openMg(); };
  $('mOrder').onclick = function () { closeMenu(); openOrder(); };
  $('mYear').onclick = function () { closeMenu(); openYear(); };
  $('mMemos').onclick = function () { closeMenu(); openMemos(); };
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
    if (!wipeArmed) { wipeArmed = true; fillMenu(); menuSay((qn0 ? '아직 시트에 안 올린 기록도 지워져요' : loseText() ? '넣던 값도 지워져요. 시트는 그대로예요' : '시트는 그대로예요'), 'warn'); return; }
    wipeArmed = false; Promise.all([Q.wipe(), CACHE.wipe(), DRAFT.wipe(), FLOW.wipe()]).then(function () { fillMenu(); menuSay(qn0 ? '맡긴 기록을 이 폰에서 지웠어요' : '이 폰에 둔 값을 지웠어요'); });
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

  /* ---------- 자산 관리 (화면 18~): 더하기·추가 취소·빼기(종료일)·되살리기 ----------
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
    if (!D || mgOpen || lockMode || !mgM()) { if (D && !mgM()) { say('서버를 새 버전으로 올리면 자산을 더하고 뺄 수 있어요', 'warn'); } return; }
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
    if (matBack) { matBack = false; matAsked = false; if (mode === 'edit') { matSoon(); } } /* 새 자산을 만들고 왔으면 만기된 돈을 이어서 */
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
    if (mode === 'home') { var hd = recList()[homeK]; D = data; setTrend(data); remember(data); showHome(hd ? hd.date : -1); return; } /* 홈화면: 보던 기록 그대로 새 값으로 */
    if (mode !== 'edit' || !cur) { D = data; setTrend(data); return; }
    var carry = edited ? touchedMap() : null, onName = stage === 'step' && steps[at] ? steps[at].a.name : '', wasReview = stage === 'review', onList = viaList;
    var mk = typeof cur.memoNew === 'string' ? cur.memoNew : null, me = edited;
    wantDate = cur.date; wantReview = wasReview; init(data, carry || (me ? {} : null));
    if (me && mode === 'edit' && cur) { edited = true; if (mk !== null) { cur.memoNew = mk; if (stage === 'review') { showReview(); } } }
    if (onName) { steps.forEach(function (x, j) { if (x.a.name === onName && (j !== at || stage !== 'step')) { viaList = onList; showStep(j); } }); } /* 보던 자산 그대로 */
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
    $('mgT').textContent = mgView === 'add' ? '자산 더하기' : mgView === 'check' ? '이렇게 더할까요?' : '자산 관리';
    if (!M) { body.appendChild(el('p', 'mgNote', '서버를 새 버전으로 올리면 여기서 자산을 더하고 뺄 수 있어요.')); return; }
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
        nm.appendChild(aIco(a.name)); nm.appendChild(el('span', 'nm', a.name));
        if (isNew) { nm.appendChild(el('span', 'tag', '방금 더함')); }
        txt.appendChild(nm);
        var bits = [a.cat || '분류 없음'];
        var sh = shareNow(assetOf(a.name)); if (sh !== 1) { bits.push(pctText(sh)); }
        if (a.end) { bits.push(ended ? kday(a.end) + ' 끝남' : kday(a.end) + '까지'); }
        var sub = el('div', 'mgSub'); /* 조각마다 한 덩어리로: 줄이 바뀌어도 날짜가 둘로 갈라지지 않게 */
        bits.forEach(function (b, bi) { if (bi) sub.appendChild(document.createTextNode(' · ')); sub.appendChild(el('span', '', b)); });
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
    var add = mgBtn('자산 더하기', 'save', function () { mgFresh(); mgEndFor = ''; mgCancelArmed = false; mgSay(''); mgToast(''); mgPush('add'); }, off || M.free <= 0 || !M.cats.length);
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
    if (edited && mode === 'edit' && DRAFT.can()) { DRAFT.flush(); }
    else if (edited && mode === 'edit' && !updArmed) { updArmed = true; menuSay('적은 값이 지워져요. 한 번 더 누르면 업데이트', 'warn'); return; }
    updArmed = false;
    menuSay('새 버전을 확인하는 중');
    latest().then(function (j) {
      if (!j) { menuSay('확인하지 못했어요. 인터넷 연결을 확인해 주세요', 'bad'); return; }
      if (j.version <= CLIENT_VERSION) { $('menuBtn').classList.remove('new'); $('menuBtn').setAttribute('aria-label', '메뉴'); $('updBtn').classList.remove('new'); menuSay('최신 버전이에요 (' + versions() + ')'); return; }
      menuSay('버전 ' + j.version + ' 받는 중');
      var v = '?v=' + j.version;
      Promise.all(['./', 'index.html', 'app.js' + v, 'app.css' + v, 'config.js' + v, 'lock.js' + v, 'fonts/pretendard.css' + v].map(function (u) {
        return fetch(u, { cache: 'reload', credentials: 'omit' }).catch(function () { return null; });
      })).then(function () { location.reload(); });
    });
  };
  latest().then(function (j) { if (j && j.version > CLIENT_VERSION) { $('menuBtn').classList.add('new'); $('menuBtn').setAttribute('aria-label', '메뉴 (새 버전 있음)'); $('updBtn').classList.add('new'); $('updBtn').textContent = '새 버전 받기'; } });

  if (!cfg.API_URL || !cfg.CLIENT_ID) { say('앱 설정이 비어 있어요.', 'bad'); return; }
  window.addEventListener('pageshow', function (e) { if (e.persisted && opening(lockMode)) { autoBio(); } }); /* 뒤로 가기 저장본에서 다시 열릴 때 */
  if (!useKey()) { call({ action: 'hello' }, 'bare'); } /* 서버 16·20: 비밀번호·지문을 하는 동안 서버를 미리 깨우고, 서버 임시 칸이 비었으면 미리 채워 둬요(값은 돌려주지 않고 아무것도 바꾸지 않아요). 잠금 없이 바로 불러오는 폰은 불러오기가 곧 가니 안 보내요(시트를 두 번 읽지 않게) */
  if (useKey()) { load(); } /* 22.11: 잠금 없이 로그인 유지 중 */
  else if (S) { showLock('open', load); autoBio(); } /* 로그인 유지 중: 잠금 화면부터 */
  startGoogle();
})();
