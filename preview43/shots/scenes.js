var SAVE = '.pair.nav .save';
var N = {
  trend: { q: 'go=charts', w0: 1600, st: [] }, r3: { q: 'go=charts', w0: 1600, st: ['[data-r="36"]', 700] }, month: { q: 'go=charts', w0: 1600, st: ['[data-k="bar"]', 700] }, mixa: { q: 'go=charts', w0: 1600, st: ['#stTabs [data-v="mix"]', 500] }, mixc: { q: 'go=charts', w0: 1600, st: ['#stTabs [data-v="mix"]', 300, '#stBy', 400] }, coin: { q: 'go=charts', w0: 1600, st: ['[data-k="coin"]', 1200] }, cmp: { q: 'go=charts', w0: 1600, st: ['[data-r="fut"]', 900] }, sel: { q: 'go=charts', w0: 1600, st: ['!#plot|ArrowLeft|6', 500] },
  tot: { w0: 2000, st: ['.hT [data-t="tot"]', 700] }, sttot: { q: 'go=charts', w0: 1600, st: ['#heroBox [data-t="tot"]', 700] },
  pad: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="4"]', '[data-q="5"]', '[data-q="man"]', 200] }, plus: { st: ['#homeGo', 300, '[data-q="+"]', '[data-q="5"]', '[data-q="man"]', 200] }, jump: { st: ['#homeGo', 300, '[data-q="3"]', '[data-q="3"]', '[data-q="man"]', '#ledOk', 300] }, shut: { st: ['#homeGo', 300, '#ledX', 300] }, step: { st: ['#homeGo', 300, '.rv .rr[[1]]', 300, '#ledMore', 600] }, what: { q: '', w0: 1600, st: ['.rowB[[1]]', 700, '#whatK', 500] }, bug: { st: ['.rowB[[1]]', 700] }, done: { st: ['#homeGo', 300, '#save', 1800] }, stdate: { q: 'go=charts', w0: 1600, st: ['#whatK', 500] }
};
window.SC = {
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
  dates: { st: ['#dateBtn', 500] }, lock: { q: 'lock' }, login: { q: 'login', w0: 2000 }, norec: { q: 'norec' }, offline: { q: 'offline' }, nonet: { q: 'nonet', w0: 2500 },
  h14: { q: 'n=14' }, h14o: { q: 'n=14', w0: 2400, st: ['#hFold', 900] }, in14: { q: 'n=14', st: ['#homeGo', 500] }
};
Object.keys(N).forEach(function (k) { window.SC[k] = Object.assign({}, window.SC[k], { new: N[k] }); });
