  /* ---------- 자산 관리: 더하기·추가 취소·고치기(이름·분류·매달 넣는 돈)·빼기(종료일)·되살리기 ----------
     서버 버전 13이 D.manage를 보내 줘야 열려요. 시트에 실제로 쓰는 건 서버가 ASSET_EDIT를 켠 뒤에만이에요.
     화면 단계는 폰 뒤로 가기와 맞춰요: 목록(1) → 더하기·고치기(2) → 확인(3). */
  var mgOpen = false, mgView = 'list', mgBusy = false, mgEndFor = '', mgCancelArmed = false, mgUndo = null;
  var mgForm = null, mgErrs = {};
  var MG_LV = { list: 1, add: 2, edit: 2, check: 3 };
  var MG_SHARE = [{ v: '1', t: '전부 내 것' }, { v: '0.5', t: '반반' }, { v: '0', t: '부모님 것' }, { v: 'pct', t: '직접' }];
  function mgCats() { var M = mgM(); return M ? M.cats.concat(Array.isArray(M.debtCats) ? M.debtCats : []) : []; } /* 빚 분류는 서버 22부터 따로 와요 */
  function catDebt(c) { return isDebt({ name: '', cat: c }); }
  function mgM() { return D && D.manage && Array.isArray(D.manage.list) ? D.manage : null; }
  function nkey(s) { return String(s === null || s === undefined ? '' : s).replace(/\s+/g, ' ').trim().toLowerCase(); }
  function addDays(s, n) { var p = parts(s); return new Date(Date.UTC(p.y, p.m - 1, p.d + n)).toISOString().slice(0, 10); }
  function later(a, b) { return a > b ? a : b; }
  function mgSay(t, kind) { var m = $('mgMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function mgToast(text, undo) {
    var box = $('mgToast'); box.textContent = ''; mgUndo = undo || null;
    if (!text) { box.classList.add('hide'); return; }
    box.appendChild(el('span', '', text));
    if (undo) { var b = el('button', 'tb', '되돌리기'); b.type = 'button'; b.onclick = function () { var u = mgUndo; mgToast(''); if (u) { mgEnd(u.name, u.prev, true); } }; box.appendChild(b); }
    box.classList.remove('hide');
  }
  function assetOf(name) { var k = nkey(name); return (D && D.assets ? D.assets : []).filter(function (a) { return nkey(a.name) === k; })[0] || null; }
  function shareNow(a) { if (!a) { return 1; } return (a.ratioDate && D.today >= a.ratioDate) ? a.ratio2 : a.ratio; }
  function shareLast(a) { return !a ? 1 : a.ratioDate ? a.ratio2 : a.ratio; } /* 마지막으로 정해 둔 몫(앞으로 바뀔 몫까지) */
  function pctText(r) { var p = Math.round(r * 1000) / 10; return p === 100 ? '전부 내 것' : p === 0 ? '부모님 것' : '내 몫 ' + p + '%'; }
  /* 처음 입력 칸이 생기는 기록 날짜 */
  function firstRecord(start) { var o = (D.options || []).filter(function (x) { return x.date >= start; })[0]; return o ? o.date : ''; }
  function mgNameErr(raw, self) {
    var M = mgM(), max = (M && M.maxName) || 20, n = String(raw || '').replace(/\s+/g, ' ').trim();
    if (!n) { return '이름을 적어 주세요.'; }
    if (n.length > max) { return '이름은 ' + max + '자까지 돼요.'; }
    if (/[\u0000-\u001f\u007f]/.test(n)) { return '이름에 쓸 수 없는 글자가 있어요.'; }
    if (/^[=+\-@'"]/.test(n)) { return '이름은 = + - @ 따옴표로 시작할 수 없어요.'; }
    if (/\(종료\)$/.test(n)) { return "이름 끝에 '(종료)'는 쓸 수 없어요."; }
    var k = nkey(n), taken = D.assets.map(function (a) { return nkey(a.name); }).concat(M ? M.list.map(function (a) { return nkey(a.name); }) : []);
    if (taken.indexOf(k) >= 0 && k !== nkey(self)) { return '같은 이름이 이미 있어요. 다른 이름을 적어 주세요.'; }
    return '';
  }
  function startMin() { return D.last && D.last.date ? (guards() ? D.last.date : addDays(D.last.date, 1)) : ''; } /* 마지막 기록 날에 시작하려면 그날 금액도 함께 적어야 해요(서버 21부터 받아요) */
  function onLast(s) { return !!(D.last && D.last.date && s === D.last.date); }
  function monName(cat) { return catDebt(cat) ? '매달 갚는 돈' : '매달 넣는 돈'; }
  function mgFull() { return !!D && has(D, 'paused'); } /* 내 몫·시작일 고치기는 서버 22부터 */
  function mgEdits() { var M = mgM(); return !!M && M.list.length > 0 && has(M.list[0], 'monthly'); } /* 서버 21부터 */
  function startMax() { return addDays(D.today, 365); }
  function mgStartErr(s) {
    if (!YMD.test(s || '')) { return '시작일을 골라 주세요.'; }
    if (startMin() && s < startMin()) { return '시작일은 ' + dlong(startMin()) + '이나 그 뒤로 골라 주세요.'; }
    if (s > startMax()) { return '시작일은 1년 안으로 골라 주세요.'; }
    return '';
  }
  function mgRatio() {
    if (mgForm.share !== 'pct') { return Number(mgForm.share); }
    var t = String(mgForm.pct).replace(/[^0-9.]/g, '');
    if (!/^\d{1,3}(\.\d{1,2})?$/.test(t) || Number(t) > 100) { return NaN; }
    return Math.round(Number(t) * 100) / 10000;
  }
  function mgCheck() { /* 모두 맞으면 빈 객체 */
    var e = {}, M = mgM();
    var ne = mgNameErr(mgForm.name); if (ne) { e.name = ne; }
    if (!M || mgCats().indexOf(mgForm.cat) < 0) { e.cat = '분류를 골라 주세요.'; }
    if (isNaN(mgRatio())) { e.share = '0에서 100 사이 숫자로 적어 주세요.'; }
    var se = mgStartErr(mgForm.start); if (se) { e.start = se; }
    if (onLast(mgForm.start) && mgForm.value === null) { e.value = dshort(mgForm.start) + ' 금액을 적어 주세요.'; }
    return e;
  }
  function mgFresh() {
    var st = D.next && D.next >= startMin() && D.next <= startMax() ? D.next : later(D.today, startMin());
    mgForm = { name: '', cat: '', share: '1', pct: '', start: st, monthly: null, value: null }; mgErrs = {};
  }
  /* 화면 단계 */
  function mgPush(v) { mgView = v; guardLater(); mgRender(true); }
  var mgLeft = null; /* 저장하지 않고 나온 입력. 다시 열면 이어서 */
  function mgBack() { if (mgView === 'check') { mgView = mgForm && mgForm.edit ? 'edit' : 'add'; } else { mgLeft = mgForm; mgView = 'list'; } mgEndFor = ''; guardLater(); mgRender(true); }
  function openMg() {
    if (!D || mgOpen || lockMode || !mgM()) { if (D && !mgM()) { say('서버를 새 버전으로 올리면 자산을 더하고 뺄 수 있어요', 'warn'); } return; }
    mgOpen = true; mgVia = viaTake(); mgView = 'list'; mgEndFor = ''; mgCancelArmed = false; mgBusy = false; mgForm = null;
    mgSay(''); mgToast('');
    unshut('mg'); $('app').setAttribute('aria-hidden', 'true');
    guardLater();
    mgRender(false);
    $('mgClose').focus();
  }
  function mgOut() { var v = mgVia; closeMg(); viaBack(v); }
  function closeMg() {
    if (!mgOpen) { return; } mgVia = '';
    if (mgView !== 'list') { mgLeft = mgForm; } mgOpen = false; mgBusy = false; guardLater();
    shut('mg'); if (!lockMode) { $('app').removeAttribute('aria-hidden'); }
    $('menuBtn').focus();
    if (matBack) { matBack = false; matAsked = false; if (mode === 'edit') { matSoon(); } } /* 새 자산을 만들고 왔으면 만기된 돈을 이어서 */
  }
  function mgDisable(on) { Array.prototype.forEach.call(document.querySelectorAll('#mg button, #mg input'), function (b) { if (b.id !== 'mgClose') { b.disabled = on || b.dataset.off === '1'; } }); }
  /* 서버에 쓰기: 성공하면 새 자료로 입력 화면까지 다시 그려요. 연결이 끊기면 결과를 모르니 목록을 다시 받아요. */
  function mgCall(body, done, before) {
    if (mgBusy) { return; }
    if (!S && !tokenFresh()) { closeMg(false); withLogin(openMg); return; } /* 구글 로그인 칸은 이 화면 밑에 있어서, 닫고 로그인한 뒤 다시 열어요 */
    var run = function () {
      if (!mgOpen) { return; }
      mgBusy = true; mgDisable(true); mgToast(''); mgSay('시트에 적는 중이에요');
      call(body).then(function (res) {
        mgBusy = false;
        if (res.ok && before) { before((res.data && res.data.did) || {}); }
        if (!mgOpen) { if (res.ok && res.data) { applyData(res.data); } return; }
        if (res.ok && res.data) { applyData(res.data); mgSay(''); done((res.data && res.data.did) || {}); return; }
        if (AUTH_ERR.test(res.error)) { mgSay(''); closeMg(false); handleFail(res, openMg); return; }
        mgRender(false);
        if (res.error === 'network') { mgSay('연결이 끊겨서 시트에 적혔는지 몰라요. 목록을 다시 불러올게요', 'warn'); mgReload(); return; }
        mgSay(failText(res), 'bad');
      });
    };
    withLogin(run);
  }
  function mgReload() {
    call({ action: 'load' }).then(function (res) {
      if (!res.ok || !res.data) { mgSay('목록을 못 불러왔어요. 닫았다 다시 열어 주세요', 'bad'); return; }
      applyData(res.data);
      if (mgOpen) { mgView = 'list'; mgRender(false); mgSay('다시 불러왔어요. 바뀌었는지 목록에서 확인해 주세요', 'warn'); }
    });
  }
  /* 새 자료로 입력 화면을 다시 그려도, 고르던 날짜와 이미 적은 값은 이름으로 찾아 그대로 둬요 */
  function applyData(data) {
    if (mode === 'home') { var hd = homeList()[homeK]; setD(data); showHome(hd ? hd.date : -1); return; } /* 홈화면: 보던 기록 그대로 새 값으로 */
    if (mode !== 'edit' || !cur) { setD(data); return; }
    var carry = edited ? touchedMap() : null, onName = stage === 'step' && steps[at] ? steps[at].a.name : '', wasReview = stage === 'review', onList = viaList, onIn = stepIn;
    var mk = typeof cur.memoNew === 'string' ? cur.memoNew : null, me = edited;
    var led = wasReview && !me && !cur.recorded && !cur.old, pad = !!LED; if (led) { ledAt = LED && steps[LED.j] ? steps[LED.j].a.name : ''; } /* 화면 48: 기록 화면을 열자마자 새 값이 오면, 처음 연 것과 똑같이 다시(채워 둔 값과 숫자판까지). 전에는 숫자판이 사라지고 '그사이 넣은 돈'을 또 물었어요 */
    wantDate = cur.date; wantReview = wasReview && !led; init(data, carry || (me ? {} : null));
    if (me && mode === 'edit' && cur) { edited = true; if (mk !== null) { cur.memoNew = mk; if (stage === 'review') { showReview(); } } }
    if (led && !pad && LED) { ledShut(); }
    if (onName) { steps.forEach(function (x, j) { if (x.a.name === onName && (j !== at || stage !== 'step')) { viaList = onList; stepIn = onIn; showStep(j); } }); } /* 보던 자산 그대로 */
  }
  function mgEnd(name, date, isUndo) {
    var a = mgM() ? mgM().list.filter(function (x) { return x.name === name; })[0] : null;
    var prev = a ? a.end : '';
    mgCall({ action: 'assetEnd', name: name, date: date }, function (did) {
      mgList();
      var now = did.now !== undefined ? did.now : date, was = did.prev !== undefined ? did.prev : prev;
      if (isUndo) { mgSay('되돌렸어요'); return; }
      var t = "'" + name + "' " + (now === '' ? '되살렸어요' : was ? '종료일 바꿨어요' : '뺐어요');
      mgToast(t, { name: name, prev: was });
    });
  }
  var mgWas = 'list';
  function mgRender(focus) {
    var lv = { list: 0, add: 1, edit: 1, check: 2 }, dir = lv[mgView] > lv[mgWas] ? 'F' : lv[mgView] < lv[mgWas] ? 'B' : '', bd = $('mgBody'); mgWas = mgView; if (dir) { bd.removeAttribute('data-sw'); void bd.offsetWidth; bd.setAttribute('data-sw', dir); }
    var body = $('mgBody'), btns = $('mgBtns'); body.textContent = ''; btns.textContent = '';
    var M = mgM();
    $('mgT').textContent = mgView === 'add' ? '자산 더하기' : mgView === 'edit' ? '자산 고치기' : mgView === 'check' ? '이렇게 더할까요?' : '자산';
    if (!M) { body.appendChild(el('p', 'mgNote', '서버를 새 버전으로 올리면 여기서 자산을 더하고 뺄 수 있어요.')); return; }
    if (mgView === 'add') { mgRenderAdd(body, btns, focus); return; }
    if (mgView === 'edit') { mgRenderEdit(body, btns, focus); return; }
    if (mgView === 'check') { if (Object.keys(mgCheck()).length) { mgView = 'add'; mgRenderAdd(body, btns, focus); return; } mgRenderCheck(body, btns, focus); return; }
    mgRenderList(body, btns, focus);
  }
  function mgBtn(text, cls, onClick, off) { var b = el('button', cls, text); b.type = 'button'; b.onclick = onClick; if (off) { b.disabled = true; b.dataset.off = '1'; } return b; }
  function mgRenderList(body, btns, focus) {
    var M = mgM(), ref = D.next || D.today, off = !M.on;
    if (off) { body.appendChild(el('p', 'mgNote', '아직 준비 중이에요')); }
    var list = M.list.slice().sort(function (x, y) { return x.slot - y.slot; }), lr = liveDay() || recList().pop(), am = Object.create(null); if (lr) { D.assets.forEach(function (a, i) { am[a.name] = num(lr.vals[i]); }); }
    var live = list.filter(function (a) { return !(a.end && a.end < ref); }), done = list.filter(function (a) { return a.end && a.end < ref; });
    var group = function (title, items, ended) {
      if (!items.length) { return; }
      if (title) { body.appendChild(el('h2', 'mgH', title)); }
      var ul = el('ul', 'mgList'); body.appendChild(ul);
      items.forEach(function (a) {
        var li = el('li', 'mgRow'), isNew = M.cancel === a.name;
        var txt = el('div', 'mgTxt'), nm = el('div', 'mgName');
        nm.appendChild(aIco(a.name)); nm.appendChild(el('span', 'nm', a.name));
        if (isNew) { nm.appendChild(el('span', 'tag', '방금 더함')); }
        txt.appendChild(nm);
        var bits = []; /* 분류는 고치기에서. 줄에는 이 자산만의 것(몫·매달·끝나는 날) */
        var sh = shareNow(assetOf(a.name)); if (sh !== 1) { bits.push(pctText(sh)); }
        if (a.monthly > 0) { bits.push('매달 ' + (catDebt(a.cat) ? '−' : '+') + short(a.monthly)); }
        if (a.end) { bits.push(ended ? dnear(a.end) + ' 끝남' : dnear(a.end) + '까지'); }
        var sub = el('div', 'mgSub'); /* 조각마다 한 덩어리로: 줄이 바뀌어도 날짜가 둘로 갈라지지 않게 */
        bits.forEach(function (b, bi) { if (bi) sub.appendChild(document.createTextNode(' · ')); sub.appendChild(el('span', '', b)); });
        if (bits.length) { txt.appendChild(sub); }
        li.appendChild(txt); if (!isNew && !ended && am[a.name]) { li.appendChild(el('span', 'mgV', vF(am[a.name]))); }
        if (isNew) {
          li.appendChild(mgBtn(mgCancelArmed ? '한 번 더 눌러 취소' : '추가 취소', 'mgB warn', function () {
            if (!mgCancelArmed) { mgCancelArmed = true; mgRender(false); return; }
            mgCancelArmed = false;
            mgCall({ action: 'assetCancel', name: a.name }, function () { mgView = 'list'; mgRender(false); mgSay("'" + a.name + "' 취소했어요"); });
          }, off));
        } else if (ended) {
          li.appendChild(mgBtn('되살리기', 'mgB', function () { mgEnd(a.name, '', false); }, off));
        } else if (mgEdits()) {
          var eb = mgBtn('고치기', 'mgB go', function () { var r0 = shareLast(assetOf(a.name)), sf = shareForm(r0); if (mgLeft && mgLeft.edit === a.name) { mgForm = mgLeft; } else { mgForm = { edit: a.name, name: a.name, cat: a.cat || '', monthly: a.monthly || null, share: sf.share, pct: sf.pct, ratio0: r0, when: 'date', from: D.next || D.today, start: a.start || '' }; } mgErrs = {}; mgCancelArmed = false; mgSay(''); mgToast(''); mgPush('edit'); }, off);
          eb.setAttribute('aria-label', a.name + ' 고치기'); li.appendChild(eb);
        } else {
          li.appendChild(mgBtn(a.end ? '종료일' : '빼기', 'mgB', function () { mgEndFor = mgEndFor === a.name ? '' : a.name; mgCancelArmed = false; mgSay(''); mgRender(false); var d = $('mgEndD'); if (d) { d.focus(); } }, off));
        }
        ul.appendChild(li);
        if (mgEndFor === a.name && !off) { ul.appendChild(mgEndPanel(a)); }
      });
    };
    group('', live, false);
    group('끝난 자산', done, true);
    var add = mgBtn('자산 더하기', 'save', function () { if (mgLeft && !mgLeft.edit) { mgForm = mgLeft; mgErrs = {}; } else { mgFresh(); } mgEndFor = ''; mgCancelArmed = false; mgSay(''); mgToast(''); mgPush('add'); }, off || M.free <= 0 || !M.cats.length);
    btns.appendChild(add);
    var foot = M.free <= 0 ? '자산 칸이 다 찼어요' : M.free <= 5 ? '남은 칸 ' + M.free + '개' : '';
    if (foot) { body.appendChild(el('p', 'mgFine', foot)); }
    if (focus) { var h1 = body.querySelector('button') || add; if (h1 && !h1.disabled) { h1.focus(); } }
  }
  function mgEndPanel(a, btns) { /* btns가 있으면(고치기 화면) 버튼은 맨 아래 칸에 */
    var box = el(btns ? 'div' : 'li', 'mgEdit'), min = later(a.start || '', a.lastVal || '');
    var def = a.end || later(D.today, min);
    var lab = el('label', 'fl', '마지막으로 기록할 날'); lab.htmlFor = 'mgEndD'; box.appendChild(lab);
    var inp = document.createElement('input'); inp.type = 'date'; inp.id = 'mgEndD'; inp.className = 'fi'; inp.value = def; if (min) { inp.min = min; } box.appendChild(inp);
    var help = el('p', 'fh'); box.appendChild(help);
    var err = el('p', 'fe'); err.id = 'mgEndE'; box.appendChild(err);
    var explain = function () {
      var d = inp.value; err.textContent = ''; inp.removeAttribute('aria-invalid');
      if (!YMD.test(d)) { help.textContent = ''; return; }
      var nx = D.next || '';
      help.textContent = (nx && d < nx ? dshort(nx) + '부터 빠져요' : dlong(d) + ' 뒤부터 빠져요');
    };
    inp.addEventListener('input', explain); explain();
    var row = el('div', 'pair');
    row.appendChild(mgBtn(a.end ? '종료일 지우기' : '취소', 'ghost', function () { if (a.end) { mgEnd(a.name, '', false); } else { mgEndFor = ''; mgRender(false); } }, false));
    row.appendChild(mgBtn(a.end ? '종료일 바꾸기' : '빼기', 'save', function () {
      var d = inp.value, e = '';
      if (!YMD.test(d)) { e = '날짜를 골라 주세요.'; }
      else if (a.start && d < a.start) { e = '시작일(' + dlong(a.start) + ')이나 그 뒤로 골라 주세요.'; }
      else if (a.lastVal && d < a.lastVal) { e = dlong(a.lastVal) + '에 적힌 값이 있어서, 그날이나 그 뒤로 골라 주세요.'; }
      else if (d === a.end) { e = '지금 종료일과 같아요.'; }
      if (e) { err.textContent = e; inp.setAttribute('aria-invalid', 'true'); inp.setAttribute('aria-describedby', 'mgEndE'); inp.focus(); return; }
      mgEnd(a.name, d, false);
    }));
    (btns || box).appendChild(row);
    return box;
  }
  function chips(name, items, val, onPick) {
    var g = el('div', 'chips'); g.setAttribute('role', 'group'); g.setAttribute('aria-label', name);
    items.forEach(function (it) {
      var b = el('button', 'chip', it.t); b.type = 'button'; b.setAttribute('aria-pressed', it.v === val ? 'true' : 'false');
      b.onclick = function () { onPick(it.v); }; g.appendChild(b);
    });
    return g;
  }
  function field(body, label, id, errKey) {
    var f = el('div', 'fld'); var l = el('label', 'fl', label); if (id) { l.htmlFor = id; } else { l = el('div', 'fl', label); } f.appendChild(l); body.appendChild(f);
    var e = el('p', 'fe', mgErrs[errKey] || ''); e.id = 'mgE_' + errKey;
    return { f: f, err: e };
  }
  function fName(body, self) { /* 이름 칸(더하기·고치기) */
    var max = mgM().maxName || 20, F = field(body, '이름', 'mgName', 'name'), nb = el('div', 'fiWrap');
    var name = document.createElement('input'); name.type = 'text'; name.id = 'mgName'; name.className = 'fi'; name.maxLength = max; name.autocomplete = 'off'; name.setAttribute('enterkeyhint', 'done'); name.spellcheck = false;
    name.value = mgForm.name; name.placeholder = catDebt(mgForm.cat) ? '예: 학자금 대출' : '예: 주택청약 2';
    var cnt = el('span', 'cnt'); cnt.setAttribute('aria-hidden', 'true');
    var sync = function () { cnt.textContent = name.value.length + '/' + max; };
    name.addEventListener('input', function () { mgForm.name = name.value; sync(); if (mgErrs.name) { delete mgErrs.name; F.err.textContent = ''; name.removeAttribute('aria-invalid'); } });
    name.addEventListener('blur', function () { var e = mgForm.name.trim() ? mgNameErr(mgForm.name, self) : ''; if (e) { mgErrs.name = e; F.err.textContent = e; name.setAttribute('aria-invalid', 'true'); } });
    name.addEventListener('keydown', function (ev) { if (ev.key === 'Enter') { ev.preventDefault(); name.blur(); } });
    sync(); nb.appendChild(name); nb.appendChild(cnt); F.f.appendChild(nb); F.f.appendChild(F.err);
    if (mgErrs.name) { name.setAttribute('aria-invalid', 'true'); }
    name.setAttribute('aria-describedby', F.err.id); return name;
  }
  function fCat(body, was) { /* 분류 칸 */
    var cats = mgCats(), C = field(body, '분류', '', 'cat'); if (was) { cats = cats.filter(function (c) { return catDebt(c) === catDebt(was); }); /* 빚과 다른 분류는 시트 값의 부호가 달라서 서로 바꿀 수 없어요 */ if (cats.indexOf(was) < 0) { cats = [was].concat(cats); } }
    C.f.appendChild(chips('분류', cats.map(function (c) { return { v: c, t: c }; }), mgForm.cat, function (v) { mgForm.cat = v; delete mgErrs.cat; mgRender(false); var p = body.querySelector('[aria-label="분류"] [aria-pressed="true"]'); if (p) { p.focus(); } }));
    if (was && mgForm.cat !== was) { C.f.appendChild(el('p', 'fh', '지난 그래프도 새 분류로 바뀌어요')); }
    if (!was && catDebt(mgForm.cat)) { C.f.appendChild(el('p', 'fh', '남은 빚을 그대로 적으면 순자산에서 빠져요')); }
    C.f.appendChild(C.err);
  }
  function fWon(body, label, id, k, ph) { /* 금액 칸 */
    var W = field(body, label, id, k), w = el('div', 'fiWrap'), inp = document.createElement('input'), h = el('p', 'fh');
    inp.type = 'text'; inp.inputMode = 'numeric'; inp.id = id; inp.className = 'fi'; inp.autocomplete = 'off'; inp.placeholder = ph; setVal(inp, mgForm[k]);
    var sync = function () { h.textContent = mgForm[k] ? kr(mgForm[k]) : ''; };
    inp.addEventListener('input', function () { mgForm[k] = readVal(inp); setVal(inp, mgForm[k]); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} sync(); if (mgErrs[k]) { delete mgErrs[k]; W.err.textContent = ''; } });
    sync(); w.appendChild(inp); w.appendChild(el('span', 'cnt', '원')); W.f.appendChild(w); W.f.appendChild(h); W.f.appendChild(W.err); inp.setAttribute('aria-describedby', W.err.id); return inp;
  }
  function fShare(body) { /* 내 몫 칸(더하기·고치기) */
    var R = field(body, '순자산에 넣을 몫', '', 'share');
    R.f.appendChild(chips('순자산에 넣을 몫', MG_SHARE, mgForm.share, function (v) { mgForm.share = v; delete mgErrs.share; mgRender(false); var p = v === 'pct' ? $('mgPct') : body.querySelector('[aria-label="순자산에 넣을 몫"] [aria-pressed="true"]'); if (p) { p.focus(); } }));
    if (mgForm.share === 'pct') {
      var pw = el('div', 'fiWrap pctWrap');
      var pct = document.createElement('input'); pct.type = 'text'; pct.id = 'mgPct'; pct.className = 'fi'; pct.inputMode = 'decimal'; pct.setAttribute('inputmode', 'decimal'); pct.autocomplete = 'off'; pct.value = mgForm.pct; pct.setAttribute('aria-label', '내 몫 퍼센트'); pct.placeholder = '0~100';
      pct.addEventListener('input', function () { mgForm.pct = pct.value; if (mgErrs.share) { delete mgErrs.share; R.err.textContent = ''; } });
      pw.appendChild(pct); pw.appendChild(el('span', 'cnt', '%')); R.f.appendChild(pw);
      pct.setAttribute('aria-describedby', R.err.id);
    }
    R.f.appendChild(R.err);
    return R;
  }
  function shareForm(r) { var t = String(r); return r === 1 || r === 0.5 || r === 0 ? { share: t, pct: '' } : { share: 'pct', pct: String(Math.round(r * 1e4) / 100) }; }
  /* 고치기 화면의 내 몫: 언제부터 바뀌는지도 함께. 시트에는 바뀌는 날을 한 번만 적을 수 있어서, 이미 바뀐 자산은 그날의 몫만 고쳐요 */
  function fShareEdit(body, a) {
    var o = assetOf(a.name); if (!o) { return; } fShare(body);
    if (isNaN(mgRatio()) || mgRatio() === mgForm.ratio0) { return; }
    var used = !!o.ratioDate && !!(D.last && o.ratioDate <= D.last.date), F = field(body, '언제부터', '', 'from');
    F.f.appendChild(chips('언제부터', (used ? [{ v: 'date', t: dlong(o.ratioDate) + '부터' }] : [{ v: 'date', t: '날짜를 정해서' }]).concat([{ v: 'all', t: '처음부터' }]), mgForm.when, function (v) { mgForm.when = v; mgRender(false); }));
    if (mgForm.when === 'date' && !used) { var d = document.createElement('input'); d.type = 'date'; d.className = 'fi'; d.id = 'mgFrom'; d.value = mgForm.from; d.setAttribute('aria-label', '몫이 바뀌는 날'); d.addEventListener('input', function () { mgForm.from = d.value; if (mgErrs.from) { delete mgErrs.from; F.err.textContent = ''; } }); F.f.appendChild(d); }
    if (used) { mgForm.from = o.ratioDate; }
    F.f.appendChild(el('p', 'fh', mgForm.when === 'all' ? '지난 순자산도 이 몫으로 다시 셈돼요' : '그 앞 기록은 그대로예요')); F.f.appendChild(F.err);
  }
  function fStartEdit(body, a) {
    var T = field(body, '시작일', 'mgStart', 'start'), st = document.createElement('input'); st.type = 'date'; st.id = 'mgStart'; st.className = 'fi'; st.value = mgForm.start; st.max = a.end || startMax();
    st.addEventListener('input', function () { mgForm.start = st.value; if (mgErrs.start) { delete mgErrs.start; T.err.textContent = ''; } }); T.f.appendChild(st); T.f.appendChild(T.err);
  }
  /* 고치기: 바뀐 것만 보내요. 매달 넣는 돈은 다음 기록부터 쓰이고, 지난 분석은 그대로예요 */
  function mgRenderEdit(body, btns, focus) {
    var a = mgM().list.filter(function (x) { return x.name === mgForm.edit; })[0]; if (!a) { mgView = 'list'; mgRender(focus); return; }
    if (mgEndFor === a.name) { body.appendChild(mgEndPanel(a, btns)); $('mgT').textContent = a.end ? '종료일' : '자산 빼기'; return; }
    fName(body, a.name); fCat(body, a.cat); fWon(body, monName(mgForm.cat), 'mgMon', 'monthly', '없으면 비워 두세요'); if (mgFull()) { fShareEdit(body, a); fStartEdit(body, a); }
    body.appendChild(mgBtn(a.end ? dlong(a.end) + '까지 기록' : '이 자산 빼기', 'ghost wide danger', function () { mgEndFor = a.name; mgSay(''); mgRender(false); $('mgEndD').focus(); }, !mgM().on));
    var row = el('div', 'one');
    row.appendChild(mgBtn('저장', 'save', function () {
      var nm = mgForm.name.replace(/\s+/g, ' ').trim(), set = {}, e = mgNameErr(nm, a.name);
      if (!e && nm !== a.name && Q.count()) { e = '맡긴 기록을 먼저 올린 뒤에 바꿀 수 있어요.'; }
      if (e) { mgErrs.name = e; mgRender(false); $('mgName').focus(); return; }
      if (nm !== a.name) { set.name = nm; } if (mgForm.cat !== a.cat) { set.cat = mgForm.cat; } if ((mgForm.monthly || 0) !== (a.monthly || 0)) { set.monthly = mgForm.monthly || 0; }
      if (mgFull()) {
        var r = mgRatio(); if (isNaN(r)) { mgErrs.share = '0에서 100 사이 숫자로 적어 주세요.'; mgRender(false); return; }
        if (r !== mgForm.ratio0) { if (mgForm.when === 'date' && !YMD.test(mgForm.from || '')) { mgErrs.from = '날짜를 골라 주세요.'; mgRender(false); return; } set.ratio = { v: r, from: mgForm.when === 'all' ? '' : mgForm.from }; }
        if (mgForm.start !== a.start) { if (!YMD.test(mgForm.start)) { mgErrs.start = '시작일을 골라 주세요.'; mgRender(false); $('mgStart').focus(); return; } set.start = mgForm.start; }
      }
      if (!Object.keys(set).length) { mgSay('바꾼 것이 없어요', 'warn'); return; }
      mgCall({ action: 'assetEdit', name: a.name, set: set }, function (did) { mgList(); mgSay("'" + (did.now || nm) + "' 고쳤어요"); }, function (did) { if (did.now && did.now !== a.name) { renamed(a.name, did.now); } });
    }, !mgM().on));
    btns.appendChild(row);
    if (focus) { $('mgClose').focus(); } /* 이름 칸에 두면 폰에서 자판이 바로 올라와요 */
  }
  function mgList() { /* 저장한 뒤 목록으로(폰 뒤로 가기 기록도 함께) */
    mgForm = null; mgEndFor = ''; mgLeft = null; mgView = 'list'; guardLater(); mgRender(false);
  }
  function renamed(from, to) { /* 이 폰에 이름으로 적어 둔 것: 순서·아이콘·넣은 돈·넣던 값 */
    var mv = function (o) { if (has(o, from)) { o[to] = o[from]; delete o[from]; } }, mats = function (m) { mv(m); Object.keys(m || {}).forEach(function (k) { m[k].rows.forEach(function (r) { if (r.to === from) { r.to = to; } }); }); };
    var o = ordGet(); if (o.indexOf(from) >= 0) { ordSet(o.map(function (n) { return n === from ? to : n; })); }
    var ic = icoPicked(from); if (ic) { icoSet(from, null); icoSet(to, ic); }
    FLOW.rename(from, to);
    Object.keys(DR).forEach(function (d) { var e = DR[d]; mv(e.v); mv(e.base || {}); mv(e.mv || {}); mats(e.mat); if (e.on === from) { e.on = to; } }); DRAFT.save();
    steps.forEach(function (s) { if (s.a.name === from) { s.a.name = to; } if (s.mv) { s.mv.L.forEach(function (x) { if (x.n === from) { x.n = to; } }); } }); mats(matDone);
  }
  function mgRenderAdd(body, btns, focus) {
    var name = fName(body, ''); fCat(body, '');
    fShare(body);
    /* 시작일 */
    var T = field(body, '시작일', 'mgStart', 'start');
    var st = document.createElement('input'); st.type = 'date'; st.id = 'mgStart'; st.className = 'fi'; st.value = mgForm.start; if (startMin()) { st.min = startMin(); } st.max = startMax();
    var sh = el('p', 'fh');
    var sx = function () { var fr = YMD.test(mgForm.start) ? firstRecord(mgForm.start) : ''; sh.textContent = !YMD.test(mgForm.start) ? '' : fr ? dshort(fr) + '부터 입력해요' : dlong(mgForm.start) + ' 뒤부터 입력해요'; };
    st.addEventListener('input', function () { var was = onLast(mgForm.start); mgForm.start = st.value; if (was !== onLast(st.value)) { mgRender(false); $('mgStart').focus(); return; } sx(); if (mgErrs.start) { delete mgErrs.start; T.err.textContent = ''; st.removeAttribute('aria-invalid'); } });
    sx(); T.f.appendChild(st); T.f.appendChild(sh); T.f.appendChild(T.err);
    if (mgErrs.start) { st.setAttribute('aria-invalid', 'true'); }
    st.setAttribute('aria-describedby', T.err.id);
    if (onLast(mgForm.start)) { fWon(body, dshort(mgForm.start) + (catDebt(mgForm.cat) ? ' 남은 빚' : ' 금액'), 'mgVal', 'value', '이미 적은 날이라 그날 금액이 필요해요'); }
    if (mgEdits()) { fWon(body, monName(mgForm.cat), 'mgMon', 'monthly', '없으면 비워 두세요'); }
    var row = el('div', 'one');
    row.appendChild(mgBtn('다음', 'save', function () {
      mgErrs = mgCheck();
      var keys = ['name', 'cat', 'share', 'start', 'value'].filter(function (k) { return mgErrs[k]; });
      if (keys.length) { mgRender(false); var go = { name: 'mgName', start: 'mgStart', value: 'mgVal', share: mgForm.share === 'pct' ? 'mgPct' : '' }[keys[0]]; var t = go ? $(go) : body.querySelector('.fe:not(:empty)'); if (t) { if (!go) { t.setAttribute('tabindex', '-1'); } t.focus(); } return; }
      mgForm.name = mgForm.name.replace(/\s+/g, ' ').trim();
      mgPush('check');
    }));
    btns.appendChild(row);
    if (focus) { name.focus(); }
  }
  function mgRenderCheck(body, btns, focus) {
    var r = mgRatio(), fr = firstRecord(mgForm.start);
    var dl = el('dl', 'sum'), more = []; if (onLast(mgForm.start)) { more.push([dshort(mgForm.start) + (catDebt(mgForm.cat) ? ' 남은 빚' : ' 금액'), fmt(mgForm.value) + '원']); } if (mgForm.monthly) { more.push([monName(mgForm.cat), fmt(mgForm.monthly) + '원']); }
    [['이름', mgForm.name], ['분류', mgForm.cat], ['순자산에 넣을 몫', r === 1 ? '전부(100%)' : r === 0 ? '없음, 부모님 것(0%)' : Math.round(r * 10000) / 100 + '%'], ['시작일', dlong(mgForm.start)], ['입력 칸', fr ? dshort(fr) + ' 기록부터' : dlong(mgForm.start) + ' 뒤 첫 기록부터']].concat(more).forEach(function (p) {
      var d = el('div'); d.appendChild(el('dt', '', p[0])); d.appendChild(el('dd', '', p[1])); dl.appendChild(d);
    });
    body.appendChild(dl);
    var row = el('div', 'pair');
    row.appendChild(mgBtn('고치기', 'ghost', mgBack));
    var go = mgBtn('더하기', 'save', function () {
      var f = { name: mgForm.name, cat: mgForm.cat, ratio: r, start: mgForm.start }; if (onLast(f.start)) { f.value = mgForm.value; } if (mgForm.monthly) { f.monthly = mgForm.monthly; }
      mgCall({ action: 'assetAdd', asset: f }, function (did) {
        var nm = did.name || f.name;
        mgList();
        mgSay("'" + nm + "' 더했어요");
      });
    }, !mgM().on);
    row.appendChild(go);
    btns.appendChild(row);
    if (focus) { go.focus(); }
  }
  $('mgClose').onclick = function () { if (mgBusy) { return; } if (mgView === 'list') { mgOut(); } else if (mgEndFor && mgView === 'edit') { mgEndFor = ''; mgSay(''); mgRender(true); } else { mgBack(); } }; /* 머리의 ‹ 하나로 한 겹씩 */
  document.addEventListener('keydown', function (e) { if (mgOpen && !lockMode && e.key === 'Escape') { if (mgView !== 'list') { mgBack(); } else { mgOut(); } } });

