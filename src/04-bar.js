  /* ---------- 아래 큰 숫자: 누르면 순자산 ↔ 총합 (화면 18~). 고른 쪽은 이 기기에만 기억해요 ---------- */
  var balTot = false, balNow = { net: null, tot: null, netChg: null, totChg: null };
  try { balTot = localStorage.getItem('asset.bal') === 'tot'; } catch (x) { /* 저장소를 못 쓰면 순자산부터 */ }
  function showBal(net, tot, netChg, totChg) { balNow = { net: net, tot: tot, netChg: netChg, totChg: totChg }; drawBal(false); }
  function drawBal(flip) {
    var b = balNow, big = balTot ? b.tot : b.net, small = balTot ? b.net : b.tot, chg = balTot ? b.totChg : b.netChg;
    $('bal').classList.toggle('sm', stage === 'step'); /* 금액을 넣는 동안엔 아래 합계를 작게 해서 넣는 숫자가 먼저 보이게 */
    $('bL').textContent = balTot ? '총합' : '순자산';
    $('bOL').textContent = balTot ? '순자산' : '총합';
    $('bO').textContent = hF(small);
    var bt = $('bO').parentNode, bl = bt.parentNode; if (bl.scrollWidth > bl.clientWidth + 1 || bt.getBoundingClientRect().right > bl.getBoundingClientRect().right + 1 || bt.getBoundingClientRect().left < bt.previousElementSibling.getBoundingClientRect().right + 4) { $('bO').textContent = mode === 'home' ? vH(small) : short(small); } /* 아주 큰 금액은 좁은 폰에서 짧게(12.3억) */
    if (flip) { stopRoll($('bV')); $('bV').textContent = hF(big); } else { rollText($('bV'), hF(big), 380); } /* 값이 바뀌면 촤르륵(순자산↔총합 바꿀 때는 뒤집기만) */
    $('bC').textContent = (chg === null || chg === undefined) ? '' : chg === 0 ? '변화 없음' : hSH(chg); $('bC').className = 'chg ' + cls(chg);
    $('bal').setAttribute('aria-label', (balTot ? '총합 ' : '순자산 ') + hF(big) + (mode === 'home' ? vU() : '원') + ((chg === null || chg === undefined) ? '' : ', 지난 기록보다 ' + hC(chg)) + '. 누르면 ' + (balTot ? '순자산' : '총합') + '을 크게 보여요');
    if (flip) { var v = $('bV'); v.classList.remove('flip'); void v.offsetWidth; v.classList.add('flip'); }
  }
  $('bal').onclick = function () { balTot = !balTot; try { localStorage.setItem('asset.bal', balTot ? 'tot' : 'net'); } catch (x) {} drawBal(true); };
  drawBal(false); /* 처음부터 고른 쪽 이름으로 */
  /* 22.11 합계 접기: 평소엔 접혀 있고(금액이 안 보이고 그 자리를 카드가 써요), 볼 때만 펼쳐요. 앱을 다시 열면 다시 접혀요 */
  var balFold = true;
  function paintFold() {
    $('balW').classList.toggle('fold', balFold);
    var b = $('foldBtn'); b.setAttribute('aria-expanded', balFold ? 'false' : 'true'); b.setAttribute('aria-label', balFold ? '순자산·총합 펼치기' : '순자산·총합 접기');
    $('foldT').textContent = balFold ? '순자산·총합' : '';
  }
  $('foldBtn').onclick = function () { balFold = !balFold; buzz(6); paintFold(); if (stage === 'step') { fitScreen(); } else { fitList(); } };
  paintFold();
  function paintHide() {
    ['hideBtn', 'hideBtn2'].forEach(function (id) { var b = $(id); b.setAttribute('aria-pressed', hideOn ? 'true' : 'false'); b.setAttribute('aria-label', hideOn ? '금액 보이기' : '금액 가리기'); });
    document.documentElement.classList.toggle('hid', hideOn);
  }
  function toggleHide() {
    hideOn = !hideOn; prefSet('asset.hide', hideOn ? '1' : null); buzz(8); paintHide();
    if (chartsOpen) { hideStale = mode !== 'edit'; animNext = false; draw(); return; }
    if (mode === 'home') { showHome(homeK); say(''); }
  }
  var hideStale = false;
  function paintCur() { ['curBtn', 'curBtn2'].forEach(function (id) { var b = $(id), on = usd(); b.setAttribute('aria-pressed', on ? 'true' : 'false'); b.setAttribute('aria-busy', fxBusy ? 'true' : 'false'); b.setAttribute('aria-label', on ? '원으로 보기' : '달러로 보기'); }); }
  function curRedraw() { paintCur(); if (chartsOpen) { hideStale = mode !== 'edit'; animNext = false; draw(); } else if (mode === 'home' && !stale && D) { showHome(homeK); } }
  function curSay(t, kind) { if (chartsOpen) { chartSay(t, kind); } else { say(t, kind); } }
  function toggleCur() {
    buzz(8); if (fxBusy) { return; }
    if (usd()) { curUsd = false; prefSet('asset.cur', null); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); } return; }
    curUsd = false; fxGet(function (ok) {
      if (!ok) { paintCur(); curSay('환율을 받지 못했어요', 'bad'); return; }
      curUsd = true; prefSet('asset.cur', 'usd'); curRedraw(); if (!chartsOpen && mode === 'home') { say(''); }
    }); paintCur();
  }
  $('curBtn').onclick = toggleCur; $('curBtn2').onclick = toggleCur; paintCur();
  if (curUsd) { var fx0 = FX.r; fxGet(function (ok) { if (ok && FX.r !== fx0) { curRedraw(); } paintCur(); }); } /* 달러로 보던 폰: 열 때 새 환율로 */
  $('hideBtn').onclick = toggleHide; $('hideBtn2').onclick = toggleHide; paintHide();

