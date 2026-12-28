/* src/의 조각에서 바꿀 자리만. [찾을 글, 바꿀 글]. 찾을 글이 딱 한 번 나와야 만들어져요(그사이 src/가 바뀌면 바로 알 수 있게). */
'use strict';
module.exports = {
  '01-core.js': [
    ['var CLIENT_VERSION = 42;', 'var CLIENT_VERSION = 43;'],
    /* 구르는 숫자: 세는 숫자 대신 바뀐 자리만 굴려요 */
    ["    var job = { stop: false }, t0 = 0, dur = ms || 520, live = node.closest ? node.closest('[aria-live]') : null;", "    var job = { stop: false }, dur = Math.min(520, ms || 420), old = node.textContent.replace(/[^0-9]/g, ''), live = node.closest ? node.closest('[aria-live]') : null, left = to.replace(/[^0-9]/g, '').length, turn = [];"],
    ["    var put = function (v) { node.textContent = b.sign ? signed(v) : fmt(v); };\n", "    if (!old) { old = ''; } node.textContent = '';\n    to.split('').forEach(function (c) {\n      if (!/[0-9]/.test(c)) { node.appendChild(document.createTextNode(c)); return; }\n      left--; var o = old.charAt(old.length - 1 - left) || '0'; if (o === c) { node.appendChild(document.createTextNode(c)); return; }\n      var s = el('span', 'od'); s.appendChild(el('i', '', c)); s.style.setProperty('--d', o); s.style.setProperty('--t', dur + 'ms'); node.appendChild(s); turn.push([s, c]);\n    });\n    void node.offsetWidth; turn.forEach(function (z) { z[0].style.setProperty('--d', z[1]); });\n    setTimeout(function () { if (job.stop) { return; } node.__roll = null; node.textContent = to; if (live) { live.removeAttribute('aria-busy'); } }, dur + 40);\n"],
    ["    var step = function (t) {\n      if (job.stop) { return; }\n      if (!t0) { t0 = t; }\n      var q = Math.min(1, (t - t0) / dur), e = 1 - Math.pow(1 - q, 3);\n      if (q >= 1) { node.textContent = to; node.__roll = null; if (live) { live.removeAttribute('aria-busy'); } return; }\n      put(a.n + (b.n - a.n) * e);\n      requestAnimationFrame(step);\n    };\n    put(a.n); requestAnimationFrame(step);\n", '']
  ],
  '02-store.js': [ /* 미리보기에만: 비트코인 수량을 미리 넣어 둔 폰 흉내 */
    ['return { load: K.load, get: function () { return v ? v.n : 0; }', 'return { load: K.load, get: function () { return v ? v.n : window.__pvQty || 0; }']
  ],
  '05-load.js': [['    if (busy || popKind || dsOpen', '    if (homeHold() || busy || popKind || dsOpen']], /* 줄을 끄는 동안에는 새 값이 와도 기다려요 */
  '06-steps.js': [ /* 비트코인은 오늘 시세로 셈한 금액을 예상 값으로 */
    ['      /* 지난 기록(old)에서 원래 비어 있던 칸은', '      var lv = liveDay(); if (exp === null && !cur.recorded && !cur.old && lv && lv.k === k && d >= D.last.date) { exp = lv.vals[k]; }\n      /* 지난 기록(old)에서 원래 비어 있던 칸은'],
    ["chip('예상 ' + short(s.exp), s.exp, '매달 넣는 돈으로 계산한 예상 '", "chip((isBtc(s.a) ? '지금 ' : '예상 ') + short(s.exp), s.exp, (isBtc(s.a) ? '지금 시세로 셈한 금액 ' : '매달 넣는 돈으로 계산한 예상 ')"]
  ],
  '08-save.js': [
    ["      var ob = el('button', 'tbk', '하나씩');", "      tl.appendChild(camBtn()); var ob = el('button', 'tbk', '하나씩');"]
  ],
  '10-done.js': [
    ["      row.onclick = function () { if (swiped())", "      row.dataset.a = a.name; row.onclick = function () { if (swiped())"],
    ["var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss)", "if (mode === 'done' && !(D.last && D.last.date > date)) { wrap.appendChild(towerBox(date, rv)); } var ss = mode === 'done' && typeof chg === 'number' ? sumStrip(date, chg) : null; if (ss)"],
    ["else if (df === 0) { var run", "else if (df === 0 && !(mode === 'home' && homeNow().live)) { var run"],
    ["df === 0 ? ', ' + (run >= 3", "df === 0 && run === undefined ? '' : df === 0 ? ', ' + (run >= 3"]
  ],
  '11-dates.js': [['recList()[homeK] : null; return h', 'homeList()[homeK] : null; return h']],
  '12-chart.js': [
    ["    oneA = typeof asset === 'string' ? asset : '';", "    futOff(); oneA = typeof asset === 'string' ? asset : '';"],
    ["    else { stopRoll(hv); hv.textContent = value; if (chartsOpen && was && was !== value && hv.classList) { hv.classList.remove('bump'); void hv.offsetWidth; hv.classList.add('bump'); } }", "    else if (was !== value) { if (chartsOpen && was && !tipOn && !futSlide) { rollText(hv, value, 320); } else { stopRoll(hv); hv.textContent = value; } } /* 손가락으로 밀 때는 바로, ‹ ›로 옮길 때는 바뀐 자리만 굴려요 */"]
  ],
  '15-trend.js': [
    ["  function drawTrend() {\n", "  function drawTrend() {\n    if (futOn()) { return drawFut(); }\n"],
    ["evs.forEach(function (e) { t1 = Math.max(t1, e.t); }); axT1 = t1;", "evs.forEach(function (e) { t1 = Math.max(t1, e.t); }); var ahead = !cmp && !one && futCan(), lt = T.t[idx[idx.length - 1]]; if (ahead) { t1 = Math.max(t1, lt + (lt - t0) * 0.07); } axT1 = t1;"],
    ["    gradient(svg);\n    if (fix.length > 1)", "    futFrom = ahead ? { t0: t0, t1: t1, a: sc.a, b: sc.b, x: x(idx[idx.length - 1]) } : null;\n    if (ahead) { futN = futEnd(); var fS = futStart(), fv = futVal(fS, t1 + (t1 - t0) * 0.02); sv('path', { d: 'M' + x(idx[idx.length - 1]).toFixed(1) + ',' + y(T.net[idx[idx.length - 1]]).toFixed(1) + 'L' + (f.W - 2) + ',' + y(fv.net).toFixed(1), 'class': 'ln net est stub' }, svg); } /* 앞날이 더 있다는 표시 */\n    gradient(svg);\n    if (fix.length > 1)"]
  ],
  '17-mix.js': [
    ["['card', '카드', '한 장 카드']", "['card', '동전', '자산별 동전']"],
    ["    var c = cardCanvas(W, H, Math.max(2, Math.min(4, window.devicePixelRatio || 1)), d, true); c.className = 'cardC' + (entering ? ' enter' : ''); c.style.setProperty('width', W + 'px'); c.style.setProperty('height', H + 'px');\n    c.setAttribute('role', 'img'); c.setAttribute('aria-label', d.date + ' 자산 구성. ' + d.a.map(function (q) { return q.n + ' ' + pct1(q.p); }).join(', ')); p.appendChild(c);\n", "    coinStage(p, W, H, T, i); /* 저장하는 사진은 지금의 카드 그대로예요 */\n"],
    ["    p.textContent = ''; var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.min(Math.floor(p.clientHeight), Math.round(W * 1.7)));", "    var W = Math.max(240, Math.floor(p.clientWidth)), H = Math.max(150, Math.floor(p.clientHeight));"]
  ],
  '18-touch.js': [
    ["    var segI = ['trend', 'month', 'mix'].indexOf(view);", "    futOn(); var segI = ['trend', 'month', 'mix'].indexOf(view);"],
    ["    $('stepPrev').setAttribute('aria-disabled'", "    if (!fut && futCan() && stepTo['1'] < 0) { stepTo['1'] = 'fut'; } if (fut && me <= trend.dates.length) { stepTo['-1'] = 'past'; } /* 앞날의 첫 점에서 ‹는 처음 그래프로 */\n    $('stepPrev').setAttribute('aria-disabled'"],
    ["    var to = stepTo[String(d)]; if (!trend", "    var to = stepTo[String(d)]; if (futRaf) { return; } if (to === 'fut') { futEnter(); return; } if (to === 'past') { futExit(); return; } if (!trend"],
    ["      var k = nearestAt(e.clientX), was = tipOn;", "      if (futScrub(e, e.pointerType !== 'mouse' || down)) { return; }\n      var k = nearestAt(e.clientX), was = tipOn;"],
    ["      if (s0.on || !cancel) { later(1400); }", "      if (!cancel && s0.on && place === 'see') { futFlick(s0, e); }\n      if (s0.on || !cancel) { later(1400); }"],
    ["    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; }", "    if (!trend || !shown.length || (view === 'trend' && cmpD)) { return; } if (fut) { futExit(); return; }"],
    ["n.id === 'rng' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }", "n.id === 'rng' || n.id === 'futC' || n.tagName === 'BUTTON' || n.tagName === 'INPUT') { return; } }"],
    ["if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.tagName === 'BUTTON') { return; } }", "if (n.id === 'seg' || n.id === 'rng' || n.id === 'plot' || n.id === 'futC' || n.tagName === 'BUTTON') { return; } }"],
    ["range = b.dataset.r; prefSet('asset.range', range); animNext = true;", "range = b.dataset.r; prefSet('asset.range', range); animNext = !fut; if (fut) { futN = futEnd(); }"]
  ],
  '21-home.js': [
    ["  function showHome(k) {\n    var list = recList();", "  function homeNow() { return homeList()[homeK] || {}; }\n  function showHome(k) {\n    var list = homeList();"],
    ["$('dday').textContent = agoText(o.date);", "$('dday').textContent = o.live ? '오늘 시세로' : agoText(o.date);"],
    ["    syncGuard(); fitList();\n    return true;", "    syncGuard(); fitList(); livePull();\n    return true;"],
    ["    var n = recList().length, t = homeK + d;", "    var n = homeList().length, t = homeK + d;"],
    ["homeK >= recList().length - 1); };", "homeK >= homeList().length - 1); };"]
  ],
  '30-assets.js': [['var hd = recList()[homeK];', 'var hd = homeList()[homeK];']],
  /* 가짜 값: 비트코인 수량과 시세, 다가오는 날, 만기 하나 */
  'demo.js': [
    ["var last = [3120000, 15420000,", "var last = [3120000, 15920000,"],
    ["  window.google = { accounts:", "  window.__pvQty = 11550000; /* 지어낸 수량(사토시) */\n  if (localStorage.getItem('asset.days') === null) { localStorage.setItem('asset.days', JSON.stringify([{ n: '전역', d: '2027-02-15' }, { n: '복학', d: '2027-03-02' }])); } /* 지어낸 날짜 */\n  window.google = { accounts:"],
    ["if (q.indexOf('ended') < 0) { data.manage.list[2].end = '2027-02-16'; assets[2].end = '2027-02-16'; }", "if (q.indexOf('ended') < 0) { data.manage.list[3].end = '2027-02-10'; assets[3].end = '2027-02-10'; }"],
    ["data: { price: 142000000,", "data: { price: q.indexOf('fixp') >= 0 ? 142000000 : Math.round(142000 * (1 + (Math.random() - 0.5) * 0.03)) * 1000,"]
  ]
};
