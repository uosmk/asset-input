  /* ---------- 자산 종류 표 ----------
     새 종류(예: 연금 펀드, 해외 주식)를 더할 때는 여기 한 줄만 더해요. 위에서부터 처음 맞는 줄을 써요.
       cat·name  분류 글자 또는 자산 이름으로 알아보는 법
       sign      -1이면 빚: 빌린 금액 그대로 적고, 시트에는 빼기로 들어가요
       all       바뀐 만큼 모두 '넣거나 뺀 돈'(통장·빚)
       steady    줄지 않는 자산(적금·예금). 줄면 '뺀 돈'으로 셈하고, 저장 전에 한 번 물어요
       wild      값이 오르내리는 자산(투자·코인). 웬만큼 바뀌어도 묻지 않아요
       ratio     지난번의 몇 배부터 물을지 */
  var KINDS = [
    { id: 'debt', cat: /부채|대출|빚/, sign: -1, all: true, ratio: 2 },
    { id: 'coin', cat: /코인|가상/, name: /비트코인|bitcoin|btc/i, wild: true, ratio: 2 },
    { id: 'cash', cat: /현금|통장|입출금/, all: true, ratio: 2 },
    { id: 'invest', cat: /투자|주식|증권|펀드/, wild: true, ratio: 2 },
    { id: 'save', cat: /적금|예금|청약|저축|군|공제/, steady: true, ratio: 2 },
    { id: 'etc', ratio: 1.5 }
  ];
  function kindOf(a) {
    var c = String(a && a.cat || ''), n = String(a && a.name || '');
    return KINDS.filter(function (k) { return (k.cat && k.cat.test(c)) || (k.name && k.name.test(n)) || (!k.cat && !k.name); })[0];
  }
  function isDebt(a) { return kindOf(a).sign === -1; }
  function isWild(a) { return !!kindOf(a).wild; }
  function isSteady(a) { /* 분류가 '현금'이어도 이름이 예금·적금이면 저장 전 물음은 적금처럼 */
    var k = kindOf(a); return !!k.steady || (!k.wild && !k.sign && /적금|예금|청약|저축|공제/.test(a.name || '') && !/파킹|입출금|외화/.test(a.name || ''));
  }
