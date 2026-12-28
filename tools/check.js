/* 올리기 전 확인. 통과하지 못하면 1로 끝나요. 바깥 프로그램 없이 node와 git만 써요.
   쓰는 법: node tools/check.js            (늘 보는 것: 문법, 셈 시험, 미리보기가 src/와 같은지, 비밀값)
            node tools/check.js --live 기준  (기준 커밋 뒤로 실제 앱 파일이 바뀌었으면, 버전을 올려 도구로 만든 것인지도) */
'use strict';
const fs = require('fs'), path = require('path'), cp = require('child_process'), B = require('./build.js');
const ROOT = path.join(__dirname, '..'), read = f => fs.readFileSync(path.join(ROOT, f), 'utf8'), git = (...a) => cp.execFileSync('git', a, { cwd: ROOT, encoding: 'utf8' });
const LIVE = ['app.js', 'app.css', 'index.html', 'version.json', 'config.js', 'theme.js', 'lock.js', 'manifest.webmanifest'], bad = [], ok = [];
const test = (name, f) => { try { f(); ok.push(name); } catch (e) { bad.push(name + ': ' + String(e && e.message || e).split('\n').slice(0, 3).join(' ')); } }, must = (c, m) => { if (!c) { throw new Error(m); } };
const b = B.build();
test('문법', () => { ['app.js', 'lock.js', 'theme.js', 'preview43/app.js', 'preview43/demo.js', 'preview43/pvinit.js'].forEach(f => cp.execFileSync(process.execPath, ['--check', path.join(ROOT, f)], { stdio: 'pipe' })); });
test('셈 시험', () => { cp.execFileSync(process.execPath, [path.join(ROOT, 'tests/rules/rules.test.js')], { stdio: 'pipe' }); });
test('미리보기가 src/와 같음', () => { must(read('preview43/app.js') === b.js && read('preview43/app.css') === b.css && read('preview43/demo.js') === read('src/demo.js'), 'node tools/build.js --preview 를 먼저 돌려 주세요'); });
test('미리보기는 가짜 서버만', () => { must(read('preview43/config.js').includes('preview-only'), 'preview43/config.js가 진짜 서버를 가리켜요'); must(!/script\.google/.test((/Content-Security-Policy"[^>]*/.exec(read('preview43/index.html')) || [''])[0]), '미리보기 화면 규칙이 진짜 서버를 허락해요'); });
test('보이는 버튼이 눌림', () => { /* 화면 43의 '기록 지키기'처럼, 버튼에 '못 누름' 모양이 붙어 있지 않은지(색으로 멈춰 보이는 줄은 div로) */
  const no = [...b.css.matchAll(/(?:^|\})\s*([^{}]+)\{[^{}]*pointer-events:\s*none/gm)].flatMap(m => m[1].split(',')).map(x => /^\.([\w-]+)$/.exec(x.trim())).filter(Boolean).map(m => m[1]), html = read('src/index.html');
  [...html.matchAll(/<button\b[^>]*>/g)].forEach(m => { const c = ((/class="([^"]*)"/.exec(m[0]) || [])[1] || '').split(/\s+/).filter(x => no.includes(x)); must(!c.length, '눌리지 않는 버튼: ' + m[0].slice(0, 90)); }); must(no.length > 0, '모양 파일을 읽지 못했어요');
});
test('비밀값 없음', () => { git('ls-files').split('\n').filter(f => /\.(js|html|json|md|css|py|yml|webmanifest|gs)$/.test(f) && fs.existsSync(path.join(ROOT, f))).forEach(f => { const t = read(f); must(!/GOCSPX[-]|-----BEGIN [A-Z ]*PRIVATE KEY|AIza[0-9A-Za-z_-]{30}|gh[pousr]_[0-9A-Za-z]{30}|[A-Za-z0-9._%+-]+@gmail\.com/.test(t), f + '에 비밀값이나 이메일로 보이는 글이 있어요'); }); });
const at = process.argv.indexOf('--live');
if (at > 0) {
  const base = process.argv[at + 1];
  test('실제 앱 파일', () => {
    const ch = git('diff', '--name-only', base, 'HEAD').split('\n').filter(f => LIVE.includes(f)); if (!ch.length) { return; }
    const was = Number(JSON.parse(git('show', base + ':version.json')).version), now = Number(JSON.parse(read('version.json')).version);
    must(now > was, '실제 앱 파일(' + ch.join(', ') + ')이 바뀌었는데 버전 번호가 그대로예요. 시험 화면만 올리려던 것이면 되돌려 주세요'); must(now === b.v, 'version.json과 src/의 버전이 달라요'); must(read('app.js') === b.js && read('app.css') === b.css, 'app.js·app.css가 src/에서 만든 것과 달라요');
  });
}
ok.forEach(x => console.log('  됨  ' + x)); bad.forEach(x => console.log('  안 됨  ' + x)); console.log(bad.length ? '확인할 것 ' + bad.length + '개' : '모두 통과'); process.exit(bad.length ? 1 : 0);
