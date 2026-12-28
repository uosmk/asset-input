  /* ---------- 홈 그래프 접고 펴기 (사용자 12-28 "그래프를 접을 수도 있게하자. 앱을 나갔다 들어오면 접힌 상태이고, 접으면 밑의 자산들의 비율이 자연스럽게 화면을 채울거야. 애니메이션 매우 자연스럽게") ----------
     p 하나로 모두 정해져요(0 = 다 폄, 1 = 다 접음). 손가락이 끌면 p가 1:1로 따라가고, 놓으면 그 속도 그대로 스프링이 이어받아요. 어느 순간에 다시 잡아도 보이는 자리에서 이어져요.
     움직이는 동안 배치는 '접은 홈'으로 한 번만 잡아 두고, 그래프는 자리만 납작해지고(선 굵기·글자 그대로), 자산은 옮기고 고르게 키우기만 해요. 그래서 글자가 찌그러지거나 줄이 튀지 않아요.
     앱을 나가면(다른 앱으로 가거나 화면이 꺼지면) 접힌 채로, 오늘로 돌아와요. 앱 안에서 다른 화면에 갔다 오는 것은 그대로예요. */
  var FD_ROW = 160, FD = { p: 1, to: 1, go: null, v: 0, z: 1, g: null, raf: 0, ts: 0, sc: 0, fade: 0 };
  function fdMoving() { return !!FD.g || FD.go !== null; }
  function fdShut() { return FD.p === 1 && !fdMoving(); }
  function fdH() { return haFold ? haFold.ch : 160; }
  function fdLook() { var b = $('hFold'); b.setAttribute('aria-expanded', FD.to === 0 ? 'true' : 'false'); }
  function fdPut(n, x, y, k) { n.style.setProperty('transform', 'translate(' + x.toFixed(2) + 'px,' + y.toFixed(2) + 'px) scale(' + k.toFixed(4) + ')'); }
  function fdPaint() {
    var p = FD.p, mv = fdMoving(), a = $('app'), F = haFold, w = $('rows').querySelector('.dn'), pr = $('hPer'), fade = Math.max(0, Math.min(1, (0.6 - p) / 0.4)); a.classList.toggle('hF', p !== 0); a.classList.toggle('hF1', p === 1 && !mv); a.classList.toggle('hMv', mv);
    $('hFold').firstChild.style.setProperty('transform', 'rotate(' + (-180 * (1 - Math.max(0, Math.min(1, p)))).toFixed(1) + 'deg)');
    if (mv) { pr.style.setProperty('opacity', fade.toFixed(3)); $('hNow').style.setProperty('transform', 'translateX(' + ((pr.offsetWidth + 8) * Math.max(0, Math.min(1, p))).toFixed(1) + 'px)'); } else { pr.style.removeProperty('opacity'); $('hNow').style.removeProperty('transform'); }
    if (HA && HA.sz && mode === 'home') { haGeo(false); } if (!w || !F || !F.rows) { return; }
    if (!mv) { w.style.removeProperty('transform'); [].forEach.call(w.querySelectorAll('.rowB .aic, .rowB .nt, .rowB .v, .addR span'), function (n) { n.style.removeProperty('transform'); }); return; }
    w.style.setProperty('transform', 'translateY(' + (F.ch * (1 - p)).toFixed(2) + 'px)'); var k = 1 + (F.S - 1) * p, S = F.S, z = F.z;
    [].forEach.call(F.rows, function (r, i) {
      var j = Math.floor(i / F.cols) + 0.5, c1 = j * F.h1, c0 = j * F.h - FD.sc, c = c0 + (c1 - c0) * p, q = r.firstChild; if (!r.classList.contains('rowB')) { fdPut(q, 0, c - c1, k / S); return; }
      var dn = c - c1 - 0.6 * z[1] * (k - S), m = F.nm[i] || 1; fdPut(q.firstChild, 0, dn, k / S); fdPut(q.lastChild, (z[2] + 6) * (k - S), dn, m + (1 - m) * p); fdPut(r.lastChild, 0, c - c1 + 0.5 * z[2] * (k - S), k / S);
    });
  }
  function fdStart() { $('app').removeAttribute('data-sw'); /* 넘겨 둔 긴 목록은 넘긴 자리에서부터 */ var l = $('rows').querySelector('.dn .dnl'); if (!fdMoving()) { FD.sc = l && FD.p === 0 ? l.scrollTop : 0; } }
  function fdRest() { FD.go = null; FD.v = 0; FD.sc = 0; haFit(); fdPaint(); if (FD.p === 0) { haRefit(); haHint(); } }
  function fdGo(to, v, z) {
    fdStart(); var was = FD.to; FD.to = to; FD.g = null; fdLook(); if (to === 1 && HA && mode === 'home') { fdToday(); }
    if (calm() || document.hidden) { var ch = FD.p !== to; FD.p = to; fdRest(); if (ch && was !== to && !document.hidden) { fdFade(); } return; }
    FD.go = to; FD.v = v || 0; FD.z = z || 1; FD.ts = 0; fdPaint(); fdKick();
  }
  function fdFade() { var a = $('app'); clearTimeout(FD.fade); a.classList.add('hFz'); FD.fade = setTimeout(function () { a.classList.remove('hFz'); }, 180); } /* 움직임 줄이기: 미끄러지지 않고 짧게 바뀌어요 */
  function fdToday() { /* 접으면 끌어 둔 날짜에서 오늘로. 넓혀 둔 기간도 제자리로 */ var T = HA.T, k = T.S.live ? T.ah[0] : T.last; if (HA.k !== k || HA.go !== null || haBack) { if (!haSv) { haLast(); } } }
  function fdKick() { if (!FD.raf) { FD.raf = requestAnimationFrame(fdStep); } }
  function fdStep(ts) {
    FD.raf = 0; if (FD.g) { fdPaint(); return; } if (FD.go === null) { return; }
    var dt = Math.min(0.034, FD.ts ? (ts - FD.ts) / 1000 : 0.016) / 4, om = 6.283 / 0.4; FD.ts = ts;
    for (var i = 0; i < 4; i++) { FD.v += (-om * om * (FD.p - FD.go) - 2 * FD.z * om * FD.v) * dt; FD.p += FD.v * dt; }
    if (Math.abs(FD.p - FD.go) * fdH() < 0.4 && Math.abs(FD.v) * fdH() < 10) { FD.p = FD.go; fdRest(); return; } fdPaint(); fdKick();
  }
  function fdTap() { if (!HA || stale) { return; } buzz(6); fdGo(FD.to === 1 ? 0 : 1, FD.v, 1); }
  /* 손가락: 38-timeline의 끌기가 먼저 듣고, 위아래로 움직이면 여기로 넘겨요. 옆으로 끌면 날짜, 꾹 누르면 자리 옮기기 */
  function fdDown(e) { /* 움직이는 중에 잡으면 그 자리에서 멈춰 손가락을 따라와요 */
    if (FD.go === null || !e.isPrimary || mode !== 'home' || !($('hTop').contains(e.target) || $('rows').contains(e.target))) { return false; }
    FD.g = { id: e.pointerId, y: e.clientY, p: FD.p, v: [[e.timeStamp, e.clientY]], tap: true }; FD.go = null; return true;
  }
  function fdGrab(e, y) { if (!HA || holdD || (FD.p === 0 && e.target.closest && e.target.closest('.dnl.long'))) { return; } fdStart(); FD.g = { id: e.pointerId, y: y, p: FD.p, v: [[e.timeStamp, e.clientY]] }; swAt = Date.now(); fdMove(e); }
  function fdMove(e) {
    var g = FD.g; if (!g || e.pointerId !== g.id) { return false; } if (g.tap && Math.abs(e.clientY - g.y) > 4) { g.tap = false; }
    g.v.push([e.timeStamp, e.clientY]); while (g.v.length > 2 && e.timeStamp - g.v[0][0] > 90) { g.v.shift(); }
    var H = fdH(), p = g.p - (e.clientY - g.y) / H, o = p < 0 ? p : p > 1 ? p - 1 : 0; FD.p = p - o + (o < 0 ? -1 : 1) * Math.abs(o) * 0.4 * 0.55 / (0.4 + 0.55 * Math.abs(o)); fdKick(); return true;
  }
  function fdUp(e, cancel) {
    var g = FD.g; if (!g || e.pointerId !== g.id) { return false; } if (g.tap) { FD.g = null; fdGo(FD.to, 0, 1); return true; } swAt = Date.now();
    var f = g.v[0], dt = e.timeStamp - f[0], v = !cancel && dt > 8 && dt < 220 ? -(e.clientY - f[1]) / dt * 1000 / fdH() : 0, to = FD.p + v * 0.499 > 0.5 ? 1 : 0; if (to !== FD.to) { buzz(6); } fdGo(to, v, Math.abs(v) > 0.6 ? 0.82 : 1); return true;
  }
  document.addEventListener('visibilitychange', function () { if (!document.hidden) { return; } FD.g = null; FD.go = null; FD.p = FD.to = 1; fdLook(); if (mode === 'home') { fdStart(); if (HA) { HA.g = null; fdToday(); } fdRest(); } });
