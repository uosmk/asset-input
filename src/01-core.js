/* 자산 기록 앱
   - 고치는 곳은 src/ 폴더예요. node tools/build.js가 차례대로 이어 붙여 app.js를 만들어요(설명 글은 빠져요). app.js를 직접 고치지 마세요.
   - 로그인 증명(ID 토큰)은 이 화면의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 시트에서 온 글자는 모두 textContent로 넣어서, 시트 글자에 코드가 섞여도 실행되지 않아요.
   - 새 버전을 올릴 때는 CLIENT_VERSION, version.json, index.html의 ?v= 숫자를 같이 1 올려요(node tools/build.js 43처럼 부르면 함께 바뀌어요).
   버전마다 바뀐 것은 README.md에 있어요. */
(function () {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = ''; return; } /* 다른 사이트 안에 끼워 넣으면 그리지 않아요 */

  var CLIENT_VERSION = 42;
  var cfg = window.APP_CONFIG || {};
  var D = null, cur = null, busy = false, confirmArmed = false, earlyArmed = false, mode = 'load', edited = false, updArmed = false;
  var fillBack = null, wantDate = null;
  var idToken = null, tokenExp = 0, pending = null, gisReady = false, gisTag = null;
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
