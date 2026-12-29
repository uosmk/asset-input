/* 브라우저 없이(jsdom) 앱을 켜는 틀. 화면 모양은 못 보고, 하는 일만 봐요.
   PLAN=1을 붙이면 실제 앱과 같은 화면 49로, 없으면 옛 화면(48) 모습으로 돌려요
   필요한 것: npm i jsdom fake-indexeddb (이 폴더나 NODE_PATH)
   boot('주소 뒤 글자', { srv: 가짜 시트에 붙은 서버 }) → { w, $, tap, type, wait, until, errs, calls } */
'use strict';
const { JSDOM } = require('jsdom'), { IDBFactory } = require('fake-indexeddb'), fs = require('fs'), path = require('path');
const PV = process.env.PV || path.join(__dirname, '../../preview43');
module.exports = async function boot(q, opt) {
  opt = opt || {}; const errs = [], calls = [], read = f => fs.readFileSync(path.join(opt.pv || PV, f), 'utf8');
  const html = read('index.html').replace(/<script[^>]*><\/script>/g, '').replace(/<link[^>]*>/g, '').replace(/<meta http-equiv[^>]*>/, '');
  const d = new JSDOM(html, { url: 'https://x.test/asset-input/preview43/?fast&' + (/plan=/.test(q || '') || process.env.PLAN === '1' ? '' : 'plan=0&') + (q || ''), runScripts: 'outside-only', pretendToBeVisual: true }), w = d.window;
  w.addEventListener('error', e => errs.push(String(e.message))); process.removeAllListeners('unhandledRejection'); process.on('unhandledRejection', e => errs.push('약속 오류 ' + (e && e.stack || e)));
  w.matchMedia = () => ({ matches: true, addEventListener() {}, addListener() {} }); w.indexedDB = opt.idb || new IDBFactory();
  Object.defineProperty(w, 'crypto', { value: require('crypto').webcrypto, configurable: true }); Object.assign(w, { TextEncoder, TextDecoder, structuredClone, scrollTo() {} });
  w.fetch = () => Promise.resolve({ ok: true, json: () => Promise.resolve({ version: 0 }) }); w.HTMLElement.prototype.scrollIntoView = () => {}; w.SVGElement.prototype.getBBox = () => ({ x: 0, y: 0, width: 10, height: 10 });
  if (opt.store) { Object.keys(opt.store).forEach(k => w.localStorage.setItem(k, opt.store[k])); }
  const run = f => { try { w.eval(f === 'app.js' && opt.app ? fs.readFileSync(opt.app, 'utf8') : read(f)); } catch (e) { errs.push(f + ' ' + e.stack.slice(0, 400)); } };
  ['pvinit.js', 'theme.js', 'config.js', 'demo.js'].forEach(run);
  if (opt.before) { opt.before(w); }
  const demo = w.fetch; /* 로그인은 흉내, 시트 일은 진짜 서버 코드(srv)로 */
  w.fetch = function (u, o) {
    if (String(u).includes('script.google.com')) {
      const b = JSON.parse(o.body); calls.push(b);
      if (opt.net && opt.net(b)) { return Promise.reject(new TypeError('Failed to fetch')); }
      if (opt.srv && !/^(hello|session|ping|bio|logout|logoutAll|price|log)$/.test(b.action)) { const p = JSON.parse(JSON.stringify(b)); delete p.sid; delete p.pin; delete p.bio; delete p.idToken; const r = JSON.parse(JSON.stringify(opt.srv.post(p)));
        if (opt.after) { const z = opt.after(b, r); if (z === 'lost') { return Promise.reject(new TypeError('Failed to fetch')); } } return new Promise(res => setTimeout(() => res({ json: () => Promise.resolve(r) }), 20)); }
    }
    return demo.call(w, u, o);
  };
  ['lock.js', 'app.js'].forEach(run);
  const $ = id => w.document.getElementById(id), wait = ms => new Promise(r => setTimeout(r, ms));
  const until = async (f, why, ms) => { for (let i = 0; i < (ms || 9000) / 20; i++) { let v; try { v = f(); } catch (e) { v = false; } if (v) { return v; } await wait(20); } throw new Error('기다려도 안 됨: ' + (why || f) + ' | 화면: ' + $('title').textContent + ' | ' + $('msg').textContent + ' | ' + $('popBody').textContent.slice(0, 120)); };
  const el = s => typeof s === 'string' ? (/^#[\w-]+$/.test(s) ? $(s.slice(1)) : w.document.querySelector(s)) : s;
  const tap = (s, why) => { const e = el(s); if (!e) { throw new Error('없음: ' + (why || s)); } if (e.disabled) { throw new Error('눌리지 않음: ' + (why || s)); } if (e.classList.contains('pick')) { return e; } /* 이미 고른 줄은 한 번 더 누르면 숫자판이 접혀서 그대로 둬요 */ e.click(); return e; };
  const by = (root, t) => [...w.document.querySelectorAll(root)].find(b => b.textContent.trim().startsWith(t));
  const set = (s, v) => { const e = el(s); e.value = v; e.dispatchEvent(new w.Event('input', { bubbles: true })); e.dispatchEvent(new w.Event('change', { bubbles: true })); };
  const type = n => { for (const c of String(n)) { tap(by('.kp .pk', c)); } };
  const app = { w, $, tap, by, set, type, wait, until, errs, calls, text: s => (el(s) || { textContent: '' }).textContent, open: id => { const e = $(id); return !!e && !e.classList.contains('hide'); }, close: () => { w.close(); } };
  if (!opt.raw) { await until(() => $('homeGo') && !$('homeGo').disabled, '홈화면'); }
  if (!opt.raw && !opt.fold) { for (let i = 0; i < 15 && $('hFold').hidden; i++) { await wait(20); } if (!$('hFold').hidden) { $('hFold').click(); for (let i = 0; i < 60 && $('app').classList.contains('hF'); i++) { await wait(20); } } } /* 홈은 접힌 채 열려요. 접기 시험이 아니면 펴 놓고 시작 */
  if (!opt.raw && !opt.tot) { const n = w.document.querySelector('.hT [data-t="net"]'); if (n && !n.hidden && n.getAttribute('aria-pressed') !== 'true') { n.click(); } } /* 앱은 총합부터 열려요(화면 48). 총합 시험이 아니면 순자산으로 놓고 시작 */
  return app;
};
