  /* ---------- 업데이트 ---------- */
  function latest() {
    return fetch('version.json?t=' + Date.now(), { cache: 'no-store', credentials: 'omit' })
      .then(function (r) { return r.ok ? r.json() : null; })
      .then(function (j) { return (j && typeof j.version === 'number' && isFinite(j.version)) ? j : null; })
      .catch(function () { return null; });
  }
  function versions() { var s = D && D.config && D.config.app ? D.config.app.number : null; return '화면 ' + CLIENT_VERSION + (s ? ' · 서버 ' + s : ''); }
  $('updV').textContent = '화면 ' + CLIENT_VERSION;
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
      Promise.all(['./', 'index.html', 'app.js' + v, 'app.css' + v, 'config.js' + v, 'lock.js' + v, 'theme.js' + v].map(function (u) {
        return fetch(u, { cache: 'reload', credentials: 'omit' }).catch(function () { return null; });
      })).then(function () { location.reload(); });
    });
  };
  latest().then(function (j) { if (j && j.version > CLIENT_VERSION) { $('menuBtn').classList.add('new'); $('menuBtn').setAttribute('aria-label', '메뉴 (새 버전 있음)'); $('updBtn').classList.add('new'); $('updBtn').querySelector('.mt').textContent = '새 버전 받기'; } });

  if (!cfg.API_URL || !cfg.CLIENT_ID) { say('앱 설정이 비어 있어요.', 'bad'); return; }
  window.addEventListener('pageshow', function (e) { if (e.persisted && opening(lockMode)) { autoBio(); } }); /* 뒤로 가기 저장본에서 다시 열릴 때 */
  if (!useKey()) { call({ action: 'hello' }, 'bare'); } /* 서버 16·20: 비밀번호·지문을 하는 동안 서버를 미리 깨우고, 서버 임시 칸이 비었으면 미리 채워 둬요(값은 돌려주지 않고 아무것도 바꾸지 않아요). 잠금 없이 바로 불러오는 폰은 불러오기가 곧 가니 안 보내요(시트를 두 번 읽지 않게) */
  if (useKey()) { load(); } /* 22.11: 잠금 없이 로그인 유지 중 */
  else if (S) { showLock('open', load); autoBio(); } /* 로그인 유지 중: 잠금 화면부터 */
  if (!S) { startGoogle(); }
})();
