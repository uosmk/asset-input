/* 뒤로 가기 시험: 들어간 만큼만 한 겹씩 나와서 홈으로. 돌리기: node tests/node/back.test.js
   꼭 지키는 것: 뒤로 가기를 누르는 사이에는 기록을 새로 쌓지 않아요. 크롬은 손대지 않고 쌓은 칸을 건너뛰어서, 연달아 누르면 앱이 꺼져요 */
'use strict';
const boot = require('./boot.js'); let bad = 0; const eq = (n, g, e) => { const ok = JSON.stringify(g) === JSON.stringify(e); if (!ok) { bad++; } console.log((ok ? '통과 | ' : '실패 | ') + n + (ok ? '' : ' → ' + JSON.stringify(g))); };
const open = async (q, o) => { const a = await boot(q, o); let push = 0; const p = a.w.history.pushState.bind(a.w.history); a.w.history.pushState = (...x) => { push++; a.now = (a.now || 0) + 1; return p(...x); };
  a.pushes = () => { const n = push; push = 0; return n; };
  a.back = async () => { push = 0; a.w.history.back(); await a.wait(160); return push; };
  a.at = () => ['pop', 'goalBox', 'dates', 'mg', 'charts', 'qBox', 'menu'].filter(x => a.open(x)).join('+') || (a.$('homeGo') && !a.$('hTop').hidden ? '홈' : a.$('card') ? '하나씩' : a.$('app').classList.contains('led') ? '숫자판' : a.w.document.querySelector('.rv') ? '기록장' : '?');
  a.depth = () => (a.w.history.state && a.w.history.state.n) || 0; return a; };
const back = async (a, name, list) => { const got = [], pushed = []; for (const w of list) { pushed.push(await a.back()); got.push(a.at()); } eq(name + ' → ' + list.join(' → '), got, list); eq(name + ': 누르는 사이 새로 쌓지 않음', pushed.every(x => x === 0), true); };
(async () => {
  let a = await open('');
  a.tap('#homeGo'); await a.wait(80); eq('기록하기: 적을 자산부터 숫자판이 떠 있음', a.at(), '숫자판'); await back(a, '기록하기에서 뒤로', ['홈']); eq('홈 맨 위 숫자가 보임', [a.$('hTop').hidden, /\d,\d{3}/.test(a.text('#hNv')), a.depth()], [false, true, 0]);
  a.tap('#homeGo'); await a.wait(80); a.tap('#homeBtn'); await a.wait(160); eq('화면 안 ‹ 단추도 한 번에 홈', [a.at(), a.depth()], ['홈', 0]);

  a.tap('#homeGo'); await a.wait(80); a.tap(a.w.document.querySelectorAll('.rv .rr')[0]); await a.wait(60); eq('숫자판', a.at(), '숫자판'); a.type('5'); await back(a, '숫자를 치던 중 뒤로', ['홈']);
  eq('친 값은 남아 있음', a.text('#homeGo'), '이어서 기록하기'); a.tap('#homeGo'); await a.wait(80); eq('다시 들어가면 그 값', a.w.document.querySelector('.rv .rr .v').textContent, '5');
  await back(a, '이어서 하던 중 뒤로', ['홈']);
  a.tap('#homeGo'); await a.wait(80); a.tap(a.w.document.querySelectorAll('.rv .rr')[1]); await a.wait(60); a.tap('#ledMore'); await a.wait(80); await back(a, '자세히에서 뒤로', ['기록장', '홈']);

  a.tap('#homeGo'); await a.wait(80); a.tap('#memoRow'); await a.wait(80); a.set('#memoIn', '보너스'); await back(a, '메모를 적던 중 뒤로', ['숫자판']); a.tap('#memoRow'); await a.wait(80); eq('적던 메모가 남아 있음', a.$('memoIn').value, '보너스'); a.tap(a.by('#popBtns button', '확인')); await a.wait(80); eq('확인하면 메모가 들어감', /보너스/.test(a.text('#memoRow')), true); await back(a, '메모 뒤', ['홈']);

  a.tap('#dateBtn'); await a.wait(80); await back(a, '날짜 고르기에서 뒤로', ['홈']);
  a.tap('#homeGo'); await a.wait(80); a.tap('#dateBtn'); await a.wait(80); await back(a, '기록하기의 날짜 고르기', ['숫자판', '홈']);
  a.tap('#hWhy'); await a.wait(80); await back(a, '그래프에서 뒤로', ['홈']);
  
  a.tap('#menuBtn'); await a.wait(60); await back(a, '메뉴에서 뒤로', ['홈']);
  a.tap('#menuBtn'); a.tap('#mSet'); a.tap('#mAway'); await a.wait(60); { const g = []; for (let i = 0; i < 3; i++) { const p = await a.back(); g.push(a.open('menu') ? a.text('#menuT') : a.at(), p); } eq('로그아웃·지우기 → 설정 → 메뉴 → 홈', g, ['설정', 0, '메뉴', 0, '홈', 0]); }
  for (const id of ['mGoal', 'mDays', 'mYear', 'mMemos', 'mHist', 'mOrder']) { a.tap('#menuBtn'); await a.wait(40); a.tap('#' + id); await a.wait(80); eq(id + ' 열림', /pop|goalBox/.test(a.at()), true); await back(a, id + '에서 뒤로', ['menu', '홈']); a.tap('#menuBtn'); await a.wait(40); a.tap('#' + id); await a.wait(80); a.tap(a.open('pop') ? '#popClose' : '#goalNo'); await a.wait(200); eq(id + '의 ✕는 바로 홈', [a.at(), a.depth()], ['홈', 0]); a.tap('#menuBtn'); await a.wait(40); a.tap('#' + id); await a.wait(80); a.tap(a.open('pop') ? '#popUp' : '#goalUp'); await a.wait(200); eq(id + '의 ‹는 메뉴', [a.at(), a.depth()], ['menu', 1]); a.tap('#mClose'); await a.wait(200); }
  a.tap('#menuBtn'); await a.wait(40); a.tap('#mGoal'); await a.wait(80); a.set('#goalIn', '7777'); await back(a, '목표를 적던 중 뒤로', ['menu', '홈']); a.tap('#menuBtn'); a.tap('#mGoal'); await a.wait(80); eq('적던 목표가 남아 있음', a.$('goalIn').value, '7777'); a.tap('#goalNo'); await a.wait(120);
  a.tap('#menuBtn'); await a.wait(40); a.tap('#mAssets'); await a.wait(80); a.tap(a.by('#mg button', '자산 더하기')); await a.wait(80); a.set('#mgName', '새 통장'); await back(a, '자산 더하기에서 뒤로', ['mg', 'menu', '홈']);
  a.tap('#menuBtn'); await a.wait(40); a.tap('#mAssets'); await a.wait(80); a.tap(a.by('#mg button', '자산 더하기')); await a.wait(80); eq('적던 자산 이름이 남아 있음', a.$('mgName').value, '새 통장'); a.tap('#mgClose'); await a.wait(160); eq('머리의 ‹는 한 겹만', a.at(), 'mg'); a.tap('#mgClose'); await a.wait(160); eq('자산의 ‹는 메뉴로', [a.at(), a.depth()], ['menu', 1]); a.tap('#mClose'); await a.wait(200); eq('‹로 닫아도 기록이 안 남음', [a.at(), a.depth()], ['홈', 0]);
  for (const id of ['mBk', 'mDev']) { a.tap('#menuBtn'); a.tap('#mSet'); await a.wait(40); a.tap('#' + id); await a.wait(120); eq(id + ' 열림', a.at(), 'pop'); await a.back(); eq(id + '에서 뒤로 → 설정', a.at() + a.text('#menuT'), 'menu설정'); await back(a, '설정에서 뒤로', ['menu', '홈']); }
  a.tap('#hWhy'); await a.wait(80); a.tap('#chartMore'); await a.wait(80); await back(a, '그래프 위 작은 창', ['charts', '홈']); eq('오류 없음', a.errs, []); a.close();

  a = await open('go=input', { raw: true }); await a.until(() => a.w.document.querySelector('.rv'), '기록장'); await a.wait(100); await back(a, "바로가기로 연 기록하기에서 뒤로", ['홈']); eq('오류 없음', a.errs, []); a.close();
  a = await open('go=charts', { raw: true }); await a.until(() => a.open('charts'), '그래프'); await a.wait(100); await back(a, '바로가기로 연 그래프에서 뒤로', ['홈']); a.close();

  /* 저장 → 홈, 그 뒤 뒤로 가기는 앱을 나가는 것(쌓인 칸 없음) */
  a = await open(''); a.tap('#homeGo'); await a.wait(80); await a.wait(500); a.tap('#save'); await a.wait(80); if (!a.calls.some(c => c.action === 'save')) { a.tap('#save'); await a.wait(80); if (a.open('pop')) { a.tap([...a.w.document.querySelectorAll('#popBtns button')].pop()); } } await a.until(() => /저장했어요/.test(a.text('#dday')), '저장 뒤 홈'); await a.wait(200); eq('저장하면 홈이고 쌓인 칸이 없음', [a.$('hTop').hidden, a.depth()], [false, 0]); eq('오류 없음', a.errs, []); a.close();

  /* 마구 누르기: 어디서든 들어간 만큼 뒤로 가면 홈 */
  a = await open(''); let seed = 7; const rnd = n => { seed = (seed * 1103515245 + 12345) % 2147483648; return seed % n; }; let stuck = 0, over = 0;
  for (let t = 0; t < 60; t++) {
    for (let i = 0; i < 3; i++) { const b = [...a.w.document.querySelectorAll('button')].filter(x => { for (let e = x; e && e.nodeType === 1; e = e.parentElement) { if (e.hidden || e.classList.contains('hide') || e.getAttribute('aria-hidden') === 'true') { return false; } } return !x.disabled && !/^(mOut|mOutAll|mWipe|mUpd|mLock|mOff|mKeep|mBio|save|curBtn)$/.test(x.id) && !/로그아웃|지우기|저장|되돌|받기|내려/.test(x.textContent); }); const top = b.filter(x => { const lay = ['lock', 'goalBox', 'pop', 'dates', 'mg', 'charts', 'qBox', 'menu'].filter(y => a.open(y))[0]; return lay ? a.$(lay).contains(x) : true; }); if (top.length) { top[rnd(top.length)].click(); } await a.wait(25); }
    await a.wait(120); if (a.open('lock')) { break; } let n = 0; while (a.at() !== '홈' && n < 14) { if (await a.back()) { over++; } n++; } if (a.at() !== '홈') { stuck++; console.log('  막힘', t, a.at()); break; } if (a.depth() !== 0) { stuck++; console.log('  칸이 남음', t, a.depth()); break; }
  }
  eq('마구 눌러도 뒤로만 누르면 홈', stuck, 0); eq('뒤로 누르는 사이 새로 쌓은 적 없음', over, 0); eq('오류 없음', a.errs, []); a.close();
  console.log(bad ? '실패 ' + bad : '모두 통과'); process.exit(bad ? 1 : 0);
})().catch(e => { console.log('시험이 멈춤', e.message); process.exit(1); });
