  /* 서버 17: 앱 줄 전에 끝난 자산(past)도 지난 기록을 고칠 때 단계로 나와요. 값은 values 뒤에 pvals로 이어 붙여요 */
  function allA() { return D.assets.concat(Array.isArray(D.past) ? D.past : []); }
  /* 22.9(사용자 "이름 임의로 바꾸지 말고, 시트에 있는 이름 그대로"): 화면에 보이는 이름은 시트 11행에 적힌 그대로(label).
     끝난 자산은 시트가 붙인 ' (종료)'까지 보여요. 맞춰 보기·저장에는 지금처럼 name을 써요. 예전 서버(label 없음)면 name */
  /* 긴 이름은 '…'로 자르지 않고 글씨를 조금씩 줄여 한 줄에 다 보이게(12px까지). 그래도 넘치면 그때만 '…' */
  function fitNames(root) {
    Array.prototype.forEach.call(root.querySelectorAll('.anN, .rr .n, .two .rowB .n'), function (n) {
      if (!n.style) { return; }
      n.style.removeProperty('font-size');
      var fs = parseFloat(getComputedStyle(n).fontSize) || 0, k = 0;
      while (fs > 12 && n.scrollWidth > n.clientWidth + 1 && k++ < 12) { fs -= 1; n.style.setProperty('font-size', fs + 'px'); }
    });
  }
  function nmOf(n) {
    var a = D ? allA().filter(function (x) { return x.name === n; })[0] : null;
    return a && typeof a.label === 'string' && a.label.trim() !== '' ? a.label : n;
  }
  function valsOf(o) { return o && Array.isArray(o.values) ? o.values.concat(Array.isArray(o.pvals) ? o.pvals : []) : []; }
  /* 지난번 값: 서버 16은 날짜마다 바로 앞 기록(prev)을 보내요. 예전 서버면 마지막 기록으로 */
  function prevOf(o) {
    var p = o && o.prev;
    if (p && typeof p.date === 'string' && YMD.test(p.date) && Array.isArray(p.values)) { return p; }
    if (!o.recorded && D.last && Array.isArray(D.last.values)) { return D.last; }
    return null;
  }
  function paintDday() { /* 날짜 옆 작은 글: 지난 기록·덮어쓰기·며칠 남음(화면 28: 새 값의 '오늘'로 다시 그릴 때도 써요) */
    var dd = $('dday'), d = cur.date;
    if (cur.old) { dd.textContent = '고치기'; dd.className = 'dday edit'; }
    else if (cur.recorded) { dd.textContent = '고치기'; dd.className = 'dday edit'; }
    else { var g = daysBetween(D.today, d); dd.textContent = g > 0 ? 'D-' + g : g === 0 ? '' : (-g) + '일 지남'; dd.className = g < 0 ? 'dday late' : 'dday'; } /* 오늘이면 날짜만, 지났을 때만 붉게 */
  }
  /* 화면 30: 최근 세 번(지난번 포함) 금액이 똑같은 자산은 '다음'에서 건너뛰고 확인 목록에서 한 번에 봐요. 막대나 목록을 누르면 언제든 열려요 */
  function skipOn() { return pref('asset.skip', 'on') === 'on'; }
  function sameRun(k, pv, d) { /* 지난번까지 몇 번 이어서 같은 금액이었는지 */
    if (pv === null) { return 0; }
    var h = recOps().filter(function (o) { return o.date < d; }), n = 0;
    for (var i = h.length - 1; i >= 0 && num(valsOf(h[i])[k]) === pv; i--) { n++; } return n;
  }
  function skips(x) { return !!x && x.still && !x.touched && x.v === x.prev && skipOn(); }
  function nextIdx(i) { for (var j = i + 1; j < steps.length; j++) { if (!skips(steps[j])) { return j; } } return -1; }
  function prevIdx(i) { for (var j = i - 1; j >= 0; j--) { if (!skips(steps[j])) { return j; } } return -1; }
  function firstIdx() { var j = nextIdx(-1); return j < 0 ? 0 : j; }
  /* 화면 30 되돌리기: 값이 바뀌기 바로 앞 모습을 자산마다 쌓아 둬요(최대 20번) */
  function mark(s) { if (s.v === null) { return; } var h = s.hist, l = h[h.length - 1]; if (l && l.v === s.v) { return; } h.push({ v: s.v, t: s.touched }); if (h.length > 20) { h.shift(); } }
  function undoStep() {
    var s = steps[at]; if (stage !== 'step' || busy || !s || !s.hist.length) { return; }
    opEnd(s); qtyEnd(s); var h = s.hist.pop(); while (h && h.v === s.v && s.hist.length) { h = s.hist.pop(); }
    s.v = h.v; s.touched = h.t; s.hi = null; s.low = ''; typing = false; s.okV = undefined; confirmArmed = false; earlyArmed = false; matCheck(s);
    edited = steps.some(function (x) { return x.touched; }) || memoChanged();
    buzz(6); clearWarn(); paintStep();
  }
  var viaList = false, stepIn = false, sameOk = false; /* stepIn: 기록장에서 '하나씩'으로 들어옴(맨 앞의 이전 = 기록장) */ /* viaList: 목록에서 한 자산만 고치는 중(다음 = 목록으로). sameOk: '모두 같아요'를 이미 확인함 */
  function listMode() { return pref('asset.inMode', 'step') === 'list' || !!(cur && cur.recorded); } /* 저장한 날을 고칠 땐 늘 목록부터 */
  function openDate(i, carry) { var was = mode === 'home' ? 'F' : mode === 'edit' && cur && D.options[i] && cur.date !== D.options[i].date ? (D.options[i].date > cur.date ? 'F' : 'B') : ''; openDate1(i, carry); if (was) { swapIn(was); } }
  function openDate1(i, carry) {
    if (carry && cur && D.options[i] && cur.date !== D.options[i].date) { DRAFT.flush(); }
    var dr = null; if (!carry) { DRAFT.flush(); dr = D.options[i] ? draftOf(D.options[i].date) : null; if (dr) { carry = dr.v; cur = null; } } /* 화면 39: 넣던 값이 있으면 이어서 */
    if (!(carry && cur && mode === 'edit' && D.options[i] && D.options[i].date === cur.date)) { matReset(); steps = []; }
    var olds = steps; if (mode === 'edit' && cur && D.options[i] && cur.date !== D.options[i].date) { FLOW.leave(cur.date, edited); } viaList = false; stepIn = false; sameOk = false;
    cur = D.options[i]; at = 0; typing = false; confirmArmed = false; earlyArmed = false; offArmed = false; fillBack = null; mode = 'edit'; edited = false; homeArmed = false;
    if (cur) { delete cur.memoNew; } /* A3: 고치던 메모는 날짜를 다시 열면 버려요(저장한 메모가 기준) */
    var d = cur.date, prev = prevOf(cur), pvs = valsOf(prev), cvs = valsOf(cur);
    steps = [];
    allA().forEach(function (a, k) {
      if (!active(a, d)) { return; } /* 그 날짜에 없는 자산은 단계를 만들지 않아요 */
      var pv = prev ? num(pvs[k]) : null;
      var sv0 = cur.recorded ? num(cvs[k]) : null;
      var exp = null;
      var mon = monAt(a, d); if (!cur.recorded && mon > 0 && prev && pv !== null) { var m = paidM(a, prev.date, d); if (m > 0) { exp = pv + mon * m; if (isDebt(a) && exp > 0) { exp = 0; } } }
      var lv = liveDay(); if (exp === null && !cur.recorded && !cur.old && lv && lv.k === k && d >= D.last.date) { exp = lv.vals[k]; }
      /* 지난 기록(old)에서 원래 비어 있던 칸은 비워 둬도 돼요(서버 17이 그 칸은 건드리지 않아요) */
      var opt = !!cur.old && cur.recorded && sv0 === null;
      /* 아직 저장 안 한 날짜라도 시트에 손으로 적어 둔 값이 있으면 그 값부터 보여 줘요(서버 17이 그 줄 값을 보내요) */
      var sh = !cur.recorded ? num(cvs[k]) : null;
      /* 빚은 시트에 음수로 있지만, 넣는 동안은 '남은 빚'의 크기로 다뤄요(s.g = -1). 시트와 주고받는 곳에서만 rawV로 부호를 붙여요 */
      var g = isDebt(a) ? -1 : 1, mag = function (v) { return v === null ? null : v * g || 0; }, run0 = cur.recorded ? 0 : sameRun(k, pv, d); pv = mag(pv); sv0 = mag(sv0); sh = mag(sh); exp = mag(exp);
      var s = { k: k, a: a, g: g, prev: pv, prevDate: prev ? prev.date : '', saved: sv0, sheet: sh, exp: exp, opt: opt, v: cur.recorded ? (sv0 !== null || opt ? sv0 : pv) : (sh !== null ? sh : pv), touched: false, hi: null, low: '', hist: [], still: false, mon: mon, same: run0, seen: false };
      s.still = !cur.recorded && sh === null && exp === null && soonDays(a) < 0 && s.same >= 3;
      if (carry && has(carry, a.name) && (carry[a.name] === null || num(carry[a.name]) !== null)) { s.v = mag(carry[a.name]); s.touched = true; edited = true; }
      olds.forEach(function (o) { if (o.a.name === a.name && o.mv && o.mv.v === s.v) { s.mv = o.mv; s.hist = o.hist; s.okV = o.okV; } });
      steps.push(s);
    });
    steps = ordSort(steps, function (x) { return x.a.name; }); /* A2: 이 폰에서 정한 입력 순서 */
    setTitle(dnear(d), true); /* 화면 22: 날짜가 하나뿐이어도 날짜판을 열 수 있어요(어떤 날짜가 있는지 보이게) */
    paintDday();
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn');
    if (!steps.length) { stage = ''; $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', '이 날짜에 넣을 자산이 없어요')); $('btns').textContent = ''; syncGuard(); return; }
    if (dr) { /* 메모·만기 장부·보던 자산까지 그대로 */
      if (typeof dr.memo === 'string') { cur.memoNew = memoClean(dr.memo); } edited = true;
      Object.keys(dr.mat || {}).forEach(function (n) { matDone[n] = dr.mat[n]; }); matMemo = dr.mm || '';
      steps.forEach(function (x) { var z = dr.mv && has(dr.mv, x.a.name) ? dr.mv[x.a.name] : null; if (z && z.m && z.m.v === x.v) { x.mv = z.m; x.hist = z.h || []; x.okV = z.o; } });
      wantReview = false; showReview();
      if (dr.rec !== !!cur.recorded || canon(dr.base) !== canon(baseOf(cur))) { say('그사이 시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn'); }
      matSoon(); return;
    }
    if (!cur.recorded && !cur.old) { wantReview = false; ledOpen(); return; }
    if (wantReview || listMode()) { wantReview = false; showReview(); } else { showStep(firstIdx()); }
    gapSoon();
  }
  function rawV(s) { return s.v === null ? null : s.v * s.g || 0; } /* 시트에 적히는 값(빚은 음수) */
  function totals() {
    var r = { tot: 0, net: 0, missing: 0, changed: 0, flags: [] }, d = cur.date;
    steps.forEach(function (s) {
      if (s.v === null) { if (!s.opt) { r.missing++; } return; }
      r.tot += rawV(s); r.net += selfPart(s.a, rawV(s), d);
      if (s.prev !== null && s.v !== s.prev) { r.changed++; }
      var j = jumpOf(s); if (j) { r.flags.push({ s: s, text: j }); }
    });
    return r;
  }
  /* 화면 39 한 달이 안 되는 기록(12월 16일 → 1월 1일): 달로 세면 0이라, 그사이 매달 넣는 돈을 넣었는지 한 번 물어요.
     답(자산 이름만)은 넣은 돈 장부에 두고, 예상 금액과 '넣은 돈·시세' 풀이에 함께 써요. 달 수가 1 이상이면 묻지 않아요 */
  function paidM(a, prevDate, date) { return paidTimes(a, prevDate, date, GP[prevDate + '>' + date]); }
  function gapList() {
    var p = cur && !cur.recorded && !cur.old ? prevOf(cur) : null; if (!p || !YMD.test(p.date || '') || p.date.slice(0, 7) === cur.date.slice(0, 7) || p.date >= cur.date || monthsBetween(p.date, cur.date) > 0) { return []; }
    return steps.filter(function (x) { return x.mon > 0 && x.prev !== null && x.sheet === null && !x.touched && !(x.a.start && x.a.start > p.date); });
  }
  function gapSoon() {
    if (!gapList().length) { matSoon(); return; }
    var d0 = cur.date;
    setTimeout(function () { if (mode === 'edit' && cur && cur.date === d0 && !popKind && !mgOpen && !chartsOpen && !lockMode && !dsOpen && !qOpen && !menuOpen && !busy && gapList().length) { openGap(); } }, 420);
  }
  function openGap() {
    var l = gapList(), p = prevOf(cur), key = p.date + '>' + cur.date, on = {}; l.forEach(function (x) { on[x.a.name] = true; });
    popOpen('gap', '그사이 넣은 돈', function (body, btns) {
      body.appendChild(el('p', 'popP', dshort(p.date) + ' 뒤에 넣은 것만 켜 주세요'));
      l.forEach(function (x) {
        var b = el('button', 'mi gapI on', ''); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', 'true');
        b.appendChild(aIco(x.a.name)); b.appendChild(el('span', 'mt', nmOf(x.a.name))); b.appendChild(el('span', 'gapV', (x.g < 0 ? '' : '+') + kr(x.mon) + (x.g < 0 ? ' 갚음' : ''))); var w = el('span', 'sw'); w.setAttribute('aria-hidden', 'true'); b.appendChild(w);
        b.onclick = function () { on[x.a.name] = !on[x.a.name]; b.classList.toggle('on', on[x.a.name]); b.setAttribute('aria-checked', on[x.a.name] ? 'true' : 'false'); yes.disabled = !l.some(function (z) { return on[z.a.name]; }); buzz(6); };
        body.appendChild(b);
      });
      var done = function (names) {
        FLOW.gap(key, names); popClose(true);
        l.forEach(function (x) { if (names.indexOf(x.a.name) < 0) { return; } x.exp = Math.max(0, x.prev + x.mon * x.g); x.still = false; fillAuto(x); });
        if (stage === 'step') { showStep(at); } else if (stage === 'review') { showReview(); } matSoon();
      };
      var no = popBtn('안 넣었어요', 'ghost', function () { done([]); }), yes = popBtn('더하기', 'save', function () { buzz(12); done(l.map(function (x) { return x.a.name; }).filter(function (n) { return on[n]; })); });
      no.id = 'gapNo'; yes.id = 'gapYes';
      var row = el('div', 'pair'); row.appendChild(no); row.appendChild(yes); btns.appendChild(row);
    });
  }
  function paintBal(r) {
    DRAFT.soon(); /* 화면 39: 값이 바뀔 때마다 지나는 곳 */
    var chg = (cur.prevNet === null || cur.prevNet === undefined) ? null : r.net - cur.prevNet;
    var pt = cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null);
    showBal(r.net, r.tot, chg, (pt === null || pt === undefined) ? null : r.tot - pt);
  }
  function saveLabel() {
    if (busy) { return '저장하는 중'; }
    if (confirmArmed) { return '맞아요, 저장'; }
    if (earlyArmed) { return '그래도 저장'; } /* 22.9.3: 360 폭에서 두 줄로 꺾여서 짧게 */
    if (offArmed) { return '폰에 맡기기'; }
    return cur.recorded ? '덮어쓰기' : '저장';
  }
  function navBtn(text, cls, id, fn) { var b = el('button', cls, text); b.type = 'button'; b.id = id; b.onclick = fn; return b; }

  function pvText(s) {
    /* 지난번 날짜는 모든 자산이 같아서 빼고, 이 자산만 다른 날짜일 때만 붙여요 */
    return s.prev === null ? (s.g < 0 ? '남은 빚을 그대로 적어요' : cur.recorded ? '' : '지난 기록 없음') : (s.g < 0 ? '지난번 남은 빚 ' : '지난번 ') + fmt(s.prev) + (s.prevDate && prevOf(cur) && s.prevDate !== prevOf(cur).date ? ' · ' + dshort(s.prevDate) : '');
  }
  /* 한 자산 단계 */
  function showStep(i) {
    stage = 'step'; at = Math.max(0, Math.min(i, steps.length - 1)); typing = false; homeArmed = false;
    var s = steps[at]; s.seen = true; s.hi = null; s.low = ''; opEnd(s); steps.forEach(qtyEnd); /* A8: 다른 단계로 가면 수량 넣기는 끝나요(수량은 앱이 떠 있는 동안만 기억하고 저장하지 않아요) */
    var box = $('rows'); box.textContent = '';
    var wrap = el('div', 'stp');
    var prog = el('div', 'prog'); prog.id = 'prog'; prog.setAttribute('role', 'group'); prog.setAttribute('aria-label', '자산 단계');
    steps.forEach(function (x, j) {
      var b = el('button', 'sg'); b.type = 'button'; b.dataset.i = String(j);
      b.onclick = function () { goTo(j); };
      prog.appendChild(b);
    });
    var lb = el('button', 'tbk', '목록'); lb.type = 'button'; lb.id = 'toList'; lb.setAttribute('aria-label', '목록, 골라 넣기'); lb.onclick = function () { if (busy || qtyHold()) { return; } if (!viaList) { prefSet('asset.inMode', 'list'); } buzz(6); showReview(); }; if (!viaList) { prog.appendChild(lb); } /* 화면 30 */
    prog.appendChild(el('span', 'pc sr', (at + 1) + '/' + steps.length)); /* 몇 번째인지는 막대가 보여 줘서 글자는 화면 읽기용으로만 */
    wrap.appendChild(prog);
    var card = el('div', 'card'); card.id = 'card';
    var an = el('div', 'an'), sd = soonDays(s.a);
    if (sd >= 0) { var dot = el('span', 'soon'); dot.setAttribute('aria-hidden', 'true'); an.appendChild(dot); } /* A4: 만기·끝나는 날 30일 전부터 붉은 점 */
    an.appendChild(aIco(s.a.name)); an.appendChild(el('span', 'anN', nmOf(s.a.name))); /* 22.8.16 자산 아이콘 */
    if (sd >= 0) { var st = el('span', 'soonT', sd === 0 ? '오늘 만기' : '만기 D-' + sd); st.setAttribute('aria-label', sd === 0 ? '오늘 끝나요' : sd + '일 뒤 끝나요'); an.appendChild(st); }
    card.appendChild(an);
    var pv = el(s.prev === null ? 'div' : 'button', 'pv'); pv.id = 'pv'; /* 22.8.13 사용자 '버튼 수 줄이기': '지난번 값' 칩 대신 이 줄을 누르면 지난번 값으로 */
    if (s.prev !== null || isBtc(s.a)) { if (s.prev === null) { pv = el('button', 'pv'); pv.id = 'pv'; } pv.type = 'button'; pv.onclick = function () { var x = steps[at]; if (x.qm) { qtyPrice(x, true); return; } if (x.prev !== null && x.v !== x.prev) { setV(x.prev, true); buzz(6); } }; }
    pv.textContent = pvText(s);
    card.appendChild(pv);
    var big = el('div', 'big'); big.id = 'big'; big.setAttribute('aria-live', 'polite');
    big.appendChild(el('b', '', '')); big.appendChild(el('span', 'u', '원'));
    card.appendChild(big);
    var ub = el('button', 'undo'); ub.type = 'button'; ub.id = 'undoV'; ub.setAttribute('aria-label', '방금 바꾼 금액 되돌리기'); ub.onclick = undoStep;
    var us = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }, ub); sv('path', { d: 'M8 5 4 9l4 4' }, us); sv('path', { d: 'M4.5 9H14a5.5 5.5 0 0 1 0 11h-4' }, us);
    card.appendChild(ub); /* 화면 30 */
    var kr = el('div', 'kr'); kr.id = 'kr'; kr.setAttribute('aria-hidden', 'true'); card.appendChild(kr); /* A1: 넣은 숫자를 '312만 원'처럼 한글로 */
    var dl = el('div', 'dl'); dl.id = 'dl'; card.appendChild(dl);
    var wn = el('div', 'wn'); wn.id = 'wn'; card.appendChild(wn);
    wrap.appendChild(card);
    var ch = el('div', 'chips sc'); ch.id = 'chips'; wrap.appendChild(ch);
    wrap.appendChild(kpad());
    box.appendChild(wrap); fitNames(box);
    var btns = $('btns'); btns.textContent = '';
    var row = el('div', 'pair nav');
    row.appendChild(icoBack(goPrev, viaList || (stepIn && prevIdx(at) < 0) ? '기록장으로' : prevIdx(at) < 0 && canHome() ? '홈화면으로' : '이전 자산')); /* 22.8.13: '이전'은 작은 화살표로. 화면 25: 첫 자산에선 홈화면으로 */
    row.appendChild(navBtn(viaList || nextIdx(at) < 0 ? '확인' : '다음', 'save', 'nextBtn', goNext));
    btns.appendChild(row);
    paintStep();
    syncGuard();
    fitScreen(); if (!viaList && nextIdx(at) < 0) { preRead(); }
  }
  function paintStep() { paintStep0(); fitScreen(); } /* 22.8.8: 칸이 줄바꿈되면 높이가 바뀌어서 그릴 때마다 한 화면에 맞는지 다시 봐요 */
  function paintStep0() {
    if (stage !== 'step') { return; }
    var s = steps[at], r = totals();
    Array.prototype.forEach.call($('prog').querySelectorAll('.sg'), function (b, j) {
      var x = steps[j], f = jumpOf(x);
      b.className = 'sg' + (skips(x) ? ' still' : '') + (j === at ? ' on' : j < at ? ' past' : '') + (x.v === null ? (x.opt ? ' skip' : ' empty') : f ? ' flag' : (x.prev !== null && x.v !== x.prev) || (x.prev === null && x.touched) ? ' chg' : ' same');
      b.setAttribute('aria-label', (j + 1) + '번째 ' + x.a.name + (x.v === null ? (x.opt ? ', 비워 둠' : ', 비어 있음') : ', ' + fmt(x.v) + '원') + (skips(x) ? ', 늘 같아서 건너뛰어요' : '') + (j === at ? ', 지금 보는 자산' : ''));
      if (j === at) { b.setAttribute('aria-current', 'step'); } else { b.removeAttribute('aria-current'); }
    });
    var big = $('big');
    big.firstChild.textContent = s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v);
    big.className = 'big' + (s.v === null ? ' empty' : '') + (typing ? ' typing' : '');
    big.lastChild.textContent = '원';
    big.setAttribute('aria-label', s.a.name + ' ' + (s.v === null ? (s.opt ? '비워 둠' : '비어 있어요') : fmt(s.v) + '원, ' + kr(s.v)));
    $('kr').textContent = s.v === null ? '' : kr(s.v);
    if (s.qm) { paintQty(s, big); }
    $('card').classList.toggle('hasU', s.hist.length > 0 && !s.qm); $('undoV').classList.toggle('hide', !s.hist.length || !!s.qm);
    fitBig();
    var dl = $('dl'), diff = (s.v === null || s.prev === null) ? null : s.v - s.prev;
    if (s.qm) { dl.textContent = diff && qSats(s) ? signed(diff) : ''; dl.className = 'dl ' + (diff && qSats(s) ? cls(diff) : ''); } /* 색: 빚은 늘면 빨강 */
    else if (s.op) { dl.textContent = (s.base === s.prev ? '' : fmt(s.base) + ' ') + (s.op === '+' ? '+' : '−') + ' ' + (s.ov === null ? '얼마?' : fmt(s.ov)) + (s.under ? ' (0보다 작아질 수 없어요)' : ''); dl.className = 'dl' + (s.under ? ' warn' : ''); }
    else if (s.hi !== null) { dl.textContent = fmt(s.hi) + '만' + (s.low ? ' + ' + fmt(Number(s.low)) : ' 단위로 넣는 중'); dl.className = 'dl'; }
    else if (s.v === null && s.opt) { dl.textContent = ''; dl.className = 'dl'; }
    else if (s.v === null) { dl.textContent = ''; dl.className = 'dl warn'; }
    else if (diff === null) { dl.textContent = ''; dl.className = 'dl'; }
    else if (diff === 0) { dl.textContent = ''; dl.className = 'dl same'; } /* 같으면 위 '지난번' 숫자와 똑같아서 말하지 않아요 */
    else {
      dl.textContent = ''; dl.className = 'dl ' + cls(diff * s.g); dl.appendChild(el('span', 'dlV', signed(diff)));
      if (canFlow(s.a, s.prev, s.v) && s.prevDate) { /* 화면 41: 바뀐 돈 가운데 넣은 돈이 얼마인지 */
        var fw = flowSet(s.a.name, cur.date), fb = el('button', 'flB' + (fw !== null ? ' on' : ''), fw === null ? '넣은 돈' : (fw < 0 ? '뺀 돈 ' : '넣은 돈 ') + short(Math.abs(fw))); fb.type = 'button'; fb.id = 'flowB';
        fb.setAttribute('aria-label', fw === null ? '이 가운데 넣은 돈 적기' : (fw < 0 ? '뺀 돈 ' : '넣은 돈 ') + fmt(Math.abs(fw)) + '원. 누르면 고쳐요'); fb.onclick = function () { if (!busy) { openFlow(s.a, s.prev, s.v, cur.date, function () { if (stage === 'step') { paintStep(); } }); } }; dl.appendChild(fb);
      }
    }
    var j = jumpOf(s);
    $('wn').textContent = j && !typing && !s.op && !s.qm || (j && s.ask && s.okV === s.v) ? j : ''; /* 수량을 누르는 중(0.까지)에도 뜨지 않게 */
    /* 화면 30: 0을 하나 더 쳤을 때는 누르는 바로 그때 알려요(지난번의 5배 넘게) */
    var t10 = typing && !s.op && !s.qm && tenX(s) > 1;
    if (t10) { $('wn').textContent = j; if (!s.told) { s.told = true; buzz([12, 50, 12]); } } else if (!typing) { s.told = false; }
    $('card').classList.toggle('qm', !!s.qm); /* 경고는 누르는 중이 아니라 다 넣고 나서 알려요 */
    var ch = $('chips'), chK = at + '|' + (s.op || '') + '|' + (s.qm ? 1 : 0) + (qSat ? 1 : 0); ch.classList.toggle('now', ch.dataset.k !== undefined && ch.dataset.k !== chK); ch.dataset.k = chK; ch.textContent = '';
    var chip = function (t, v, aria) { var b = el('button', 'chip', t); b.type = 'button'; if (aria) { b.setAttribute('aria-label', aria); } b.onclick = function () { setV(v, true); }; ch.appendChild(b); return b; };
    if (s.prev !== null) { /* 22.10: 늘 맨 앞 같은 자리(수량 넣는 동안엔 쉬게만 해요). 지난번 값에 더하기·빼기: 누른 뒤 숫자판으로 더할(뺄) 금액을 넣어요 */
      ['+', '-'].forEach(function (o) {
        var b = el('button', 'chip op', o === '+' ? '+' : '−'); b.type = 'button'; /* 22.8.13: 칸 한 줄에 들어가게 기호만(읽기 이름은 그대로) */
        b.setAttribute('aria-pressed', s.op === o ? 'true' : 'false'); b.setAttribute('aria-label', '지난번 값 ' + fmt(s.prev) + '원에서 ' + (o === '+' ? '더하기' : '빼기'));
        b.onclick = function () { if (s.op === o) { opEnd(s); paintStep(); return; } opStart(s, o); };
        b.disabled = !!s.qm; ch.appendChild(b);
      });
    }
    if (isBtc(s.a)) { /* A8: 비트코인은 수량으로도 넣어요 */
      /* 화면 40: '금액으로·사토시로'처럼 누르면 바뀔 말 대신, 지금 무엇으로 넣는지 보이는 고르기 */
      var us = el('div', 'unit'); us.setAttribute('role', 'group'); us.setAttribute('aria-label', '넣는 단위');
      [['won', '원'], ['btc', 'BTC'], ['sat', '사토시']].forEach(function (z) {
        var k = z[0], on = k === 'won' ? !s.qm : !!s.qm && (k === 'sat') === qSat; if (k === 'sat' && !s.qm) { return; } /* 사토시는 수량으로 넣을 때만 */
        var qb = el('button', k === 'won' ? 'won' : k === 'sat' ? 'sat' : 'qm', z[1]); qb.type = 'button'; qb.setAttribute('aria-pressed', on ? 'true' : 'false');
        qb.setAttribute('aria-label', k === 'won' ? '원으로 넣기' : k === 'btc' ? 'BTC, 비트코인 수량으로 넣기, 업비트 시세로 금액을 셈해요' : '사토시로 넣기, 1억 사토시가 1비트코인이에요');
        qb.onclick = function () {
          if (on) { return; }
          if (k === 'won') { if (qtyWait(s)) { s.qty = ''; } qtyEnd(s); typing = false; paintStep(); return; }
          if (s.qm) { qtyUnit(s); return; } qtyStart(s);
        };
        us.appendChild(qb);
      });
      ch.appendChild(us);
      if (s.qm) {
        if (!btc.p && !btc.wait) { var rt = el('button', 'chip', '시세 다시'); rt.type = 'button'; rt.id = 'qRetry'; rt.onclick = function () { qtyPrice(s, true); }; ch.appendChild(rt); }
      }
    }
    if (s.qm) { paintKeys(s); paintBal(r); $('prevBtn').disabled = (!viaList && !stepIn && prevIdx(at) < 0 && !canHome()) || busy; $('nextBtn').disabled = busy; return; }
    if ($('pv')) { $('pv').textContent = pvText(s); }
    if ($('pv') && s.prev === null) { $('pv').disabled = true; $('pv').classList.remove('px', 'back'); }
    var pv = $('pv'); if (pv && s.prev !== null) { var back = s.v !== s.prev; pv.classList.toggle('back', back); pv.classList.remove('px'); pv.disabled = !back; pv.setAttribute('aria-label', back ? '지난번 값 ' + fmt(s.prev) + '원으로 되돌리기' : '지난번 값 ' + fmt(s.prev) + '원, 지금과 같아요'); }
    if (s.saved !== null && s.v !== s.saved) { chip('저장한 값', s.saved, '저장해 둔 값 ' + fmt(s.saved) + '원으로'); }
    if (s.sheet !== null && s.v !== s.sheet) { chip('시트 값', s.sheet, '시트에 적어 둔 값 ' + fmt(s.sheet) + '원으로'); }
    if (s.exp !== null && s.v !== s.exp) { chip((isBtc(s.a) ? '지금 ' : '예상 ') + short(s.exp), s.exp, (isBtc(s.a) ? '지금 시세로 셈한 금액 ' : '매달 넣는 돈으로 계산한 예상 ') + fmt(s.exp) + '원으로'); }
    var qn = isBtc(s.a) ? qtyChip(s) : null; if (qn !== null) { var qc = el('button', 'chip', '시세로 ' + short(qn)); qc.type = 'button'; qc.id = 'qNow'; qc.setAttribute('aria-label', '넣어 둔 수량을 지금 시세로 셈한 ' + fmt(qn) + '원으로'); qc.onclick = function () { if (qtyPut(s)) { buzz(6); paintStep(); } }; ch.appendChild(qc); }
    var rest = viaList ? 0 : restLeft(), auto = rest ? restAuto().length : 0; /* 22.10: '나머지 그대로'는 늘 맨 끝 오른쪽 */
    if (rest && (!s.op || (s.ov !== null && !s.under))) { var rb = el('button', 'chip rest', isBtc(s.a) && window.innerWidth < 350 ? '나머지' : auto ? '나머지 채우기' : '나머지 그대로'); rb.type = 'button'; rb.setAttribute('aria-label', rb.textContent + ', 남은 자산 ' + rest + '개는 ' + (auto ? '매달 넣는 금액을 더하거나 ' : '') + '지난번 값 그대로 두고 확인으로'); rb.onclick = restAsk; ch.appendChild(rb); }
    paintKeys(s);
    var man = $('kpMan'); if (man) { man.disabled = s.op ? !(s.ohi === null && s.ov !== null && s.ov > 0 && s.ov < 1e9) : !(typing && s.hi === null && s.v !== null && s.v > 0 && s.v < 1e9); }
    paintBal(r);
    $('prevBtn').disabled = (!viaList && !stepIn && prevIdx(at) < 0 && !canHome()) || busy;
    var xb = $('nextBtn'), ask = !!s.ask && s.okV === s.v; xb.disabled = busy; xb.textContent = ask ? '맞아요' : viaList ? '확인' : nextIdx(at) < 0 ? '확인' : '다음'; xb.classList.toggle('warn', ask);
  }
  function paintKeys(s) { /* 수량 넣기 동안 '만' 자리는 소수점이에요 */
    var man = $('kpMan'); if (!man) { return; }
    if (s.qm && qSat) { man.textContent = '000'; man.setAttribute('aria-label', '0 세 개'); man.disabled = !s.qty || s.qty.length > 9; }
    else if (s.qm) { man.textContent = '.'; man.setAttribute('aria-label', '소수점'); man.disabled = (s.qty || '').indexOf('.') >= 0; }
    else if (man.textContent !== '만') { man.textContent = '만'; man.setAttribute('aria-label', '앞 숫자에 만 곱하기'); }
  }
  /* 큰 숫자 맞추기: 카드 폭에 맞게 글자 크기를 정해요(짧은 금액은 크게, 긴 금액은 잘리지 않게). 화면 높이가 낮으면 상한을 낮춰요 */
  function fitBig() {
    var big = $('big'); if (!big || !big.firstChild) { return; }
    var b = big.firstChild, w = big.clientWidth;
    if (!w || big.className.indexOf('empty') >= 0) { b.style.removeProperty('--fs'); return; }
    var u = big.lastChild, uw = u && u.offsetWidth ? u.offsetWidth + 8 : 26;
    var t = b.textContent || '', dg = (t.match(/[0-9]/g) || []).length, em = dg * 0.6 + (t.length - dg) * 0.32 + 0.1;
    var hmax = document.documentElement.classList.contains('fit3') || (window.innerHeight || 800) <= 600 ? 32 : (window.innerHeight || 800) <= 700 ? 38 : 46; /* 22.8.8 사용자 '입력 글자 좀만 줄이자': 56→46 */
    var fs = Math.max(24, Math.min(hmax, Math.floor((w - uw - 4) / Math.max(em, 3))));
    b.style.setProperty('--fs', fs + 'px');
    for (var k = 0; k < 8 && b.scrollWidth > b.clientWidth + 1 && fs > 24; k++) { fs -= 2; b.style.setProperty('--fs', fs + 'px'); } /* 어림이 빗나가면 실제 폭을 보고 줄여요 */
  }
  window.addEventListener('resize', function () { if (stage === 'step') { fitBig(); } });
  function setV(v, fromChip) {
    var s = steps[at];
    if (v !== s.v && (fromChip || !typing)) { mark(s); } /* 화면 30: 되돌리기 */
    if (fromChip) { opEnd(s); qtyEnd(s); }
    s.v = v; s.touched = true; s.hi = null; s.low = ''; typing = !fromChip && v !== null;
    edited = true; confirmArmed = false; earlyArmed = false; updArmed = false;
    if ($('msg').className.indexOf('warn') >= 0 && !(D.checks && D.checks.length)) { say(''); }
    paintStep();
  }
  function kpDigit(dg) {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, dg); return; }
    if (s.op) { opKey(s, dg); return; }
    if (s.hi !== null) { if (s.low.length >= 4) { return; } var lo = (s.low + dg).replace(/^0+(?=\d)/, ''), hi = s.hi; setV(hi * 10000 + Number(lo), false); s.hi = hi; s.low = lo; paintStep(); return; }
    var base = (typing && s.v !== null && s.v !== 0) ? String(s.v) : '';
    var t = base + dg;
    if (t.length > 13) { return; }
    setV(Number(t), false);
  }
  function kpMan() {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, '.'); return; }
    if (s.op) { opKey(s, 'man'); return; }
    if (!typing || s.hi !== null || s.v === null || !(s.v > 0) || s.v >= 1e9) { return; }
    var hi = s.v; setV(hi * 10000, false); s.hi = hi; s.low = ''; paintStep();
  }
  function kpDel() {
    if (stage !== 'step' || busy) { return; }
    var s = steps[at];
    if (s.qm) { qtyKey(s, 'del'); return; }
    if (s.op) { opKey(s, 'del'); return; }
    if (s.hi !== null) {
      if (s.low.length) { var lo = s.low.slice(0, -1), hi = s.hi; setV(hi * 10000 + Number(lo || 0), false); s.hi = hi; s.low = lo; paintStep(); return; }
      setV(s.hi, false); return; /* '만'을 누르기 전으로 */
    }
    if (s.v === null) { return; }
    if (!typing) { setV(null, false); typing = false; paintStep(); return; } /* 22.8.13: 불러온 값(아직 안 누름)에서 지우기는 통째로. 숫자를 누르면 어차피 새로 써요 */
    var t = String(s.v).slice(0, -1);
    setV(t === '' ? null : Number(t), false);
    typing = true; paintStep();
  }
  /* 22.8.13 길게 눌러 모두 지우기: 0.5초 누르고 있으면 이 값을 비워요(눌렀다 떼면 하나만) */
  function holdClear(b) {
    var tm = null, fired = false;
    var stop = function () { if (tm) { clearTimeout(tm); tm = null; } };
    b.addEventListener('pointerdown', function () { fired = false; stop(); tm = setTimeout(function () { tm = null; if (stage !== 'step' || busy) { return; } var s = steps[at]; if (s.qm) { if (s.qty) { fired = true; s.qty = ''; qtyApply(s); paintStep(); buzz(12); } return; } if (s.op || s.v === null) { return; } fired = true; if (typing) { mark(s); } setV(null, false); typing = false; paintStep(); buzz(12); }, 500); });
    ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (t) { b.addEventListener(t, stop); });
    b.addEventListener('click', function (e) { if (fired) { fired = false; e.stopImmediatePropagation(); e.preventDefault(); } }, true);
  }
  /* 10 더하기 입력: [+ 더하기]를 누르고 숫자를 넣으면 지난번 값 + 그 금액이 돼요(만도 써요). 다시 누르거나 다른 칩을 누르면 끝나요 */
  function opStart(s, o) { mark(s); qtyEnd(s); s.op = o; s.base = s.prev; s.ov = null; s.ohi = null; s.olow = ''; s.under = false; typing = false; s.v = s.base; s.touched = true; edited = true; confirmArmed = false; earlyArmed = false; buzz(6); paintStep(); }
  function opEnd(s) { s.op = null; s.base = null; s.ov = null; s.ohi = null; s.olow = ''; s.under = false; }
  function opKey(s, k) {
    var ov = s.ov, hi = s.ohi, lo = s.olow;
    if (k === 'man') { if (hi !== null || ov === null || !(ov > 0) || ov >= 1e9) { return; } hi = ov; lo = ''; ov = hi * 10000; }
    else if (k === 'del') {
      if (hi !== null) { if (lo.length) { lo = lo.slice(0, -1); ov = hi * 10000 + Number(lo || 0); } else { ov = hi; hi = null; } }
      else if (ov !== null) { var t0 = String(ov).slice(0, -1); ov = t0 === '' ? null : Number(t0); }
    } else if (hi !== null) { if (lo.length >= 4) { return; } lo = (lo + k).replace(/^0+(?=\d)/, ''); ov = hi * 10000 + Number(lo); }
    else { var t = (ov !== null && ov !== 0 ? String(ov) : '') + k; if (t.length > 13) { return; } ov = Number(t); }
    var res = ov === null ? s.base : s.op === '+' ? s.base + ov : s.base - ov;
    s.under = res < 0; s.ov = ov; s.ohi = hi; s.olow = lo;
    if (!s.under) { s.v = res; }
    s.touched = true; edited = true; confirmArmed = false; earlyArmed = false; updArmed = false;
    paintStep();
  }
  /* 11 나머지 그대로: 이 뒤 자산 중 아직 안 건드린 것은 지난번 값으로 두고 바로 확인 화면으로 */
  function restLeft() {
    if (at >= steps.length - 1) { return 0; }
    return steps.filter(function (x, j) { return j > at && !x.touched; }).length;
  }
  /* 화면 30 자동 납입: 매달 넣는 자산(아직 안 건드렸고 시트에 적어 둔 값이 없는 것)은 지난번 값이 아니라 예상 금액으로 채워요 */
  function autoV(x) { return !x.touched && x.sheet === null && x.saved === null && x.exp !== null && x.v === x.prev && x.exp !== x.v ? x.exp : null; }
  function restAuto() { return steps.filter(function (x, j) { return j > at && autoV(x) !== null; }); }
  function fillAuto(x) { var v = autoV(x); if (v === null) { return false; } mark(x); x.v = v; x.touched = true; x.auto = true; edited = true; return true; }
  function restSame() {
    if (busy || stage !== 'step') { return; }
    steps.forEach(function (x, j) { if (j <= at) { return; } if (fillAuto(x)) { return; } if (!x.touched && x.v === null && x.prev !== null && !x.opt) { x.v = x.prev; } });
    sameOk = true; opEnd(steps[at]); buzz(8); showReview();
  }
  /* 22.8.16 사용자 "나머지 그대로 누르면 이 정보가 맞으시나요? 한 번 묻기": 채워질 값을 먼저 보여 주고 '맞아요'에서만 채워요 */
  function restPlan() {
    return steps.map(function (x, j) {
      if (j < at) { return x.touched || (x.v !== null && x.v !== x.prev) ? { n: x.a.name, v: x.v, p: x.prev, k: 'set', opt: x.opt, g: x.g } : { n: x.a.name, v: x.v, p: x.prev, k: x.v === null ? 'empty' : 'same', opt: x.opt, g: x.g }; }
      if (j === at) { return { n: x.a.name, v: x.v, p: x.prev, k: 'now', opt: x.opt, g: x.g }; }
      if (x.touched) { return { n: x.a.name, v: x.v, p: x.prev, k: 'set', opt: x.opt, g: x.g }; }
      var av = autoV(x); if (av !== null) { return { n: x.a.name, v: av, p: x.prev, k: 'auto', opt: x.opt, g: x.g }; }
      var v = x.v !== null ? x.v : (x.prev !== null && !x.opt ? x.prev : null);
      return { n: x.a.name, v: v, p: x.prev, k: v === null ? 'empty' : 'same', opt: x.opt, g: x.g };
    }).filter(function (r) { return r; });
  }
  function restAsk() {
    if (busy || stage !== 'step') { return; }
    preRead(); var plan = restPlan(); buzz(6);
    popOpen('rest', '이대로 저장할까요?', function (body, btns) {
      var ul = el('ul', 'rsL');
      plan.forEach(function (r) {
        var li = el('li', 'rsI' + (r.k === 'now' ? ' now' : ''));
        var rn = el('span', 'rsN', ''); rn.appendChild(aIco(r.n)); rn.appendChild(document.createTextNode(nmOf(r.n))); li.appendChild(rn);
        li.appendChild(el('span', 'rsV' + (r.v === null ? ' none' : ''), r.v === null ? (r.opt ? '비워 둠' : '비어 있어요') : fmt(r.v) + '원'));
        var df = r.v === null || r.p === null || r.p === undefined ? null : r.v - r.p; /* 화면 30: 지난번보다 얼마 바뀌는지 */
        li.appendChild(el('span', 'rsD ' + (df ? cls(df * r.g) : ''), df === null ? '' : df === 0 ? '' : sshort(df)));
        ul.appendChild(li);
      });
      body.appendChild(ul);
      var row = el('div', 'pair');
      var ls = popBtn('목록 보기', 'ghost', function () { popClose(true); restSame(); }); ls.id = 'restList'; row.appendChild(ls);
      var ok = popBtn(saveLabel(), 'save', function () { popClose(true); restSame(); onSave(); }); /* 화면 41: 여기서 다 봤으니 한 번에 저장. 크게 바뀐 값이 있으면 확인 화면에서 멈춰 물어요 */
      ok.id = 'restOk'; row.appendChild(ok); btns.appendChild(row);
    });
    setTimeout(function () { var b = $('restOk'); if (b && popKind === 'rest') { try { b.focus(); } catch (x) {} } }, 40);
  }
  var KP = null;
  function kpad() {
    if (KP) { return KP; }
    KP = el('div', 'kp'); KP.setAttribute('role', 'group'); KP.setAttribute('aria-label', '숫자판');
    ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'man', '0', 'del'].forEach(function (k) {
      var b = el('button', 'pk' + (k === 'man' || k === 'del' ? ' fn' : '')); b.type = 'button';
      if (k === 'man') { b.id = 'kpMan'; b.textContent = '만'; b.classList.add('man'); b.setAttribute('aria-label', '앞 숫자에 만 곱하기'); b.onclick = kpMan; }
      else if (k === 'del') { b.id = 'kpDel'; b.setAttribute('aria-label', '하나 지우기, 길게 누르면 모두 지우기'); b.appendChild(delIcon()); b.onclick = kpDel; holdClear(b); } /* 22.8.13: '지우기' 칩 대신 길게 누르기 */
      else { b.textContent = k; b.onclick = function () { kpDigit(k); }; }
      KP.appendChild(b);
    });
    return KP;
  }
  function goTo(j) { if (busy || qtyHold()) { return; } say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : '', 'warn'); showStep(j); }
  function editOne(j) { if (busy || qtyHold()) { return; } viaList = true; goTo(j); } /* 화면 30: 목록에서 한 자산만 고치고 목록으로 */
  /* 화면 30: 지난번의 5배 이상이면 그 배수(+), 1/5 이하면 음수로. 금액 차이가 작으면 0 */
  function tenX(s) {
    if (s.v === null || !(s.v > 0) || !(s.prev > 0) || Math.abs(s.v - s.prev) < warnRule(s.a.name).minDiff) { return 0; }
    var r = s.v / s.prev; return r >= 5 ? r : r <= 0.2 ? -1 / r : 0;
  }
  function tenStop() { /* 자릿수가 달라 보이면 넘어가기 전에 한 번 멈춰요. 같은 값으로 한 번 더 누르면 지나가요 */
    var s = steps[at]; if (stage !== 'step' || !s.touched || s.okV === s.v || !tenX(s)) { return false; }
    s.okV = s.v; s.ask = true; buzz([20, 60, 20]); paintStep(); return true; /* 화면 31: 안내 글 대신 다음 단추가 '맞아요'로 바뀌어요. 지우기 한 번이면 잘못 친 0만 지워져요 */
  }
  function clearWarn() { var t = $('msg').textContent; if (t && t !== WAIT_NOTE && t !== SAVE_WAIT && !(D && D.checks && D.checks.length)) { say(''); } }
  function goNext() {
    if (busy || qtyHold() || tenStop()) { return; } clearWarn();
    var n = viaList ? -1 : nextIdx(at); if (n >= 0) { showStep(n); } else { showReview(); }
  }
  function goPrev() {
    if (busy) { return; }
    if (stage === 'review') { if (LED) { LED = null; showReview(); } else if (canHome()) { goHome(); } return; } /* 기록장의 이전은 늘 홈. 숫자판이 떠 있으면 숫자판부터 */
    if (stage === 'step' && qtyHold()) { return; }
    if (stage === 'step' && viaList) { showReview(); return; }
    var pi = stage === 'step' ? prevIdx(at) : -1;
    if (pi >= 0) { showStep(pi); return; }
    if (stage === 'step' && stepIn) { showReview(); return; }
    if (stage === 'step') { goHome(); return; } /* 화면 25: 첫 자산의 이전은 홈화면(넣은 값이 있으면 한 번 더 물어요) */
    if (stage === 'done') { doneBack(); }
  }

