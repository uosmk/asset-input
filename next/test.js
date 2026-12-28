/* 다음 버전 미리보기 시험(브라우저 없이): NODE_PATH=... node next/test.js  — 하는 일만 봐요. 모양·움직임은 눈으로 */
'use strict';
const path = require('path'); process.env.PV = path.join(__dirname, '../preview43');
const boot = require('../tests/node/boot.js'); let pass = 0, fail = 0;
const ok = (n, c, more) => { c ? pass++ : fail++; if (!c || process.env.V) { console.log((c ? '통과 | ' : '실패 | ') + n + (c ? '' : ' → ' + JSON.stringify(more))); } };
const only = process.argv[2] || '', list = [], test = (n, f) => { if (n.includes(only)) { list.push([n, f]); } };
const size = w => { ['clientWidth', 'offsetWidth'].forEach(k => Object.defineProperty(w.HTMLElement.prototype, k, { configurable: true, get() { return 328; } })); ['clientHeight', 'offsetHeight'].forEach(k => Object.defineProperty(w.HTMLElement.prototype, k, { configurable: true, get() { return 300; } })); };
const home = async (q, o) => boot('fixp&' + (q || ''), Object.assign({ before: size }, o));
const live = a => a.until(() => /시세로/.test(a.text('#dday')), '오늘');
const charts = async a => { a.tap('#chartBtn'); await a.until(() => a.w.document.querySelector('#plot svg'), '그래프'); };

test('홈: 시세가 오면 오늘 장으로, ‹는 12/16 기록 그대로', async () => {
  const a = await home(); await live(a); ok('제목', /1월 1일/.test(a.text('#title')), a.text('#title'));
  const row = () => a.by('.dn:not(.away) .rowB', '비트코인').textContent; ok('비트코인 = 수량×시세', row().includes('16,401,000') && row().includes('+48만'), row());
  ok('다른 자산은 조용히', a.by('.dn .rowB', '통장').textContent === '통장(+외화)3,120,000', a.by('.dn .rowB', '통장').textContent); ok('다음 버튼은 끝', a.$('homeNew').disabled, 0);
  a.tap('#homeOld'); await a.wait(50); ok('지난 기록', /12월 16일/.test(a.text('#title')) && row().includes('15,920,000'), [a.text('#title'), row()]); a.tap('#homeNew'); await a.wait(50); ok('다시 오늘', /1월 1일/.test(a.text('#title')), a.text('#title'));
  ok('서버에 쓴 것 없음', !a.calls.some(c => /save|goal|notes|targets|asset/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('홈: 시세를 못 받거나 수량이 없으면 지금 앱과 같음', async () => {
  for (const [q, o] of [['pricefail', {}], ['', { before: w => { size(w); w.__pvQty = 0; } }]]) { const a = await home(q, o); if (o.before) { a.w.__pvQty = 0; } await a.wait(900); ok(q + ' 기록 그대로', /12월 16일/.test(a.text('#title')), a.text('#title')); ok('조용함', a.text('#msg') === '', a.text('#msg')); ok('오류 없음', !a.errs.length, a.errs); a.close(); }
});
test('시간 여행: ›로 앞날, ‹로 돌아오기, 합과 깃발', async () => {
  const a = await home(); await live(a); await charts(a); const h = () => a.text('#hL') + '|' + a.text('#hV') + '|' + a.text('#hS');
  ok('처음은 지금 그대로', /26년 12월 16일/.test(h()), h()); ok('앞날 점선', !!a.w.document.querySelector('.stub'), 0); ok('두 줄은 아직 없음', !a.$('futC'), 0);
  a.tap('#stepNext'); await a.wait(60); ok('2월 1일 예상', /27년 2월 1일 예상/.test(h()), h()); ok('순자산 = 오늘 + 100만', /35,600,000/.test(h()), h()); ok('범위', /~.*사이/.test(h()), h()); ok('두 줄 나옴', a.$('futC') && !a.$('futC').hidden, 0);
  ok('깃발', ['전역', '복학', '적금 만기'].every(t => a.text('#plot').includes(t)), a.text('#plot')); const g0 = a.text('.goalT'); ok('목표 때', /목표 5,000만 · \d+년 \d+월쯤/.test(g0), g0);
  a.tap('#stepNext'); await a.wait(30); ok('만기 깃발 짚음', /2월 10일/.test(h()) && /적금/.test(h()), h());
  const tk = () => [...a.w.document.querySelectorAll('#plot text')].map(t => t.textContent + '@' + t.getAttribute('y')).filter(t => /^[\d,]+만?@/.test(t) && !/^20\d\d/.test(t)).join(' '), k0 = tk(), tb0 = a.text('#tbl');
  a.set('#futM', 50); await a.wait(30); const g1 = a.text('.goalT'); ok('미는 동안 눈금 그대로', tk() === k0 && /만@/.test(k0), [k0, tk()]); a.$('futM').dispatchEvent(new a.w.Event('change', { bubbles: true })); await a.wait(20); ok('읽어 주는 표도 새 값', !!tb0 && a.text('#tbl') !== tb0, tb0.slice(0, 40)); ok('넣는 돈 줄이면 목표가 뒤로', g1 !== g0 && Number(/(\d+)년/.exec(g1)[1]) > Number(/(\d+)년/.exec(g0)[1]), [g0, g1]);
  a.set('#futM', 0); a.set('#futB', -50); await a.wait(30); ok('안 닿음', /안 닿아요/.test(a.text('.goalT')), a.text('.goalT')); a.set('#futM', 100); a.set('#futB', 0); await a.wait(30); ok('되돌리면 처음과 같음', a.text('.goalT') === g0, a.text('.goalT'));
  for (let i = 0; i < 3; i++) { a.tap('#stepPrev'); await a.wait(20); } await a.wait(60); ok('돌아옴', /26년 12월 16일/.test(h()) && a.$('futC').hidden && !!a.w.document.querySelector('.stub'), h());
  ok('쓴 것 없음', !a.calls.some(c => /save|goal|notes/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('시간 여행: 다른 탭·자산·분석·닫기에서 깨끗이 꺼짐', async () => {
  const a = await home(); await live(a); await charts(a);
  for (const go of [() => a.tap('[data-v="month"]'), () => a.tap('#plcCmp'), () => { a.tap('#chartClose'); a.tap('#chartBtn'); }]) { a.tap('#stepNext'); await a.wait(50); ok('앞날', !a.$('futC').hidden, 0); go(); await a.wait(80); ok('꺼짐', a.$('futC').hidden, 0); if (a.w.document.querySelector('#plcCmp[aria-pressed="true"]')) { a.tap('#plcSeen'); } a.tap('[data-v="trend"]'); await a.wait(50); }
  for (const r of ['1', '3', 'all']) { a.tap('#stepNext'); await a.wait(40); a.tap('[data-r="' + r + '"]'); await a.wait(40); ok('기간 ' + r, /예상까지/.test(a.w.document.querySelector('#plot svg').getAttribute('aria-label')), 0); a.tap('#chartClose'); a.tap('#chartBtn'); await a.wait(40); }
  ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('동전: 자산 수만큼, 누르면 그 자산', async () => {
  const a = await home(); await live(a); await charts(a); a.tap('[data-v="mix"]'); await a.wait(50); a.tap(a.by('.kb', '동전')); await a.wait(80); const c = () => [...a.w.document.querySelectorAll('.coin')]; ok('일곱 개', c().length === 7, c().length);
  const w = n => parseFloat(c().find(x => x.getAttribute('aria-label').startsWith(n)).style.width), b1 = w('비트코인'); ok('비트코인이 가장 큼', b1 === Math.max(...c().map(x => parseFloat(x.style.width))), b1); ok('누르는 크기 48 이상', c().every(x => parseFloat(x.style.width) >= 48), 0); ok('사진 저장 버튼 그대로', !!a.$('cardSave'), 0);
  for (let i = 0; i < 8; i++) { a.tap('#stepPrev'); await a.wait(20); } ok('지난 날은 도약계좌가 작음', w('도약') < 100 && c().length <= 7, w('도약')); c().find(x => /도약/.test(x.textContent)).dispatchEvent(new a.w.MouseEvent('click', { bubbles: true, detail: 0 })); await a.wait(60); ok('그 자산 그래프', a.text('#whatT') === '도약계좌', a.text('#whatT')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('손맛: 빠르게 여러 번, 끊긴 터치, 움직이는 중 다시 잡기', async () => {
  const move = w => { size(w); w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); };
  const a = await home('', { before: move }); await live(a); await charts(a); const h = () => a.text('#hL');
  for (let i = 0; i < 12; i++) { a.tap('#stepNext'); } await a.wait(700); ok('빨리 눌러도 앞날에 섬', /예상/.test(h()) && !a.$('futC').hidden, h());
  for (let i = 0; i < 40; i++) { a.tap('#stepPrev'); } await a.wait(700); ok('빨리 눌러도 기록에 섬', !/예상/.test(h()) && a.$('futC').hidden, h());
  a.tap('#stepNext'); a.tap('[data-v="mix"]'); await a.wait(700); ok('밀리는 중 다른 탭', a.$('futC').hidden && !/예상/.test(h()), h());
  a.tap(a.by('.kb', '동전')); await a.wait(1500); const box = a.w.document.querySelector('.coins'), c = [...box.querySelectorAll('.coin')], pos = n => (/translate\(([-\d.]+)px,\s*([-\d.]+)px/.exec(n.style.transform) || []).slice(1).map(Number);
  const pe = (t, n, x, y) => { const e = new a.w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y }); Object.defineProperty(e, 'isPrimary', { value: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); n.dispatchEvent(e); };
  const all = () => c.every(n => { const p = pos(n), d = parseFloat(n.style.width); return p[0] > -3 && p[1] > -3 && p[0] + d < 331 && p[1] + d < 303; }); ok('동전이 칸 안에 멈춤', all(), c.map(pos));
  const n = c[0], p0 = pos(n); pe('pointerdown', n, 100, 100); pe('pointermove', box, 130, 60); await a.wait(60); pe('pointercancel', box, 130, 60); await a.wait(1200); ok('끊긴 터치 뒤에도 칸 안', all() && a.text('#whatT') !== '비트코인', c.map(pos));
  pe('pointerdown', n, 100, 100); pe('pointermove', box, 160, 40); await a.wait(20); pe('pointerup', box, 220, 10); await a.wait(60); pe('pointerdown', n, 100, 100); await a.wait(100); const q = pos(n); await a.wait(100); ok('날아가다 다시 잡으면 그 자리', Math.abs(pos(n)[0] - q[0]) < 1.5 && Math.abs(pos(n)[1] - q[1]) < 1.5, [q, pos(n)]); pe('pointerup', box, 100, 100); await a.wait(80); ok('제자리에서 떼면 누른 것', a.text('#whatT') === '비트코인', a.text('#whatT')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('사진: 읽은 값은 넣기를 눌러야 들어가고, 저장은 따로', async () => {
  const a = await home(); await live(a); a.tap('#homeGo'); await a.wait(600); if (a.$('gapNo')) { a.tap('#gapNo'); } await a.wait(60); a.tap('#toList'); await a.wait(60); a.tap('#camB'); await a.wait(60); a.tap('.shB'); await a.until(() => a.$('photoYes'), '읽음');
  ok('흐릿한 줄은 꺼짐', a.w.document.querySelectorAll('.gapI.on').length === 3 && /3개 넣기/.test(a.text('#photoYes')), a.text('#photoYes')); ok('아직 안 들어감', !a.text('.rv').includes('2,700,000'), 0); a.tap('#photoYes'); await a.wait(60); ok('들어감', a.text('.rv').includes('2,700,000') && a.text('.rv').includes('8,000,000') && !a.text('.rv').includes('3,461,200'), a.text('.rv')); ok('저장은 안 함', !a.calls.some(c => c.action === 'save'), 0);
  a.tap('#camB'); await a.wait(40); a.tap(a.by('.shB', '예시 은행') && [...a.w.document.querySelectorAll('.shB')][1]); await a.until(() => /읽지 못했어요/.test(a.text('#popBody')), '흐린 사진'); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('저장 → 동전 쌓기와 구간 축하 → 오늘 장은 기록으로', async () => {
  const a = await home(); await live(a); a.tap('#homeGo'); await a.wait(600); if (a.$('gapYes')) { a.tap('#gapYes'); } await a.wait(60); if (a.$('toList')) { a.tap('#toList'); } await a.wait(60); if (a.$('autoAll')) { a.tap('#autoAll'); await a.wait(40); } ok('비트코인도 시세로 채움', a.text('.rv').includes('16,401,000'), a.text('.rv'));
  for (let i = 0; i < 4 && !/저장했어요/.test(a.text('#title')); i++) { if (a.$('save') && !a.$('save').disabled) { a.tap('#save'); } await a.wait(300); if (a.open('pop')) { const b = [...a.w.document.querySelectorAll('#popBtns button')].pop(); a.tap(b); await a.wait(60); } } await a.until(() => /저장했어요/.test(a.text('#title')), '저장');
  ok('축하', /3,500만을 넘었어요/.test(a.text('#tower')) && /3,000만에서 \d+달 만에/.test(a.text('#tower')), a.text('#tower')); ok('동전 일곱', a.w.document.querySelectorAll('.towS .in').length === 7 && a.w.document.querySelectorAll('.towS .new').length === 1, 0);
  a.tap('#againBtn'); await a.wait(300); ok('홈은 1월 1일 기록', /1월 1일/.test(a.text('#title')) && !/시세로/.test(a.text('#dday')), [a.text('#title'), a.text('#dday')]); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
const fire = (a, t, n, x, y, m) => { const e = new a.w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); Object.defineProperty(e, 'isPrimary', { value: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); Object.defineProperty(e, 'pointerType', { value: m || 'touch' }); n.dispatchEvent(e); };
const tall = w => { size(w); const P = w.HTMLElement.prototype, ix = n => [...n.parentNode.children].indexOf(n); Object.defineProperty(P, 'offsetTop', { configurable: true, get() { return this.classList.contains('rowB') ? ix(this) * 60 : 0; } }); Object.defineProperty(P, 'offsetHeight', { configurable: true, get() { return this.classList.contains('rowB') ? 60 : 300; } }); };
test('꾹 눌러 순서: 홈화면·입력·목록이 같고, 짧게 누르기·밀기와 안 부딪침', async () => {
  const a = await home('', { before: tall }); await live(a); const rows = () => [...a.w.document.querySelectorAll('.dn:not(.away) .rowB')], nm = () => rows().map(x => x.dataset.a.replace(/\(.*/, '')).join(' '), o0 = nm(), ord = () => JSON.parse(a.w.localStorage.getItem('asset.order') || '[]');
  ok('처음 순서', o0 === '통장 비트코인 공제회 적금 예금 청약 도약계좌', o0);
  fire(a, 'pointerdown', rows()[1], 50, 90); await a.wait(200); fire(a, 'pointerup', rows()[1], 50, 90); await a.wait(400); ok('짧게 누르면 순서 그대로', nm() === o0 && !a.w.document.querySelector('.lift'), nm()); a.tap(rows()[1]); await a.wait(60); ok('짧게 누르면 그래프', a.open('charts') && a.text('#whatT') === '비트코인', a.text('#whatT')); a.tap('#chartClose'); await a.wait(500);
  fire(a, 'pointerdown', rows()[1], 50, 90); await a.wait(100); fire(a, 'pointermove', rows()[1], 50, 110); await a.wait(500); ok('위아래로 밀면 안 뜸', !a.w.document.querySelector('.lift'), 0); fire(a, 'pointerup', rows()[1], 50, 110);
  fire(a, 'pointerdown', rows()[1], 250, 90); fire(a, 'pointermove', rows()[1], 200, 90); await a.wait(500); ok('옆으로 밀면 안 뜸', !a.w.document.querySelector('.lift'), 0); fire(a, 'pointercancel', rows()[1], 200, 90); await a.wait(450);
  const n = rows()[0]; fire(a, 'pointerdown', n, 50, 30); await a.wait(460); ok('꾹 누르면 뜸', n.classList.contains('lift'), n.className); fire(a, 'pointermove', n, 90, 160); ok('손가락을 따라옴(위아래로만)', /translate\(0px, 130px\)/.test(n.style.transform), n.style.transform); ok('나머지는 비켜섬', /-60px/.test(rows()[1].style.transform) && /-60px/.test(rows()[2].style.transform) && !rows()[3].style.transform, rows().map(x => x.style.transform)); ok('기록은 안 넘어감', /1월 1일/.test(a.text('#title')), a.text('#title'));
  fire(a, 'pointerup', n, 90, 160); n.click(); await a.wait(60); const o1 = '비트코인 공제회 통장 적금 예금 청약 도약계좌'; ok('놓으면 셋째로', nm() === o1, nm()); ok('놓을 때 그래프 안 열림', !a.open('charts'), 0); ok('이 폰에 적힘', ord().map(x => x.replace(/\(.*/, '')).join(' ').startsWith('비트코인 공제회 통장'), ord());
  fire(a, 'pointerdown', n, 50, 150); await a.wait(460); fire(a, 'pointermove', n, 50, 20); fire(a, 'pointercancel', n, 50, 20); await a.wait(60); ok('끊기면 제자리', nm() === o1 && !a.w.document.querySelector('.lift,.moving'), nm());
  fire(a, 'pointerdown', n, 50, 150); await a.wait(460); fire(a, 'pointerup', n, 50, 150); n.click(); await a.wait(60); ok('꾹 눌렀다 그냥 떼면 아무 일 없음', nm() === o1 && !a.open('charts'), nm());
  await a.wait(450); a.tap('#homeOld'); await a.wait(80); ok('지난 기록도 같은 순서', nm() === o1, nm()); a.tap('#homeNew'); await a.wait(80);
  a.tap('#homeGo'); await a.wait(100); if (a.open('pop')) { a.tap(a.by('#popBtns button', '안 넣었어요')); await a.wait(100); } ok('입력도 비트코인부터', /비트코인/.test(a.text('#card')), a.text('#card').slice(0, 60)); a.tap(a.by('button', '목록')); await a.wait(100); ok('목록도 같은 순서', [...a.w.document.querySelectorAll('.rv .rr:not(.memo)')].map(x => x.textContent.replace(/[(\d,+−].*/, '')).join(' ').startsWith('비트코인 공제회 통장'), a.text('.rv').slice(0, 90));
  a.tap('#homeBtn'); await a.wait(200); a.tap('#menuBtn'); await a.wait(80); a.tap('#mOrder'); await a.wait(80); ok('순서 창도 같음', [...a.w.document.querySelectorAll('.onm')].map(x => x.textContent.replace(/\(.*/, '')).join(' ') === o1, a.text('#ordList')); a.tap(a.by('#popBtns button', '시트 순서로')); await a.wait(80); a.tap(a.by('#popBtns button', '다 했어요')); await a.wait(200); ok('시트 순서로 되돌림', nm() === o0, nm());
  ok('서버에 쓴 것 없음', !a.calls.some(c => /save|asset|order/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('저장 칸이 섞이지 않음', async () => {
  const { IDBFactory } = require('fake-indexeddb'), idb = new IDBFactory(), keys = new Set(), hook = w => { size(w); const S = w.Storage.prototype, f = S.setItem; S.setItem = function (k, v) { keys.add(k); return f.call(this, k, v); }; };
  const a = await home('', { idb, before: hook }); await live(a); a.tap('#homeGo'); await a.wait(600); if (a.$('gapNo')) { a.tap('#gapNo'); } a.tap('#toList'); await a.wait(700); const db = (await idb.databases()).map(d => d.name);
  ok('localStorage 이름', keys.size > 3 && [...keys].every(k => k.startsWith('pv43:')), [...keys]); ok('암호 상자 이름', db.length > 0 && db.every(n => n.startsWith('pv43:')), db); a.close();
});
(async () => { await Promise.all(list.map(async ([n, f]) => { try { await f(); } catch (e) { fail++; console.log('실패 | ' + n + ' → ' + e.message.slice(0, 300)); } })); console.log('다음 버전 시험: 통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0); })();
