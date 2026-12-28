  /* ---------- 화면 22.8: 서로 이어진 새 기능 ----------
     모든 기능이 같은 자료(D·trend)에서 나와요: 만기 점·목표 테두리·옅은 값·넣은 돈 풀이·올해 돌아보기 */
  var CTRL = /[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
  function memoClean(t) { return String(t === null || t === undefined ? '' : t).replace(CTRL, ' ').replace(/\s+/g, ' ').trim().slice(0, 40); }
  function memoOf(date) { var m = D && D.memos && typeof D.memos === 'object' && has(D.memos, date) ? D.memos[date] : ''; return typeof m === 'string' ? memoClean(m) : ''; }
  function memoNow() { return cur && typeof cur.memoNew === 'string' ? cur.memoNew : cur ? memoOf(cur.date) : ''; }
  function memoChanged() { return !!cur && typeof cur.memoNew === 'string' && cur.memoNew !== memoOf(cur.date); }
  function optIndex(date) { var i = -1; if (D && Array.isArray(D.options)) { D.options.forEach(function (o, k) { if (o.date === date) { i = k; } }); } return i; }

  /* 같이 쓰는 작은 창(입력 순서·메모·올해 돌아보기·목표 비율) */
  var popKind = '', popKey = '', popBack = null, popUnder = null;
  function popSay(t, kind) { var m = $('popMsg'); m.className = 'msg' + (kind ? ' ' + kind : ''); m.textContent = t || ''; }
  function popOpen(kind, title, build) {
    var pv = popKind ? popVia : viaTake(); if (popKind) { popClose(true); } byeNow('pop'); popVia = pv; $('popUp').hidden = !pv; $('popUp').setAttribute('aria-label', pv === 'set' ? '설정으로' : '메뉴로');
    popKind = kind; popBack = document.activeElement || null;
    popUnder = chartsOpen ? $('charts') : $('app');
    $('popT').textContent = title; $('popBody').textContent = ''; $('popBtns').textContent = ''; popSay('');
    $('popClose').hidden = kind === 'mat' || kind === 'gap'; /* 22.8.16: 확인 창은 '다시 볼게요'가 닫기라 머리 닫기는 숨겨요(버튼 수 줄이기) */
    $('pop').classList.toggle('bot', !has(TOP, kind)); $('pop').querySelector('.menuIn').style.removeProperty('transform'); $('pop').querySelector('.menuIn').classList.remove('held', 'glide');
    $('pop').setAttribute('data-k', kind); /* 22.9.2: 순서 창은 알림 한 줄 자리를 미리 잡아 버튼이 안 움직여요 */
    build($('popBody'), $('popBtns')); popKey = leftKey(kind, title); leftBack(popKey, $('popBody'));
    guardLater(); unshut('pop'); popUnder.setAttribute('aria-hidden', 'true');
    setTimeout(function () { if (!popKind) { return; } var f = kind !== 'days' && $('pop').querySelector('input') || $('popClose'); if (f) { try { f.focus(); } catch (x) {} } }, 30);
  }
  /* 화면 41: 글자를 치지 않는 창은 모두 엄지가 닿는 아래에서 올라와요. 머리를 잡고 내리면 닫혀요(손가락을 1:1로 따라오고, 놓은 속도로 정해요).
     글자를 치는 창은 자판에 가리지 않게 위에 있어요 */
  var TOP = { mat: 1, memo: 1, flow: 1, targets: 1, days: 1 };
  (function () {
   [$('pop'), $('menu'), $('dates')].forEach(function (p) { var box = p.querySelector('.menuIn'), st = null, tm = 0;
    var put = function (y) { if (y) { box.style.setProperty('transform', 'translateY(' + y.toFixed(1) + 'px)'); } else { box.style.removeProperty('transform'); } };
    var nowY = function () { try { return new DOMMatrix(getComputedStyle(box).transform).m42 || 0; } catch (x) { return 0; } };
    p.addEventListener('pointerdown', function (e) {
      if ((p.id === 'pop' && !p.classList.contains('bot')) || p.classList.contains('hide') || !e.isPrimary || calm() || (e.target.closest && (e.target.closest('button') || !e.target.closest('.menuHead, .grab')))) { return; }
      clearTimeout(tm); var y = nowY(); box.classList.remove('glide'); box.classList.add('held'); put(y); st = { id: e.pointerId, y0: e.clientY, b: y, on: Math.abs(y) > 1, l: [[e.timeStamp, e.clientY]] };
    });
    p.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) { return; } var d = e.clientY - st.y0;
      if (!st.on) { if (Math.abs(d) < 10) { return; } st.on = true; st.y0 += d > 0 ? 10 : -10; d = e.clientY - st.y0; try { box.setPointerCapture(e.pointerId); } catch (x) {} }
      st.l.push([e.timeStamp, e.clientY]); if (st.l.length > 6) { st.l.shift(); }
      var y = st.b + d; put(y >= 0 ? y : -40 * (1 - 1 / (1 - y * 0.55 / 40)));
    });
    var end = function (e) {
      if (!st || e.pointerId !== st.id) { return; } var s = st; st = null; if (!s.on) { box.classList.remove('held'); return; }
      var a = s.l[0], z = s.l[s.l.length - 1], v = e.type === 'pointerup' && z[0] > a[0] && e.timeStamp - z[0] < 80 ? (z[1] - a[1]) / (z[0] - a[0]) : 0, y = nowY(), h = box.offsetHeight;
      box.classList.add('glide'); void box.offsetWidth;
      if (e.type === 'pointerup' && y + v * 160 > h * 0.4) { box.classList.remove('glide'); if (p.id === 'menu') { closeMenu(); } else if (p.id === 'dates') { $('datesClose').onclick(); } else if (popKind) { popLeave(); } }
      else { put(0); tm = setTimeout(function () { box.classList.remove('glide'); }, 380); /* held는 남겨 둬요. 떼면 올라오는 움직임이 다시 나와요 */ }
    };
    p.addEventListener('pointerup', end); p.addEventListener('pointercancel', end);
   });
  })();
  function popClose(quiet) {
    if (!popKind) { return; }
    popKind = ''; popVia = ''; guardLater(); shut('pop', function () { $('popBody').textContent = ''; $('popBtns').textContent = ''; }, quiet);
    if (popUnder && !lockMode) { popUnder.removeAttribute('aria-hidden'); } popUnder = null;
    var to = popBack; popBack = null;
    if (!quiet && to && to.focus && to.isConnected !== false && to.offsetParent !== null) { try { to.focus(); } catch (x) {} }
  }
  function popLeave() { if (popKind) { leftKeep(popKey, $('popBody')); } popClose(); } /* 확인하지 않고 닫을 때(✕·바깥·끌어내리기·뒤로 가기): 적던 글자는 다음에 열 때까지 남겨요 */
  function popBackTo() { var v = popVia; popLeave(); viaBack(v); }
  $('popClose').onclick = popLeave; $('popUp').onclick = popBackTo;
  $('pop').addEventListener('click', function (e) { if (e.target === $('pop')) { popLeave(); } });
  document.addEventListener('keydown', function (e) { if (popKind && e.key === 'Escape') { e.stopPropagation(); popClose(); } }, true);
  function popBtn(text, cls, fn) { var b = el('button', cls, text); b.type = 'button'; b.onclick = fn; return b; }


