var SAVE = '.pair.nav .save';
var N = {
  ask: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="5"]', '[data-q="0"]', '[data-q="man"]', '#save', 500] }, memo: { st: ['#homeGo', 300, '#ledX', 200, '#memoRow', 500] }, targets: { q: 'go=charts', w0: 1600, st: ['#chartMore', 300, '"목표 비율"', 500] }, why: { q: 'go=charts', w0: 1600, st: ['#stS', 500] }, past: { w0: 2400, st: ['#dateBtn', 400, '#dateList .dc[[2]]', 900] }, pastin: { w0: 2400, st: ['#dateBtn', 400, '#dateList .dc[[2]]', 700, '#homeGo', 700] }, mgadd: { w0: 2800, st: ['#menuBtn', 300, '#mAssets', 500, '"자산 더하기"', 600] }, icon: { w0: 2800, st: ['#menuBtn', 300, '#mOrder', 500, '#ordList button', 600] },
  trend: { q: 'go=charts', w0: 1600, st: [] }, r3: { q: 'go=charts', w0: 1600, st: ['[data-r="36"]', 700] }, month: { q: 'go=charts', w0: 1600, st: ['[data-k="bar"]', 700] }, mixa: { q: 'go=charts', w0: 1600, st: ['#stTabs [data-v="mix"]', 500] }, mixc: { q: 'go=charts', w0: 1600, st: ['#stTabs [data-v="mix"]', 300, '#stBy', 400] }, coin: { q: 'go=charts', w0: 1600, st: ['[data-k="coin"]', 1200] }, cmp: { q: 'go=charts', w0: 1600, st: ['[data-r="fut"]', 900] }, sel: { q: 'go=charts', w0: 1600, st: ['!#plot|ArrowLeft|6', 500] },
  tot: { w0: 2000, st: ['.hT [data-t="tot"]', 700] }, sttot: { q: 'go=charts', w0: 1600, st: ['#heroBox [data-t="tot"]', 700] },
  pad: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="4"]', '[data-q="5"]', '[data-q="man"]', 200] }, plus: { st: ['#homeGo', 300, '[data-q="+"]', '[data-q="5"]', '[data-q="man"]', 200] }, jump: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="3"]', '[data-q="man"]', '#ledOk', 300] }, shut: { st: ['#homeGo', 300, '#ledX', 300] }, step: { st: ['#homeGo', 300, '.rv .rr[[1]]', 300, '#ledMore', 600] }, what: { q: '', w0: 1600, st: ['.rowB[[1]]', 700, '#whatK', 500] }, bug: { st: ['.rowB[[1]]', 700] }, done: { st: ['#homeGo', 300, '#save', 1800] }, stdate: { q: 'go=charts', w0: 1600, st: ['#whatK', 500] }
};
window.SC = {
  ask: {}, memo: {}, targets: {}, why: {}, past: {}, pastin: {}, mgadd: {}, icon: {},
  home: {}, homeopen: { st: ['#hFold', 700] }, homepast: { w0: 2400, st: ['#hFold', 900, '#dateBtn', 300, '#dateList .dc.done[[1]]', 900] },
  input: { st: ['#homeGo', 400] }, pad: { st: ['#homeGo', 300, '.rv .rr', 300] }, step: { st: ['#homeGo', 300, '"하나씩"', 400] },
  jump: { st: ['#homeGo', 300, '.rv .rr', 200, '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '.ledK button[[8]]', '#ledOk', 300, SAVE, 400] },
  fut: { w0: 2400, st: ['#hFold', 900, '!#hSp|ArrowRight|14', 1500] }, open: { w0: 2200, st: ['#hFold', 900] }, openp: { w0: 2200, st: ['#hFold', 900] }, done: { st: ['#homeGo', 300, SAVE, 1800] },
  trend: { st: ['"그래프"', 200, '#hV', 100], q: 'go=charts', w0: 1600 },
  month: { q: 'go=charts', w0: 1600, st: ['#seg button[[1]]', 700] }, mixc: { q: 'go=charts', w0: 1600, st: ['#seg button[[2]]', 700] }, mixa: { q: 'go=charts', w0: 1600, ls: { 'asset.mixBy': 'asset' }, st: ['#seg button[[2]]', 700] }, coin: { q: 'go=charts', w0: 1600, ls: { 'asset.mixBy': 'card' }, st: ['#seg button[[2]]', 900] }, cmp: { q: 'go=charts', w0: 1600, st: ['#seg button[[3]]', 700] },
  one: { st: ['.rowB[[1]]', 900] }, flat: { st: ['.rowB[[5]]', 900] }, more: { q: 'go=charts', w0: 1600, st: ['#chartMore', 500] }, what: { q: 'go=charts', w0: 1600, st: ['#whatK', 500] },
  menu: { w0: 2800, st: ['#menuBtn', 500] }, goal: { w0: 2800, st: ['#menuBtn', 300, '#mGoal', 500] }, assets: { w0: 2800, st: ['#menuBtn', 300, '#mAssets', 600] }, asset: { w0: 2800, st: ['#menuBtn', 300, '#mAssets', 500, '#mgBody button', 600] },
  days: { w0: 2800, st: ['#menuBtn', 300, '#mDays', 500] }, order: { w0: 2800, st: ['#menuBtn', 300, '#mOrder', 500] }, year: { w0: 2800, st: ['#menuBtn', 300, '#mYear', 700] }, memos: { w0: 2800, st: ['#menuBtn', 300, '#mMemos', 500] }, hist: { w0: 2800, st: ['#menuBtn', 300, '#mHist', 900] },
  set: { w0: 2800, st: ['#menuBtn', 300, '#mSet', 500] }, keep: { w0: 2800, st: ['#menuBtn', 300, '#mSet', 300, '#mBk', 500] }, dev: { w0: 2800, st: ['#menuBtn', 300, '#mSet', 300, '#mDev', 900] }, out: { w0: 2800, st: ['#menuBtn', 300, '#mSet', 300, '#mAway', 500] },
  dates: { w0: 2000, st: ['#dateBtn', 500] }, lock: { q: 'lock' }, login: { q: 'login', w0: 2000 }, norec: { q: 'norec' }, offline: { q: 'offline' }, nonet: { q: 'nonet', w0: 2500 },
  h14: { q: 'n=14' }, h14o: { q: 'n=14', w0: 2400, st: ['#hFold', 900] }, in14: { q: 'n=14', st: ['#homeGo', 500] }
};
Object.keys(N).forEach(function (k) { window.SC[k] = Object.assign({}, window.SC[k], { new: N[k] }); });

Object.assign(window.SC.input, { new: { st: ['#homeGo', 400] } });
window.SC.p1 = { old: { st: ['#homeGo', 300, '.rv .rr', 300] }, new: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="4"]', '[data-q="5"]', '[data-q="man"]', 200] } };
window.SC.tot = { old: { w0: 2000, st: [] }, new: { w0: 2000, st: ['.hT [data-t="tot"]', 700] } };
window.SC.pdate = { old: window.SC.dates, new: N.dates || { w0: 2000, st: ['#dateBtn', 500] } };
/* 화면 48: 전(47)과 후 */
(function () {
  var S = window.SC, O = Object.assign, all = ['home', 'open', 'input', 'trend', 'month', 'one', 'fut2', 'menu', 'set', 'more', 'coin', 'mixa', 'past', 'r3', 'h14', 'h14o', 'in14', 'jump', 'pad', 'memo', 'norec', 'login'];
  all.forEach(function (k) { var n = N[k]; if (n) { S[k] = { old: n, new: n }; } });
  S.home = { w0: 1800, st: [] }; S.open = { w0: 1900, st: ['#hFold', 900] }; S.input = { st: ['#homeGo', 400] };
  S.hnet = { w0: 1800, st: ['.hT [data-t="net"]', 700] }; S.hnet.old = { w0: 1800, st: [] };
  S.usd = { w0: 1800, new: { w0: 1800, st: ['#hCur', 900] }, old: { w0: 1800, st: ['#chartBtn', 700, '#chartMore', 400, '"달러로 보기"', 900, 'back', 700] } };
  S.usdo = { w0: 1900, st: ['#hFold', 900, '#hCur', 900] };
  S.own = { w0: 1900, st: ['#hFold', 900, '!#hSp .bndH[data-k="a"]|ArrowLeft|6', 300, '!#hSp .bndH[data-k="b"]|ArrowLeft|8', 900] }; S.own.old = { w0: 1900, st: ['#hFold', 900, '#hPer', 700] };
  S.o3 = { w0: 1900, st: ['#hFold', 900, '#hPer', 900] }; S.oall = { w0: 1900, st: ['#hFold', 900, '#hPer', 700, '#hPer', 900] };
  S.onet = { w0: 1900, st: ['#hFold', 900, '.hT [data-t="net"]', 900] }; S.opast = { w0: 1900, st: ['#hFold', 900, '!#hSp|ArrowLeft|4', 1200] }; S.ofut = { w0: 1900, st: ['#hFold', 900, '!#hSp|ArrowRight|5', 1200] };
  S.stown = { q: 'go=charts', w0: 1600, st: ['!#stBand .bndH[data-k="a"]|ArrowLeft|6', 300, '!#stBand .bndH[data-k="b"]|ArrowLeft|5', 900] }; S.stown.old = { q: 'go=charts', w0: 1600, st: ['[data-r="36"]', 700] };
  S.trend = { q: 'go=charts', w0: 1600, st: [] }; S.stfut = { q: 'go=charts', w0: 1600, st: ['[data-r="fut"]', 900] }; S.month = { q: 'go=charts', w0: 1600, st: ['[data-k="bar"]', 900] }; S.stusd = { q: 'go=charts', w0: 1600, st: ['#stCur', 900] };
  S.next = { st: ['#homeGo', 300, '#ledOk', 300, '#ledOk', 400] };
})();
