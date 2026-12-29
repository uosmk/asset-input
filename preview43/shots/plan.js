(function () { var S = window.SC, o = ['#hFold', 900], H = '#plH .plG0', G = '#plS .plG0';
  var add = function (n, q, st, home) { S[n] = { q: q, w0: home ? 1900 : 1700, st: (home ? o : []).concat(st) }; };
  add('h0', 'plan=0', [], 1); add('s0', 'go=charts&plan=0', []);
  add('hf', '', []); add('h', '', [], 1); add('ha', '', ['#plH [data-r="all"]', 700], 1); add('h3', '', ['#plH [data-r="36"]', 700], 1); add('ho', '', ['#plH [data-r="own"]', 700], 1); add('ht', '', ['@' + H + '|0.4|0.62|0.6|1', 200], 1); add('hd', '', ['#plH [data-r="own"]', 500, '@' + H + '|0.62|0.4|0.5', 500], 1); add('hn', '', ['#hNb', 700], 1);
  add('s', 'go=charts', []); add('sa', 'go=charts', ['#plS [data-r="all"]', 700]); add('s3', 'go=charts', ['#plS [data-r="36"]', 700]); add('so', 'go=charts', ['#plS [data-r="own"]', 700]); add('st', 'go=charts', ['@' + G + '|0.4|0.62|0.6|1', 200]); add('sd', 'go=charts', ['#plS [data-r="own"]', 500, '@' + G + '|0.62|0.4|0.5', 500]); add('sn', 'go=charts', ['#hV', 700]);
  add('x', 'go=charts', ['.plA1', 900]); add('xt', 'go=charts', ['.plA1', 900, '@' + G + '|0.4|0.62|0.6|1', 200]);
  add('m', 'go=charts', ['#chartMore', 700]); ['비중', '넣은', '달마다', '앞날'].forEach(function (t, i) { add('m' + (i + 1), 'go=charts', ['#chartMore', 700, '#popBody .mi:nth-child(' + (i + 1) + ')', 1000]); }); add('mc', 'go=charts', ['#chartMore', 700, '#popBody .mi:nth-child(1)', 700, '#popBtns button', 400]); add('xf', 'go=charts', ['.plA1', 900, '#chartMore', 700, '#popBody .mi:nth-child(1)', 700]);
  [1, 2, 3].forEach(function (f) { add('w' + f, 'few=' + f, [], 1); add('sw' + f, 'go=charts&few=' + f, []); });
})();
