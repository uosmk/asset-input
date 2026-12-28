  /* ---------- 다음 버전 9: 홈화면 세 가지 방향 (미리보기에서만 고르기) ----------
     0 지금 · a 시간 줄(홈에서 끌면 그날의 모든 금액이 함께 바뀜) · b 기록장(홈이 곧 입력장) · c 돈 지도(칸 크기 = 금액).
     고른 값은 이 폰의 미리보기 칸에만 남아요. 저장·보안·셈은 모두 지금 것을 그대로 불러 써요 */
  var LOOKS = [['0', '지금'], ['a', '시간 줄'], ['b', '기록장'], ['c', '돈 지도']], lookV = (function () { var m = /[?&]h=([0abc])/.exec(location.search); if (m) { prefSet('asset.look', m[1]); return m[1]; } var p = pref('asset.look', 'a'); return /^[0abc]$/.test(p) ? p : 'a'; })();
  function lookFold() { return lookV !== 'b' || window.innerHeight < 700; }
  function lookNow() { return lookV; }
  function dueIdx() { if (!D) { return -1; } var pk = nextPick(), o = pk < 0 ? null : D.options[pk]; return o && !o.recorded && o.date <= D.today ? pk : -1; }
  function lookSet(v) { if (v === lookV) { return; } if (mode === 'edit' && edited && DRAFT.can()) { DRAFT.flush(); } lookV = v; prefSet('asset.look', v); buzz(8); HA = null; edited = false; cur = null; pickPaint(); balFold = lookFold(); paintFold(); init(D); }
  function pickPaint() {
    var a = $('app'); a.setAttribute('data-look', lookV); if (/[?&]nopick/.test(location.search)) { return; } var p = $('pvPick');
    if (!p) { p = el('div', 'pvP'); p.id = 'pvPick'; p.setAttribute('role', 'group'); p.setAttribute('aria-label', '미리보기 홈화면 고르기'); LOOKS.forEach(function (l) { var b = el('button', '', l[1]); b.type = 'button'; b.dataset.h = l[0]; b.onclick = function () { lookSet(l[0]); }; p.appendChild(b); }); a.insertBefore(p, a.firstChild); }
    [].forEach.call(p.children, function (b) { b.setAttribute('aria-pressed', b.dataset.h === lookV ? 'true' : 'false'); });
  }
  function lookBefore(k) { /* 기록장: 기록하는 날에는 홈이 곧 그날 장 */
    if (lookV !== 'b' || ledSkip || (k !== undefined && k !== -1)) { return false; } var i = dueIdx(); if (i < 0) { return false; } ledHome = true; openDate(i, null); ledHome = false; livePull(); return true;
  }
  function lookAfter(o, list) { /* 홈화면이 다 그려진 뒤 방향에 맞게 */
    var w = $('rows').querySelector('.dn:not(.away)'); if (!w) { return; } if (lookV !== 'a') { $('hTop').hidden = lookV !== 'c'; }
    if (lookV === 'a') { w.classList.add('hA'); haShow(o); } else if (lookV === 'b') { w.classList.add('hB'); ledPage(w, o, list); } else if (lookV === 'c') { w.classList.add('hC'); var sm = recSum(o.vals, o.date), pr = list[homeK - 1]; $('hNv').textContent = hF(sm.net); $('hNs').textContent = pr ? '지난번보다 ' + hSH(sm.net - recSum(pr.vals, pr.date).net) : ''; $('hNg').textContent = ''; $('hNow').hidden = true; mapShow(w, o, list); }
  }

  /* ----- a 시간 줄 ----- */
  var HA = null, HA_M = 21, HA_X = 0.7;
  function haEnd(T) { var t = Math.max(T.hit0 === null ? 0 : T.hit0, nth1(T.S.t, 24)); return T.ah.filter(function (k) { return T.t[k] <= Math.min(nth1(T.S.t, 60), t + 190 * futMs); }); }
  function haVals(T, k) { /* 그날의 자산별 금액. 앞날은 매달 넣는 돈만 더한 예상 */
    if (k < T.n0) { var r = recList().filter(function (o) { return o.date === T.dates[k]; })[0]; return r ? r.vals : null; }
    var b = homeList().pop(), a = new Date(T.S.t), z = new Date(T.t[k]), m = (z.getUTCFullYear() - a.getUTCFullYear()) * 12 + z.getUTCMonth() - a.getUTCMonth();
    return b.vals.map(function (v, i) { var q = D.assets[i]; if (num(v) === null || !q) { return v; } var n = m; if (q.end && YMD.test(q.end) && q.end < T.dates[k]) { var e = new Date(ms(q.end)); n = Math.max(0, (e.getUTCFullYear() - a.getUTCFullYear()) * 12 + e.getUTCMonth() - a.getUTCMonth()); } return v + monAt(q, D.today) * n; });
  }
  function haShow(o) {
    var h = $('hTop'); h.hidden = false; if (!trend || futLast() < 0) { HA = null; $('hSp').textContent = ''; var s0 = recSum(o.vals, o.date); $('hNv').textContent = hF(s0.net); $('hNs').textContent = ''; return; }
    futReset(); var T = tlData(), A = haEnd(T), old = HA, k = -1; T.ah = A; T.idx = T.rec.concat(A); T.t1 = T.t[T.idx[T.idx.length - 1]]; if (T.gl !== null && T.hit !== null && T.hit > T.t1) { T.hit = null; }
    T.idx.forEach(function (i) { if (T.dates[i] === o.date) { k = i; } }); if (k < 0) { k = T.last; }
    HA = { T: T, m: old ? old.m : T.t[k], k: k, go: null, v: 0, raf: old ? old.raf : 0, g: old ? old.g : null }; haDraw(); if (old && old.m !== T.t[k] && !HA.g) { haGo(k, 0); } else { HA.m = HA.g ? HA.m : T.t[k]; haPaint(true); }
  }
  function haDraw() { /* 종이는 한 번만 그리고, 끌 때는 통째로 옮기기만 해요 */
    var p = $('hSp'), T = HA.T, W = Math.max(240, p.clientWidth), H = Math.max(96, p.clientHeight), b = 22, px = HA_M / (MON * futMs), x = function (t) { return (t - T.t0) * px; }; p.textContent = '';
    var top = Math.max(T.gl !== null && T.gl < T.net[T.last] * 2.2 ? T.gl : 0, Math.max.apply(null, T.idx.map(function (k) { return T.net[k]; }))) * 1.12, y = function (v) { return 8 + (1 - Math.max(0, v) / top) * (H - b - 8); };
    var s = sv('svg', { viewBox: '0 0 ' + W + ' ' + H, width: W, height: H, 'aria-hidden': 'true' }, p), df = sv('defs', {}, s), g1 = sv('linearGradient', { id: 'haF', x1: 0, y1: 0, x2: 1, y2: 0 }, df); [[0, 1], [0.1, 0], [0.86, 0], [1, 1]].forEach(function (q) { sv('stop', { offset: q[0], 'class': 'haS', 'stop-opacity': q[1] }, g1); });
    var g = sv('g', { 'class': 'haP' }, s), P = function (a, key) { return a.map(function (k) { return [x(T.t[k]), y(T[key][k])]; }); }, pn = P(T.S.live ? T.rec.concat(T.ah[0]) : T.rec, 'net'), e = pn[pn.length - 1], base = H - b;
    if (T.gl !== null && y(T.gl) > 4) { sv('line', { x1: -W, x2: x(T.t1) + W, y1: y(T.gl), y2: y(T.gl), 'class': 'haG' }, g); }
    var up = [e].concat(P(T.ah, 'hi')), dn = P(T.ah, 'lo').reverse(); if (T.ah.length) { sv('path', { d: 'M' + up.concat(dn).map(function (q) { return q[0].toFixed(1) + ',' + q[1].toFixed(1); }).join('L') + 'Z', 'class': 'haB' }, g); }
    sv('path', { d: smooth(pn) + 'L' + e[0] + ',' + base + 'L' + pn[0][0] + ',' + base + 'Z', 'class': 'haW' }, g); sv('path', { d: smooth(pn), 'class': 'haL' }, g); sv('path', { d: smooth([e].concat(P(T.ah, 'net'))), 'class': 'haL est' }, g);
    for (var a = new Date(T.t0), n = Math.ceil((a.getUTCFullYear() * 12 + a.getUTCMonth()) / 6) * 6, z = new Date(T.t1), last = z.getUTCFullYear() * 12 + z.getUTCMonth(); n <= last; n += 6) { sv('text', { x: x(Date.UTC(Math.floor(n / 12), n % 12, 1)).toFixed(1), y: H - 4, 'text-anchor': 'middle', 'class': 'tick' + (n % 12 ? '' : ' yr') }, g).textContent = n % 12 ? '7월' : Math.floor(n / 12) % 100 + '년'; }
    T.evs.forEach(function (v) { sv('path', { d: 'M' + x(v.t).toFixed(1) + ',' + base + 'v-14l7,3.5l-7,3.5', 'class': 'haE' }, g); });
    if (T.gl !== null && T.hit !== null && T.hit > T.S.t) { sv('circle', { cx: x(T.hit).toFixed(1), cy: y(T.gl).toFixed(1), r: 4.5, 'class': 'haH' }, g); }
    sv('rect', { x: 0, y: 0, width: W, height: H - b, fill: 'url(#haF)' }, s); var mx = Math.round(W * HA_X); sv('line', { x1: mx, x2: mx, y1: 2, y2: base, 'class': 'haM' }, s);
    HA.dot = sv('circle', { cx: mx, cy: 0, r: 5.5, 'class': 'haD' }, s); HA.pg = g; HA.x = x; HA.y = y; HA.W = W; HA.px = px; HA.at = p.clientWidth + 'x' + p.clientHeight;
  }
  function haPaint(rest) {
    var h = HA, T = h.T; h.pg.setAttribute('transform', 'translate(' + (h.W * HA_X - h.x(h.m)).toFixed(2) + ' 0)'); h.dot.setAttribute('cy', h.y(tlY(T, Math.max(T.t0, Math.min(T.t1, h.m)))).toFixed(1)); h.dot.classList.toggle('est', h.m > T.t[T.last] + 1);
    var k = h.go && h.show ? h.k : tlNear(T, h.m); if (!rest && k === h.k && h.said === k) { return; } if (h.g && h.said !== undefined && k !== h.said) { buzz(3); } h.k = k; h.said = k; haSay(k);
  }
  function haSay(k) { /* 제목·큰 숫자·자산 줄을 그날 것으로. 줄은 새로 만들지 않고 글자만 바꿔요 */
    var h = HA, T = h.T, q = tlSay(T, k), ah = k >= T.n0, now = ah && T.S.live && T.t[k] === T.S.t, lastI = T.S.live ? T.ah[0] : T.last, p = parts(T.dates[k]);
    $('title').textContent = (p.y === parts(D.today).y ? '' : p.y % 100 + '년 ') + dhead(T.dates[k]); $('dday').textContent = now ? '오늘 시세로' : ah ? (T.nm[k] ? T.nm[k] + ' · ' : '') + '예상' : agoText(T.dates[k]);
    $('hSp').setAttribute('aria-valuetext', q.l + ' ' + q.v); $('hNv').textContent = q.v; $('hNs').textContent = now ? '지난번 ' + hSH(T.net[k] - T.net[T.last]) : q.a; $('hNg').textContent = q.b; $('hNow').hidden = k === lastI; $('app').classList.toggle('haFut', ah && !now);
    var v = haVals(T, k), at = T.rec.indexOf(k), pv = now ? haVals(T, T.last) : ah ? homeList().pop().vals : at > 0 ? haVals(T, T.rec[at - 1]) : null, A = allA(); if (!v) { return; }
    [].forEach.call($('rows').querySelectorAll('.dn:not(.away) .rowB'), function (r) {
      var i = -1; A.forEach(function (a, j) { if (a.name === r.dataset.a) { i = j; } }); var n = num(v[i]), was = pv ? num(pv[i]) : null, a = r.querySelector('.va'), d = r.querySelector('.vd'), df = n === null || was === null ? 0 : n - was; if (a.__roll) { stopRoll(a); } a.textContent = n === null ? '-' : hF(n);
      if (!d) { d = el('span', 'vd'); r.querySelector('.v').appendChild(d); } d.className = 'vd ' + (df ? cls(df) : ''); d.textContent = df ? hSH(df) : '';
    });
  }
  function haGo(k, v) { var h = HA; h.k = k; h.show = !v; if (calm() || document.hidden) { h.m = h.T.t[k]; h.go = null; haRest(); return; } h.go = h.T.t[k]; h.v = v || 0; h.z = v ? 0.82 : 1; h.om = 6.283 / (0.36 + Math.min(0.34, Math.abs(h.go - h.m) * h.px / 1500)); haKick(); }
  function haKick() { if (HA && !HA.raf) { HA.ts = 0; HA.raf = requestAnimationFrame(haStep); } }
  function haStep(ts) {
    var h = HA; if (!h) { return; } h.raf = 0; if (mode !== 'home' || lookV !== 'a') { h.go = null; return; } var dt = Math.min(0.034, h.ts ? (ts - h.ts) / 1000 : 0.016) / 4; h.ts = ts;
    if (h.go !== null) { for (var i = 0; i < 4; i++) { h.v += (-h.om * h.om * (h.m - h.go) - 2 * h.z * h.om * h.v) * dt; h.m += h.v * dt; } if (Math.abs(h.m - h.go) * h.px < 0.35 && Math.abs(h.v) * h.px < 8) { h.m = h.go; h.go = null; if (!h.g) { haRest(); return; } } }
    haPaint(false); if (h.go !== null) { h.raf = requestAnimationFrame(haStep); }
  }
  function haRest() { /* 기록한 날에 서면 그 기록을 정식으로 다시 그려요(그날 있던 자산과 메모까지) */
    var h = HA, T = h.T, k = h.k, d = T.dates[k], i = -1; h.go = null; homeList().forEach(function (o, j) { if (o.date === d) { i = j; } }); haPaint(true);
    if (i >= 0 && i !== homeK) { var app = $('app'); app.classList.add('quiet'); showHome(i); quietOff(app); }
  }
  function haLast() { var T = HA.T; haGo(T.S.live ? T.ah[0] : T.last, 0); }
  (function () {
    var a = $('app'), t = el('div', 'hT'); t.id = 'hTop'; t.hidden = true;
    var nb = el('button', 'hN', ''); nb.type = 'button'; nb.id = 'hNb'; nb.setAttribute('aria-label', '순자산. 누르면 그래프'); nb.appendChild(el('span', 'hNl', '순자산')); var v = el('b', 'hNv', ''), s = el('span', 'hNs', ''), g = el('span', 'hNs', ''); v.id = 'hNv'; s.id = 'hNs'; g.id = 'hNg'; nb.appendChild(v); nb.appendChild(s); nb.appendChild(g); nb.onclick = function () { if (!swiped()) { openCharts('trend'); } }; t.appendChild(nb);
    var tl = el('div', 'hTl'), c = el('button', 'tool ico', ''), e = el('button', 'tool ico', ''), dl = el('span', '', '$'); c.type = e.type = 'button'; dl.setAttribute('aria-hidden', 'true'); c.appendChild(dl); c.id = 'hCur'; e.id = 'hEye'; c.setAttribute('aria-label', '달러로 보기'); e.setAttribute('aria-label', '금액 가리기'); e.appendChild($('hideBtn').firstChild.cloneNode(true)); c.onclick = function () { $('curBtn').click(); }; e.onclick = function () { $('hideBtn').click(); }; tl.appendChild(c); tl.appendChild(e); t.appendChild(tl);
    var sp = el('div', 'hSp'); sp.id = 'hSp'; sp.tabIndex = 0; sp.setAttribute('role', 'slider'); sp.setAttribute('aria-label', '날짜. 옆으로 끌면 지난 기록과 앞날'); sp.addEventListener('keydown', function (e) { var d = { ArrowLeft: -1, ArrowRight: 1, Home: -999, End: 999 }[e.key]; if (!d || !HA) { return; } e.preventDefault(); e.stopPropagation(); var x = HA.T.idx, j = x.indexOf(HA.k); haGo(x[Math.max(0, Math.min(x.length - 1, j + d))], 0); }); t.appendChild(sp); var nw = el('button', 'kb hNow', '오늘로'); nw.type = 'button'; nw.id = 'hNow'; nw.hidden = true; nw.setAttribute('aria-label', '오늘로 돌아가기'); nw.onclick = function () { buzz(6); haLast(); }; t.appendChild(nw);
    a.insertBefore(t, $('rows'));
    /* 홈 아무 데나 옆으로 끌면 날짜가 움직여요. 위아래 움직임과 톡 누르기·꾹 누르기는 그대로 */
    var st = null, on = function (e) { return lookV === 'a' && mode === 'home' && !stale && !busy && HA && !holdD && (t.contains(e.target) || $('rows').contains(e.target)); };
    a.addEventListener('pointerdown', function (e) { st = null; if (!on(e) || !e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; } var run = HA.go !== null && t.contains(e.target); if (run) { HA.go = null; } st = { id: e.pointerId, x: e.clientX, y: e.clientY, bx: e.clientX, m: HA.m, on: run, v: [[e.timeStamp, e.clientX]], sp: sp.contains(e.target) }; if (run) { HA.g = true; } });
    window.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id || !HA) { return; } if (holdD) { st = null; HA.g = null; return; } var dx = e.clientX - st.x, dy = e.clientY - st.y;
      if (!st.on) { if (Math.abs(dy) > 10 && Math.abs(dy) >= Math.abs(dx)) { st = null; return; } if (Math.abs(dx) <= 10) { return; } st.on = true; st.bx = st.x + (dx > 0 ? 10 : -10); HA.go = null; HA.g = true; st.m = HA.m; swAt = Date.now(); }
      st.v.push([e.timeStamp, e.clientX]); while (st.v.length > 2 && e.timeStamp - st.v[0][0] > 90) { st.v.shift(); }
      var T = HA.T, m = st.m - (e.clientX - st.bx) / HA.px, c1 = Math.max(T.t0, Math.min(T.t1, m)), ov = (m - c1) * HA.px, w = HA.W; HA.m = c1 + (ov < 0 ? -1 : 1) * Math.abs(ov) * w * 0.55 / (w + 0.55 * Math.abs(ov)) / HA.px; haKick();
    });
    var end = function (e, cancel) {
      if (!st || e.pointerId !== st.id) { return; } var q = st; st = null; if (!HA) { return; } HA.g = null;
      if (q.on) { swAt = Date.now(); var f = q.v[0], dt = e.timeStamp - f[0], v = !cancel && dt > 8 && dt < 220 ? (e.clientX - f[1]) / dt * 1000 : 0, T = HA.T; haGo(tlNear(T, Math.max(T.t0, Math.min(T.t1, HA.m - v * 0.499 / HA.px))), -v / HA.px); return; }
      if (q.sp && !cancel && Math.abs(e.clientX - q.x) <= 10 && Math.abs(e.clientY - q.y) <= 10) { buzz(6); haGo(tlNear(HA.T, HA.m + (e.clientX - sp.getBoundingClientRect().left - HA.W * HA_X) / HA.px), 0); }
    };
    window.addEventListener('pointerup', function (e) { end(e, false); }); window.addEventListener('pointercancel', function (e) { end(e, true); });
    window.addEventListener('resize', function () { if (HA && mode === 'home' && lookV === 'a' && HA.at !== sp.clientWidth + 'x' + sp.clientHeight) { haDraw(); haPaint(true); } });
    pickPaint(); balFold = lookFold(); paintFold();
  })();

  /* ----- b 기록장 ----- */
  var ledSkip = false, ledHome = false, LED = null;
  function ledHead(a, b) { var h = el('div', 'ledH'); h.appendChild(el('span', '', '')); h.appendChild(el('span', '', a)); h.appendChild(el('span', '', b)); return h; }
  function ledPage(w, o, list) { /* 지난 장: 앞 기록과 나란히 */
    var p = list[homeK - 1] || null, l = w.querySelector('.dnl'), A = allA(); w.classList.toggle('nop', !p || ($('app').clientWidth || 360) < 350); w.insertBefore(ledHead(p ? dshort(p.date) : '', o.live ? '오늘 시세' : dshort(o.date)), l);
    [].forEach.call(l.children, function (r) { var i = -1; A.forEach(function (a, j) { if (a.name === r.dataset.a) { i = j; } }); var v = p ? num(p.vals[i]) : null; r.insertBefore(el('span', 'pvC', v === null ? '' : hF(v)), r.lastChild); });
    var nw = $('homeNew'); if (nw && homeK === list.length - 1 && nextPick() >= 0) { nw.disabled = false; nw.setAttribute('aria-label', '다음 장, 새로 적기'); nw.onclick = goInput; }
  }
  /* 새 입력장(세 방향이 함께 써요): 열자마자 매달 넣는 돈과 오늘 시세가 채워져 있고, 다른 것만 그 자리에서 고쳐 저장해요 */
  function ledOpen() {
    var l = gapList(), p = prevOf(cur); if (l.length) { FLOW.gap(p.date + '>' + cur.date, l.map(function (x) { return x.a.name; })); l.forEach(function (x) { x.exp = x.prev + x.mon; x.still = false; }); }
    LED = null; steps.forEach(fillAuto); edited = false; sameOk = true; showReview(); if (!ledHome) { matSoon(); } /* 홈으로 열린 장에서는 창을 먼저 띄우지 않아요. 만기 줄은 목록에 있어요 */
  }
  function ledRow(j) { return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j]; }
  function ledPick(j) {
    if (busy || !steps[j]) { return; } var s = steps[j]; if (LED && LED.j !== j) { ledPaint(); } LED = { j: j, typed: false }; buzz(6); [].forEach.call($('rows').querySelectorAll('.rr.pick'), function (r) { r.classList.remove('pick'); }); ledRow(j).classList.add('pick');
    var box = $('btns'), bar = el('div', 'ledB'), pad = el('div', 'kp ledK'), chip = function (t, fn, id) { var b = el('button', 'kb', t); b.type = 'button'; if (id) { b.id = id; } b.onclick = function () { buzz(6); fn(); }; bar.appendChild(b); return b; }; box.textContent = '';
    if (s.prev !== null) { chip('지난번 그대로', function () { ledPut(s.prev); ledGap(s, false); }, 'ledPrev'); }
    if (isBtc(s.a) && s.exp !== null) { chip('오늘 시세', function () { ledPut(s.exp); }, 'ledExp'); } else if (s.mon > 0 && s.prev !== null) { chip('+' + kr(s.mon).replace(/ ?원$/, ''), function () { ledPut(s.prev + s.mon); ledGap(s, true); }, 'ledExp'); }
    chip('자세히', function () { LED = null; editOne(j); }, 'ledMore'); /* 더하기·빼기, 수량, 넣은 돈 적기는 여기 */
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'man', '0', 'del'].forEach(function (q) { var b = el('button', 'pk' + (q === 'man' || q === 'del' ? ' fn' : ''), q === 'man' ? '만' : q === 'del' ? '' : q); b.type = 'button'; if (q === 'del') { b.appendChild(delIcon()); b.setAttribute('aria-label', '하나 지우기'); } if (q === 'man') { b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); } b.onclick = function () { ledKey(q); }; pad.appendChild(b); });
    var ok = navBtn('확인', 'save', 'ledOk', function () { buzz(8); LED = null; showReview(); }); box.appendChild(bar); box.appendChild(pad); box.appendChild(ok); $('app').classList.add('led'); var r = ledRow(j); if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
  }
  function ledGap(s, on) { var p = prevOf(cur); if (!p || !(s.mon > 0) || monthsBetween(p.date, cur.date) > 0) { return; } var key = p.date + '>' + cur.date, n = (GP[key] || []).filter(function (x) { return x !== s.a.name; }); if (on) { n.push(s.a.name); } FLOW.gap(key, n); }
  function ledPut(v) { var s = steps[LED.j]; mark(s); s.v = v; s.touched = true; LED.typed = false; edited = true; confirmArmed = false; earlyArmed = false; ledPaint(); }
  function ledKey(q) {
    var s = steps[LED.j], t = LED.typed && s.v ? String(s.v) : ''; if (!LED.typed) { mark(s); } if (q === 'del') { t = (LED.typed ? t : String(s.v === null ? '' : s.v)).slice(0, -1); } else if (q === 'man') { if (!t || t.length > 9) { return; } t += '0000'; } else { if (t.length > 12) { return; } t += q; }
    s.v = t === '' ? null : Number(t); s.touched = true; LED.typed = true; edited = true; confirmArmed = false; earlyArmed = false; ledPaint();
  }
  function ledPaint() { /* 고친 줄만 */
    var s = steps[LED.j], r = ledRow(LED.j), d = s.v === null || s.prev === null ? 0 : s.v - s.prev; if (!r) { return; } r.classList.remove('asis', 'idl', 'empty'); r.querySelector(':scope > .v').textContent = s.v === null ? '비어 있어요' : fmt(s.v); r.querySelector(':scope > .s').textContent = bigJump(s.v, s.prev, s.a.name) || ''; var c = r.querySelector(':scope > .c'); c.className = 'c ' + (d ? cls(d) : ''); c.textContent = d ? sshort(d) : ''; paintBal(totals());
  }
  function ledSave(b) { /* 저장 버튼 아래 줄: 그대로 두는 자산이 몇 개인지 저장 전에 알려요 */
    if (b) { b.classList.remove('two'); } if (lookV === '0' || busy || confirmArmed || earlyArmed || cur.recorded || !b) { return; } var n = 0, m = 0, x = 0; steps.forEach(function (s) { if (s.v === null) { x++; } else if (s.v === s.prev) { m++; } else { n++; } }); if (x || !prevOf(cur)) { return; }
    b.textContent = ''; b.classList.add('two'); b.appendChild(el('span', 'b1', saveLabel())); b.appendChild(el('span', 'b2', m ? '바뀜 ' + n + ' · 지난번 그대로 ' + m : '모두 바뀜'));
  }
  function ledReview() { $('app').classList.remove('led'); LED = null; if (lookV === '0') { return; } $('hTop').hidden = true; [].forEach.call($('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)'), function (r, j) { var s = steps[j]; r.insertBefore(el('span', 'pvC', s.prev === null ? '' : fmt(s.prev)), r.querySelector(':scope > .v')); }); var p = prevOf(cur), t = $('rows').querySelector('.rvT'), h = ledHead(p ? dshort(p.date) : '', dshort(cur.date)), w = $('rows').querySelector('.rv'); w.classList.toggle('nop', !p || ($('app').clientWidth || 360) < 350); if (!p) { [].forEach.call(w.querySelectorAll('.rr.empty > .v'), function (v) { v.textContent = '적기'; }); w.classList.add('first'); } if (t) { t.parentNode.replaceChild(h, t); h.replaceChild(t, h.firstChild); } else { w.insertBefore(h, w.firstChild); } fitNames(w); }

  /* ----- c 돈 지도 ----- */
  function mapTiles(vs, W, H) { /* 넓이 = 금액. 되도록 네모반듯하게(squarify) */
    var tot = vs.reduce(function (a, b) { return a + b; }, 0), q = vs.map(function (v) { return Math.max(v, tot * 0.035); }), qt = q.reduce(function (a, b) { return a + b; }, 0), A = q.map(function (v) { return v / qt * W * H; }), out = [], x = 0, y = 0, w = W, h = H, i = 0;
    while (i < A.length) {
      var s = Math.min(w, h), row = [], sum = 0, best = 1e9; while (i + row.length < A.length) { var n = A[i + row.length], s2 = sum + n, worst = 0; row.concat([n]).forEach(function (a) { var t = s2 / s, l = a / t; worst = Math.max(worst, t / l, l / t); }); if (worst > best) { break; } best = worst; row.push(n); sum = s2; }
      var t = sum / s, o = 0; row.forEach(function (a) { var l = a / t; out.push(w <= h ? { x: x + o, y: y, w: l, h: t } : { x: x, y: y + o, w: t, h: l }); o += l; }); if (w <= h) { y += t; h -= t; } else { x += t; w -= t; } i += row.length;
    } return out;
  }
  var mapAt = null;
  function mapShow(w, o, list) {
    var l = w.querySelector('.dnl'), p = list[homeK - 1] || null, A = allA(), m = el('div', 'map'), it = []; l.hidden = true;
    A.forEach(function (a, i) { var v = num(o.vals[i]); if (v !== null && v > 0 && active(a, o.date)) { it.push({ a: a, v: v, d: p && num(p.vals[i]) !== null ? v - num(p.vals[i]) : 0 }); } }); it.sort(function (x, y) { return y.v - x.v; });
    w.insertBefore(m, l); var W = Math.max(240, m.clientWidth), H = Math.max(200, m.clientHeight), R = mapTiles(it.map(function (x) { return x.v; }), W, H), tot = it.reduce(function (s, x) { return s + x.v; }, 0), was = mapAt, now = {};
    it.forEach(function (x, i) {
      var r = R[i], b = el('button', 'tile' + (r.w < 96 || r.h < 100 ? ' s' : '') + (r.w < 66 || r.h < 76 ? ' xs' : '') + (r.w >= 108 && r.h < 76 ? ' w' : '')), put = function (z) { ['left', 'top', 'width', 'height'].forEach(function (k, n) { b.style.setProperty(k, [z.x + 2, z.y + 2, z.w - 4, z.h - 4][n].toFixed(1) + 'px'); }); }; b.type = 'button';
      b.appendChild(aIco(x.a.name)); b.appendChild(el('span', 'tN', nmOf(x.a.name).replace(/\([^)]*\)$/, ''))); b.appendChild(el('b', 'tV', vH(x.v))); b.appendChild(el('span', 'tD ' + (x.d ? cls(x.d) : ''), x.d ? hSH(x.d) : '')); b.setAttribute('aria-label', nmOf(x.a.name) + ' ' + hF(x.v) + vU() + ', 전체의 ' + Math.round(x.v / tot * 100) + '%' + (x.d ? ', 지난번보다 ' + hS(x.d) : '') + '. 누르면 자세히');
      now[x.a.name] = r; if (was && was[x.a.name] && !calm()) { put(was[x.a.name]); void b.offsetWidth; requestAnimationFrame(function () { put(r); }); } else { put(r); }
      b.onclick = function () { if (swiped()) { return; } mapOpen(m, x, tot, r, W, H, b); }; m.appendChild(b);
    }); mapAt = now;
  }
  function mapOpen(m, x, tot, r, W, H, from) { /* 칸이 지도만큼 커지며 그 자산 이야기를 보여요 */
    buzz(6); var c = el('div', 'tile open'), T = null, put = function (z) { ['left', 'top', 'width', 'height'].forEach(function (k, n) { c.style.setProperty(k, [z.x + 2, z.y + 2, z.w - 4, z.h - 4][n].toFixed(1) + 'px'); }); }, close = function () { buzz(4); put(r); c.classList.remove('on'); setTimeout(function () { c.remove(); if (from.isConnected) { from.focus(); } }, calm() ? 0 : 280); };
    var hd = el('div', 'tH'); hd.appendChild(aIco(x.a.name)); hd.appendChild(el('b', '', nmOf(x.a.name))); var cb = el('button', 'xB', ''); cb.type = 'button'; cb.setAttribute('aria-label', '닫기'); cb.appendChild($('mClose').firstChild.cloneNode(true)); cb.onclick = close; hd.appendChild(cb); c.appendChild(hd); c.appendChild(el('b', 'tBv', hF(x.v)));
    c.appendChild(el('p', 'tBs', [x.d ? '지난번보다 ' + hSH(x.d) : '지난번과 같음', '전체의 ' + Math.round(x.v / tot * 1000) / 10 + '%', monAt(x.a, D.today) > 0 && !x.a.end ? '매달 ' + vH(monAt(x.a, D.today)) : x.a.end && x.a.end >= D.today ? '만기 ' + dlong(x.a.end) : ''].filter(Boolean).join(' · ')));
    T = oneTrend(x.a.name); if (T && !oneFlat(T)) { var g = sv('svg', { viewBox: '0 0 300 120', preserveAspectRatio: 'none', 'aria-hidden': 'true', 'class': 'tG' }, c), P = [], mx = Math.max.apply(null, T.net.map(function (v) { return v || 0; })) || 1, t0 = T.t[0], t1 = T.t[T.t.length - 1]; T.net.forEach(function (v, i) { if (v !== null) { P.push([(T.t[i] - t0) / (t1 - t0 || 1) * 300, 116 - v / mx * 108]); } }); sv('path', { d: smooth(P), 'class': 'haL', 'vector-effect': 'non-scaling-stroke' }, g); }
    var gb = el('button', 'ghost', '그래프'); gb.type = 'button'; gb.onclick = function () { openCharts('trend', x.a.name); }; c.appendChild(gb); put(r); m.appendChild(c); void c.offsetWidth; put({ x: 0, y: 0, w: W, h: H }); c.classList.add('on'); cb.focus();
  }
