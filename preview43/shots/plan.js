(function () { var S = window.SC, o = ['#hFold', 900];
  [0, 1, 2, 3].forEach(function (p) {
    S['h' + p] = { q: 'plan=' + p, w0: 1900, st: o }; S['s' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: [] };
    S['f' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat(['#plH [data-r="fut"]', 700]) }; S['sf' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: ['#plS [data-r="fut"]', 700] }; S['a' + p] = { q: 'plan=' + p, w0: 1900, st: o.concat(['#plH [data-r="all"]', 700]) }; S['sa' + p] = { q: 'go=charts&plan=' + p, w0: 1700, st: ['#plS [data-r="all"]', 700] };
  });
  ['why', 'mix', 'goal'].forEach(function (k) { S['s2' + k] = { q: 'go=charts&plan=2', w0: 1700, st: ['.plF[data-k="' + k + '"] .plFh', 800] }; });
})();
