  /* ---------- 다음 버전 6: 홈화면에서 꾹 눌러 순서 바꾸기 ----------
     자산 줄을 0.4초 꾹 누르면 그 줄만 살짝 떠서 손가락을 따라와요. 나머지는 빈자리를 만들며 비켜요. 놓으면 그 자리로 들어가요.
     순서는 '입력 순서·아이콘'과 같은 것(이 폰에만)이라 홈화면·입력·목록이 늘 같아요. 시트 순서는 그대로예요.
     누르기만 하면 지금처럼 그래프, 옆으로 밀면 지난 기록, 위아래로 밀면 목록이 움직여요. 0.4초 안에 10px 넘게 움직이면 꾹 누른 것이 아니에요. */
  var holdD = null;
  function homeHold() { return !!holdD; }
  function holdSave(seen) { /* 이 화면에 없는 자산(종료한 것 등)은 제자리에 두고, 보이는 자산끼리만 자리를 바꿔요 */
    var s = Object.create(null), j = 0; seen.forEach(function (n) { s[n] = true; });
    ordSet(ordSort(D.assets.map(function (a) { return a.name; }), function (n) { return n; }).map(function (n) { return s[n] ? seen[j++] : n; }));
  }
  (function () {
    var r = $('rows'), tm = 0, w = null, d = null;
    var xy = function (n) { return { x: n.offsetLeft, y: n.offsetTop, w: n.offsetWidth, h: n.offsetHeight }; };
    var go = function (n, x, y, up) { if (x || y || up) { n.style.setProperty('transform', 'translate(' + x.toFixed(1) + 'px,' + y.toFixed(1) + 'px)' + (up ? ' scale(1.02)' : '')); } else { n.style.removeProperty('transform'); } };
    var seenAt = function (n) { try { var m = new DOMMatrix(getComputedStyle(n).transform); return { x: m.m41 || 0, y: m.m42 || 0 }; } catch (x) { return { x: 0, y: 0 }; } }; /* 지금 화면에 보이는 자리 */
    var drop = function () { clearTimeout(tm); tm = 0; w = null; };
    var lift = function () {
      var n = w.n, l = n.parentNode, k = w; tm = 0; w = null; if (mode !== 'home' || stale || busy || fdMoving() || !l || !n.isConnected) { return; }
      var rows = [].slice.call(l.querySelectorAll('.rowB')), at = seenAt(n); l.classList.add('moving'); rows.forEach(function (q) { q.classList.remove('settle'); if (q !== n) { go(q, 0, 0); } });
      d = holdD = { n: n, l: l, rows: rows, s: rows.map(xy), from: rows.indexOf(n), to: rows.indexOf(n), id: k.id, x0: k.x, y0: k.y, x: k.x, y: k.y, bx: at.x, by: at.y, t0: l.scrollTop, raf: 0 };
      if (l.scrollHeight <= l.clientHeight + 1) { l.classList.add('fits'); } n.classList.add('lift'); buzz(10); place(); d.raf = requestAnimationFrame(edge);
    };
    var place = function () {
      var a = d.s[d.from], last = d.s[d.s.length - 1], wide = d.s.some(function (q) { return Math.abs(q.x - a.x) > 8; }), sc = d.l.scrollTop - d.t0;
      var far = Math.max.apply(null, d.s.map(function (q) { return q.x; })), x = wide ? Math.max(d.s[0].x - a.x, Math.min(far - a.x, d.bx + d.x - d.x0)) : 0, y = Math.max(d.s[0].y - a.y, Math.min(last.y - a.y, d.by + d.y - d.y0 + sc)); go(d.n, x, y, true);
      var to = d.from, best = 1e9; d.s.forEach(function (q, i) { var g = Math.pow(a.x + x - q.x, 2) + Math.pow(a.y + y - q.y, 2); if (g < best) { best = g; to = i; } });
      if (to === d.to) { return; } d.to = to; buzz(4);
      d.rows.forEach(function (q, i) { if (i === d.from) { return; } var j = d.from < i && i <= to ? i - 1 : to <= i && i < d.from ? i + 1 : i; go(q, d.s[j].x - d.s[i].x, d.s[j].y - d.s[i].y); });
    };
    var edge = function () { /* 자산이 많아 목록이 길 때: 끝 가까이 가면 목록이 따라 움직여요 */
      if (!d) { return; } if (!d.l.isConnected) { stop(); return; }
      var b = d.l.getBoundingClientRect(), v = d.y < b.top + 32 ? -Math.ceil((b.top + 32 - d.y) / 6) : d.y > b.bottom - 32 ? Math.ceil((d.y - b.bottom + 32) / 6) : 0, was = d.l.scrollTop;
      if (v && !d.l.classList.contains('fits')) { d.l.scrollTop = was + Math.max(-10, Math.min(10, v)); if (d.l.scrollTop !== was) { place(); } } d.raf = requestAnimationFrame(edge);
    };
    var stop = function () { var o = d; d = holdD = null; swAt = Date.now(); if (o) { cancelAnimationFrame(o.raf); } return o; }; /* swAt: 손을 뗄 때 그래프가 열리지 않게 */
    var end = function (keep) {
      var o = stop(); if (!o || !o.l.isConnected) { return; } var n = o.n, at = seenAt(n), was = xy(n), to = keep ? o.to : o.from; o.l.classList.remove('moving'); /* 비키던 줄은 이미 새 자리에 보이니 움직임 없이 자리만 바꿔요 */
      if (to !== o.from) {
        o.rows.forEach(function (q) { if (q !== n) { go(q, 0, 0); } }); o.l.insertBefore(n, to > o.from ? o.rows[to].nextSibling : o.rows[to]); buzz(10);
        holdSave([].map.call(o.l.querySelectorAll('.rowB'), function (q) { return q.dataset.a; }));
      } else { o.rows.forEach(function (q) { if (q !== n) { go(q, 0, 0); } }); }
      var now = xy(n); go(n, was.x + at.x - now.x, was.y + at.y - now.y, true); void n.offsetWidth; n.classList.remove('lift'); n.classList.add('settle'); go(n, 0, 0);
      setTimeout(function () { if (!d || d.n !== n) { n.classList.remove('settle'); } if (!d || d.l !== o.l) { o.l.classList.remove('fits'); } }, 420);
    };
    r.addEventListener('pointerdown', function (e) {
      if (d) { e.stopPropagation(); return; } drop(); if (mode !== 'home' || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || r.classList.contains('sliding')) { return; }
      var n = e.target.closest ? e.target.closest('.dn .rowB') : null; if (!n || n.parentNode.children.length < 2 || n.closest('.glide')) { return; }
      w = { n: n, id: e.pointerId, x: e.clientX, y: e.clientY }; tm = setTimeout(lift, 400);
    }, true);
    window.addEventListener('pointermove', function (e) {
      if (w && e.pointerId === w.id && Math.abs(e.clientX - w.x) + Math.abs(e.clientY - w.y) > 10) { drop(); }
      if (!d || e.pointerId !== d.id) { return; } e.stopPropagation(); if (!d.l.isConnected) { stop(); return; } d.x = e.clientX; d.y = e.clientY; place();
    }, true);
    ['pointerup', 'pointercancel'].forEach(function (t) { window.addEventListener(t, function (e) { if (w && e.pointerId === w.id) { drop(); } if (!d || e.pointerId !== d.id) { return; } e.stopPropagation(); end(t === 'pointerup'); }, true); });
    r.addEventListener('touchmove', function (e) { if (d && e.cancelable) { e.preventDefault(); } }, { passive: false }); /* 떠 있는 동안 화면이 함께 밀리지 않게 */
    r.addEventListener('contextmenu', function (e) { if (mode === 'home' && e.target.closest && e.target.closest('.rowB')) { e.preventDefault(); } }); /* 꾹 눌러도 폰 메뉴가 뜨지 않게 */
    window.addEventListener('blur', function () { drop(); if (d) { end(false); } });
    document.addEventListener('visibilitychange', function () { if (document.hidden) { drop(); if (d) { end(false); } } });
  })();
