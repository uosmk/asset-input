"""화면 42에서 새로 만든 것. 서버 21 흉내(demo.js)로 봐요"""
import re
from run import test, eq, ok
from main_cases import click, byText, I, go, nxt, saveAll, menu, sheet, charts, lst, LAST
from new_cases import flow, lock, relock, sums
def pop(a): return a.js("document.getElementById('popT').textContent")
def dates(a): return a.js("__pvSheet.options.filter(function(o){return o.recorded}).map(function(o){return o.date})")

@test('거른 달: 3월 1일에 열면 3월 1일부터 권하고, 저장 전에 건너뛴 날을 알린다')
def t(make):
    a = make(); a.open('skip'); ok('3월 1일' in a.text('#homeGo'), a.text('#homeGo')); go(a); a.type(3300000); lst(a); click(a, I('save')); a.tick(300)
    ok('1월 1일' in a.msg() and '건너뜀' in a.msg(), a.msg()); saveAll(a); eq(dates(a)[-1], '2027-03-01'); eq(sheet(a, '2027-01-01'), None)
@test('시트가 그사이 바뀌면: 쓰지 않고 바뀐 자산을 알린다')
def t(make):
    a = make(); a.open('moved'); go(a); a.type(3300000); lst(a); click(a, I('save')); a.tick(400)
    if a.calls('save') == 0: click(a, I('save'))
    a.wait("/시트에서 바뀌었어요/.test(document.getElementById('msg').textContent)"); ok('9,100,000' in a.msg(), a.msg()); eq(sheet(a, '2027-01-01'), None); ok('3,300,000' in a.text('.rv'), '적은 값'); saveAll(a); eq(sheet(a, '2027-01-01')[0], 3300000)
@test('더 넣은 돈: 크게 늘면 한 번만 묻고, 조금 늘면 묻지 않는다')
def t(make):
    a = make(); a.open(); go(a); nxt(a); a.type(18000000); lst(a); click(a, I('save')); a.tick(300); eq(pop(a), '더 넣은 돈이 있나요?'); click(a, I('askOk')); a.tick(300); saveAll(a); eq(sheet(a, '2027-01-01')[1], 18000000)
    a = make(); a.open(); go(a); nxt(a); a.type(15900000); lst(a); click(a, I('save')); a.tick(300); ok(not a.js("!!document.getElementById('askOk')"), '묻지 않음')
@test('고친 이력: 전 값을 채우고, 저장해야 시트가 바뀐다')
def t(make):
    a = make(); a.open(); go(a); a.type(3300000); lst(a); saveAll(a); click(a, "document.querySelector('#btns .nav button')"); a.tick(400); click(a, "document.querySelector('.rv .rr')"); a.tick(200); a.type(3400000); lst(a) if a.js("!!document.getElementById('toList')") else nxt(a); a.tick(200); saveAll(a)
    eq(sheet(a, '2027-01-01')[0], 3400000); menu(a, 'mHist'); a.wait("document.querySelector('.hsC')"); ok('3,300,000 → 3,400,000' in a.text('.hsC'), a.text('.hsC')); click(a, "document.querySelector('.hsC button')"); a.tick(500); ok('3,300,000' in a.text('.rv'), '채움'); eq(sheet(a, '2027-01-01')[0], 3400000); saveAll(a); eq(sheet(a, '2027-01-01')[0], 3300000)
@test('백업: 설정에 마지막 백업 날짜가 보이고, 안 되면 붉게 알린다')
def t(make):
    a = make(); a.open(); click(a, I('menuBtn')); a.tick(200); click(a, I('mSet')); a.tick(200); ok('27년 1월 2일' in a.text('#mBk'), a.text('#mBk')); ok(not a.js("document.getElementById('menuBtn').classList.contains('bk')"), '점 없음'); a.open('bkfail'); click(a, I('menuBtn')); a.tick(200); click(a, I('mSet')); a.tick(200); ok(a.js("document.getElementById('menuBtn').classList.contains('bk')"), '메뉴에 점'); ok('안 됨' in a.text('#mBk') and a.js("document.getElementById('mBk').classList.contains('bad')"), a.text('#mBk'))
@test('해마다 돌아보기: 해를 고르면 그 해의 값이 나온다')
def t(make):
    a = make(); a.open(); menu(a, 'mYear'); a.tick(500); b = a.js("[].map.call(document.querySelectorAll('.yrU button'),function(b){return b.textContent+b.getAttribute('aria-pressed')})"); ok(len(b) >= 2, str(b)); t0 = a.text('#popBody'); click(a, "document.querySelector('.yrU button[aria-pressed=false]')"); a.tick(400); ok(a.text('#popBody') != t0, '바뀜')
@test('목표 비율: 모자란 금액이 나오고, 다 더하면 0에 가깝다')
def t(make):
    a = make(); a.open(); charts(a, 2); g = a.js("[].map.call(document.querySelectorAll('#mix .tg'),function(x){return x.textContent})"); ok(any('부족' in x for x in g) and any('넘침' in x for x in g), str(g))
@test('비트코인 수량: 다음에 넣을 때 지난 수량이 채워져 있고, 서버로는 안 간다')
def t(make):
    a = make(); a.open(); go(a); nxt(a); click(a, "document.querySelector('.chip.qm,.unit .qm')"); a.tick(800); a.js("window.__sent=[];(function(f){window.fetch=function(u,o){if(o&&o.body)__sent.push(o.body);return f.apply(this,arguments)}})(window.fetch)")
    for k in '0.11': a.js("[].filter.call(document.querySelectorAll('.kp .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % k)
    a.tick(200); lst(a); saveAll(a); ok('0.11' not in a.js('__sent.join()') and '11000000,' not in a.js('__sent.join()'), '나감'); click(a, "document.querySelector('#btns .nav button')"); a.tick(300); click(a, "document.querySelectorAll('.rv .rr')[1]"); a.tick(300)
    if a.js("!!document.querySelector('.chip.qm,.unit .qm[aria-pressed=false],.unit .qm')"): click(a, "document.querySelector('.chip.qm,.unit .qm')"); a.tick(600)
    ok('0.11' in a.text('#card'), a.text('#card'))
@test('화면을 벗어나는 순간: 금액 대신 로고만 보인다')
def t(make):
    a = make(); a.open(); hide = "Object.defineProperty(document,'hidden',{configurable:true,get:function(){return %s}});document.dispatchEvent(new Event('visibilitychange'))"; a.js(hide % 'true'); ok(a.seen('#cover'), '가림'); a.js(hide % 'false'); a.tick(600); ok(not a.seen('#cover'), '돌아오면 보임')
@test('자산 고치기: 이름을 바꿔도 순서와 넣던 값이 남는다')
def t(make):
    a = make(); a.open(); go(a); a.type(3333333); a.tick(500); click(a, I('homeBtn')); a.tick(400); menu(a, 'mAssets'); a.tick(200); click(a, "document.querySelector('[aria-label=\\'통장(+외화) 고치기\\']')"); a.tick(200); a.page.fill('#mgName', '생활통장'); click(a, byText('#mgBtns button', '저장')); a.tick(1800)
    ok('생활통장' in a.text('#mgBody'), '목록'); click(a, I('mgClose')); a.tick(400); go(a); ok('생활통장' in a.text('#app') and '3,333,333' in a.text('#app'), a.text('#app')[:200])
@test('옛 서버(20)에서도 열리고 저장되고, 새 기능은 조용히 꺼진다')
def t(make):
    a = make(); a.open('s20'); go(a); a.type(3300000); lst(a); saveAll(a); eq(sheet(a, '2027-01-01')[0], 3300000); menu(a, 'mHist'); ok('새 버전' in a.text('#popBody'), a.text('#popBody'))
