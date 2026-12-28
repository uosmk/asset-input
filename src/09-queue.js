  /* 맡긴 기록 올리기: 불러오기가 끝난 뒤(잠금을 푼 상태) 먼저 물어봐요. 그사이 시트가 바뀐 날은 덮어쓰지 않아요 */
  var qOpen = false, qList = [], qBusy = false, qClrArmed = false, qState = {};
  function qConflict(e) {
    var i = -1; D.options.forEach(function (o, k) { if (o.date === e.date) { i = k; } });
    if (i < 0) { return '시트에 이 날짜 줄이 없어요'; }
    var o = D.options[i], now = baseOf(o), names = allA().map(function (a) { return a.name; }), ch = [];
    Object.keys(e.values).forEach(function (n) { if (names.indexOf(n) < 0 && ch.indexOf(n) < 0) { ch.push(n); } });
    names.forEach(function (n) { if ((has(e.base, n) ? e.base[n] : null) !== now[n]) { ch.push(n); } });
    if (!!o.recorded !== !!e.recorded && !ch.length) { ch.push('저장 여부'); }
    return ch.length ? '그사이 시트가 바뀌었어요: ' + ch.slice(0, 3).join(', ') + (ch.length > 3 ? ' 외' : '') : '';
  }
  function qCheck() {
    if (!Q.count()) { return; }
    if (!authReady()) { return; } /* 화면 39: 로그인이 확인된 뒤에만 읽고, 여기서 지우지는 않아요 */
    Q.list().then(function (l) {
      if (!l.length) { Q.none(); say('맡긴 기록이 이 폰에 남아 있지 않아요. 다시 넣어 주세요', 'warn'); return; } /* 브라우저가 저장 공간을 비운 경우 */
      if (!D || lockMode) { return; }
      var had = l.length; l = l.filter(function (e) { if (!savedIn(D, e)) { return true; } Q.drop(e.date); FLOW.free(e.date); return false; }); /* 화면 39: 답만 못 받고 이미 저장된 것 */
      if (l.length < had) { say('맡긴 기록 ' + (had - l.length) + '개는 이미 저장돼 있어요'); } if (!l.length) { return; }
      qList = l; qState = {}; l.forEach(function (e) { var w = qConflict(e); if (w) { qState[e.date] = { bad: true, text: w }; } }); openQ(); /* 바뀐 날은 열 때부터 알려요 */
    }, function () { say('맡긴 기록을 못 읽었어요. 앱을 다시 열어 주세요', 'bad'); });
  }
  window.addEventListener('online', function () { if (offArmed) { offArmed = false; repaint(); say('인터넷이 다시 돼요'); } if (Q.count() && D && !lockMode && !qOpen && mode !== 'load') { qCheck(); } }); /* 인터넷이 돌아오면 바로 물어요 */
  function qSay(t, kind) { var m = $('qMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openQ() {
    if (qOpen) { qPaint(); return; }
    qOpen = true; qBusy = false; qClrArmed = false; qSay('');
    closeMenu(); qPaint();
    $('qBox').classList.remove('hide'); $('app').setAttribute('aria-hidden', 'true');
    setTimeout(function () { var b = $('qBtns').querySelector('.save') || $('qBtns').firstChild; if (b) { b.focus(); } }, 30);
  }
  function closeQ() { if (!qOpen) { return; } qOpen = false; $('qBox').classList.add('hide'); $('app').removeAttribute('aria-hidden'); $('dateBtn').focus(); }
  /* 맡긴 기록에 무엇이 들었는지 한 줄로: 바로 앞 기록과 다른 자산(최대 2개)과 나머지 개수. 올리기 전에 알아볼 수 있게 */
  function qWhat(e) {
    var o = D && D.options ? D.options.filter(function (x) { return x.date === e.date; })[0] : null, p = o ? prevOf(o) : null;
    if (!p) { return ''; }
    var pv = valsOf(p), ch = [], same = 0;
    allA().forEach(function (a, k) {
      if (!has(e.values, a.name) || e.values[a.name] === null) { return; }
      var b = num(pv[k]);
      if (b !== null && e.values[a.name] !== b) { ch.push(a.name + ' ' + signed(e.values[a.name] - b)); } else { same++; }
    });
    if (!ch.length) { return '지난번과 같은 값'; }
    return ch.slice(0, 2).join(', ') + (ch.length > 2 ? ' 외 ' + (ch.length - 2) + '개' : '') + (same ? ' · 그대로 ' + same + '개' : '');
  }
  function qPaint() {
    var conf = qList.filter(function (e) { return qState[e.date] && qState[e.date].bad; }).length;
    $('qP').textContent = conf ? '덮어쓰지 않은 기록이 ' + conf + '개 있어요. 어떻게 할지 골라 주세요.' : '맡겨 둔 기록 ' + qList.length + '개를 올릴까요?';
    var ul = $('qL'); ul.textContent = '';
    qList.forEach(function (e) {
      var li = el('li', 'qI'), st = qState[e.date] || {};
      var n = Object.keys(e.values).filter(function (k) { return e.values[k] !== null; }).length;
      li.appendChild(el('span', 'qD', dlabel(e.date)));
      li.appendChild(el('span', 'qS' + (st.bad ? ' bad' : ''), st.text || (qWhat(e) || ('자산 ' + n + '개')) + (typeof e.memo === 'string' ? (e.memo ? ' · 메모 ‘' + e.memo + '’' : ' · 메모 지움') : '') + ' · ' + (e.recorded ? '덮어쓰기' : '새로 저장')));
      if (st.bad) {
        var row = el('div', 'qR');
        var again = el('button', 'ghost', '앱에서 다시 넣기'); again.type = 'button'; again.onclick = function () { qRedo(e); };
        var drop = el('button', 'ghost', '맡긴 값 버리기'); drop.type = 'button'; drop.onclick = function () { qDrop(e, drop); };
        row.appendChild(again); row.appendChild(drop); li.appendChild(row);
      }
      ul.appendChild(li);
    });
    var bx = $('qBtns'); bx.textContent = '';
    var pend = qList.filter(function (e) { return !(qState[e.date] && qState[e.date].bad); }).length;
    var later = el('button', 'ghost', '나중에'); later.type = 'button'; later.onclick = closeQ;
    var clr = el('button', 'ghost danger', qClrArmed ? '한 번 더 누르면 지워요' : '모두 지우기'); clr.type = 'button';
    clr.onclick = function () { if (!qClrArmed) { qClrArmed = true; qPaint(); return; } Q.wipe(); qList.forEach(function (x) { FLOW.drop(x.date); }); qList = []; closeQ(); say('맡긴 기록을 이 폰에서 지웠어요'); };
    var up = el('button', 'save', qBusy ? '올리는 중' : '올리기'); up.type = 'button'; up.disabled = qBusy || !pend; up.onclick = qUpload;
    var r = el('div', 'pair three'); r.appendChild(later); r.appendChild(clr); r.appendChild(up); bx.appendChild(r);
    later.disabled = qBusy; clr.disabled = qBusy;
  }
  function qUpload() {
    if (qBusy) { return; }
    qBusy = true; qClrArmed = false; qSay(''); qPaint();
    var todo = qList.filter(function (e) { return !(qState[e.date] && qState[e.date].bad); }), done = 0;
    var next = function () {
      var e = todo.shift();
      if (!e) {
        qBusy = false;
        qList = qList.filter(function (x) { return qState[x.date] && qState[x.date].bad; });
        if (!qList.length) { closeQ(); init(D); buzz(15); say('맡겨 둔 기록 ' + done + '개를 올렸어요'); return; }
        qPaint(); if (done) { qSay(done + '개는 올렸어요'); } return;
      }
      if (savedIn(D, e)) { done++; FLOW.free(e.date); Q.drop(e.date).then(next); return; }
      var why = qConflict(e);
      if (why) { qState[e.date] = { bad: true, text: why }; next(); return; }
      var en = { date: e.date, values: e.values, seen: seenOf(e.base, e.values) }; if (typeof e.memo === 'string') { en.memo = memoClean(e.memo); } if (has(D, 'wrote') && e.at) { en.wrote = new Date(e.at + 9 * 3600000).toISOString().slice(0, 10); } /* 폰에 맡겼을 때 적은 날 */ var fw = FLOW.part(e.date); if (fw) { en.notes = fw; }
      call({ action: 'save', entry: en }).then(function (res) {
        if (res.ok) {
          done++; if (!res.data || res.data.noted !== false) { FLOW.sent(fw, e.date); } else { FLOW.free(e.date); }
          var f = res.data && res.data.read; if (f && Array.isArray(f.options) && Array.isArray(f.assets)) { setD(f); }
          Q.drop(e.date).then(next); return;
        }
        if (res.code === 'changed') { qState[e.date] = { bad: true, text: changedText(res) }; next(); return; }
        qBusy = false; qList = qList.filter(function (x) { return x === e || todo.indexOf(x) >= 0 || (qState[x.date] && qState[x.date].bad); });
        if (AUTH_ERR.test(res.error)) { closeQ(); handleFail(res, function () { qCheck(); }); return; }
        qPaint(); qSay(res.error === 'network' ? '아직 인터넷이 안 돼요. 맡긴 기록은 그대로 있어요' : failText(res), 'bad');
      });
    };
    next();
  }
  function qRedo(e) { /* 맡긴 값을 들고 그 날짜를 열어요. 저장하면 맡긴 기록에서 빠져요 */
    var i = -1; D.options.forEach(function (o, k) { if (o.date === e.date) { i = k; } });
    if (i < 0) { qSay('시트에 그 날짜 줄이 없어서 열 수 없어요', 'bad'); return; }
    var carry = {}; allA().forEach(function (a) { if (has(e.values, a.name)) { carry[a.name] = e.values[a.name]; } });
    closeQ(); openDate(i, carry); if (typeof e.memo === 'string') { cur.memoNew = memoClean(e.memo); }
    say('맡긴 값이에요. 시트 값과 비교해 주세요', 'warn');
  }
  function qDrop(e, btn) {
    if (!btn.dataset.armed) { btn.dataset.armed = '1'; btn.textContent = '한 번 더 누르면 버려요'; return; }
    FLOW.drop(e.date); Q.drop(e.date).then(function () { qList = qList.filter(function (x) { return x !== e; }); delete qState[e.date]; if (!qList.length) { closeQ(); say('맡긴 값을 버렸어요'); return; } qPaint(); });
  }
  document.addEventListener('keydown', function (e) { if (qOpen && !qBusy && e.key === 'Escape') { closeQ(); } });

