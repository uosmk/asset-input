/* 미리보기 전용 (preview.html에서만 불러요). 진짜 서버·구글을 부르지 않고 꾸민 값으로 화면만 보여 줘요.
   자산 이름과 금액은 모두 지어낸 예시예요. 실제 앱(index.html)은 이 파일을 불러오지 않아요. */
(function () {
  'use strict';
  var q = location.search;
  var slow = Number((/[?&]slow=(\d+)/.exec(q) || [])[1]) || 0; /* ?slow=20: 움직임을 20배 느리게 보기(미리보기 전용) */
  if (slow > 1) { var st0 = window.setTimeout.bind(window); window.setTimeout = function (f, ms) { return st0(f, ms >= 180 && ms <= 350 ? ms * slow : ms); }; var raf0 = window.requestAnimationFrame.bind(window), sb = 0; window.requestAnimationFrame = function (f) { return raf0(function (t) { sb = sb || t; f(sb + (t - sb) / slow); }); }; (function eachA() { if (document.getAnimations) { document.getAnimations().forEach(function (a) { if (a.playbackRate === 1) { a.playbackRate = 1 / slow; } }); } raf0(eachA); })(); }
  var w = /[?&]w=(\d{3})/.exec(q); /* 좁은 폰 흉내: ?w=360 이면 화면 폭을 360px로 */
  if (w) { document.documentElement.style.width = w[1] + 'px'; document.documentElement.style.outline = '1px dashed #999'; document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('.sheet, .menu, .lock, .cover'), function (el) { el.style.setProperty('right', 'auto', 'important'); if (el.classList.contains('sheet')) { el.style.setProperty('padding-left', '16px', 'important'); el.style.setProperty('padding-right', '16px', 'important'); } el.style.setProperty('width', w[1] + 'px', 'important'); }); }); }
  var th = /[?&](dark|light)(&|=|$)/.exec(q); if (th && window.THEME) { window.THEME.force(th[1]); } /* 화면 모드 흉내: ?dark · ?light (미리보기 전용, 저장 안 함) */
  var b64 = function (o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_'); };
  var token = 'demo.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'demo@example.com' }) + '.sig';
  var pvRow = function () { /* 미리보기에만 있는 줄: 가짜 자산 수를 바꿔 보기(설정 맨 아래) */
    var far = document.querySelector('.mgrp.onS.far'), g = document.createElement('div'), h = document.createElement('p'), box = document.createElement('div'), row = document.createElement('div'); if (!far) { return; }
    g.className = far.className.replace(' far', ''); g.setAttribute('role', 'group'); g.setAttribute('aria-labelledby', 'mhN'); h.className = 'mgh'; h.id = 'mhN'; h.textContent = '미리보기: 가짜 자산 수'; box.className = 'mg1'; row.className = 'thm'; row.id = 'pvN'; row.setAttribute('role', 'group'); row.setAttribute('aria-label', '가짜 자산 수');
    ['7', '10', '12', '14'].forEach(function (n) { var b = document.createElement('button'); b.type = 'button'; b.dataset.n = n; b.textContent = n + '개'; b.setAttribute('aria-pressed', String(MANY) === n ? 'true' : 'false'); b.onclick = function () { location.search = '?n=' + n; }; row.appendChild(b); });
    box.appendChild(row); g.appendChild(h); g.appendChild(box); far.parentNode.insertBefore(g, far);
  };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', pvRow); } else { pvRow(); }
  /* 화면 49 시험: 맨 위 띠에서 안을 바꿔 봐요. ?plan=1이면 띠 없이 그 안만 */
  var pvPlan = function () {
    if (/[?&]plan=/.test(q)) { return; } var b = document.createElement('div'), now = localStorage.getItem('asset.plan') || '2', st = document.documentElement; b.id = 'pvPlan'; b.setAttribute('role', 'group'); b.setAttribute('aria-label', '시험 화면의 안 고르기');
    [['0', '지금'], ['1', '1안'], ['2', '2안'], ['3', '3안']].forEach(function (z) { var n = document.createElement('button'); n.type = 'button'; n.textContent = z[1]; n.dataset.p = z[0]; n.setAttribute('aria-pressed', z[0] === now ? 'true' : 'false'); n.onclick = function () { [].forEach.call(b.children, function (x) { x.setAttribute('aria-pressed', x === n ? 'true' : 'false'); }); window.dispatchEvent(new CustomEvent('pvplan', { detail: z[0] })); }; b.appendChild(n); });
    document.body.appendChild(b); st.classList.add('pvP');
  };
  if (document.readyState === 'loading') { document.addEventListener('DOMContentLoaded', pvPlan); } else { pvPlan(); }
  window.__pvQty = 11550000; /* 지어낸 수량(사토시) */
  if (localStorage.getItem('asset.days') === null) { localStorage.setItem('asset.days', JSON.stringify([{ n: '전역', d: '2027-02-15' }, { n: '복학', d: '2027-03-02' }])); } /* 지어낸 날짜 */
  window.google = { accounts: { id: {
    initialize: function (o) { this.cb = o.callback; },
    renderButton: function (box) { var b = document.createElement('button'), me = this; b.type = 'button'; b.className = 'save'; b.textContent = '로그인 (시험)'; b.onclick = function () { me.cb({ credential: token }); }; box.textContent = ''; box.appendChild(b); }, /* 진짜 앱에는 구글이 그리는 버튼이 와요 */
    prompt: function () { var cb = this.cb; if (q.indexOf('login') < 0) { setTimeout(function () { cb({ credential: token }); }, 50); } },
    disableAutoSelect: function () {}
  } } };
  /* 화면 39: 기본은 12/16까지 적고 오늘이 2027-01-01(첫 '1일 기록')인 때. ?dec면 예전처럼 오늘이 12/12, 12/16을 적을 차례 */
  var JAN = q.indexOf('dec') < 0 && q.indexOf('oldserver') < 0, LASTD = JAN ? '2026-12-16' : '2026-11-16', SKIP = JAN && /[?&]skip(&|=|$)/.test(q), TODAY = SKIP ? '2027-03-01' : JAN ? '2027-01-01' : '2026-12-12', NEXTD = JAN ? '2027-01-01' : '2026-12-16', AFTER = JAN ? '2027-02-01' : '2027-01-01';
  var names = ['통장(+외화)', '비트코인', '공제회', '적금(8/15~)', '예금', '청약', '도약계좌'];
  var last = [3120000, 15920000, 8800000, 2400000, 950000, 4600000, 7300000];
  var monthly = [0, 0, 0, 300000, 0, 0, 700000];
  var ratios = [1, 1, 0.5, 1, 1, 0, 1]; /* 순자산↔총합이 달라 보이게: 공제회 반반, 청약 부모님 것 */
  var MANY = Number((/[?&]n=(\d+)/.exec(location.search) || [])[1]) || (q.indexOf('many') >= 0 ? 15 : 7); /* ?n=10: 자산 수 바꿔 보기(7~20) */
  if (MANY > 7) { /* ?many: 자산 15개 */
    [['주식 계좌', 6400000, 1], ['연금저축', 3100000, 1], ['비상금', 1500000, 1], ['여행 적금', 900000, 1], ['금', 2200000, 1], ['외화 예금', 1800000, 1], ['보증금', 5000000, 1], ['빌려준 돈', 300000, 1], ['퇴직연금', 2700000, 1], ['여행 통장', 640000, 1], ['경조사 통장', 410000, 1], ['주택 적금', 1200000, 1], ['적립 펀드', 860000, 1]].slice(0, MANY - 7).forEach(function (x) { names.push(x[0]); last.push(x[1]); monthly.push(0); ratios.push(x[2]); });
  }
  var S21 = /[?&]s2[01](&|=|$)/.test(q); /* ?s21 · ?s20: 지금 올라가 있는 서버처럼(새 기능 없이) */
  var DEBT = !S21 && /[?&]debt(&|=|$)/.test(q); if (DEBT) { names.push('학자금 대출'); last.push(-6200000); monthly.push(200000); ratios.push(1); } /* ?debt: 빚이 있을 때 */
  var LONG = q.indexOf('long') >= 0 ? { '통장(+외화)': '생활비 통장(월급 들어오는 곳, 외화 포함)', '비트코인': '비트코인(업비트에 둔 것만)', '적금(8/15~)': '장병내일준비적금(8/15~27년 2월)' } : {}; /* ?long: 긴 이름 */
  var netOf = function (v) { return v.reduce(function (s, x, i) { return s + (x || 0) * ratios[i]; }, 0); };
  var CATOF = ['현금', '투자', '군 관련', '적금·청약', '현금', '적금·청약', '적금·청약', '투자', '연금', '현금', '적금·청약', '투자', '현금', '기타', '기타'];
  var assets = names.map(function (n, i) { return { name: n, label: LONG[n] || n, ratio: ratios[i], excl: 0, ratioDate: '', ratio2: 0, start: '2025-01-16', end: i === 4 ? (q.indexOf('noend') >= 0 ? '2027-01-05' : JAN ? (q.indexOf('mat') >= 0 ? '2026-12-20' : '') : '2026-12-01') : '', monthly: monthly[i], mons: [['', monthly[i]]], cat: n === '학자금 대출' ? '부채' : CATOF[i] || '기타' }; }); /* ?skip: 1·2월을 거르고 3월 1일에 연 때 */
  var has = function (o, k) { return !!o && Object.prototype.hasOwnProperty.call(o, k); };
  var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
  /* 서버 17 흉내: 앱 줄 전에 끝난 자산(past)과, 지난 기록 날짜를 모두(2024~2026) 보내요. ?oldserver면 예전처럼 12/16 하나만 */
  var past = [{ name: '미기록(본인)', label: '미기록(본인) (종료)', ratio: 1, excl: 0, ratioDate: '', ratio2: 0, start: '2024-10-01', end: '2025-01-01', monthly: 0, cat: '기타' },
    { name: '미기록(부모님)', label: '미기록(부모님) (종료)', ratio: 0, excl: 0, ratioDate: '', ratio2: 0, start: '2024-10-01', end: '2025-01-01', monthly: 0, cat: '기타' }];
  var pr = [1, 0];
  var netAll = function (o) { return netOf(o.values) + (o.pvals || []).reduce(function (s, x, i) { return s + (x || 0) * pr[i]; }, 0); };
  var sumAll = function (o) { return o.values.concat(o.pvals || []).reduce(function (s, x) { return s + (x || 0); }, 0); };
  var opts = [];
  if (q.indexOf('oldserver') < 0) {
    var dd = ['2024-10-01', '2024-10-15', '2024-11-01', '2024-11-23', '2024-12-14', '2025-01-01', '2025-02-17', '2025-05-16'];
    for (var mm = 6; mm <= (JAN ? 24 : 23); mm++) { var yy = 2025 + Math.floor((mm - 1) / 12), m1 = ((mm - 1) % 12) + 1; dd.push(yy + '-' + (m1 < 10 ? '0' : '') + m1 + '-16'); }
    dd.forEach(function (d, j) {
      var back = dd.length - 1 - j; /* 11/16에서 몇 번 앞인지 */
      var v = d < '2025-02-17' ? names.map(function () { return null; }) : last.map(function (x, i) { if (x < 0) { return x - back * monthly[i]; } return Math.max(0, x - back * (i === 5 ? 0 : monthly[i] || 150000) - (i === 1 ? back * 40000 - Math.round(Math.sin(back * 1.3) * 1800000) : 0)); }); /* 비트코인은 오르내리게 */
      var pv = d < '2025-02-17' ? [2100000 + j * 20000, j === 1 ? null : 7000000] : [null, null]; /* 10/15 부모님 칸은 원래 비어 있던 칸(비워 둬도 되는지 보기) */
      opts.push({ date: d, recorded: true, old: true, fixed: true, values: v, pvals: pv });
    });
  }
  if (q.indexOf('missing') >= 0) { opts.forEach(function (o) { if (o.date === '2026-10-16') { o.recorded = false; o.fixed = false; o.values = names.map(function () { return null; }); o.pvals = [null, null]; } }); } /* ?missing: 10/16 기록이 빠진 경우 */
  opts.push({ date: NEXTD, recorded: false, old: false, fixed: false, values: names.map(function (_, i) { return q.indexOf('sheetval') >= 0 && i === 6 ? 7700000 : null; }), pvals: [null, null] }); /* ?sheetval: 시트에 손으로 적어 둔 예정 값 */
  if (q.indexOf('oldserver') >= 0) { opts.forEach(function (o) { delete o.pvals; delete o.old; delete o.fixed; }); }
  var data = { assets: assets, past: q.indexOf('oldserver') < 0 ? past : undefined, instant: q.indexOf('noinstant') < 0, last: { date: LASTD, values: last, total: sum(last), net: netOf(last), chg: 900000 }, next: NEXTD, options: opts, today: TODAY, checks: [], config: { app: { number: 13, date: '2026-12-12' }, assetEdit: q.indexOf('off') < 0, warn: { ratio: 2, minDiff: 100000, zeroFrom: 100000, perAsset: {} } } };
  if (q.indexOf('oldserver') >= 0) { data.options[0].values = names.map(function () { return null; }); }
  if (q.indexOf('norec') >= 0) { data.options = data.options.filter(function (o) { return !o.recorded; }); data.last = null; } /* ?norec: 기록이 하나도 없을 때(홈화면 없이 입력부터) */
  /* 종목 관리 흉내(서버 버전 13처럼). ?off: 아직 꺼 둔 상태, ?addfail: 시트 쪽에서 거절 */
  var cats = ['현금', '투자', '적금·청약', '군 관련', '연금', '기타'];
  var catOf = CATOF; assets.forEach(function (a, i) { catOf[i] = a.cat; }); var OLD20 = /[?&]s20(&|=|$)/.test(q), hist = []; /* ?s20: 서버 20(지금 올라가 있는 서버)처럼 답하기 */
  /* 서버 16·17 흉내: 날짜마다 바로 앞 기록(prev·변화), 그래프 숫자(trend), 아직 날짜가 안 된 저장(pending) */
  function linkPrev() {
    data.options.forEach(function (o, i) {
      var p = null; for (var j = i - 1; j >= 0; j--) { if (data.options[j].recorded) { p = data.options[j]; break; } }
      o.prev = p ? { date: p.date, values: p.values } : null;
      if (p && p.pvals) { o.prev.pvals = p.pvals; }
      o.prevNet = p ? netAll(p) : null; o.prevTotal = p ? sumAll(p) : null;
    });
  }
  var FEW = Number((/[?&]few=(\d+)/.exec(q) || [])[1]) || 0; if (FEW) { var rc = data.options.filter(function (o) { return o.recorded; }).slice(-FEW); data.options = data.options.filter(function (o) { return !o.recorded || rc.indexOf(o) >= 0; }); } /* ?few=2: 기록이 두 번뿐일 때 */
  if (q.indexOf('oldserver') < 0) { linkPrev(); } else { data.options.forEach(function (o) { o.prevTotal = sum(last); o.prevNet = netOf(last); o.prev = { date: LASTD, values: last }; }); }
  if (!S21) { /* 고친 이력 보기: 종류마다 하나씩 */
    var H0 = Date.parse(TODAY + 'T03:00:00Z'), D9 = 86400000;
    hist = [{ at: H0 - 2 * D9, date: '2026-12-16', kind: 'save', ch: [['예금', 900000, 950000]], memo: ['성과급', ''], flow: [['비트코인', 500000, 300000]] }, { at: H0 - 4 * D9, date: TODAY, kind: 'goal', ch: [['목표 순자산', 40000000, 50000000]] }, { at: H0 - 5 * D9, date: TODAY, kind: 'targets', ch: [['투자', 20, 30], ['현금', 30, 20]] }, { at: H0 - 8 * D9, date: '2027-02-16', kind: 'asset', what: 'end', name: '공제회', ch: [['종료일', '', '2027-02-16']] }, { at: H0 - 9 * D9, date: TODAY, kind: 'asset', what: 'edit', name: '적금(8/15~)', ch: [['매달 넣는 돈', 200000, 300000]] }];
  }
  data.manage = { on: q.indexOf('off') < 0, list: names.map(function (n, i) { return { name: n, cat: catOf[i], slot: i + 1, start: assets[i].start, end: assets[i].end, lastVal: LASTD, monthly: monthly[i] }; }), cats: cats, debtCats: S21 ? undefined : ['부채'], free: 23, cancel: null, maxName: 20 };
  if (q.indexOf('ended') < 0) { data.manage.list[3].end = '2027-02-10'; assets[3].end = '2027-02-10'; }
  if (q.indexOf('keep') >= 0) { try { (JSON.parse(localStorage.getItem('demo.kept') || '[]')).forEach(function (k) { data.options.forEach(function (o) { if (o.date === k.date) { o.recorded = true; o.fixed = true; o.values = k.values; if (o.date === data.next) { data.options.push({ date: AFTER, recorded: false, old: false, fixed: false, values: names.map(function () { return null; }), pvals: [null, null] }); data.next = AFTER; } } }); }); linkPrev(); } catch (e) {} }
  var clone = function () { return JSON.parse(JSON.stringify(data)); };
  function pendingNow() { /* 오늘(12/12)보다 뒤 날짜인데 저장한 줄 */
    return data.options.filter(function (o) { return o.recorded && o.date > data.today && !o.fixed; }).map(function (o) {
      var t = sum(o.values.map(function (x) { return x || 0; })), n = netOf(o.values), cs = {};
      o.values.forEach(function (v, i) { if (v !== null) { cs[catOf[i] || '기타'] = (cs[catOf[i] || '기타'] || 0) + v; } });
      return { date: o.date, total: t, net: n, parent: t - n, month: Math.round((n - netOf(last)) / 30 * 30.4375), cats: cs };
    });
  }
  function read(sess) {
    var r = clone();
    if (q.indexOf('oldserver') < 0) {
      r.trend = fakeTrend(); r.trendErr = ''; r.pending = pendingNow(); r.config.app.number = 18; r.goal = goalGet(); r.memos = memosGet(); r.targets = targetsGet();
      if (OLD20) { r.assets.forEach(function (a) { delete a.mons; }); r.manage.list.forEach(function (a) { delete a.monthly; }); }
      else { r.config.app.number = 21; r.skips = skipsNow(); var nb = notesGet(); r.flows = nb.flows; r.gaps = nb.gaps; r.backup = { last: q.indexOf('bkfail') >= 0 ? '' : '2027-01-02', err: q.indexOf('bkfail') >= 0 ? '2026-12-20' : '', wait: false }; }
      if (!S21) { r.config.app.number = 22; Object.assign(r, { plan: box('plan', null), paused: box('pause', q.indexOf('paused') >= 0), wrote: Object.assign(q.indexOf('wrote') >= 0 ? { '2026-12-16': '2026-12-20' } : {}, box('wrote', {})), prefs: box('prefs', { order: null, days: null }) }); if (sess) { sess.fresh = /[?&]newdev(&|=|$)/.test(q) && !box('seen', false) ? devs(sess.sid).filter(function (x) { return !x.me; }) : []; } }
      /* 시트처럼: 확정된 줄(날짜 전 저장도 '앱 저장'이면 확정)은 그래프 숫자에 바로 들어가요 */
      data.options.forEach(function (o) { var T = r.trend, e = T.dates[T.dates.length - 1]; if (o.recorded && o.fixed && o.date > e) { var t = sumAll(o), n = netAll(o); T.dates.push(o.date); T.total.push(t); T.net.push(n); T.parent.push(t - n); T.month.push(n - T.net[T.net.length - 2]); T.cats.forEach(function (c) { c.values.push(null); }); } });
    }
    else { r.options.forEach(function (o) { delete o.prev; }); }
    return sess ? { ok: true, data: r, sess: { exp: sess.exp, bio: sess.bio, fresh: sess.fresh } } : { ok: true, data: r };
  }
  /* 서버 22 흉내: 작은 칸들(이 브라우저의 demo.x에만), 로그인한 기기, 백업에서 되살리기(지어낸 백업) */
  function box(k, d) { try { var o = JSON.parse(localStorage.getItem('demo.x') || '{}'); return has(o, k) ? o[k] : d; } catch (e) { return d; } }
  function boxPut(k, v) { var o = {}; try { o = JSON.parse(localStorage.getItem('demo.x') || '{}'); } catch (e) { /* 새로 */ } o[k] = v; localStorage.setItem('demo.x', JSON.stringify(o)); return v; }
  function devs(sid) {
    var s = JSON.parse(localStorage.getItem('demo.server') || '{}'), gone = box('kicked', []), D1 = 86400000, l = Object.keys(s).map(function (k) { return { k: k.slice(0, 8), dev: s[k].dev || 'android app', made: s[k].exp - 30 * D1, used: Date.now(), me: k === sid }; });
    return l.concat([{ k: 'demo0001', dev: 'desktop', made: Date.now() - 2 * D1, used: Date.now() - D1, me: false }]).filter(function (x) { return gone.indexOf(x.k) < 0; });
  }
  function restoreDemo(day, dry) {
    var r = { day: day, keep: 0, cells: 0, days: [], lost: [] }, ch = [];
    if (day !== '2027-01-02') { return r; }
    data.options.forEach(function (o) { if (o.date !== '2026-10-16' || o.recorded) { return; } r.days.push(o.date); names.forEach(function (n, i) { r.cells++; if (!dry) { o.values[i] = Math.max(0, last[i] - 2 * (monthly[i] || 150000)); ch.push([o.date + ' ' + n, null, o.values[i]]); } }); if (!dry) { o.recorded = o.fixed = true; } });
    if (!dry && r.cells) { linkPrev(); hist.unshift({ at: Date.now(), date: data.today, kind: 'restore', from: day, keep: 0, ch: ch }); } return r;
  }
  /* 서버 21 흉내: 거른 달 건너뛰기, 넣은 돈 장부, 고친 이력 */
  function nextM(d) { var y = +d.slice(0, 4), m = +d.slice(5, 7); if (m === 12) { y++; m = 0; } m++; return y + '-' + (m < 10 ? '0' : '') + m + '-01'; }
  function skipsNow() { var out = [], over = [], d = data.next; while (d && (over = over.concat([d]), d = nextM(d)) <= data.today && out.length < 24) { out.push({ date: d, over: over, values: names.map(function () { return null; }), pvals: [null, null] }); } return out; }
  function notesGet() { try { var o = JSON.parse(localStorage.getItem('demo.notes') || 'null'); if (o && o.flows) { return o; } } catch (e) {} return { flows: {}, gaps: {} }; }
  function notesPut(n) { var o = notesGet(); Object.keys(n.flows || {}).forEach(function (d) { var m = o.flows[d] || {}; Object.keys(n.flows[d]).forEach(function (k) { if (n.flows[d][k] === null) { delete m[k]; } else { m[k] = n.flows[d][k]; } }); if (Object.keys(m).length) { o.flows[d] = m; } else { delete o.flows[d]; } }); Object.keys(n.gaps || {}).forEach(function (k) { o.gaps[k] = n.gaps[k]; }); localStorage.setItem('demo.notes', JSON.stringify(o)); return o; }
  function mEdit(n, set) {
    var i = names.indexOf(n), m = data.manage.list.filter(function (a) { return a.name === n; })[0]; if (i < 0 || !m) { return { ok: false, error: 'sheet', message: '그 자산을 찾지 못했어요. 앱을 닫았다 다시 열어 주세요.' }; }
    var to = set.name || n, a = assets[i], ch = [], from = data.last ? new Date(Date.parse(data.last.date) + 86400000).toISOString().slice(0, 10) : '';
    if (to !== n && names.indexOf(to) >= 0) { return { ok: false, error: 'sheet', message: '같은 이름이 이미 있어요. 다른 이름을 적어 주세요.' }; }
    if (to !== n) { ch.push(['이름', n, to]); names[i] = to; a.name = a.label = m.name = to; var s = localStorage.getItem('demo.notes'); if (s) { localStorage.setItem('demo.notes', s.split(JSON.stringify(n)).join(JSON.stringify(to))); } }
    if (set.cat) { ch.push(['분류', m.cat, set.cat]); m.cat = a.cat = catOf[i] = set.cat; }
    if (set.ratio) { var r9 = a.ratioDate ? a.ratio2 : a.ratio; ch.push(['내 몫 %', Math.round(r9 * 100), Math.round(set.ratio.v * 100)]); if (set.ratio.from) { a.ratioDate = set.ratio.from; a.ratio2 = set.ratio.v; } else { a.ratio = set.ratio.v; a.ratioDate = ''; a.ratio2 = 0; } if (!a.ratioDate) { ratios[i] = a.ratio; } linkPrev(); }
    if (set.start) { ch.push(['시작일', a.start, set.start]); a.start = m.start = set.start; }
    if (set.monthly !== undefined) { ch.push(['매달 넣는 돈', a.monthly, set.monthly]); a.monthly = m.monthly = set.monthly; a.mons = a.mons.filter(function (x) { return x[0] !== from; }).concat([[from, set.monthly]]); }
    hist.unshift({ at: Date.now(), date: data.last ? data.last.date : data.today, kind: 'asset', what: 'edit', name: to, ch: ch }); var r = read(null).data; r.did = { name: n, now: to }; return { ok: true, data: r };
  }
  window.__pvSheet = data; /* 시험·미리보기 전용: 시트를 다른 곳에서 고친 흉내 */
  var undoBox = null;
  var nk = function (s) { return String(s).replace(/\s+/g, ' ').trim().toLowerCase(); };
  function sgn(a) { return a.cat === '부채' ? -1 : 1; } /* 더하기의 금액은 크기로 와요 */
  function valArrs() { var out = [data.last.values]; data.options.forEach(function (o) { if (out.indexOf(o.values) < 0) { out.push(o.values); } if (o.prev && out.indexOf(o.prev.values) < 0) { out.push(o.prev.values); } }); return out; } /* 같은 배열을 두 번 늘리지 않게 */
  function mAdd(x) {
    if (q.indexOf('addfail') >= 0) { return { ok: false, error: 'sheet', message: '지금 시트 점검에 걸린 곳이 있어서 더하지 않았어요: 예시' }; }
    if (data.manage.list.some(function (a) { return nk(a.name) === nk(x.name); })) { return { ok: false, error: 'sheet', message: '같은 이름이 이미 있어요. 다른 이름을 적어 주세요.' }; }
    var a = { name: x.name, ratio: x.ratio, excl: 0, ratioDate: '', ratio2: 0, start: x.start, end: '', monthly: x.monthly || 0, mons: [['', x.monthly || 0]], cat: x.cat, label: x.name };
    catOf[names.length] = x.cat; assets.push(a); names.push(x.name); var lv = data.last ? data.last.values : null; valArrs().forEach(function (v) { v.push(v === lv && x.value !== undefined && x.start === data.last.date ? x.value * sgn(x) : null); }); if (data.last && x.start === data.last.date && x.value === undefined && !OLD20) { mCancel(x.name); return { ok: false, error: 'sheet', message: '그날에 이미 기록이 있어요. 그날 금액도 함께 적어 주세요.' }; }
    data.manage.list.push({ name: x.name, cat: x.cat, slot: data.manage.list.length + 1, start: x.start, end: '', lastVal: '', monthly: x.monthly || 0 });
    data.manage.cancel = x.name; data.manage.free -= 1; if (!S21) { hist.unshift({ at: Date.now(), date: x.start, kind: 'asset', what: 'add', name: x.name, ch: [['시작일', '', x.start]] }); }
    var r = clone(); r.did = { name: x.name, slot: data.manage.list.length }; return { ok: true, data: r };
  }
  function mCancel(n) {
    var i = names.indexOf(n);
    if (data.manage.cancel !== n || i < 0) { return { ok: false, error: 'sheet', message: '가장 최근에 더한 자산만 취소할 수 있어요.' }; }
    assets.splice(i, 1); names.splice(i, 1); valArrs().forEach(function (v) { v.splice(i, 1); });
    data.manage.list = data.manage.list.filter(function (a) { return a.name !== n; }); data.manage.cancel = null; data.manage.free += 1;
    var r = clone(); r.did = { name: n }; return { ok: true, data: r };
  }
  function mEnd(n, d) {
    var m = data.manage.list.filter(function (a) { return a.name === n; })[0], i = names.indexOf(n);
    if (!m || i < 0) { return { ok: false, error: 'sheet', message: '그 자산을 찾지 못했어요. 앱을 닫았다 다시 열어 주세요.' }; }
    if (d && d < m.start) { return { ok: false, error: 'sheet', message: '종료일은 시작일이나 그 뒤로 골라 주세요.' }; }
    var prev = m.end; m.end = d; assets[i].end = d;
    if (!S21 && prev !== d) { hist.unshift({ at: Date.now(), date: d || data.today, kind: 'asset', what: 'end', name: n, ch: [['종료일', prev, d]] }); }
    if (d && data.manage.cancel === n) { data.manage.cancel = null; }
    var r = clone(); r.did = { name: n, prev: prev, now: d }; return { ok: true, data: r };
  }
  /* 그래프 숫자(서버 trend 흉내): 위의 지어낸 기록 날짜·값에서 그대로 셈해요. 그래서 자산별 구성·월 변화 풀이와 숫자가 맞아요 */
  function fakeTrend() {
    var rec = data.options.filter(function (o) { return o.recorded && o.fixed; });
    var T = { dates: [], total: [], net: [], parent: [], month: [], cats: cats.map(function (c) { return { name: c, values: [] }; }) };
    rec.forEach(function (o, j) {
      var t = sumAll(o), n = netAll(o), cs = {};
      o.values.forEach(function (v, i) { if (v !== null) { var c = catOf[i] || '기타'; cs[c] = (cs[c] || 0) + v; } });
      (o.pvals || []).forEach(function (v) { if (v !== null) { cs['기타'] = (cs['기타'] || 0) + v; } });
      T.dates.push(o.date); T.total.push(t); T.net.push(n); T.parent.push(t - n);
      var p = j ? rec[j - 1] : null, gap = p ? (Date.parse(o.date) - Date.parse(p.date)) / 86400000 : 0;
      T.month.push(p && gap > 0 ? Math.round((n - netAll(p)) / gap * 30.4375) : null);
      T.cats.forEach(function (c) { c.values.push(has(cs, c.name) ? cs[c.name] : null); });
    });
    T.cats = T.cats.filter(function (c) { return c.values.some(function (v) { return v; }); });
    if (q.indexOf('xss') >= 0 && T.cats.length) { T.cats[0].name = '<img src=x onerror=alert(1)>'; }
    if (q.indexOf('gap') >= 0) { T.net[T.net.length - 1] += 300000; } /* ?gap: 시트의 순자산이 앱의 셈과 다를 때 */
    return T;
  }
  /* 목표 흉내(서버 17 'goal'): 이 브라우저의 따로 칸에만. 처음엔 5,000만 원으로 보여 줘요 */
  function goalGet() { var g = localStorage.getItem('demo.goal'); if (g === null) { return 50000000; } if (g === 'none') { return null; } var n = Number(g); return isFinite(n) ? n : null; }
  /* 메모·목표 비율 흉내(서버 18): 이 브라우저 따로 칸에만. 처음엔 메모 하나, 목표 비율 네 개를 보여 줘요 */
  function memosGet() { try { var m = JSON.parse(localStorage.getItem('demo.memos') || 'null'); if (m && typeof m === 'object') { return m; } } catch (e) {} return { '2026-11-16': '성과급 들어옴' }; }
  function memosPut(m) { localStorage.setItem('demo.memos', JSON.stringify(m)); }
  function targetsGet() { try { var t = JSON.parse(localStorage.getItem('demo.targets') || 'null'); if (t && typeof t === 'object') { return t; } } catch (e) {} return { '현금': 20, '투자': 30, '적금·청약': 40, '군 관련': 10 }; }
  /* 지문 흉내(?bio): 진짜 지문 대신 같은 비밀값을 돌려주는 가짜 패스키 */
  if (q.indexOf('bio') >= 0) {
    var fakeSecret = new Uint8Array(32).map(function (_, i) { return (i * 37 + 11) & 255; });
    window.PublicKeyCredential = { isUserVerifyingPlatformAuthenticatorAvailable: function () { return Promise.resolve(true); } };
    var fakeCred = function (withPrf) { return { rawId: new Uint8Array([1, 2, 3, 4, 5, 6, 7, 8]).buffer, getClientExtensionResults: function () { return { prf: withPrf ? { enabled: true, results: { first: fakeSecret.buffer } } : { enabled: true } }; } }; };
    /* ?biohang: 지문 창이 뜨지 않고 끝없이 기다리는 폰 흉내. 앱이 기다림을 끝내면(signal) 그때 멈춰요 */
    var hang = function (o) { return new Promise(function (r, j) { var sg = o && o.signal; window.__bioHang = (window.__bioHang || 0) + 1; if (sg) { sg.addEventListener('abort', function () { window.__bioAborted = (window.__bioAborted || 0) + 1; j(new DOMException('stop', 'AbortError')); }); } }); };
    var fakeBox = {
      create: function (o) { return q.indexOf('biohang') >= 0 ? hang(o) : new Promise(function (r) { setTimeout(function () { r(fakeCred(false)); }, 500); }); },
      get: function (o) { return q.indexOf('biohang') >= 0 ? hang(o) : q.indexOf('biocancel') >= 0 ? Promise.reject(new DOMException('x', 'NotAllowedError')) : new Promise(function (r) { setTimeout(function () { r(fakeCred(true)); }, 500); }); }
    };
    try { Object.defineProperty(navigator, 'credentials', { configurable: true, get: function () { return fakeBox; } }); } catch (e) { /* 막히면 지문 없이 */ }
  }
  /* ?offline: 처음 연 이 탭에선 저장할 때 인터넷이 끊긴 것처럼(불러오기는 돼요). 새로 고침하면 다시 연결돼요 */
  var offNow = false;
  if (q.indexOf('offline') >= 0) { try { offNow = !sessionStorage.getItem('pv.off'); sessionStorage.setItem('pv.off', '1'); } catch (e) { offNow = true; } }
  var realFetch = window.fetch.bind(window);
  /* 화면 28: 불러오기 걸리는 시간. 미리보기(preview22)는 실제 서버처럼 느리게(2.5초, 실제 시간은 재지 못한 짐작), ?fast면 빠르게, ?slow면 늘 느리게 */
  var LOAD_MS = q.indexOf('fast') >= 0 ? 600 : (q.indexOf('slow') >= 0 || window.__pvSlow === true) ? 2500 : 600;
  window.fetch = function (url, o) {
    if (String(url).indexOf('api.frankfurter.dev') >= 0 && q.indexOf('realfx') < 0) { return q.indexOf('nofx') >= 0 ? Promise.reject(new Error('fx')) : new Promise(function (r) { setTimeout(function () { r({ json: function () { return Promise.resolve({ date: '2026-12-16', rates: { KRW: 1351.5 } }); } }); }, 200); }); } /* 지어낸 환율. ?realfx면 진짜, ?nofx면 못 받는 때 */
    if (String(url).indexOf('script.google.com') < 0) { return realFetch(url, o); }
    var body = JSON.parse(o.body);
    var reply = function (x, ms) { return new Promise(function (r) { setTimeout(function () { r({ json: function () { return Promise.resolve(x); } }); }, ms || 300); }); };
    /* 로그인 유지 흉내(서버 버전 12처럼): 지어낸 서버 기록은 이 브라우저 localStorage 'demo.server'에만 */
    var srv = JSON.parse(localStorage.getItem('demo.server') || '{}');
    var keep = function () { localStorage.setItem('demo.server', JSON.stringify(srv)); };
    if (q.indexOf('oldserver') >= 0 && /^(session|ping|bio|logout|logoutAll|hello)$/.test(body.action)) { return reply({ ok: false, error: q.indexOf('oldserver') >= 0 && body.action === 'hello' ? 'no_token' : 'unknown_action' }); }
    if (body.action === 'hello') { window.__hello = (window.__hello || 0) + 1; return reply({ ok: true }, 100); }
    window.__calls = (window.__calls || []).concat([body.action]);
    if (body.action === 'load' && offNow && window.__pvTried) { return Promise.reject(new TypeError('Failed to fetch')); }
    if (q.indexOf('nonet') >= 0 && /^(load|trend|save|price|ping)$/.test(body.action)) { return reply({ ok: false, error: 'network' }, 600); } /* ?nonet: 인터넷이 아예 안 될 때(폰에 둔 지난번 값 보기) */
    if (body.action === 'logout') { delete srv[body.sid]; keep(); return reply({ ok: true }); }
    if (body.sid !== undefined) {
      var rec = srv[body.sid], kind = body.pin !== undefined ? 'pin' : 'bio';
      if (!rec) { return reply({ ok: false, error: 'session_gone' }); }
      if (kind === 'bio' && !rec.bio) { return reply({ ok: false, error: 'bio_off' }); }
      if (body[kind] !== rec[kind]) {
        rec.f = (rec.f || 0) + 1;
        if (rec.f >= 5) { delete srv[body.sid]; keep(); return reply({ ok: false, error: 'session_gone' }, 500); }
        keep(); return reply({ ok: false, error: kind + '_wrong', left: 5 - rec.f }, 500);
      }
      rec.f = 0; keep();
      if (body.action === 'ping') { return reply({ ok: true, data: { exp: rec.exp, bio: !!rec.bio, app: 13 } }, 400); }
      if (body.action === 'bio') { if (body.newBio !== '' && kind !== 'pin') { return reply({ ok: false, error: 'not_allowed' }); } rec.bio = body.newBio || ''; keep(); return reply({ ok: true }); }
      if (body.action === 'logoutAll') { var n = Object.keys(srv).length; srv = {}; keep(); return reply({ ok: true, data: { n: n } }); }
      if (body.action === 'session') { return reply({ ok: false, error: 'not_allowed' }); }
      if (body.action === 'load') { return reply(read({ sid: body.sid, exp: rec.exp, bio: !!rec.bio }), LOAD_MS); }
    } else if (body.action === 'session') {
      srv[body.newSid] = { pin: body.newPin, bio: '', f: 0, dev: body.dev, exp: Date.now() + 30 * 86400000 }; keep();
      return reply({ ok: true, data: { exp: srv[body.newSid].exp, days: 30 } }, 500);
    } else if (body.action === 'logoutAll') { var m = Object.keys(srv).length; srv = {}; keep(); return reply({ ok: true, data: { n: m } }); }
    if (body.action === 'load') { return reply(read(null), LOAD_MS); }
    if (!S21) { /* 서버 22 */
      if (body.action === 'pause') { return reply({ ok: true, data: { paused: boxPut('pause', body.on) } }, 500); }
      if (box('pause', q.indexOf('paused') >= 0) && /^(save|undo|asset|restore)/.test(body.action) && !body.dry) { return reply({ ok: false, error: 'write_off' }); }
      if (body.action === 'prefs') { return reply({ ok: true, data: { prefs: boxPut('prefs', Object.assign(box('prefs', { order: null, days: null }), body.prefs)) } }, 400); }
      if (body.action === 'boxes') { return reply({ ok: true, data: { list: q.indexOf('nobox') >= 0 ? [] : ['2027-01-02', '2026-12-28'] } }, 500); }
      if (body.action === 'restore') { var rs = restoreDemo(body.day, body.dry === true); if (body.dry) { return reply({ ok: true, data: { did: rs } }, 700); } var rr = read(null); rr.data.did = rs; return reply(rr, 1200); }
      if (body.action === 'devices') { return reply({ ok: true, data: { list: devs(body.sid), max: 5 } }, 400); }
      if (body.action === 'kick') { boxPut('kicked', box('kicked', []).concat([body.k])); return reply({ ok: true, data: { n: 1, list: devs(body.sid) } }, 500); }
      if (body.action === 'seen') { boxPut('seen', true); return reply({ ok: true }, 100); }
      if (body.action === 'problems') { return reply({ ok: true, data: { list: q.indexOf('noprob') >= 0 ? [] : [{ kind: 'TypeError', where: 'chart trend', ver: '42', dev: 'android-app', at: Date.now() - 86400000 }, { kind: 'server', where: 'server', ver: '22', dev: '', at: Date.now() - 5 * 86400000 }] } }, 400); }
    }
    if (body.action === 'hist' && !OLD20) { return reply({ ok: true, data: { hist: hist } }, 400); }
    if (body.action === 'notes' && !OLD20) { window.__notes = (window.__notes || []).concat([body.notes]); return reply({ ok: true, data: notesPut(body.notes) }, 300); }
    if (/^asset(Add|Cancel|End|Edit)$/.test(body.action) && !(OLD20 && body.action === 'assetEdit')) {
      if (!data.manage.on) { return reply({ ok: false, error: 'edit_off' }); }
      if (q.indexOf('drop') >= 0) { return reply({ ok: false, error: 'network' }, 900); }
      return reply(body.action === 'assetAdd' ? mAdd(body.asset) : body.action === 'assetCancel' ? mCancel(body.name) : body.action === 'assetEdit' ? mEdit(body.name, body.set) : mEnd(body.name, body.date), 1200);
    }
    if (body.action === 'trend') {
      if (q.indexOf('oldserver') >= 0) { return reply({ ok: false, error: 'unknown_action' }, 600); }
      if (q.indexOf('bad') >= 0) { return reply({ ok: true, data: { dates: ['2026-11-16'], total: ['1'], net: [1], parent: [1], month: [1], cats: [] } }, 600); }
      return reply({ ok: true, data: fakeTrend() }, 700);
    }
    if (body.action === 'goal') {
      var gv = body.goal;
      if (!(gv === null || (typeof gv === 'number' && Math.floor(gv) === gv && gv >= 10000 && gv <= 1e13))) { return reply({ ok: false, error: 'bad_request' }); }
      var g0 = goalGet(); localStorage.setItem('demo.goal', gv === null ? 'none' : String(gv)); if (S21) { return reply({ ok: true, data: { goal: gv } }, 500); }
      var p0 = box('plan', null), p1 = body.plan === undefined ? p0 : boxPut('plan', body.plan), hc = []; if (g0 !== gv) { hc.push(['목표 순자산', g0, gv]); } if (p0 !== p1) { hc.push(['매달 모을 돈', p0, p1]); } if (hc.length) { hist.unshift({ at: Date.now(), date: data.today, kind: 'goal', ch: hc }); }
      return reply({ ok: true, data: { goal: gv, plan: p1 } }, 500);
    }
    if (body.action === 'price') { /* A8 업비트 시세 흉내 */
      if (q.indexOf('pricefail') >= 0) { return reply({ ok: false, error: 'price' }, 400); }
      return reply({ ok: true, data: { price: q.indexOf('fixp') >= 0 ? 142000000 : Math.round(142000 * (1 + (Math.random() - 0.5) * 0.03)) * 1000, at: Date.now(), src: 'upbit' } }, 400);
    }
    if (body.action === 'log') { window.__logs = (window.__logs || []).concat([body.log]); return reply({ ok: true }, 100); }
    if (body.action === 'targets') {
      var tg = body.targets, sum0 = 0, okT = tg && typeof tg === 'object' && !Array.isArray(tg) && Object.keys(tg).length <= 12 && Object.keys(tg).every(function (k) { var v = tg[k]; sum0 += v; return k.length > 0 && k.length <= 30 && typeof v === 'number' && Math.floor(v) === v && v > 0 && v <= 100; });
      if (!okT || sum0 > 100) { return reply({ ok: false, error: 'bad_request' }); }
      var t0 = targetsGet(); if (!S21) { hist.unshift({ at: Date.now(), date: data.today, kind: 'targets', ch: Object.keys(Object.assign({}, t0, tg)).map(function (k) { return [k, has(t0, k) ? t0[k] : null, has(tg, k) ? tg[k] : null]; }).filter(function (x) { return x[1] !== x[2]; }) }); }
      localStorage.setItem('demo.targets', JSON.stringify(tg)); return reply({ ok: true, data: { targets: tg } }, 500);
    }
    /* 화면 39 저장 답 흉내: ?dead 저장도 안 되고 답도 없음(처음 한 번) · ?late 저장은 됐는데 답이 안 옴 · ?lost 저장은 됐는데 연결이 끊김 */
    var odd = body.action === 'save' && !window.__pvOdd ? (/[?&](dead|late|lost)(&|=|$)/.exec(q) || [])[1] : '';
    if (odd) { window.__pvOdd = true; }
    if (odd === 'dead') { return new Promise(function () {}); }
    if (body.action === 'save' && offNow) { window.__pvTried = true; return new Promise(function (r, j) { setTimeout(function () { j(new TypeError('Failed to fetch')); }, 900); }); }
    if (body.action === 'save') {
      var o = data.options.filter(function (x) { return x.date === body.entry.date; })[0];
      if (!OLD20 && (!o || !o.recorded)) { var sk = skipsNow().filter(function (x) { return x.date === body.entry.date; })[0]; if (sk) { o = data.options.filter(function (x) { return x.date === data.next; })[0]; o.date = sk.date; data.next = sk.date; AFTER = nextM(sk.date); } } /* 거른 달: 다음에 적을 줄의 날짜를 바꿔요 */
      if (!o) { return reply({ ok: false, error: 'sheet', message: '기록 시트에 없는 날짜예요: ' + body.entry.date }); }
      if (!OLD20 && body.entry.seen) { /* 앱이 본 값과 지금 시트가 다르면 쓰지 않아요. ?moved면 첫 저장 직전에 시트를 고친 흉내 */
        if (/[?&]moved(&|=|$)/.test(q) && !window.__pvMoved) { window.__pvMoved = true; o.values = o.values.slice(); o.values[2] = 9100000; }
        var mv = assets.map(function (a, i) { return { name: a.name, seen: body.entry.seen[a.name], now: o.values[i], sent: body.entry.values[a.name] }; }).filter(function (x) { return x.seen !== undefined && x.seen !== x.now && x.now !== x.sent; });
        if (mv.length) { return reply({ ok: false, error: 'sheet', code: 'changed', info: mv, message: '앱을 보는 사이 시트에서 값이 바뀌어서 저장하지 않았어요.' }, 500); }
      }
      var nb0 = JSON.stringify(notesGet()), fch = []; if (body.entry.notes) { Object.keys(body.entry.notes.flows || {}).forEach(function (d) { var m0 = notesGet().flows[d] || {}, m1 = body.entry.notes.flows[d]; Object.keys(m1).forEach(function (k) { var a0 = has(m0, k) ? m0[k] : null; if (a0 !== m1[k]) { fch.push([k, a0, m1[k]]); } }); }); }
      if (!OLD20 && body.entry.notes) { notesPut(body.entry.notes); }
      /* 서버 17처럼: 빈 값(null)은 지난 기록에서 원래 비어 있던 칸만 돼요. 그 칸은 그대로 둬요 */
      var pick = function (a, old) { if (!has(body.entry.values, a.name)) { return old; } var x = body.entry.values[a.name]; return x === null ? old : x; };
      var v = assets.map(function (a, i) { return pick(a, o.values[i]); });
      var pv = o.pvals ? past.map(function (a, i) { return pick(a, o.pvals[i]); }) : undefined;
      var ms0 = memosGet(), mPrev = has(ms0, o.date) ? ms0[o.date] : '';
      undoBox = { date: o.date, recorded: o.recorded, fixed: o.fixed, values: o.values.slice(), pvals: o.pvals ? o.pvals.slice() : undefined, memo: typeof body.entry.memo === 'string' ? mPrev : undefined };
      undoBox.last = data.last; undoBox.notes = nb0; undoBox.wrote = box('wrote', {}); var wd = body.entry.wrote || data.today; if (!S21 && !o.recorded && wd !== o.date) { var wo = Object.assign({}, undoBox.wrote); wo[o.date] = wd; boxPut('wrote', wo); }
      if (typeof body.entry.memo === 'string') { var mt = body.entry.memo.slice(0, 40); if (mt) { ms0[o.date] = mt; } else { delete ms0[o.date]; } memosPut(ms0); }
      hist.unshift({ at: Date.now(), date: o.date, kind: 'save', over: [], memo: !S21 && typeof body.entry.memo === 'string' && body.entry.memo !== mPrev ? [mPrev, body.entry.memo] : undefined, flow: !S21 && fch.length ? fch : undefined, ch: assets.map(function (a, i) { return [a.name, o.recorded ? o.values[i] : null, v[i]]; }).filter(function (x) { return x[1] !== x[2]; }) });
      var over = o.recorded; o.recorded = true; o.values = v.slice(); if (pv) { o.pvals = pv.slice(); }
      if (o.fixed === false) { o.fixed = data.instant || o.date <= data.today; }
      var t = sumAll(o), n = netAll(o);
      if (q.indexOf('oldserver') >= 0) { return reply({ ok: true, data: { date: o.date, sheetRow: 40, values: v, total: t, net: n, chg: n - netOf(last), mismatch: [], respRow: 40, stamp: Date.now() } }); }
      var chg = o.prevNet === null ? null : n - o.prevNet;
      if (!over && o.date === data.next) { /* 다음 날짜가 한 달 뒤로 */ var nx = { date: AFTER, recorded: false, old: false, fixed: false, values: names.map(function () { return null; }), pvals: [null, null] }; data.options.push(nx); data.next = nx.date; data.last = { date: o.date, values: v, total: t, net: n, chg: chg }; }
      linkPrev();
      if (q.indexOf('keep') >= 0) { localStorage.setItem('demo.kept', JSON.stringify([{ date: o.date, values: o.values }])); }
      if (odd === 'late') { return new Promise(function () {}); }
      if (odd === 'lost') { return new Promise(function (r1, j1) { setTimeout(function () { j1(new TypeError('Failed to fetch')); }, 600); }); }
      return reply({ ok: true, data: { date: o.date, sheetRow: 40, values: v, pvals: pv, total: t, net: n, chg: chg, mismatch: [], respRow: 40, stamp: Date.now(), overwrote: over, fixed: o.fixed, old: !!o.old, read: read(null).data } }, 700);
    }
    if (body.action === 'undo') {
      if (undoBox && !S21) { localStorage.setItem('demo.notes', undoBox.notes); boxPut('wrote', undoBox.wrote); }
      if (undoBox && typeof undoBox.memo === 'string') { var mu = memosGet(); if (undoBox.memo) { mu[undoBox.date] = undoBox.memo; } else { delete mu[undoBox.date]; } memosPut(mu); }
      if (undoBox) { data.last = undoBox.last; var u = data.options.filter(function (x) { return x.date === undoBox.date; })[0]; if (u) { u.recorded = undoBox.recorded; u.fixed = undoBox.fixed; u.values = undoBox.values; if (undoBox.pvals) { u.pvals = undoBox.pvals; } if (!u.recorded && data.next !== u.date) { data.options = data.options.filter(function (x) { return x.date <= u.date; }); data.next = u.date; } } undoBox = null; if (q.indexOf('oldserver') < 0) { linkPrev(); } }
      return reply(read(null));
    }
    return reply({ ok: false, error: 'unknown_action' });
  };
  /* ?do=homeGo~t:안 넣었어요~k:1800만~nextBtn : 화면을 차례로 눌러 그 자리까지 가 줘요(미리보기에서 한 화면만 바로 보려고). 지어낸 값에만 */
  var steps = (/[?&]do=([^&]*)/.exec(q) || [])[1];
  if (steps) {
    var list = decodeURIComponent(steps).split('~'), tries = 0, vis = function (b) { return b && !b.disabled && b.offsetParent !== null; };
    var next = function () {
      var x = list[0]; if (!x) { if (document.activeElement && document.activeElement.blur) { document.activeElement.blur(); } return; }
      var all = [].slice.call(document.querySelectorAll('button')), b = x.indexOf('t:') === 0 ? all.filter(function (y) { return vis(y) && y.textContent.indexOf(x.slice(2)) >= 0; }).pop() : x.indexOf('k:') === 0 ? all.filter(function (y) { return vis(y) && y.closest('.kp') && y.textContent.trim() === x[2]; })[0] : x.indexOf('s:') === 0 ? [].slice.call(document.querySelectorAll(x.slice(2))).filter(vis)[0] : document.getElementById(x);
      if (vis(b)) { b.click(); tries = 0; if (x.indexOf('k:') === 0 && x.length > 3) { list[0] = 'k:' + x.slice(3); setTimeout(next, 60); return; } list.shift(); setTimeout(next, 700); return; }
      if (++tries < 40) { setTimeout(next, 150); } else { list.shift(); tries = 0; next(); }
    };
    setTimeout(next, 1500);
  }
})();
