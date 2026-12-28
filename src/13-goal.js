  /* 목표: 서버에 하나만 둬요(만 원 단위로 받아 원으로). 달성 예상은 확정 기록 최근 1년의 기울기로 */
  function goalNow() { var g = D ? num(D.goal) : null; return g !== null && g >= 10000 ? g : null; }
  function planNow() { var p = D ? num(D.plan) : null; return p !== null && p >= 10000 ? p : null; } /* 매달 모을 돈(서버 22) */
  function goalSaves() { /* 매달 넣는 돈(내 몫)과 끝나는 때. 빚 갚는 돈은 통장에서 나가는 돈이라 세지 않아요 */
    return allA().filter(function (a) { return a.monthly > 0 && !isDebt(a) && YMD.test(a.start || ''); }).map(function (a) { return { m: a.monthly * shareAt(a, D.today), s: ms(a.start), e: a.end && YMD.test(a.end) ? ms(a.end) : null }; });
  }
  function goalEta(T, plan) { /* 셈은 RULES.eta, 여기서는 말로만 */
    var gl = goalNow(); if (gl === null || !T) { return ''; }
    var pts = []; T.dates.forEach(function (_, k) { if (!T.est[k] && T.net[k] !== null) { pts.push([T.t[k], T.net[k]]); } });
    var r = RULES.eta(pts, gl, goalSaves(), plan === undefined ? planNow() : plan), why = r.plan ? '정한 돈대로면 ' : r.cut ? '끝나는 적금을 빼면 ' : '이 속도면 ';
    if (r.k === 'done') { return '이미 넘었어요'; } if (r.k === 'few') { return '기록이 더 쌓이면 예상해요'; } if (r.k === 'flat') { return '최근 1년은 늘지 않았어요'; }
    if (r.k === 'stop') { return '적금이 끝나면 지금 속도로는 닿지 않아요. 매달 모을 돈을 적어 보세요'; } if (r.k === 'far') { return '50년 넘게 걸려요'; } if (r.k !== 'ok') { return ''; }
    var ym = function (t) { var d = new Date(t + 9 * 3600000); return { y: d.getUTCFullYear() % 100, m: d.getUTCMonth() + 1 }; }; /* 한국 날짜로 */
    var a = ym(r.a); if (r.b === Infinity) { return why + a.y + '년 ' + a.m + '월 이후'; } var b = ym(r.b);
    if (a.y === b.y && a.m === b.m) { return why + a.y + '년 ' + a.m + '월쯤'; }
    return why + a.y + '년 ' + a.m + '월~' + (a.y === b.y ? '' : b.y + '년 ') + b.m + '월쯤';
  }
  var goalOpen = false, goalBusy = false, goalBack = null, goalClrArmed = false;
  function goalSay(t, kind) { var m = $('goalMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openGoal() {
    if (!D || goalOpen) { return; }
    goalOpen = true; goalBusy = false; goalClrArmed = false; goalBack = document.activeElement || null;
    var gl = goalNow();
    $('goalIn').value = gl === null ? '' : String(Math.round(gl / 10000));
    $('planF').classList.toggle('hide', !has(D, 'plan')); $('planIn').value = planNow() === null ? '' : String(Math.round(planNow() / 10000)); /* 서버 22부터 */
    $('goalClr').classList.toggle('hide', gl === null); $('goalClr').textContent = '목표 지우기';
    goalHint(); goalSay('');
    $('goalBox').classList.remove('hide'); $('charts').setAttribute('aria-hidden', 'true');
    setTimeout(function () { try { $('goalIn').focus(); } catch (x) {} }, 30);
  }
  function closeGoal() {
    if (!goalOpen) { return; }
    goalOpen = false; $('goalBox').classList.add('hide'); $('charts').removeAttribute('aria-hidden');
    var to = goalBack; goalBack = null; if (to && to.focus && to.offsetParent !== null) { try { to.focus(); } catch (x) {} } else { $('plot').focus(); }
  }
  function goalVal(id) { /* 만 원 단위 숫자만. 1만 원 ~ 10억 만 원(10조 원) */
    var t = String($(id || 'goalIn').value || '').replace(/[,\s]/g, '');
    if (!/^\d{1,9}$/.test(t)) { return null; }
    var v = +t; return v >= 1 ? v * 10000 : null;
  }
  function goalHint() { /* 지금 목표 그대로면 달성 예상도 함께(22.9: 그래프 위 목표 글에서 옮김) */
    var v = goalVal(), eta = v !== null && v === goalNow() ? goalEta(trend, has(D, 'plan') ? goalVal('planIn') : null) : '';
    $('goalHint').textContent = v === null ? '만 원 단위로 적어요. 3억이면 30000' : '= ' + fmt(v) + '원' + (eta ? ' · ' + eta : '');
  }
  function goalSend(v) {
    if (goalBusy) { return; }
    if (whenFresh({ kind: 'goal', fn: function () { if (goalOpen) { goalSend(v); } else { goalBusy = false; } } })) { goalSay('새 값 받는 중'); return; } /* 화면 28 */
    goalBusy = true; goalSay(v === null ? '지우는 중' : '정하는 중');
    var run = function () {
      var body = { action: 'goal', goal: v }; if (has(D, 'plan')) { body.plan = v === null ? null : goalVal('planIn'); }
      call(body).then(function (res) {
        goalBusy = false;
        if (!res.ok) {
          if (AUTH_ERR.test(res.error)) { closeGoal(); handleFail(res, function () { openGoal(); }); return; }
          goalSay(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 목표를 정할 수 있어요.' : failText(res), 'bad'); buzz([20, 60, 20]); return;
        }
        D.goal = res.data && res.data.goal !== undefined ? res.data.goal : v; if (res.data && has(res.data, 'plan')) { D.plan = res.data.plan; } remember(D); if (pendFresh) { pendFresh.goal = D.goal; pendFresh.plan = D.plan; } /* 화면 28: 쥐고 있던 새 값에도 */
        buzz(12); closeGoal(); animNext = false; draw();
      });
    };
    if (!withLogin(run)) { goalBusy = false; goalSay(''); }
  }
  ['goalIn', 'planIn'].forEach(function (id) {
    $(id).addEventListener('input', function () { goalHint(); goalSay(''); });
    $(id).addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('goalOk').click(); } });
  });
  $('goalOk').onclick = function () { var v = goalVal(); if (v === null) { goalSay('숫자로 적어 주세요', 'bad'); return; } if (String($('planIn').value).trim() && goalVal('planIn') === null) { goalSay('매달 모을 돈도 숫자로 적어 주세요', 'bad'); return; } goalSend(v); };
  $('goalClr').onclick = function () {
    if (!goalClrArmed) { goalClrArmed = true; $('goalClr').textContent = '한 번 더 누르면 지워요'; return; }
    goalSend(null);
  };
  $('goalNo').onclick = closeGoal;
  document.addEventListener('keydown', function (e) { if (goalOpen && e.key === 'Escape') { e.stopPropagation(); closeGoal(); } }, true);

