/* 자산 기록 화면 46 · 이 파일은 src/에서 node tools/build.js로 만들어요 */

(function(){
'use strict';
if(window.top!==window.self){document.body.textContent='';return;}
var CLIENT_VERSION=46;
var cfg=window.APP_CONFIG||{};
var D=null,cur=null,busy=false,confirmArmed=false,earlyArmed=false,mode='load',edited=false,updArmed=false;
var fillBack=null,wantDate=null;
var idToken=null,tokenExp=0,pending=null,gisReady=false,gisTag=null;
var LK=window.LockKit||null;
var S=LK?LK.read():null;
var proof=null,proofKind='pin';
var LOCK_OFF_KEY='asset.lockOff';
function lockOffRead(){try{return localStorage.getItem(LOCK_OFF_KEY)==='1';}catch(x){return false;}}
function lockOffWrite(on){try{if(on){localStorage.setItem(LOCK_OFF_KEY,'1');}else{localStorage.removeItem(LOCK_OFF_KEY);}}catch(x){}}
function freeS(){return!!(S&&typeof S.key==='string'&&/^[A-Za-z0-9_-]{43}$/.test(S.key));}
function useKey(){if(!freeS()){return false;}proof=S.key;proofKind=S.kk==='pin'?'pin':'bio';return true;}
function askPersist(){try{if(navigator.storage&&navigator.storage.persist){navigator.storage.persist().catch(function(){});}}catch(x){}}
var keepN=0;
function keepOpen(next){
if(S||keepN>=2||!LK||!tokenFresh()||!(window.crypto&&crypto.subtle)){next();return;}
keepN++;
var sid=LK.newSid(),key=LK.newSid();
call({action:'session',newSid:sid,newPin:key,dev:devKind()},'google').then(function(res){
if(res.ok&&res.data&&typeof res.data.exp==='number'){
S={v:1,sid:sid,exp:res.data.exp,bio:null,key:key,kk:'pin',np:1};
if(LK.write(S)){useKey();askPersist();}else{S=null;call({action:'logout',sid:sid},'bare');}
}else if(res.error==='not_allowed'){handleFail(res,next);return;}
next();
});
}
var setupSkip=!S&&lockOffRead(),lastTouch=Date.now(),hiddenAt=0;
var IDLE_MS=5*60000,AWAY_MS=60000;
var $=function(id){return document.getElementById(id);};
var WD=['일','월','화','수','목','금','토'];
var ERR={
no_token:'로그인이 필요해요.',
not_allowed:'본인 구글 계정으로 로그인해 주세요.',
busy:'잘못된 요청이 많아 10분 동안 잠겨 있어요. 잠시 뒤 다시 열어 주세요.',
bad_request:'앱을 닫았다 다시 열어 주세요.',
unknown_action:'서버가 아직 이 기능을 몰라요. 잠시 뒤 다시 해 주세요.',
write_off:'저장을 멈춰 두었어요. 설정에서 다시 켤 수 있어요.',
edit_off:'아직 준비 중이에요.',
session_gone:'로그인 유지가 끝났어요. 구글로 다시 로그인해 주세요. 입력한 값은 그대로 있어요.',
server:'서버에 문제가 생겼어요. 잠시 뒤 다시 해 주세요.',
network:'인터넷 연결을 확인하고 다시 눌러 주세요.',
late:'서버 답이 늦어요. 다시 눌러 주세요.'
};
var PAUSED='저장을 멈춰 두었어요. 설정에서 다시 켤 수 있어요';
var hideOn=false;try{hideOn=localStorage.getItem('asset.hide')==='1';}catch(x){}
var DASH='–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–\u00a0–',DASH_S='–\u00a0–\u00a0–\u00a0–';
function hid(){return hideOn&&(mode!=='edit'||chartsOpen);}
function fmt(n){if(hid()&&typeof n==='number'){return DASH;}return(n===null||n===undefined||isNaN(n))?'-':Math.round(n).toLocaleString('ko-KR').replace('-','−');}
function signed(n){if(hid()&&n){return DASH;}return(n===null||n===undefined||isNaN(n))?'':(n>0?'+':n<0?'−':'±')+ Math.abs(Math.round(n)).toLocaleString('ko-KR');}
function chgText(n){return n===0?'변화 없음':signed(n);}
function cls(n){return n>0?'up':n<0?'down':'';}
var FX={r:0,d:'',t:0},curUsd=false,fxBusy=false;
function fxOk(q){return!!q&&typeof q.r==='number'&&q.r>300&&q.r<10000&&/^\d{4}-\d{2}-\d{2}$/.test(q.d);}
(function(){try{var q=JSON.parse(localStorage.getItem('asset.fx')||'null');if(fxOk(q)){FX={r:q.r,d:q.d,t:Number(q.t)||0};}curUsd=localStorage.getItem('asset.cur')==='usd';}catch(e){}})();
function usd(){return curUsd&&FX.r>0;}
function dol(n){return '$' + Math.round(Math.abs(n)/ FX.r).toLocaleString('en-US');}
function bad(n){return n===null||n===undefined||isNaN(n);}
function vF(n){return!usd()||hid()||bad(n)?fmt(n):(Math.round(n / FX.r)<0?'−':'')+ dol(n);}
function vS(n){if(!usd()||hid()||bad(n)){return signed(n);}var q=Math.round(n / FX.r);return(q>0?'+':q<0?'−':'±')+ dol(n);}
function vC(n){return n===0?'변화 없음':vS(n);}
function vH(n){if(!usd()||hid()||bad(n)||!isFinite(n)){return short(n);}var a=Math.abs(n)/ FX.r;return a>=999999.5?(n<0?'−':'')+ '$' +(Math.round(a / 1e4)/ 100).toLocaleString('en-US')+ 'M':vF(n);}
function vSH(n){return!usd()||hid()?sshort(n):(Math.round(n / FX.r)>0?'+':'')+ vH(n);}
function vAx(n){if(!usd()||hid()){return short(n);}var a=Math.abs(n)/ FX.r,g=n<0?'−$':'$',k=function(x){return(Math.round(x*10)/ 10).toLocaleString('en-US');};return a<0.5?'0':a>=1e6?g + k(a / 1e6)+ 'M':a>=1e3?g + k(a / 1e3)+ 'K':g + Math.round(a);}
function vU(){return usd()?'':'원';}
function hF(n){return mode==='home'?vF(n):fmt(n);}function hS(n){return mode==='home'?vS(n):signed(n);}function hSH(n){return mode==='home'?vSH(n):sshort(n);}function hC(n){return mode==='home'?vC(n):chgText(n);}
function fxGet(done){
if(FX.r>0&&Math.abs(Date.now()- FX.t)<432e5){done(true);return;}if(fxBusy){return;}fxBusy=true;
var fin=false,end=function(ok){if(fin){return;}fin=true;fxBusy=false;done(ok||FX.r>0);};
setTimeout(function(){end(false);},8000);
try{
fetch('https://api.frankfurter.dev/v1/latest?base=USD&symbols=KRW',{credentials:'omit',referrerPolicy:'no-referrer'}).then(function(x){return x.json();}).then(function(j){
var q={r:j&&j.rates?Number(j.rates.KRW):0,d:j?String(j.date):'',t:Date.now()};if(fin){return;}if(fxOk(q)){FX=q;prefSet('asset.fx',JSON.stringify(q));end(true);}else{end(false);}
}).catch(function(){end(false);});
}catch(e){end(false);}
}
function kr(n){
if(n===null||n===undefined||isNaN(n)){return '';}
if(hid()){return DASH;}
var v=Math.round(Math.abs(n)),e=Math.floor(v / 1e8),m=Math.floor((v%1e8)/ 1e4),r=v%1e4,p=[];
if(!v){return '0원';}
if(e){p.push(e.toLocaleString('ko-KR')+ '억');}
if(m){p.push(m.toLocaleString('ko-KR')+ '만');}
if(r){p.push(r.toLocaleString('ko-KR'));}
return(n<0?'−':'')+ p.join(' ')+(r?'원':' 원');
}
function dlabel(s){var p=parts(s);var w=new Date(Date.UTC(p.y,p.m - 1,p.d)).getUTCDay();return p.m + '월 ' + p.d + '일 ' + WD[w]+ '요일';}
function dnear(s){var p=parts(s);return(D&&D.today&&p.y===parts(D.today).y?'':p.y%100 + '년 ')+ dshort(s);}
function dshort(s){var p=parts(s);return p.m + '월 ' + p.d + '일';}
function soonDays(a){if(!a||!a.end||!D||!D.today||!YMD.test(a.end)){return -1;}var g=daysBetween(D.today,a.end);return g>=0&&g<=30?g:-1;}
function readVal(el){var t=el.value.replace(/[^0-9]/g,'').replace(/^0+(?=\d)/,'').slice(0,13);return t===''?null:Number(t);}
function setVal(el,n){el.value=(n===null||n===undefined)?'':Math.round(n).toLocaleString('ko-KR');}
function say(t,kind){var m=$('msg'),was=m.textContent;m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';if(stage==='step'&&!was!==!t){fitScreen();}}
function firstOf(a,b,c){return(a!==undefined&&a!==null)?a:(b!==undefined&&b!==null)?b:c;}
function el(tag,className,text){var e=document.createElement(tag);if(className){e.className=className;}if(text!==undefined){e.textContent=text;}return e;}
function pref(k,d){try{var v=localStorage.getItem(k);return v===null?d:v;}catch(x){return d;}}
function prefSet(k,v){try{if(v===null){localStorage.removeItem(k);}else{localStorage.setItem(k,v);}}catch(x){}}
function calm(){try{return!!(window.matchMedia&&window.matchMedia('(prefers-reduced-motion: reduce)').matches);}catch(x){return false;}}
function canBuzz(){try{return typeof navigator.vibrate==='function';}catch(x){return false;}}
function buzz(p){if(!canBuzz()||pref('asset.buzz','on')!=='on'){return;}try{navigator.vibrate(p);}catch(x){}}
var ROLL=/^([+−±]?)(\d{1,3}(?:,\d{3})*)$/;
function rollNum(t){var m=ROLL.exec(t||'');if(!m){return null;}var n=Number(m[2].replace(/,/g,''));return{sign:m[1],n:m[1]==='−'?-n:n};}
var BYE={};
function byeNow(id){var q=BYE[id];if(!q){return;}clearTimeout(q.t);delete BYE[id];q.n.classList.remove('bye');q.n.removeAttribute('inert');q.b.style.removeProperty('transform');if(q.done){q.done();}}
function shut(id,done,now){
byeNow(id);var n=$(id),b=n.querySelector('.menuIn')||n;if(now||calm()||document.hidden||lockMode||n.classList.contains('hide')){n.classList.add('hide');if(done){done();}return;}
var m=getComputedStyle(b).transform;n.classList.add('hide','bye');n.setAttribute('inert','');if(m&&m!=='none'){b.style.setProperty('transform',m);}BYE[id]={n:n,b:b,done:done,t:setTimeout(function(){byeNow(id);},240)};
}
function unshut(id){byeNow(id);$(id).classList.remove('hide');}
var swTm=0;
function swapIn(d){var a=$('app');clearTimeout(swTm);a.removeAttribute('data-sw');if(calm()||document.hidden||a.classList.contains('quiet')){return;}void a.offsetWidth;a.setAttribute('data-sw',d);swTm=setTimeout(function(){a.removeAttribute('data-sw');},340);}
function growFrom(box,h0){ var d=box.offsetHeight - h0;if(d&&h0&&!calm()&&box.animate){box.animate([{transform:'translateY(' + d + 'px)'},{transform:'none'}],{duration:320,easing:'cubic-bezier(.2, .8, .2, 1)'});}}
function stopRoll(node){if(node&&node.__roll){node.__roll.stop=true;if(node.__roll.live){node.__roll.live.removeAttribute('aria-busy');}node.__roll=null;}}
function rollText(node,to,ms,from0){
if(!node){return;}
stopRoll(node);
var a=rollNum(node.textContent),b=rollNum(to);
if(!a&&from0&&b){a={sign:b.sign,n:0};}
if(!a||!b||a.n===b.n||calm()||document.hidden||typeof requestAnimationFrame!=='function'){node.textContent=to;return;}
var job={stop:false},dur=Math.min(520,ms||420),old=node.textContent.replace(/[^0-9]/g,''),live=node.closest?node.closest('[aria-live]'):null,left=to.replace(/[^0-9]/g,'').length,turn=[];
job.live=live;node.__roll=job;if(live){live.setAttribute('aria-busy','true');}
if(!old){old='';}node.textContent='';
to.split('').forEach(function(c){
if(!/[0-9]/.test(c)){node.appendChild(document.createTextNode(c));return;}
left--;var o=old.charAt(old.length - 1 - left)||'0';if(o===c){node.appendChild(document.createTextNode(c));return;}
var s=el('span','od');s.appendChild(el('i','',c));s.style.setProperty('--d',o);s.style.setProperty('--t',dur + 'ms');node.appendChild(s);turn.push([s,c]);
});
void node.offsetWidth;turn.forEach(function(z){z[0].style.setProperty('--d',z[1]);});
setTimeout(function(){if(job.stop){return;}node.__roll=null;node.textContent=to;if(live){live.removeAttribute('aria-busy');}},dur + 40);
}
var KINDS=[
{id:'debt',cat:/부채|대출|빚/,sign:-1,all:true,ratio:2},
{id:'coin',cat:/코인|가상/,name:/비트코인|bitcoin|btc/i,wild:true,ratio:2},
{id:'cash',cat:/현금|통장|입출금/,all:true,ratio:2},
{id:'invest',cat:/투자|주식|증권|펀드/,wild:true,ratio:2},
{id:'save',cat:/적금|예금|청약|저축|군|공제/,steady:true,ratio:2},
{id:'etc',ratio:1.5}
];
function kindOf(a){
var c=String(a&&a.cat||''),n=String(a&&a.name||'');
return KINDS.filter(function(k){return(k.cat&&k.cat.test(c))||(k.name&&k.name.test(n))||(!k.cat&&!k.name);})[0];
}
function isDebt(a){return kindOf(a).sign===-1;}
function isWild(a){return!!kindOf(a).wild;}
function isSteady(a){
var k=kindOf(a);return!!k.steady||(!k.wild&&!k.sign&&/적금|예금|청약|저축|공제/.test(a.name||'')&&!/파킹|입출금|외화/.test(a.name||''));
}
function parts(s){var p=s.split('-');return{y:+p[0],m:+p[1],d:+p[2]};}
function daysBetween(a,b){var x=parts(a),y=parts(b);return Math.round((Date.UTC(y.y,y.m - 1,y.d)- Date.UTC(x.y,x.m - 1,x.d))/ 86400000);}
function monthsBetween(a,b){var x=parts(a),y=parts(b);var m=(y.y - x.y)*12 +(y.m - x.m);if(y.d<x.d&&y.d!==new Date(Date.UTC(y.y,y.m,0)).getUTCDate()){m -=1;}return Math.max(0,m);}
function active(a,d){return a.start!==''&&d>=a.start&&(a.end===''||d<=a.end);}
function shareAt(a,d){return a.ratioDate&&d>=a.ratioDate?a.ratio2:a.ratio;}
function selfPart(a,v,d){var r=shareAt(a,d);if(v<0){return v*r;}return Math.max(0,v - a.excl)*r;}
function monAt(a,date){
var v=a.monthly||0;(Array.isArray(a.mons)?a.mons:[]).forEach(function(m){if(m[0]<=date){v=m[1];}});return v;
}
function paidTimes(a,prevDate,date,gapNames){
var from=a.start&&a.start>prevDate?a.start:prevDate,m=monthsBetween(from,date);
if(m>0||from!==prevDate){return m;}return gapNames&&gapNames.indexOf(a.name)>=0?1:0;
}
var RULES={
due:function(a,from,date,gapNames){var m=monAt(a,date);return m>0&&active(a,date)?m*paidTimes(a,from,date,gapNames):0;},
autoFlow:function(a,p,v,from,date,gapNames){
var raw=(v||0)-(p||0),k=kindOf(a);if(!p||!v||k.all){return raw;}
var due=RULES.due(a,from,date,gapNames);return k.steady?Math.min(due,raw):due;
},
split:function(a,p,v,from,date,f){
var p0=p||0,v0=v||0,was=selfPart(a,p0,from),at=p===null?was:selfPart(a,p0,date),chg=selfPart(a,v0,date)- was;
var shr=p===null||v===null?0:at - was;if(!shr){at=was;}
var dep=v===null?RULES.endDep(a,p0,f,from):selfPart(a,p0 + f,date)- at;
return{chg:chg,dep:dep,shr:shr,mkt:chg - dep - shr};
},
endDep:function(a,p,f,from){return selfPart(a,p + f,from)- selfPart(a,p,from);},
endFlow:function(p,gain){return -(p +(gain||0));},
gainGuess:function(got,p,due){return Math.max(0,got - p -(due||0));},
jump:function(a,v,p,set,due,R){
if(p===null||p===undefined||v===null){return null;}
var g=isDebt(a)?-1:1,x=v*g,y=p*g,base=Math.max(0,y +(set!==null?set:due||0)*g),top=Math.max(R.ratio,1);
if(x===0&&y>=R.zeroFrom&&!(set!==null&&base===0)){return{k:'zero'};}
if(y<=0||x<=0){return null;}
if(isSteady(a)&&g>0){
var low=Math.min(y,base),more=x - base;
if(low - x>=R.minDiff){return{k:'less',d:low - x};}
if(more>=Math.max(R.minDiff*5,y*0.2)||(more>=R.minDiff&&base>0&&x / base>=top)){return{k:'more',d:more};}
return null;
}
if(set!==null&&base>0){y=base;}
if(Math.abs(x - y)<R.minDiff){return null;}
var r=x / y;return r>=top?{k:'up',r:r}:r<=1 / top?{k:'down',r:1 / r}:null;
},
askMore:function(a,p,v,due){
if(!p||!v||kindOf(a).all){return false;}
var up=v - p -(due||0),w=isWild(a);return up>=(w?100000:50000)&&up / p>=(w?0.15:0.02);
},
roi:function(L){
if(!L.length){return null;}var base=L[0].p||0,gain=0;
L.forEach(function(x){if(x.f>0){base +=x.f;}gain +=(x.v||0)-(x.p||0)- x.f;});
return base>0?{base:base,gain:gain,pct:gain / base*100}:null;
},
topIdx:function(vals,max){
var all=vals.map(function(_,i){return i;});if(vals.length<=max){return{keep:all,rest:[]};}
var by=all.slice().sort(function(a,b){return Math.max(0,vals[b]||0)- Math.max(0,vals[a]||0)||a - b;});
return{keep:by.slice(0,max - 1),rest:by.slice(max - 1)};
}
};
function boxOk(){try{return!!(window.indexedDB&&window.crypto&&window.crypto.subtle&&window.TextEncoder&&window.TextDecoder);}catch(x){return false;}}
function boxCan(){return boxOk()&&!!S&&!!proof;}
function box(name){
var NAME=(window.__pvIsolated||'')+ name;
function run(mode,fn){
return new Promise(function(res,rej){
var r=indexedDB.open(NAME,1);
r.onupgradeneeded=function(){r.result.createObjectStore('kv');};
r.onsuccess=function(){res(r.result);};
r.onerror=r.onblocked=function(){rej(new Error('idb'));};
}).then(function(d){
return new Promise(function(res,rej){
var t=d.transaction('kv',mode),q=fn(t.objectStore('kv'));
t.oncomplete=function(){d.close();res(q?q.result:undefined);};
t.onerror=t.onabort=function(){d.close();rej(t.error||new Error('idb'));};
});
});
}
function read(k){return run('readonly',function(st){return st.get(k);});}
function write(fn){return run('readwrite',function(st){fn(st);});}
return{
get:function(){
return Promise.all([read('box'),read('key')]).then(function(r){
if(!r[0]){return null;}if(!r[1]){throw new Error('unread');}
return crypto.subtle.decrypt({name:'AES-GCM',iv:r[0].iv},r[1],r[0].ct).then(function(pt){return JSON.parse(new TextDecoder().decode(pt));});
});
},
put:function(o){
if(o===null){return write(function(st){st.delete('box');});}
return read('key').then(function(k){
return k||crypto.subtle.generateKey({name:'AES-GCM',length:256},false,['encrypt','decrypt']).then(function(nk){return write(function(st){st.put(nk,'key');}).then(function(){return nk;});});
}).then(function(k){
var iv=crypto.getRandomValues(new Uint8Array(12));
return crypto.subtle.encrypt({name:'AES-GCM',iv:iv},k,new TextEncoder().encode(JSON.stringify(o))).then(function(ct){return write(function(st){st.put({iv:iv,ct:ct},'box');});});
});
},
wipe:function(){
if(!boxOk()){return Promise.resolve();}
return new Promise(function(res){try{var r=indexedDB.deleteDatabase(NAME);r.onsuccess=r.onerror=r.onblocked=function(){res();};}catch(x){res();}});
}
};
}
function keeper(name,flag,take,give){
var B=box(name),line=Promise.resolve(),ready=null;
function load(){
if(!boxCan()){return Promise.resolve();}if(ready){return ready;}
if(!(parseInt(pref(flag,'0'),10)>0)){ready=Promise.resolve();return ready;}
var got=B.get().then(function(o){if(o){take(o);}}).catch(function(){});
ready=got;return Promise.race([got,new Promise(function(res){setTimeout(res,1500);})]);
}
return{
load:load,
save:function(){
line=line.then(load).then(function(){return ready;}).then(function(){
if(!boxCan()){return;}var o=give();prefSet(flag,o?'1':null);return B.put(o);
}).catch(function(){});
return line;
},
wipe:function(){prefSet(flag,null);line=line.then(B.wipe);return line;},
lock:function(){ready=null;}
};
}
var Q=(function(){
var MAX=5,B=box('asset-q');
function valid(e){return!!e&&typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&!!e.values&&typeof e.values==='object'&&!!e.base&&typeof e.base==='object';}
function readAll(){return B.get().then(function(a){return Array.isArray(a)?a.filter(valid):[];});}
function count(){var n=parseInt(pref('asset.qn','0'),10);return n>0?n:0;}
function setN(n){prefSet('asset.qn',n>0?String(n):null);}
function wipe(){setN(0);return B.wipe();}
function edit(fn){return readAll().then(function(l){var out=fn(l);return B.put(out.length?out:null).then(function(){setN(out.length);return out;});});}
return{
count:count,wipe:wipe,none:function(){setN(0);},
can:function(){return boxCan()&&!lockOffRead();},
add:function(entry){
return edit(function(l){
l=l.filter(function(e){return e.date!==entry.date;});
if(l.length>=MAX){throw new Error('full');}
l.push(entry);return l.sort(function(a,b){return a.date<b.date?-1:1;});
});
},
list:function(){if(!count()||!boxOk()){return Promise.resolve([]);}return readAll();},
drop:function(date){if(!count()){return Promise.resolve(0);}return edit(function(l){return l.filter(function(e){return e.date!==date;});}).then(function(l){if(!l.length){wipe();}return l.length;},function(){return 0;});}
};
})();
var DR=Object.create(null);
var DRAFT=(function(){
var MAX=5,tm=0,sig='';
function valid(e){return!!e&&typeof e.date==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(e.date)&&!!e.v&&typeof e.v==='object';}
var K=keeper('asset-draft','asset.dn',function(l){l.filter(valid).forEach(function(e){if(!DR[e.date]){DR[e.date]=e;}});},function(){
var l=Object.keys(DR).map(function(k){return DR[k];}).sort(function(a,b){return b.at - a.at;}).slice(0,MAX);return l.length?l:null;
});
function snap(){
if(mode!=='edit'||!cur||!steps.length){return false;}
var d=cur.date;
if(!edited||!(steps.some(function(x){return x.touched;})||memoChanged()||Object.keys(matDone).length)){if(!DR[d]){return false;}delete DR[d];return true;}
var mv={};steps.forEach(function(x){if(x.mv){mv[x.a.name]={m:x.mv,h:x.hist,o:x.okV};}});
var e={date:d,v:touchedMap(),memo:memoChanged()?cur.memoNew:null,mat:matDone,mm:matMemo,mv:mv,on:stage==='step'&&steps[at]&&!viaList?steps[at].a.name:'',base:baseOf(cur),rec:!!cur.recorded};
var g=JSON.stringify(e);if(DR[d]&&sig===g){return false;}sig=g;e.at=Date.now();DR[d]=JSON.parse(JSON.stringify(e));return true;
}
function flush(){clearTimeout(tm);tm=0;if(snap()){K.save();}}
return{
can:boxCan,load:K.load,flush:flush,save:K.save,
soon:function(){if(!tm&&boxCan()){tm=setTimeout(flush,300);}},
drop:function(d){clearTimeout(tm);tm=0;if(!DR[d]){return;}delete DR[d];K.save();},
wipe:function(){clearTimeout(tm);tm=0;DR=Object.create(null);sig='';return K.wipe();},
lock:function(){DR=Object.create(null);sig='';K.lock();}
};
})();
document.addEventListener('visibilitychange',function(){if(document.hidden){DRAFT.flush();}});
window.addEventListener('pagehide',function(){DRAFT.flush();});
var FL=Object.create(null),GP=Object.create(null),FW={flows:{},gaps:{},hold:{}};
var FLOW=(function(){
var MAX=240,sending=false,tm=0;
function clean(o,nul){
var r=Object.create(null);if(!o||typeof o!=='object'){return r;}
Object.keys(o).filter(function(d){return YMD.test(d)&&o[d]&&typeof o[d]==='object';}).sort().slice(-MAX).forEach(function(d){
var m=Object.create(null),n=0;Object.keys(o[d]).forEach(function(k){var v=o[d][k];if((nul&&v===null)||(typeof v==='number'&&Math.floor(v)===v&&Math.abs(v)<1e13)){m[k]=v;n++;}});if(n){r[d]=m;}
});return r;
}
function cleanG(o){var r=Object.create(null);if(o&&typeof o==='object'&&!Array.isArray(o)){Object.keys(o).filter(function(k){return /^\d{4}-\d{2}-\d{2}>\d{4}-\d{2}-\d{2}$/.test(k)&&Array.isArray(o[k]);}).sort().slice(-24).forEach(function(k){r[k]=o[k].filter(function(n){return typeof n==='string';});});}return r;}
function owed(){return Object.keys(FW.flows).length + Object.keys(FW.gaps).length;}
function held(d){return has(FW.hold,d);}
function gapEnd(k){return k.slice(11);}
function pickG(o,d){var r={};Object.keys(o).forEach(function(k){if(gapEnd(k)===d){r[k]=o[k].slice();}});return r;}
function look(d){return{f:Object.assign({},FL[d]),g:pickG(GP,d)};}
function hold(d){
if(held(d)||mode!=='edit'||!cur||cur.date!==d){return;}
var o=look(d);o.w=FW.flows[d]?Object.assign({},FW.flows[d]):null;o.gw=pickG(FW.gaps,d);FW.hold[d]=o;
}
function drop(d,keepGap){
var o=FW.hold[d];if(!o){return;}
delete FL[d];if(Object.keys(o.f).length){FL[d]=Object.assign(Object.create(null),o.f);}if(o.w){FW.flows[d]=o.w;}else{delete FW.flows[d];}
if(keepGap&&Object.keys(pickG(FW.gaps,d)).length){K.save();return;}
delete FW.hold[d];[[GP,o.g],[FW.gaps,o.gw]].forEach(function(x){Object.keys(pickG(x[0],d)).forEach(function(k){delete x[0][k];});Object.assign(x[0],x[1]);});K.save();
}
function free(d){if(held(d)){delete FW.hold[d];later();}}
function lay(o,w){Object.keys(w).forEach(function(d){Object.keys(w[d]).forEach(function(n){if(w[d][n]===null){if(o[d]){delete o[d][n];if(!Object.keys(o[d]).length){delete o[d];}}}else{if(!o[d]){o[d]=Object.create(null);}o[d][n]=w[d][n];}});});return o;}
var K=keeper('asset-flow','asset.fn',function(o){
var f=o.v===2?clean(o.f):clean(o),w=o.v===2?clean(o.w,true):clean(o),g=o.v===2?cleanG(o.g):{},gw=o.v===2?cleanG(o.gw):{};
Object.keys(f).forEach(function(d){if(!FL[d]){FL[d]=f[d];}});Object.keys(g).forEach(function(k){if(!GP[k]){GP[k]=g[k];}});
Object.keys(w).forEach(function(d){FW.flows[d]=Object.assign(w[d],FW.flows[d]||{});});Object.keys(gw).forEach(function(k){if(!FW.gaps[k]){FW.gaps[k]=gw[k];}GP[k]=FW.gaps[k];});FL=lay(FL,FW.flows);
if(o.h&&typeof o.h==='object'){Object.keys(o.h).forEach(function(d){var z=o.h[d];if(YMD.test(d)&&!held(d)&&z&&z.f&&z.g){FW.hold[d]=z;}});}
},function(){return Object.keys(FL).length||Object.keys(GP).length||owed()?{v:2,f:FL,g:GP,w:FW.flows,gw:FW.gaps,h:FW.hold}:null;});
function load(){
return K.load().then(function(){
var old=pref('asset.gap','');if(!old||!boxCan()){return;}
try{var g=cleanG(JSON.parse(old));Object.keys(g).forEach(function(k){if(!GP[k]){GP[k]=g[k];FW.gaps[k]=g[k];}});}catch(x){}
K.save();prefSet('asset.gap',null);
});
}
function knows(){return!!D&&has(D,'flows');}
function take(data){
if(!data||!has(data,'flows')){return;}
FL=lay(clean(data.flows),FW.flows);GP=cleanG(data.gaps);Object.keys(FW.gaps).forEach(function(k){GP[k]=FW.gaps[k];});K.save();
if(owed()){clearTimeout(tm);tm=setTimeout(push,400);}
}
function part(date){
var ok=function(d){return d===date||!held(d);},o={flows:{},gaps:{}};
Object.keys(FW.flows).filter(ok).sort(function(a,b){return a===date?-1:b===date?1:a<b?-1:1;}).slice(0,60).forEach(function(d){o.flows[d]=FW.flows[d];});
Object.keys(FW.gaps).forEach(function(k){if(ok(gapEnd(k))){o.gaps[k]=FW.gaps[k];}});
return Object.keys(o.flows).length||Object.keys(o.gaps).length?JSON.parse(JSON.stringify(o)):null;
}
function sent(p,date){
if(date){delete FW.hold[date];}if(!p){K.save();return;}
Object.keys(p.flows).forEach(function(d){var w=FW.flows[d];if(!w){return;}Object.keys(p.flows[d]).forEach(function(n){if(w[n]===p.flows[d][n]){delete w[n];}});if(!Object.keys(w).length){delete FW.flows[d];}});
Object.keys(p.gaps).forEach(function(k){if(canon(FW.gaps[k])===canon(p.gaps[k])){delete FW.gaps[k];}});K.save();
}
function push(){
if(sending||!owed()||!knows()||D.__cache||!authReady()){return;}
var p=part();if(!p){return;}sending=true;
call({action:'notes',notes:p}).then(function(res){sending=false;if(res.ok){sent(p);if(D&&res.data){D.flows=res.data.flows||D.flows;D.gaps=res.data.gaps||D.gaps;remember(D);}if(owed()){push();}}});
}
function put(date,name,v){if(!FW.flows[date]){FW.flows[date]={};}FW.flows[date][name]=v;var w={};w[date]={};w[date][name]=v;FL=lay(FL,w);}
function later(){K.save();clearTimeout(tm);tm=setTimeout(push,1200);}
return{
can:boxCan,load:load,take:take,part:function(date){return knows()?part(date):null;},sent:sent,synced:knows,drop:drop,look:look,held:held,before:function(d){var o=FW.hold[d];return o?{f:o.f,g:o.g}:null;},
wait:function(d){if(held(d)){FW.hold[d].q=true;K.save();}},
leave:function(d,was){
if(!held(d)||DR[d]||FW.hold[d].q){return;}var o=optAt(d);if(o&&!was){free(d);}else{drop(d,true);}
},
free:free,tidy:function(){Object.keys(FW.hold).forEach(function(d){if(!DR[d]&&!(FW.hold[d].q&&Q.count())&&!(mode==='edit'&&cur&&cur.date===d)){drop(d,true);}});},
back:function(d,was){
var now=look(d);Object.keys(Object.assign({},now.f,was.f)).forEach(function(n){var x=has(was.f,n)?was.f[n]:null;if((has(now.f,n)?now.f[n]:null)!==x){put(d,n,x);}});
Object.keys(now.g).forEach(function(k){var x=was.g[k]||[];if(canon(now.g[k])!==canon(x)){GP[k]=x;FW.gaps[k]=x;}});if(owed()){later();}
},
set:function(date,name,v){
hold(date);put(date,name,v);later();
},
gap:function(key,names){hold(gapEnd(key));GP[key]=names;FW.gaps[key]=names;later();},
rename:function(a,b){var mv=function(o){Object.keys(o).forEach(function(d){if(has(o[d],a)){o[d][b]=o[d][a];delete o[d][a];}});};mv(FL);mv(FW.flows);var mg=function(o){Object.keys(o).forEach(function(k){o[k]=o[k].map(function(n){return n===a?b:n;});});};mg(GP);mg(FW.gaps);Object.keys(FW.hold).forEach(function(d){var h=FW.hold[d];mv({x:h.f,y:h.w||{}});mg(h.g);mg(h.gw||{});});K.save();},
only:function(){return knows()?owed():Object.keys(FL).length;},
count:function(){return Object.keys(FL).length;},
wipe:function(){clearTimeout(tm);FL=Object.create(null);GP=Object.create(null);FW={flows:{},gaps:{},hold:{}};prefSet('asset.gap',null);if(knows()){FL=clean(D.flows);GP=cleanG(D.gaps);} return K.wipe();},
lock:function(){clearTimeout(tm);FL=Object.create(null);GP=Object.create(null);FW={flows:{},gaps:{},hold:{}};K.lock();}
};
})();
var QTY=(function(){
var v=null,K=keeper('asset-x','asset.xn',function(o){if(!v&&o&&typeof o.n==='number'&&o.n>0&&o.n<21e14){v={n:Math.round(o.n),won:typeof o.won==='number'?o.won:0};}},function(){return v;});
return{load:K.load,get:function(){return v?v.n:window.__pvIsolated&&window.__pvQty||0;},won:function(){return v?v.won:0;},set:function(n,won){v=n>0?{n:n,won:won||0}:null;K.save();},wipe:function(){v=null;return K.wipe();},lock:function(){v=null;K.lock();}};
})();
var CACHE=(function(){
var KEEP=90*86400000,B=box('asset-c');
function wipe(){prefSet('asset.cn',null);return B.wipe();}
return{
put:function(data){
if(!boxCan()||!data||!Array.isArray(data.options)){return Promise.resolve(false);}
var keep={};Object.keys(data).forEach(function(k){if(k!=='manage'){keep[k]=data[k];}});
return B.put({at:Date.now(),d:keep}).then(function(){prefSet('asset.cn','1');return true;},function(){return wipe().then(function(){return false;});});
},
get:function(){
if(!boxCan()||pref('asset.cn','')!=='1'){return Promise.resolve(null);}
return B.get().then(function(o){
if(!o){return null;}
if(typeof o.at!=='number'||Date.now()- o.at>KEEP||o.at>Date.now()+ 60000||!o.d||!Array.isArray(o.d.options)||!Array.isArray(o.d.assets)){throw new Error('old');}
o.d.__cache=o.at;var t=new Date(Date.now()+ 9*3600000).toISOString().slice(0,10);if(!(o.d.today>=t)){o.d.today=t;}
return o.d;
}).catch(function(){return wipe().then(function(){return null;});});
},
wipe:wipe,has:function(){return pref('asset.cn','')==='1';}
};
})();
function boxesLoad(){return Promise.all([DRAFT.load(),FLOW.load(),QTY.load()]).then(function(z){FLOW.tidy();return z;});}
function draftOf(date){
var e=DR[date];if(!e){return null;}
if(savedIn(D,{date:date,values:e.v,memo:typeof e.memo==='string'?e.memo:undefined})){DRAFT.drop(date);return null;}
return optIndex(date)<0?null:e;
}
function draftN(e){return Object.keys(e.v).length;}
function warnRule(name,a){var w=(D&&D.config&&D.config.warn)||{};var p=(w.perAsset&&Object.prototype.hasOwnProperty.call(w.perAsset,name)&&w.perAsset[name])||{};return{ratio:firstOf(p.ratio,a?Math.min(firstOf(w.ratio,2),kindOf(a).ratio):w.ratio,2),minDiff:firstOf(p.minDiff,w.minDiff,100000),zeroFrom:firstOf(p.zeroFrom,w.zeroFrom,100000)};}
function jumpText(j,due){
if(!j){return '';}var x=function(r){return r>=10?Math.round(r):Math.round(r*10)/ 10;};
return j.k==='zero'?'0원이 됐어요':j.k==='up'?'지난번의 ' + x(j.r)+ '배':j.k==='down'?'지난번의 1/' + x(j.r):j.k==='less'?short(j.d)+ ' 줄었어요':(due?'예상보다 ':'')+ short(j.d)+ ' 늘었어요';
}
function assetNamed(n){return(D?allA():[]).filter(function(a){return a.name===n;})[0]||{name:n,cat:''};}
function jumpOf(s){
var due=dueOf(s);return jumpText(RULES.jump(s.a,rawV(s),s.prev===null?null:s.prev*s.g,cur?flowSet(s.a.name,cur.date):null,due,warnRule(s.a.name,s.a)),due);
}
function dueOf(s){return cur&&s.prevDate?RULES.due(s.a,s.prevDate,cur.date,GP[s.prevDate + '>' + cur.date]):0;}
function claims(token){
try{
var p=token.split('.')[1].replace(/-/g,'+').replace(/_/g,'/');
var json=decodeURIComponent(Array.prototype.map.call(atob(p),function(c){return '%' +('00' + c.charCodeAt(0).toString(16)).slice(-2);}).join(''));
return JSON.parse(json)||{};
}catch(e){return{};}
}
function tokenFresh(){return!!idToken&&tokenExp*1000 - Date.now()>120000;}
function onCredential(resp){
var t=resp&&resp.credential;
if(!t){return;}
idToken=t;tokenExp=Number(claims(t).exp)||0;prefSet('asset.noauto',null);
$('auth').classList.add('hide');
var next=pending||load;pending=null;
if(!S&&!setupSkip&&LK&&window.crypto&&crypto.subtle){showLock('set',next);return;}
keepOpen(next);
}
function showLogin(text){
$('authP').textContent=text||'';
$('auth').classList.remove('hide');
if(mode==='load'){$('rows').classList.add('hide');$('title').textContent='자산 기록';}
}
function needLogin(then,text){
pending=then||null;
if(!gisReady){showLogin(text);startGoogle();return;}
try{
google.accounts.id.prompt(function(n){
var skipped=n&&((n.isNotDisplayed&&n.isNotDisplayed())||(n.isSkippedMoment&&n.isSkippedMoment()));
if(skipped&&!idToken){showLogin(text);}
});
}catch(x){showLogin(text);}
showLogin(text);
}
function startGoogle(){
if(gisReady||gisTag){return;}
if(window.google&&google.accounts&&google.accounts.id){googleOn();return;}
var was=$('authP').textContent;gisTag=document.createElement('script');gisTag.src='https://accounts.google.com/gsi/client';gisTag.async=true;
gisTag.onload=function(){gisTag=null;$('authP').textContent=was;if(window.google&&google.accounts&&google.accounts.id){googleOn();}};
gisTag.onerror=function(){gisTag.remove();gisTag=null;$('authP').textContent='구글에 연결하지 못했어요. 인터넷을 확인해 주세요.';setTimeout(function(){$('authP').textContent=was;startGoogle();},5000);};
document.head.appendChild(gisTag);
}
function autoOff(){prefSet('asset.noauto','1');if(gisReady){google.accounts.id.disableAutoSelect();}}
function googleOn(){
var noAuto=pref('asset.noauto','')==='1';
google.accounts.id.initialize({
client_id:cfg.CLIENT_ID,
callback:onCredential,
auto_select:!noAuto,
cancel_on_tap_outside:false,
context:'signin',
ux_mode:'popup',
use_fedcm_for_prompt:true
});
google.accounts.id.renderButton($('gbtn'),{theme:'outline',size:'large',text:'signin_with',shape:'rectangular',locale:'ko',width:260});
gisReady=true;
if(noAuto){google.accounts.id.disableAutoSelect();if(!S){showLogin($('authP').textContent);}} else if(!S||pending){needLogin(pending,$('authP').textContent);}
}
var AUTH_ERR=/^(not_allowed|no_token|session_gone|pin_wrong|bio_wrong|bio_off)$/;
function call(body,how){
if(how!=='bare'){
if(how!=='google'&&S&&proof){body.sid=S.sid;body[proofKind]=proof;}else{body.idToken=idToken;}
}
var ac=window.AbortController?new AbortController():null,tm=0,opt={method:'POST',body:JSON.stringify(body),redirect:'follow',credentials:'omit',cache:'no-store'};
if(ac){opt.signal=ac.signal;}
var got=fetch(cfg.API_URL,opt).then(function(r){return r.json();}).catch(function(){return{ok:false,error:'network'};});
var late=new Promise(function(res){tm=setTimeout(function(){res({ok:false,error:'network',late:true});if(ac){ac.abort();}},body.action==='load'?30000:20000);});
return Promise.race([got,late]).then(function(r){clearTimeout(tm);if(r&&r.ok&&r.data){norm(r.data);norm(r.data.read);}return r;});
}
function authReady(){return S?!!proof:tokenFresh();}
function withLogin(run){
if(S){if(proof||useKey()){run();return true;}showLock('open',run);return false;}
if(!tokenFresh()){idToken=null;needLogin(run,'다시 로그인해 주세요. 입력한 값은 그대로 있어요.');return false;}
run();return true;
}
function failText(res){if(res.late){return ERR.late;}return res.error==='sheet'?String(res.message||'시트를 읽지 못했어요.'):(ERR[res.error]||'알 수 없는 문제가 생겼어요.');}
function handleFail(res,retry){
if(res.error==='not_allowed'){
idToken=null;
pending=retry;
autoOff();
showLogin(ERR.not_allowed);
return;
}
if(res.error==='no_token'){
idToken=null;
if(S){dropSession();setupSkip=true;}
needLogin(retry,'다시 로그인해 주세요. 입력한 값은 그대로 있어요.');
return;
}
if(res.error==='session_gone'){dropSession();needLogin(retry,ERR.session_gone);return;}
if(res.error==='pin_wrong'||res.error==='bio_wrong'||res.error==='bio_off'){
if(freeS()){dropSession();needLogin(retry,ERR.session_gone);return;}
proof=null;if(S&&S.bio&&res.error!=='pin_wrong'){S.bio=null;LK.write(S);showLock('open',retry,'지문을 다시 켜야 해요. 비밀번호를 눌러 주세요');return;}
showLock('open',retry);return;
}
say(failText(res),'bad');
}
var balTot=false,balNow={net:null,tot:null,netChg:null,totChg:null};
try{balTot=localStorage.getItem('asset.bal')==='tot';}catch(x){}
function showBal(net,tot,netChg,totChg){balNow={net:net,tot:tot,netChg:netChg,totChg:totChg};drawBal(false);}
function drawBal(flip){
var b=balNow,big=balTot?b.tot:b.net,small=balTot?b.net:b.tot,chg=balTot?b.totChg:b.netChg;
$('bal').classList.toggle('sm',stage==='step');
$('bL').textContent=balTot?'총합':'순자산';
$('bOL').textContent=balTot?'순자산':'총합';
$('bO').textContent=hF(small);
var bt=$('bO').parentNode,bl=bt.parentNode;if(bl.scrollWidth>bl.clientWidth + 1||bt.getBoundingClientRect().right>bl.getBoundingClientRect().right + 1||bt.getBoundingClientRect().left<bt.previousElementSibling.getBoundingClientRect().right + 4){$('bO').textContent=mode==='home'?vH(small):short(small);}
if(flip){stopRoll($('bV'));$('bV').textContent=hF(big);}else{rollText($('bV'),hF(big),380);}
$('bC').textContent=(chg===null||chg===undefined)?'':chg===0?'변화 없음':hSH(chg);$('bC').className='chg ' + cls(chg);
$('bal').setAttribute('aria-label',(balTot?'총합 ':'순자산 ')+ hF(big)+(mode==='home'?vU():'원')+((chg===null||chg===undefined)?'':', 지난 기록보다 ' + hC(chg))+ '. 누르면 ' +(balTot?'순자산':'총합')+ '을 크게 보여요');
if(flip){var v=$('bV');v.classList.remove('flip');void v.offsetWidth;v.classList.add('flip');}
}
$('bal').onclick=function(){balTot=!balTot;try{localStorage.setItem('asset.bal',balTot?'tot':'net');}catch(x){}drawBal(true);};
drawBal(false);
var balFold=true;
function paintFold(){
$('balW').classList.toggle('fold',balFold);
var b=$('foldBtn');b.setAttribute('aria-expanded',balFold?'false':'true');b.setAttribute('aria-label',balFold?'순자산·총합 펼치기':'순자산·총합 접기');
$('foldT').textContent=balFold?'순자산·총합':'';
}
$('foldBtn').onclick=function(){balFold=!balFold;buzz(6);paintFold();if(stage==='step'){fitScreen();}else{fitList();}};
paintFold();
function paintHide(){
['hideBtn','hideBtn2'].forEach(function(id){var b=$(id);b.setAttribute('aria-pressed',hideOn?'true':'false');b.setAttribute('aria-label',hideOn?'금액 보이기':'금액 가리기');});
document.documentElement.classList.toggle('hid',hideOn);
}
function toggleHide(){
hideOn=!hideOn;prefSet('asset.hide',hideOn?'1':null);buzz(8);paintHide();
if(chartsOpen){hideStale=mode!=='edit';animNext=false;draw();return;}
if(mode==='home'){showHome(homeK);say('');}
}
var hideStale=false;
function paintCur(){['curBtn','curBtn2'].forEach(function(id){var b=$(id),on=usd();b.setAttribute('aria-pressed',on?'true':'false');b.setAttribute('aria-busy',fxBusy?'true':'false');b.setAttribute('aria-label',on?'원으로 보기':'달러로 보기');});}
function curRedraw(){paintCur();if(chartsOpen){hideStale=mode!=='edit';animNext=false;draw();}else if(mode==='home'&&!stale&&D){showHome(homeK);}}
function curSay(t,kind){if(chartsOpen){chartSay(t,kind);}else{say(t,kind);}}
function toggleCur(){
buzz(8);if(fxBusy){return;}
if(usd()){curUsd=false;prefSet('asset.cur',null);curRedraw();if(!chartsOpen&&mode==='home'){say('');}return;}
curUsd=false;fxGet(function(ok){
if(!ok){paintCur();curSay('환율을 받지 못했어요','bad');return;}
curUsd=true;prefSet('asset.cur','usd');curRedraw();if(!chartsOpen&&mode==='home'){say('');}
});paintCur();
}
$('curBtn').onclick=toggleCur;$('curBtn2').onclick=toggleCur;paintCur();
if(curUsd){var fx0=FX.r;fxGet(function(ok){if(ok&&FX.r!==fx0){curRedraw();}paintCur();});}
$('hideBtn').onclick=toggleHide;$('hideBtn2').onclick=toggleHide;paintHide();
var steps=[],at=0,stage='',typing=false,wantReview=false,offArmed=false;
function num(v){return(typeof v==='number'&&isFinite(v))?v:null;}
function has(o,k){return!!o&&Object.prototype.hasOwnProperty.call(o,k);}
function setTitle(t,choose){
$('title').textContent=t;$('homeBtn').removeAttribute('aria-current');
var b=$('dateBtn'),mc=choose?missed().length:0;b.disabled=!choose;
b.classList.toggle('miss',mc>0);
b.setAttribute('aria-label',choose?t +(mc?', 빠진 기록 ' + mc + '개':'')+ ', 누르면 기록할 날짜를 바꿔요':t);
}
function takeSess(res){
var s=res&&res.sess;
if(!S||!s||typeof s!=='object'){return;}
if(typeof s.exp==='number'){S.exp=s.exp;}
if(s.bio===false&&S.bio){S.bio=null;}
if(Array.isArray(s.fresh)){freshDev=s.fresh;}
if(LK){LK.write(S);}
}
function norm(d){
if(!d||!Array.isArray(d.options)||!Array.isArray(d.skips)||!d.skips.length){return d;}
var nx=d.options.filter(function(o){return o.date===d.next;})[0]||{};
d.skips.forEach(function(x){
if(!d.options.some(function(o){return o.date===x.date;})){d.options.push({date:x.date,recorded:false,old:false,fixed:false,values:x.values,pvals:x.pvals,over:x.over,prev:nx.prev||null,prevNet:nx.prevNet,prevTotal:nx.prevTotal});}
});
d.options.sort(function(a,b){return a.date<b.date?-1:1;});return d;
}
function setD(data){D=data;$('menuBtn').classList.toggle('bk',!!(data.backup&&data.backup.err));FLOW.take(data);PREFS.take(data);setTrend(data);remember(data);}
function loading(t){mode='load';stage='';$('rows').classList.remove('hide');$('rows').textContent='';$('rows').appendChild(el('div','loading',t));$('btns').textContent='';}
function retryBtn(){
var b=el('button','ghost wide','다시 불러오기');b.type='button';b.onclick=load;
$('btns').textContent='';$('btns').appendChild(b);
}
var LP=null,pendFresh=null,pendTm=0,keepCarry=null,WAIT_NOTE='새 값 받는 중',SAVE_WAIT='새 값을 받으면 바로 저장해요';
function canon(v){
if(Array.isArray(v)){return '[' + v.map(canon).join(',')+ ']';}
if(v&&typeof v==='object'){return '{' + Object.keys(v).sort().filter(function(k){return v[k]!==undefined;}).map(function(k){return JSON.stringify(k)+ ':' + canon(v[k]);}).join(',')+ '}';}
return JSON.stringify(v===undefined?null:v);
}
function cmpKey(d){var o={};Object.keys(d||{}).forEach(function(k){if(k!=='manage'&&k!=='__cache'&&k!=='sess'){o[k]=d[k];}});return canon(o);}
function curKey(d,date){
if(!d||!date){return '';}
var o=(Array.isArray(d.options)?d.options:[]).filter(function(x){return x&&x.date===date;})[0]||null;
var m=d.memos&&typeof d.memos==='object'&&has(d.memos,date)?d.memos[date]:'';
return canon({a:d.assets,p:d.past,o:o?optPlain(o):null,l:d.last,m:m});
}
function optPlain(o){var c={};Object.keys(o).forEach(function(k){if(k!=='memoNew'){c[k]=o[k];}});return c;}
function whenFresh(job){
if(!(D&&D.__cache&&LP&&!LP.done)){return false;}
LP.after=LP.after.filter(function(x){return x.kind!==job.kind;}).concat([job]);return true;
}
function saveSnap(){return canon({d:cur?cur.date:'',t:touchedMap(),m:cur&&typeof cur.memoNew==='string'?cur.memoNew:null});}
function atRest(){
if(homeHold()||busy||popKind||dsOpen||qOpen||mgOpen||lockMode){return false;}
if(mode==='home'){return true;}
var s=steps[at];
return mode==='edit'&&!edited&&!typing&&!(s&&(s.op||s.qm));
}
var SEEN=new WeakMap(),OLD_MS=600000;
function seoulDay(t){return Math.floor((t + 9*3600000)/ 86400000);}
function oldD(ms){if(!D||D.__cache){return false;}var t=SEEN.get(D);if(!t){SEEN.set(D,Date.now());return false;}return Date.now()- t>(ms||OLD_MS)||seoulDay(t)!==seoulDay(Date.now());}
function refresh(){
if(!D||D.__cache||busy||lockMode||mode==='load'||!authReady()||(LP&&!LP.done)){return false;}
var lp=LP={done:false,after:[],cj:cmpKey(D),tm:0};pendFresh=null;clearTimeout(pendTm);
D.__cache=SEEN.get(D)||Date.now();
call({action:'load'}).then(function(res){
if(lp!==LP){return;}lp.done=true;
var after=lp.after;lp.after=[];
if(res.ok){takeSess(res);if(D&&D.__cache){freshIn(res.data,lp.cj,after);}if(mode==='home'){qCheck();}return;}
if(res.error==='network'){if(after.length||mode==='edit'){offNote();}return;}
if(mode==='home'&&(res.error==='session_gone'||(freeS()&&res.error==='pin_wrong'))){closeMenu();resetScreen();handleFail(res,load);return;}
handleFail(res,function(){if(D){delete D.__cache;SEEN.set(D,1);refresh();}});
});
return true;
}
function refreshOld(){if(oldD()){refresh();}}
var SAVE_MS=60000;
function guards(){return!!D&&has(D,'skips');}
function preRead(){if(mode==='edit'&&!busy&&!guards()&&oldD(SAVE_MS / 2)){refresh();}}
function offNote(){var d0=new Date(D.__cache + 9*3600000);say('인터넷이 없어요. ' +(d0.getUTCMonth()+ 1)+ '월 ' + d0.getUTCDate()+ '일에 받은 값이에요','warn');}
function waitNoteOff(){var t=$('msg').textContent;if(t===WAIT_NOTE||t===SAVE_WAIT){say('');}}
function dropCache(data){
delete D.__cache;SEEN.set(D,Date.now());if(has(data,'manage')){D.manage=data.manage;}FLOW.take(data);remember(data);waitNoteOff();menuAgain();
}
function menuAgain(){if(menuOpen){fillMenu();}}
function swapUnder(data){
var oc=cur,ns=oc&&Array.isArray(data.options)?data.options.filter(function(x){return x&&x.date===oc.date;})[0]:null;
if(!ns){return false;}
if(typeof oc.memoNew==='string'){ns.memoNew=oc.memoNew;}
cur=ns;setD(data);waitNoteOff();paintDday();
$('homeBtn').disabled=!recList().length;if(chartsOpen){animNext=false;draw();}menuAgain();
return true;
}
function applyFresh(data){
var app=$('app');app.classList.add('quiet');
try{applyData(data);waitNoteOff();if(chartsOpen){animNext=false;draw();}menuAgain();}
finally{quietOff(app);}
}
function quietOff(app){
if(typeof requestAnimationFrame!=='function'){app.classList.remove('quiet');return;}
requestAnimationFrame(function(){requestAnimationFrame(function(){app.classList.remove('quiet');});});
}
function freshIn(data,cj,after){
if(cj&&cj===cmpKey(data)){dropCache(data);}
else if(atRest()){applyFresh(data);}
else if(mode==='edit'&&cur&&curKey(JSON.parse(cj||'{}'),cur.date)===curKey(data,cur.date)&&swapUnder(data)){}
else{pendFresh=data;pendWatch();}
runAfter(after);
}
function runAfter(list){
(list||[]).forEach(function(job){
if(job.kind==='save'){if(mode==='edit'&&cur&&!busy&&saveSnap()===job.snap){onSave();}else{waitNoteOff();}return;}
if(typeof job.fn==='function'){job.fn();}
});
}
function pendWatch(){
clearTimeout(pendTm);
pendTm=setTimeout(function(){if(!pendFresh||!D||!D.__cache){pendFresh=null;return;}if(atRest()){var d=pendFresh;pendFresh=null;applyFresh(d);return;}pendWatch();},500);
}
function flushPend(){
if(!pendFresh){return true;}
var d=pendFresh;pendFresh=null;clearTimeout(pendTm);
if(mode==='edit'&&cur&&curKey(D,cur.date)===curKey(d,cur.date)&&swapUnder(d)){return true;}
applyData(d);if(chartsOpen){animNext=false;draw();}menuAgain();
say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요','warn');
return false;
}
function initFresh(data){
var kc=keepCarry;keepCarry=null;
if(kc&&Date.now()- kc.at<600000){wantDate=kc.date;init(data,kc.map);return;}
init(data);
}
function load(){
withLogin(function(){
var got=false,shown=false,lp=LP={done:false,after:[],cj:'',tm:0};
pendFresh=null;clearTimeout(pendTm);
loading('불러오는 중');say('');
Promise.all([CACHE.get(),boxesLoad()]).then(function(z){
var c=z[0];if(got||!c||mode!=='load'||lp!==LP){return;}
shown=true;lp.cj=cmpKey(c);staleOn(false);init(c);
lp.tm=setTimeout(function(){if(LP===lp&&!lp.done&&D&&D.__cache&&!$('msg').textContent){say(WAIT_NOTE,'wait');}},1200);
});
call({action:'load'}).then(function(res){
if(lp!==LP){return;}
got=true;lp.done=true;clearTimeout(lp.tm);
var after=lp.after;lp.after=[];
if(res.ok){
takeSess(res);staleOn(false);
if(shown&&D&&D.__cache){freshIn(res.data,lp.cj,after);qCheck();return;}
boxesLoad().then(function(){if(lp===LP){initFresh(res.data);qCheck();}});return;
}
if(shown&&D&&D.__cache&&res.error==='network'){
staleOn(false);offNote();return;
}
if(shown&&D&&D.__cache&&mode==='edit'&&edited&&cur){keepCarry={date:cur.date,map:touchedMap(),at:Date.now()};}
staleOn(false);if(shown){closeCharts(false);closeDates();popClose(true);D=null;mode='load';stage='';steps=[];cur=null;$('chartBtn').disabled=true;$('homeBtn').disabled=true;showBal(null,null,null,null);}
haOff();$('rows').textContent='';
setTitle('불러오지 못했어요',false);
retryBtn();
handleFail(res,load);
});
});
}
function init(data,carry){
mode='edit';selAt=-1;wantAt='';setD(data);
$('rows').classList.remove('hide');
$('chartBtn').disabled=false;$('homeBtn').disabled=!recList().length;
var wantIn=goWant==='input';if(wantIn){goWant='';}
if(!carry&&!wantDate&&!wantReview&&!wantIn&&showHome()){}
else if(!D.options||!D.options.length){
steps=[];stage='';setTitle('기록할 날짜가 없어요',false);$('dday').textContent='';
$('rows').textContent='';$('btns').textContent='';
say('시트에 다음 날짜 줄이 없어요','warn');syncGuard();return;
}else{
var pick=nextPick();
if(wantDate){D.options.forEach(function(o,i){if(o.date===wantDate){pick=i;}});wantDate=null;}
openDate(pick,carry||null);
}
if(!trendBase&&!has(D,'trend')){setTimeout(function(){getTrend();},400);}
if(goWant){var gw=goWant;goWant='';if(gw==='charts'){setTimeout(function(){openCharts('trend');},60);}}
}
var goWant=(function(){try{var m=/[?&]go=(charts|input)\b/.exec(location.search);if(!m){return '';}var u=location.pathname + location.search.replace(/([?&])go=(charts|input)&?/,'$1').replace(/[?&]$/,'')+ location.hash;history.replaceState(history.state,'',u);return m[1];}catch(x){return '';}})();
function allA(){return D.assets.concat(Array.isArray(D.past)?D.past:[]);}
function fitNames(root){
Array.prototype.forEach.call(root.querySelectorAll('.anN, .rr .n, .two .rowB .n'),function(n){
if(!n.style){return;}
n.style.removeProperty('font-size');
var fs=parseFloat(getComputedStyle(n).fontSize)||0,k=0;
while(fs>12&&n.scrollWidth>n.clientWidth + 1&&k++<12){fs -=1;n.style.setProperty('font-size',fs + 'px');}
});
}
function nmOf(n){
var a=D?allA().filter(function(x){return x.name===n;})[0]:null;
return a&&typeof a.label==='string'&&a.label.trim()!==''?a.label:n;
}
function valsOf(o){return o&&Array.isArray(o.values)?o.values.concat(Array.isArray(o.pvals)?o.pvals:[]):[];}
function prevOf(o){
var p=o&&o.prev;
if(p&&typeof p.date==='string'&&YMD.test(p.date)&&Array.isArray(p.values)){return p;}
if(!o.recorded&&D.last&&Array.isArray(D.last.values)){return D.last;}
return null;
}
function paintDday(){
var dd=$('dday'),d=cur.date;
if(cur.old){dd.textContent='고치기';dd.className='dday edit';}
else if(cur.recorded){dd.textContent='고치기';dd.className='dday edit';}
else{var g=daysBetween(D.today,d);dd.textContent=g>0?'D-' + g:g===0?'':(-g)+ '일 지남';dd.className=g<0?'dday late':'dday';}
}
function skipOn(){return pref('asset.skip','on')==='on';}
function sameRun(k,pv,d){
if(pv===null){return 0;}
var h=recOps().filter(function(o){return o.date<d;}),n=0;
for(var i=h.length - 1;i>=0&&num(valsOf(h[i])[k])===pv;i--){n++;}return n;
}
function skips(x){return!!x&&x.still&&!x.touched&&x.v===x.prev&&skipOn();}
function nextIdx(i){for(var j=i + 1;j<steps.length;j++){if(!skips(steps[j])){return j;}}return -1;}
function prevIdx(i){for(var j=i - 1;j>=0;j--){if(!skips(steps[j])){return j;}}return -1;}
function firstIdx(){var j=nextIdx(-1);return j<0?0:j;}
function mark(s){if(s.v===null){return;}var h=s.hist,l=h[h.length - 1];if(l&&l.v===s.v){return;}h.push({v:s.v,t:s.touched});if(h.length>20){h.shift();}}
function undoStep(){
var s=steps[at];if(stage!=='step'||busy||!s||!s.hist.length){return;}
opEnd(s);qtyEnd(s);var h=s.hist.pop();while(h&&h.v===s.v&&s.hist.length){h=s.hist.pop();}
s.v=h.v;s.touched=h.t;s.hi=null;s.low='';typing=false;s.okV=undefined;confirmArmed=false;earlyArmed=false;matCheck(s);
edited=steps.some(function(x){return x.touched;})||memoChanged();
buzz(6);clearWarn();paintStep();
}
var viaList=false,stepIn=false,sameOk=false;
function listMode(){return pref('asset.inMode','step')==='list'||!!(cur&&cur.recorded);}
function openDate(i,carry){var was=mode==='home'?'F':mode==='edit'&&cur&&D.options[i]&&cur.date!==D.options[i].date?(D.options[i].date>cur.date?'F':'B'):'';openDate1(i,carry);if(was){swapIn(was);}}
function openDate1(i,carry){
if(carry&&cur&&D.options[i]&&cur.date!==D.options[i].date){DRAFT.flush();}
var dr=null;if(!carry){DRAFT.flush();dr=D.options[i]?draftOf(D.options[i].date):null;if(dr){carry=dr.v;cur=null;}}
if(!(carry&&cur&&mode==='edit'&&D.options[i]&&D.options[i].date===cur.date)){matReset();steps=[];}
var olds=steps;if(mode==='edit'&&cur&&D.options[i]&&cur.date!==D.options[i].date){FLOW.leave(cur.date,edited);}viaList=false;stepIn=false;sameOk=false;
cur=D.options[i];at=0;typing=false;confirmArmed=false;earlyArmed=false;offArmed=false;fillBack=null;mode='edit';edited=false;homeArmed=false;
if(cur){delete cur.memoNew;}
var d=cur.date,prev=prevOf(cur),pvs=valsOf(prev),cvs=valsOf(cur);
steps=[];
allA().forEach(function(a,k){
if(!active(a,d)){return;}
var pv=prev?num(pvs[k]):null;
var sv0=cur.recorded?num(cvs[k]):null;
var exp=null;
var mon=monAt(a,d);if(!cur.recorded&&mon>0&&prev&&pv!==null){var m=paidM(a,prev.date,d);if(m>0){exp=pv + mon*m;if(isDebt(a)&&exp>0){exp=0;}}}
var lv=liveDay();if(exp===null&&!cur.recorded&&!cur.old&&lv&&lv.k===k&&d>=D.last.date){exp=lv.vals[k];}
var opt=!!cur.old&&cur.recorded&&sv0===null;
var sh=!cur.recorded?num(cvs[k]):null;
var g=isDebt(a)?-1:1,mag=function(v){return v===null?null:v*g||0;},run0=cur.recorded?0:sameRun(k,pv,d);pv=mag(pv);sv0=mag(sv0);sh=mag(sh);exp=mag(exp);
var s={k:k,a:a,g:g,prev:pv,prevDate:prev?prev.date:'',saved:sv0,sheet:sh,exp:exp,opt:opt,v:cur.recorded?(sv0!==null||opt?sv0:pv):(sh!==null?sh:pv),touched:false,hi:null,low:'',hist:[],still:false,mon:mon,same:run0,seen:false};
s.still=!cur.recorded&&sh===null&&exp===null&&soonDays(a)<0&&s.same>=3;
if(carry&&has(carry,a.name)&&(carry[a.name]===null||num(carry[a.name])!==null)){s.v=mag(carry[a.name]);s.touched=true;edited=true;}
olds.forEach(function(o){if(o.a.name===a.name&&o.mv&&o.mv.v===s.v){s.mv=o.mv;s.hist=o.hist;s.okV=o.okV;}});
steps.push(s);
});
steps=ordSort(steps,function(x){return x.a.name;});
setTitle(dnear(d),true);
paintDday();
say(D.checks&&D.checks.length?'시트 점검: ' + D.checks.join(' / '):'','warn');
if(!steps.length){stage='';$('rows').textContent='';$('rows').appendChild(el('div','loading','이 날짜에 넣을 자산이 없어요'));$('btns').textContent='';syncGuard();return;}
if(dr){
if(typeof dr.memo==='string'){cur.memoNew=memoClean(dr.memo);}edited=true;
Object.keys(dr.mat||{}).forEach(function(n){matDone[n]=dr.mat[n];});matMemo=dr.mm||'';
steps.forEach(function(x){var z=dr.mv&&has(dr.mv,x.a.name)?dr.mv[x.a.name]:null;if(z&&z.m&&z.m.v===x.v){x.mv=z.m;x.hist=z.h||[];x.okV=z.o;}});
wantReview=false;showReview();
if(dr.rec!==!!cur.recorded||canon(dr.base)!==canon(baseOf(cur))){say('그사이 시트 값이 바뀌었어요. 한 번 보고 저장해 주세요','warn');}
matSoon();return;
}
if(!cur.recorded&&!cur.old){wantReview=false;ledOpen();return;}
if(wantReview||listMode()){wantReview=false;showReview();}else{showStep(firstIdx());}
gapSoon();
}
function rawV(s){return s.v===null?null:s.v*s.g||0;}
function totals(){
var r={tot:0,net:0,missing:0,changed:0,flags:[]},d=cur.date;
steps.forEach(function(s){
if(s.v===null){if(!s.opt){r.missing++;}return;}
r.tot +=rawV(s);r.net +=selfPart(s.a,rawV(s),d);
if(s.prev!==null&&s.v!==s.prev){r.changed++;}
var j=jumpOf(s);if(j){r.flags.push({s:s,text:j});}
});
return r;
}
function paidM(a,prevDate,date){return paidTimes(a,prevDate,date,GP[prevDate + '>' + date]);}
function gapList(){
var p=cur&&!cur.recorded&&!cur.old?prevOf(cur):null;if(!p||!YMD.test(p.date||'')||p.date.slice(0,7)===cur.date.slice(0,7)||p.date>=cur.date||monthsBetween(p.date,cur.date)>0){return[];}
return steps.filter(function(x){return x.mon>0&&x.prev!==null&&x.sheet===null&&!x.touched&&!(x.a.start&&x.a.start>p.date);});
}
function gapSoon(){
if(!gapList().length){matSoon();return;}
var d0=cur.date;
setTimeout(function(){if(mode==='edit'&&cur&&cur.date===d0&&!popKind&&!mgOpen&&!chartsOpen&&!lockMode&&!dsOpen&&!qOpen&&!menuOpen&&!busy&&gapList().length){openGap();}},420);
}
function openGap(){
var l=gapList(),p=prevOf(cur),key=p.date + '>' + cur.date,on={};l.forEach(function(x){on[x.a.name]=true;});
popOpen('gap','그사이 넣은 돈',function(body,btns){
body.appendChild(el('p','popP',dshort(p.date)+ ' 뒤에 넣은 것만 켜 주세요'));
l.forEach(function(x){
var b=el('button','mi gapI on','');b.type='button';b.setAttribute('role','switch');b.setAttribute('aria-checked','true');
b.appendChild(aIco(x.a.name));b.appendChild(el('span','mt',nmOf(x.a.name)));b.appendChild(el('span','gapV',(x.g<0?'':'+')+ kr(x.mon)+(x.g<0?' 갚음':'')));var w=el('span','sw');w.setAttribute('aria-hidden','true');b.appendChild(w);
b.onclick=function(){on[x.a.name]=!on[x.a.name];b.classList.toggle('on',on[x.a.name]);b.setAttribute('aria-checked',on[x.a.name]?'true':'false');yes.disabled=!l.some(function(z){return on[z.a.name];});buzz(6);};
body.appendChild(b);
});
var done=function(names){
FLOW.gap(key,names);popClose(true);
l.forEach(function(x){if(names.indexOf(x.a.name)<0){return;}x.exp=Math.max(0,x.prev + x.mon*x.g);x.still=false;fillAuto(x);});
if(stage==='step'){showStep(at);}else if(stage==='review'){showReview();}matSoon();
};
var no=popBtn('안 넣었어요','ghost',function(){done([]);}),yes=popBtn('더하기','save',function(){buzz(12);done(l.map(function(x){return x.a.name;}).filter(function(n){return on[n];}));});
no.id='gapNo';yes.id='gapYes';
var row=el('div','pair');row.appendChild(no);row.appendChild(yes);btns.appendChild(row);
});
}
function paintBal(r){
DRAFT.soon();
var chg=(cur.prevNet===null||cur.prevNet===undefined)?null:r.net - cur.prevNet;
var pt=cur.prevTotal!==undefined?cur.prevTotal:(!cur.recorded&&D.last?D.last.total:null);
showBal(r.net,r.tot,chg,(pt===null||pt===undefined)?null:r.tot - pt);
}
function saveLabel(){
if(busy){return '저장하는 중';}
if(confirmArmed){return '맞아요, 저장';}
if(earlyArmed){return '그래도 저장';}
if(offArmed){return '폰에 맡기기';}
return cur.recorded?'덮어쓰기':'저장';
}
function navBtn(text,cls,id,fn){var b=el('button',cls,text);b.type='button';b.id=id;b.onclick=fn;return b;}
function pvText(s){
return s.prev===null?(s.g<0?'남은 빚을 그대로 적어요':cur.recorded?'':'지난 기록 없음'):(s.g<0?'지난번 남은 빚 ':'지난번 ')+ fmt(s.prev)+(s.prevDate&&prevOf(cur)&&s.prevDate!==prevOf(cur).date?' · ' + dshort(s.prevDate):'');
}
function showStep(i){
stage='step';at=Math.max(0,Math.min(i,steps.length - 1));typing=false;homeArmed=false;
var s=steps[at];s.seen=true;s.hi=null;s.low='';opEnd(s);steps.forEach(qtyEnd);
var box=$('rows');box.textContent='';
var wrap=el('div','stp');
var prog=el('div','prog');prog.id='prog';prog.setAttribute('role','group');prog.setAttribute('aria-label','자산 단계');
steps.forEach(function(x,j){
var b=el('button','sg');b.type='button';b.dataset.i=String(j);
b.onclick=function(){goTo(j);};
prog.appendChild(b);
});
var lb=el('button','tbk','목록');lb.type='button';lb.id='toList';lb.setAttribute('aria-label','목록, 골라 넣기');lb.onclick=function(){if(busy||qtyHold()){return;}if(!viaList){prefSet('asset.inMode','list');}buzz(6);showReview();};if(!viaList){prog.appendChild(lb);}
prog.appendChild(el('span','pc sr',(at + 1)+ '/' + steps.length));
wrap.appendChild(prog);
var card=el('div','card');card.id='card';
var an=el('div','an'),sd=soonDays(s.a);
if(sd>=0){var dot=el('span','soon');dot.setAttribute('aria-hidden','true');an.appendChild(dot);}
an.appendChild(aIco(s.a.name));an.appendChild(el('span','anN',nmOf(s.a.name)));
if(sd>=0){var st=el('span','soonT',sd===0?'오늘 만기':'만기 D-' + sd);st.setAttribute('aria-label',sd===0?'오늘 끝나요':sd + '일 뒤 끝나요');an.appendChild(st);}
card.appendChild(an);
var pv=el(s.prev===null?'div':'button','pv');pv.id='pv';
if(s.prev!==null||isBtc(s.a)){if(s.prev===null){pv=el('button','pv');pv.id='pv';}pv.type='button';pv.onclick=function(){var x=steps[at];if(x.qm){qtyPrice(x,true);return;}if(x.prev!==null&&x.v!==x.prev){setV(x.prev,true);buzz(6);}};}
pv.textContent=pvText(s);
card.appendChild(pv);
var big=el('div','big');big.id='big';big.setAttribute('aria-live','polite');
big.appendChild(el('b','',''));big.appendChild(el('span','u','원'));
card.appendChild(big);
var ub=el('button','undo');ub.type='button';ub.id='undoV';ub.setAttribute('aria-label','방금 바꾼 금액 되돌리기');ub.onclick=undoStep;
var us=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'},ub);sv('path',{d:'M8 5 4 9l4 4'},us);sv('path',{d:'M4.5 9H14a5.5 5.5 0 0 1 0 11h-4'},us);
card.appendChild(ub);
var kr=el('div','kr');kr.id='kr';kr.setAttribute('aria-hidden','true');card.appendChild(kr);
var dl=el('div','dl');dl.id='dl';card.appendChild(dl);
var wn=el('div','wn');wn.id='wn';card.appendChild(wn);
wrap.appendChild(card);
var ch=el('div','chips sc');ch.id='chips';wrap.appendChild(ch);
wrap.appendChild(kpad());
box.appendChild(wrap);fitNames(box);
var btns=$('btns');btns.textContent='';
var row=el('div','pair nav');
row.appendChild(icoBack(goPrev,viaList||(stepIn&&prevIdx(at)<0)?'기록장으로':prevIdx(at)<0&&canHome()?'홈화면으로':'이전 자산'));
row.appendChild(navBtn(viaList||nextIdx(at)<0?'확인':'다음','save','nextBtn',goNext));
btns.appendChild(row);
paintStep();
syncGuard();
fitScreen();if(!viaList&&nextIdx(at)<0){preRead();}
}
function paintStep(){paintStep0();fitScreen();}
function paintStep0(){
if(stage!=='step'){return;}
var s=steps[at],r=totals();
Array.prototype.forEach.call($('prog').querySelectorAll('.sg'),function(b,j){
var x=steps[j],f=jumpOf(x);
b.className='sg' +(skips(x)?' still':'')+(j===at?' on':j<at?' past':'')+(x.v===null?(x.opt?' skip':' empty'):f?' flag':(x.prev!==null&&x.v!==x.prev)||(x.prev===null&&x.touched)?' chg':' same');
b.setAttribute('aria-label',(j + 1)+ '번째 ' + x.a.name +(x.v===null?(x.opt?', 비워 둠':', 비어 있음'):', ' + fmt(x.v)+ '원')+(skips(x)?', 늘 같아서 건너뛰어요':'')+(j===at?', 지금 보는 자산':''));
if(j===at){b.setAttribute('aria-current','step');}else{b.removeAttribute('aria-current');}
});
var big=$('big');
big.firstChild.textContent=s.v===null?(s.opt?'비워 둠':'비어 있어요'):fmt(s.v);
big.className='big' +(s.v===null?' empty':'')+(typing?' typing':'');
big.lastChild.textContent='원';
big.setAttribute('aria-label',s.a.name + ' ' +(s.v===null?(s.opt?'비워 둠':'비어 있어요'):fmt(s.v)+ '원, ' + kr(s.v)));
$('kr').textContent=s.v===null?'':kr(s.v);
if(s.qm){paintQty(s,big);}
$('card').classList.toggle('hasU',s.hist.length>0&&!s.qm);$('undoV').classList.toggle('hide',!s.hist.length||!!s.qm);
fitBig();
var dl=$('dl'),diff=(s.v===null||s.prev===null)?null:s.v - s.prev;
if(s.qm){dl.textContent=diff&&qSats(s)?signed(diff):'';dl.className='dl ' +(diff&&qSats(s)?cls(diff):'');}
else if(s.op){dl.textContent=(s.base===s.prev?'':fmt(s.base)+ ' ')+(s.op==='+'?'+':'−')+ ' ' +(s.ov===null?'얼마?':fmt(s.ov))+(s.under?' (0보다 작아질 수 없어요)':'');dl.className='dl' +(s.under?' warn':'');}
else if(s.hi!==null){dl.textContent=fmt(s.hi)+ '만' +(s.low?' + ' + fmt(Number(s.low)):' 단위로 넣는 중');dl.className='dl';}
else if(s.v===null&&s.opt){dl.textContent='';dl.className='dl';}
else if(s.v===null){dl.textContent='';dl.className='dl warn';}
else if(diff===null){dl.textContent='';dl.className='dl';}
else if(diff===0){dl.textContent='';dl.className='dl same';}
else{
dl.textContent='';dl.className='dl ' + cls(diff*s.g);dl.appendChild(el('span','dlV',signed(diff)));
if(canFlow(s.a,s.prev,s.v)&&s.prevDate){
var fw=flowSet(s.a.name,cur.date),fb=el('button','flB' +(fw!==null?' on':''),fw===null?'넣은 돈':(fw<0?'뺀 돈 ':'넣은 돈 ')+ short(Math.abs(fw)));fb.type='button';fb.id='flowB';
fb.setAttribute('aria-label',fw===null?'이 가운데 넣은 돈 적기':(fw<0?'뺀 돈 ':'넣은 돈 ')+ fmt(Math.abs(fw))+ '원. 누르면 고쳐요');fb.onclick=function(){if(!busy){openFlow(s.a,s.prev,s.v,cur.date,function(){if(stage==='step'){paintStep();}});}};dl.appendChild(fb);
}
}
var j=jumpOf(s);
$('wn').textContent=j&&!typing&&!s.op&&!s.qm||(j&&s.ask&&s.okV===s.v)?j:'';
var t10=typing&&!s.op&&!s.qm&&tenX(s)>1;
if(t10){$('wn').textContent=j;if(!s.told){s.told=true;buzz([12,50,12]);}}else if(!typing){s.told=false;}
$('card').classList.toggle('qm',!!s.qm);
var ch=$('chips'),chK=at + '|' +(s.op||'')+ '|' +(s.qm?1:0)+(qSat?1:0);ch.classList.toggle('now',ch.dataset.k!==undefined&&ch.dataset.k!==chK);ch.dataset.k=chK;ch.textContent='';
var chip=function(t,v,aria){var b=el('button','chip',t);b.type='button';if(aria){b.setAttribute('aria-label',aria);}b.onclick=function(){setV(v,true);};ch.appendChild(b);return b;};
if(s.prev!==null){
['+','-'].forEach(function(o){
var b=el('button','chip op',o==='+'?'+':'−');b.type='button';
b.setAttribute('aria-pressed',s.op===o?'true':'false');b.setAttribute('aria-label','지난번 값 ' + fmt(s.prev)+ '원에서 ' +(o==='+'?'더하기':'빼기'));
b.onclick=function(){if(s.op===o){opEnd(s);paintStep();return;}opStart(s,o);};
b.disabled=!!s.qm;ch.appendChild(b);
});
}
if(isBtc(s.a)){
var us=el('div','unit');us.setAttribute('role','group');us.setAttribute('aria-label','넣는 단위');
[['won','원'],['btc','BTC'],['sat','사토시']].forEach(function(z){
var k=z[0],on=k==='won'?!s.qm:!!s.qm&&(k==='sat')===qSat;if(k==='sat'&&!s.qm){return;}
var qb=el('button',k==='won'?'won':k==='sat'?'sat':'qm',z[1]);qb.type='button';qb.setAttribute('aria-pressed',on?'true':'false');
qb.setAttribute('aria-label',k==='won'?'원으로 넣기':k==='btc'?'BTC, 비트코인 수량으로 넣기, 업비트 시세로 금액을 셈해요':'사토시로 넣기, 1억 사토시가 1비트코인이에요');
qb.onclick=function(){
if(on){return;}
if(k==='won'){if(qtyWait(s)){s.qty='';}qtyEnd(s);typing=false;paintStep();return;}
if(s.qm){qtyUnit(s);return;}qtyStart(s);
};
us.appendChild(qb);
});
ch.appendChild(us);
if(s.qm){
if(!btc.p&&!btc.wait){var rt=el('button','chip','시세 다시');rt.type='button';rt.id='qRetry';rt.onclick=function(){qtyPrice(s,true);};ch.appendChild(rt);}
}
}
if(s.qm){paintKeys(s);paintBal(r);$('prevBtn').disabled=(!viaList&&!stepIn&&prevIdx(at)<0&&!canHome())||busy;$('nextBtn').disabled=busy;return;}
if($('pv')){$('pv').textContent=pvText(s);}
if($('pv')&&s.prev===null){$('pv').disabled=true;$('pv').classList.remove('px','back');}
var pv=$('pv');if(pv&&s.prev!==null){var back=s.v!==s.prev;pv.classList.toggle('back',back);pv.classList.remove('px');pv.disabled=!back;pv.setAttribute('aria-label',back?'지난번 값 ' + fmt(s.prev)+ '원으로 되돌리기':'지난번 값 ' + fmt(s.prev)+ '원, 지금과 같아요');}
if(s.saved!==null&&s.v!==s.saved){chip('저장한 값',s.saved,'저장해 둔 값 ' + fmt(s.saved)+ '원으로');}
if(s.sheet!==null&&s.v!==s.sheet){chip('시트 값',s.sheet,'시트에 적어 둔 값 ' + fmt(s.sheet)+ '원으로');}
if(s.exp!==null&&s.v!==s.exp){chip((isBtc(s.a)?'지금 ':'예상 ')+ short(s.exp),s.exp,(isBtc(s.a)?'지금 시세로 셈한 금액 ':'매달 넣는 돈으로 계산한 예상 ')+ fmt(s.exp)+ '원으로');}
var qn=isBtc(s.a)?qtyChip(s):null;if(qn!==null){var qc=el('button','chip','시세로 ' + short(qn));qc.type='button';qc.id='qNow';qc.setAttribute('aria-label','넣어 둔 수량을 지금 시세로 셈한 ' + fmt(qn)+ '원으로');qc.onclick=function(){if(qtyPut(s)){buzz(6);paintStep();}};ch.appendChild(qc);}
var rest=viaList?0:restLeft(),auto=rest?restAuto().length:0;
if(rest&&(!s.op||(s.ov!==null&&!s.under))){var rb=el('button','chip rest',isBtc(s.a)&&window.innerWidth<350?'나머지':auto?'나머지 채우기':'나머지 그대로');rb.type='button';rb.setAttribute('aria-label',rb.textContent + ', 남은 자산 ' + rest + '개는 ' +(auto?'매달 넣는 금액을 더하거나 ':'')+ '지난번 값 그대로 두고 확인으로');rb.onclick=restAsk;ch.appendChild(rb);}
paintKeys(s);
var man=$('kpMan');if(man){man.disabled=s.op?!(s.ohi===null&&s.ov!==null&&s.ov>0&&s.ov<1e9):!(typing&&s.hi===null&&s.v!==null&&s.v>0&&s.v<1e9);}
paintBal(r);
$('prevBtn').disabled=(!viaList&&!stepIn&&prevIdx(at)<0&&!canHome())||busy;
var xb=$('nextBtn'),ask=!!s.ask&&s.okV===s.v;xb.disabled=busy;xb.textContent=ask?'맞아요':viaList?'확인':nextIdx(at)<0?'확인':'다음';xb.classList.toggle('warn',ask);
}
function paintKeys(s){
var man=$('kpMan');if(!man){return;}
if(s.qm&&qSat){man.textContent='000';man.setAttribute('aria-label','0 세 개');man.disabled=!s.qty||s.qty.length>9;}
else if(s.qm){man.textContent='.';man.setAttribute('aria-label','소수점');man.disabled=(s.qty||'').indexOf('.')>=0;}
else if(man.textContent!=='만'){man.textContent='만';man.setAttribute('aria-label','앞 숫자에 만 곱하기');}
}
function fitBig(){
var big=$('big');if(!big||!big.firstChild){return;}
var b=big.firstChild,w=big.clientWidth;
if(!w||big.className.indexOf('empty')>=0){b.style.removeProperty('--fs');return;}
var u=big.lastChild,uw=u&&u.offsetWidth?u.offsetWidth + 8:26;
var t=b.textContent||'',dg=(t.match(/[0-9]/g)||[]).length,em=dg*0.6 +(t.length - dg)*0.32 + 0.1;
var hmax=document.documentElement.classList.contains('fit3')||(window.innerHeight||800)<=600?32:(window.innerHeight||800)<=700?38:46;
var fs=Math.max(24,Math.min(hmax,Math.floor((w - uw - 4)/ Math.max(em,3))));
b.style.setProperty('--fs',fs + 'px');
for(var k=0;k<8&&b.scrollWidth>b.clientWidth + 1&&fs>24;k++){fs -=2;b.style.setProperty('--fs',fs + 'px');}
}
window.addEventListener('resize',function(){if(stage==='step'){fitBig();}});
function setV(v,fromChip){
var s=steps[at];
if(v!==s.v&&(fromChip||!typing)){mark(s);}
if(fromChip){opEnd(s);qtyEnd(s);}
s.v=v;s.touched=true;s.hi=null;s.low='';typing=!fromChip&&v!==null;
edited=true;confirmArmed=false;earlyArmed=false;updArmed=false;
if($('msg').className.indexOf('warn')>=0&&!(D.checks&&D.checks.length)){say('');}
paintStep();
}
function kpDigit(dg){
if(stage!=='step'||busy){return;}
var s=steps[at];
if(s.qm){qtyKey(s,dg);return;}
if(s.op){opKey(s,dg);return;}
if(s.hi!==null){if(s.low.length>=4){return;}var lo=(s.low + dg).replace(/^0+(?=\d)/,''),hi=s.hi;setV(hi*10000 + Number(lo),false);s.hi=hi;s.low=lo;paintStep();return;}
var base=(typing&&s.v!==null&&s.v!==0)?String(s.v):'';
var t=base + dg;
if(t.length>13){return;}
setV(Number(t),false);
}
function kpMan(){
if(stage!=='step'||busy){return;}
var s=steps[at];
if(s.qm){qtyKey(s,'.');return;}
if(s.op){opKey(s,'man');return;}
if(!typing||s.hi!==null||s.v===null||!(s.v>0)||s.v>=1e9){return;}
var hi=s.v;setV(hi*10000,false);s.hi=hi;s.low='';paintStep();
}
function kpDel(){
if(stage!=='step'||busy){return;}
var s=steps[at];
if(s.qm){qtyKey(s,'del');return;}
if(s.op){opKey(s,'del');return;}
if(s.hi!==null){
if(s.low.length){var lo=s.low.slice(0,-1),hi=s.hi;setV(hi*10000 + Number(lo||0),false);s.hi=hi;s.low=lo;paintStep();return;}
setV(s.hi,false);return;
}
if(s.v===null){return;}
if(!typing){setV(null,false);typing=false;paintStep();return;}
var t=String(s.v).slice(0,-1);
setV(t===''?null:Number(t),false);
typing=true;paintStep();
}
function holdClear(b){
var tm=null,fired=false;
var stop=function(){if(tm){clearTimeout(tm);tm=null;}};
b.addEventListener('pointerdown',function(){fired=false;stop();tm=setTimeout(function(){tm=null;if(stage!=='step'||busy){return;}var s=steps[at];if(s.qm){if(s.qty){fired=true;s.qty='';qtyApply(s);paintStep();buzz(12);}return;}if(s.op||s.v===null){return;}fired=true;if(typing){mark(s);}setV(null,false);typing=false;paintStep();buzz(12);},500);});
['pointerup','pointercancel','pointerleave'].forEach(function(t){b.addEventListener(t,stop);});
b.addEventListener('click',function(e){if(fired){fired=false;e.stopImmediatePropagation();e.preventDefault();}},true);
}
function opStart(s,o){mark(s);qtyEnd(s);s.op=o;s.base=s.prev;s.ov=null;s.ohi=null;s.olow='';s.under=false;typing=false;s.v=s.base;s.touched=true;edited=true;confirmArmed=false;earlyArmed=false;buzz(6);paintStep();}
function opEnd(s){s.op=null;s.base=null;s.ov=null;s.ohi=null;s.olow='';s.under=false;}
function opKey(s,k){
var ov=s.ov,hi=s.ohi,lo=s.olow;
if(k==='man'){if(hi!==null||ov===null||!(ov>0)||ov>=1e9){return;}hi=ov;lo='';ov=hi*10000;}
else if(k==='del'){
if(hi!==null){if(lo.length){lo=lo.slice(0,-1);ov=hi*10000 + Number(lo||0);}else{ov=hi;hi=null;}}
else if(ov!==null){var t0=String(ov).slice(0,-1);ov=t0===''?null:Number(t0);}
}else if(hi!==null){if(lo.length>=4){return;}lo=(lo + k).replace(/^0+(?=\d)/,'');ov=hi*10000 + Number(lo);}
else{var t=(ov!==null&&ov!==0?String(ov):'')+ k;if(t.length>13){return;}ov=Number(t);}
var res=ov===null?s.base:s.op==='+'?s.base + ov:s.base - ov;
s.under=res<0;s.ov=ov;s.ohi=hi;s.olow=lo;
if(!s.under){s.v=res;}
s.touched=true;edited=true;confirmArmed=false;earlyArmed=false;updArmed=false;
paintStep();
}
function restLeft(){
if(at>=steps.length - 1){return 0;}
return steps.filter(function(x,j){return j>at&&!x.touched;}).length;
}
function autoV(x){return!x.touched&&x.sheet===null&&x.saved===null&&x.exp!==null&&x.v===x.prev&&x.exp!==x.v?x.exp:null;}
function restAuto(){return steps.filter(function(x,j){return j>at&&autoV(x)!==null;});}
function fillAuto(x){var v=autoV(x);if(v===null){return false;}mark(x);x.v=v;x.touched=true;x.auto=true;edited=true;return true;}
function restSame(){
if(busy||stage!=='step'){return;}
steps.forEach(function(x,j){if(j<=at){return;}if(fillAuto(x)){return;}if(!x.touched&&x.v===null&&x.prev!==null&&!x.opt){x.v=x.prev;}});
sameOk=true;opEnd(steps[at]);buzz(8);showReview();
}
function restPlan(){
return steps.map(function(x,j){
if(j<at){return x.touched||(x.v!==null&&x.v!==x.prev)?{n:x.a.name,v:x.v,p:x.prev,k:'set',opt:x.opt,g:x.g}:{n:x.a.name,v:x.v,p:x.prev,k:x.v===null?'empty':'same',opt:x.opt,g:x.g};}
if(j===at){return{n:x.a.name,v:x.v,p:x.prev,k:'now',opt:x.opt,g:x.g};}
if(x.touched){return{n:x.a.name,v:x.v,p:x.prev,k:'set',opt:x.opt,g:x.g};}
var av=autoV(x);if(av!==null){return{n:x.a.name,v:av,p:x.prev,k:'auto',opt:x.opt,g:x.g};}
var v=x.v!==null?x.v:(x.prev!==null&&!x.opt?x.prev:null);
return{n:x.a.name,v:v,p:x.prev,k:v===null?'empty':'same',opt:x.opt,g:x.g};
}).filter(function(r){return r;});
}
function restAsk(){
if(busy||stage!=='step'){return;}
preRead();var plan=restPlan();buzz(6);
popOpen('rest','이대로 저장할까요?',function(body,btns){
var ul=el('ul','rsL');
plan.forEach(function(r){
var li=el('li','rsI' +(r.k==='now'?' now':''));
var rn=el('span','rsN','');rn.appendChild(aIco(r.n));rn.appendChild(document.createTextNode(nmOf(r.n)));li.appendChild(rn);
li.appendChild(el('span','rsV' +(r.v===null?' none':''),r.v===null?(r.opt?'비워 둠':'비어 있어요'):fmt(r.v)+ '원'));
var df=r.v===null||r.p===null||r.p===undefined?null:r.v - r.p;
li.appendChild(el('span','rsD ' +(df?cls(df*r.g):''),df===null?'':df===0?'':sshort(df)));
ul.appendChild(li);
});
body.appendChild(ul);
var row=el('div','pair');
var ls=popBtn('목록 보기','ghost',function(){popClose(true);restSame();});ls.id='restList';row.appendChild(ls);
var ok=popBtn(saveLabel(),'save',function(){popClose(true);restSame();onSave();});
ok.id='restOk';row.appendChild(ok);btns.appendChild(row);
});
setTimeout(function(){var b=$('restOk');if(b&&popKind==='rest'){try{b.focus();}catch(x){}}},40);
}
var KP=null;
function kpad(){
if(KP){return KP;}
KP=el('div','kp');KP.setAttribute('role','group');KP.setAttribute('aria-label','숫자판');
['1','2','3','4','5','6','7','8','9','man','0','del'].forEach(function(k){
var b=el('button','pk' +(k==='man'||k==='del'?' fn':''));b.type='button';
if(k==='man'){b.id='kpMan';b.textContent='만';b.classList.add('man');b.setAttribute('aria-label','앞 숫자에 만 곱하기');b.onclick=kpMan;}
else if(k==='del'){b.id='kpDel';b.setAttribute('aria-label','하나 지우기, 길게 누르면 모두 지우기');b.appendChild(delIcon());b.onclick=kpDel;holdClear(b);}
else{b.textContent=k;b.onclick=function(){kpDigit(k);};}
KP.appendChild(b);
});
return KP;
}
function goTo(j){if(busy||qtyHold()){return;}say(D.checks&&D.checks.length?'시트 점검: ' + D.checks.join(' / '):'','warn');showStep(j);}
function editOne(j){if(busy||qtyHold()){return;}viaList=true;goTo(j);}
function tenX(s){
if(s.v===null||!(s.v>0)||!(s.prev>0)||Math.abs(s.v - s.prev)<warnRule(s.a.name).minDiff){return 0;}
var r=s.v / s.prev;return r>=5?r:r<=0.2?-1 / r:0;
}
function tenStop(){
var s=steps[at];if(stage!=='step'||!s.touched||s.okV===s.v||!tenX(s)){return false;}
s.okV=s.v;s.ask=true;buzz([20,60,20]);paintStep();return true;
}
function clearWarn(){var t=$('msg').textContent;if(t&&t!==WAIT_NOTE&&t!==SAVE_WAIT&&!(D&&D.checks&&D.checks.length)){say('');}}
function goNext(){
if(busy||qtyHold()||tenStop()){return;}clearWarn();
var n=viaList?-1:nextIdx(at);if(n>=0){showStep(n);}else{showReview();}
}
function goPrev(){
if(busy){return;}
if(stage==='review'){if(LED){LED=null;showReview();}else if(canHome()){goHome();}return;}
if(stage==='step'&&qtyHold()){return;}
if(stage==='step'&&viaList){showReview();return;}
var pi=stage==='step'?prevIdx(at):-1;
if(pi>=0){showStep(pi);return;}
if(stage==='step'&&stepIn){showReview();return;}
if(stage==='step'){goHome();return;}
if(stage==='done'){doneBack();}
}
var matDone=Object.create(null),matAsked=false,matMemo='',matBack=false;
function matReset(){matDone=Object.create(null);matAsked=false;matMemo='';}
function matList(){
if(!cur||cur.recorded||!D){return[];}
var p=prevOf(cur);if(!p||!YMD.test(p.date||'')){return[];}var pv=valsOf(p),d=cur.date,out=[];
allA().forEach(function(a,k){var v=num(pv[k]);if(v>0&&a.end&&YMD.test(a.end)&&a.end>=p.date&&a.end<d&&active(a,p.date)){out.push({a:a,pv:v,date:p.date});}});
return out;
}
function matLeft(){return matList().filter(function(m){return!matDone[m.a.name];});}
function stepOf(name){return steps.filter(function(x){return x.a.name===name;})[0]||null;}
function matSoon(){
if(matAsked||!matLeft().length){return;}matAsked=true;
setTimeout(function(){var l=matLeft();if(l.length&&mode==='edit'&&!popKind&&!mgOpen&&!chartsOpen&&!lockMode&&!dsOpen&&!qOpen&&!busy){openMat(l[0]);}},420);
}
function mvLive(s){return!!s.mv&&s.mv.L.length>0&&s.v===s.mv.v;}
function mvAdd(s,name,amt){
opEnd(s);qtyEnd(s);
if(!mvLive(s)){s.mv={v:null,was:s.v,wasT:s.touched,L:[],h:s.hist.slice()};}
mark(s);s.v=(s.v===null?(s.prev||0):s.v)+ amt;s.touched=true;s.okV=s.v;s.mv.L.push({n:name,a:amt});s.mv.v=s.v;
}
function mvCut(s,name){
if(!mvLive(s)){if(s.mv){s.mv.L=s.mv.L.filter(function(x){return x.n!==name;});}return;}
s.mv.L=s.mv.L.filter(function(x){if(x.n!==name){return true;}s.v -=x.a;return false;});s.mv.v=s.v;s.okV=s.v;
s.hist=s.mv.h.slice();var run=s.mv.was,rt=s.mv.wasT;s.mv.L.forEach(function(x){if(run!==null&&!(s.hist.length&&s.hist[s.hist.length - 1].v===run)){s.hist.push({v:run,t:rt});}run=(run===null?(s.prev||0):run)+ x.a;rt=true;});
if(!s.mv.L.length){s.v=s.mv.was;s.touched=s.mv.wasT;s.okV=undefined;s.mv=null;}
}
function matCheck(s){
var m=s.mv;if(!m||!m.L.length||s.v===m.v){return;}
var l=m.L[m.L.length - 1];if(s.v!==m.v - l.a&&s.v!==m.was){return;}
var gone=s.v===m.was?m.L.map(function(x){return x.n;}):[l.n];m.L=s.v===m.was?[]:m.L.slice(0,-1);m.v=s.v;if(!m.L.length){s.mv=null;}
gone.forEach(matUndo);
}
function matUndo(name){
if(!matDone[name]){return;}delete matDone[name];
steps.forEach(function(x){mvCut(x,name);});
if(matMemo&&cur&&cur.memoNew===matMemo){delete cur.memoNew;}matMemo='';
}
function matWhere(d){var o=[];d.rows.forEach(function(r){var t=r.to==='-'?'쓴 돈':nmOf(r.to);if(o.indexOf(t)<0){o.push(t);}});return o.join(', ');}
function matRows(wrap){
matList().forEach(function(m){
var d=matDone[m.a.name],b=el('button','rr mat' +(d?'':' flag'));b.type='button';b.onclick=function(){if(!busy){openMat(m);}};
var nm=el('span','n','');nm.appendChild(aIco(m.a.name));nm.appendChild(document.createTextNode(nmOf(m.a.name)));b.appendChild(nm);
b.appendChild(el('span','v',fmt(m.pv)));b.appendChild(el('span','s',dshort(m.a.end)+ ' 만기'));b.appendChild(el('span','c',d?'→ ' + matWhere(d):'고르기'));
b.setAttribute('aria-label',nmOf(m.a.name)+ ' 만기 ' + fmt(m.pv)+ '원, ' +(d?matWhere(d)+ '으로 정함':'어디로 갔는지 아직 안 정했어요')+ '. 누르면 정해요');
wrap.appendChild(b);
});
}
function openMat(m){
var name=m.a.name,old=matDone[name]?matDone[name].rows.map(function(r){return{l:r.l,amt:r.amt,to:r.to};}):null;
var mine=Math.round(selfPart(m.a,m.pv,m.date)),gain=matDone[name]?matDone[name].gain||0:null,due=RULES.due(m.a,m.date,m.a.end,null),rows=old||(mine>0&&mine<m.pv?[{l:'내 몫',amt:mine,to:''},{l:'부모님 몫',amt:m.pv - mine,to:''}]:[{l:'받은 돈',amt:m.pv,to:''}]);
var clean=function(st){if(!mvLive(st)){return{v:st.v,t:st.touched};}var own=0;st.mv.L.forEach(function(x){if(x.n===name){own +=x.a;}});return{v:st.mv.L.every(function(x){return x.n===name;})?st.mv.was:st.v - own,t:st.mv.wasT};};
var already=false,alTouched=false;
popOpen('mat','만기된 돈',function(body,btns){
var hd=el('div','matH');hd.appendChild(aIco(name));var ht=el('div','matT');ht.appendChild(el('b','',nmOf(name)));ht.appendChild(el('span','',dlong(m.a.end)+ ' · ' + fmt(m.pv)+ '원'));hd.appendChild(ht);body.appendChild(hd);
var box=el('div','matB'),note=el('div','matN'),chk=el('button','mi matC','');chk.type='button';chk.setAttribute('role','switch');
chk.appendChild(el('span','mt','적은 금액에 이미 포함'));var sw=el('span','sw');sw.setAttribute('aria-hidden','true');chk.appendChild(sw);
var paintN=function(){
var sum={},ord=[],tc=false;rows.forEach(function(r){var st=r.to&&r.to.charAt(0)!=='-'?stepOf(r.to):null;if(!st){return;}var c=clean(st);if(c.t){tc=true;}if(!has(sum,r.to)){sum[r.to]={from:c.v===null?(st.prev||0):c.v,add:0};ord.push(r.to);}sum[r.to].add +=r.amt||0;});
if(!alTouched){already=tc;}if(!tc){already=false;}
chk.classList.toggle('hide',!tc);chk.classList.toggle('on',already);chk.setAttribute('aria-checked',already?'true':'false');
if(gain===null&&document.activeElement!==gi){setVal(gi,guess()||null);}
note.textContent='';ord.forEach(function(t){var x=sum[t];note.appendChild(el('p','',nmOf(t)+ ' ' + fmt(x.from)+(already?'원 그대로':' → ' + fmt(x.from + x.add)+ '원')));});
};
chk.onclick=function(){alTouched=true;already=!already;buzz(6);paintN();};
var paintR=function(){
box.textContent='';
rows.forEach(function(r,j){
var w=el('div','matR'),lb=el('label','fl',r.l),inp=document.createElement('input'),sel=document.createElement('select');
inp.type='text';inp.inputMode='numeric';inp.className='fi';inp.autocomplete='off';inp.id='matA' + j;lb.htmlFor=inp.id;setVal(inp,r.amt);
inp.addEventListener('input',function(){var v=readVal(inp);r.amt=v;setVal(inp,v);try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(x){}paintN();popSay('');});
sel.className='fi';sel.id='matS' + j;sel.setAttribute('aria-label',r.l + '을 받은 곳');
var op=function(v,t){var o=document.createElement('option');o.value=v;o.textContent=t;sel.appendChild(o);};
op('','받은 곳');steps.forEach(function(x){if(x.g>0){op(x.a.name,nmOf(x.a.name));}});op('-','쓴 돈');if(mgM()&&!D.__cache){op('-new','+ 새 자산');}
sel.value=r.to;sel.addEventListener('change',function(){
if(sel.value==='-new'){popClose(true);matBack=true;openMg();if(mgOpen){mgFresh();mgPush('add');}else{matBack=false;}return;}
r.to=sel.value;paintN();popSay('');
});
w.appendChild(lb);w.appendChild(inp);w.appendChild(sel);box.appendChild(w);
});
if(rows.length<4){var ad=el('button','kb','나누기');ad.type='button';ad.id='matAdd';ad.onclick=function(){rows.push({l:'나눈 돈',amt:null,to:''});buzz(6);paintR();paintN();$('matA' +(rows.length - 1)).focus();};box.appendChild(ad);}
};
var guess=function(){return RULES.gainGuess(rows.reduce(function(t,r){return t +(r.amt||0);},0),m.pv,due);};
var gw=el('div','matR one'),gl=el('label','fl','이자·지원금'),gi=document.createElement('input');gl.htmlFor=gi.id='matG';gi.type='text';gi.inputMode='numeric';gi.className='fi';gi.autocomplete='off';gi.placeholder='없음';setVal(gi,gain||null);
gi.addEventListener('input',function(){gain=readVal(gi)||0;setVal(gi,gain||null);try{gi.setSelectionRange(gi.value.length,gi.value.length);}catch(x){}popSay('');});gw.appendChild(gl);gw.appendChild(gi);
paintR();paintN();body.appendChild(box);body.appendChild(gw);body.appendChild(chk);body.appendChild(note);
var row=el('div','pair');row.appendChild(popBtn('나중에','ghost',function(){popClose(true);if(stage==='review'){showReview();}}));
var ok=popBtn('옮기기','save',function(){
var use=rows.filter(function(r){return r.amt||r.to;}),bad=-1;rows.forEach(function(r,j){if(bad<0&&(r.amt||r.to)&&(!r.amt||!r.to)){bad=j;}});
if(!use.length){popSay('금액과 받은 곳이 필요해요','bad');return;}
if(bad>=0){popSay(rows[bad].amt?'받은 곳을 골라 주세요':'금액을 적어 주세요','bad');$((rows[bad].amt?'matS':'matA')+ bad).focus();return;}
var tot=use.reduce(function(a,r){return a + r.amt;},0);if(tot>=m.pv*5&&!ok.dataset.ok){ok.dataset.ok='1';ok.textContent='맞아요';popSay('지난번의 ' + Math.round(tot / m.pv)+ '배','warn');return;}
var got=gain===null?guess():gain;if(got>tot){popSay('이자·지원금이 받은 돈보다 많아요','bad');gi.focus();return;}
matUndo(name);
var out=use.map(function(r){
var st=r.to==='-'?null:stepOf(r.to),q={l:r.l,amt:r.amt,to:r.to,add:false};
if(st&&!already){q.add=true;mvAdd(st,name,r.amt);}
return q;
});
matDone[name]={rows:out,gain:got};edited=true;confirmArmed=false;earlyArmed=false;
if(!memoNow()){matMemo=memoClean(nmOf(name)+ ' 만기 → ' + matWhere(matDone[name]));cur.memoNew=matMemo;}
buzz(12);popClose(true);if(stage==='step'){showStep(at);}else{showReview();}
var nx=matLeft()[0];if(nx){openMat(nx);}
});
row.appendChild(ok);btns.appendChild(row);
});
}
function showReview(){
if(mode==='edit'&&stage==='step'){swapIn('B');}
stage='review';typing=false;homeArmed=false;viaList=false;stepIn=false;
var r=totals(),box=$('rows');box.textContent='';
var wrap=el('div','rv');
if(!cur.recorded){
var tl=el('div','rvT'),au=steps.filter(function(x){return autoV(x)!==null;});
var bs=steps.filter(function(x){return qtyCan(x)&&!x.touched;})[0]||null;
if(au.length||bs){
var ab=el('button','kb',au.length&&bs?'저절로 채우기':bs?'비트코인 시세로':'매달 넣는 돈 채우기');ab.type='button';ab.id='autoAll';if(au.length&&bs){ab.setAttribute('aria-label','매달 넣는 돈과 비트코인 시세로 채우기');}
ab.onclick=function(){
if(busy){return;}steps.forEach(fillAuto);buzz(8);if(!bs){showReview();return;}
ab.disabled=true;ab.textContent='시세 받는 중';btcPrice().then(function(ok){if(mode!=='edit'||steps.indexOf(bs)<0){return;}if(ok){qtyPut(bs);}if(stage==='review'){showReview();if(!ok){say(btc.err,'warn');}}});
};tl.appendChild(ab);
}
if(edited){var nb=el('button','tbk','초기화');nb.type='button';nb.id='draftNo';nb.onclick=function(){if(busy){return;}if(!nb.dataset.armed){nb.dataset.armed='1';nb.textContent='한 번 더';return;}var i0=optIndex(cur.date);edited=false;delete cur.memoNew;DRAFT.drop(cur.date);FLOW.drop(cur.date);steps=[];cur=null;buzz(8);say('');wantReview=true;openDate(i0,null);};tl.appendChild(nb);}
var ob=el('button','tbk','하나씩');ob.type='button';ob.id='toStep';ob.setAttribute('aria-label','하나씩 넘기며 넣기');ob.onclick=function(){if(busy){return;}prefSet('asset.inMode','step');buzz(6);stepIn=true;showStep(firstIdx());};tl.appendChild(ob);
wrap.appendChild(tl);
}
matRows(wrap);var some=steps.some(function(x){return x.seen||(x.touched&&!x.auto);});
steps.forEach(function(s,j){
var f=jumpOf(s),diff=(s.v===null||s.prev===null)?null:s.v - s.prev;
var mod=cur.recorded&&s.v!==s.saved&&!(s.saved===null&&s.opt&&s.v===null);
if(mod&&s.saved!==null&&s.v!==null){diff=s.v - s.saved;}
var b=el('button','rr' +(s.v===null?(s.opt?' skip':' empty'):f?' flag':mod?' chg mod':diff?' chg':''));
b.type='button';b.onclick=function(){ledPick(j);};
var nm=el('span','n',''),sd=soonDays(s.a);nm.appendChild(aIco(s.a.name));
if(sd>=0){var dt=el('span','soon');dt.setAttribute('aria-hidden','true');nm.appendChild(dt);}
nm.appendChild(document.createTextNode(nmOf(s.a.name)));b.appendChild(nm);
b.appendChild(el('span','v',s.v===null?(s.opt?'비워 둠':'비어 있어요'):fmt(s.v)));
var sub=s.v===null?'':f?f:mod?'이전 ' +(s.saved===null?'빈칸':fmt(s.saved)):'',quiet=!sub&&s.v!==null&&some&&untold(s);
b.appendChild(el('span','s',sub));
b.appendChild(el('span','c ' +(diff?cls(diff*s.g):''),diff===null||diff===0?'':sshort(diff)));
if(!cur.recorded&&!s.touched&&!diff&&s.v!==null){b.classList.add('asis');if(quiet){b.classList.add('idl');}}
b.setAttribute('aria-label',s.a.name +(sd>=0?(sd===0?', 오늘 끝나요':', ' + sd + '일 뒤 끝나요'):'')+ ' ' +(s.v===null?(s.opt?'비워 둠':'비어 있음'):fmt(s.v)+ '원')+(mod?', 이전 ' +(s.saved===null?'빈칸':fmt(s.saved)+ '원')+ '에서 바꿈':diff?', 지난번보다 ' + signed(diff):'')+(f?', ' + f:quiet?', 안 고침':'')+ '. 누르면 고쳐요');
wrap.appendChild(b);
});
var mt=memoNow(),mb=el('button','rr memo' +(memoChanged()?' chg mod':''));mb.type='button';mb.id='memoRow';mb.onclick=openMemo;
mb.appendChild(el('span','n','메모'));mb.appendChild(el('span','v' +(mt?'':' ph'),mt||'+'));
mb.setAttribute('aria-label',mt?'메모 ' + mt + '. 누르면 고쳐요':'메모 없음. 누르면 한 줄 남겨요');
wrap.appendChild(mb);
box.appendChild(wrap);fitNames(box);
var btns=$('btns');btns.textContent='';
var row=el('div','pair nav');
row.appendChild(icoBack(goPrev,'홈화면으로'));
row.appendChild(navBtn('','save','save',onSave));
btns.appendChild(row);
ledReview();paintReview();
syncGuard();fitList();preRead();
}
function untold(s){return!cur.recorded&&s.v!==null&&s.sheet===null&&s.v===s.prev&&!s.touched&&!s.seen&&s.same<2;}
function paintReview(){
if(stage!=='review'){return;}
var r=totals();paintBal(r);
var b=$('save');
b.textContent=saveLabel();ledSave(b);b.disabled=busy;$('prevBtn').disabled=busy||!canHome();
b.classList.toggle('warn',(confirmArmed||earlyArmed)&&!busy);
b.classList.toggle('dim',!busy&&r.missing>0);
}
function repaint(){if(stage==='step'){paintStep();}else if(stage==='review'){paintReview();}}
function onSave(){
if(busy||!cur||!steps.length||qtyHold()){return;}
if(D.paused){say(PAUSED,'warn');return;}
var r=totals();
if(r.missing){
var j=0;steps.some(function(s,k){if(s.v===null&&!s.opt){j=k;return true;}return false;});
if(stage==='review'){viaList=true;}showStep(j);
say('비어 있는 자산 ' + r.missing + '개','warn');return;
}
var settled=!!cur.old||cur.fixed===true||(cur.fixed===undefined&&cur.recorded);
if(cur.recorded&&settled&&!steps.some(function(s){return s.v!==s.saved;})&&!memoChanged()){if(FLOW.held(cur.date)){FLOW.free(cur.date);edited=false;DRAFT.drop(cur.date);showHome(cur.date);say('넣은 돈을 고쳤어요');return;}say('바꾼 값이 없어요','warn');return;}
if(askMore()){return;}
if(offArmed){stash();return;}
if(!guards()&&oldD(SAVE_MS)){refresh();}
if(D.__cache&&!flushPend()){return;}
if(D.__cache&&whenFresh({kind:'save',snap:saveSnap()})){say(SAVE_WAIT);return;}
if(D.__cache){
if(Q.can()){stash();return;}
say('서버 값을 못 받았어요','bad');retryBtn();return;
}
var ahead=settled?0:daysBetween(D.today,cur.date);
var early=ahead>3,why=[];
if(cur.over){why.push(cur.over.map(dshort).join(', ')+ ' 건너뜀');}
r.flags=r.flags.filter(function(f){return f.s.okV===undefined||f.s.okV!==f.s.v;});
if(!cur.recorded&&!sameOk){var un=steps.filter(untold).length;if(un&&steps.some(function(x){return x.touched&&!x.auto;})){why.push('안 고친 것 ' + un + '개');}}
matLeft().forEach(function(m){why.push(nmOf(m.a.name)+ ' 만기 돈 빠짐');});
if(!cur.recorded&&!sameOk&&!r.changed&&!steps.some(function(x){return x.touched;})){why.push('지난번과 같음');}
if(r.flags.length){why.push('크게 바뀜: ' + r.flags.map(function(f){return f.s.a.name;}).join(', '));}
if((early||why.length)&&!confirmArmed&&!earlyArmed){
if(r.flags.length){confirmArmed=true;}else{earlyArmed=true;}
repaint();
say(why.join(' · '),'warn');return;
}
var vals={};
steps.forEach(function(s){vals[s.a.name]=rawV(s);});
var entry={date:cur.date,values:vals};
if(memoChanged()){entry.memo=cur.memoNew;}
entry.seen=seenOf(baseOf(cur),vals);
matFlow();var fw=FLOW.part(cur.date),was=FLOW.before(cur.date);if(fw){entry.notes=fw;}
var send=function(){
busy=true;confirmArmed=false;earlyArmed=false;repaint();say('');
call({action:'save',entry:entry}).then(function(res){
busy=false;
if(res.ok){offArmed=false;if(!res.data||res.data.noted!==false){FLOW.sent(fw,entry.date);}else{FLOW.free(entry.date);}saved(res.data,was);buzz(15);return;}
if(res.code==='changed'){sheetMoved(res);return;}
if(res.error==='network'){checkSaved(entry,res,send);return;}
buzz([20,60,20]);repaint();handleFail(res,send);
});
};
withLogin(send);
}
function seenOf(base,vals){var o={};Object.keys(vals).forEach(function(n){if(has(base,n)){o[n]=base[n];}});return o;}
function changedText(res){
var l=(Array.isArray(res.info)?res.info:[]).map(function(x){return nmOf(String(x.name))+(typeof x.now==='number'?' ' + fmt(x.now):' 빈칸');});
return '시트에서 바뀌었어요' +(l.length?': ' + l.slice(0,3).join(', ')+(l.length>3?' 외':''):'');
}
function sheetMoved(res){
busy=true;repaint();buzz([20,60,20]);
call({action:'load'}).then(function(r2){busy=false;if(r2.ok){applyData(r2.data);}else{repaint();}say(changedText(res)+ '. 한 번 보고 저장해 주세요','warn');});
}
var netFails=0;
function savedIn(data,e){
if(!data||!Array.isArray(data.options)){return false;}
var o=data.options.filter(function(x){return x&&x.date===e.date;})[0];if(!o||!o.recorded){return false;}
var names=data.assets.concat(Array.isArray(data.past)?data.past:[]).map(function(a){return a.name;}),v=valsOf(o);
if(!Object.keys(e.values).every(function(n){var k=names.indexOf(n);return e.values[n]===null||(k>=0&&num(v[k])===e.values[n]);})){return false;}
return typeof e.memo!=='string'||memoClean(e.memo)===memoClean(data.memos&&has(data.memos,e.date)?data.memos[e.date]:'');
}
function checkSaved(entry,was,again){
busy=true;repaint();say('저장됐는지 확인하는 중');
call({action:'load'}).then(function(res){
busy=false;
if(!res.ok){
if(res.error!=='network'){buzz([20,60,20]);repaint();handleFail(res,again);return;}
buzz([20,60,20]);
if(Q.can()){offArmed=true;repaint();say(was.late||res.late?'서버 답이 없어요':'인터넷이 안 돼요','warn');return;}
repaint();say(failText(was.late?was:res)+(DRAFT.can()?' 넣던 값은 폰에 남아 있어요':''),'bad');return;
}
takeSess(res);var d=res.data,wasRec=!!(cur&&cur.recorded);
if(savedIn(d,entry)){FLOW.free(entry.date);
var o=d.options.filter(function(x){return x.date===entry.date;})[0];setD(d);var t=recSum(valsOf(o),o.date);
saved({date:o.date,values:o.values,pvals:o.pvals,total:t.tot,net:t.net,chg:o.prevNet===null||o.prevNet===undefined?null:t.net - o.prevNet,mismatch:[],overwrote:wasRec,fixed:o.fixed,read:d,noUndo:true});
buzz(15);return;
}
netFails++;buzz([20,60,20]);
if(cur&&curKey(D,cur.date)===curKey(d,cur.date)&&swapUnder(d)){if(netFails>1&&Q.can()){offArmed=true;}repaint();say('저장되지 않았어요. 다시 눌러 주세요','warn');return;}
applyData(d);say('시트 값이 바뀌었어요. 한 번 보고 저장해 주세요','warn');
});
}
function baseOf(o){var b={},cv=valsOf(o);allA().forEach(function(a,k){b[a.name]=num(cv[k]);});return b;}
function stash(){
if(!Q.can()){offArmed=false;repaint();say('로그인이 유지될 때만 폰에 맡길 수 있어요','bad');return;}
var vals={};steps.forEach(function(s){vals[s.a.name]=rawV(s);});matFlow();FLOW.wait(cur.date);
var e={date:cur.date,values:vals,base:baseOf(cur),recorded:!!cur.recorded,at:Date.now()};
if(memoChanged()){e.memo=cur.memoNew;}
busy=true;repaint();
Q.add(e).then(function(n){
busy=false;offArmed=false;edited=false;DRAFT.drop(e.date);qtyKeep();repaint();buzz(12);
say('폰에 맡겼어요');
},function(err){
busy=false;repaint();
say(err&&err.message==='full'?'맡긴 기록이 5개라 더 맡길 수 없어요. 인터넷이 되면 먼저 올려 주세요':Q.count()?'먼저 맡긴 기록을 읽지 못해 더 맡기지 못했어요. 넣던 값은 그대로 있어요':'이 폰에 맡기지 못했어요. 이 브라우저가 기기 저장을 막았을 수 있어요','bad');
});
}
var qOpen=false,qList=[],qBusy=false,qClrArmed=false,qState={};
function qConflict(e){
var i=-1;D.options.forEach(function(o,k){if(o.date===e.date){i=k;}});
if(i<0){return '시트에 이 날짜 줄이 없어요';}
var o=D.options[i],now=baseOf(o),names=allA().map(function(a){return a.name;}),ch=[];
Object.keys(e.values).forEach(function(n){if(names.indexOf(n)<0&&ch.indexOf(n)<0){ch.push(n);}});
names.forEach(function(n){if((has(e.base,n)?e.base[n]:null)!==now[n]){ch.push(n);}});
if(!!o.recorded!==!!e.recorded&&!ch.length){ch.push('저장 여부');}
return ch.length?'그사이 시트가 바뀌었어요: ' + ch.slice(0,3).join(', ')+(ch.length>3?' 외':''):'';
}
function qCheck(){
if(!Q.count()){return;}
if(!authReady()){return;}
Q.list().then(function(l){
if(!l.length){Q.none();say('맡긴 기록이 이 폰에 남아 있지 않아요. 다시 넣어 주세요','warn');return;}
if(!D||lockMode){return;}
var had=l.length;l=l.filter(function(e){if(!savedIn(D,e)){return true;}Q.drop(e.date);FLOW.free(e.date);return false;});
if(l.length<had){say('맡긴 기록 ' +(had - l.length)+ '개는 이미 저장돼 있어요');}if(!l.length){return;}
qList=l;qState={};l.forEach(function(e){var w=qConflict(e);if(w){qState[e.date]={bad:true,text:w};}});openQ();
},function(){say('맡긴 기록을 못 읽었어요. 앱을 다시 열어 주세요','bad');});
}
window.addEventListener('online',function(){if(offArmed){offArmed=false;repaint();say('인터넷이 다시 돼요');}if(Q.count()&&D&&!lockMode&&!qOpen&&mode!=='load'){qCheck();}});
function qSay(t,kind){var m=$('qMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function openQ(){
if(qOpen){qPaint();return;}
qOpen=true;qBusy=false;qClrArmed=false;qSay('');guardLater();
closeMenu();qPaint();
unshut('qBox');$('app').setAttribute('aria-hidden','true');
setTimeout(function(){var b=$('qBtns').querySelector('.save')||$('qBtns').firstChild;if(b){b.focus();}},30);
}
function closeQ(){if(!qOpen){return;}qOpen=false;guardLater();shut('qBox');$('app').removeAttribute('aria-hidden');$('dateBtn').focus();}
function qWhat(e){
var o=D&&D.options?D.options.filter(function(x){return x.date===e.date;})[0]:null,p=o?prevOf(o):null;
if(!p){return '';}
var pv=valsOf(p),ch=[],same=0;
allA().forEach(function(a,k){
if(!has(e.values,a.name)||e.values[a.name]===null){return;}
var b=num(pv[k]);
if(b!==null&&e.values[a.name]!==b){ch.push(a.name + ' ' + signed(e.values[a.name]- b));}else{same++;}
});
if(!ch.length){return '지난번과 같은 값';}
return ch.slice(0,2).join(', ')+(ch.length>2?' 외 ' +(ch.length - 2)+ '개':'')+(same?' · 그대로 ' + same + '개':'');
}
function qPaint(){
var conf=qList.filter(function(e){return qState[e.date]&&qState[e.date].bad;}).length;
$('qP').textContent=conf?'덮어쓰지 않은 기록이 ' + conf + '개 있어요. 어떻게 할지 골라 주세요.':'맡겨 둔 기록 ' + qList.length + '개를 올릴까요?';
var ul=$('qL');ul.textContent='';
qList.forEach(function(e){
var li=el('li','qI'),st=qState[e.date]||{};
var n=Object.keys(e.values).filter(function(k){return e.values[k]!==null;}).length;
li.appendChild(el('span','qD',dlabel(e.date)));
li.appendChild(el('span','qS' +(st.bad?' bad':''),st.text||(qWhat(e)||('자산 ' + n + '개'))+(typeof e.memo==='string'?(e.memo?' · 메모 ‘' + e.memo + '’':' · 메모 지움'):'')+ ' · ' +(e.recorded?'덮어쓰기':'새로 저장')));
if(st.bad){
var row=el('div','qR');
var again=el('button','ghost','앱에서 다시 넣기');again.type='button';again.onclick=function(){qRedo(e);};
var drop=el('button','ghost','맡긴 값 버리기');drop.type='button';drop.onclick=function(){qDrop(e,drop);};
row.appendChild(again);row.appendChild(drop);li.appendChild(row);
}
ul.appendChild(li);
});
var bx=$('qBtns');bx.textContent='';
var pend=qList.filter(function(e){return!(qState[e.date]&&qState[e.date].bad);}).length;
var later=el('button','ghost','나중에');later.type='button';later.onclick=closeQ;
var clr=el('button','ghost danger',qClrArmed?'한 번 더 누르면 지워요':'모두 지우기');clr.type='button';
clr.onclick=function(){if(!qClrArmed){qClrArmed=true;qPaint();return;}Q.wipe();qList.forEach(function(x){FLOW.drop(x.date);});qList=[];closeQ();say('맡긴 기록을 이 폰에서 지웠어요');};
var up=el('button','save',qBusy?'올리는 중':'올리기');up.type='button';up.disabled=qBusy||!pend;up.onclick=qUpload;
var r=el('div','pair three');r.appendChild(later);r.appendChild(clr);r.appendChild(up);bx.appendChild(r);
later.disabled=qBusy;clr.disabled=qBusy;
}
function qUpload(){
if(qBusy){return;}
qBusy=true;qClrArmed=false;qSay('');qPaint();
var todo=qList.filter(function(e){return!(qState[e.date]&&qState[e.date].bad);}),done=0;
var next=function(){
var e=todo.shift();
if(!e){
qBusy=false;
qList=qList.filter(function(x){return qState[x.date]&&qState[x.date].bad;});
if(!qList.length){closeQ();init(D);buzz(15);say('맡겨 둔 기록 ' + done + '개를 올렸어요');return;}
qPaint();if(done){qSay(done + '개는 올렸어요');}return;
}
if(savedIn(D,e)){done++;FLOW.free(e.date);Q.drop(e.date).then(next);return;}
var why=qConflict(e);
if(why){qState[e.date]={bad:true,text:why};next();return;}
var en={date:e.date,values:e.values,seen:seenOf(e.base,e.values)};if(typeof e.memo==='string'){en.memo=memoClean(e.memo);}if(has(D,'wrote')&&e.at){en.wrote=new Date(e.at + 9*3600000).toISOString().slice(0,10);} var fw=FLOW.part(e.date);if(fw){en.notes=fw;}
call({action:'save',entry:en}).then(function(res){
if(res.ok){
done++;if(!res.data||res.data.noted!==false){FLOW.sent(fw,e.date);}else{FLOW.free(e.date);}
var f=res.data&&res.data.read;if(f&&Array.isArray(f.options)&&Array.isArray(f.assets)){setD(f);}
Q.drop(e.date).then(next);return;
}
if(res.code==='changed'){qState[e.date]={bad:true,text:changedText(res)};next();return;}
qBusy=false;qList=qList.filter(function(x){return x===e||todo.indexOf(x)>=0||(qState[x.date]&&qState[x.date].bad);});
if(AUTH_ERR.test(res.error)){closeQ();handleFail(res,function(){qCheck();});return;}
qPaint();qSay(res.error==='network'?'아직 인터넷이 안 돼요. 맡긴 기록은 그대로 있어요':failText(res),'bad');
});
};
next();
}
function qRedo(e){
var i=-1;D.options.forEach(function(o,k){if(o.date===e.date){i=k;}});
if(i<0){qSay('시트에 그 날짜 줄이 없어서 열 수 없어요','bad');return;}
var carry={};allA().forEach(function(a){if(has(e.values,a.name)){carry[a.name]=e.values[a.name];}});
closeQ();openDate(i,carry);if(typeof e.memo==='string'){cur.memoNew=memoClean(e.memo);}
say('맡긴 값이에요. 시트 값과 비교해 주세요','warn');
}
function qDrop(e,btn){
if(!btn.dataset.armed){btn.dataset.armed='1';btn.textContent='한 번 더 누르면 버려요';return;}
FLOW.drop(e.date);Q.drop(e.date).then(function(){qList=qList.filter(function(x){return x!==e;});delete qState[e.date];if(!qList.length){closeQ();say('맡긴 값을 버렸어요');return;}qPaint();});
}
document.addEventListener('keydown',function(e){if(qOpen&&!qBusy&&e.key==='Escape'){closeQ();}});
var lastSave=null;
function saved(r,was){
qtyKeep();busy=false;confirmArmed=false;earlyArmed=false;edited=false;typing=false;mode='done';stage='done';
var fresh=r&&r.read&&Array.isArray(r.read.options)&&Array.isArray(r.read.assets)?r.read:null;
lastSave={date:r.date,fresh:!!fresh};netFails=0;DRAFT.drop(r.date);
if(Q.count()){Q.drop(r.date);}
if(fresh){setD(fresh);}
else{trendBase=null;trendWait=null;pendingPts=[];rebuildTrend();setTimeout(function(){getTrend();},300);}
var ok=!(r.mismatch&&r.mismatch.length);
setTitle(ok?(r.overwrote?'덮어써서 저장했어요':'저장했어요'):'확인이 필요해요',false);
$('dday').textContent=ok?dlabel(r.date):'다르게 들어간 자산: ' + r.mismatch.join(', ');$('dday').className=ok?'dday':'dday edit';
var date=r.date;
doneBody(date,valsOf(r),fresh?(typeof r.chg==='number'?r.chg:null):undefined);
var pt2=cur&&cur.date===r.date?(cur.prevTotal!==undefined?cur.prevTotal:(!cur.recorded&&D.last?D.last.total:null)):null;
showBal(r.net,r.total,r.chg,(pt2===null||pt2===undefined)?null:r.total - pt2);
var row3=el('div','pair three');
var undo=navBtn('되돌리기','ghost','undoBtn',null);
var back=icoBack(doneBack,'이 날짜 다시 고치기');
var again=navBtn('홈화면','save','againBtn',doneHome);
row3.className='pair three nav';row3.appendChild(back);if(!r.noUndo){row3.appendChild(undo);}else{row3.className='pair nav';}row3.appendChild(again);
$('btns').textContent='';$('btns').appendChild(row3);
var when=r.fixed===false?dshort(r.date)+ '에 반영돼요':'';
say(ok?when:'시트를 열어 확인해 주세요',ok?'':'bad');
var ref={respRow:r.respRow,stamp:r.stamp};
var doUndo=function(){
undo.disabled=true;back.disabled=true;undo.textContent='되돌리는 중';
call({action:'undo',ref:ref}).then(function(res){
if(res.ok){lastSave=null;wantDate=date;init(res.data);if(was){FLOW.back(date,was);}say('방금 저장을 되돌렸어요');return;}
undo.disabled=false;back.disabled=false;undo.textContent='다시 되돌리기';
handleFail(res,doUndo);
});
};
undo.onclick=function(){withLogin(doUndo);};
syncGuard();fitList();haSaved(r);
}
function doneBody(date,rv,chg){
var box=$('rows');box.textContent='';
var wrap=el('div','dn');
var mm=chg!==undefined?memoOf(date):'';
if(mode==='done'&&!(D.last&&D.last.date>date)){wrap.appendChild(towerBox(date,rv));}var ss=mode==='done'&&typeof chg==='number'?sumStrip(date,chg):null;if(ss){wrap.appendChild(ss);}
if(mm){var dsp=el('div','dsp');dsp.id='dsp';dsp.appendChild(el('span','spT',mm));wrap.appendChild(dsp);}
var list=el('div','dnl'),before=recList().filter(function(o){return o.date<date;}).pop()||null;
ordSort(allA().map(function(a,k){return{a:a,k:k};}),function(x){return x.a.name;}).forEach(function(x){
var a=x.a,k=x.k;
if(!active(a,date)||rv[k]===null||rv[k]===undefined){return;}
var row=el('button','row rowB'),dn=el('span','n','');row.type='button';dn.appendChild(aIco(a.name));dn.appendChild(el('span','nt',nmOf(a.name)));row.appendChild(dn);
var pb=before?num(before.vals[k]):null,df=pb===null?null:rv[k]- pb,vb=el('span','v','');vb.appendChild(el('span','va',hF(rv[k])));
if(df){vb.appendChild(el('span','vd ' + cls(df),hSH(df)));}
else if(df===0&&!(mode==='home'&&homeNow().live)){var run=sameRun(k,rv[k],date)+ 1;}
row.appendChild(vb);row.setAttribute('aria-label',nmOf(a.name)+ ' ' + hF(rv[k])+(mode==='home'?vU():'원')+(df?', 지난번보다 ' + hS(df):df===0&&run===undefined?'':df===0?', ' +(run>=3?run + '번째 같은 금액':'지난번과 같아요'):'')+ '. 누르면 이 자산 그래프');
row.dataset.a=a.name;row.onclick=function(){if(swiped()){return;}openCharts('trend',a.name);};
list.appendChild(row);
});
wrap.appendChild(list);
wantAt=date;
box.appendChild(wrap);
}
function doneBack(){
if(!lastSave){doneHome();return;}
wantDate=lastSave.date;wantReview=true;
if(lastSave.fresh){say('');init(D);return;}
loading('불러오는 중');say('');load();
}
function doneHome(){
var f=lastSave&&lastSave.fresh;lastSave=null;say('');
if(f){init(D);return;}
load();
}
var dsOpen=false,dsYear='';
function dsBase(){var h=mode==='home'?homeList()[homeK]:null;return h?h.date:cur?cur.date:'';}
function dsYears(){var ys=[];D.options.forEach(function(o){var y=o.date.slice(0,4);if(ys.indexOf(y)<0){ys.push(y);}});return ys;}
function dsTag(o){var g=daysBetween(D.today,o.date);return o.recorded?'':g>0?'D-' + g:g===0?'오늘':'빠짐';}
function missed(){return D&&D.options?D.options.filter(function(o){return!o.recorded&&o.date<D.today;}):[];}
function paintYears(focusIt){
var ys=dsYears(),box=$('dateYears');box.textContent='';
box.classList.toggle('hide',ys.length<2);
$('dateList').setAttribute('role',ys.length<2?'group':'tabpanel');
ys.forEach(function(y,j){
var b=el('button','',y);b.type='button';b.setAttribute('role','tab');b.setAttribute('aria-controls','dateList');b.dataset.y=y;
var on=y===dsYear;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;
b.onclick=function(){dsYear=y;paintYears(true);paintDates();};
b.onkeydown=function(e){
var to=e.key==='ArrowRight'?j + 1:e.key==='ArrowLeft'?j - 1:e.key==='Home'?0:e.key==='End'?ys.length - 1:-2;
if(to===-2){return;}e.preventDefault();to=Math.max(0,Math.min(ys.length - 1,to));dsYear=ys[to];paintYears(true);paintDates();
};
box.appendChild(b);
});
if(focusIt){var f=box.querySelector('[aria-selected="true"]');if(f){f.focus();}}
}
function paintDates(){
var list=$('dateList');list.textContent='';
list.setAttribute('aria-label',dsYear + '년 기록 날짜');
D.options.forEach(function(o,i){
if(o.date.slice(0,4)!==dsYear){return;}
var p=parts(o.date),now=o.date===dsBase(),t=dsTag(o);
var late=!o.recorded&&o.date<D.today;
var b=el('button','dc' +(o.recorded?' done':late?' todo miss':' todo')+(now?' on':''));b.type='button';
b.appendChild(el('span','d1',p.m + '월 ' + p.d + '일'));
if(t){b.appendChild(el('span','tag' +(o.recorded?' done':late?' miss':''),t));}
b.setAttribute('aria-label',p.y + '년 ' + dlabel(o.date)+ ', ' +(t||'저장함')+(now?', 지금 보는 날짜':''));
if(now){b.setAttribute('aria-current','date');}
b.onclick=function(){pickDate(i);};
list.appendChild(b);
});
}
function openDates(){
if(!D||!D.options||!D.options.length||busy||dsOpen){return;}
dsOpen=true;
var ys=dsYears();
dsYear=dsBase()?dsBase().slice(0,4):ys[ys.length - 1];
if(ys.indexOf(dsYear)<0){dsYear=ys[ys.length - 1];}
paintYears(false);paintDates();
$('datesMsg').className='msg';$('datesMsg').textContent=edited?'저장 안 한 날을 고르면 넣던 값도 옮겨요':'';
unshut('dates');$('app').setAttribute('aria-hidden','true');
guardLater();
var list=$('dateList'),on=list.querySelector('.on')||list.firstChild;if(on){on.focus();}
}
function hideDates(){if(!dsOpen){return;}dsOpen=false;guardLater();shut('dates');$('app').removeAttribute('aria-hidden');}
function closeDates(then){hideDates();if(then){then();}}
function touchedMap(){var o={};steps.forEach(function(s){if(s.touched){o[s.a.name]=rawV(s);}});return o;}
function pickDate(i){
if(mode==='home'){var hd=D.options[i];closeDates(function(){if(hd.recorded){showHome(hd.date);}else{openDate(i,null);}$('dateBtn').focus();});return;}
var carry=edited&&!D.options[i].recorded?touchedMap():null;
closeDates(function(){if(cur&&D.options[i].date===cur.date){$('dateBtn').focus();return;}if(carry&&cur){var od=cur.date,om=cur.memoNew;edited=false;cur=null;DRAFT.drop(od);FLOW.drop(od,true);openDate(i,carry);if(typeof om==='string'){cur.memoNew=om;if(stage==='review'){showReview();}}$('dateBtn').focus();return;}openDate(i,null);$('dateBtn').focus();});
}
$('dateBtn').onclick=openDates;
$('datesClose').onclick=function(){closeDates(function(){$('dateBtn').focus();});};
$('dates').addEventListener('click',function(e){if(e.target===$('dates')){closeDates(null);}});
document.addEventListener('keydown',function(e){if(dsOpen&&e.key==='Escape'){e.preventDefault();closeDates(function(){$('dateBtn').focus();});}});
document.addEventListener('keydown',function(e){
if(lockMode||menuOpen||chartsOpen||mgOpen||dsOpen||popKind||qOpen||stale||mode!=='edit'||busy){return;}
var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT')){return;}
if(e.ctrlKey||e.metaKey||e.altKey){return;}
if(stage==='step'){
if(/^[0-9]$/.test(e.key)){e.preventDefault();kpDigit(e.key);return;}
if(e.key==='.'&&steps[at]&&steps[at].qm){e.preventDefault();kpMan();return;}
if(e.key==='Backspace'){e.preventDefault();kpDel();return;}
if(e.key==='Enter'&&!(t&&t.tagName==='BUTTON'&&t!==document.body)){e.preventDefault();goNext();return;}
}
if((stage==='step'||stage==='review')&&(e.key==='ArrowRight'||e.key==='ArrowLeft')){
e.preventDefault();if(e.key==='ArrowRight'){if(stage==='step'){goNext();}}else{goPrev();}
}
});
var SVGNS='http://www.w3.org/2000/svg';
var YMD=/^\d{4}-\d{2}-\d{2}$/;
var trend=null,trendWait=null,view='trend',selAt=-1,chartsOpen=false;
var range=/^(1|3|all)$/.test(pref('asset.range','all'))?pref('asset.range','all'):'all';
var mixBy=(function(v){return v==='asset'||v==='card'?v:'cat';})(pref('asset.mixBy','cat'));
function cardOn(){return view==='mix'&&mixBy==='card'&&place==='see';}
var tipOn=false,selA=-1,shownT=null,curA=false;
function sv(tag,attrs,parent){var e=document.createElementNS(SVGNS,tag);for(var k in attrs){if(Object.prototype.hasOwnProperty.call(attrs,k)){e.setAttribute(k,String(attrs[k]));}}if(parent){parent.appendChild(e);}return e;}
function short(v){
if(v===null||v===undefined||!isFinite(v)){return '-';}
var s=v<0?'−':'',a=Math.abs(v);if(hid()){return DASH_S;}
if(a>=1e8){return s +(Math.round(a / 1e7)/ 10).toLocaleString('ko-KR')+ '억';}
if(a>=1e4){return s + Math.round(a / 1e4).toLocaleString('ko-KR')+ '만';}
return s + Math.round(a).toLocaleString('ko-KR');
}
function sshort(v){return(v>0&&!hid()?'+':'')+ short(v);}
function shares(vals,tot,full){full=full||100;
if(!(tot>0)){return vals.map(function(){return 0;});}
var raw=vals.map(function(v){return v / tot*full;}),out=raw.map(Math.floor);
var left=full - out.reduce(function(a,b){return a + b;},0);
raw.map(function(r,k){return{k:k,r:r - Math.floor(r)};}).sort(function(a,b){return b.r - a.r;}).slice(0,left).forEach(function(o){out[o.k]+=1;});
return out;
}
function dlong(s){var p=parts(s);return(p.y%100)+ '년 ' + p.m + '월 ' + p.d + '일';}
function ms(s){var p=parts(s);return Date.UTC(p.y,p.m - 1,p.d);}
function niceTicks(lo,hi,want){
if(hi<=lo){hi=lo + 1;}
var raw=(hi - lo)/ want,mag=Math.pow(10,Math.floor(Math.log(raw)/ Math.LN10)),step=mag;
[1,2,2.5,5,10].some(function(m){step=m*mag;return step>=raw;});
var out=[],a=Math.floor(lo / step)*step;
for(var v=a;v<=hi + step*0.001;v +=step){out.push(Math.round(v));}
if(out[out.length - 1]<hi){out.push(out[out.length - 1]+ step);}
return out;
}
function scale(lo,hi,want){if(!usd()){return scale0(lo,hi,want);}var q=scale0(lo / FX.r,hi / FX.r,want);return{ticks:q.ticks.map(function(v){return v*FX.r;}),a:q.a*FX.r,b:q.b*FX.r};}
function scale0(lo,hi,want){
if(hi<=lo){hi=lo + 1;}
var span=hi - lo,a=lo<0?lo - span*0.06:lo,b=hi + span*0.06;
var t=niceTicks(lo,hi,want).filter(function(v){return v>=a - 0.5&&v<=b + 0.5;});
return{ticks:t.length?t:[lo,hi],a:a,b:b};
}
function cleanTrend(d){
if(!d||!Array.isArray(d.dates)||!d.dates.length||d.dates.length>1000){return null;}
var n=d.dates.length;
if(!d.dates.every(function(x){return typeof x==='string'&&YMD.test(x);})){return null;}
var nums=function(a){return Array.isArray(a)&&a.length===n&&a.every(function(x){return x===null||(typeof x==='number'&&isFinite(x));});};
if(!nums(d.total)||!nums(d.net)||!nums(d.parent)||!nums(d.month)){return null;}
var cats=Array.isArray(d.cats)?d.cats.filter(function(c){return c&&typeof c.name==='string'&&c.name.length<=80&&nums(c.values);}).slice(0,12):[];
if(cats.length>8){
var rest={name:'그 밖',values:d.dates.map(function(_,i){return cats.slice(7).reduce(function(s,c){return s +(c.values[i]||0);},0);})};
cats=cats.slice(0,7).concat([rest]);
}
return{dates:d.dates.slice(),t:d.dates.map(ms),total:d.total.slice(),net:d.net.slice(),parent:d.parent.slice(),month:d.month.slice(),cats:cats.map(function(c){return{name:c.name,values:c.values.slice()};})};
}
var trendBase=null,pendingPts=[],trendErr='';
function cleanPending(list){
if(!Array.isArray(list)){return[];}
return list.filter(function(p){return p&&typeof p.date==='string'&&YMD.test(p.date)&&num(p.total)!==null&&num(p.net)!==null;}).slice(-3).map(function(p){
var cats={};
if(p.cats&&typeof p.cats==='object'&&!Array.isArray(p.cats)){
Object.keys(p.cats).slice(0,40).forEach(function(n){if(n.length<=80&&num(p.cats[n])!==null){cats[n]=p.cats[n];}});
}
return{date:p.date,total:p.total,net:p.net,parent:num(p.parent)!==null?p.parent:p.total - p.net,month:num(p.month),cats:cats};
});
}
function mergeTrend(base,pend){
if(!base){return null;}
var T={dates:base.dates.slice(),t:base.t.slice(),total:base.total.slice(),net:base.net.slice(),parent:base.parent.slice(),month:base.month.slice(),
cats:base.cats.map(function(c){return{name:c.name,values:c.values.slice()};}),est:base.dates.map(function(){return false;})};
var lastD=T.dates[T.dates.length - 1],known={};
T.cats.forEach(function(c){known[c.name]=true;});
(pend||[]).forEach(function(p){
if(p.date<=lastD){return;}
T.dates.push(p.date);T.t.push(ms(p.date));T.total.push(p.total);T.net.push(p.net);T.parent.push(p.parent);T.month.push(p.month);T.est.push(true);
var rest=0,hasRest=false;
Object.keys(p.cats).forEach(function(n){if(!known[n]){rest +=p.cats[n];hasRest=true;}});
T.cats.forEach(function(c){c.values.push(has(p.cats,c.name)?p.cats[c.name]:(c.name==='그 밖'&&hasRest?rest:null));});
lastD=p.date;
});
return T;
}
function rebuildTrend(){
trend=mergeTrend(trendBase,pendingPts);
if(chartsOpen&&trend){draw();}
}
function setTrend(data){
pendingPts=cleanPending(data&&data.pending);
if(has(data,'trend')){
var t=data.trend?cleanTrend(data.trend):null;
trendBase=t;
trendErr=t?'':(data.trend?'그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.':String(data.trendErr||'').slice(0,200));
}
rebuildTrend();
}
function getTrend(){
if(trendBase){return Promise.resolve({ok:true});}
if(trendWait){return trendWait;}
if(!authReady()){return Promise.resolve({ok:false,error:'no_token'});}
trendWait=call({action:'trend'}).then(function(res){
trendWait=null;
if(!res.ok){return res;}
var t=cleanTrend(res.data);
if(!t){return{ok:false,error:'sheet',message:'그래프 숫자 모양이 이상해요. 차트데이터 시트를 확인해 주세요.'};}
trendBase=t;trendErr='';rebuildTrend();return{ok:true};
});
return trendWait;
}
function tangents(pts){
var n=pts.length;
var dx=[],m=[],t=[],i;
for(i=0;i<n - 1;i++){dx[i]=pts[i + 1][0]- pts[i][0];m[i]=dx[i]?(pts[i + 1][1]- pts[i][1])/ dx[i]:0;}
t[0]=m[0];t[n - 1]=m[n - 2];
for(i=1;i<n - 1;i++){t[i]=m[i - 1]*m[i]<=0?0:(m[i - 1]+ m[i])/ 2;}
for(i=0;i<n - 1;i++){
if(m[i]===0){t[i]=0;t[i + 1]=0;continue;}
var a2=t[i]/ m[i],b2=t[i + 1]/ m[i],q=a2*a2 + b2*b2;
if(q>9){var tau=3 / Math.sqrt(q);t[i]=tau*a2*m[i];t[i + 1]=tau*b2*m[i];}
}
return{dx:dx,t:t};
}
function smooth(pts){
var n=pts.length,f1=function(v){return v.toFixed(1);};
if(!n){return '';}
var d='M' + f1(pts[0][0])+ ',' + f1(pts[0][1]);
if(n===1){return d;}
var g=tangents(pts),dx=g.dx,t=g.t,i;
for(i=0;i<n - 1;i++){
if(!dx[i]){d +='L' + f1(pts[i + 1][0])+ ',' + f1(pts[i + 1][1]);continue;}
var h3=dx[i]/ 3;
d +='C' + f1(pts[i][0]+ h3)+ ',' + f1(pts[i][1]+ t[i]*h3)+ ' ' + f1(pts[i + 1][0]- h3)+ ',' + f1(pts[i + 1][1]- t[i + 1]*h3)+ ' ' + f1(pts[i + 1][0])+ ',' + f1(pts[i + 1][1]);
}
return d;
}
function estPaths(idx,x,y,vals,T0){
var solid=[],dash=[],lastFix=-1,T1=T0||trend;
idx.forEach(function(k,j){if(!T1.est[k]){solid.push([x(k),y(vals[k])]);lastFix=j;}});
idx.forEach(function(k){
if(!T1.est[k]){return;}
if(!dash.length&&lastFix>=0){dash.push([x(idx[lastFix]),y(vals[idx[lastFix]])]);}
dash.push([x(k),y(vals[k])]);
});
return{solid:smooth(solid),dash:dash.length>1?smooth(dash):''};
}
function estTag(k,T){return(T||trend).est[k]?' (예정)':'';}
function inRange(idx,T){
if(range==='all'||idx.length<3){return idx;}
var cut=T.t[idx[idx.length - 1]]- Number(range)*365.25*86400000 - 15*86400000;
var out=idx.filter(function(k){return T.t[k]>=cut;});
return out.length>=2?out:idx;
}
function tw(t,px){var w=0;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);w +=(c>=0xAC00&&c<=0xD7A3)?px*0.93:c===32||c===160?px*0.3:px*0.6;}return w;}
function drawTip(svg,f,x,y,l1,l2){
if(!tipOn){return;}
var w=Math.ceil(Math.max(tw(l1,12),tw(l2,15))+ 22),h=44,gap=18;
var tx=Math.min(Math.max(x - w / 2,2),f.W - w - 2),ty=y - gap - h;
if(ty<0){ty=Math.min(y + gap,f.H - h - 2);}
if(svg.classList){svg.classList.add('tipping');}
var g=sv('g',{'class':'tip','aria-hidden':'true'},svg);
sv('rect',{x:tx.toFixed(1),y:ty.toFixed(1),width:w,height:h,rx:10,'class':'tipB'},g);
sv('text',{x:(tx + 11).toFixed(1),y:(ty + 17).toFixed(1),'class':'tipL'},g).textContent=l1;
sv('text',{x:(tx + 11).toFixed(1),y:(ty + 35).toFixed(1),'class':'tipV'},g).textContent=l2;
}
function tipFade(){var t=$('plot').querySelector('.tip'),v=$('plot').querySelector('svg');if(t&&t.classList){t.classList.add('out');}if(v&&v.classList){v.classList.remove('tipping');}tipOn=false;}
function plotNote(t){var p=$('plot');p.textContent='';p.appendChild(el('p','note',t));emptyGo(t||'');$('mix').hidden=true;$('keys').textContent='';$('stepBox').classList.add('hide');}
var chartFrom=null,animNext=false,entering=false,wantAt='',jumpAt='';
function openCharts(v,asset){
if(!D||chartsOpen||stale){return;}
if(typeof v==='string'){view=v;selAt=-1;}
futOff();futReset();oneA=typeof asset==='string'?asset:'';cmpD='';cmpPre='';cmpTo='';place='see';seeView='trend';selA=-1;jumpAt=wantAt;edArmed=false;
chartFrom=document.activeElement||null;
chartsOpen=true;animNext=true;
unshut('charts');$('app').setAttribute('aria-hidden','true');
guardLater();
$('chartClose').focus();
if(trend){draw();return;}
setHero('','불러오는 중','');plotNote('');
getTrend().then(function(res){
if(!chartsOpen){return;}
if(res.ok){draw();return;}
if(AUTH_ERR.test(res.error)){closeCharts();handleFail(res,openCharts);return;}
setHero('','','');plotNote(res.error==='unknown_action'?'서버를 새 버전으로 올리면 그래프가 보여요.':failText(res));
});
}
function closeCharts(){
closeGoal();if(popKind){popClose(true);}
if(!chartsOpen){return;}
chartsOpen=false;guardLater();
shut('charts');$('app').removeAttribute('aria-hidden');
if(hideStale){hideStale=false;if(mode==='home'){showHome(homeK);chartFrom=null;}else if(mode==='done'){doneHome();chartFrom=null;}}
var back=chartFrom;chartFrom=null;
if(back&&back.isConnected!==false&&typeof back.focus==='function'&&back!==document.body){try{back.focus();return;}catch(x){}}
$('chartBtn').focus();
}
var MON=30.4375;
function dayN(T,i,j){return daysBetween(T.dates[i],T.dates[j]);}
function perMonth(d,days){return days>=27?d / days*MON:null;}
function monLike(n){return n>=27&&n<=32;}
function monReal(T,i){return i>0&&T.net[i]!==null&&T.net[i - 1]!==null?T.net[i]- T.net[i - 1]:T.month[i];}
function monBar(T,i){return i>0&&monLike(dayN(T,i - 1,i))?monReal(T,i):T.month[i];}
function monSub(T,i){if(i<1){return '';}var n=dayN(T,i - 1,i);return monLike(n)||T.month[i]===null?'':n + '일 동안 · 한 달로 치면 ' + vSH(T.month[i]);}
function setHero(label,value,sub){
var hv=$('hV'),was=hv.textContent;$('hL').textContent=label;
if(chartsOpen&&entering){rollText(hv,value,620,true);}
else if(was!==value){if(chartsOpen&&was&&!tipOn&&!futSlide){rollText(hv,value,320);}else{stopRoll(hv);hv.textContent=value;}}
var em=0;String(value).split('').forEach(function(c){em +=/[0-9–$]/.test(c)?0.64:/[+−]/.test(c)?0.62:0.3;});hv.style.removeProperty('font-size');
var fw=hv.clientWidth,f0=parseFloat(getComputedStyle(hv).fontSize)||0;if(fw&&em&&f0*em>fw){hv.style.setProperty('font-size',Math.max(20,Math.floor(fw / em))+ 'px');}
var s=$('hS');s.textContent='';(Array.isArray(sub)?sub:[sub]).forEach(function(x){if(x){var q=el('span','');String(x).split(' · ').forEach(function(t,j){q.appendChild(el('i','',(j?'· ':'')+ t));});s.appendChild(q);}});}
function key(kind,cls,text){var k=el('span','key');var m=el('i','mk ' + kind + ' ' + cls);m.setAttribute('aria-hidden','true');k.appendChild(m);k.appendChild(document.createTextNode(text));return k;}
function selGet(){return curA?selA:selAt;}
function selSet(k){if(curA){selA=k;}else{selAt=k;}}
function pick(list){
if(!list.length){return -1;}
var s0=selGet();
if(s0<0||list.indexOf(s0)<0){var best=list[list.length - 1];if(s0>=0){list.forEach(function(i){if(Math.abs(i - s0)<Math.abs(best - s0)){best=i;}});}selSet(best);}
return selGet();
}
var MONTH_L=52;
function frame(){var p=$('plot');var W=Math.max(240,Math.floor(p.clientWidth)),H=Math.max(110,Math.floor(p.clientHeight));return{W:W,H:H,l:MONTH_L,r:12,t:22,b:24,lab:2};}
function gridY(svg,f,ticks,y){
var g=sv('g',{'class':'grid'},svg);
ticks.forEach(function(v){var yy=Math.round(y(v))+ 0.5;sv('line',{x1:f.l,x2:f.W - f.r,y1:yy,y2:yy,'class':v===0?'zero':''},g);});
}
function labelsY(svg,f,ticks,y){
var g=sv('g',{'class':'grid'},svg);
ticks.forEach(function(v){var tx=sv('text',{x:f.l - 8,y:Math.round(y(v))+ 4,'text-anchor':'end','class':'tick'},g);tx.textContent=vAx(v);});
}
function yearLabels(svg,f,pts){
var g=sv('g',{'class':'grid'},svg),keep=[],nextX=1e9;
for(var j=pts.length - 1;j>=0;j--){if(nextX - pts[j].x>=46){keep.push(pts[j]);nextX=pts[j].x;}}
keep.reverse().forEach(function(p){var tx=sv('text',{x:Math.min(Math.max(p.x,f.l),f.W - f.r - 28),y:f.H - 6,'class':'tick xt'},g);tx.textContent=String(p.yy);});
}
function yearTicks(svg,f,xs,dates){
var pts=[],lastY=null;
dates.forEach(function(d,i){var y=parts(d).y;if(y===lastY){return;}lastY=y;pts.push({x:xs(i),yy:y});});
yearLabels(svg,f,pts);
}
function svgBox(f,label){
var svg=sv('svg',{viewBox:'0 0 ' + f.W + ' ' + f.H,width:f.W,height:f.H,role:'img','aria-label':label,'class':entering?'enter':'still'});
var p=$('plot');p.textContent='';p.appendChild(svg);return svg;
}
function table(caption,head,rows){
var t=$('tbl');t.textContent='';
t.appendChild(el('caption','',caption));
var tr=el('tr');head.forEach(function(h){tr.appendChild(el('th','',h));});t.appendChild(tr);
rows.forEach(function(r){var row=el('tr');r.forEach(function(c){row.appendChild(el('td','',c));});t.appendChild(row);});
}
function dot(svg,x,y,cls){var g=sv('g',{'class':'sel'},svg);sv('circle',{cx:x,cy:y,r:9,'class':cls.indexOf('tot')>=0?'glow gt':'glow gn'},g);sv('circle',{cx:x,cy:y,r:6,'class':'ring'},g);sv('circle',{cx:x,cy:y,r:4,'class':cls},g);}
function cross(svg,f,x){sv('line',{x1:x,x2:x,y1:f.t - 6,y2:f.H - f.b,'class':'cross'},svg);}
function gradient(svg){
var g=sv('linearGradient',{id:'gw',x1:0,y1:0,x2:0,y2:1},sv('defs',{},svg));
sv('stop',{offset:0,'class':'gs0'},g);sv('stop',{offset:1,'class':'gs1'},g);
}
function sameAs(T,idx){
var n=idx.length;if(n<2){return null;}
var pts=idx.map(function(k){return[T.t[k],T.net[k]];}),v=pts[n - 1][1],g=tangents(pts);
for(var i=n - 2;i>=0;i--){
var a=pts[i][1],b=pts[i + 1][1];
if(i<n - 2&&(a - v)*(b - v)<0){
var lo=0,hi=1,h=g.dx[i];
for(var q=0;q<40;q++){
var m=(lo + hi)/ 2,m2=m*m,m3=m2*m;
var y=(2*m3 - 3*m2 + 1)*a +(m3 - 2*m2 + m)*h*g.t[i]+(3*m2 - 2*m3)*b +(m3 - m2)*h*g.t[i + 1];
if((y - v)*(a - v)>0){lo=m;}else{hi=m;}
}
return{v:v,t:pts[i][0]+ lo*h,exact:false,none:''};
}
if(a===v){return{v:v,t:pts[i][0],exact:true,none:''};}
}
return{v:v,t:null,exact:false,none:pts[0][1]<v?'top':'low'};
}
function sameText(s){
if(s.none){return s.none==='top'?'지금이 최고':'지금이 최저';}
return dlong(new Date(Math.round(s.t / 86400000)*86400000).toISOString().slice(0,10))+(s.exact?'':'쯤')+ '과 같음';
}
function drawSame(svg,f,s,text,x0,x1,yy,mark,lines){
var g=sv('g',{'class':'sameG'},svg),w=Math.ceil(tw(text,12))+ 4,boxes=[];
[].forEach.call(svg.querySelectorAll('text'),function(n){try{var b=n.getBBox();boxes.push([b.x,b.y,b.x + b.width,b.y + b.height]);}catch(e){}});
var want=mark===null?x0 + 6:Math.min(Math.max(mark - w / 2,x0 + 2),x1 - w),best=null;
for(var up=1;up>=0;up--){
var ty=up?yy - 7:yy + 16,y1=ty - 12,y2=ty + 4;
if(y1<0||y2>f.H - f.b){continue;}
for(var tx=x0 + 2;tx<=x1 - w;tx +=6){
var c=Math.abs(tx - want)*0.05 +(up?0:1);
boxes.forEach(function(b){if(b[0]<tx + w + 4&&b[2]>tx - 4&&b[1]<y2 + 3&&b[3]>y1 - 3){c +=400;}});
lines.forEach(function(p){if(p[0]>tx - 3&&p[0]<tx + w + 3&&p[1]>y1 - 2&&p[1]<y2 + 2){c +=4;}});
if(!best||c<best.c){best={c:c,x:tx,y:ty};}
}
}
if(mark!==null){sv('circle',{cx:mark.toFixed(1),cy:yy,r:4.5,'class':'sameP'},g);}
if(best){sv('text',{x:best.x.toFixed(1),y:best.y.toFixed(1),'class':'sameT halo'},g).textContent=text;}
}
function peakOf(T){var p=[];T.net.forEach(function(v,k){if(v!==null&&!T.est[k]){p.push(k);}});return p.length<2?-1:p.reduce(function(m,k){return T.net[k]>=T.net[m]?k:m;},p[0]);}
function monthLabels(svg,f,pts){
var ms0=[];pts.forEach(function(q){var n=q.y*12 + q.m;if(!ms0.length||ms0[ms0.length - 1].n!==n){ms0.push({x:q.x,y:q.y,m:q.m,n:n});}});
var last=ms0[ms0.length - 1],keep=ms0;
[1,2,3,4,6,12,24,36,60].some(function(st){keep=ms0.filter(function(q){return(last.n - q.n)%st===0;});return keep.every(function(q,j){return!j||q.x - keep[j - 1].x>=60;});});
var g=sv('g',{'class':'grid'},svg),was=0;
keep.forEach(function(q){
var x=Math.min(q.x,f.W - 13);sv('text',{x:x.toFixed(1),y:f.H - 19,'text-anchor':'middle','class':'tick mo'},g).textContent=q.m + '월';
if(q.y!==was){was=q.y;sv('text',{x:x.toFixed(1),y:f.H - 5,'text-anchor':'middle','class':'tick yr'},g).textContent=(q.y%100)+ '년';}
});
}
function along(pts){
var out=[];pts.forEach(function(p,j){if(!j){out.push(p);return;}var a=pts[j - 1],n=Math.max(1,Math.ceil(Math.max(Math.abs(p[0]- a[0]),Math.abs(p[1]- a[1]))/ 4));for(var q=1;q<=n;q++){out.push([a[0]+(p[0]- a[0])*q / n,a[1]+(p[1]- a[1])*q / n]);}});
return out;
}
function yearAgo(i,vals,T0){
var T1=T0||trend,goal=T1.t[i]- 365*86400000,best=-1;
T1.t.forEach(function(t,k){if(k<i&&vals[k]!==null&&Math.abs(t - goal)<=45*86400000&&(best<0||Math.abs(t - goal)<Math.abs(T1.t[best]- goal))){best=k;}});
return best;
}
function goalNow(){var g=D?num(D.goal):null;return g!==null&&g>=10000?g:null;}
function planNow(){var p=D?num(D.plan):null;return p!==null&&p>=10000?p:null;}
var goalOpen=false,goalBusy=false,goalBack=null,goalClrArmed=false;
function goalSay(t,kind){var m=$('goalMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function openGoal(){
if(!D||goalOpen){return;}
goalOpen=true;guardLater();goalBusy=false;goalClrArmed=false;goalBack=document.activeElement||null;
var gl=goalNow();
$('goalIn').value=gl===null?'':String(Math.round(gl / 10000));
$('planF').classList.toggle('hide',!has(D,'plan'));$('planIn').value=planNow()===null?'':String(Math.round(planNow()/ 10000));$('planIn').placeholder=trend&&futLast()>=0?String(futMon0()/ 1e4):'';
$('goalClr').classList.toggle('hide',gl===null);$('goalClr').textContent='지우기';
leftBack('goal',$('goalBox'));goalHint();goalSay('');
unshut('goalBox');$('charts').setAttribute('aria-hidden','true');
setTimeout(function(){try{$('goalIn').focus();}catch(x){}},30);
}
function closeGoal(){
if(!goalOpen){return;}
goalOpen=false;guardLater();shut('goalBox');$('charts').removeAttribute('aria-hidden');
var to=goalBack;goalBack=null;if(to&&to.focus&&to.offsetParent!==null){try{to.focus();}catch(x){}}else{$('plot').focus();}
}
function goalVal(id){
var t=String($(id||'goalIn').value||'').replace(/[,\s]/g,'');
if(!/^\d{1,9}$/.test(t)){return null;}
var v=+t;return v>=1?v*10000:null;
}
function goalHint(){
var v=goalVal(),eta=v!==null&&v!==null?futEta(v,has(D,'plan')?goalVal('planIn'):null):'';
$('goalHint').textContent=v===null?'만 원 단위로 적어요. 3억이면 30000':eta;
}
function goalSend(v){
if(goalBusy){return;}
if(whenFresh({kind:'goal',fn:function(){if(goalOpen){goalSend(v);}else{goalBusy=false;}}})){goalSay('새 값 받는 중');return;}
goalBusy=true;goalSay(v===null?'지우는 중':'정하는 중');
var run=function(){
var body={action:'goal',goal:v};if(has(D,'plan')){body.plan=v===null?null:goalVal('planIn');}
call(body).then(function(res){
goalBusy=false;
if(!res.ok){
if(AUTH_ERR.test(res.error)){closeGoal();handleFail(res,function(){openGoal();});return;}
goalSay(res.error==='unknown_action'?'서버를 새 버전으로 올리면 목표를 정할 수 있어요.':failText(res),'bad');buzz([20,60,20]);return;
}
D.goal=res.data&&res.data.goal!==undefined?res.data.goal:v;if(res.data&&has(res.data,'plan')){D.plan=res.data.plan;}remember(D);if(pendFresh){pendFresh.goal=D.goal;pendFresh.plan=D.plan;}
buzz(12);closeGoal();animNext=false;draw();
});
};
if(!withLogin(run)){goalBusy=false;goalSay('');}
}
['goalIn','planIn'].forEach(function(id){
$(id).addEventListener('input',function(){goalHint();goalSay('');});
$(id).addEventListener('keydown',function(e){if(e.key==='Enter'){e.preventDefault();$('goalOk').click();}});
});
$('goalOk').onclick=function(){var v=goalVal();if(v===null){goalSay('숫자로 적어 주세요','bad');return;}if(String($('planIn').value).trim()&&goalVal('planIn')===null){goalSay('매달 모을 돈도 숫자로 적어 주세요','bad');return;}goalSend(v);};
$('goalClr').onclick=function(){
if(!goalClrArmed){goalClrArmed=true;$('goalClr').textContent='한 번 더 누르면 지워요';return;}
goalSend(null);
};
function leaveGoal(){leftKeep('goal',$('goalBox'));closeGoal();}
$('goalNo').onclick=leaveGoal;
document.addEventListener('keydown',function(e){if(goalOpen&&e.key==='Escape'){e.stopPropagation();leaveGoal();}},true);
var oneA='',cmpD='',axT1=0;
function oneTrend(name){
var k=-1;allA().forEach(function(a,j){if(a.name===name&&k<0){k=j;}});if(k<0){return null;}
var ops=recOps();if(!ops.length){return null;}
var v=ops.map(function(o){return num(valsOf(o)[k]);});
return{dates:ops.map(function(o){return o.date;}),t:ops.map(function(o){return ms(o.date);}),est:ops.map(function(o){return o.fixed===false;}),net:v,total:v,parent:v};
}
function oneRoi(name,i0,i1){
var k=-1,a=null;allA().forEach(function(x,j){if(x.name===name&&k<0){k=j;a=x;}});if(!a||kindOf(a).all){return null;}
var told=isWild(a)||a.monthly>0||(a.mons||[]).some(function(m){return m[1]>0;})||Object.keys(FL).some(function(d){return has(FL[d],name);});if(!told){return null;}
var ops=recOps(),L=[];for(var j=i0 + 1;j<=i1;j++){var p=num(valsOf(ops[j - 1])[k]),v=num(valsOf(ops[j])[k]);if(p===null&&v===null){continue;}if(!L.length&&!(p>0)&&v===null){continue;}L.push({p:p,v:v,f:flowOf(a,p,v,ops[j - 1].date,ops[j].date)});}
return RULES.roi(L);
}
function roiText(r){return(r.pct>0?'+':r.pct<0?'−':'')+ Math.abs(Math.round(r.pct*10)/ 10).toLocaleString('ko-KR')+ '%';}
function recOps(){return(D&&Array.isArray(D.options)?D.options:[]).filter(function(o){return o.recorded;});}
function paintHead(){
var b=$('whatK'),on=view==='trend',t=on&&oneA?nmOf(oneA):view==='mix'&&mixAll?'총합':'순자산';
var w=$('whatT');w.textContent=t;w.style.removeProperty('font-size');for(var z=20;z>=13&&w.scrollWidth>w.clientWidth + 1;z--){w.style.setProperty('font-size',z + 'px');}b.disabled=!on;b.setAttribute('aria-label',on?t + ', 누르면 다른 자산':t);
}
function openWhat(){
popOpen('what','자산 고르기',function(body){
var ul=el('div','whL'),ops=recOps(),add=function(name,text,v){
var b=el('button','mi whI','');b.type='button';b.setAttribute('aria-pressed',oneA===name?'true':'false');
if(name){b.appendChild(aIco(name));}b.appendChild(el('span','mt',text));b.appendChild(el('span','whV',v));
b.onclick=function(){popClose(true);if(oneA!==name){if(place==='cmp'){cmpTo=(shownT||trend).dates[selGet()]||'';}else{cmpD='';}oneA=name;selA=-1;selAt=-1;animNext=true;buzz(8);draw();}var w=$('whatK');if(w){w.focus();}};ul.appendChild(b);
};
var ln=-1;trend.net.forEach(function(v,k){if(v!==null){ln=k;}});
add('','순자산',ln>=0?vH(trend.net[ln]):'');
ordSort(allA().map(function(a,k){return{a:a,k:k};}),function(x){return x.a.name;}).forEach(function(x){
var vs=ops.map(function(o){return num(valsOf(o)[x.k]);}).filter(function(v){return v!==null;});if(!vs.length||!x.a.name){return;}
add(x.a.name,nmOf(x.a.name),vH(vs[vs.length - 1]));
});
body.appendChild(ul);
});
}
var cmpAct='b',cmpFrom=0,cmpPre='',cmpTo='';
var place='see',seeView='trend';
function goPlace(w){
if(w===place){return;}
buzz(8);tipOn=false;animNext=true;
if(w==='cmp'){
var T=shownT||trend,d=T.dates[selGet()],far=shown.length&&selGet()!==(tlOn()?futLast():shown[shown.length - 1]);
seeView=view;place='cmp';cmpD='';cmpTo='';if(view!=='trend'){oneA='';}
if(far&&d){var L=[];T.dates.forEach(function(x,k){if(trend.dates.indexOf(x)>=0&&(T.net?T.net[k]!==null:true)){L.push(x);}});var q=L.indexOf(d);if(q>0){cmpD=L[q - 1];cmpTo=d;cmpPre='';}}
view='trend';
}else{place='see';cmpD='';cmpTo='';selAt=-1;selA=-1;view=seeView;}
draw();
}
function prePref(){var v=pref('asset.cmpPre','prev');return /^(prev|6|12|year|all)$/.test(v)?v:'prev';}
function cmpReady(T,all){
var a=T.dates.indexOf(cmpD),b=cmpTo?T.dates.indexOf(cmpTo):selGet();
if(a>=0&&b>=0&&a!==b&&all.indexOf(a)>=0&&all.indexOf(b)>=0){if(cmpTo){cmpTo='';cmpSet(a,b,cmpPre);}return;}
cmpTo='';var p=cmpPre||prePref(),k=cmpBase(T,all,p);if(k<0){p='all';k=all[0];}cmpSet(k,all[all.length - 1],p);
}
function cmpList(){var T=shownT||trend,o=[];T.net.forEach(function(v,k){if(v!==null&&T.total[k]!==null){o.push(k);}});return o;}
function cmpOpen(a,b,pre){cmpSet(a,b,pre);draw();}
function cmpSet(a,b,pre){
var T=shownT||trend,L=cmpList(),lo=Math.min(a,b),hi=Math.max(a,b),pos=L.indexOf(lo),span=T.t[hi]- T.t[lo];
var f=L[Math.max(0,Math.min(pos - 1,L.length - 6))];cmpFrom=Math.min(T.t[f],T.t[lo]- span*0.15);
cmpD=T.dates[a];selSet(b);cmpAct=a<b?'a':'b';cmpPre=pre||'';tipOn=false;animNext=false;
}
function cmpBase(T,L,pre){
var last=L[L.length - 1];if(L.length<2){return -1;}if(pre==='all'){return L[0];}if(pre==='prev'){return L[L.length - 2];}if(typeof pre==='string'&&pre!=='year'){pre=Number(pre);}
if(pre==='year'){var y0=yearFrom(yearOf(T.dates[last])),r=-1;L.forEach(function(k){if(k!==last&&T.dates[k]<=y0){r=k;}});return r;}
var goal=T.t[last]- pre*MON*86400000,best=-1;L.forEach(function(k){if(k!==last&&(best<0||Math.abs(T.t[k]- goal)<Math.abs(T.t[best]- goal))){best=k;}});
return Math.abs(T.t[best]- goal)<=45*86400000?best:-1;
}
function cmpMove(k){
var T=shownT||trend,a=T.dates.indexOf(cmpD),b=selGet(),me=cmpAct==='a'?a:b,ot=cmpAct==='a'?b:a;
if(k<0||k===me||k===ot){return false;}if(cmpAct==='a'){cmpD=T.dates[k];}else{selSet(k);}cmpPre='';return true;
}
function cmpNear(clientX){var T=shownT||trend,a=T.dates.indexOf(cmpD),b=selGet(),k=nearestAt(clientX),pa=shown.indexOf(a),pb=shown.indexOf(b),pk=shown.indexOf(k);if(pa!==pb&&pk>=0){cmpAct=Math.abs(pk - pa)<Math.abs(pk - pb)||(Math.abs(pk - pa)===Math.abs(pk - pb)&&cmpAct==='a')?'a':'b';}return k;}
function cmpRow(){
var on=place==='cmp'&&!!cmpD,box=$('cmpP');$('rng').classList.toggle('hide',place==='cmp'||cardOn()||$('charts').getAttribute('data-one')==='flat');box.classList.toggle('hide',!on);if(!on){return;}
var T=shownT||trend,L=cmpList();box.textContent='';
[['prev','지난번'],['6','6달'],['12','1년'],['year','올해'],['all','처음']].forEach(function(o){
var base=cmpBase(T,L,o[0]),b=el('button','',o[1]);b.type='button';b.disabled=base<0;b.dataset.p=o[0];
b.setAttribute('aria-pressed',cmpPre===o[0]?'true':'false');b.setAttribute('aria-label',(o[0]==='all'?'처음 기록':o[0]==='year'?'지난해 마지막 기록':o[0]==='prev'?'바로 앞 기록':o[1]+ ' 전')+ '과 지금 비교');
b.onclick=function(){buzz(8);prefSet('asset.cmpPre',o[0]);cmpOpen(base,L[L.length - 1],o[0]);var n=box.querySelector('[data-p="' + o[0]+ '"]');if(n){n.focus();}};box.appendChild(b);
});
}
function cmpHead(T,lo,hi,c){
var p=$('hL');p.textContent='';
[lo,hi].forEach(function(k,j){
var who=k===c?'a':'b',b=el('button','cmpDt',dlong(T.dates[k]));b.type='button';b.setAttribute('aria-pressed',cmpAct===who?'true':'false');b.setAttribute('aria-label',dlong(T.dates[k])+ ', ' +(j?'뒤':'앞')+ ' 날짜 옮기기');
b.onclick=function(){cmpAct=who;buzz(6);draw();var q=$('hL').querySelectorAll('button')[j];if(q){q.focus();}};
if(j){p.appendChild(el('span','cmpAr','→'));}p.appendChild(b);
});
}
function splitSum(T,lo,hi){
var r={dep:0,shr:0,mkt:0,by:Object.create(null)},p=lo;
for(var k=lo + 1;k<=hi;k++){
if(T.net[k]===null){continue;}var q=split(T.dates[k],T.net[k]- T.net[p]);if(!q){return null;}
r.dep +=q.dep;r.shr +=q.shr;r.mkt +=q.mkt;p=k;splitA(T.dates[k]).forEach(function(x){partAdd(r.by,x);});
}
return r;
}
function partAdd(by,x){var o=by[x.a.name]||(by[x.a.name]={a:x.a,chg:0,dep:0,shr:0,mkt:0});o.chg +=x.chg;o.dep +=x.dep;o.shr +=x.shr;o.mkt +=x.mkt;}
function partRows(q){return[{k:'sp',name:'넣은 돈',d:q.dep}].concat(q.shr?[{k:'sp',name:'몫 바뀜',d:q.shr}]:[],[{k:'sp',name:'시세·이자',d:q.mkt}]);}
function mineDiff(a,b){
var av=valsOf(a),bv=valsOf(b);return allA().map(function(x,k){return{k:'as',name:x.name,d:Math.round(selfPart(x,num(bv[k])||0,b.date)- selfPart(x,num(av[k])||0,a.date))};}).filter(function(q){return q.d;}).sort(function(u,v){return Math.abs(v.d)- Math.abs(u.d);});
}
function compareHero(T,c,i,one){
var lo=Math.min(c,i),hi=Math.max(c,i),d=T.net[hi]- T.net[lo],list=$('mix');list.textContent='';list.classList.toggle('enter',entering);
var pc=T.net[lo]>0?Math.round(d / T.net[lo]*1000)/ 10:null;
setHero(dnear(T.dates[lo])+ ' → ' + dnear(T.dates[hi]),d===0?'±0':vS(d),[(pc===null?'':pc>=300?(Math.round(T.net[hi]/ T.net[lo]*10)/ 10).toLocaleString('ko-KR')+ '배':(pc>0?'+':pc<0?'−':'')+ Math.abs(pc).toLocaleString('ko-KR')+ '%')]);
cmpHead(T,lo,hi,c);if(one){peakRows(T,one,hi);return;}
var rows=[],sp=splitSum(T,lo,hi),a=optAt(T.dates[lo]),b=optAt(T.dates[hi]);
if(sp){rows=partRows(sp);}
var df=a&&b?mineDiff(a,b):[],n=window.innerHeight<600?1:window.innerHeight<=700?2:3;
if(df.length>n + 1&&n>1&&window.innerHeight<780){n--;}
if(df.length>n + 1){rows=rows.concat(df.slice(0,n),[{k:'sp more',name:'나머지 ' +(df.length - n)+ '개',d:df.slice(n).reduce(function(t,q){return t + q.d;},0)}]);}else{rows=rows.concat(df);}
if(rows.length){barRows(list,rows);}else{list.appendChild(el('li','cap more','자산별 기록 없음'));}
if(df.length){moreBtn(list,dlong(T.dates[lo])+ '부터 ' + dlong(T.dates[hi])+ '까지 자산마다 보기',function(){openParts(dshort(T.dates[lo])+ ' → ' + dshort(T.dates[hi]),sp?Object.keys(sp.by).map(function(q){return sp.by[q];}):df.map(function(q){return{a:assetNamed(q.name),chg:q.d};}));});}
peakRows(T,one,hi);
}
function moreBtn(list,label,go){
var li=el('li','allB'),b=el('button','','');b.type='button';b.id='partsBtn';b.setAttribute('aria-label',label);b.onclick=go;li.appendChild(b);list.insertBefore(li,list.firstChild);
}
function peakRows(T,one,hi){
var list=$('mix'),all=[];T.net.forEach(function(v,k){if(v!==null&&!T.est[k]){all.push(k);}});if(all.length<2){return;}
var mx=peakOf(T),mn=all.reduce(function(b,k){return T.net[k]<T.net[b]?k:b;},all[0]);
var ds=function(k){var p=parts(T.dates[k]);return(p.y%100)+ '년 ' + p.m + '월';},o=optAt(T.dates[hi]),tot=o?recSum(valsOf(o),o.date).tot:0;
var add=function(n,m,v,c){var li=el('li','np two st');li.appendChild(el('span','nm',n));li.lastChild.appendChild(el('span','stD',m));li.appendChild(el('span','am' +(c?' ' + c:''),v));list.appendChild(li);};
var dx=T.net[hi]- T.net[mx];if(dx){add('최고점보다',ds(mx),vSH(dx),cls(dx));var pd=el('i','mk pkD');pd.setAttribute('aria-hidden','true');list.lastChild.firstChild.insertBefore(pd,list.lastChild.firstChild.firstChild);}
if(one){var q0=T.dates.indexOf(cmpD),q1=selGet(),rr=oneRoi(oneA,Math.min(q0,q1),Math.max(q0,q1));if(rr){add('수익','',(rr.gain?vSH(rr.gain)+ ' ':'')+ roiText(rr),cls(rr.gain));}}
var sm=hi===all[all.length - 1]?sameAs(T,all):null;if(sm&&!sm.none){add('지금과 같던 때','',sameText(sm).replace('과 같음',''));}
if(!one){return;}
var dn=T.net[hi]- T.net[mn];if(dn){add('최저점보다',ds(mn),vSH(dn),cls(dn));}if(tot>0){add('비중','',(Math.round(T.net[hi]/ tot*1000)/ 10).toLocaleString('ko-KR')+ '%');}
}
function memoLine(T,idx,i,one){
var list=$('mix');list.textContent='';list.hidden=one||!idx.some(function(k){return memoOf(T.dates[k]);});if(list.hidden){return;}
var memo=memoOf(T.dates[i]),li=el('li','np memo'),m=el('i','mk' +(memo?' memo':''));m.setAttribute('aria-hidden','true');li.appendChild(m);li.appendChild(el('span','nm',memo||'\u00a0'));if(memo){li.setAttribute('aria-label','메모: ' + memo);}else{li.setAttribute('aria-hidden','true');}list.appendChild(li);
}
function myDays(){try{var a=JSON.parse(pref('asset.days','[]'));return Array.isArray(a)?a.filter(function(x){return x&&typeof x.n==='string'&&YMD.test(x.d);}).map(function(x){return{n:memoClean(x.n).slice(0,10),d:x.d};}).filter(function(x){return x.n;}).slice(0,5):[];}catch(x){return[];}}
function dayLines(t0,t1){
var ext=Math.min(120*86400000,Math.max((t1 - t0)*0.25,45*86400000)),out=[];
myDays().forEach(function(x){out.push({t:ms(x.d),n:x.n});});
(D&&Array.isArray(D.assets)?D.assets:[]).forEach(function(a){if(a.end&&YMD.test(a.end)&&ms(a.end)>t1&&(!oneA||a.name===oneA)){out.push({t:ms(a.end),n:nmOf(a.name).replace(/ \(종료\)$/,'')+ ' 만기'});}});
return out.filter(function(e){return e.t>t0&&e.t<=t1 + ext;}).sort(function(a,b){return a.t - b.t;}).slice(0,8);
}
function evNames(svg,f,evs,xt){
var boxes=[];[].forEach.call(svg.querySelectorAll('text, .sel'),function(n){try{var b=n.getBBox();boxes.push([b.x,b.y,b.x + b.width,b.y + b.height]);}catch(e){}});
evs.filter(function(e){return e.t>=Date.now()- 86400000||evs.length===1;}).slice(0,1).forEach(function(e){
var w=tw(e.n,12)+ 4,ex=xt(e.t),done=false;
[true,false].forEach(function(strict){
for(var yy=f.H - f.b - 14;yy>f.t + 8&&!done;yy -=8){
[[ex - 4 - w,'end',ex - 4],[ex + 4,'start',ex + 4]].forEach(function(c){
if(done||c[0]<f.l||c[0]+ w>f.W - 2){return;}
var q=[c[0]- 2,yy - 11,c[0]+ w + 2,yy + 4];
if(boxes.some(function(b){return b[0]<q[2]&&b[2]>q[0]&&b[1]<q[3]+ 3&&b[3]>q[1]- 3;})||(strict&&evs.some(function(o){var ox=xt(o.t);return o!==e&&ox>q[0]&&ox<q[2];}))){return;}
sv('text',{x:c[2].toFixed(1),y:yy,'text-anchor':c[1],'class':'evT halo'},svg).textContent=e.n;boxes.push(q);done=true;
});
}
});
});
if(evs.length){svg.setAttribute('aria-label',svg.getAttribute('aria-label')+ '. 표시한 날: ' + evs.map(function(e){return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0,10));}).join(', '));}
}
function drawTrend(){
var one=!!oneA,T=one?oneTrend(oneA):trend,idx=[];
if(!T){oneA='';curA=false;one=false;T=trend;}
if(!one&&place==='see'&&tlOn()){return tlDraw();}
shownT=T;
T.dates.forEach(function(_,i){if(T.net[i]!==null&&T.total[i]!==null){idx.push(i);}});
if(!idx.length){plotNote('기록 없음');return;}
var all=idx,cmp=place==='cmp';
if(cmp&&all.length<2){cmpD='';setHero('','','');plotNote('기록이 두 번 이상이면 비교할 수 있어요');return;}
if(cmp){cmpReady(T,all);}
if(cmp){idx=all.filter(function(k){return T.t[k]>=cmpFrom;});if(idx.length<2){idx=all;}}else{cmpD='';idx=inRange(all,T);}
if(one&&!cmp&&oneFlat(T,all)){return oneNums(T,all);}
var i=pick(idx),f=frame();if(cmp){f.b=40;} var gl=one||cmp?null:goalNow();
var hi=Math.max.apply(null,idx.map(function(k){return cmp?T.net[k]:Math.max(T.total[k],T.net[k]);}));
var mn0=Math.min.apply(null,idx.map(function(k){return T.net[k];})),lo=cmp&&mn0>0?Math.max(0,mn0 -(hi - mn0)*0.35):Math.min(0,mn0);
if(gl!==null&&gl>hi&&gl<=hi*1.6){hi=gl;}
var sc=scale(lo,hi,3),ticks=sc.ticks,t0=T.t[idx[0]],t1=T.t[idx[idx.length - 1]],evs=cmp?[]:dayLines(t0,t1);
evs.forEach(function(e){t1=Math.max(t1,e.t);});axT1=t1;
var x=function(k){return f.l + 4 +(t1===t0?0.5:(T.t[k]- t0)/(t1 - t0))*(f.W - f.l - f.r - 4);};
var xt=function(tt){return f.l + 4 +(t1===t0?0.5:(tt - t0)/(t1 - t0))*(f.W - f.l - f.r - 4);};
var y=function(v){return f.t +(1 -(v - sc.a)/(sc.b - sc.a))*(f.H - f.t - f.b);};
var svg=svgBox(f,(one?nmOf(oneA)+ ' 추이, ':'총합과 순자산 추이, ')+ dlong(T.dates[idx[0]])+ '부터 ' + dlong(T.dates[idx[idx.length - 1]])+ '까지');
gridY(svg,f,ticks,y);if(cmp){monthLabels(svg,f,idx.map(function(k){var d=parts(T.dates[k]);return{x:x(k),y:d.y,m:d.m};}));}else{yearTicks(svg,f,function(j){return x(idx[j]);},idx.map(function(k){return T.dates[k];}));}
var base=y(Math.max(0,sc.a)),fix=idx.filter(function(k){return!T.est[k];});
var pT=one||cmp?{}:estPaths(idx,x,y,T.total),pN=estPaths(idx,x,y,T.net,T);
evs.forEach(function(e){sv('line',{x1:xt(e.t).toFixed(1),x2:xt(e.t).toFixed(1),y1:f.H - f.b - 8,y2:f.H - f.b,'class':'evL'},svg);});
gradient(svg);
if(fix.length>1){sv('path',{d:pN.solid + 'L' + x(fix[fix.length - 1]).toFixed(1)+ ',' + base + 'L' + x(fix[0]).toFixed(1)+ ',' + base + 'Z','class':'wash'},svg);}
if(pT.solid){sv('path',{d:pT.solid,'class':'ln tot draw',pathLength:1},svg);}
if(pT.dash){sv('path',{d:pT.dash,'class':'ln tot est'},svg);}
if(pN.solid){sv('path',{d:pN.solid,'class':'ln net draw',pathLength:1},svg);}
if(pN.dash){sv('path',{d:pN.dash,'class':'ln net est'},svg);}
if(gl!==null&&gl>=sc.a&&gl<=sc.b){
var yg=Math.round(y(gl))+ 0.5;
sv('line',{x1:f.l,x2:f.W - f.r,y1:yg,y2:yg,'class':'goal'},svg);
sv('text',{x:f.l + 6,y:yg - 6,'class':'goalT halo'},svg).textContent='목표';
}
var same=cmp?null:sameAs(T,all),ys=same?Math.round(y(same.v))+ 0.5:0,xl=x(idx[idx.length - 1]),inView=!!same&&same.t!==null&&same.t>=t0;
if(same){sv('line',{x1:f.l,x2:xl,y1:ys,y2:ys,'class':'same'},svg);svg.setAttribute('aria-label',svg.getAttribute('aria-label')+ '. 지금 ' +(one?'금액':'순자산')+ ': ' + sameText(same));}
labelsY(svg,f,ticks,y);
if(!one){idx.forEach(function(k){
if(!memoOf(T.dates[k])){return;}
sv('path',{d:'M' + x(k).toFixed(1)+ ',' +(f.H - f.b - 1)+ 'l3,-4l-3,-4l-3,4Z','class':'mtick'},svg);
});}
var last=idx[idx.length - 1],cm=cmp?T.dates.indexOf(cmpD):-1;
if(cm>=0){
var bx1=Math.min(x(cm),x(i)),bx2=Math.max(x(cm),x(i));sv('rect',{x:bx1.toFixed(1),y:f.t - 6,width:(bx2 - bx1).toFixed(1),height:f.H - f.b - f.t + 6,'class':'cmpB'},svg);
[[cm,'a'],[i,'b']].forEach(function(h){
var hx=x(h[0]),g=sv('g',{'class':'grip' +(cmpAct===h[1]?' on':'')},svg);sv('line',{x1:hx,x2:hx,y1:f.t - 6,y2:f.H - f.b},g);sv('circle',{cx:hx,cy:f.H - f.b,r:8},g);sv('path',{d:'M' +(hx - 2).toFixed(1)+ ',' +(f.H - f.b - 3)+ 'v6M' +(hx + 2).toFixed(1)+ ',' +(f.H - f.b - 3)+ 'v6'},g);
dot(svg,hx,y(T.net[h[0]]),'pt net');
});
var near=bx2 - bx1<84,lft=x(cm)<x(i)?cm:i,rgt=lft===cm?i:cm;
[[lft,near?'end':'start',near?-12:0],[rgt,near?'start':'end',near?12:0]].forEach(function(q){
var w=tw(vH(T.net[q[0]]),13),qx=x(q[0])+ q[2],an=q[1];if(an==='end'&&qx - w<f.l){an='start';qx=f.l + 2;}if(an==='start'&&qx + w>f.W - 2){an='end';qx=f.W - 2;}
var qy=y(T.net[q[0]])- 16;if(near&&Math.abs(y(T.net[lft])- y(T.net[rgt]))<18&&q[0]===rgt&&an==='end'){qy -=16;}sv('text',{x:qx.toFixed(1),y:Math.max(13,qy).toFixed(1),'text-anchor':an,'class':'end halo'},svg).textContent=vH(T.net[q[0]]);
});
var pk=peakOf(T);if(idx.indexOf(pk)>=0){sv('circle',{cx:x(pk).toFixed(1),cy:y(T.net[pk]).toFixed(1),r:6.5,'class':'peakP'},svg);svg.setAttribute('aria-label',svg.getAttribute('aria-label')+ '. 최고점 ' + dlong(T.dates[pk]));}
}else if(i!==last){cross(svg,f,x(i));}
if(cm<0){dot(svg,x(i),y(T.net[i]),T.est[i]?'pt est':'pt net');}
var k=$('keys');k.textContent='';
if(!one&&!cmp){
var ty=Math.max(14,y(T.total[last])- 10),gy=gl!==null&&gl>=sc.a&&gl<=sc.b?y(gl):-99;
if(!(gy>ty - 14&&gy<ty + 5)){sv('text',{x:x(last),y:ty,'text-anchor':'end','class':'end sub halo'},svg).textContent='총합';}
}
var lines=along(idx.map(function(q){return[x(q),y(T.net[q])];})).concat(one||cmp?[]:along(idx.map(function(q){return[x(q),y(T.total[q])];})));
if(same){
var xs=inView?f.l + 4 +(same.t - t0)/(t1 - t0)*(f.W - f.l - f.r - 4):null;
drawSame(svg,f,same,sameText(same),f.l,f.W - f.r,ys,xs,lines);
}
if(!cmp){drawTip(svg,f,x(i),Math.min(y(T.total[i]),y(T.net[i])),dlong(T.dates[i])+ estTag(i),(one?'':'순자산 ')+ vH(T.net[i]));}
if(idx.some(function(q){return T.est[q];})){var ke=key('dash','','예정');ke.setAttribute('aria-label','예정, 그날이 되면 확정');k.appendChild(ke);}
evNames(svg,f,evs,xt);
var prev=all.indexOf(i)>0?all[all.indexOf(i)- 1]:-1,ya=yearAgo(i,T.net,T);
var s1=prev>=0?vSH(T.net[i]- T.net[prev]):'첫 기록';
if(cm>=0){compareHero(T,cm,i,one);}
else{
var ro=one?oneRoi(oneA,all[0]>0?all[0]- 1:0,i):null;if(ro&&Math.abs(ro.pct)>=0.05){s1='넣은 돈의 ' + roiText(ro)+ ' · ' + s1;}
setHero(dlong(T.dates[i])+ estTag(i,T),vF(T.net[i]),s1);
if(one){oneFacts(T,all,i);}else{memoLine(T,idx,i,one);}
}
if(one){table(nmOf(oneA)+ ' 추이',['날짜','금액'],idx.map(function(k3){return[dlong(T.dates[k3])+ estTag(k3,T),vF(T.net[k3])];}));return idx;}
table('총합과 순자산 추이',['날짜','순자산','총합','부모님 몫'],idx.map(function(k2){return[dlong(T.dates[k2])+ estTag(k2),vF(T.net[k2]),vF(T.total[k2]),vF(T.parent[k2])];}));
return idx;
}
var tgArgs=null;
var monBy=pref('asset.monBy','each')==='sum'?'sum':'each';
function monToggle(){
var g=el('span','mixBy');g.setAttribute('role','group');g.setAttribute('aria-label','월 변화 보기 방식');
[['each','월별'],['sum','누적']].forEach(function(o){
var b=el('button','kb',o[1]);b.type='button';b.setAttribute('aria-pressed',monBy===o[0]?'true':'false');
b.onclick=function(){if(monBy===o[0]){return;}monBy=o[0];prefSet('asset.monBy',monBy);animNext=true;tipOn=false;buzz(8);draw();};g.appendChild(b);
});
return g;
}
function drawSum(){
var T=trend,all=[];T.dates.forEach(function(_,i){if(T.net[i]!==null){all.push(i);}});
var idx=inRange(all,T),sp={},from=0;
idx.forEach(function(k,j){if(!j){return;}sp[k]=split(T.dates[k],T.net[k]- T.net[idx[j - 1]]);if(!sp[k]){from=j;}});
idx=idx.slice(from);if(idx.length<2){plotNote('기록이 더 필요해요');$('keys').appendChild(monToggle());return;}
var dep={},shr={},mkt={},a=0,s=0,b=0;idx.forEach(function(k,j){if(j){a +=sp[k].dep;s +=sp[k].shr;b +=sp[k].mkt;}dep[k]=a;shr[k]=s;mkt[k]=b;});
var i=pick(idx),f=frame(),vs=idx.map(function(k){return dep[k];}).concat(idx.map(function(k){return mkt[k];}));
var sc=scale(Math.min(0,Math.min.apply(null,vs)),Math.max(1,Math.max.apply(null,vs)),3),t0=T.t[idx[0]],t1=T.t[idx[idx.length - 1]],last=idx[idx.length - 1];
var x=function(k){return f.l + 4 +(T.t[k]- t0)/(t1 - t0)*(f.W - f.l - f.r - 4);},y=function(v){return f.t +(1 -(v - sc.a)/(sc.b - sc.a))*(f.H - f.t - f.b);};
var svg=svgBox(f,'넣은 돈과 시세·이자 누적');gridY(svg,f,sc.ticks,y);yearTicks(svg,f,function(j){return x(idx[j]);},idx.map(function(k){return T.dates[k];}));
var pa=estPaths(idx,x,y,dep),pb=estPaths(idx,x,y,mkt);
sv('path',{d:pa.solid,'class':'ln tot draw',pathLength:1},svg);if(pa.dash){sv('path',{d:pa.dash,'class':'ln tot est'},svg);}
sv('path',{d:pb.solid,'class':'ln net draw',pathLength:1},svg);if(pb.dash){sv('path',{d:pb.dash,'class':'ln net est'},svg);}
labelsY(svg,f,sc.ticks,y);if(i!==last){cross(svg,f,x(i));}dot(svg,x(i),y(dep[i]),'pt tot');dot(svg,x(i),y(mkt[i]),'pt net');
var lines=along(idx.map(function(k){return[x(k),y(dep[k])];})).concat(along(idx.map(function(k){return[x(k),y(mkt[k])];}))),used=[];
[[dep,'넣은 돈','end sub halo'],[mkt,'시세·이자','end halo']].forEach(function(o){
var tx=o[1],w=tw(tx,13),y0=y(o[0][last]),x2=x(last),best=null;
for(var yy=14;yy<=f.H - f.b - 4;yy +=4){
var c=Math.abs(yy - 4 - y0)*0.12;lines.forEach(function(p){if(p[0]>x2 - w - 16&&p[0]<x2 - 10&&p[1]>yy - 14&&p[1]<yy + 5){c +=2;}});if(used.some(function(u){return Math.abs(u - yy)<18;})){c +=500;}
if(!best||c<best.c){best={c:c,y:yy};}
}
used.push(best.y);sv('text',{x:x2 - 12,y:best.y,'text-anchor':'end','class':o[2]},svg).textContent=tx;
});
drawTip(svg,f,x(i),Math.min(y(dep[i]),y(mkt[i])),dlong(T.dates[i])+ estTag(i),vSH(dep[i])+ ' · ' + vSH(mkt[i]));
$('keys').textContent='';$('keys').appendChild(monToggle());
setHero(dnear(T.dates[idx[0]])+ ' → ' + dlong(T.dates[i])+ estTag(i),dep[i]+ shr[i]+ mkt[i]===0?'±0':vS(dep[i]+ shr[i]+ mkt[i]),'');
var list=$('mix');list.textContent='';list.classList.toggle('enter',entering);barRows(list,partRows({dep:dep[i],shr:shr[i],mkt:mkt[i]}));
table('넣은 돈과 시세·이자 누적',['날짜','넣은 돈','시세·이자'],idx.map(function(k){return[dlong(T.dates[k])+ estTag(k),vF(dep[k]),vF(mkt[k])];}));
return idx;
}
function drawMonth(){
if(monBy==='sum'){return drawSum();}
var T=trend,idx=[];
T.dates.forEach(function(_,i){if(T.month[i]!==null){idx.push(i);}});
if(!idx.length){plotNote('기록 없음');return;}
idx=inRange(idx,T);
var i=pick(idx),f=frame(),n=idx.length;
f.l=MONTH_L;
var val=function(k){return monBar(T,k);},vals=idx.map(val);
var fixK=idx.filter(function(k){return!T.est[k]&&T.net[k]!==null;}),last=fixK[fixK.length - 1],from=-1,avg=null;
if(fixK.length){T.dates.forEach(function(_,k){if(from<0&&k>=Math.max(0,fixK[0]- 1)&&T.net[k]!==null&&T.t[last]- T.t[k]<=380*86400000){from=k;}});if(from>=0&&from<last){avg=perMonth(T.net[last]- T.net[from],dayN(T,from,last));}}
var sc=scale(Math.min(0,Math.min.apply(null,vals)),Math.max(0,Math.max.apply(null,vals)),3),ticks=sc.ticks;
var band=(f.W - f.l - f.r)/ n,bw=Math.max(2,Math.min(24,band - 2)),rr=Math.min(4,bw / 2);
var xc=function(k){return f.l + band*(idx.indexOf(k)+ 0.5);};
var y=function(v){return f.t +(1 -(v - sc.a)/(sc.b - sc.a))*(f.H - f.t - f.b);};
var svg=svgBox(f,'순자산 월 변화 막대 ' + n + '개');
gridY(svg,f,ticks,y);
var ypts=[],lastY=null;
idx.forEach(function(k){var yy=parts(T.dates[k]).y;if(yy===lastY){return;}lastY=yy;ypts.push({x:xc(k)- 10,yy:yy});});
yearLabels(svg,f,ypts);
var y0=y(0);
idx.forEach(function(k){
var v=val(k),x0=xc(k)- bw / 2,yv=y(v),h=Math.abs(yv - y0);
if(h<1){h=1;yv=v>=0?y0 - 1:y0 + 1;}
var r=Math.min(rr,h),d;
if(v>=0){d='M' + x0 + ',' + y0 + 'V' +(yv + r)+ 'Q' + x0 + ',' + yv + ' ' +(x0 + r)+ ',' + yv + 'H' +(x0 + bw - r)+ 'Q' +(x0 + bw)+ ',' + yv + ' ' +(x0 + bw)+ ',' +(yv + r)+ 'V' + y0 + 'Z';}
else{d='M' + x0 + ',' + y0 + 'V' +(yv - r)+ 'Q' + x0 + ',' + yv + ' ' +(x0 + r)+ ',' + yv + 'H' +(x0 + bw - r)+ 'Q' +(x0 + bw)+ ',' + yv + ' ' +(x0 + bw)+ ',' +(yv - r)+ 'V' + y0 + 'Z';}
var bar=sv('path',{d:d,'class':'bar ' +(v>=0?'up':'down')+(T.est[k]?' est':'')+(k===i?' on':'')},svg);
if(entering&&bar.style){bar.style.setProperty('--i',String(Math.max(0,idx.indexOf(k)- n + 30)));}
});
var ya=avg===null?0:Math.round(y(avg))+ 0.5;
if(avg!==null){sv('line',{x1:f.l,x2:f.W - f.r,y1:ya,y2:ya,'class':'ref'},svg);}
labelsY(svg,f,ticks,y);
var sv0=val(i),real=monReal(T,i);
drawTip(svg,f,xc(i),Math.min(y(sv0),y0),dlong(T.dates[i])+ estTag(i),sv0===0?'변화 없음':vSH(sv0));
var k2=$('keys');k2.textContent='';k2.appendChild(monToggle());
if(idx.some(function(q){return T.est[q];})){k2.appendChild(key('sq','est','예정'));}
setHero(dnear(T.dates[i])+ estTag(i),real===0?'±0':vS(real),[avg===null?'':(T.t[last]- T.t[from]>330*86400000?'1년 평균 ':'평균 ')+ vSH(avg)].concat(monSub(T,i)));
table('순자산 변화',['날짜','실제 변화','한 달 기준'],idx.map(function(k){return[dlong(T.dates[k])+ estTag(k),vS(monReal(T,k)),vS(T.month[k])];}));
monFacts(T,idx);
return idx;
}
function optAt(date){return(D&&Array.isArray(D.options)?D.options:[]).filter(function(o){return o.recorded&&o.date===date;})[0]||null;}
var mixAll=false;
function mixHasPar(){return!!D&&allA().some(function(a){return a.ratio<1||a.excl>0||(a.ratioDate&&a.ratio2<1);});}
function mixPart(a,v,d){return v===null||mixAll?v:selfPart(a,v,d);}
function mixOrder(){
var A=allA(),o=recList().pop(),v=o?A.map(function(a,k){var x=num(o.vals[k]);return x===null?0:mixPart(a,x,o.date);}):A.map(function(){return 0;}),t=RULES.topIdx(v,8);return(t.rest.length?t.keep.reverse():t.keep).concat(t.rest);
}
function mixCats(){
if(!trend||mixAll||!mixHasPar()){return trend;}var A=allA(),T=Object.assign({},trend);
T.cats=trend.cats.map(function(c){return{name:c.name,values:c.values.slice()};});
trend.dates.forEach(function(d,i){
var o=optAt(d);if(!o){return;}var v=valsOf(o);
A.forEach(function(a,k){var x=num(v[k]),off=x===null?0:x - selfPart(a,x,d);if(!off){return;}var c=T.cats.filter(function(q){return q.name===a.cat;})[0]||T.cats.filter(function(q){return q.name==='그 밖';})[0];if(c&&c.values[i]!==null){c.values[i]=Math.max(0,c.values[i]- off);}});
});
return T;
}
function mixParBtn(){var b=el('button','kb mixP','부모님');b.type='button';b.setAttribute('aria-pressed',mixAll?'true':'false');b.setAttribute('aria-label','부모님 몫까지 보기');b.onclick=function(){mixAll=!mixAll;animNext=true;buzz(8);draw();};return b;}
function assetTrend(){
var A=allA(),ops=(D&&Array.isArray(D.options)?D.options:[]).filter(function(o){return o.recorded;});
if(!ops.length||!A.length){return null;}
var keep=A.length>8?7:A.length,T={dates:[],t:[],est:[],cats:[]};
var O=T.src=mixOrder();O.slice(0,keep).forEach(function(j){T.cats.push({name:nmOf(A[j].name),values:[]});});
if(A.length>keep){T.cats.push({name:'그 밖',values:[]});}
ops.forEach(function(o){
var v=valsOf(o);T.dates.push(o.date);T.t.push(ms(o.date));T.est.push(o.fixed===false);
for(var k=0;k<keep;k++){T.cats[k].values.push(mixPart(A[O[k]],num(v[O[k]]),o.date));}
if(A.length>keep){var r=0,any=false;for(var q=keep;q<A.length;q++){var x=mixPart(A[O[q]],num(v[O[q]]),o.date);if(x!==null){r +=x;any=true;}}T.cats[keep].values.push(any?r:null);}
});
return T;
}
function mixDebt(date){var o=optAt(date),t=0;if(o){var v=valsOf(o);allA().forEach(function(a,k){var x=num(v[k]);if(x!==null&&x<0){t +=mixPart(a,x,date);}});}return Math.round(t);}
function mixToggle(){
var g=el('span','mixBy');g.setAttribute('role','group');g.setAttribute('aria-label','구성 보기 방식');
[['cat','분류','분류별'],['asset','자산','자산별'],['card','동전','자산별 동전']].forEach(function(o){
var b=el('button','kb',o[1]);b.type='button';b.setAttribute('aria-label',o[2]);b.setAttribute('aria-pressed',mixBy===o[0]?'true':'false');
b.onclick=function(){if(mixBy===o[0]){return;}mixBy=o[0];prefSet('asset.mixBy',mixBy);selA=-1;animNext=true;buzz(8);draw();};
g.appendChild(b);
});
if(mixHasPar()){g.appendChild(mixParBtn());}
return g;
}
var CARD_G=[.9,.58,.36,.22,.13],cardD=null;
function cardData(T,i){
var date=T.dates[i],a=[],tot=0,ti=trend.dates.indexOf(date),c=[];
T.cats.forEach(function(q,k){var v=q.values[i];if(v!==null&&v>0){a.push({n:q.name,v:v,c:k%8});tot +=v;}});
if(!(tot>0)){return null;}
var pa=shares(a.map(function(q){return q.v;}),tot,1000);a.forEach(function(q,k){q.p=pa[k]/ 10;});a.sort(function(x,y){return y.v - x.v;});
if(ti>=0){mixCats().cats.forEach(function(q){var v=q.values[ti];if(v!==null&&v>0){c.push({n:q.name,v:v});}});}
var ct=c.reduce(function(m,q){return m + q.v;},0),pc=shares(c.map(function(q){return q.v;}),ct,1000);c.forEach(function(q,k){q.p=pc[k]/ 10;});c.sort(function(x,y){return y.v - x.v;});
return{date:dlong(date)+ estTag(i,T),ymd:date,tot:tot,a:a,c:c};
}
function pct1(p){return p.toFixed(1)+ '%';}
function fitFont(x,t,w,wt,px,min,FF){for(;px>min;px -=0.5){x.font=wt + ' ' + px + 'px ' + FF;if(x.measureText(t).width<=w){break;}}x.font=wt + ' ' + px + 'px ' + FF;return px;}
function paintCard(x,W,H,d,bare){
var cs=getComputedStyle($('charts')),cv=function(n){return cs.getPropertyValue(n).trim();};
var FF=getComputedStyle(document.body).fontFamily||'sans-serif',INK=cv('--ink'),MUTE=cv('--mute'),BG=cv('--paper'),P=bare?0:20,R=W - P,gap=24,colW=(R - P - gap)/ 2;
var say=function(t,px,py,font,col,al){x.font=font + FF;x.fillStyle=col;x.textAlign=al||'left';x.fillText(t,px,py);};
var name=function(t,px,py,w,mx){var np=fitFont(x,t,w,600,mx,9,FF),nm=t;while(nm.length>1&&x.measureText(nm).width>w){nm=nm.replace(/…$/,'').slice(0,-1)+ '…';}say(nm,px,py,'600 ' + np + 'px ',MUTE);};
x.textBaseline='alphabetic';x.fillStyle=BG;x.fillRect(0,0,W,H);
if(!bare){say('자산 구성',P,P + 14,'750 16px ',INK);say(d.date,R,P + 14,'600 12px ',MUTE,'right');}
x.font='600 12px ' + FF;var m=d.c.length,ws=d.c.map(function(q){return x.measureText(q.n + ' ' + pct1(q.p)).width + 14;}),one=ws.reduce(function(a,b){return a + b;},0)+(m - 1)*12<=R - P,cr=one?Math.min(1,m):Math.ceil(m / 2);
var by=m?H - P - cr*22 - 14:H - P,bx=P,bw=R - P -(m - 1)*2;
var sq=function(k,px,py,z){x.globalAlpha=CARD_G[Math.min(k,CARD_G.length - 1)];x.fillStyle=INK;x.fillRect(px,py,z,z===8?8:10);x.globalAlpha=1;};
d.c.forEach(function(q,k){var w=Math.max(1,bw*q.p / 100);sq(k,bx,by,w===8?8.01:w);bx +=w + 2;});
if(one){var cx=P;d.c.forEach(function(q,k){sq(k,cx,by + 20,8);say(q.n + ' ' + pct1(q.p),cx + 14,by + 28,'600 12px ',MUTE);cx +=ws[k]+ 12;});}
else{d.c.forEach(function(q,k){var lx=P + Math.floor(k / cr)*(colW + gap),ly=by + 28 +(k%cr)*22;sq(k,lx,ly - 8,8);say(pct1(q.p),lx + colW,ly,'600 12px ',MUTE,'right');name(q.n,lx + 14,ly,colW - 14 - x.measureText(pct1(q.p)).width - 8,12);});}
var top=bare?8:P + 34,zone=by - 24 - top,n=d.a.length,rows=Math.ceil(n / 2),rh=Math.max(24,Math.min(32,(zone -(R - P)*.78 - 24)/ rows)),dia=Math.min((R - P)*.78,zone - rows*rh - 24),side=dia<140;
if(side){dia=Math.min(zone,(R - P)*.46);colW=R -(P + dia + gap);rh=Math.min(30,zone / n);}
var used=dia + 24 + rows*rh,oy=top + Math.max(0,(zone - used)/ 2),ox=side?P + dia / 2:W / 2,cyy=side?top + zone / 2:oy + dia / 2,ro=dia / 2,ri=ro*.64,ang=-Math.PI / 2;
d.a.forEach(function(q){var e=ang + q.v / d.tot*Math.PI*2;x.beginPath();x.arc(ox,cyy,ro,ang,e);x.arc(ox,cyy,ri,e,ang,true);x.closePath();x.fillStyle=cv('--c' + q.c);x.fill();if(n>1){x.lineWidth=q.v / d.tot<.01?.5:2;x.strokeStyle=BG;x.stroke();}ang=e;});
var tt=bare?pct1(d.a[0].p):vF(d.tot),tp=fitFont(x,tt,ri*1.66,800,side?18:28,9,FF);say(tt,ox,cyy + tp*.62,'800 ' + tp + 'px ',INK,'center');var th=bare?nmOf(d.a[0].n):mixAll||mixDebt(d.ymd)?'총합':'순자산',hp=fitFont(x,th,ri*1.5,600,side?11:13,9,FF);say(th,ox,cyy - tp*.5,'600 ' + hp + 'px ',MUTE,'center');
d.a.forEach(function(q,k){
var col=side?0:Math.floor(k / rows),row=side?k:k%rows,lx=side?P + dia + gap:P + col*(colW + gap),ly=(side?top +(zone - rh*n)/ 2:oy + dia + 24)+ rh*row + rh / 2 + 4.5,pt=pct1(q.p);
x.fillStyle=cv('--c' + q.c);x.fillRect(lx,ly - 9.5,10,10);say(pt,lx + colW,ly,'700 13px ',INK,'right');
name(q.n,lx + 16,ly,colW - 16 - x.measureText(pt).width - 8,13);
});
}
function cardCanvas(W,H,k,d,bare){var c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);var x=c.getContext('2d');x.scale(k,k);paintCard(x,W,H,d,bare);return c;}
function drawCard(){
var T=assetTrend(),idx=[],ks=$('keys');ks.textContent='';cardD=null;
if(T){T.dates.forEach(function(_,i){if(cardData(T,i)){idx.push(i);}});}
if(!idx.length){plotNote('자산별 기록 없음');ks.appendChild(mixToggle());return;}
shownT=T;var i=pick(idx),d=cardData(T,i),p=$('plot');cardD=d;$('mix').hidden=true;
var W=Math.max(240,Math.floor(p.clientWidth)),H=Math.max(110,Math.floor(p.clientHeight));
coinStage(p,W,H,T,i);
var g=el('span','mixBy picB');var b1=el('button','kb','사진으로 저장');b1.type='button';b1.id='cardSave';b1.setAttribute('aria-label','갤러리에 사진으로 저장');b1.onclick=savePic;g.appendChild(b1);
if(canShare()){var b2=el('button','kb','공유');b2.type='button';b2.id='cardShare';b2.setAttribute('aria-label','사진 공유');b2.onclick=sharePic;g.appendChild(b2);}
ks.appendChild(g);ks.appendChild(mixToggle());
setHero(d.date,vF(d.tot),'');
table('자산 구성',['자산','금액','비율'],d.a.map(function(q){return[q.n,vF(q.v),pct1(q.p)];}));
return idx;
}
function drawMix(){
if(cardOn()){return drawCard();}
var T=curA?assetTrend():mixCats(),C=T?T.cats:[],idx=[],byA=curA,et=function(k){return estTag(k,T);};
$('keys').textContent='';$('keys').appendChild(mixToggle());
if(!C.length){plotNote(byA?'자산별 기록 없음':'분류 없음');$('keys').appendChild(mixToggle());return;}
T.dates.forEach(function(_,i){if(C.some(function(c){return c.values[i]!==null;})){idx.push(i);}});
if(!idx.length){plotNote('기록 없음');$('keys').appendChild(mixToggle());return;}
var many=function(k){return C.filter(function(c){return c.values[k]!==null&&c.values[k]>0;}).length>=2;};
var from=-1;idx.some(function(k,j){if(many(k)){from=j;return true;}return false;});
if(from>0){idx=idx.slice(from);}
idx=inRange(idx,T);shownT=T;
var i=pick(idx),f=frame();
var pos=function(v){return v!==null&&v>0?v:0;};
var tops=idx.map(function(k){return C.reduce(function(s,c){return s + pos(c.values[k]);},0);});
var sc=scale(0,Math.max.apply(null,tops),3),ticks=sc.ticks,t0=T.t[idx[0]],t1=T.t[idx[idx.length - 1]];
var x=function(k){return f.l + 4 +(t1===t0?0.5:(T.t[k]- t0)/(t1 - t0))*(f.W - f.l - f.r - 4);};
var y=function(v){return f.t +(1 -(v - sc.a)/(sc.b - sc.a))*(f.H - f.t - f.b);};
var shown=C.filter(function(c){return idx.some(function(k){return pos(c.values[k])>0;});}).length;
var svg=svgBox(f,byA?'자산별 구성, 자산 ' + shown + '개':'분류별 자산 구성, 분류 ' + shown + '개');
gridY(svg,f,ticks,y);yearTicks(svg,f,function(j){return x(idx[j]);},idx.map(function(k){return T.dates[k];}));
var below=idx.map(function(){return 0;}),stack=sv('g',{'class':'stack'},svg);
C.forEach(function(c,ci){
var top=idx.map(function(k,j){return below[j]+ pos(c.values[k]);});
var d='';
idx.forEach(function(k,j){d +=(j?'L':'M')+ x(k).toFixed(1)+ ',' + y(top[j]).toFixed(1);});
for(var j=idx.length - 1;j>=0;j--){d +='L' + x(idx[j]).toFixed(1)+ ',' + y(below[j]).toFixed(1);}
var ly=sv('path',{d:d + 'Z','class':'layer c' + ci},stack);
if(entering&&ly.style){ly.style.setProperty('--i',String(ci));}
below=top;
});
labelsY(svg,f,ticks,y);
if(i!==idx[idx.length - 1]){cross(svg,f,x(i));}
var tot=C.reduce(function(s,c){return s + pos(c.values[i]);},0);
var pcs=shares(C.map(function(c){return pos(c.values[i]);}),tot);
var tg=byA?Object.create(null):targetsNow(),offN=0;
if(!byA){
var nowPc={};C.forEach(function(c,k){nowPc[c.name]=tot>0?pcs[k]:0;});
tgArgs={names:C.map(function(c){return c.name;}),pc:nowPc};
}
var list=$('mix');list.textContent='';list.hidden=false;list.classList.toggle('enter',entering);var li0=0;
list.classList.toggle('tgt',!byA&&Object.keys(tg).length>0);
for(var ci=C.length - 1;ci>=0;ci--){
var v=C[ci].values[i],li=el('li','');
if(v===null||v<=0){continue;}
var m=el('i','mk sq c' + ci);m.setAttribute('aria-hidden','true');li.appendChild(m);
li.appendChild(el('span','nm',C[ci].name));
li.appendChild(el('span','am',v===null?'-':vF(v)));
li.appendChild(el('span','pc',tot>0?pcs[ci]+ '%':''));
var tv=tg[C[ci].name];
if(tv!==undefined&&tot>0){
var off=Math.abs(pcs[ci]- tv)>5;if(off){li.classList.add('off');offN++;}
var gap=tot*tv / 100 - v,gt=Math.abs(gap)<tot*0.005?'맞음':vH(Math.abs(gap))+(gap>0?' 부족':' 넘침');
li.children[3].textContent=pcs[ci];li.children[3].appendChild(el('span','tg',' / ' + tv + '%'));
li.setAttribute('aria-label',C[ci].name + ' ' + vF(v)+ vU()+ ', ' + pcs[ci]+ '%, 목표 ' + tv + '%, ' + gt +(off?', 5%p 넘게 벗어남':''));
}
if(li.style){li.style.setProperty('--i',String(li0++));}
list.appendChild(li);
}
var owe=mixDebt(T.dates[i]);if(owe){var dv=el('li','owe');dv.appendChild(el('i','mk'));dv.appendChild(el('span','nm','빚'));dv.appendChild(el('span','am down',vF(owe)));dv.appendChild(el('span','pc',''));list.appendChild(dv);}
drawTip(svg,f,x(i),y(tot),dlong(T.dates[i])+ et(i),(byA?'자산 합 ':'분류 합 ')+ vH(tot));
setHero(dnear(T.dates[i])+ et(i),vF(tot + owe),'');
table(byA?'자산별 구성':'분류별 자산 구성',['날짜'].concat(C.map(function(c){return c.name;})),idx.map(function(k){return[dlong(T.dates[k])+ et(k)].concat(C.map(function(c){return vF(c.values[k]);}));}));
return idx;
}
var shown=[],drawnAt='';
function draw(){
var free=function(){var m=$('mix');if(m.style){m.style.removeProperty('min-height');}};
drawPass();free();
if(!trend||!chartsOpen){return;}
if($('plot').clientWidth + 'x' + $('plot').clientHeight!==drawnAt){animNext=entering;drawPass();free();}
}
function drawPass(){
if(!trend||!chartsOpen){return;}
entering=animNext;animNext=false;drawnAt=$('plot').clientWidth + 'x' + $('plot').clientHeight;
if(!tlOn()){futOff();}graphTint();var tab=tabNow(),segI=VIEWS.indexOf(tab);if($('seg').style){$('seg').style.setProperty('--si',String(Math.max(0,segI)));}
Array.prototype.forEach.call($('seg').children,function(b){b.setAttribute('aria-selected',b.dataset.v===tab?'true':'false');b.tabIndex=b.dataset.v===tab?0:-1;});
if(entering){tipOn=false;}
var cb=$('charts');cb.setAttribute('data-place',place);cb.setAttribute('data-v',view);if(view==='mix'){var mt=assetTrend();cb.style.setProperty('--rows',String(Math.max(trend.cats.length,mt?mt.cats.filter(function(q){return q.values.some(function(v){return v>0;});}).length:0,1)+(trend.dates.some(function(d){return mixDebt(d);})?1.5:0)));}
curA=(view==='mix'&&mixBy!=='cat')||(view==='trend'&&!!oneA);shownT=trend;axT1=0;
if(jumpAt&&!curA){var jk=trend.dates.indexOf(jumpAt);if(jk>=0){selAt=jk;}jumpAt='';}
if(jumpAt&&curA&&view==='trend'){var ja=jumpAt;jumpAt='';recOps().forEach(function(o,q){if(o.date===ja){selA=q;}});}
var mx=$('mix'),mh=mx.hidden?0:mx.offsetHeight;if(mh&&mx.style){mx.style.setProperty('min-height',mh + 'px');}
mx.hidden=tlOn();mx.textContent='';mx.classList.remove('tgt');$('keys').classList.remove('hide');
Array.prototype.forEach.call($('rng').children,function(b){b.setAttribute('aria-pressed',b.dataset.r===range?'true':'false');});
shown=(view==='trend'?drawTrend():view==='month'?drawMonth():drawMix())||[];
stepSync();paintHead();cmpRow();
entering=false;
}
function stepSync(){
var c=view==='trend'&&cmpD?(shownT||trend).dates.indexOf(cmpD):-1,me=c>=0&&cmpAct==='a'?c:selGet(),ot=c<0?-1:cmpAct==='a'?selGet():c,at=shown.indexOf(me);
var can=function(d){var t=at + d;if(t>=0&&t<shown.length&&shown[t]===ot){t +=d;}return at>=0&&t>=0&&t<shown.length?t:-1;};
$('stepBox').classList.toggle('hide',shown.length<2);
stepTo={'-1':can(-1),'1':can(1)};
$('stepPrev').setAttribute('aria-disabled',stepTo['-1']<0?'true':'false');
$('stepNext').setAttribute('aria-disabled',stepTo['1']<0?'true':'false');
}
var stepTo={};
function stepBy(d){
var to=stepTo[String(d)];if(!trend||!(to>=0)){return;}if(tlOn()){buzz(6);tlTo(shown[to]);return;}
if(view==='trend'&&cmpD){cmpMove(shown[to]);}else{selSet(shown[to]);}tipOn=false;edArmed=false;buzz(6);draw();
}
$('stepPrev').onclick=function(){stepBy(-1);};
$('stepNext').onclick=function(){stepBy(1);};
function goView(v,focusTab){
if(v===tabNow()){return;}
if(v==='cmp'){goPlace('cmp');}else if(place==='cmp'){seeView=v;goPlace('see');}else{view=v;animNext=true;tipOn=false;buzz(8);draw();}
if(focusTab){Array.prototype.forEach.call($('seg').children,function(b){if(b.dataset.v===v){b.focus();}});}
}
function nearestAt(clientX){
var svg=$('plot').querySelector('svg');if(!svg||!shown.length){return -1;}
var r=svg.getBoundingClientRect(),f=frame(),px=clientX - r.left,best=shown[0],bd=Infinity;
shown.forEach(function(k,j){
var tt=(shownT||trend).t,a=tt[shown[0]],b=axT1||tt[shown[shown.length - 1]];
var x=view==='month'&&monBy==='each'?MONTH_L +(f.W - MONTH_L - f.r)/ shown.length*(j + 0.5)
:f.l + 4 +(b===a?0.5:(tt[k]- a)/(b - a))*(f.W - f.l - f.r - 4);
if(Math.abs(x - px)<bd){bd=Math.abs(x - px);best=k;}
});
return best;
}
(function scrub(){
var p=$('plot'),down=false,fadeT=0,grab=false,two=null;
var go=function(e){
if(view==='trend'&&cmpD){
clearTimeout(fadeT);tipOn=false;if(e.pointerType==='mouse'&&!down){return;}
var kc=nearestAt(e.clientX);if(!grab){grab=true;cmpNear(e.clientX);}if(cmpMove(kc)){if(e.pointerType!=='mouse'){buzz(4);}draw();}return;
}
var k=nearestAt(e.clientX),was=tipOn;tipOn=true;clearTimeout(fadeT);
if(k>=0&&(k!==selGet()||!was)){if(k!==selGet()&&e.pointerType!=='mouse'){buzz(4);}selSet(k);draw();}
};
var later=function(ms){clearTimeout(fadeT);fadeT=setTimeout(tipFade,ms);};
var st=null,holdT=0,HOLD=150,SLOP=10;
var twoGo=function(){
var a=nearestAt(Math.min(two.xa,two.xb)),b=nearestAt(Math.max(two.xa,two.xb));if(a<0||a===b){return;}
var T=shownT||trend;if(cmpD===T.dates[a]&&selGet()===b){return;}
cmpD=T.dates[a];selSet(b);cmpAct='b';cmpPre='';tipOn=false;animNext=false;draw();
};
var arm=function(){if(st&&!st.on){st.on=true;go(st.last);}};
p.addEventListener('pointerdown',function(e){
if(e.pointerType==='mouse'){down=true;grab=false;go(e);return;}
if(!e.isPrimary){
if(place!=='cmp'||!st||two||shown.length<2){return;}
clearTimeout(holdT);two={a:st.id,b:e.pointerId,xa:st.last.clientX,xb:e.clientX};st.dead=true;try{p.setPointerCapture(e.pointerId);}catch(x){}twoGo();return;
}
grab=false;
st={id:e.pointerId,x:e.clientX,y:e.clientY,t:Date.now(),on:false,dead:false,last:{clientX:e.clientX,pointerType:e.pointerType}};
try{p.setPointerCapture(e.pointerId);}catch(x){}
clearTimeout(holdT);holdT=setTimeout(arm,HOLD);
});
p.addEventListener('pointermove',function(e){
if(e.pointerType==='mouse'){go(e);return;}
if(two){if(e.pointerId===two.a){two.xa=e.clientX;}else if(e.pointerId===two.b){two.xb=e.clientX;}else{return;}twoGo();return;}
if(!st||st.dead){return;}
st.last={clientX:e.clientX,pointerType:e.pointerType};
var dx=Math.abs(e.clientX - st.x),dy=Math.abs(e.clientY - st.y);
if(!st.on){
if(dy>SLOP&&dy>dx){st.dead=true;clearTimeout(holdT);return;}
if(dx>SLOP){clearTimeout(holdT);arm();}
return;
}
go(e);
});
var stop=function(e,cancel){
if(two){if(e.pointerId===two.a||e.pointerId===two.b){two=null;st=null;clearTimeout(holdT);}return;}
clearTimeout(holdT);
if(e.pointerType==='mouse'){down=false;later(2500);return;}
var s0=st;st=null;if(!s0){return;}
if(!cancel&&!s0.on&&!s0.dead&&Math.abs(e.clientX - s0.x)<=SLOP&&Math.abs(e.clientY - s0.y)<=SLOP){go(e);}
if(s0.on||!cancel){later(1400);}
};
p.addEventListener('pointerup',function(e){stop(e,false);});
p.addEventListener('pointercancel',function(e){stop(e,true);});
p.addEventListener('pointerleave',function(e){if(e.pointerType==='mouse'){later(400);}});
p.addEventListener('blur',function(){later(200);});
p.addEventListener('keydown',function(e){
if(!shown.length){return;}
if(view==='trend'&&cmpD){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();stepBy(e.key==='ArrowLeft'?-1:1);}return;}
var at=Math.max(0,shown.indexOf(selGet()));
if(e.key==='ArrowLeft'){at=Math.max(0,at - 1);}else if(e.key==='ArrowRight'){at=Math.min(shown.length - 1,at + 1);}
else if(e.key==='Home'){at=0;}else if(e.key==='End'){at=shown.length - 1;}else{return;}
e.preventDefault();selSet(shown[at]);tipOn=true;draw();
});
})();
var VIEWS=['trend','month','mix','cmp'];
function tabNow(){return place==='cmp'?'cmp':view;}
Array.prototype.forEach.call($('seg').children,function(b){
b.onclick=function(){goView(b.dataset.v,false);};
b.addEventListener('keydown',function(e){
if(e.key!=='ArrowLeft'&&e.key!=='ArrowRight'){return;}
e.preventDefault();var at=VIEWS.indexOf(tabNow());goView(VIEWS[(at +(e.key==='ArrowRight'?1:VIEWS.length - 1))%VIEWS.length],true);
});
});
Array.prototype.forEach.call($('rng').children,function(b){
b.onclick=function(){if(range===b.dataset.r){return;}range=b.dataset.r;prefSet('asset.range',range);if(tlOn()){buzz(8);tlRange();return;}animNext=true;tipOn=false;buzz(8);draw();};
});
function toLatest(){
if(!trend||!shown.length||(view==='trend'&&cmpD)){return;}if(tlOn()){if(selAt!==futLast()){buzz(6);tlHome();}return;}
var moved=selGet()!==shown[shown.length - 1]||tipOn;
selAt=-1;selA=-1;tipOn=false;edArmed=false;
if(moved){buzz(6);draw();}
}
(function outside(){
var c=$('charts'),p0=null;
c.addEventListener('pointerdown',function(e){
p0=null;if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)){return;}
for(var n=e.target;n&&n!==c;n=n.parentNode){if(n.id==='plot'||n.id==='seg'||n.id==='rng'||n.id==='futC'||n.tagName==='BUTTON'||n.tagName==='INPUT'){return;}}
p0={x:e.clientX,y:e.clientY};
});
c.addEventListener('pointerup',function(e){var a=p0;p0=null;if(a&&Math.abs(e.clientX - a.x)<=10&&Math.abs(e.clientY - a.y)<=10){toLatest();}});
c.addEventListener('pointercancel',function(){p0=null;});
})();
(function swipe(){
var c=$('charts'),st=null;
c.addEventListener('pointerdown',function(e){
st=null;
if(e.pointerType==='mouse'||!e.isPrimary){return;}
for(var n=e.target;n&&n!==c;n=n.parentNode){if(n.id==='seg'||n.id==='rng'||n.id==='plot'||n.id==='futC'||n.tagName==='BUTTON'){return;}}
if(place==='cmp'){return;}
st={x:e.clientX,y:e.clientY,t:Date.now()};
});
var end=function(e){
if(!st){return;}var dx=e.clientX - st.x,dy=e.clientY - st.y,dt=Date.now()- st.t;st=null;
if(Math.abs(dx)<96||Math.abs(dy)>Math.abs(dx)*0.4||dt>500){return;}
var at=VIEWS.indexOf(view),to=at +(dx<0?1:-1);
if(to<0||to>=VIEWS.length){return;}
goView(VIEWS[to],false);
};
c.addEventListener('pointerup',end);
c.addEventListener('pointercancel',function(){st=null;});
})();
if(window.ResizeObserver){new ResizeObserver(function(){
if(chartsOpen&&trend&&$('plot').clientWidth + 'x' + $('plot').clientHeight!==drawnAt){draw();}}).observe($('plot'));}
var picBusy=false,sayT=0;
function chartSay(t,kind){var m=$('chartMsg');m.className='cmsg' +(kind?' ' + kind:'')+(t?' on':'');m.textContent=t||'';clearTimeout(sayT);if(t){sayT=setTimeout(function(){m.classList.remove('on');},5200);}}
var PIC_P=['fill','fill-opacity','stroke','stroke-width','stroke-opacity','stroke-dasharray','stroke-dashoffset','stroke-linecap','stroke-linejoin','opacity','font-size','font-weight','font-family','paint-order','text-anchor','stop-color','stop-opacity'];
function picInline(a,b){
var oa=[a].concat([].slice.call(a.querySelectorAll('*'))),ob=[b].concat([].slice.call(b.querySelectorAll('*')));
oa.forEach(function(n,i){
var m=ob[i];if(!m){return;}var cs=getComputedStyle(n);
PIC_P.forEach(function(p){var v=cs.getPropertyValue(p);if(v){m.setAttribute(p,v);}});
m.removeAttribute('class');m.removeAttribute('style');
});
}
function picText(ctx,t,x,y,font,color,align){ctx.font=font;ctx.fillStyle=color;ctx.textAlign=align||'left';ctx.fillText(t,x,y);}
function makePic(){
var svg=$('plot').querySelector('svg');
if(!svg||!window.XMLSerializer||!document.createElement('canvas').getContext){return Promise.reject(new Error('none'));}
var vb=(svg.getAttribute('viewBox')||'').split(/\s+/).map(Number),W=vb[2]||svg.clientWidth,H=vb[3]||svg.clientHeight;
var cl=svg.cloneNode(true);picInline(svg,cl);
[].slice.call(cl.querySelectorAll('*')).forEach(function(n){if(n.getAttribute('opacity')==='0'){n.parentNode.removeChild(n);}});
cl.setAttribute('xmlns','http://www.w3.org/2000/svg');cl.setAttribute('width',W);cl.setAttribute('height',H);
var xml=new XMLSerializer().serializeToString(cl);
var ink=getComputedStyle($('hV')).color,mute=getComputedStyle($('hL')).color,bg=getComputedStyle($('charts')).backgroundColor;if(!bg||/rgba(.*,s*0)/.test(bg)){bg='#ffffff';}
var items=$('mix').hidden?[]:[].slice.call($('mix').children).slice(0,9);
var P=20,HERO=92,LI=24,FOOT=34,sc=2,CW=W + P*2,CH=P + HERO + H + 10 + items.length*LI + FOOT;
var FF=(getComputedStyle(document.body).fontFamily||'')||'"Pretendard Variable", system-ui, sans-serif';
return new Promise(function(res,rej){
var img=new Image();
img.onload=function(){
try{
var c=document.createElement('canvas');c.width=CW*sc;c.height=CH*sc;
var x=c.getContext('2d');x.scale(sc,sc);
x.fillStyle=bg;x.fillRect(0,0,CW,CH);
picText(x,$('whatT').textContent + ' · ' + $('hL').textContent,P,P + 14,'600 13px ' + FF,mute);
picText(x,$('hV').textContent,P,P + 50,'800 32px ' + FF,ink);
picText(x,[].map.call($('hS').children,function(n){return n.textContent;}).join(' · '),P,P + 76,'500 13px ' + FF,mute);
x.drawImage(img,P,P + HERO,W,H);
var y=P + HERO + H + 10;
items.forEach(function(li){
var mk=li.querySelector('.mk'),nm=li.querySelector('.nm'),am=li.querySelector('.am'),pc=li.querySelector('.pc');
if(mk){x.fillStyle=getComputedStyle(mk).backgroundColor;x.fillRect(P,y + 6,10,10);}
picText(x,nm?nm.textContent:li.textContent,P +(mk?18:0),y + 15,'500 13px ' + FF,nm?ink:mute);
if(am){picText(x,am.textContent,CW - P -(pc&&pc.textContent?46:0),y + 15,'650 13px ' + FF,getComputedStyle(am).color,'right');}
if(pc&&pc.textContent){picText(x,pc.textContent,CW - P,y + 15,'500 13px ' + FF,mute,'right');}
y +=LI;
});
picText(x,'자산 기록 · ' + dlong(D.today)+ ' 만듦',P,CH - 14,'500 11px ' + FF,mute);
c.toBlob(function(b){if(b){res(b);}else{rej(new Error('blob'));}},'image/png');
}catch(e){rej(e);}
};
img.onerror=function(){rej(new Error('img'));};
img.src='data:image/svg+xml;charset=utf-8,' + encodeURIComponent(xml);
});
}
function cardFile(){
var d=cardD;if(!d){return Promise.reject(new Error('none'));}
return new Promise(function(res,rej){try{cardCanvas(360,450,3,d).toBlob(function(b){if(b){res(b);}else{rej(new Error('blob'));}},'image/png');}catch(e){rej(e);}});
}
function canShare(){try{return!!(navigator.canShare&&window.File&&navigator.canShare({files:[new File([''],'a.png',{type:'image/png'})]}));}catch(e){return false;}}
function sharePic(){
if(picBusy||!cardD){return;}var name='자산구성-' + cardD.ymd + '.png';picBusy=true;
cardFile().then(function(b){return navigator.share({files:[new File([b],name,{type:'image/png'})]});}).then(function(){picBusy=false;},function(e){picBusy=false;if(!e||e.name!=='AbortError'){chartSay('공유하지 못했어요','bad');}});
}
function savePic(){
if(picBusy||!trend){return;}
picBusy=true;
var card=cardOn()&&cardD;(card?cardFile():makePic()).then(function(blob){
picBusy=false;
var name=card?'자산구성-' + card.ymd + '.png':'자산그래프-' + D.today + '.png',a=document.createElement('a');
if('download' in a&&window.URL&&URL.createObjectURL){
var u=URL.createObjectURL(blob);a.href=u;a.download=name;document.body.appendChild(a);a.click();a.parentNode.removeChild(a);
setTimeout(function(){URL.revokeObjectURL(u);},30000);
buzz(12);chartSay('사진으로 저장했어요');return;
}
chartSay('이 브라우저는 그림 저장을 못 해요','bad');
},function(){picBusy=false;chartSay('그림을 만들지 못했어요','bad');});
};
$('chartBtn').onclick=openCharts;
document.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'){document.documentElement.removeAttribute('data-touch');}else{document.documentElement.setAttribute('data-touch','');}},true);
document.addEventListener('keydown',function(e){if(e.key==='Tab'){document.documentElement.removeAttribute('data-touch');}},true);
$('chartClose').onclick=function(){closeCharts(false);};
$('whatK').onclick=openWhat;
$('chartMore').onclick=function(){
if(!trend){return;}
popOpen('more','더보기',function(body){
var L=el('div','whL'),add=function(t,fn){var b=el('button','mi',t);b.type='button';b.onclick=function(){fn(b);};L.appendChild(b);};
var T=shownT||trend,d=T.dates[selGet()],oi=d&&optAt(d)?optIndex(d):-1,risky=edited&&mode==='edit'&&!(cur&&D.options[oi]===cur);
if(oi>=0){add(dshort(d)+ ' 기록 고치기',function(b){if(risky&&!edArmed){edArmed=true;b.textContent='적던 값 지우고 고치기';b.classList.add('danger');return;}popClose(true);editFromChart(oi);});}
add('목표 금액',function(){popClose(true);openGoal();});
if(view==='mix'&&tgArgs){add('목표 비율',function(){popClose(true);openTargets(tgArgs.names,tgArgs.pc);});}
add('만기·기념일 표시',function(){popClose(true);openDays();});
add('그림으로 저장',function(){popClose(true);savePic();});
body.appendChild(L);
});
};
document.addEventListener('keydown',function(e){if(chartsOpen&&e.key==='Escape'){closeCharts(false);}});
var CTRL=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
function memoClean(t){return String(t===null||t===undefined?'':t).replace(CTRL,' ').replace(/\s+/g,' ').trim().slice(0,40);}
function memoOf(date){var m=D&&D.memos&&typeof D.memos==='object'&&has(D.memos,date)?D.memos[date]:'';return typeof m==='string'?memoClean(m):'';}
function memoNow(){return cur&&typeof cur.memoNew==='string'?cur.memoNew:cur?memoOf(cur.date):'';}
function memoChanged(){return!!cur&&typeof cur.memoNew==='string'&&cur.memoNew!==memoOf(cur.date);}
function optIndex(date){var i=-1;if(D&&Array.isArray(D.options)){D.options.forEach(function(o,k){if(o.date===date){i=k;}});}return i;}
var popKind='',popKey='',popBack=null,popUnder=null;
function popSay(t,kind){var m=$('popMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function popOpen(kind,title,build){
if(popKind){popClose(true);}byeNow('pop');
popKind=kind;popBack=document.activeElement||null;
popUnder=chartsOpen?$('charts'):$('app');
$('popT').textContent=title;$('popBody').textContent='';$('popBtns').textContent='';popSay('');
$('popClose').hidden=kind==='mat'||kind==='gap';
$('pop').classList.toggle('bot',has(BOT,kind));$('pop').querySelector('.menuIn').style.removeProperty('transform');$('pop').querySelector('.menuIn').classList.remove('held','glide');
$('pop').setAttribute('data-k',kind);
build($('popBody'),$('popBtns'));popKey=leftKey(kind,title);leftBack(popKey,$('popBody'));
guardLater();unshut('pop');popUnder.setAttribute('aria-hidden','true');
setTimeout(function(){if(!popKind){return;}var f=$('pop').querySelector('input')||$('popClose');if(f){try{f.focus();}catch(x){}}},30);
}
var BOT={rest:1,gap:1,why:1,ask:1,keep:1,boxes:1,csv:1,dev:1,prob:1};
(function(){
[$('pop'),$('menu')].forEach(function(p){var box=p.querySelector('.menuIn'),st=null,tm=0;
var put=function(y){if(y){box.style.setProperty('transform','translateY(' + y.toFixed(1)+ 'px)');}else{box.style.removeProperty('transform');}};
var nowY=function(){try{return new DOMMatrix(getComputedStyle(box).transform).m42||0;}catch(x){return 0;}};
p.addEventListener('pointerdown',function(e){
if((p.id==='pop'&&!p.classList.contains('bot'))||p.classList.contains('hide')||!e.isPrimary||calm()||(e.target.closest&&(e.target.closest('button')||!e.target.closest('.menuHead, .grab')))){return;}
clearTimeout(tm);var y=nowY();box.classList.remove('glide');box.classList.add('held');put(y);st={id:e.pointerId,y0:e.clientY,b:y,on:Math.abs(y)>1,l:[[e.timeStamp,e.clientY]]};
});
p.addEventListener('pointermove',function(e){
if(!st||e.pointerId!==st.id){return;}var d=e.clientY - st.y0;
if(!st.on){if(Math.abs(d)<10){return;}st.on=true;st.y0 +=d>0?10:-10;d=e.clientY - st.y0;try{box.setPointerCapture(e.pointerId);}catch(x){}}
st.l.push([e.timeStamp,e.clientY]);if(st.l.length>6){st.l.shift();}
var y=st.b + d;put(y>=0?y:-40*(1 - 1 /(1 - y*0.55 / 40)));
});
var end=function(e){
if(!st||e.pointerId!==st.id){return;}var s=st;st=null;if(!s.on){box.classList.remove('held');return;}
var a=s.l[0],z=s.l[s.l.length - 1],v=e.type==='pointerup'&&z[0]>a[0]&&e.timeStamp - z[0]<80?(z[1]- a[1])/(z[0]- a[0]):0,y=nowY(),h=box.offsetHeight;
box.classList.add('glide');void box.offsetWidth;
if(e.type==='pointerup'&&y + v*160>h*0.4){box.classList.remove('glide');if(p.id==='menu'){closeMenu();}else if(popKind){popLeave();}}
else{put(0);tm=setTimeout(function(){box.classList.remove('glide');},380);}
};
p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);
});
})();
function popClose(quiet){
if(!popKind){return;}
popKind='';guardLater();shut('pop',function(){$('popBody').textContent='';$('popBtns').textContent='';},quiet);
if(popUnder&&!lockMode){popUnder.removeAttribute('aria-hidden');}popUnder=null;
var to=popBack;popBack=null;
if(!quiet&&to&&to.focus&&to.isConnected!==false&&to.offsetParent!==null){try{to.focus();}catch(x){}}
}
function popLeave(){if(popKind){leftKeep(popKey,$('popBody'));}popClose();}
$('popClose').onclick=popLeave;
$('pop').addEventListener('click',function(e){if(e.target===$('pop')){popLeave();}});
document.addEventListener('keydown',function(e){if(popKind&&e.key==='Escape'){e.stopPropagation();popClose();}},true);
function popBtn(text,cls,fn){var b=el('button',cls,text);b.type='button';b.onclick=fn;return b;}
function recSum(vals,date){
var t={tot:0,net:0,n:0};
allA().forEach(function(a,k){var v=num(vals[k]);if(v===null){return;}t.n++;t.tot +=v;t.net +=selfPart(a,v,date);});
return t;
}
function recList(){
if(!D){return[];}
var out=(Array.isArray(D.options)?D.options:[]).filter(function(o){return o&&o.recorded;}).map(function(o){return{date:o.date,vals:valsOf(o)};});
if(D.last&&D.last.date&&Array.isArray(D.last.values)&&!out.some(function(o){return o.date===D.last.date;})){out.push({date:D.last.date,vals:D.last.values});}
return out.filter(function(o){return o.vals.some(function(v){return num(v)!==null;});}).sort(function(a,b){return a.date<b.date?-1:1;});
}
var homeK=-1,homeArmed=false;
function canHome(){return!!D&&recList().length>0;}
function nextPick(){
if(!D||!Array.isArray(D.options)||!D.options.length){return -1;}
var pick=D.options.length - 1,due=-1;
D.options.forEach(function(o,i){if(o.date===D.next){pick=i;}if(!o.recorded&&!o.old&&o.date<=D.today){due=i;}});
return due>=0?due:pick;
}
function homeNow(){return homeList()[homeK]||{};}
function showHome(k){
var list=homeList();if(!list.length){return false;}if(mode==='load'||!mode){swapIn('0');}
if(typeof k==='string'){var want=k;k=-1;list.forEach(function(o,i){if(o.date===want){k=i;}});}
if(mode==='edit'&&cur){FLOW.leave(cur.date,edited);}
homeK=(typeof k!=='number'||k<0||k>=list.length)?list.length - 1:k;
busy=false;confirmArmed=false;earlyArmed=false;offArmed=false;edited=false;typing=false;homeArmed=false;
mode='home';stage='home';lastSave=null;cur=null;steps=[];at=0;selAt=-1;
var o=list[homeK],p=list[homeK - 1]||null,now=recSum(o.vals,o.date),was=p?recSum(p.vals,p.date):null;
setTitle(dnear(o.date),true);
$('dateBtn').setAttribute('aria-label',dlabel(o.date)+ ' 기록, 누르면 다른 날짜로 가요');
homeTag(o.live?'now':'rec',o.date);
doneBody(o.date,o.vals,was?now.net - was.net:null);
showBal(now.net,now.tot,was?now.net - was.net:null,was?now.tot - was.tot:null);
var dn2=$('rows').querySelector('.dn'),gap=netGap(o.date,now.net);
if(dn2&&gap){var gn=el('p','gapN','시트의 순자산은 ' + vF(gap)+ vU()+ '이에요. 시트 셈을 확인해 주세요');gn.id='gapN';dn2.appendChild(gn);}
var row=el('div','pair nav home');
var pk=nextPick(),dr=pk<0?null:draftOf(D.options[pk].date),go=navBtn(dr?'이어서 기록하기':'기록하기','save','homeGo',goInput);
go.disabled=pk<0;
if(pk>=0){
var gd=daysBetween(D.today,D.options[pk].date),late=!D.options[pk].recorded&&gd<0;if(late&&!dr){go.textContent=dshort(D.options[pk].date)+ ' 기록하기';}
go.setAttribute('aria-label',dlabel(D.options[pk].date)+(dr?' 이어서 기록하기, ' +(draftN(dr)?draftN(dr)+ '개 넣음':'메모 넣음'):' 기록하기')+(late?', ' + -gd + '일 지남':''));
}
dueLook(go,pk,dr);
var ms0=missed().filter(function(x){return pk<0||x.date!==D.options[pk].date;});
if(ms0.length){
var mb=el('button','missB','');mb.type='button';mb.id='missBtn';
mb.appendChild(el('span','','빠진 기록'));mb.appendChild(el('span','m2',dshort(ms0[0].date)+(ms0.length>1?' 외 ' +(ms0.length - 1):'')));
mb.setAttribute('aria-label','빠진 기록 ' + ms0.length + '개, ' + dshort(ms0[0].date)+ ' 채우기');
mb.onclick=function(){if(busy||stale){return;}say('');openDate(optIndex(ms0[0].date),null);};
var dn0=$('rows').querySelector('.dn');if(dn0){dn0.insertBefore(mb,dn0.firstChild);}
}
if(freshDev.length){
var fb=el('button','missB','');fb.type='button';fb.id='devBtn';fb.appendChild(el('span','','새로 로그인한 기기'));fb.appendChild(el('span','m2',devName(freshDev[0].dev)));
fb.onclick=function(){if(busy||stale){return;}openDevices();};var dn3=$('rows').querySelector('.dn');if(dn3){dn3.insertBefore(fb,dn3.firstChild);}
}
var dl=Object.keys(DR).sort().filter(function(d){return(pk<0||d!==D.options[pk].date)&&!!draftOf(d);}).pop();
if(dl){
var db=el('button','missB drB','');db.type='button';db.id='draftBtn';db.appendChild(el('span','','넣던 기록'));db.appendChild(el('span','m2',dshort(dl)));
db.setAttribute('aria-label',dlabel(dl)+ '에 넣던 기록 이어서 넣기');db.onclick=function(){if(busy||stale){return;}say('');openDate(optIndex(dl),null);};
var dn1=$('rows').querySelector('.dn');if(dn1){dn1.insertBefore(db,dn1.firstChild);}
}
row.appendChild(go);
$('btns').textContent='';$('btns').appendChild(row);
$('homeBtn').setAttribute('aria-current','page');
say(D.checks&&D.checks.length?'시트 점검: ' + D.checks.join(' / '):D.paused?PAUSED:(pk<0?'시트에 다음 날짜 줄이 없어요':''),'warn');
syncGuard();lookAfter(o);fitList();livePull();
return true;
}
function netGap(date,net){
if(!trend){return null;}var k=trend.dates.indexOf(date);return k<0||trend.net[k]===null||Math.abs(trend.net[k]- net)<=1?null:trend.net[k];
}
function homeStep(d){
if(mode!=='home'||busy||stale||!HA||FD.p>0){return;}
var x=HA.T.idx,j=x.indexOf(HA.k);haGo(x[Math.max(0,Math.min(x.length - 1,j + d))],0);
}
var swAt=0;
function swiped(){return Date.now()- swAt<400;}
function goInput(){
if(!D||busy||stale){return;}
var pk=nextPick();if(pk<0){say('시트에 다음 날짜 줄이 없어요','warn');return;}
say('');openDate(pk,null);
}
function goHome(){
if(!D||stale||busy||!canHome()){return;}
if(mode==='edit'&&edited&&DRAFT.can()){DRAFT.flush();}
else if(mode==='edit'&&edited&&!homeArmed){homeArmed=true;say('적은 값이 지워져요. 한 번 더 누르면 나가요','warn');return;}
say('');showHome();swapIn('B');
var ae=document.activeElement;if(!ae||ae===document.body||ae.isConnected===false){var f=$('homeGo');if(f&&!f.disabled){try{f.focus();}catch(x){}}}
}
$('homeBtn').onclick=goHome;
document.addEventListener('keydown',function(e){
if(mode!=='home'||lockMode||menuOpen||chartsOpen||mgOpen||dsOpen||popKind||qOpen||stale||busy){return;}
var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT')){return;}
if(e.key==='ArrowLeft'){e.preventDefault();homeStep(-1);}else if(e.key==='ArrowRight'){e.preventDefault();homeStep(1);}
});
var ORD_KEY='asset.order';
function ordGet(){try{var a=JSON.parse(pref(ORD_KEY,'[]'));return Array.isArray(a)?a.filter(function(n){return typeof n==='string'&&n.length<=80;}).slice(0,60):[];}catch(x){return[];}}
function ordSet(a){prefSet(ORD_KEY,a&&a.length?JSON.stringify(a.slice(0,60)):null);PREFS.mark('order');}
var PREFS=(function(){
var KEY={order:ORD_KEY,days:'asset.days'},tm=0,sending=false;
function owed(){return pref('asset.pfw','').split(',').filter(function(k){return has(KEY,k);});}
function setOwed(l){prefSet('asset.pfw',l.length?l.join(','):null);}
function mine(k){try{var a=JSON.parse(pref(KEY[k],'[]'));return Array.isArray(a)?a:[];}catch(x){return[];}}
function push(){
var l=owed();if(sending||!l.length||!D||D.__cache||!has(D,'prefs')||!authReady()){return;}
var o={};l.forEach(function(k){o[k]=mine(k);});var was=canon(o);sending=true;
call({action:'prefs',prefs:o}).then(function(res){
sending=false;if(!res.ok){if(res.error==='bad_request'){setOwed([]);}return;}
if(D&&res.data){D.prefs=res.data.prefs;remember(D);}setOwed(owed().filter(function(k){return l.indexOf(k)<0||canon(mine(k))!==canon(JSON.parse(JSON.stringify(o[k])));}));if(owed().length&&canon(o)!==was){push();}
});
}
return{
mark:function(k){var l=owed();if(l.indexOf(k)<0){l.push(k);}setOwed(l);clearTimeout(tm);tm=setTimeout(push,1200);},
take:function(d){
if(!d||!d.prefs||typeof d.prefs!=='object'){return;}var l=owed();
Object.keys(KEY).forEach(function(k){if(l.indexOf(k)>=0){return;}var v=d.prefs[k];if(Array.isArray(v)){prefSet(KEY[k],v.length?JSON.stringify(v):null);}else if(mine(k).length){l.push(k);}});
setOwed(l);if(l.length&&!d.__cache){clearTimeout(tm);tm=setTimeout(push,800);}
},
wipe:function(){clearTimeout(tm);[ORD_KEY,'asset.days','asset.pfw',ICO_KEY].forEach(function(k){prefSet(k,null);});}
};
})();
function ordSort(list,nameOf){
var r=Object.create(null);ordGet().forEach(function(n,i){if(r[n]===undefined){r[n]=i;}});
return list.map(function(x,i){var k=r[nameOf(x)];return{x:x,r:k===undefined?1e6 + i:k};}).sort(function(a,b){return a.r - b.r;}).map(function(p){return p.x;});
}
function reorder(){
if(mode==='home'){showHome(homeK);return;}
if(!steps.length||mode!=='edit'){return;}
var s0=steps[at],fresh=!steps.some(function(x){return x.touched;});steps=ordSort(steps.slice().sort(function(p,q){return p.k - q.k;}),function(s){return s.a.name;});at=fresh?0:Math.max(0,steps.indexOf(s0));
if(stage==='step'){showStep(at);}else if(stage==='review'){showReview();}
}
function openOrder(back){
if(!D||!Array.isArray(D.assets)){return;}
var base=function(){return D.assets.filter(function(a){return a.end===''||a.end>=D.today;}).map(function(a){return a.name;});};
var names=ordSort(base(),function(n){return n;});
popOpen('order','순서·아이콘',function(body,btns){
var ol=el('ol','ord');ol.id='ordList';body.appendChild(ol);
var paint=function(focusName){
ol.textContent='';
names.forEach(function(n,j){
var li=el('li','orow');
var ib=popBtn('','ghost oic',function(){openIcon(n);});ib.setAttribute('aria-label',nmOf(n)+ ' 아이콘 바꾸기, 지금 ' + AIC[icoOf(n)][0]);ib.appendChild(aIco(n));li.appendChild(ib);
li.appendChild(el('span','onm',nmOf(n)));
var gp=el('button','og');gp.type='button';gp.appendChild(gripIcon());
gp.setAttribute('aria-label',nmOf(n)+ ', ' +(j + 1)+ '번째. 끌거나 위아래 화살표로 옮겨요');
gp.addEventListener('keydown',function(e){
if(e.key!=='ArrowUp'&&e.key!=='ArrowDown'){return;}
e.preventDefault();move(j,e.key==='ArrowUp'?-1:1);
});
gp.addEventListener('pointerdown',function(e){dragStart(e,j,li,gp);});
gp.addEventListener('click',function(e){e.preventDefault();});
li.appendChild(gp);ol.appendChild(li);
if(n===focusName){setTimeout(function(){try{gp.focus();}catch(x){}},0);}
});
};
var commit=function(from,to){
if(to===from){paint('');return;}
var n=names.splice(from,1)[0];names.splice(to,0,n);
ordSet(names);paint(n);reorder();popSay(n + ' ' +(to + 1)+ '번째');
};
var move=function(j,d){
var t=j + d;if(t<0||t>=names.length){return;}
buzz(6);commit(j,t);
};
var dg=null;
var scroller=function(){for(var n=ol.parentNode;n&&n!==document.body;n=n.parentNode){if(n.classList&&(n.classList.contains('popB')||n.classList.contains('menuIn'))){return n;}}return null;};
var dragStart=function(e,j,li,gp){
if(dg||(e.pointerType==='mouse'&&e.button!==0)||!e.isPrimary){return;}
e.preventDefault();
var rows=Array.prototype.slice.call(ol.children),sc=scroller();
var h=rows.length>1?rows[1].offsetTop - rows[0].offsetTop:li.offsetHeight;
dg={from:j,to:j,li:li,rows:rows,h:h,y0:e.clientY,s0:sc?sc.scrollTop:0,sc:sc,y:e.clientY,id:e.pointerId,gp:gp,raf:0};
try{gp.setPointerCapture(e.pointerId);}catch(x){}
li.classList.add('drag');ol.classList.add('dragging');buzz(8);
gp.addEventListener('pointermove',dragMove);gp.addEventListener('pointerup',dragEnd);gp.addEventListener('pointercancel',dragCancel);
dg.raf=requestAnimationFrame(edge);
};
var place=function(){
var d=dg,dy=d.y - d.y0 +(d.sc?d.sc.scrollTop - d.s0:0),n=d.rows.length;
dy=Math.max(-d.from*d.h,Math.min((n - 1 - d.from)*d.h,dy));
if(d.li.style){d.li.style.setProperty('transform','translateY(' + dy.toFixed(1)+ 'px)');}
var to=Math.max(0,Math.min(n - 1,d.from + Math.round(dy / d.h)));
if(to!==d.to){d.to=to;buzz(4);}
d.rows.forEach(function(r,k){
if(k===d.from||!r.style){return;}
var sh=d.from<k&&k<=to?-d.h:to<=k&&k<d.from?d.h:0;
r.style.setProperty('transform',sh?'translateY(' + sh + 'px)':'none');
});
};
var dragMove=function(e){if(!dg||e.pointerId!==dg.id){return;}dg.y=e.clientY;place();};
var edge=function(){
if(!dg){return;}
if(dg.sc){
var r=dg.sc.getBoundingClientRect(),zone=48,v=0;
if(dg.y<r.top + zone){v=-Math.ceil((r.top + zone - dg.y)/ 6);}else if(dg.y>r.bottom - zone){v=Math.ceil((dg.y - r.bottom + zone)/ 6);}
if(v){var was=dg.sc.scrollTop;dg.sc.scrollTop=was + v;if(dg.sc.scrollTop!==was){place();}}
}
dg.raf=requestAnimationFrame(edge);
};
var cleanup=function(){
var d=dg;dg=null;cancelAnimationFrame(d.raf);
d.gp.removeEventListener('pointermove',dragMove);d.gp.removeEventListener('pointerup',dragEnd);d.gp.removeEventListener('pointercancel',dragCancel);
return d;
};
var dragEnd=function(e){
if(!dg||e.pointerId!==dg.id){return;}
dg.y=e.clientY;place();
var d=cleanup(),quiet=calm();
d.li.classList.remove('drag');d.li.classList.add('settle');
if(d.li.style){d.li.style.setProperty('transform','translateY(' +((d.to - d.from)*d.h)+ 'px)');}
if(d.to!==d.from){buzz(10);}
setTimeout(function(){ol.classList.remove('dragging');commit(d.from,d.to);},quiet?0:380);
};
var dragCancel=function(){
if(!dg){return;}
var d=cleanup();d.li.classList.remove('drag');d.li.classList.add('settle');
d.rows.forEach(function(r){if(r.style){r.style.setProperty('transform','none');}});
setTimeout(function(){ol.classList.remove('dragging');paint('');},calm()?0:260);
};
paint('');
if(back){setTimeout(function(){if(popKind!=='order'){return;}var k=names.indexOf(back),t=k>=0?ol.children[k]&&ol.children[k].firstChild:null;if(t){try{t.focus();}catch(x){}}},40);}
var row=el('div','pair');
row.appendChild(popBtn('시트 순서로','ghost',function(){ordSet(null);names=base();paint('');reorder();}));
row.appendChild(popBtn('확인','save',function(){popClose();}));
btns.appendChild(row);
});
}
function gripIcon(){var g=sv('svg',{viewBox:'0 0 20 20',width:20,height:20,'aria-hidden':'true',focusable:'false','class':'oi'});sv('path',{d:'M4 6.5h12M4 10h12M4 13.5h12'},g);return g;}
var ICO_KEY='asset.icons';
var AIC={
btc:['비트코인',[['circle',{cx:12,cy:12,r:8.5,'class':'c'}],['path',{'class':'ws',d:'M10.2 7.6v8.8M10.2 7.9h3a2 2 0 0 1 0 4h-3M10.2 11.9h3.5a2.25 2.25 0 0 1 0 4.5h-3.5M11.4 6.4v1.4M13.2 6.4v1.4M11.4 16.3v1.4M13.2 16.3v1.4'}],['path',{'class':'ws',d:'M6.4 9.6a6.2 6.2 0 0 1 2.2-2.8',opacity:'.6'}]]],
pig:['저금통',[['circle',{cx:12,cy:4.6,r:2.3,'class':'g'}],['path',{'class':'c',d:'M5 13.2c0-3.4 3.2-5.9 7.2-5.9 3.3 0 5.6 1.6 6.6 3.8l1.6.2v3.6l-1.7.4c-.5 1-1.3 1.9-2.3 2.5V20h-2.4v-1.5h-3.4V20H8.2v-2.2C6.2 16.7 5 15.1 5 13.2z'}],['path',{'class':'c',d:'M9.4 8.4 8.8 5.8l2.6 1.5z'}],['circle',{cx:14.6,cy:11.4,r:1,'class':'k'}],['circle',{cx:16.4,cy:13.6,r:1.1,'class':'w',opacity:'.55'}],['path',{'class':'ks',d:'M10.2 9.6h2.8'}],['path',{'class':'ks',d:'M5.1 12.4c-1.3-.3-1.6-1.6-.6-2'}]]],
bank:['은행',[['path',{'class':'c cr',d:'M4.4 9.6 12 4.6l7.6 5z'}],['circle',{cx:12,cy:7.8,r:1.1,'class':'w'}],['rect',{x:6,y:10.8,width:2.3,height:6.4,rx:1,'class':'c'}],['rect',{x:10.85,y:10.8,width:2.3,height:6.4,rx:1,'class':'c'}],['rect',{x:15.7,y:10.8,width:2.3,height:6.4,rx:1,'class':'c'}],['rect',{x:4.4,y:17.8,width:15.2,height:2.4,rx:1.2,'class':'c'}]]],
book:['통장',[['rect',{x:5.5,y:3.8,width:13,height:16.4,rx:2.6,'class':'c'}],['rect',{x:5.5,y:3.8,width:3.2,height:16.4,rx:1.6,'class':'k',opacity:'.16'}],['rect',{x:10.4,y:6.8,width:6,height:3.4,rx:1.2,'class':'w'}],['circle',{cx:11.9,cy:14.1,r:.95,'class':'k'}],['circle',{cx:15.1,cy:14.1,r:.95,'class':'k'}],['path',{'class':'ks',d:'M12.4 16.1q1.1.9 2.2 0'}]]],
house:['집',[['rect',{x:15.2,y:5.4,width:2.3,height:4.2,rx:.9,'class':'c'}],['path',{'class':'c cr',d:'M4.8 11.4 12 5.2l7.2 6.2V19a1.2 1.2 0 0 1-1.2 1.2H6A1.2 1.2 0 0 1 4.8 19z'}],['path',{'class':'w',d:'M12 17.8 9.8 15.7a1.35 1.35 0 0 1 2.2-1.6 1.35 1.35 0 0 1 2.2 1.6z'}]]],
shield:['방패',[['path',{'class':'c cr',d:'M12 3.8 18.6 6.4v5.1c0 4.1-2.8 7-6.6 8.7-3.8-1.7-6.6-4.6-6.6-8.7V6.4z'}],['path',{'class':'w',d:'m12 8.2 1.1 2.3 2.5.3-1.8 1.7.5 2.5-2.3-1.2-2.3 1.2.5-2.5-1.8-1.7 2.5-.3z'}]]],
sprout:['새싹',[['path',{'class':'ls',d:'M12 12.6V8.6'}],['path',{'class':'l',d:'M12 9.2C11.6 6.6 9.6 5.2 7 5.4c.2 2.6 2.2 4.2 5 3.8z'}],['path',{'class':'l',d:'M12 8.4c.4-2.4 2.3-3.8 4.9-3.6-.2 2.5-2.1 4-4.9 3.6z'}],['path',{'class':'c',d:'M7.2 13.6h9.6l-1.1 5.5a1.4 1.4 0 0 1-1.4 1.1H9.7a1.4 1.4 0 0 1-1.4-1.1z'}],['rect',{x:6.2,y:12.2,width:11.6,height:2.6,rx:1.3,'class':'c'}],['circle',{cx:10.6,cy:16.7,r:.85,'class':'k'}],['circle',{cx:13.4,cy:16.7,r:.85,'class':'k'}]]],
chart:['주식',[['rect',{x:5,y:13.2,width:3.6,height:6.6,rx:1.4,'class':'c',opacity:'.5'}],['rect',{x:10.2,y:10.4,width:3.6,height:9.4,rx:1.4,'class':'c',opacity:'.75'}],['rect',{x:15.4,y:7.4,width:3.6,height:12.4,rx:1.4,'class':'c'}],['path',{'class':'ks',d:'M4.8 10.4 8.8 7l3 2 5.2-4.6M14.4 4.2h2.8V7'}]]],
dollar:['달러',[['circle',{cx:12,cy:12,r:8.5,'class':'c'}],['path',{'class':'ws',d:'M14.6 8.9c-.5-.9-1.5-1.4-2.6-1.4-1.5 0-2.6.8-2.6 2s1.1 1.7 2.6 2 2.7.8 2.7 2.1-1.2 2.1-2.7 2.1c-1.2 0-2.2-.5-2.7-1.5M12 6.2v1.3M12 16.5v1.3'}]]],
wallet:['지갑',[['rect',{x:6.4,y:4.2,width:9.4,height:4.4,rx:1,'class':'l'}],['rect',{x:4,y:6.8,width:16,height:12.8,rx:3,'class':'c'}],['rect',{x:4,y:6.8,width:16,height:3.4,rx:1.7,'class':'k',opacity:'.14'}],['rect',{x:14,y:11.6,width:6.8,height:4.4,rx:2.2,'class':'w'}],['circle',{cx:16.5,cy:13.8,r:1,'class':'k'}]]],
gold:['금',[['path',{'class':'c cr',d:'M4 19.4l1.7-4.6h5l1.7 4.6z'}],['path',{'class':'c cr',d:'M11.6 19.4l1.7-4.6h5l1.7 4.6z'}],['path',{'class':'c cr',d:'M7.8 13.4l1.7-4.6h5l1.7 4.6z'}],['path',{'class':'ws',d:'M10.6 11.6l.6-1.4',opacity:'.8'}],['path',{'class':'g',d:'m18.6 3.8.55 1.45 1.45.55-1.45.55-.55 1.45-.55-1.45-1.45-.55 1.45-.55z'}]]],
umbrella:['우산',[['path',{'class':'ks',d:'M12 12.2v5.8a1.8 1.8 0 0 1-3.6 0M12 4.4V3'}],['path',{'class':'c cr',d:'M3.8 12.4a8.2 8.2 0 0 1 16.4 0c-.9-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.8-.9-2-.9-2.8 0-.9-.9-2.2-.9-3.2 0z'}]]],
car:['자동차',[['path',{'class':'c cr',d:'M3.6 15.2v-2.4l2-4.2a2 2 0 0 1 1.8-1.2h9.2a2 2 0 0 1 1.8 1.2l2 4.2v2.4a1.2 1.2 0 0 1-1.2 1.2H4.8a1.2 1.2 0 0 1-1.2-1.2z'}],['path',{'class':'w',d:'M7.3 11.6l1.3-2.7h6.8l1.3 2.7z'}],['circle',{cx:7.6,cy:16.6,r:2,'class':'k'}],['circle',{cx:16.4,cy:16.6,r:2,'class':'k'}]]],
heart:['하트',[['path',{'class':'c cr',d:'M12 19.6 5.3 13.1a4.1 4.1 0 0 1 6.7-4.7 4.1 4.1 0 0 1 6.7 4.7z'}],['circle',{cx:8.6,cy:11.4,r:1.1,'class':'w',opacity:'.7'}]]],
star:['별',[['path',{'class':'c cr',d:'m12 3.8 2.4 4.9 5.4.8-3.9 3.8.9 5.4L12 16.1 7.2 18.7l.9-5.4-3.9-3.8 5.4-.8z'}],['circle',{cx:10.5,cy:11.4,r:.85,'class':'k'}],['circle',{cx:13.5,cy:11.4,r:.85,'class':'k'}],['path',{'class':'ks',d:'M11 13.4q1 .8 2 0'}]]]
};
var AIC_ORDER=['btc','pig','bank','book','chart','sprout','shield','house','dollar','gold','wallet','umbrella','car','heart','star'];
var AIC_GUESS=[[/비트|btc|코인|이더|eth|가상\s*자산|암호\s*화폐|crypto/i,'btc'],[/적금|저금|^저축/,'pig'],[/예금|정기|은행|뱅크|bank|파킹|cma/i,'bank'],
[/청약|주택|아파트|부동산|전세|월세|보증금|집/,'house'],[/공제|군인|교원/,'shield'],[/도약|청년|isa|irp|연금|노후|퇴직/i,'sprout'],
[/주식|etf|펀드|증권|투자|나스닥|s&p|코스피|미국/i,'chart'],[/통장|계좌|입출금|월급|생활비/,'book'],[/외화|달러|usd|엔화|유로|환전/i,'dollar'],
[/현금|지갑|비상금|용돈/,'wallet'],[/^금($|[\s(·]|현물|통장|투자)|금괴|금현물|골드|gold|실버/i,'gold'],[/보험/,'umbrella'],[/자동차|차량|^차$/,'car'],[/부모|가족|엄마|아빠|선물/,'heart']];
function icoGuess(n){n=String(n||'');for(var i=0;i<AIC_GUESS.length;i++){if(AIC_GUESS[i][0].test(n)){return AIC_GUESS[i][1];}}return 'star';}
function icoMap(){try{var o=JSON.parse(pref(ICO_KEY,'{}'));return o&&typeof o==='object'&&!Array.isArray(o)?o:{};}catch(x){return{};}}
function icoPicked(n){var m=icoMap();return has(m,n)&&typeof m[n]==='string'&&has(AIC,m[n])?m[n]:'';}
function icoOf(n){return icoPicked(n)||icoGuess(n);}
function icoSet(n,id){
var m=icoMap(),o={},k=0;
Object.keys(m).forEach(function(x){if(k<59&&x!==n&&x.length<=60&&typeof m[x]==='string'&&has(AIC,m[x])){o[x]=m[x];k++;}});
if(id&&has(AIC,id)&&String(n).length<=60){o[n]=id;}
prefSet(ICO_KEY,Object.keys(o).length?JSON.stringify(o):null);
}
function icoSvg(id){
var d=AIC[has(AIC,id)?id:'star'],g=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true',focusable:'false'});
d[1].forEach(function(p){sv(p[0],p[1],g);});
return g;
}
function aIco(name,extra){var id=icoOf(name),sp=el('span','aic ai-' + id +(extra?' ' + extra:''));sp.setAttribute('aria-hidden','true');sp.appendChild(icoSvg(id));return sp;}
function openIcon(name){
var lab=function(id){return AIC[id][0];};
popOpen('icon',name + ' 아이콘',function(body,btns){
var grid=el('div','icoG');grid.setAttribute('role','group');grid.setAttribute('aria-label',name + ' 아이콘 고르기');body.appendChild(grid);
var paint=function(pop){
var nowId=icoOf(name);grid.textContent='';
AIC_ORDER.forEach(function(id){
var b=popBtn('','icoB' +(id===nowId?' on':'')+(id===pop?' pop':''),function(){icoSet(name,id===icoGuess(name)?null:id);buzz(6);paint(id);repaintIcons();popSay(lab(id)+ '(으)로 바꿨어요');var f=grid.querySelector('.on');if(f){try{f.focus();}catch(x){}}});
b.setAttribute('aria-pressed',id===nowId?'true':'false');b.setAttribute('aria-label',lab(id)+(id===icoGuess(name)?', 이름에 맞는 것':''));
var t=el('span','aic ai-' + id);t.setAttribute('aria-hidden','true');t.appendChild(icoSvg(id));b.appendChild(t);grid.appendChild(b);
});
};
paint('');
var row=el('div','pair');
row.appendChild(popBtn('이름대로','ghost',function(){icoSet(name,null);buzz(6);paint(icoGuess(name));repaintIcons();popSay('이름에 맞는 ' + lab(icoGuess(name))+ '(으)로 돌려놨어요');}));
row.appendChild(popBtn('확인','save',function(){openOrder(name);}));
btns.appendChild(row);
});
setTimeout(function(){var f=document.querySelector('#pop .icoB.on');if(f&&popKind==='icon'){try{f.focus();}catch(x){}}},40);
}
function repaintIcons(){
if(stage==='step'&&steps.length){var o=document.querySelector('#card .an .aic');if(o&&o.parentNode){o.parentNode.replaceChild(aIco(steps[at].a.name),o);}}
else if(stage==='review'){showReview();}
else if(stage==='home'){showHome(homeK);}
}
function openMemo(){
if(!cur||busy){return;}
popOpen('memo',dshort(cur.date)+ ' 메모',function(body,btns){
var inp=el('input','gin');inp.id='memoIn';inp.setAttribute('aria-label','메모 한 줄, 40자까지');inp.placeholder='예: 보너스 들어옴';inp.type='text';inp.maxLength=40;inp.setAttribute('maxlength','40');inp.autocomplete='off';inp.setAttribute('autocomplete','off');inp.setAttribute('enterkeyhint','done');
inp.value=memoNow();body.appendChild(inp);
var hint=el('p','ghint','');hint.id='memoHint';body.appendChild(hint);
var paint=function(){var t=memoClean(inp.value);hint.textContent=t.length + '/40';};
inp.addEventListener('input',paint);paint();
var ok=function(){cur.memoNew=memoClean(inp.value);edited=true;confirmArmed=false;earlyArmed=false;buzz(8);popClose(true);showReview();try{$('memoRow').focus();}catch(x){}};
inp.addEventListener('keydown',function(e){if(e.key!=='Enter'){return;}e.preventDefault();if(e.isComposing){ var once=function(){inp.removeEventListener('compositionend',once);setTimeout(ok,0);};inp.addEventListener('compositionend',once);return;}ok();});
var row=el('div','pair gb');
if(memoNow()){row.appendChild(popBtn('지우기','ghost danger',function(){inp.value='';ok();}));}
row.appendChild(popBtn('확인','save',ok));
btns.appendChild(row);
});
}
function flowSet(n,date){return FL[date]&&has(FL[date],n)?FL[date][n]:null;}
function autoFlow(a,p,v,from,date){return RULES.autoFlow(a,p,v,from,date,GP[from + '>' + date]);}
function flowOf(a,p,v,from,date){
var f=flowSet(a.name,date);return f!==null?f:autoFlow(a,p,v,from,date);
}
function splitA(date){
var o=optAt(date);if(!o||!o.prev||typeof o.prev.date!=='string'||!YMD.test(o.prev.date)){return null;}
var vv=valsOf(o),pp=valsOf(o.prev),out=[];
allA().forEach(function(a,k){
var v=num(vv[k]),p=num(pp[k]);if(v===null&&p===null){return;}
var f=flowOf(a,p,v,o.prev.date,date),q=RULES.split(a,p,v,o.prev.date,date,f);
out.push({a:a,p:p,v:v,raw:(v||0)-(p||0),f:f,chg:q.chg,dep:q.dep,shr:q.shr,mkt:q.mkt});
});
return out;
}
function split(date,change){
if(change===null||change===undefined||!isFinite(change)){return null;}
var l=splitA(date);if(!l){return null;}
var dep=Math.round(l.reduce(function(t,x){return t + x.dep;},0)),shr=Math.round(l.reduce(function(t,x){return t + x.shr;},0));
return{dep:dep,shr:shr,mkt:Math.round(change)- dep - shr,change:Math.round(change)};
}
function openFlow(a,p,v,date,after){
var from=(optAt(date)&&optAt(date).prev||(cur&&cur.date===date?prevOf(cur):null)||{}).date||'',auto=from?autoFlow(a,p,v,from,date):0;
var raw=v -(p||0),was=flowSet(a.name,date),cur0=was!==null?was:auto,neg=cur0<0||(was===null&&!auto&&raw<0);
popOpen('flow','넣은 돈',function(body,btns){
var hd=el('div','flH');hd.appendChild(aIco(a.name));hd.appendChild(el('b','',nmOf(a.name)));hd.appendChild(el('span',cls(raw),signed(raw)));body.appendChild(hd);
var sg=el('div','unit flS');sg.setAttribute('role','group');sg.setAttribute('aria-label','넣었는지 뺐는지');body.appendChild(sg);
var inp=document.createElement('input');inp.type='text';inp.inputMode='numeric';inp.className='gin';inp.id='flowIn';inp.autocomplete='off';inp.placeholder='0';inp.setAttribute('aria-label','그사이 넣거나 뺀 돈, 원');setVal(inp,was===null?(auto?Math.abs(auto):null):Math.abs(was));
var rs=el('div','flR');rs.id='flowRs';rs.setAttribute('aria-live','polite');
var now=function(){var x=readVal(inp)||0;return neg?-x:x;};
var paint=function(){
sg.textContent='';[[false,'넣은 돈'],[true,'뺀 돈']].forEach(function(z){var b=el('button','',z[1]);b.type='button';b.setAttribute('aria-pressed',neg===z[0]?'true':'false');b.onclick=function(){if(neg===z[0]){return;}neg=z[0];buzz(6);paint();};sg.appendChild(b);});
rs.textContent='';var m=raw - now();rs.appendChild(el('span','','시세·이자'));rs.appendChild(el('b',cls(m),m?signed(m):'0'));
};
inp.addEventListener('input',function(){setVal(inp,readVal(inp));try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(x){}paint();});
body.appendChild(inp);
var qk=el('div','flQ');var all=el('button','kb','전부 ' +(raw<0?'뺀 돈':'넣은 돈'));all.type='button';all.id='flowAll';all.onclick=function(){neg=raw<0;setVal(inp,Math.abs(raw));buzz(6);paint();};qk.appendChild(all);body.appendChild(qk);
body.appendChild(rs);paint();
if(!FLOW.can()&&!FLOW.synced()){popSay('앱 잠금이 꺼져 있어서 앱을 닫으면 지워져요','warn');}
var done=function(x){FLOW.set(date,a.name,x);buzz(12);popClose(true);after();};
inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();done(now());}});
var row=el('div','pair');if(was!==null){row.appendChild(popBtn('지우기','ghost',function(){done(null);}));}
var ok=popBtn('확인','save',function(){done(now());});ok.id='flowOk';row.appendChild(ok);btns.appendChild(row);
});
}
function canFlow(a,p,v){return p!==null&&v!==null&&!!p&&!!v&&p!==v&&!kindOf(a).all;}
function endGain(name,p,date){var f=flowSet(name,date);return f===null?0:-f - p;}
function setGain(name,p,date,gain){var f=gain?RULES.endFlow(p,gain):null;if(flowSet(name,date)!==f){FLOW.set(date,name,f);}}
function openGain(a,p,date,after){
popOpen('flow','받은 이자·지원금',function(body,btns){
var hd=el('div','flH');hd.appendChild(aIco(a.name));hd.appendChild(el('b','',nmOf(a.name)));hd.appendChild(el('span','',fmt(p)));body.appendChild(hd);
var inp=document.createElement('input'),g0=endGain(a.name,p,date);inp.type='text';inp.inputMode='numeric';inp.className='gin';inp.id='gainIn';inp.autocomplete='off';inp.placeholder='0';inp.setAttribute('aria-label','원금 말고 더 받은 돈, 원');setVal(inp,g0||null);
inp.addEventListener('input',function(){setVal(inp,readVal(inp));try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(x){}});
body.appendChild(inp);var done=function(){setGain(a.name,p,date,readVal(inp)||0);buzz(12);popClose(true);after();};
inp.addEventListener('keydown',function(e){if(e.key==='Enter'&&!e.isComposing){e.preventDefault();done();}});
var ok=popBtn('확인','save',done);ok.id='gainOk';btns.appendChild(ok);
});
}
function askList(){
var moved=matTo();
return steps.filter(function(s){
return s.touched&&!!s.prevDate&&canFlow(s.a,s.prev,s.v)&&!moved[s.a.name]&&flowSet(s.a.name,cur.date)===null&&RULES.askMore(s.a,s.prev,s.v,dueOf(s));
});
}
function askMore(){
var l=askList();if(!l.length){return false;}
var d=cur.date,paint=function(){
popOpen('ask','더 넣은 돈이 있나요?',function(body,btns){
var any=false;
l.forEach(function(s){
var f=flowSet(s.a.name,d),b=el('button','mi gapI','');b.type='button';if(f){any=true;}
b.appendChild(aIco(s.a.name));b.appendChild(el('span','mt',nmOf(s.a.name)));b.appendChild(el('span','gapV',f?(f<0?'뺀 돈 ':'넣은 돈 ')+ short(Math.abs(f)):(dueOf(s)?'예상보다 ':'')+ signed(s.v - s.prev - dueOf(s))));
sv('path',{d:'M6 3.5 10.5 8 6 12.5'},sv('svg',{viewBox:'0 0 16 16','class':'mr','aria-hidden':'true'},b));
b.setAttribute('aria-label',nmOf(s.a.name)+ ', ' + signed(s.v - s.prev)+(f?', 넣은 돈 ' + fmt(f):'')+ '. 누르면 넣은 돈을 적어요');
b.onclick=function(){openFlow(s.a,s.prev,s.v,d,paint);};body.appendChild(b);
});
var ok=popBtn(any?'저장':'없어요','save',function(){l.forEach(function(s){if(flowSet(s.a.name,d)===null){FLOW.set(d,s.a.name,autoFlow(s.a,s.prev,s.v,s.prevDate,d));}});popClose(true);onSave();});ok.id='askOk';btns.appendChild(ok);
});
};
paint();return true;
}
function matTo(){
var o=Object.create(null);Object.keys(matDone).forEach(function(n){matDone[n].rows.forEach(function(r){if(r.to&&r.to.charAt(0)!=='-'&&r.amt){o[r.to]=(o[r.to]||0)+ r.amt;}});});return o;
}
function matFlow(){
var t=matTo();steps.forEach(function(s){if(t[s.a.name]&&canFlow(s.a,s.prev,s.v)&&flowSet(s.a.name,cur.date)===null){FLOW.set(cur.date,s.a.name,t[s.a.name]+ dueOf(s));}});
matList().forEach(function(m){var d=matDone[m.a.name];if(d){setGain(m.a.name,m.pv,cur.date,d.gain||0);}});
}
function sumStrip(date,chg){
var q=split(date,chg);if(!q){return null;}
var b=el('button','sumS');b.type='button';b.id='sumS';
b.classList.toggle('four',!!q.shr);
[['지난번보다',q.change],['넣은 돈',q.dep]].concat(q.shr?[['몫 바뀜',q.shr]]:[],[['시세·이자',q.mkt]]).forEach(function(z){var c=el('span','sumC');c.appendChild(el('span','sumK',z[0]));c.appendChild(el('b',hid()?'':cls(z[1]),hid()?DASH_S:z[1]?hSH(z[1]):'0'));b.appendChild(c);});
b.setAttribute('aria-label','순자산이 지난번보다 ' +(q.change?hS(q.change):'그대로')+ ', 넣은 돈 ' +(q.dep?hS(q.dep):'없음')+(q.shr?', 몫이 바뀌어 달라진 돈 ' + hS(q.shr):'')+ ', 시세와 이자 ' +(q.mkt?hS(q.mkt):'없음')+ '. 누르면 자산마다 봐요');
b.onclick=function(){openWhy(date,chg);};return b;
}
function partTable(body,l,tap){
l=l.filter(function(x){return Math.round(x.chg)||Math.round(x.dep||0)||Math.round(x.mkt||0);}).sort(function(x,y){return Math.abs(y.chg)- Math.abs(x.chg);});
if(!l.length){body.appendChild(el('p','popP','바뀐 자산이 없어요'));return;}
var full=l[0].dep!==undefined,shr=l.some(function(x){return Math.round(x.shr||0);}),cols=full?[['넣은 돈','dep']].concat(shr?[['몫 바뀜','shr']]:[],[['시세·이자','mkt']]):[['',''],['바뀐 돈','chg']];
var row=function(c,tag){return el(tag||'div','whR' +(cols.length>2?' w3':'')+ c);},hd=row(' whH');[['','']].concat(cols).forEach(function(t){hd.appendChild(el('span','',t[0]));});hd.setAttribute('aria-hidden','true');body.appendChild(hd);
var box=el('div','whL');body.appendChild(box);
l.forEach(function(x){
var go=tap?tap(x):null,r=row('',go?'button':'div'),n=el('span','whN'),say=nmOf(x.a.name);
n.appendChild(aIco(x.a.name));n.appendChild(el('span','whT',nmOf(x.a.name)));r.appendChild(n);
cols.forEach(function(c){if(!c[1]){r.appendChild(el('span','whV',''));return;}var z=Math.round(x[c[1]]||0);say +=', ' + c[0]+ ' ' +(z?hS(z):'0');r.appendChild(el('span','whV ' +(hid()?'':cls(z)),hid()?DASH_S:z?hSH(z):'0'));});
if(go){r.type='button';r.classList.add('can');r.setAttribute('aria-label',say + '. 누르면 고쳐요');r.onclick=go;}else{r.setAttribute('role','group');r.setAttribute('aria-label',say);}
box.appendChild(r);
});
}
function openParts(title,l){popOpen('why',title,function(body){partTable(body,l,null);});}
function openWhy(date,chg){
var again=function(){if(mode==='done'&&lastSave){var o=$('sumS'),nb=sumStrip(date,chg);if(o&&nb){o.replaceWith(nb);}}openWhy(date,chg);};
popOpen('why','무엇이 바뀌었는지',function(body){body.appendChild(el('p','popP whyD',dlong(date)+ wroteText(date)));
partTable(body,splitA(date)||[],function(x){
if(x.v===null&&x.p>0&&x.a.end){return function(){openGain(x.a,x.p,date,again);};}
return canFlow(x.a,x.p,x.v)?function(){openFlow(x.a,x.p,x.v,date,again);}:null;
});
});
}
function prevFix(T,k){for(var j=k - 1;j>=0;j--){if(!T.est[j]&&T.net[j]!==null){return j;}}return -1;}
var edArmed=false;
function barRows(list,rows){
var mx=rows.reduce(function(m,r){return Math.max(m,Math.abs(r.d||0));},0);
rows.forEach(function(r,j){
var li=el('li','bx ' + r.k);
if(r.k==='as'){li.appendChild(aIco(r.name));}else{var m=el('i','mk sq flat');m.setAttribute('aria-hidden','true');li.appendChild(m);}
li.appendChild(el('span','nm',r.k==='as'?nmOf(r.name):r.name));
var tr=el('span','btr'),bar=el('i','bb ' +(r.d>0?'up':r.d<0?'down':'flat'));
bar.setAttribute('aria-hidden','true');
var w=mx>0?Math.max(r.d?4:0,Math.round(Math.abs(r.d)/ mx*1000)/ 10):0;
if(bar.style){bar.style.setProperty('--w',String(w / 2));}
tr.appendChild(bar);li.appendChild(tr);
li.appendChild(el('span','am ' +(r.d>0?'up':r.d<0?'down':''),r.d?vSH(r.d):'0'));
li.setAttribute('aria-label',(r.k==='as'?nmOf(r.name):r.name)+ ' ' +(r.d?vS(r.d)+ vU():'변화 없음'));
if(li.style){li.style.setProperty('--i',String(j));}
list.appendChild(li);
});
}
function editFromChart(oi){
if(busy||!D||!D.options[oi]){return;}
var same=cur&&D.options[oi]===cur&&mode==='edit';
edArmed=false;closeCharts(false);
setTimeout(function(){
if(same){showReview();}else{lastSave=null;wantReview=true;openDate(oi);}
},120);
}
function yearFrom(y){return y + '-01-01';}
function yearOf(d){var y=parts(d).y;return d===yearFrom(y)?y - 1:y;}
function yearFx(){var o=[];if(trend){trend.dates.forEach(function(d,k){if(!trend.est[k]&&trend.net[k]!==null){o.push(k);}});}return o;}
function yearSpan(fx,y){
var T=trend,b=-1,e=-1;fx.forEach(function(k){if(T.dates[k]<=yearFrom(y)){b=k;}if(yearOf(T.dates[k])===y){if(b<0){b=k;}e=k;}});
return e>b&&b>=0?[b,e]:null;
}
function yearList(){var fx=yearFx(),o=[];if(fx.length){for(var y=yearOf(trend.dates[fx[0]]);y<=yearOf(trend.dates[fx[fx.length - 1]]);y++){if(yearSpan(fx,y)){o.push(y);}}}return o;}
function yearSum(y){
var T=trend,fx=yearFx(),sp=yearSpan(fx,y);if(!sp){return null;}
var b=sp[0],e=sp[1],chg=T.net[e]- T.net[b],r={y:y,from:T.dates[b],to:T.dates[e],chg:chg,pct:T.net[b]>0?chg / T.net[b]*100:null,dep:0,shr:0,mkt:0,by:Object.create(null),sp:false,best:-1,avg:perMonth(chg,dayN(T,b,e)),gain:[]};
fx.forEach(function(k){
if(k<=b||k>e){return;}
var p=prevFix(T,k),s=p>=0?split(T.dates[k],T.net[k]- T.net[p]):null;
if(s){r.dep +=s.dep;r.shr +=s.shr;r.mkt +=s.mkt;r.sp=true;splitA(T.dates[k]).forEach(function(x){partAdd(r.by,x);});}
if(p>=0&&dayN(T,p,k)>=27&&T.month[k]!==null&&(r.best<0||monBar(T,k)>monBar(T,r.best))){r.best=k;}
});
var g=Object.keys(r.by).map(function(n){return{name:n,d:Math.round(r.by[n].mkt)};}).sort(function(u,v){return v.d - u.d;});
r.gain=g.filter(function(q){return q.d>0;}).slice(0,2);r.lost=g.filter(function(q){return q.d<0;}).slice(-1);
return r;
}
function openYear(){
if(!D){return;}
var go=function(){
var ys=yearList(),last=ys[ys.length - 1],y=last;
if(parts(D.today).m===1&&ys.indexOf(parts(D.today).y - 1)>=0){y=parts(D.today).y - 1;}
popOpen('year','돌아보기',function(body,btns){
var paint=function(){
var r=ys.length?yearSum(y):null;body.textContent='';$('popT').textContent=r?y + '년':'돌아보기';
if(!r){body.appendChild(el('p','popP','기록이 더 필요해요'));return;}
if(ys.length>1){
var g=el('div','unit yrU');g.setAttribute('role','group');g.setAttribute('aria-label','해 고르기');
ys.slice(-4).forEach(function(q){var b=el('button','',String(q));b.type='button';b.setAttribute('aria-pressed',q===y?'true':'false');b.onclick=function(){if(q===y){return;}y=q;buzz(6);paint();body.querySelector('[aria-pressed="true"]').focus();};g.appendChild(b);});
body.appendChild(g);
}
body.appendChild(el('p','yrV ' + cls(r.chg),(r.chg===0?'±0':vS(r.chg))+ vU()));
if(r.pct!==null){body.appendChild(el('p','yrS ' + cls(r.chg),(r.pct>=0?'+':'−')+ Math.abs(Math.round(r.pct*10)/ 10)+ '%'));}
var dl=el('ul','yrL');
var add=function(k,v,c){var li=el('li','');li.appendChild(el('span','k',k));li.appendChild(el('span','v' +(c?' ' + c:''),v));dl.appendChild(li);};
if(r.sp){add('넣은 돈',vSH(r.dep),cls(r.dep));if(r.shr){add('몫 바뀜',vSH(r.shr),cls(r.shr));}add('시세·이자',r.mkt===0?'0':vSH(r.mkt),cls(r.mkt));}
if(r.avg!==null){add('한 달 평균',vSH(r.avg),cls(r.avg));}
var bv=r.best>=0?monBar(trend,r.best):0;if(bv>0){add('최고',parts(addDays(trend.dates[r.best],-1)).m + '월 ' + vSH(bv),cls(bv));}
[[r.gain,'번 자산'],[r.lost,'잃은 자산']].forEach(function(z){if(z[0].length){add(z[1],z[0].map(function(q){return nmOf(q.name)+ ' ' + vSH(q.d);}).join('\n'),'');}});
body.appendChild(dl);
};
paint();
btns.appendChild(popBtn('그래프 보기','save',function(){popClose(true);if(!chartsOpen){openCharts('trend');}else{goView('trend',false);}}));
});
};
if(trend){go();return;}
getTrend().then(go);
}
function targetsNow(){var t=D&&D.targets&&typeof D.targets==='object'&&!Array.isArray(D.targets)?D.targets:{};var o=Object.create(null);Object.keys(t).forEach(function(k){var n=t[k];if(typeof n==='number'&&isFinite(n)&&n>0&&n<=100){o[k]=Math.round(n);}});return o;}
var tgBusy=false;
function openTargets(names,nowPc){
if(!D){return;}
names=names.filter(function(n){return typeof n==='string'&&n.length>0&&n.length<=80;}).slice(0,12);
var cur0=targetsNow();
popOpen('targets','분류별 목표 비율',function(body,btns){
var ul=el('ul','tgL'),ins=[];
names.forEach(function(n,j){
var li=el('li',''),lab=el('label','tnm',n);lab.setAttribute('for','tg' + j);li.appendChild(lab);
li.appendChild(el('span','tnow','지금 ' +(nowPc[n]!==undefined?nowPc[n]:0)+ '%'));
var inp=el('input','tin');inp.id='tg' + j;inp.type='text';inp.setAttribute('inputmode','numeric');inp.setAttribute('maxlength','3');inp.setAttribute('autocomplete','off');inp.setAttribute('aria-label',n + ' 목표 비율(%)');
inp.value=cur0[n]!==undefined?String(cur0[n]):'';li.appendChild(inp);li.appendChild(el('span','tu','%'));
inp.addEventListener('input',function(){inp.value=inp.value.replace(/[^0-9]/g,'').slice(0,3);paint();});
ins.push({n:n,i:inp});ul.appendChild(li);
});
body.appendChild(ul);
var sum=el('p','ghint','');sum.id='tgSum';body.appendChild(sum);
var read=function(){var o={},s=0,bad=false;ins.forEach(function(x){if(x.i.value===''){return;}var v=parseInt(x.i.value,10);if(!(v>=0&&v<=100)){bad=true;return;}if(v>0){o[x.n]=v;s +=v;}});return{o:o,s:s,bad:bad||s>100};};
var paint=function(){var r=read();sum.textContent='합계 ' + r.s + '%' +(r.s>100?' · 100%를 넘어요':r.s<100&&r.s>0?' · ' +(100 - r.s)+ '% 남음':'');sum.className='ghint' +(r.s>100?' bad':'');};
paint();
var send=function(o){
if(tgBusy){return;}
if(whenFresh({kind:'targets',fn:function(){if(popKind==='targets'){send(o);}}})){popSay('새 값 받는 중');return;}
tgBusy=true;popSay('정하는 중');
var run=function(){
call({action:'targets',targets:o}).then(function(res){
tgBusy=false;
if(!res.ok){
if(AUTH_ERR.test(res.error)){popClose(true);handleFail(res,function(){openTargets(names,nowPc);});return;}
popSay(res.error==='unknown_action'?'서버를 새 버전으로 올리면 목표 비율을 정할 수 있어요.':failText(res),'bad');buzz([20,60,20]);return;
}
D.targets=res.data&&res.data.targets&&typeof res.data.targets==='object'?res.data.targets:o;remember(D);if(pendFresh){pendFresh.targets=D.targets;}
buzz(12);popClose();animNext=false;draw();
});
};
if(!withLogin(run)){tgBusy=false;popSay('');}
};
var row=el('div','pair gb');
if(Object.keys(cur0).length){row.appendChild(popBtn('모두 지우기','ghost danger',function(){send({});}));}
row.appendChild(popBtn('저장','save',function(){var r=read();if(r.bad){popSay('합이 100%를 넘어요','bad');return;}send(r.o);}));
btns.appendChild(row);
});
}
var btc={p:null,at:0,t:0,wait:null,err:''};
function isBtc(a){return!!a&&/비트코인|bitcoin|btc/i.test(a.name);}
function btcPrice(){
if(btc.p&&Date.now()- btc.t<60000){return Promise.resolve(true);}
if(btc.wait){return btc.wait;}
btc.err='';
btc.wait=new Promise(function(done){
var run=function(){
call({action:'price'}).then(function(r){
btc.wait=null;
var p=r&&r.ok&&r.data?r.data.price:null;
if(typeof p==='number'&&isFinite(p)&&p>0&&p<1e12){btc.p=Math.round(p);btc.at=typeof r.data.at==='number'&&isFinite(r.data.at)?r.data.at:Date.now();btc.t=Date.now();done(true);return;}
btc.err=r&&r.error==='unknown_action'?'서버를 새 버전으로 올리면 수량으로 넣을 수 있어요':r&&r.error==='network'?'인터넷이 안 돼서 시세를 못 받았어요':'시세를 받지 못했어요. 금액으로 넣어 주세요';
done(false);
});
};
if(!withLogin(run)){btc.wait=null;btc.err='잠금을 푼 뒤 다시 눌러 주세요';done(false);}
});
return btc.wait;
}
function hhmm(t){var d=new Date(t + 9*3600000),h=d.getUTCHours(),m=d.getUTCMinutes();return(h<10?'0':'')+ h + ':' +(m<10?'0':'')+ m;}
var qSat=pref('asset.qunit','')==='sat';
function qSats(s){var n=s.qty?parseFloat(s.qty):0;return isFinite(n)?Math.round(qSat?n:n*1e8):0;}
function satTo(n){return n<=0?'':qSat?String(n):(n / 1e8).toFixed(8).replace(/\.?0+$/,'');}
function qShow(t){var p=t.split('.');return p[0].replace(/\B(?=(\d{3})+$)/g,',')+(p.length>1?'.' + p[1]:'');}
function qtyWait(s){return!!s&&!!s.qm&&qSats(s)>0&&!btc.p;}
function qtyHold(){
if(stage!=='step'||!qtyWait(steps[at])){return false;}
say(btc.wait?'시세 받는 중':'시세를 못 받았어요','warn');return true;
}
function paintQty(s,big){
var on=!!s.qty,u=qSat?'사토시':'BTC',k=$('kr'),p=$('pv');
big.firstChild.textContent=on?qShow(s.qty):'0';big.lastChild.textContent=u;big.className='big typing' +(on?'':' ph');
var won=s.v===null?'':fmt(s.v)+ '원';
k.textContent=qtyWait(s)?(btc.wait?'시세 받는 중':'시세를 못 받았어요'):qSats(s)?'= ' + won:s.v===null?'수량을 눌러 주세요':'지금 ' + won;
big.setAttribute('aria-label',s.a.name + ' 수량 ' +(on?qShow(s.qty):'0')+ ' ' + u + ', ' + k.textContent);
if(p){
p.textContent=btc.p?'시세 ' + fmt(btc.p)+(window.innerWidth<350?'':' · ' + hhmm(btc.at)):btc.wait?'시세 받는 중':'시세 없음';
p.disabled=!!btc.wait;p.classList.add('px');p.classList.remove('back');
p.setAttribute('aria-label',btc.p?'업비트 시세 ' + fmt(btc.p)+ '원, ' + hhmm(btc.at)+ ' 기준. 누르면 새로 받아요':p.textContent);
}
}
function qtyPrice(s,fresh){
if(fresh){btc.t=0;buzz(6);}
var w=btcPrice();if(stage==='step'&&steps[at]===s){paintStep();}
w.then(function(ok){
if(stage!=='step'||steps[at]!==s||!s.qm){return;}
if(ok){if($('msg').className.indexOf('warn')>=0){say('');}qtyApply(s);}else{say(btc.err,'warn');}
paintStep();
});
}
function qtyStart(s){
opEnd(s);s.qm=true;s.qbase=s.v;s.qtch=s.touched;s.qty='';typing=false;buzz(6);
if(s.ql&&s.ql.v===s.v){s.qty=satTo(s.ql.n);s.qbase=s.ql.base;s.qtch=s.ql.tch;}
else if(QTY.get()&&!s.touched&&(!cur.recorded||QTY.won()===s.v)){s.qty=satTo(QTY.get());}
qtyPrice(s,false);
}
function qtyEnd(s){
if(s.qm&&qSats(s)>0&&btc.p){s.ql={n:qSats(s),v:s.v,base:s.qbase,tch:s.qtch};}
s.qm=false;s.qty='';
}
function qtyNow(){return btc.p&&QTY.get()?Math.round(QTY.get()*btc.p / 1e8):null;}
function qtyCan(s){return!!s&&isBtc(s.a)&&QTY.get()>0&&!cur.recorded&&!cur.old&&!D.__cache;}
function qtyPut(s){var v=qtyNow();if(v===null||s.v===v){return false;}opEnd(s);qtyEnd(s);mark(s);s.ql={n:QTY.get(),v:v,base:s.v,tch:s.touched};s.v=v;s.touched=true;edited=true;typing=false;confirmArmed=false;earlyArmed=false;return true;}
function qtyChip(s){
if(!qtyCan(s)||s.qm){return null;}
if(qtyNow()===null){if(!btc.wait&&!btc.err){btcPrice().then(function(ok){if(ok&&stage==='step'&&steps[at]===s&&!s.qm){paintStep();}});}return null;}
return s.v===qtyNow()?null:qtyNow();
}
function qtyKeep(){
var s=steps.filter(function(x){return isBtc(x.a);})[0];if(!s||!cur||cur.old||(D.last&&D.last.date>cur.date)){return;}
var n=s.qm?(btc.p?qSats(s):0):s.ql&&s.ql.v===s.v?s.ql.n:0;if(n>0){QTY.set(n,s.v);}
}
function qtyUnit(s){var n=qSats(s);qSat=!qSat;prefSet('asset.qunit',qSat?'sat':null);s.qty=satTo(n);buzz(6);paintStep();}
function qtyApply(s){
if(!s.qm){return;}
var n=qSats(s);confirmArmed=false;earlyArmed=false;
if(!n){s.v=s.qbase;s.touched=s.qtch;return;}
if(!btc.p){s.v=s.qbase;return;}
s.v=Math.round(n*btc.p / 1e8);s.touched=true;edited=true;
}
function qtyKey(s,k){
var t=s.qty||'';
if(k==='del'){t=t==='0.'?'':t.slice(0,-1);}
else if(qSat){
if(k==='.'){if(!t||t.length>9){return;}t +='000';}
else{if(t.length>=12||(!t&&k==='0')){return;}t +=k;}
}
else if(k==='.'){if(t.indexOf('.')>=0){return;}t=(t||'0')+ '.';}
else{
var dot=t.indexOf('.');
if(t==='0'){t='0.';dot=1;}
if(dot>=0?t.length - dot>8:t.length>=4){buzz(4);return;}
t +=k;
}
s.qty=t;qtyApply(s);paintStep();
}
function remember(data){if(data&&!data.__cache){if(!SEEN.has(data)){SEEN.set(data,Date.now());}CACHE.put(data);}}
var stale=false;
function staleOn(on){
stale=!!on;$('app').classList.toggle('stale',stale);
['rows','btns'].forEach(function(id){if(stale){$(id).setAttribute('inert','');}else{$(id).removeAttribute('inert');}});
$('chartBtn').disabled=stale||!D;$('homeBtn').disabled=stale||!D||!recList().length;
}
var errN=0;
function devKind(){var u=(navigator&&navigator.userAgent)||'';var k=/Android/i.test(u)?'android':/iPhone|iPad|iPod/i.test(u)?'ios':'desktop';try{if(window.matchMedia&&window.matchMedia('(display-mode: standalone)').matches){k +=' app';}}catch(x){}return k;}
function errWhere(){return chartsOpen?'chart ' +(place==='cmp'?'cmp':view):popKind?'pop ' + popKind:lockMode?'lock':mgOpen?'manage':(mode||'none')+ ' ' +(stage||'none');}
function errSend(kind){
if(errN>=5||!((S&&proof)||tokenFresh())){return;}
errN++;
var k=String(kind||'Error').replace(/[^A-Za-z]/g,'').slice(0,40)||'Error';
try{call({action:'log',log:{kind:k,where:errWhere().replace(/[^a-z ]/g,''),ver:String(CLIENT_VERSION),dev:devKind()}});}catch(x){}
}
window.addEventListener('error',function(e){errSend(e&&e.error&&e.error.name?e.error.name:'Error');});
window.addEventListener('unhandledrejection',function(e){errSend(e&&e.reason&&e.reason.name?e.reason.name:'Rejection');});
function fitRows(b){
b.classList.remove('fitR');var l=b.querySelectorAll('.rr'),h=b.querySelector('.ledH');if(!l.length||!b.clientHeight||b.scrollHeight<=b.clientHeight + 1){return;}
b.style.setProperty('--rrh',Math.max(48,Math.floor((b.clientHeight -(h?h.offsetHeight:0))/ l.length))+ 'px');b.classList.add('fitR');
}
function fitList(){
[].forEach.call($('rows').querySelectorAll('.dn .dnl, .rv'),function(b){b.classList.remove('two');if(b.classList.contains('rv')){fitRows(b);return;}if(b.parentNode.classList.contains('hA')){b.classList.add('two');return;}if(b.querySelectorAll('.rowB, .rr:not(.memo)').length>5&&b.scrollHeight>b.clientHeight + 1){b.classList.add('two');fitNames(b);}});
}
window.addEventListener('resize',fitList);
function fitScreen(){
var h=document.documentElement,w=$('rows').querySelector('.stp');
h.classList.remove('fit1','fit2','fit3','fit4');
if(!w||stage!=='step'){return;}
fitBig();
var c=w.querySelector('.card');
var over=function(){return w.scrollHeight>w.clientHeight + 1||(!!c&&c.scrollHeight>c.clientHeight + 1);};
if(!over()){return;}h.classList.add('fit1');
if(!over()){return;}h.classList.add('fit2');
if(!over()){return;}h.classList.add('fit3');fitBig();
if(!over()){return;}h.classList.add('fit4');
}
window.addEventListener('resize',function(){if(stage==='step'){fitScreen();}});
var lockBack=null;
var lockMode='',lockThen=null,pinBuf='',pinFirst='',lockBusy=false,forgotArmed=false;
var bioWait=null;
var BIO_WAIT_MS=65000;
function bioBegin(onLate){
var w={ac:window.AbortController?new AbortController():null,timer:0};
w.timer=setTimeout(function(){if(bioWait===w){bioStop();if(onLate){onLate();}}},BIO_WAIT_MS);
bioWait=w;return w;
}
function bioMine(w){if(bioWait!==w){return false;}bioWait=null;clearTimeout(w.timer);return true;}
function bioStop(){
if(!bioWait){return false;}
var w=bioWait;bioWait=null;clearTimeout(w.timer);
if(w.ac){try{w.ac.abort();}catch(e){}}
lockBusy=false;return true;
}
function lockSay(t,kind){var m=$('lockMsg');m.className='lockMsg' +(kind?' ' + kind:'');m.textContent=t||'';}
function drawDots(){
var d=$('dots');d.textContent='';
for(var i=0;i<6;i++){d.appendChild(el('i',i<pinBuf.length?'on':''));}
d.setAttribute('aria-label',pinBuf.length + '자리 눌렀어요');
}
function shake(){var d=$('dots');d.classList.remove('shake');void d.offsetWidth;d.classList.add('shake');}
var LOCK_TEXT={
set:['새 비밀번호 6자리','','잠금 없이 쓰기'],
set2:['한 번 더','','처음부터'],
open:['비밀번호','','잊었어요'],
off:['비밀번호','','취소'],
on:['쓰던 비밀번호','','취소'],
offer:['지문으로도 열까요?','','다음에']
};
function showLock(m,then,msg){
lockMode=m;if(then!==undefined){lockThen=then||null;}
bioStop();pinBuf='';forgotArmed=false;lockBusy=false;
if(m==='set'){pinFirst='';}
var tx=LOCK_TEXT[m];
$('lockT').textContent=tx[0];
$('lockP').textContent=tx[1]||lockDue(m);
$('lockAlt').textContent=tx[2];
$('pad').classList.toggle('hide',m==='offer');
$('dots').classList.toggle('hide',m==='offer');
$('lockYes').classList.toggle('hide',m!=='offer');
var bioKey=$('padBio');
bioKey.classList.toggle('off',!(opening(m)&&S&&S.bio));
bioKey.disabled=!(opening(m)&&S&&S.bio);
bioKey.classList.remove('hint');
lockSay(msg||'',msg?'bad':'');
drawDots();
closeMenu();if(popKind){popClose(true);}
unshut('lock');$('app').setAttribute('aria-hidden','true');$('charts').setAttribute('aria-hidden','true');
setTimeout(function(){(m==='offer'?$('lockYes'):$('lockIn')).focus({preventScroll:true});},30);
}
function hideLock(){
bioStop();lockMode='';pinBuf='';guardLater();
shut('lock');$('charts').removeAttribute('aria-hidden');if(!chartsOpen){$('app').removeAttribute('aria-hidden');}
lastTouch=Date.now();
var ae=document.activeElement;
if(!ae||ae===document.body||$('lock').contains(ae)){var to=lockBack||$('dateBtn');lockBack=null;if(to&&to.offsetParent!==null){try{to.focus();}catch(x){}}}else{lockBack=null;}
}
function opening(m){return m==='open'||m==='off'||m==='on';}
function finishLock(){var t=lockThen;lockThen=null;hideLock();if(t){t();}refreshOld();}
function dropSession(){keepCarry=null;S=null;proof=null;if(lockOffRead()){setupSkip=true;}if(LK){LK.clear();}CACHE.wipe();DRAFT.lock();FLOW.lock();QTY.lock();}
var bioSoon=0,bioTry=0;
function autoBio(){
bioTry=0;clearTimeout(bioSoon);
var go=function(){clearTimeout(bioSoon);window.removeEventListener('focus',go);if(!document.hidden&&opening(lockMode)){bioOpen(true);}};
if(!document.hasFocus||document.hasFocus()){go();return;}
window.addEventListener('focus',go);bioSoon=setTimeout(go,600);
}
function bioHint(on){var k=$('padBio');if(k){k.classList.toggle('hint',!!on);}}
function lockNow(){if(!S||freeS()||lockMode||busy){return;}proof=null;showLock('open',null);}
function pinDone(){
var pin=pinBuf;
if(lockMode==='set'){pinFirst=pin;showLock('set2');return;}
if(lockMode==='set2'){
if(pin!==pinFirst){showLock('set',undefined,'두 번 누른 번호가 달라요. 다시 정해 주세요');shake();return;}
lockBusy=true;lockSay('만드는 중');
var sid=LK.newSid();
LK.pinProof(pin,sid).then(function(p){
return call({action:'session',newSid:sid,newPin:p,dev:devKind()},'google').then(function(res){
if(!res.ok){
lockBusy=false;
if(res.error==='unknown_action'){setupSkip=true;lockSay('서버가 아직 로그인 유지를 몰라요. 이번엔 그냥 열어요');setTimeout(finishLock,1400);return;}
if(S&&res.error==='no_token'){var th=lockThen;hideLock();idToken=null;needLogin(function(){showLock('set',th);},'잠금을 켜려면 구글로 한 번만 확인해 주세요');return;}
if(res.error==='not_allowed'||res.error==='no_token'){setupSkip=false;hideLock();handleFail(res,lockThen);return;}
showLock('set',undefined,failText(res));return;
}
var was=S;S={v:1,sid:sid,exp:res.data.exp,bio:null};
if(was&&was.sid!==sid){call({action:'logout',sid:was.sid},'bare');}
if(!LK.write(S)){dropSession();setupSkip=true;lockSay('이 브라우저가 기록을 막아 로그인 유지를 못 켰어요');setTimeout(finishLock,1600);return;}
askPersist();proof=p;proofKind='pin';lockOffWrite(false);
LK.bioMaybe().then(function(can){if(can){showLock('offer');}else{finishLock();}});
});
},function(){showLock('set',undefined,'이 브라우저에서는 비밀번호를 만들 수 없어요');});
return;
}
if(opening(lockMode)){
lockBusy=true;lockSay('확인하는 중');
LK.pinProof(pin,S.sid).then(function(p){tryProof('pin',p);},function(){lockBusy=false;pinBuf='';drawDots();lockSay('다시 눌러 주세요','bad');});
}
}
function tryProof(kind,p){
var save=proof,saveKind=proofKind;
proof=p;proofKind=kind;
var viaLoad=lockThen===load;
call({action:viaLoad?'load':'ping'}).then(function(res){
lockBusy=false;pinBuf='';drawDots();
if(res.ok&&viaLoad){takeSess(res);lockThen=null;hideLock();boxesLoad().then(function(){initFresh(res.data);qCheck();});return;}
if(!res.ok&&viaLoad&&res.error==='sheet'){
lockThen=null;hideLock();$('rows').textContent='';setTitle('불러오지 못했어요',false);retryBtn();say(failText(res),'bad');return;
}
if(res.ok){
if(res.data&&typeof res.data.exp==='number'){S.exp=res.data.exp;}
if(res.data&&res.data.bio===false&&S.bio){S.bio=null;}
LK.write(S);finishLock();return;
}
proof=save;proofKind=saveKind;
if(res.error==='pin_wrong'||res.error==='bio_wrong'){
proof=null;shake();
lockSay((kind==='pin'?'비밀번호가 맞지 않아요. ':'지문 확인 값이 맞지 않아요. ')+(res.left?res.left + '번 더 틀리면 구글로 다시 로그인해야 해요':''),'bad');
return;
}
if(res.error==='no_token'||res.error==='unknown_action'){
var then0=lockThen;lockThen=null;proof=null;dropSession();setupSkip=true;hideLock();
needLogin(then0||load,'구글로 로그인해 주세요');
return;
}
if(res.error==='bio_off'){proof=null;S.bio=null;LK.write(S);showLock(lockMode==='off'||lockMode==='on'?lockMode:'open',undefined,'지문이 꺼져 있어요. 비밀번호를 눌러 주세요');return;}
if(res.error==='session_gone'){
var then=lockThen;lockThen=null;dropSession();hideLock();
needLogin(then||load,'로그인 유지가 끝났어요(오래 쓰지 않았거나 5번 틀렸어요). 구글로 다시 로그인해 주세요');
return;
}
proof=null;
lockSay(failText(res),'bad');
});
}
function bioFast(p){
var t=lockThen;lockThen=null;proof=p;proofKind='bio';pinBuf='';lockBusy=false;hideLock();
if(t===load||!D||mode==='load'){(t||load)();return;}
if(t){t();return;}
call({action:'ping'}).then(function(res){
if(res.ok){if(S&&res.data&&typeof res.data.exp==='number'){S.exp=res.data.exp;LK.write(S);}return;}
if(AUTH_ERR.test(res.error)){handleFail(res,null);}
});
}
function bioOpen(auto){
if(!S||!S.bio||!opening(lockMode)||lockBusy){return;}
lockBusy=true;lockSay(auto?'':'지문을 확인해 주세요');bioHint(false);
var t0=Date.now();
var w=bioBegin(function(){if(opening(lockMode)){lockSay('지문 창이 뜨지 않았어요. 비밀번호를 눌러 주세요','bad');bioHint(true);}});
LK.bioGet(S.bio,w.ac?w.ac.signal:undefined).then(function(p){if(!bioMine(w)){return;}if(lockMode==='open'){bioFast(p);return;}lockSay('확인하는 중');tryProof('bio',p);},function(e){
if(!bioMine(w)){return;}
lockBusy=false;
if(auto){
lockSay('');if(Date.now()- t0>=1000||!opening(lockMode)){return;}
bioHint(true);
if(!bioTry++){bioSoon=setTimeout(function(){if(!document.hidden&&opening(lockMode)&&!pinBuf&&!lockBusy){bioOpen(true);}},300);}
return;
}
lockSay(e&&e.message==='noprf'?'이 폰에서 지문 값을 받지 못했어요. 비밀번호로 열어 주세요':'지문 확인을 멈췄어요. 다시 누르거나 비밀번호로 열어요','bad');
});
}
function bioOn(after,signal){
if(!S||!proof||proofKind!=='pin'){after('비밀번호로 연 뒤에 켤 수 있어요','warn');return;}
LK.bioCreate(signal).then(function(r){
return call({action:'bio',newBio:r.proof}).then(function(res){
if(!res.ok){after(failText(res),'bad');return;}
S.bio=r.bio;LK.write(S);after('이제 지문으로도 열어요');
});
},function(e){
after(e&&e.message==='noprf'?'이 폰은 지문 잠금에 필요한 기능을 지원하지 않아요. 비밀번호로 열면 돼요':'지문 등록을 멈췄어요','warn');
});
}
function padPress(k){
lastTouch=Date.now();
if(opening(lockMode)&&bioStop()){lockSay('');}
if(lockBusy||!lockMode||lockMode==='offer'){return;}
if(k==='del'){pinBuf=pinBuf.slice(0,-1);drawDots();return;}
if(!/^[0-9]$/.test(k)||pinBuf.length>=6){return;}
pinBuf +=k;drawDots();
if(lockMsgSticky()){lockSay('');}
if(pinBuf.length===6){setTimeout(pinDone,120);}
}
function lockMsgSticky(){return $('lockMsg').textContent!==''&&pinBuf.length===1;}
(function buildPad(){
var pad=$('pad');
['1','2','3','4','5','6','7','8','9','bio','0','del'].forEach(function(k){
var b=el('button','pk' +(k==='bio'||k==='del'?' fn':''));b.type='button';
if(k==='bio'){b.id='padBio';b.setAttribute('aria-label','지문으로 열기');b.appendChild(fingerIcon());b.onclick=function(){bioOpen(false);};}
else if(k==='del'){b.setAttribute('aria-label','하나 지우기');b.appendChild(delIcon());b.onclick=function(){padPress('del');};}
else{b.textContent=k;b.onclick=function(){padPress(k);};}
pad.appendChild(b);
});
document.addEventListener('keydown',function(e){
if(!lockMode||lockMode==='offer'){return;}
if(/^[0-9]$/.test(e.key)){e.preventDefault();padPress(e.key);}else if(e.key==='Backspace'){e.preventDefault();padPress('del');}
});
$('lockAlt').onclick=function(){
if(bioStop()){lockSay('');}
if(lockBusy){return;}
if(lockMode==='set'){
if(S){finishLock();return;}
setupSkip=true;lockOffWrite(true);var go=lockThen;lockThen=null;hideLock();keepOpen(go||function(){});return;
}
if(lockMode==='set2'){showLock('set');return;}
if(lockMode==='offer'){finishLock();return;}
if(lockMode==='off'||lockMode==='on'){lockThen=null;hideLock();proof=offSaved.proof;proofKind=offSaved.kind;offSaved={proof:null,kind:'pin'};return;}
if(!forgotArmed){forgotArmed=true;lockSay('이 기기의 로그인 유지를 지우고 구글로 다시 로그인해요. 맞으면 한 번 더 눌러 주세요','warn');return;}
var then=lockThen;lockThen=null;
if(S){call({action:'logout',sid:S.sid},'bare');}
dropSession();hideLock();
needLogin(then||load,'구글로 로그인하면 새 비밀번호를 정해요');
};
$('lockYes').onclick=function(){
if(lockBusy){return;}
lockBusy=true;lockSay('폰의 안내대로 지문을 대 주세요');
var w=bioBegin(function(){if(lockMode==='offer'){lockSay('지문 창이 뜨지 않았어요. 다음에 해도 돼요','warn');}});
bioOn(function(t,kind){if(!bioMine(w)){return;}lockBusy=false;lockSay(t,kind);setTimeout(finishLock,kind?2200:900);},w.ac?w.ac.signal:undefined);
};
})();
function fingerIcon(){
var s=document.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
['M6.5 6.4A7.6 7.6 0 0 1 19.6 11','M4.4 9.6a7.7 7.7 0 0 0-.2 2.6c0 2 .5 3.8 1.3 5.4','M8.1 19.3a12 12 0 0 1-1.7-6.9 5.6 5.6 0 0 1 11.2 0v.6','M10.8 20.6a14 14 0 0 1-1.9-8 3.1 3.1 0 0 1 6.2 0c0 2.6.4 4.8 1.3 6.6','M12 12.5c0 3 .6 5.6 1.8 7.8','M19.6 14.5a17 17 0 0 0 .3 3.4'].forEach(function(d){
var p=document.createElementNS(SVGNS,'path');p.setAttribute('d',d);s.appendChild(p);
});
return s;
}
function icoBack(fn,aria){var b=navBtn('','ghost ico','prevBtn',fn);b.setAttribute('aria-label',aria);b.appendChild(chevIcon());return b;}
function chevIcon(){
var s=document.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
var p=document.createElementNS(SVGNS,'path');p.setAttribute('d','M14.5 5.5 8 12l6.5 6.5');s.appendChild(p);return s;
}
function delIcon(){
var s=document.createElementNS(SVGNS,'svg');s.setAttribute('viewBox','0 0 24 24');s.setAttribute('aria-hidden','true');
['M9 5h10a2 2 0 0 1 2 2v10a2 2 0 0 1-2 2H9l-6-7z','M12.5 9.5l5 5','M17.5 9.5l-5 5'].forEach(function(d){
var p=document.createElementNS(SVGNS,'path');p.setAttribute('d',d);s.appendChild(p);
});
return s;
}
['pointerdown','keydown','input'].forEach(function(t){document.addEventListener(t,function(){lastTouch=Date.now();},true);});
function cover(on){$('cover').classList.toggle('hide',!on);}
window.addEventListener('pagehide',function(){cover(true);});window.addEventListener('pageshow',function(){cover(false);});
document.addEventListener('visibilitychange',function(){
if(document.hidden){hiddenAt=Date.now();cover(true);return;}
if(hiddenAt&&Date.now()- hiddenAt>AWAY_MS){lockNow();}
hiddenAt=0;cover(false);refreshOld();
if(opening(lockMode)){autoBio();}
});
setInterval(function(){if(S&&proof&&!freeS()&&!lockMode&&Date.now()- lastTouch>IDLE_MS){lockNow();}},15000);
var menuP='main',menuOpen=false,outAllArmed=false,outArmed=false,offAsk=false;
function menuSay(t,kind){var m=$('menuMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function fillMenu(){
var fr=freeS();$('mLock').classList.toggle('hide',!S||fr);
$('mOff').classList.toggle('hide',!S||fr);
$('mKeep').classList.toggle('hide',!LK||!(fr||(!S&&idToken)));
$('mBio').classList.toggle('hide',!S||fr);
swSet('mBio',!!(S&&S.bio));
$('mOut').disabled=!S&&!idToken;
$('mOutAll').disabled=!S&&!idToken;
$('mAssets').disabled=!D||mode==='load'||stale||!!D.__cache;
$('mOrder').disabled=!D||mode==='load'||stale;
menuVals();['mYear','mMemos','mHist','mGoal','mDays'].forEach(function(id){$(id).disabled=!D||mode==='load'||stale;});
swSet('mSkip',skipOn());
var v22=!!D&&has(D,'paused');$('mDev').classList.toggle('hide',!v22);$('mOutAll').classList.toggle('hide',v22);
['mBk','mDev'].forEach(function(id){$(id).disabled=!D||mode==='load'||stale;});
var bk=D&&D.backup,bad1=!!bk&&!!bk.err;$('mBk').querySelector('.bkV').textContent=v22&&D.paused?'저장 멈춤':bad1?'백업 안 됨':'';$('mBk').classList.toggle('bad',bad1||(v22&&D.paused));
$('mBuzz').classList.toggle('hide',!canBuzz());
swSet('mBuzz',pref('asset.buzz','on')==='on');
if(window.THEME){[].forEach.call($('mTheme').querySelectorAll('button'),function(b){b.setAttribute('aria-pressed',b.dataset.m===THEME.mode()?'true':'false');});}
var qn=Q.count(),cn=CACHE.has()||Object.keys(DR).length>0||FLOW.count()>0||QTY.get()>0;$('mWipe').classList.toggle('hide',!qn&&!cn);
$('mWipe').textContent=wipeArmed?'한 번 더 누르면 지워요':qn?'아직 안 올린 기록 ' + qn + '개 지우기':'이 폰에서 지우기';
Array.prototype.forEach.call($('menu').querySelectorAll('.mgrp'),function(g){
var any=Array.prototype.some.call(g.querySelectorAll('.mi'),function(b){return!b.classList.contains('hide');});
g.classList.toggle('hide',!any);
});
}
function swSet(id,on){var b=$(id);b.classList.toggle('on',on);b.setAttribute('aria-checked',on?'true':'false');}
var wipeArmed=false;
function menuPage(p,focus){var mb=$('menu').querySelector('.menuIn'),h0=menuOpen&&focus?mb.offsetHeight:0,dir=p==='main'||p==='set'&&menuP==='out'?'B':'F';menuPage1(p,focus);if(h0){growFrom(mb,h0);mb.removeAttribute('data-sw');void mb.offsetWidth;mb.setAttribute('data-sw',dir);}else{mb.removeAttribute('data-sw');}}
function menuPage1(p,focus){
menuP=p;guardLater();$('menu').setAttribute('data-p',p);$('menuT').textContent=p==='set'?'설정':p==='out'?'로그아웃·지우기':'메뉴';$('mBack').classList.toggle('hide',p==='main');$('mBack').setAttribute('aria-label',p==='out'?'설정으로':'메뉴로');menuSay('');
outAllArmed=false;outArmed=false;updArmed=false;wipeArmed=false;offAsk=false;$('menu').querySelector('.menuIn').scrollTop=0;fillMenu();if(focus){$(focus).focus();}
}
$('mSet').onclick=function(){buzz(4);menuPage('set','mBack');};
function menuUp(){if(menuP==='out'){menuPage('set','mAway');}else{menuPage('main','mSet');}}
$('mBack').onclick=menuUp;$('mAway').onclick=function(){buzz(4);menuPage('out','mBack');};
$('mGoal').onclick=function(){closeMenu();openGoal();};$('mDays').onclick=function(){closeMenu();openDays();};
function openMenu(){
if(lockMode){return;}
menuOpen=true;outAllArmed=false;outArmed=false;updArmed=false;wipeArmed=false;offAsk=false;menuPage('main');
unshut('menu');guardLater();
$('mClose').focus();
}
function closeMenu(){if(!menuOpen){return;}menuOpen=false;shut('menu');guardLater();}
function sheetsOff(){
var won=/\d,\d{3}|\d\s*[만억]|\d{6}/,w;menuVals();
[].forEach.call(document.querySelectorAll('.sheet, .menu'),function(b){
w=document.createTreeWalker(b,4);while(w.nextNode()){if(won.test(w.currentNode.data)){w.currentNode.data='';}}
[].forEach.call(b.querySelectorAll('[aria-label], [aria-valuetext]'),function(n){['aria-label','aria-valuetext'].forEach(function(a){if(won.test(n.getAttribute(a)||'')){n.removeAttribute(a);}});});
[].forEach.call(b.querySelectorAll('[data-s]'),function(n){n.removeAttribute('data-s');});
[].forEach.call(b.querySelectorAll('input:not([type=range]), textarea'),function(n){n.value='';});
});
}
function resetScreen(){
LEFT={};mgLeft=null;guardLater();
LP=null;pendFresh=null;clearTimeout(pendTm);keepCarry=null;
D=null;DRAFT.lock();FLOW.lock();QTY.lock();cur=null;mode='load';edited=false;trend=null;trendWait=null;trendBase=null;pendingPts=[];trendErr='';
steps=[];stage='';typing=false;lastSave=null;busy=false;
closeCharts(false);closeMg(false);closeDates();popClose(true);staleOn(false);wantAt='';jumpAt='';
haOff();$('rows').textContent='';setTitle('자산 기록',false);$('dday').textContent='';
showBal(null,null,null,null);
$('chartBtn').disabled=true;$('homeBtn').disabled=true;$('btns').textContent='';say('');sheetsOff();
}
function loseList(){
DRAFT.flush();var n=Q.count(),o=[],q=QTY.get();
if(n){o.push('안 올린 기록 ' + n + '개');}if(Object.keys(DR).length||(edited&&mode==='edit')){o.push('넣던 값');}if(FLOW.only()){o.push('못 보낸 넣은 돈');}
if(q){o.push('비트코인 수량 ' +(q / 1e8).toFixed(8).replace(/\.?0+$/,'')+ ' BTC(적어 두세요)');}return o;
}
function loseText(){var o=loseList();return o.length?'지워지는 것: ' + o.join(', '):'';}
function signOutHere(text){
if(S){call({action:'logout',sid:S.sid},'bare');}
dropSession();Q.wipe();DRAFT.wipe();FLOW.wipe();QTY.wipe();PREFS.wipe();freshDev=[];idToken=null;tokenExp=0;setupSkip=lockOffRead();
autoOff();closeMenu();resetScreen();
showLogin(text);startGoogle();
}
$('menuBtn').onclick=openMenu;
$('mClose').onclick=function(){closeMenu();$('menuBtn').focus();};
$('menu').addEventListener('click',function(e){if(e.target===$('menu')){closeMenu();}});
document.addEventListener('keydown',function(e){if(menuOpen&&e.key==='Escape'){if(menuP!=='main'){menuUp();return;}closeMenu();$('menuBtn').focus();}});
$('mAssets').onclick=function(){closeMenu();openMg();};
$('mOrder').onclick=function(){closeMenu();openOrder();};
$('mYear').onclick=function(){closeMenu();openYear();};
$('mMemos').onclick=function(){closeMenu();openMemos();};
$('mHist').onclick=function(){closeMenu();openHist();};
$('mBk').onclick=function(){closeMenu();openKeep();};
$('mDev').onclick=function(){closeMenu();openDevices();};
$('mSkip').onclick=function(){var on=!skipOn();prefSet('asset.skip',on?null:'off');fillMenu();buzz(8);if(stage==='step'){showStep(at);}};
function openMemos(){
if(!D){return;}
var ds=D.memos&&typeof D.memos==='object'?Object.keys(D.memos).filter(function(d){return YMD.test(d)&&memoOf(d);}).sort().reverse():[];
popOpen('memos','메모',function(body){
if(!ds.length){body.appendChild(el('p','popP','메모 없음'));return;}
var L=el('div','whL'),rl=recList().map(function(o){return o.date;});
ds.forEach(function(d){
var ok=rl.indexOf(d)>=0,b=el('button','mi memI','');b.type='button';b.disabled=!ok;
b.appendChild(el('span','memD',dlong(d)));b.appendChild(el('span','memT',memoOf(d)));
b.onclick=function(){if(mode==='edit'&&edited){if(!DRAFT.can()){popSay('적던 값을 먼저 저장해 주세요','warn');return;}DRAFT.flush();}popClose(true);say('');showHome(d);$('dateBtn').focus();};L.appendChild(b);
});
body.appendChild(L);
});
}
function openHist(){
popOpen('hist','고친 기록',function(body){
ask(body,'hist',{action:'hist'},has(D,'backup'),openHist,function(data){
var l=(Array.isArray(data.hist)?data.hist:[]).filter(function(h){return h&&Array.isArray(h.ch)&&histRows(h).length;});
if(!l.length){return '고친 기록 없음';}
l.slice(0,60).forEach(function(h){body.appendChild(histCard(h));});
});
});
}
function ask(body,kind,req,known,again,draw){
var say1=function(t){body.textContent='';body.appendChild(el('p','popP',t));};say1('불러오는 중');
if(!known){say1('서버를 새 버전으로 올리면 보여요');return;}
withLogin(function(){
call(req).then(function(res){
if(popKind!==kind){return;}if(!res.ok){if(AUTH_ERR.test(res.error)){popClose(true);handleFail(res,again);return;}say1(failText(res));return;}
body.textContent='';var t=draw(res.data||{});if(t){say1(t);}
});
});
}
var HIST={asset:'',goal:'목표',targets:'목표 비율',restore:'되살림'},HIST_AS={add:'더함',cancel:'추가 취소'};
function histRows(h){
var won=function(v){return v===null||v===undefined||v===''?'빈칸':typeof v==='number'?vF(v):String(v);},pc=function(v){return v===null?'없음':v + '%';},plain=function(v){return v===''||v===null?'없음':YMD.test(v)?dlong(v):typeof v==='number'?vF(v):String(v);};
if(h.kind==='save'){
return h.ch.filter(function(x){return x[1]!==null;}).map(function(x){return[nmOf(x[0]),won(x[1]),won(x[2])];})
.concat(Array.isArray(h.memo)&&h.memo[0]?[['메모',h.memo[0],h.memo[1]||'지움']]:[],(Array.isArray(h.flow)?h.flow:[]).filter(function(x){return x[1]!==null;}).map(function(x){return[nmOf(x[0])+ ' 넣은 돈',won(x[1]),x[2]===null?'저절로':won(x[2])];}));
}
if(h.kind==='restore'){return h.ch.slice(0,6).map(function(x){return[x[0],'빈칸',won(x[2])];}).concat(h.ch.length>6?[['그 밖 ' +(h.ch.length - 6)+ '칸','','']]:[],h.keep?[['메모·목표 등 ' + h.keep + '칸','','']]:[]);}
return h.ch.map(function(x){var f=h.kind==='targets'?pc:/ %$/.test(x[0])?pc:plain;return[String(x[0]).replace(/ %$/,''),f(x[1]),f(x[2])];});
}
function histCard(h){
var c=el('div','hsC'),t=new Date(h.at + 9*3600000).toISOString(),hd=el('div','hsH'),sv1=h.kind==='save';
hd.appendChild(el('b','',sv1?dlong(h.date):h.kind==='asset'?nmOf(h.name)+(HIST_AS[h.what]?' ' + HIST_AS[h.what]:''):HIST[h.kind]||h.kind));hd.appendChild(el('span','',dshort(t.slice(0,10))));c.appendChild(hd);
histRows(h).forEach(function(x){var r=el('div','hsR');r.appendChild(el('span','hsN',x[0]));if(x[1]||x[2]){r.appendChild(el('span','hsV',x[1]+ ' → ' + x[2]));}c.appendChild(r);});
var ch=sv1?h.ch.filter(function(x){return x[1]!==null;}):[],fl=sv1&&Array.isArray(h.flow)?h.flow:[],mm=sv1&&Array.isArray(h.memo)?h.memo:null;
if(!sv1||optIndex(h.date)<0){return c;}
var b=popBtn('전 값으로 고치기','kb',function(){
if(mode==='edit'&&edited){if(!DRAFT.can()){popSay('적던 값을 먼저 저장해 주세요','warn');return;}DRAFT.flush();}
var v={};ch.forEach(function(x){v[x[0]]=x[1];});popClose(true);buzz(8);
if(mode==='edit'&&cur){FLOW.leave(cur.date,edited);}cur=null;wantReview=true;openDate(optIndex(h.date),v);
fl.forEach(function(x){FLOW.set(h.date,x[0],x[1]);});if(mm){cur.memoNew=mm[0];}edited=true;showReview();say('전 값을 채웠어요. 저장해야 시트가 바뀌어요','warn');
});
c.appendChild(b);return c;
}
function openDays(){
if(!D){return;}
popOpen('days','만기·기념일',function(body,btns){
var L=el('div','whL'),paint=function(){
L.textContent='';var a=myDays();
a.forEach(function(x,j){var r=el('div','dayR');r.appendChild(el('span','memT',x.n));r.appendChild(el('span','memD',dlong(x.d)));var del=popBtn('지우기','mgB',function(){a.splice(j,1);prefSet('asset.days',a.length?JSON.stringify(a):null);PREFS.mark('days');buzz(6);paint();popSay('');if(chartsOpen){draw();}});del.setAttribute('aria-label',x.n + ' 지우기');r.appendChild(del);L.appendChild(r);});
};
paint();body.appendChild(L);
var g=el('div','dayF'),n=document.createElement('input'),d=document.createElement('input');
n.type='text';n.className='fi';n.maxLength=10;n.id='dayN';n.placeholder='이름';n.setAttribute('aria-label','이름');n.autocomplete='off';
d.type='date';d.className='fi';d.id='dayD';d.setAttribute('aria-label','날짜');d.min='2000-01-01';d.max='2099-12-31';g.appendChild(n);g.appendChild(d);body.appendChild(g);
btns.appendChild(popBtn('더하기','save',function(){
var a=myDays(),nm=memoClean(n.value).slice(0,10);
if(!nm){popSay('이름을 적어 주세요','bad');n.focus();return;}if(!YMD.test(d.value)){popSay('날짜를 골라 주세요','bad');d.focus();return;}if(a.length>=5){popSay('5개까지예요','bad');return;}
a.push({n:nm,d:d.value});a.sort(function(x,y){return x.d<y.d?-1:1;});prefSet('asset.days',JSON.stringify(a));PREFS.mark('days');n.value='';d.value='';buzz(12);paint();popSay('');if(chartsOpen){draw();}
}));
});
}
if(window.THEME){
[].forEach.call($('mTheme').querySelectorAll('button'),function(b){b.onclick=function(){THEME.set(b.dataset.m);buzz(8);fillMenu();};});
THEME.onchange=function(){if(chartsOpen&&trend){draw();}};
}
$('mBuzz').onclick=function(){var on=pref('asset.buzz','on')!=='on';prefSet('asset.buzz',on?'on':'off');fillMenu();if(on){buzz(12);}};
$('mWipe').onclick=function(){
var qn0=Q.count();
if(!wipeArmed){wipeArmed=true;fillMenu();menuSay((loseText()?loseText()+ '. ':'')+ '시트는 그대로예요','warn');return;}
wipeArmed=false;Promise.all([Q.wipe(),CACHE.wipe(),DRAFT.wipe(),FLOW.wipe(),QTY.wipe()]).then(function(){fillMenu();menuSay(qn0?'맡긴 기록을 이 폰에서 지웠어요':'이 폰에 둔 값을 지웠어요');});
};
$('mLock').onclick=function(){closeMenu();lockBack=$('menuBtn');lockNow();};
$('mKeep').onclick=function(){
closeMenu();lockBack=$('menuBtn');
if(freeS()&&!S.np){offSaved={proof:proof,kind:proofKind};showLock('on',lockOnDone);return;}
if(freeS()&&!tokenFresh()){needLogin(function(){$('auth').classList.add('hide');showLock('set',null);},'잠금을 켜려면 구글로 한 번만 확인해 주세요');return;}
setupSkip=false;showLock('set',null);
};
var offSaved={proof:null,kind:'pin'};
$('mOff').onclick=function(){
if(!S){return;}
if(busy){menuSay('저장하는 중이에요. 끝난 뒤에 다시 눌러 주세요','warn');return;}
if(Q.count()&&!offAsk){offAsk=true;menuSay('아직 안 올린 기록 ' + Q.count()+ '개가 지워져요. 한 번 더 누르면 잠금 끄기','warn');return;}offAsk=false;
offSaved={proof:proof,kind:proofKind};proof=null;lockBack=$('menuBtn');
showLock('off',lockOffDone);
if(S.bio){autoBio();}
};
function lockOffDone(){
offSaved={proof:null,kind:'pin'};
if(!S||!proof){return;}
var done=function(key){
S.key=key;S.kk='bio';S.bio=null;delete S.np;
if(!LK.write(S)){delete S.key;delete S.kk;say('이 브라우저가 기록을 막아 잠금을 끄지 못했어요','bad');return;}
useKey();lockOffWrite(true);askPersist();Q.wipe();say('잠금을 껐어요. 로그인은 그대로예요');
};
if(proofKind==='bio'){done(proof);return;}
var key=LK.newSid();
call({action:'bio',newBio:key}).then(function(res){if(res.ok){done(key);return;}say('잠금을 끄지 못했어요. ' + failText(res),'bad');});
}
function lockOnDone(){
offSaved={proof:null,kind:'pin'};
if(!S||!proof){return;}
call({action:'bio',newBio:''}).then(function(res){
if(!res.ok){useKey();say('잠금을 켜지 못했어요. ' + failText(res),'bad');return;}
delete S.key;delete S.kk;S.bio=null;LK.write(S);lockOffWrite(false);setupSkip=false;say('잠금을 켰어요');
});
}
$('mBio').onclick=function(){
if(!S){return;}
if(S.bio){
menuSay('끄는 중');
withLogin(function(){
call({action:'bio',newBio:''}).then(function(res){
if(!res.ok){menuSay(failText(res),'bad');return;}
S.bio=null;LK.write(S);fillMenu();menuSay('지문을 껐어요');
});
});
return;
}
menuSay('폰의 안내대로 지문을 대 주세요');
bioOn(function(t,kind){fillMenu();menuSay(t,kind);});
};
$('mOut').onclick=function(){
var lose=loseText();if(lose&&!outArmed){outArmed=true;menuSay(lose + '. 한 번 더 누르면 로그아웃','warn');return;}
signOutHere('로그아웃했어요. 다시 쓰려면 구글로 로그인해 주세요');
};
function outAll(tell){
if(!outAllArmed){outAllArmed=true;tell('모든 기기가 로그아웃돼요.' +(loseText()?' ' + loseText()+ '.':'')+ ' 한 번 더 누르면 진행','warn');return;}
outAllArmed=false;tell('로그아웃하는 중');
withLogin(function(){
call({action:'logoutAll'}).then(function(res){
if(!res.ok){tell(res.error==='unknown_action'?'서버가 아직 이 기능을 몰라요':failText(res),'bad');return;}
popClose(true);signOutHere('모든 기기에서 로그아웃했어요(' +((res.data&&res.data.n)||0)+ '대). 다시 쓰려면 구글로 로그인해 주세요');
});
});
}
$('mOutAll').onclick=function(){outAll(menuSay);};
function grpBox(body){var g=el('div','mg1');body.appendChild(g);return g;}
function goMark(b){sv('path',{d:'M6 3.5 10.5 8 6 12.5'},sv('svg',{viewBox:'0 0 16 16','class':'mr','aria-hidden':'true'},b));return b;}
function openKeep(){
popOpen('keep','기록 지키기',function(body){
var g=grpBox(body),v22=has(D,'paused'),bk=D.backup,row=function(text,fn,right){var b=el(fn?'button':'div','mi' +(fn?'':' bkR'),'');if(fn){b.type='button';b.onclick=fn;}b.appendChild(el('span','mt',text));if(right!==undefined){b.appendChild(el('span','bkV',right));}g.appendChild(b);return b;};
if(bk){row('드라이브 백업',null,bk.err?dshort(bk.err)+ '부터 안 됨':bk.last?dlong(bk.last):bk.wait?'한 시간 안에':'아직 없음').classList.toggle('bad',!!bk.err);}
if(v22){goMark(row('되살리기',openBoxes));}goMark(row('표 파일로 받기',openCsv));if(v22){goMark(row('최근 문제',openProblems));}
if(v22){var p=row('저장 멈추기',function(){pauseSet(p,!D.paused);});p.id='mPause';p.classList.add('wide');p.setAttribute('role','switch');p.appendChild(el('span','sw'));p.classList.toggle('on',D.paused);p.setAttribute('aria-checked',D.paused?'true':'false');}
});
}
function pauseSet(b,on){
popSay(on?'멈추는 중':'다시 켜는 중');
withLogin(function(){
call({action:'pause',on:on}).then(function(res){
if(!res.ok){popSay(failText(res),'bad');return;}
D.paused=!!(res.data&&res.data.paused);remember(D);buzz(12);if(popKind==='keep'){swSet('mPause',D.paused);popSay(D.paused?'모든 기기에서 저장이 멈췄어요':'다시 저장할 수 있어요');}if(mode==='home'){showHome(homeK);}
});
});
}
function openBoxes(){
popOpen('boxes','백업에서 되살리기',function(body){
ask(body,'boxes',{action:'boxes'},has(D,'paused'),openBoxes,function(data){
var l=(Array.isArray(data.list)?data.list:[]).filter(function(d){return YMD.test(d);});if(!l.length){return '아직 백업 파일이 없어요';}
body.appendChild(el('p','popP','지워진 칸만 채워요'));
var g=grpBox(body);l.forEach(function(d){var b=el('button','mi','');b.type='button';b.appendChild(el('span','mt',dlong(d)+ ' 백업'));b.onclick=function(){boxLook(d);};g.appendChild(goMark(b));});
});
});
}
function boxLook(day){
popOpen('boxes',dlong(day)+ ' 백업',function(body,btns){
ask(body,'boxes',{action:'restore',day:day,dry:true},true,openBoxes,function(data){
var r=data.did||{},lost=Array.isArray(r.lost)?r.lost:[];if(!r.cells&&!r.keep){return lost.length?'채울 빈칸이 없어요. 시트에 줄이 없는 날짜: ' + lost.map(dlong).join(', '):'지워진 것이 없어요';}
var g=grpBox(body),add=function(n,v){var d=el('div','hsR');d.appendChild(el('span','hsN',n));d.appendChild(el('span','hsV',v));g.appendChild(d);};
if(r.cells){add('기록 금액',r.cells + '칸');add('날짜',r.days.slice(0,4).map(dlong).join(', ')+(r.days.length>4?' 외 ' +(r.days.length - 4)+ '일':''));}if(r.keep){add('메모·목표·넣은 돈',r.keep + '칸');}if(lost.length){add('줄이 없어 못 넣음',lost.map(dlong).join(', '));}
var ok=popBtn('되살리기','save',function(){
ok.disabled=true;popSay('시트에 적는 중');
withLogin(function(){call({action:'restore',day:day}).then(function(res){if(!res.ok){ok.disabled=false;popSay(failText(res),'bad');return;}popClose(true);applyData(res.data);buzz(15);say('기록 금액 ' +((res.data.did&&res.data.did.cells)||0)+ '칸을 되살렸어요');});});
});btns.appendChild(ok);
});
});
}
function csvCell(v){
if(v===null||v===undefined){return '';}if(typeof v==='number'){return String(v);}
var t=String(v);if(/^[=+\-@\t\r]/.test(t)){t="'" + t;} return /[",\n\r]/.test(t)?'"' + t.replace(/"/g,'""')+ '"':t;
}
function csvText(){
var A=allA(),rows=[['기록'],['날짜','총합','순자산'].concat(A.map(function(a){return nmOf(a.name);}),['메모','적은 날'])];
recList().forEach(function(o){var t=recSum(o.vals,o.date);rows.push([o.date,t.tot,Math.round(t.net)].concat(A.map(function(_,k){return num(o.vals[k]);}),[memoOf(o.date),(D.wrote&&D.wrote[o.date])||'']));});
rows.push([],['자산'],['이름','분류','내 몫 %','몫 바뀌는 날','바뀐 뒤 몫 %','빼고 셈하는 금액','시작일','종료일','매달 넣는 돈']);
A.forEach(function(a){rows.push([a.name,a.cat,Math.round(a.ratio*1e4)/ 100,a.ratioDate,a.ratioDate?Math.round(a.ratio2*1e4)/ 100:'',a.excl,a.start,a.end,a.monthly]);});
rows.push([],['넣은 돈'],['날짜','자산','금액']);Object.keys(FL).sort().forEach(function(d){Object.keys(FL[d]).forEach(function(n){rows.push([d,n,FL[d][n]]);});});
rows.push([],['목표'],['목표 순자산',goalNow()],['매달 모을 돈',planNow()]);var tg=targetsNow();Object.keys(tg).forEach(function(n){rows.push(['목표 비율 ' + n + ' %',tg[n]]);});
return '\ufeff' + rows.map(function(r){return r.map(csvCell).join(',');}).join('\r\n')+ '\r\n';
}
function openCsv(){
popOpen('csv','표 파일로 받기',function(body,btns){
body.appendChild(el('p','popP','잠기지 않은 파일로 이 폰에 저장돼요. 남의 폰에서는 받지 마세요'));
btns.appendChild(popBtn('받기','save',function(){
var a=document.createElement('a');if(!('download' in a&&window.URL&&URL.createObjectURL&&window.Blob)){popSay('이 브라우저는 파일로 받을 수 없어요','bad');return;}
var u=URL.createObjectURL(new Blob([csvText()],{type:'text/csv;charset=utf-8'}));a.href=u;a.download='자산기록-' + D.today + '.csv';document.body.appendChild(a);a.click();a.parentNode.removeChild(a);setTimeout(function(){URL.revokeObjectURL(u);},30000);
buzz(12);popClose(true);say('표 파일로 받았어요');
}));
});
}
var freshDev=[];
function devName(d){var t=/android/.test(d)?'안드로이드':/ios/.test(d)?'아이폰':/desktop/.test(d)?'컴퓨터':'알 수 없는 기기';return t +(/app/.test(d)?' 앱':'');}
function openDevices(){
var had=freshDev.map(function(x){return x.k;});
outAllArmed=false;popOpen('dev','기기',function(body,btns){
ask(body,'dev',{action:'devices'},has(D,'paused'),openDevices,function(data){
if(freshDev.length){freshDev=[];call({action:'seen'});if(mode==='home'){var b0=$('devBtn');if(b0){b0.remove();}}}
var paint=function(l){
body.textContent='';if(!l.length){body.appendChild(el('p','popP','로그인 유지 중인 기기가 없어요'));return;}
var g=grpBox(body);l.forEach(function(x){
var day=function(t){return dnear(new Date(t + 9*3600000).toISOString().slice(0,10));},r=el('div','dayR'),n=el('div','devT');n.appendChild(el('b','',devName(x.dev)+(x.me?' (이 기기)':had.indexOf(x.k)>=0?' (새로 로그인)':'')));n.appendChild(el('span','',day(Math.max(x.used,x.made))));r.appendChild(n);
if(!x.me){
var kb=popBtn('로그아웃','mgB',function(){if(!kb.dataset.armed){kb.dataset.armed='1';kb.textContent='한 번 더';return;}kb.disabled=true;call({action:'kick',k:x.k}).then(function(res){if(!res.ok){kb.disabled=false;popSay(failText(res),'bad');return;}buzz(12);paint(res.data.list||[]);popSay('그 기기를 로그아웃했어요');});});
kb.setAttribute('aria-label',devName(x.dev)+ ' 로그아웃');r.appendChild(kb);
}
g.appendChild(r);
});
body.appendChild(el('p','popP devP','모르는 기기면 로그아웃하고 구글 비밀번호를 바꿔 주세요'));
btns.textContent='';btns.appendChild(popBtn('모든 기기에서 로그아웃','ghost',function(){outAll(popSay);}));
};
paint(Array.isArray(data.list)?data.list:[]);
});
});
}
var PROB_AT=[['chart','그래프'],['pop','작은 창'],['lock','잠금 화면'],['manage','자산 관리'],['home','홈화면'],['step','금액 입력'],['review','저장 전 확인'],['done','저장 완료']];
function probAt(w){var f=PROB_AT.filter(function(p){return String(w||'').indexOf(p[0])>=0;})[0];return f?f[1]:'앱';}
function openProblems(){
popOpen('prob','최근 문제',function(body){
ask(body,'prob',{action:'problems'},has(D,'paused'),openProblems,function(data){
var l=Array.isArray(data.list)?data.list:[];if(!l.length){return '문제가 없었어요';}
var g=grpBox(body);l.forEach(function(x){var t=new Date(x.at + 9*3600000).toISOString(),r=el('div','hsR');r.appendChild(el('span','hsN',dshort(t.slice(0,10))+ ' ' + t.slice(11,16)));r.appendChild(el('span','hsV',(x.kind==='server'?'서버':probAt(x.where)+ ' · ' + x.kind)+(x.ver?' · ' + x.ver:'')));g.appendChild(r);});
});
});
}
var mgOpen=false,mgView='list',mgBusy=false,mgEndFor='',mgCancelArmed=false,mgUndo=null;
var mgForm=null,mgErrs={};
var MG_LV={list:1,add:2,edit:2,check:3};
var MG_SHARE=[{v:'1',t:'전부 내 것'},{v:'0.5',t:'반반'},{v:'0',t:'부모님 것'},{v:'pct',t:'직접'}];
function mgCats(){var M=mgM();return M?M.cats.concat(Array.isArray(M.debtCats)?M.debtCats:[]):[];}
function catDebt(c){return isDebt({name:'',cat:c});}
function mgM(){return D&&D.manage&&Array.isArray(D.manage.list)?D.manage:null;}
function nkey(s){return String(s===null||s===undefined?'':s).replace(/\s+/g,' ').trim().toLowerCase();}
function addDays(s,n){var p=parts(s);return new Date(Date.UTC(p.y,p.m - 1,p.d + n)).toISOString().slice(0,10);}
function later(a,b){return a>b?a:b;}
function mgSay(t,kind){var m=$('mgMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function mgToast(text,undo){
var box=$('mgToast');box.textContent='';mgUndo=undo||null;
if(!text){box.classList.add('hide');return;}
box.appendChild(el('span','',text));
if(undo){var b=el('button','tb','되돌리기');b.type='button';b.onclick=function(){var u=mgUndo;mgToast('');if(u){mgEnd(u.name,u.prev,true);}};box.appendChild(b);}
box.classList.remove('hide');
}
function assetOf(name){var k=nkey(name);return(D&&D.assets?D.assets:[]).filter(function(a){return nkey(a.name)===k;})[0]||null;}
function shareNow(a){if(!a){return 1;}return(a.ratioDate&&D.today>=a.ratioDate)?a.ratio2:a.ratio;}
function shareLast(a){return!a?1:a.ratioDate?a.ratio2:a.ratio;}
function pctText(r){var p=Math.round(r*1000)/ 10;return p===100?'전부 내 것':p===0?'부모님 것':'내 몫 ' + p + '%';}
function firstRecord(start){var o=(D.options||[]).filter(function(x){return x.date>=start;})[0];return o?o.date:'';}
function mgNameErr(raw,self){
var M=mgM(),max=(M&&M.maxName)||20,n=String(raw||'').replace(/\s+/g,' ').trim();
if(!n){return '이름을 적어 주세요.';}
if(n.length>max){return '이름은 ' + max + '자까지 돼요.';}
if(/[\u0000-\u001f\u007f]/.test(n)){return '이름에 쓸 수 없는 글자가 있어요.';}
if(/^[=+\-@'"]/.test(n)){return '이름은 = + - @ 따옴표로 시작할 수 없어요.';}
if(/\(종료\)$/.test(n)){return "이름 끝에 '(종료)'는 쓸 수 없어요.";}
var k=nkey(n),taken=D.assets.map(function(a){return nkey(a.name);}).concat(M?M.list.map(function(a){return nkey(a.name);}):[]);
if(taken.indexOf(k)>=0&&k!==nkey(self)){return '같은 이름이 이미 있어요. 다른 이름을 적어 주세요.';}
return '';
}
function startMin(){return D.last&&D.last.date?(guards()?D.last.date:addDays(D.last.date,1)):'';}
function onLast(s){return!!(D.last&&D.last.date&&s===D.last.date);}
function monName(cat){return catDebt(cat)?'매달 갚는 돈':'매달 넣는 돈';}
function mgFull(){return!!D&&has(D,'paused');}
function mgEdits(){var M=mgM();return!!M&&M.list.length>0&&has(M.list[0],'monthly');}
function startMax(){return addDays(D.today,365);}
function mgStartErr(s){
if(!YMD.test(s||'')){return '시작일을 골라 주세요.';}
if(startMin()&&s<startMin()){return '시작일은 ' + dlong(startMin())+ '이나 그 뒤로 골라 주세요.';}
if(s>startMax()){return '시작일은 1년 안으로 골라 주세요.';}
return '';
}
function mgRatio(){
if(mgForm.share!=='pct'){return Number(mgForm.share);}
var t=String(mgForm.pct).replace(/[^0-9.]/g,'');
if(!/^\d{1,3}(\.\d{1,2})?$/.test(t)||Number(t)>100){return NaN;}
return Math.round(Number(t)*100)/ 10000;
}
function mgCheck(){
var e={},M=mgM();
var ne=mgNameErr(mgForm.name);if(ne){e.name=ne;}
if(!M||mgCats().indexOf(mgForm.cat)<0){e.cat='분류를 골라 주세요.';}
if(isNaN(mgRatio())){e.share='0에서 100 사이 숫자로 적어 주세요.';}
var se=mgStartErr(mgForm.start);if(se){e.start=se;}
if(onLast(mgForm.start)&&mgForm.value===null){e.value=dshort(mgForm.start)+ ' 금액을 적어 주세요.';}
return e;
}
function mgFresh(){
var st=D.next&&D.next>=startMin()&&D.next<=startMax()?D.next:later(D.today,startMin());
mgForm={name:'',cat:'',share:'1',pct:'',start:st,monthly:null,value:null};mgErrs={};
}
function mgPush(v){mgView=v;guardLater();mgRender(true);}
var mgLeft=null;
function mgBack(){if(mgView==='check'){mgView=mgForm&&mgForm.edit?'edit':'add';}else{mgLeft=mgForm;mgView='list';}mgEndFor='';guardLater();mgRender(true);}
function openMg(){
if(!D||mgOpen||lockMode||!mgM()){if(D&&!mgM()){say('서버를 새 버전으로 올리면 자산을 더하고 뺄 수 있어요','warn');}return;}
mgOpen=true;mgView='list';mgEndFor='';mgCancelArmed=false;mgBusy=false;mgForm=null;
mgSay('');mgToast('');
unshut('mg');$('app').setAttribute('aria-hidden','true');
guardLater();
mgRender(false);
$('mgClose').focus();
}
function closeMg(){
if(!mgOpen){return;}
if(mgView!=='list'){mgLeft=mgForm;}mgOpen=false;mgBusy=false;guardLater();
shut('mg');if(!lockMode){$('app').removeAttribute('aria-hidden');}
$('menuBtn').focus();
if(matBack){matBack=false;matAsked=false;if(mode==='edit'){matSoon();}}
}
function mgDisable(on){Array.prototype.forEach.call(document.querySelectorAll('#mg button, #mg input'),function(b){if(b.id!=='mgClose'){b.disabled=on||b.dataset.off==='1';}});}
function mgCall(body,done,before){
if(mgBusy){return;}
if(!S&&!tokenFresh()){closeMg(false);withLogin(openMg);return;}
var run=function(){
if(!mgOpen){return;}
mgBusy=true;mgDisable(true);mgToast('');mgSay('시트에 적는 중이에요');
call(body).then(function(res){
mgBusy=false;
if(res.ok&&before){before((res.data&&res.data.did)||{});}
if(!mgOpen){if(res.ok&&res.data){applyData(res.data);}return;}
if(res.ok&&res.data){applyData(res.data);mgSay('');done((res.data&&res.data.did)||{});return;}
if(AUTH_ERR.test(res.error)){mgSay('');closeMg(false);handleFail(res,openMg);return;}
mgRender(false);
if(res.error==='network'){mgSay('연결이 끊겨서 시트에 적혔는지 몰라요. 목록을 다시 불러올게요','warn');mgReload();return;}
mgSay(failText(res),'bad');
});
};
withLogin(run);
}
function mgReload(){
call({action:'load'}).then(function(res){
if(!res.ok||!res.data){mgSay('목록을 못 불러왔어요. 닫았다 다시 열어 주세요','bad');return;}
applyData(res.data);
if(mgOpen){mgView='list';mgRender(false);mgSay('다시 불러왔어요. 바뀌었는지 목록에서 확인해 주세요','warn');}
});
}
function applyData(data){
if(mode==='home'){var hd=homeList()[homeK];setD(data);showHome(hd?hd.date:-1);return;}
if(mode!=='edit'||!cur){setD(data);return;}
var carry=edited?touchedMap():null,onName=stage==='step'&&steps[at]?steps[at].a.name:'',wasReview=stage==='review',onList=viaList,onIn=stepIn;
var mk=typeof cur.memoNew==='string'?cur.memoNew:null,me=edited;
wantDate=cur.date;wantReview=wasReview;init(data,carry||(me?{}:null));
if(me&&mode==='edit'&&cur){edited=true;if(mk!==null){cur.memoNew=mk;if(stage==='review'){showReview();}}}
if(onName){steps.forEach(function(x,j){if(x.a.name===onName&&(j!==at||stage!=='step')){viaList=onList;stepIn=onIn;showStep(j);}});}
}
function mgEnd(name,date,isUndo){
var a=mgM()?mgM().list.filter(function(x){return x.name===name;})[0]:null;
var prev=a?a.end:'';
mgCall({action:'assetEnd',name:name,date:date},function(did){
mgList();
var now=did.now!==undefined?did.now:date,was=did.prev!==undefined?did.prev:prev;
if(isUndo){mgSay('되돌렸어요');return;}
var t="'" + name + "' " +(now===''?'되살렸어요':was?'종료일 바꿨어요':'뺐어요');
mgToast(t,{name:name,prev:was});
});
}
var mgWas='list';
function mgRender(focus){
var lv={list:0,add:1,edit:1,check:2},dir=lv[mgView]>lv[mgWas]?'F':lv[mgView]<lv[mgWas]?'B':'',bd=$('mgBody');mgWas=mgView;if(dir){bd.removeAttribute('data-sw');void bd.offsetWidth;bd.setAttribute('data-sw',dir);}
var body=$('mgBody'),btns=$('mgBtns');body.textContent='';btns.textContent='';
var M=mgM();
$('mgT').textContent=mgView==='add'?'자산 더하기':mgView==='edit'?'자산 고치기':mgView==='check'?'이렇게 더할까요?':'자산 관리';
if(!M){body.appendChild(el('p','mgNote','서버를 새 버전으로 올리면 여기서 자산을 더하고 뺄 수 있어요.'));return;}
if(mgView==='add'){mgRenderAdd(body,btns,focus);return;}
if(mgView==='edit'){mgRenderEdit(body,btns,focus);return;}
if(mgView==='check'){if(Object.keys(mgCheck()).length){mgView='add';mgRenderAdd(body,btns,focus);return;}mgRenderCheck(body,btns,focus);return;}
mgRenderList(body,btns,focus);
}
function mgBtn(text,cls,onClick,off){var b=el('button',cls,text);b.type='button';b.onclick=onClick;if(off){b.disabled=true;b.dataset.off='1';}return b;}
function mgRenderList(body,btns,focus){
var M=mgM(),ref=D.next||D.today,off=!M.on;
if(off){body.appendChild(el('p','mgNote','아직 준비 중이에요'));}
var list=M.list.slice().sort(function(x,y){return x.slot - y.slot;});
var live=list.filter(function(a){return!(a.end&&a.end<ref);}),done=list.filter(function(a){return a.end&&a.end<ref;});
var group=function(title,items,ended){
if(!items.length){return;}
if(title){body.appendChild(el('h2','mgH',title));}
var ul=el('ul','mgList');body.appendChild(ul);
items.forEach(function(a){
var li=el('li','mgRow'),isNew=M.cancel===a.name;
var txt=el('div','mgTxt'),nm=el('div','mgName');
nm.appendChild(aIco(a.name));nm.appendChild(el('span','nm',a.name));
if(isNew){nm.appendChild(el('span','tag','방금 더함'));}
txt.appendChild(nm);
var bits=[];
var sh=shareNow(assetOf(a.name));if(sh!==1){bits.push(pctText(sh));}
if(a.monthly>0){bits.push('매달 ' +(catDebt(a.cat)?'−':'+')+ short(a.monthly));}
if(a.end){bits.push(ended?dnear(a.end)+ ' 끝남':dnear(a.end)+ '까지');}
var sub=el('div','mgSub');
bits.forEach(function(b,bi){if(bi)sub.appendChild(document.createTextNode(' · '));sub.appendChild(el('span','',b));});
if(bits.length){txt.appendChild(sub);}
li.appendChild(txt);
if(isNew){
li.appendChild(mgBtn(mgCancelArmed?'한 번 더 눌러 취소':'추가 취소','mgB warn',function(){
if(!mgCancelArmed){mgCancelArmed=true;mgRender(false);return;}
mgCancelArmed=false;
mgCall({action:'assetCancel',name:a.name},function(){mgView='list';mgRender(false);mgSay("'" + a.name + "' 취소했어요");});
},off));
}else if(ended){
li.appendChild(mgBtn('되살리기','mgB',function(){mgEnd(a.name,'',false);},off));
}else if(mgEdits()){
var eb=mgBtn('고치기','mgB go',function(){var r0=shareLast(assetOf(a.name)),sf=shareForm(r0);if(mgLeft&&mgLeft.edit===a.name){mgForm=mgLeft;}else{mgForm={edit:a.name,name:a.name,cat:a.cat||'',monthly:a.monthly||null,share:sf.share,pct:sf.pct,ratio0:r0,when:'date',from:D.next||D.today,start:a.start||''};}mgErrs={};mgCancelArmed=false;mgSay('');mgToast('');mgPush('edit');},off);
eb.setAttribute('aria-label',a.name + ' 고치기');li.appendChild(eb);
}else{
li.appendChild(mgBtn(a.end?'종료일':'빼기','mgB',function(){mgEndFor=mgEndFor===a.name?'':a.name;mgCancelArmed=false;mgSay('');mgRender(false);var d=$('mgEndD');if(d){d.focus();}},off));
}
ul.appendChild(li);
if(mgEndFor===a.name&&!off){ul.appendChild(mgEndPanel(a));}
});
};
group('',live,false);
group('끝난 자산',done,true);
var add=mgBtn('자산 더하기','save',function(){if(mgLeft&&!mgLeft.edit){mgForm=mgLeft;mgErrs={};}else{mgFresh();}mgEndFor='';mgCancelArmed=false;mgSay('');mgToast('');mgPush('add');},off||M.free<=0||!M.cats.length);
btns.appendChild(add);
var foot=M.free<=0?'자산 칸이 다 찼어요':M.free<=5?'남은 칸 ' + M.free + '개':'';
if(foot){body.appendChild(el('p','mgFine',foot));}
if(focus){var h1=body.querySelector('button')||add;if(h1&&!h1.disabled){h1.focus();}}
}
function mgEndPanel(a,btns){
var box=el(btns?'div':'li','mgEdit'),min=later(a.start||'',a.lastVal||'');
var def=a.end||later(D.today,min);
var lab=el('label','fl','마지막으로 기록할 날');lab.htmlFor='mgEndD';box.appendChild(lab);
var inp=document.createElement('input');inp.type='date';inp.id='mgEndD';inp.className='fi';inp.value=def;if(min){inp.min=min;}box.appendChild(inp);
var help=el('p','fh');box.appendChild(help);
var err=el('p','fe');err.id='mgEndE';box.appendChild(err);
var explain=function(){
var d=inp.value;err.textContent='';inp.removeAttribute('aria-invalid');
if(!YMD.test(d)){help.textContent='';return;}
var nx=D.next||'';
help.textContent=(nx&&d<nx?dshort(nx)+ '부터 빠져요':dlong(d)+ ' 뒤부터 빠져요');
};
inp.addEventListener('input',explain);explain();
var row=el('div','pair');
row.appendChild(mgBtn(a.end?'종료일 지우기':'취소','ghost',function(){if(a.end){mgEnd(a.name,'',false);}else{mgEndFor='';mgRender(false);}},false));
row.appendChild(mgBtn(a.end?'종료일 바꾸기':'빼기','save',function(){
var d=inp.value,e='';
if(!YMD.test(d)){e='날짜를 골라 주세요.';}
else if(a.start&&d<a.start){e='시작일(' + dlong(a.start)+ ')이나 그 뒤로 골라 주세요.';}
else if(a.lastVal&&d<a.lastVal){e=dlong(a.lastVal)+ '에 적힌 값이 있어서, 그날이나 그 뒤로 골라 주세요.';}
else if(d===a.end){e='지금 종료일과 같아요.';}
if(e){err.textContent=e;inp.setAttribute('aria-invalid','true');inp.setAttribute('aria-describedby','mgEndE');inp.focus();return;}
mgEnd(a.name,d,false);
}));
(btns||box).appendChild(row);
return box;
}
function chips(name,items,val,onPick){
var g=el('div','chips');g.setAttribute('role','group');g.setAttribute('aria-label',name);
items.forEach(function(it){
var b=el('button','chip',it.t);b.type='button';b.setAttribute('aria-pressed',it.v===val?'true':'false');
b.onclick=function(){onPick(it.v);};g.appendChild(b);
});
return g;
}
function field(body,label,id,errKey){
var f=el('div','fld');var l=el('label','fl',label);if(id){l.htmlFor=id;}else{l=el('div','fl',label);}f.appendChild(l);body.appendChild(f);
var e=el('p','fe',mgErrs[errKey]||'');e.id='mgE_' + errKey;
return{f:f,err:e};
}
function fName(body,self){
var max=mgM().maxName||20,F=field(body,'이름','mgName','name'),nb=el('div','fiWrap');
var name=document.createElement('input');name.type='text';name.id='mgName';name.className='fi';name.maxLength=max;name.autocomplete='off';name.setAttribute('enterkeyhint','done');name.spellcheck=false;
name.value=mgForm.name;name.placeholder=catDebt(mgForm.cat)?'예: 학자금 대출':'예: 주택청약 2';
var cnt=el('span','cnt');cnt.setAttribute('aria-hidden','true');
var sync=function(){cnt.textContent=name.value.length + '/' + max;};
name.addEventListener('input',function(){mgForm.name=name.value;sync();if(mgErrs.name){delete mgErrs.name;F.err.textContent='';name.removeAttribute('aria-invalid');}});
name.addEventListener('blur',function(){var e=mgForm.name.trim()?mgNameErr(mgForm.name,self):'';if(e){mgErrs.name=e;F.err.textContent=e;name.setAttribute('aria-invalid','true');}});
name.addEventListener('keydown',function(ev){if(ev.key==='Enter'){ev.preventDefault();name.blur();}});
sync();nb.appendChild(name);nb.appendChild(cnt);F.f.appendChild(nb);F.f.appendChild(F.err);
if(mgErrs.name){name.setAttribute('aria-invalid','true');}
name.setAttribute('aria-describedby',F.err.id);return name;
}
function fCat(body,was){
var cats=mgCats(),C=field(body,'분류','','cat');if(was){cats=cats.filter(function(c){return catDebt(c)===catDebt(was);}); if(cats.indexOf(was)<0){cats=[was].concat(cats);}}
C.f.appendChild(chips('분류',cats.map(function(c){return{v:c,t:c};}),mgForm.cat,function(v){mgForm.cat=v;delete mgErrs.cat;mgRender(false);var p=body.querySelector('[aria-label="분류"] [aria-pressed="true"]');if(p){p.focus();}}));
if(was&&mgForm.cat!==was){C.f.appendChild(el('p','fh','지난 그래프도 새 분류로 바뀌어요'));}
if(!was&&catDebt(mgForm.cat)){C.f.appendChild(el('p','fh','남은 빚을 그대로 적으면 순자산에서 빠져요'));}
C.f.appendChild(C.err);
}
function fWon(body,label,id,k,ph){
var W=field(body,label,id,k),w=el('div','fiWrap'),inp=document.createElement('input'),h=el('p','fh');
inp.type='text';inp.inputMode='numeric';inp.id=id;inp.className='fi';inp.autocomplete='off';inp.placeholder=ph;setVal(inp,mgForm[k]);
var sync=function(){h.textContent=mgForm[k]?kr(mgForm[k]):'';};
inp.addEventListener('input',function(){mgForm[k]=readVal(inp);setVal(inp,mgForm[k]);try{inp.setSelectionRange(inp.value.length,inp.value.length);}catch(x){}sync();if(mgErrs[k]){delete mgErrs[k];W.err.textContent='';}});
sync();w.appendChild(inp);w.appendChild(el('span','cnt','원'));W.f.appendChild(w);W.f.appendChild(h);W.f.appendChild(W.err);inp.setAttribute('aria-describedby',W.err.id);return inp;
}
function fShare(body){
var R=field(body,'순자산에 넣을 몫','','share');
R.f.appendChild(chips('순자산에 넣을 몫',MG_SHARE,mgForm.share,function(v){mgForm.share=v;delete mgErrs.share;mgRender(false);var p=v==='pct'?$('mgPct'):body.querySelector('[aria-label="순자산에 넣을 몫"] [aria-pressed="true"]');if(p){p.focus();}}));
if(mgForm.share==='pct'){
var pw=el('div','fiWrap pctWrap');
var pct=document.createElement('input');pct.type='text';pct.id='mgPct';pct.className='fi';pct.inputMode='decimal';pct.setAttribute('inputmode','decimal');pct.autocomplete='off';pct.value=mgForm.pct;pct.setAttribute('aria-label','내 몫 퍼센트');pct.placeholder='0~100';
pct.addEventListener('input',function(){mgForm.pct=pct.value;if(mgErrs.share){delete mgErrs.share;R.err.textContent='';}});
pw.appendChild(pct);pw.appendChild(el('span','cnt','%'));R.f.appendChild(pw);
pct.setAttribute('aria-describedby',R.err.id);
}
R.f.appendChild(R.err);
return R;
}
function shareForm(r){var t=String(r);return r===1||r===0.5||r===0?{share:t,pct:''}:{share:'pct',pct:String(Math.round(r*1e4)/ 100)};}
function fShareEdit(body,a){
var o=assetOf(a.name);if(!o){return;}fShare(body);
if(isNaN(mgRatio())||mgRatio()===mgForm.ratio0){return;}
var used=!!o.ratioDate&&!!(D.last&&o.ratioDate<=D.last.date),F=field(body,'언제부터','','from');
F.f.appendChild(chips('언제부터',(used?[{v:'date',t:dlong(o.ratioDate)+ '부터'}]:[{v:'date',t:'날짜를 정해서'}]).concat([{v:'all',t:'처음부터'}]),mgForm.when,function(v){mgForm.when=v;mgRender(false);}));
if(mgForm.when==='date'&&!used){var d=document.createElement('input');d.type='date';d.className='fi';d.id='mgFrom';d.value=mgForm.from;d.setAttribute('aria-label','몫이 바뀌는 날');d.addEventListener('input',function(){mgForm.from=d.value;if(mgErrs.from){delete mgErrs.from;F.err.textContent='';}});F.f.appendChild(d);}
if(used){mgForm.from=o.ratioDate;}
F.f.appendChild(el('p','fh',mgForm.when==='all'?'지난 순자산도 이 몫으로 다시 셈돼요':'그 앞 기록은 그대로예요'));F.f.appendChild(F.err);
}
function fStartEdit(body,a){
var T=field(body,'시작일','mgStart','start'),st=document.createElement('input');st.type='date';st.id='mgStart';st.className='fi';st.value=mgForm.start;st.max=a.end||startMax();
st.addEventListener('input',function(){mgForm.start=st.value;if(mgErrs.start){delete mgErrs.start;T.err.textContent='';}});T.f.appendChild(st);T.f.appendChild(T.err);
}
function mgRenderEdit(body,btns,focus){
var a=mgM().list.filter(function(x){return x.name===mgForm.edit;})[0];if(!a){mgView='list';mgRender(focus);return;}
if(mgEndFor===a.name){body.appendChild(mgEndPanel(a,btns));$('mgT').textContent=a.end?'종료일':'자산 빼기';return;}
fName(body,a.name);fCat(body,a.cat);fWon(body,monName(mgForm.cat),'mgMon','monthly','없으면 비워 두세요');if(mgFull()){fShareEdit(body,a);fStartEdit(body,a);}
body.appendChild(mgBtn(a.end?dlong(a.end)+ '까지 기록':'이 자산 빼기','ghost wide',function(){mgEndFor=a.name;mgSay('');mgRender(false);$('mgEndD').focus();},!mgM().on));
var row=el('div','pair');
row.appendChild(mgBtn('목록으로','ghost',mgBack));
row.appendChild(mgBtn('저장','save',function(){
var nm=mgForm.name.replace(/\s+/g,' ').trim(),set={},e=mgNameErr(nm,a.name);
if(!e&&nm!==a.name&&Q.count()){e='맡긴 기록을 먼저 올린 뒤에 바꿀 수 있어요.';}
if(e){mgErrs.name=e;mgRender(false);$('mgName').focus();return;}
if(nm!==a.name){set.name=nm;}if(mgForm.cat!==a.cat){set.cat=mgForm.cat;}if((mgForm.monthly||0)!==(a.monthly||0)){set.monthly=mgForm.monthly||0;}
if(mgFull()){
var r=mgRatio();if(isNaN(r)){mgErrs.share='0에서 100 사이 숫자로 적어 주세요.';mgRender(false);return;}
if(r!==mgForm.ratio0){if(mgForm.when==='date'&&!YMD.test(mgForm.from||'')){mgErrs.from='날짜를 골라 주세요.';mgRender(false);return;}set.ratio={v:r,from:mgForm.when==='all'?'':mgForm.from};}
if(mgForm.start!==a.start){if(!YMD.test(mgForm.start)){mgErrs.start='시작일을 골라 주세요.';mgRender(false);$('mgStart').focus();return;}set.start=mgForm.start;}
}
if(!Object.keys(set).length){mgSay('바꾼 것이 없어요','warn');return;}
mgCall({action:'assetEdit',name:a.name,set:set},function(did){mgList();mgSay("'" +(did.now||nm)+ "' 고쳤어요");},function(did){if(did.now&&did.now!==a.name){renamed(a.name,did.now);}});
},!mgM().on));
btns.appendChild(row);
if(focus){$('mgClose').focus();}
}
function mgList(){
mgForm=null;mgEndFor='';mgLeft=null;mgView='list';guardLater();mgRender(false);
}
function renamed(from,to){
var mv=function(o){if(has(o,from)){o[to]=o[from];delete o[from];}},mats=function(m){mv(m);Object.keys(m||{}).forEach(function(k){m[k].rows.forEach(function(r){if(r.to===from){r.to=to;}});});};
var o=ordGet();if(o.indexOf(from)>=0){ordSet(o.map(function(n){return n===from?to:n;}));}
var ic=icoPicked(from);if(ic){icoSet(from,null);icoSet(to,ic);}
FLOW.rename(from,to);
Object.keys(DR).forEach(function(d){var e=DR[d];mv(e.v);mv(e.base||{});mv(e.mv||{});mats(e.mat);if(e.on===from){e.on=to;}});DRAFT.save();
steps.forEach(function(s){if(s.a.name===from){s.a.name=to;}if(s.mv){s.mv.L.forEach(function(x){if(x.n===from){x.n=to;}});}});mats(matDone);
}
function mgRenderAdd(body,btns,focus){
var name=fName(body,'');fCat(body,'');
fShare(body);
var T=field(body,'시작일','mgStart','start');
var st=document.createElement('input');st.type='date';st.id='mgStart';st.className='fi';st.value=mgForm.start;if(startMin()){st.min=startMin();}st.max=startMax();
var sh=el('p','fh');
var sx=function(){var fr=YMD.test(mgForm.start)?firstRecord(mgForm.start):'';sh.textContent=!YMD.test(mgForm.start)?'':fr?dshort(fr)+ '부터 입력해요':dlong(mgForm.start)+ ' 뒤부터 입력해요';};
st.addEventListener('input',function(){var was=onLast(mgForm.start);mgForm.start=st.value;if(was!==onLast(st.value)){mgRender(false);$('mgStart').focus();return;}sx();if(mgErrs.start){delete mgErrs.start;T.err.textContent='';st.removeAttribute('aria-invalid');}});
sx();T.f.appendChild(st);T.f.appendChild(sh);T.f.appendChild(T.err);
if(mgErrs.start){st.setAttribute('aria-invalid','true');}
st.setAttribute('aria-describedby',T.err.id);
if(onLast(mgForm.start)){fWon(body,dshort(mgForm.start)+(catDebt(mgForm.cat)?' 남은 빚':' 금액'),'mgVal','value','이미 적은 날이라 그날 금액이 필요해요');}
if(mgEdits()){fWon(body,monName(mgForm.cat),'mgMon','monthly','없으면 비워 두세요');}
var row=el('div','pair');
row.appendChild(mgBtn('목록으로','ghost',mgBack));
row.appendChild(mgBtn('다음','save',function(){
mgErrs=mgCheck();
var keys=['name','cat','share','start','value'].filter(function(k){return mgErrs[k];});
if(keys.length){mgRender(false);var go={name:'mgName',start:'mgStart',value:'mgVal',share:mgForm.share==='pct'?'mgPct':''}[keys[0]];var t=go?$(go):body.querySelector('.fe:not(:empty)');if(t){if(!go){t.setAttribute('tabindex','-1');}t.focus();}return;}
mgForm.name=mgForm.name.replace(/\s+/g,' ').trim();
mgPush('check');
}));
btns.appendChild(row);
if(focus){name.focus();}
}
function mgRenderCheck(body,btns,focus){
var r=mgRatio(),fr=firstRecord(mgForm.start);
var dl=el('dl','sum'),more=[];if(onLast(mgForm.start)){more.push([dshort(mgForm.start)+(catDebt(mgForm.cat)?' 남은 빚':' 금액'),fmt(mgForm.value)+ '원']);}if(mgForm.monthly){more.push([monName(mgForm.cat),fmt(mgForm.monthly)+ '원']);}
[['이름',mgForm.name],['분류',mgForm.cat],['순자산에 넣을 몫',r===1?'전부(100%)':r===0?'없음, 부모님 것(0%)':Math.round(r*10000)/ 100 + '%'],['시작일',dlong(mgForm.start)],['입력 칸',fr?dshort(fr)+ ' 기록부터':dlong(mgForm.start)+ ' 뒤 첫 기록부터']].concat(more).forEach(function(p){
var d=el('div');d.appendChild(el('dt','',p[0]));d.appendChild(el('dd','',p[1]));dl.appendChild(d);
});
body.appendChild(dl);
var row=el('div','pair');
row.appendChild(mgBtn('고치기','ghost',mgBack));
var go=mgBtn('더하기','save',function(){
var f={name:mgForm.name,cat:mgForm.cat,ratio:r,start:mgForm.start};if(onLast(f.start)){f.value=mgForm.value;}if(mgForm.monthly){f.monthly=mgForm.monthly;}
mgCall({action:'assetAdd',asset:f},function(did){
var nm=did.name||f.name;
mgList();
mgSay("'" + nm + "' 더했어요");
});
},!mgM().on);
row.appendChild(go);
btns.appendChild(row);
if(focus){go.focus();}
}
$('mgClose').onclick=function(){closeMg(false);};
document.addEventListener('keydown',function(e){if(mgOpen&&!lockMode&&e.key==='Escape'){if(mgView!=='list'){mgBack();}else{closeMg(false);}}});
var liveT=0;
function liveDay(){
if(!D||!btc.p||!QTY.get()||!D.today){return null;}
var l=recList().pop(),k=-1;if(!l||D.today<=l.date){return null;}
D.assets.forEach(function(a,i){if(k<0&&isBtc(a)&&active(a,D.today)){k=i;}});
if(k<0||num(l.vals[k])===null){return null;}
var v=l.vals.slice();v[k]=Math.round(QTY.get()*btc.p / 1e8);
return{date:D.today,vals:v,live:true,k:k};
}
function homeList(){var l=recList(),o=liveDay();if(o){l.push(o);}return l;}
function quietHome(k){ var a=$('app'),m=$('msg'),t=m.textContent,c=m.className;a.classList.add('quiet');showHome(k);quietOff(a);if(t&&!m.textContent){m.textContent=t;m.className=c;}}
function livePull(){
if(!D||!QTY.get()||!recList().length||D.today<=recList().pop().date){return;}
btcPrice().then(function(ok){
if(!ok||liveT===btc.t||!D){return;}if(homeHold()){setTimeout(livePull,700);return;}liveT=btc.t;
if(chartsOpen){if(view==='trend'&&!tipOn&&!(TL&&(TL.go||tlGrab))){animNext=false;draw();}}
if(mode==='edit'&&stage==='review'&&!edited&&!LED&&!busy&&!popKind&&cur&&!cur.recorded){openDate(optIndex(cur.date),null);return;}
if(mode!=='home'||stale||!atRest()||homeK<recList().length - 1){return;}
var find=function(){var i=$('rows').querySelector('.dn .rowB .ai-btc');return i?i.closest('.rowB').querySelector('.va'):null;};
var a=find(),was=a?a.textContent:'';quietHome(-1);var b=find();if(b&&was&&was!==b.textContent){var to=b.textContent;b.textContent=was;rollText(b,to,520);}
});
}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&mode==='home'){livePull();}});
var TL=null,tlT=null,tlRaf=0,tlGrab=null,futWon=null,futPct=0,futBox=null,futSlide=false,futMs=86400000,TL_X=0.78;
function futLast(){var k=-1;if(trend){trend.net.forEach(function(v,i){if(v!==null&&trend.total[i]!==null){k=i;}});}return k;}
function tlOn(){return!!D&&chartsOpen&&view==='trend'&&place==='see'&&!oneA&&futLast()>=0;}
var planTry;
function futPl(){return planTry===undefined?planNow():planTry;}
function futStart(){
var k=futLast(),o=liveDay(),l=o||recList().pop(),net=trend.net[k],b=0,d=trend.dates[k];
if(o){net=recSum(o.vals,o.date).net;d=o.date;}
if(l){D.assets.forEach(function(a,i){var v=num(l.vals[i]);if(isBtc(a)&&v!==null){b +=selfPart(a,v,d);}});}
return{d:d,t:ms(d),net:net,btc:b,live:!!o};
}
function futPlan(open){
var pl=futPl();if(pl!==null){return open?[{m:pl,end:null}]:[];}
return D.assets.filter(function(a){return!isDebt(a)&&active(a,D.today)&&monAt(a,D.today)>0&&(YMD.test(a.end||'')?!open:open);}).map(function(a){return{m:monAt(a,D.today)*shareAt(a,D.today),end:open?null:ms(a.end)};});
}
function futMon0(){return Math.round(futPlan(true).reduce(function(s,x){return s + x.m;},0)/ 1e4)*1e4;}
function futMs1(S,t){
var a=new Date(S.t),b=new Date(t);if(t<=S.t){return 0;}return Math.max(0,(b.getUTCFullYear()- a.getUTCFullYear())*12 + b.getUTCMonth()- a.getUTCMonth())+ Math.min(b.getUTCDate()- 1,(t - S.t)/ futMs)/ 30.4;
}
function futMon(){return futWon===null?futMon0():futWon;}
function futMoved(){return futWon!==null||futPct!==0;}
function nth1(t,n){var d=new Date(t);return Date.UTC(d.getUTCFullYear(),d.getUTCMonth()+ n,1);}
function futVal(S,t,base){
var y=Math.max(0,t - S.t)/(365.25*futMs),put=(base?futMon0():futMon())*futMs1(S,t);futPlan(false).forEach(function(x){put +=x.m*futMs1(S,Math.min(t,x.end));});
var g=S.btc*(1 +(base?0:futPct)*Math.min(1,y)),w=0.5*Math.sqrt(y),rest=S.net - S.btc;
return{net:rest + put + g,lo:rest + put*0.8 + g*Math.exp(-w),hi:rest + put*1.2 + g*Math.exp(w)};
}
function futGoal(S,base,want){
var gl=want||goalNow();if(gl===null){return null;}if(S.net>=gl){return S.t;}
var p=S.t,v=S.net;for(var n=1;n<=360;n++){var t=nth1(S.t,n),q=futVal(S,t,base).net;if(q>=gl){return p +(t - p)*(gl - v)/(q - v||1);}p=t;v=q;}return null;
}
function futEnd(S){
var a=futGoal(S),b=futGoal(S,true);if(goalNow()===null){return 60;}
return Math.max(36,Math.min(120,Math.ceil(((a===null||b===null?S.t + 120*MON*futMs:Math.max(a,b))- S.t)/ futMs / MON)+ 12));
}
function futEvs(a,b){
var o=myDays().map(function(x){return{t:ms(x.d),n:x.n};});
D.assets.forEach(function(q){if(q.end&&YMD.test(q.end)){o.push({t:ms(q.end),n:nmOf(q.name).replace(/ \(종료\)$/,'').replace(/\([^)]*\)$/,'')+ ' 만기'});}});
return o.filter(function(e){return e.t>a&&e.t<=b;}).sort(function(x,y){return x.t - y.t;}).slice(0,6);
}
function tlData(){
var S=futStart(),T={dates:trend.dates.slice(),t:trend.t.slice(),net:trend.net.slice(),total:trend.total.slice(),parent:trend.parent.slice(),est:trend.est.slice(),lo:{},hi:{},nm:{},S:S,n0:trend.dates.length};
var ts=S.live?[S.t]:[],n=futEnd(S),evs=futEvs(S.t,nth1(S.t,n));T.evs=evs;
for(var q=1;q<=n;q++){ts.push(nth1(S.t,q));}evs.forEach(function(e){if(ts.indexOf(e.t)<0){ts.push(e.t);}});ts.sort(function(a,b){return a - b;});
T.rec=[];T.ah=[];T.net.forEach(function(v,i){if(v!==null&&T.total[i]!==null){T.rec.push(i);}});
ts.forEach(function(t){
var i=T.dates.length,z=futVal(S,t),nm=evs.filter(function(e){return e.t===t;}).map(function(e){return e.n;}).join(' · ');
T.dates.push(new Date(t).toISOString().slice(0,10));T.t.push(t);T.net.push(z.net);T.total.push(z.net);T.parent.push(0);T.est.push(true);T.lo[i]=z.lo;T.hi[i]=z.hi;T.nm[i]=nm;T.ah.push(i);
});
var cv=function(p){return{p:p,g:p.length>1?tangents(p):null};},last=T.rec[T.rec.length - 1];
T.idx=T.rec.concat(T.ah);T.last=last;T.t0=T.t[T.rec[0]];T.t1=T.t[T.idx[T.idx.length - 1]];
T.cA=cv(T.rec.map(function(k){return[T.t[k],T.net[k]];}));T.cT=cv(T.rec.map(function(k){return[T.t[k],T.total[k]];}));
T.cB=cv([last].concat(T.ah).map(function(k){return[T.t[k],T.net[k]];}));T.hit=futGoal(S);T.hit0=futGoal(S,true);T.gl=goalNow();
return T;
}
function curveAt(c,t){
var p=c.p,n=p.length;if(n<2||t<=p[0][0]){return p[0][1];}if(t>=p[n - 1][0]){return p[n - 1][1];}
var i=0;while(p[i + 1][0]<t){i++;}var h=c.g.dx[i],m=(t - p[i][0])/ h,m2=m*m,m3=m2*m;
return(2*m3 - 3*m2 + 1)*p[i][1]+(m3 - 2*m2 + m)*h*c.g.t[i]+(3*m2 - 2*m3)*p[i + 1][1]+(m3 - m2)*h*c.g.t[i + 1];
}
function tlY(T,t){return curveAt(t<=T.t[T.last]?T.cA:T.cB,t);}
function tlNear(T,t){return T.idx.reduce(function(b,k){return Math.abs(T.t[k]- t)<Math.abs(T.t[b]- t)?k:b;},T.idx[0]);}
function tlSpan(T){var h=Math.max(T.t[T.last]- T.t0,240*futMs),y=range==='all'?Infinity:Number(range)*365.25*futMs;return Math.min(h,y)/ TL_X;}
function tlLim(T,sp,mx){return[Math.min(T.t0,T.t[T.last]- TL_X*sp),T.t1 - mx*sp];}
function tlFit(T,L,sp){
var R=L + sp,hi=Math.max(1,tlY(T,Math.min(R,T.t1))),mn=0,a=T.t[T.last];if(L<a){hi=Math.max(hi,curveAt(T.cT,L));}
T.idx.forEach(function(k){if(T.t[k]<L||T.t[k]>R){return;}hi=Math.max(hi,k<T.n0?T.total[k]:Math.min(T.hi[k],T.net[k]*1.3),T.net[k]);mn=Math.min(mn,T.net[k]);});
if(T.gl!==null&&T.gl>hi){hi +=(T.gl - hi)*Math.max(0,Math.min(1,(1.9 - T.gl / hi)/ 0.35));}
return{top:Math.max(hi*1.13,TL&&TL.hold||0),lo:mn*1.08};
}
function tlStop(){cancelAnimationFrame(tlRaf);tlRaf=0;}
function futOff(){tlStop();TL=null;tlT=null;tlGrab=null;if(futBox){futBox.hidden=true;}}
function futReset(){futWon=null;futPct=0;}
function tlSet(g,v,thrown){
var s=TL;if(calm()||document.hidden){s.L=g.L;s.m=g.m;s.sp=g.sp;s.go=null;tlRest();return;}
var far=Math.abs(g.L - s.L)/ s.sp;s.go=g;s.v={L:v||0,m:v||0,sp:0};s.om=6.283 /(0.36 + Math.min(0.34,far*0.3));s.z=thrown?0.82:1;tlKick();
}
function tlKick(){if(!tlRaf&&TL&&!document.hidden){TL.ts=0;tlRaf=requestAnimationFrame(tlStep);}else if(document.hidden&&TL){tlRest();}}
function tlStep(ts){
var s=TL;tlRaf=0;if(!s||!tlT||!tlOn()){return;}
var dt=Math.min(0.034,s.ts?(ts - s.ts)/ 1000:0.016),still=true,w=tlW();s.ts=ts;
if(s.go){
var h=dt / 4;for(var n=0;n<4;n++){['L','m','sp'].forEach(function(k){s.v[k]+=(-s.om*s.om*(s[k]- s.go[k])- 2*s.z*s.om*s.v[k])*h;s[k]+=s.v[k]*h;});}
if(['L','m','sp'].every(function(k){return Math.abs(s[k]- s.go[k])/ s.sp*w<0.35&&Math.abs(s.v[k])/ s.sp*w<8;})){s.L=s.go.L;s.m=s.go.m;s.sp=s.go.sp;s.go=null;}else{still=false;}
}
var f=tlFit(tlT,s.L,s.sp),e=1 - Math.exp(-dt / 0.085),op=s.m>tlT.t[tlT.last]+ 1?1:0;
s.top +=(f.top - s.top)*e;s.lo +=(f.lo - s.lo)*e;s.open +=(op - s.open)*e;
if(Math.abs(f.top - s.top)<f.top*0.002&&Math.abs(op - s.open)<0.02){s.top=f.top;s.lo=f.lo;s.open=op;}else{still=false;}
if(still&&!tlGrab){tlRest();return;}
tlPaint(true);if(!still){tlRaf=requestAnimationFrame(tlStep);}
}
function tlRest(){
tlStop();if(TL){TL.go=null;if(futMoved()&&TL.m<=tlT.t[tlT.last]){futReset();}}draw();
}
function tlTo(k,keep){
var T=tlT,s=TL;if(!s||!T||k<0){return;}
var sp=tlSpan(T),l=tlLim(T,sp,TL_X),g={m:T.t[k],sp:keep?s.sp:sp,L:keep?s.L:Math.max(l[0],Math.min(l[1],T.t[k]- TL_X*sp))};
selAt=k;s.show=k;tlSet(g,0,false);if(TL&&TL.go){tlHero(k,false);stepSync();}
}
function tlHome(){if(tlT){tlTo(tlT.last);}}
function tlRange(){
var T=tlT,s=TL;if(!s){draw();return;}var k=tlNear(T,s.m);Array.prototype.forEach.call($('rng').children,function(b){b.setAttribute('aria-pressed',b.dataset.r===range?'true':'false');});tlTo(k);
}
function tlW(){return Math.max(240,Math.floor($('plot').clientWidth))- MONTH_L;}
function tlDraw(){
var T=tlT=tlData(),s=TL,k,fresh=!s;shownT=T;futCtl();
if(fresh){k=selAt>=0&&selAt<T.n0&&T.rec.indexOf(selAt)>=0?selAt:T.last;var sp=tlSpan(T),l=tlLim(T,sp,TL_X);s=TL={m:T.t[k],sp:sp,L:Math.max(l[0],Math.min(l[1],T.t[k]- TL_X*sp)),go:null,open:0,show:k};}
else if(!s.go&&!tlGrab){k=tlNear(T,s.m);s.m=T.t[k];l=tlLim(T,s.sp,(s.m - s.L)/ s.sp);s.L=Math.max(l[0],Math.min(l[1],s.L));}
if(!s.go&&!tlGrab){var f=tlFit(T,s.L,s.sp);s.top=f.top;s.lo=f.lo;s.open=s.m>T.t[T.last]+ 1?1:0;s.show=-1;selAt=k;tlFacts();}
tlPaint(!!s.go||!!tlGrab);tlKeys(true);$('mix').hidden=true;
if(!s.go&&!tlGrab&&!futSlide){
table('순자산 추이와 예상',['날짜','순자산','총합','낮으면','높으면'],T.idx.map(function(q){var a=q>=T.n0;return[dlong(T.dates[q])+(a?' 예상' +(T.nm[q]?' ' + T.nm[q]:''):estTag(q,T)),vF(a?Math.round(T.net[q]/ 1e5)*1e5:T.net[q]),a?'':vF(T.total[q]),a?vH(T.lo[q]):'',a?vH(T.hi[q]):''];}));
if(fresh&&entering){tlNudge();}
}
return T.idx;
}
function tlNudge(){
if(calm()||pref('asset.tlSeen','')==='1'){return;}
setTimeout(function(){if(!TL||TL.go||tlGrab||!tlOn()||document.hidden||selAt!==tlT.last){return;}prefSet('asset.tlSeen','1');TL.show=selAt;TL.go={L:TL.L,m:TL.m,sp:TL.sp};TL.v={L:620 / tlW()*TL.sp,m:0,sp:0};TL.om=9;TL.z=0.7;tlKick();},1300);
}
function tlSay(T,k){
var S=T.S,ahead=k>=T.n0,now=ahead&&S.live&&T.t[k]===S.t,v=T.net[k],pi=T.rec.indexOf(k),pv=pi>0?T.rec[pi - 1]:-1,a;
var ch=ahead&&T.gl!==null?tlShift(T):'';if(now){a=ch;}else if(ahead){a=vH(T.lo[k])+ '~' + vH(T.hi[k])+(ch?' · ' + ch:'');}
else{a=pv>=0?vSH(v - T.net[pv]):'첫 기록';}
return{l:dnear(T.dates[k])+(now?'':ahead?' 예상':estTag(k,T)),v:vF(ahead&&!now?Math.round(v / 1e5)*1e5:v),a:a};
}
function tlHero(k,quick){var q=tlSay(tlT,k);futSlide=quick;setHero(q.l,q.v,q.a);$('hS').classList.toggle('up',/^\+/.test(q.a));$('hS').classList.toggle('down',/^−/.test(q.a));futSlide=false;}
function tlShift(T){
if(!futMoved()){return '';}if(T.hit===null){return '30년 안엔 안 닿아요';}if(T.hit0===null){return futYm(T.hit)+ '에 닿아요';}
var n=Math.round((T.hit0 - T.hit)/ futMs / MON);return n===0?'':Math.abs(n)+ '달 ' +(n>0?'빨리':'늦게');
}
function tlKeys(force){
var ks=$('keys'),away=selAt!==tlT.last||TL.sp!==tlSpan(tlT),b=$('tlNow');if(!force&&!!b===away){return;}ks.textContent='';if(!away){return;}
b=el('button','kb tlNow','오늘로');b.type='button';b.id='tlNow';b.setAttribute('aria-label','가장 최근 기록으로 돌아가기');b.onclick=function(){buzz(6);tlHome();$('plot').focus();};ks.appendChild(b);
}
function futYm(t){var d=new Date(t);return(d.getUTCFullYear()%100)+ '년 ' +(d.getUTCMonth()+ 1)+ '월';}
function tlPaint(moving){
var T=tlT,S=T.S,s=TL,f=frame();f.b=28;f.r=0;f.t=26;
var w=f.W - f.l,x=function(t){return f.l +(t - s.L)/ s.sp*w;},y=function(v){return f.t +(1 -(v - s.lo)/(s.top - s.lo))*(f.H - f.t - f.b);},P=function(arr,key){return arr.map(function(k){return[x(T.t[k]),y(T[key][k])];});};
var k=s.go&&s.show>=0?s.show:tlNear(T,s.m),was=selAt;selAt=k;futSlide=moving||futSlide;
var svg=svgBox(f,moving?'순자산':'순자산 추이, ' + dlong(T.dates[T.rec[0]])+ '부터 ' + futYm(T.t1)+ ' 예상까지. 옆으로 끌면 날짜가 움직여요'),df=sv('defs',{},svg),cl=sv('clipPath',{id:'tlC'},df);sv('rect',{x:f.l,y:0,width:w,height:f.H - f.b + 1},cl);
gradient(svg);var g1=sv('linearGradient',{id:'tlF',x1:0,y1:0,x2:1,y2:0},df);sv('stop',{offset:0,'class':'tlF0'},g1);sv('stop',{offset:1,'class':'tlF1'},g1);
var ticks=scale(Math.min(0,s.lo),s.top / 1.06,3).ticks;gridY(svg,f,ticks,y);tlMonths(svg,f,s,x,moving);
var g=sv('g',{'clip-path':'url(#tlC)'},svg),base=y(Math.max(0,s.lo)),pn=P(T.rec,'net'),pt=P(T.rec,'total'),end=pn[pn.length - 1],fx=estPaths(T.rec,function(q){return x(T.t[q]);},y,T.net,T),up=[end].concat(P(T.ah,'hi')),dn=P(T.ah,'lo').reverse();
var both=T.rec.some(function(q){return T.total[q]- T.net[q]>1;}),poly=function(a){return a.map(function(p){return p[0].toFixed(1)+ ',' + p[1].toFixed(1);}).join('L');};
sv('path',{d:'M' + poly(up.concat(dn))+ 'Z','class':'futA'},g);
if(pn.length>1){
if(both){sv('path',{d:smooth(pt)+ 'L' + poly([end])+ smooth(pn.slice().reverse()).replace(/^M/,'L')+ 'Z','class':'parA'},g);sv('path',{d:smooth(pt),'class':'ln tot'},g);}
sv('path',{d:smooth(pn)+ 'L' + end[0].toFixed(1)+ ',' + base.toFixed(1)+ 'L' + pn[0][0].toFixed(1)+ ',' + base.toFixed(1)+ 'Z','class':'wash'},g);
}
if(T.gl!==null&&y(T.gl)>10){
var gy=Math.round(y(T.gl))+ 0.5;sv('line',{x1:f.l,x2:f.W,y1:gy,y2:gy,'class':'goal'},svg);
if(s.open>0.5&&T.hit0!==null&&futMoved()){sv('circle',{cx:x(T.hit0).toFixed(1),cy:gy,r:4,'class':'futG was'},g);}
if(T.hit!==null&&T.hit>S.t){sv('circle',{cx:x(T.hit).toFixed(1),cy:gy,r:5,'class':'futG'},g);}
}
if(futMoved()){sv('path',{d:smooth([end].concat(T.ah.map(function(q){return[x(T.t[q]),y(futVal(S,T.t[q],true).net)];}))),'class':'ln was'},g);}
var solid=sv('path',{d:fx.solid,'class':'ln net' +(entering?' draw':'')},g);if(entering){solid.setAttribute('pathLength','1');}if(fx.dash){sv('path',{d:fx.dash,'class':'ln net est'},g);}
sv('path',{d:smooth([end].concat(P(T.ah,'net'))),'class':'ln fut est'},g);
T.rec.forEach(function(q){if(memoOf(T.dates[q])&&x(T.t[q])>f.l){sv('path',{d:'M' + x(T.t[q]).toFixed(1)+ ',' +(f.H - f.b - 1)+ 'l3,-4l-3,-4l-3,4Z','class':'mtick'},g);}});
sv('rect',{x:f.W - 30,y:0,width:31,height:f.H - f.b,fill:'url(#tlF)'},svg);
labelsY(svg,f,ticks,y);
var mx=x(s.m),my=y(tlY(T,s.m)),used=tlFlags(svg,f,T,x,k,y);
sv('line',{x1:mx.toFixed(1),x2:mx.toFixed(1),y1:6,y2:f.H - f.b,'class':'tlM'},svg);
dot(svg,mx.toFixed(1),my.toFixed(1),s.m>T.t[T.last]+ 1?'pt fut':'pt net');
tlLabels(svg,f,T,s,x,y,both,k,mx,my,moving,used);
if(k!==was||!moving){var fresh=!moving||s.go&&s.show>=0;if(moving&&k!==was&&tlGrab){buzz(3);}if(!(s.go&&s.show>=0)){tlHero(k,moving||!fresh);}if(moving){stepSync();}}
tlKeys(false);futSlide=false;if(futBox){futBox.style.setProperty('--o',s.open.toFixed(2));futBox.classList.toggle('ahead',s.open>0.5);}
}
function tlLabels(svg,f,T,s,x,y,both,k,mx,my,moving){
var gl=T.gl,gy=gl===null?-99:y(gl),xl=x(T.t[T.last]),yt=y(T.total[T.last]),yn=y(T.net[T.last]),put=function(tx,ax,ay,an,cls){sv('text',{x:ax.toFixed(1),y:ay.toFixed(1),'text-anchor':an,'class':cls},svg).textContent=tx;};
if(gl!==null&&gy>10){
var gt='목표',left=y(tlY(T,s.L + s.sp*0.25))>gy + 14;put(gt,left?f.l + 4:f.W - 34,gy - 7,left?'start':'end','goalT halo');
}
if(both&&xl>f.l + 96&&xl<f.W + 60){
var ex=Math.min(xl,f.W - 34),ty=yt - 9;if(Math.abs(ty -(gy - 7))<15||(gy>ty - 13&&gy<ty + 4)){ty=Math.max(gy + 16,ty);}if(ty<yt - 4||ty<yn - 20){put('총합',ex,ty,'end','end sub halo');}
}
if(futMoved()&&s.m>T.S.t){var d=futVal(T.S,s.m).net - futVal(T.S,s.m,true).net;if(Math.abs(d)>=5e4){var tx=vSH(Math.round(d / 1e4)*1e4),l=mx - tw(tx,13)- 14>f.l,by=d>0?my - 14:my + 24;put(tx,l?mx - 12:mx + 12,Math.max(16,Math.min(f.H - f.b - 8,by)),l?'end':'start','end halo');}}
}
function tlMonths(svg,f,s,x){
var g=sv('g',{'class':'grid'},svg),pm=(x(MON*futMs)- x(0)),st=[6,12,24,60].filter(function(n){return n*pm>=60;})[0]||120,a=new Date(s.L),n=a.getUTCFullYear()*12 + a.getUTCMonth(),z=new Date(s.L + s.sp),e=z.getUTCFullYear()*12 + z.getUTCMonth();
for(n=Math.floor(n / st)*st;n<=e;n +=st){var xx=x(Date.UTC(Math.floor(n / 12),n%12,1));if(xx<f.l + 8||xx>f.W - 14){continue;}sv('text',{x:xx.toFixed(1),y:f.H - 6,'text-anchor':'middle','class':'tick' +(n%12?' mo':' yr')},g).textContent=n%12?n%12 + 1 + '월':Math.floor(n / 12)%100 + '년';}
}
function tlFlags(svg,f,T,x,sel,y){
var ev=T.evs.map(function(e){return{n:e.n,x:x(e.t),y:y(T.net[T.t.indexOf(e.t)]),on:T.t[sel]===e.t};}).filter(function(e){return e.x<f.W - 4&&e.x>f.l + 2;});
svg.setAttribute('aria-label',svg.getAttribute('aria-label')+ '. 앞날의 일: ' + T.evs.map(function(e){return e.n + ' ' + dlong(new Date(e.t).toISOString().slice(0,10));}).join(', '));if(!ev.length){return;}
var g=sv('g',{'class':'futF'},svg),last=-99;ev.forEach(function(e){if(e.x - last>=9||e.on){sv('circle',{cx:e.x.toFixed(1),cy:e.y.toFixed(1),r:4.5,'class':'futT' +(e.on?' on':'')},g);last=e.x;}});
var o=ev.filter(function(e){return e.on;})[0];if(!o){return;}
var w=tw(o.n,12),ty=o.y + 24;if(ty>f.H - f.b - 4){ty=o.y - 14;}
sv('text',{x:Math.max(f.l,Math.min(o.x - 4,f.W - w - 4)).toFixed(1),y:ty.toFixed(1),'text-anchor':'start','class':'evT halo on'},g).textContent=o.n;
}
function futCtl(){
if(!futBox){
futBox=el('div','futC');futBox.id='futC';var A=el('div','futS'),B=el('div','futQ');B.id='futQ';A.id='futS';
var row=function(id,name,lo,hi,st,set){
var r=el('label','futR'),a=el('span','futK',name),i=document.createElement('input'),v=el('b','futV','');i.type='range';i.id=id;i.min=lo;i.max=hi;i.step=st;v.id=id + 'V';
i.addEventListener('input',function(){set(Number(i.value));futFill();if(!tlOn()||!TL){return;}TL.hold=TL.hold||TL.top; if(calm()||document.hidden){draw();return;}tlT=tlData();shownT=tlT;tlStop();TL.go=null;TL.show=-1;futSlide=true;tlPaint(true);tlKick();tlHero(tlNear(tlT,TL.m),true);});
i.addEventListener('change',function(){if(!tlOn()||!TL){return;}TL.hold=0;if(calm()||document.hidden){draw();}else{tlKick();}});
r.appendChild(a);r.appendChild(i);r.appendChild(v);A.appendChild(r);return i;
};
row('futM','매달',0,200,5,function(x){var b=Math.round(futMon0()/ 1e4);futWon=Math.abs(x - b)<5?null:x*1e4;if(futWon===null){buzz(4);}});
row('futB','비트코인',-80,200,5,function(x){var was=futPct;futPct=Math.abs(x)<8?0:x / 100;if(was&&!futPct){buzz(4);}});
futBox.appendChild(B);futBox.appendChild(A);$('mix').parentNode.insertBefore(futBox,$('mix'));
}
$('futM').max=Math.max(200,Math.ceil(futMon0()/ 1e4 / 50)*100);$('futM').value=futMon()/ 1e4;$('futB').value=futPct*100;futBox.hidden=false;futFill();
}
function futFill(){
var m=futMon(),p=Math.round(futPct*100),a=$('futMV'),b=$('futBV'),at=function(v,i){return((v - i.min)/(i.max - i.min)*100).toFixed(1)+ '%';};
a.textContent=hid()?DASH_S:vH(m);b.textContent=p===0?'0%':(p>0?'+':'−')+ Math.abs(p)+ '%';
$('futM').setAttribute('aria-valuetext',a.textContent);$('futB').setAttribute('aria-valuetext',p===0?'지금 그대로':'1년에 걸쳐 ' + b.textContent);
[['futM',m / 1e4,futMon0()/ 1e4],['futB',p,0]].forEach(function(z){var i=$(z[0]);i.style.setProperty('--v',at(Math.max(z[1],z[0]==='futB'?0:-1),i));if(z[0]==='futB'){i.style.setProperty('--va',at(Math.min(z[1],0),i));}i.style.setProperty('--zf',String((z[2]- i.min)/(i.max - i.min)));});
}
function tlFacts(){
var B=$('futQ'),T=tlT,sig,add=function(n,v,fn,aria){var b=el('button','futR fq','');b.type='button';b.appendChild(el('span','futK',n));b.appendChild(el('b','futV',v));b.appendChild(chevIcon());b.setAttribute('aria-label',aria);b.onclick=function(){buzz(6);fn();};B.appendChild(b);};
var ya=yearAgo(T.last,trend.net,trend),from=ya>=0?ya:T.rec[0],d=T.net[T.last]- T.net[from];sig=[T.gl,T.hit0,d,hid(),usd()].join('|');if(B.dataset.s===sig){return;}B.dataset.s=sig;B.textContent='';
if(T.gl===null){add('목표','정하기',openGoal,'목표 금액 정하기');}
else if(T.S.net>=T.gl){add('목표','이뤘어요',openGoal,'목표를 이뤘어요. 새 목표 정하기');}
else{add('목표',T.hit0===null?'30년 넘게':futYm(T.hit0),function(){if(tlT.hit0===null){openGoal();return;}tlTo(tlNear(tlT,Math.min(tlT.t1,nth1(tlT.hit0,1))));},'목표에 닿는 때로 가기');}
if(T.rec.length>1){add(ya>=0?'지난 1년':'처음부터',vSH(d),function(){cmpPre=ya>=0?'12':'all';goPlace('cmp');},'무엇이 달라졌는지 분석 보기');}
}
(function(){
var c=$('charts'),p=$('plot'),hold=0,st=null;
var mine=function(e){return tlOn()&&TL&&tlT&&p.contains(e.target);},live=function(e){return st&&st.id===e.pointerId;};
var at=function(cx){return TL.L +(cx - p.getBoundingClientRect().left - MONTH_L)/ tlW()*TL.sp;};
var read=function(cx){var k=tlNear(tlT,Math.max(TL.L,Math.min(TL.L + TL.sp*0.97,at(cx))));if(k===selAt&&TL.m===tlT.t[k]){return;}TL.m=tlT.t[k];tlKick();};
c.addEventListener('pointerdown',function(e){
if(!mine(e)){return;}e.stopPropagation();if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)){return;}
var run=!!TL.go;if(run){TL.go=null;}st=tlGrab={id:e.pointerId,x:e.clientX,y:e.clientY,bx:e.clientX,L:TL.L,mx:(TL.m - TL.L)/ TL.sp,on:run?'pan':'',cx:e.clientX,v:[[e.timeStamp,e.clientX]]};TL.show=-1;
try{p.setPointerCapture(e.pointerId);}catch(x){}$('heroBox').setAttribute('aria-busy','true');clearTimeout(hold);
hold=setTimeout(function(){if(st&&!st.on&&TL){st.on='read';buzz(8);c.classList.add('reading');read(st.cx);}},220);
},true);
c.addEventListener('pointermove',function(e){
if(!live(e)){if(mine(e)){e.stopPropagation();}return;}e.stopPropagation();if(!TL){return;}st.cx=e.clientX;var dx=e.clientX - st.x,dy=e.clientY - st.y;
if(!st.on){if(Math.abs(dy)>10&&Math.abs(dy)>Math.abs(dx)){st.on='no';clearTimeout(hold);}else if(Math.abs(dx)>10){clearTimeout(hold);st.on='pan';st.bx=st.x +(dx>0?10:-10);}}
if(st.on==='read'){read(e.clientX);return;}if(st.on!=='pan'){return;}
st.v.push([e.timeStamp,e.clientX]);while(st.v.length>2&&e.timeStamp - st.v[0][0]>90){st.v.shift();}
var w=tlW(),l=tlLim(tlT,TL.sp,st.mx),L=st.L -(e.clientX - st.bx)/ w*TL.sp,in_=Math.max(l[0],Math.min(l[1],L)),over=(L - in_)/ TL.sp*w;
TL.L=in_ +(over<0?-1:1)*Math.abs(over)*w*0.55 /(w + 0.55*Math.abs(over))/ w*TL.sp;TL.m=in_ + st.mx*TL.sp;tlKick();
},true);
var end=function(e,cancel){
if(!live(e)){return;}e.stopPropagation();var a=st;st=tlGrab=null;clearTimeout(hold);c.classList.remove('reading');$('heroBox').removeAttribute('aria-busy');if(!TL||!tlT||!tlOn()){return;}
if(a.on==='pan'){
var f=a.v[0],dt=e.timeStamp - f[0],v=!cancel&&dt>8&&dt<220?(e.clientX - f[1])/ dt*1000:0,w=tlW(),sp=tlSpan(tlT),l=tlLim(tlT,sp,a.mx),per=TL.sp / w;
var stop=TL.m - v*0.499*per,k=tlNear(tlT,Math.max(l[0]+ a.mx*sp,Math.min(l[1]+ a.mx*sp,stop))),t=tlT.t[k];
tlSet({L:Math.max(l[0],Math.min(l[1],t - a.mx*sp)),m:t,sp:sp},-v*per,Math.abs(v)>60);return;
}
if(!a.on&&!cancel){k=tlNear(tlT,at(e.clientX));if(at(e.clientX)>TL.L){if(k!==selAt){buzz(6);}tlTo(k,true);return;}}
tlRest();
};
c.addEventListener('pointerup',function(e){end(e,false);},true);c.addEventListener('pointercancel',function(e){end(e,true);},true);
c.addEventListener('pointerleave',function(e){if(mine(e)){e.stopPropagation();}},true);
c.addEventListener('keydown',function(e){
if(!mine(e)||!shown.length){return;}var d={ArrowLeft:-1,ArrowRight:1}[e.key];
if(d){e.preventDefault();e.stopPropagation();stepBy(d);}else if(e.key==='Home'){e.preventDefault();e.stopPropagation();tlTo(tlT.rec[0]);}else if(e.key==='End'){e.preventDefault();e.stopPropagation();tlHome();}
},true);
document.addEventListener('visibilitychange',function(){if(document.hidden&&TL&&(TL.go||st)){st=tlGrab=null;if(TL.go){TL.L=TL.go.L;TL.m=TL.go.m;TL.sp=TL.go.sp;TL.go=null;}if(tlOn()&&tlT){tlRest();}}});
})();
var coins=null;
function coinStage(p,W,H,T,i){
var most=0;T.dates.forEach(function(_,k){most=Math.max(most,T.cats.reduce(function(s,c){return s +(c.values[k]>0?c.values[k]:0);},0));});
var tot=T.cats.reduce(function(s,c){return s +(c.values[i]>0?c.values[i]:0);},0),names=(T.src||[]).map(function(j){return allA()[j];}),keepOld=coins&&coins.box.isConnected&&coins.W===W&&coins.H===H&&!entering,again=!keepOld&&coins&&coins.box.isConnected&&!entering;
if(!keepOld){if(coins){coins.stop();}p.textContent='';coins=coinWorld(p,W,H);}
var k=W*H*0.46 /(most||1);
coins.set(T.cats.map(function(c,j){var v=c.values[i]>0?c.values[i]:0;return{id:c.name,a:T.cats.length===names.length||j<T.cats.length - 1?names[j]:null,r:v?Math.max(24,Math.min(Math.min(W,H)*0.42,Math.sqrt(v*k / Math.PI))):0,pc:tot?Math.round(v / tot*100):0,v:v};}),again);
}
function coinWorld(p,W,H){
var box=el('div','coins'),B=[],raf=0,last=0,held=null,still=0,G=2600;p.appendChild(box);box.setAttribute('role','group');box.setAttribute('aria-label','자산별 동전');
var put=function(b){
var d=Math.round(b.r*2),sq=Math.max(-0.12,Math.min(0.12,b.s));if(d!==b.d){b.d=d;b.el.style.setProperty('width',d + 'px');b.el.style.setProperty('height',d + 'px');b.el.classList.toggle('sm',d<72);}
b.el.style.setProperty('transform','translate(' +(b.x - b.r).toFixed(1)+ 'px,' +(b.y - b.r).toFixed(1)+ 'px) scale(' +(1 + sq).toFixed(3)+ ',' +(1 - sq).toFixed(3)+ ')' +(b===held?' scale(.97)':''));
};
var fit=function(){
for(var n=0;n<6;n++){
B.forEach(function(b){if(b.x<b.r){b.x=b.r;if(b.vx<0){b.vx*=-0.3;}}if(b.x>W - b.r){b.x=W - b.r;if(b.vx>0){b.vx*=-0.3;}}if(b.y>H - b.r){b.y=H - b.r;if(b.vy>0){if(b.vy>260){b.sv +=b.vy / 260;}b.vy=b.vy>90?b.vy*-0.28:0;}b.vx*=0.985;}});
for(var i=0;i<B.length;i++){for(var j=i + 1;j<B.length;j++){
var a=B[i],b=B[j],dx=b.x - a.x,dy=b.y - a.y,m=a.r + b.r + 2,q=Math.sqrt(dx*dx + dy*dy)||0.01;if(q>=m){continue;}
var nx=dx / q,ny=dy / q,ma=a===held?0:b===held?1:b.r*b.r /(a.r*a.r + b.r*b.r),mb=1 - ma,o=(m - q)*0.8;if(a===held){mb=1;}
a.x -=nx*o*ma;a.y -=ny*o*ma;b.x +=nx*o*mb;b.y +=ny*o*mb;
var rv=(b.vx - a.vx)*nx +(b.vy - a.vy)*ny;if(rv<0){var im=-(1 +(rv<-120?0.25:0))*rv;a.vx -=im*nx*ma;a.vy -=im*ny*ma;b.vx +=im*nx*mb;b.vy +=im*ny*mb;}
}}
}
};
var step=function(h){
B.forEach(function(b){b.r +=(b.to - b.r)*Math.min(1,h*9);b.sv +=(-b.s*420 - b.sv*26)*h;b.s +=b.sv*h;if(b===held){return;}b.vy +=G*h;b.vx*=1 - 1.2*h;b.vy*=1 - 0.4*h;b.x +=b.vx*h;b.y +=b.vy*h;});
B=B.filter(function(b){if(b.to===0&&b.r<3){b.el.remove();return false;}return true;});fit();
};
var loop=function(t){
raf=0;if(!box.isConnected){return;}var dt=Math.min(0.034,last?(t - last)/ 1000:0.016);last=t;var old=B.map(function(b){return[b.x,b.y,b.r];});
for(var n=0;n<3;n++){step(dt / 3);}B.forEach(put);
var mv=B.some(function(b,j){return!old[j]||Math.abs(b.x - old[j][0])+ Math.abs(b.y - old[j][1])+ Math.abs(b.r - old[j][2])>0.25;});still=mv||held?0:still + 1;
if(still<12){raf=requestAnimationFrame(loop);}else{B.forEach(function(b){b.vx=b.vy=0;b.s=b.sv=0;put(b);});last=0;}
};
var wake=function(now){still=0;if(now===true||calm()){for(var n=0;n<600;n++){step(0.01);}B.forEach(function(b){b.s=0;put(b);});return;}if(!raf){last=0;raf=requestAnimationFrame(loop);}};
var pt=null;
box.addEventListener('pointerdown',function(e){
e.stopPropagation();if(!e.isPrimary||held){return;}var n=e.target.closest?e.target.closest('.coin'):null,b=B.filter(function(q){return q.el===n;})[0];if(!b){return;}
var r=box.getBoundingClientRect();pt={id:e.pointerId,x0:e.clientX,y0:e.clientY,ox:e.clientX - r.left - b.x,oy:e.clientY - r.top - b.y,on:false,l:[[e.timeStamp,e.clientX,e.clientY]]};
held=b;b.vx=b.vy=0;try{box.setPointerCapture(e.pointerId);}catch(z){}put(b);if(!calm()){wake();}
});
box.addEventListener('pointermove',function(e){
if(!pt||e.pointerId!==pt.id){return;}e.stopPropagation();if(!pt.on&&Math.abs(e.clientX - pt.x0)+ Math.abs(e.clientY - pt.y0)<10){return;}pt.on=true;
var r=box.getBoundingClientRect();held.x=Math.max(held.r,Math.min(W - held.r,e.clientX - r.left - pt.ox));held.y=Math.max(held.r,Math.min(H - held.r,e.clientY - r.top - pt.oy));pt.l.push([e.timeStamp,e.clientX,e.clientY]);while(pt.l.length>2&&e.timeStamp - pt.l[0][0]>80){pt.l.shift();}if(calm()){put(held);}else{wake();}
});
var up=function(e){
if(!pt||e.pointerId!==pt.id){return;}e.stopPropagation();var s=pt,b=held,a=s.l[0],dt=e.timeStamp - a[0];pt=null;held=null;put(b);
if(e.type==='pointerup'&&!s.on){coinOpen(b.a);return;}
if(e.type==='pointerup'&&dt>8){var lim=function(v){return Math.max(-1800,Math.min(1800,v));};b.vx=lim((e.clientX - a[1])/ dt*1000);b.vy=lim((e.clientY - a[2])/ dt*1000);}wake();
};
box.addEventListener('pointerup',up);box.addEventListener('pointercancel',up);
box.addEventListener('click',function(e){if(e.detail===0){var n=e.target.closest('.coin'),b=B.filter(function(q){return q.el===n;})[0];if(b){coinOpen(b.a);}}});
return{box:box,W:W,H:H,stop:function(){cancelAnimationFrame(raf);raf=0;},all:function(){return B;},
set:function(list,now){
var fresh=!B.length,x=0;
list.slice().sort(function(a,b){return b.r - a.r;}).forEach(function(q,j){
var b=B.filter(function(z){return z.id===q.id;})[0];if(!b&&!q.r){return;}
if(!b){var n=el('button','coin');n.type='button';n.appendChild(q.a?aIco(q.a.name):el('span','coinN','그 밖'));if(q.a){n.appendChild(el('span','coinN',q.id.replace(/\(.*\)$/,'')));}n.appendChild(el('span','coinP',''));box.appendChild(n);
x=W*[0.32,0.72,0.5,0.2,0.85,0.4,0.62,0.1][j%8];b={id:q.id,a:q.a,el:n,x:x,y:fresh?-q.r - 30 - j*46:-q.r,vx:0,vy:0,r:q.r,to:q.r,s:0,sv:0,d:0};B.push(b);}
b.to=q.r;b.el.querySelector('.coinP').textContent=q.pc + '%';b.el.setAttribute('aria-label',q.id + ' ' + vF(q.v)+ vU()+ ', ' + q.pc + '%. 누르면 이 자산 그래프');
});wake(now);
}};
}
function coinOpen(a){if(!a){return;}buzz(8);oneA=a.name;view='trend';selAt=-1;selA=-1;tipOn=false;animNext=true;draw();$('whatK').focus();}
function towerBox(date,vals){
var gl=goalNow(),net=recSum(vals,date).net,before=recList().filter(function(o){return o.date<date;}),nets=before.map(function(o){return{d:o.date,n:recSum(o.vals,o.date).net};});
var unit=gl?gl / 10:0,on=gl?Math.max(0,Math.min(10,Math.floor(net / unit))):3,all=gl?10:3,top=nets.reduce(function(m,o){return Math.max(m,o.n);},0),fresh=!!gl&&nets.length>0&&on>Math.min(10,Math.floor(top / unit));
var b=el('button','tow' +(fresh?' fresh':''));b.type='button';b.id='tower';var s=el('span','towS');s.setAttribute('aria-hidden','true');s.style.setProperty('--n',String(all));
for(var j=0;j<all;j++){var c=el('i',j<on?'in':'');c.style.setProperty('--i',String(j));c.style.setProperty('--x',[-2,3,-1,2,-3,1,3,-2,2,0][j]+ 'px');if(fresh&&j===on - 1){c.className='in new';}s.appendChild(c);}b.appendChild(s);
if(gl){
var t=el('span','towT'),a='',z='',at=on*unit;
if(fresh){var f0=nets.filter(function(o){return o.n>=at - unit;})[0],m=f0?monthsBetween(f0.d,date):0;a=on>=10?'목표에 닿았어요':vH(at)+ '을 넘었어요';z=f0&&m>0&&on>1?vH(at - unit)+ '에서 ' + m + '달 만에':'';}
else if(on>=10){a='목표를 넘었어요';z='목표 ' + vH(gl);}
else{a='목표의 ' + Math.floor(net / gl*100)+ '%';z='다음 동전까지 ' + vH((on + 1)*unit - net);}
t.appendChild(el('b','',a));if(z){t.appendChild(el('span','',z));}b.appendChild(t);b.setAttribute('aria-label',a +(z?', ' + z:'')+ '. 동전 하나는 목표의 10%');
}else{b.setAttribute('aria-label','동전 쌓기');}
if(fresh&&!calm()){setTimeout(function(){if(b.isConnected){buzz([10,60,16]);}},900);}
b.onclick=function(){s.classList.remove('hop');void s.offsetWidth;s.classList.add('hop');buzz(6);};return b;
}
var holdD=null;
function homeHold(){return!!holdD;}
function holdSave(seen){
var s=Object.create(null),j=0;seen.forEach(function(n){s[n]=true;});
ordSet(ordSort(D.assets.map(function(a){return a.name;}),function(n){return n;}).map(function(n){return s[n]?seen[j++]:n;}));
}
(function(){
var r=$('rows'),tm=0,w=null,d=null;
var xy=function(n){return{x:n.offsetLeft,y:n.offsetTop,w:n.offsetWidth,h:n.offsetHeight};};
var go=function(n,x,y,up){if(x||y||up){n.style.setProperty('transform','translate(' + x.toFixed(1)+ 'px,' + y.toFixed(1)+ 'px)' +(up?' scale(1.02)':''));}else{n.style.removeProperty('transform');}};
var seenAt=function(n){try{var m=new DOMMatrix(getComputedStyle(n).transform);return{x:m.m41||0,y:m.m42||0};}catch(x){return{x:0,y:0};}};
var drop=function(){clearTimeout(tm);tm=0;w=null;};
var lift=function(){
var n=w.n,l=n.parentNode,k=w;tm=0;w=null;if(mode!=='home'||stale||busy||fdMoving()||!l||!n.isConnected){return;}
var rows=[].slice.call(l.querySelectorAll('.rowB')),at=seenAt(n);l.classList.add('moving');rows.forEach(function(q){q.classList.remove('settle');if(q!==n){go(q,0,0);}});
d=holdD={n:n,l:l,rows:rows,s:rows.map(xy),from:rows.indexOf(n),to:rows.indexOf(n),id:k.id,x0:k.x,y0:k.y,x:k.x,y:k.y,bx:at.x,by:at.y,t0:l.scrollTop,raf:0};
if(l.scrollHeight<=l.clientHeight + 1){l.classList.add('fits');}n.classList.add('lift');buzz(10);place();d.raf=requestAnimationFrame(edge);
};
var place=function(){
var a=d.s[d.from],last=d.s[d.s.length - 1],wide=d.s.some(function(q){return Math.abs(q.x - a.x)>8;}),sc=d.l.scrollTop - d.t0;
var far=Math.max.apply(null,d.s.map(function(q){return q.x;})),x=wide?Math.max(d.s[0].x - a.x,Math.min(far - a.x,d.bx + d.x - d.x0)):0,y=Math.max(d.s[0].y - a.y,Math.min(last.y - a.y,d.by + d.y - d.y0 + sc));go(d.n,x,y,true);
var to=d.from,best=1e9;d.s.forEach(function(q,i){var g=Math.pow(a.x + x - q.x,2)+ Math.pow(a.y + y - q.y,2);if(g<best){best=g;to=i;}});
if(to===d.to){return;}d.to=to;buzz(4);
d.rows.forEach(function(q,i){if(i===d.from){return;}var j=d.from<i&&i<=to?i - 1:to<=i&&i<d.from?i + 1:i;go(q,d.s[j].x - d.s[i].x,d.s[j].y - d.s[i].y);});
};
var edge=function(){
if(!d){return;}if(!d.l.isConnected){stop();return;}
var b=d.l.getBoundingClientRect(),v=d.y<b.top + 32?-Math.ceil((b.top + 32 - d.y)/ 6):d.y>b.bottom - 32?Math.ceil((d.y - b.bottom + 32)/ 6):0,was=d.l.scrollTop;
if(v&&!d.l.classList.contains('fits')){d.l.scrollTop=was + Math.max(-10,Math.min(10,v));if(d.l.scrollTop!==was){place();}}d.raf=requestAnimationFrame(edge);
};
var stop=function(){var o=d;d=holdD=null;swAt=Date.now();if(o){cancelAnimationFrame(o.raf);}return o;};
var end=function(keep){
var o=stop();if(!o||!o.l.isConnected){return;}var n=o.n,at=seenAt(n),was=xy(n),to=keep?o.to:o.from;o.l.classList.remove('moving');
if(to!==o.from){
o.rows.forEach(function(q){if(q!==n){go(q,0,0);}});o.l.insertBefore(n,to>o.from?o.rows[to].nextSibling:o.rows[to]);buzz(10);
holdSave([].map.call(o.l.querySelectorAll('.rowB'),function(q){return q.dataset.a;}));
}else{o.rows.forEach(function(q){if(q!==n){go(q,0,0);}});}
var now=xy(n);go(n,was.x + at.x - now.x,was.y + at.y - now.y,true);void n.offsetWidth;n.classList.remove('lift');n.classList.add('settle');go(n,0,0);
setTimeout(function(){if(!d||d.n!==n){n.classList.remove('settle');}if(!d||d.l!==o.l){o.l.classList.remove('fits');}},420);
};
r.addEventListener('pointerdown',function(e){
if(d){e.stopPropagation();return;}drop();if(mode!=='home'||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||r.classList.contains('sliding')){return;}
var n=e.target.closest?e.target.closest('.dn .rowB'):null;if(!n||n.parentNode.children.length<2||n.closest('.glide')){return;}
w={n:n,id:e.pointerId,x:e.clientX,y:e.clientY};tm=setTimeout(lift,400);
},true);
window.addEventListener('pointermove',function(e){
if(w&&e.pointerId===w.id&&Math.abs(e.clientX - w.x)+ Math.abs(e.clientY - w.y)>10){drop();}
if(!d||e.pointerId!==d.id){return;}e.stopPropagation();if(!d.l.isConnected){stop();return;}d.x=e.clientX;d.y=e.clientY;place();
},true);
['pointerup','pointercancel'].forEach(function(t){window.addEventListener(t,function(e){if(w&&e.pointerId===w.id){drop();}if(!d||e.pointerId!==d.id){return;}e.stopPropagation();end(t==='pointerup');},true);});
r.addEventListener('touchmove',function(e){if(d&&e.cancelable){e.preventDefault();}},{passive:false});
r.addEventListener('contextmenu',function(e){if(mode==='home'&&e.target.closest&&e.target.closest('.rowB')){e.preventDefault();}});
window.addEventListener('blur',function(){drop();if(d){end(false);}});
document.addEventListener('visibilitychange',function(){if(document.hidden){drop();if(d){end(false);}}});
})();
var KIND=['btc','pig','bank','book','shield','house','sprout','chart','dollar','wallet','gold','umbrella','car','heart','star'];
function kinds(list){
var used={};list.forEach(function(k){used[k]=(used[k]||0)+ 1;});var free=KIND.filter(function(k){return!used[k];}),seen={};
return list.map(function(k){if(k==='etc'){return k;}if(seen[k]){return free.shift()||k;}seen[k]=true;return k;});
}
function assetKind(name){var A=allA(),l=kinds(A.map(function(a){return icoOf(a.name);})),r='star';A.forEach(function(a,i){if(a.name===name){r=l[i];}});return r;}
function catKind(cat){var r='';if(D&&D.manage&&Array.isArray(D.manage.list)){D.manage.list.forEach(function(a){if(!r&&a.cat===cat){r=icoOf(a.name);}});}if(!r){(D?D.assets:[]).forEach(function(a){if(!r&&a.cat===cat){r=icoOf(a.name);}});}return r||(/기타|그 밖/.test(cat)?'etc':icoGuess(cat));}
function graphTint(){
var c=$('charts'),one=oneA&&view==='trend'&&place==='see'&&oneTrend(oneA);if(!c.style||!c.style.setProperty){return;}
c.setAttribute('data-one',!one?'':oneFlat(one)?'flat':'on');if(oneA&&view==='trend'){c.style.setProperty('--gn','var(--k-' + assetKind(oneA)+ ')');}else{c.style.removeProperty('--gn');}
if(view!=='mix'||!trend){return;}var A=allA(),l=mixBy==='cat'?kinds(trend.cats.map(function(q){return catKind(q.name);})):kinds(mixOrder().map(function(j){return icoOf(A[j].name);}));
for(var i=0;i<8;i++){c.style.setProperty('--c' + i,'var(--k-' +(mixBy!=='cat'&&A.length>8&&i===7?'etc':l[i]||'etc')+ ')');}
}
function oneFlat(T){var s={},n=0;T.net.forEach(function(v){if(v!==null){n++;s[v]=1;}});return n<3||Object.keys(s).length<3;}
function factRow(name,small,v,cl){var li=el('li','np two st fact');li.appendChild(el('span','nm',name));if(small){li.lastChild.appendChild(el('span','stD',small));}li.appendChild(el('span','am' +(cl?' ' + cl:''),v));$('mix').appendChild(li);}
function factsOn(){var m=$('mix');m.textContent='';m.hidden=false;m.classList.toggle('enter',entering);}
function oneFacts(T,all,i){
factsOn();var a=D.assets.filter(function(q){return q.name===oneA;})[0],last=all[all.length - 1],v=T.net[i],mon=a&&i===last?monAt(a,D.today):0,o=optAt(T.dates[i]),tot=o?recSum(valsOf(o),o.date).tot:0,mx=peakOf(T),end=a&&a.end&&YMD.test(a.end)&&a.end>=D.today?a.end:'',rows=[];
if(end){var left=daysBetween(D.today,end);rows.push(['만기',left?left + '일 남음':'오늘',dlong(end)]);}
if(mon>0){rows.push(['매달 넣는 돈','',vH(mon)]);var n=end?Math.max(0,Math.round(daysBetween(D.today,end)/ MON)):12;if(n>0){rows.push([end?'만기 때':'이대로 1년 뒤','예상',vH(v + mon*n)]);}}
if(i===last&&all.length>1){var ya=yearAgo(i,T.net,T),b=ya>=0?ya:all[0],d=v - T.net[b];rows.push([ya>=0?'지난 1년':'처음부터',ya>=0?'':dlong(T.dates[b]),d?vSH(d):'그대로']);}
if(mx>=0&&T.net[mx]>v){var p=parts(T.dates[mx]);rows.push(['최고점보다',(p.y%100)+ '년 ' + p.m + '월',vSH(v - T.net[mx]),'down']);}
if(tot>0){rows.push(['비중','',(Math.round(v / tot*1000)/ 10).toLocaleString('ko-KR')+ '%']);}
rows.slice(0,5).forEach(function(r){factRow(r[0],r[1],r[2],r[3]);});
}
function oneNums(T,all){
var i=all[all.length - 1],from=i,n=1;selA=i;$('plot').textContent='';$('keys').textContent='';
for(var j=all.length - 2;j>=0&&T.net[all[j]]===T.net[i];j--){from=all[j];n++;}
setHero(dnear(T.dates[i])+ estTag(i,T),vF(T.net[i]),n>1?dlong(T.dates[from])+ '부터 그대로':'첫 기록');oneFacts(T,all,i);
table(nmOf(oneA)+ ' 추이',['날짜','금액'],all.map(function(k){return[dlong(T.dates[k])+ estTag(k,T),vF(T.net[k])];}));return[i];
}
function monFacts(T,idx){
factsOn();var r=idx.filter(function(k){return!T.est[k]&&monReal(T,k)!==null;});if(r.length<3){$('mix').hidden=true;return;}
var by=function(s){return r.reduce(function(b,k){return s*monReal(T,k)>s*monReal(T,b)?k:b;},r[0]);},up=r.filter(function(k){return monReal(T,k)>0;}).length,hi=by(1),lo=by(-1);
var ym=function(k){var p=parts(T.dates[k]);return p.y%100 + '년 ' + p.m + '월';};factRow('늘어난 달','',up + '/' + r.length);factRow('최고',ym(hi),vSH(monReal(T,hi)));if(monReal(T,lo)<0){factRow('최저',ym(lo),vSH(monReal(T,lo)),'down');}
}
function menuVals(){
var put=function(id,t){var n=$(id).querySelector('.miV');if(n){n.textContent=t||'';}},ok=!!D&&mode!=='load',gl=ok?goalNow():null,d=ok?myDays().length:0;
var m=ok&&D.memos&&typeof D.memos==='object'?Object.keys(D.memos).filter(function(x){return YMD.test(x)&&memoOf(x);}).length:0,a=ok?D.assets.filter(function(x){return active(x,D.today);}).length:0;
put('mGoal',!ok?'':gl===null?'정하기':vH(gl));put('mAssets',a?String(a):'');put('mDays',d?String(d):'');put('mMemos',m?String(m):'');
}
var dueSeen=false;
function dueLook(go,pk,dr){
var o=pk<0?null:D.options[pk],n=o?daysBetween(D.today,o.date):1,due=!!o&&!o.recorded&&n<=0;prefSet('asset.due',o&&!o.recorded?o.date:'');
go.classList.toggle('rest',!due&&!dr);if(!due){return;}if(n===0&&!dr){go.classList.remove('two');go.textContent='오늘 기록하기';go.setAttribute('aria-label','오늘 기록하기, ' + dlabel(o.date));}
if(!dueSeen&&!calm()){dueSeen=true;go.classList.add('call');}
}
function lookAfter(o){
var w=$('rows').querySelector('.dn');if(!w){return;}w.classList.add('hA');haShow(o);haSvShow(o);
}
var HA=null,HA_X=0.62,HA_B=28,haFold=null,haSv=null,haBack=null,haR=(function(){var r=pref('asset.hR','1');return /^(1|3|all)$/.test(r)?r:'1';})();
function haEnd(T){var t=Math.max(T.hit0===null?0:T.hit0,nth1(T.S.t,24));return T.ah.filter(function(k){return T.t[k]<=Math.min(nth1(T.S.t,60),t + 190*futMs);});}
function haVals(T,k){
if(k<T.n0){var r=recList().filter(function(o){return o.date===T.dates[k];})[0];return r?r.vals:null;}
var b=homeList().pop(),a=new Date(T.S.t),z=new Date(T.t[k]),m=(z.getUTCFullYear()- a.getUTCFullYear())*12 + z.getUTCMonth()- a.getUTCMonth();
return b.vals.map(function(v,i){var q=D.assets[i];if(num(v)===null||!q){return v;}if(!active(q,D.today)){return null;}if(isDebt(q)){return v;}var n=m;if(q.end&&YMD.test(q.end)&&q.end<T.dates[k]){var e=new Date(ms(q.end));n=Math.max(0,(e.getUTCFullYear()- a.getUTCFullYear())*12 + e.getUTCMonth()- a.getUTCMonth());}return v + monAt(q,D.today)*n;});
}
var HA_ROW=36;
function haFit(){
var r=$('rows'),sp=$('hSp'),l=r.querySelector('.dn .dnl'),tot=r.clientHeight + sp.clientHeight,B=l?[].slice.call(l.querySelectorAll('.rowB')):[],n=B.length;if(!n||!r.clientHeight){return;}l.classList.add('two');
var ex=0;[].forEach.call(l.parentNode.children,function(c){if(c!==l&&!c.classList.contains('dsp')){ex +=c.offsetHeight + 16;}});
if(!haFold||haFold.n!==n||Math.abs(haFold.tot - tot)>3&&!(HA&&HA.g)&&!fdMoving()){
var av=tot - 12 - ex,R=Math.max(40,Math.min(60,Math.floor((av - 28)*0.6 / 5))),ch=Math.max(96,av - Math.max(R*5,Math.ceil(n / 2)*HA_ROW)- 1);haFold={cols:haFold?haFold.cols:0,n:n,tot:tot,L:Math.max(120,Math.min(Math.max(R*5,Math.ceil(n / 2)*HA_ROW),av - ch)),ch:ch,A:av};sp.style.setProperty('--ch',ch + 'px');
}
var F=haFold,wide=!$('app').classList.contains('hF')||!l.classList.contains('one'),cols=wide?l.children.length>2&&l.children[2].offsetTop===l.children[0].offsetTop?3:2:F.cols||2,N=Math.ceil(n / cols),h=Math.max(HA_ROW,Math.floor(F.L / Math.max(5,N)*10)/ 10),z=h<40?[12,14,16]:h<46?[13,15,18]:[14,16,20];
var one=F.A / n>=30,h1=one?Math.min(112,Math.floor(F.A / n*10)/ 10):Math.max(h,Math.min(N<3?128:FD_ROW,Math.floor(F.A / N*10)/ 10)),S=Math.max(1,Math.min(1.46,1 +(h1 / h - 1)*0.72)),q=Math.min(1,(h1 - 30)/ 34),e=Math.max(0,Math.min(1,(h1 - 64)/ 32));
var y=one?[14 + 2*q + e,15 + 3*q + 1.5*e,Math.round(20 + 8*q + 4*e),8,12 + q]:[z[0]*S,z[1]*S,z[2]*S,6*S,12],tight=one&&h1<44;
FD.m=null;F.h=h;F.h1=h1;F.one=one;F.cols=cols;F.long=h*N>F.L + 1;F.rows=l.children;var P={'--rh0':h + 'px','--rh1':h1 + 'px','--f1':z[0]+ 'px','--f2':z[1]+ 'px','--ic':z[2]+ 'px','--v1':y[1].toFixed(2)+ 'px','--i1':y[2].toFixed(2)+ 'px','--g1':y[3].toFixed(2)+ 'px','--d1':y[4].toFixed(2)+ 'px'};Object.keys(P).forEach(function(k){l.style.setProperty(k,P[k]);});
l.classList.toggle('one',one);l.classList.toggle('tight',tight);l.classList.toggle('long',F.long&&FD.p<1||h1*(one?n:N)>F.A + 1);var W=l.clientWidth - 32,cw=(W - 16*(cols - 1))/ cols;
B.forEach(function(b){
var t=b.querySelector('.nt'),v=b.querySelector('.va').textContent,d=b.querySelector('.vd'),dw=d?tw(d.textContent,y[4])+ 4:0,vw=tw(v,y[1]),now=parseFloat(getComputedStyle(t).fontSize)||z[0],u=(t.scrollWidth + 1)/ now,a=Math.max(12,Math.min(z[0],(cw - z[2]- 6)/ u)),r=one?W - 16 -(tight?vw + dw + 8:Math.max(vw,dw)):cw,c=Math.max(12,Math.min(y[0],(r - y[2]- y[3])/ u));
t.style.setProperty('--fo',a.toFixed(2)+ 'px');t.style.setProperty('--ff',(one?c:Math.max(a,c)).toFixed(2)+ 'px');
});
}
function haRefit(){
var was=haFold&&haFold.tot;if(!HA||HA.g||HA.go!==null||fdMoving()||mode!=='home'){return;}haFit();if(haFold&&haFold.tot!==was){haDraw();haPaint(true);}
}
function haShow(o){
var n=$('hNv'),was=!$('hTop').hidden&&fdShut()&&!n.__roll?n.textContent:'',to;haShow1(o);to=n.textContent;if(was&&to&&was!==to&&!hid()&&!calm()&&!document.hidden){n.textContent=was;rollText(n,to,520);}
}
function haShow1(o){
var h=$('hTop');h.hidden=false;if(!trend||futLast()<0){HA=null;$('hSp').textContent='';var s0=recSum(o.vals,o.date);$('hNv').textContent=hF(s0.net);$('hWhy').hidden=$('hPer').hidden=$('hNow').hidden=$('hFold').hidden=true;FD.p=1;FD.go=null;fdPaint();haFit();return;}
$('hWhy').hidden=$('hPer').hidden=$('hFold').hidden=false;haBars();fdLook();haFit();requestAnimationFrame(haRefit);
futReset();var T=tlData(),A=haEnd(T),old=HA,k=-1;T.ah=A;T.idx=T.rec.concat(A);T.t1=T.t[T.idx[T.idx.length - 1]];if(T.gl!==null&&T.hit!==null&&T.hit>T.t1){T.far=T.hit;T.hit=null;}
T.idx.forEach(function(i){if(T.dates[i]===o.date){k=i;}});if(k<0){k=T.last;}
HA={T:T,m:old?old.m:T.t[k],k:k,go:null,v:0,raf:old?old.raf:0,g:old?old.g:null,lo:old?old.lo:undefined,hi:old?old.hi:undefined,f:old?old.f:haR==='all'?1:0,zm:null,aim:old?old.aim:-1};HA.pm=old&&old.pm?old.pm:haPm(haR);if(!old||!old.zm){HA.pm=haPm(haR);HA.f=haR==='all'?1:0;}haDraw();
if(old&&old.m!==T.t[k]&&!HA.g){haGo(k,0);}else{HA.m=HA.g?HA.m:T.t[k];haPaint(true);}fdPaint();haHint();
}
function haW(){return Math.max(240,$('hSp').clientWidth);}
function haPm(r){var T=HA.T,W=haW(),all=(W - 48)/ Math.max(6,(T.t1 - T.t0)/ futMs / MON);return r==='all'?all:Math.max(all,W*HA_X /(r==='3'?37:13));}
function haRange(r,keep){
haR=r;if(!keep){haBack=null;prefSet('asset.hR',r);}haRPaint();if(!HA){return;}buzz(6);var a=HA.pm,f=HA.f,b=haPm(r),g=r==='all'?1:0;if(calm()||document.hidden){HA.pm=b;HA.f=g;haDraw();haPaint(true);return;}HA.zm={a:a,b:b,f:f,g:g,t:0};haKick();
}
function haRPaint(){var b=$('hPer'),t={1:'1년',3:'3년',all:'전체'}[haR];b.lastChild.textContent=t;b.dataset.span=haR;b.setAttribute('aria-label','보는 기간 ' + t + '. 누르면 다음 기간');$('hSp').setAttribute('aria-label','날짜 손잡이. 옆으로 끌면 지난 기록과 앞날');}
function haDraw(){
var p=$('hSp'),T=HA.T,W=haW(),H=haFold?haFold.ch:160,base=H - HA_B,px=HA.pm /(MON*futMs),x=function(t){return(t - T.t0)*px;},ux=function(t){return(t - T.t0)/(MON*futMs)*100;};p.textContent='';
var s=sv('svg',{viewBox:'0 0 ' + W + ' ' + H,width:W,height:H,'aria-hidden':'true'},p),df=sv('defs',{},s),G=function(id,x2,y2,st,c){var g=sv('linearGradient',{id:id,x1:0,y1:0,x2:x2,y2:y2},df);st.forEach(function(q){sv('stop',{offset:q[0],'class':c,'stop-opacity':q[1]},g);});return 'url(#' + id + ')';};
var clip=function(id){return sv('rect',{x:0,y:0,width:W,height:H},sv('clipPath',{id:id},df));};HA.cl=clip('haCL');HA.cr=clip('haCR');HA.sz=[sv('rect',{x:0,y:0,width:W,height:base},sv('clipPath',{id:'haCB'},df))];
var fade=G('haM1',0,1,[[0,1],[0.35,0.8],[1,0]],'haWh');HA.sz.push(sv('rect',{x:0,y:0,width:W,height:base,fill:fade},sv('mask',{id:'haMk',maskUnits:'userSpaceOnUse',x:0,y:0,width:W,height:base},df)));
var P=function(a,f){return a.map(function(k){return[ux(T.t[k]),f(k)/ 1e4];});},net=function(k){return T.net[k];},recs=T.S.live?T.rec.concat(T.ah[0]):T.rec,pn=P(recs,net),e=pn[pn.length - 1],fu=[e].concat(P(T.ah,net)),up=[e].concat(P(T.ah,function(k){return T.hi[k];})),dn=P(T.ah,function(k){return T.lo[k];}).reverse();
var mv=HA.mv=[],grp=function(par,at){var g=sv('g',at||{},par);mv.push(g);return g;},line=function(g,d,c){return sv('path',{d:d,'class':c,'vector-effect':'non-scaling-stroke'},g);},area=function(q){return smooth(q)+ 'L' + q[q.length - 1][0]+ ',0L' + q[0][0]+ ',0Z';};
var pap=function(){var g=sv('g',{'class':'haP'},s);HA.px0.push(g);return g;};HA.px0=[];var txt=function(q,tx,ax,ay,an,c){var n=sv('text',{x:ax.toFixed(1),y:ay.toFixed(1),'text-anchor':an,'class':c},q);n.textContent=tx;return n;};
var ru=HA.ru=sv('g',{'class':'haP'},s),body=sv('g',{'clip-path':'url(#haCB)'},s),L=sv('g',{'clip-path':'url(#haCL)'},body),R=sv('g',{'clip-path':'url(#haCR)','class':'haDim'},body),bnd=grp(body);body.insertBefore(bnd,L);
if(T.ah.length){sv('path',{d:'M' + up.concat(dn).map(function(q){return q[0].toFixed(1)+ ',' + q[1].toFixed(1);}).join('L')+ 'Z','class':'haB'},bnd);}
[L,R].forEach(function(q,i){
var m=sv('g',{mask:'url(#haMk)'},q),ga=grp(m),gl=grp(q);
sv('path',{d:area(pn),'class':'haA'},ga);if(!i){line(gl,smooth(pn),'haL glow');}line(gl,smooth(pn),'haL');line(gl,smooth(fu),'haL est');
});
var st=[6,12,24,60].filter(function(n){return n*HA.pm>=60;})[0]||120,a=new Date(T.t0),n=a.getUTCFullYear()*12 + a.getUTCMonth()+(a.getUTCDate()>1?1:0),z=new Date(T.t1),end=z.getUTCFullYear()*12 + z.getUTCMonth();
for(;n<=end;n++){var tx0=x(Date.UTC(Math.floor(n / 12),n%12,1));if(n%st===0){txt(ru,n%12?n%12 + 1 + '월':Math.floor(n / 12)%100 + '년',tx0,H - 3,'middle','tick' +(n%12?'':' yr'));}}
HA.gl=T.gl===null?null:sv('line',{x1:0,x2:W,y1:0,y2:0,'class':'haG'},s);var g=pap();haEvs(g,T,x,base,txt);HA.now=sv('g',{'class':'haO'},g);sv('circle',{r:4},HA.now);
HA.hx=null;if(T.gl!==null&&T.hit!==null&&T.hit>T.S.t){HA.hx=x(T.hit);HA.hg=sv('g',{},g);sv('circle',{r:9,'class':'haH2'},HA.hg);sv('circle',{r:4.5,'class':'haH'},HA.hg);}
var eg=G('haF',1,0,[[0,1],[0.08,0],[0.92,0],[1,1]],'haS');HA.ed=sv('rect',{x:0,y:0,width:W,height:base,fill:eg},s);HA.gt=T.gl===null?null:txt(s,'목표',16,0,'start','haT halo');
var mk=HA.mk=sv('g',{},s),mg=G('haM2',0,1,[[0,0],[0.4,0.5],[1,0.5]],'haK2');HA.ml=sv('rect',{x:-0.75,y:4,width:1.5,height:base - 4,fill:mg},mk);HA.dg=sv('g',{'class':'haD'},mk);sv('circle',{r:14,'class':'haD2'},HA.dg);sv('circle',{r:7},HA.dg);
var h=HA.kh=sv('g',{'class':'haK'},mk);sv('rect',{x:-20,y:-11,width:40,height:22,rx:11},h);HA.ar=[sv('path',{d:'M-7,-4l-4,4l4,4'},h),sv('path',{d:'M7,-4l4,4l-4,4'},h)];
HA.tx=txt(s,'',0,0,'middle','haV halo');HA.x=x;HA.W=W;HA.base=base;HA.px=px;HA.H=H;HA.sv=s;if(HA.hi===undefined){var q=haDom();HA.lo=q.lo;HA.hi=q.hi;}
}
function haDom(){
var h=HA,T=h.T,m=Math.max(T.t0,Math.min(T.t1,h.m)),mx=haMx(),a=Math.max(T.t0,m - mx / h.px),b=Math.min(T.t1,m +(h.W - mx)/ h.px),hi=Math.max(tlY(T,a),tlY(T,b)),lo=Math.min(tlY(T,a),tlY(T,b));T.idx.forEach(function(k){if(T.t[k]>=a&&T.t[k]<=b){hi=Math.max(hi,T.net[k]);lo=Math.min(lo,T.net[k]);}});
if(T.gl!==null&&T.gl>hi){hi +=(T.gl - hi)*Math.max(0,Math.min(1,(1.42 - T.gl / hi)/ 0.14));}var g=Math.max(hi - lo,hi*0.25,1),l=Math.max(0,lo - g*0.45);return{lo:l,hi:hi +(hi - l)*0.04};
}
function haYv(v){var h=HA;return(30 +(1 -(v - h.lo)/(h.hi - h.lo))*(h.base - 40))*h.q;}
function haEvs(g,T,x,base,txt){
var L=[];T.evs.filter(function(e){return e.t<=T.t1;}).forEach(function(e){var q=L[L.length - 1],X=x(e.t);if(q&&X - q.x1<9){q.x1=X;q.ev.push(e);}else{L.push({x0:X,x1:X,ev:[e]});}});
HA.ev=L.map(function(q){
var o=sv('g',{},g),n=q.ev.length;sv('circle',{r:4.5,'class':'haE'},o);q.g=o;q.x=(q.x0 + q.x1)/ 2;q.v=0;q.ev.forEach(function(e){q.v +=T.net[T.t.indexOf(e.t)]/ n;});return q;
});
}
function haEvPaint(off,mx){
(HA.ev||[]).forEach(function(q){q.g.setAttribute('transform','translate(' + q.x.toFixed(1)+ ' ' + haYv(q.v).toFixed(1)+ ')');q.g.setAttribute('visibility',Math.abs(q.x + off - mx)<10?'hidden':'inherit');});
}
function haStop(T,t){
var k=tlNear(T,t),b=k;if(T.nm[k]||k<T.n0){return k;}T.ah.forEach(function(j){if(T.nm[j]&&Math.abs(T.t[j]- T.t[k])*HA.px<5&&(b===k||Math.abs(T.t[j]- t)<Math.abs(T.t[b]- t))){b=j;}});return b;
}
function haMx(){var h=HA,xm=h.x(h.m);return(1 - h.f)*h.W*HA_X + h.f*(24 + xm);}
function haGeo(rest){
var h=HA,T=h.T,mx=haMx(),off=mx - h.x(h.m),cv=tlY(T,Math.max(T.t0,Math.min(T.t1,h.m)));if(rest||calm()){var q=haDom();h.lo=q.lo;h.hi=q.hi;}
h.q=Math.max(0,1 - FD.p);var b=h.base*h.q,on=function(a,z){return Math.max(0,Math.min(1,(h.q - a)/(z - a))).toFixed(3);};
h.sz.forEach(function(r){r.setAttribute('height',b.toFixed(1));});h.ed.setAttribute('height',b.toFixed(1));h.ml.setAttribute('height',Math.max(0,b - 4).toFixed(1));h.kh.setAttribute('transform','translate(0 ' + b.toFixed(1)+ ')');h.kh.setAttribute('opacity',on(0.4,0.75));h.sv.setAttribute('opacity',on(0.02,0.4));
h.ru.setAttribute('transform','translate(' + off.toFixed(2)+ ' ' +((h.H - 3)*(h.q - 1)).toFixed(1)+ ')');[h.ru,h.gt,h.tx].forEach(function(n){if(n){n.setAttribute('opacity',on(0.55,0.9));}});
var dy=haYv(cv),my=-(h.base - 40)/(h.hi - h.lo)*1e4*h.q,mt='matrix(' + h.pm / 100 + ' 0 0 ' + my + ' ' + off.toFixed(2)+ ' ' + haYv(0).toFixed(2)+ ')',est=h.m>T.S.t + 1;h.mv.forEach(function(g){g.setAttribute('transform',mt);});h.px0.forEach(function(g){g.setAttribute('transform','translate(' + off.toFixed(2)+ ' 0)');});
h.cl.setAttribute('width',Math.max(0,mx).toFixed(2));h.cr.setAttribute('x',mx.toFixed(2));h.cr.setAttribute('width',Math.max(0,h.W - mx).toFixed(2));h.mk.setAttribute('transform','translate(' + mx.toFixed(2)+ ' 0)');h.dg.setAttribute('transform','translate(0 ' + dy.toFixed(2)+ ')');h.dg.setAttribute('class','haD' +(est?' est':''));
var gy=h.gl?haYv(T.gl):-99,g1=h.gl?h.q?gy / h.q:99:-99;if(h.gl){h.gl.setAttribute('transform','translate(0 ' + gy.toFixed(2)+ ')');h.gt.setAttribute('y',(gy - 9).toFixed(1));}if(h.hg){h.hg.setAttribute('transform','translate(' + h.hx.toFixed(1)+ ' ' + gy.toFixed(1)+ ')');h.hg.setAttribute('visibility',g1<14?'hidden':'inherit');}
h.ed.setAttribute('opacity',(1 - h.f).toFixed(2));if(h.gt){h.gt.setAttribute('visibility',g1<22||h.hx!==null&&h.hx + off<150&&h.hx + off>-40?'hidden':'visible');}h.now.setAttribute('transform','translate(' + h.x(T.S.t).toFixed(1)+ ' ' + haYv(T.S.net).toFixed(1)+ ')');h.now.setAttribute('visibility',Math.abs(h.x(h.m)- h.x(T.S.t))<30?'hidden':'visible');
h.ar[0].setAttribute('opacity',h.m<=T.t0 + 1?0.3:1);h.ar[1].setAttribute('opacity',h.m>=T.t1 - 1?0.3:1);haEvPaint(off,mx);return{cv:cv,dy:dy,mx:mx,est:est,gy:gy};
}
function haPaint(rest){
var h=HA,T=h.T,G=haGeo(rest),cv=G.cv,est=G.est,dy=G.dy,gy=G.gy;
var k=h.go!==null&&h.show?h.k:tlNear(T,h.m),last=T.S.live?T.ah[0]:T.last,tx=k!==last&&T.nm[k]||'',w=tw(tx,14)/ 2 + 6,ty=dy - 18;
if(gy>0&&ty - 12<gy&&ty + 3>gy - 20){ty=dy + 32<h.base - 14?dy + 32:ty;}if(ty<12){ty=dy + 32;}h.tx.textContent=tx;h.tx.setAttribute('x',Math.max(w + 2,Math.min(h.W - w - 2,G.mx)).toFixed(1));h.tx.setAttribute('y',ty.toFixed(1));
if(!rest&&h.said!==undefined){var bg=est?vH(cv):vF(Math.round(cv / 1e4)*1e4);if(h.said!==k||h.moved){$('hNv').textContent=bg;}h.moved=true;}
if(!rest&&k===h.k&&h.said===k){return;}if(h.g&&h.said!==undefined&&k!==h.said){buzz(3);}h.k=k;h.said=k;var keep=!rest&&$('hNv').textContent;haSay(k);if(keep){$('hNv').textContent=keep;}
}
function haCell(say,b,c,act){var n=$('hWhy');n.textContent='';n.appendChild(el('b',c||'',b));n.setAttribute('aria-label',say + '. ' + act);}
function homeTag(s,d){var n=$('dday');n.dataset.s=s;n.className='dday';n.textContent=s==='saved'?'저장했어요':s==='est'?'예상':s==='rec'?memoOf(d)||'':'';}
function haSay(k){
var h=HA,T=h.T,ah=k>=T.n0,now=ah&&T.S.live&&T.t[k]===T.S.t,est=ah&&!now,lastI=T.S.live?T.ah[0]:T.last,p=parts(T.dates[k]),net=T.net[k],at=T.rec.indexOf(k),pi=now?T.last:at>0?T.rec[at - 1]:-1,big=est?vH(net):vF(net),S=T.S;
var sd=haSv&&k===at&&haSv.date===T.dates[k];$('title').textContent=dnear(T.dates[k]);homeTag(sd?'saved':now?'now':est?'est':'rec',T.dates[k]);
$('hSp').setAttribute('aria-valuetext',dlong(T.dates[k])+(now?' 오늘':est?' 예상':'')+ ' ' + big);if($('hNv').__roll){stopRoll($('hNv'));}$('hNv').textContent=big;$('app').classList.toggle('haFut',est);$('hNow').hidden=k===lastI;
var q=!ah&&pi>=0?split(T.dates[k],net - T.net[pi]):null,won=haSv&&haSv.date===T.dates[k]&&haSv.won;if(h.aim!==k){h.aim=-1;}
if(won){haCell(won[0]+(won[1]?', ' + won[1]:''),won[0],'','누르면 무엇이 바뀌었는지');}
else if(h.aim===k){var left=T.gl - S.net;var pc=S.net>0&&!hid()?Math.floor(S.net / T.gl*100)+ '%':'';haCell('목표 ' + vH(T.gl)+(left>0?'까지 ' + vH(left):'보다 ' + vSH(-left))+(pc?', 지금 ' + pc:''),left>0?vH(left)+ ' 남음':vSH(-left),'','누르면 그래프');}
else if(est){haCell('오늘보다 ' + vSH(net - S.net)+ ', 낮으면 ' + vH(T.lo[k])+ ', 높으면 ' + vH(T.hi[k]),hSH(net - S.net),'','누르면 그래프');}
else if(pi<0){haCell('첫 기록','첫 기록','','누르면 그래프');}
else{var df0=net - T.net[pi];haCell('지난번보다 ' +(df0?vSH(df0):'그대로')+(q?', 넣은 돈 ' +(q.dep?vSH(q.dep):'없음'):''),df0?hSH(df0):'그대로',df0&&!hid()?cls(df0):'',now?'누르면 그래프':'누르면 무엇이 바뀌었는지');}
var v=haVals(T,k),pv=now?haVals(T,T.last):ah?homeList().pop().vals:at>0?haVals(T,T.rec[at - 1]):null,A=allA();if(!v){return;}
[].forEach.call($('rows').querySelectorAll('.dn .rowB'),function(r){
var i=-1;A.forEach(function(a,j){if(a.name===r.dataset.a){i=j;}});var n=num(v[i]),was=pv?num(pv[i]):null,d=n===null||was===null?0:n - was,a=r.querySelector('.va'),t=n===null?'-':hF(n),x=r.querySelector('.vd');
if(a.__roll){stopRoll(a);}if(!x!==!d||!d){if(x){x.remove();x=null;}FD.m=null;}a.classList.toggle('zero',!n);a.textContent=t;if(d){if(!x){x=el('span','vd');a.parentNode.appendChild(x);FD.m=null;}x.className='vd ' + cls(d);x.textContent=hSH(d);}r.setAttribute('aria-label',r.querySelector('.n').textContent + ' ' +(est&&d?'예상 ':'')+ t +(d?(ah?', 지금보다 ':', 지난번보다 ')+ hSH(d):'')+ '. 누르면 이 자산 그래프');
});
}
function haBars(){
var l=$('rows').querySelector('.dn .dnl');if(!l){return;}
if(l.querySelectorAll('.rowB').length%2&&!l.querySelector('.addR')){var a=el('button','row addR');a.type='button';a.setAttribute('aria-label','자산 추가');a.appendChild(el('span','','+'));a.onclick=function(){if(!swiped()&&!stale&&D&&!D.__cache){openMg();}};l.appendChild(a);}
}
function haGoal(){
var T=HA.T,t=T.S.net>=T.gl?null:T.hit!==null?T.hit:T.far?T.t1:null,j=t===null?HA.k:T.idx.filter(function(k){return T.t[k]>=t - 1;})[0];if(j===undefined){j=T.idx[T.idx.length - 1];}
HA.aim=j;if(j===HA.k){haSay(j);return;}haGo(j,0);if(haR!=='all'){haBack=haR;haRange('all',true);}
}
function haOnGoal(X,Y){
var h=HA,T=h.T;if(T.gl===null){return false;}var y=haYv(T.gl),off=haMx()- h.x(h.m);if(y<8||Math.abs(Y - y)>26){return false;}
if(h.hx!==null&&Math.abs(X - h.hx)<22){return true;}if(X + off<24 + tw(h.gt.textContent,11)&&Y<y + 6&&h.gt.getAttribute('visibility')!=='hidden'){return true;}
var t=Math.max(T.t0,Math.min(T.t1,h.m +(X - h.x(h.m))/ h.px));return Math.abs(Y - y)<14&&Math.abs(Y - haYv(tlY(T,t)))>24;
}
function wroteText(d){ var w=D.wrote&&D.wrote[d];return typeof w==='string'&&YMD.test(w)?' · ' +(w.slice(0,7)===d.slice(0,7)?parts(w).d + '일':dshort(w))+ '에 적음':'';}
function haWhy(){var T=HA&&HA.T,k=HA?HA.k:-1,at=T?T.rec.indexOf(k):-1;if(at>0&&splitA(T.dates[k])){openWhy(T.dates[k],T.net[k]- T.net[T.rec[at - 1]]);}else{openCharts('trend');}}
function haGo(k,v){var h=HA;h.k=k;h.show=!v;if(calm()||document.hidden||fdShut()){h.m=h.T.t[k];h.go=null;haRest();return;}h.end=false;h.go=h.T.t[k];h.v=v||0;h.z=v?0.82:1;h.om=6.283 /(0.36 + Math.min(0.34,Math.abs(h.go - h.m)*h.px / 1500));haKick();}
function haKick(){if(HA&&!HA.raf){HA.ts=0;HA.raf=requestAnimationFrame(haStep);}}
function haStep(ts){
var h=HA;if(!h){return;}h.raf=0;if(mode!=='home'){h.go=null;h.zm=null;return;}var d0=Math.min(0.034,h.ts?(ts - h.ts)/ 1000:0.016),dt=d0 / 4;h.ts=ts;
if(h.zm){var z=h.zm;z.t=Math.min(1,z.t + d0 / 0.36);var e=1 - Math.pow(1 - z.t,3);h.pm=z.a*Math.pow(z.b / z.a,e);h.f=z.f +(z.g - z.f)*e;if(z.t>=1){h.zm=null;}haDraw();}
if(h.go!==null){for(var i=0;i<4;i++){h.v +=(-h.om*h.om*(h.m - h.go)- 2*h.z*h.om*h.v)*dt;h.m +=h.v*dt;}if(Math.abs(h.m - h.go)*h.px<0.35&&Math.abs(h.v)*h.px<8){h.m=h.go;h.go=null;h.end=true;}}
var q=haDom(),k0=1 - Math.exp(-d0 / 0.09);h.lo +=(q.lo - h.lo)*k0;h.hi +=(q.hi - h.hi)*k0;var set=Math.abs(q.hi - h.hi)<q.hi*0.002&&Math.abs(q.lo - h.lo)<q.hi*0.002;
if(h.end&&set&&h.go===null&&!h.g&&!h.zm){h.end=false;haRest();return;}
haPaint(false);if(h.go!==null||h.zm||!set||h.end){h.raf=requestAnimationFrame(haStep);}
}
function haRest(){
var h=HA,T=h.T,k=h.k,d=T.dates[k],i=-1;h.go=null;homeList().forEach(function(o,j){if(o.date===d){i=j;}});haPaint(true);
if(i<0&&homeK!==homeList().length - 1){var m=h.m;quietHome(-1);HA.m=m;HA.go=null;HA.end=false;HA.k=k;haPaint(true);return;}
if(i>=0&&i!==homeK){quietHome(i);}
}
function haLast(){var T=HA.T;haGo(T.S.live?T.ah[0]:T.last,0);if(haBack){var b=haBack;haBack=null;haRange(b,true);}}
function haHint(){
if(FD.p>0||haHint.on||calm()||pref('asset.hSeen','')==='1'){return;}haHint.on=true;
setTimeout(function(){haHint.on=false;if(FD.p>0||fdMoving()||!HA||HA.go!==null||HA.g||mode!=='home'||chartsOpen||popKind||document.hidden){return;}prefSet('asset.hSeen','1');var h=HA;h.show=true;h.go=h.m;h.v=-560 / h.px;h.z=0.7;h.om=9;haKick();},1200);
}
function haSaved(r){
if(!lastSave||!lastSave.fresh||(r.mismatch&&r.mismatch.length)||!recList().some(function(o){return o.date===r.date;})){return;}
var l=recList(),i=-1;l.forEach(function(o,j){if(o.date===r.date){i=j;}});var p=l[i - 1],was=p?recSum(p.vals,p.date).net:null,now=recSum(l[i].vals,l[i].date).net;
var tw0=i===l.length - 1?towerBox(r.date,l[i].vals):null,tt=tw0&&tw0.classList.contains('fresh')?tw0.querySelector('.towT'):null;haSv={date:r.date,D:D,last:lastSave,btns:[].slice.call($('btns').children),tow:tw0,won:tt?[tt.children[0].textContent,tt.children[1]?tt.children[1].textContent:'']:null,note:$('msg')?$('msg').textContent:''};
if(HA&&p){HA.m=ms(p.date);HA.go=null;HA.g=null;}showHome(r.date);swapIn('B');if(was!==null&&was!==now&&!hid()&&!calm()){var n=$('hNv'),to=vF(now);stopRoll(n);n.textContent=vF(was);rollText(n,to,700);}
}
function haOff(){
var t=$('hTop'),n=$('hNv'),tw0=$('hTl').querySelector('.tow');stopRoll(n);if(HA&&HA.raf){cancelAnimationFrame(HA.raf);}HA=null;haSv=null;LED=null;if(tw0){tw0.remove();}$('app').classList.remove('haSv','led');
n.textContent='';$('hWhy').textContent='';$('hWhy').removeAttribute('aria-label');$('hSp').textContent='';$('hSp').removeAttribute('aria-valuetext');t.hidden=true;
}
function haSvShow(o){
var old=$('hTl').querySelector('.tow');if(haSv&&(haSv.date!==o.date||haSv.D!==D)){haSv=null;}$('app').classList.toggle('haSv',!!haSv);if(!haSv){if(old){old.remove();}return;}
lastSave=haSv.last;if(haSv.tow&&old!==haSv.tow){if(old){old.remove();}$('hTl').appendChild(haSv.tow);}var b=$('btns');b.textContent='';haSv.btns.forEach(function(n){b.appendChild(n);});var ok=$('againBtn');if(ok){ok.textContent='확인';ok.onclick=function(){haSv=null;showHome(o.date);};}say(haSv.note);
}
(function(){
var a=$('app'),t=el('div','hT'),btn=function(c,id,fn){var b=el('button',c,'');b.type='button';b.id=id;b.onclick=function(){if(!swiped()){fn();}};return b;};t.id='hTop';t.hidden=true;
var nb=btn('hN','hNb',function(){openCharts('trend');});nb.setAttribute('aria-label','순자산. 누르면 그래프');var v=el('b','hNv','');v.id='hNv';nb.appendChild(v);t.appendChild(nb);
var tl=el('div','hTl'),e=el('button','tool ico',''),nw=el('button','hPl',''),pr=btn('hPl','hPer',function(){haRange({1:'3',3:'all',all:'1'}[haR]);});tl.id='hTl';
e.type='button';e.id='hEye';e.setAttribute('aria-label','금액 가리기');e.appendChild($('hideBtn').firstChild.cloneNode(true));e.onclick=function(){$('hideBtn').click();e.setAttribute('aria-label',$('hideBtn').getAttribute('aria-label'));e.setAttribute('aria-pressed',$('hideBtn').getAttribute('aria-pressed'));};$('menuBtn').parentNode.insertBefore(e,$('menuBtn'));
nw.type='button';nw.id='hNow';nw.setAttribute('aria-label','오늘로');nw.onclick=function(){buzz(6);haLast();};nw.hidden=true;nw.appendChild(el('span','','오늘'));pr.appendChild(el('span','',''));tl.appendChild(nw);tl.appendChild(pr);t.appendChild(tl);
t.appendChild(btn('hCe','hWhy',haWhy));var fd=btn('hFd','hFold',fdTap),fs=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},fd);sv('path',{d:'M6,9l6,6l6,-6'},fs);fd.setAttribute('aria-label','그래프');fd.setAttribute('aria-controls','hSp');t.appendChild(fd);
var sp=el('div','hSp');sp.id='hSp';sp.tabIndex=0;sp.setAttribute('role','slider');sp.addEventListener('keydown',function(e){var d={ArrowLeft:-1,ArrowRight:1,Home:-999,End:999}[e.key];if(!d||!HA){return;}e.preventDefault();e.stopPropagation();var x=HA.T.idx,j=x.indexOf(HA.k);haGo(x[Math.max(0,Math.min(x.length - 1,j + d))],0);});t.appendChild(sp);
a.insertBefore(t,$('rows'));haRPaint();
var st=null,pin=null,dir=function(){return HA.f>0.5?-1:1;},on=function(e){return mode==='home'&&!stale&&!busy&&HA&&!holdD&&(t.contains(e.target)||$('rows').contains(e.target));};
a.addEventListener('pointerdown',function(e){
if(st&&!e.isPrimary&&HA&&!holdD&&FD.p===0&&sp.contains(e.target)){pin={a:{id:st.id,x:st.lx,y:st.ly},b:{id:e.pointerId,x:e.clientX,y:e.clientY},pm:HA.pm};pin.d=Math.max(24,Math.hypot(pin.a.x - pin.b.x,pin.a.y - pin.b.y));st=null;HA.g=true;HA.go=null;HA.zm=null;swAt=Date.now();return;}
if(pin){return;}st=null;if(fdDown(e)){return;}if(!on(e)||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)){return;}var run=HA.go!==null&&sp.contains(e.target);if(run){HA.go=null;}st={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,bx:e.clientX,m:HA.m,on:run,v:[[e.timeStamp,e.clientX]],sp:sp.contains(e.target)};if(run){HA.g=true;}});
window.addEventListener('pointermove',function(e){
if(fdMove(e)){return;}
if(pin&&HA){var q=e.pointerId===pin.a.id?pin.a:e.pointerId===pin.b.id?pin.b:null;if(!q){return;}q.x=e.clientX;q.y=e.clientY;var lo=haPm('all'),up=haPm('1')*1.4;HA.pm=Math.max(lo,Math.min(up,pin.pm*Math.hypot(pin.a.x - pin.b.x,pin.a.y - pin.b.y)/ pin.d));HA.f=Math.max(0,Math.min(1,1 - Math.log(HA.pm / lo)/ Math.log(1.6)));haDraw();haPaint(false);return;}
if(!st||e.pointerId!==st.id||!HA){return;}st.lx=e.clientX;st.ly=e.clientY;if(holdD){st=null;HA.g=null;return;}var dx=e.clientX - st.x,dy=e.clientY - st.y;
if(!st.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){fdGrab(e,st.y +(dy>0?10:-10));st=null;return;}if(Math.abs(dx)<=10||FD.p>0){return;}st.on=true;st.bx=st.x +(dx>0?10:-10);HA.go=null;HA.g=true;st.m=HA.m;swAt=Date.now();}
st.v.push([e.timeStamp,e.clientX]);while(st.v.length>2&&e.timeStamp - st.v[0][0]>90){st.v.shift();}
var T=HA.T,m=st.m - dir()*(e.clientX - st.bx)/ HA.px,c1=Math.max(T.t0,Math.min(T.t1,m)),ov=(m - c1)*HA.px,w=HA.f>0.5?60:HA.W;HA.m=c1 +(ov<0?-1:1)*Math.abs(ov)*w*0.55 /(w + 0.55*Math.abs(ov))/ HA.px;haKick();
});
var end=function(e,cancel){
if(fdUp(e,cancel)){return;}
if(pin&&(e.pointerId===pin.a.id||e.pointerId===pin.b.id)){pin=null;swAt=Date.now();if(HA){HA.g=null;var best=['1','3','all'].reduce(function(x,r){return Math.abs(Math.log(haPm(r)/ HA.pm))<Math.abs(Math.log(haPm(x)/ HA.pm))?r:x;},'1');haRange(best);}return;}
if(!st||e.pointerId!==st.id){return;}var q=st;st=null;if(!HA){return;}HA.g=null;
if(q.on){swAt=Date.now();var f=q.v[0],dt=e.timeStamp - f[0],v=!cancel&&dt>8&&dt<220?dir()*(e.clientX - f[1])/ dt*1000:0,T=HA.T;haGo(haStop(T,Math.max(T.t0,Math.min(T.t1,HA.m - v*0.499 / HA.px))),-v / HA.px);return;}
if(q.sp&&FD.p===0&&!cancel&&Math.abs(e.clientX - q.x)<=10&&Math.abs(e.clientY - q.y)<=10){buzz(6);var X=e.clientX - sp.getBoundingClientRect().left - haMx()+ HA.x(HA.m),ev=null;if(haOnGoal(X,e.clientY - sp.getBoundingClientRect().top)){haGoal();return;}(HA.ev||[]).forEach(function(o){if(X>o.x0 - 14&&X<o.x1 + 14&&o.ev.length>1){ev=o.ev.filter(function(z){return z.t>HA.m + 1;})[0]||o.ev[0];}});
haGo(ev?HA.T.t.indexOf(ev.t):tlNear(HA.T,HA.m +(X - HA.x(HA.m))/ HA.px),0);}
};
window.addEventListener('pointerup',function(e){end(e,false);});window.addEventListener('pointercancel',function(e){end(e,true);});
window.addEventListener('resize',function(){if(HA&&mode==='home'){haFit();HA.pm=haPm(haR);haDraw();haPaint(true);fdPaint();}});
balFold=true;paintFold();
})();
var LED=null;
function ledHead(a,b){var h=el('div','ledH');h.appendChild(el('span','',''));h.appendChild(el('span','',a));h.appendChild(el('span','',b));return h;}
function ledOpen(){
var l=gapList(),p=prevOf(cur);if(l.length){FLOW.gap(p.date + '>' + cur.date,l.map(function(x){return x.a.name;}));l.forEach(function(x){x.exp=Math.max(0,x.prev + x.mon*x.g);x.still=false;});}
LED=null;steps.forEach(fillAuto);edited=false;showReview();matSoon();
}
function pvOf(s){return s.prev===null||s.v===s.prev?'':fmt(s.prev);}
function ledRow(j){return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j];}
function ledPick(j){
if(busy||!steps[j]){return;}var s=steps[j];if(LED&&LED.j!==j){ledPaint();}LED={j:j,typed:false};guardLater();buzz(6);[].forEach.call($('rows').querySelectorAll('.rr.pick'),function(r){r.classList.remove('pick');});ledRow(j).classList.add('pick');
var box=$('btns'),up=!$('app').classList.contains('led'),bar=el('div','ledB'),pad=el('div','kp ledK'),chip=function(t,fn,id){var b=el('button','kb',t);b.type='button';if(id){b.id=id;}b.onclick=function(){buzz(6);fn();};bar.appendChild(b);return b;};box.textContent='';
if(s.prev!==null){chip('그대로',function(){ledPut(s.prev);ledGap(s,false);},'ledPrev');}
if(isBtc(s.a)&&s.exp!==null){chip('오늘 시세',function(){ledPut(s.exp);},'ledExp');}else if(s.mon>0&&s.prev!==null){chip((s.g<0?'':'+')+ kr(s.mon).replace(/ ?원$/,'')+(s.g<0?' 갚음':''),function(){ledPut(Math.max(0,s.prev + s.mon*s.g));ledGap(s,true);},'ledExp');}
chip('자세히',function(){LED=null;editOne(j);},'ledMore');
['1','2','3','4','5','6','7','8','9','man','0','del'].forEach(function(q){var b=el('button','pk' +(q==='man'||q==='del'?' fn':''),q==='man'?'만':q==='del'?'':q);b.type='button';if(q==='del'){b.appendChild(delIcon());b.setAttribute('aria-label','하나 지우기');}if(q==='man'){b.setAttribute('aria-label','앞 숫자에 만 곱하기');}b.onclick=function(){ledKey(q);};pad.appendChild(b);});
var ok=navBtn('확인','save','ledOk',function(){buzz(8);LED=null;showReview();});box.appendChild(bar);box.appendChild(pad);box.appendChild(ok);$('app').classList.add('led');if(up&&!calm()){box.classList.remove('up');void box.offsetWidth;box.classList.add('up');setTimeout(function(){box.classList.remove('up');},340);}var r=ledRow(j);if(r&&r.scrollIntoView){try{r.scrollIntoView({block:'nearest'});}catch(x){}}
}
function ledGap(s,on){var p=prevOf(cur);if(!p||!(s.mon>0)||monthsBetween(p.date,cur.date)>0){return;}var key=p.date + '>' + cur.date,n=(GP[key]||[]).filter(function(x){return x!==s.a.name;});if(on){n.push(s.a.name);}FLOW.gap(key,n);}
function ledPut(v){var s=steps[LED.j];mark(s);s.v=v;s.touched=true;s.auto=false;LED.typed=false;edited=true;confirmArmed=false;earlyArmed=false;ledPaint();}
function ledKey(q){
var s=steps[LED.j],t=LED.typed&&s.v?String(s.v):'';if(!LED.typed){mark(s);}if(q==='del'){t=(LED.typed?t:String(s.v===null?'':s.v)).slice(0,-1);}else if(q==='man'){if(!t||t.length>9){return;}t +='0000';}else{if(t.length>12){return;}t +=q;}
s.v=t===''?null:Number(t);s.touched=true;s.auto=false;LED.typed=true;edited=true;confirmArmed=false;earlyArmed=false;ledPaint();
}
function ledPaint(){
var s=steps[LED.j],r=ledRow(LED.j),d=s.v===null||s.prev===null?0:s.v - s.prev;if(!r){return;}r.classList.remove('asis','idl','empty');r.querySelector(':scope > .v').textContent=s.v===null?'비어 있어요':fmt(s.v);r.querySelector(':scope > .s').textContent=jumpOf(s)||'';var c=r.querySelector(':scope > .c');c.className='c ' +(d?cls(d*s.g):'');c.textContent=d?sshort(d):'';r.querySelector(':scope > .pvC').textContent=pvOf(s);paintBal(totals());
}
function ledSave(b){
if(b){b.classList.remove('two');}if(busy||confirmArmed||earlyArmed||cur.recorded||!b){return;}var n=0,m=0,x=0;steps.forEach(function(s){if(s.v===null){x++;}else if(s.v===s.prev){m++;}else{n++;}});if(x||!prevOf(cur)){return;}
b.textContent='';b.classList.add('two');b.appendChild(el('span','b1',saveLabel()));b.appendChild(el('span','b2',n?n + '개 바뀜':'모두 그대로'));
}
function ledReview(){$('app').classList.remove('led');LED=null;$('hTop').hidden=true;[].forEach.call($('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)'),function(r,j){var s=steps[j];r.insertBefore(el('span','pvC',pvOf(s)),r.querySelector(':scope > .v'));});var p=prevOf(cur),t=$('rows').querySelector('.rvT'),h=ledHead(p?'지난번':'','이번'),w=$('rows').querySelector('.rv');w.classList.toggle('nop',!p||($('app').clientWidth||360)<350);if(!p){[].forEach.call(w.querySelectorAll('.rr.empty > .v'),function(v){v.textContent='적기';});w.classList.add('first');}if(t){t.parentNode.replaceChild(h,t);h.replaceChild(t,h.firstChild);}else{w.insertBefore(h,w.firstChild);}fitNames(w);}
(function(){
var p=$('menu'),box=p.querySelector('.menuIn'),st=null,tm=0,g=el('i','grab');g.setAttribute('aria-hidden','true');box.insertBefore(g,box.firstChild);
var put=function(y){if(y){box.style.setProperty('transform','translateY(' + y.toFixed(1)+ 'px)');}else{box.style.removeProperty('transform');}},nowY=function(){try{return new DOMMatrix(getComputedStyle(box).transform).m42||0;}catch(x){return 0;}};
p.addEventListener('pointerdown',function(e){
if(!e.isPrimary||calm()||!e.target.closest||e.target.closest('button')||!e.target.closest('.menuHead, .grab')){return;}
clearTimeout(tm);var y=nowY();box.classList.remove('glide');box.classList.add('held');put(y);st={id:e.pointerId,y0:e.clientY,b:y,on:Math.abs(y)>1,l:[[e.timeStamp,e.clientY]]};
});
p.addEventListener('pointermove',function(e){
if(!st||e.pointerId!==st.id){return;}var d=e.clientY - st.y0;if(!st.on){if(Math.abs(d)<10){return;}st.on=true;st.y0 +=d>0?10:-10;d=e.clientY - st.y0;try{box.setPointerCapture(e.pointerId);}catch(x){}}
st.l.push([e.timeStamp,e.clientY]);if(st.l.length>6){st.l.shift();}var y=st.b + d;put(y>=0?y:-40*(1 - 1 /(1 - y*0.55 / 40)));
});
var end=function(e){
if(!st||e.pointerId!==st.id){return;}var s=st;st=null;if(!s.on){box.classList.remove('held');return;}
var a=s.l[0],z=s.l[s.l.length - 1],v=e.type==='pointerup'&&z[0]>a[0]&&e.timeStamp - z[0]<80?(z[1]- a[1])/(z[0]- a[0]):0,y=nowY(),h=box.offsetHeight;box.classList.add('glide');void box.offsetWidth;
if(e.type==='pointerup'&&y + v*160>h*0.4){put(h + 24);tm=setTimeout(function(){box.classList.remove('glide','held');put(0);closeMenu();},200);}else{put(0);tm=setTimeout(function(){box.classList.remove('glide');},380);}
};
p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);
})();
function lockDue(m){
var d=pref('asset.due','');if(m!=='open'||!YMD.test(d)){return '';}var t=(D&&D.today)||new Date(Date.now()+ 9*3600000).toISOString().slice(0,10);return d===t?'오늘은 기록하는 날':d<t?'아직 안 적은 기록이 있어요':'';
}
function emptyGo(t){
var n=$('plot').querySelector('.note');if(!n||!/기록/.test(t)||!D||stale||nextPick()<0){return;}
var b=el('button','kb','기록하기');b.type='button';b.onclick=function(){closeCharts(false);goInput();};n.appendChild(b);
}
function futEta(gl,plan){
if(!D||!trend||futLast()<0){return '';}planTry=plan;var S=futStart(),t=futGoal(S,true,gl);planTry=undefined;return S.net>=gl?'이미 넘었어요':t===null?'30년 넘게 걸려요' +(plan?'':'. 매달 모을 돈을 적어 보세요'):futYm(t)+ '쯤 달성';
}
$('mgBody').addEventListener('click',function(e){
if(e.target.closest('button, a, input')){return;}var r=e.target.closest('.mgRow'),b=r&&r.querySelector('.mgB.go');if(b&&!b.disabled){b.click();}
});
var FD_ROW=160,FD={p:1,to:1,go:null,v:0,z:1,g:null,raf:0,ts:0,sc:0,fade:0,m:null,pt:0};
function fdMoving(){return!!FD.g||FD.go!==null;}
function fdShut(){return FD.p===1&&!fdMoving();}
function fdH(){return haFold?haFold.ch:160;}
function fdLook(){var b=$('hFold');b.setAttribute('aria-expanded',FD.to===0?'true':'false');}
function fdPut(n,x,y,k){n.style.setProperty('transform','translate(' + x.toFixed(2)+ 'px,' + y.toFixed(2)+ 'px) scale(' + k.toFixed(4)+ ')');}
function fdEase(p,a,b){var t=Math.max(0,Math.min(1,(p - a)/(b - a)));return t*t*(3 - 2*t);}
function fdParts(r){return[r.querySelector('.aic'),r.querySelector('.nt'),r.querySelector('.va'),r.querySelector('.vd')];}
function fdClear(w){[].forEach.call(w.querySelectorAll('.rowB .aic, .rowB .nt, .rowB .va, .rowB .vd, .addR span'),function(n){n.style.removeProperty('transform');n.style.removeProperty('opacity');});[].forEach.call(w.querySelectorAll('.rowB'),function(r){r.style.removeProperty('--ly');});}
function fdMeas(w){
var a=$('app'),on=a.classList.contains('hF'),w0=w.style.getPropertyValue('transform'),out=[],see=function(k){
var o=w.getBoundingClientRect();[].forEach.call(haFold.rows,function(r,i){var m=out[i]||(out[i]={e:r.classList.contains('rowB')?fdParts(r):[r.firstChild]});m[k]=m.e.map(function(n){if(!n){return null;}var c=n.getBoundingClientRect();return{x:c.left - o.left,y:c.top - o.top + c.height / 2,w:c.width,f:parseFloat(getComputedStyle(n).fontSize)||14};});m.t=m.e[2]?m.e[2].textContent:'';});
};
w.style.removeProperty('transform');fdClear(w);a.classList.remove('hF');see('o');a.classList.add('hF');see('b');a.classList.toggle('hF',on);if(w0){w.style.setProperty('transform',w0);}return out;
}
function fdPaint(){
var p=FD.p,mv=fdMoving(),a=$('app'),F=haFold,w=$('rows').querySelector('.dn'),pr=$('hPer'),fade=Math.max(0,Math.min(1,(0.6 - p)/ 0.4));a.classList.toggle('hF',p!==0);a.classList.toggle('hF1',p===1&&!mv);a.classList.toggle('hMv',mv);
$('hFold').firstChild.style.setProperty('transform','rotate(' +(-180*(1 - Math.max(0,Math.min(1,p)))).toFixed(1)+ 'deg)');
if(mv){pr.style.setProperty('opacity',fade.toFixed(3));$('hNow').style.setProperty('transform','translateX(' +((pr.offsetWidth + 8)*Math.max(0,Math.min(1,p))).toFixed(1)+ 'px)');}else{pr.style.removeProperty('opacity');$('hNow').style.removeProperty('transform');}
if(HA&&HA.sz&&mode==='home'){haGeo(false);}if(!w||!F||!F.rows){return;}
var l=w.querySelector('.dnl');if(!mv){FD.m=null;w.style.removeProperty('transform');if(l){l.style.removeProperty('--ln');}fdClear(w);return;}
a.classList.add('hF');if(!FD.m||FD.m.length!==F.rows.length||!FD.m[0].e[0].isConnected){FD.m=fdMeas(w);FD.pt=l.offsetTop - w.offsetTop;}
w.style.setProperty('transform','translateY(' +(F.ch*(1 - p)).toFixed(2)+ 'px)');l.style.setProperty('--ln',F.one?fdEase(p,0.7,1).toFixed(3):'0');
var one=F.one,t=Math.max(0,Math.min(1,p)),fn=one?fdEase(p,0.5,1):t,f0=one?fdEase(p,0.4,1):t,f1=one?fdEase(p,0,0.62):t,of=1 -(one?fdEase(p,0.45,0.82):t),sc=FD.sc,py=0;
FD.m.forEach(function(m,i){
var j=Math.floor(i / F.cols)+ 0.5,c0=j*F.h,c1=(one?i + 0.5:j)*F.h1,y=c0 - sc +(c1 - c0 + sc)*p,b=m.b,o=m.o,pl=FD.pt;
if(m.e.length===1){fdPut(m.e[0],o[0].x - b[0].x,pl + y - b[0].y,1);m.e[0].style.setProperty('opacity',one?Math.max(0,1 - p*4).toFixed(3):'1');return;}
if(m.e[2].textContent!==m.t){m.t=m.e[2].textContent;var nw=m.e[2].offsetWidth;b[2].x +=one?b[2].w - nw:0;b[2].w=nw;}
if(one&&i){F.rows[i].style.setProperty('--ly',((py + y)/ 2 - i*F.h1).toFixed(2)+ 'px');}py=y;
var kk=[o[0].w /(b[0].w||1)||1,o[1].f / b[1].f,o[2].f / b[2].f].map(function(k){return k +(1 - k)*t;}),fx=i%F.cols?[fn,fn,f1]:[t,t,f0],x=fx.map(function(f,q){return o[q].x +(b[q].x - o[q].x)*f;}),g=of;
if(one){g=of +(1 - of)*Math.max(0,Math.min(1,(x[1]+ b[1].w*kk[1]+ 12 - x[2])/ 28));}
var yy=function(q){return pl + y +(o[q].y - pl - c0)*g +(b[q].y - pl - c1)*(1 - g);};[0,1,2].forEach(function(q){fdPut(m.e[q],x[q]- b[q].x,yy(q)- b[q].y,kk[q]);});var v={r:x[2]+ b[2].w*kk[2],y:yy(2)};
if(m.e[3]){fdPut(m.e[3],v.r -(b[2].x + b[2].w),v.y - b[2].y,1);m.e[3].style.setProperty('opacity',one?fdEase(p,0.8,1).toFixed(3):'0');}
});
}
function fdStart(){$('app').removeAttribute('data-sw'); var l=$('rows').querySelector('.dn .dnl');if(!fdMoving()){FD.sc=l&&FD.p===0?l.scrollTop:0;}}
function fdRest(){FD.go=null;FD.v=0;FD.sc=0;haFit();fdPaint();if(FD.p===0){haRefit();haHint();}}
function fdGo(to,v,z){
fdStart();var was=FD.to;FD.to=to;FD.g=null;fdLook();if(to===1&&HA&&mode==='home'){fdToday();}
if(calm()||document.hidden){var ch=FD.p!==to;FD.p=to;fdRest();if(ch&&was!==to&&!document.hidden){fdFade();}return;}
FD.go=to;FD.v=v||0;FD.z=z||1;FD.ts=0;fdPaint();fdKick();
}
function fdFade(){var a=$('app');clearTimeout(FD.fade);a.classList.add('hFz');FD.fade=setTimeout(function(){a.classList.remove('hFz');},180);}
function fdToday(){ var T=HA.T,k=T.S.live?T.ah[0]:T.last;if(HA.k!==k||HA.go!==null||haBack){if(!haSv){haLast();}}}
function fdKick(){if(!FD.raf){FD.raf=requestAnimationFrame(fdStep);}}
function fdStep(ts){
FD.raf=0;if(FD.g){fdPaint();return;}if(FD.go===null){return;}
var dt=Math.min(0.034,FD.ts?(ts - FD.ts)/ 1000:0.016)/ 4,om=6.283 / 0.4;FD.ts=ts;
for(var i=0;i<4;i++){FD.v +=(-om*om*(FD.p - FD.go)- 2*FD.z*om*FD.v)*dt;FD.p +=FD.v*dt;}
if(Math.abs(FD.p - FD.go)*fdH()<0.4&&Math.abs(FD.v)*fdH()<10){FD.p=FD.go;fdRest();return;}fdPaint();fdKick();
}
function fdTap(){if(!HA||stale){return;}buzz(6);fdGo(FD.to===1?0:1,FD.v,1);}
function fdDown(e){
if(FD.go===null||!e.isPrimary||mode!=='home'||!($('hTop').contains(e.target)||$('rows').contains(e.target))){return false;}
FD.g={id:e.pointerId,y:e.clientY,p:FD.p,v:[[e.timeStamp,e.clientY]],tap:true};FD.go=null;return true;
}
function fdGrab(e,y){if(!HA||holdD||(FD.p===0&&e.target.closest&&e.target.closest('.dnl.long'))){return;}fdStart();FD.g={id:e.pointerId,y:y,p:FD.p,v:[[e.timeStamp,e.clientY]]};swAt=Date.now();fdMove(e);}
function fdMove(e){
var g=FD.g;if(!g||e.pointerId!==g.id){return false;}if(g.tap&&Math.abs(e.clientY - g.y)>4){g.tap=false;}
g.v.push([e.timeStamp,e.clientY]);while(g.v.length>2&&e.timeStamp - g.v[0][0]>90){g.v.shift();}
var H=fdH(),p=g.p -(e.clientY - g.y)/ H,o=p<0?p:p>1?p - 1:0;FD.p=p - o +(o<0?-1:1)*Math.abs(o)*0.4*0.55 /(0.4 + 0.55*Math.abs(o));fdKick();return true;
}
function fdUp(e,cancel){
var g=FD.g;if(!g||e.pointerId!==g.id){return false;}if(g.tap){FD.g=null;fdGo(FD.to,0,1);return true;}swAt=Date.now();
var f=g.v[0],dt=e.timeStamp - f[0],v=!cancel&&dt>8&&dt<220?-(e.clientY - f[1])/ dt*1000 / fdH():0,to=FD.p + v*0.499>0.5?1:0;if(to!==FD.to){buzz(6);}fdGo(to,v,Math.abs(v)>0.6?0.82:1);return true;
}
document.addEventListener('visibilitychange',function(){if(!document.hidden){return;}FD.g=null;FD.go=null;FD.p=FD.to=1;fdLook();if(mode==='home'){fdStart();if(HA){HA.g=null;fdToday();}fdRest();}});
var bkN=(function(){var s=history.state;return s&&typeof s.n==='number'?s.n:0;})(),bkWait=0,bkTm=0;
function depth(){
var n=0;
if(mode==='edit'&&cur&&steps.length){n=canHome()?1:0;if(stage==='review'){n +=LED?1:0;}else if(stage==='step'){n +=viaList||stepIn?1:0;if(!viaList){for(var j=prevIdx(at);j>=0;j=prevIdx(j)){n++;}}}}
else if(mode==='done'&&lastSave){n=1;}
return n +(menuOpen?{main:1,set:2,out:3}[menuP]||1:0)+(qOpen?1:0)+(chartsOpen?1:0)+(mgOpen?MG_LV[mgView]||1:0)+(dsOpen?1:0)+(popKind?1:0)+(goalOpen?1:0);
}
function backOne(){
if(lockMode){return false;}
if(goalOpen){leaveGoal();}else if(popKind){popLeave();}else if(dsOpen){closeDates(function(){$('dateBtn').focus();});}
else if(mgOpen){if(mgBusy){return false;}if(mgView==='list'){closeMg();}else{mgBack();}}
else if(chartsOpen){closeCharts();}else if(qOpen){closeQ();}else if(menuOpen){if(menuP==='main'){closeMenu();}else{menuUp();}}
else if(busy){return false;}else{goPrev();}
return true;
}
var lateT=0;
function guardLater(){clearTimeout(lateT);lateT=setTimeout(syncGuard,0);}
function syncGuard(){
if(bkWait||lockMode){return;}var w=depth(),k=w - bkN;if(!k){return;}
try{
if(k>0){while(bkN<w){history.pushState({n:bkN + 1},'');bkN++;}return;}
bkWait=1;bkN=w;clearTimeout(bkTm);bkTm=setTimeout(function(){bkWait=0;syncGuard();},1500);history.go(k);
}catch(x){bkWait=0;}
}
window.addEventListener('popstate',function(){
var s=history.state,n=s&&typeof s.n==='number'?s.n:0;
if(bkWait){bkWait=0;clearTimeout(bkTm);bkN=n;guardLater();return;}
bkN=n;for(var i=0;i<40&&depth()>n;i++){var d=depth();if(!backOne()||depth()>=d){break;}}guardLater();
});
var LEFT={};
function leftIn(box){return[].slice.call(box.querySelectorAll('input:not([type=range]):not([type=checkbox]):not([type=radio]), textarea'));}
function leftKey(kind,title){return kind + '|' + title + '|' +(cur?cur.date + '|' +(stage==='step'?at:''):'');}
function leftBack(key,box){
var l=leftIn(box),o=LEFT[key];delete LEFT[key];l.forEach(function(n,i){n.__was=n.value;if(o&&o.length===l.length&&o[i]!==null){n.value=o[i];n.dispatchEvent(new Event('input',{bubbles:true}));}});
}
function leftKeep(key,box){var l=leftIn(box);if(l.some(function(n){return n.value!==n.__was;})){LEFT[key]=l.map(function(n){return n.value!==n.__was?n.value:null;});}}
function latest(){
return fetch('version.json?t=' + Date.now(),{cache:'no-store',credentials:'omit'})
.then(function(r){return r.ok?r.json():null;})
.then(function(j){return(j&&typeof j.version==='number'&&isFinite(j.version))?j:null;})
.catch(function(){return null;});
}
function versions(){var s=D&&D.config&&D.config.app?D.config.app.number:null;return '화면 ' + CLIENT_VERSION +(s?' · 서버 ' + s:'');}
$('updBtn').onclick=function(){
if(busy){return;}
if(edited&&mode==='edit'&&DRAFT.can()){DRAFT.flush();}
else if(edited&&mode==='edit'&&!updArmed){updArmed=true;menuSay('적은 값이 지워져요. 한 번 더 누르면 업데이트','warn');return;}
updArmed=false;
menuSay('새 버전을 확인하는 중');
latest().then(function(j){
if(!j){menuSay('확인하지 못했어요. 인터넷 연결을 확인해 주세요','bad');return;}
if(j.version<=CLIENT_VERSION){$('menuBtn').classList.remove('new');$('menuBtn').setAttribute('aria-label','메뉴');$('updBtn').classList.remove('new');menuSay('최신 버전이에요 (' + versions()+ ')');return;}
menuSay('버전 ' + j.version + ' 받는 중');
var v='?v=' + j.version;
Promise.all(['./','index.html','app.js' + v,'app.css' + v,'config.js' + v,'lock.js' + v,'theme.js' + v].map(function(u){
return fetch(u,{cache:'reload',credentials:'omit'}).catch(function(){return null;});
})).then(function(){location.reload();});
});
};
latest().then(function(j){if(j&&j.version>CLIENT_VERSION){$('menuBtn').classList.add('new');$('menuBtn').setAttribute('aria-label','메뉴 (새 버전 있음)');$('updBtn').classList.add('new');$('updBtn').textContent='새 버전 받기';}});
if(!cfg.API_URL||!cfg.CLIENT_ID){say('앱 설정이 비어 있어요.','bad');return;}
window.addEventListener('pageshow',function(e){if(e.persisted&&opening(lockMode)){autoBio();}});
if(!useKey()){call({action:'hello'},'bare');}
if(useKey()){load();}
else if(S){showLock('open',load);autoBio();}
if(!S){startGoogle();}
})();
