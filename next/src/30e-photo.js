  /* ---------- 다음 버전 5: 사진으로 채우기 (흐름만 보는 가짜) ----------
     입력 목록의 카메라. 여기서는 가짜 사진과 정해 둔 답으로 흐름만 보여요. 진짜 사진을 고르거나 읽지 않아요.
     읽은 값은 사람이 보고 '넣기'를 눌러야 목록에 들어가고, 시트에는 그 뒤에 '저장'을 눌러야 올라가요. 잘 안 읽힌 줄은 꺼 둔 채로 보여요. */
  function camIcon() { var g = sv('svg', { viewBox: '0 0 24 24', 'aria-hidden': 'true', focusable: 'false' }); sv('path', { d: 'M4 8.5A1.5 1.5 0 0 1 5.5 7H8l1.4-2h5.2L16 7h2.5A1.5 1.5 0 0 1 20 8.5v9a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 17.5z' }, g); sv('circle', { cx: 12, cy: 12.8, r: 3.4 }, g); return g; }
  function camBtn() { var b = el('button', 'tbk cam', ''); b.type = 'button'; b.id = 'camB'; b.setAttribute('aria-label', '사진으로 채우기'); b.appendChild(camIcon()); b.onclick = function () { if (!busy) { buzz(6); openPhoto(); } }; return b; }
  function photoRows() { /* 가짜 사진에 적힌 줄: 지금 입력 중인 자산에서 만들어요 */
    var want = [[/통장/, '입출금통장', 341200], [/예금/, '정기예금', 0], [/적금/, '자유적금', 300000], [/도약/, '도약계좌', 700000]];
    return want.map(function (w, j) { var s = steps.filter(function (x) { return w[0].test(x.a.name) && x.prev !== null; })[0]; return s ? { s: s, label: w[1], v: s.prev + w[2], sure: j !== 0 } : null; }).filter(Boolean);
  }
  function openPhoto() {
    var rows = photoRows();
    popOpen('photo', '사진으로 채우기', function (body, btns) {
      var shot = function (bad) { var c = el('span', 'shot' + (bad ? ' bad' : '')); c.appendChild(el('span', 'shH', '예시 은행')); rows.forEach(function (r) { var l = el('span', 'shR'); l.appendChild(el('span', '', r.label)); l.appendChild(el('b', '', r.v.toLocaleString('ko-KR') + '원')); c.appendChild(l); }); return c; };
      var pickOne = function () {
        body.textContent = ''; btns.textContent = ''; popSay(''); body.appendChild(el('p', 'popP', '미리보기라 가짜 사진 두 장만 있어요'));
        var g = el('div', 'shG'); [[false, '잘 나온 사진'], [true, '흐린 사진']].forEach(function (z) { var b = el('button', 'shB'); b.type = 'button'; b.appendChild(shot(z[0])); b.appendChild(el('span', 'shN', z[1])); b.onclick = function () { buzz(6); readOne(z[0]); }; g.appendChild(b); }); body.appendChild(g);
      };
      var readOne = function (bad) {
        body.textContent = ''; btns.textContent = ''; var s = shot(bad); s.classList.add('big', 'scan'); body.appendChild(s); popSay('폰 안에서 읽는 중');
        setTimeout(function () { if (popKind !== 'photo' || !s.isConnected) { return; } if (bad) { body.textContent = ''; body.appendChild(el('p', 'popP', '금액을 읽지 못했어요. 더 또렷한 사진을 고르거나 직접 넣어 주세요')); popSay(''); var r = el('div', 'pair'); r.appendChild(popBtn('닫기', 'ghost', function () { popClose(); })); r.appendChild(popBtn('다른 사진', 'save', pickOne)); btns.appendChild(r); return; } result(); }, calm() ? 300 : 1000);
      };
      var result = function () {
        body.textContent = ''; btns.textContent = ''; popSay(''); var on = rows.map(function (r) { return r.sure; }), yes;
        rows.forEach(function (r, j) {
          var b = el('button', 'mi gapI' + (on[j] ? ' on' : ''), ''), n = el('span', 'mt', nmOf(r.s.a.name)); b.type = 'button'; b.setAttribute('role', 'switch'); b.setAttribute('aria-checked', on[j] ? 'true' : 'false'); if (!r.sure) { n.appendChild(el('span', 'phW', '흐릿해요. 맞는지 봐 주세요')); }
          b.appendChild(aIco(r.s.a.name)); b.appendChild(n); b.appendChild(el('span', 'gapV', fmt(r.v))); var w = el('span', 'sw'); w.setAttribute('aria-hidden', 'true'); b.appendChild(w);
          b.onclick = function () { on[j] = !on[j]; b.classList.toggle('on', on[j]); b.setAttribute('aria-checked', on[j] ? 'true' : 'false'); sync(); buzz(6); }; body.appendChild(b);
        });
        var sync = function () { var c = on.filter(Boolean).length; yes.textContent = c ? c + '개 넣기' : '넣기'; yes.disabled = !c; };
        yes = popBtn('', 'save', function () { rows.forEach(function (r, j) { if (!on[j]) { return; } mark(r.s); r.s.v = r.v; r.s.touched = true; r.s.seen = true; }); edited = true; confirmArmed = false; buzz(12); popClose(true); showReview(); }); yes.id = 'photoYes';
        var row = el('div', 'pair'); row.appendChild(popBtn('다시 고르기', 'ghost', pickOne)); row.appendChild(yes); btns.appendChild(row); sync();
      };
      if (rows.length) { pickOne(); } else { body.appendChild(el('p', 'popP', '채울 자산이 없어요')); }
    });
  }
