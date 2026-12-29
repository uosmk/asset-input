/* 화면 36 화면 모드: 시스템 따라 · 라이트 · 다크. 고른 값은 이 폰에만 둬요.
   첫 화면이 그려지기 전에 색을 정해야 번쩍이지 않아서, 다른 코드보다 먼저 따로 읽어요 */
(function () {
  'use strict';
  var K = 'asset.theme', root = document.documentElement, forced = '', mem = '', mq = null;
  try { mq = window.matchMedia('(prefers-color-scheme: dark)'); } catch (e) { mq = null; }
  function mode() { if (forced) { return forced; } var v = mem; try { v = localStorage.getItem(K) || mem; } catch (e) { /* 저장소를 못 쓰면 이번만 */ } return v === 'light' || v === 'dark' ? v : 'auto'; }
  function apply() {
    var m = mode(), dark = m === 'dark' || (m === 'auto' && !!(mq && mq.matches)), was = root.hasAttribute('data-dark');
    if (dark) { root.setAttribute('data-dark', ''); } else { root.removeAttribute('data-dark'); }
    [].forEach.call(document.querySelectorAll('meta[name="theme-color"]'), function (n) { n.setAttribute('content', dark ? '#121315' : '#f5f5f6'); }); /* 폰 맨 위 상태 줄 색 */
    if (was !== dark && window.THEME && window.THEME.onchange) { window.THEME.onchange(); }
  }
  window.THEME = {
    mode: mode, onchange: null,
    set: function (m) { forced = ''; mem = m === 'light' || m === 'dark' ? m : ''; try { if (mem) { localStorage.setItem(K, mem); } else { localStorage.removeItem(K); } } catch (e) { /* 이번만 */ } apply(); },
    force: function (m) { forced = m; apply(); } /* 미리보기 주소 ?dark·?light 전용. 저장하지 않아요 */
  };
  if (mq) { if (mq.addEventListener) { mq.addEventListener('change', apply); } else if (mq.addListener) { mq.addListener(apply); } }
  apply();
})();
