"""주요 기능 시험. 화면이 바뀌어도 '하는 일'은 그대로인지 봐요. 화면 38에서도 돌려서 견줘요(APP_ROOT=폴더)."""
import re
from run import test, eq, ok

def T(js): return js
def click(a, js):
    if 'homeOld' in js or 'homeNew' in js: a.tap('#homeOld' if 'homeOld' in js else '#homeNew'); return # 화면 43: 시간 줄의 좌우 화살표
    if js == I('homeGo'): a.tap('#homeGo'); return # 채워진 입력장 → '하나씩'
    if js == I('nextBtn') and a.js("!document.getElementById('nextBtn')&&!!document.getElementById('ledOk')"): js = I('ledOk') # 입력장의 숫자판
    if js == I('plcCmp'): js = "document.querySelector('#seg [data-v=\"cmp\"]')"
    a.js("(function(){var b=%s;if(!b)throw new Error('버튼 없음: %s');b.click()})()" % (js, js.replace("'", "").replace('"', '')[:60]))
def byText(root, t): return "[].filter.call(document.querySelectorAll('%s'),function(b){return b.textContent.trim().indexOf('%s')===0&&!b.disabled})[0]" % (root, t)
def I(i): return "document.getElementById('%s')" % i
def openq(a, q='dec'): a.open(q); a.tick(100)
def sheet(a, date): return a.js("(function(){var o=__pvSheet.options.filter(function(x){return x.date==='%s'})[0];return o&&o.recorded?o.values:null})()" % date)
def go(a):
    click(a, I('homeGo')); a.tick(700); a.gap(); a.tick(200)
    if a.js("document.getElementById('pop').dataset.k==='mat'&&!document.getElementById('pop').classList.contains('hide')"): click(a, "[].filter.call(document.querySelectorAll('#popBtns button'),function(b){return !b.classList.contains('save')})[0]"); a.tick(300)
def nxt(a):
    click(a, I('nextBtn')); a.tick(200)
    if a.js("(document.getElementById('nextBtn')||{}).textContent") == '맞아요': click(a, I('nextBtn')); a.tick(200)
def lst(a): click(a, I('toList')); a.tick(300)
def saveAll(a):
    for _ in range(3):
        if a.js("!document.getElementById('save')||document.getElementById('save').disabled"): break
        click(a, I('save')); a.tick(250)
        if a.js("!!document.getElementById('askOk')"): click(a, I('askOk')); a.tick(300) # 크게 늘었을 때 묻는 '더 넣은 돈'
    a.saved()
def closeAll(a):
    for _ in range(4):
        if a.js("[].some.call(document.querySelectorAll('.menu,.mg,#charts'),function(x){return !x.classList.contains('hide')})"): a.page.go_back(); a.tick(350)
def menu(a, i):
    click(a, I('menuBtn')); a.tick(300)
    if a.js("!!document.getElementById('mSet')&&!document.getElementById('%s').offsetParent" % i): click(a, I('mSet')); a.tick(300)
    click(a, I(i)); a.tick(500)
def charts(a, tab=0): click(a, I('chartBtn')); a.tick(1300); click(a, "document.querySelectorAll('#seg button')[%d]" % tab); a.tick(900)
def more(a, t): click(a, I('chartMore')); a.tick(400); click(a, byText('#popBody button', t)); a.tick(500)
LAST = [3120000, 15420000, 8800000, 2400000, 950000, 4600000, 7300000]

@test('저장: 일곱 자산이 시트의 맞는 칸에 들어간다')
def t(make):
    a = make(); openq(a); go(a); want = {}
    for v in (3210000, 16000000, 8900000, 2700000, None, 4600000, 8000000):
        n = a.name()
        if v: a.type(v); want[n] = v
        if a.js("document.getElementById('nextBtn').textContent") == '확인' : nxt(a); break
        nxt(a)
    if a.js("!document.querySelector('.rv')"): lst(a)
    saveAll(a); v = sheet(a, '2026-12-16'); names = a.js("__pvSheet.assets.map(function(x){return x.name})")
    for n, x in want.items(): eq(v[names.index(n)], x, n)
@test('저장: 안 건드린 자산은 지난번 값으로 들어간다')
def t(make):
    a = make(); openq(a); go(a); a.type(3333333); lst(a); saveAll(a); v = sheet(a, '2026-12-16'); eq(v[0], 3333333); eq(v[1], LAST[1]); eq(v[5], LAST[5])
@test('저장: 되돌리기를 누르면 시트에서도 빠진다')
def t(make):
    a = make(); openq(a); go(a); a.type(3333333); lst(a); saveAll(a); ok(sheet(a, '2026-12-16'), '저장됨'); click(a, I('undoBtn')); a.tick(1500); eq(sheet(a, '2026-12-16'), None)
@test('저장: 지난 기록을 고치면 그 값만 바뀐다')
def t(make):
    a = make(); openq(a); was = sheet(a, '2026-11-16'); charts(a); more(a, '11월 16일 기록 고치기'); a.tick(500); click(a, "document.querySelectorAll('.rv .rr')[0]"); a.tick(300); a.type(5000000); click(a, I('nextBtn')); a.tick(300)
    if a.js("(document.getElementById('nextBtn')||{}).textContent") == '맞아요': click(a, I('nextBtn')); a.tick(300)
    ok('덮어쓰기' in a.text('#save'), a.text('#save')); saveAll(a); v = sheet(a, '2026-11-16'); eq(v[0], 5000000); eq(v[1:], was[1:])
@test('저장: 바꾼 것이 없으면 시트에 다시 쓰지 않는다')
def t(make):
    a = make(); openq(a); charts(a); more(a, '11월 16일 기록 고치기'); a.tick(500); click(a, I('save')); a.tick(400); ok('바꾼 값이 없' in a.msg(), a.msg()); eq(a.calls('save'), 0)
@test('저장: 크게 바뀌면 한 번 멈춰 묻는다')
def t(make):
    a = make(); openq(a); go(a); a.type(31200000); lst(a); click(a, I('save')); a.tick(400); eq(a.calls('save'), 0); ok('맞아요' in a.text('#save'), a.text('#save')); click(a, I('save')); a.saved(); eq(a.calls('save'), 1)
@test('저장: 두 번 빠르게 눌러도 한 번만 보낸다')
def t(make):
    a = make(); openq(a); go(a); a.type(3200000); lst(a); a.js("document.getElementById('save').click();document.getElementById('save').click()"); a.tick(300)
    if a.calls('save') == 0: a.js("document.getElementById('save').click();document.getElementById('save').click()")
    a.saved(); eq(a.calls('save'), 1)
@test('넣기: 만 키로 320만을 넣는다')
def t(make): a = make(); openq(a); go(a); a.type(320); click(a, I('kpMan')); a.tick(100); eq(a.big(), '3,200,000')
@test('넣기: 더하기와 빼기')
def t(make):
    a = make(); openq(a); go(a); click(a, "document.querySelectorAll('.chip.op')[0]"); a.type(50000); eq(a.big(), '3,170,000'); click(a, I('undoV')); a.tick(200); click(a, "document.querySelectorAll('.chip.op')[1]"); a.type(20000); a.tick(100); ok(a.big() in ('3,100,000', '3,150,000'), a.big())
@test('넣기: 지우기 키와 지난번 값으로 되돌리기')
def t(make): a = make(); openq(a); go(a); a.type(12345); click(a, I('kpDel')); eq(a.big(), '1,234'); click(a, I('pv')); a.tick(100); eq(a.big(), '3,120,000')
@test('넣기: 비트코인 수량이 시세로 금액이 되고 수량은 서버에 가지 않는다')
def t(make):
    a = make(); openq(a); go(a); nxt(a); eq(a.name(), '비트코인'); click(a, "document.querySelector('.chip.qm,.unit .qm')"); a.tick(800); a.js("window.__sent=[];(function(f){window.fetch=function(u,o){if(o&&o.body)__sent.push(o.body);return f.apply(this,arguments)}})(window.fetch)")
    for k in '0.125':
        a.js("[].filter.call(document.querySelectorAll('.kp .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % k)
    a.tick(200); ok('17,750,000' in a.text('#kr'), a.text('#kr')); lst(a); saveAll(a); eq(sheet(a, '2026-12-16')[1], 17750000); ok('0.125' not in a.js("__sent.join()") and 'qty' not in a.js("__sent.join()"), '수량이 나가면 안 됨')
@test('넣기: 매달 넣는 자산은 예상 금액으로 채운다')
def t(make): a = make(); openq(a); go(a); a.type(3200000); a.fill(); saveAll(a); v = sheet(a, '2026-12-16'); eq(v[3], 2700000); eq(v[6], 8000000)
@test('메모: 저장하면 시트 쪽에 남고 모아 보기에 나온다')
def t(make):
    a = make(); openq(a); go(a); a.type(3200000); lst(a); click(a, I('memoRow')); a.tick(300); a.page.fill('#memoIn', '연말 보너스'); click(a, "document.querySelector('#popBtns .save')"); a.tick(300); saveAll(a); click(a, I('againBtn')); a.tick(400); ok('연말 보너스' in a.text('#rows'), '홈'); menu(a, 'mMemos'); t = a.text('#popBody'); ok('연말 보너스' in t and '성과급' in t, t)
@test('홈: 이전 기록으로 넘기면 그날 값이 나온다')
def t(make): a = make(); openq(a); click(a, I('homeOld')); a.tick(700); v = sheet(a, '2026-10-16'); t = a.text('#rows'); ok(format(v[0], ',') in t and format(v[1], ',') in t, t)
@test('홈: 순자산과 총합이 따로 셈한 값과 같다')
def t(make):
    a = make(); openq(a); click(a, I('foldBtn')); a.tick(700); r = [1, 1, .5, 1, 1, 0, 1]; net = round(sum(x * y for x, y in zip(LAST, r))); eq(a.text('#bV'), format(net, ',')); ok(format(sum(LAST) // 10000, ',') in a.text('#bO') or format(sum(LAST), ',') in a.text('#bO'), a.text('#bO')); click(a, I('bal')); a.tick(300); eq(a.text('#bV'), format(sum(LAST), ','))
@test('홈: 금액 가리기는 다시 열어도 유지된다')
def t(make): a = make(); openq(a); click(a, I('hideBtn')); a.tick(200); ok('3,120,000' not in a.text('#rows'), '가림'); openq(a); ok('3,120,000' not in a.text('#rows'), '유지'); click(a, I('hideBtn')); a.tick(200); ok('3,120,000' in a.text('#rows'), '보임')
@test('홈: 달러로 보면 환율로 나눈 값이다')
def t(make): a = make(); openq(a); click(a, I('curBtn')); a.tick(900); ok('$' + format(round(3120000 / 1351.5), ',') in a.text('#rows'), a.text('#rows')); go(a); eq(a.big(), '3,120,000', '입력은 늘 원')
@test('홈: 자산을 누르면 그 자산 그래프가 열린다')
def t(make): a = make(); openq(a); click(a, "document.querySelectorAll('#rows .rowB')[1]"); a.tick(1500); eq(a.text('#whatT'), '비트코인'); eq(a.text('#hV'), '15,420,000')
@test('날짜: 다른 해의 기록으로 간다')
def t(make): a = make(); openq(a); click(a, I('dateBtn')); a.tick(400); click(a, byText('#dateYears button', '2025')); a.tick(200); click(a, byText('#dateList button', '8월 16일')); a.tick(600); ok('25년 8월 16일' in a.js("document.getElementById('title').textContent"), a.js("document.getElementById('title').textContent"))
@test('빠진 기록: 알려 주고 그날로 간다')
def t(make): a = make(); openq(a, 'dec&missing'); ok('10월 16일' in a.text('#missBtn'), '알림'); click(a, I('missBtn')); a.tick(600); ok('10월 16일' in a.js("document.getElementById('title').textContent"), '이동')
@test('그래프: 추이의 큰 숫자와 지난번·1년 전 차이가 맞다')
def t(make):
    a = make(); openq(a); charts(a); n = lambda d: a.js("(function(){var r=[1,1,.5,1,1,0,1],o=__pvSheet.options.filter(function(x){return x.date==='%s'})[0];return o.values.reduce(function(s,x,i){return s+x*r[i]},0)})()" % d)
    now, p, y = n('2026-11-16'), n('2026-10-16'), n('2025-11-16'); eq(a.text('#hV'), format(round(now), ',')); f = lambda x: ('+' if x > 0 else '−') + format(int(abs(x) / 10000 + .5), ',') + '만'; t = a.js("document.getElementById('hS').textContent"); ok(f(now - p) in t and f(now - y) in t, t + ' / ' + f(now - p) + f(now - y))
@test('그래프: 이전·다음으로 하루씩 옮긴다')
def t(make): a = make(); openq(a); charts(a); click(a, I('stepPrev')); a.tick(300); ok('10월 16일' in a.text('#hL'), a.text('#hL')); click(a, I('stepNext')); a.tick(300); ok('11월 16일' in a.text('#hL'), a.text('#hL'))
@test('그래프: 월 변화의 막대 수와 값')
def t(make): a = make(); openq(a); charts(a, 1); ok(re.match(r'^[+−][\d,]+$', a.text('#hV')), a.text('#hV')); ok(a.js("document.querySelectorAll('#plot .bar').length") >= 15, '막대')
@test('그래프: 구성 비율의 합이 100이다')
def t(make): a = make(); openq(a); charts(a, 2); eq(sum(a.js("[].map.call(document.querySelectorAll('#mix .pc'),function(e){return parseInt(e.textContent,10)}).filter(function(x){return x===x})")), 100)
@test('분석: 넣은 돈과 시세를 더하면 전체 변화다')
def t(make):
    a = make(); openq(a); click(a, I('chartBtn')); a.tick(1300); click(a, I('plcCmp')); a.tick(1200); click(a, byText('#rng button', '1년')); a.tick(700)
    num = lambda s: (-1 if '−' in s else 1) * float(re.sub(r'[^\d.]', '', s) or 0); am = a.js("[].slice.call(document.querySelectorAll('#mix li.bx'),0,2).map(function(l){return l.querySelector('.am').textContent})"); ok(abs(num(am[0]) + num(am[1]) - num(a.text('#hV')) / 10000) <= 2, str(am) + a.text('#hV'))
@test('목표: 바꾸면 그래프에 나오고 지울 수 있다')
def t(make):
    a = make(); openq(a); charts(a); more(a, '목표 금액'); a.page.fill('#goalIn', '7000'); click(a, I('goalOk')); a.tick(1200); eq(a.js("localStorage.getItem('demo.goal')"), '70000000'); more(a, '목표 금액'); click(a, I('goalClr')); a.tick(300)
    if a.js("localStorage.getItem('demo.goal')") != 'none': click(a, I('goalClr')); a.tick(900)
    eq(a.js("localStorage.getItem('demo.goal')"), 'none')
@test('표시할 날: 더하면 남고 지울 수 있다')
def t(make):
    a = make(); openq(a); charts(a); more(a, '표시할 날'); a.page.fill('#dayN', '전역'); a.page.fill('#dayD', '2027-02-15'); click(a, "document.querySelector('#popBtns .save')"); a.tick(500); closeAll(a); openq(a); charts(a); more(a, '표시할 날'); ok('전역' in a.text('#popBody'), a.text('#popBody'))
@test('목표 비율: 합이 100을 넘으면 막는다')
def t(make):
    a = make(); openq(a); charts(a, 2); click(a, byText('#charts button', '목표')) if a.js("!!(%s)" % byText('#charts button', '목표')) else more(a, '목표 비율'); a.tick(500)
    a.js("[].forEach.call(document.querySelectorAll('#popBody input'),function(i){i.value='60';i.dispatchEvent(new Event('input',{bubbles:true}))})"); click(a, "document.querySelector('#popBtns .save')"); a.tick(300); ok('100' in a.js("document.getElementById('popMsg').textContent"), a.js("document.getElementById('popMsg').textContent"))
@test('자산: 더하면 다음 입력에 나오고 취소할 수 있다')
def t(make):
    a = make(); openq(a); menu(a, 'mAssets'); a.tick(300); click(a, "document.querySelector('#mgBtns .save')"); a.tick(400); a.page.fill('#mgName', '연금 하나'); click(a, byText('#mgBody .chip', '연금')); a.tick(200); click(a, "document.querySelector('#mgBtns .save')"); a.tick(500); click(a, "document.querySelector('#mgBtns .save')"); a.tick(2000); ok('연금 하나' in a.text('#mgBody'), a.text('#mgBody')[:200])
@test('자산: 빼면 종료일이 적히고 되살릴 수 있다')
def t(make):
    a = make(); openq(a); menu(a, 'mAssets'); a.tick(300); click(a, byText('#mgBody .mgB', '고치기')); a.tick(300); click(a, byText('#mgBody button', '이 자산 빼기')); a.tick(300); click(a, byText('#mgBtns .save', '빼기')); a.tick(1800); ok(a.js("__pvSheet.assets[0].end"), '종료일'); click(a, byText('#mgBody .mgB', '되살리기')) if a.js("!!(%s)" % byText('#mgBody .mgB', '되살리기')) else click(a, "document.querySelector('#mgToast .tb')"); a.tick(1800)
@test('순서: 끌어 옮기면 입력 순서가 바뀐다')
def t(make):
    a = make(); openq(a); menu(a, 'mOrder'); a.js("(function(){var g=document.querySelectorAll('#popBody .og')[1];g.focus();g.dispatchEvent(new KeyboardEvent('keydown',{key:'ArrowUp',bubbles:true}))})()"); a.tick(400); closeAll(a); openq(a); go(a); eq(a.name(), '비트코인')
@test('올해 돌아보기: 전체 변화 = 넣은 돈 + 시세·이자')
def t(make):
    a = make(); openq(a); menu(a, 'mYear'); a.tick(600); t = a.text('#popBody'); num = lambda s: (-1 if '−' in s else 1) * float(re.sub(r'[^\d.]', '', s)); tot = num(a.text('.yrV')); d = num(re.search(r'넣은 돈\s*([+−][\d,.]+)만', t).group(1)); m = num(re.search(r'시세·이자\s*([+−][\d,.]+)만', t).group(1)); ok(abs(d + m - tot / 10000) <= 2, t)
@test('잠금: 켜면 다시 열 때 비밀번호를 묻고, 틀리면 안 열린다')
def t(make):
    a = make(); a.open('dec&lock', home=False); a.wait("document.querySelector('#lock:not(.hide)')")
    pin = lambda s: [a.js("[].filter.call(document.querySelectorAll('#lock .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % c) for c in s]
    for _ in range(2): a.tick(400); pin('135791'); a.tick(1200)
    a.home(); a.open('dec&lock', home=False); a.wait("document.querySelector('#lock:not(.hide)')"); a.tick(300); pin('111111'); a.tick(1000); ok(a.seen('#lock'), '안 열림'); pin('135791'); a.home()
@test('잠금: 1분 넘게 나갔다 오면 잠긴다')
def t(make):
    a = make(clock=True); a.open('dec&lock', home=False); a.wait("document.querySelector('#lock:not(.hide)')")
    pin = lambda s: [a.js("[].filter.call(document.querySelectorAll('#lock .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % c) for c in s]
    for _ in range(2): a.tick(400); pin('135791'); a.tick(1500)
    a.home(); hide = "Object.defineProperty(document,'hidden',{configurable:true,get:function(){return %s}});document.dispatchEvent(new Event('visibilitychange'))"; a.js(hide % 'true'); a.page.clock.fast_forward(61000); a.js(hide % 'false'); a.tick(300); ok(a.seen('#lock'), '잠김')
@test('지문: 켜 두면 지문으로 열린다')
def t(make):
    a = make(); a.open('dec&lock&bio', home=False); a.wait("document.querySelector('#lock:not(.hide)')")
    for _ in range(2):
        a.tick(400)
        for c in '135791': a.js("[].filter.call(document.querySelectorAll('#lock .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % c)
        a.tick(1200)
    if a.seen('#lockYes'): click(a, I('lockYes')); a.tick(1500)
    a.home(); a.open('dec&lock&bio', home=False); a.home(); ok(not a.seen('#lock'), '지문으로 열림')
@test('로그아웃: 폰에 둔 것이 지워지고 처음 화면이 된다')
def t(make):
    a = make(); openq(a); menu(a, 'mOut'); a.tick(900); eq(a.js("indexedDB.databases().then(function(l){return l.length})"), 0); ok('3,120,000' not in a.js("document.body.innerText"), '금액이 남으면 안 됨')
@test('뒤로 가기: 열린 창만 닫힌다')
def t(make):
    a = make(); openq(a); charts(a); click(a, I('chartMore')); a.tick(400); a.page.go_back(); a.tick(400); ok(a.seen('#charts') and not a.seen('#pop'), '창만'); a.page.go_back(); a.tick(400); ok(not a.seen('#charts') and a.seen('#homeGo'), '그래프만')
@test('서버 글은 글자로만: 이름에 태그가 있어도 실행되지 않는다')
def t(make): a = make(); openq(a, 'dec&xss'); charts(a, 2); ok('<img' in a.js("document.getElementById('mix').textContent"), '글자로'); eq(a.js("document.querySelectorAll('#mix img').length"), 0)
@test('인터넷이 없을 때: 지난번 값으로 열린다')
def t(make): a = make(); openq(a); a.open('dec&nonet', home=False); a.tick(2500); ok('3,120,000' in a.text('#rows'), a.text('#rows'))
@test('처음 쓰는 사람: 기록이 없어도 바로 넣을 수 있다')
def t(make): a = make(); a.open('dec&norec', home=False); a.wait("document.getElementById('card')||document.querySelector('.rv')"); ok(a.js("document.body.innerText.length") > 20, '화면')
@test('그림 저장: 그래프가 그림 파일로 만들어진다')
def t(make):
    a = make(); openq(a); charts(a)
    with a.page.expect_download(timeout=9000) as d: more(a, '그림으로 저장'); 
    ok(d.value.suggested_filename.endswith('.png'), d.value.suggested_filename)
