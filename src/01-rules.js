  /* ---------- 셈 규칙 ----------
     화면·서버·저장 칸을 모르는 순수한 셈만 여기에 둬요. 받은 값만으로 답하니 tests/rules/에서 그대로 시험해요.
     a = 자산 { name, cat, ratio 내 몫, ratioDate·ratio2 그날부터 바뀐 몫, excl 빼고 셈할 금액, start, end, monthly, mons }
     금액은 원, 날짜는 'YYYY-MM-DD'. 빚은 음수예요 */
  function parts(s) { var p = s.split('-'); return { y: +p[0], m: +p[1], d: +p[2] }; }
  function daysBetween(a, b) { var x = parts(a), y = parts(b); return Math.round((Date.UTC(y.y, y.m - 1, y.d) - Date.UTC(x.y, x.m - 1, x.d)) / 86400000); }
  function monthsBetween(a, b) { var x = parts(a), y = parts(b); var m = (y.y - x.y) * 12 + (y.m - x.m); if (y.d < x.d && y.d !== new Date(Date.UTC(y.y, y.m, 0)).getUTCDate()) { m -= 1; } return Math.max(0, m); } /* 화면 39: 1월 31일 → 2월 28일처럼 말일이면 한 달로 */
  function active(a, d) { return a.start !== '' && d >= a.start && (a.end === '' || d <= a.end); }
  function shareAt(a, d) { return a.ratioDate && d >= a.ratioDate ? a.ratio2 : a.ratio; } /* 그날의 내 몫 */
  function selfPart(a, v, d) { var r = shareAt(a, d); if (v < 0) { return v * r; } return Math.max(0, v - a.excl) * r; }
  function monAt(a, date) { /* 그 날짜의 '매달 넣는 돈'. 금액을 바꿔도 지난 분석은 그때 금액으로 셈해요(서버 21의 mons: [언제부터, 얼마]) */
    var v = a.monthly || 0; (Array.isArray(a.mons) ? a.mons : []).forEach(function (m) { if (m[0] <= date) { v = m[1]; } }); return v;
  }
  function paidTimes(a, prevDate, date, gapNames) { /* 앞 기록부터 이 날짜까지 매달 넣는 돈이 몇 번인지. 한 달이 안 되면 '그사이 넣은 돈'에 답한 자산만 한 번 */
    var from = a.start && a.start > prevDate ? a.start : prevDate, m = monthsBetween(from, date);
    if (m > 0 || from !== prevDate) { return m; } return gapNames && gapNames.indexOf(a.name) >= 0 ? 1 : 0;
  }
  var RULES = {
    due: function (a, from, date, gapNames) { var m = monAt(a, date); return m > 0 && active(a, date) ? m * paidTimes(a, from, date, gapNames) : 0; }, /* 그사이 넣기로 한 돈 */
    /* 그사이 넣은(뺀) 돈을 적지 않았을 때 저절로 정하는 금액(자산 전체 기준)
       새로 생겼거나 끝난 자산·통장·빚은 바뀐 만큼 모두, 매달 넣는 자산은 넣기로 한 돈, 나머지는 0.
       적금·예금은 값이 떨어지지 않으니 모자라거나 줄어든 만큼은 덜 넣었거나 뺀 돈으로 봐요 */
    autoFlow: function (a, p, v, from, date, gapNames) {
      var raw = (v || 0) - (p || 0), k = kindOf(a); if (!p || !v || k.all) { return raw; }
      var due = RULES.due(a, from, date, gapNames); return k.steady ? Math.min(due, raw) : due;
    },
    /* 내 몫의 변화를 셋으로: dep 넣은 돈, shr 몫이 바뀌어 달라진 돈, mkt 시세·이자. 셋을 더하면 늘 변화와 같아요 */
    split: function (a, p, v, from, date, f) {
      var p0 = p || 0, v0 = v || 0, was = selfPart(a, p0, from), at = p === null ? was : selfPart(a, p0, date), chg = selfPart(a, v0, date) - was;
      var shr = p === null || v === null ? 0 : at - was; if (!shr) { at = was; } /* 끝난 자산은 앞 기록의 몫으로 */
      var dep = v === null ? RULES.endDep(a, p0, f, from) : selfPart(a, p0 + f, date) - at;
      return { chg: chg, dep: dep, shr: shr, mkt: chg - dep - shr };
    },
    endDep: function (a, p, f, from) { return selfPart(a, p + f, from) - selfPart(a, p, from); }, /* 만기: f = −(원금 + 이자)라서 이자가 '번 돈'으로 남아요 */
    endFlow: function (p, gain) { return -(p + (gain || 0)); },
    gainGuess: function (got, p, due) { return Math.max(0, got - p - (due || 0)); }, /* 만기에 받은 돈 가운데 이자·지원금 어림 */
    /* 저장 전에 물을 만큼 크게 바뀌었는지. set = 적어 둔 넣은 돈(없으면 null), due = 넣기로 한 돈, R = { ratio, minDiff, zeroFrom }
       돌려주는 값: null 또는 { k: 'zero'|'up'|'down'|'less'|'more', r 배수, d 금액 } */
    jump: function (a, v, p, set, due, R) {
      if (p === null || p === undefined || v === null) { return null; }
      var g = isDebt(a) ? -1 : 1, x = v * g, y = p * g, base = Math.max(0, y + (set !== null ? set : due || 0) * g), top = Math.max(R.ratio, 1);
      if (x === 0 && y >= R.zeroFrom && !(set !== null && base === 0)) { return { k: 'zero' }; }
      if (y <= 0 || x <= 0) { return null; }
      if (isSteady(a) && g > 0) {
        var low = Math.min(y, base), more = x - base;
        if (low - x >= R.minDiff) { return { k: 'less', d: low - x }; }
        if (more >= Math.max(R.minDiff * 5, y * 0.2) || (more >= R.minDiff && base > 0 && x / base >= top)) { return { k: 'more', d: more }; }
        return null;
      }
      if (set !== null && base > 0) { y = base; }
      if (Math.abs(x - y) < R.minDiff) { return null; }
      var r = x / y; return r >= top ? { k: 'up', r: r } : r <= 1 / top ? { k: 'down', r: 1 / r } : null;
    },
    /* '더 넣은 돈이 있나요?'를 물을지: 넣기로 한 돈보다 더 늘어난 금액이 클 때. 오르내리는 자산은 15%, 나머지는 2% */
    askMore: function (a, p, v, due) {
      if (!p || !v || kindOf(a).all) { return false; }
      var up = v - p - (due || 0), w = isWild(a); return up >= (w ? 100000 : 50000) && up / p >= (w ? 0.15 : 0.02);
    },
    /* 넣은 돈에 견줘 얼마나 벌었는지. L = [{ p, v, f }] 기록 차례대로. 처음 금액 + 그 뒤 넣은 돈이 밑돈 */
    roi: function (L) {
      if (!L.length) { return null; } var base = L[0].p || 0, gain = 0;
      L.forEach(function (x) { if (x.f > 0) { base += x.f; } gain += (x.v || 0) - (x.p || 0) - x.f; });
      return base > 0 ? { base: base, gain: gain, pct: gain / base * 100 } : null;
    },
    /* 목표에 닿는 때. pts = [[시각, 순자산]] 확정 기록, saves = [{ m 매달(내 몫), s 시작, e 끝나는 때 또는 null }], plan = 매달 모을 돈(없으면 null)
       최근 1년의 빠르기에서 끝났거나 끝날 적금을 빼며 앞으로 가요 */
    eta: function (pts, goal, saves, plan) {
      var DAY = 86400000, MO = 30.4375 * DAY, YR = 366 * DAY, n0 = pts.length; if (!n0) { return { k: '' }; }
      var last = pts[n0 - 1], gap = goal - last[1]; if (gap <= 0) { return { k: 'done' }; }
      var LIM = 50 * 365.25 * DAY; if (plan > 0) { var tp = gap / plan * MO; return tp > LIM ? { k: 'far', plan: true } : { k: 'ok', a: last[0] + tp, b: last[0] + tp, plan: true }; }
      var w = pts.filter(function (q) { return last[0] - q[0] <= YR; }), n = w.length; if (n < 3 || last[0] - w[0][0] < 90 * DAY) { return { k: 'few' }; }
      var mx = 0, my = 0, sxy = 0, sxx = 0; w.forEach(function (q) { mx += q[0] / n; my += q[1] / n; });
      w.forEach(function (q) { var dx = q[0] - mx; sxy += dx * (q[1] - my); sxx += dx * dx; });
      var sl = sxx > 0 ? sxy / sxx : 0; if (sl <= 0) { return { k: 'flat' }; }
      var rss = 0; w.forEach(function (q) { var e = q[1] - (my + sl * (q[0] - mx)); rss += e * e; });
      var se = n > 2 && sxx > 0 ? Math.sqrt(rss / (n - 2) / sxx) : 0, span = last[0] - w[0][0], cut = false, ends = [];
      (saves || []).forEach(function (x) {
        if (x.e === null || !(x.m > 0)) { return; }
        if (x.e <= last[0]) { var on = Math.max(0, x.e - Math.max(x.s || 0, w[0][0])); if (on > 0) { sl -= x.m / MO * on / span; cut = true; } return; }
        ends.push(x);
      });
      ends.sort(function (a, b) { return a.e - b.e; });
      var reach = function (r) { /* 빠르기 r에서 시작해 적금이 끝날 때마다 줄이며 */
        var t = last[0], left = gap, used = false;
        for (var i = 0; i < ends.length; i++) { if (r > 0 && left / r <= ends[i].e - t) { break; } left -= r * (ends[i].e - t); t = ends[i].e; r -= ends[i].m / MO; used = true; }
        return { t: r > 0 ? t + left / r : Infinity, cut: used };
      };
      if (sl <= 0 && cut) { return { k: 'stop', cut: true }; }
      var mid = reach(sl); if (mid.cut) { cut = true; } if (mid.t === Infinity) { return { k: 'stop', cut: true }; }
      if (mid.t - last[0] > LIM) { return { k: 'far', cut: cut }; }
      var late = reach(sl - se).t; return { k: 'ok', a: reach(sl + se).t, b: late - last[0] > LIM ? Infinity : late, cut: cut };
    },
    /* 자산이 max개를 넘으면 큰 순서로 max−1개만 이름을 보이고 나머지는 '그 밖'. 돌려주는 값은 자리 번호 */
    topIdx: function (vals, max) {
      var all = vals.map(function (_, i) { return i; }); if (vals.length <= max) { return { keep: all, rest: [] }; }
      var by = all.slice().sort(function (a, b) { return Math.max(0, vals[b] || 0) - Math.max(0, vals[a] || 0) || a - b; });
      return { keep: by.slice(0, max - 1), rest: by.slice(max - 1) };
    }
  };
