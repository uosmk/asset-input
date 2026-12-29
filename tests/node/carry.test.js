/* 옛 화면(47)이 폰에 남긴 것을 새 화면이 그대로 이어받는지: 비밀번호, 순서, 아이콘, 표시할 날, 가리기, 비트코인 수량, 지난번 값, 넣던 값, 맡긴 기록.
   돌리기: SRV=서버 폴더 OLD=옛 미리보기 폴더(가짜 값, 앞 글자를 pv43:로 바꾼 것) node tests/node/carry.test.js */
'use strict';
const path = require('path'), boot = require('./boot.js'), SRV = process.env.SRV, OLD = process.env.OLD; if (!SRV || !OLD) { console.log('SRV·OLD 없음: 건너뜀'); process.exit(0); }
const S = require(path.join(SRV, 'tests/sheet.js')); S.ASSETS[1][0] = '비트코인'; const { Book, load } = S; let bad = 0;
const ok = (n, c, m) => { if (!c) { bad++; } console.log((c ? '통과 | ' : '실패 | ') + n + (c ? '' : ' → ' + JSON.stringify(m))); };
const pin = async a => { for (const c of '135791') { a.tap([...a.w.document.querySelectorAll('#pad button')].find(b => b.textContent.trim() === c)); } await a.wait(400); };
const open = async (b, o) => { const c = load(b), a = await boot('lock', Object.assign({ srv: c, raw: true }, o)); await a.until(() => a.open('lock'), '비밀번호'); await pin(a); if (/한 번 더/.test(a.text('#lockT'))) { await pin(a); } await a.until(() => a.$('homeGo') && !a.$('homeGo').disabled && !a.open('lock') || (a.$('lockAlt').textContent === '다음에' && (a.tap('#lockAlt'), false)), '홈', 15000); return a; };
const keep = a => { const o = {}, ls = a.w.localStorage; for (let i = 0; i < ls.length; i++) { o['pv43:' + ls.key(i)] = ls.getItem(ls.key(i)); } return { store: o, idb: a.w.indexedDB }; };
const row = (a, n) => [...a.w.document.querySelectorAll('.rr .n')].find(x => x.textContent.trim().startsWith(n)).parentNode;
(async () => { try {
  const b = new Book('2027-01-01'); let off = false; const a = await open(b, { pv: OLD, net: () => off }), ls = a.w.localStorage;
  ls.setItem('asset.order', JSON.stringify(['바청약', '비트코인', '가통장(+외화)'])); ls.setItem('asset.icons', JSON.stringify({ 바청약: 'star' })); ls.setItem('asset.days', JSON.stringify([{ d: '2027-03-03', n: '이사' }])); ls.setItem('asset.hide', '1'); ls.setItem('asset.skip', 'off');
  /* 1월 1일: 비트코인을 수량으로 넣어 저장 */
  a.tap('#homeGo'); await a.wait(120); for (let i = 0; i < 3 && a.$('gapNo'); i++) { a.tap('#gapNo'); await a.wait(60); }
  await a.wait(900); a.tap(row(a, '비트코인')); await a.wait(60); a.tap('#ledMore'); await a.wait(80); if (![...a.w.document.querySelectorAll('.kp .pk')].some(x => x.textContent.trim() === '.')) { a.tap('.unit .qm'); } await a.until(() => !/시세 받는/.test(a.text('#card')), '시세'); a.type('0'); [...a.w.document.querySelectorAll('.kp .pk')].find(x => x.textContent.trim() === '.').click(); a.type('1'); await a.wait(60); const won = a.text('#card'); a.tap('#nextBtn'); await a.wait(60); if (a.$('nextBtn')) { a.tap('#nextBtn'); await a.wait(60); }
  const done = x => /저장했어요/.test(x.text('#dday') + x.text('#title')); for (let i = 0; i < 6 && !done(a); i++) { if (a.open('pop')) { a.tap([...a.w.document.querySelectorAll('#popBtns button')].pop()); } else if (a.$('save') && !a.$('save').disabled) { a.tap('#save'); } await a.wait(200); } ok('옛 화면에서 저장', done(a), [a.text('#title'), a.text('#msg'), won]);
  const q0 = b.raw('기록', 39, 5); a.close(); const K1 = keep(a);
  /* 2월 1일: 넣던 값을 남기고 닫음 */
  b.today = '2027-02-01'; const d = await open(b, Object.assign({ pv: OLD }, K1)); d.tap('#homeGo'); await d.wait(120); for (let i = 0; i < 3 && d.$('gapNo'); i++) { d.tap('#gapNo'); await d.wait(60); } d.tap(row(d, '가통장')); await d.wait(60); d.type(3333333); await d.wait(900); ok('옛 화면 오류 없음', !d.errs.length, d.errs); const K2 = keep(d); d.close();
  /* 새 화면으로 열기 */
  const n = await open(b, K2); await n.wait(300); const nm = () => [...n.w.document.querySelectorAll('.dn .rowB')].map(r => r.dataset.a.replace(/\(.*/, ''));
  ok('비밀번호 그대로', !n.open('lock'), 0); ok('순서 그대로', nm().slice(0, 3).join() === '바청약,비트코인,가통장', nm()); ok('아이콘 그대로', !!n.w.document.querySelector('.rowB .ai-star'), 0); ok('가리기 그대로', !/\d{3}/.test(n.text('#hNv')), n.text('#hNv')); n.tap('#hideBtn'); await n.wait(80);
  ok('비트코인 수량 그대로(오늘 시세로 셈)', n.$('dday').dataset.s === 'now' , [n.text('#dday'), q0]);
  n.tap('#menuBtn'); n.tap('#mDays'); await n.wait(80); ok('표시할 날 그대로', /이사/.test(n.text('#popBody')), n.text('#popBody')); n.tap('#popClose'); await n.wait(80);
  ok('넣던 기록이 있다고 알림', /이어서/.test(n.text('#homeGo')), n.text('#homeGo')); n.tap('#homeGo'); await n.wait(200); ok('넣던 값 그대로', /3,333,333/.test(n.text('.rv')), n.text('.rv')); ok('건너뛰기 설정은 사라지고 흔적도 없음', !n.$('mSkip') && n.w.localStorage.getItem('asset.skip') === null, 0);
  if (n.$('ledOk')) { n.tap('#ledOk'); } for (let i = 0; i < 5 && !/저장했어요/.test(n.text('#dday')); i++) { if (n.open('pop')) { n.tap([...n.w.document.querySelectorAll('#popBtns button')].pop()); } else if (n.$('save') && !n.$('save').disabled) { n.tap('#save'); } await n.wait(150); if (process.env.V) { console.log(n.text('#title'), '|', n.text('#msg'), '|', n.text('#popT'), '|', n.text('#btns')); } } ok('이어서 저장', b.raw('기록', 40, 4) === 3333333, [b.raw('기록', 40, 4), n.text('#msg')]); ok('새 화면 오류 없음', !n.errs.length, n.errs); n.close();
} catch (e) { bad++; console.log('실패 | ' + e.stack.split('\n').slice(0, 3).join(' ')); } console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0); })();
