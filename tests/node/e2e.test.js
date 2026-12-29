/* 앱 ↔ 진짜 서버 코드 ↔ 가짜 시트를 끝까지 이어 붙인 시험.
   돌리기: SRV=서버 폴더(src, tests가 든 곳) node tests/node/e2e.test.js */
'use strict';
const path = require('path'), boot = require('./boot.js'), SRV = process.env.SRV;
if (!SRV) { console.log('SRV(서버 폴더)가 없어서 건너뜀'); process.exit(0); }
const { Book, load, diff, ASSETS, MARK, ymd } = require(path.join(SRV, 'tests/sheet.js'));
let pass = 0, fail = 0; const only = process.argv[2] || '';
const eq = (n, g, e) => { const ok = JSON.stringify(g) === JSON.stringify(e); ok ? pass++ : fail++; if (!ok || process.env.V) { console.log((ok ? '통과' : '실패') + ' | ' + n + (ok ? '' : ' → ' + JSON.stringify(g) + ' (기대 ' + JSON.stringify(e) + ')')); } };
const has = (n, s, t) => { const ok = String(s).includes(t); ok ? pass++ : fail++; if (!ok || process.env.V) { console.log((ok ? '통과' : '실패') + ' | ' + n + (ok ? '' : ' → "' + s + '"에 "' + t + '" 없음')); } };
const tests = []; const test = (n, f) => { if (n.includes(only)) { tests.push([n, f]); } };
const ROW = (b, r) => [4, 5, 6, 7, 8, 9, 10].map(k => b.raw('기록', r, k)), DATE = (b, r) => { const d = b.get('기록', r, 2); return d === '' ? '' : new Date(d.getTime() + 9 * 36e5).toISOString().slice(0, 10); };
const L38 = [2500000, 11000000, 4000000, 9000000, 1900000, 19000000, 16000000], N7 = ASSETS.slice(0, 7).map(a => a[0]);
const start = async (day, opt) => { opt = opt || {}; const b = opt.b || new Book(day), c = load(b, null, opt.dir); if (opt.dir) { c.verifySession_ = () => ({ ok: true, sid: 'x', pinUsed: true }); } const a = await boot(opt.q || '', Object.assign({ srv: c }, opt)); return { a, b, c }; };
/* 화면에서 하는 일 */
const go = async a => { a.tap('#homeGo'); await a.wait(80); for (let i = 0; i < 3 && a.open('pop'); i++) { const b = a.$('gapNo') || a.by('#popBtns button', '아니'); if (!b) { break; } a.tap(b); await a.wait(60); } };
const review = async a => { if (a.$('ledOk')) { a.tap('#ledOk'); await a.wait(40); } };
const put = async (a, name, v) => { await review(a); const r = [...a.w.document.querySelectorAll('.rr .n')].find(x => x.textContent.trim().startsWith(name.replace(/\(.*/, ''))); a.tap(r.parentNode, name); await a.wait(40); a.type(v); a.tap('#ledOk'); await a.wait(40); };
const saidOk = a => /저장했어요/.test(a.text('#title') + a.text('#dday')); /* 저장하면 홈으로 와서 날짜 아래에 */
const save = async (a, n) => { await review(a); for (let i = 0; i < (n || 3); i++) { if (a.$('save') && !a.$('save').disabled) { a.tap('#save'); } await a.wait(60); if (a.open('pop')) { return 'pop'; } } await a.until(() => saidOk(a), '저장'); await a.wait(120); return 'ok'; };
const backHome = async a => { a.tap('#homeBtn'); await a.until(() => a.$('homeGo'), '홈'); };

test('1월 1일 저장 → 되돌리기 → 시트가 처음과 같음', async () => {
  const { a, b } = await start('2027-01-01'), s0 = b.snap(); has('다음 기록일', a.$('homeGo').getAttribute('aria-label'), '1월 1일'); await go(a); await put(a, N7[0], 2600000); await put(a, N7[1], 11500000); eq('저장', await save(a), 'ok');
  eq('바뀐 칸', [ROW(b, 39).slice(0, 2), b.raw('기록', 39, MARK)], [[2600000, 11500000], '앱']); eq('12/16 줄은 그대로', ROW(b, 38), L38);
  a.tap('#undoBtn'); await a.until(() => b.raw('기록', 39, MARK) !== '앱', '되돌림'); await a.wait(100); eq('되돌린 뒤 시트', diff(s0, b.snap()), []); eq('오류 없음', a.errs, []); a.close();
});
test('두 달 거르고 3월 1일에 기록 → 빈 줄 없이 그 줄 날짜가 3/1로, 1월·2월에는 아무것도 안 씀', async () => {
  const { a, b } = await start('2027-03-01'); has('다음 기록일', a.$('homeGo').getAttribute('aria-label'), '3월 1일'); await go(a); await put(a, N7[0], 3000000); await review(a); a.tap('#save'); await a.wait(60); has('저장 전에 알림', a.text('#msg'), '건너뜀');
  eq('저장', await save(a), 'ok'); eq('39줄 날짜·값', [DATE(b, 39), b.raw('기록', 39, 4), DATE(b, 40)], ['2027-03-01', 3000000, '2027-04-01']); eq('저장한 그날에 섬', /3월 1일/.test(a.text('#title')), true);
  a.tap('#undoBtn'); await a.until(() => DATE(b, 39) === '2027-01-01', '날짜도 되돌림'); eq('40줄', DATE(b, 40), '2027-02-01'); eq('오류 없음', a.errs, []); a.close();
});
test('빠진 기록 먼저 넣기: 1월 1일을 고르면 그 줄에 그대로', async () => {
  const { a, b } = await start('2027-03-01'); a.tap(a.by('#rows button', '빠진')); await a.wait(200); const p = a.by('#popBody button, .sheet button, #rows button', '1월 1일'); if (p && a.w.document.querySelector('.rv') === null ) { a.tap(p); await a.wait(200); }
  for (let i = 0; i < 3 && a.$('gapNo'); i++) { a.tap('#gapNo'); await a.wait(60); } has('날짜', a.text('#title'), '1월 1일'); await put(a, N7[0], 2700000); eq('저장', await save(a), 'ok'); eq('39줄', [DATE(b, 39), b.raw('기록', 39, 4), DATE(b, 40)], ['2027-01-01', 2700000, '2027-02-01']); eq('오류 없음', a.errs, []); a.close();
});
test('앱을 보는 사이 시트가 바뀜 → 쓰지 않고 알리고, 다시 누르면 저장', async () => {
  const { a, b } = await start('2027-01-01'); await go(a); await put(a, N7[0], 2600000); b.put('기록', 39, 8, 7777777); await review(a); a.tap('#save'); await a.wait(50); if (!a.$('save').disabled) { a.tap('#save'); }
  await a.until(() => /시트에서 바뀌었어요/.test(a.text('#msg')), '알림'); has('어느 자산', a.text('#msg'), '마예금 7,777,777'); eq('아직 안 씀', [b.raw('기록', 39, 4), b.raw('기록', 39, 8)], ['', 7777777]); has('적은 값은 그대로', a.text('.rv'), '2,600,000');
  eq('다시 저장', await save(a), 'ok'); eq('적은 값 들어감', b.raw('기록', 39, 4), 2600000); eq('오류 없음', a.errs, []); a.close();
});
test('답이 끊긴 저장(시트엔 적힘) → 저장된 걸로 알아봄', async () => {
  let once = 0; const { a, b } = await start('2027-01-01', { after: x => x.action === 'save' && !once++ ? 'lost' : '' }); await go(a); await put(a, N7[0], 2600000); eq('저장', await save(a), 'ok'); eq('한 번만 씀', [once, b.raw('기록', 39, 4)], [1, 2600000]); eq('오류 없음', a.errs, []); a.close();
});
test('크게 늘면 더 넣은 돈을 묻고, 적은 돈은 서버에 남고, 새 폰에서도 같은 풀이', async () => {
  const { a, b, c } = await start('2027-01-01'); await go(a); await put(a, N7[1], 13000000); await review(a); let r = ''; for (let i = 0; i < 3 && r !== 'pop'; i++) { a.tap('#save'); await a.wait(60); r = a.open('pop') ? 'pop' : ''; }
  eq('물음', [r, a.text('#popT')], ['pop', '더 넣은 돈이 있나요?']); a.tap(a.by('#popBody button', '나코인')); await a.wait(60); a.set('#flowIn', '1500000'); a.tap('#flowOk'); await a.wait(60); a.tap('#askOk'); await a.wait(60); if (!saidOk(a)) { await save(a); }
  eq('서버에 남음', b.props['flow:2027-01-01'], JSON.stringify({ 나코인: 1500000 })); const s1 = a.$('hWhy').getAttribute('aria-label'); eq('오류 없음', a.errs, []); a.close();
  const n = await start('2027-01-01', { b }); n.a.tap('#chartBtn'); await n.a.wait(400); const D = c.storeRead_(); eq('새 폰에도 옴', D.flows, { '2027-01-01': { 나코인: 1500000 } }); if (process.env.PLAN !== '1') { has('저장 뒤 풀이에 넣은 돈', s1, '넣은 돈'); } /* 화면 49는 큰 숫자 아래가 기간에 바뀐 돈이고, 넣은 돈은 통계 ⋯에 있어요 */ eq('오류 없음(새 폰)', n.a.errs, []); n.a.close();
});
const again = async a => { a.tap('#btns .nav button', '이 날짜 다시'); await a.wait(120); }; /* 저장한 뒤 화살표: 그 날짜 다시 고치기 */
test('고친 이력 → 전 값으로 고치기', async () => {
  const { a, b } = await start('2027-01-01'); await go(a); await put(a, N7[0], 2600000); await save(a); await again(a);
  await put(a, N7[0], 2650000); await save(a); eq('고친 값', b.raw('기록', 39, 4), 2650000); a.tap('#menuBtn'); a.tap('#mHist'); await a.until(() => a.w.document.querySelector('.hsC'), '이력'); has('이력 줄', a.text('.hsC'), '2,600,000 → 2,650,000');
  a.tap(a.by('.hsC button', '전 값')); await a.wait(200); has('전 값 채움', a.text('.rv'), '2,600,000'); eq('아직 시트는 그대로', b.raw('기록', 39, 4), 2650000); eq('저장', await save(a), 'ok'); eq('시트가 전 값', b.raw('기록', 39, 4), 2600000); eq('오류 없음', a.errs, []); a.close();
});
const manage = async a => { a.tap('#menuBtn'); a.tap('#mAssets'); await a.wait(150); };
test('자산 고치기: 이름·분류·매달 넣는 돈', async () => {
  const { a, b } = await start('2027-01-01'); const s0 = b.snap(); await manage(a); a.tap(a.w.document.querySelector('[aria-label="바청약 고치기"]'), '바청약 줄'); await a.wait(80);
  a.set('#mgName', '새청약'); a.set('#mgMon', '300000'); a.tap(a.by('#mgBtns button', '저장')); await a.until(() => /고쳤어요/.test(a.text('#mgMsg')), '고침');
  const L = b.sheets['자산목록']; const row = [2, 3, 4, 5, 6, 7, 8].find(r => b.raw('자산목록', r, 1) === '새청약'); eq('시트 이름', row, 7); eq('바뀐 칸은 자산목록 두 칸뿐', diff(s0, b.snap()).map(k => k.replace(/,.*/, '')), ['자산목록!7', '자산목록!7']); has('목록', a.text('#mgBody'), '새청약'); has('매달', a.text('#mgBody'), '매달 +30만');
  a.tap('#mgClose'); await a.wait(80); await go(a); await put(a, '새청약', 19300000); eq('바뀐 이름으로 저장', [await save(a), b.raw('기록', 39, 9)], ['ok', 19300000]); eq('오류 없음', a.errs, []); a.close();
});
test('자산 더하기: 이미 적은 날부터면 그날 금액도, 그리고 취소하면 처음과 같음', async () => {
  const { a, b } = await start('2027-01-01'), s0 = b.snap(); await manage(a); a.tap(a.by('#mgBtns button', '자산 더하기')); await a.wait(60); a.set('#mgName', '새적금'); a.tap(a.by('#mgBody .chip', '적금')); await a.wait(30); a.tap(a.by('#mgBody .chip', '전부')); await a.wait(30);
  a.set('#mgStart', '2026-12-16'); await a.wait(40); a.tap(a.by('#mgBtns button', '다음')); await a.wait(40); has('금액을 물음', a.text('#mgBody'), '금액'); eq('안 적으면 못 넘어감', !!a.$('mgVal'), true); a.set('#mgVal', '500000'); a.set('#mgMon', '100000'); a.tap(a.by('#mgBtns button', '다음')); await a.wait(60);
  has('확인 화면', a.text('#mgBody'), '500,000원'); a.tap(a.by('#mgBtns button', '더하기')); await a.until(() => /더했어요/.test(a.text('#mgMsg')), '더함'); eq('그날 칸에 값', b.raw('기록', 38, 13), 500000); eq('다른 값 그대로', ROW(b, 38), L38);
  a.tap(a.by('#mgBody .mgB', '추가 취소')); await a.wait(40); a.tap(a.by('#mgBody .mgB', '한 번 더')); await a.until(() => /취소했어요/.test(a.text('#mgMsg')), '취소'); eq('취소 뒤 시트', diff(s0, b.snap()), []); eq('오류 없음', a.errs, []); a.close();
});
test('자산 빼기 → 되돌리기', async () => {
  const { a, b } = await start('2027-01-01'), s0 = b.snap(); await manage(a); a.tap(a.w.document.querySelector('[aria-label="마예금 고치기"]')); await a.wait(60); a.tap(a.by('#mgBody button', '이 자산 빼기')); await a.wait(60); a.tap(a.by('#mgBtns .save', '빼기')); await a.until(() => a.open('mgToast'), '뺌'); eq('종료일', !!b.raw('자산목록', 6, 6), true);
  a.tap(a.by('#mgToast button', '되돌리기')); await a.until(() => !b.raw('자산목록', 6, 6), '되살림'); await a.wait(80); eq('시트 그대로', diff(s0, b.snap()), []); eq('오류 없음', a.errs, []); a.close();
});
const pin = async (a, p) => { for (const c of p) { a.tap([...a.w.document.querySelectorAll('#pad button')].find(b => b.textContent.trim() === c)); } };
test('인터넷 없이 저장 → 폰에 맡기기 → 그사이 시트가 바뀌면 올리지 않고 물음', async () => {
  let off = false; const { a, b, c } = await start('2027-01-01', { q: 'lock', raw: true, net: x => off }); await a.until(() => a.open('lock'), '비밀번호'); await pin(a, '135791'); await a.wait(400); if (/한 번 더/.test(a.text('#lockT'))) { await pin(a, '135791'); }
  await a.until(() => a.$('homeGo') && !a.$('homeGo').disabled && !a.open('lock') || (a.$('lockAlt').textContent === '다음에' && (a.tap('#lockAlt'), false)), '홈', 15000); await go(a); await put(a, N7[0], 2600000); off = true; await review(a); for (let i = 0; i < 40 && a.w.localStorage.getItem('asset.qn') !== '1'; i++) { const z = a.$('save'); if (z && !z.disabled) { a.tap(z); } await a.wait(60); } eq('폰에 맡김', a.w.localStorage.length > 0 && /맡겼어요/.test(a.text('#msg') + a.text('#title')), true); eq('시트엔 아직', b.raw('기록', 39, 4), '');
  /* 앱을 닫았다 다시 열기(같은 폰): 그사이 시트의 한 칸이 바뀌어 있음 → 그 자산을 짚어 묻고, 바뀐 게 없으면 올림 */
  const store = {}, ls = a.w.localStorage; for (let i = 0; i < ls.length; i++) { store['pv43:' + ls.key(i)] = ls.getItem(ls.key(i)); } const idb = a.w.indexedDB; a.close(); off = false;
  const reopen = async () => { const n = await start('2027-01-01', { b, q: 'lock', raw: true, store, idb }); await n.a.until(() => n.a.open('lock'), '잠금'); await pin(n.a, '135791'); await n.a.until(() => n.a.open('qBox'), '맡긴 기록 창'); return n.a; };
  b.put('기록', 39, 8, 7777777); c.onEdit(); const x = await reopen(); has('바뀐 날은 덮어쓰지 않음', x.text('#qL'), '바뀌었어요'); eq('시트 그대로', b.raw('기록', 39, 4), ''); x.close(); b.put('기록', 39, 8, ''); c.onEdit();
  const y = await reopen(); y.tap(y.by('#qBox button', '올리기')); await y.until(() => b.raw('기록', 39, 4) === 2600000, '올림'); await y.wait(300); eq('다 올리면 비움', y.w.localStorage.getItem('asset.qn'), null); eq('오류 없음', [a.errs, x.errs, y.errs], [[], [], []]); y.close();
});
if (process.env.SRV20) {
  test('새 앱 + 지금 서버(20): 저장·되돌리기·자산 관리', async () => {
    const { a, b } = await start('2027-01-01', { dir: process.env.SRV20 }), s0 = b.snap(); await go(a); await put(a, N7[0], 2600000); eq('저장', await save(a), 'ok'); eq('시트', b.raw('기록', 39, 4), 2600000); a.tap('#undoBtn'); await a.until(() => b.raw('기록', 39, 4) === '', '되돌림'); await a.wait(80); eq('시트 그대로', diff(s0, b.snap()), []);
    a.tap('#menuBtn'); a.tap('#mHist'); await a.wait(60); has('이력은 새 서버부터', a.text('#popBody'), '새 버전'); eq('오류 없음', a.errs, []); a.close();
  });
}
if (process.env.APP41) {
  test('옛 앱(41) + 새 서버(21): 저장·되돌리기', async () => {
    const { a, b } = await start('2027-01-01', { app: process.env.APP41 }), s0 = b.snap(); await go(a); await put(a, N7[0], 2600000); eq('저장', await save(a), 'ok'); eq('시트', b.raw('기록', 39, 4), 2600000); a.tap('#undoBtn'); await a.until(() => b.raw('기록', 39, 4) === '', '되돌림'); await a.wait(80); eq('시트 그대로', diff(s0, b.snap()), []); eq('오류 없음', a.errs, []); a.close();
  });
}
(async () => { for (const [n, f] of tests) { const f0 = fail; try { await f(); } catch (e) { fail++; console.log('실패 | ' + n + ' → ' + (e.stack || e).split('\n').slice(0, 3).join(' ')); } console.log((fail === f0 ? 'O ' : 'X ') + n); } console.log('\n통과 ' + pass + ' · 실패 ' + fail); process.exit(fail ? 1 : 0); })();
