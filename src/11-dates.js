  /* ---------- 날짜 고르기: 위에 해, 아래는 그해 기록이 한 줄씩(그날 금액과 바뀐 돈). 홈·기록·통계가 같은 창을 써요 ---------- */
  var dsOpen = false, dsYear = '';
  function dsBase() { if (chartsOpen && ST.T) { return ST.T.dates[stPos(ST.T).i]; } var h = mode === 'home' ? homeList()[homeK] : null; return h ? h.date : cur ? cur.date : ''; } /* 화면 30: 지금 보는 날짜(홈화면이면 보던 기록) */
  function dsYears() { var ys = []; D.options.forEach(function (o) { var y = o.date.slice(0, 4); if (chartsOpen && !o.recorded) { return; } if (ys.indexOf(y) < 0) { ys.push(y); } }); return ys; }
  function dsTag(o) { var g = daysBetween(D.today, o.date); return o.recorded ? '' : g > 0 ? 'D-' + g : g === 0 ? '오늘' : '빠짐'; }
  /* 15 빠진 기록: 날짜가 지났는데 아직 저장 안 한 날 */
  function missed() { return D && D.options ? D.options.filter(function (o) { return !o.recorded && o.date < D.today; }) : []; }

  function paintYears(focusIt) {
    var ys = dsYears(), box = $('dateYears'); box.textContent = '';
    box.classList.toggle('hide', ys.length < 2);
    $('dateList').setAttribute('role', ys.length < 2 ? 'group' : 'tabpanel');
    ys.forEach(function (y, j) {
      var b = el('button', '', y); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'dateList'); b.dataset.y = y;
      var on = y === dsYear; b.setAttribute('aria-selected', on ? 'true' : 'false'); b.tabIndex = on ? 0 : -1;
      b.onclick = function () { dsYear = y; paintYears(true); paintDates(); };
      b.onkeydown = function (e) {
        var to = e.key === 'ArrowRight' ? j + 1 : e.key === 'ArrowLeft' ? j - 1 : e.key === 'Home' ? 0 : e.key === 'End' ? ys.length - 1 : -2;
        if (to === -2) { return; } e.preventDefault(); to = Math.max(0, Math.min(ys.length - 1, to)); dsYear = ys[to]; paintYears(true); paintDates();
      };
      box.appendChild(b);
    });
    if (focusIt) { var f = box.querySelector('[aria-selected="true"]'); if (f) { f.focus(); } }
  }
  function paintDates() {
    var list = $('dateList'), rl = recList(), sums = {}, was = null; list.textContent = ''; rl.forEach(function (o) { var v = sumBy(o.vals, o.date); sums[o.date] = [v, was === null ? null : v - was]; was = v; });
    list.setAttribute('aria-label', dsYear + '년 기록 날짜');
    var pick = function (y) { return D.options.map(function (o, i) { return { o: o, i: i }; }).filter(function (x) { return x.o.date.slice(0, 4) === y && (!chartsOpen || x.o.recorded); }).reverse(); }, L = pick(dsYear), py = String(Number(dsYear) - 1), more = L.length < 4 ? pick(py).slice(0, 6) : [];
    L.concat(more).forEach(function (x, j) { if (more.length && j === L.length) { var h = el('p', 'dyr', py); h.setAttribute('aria-hidden', 'true'); list.appendChild(h); } /* 해가 막 바뀌어 몇 줄 없으면 지난해 것도 조금 */
      var o = x.o, now = o.date === dsBase(), t = dsTag(o), late = !o.recorded && o.date < D.today, q = sums[o.date];
      var b = el('button', 'dc' + (o.recorded ? ' done' : late ? ' todo miss' : ' todo') + (now ? ' on' : '')); b.type = 'button'; b.appendChild(el('span', 'd1', dshort(o.date)));
      b.appendChild(el('span', 'dl ' + (q && q[1] && !hid() ? cls(q[1]) : ''), q && q[1] ? vSH(q[1]) : '')); b.appendChild(el('b', 'am', o.recorded ? (q ? vF(q[0]) : '') : t || '적기'));
      b.setAttribute('aria-label', o.date.slice(0, 4) + '년 ' + dlabel(o.date) + ', ' + (o.recorded ? (q ? vF(q[0]) : '저장함') : t) + (now ? ', 지금 보는 날짜' : '')); if (now) { b.setAttribute('aria-current', 'date'); }
      b.onclick = function () { pickDate(x.i); }; list.appendChild(b);
    });
  }
  function openStDates() { if (ST.T) { openDates(); } }
  function openDates() {
    if (!D || !D.options || !D.options.length || busy || dsOpen) { return; }
    dsOpen = true;
    var ys = dsYears();
    dsYear = dsBase() ? dsBase().slice(0, 4) : ys[ys.length - 1];
    if (ys.indexOf(dsYear) < 0) { dsYear = ys[ys.length - 1]; }
    paintYears(false); paintDates();
    $('datesMsg').className = 'msg'; $('datesMsg').textContent = edited && !chartsOpen ? '저장 안 한 날을 고르면 넣던 값도 옮겨요' : '';
    unshut('dates'); (chartsOpen ? $('charts') : $('app')).setAttribute('aria-hidden', 'true');
    guardLater();
    var list = $('dateList'), on = list.querySelector('.on') || list.firstChild; if (on) { on.focus(); }
  }
  function hideDates() { if (!dsOpen) { return; } dsOpen = false; guardLater(); shut('dates'); (chartsOpen ? $('charts') : $('app')).removeAttribute('aria-hidden'); }
  function closeDates(then) { hideDates(); if (then) { then(); } }
  function touchedMap() { var o = {}; steps.forEach(function (s) { if (s.touched) { o[s.a.name] = rawV(s); } }); return o; }
  function pickDate(i) {
    if (chartsOpen) { var sd = D.options[i].date; closeDates(function () { ST.d = sd; ST.fd = ''; if (ST.r !== 'all' && (ST.T.t[ST.T.see[0]] > ms(sd) || ST.r === 'own' && ST.T.t[ST.T.see[ST.T.see.length - 1]] < ms(sd))) { ST.r = 'all'; } if (stFut()) { ST.r = 'all'; } buzz(6); draw('r'); $('whatK').focus(); }); return; }
    /* 넣던 값은 아직 저장 안 한 날짜로만 옮겨요. 저장한 날(지난 기록)로는 옮기지 않아서, 이번 달 값이 옛 기록을 덮지 않아요 */
    if (mode === 'home') { var hd = D.options[i]; closeDates(function () { if (hd.recorded) { showHome(hd.date); } else { openDate(i, null); } $('dateBtn').focus(); }); return; }
    var carry = edited && !D.options[i].recorded ? touchedMap() : null;
    closeDates(function () { if (cur && D.options[i].date === cur.date) { $('dateBtn').focus(); return; } if (carry && cur) { var od = cur.date, om = cur.memoNew; edited = false; cur = null; DRAFT.drop(od); FLOW.drop(od, true); openDate(i, carry); if (typeof om === 'string') { cur.memoNew = om; if (stage === 'review') { showReview(); } } $('dateBtn').focus(); return; } openDate(i, null); $('dateBtn').focus(); });
  }
  $('dateBtn').onclick = openDates;
  $('datesClose').onclick = function () { closeDates(function () { (chartsOpen ? $('whatK') : $('dateBtn')).focus(); }); };
  $('dates').addEventListener('click', function (e) { if (e.target === $('dates')) { closeDates(null); } });
  document.addEventListener('keydown', function (e) { if (dsOpen && e.key === 'Escape') { e.preventDefault(); e.stopImmediatePropagation(); closeDates(function () { (chartsOpen ? $('whatK') : $('dateBtn')).focus(); }); } });

  /* 컴퓨터 자판: 숫자·지우기·Enter(다음)·좌우 화살표 */
  document.addEventListener('keydown', function (e) {
    if (lockMode || menuOpen || chartsOpen || mgOpen || dsOpen || popKind || qOpen || stale || mode !== 'edit' || busy) { return; }
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) { return; }
    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
    if (stage === 'review' && LED) { var lk = /^[0-9]$/.test(e.key) ? e.key : { Backspace: 'del', '+': '+', '-': '-' }[e.key] || ''; if (e.key === 'Enter' && !(t && t.tagName === 'BUTTON' && t.id !== 'save')) { lk = 'next'; } if (lk) { e.preventDefault(); ledKey(lk); return; } }
    if (stage === 'step') {
      if (/^[0-9]$/.test(e.key)) { e.preventDefault(); kpDigit(e.key); return; }
      if (e.key === '.' && steps[at] && steps[at].qm) { e.preventDefault(); kpMan(); return; }
      if (e.key === 'Backspace') { e.preventDefault(); kpDel(); return; }
      if (e.key === 'Enter' && !(t && t.tagName === 'BUTTON' && t !== document.body)) { e.preventDefault(); goNext(); return; }
    }
    if ((stage === 'step' || stage === 'review') && (e.key === 'ArrowRight' || e.key === 'ArrowLeft')) {
      e.preventDefault(); if (e.key === 'ArrowRight') { if (stage === 'step') { goNext(); } } else { goPrev(); }
    }
  });

