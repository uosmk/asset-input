  /* ---------- 다음 버전 11: 모든 화면이 함께 쓰는 것 ---------- */
  (function () { /* 메뉴 시트: 손잡이나 머리를 끌어 내려 닫아요(다른 시트와 같은 손맛) */
    var p = $('menu'), box = p.querySelector('.menuIn'), st = null, tm = 0, g = el('i', 'grab'); g.setAttribute('aria-hidden', 'true'); box.insertBefore(g, box.firstChild);
    var put = function (y) { if (y) { box.style.setProperty('transform', 'translateY(' + y.toFixed(1) + 'px)'); } else { box.style.removeProperty('transform'); } }, nowY = function () { try { return new DOMMatrix(getComputedStyle(box).transform).m42 || 0; } catch (x) { return 0; } };
    p.addEventListener('pointerdown', function (e) {
      if (!e.isPrimary || calm() || !e.target.closest || e.target.closest('button') || !e.target.closest('.menuHead, .grab')) { return; }
      clearTimeout(tm); var y = nowY(); box.classList.remove('glide'); box.classList.add('held'); put(y); st = { id: e.pointerId, y0: e.clientY, b: y, on: Math.abs(y) > 1, l: [[e.timeStamp, e.clientY]] };
    });
    p.addEventListener('pointermove', function (e) {
      if (!st || e.pointerId !== st.id) { return; } var d = e.clientY - st.y0; if (!st.on) { if (Math.abs(d) < 10) { return; } st.on = true; st.y0 += d > 0 ? 10 : -10; d = e.clientY - st.y0; try { box.setPointerCapture(e.pointerId); } catch (x) {} }
      st.l.push([e.timeStamp, e.clientY]); if (st.l.length > 6) { st.l.shift(); } var y = st.b + d; put(y >= 0 ? y : -40 * (1 - 1 / (1 - y * 0.55 / 40)));
    });
    var end = function (e) {
      if (!st || e.pointerId !== st.id) { return; } var s = st; st = null; if (!s.on) { box.classList.remove('held'); return; }
      var a = s.l[0], z = s.l[s.l.length - 1], v = e.type === 'pointerup' && z[0] > a[0] && e.timeStamp - z[0] < 80 ? (z[1] - a[1]) / (z[0] - a[0]) : 0, y = nowY(), h = box.offsetHeight; box.classList.add('glide'); void box.offsetWidth;
      if (e.type === 'pointerup' && y + v * 160 > h * 0.4) { put(h + 24); tm = setTimeout(function () { box.classList.remove('glide', 'held'); put(0); closeMenu(); }, 200); } else { put(0); tm = setTimeout(function () { box.classList.remove('glide'); }, 380); }
    };
    p.addEventListener('pointerup', end); p.addEventListener('pointercancel', end);
  })();
  /* 잠금 화면 한 줄: 기록하는 날인지만 알려요. 금액과 이름은 없고, 이 폰에는 다음 기록할 날짜만 적어 둬요 */
  function lockDue(m) {
    var d = pref('asset.due', ''); if (m !== 'open' || !YMD.test(d)) { return ''; } var t = (D && D.today) || new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); return d === t ? '오늘은 기록하는 날' : d < t ? '아직 안 적은 기록이 있어요' : '';
  }
  function emptyGo(t) { /* 그래프가 비었을 때: 다음에 할 일 하나 */
    var n = $('plot').querySelector('.note'); if (!n || !/기록/.test(t) || !D || stale || nextPick() < 0) { return; }
    var b = el('button', 'kb', '기록하기'); b.type = 'button'; b.onclick = function () { closeCharts(false); goInput(); }; n.appendChild(b);
  }
  function futEta(gl, plan) { /* 목표 창도 홈과 같은 셈으로 말해요: 지금 값에 매달 넣는 돈(또는 적는 중인 '매달 모을 돈')만 더해서 */
    if (!D || !trend || futLast() < 0) { return ''; } planTry = plan; var S = futStart(), t = futGoal(S, true, gl), w = plan ? '정한 돈대로면 ' : '이대로면 '; planTry = undefined; return S.net >= gl ? '이미 넘었어요' : t === null ? w + '30년 넘게 걸려요' + (plan ? '' : '. 매달 모을 돈을 적어 보세요') : w + futYm(t) + '쯤';
  }
  $('mgBody').addEventListener('click', function (e) { /* 자산 줄 어디를 눌러도 고치기 */
    if (e.target.closest('button, a, input')) { return; } var r = e.target.closest('.mgRow'), b = r && r.querySelector('.mgB.go'); if (b && !b.disabled) { b.click(); }
  });
