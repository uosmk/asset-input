  /* 목표: 서버에 하나만 둬요(만 원 단위로 받아 원으로). 달성 예상은 확정 기록 최근 1년의 기울기로 */
  function goalNow() { var g = D ? num(D.goal) : null; return g !== null && g >= 10000 ? g : null; }
  function goalEta(T) {
    var gl = goalNow(); if (gl === null || !T) { return ''; }
    var fx = []; T.dates.forEach(function (_, k) { if (!T.est[k] && T.net[k] !== null) { fx.push(k); } });
    if (!fx.length) { return ''; }
    var last = fx[fx.length - 1];
    if (T.net[last] >= gl) { return '이미 넘었어요'; }
    var win = fx.filter(function (k) { return T.t[last] - T.t[k] <= 366 * 86400000; });
    if (win.length < 3 || T.t[last] - T.t[win[0]] < 90 * 86400000) { return '기록이 더 쌓이면 예상해요'; }
    var n = win.length, mx = 0, my = 0, sxy = 0, sxx = 0;
    win.forEach(function (k) { mx += T.t[k] / n; my += T.net[k] / n; });
    win.forEach(function (k) { var dx = T.t[k] - mx; sxy += dx * (T.net[k] - my); sxx += dx * dx; });
    var slope = sxx > 0 ? sxy / sxx : 0; /* 원/ms */
    if (slope <= 0) { return '최근 1년은 늘지 않았어요'; }
    /* B6: 기울기의 표준오차만큼 빠르게·느리게 잡아 범위로 말해요(점 하나로 말하면 너무 단정해 보여서) */
    var rss = 0, b0 = my - slope * mx; win.forEach(function (k) { var e = T.net[k] - (b0 + slope * T.t[k]); rss += e * e; });
    var se = n > 2 && sxx > 0 ? Math.sqrt(rss / (n - 2) / sxx) : 0, gap = gl - T.net[last], LIM = 50 * 365.25 * 86400000;
    var when = function (sl) { return sl > 0 ? T.t[last] + gap / sl : Infinity; };
    var mid = when(slope), early = when(slope + se), late = when(slope - se);
    if (mid - T.t[last] > LIM) { return '50년 넘게 걸려요'; }
    var ym = function (t) { var d = new Date(t + 9 * 3600000); return { y: d.getUTCFullYear() % 100, m: d.getUTCMonth() + 1 }; }; /* 한국 날짜로 */
    var a = ym(early), b = ym(late);
    if (late - T.t[last] > LIM) { return '이 속도면 ' + a.y + '년 ' + a.m + '월 이후'; }
    if (a.y === b.y && a.m === b.m) { return '이 속도면 ' + a.y + '년 ' + a.m + '월쯤'; }
    return '이 속도면 ' + a.y + '년 ' + a.m + '월~' + (a.y === b.y ? '' : b.y + '년 ') + b.m + '월쯤';
  }
  var goalOpen = false, goalBusy = false, goalBack = null, goalClrArmed = false;
  function goalSay(t, kind) { var m = $('goalMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function openGoal() {
    if (!D || goalOpen) { return; }
    goalOpen = true; goalBusy = false; goalClrArmed = false; goalBack = document.activeElement || null;
    var gl = goalNow();
    $('goalIn').value = gl === null ? '' : String(Math.round(gl / 10000));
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
  function goalVal() { /* 만 원 단위 숫자만. 1만 원 ~ 10억 만 원(10조 원) */
    var t = String($('goalIn').value || '').replace(/[,\s]/g, '');
    if (!/^\d{1,9}$/.test(t)) { return null; }
    var v = +t; return v >= 1 ? v * 10000 : null;
  }
  function goalHint() { /* 지금 목표 그대로면 달성 예상도 함께(22.9: 그래프 위 목표 글에서 옮김) */
    var v = goalVal(), eta = v !== null && v === goalNow() ? goalEta(trend) : '';
    $('goalHint').textContent = v === null ? '만 원 단위로 적어요. 3억이면 30000' : '= ' + fmt(v) + '원' + (eta ? ' · ' + eta : '');
  }
  function goalSend(v) {
    if (goalBusy) { return; }
    if (whenFresh({ kind: 'goal', fn: function () { if (goalOpen) { goalSend(v); } else { goalBusy = false; } } })) { goalSay('새 값 받는 중'); return; } /* 화면 28 */
    goalBusy = true; goalSay(v === null ? '지우는 중' : '정하는 중');
    var run = function () {
      call({ action: 'goal', goal: v }).then(function (res) {
        goalBusy = false;
        if (!res.ok) {
          if (AUTH_ERR.test(res.error)) { closeGoal(); handleFail(res, function () { openGoal(); }); return; }
          goalSay(res.error === 'unknown_action' ? '서버를 새 버전으로 올리면 목표를 정할 수 있어요.' : failText(res), 'bad'); buzz([20, 60, 20]); return;
        }
        D.goal = res.data && res.data.goal !== undefined ? res.data.goal : v; if (pendFresh) { pendFresh.goal = D.goal; } /* 화면 28: 쥐고 있던 새 값에도 */
        buzz(12); closeGoal(); animNext = false; draw();
      });
    };
    if (!withLogin(run)) { goalBusy = false; goalSay(''); }
  }
  $('goalIn').addEventListener('input', function () { goalHint(); goalSay(''); });
  $('goalIn').addEventListener('keydown', function (e) { if (e.key === 'Enter') { e.preventDefault(); $('goalOk').click(); } });
  $('goalOk').onclick = function () { var v = goalVal(); if (v === null) { goalSay('숫자로 적어 주세요', 'bad'); return; } goalSend(v); };
  $('goalClr').onclick = function () {
    if (!goalClrArmed) { goalClrArmed = true; $('goalClr').textContent = '한 번 더 누르면 지워요'; return; }
    goalSend(null);
  };
  $('goalNo').onclick = closeGoal;
  document.addEventListener('keydown', function (e) { if (goalOpen && e.key === 'Escape') { e.stopPropagation(); closeGoal(); } }, true);

