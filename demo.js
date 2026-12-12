/* 미리보기 전용 (preview.html에서만 불러요). 진짜 서버·구글을 부르지 않고 꾸민 값으로 화면만 보여 줘요.
   자산 이름과 금액은 모두 지어낸 예시예요. 실제 앱(index.html)은 이 파일을 불러오지 않아요. */
(function () {
  'use strict';
  var q = location.search;
  var w = /[?&]w=(\d{3})/.exec(q); /* 좁은 폰 흉내: ?w=360 이면 화면 폭을 360px로 */
  if (w) { document.documentElement.style.width = w[1] + 'px'; document.documentElement.style.outline = '1px dashed #999'; }
  var b64 = function (o) { return btoa(unescape(encodeURIComponent(JSON.stringify(o)))).replace(/\+/g, '-').replace(/\//g, '_'); };
  var token = 'demo.' + b64({ exp: Math.floor(Date.now() / 1000) + 3600, email: 'demo@example.com' }) + '.sig';
  window.google = { accounts: { id: {
    initialize: function (o) { this.cb = o.callback; },
    renderButton: function () {},
    prompt: function () { var cb = this.cb; if (q.indexOf('login') < 0) { setTimeout(function () { cb({ credential: token }); }, 50); } },
    disableAutoSelect: function () {}
  } } };
  var names = ['통장(+외화)', '코인', '공제회', '적금(8/15~)', '예금', '청약', '도약계좌'];
  var last = [3120000, 15420000, 8800000, 2400000, 950000, 4600000, 7300000];
  var monthly = [0, 0, 0, 300000, 0, 0, 700000];
  var assets = names.map(function (n, i) { return { name: n, ratio: 1, excl: 0, ratioDate: '', ratio2: 0, start: '2025-01-16', end: q.indexOf('ended') >= 0 && i === 4 ? '2026-11-30' : '', monthly: monthly[i] }; });
  var sum = function (a) { return a.reduce(function (s, v) { return s + v; }, 0); };
  var opts = [{ date: '2026-12-16', recorded: false, values: names.map(function () { return null; }), prevNet: sum(last) }];
  if (q.indexOf('many') >= 0) { opts.unshift({ date: '2026-11-16', recorded: true, values: last, prevNet: sum(last) - 900000 }); }
  var data = { assets: assets, last: { date: '2026-11-16', values: last, total: sum(last), net: sum(last), chg: 900000 }, next: '2026-12-16', options: opts, today: '2026-12-12', checks: [], config: { app: { number: 10, date: '2026-12-12' }, warn: { ratio: 2, minDiff: 100000, zeroFrom: 100000, perAsset: {} } } };
  function chart(kind, title) {
    var c = document.createElement('canvas'); c.width = 600; c.height = kind === 'pie' ? 420 : 371;
    var g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height);
    g.fillStyle = '#333'; g.font = 'bold 18px sans-serif'; g.fillText(title, 20, 32);
    var cols = ['#0f7b6c', '#3a6ea5', '#d08a2e', '#8a5cb8', '#c0504d', '#6b8e23'];
    if (kind === 'pie') { var a0 = 0; [30, 22, 18, 14, 10, 6].forEach(function (p, i) { g.beginPath(); g.moveTo(300, 230); g.fillStyle = cols[i]; g.arc(300, 230, 150, a0, a0 + p / 50 * Math.PI); g.fill(); a0 += p / 50 * Math.PI; }); g.fillStyle = '#fff'; g.beginPath(); g.arc(300, 230, 80, 0, 7); g.fill(); return c.toDataURL('image/png'); }
    g.strokeStyle = '#ddd'; for (var y = 80; y <= 330; y += 50) { g.beginPath(); g.moveTo(50, y); g.lineTo(580, y); g.stroke(); }
    for (var s = 0; s < (kind === 'bar' ? 1 : 3); s++) {
      g.strokeStyle = g.fillStyle = cols[s]; g.lineWidth = 3; g.beginPath();
      for (var i = 0; i < 12; i++) { var x = 60 + i * 45, v = 300 - s * 40 - i * 15 - Math.sin(i + s) * 20; if (kind === 'bar') { g.fillRect(x, Math.min(v, 250), 28, Math.abs(250 - v)); } else { if (i) { g.lineTo(x, v); } else { g.moveTo(x, v); } } }
      if (kind !== 'bar') { g.stroke(); }
    }
    return c.toDataURL('image/png');
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (url, o) {
    if (String(url).indexOf('script.google.com') < 0) { return realFetch(url, o); }
    var body = JSON.parse(o.body);
    var reply = function (x, ms) { return new Promise(function (r) { setTimeout(function () { r({ json: function () { return Promise.resolve(x); } }); }, ms || 300); }); };
    if (body.action === 'load') { return reply({ ok: true, data: data }); }
    if (body.action === 'charts') {
      if (q.indexOf('nocharts') >= 0) { return reply({ ok: false, error: 'sheet', message: '시트에 보여 줄 도표가 없어요.' }, 600); }
      return reply({ ok: true, data: { charts: [{ title: '총합 · 순자산 · 부모님 몫 추이', img: chart('line', '총합 · 순자산 추이 (예시)') }, { title: '자산 구성 (분류별)', img: chart('line', '자산 구성 (예시)') }, { title: '월환산 순자산 변화', img: chart('bar', '월 변화 (예시)') }, { title: '현재 구성', img: chart('pie', '현재 구성 (예시)') }, { title: '<img src=x onerror=alert(1)>', img: 'javascript:alert(1)' }], total: 5 } }, 900);
    }
    if (body.action === 'save') {
      var v = assets.map(function (a) { return body.entry.values[a.name]; });
      return reply({ ok: true, data: { date: body.entry.date, sheetRow: 40, values: v, total: sum(v.map(function (x) { return x || 0; })), net: sum(v.map(function (x) { return x || 0; })), chg: sum(v.map(function (x) { return x || 0; })) - sum(last), mismatch: [], respRow: 40, stamp: Date.now() } });
    }
    if (body.action === 'undo') { return reply({ ok: true, data: data }); }
    return reply({ ok: false, error: 'unknown_action' });
  };
})();
