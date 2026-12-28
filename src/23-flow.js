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

  /* 넣은 돈과 시세·이자: 셈은 01-rules.js의 RULES가 해요. 여기서는 기록과 장부에서 값을 꺼내 넘겨요.
     직접 적은 넣은 돈이 있으면 그 금액, 없으면 RULES.autoFlow가 정한 금액. 통장에서 빼서 비트코인을 사면 −와 +가 서로 지워져요 */
  function flowSet(n, date) { return FL[date] && has(FL[date], n) ? FL[date][n] : null; }
  function autoFlow(a, p, v, from, date) { return RULES.autoFlow(a, p, v, from, date, GP[from + '>' + date]); }
  function flowOf(a, p, v, from, date) { /* 자산 전체 금액 기준(내 몫 곱하기 전) */
    var f = flowSet(a.name, date); return f !== null ? f : autoFlow(a, p, v, from, date);
  }
  function splitA(date) { /* 자산마다 [넣은 돈, 몫이 바뀐 돈, 시세·이자](내 몫). 셈할 수 없으면 null */
    var o = optAt(date); if (!o || !o.prev || typeof o.prev.date !== 'string' || !YMD.test(o.prev.date)) { return null; }
    var vv = valsOf(o), pp = valsOf(o.prev), out = [];
    allA().forEach(function (a, k) {
      var v = num(vv[k]), p = num(pp[k]); if (v === null && p === null) { return; }
      var f = flowOf(a, p, v, o.prev.date, date), q = RULES.split(a, p, v, o.prev.date, date, f);
      out.push({ a: a, p: p, v: v, raw: (v || 0) - (p || 0), f: f, chg: q.chg, dep: q.dep, shr: q.shr, mkt: q.mkt });
    });
    return out;
  }
  function split(date, change) {
    if (change === null || change === undefined || !isFinite(change)) { return null; }
    var l = splitA(date); if (!l) { return null; }
    var dep = Math.round(l.reduce(function (t, x) { return t + x.dep; }, 0)), shr = Math.round(l.reduce(function (t, x) { return t + x.shr; }, 0));
    return { dep: dep, shr: shr, mkt: Math.round(change) - dep - shr, change: Math.round(change) };
  }
  /* 넣은 돈 적기: 지난번보다 바뀐 금액을 '넣은 돈'과 '시세·이자'로 갈라요. 적으면 바로 남아요(서버에 두고 시트엔 안 적어요) */
  function openFlow(a, p, v, date, after) {
    var from = (optAt(date) && optAt(date).prev || (cur && cur.date === date ? prevOf(cur) : null) || {}).date || '', auto = from ? autoFlow(a, p, v, from, date) : 0;
    var raw = v - (p || 0), was = flowSet(a.name, date), cur0 = was !== null ? was : auto, neg = cur0 < 0 || (was === null && !auto && raw < 0);
    popOpen('flow', '넣은 돈', function (body, btns) {
      var hd = el('div', 'flH'); hd.appendChild(aIco(a.name)); hd.appendChild(el('b', '', nmOf(a.name))); hd.appendChild(el('span', cls(raw), signed(raw))); body.appendChild(hd);
      var sg = el('div', 'unit flS'); sg.setAttribute('role', 'group'); sg.setAttribute('aria-label', '넣었는지 뺐는지'); body.appendChild(sg);
      var inp = document.createElement('input'); inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'gin'; inp.id = 'flowIn'; inp.autocomplete = 'off'; inp.placeholder = '0'; inp.setAttribute('aria-label', '그사이 넣거나 뺀 돈, 원'); setVal(inp, was === null ? (auto ? Math.abs(auto) : null) : Math.abs(was));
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
  function canFlow(a, p, v) { return p !== null && v !== null && !!p && !!v && p !== v && !kindOf(a).all; }
  /* 끝난 자산: 만기에 받은 이자·지원금. 원금은 옮긴 돈, 이 금액만 번 돈으로 셈해요 */
  function endGain(name, p, date) { var f = flowSet(name, date); return f === null ? 0 : -f - p; }
  function setGain(name, p, date, gain) { var f = gain ? RULES.endFlow(p, gain) : null; if (flowSet(name, date) !== f) { FLOW.set(date, name, f); } }
  function openGain(a, p, date, after) {
    popOpen('flow', '받은 이자·지원금', function (body, btns) {
      var hd = el('div', 'flH'); hd.appendChild(aIco(a.name)); hd.appendChild(el('b', '', nmOf(a.name))); hd.appendChild(el('span', '', fmt(p))); body.appendChild(hd);
      var inp = document.createElement('input'), g0 = endGain(a.name, p, date); inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'gin'; inp.id = 'gainIn'; inp.autocomplete = 'off'; inp.placeholder = '0'; inp.setAttribute('aria-label', '원금 말고 더 받은 돈, 원'); setVal(inp, g0 || null);
      inp.addEventListener('input', function () { setVal(inp, readVal(inp)); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} });
      body.appendChild(inp); var done = function () { setGain(a.name, p, date, readVal(inp) || 0); buzz(12); popClose(true); after(); };
      inp.addEventListener('keydown', function (e) { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); done(); } });
      var ok = popBtn('확인', 'save', done); ok.id = 'gainOk'; btns.appendChild(ok);
    });
  }
  /* 넣기로 한 돈보다 크게 늘었는데 넣은 돈을 안 적었으면 저장하기 전에 한 번 물어요(더 넣은 돈이 '오른 돈'으로 잡히지 않게) */
  function askList() {
    var moved = matTo();
    return steps.filter(function (s) {
      return s.touched && !!s.prevDate && canFlow(s.a, s.prev, s.v) && !moved[s.a.name] && flowSet(s.a.name, cur.date) === null && RULES.askMore(s.a, s.prev, s.v, dueOf(s));
    });
  }
  function askMore() {
    var l = askList(); if (!l.length) { return false; }
    var d = cur.date, paint = function () {
      popOpen('ask', '더 넣은 돈이 있나요?', function (body, btns) {
        var any = false;
        l.forEach(function (s) {
          var f = flowSet(s.a.name, d), b = el('button', 'mi gapI', ''); b.type = 'button'; if (f) { any = true; }
          b.appendChild(aIco(s.a.name)); b.appendChild(el('span', 'mt', nmOf(s.a.name))); b.appendChild(el('span', 'gapV', f ? (f < 0 ? '뺀 돈 ' : '넣은 돈 ') + short(Math.abs(f)) : (dueOf(s) ? '예상보다 ' : '') + signed(s.v - s.prev - dueOf(s))));
          sv('path', { d: 'M6 3.5 10.5 8 6 12.5' }, sv('svg', { viewBox: '0 0 16 16', 'class': 'mr', 'aria-hidden': 'true' }, b));
          b.setAttribute('aria-label', nmOf(s.a.name) + ', ' + signed(s.v - s.prev) + (f ? ', 넣은 돈 ' + fmt(f) : '') + '. 누르면 넣은 돈을 적어요');
          b.onclick = function () { openFlow(s.a, s.prev, s.v, d, paint); }; body.appendChild(b);
        });
        var ok = popBtn(any ? '저장' : '없어요', 'save', function () { l.forEach(function (s) { if (flowSet(s.a.name, d) === null) { FLOW.set(d, s.a.name, autoFlow(s.a, s.prev, s.v, s.prevDate, d)); } }); popClose(true); onSave(); }); ok.id = 'askOk'; btns.appendChild(ok);
      });
    };
    paint(); return true;
  }
  function matTo() { /* 만기된 돈을 받은 자산 → 받은 금액 합('이미 포함'으로 적은 것도) */
    var o = Object.create(null); Object.keys(matDone).forEach(function (n) { matDone[n].rows.forEach(function (r) { if (r.to && r.to.charAt(0) !== '-' && r.amt) { o[r.to] = (o[r.to] || 0) + r.amt; } }); }); return o;
  }
  function matFlow() { /* 만기된 돈: 받은 자산은 그만큼 '넣은 돈', 끝난 자산은 원금과 이자를 갈라요 */
    var t = matTo(); steps.forEach(function (s) { if (t[s.a.name] && canFlow(s.a, s.prev, s.v) && flowSet(s.a.name, cur.date) === null) { FLOW.set(cur.date, s.a.name, t[s.a.name] + dueOf(s)); } });
    matList().forEach(function (m) { var d = matDone[m.a.name]; if (d) { setGain(m.a.name, m.pv, cur.date, d.gain || 0); } });
  }
  /* 저장한 뒤 한눈에: 순자산이 얼마 바뀌었고, 그중 넣은 돈과 시세·이자가 얼마인지. 누르면 자산마다 */
  function sumStrip(date, chg) {
    var q = split(date, chg); if (!q) { return null; }
    var b = el('button', 'sumS'); b.type = 'button'; b.id = 'sumS';
    b.classList.toggle('four', !!q.shr);
    [['지난번보다', q.change], ['넣은 돈', q.dep]].concat(q.shr ? [['몫 바뀜', q.shr]] : [], [['시세·이자', q.mkt]]).forEach(function (z) { var c = el('span', 'sumC'); c.appendChild(el('span', 'sumK', z[0])); c.appendChild(el('b', hid() ? '' : cls(z[1]), hid() ? DASH_S : z[1] ? hSH(z[1]) : '0')); b.appendChild(c); });
    b.setAttribute('aria-label', '순자산이 지난번보다 ' + (q.change ? hS(q.change) : '그대로') + ', 넣은 돈 ' + (q.dep ? hS(q.dep) : '없음') + (q.shr ? ', 몫이 바뀌어 달라진 돈 ' + hS(q.shr) : '') + ', 시세와 이자 ' + (q.mkt ? hS(q.mkt) : '없음') + '. 누르면 자산마다 봐요');
    b.onclick = function () { openWhy(date, chg); }; return b;
  }
  /* 자산마다 풀이 표. l = [{ a, chg, dep, shr, mkt }]. dep가 없으면 바뀐 금액만. tap(x)가 함수를 돌려주면 그 줄은 누를 수 있어요 */
  function partTable(body, l, tap) {
    l = l.filter(function (x) { return Math.round(x.chg) || Math.round(x.dep || 0) || Math.round(x.mkt || 0); }).sort(function (x, y) { return Math.abs(y.chg) - Math.abs(x.chg); });
    if (!l.length) { body.appendChild(el('p', 'popP', '바뀐 자산이 없어요')); return; }
    var full = l[0].dep !== undefined, shr = l.some(function (x) { return Math.round(x.shr || 0); }), cols = full ? [['넣은 돈', 'dep']].concat(shr ? [['몫 바뀜', 'shr']] : [], [['시세·이자', 'mkt']]) : [['', ''], ['바뀐 돈', 'chg']];
    var row = function (c, tag) { return el(tag || 'div', 'whR' + (cols.length > 2 ? ' w3' : '') + c); }, hd = row(' whH'); [['', '']].concat(cols).forEach(function (t) { hd.appendChild(el('span', '', t[0])); }); hd.setAttribute('aria-hidden', 'true'); body.appendChild(hd);
    var box = el('div', 'whL'); body.appendChild(box);
    l.forEach(function (x) {
      var go = tap ? tap(x) : null, r = row('', go ? 'button' : 'div'), n = el('span', 'whN'), say = nmOf(x.a.name);
      n.appendChild(aIco(x.a.name)); n.appendChild(el('span', 'whT', nmOf(x.a.name))); r.appendChild(n);
      cols.forEach(function (c) { if (!c[1]) { r.appendChild(el('span', 'whV', '')); return; } var z = Math.round(x[c[1]] || 0); say += ', ' + c[0] + ' ' + (z ? hS(z) : '0'); r.appendChild(el('span', 'whV ' + (hid() ? '' : cls(z)), hid() ? DASH_S : z ? hSH(z) : '0')); });
      if (go) { r.type = 'button'; r.classList.add('can'); r.setAttribute('aria-label', say + '. 누르면 고쳐요'); r.onclick = go; } else { r.setAttribute('role', 'group'); r.setAttribute('aria-label', say); }
      box.appendChild(r);
    });
  }
  function openParts(title, l) { popOpen('why', title, function (body) { partTable(body, l, null); }); }
  function openWhy(date, chg) {
    var again = function () { if (mode === 'done' && lastSave) { var o = $('sumS'), nb = sumStrip(date, chg); if (o && nb) { o.replaceWith(nb); } } openWhy(date, chg); };
    popOpen('why', '무엇이 바뀌었는지', function (body) { body.appendChild(el('p', 'popP whyD', dlong(date) + wroteText(date)));
      partTable(body, splitA(date) || [], function (x) {
        if (x.v === null && x.p > 0 && x.a.end) { return function () { openGain(x.a, x.p, date, again); }; } /* 끝난 자산: 받은 이자·지원금을 나중에라도 적을 수 있게 */
        return canFlow(x.a, x.p, x.v) ? function () { openFlow(x.a, x.p, x.v, date, again); } : null;
      });
    });
  }
  function prevFix(T, k) { for (var j = k - 1; j >= 0; j--) { if (!T.est[j] && T.net[j] !== null) { return j; } } return -1; }

