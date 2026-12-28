  /* 목표: 서버에 하나만 둬요(만 원 단위로 받아 원으로). 달성 예상은 확정 기록 최근 1년의 기울기로 */
  function goalNow() { var g = D ? num(D.goal) : null; return g !== null && g >= 10000 ? g : null; }
  function planNow() { var p = D ? num(D.plan) : null; return p !== null && p >= 10000 ? p : null; } /* 매달 모을 돈(서버 22) */
  var goalOpen = false, goalBusy = false, goalBack = null, goalClrArmed = false;
  function goalSay(t, kind) { var m = $('goalMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openGoal() {
    if (!D || goalOpen) { return; }
    goalOpen = true; goalVia = viaTake(); $('goalUp').hidden = !goalVia; guardLater(); goalBusy = false; goalClrArmed = false; goalBack = document.activeElement || null;
    var gl = goalNow();
    $('goalIn').value = gl === null ? '' : String(Math.round(gl / 10000));
    $('planF').classList.toggle('hide', !has(D, 'plan')); $('planIn').value = planNow() === null ? '' : String(Math.round(planNow() / 10000)); $('planIn').placeholder = trend && futLast() >= 0 ? (futNet = true, String(futMon0() / 1e4)) : ''; futNet = false; /* 비워 두면 매달 넣는 돈(흐린 숫자)으로. 서버 22부터 */
    $('goalClr').classList.toggle('hide', gl === null); $('goalClr').textContent = '지우기';
    leftBack('goal', $('goalBox')); goalHint(); goalSay('');
    unshut('goalBox'); $('charts').setAttribute('aria-hidden', 'true');
    setTimeout(function () { try { $('goalIn').focus(); } catch (x) {} }, 30);
  }
  function closeGoal() {
    if (!goalOpen) { return; }
    goalOpen = false; goalVia = ''; guardLater(); shut('goalBox'); $('charts').removeAttribute('aria-hidden');
    var to = goalBack; goalBack = null; if (to && to.focus && to.offsetParent !== null) { try { to.focus(); } catch (x) {} } else { $('plot').focus(); }
  }
  function goalVal(id) { /* 만 원 단위 숫자만. 1만 원 ~ 10억 만 원(10조 원) */
    var t = String($(id || 'goalIn').value || '').replace(/[,\s]/g, '');
    if (!/^\d{1,9}$/.test(t)) { return null; }
    var v = +t; return v >= 1 ? v * 10000 : null;
  }
  function goalHint() { /* 지금 목표 그대로면 달성 예상도 함께(22.9: 그래프 위 목표 글에서 옮김) */
    var v = goalVal(), eta = v !== null && v !== null ? futEta(v, has(D, 'plan') ? goalVal('planIn') : null) : '';
    var lr = liveDay() || recList().pop(), n = lr ? recSum(lr.vals, lr.date).net : null, p = v === null || !(n > 0) ? 0 : Math.min(100, Math.floor(n / v * 100)), top = $('goalTop'), long = /\. /.test(eta);
    top.hidden = v === null || !eta; $('goalEta').textContent = long ? eta.split('. ')[0] : eta; $('goalPct').textContent = hid() ? '' : p + '%'; top.querySelector('b').style.width = (hid() ? 0 : p) + '%';
    $('goalHint').textContent = v === null ? '만 원 단위. 3억이면 30000' : long ? eta.split('. ')[1] : '';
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
        buzz(12); closeGoal(); draw();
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
  function leaveGoal() { leftKeep('goal', $('goalBox')); closeGoal(); }
  function goalBackTo() { var v = goalVia; leaveGoal(); viaBack(v); }
  $('goalNo').onclick = leaveGoal; $('goalUp').onclick = goalBackTo;
  document.addEventListener('keydown', function (e) { if (goalOpen && e.key === 'Escape') { e.stopPropagation(); leaveGoal(); } }, true);

