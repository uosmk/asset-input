"""화면 41에서 새로 만든 것: 넣은 돈·시세, 저장 뒤 한눈에, 마치는 길, 미리 새로 읽기, 두 칸, 아래 창, 메뉴 두 쪽"""
import re
from run import test, eq, ok
from main_cases import click, byText, I, go, nxt, saveAll, menu, sheet
def sums(a): return a.js("[].map.call(document.querySelectorAll('#sumS b'),function(b){return b.textContent})")
def flow(a, v): click(a, I('flowB')); a.tick(250); a.page.fill('#flowIn', str(v)); click(a, I('flowOk')); a.tick(300)
def lock(a, q=''):
    a.open('lock' + q, home=False); a.wait("document.querySelector('#lock:not(.hide)')")
    for _ in range(2):
        a.tick(400)
        for c in '135791': a.js("[].filter.call(document.querySelectorAll('#lock .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % c)
        a.tick(1200)
    a.home()
def relock(a, q=''):
    a.open('lock' + q, home=False); a.wait("document.querySelector('#lock:not(.hide)')"); a.tick(300)
    for c in '135791': a.js("[].filter.call(document.querySelectorAll('#lock .pk'),function(b){return b.textContent.trim()==='%s'})[0].click()" % c)
    a.home()

@test('넣은 돈: 통장에서 빼서 비트코인을 사면 넣은 돈은 0, 오른 돈만 남는다')
def t(make): a = make(); a.open(); go(a); a.type(2120000); nxt(a); a.type(16620000); flow(a, 1000000); a.fill(); saveAll(a); a.tick(400); eq(sums(a), ['+20만', '0', '+20만'])
@test('넣은 돈: 적지 않은 비트코인은 전부 시세, 통장은 전부 넣은 돈')
def t(make): a = make(); a.open(); go(a); a.type(3220000); nxt(a); a.type(14420000); a.fill(); saveAll(a); a.tick(400); eq(sums(a), ['−90만', '+10만', '−100만'])
@test('넣은 돈: 저장한 뒤에도 자산마다 고칠 수 있고 합이 따라 바뀐다')
def t(make):
    a = make(); a.open(); go(a); nxt(a); a.type(16420000); a.fill(); saveAll(a); a.tick(400); eq(sums(a), ['+100만', '0', '+100만']); click(a, I('sumS')); a.tick(400); click(a, "document.querySelector('.whR.can')"); a.tick(300); click(a, I('flowAll')); click(a, I('flowOk')); a.tick(400); eq(sums(a), ['+100만', '+100만', '0'])
@test('넣은 돈: 뺀 돈도 적을 수 있다')
def t(make): a = make(); a.open(); go(a); nxt(a); a.type(10420000); click(a, I('flowB')); a.tick(250); eq(a.js("document.querySelectorAll('.flS button')[1].getAttribute('aria-pressed')"), 'true'); a.page.fill('#flowIn', '6000000'); ok('1,000,000' in a.text('#flowRs') and '+' in a.text('#flowRs'), a.text('#flowRs')); click(a, I('flowOk')); a.tick(200); ok('뺀 돈 600만' in a.text('#flowB'), a.text('#flowB'))
@test('넣은 돈: 순자산 몫이 절반인 자산은 절반만 센다')
def t(make):
    a = make(); a.open(); go(a); nxt(a); nxt(a); eq(a.name(), '공제회'); a.type(9800000); flow(a, 600000); a.fill(); saveAll(a); a.tick(400); eq(sums(a), ['+50만', '+30만', '+20만'])
@test('넣은 돈: 시트 금액과 따로, 넣은 돈 장부로만 나간다')
def t(make):
    a = make(); a.open(); go(a); nxt(a); a.js("window.__sent=[];(function(f){window.fetch=function(u,o){if(o&&o.body)__sent.push(o.body);return f.apply(this,arguments)}})(window.fetch)"); a.type(16620000); flow(a, 777000); a.fill(); saveAll(a); s = [__import__('json').loads(x) for x in a.js('__sent')]; e = [x['entry'] for x in s if x['action'] == 'save'][0]
    ok(777000 not in e['values'].values(), '금액 칸'); eq({v for x in s for n in [x.get('notes') or x.get('entry', {}).get('notes')] if n for d in n['flows'].values() for v in d.values()}, {777000}, '장부로')
@test('넣은 돈: 옛 서버(20)에는 보내지 않고 폰에만 둔다')
def t(make):
    a = make(); a.open('s20'); go(a); nxt(a); a.js("window.__sent=[];(function(f){window.fetch=function(u,o){if(o&&o.body)__sent.push(o.body);return f.apply(this,arguments)}})(window.fetch)"); a.type(16620000); flow(a, 777000); a.fill(); saveAll(a); a.tick(1500); ok('777000' not in a.js("__sent.join()"), '나갔음')
@test('넣은 돈: 잠금이 켜져 있으면 앱을 닫았다 열어도 남고, 폰에는 암호로만 있다')
def t(make):
    a = make(); lock(a); go(a); nxt(a); a.type(16620000); flow(a, 777000); a.tick(900)
    raw = a.js("(function(){return indexedDB.databases().then(function(l){return Promise.all(l.map(function(x){return new Promise(function(r){var q=indexedDB.open(x.name);q.onsuccess=function(){var d=q.result,s=[].slice.call(d.objectStoreNames);if(!s.length){d.close();r('');return}var g=d.transaction(s[0]).objectStore(s[0]).getAll();g.onsuccess=function(){var t=x.name+JSON.stringify(g.result.map(function(v){return v&&v.ct?new TextDecoder().decode(v.ct):v}));d.close();r(t)}}})}))}).then(function(z){return z.join('|')+JSON.stringify(localStorage)})})()")
    ok('asset-flow' in raw, '둠'); ok('777000' not in raw, '글자로 남음'); relock(a); go(a)
    for _ in range(3):
        if a.name() == '비트코인': break
        nxt(a)
    ok('77.7만' in a.text('#flowB') or '78만' in a.text('#flowB') or '777,000' in a.text('#flowB'), a.text('#flowB'))
@test('넣은 돈: 아직 서버에 못 보낸 것은 로그아웃하면 지워진다고 알리고 지운다')
def t(make):
    a = make(); lock(a, '&s20'); go(a); nxt(a); a.type(16620000); flow(a, 777000); a.fill(); saveAll(a); a.tick(600); click(a, I('againBtn')); a.tick(400); menu(a, 'mOut'); ok('넣은 돈' in a.js("document.getElementById('menuMsg').textContent"), a.js("document.getElementById('menuMsg').textContent")); click(a, I('mOut')); a.tick(1200); ok('asset-flow' not in a.js("indexedDB.databases().then(function(l){return l.map(function(x){return x.name}).join()})"), '남음')
@test('저장 뒤 한눈에: 금액 가리기를 켜면 숫자가 안 보인다')
def t(make): a = make(); a.open(); click(a, I('hideBtn')); go(a); a.type(3220000); a.fill(); saveAll(a); a.tick(400); ok(not re.search(r'\d', ''.join(sums(a))), str(sums(a)))
@test('마치기: 나머지 그대로에서 바로 저장된다')
def t(make): a = make(); a.open(); go(a); a.type(3220000); a.tap('.chip.rest'); a.tick(500); ok('3,220,000' in a.text('#popBody') and '15,420,000' in a.text('#popBody'), '전체 값'); a.tap('#restOk'); a.saved(); eq(sheet(a, '2027-01-01')[0], 3220000); eq(sheet(a, '2027-01-01')[1], 15420000)
@test('마치기: 크게 바뀐 값이 있으면 바로 저장하지 않고 묻는다')
def t(make): a = make(); a.open(); go(a); a.type(31200000); a.tap('.chip.rest'); a.tick(500); a.tap('#restOk'); a.tick(700); eq(a.calls('save'), 0); ok('크게' in a.msg(), a.msg()); a.tap('#save'); a.saved()
@test('새로 읽기: 1분 넘게 적은 뒤 저장하면 그사이 시트에서 바뀐 값을 알린다')
def t(make):
    a = make(clock=True); a.open('keep'); go(a); a.type(3220000); a.tick(300)
    a.js("(function(){var o=__pvSheet.options.filter(function(x){return x.date==='2027-01-01'})[0];o.recorded=true;o.fixed=true;o.values=__pvSheet.last.values.slice();o.values[1]=9999999})()"); a.page.clock.run_for(65000)
    a.tap('.chip.rest'); a.tick(1500); a.tap('#restOk'); a.tick(2500); eq(a.calls('save'), 0, '덮어쓰면 안 됨'); ok(a.msg() != '', '알림')
@test('두 칸: 자산 15개도 홈과 목록이 한 화면에 들고 글자가 겹치지 않는다')
def t(make):
    O = "(function(){var b=document.querySelector('#rows .dnl,#rows .rv');return b.scrollHeight-b.clientHeight})()"
    X = "[].filter.call(document.querySelectorAll('.two .rowB,.two .rr:not(.memo)'),function(r){var k=[].filter.call(r.querySelectorAll('.n,.va,.vd,:scope>.v,:scope>.c'),function(e){return e.textContent.trim()&&e.offsetWidth&&!(e.matches('.rowB .v'))}).map(function(e){return e.getBoundingClientRect()});for(var i=0;i<k.length;i++)for(var j=i+1;j<k.length;j++)if(k[i].left<k[j].right-1&&k[j].left<k[i].right-1&&k[i].top<k[j].bottom-1&&k[j].top<k[i].bottom-1)return true;return r.offsetHeight<48}).length"
    for w, h in ((360, 740), (412, 915), (320, 640)):
        a = make(w=w, h=h); a.open('many&long'); ok(a.js(O) <= 1, f'{w}x{h} 홈 {a.js(O)}'); eq(a.js(X), 0, f'{w} 홈 겹침'); go(a); a.type(16620000); click(a, I('toList')); a.tick(400); eq(a.js(X), 0, f'{w} 목록 겹침')
        if h >= 740: ok(a.js(O) <= 1, f'{w}x{h} 목록 {a.js(O)}')
@test('두 칸: 자산이 적으면 한 줄에 하나 그대로')
def t(make): a = make(); a.open(); eq(a.js("document.querySelectorAll('.dnl.two,.rv.two').length"), 0)
@test('가로 화면: 숫자판과 버튼이 겹치지 않고 다 보인다')
def t(make):
    a = make(w=780, h=360); a.open(); go(a); r = lambda s: a.js("(function(){var b=document.querySelector('%s').getBoundingClientRect();return [b.top,b.bottom]})()" % s); k, n = r('.kp'), r('#nextBtn'); ok(k[0] >= 0 and k[1] <= n[0] + 1 and n[1] <= 360, f'{k} {n}')
@test('아래 창: 머리를 잡고 내리면 닫히고, 조금 내리면 돌아온다')
def t(make):
    a = make(); a.open(); go(a); a.type(3220000); a.tap('.chip.rest'); a.tick(600); y = a.js("document.querySelector('#pop .menuHead').getBoundingClientRect().top") + 20; m = a.page.mouse
    m.move(100, y); m.down(); m.move(100, y + 20); m.move(100, y + 50); a.tick(150); d = a.js("new DOMMatrix(getComputedStyle(document.querySelector('#pop .menuIn')).transform).m42"); ok(35 <= d <= 45, f'1대1 {d}'); m.up(); a.tick(600); ok(a.seen('#pop'), '돌아옴'); eq(a.js("document.querySelector('#pop .menuIn').getBoundingClientRect().bottom"), 740)
    m.move(100, y); m.down(); m.move(100, y + 60); m.move(100, y + 330); a.tick(150); m.up(); a.tick(600); ok(not a.seen('#pop'), '닫힘')
@test('메뉴: 설정에서 뒤로 가면 메뉴, 한 번 더 뒤로 가면 닫힌다')
def t(make):
    a = make(); a.open(); click(a, I('menuBtn')); a.tick(300); ok(not a.seen('#mOutAll'), '메뉴에는 없음'); click(a, I('mSet')); a.tick(300); ok(a.seen('#mOutAll') and not a.seen('#mYear'), '설정'); a.page.go_back(); a.tick(400); ok(a.seen('#mYear'), '메뉴로'); a.page.go_back(); a.tick(400); ok(not a.seen('#menu') and a.seen('#homeGo'), '닫힘')

@test('넣은 돈: 1년치 합이 따로 셈한 값과 같다')
def t(make):
    # 가짜 기록 12달: 통장 180만 + 예금 95만(0원에서 시작) + 적금 240만 + 도약계좌 730만 = 1,245만
    a = make(); a.open(); menu(a, 'mYear'); a.tick(600); ok('+1,245만' in a.text('#popBody'), a.text('#popBody'))
