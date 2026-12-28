/* 마구잡이 시험: 달을 건너뛰고, 시트를 손으로 고치고, 끊기고, 되돌리며 여러 달을 써도 시트와 화면이 어긋나지 않는지.
   돌리기: SRV=서버 폴더 node tests/node/fuzz.test.js [번수] [씨앗] */
'use strict';
const path = require('path'), boot = require('./boot.js'), SRV = process.env.SRV; if (!SRV) { console.log('SRV 없음: 건너뜀'); process.exit(0); }
const { Book, load, ASSETS } = require(path.join(SRV, 'tests/sheet.js')); const N = Number(process.argv[2] || 12), S0 = Number(process.argv[3] || 1);
const ymdOf = v => v === '' || v === undefined ? '' : v instanceof Date ? new Date(v.getTime() + 9 * 36e5).toISOString().slice(0, 10) : String(v);
const fmt = n => String(n).replace(/\B(?=(\d{3})+$)/g, ',');
(async () => { let bad = 0, saves = 0, skips = 0, undos = 0, moved = 0, lost = 0;
  for (let run = 0; run < N; run++) { let seed = S0 * 1000 + run; const rnd = () => { seed = (seed * 1103515245 + 12345) & 0x7fffffff; return seed / 0x7fffffff; }, pick = a => a[Math.floor(rnd() * a.length)];
    const b = new Book('2027-01-01'), l38 = [4, 5, 6, 7, 8, 9, 10].map(k => b.raw('기록', 38, k)).join(); let day = '2027-01-01', store = {}, idb, log = []; const rows = () => { const o = []; for (let r = 38; r < 60; r++) { const d = ymdOf(b.get('기록', r, 2)), v = [4, 5, 6, 7, 8, 9, 10].map(k => b.raw('기록', r, k)); o.push([d, v]); } return o; };
    try { for (let m = 0; m < 5; m++) {
      b.today = day; const c = load(b); let cut = rnd() < 0.25; const a = await boot('', { srv: c, store, idb, after: x => { if (x.action === 'save' && cut) { cut = false; lost++; return 'lost'; } return ''; } });
      await a.wait(150); const word = a.text('#homeGo'); log.push(day + ' ' + word); if (a.w.document.querySelector('.missB')) { skips++; }
      if (/입력하기|이어서/.test(word)) { a.tap('#homeGo'); await a.wait(120); if (a.$('gapNo')) { a.tap(pick(['#gapNo', '#gapYes'])); await a.wait(60); } const pb = a.open('pop') && a.by('#popBtns button', '나중에'); if (pb) { a.tap(pb); await a.wait(60); }
        if (!a.w.document.querySelector('.rv')) { a.tap('#toList'); await a.wait(60); }
        const want = {}; for (let k = 0; k < 1 + Math.floor(rnd() * 3); k++) { const rs = [...a.w.document.querySelectorAll('.rv .rr:not(.memo):not(.mat)')], r = pick(rs), nm = r.querySelector('.n').textContent.trim(), v = 10000 * Math.floor(100 + rnd() * 2500); r.click(); await a.wait(30); a.type(v); for (let z = 0; z < 2 && a.$('nextBtn'); z++) { a.tap('#nextBtn'); await a.wait(30); } want[nm] = v; }
        const hand = rnd() < 0.25; if (hand) { const p = c.plan_(c.load_()), r = p.row >= 0 ? c.load_().rows[p.row].sheetRow : 0; if (r) { b.put('기록', r, 8, 1234567); c.onEdit(); moved++; } }
        for (let z = 0; z < 12 && !/저장했어요/.test(a.text('#title')); z++) { if (a.$('askOk')) { a.tap('#askOk'); } else if (a.$('save') && !a.$('save').disabled) { a.tap('#save'); } await a.wait(90); }
        if (!/저장했어요/.test(a.text('#title'))) { throw new Error('저장 안 됨: ' + a.text('#msg') + ' | ' + a.text('#title')); } saves++;
        const seenV = {}; a.w.document.querySelectorAll('.rowB').forEach(x => { seenV[x.querySelector('.n') ? x.querySelector('.n').textContent.trim() : x.firstChild.textContent.trim()] = x.querySelector('.v').firstChild.textContent; });
        const R = rows().filter(x => x[1].filter(v => v !== '').length >= 5).pop(), names = ASSETS.slice(0, 7).map(x => x[0]); if (R[0] > day) { throw new Error('앞날에 적힘 ' + R[0]); }
        names.forEach((n, i) => { const w = want[n]; if (w !== undefined && R[1][i] !== w) { throw new Error(n + ' 시트 ' + R[1][i] + ' 넣은 값 ' + w); } if (seenV[n] && R[1][i] !== '' && seenV[n] !== fmt(R[1][i])) { throw new Error(n + ' 화면 ' + seenV[n] + ' 시트 ' + R[1][i]); } });
        const ds = rows().map(x => x[0]).filter(Boolean); if (ds.some((d, i) => i && d <= ds[i - 1])) { throw new Error('날짜 차례 ' + ds.join()); }
        const rec = rows().map(x => x[1].some(v => v !== '') && x[1].filter(v => v !== '').length >= 5); const last = rec.lastIndexOf(true); if (rec.slice(0, last).includes(false)) { throw new Error('빈 줄이 남음'); }
        if (rnd() < 0.2 && a.$('undoBtn')) { a.tap('#undoBtn'); await a.wait(250); undos++; if (/뒤 그 줄이|바뀌어서/.test(a.text('#msg'))) { throw new Error('되돌리기 거절 ' + a.text('#msg')); } }
      }
      if (a.errs.length) { throw new Error('화면 오류 ' + a.errs[0]); } if ([4, 5, 6, 7, 8, 9, 10].map(k => b.raw('기록', 38, k)).join() !== l38) { throw new Error('38줄이 바뀜'); }
      store = {}; const ls = a.w.localStorage; for (let i = 0; i < ls.length; i++) { store['pv22:' + ls.key(i)] = ls.getItem(ls.key(i)); } idb = a.w.indexedDB; a.close();
      const d = new Date(day + 'T00:00:00Z'); d.setUTCMonth(d.getUTCMonth() + pick([1, 1, 1, 2, 3])); day = d.toISOString().slice(0, 10); if (rnd() < 0.3) { day = day.slice(0, 8) + '0' + (2 + Math.floor(rnd() * 7)); }
    } } catch (e) { bad++; console.log('실패 씨앗 ' + (S0 * 1000 + run) + ' → ' + e.message + '\n   ' + log.join(' / ')); }
  }
  console.log('묶음 ' + N + ' · 저장 ' + saves + ' · 거른 달 ' + skips + ' · 손으로 고침 ' + moved + ' · 답 끊김 ' + lost + ' · 되돌림 ' + undos + ' · 실패 ' + bad); process.exit(bad ? 1 : 0); })();
