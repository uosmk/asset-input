  /* ---------- 다음 버전 3: 뜻이 있는 동전 ----------
     구성의 '동전': 동전 하나가 자산 하나, 넓이가 금액이에요. 날짜를 옮기면 그날 크기로 커지고 작아져요.
     누르면 그 자산 그래프로 가고, 잡아서 던질 수 있어요. 자리를 잡으면 멈추고, 손대기 전에는 저절로 움직이지 않아요. */
  var coins = null;
  function coinStage(p, W, H, T, i) {
    var most = 0; T.dates.forEach(function (_, k) { most = Math.max(most, T.cats.reduce(function (s, c) { return s + (c.values[k] > 0 ? c.values[k] : 0); }, 0)); });
    var tot = T.cats.reduce(function (s, c) { return s + (c.values[i] > 0 ? c.values[i] : 0); }, 0), names = (T.src || []).map(function (j) { return allA()[j]; }), keepOld = coins && coins.box.isConnected && coins.W === W && coins.H === H && !entering, again = !keepOld && coins && coins.box.isConnected && !entering; /* again: 폰을 돌리거나 창 크기가 바뀐 때. 다시 떨어뜨리지 않고 바로 자리를 잡아요 */
    if (!keepOld) { if (coins) { coins.stop(); } p.textContent = ''; coins = coinWorld(p, W, H); }
    var k = W * H * 0.46 / (most || 1);
    coins.set(T.cats.map(function (c, j) { var v = c.values[i] > 0 ? c.values[i] : 0; return { id: c.name, a: T.cats.length === names.length || j < T.cats.length - 1 ? names[j] : null, r: v ? Math.max(24, Math.min(Math.min(W, H) * 0.42, Math.sqrt(v * k / Math.PI))) : 0, pc: tot ? Math.round(v / tot * 100) : 0, v: v }; }), again);
  }
  function coinWorld(p, W, H) {
    var box = el('div', 'coins'), B = [], raf = 0, last = 0, held = null, still = 0, G = 2600; p.appendChild(box); box.setAttribute('role', 'group'); box.setAttribute('aria-label', '자산별 동전');
    var put = function (b) {
      var d = Math.round(b.r * 2), sq = Math.max(-0.12, Math.min(0.12, b.s)); if (d !== b.d) { b.d = d; b.el.style.setProperty('width', d + 'px'); b.el.style.setProperty('height', d + 'px'); b.el.classList.toggle('sm', d < 72); }
      b.el.style.setProperty('transform', 'translate(' + (b.x - b.r).toFixed(1) + 'px,' + (b.y - b.r).toFixed(1) + 'px) scale(' + (1 + sq).toFixed(3) + ',' + (1 - sq).toFixed(3) + ')' + (b === held ? ' scale(.97)' : ''));
    };
    var fit = function () { /* 벽과 서로 겹침 풀기 */
      for (var n = 0; n < 6; n++) {
        B.forEach(function (b) { if (b.x < b.r) { b.x = b.r; if (b.vx < 0) { b.vx *= -0.3; } } if (b.x > W - b.r) { b.x = W - b.r; if (b.vx > 0) { b.vx *= -0.3; } } if (b.y > H - b.r) { b.y = H - b.r; if (b.vy > 0) { if (b.vy > 260) { b.sv += b.vy / 260; } b.vy = b.vy > 90 ? b.vy * -0.28 : 0; } b.vx *= 0.985; } });
        for (var i = 0; i < B.length; i++) { for (var j = i + 1; j < B.length; j++) {
          var a = B[i], b = B[j], dx = b.x - a.x, dy = b.y - a.y, m = a.r + b.r + 2, q = Math.sqrt(dx * dx + dy * dy) || 0.01; if (q >= m) { continue; }
          var nx = dx / q, ny = dy / q, ma = a === held ? 0 : b === held ? 1 : b.r * b.r / (a.r * a.r + b.r * b.r), mb = 1 - ma, o = (m - q) * 0.8; if (a === held) { mb = 1; }
          a.x -= nx * o * ma; a.y -= ny * o * ma; b.x += nx * o * mb; b.y += ny * o * mb;
          var rv = (b.vx - a.vx) * nx + (b.vy - a.vy) * ny; if (rv < 0) { var im = -(1 + (rv < -120 ? 0.25 : 0)) * rv; a.vx -= im * nx * ma; a.vy -= im * ny * ma; b.vx += im * nx * mb; b.vy += im * ny * mb; }
        } }
      }
    };
    var step = function (h) {
      B.forEach(function (b) { b.r += (b.to - b.r) * Math.min(1, h * 9); b.sv += (-b.s * 420 - b.sv * 26) * h; b.s += b.sv * h; if (b === held) { return; } b.vy += G * h; b.vx *= 1 - 1.2 * h; b.vy *= 1 - 0.4 * h; b.x += b.vx * h; b.y += b.vy * h; });
      B = B.filter(function (b) { if (b.to === 0 && b.r < 3) { b.el.remove(); return false; } return true; }); fit();
    };
    var loop = function (t) {
      raf = 0; if (!box.isConnected) { return; } var dt = Math.min(0.034, last ? (t - last) / 1000 : 0.016); last = t; var old = B.map(function (b) { return [b.x, b.y, b.r]; });
      for (var n = 0; n < 3; n++) { step(dt / 3); } B.forEach(put);
      var mv = B.some(function (b, j) { return !old[j] || Math.abs(b.x - old[j][0]) + Math.abs(b.y - old[j][1]) + Math.abs(b.r - old[j][2]) > 0.25; }); still = mv || held ? 0 : still + 1;
      if (still < 12) { raf = requestAnimationFrame(loop); } else { B.forEach(function (b) { b.vx = b.vy = 0; b.s = b.sv = 0; put(b); }); last = 0; }
    };
    var wake = function (now) { still = 0; if (now === true || calm()) { for (var n = 0; n < 600; n++) { step(0.01); } B.forEach(function (b) { b.s = 0; put(b); }); return; } if (!raf) { last = 0; raf = requestAnimationFrame(loop); } };
    var pt = null;
    box.addEventListener('pointerdown', function (e) {
      e.stopPropagation(); if (!e.isPrimary || held) { return; } var n = e.target.closest ? e.target.closest('.coin') : null, b = B.filter(function (q) { return q.el === n; })[0]; if (!b) { return; }
      var r = box.getBoundingClientRect(); pt = { id: e.pointerId, x0: e.clientX, y0: e.clientY, ox: e.clientX - r.left - b.x, oy: e.clientY - r.top - b.y, on: false, l: [[e.timeStamp, e.clientX, e.clientY]] };
      held = b; b.vx = b.vy = 0; try { box.setPointerCapture(e.pointerId); } catch (z) {} put(b); if (!calm()) { wake(); }
    });
    box.addEventListener('pointermove', function (e) {
      if (!pt || e.pointerId !== pt.id) { return; } e.stopPropagation(); if (!pt.on && Math.abs(e.clientX - pt.x0) + Math.abs(e.clientY - pt.y0) < 10) { return; } pt.on = true;
      var r = box.getBoundingClientRect(); held.x = Math.max(held.r, Math.min(W - held.r, e.clientX - r.left - pt.ox)); held.y = Math.max(held.r, Math.min(H - held.r, e.clientY - r.top - pt.oy)); pt.l.push([e.timeStamp, e.clientX, e.clientY]); while (pt.l.length > 2 && e.timeStamp - pt.l[0][0] > 80) { pt.l.shift(); } if (calm()) { put(held); } else { wake(); }
    });
    var up = function (e) {
      if (!pt || e.pointerId !== pt.id) { return; } e.stopPropagation(); var s = pt, b = held, a = s.l[0], dt = e.timeStamp - a[0]; pt = null; held = null; put(b);
      if (e.type === 'pointerup' && !s.on) { coinOpen(b.a); return; }
      if (e.type === 'pointerup' && dt > 8) { var lim = function (v) { return Math.max(-1800, Math.min(1800, v)); }; b.vx = lim((e.clientX - a[1]) / dt * 1000); b.vy = lim((e.clientY - a[2]) / dt * 1000); } wake();
    };
    box.addEventListener('pointerup', up); box.addEventListener('pointercancel', up);
    box.addEventListener('click', function (e) { if (e.detail === 0) { var n = e.target.closest('.coin'), b = B.filter(function (q) { return q.el === n; })[0]; if (b) { coinOpen(b.a); } } }); /* 자판·화면 읽기로 누를 때 */
    return { box: box, W: W, H: H, stop: function () { cancelAnimationFrame(raf); raf = 0; }, all: function () { return B; },
      set: function (list, now) {
        var fresh = !B.length, x = 0;
        list.slice().sort(function (a, b) { return b.r - a.r; }).forEach(function (q, j) {
          var b = B.filter(function (z) { return z.id === q.id; })[0]; if (!b && !q.r) { return; }
          if (!b) { var n = el('button', 'coin'); n.type = 'button'; n.appendChild(q.a ? aIco(q.a.name) : el('span', 'coinN', '그 밖')); if (q.a) { n.appendChild(el('span', 'coinN', q.id.replace(/\(.*\)$/, ''))); } n.appendChild(el('span', 'coinP', '')); box.appendChild(n);
            x = W * [0.32, 0.72, 0.5, 0.2, 0.85, 0.4, 0.62, 0.1][j % 8]; b = { id: q.id, a: q.a, el: n, x: x, y: fresh ? -q.r - 30 - j * 46 : -q.r, vx: 0, vy: 0, r: q.r, to: q.r, s: 0, sv: 0, d: 0 }; B.push(b); }
          b.to = q.r; b.el.querySelector('.coinP').textContent = q.pc + '%'; b.el.setAttribute('aria-label', q.id + ' ' + vF(q.v) + vU() + ', ' + q.pc + '%. 누르면 이 자산 그래프');
        }); wake(now);
      } };
  }
  function coinOpen(a) { if (!a) { return; } buzz(8); oneA = a.name; view = 'trend'; selAt = -1; selA = -1; tipOn = false; animNext = true; draw(); $('whatK').focus(); }
