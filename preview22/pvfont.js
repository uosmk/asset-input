/* 화면 22.9 미리보기 전용: 글꼴 네 가지를 바로 바꿔 보는 칸(메뉴 맨 위 '글꼴 고르기').
   실제 앱에는 이 파일이 없어요. 고른 값은 미리보기 칸('pv22:')에만 기억해요.
   아래 줄은 브라우저가 실제로 불러온 글꼴 조각 수와 받은 크기를 그대로 보여 줘요(추측이 아니라 잰 값). */
(function () {
  'use strict';
  try { performance.setResourceTimingBufferSize(1000); } catch (e) {} /* 받은 파일 수를 빠짐없이 세려고(기본 250개에서 잘리지 않게) */
  var KEY = 'asset.fontPv';
  var FONTS = [
    { id: 'pre', name: '프리텐다드', note: '지금 앱', fam: 'Pretendard Variable', dir: 'fonts/pretendard/', css: '' },
    { id: 'noto', name: '노토 산스 + 로보토 숫자', note: '구글 시트와 같은 집안', fam: 'FxNoto', num: 'FxRobotoNum', dir: '/fx/', css: 'fx/noto.css' },
    { id: 'plex', name: 'IBM 플렉스 + 플렉스 모노 숫자', note: '장부 느낌', fam: 'FxPlex', num: 'FxPlexMono', dir: '/fx/', css: 'fx/plex.css' },
    { id: 'wanted', name: '원티드 산스', note: '또렷하고 단단함', fam: 'FxWanted', dir: '/fx/', css: 'fx/wanted.css' }
  ];
  var store = window.localStorage;
  function get() { try { var v = store.getItem(KEY); return FONTS.some(function (f) { return f.id === v; }) ? v : 'pre'; } catch (e) { return 'pre'; } }
  function set(v) { try { store.setItem(KEY, v); } catch (e) { /* 저장 못 하면 이번만 */ } }
  function byId(id) { return FONTS.filter(function (f) { return f.id === id; })[0] || FONTS[0]; }
  var loaded = {}; /* 글꼴 css를 다 받은 뒤에 재야 해서, 받기 끝을 기다릴 수 있게 둬요 */
  function sheet(f) {
    if (!f.css) { return Promise.resolve(); }
    if (loaded[f.id]) { return loaded[f.id]; }
    loaded[f.id] = new Promise(function (res) {
      var l = document.createElement('link'); l.rel = 'stylesheet'; l.href = f.css + '?v=1'; l.id = 'fx-' + f.id;
      l.addEventListener('load', res); l.addEventListener('error', res); document.head.appendChild(l);
    });
    return loaded[f.id];
  }
  function apply(id) {
    var f = byId(id), p = sheet(f);
    if (f.id === 'pre') { document.documentElement.removeAttribute('data-font'); } else { document.documentElement.setAttribute('data-font', f.id); }
    return p;
  }
  apply(get());

  function faces(fam) { /* 브라우저 글꼴 목록에서 이 이름의 조각: 전부 / 불러옴 */
    var all = 0, ok = 0;
    if (document.fonts && document.fonts.forEach) {
      document.fonts.forEach(function (ff) { if (String(ff.family).replace(/["']/g, '') === fam) { all++; if (ff.status === 'loaded') { ok++; } } });
    }
    return { all: all, ok: ok };
  }
  function bytes(f) { /* 이 글꼴 폴더에서 실제로 받은 woff2 파일 수와 크기 */
    var n = 0, b = 0, dirs = f.id === 'pre' ? ['/fonts/pretendard/'] : f.id === 'noto' ? ['/fx/noto/', '/fx/roboto/'] : f.id === 'plex' ? ['/fx/plex/', '/fx/plexmono/'] : ['/fx/wanted/'];
    try {
      performance.getEntriesByType('resource').forEach(function (e) {
        if (!/\.woff2(\?|$)/.test(e.name)) { return; }
        if (!dirs.some(function (d) { return e.name.indexOf(d) >= 0; })) { return; }
        n++; b += e.encodedBodySize || e.transferSize || 0;
      });
    } catch (x) { /* 잴 수 없는 브라우저 */ }
    return { n: n, kb: Math.round(b / 1024) };
  }
  function status(box) {
    var f = byId(get()), t = faces(f.fam), m = f.num ? faces(f.num) : null, s = bytes(f);
    var used = (getComputedStyle(document.body).fontFamily || '').split(',')[0].replace(/["']/g, '').trim();
    var ok = t.ok > 0 && used === (f.num || f.fam) || (f.id === 'pre' && t.ok > 0 && used === f.fam);
    box.textContent = (ok ? '적용됨 · ' : '아직 안 됨 · ') + '글자 조각 ' + t.ok + '/' + t.all + (m ? ' · 숫자 조각 ' + m.ok + '/' + m.all : '') + ' · 받은 파일 ' + s.n + '개 ' + s.kb + 'KB';
    box.className = 'mgi' + (ok ? '' : ' bad');
  }
  function build() {
    var menu = document.getElementById('menu'); if (!menu) { return; }
    var inner = menu.querySelector('.menuIn'), first = inner.querySelector('.mgrp');
    var g = document.createElement('div'); g.className = 'mgrp'; g.setAttribute('role', 'radiogroup'); g.setAttribute('aria-labelledby', 'mhF');
    var h = document.createElement('p'); h.className = 'mgh'; h.id = 'mhF'; h.textContent = '글꼴 고르기 (미리보기에만)'; g.appendChild(h);
    var st = document.createElement('p'); st.className = 'mgi'; st.id = 'fxSt'; st.setAttribute('role', 'status');
    FONTS.forEach(function (f) {
      var b = document.createElement('button'); b.type = 'button'; b.className = 'mi fxI'; b.setAttribute('role', 'radio'); b.dataset.f = f.id;
      var t = document.createElement('span'); t.className = 'mt'; t.textContent = f.name;
      var n = document.createElement('span'); n.className = 'fxN'; n.textContent = f.note;
      b.appendChild(t); b.appendChild(n);
      var c = document.createElementNS('http://www.w3.org/2000/svg', 'svg'); c.setAttribute('viewBox', '0 0 16 16'); c.setAttribute('class', 'fxC'); c.setAttribute('aria-hidden', 'true');
      var p = document.createElementNS('http://www.w3.org/2000/svg', 'path'); p.setAttribute('d', 'M3.5 8.5l3 3 6-7'); c.appendChild(p); b.appendChild(c);
      b.addEventListener('click', function () { set(f.id); st.textContent = '불러오는 중'; st.className = 'mgi'; mark(); later(apply(f.id)); });
      g.appendChild(b);
    });
    g.appendChild(st);
    inner.insertBefore(g, first);
    function mark() { Array.prototype.forEach.call(g.querySelectorAll('.fxI'), function (b) { var on = b.dataset.f === get(); b.setAttribute('aria-checked', on ? 'true' : 'false'); b.classList.toggle('on', on); }); }
    var seq = 0;
    function later(p) { /* css 받기 → 글꼴 받기가 끝난 뒤 재고, 1.5초 뒤 한 번 더 재요(늦게 오는 조각까지) */
      var my = ++seq, look = function () { if (my === seq) { status(st); } };
      Promise.resolve(p || sheet(byId(get()))).then(function () {
        setTimeout(function () {
          var r = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
          r.then(function () { look(); window.dispatchEvent(new Event('resize')); setTimeout(look, 1500); }, look);
        }, 80);
      });
    }
    mark(); later();
    document.getElementById('menuBtn').addEventListener('click', function () { later(); });
  }
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', build); } else { build(); }
})();
