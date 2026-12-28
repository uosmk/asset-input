  /* ---------- 날짜 고르기 (화면 22~): 위에 해 탭, 아래 3칸 날짜판. 저장한 날짜를 누르면 그 기록을 고쳐요 ---------- */
  var dsOpen = false, dsThen = null, dsYear = '';
  function dsBase() { var h = mode === 'home' ? homeList()[homeK] : null; return h ? h.date : cur ? cur.date : ''; } /* 화면 30: 지금 보는 날짜(홈화면이면 보던 기록) */
  function dsYears() { var ys = []; D.options.forEach(function (o) { var y = o.date.slice(0, 4); if (ys.indexOf(y) < 0) { ys.push(y); } }); return ys; }
  function dsTag(o) { var g = daysBetween(D.today, o.date); return o.recorded ? '' : g > 0 ? 'D-' + g : g === 0 ? '오늘' : '빠짐'; }
  /* 15 빠진 기록: 날짜가 지났는데 아직 저장 안 한 날 */
  function missed() { return D && D.options ? D.options.filter(function (o) { return !o.recorded && o.date < D.today; }) : []; }

  function paintYears(focusIt) {
    var ys = dsYears(), box = $('dateYears'); box.textContent = '';
    box.classList.toggle('hide', ys.length < 2);
    $('dateList').setAttribute('role', ys.length < 2 ? 'group' : 'tabpanel');
    ys.forEach(function (y, j) {
      var b = el('button', '', y + '년'); b.type = 'button'; b.setAttribute('role', 'tab'); b.setAttribute('aria-controls', 'dateList'); b.dataset.y = y;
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
    var list = $('dateList'); list.textContent = '';
    list.setAttribute('aria-label', dsYear + '년 기록 날짜');
    D.options.forEach(function (o, i) {
      if (o.date.slice(0, 4) !== dsYear) { return; }
      var p = parts(o.date), now = o.date === dsBase(), t = dsTag(o);
      var late = !o.recorded && o.date < D.today;
      var b = el('button', 'dc' + (o.recorded ? ' done' : late ? ' todo miss' : ' todo') + (now ? ' on' : '')); b.type = 'button';
      b.appendChild(el('span', 'd1', p.m + '월 ' + p.d + '일'));
      if (t) { b.appendChild(el('span', 'tag' + (o.recorded ? ' done' : late ? ' miss' : ''), t)); }
      b.setAttribute('aria-label', p.y + '년 ' + dlabel(o.date) + ', ' + (t || '저장함') + (now ? ', 지금 보는 날짜' : ''));
      if (now) { b.setAttribute('aria-current', 'date'); }
      b.onclick = function () { pickDate(i); };
      list.appendChild(b);
    });
  }
  function openDates() {
    if (!D || !D.options || !D.options.length || busy || dsOpen) { return; }
    dsOpen = true;
    var ys = dsYears();
    dsYear = dsBase() ? dsBase().slice(0, 4) : ys[ys.length - 1];
    if (ys.indexOf(dsYear) < 0) { dsYear = ys[ys.length - 1]; }
    paintYears(false); paintDates();
    $('datesMsg').className = 'msg'; $('datesMsg').textContent = edited ? '저장 안 한 날을 고르면 넣던 값도 옮겨요' : '';
    $('dates').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    try { history.pushState({ ds: 1 }, ''); } catch (x) {}
    var list = $('dateList'), on = list.querySelector('.on') || list.firstChild; if (on) { on.focus(); }
  }
  function hideDates() { if (!dsOpen) { return; } dsOpen = false; $('dates').classList.add('hide'); $('app').removeAttribute('aria-hidden'); }
  function closeDates(then) { /* 뒤로 가기 기록을 먼저 지우고(popstate) 그다음 할 일을 해요 */
    if (!dsOpen) { if (then) { then(); } return; }
    var st = history.state;
    if (st && st.ds) { dsThen = then || null; try { history.back(); return; } catch (x) {} }
    hideDates(); if (then) { then(); }
  }
  function touchedMap() { var o = {}; steps.forEach(function (s) { if (s.touched) { o[s.a.name] = rawV(s); } }); return o; }
  function pickDate(i) {
    /* 넣던 값은 아직 저장 안 한 날짜로만 옮겨요. 저장한 날(지난 기록)로는 옮기지 않아서, 이번 달 값이 옛 기록을 덮지 않아요 */
    if (mode === 'home') { var hd = D.options[i]; closeDates(function () { if (hd.recorded) { showHome(hd.date); } else { openDate(i, null); } $('dateBtn').focus(); }); return; }
    var carry = edited && !D.options[i].recorded ? touchedMap() : null;
    closeDates(function () { if (cur && D.options[i].date === cur.date) { $('dateBtn').focus(); return; } if (carry && cur) { var od = cur.date, om = cur.memoNew; edited = false; cur = null; DRAFT.drop(od); FLOW.drop(od, true); openDate(i, carry); if (typeof om === 'string') { cur.memoNew = om; if (stage === 'review') { showReview(); } } $('dateBtn').focus(); return; } openDate(i, null); $('dateBtn').focus(); });
  }
  $('dateBtn').onclick = openDates;
  $('datesClose').onclick = function () { closeDates(function () { $('dateBtn').focus(); }); };
  $('dates').addEventListener('click', function (e) { if (e.target === $('dates')) { closeDates(null); } });
  document.addEventListener('keydown', function (e) { if (dsOpen && e.key === 'Escape') { e.preventDefault(); closeDates(function () { $('dateBtn').focus(); }); } });

  /* ---------- 폰 뒤로 가기 = 이전 (화면 21~) ----------
     자산 단계 2번째부터·확인 화면에서는 기록을 하나({st:1}) 쌓아 두고, 뒤로 가기가 오면 '이전'을 해요. */
  function needGuard() { return (!chartsOpen && !mgOpen && !lockMode && (menuOpen || !!popKind)) || (mode === 'edit' && ((stage === 'step' && (viaList || prevIdx(at) >= 0 || canHome())) || (stage === 'review' && (!listMode() || canHome())))) || /* 화면 25: 첫 자산에서 뒤로 가기 = 홈화면 */ (mode === 'done' && stage === 'done' && !!lastSave); }
  var lateT = 0;
  function guardLater() { clearTimeout(lateT); lateT = setTimeout(syncGuard, 0); } /* 메뉴를 닫고 바로 다른 창을 여는 일이 많아서 한 박자 뒤에 한 번만 맞춰요 */
  function syncGuard() {
    var need = needGuard();
    if (need && !guard) { try { history.pushState({ st: 1 }, ''); guard = true; } catch (x) {} }
    else if (!need && guard) { guard = false; try { if (history.state && history.state.st) { guardSkip++; history.back(); } } catch (x) {} }
  }
  window.addEventListener('popstate', function () {
    var st = history.state || {};
    if (dsOpen || dsThen) { var f = dsThen; dsThen = null; hideDates(); if (f) { f(); } return; }
    if (chartsOpen && (popKind || goalOpen) && !st.charts) { if (goalOpen) { closeGoal(); } else { popClose(); } try { history.pushState({ charts: 1 }, ''); } catch (x) {} chartKeep = true; return; } /* 화면 31: 그래프 위 작은 창만 닫아요 */
    if (guardSkip > 0) { guardSkip--; if (guard && !st.st) { guard = false; syncGuard(); } return; }
    if (st.st && !guard && !needGuard() && !chartsOpen && !mgOpen) { guardSkip++; try { history.back(); } catch (x) {} return; } /* 남은 빈 칸은 건너뛰어요 */
    if (st.st || st.charts || st.mg || st.ds) { return; }
    if (!guard) { return; }
    guard = false;
    if (lockMode || busy || chartsOpen || mgOpen) { syncGuard(); return; }
    if (popKind) { popClose(); syncGuard(); return; }
    if (qOpen) { closeQ(); syncGuard(); return; }
    if (menuOpen) { if (menuP === 'set') { menuPage('main', 'mSet'); } else { closeMenu(); } syncGuard(); return; }
    goPrev();
    syncGuard();
  });
  /* 컴퓨터 자판: 숫자·지우기·Enter(다음)·좌우 화살표 */
  document.addEventListener('keydown', function (e) {
    if (lockMode || menuOpen || chartsOpen || mgOpen || dsOpen || popKind || qOpen || stale || mode !== 'edit' || busy) { return; }
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) { return; }
    if (e.ctrlKey || e.metaKey || e.altKey) { return; }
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

