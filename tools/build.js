/* src/ → app.js · app.css · preview43/
   쓰는 법: node tools/build.js            (만들기)
            node tools/build.js 43         (버전 번호를 43으로 올리고 만들기: CLIENT_VERSION, version.json, index.html의 ?v=)
            node tools/build.js --preview  (preview43/만 만들기. 실제 앱 파일은 그대로)
            node tools/build.js --alone 폴더  (다른 주소에 올릴 시험 화면: 아이콘·글꼴까지 담아 그 폴더에 따로. 이 저장소 파일은 안 바꿈)
   바깥 프로그램 없이 node만 있으면 돼요. 설명 글과 필요 없는 빈칸만 빼고, 코드의 뜻은 바꾸지 않아요. */
'use strict';
const fs = require('fs'), path = require('path');
const PV = 'preview43'; /* 가짜 값으로 보는 시험 화면 폴더 */
const CSS = ['app.css', 'app-graph.css', 'app-ui.css', 'app-colors.css', 'app-next.css']; /* 이 차례로 이어 붙여요. 뒤의 것이 앞의 것을 덮어요 */
const ROOT = path.join(__dirname, '..'), at = (...p) => path.join(ROOT, ...p), read = p => fs.readFileSync(at(p), 'utf8');

/* 문자열·정규식 안은 그대로 두고 설명 글과 빈칸만 빼요 */
function slimJs(src) {
  let out = '', i = 0, last = ''; const n = src.length;
  const tight = '{}()[];,:?=<>!&|*%^~\n';
  const put = s => { out += s; last = s[s.length - 1]; };
  const regexOk = () => { const t = out.replace(/[ \n]+$/, ''); const c = t[t.length - 1]; return !t || '({[,;=:?!&|+-*%~^<>'.includes(c) || c === '}' || /(^|[^\w$.])(return|typeof|case|in|of|delete|void|throw|new|else|do)$/.test(t); };
  while (i < n) {
    const c = src[i], d = src[i + 1];
    if (c === '/' && d === '*') { const e = src.indexOf('*/', i + 2); if (e < 0) { throw new Error('닫히지 않은 설명 글'); } const gap = src.slice(i, e).includes('\n') ? '\n' : ' '; i = e + 2; if (!/[\s]/.test(last)) { put(gap); } continue; }
    if (c === '/' && d === '/') { while (i < n && src[i] !== '\n') { i++; } continue; }
    if (c === '`') { throw new Error('이 앱은 백틱 글자를 쓰지 않아요'); }
    if (c === '"' || c === "'") { let j = i + 1; while (src[j] !== c) { if (src[j] === '\\') { j++; } if (src[j] === '\n' || j >= n) { throw new Error('닫히지 않은 글자: ' + src.slice(i, i + 40)); } j++; } put(src.slice(i, j + 1)); last = 'x'; i = j + 1; continue; }
    if (c === '/' && regexOk()) { let j = i + 1, cls = false; while (src[j] !== '/' || cls) { if (src[j] === '\\') { j++; } else if (src[j] === '[') { cls = true; } else if (src[j] === ']') { cls = false; } if (src[j] === '\n' || j >= n) { throw new Error('닫히지 않은 정규식: ' + src.slice(i, i + 40)); } j++; } j++; while (/[a-z]/.test(src[j])) { j++; } put(src.slice(i, j)); last = 'x'; i = j; continue; }
    if (c === '\r') { i++; continue; }
    if (c === ' ' || c === '\t') { let j = i; while (src[j] === ' ' || src[j] === '\t') { j++; } if (last && !/\s/.test(last) && !(tight.includes(last)) && !(tight.includes(src[j]) )) { put(' '); } i = j; continue; }
    if (c === '\n') { while (out.endsWith(' ')) { out = out.slice(0, -1); } if (out && !out.endsWith('\n')) { out += '\n'; } last = '\n'; i++; continue; }
    if (tight.includes(c) && last === ' ') { out = out.slice(0, -1); }
    put(c); i++;
  }
  return out;
}
function slimCss(src) { /* 설명 글과 빈칸. 글자("…")와 url()은 그대로 */
  return src.replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*'|url\([^)]*\))|\/\*[\s\S]*?\*\//g, (m, keep) => keep || '').replace(/("(?:[^"\\]|\\.)*"|'(?:[^'\\]|\\.)*')|\s*([{};,])\s*|\s+/g, (m, q, p) => q || p || ' ').replace(/;}/g, '}').replace(/}/g, '}\n').replace(/\n+/g, '\n').trim() + '\n';
}
function source() { return fs.readdirSync(at('src')).filter(f => /^\d\d-.*\.js$/.test(f)).sort().map(f => read('src/' + f)).join('\n'); }
function build() {
  const v = Number(/var CLIENT_VERSION = (\d+);/.exec(read('src/01-core.js'))[1]), note = '/* 자산 기록 화면 ' + v + ' · 이 파일은 src/에서 node tools/build.js로 만들어요 */\n';
  return { v, js: note + slimJs(source()), css: note + slimCss(CSS.map(f => read('src/' + f)).join('\n')) };
}
function previewHtml(html, v, tag) {
  const swap = (a, b) => { if (!html.includes(a)) { throw new Error('index.html에서 못 찾음: ' + a); } html = html.split(a).join(b); };
  swap(' https://script.google.com https://script.googleusercontent.com', ''); swap('<title>자산 기록</title>', '<title>자산 기록 화면 ' + v + ' 미리보기</title>');
  swap('<link rel="manifest" href="manifest.webmanifest">\n', ''); swap('href="icons/', 'href="../icons/'); swap('src="icons/', 'src="../icons/'); swap('href="fonts/', 'href="../fonts/'); html = html.replace(/\?v=\d+/g, '?v=' + tag);
  swap('<script src="theme.js', '<script src="pvinit.js?v=' + tag + '"></script>\n<script src="theme.js'); swap('<script src="lock.js', '<script src="demo.js?v=' + tag + '"></script>\n<script src="lock.js');
  return html;
}
/* 시험 화면만 따로 담기: preview43/를 옮기고 ../로 가리키던 아이콘·글꼴을 함께 담아요 */
function alone(dir) {
  const D = path.resolve(dir); if (D === ROOT || D.startsWith(ROOT + path.sep)) { throw new Error('이 저장소 밖의 폴더를 골라 주세요'); }
  const html = fs.readFileSync(at(PV, 'index.html'), 'utf8'); if (!read(PV + '/config.js').includes('preview-only')) { throw new Error('미리보기 config.js가 진짜 서버를 가리켜요'); }
  fs.mkdirSync(D, { recursive: true }); fs.readdirSync(at(PV)).forEach(f => fs.writeFileSync(path.join(D, f), /\.(html|css|js)$/.test(f) ? read(PV + '/' + f).replace(/\.\.\/(icons|fonts)\//g, '$1/') : fs.readFileSync(at(PV, f))));
  ['icons', 'fonts'].forEach(f => fs.cpSync(at(f), path.join(D, f), { recursive: true })); if (!/\.\.\/icons/.test(html)) { throw new Error('아이콘 주소가 달라졌어요'); }
  console.log('시험 화면을 ' + D + '에 담았어요');
}
function main(args) {
  if (args.includes('--alone')) { const d = args[args.indexOf('--alone') + 1]; if (!d) { throw new Error('폴더를 적어 주세요'); } main(['--preview']); alone(d); return; }
  const only = args.includes('--preview'), up = args.map(Number).find(x => x > 0);
  if (up) { fs.writeFileSync(at('src/01-core.js'), read('src/01-core.js').replace(/var CLIENT_VERSION = \d+;/, 'var CLIENT_VERSION = ' + up + ';')); }
  const b = build(), html = read('src/index.html').replace(/\?v=\d+/g, '?v=' + b.v), tag = b.v + '.' + require('crypto').createHash('sha256').update(b.js + b.css + read('src/demo.js') + html).digest('hex').slice(0, 6) /* 미리보기는 같은 번호로 여러 번 고치니, 내용이 바뀌면 바로 새로 받게 */, ver = JSON.stringify({ version: b.v, date: new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10) }) + '\n';
  if (!only) { fs.writeFileSync(at('app.js'), b.js); fs.writeFileSync(at('app.css'), b.css); fs.writeFileSync(at('index.html'), html); fs.writeFileSync(at('version.json'), ver); fs.writeFileSync(at('manifest.webmanifest'), read('manifest.webmanifest').replace('"orientation": "portrait"', '"orientation": "any"')); /* 화면 42부터: 눕혀도 됨 */ }
  const P = f => at(PV, f);
  fs.writeFileSync(P('app.js'), b.js); fs.writeFileSync(P('app.css'), b.css); fs.writeFileSync(P('index.html'), previewHtml(html, b.v, tag)); fs.writeFileSync(P('version.json'), ver);
  if (!read(PV + '/config.js').includes('preview-only')) { throw new Error('미리보기 config.js가 진짜 서버를 가리켜요'); } /* config.js는 옮기지 않아요: 미리보기는 진짜 서버를 부르면 안 돼요 */
  ['theme.js', 'lock.js'].forEach(f => fs.copyFileSync(at(f), P(f))); fs.copyFileSync(at('src/demo.js'), P('demo.js'));
  console.log('화면 ' + b.v + ' · app.js ' + b.js.length + '자 · app.css ' + b.css.length + '자' + (only ? ' · 미리보기만' : ''));
}
module.exports = { PV, slimJs, slimCss, source, build, previewHtml, alone };
if (require.main === module) { main(process.argv.slice(2)); }
