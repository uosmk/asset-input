/* 여는 길 시험: 구글 로그인 코드를 언제 받는지, 끊기거나 로그아웃했을 때. 돌리기: node tests/node/open.test.js */
'use strict';
const boot = require('./boot.js'); let bad = 0; const eq = (n, g, e) => { const ok = JSON.stringify(g) === JSON.stringify(e); if (!ok) { bad++; } console.log((ok ? '통과 | ' : '실패 | ') + n + (ok ? '' : ' → ' + JSON.stringify(g))); };
const noG = w => { w.__g = w.google; w.google = undefined; const ap = w.document.head.appendChild.bind(w.document.head); w.__tags = []; w.document.head.appendChild = e => { if (e.tagName === 'SCRIPT') { w.__tags.push(e); return e; } return ap(e); }; };
(async () => {
  const a = await boot('', { raw: true, before: noG }); await a.wait(100); eq('처음 쓰는 폰: 로그인 코드를 받음', a.w.__tags.map(t => t.src), ['https://accounts.google.com/gsi/client']);
  a.w.__tags[0].onerror(); eq('못 받으면 알림', /연결하지 못했어요/.test(a.text('#authP')), true); await a.wait(5200); eq('5초 뒤 다시 받음', a.w.__tags.length, 2);
  a.w.google = a.w.__g; a.w.__tags[1].onload(); await a.until(() => a.$('homeGo') && !a.$('homeGo').disabled, '홈'); eq('받으면 로그인되고 홈', !!a.$('homeGo'), true); await a.wait(500);
  const store = {}, ls = a.w.localStorage; for (let i = 0; i < ls.length; i++) { store['pv43:' + ls.key(i)] = ls.getItem(ls.key(i)); } const idb = a.w.indexedDB; eq('오류 없음', a.errs, []); a.close();
  const b = await boot('', { store, idb, before: noG }); eq('로그인이 유지된 폰: 구글 코드를 받지 않고 바로 홈', b.w.__tags.length, 0);
  let off = 0; b.w.__g.accounts.id.disableAutoSelect = () => { off++; }; let auto = null; const init = b.w.__g.accounts.id.initialize; b.w.__g.accounts.id.initialize = function (o) { auto = o.auto_select; init.call(this, o); };
  b.tap('#menuBtn'); b.tap('#mSet'); b.tap('#mAway'); b.tap('#mOut'); if (!b.open('auth')) { b.tap('#mOut'); } await b.wait(100); eq('로그아웃하면 로그인 버튼을 위해 받음', b.w.__tags.length, 1); b.w.google = b.w.__g; b.w.__tags[0].onload(); await b.wait(400); eq('저절로 다시 들어가지 않음', [auto, off, b.open('auth'), !!b.$('homeGo')], [false, 1, true, false]); eq('오류 없음', b.errs, []);
  const out = {}, ls2 = b.w.localStorage; for (let i = 0; i < ls2.length; i++) { const k = ls2.key(i); out['pv43:' + k] = ls2.getItem(k); } const idb2 = b.w.indexedDB; b.close();
  const c = await boot('', { raw: true, store: out, idb: idb2, before: noG }); await c.wait(100); let asked = 0; c.w.__g.accounts.id.prompt = () => { asked++; }; c.w.google = c.w.__g; c.w.__tags[0].onload(); await c.wait(400);
  eq('로그아웃하고 앱을 다시 열면 로그인 버튼이 보임(저절로 들어가지는 않음)', [c.open('auth'), asked, !!c.$('homeGo'), c.open('rows')], [true, 0, false, false]); eq('오류 없음', c.errs, []); c.close();
  console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})();
