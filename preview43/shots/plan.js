(function () { var S = window.SC, o = ['#hFold', 900];
  [0, 1, 2, 3].forEach(function (p) {
    S['h' + p] = { q: 'plan=' + p, w0: 1900, st: o }; S['s' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: [] };
    S['f' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat(['#plH [data-r="fut"]', 700]) }; S['sf' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: ['#plS [data-r="fut"]', 700] }; S['a' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat(['#plH [data-r="all"]', 700]) }; S['sa' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: ['#plS [data-r="all"]', 700] };
  });
  ['why', 'mix', 'goal'].forEach(function (k) { S['s2' + k] = { q: 'go=charts&plan=2', w0: 1700, st: ['.plF[data-k="' + k + '"] .plFh', 800] }; });
})();
(function () { var S = window.SC, o = ['#hFold', 900]; /* 손가락: @선택자|x0|x1|y (0~1) */
  [1, 2, 3].forEach(function (p) { S['d' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat([p === 3 ? '@#plH .plG0|0.44|0.3|0.6' : '@#plH .plG0|0.4|0.72|0.6', 700]) }; S['t' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat(['@#plH .plG0|0.5|0.5|0.6', 700]) }; S['sd' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: [p === 1 ? '@.plYr.on .plYc|0.2|0.6|0.6' : p === 3 ? '@#plS .plG0|0.44|0.3|0.6' : '@#plS .plG0|0.4|0.72|0.6', 700] }; S['st' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: [p === 1 ? '@.plYr.on .plYc|0.2|0.2|0.6' : '@#plS .plG0|0.5|0.5|0.6', 700] }; });
})();
(function () { var S = window.SC, o = ['#hFold', 900]; [1, 2, 3].forEach(function (p) { [1, 2, 3].forEach(function (f) { S['w' + p + f] = { q: 'plan=' + p + '&few=' + f, w0: 1900, st: o }; S['sw' + p + f] = { q: 'go=charts&plan=' + p + '&few=' + f, w0: 1700, st: [] }; }); S['n' + p] = { q: 'go=charts&debt&plan=' + p, w0: 1700, st: ['#charts .nts button:nth-child(2)', 500, '#charts .cur', 500] }; S['v' + p] = { q: 'debt&plan=' + p, w0: 1900, st: o.concat(['#hTot', 700]) }; }); })();
