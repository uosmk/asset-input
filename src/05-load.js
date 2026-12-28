  /* ---------- 입력 화면 (화면 21~): 한 자산씩 → 확인 → 저장 ----------
     - 자산 하나가 한 단계예요. 위 막대를 누르면 그 자산으로 바로 가요. 숫자는 앱 안 숫자판으로 넣어요(폰 키보드가 화면을 가리지 않게).
     - 숫자판의 '만'은 앞에 넣은 숫자에 10,000을 곱해요. 그 뒤에 누른 숫자는 만 아래 자리(1~9,999)에 들어가요: 1218 만 5000 → 12,185,000
     - 아래 버튼: [이전] [다음]. 마지막 자산에서 다음은 '확인'이 되고, 확인 화면에서 저장해요. 폰 뒤로 가기도 이전과 같아요.
     - 이미 저장한 날짜를 다시 저장하면 그 줄을 덮어써요(서버가 같은 줄에 새 값을 씀). 화면에 '덮어쓰기'로 분명히 보여요.
     - 저장하면 서버가 새 값과 그래프 숫자를 함께 돌려줘서, 다시 불러오지 않고 바로 다음 화면·그래프에 반영해요. */
  var steps = [], at = 0, stage = '', typing = false, wantReview = false, offArmed = false;
  var guard = false, guardSkip = 0;
  function num(v) { return (typeof v === 'number' && isFinite(v)) ? v : null; }
  function has(o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); }
  function setTitle(t, choose) {
    $('title').textContent = t; $('homeBtn').removeAttribute('aria-current'); /* 홈화면만 다시 표시해요(showHome) */
    var b = $('dateBtn'), mc = choose ? missed().length : 0; b.disabled = !choose;
    b.classList.toggle('miss', mc > 0); /* 빠진 기록이 있으면 날짜 옆에 작은 점 */
    b.setAttribute('aria-label', choose ? t + (mc ? ', 빠진 기록 ' + mc + '개' : '') + ', 누르면 기록할 날짜를 바꿔요' : t);
  }
  function takeSess(res) { /* 서버 16: load가 로그인 유지 정보(만료·지문)도 함께 보내요 */
    var s = res && res.sess;
    if (!S || !s || typeof s !== 'object') { return; }
    if (typeof s.exp === 'number') { S.exp = s.exp; }
    if (s.bio === false && S.bio) { S.bio = null; }
    if (Array.isArray(s.fresh)) { freshDev = s.fresh; } /* 확인하지 않은 새 기기(서버 22) */
    if (LK) { LK.write(S); }
  }
  /* 서버가 보낸 값을 앱이 쓰기 좋게: 달을 걸렀을 때 건너뛰고 적을 수 있는 날짜(서버 21의 skips)를 날짜 목록에 끼워 넣어요 */
  function norm(d) {
    if (!d || !Array.isArray(d.options) || !Array.isArray(d.skips) || !d.skips.length) { return d; }
    var nx = d.options.filter(function (o) { return o.date === d.next; })[0] || {};
    d.skips.forEach(function (x) {
      if (!d.options.some(function (o) { return o.date === x.date; })) { d.options.push({ date: x.date, recorded: false, old: false, fixed: false, values: x.values, pvals: x.pvals, over: x.over, prev: nx.prev || null, prevNet: nx.prevNet, prevTotal: nx.prevTotal }); }
    });
    d.options.sort(function (a, b) { return a.date < b.date ? -1 : 1; }); return d;
  }
  function setD(data) { D = data; $('menuBtn').classList.toggle('bk', !!(data.backup && data.backup.err)); FLOW.take(data); PREFS.take(data); setTrend(data); remember(data); } /* 자료를 바꾸는 곳은 모두 여기로 */
  function loading(t) { mode = 'load'; stage = ''; $('rows').classList.remove('hide'); $('rows').textContent = ''; $('rows').appendChild(el('div', 'loading', t)); $('btns').textContent = ''; }
  function retryBtn() {
    var b = el('button', 'ghost wide', '다시 불러오기'); b.type = 'button'; b.onclick = load;
    $('btns').textContent = ''; $('btns').appendChild(b);
  }
  /* 화면 28 바로 열기(사용자 12-16 "앱을 킬때마다 불러오는게 너무 느려. 바로 화면이 나오도록 개선하자"):
     폰에 암호화해 둔 지난번 값으로 화면을 바로 보여 주고 그대로 쓸 수 있어요(옅게 막지 않아요). 서버 값이 오면
     - 같으면: 화면은 그대로, 서버 값이라는 표시만 바꿔요
     - 다르면: 손대지 않은 화면이면 조용히 새 값으로 다시 그려요. 적던 날짜의 값이 그대로면 적던 화면 그대로 뒤의 자료만 바꿔요.
       적던 날짜의 시트 값이 바뀌었으면 적던 값은 그대로 두고, 손을 떼거나 저장할 때 새 값으로 다시 맞춘 뒤 확인을 부탁해요
     시트에 쓰는 일(저장·목표·목표 비율)은 서버 값이 온 뒤에만 해요. 기다리는 동안 누르면 받자마자 이어서 해요 */
  var LP = null, pendFresh = null, pendTm = 0, keepCarry = null, WAIT_NOTE = '새 값 받는 중', SAVE_WAIT = '새 값을 받으면 바로 저장해요';
  function canon(v) {
    if (Array.isArray(v)) { return '[' + v.map(canon).join(',') + ']'; }
    if (v && typeof v === 'object') { return '{' + Object.keys(v).sort().filter(function (k) { return v[k] !== undefined; }).map(function (k) { return JSON.stringify(k) + ':' + canon(v[k]); }).join(',') + '}'; }
    return JSON.stringify(v === undefined ? null : v);
  }
  function cmpKey(d) { var o = {}; Object.keys(d || {}).forEach(function (k) { if (k !== 'manage' && k !== '__cache' && k !== 'sess') { o[k] = d[k]; } }); return canon(o); }
  function curKey(d, date) { /* 적던 날짜 하나에 쓰이는 값만: 자산 목록·그 날짜 줄(지난번 값 포함)·마지막 기록·그 날 메모 */
    if (!d || !date) { return ''; }
    var o = (Array.isArray(d.options) ? d.options : []).filter(function (x) { return x && x.date === date; })[0] || null;
    var m = d.memos && typeof d.memos === 'object' && has(d.memos, date) ? d.memos[date] : '';
    return canon({ a: d.assets, p: d.past, o: o ? optPlain(o) : null, l: d.last, m: m });
  }
  function optPlain(o) { var c = {}; Object.keys(o).forEach(function (k) { if (k !== 'memoNew') { c[k] = o[k]; } }); return c; } /* 화면에서 고치던 메모는 빼고 */
  function whenFresh(job) { /* 서버 값을 받는 중이면 받은 뒤로 미뤄요(같은 일은 마지막 것 하나만) */
    if (!(D && D.__cache && LP && !LP.done)) { return false; }
    LP.after = LP.after.filter(function (x) { return x.kind !== job.kind; }).concat([job]); return true;
  }
  function saveSnap() { return canon({ d: cur ? cur.date : '', t: touchedMap(), m: cur && typeof cur.memoNew === 'string' ? cur.memoNew : null }); }
  function atRest() {
    if (homeHold() || busy || popKind || dsOpen || qOpen || mgOpen || lockMode) { return false; }
    if (mode === 'home') { return true; }
    var s = steps[at];
    return mode === 'edit' && !edited && !typing && !(s && (s.op || s.qm));
  }
  /* 화면 39 다시 읽기: 서버 값을 언제 받았는지 기억해 두고, 10분이 넘었거나 날짜가 바뀌면 돌아올 때·저장하기 전에 새로 받아요.
     받는 동안은 '지난번 값'과 똑같이 다뤄서(D.__cache), 넣던 값은 그대로 두고 바뀐 것이 있으면 저장 전에 알려요 */
  var SEEN = new WeakMap(), OLD_MS = 600000;
  function seoulDay(t) { return Math.floor((t + 9 * 3600000) / 86400000); }
  function oldD(ms) { if (!D || D.__cache) { return false; } var t = SEEN.get(D); if (!t) { SEEN.set(D, Date.now()); return false; } return Date.now() - t > (ms || OLD_MS) || seoulDay(t) !== seoulDay(Date.now()); }
  function refresh() {
    if (!D || D.__cache || busy || lockMode || mode === 'load' || !authReady() || (LP && !LP.done)) { return false; }
    var lp = LP = { done: false, after: [], cj: cmpKey(D), tm: 0 }; pendFresh = null; clearTimeout(pendTm);
    D.__cache = SEEN.get(D) || Date.now();
    call({ action: 'load' }).then(function (res) {
      if (lp !== LP) { return; } lp.done = true;
      var after = lp.after; lp.after = [];
      if (res.ok) { takeSess(res); if (D && D.__cache) { freshIn(res.data, lp.cj, after); } if (mode === 'home') { qCheck(); } return; }
      if (res.error === 'network') { if (after.length || mode === 'edit') { offNote(); } return; }
      if (mode === 'home' && (res.error === 'session_gone' || (freeS() && res.error === 'pin_wrong'))) { closeMenu(); resetScreen(); handleFail(res, load); return; } /* 다른 폰에서 이 기기를 로그아웃시켰을 때: 보던 금액도 바로 치워요 */
      handleFail(res, function () { if (D) { delete D.__cache; SEEN.set(D, 1); refresh(); } });
    });
    return true;
  }
  function refreshOld() { if (oldD()) { refresh(); } }
  /* 화면 41: 그사이 시트에서 고친 값을 덮지 않게, 저장할 때는 1분 안에 받은 값이어야 해요. 기다리지 않게 마치기 직전 화면에서 미리 읽어 둬요 */
  var SAVE_MS = 60000;
  function guards() { return !!D && has(D, 'skips'); } /* 서버 21부터는 저장할 때 서버가 시트와 견줘 봐서, 미리 새로 읽지 않아도 돼요(더 빨라요) */
  function preRead() { if (mode === 'edit' && !busy && !guards() && oldD(SAVE_MS / 2)) { refresh(); } }
  function offNote() { var d0 = new Date(D.__cache + 9 * 3600000); say('인터넷이 없어요. ' + (d0.getUTCMonth() + 1) + '월 ' + d0.getUTCDate() + '일에 받은 값이에요', 'warn'); }
  function waitNoteOff() { var t = $('msg').textContent; if (t === WAIT_NOTE || t === SAVE_WAIT) { say(''); } }
  function dropCache(data) { /* 지난번 값 = 서버 값: 화면은 그대로 두고 서버 값으로 표시만 바꿔요 */
    delete D.__cache; SEEN.set(D, Date.now()); if (has(data, 'manage')) { D.manage = data.manage; } FLOW.take(data); remember(data); waitNoteOff(); menuAgain();
  }
  function menuAgain() { if (menuOpen) { fillMenu(); } } /* 메뉴가 열려 있으면 자산 관리 등을 새 값에 맞게 */
  function swapUnder(data) { /* 적던 날짜 값이 그대로일 때: 적던 화면(단계·적은 값)은 그대로, 뒤의 자료만 새 값으로 */
    var oc = cur, ns = oc && Array.isArray(data.options) ? data.options.filter(function (x) { return x && x.date === oc.date; })[0] : null;
    if (!ns) { return false; }
    if (typeof oc.memoNew === 'string') { ns.memoNew = oc.memoNew; }
    cur = ns; setD(data); waitNoteOff(); paintDday();
    $('homeBtn').disabled = !recList().length; if (chartsOpen) { animNext = false; draw(); } menuAgain();
    return true;
  }
  function applyFresh(data) { /* 손대지 않은 화면: 새 값으로 다시 그려요(보던 기록·날짜·자산 그대로). 다시 그릴 때 등장 움직임은 끄고(화면이 다시 튀지 않게), 바뀐 숫자만 촤르륵 */
    var app = $('app'); app.classList.add('quiet');
    try { applyData(data); waitNoteOff(); if (chartsOpen) { animNext = false; draw(); } menuAgain(); }
    finally { quietOff(app); }
  }
  function quietOff(app) {
    if (typeof requestAnimationFrame !== 'function') { app.classList.remove('quiet'); return; }
    requestAnimationFrame(function () { requestAnimationFrame(function () { app.classList.remove('quiet'); }); });
  }
  function freshIn(data, cj, after) {
    if (cj && cj === cmpKey(data)) { dropCache(data); }
    else if (atRest()) { applyFresh(data); }
    else if (mode === 'edit' && cur && curKey(JSON.parse(cj || '{}'), cur.date) === curKey(data, cur.date) && swapUnder(data)) { /* 적던 화면 그대로 */ }
    else { pendFresh = data; pendWatch(); }
    runAfter(after);
  }
  function runAfter(list) {
    (list || []).forEach(function (job) {
      if (job.kind === 'save') { if (mode === 'edit' && cur && !busy && saveSnap() === job.snap) { onSave(); } else { waitNoteOff(); } return; } /* 그사이 값을 바꿨으면 이어서 저장하지 않아요 */
      if (typeof job.fn === 'function') { job.fn(); }
    });
  }
  function pendWatch() { /* 다른 값을 쥐고 있는 동안: 손을 떼면(홈화면으로 감·창 닫음 등) 바로 새 값으로 */
    clearTimeout(pendTm);
    pendTm = setTimeout(function () { if (!pendFresh || !D || !D.__cache) { pendFresh = null; return; } if (atRest()) { var d = pendFresh; pendFresh = null; applyFresh(d); return; } pendWatch(); }, 500);
  }
  function flushPend() { /* 저장할 때: 쥐고 있던 새 값으로 다시 맞춰요. 지금 적는 날짜 값이 그대로면 그대로 이어서 저장 */
    if (!pendFresh) { return true; }
    var d = pendFresh; pendFresh = null; clearTimeout(pendTm);
    if (mode === 'edit' && cur && curKey(D, cur.date) === curKey(d, cur.date) && swapUnder(d)) { return true; }
    applyData(d); if (chartsOpen) { animNext = false; draw(); } menuAgain();
    say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요', 'warn');
    return false;
  }
  function initFresh(data) { /* 로그인 문제로 다시 불러온 뒤: 지난번 값으로 적던 값이 있으면 그대로 */
    var kc = keepCarry; keepCarry = null;
    if (kc && Date.now() - kc.at < 600000) { wantDate = kc.date; init(data, kc.map); return; }
    init(data);
  }
  function load() {
    withLogin(function () {
      var got = false, shown = false, lp = LP = { done: false, after: [], cj: '', tm: 0 };
      pendFresh = null; clearTimeout(pendTm);
      loading('불러오는 중'); say('');
      Promise.all([CACHE.get(), boxesLoad()]).then(function (z) {
        var c = z[0]; if (got || !c || mode !== 'load' || lp !== LP) { return; }
        shown = true; lp.cj = cmpKey(c); staleOn(false); init(c);
        lp.tm = setTimeout(function () { if (LP === lp && !lp.done && D && D.__cache && !$('msg').textContent) { say(WAIT_NOTE, 'wait'); } }, 1200); /* 금방 오면 알림 없이 */
      });
      call({ action: 'load' }).then(function (res) {
        if (lp !== LP) { return; } /* 로그아웃했거나 다시 불러오는 중이면 버려요 */
        got = true; lp.done = true; clearTimeout(lp.tm);
        var after = lp.after; lp.after = [];
        if (res.ok) {
          takeSess(res); staleOn(false);
          if (shown && D && D.__cache) { freshIn(res.data, lp.cj, after); qCheck(); return; }
          boxesLoad().then(function () { if (lp === LP) { initFresh(res.data); qCheck(); } }); return;
        }
        if (shown && D && D.__cache && res.error === 'network') { /* 인터넷이 안 될 때: 지난번 값으로 넣고 폰에 맡겨요(올릴 때 시트와 비교) */
          staleOn(false); offNote(); return;
        }
        if (shown && D && D.__cache && mode === 'edit' && edited && cur) { keepCarry = { date: cur.date, map: touchedMap(), at: Date.now() }; }
        staleOn(false); if (shown) { closeCharts(false); closeDates(); popClose(true); D = null; mode = 'load'; stage = ''; steps = []; cur = null; $('chartBtn').disabled = true; $('homeBtn').disabled = true; showBal(null, null, null, null); }
        haOff(); $('rows').textContent = '';
        setTitle('불러오지 못했어요', false);
        retryBtn();
        handleFail(res, load);
      });
    });
  }
  function init(data, carry) {
    mode = 'edit'; selAt = -1; wantAt = ''; setD(data);
    $('rows').classList.remove('hide'); /* 로그인 화면이 숨겨 둔 입력 칸을 다시 보여요 */
    $('chartBtn').disabled = false; $('homeBtn').disabled = !recList().length;
    /* 화면 25: 앱을 열면 홈화면(가장 최근 기록). 고치던 날짜로 돌아가야 할 때(되돌리기·이전·새 자료로 다시 그리기)와
       '기록하기' 바로가기(?go=input)는 입력 화면으로 바로 가요 */
    var wantIn = goWant === 'input'; if (wantIn) { goWant = ''; } /* 화면 28: 지난번 값으로도 바로 가요 */
    if (!carry && !wantDate && !wantReview && !wantIn && showHome()) { /* 홈화면 */ }
    else if (!D.options || !D.options.length) {
      steps = []; stage = ''; setTitle('기록할 날짜가 없어요', false); $('dday').textContent = '';
      $('rows').textContent = ''; $('btns').textContent = '';
      say('시트에 다음 날짜 줄이 없어요', 'warn'); syncGuard(); return;
    } else {
      var pick = nextPick();
      if (wantDate) { D.options.forEach(function (o, i) { if (o.date === wantDate) { pick = i; } }); wantDate = null; }
      openDate(pick, carry || null);
    }
    if (!trendBase && !has(D, 'trend')) { setTimeout(function () { getTrend(); }, 400); } /* 서버 15까지: 그래프 숫자를 따로 받아요 */
    if (goWant) { var gw = goWant; goWant = ''; if (gw === 'charts') { setTimeout(function () { openCharts('trend'); }, 60); } } /* A5: 홈 아이콘 길게 눌러 '그래프' */
  }
  /* A5 바로가기: ?go=charts(그래프) 또는 ?go=input(기록하기). 주소에서 바로 지워요(새로 고침해도 다시 열리지 않게) */
  var goWant = (function () { try { var m = /[?&]go=(charts|input)\b/.exec(location.search); if (!m) { return ''; } var u = location.pathname + location.search.replace(/([?&])go=(charts|input)&?/, '$1').replace(/[?&]$/, '') + location.hash; history.replaceState(history.state, '', u); return m[1]; } catch (x) { return ''; } })();
