  /* ---------- 다음 버전 4: 동전 쌓기와 구간 축하 ----------
     저장하면 로고의 동전이 하나씩 떨어져 쌓여요. 목표가 있으면 동전 하나가 목표의 10%예요. 새 구간을 처음 넘은 날에는 마지막 동전이 조금 늦게 떨어지고 축하 글이 나와요.
     따로 뜨는 화면은 없어요. 누르면 한 번 통 튀어요. */
  function towerBox(date, vals) {
    var gl = goalNow(), net = recSum(vals, date).net, before = recList().filter(function (o) { return o.date < date; }), nets = before.map(function (o) { return { d: o.date, n: recSum(o.vals, o.date).net }; });
    var unit = gl ? gl / 10 : 0, on = gl ? Math.max(0, Math.min(10, Math.floor(net / unit))) : 3, all = gl ? 10 : 3, top = nets.reduce(function (m, o) { return Math.max(m, o.n); }, 0), fresh = !!gl && nets.length > 0 && on > Math.min(10, Math.floor(top / unit));
    var b = el('button', 'tow' + (fresh ? ' fresh' : '')); b.type = 'button'; b.id = 'tower'; var s = el('span', 'towS'); s.setAttribute('aria-hidden', 'true'); s.style.setProperty('--n', String(all));
    for (var j = 0; j < all; j++) { var c = el('i', j < on ? 'in' : ''); c.style.setProperty('--i', String(j)); c.style.setProperty('--x', [-2, 3, -1, 2, -3, 1, 3, -2, 2, 0][j] + 'px'); if (fresh && j === on - 1) { c.className = 'in new'; } s.appendChild(c); } b.appendChild(s);
    if (gl) {
      var t = el('span', 'towT'), a = '', z = '', at = on * unit;
      if (fresh) { var f0 = nets.filter(function (o) { return o.n >= at - unit; })[0], m = f0 ? monthsBetween(f0.d, date) : 0; a = on >= 10 ? '목표에 닿았어요' : vH(at) + '을 넘었어요'; z = f0 && m > 0 && on > 1 ? vH(at - unit) + '에서 ' + m + '달 만에' : ''; }
      else if (on >= 10) { a = '목표를 넘었어요'; z = '목표 ' + vH(gl); }
      else { a = '목표의 ' + Math.floor(net / gl * 100) + '%'; z = '다음 동전까지 ' + vH((on + 1) * unit - net); }
      t.appendChild(el('b', '', a)); if (z) { t.appendChild(el('span', '', z)); } b.appendChild(t); b.setAttribute('aria-label', a + (z ? ', ' + z : '') + '. 동전 하나는 목표의 10%');
    } else { b.setAttribute('aria-label', '동전 쌓기'); }
    if (fresh && !calm()) { setTimeout(function () { if (b.isConnected) { buzz([10, 60, 16]); } }, 900); }
    b.onclick = function () { s.classList.remove('hop'); void s.offsetWidth; s.classList.add('hop'); buzz(6); }; return b;
  }
