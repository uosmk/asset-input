  /* ---------- 기록하는 화면 (화면 47) ----------
     열면 맨 위 자산부터 숫자판이 떠 있어요. 매달 넣는 돈과 비트코인 시세는 이미 채워져 있어요. '다음'은 늘 바로 아래 자산이고, 저절로 건너뛰지 않아요(화면 48).
     숫자 → 다음 → 숫자 → 다음 … → 저장. 저장은 언제든 눌러요. 넣던 값은 폰에 남아서 나갔다 와도 이어서 해요.
     LED  j 고치는 줄 · typed 숫자를 치기 시작했는지 · op '+'·'−'면 base에 ov를 더하거나 빼는 중 · ask 크게 바뀐 값이라 한 번 멈춘 상태 */
  var LED = null, ledAt = '';
  function ledOpen() {
    var l = gapList(), p = prevOf(cur); if (l.length) { FLOW.gap(p.date + '>' + cur.date, l.map(function (x) { return x.a.name; })); l.forEach(function (x) { x.exp = Math.max(0, x.prev + x.mon * x.g); x.still = false; }); }
    LED = null; steps.forEach(fillAuto); edited = false; showReview(); ledPrice(); ledFirst(); matSoon();
  }
  function ledNeed(s) { /* 아직 안 본 줄인지 */ return !cur.recorded && !s.opt && (s.v === null || !s.touched && !s.seen && s.sheet === null); }
  function ledNext(j) { return j + 1 < steps.length ? j + 1 : -1; } /* 바로 아래 줄 */
  function ledFirst() { var j = -1; if (ledAt) { steps.forEach(function (s, k) { if (s.a.name === ledAt) { j = k; } }); ledAt = ''; } if (j < 0 && !cur.recorded && !cur.old && !matList().length) { j = 0; if (steps.some(function (s) { return s.touched && !s.auto; })) { steps.some(function (s, k) { if (ledNeed(s)) { j = k; return true; } return false; }); } /* 적다가 다시 들어오면 멈춘 줄부터 */ } if (j >= 0) { ledPick(j, true); } }
  function ledPrice() { /* 비트코인 수량을 넣어 둔 폰: 시세가 오면 그 줄만 오늘 금액으로. 수량을 적는 중(qm)이면 손대지 않아요(화면 48: 전에는 수량 칸이 몰래 금액 칸으로 바뀌었어요) */
    var s = steps.filter(function (x) { return qtyCan(x) && (!x.touched || x.auto) && x.sheet === null; })[0], d0 = cur && cur.date; if (!s) { return; }
    btcPrice().then(function (ok) { if (!ok || mode !== 'edit' || !cur || cur.date !== d0 || steps.indexOf(s) < 0 || s.qm || s.touched && !s.auto || LED && steps[LED.j] === s && LED.typed) { return; } var e0 = edited; if (qtyPut(s)) { s.auto = true; edited = e0; if (stage === 'review') { ledPaint(steps.indexOf(s)); paintReview(); } } });
  }
  function ledRow(j) { return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j]; }
  function ledPick(j, quiet) {
    if (busy || !steps[j]) { return; } if (LED && LED.j === j) { ledShut(); return; } var up = !LED, s = steps[j], was = LED; LED = { j: j, typed: false, op: '', ov: null, ask: false }; if (was) { ledPaint(was.j); } if (!quiet) { buzz(6); }
    [].forEach.call($('rows').querySelectorAll('.rr.pick'), function (r) { r.classList.remove('pick'); }); var r = ledRow(j); if (r) { ledPaint(j); }
    var old = $('ledP'); if (old) { old.remove(); } var P = el('div', 'ledP'); P.id = 'ledP'; var bar = el('div', 'ledB'), pad = el('div', 'kp ledK');
    var chip = function (t, fn, id, say) { var b = el('button', 'kb', t); b.type = 'button'; b.id = id; if (say) { b.setAttribute('aria-label', say); } b.onclick = function () { buzz(6); fn(); }; bar.appendChild(b); };
    if (s.prev !== null) { chip('지난번 ' + short(s.prev), function () { ledPut(s.prev); ledGap(s, false); }, 'ledPrev', '지난번 금액 ' + fmt(s.prev) + '원 그대로'); }
    if (isBtc(s.a) && (s.exp !== null || qtyCan(s))) { chip('오늘 시세', function () { var q = qtyCan(s) ? qtyNow() : null; if (q === null && s.exp === null) { ledPrice(); return; } ledPut(q === null ? s.exp : q); }, 'ledExp'); }
    else if (s.mon > 0 && s.prev !== null) { chip((s.g < 0 ? '−' : '+') + short(s.mon), function () { ledPut(Math.max(0, s.prev + s.mon * s.g)); ledGap(s, true); }, 'ledExp', '매달 ' + kr(s.mon) + (s.g < 0 ? ' 갚음' : ' 넣음')); }
    if (isBtc(s.a) && !cur.recorded && !cur.old) { chip('수량', function () { ledShut(); editOne(j); if (stage === 'step' && !steps[j].qm) { qtyStart(steps[j]); paintStep(); } }, 'ledMore', '수량으로 적기'); } var x = el('button', 'kb ico'); x.type = 'button'; x.id = 'ledX'; x.setAttribute('aria-label', '숫자판 접기'); sv('path', { d: 'M4 6.2 8 10l4-3.8' }, sv('svg', { viewBox: '0 0 16 16', 'aria-hidden': 'true' }, x)); x.onclick = function () { buzz(6); ledShut(); }; bar.appendChild(x);
    ['1', '2', '3', 'del', '4', '5', '6', '+', '7', '8', '9', '-', 'man', '0', 'next'].forEach(function (q) {
      var b = el('button', 'pk' + (/^[0-9]$/.test(q) ? '' : ' fn') + (q === 'next' ? ' nx' : ''), q === 'man' ? '만' : q === 'del' ? '' : q === '-' ? '−' : q === 'next' ? '' : q); b.type = 'button'; b.dataset.q = q;
      if (q === 'del') { b.appendChild(delIcon()); b.setAttribute('aria-label', '하나 지우기'); } if (q === 'man') { b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); } if (q === '+' || q === '-') { b.setAttribute('aria-label', q === '+' ? '지금 금액에 더하기' : '지금 금액에서 빼기'); } if (q === 'next') { b.id = 'ledOk'; }
      b.onclick = function () { ledKey(q); }; pad.appendChild(b);
    });
    P.appendChild(bar); P.appendChild(pad); $('btns').insertBefore(P, $('btns').firstChild); $('app').classList.add('led'); ledKeys(); if (up && !quiet && !calm()) { P.classList.add('up'); setTimeout(function () { P.classList.remove('up'); }, 340); }
    fitList(); ledSee(r); ledTop();
  }
  function ledSee(r) { var b = $('rows').querySelector('.rv'); if (!r || !b || b.scrollHeight <= b.clientHeight + 1) { return; } b.scrollTo({ top: Math.max(0, r.offsetTop - b.offsetTop - (b.clientHeight - r.offsetHeight) / 2), behavior: calm() ? 'auto' : 'smooth' }); }
  function ledShut() { if (!LED) { return; } var j = LED.j; LED = null; $('app').classList.remove('led'); var p = $('ledP'); if (p) { p.remove(); } var r = ledRow(j); if (r) { r.classList.remove('pick'); } ledPaint(j); fitList(); }
  function ledKeys() { /* 다음 단추의 글자: 다음 · 확인(마지막) · 맞아요(크게 바뀐 값) */
    var b = $('ledOk'); if (!b || !LED) { return; } b.textContent = LED.ask ? '맞아요' : ledNext(LED.j) < 0 ? '확인' : '다음'; b.classList.toggle('warn', LED.ask); [].forEach.call($('ledP').querySelectorAll('[data-q="+"], [data-q="-"]'), function (x) { x.setAttribute('aria-pressed', x.dataset.q === LED.op ? 'true' : 'false'); x.disabled = steps[LED.j].v === null && !LED.op; });
  }
  function ledGap(s, on) { var p = prevOf(cur); if (!p || !(s.mon > 0) || monthsBetween(p.date, cur.date) > 0) { return; } var key = p.date + '>' + cur.date, n = (GP[key] || []).filter(function (x) { return x !== s.a.name; }); if (on) { n.push(s.a.name); } FLOW.gap(key, n); }
  function ledSet(s, v) { s.v = v; s.touched = true; s.auto = false; LED.ask = false; edited = true; confirmArmed = false; earlyArmed = false; ledPaint(LED.j); ledKeys(); paintReview(); ledTop(); }
  function ledPut(v) { var s = steps[LED.j]; mark(s); LED.typed = false; LED.op = ''; ledSet(s, v); }
  function ledTen(t, q) { /* 숫자 붙이기: 만은 네 자리, 지우기는 하나 */ if (q === 'del') { return t.slice(0, -1); } if (q === 'man') { return !t || t.length > 9 ? t : t + '0000'; } return t.length > 12 ? t : (t === '0' ? '' : t) + q; }
  function ledKey(q) {
    if (!LED || busy) { return; } var s = steps[LED.j]; if (q === 'next') { ledOk(); return; }
    if (q === '+' || q === '-') { if (LED.op === q) { s.v = LED.base; LED.op = ''; ledSet(s, s.v); return; } mark(s); if (LED.op) { s.v = LED.base; } LED.base = s.v; LED.op = q; LED.ov = ''; LED.typed = false; buzz(6); ledPaint(LED.j); ledKeys(); return; }
    if (LED.op) { LED.ov = ledTen(LED.ov, q); var r = LED.base + (LED.op === '+' ? 1 : -1) * Number(LED.ov || 0); if (r < 0) { LED.ov = LED.ov.slice(0, -1); buzz([12, 50, 12]); return; } ledSet(s, r); return; }
    var t = LED.typed && s.v !== null ? String(s.v) : ''; if (!LED.typed) { mark(s); if (q === 'del' && s.v !== null) { t = String(s.v); } } if (q === 'man' && !t) { return; } t = ledTen(t, q); LED.typed = true; ledSet(s, t === '' ? null : Number(t));
  }
  function ledOk() { /* 다음: 크게 바뀐 값이면 한 번 멈추고, 아니면 적을 줄로 */
    var j = LED.j, s = steps[j]; if (s.touched && !s.auto && s.v !== null && jumpOf(s) && s.okV !== s.v && !LED.ask) { LED.ask = true; buzz([20, 60, 20]); ledPaint(j); ledKeys(); return; } if (LED.ask) { s.okV = s.v; }
    s.seen = true; buzz(8); var n = ledNext(j); if (n < 0) { ledShut(); paintReview(); var b = $('save'); if (b) { b.focus({ preventScroll: true }); } return; } LED.ask = false; ledPick(n, true); paintReview();
  }
  function ledPaint(j) { /* 그 줄만 다시 */ var r = ledRow(j), s = steps[j]; if (!r || !s) { return; } ledFill(r, s, j); }
  function ledFill(b, s, j) {
    var on = LED && LED.j === j, f = jumpOf(s), diff = s.v === null || s.prev === null ? null : s.v - s.prev, mod = cur.recorded && s.v !== s.saved && !(s.saved === null && s.opt && s.v === null); if (mod && s.saved !== null && s.v !== null) { diff = s.v - s.saved; }
    var wait = ledNeed(s) && !on, sd = soonDays(s.a), op = on && LED.op; b.className = 'rr' + (on ? ' pick' : '') + (s.v === null ? (s.opt ? ' skip' : ' empty') : f ? ' flag' : mod ? ' mod' : '') + (wait ? ' wait' : '') + (on && LED.typed ? ' typing' : ''); b.textContent = '';
    var n = el('span', 'n', ''); n.appendChild(aIco(s.a.name)); if (sd >= 0) { var dt = el('span', 'soon'); dt.setAttribute('aria-hidden', 'true'); n.appendChild(dt); } n.appendChild(document.createTextNode(nmOf(s.a.name))); b.appendChild(n);
    b.appendChild(el('span', 'v', s.v === null ? (s.opt ? '비워 둠' : on ? '0' : '적기') : fmt(s.v))); var sub = op ? fmt(LED.base) + (op === '+' ? ' + ' : ' − ') + (LED.ov ? fmt(Number(LED.ov)) : '') : s.v === null ? '' : f && !(s.okV === s.v) ? f : mod ? '이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved)) : ''; b.appendChild(el('span', 's', sub));
    b.appendChild(el('span', 'c ' + (diff ? cls(diff * s.g) : ''), diff ? sshort(diff) : ''));
    b.setAttribute('aria-label', s.a.name + (sd >= 0 ? (sd === 0 ? ', 오늘 끝나요' : ', ' + sd + '일 뒤 끝나요') : '') + ' ' + (s.v === null ? (s.opt ? '비워 둠' : '비어 있음') : fmt(s.v) + '원') + (mod ? ', 이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved) + '원') + '에서 바꿈' : diff ? ', 지난번보다 ' + signed(diff) : '') + (f ? ', ' + f : wait ? ', 아직 안 적음' : '') + '. 누르면 고쳐요');
  }
  function ledTop() { /* 머리 오른쪽: 넣던 값이 있으면 처음부터 */ var b = $('draftNo'), on = stage === 'review' && !cur.recorded && steps.some(function (x) { return x.touched && !x.auto; }); if (!on) { if (b) { b.remove(); } return; } if (b) { return; }
    b = el('button', 'tbk', '처음부터'); b.type = 'button'; b.id = 'draftNo'; b.setAttribute('aria-label', '적던 값 지우고 처음부터'); b.onclick = function () { if (busy) { return; } if (!b.dataset.armed) { b.dataset.armed = '1'; b.textContent = '한 번 더'; return; } var i0 = optIndex(cur.date); edited = false; delete cur.memoNew; DRAFT.drop(cur.date); FLOW.drop(cur.date); steps = []; cur = null; buzz(8); say(''); openDate(i0, null); }; $('balW').appendChild(b);
  }
  function ledSave(b) { /* 저장 단추: 몇 개를 적었는지, 몇 개가 남았는지 */
    if (busy || confirmArmed || offArmed || cur.recorded || !b || !prevOf(cur)) { return; } var left = steps.filter(ledNeed).length; if (earlyArmed) { if (left) { b.appendChild(el('span', 'bN', left + '개 남음')); } return; } var n = steps.filter(function (s) { return s.v !== null && s.prev !== null && s.v !== s.prev; }).length; b.classList.toggle('soft', left > 0); b.appendChild(el('span', 'bN', left ? left + '개 남음' : n ? n + '개 바뀜' : '모두 그대로'));
  }
