/* src/의 조각에서 바꿀 자리만. [찾을 글, 바꿀 글]. 찾을 글이 딱 한 번 나와야 만들어져요(그사이 src/가 바뀌면 바로 알 수 있게). */
'use strict';
module.exports = {
  '01-core.js': [
    ['var CLIENT_VERSION = 42;', 'var CLIENT_VERSION = 43;'],
    /* 구르는 숫자: 세는 숫자 대신 바뀐 자리만 굴려요 */
    ["    var job = { stop: false }, t0 = 0, dur = ms || 520, live = node.closest ? node.closest('[aria-live]') : null;", "    var job = { stop: false }, dur = Math.min(520, ms || 420), old = node.textContent.replace(/[^0-9]/g, ''), live = node.closest ? node.closest('[aria-live]') : null, left = to.replace(/[^0-9]/g, '').length, turn = [];"],
    ["    var put = function (v) { node.textContent = b.sign ? signed(v) : fmt(v); };\n", "    if (!old) { old = ''; } node.textContent = '';\n    to.split('').forEach(function (c) {\n      if (!/[0-9]/.test(c)) { node.appendChild(document.createTextNode(c)); return; }\n      left--; var o = old.charAt(old.length - 1 - left) || '0'; if (o === c) { node.appendChild(document.createTextNode(c)); return; }\n      var s = el('span', 'od'); s.appendChild(el('i', '', c)); s.style.setProperty('--d', o); s.style.setProperty('--t', dur + 'ms'); node.appendChild(s); turn.push([s, c]);\n    });\n    void node.offsetWidth; turn.forEach(function (z) { z[0].style.setProperty('--d', z[1]); });\n    setTimeout(function () { if (job.stop) { return; } node.__roll = null; node.textContent = to; if (live) { live.removeAttribute('aria-busy'); } }, dur + 40);\n"],
    ["    var step = function (t) {\n      if (job.stop) { return; }\n      if (!t0) { t0 = t; }\n      var q = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - q, 3);\n      if (q >= 1) { node.textContent = to; node.__roll = null; if (live) { live.removeAttribute('aria-busy'); } return; }\n      put(a.n + (b.n - a.n) * e);\n      requestAnimationFrame(step);\n    };\n    put(a.n); requestAnimationFrame(step);\n", '']
  ],
  '02-store.js': [ /* 미리보기에만: 비트코인 수량을 미리 넣어 둔 폰 흉내 */
    ['return { load: K.load, get: function () { return v ? v.n : 0; }', 'return { load: K.load, get: function () { return v ? v.n : window.__pvQty || 0; }']
  ],
  '05-load.js': [['    if (busy || popKind || dsOpen', '    if (homeHold() || busy || popKind || dsOpen']], /* 줄을 끄는 동안에는 새 값이 와도 기다려요 */
  '27-fit.js': [["b.classList.remove('two'); if (b.querySelectorAll(", "b.classList.remove('two'); if (b.classList.contains('rv') && lookNow() !== '0') { return; } if (b.parentNode.classList.contains('hA') && haTwo()) { b.classList.add('two'); fitNames(b); return; } if (b.querySelectorAll("]],
  '06-steps.js': [
    ["    if (wantReview || listMode()) { wantReview = false; showReview(); } else { showStep(firstIdx()); }\n    gapSoon();", "    if (lookNow() !== '0' && !cur.recorded && !cur.old) { wantReview = false; ledOpen(); return; }\n    if (wantReview || listMode()) { wantReview = false; showReview(); } else { showStep(firstIdx()); }\n    gapSoon();"],
    ["if (wantReview || listMode() || to < 0)", "if (wantReview || listMode() || to < 0 || lookNow() !== '0')"], /* 비트코인은 오늘 시세로 셈한 금액을 예상 값으로 */
    ['      /* 지난 기록(old)에서 원래 비어 있던 칸은', '      var lv = liveDay(); if (exp === null && !cur.recorded && !cur.old && lv && lv.k === k && d >= D.last.date) { exp = lv.vals[k]; }\n      /* 지난 기록(old)에서 원래 비어 있던 칸은'],
    ["chip('예상 ' + short(s.exp), s.exp, '매달 넣는 돈으로 계산한 예상 '", "chip((isBtc(s.a) ? '지금 ' : '예상 ') + short(s.exp), s.exp, (isBtc(s.a) ? '지금 시세로 셈한 금액 ' : '매달 넣는 돈으로 계산한 예상 ')"]
  ],
  '24-year.js': [["      list.appendChild(li);\n    });", "      if (r.all) { li.setAttribute('role', 'button'); li.tabIndex = 0; li.children[1].appendChild(chevIcon()); li.onclick = function () { buzz(6); openRest(r.all); }; li.onkeydown = function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); openRest(r.all); } }; }\n      list.appendChild(li);\n    });"]],
  '08-save.js': [
    ["    b.textContent = saveLabel(); b.disabled = busy; $('prevBtn')", "    b.textContent = saveLabel(); ledSave(b); b.disabled = busy; $('prevBtn')"],
    ["b.onclick = function () { editOne(j); };", "b.onclick = function () { if (lookNow() !== '0') { ledPick(j); } else { editOne(j); } };"],
    ["    paintReview();\n    syncGuard(); fitList(); preRead();", "    ledReview(); paintReview();\n    syncGuard(); fitList(); preRead();"],
    ["      var ob = el('button', 'tbk', '하나씩');", "      tl.appendChild(camBtn()); var ob = el('button', 'tbk', '하나씩');"]
  ],
  '10-done.js': [
    ["    undo.onclick = function () { withLogin(doUndo); };\n    syncGuard(); fitList();\n", "    undo.onclick = function () { withLogin(doUndo); };\n    syncGuard(); fitList(); haSaved(r);\n"],
    ["      row.onclick = function () { if (swiped())", "      row.dataset.a = a.name; row.onclick = function () { if (swiped())"],
    ["var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss)", "if (mode === 'done' && !(D.last && D.last.date > date)) { wrap.appendChild(towerBox(date, rv)); } var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss)"],
    ["else if (df === 0) { var run", "else if (df === 0 && !(mode === 'home' && homeNow().live)) { var run"],
    ["df === 0 ? ', ' + (run >= 3", "df === 0 && run === undefined ? '' : df === 0 ? ', ' + (run >= 3"]
  ],
  '11-dates.js': [['recList()[homeK] : null; return h', 'homeList()[homeK] : null; return h']],
  '12-chart.js': [
    ["p.appendChild(el('p', 'note', t)); $('mix').hidden = true;", "p.appendChild(el('p', 'note', t)); emptyGo(t || ''); $('mix').hidden = true;"],
    ["    oneA = typeof asset === 'string' ? asset : '';", "    futOff(); futReset(); oneA = typeof asset === 'string' ? asset : '';"],
    ["    else { stopRoll(hv); hv.textContent = value; if (chartsOpen && was && was !== value && hv.classList) { hv.classList.remove('bump'); void hv.offsetWidth; hv.classList.add('bump'); } }", "    else if (was !== value) { if (chartsOpen && was && !tipOn && !futSlide) { rollText(hv, value, 320); } else { stopRoll(hv); hv.textContent = value; } } /* 손가락으로 밀 때는 바로, ‹ ›로 옮길 때는 바뀐 자리만 굴려요 */"]
  ],
  '15-trend.js': [
    ["    shownT = T;\n    T.dates.forEach", "    if (!one && place === 'see' && tlOn()) { return tlDraw(); }\n    shownT = T;\n    T.dates.forEach"],
    ["    var i = pick(idx), f = frame(); if (cmp)", "    if (one && !cmp && oneFlat(T, all)) { return oneNums(T, all); }\n    var i = pick(idx), f = frame(); if (cmp)"],
    ["      memoLine(T, idx, i, one);", "      if (one) { oneFacts(T, all, i); } else { memoLine(T, idx, i, one); }"]
  ],
  '16-month.js': [
    ["    $('mix').hidden = true;\n    return idx;", "    monFacts(T, idx);\n    return idx;"]
  ],
  '17-mix.js': [
    ["nmOf(d.a[0].n) : '총합'", "nmOf(d.a[0].n) : mixAll ? '총합' : '순자산'"],
    ["    A.slice(0, keep).forEach(function (a) { T.cats.push({ name: nmOf(a.name), values: [] }); });", "    var O = T.src = mixOrder(); O.slice(0, keep).forEach(function (j) { T.cats.push({ name: nmOf(A[j].name), values: [] }); });"],
    ["T.cats[k].values.push(num(v[k])); }", "T.cats[k].values.push(mixPart(A[O[k]], num(v[O[k]]), o.date)); }"],
    ["var x = num(v[q]); if (x !== null) { r += x;", "var x = mixPart(A[O[q]], num(v[O[q]]), o.date); if (x !== null) { r += x;"],
    ["    return g;\n  }\n  /* 화면 35", "    if (mixHasPar()) { g.appendChild(mixParBtn()); }\n    return g;\n  }\n  /* 화면 35"],
    ["trend.cats.forEach(function (q) { var v = q.values[ti];", "mixCats().cats.forEach(function (q) { var v = q.values[ti];"],
    ["var T = curA ? assetTrend() : trend, C", "var T = curA ? assetTrend() : mixCats(), C"],
    ["    var cs = getComputedStyle(document.documentElement), cv", "    var cs = getComputedStyle($('charts')), cv"], /* 카드도 화면 그래프와 같은 색 */
    ["['card', '카드', '한 장 카드']", "['card', '동전', '자산별 동전']"],
    ["    var c = cardCanvas(W, H, Math.max(2, Math.min(4, window.devicePixelRatio || 1)), d, true); c.className = 'cardC' + (entering ? ' enter' : ''); c.style.setProperty('width', W + 'px'); c.style.setProperty('height', H + 'px');\n    c.setAttribute('role', 'img'); c.setAttribute('aria-label', d.date + ' 자산 구성. ' + d.a.map(function (q) { return q.n + ' ' + pct1(q.p); }).join(', ')); p.appendChild(c);\n", "    coinStage(p, W, H, T, i); /* 저장하는 사진은 지금의 카드 그대로예요 */\n"],
    ["    p.textContent = ''; var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.min(Math.floor(p.clientHeight), Math.round(W * 1.7)));", "    var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.floor(p.clientHeight));"]
  ],
  '18-touch.js': [
    ["    mx.hidden = false; mx.textContent = '';", "    mx.hidden = tlOn(); mx.textContent = '';"],
    ["    var segI = ['trend', 'month', 'mix'].indexOf(view);", "    if (!tlOn()) { futOff(); } graphTint(); var tab = tabNow(), segI = VIEWS.indexOf(tab);"],
    ["b.setAttribute('aria-selected', b.dataset.v === view ? 'true' : 'false'); b.tabIndex = b.dataset.v === view ? 0 : -1; });", "b.setAttribute('aria-selected', b.dataset.v === tab ? 'true' : 'false'); b.tabIndex = b.dataset.v === tab ? 0 : -1; });"],
    ["    $('seg').classList.toggle('hide', place === 'cmp'); ['Seen', 'Cmp'].forEach(function (n) { var on = (n === 'Cmp') === (place === 'cmp'); $('plc' + n).setAttribute('aria-pressed', on ? 'true' : 'false'); });\n", ""],
    ["    var to = stepTo[String(d)]; if (!trend || !(to >= 0)) { return; }", "    var to = stepTo[String(d)]; if (!trend || !(to >= 0)) { return; } if (tlOn()) { buzz(6); tlTo(shown[to]); return; }"],
    ["    if (v === view) { return; }\n    view = v;", "    if (v === tabNow()) { return; }\n    if (v === 'cmp') { goPlace('cmp'); } else if (place === 'cmp') { seeView = v; goPlace('see'); } else { view = v;"],
    ["animNext = true; tipOn = false; buzz(8); draw();\n    if (focusTab)", "animNext = true; tipOn = false; buzz(8); draw(); }\n    if (focusTab)"],
    ["  var VIEWS = ['trend', 'month', 'mix'];", "  var VIEWS = ['trend', 'month', 'mix', 'cmp'];\n  function tabNow() { return place === 'cmp' ? 'cmp' : view; }"],
    ["e.preventDefault(); var at = VIEWS.indexOf(view); goView(", "e.preventDefault(); var at = VIEWS.indexOf(tabNow()); goView("],
    ["range = b.dataset.r; prefSet('asset.range', range); animNext = true;", "range = b.dataset.r; prefSet('asset.range', range); if (tlOn()) { buzz(8); tlRange(); return; } animNext = true;"],
    ["    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; }", "    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; } if (tlOn()) { if (selAt !== futLast()) { buzz(6); tlHome(); } return; }"],
    ["n.id === 'rng' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }", "n.id === 'rng' || n.id === 'futC' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }"],
    ["if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.tagName === 'BUTTON') { return; } }", "if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.id === 'futC' || n.tagName === 'BUTTON') { return; } }"]
  ],
  '13-goal.js': [["v === goalNow() ? goalEta(trend) : '';", "v === goalNow() ? futEta() : '';"]],
  '14-compare.js': [
    ["view === 'mix' ? '총합' : '순자산';", "view === 'mix' && mixAll ? '총합' : '순자산';"],
    ["rows = rows.concat(df.slice(0, window.innerHeight < 600 ? 1 : window.innerHeight <= 700 ? 2 : 3));", "var cn = window.innerHeight < 600 ? 1 : window.innerHeight <= 700 ? 2 : 3; if (df.length > cn + 1 && cn > 1 && window.innerHeight < 780) { cn--; } rows = rows.concat(df.slice(0, cn), restRow(df, cn));"],
    ["    if (!one) { return; }\n    var dn", "    var sm = hi === all[all.length - 1] ? sameAs(T, all) : null; if (sm && !sm.none) { add('지금과 같던 때', '', sameText(sm).replace('과 같음', '')); } /* 추이의 가로점선이 하던 말을 여기로 */\n    if (!one) { return; }\n    var dn"],
    ["far = shown.length && selGet() !== shown[shown.length - 1];", "far = shown.length && selGet() !== (tlOn() ? futLast() : shown[shown.length - 1]);"],
    ["$('rng').classList.toggle('hide', place === 'cmp' || cardOn());", "$('rng').classList.toggle('hide', place === 'cmp' || cardOn() || $('charts').getAttribute('data-one') === 'flat');"]
  ],
  '19-picture.js': [["add('표시할 날'", "add('만기·기념일 표시'"], ["  $('plcSeen').onclick = function () { goPlace('see'); }; $('plcCmp').onclick = function () { goPlace('cmp'); };\n", ""]],
  '21-home.js': [
    ["    syncGuard(); fitList();\n    return true;", "    syncGuard(); lookAfter(o, list); fitList(); livePull();\n    return true;"],
    ["    say(''); showHome();\n", "    say(''); ledSkip = true; showHome(); ledSkip = false;\n"],
    ["if (mode !== 'home' || !e.isPrimary || e.pointerType === 'mouse') { st = null; return; }", "if (mode !== 'home' || lookNow() === 'a' || !e.isPrimary || e.pointerType === 'mouse') { st = null; return; }"],
    ["  function showHome(k) {\n    var list = recList();", "  function homeNow() { return homeList()[homeK] || {}; }\n  function showHome(k) {\n    if (lookBefore(k)) { return true; } var list = homeList();"],
    ["$('dday').textContent = agoText(o.date);", "$('dday').textContent = o.live ? '오늘 시세로' : agoText(o.date);"],
    ["    var ms0 = missed()", "    dueLook(go, pk, dr);\n    var ms0 = missed()"],
    ["    var n = recList().length, t = homeK + d;", "    var n = homeList().length, t = homeK + d;"],
    ["homeK >= recList().length - 1); };", "homeK >= homeList().length - 1); };"]
  ],
  '28-lock.js': [["$('lockP').textContent = tx[1];", "$('lockP').textContent = tx[1] || lockDue(m);"]],
  '29-menu.js': [
    ["$('menuT').textContent = p === 'set' ? '설정' : '메뉴'; $('mBack').classList.toggle('hide', p !== 'set');", "$('menuT').textContent = p === 'set' ? '설정' : p === 'out' ? '로그아웃·지우기' : '메뉴'; $('mBack').classList.toggle('hide', p === 'main'); $('mBack').setAttribute('aria-label', p === 'out' ? '설정으로' : '메뉴로');"],
    ["  $('mBack').onclick = function () { menuPage('main', 'mSet'); };", "  function menuUp() { if (menuP === 'out') { menuPage('set', 'mAway'); } else { menuPage('main', 'mSet'); } }\n  $('mBack').onclick = menuUp; $('mAway').onclick = function () { buzz(4); menuPage('out', 'mBack'); };\n  $('mGoal').onclick = function () { closeMenu(); openGoal(); }; $('mDays').onclick = function () { closeMenu(); openDays(); };"],
    ["if (menuP === 'set') { menuPage('main', 'mSet'); return; }", "if (menuP !== 'main') { menuUp(); return; }"],
    ["['mYear', 'mMemos', 'mHist'].forEach(", "menuVals(); ['mYear', 'mMemos', 'mHist', 'mGoal', 'mDays'].forEach("],
    ["qn ? '맡긴 기록 ' + qn + '개 지우기' : '이 폰에 둔 값 지우기'", "qn ? '아직 안 올린 기록 ' + qn + '개 지우기' : '이 폰에 둔 값 지우기'"],
    ["popOpen('memos', '메모 모아 보기'", "popOpen('memos', '적어 둔 메모'"],
    ["popOpen('hist', '고친 이력'", "popOpen('hist', '고친 기록'"],
    ["popOpen('days', '표시할 날'", "popOpen('days', '만기·기념일 표시'"]
  ],
  '30-assets.js': [["mgBtn('고치기', 'mgB', ", "mgBtn('고치기', 'mgB go', "], ['var hd = recList()[homeK];', 'var hd = homeList()[homeK];']],
  /* 가짜 값: 비트코인 수량과 시세, 다가오는 날, 만기 하나 */
  'demo.js': [
    ["  if (q.indexOf('many') >= 0) {", "  var MANY = Number((/[?&]n=(\\d+)/.exec(location.search) || [])[1]) || (q.indexOf('many') >= 0 ? 15 : 7); /* ?n=10: 자산 수 바꿔 보기(7~20) */\n  if (MANY > 7) {"],
    ["['빌려준 돈', 300000, 1]].forEach(", "['빌려준 돈', 300000, 1], ['퇴직연금', 2700000, 1], ['여행 통장', 640000, 1], ['경조사 통장', 410000, 1], ['주택 적금', 1200000, 1], ['적립 펀드', 860000, 1]].slice(0, MANY - 7).forEach("],
    ["var last = [3120000, 15420000,", "var last = [3120000, 15920000,"],
    ["  window.google = { accounts:", "  window.__pvQty = 11550000; /* 지어낸 수량(사토시) */\n  if (localStorage.getItem('asset.days') === null) { localStorage.setItem('asset.days', JSON.stringify([{ n: '전역', d: '2027-02-15' }, { n: '복학', d: '2027-03-02' }])); } /* 지어낸 날짜 */\n  window.google = { accounts:"],
    ["if (q.indexOf('ended') < 0) { data.manage.list[2].end = '2027-02-16'; assets[2].end = '2027-02-16'; }", "if (q.indexOf('ended') < 0) { data.manage.list[3].end = '2027-02-10'; assets[3].end = '2027-02-10'; }"],
    ["data: { price: 142000000,", "data: { price: q.indexOf('fixp') >= 0 ? 142000000 : Math.round(142000 * (1 + (Math.random() - 0.5) * 0.03)) * 1000,"]
  ]
};
