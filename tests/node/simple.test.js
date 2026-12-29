/* 화면 49 시험: 단순한 홈 그래프와 통계. 합이 맞는지, 뺀 것이 ⋯에 있는지, 뒤로 가기와 오류 */
'use strict';
const boot = require('./boot.js'); let ok = 0, bad = 0; const is = (c, m) => { if (c) { ok++; } else { bad++; console.log('실패', m); } };
const n = t => { if (/그대로/.test(t)) { return 0; } const m = /([+−]?)([\d,]+)(만)?/.exec(t); return m ? (m[1] === '−' ? -1 : 1) * Number(m[2].replace(/,/g, '')) * (m[3] ? 1e4 : 1) : NaN; }, BADT = /NaN|undefined|Infinity|null/;
(async () => {
  for (const x of ['', '&n=14', '&debt', '&dec', '&skip', '&missing', '&long', '&n=1', '&few=1', '&few=2', '&few=3']) {
    const a = await boot('plan=1' + x, { tot: true }), { $, w } = a, d = w.document, why = '[' + x + ']', q = s => d.querySelector(s), qa = s => [...d.querySelectorAll(s)], key = (e, k) => e.dispatchEvent(new w.KeyboardEvent('keydown', { key: k, bubbles: true, cancelable: true }));
    is(q('#plH svg'), why + ' 홈 그림'); is(qa('#plH .plL').length <= 1 && !q('#plH .plA'), why + ' 선 하나');
    for (const r of ['36', 'all', 'own', '12']) { const b = q('#plH [data-r="' + r + '"]'); b.click(); await a.wait(20); is((b.hidden ? q('#plH [data-r="all"]') : b).getAttribute('aria-pressed') === 'true', why + ' 기간 ' + r); is(!BADT.test(q('#plH').innerHTML + $('hWhy').textContent) && $('hWhy').textContent, why + ' 홈 ' + r + ' ' + $('hWhy').textContent); }
    const big = $('hNv').textContent, tt = $('title').textContent, g = q('#plH .plG0'); if (qa('#plH .plL').length) { key(g, 'ArrowLeft'); await a.wait(10); is(x === '&skip' || $('title').textContent !== tt, why + ' 손 대면 날짜'); is(/부터/.test($('hWhy').textContent), why + ' 언제부터 ' + $('hWhy').textContent); is($('hNow').hidden, why + ' 단추가 늘지 않음'); key(g, 'End'); await a.wait(10); is($('hNv').textContent === big && $('title').textContent === tt, why + ' 떼면 제자리 ' + $('title').textContent); }
    $('hNb').click(); await a.wait(20); $('hNb').click(); await a.wait(20); is($('hNv').textContent === big, why + ' 큰 숫자 두 번 누르면 그대로');
    $('chartBtn').click(); await a.wait(60); is(a.open('charts') && q('#plS svg'), why + ' 통계');
    for (const r of ['36', 'all', 'own', '12']) {
      q('#plS [data-r="' + r + '"]').click(); await a.wait(20); is(!BADT.test($('plS').innerHTML + $('hV').textContent + $('hS').textContent), why + ' 통계 ' + r);
      const s = qa('#plS .plA1 .am').map(b => b.textContent === '0' ? 0 : n(b.textContent)), t = n($('hS').textContent); if (s.length && !isNaN(t) && /[+−그]/.test($('hS').textContent)) { is(Math.abs(s.reduce((p, c) => p + c, 0) - t) <= 5e3 * (s.length + 1), why + ' ' + r + ' 줄의 합 = 바뀐 돈 ' + s.reduce((p, c) => p + c, 0) + ' ' + t); }
    }
    const gs = q('#plS .plG0'); if (q('#plS .plL')) { key(gs, 'ArrowLeft'); await a.wait(10); is($('whatT').textContent !== '통계', why + ' 통계 날짜'); key(gs, 'End'); await a.wait(10); is($('whatT').textContent === '통계', why + ' 통계 제자리'); }
    $('hideBtn2').click(); await a.wait(20); is(!/\d{3},\d{3}|\d만/.test($('plS').textContent + $('hV').textContent + $('hS').textContent), why + ' 가리기'); $('hideBtn2').click(); await a.wait(20);
    for (const t of ['비중', '넣은 돈과 번 돈', '달마다 바뀐 돈', '앞날과 목표']) {
      $('chartMore').click(); await a.wait(20); const b = qa('#popBody .mi').find(z => z.textContent === t); is(b, why + ' ⋯ ' + t); if (!b) { continue; } b.click(); await a.wait(60);
      if (t === '앞날과 목표') { is($('charts').classList.contains('plF') && $('charts').dataset.pl === '', why + ' 앞날'); $('chartClose').click(); await a.wait(40); is(a.open('charts') && $('charts').dataset.pl === '1', why + ' 앞날에서 뒤로'); }
      else { is(a.open('pop') && $('popT').textContent === t && $('popBody').textContent && !BADT.test($('popBody').innerHTML), why + ' 창 ' + t); if (t === '비중') { const by = q('#popBtns button'); by.click(); await a.wait(10); is(!BADT.test($('popBody').innerHTML) && $('popBody').textContent, why + ' 분류별'); by.click(); } $('popClose').click(); await a.wait(20); }
    }
    const row = q('#plS button.plA1:not(.rest)'); if (row) { row.click(); await a.wait(40); is($('charts').dataset.a === 'on' && q('#plS svg') && !BADT.test($('plS').innerHTML), why + ' 자산 하나'); q('#plS [data-r="all"]').click(); await a.wait(20); $('chartMore').click(); await a.wait(20); const f = qa('#popBody .mi').find(z => z.textContent === '자세히'); f.click(); await a.wait(20); is(a.open('pop') && !BADT.test($('popBody').innerHTML), why + ' 자세히'); $('popClose').click(); await a.wait(20); $('chartClose').click(); await a.wait(40); is(a.open('charts') && $('charts').dataset.a === '', why + ' 자산에서 뒤로'); }
    $('chartClose').click(); await a.wait(40); is(!a.open('charts'), why + ' 통계 닫기');
    if (x === '&few=2') { is(!/1년 동안/.test($('hWhy').textContent), why + ' 두 번뿐인데 1년 동안'); }
    is(!a.errs.length, why + ' 오류 ' + a.errs.slice(0, 2)); a.close();
  }
  console.log('단순한 화면: 통과 ' + ok + ' · 실패 ' + bad); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('멈춤', e.stack); process.exit(1); });
