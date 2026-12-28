/* 다음 버전 눌러 보는 화면 만들기: node next/build.js → preview43/
   src/는 한 글자도 바꾸지 않아요. src/를 읽어 와서 patch.js의 자리만 바꾸고 next/src/의 새 조각을 끼운 뒤 preview43/에만 써요.
   저장 칸 이름 앞을 'pv43:'으로 따로 써서, 같은 주소의 실제 앱·preview22의 값과 섞이지 않아요. */
'use strict';
const fs = require('fs'), path = require('path'), T = require('../tools/build.js');
const ROOT = path.join(__dirname, '..'), at = (...p) => path.join(ROOT, ...p), read = p => fs.readFileSync(at(p), 'utf8');
const P = require('./patch.js'), OUT = 'preview43', V = 43;
const swap = (s, a, b, why) => { const n = s.split(a).length - 1; if (n !== 1) { throw new Error('바꿀 자리가 ' + n + '곳: ' + why + ' | ' + a.slice(0, 80)); } return s.replace(a, () => b); };
const patched = (f, s) => (P[f] || []).reduce((x, [a, b]) => swap(x, a, b, f), s);
Object.keys(P).forEach(f => { if (!fs.existsSync(at('src', f))) { throw new Error('src/에 없는 조각: ' + f); } });
const old = fs.readdirSync(at('src')).filter(f => /^\d\d-.*\.js$/.test(f)).map(f => [f, patched(f, read('src/' + f))]);
const add = fs.readdirSync(at('next/src')).filter(f => /^\d\d[a-z]-.*\.js$/.test(f)).map(f => [f, read('next/src/' + f)]);
const all = old.concat(add).sort((a, b) => a[0] < b[0] ? -1 : 1), note = '/* 자산 기록 다음 버전 미리보기 · next/build.js가 만들어요 */\n';
let js = all.map(x => x[1]).join('\n'); js = swap(js, "(window.__pvIsolated ? 'pv22:' : '')", "'pv43:'", '저장 칸');
const css = read('src/app.css') + '\n' + read('next/src/next.css') + '\n' + read('next/src/ui.css') + '\n' + read('next/src/colors.css'), demo = patched('demo.js', read('src/demo.js'));
const outJs = note + T.slimJs(js), outCss = note + T.slimCss(css);
const tag = V + '.' + require('crypto').createHash('sha256').update(outJs + outCss + demo).digest('hex').slice(0, 6);
const html = T.previewHtml(require('./html.js')(read('src/index.html')).replace(/\?v=\d+/g, '?v=' + V), V, tag).replace('화면 43 미리보기', '다음 버전 미리보기');
fs.mkdirSync(at(OUT), { recursive: true }); const w = (f, s) => fs.writeFileSync(at(OUT, f), s);
w('app.js', outJs); w('app.css', outCss); w('demo.js', demo); w('index.html', html); w('version.json', JSON.stringify({ version: V, date: '2026-12-28' }) + '\n');
w('pvinit.js', read('preview22/pvinit.js').split("'pv22:'").join("'pv43:'")); ['config.js', 'size.html'].forEach(f => w(f, read('preview22/' + f))); ['theme.js', 'lock.js'].forEach(f => w(f, read(f)));
if (!read(OUT + '/config.js').includes('preview-only')) { throw new Error('진짜 서버를 가리켜요'); }
if (/pv22:/.test(outJs + read(OUT + '/pvinit.js'))) { throw new Error('저장 칸 이름이 섞였어요'); }
console.log('preview43 · app.js ' + outJs.length + '자(지금 ' + read('app.js').length + ') · app.css ' + outCss.length + '자');
