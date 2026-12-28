  var shown = [], drawnAt = '';
  /* 그래프 아래 풀이 목록(그날·넣은 돈·메모·자산)은 그리면서 채워져 그림 칸 높이를 바꿔요.
     잰 높이와 달라졌으면 그 자리에서 한 번 더 그려, 그림이 목록 위로 넘치지 않게(22.8 화면 점검에서 찾음) */
  function draw() {
    var free = function () { var m = $('mix'); if (m.style) { m.style.removeProperty('min-height'); } };
    drawPass(); free();
    if (!trend || !chartsOpen) { return; }
    if ($('plot').clientWidth + 'x' + $('plot').clientHeight !== drawnAt) { animNext = entering; drawPass(); free(); } /* 처음 열 때(목록이 비어 있던 때)·목록 줄 수가 바뀐 때 */
  }
  function drawPass() {
    if (!trend || !chartsOpen) { return; }
    entering = animNext; animNext = false; drawnAt = $('plot').clientWidth + 'x' + $('plot').clientHeight;
    if (!tlOn()) { futOff(); } graphTint(); var tab = tabNow(), segI = VIEWS.indexOf(tab); if ($('seg').style) { $('seg').style.setProperty('--si', String(Math.max(0, segI))); }
    Array.prototype.forEach.call($('seg').children, function (b) { b.setAttribute('aria-selected', b.dataset.v === tab ? 'true' : 'false'); b.tabIndex = b.dataset.v === tab ? 0 : -1; });
    if (entering) { tipOn = false; }
    var cb = $('charts'); cb.setAttribute('data-place', place); cb.setAttribute('data-v', view); if (view === 'mix') { var mt = assetTrend(); cb.style.setProperty('--rows', String(Math.max(trend.cats.length, mt ? mt.cats.filter(function (q) { return q.values.some(function (v) { return v > 0; }); }).length : 0, 1) + (trend.dates.some(function (d) { return mixDebt(d); }) ? 1.5 : 0))); } /* 화면 36: 분류와 자산의 그래프 높이가 같게 */
    curA = (view === 'mix' && mixBy !== 'cat') || (view === 'trend' && !!oneA); shownT = trend; axT1 = 0;
    if (jumpAt && !curA) { var jk = trend.dates.indexOf(jumpAt); if (jk >= 0) { selAt = jk; } jumpAt = ''; } /* B3: 방금 저장한 날을 짚고 열어요 */
    if (jumpAt && curA && view === 'trend') { var ja = jumpAt; jumpAt = ''; recOps().forEach(function (o, q) { if (o.date === ja) { selA = q; } }); }
    var mx = $('mix'), mh = mx.hidden ? 0 : mx.offsetHeight; if (mh && mx.style) { mx.style.setProperty('min-height', mh + 'px'); } /* 비우는 동안에도 목록 높이를 붙잡아, 그림 칸을 목록이 있는 높이로 재요 */
    mx.hidden = tlOn(); mx.textContent = ''; mx.classList.remove('tgt'); $('keys').classList.remove('hide'); /* 추이에서도 아래에 그날 풀이 */
    Array.prototype.forEach.call($('rng').children, function (b) { b.setAttribute('aria-pressed', b.dataset.r === range ? 'true' : 'false'); });
    shown = (view === 'trend' ? drawTrend() : view === 'month' ? drawMonth() : drawMix()) || [];
    stepSync(); paintHead(); cmpRow();
    entering = false;
  }
  /* 화면 29: 이전·다음 기록으로 한 칸씩. 손가락으로 짚기 어려운 촘촘한 날도 정확히 골라요 */
  function stepSync() {
    var c = view === 'trend' && cmpD ? (shownT || trend).dates.indexOf(cmpD) : -1, me = c >= 0 && cmpAct === 'a' ? c : selGet(), ot = c < 0 ? -1 : cmpAct === 'a' ? selGet() : c, at = shown.indexOf(me);
    var can = function (d) { var t = at + d; if (t >= 0 && t < shown.length && shown[t] === ot) { t += d; } return at >= 0 && t >= 0 && t < shown.length ? t : -1; };
    $('stepBox').classList.toggle('hide', shown.length < 2);
    stepTo = { '-1': can(-1), '1': can(1) };
    $('stepPrev').setAttribute('aria-disabled', stepTo['-1'] < 0 ? 'true' : 'false');
    $('stepNext').setAttribute('aria-disabled', stepTo['1'] < 0 ? 'true' : 'false');
  }
  var stepTo = {};
  function stepBy(d) {
    var to = stepTo[String(d)]; if (!trend || !(to >= 0)) { return; } if (tlOn()) { buzz(6); tlTo(shown[to]); return; }
    if (view === 'trend' && cmpD) { cmpMove(shown[to]); } else { selSet(shown[to]); } tipOn = false; edArmed = false; buzz(6); draw();
  }
  $('stepPrev').onclick = function () { stepBy(-1); };
  $('stepNext').onclick = function () { stepBy(1); };
  function goView(v, focusTab) { /* 탭 바꾸기: 누르기·화살표·밀기가 모두 여기로 */
    if (v === tabNow()) { return; }
    if (v === 'cmp') { goPlace('cmp'); } else if (place === 'cmp') { seeView = v; goPlace('see'); } else { view = v; animNext = true; tipOn = false; buzz(8); draw(); }
    if (focusTab) { Array.prototype.forEach.call($('seg').children, function (b) { if (b.dataset.v === v) { b.focus(); } }); }
  }
  /* 손가락(또는 마우스)으로 그래프를 짚으면 그날 값이 위 큰 숫자에 나와요 */
  function nearestAt(clientX) {
    var svg = $('plot').querySelector('svg'); if (!svg || !shown.length) { return -1; }
    var r = svg.getBoundingClientRect(), f = frame(), px = clientX - r.left, best = shown[0], bd = Infinity;
    shown.forEach(function (k, j) {
      var tt = (shownT || trend).t, a = tt[shown[0]], b = axT1 || tt[shown[shown.length - 1]];
      var x = view === 'month' && monBy === 'each' ? MONTH_L + (f.W - MONTH_L - f.r) / shown.length * (j + 0.5)
        : f.l + 4 + (b === a ? 0.5 : (tt[k] - a) / (b - a)) * (f.W - f.l - f.r - 4);
      if (Math.abs(x - px) < bd) { bd = Math.abs(x - px); best = k; }
    });
    return best;
  }
  (function scrub() {
    var p = $('plot'), down = false, fadeT = 0, grab = false, two = null;
    var go = function (e) {
      if (view === 'trend' && cmpD) { /* 비교: 짚은 곳에서 가까운 손잡이가 따라와요 */
        clearTimeout(fadeT); tipOn = false; if (e.pointerType === 'mouse' && !down) { return; }
        var kc = nearestAt(e.clientX); if (!grab) { grab = true; cmpNear(e.clientX); } if (cmpMove(kc)) { if (e.pointerType !== 'mouse') { buzz(4); } draw(); } return;
      }
      var k = nearestAt(e.clientX), was = tipOn; tipOn = true; clearTimeout(fadeT);
      if (k >= 0 && (k !== selGet() || !was)) { if (k !== selGet() && e.pointerType !== 'mouse') { buzz(4); } selSet(k); draw(); }
    };
    var later = function (ms) { clearTimeout(fadeT); fadeT = setTimeout(tipFade, ms); }; /* 손을 떼면 말풍선이 살짝 머물다 사라져요 */
    /* 22.9(사용자 "터치로 너무 쉽게 그래프가 움직여"): 손가락이 닿자마자 움직이지 않아요.
       살짝 누르고 떼면(탭) 그 점을 고르고, 짚은 채 0.15초 머물거나 옆으로 10px 넘게 끌 때부터 따라가요.
       위아래로 먼저 움직이면 짚기가 아니라고 보고 아무것도 바꾸지 않아요. 마우스는 올리기만 해도 따라가요 */
    var st = null, holdT = 0, HOLD = 150, SLOP = 10;
    var twoGo = function () {
      var a = nearestAt(Math.min(two.xa, two.xb)), b = nearestAt(Math.max(two.xa, two.xb)); if (a < 0 || a === b) { return; }
      var T = shownT || trend; if (cmpD === T.dates[a] && selGet() === b) { return; }
      cmpD = T.dates[a]; selSet(b); cmpAct = 'b'; cmpPre = ''; tipOn = false; animNext = false; draw();
    };
    var arm = function () { if (st && !st.on) { st.on = true; go(st.last); } };
    p.addEventListener('pointerdown', function (e) {
      if (e.pointerType === 'mouse') { down = true; grab = false; go(e); return; }
      if (!e.isPrimary) { /* 둘째 손가락: 두 손가락 자리의 두 날을 바로 비교 */
        if (place !== 'cmp' || !st || two || shown.length < 2) { return; }
        clearTimeout(holdT); two = { a: st.id, b: e.pointerId, xa: st.last.clientX, xb: e.clientX }; st.dead = true; try { p.setPointerCapture(e.pointerId); } catch (x) {} twoGo(); return;
      }
      grab = false;
      st = { id: e.pointerId, x: e.clientX, y: e.clientY, t: Date.now(), on: false, dead: false, last: { clientX: e.clientX, pointerType: e.pointerType } };
      try { p.setPointerCapture(e.pointerId); } catch (x) {}
      clearTimeout(holdT); holdT = setTimeout(arm, HOLD);
    });
    p.addEventListener('pointermove', function (e) {
      if (e.pointerType === 'mouse') { go(e); return; }
      if (two) { if (e.pointerId === two.a) { two.xa = e.clientX; } else if (e.pointerId === two.b) { two.xb = e.clientX; } else { return; } twoGo(); return; }
      if (!st || st.dead) { return; }
      st.last = { clientX: e.clientX, pointerType: e.pointerType };
      var dx = Math.abs(e.clientX - st.x), dy = Math.abs(e.clientY - st.y);
      if (!st.on) {
        if (dy > SLOP && dy > dx) { st.dead = true; clearTimeout(holdT); return; } /* 위아래 움직임: 짚기 아님 */
        if (dx > SLOP) { clearTimeout(holdT); arm(); }
        return;
      }
      go(e);
    });
    var stop = function (e, cancel) {
      if (two) { if (e.pointerId === two.a || e.pointerId === two.b) { two = null; st = null; clearTimeout(holdT); } return; }
      clearTimeout(holdT);
      if (e.pointerType === 'mouse') { down = false; later(2500); return; }
      var s0 = st; st = null; if (!s0) { return; }
      if (!cancel && !s0.on && !s0.dead && Math.abs(e.clientX - s0.x) <= SLOP && Math.abs(e.clientY - s0.y) <= SLOP) { go(e); } /* 탭: 그 점 고르기 */
      if (s0.on || !cancel) { later(1400); }
    };
    p.addEventListener('pointerup', function (e) { stop(e, false); });
    p.addEventListener('pointercancel', function (e) { stop(e, true); });
    p.addEventListener('pointerleave', function (e) { if (e.pointerType === 'mouse') { later(400); } });
    p.addEventListener('blur', function () { later(200); });
    p.addEventListener('keydown', function (e) {
      if (!shown.length) { return; }
      if (view === 'trend' && cmpD) { if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') { e.preventDefault(); stepBy(e.key === 'ArrowLeft' ? -1 : 1); } return; }
      var at = Math.max(0, shown.indexOf(selGet()));
      if (e.key === 'ArrowLeft') { at = Math.max(0, at - 1); } else if (e.key === 'ArrowRight') { at = Math.min(shown.length - 1, at + 1); }
      else if (e.key === 'Home') { at = 0; } else if (e.key === 'End') { at = shown.length - 1; } else { return; }
      e.preventDefault(); selSet(shown[at]); tipOn = true; draw();
    });
  })();
  var VIEWS = ['trend', 'month', 'mix', 'cmp'];
  function tabNow() { return place === 'cmp' ? 'cmp' : view; }
  Array.prototype.forEach.call($('seg').children, function (b) {
    b.onclick = function () { goView(b.dataset.v, false); };
    b.addEventListener('keydown', function (e) { /* 탭 사이는 좌우 화살표로 */
      if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') { return; }
      e.preventDefault(); var at = VIEWS.indexOf(tabNow()); goView(VIEWS[(at + (e.key === 'ArrowRight' ? 1 : VIEWS.length - 1)) % VIEWS.length], true);
    });
  });
  Array.prototype.forEach.call($('rng').children, function (b) { /* 기간: 1년·3년·전체 */
    b.onclick = function () { if (range === b.dataset.r) { return; } range = b.dataset.r; prefSet('asset.range', range); if (tlOn()) { buzz(8); tlRange(); return; } animNext = true; tipOn = false; buzz(8); draw(); };
  });
  function toLatest() { /* 22.11: 짚어 둔 날을 풀고 가장 최근 날로 */
    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; } if (tlOn()) { if (selAt !== futLast()) { buzz(6); tlHome(); } return; } /* 비교 중엔 빈 곳을 눌러도 그대로 */
    var moved = selGet() !== shown[shown.length - 1] || tipOn;
    selAt = -1; selA = -1; tipOn = false; edArmed = false;
    if (moved) { buzz(6); draw(); }
  }
  (function outside() { /* 그래프 밖 빈 곳·글자·목록을 가볍게 누르면 최근으로. 버튼과 탭은 제 할 일만 하고, 밀기(10px 넘게)는 아니에요 */
    var c = $('charts'), p0 = null;
    c.addEventListener('pointerdown', function (e) {
      p0 = null; if (!e.isPrimary || (e.pointerType === 'mouse' && e.button !== 0)) { return; }
      for (var n = e.target; n && n !== c; n = n.parentNode) { if (n.id === 'plot' || n.id === 'seg' || n.id === 'rng' || n.id === 'futC' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }
      p0 = { x: e.clientX, y: e.clientY };
    });
    c.addEventListener('pointerup', function (e) { var a = p0; p0 = null; if (a && Math.abs(e.clientX - a.x) <= 10 && Math.abs(e.clientY - a.y) <= 10) { toLatest(); } });
    c.addEventListener('pointercancel', function () { p0 = null; });
  })();
  (function swipe() { /* 그래프 밖(큰 숫자·아래 막대)을 옆으로 크게 밀면 탭이 바뀌어요.
    22.9: 그래프 안에서는 밀어도 탭이 바뀌지 않아요(짚다가 잘못 넘어가지 않게). 밖에서도 96px 넘게, 거의 수평으로, 0.5초 안에 밀어야 해요 */
    var c = $('charts'), st = null;
    c.addEventListener('pointerdown', function (e) {
      st = null;
      if (e.pointerType === 'mouse' || !e.isPrimary) { return; }
      for (var n = e.target; n && n !== c; n = n.parentNode) { if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.id === 'futC' || n.tagName === 'BUTTON') { return; } }
      if (place === 'cmp') { return; }
      st = { x: e.clientX, y: e.clientY, t: Date.now() };
    });
    var end = function (e) {
      if (!st) { return; } var dx = e.clientX - st.x, dy = e.clientY - st.y, dt = Date.now() - st.t; st = null;
      if (Math.abs(dx) < 96 || Math.abs(dy) > Math.abs(dx) * 0.4 || dt > 500) { return; }
      var at = VIEWS.indexOf(view), to = at + (dx < 0 ? 1 : -1);
      if (to < 0 || to >= VIEWS.length) { return; } /* 끝에서는 돌지 않아요 */
      goView(VIEWS[to], false);
    };
    c.addEventListener('pointerup', end);
    c.addEventListener('pointercancel', function () { st = null; });
  })();
  if (window.ResizeObserver) { new ResizeObserver(function () { /* 크기가 정말 바뀐 때만 다시 그려요(여는 순간 그리며 나타나기가 끊기지 않게) */
    if (chartsOpen && trend && $('plot').clientWidth + 'x' + $('plot').clientHeight !== drawnAt) { draw(); } }).observe($('plot')); }
