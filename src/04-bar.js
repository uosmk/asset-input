  /* ---------- 순자산 ↔ 총합 (화면 47) ----------
     홈·통계·입력 어디서나 큰 숫자 바로 위에 두 낱말이 있어요. 한 번 누르면 모든 화면의 숫자·선·목록이 함께 바뀌고, 고른 쪽은 이 폰에 남아요.
     balTot 하나로 모두 정해져요. 금액을 보여 줄 때는 part()와 sumBy()를 거쳐요 */
  var balTot = false, balNow = null, ntBox = [];
  try { balTot = localStorage.getItem('asset.bal') === 'tot'; } catch (x) { /* 저장소를 못 쓰면 순자산부터 */ }
  function sumBy(vals, date) { var t = recSum(vals, date); return balTot ? t.tot : t.net; }
  function part(a, v, d, all) { return v === null || v === undefined ? null : all || balTot ? v : Math.round(selfPart(a, v, d)); } /* 지금 고른 쪽으로 본 자산 금액 */
  function notMine(a, d) { return shareAt(a, d) < 1 || a.excl > 0; }
  function shareTag(a, d) { var r = shareAt(a, d); return balTot || !notMine(a, d) ? '' : r === 0 ? '부모님' : r < 1 ? '내 몫 ' + Math.round(r * 1000) / 10 + '%' : '내 몫'; } /* 순자산으로 볼 때 이름 옆에 */
  function hasShare() { return !!D && allA().some(function (a) { return a.ratio < 1 || a.excl > 0 || (a.ratioDate && a.ratio2 < 1); }); } /* 모두 내 것이면 두 숫자가 같아서 고를 필요가 없어요 */
  function ntMake(box) {
    box.classList.add('nts'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', '큰 숫자 고르기');
    [[false, '순자산'], [true, '총합']].forEach(function (z) { var b = el('button', '', z[1]); b.type = 'button'; b.dataset.t = z[0] ? 'tot' : 'net'; b.onclick = function () { ntSet(z[0]); }; box.appendChild(b); }); ntBox.push(box); return box;
  }
  function ntPaint() {
    var one = !!D && !hasShare(); ntBox.forEach(function (x) { x.classList.toggle('solo', one); [].forEach.call(x.children, function (b) { var on = (b.dataset.t === 'tot') === balTot || one && b.dataset.t === 'net'; b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.hidden = one && b.dataset.t === 'tot'; }); });
  }
  function ntSet(tot) {
    if (balTot === tot) { return; } balTot = tot; try { localStorage.setItem('asset.bal', tot ? 'tot' : 'net'); } catch (x) {} buzz(8); ntPaint();
    if (chartsOpen) { hideStale = mode !== 'edit'; draw('nt'); } else if (mode === 'home' && !stale && D) { quietHome(homeK); }
    if (mode === 'edit') { drawBal(); }
  }
  function showBal(net, tot, netChg, totChg) { balNow = net === null ? null : { net: net, tot: tot, netChg: netChg, totChg: totChg }; drawBal(); }
  function drawBal() { /* 입력 화면 위의 합계. 숫자를 넣는 동안 함께 굴러요 */
    var b = balNow, w = $('balW'); w.hidden = !b || mode === 'home' || mode === 'load'; if (!b) { stopRoll($('bV')); $('bV').textContent = ''; $('bC').textContent = ''; w.removeAttribute('aria-label'); return; } ntPaint();
    var big = balTot ? b.tot : b.net, chg = balTot ? b.totChg : b.netChg, none = chg === null || chg === undefined; rollText($('bV'), fmt(big), 320);
    $('bC').textContent = none ? '' : chg === 0 ? '그대로' : sshort(chg); $('bC').className = 'chg ' + cls(chg); w.setAttribute('role', 'group'); w.setAttribute('aria-label', (balTot ? '총합 ' : '순자산 ') + fmt(big) + '원' + (none ? '' : ', 지난 기록보다 ' + chgText(chg)));
  }
  [].forEach.call(document.querySelectorAll('.ntS'), ntMake); ntPaint();
  function paintHide() {
    ['hideBtn', 'hideBtn2'].forEach(function (id) { var b = $(id); b.setAttribute('aria-pressed', hideOn ? 'true' : 'false'); b.setAttribute('aria-label', hideOn ? '금액 보이기' : '금액 가리기'); });
    document.documentElement.classList.toggle('hid', hideOn);
  }
  function toggleHide() {
    hideOn = !hideOn; prefSet('asset.hide', hideOn ? '1' : null); buzz(8); paintHide();
    if (chartsOpen) { hideStale = mode !== 'edit'; draw(); return; }
    if (mode === 'home') { showHome(homeK); say(''); }
  }
  var hideStale = false;
  
  function curRedraw() { if (chartsOpen) { hideStale = mode !== 'edit'; draw(); } else if (mode === 'home' && !stale && D) { showHome(homeK); } }
  function curSay(t, kind) { if (chartsOpen) { chartSay(t, kind); } else { say(t, kind); } }
  function toggleCur() {
    buzz(8); if (fxBusy) { return; }
    if (usd()) { curUsd = false; prefSet('asset.cur', null); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); } return; }
    curUsd = false; fxGet(function (ok) {
      if (!ok) { curSay('환율을 받지 못했어요', 'bad'); return; }
      curUsd = true; prefSet('asset.cur', 'usd'); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); }
    });
  }
  if (curUsd) { var fx0 = FX.r; fxGet(function (ok) { if (ok && FX.r !== fx0) { curRedraw(); } }); } /* 달러로 보던 폰: 열 때 새 환율로 */
  $('hideBtn').onclick = toggleHide; $('hideBtn2').onclick = toggleHide; paintHide();

