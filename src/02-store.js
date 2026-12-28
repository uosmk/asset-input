  /* ---------- 이 폰의 암호 상자 ----------
     상자(box) 하나 = IndexedDB 하나. 내용은 AES-GCM 256으로 잠그고, 열쇠는 꺼낼 수 없게 만들어 이 앱 안에서만 풀려요.
       asset-q      맡긴 기록(인터넷이 안 될 때)      asset-draft  넣던 값
       asset-flow   넣은 돈 장부(서버로 보내기 전)    asset-c      지난번 불러온 값      asset-x  비트코인 수량
     몇 개 있는지 같은 표시만 localStorage에 남겨요(금액·날짜는 남기지 않아요). */
  function boxOk() { try { return !!(window.indexedDB && window.crypto && window.crypto.subtle && window.TextEncoder && window.TextDecoder); } catch (x) { return false; } }
  function boxCan() { return boxOk() && !!S && !!proof; } /* 로그인이 유지되고 풀려 있을 때만 */
  function box(name) {
    var NAME = (window.__pvIsolated || '') + name;
    function run(mode, fn) {
      return new Promise(function (res, rej) {
        var r = indexedDB.open(NAME, 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('kv'); };
        r.onsuccess = function () { res(r.result); };
        r.onerror = r.onblocked = function () { rej(new Error('idb')); };
      }).then(function (d) {
        return new Promise(function (res, rej) {
          var t = d.transaction('kv', mode), q = fn(t.objectStore('kv'));
          t.oncomplete = function () { d.close(); res(q ? q.result : undefined); };
          t.onerror = t.onabort = function () { d.close(); rej(t.error || new Error('idb')); };
        });
      });
    }
    function read(k) { return run('readonly', function (st) { return st.get(k); }); }
    function write(fn) { return run('readwrite', function (st) { fn(st); }); }
    return {
      get: function () { /* 비었으면 null, 있는데 못 풀면 오류 */
        return Promise.all([read('box'), read('key')]).then(function (r) {
          if (!r[0]) { return null; } if (!r[1]) { throw new Error('unread'); }
          return crypto.subtle.decrypt({ name: 'AES-GCM', iv: r[0].iv }, r[1], r[0].ct).then(function (pt) { return JSON.parse(new TextDecoder().decode(pt)); });
        });
      },
      put: function (o) {
        if (o === null) { return write(function (st) { st.delete('box'); }); }
        return read('key').then(function (k) {
          return k || crypto.subtle.generateKey({ name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']).then(function (nk) { return write(function (st) { st.put(nk, 'key'); }).then(function () { return nk; }); });
        }).then(function (k) {
          var iv = crypto.getRandomValues(new Uint8Array(12));
          return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, k, new TextEncoder().encode(JSON.stringify(o))).then(function (ct) { return write(function (st) { st.put({ iv: iv, ct: ct }, 'box'); }); });
        });
      },
      wipe: function () {
        if (!boxOk()) { return Promise.resolve(); }
        return new Promise(function (res) { try { var r = indexedDB.deleteDatabase(NAME); r.onsuccess = r.onerror = r.onblocked = function () { res(); }; } catch (x) { res(); } });
      }
    };
  }
  /* 메모리에 풀어 두고 쓰는 상자: 잠금을 푼 뒤 한 번 읽고(늦거나 못 읽어도 앱은 열려요), 바뀔 때마다 차례로 다시 써요.
     flag = 있는지 표시, take(읽은 것) = 메모리에 합치기, give() = 둘 것(없으면 null) */
  function keeper(name, flag, take, give) {
    var B = box(name), line = Promise.resolve(), ready = null;
    function load() {
      if (!boxCan()) { return Promise.resolve(); } if (ready) { return ready; }
      if (!(parseInt(pref(flag, '0'), 10) > 0)) { ready = Promise.resolve(); return ready; }
      var got = B.get().then(function (o) { if (o) { take(o); } }).catch(function () {});
      ready = got; return Promise.race([got, new Promise(function (res) { setTimeout(res, 1500); })]);
    }
    return {
      load: load,
      save: function () { /* 폰에 있던 것을 먼저 읽고 합친 뒤에 써요 */
        line = line.then(load).then(function () { return ready; }).then(function () {
          if (!boxCan()) { return; } var o = give(); prefSet(flag, o ? '1' : null); return B.put(o);
        }).catch(function () { /* 못 두면 앱이 떠 있는 동안만 */ });
        return line;
      },
      wipe: function () { prefSet(flag, null); line = line.then(B.wipe); return line; },
      lock: function () { ready = null; }
    };
  }

  /* 맡긴 기록: 저장이 인터넷 문제로 안 되면 '폰에 맡기기'. 앱 잠금이 켜져 있고 풀린 때만 맡겨요.
     지우는 때는 다 올렸을 때, 메뉴에서 지울 때, 로그아웃·잠금 끄기(먼저 한 번 물어요)뿐이에요.
     오래 안 열었거나 로그인 유지가 끝났거나 읽지 못했을 때는 지우지 않아요. 시트에 없는 단 하나의 기록일 수 있어서예요. */
  var Q = (function () {
    var MAX = 5, B = box('asset-q');
    function valid(e) { return !!e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !!e.values && typeof e.values === 'object' && !!e.base && typeof e.base === 'object'; }
    function readAll() { return B.get().then(function (a) { return Array.isArray(a) ? a.filter(valid) : []; }); }
    function count() { var n = parseInt(pref('asset.qn', '0'), 10); return n > 0 ? n : 0; }
    function setN(n) { prefSet('asset.qn', n > 0 ? String(n) : null); }
    function wipe() { setN(0); return B.wipe(); }
    function edit(fn) { return readAll().then(function (l) { var out = fn(l); return B.put(out.length ? out : null).then(function () { setN(out.length); return out; }); }); } /* 읽지 못하면 아무것도 바꾸지 않아요 */
    return {
      count: count, wipe: wipe, none: function () { setN(0); },
      can: function () { return boxCan() && !lockOffRead(); }, /* 잠금을 꺼 둔 폰에는 맡기지 않아요 */
      add: function (entry) {
        return edit(function (l) {
          l = l.filter(function (e) { return e.date !== entry.date; }); /* 같은 날짜는 새 값으로 바꿔요 */
          if (l.length >= MAX) { throw new Error('full'); }
          l.push(entry); return l.sort(function (a, b) { return a.date < b.date ? -1 : 1; });
        });
      },
      list: function () { if (!count() || !boxOk()) { return Promise.resolve([]); } return readAll(); },
      drop: function (date) { if (!count()) { return Promise.resolve(0); } return edit(function (l) { return l.filter(function (e) { return e.date !== date; }); }).then(function (l) { if (!l.length) { wipe(); } return l.length; }, function () { return 0; }); }
    };
  })();

  /* 이어서 넣기: 넣던 값을 날짜마다 하나씩(바꾼 자산의 금액, 메모, 만기 옮기기 장부, 보던 자산).
     지우는 때: 그 날짜를 저장하거나 맡겼을 때, '처음부터', 메뉴에서 지울 때, 직접 로그아웃할 때. DR = 메모리에 풀어 둔 것 */
  var DR = Object.create(null);
  var DRAFT = (function () {
    var MAX = 5, tm = 0, sig = '';
    function valid(e) { return !!e && typeof e.date === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(e.date) && !!e.v && typeof e.v === 'object'; }
    var K = keeper('asset-draft', 'asset.dn', function (l) { l.filter(valid).forEach(function (e) { if (!DR[e.date]) { DR[e.date] = e; } }); }, function () {
      var l = Object.keys(DR).map(function (k) { return DR[k]; }).sort(function (a, b) { return b.at - a.at; }).slice(0, MAX); return l.length ? l : null;
    });
    function snap() { /* 지금 화면 → DR. 바뀐 게 있을 때만 true */
      if (mode !== 'edit' || !cur || !steps.length) { return false; }
      var d = cur.date;
      if (!edited || !(steps.some(function (x) { return x.touched; }) || memoChanged() || Object.keys(matDone).length)) { if (!DR[d]) { return false; } delete DR[d]; return true; }
      var mv = {}; steps.forEach(function (x) { if (x.mv) { mv[x.a.name] = { m: x.mv, h: x.hist, o: x.okV }; } });
      var e = { date: d, v: touchedMap(), memo: memoChanged() ? cur.memoNew : null, mat: matDone, mm: matMemo, mv: mv, on: stage === 'step' && steps[at] && !viaList ? steps[at].a.name : '', base: baseOf(cur), rec: !!cur.recorded };
      var g = JSON.stringify(e); if (DR[d] && sig === g) { return false; } sig = g; e.at = Date.now(); DR[d] = JSON.parse(JSON.stringify(e)); return true;
    }
    function flush() { clearTimeout(tm); tm = 0; if (snap()) { K.save(); } }
    return {
      can: boxCan, load: K.load, flush: flush, save: K.save,
      soon: function () { if (!tm && boxCan()) { tm = setTimeout(flush, 300); } },
      drop: function (d) { clearTimeout(tm); tm = 0; if (!DR[d]) { return; } delete DR[d]; K.save(); },
      wipe: function () { clearTimeout(tm); tm = 0; DR = Object.create(null); sig = ''; return K.wipe(); },
      lock: function () { DR = Object.create(null); sig = ''; K.lock(); }
    };
  })();
  document.addEventListener('visibilitychange', function () { if (document.hidden) { DRAFT.flush(); } });
  window.addEventListener('pagehide', function () { DRAFT.flush(); });

  /* 넣은 돈 장부: 날짜 → 자산 → 그사이 넣은(뺀) 돈, 그리고 한 달이 안 되는 기록에서 '그사이 넣은 돈'에 답한 자산.
     원본은 서버에 있고(서버 21~), 폰은 아직 못 보낸 것(FW)만 따로 표시해 두었다가 보내요. 그래서 폰을 바꿔도 같은 분석이 나와요.
     서버가 옛 버전이면 예전처럼 이 폰에만 두고, 서버가 바뀌면 그때 한꺼번에 보내요.
     넣는 중인 날짜에 적은 것은 FW.hold에 적기 전 모습과 함께 붙잡아 두고, 그 날짜를 저장할 때 같이 보내요. 저장을 그만두면 적기 전으로 돌아가요. */
  var FL = Object.create(null), GP = Object.create(null), FW = { flows: {}, gaps: {}, hold: {} };
  var FLOW = (function () {
    var MAX = 240, sending = false, tm = 0;
    function clean(o, nul) { /* 날짜와 정수만. nul이면 지우기 표시(null)도 */
      var r = Object.create(null); if (!o || typeof o !== 'object') { return r; }
      Object.keys(o).filter(function (d) { return YMD.test(d) && o[d] && typeof o[d] === 'object'; }).sort().slice(-MAX).forEach(function (d) {
        var m = Object.create(null), n = 0; Object.keys(o[d]).forEach(function (k) { var v = o[d][k]; if ((nul && v === null) || (typeof v === 'number' && Math.floor(v) === v && Math.abs(v) < 1e13)) { m[k] = v; n++; } }); if (n) { r[d] = m; }
      }); return r;
    }
    function cleanG(o) { var r = Object.create(null); if (o && typeof o === 'object' && !Array.isArray(o)) { Object.keys(o).filter(function (k) { return /^\d{4}-\d{2}-\d{2}>\d{4}-\d{2}-\d{2}$/.test(k) && Array.isArray(o[k]); }).sort().slice(-24).forEach(function (k) { r[k] = o[k].filter(function (n) { return typeof n === 'string'; }); }); } return r; }
    function owed() { return Object.keys(FW.flows).length + Object.keys(FW.gaps).length; }
    function held(d) { return has(FW.hold, d); }
    function gapEnd(k) { return k.slice(11); }
    function pickG(o, d) { var r = {}; Object.keys(o).forEach(function (k) { if (gapEnd(k) === d) { r[k] = o[k].slice(); } }); return r; }
    function look(d) { return { f: Object.assign({}, FL[d]), g: pickG(GP, d) }; } /* 그 날짜 장부의 지금 모습 */
    function hold(d) { /* 넣는 중인 날짜에 처음 적을 때: 적기 전 모습을 남겨요 */
      if (held(d) || mode !== 'edit' || !cur || cur.date !== d) { return; }
      var o = look(d); o.w = FW.flows[d] ? Object.assign({}, FW.flows[d]) : null; o.gw = pickG(FW.gaps, d); FW.hold[d] = o;
    }
    function drop(d, keepGap) { /* 저장을 그만둔 날짜: 적기 전으로 */
      var o = FW.hold[d]; if (!o) { return; }
      delete FL[d]; if (Object.keys(o.f).length) { FL[d] = Object.assign(Object.create(null), o.f); } if (o.w) { FW.flows[d] = o.w; } else { delete FW.flows[d]; }
      if (keepGap && Object.keys(pickG(FW.gaps, d)).length) { K.save(); return; }
      delete FW.hold[d]; [[GP, o.g], [FW.gaps, o.gw]].forEach(function (x) { Object.keys(pickG(x[0], d)).forEach(function (k) { delete x[0][k]; }); Object.assign(x[0], x[1]); }); K.save();
    }
    function free(d) { if (held(d)) { delete FW.hold[d]; later(); } } /* 이제 보내도 돼요 */
    function lay(o, w) { Object.keys(w).forEach(function (d) { Object.keys(w[d]).forEach(function (n) { if (w[d][n] === null) { if (o[d]) { delete o[d][n]; if (!Object.keys(o[d]).length) { delete o[d]; } } } else { if (!o[d]) { o[d] = Object.create(null); } o[d][n] = w[d][n]; } }); }); return o; }
    var K = keeper('asset-flow', 'asset.fn', function (o) {
      var f = o.v === 2 ? clean(o.f) : clean(o), w = o.v === 2 ? clean(o.w, true) : clean(o), g = o.v === 2 ? cleanG(o.g) : {}, gw = o.v === 2 ? cleanG(o.gw) : {};
      Object.keys(f).forEach(function (d) { if (!FL[d]) { FL[d] = f[d]; } }); Object.keys(g).forEach(function (k) { if (!GP[k]) { GP[k] = g[k]; } });
      Object.keys(w).forEach(function (d) { FW.flows[d] = Object.assign(w[d], FW.flows[d] || {}); }); Object.keys(gw).forEach(function (k) { if (!FW.gaps[k]) { FW.gaps[k] = gw[k]; } GP[k] = FW.gaps[k]; }); FL = lay(FL, FW.flows);
      if (o.h && typeof o.h === 'object') { Object.keys(o.h).forEach(function (d) { var z = o.h[d]; if (YMD.test(d) && !held(d) && z && z.f && z.g) { FW.hold[d] = z; } }); }
    }, function () { return Object.keys(FL).length || Object.keys(GP).length || owed() ? { v: 2, f: FL, g: GP, w: FW.flows, gw: FW.gaps, h: FW.hold } : null; });
    function load() { /* 화면 41까지는 '그사이 넣은 돈' 답을 localStorage에 뒀어요. 장부로 옮기고 지워요 */
      return K.load().then(function () {
        var old = pref('asset.gap', ''); if (!old || !boxCan()) { return; }
        try { var g = cleanG(JSON.parse(old)); Object.keys(g).forEach(function (k) { if (!GP[k]) { GP[k] = g[k]; FW.gaps[k] = g[k]; } }); } catch (x) { /* 깨진 값은 버려요 */ }
        K.save(); prefSet('asset.gap', null);
      });
    }
    function knows() { return !!D && has(D, 'flows'); } /* 서버 21부터 */
    function take(data) { /* 서버에서 온 장부 + 아직 못 보낸 것 */
      if (!data || !has(data, 'flows')) { return; }
      FL = lay(clean(data.flows), FW.flows); GP = cleanG(data.gaps); Object.keys(FW.gaps).forEach(function (k) { GP[k] = FW.gaps[k]; }); K.save();
      if (owed()) { clearTimeout(tm); tm = setTimeout(push, 400); }
    }
    function part(date) { /* 한 번에 60날까지만(서버가 받는 만큼). 남은 것은 이어서 보내요. date = 지금 저장하는 날짜: 붙잡아 둔 것 가운데 그날 것만 함께 */
      var ok = function (d) { return d === date || !held(d); }, o = { flows: {}, gaps: {} };
      Object.keys(FW.flows).filter(ok).sort(function (a, b) { return a === date ? -1 : b === date ? 1 : a < b ? -1 : 1; }).slice(0, 60).forEach(function (d) { o.flows[d] = FW.flows[d]; });
      Object.keys(FW.gaps).forEach(function (k) { if (ok(gapEnd(k))) { o.gaps[k] = FW.gaps[k]; } });
      return Object.keys(o.flows).length || Object.keys(o.gaps).length ? JSON.parse(JSON.stringify(o)) : null;
    }
    function sent(p, date) { /* 보낸 것 가운데 그사이 또 바꾸지 않은 것만 '보냄'으로 */
      if (date) { delete FW.hold[date]; } if (!p) { K.save(); return; }
      Object.keys(p.flows).forEach(function (d) { var w = FW.flows[d]; if (!w) { return; } Object.keys(p.flows[d]).forEach(function (n) { if (w[n] === p.flows[d][n]) { delete w[n]; } }); if (!Object.keys(w).length) { delete FW.flows[d]; } });
      Object.keys(p.gaps).forEach(function (k) { if (canon(FW.gaps[k]) === canon(p.gaps[k])) { delete FW.gaps[k]; } }); K.save();
    }
    function push() { /* 조용히 보내요. 안 되면 다음에 불러오거나 저장할 때 다시 */
      if (sending || !owed() || !knows() || D.__cache || !authReady()) { return; }
      var p = part(); if (!p) { return; } sending = true;
      call({ action: 'notes', notes: p }).then(function (res) { sending = false; if (res.ok) { sent(p); if (D && res.data) { D.flows = res.data.flows || D.flows; D.gaps = res.data.gaps || D.gaps; remember(D); } if (owed()) { push(); } } });
    }
    function put(date, name, v) { if (!FW.flows[date]) { FW.flows[date] = {}; } FW.flows[date][name] = v; var w = {}; w[date] = {}; w[date][name] = v; FL = lay(FL, w); }
    function later() { K.save(); clearTimeout(tm); tm = setTimeout(push, 1200); }
    return {
      can: boxCan, load: load, take: take, part: function (date) { return knows() ? part(date) : null; }, sent: sent, synced: knows, drop: drop, look: look, held: held, before: function (d) { var o = FW.hold[d]; return o ? { f: o.f, g: o.g } : null; }, /* 저장 전 모습 */
      wait: function (d) { if (held(d)) { FW.hold[d].q = true; K.save(); } }, /* 폰에 맡긴 기록과 함께 기다려요 */
      leave: function (d, was) { /* 그 날짜 입력 화면을 떠날 때. 넣던 값(DR)이나 맡긴 기록이 있으면 그대로, 값은 안 고치고 넣은 돈만 고친 지난 기록이면 보내고, 나머지는 되돌려요 */
        if (!held(d) || DR[d] || FW.hold[d].q) { return; } var o = optAt(d); if (o && !was) { free(d); } else { drop(d, true); }
      },
      free: free, tidy: function () { Object.keys(FW.hold).forEach(function (d) { if (!DR[d] && !(FW.hold[d].q && Q.count()) && !(mode === 'edit' && cur && cur.date === d)) { drop(d, true); } }); },
      back: function (d, was) { /* 저장을 되돌린 뒤: 서버가 장부를 안 되돌렸으면(서버 21) 저장 전 모습으로 맞춰요 */
        var now = look(d); Object.keys(Object.assign({}, now.f, was.f)).forEach(function (n) { var x = has(was.f, n) ? was.f[n] : null; if ((has(now.f, n) ? now.f[n] : null) !== x) { put(d, n, x); } });
        Object.keys(now.g).forEach(function (k) { var x = was.g[k] || []; if (canon(now.g[k]) !== canon(x)) { GP[k] = x; FW.gaps[k] = x; } }); if (owed()) { later(); }
      },
      set: function (date, name, v) { /* v가 null이면 지워요(다시 저절로 셈) */
        hold(date); put(date, name, v); later();
      },
      gap: function (key, names) { hold(gapEnd(key)); GP[key] = names; FW.gaps[key] = names; later(); },
      rename: function (a, b) { var mv = function (o) { Object.keys(o).forEach(function (d) { if (has(o[d], a)) { o[d][b] = o[d][a]; delete o[d][a]; } }); }; mv(FL); mv(FW.flows); var mg = function (o) { Object.keys(o).forEach(function (k) { o[k] = o[k].map(function (n) { return n === a ? b : n; }); }); }; mg(GP); mg(FW.gaps); Object.keys(FW.hold).forEach(function (d) { var h = FW.hold[d]; mv({ x: h.f, y: h.w || {} }); mg(h.g); mg(h.gw || {}); }); K.save(); },
      only: function () { return knows() ? owed() : Object.keys(FL).length; }, /* 이 폰에만 있는 것 */
      count: function () { return Object.keys(FL).length; },
      wipe: function () { clearTimeout(tm); FL = Object.create(null); GP = Object.create(null); FW = { flows: {}, gaps: {}, hold: {} }; prefSet('asset.gap', null); if (knows()) { FL = clean(D.flows); GP = cleanG(D.gaps); } /* 서버에 있는 것은 화면에 그대로 */ return K.wipe(); },
      lock: function () { clearTimeout(tm); FL = Object.create(null); GP = Object.create(null); FW = { flows: {}, gaps: {}, hold: {} }; K.lock(); }
    };
  })();

  /* 비트코인 수량: 지난번에 넣은 수량을 이 폰에만 둬요. 서버로도 시트로도 보내지 않아요 */
  var QTY = (function () {
    var v = null, K = keeper('asset-x', 'asset.xn', function (o) { if (!v && o && typeof o.n === 'number' && o.n > 0 && o.n < 21e14) { v = { n: Math.round(o.n), won: typeof o.won === 'number' ? o.won : 0 }; } }, function () { return v; });
    return { load: K.load, get: function () { return v ? v.n : window.__pvIsolated && window.__pvQty || 0; }, won: function () { return v ? v.won : 0; }, set: function (n, won) { v = n > 0 ? { n: n, won: won || 0 } : null; K.save(); }, wipe: function () { v = null; return K.wipe(); }, lock: function () { v = null; K.lock(); } };
  })();

  /* 지난번 값: 불러온 값을 통째로 두었다가 다음에 열 때 바로 보여 줘요. 서버 값이 오면 바꿔요. 90일 지난 것은 버려요 */
  var CACHE = (function () {
    var KEEP = 90 * 86400000, B = box('asset-c'); /* 로그인 유지(90일)와 같게 */
    function wipe() { prefSet('asset.cn', null); return B.wipe(); }
    return {
      put: function (data) {
        if (!boxCan() || !data || !Array.isArray(data.options)) { return Promise.resolve(false); }
        var keep = {}; Object.keys(data).forEach(function (k) { if (k !== 'manage') { keep[k] = data[k]; } }); /* 자산 관리 칸은 서버 값으로만 */
        return B.put({ at: Date.now(), d: keep }).then(function () { prefSet('asset.cn', '1'); return true; }, function () { return wipe().then(function () { return false; }); });
      },
      get: function () {
        if (!boxCan() || pref('asset.cn', '') !== '1') { return Promise.resolve(null); }
        return B.get().then(function (o) {
          if (!o) { return null; }
          if (typeof o.at !== 'number' || Date.now() - o.at > KEEP || o.at > Date.now() + 60000 || !o.d || !Array.isArray(o.d.options) || !Array.isArray(o.d.assets)) { throw new Error('old'); }
          o.d.__cache = o.at; var t = new Date(Date.now() + 9 * 3600000).toISOString().slice(0, 10); if (!(o.d.today >= t)) { o.d.today = t; } /* '오늘'은 받은 날이 아니라 지금 한국 날짜로 */
          return o.d;
        }).catch(function () { return wipe().then(function () { return null; }); });
      },
      wipe: wipe, has: function () { return pref('asset.cn', '') === '1'; }
    };
  })();
  function boxesLoad() { return Promise.all([DRAFT.load(), FLOW.load(), QTY.load()]).then(function (z) { FLOW.tidy(); return z; }); }
