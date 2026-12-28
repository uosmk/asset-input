  function remember(data) { if (data && !data.__cache) { if (!SEEN.has(data)) { SEEN.set(data, Date.now()); } CACHE.put(data); } }
  var stale = false;
  function staleOn(on) {
    stale = !!on; $('app').classList.toggle('stale', stale);
    ['rows', 'btns'].forEach(function (id) { if (stale) { $(id).setAttribute('inert', ''); } else { $(id).removeAttribute('inert'); } });
    $('chartBtn').disabled = stale || !D; $('homeBtn').disabled = stale || !D || !recList().length;
  }

  /* B8 화면 오류 기록: 오류 종류·화면 이름·앱 버전·기기 종류만(금액·날짜·이름 없음). 로그인한 주인만, 한 번 열 때 5개까지, 결과는 보지 않아요 */
  var errN = 0;
  function devKind() { var u = (navigator && navigator.userAgent) || ''; var k = /Android/i.test(u) ? 'android' : /iPhone|iPad|iPod/i.test(u) ? 'ios' : 'desktop'; try { if (window.matchMedia && window.matchMedia('(display-mode: standalone)').matches) { k += ' app'; } } catch (x) {} return k; }
  function errWhere() { return chartsOpen ? 'chart ' + (place === 'cmp' ? 'cmp' : view) : popKind ? 'pop ' + popKind : lockMode ? 'lock' : mgOpen ? 'manage' : (mode || 'none') + ' ' + (stage || 'none'); }
  function errSend(kind) {
    if (errN >= 5 || !((S && proof) || tokenFresh())) { return; }
    errN++;
    var k = String(kind || 'Error').replace(/[^A-Za-z]/g, '').slice(0, 40) || 'Error';
    try { call({ action: 'log', log: { kind: k, where: errWhere().replace(/[^a-z ]/g, ''), ver: String(CLIENT_VERSION), dev: devKind() } }); } catch (x) {}
  }
  window.addEventListener('error', function (e) { errSend(e && e.error && e.error.name ? e.error.name : 'Error'); });
  window.addEventListener('unhandledrejection', function (e) { errSend(e && e.reason && e.reason.name ? e.reason.name : 'Rejection'); });

  /* B2 글자를 크게 쓰는 폰: 입력 화면이 넘치면 여백부터, 그래도 넘치면 한글 읽기 줄을 줄여요 */
  function fitRows(b) { /* 입력장: 열 개 남짓까지는 메모 줄까지 한 화면에 들어오게 줄 높이를 48까지 줄여요 */
    b.classList.remove('fitR'); var l = b.querySelectorAll('.rr'), h = b.querySelector('.ledH'); if (!l.length || !b.clientHeight || b.scrollHeight <= b.clientHeight + 1) { return; }
    b.style.setProperty('--rrh', Math.max(48, Math.floor((b.clientHeight - (h ? h.offsetHeight : 0)) / l.length)) + 'px'); b.classList.add('fitR');
  }
  function fitList() { /* 화면 41: 자산이 많아 한 화면을 넘으면 두 칸으로. 줄 높이(48)는 지켜요 */
    [].forEach.call($('rows').querySelectorAll('.dn .dnl, .rv'), function (b) { b.classList.remove('two'); if (b.classList.contains('rv')) { fitRows(b); return; } if (b.parentNode.classList.contains('hA')) { b.classList.add('two'); fitNames(b); return; } if (b.querySelectorAll('.rowB, .rr:not(.memo)').length > 5 && b.scrollHeight > b.clientHeight + 1) { b.classList.add('two'); fitNames(b); } });
  }
  window.addEventListener('resize', fitList);
  function fitScreen() {
    var h = document.documentElement, w = $('rows').querySelector('.stp');
    h.classList.remove('fit1', 'fit2', 'fit3', 'fit4');
    if (!w || stage !== 'step') { return; }
    fitBig(); /* 숫자 크기를 fit3 없이 다시 재고 시작해요 */
    var c = w.querySelector('.card');
    /* 22.8.8: 칸이 두 줄이 되면 카드가 눌려 이름과 숫자가 겹쳤어요. 묶음이 넘치는지와 카드 안이 넘치는지를 함께 봐요 */
    var over = function () { return w.scrollHeight > w.clientHeight + 1 || (!!c && c.scrollHeight > c.clientHeight + 1); };
    if (!over()) { return; } h.classList.add('fit1');
    if (!over()) { return; } h.classList.add('fit2');
    if (!over()) { return; } h.classList.add('fit3'); fitBig();
    if (!over()) { return; } h.classList.add('fit4');
  }
  window.addEventListener('resize', function () { if (stage === 'step') { fitScreen(); } });

