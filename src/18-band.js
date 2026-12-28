  /* ---------- 기간 띠 (화면 48, 사용자 12-28 "어느 시점부터 어느 시점까지를 편하게 지정가능하게 하자") ----------
     그래프 바로 아래의 작은 전체 그림. 양 끝 손잡이를 끌면 시작과 끝, 가운데를 끌면 통째로, 바깥을 누르면 그쪽으로 옮겨요.
     손잡이는 손가락을 1:1로 따라가고, 달이 바뀔 때마다 톡 울려요. 홈(38-timeline)과 통계(15-stats)가 같은 띠를 써요.
     api  data() → { t0, t1, now, p: [[때, 금액] …] } 전체 · win() → [시작, 끝] 지금 보는 곳 · put(시작, 끝, 끝났는지) · shift(옮긴 만큼, 때) 가운데를 끌 때 따로 처리하면 true · min 가장 짧은 기간 */
  var BD_P = 12, BD_H = 32;
  function monIx(t) { var d = new Date(t); return d.getUTCFullYear() * 12 + d.getUTCMonth(); }
  function bandMake(box, api) {
    var g = el('div', 'bnd'), s = sv('svg', { 'aria-hidden': 'true', height: BD_H }, g), w = el('i', 'bndW'), H = ['a', 'b'].map(function (k) { var h = el('span', 'bndH'); h.dataset.k = k; h.tabIndex = 0; h.setAttribute('role', 'slider'); return h; }), key = '', K = null, clip = null, st = null;
    g.insertBefore(w, s); H.forEach(function (h) { g.appendChild(h); }); box.appendChild(g);
    var X = function (t) { return BD_P + (t - K.t0) / (K.t1 - K.t0 || 1) * (K.W - 2 * BD_P); }, Tm = function (x) { return K.t0 + (x - BD_P) / (K.W - 2 * BD_P) * (K.t1 - K.t0); }, cl = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
    var draw = function () { /* 선은 자료나 폭이 바뀔 때만 다시 */
      var q = K.p, vs = q.map(function (z) { return z[1]; }), hi = Math.max.apply(null, vs), lo = Math.min.apply(null, vs), y = function (v) { return 6 + (1 - (v - lo) / (hi - lo || 1)) * (BD_H - 12); }, L = q.map(function (z) { return [X(z[0]), y(z[1])]; }), n = q.filter(function (z) { return z[0] <= K.now; }).length;
      s.textContent = ''; s.setAttribute('width', K.W); var c = sv('clipPath', { id: api.id + 'C' }, sv('defs', {}, s)); clip = sv('rect', { x: 0, y: 0, width: 0, height: BD_H }, c);
      ['off', 'on'].forEach(function (k) { var o = sv('g', k === 'on' ? { 'clip-path': 'url(#' + api.id + 'C)' } : { 'class': 'off' }, s); if (n > 1) { sv('path', { d: smooth(L.slice(0, n)), 'class': 'bndL' }, o); } if (n < L.length) { sv('path', { d: smooth(L.slice(Math.max(0, n - 1))), 'class': 'bndL est' }, o); } });
    };
    var paint = function () {
      var W = Math.max(200, g.clientWidth), d = api.data(); g.classList.toggle('no', !d); if (!d) { return; } K = d; K.W = W; var k = [W, d.t0, d.t1, d.now, d.p.length, d.p[0][1], d.p[d.p.length - 1][1], d.p.reduce(function (a, z) { return a + z[1]; }, 0)].join('|'); if (k !== key) { key = k; draw(); }
      var v = st && st.on ? [st.a, st.b] : api.win(), a = X(cl(v[0], K.t0, K.t1)), b = X(cl(v[1], K.t0, K.t1)); w.style.setProperty('transform', 'translateX(' + a.toFixed(1) + 'px)'); w.style.setProperty('width', Math.max(2, b - a).toFixed(1) + 'px'); clip.setAttribute('x', a.toFixed(1)); clip.setAttribute('width', Math.max(0, b - a).toFixed(1));
      [a, b].forEach(function (x, i) { H[i].style.setProperty('transform', 'translateX(' + x.toFixed(1) + 'px)'); var t = futYm(v[i]); if (H[i].getAttribute('aria-valuetext') !== t) { H[i].setAttribute('aria-valuetext', t); H[i].setAttribute('aria-valuenow', String(monIx(v[i]))); H[i].setAttribute('aria-valuemin', String(monIx(K.t0))); H[i].setAttribute('aria-valuemax', String(monIx(K.t1))); H[i].setAttribute('aria-label', i ? '기간의 끝' : '기간의 시작'); } }); g.classList.toggle('all', v[0] <= K.t0 && v[1] >= K.t1);
    };
    var fit = function (k, a, b) { var m = Math.min(api.min || 61 * 86400000, K.t1 - K.t0); if (k === 'a') { a = cl(a, K.t0, b - m); } else if (k === 'b') { b = cl(b, a + m, K.t1); } else { var w0 = b - a; a = cl(a, K.t0, K.t1 - w0); b = a + w0; } return [a, b]; };
    g.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0) || !K) { return; } paint(); var x = e.clientX - g.getBoundingClientRect().left, v = api.win().map(function (t) { return cl(t, K.t0, K.t1); }), a = X(v[0]), b = X(v[1]), r = Math.min(24, Math.max(8, (b - a) / 3)), k = x < a - 24 || x > b + 24 ? 'j' : x < a + r ? 'a' : x > b - r ? 'b' : 'm';
      st = { id: e.pointerId, k: k, x: e.clientX, a: v[0], b: v[1], a0: v[0], b0: v[1], on: false, mo: '' }; try { g.setPointerCapture(e.pointerId); } catch (z) {} if (k === 'a' || k === 'b') { H[k === 'a' ? 0 : 1].classList.add('hold'); } else if (k === 'm') { g.classList.add('hold'); }
    });
    g.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id || st.k === 'j') { return; } var dx = e.clientX - st.x; if (!st.go) { if (Math.abs(dx) < 3) { return; } st.go = true; } var dt = dx / (K.W - 2 * BD_P) * (K.t1 - K.t0); swAt = Date.now();
      if (st.k === 'm' && api.shift && api.shift(dt, 'go')) { st.sh = true; return; }
      var v = fit(st.k, st.k === 'b' ? st.a0 : st.a0 + dt, st.k === 'a' ? st.b0 : st.b0 + dt); st.on = true; st.a = v[0]; st.b = v[1]; var mo = monIx(st.a) + '.' + monIx(st.b); if (mo !== st.mo) { if (st.mo) { buzz(3); } st.mo = mo; } api.put(st.a, st.b, false); paint();
    });
    var up = function (e) {
      if (!st || e.pointerId !== st.id) { return; } var q = st; st = null; swAt = Date.now(); g.classList.remove('hold'); H.forEach(function (h) { h.classList.remove('hold'); });
      if (q.sh) { api.shift(0, 'end'); } else if (q.on) { api.put(q.a, q.b, true); } else if (q.k === 'j' && e.type === 'pointerup') { var c = Tm(e.clientX - g.getBoundingClientRect().left), h = (q.b0 - q.a0) / 2; buzz(6); if (!(api.shift && api.shift(c - (q.a0 + q.b0) / 2, 'tap'))) { var v = fit('m', c - h, c + h); api.put(v[0], v[1], true); } } paint();
    };
    g.addEventListener('pointerup', up); g.addEventListener('pointercancel', up);
    H.forEach(function (h) { h.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1, PageDown: -12, PageUp: 12 }[e.key]; if (!d || !K) { return; } e.preventDefault(); e.stopPropagation(); var v = api.win().map(function (t) { return cl(t, K.t0, K.t1); }), i = h.dataset.k === 'a' ? 0 : 1; v[i] = nth1(v[i], d); v = fit(h.dataset.k, v[0], v[1]); api.put(v[0], v[1], true); paint(); }); });
    return { el: g, paint: paint, wipe: function () { s.textContent = ''; key = ''; K = null; st = null; g.classList.add('no'); } };
  }
  function spanSay(a, b) { /* 기간을 짧은 말로: 7달, 2년, 2년 3달 */ var n = Math.max(1, Math.round((b - a) / 86400000 / MON)), y = Math.floor(n / 12), m = n % 12; return (y ? y + '년' : '') + (y && m ? ' ' : '') + (m ? m + '달' : ''); }
  /* 세로 눈금: 보이는 돈의 폭에 맞는 딱 떨어지는 금액 서너 개. 달러로 볼 때는 달러로 딱 떨어지게 */
  function axStep(lo, hi, n) { var u = usd() ? FX.r : 1, r = (hi - lo) / u / n, p = Math.pow(10, Math.floor(Math.log(Math.max(r, 1e-6)) / Math.LN10)), m = r / p; return (m < 1.5 ? 1 : m < 3.5 ? 2 : m < 7.5 ? 5 : 10) * p * u; }
  function axList(lo, hi, n) { var s = axStep(lo, hi, n), o = []; for (var v = Math.ceil(lo / s - 1e-9) * s; v <= hi + s * 1e-6 && o.length < 9; v += s) { o.push(Math.abs(v) < s / 1e3 ? 0 : v); } return o; }
  function axSay(v) { if (hid()) { return ''; } if (!v) { return '0'; } var a = Math.abs(v); if (usd()) { var d = Math.round(a / FX.r); return (v < 0 ? '−' : '') + '$' + (d >= 1e6 ? (Math.round(d / 1e4) / 100).toLocaleString('en-US') + 'M' : d >= 1e4 ? (Math.round(d / 100) / 10).toLocaleString('en-US') + 'k' : d.toLocaleString('en-US')); } return a >= 1e8 ? (v < 0 ? '−' : '') + (Math.round(a / 1e6) / 100).toLocaleString('ko-KR') + '억' : short(v); }
