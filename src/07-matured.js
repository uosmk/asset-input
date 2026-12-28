  /* ---------- 화면 30 만기된 돈 옮기기 ----------
     지난 기록에는 있었는데 이번 날짜 전에 끝난 자산은 입력 단계에서 사라져요. 그 돈을 어디로 옮겼는지 한 번 물어서 받는 자산에 더해 둬요.
     - 시트 구조와 서버는 그대로예요. 바뀌는 건 이번 날짜에 넣을 자산 금액(그리고 비어 있으면 메모 한 줄)뿐이고, 저장을 눌러야 시트에 적혀요.
     - 두 번 더해지지 않게: 다시 정하면 먼저 더한 만큼 빼고, 받는 자산에 이미 금액을 적었으면 '이미 들어간 잔액'인지 물어요.
     - 부모님과 나눈 자산은 내 몫과 부모님 몫을 처음부터 두 줄로 나눠요. 정하지 않고 저장하면 한 번 더 물어요. */
  var matDone = Object.create(null), matAsked = false, matMemo = '', matBack = false;
  function matReset() { matDone = Object.create(null); matAsked = false; matMemo = ''; }
  function matList() {
    if (!cur || cur.recorded || !D) { return []; }
    var p = prevOf(cur); if (!p || !YMD.test(p.date || '')) { return []; } var pv = valsOf(p), d = cur.date, out = [];
    allA().forEach(function (a, k) { var v = num(pv[k]); if (v > 0 && a.end && YMD.test(a.end) && a.end >= p.date && a.end < d && active(a, p.date)) { out.push({ a: a, pv: v, date: p.date }); } });
    return out;
  }
  function matLeft() { return matList().filter(function (m) { return !matDone[m.a.name]; }); }
  function stepOf(name) { return steps.filter(function (x) { return x.a.name === name; })[0] || null; }
  function matSoon() {
    if (matAsked || !matLeft().length) { return; } matAsked = true;
    setTimeout(function () { var l = matLeft(); if (l.length && mode === 'edit' && !popKind && !mgOpen && !chartsOpen && !lockMode && !dsOpen && !qOpen && !busy) { openMat(l[0]); } }, 420);
  }
  /* 자산마다 '만기로 더한 돈' 장부(s.mv): v 더한 뒤 금액, was·wasT 더하기 전 모습, L 무엇에서 얼마를 더했는지(순서대로).
     금액을 손으로 고치면(s.v !== s.mv.v) 장부는 쉬고, 그 금액을 그대로 믿어요 */
  function mvLive(s) { return !!s.mv && s.mv.L.length > 0 && s.v === s.mv.v; }
  function mvAdd(s, name, amt) {
    opEnd(s); qtyEnd(s);
    if (!mvLive(s)) { s.mv = { v: null, was: s.v, wasT: s.touched, L: [], h: s.hist.slice() }; }
    mark(s); s.v = (s.v === null ? (s.prev || 0) : s.v) + amt; s.touched = true; s.okV = s.v; s.mv.L.push({ n: name, a: amt }); s.mv.v = s.v;
  }
  function mvCut(s, name) { /* 이 만기에서 더한 만큼만 빼요. 손으로 고친 뒤라면 건드리지 않아요 */
    if (!mvLive(s)) { if (s.mv) { s.mv.L = s.mv.L.filter(function (x) { return x.n !== name; }); } return; }
    s.mv.L = s.mv.L.filter(function (x) { if (x.n !== name) { return true; } s.v -= x.a; return false; }); s.mv.v = s.v; s.okV = s.v;
    /* 되돌리기 기록도 다시 맞춰요: 이미 뺀 만기가 들어 있던 옛 금액으로 돌아가지 않게 */
    s.hist = s.mv.h.slice(); var run = s.mv.was, rt = s.mv.wasT; s.mv.L.forEach(function (x) { if (run !== null && !(s.hist.length && s.hist[s.hist.length - 1].v === run)) { s.hist.push({ v: run, t: rt }); } run = (run === null ? (s.prev || 0) : run) + x.a; rt = true; });
    if (!s.mv.L.length) { s.v = s.mv.was; s.touched = s.mv.wasT; s.okV = undefined; s.mv = null; }
  }
  function matCheck(s) { /* 되돌리기로 더한 돈이 빠졌으면 그 만기는 '아직 안 정함'으로(다른 자산에 나눠 넣은 몫도 함께 빼요) */
    var m = s.mv; if (!m || !m.L.length || s.v === m.v) { return; }
    var l = m.L[m.L.length - 1]; if (s.v !== m.v - l.a && s.v !== m.was) { return; }
    var gone = s.v === m.was ? m.L.map(function (x) { return x.n; }) : [l.n]; m.L = s.v === m.was ? [] : m.L.slice(0, -1); m.v = s.v; if (!m.L.length) { s.mv = null; }
    gone.forEach(matUndo);
  }
  function matUndo(name) {
    if (!matDone[name]) { return; } delete matDone[name];
    steps.forEach(function (x) { mvCut(x, name); });
    if (matMemo && cur && cur.memoNew === matMemo) { delete cur.memoNew; } matMemo = '';
  }
  function matWhere(d) { var o = []; d.rows.forEach(function (r) { var t = r.to === '-' ? '쓴 돈' : nmOf(r.to); if (o.indexOf(t) < 0) { o.push(t); } }); return o.join(', '); }
  function matRows(wrap) {
    matList().forEach(function (m) {
      var d = matDone[m.a.name], b = el('button', 'rr mat' + (d ? '' : ' flag')); b.type = 'button'; b.onclick = function () { if (!busy) { openMat(m); } };
      var nm = el('span', 'n', ''); nm.appendChild(aIco(m.a.name)); nm.appendChild(document.createTextNode(nmOf(m.a.name))); b.appendChild(nm);
      b.appendChild(el('span', 'v', fmt(m.pv))); b.appendChild(el('span', 's', dshort(m.a.end) + ' 만기')); b.appendChild(el('span', 'c', d ? '→ ' + matWhere(d) : '고르기'));
      b.setAttribute('aria-label', nmOf(m.a.name) + ' 만기 ' + fmt(m.pv) + '원, ' + (d ? matWhere(d) + '으로 정함' : '어디로 갔는지 아직 안 정했어요') + '. 누르면 정해요');
      wrap.appendChild(b);
    });
  }
  function openMat(m) {
    var name = m.a.name, old = matDone[name] ? matDone[name].rows.map(function (r) { return { l: r.l, amt: r.amt, to: r.to }; }) : null;
    var mine = Math.round(selfPart(m.a, m.pv, m.date)), gain = matDone[name] ? matDone[name].gain || 0 : null, due = RULES.due(m.a, m.date, m.a.end, null), rows = old || (mine > 0 && mine < m.pv ? [{ l: '내 몫', amt: mine, to: '' }, { l: '부모님 몫', amt: m.pv - mine, to: '' }] : [{ l: '받은 돈', amt: m.pv, to: '' }]);
    /* 이 만기에서 먼저 더한 금액을 뺀 상태로 셈해요. t = 손으로 적은 금액인지(만기로 더해진 것은 손으로 적은 게 아니에요) */
    var clean = function (st) { if (!mvLive(st)) { return { v: st.v, t: st.touched }; } var own = 0; st.mv.L.forEach(function (x) { if (x.n === name) { own += x.a; } }); return { v: st.mv.L.every(function (x) { return x.n === name; }) ? st.mv.was : st.v - own, t: st.mv.wasT }; };
    var already = false, alTouched = false;
    popOpen('mat', '만기된 돈', function (body, btns) {
      var hd = el('div', 'matH'); hd.appendChild(aIco(name)); var ht = el('div', 'matT'); ht.appendChild(el('b', '', nmOf(name))); ht.appendChild(el('span', '', dlong(m.a.end) + ' · ' + fmt(m.pv) + '원')); hd.appendChild(ht); body.appendChild(hd);
      var box = el('div', 'matB'), note = el('div', 'matN'), chk = el('button', 'mi matC', ''); chk.type = 'button'; chk.setAttribute('role', 'switch');
      chk.appendChild(el('span', 'mt', '적은 금액에 이미 포함')); var sw = el('span', 'sw'); sw.setAttribute('aria-hidden', 'true'); chk.appendChild(sw);
      var paintN = function () {
        var sum = {}, ord = [], tc = false; rows.forEach(function (r) { var st = r.to && r.to.charAt(0) !== '-' ? stepOf(r.to) : null; if (!st) { return; } var c = clean(st); if (c.t) { tc = true; } if (!has(sum, r.to)) { sum[r.to] = { from: c.v === null ? (st.prev || 0) : c.v, add: 0 }; ord.push(r.to); } sum[r.to].add += r.amt || 0; });
        if (!alTouched) { already = tc; } if (!tc) { already = false; }
        chk.classList.toggle('hide', !tc); chk.classList.toggle('on', already); chk.setAttribute('aria-checked', already ? 'true' : 'false');
        if (gain === null && document.activeElement !== gi) { setVal(gi, guess() || null); }
        note.textContent = ''; ord.forEach(function (t) { var x = sum[t]; note.appendChild(el('p', '', nmOf(t) + ' ' + fmt(x.from) + (already ? '원 그대로' : ' → ' + fmt(x.from + x.add) + '원'))); });
      };
      chk.onclick = function () { alTouched = true; already = !already; buzz(6); paintN(); };
      var paintR = function () {
        box.textContent = '';
        rows.forEach(function (r, j) {
          var w = el('div', 'matR'), lb = el('label', 'fl', r.l), inp = document.createElement('input'), sel = document.createElement('select');
          inp.type = 'text'; inp.inputMode = 'numeric'; inp.className = 'fi'; inp.autocomplete = 'off'; inp.id = 'matA' + j; lb.htmlFor = inp.id; setVal(inp, r.amt);
          inp.addEventListener('input', function () { var v = readVal(inp); r.amt = v; setVal(inp, v); try { inp.setSelectionRange(inp.value.length, inp.value.length); } catch (x) {} paintN(); popSay(''); });
          sel.className = 'fi'; sel.id = 'matS' + j; sel.setAttribute('aria-label', r.l + '을 받은 곳');
          var op = function (v, t) { var o = document.createElement('option'); o.value = v; o.textContent = t; sel.appendChild(o); };
          op('', '받은 곳'); steps.forEach(function (x) { if (x.g > 0) { op(x.a.name, nmOf(x.a.name)); } }); op('-', '쓴 돈'); if (mgM() && !D.__cache) { op('-new', '+ 새 자산'); }
          sel.value = r.to; sel.addEventListener('change', function () {
            if (sel.value === '-new') { popClose(true); matBack = true; openMg(); if (mgOpen) { mgFresh(); mgPush('add'); } else { matBack = false; } return; }
            r.to = sel.value; paintN(); popSay('');
          });
          w.appendChild(lb); w.appendChild(inp); w.appendChild(sel); box.appendChild(w);
        });
        if (rows.length < 4) { var ad = el('button', 'kb', '+ 나누기'); ad.type = 'button'; ad.id = 'matAdd'; ad.onclick = function () { rows.push({ l: '나눈 돈', amt: null, to: '' }); buzz(6); paintR(); paintN(); $('matA' + (rows.length - 1)).focus(); }; box.appendChild(ad); }
      };
      var guess = function () { return RULES.gainGuess(rows.reduce(function (t, r) { return t + (r.amt || 0); }, 0), m.pv, due); };
      var gw = el('div', 'matR one'), gl = el('label', 'fl', '이 가운데 이자·지원금'), gi = document.createElement('input'); gl.htmlFor = gi.id = 'matG'; gi.type = 'text'; gi.inputMode = 'numeric'; gi.className = 'fi'; gi.autocomplete = 'off'; gi.placeholder = '없음'; setVal(gi, gain || null);
      gi.addEventListener('input', function () { gain = readVal(gi) || 0; setVal(gi, gain || null); try { gi.setSelectionRange(gi.value.length, gi.value.length); } catch (x) {} popSay(''); }); gw.appendChild(gl); gw.appendChild(gi);
      paintR(); paintN(); body.appendChild(box); body.appendChild(gw); body.appendChild(chk); body.appendChild(note);
      var row = el('div', 'pair'); row.appendChild(popBtn('나중에', 'ghost', function () { popClose(true); if (stage === 'review') { showReview(); } }));
      var ok = popBtn('옮기기', 'save', function () {
        var use = rows.filter(function (r) { return r.amt || r.to; }), bad = -1; rows.forEach(function (r, j) { if (bad < 0 && (r.amt || r.to) && (!r.amt || !r.to)) { bad = j; } });
        if (!use.length) { popSay('금액과 받은 곳이 필요해요', 'bad'); return; }
        if (bad >= 0) { popSay(rows[bad].amt ? '받은 곳을 골라 주세요' : '금액을 적어 주세요', 'bad'); $((rows[bad].amt ? 'matS' : 'matA') + bad).focus(); return; }
        var tot = use.reduce(function (a, r) { return a + r.amt; }, 0); if (tot >= m.pv * 5 && !ok.dataset.ok) { ok.dataset.ok = '1'; ok.textContent = '맞아요'; popSay('지난번의 ' + Math.round(tot / m.pv) + '배', 'warn'); return; }
        var got = gain === null ? guess() : gain; if (got > tot) { popSay('이자·지원금이 받은 돈보다 많아요', 'bad'); gi.focus(); return; }
        matUndo(name);
        var out = use.map(function (r) {
          var st = r.to === '-' ? null : stepOf(r.to), q = { l: r.l, amt: r.amt, to: r.to, add: false };
          if (st && !already) { q.add = true; mvAdd(st, name, r.amt); }
          return q;
        });
        matDone[name] = { rows: out, gain: got }; edited = true; confirmArmed = false; earlyArmed = false;
        if (!memoNow()) { matMemo = memoClean(nmOf(name) + ' 만기 → ' + matWhere(matDone[name])); cur.memoNew = matMemo; }
        buzz(12); popClose(true); if (stage === 'step') { showStep(at); } else { showReview(); }
        var nx = matLeft()[0]; if (nx) { openMat(nx); }
      });
      row.appendChild(ok); btns.appendChild(row);
    });
  }

