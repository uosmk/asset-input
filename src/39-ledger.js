  /* ---------- 입력장 ---------- */
  var LED = null; /* 고치는 줄: j 자리, typed 숫자를 치기 시작했는지 */
  function ledHead(a, b) { var h = el('div', 'ledH'); h.appendChild(el('span', '', '')); h.appendChild(el('span', '', a)); h.appendChild(el('span', '', b)); return h; }
  /* 열자마자 매달 넣는 돈과 오늘 시세가 채워져 있고, 다른 것만 그 자리에서 고쳐 저장해요 */
  function ledOpen() {
    var l = gapList(), p = prevOf(cur); if (l.length) { FLOW.gap(p.date + '>' + cur.date, l.map(function (x) { return x.a.name; })); l.forEach(function (x) { x.exp = Math.max(0, x.prev + x.mon * x.g); x.still = false; }); }
    LED = null; steps.forEach(fillAuto); edited = false; showReview(); matSoon();
  }
  function pvOf(s) { return s.prev === null || s.v === s.prev ? '' : fmt(s.prev); } /* 바뀐 줄에만 지난번 금액. 그대로면 같은 숫자를 두 번 적지 않아요 */
  function ledRow(j) { return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j]; }
  function ledPick(j) {
    if (busy || !steps[j]) { return; } var s = steps[j]; if (LED && LED.j !== j) { ledPaint(); } LED = { j: j, typed: false }; guardLater(); buzz(6); [].forEach.call($('rows').querySelectorAll('.rr.pick'), function (r) { r.classList.remove('pick'); }); ledRow(j).classList.add('pick');
    var box = $('btns'), up = !$('app').classList.contains('led'), bar = el('div', 'ledB'), pad = el('div', 'kp ledK'), chip = function (t, fn, id) { var b = el('button', 'kb', t); b.type = 'button'; if (id) { b.id = id; } b.onclick = function () { buzz(6); fn(); }; bar.appendChild(b); return b; }; box.textContent = '';
    if (s.prev !== null) { chip('그대로', function () { ledPut(s.prev); ledGap(s, false); }, 'ledPrev'); }
    if (isBtc(s.a) && s.exp !== null) { chip('오늘 시세', function () { ledPut(s.exp); }, 'ledExp'); } else if (s.mon > 0 && s.prev !== null) { chip((s.g < 0 ? '' : '+') + kr(s.mon).replace(/ ?원$/, '') + (s.g < 0 ? ' 갚음' : ''), function () { ledPut(Math.max(0, s.prev + s.mon * s.g)); ledGap(s, true); }, 'ledExp'); }
    chip('자세히', function () { LED = null; editOne(j); }, 'ledMore'); /* 더하기·빼기, 수량, 넣은 돈 적기는 여기 */
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'man', '0', 'del'].forEach(function (q) { var b = el('button', 'pk' + (q === 'man' || q === 'del' ? ' fn' : ''), q === 'man' ? '만' : q === 'del' ? '' : q); b.type = 'button'; if (q === 'del') { b.appendChild(delIcon()); b.setAttribute('aria-label', '하나 지우기'); } if (q === 'man') { b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); } b.onclick = function () { ledKey(q); }; pad.appendChild(b); });
    var ok = navBtn('확인', 'save', 'ledOk', function () { buzz(8); LED = null; showReview(); }); box.appendChild(bar); box.appendChild(pad); box.appendChild(ok); $('app').classList.add('led'); if (up && !calm()) { box.classList.remove('up'); void box.offsetWidth; box.classList.add('up'); setTimeout(function () { box.classList.remove('up'); }, 340); } var r = ledRow(j); if (r && r.scrollIntoView) { try { r.scrollIntoView({ block: 'nearest' }); } catch (x) {} }
  }
  function ledGap(s, on) { var p = prevOf(cur); if (!p || !(s.mon > 0) || monthsBetween(p.date, cur.date) > 0) { return; } var key = p.date + '>' + cur.date, n = (GP[key] || []).filter(function (x) { return x !== s.a.name; }); if (on) { n.push(s.a.name); } FLOW.gap(key, n); }
  function ledPut(v) { var s = steps[LED.j]; mark(s); s.v = v; s.touched = true; s.auto = false; LED.typed = false; edited = true; confirmArmed = false; earlyArmed = false; ledPaint(); }
  function ledKey(q) {
    var s = steps[LED.j], t = LED.typed && s.v ? String(s.v) : ''; if (!LED.typed) { mark(s); } if (q === 'del') { t = (LED.typed ? t : String(s.v === null ? '' : s.v)).slice(0, -1); } else if (q === 'man') { if (!t || t.length > 9) { return; } t += '0000'; } else { if (t.length > 12) { return; } t += q; }
    s.v = t === '' ? null : Number(t); s.touched = true; s.auto = false; LED.typed = true; edited = true; confirmArmed = false; earlyArmed = false; ledPaint();
  }
  function ledPaint() { /* 고친 줄만 */
    var s = steps[LED.j], r = ledRow(LED.j), d = s.v === null || s.prev === null ? 0 : s.v - s.prev; if (!r) { return; } r.classList.remove('asis', 'idl', 'empty'); r.querySelector(':scope > .v').textContent = s.v === null ? '비어 있어요' : fmt(s.v); r.querySelector(':scope > .s').textContent = jumpOf(s) || ''; var c = r.querySelector(':scope > .c'); c.className = 'c ' + (d ? cls(d * s.g) : ''); c.textContent = d ? sshort(d) : ''; r.querySelector(':scope > .pvC').textContent = pvOf(s); paintBal(totals());
  }
  function ledSave(b) { /* 저장 버튼 아래 줄: 그대로 두는 자산이 몇 개인지 저장 전에 알려요 */
    if (b) { b.classList.remove('two'); } if (busy || confirmArmed || earlyArmed || cur.recorded || !b) { return; } var n = 0, m = 0, x = 0; steps.forEach(function (s) { if (s.v === null) { x++; } else if (s.v === s.prev) { m++; } else { n++; } }); if (x || !prevOf(cur)) { return; }
    b.textContent = ''; b.classList.add('two'); b.appendChild(el('span', 'b1', saveLabel())); b.appendChild(el('span', 'b2', n ? n + '개 바뀜' : '모두 그대로'));
  }
  function ledReview() { $('app').classList.remove('led'); LED = null; $('hTop').hidden = true; [].forEach.call($('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)'), function (r, j) { var s = steps[j]; r.insertBefore(el('span', 'pvC', pvOf(s)), r.querySelector(':scope > .v')); }); var p = prevOf(cur), t = $('rows').querySelector('.rvT'), h = ledHead(p ? '지난번' : '', '이번'), w = $('rows').querySelector('.rv'); w.classList.toggle('nop', !p || ($('app').clientWidth || 360) < 350); if (!p) { [].forEach.call(w.querySelectorAll('.rr.empty > .v'), function (v) { v.textContent = '적기'; }); w.classList.add('first'); } if (t) { t.parentNode.replaceChild(h, t); h.replaceChild(t, h.firstChild); } else { w.insertBefore(h, w.firstChild); } fitNames(w); }
