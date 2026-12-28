  /* A2 입력 순서: 이 기기에만 기억해요(이름 목록). 모르는 이름(새 자산)은 원래 순서대로 뒤에 */
  var ORD_KEY = 'asset.order';
  function ordGet() { try { var a = JSON.parse(pref(ORD_KEY, '[]')); return Array.isArray(a) ? a.filter(function (n) { return typeof n === 'string' && n.length <= 80; }).slice(0, 60) : []; } catch (x) { return []; } }
  function ordSet(a) { prefSet(ORD_KEY, a && a.length ? JSON.stringify(a.slice(0, 60)) : null); PREFS.mark('order'); }
  /* 순서와 표시할 날은 폰을 바꿔도 이어지게 서버에도 둬요(서버 22). 폰에 먼저 적고, 못 보낸 것은 표시(asset.pfw)해 두었다가 다음에 보내요. 아이콘은 이 폰에만 */
  var PREFS = (function () {
    var KEY = { order: ORD_KEY, days: 'asset.days' }, tm = 0, sending = false;
    function owed() { return pref('asset.pfw', '').split(',').filter(function (k) { return has(KEY, k); }); }
    function setOwed(l) { prefSet('asset.pfw', l.length ? l.join(',') : null); }
    function mine(k) { try { var a = JSON.parse(pref(KEY[k], '[]')); return Array.isArray(a) ? a : []; } catch (x) { return []; } }
    function push() {
      var l = owed(); if (sending || !l.length || !D || D.__cache || !has(D, 'prefs') || !authReady()) { return; }
      var o = {}; l.forEach(function (k) { o[k] = mine(k); }); var was = canon(o); sending = true;
      call({ action: 'prefs', prefs: o }).then(function (res) {
        sending = false; if (!res.ok) { if (res.error === 'bad_request') { setOwed([]); } return; }
        if (D && res.data) { D.prefs = res.data.prefs; remember(D); } setOwed(owed().filter(function (k) { return l.indexOf(k) < 0 || canon(mine(k)) !== canon(JSON.parse(JSON.stringify(o[k]))); })); if (owed().length && canon(o) !== was) { push(); }
      });
    }
    return {
      mark: function (k) { var l = owed(); if (l.indexOf(k) < 0) { l.push(k); } setOwed(l); clearTimeout(tm); tm = setTimeout(push, 1200); },
      take: function (d) { /* 서버 값이 오면: 못 보낸 것은 보내고, 나머지는 서버 것으로. 서버가 비었고 폰에만 있으면(처음) 폰 것을 올려요 */
        if (!d || !d.prefs || typeof d.prefs !== 'object') { return; } var l = owed();
        Object.keys(KEY).forEach(function (k) { if (l.indexOf(k) >= 0) { return; } var v = d.prefs[k]; if (Array.isArray(v)) { prefSet(KEY[k], v.length ? JSON.stringify(v) : null); } else if (mine(k).length) { l.push(k); } });
        setOwed(l); if (l.length && !d.__cache) { clearTimeout(tm); tm = setTimeout(push, 800); }
      },
      wipe: function () { clearTimeout(tm); [ORD_KEY, 'asset.days', 'asset.pfw', ICO_KEY].forEach(function (k) { prefSet(k, null); }); }
    };
  })();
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
    popOpen('order', '순서·아이콘', function (body, btns) {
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
      var scroller = function () { for (var n = ol.parentNode; n && n !== document.body; n = n.parentNode) { if (n.classList && (n.classList.contains('popB') || n.classList.contains('menuIn'))) { return n; } } return null; };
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
      row.appendChild(popBtn('확인', 'save', function () { popClose(); }));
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
      row.appendChild(popBtn('확인', 'save', function () { openOrder(name); }));
      btns.appendChild(row);
    });
    setTimeout(function () { var f = document.querySelector('#pop .icoB.on'); if (f && popKind === 'icon') { try { f.focus(); } catch (x) {} } }, 40);
  }
  function repaintIcons() { /* 고른 아이콘을 바로 보이게(창 아래 화면도) */
    if (stage === 'step' && steps.length) { var o = document.querySelector('#card .an .aic'); if (o && o.parentNode) { o.parentNode.replaceChild(aIco(steps[at].a.name), o); } }
    else if (stage === 'review') { showReview(); }
    else if (stage === 'home') { showHome(homeK); }
  }

