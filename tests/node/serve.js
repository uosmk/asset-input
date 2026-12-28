/* tests/run.py가 부르는 일꾼: 브라우저 대신 jsdom. 한 줄에 하나씩 JSON으로 주고받아요 */
'use strict';
const boot = require('./boot.js'), { IDBFactory } = require('fake-indexeddb'); const ctx = {}; let n = 0;
const CSS = require('fs').readFileSync(require('path').join(process.env.PV || require('path').join(__dirname, '../../preview22'), 'app.css'), 'utf8').replace(/@(media|supports)[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, ''); /* 보이고 안 보이는 것만 */
const vis = e => { for (let x = e; x && x.nodeType === 1; x = x.parentElement) { if (x.classList.contains('hide') || x.hidden || x.ownerDocument.defaultView.getComputedStyle(x).display === 'none') { return false; } } return !!e && e.isConnected; };
const pick = (w, s, t, k) => [...w.document.querySelectorAll(s)].filter(e => !t || new RegExp(t).test(e.textContent.trim()))[k || 0];
const save = c => { const ls = c.app.w.localStorage; c.store = {}; for (let i = 0; i < ls.length; i++) { c.store['pv22:' + ls.key(i)] = ls.getItem(ls.key(i)); } c.sess = {}; const s = c.app.w.sessionStorage; for (let i = 0; i < s.length; i++) { c.sess[s.key(i)] = s.getItem(s.key(i)); } };
const click = (w, e) => { const o = { bubbles: true, cancelable: true, composed: true }; if (e.focus) { e.focus(); } e.dispatchEvent(new w.MouseEvent('mousedown', o)); e.dispatchEvent(new w.MouseEvent('mouseup', o)); e.click(); };
const ops = {
  async ctx() { ctx[++n] = { idb: new IDBFactory(), store: {}, errs: [] }; return n; },
  async open(m) { const c = ctx[m.c]; if (c.app) { save(c); c.app.close(); } c.app = await boot(m.q, { raw: true, idb: c.idb, store: c.store, before: w => { Object.defineProperty(w.HTMLElement.prototype, 'offsetParent', { configurable: true, get() { return vis(this) ? w.document.body : null; } }); const st = w.document.createElement('style'); st.textContent = CSS; w.document.head.appendChild(st); Object.defineProperty(w.HTMLElement.prototype, 'innerText', { configurable: true, get() { return this.textContent; }, set(v) { this.textContent = v; } });
    const g = new Proxy({}, { get: (t, k) => k in t ? t[k] : k === 'measureText' ? s => ({ width: String(s).length * 8 }) : /Gradient/.test(k) ? () => ({ addColorStop() {} }) : () => {}, set: (t, k, v) => { t[k] = v; return true; } }); w.HTMLCanvasElement.prototype.getContext = () => g; w.HTMLCanvasElement.prototype.toDataURL = () => 'data:,'; w.HTMLCanvasElement.prototype.toBlob = f => f(new w.Blob(['x']));
    w.URL.createObjectURL = () => 'blob:x'; w.URL.revokeObjectURL = () => {}; } }); c.app.errs.push = x => { c.errs.push(x); }; return 1; },
  async close(m) { const c = ctx[m.c]; if (c && c.app) { save(c); c.app.close(); c.app = null; } return 1; },
  async js(m) { const w = ctx[m.c].app.w; const r = await w.eval(m.s); return r === undefined ? null : JSON.parse(JSON.stringify(r === null ? null : r)); },
  async click(m) { for (let i = 0; i < 80; i++) { const w = ctx[m.c].app.w, e = pick(w, m.s, m.t, m.k); if (e && vis(e) && !e.disabled) { click(w, e); return 1; } await new Promise(r => setTimeout(r, 50)); } throw new Error('누를 수 없음: ' + m.s + ' ' + (m.t || '')); },
  async text(m) { const e = pick(ctx[m.c].app.w, m.s, m.t, m.k); if (!e) { throw new Error('없음: ' + m.s); } return e.textContent; },
  async seen(m) { const e = pick(ctx[m.c].app.w, m.s, m.t, m.k); return !!e && vis(e); },
  async fill(m) { ctx[m.c].app.set(ctx[m.c].app.w.document.querySelector(m.s), m.v); return 1; },
  async back(m) { ctx[m.c].app.w.history.back(); return 1; },
  async wait(m) { await new Promise(r => setTimeout(r, m.ms)); return 1; },
  async errs(m) { return ctx[m.c].errs; }
};
require('readline').createInterface({ input: process.stdin }).on('line', async l => { const m = JSON.parse(l); let r; try { r = { v: await ops[m.op](m) }; } catch (e) { r = { e: String(e && e.message || e) }; } process.stdout.write(JSON.stringify(r) + '\n'); });
