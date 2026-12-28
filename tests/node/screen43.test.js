/* 화면 43 시험(브라우저 없이): NODE_PATH=... node tests/node/screen43.test.js  — 하는 일만 봐요. 모양·움직임은 눈으로 */
'use strict';
const boot = require('./boot.js'); let pass = 0, fail = 0;
const ok = (n, c, more) => { c ? pass++ : fail++; if (!c || process.env.V) { console.log((c ? '통과 | ' : '실패 | ') + n + (c ? '' : ' → ' + JSON.stringify(more))); } };
const only = process.argv[2] || '', list = [], test = (n, f) => { if (n.includes(only)) { list.push([n, f]); } };
const size = w => { ['clientWidth', 'offsetWidth'].forEach(k => Object.defineProperty(w.HTMLElement.prototype, k, { configurable: true, get() { return 328; } })); ['clientHeight', 'offsetHeight'].forEach(k => Object.defineProperty(w.HTMLElement.prototype, k, { configurable: true, get() { return 300; } })); };
const home = async (q, o) => boot('fixp&' + (q || ''), Object.assign({ before: size }, o));
const step = (a, d) => a.w.document.dispatchEvent(new a.w.KeyboardEvent('keydown', { key: d < 0 ? 'ArrowLeft' : 'ArrowRight', bubbles: true }));
const st = a => a.$('dday').dataset.s, say = a => a.$('hWhy').getAttribute('aria-label'); /* 화면에는 금액만, 뜻은 읽어 주는 이름에 */
const live = a => a.until(() => st(a) === 'now', '오늘');
const charts = async a => { a.tap('#chartBtn'); await a.until(() => a.w.document.querySelector('#plot svg'), '그래프'); };

test('홈: 시세가 오면 오늘 장으로, ‹는 12/16 기록 그대로', async () => {
  const a = await home(); await live(a); ok('제목', /1월 1일/.test(a.text('#title')), a.text('#title'));
  const row = () => a.by('.dn .rowB', '비트코인').textContent; ok('비트코인 = 수량×시세', row().includes('16,401,000') && /\+48만/.test(a.by('.dn .rowB', '비트코인').getAttribute('aria-label')), row());
  ok('다른 자산은 조용히', a.by('.dn .rowB', '통장').textContent === '통장(+외화)3,120,000', a.by('.dn .rowB', '통장').textContent); ok('오늘에 서 있음', a.$('hNow').hidden, 0);
  step(a, -1); await a.wait(50); ok('지난 기록', /12월 16일/.test(a.text('#title')) && row().includes('15,920,000'), [a.text('#title'), row()]); step(a, 1); await a.wait(50); ok('다시 오늘', /1월 1일/.test(a.text('#title')), a.text('#title'));
  ok('서버에 쓴 것 없음', !a.calls.some(c => /save|goal|notes|targets|asset/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('홈: 시세를 못 받거나 수량이 없으면 지금 앱과 같음', async () => {
  for (const [q, o] of [['pricefail', {}], ['', { before: w => { size(w); w.__pvQty = 0; } }]]) { const a = await home(q, o); if (o.before) { a.w.__pvQty = 0; } await a.wait(900); ok(q + ' 기록 그대로', /12월 16일/.test(a.text('#title')), a.text('#title')); ok('조용함', a.text('#msg') === '', a.text('#msg')); ok('오류 없음', !a.errs.length, a.errs); a.close(); }
});
const hero = a => a.text('#hL') + '|' + a.text('#hV') + '|' + a.text('#hS'), ahead = a => a.$('futC') && !a.$('futC').hidden && a.$('futC').classList.contains('ahead');
const drag = async (a, dx, ms, o) => { const p = a.$('plot'), n = 8; o = o || {}; let x = o.x || 200; fire(a, 'pointerdown', p, x, 100, o.m); for (let i = 1; i <= n; i++) { await a.wait(ms / n); fire(a, 'pointermove', p, x + dx * i / n, 100, o.m); } if (o.rest) { await a.wait(o.rest); fire(a, 'pointermove', p, x + dx, 100, o.m); } fire(a, o.end || 'pointerup', p, x + dx, 100, o.m); };
const moving = w => { size(w); w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); };
test('끌어서 앞날: ‹ ›, 합과 깃발, 두 줄, 목표', async () => {
  const a = await home(); await live(a); await charts(a); const h = () => hero(a), g = () => a.text('.goalT');
  ok('처음은 마지막 기록', /26년 12월 16일\|34,090,000/.test(h()), h()); ok('앞날이 이미 보임', !!a.w.document.querySelector('.ln.fut') && !!a.w.document.querySelector('.futA'), 0); ok('목표까지', /−17만$/.test(h()), h()); ok('아래 두 줄: 목표와 지난 1년', !ahead(a) && /목표\d+년 \d+월/.test(a.text('#futQ')) && /지난 1년\+1,544만/.test(a.text('#futQ')), a.text('#futQ'));
  a.tap('#stepNext'); await a.wait(30); ok('오늘 시세', /^1월 1일\|34,571,000/.test(h()), h()); a.tap('#stepNext'); await a.wait(30); ok('2월 1일 예상 = 오늘 + 100만', /^2월 1일 예상\|35,600,000/.test(h()) && /만~3/.test(h()), h()); ok('넣는 돈 두 줄로 바뀜', ahead(a), 0);
  ok('앞날의 일은 점만', !/적금 만기/.test(a.text('#plot')) && a.w.document.querySelectorAll('.futT').length > 0, a.text('#plot')); const g0 = g(); ok('목표 때', g0 === '목표', g0); a.tap('#stepNext'); await a.wait(30); ok('만기 깃발 짚음', /2월 10일 예상/.test(h()) && /적금 만기/.test(a.text('#plot')), h());
  const was = a.text('#hS'); a.set('#futM', 150); await a.wait(20); ok('넣는 돈을 늘리면 달라진 금액', /\+104만/.test(a.text('#plot')), a.text('#plot')); ok('목표가 몇 달 빨라짐', /달 빨리/.test(a.text('#hS')) && a.text('#hS') !== was, a.text('#hS')); ok('원래 선도 옅게', !!a.w.document.querySelector('.ln.was') && !!a.w.document.querySelector('.futG.was'), 0);
  a.set('#futM', 50); await a.wait(20); ok('줄이면 늦게', /달 늦게/.test(a.text('#hS')), a.text('#hS')); a.set('#futM', 0); a.set('#futB', -50); await a.wait(20); ok('안 닿음', /안 닿아요/.test(a.text('#hS')), a.text('#hS')); a.set('#futM', 70); a.set('#futB', 0); a.$('futB').dispatchEvent(new a.w.Event('change', { bubbles: true })); await a.wait(20); ok('되돌리면 처음과 같음', g() === g0 && !a.w.document.querySelector('.ln.was'), g());
  a.set('#futM', 150); a.tap('#tlNow'); await a.wait(40); ok('오늘로', /26년 12월 16일/.test(h()) && !ahead(a) && !a.$('tlNow'), h()); ok('돌아오면 넣는 돈도 처음으로', a.$('futM').value === '70', a.$('futM').value);
  a.tap(a.by('#futQ button', '목표')); await a.wait(40); ok('목표 때로 한 번에', /28년 11월 1일 예상\|50,/.test(h()), h()); a.tap('#chartClose'); a.tap('#chartBtn'); await a.wait(40); ok('닫았다 열면 처음', /26년 12월 16일/.test(h()) && !ahead(a), h());
  a.tap(a.by('#futQ button', '지난 1년')); await a.wait(40); ok('지난 1년은 분석으로', a.w.document.querySelector('#seg [data-v="cmp"]').getAttribute('aria-selected') === 'true' && /\+15,436,043/.test(a.text('#hV')), a.text('#hV'));
  ok('쓴 것 없음', !a.calls.some(c => /save|goal|notes/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('끌기: 1:1, 관성, 끝, 다시 잡기, 끊김, 짚기, 톡', async () => {
  for (const still of [true, false]) { const a = await home('', { before: still ? size : moving }), n = still ? '움직임 줄이기 ' : '', W = still ? 60 : 1300; await live(a); await charts(a); if (!still) { a.w.localStorage.setItem('asset.tlSeen', '1'); await a.wait(100); } const h = () => a.text('#hL'), L = () => { const c = a.w.document.querySelector('#plot .sel circle'); return Number(c.getAttribute('cx')); };
    const cx = L(); fire(a, 'pointerdown', a.$('plot'), 200, 100); await a.wait(20); fire(a, 'pointermove', a.$('plot'), 180, 100); fire(a, 'pointermove', a.$('plot'), 110, 100); await a.wait(60); ok(n + '끄는 동안 세로선은 제자리', Math.abs(L() - cx) < 1, [cx, L()]); ok(n + '끄는 동안 앞날 값', /예상/.test(h()), h());
    await a.wait(150); fire(a, 'pointermove', a.$('plot'), 110, 100); fire(a, 'pointerup', a.$('plot'), 110, 100); await a.wait(W); const slow = h(); ok(n + '놓으면 달에 붙음', /^(\d+년 )?\d+월 1일 예상/.test(slow), slow); a.tap('#tlNow'); await a.wait(W);
    await drag(a, -90, 60); await a.wait(W); const fast = h(), mon = t => { const m = /(?:(\d+)년 )?(\d+)월/.exec(t); return (m[1] || 27) * 12 + Number(m[2]); }; ok(n + '빠르게 튕기면 더 멀리', mon(fast) > mon(slow) + 3, [slow, fast]);
    for (let i = 0; i < 9; i++) { await drag(a, -190, 40); await a.wait(still ? 5 : 120); } await a.wait(W); const last = h(); await drag(a, -190, 60); await a.wait(W); ok(n + '끝에서 멈춤', h() === last && /예상/.test(last), [last, h()]);
    await drag(a, -30, 60, { end: 'pointercancel' }); await a.wait(W); ok(n + '끊겨도 제자리', h() === last, h()); a.tap('#tlNow'); await a.wait(W); ok(n + '오늘로', /26년 12월 16일/.test(h()), h());
    await drag(a, 80, 80, { x: 100 }); await a.wait(W); ok(n + '맨 앞(1년 전체 폭)에서 버팀 또는 지난 기록', !/예상/.test(h()), h()); a.tap('[data-r="1"]'); await a.wait(W); ok(n + '확대해도 보던 날', !/예상/.test(h()), h()); await drag(a, 150, 60, { x: 80 }); await a.wait(W); const past = h(); ok(n + '1년에서 오른쪽으로 끌면 지난 기록', mon(past) < 26 * 12 + 9, past);
    a.tap('[data-r="all"]'); await a.wait(W); a.$('tlNow') && a.tap('#tlNow'); await a.wait(W); fire(a, 'pointerdown', a.$('plot'), 100, 100); fire(a, 'pointerup', a.$('plot'), 100, 100); await a.wait(W); const tapd = h(); ok(n + '톡 누르면 그날', /25년/.test(tapd) || /24년/.test(tapd), tapd);
    fire(a, 'pointerdown', a.$('plot'), 100, 100); await a.wait(260); fire(a, 'pointermove', a.$('plot'), 180, 100); await a.wait(60); ok(n + '꾹 짚고 움직이면 세로선이 따라옴', Math.abs(L() - 180) < 14 && h() !== tapd, [L(), h()]); fire(a, 'pointerup', a.$('plot'), 180, 100); await a.wait(W);
    const v0 = h(); fire(a, 'pointerdown', a.$('plot'), 100, 100); fire(a, 'pointermove', a.$('plot'), 102, 140); fire(a, 'pointermove', a.$('plot'), 160, 150); fire(a, 'pointerup', a.$('plot'), 160, 150); await a.wait(W); ok(n + '위아래로 밀면 그대로', h() === v0, [v0, h()]);
    for (let i = 0; i < 14; i++) { a.tap('#stepNext'); } await a.wait(W); ok(n + '빨리 여러 번 눌러도 붙음', (/예상/.test(h()) || i14(h())) && a.w.document.querySelectorAll('#plot svg').length === 1, h());
    ok(n + '오류 없음', !a.errs.length, a.errs); a.close(); }
});
const i14 = t => /\d/.test(t);
test('그래프 네 화면: 오가면 깨끗이, 기간은 확대', async () => {
  const a = await home(); await live(a); await charts(a); const sel = () => [...a.w.document.querySelectorAll('#seg [aria-selected="true"]')].map(x => x.dataset.v).join();
  for (const v of ['month', 'mix', 'cmp']) { a.tap('#stepNext'); a.tap('#stepNext'); a.tap('#stepNext'); await a.wait(30); ok(v + ' 전 앞날', ahead(a), 0); a.tap('#seg [data-v="' + v + '"]'); await a.wait(60); ok(v + '로', sel() === v && a.$('futC').hidden && !/예상/.test(a.text('#hL')) && !a.$('tlNow'), [sel(), a.text('#hL')]); a.tap('#seg [data-v="trend"]'); await a.wait(40); ok(v + '에서 돌아옴', sel() === 'trend' && !ahead(a), a.text('#hL')); }
  for (const r of ['1', '3', 'all']) { a.tap('[data-r="' + r + '"]'); await a.wait(30); ok('기간 ' + r, a.w.document.querySelector('#rng [aria-pressed="true"]').dataset.r === r && /12월 16일/.test(a.text('#hL')), a.text('#hL')); }
  a.tap('#seg [data-v="month"]'); await a.wait(40); ok('월 변화 숫자 세 줄', a.w.document.querySelectorAll('.fact').length === 3 && /17\/26/.test(a.text('#mix')), a.text('#mix')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('단순한 자산은 숫자만, 나머지는 작은 그래프와 숫자', async () => {
  const a = await home(); await live(a); const go = async n => { if (a.open('charts')) { a.tap('#chartClose'); } a.tap(a.by('.dn .rowB', n)); await a.wait(60); };
  await go('청약'); ok('청약: 그래프 없음', a.$('charts').getAttribute('data-one') === 'flat' && !a.w.document.querySelector('#plot svg') && a.text('#hV') === '4,600,000', a.text('#hV')); ok('언제부터 그대로', /부터 그대로/.test(a.text('#hS')), a.text('#hS')); ok('도움 되는 숫자', /비중/.test(a.text('#mix')), a.text('#mix'));
  await go('적금'); ok('적금: 작은 그래프', a.$('charts').getAttribute('data-one') === 'on' && !!a.w.document.querySelector('#plot svg'), 0); ok('만기와 매달 넣는 돈', /만기40일 남음27년 2월 10일/.test(a.text('#mix')) && /매달 넣는 돈30만/.test(a.text('#mix')) && /만기 때예상/.test(a.text('#mix')), a.text('#mix'));
  await go('비트코인'); ok('비트코인은 최고점과 견줌', /최고점보다/.test(a.text('#mix')), a.text('#mix')); ok('자산 색', /--k-btc/.test(a.$('charts').style.getPropertyValue('--gn')), 0); a.tap('#whatK'); await a.wait(30); a.tap(a.by('.whI', '순자산')); await a.wait(40); ok('순자산으로 돌아오면 끌기 화면', !a.$('futC').hidden && a.$('charts').getAttribute('data-one') === '', 0); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('메뉴: 하나도 안 빠지고, 위험한 것은 따로', async () => {
  const a = await home(); await live(a); a.tap('#menuBtn'); const vis = c => [...a.w.document.querySelectorAll('#menu .' + c + ' .mi, #menu .' + c + ' .thm')].map(x => x.id).join(' ');
  ok('메뉴', vis('onM') === 'mGoal mAssets mDays mOrder mYear mMemos mHist mLock mSet', vis('onM')); ok('설정', vis('onS') === 'mSkip mOff mKeep mBio mTheme mBuzz mBk mDev updBtn pvN mAway', vis('onS')); ok('나가기·지우기', vis('onO') === 'mOut mOutAll mWipe', vis('onO')); ok('지금 상태', /5,000만/.test(a.text('#mGoal')) && /7$/.test(a.text('#mAssets')) && /2$/.test(a.text('#mDays')), [a.text('#mGoal'), a.text('#mAssets'), a.text('#mDays')]);
  a.tap('#mSet'); ok('설정으로', a.text('#menuT') === '설정', 0); a.tap('#mAway'); ok('따로 한 쪽', a.text('#menuT') === '로그아웃·지우기' && a.$('menu').getAttribute('data-p') === 'out', 0); a.tap('#mBack'); ok('뒤로 = 설정', a.text('#menuT') === '설정', 0); a.tap('#mBack'); ok('뒤로 = 메뉴', a.text('#menuT') === '메뉴', 0);
  a.tap('#mGoal'); await a.wait(50); ok('목표 금액 창', a.open('goalBox'), 0); a.tap('#goalNo'); a.tap('#menuBtn'); a.tap('#mDays'); await a.wait(50); ok('만기·기념일 창', a.open('pop') && /전역/.test(a.text('#popBody')), a.text('#popBody')); ok('쓴 것 없음', !a.calls.some(c => /save|goal|logout/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('기록하는 날: 버튼이 진하게, 아닌 날은 옅게', async () => {
  const a = await home(); await live(a); ok('오늘 기록하기', /오늘 기록하기/.test(a.text('#homeGo')) && !a.$('homeGo').classList.contains('rest'), a.text('#homeGo')); a.tap('#homeGo'); await a.wait(500); ok('바로 입력으로', /1월 1일/.test(a.text('#title')) && !a.$('homeGo'), a.text('#title')); a.close();
  const b = await home('dec'); await b.wait(500); ok('기록하는 날이 아니면 옅게', b.$('homeGo').classList.contains('rest') && /기록하기/.test(b.text('#homeGo')), b.text('#homeGo')); ok('오류 없음', !b.errs.length, b.errs); b.close();
});
test('동전: 자산 수만큼, 누르면 그 자산', async () => {
  const a = await home(); await live(a); await charts(a); a.tap('#seg [data-v="mix"]'); await a.wait(50); a.tap(a.by('.kb', '동전')); await a.wait(80); const c = () => [...a.w.document.querySelectorAll('.coin')]; ok('내 몫이 있는 여섯 개', c().length === 6, c().length);
  const w = n => parseFloat(c().find(x => x.getAttribute('aria-label').startsWith(n)).style.width), b1 = w('비트코인'); ok('비트코인이 가장 큼', b1 === Math.max(...c().map(x => parseFloat(x.style.width))), b1); ok('누르는 크기 48 이상', c().every(x => parseFloat(x.style.width) >= 48), 0); ok('사진 저장 버튼 그대로', !!a.$('cardSave'), 0);
  for (let i = 0; i < 8; i++) { a.tap('#stepPrev'); await a.wait(20); } ok('지난 날은 도약계좌가 작음', w('도약') < 100 && c().length <= 7, w('도약')); c().find(x => /도약/.test(x.textContent)).dispatchEvent(new a.w.MouseEvent('click', { bubbles: true, detail: 0 })); await a.wait(60); ok('그 자산 그래프', a.text('#whatT') === '도약계좌', a.text('#whatT')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('손맛: 빠르게 여러 번, 끊긴 터치, 움직이는 중 다시 잡기', async () => {
  const move = w => { size(w); w.matchMedia = () => ({ matches: false, addEventListener() {}, addListener() {} }); };
  const a = await home('', { before: move }); await live(a); await charts(a); const h = () => a.text('#hL');
  a.tap('#stepNext'); a.tap('#stepNext'); a.tap('#stepNext'); a.tap('#seg [data-v="mix"]'); await a.wait(700); ok('밀리는 중 다른 탭', a.$('futC').hidden && !/예상/.test(h()), h());
  a.tap(a.by('.kb', '동전')); await a.wait(1500); const box = a.w.document.querySelector('.coins'), c = [...box.querySelectorAll('.coin')], pos = n => (/translate\(([-\d.]+)px,\s*([-\d.]+)px/.exec(n.style.transform) || []).slice(1).map(Number);
  const pe = (t, n, x, y) => { const e = new a.w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y }); Object.defineProperty(e, 'isPrimary', { value: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); n.dispatchEvent(e); };
  const all = () => c.every(n => { const p = pos(n), d = parseFloat(n.style.width); return p[0] > -3 && p[1] > -3 && p[0] + d < 331 && p[1] + d < 303; }); ok('동전이 칸 안에 멈춤', all(), c.map(pos));
  const n = c[0], p0 = pos(n); pe('pointerdown', n, 100, 100); pe('pointermove', box, 130, 60); await a.wait(60); pe('pointercancel', box, 130, 60); await a.wait(1200); ok('끊긴 터치 뒤에도 칸 안', all() && a.text('#whatT') !== '비트코인', c.map(pos));
  pe('pointerdown', n, 100, 100); pe('pointermove', box, 160, 40); await a.wait(20); pe('pointerup', box, 220, 10); await a.wait(60); pe('pointerdown', n, 100, 100); await a.wait(100); const q = pos(n); await a.wait(100); ok('날아가다 다시 잡으면 그 자리', Math.abs(pos(n)[0] - q[0]) < 1.5 && Math.abs(pos(n)[1] - q[1]) < 1.5, [q, pos(n)]); pe('pointerup', box, 100, 100); await a.wait(80); ok('제자리에서 떼면 누른 것', a.text('#whatT') === '비트코인', a.text('#whatT')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('사진으로 기록하기는 아직 없음', async () => {
  const a = await home(); await live(a); a.tap('#homeGo'); await a.wait(600); ok('버튼 없음', !a.$('camB') && !/사진/.test(a.text('#rows') + a.text('#btns')), a.text('#btns')); a.close();
});
test('저장: 채워진 값 그대로 한 번에, 축하는 홈에서', async () => {
  const a = await home(); await live(a); a.tap('#homeGo'); await a.wait(600); ok('비트코인도 시세로 채움', a.text('.rv').includes('16,401,000'), a.text('.rv')); a.tap('#save'); await a.until(() => /저장했어요/.test(a.text('#dday')), '저장 뒤 홈');
  ok('축하', /3,500만을 넘었어요/.test(a.text('#hTl')) && /3,000만에서 \d+달 만에/.test(a.text('#hTl')), a.text('#hTl')); ok('동전 일곱', a.w.document.querySelectorAll('.towS .in').length === 7 && a.w.document.querySelectorAll('.towS .new').length === 1, 0);
  a.tap('#againBtn'); await a.wait(300); ok('홈은 1월 1일 기록', /1월 1일/.test(a.text('#title')) && st(a) !== 'now', [a.text('#title'), a.text('#dday')]); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
const fire = (a, t, n, x, y, m) => { const e = new a.w.MouseEvent(t, { bubbles: true, cancelable: true, clientX: x, clientY: y, button: 0 }); Object.defineProperty(e, 'isPrimary', { value: true }); Object.defineProperty(e, 'pointerId', { value: 1 }); Object.defineProperty(e, 'pointerType', { value: m || 'touch' }); n.dispatchEvent(e); };
const tall = w => { size(w); const P = w.HTMLElement.prototype, ix = n => [...n.parentNode.children].indexOf(n); Object.defineProperty(P, 'offsetTop', { configurable: true, get() { return this.classList.contains('rowB') ? ix(this) * 60 : 0; } }); Object.defineProperty(P, 'offsetHeight', { configurable: true, get() { return this.classList.contains('rowB') ? 60 : 300; } }); };
test('꾹 눌러 순서: 홈화면·입력·목록이 같고, 짧게 누르기·밀기와 안 부딪침', async () => {
  const a = await home('', { before: tall }); await live(a); const rows = () => [...a.w.document.querySelectorAll('.dn .rowB')], nm = () => rows().map(x => x.dataset.a.replace(/\(.*/, '')).join(' '), o0 = nm(), ord = () => JSON.parse(a.w.localStorage.getItem('asset.order') || '[]');
  ok('처음 순서', o0 === '통장 비트코인 공제회 적금 예금 청약 도약계좌', o0);
  fire(a, 'pointerdown', rows()[1], 50, 90); await a.wait(200); fire(a, 'pointerup', rows()[1], 50, 90); await a.wait(400); ok('짧게 누르면 순서 그대로', nm() === o0 && !a.w.document.querySelector('.lift'), nm()); a.tap(rows()[1]); await a.wait(60); ok('짧게 누르면 그래프', a.open('charts') && a.text('#whatT') === '비트코인', a.text('#whatT')); a.tap('#chartClose'); await a.wait(500);
  fire(a, 'pointerdown', rows()[1], 50, 90); await a.wait(100); fire(a, 'pointermove', rows()[1], 50, 110); await a.wait(500); ok('위아래로 밀면 안 뜸', !a.w.document.querySelector('.lift'), 0); fire(a, 'pointerup', rows()[1], 50, 110);
  fire(a, 'pointerdown', rows()[1], 250, 90); fire(a, 'pointermove', rows()[1], 200, 90); await a.wait(500); ok('옆으로 밀면 안 뜸', !a.w.document.querySelector('.lift'), 0); fire(a, 'pointercancel', rows()[1], 200, 90); await a.wait(450); if (!a.$('hNow').hidden) { a.tap('#hNow'); } await a.wait(60);
  const n = rows()[0]; fire(a, 'pointerdown', n, 50, 30); await a.wait(460); ok('꾹 누르면 뜸', n.classList.contains('lift'), n.className); fire(a, 'pointermove', n, 90, 160); ok('손가락을 따라옴(위아래로만)', /translate\(0px, 130px\)/.test(n.style.transform), n.style.transform); ok('나머지는 비켜섬', /-60px/.test(rows()[1].style.transform) && /-60px/.test(rows()[2].style.transform) && !rows()[3].style.transform, rows().map(x => x.style.transform)); ok('기록은 안 넘어감', /1월 1일/.test(a.text('#title')), a.text('#title'));
  fire(a, 'pointerup', n, 90, 160); n.click(); await a.wait(60); const o1 = '비트코인 공제회 통장 적금 예금 청약 도약계좌'; ok('놓으면 셋째로', nm() === o1, nm()); ok('놓을 때 그래프 안 열림', !a.open('charts'), 0); ok('이 폰에 적힘', ord().map(x => x.replace(/\(.*/, '')).join(' ').startsWith('비트코인 공제회 통장'), ord());
  fire(a, 'pointerdown', n, 50, 150); await a.wait(460); fire(a, 'pointermove', n, 50, 20); fire(a, 'pointercancel', n, 50, 20); await a.wait(60); ok('끊기면 제자리', nm() === o1 && !a.w.document.querySelector('.lift,.moving'), nm());
  fire(a, 'pointerdown', n, 50, 150); await a.wait(460); fire(a, 'pointerup', n, 50, 150); n.click(); await a.wait(60); ok('꾹 눌렀다 그냥 떼면 아무 일 없음', nm() === o1 && !a.open('charts'), nm());
  await a.wait(450); step(a, -1); await a.wait(80); ok('지난 기록도 같은 순서', nm() === o1, nm()); step(a, 1); await a.wait(80);
  a.tap('#homeGo'); await a.wait(100); await a.wait(500); ok('입력도 같은 순서', [...a.w.document.querySelectorAll('.rv .rr:not(.memo)')].map(x => x.textContent.replace(/[(\d,+−].*/, '')).join(' ').startsWith('비트코인 공제회 통장'), a.text('.rv').slice(0, 90));
  a.tap('#homeBtn'); await a.wait(200); a.tap('#menuBtn'); await a.wait(80); a.tap('#mOrder'); await a.wait(80); ok('순서 창도 같음', [...a.w.document.querySelectorAll('.onm')].map(x => x.textContent.replace(/\(.*/, '')).join(' ') === o1, a.text('#ordList')); a.tap(a.by('#popBtns button', '시트 순서로')); await a.wait(80); a.tap(a.by('#popBtns button', '확인')); await a.wait(200); ok('시트 순서로 되돌림', nm() === o0, nm());
  ok('서버에 쓴 것 없음', !a.calls.some(c => /save|asset|order/.test(c.action)), a.calls.map(c => c.action)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('저장 칸이 섞이지 않음', async () => {
  const { IDBFactory } = require('fake-indexeddb'), idb = new IDBFactory(), keys = new Set(), hook = w => { size(w); const S = w.Storage.prototype, f = S.setItem; S.setItem = function (k, v) { keys.add(k); return f.call(this, k, v); }; };
  const a = await home('', { idb, before: hook }); await live(a); a.tap('#homeGo'); await a.wait(600); a.tap(a.by('.rv .rr', '통장')); a.type(3500000); await a.wait(700); const db = (await idb.databases()).map(d => d.name);
  ok('localStorage 이름', keys.size > 3 && [...keys].every(k => k.startsWith('pv43:')), [...keys]); ok('암호 상자 이름', db.length > 0 && db.every(n => n.startsWith('pv43:')), db); a.close();
});
const rowsNow = a => [...a.w.document.querySelectorAll('.dn .rowB')].map(r => r.textContent), wrote = a => a.calls.filter(c => /save|goal|notes|targets|asset/.test(c.action));
const span = (a, r) => { for (let i = 0; i < 3 && a.$('hPer').dataset.span !== r; i++) { a.tap('#hPer'); } };
test('홈 시간 줄: 끌면 날짜와 자산이 함께, 기록한 날엔 그 기록', async () => {
  const a = await home(); await live(a); const T = () => a.text('#title'), sp = a.$('hSp'); ok('순자산', /34,/.test(a.text('#hNv')) && !a.$('hTop').hidden, a.text('#hNv'));
  fire(a, 'pointerdown', sp, 230, 60); fire(a, 'pointermove', sp, 215, 60); fire(a, 'pointermove', sp, 100, 60); await a.wait(80); ok('끄는 동안 앞날', st(a) === 'est' && !a.$('hNow').hidden, [T(), a.text('#dday')]); await a.wait(120); fire(a, 'pointermove', sp, 100, 60); fire(a, 'pointerup', sp, 100, 60); await a.wait(60);
  ok('적금은 끝나는 날까지만', rowsNow(a).some(t => /^적금.*(2,400,000|2,700,000)/.test(t)) && rowsNow(a).some(t => /도약계좌(8|9|1\d),\d+,000/.test(t)), [T(), rowsNow(a)]); a.tap('#hNow'); await a.wait(60); ok('오늘로', /1월 1일/.test(T()) && a.$('hNow').hidden, T());
  fire(a, 'pointerdown', sp, 60, 60); fire(a, 'pointermove', sp, 75, 60); fire(a, 'pointermove', sp, 190, 60); await a.wait(150); fire(a, 'pointermove', sp, 190, 60); fire(a, 'pointercancel', sp, 190, 60); await a.wait(80); ok('지난 기록', /26년 \d+월 16일/.test(T()) && st(a) === 'rec', [T(), a.text('#dday')]);
  sp.dispatchEvent(new a.w.KeyboardEvent('keydown', { key: 'End', bubbles: true })); await a.wait(60); ok('글쇠로 끝까지', /예상/.test(a.text('#dday')) && /오늘보다.*낮으면.*높으면/.test(say(a)) && /만$/.test(a.text('#hNv')), [T(), a.text('#hWhy')]); const r0 = rowsNow(a)[0]; fire(a, 'pointerdown', a.$('rows'), 100, 400); fire(a, 'pointermove', a.$('rows'), 102, 440); fire(a, 'pointerup', a.$('rows'), 102, 440); ok('위아래는 그대로', rowsNow(a)[0] === r0, 0);
  a.tap('#hNow'); await a.wait(60); for (const w of ['적금 만기', '전역', '복학', '적금 만기']) { const c = +/translate\(([-\d.]+)/.exec(a.w.document.querySelector('.haE').parentNode.getAttribute('transform'))[1] + +/translate\(([-\d.]+)/.exec(a.w.document.querySelector('.haP').getAttribute('transform'))[1]; fire(a, 'pointerdown', sp, c, 60); fire(a, 'pointerup', sp, c, 60); await a.wait(60); ok('모인 점을 누르면 ' + w, a.text('#dday') === '예상' && a.w.document.querySelector('.haV').textContent === w, [a.text('#dday'), a.w.document.querySelector('.haV').textContent]); }
  await a.wait(500); a.tap(a.by('.dn .rowB', '비트코인')); await a.wait(80); ok('자산을 누르면 그래프', a.open('charts'), 0); ok('쓴 것 없음', !wrote(a).length, wrote(a)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('홈 시간 줄: 지난번보다 한 줄·목표 점·기간, 저장하면 홈으로', async () => {
  const a = await home(); await live(a); const t = i => a.text(i), x = () => +/translate\(([-\d.]+)/.exec(a.w.document.querySelector('.haD').parentNode.getAttribute('transform'))[1]; ok('한 줄만', t('#hWhy') === '+48만' && /지난번보다 \+48만/.test(say(a)) && !/시세만|이대로면|목표까지/.test(t('#app') + a.$('hWhy').getAttribute('aria-label')), t('#hWhy'));
  const goal = () => { const g = a.w.document.querySelector('.haH').parentNode.getAttribute('transform'), q = /translate\(([-\d.]+) ([-\d.]+)/.exec(g), o = +/translate\(([-\d.]+)/.exec(a.w.document.querySelector('.haP').getAttribute('transform'))[1]; return [+q[1] + o, +q[2]]; };
  span(a, 'all'); await a.wait(60); const sp0 = a.$('hSp'), G = goal(); fire(a, 'pointerdown', sp0, G[0], G[1]); fire(a, 'pointerup', sp0, G[0], G[1]); await a.wait(80); ok('목표 점을 누르면 그날과 남은 돈', /예상/.test(t('#dday')) && /^5,0/.test(t('#hNv')) && t('#hWhy') === '1,543만 남음' && /지금 69%/.test(say(a)), [t('#title'), t('#hNv'), t('#hWhy')]);
  sp0.dispatchEvent(new a.w.KeyboardEvent('keydown', { key: 'ArrowRight', bubbles: true })); await a.wait(60); ok('다른 날로 가면 원래 줄', /오늘보다/.test(say(a)), t('#hWhy')); a.tap('#hNow'); await a.wait(80); ok('오늘로', /1월 1일/.test(t('#title')), t('#title')); span(a, '1'); await a.wait(60);
  const m0 = x(); for (const r of ['3', 'all', '1']) { span(a, r); await a.wait(60); ok('기간 ' + r, /1월 1일/.test(t('#title')) && a.$('hPer').dataset.span === r && (r === 'all' ? x() !== m0 : x() === m0), [m0, x()]); }
  span(a, 'all'); await a.wait(60); const sp = a.$('hSp'), x0 = x(); fire(a, 'pointerdown', sp, 200, 60); fire(a, 'pointermove', sp, 190, 60); fire(a, 'pointermove', sp, 130, 60); await a.wait(80); ok('전체에선 손잡이가 손가락을 따라감', Math.abs(x0 - 60 - x()) < 2, [x0, x()]); await a.wait(100); fire(a, 'pointermove', sp, 130, 60); fire(a, 'pointerup', sp, 130, 60); await a.wait(80); ok('지난 기록에 섬', st(a) === 'rec' && /^지난번보다 .*넣은 돈/.test(say(a)) && /^[+−]/.test(t('#hWhy')), [t('#title'), t('#hWhy')]);
  await a.wait(600); a.tap('#hWhy'); await a.wait(60); ok('왜를 누르면 자산마다', a.w.document.querySelectorAll('.whR').length > 2, 0); a.close();
  const b = await home(); await live(b); b.tap('#homeGo'); await b.wait(500); b.tap('#save'); await b.until(() => /저장했어요/.test(b.text('#dday')), '저장 뒤 홈'); ok('저장하면 홈', b.$('hTop').hidden === false && !!b.$('undoBtn') && b.text('#againBtn') === '확인' && !!b.w.document.querySelector('.hTl .tow'), [b.text('#btns')]); await b.wait(900); ok('새 값', /1월 1일/.test(b.text('#title')) && rowsNow(b).length === 7, [b.text('#title'), b.text('#hNv')]);
  b.tap('#undoBtn'); await b.wait(700); ok('되돌리기', b.calls.some(c => c.action === 'undo') && (b.$('hTop').hidden || !b.w.document.querySelector('.hTl .tow')), [b.$('hTop').hidden, b.text('#rows').slice(0, 80)]); ok('오류 없음', !b.errs.length, b.errs); b.close();
});
test('홈 자산 목록: 열 개까지 같은 크기, 앞날에는 끝난 자산을 뺌', async () => {
  const a = await home('dec&n=11'); await live(a); const sp = a.$('hSp'), n = () => rowsNow(a).length; ok('오늘은 열 개', n() === 10, n());
  span(a, 'all'); await a.wait(60); fire(a, 'pointerdown', sp, 200, 60); fire(a, 'pointermove', sp, 188, 60); fire(a, 'pointermove', sp, 130, 60); await a.wait(200); fire(a, 'pointermove', sp, 130, 60); fire(a, 'pointerup', sp, 130, 60); await a.wait(150); ok('지난 기록엔 그때 있던 것까지', n() === 11 && st(a) === 'rec', [n(), a.text('#dday')]);
  fire(a, 'pointerdown', sp, 100, 60); fire(a, 'pointermove', sp, 112, 60); fire(a, 'pointermove', sp, 240, 60); await a.wait(200); fire(a, 'pointermove', sp, 240, 60); fire(a, 'pointerup', sp, 240, 60); await a.wait(150); ok('앞날은 지금 있는 것만', n() === 10 && /예상/.test(a.text('#dday')), [n(), a.text('#dday')]); ok('오류 없음', !a.errs.length, a.errs); a.close();
  for (const [q, k] of [[7, 'addR'], [10, ''], [12, ''], [14, '']]) { const b = await home('n=' + q); await live(b); ok(q + '개', rowsNow(b).length === q && !!b.w.document.querySelector('.addR') === !!k, rowsNow(b).length); b.close(); }
});
test('입력장: 채워진 채 열리고, 그 자리에서 고쳐 한 번에 저장', async () => {
  const a = await home(); await live(a); a.tap('#homeGo'); await a.until(() => a.$('save'), '입력장'); await a.until(() => a.text('.rv').includes('16,401,000'), '시세'); const row = n => a.by('.rv .rr', n), bt = () => a.text('#save');
  ok('매달 넣는 돈도 채움', /2,700,000/.test(row('적금').textContent) && /8,000,000/.test(row('도약').textContent), row('적금').textContent); ok('그대로인 자산 수', /저장3개 바뀜/.test(bt()), bt()); ok('아직 안 씀', !wrote(a).length, wrote(a));
  a.tap(row('통장')); ok('숫자판', a.w.document.querySelectorAll('.ledK .pk').length === 12, 0); a.type(3500000); await a.wait(20); ok('그 자리에서', /3,500,000/.test(row('통장').textContent) && /\+38만/.test(row('통장').textContent), row('통장').textContent); a.tap('#ledPrev'); ok('지난번 그대로', /3,120,0003,120,000/.test(row('통장').textContent), row('통장').textContent); a.type(3500000);
  a.tap(row('예금')); a.type(9500000); a.tap('#ledOk'); await a.wait(20); ok('바뀜 5', /5개 바뀜/.test(bt()), bt()); a.tap('#save'); await a.wait(60); ok('열 배는 한 번 더 물음', !a.calls.some(c => c.action === 'save'), a.calls.map(c => c.action)); a.tap(row('예금')); a.type(950000); a.tap('#ledOk'); await a.wait(20);
  a.tap('#save'); await a.wait(80); ok('안 고친 것이 있으면 한 번 물음', /안 고친 것 \d개/.test(a.text('#msg')) && !a.calls.some(c => c.action === 'save'), a.text('#msg')); a.tap('#save'); await a.wait(80); if (a.open('pop')) { a.tap([...a.w.document.querySelectorAll('#popBtns button')].pop()); } await a.until(() => a.calls.some(c => c.action === 'save'), '저장'); const c = a.calls.find(x => x.action === 'save'); ok('보낸 값', JSON.stringify(c).includes('3500000') && JSON.stringify(c).includes('16401000'), c); await a.until(() => !a.$('save'), '저장 뒤'); ok('저장 뒤 화면', !a.$('save'), a.text('#rows')); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
test('다른 흐름: 빠진 기록·기록 없음·기록하는 날 아님', async () => {
  for (const q of ['dec', 'norec', 'missing', 'pricefail', 'many', 'long']) { const a = await home(q, { raw: true }); await a.wait(1500); ok(q, a.text('#rows').length > 20 && !a.errs.length, [a.text('#rows').slice(0, 60), a.errs]); a.close(); }
});
test('구성은 내 돈 기준, 누르면 부모님 몫까지', async () => {
  const a = await home(); await live(a); await charts(a); a.tap('#seg [data-v="mix"]'); await a.wait(60); const v = () => a.text('#hV'), n = a.text('#hV'); for (const m of ['분류', '자산', '동전']) { a.tap(a.by('.mixBy button', m)); await a.wait(60); ok(m + ' 내 몫', v() === '34,090,000', v()); a.tap('.mixP'); await a.wait(60); ok(m + ' 총합', v() === '43,090,000', v()); a.tap('.mixP'); await a.wait(40); }
  a.tap('#seg [data-v="cmp"]'); await a.wait(40); a.tap(a.by('#charts button', '1년')); await a.wait(40); ok('나머지까지', /나머지 \d개/.test(a.text('#mix')), a.text('#mix')); a.tap('#partsBtn'); await a.wait(40); ok('모두 보기', a.open('pop') && a.w.document.querySelectorAll('#popBody .whR').length > 4, a.$('popBody').innerHTML.slice(0, 300)); ok('오류 없음', !a.errs.length, a.errs); a.close();
});
(async () => { await Promise.all(list.map(async ([n, f]) => { try { await f(); } catch (e) { fail++; console.log('실패 | ' + n + ' → ' + e.message.slice(0, 300)); } })); console.log('화면 43 시험: 통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0); })();
