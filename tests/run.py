"""자산 입력 앱 화면 시험. 가짜 이름·가짜 서버(preview43)로만 돌아가고 실제 시트·서버는 부르지 않아요.
쓰는 법: python3 tests/run.py            (전부)
         python3 tests/run.py 이어서      (이름에 그 글자가 든 시험만)
필요한 것: pip install playwright, 크롬(또는 playwright install chromium)"""
import functools, http.server, os, re, sys, threading, traceback
JSDOM = os.environ.get('ENGINE') == 'jsdom'  # 브라우저 없이 하는 일만 봐요
if JSDOM: from jsdom_page import Browser, Skip
else:
    from playwright.sync_api import sync_playwright
    class Skip(Exception): pass

ROOT = os.environ.get('APP_ROOT') or os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
class H(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass
srv = http.server.ThreadingHTTPServer(('127.0.0.1', 0), functools.partial(H, directory=ROOT))
threading.Thread(target=srv.serve_forever, daemon=True).start()
BASE = f'http://127.0.0.1:{srv.server_address[1]}/preview43/index.html'
TESTS = []
def test(name):
    def deco(f): TESTS.append((name, f)); return f
    return deco

class App:
    def __init__(self, browser, w=360, h=740, clock=False, **kw):
        self.ctx = browser.new_context(viewport={'width': w, 'height': h}, device_scale_factor=2, is_mobile=True, has_touch=True, locale='ko-KR', timezone_id='Asia/Seoul', **kw)
        if JSDOM and (clock or w != 360 or h != 740): raise Skip('시계·폭')
        self.errs = []; self.clock = clock; self.page = None
    def open(self, q='', home=True):
        if self.page: self.page.close()
        p = self.page = self.ctx.new_page()
        p.on('pageerror', lambda e: self.errs.append(str(e)))
        p.on('dialog', lambda d: d.dismiss())
        if self.clock: p.clock.install()
        p.goto(BASE + '?fast' + ('&' + q if q else ''))
        if home: self.home()
        return p
    def home(self):
        self.wait("document.getElementById('homeGo')")
        self.wait("!document.getElementById('homeGo').disabled")
        self.tick(900)
    def wait(self, js, t=8000):
        if self.clock:
            for _ in range(int(t / 100)):
                if self.page.evaluate('!!(' + js + ')'): return
                self.page.clock.run_for(100); self.page.wait_for_timeout(8)
            raise AssertionError('기다려도 안 됨: ' + js)
        for _ in range(int(t / 50)): # 화면의 보안 규칙(CSP)을 그대로 둔 채 기다려요
            if self.page.evaluate('!!(' + js + ')'): return
            self.page.wait_for_timeout(50)
        raise AssertionError('기다려도 안 됨: ' + js)
    def tick(self, ms):
        if self.clock:
            for _ in range(max(1, ms // 100)): self.page.clock.run_for(100); self.page.wait_for_timeout(4)
        else: self.page.wait_for_timeout(ms)
    def tap(self, sel):
        if sel in ('#homeOld', '#homeNew'): # 화면 43: 앞뒤 기록은 시간 줄의 좌우 화살표로
            self.js("document.dispatchEvent(new KeyboardEvent('keydown',{key:'" + ('ArrowLeft' if sel == '#homeOld' else 'ArrowRight') + "',bubbles:true}))"); return
        self.page.locator(sel).first.click(timeout=4000)
        if sel == '#homeGo': # 화면 43: 채워진 입력장이 먼저 열려요. 여기 시험은 하나씩 넘기는 화면부터라 '하나씩'으로
            self.tick(200)
            if self.js("!!document.getElementById('toStep') && document.getElementById('pop').classList.contains('hide')"): self.page.locator('#toStep').first.click(timeout=4000)
    def js(self, s): return self.page.evaluate(s)
    def text(self, sel): return self.page.locator(sel).first.inner_text()
    def seen(self, sel): return self.page.locator(sel).first.is_visible()
    def type(self, n):
        for c in str(n): self.page.locator('.kp .pk', has_text=re.compile('^' + c + '$')).first.click()
    def go(self):  # 입력하기 → 열릴 때 나오는 창은 닫음
        self.tap('#homeGo'); self.tick(700)
    def gap(self, yes=False):
        if self.seen('#gapNo'): self.tap('#gapYes' if yes else '#gapNo'); self.tick(300)
    def msg(self): return self.js("document.getElementById('msg').textContent")
    def big(self): return self.text('#big b')
    def name(self): return self.text('#card .anN')
    def calls(self, a): return self.js(f"(window.__calls||[]).filter(function(x){{return x==='{a}'}}).length")
    def fill(self): # 나머지 채우기 → 맞아요
        self.tap('.chip.rest'); self.tick(200); self.tap('#restList' if self.js("!!document.getElementById('restList')") else '#restOk'); self.tick(300)
    def save(self): self.tap('#save')
    def saved(self): self.wait("/저장했어요/.test(document.getElementById('title').textContent + document.getElementById('dday').textContent)", 12000)
    def close(self): self.ctx.close()

def eq(a, b, why=''): assert a == b, f'{why} 나온 값 {a!r}, 바라는 값 {b!r}'
def ok(c, why): assert c, why

sys.modules.setdefault("run", sys.modules[__name__])
import cases  # noqa: E402,F401
import main_cases  # noqa: E402,F401
import new_cases  # noqa: E402,F401
import v42_cases  # noqa: E402,F401
SET = {'처음': 'cases', '주요': 'main_cases', '새것': 'new_cases', '42': 'v42_cases'}  # 묶음 이름으로도 돌릴 수 있어요
def main():
    pick = sys.argv[1] if len(sys.argv) > 1 else ''
    good = bad = 0; skip = []
    with (__import__('contextlib').nullcontext() if JSDOM else sync_playwright()) as pw:
        exe = os.environ.get('CHROME')
        b = Browser() if JSDOM else pw.chromium.launch(**({'executable_path': exe} if exe else {}))
        for name, f in TESTS:
            if pick in SET and f.__module__ != SET[pick]: continue
            if pick not in name and pick not in SET: continue
            apps = []
            def make(**kw): a = App(b, **kw); apps.append(a); return a
            try:
                f(make)
                for a in apps: eq(a.errs + (b.srv('errs', c=a.ctx.c) if JSDOM else []), [], '화면 오류:')
                good += 1; print('통과  ' + name, flush=True)
            except Skip as e: skip.append(name)
            except Exception as e:
                bad += 1; print('실패  ' + name + '\n      ' + str(e).split('\n')[0][:300], flush=True)
                if os.environ.get('TRACE'): traceback.print_exc()
                if os.environ.get('SHOT') and apps and apps[-1].page: apps[-1].page.screenshot(path=os.environ['SHOT'])
            for a in apps: a.close()
        b.close()
    if skip: print('브라우저가 있어야 하는 시험: ' + ' · '.join(skip))
    print(f'합계: 통과 {good} / 실패 {bad} / 건너뜀 {len(skip)}')
    sys.exit(1 if bad else 0)
if __name__ == '__main__':
    sys.modules['run'] = sys.modules['__main__']
    main()
