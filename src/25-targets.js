  /* A9 분류별 목표 비율: 서버에 하나만. 구성 목록에서 5%p 넘게 벗어나면 목표 글자를 진하게 */
  function targetsNow() { var t = D && D.targets && typeof D.targets === 'object' && !Array.isArray(D.targets) ? D.targets : {}; var o = Object.create(null); Object.keys(t).forEach(function (k) { var n = t[k]; if (typeof n === 'number' && isFinite(n) && n > 0 && n <= 100) { o[k] = Math.round(n); } }); return o; }
  var tgBusy = false;
  function openTargets(names, nowPc) {
    if (!D) { return; }
    names = names.filter(function (n) { return typeof n === 'string' && n.length > 0 && n.length <= 80; }).slice(0, 12); /* 22.9: 분류 이름을 자르지 않아요(서버 17도 80자까지) */
    var cur0 = targetsNow();
    popOpen('targets', '분류별 목표 비율', function (body, btns) {
      var ul = el('ul', 'tgL'), ins = [];
      names.forEach(function (n, j) {
        var li = el('li', ''), lab = el('label', 'tnm', n); lab.setAttribute('for', 'tg' + j); li.appendChild(lab);
        li.appendChild(el('span', 'tnow', '지금 ' + (nowPc[n] !== undefined ? nowPc[n] : 0) + '%'));
        var inp = el('input', 'tin'); inp.id = 'tg' + j; inp.type = 'text'; inp.setAttribute('inputmode', 'numeric'); inp.setAttribute('maxlength', '3'); inp.setAttribute('autocomplete', 'off'); inp.setAttribute('aria-label', n + ' 목표 비율(%)');
        inp.value = cur0[n] !== undefined ? String(cur0[n]) : ''; li.appendChild(inp); li.appendChild(el('span', 'tu', '%'));
        inp.addEventListener('input', function () { inp.value = inp.value.replace(/[^0-9]/g, '').slice(0, 3); paint(); });
        ins.push({ n: n, i: inp }); ul.appendChild(li);
      });
      body.appendChild(ul);
      var sum = el('p', 'ghint', ''); sum.id = 'tgSum'; body.appendChild(sum);
      var read = function () { var o = {}, s = 0, bad = false; ins.forEach(function (x) { if (x.i.value === '') { return; } var v = parseInt(x.i.value, 10); if (!(v >= 0 && v <= 100)) { bad = true; return; } if (v > 0) { o[x.n] = v; s += v; } }); return { o: o, s: s, bad: bad || s > 100 }; };
      var paint = function () { var r = read(); sum.textContent = '합계 ' + r.s + '%' + (r.s > 100 ? ' · 100%를 넘어요' : r.s < 100 && r.s > 0 ? ' · ' + (100 - r.s) + '% 남음' : ''); sum.className = 'ghint' + (r.s > 100 ? ' bad' : ''); };
      paint();
      var send = function (o) {
        if (tgBusy) { return; }
        if (whenFresh({ kind: 'targets', fn: function () { if (popKind === 'targets') { send(o); } } })) { popSay('새 값 받는 중'); return; } /* 화면 28 */
        tgBusy = true; popSay('정하는 중');
        var run = function () {
          call({ action: 'targets', targets: o }).then(function (res) {
            tgBusy = false;
            if (!res.ok) {
              if (AUTH_ERR.test(res.error)) { popClose(true); handleFail(res, function () { openTargets(names, nowPc); }); return; }
              popSay(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 목표 비율을 정할 수 있어요.' : failText(res), 'bad'); buzz([20, 60, 20]); return;
            }
            D.targets = res.data && res.data.targets && typeof res.data.targets === 'object' ? res.data.targets : o; remember(D); if (pendFresh) { pendFresh.targets = D.targets; } /* 화면 28 */
            buzz(12); popClose(); animNext = false; draw();
          });
        };
        if (!withLogin(run)) { tgBusy = false; popSay(''); }
      };
      var row = el('div', 'pair gb');
      if (Object.keys(cur0).length) { row.appendChild(popBtn('모두 지우기', 'ghost danger', function () { send({}); })); }
      row.appendChild(popBtn('저장', 'save', function () { var r = read(); if (r.bad) { popSay('합이 100%를 넘어요', 'bad'); return; } send(r.o); }));
      btns.appendChild(row);
    });
  }

