"""브라우저 없이 시험을 돌리는 대신 도구. run.py가 ENGINE=jsdom일 때 써요.
화면 크기·겹침·시계 앞당기기를 보는 시험은 할 수 없어서 건너뛰어요(진짜 브라우저로 돌릴 때만)."""
import json, os, subprocess
class Skip(Exception): pass
class Srv:
    def __init__(self):
        d = os.path.join(os.path.dirname(os.path.abspath(__file__)), 'node', 'serve.js'); self.p = subprocess.Popen(['node', d], stdin=subprocess.PIPE, stdout=subprocess.PIPE, text=True)
    def __call__(self, op, **kw):
        self.p.stdin.write(json.dumps(dict(op=op, **kw)) + '\n'); self.p.stdin.flush(); r = json.loads(self.p.stdout.readline())
        if 'e' in r: raise AssertionError(r['e'])
        return r['v']
class Loc:
    def __init__(self, pg, s, t=None, k=0): self.pg, self.s, self.t, self.k = pg, s, t, k
    @property
    def first(self): return Loc(self.pg, self.s, self.t, 0)
    def nth(self, k): return Loc(self.pg, self.s, self.t, k)
    def do(self, op): return self.pg.srv(op, c=self.pg.c, s=self.s, t=self.t, k=self.k)
    def click(self, **k): self.do('click')
    def inner_text(self): return self.do('text')
    def is_visible(self): return self.do('seen')
    def bounding_box(self): raise Skip('화면 크기')
class Page:
    def __init__(self, srv, c): self.srv, self.c = srv, c
    def on(self, *a): pass
    def goto(self, u): self.srv('open', c=self.c, q=u.split('?fast')[-1].lstrip('&'))
    def close(self): self.srv('close', c=self.c)
    def evaluate(self, s):
        if any(x in s for x in ('getBoundingClientRect', 'getComputedStyle', 'scrollHeight', 'scrollWidth', 'clientWidth', 'clientHeight', 'offsetWidth', 'DOMMatrix', 'elementFromPoint')): raise Skip('화면 크기')
        return self.srv('js', c=self.c, s=s)
    def locator(self, s, has_text=None): return Loc(self, s, None if has_text is None else has_text if isinstance(has_text, str) else has_text.pattern)
    def fill(self, s, v): self.srv('fill', c=self.c, s=s, v=str(v))
    def select_option(self, s, v): self.srv('fill', c=self.c, s=s, v=str(v))
    def go_back(self): self.srv('back', c=self.c); self.srv('wait', ms=120)
    def wait_for_timeout(self, ms): self.srv('wait', ms=ms)
    def __getattr__(self, n): raise Skip('브라우저에서만: ' + n)
class Ctx:
    def __init__(self, srv): self.srv = srv; self.c = srv('ctx')
    def new_page(self): return Page(self.srv, self.c)
    def close(self): self.srv('close', c=self.c)
    def __getattr__(self, n): raise Skip('브라우저에서만: ' + n)
class Browser:
    def __init__(self): self.srv = Srv()
    def new_context(self, **k):
        return Ctx(self.srv)
    def close(self): self.srv.p.terminate()
