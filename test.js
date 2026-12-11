/* 연결 시험 화면 (3-1)
   - 로그인 증명(ID 토큰)은 이 탭의 메모리에만 둬요. 저장소·쿠키에 남기지 않아요.
   - 화면에 넣는 글은 모두 textContent로 넣어서, 시트 글자에 코드가 섞여도 실행되지 않아요. */
(function () {
  'use strict';
  if (window.top !== window.self) { document.body.textContent = ''; return; } /* 다른 사이트 안에 끼워 넣으면 그리지 않아요 */
  var cfg = window.APP_CONFIG || {};
  var idToken = null;
  var $ = function (id) { return document.getElementById(id); };
  var won = new Intl.NumberFormat('ko-KR');

  var MESSAGES = {
    no_token: '거절됨: 로그인 증명이 없어요',
    not_allowed: '거절됨: 허락된 계정의 증명이 아니에요',
    busy: '잠시 거절 중: 실패가 많아 10분 동안 막아 뒀어요',
    bad_request: '거절됨: 요청 모양이 맞지 않아요',
    unknown_action: '거절됨: 아직 열지 않은 기능이에요',
    sheet: '시트를 읽다가 문제가 생겼어요',
    server: '서버에서 문제가 생겼어요',
    network: '연결하지 못했어요. 인터넷이나 주소를 확인해 주세요'
  };

  function log(text, good) {
    var li = document.createElement('li');
    li.className = good ? 'good' : 'bad';
    var t = new Date().toLocaleTimeString('ko-KR', { hour12: false });
    li.textContent = t + '  ' + text;
    $('log').prepend(li);
  }

  function call(body) {
    if (!cfg.API_URL) { return Promise.resolve({ ok: false, error: 'network' }); }
    return fetch(cfg.API_URL, {
      method: 'POST',
      body: JSON.stringify(body),
      redirect: 'follow',
      credentials: 'omit',
      cache: 'no-store'
    }).then(function (r) { return r.json(); })
      .catch(function () { return { ok: false, error: 'network' }; });
  }

  function emailFrom(token) {
    try {
      var p = token.split('.')[1].replace(/-/g, '+').replace(/_/g, '/');
      var json = decodeURIComponent(Array.prototype.map.call(atob(p), function (c) {
        return '%' + ('00' + c.charCodeAt(0).toString(16)).slice(-2);
      }).join(''));
      return JSON.parse(json).email || '';
    } catch (e) { return ''; }
  }

  function show(data) {
    var list = $('list');
    list.textContent = '';
    if (!data || !data.last) { $('date').textContent = '아직 기록이 없어요.'; $('net').textContent = ''; return; }
    $('date').textContent = '마지막 기록 ' + data.last.date;
    data.assets.forEach(function (a, i) {
      var v = data.last.values[i];
      var li = document.createElement('li');
      var n = document.createElement('span'); n.textContent = a.name;
      var m = document.createElement('span'); m.className = 'num';
      m.textContent = (typeof v === 'number') ? won.format(v) + '원' : '없음';
      li.append(n, m);
      list.append(li);
    });
    $('net').textContent = (typeof data.last.net === 'number') ? '순자산 ' + won.format(data.last.net) + '원' : '';
  }

  function read() {
    if (!idToken) { return; }
    $('reload').disabled = true;
    $('date').textContent = '읽는 중…';
    call({ action: 'read', idToken: idToken }).then(function (res) {
      $('reload').disabled = false;
      if (res.ok) {
        show(res.data);
        log('로그인 증명으로 읽기 성공', true);
      } else {
        $('date').textContent = MESSAGES[res.error] || ('거절됨: ' + res.error);
        if (res.error === 'not_allowed') { idToken = null; }
        log('로그인 증명으로 읽기 실패: ' + (MESSAGES[res.error] || res.error), false);
      }
    });
  }

  function onCredential(resp) {
    idToken = resp && resp.credential;
    var email = idToken ? emailFrom(idToken) : '';
    $('who').textContent = email ? email + ' 로 로그인했어요.' : '로그인했어요.';
    read();
  }

  function startGoogle() {
    if (!window.google || !google.accounts || !google.accounts.id) { setTimeout(startGoogle, 200); return; }
    google.accounts.id.initialize({
      client_id: cfg.CLIENT_ID,
      callback: onCredential,
      auto_select: false,
      cancel_on_tap_outside: true,
      context: 'signin',
      ux_mode: 'popup'
    });
    google.accounts.id.renderButton($('gbtn'), { theme: 'outline', size: 'large', text: 'signin_with', shape: 'rectangular', locale: 'ko' });
  }

  $('reload').addEventListener('click', read);
  $('noToken').addEventListener('click', function () {
    call({ action: 'read' }).then(function (res) {
      log('증명 없이: ' + (res.ok ? '읽혔어요(문제!)' : (MESSAGES[res.error] || res.error)), !res.ok && res.error !== 'network');
    });
  });
  $('fakeToken').addEventListener('click', function () {
    var fake = 'eyJhbGciOiJSUzI1NiJ9.' + 'eyJlbWFpbCI6ImZha2VAZXhhbXBsZS5jb20ifQ'.repeat(3) + '.' + 'c2lnbmF0dXJl'.repeat(6);
    call({ action: 'read', idToken: fake }).then(function (res) {
      log('가짜 증명: ' + (res.ok ? '읽혔어요(문제!)' : (MESSAGES[res.error] || res.error)), !res.ok && res.error !== 'network');
    });
  });
  if (!cfg.API_URL) { log('아직 서버 주소가 비어 있어요', false); }
  startGoogle();
})();
