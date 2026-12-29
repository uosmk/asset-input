/* 화면 49 시험: 고르는 안 세 가지가 열리고, 합이 맞고, 오류가 없는지 */
'use strict';
const boot = require('./boot.js'); let ok = 0, bad = 0; const is = (c, m) => { if (c) { ok++; } else { bad++; console.log('실패', m); } };
const n = t => { if (t === '그대로') { return 0; } const m = /([+−]?)([\d,]+)(만)?/.exec(t); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) * (m[3] ? 1e4 : 1) : NaN; };
(async () => {
  for (const x of ['', '&n=14', '&debt', '&dec', '&skip', '&missing', '&long', '&n=1', '&few=1', '&few=2', '&few=3']) { for (const p of [0, 1, 2, 3]) {
    const a = await boot('plan=' + p + x, { tot: true }), { $, w } = a, d = w.document, why = 'p' + p + x; const q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)];
    if (p) {
      is(q('#plH svg'), why + ' 홈 그림'); for (const r of ['36', 'all', 'fut', '12']) { const b = q('#plH [data-r="' + r + '"]'); b.click(); await a.wait(20); is(b.getAttribute('aria-pressed') === 'true', why + ' 기간 ' + r); is(/[\d그첫]/.test($('hWhy').textContent), why + ' 말 ' + $('hWhy').textContent); }
      is(!/NaN|undefined|Infinity/.test(q('#plH').innerHTML), why + ' 홈 NaN');
    }
    $('chartBtn').click(); await a.wait(60); is(a.open('charts'), why + ' 통계 열림');
    if (p) {
      is(q('#plS') && q('#plS').children.length, why + ' 통계 그림'); is(!/NaN|undefined|Infinity/.test(q('#plS').innerHTML + $('hV').textContent + $('hS').textContent), why + ' 통계 NaN'); const big = n($('hV').textContent);
      if (p !== 1) { for (const r of ['36', 'all', 'fut', '12']) { q('#plS [data-r="' + r + '"]').click(); await a.wait(20); is(!/NaN|undefined/.test(q('#plS').innerHTML), why + ' 통계 ' + r); } }
      const K = qa('#plS .plLg')[0]; if (K) { const v = [...K.querySelectorAll('b')].map(b => n(b.textContent)); is(Math.abs(v[0] + v[1] - big) <= 1.1e4, why + ' 넣은 돈 + 번 돈 = 바뀐 돈 ' + v + ' ' + big); }
      if (p === 2) { for (const k of ['why', 'mix', 'goal']) { const h = q('.plF[data-k="' + k + '"] .plFh'); h.click(); await a.wait(20); is(h.getAttribute('aria-expanded') === 'true' && !/NaN|undefined/.test(q('#plS').innerHTML), why + ' ' + k); } w.history.back(); await a.wait(80); is(a.open('charts') && $('plS').dataset.o === '', why + ' 뒤로 = 접기'); }
      if (p === 1) { const y = qa('.plYn')[0]; if (y) { y.click(); await a.wait(20); is(/년/.test($('hS').textContent), why + ' 해'); } }
      $('hideBtn2').click(); await a.wait(20); is(!/\d{3},\d{3}|\d만/.test($('charts').querySelector('#plS').textContent + $('hV').textContent), why + ' 가리기 ' + ($('plS').textContent.match(/.{8}\d만/) || '')); $('hideBtn2').click();
      const row = q('.plA1:not(.rest), button.plSt'); if (row) { row.click(); await a.wait(40); is($('charts').dataset.pl === '', why + ' 자산 하나로'); }
    }
    if (p && x === '&few=2') { is(!/1년 동안/.test($('hWhy').textContent), why + ' 두 번뿐인데 1년 동안'); }
    is(!a.errs.length, why + ' 오류 ' + a.errs.slice(0, 2)); a.close();
  } }
  console.log('안 시험: 통과 ' + ok + ' · 실패 ' + bad); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('멈춤', e.stack); process.exit(1); });
