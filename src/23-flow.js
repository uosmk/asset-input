  /* A3 메모: 날짜마다 한 줄(40자). 확인 화면에서 남기고, 저장할 때 같이 보내요(값을 안 바꿔도 메모만 저장돼요) */
  function openMemo() {
    if (!cur || busy) { return; }
    popOpen('memo', dshort(cur.date) + ' 메모', function (body, btns) {
      var inp = el('input', 'gin'); inp.id = 'memoIn'; inp.setAttribute('aria-label', '메모 한 줄, 40자까지'); inp.placeholder = '예: 보너스 들어옴'; inp.type = 'text'; inp.maxLength = 40; inp.setAttribute('maxlength', '40'); inp.autocomplete = 'off'; inp.setAttribute('autocomplete', 'off'); inp.setAttribute('enterkeyhint', 'done');
      inp.value = memoNow(); body.appendChild(inp);
      var hint = el('p', 'ghint', ''); hint.id = 'memoHint'; body.appendChild(hint);
      var paint = function () { var t = memoClean(inp.value); hint.textContent = t.length + '/40'; };
      inp.addEventListener('input', paint); paint();
      var ok = function () { cur.memoNew = memoClean(inp.value); edited = true; confirmArmed = false; earlyArmed = false; buzz(8); popClose(true); showReview(); try { $('memoRow').focus(); } catch (x) {} };
      inp.addEventListener('keydown', function (e) { if (e.key !== 'Enter') { return; } e.preventDefault(); if (e.isComposing) { /* 한글 조합 중 Enter: 마지막 글자가 들어간 뒤에 정해요 */ var once = function () { inp.removeEventListener('compositionend', once); setTimeout(ok, 0); }; inp.addEventListener('compositionend', once); return; } ok(); });
      var row = el('div', 'pair gb'); /* 닫기는 머리에 하나만(22.8 점검: 닫기 두 개) */
      if (memoNow()) { row.appendChild(popBtn('지우기', 'ghost danger', function () { inp.value = ''; ok(); })); }
      row.appendChild(popBtn('확인', 'save', ok));
      btns.appendChild(row);
    });
  }

  /* 넣은 돈과 시세·이자(화면 41에서 셈법을 바로잡음). 자산마다 '그사이 넣은(뺀) 돈'을 정하고, 남은 변화가 시세·이자예요.
     1) 직접 적은 넣은 돈이 있으면 그 금액 2) 새로 생긴 자산은 전부 넣은 돈, 끝나거나 0원이 된 자산은 전부 뺀 돈
     3) 현금(통장)은 바뀐 만큼 전부 넣거나 쓴 돈 4) 매달 넣는 자산은 매달 금액 × 지난 달 수 5) 나머지는 0
     그래서 통장에서 빼서 비트코인을 사면 −와 +가 서로 지워져요 */
  function isCash(a) { return /현금|통장|입출금/.test(a.cat || ''); } /* 분류는 자산마다 함께 와요(지난번 값·끝난 자산에도 있어요) */
  function flowSet(n, date) { return FL[date] && has(FL[date], n) ? FL[date][n] : null; }
  function flowOf(a, p, v, from, date) { /* 자산 전체 금액 기준(내 몫 곱하기 전) */
    var f = flowSet(a.name, date); if (f !== null) { return f; }
    if (!p || !v) { return (v || 0) - (p || 0); }
    if (isCash(a)) { return v - p; }
    var mon = monAt(a, date); return mon > 0 && active(a, date) ? mon * paidM(a, from, date) : 0;
  }
  function splitA(date) { /* 자산마다 [넣은 돈, 시세·이자](내 몫). 셈할 수 없으면 null */
    var o = optAt(date); if (!o || !o.prev || typeof o.prev.date !== 'string' || !YMD.test(o.prev.date)) { return null; }
    var vv = valsOf(o), pp = valsOf(o.prev), out = [];
    allA().forEach(function (a, k) {
      var v = num(vv[k]), p = num(pp[k]); if (v === null && p === null) { return; }
      var chg = selfPart(a, v || 0, date) - selfPart(a, p || 0, o.prev.date), f = flowOf(a, p, v, o.prev.date, date), whole = f === (v || 0) - (p || 0);
      var r = a.ratioDate && date >= a.ratioDate ? a.ratio2 : a.ratio, dep = whole ? chg : f * r;
      out.push({ a: a, p: p, v: v, raw: (v || 0) - (p || 0), f: f, chg: chg, dep: dep, mkt: chg - dep });
    });
    return out;
  }
  function split(date, change) {
    if (change === null || change === undefined || !isFinite(change)) { return null; }
    var l = splitA(date); if (!l) { return null; }
    var dep = Math.round(l.reduce(function (t, x) { return t + x.dep; }, 0));
    return { dep: dep, mkt: Math.round(change) - dep, change: Math.round(change) };
  }
  /* 넣은 돈 적기: 지난번보다 바뀐 금액을 '넣은 돈'과 '시세·이자'로 갈라요. 적으면 바로 남아요(서버에 두고 시트엔 안 적어요) */
  function openFlow(a, p, v, date, after) {
    var raw = v - (p || 0), was = flowSet(a.name, date), cur0 = was !== null ? was : 0, neg = cur0 < 0 || (was === null && raw < 0);
    popOpen('flow', '넣은 돈', function (body, btns) {
      var hd = el('div', 'flH'); hd.appendChild(aIco(a.name)); hd.appendChild(el('b', '', nmOf(a.name))); hd.appendChild(el('span', cls(raw), signed(raw))); body.appendChild(hd);
      var sg = el('div', 'unit flS'); sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', '넣었는지 뺐는지'); body.appendChild(sg);
      var inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'gin'; inp.id = 'flowIn'; inp.autocomplete = 'off'; inp.placeholder = '0'; inp.setAttribute('aria-label', '그사이 넣거나 뺀 돈, 원'); setVal(inp, was === null ? null : Math.abs(was));
      var rs = el('div', 'flR'); rs.id = 'flowRs'; rs.setAttribute('aria-live', 'polite');
      var now = function () { var x = readVal(inp) || 0; return neg ? -x : x; };
      var paint = function () {
        sg.textContent = ''; [[false, '넣은 돈'], [true, '뺀 돈']].forEach(function (z) { var b = el('button', '', z[1]); b.type = 'button'; b.setAttribute('aria-pressed', neg === z[0] ? 'true' : 'false'); b.onclick = function () { if (neg === z[0]) { return; } neg = z[0]; buzz(6); paint(); }; sg.appendChild(b); });
        rs.textContent = ''; var m = raw - now(); rs.appendChild(el('span', '', '시세·이자')); rs.appendChild(el('b', cls(m), m ? signed(m) : '0'));
      };
      inp.addEventListener('input', function () { setVal(inp, readVal(inp)); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} paint(); });
      body.appendChild(inp);
      var qk = el('div', 'flQ'); var all = el('button', 'kb', '전부 ' + (raw < 0 ? '뺀 돈' : '넣은 돈')); all.type = 'button'; all.id = 'flowAll'; all.onclick = function () { neg = raw < 0; setVal(inp, Math.abs(raw)); buzz(6); paint(); }; qk.appendChild(all); body.appendChild(qk);
      body.appendChild(rs); paint();
      if (!FLOW.can() && !FLOW.synced()) { popSay('앱 잠금이 꺼져 있어서 앱을 닫으면 지워져요', 'warn'); }
      var done = function (x) { FLOW.set(date, a.name, x); buzz(12); popClose(true); after(); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(now()); } });
      var row = el('div', 'pair'); if (was !== null) { row.appendChild(popBtn('지우기', 'ghost', function () { done(null); })); }
      var ok = popBtn('확인', 'save', function () { done(now()); }); ok.id = 'flowOk'; row.appendChild(ok); btns.appendChild(row);
    });
  }
  function canFlow(a, p, v) { return p !== null && v !== null && !!p && !!v && p !== v && !isCash(a); }
  /* 매달 넣는 돈이 없는 자산이 크게 늘었는데 넣은 돈을 안 적었으면 저장하기 전에 한 번 물어요(산 돈이 '오른 돈'으로 잡히지 않게).
     크게 = 값이 오르내리는 것(투자·코인)은 15%, 나머지는 2%. 적은 금액은 묻지 않아요 */
  function askList() {
    return steps.filter(function (s) {
      if (!s.touched || !s.prevDate || s.mon > 0 || !canFlow(s.a, s.prev, s.v) || mvLive(s) || flowSet(s.a.name, cur.date) !== null) { return false; }
      var up = s.v - s.prev, wild = isBtc(s.a) || /투자|주식|코인|가상/.test(s.a.cat || ''); return up >= (wild ? 100000 : 50000) && up / s.prev >= (wild ? 0.15 : 0.02);
    });
  }
  function askMore() {
    var l = askList(); if (!l.length) { return false; }
    var d = cur.date, paint = function () {
      popOpen('ask', '더 넣은 돈이 있나요?', function (body, btns) {
        var any = false;
        l.forEach(function (s) {
          var f = flowSet(s.a.name, d), b = el('button', 'mi gapI', ''); b.type = 'button'; if (f) { any = true; }
          b.appendChild(aIco(s.a.name)); b.appendChild(el('span', 'mt', nmOf(s.a.name))); b.appendChild(el('span', 'gapV', f ? (f < 0 ? '뺀 돈 ' : '넣은 돈 ') + short(Math.abs(f)) : signed(s.v - s.prev)));
          sv('path', { d: 'M6 3.5 10.5 8 6 12.5' }, sv('svg', { viewBox: '0 0 16 16', 'class': 'mr', 'aria-hidden': 'true' }, b));
          b.setAttribute('aria-label', nmOf(s.a.name) + ', ' + signed(s.v - s.prev) + (f ? ', 넣은 돈 ' + fmt(f) : '') + '. 누르면 넣은 돈을 적어요');
          b.onclick = function () { openFlow(s.a, s.prev, s.v, d, paint); }; body.appendChild(b);
        });
        var ok = popBtn(any ? '저장' : '없어요', 'save', function () { l.forEach(function (s) { if (flowSet(s.a.name, d) === null) { FLOW.set(d, s.a.name, 0); } }); popClose(true); onSave(); }); ok.id = 'askOk'; btns.appendChild(ok);
      });
    };
    paint(); return true;
  }
  function matFlow() { /* 만기된 돈을 옮겨 받은 자산은 그만큼 '넣은 돈' */
    steps.forEach(function (s) {
      if (!mvLive(s) || !canFlow(s.a, s.prev, s.v) || flowSet(s.a.name, cur.date) !== null) { return; }
      FLOW.set(cur.date, s.a.name, s.mv.L.reduce(function (t, x) { return t + x.a; }, 0) + (s.mon > 0 ? s.mon * paidM(s.a, s.prevDate, cur.date) : 0));
    });
  }
  /* 저장한 뒤 한눈에: 순자산이 얼마 바뀌었고, 그중 넣은 돈과 시세·이자가 얼마인지. 누르면 자산마다 */
  function sumStrip(date, chg) {
    var q = split(date, chg); if (!q) { return null; }
    var b = el('button', 'sumS'); b.type = 'button'; b.id = 'sumS';
    [['지난번보다', q.change], ['넣은 돈', q.dep], ['시세·이자', q.mkt]].forEach(function (z) { var c = el('span', 'sumC'); c.appendChild(el('span', 'sumK', z[0])); c.appendChild(el('b', hid() ? '' : cls(z[1]), hid() ? DASH_S : z[1] ? hSH(z[1]) : '0')); b.appendChild(c); });
    b.setAttribute('aria-label', '순자산이 지난번보다 ' + (q.change ? hS(q.change) : '그대로') + ', 넣은 돈 ' + (q.dep ? hS(q.dep) : '없음') + ', 시세와 이자 ' + (q.mkt ? hS(q.mkt) : '없음') + '. 누르면 자산마다 봐요');
    b.onclick = function () { openWhy(date, chg); }; return b;
  }
  function openWhy(date, chg) {
    var l = (splitA(date) || []).filter(function (x) { return x.raw; }).sort(function (x, y) { return Math.abs(y.chg) - Math.abs(x.chg); });
    popOpen('why', dshort(date) + ' 변화', function (body) {
      if (!l.length) { body.appendChild(el('p', 'popP', '바뀐 자산이 없어요')); return; }
      var hd = el('div', 'whR whH'); ['', '넣은 돈', '시세·이자'].forEach(function (t) { hd.appendChild(el('span', '', t)); }); hd.setAttribute('aria-hidden', 'true'); body.appendChild(hd);
      var box = el('div', 'whL'); body.appendChild(box);
      l.forEach(function (x) {
        var can = canFlow(x.a, x.p, x.v), r = el(can ? 'button' : 'div', 'whR'), n = el('span', 'whN'); if (can) { r.type = 'button'; }
        n.appendChild(aIco(x.a.name)); n.appendChild(el('span', 'whT', nmOf(x.a.name))); r.appendChild(n);
        [x.dep, x.mkt].forEach(function (z) { z = Math.round(z); r.appendChild(el('span', 'whV ' + (hid() ? '' : cls(z)), hid() ? DASH_S : z ? hSH(z) : '0')); });
        if (can) { r.classList.add('can'); r.setAttribute('aria-label', nmOf(x.a.name) + ', 넣은 돈 ' + (x.dep ? hS(x.dep) : '0') + ', 시세와 이자 ' + (x.mkt ? hS(x.mkt) : '0') + '. 누르면 넣은 돈을 적어요'); r.onclick = function () { openFlow(x.a, x.p, x.v, date, function () { if (mode === 'done' && lastSave) { var o = $('sumS'), nb = sumStrip(date, chg); if (o && nb) { o.replaceWith(nb); } } openWhy(date, chg); }); }; }
        box.appendChild(r);
      });
    });
  }
  function prevFix(T, k) { for (var j = k - 1; j >= 0; j--) { if (!T.est[j] && T.net[j] !== null) { return j; } } return -1; }

