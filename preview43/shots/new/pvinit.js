/* 화면 22 미리보기 전용: 실제 앱과 같은 주소(uosmk.github.io)라서, 이 미리보기가 쓰는 기기 저장 값은
   모두 'pv43:'를 앞에 붙인 따로 칸에만 남겨요. 실제 앱의 로그인·잠금 값은 읽지도 바꾸지도 않아요. */
(function () {
  'use strict';
  var P = 'pv43:', real = null, mem = {};
  try { real = window.localStorage; real.getItem(P + 'x'); } catch (e) { real = null; }
  var keys = function () {
    if (!real) { return Object.keys(mem); }
    var out = []; for (var i = 0; i < real.length; i++) { var k = real.key(i); if (k && k.indexOf(P) === 0) { out.push(k.slice(P.length)); } } return out;
  };
  var box = {
    getItem: function (k) { k = String(k); if (!real) { return Object.prototype.hasOwnProperty.call(mem, k) ? mem[k] : null; } try { return real.getItem(P + k); } catch (e) { return null; } },
    setItem: function (k, v) { k = String(k); v = String(v); if (!real) { mem[k] = v; return; } try { real.setItem(P + k, v); } catch (e) { mem[k] = v; } },
    removeItem: function (k) { k = String(k); delete mem[k]; if (real) { try { real.removeItem(P + k); } catch (e) { /* 없으면 그대로 */ } } },
    clear: function () { keys().forEach(function (k) { box.removeItem(k); }); },
    key: function (i) { return keys()[i] || null; }
  };
  Object.defineProperty(box, 'length', { get: function () { return keys().length; } });
  var ok = true;
  try { Object.defineProperty(window, 'localStorage', { value: box, configurable: true }); ok = window.localStorage === box; } catch (e) { ok = false; }
  window.__pvIsolated = ok ? P : ''; /* 암호 상자 이름 앞에도 붙어요 */
  /* 미리보기에서만 비밀번호 화면을 건너뛰어요(따로 칸이라 실제 앱 잠금은 그대로).
     ?offline·?lock이면 잠금을 켠 채로 보여 줘요(폰에 맡기기는 잠금이 켜져 있을 때만 돼요) */
  if (ok) { if (/[?&](offline|lock)(&|=|$)/.test(location.search)) { box.removeItem('asset.lockOff'); } else { box.setItem('asset.lockOff', '1'); } }
})();
/* 화면 28: 미리보기에선 불러오기를 실제 서버처럼 느리게(demo.js가 읽어요). 주소에 ?fast를 붙이면 빠르게 */
window.__pvSlow = true;
