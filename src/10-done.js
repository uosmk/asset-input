  /* 저장한 뒤: 그래프로 바로가기(추이·월 변화·구성)와 저장한 값. [되돌리기] [이전] [처음으로] */
  var lastSave = null;
  function saved(r, was) { /* was = 저장하기 전 그 날짜의 넣은 돈(되돌리기에 써요) */
    qtyKeep(); busy = false; confirmArmed = false; earlyArmed = false; edited = false; typing = false; mode = 'done'; stage = 'done';
    var fresh = r && r.read && Array.isArray(r.read.options) && Array.isArray(r.read.assets) ? r.read : null;
    lastSave = { date: r.date, fresh: !!fresh }; netFails = 0; DRAFT.drop(r.date);
    if (Q.count()) { Q.drop(r.date); } /* 같은 날짜를 맡겨 둔 기록이 있었다면 이제 필요 없어요 */
    if (fresh) { setD(fresh); } /* 서버 16: 저장 뒤 새 값·그래프 숫자가 함께 와요 */
    else { trendBase = null; trendWait = null; pendingPts = []; rebuildTrend(); setTimeout(function () { getTrend(); }, 300); }
    var ok = !(r.mismatch && r.mismatch.length);
    setTitle(ok ? (r.overwrote ? '덮어써서 저장했어요' : '저장했어요') : '확인이 필요해요', false);
    $('dday').textContent = ok ? dlabel(r.date) : '다르게 들어간 자산: ' + r.mismatch.join(', '); $('dday').className = ok ? 'dday' : 'dday edit';
    var date = r.date;
    doneBody(date, valsOf(r), fresh ? (typeof r.chg === 'number' ? r.chg : null) : undefined);
    var pt2 = cur && cur.date === r.date ? (cur.prevTotal !== undefined ? cur.prevTotal : (!cur.recorded && D.last ? D.last.total : null)) : null;
    showBal(r.net, r.total, r.chg, (pt2 === null || pt2 === undefined) ? null : r.total - pt2);
    var row3 = el('div', 'pair three');
    var undo = navBtn('되돌리기', 'ghost', 'undoBtn', null);
    var back = navBtn('고치기', 'ghost', 'fixBtn', doneBack);
    var again = navBtn('홈화면', 'save', 'againBtn', doneHome); /* 화면 25: 처음으로 → 홈화면 */
    row3.className = 'pair three nav'; row3.appendChild(back); if (!r.noUndo) { row3.appendChild(undo); } else { row3.className = 'pair nav'; } row3.appendChild(again); /* 22.8.13: 이전은 화살표로 앞에 */
    $('btns').textContent = ''; $('btns').appendChild(row3);
    /* 서버 17: fixed = 시트가 이 줄을 확정으로 셈(대시보드·그래프에 들어감). 날짜 전 저장인데 확정이 아니면 그날 들어간다고 알려요 */
    var when = r.fixed === false ? dshort(r.date) + '에 반영돼요' : ''; /* 화면 31: 잘 됐을 땐 제목으로 충분해요 */
    say(ok ? when : '시트를 열어 확인해 주세요', ok ? '' : 'bad');
    var ref = { respRow: r.respRow, stamp: r.stamp };
    var doUndo = function () {
      undo.disabled = true; back.disabled = true; undo.textContent = '되돌리는 중';
      call({ action: 'undo', ref: ref }).then(function (res) {
        if (res.ok) { lastSave = null; wantDate = date; init(res.data); if (was) { FLOW.back(date, was); } say('방금 저장을 되돌렸어요'); return; } /* 고치던 날짜로 돌아가요 */
        undo.disabled = false; back.disabled = false; undo.textContent = '다시 되돌리기';
        handleFail(res, doUndo);
      });
    };
    undo.onclick = function () { withLogin(doUndo); };
    syncGuard(); fitList(); haSaved(r);
  }
  /* 저장 완료 화면과 홈화면이 같은 몸통을 써요: 그래프로 바로가기 · 넣은 돈/시세·이자/메모 · 자산별 값.
     chg === undefined 이면(저장 뒤 새 값이 안 온 경우) 풀이·메모 없이 값만 보여요 */
  function doneBody(date, rv, chg) {
    var box = $('rows'); box.textContent = '';
    var wrap = el('div', 'dn');
    var mm = chg !== undefined ? memoOf(date) : ''; /* 화면 31: 홈화면엔 자산과 메모만. 넣은 돈·시세는 그래프에 */
    if (mode === 'done' && !(D.last && D.last.date > date)) { wrap.appendChild(towerBox(date, rv)); } var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss) { wrap.appendChild(ss); }
    if (mm) { var dsp = el('div', 'dsp'); dsp.id = 'dsp'; dsp.appendChild(el('span', 'spT', mm)); wrap.appendChild(dsp); }
    var list = el('div', 'dnl'), before = recList().filter(function (o) { return o.date < date; }).pop() || null; /* 화면 30: 자산마다 지난번보다 얼마 */
    ordSort(allA().map(function (a, k) { return { a: a, k: k }; }), function (x) { return x.a.name; }).forEach(function (x) {
      var a = x.a, k = x.k;
      if (!active(a, date) || rv[k] === null || rv[k] === undefined) { return; }
      var row = el('button', 'row rowB'), dn = el('span', 'n', ''); row.type = 'button'; dn.appendChild(aIco(a.name)); dn.appendChild(el('span', 'nt', nmOf(a.name))); row.appendChild(dn);
      var all = shareAt(a, date) === 0, now = mode === 'home' ? part(a, rv[k], date, all) : rv[k], pb = !before ? null : mode === 'home' ? part(a, num(before.vals[k]), before.date, all) : num(before.vals[k]), df = pb === null ? null : now - pb, tg = mode === 'home' ? shareTag(a, date) : '', vb = el('span', 'v', ''); if (tg) { dn.lastChild.appendChild(el('small', 'shr', tg)); if (all && !balTot) { row.classList.add('oth'); } } vb.appendChild(el('span', 'va', hF(now)));
      if (df) { vb.appendChild(el('span', 'vd ' + cls(df), hSH(df))); }
      else if (df === 0 && !(mode === 'home' && homeNow().live)) { var run = sameRun(k, rv[k], date) + 1; }
      row.appendChild(vb); row.setAttribute('aria-label', nmOf(a.name) + (tg ? ' ' + tg : '') + ' ' + hF(now) + (mode === 'home' ? vU() : '원') + (df ? ', 지난번보다 ' + hS(df) : df === 0 && run === undefined ? '' : df === 0 ? ', ' + (run >= 3 ? run + '번째 같은 금액' : '지난번과 같아요') : '') + '. 누르면 이 자산');
      row.dataset.a = a.name; row.onclick = function () { if (swiped()) { return; } openCharts(a.name); };
      list.appendChild(row);
    });
    wrap.appendChild(list);
    wantAt = date; /* 통계를 열면 이 날부터 */
    box.appendChild(wrap);
  }
  function doneBack() { /* 방금 저장한 날짜의 확인 화면으로(값을 고쳐 다시 저장하면 덮어써요) */
    if (!lastSave) { doneHome(); return; }
    wantDate = lastSave.date; wantReview = true;
    if (lastSave.fresh) { say(''); init(D); return; }
    loading('불러오는 중'); say(''); load();
  }
  function doneHome() {
    var f = lastSave && lastSave.fresh; lastSave = null; say('');
    if (f) { init(D); return; }
    load();
  }
