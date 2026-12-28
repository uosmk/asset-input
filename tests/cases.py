"""시험 내용. 이름만 읽어도 무엇을 지키는지 알 수 있게 적어요."""
from run import test, eq, ok
DAY = 86400000

def stash(a, q='offline&lock'):
    """잠금을 켠 폰에서 인터넷이 끊겨 폰에 맡기기까지"""
    a.open(q, home=False); a.wait("document.querySelector('#lock:not(.hide)')")
    for _ in range(2):
        a.tick(300)
        for c in '135791': a.page.locator('#lock .pk', has_text=__import__('re').compile('^' + c + '$')).first.click()
        a.tick(1200)
    a.home(); a.go(); a.gap()
    a.type('555'); a.fill(); a.save(); a.tick(300)
    if '그래도' in a.text('#save') or '맞아요' in a.text('#save'): a.save()
    a.wait("/맡기기/.test((document.getElementById('save')||{}).textContent||'')", 12000); a.save(); a.tick(600)
    eq(a.js("localStorage.getItem('asset.qn')"), '1', '맡긴 개수')

def unlock(a):
    a.wait("document.querySelector('#lock:not(.hide)')"); a.tick(300)
    for c in '135791': a.page.locator('#lock .pk', has_text=__import__('re').compile('^' + c + '$')).first.click()

@test('기본: 열고 나머지 채우고 저장까지')
def t(make):
    a = make(); a.open(); ok('입력하기' in a.text('#homeGo'), '입력하기 버튼')
    a.go(); a.gap(); a.type('3200000'); a.fill(); a.save(); a.tick(200)
    if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()
    a.saved()

@test('맡긴 기록: 31일 만에 열어도 남아 있다')
def t(make):
    a = make(); stash(a)
    a.js(f"localStorage.setItem('asset.seen', String(Date.now()-31*{DAY}))")
    a.page.close(); a.page = None; a.open('lock', home=False); unlock(a)
    a.wait("document.querySelector('#qBox:not(.hide)')"); eq(a.js("localStorage.getItem('asset.qn')"), '1')

@test('맡긴 기록: 로그아웃 전에 한 번 묻는다')
def t(make):
    a = make(); stash(a); a.tap('#menuBtn'); a.tick(300); a.tap('#mSet'); a.tick(300); a.tap('#mOut'); a.tick(200)
    ok('1' in a.text('#menuMsg') and '한 번 더' in a.text('#menuMsg'), '묻는 글: ' + a.text('#menuMsg'))
    eq(a.js("localStorage.getItem('asset.qn')"), '1')

@test('맡긴 기록: 로그인 유지가 끝나도 지우지 않는다')
def t(make):
    a = make(); stash(a); a.js("localStorage.removeItem('demo.server')")
    a.page.close(); a.page = None; a.open('lock', home=False); unlock(a); a.tick(1500)
    eq(a.js("localStorage.getItem('asset.qn')"), '1')

@test('맡긴 기록: 풀 수 없게 돼도 말없이 지우지 않는다')
def t(make):
    a = make(); stash(a)
    a.js("""new Promise(function(res){var r=indexedDB.open('pv22:asset-q',1);r.onsuccess=function(){var d=r.result,t=d.transaction('kv','readwrite'),s=t.objectStore('kv');s.put({iv:new Uint8Array(12),ct:new Uint8Array(40)},'box');t.oncomplete=function(){d.close();res()}}})""")
    a.page.close(); a.page = None; a.open('lock', home=False); unlock(a); a.home()
    eq(a.js("localStorage.getItem('asset.qn')"), '1'); ok('맡긴 기록' in a.msg(), '알림: ' + a.msg())

@test('맡긴 기록: 시트에 이미 같은 값이면 저장됐다고 정리한다')
def t(make):
    a = make(); stash(a, 'offline&lock&keep')
    v = a.js("""(function(){var o=__pvSheet.options.filter(function(x){return x.date==='2027-01-01'})[0];var v=o.prev.values.slice();v[0]=555;return v})()""")
    a.js("localStorage.setItem('demo.kept', JSON.stringify([{date:'2027-01-01',values:%s}]))" % __import__('json').dumps(v))
    a.page.close(); a.page = None; a.open('lock&keep', home=False); unlock(a); a.home(); a.tick(600)
    ok(not a.seen('#qBox'), '경고 창이 뜨면 안 됨'); eq(a.js("localStorage.getItem('asset.qn')"), None); ok('저장돼' in a.msg(), a.msg())

@test('맡긴 기록: 시트 값이 정말 다르면 덮어쓰지 않고 알린다')
def t(make):
    a = make(); stash(a, 'offline&lock&keep')
    a.js("""(function(){var o=__pvSheet.options.filter(function(x){return x.date==='2027-01-01'})[0];var v=o.prev.values.slice();v[0]=777;localStorage.setItem('demo.kept', JSON.stringify([{date:'2027-01-01',values:v}]))})()""")
    a.page.close(); a.page = None; a.open('lock&keep', home=False); unlock(a)
    a.wait("document.querySelector('#qBox:not(.hide)')"); ok('바뀌었어요' in a.text('#qL'), a.text('#qL')); eq(a.js("localStorage.getItem('asset.qn')"), '1')

def ready(a, q):
    a.open(q); a.go(); a.gap(); a.type('3200000'); a.fill(); a.save(); a.tick(300)
    if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()

@test('저장 멈춤: 답이 없으면 20초 뒤 끊고, 저장 안 됐다고 알린 뒤 다시 저장된다')
def t(make):
    a = make(clock=True); ready(a, 'dead'); a.tick(15000); ok(a.js("document.getElementById('save').disabled"), '15초엔 아직 기다림')
    a.wait("!document.getElementById('save').disabled", 20000); ok('저장되지 않았' in a.msg(), a.msg())
    a.save(); a.tick(300)
    if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()
    a.saved()

@test('저장 멈춤: 저장은 됐는데 답만 늦으면 저장됐다고 알린다')
def t(make):
    a = make(clock=True); ready(a, 'late'); a.wait("/저장했어요/.test(document.getElementById('title').textContent)", 40000)
    eq(a.calls('save'), 1, '저장 횟수'); ok(not a.seen('#undoBtn'), '되돌릴 표가 없을 땐 되돌리기 없음')

@test('저장 멈춤: 저장은 됐는데 연결이 끊기면 바로 확인해 준다')
def t(make):
    a = make(); ready(a, 'lost'); a.saved(); eq(a.calls('save'), 1, '저장 횟수')

@test('이어서 넣기: 세 칸 넣고 닫았다 열면 그대로 있다')
def t(make):
    a = make(); a.open(); a.go(); a.gap()
    for n in ('1110000', '2220000', '3330000'): a.type(n); a.tap('#nextBtn'); a.tick(150); (a.js("document.getElementById('nextBtn').textContent") == '맞아요') and a.tap('#nextBtn'); a.tick(150)
    was = a.name(); a.tick(600); a.open()
    ok('이어서' in a.text('#homeGo'), '버튼: ' + a.text('#homeGo')); a.go(); ok(not a.seen('#gapNo'), '다시 묻지 않음')
    eq(a.name(), was, '보던 자산'); a.tap('#toList'); a.tick(200)
    t = a.text('.rv')
    for n in ('1,110,000', '2,220,000', '3,330,000'): ok(n in t, n + '이 남아 있어야 함')

@test('이어서 넣기: 홈에 나갔다 와도 그대로, 묻지 않는다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tap('#homeBtn'); a.tick(400)
    ok(a.seen('#homeGo') and '이어서' in a.text('#homeGo'), '홈으로 바로'); a.go(); eq(a.big(), '1,234,567')

@test('이어서 넣기: 메모와 되돌리기 전 값도 남는다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tap('#toList'); a.tick(200); a.tap('#memoRow'); a.tick(200)
    a.page.fill('#memoIn', '보너스'); a.page.locator('#popBtns .save').click(); a.tick(600)
    a.open(); a.go(); ok('보너스' in a.text('.rv'), a.text('.rv')); ok('1,234,567' in a.text('.rv'), '금액')

@test('이어서 넣기: 저장하면 지워진다')
def t(make):
    a = make(); a.open('keep'); a.go(); a.gap(); a.type('3200000'); a.tick(500); a.fill(); a.save(); a.tick(300)
    if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()
    a.saved(); a.tick(500); a.open('keep'); ok('이어서' not in a.text('#homeGo'), a.text('#homeGo')); eq(a.js("localStorage.getItem('asset.dn')"), None)

@test('이어서 넣기: 처음부터를 두 번 누르면 비운다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tap('#toList'); a.tick(200); a.tap('#draftNo'); a.tick(150)
    ok('1,234,567' in a.text('.rv'), '한 번으로는 안 지움'); a.tap('#draftNo'); a.tick(500); a.gap(); ok('1,234,567' not in a.text('.rv'), '비워짐')
    a.tap('#homeBtn'); a.tick(300); ok('이어서' not in a.text('#homeGo'), a.text('#homeGo'))

@test('이어서 넣기: 그사이 시트가 바뀌면 알려 준다')
def t(make):
    a = make(); a.open('keep'); a.go(); a.gap(); a.type('1234567'); a.tick(600)
    a.js("""(function(){var o=__pvSheet.options.filter(function(x){return x.date==='2027-01-01'})[0];localStorage.setItem('demo.kept', JSON.stringify([{date:'2027-01-01',values:o.prev.values}]))})()""")
    a.open('keep'); ok(a.seen('#draftBtn'), '홈에 넣던 기록 줄'); a.tap('#draftBtn'); a.tick(500); ok('시트 값이 바뀌었' in a.msg(), a.msg()); ok('1,234,567' in a.text('#rows'), '넣던 값')

@test('이어서 넣기: 폰에는 암호로만 남고 금액이 그대로 보이지 않는다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tick(600)
    ok('1234567' not in a.js("JSON.stringify(Object.assign({}, (function(){var o={};for(var i=0;i<localStorage.length;i++){var k=localStorage.key(i);o[k]=localStorage.getItem(k)}return o})()))"), 'localStorage에 금액이 있으면 안 됨')
    eq(a.js("""new Promise(function(res){var r=indexedDB.open('pv22:asset-draft',1);r.onsuccess=function(){if(!r.result.objectStoreNames.length){res('기록 없음');return}var g=r.result.transaction('kv').objectStore('kv').get('box');g.onsuccess=function(){var b=g.result;res(!!b&&!!b.iv&&b.ct.byteLength>0&&new TextDecoder().decode(b.ct).indexOf('1234567')<0)}}})"""), True)

@test('이어서 넣기: 만기된 돈을 옮긴 뒤 닫아도 두 번 더하지 않는다')
def t(make):
    a = make(); a.open('mat'); a.go(); a.gap(); a.tick(700)
    ok(a.seen('#matS0'), '만기 창'); a.page.select_option('#matS0', '통장(+외화)'); a.page.locator('#popBtns .save').click(); a.tick(700)
    v = a.big(); a.open('mat'); a.go(); a.tick(700); ok(not a.seen('#matS0'), '다시 묻지 않음'); eq(a.big(), v)

@test('1월 1일: 넣은 돈을 한 번 묻고, 더하면 이번 금액에 들어간다')
def t(make):
    a = make(); a.open(); a.go(); ok(a.seen('#gapYes'), '묻는 창'); a.tap('#gapYes'); a.tick(400); a.tap('#toList'); a.tick(200)
    t = a.text('.rv'); ok('2,700,000' in t and '8,000,000' in t, t)

@test('1월 1일: 켠 자산만 더한다')
def t(make):
    a = make(); a.open(); a.go(); a.page.locator('#popBody .gapI').first.click(); a.tap('#gapYes'); a.tick(400); a.tap('#toList'); a.tick(200)
    t = a.text('.rv'); ok('2,700,000' not in t and '8,000,000' in t, t)

@test('1월 1일: 저장한 뒤 분석에서 이자가 아니라 넣은 돈으로 잡힌다')
def t(make):
    for yes, want in ((True, '100만'), (False, None)):
        a = make(); a.open(); a.go(); a.gap(yes); a.tap('#toList'); a.tick(200); a.save(); a.tick(300)
        if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()
        a.saved(); a.tap('#chartBtn'); a.tick(900); a.page.locator('#charts button', has_text='분석').first.click(); a.tick(900)
        t = a.text('#mix'); 
        if want: ok('넣은 돈' in t and want in t, t)
        else: ok(want is None and '100만' not in t, t)

@test('1월 1일: 다음 달(2월 1일)에는 묻지 않는다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(True); a.tap('#toList'); a.tick(200); a.save(); a.tick(300)
    if a.seen('#save') and '저장하는' not in a.text('#save'): a.save()
    a.saved(); a.tap('#againBtn'); a.tick(300); ok('2월 1일' in a.text('#homeGo'), a.text('#homeGo')); a.go(); ok(not a.seen('#gapNo'), '묻지 않음')

@test('다시 읽기: 10분 넘게 지나 돌아오면 새 값을 받는다')
def t(make):
    a = make(clock=True); a.open(); n = a.calls('load'); a.js("__pvSheet.options[__pvSheet.options.length-2].values[0]=9990000")
    hide = "Object.defineProperty(document,'hidden',{configurable:true,get:function(){return %s}});document.dispatchEvent(new Event('visibilitychange'))"
    a.js(hide % 'true'); a.page.clock.fast_forward(5 * 60000); a.js(hide % 'false'); a.tick(1500); eq(a.calls('load'), n, '5분이면 그대로')
    a.js(hide % 'true'); a.page.clock.fast_forward(6 * 60000); a.js(hide % 'false'); a.tick(1500); eq(a.calls('load'), n + 1, '11분이면 다시'); ok('9,990,000' in a.text('#rows'), a.text('#rows'))

@test('다시 읽기: 오래 열어 둔 채 저장하면 먼저 확인하고, 바뀐 시트를 덮지 않는다')
def t(make):
    a = make(clock=True); a.open(); a.go(); a.gap(); a.type('3200000'); a.fill()
    a.js("(function(){var o=__pvSheet.options.filter(function(x){return x.date==='2027-01-01'})[0];o.values[1]=8880000})()")
    a.page.clock.fast_forward(11 * 60000); a.save(); a.tick(2500); eq(a.calls('save'), 0, '덮어쓰지 않음'); ok('시트 값이 바뀌었' in a.msg(), a.msg()); ok('3,200,000' in a.text('#rows'), '넣던 값')

@test('다시 읽기: 바뀐 것이 없으면 이어서 저장한다')
def t(make):
    a = make(clock=True); a.open(); a.go(); a.gap(); a.type('3200000'); a.fill(); a.page.clock.fast_forward(11 * 60000); a.save(); a.tick(2500)
    if a.seen('#save') and not a.js("document.getElementById('save').disabled"): a.save()
    a.saved(); eq(a.calls('save'), 1)

def drag(a, xs, y=300, ms=16, up=True, start=True):
    c = a.cdp if hasattr(a, 'cdp') else a.ctx.new_cdp_session(a.page); a.cdp = c
    if start: c.send('Input.dispatchTouchEvent', {'type': 'touchStart', 'touchPoints': [{'x': xs[0], 'y': y}]})
    for x in xs[1:]: c.send('Input.dispatchTouchEvent', {'type': 'touchMove', 'touchPoints': [{'x': x, 'y': y}]}); a.page.wait_for_timeout(ms)
    if up: c.send('Input.dispatchTouchEvent', {'type': 'touchEnd', 'touchPoints': []})
X = "(function(){var d=document.querySelector('#rows .dn:not(.away)');return new DOMMatrix(getComputedStyle(d).transform).m41})()"
T = "document.getElementById('title').textContent"

@test('손맛: 끄는 동안 손가락을 1:1로 따라온다')
def t(make):
    a = make(); a.open(); drag(a, [100, 105, 111, 140, 180, 220], up=False); eq(round(a.js(X)), 110, '10px 인정 거리 뒤 1:1'); drag(a, [220], start=False)
@test('손맛: 끝에서는 점점 버틴다')
def t(make):
    a = make(); a.open(); drag(a, [300, 280, 200, 100], up=False); x = a.js(X); ok(-110 < x < -40, f'190 끌면 덜 움직여야 함: {x}'); drag(a, [100], start=False); a.tick(600); eq(round(a.js(X)), 0); ok('12월 16일' in a.js(T), a.js(T))
@test('손맛: 천천히 조금 끌면 제자리, 빠르게 튕기면 넘어간다')
def t(make):
    a = make(); a.open(); was = a.js(T); drag(a, [100, 112, 120, 130, 140, 140, 140, 140, 140], ms=40); a.tick(600); eq(a.js(T), was, '제자리')
    drag(a, [100, 115, 140, 170], ms=8); a.tick(700); ok('11월 16일' in a.js(T), a.js(T)); eq(round(a.js(X)), 0); eq(a.js("document.querySelectorAll('.dn').length"), 1, '남은 화면 조각')
@test('손맛: 움직이는 중에 다시 잡으면 보이는 자리에서 이어진다')
def t(make):
    a = make(); a.open(); drag(a, [60, 80, 130, 200, 260], ms=8); a.page.wait_for_timeout(60); x0 = a.js(X); drag(a, [200], up=False); x1 = a.js(X)
    ok(x0 < -5, f'움직이는 중이어야 함 {x0}'); ok(abs(x1) > 1 and x1 >= x0 - 2, f'{x0} → {x1}'); p = a.js(X); a.page.wait_for_timeout(80); eq(a.js(X), p, '잡으면 멈춤'); drag(a, [200], start=False); a.tick(600); eq(round(a.js(X)), 0)
@test('손맛: 밀고 난 뒤 자산이 눌리지 않는다')
def t(make):
    a = make(); a.open(); drag(a, [100, 115, 150, 200, 260], ms=8); a.tick(600); ok(not a.seen('#charts'), '그래프가 열리면 안 됨')
@test('손맛: ‹ 버튼을 빠르게 여러 번 눌러도 맞게 넘어간다')
def t(make):
    a = make(); a.open()
    for _ in range(4): a.js("document.getElementById('homeOld').click()"); a.page.wait_for_timeout(50)
    a.tick(700); ok('8월 16일' in a.js(T), a.js(T)); eq(a.js("document.querySelectorAll('.dn').length"), 1)
@test('손맛: 움직임 줄이기면 밀림 없이 바뀐다')
def t(make):
    a = make(reduced_motion='reduce'); a.open(); drag(a, [60, 80, 130, 200, 260], ms=8, up=False); eq(a.js(X), 0); drag(a, [260], start=False); a.tick(100); ok('11월 16일' in a.js(T), a.js(T))
@test('손맛: 누름은 어디서나 0.97배, 튕기는 곡선은 던질 때만')
def t(make):
    import os, re, run
    c = open(os.path.join(run.ROOT, 'app.css'), encoding='utf-8').read(); bad = [m for m in re.findall(r'[^{}]*:active[^{}]*\{[^{}]*\}', c) if re.search(r'scale\((?!var\(--press\))', m) and 'scaleX' not in m]
    eq(bad, []); eq(len(re.findall(r'--press: \.97', c)), 1)
    used = [l for l in c.split('\n') if 'var(--throw)' in l]; ok(all('settle' in l or 'throw' in l for l in used), str(used))
    a = make(); a.open(); c2 = a.ctx.new_cdp_session(a.page); b = a.page.locator('#homeGo').bounding_box(); a.page.mouse.move(b['x'] + 50, b['y'] + 20); a.page.mouse.down(); a.page.wait_for_timeout(180)
    eq(a.js("+new DOMMatrix(getComputedStyle(document.getElementById('homeGo')).transform).a.toFixed(3)"), .97); a.page.mouse.move(10, 300); a.page.mouse.up(); a.tick(300); ok(a.seen('#homeGo'), '벗어나서 떼면 취소')

OVER = """(function(){var r=[];document.querySelectorAll('#charts .hs i,#charts .hl,#charts .hv').forEach(function(n){if(n.offsetParent&&n.scrollWidth>n.clientWidth+1&&getComputedStyle(n).display!=='inline')r.push(n.textContent)});
var t=[].slice.call(document.querySelectorAll('#plot text')).filter(function(n){return n.textContent&&getComputedStyle(n).opacity!=='0'&&!n.closest('.tip')});var small=t.filter(function(n){return parseFloat(getComputedStyle(n).fontSize)<12}).map(function(n){return '작음 '+n.textContent});
var b=t.map(function(n){return {t:n.textContent,r:n.getBoundingClientRect()}});for(var i=0;i<b.length;i++)for(var j=i+1;j<b.length;j++){var p=b[i].r,q=b[j].r;if(Math.min(p.right,q.right)-Math.max(p.left,q.left)>2&&Math.min(p.bottom,q.bottom)-Math.max(p.top,q.top)>3)r.push('겹침 '+b[i].t+' / '+b[j].t)}
if(document.documentElement.scrollWidth>innerWidth)r.push('가로 넘침');return r.concat(small)})()"""
@test('그래프 글자: 폭 320~412에서 잘림·겹침이 없고 12px 이상')
def t(make):
    for w, h in ((320, 640), (360, 740), (384, 800), (412, 880)):
        a = make(w=w, h=h); a.open(); a.tap('#chartBtn'); a.tick(1500)
        for i in range(3):
            a.page.locator('#seg button').nth(i).click(); a.tick(1300); eq(a.js(OVER), [], f'폭 {w} 탭 {i}:')
        a.page.locator('#seg button').nth(0).click(); a.tick(300)
        for _ in range(6): a.page.locator('#charts .stepB').first.click(); a.tick(120); eq(a.js(OVER), [], f'폭 {w} 앞 기록:')
@test('화면: 넣기·목록·홈이 폭 320~412에서 넘치지 않는다')
def t(make):
    J = "(function(){var r=document.getElementById('rows'),o=[];if(r.scrollHeight>r.clientHeight+1)o.push('세로 '+(r.scrollHeight-r.clientHeight));if(document.documentElement.scrollWidth>innerWidth)o.push('가로');document.querySelectorAll('#btns button').forEach(function(b){var q=b.getBoundingClientRect();if(q.bottom>innerHeight||q.height<47.5)o.push(b.textContent)});return o})()"
    for w, h in ((320, 640), (360, 640), (360, 740), (412, 880)):
        a = make(w=w, h=h); a.open(); eq(a.js(J), [], f'{w} 홈'); a.go(); a.gap(True); eq(a.js(J), [], f'{w} 넣기'); a.type('1234567890'); eq(a.js(J), [], f'{w} 큰 금액'); a.tap('#homeBtn'); a.tick(500); eq(a.js(J), [], f'{w} 이어서')
@test('마구 누르기: 600번 눌러도 오류가 없다')
def t(make):
    import random
    rnd = random.Random(39); a = make(); a.open()
    for i in range(600):
        a.js("(function(k){var l=[].slice.call(document.querySelectorAll('button,input,select')).filter(function(b){return !b.disabled&&b.offsetParent&&!/로그아웃|업데이트|새 버전/.test(b.textContent)});var b=l[Math.floor(k*l.length)];if(b)b.click()})(%f)" % rnd.random())
        if i % 5 == 0: a.page.wait_for_timeout(15)
    a.tick(800)

@test('이어서 넣기: 두 날짜에 넣던 값이 서로 지우지 않는다')
def t(make):
    a = make(); a.open('missing'); a.go(); a.gap(); a.type('1234567'); a.tap('#homeBtn'); a.tick(400); a.tap('#missBtn'); a.tick(600); a.type('7654321'); a.tick(600)
    a.open('missing'); ok('이어서' in a.text('#homeGo'), a.text('#homeGo')); ok('10월 16일' in a.text('#draftBtn'), '다른 날짜 줄'); a.tap('#draftBtn'); a.tick(600); eq(a.big(), '7,654,321')
    a.tap('#homeBtn'); a.tick(400); a.go(); eq(a.big(), '1,234,567')

@test('이어서 넣기: 로그인 유지가 끝나 다시 로그인해도 남아 있다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tick(600); a.js("localStorage.removeItem('demo.server')")
    a.open(home=False); a.home(); a.tick(2500); a.home(); ok('이어서' in a.text('#homeGo'), a.text('#homeGo')); a.go(); eq(a.big(), '1,234,567')

@test('이어서 넣기: 직접 로그아웃하면(한 번 묻고) 지운다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('1234567'); a.tap('#menuBtn'); a.tick(300); a.tap('#mSet'); a.tick(300); a.tap('#mOut'); ok('넣던 값' in a.text('#menuMsg'), a.text('#menuMsg')); a.tap('#mOut'); a.tick(800)
    eq(a.js("localStorage.getItem('asset.dn')"), None); eq(a.js("indexedDB.databases().then(function(l){return l.filter(function(d){return /draft|asset-q/.test(d.name)}).length})"), 0)

@test('이어서 넣기: 비트코인 수량은 폰에 남기지 않는다')
def t(make):
    import inspect
    a = make(); a.open(); a.go(); a.gap(); a.type('1000'); a.tap('#nextBtn'); a.tick(200)
    if a.js("document.getElementById('nextBtn').textContent") == '맞아요': a.tap('#nextBtn'); a.tick(200)
    eq(a.name(), '비트코인'); a.tap('.unit .qm'); a.tick(700); a.type('7'); a.tick(600)
    seen = a.js("""new Promise(function(res){var r=indexedDB.open('pv22:asset-draft',1);r.onsuccess=function(){var t=r.result.transaction('kv').objectStore('kv'),b=t.get('box'),k=t.get('key');k.onsuccess=function(){crypto.subtle.decrypt({name:'AES-GCM',iv:b.result.iv},k.result,b.result.ct).then(function(p){res(new TextDecoder().decode(p))})}}})""")
    ok('qty' not in seen and '994000000' in seen, seen[:300])

@test('저장 멈춤: 인터넷이 아예 안 되면 예전처럼 폰에 맡길 수 있다')
def t(make): stash(make())

@test('잠금 끄기: 맡긴 기록이 있으면 먼저 묻는다')
def t(make):
    a = make(); stash(a); a.tap('#menuBtn'); a.tick(300); a.tap('#mSet'); a.tick(300); a.tap('#mOff'); a.tick(200); ok('한 번 더' in a.text('#menuMsg'), a.text('#menuMsg')); eq(a.js("localStorage.getItem('asset.qn')"), '1')

@test('1월 1일: 답하지 않고 닫으면 값은 그대로이고 다음에 다시 묻는다')
def t(make):
    a = make(); a.open(); a.go(); a.page.go_back(); a.tick(500); ok(not a.seen('#gapNo') and a.seen('#card'), '창만 닫힘'); a.tap('#homeBtn'); a.tick(300); a.go(); ok(a.seen('#gapNo'), '다시 물음')

@test('보안: 실제 앱의 틀 막기와 보안 규칙이 그대로다')
def t(make):
    import os, re, run
    js = open(os.path.join(run.ROOT, 'preview22', 'app.js'), encoding='utf-8').read(); h = open(os.path.join(run.ROOT, 'index.html'), encoding='utf-8').read()
    ok(re.search(r'if ?\(window.top ?!== ?window.self\)', js), '틀 막기'); ok("default-src 'none'; script-src 'self' https://accounts.google.com/gsi/client;" in h, 'CSP'); ok('unsafe' not in h and 'demo.js' not in h, '실제 앱에 가짜 서버 없음'); ok('innerHTML' not in js, 'innerHTML')
    ver = lambda *p: open(os.path.join(run.ROOT, *p, 'version.json')).read().split(',')[0]
    for f in ('app.js', 'app.css', 'lock.js', 'theme.js') if ver() == ver('preview22') else ('lock.js', 'theme.js'): eq( # 미리보기에만 먼저 올린 동안은 앱 코드가 달라요
        open(os.path.join(run.ROOT, f), 'rb').read() == open(os.path.join(run.ROOT, 'preview22', f), 'rb').read(), True, f + ' 미리보기와 같은 파일')

@test('어색함: 알림이 떠도, 저장을 눌러도 버튼과 목록이 움직이지 않는다')
def t(make):
    P = "[].map.call(document.querySelectorAll('#save,#prevBtn,.rv .rr'),function(e){var r=e.getBoundingClientRect();return Math.round(r.top)+'/'+Math.round(r.height)}).join()"
    for w, h in ((320, 640), (384, 780)):
        a = make(w=w, h=h); a.open(); a.go(); a.gap(); a.type('32000000'); a.tap('#toList'); a.tick(400); was = a.js(P); a.save(); a.tick(300); ok('크게' in a.msg(), a.msg()); eq(a.js(P), was, f'{w}:')
@test('어색함: 숫자를 누를 때 다른 버튼이 깜빡이지 않는다')
def t(make):
    a = make(); a.open(); a.go(); a.gap(); a.type('5'); a.page.locator('.chip.op').first.click(); a.tick(500)
    for n in '307':
        a.type(n); eq(a.js("[].map.call(document.querySelectorAll('#chips button'),function(b){return getComputedStyle(b).opacity}).filter(function(o){return o!=='1'&&o!=='0.35'}).length"), 0)
@test('어색함: 목록 줄 높이가 모두 같고 시작선 밖으로 나가는 것이 없다')
def t(make):
    for w, h in ((320, 640), (384, 780)):
        a = make(w=w, h=h); a.open(); a.go(); a.gap(True); a.type('32000000'); a.tap('#toList'); a.tick(400)
        eq(len(set(a.js("[].map.call(document.querySelectorAll('.rv .rr'),function(e){return Math.round(e.getBoundingClientRect().height)})"))), 1)
        eq(a.js("[].filter.call(document.querySelectorAll('.rv *'),function(e){var r=e.getBoundingClientRect();return r.width&&(r.left<15.5||r.right>innerWidth-3.5)}).length"), 0)
@test('어색함: 그래프 탭을 바꿔도 화살표가 같은 자리')
def t(make):
    a = make(w=384, h=780); a.open(); a.tap('#chartBtn'); a.tick(1200); y = set()
    for i in range(3): a.page.locator('#seg button').nth(i).click(); a.tick(900); y.add(a.js("Math.round(document.getElementById('stepPrev').getBoundingClientRect().top)"))
    eq(len(y), 1, str(y))
@test('어색함: 메모가 있는 기록으로 넘겨도 목록이 밀리지 않는다')
def t(make):
    a = make(); a.open(); J = "Math.round(document.querySelector('.dn:not(.away) .rowB').getBoundingClientRect().top)"; y = a.js(J); a.tap('#homeOld'); a.tick(700); ok('성과급' in a.text('#rows'), '메모'); eq(a.js(J), y)
@test('어색함: 모든 창의 닫기가 같은 모양·같은 자리')
def t(make):
    a = make(); a.open(); pos = set(); J = "(function(i){var r=document.getElementById(i).getBoundingClientRect();return [r.left,r.top,r.width,r.height].map(Math.round).join()})('%s')"
    a.tap('#menuBtn'); a.tick(600); pos.add(a.js(J % 'mClose')); a.tap('#mMemos'); a.tick(600); pos.add(a.js(J % 'popClose')); a.tap('#popClose'); a.tick(400)
    if a.seen('#mClose'): a.tap('#mClose'); a.tick(300)
    a.tap('#dateBtn'); a.tick(600); pos.add(a.js(J % 'datesClose')); a.tap('#datesClose'); a.tick(400); a.tap('#menuBtn'); a.tick(400); a.tap('#mAssets'); a.tick(700); pos.add(a.js(J % 'mgClose')); eq(len(pos), 1, str(pos))
@test('어색함: 비트코인 단위 고르기가 한 줄에 들어가고 이름이 잘리지 않는다')
def t(make):
    for w, h in ((320, 640), (360, 740)):
        a = make(w=w, h=h); a.open(); a.go(); a.gap(); a.tap('#nextBtn'); a.tick(400); one = "new Set([].map.call(document.querySelectorAll('#chips > *'),function(e){var r=e.getBoundingClientRect();return Math.round(r.top+r.height/2)})).size"
        eq(a.js(one), 1); a.tap('.unit .qm'); a.tick(700); eq(a.js(one), 1); eq(a.js("(function(){var e=document.querySelector('#card .anN');return e.scrollWidth>e.clientWidth+1})()"), False, f'{w} 이름'); a.tap('.unit .sat'); a.type('5'); ok('사토시' in a.text('#big'), a.text('#big')); a.tap('.unit .won'); a.tick(200); ok('원' in a.text('#big'), a.text('#big'))
