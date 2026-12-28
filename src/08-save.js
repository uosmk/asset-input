  /* 확인 화면: 모든 자산을 한눈에. 줄을 누르면 그 자산으로 가요 */
  function showReview() {
    stage = 'review'; typing = false; homeArmed = false; viaList = false;
    var r = totals(), box = $('rows'); box.textContent = '';
    var wrap = el('div', 'rv');
    if (!cur.recorded) { /* 화면 30: 한 줄 도구: 예상 금액 채우기 · 하나씩 넣기 */
      var tl = el('div', 'rvT'), au = steps.filter(function (x) { return autoV(x) !== null; });
      var bs = steps.filter(function (x) { return qtyCan(x) && !x.touched; })[0] || null; /* 비트코인도 넣어 둔 수량이 있으면 한 번에 */
      if (au.length || bs) {
        var ab = el('button', 'kb', au.length && bs ? '저절로 채우기' : bs ? '비트코인 시세로' : '매달 넣는 돈 채우기'); ab.type = 'button'; ab.id = 'autoAll'; if (au.length && bs) { ab.setAttribute('aria-label', '매달 넣는 돈과 비트코인 시세로 채우기'); }
        ab.onclick = function () {
          if (busy) { return; } steps.forEach(fillAuto); buzz(8); if (!bs) { showReview(); return; }
          ab.disabled = true; ab.textContent = '시세 받는 중'; btcPrice().then(function (ok) { if (mode !== 'edit' || steps.indexOf(bs) < 0) { return; } if (ok) { qtyPut(bs); } if (stage === 'review') { showReview(); if (!ok) { say(btc.err, 'warn'); } } });
        }; tl.appendChild(ab);
      }
      if (edited) { var nb = el('button', 'kb', '처음부터'); nb.type = 'button'; nb.id = 'draftNo'; nb.onclick = function () { if (busy) { return; } if (!nb.dataset.armed) { nb.dataset.armed = '1'; nb.textContent = '한 번 더 누르면 비워요'; return; } var i0 = optIndex(cur.date); edited = false; delete cur.memoNew; DRAFT.drop(cur.date); FLOW.drop(cur.date); steps = []; cur = null; buzz(8); say(''); wantReview = true; openDate(i0, null); }; tl.appendChild(nb); }
      var ob = el('button', 'tbk', '하나씩'); ob.type = 'button'; ob.id = 'toStep'; ob.setAttribute('aria-label', '하나씩 넘기며 넣기'); ob.onclick = function () { if (busy) { return; } prefSet('asset.inMode', 'step'); buzz(6); showStep(firstIdx()); }; tl.appendChild(ob);
      wrap.appendChild(tl);
    }
    matRows(wrap); var some = steps.some(function (x) { return x.seen || (x.touched && !x.auto); }); /* 넣기 시작한 뒤에만 남은 지난 값을 가려요 */
    /* 평소엔 안내 상자 없이: 바뀐 줄은 왼쪽 막대와 변화 금액이 알려 줘요(화면 22.7) */
    steps.forEach(function (s, j) {
      var f = jumpOf(s), diff = (s.v === null || s.prev === null) ? null : s.v - s.prev;
      /* B4 지난 기록 고치기: 저장해 둔 값과 다르면 '이전 → 새'로. 변화 금액도 저장한 값 기준 */
      var mod = cur.recorded && s.v !== s.saved && !(s.saved === null && s.opt && s.v === null);
      if (mod && s.saved !== null && s.v !== null) { diff = s.v - s.saved; }
      var b = el('button', 'rr' + (s.v === null ? (s.opt ? ' skip' : ' empty') : f ? ' flag' : mod ? ' chg mod' : diff ? ' chg' : ''));
      b.type = 'button'; b.onclick = function () { ledPick(j); };
      var nm = el('span', 'n', ''), sd = soonDays(s.a); nm.appendChild(aIco(s.a.name));
      if (sd >= 0) { var dt = el('span', 'soon'); dt.setAttribute('aria-hidden', 'true'); nm.appendChild(dt); } /* A4: 입력 화면과 같은 점 */
      nm.appendChild(document.createTextNode(nmOf(s.a.name))); b.appendChild(nm);
      b.appendChild(el('span', 'v', s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v)));
      var idle = !cur.recorded && s.v !== null && s.v === s.prev && !s.touched, sub = s.v === null ? '' : f ? f : mod ? '이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved)) : idle && s.same >= 2 ? (s.same + 1) + '번째 같음' : some && untold(s) ? '안 고침' : '';
      b.appendChild(el('span', 's', sub));
      b.appendChild(el('span', 'c ' + (diff ? cls(diff * s.g) : ''), diff === null || diff === 0 ? '' : sshort(diff))); /* 홈화면과 같은 짧은 표기. 정확한 금액은 눌러서 봐요 */
      if (!cur.recorded && !s.touched && !diff && s.v !== null) { b.classList.add('asis'); if (sub && !f) { b.classList.add('idl'); } } /* 아직 안 건드린 지난번 값은 옅게 */
      b.setAttribute('aria-label', s.a.name + (sd >= 0 ? (sd === 0 ? ', 오늘 끝나요' : ', ' + sd + '일 뒤 끝나요') : '') + ' ' + (s.v === null ? (s.opt ? '비워 둠' : '비어 있음') : fmt(s.v) + '원') + (mod ? ', 이전 ' + (s.saved === null ? '빈칸' : fmt(s.saved) + '원') + '에서 바꿈' : diff ? ', 지난번보다 ' + signed(diff) : '') + (f ? ', ' + f : idle && sub ? ', ' + sub : '') + '. 누르면 고쳐요');
      wrap.appendChild(b);
    });
    /* A3: 맨 아래 메모 한 줄 */
    var mt = memoNow(), mb = el('button', 'rr memo' + (memoChanged() ? ' chg mod' : '')); mb.type = 'button'; mb.id = 'memoRow'; mb.onclick = openMemo;
    mb.appendChild(el('span', 'n', '메모')); mb.appendChild(el('span', 'v' + (mt ? '' : ' ph'), mt || '한 줄 남기기'));
    mb.setAttribute('aria-label', mt ? '메모 ' + mt + '. 누르면 고쳐요' : '메모 없음. 누르면 한 줄 남겨요');
    wrap.appendChild(mb);
    box.appendChild(wrap); fitNames(box);
    var btns = $('btns'); btns.textContent = '';
    var row = el('div', 'pair nav');
    row.appendChild(icoBack(goPrev, listMode() ? '홈화면으로' : '마지막 자산으로')); /* 22.8.13: 이전은 작은 화살표 */
    row.appendChild(navBtn('', 'save', 'save', onSave));
    btns.appendChild(row);
    ledReview(); paintReview();
    syncGuard(); fitList(); preRead();
  }
  /* 지난 값 그대로인데 확인한 적도 없는 자산(한 번도 안 열었고, 원래 잘 안 바뀌는 자산도 아님) */
  function untold(s) { return !cur.recorded && s.v !== null && s.sheet === null && s.v === s.prev && !s.touched && !s.seen && s.same < 2; }
  function paintReview() {
    if (stage !== 'review') { return; }
    var r = totals(); paintBal(r);
    var b = $('save');
    b.textContent = saveLabel(); ledSave(b); b.disabled = busy; $('prevBtn').disabled = busy || (listMode() && !canHome());
    b.classList.toggle('warn', (confirmArmed || earlyArmed) && !busy);
    b.classList.toggle('dim', !busy && r.missing > 0);
  }
  function repaint() { if (stage === 'step') { paintStep(); } else if (stage === 'review') { paintReview(); } }

  function onSave() {
    if (busy || !cur || !steps.length || qtyHold()) { return; }
    if (D.paused) { say(PAUSED, 'warn'); return; }
    var r = totals();
    if (r.missing) {
      var j = 0; steps.some(function (s, k) { if (s.v === null && !s.opt) { j = k; return true; } return false; });
      if (stage === 'review') { viaList = true; } showStep(j);
      say('비어 있는 자산 ' + r.missing + '개', 'warn'); return;
    }
    /* 화면 22: 저장한 날(지난 기록 포함)을 열고 아무것도 안 바꿨으면 시트에 다시 쓰지 않아요 */
    /* 확정된 날(지난 날짜·앱으로 저장한 날)만 막아요. 시트에 손으로 다 적어 둔 날짜 전 줄은 그대로 저장해도 '앱 저장'으로 확정돼요 */
    var settled = !!cur.old || cur.fixed === true || (cur.fixed === undefined && cur.recorded);
    if (cur.recorded && settled && !steps.some(function (s) { return s.v !== s.saved; }) && !memoChanged()) { if (FLOW.held(cur.date)) { FLOW.free(cur.date); edited = false; DRAFT.drop(cur.date); showHome(cur.date); say('넣은 돈을 고쳤어요'); return; } say('바꾼 값이 없어요', 'warn'); return; }
    if (askMore()) { return; }
    if (offArmed) { stash(); return; }
    if (!guards() && oldD(SAVE_MS)) { refresh(); } /* 화면 39: 받은 지 오래됐으면 저장하기 전에 새로 읽어요 */
    if (D.__cache && !flushPend()) { return; } /* 화면 28: 쥐고 있던 서버 값으로 다시 맞춘 뒤 확인을 부탁해요 */
    if (D.__cache && whenFresh({ kind: 'save', snap: saveSnap() })) { say(SAVE_WAIT); return; } /* 화면 28: 받자마자 이어서 저장 */
    if (D.__cache) { /* B1: 서버 값을 못 받은 채(지난번 값으로) 넣었을 때는 바로 쓰지 않고 맡겨요. 올릴 때 시트와 비교해요 */
      if (Q.can()) { stash(); return; }
      say('서버 값을 못 받았어요', 'bad'); retryBtn(); return;
    } /* 인터넷이 안 돼서 한 번 실패한 뒤: 이 폰에 맡겨요 */
    var ahead = settled ? 0 : daysBetween(D.today, cur.date);
    /* 기록일이 한참 남았거나 크게 바뀐 자산이 있으면, 이유를 한 줄로 모아 한 번만 더 물어요(두 번 묻지 않게) */
    var early = ahead > 3, why = [];
    if (cur.over) { why.push(cur.over.map(dshort).join(', ') + ' 건너뜀'); } /* 거른 달은 빈 줄을 남기지 않고, 다음에 적을 줄에 이 날짜로 적어요 */
    r.flags = r.flags.filter(function (f) { return f.s.okV === undefined || f.s.okV !== f.s.v; }); /* 넣을 때 이미 확인한 값은 다시 묻지 않아요 */
    if (!cur.recorded && !sameOk) { var un = steps.filter(untold).length; if (un && steps.some(function (x) { return x.touched && !x.auto; })) { why.push('안 고친 것 ' + un + '개'); } }
    matLeft().forEach(function (m) { why.push(nmOf(m.a.name) + ' 만기 돈 빠짐'); });
    if (!cur.recorded && !sameOk && !r.changed && !steps.some(function (x) { return x.touched; })) { why.push('지난번과 같음'); }
    if (r.flags.length) { why.push('크게 바뀜: ' + r.flags.map(function (f) { return f.s.a.name; }).join(', ')); }
    if ((early || why.length) && !confirmArmed && !earlyArmed) { /* 남은 날은 머리의 D-며칠에 이미 있어요 */
      if (r.flags.length) { confirmArmed = true; } else { earlyArmed = true; }
      repaint();
      say(why.join(' · '), 'warn'); return; /* 무엇을 누를지는 버튼 글자('그래도 저장')가 알려 줘요 */
    }
    var vals = {};
    steps.forEach(function (s) { vals[s.a.name] = rawV(s); });
    var entry = { date: cur.date, values: vals };
    if (memoChanged()) { entry.memo = cur.memoNew; } /* A3: 바꿨을 때만 보내요(빈 글자 = 메모 지우기) */
    entry.seen = seenOf(baseOf(cur), vals); /* 앱이 보고 있던 값: 그사이 시트에서 바뀌었으면 서버가 쓰지 않고 알려요 */
    matFlow(); var fw = FLOW.part(cur.date), was = FLOW.before(cur.date); if (fw) { entry.notes = fw; }
    var send = function () {
      busy = true; confirmArmed = false; earlyArmed = false; repaint(); say('');
      call({ action: 'save', entry: entry }).then(function (res) {
        busy = false;
        if (res.ok) { offArmed = false; if (!res.data || res.data.noted !== false) { FLOW.sent(fw, entry.date); } else { FLOW.free(entry.date); } saved(res.data, was); buzz(15); return; }
        if (res.code === 'changed') { sheetMoved(res); return; }
        if (res.error === 'network') { checkSaved(entry, res, send); return; }
        buzz([20, 60, 20]); repaint(); handleFail(res, send);
      });
    };
    withLogin(send);
  }

  function seenOf(base, vals) { var o = {}; Object.keys(vals).forEach(function (n) { if (has(base, n)) { o[n] = base[n]; } }); return o; }
  function changedText(res) {
    var l = (Array.isArray(res.info) ? res.info : []).map(function (x) { return nmOf(String(x.name)) + (typeof x.now === 'number' ? ' ' + fmt(x.now) : ' 빈칸'); });
    return '시트에서 바뀌었어요' + (l.length ? ': ' + l.slice(0, 3).join(', ') + (l.length > 3 ? ' 외' : '') : '');
  }
  function sheetMoved(res) { /* 앱을 보는 사이 시트가 바뀜: 새 값을 받아 보여 주고, 적은 값은 그대로 둔 채 다시 묻기 */
    busy = true; repaint(); buzz([20, 60, 20]);
    call({ action: 'load' }).then(function (r2) { busy = false; if (r2.ok) { applyData(r2.data); } else { repaint(); } say(changedText(res) + '. 한 번 보고 저장해 주세요', 'warn'); });
  }

  /* 화면 39: 저장을 보냈는데 답을 못 받았을 때. 시트에 적혔을 수도 있어서 다시 읽어 보고 말해요 */
  var netFails = 0;
  function savedIn(data, e) { /* 이 값이 시트에 이미 그대로 있는지(빈 값은 서버가 건드리지 않는 칸이라 세지 않아요) */
    if (!data || !Array.isArray(data.options)) { return false; }
    var o = data.options.filter(function (x) { return x && x.date === e.date; })[0]; if (!o || !o.recorded) { return false; }
    var names = data.assets.concat(Array.isArray(data.past) ? data.past : []).map(function (a) { return a.name; }), v = valsOf(o);
    if (!Object.keys(e.values).every(function (n) { var k = names.indexOf(n); return e.values[n] === null || (k >= 0 && num(v[k]) === e.values[n]); })) { return false; }
    return typeof e.memo !== 'string' || memoClean(e.memo) === memoClean(data.memos && has(data.memos, e.date) ? data.memos[e.date] : '');
  }
  function checkSaved(entry, was, again) {
    busy = true; repaint(); say('저장됐는지 확인하는 중');
    call({ action: 'load' }).then(function (res) {
      busy = false;
      if (!res.ok) {
        if (res.error !== 'network') { buzz([20, 60, 20]); repaint(); handleFail(res, again); return; }
        buzz([20, 60, 20]);
        if (Q.can()) { offArmed = true; repaint(); say(was.late || res.late ? '서버 답이 없어요' : '인터넷이 안 돼요', 'warn'); return; }
        repaint(); say(failText(was.late ? was : res) + (DRAFT.can() ? ' 넣던 값은 폰에 남아 있어요' : ''), 'bad'); return;
      }
      takeSess(res); var d = res.data, wasRec = !!(cur && cur.recorded);
      if (savedIn(d, entry)) { FLOW.free(entry.date);
        var o = d.options.filter(function (x) { return x.date === entry.date; })[0]; setD(d); var t = recSum(valsOf(o), o.date);
        saved({ date: o.date, values: o.values, pvals: o.pvals, total: t.tot, net: t.net, chg: o.prevNet === null || o.prevNet === undefined ? null : t.net - o.prevNet, mismatch: [], overwrote: wasRec, fixed: o.fixed, read: d, noUndo: true });
        buzz(15); return;
      }
      netFails++; buzz([20, 60, 20]);
      if (cur && curKey(D, cur.date) === curKey(d, cur.date) && swapUnder(d)) { if (netFails > 1 && Q.can()) { offArmed = true; } repaint(); say('저장되지 않았어요. 다시 눌러 주세요', 'warn'); return; }
      applyData(d); say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn');
    });
  }
  function baseOf(o) { var b = {}, cv = valsOf(o); allA().forEach(function (a, k) { b[a.name] = num(cv[k]); }); return b; }
  function stash() {
    if (!Q.can()) { offArmed = false; repaint(); say('로그인이 유지될 때만 폰에 맡길 수 있어요', 'bad'); return; }
    var vals = {}; steps.forEach(function (s) { vals[s.a.name] = rawV(s); }); matFlow(); FLOW.wait(cur.date);
    var e = { date: cur.date, values: vals, base: baseOf(cur), recorded: !!cur.recorded, at: Date.now() };
    if (memoChanged()) { e.memo = cur.memoNew; }
    busy = true; repaint();
    Q.add(e).then(function (n) {
      busy = false; offArmed = false; edited = false; DRAFT.drop(e.date); qtyKeep(); repaint(); buzz(12);
      say('폰에 맡겼어요');
    }, function (err) {
      busy = false; repaint();
      say(err && err.message === 'full' ? '맡긴 기록이 5개라 더 맡길 수 없어요. 인터넷이 되면 먼저 올려 주세요' : Q.count() ? '먼저 맡긴 기록을 읽지 못해 더 맡기지 못했어요. 넣던 값은 그대로 있어요' : '이 폰에 맡기지 못했어요. 이 브라우저가 기기 저장을 막았을 수 있어요', 'bad');
    });
  }
