/* 미리보기 전용 (preview.html에서만 불러요). 진짜 서버·구글을 부르지 않고 꾸민 값으로 화면만 보여 줘요.
   자산 이름과 금액은 모두 지어낸 예시예요. 실제 앱(index.html)은 이 파일을 불러오지 않아요. */
(function () {
  'use strict';
  var q = location.search;
  var w = /[?&]w=(\d{3})/.exec(q); /* 좁은 폰 흉내: ?w=360 이면 화면 폭을 360px로 */
  if (w) { document.documentElement.style.width = w[1] + 'px'; document.documentElement.style.outline = '1px dashed #999'; document.addEventListener('DOMContentLoaded', function () { [].forEach.call(document.querySelectorAll('.sheet'), function (el) { el.style.setProperty('right', 'auto', 'important'); el.style.setProperty('width', w[1] + 'px', 'important'); }); }); }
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
  var data = { assets: assets, last: { date: '2026-11-16', values: last, total: sum(last), net: sum(last), chg: 900000 }, next: '2026-12-16', options: opts, today: '2026-12-12', checks: [], config: { app: { number: 11, date: '2026-12-12' }, warn: { ratio: 2, minDiff: 100000, zeroFrom: 100000, perAsset: {} } } };
  /* 그래프용 지어낸 숫자 26줄 (실제 시트 값 아님) */
  function fakeTrend() {
    var d = [], tot = [], net = [], par = [], mon = [], cats = [['현금', []], ['투자', []], ['적금·청약', []], ['군 관련', []], ['연금', []], ['기타', []]];
    var t0 = Date.UTC(2024, 9, 1), prevNet = null;
    for (var i = 0; i < 26; i++) {
      var day = new Date(t0 + i * 30.5 * 86400000).toISOString().slice(0, 10);
      var early = i < 5;
      var c = [early ? null : 1500000 + ((i * 37) % 9) * 120000, early ? null : 6000000 + i * 380000 + Math.round(Math.sin(i) * 1400000), early ? null : 12000000 + i * 900000, early ? null : 4000000 + i * 320000, null, early ? 30000000 + i * 900000 : 0];
      var sum = c.reduce(function (s, v) { return s + (v || 0); }, 0);
      var n = Math.round(sum * (0.32 + i * 0.004));
      d.push(day); tot.push(sum); net.push(n); par.push(sum - n);
      mon.push(prevNet === null ? null : Math.round((n - prevNet) / 1.0)); prevNet = n;
      cats.forEach(function (k, j) { k[1].push(c[j]); });
    }
    return { dates: d, total: tot, net: net, parent: par, month: mon, cats: cats.filter(function (k) { return k[1].some(function (v) { return v; }); }).map(function (k) { return { name: q.indexOf('xss') >= 0 && k[0] === '현금' ? '<img src=x onerror=alert(1)>' : k[0], values: k[1] }; }) };
  }
  var realFetch = window.fetch.bind(window);
  window.fetch = function (url, o) {
    if (String(url).indexOf('script.google.com') < 0) { return realFetch(url, o); }
    var body = JSON.parse(o.body);
    var reply = function (x, ms) { return new Promise(function (r) { setTimeout(function () { r({ json: function () { return Promise.resolve(x); } }); }, ms || 300); }); };
    if (body.action === 'load') { return reply({ ok: true, data: data }); }
    if (body.action === 'trend') {
      if (q.indexOf('oldserver') >= 0) { return reply({ ok: false, error: 'unknown_action' }, 600); }
      if (q.indexOf('bad') >= 0) { return reply({ ok: true, data: { dates: ['2026-11-16'], total: ['1'], net: [1], parent: [1], month: [1], cats: [] } }, 600); }
      return reply({ ok: true, data: fakeTrend() }, 700);
    }
    if (body.action === 'save') {
      var v = assets.map(function (a) { return body.entry.values[a.name]; });
      return reply({ ok: true, data: { date: body.entry.date, sheetRow: 40, values: v, total: sum(v.map(function (x) { return x || 0; })), net: sum(v.map(function (x) { return x || 0; })), chg: sum(v.map(function (x) { return x || 0; })) - sum(last), mismatch: [], respRow: 40, stamp: Date.now() } });
    }
    if (body.action === 'undo') { return reply({ ok: true, data: data }); }
    return reply({ ok: false, error: 'unknown_action' });
  };
})();
