  /* 18 그림으로 저장: 위 큰 숫자 + 그래프 + 아래 목록을 PNG 한 장으로. 금액이 담기니 한 번 더 눌러야 저장해요 */
  var picBusy = false, sayT = 0;
  function chartSay(t, kind) { var m = $('chartMsg'); m.className = 'cmsg' + (kind ? ' ' + kind : '') + (t ? ' on' : ''); m.textContent = t || ''; clearTimeout(sayT); if (t) { sayT = setTimeout(function () { m.classList.remove('on'); }, 5200); } }
  var PIC_P = ['fill', 'fill-opacity', 'stroke', 'stroke-width', 'stroke-opacity', 'stroke-dasharray', 'stroke-dashoffset', 'stroke-linecap', 'stroke-linejoin', 'opacity', 'font-size', 'font-weight', 'font-family', 'paint-order', 'text-anchor', 'stop-color', 'stop-opacity'];
  function picInline(a, b) { /* 화면 CSS를 그림 안 속성으로 옮겨요(그림 파일은 바깥 CSS를 못 읽어서) */
    var oa = [a].concat([].slice.call(a.querySelectorAll('*'))), ob = [b].concat([].slice.call(b.querySelectorAll('*')));
    oa.forEach(function (n, i) {
      var m = ob[i]; if (!m) { return; } var cs = getComputedStyle(n);
      PIC_P.forEach(function (p) { var v = cs.getPropertyValue(p); if (v) { m.setAttribute(p, v); } });
      m.removeAttribute('class'); m.removeAttribute('style');
    });
  }
  function picText(ctx, t, x, y, font, color, align) { ctx.font = font; ctx.fillStyle = color; ctx.textAlign = align || 'left'; ctx.fillText(t, x, y); }
  function makePic() {
    var svg = $('plot').querySelector('svg');
    if (!svg || !window.XMLSerializer || !document.createElement('canvas').getContext) { return Promise.reject(new Error('none')); }
    var vb = (svg.getAttribute('viewBox') || '').split(/\s+/).map(Number), W = vb[2] || svg.clientWidth, H = vb[3] || svg.clientHeight;
    var cl = svg.cloneNode(true); picInline(svg, cl);
    [].slice.call(cl.querySelectorAll('*')).forEach(function (n) { if (n.getAttribute('opacity') === '0') { n.parentNode.removeChild(n); } });
    cl.setAttribute('xmlns', 'http://www.w3.org/2000/svg'); cl.setAttribute('width', W); cl.setAttribute('height', H);
    var xml = new XMLSerializer().serializeToString(cl);
    var ink = getComputedStyle($('hV')).color, mute = getComputedStyle($('hL')).color, bg = getComputedStyle($('charts')).backgroundColor; if (!bg || /rgba(.*,s*0)/.test(bg)) { bg = '#ffffff'; }
    var items = $('mix').hidden ? [] : [].slice.call($('mix').children).slice(0, 9);
    var P = 20, HERO = 92, LI = 24, FOOT = 34, sc = 2, CW = W + P * 2, CH = P + HERO + H + 10 + items.length * LI + FOOT;
    var FF = (getComputedStyle(document.body).fontFamily || '') || '"Pretendard Variable", system-ui, sans-serif'; // 화면에 쓰는 글꼴 그대로
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () {
        try {
          var c = document.createElement('canvas'); c.width = CW * sc; c.height = CH * sc;
          var x = c.getContext('2d'); x.scale(sc, sc);
          x.fillStyle = bg; x.fillRect(0, 0, CW, CH);
          picText(x, $('whatT').textContent + ' · ' + $('hL').textContent, P, P + 14, '600 13px ' + FF, mute);
          picText(x, $('hV').textContent, P, P + 50, '800 32px ' + FF, ink);
          picText(x, [].map.call($('hS').children, function (n) { return n.textContent; }).join(' · '), P, P + 76, '500 13px ' + FF, mute);
          x.drawImage(img, P, P + HERO, W, H);
          var y = P + HERO + H + 10;
          items.forEach(function (li) {
            var mk = li.querySelector('.mk'), nm = li.querySelector('.nm'), am = li.querySelector('.am'), pc = li.querySelector('.pc');
            if (mk) { x.fillStyle = getComputedStyle(mk).backgroundColor; x.fillRect(P, y + 6, 10, 10); }
            picText(x, nm ? nm.textContent : li.textContent, P + (mk ? 18 : 0), y + 15, '500 13px ' + FF, nm ? ink : mute);
            if (am) { picText(x, am.textContent, CW - P - (pc && pc.textContent ? 46 : 0), y + 15, '650 13px ' + FF, getComputedStyle(am).color, 'right'); }
            if (pc && pc.textContent) { picText(x, pc.textContent, CW - P, y + 15, '500 13px ' + FF, mute, 'right'); }
            y += LI;
          });
          picText(x, '자산 기록 · ' + dlong(D.today) + ' 만듦', P, CH - 14, '500 11px ' + FF, mute);
          c.toBlob(function (b) { if (b) { res(b); } else { rej(new Error('blob')); } }, 'image/png');
        } catch (e) { rej(e); }
      };
      img.onerror = function () { rej(new Error('img')); };
      img.src = 'data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
    });
  }
  function cardFile() { /* 저장용 사진: 화면 크기와 상관없이 늘 가로 1080, 세로 1350 */
    var d = cardD; if (!d) { return Promise.reject(new Error('none')); }
    return new Promise(function (res, rej) { try { cardCanvas(360, 450, 3, d).toBlob(function (b) { if (b) { res(b); } else { rej(new Error('blob')); } }, 'image/png'); } catch (e) { rej(e); } });
  }
  function canShare() { try { return !!(navigator.canShare && window.File && navigator.canShare({ files: [new File([''], 'a.png', { type: 'image/png' })] })); } catch (e) { return false; } }
  function sharePic() { /* 폰의 공유 창: 블로그·메신저로 바로 */
    if (picBusy || !cardD) { return; } var name = '자산구성-' + cardD.ymd + '.png'; picBusy = true;
    cardFile().then(function (b) { return navigator.share({ files: [new File([b], name, { type: 'image/png' })] }); }).then(function () { picBusy = false; }, function (e) { picBusy = false; if (!e || e.name !== 'AbortError') { chartSay('공유하지 못했어요', 'bad'); } });
  }
  function savePic() {
    if (picBusy || !trend) { return; }
    picBusy = true;
    var card = cardOn() && cardD; (card ? cardFile() : makePic()).then(function (blob) {
      picBusy = false;
      var name = card ? '자산구성-' + card.ymd + '.png' : '자산그래프-' + D.today + '.png', a = document.createElement('a');
      if ('download' in a && window.URL && URL.createObjectURL) {
        var u = URL.createObjectURL(blob); a.href = u; a.download = name; document.body.appendChild(a); a.click(); a.parentNode.removeChild(a);
        setTimeout(function () { URL.revokeObjectURL(u); }, 30000);
        buzz(12); chartSay('사진으로 저장했어요'); return;
      }
      chartSay('이 브라우저는 그림 저장을 못 해요', 'bad');
    }, function () { picBusy = false; chartSay('그림을 만들지 못했어요', 'bad'); });
  };
  $('chartBtn').onclick = openCharts;
  /* 화면 29: 손가락으로 쓰는 중인지 표시해요. 그래프를 닫거나 폰 뒤로 가기로 돌아올 때 머리 버튼에 테두리가 남지 않게 */
  document.addEventListener('pointerdown', function (e) { if (e.pointerType === 'mouse') { document.documentElement.removeAttribute('data-touch'); } else { document.documentElement.setAttribute('data-touch', ''); } }, true);
  document.addEventListener('keydown', function (e) { if (e.key === 'Tab') { document.documentElement.removeAttribute('data-touch'); } }, true);
  $('plcSeen').onclick = function () { goPlace('see'); }; $('plcCmp').onclick = function () { goPlace('cmp'); };
  $('chartClose').onclick = function () { closeCharts(false); };
  $('whatK').onclick = openWhat;
  /* 화면 31 더보기: 가끔 쓰는 일은 여기 한곳에 */
  $('chartMore').onclick = function () {
    if (!trend) { return; }
    popOpen('more', '더보기', function (body) {
      var L = el('div', 'whL'), add = function (t, fn) { var b = el('button', 'mi', t); b.type = 'button'; b.onclick = function () { fn(b); }; L.appendChild(b); };
      var T = shownT || trend, d = T.dates[selGet()], oi = d && optAt(d) ? optIndex(d) : -1, risky = edited && mode === 'edit' && !(cur && D.options[oi] === cur);
      if (oi >= 0) { add(dshort(d) + ' 기록 고치기', function (b) { if (risky && !edArmed) { edArmed = true; b.textContent = '적던 값 지우고 고치기'; b.classList.add('danger'); return; } popClose(true); editFromChart(oi); }); }
      add('목표 금액', function () { popClose(true); openGoal(); });
      if (view === 'mix' && tgArgs) { add('목표 비율', function () { popClose(true); openTargets(tgArgs.names, tgArgs.pc); }); }
      add('표시할 날', function () { popClose(true); openDays(); });
      add('그림으로 저장', function () { popClose(true); savePic(); });
      body.appendChild(L);
    });
  };
  var chartKeep = false;
  window.addEventListener('popstate', function () { if (chartKeep) { chartKeep = false; return; } if (chartsOpen) { closeCharts(true); } });
  document.addEventListener('keydown', function (e) { if (chartsOpen && e.key === 'Escape') { closeCharts(false); } });

