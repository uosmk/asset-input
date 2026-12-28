/* 셈 규칙 시험: node tests/rules/rules.test.js (바깥 프로그램 없이 node만). 이름과 금액은 모두 지어낸 값이에요 */
'use strict';
const assert = require('assert'), L = require('./load.js')(), R = L.RULES;
const A = o => Object.assign({ name: '가', cat: '적금', ratio: 1, ratioDate: '', ratio2: 1, excl: 0, start: '2024-01-01', end: '', monthly: 0, mons: [] }, o);
const W = 10000, WARN = { ratio: 2, minDiff: 100000, zeroFrom: 100000 };
const J = (a, v, p, set, due) => { const j = R.jump(a, v, p, set === undefined ? null : set, due || 0, WARN); return j && j.k; };
let n = 0, bad = 0;
const t = (name, f) => { n++; try { f(); } catch (e) { bad++; console.log('✗ ' + name + '\n   ' + e.message.split('\n').slice(0, 6).join('\n   ')); } };
const same = (a, b) => assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), b);

t('종류: 분류와 이름으로 알아봐요', () => {
  [['부채', '카드', 'debt'], ['대출', '학자금', 'debt'], ['코인', '아무거나', 'coin'], ['기타', '비트코인', 'coin'], ['현금', '통장', 'cash'], ['투자', '주식', 'invest'], ['적금', '가', 'save'], ['군', '나', 'save'], ['', '다', 'etc']].forEach(x => assert.strictEqual(L.kindOf({ cat: x[0], name: x[1] }).id, x[2], x.join()));
  assert(L.isSteady({ cat: '현금', name: '예금 통장' })); assert(!L.isSteady({ cat: '현금', name: '파킹 통장' })); assert(!L.isSteady({ cat: '투자', name: '공제 주식' }));
});
/* 1번 만기 이자 */
t('만기: 이자만 번 돈으로 남아요', () => {
  const a = A({ end: '2027-01-20' }), p = 1000 * W, gain = 57 * W, f = R.endFlow(p, gain), q = R.split(a, p, null, '2027-01-01', '2027-02-01', f);
  assert.strictEqual(q.dep, -(p + gain)); assert.strictEqual(q.mkt, gain); assert.strictEqual(q.chg, -p);
  const b = R.split(A({ cat: '현금', name: '통장' }), 100 * W, 1157 * W, '2027-01-01', '2027-02-01', 1057 * W);
  assert.strictEqual(q.dep + b.dep, 0, '옮긴 돈은 넣은 돈이 아니에요'); assert.strictEqual(q.mkt + b.mkt, gain);
});
t('만기: 나눈 자산은 이자도 내 몫만', () => { const q = R.split(A({ ratio: 0.5 }), 200, null, '2027-01-01', '2027-02-01', R.endFlow(200, 40)); assert.strictEqual(q.mkt, 20); assert.strictEqual(q.dep, -120); });
t('만기: 빼고 셈하는 금액이 있어도 합이 맞아요', () => { const q = R.split(A({ excl: 50 }), 200, null, '2027-01-01', '2027-02-01', R.endFlow(200, 40)); assert.strictEqual(q.chg, -150); assert.strictEqual(q.dep + q.shr + q.mkt, q.chg); });
t('만기: 이자 어림', () => { assert.strictEqual(R.gainGuess(1057, 1000, 0), 57); assert.strictEqual(R.gainGuess(1080, 1000, 55), 25); assert.strictEqual(R.gainGuess(900, 1000, 0), 0); });
/* 2번 몫 바뀜 */
t('몫이 바뀌면 시세가 아니라 따로 나와요', () => {
  const a = A({ ratio: 1, ratioDate: '2027-02-01', ratio2: 0.5 }), q = R.split(a, 1000, 1100, '2027-01-01', '2027-02-01', 80);
  same(q, { chg: -450, dep: 40, shr: -500, mkt: 10 });
});
t('몫이 바뀐 다음 달부터는 0', () => assert.strictEqual(R.split(A({ ratio: 1, ratioDate: '2027-02-01', ratio2: 0.5 }), 1000, 1100, '2027-02-01', '2027-03-01', 80).shr, 0));
t('끝난 자산에는 몫 바뀜이 없어요', () => { const q = R.split(A({ ratio: 1, ratioDate: '2027-02-01', ratio2: 0.5 }), 1000, null, '2027-01-01', '2027-02-01', -1000); same(q, { chg: -1000, dep: -1000, shr: 0, mkt: 0 }); });
t('셋을 더하면 늘 변화와 같아요(무작위 2만 번)', () => {
  let s = 7; const r = k => (s = (s * 48271) % 2147483647) % k;
  for (let i = 0; i < 20000; i++) {
    const a = A({ cat: ['적금', '현금', '투자', '부채', '코인', '기타'][r(6)], ratio: [1, 0.5, 0.7][r(3)], ratioDate: r(3) ? '' : '2027-02-01', ratio2: [0.3, 0.5, 1][r(3)], excl: r(4) ? 0 : 300, monthly: r(2) ? r(100) : 0 });
    const neg = L.isDebt(a) ? -1 : 1, p = r(8) ? neg * r(5000) : null, v = r(8) || p === null ? neg * r(5000) : null, f = r(2) ? r(900) - 450 : R.autoFlow(a, p, v, '2027-01-01', '2027-02-01', null), q = R.split(a, p, v, '2027-01-01', '2027-02-01', f);
    assert(Math.abs(q.dep + q.shr + q.mkt - q.chg) < 1e-6); assert(Math.abs(q.chg - (L.selfPart(a, v || 0, '2027-02-01') - L.selfPart(a, p || 0, '2027-01-01'))) < 1e-6);
  }
});
/* 3번 매달 넣는 자산 */
t('매달 넣는 자산도 더 넣은 돈을 물어요', () => {
  const a = A({ monthly: 50 * W }); assert.strictEqual(R.due(a, '2027-01-01', '2027-02-01', null), 50 * W);
  assert(!R.askMore(a, 1000 * W, 1050 * W, 50 * W)); assert(!R.askMore(a, 1000 * W, 1053 * W, 50 * W)); assert(R.askMore(a, 1000 * W, 1150 * W, 50 * W));
  const c = A({ cat: '투자' }); assert(!R.askMore(c, 1000 * W, 1100 * W, 0)); assert(R.askMore(c, 1000 * W, 1160 * W, 0)); assert(!R.askMore(A({ cat: '현금' }), 1000 * W, 5000 * W, 0));
});
t('적금이 줄거나 덜 늘면 뺀 돈·덜 넣은 돈', () => {
  const a = A({ monthly: 50 }), f = (p, v) => R.autoFlow(a, p, v, '2027-01-01', '2027-02-01', null);
  assert.strictEqual(f(1000, 1055), 50); assert.strictEqual(f(1000, 1020), 20); assert.strictEqual(f(1000, 900), -100);
  assert.strictEqual(R.autoFlow(A({ cat: '투자', monthly: 50 }), 1000, 900, '2027-01-01', '2027-02-01', null), 50, '투자는 떨어질 수 있어요');
});
/* 7번 크게 바뀜 */
t('적금이 줄면 두 배가 아니어도 물어요', () => { const a = A({ monthly: 50 * W }); assert.strictEqual(J(a, 950 * W, 1000 * W, undefined, 50 * W), 'less'); assert.strictEqual(J(a, 1050 * W, 1000 * W, undefined, 50 * W), null); assert.strictEqual(J(a, 105 * W, 1050 * W, undefined, 50 * W), 'less'); });
t('적금 자리수 실수', () => { const a = A({ monthly: 50 * W }); assert.strictEqual(J(a, 10500 * W, 1000 * W, undefined, 50 * W), 'more'); assert.strictEqual(J(a, 1300 * W, 1000 * W, undefined, 50 * W), 'more'); });
t('적어 둔 넣은 돈으로 설명되면 안 물어요', () => { const a = A({}); assert.strictEqual(J(a, 500 * W, 1000 * W, -500 * W), null); assert.strictEqual(J(a, 3000 * W, 1000 * W, 2000 * W), null); assert.strictEqual(J(A({ cat: '투자' }), 3000 * W, 1000 * W, 2000 * W), null); });
t('빚은 크기로 봐요', () => { const a = A({ cat: '부채' }); assert.strictEqual(J(a, -500 * W, -100 * W), 'up'); assert.strictEqual(J(a, -90 * W, -100 * W), null); assert.strictEqual(J(a, 0, -100 * W), 'zero'); });
t('0원과 처음 값', () => { assert.strictEqual(J(A({}), 0, 100 * W), 'zero'); assert.strictEqual(J(A({}), 0, 100 * W, -100 * W), null); assert.strictEqual(J(A({}), 5, null), null); });
/* 6번 목표 */
const MO = 30.4375 * 86400000, pts = k => Array.from({ length: 13 }, (_, i) => [i * MO, 1000 + i * k]);
t('목표: 늘어난 빠르기 그대로', () => { const e = R.eta(pts(100), 2800, [], null); assert.strictEqual(e.k, 'ok'); assert(Math.abs(e.a / MO - 18) < 0.01); assert(!e.cut); });
t('목표: 적금이 끝나면 늦어져요', () => { const e = R.eta(pts(100), 2800, [{ m: 50, s: 0, e: 14 * MO }], null); assert(e.cut); assert(Math.abs(e.a / MO - 22) < 0.01, String(e.a / MO)); });
t('목표: 이미 끝난 적금은 빼요', () => { const e = R.eta(pts(100), 2800, [{ m: 50, s: -99 * MO, e: 12 * MO }], null); assert(Math.abs(e.a / MO - 24) < 0.01, String(e.a / MO)); });
t('목표: 적금뿐이었으면 멈춤', () => { assert.strictEqual(R.eta(pts(100), 2800, [{ m: 100, s: 0, e: 12 * MO }], null).k, 'stop'); assert.strictEqual(R.eta(pts(100), 2800, [{ m: 100, s: 0, e: 14 * MO }], null).k, 'stop'); });
t('목표: 매달 모을 돈을 정하면 그 돈으로', () => { const e = R.eta(pts(100), 2800, [], 60); assert(Math.abs(e.a / MO - 22) < 0.01); assert(e.plan); });
t('목표: 그 밖의 답', () => { assert.strictEqual(R.eta(pts(100), 900, [], null).k, 'done'); assert.strictEqual(R.eta(pts(100).slice(0, 2), 9000, [], null).k, 'few'); assert.strictEqual(R.eta(pts(-1), 9000, [], null).k, 'flat'); assert.strictEqual(R.eta(pts(1), 90000, [], null).k, 'far'); assert.strictEqual(R.eta([], 1, [], null).k, ''); });
/* 24·28번 */
t('여덟 개를 넘으면 큰 일곱 개', () => { same(R.topIdx([1, 9, 3, 8, 2, 7, 6, 5, 4], 8), { keep: [1, 3, 5, 6, 7, 8, 2], rest: [4, 0] }); same(R.topIdx([1, 2], 8), { keep: [0, 1], rest: [] }); });
t('넣은 돈에 견준 번 돈', () => { same(R.roi([{ p: 100, v: 130, f: 20 }, { p: 130, v: 120, f: -20 }]), { base: 120, gain: 20, pct: 20 / 120 * 100 }); assert.strictEqual(R.roi([]), null); });
/* 옛 셈과 견주기: 몫이 안 바뀌고 만기 이자를 안 적은 기록은 화면 42와 같아야 해요(적금이 모자라게 늘어난 때만 일부러 다름) */
t('옛 기록은 화면 42와 똑같이 셈해요(무작위 2만 번)', () => {
  const old = (a, p, v, from, date, set) => { const cash = /현금|통장|입출금/.test(a.cat), f = set !== null ? set : !p || !v ? (v || 0) - (p || 0) : cash ? v - p : L.monAt(a, date) > 0 && L.active(a, date) ? L.monAt(a, date) * L.paidTimes(a, from, date, null) : 0; const chg = L.selfPart(a, v || 0, date) - L.selfPart(a, p || 0, from); const dep = f === (v || 0) - (p || 0) ? chg : f * a.ratio; return { chg, dep, mkt: chg - dep }; };
  let s = 11, diff = 0; const r = k => (s = (s * 48271) % 2147483647) % k;
  for (let i = 0; i < 20000; i++) {
    const a = A({ cat: ['적금', '현금', '투자', '코인', '기타'][r(5)], ratio: [1, 0.5][r(2)], monthly: r(2) ? r(300) : 0, end: r(4) ? '' : '2027-05-10' }), p = r(9) ? 1 + r(5000) : null, v = r(9) || p === null ? 1 + r(5000) : null, set = r(3) ? null : r(900) - 450;
    const from = ['2027-01-01', '2026-12-16', '2026-11-30'][r(3)], f = set !== null ? set : R.autoFlow(a, p, v, from, '2027-02-01', null), q = R.split(a, p, v, from, '2027-02-01', f), o = old(a, p, v, from, '2027-02-01', set);
    if (Math.abs(q.dep - o.dep) > 1e-6 || Math.abs(q.mkt - o.mkt) > 1e-6) { diff++; const due = R.due(a, from, '2027-02-01', null); assert(set === null && a.cat === '적금' && v - p < due, JSON.stringify([a, p, v, set, q, o])); }
  }
  assert(diff > 100);
});
t('날짜 셈', () => { assert.strictEqual(L.monthsBetween('2027-01-31', '2027-02-28'), 1); assert.strictEqual(L.monthsBetween('2026-12-16', '2027-01-01'), 0); assert.strictEqual(L.paidTimes({ name: '가', start: '2024-01-01' }, '2026-12-16', '2027-01-01', ['가']), 1); assert.strictEqual(L.daysBetween('2026-12-16', '2027-01-01'), 16); });
console.log(bad ? bad + '개 실패 / ' + n : '셈 규칙 ' + n + '개 모두 통과'); process.exit(bad ? 1 : 0);
