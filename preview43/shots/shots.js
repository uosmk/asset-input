/* 시험 화면 여러 개를 나란히 띄워 가짜 값으로 살펴보는 도구. 다 보고 나면 지워요 */
(function () {
  var P = new URLSearchParams(location.search), get = function (k, d) { return P.get(k) || d; };
  var list = get('s', 'home').split(','), vers = get('v', 'new').split(','), W = Number(get('w', 390)), H = Number(get('h', 844)), extra = get('x', ''), box = document.getElementById('w');
  var wait = function (ms) { return new Promise(function (r) { setTimeout(r, ms); }); };
  var run = async function (win, steps, note) {
    var d = win.document;
    for (var st of steps) {
      if (typeof st === 'number') { await wait(st); continue; }
      if (st[0] === '@') { var pq = st.slice(1).split('|'), pn = d.querySelector(pq[0]), pr = pn.getBoundingClientRect(), pe = function (t, f, n) { n.dispatchEvent(new win.PointerEvent(t, { bubbles: true, cancelable: true, pointerId: 7, isPrimary: true, pointerType: 'touch', clientX: pr.left + pr.width * f, clientY: pr.top + pr.height * Number(pq[3]) })); }, p0 = Number(pq[1]), p1 = Number(pq[2]), tn = d.elementFromPoint(pr.left + pr.width * p0, pr.top + pr.height * Number(pq[3])) || pn; pe('pointerdown', p0, tn); if (p0 !== p1) { for (var pi = 1; pi <= 12; pi++) { pe('pointermove', p0 + (p1 - p0) * pi / 12, tn); await wait(30); } } if (!pq[4]) { pe('pointerup', p1, tn); } continue; }
      if (st[0] === '!') { var ky = st.slice(1).split('|'), kn = d.querySelector(ky[0]); for (var kq = 0; kn && kq < Number(ky[2] || 1); kq++) { kn.focus(); kn.dispatchEvent(new win.KeyboardEvent('keydown', { key: ky[1], bubbles: true, cancelable: true })); await wait(90); } continue; }
      var parts = String(st).split('=>'), sel = parts[0].trim(), n = null, i;
      for (i = 0; i < 40; i++) {
        if (sel.indexOf('back') === 0 && sel.length === 4) { n = 'back'; break; }
        if (sel[0] === '"') { var t = sel.slice(1, -1); n = Array.from(d.querySelectorAll('button')).filter(function (b) { return b.offsetParent && (b.textContent.trim() === t || (b.getAttribute('aria-label') || '').indexOf(t) === 0); })[0]; }
        else { var m = /^(.*)\[\[(\d+)\]\]$/.exec(sel); n = m ? d.querySelectorAll(m[1])[Number(m[2])] : d.querySelector(sel); }
        if (n && !n.disabled) { break; } await wait(100);
      }
      if (!n) { note.textContent += ' ✗' + sel; continue; }
      if (n === 'back') { win.history.back(); } else if (parts[1]) { n.value = parts[1]; n.dispatchEvent(new win.Event('input', { bubbles: true })); } else { n.click(); }
      await wait(260);
    }
  };
  var cnt = function (win, root) { var d = win.document, R = d.querySelector(root), n = { t: 0, s: 0, b: 0 }, see = function (e) { if (!e.checkVisibility || !e.checkVisibility({ opacityProperty: true, visibilityProperty: true })) { return false; } var r = e.getBoundingClientRect(); return (r.width > 0 || r.height > 0) && r.top < H && r.bottom > 0 && r.left < W && r.right > 0; };
    var w = d.createTreeWalker(R, 4), x; while ((x = w.nextNode())) { if (x.textContent.trim() && x.parentElement && see(x.parentElement) && !x.parentElement.closest('.sr, .sr *, table, defs')) { n.t++; } }
    R.querySelectorAll('path, circle, line, rect').forEach(function (e) { if (!e.closest('defs, button, mask, .aic') && see(e)) { n.s++; } }); R.querySelectorAll('button, [role=slider], .bndH').forEach(function (e) { if (see(e)) { n.b++; } }); return ' 글 ' + n.t + ' 그림 ' + n.s + ' 누르는 곳 ' + n.b; };
  (async function () {
    for (var s of list) {
      for (var v of vers) {
        var sc = (window.SC || {})[s] || { q: '', st: [] }; if (sc[v]) { sc = Object.assign({}, sc, sc[v]); }
        var f = document.createElement('div'); f.className = 'f'; f.innerHTML = '<p>' + s + ' · ' + v + '</p>'; var fr = document.createElement('iframe'); fr.width = W; fr.height = H; f.appendChild(fr); box.appendChild(f);
        Object.keys(localStorage).filter(function (k) { return k.indexOf('pv43:') === 0; }).forEach(function (k) { localStorage.removeItem(k); }); if (sc.ls) { Object.keys(sc.ls).forEach(function (k) { localStorage.setItem('pv43:' + k, sc.ls[k]); }); }
        fr.src = (v + '/') + 'index.html?t=' + Date.now() + '&fast' + (sc.q ? '&' + sc.q : '') + (extra ? '&' + extra.replace(/~/g, '&') : '');
        await new Promise(function (r) { fr.onload = r; }); await wait(sc.w0 || 900); await run(fr.contentWindow, sc.st || [], f.firstChild); var ae = fr.contentDocument.activeElement; if (ae && ae.blur && ae.tagName === 'BUTTON') { ae.blur(); } await wait(sc.w1 || 700); if (P.get('n')) { f.firstChild.textContent += cnt(fr.contentWindow, /charts/.test(sc.q) ? '#charts' : '#hTop'); }
      }
    }
    document.title = 'done'; var z = document.createElement('p'); z.textContent = '모두 띄움'; z.style.position = 'fixed'; z.style.right = '4px'; z.style.top = '0'; document.body.appendChild(z);
  })();
})();
