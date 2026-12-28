
  /* ---------- 기록 지키기 (화면 43, 서버 22) ----------
     저장 잠시 멈추기 · 백업에서 되살리기 · 표 파일로 받기 · 로그인한 기기 · 최근 문제. 모두 설정에서 열어요 */
  function grpBox(body) { var g = el('div', 'mg1'); body.appendChild(g); return g; } /* 설정과 같은 흰 묶음 */
  function goMark(b) { sv('path', { d: 'M6 3.5 10.5 8 6 12.5' }, sv('svg', { viewBox: '0 0 16 16', 'class': 'mr', 'aria-hidden': 'true' }, b)); return b; }
  function openKeep() {
    popOpen('keep', '기록 지키기', function (body) {
      var g = grpBox(body), v22 = has(D, 'paused'), bk = D.backup, row = function (text, fn, right) { var b = el(fn ? 'button' : 'div', 'mi' + (fn ? '' : ' bkR'), ''); if (fn) { b.type = 'button'; b.onclick = fn; } b.appendChild(el('span', 'mt', text)); if (right !== undefined) { b.appendChild(el('span', 'bkV', right)); } g.appendChild(b); return b; };
      if (bk) { row('드라이브 백업', null, bk.err ? dshort(bk.err) + '부터 안 됨' : bk.last ? dlong(bk.last) : bk.wait ? '한 시간 안에' : '아직 없음').classList.toggle('bad', !!bk.err); }
      if (v22) { goMark(row('백업에서 되살리기', openBoxes)); } goMark(row('기록을 표 파일로 받기', openCsv)); if (v22) { goMark(row('최근 문제', openProblems)); }
      if (v22) { var p = row('저장 잠시 멈추기', function () { pauseSet(p, !D.paused); }); p.id = 'mPause'; p.classList.add('wide'); p.setAttribute('role', 'switch'); p.appendChild(el('span', 'sw')); p.classList.toggle('on', D.paused); p.setAttribute('aria-checked', D.paused ? 'true' : 'false'); }
    });
  }
  function pauseSet(b, on) {
    popSay(on ? '멈추는 중' : '다시 켜는 중');
    withLogin(function () {
      call({ action: 'pause', on: on }).then(function (res) {
        if (!res.ok) { popSay(failText(res), 'bad'); return; }
        D.paused = !!(res.data && res.data.paused); remember(D); buzz(12); if (popKind === 'keep') { swSet('mPause', D.paused); popSay(D.paused ? '모든 기기에서 저장이 멈췄어요' : '다시 저장할 수 있어요'); } if (mode === 'home') { showHome(homeK); }
      });
    });
  }
  /* 백업 파일(드라이브 '자산관리 백업' 폴더)에서 지금 비어 있는 칸만 채워요. 먼저 몇 칸인지 세어 보여 주고, 한 번 더 눌러야 적혀요 */
  function openBoxes() {
    popOpen('boxes', '백업에서 되살리기', function (body) {
      ask(body, 'boxes', { action: 'boxes' }, has(D, 'paused'), openBoxes, function (data) {
        var l = (Array.isArray(data.list) ? data.list : []).filter(function (d) { return YMD.test(d); }); if (!l.length) { return '아직 백업 파일이 없어요'; }
        body.appendChild(el('p', 'popP', '지워진 칸만 채워요. 지금 있는 금액은 바뀌지 않아요'));
        var g = grpBox(body); l.forEach(function (d) { var b = el('button', 'mi', ''); b.type = 'button'; b.appendChild(el('span', 'mt', dlong(d) + ' 백업')); b.onclick = function () { boxLook(d); }; g.appendChild(goMark(b)); });
      });
    });
  }
  function boxLook(day) {
    popOpen('boxes', dlong(day) + ' 백업', function (body, btns) {
      ask(body, 'boxes', { action: 'restore', day: day, dry: true }, true, openBoxes, function (data) {
        var r = data.did || {}, lost = Array.isArray(r.lost) ? r.lost : []; if (!r.cells && !r.keep) { return lost.length ? '채울 빈칸이 없어요. 시트에 줄이 없는 날짜: ' + lost.map(dlong).join(', ') : '지워진 것이 없어요'; }
        var g = grpBox(body), add = function (n, v) { var d = el('div', 'hsR'); d.appendChild(el('span', 'hsN', n)); d.appendChild(el('span', 'hsV', v)); g.appendChild(d); };
        if (r.cells) { add('기록 금액', r.cells + '칸'); add('날짜', r.days.slice(0, 4).map(dlong).join(', ') + (r.days.length > 4 ? ' 외 ' + (r.days.length - 4) + '일' : '')); } if (r.keep) { add('메모·목표·넣은 돈', r.keep + '칸'); } if (lost.length) { add('줄이 없어 못 넣음', lost.map(dlong).join(', ')); }
        var ok = popBtn('되살리기', 'save', function () {
          ok.disabled = true; popSay('시트에 적는 중');
          withLogin(function () { call({ action: 'restore', day: day }).then(function (res) { if (!res.ok) { ok.disabled = false; popSay(failText(res), 'bad'); return; } popClose(true); applyData(res.data); buzz(15); say('기록 금액 ' + ((res.data.did && res.data.did.cells) || 0) + '칸을 되살렸어요'); }); });
        }); btns.appendChild(ok);
      });
    });
  }

  /* 표 파일(CSV): 기록·자산·넣은 돈·목표를 한 파일로. 엑셀과 구글 시트에서 열려요. 비트코인 수량은 담지 않아요 */
  function csvCell(v) {
    if (v === null || v === undefined) { return ''; } if (typeof v === 'number') { return String(v); }
    var t = String(v); if (/^[=+\-@\t\r]/.test(t)) { t = "'" + t; } /* 이름이 수식으로 읽히지 않게 */ return /[",\n\r]/.test(t) ? '"' + t.replace(/"/g, '""') + '"' : t;
  }
  function csvText() {
    var A = allA(), rows = [['기록'], ['날짜', '총합', '순자산'].concat(A.map(function (a) { return nmOf(a.name); }), ['메모', '적은 날'])];
    recList().forEach(function (o) { var t = recSum(o.vals, o.date); rows.push([o.date, t.tot, Math.round(t.net)].concat(A.map(function (_, k) { return num(o.vals[k]); }), [memoOf(o.date), (D.wrote && D.wrote[o.date]) || ''])); });
    rows.push([], ['자산'], ['이름', '분류', '내 몫 %', '몫 바뀌는 날', '바뀐 뒤 몫 %', '빼고 셈하는 금액', '시작일', '종료일', '매달 넣는 돈']);
    A.forEach(function (a) { rows.push([a.name, a.cat, Math.round(a.ratio * 1e4) / 100, a.ratioDate, a.ratioDate ? Math.round(a.ratio2 * 1e4) / 100 : '', a.excl, a.start, a.end, a.monthly]); });
    rows.push([], ['넣은 돈'], ['날짜', '자산', '금액']); Object.keys(FL).sort().forEach(function (d) { Object.keys(FL[d]).forEach(function (n) { rows.push([d, n, FL[d][n]]); }); });
    rows.push([], ['목표'], ['목표 순자산', goalNow()], ['매달 모을 돈', planNow()]); var tg = targetsNow(); Object.keys(tg).forEach(function (n) { rows.push(['목표 비율 ' + n + ' %', tg[n]]); });
    return '\ufeff' + rows.map(function (r) { return r.map(csvCell).join(','); }).join('\r\n') + '\r\n';
  }
  function openCsv() {
    popOpen('csv', '기록을 표 파일로 받기', function (body, btns) {
      body.appendChild(el('p', 'popP', '모든 날짜의 금액이 이 폰의 다운로드 폴더에 그대로 저장돼요. 잠기지 않는 파일이라 다른 사람이 쓰는 폰에서는 받지 마세요'));
      btns.appendChild(popBtn('받기', 'save', function () {
        var a = document.createElement('a'); if (!('download' in a && window.URL && URL.createObjectURL && window.Blob)) { popSay('이 브라우저는 파일로 받을 수 없어요', 'bad'); return; }
        var u = URL.createObjectURL(new Blob([csvText()], { type: 'text/csv;charset=utf-8' })); a.href = u; a.download = '자산기록-' + D.today + '.csv'; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a); setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
        buzz(12); popClose(true); say('표 파일로 받았어요');
      }));
    });
  }

  /* 로그인한 기기: 목록을 열면 '새 기기' 알림은 본 것으로 해요. 다른 기기는 하나씩 로그아웃시킬 수 있어요 */
  var freshDev = [];
  function devName(d) { var t = /android/.test(d) ? '안드로이드' : /ios/.test(d) ? '아이폰' : /desktop/.test(d) ? '컴퓨터' : '알 수 없는 기기'; return t + (/app/.test(d) ? ' 앱' : ''); }
  function openDevices() {
    var had = freshDev.map(function (x) { return x.k; });
    outAllArmed = false; popOpen('dev', '로그인한 기기', function (body, btns) {
      ask(body, 'dev', { action: 'devices' }, has(D, 'paused'), openDevices, function (data) {
        if (freshDev.length) { freshDev = []; call({ action: 'seen' }); if (mode === 'home') { var b0 = $('devBtn'); if (b0) { b0.remove(); } } }
        var paint = function (l) {
          body.textContent = ''; if (!l.length) { body.appendChild(el('p', 'popP', '로그인 유지 중인 기기가 없어요')); return; }
          var g = grpBox(body); l.forEach(function (x) {
            var day = function (t) { return dlong(new Date(t + 9 * 3600000).toISOString().slice(0, 10)); }, r = el('div', 'dayR'), n = el('div', 'devT'); n.appendChild(el('b', '', devName(x.dev) + (x.me ? ' (이 기기)' : had.indexOf(x.k) >= 0 ? ' (새로 로그인)' : ''))); n.appendChild(el('span', '', day(x.made) + ' 로그인 · 마지막 ' + day(Math.max(x.used, x.made)))); r.appendChild(n);
            if (!x.me) {
              var kb = popBtn('로그아웃', 'mgB', function () { if (!kb.dataset.armed) { kb.dataset.armed = '1'; kb.textContent = '한 번 더'; return; } kb.disabled = true; call({ action: 'kick', k: x.k }).then(function (res) { if (!res.ok) { kb.disabled = false; popSay(failText(res), 'bad'); return; } buzz(12); paint(res.data.list || []); popSay('그 기기를 로그아웃했어요'); }); });
              kb.setAttribute('aria-label', devName(x.dev) + ' 로그아웃'); r.appendChild(kb);
            }
            g.appendChild(r);
          });
          body.appendChild(el('p', 'popP devP', '모르는 기기가 있으면 로그아웃하고 구글 비밀번호도 바꿔 주세요'));
          btns.textContent = ''; btns.appendChild(popBtn('모든 기기에서 로그아웃', 'ghost', function () { outAll(popSay); }));
        };
        paint(Array.isArray(data.list) ? data.list : []);
      });
    });
  }

  /* 최근 문제: 언제 어느 화면에서 어떤 종류의 문제가 났는지만(금액·이름 없음). 도움을 청할 때 이 화면을 보여 주면 돼요 */
  var PROB_AT = [['chart', '그래프'], ['pop', '작은 창'], ['lock', '잠금 화면'], ['manage', '자산 관리'], ['home', '홈화면'], ['step', '금액 입력'], ['review', '저장 전 확인'], ['done', '저장 완료']]; /* 27-fit errWhere의 화면 이름 → 우리말 */
  function probAt(w) { var f = PROB_AT.filter(function (p) { return String(w || '').indexOf(p[0]) >= 0; })[0]; return f ? f[1] : '앱'; }
  function openProblems() {
    popOpen('prob', '최근 문제', function (body) {
      ask(body, 'prob', { action: 'problems' }, has(D, 'paused'), openProblems, function (data) {
        var l = Array.isArray(data.list) ? data.list : []; if (!l.length) { return '문제가 없었어요'; }
        var g = grpBox(body); l.forEach(function (x) { var t = new Date(x.at + 9 * 3600000).toISOString(), r = el('div', 'hsR'); r.appendChild(el('span', 'hsN', dshort(t.slice(0, 10)) + ' ' + t.slice(11, 16))); r.appendChild(el('span', 'hsV', (x.kind === 'server' ? '서버' : probAt(x.where) + ' · ' + x.kind) + (x.ver ? ' · ' + x.ver : ''))); g.appendChild(r); });
      });
    });
  }
