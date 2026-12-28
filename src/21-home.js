  /* ---------- 기록 목록·합계(홈화면이 써요) ---------- */
  function recSum(vals, date) { /* 자산별 값 → 총합·순자산(입력 화면과 같은 셈) */
    var t = { tot: 0, net: 0, n: 0 };
    allA().forEach(function (a, k) { var v = num(vals[k]); if (v === null) { return; } t.n++; t.tot += v; t.net += selfPart(a, v, date); });
    return t;
  }
  function recList() { /* 적어 둔 날만, 오래된 것부터. 예전 서버(날짜 하나만 보냄)면 마지막 기록을 넣어요 */
    if (!D) { return []; }
    var out = (Array.isArray(D.options) ? D.options : []).filter(function (o) { return o && o.recorded; }).map(function (o) { return { date: o.date, vals: valsOf(o) }; });
    if (D.last && D.last.date && Array.isArray(D.last.values) && !out.some(function (o) { return o.date === D.last.date; })) { out.push({ date: D.last.date, vals: D.last.values }); }
    return out.filter(function (o) { return o.vals.some(function (v) { return num(v) !== null; }); }).sort(function (a, b) { return a.date < b.date ? -1 : 1; });
  }
  function agoText(date) { var n = daysBetween(date, D.today); return n === 0 ? '오늘' : n > 0 ? n + '일 전' : -n + '일 뒤'; }
  /* ---------- 화면 25 홈화면 (사용자 12-16 "최근 기록이 입력 완료하였을 때의 화면이면 좋겠어 … 최근 기록은 홈화면으로 라고 이름 붙이고
     홈화면이 기본 화면이 되게 해주고, 홈화면에서 입력화면으로 넘어가는 버튼도 만들어줘")
     앱을 열면 가장 최근 기록을 저장 완료 화면과 같은 모양으로 보여요. 아래 [○월 ○일 입력하기]. 화면 43: 앞뒤 날짜는 시간 줄을 끌어서.
     보기만 해요: 서버에 묻거나 쓰지 않아요. 기록이 하나도 없으면 예전처럼 입력 화면부터. ---------- */
  var homeK = -1, homeArmed = false;
  function canHome() { return !!D && recList().length > 0; }
  function nextPick() { /* 입력하기가 여는 날짜: 오늘까지 가운데 가장 늦은, 아직 안 적은 날(달을 걸렀으면 이번 달). 없으면 다음 기록할 날 */
    if (!D || !Array.isArray(D.options) || !D.options.length) { return -1; }
    var pick = D.options.length - 1, due = -1;
    D.options.forEach(function (o, i) { if (o.date === D.next) { pick = i; } if (!o.recorded && !o.old && o.date <= D.today) { due = i; } });
    return due >= 0 ? due : pick;
  }
  function homeNow() { return homeList()[homeK] || {}; }
  function showHome(k) {
    var list = homeList(); if (!list.length) { return false; }
    if (typeof k === 'string') { var want = k; k = -1; list.forEach(function (o, i) { if (o.date === want) { k = i; } }); }
    if (mode === 'edit' && cur) { FLOW.leave(cur.date, edited); }
    homeK = (typeof k !== 'number' || k < 0 || k >= list.length) ? list.length - 1 : k;
    busy = false; confirmArmed = false; earlyArmed = false; offArmed = false; edited = false; typing = false; homeArmed = false;
    mode = 'home'; stage = 'home'; lastSave = null; cur = null; steps = []; at = 0; selAt = -1;
    var o = list[homeK], p = list[homeK - 1] || null, now = recSum(o.vals, o.date), was = p ? recSum(p.vals, p.date) : null, y = parts(o.date).y;
    setTitle((y === parts(D.today).y ? '' : (y % 100) + '년 ') + dhead(o.date), true); /* 입력 화면처럼 짧게(옆에 머리 버튼 세 개). 화면 30: 누르면 날짜를 골라 바로 가요 */
    $('dateBtn').setAttribute('aria-label', dlabel(o.date) + ' 기록, 누르면 다른 날짜로 가요');
    var wr = D.wrote && typeof D.wrote[o.date] === 'string' && YMD.test(D.wrote[o.date]) ? D.wrote[o.date] : ''; /* 기록 날짜와 다른 날 적었으면 언제 적은 금액인지(서버 22) */
    $('dday').textContent = o.live ? '오늘 시세로' : agoText(o.date) + (wr ? ' · ' + (wr.slice(0, 7) === o.date.slice(0, 7) ? parts(wr).d + '일' : dshort(wr)) + '에 적음' : ''); $('dday').className = 'dday';
    doneBody(o.date, o.vals, was ? now.net - was.net : null);
    showBal(now.net, now.tot, was ? now.net - was.net : null, was ? now.tot - was.tot : null);
    var dn2 = $('rows').querySelector('.dn'), gap = netGap(o.date, now.net); /* 맨 아래 조용한 줄: 시트와 다른 셈, 바뀐 까닭 */
    if (dn2 && gap) { var gn = el('p', 'gapN', '시트의 순자산은 ' + vF(gap) + vU() + '이에요. 시트 셈을 확인해 주세요'); gn.id = 'gapN'; dn2.appendChild(gn); }
    var row = el('div', 'pair nav home');
    var pk = nextPick(), dr = pk < 0 ? null : draftOf(D.options[pk].date), word = dr ? ' 이어서 넣기' : ' 입력하기', go = navBtn(pk < 0 ? '입력하기' : dshort(D.options[pk].date) + word, 'save', 'homeGo', goInput);
    go.disabled = pk < 0;
    if (pk >= 0) { /* 화면 30: 이번 기록을 했는지 버튼에서 바로 */
      var gd = daysBetween(D.today, D.options[pk].date), gt = dr ? (draftN(dr) ? draftN(dr) + '개 넣음' : '메모 넣음') : D.options[pk].recorded || gd > 0 ? '' : gd === 0 ? '오늘' : -gd + '일 지남'; /* 오늘이거나 지났을 때만 */
      if (gt) { go.textContent = ''; go.classList.add('two'); go.appendChild(el('span', 'b1', dshort(D.options[pk].date) + word)); go.appendChild(el('span', 'b2', gt)); }
    }
    dueLook(go, pk, dr);
    var ms0 = missed().filter(function (x) { return pk < 0 || x.date !== D.options[pk].date; });
    if (ms0.length) { /* 화면 30: 빠진 기록은 가장 오래된 날부터 채우게 */
      var mb = el('button', 'missB', ''); mb.type = 'button'; mb.id = 'missBtn';
      mb.appendChild(el('span', '', '빠진 기록' + (ms0.length > 1 ? ' ' + ms0.length : ''))); mb.appendChild(el('span', 'm2', dshort(ms0[0].date)));
      mb.setAttribute('aria-label', '빠진 기록 ' + ms0.length + '개, ' + dshort(ms0[0].date) + ' 채우기');
      mb.onclick = function () { if (busy || stale) { return; } say(''); openDate(optIndex(ms0[0].date), null); };
      var dn0 = $('rows').querySelector('.dn'); if (dn0) { dn0.insertBefore(mb, dn0.firstChild); }
    }
    if (freshDev.length) { /* 다른 기기가 새로 로그인했으면 한 번 알려요. 열어 보면 사라져요 */
      var fb = el('button', 'missB', ''); fb.type = 'button'; fb.id = 'devBtn'; fb.appendChild(el('span', '', '새로 로그인한 기기')); fb.appendChild(el('span', 'm2', devName(freshDev[0].dev)));
      fb.onclick = function () { if (busy || stale) { return; } openDevices(); }; var dn3 = $('rows').querySelector('.dn'); if (dn3) { dn3.insertBefore(fb, dn3.firstChild); }
    }
    var dl = Object.keys(DR).sort().filter(function (d) { return (pk < 0 || d !== D.options[pk].date) && !!draftOf(d); }).pop(); /* 화면 39: 다른 날짜에 넣던 값 */
    if (dl) {
      var db = el('button', 'missB drB', ''); db.type = 'button'; db.id = 'draftBtn'; db.appendChild(el('span', '', '넣던 기록')); db.appendChild(el('span', 'm2', dshort(dl)));
      db.setAttribute('aria-label', dlabel(dl) + '에 넣던 기록 이어서 넣기'); db.onclick = function () { if (busy || stale) { return; } say(''); openDate(optIndex(dl), null); };
      var dn1 = $('rows').querySelector('.dn'); if (dn1) { dn1.insertBefore(db, dn1.firstChild); }
    }
    row.appendChild(go);
    $('btns').textContent = ''; $('btns').appendChild(row);
    $('homeBtn').setAttribute('aria-current', 'page');
    say(D.checks && D.checks.length ? '시트 점검: ' + D.checks.join(' / ') : D.paused ? PAUSED : (pk < 0 ? '시트에 다음 날짜 줄이 없어요' : ''), 'warn');
    syncGuard(); lookAfter(o); fitList(); livePull();
    return true;
  }
  function netGap(date, net) { /* 그래프(시트가 셈한 순자산)와 홈화면(앱이 셈한 순자산)이 다르면 시트 값. 1원까지는 반올림 차이로 봐요 */
    if (!trend) { return null; } var k = trend.dates.indexOf(date); return k < 0 || trend.net[k] === null || Math.abs(trend.net[k] - net) <= 1 ? null : trend.net[k];
  }
  function homeStep(d) { /* 앞뒤 날짜로 한 칸: 시간 줄의 손잡이가 움직여요 */
    if (mode !== 'home' || busy || stale || !HA) { return; }
    var x = HA.T.idx, j = x.indexOf(HA.k); haGo(x[Math.max(0, Math.min(x.length - 1, j + d))], 0);
  }
  var swAt = 0;
  function swiped() { return Date.now() - swAt < 400; } /* 방금 끌었으면 누르기로 보지 않아요 */
  function goInput() { /* 홈화면 → 입력 화면(다음 기록할 날) */
    if (!D || busy || stale) { return; }
    var pk = nextPick(); if (pk < 0) { say('시트에 다음 날짜 줄이 없어요', 'warn'); return; }
    say(''); openDate(pk, null);
  }
  function goHome() { /* 머리 [홈화면] 또는 첫 자산에서 이전(‹)·폰 뒤로 가기 */
    if (!D || stale || busy || !canHome()) { return; }
    if (mode === 'edit' && edited && DRAFT.can()) { DRAFT.flush(); } /* 화면 39: 넣던 값은 남아 있어서 묻지 않아요 */
    else if (mode === 'edit' && edited && !homeArmed) { homeArmed = true; say('적은 값이 지워져요. 한 번 더 누르면 나가요', 'warn'); return; }
    say(''); showHome();
    var ae = document.activeElement; if (!ae || ae === document.body || ae.isConnected === false) { var f = $('homeGo'); if (f && !f.disabled) { try { f.focus(); } catch (x) {} } } /* 누른 ‹ 버튼이 사라졌으면 입력하기로 */
  }
  $('homeBtn').onclick = goHome;
  document.addEventListener('keydown', function (e) { /* 컴퓨터 자판: 홈화면에서 좌우 화살표로 기록 넘기기 */
    if (mode !== 'home' || lockMode || menuOpen || chartsOpen || mgOpen || dsOpen || popKind || qOpen || stale || busy) { return; }
    var t = e.target; if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) { return; }
    if (e.key === 'ArrowLeft') { e.preventDefault(); homeStep(-1); } else if (e.key === 'ArrowRight') { e.preventDefault(); homeStep(1); }
  });

