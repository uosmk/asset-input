/* 로그아웃 시험: 로그아웃하거나 로그인이 끊기면 금액이 화면 어디에도(가려진 창, 읽어 주는 이름까지) 안 남는지. 돌리기: node tests/node/away.test.js */
'use strict';
const boot = require('./boot.js'); let bad = 0; const eq = (n, g, e) => { const ok = JSON.stringify(g) === JSON.stringify(e); if (!ok) { bad++; } console.log((ok ? '통과 | ' : '실패 | ') + n + (ok ? '' : ' → ' + JSON.stringify(g).slice(0, 700))); };
const MONEY = /\d{1,3}(,\d{3})+|\d[\d.]*\s*(만|억)(?! 원\))|\d{6,}/;
const left = (app, seen) => { /* seen: 눈에 보이는 것만 */
  const out = [], hidden = n => { for (let e = n; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden || e.classList.contains('hide')) { return true; } } return false; };
  const walk = n => { if (n.nodeType === 3) { if (MONEY.test(n.data)) { out.push([n.parentElement.id || n.parentElement.className, n.data]); } return; } if (n.nodeType !== 1 || /^(SCRIPT|STYLE|NOSCRIPT)$/.test(n.tagName)) { return; } if (seen && hidden(n)) { return; }
    ['aria-label', 'aria-valuetext', 'aria-valuenow', 'title', 'data-s'].forEach(a => { const v = n.getAttribute(a); if (v && MONEY.test(v)) { out.push([n.id || n.className, a, v]); } }); if (/^(INPUT|TEXTAREA)$/.test(n.tagName) && MONEY.test(n.value)) { out.push([n.id, 'value', n.value]); } n.childNodes.forEach(walk); };
  walk(app.w.document.body); return out;
};
const tour = async a => { /* 금액이 나오는 창을 두루 열었다 닫기 */
  a.tap('#hWhy'); await a.wait(400); a.tap('#chartClose'); await a.wait(350);
  for (const id of ['mGoal', 'mAssets', 'mYear', 'mDays']) { a.tap('#menuBtn'); a.tap('#' + id); await a.wait(350); const x = { mGoal: '#goalNo', mAssets: '#mgClose', mYear: '#popClose', mDays: '#popClose' }[id]; a.tap(x); await a.wait(350); }
};
const out = async a => { a.tap('#menuBtn'); a.tap('#mSet'); a.tap('#mAway'); a.tap('#mOut'); if (!a.open('auth')) { a.tap('#mOut'); } await a.wait(700); };
(async () => {
  const a = await boot(''); eq('로그아웃 전에는 금액이 보임(시험이 눈을 뜨고 있음)', left(a, true).length > 5, true); const was = { }; a.tap('#hWhy'); await a.wait(400); was.chart = a.text('#charts'); a.tap('#chartClose'); await a.wait(350); await tour(a); await out(a);
  eq('로그아웃하면 보이는 금액 없음', left(a, true), []); eq('로그아웃하면 가려진 곳에도 금액 없음', left(a, false), []);
  eq('오류 없음', a.errs, []); a.w.google.accounts.id.prompt(); /* 로그인 버튼을 누른 셈 */ await a.until(() => a.$('homeGo') && !a.$('homeGo').disabled, '다시 로그인'); await a.wait(700);
  eq('다시 로그인하면 큰 숫자와 그래프가 돌아옴', [MONEY.test(a.text('#hNv')), a.$('hTop').hidden, a.$('hSp').childNodes.length > 0, MONEY.test(a.text('#hWhy'))], [true, false, true, true]); a.tap('#hWhy'); await a.wait(400); const shape = t => t.replace(/[\d,.]+/g, '0'); eq('통계 화면도 그대로(시세는 흔들려서 숫자 빼고)', shape(a.text('#charts')).replace(/\s+/g, ''), shape(was.chart).replace(/\s+/g, '')); eq('오류 없음', a.errs, []); a.close();

  const b = await boot(''); b.tap('#hFold'); await b.wait(700); eq('그래프를 편 채', left(b, true).length > 0, true); await out(b); eq('그래프를 편 채 로그아웃해도 금액 없음', left(b, false), []); b.close();
  for (const how of ['열 때', '보고 있을 때']) { /* 다른 폰의 기기 목록에서 이 기기를 로그아웃시킨 경우 */
    const k = await boot(''); await k.wait(300); const st = {}, ls = k.w.localStorage; for (let i = 0; i < ls.length; i++) { st['pv43:' + ls.key(i)] = ls.getItem(ls.key(i)); }
    if (how === '열 때') { const idb = k.w.indexedDB; k.close(); st['pv43:demo.server'] = '{}'; const c = await boot('', { raw: true, store: st, idb }); await c.until(() => c.open('auth'), '로그인 창'); await c.wait(500); eq(how + ' 끊기면 금액 없음', left(c, true), []); eq('오류 없음', c.errs, []); c.close(); continue; }
    k.w.localStorage.setItem('demo.server', '{}'); k.w.eval('var __n = Date.now; Date.now = function () { return __n() + 660000; };'); k.w.document.dispatchEvent(new k.w.Event('visibilitychange')); await k.until(() => k.open('auth'), '로그인 창').catch(e => eq(e.message, 0, 1)); await k.wait(500); eq(how + ' 끊기면 금액 없음', left(k, true), []); eq('오류 없음', k.errs, []); k.close();
  }
  console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})();
