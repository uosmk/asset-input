/* 자산 기록 화면 49 · 이 파일은 src/에서 node tools/build.js로 만들어요 */

(function(){
'use strict';
if(window.top!==window.self){document.body.textContent='';return;}
var CLIENT_VERSION=49;
var cfg=window.APP_CONFIG||{};
var D=null,cur=null,busy=false,confirmArmed=false,earlyArmed=false,mode='load',edited=false,updArmed=false;
var wantDate=null;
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
function vH(n){if(!usd()||hid()||bad(n)||!isFinite(n)){return short(n);}var a=Math.abs(n)/ FX.r;return a>=999999.5?(n<0?'−':'')+ '$' +(Math.round(a / 1e4)/ 100).toLocaleString('en-US')+ 'M':vF(n);}
function vSH(n){return!usd()||hid()?sshort(n):(Math.round(n / FX.r)>0?'+':'')+ vH(n);}
function vU(){return usd()?'':'원';}
function hF(n){return mode==='home'?vF(n):fmt(n);}function hS(n){return mode==='home'?vS(n):signed(n);}function hSH(n){return mode==='home'?vSH(n):sshort(n);}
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
var balTot=false,balAuto=true,balNow=null,ntBox=[];prefSet('asset.bal',null);
function balInit(){ if(!hasShare()){balTot=false;balAuto=true;}else if(balAuto){balTot=true;balAuto=false;}}
function sumBy(vals,date){var t=recSum(vals,date);return balTot?t.tot:t.net;}
function part(a,v,d,all){return v===null||v===undefined?null:all||balTot?v:Math.round(selfPart(a,v,d));}
function notMine(a,d){return shareAt(a,d)<1||a.excl>0;}
function shareTag(a,d){var r=shareAt(a,d);return balTot||!notMine(a,d)?'':r===0?'부모님':r<1?'내 몫 ' + Math.round(r*1000)/ 10 + '%':'내 몫';}
function hasShare(){return!!D&&allA().some(function(a){return a.ratio<1||a.excl>0||(a.ratioDate&&a.ratio2<1);});}
function ntMake(box){
box.classList.add('nts');box.setAttribute('role','group');box.setAttribute('aria-label','큰 숫자 고르기');
[[true,'총합'],[false,'순자산']].forEach(function(z){var b=el('button','',z[1]);b.type='button';b.dataset.t=z[0]?'tot':'net';b.onclick=function(){ntSet(z[0]);};box.appendChild(b);});ntBox.push(box);return box;
}
function ntPaint(){
var one=!!D&&!hasShare();ntBox.forEach(function(x){x.classList.toggle('solo',one);[].forEach.call(x.children,function(b){var on=(b.dataset.t==='tot')===balTot||one&&b.dataset.t==='net';b.setAttribute('aria-pressed',on?'true':'false');b.hidden=one&&b.dataset.t==='tot';});});
}
function ntSet(tot){
if(balTot===tot){return;}balTot=tot;buzz(8);ntPaint();
if(chartsOpen){hideStale=mode!=='edit';draw('nt');}else if(mode==='home'&&!stale&&D){quietHome(homeK);}
if(mode==='edit'){drawBal();}
}
function ntFlip(){if(!hasShare()){return false;}ntSet(!balTot);return true;}
document.addEventListener('visibilitychange',function(){if(document.hidden&&D&&mode==='home'&&!chartsOpen&&!stale&&!balTot&&hasShare()){ntSet(true);}});
$('bV').addEventListener('click',ntFlip);$('hV').addEventListener('click',function(){if(chartsOpen&&!$('heroBox').querySelector('.nts').classList.contains('off')){ntFlip();}});
function showBal(net,tot,netChg,totChg){balNow=net===null?null:{net:net,tot:tot,netChg:netChg,totChg:totChg};drawBal();}
function drawBal(){
var b=balNow,w=$('balW');w.hidden=!b||mode==='home'||mode==='load';if(!b){stopRoll($('bV'));$('bV').textContent='';$('bC').textContent='';w.removeAttribute('aria-label');return;}ntPaint();
var big=balTot?b.tot:b.net,chg=balTot?b.totChg:b.netChg,none=chg===null||chg===undefined;rollText($('bV'),fmt(big),320);
$('bC').textContent=none?'':chg===0?'그대로':sshort(chg);$('bC').className='chg ' + cls(chg);w.setAttribute('role','group');w.setAttribute('aria-label',(balTot?'총합 ':'순자산 ')+ fmt(big)+ '원' +(none?'':', 지난 기록보다 ' + chgText(chg)));
}
[].forEach.call(document.querySelectorAll('.ntS'),ntMake);ntPaint();
function paintHide(){
['hideBtn','hideBtn2'].forEach(function(id){var b=$(id);b.setAttribute('aria-pressed',hideOn?'true':'false');b.setAttribute('aria-label',hideOn?'금액 보이기':'금액 가리기');});
document.documentElement.classList.toggle('hid',hideOn);
}
function toggleHide(){
hideOn=!hideOn;prefSet('asset.hide',hideOn?'1':null);buzz(8);paintHide();
if(chartsOpen){hideStale=mode!=='edit';draw();return;}
if(mode==='home'){showHome(homeK);say('');}
}
var hideStale=false;
var curBox=[];
function curMake(id){var b=el('button','cur','');b.type='button';b.id=id;['₩','$'].forEach(function(t){b.appendChild(el('span','',t));});b.onclick=function(){if(!swiped()){toggleCur();}};curBox.push(b);curPaint();return b;}
function curPaint(){curBox.forEach(function(b){b.classList.toggle('us',usd());b.setAttribute('aria-label',usd()?'달러로 보는 중, 누르면 원으로':'원으로 보는 중, 누르면 달러로');});}
function curRedraw(){curPaint();if(chartsOpen){hideStale=mode!=='edit';draw();}else if(mode==='home'&&!stale&&D){showHome(homeK);}}
function curSay(t,kind){if(chartsOpen){chartSay(t,kind);}else{say(t,kind);}}
function toggleCur(){
buzz(8);if(fxBusy){return;}
if(usd()){curUsd=false;prefSet('asset.cur',null);curRedraw();if(!chartsOpen&&mode==='home'){say('');}return;}
curUsd=false;fxGet(function(ok){
if(!ok){curSay('환율을 받지 못했어요','bad');return;}
curUsd=true;prefSet('asset.cur','usd');curRedraw();if(!chartsOpen&&mode==='home'){say('');}
});
}
if(curUsd){var fx0=FX.r;fxGet(function(ok){if(ok&&FX.r!==fx0){curRedraw();}});}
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
function setD(data){D=data;balInit();$('menuBtn').classList.toggle('bk',!!(data.backup&&data.backup.err));FLOW.take(data);PREFS.take(data);setTrend(data);remember(data);}
function loading(t){mode='load';stage='';$('rows').classList.remove('hide');$('rows').textContent='';$('rows').appendChild(el('div','loading',t));$('btns').textContent='';}
function retryBtn(){
var b=el('button','save','다시 불러오기');b.type='button';b.id='retryB';b.onclick=load;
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
$('homeBtn').disabled=!recList().length;if(chartsOpen){draw();}menuAgain();
return true;
}
function applyFresh(data){
var app=$('app');app.classList.add('quiet');
try{applyData(data);waitNoteOff();if(chartsOpen){draw();}menuAgain();}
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
applyData(d);if(chartsOpen){draw();}menuAgain();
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
staleOn(false);if(shown){closeCharts();closeDates();popClose(true);D=null;mode='load';stage='';steps=[];cur=null;$('chartBtn').disabled=true;$('homeBtn').disabled=true;showBal(null,null,null,null);}
haOff();$('rows').textContent='';
setTitle('자산 기록',false);
retryBtn();
handleFail(res,load);
});
});
}
function init(data,carry){
mode='edit';wantAt='';setD(data);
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
if(goWant){var gw=goWant;goWant='';if(gw==='charts'){setTimeout(function(){openCharts('');},60);}}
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
function sameRun(k,pv,d){
if(pv===null){return 0;}
var h=recOps().filter(function(o){return o.date<d;}),n=0;
for(var i=h.length - 1;i>=0&&num(valsOf(h[i])[k])===pv;i--){n++;}return n;
}
function nextIdx(i){return i + 1<steps.length?i + 1:-1;}
function prevIdx(i){return i - 1;}
function mark(s){if(s.v===null){return;}var h=s.hist,l=h[h.length - 1];if(l&&l.v===s.v){return;}h.push({v:s.v,t:s.touched});if(h.length>20){h.shift();}}
function undoStep(){
var s=steps[at];if(stage!=='step'||busy||!s||!s.hist.length){return;}
opEnd(s);qtyEnd(s);var h=s.hist.pop();while(h&&h.v===s.v&&s.hist.length){h=s.hist.pop();}
s.v=h.v;s.touched=h.t;s.hi=null;s.low='';typing=false;s.okV=undefined;confirmArmed=false;earlyArmed=false;matCheck(s);
edited=steps.some(function(x){return x.touched;})||memoChanged();
buzz(6);clearWarn();paintStep();
}
var viaList=false,stepIn=false,sameOk=false;
function openDate(i,carry){var was=mode==='home'?'F':mode==='edit'&&cur&&D.options[i]&&cur.date!==D.options[i].date?(D.options[i].date>cur.date?'F':'B'):'';openDate1(i,carry);if(was){swapIn(was);}}
function openDate1(i,carry){
if(carry&&cur&&D.options[i]&&cur.date!==D.options[i].date){DRAFT.flush();}
var dr=null;if(!carry){DRAFT.flush();dr=D.options[i]?draftOf(D.options[i].date):null;if(dr){carry=dr.v;cur=null;}}
if(!(carry&&cur&&mode==='edit'&&D.options[i]&&D.options[i].date===cur.date)){matReset();steps=[];}
var olds=steps;if(mode==='edit'&&cur&&D.options[i]&&cur.date!==D.options[i].date){FLOW.leave(cur.date,edited);}viaList=false;stepIn=false;sameOk=false;
cur=D.options[i];at=0;typing=false;confirmArmed=false;earlyArmed=false;offArmed=false;mode='edit';edited=false;homeArmed=false;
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
ledPrice();ledFirst();matSoon();return;
}
if(!cur.recorded&&!cur.old&&!wantReview){ledOpen();return;}
wantReview=false;showReview();if(ledAt){ledFirst();}gapSoon();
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
var lb=el('button','tbk','목록');lb.type='button';lb.id='toList';lb.setAttribute('aria-label','목록, 골라 넣기');lb.onclick=function(){if(busy||qtyHold()){return;}buzz(6);showReview();};if(!viaList){prog.appendChild(lb);}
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
b.className='sg' +(j===at?' on':j<at?' past':'')+(x.v===null?(x.opt?' skip':' empty'):f?' flag':(x.prev!==null&&x.v!==x.prev)||(x.prev===null&&x.touched)?' chg':' same');
b.setAttribute('aria-label',(j + 1)+ '번째 ' + x.a.name +(x.v===null?(x.opt?', 비워 둠':', 비어 있음'):', ' + fmt(x.v)+ '원')+(j===at?', 지금 보는 자산':''));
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
if(stage==='review'){if(canHome()){goHome();}return;}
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
stage='review';typing=false;homeArmed=false;viaList=false;stepIn=false;LED=null;$('app').classList.remove('led');$('hTop').hidden=true;
var box=$('rows'),wrap=el('div','rv');box.textContent='';matRows(wrap);
steps.forEach(function(s,j){var b=el('button','rr');b.type='button';b.onclick=function(){ledPick(j);};ledFill(b,s,j);wrap.appendChild(b);});
var mt=memoNow(),mb=el('button','rr memo' +(memoChanged()?' mod':''));mb.type='button';mb.id='memoRow';mb.onclick=openMemo;
mb.appendChild(el('span','n','메모'));mb.appendChild(el('span','v' +(mt?'':' ph'),mt||'+'));
mb.setAttribute('aria-label',mt?'메모 ' + mt + '. 누르면 고쳐요':'메모 없음. 누르면 한 줄 남겨요');
wrap.appendChild(mb);box.appendChild(wrap);fitNames(box);
var btns=$('btns'),row=el('div','one');btns.textContent='';row.appendChild(navBtn('','save','save',onSave));btns.appendChild(row);
paintReview();ledTop();syncGuard();fitList();preRead();
}
function untold(s){return!cur.recorded&&s.v!==null&&s.sheet===null&&s.v===s.prev&&!s.touched&&!s.seen&&s.same<2;}
function paintReview(){
if(stage!=='review'){return;}
var r=totals();paintBal(r);
var b=$('save');
b.textContent=saveLabel();ledSave(b);b.disabled=busy;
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
if(stage!=='review'){showReview();}if(!LED||LED.j!==j){ledPick(j);}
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
if(!cur.recorded&&!sameOk){var un=steps.filter(untold).length;if(un&&steps.some(function(x){return x.touched&&!x.auto;})){why.push('');}}
matLeft().forEach(function(m){why.push(nmOf(m.a.name)+ ' 만기 돈 빠짐');});
if(!cur.recorded&&!sameOk&&!r.changed&&!steps.some(function(x){return x.touched;})){why.push('지난번과 같음');}
if(r.flags.length){why.push('크게 바뀜: ' + r.flags.map(function(f){return f.s.a.name;}).join(', '));}
if((early||why.length)&&!confirmArmed&&!earlyArmed){
if(r.flags.length){confirmArmed=true;}else{earlyArmed=true;}
repaint();
say(why.filter(Boolean).join(' · '),'warn');return;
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
var back=navBtn('고치기','ghost','fixBtn',doneBack);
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
var all=shareAt(a,date)===0,now=mode==='home'?part(a,rv[k],date,all):rv[k],pb=!before?null:mode==='home'?part(a,num(before.vals[k]),before.date,all):num(before.vals[k]),df=pb===null?null:now - pb,tg=mode==='home'?shareTag(a,date):'',vb=el('span','v','');if(tg){dn.lastChild.appendChild(el('small','shr',tg));}vb.appendChild(el('span','va',hF(now)));
if(df){vb.appendChild(el('span','vd ' + cls(df),hSH(df)));}
else if(df===0&&!(mode==='home'&&homeNow().live)){var run=sameRun(k,rv[k],date)+ 1;}
row.appendChild(vb);row.setAttribute('aria-label',nmOf(a.name)+(tg?' ' + tg:'')+ ' ' + hF(now)+(mode==='home'?vU():'원')+(df?', 지난번보다 ' + hS(df):df===0&&run===undefined?'':df===0?', ' +(run>=3?run + '번째 같은 금액':'지난번과 같아요'):'')+ '. 누르면 이 자산');
row.dataset.a=a.name;row.onclick=function(){if(swiped()){return;}openCharts(a.name);};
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
function dsBase(){if(chartsOpen&&ST.T){return ST.T.dates[stPos(ST.T).i];}var h=mode==='home'?homeList()[homeK]:null;return h?h.date:cur?cur.date:'';}
function dsYears(){var ys=[];D.options.forEach(function(o){var y=o.date.slice(0,4);if(chartsOpen&&!o.recorded){return;}if(ys.indexOf(y)<0){ys.push(y);}});return ys;}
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
var list=$('dateList'),rl=recList(),sums={},was=null;list.textContent='';rl.forEach(function(o){var v=sumBy(o.vals,o.date);sums[o.date]=[v,was===null?null:v - was];was=v;});
list.setAttribute('aria-label',dsYear + '년 기록 날짜');
var pick=function(y){return D.options.map(function(o,i){return{o:o,i:i};}).filter(function(x){return x.o.date.slice(0,4)===y&&(!chartsOpen||x.o.recorded);}).reverse();},L=pick(dsYear),py=String(Number(dsYear)- 1),more=L.length<4?pick(py).slice(0,6):[];
L.concat(more).forEach(function(x,j){if(more.length&&j===L.length){var h=el('p','dyr',py);h.setAttribute('aria-hidden','true');list.appendChild(h);}
var o=x.o,now=o.date===dsBase(),t=dsTag(o),late=!o.recorded&&o.date<D.today,q=sums[o.date];
var b=el('button','dc' +(o.recorded?' done':late?' todo miss':' todo')+(now?' on':''));b.type='button';b.appendChild(el('span','d1',dshort(o.date)));
b.appendChild(el('span','dl ' +(q&&q[1]&&!hid()?cls(q[1]):''),q&&q[1]?vSH(q[1]):''));b.appendChild(el('b','am',o.recorded?(q?vF(q[0]):''):t||'적기'));
b.setAttribute('aria-label',o.date.slice(0,4)+ '년 ' + dlabel(o.date)+ ', ' +(o.recorded?(q?vF(q[0]):'저장함'):t)+(now?', 지금 보는 날짜':''));if(now){b.setAttribute('aria-current','date');}
b.onclick=function(){pickDate(x.i);};list.appendChild(b);
});
}
function openStDates(){if(ST.T){openDates();}}
function openDates(){
if(!D||!D.options||!D.options.length||busy||dsOpen){return;}
dsOpen=true;
var ys=dsYears();
dsYear=dsBase()?dsBase().slice(0,4):ys[ys.length - 1];
if(ys.indexOf(dsYear)<0){dsYear=ys[ys.length - 1];}
paintYears(false);paintDates();
$('datesMsg').className='msg';$('datesMsg').textContent=edited&&!chartsOpen?'저장 안 한 날을 고르면 넣던 값도 옮겨요':'';
unshut('dates');(chartsOpen?$('charts'):$('app')).setAttribute('aria-hidden','true');
guardLater();
var list=$('dateList'),on=list.querySelector('.on')||list.firstChild;if(on){on.focus();}
}
function hideDates(){if(!dsOpen){return;}dsOpen=false;guardLater();shut('dates');(chartsOpen?$('charts'):$('app')).removeAttribute('aria-hidden');}
function closeDates(then){hideDates();if(then){then();}}
function touchedMap(){var o={};steps.forEach(function(s){if(s.touched){o[s.a.name]=rawV(s);}});return o;}
function pickDate(i){
if(chartsOpen){var sd=D.options[i].date;closeDates(function(){ST.d=sd;ST.fd='';if(ST.r!=='all'&&(ST.T.t[ST.T.see[0]]>ms(sd)||ST.r==='own'&&ST.T.t[ST.T.see[ST.T.see.length - 1]]<ms(sd))){ST.r='all';}if(stFut()){ST.r='all';}buzz(6);draw('r');$('whatK').focus();});return;}
if(mode==='home'){var hd=D.options[i];closeDates(function(){if(hd.recorded){showHome(hd.date);}else{openDate(i,null);}$('dateBtn').focus();});return;}
var carry=edited&&!D.options[i].recorded?touchedMap():null;
closeDates(function(){if(cur&&D.options[i].date===cur.date){$('dateBtn').focus();return;}if(carry&&cur){var od=cur.date,om=cur.memoNew;edited=false;cur=null;DRAFT.drop(od);FLOW.drop(od,true);openDate(i,carry);if(typeof om==='string'){cur.memoNew=om;if(stage==='review'){showReview();}}$('dateBtn').focus();return;}openDate(i,null);$('dateBtn').focus();});
}
$('dateBtn').onclick=openDates;
$('datesClose').onclick=function(){closeDates(function(){(chartsOpen?$('whatK'):$('dateBtn')).focus();});};
$('dates').addEventListener('click',function(e){if(e.target===$('dates')){closeDates(null);}});
document.addEventListener('keydown',function(e){if(dsOpen&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();closeDates(function(){(chartsOpen?$('whatK'):$('dateBtn')).focus();});}});
document.addEventListener('keydown',function(e){
if(lockMode||menuOpen||chartsOpen||mgOpen||dsOpen||popKind||qOpen||stale||mode!=='edit'||busy){return;}
var t=e.target;if(t&&(t.tagName==='INPUT'||t.tagName==='TEXTAREA'||t.tagName==='SELECT')){return;}
if(e.ctrlKey||e.metaKey||e.altKey){return;}
if(stage==='review'&&LED){var lk=/^[0-9]$/.test(e.key)?e.key:{Backspace:'del','+':'+','-':'-'}[e.key]||'';if(e.key==='Enter'&&!(t&&t.tagName==='BUTTON'&&t.id!=='save')){lk='next';}if(lk){e.preventDefault();ledKey(lk);return;}}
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
var trend=null,trendWait=null,chartsOpen=false;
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
var trendBase=null,pendingPts=[];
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
trendBase=t;rebuildTrend();return{ok:true};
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
function tw(t,px){var w=0;for(var i=0;i<t.length;i++){var c=t.charCodeAt(i);w +=(c>=0xAC00&&c<=0xD7A3)?px*0.93:c===32||c===160?px*0.3:px*0.6;}return w;}
var MON=30.4375;
function dayN(T,i,j){return daysBetween(T.dates[i],T.dates[j]);}
function perMonth(d,days){return days>=27?d / days*MON:null;}
function monLike(n){return n>=27&&n<=32;}
function monReal(T,i){return i>0&&T.net[i]!==null&&T.net[i - 1]!==null?T.net[i]- T.net[i - 1]:T.month[i];}
function monBar(T,i){return i>0&&monLike(dayN(T,i - 1,i))?monReal(T,i):T.month[i];}
function table(caption,head,rows){
var t=$('tbl');t.textContent='';
t.appendChild(el('caption','',caption));
var tr=el('tr');head.forEach(function(h){tr.appendChild(el('th','',h));});t.appendChild(tr);
rows.forEach(function(r){var row=el('tr');r.forEach(function(c){row.appendChild(el('td','',c));});t.appendChild(row);});
}
function peakOf(T){var p=[];T.v.forEach(function(v,k){if(v!==null&&!T.est[k]){p.push(k);}});return p.length<2?-1:p.reduce(function(m,k){return T.v[k]>=T.v[m]?k:m;},p[0]);}
function goalNow(){var g=D?num(D.goal):null;return g!==null&&g>=10000?g:null;}
function planNow(){var p=D?num(D.plan):null;return p!==null&&p>=10000?p:null;}
var goalOpen=false,goalBusy=false,goalBack=null,goalClrArmed=false;
function goalSay(t,kind){var m=$('goalMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function openGoal(){
if(!D||goalOpen){return;}
goalOpen=true;goalVia=viaTake();$('goalUp').hidden=!goalVia;guardLater();goalBusy=false;goalClrArmed=false;goalBack=document.activeElement||null;
var gl=goalNow();
$('goalIn').value=gl===null?'':String(Math.round(gl / 10000));
$('planF').classList.toggle('hide',!has(D,'plan'));$('planIn').value=planNow()===null?'':String(Math.round(planNow()/ 10000));$('planIn').placeholder=trend&&futLast()>=0?(futNet=true,String(futMon0()/ 1e4)):'';futNet=false;
$('goalClr').classList.toggle('hide',gl===null);$('goalClr').textContent='지우기';
leftBack('goal',$('goalBox'));goalHint();goalSay('');
unshut('goalBox');$('charts').setAttribute('aria-hidden','true');
setTimeout(function(){try{$('goalIn').focus();}catch(x){}},30);
}
function closeGoal(){
if(!goalOpen){return;}
goalOpen=false;goalVia='';guardLater();shut('goalBox');$('charts').removeAttribute('aria-hidden');
var to=goalBack;goalBack=null;if(to&&to.focus&&to.offsetParent!==null){try{to.focus();}catch(x){}}else{$('plot').focus();}
}
function goalVal(id){
var t=String($(id||'goalIn').value||'').replace(/[,\s]/g,'');
if(!/^\d{1,9}$/.test(t)){return null;}
var v=+t;return v>=1?v*10000:null;
}
function goalHint(){
var v=goalVal(),eta=v!==null&&v!==null?futEta(v,has(D,'plan')?goalVal('planIn'):null):'';
var lr=liveDay()||recList().pop(),n=lr?recSum(lr.vals,lr.date).net:null,p=v===null||!(n>0)?0:Math.min(100,Math.floor(n / v*100)),top=$('goalTop'),long=/\. /.test(eta);
top.hidden=v===null||!eta;$('goalEta').textContent=long?eta.split('. ')[0]:eta;$('goalPct').textContent=hid()?'':p + '%';top.querySelector('b').style.width=(hid()?0:p)+ '%';
$('goalHint').textContent=v===null?'만 원 단위. 3억이면 30000':long?eta.split('. ')[1]:'';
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
buzz(12);closeGoal();draw();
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
function goalBackTo(){var v=goalVia;leaveGoal();viaBack(v);}
$('goalNo').onclick=leaveGoal;$('goalUp').onclick=goalBackTo;
document.addEventListener('keydown',function(e){if(goalOpen&&e.key==='Escape'){e.stopPropagation();leaveGoal();}},true);
function oneRoi(name,i0,i1){
var k=-1,a=null;allA().forEach(function(x,j){if(x.name===name&&k<0){k=j;a=x;}});if(!a||kindOf(a).all){return null;}
var told=isWild(a)||a.monthly>0||(a.mons||[]).some(function(m){return m[1]>0;})||Object.keys(FL).some(function(d){return has(FL[d],name);});if(!told){return null;}
var ops=recOps(),L=[];for(var j=i0 + 1;j<=i1;j++){var p=num(valsOf(ops[j - 1])[k]),v=num(valsOf(ops[j])[k]);if(p===null&&v===null){continue;}if(!L.length&&!(p>0)&&v===null){continue;}L.push({p:p,v:v,f:flowOf(a,p,v,ops[j - 1].date,ops[j].date)});}
return RULES.roi(L);
}
function roiText(r){return(r.pct>0?'+':r.pct<0?'−':'')+ Math.abs(Math.round(r.pct*10)/ 10).toLocaleString('ko-KR')+ '%';}
function recOps(){return(D&&Array.isArray(D.options)?D.options:[]).filter(function(o){return o.recorded;});}
function partAdd(by,x){var o=by[x.a.name]||(by[x.a.name]={a:x.a,chg:0,dep:0,shr:0,mkt:0});o.chg +=x.chg;o.dep +=x.dep;o.shr +=x.shr;o.mkt +=x.mkt;}
function myDays(){try{var a=JSON.parse(pref('asset.days','[]'));return Array.isArray(a)?a.filter(function(x){return x&&typeof x.n==='string'&&YMD.test(x.d);}).map(function(x){return{n:memoClean(x.n).slice(0,10),d:x.d};}).filter(function(x){return x.n;}).slice(0,5):[];}catch(x){return[];}}
var ST={
a:'',via:false,k:pref('asset.stK','line'),tab:'chg',by:pref('asset.mixBy','asset')==='cat'?'cat':'asset',d:'',fd:'',wa:0,wb:0,hold:0,vw:null,raf:0,
r:(function(v){v={1:'12',3:'36'}[v]||v;return /^(6|12|36|all)$/.test(v)?v:'12';})(pref('asset.range','12'))
},stBack=null,wantAt='';if(!/^(line|bar|coin)$/.test(ST.k)){ST.k='line';}
function stFut(){return ST.r==='fut'&&!ST.a;}
function stKind(){return stFut()?'line':ST.a&&ST.k==='coin'?'line':ST.k;}
function stAll(){var a=ST.a?stAsset(ST.a):null;return!!a&&shareAt(a,D.today)===0;}
function stData(){
if(stFut()){var F=tlData(),a0=F.t[F.last]- 366*futMs;F.see=F.idx.filter(function(k){return F.t[k]>=a0;});return F;}
var o=liveDay(),T,k=-1,all=stAll();
if(ST.a){
allA().forEach(function(a,j){if(a.name===ST.a&&k<0){k=j;}});var ops=recOps(),A=allA()[k];
T={dates:ops.map(function(q){return q.date;}),t:ops.map(function(q){return ms(q.date);}),est:ops.map(function(q){return q.fixed===false;}),v:ops.map(function(q){return part(A,num(valsOf(q)[k]),q.date,all);})};
}else{T={dates:trend.dates.slice(),t:trend.t.slice(),est:trend.est.slice(),v:(balTot?trend.total:trend.net).slice()};}
if(o&&T.t.length&&ms(o.date)>T.t[T.t.length - 1]){T.live=T.t.length;T.dates.push(o.date);T.t.push(ms(o.date));T.est.push(true);T.v.push(ST.a?part(allA()[k],num(o.vals[k]),o.date,all):sumBy(o.vals,o.date));}
T.idx=[];T.v.forEach(function(v,i){if(v!==null){T.idx.push(i);}});
var L=T.idx,last=L[L.length - 1];T.see=L;if(L.length>2&&ST.r==='own'){var w0=L.filter(function(i){return T.t[i]>=ST.wa - futMs&&T.t[i]<=ST.wb + futMs;});if(w0.length>1){T.see=w0;}else{var n0=L.indexOf(L.reduce(function(b,i){return Math.abs(T.t[i]- ST.wb)<Math.abs(T.t[b]- ST.wb)?i:b;},L[0]));n0=Math.max(1,n0);T.see=[L[n0 - 1],L[n0]];}}
else if(L.length>2&&ST.r!=='all'&&ST.r!=='fut'){var cut=T.t[last]- Number(ST.r)*MON*86400000 - 15*86400000,s=L.filter(function(i){return T.t[i]>=cut;});if(s.length>1){T.see=s;}}
return T;
}
function stVals(T,i){ if(i===T.live){return liveDay().vals;}if(T.n0&&i>=T.n0){return haVals(T,i);}var o=optAt(T.dates[i]);return o?valsOf(o):null;}
function stPos(T){
var L=T.idx,S=T.see,i=T.dates.indexOf(ST.d),last=stFut()?(T.hit0!==null&&T.hit0!==undefined&&T.hit0>T.S.t?tlNear(T,Math.min(T.t1,nth1(T.hit0,1))):S[S.length - 1]):ST.r==='own'?S[S.length - 1]:L[L.length - 1];
if(i<0||L.indexOf(i)<0){i=last;ST.d='';}var p=L.indexOf(i),f=T.dates.indexOf(ST.fd);
if(stFut()){f=T.last;if(T.S.live){f=T.ah[0];}if(i<f){f=L[Math.max(0,p - 1)];}}
else if(stKind()==='bar'){f=L[Math.max(0,p - 1)];}
else{if(f<0||L.indexOf(f)<0||f>i){f=S[0];ST.fd='';}if(f>i){f=L[0];}}
return{i:i,f:f,last:last};
}
function openCharts(asset,from,to){
if(!D||chartsOpen||stale){return;}
ST.a=typeof asset==='string'?asset:'';ST.via=false;ST.fd=typeof from==='string'?from:'';ST.d=typeof to==='string'?to:'';ST.tab='chg';ST.vw=null;futReset();if(ST.r==='fut'||ST.r==='own'){ST.r='12';}if(from){ST.r='all';ST.k='line';}
if(ST.d&&!from&&recList().length&&recList().pop().date===ST.d&&!(HA&&HA.T.S.live)){ST.d='';}
if(!ST.d&&wantAt&&recList().length&&wantAt!==homeList()[homeList().length - 1].date){ST.d=wantAt;}
stBack=document.activeElement||null;chartsOpen=true;unshut('charts');$('app').setAttribute('aria-hidden','true');guardLater();$('chartClose').focus();
if(trend){draw('in');return;}
stBlank('불러오는 중');
getTrend().then(function(res){
if(!chartsOpen){return;}if(res.ok){draw('in');return;}
if(AUTH_ERR.test(res.error)){closeCharts();handleFail(res,openCharts);return;}
stBlank(res.error==='unknown_action'?'서버를 새 버전으로 올리면 통계가 보여요':failText(res));
});
}
function stBlank(t){$('mix').textContent='';$('stBtns').textContent='';$('charts').setAttribute('data-e','1');$('whatT').textContent='통계';$('stTag').textContent='';$('hV').textContent='';$('hS').textContent='';$('stNow').hidden=true;var p=$('plot');p.textContent='';p.appendChild(el('p','note',t));}
function closeCharts(){
closeGoal();if(popKind){popClose(true);}if(!chartsOpen){return;}
chartsOpen=false;guardLater();cancelAnimationFrame(ST.raf);ST.raf=0;futReset();shut('charts');$('app').removeAttribute('aria-hidden');
if(hideStale){hideStale=false;if(mode==='home'){quietHome(homeK);stBack=null;}else if(mode==='done'){doneHome();stBack=null;}}
var back=stBack;stBack=null;if(back&&back.isConnected!==false&&typeof back.focus==='function'&&back!==document.body){try{back.focus();return;}catch(x){}}$('chartBtn').focus();
}
function stGo(name){ ST.a=name;ST.via=true;if(ST.r==='fut'){ST.r='12';}buzz(8);guardLater();stSlide('F');draw('in');$('whatK').focus();}
function stUp(){ if(PL&&PS.o&&!ST.a){PS.o='';guardLater();draw('open');return;}if(ST.a&&ST.via){ST.a='';ST.via=false;guardLater();stSlide('B');draw('in');return;}closeCharts();}
function stSlide(d){var c=$('charts');c.removeAttribute('data-sw');if(calm()||document.hidden){return;}void c.offsetWidth;c.setAttribute('data-sw',d);setTimeout(function(){c.removeAttribute('data-sw');},340);}
function stAsset(n){return allA().filter(function(a){return a.name===n;})[0]||null;}
function draw(how){
if(!trend||!chartsOpen){return;}if(ST.a&&!stAsset(ST.a)){ST.a='';}if(plStats(how)){return;}
var c=$('charts'),T=ST.T=stData();if(!T.idx.length){stBlank('기록 없음');stEmpty();return;}c.removeAttribute('data-e');ntPaint();
var P=stPos(T),kd=stKind(),flat=!!ST.a&&oneFlat(T);c.setAttribute('data-a',ST.a?flat?'flat':'on':'');c.setAttribute('data-k',kd);c.setAttribute('data-r',ST.r);
if(ST.a){c.style.setProperty('--gn','var(--k-' + assetKind(ST.a)+ ')');}else{c.style.removeProperty('--gn');}
[].forEach.call($('rng').children,function(b){b.setAttribute('aria-pressed',b.dataset.r===ST.r?'true':'false');if(b.dataset.r==='fut'){b.hidden=!!ST.a;}});
[].forEach.call($('stKind').children,function(b){b.setAttribute('aria-pressed',b.dataset.k===kd?'true':'false');if(b.dataset.k==='coin'){b.hidden=!!ST.a;}});$('stKind').hidden=stFut();
stHero(T,P,how);if(how!=='go'&&how!=='fut'){stFit(T);}if(flat){$('plot').textContent='';ST.vw=null;}else if(kd==='coin'){stCoin(T,P);}else if(kd==='bar'){stBars(T,P,how);}else{stMove(T,P,how);}
stBandPaint(T,kd,flat);stList(T,P,how);if(how!=='go'){stTable(T);}
}
var stBand=null;
function stBandPaint(T,kd,flat){
var b=$('stBand');b.hidden=flat||stFut()||kd==='coin'||T.idx.length<4;if(b.hidden){return;}
if(!stBand){stBand=bandMake(b,{id:'stB',min:25*futMs,data:function(){var D0=ST.T,L=D0.idx;return{t0:D0.t[L[0]],t1:D0.t[L[L.length - 1]],now:D0.t[L[L.length - 1]],p:L.map(function(k){return[D0.t[k],D0.v[k]];})};},win:function(){var S=ST.T.see;return[ST.T.t[S[0]],ST.T.t[S[S.length - 1]]];},put:stSpan});}stBand.paint();
}
function stSpan(a,b,end){
var was=ST.T.see,L=ST.T.idx,all=end&&a<=ST.T.t[L[0]]+ futMs&&b>=ST.T.t[L[L.length - 1]]- futMs;ST.r=all?'all':'own';ST.wa=a;ST.wb=b;ST.fd='';ST.d='';ST.hold=0;var S=stData().see;if(!end&&S[0]===was[0]&&S[S.length - 1]===was[was.length - 1]&&ST.T.r==='own'){return;}draw('own');ST.T.r='own';if(end){buzz(6);}
}
function stHero(T,P,how){
var v=T.v[P.i],d=v - T.v[P.f],ah=T.n0&&P.i>=T.n0&&!(T.S.live&&P.i===T.ah[0]),now=P.i===T.live||T.S&&T.S.live&&P.i===T.ah[0],hv=$('hV'),to=ah?vF(Math.round(v / 1e5)*1e5):vF(v),day=T.dates[P.i],w=$('whatT');
w.textContent=ST.a?nmOf(ST.a):dnear(day);w.style.removeProperty('font-size');for(var z=20;z>=14&&w.scrollWidth>w.clientWidth + 1;z--){w.style.setProperty('font-size',z + 'px');}
$('whatK').setAttribute('aria-label',ST.a?nmOf(ST.a)+ ', 누르면 다른 자산':dlong(day)+ ', 누르면 다른 날');$('stTag').textContent=ST.a?shareTag(stAsset(ST.a),D.today)||(stAll()?'부모님':''):now?'오늘':ah?'예상':memoOf(day);$('stTag').classList.toggle('est',!!ah&&!ST.a);
if(how==='go'||how==='fut'||how==='own'||!hv.textContent){stopRoll(hv);hv.textContent=to;}else if(hv.textContent!==to||hv.__roll){rollText(hv,to,how==='in'?480:380);}
stHvFit(hv,to);[].forEach.call($('heroBox').querySelectorAll('.nts'),function(n){n.classList.toggle('off',!!ST.a&&(stAll()||!notMine(stAsset(ST.a),D.today)));});
var s=$('hS'),base=T.v[P.f],pc=base>0&&d?Math.abs(d)/ base*100:0,say=pc>=300?(Math.round(v / base*10)/ 10).toLocaleString('ko-KR')+ '배':pc?(Math.round(pc*10)/ 10).toLocaleString('ko-KR')+ '%':'';s.textContent='';var flatA=ST.a&&oneFlat(T)?dnear(T.dates[T.idx[0]])+ '부터 그대로':'';
if(P.i===P.f){s.appendChild(el('span','hl',P.i===T.idx[0]?'첫 기록':dnear(day)));}
else{if(flatA){s.appendChild(el('span','hl',flatA));}else{s.appendChild(el('b',hid()?'':cls(d),d?vSH(d):'그대로'));}if(say&&!hid()){s.appendChild(el('span','hp',say));}if(!flatA){s.appendChild(el('span','hl',stWhen(T,P)));}}
$('stNow').hidden=P.i===P.last&&!ST.fd;$('stNow').textContent=stFut()?'목표':'최근';if(stFut()&&!T.gl){$('stNow').textContent='끝';}
}
function stHvFit(hv,to){
var em=0;String(to).split('').forEach(function(c){em +=/[0-9–$]/.test(c)?0.64:/[+−]/.test(c)?0.62:0.3;});hv.style.removeProperty('font-size');var fw=hv.clientWidth,f0=parseFloat(getComputedStyle(hv).fontSize)||0;if(fw&&em&&f0*em>fw){hv.style.setProperty('font-size',Math.max(20,Math.floor(fw / em))+ 'px');}
}
function stWhen(T,P){
var a=dnear(T.dates[P.f]),last=P.i===T.idx[T.idx.length - 1];if(stFut()){var h=tlShift(T);return P.i>=T.n0?(h||'오늘부터'):a + '부터';}
if(ST.r==='own'&&!ST.fd){return spanSay(T.t[P.f],T.t[P.i])+ ' 동안';}if(stKind()==='bar'){return a + '부터';}if(last&&!ST.fd){return P.f===T.idx[0]?'처음부터':{6:'6달 동안',12:'1년 동안',36:'3년 동안'}[ST.r]||'처음부터';}
return ST.a&&!last?dshort(T.dates[P.f])+ ' → ' + dnear(T.dates[P.i]):a + '부터';
}
function tlShift(T){
if(!futMoved()||T.gl===null){return '';}if(T.hit===null){return '30년 안엔 안 닿아요';}if(T.hit0===null){return futYm(T.hit)+ '에 닿아요';}
var n=Math.round((T.hit0 - T.hit)/ futMs / MON);return n===0?'':'목표 ' + Math.abs(n)+ '달 ' +(n>0?'빨리':'늦게');
}
function stFit(T){
var A=$('plot').offsetHeight + $('mix').offsetHeight,n=D.assets.filter(function(a){return active(a,D.today);}).length,want=64 + Math.max(4,n)*42,ph=Math.max(Math.min(210,Math.round(A*0.42)),Math.min(300,A - want));if(stFut()){ph=Math.max(150,Math.min(340,A - 152 - T.evs.length*40));}$('charts').style.setProperty('--ph',Math.max(120,ph)+ 'px');
}
function stView(T,P){
var S=T.see,vs=S.map(function(k){return T.v[k];}),hi=Math.max.apply(null,vs),lo=Math.min.apply(null,vs),t0=T.t[S[0]],t1=T.t[S[S.length - 1]];
if(stFut()){S.forEach(function(k){if(T.hi[k]!==undefined){hi=Math.max(hi,Math.min(T.hi[k],T.v[k]*1.25));}});if(T.gl!==null){hi=Math.max(hi,T.gl);}hi=Math.max(hi,ST.hold);if(futMoved()){ST.hold=hi;}}
var g=Math.max(hi - lo,Math.abs(hi)*0.06,1);return{t0:t0,t1:Math.max(t1,t0 + 86400000),lo:lo - g*0.06,hi:hi + g*0.02,v:T.v};
}
function stMove(T,P,how){
var to=stView(T,P),a=ST.vw,key=(ST.a||'')+(stFut()?'|f':'');cancelAnimationFrame(ST.raf);ST.raf=0;
if(!a||how==='go'||calm()||document.hidden||(a.key!==key&&!((how==='r'||how==='own')&&!ST.a))||how===undefined||how==='in'){to.key=key;ST.vw=to;stLine(T,P,to,how==='in'&&!calm());return;}
var va=a.v.length===to.v.length?a.v:to.v,t=0,last=0;if(how==='fut'){to.key=key;ST.vw=to;stLine(T,P,to);return;}
var step=function(ts){
ST.raf=0;if(!chartsOpen||stKind()!=='line'){return;}t=Math.min(1,t +(last?Math.min(0.034,(ts - last)/ 1000):0.016)/ 0.38);last=ts;var e=1 - Math.pow(1 - t,3),m=function(x,y){return x +(y - x)*e;};
var w=t>=1?to:{t0:m(a.t0,to.t0),t1:m(a.t1,to.t1),lo:m(a.lo,to.lo),hi:m(a.hi,to.hi),v:to.v.map(function(y,i){return y===null||va[i]===null||va[i]===undefined?y:m(va[i],y);})};w.key=key;ST.vw=w;stLine(ST.T,stPos(ST.T),w);if(t<1){ST.raf=requestAnimationFrame(step);}
};step(performance.now());
}
var ST_P=16,ST_L=64,ST_T=30,ST_B=24;
function stBox(label,cl){var p=$('plot'),W=Math.max(240,p.clientWidth),H=Math.max(100,p.clientHeight),s=sv('svg',{viewBox:'0 0 ' + W + ' ' + H,width:W,height:H,role:'img','aria-label':label,'class':cl||''});p.textContent='';p.appendChild(s);return{s:s,W:W,H:H,b:H - ST_B};}
function stText(s,t,x,y,an,c){var n=sv('text',{x:x.toFixed(1),y:y.toFixed(1),'text-anchor':an,'class':c},s);n.textContent=t;return n;}
function stLine(T,P,w,enter){
var fut=stFut(),a=ST.a?nmOf(ST.a):balTot?'총합':'순자산',S=T.see,B=stBox(a + ' 흐름, ' + dlong(T.dates[S[0]])+ '부터 ' + dlong(T.dates[S[S.length - 1]])+ '까지',enter?'enter':''),s=B.s,W=B.W,base=B.b;
var x=function(t){return ST_L +(t - w.t0)/(w.t1 - w.t0)*(W - ST_L - ST_P);},y=function(v){return ST_T +(1 -(v - w.lo)/(w.hi - w.lo))*(base - ST_T - 6);},pt=function(k){return[x(T.t[k]),y(w.v[k])];};
var rec=fut?(T.S.live?T.rec.concat(T.ah[0]):T.rec):T.idx,vis=rec.filter(function(k,j){return T.t[k]>=w.t0 - 1||j + 1<rec.length&&T.t[rec[j + 1]]>=w.t0;}),L=vis.map(pt),xi=x(T.t[P.i]),xf=x(T.t[P.f]),df=sv('defs',{},s);
var g=sv('linearGradient',{id:'stG',x1:0,y1:0,x2:0,y2:1},df);sv('stop',{offset:0,'class':'gs0'},g);sv('stop',{offset:1,'class':'gs1'},g);
var clip=function(id,x1,x2){sv('rect',{x:Math.min(x1,x2).toFixed(1),y:0,width:Math.max(0.1,Math.abs(x2 - x1)).toFixed(1),height:B.H},sv('clipPath',{id:id},df));return 'url(#' + id + ')';};
stTicks(s,B,w,x);stGrid(s,B,w.lo,w.hi,y);var dl=smooth(L),y0=y(w.v[P.f]);
if(!fut&&P.f!==P.i){sv('line',{x1:xf.toFixed(1),x2:W,y1:y0.toFixed(1),y2:y0.toFixed(1),'class':'stB0'},s);}
if(fut){stAhead(T,s,B,w,x,y,clip);}
var see=clip('stC',fut?ST_L - 4:xf,fut?W:xi),m=sv('g',{'clip-path':see},s);if(L.length>1){sv('path',{d:dl + 'L' + L[L.length - 1][0].toFixed(1)+ ',' + base + 'L' + L[0][0].toFixed(1)+ ',' + base + 'Z','class':'stA'},m);if(!fut){sv('path',{d:dl,'class':'stL0'},sv('g',{'clip-path':clip('stL',ST_L - 4,W)},s));}sv('path',{d:dl,'class':'stL1' +(enter?' draw':''),pathLength:1},sv('g',{'clip-path':see},s));}
if(vis.length>2&&(W - ST_L - ST_P)/ vis.length>=11){vis.forEach(function(k,j){if(L[j][0]<ST_L - 2){return;}sv('circle',{cx:L[j][0].toFixed(1),cy:L[j][1].toFixed(1),r:2.5,'class':'stR0'},s);});}
if(!fut&&!enter&&ST.raf===0){stEnds(T,s,B,S,x,y,P);}
if(!fut&&P.f!==P.i){sv('circle',{cx:xf.toFixed(1),cy:y0.toFixed(1),r:4.5,'class':'stF'},s);}
var yi=y(w.v[P.i]),est=fut&&P.i>=T.n0&&!(T.S.live&&P.i===T.ah[0]),memo=ST.a?'':fut?T.nm[P.i]||'':memoOf(T.dates[P.i]),lab=ST.go?(ST.a||memo?dnear(T.dates[P.i])+(memo?' ' + memo:''):''):memo;
if(ST.go||P.i!==P.last||fut){sv('line',{x1:xi.toFixed(1),x2:xi.toFixed(1),y1:20,y2:base,'class':'stM' +(ST.go?' on':'')},s);}if(ST.go==='f'){sv('line',{x1:xf.toFixed(1),x2:xf.toFixed(1),y1:20,y2:base,'class':'stM on'},s);lab='';stText(s,dnear(T.dates[P.f]),Math.max(ST_L,Math.min(W - 80,xf)),13,'start','stX');}
if(lab){var lw=tw(lab,12)/ 2;stText(s,lab,Math.max(ST_L + lw,Math.min(W - ST_P - lw,xi)),13,'middle','stX');}
var d=sv('g',{'class':'stD' +(est?' est':'')},s);sv('circle',{cx:xi.toFixed(1),cy:yi.toFixed(1),r:11,'class':'g'},d);sv('circle',{cx:xi.toFixed(1),cy:yi.toFixed(1),r:6},d);
ST.xs=S.map(function(k){return{k:k,x:x(T.t[k])};});ST.xf=fut||P.f===P.i?-99:xf;ST.xi=xi;
}
function stEnds(T,s,B,S,x,y,P){
if(S.length<5){return;}var mx=S.reduce(function(b,k){return T.v[k]>T.v[b]?k:b;},S[0]),mn=S.reduce(function(b,k){return T.v[k]<T.v[b]?k:b;},S[0]);if(T.v[mx]===T.v[mn]){return;}
[[mx,-10],[mn,18]].forEach(function(z){var X=x(T.t[z[0]]),Y=y(T.v[z[0]])+ z[1],t=vH(T.v[z[0]]),h=tw(t,12)/ 2;if(z[0]===P.i||Math.abs(X - x(T.t[P.i]))<h + 14&&Math.abs(Y - y(T.v[P.i]))<26||Y>B.b - 2){return;}stText(s,t,Math.max(ST_L + h,Math.min(B.W - ST_P - h,X)),Y,'middle','stE');});
}
function stGrid(s,B,lo,hi,y){
var g=sv('g',{},s);return axList(lo,hi,Math.max(2,Math.min(3.4,B.b / 46))).map(function(v){return[v,y(v)];}).filter(function(q){return q[1]>20&&q[1]<B.b - 3;}).map(function(q){sv('line',{x1:ST_L,x2:B.W,y1:q[1].toFixed(1),y2:q[1].toFixed(1),'class':'haY'},g);var t=axSay(q[0]);if(t){stText(g,t,ST_P,q[1]+ 4,'start','stY');}return q;});
}
function stTicks(s,B,w,x){
var pm=(x(MON*86400000)- x(0)),st=[1,2,3,6,12,24,60].filter(function(n){return n*pm>=58;})[0]||120,a=new Date(w.t0),n=a.getUTCFullYear()*12 + a.getUTCMonth(),z=new Date(w.t1),e=z.getUTCFullYear()*12 + z.getUTCMonth();
for(n=Math.ceil(n / st)*st;n<=e;n +=st){var X=x(Date.UTC(Math.floor(n / 12),n%12,1));if(X<ST_L - 4||X>B.W - ST_P - 6){continue;}stText(s,n%12?n%12 + 1 + '월':Math.floor(n / 12)%100 + '년',X,B.H - 5,'middle','tick' +(n%12?'':' yr'));}
}
function stAhead(T,s,B,w,x,y,clip){
var P=function(f){return T.ah.map(function(k){return[x(T.t[k]),y(f(k))];});},end=T.S.live?T.ah[0]:T.last,e=[x(T.t[end]),y(w.v[end])],J=function(a){return a.map(function(q){return q[0].toFixed(1)+ ',' + q[1].toFixed(1);}).join('L');};
var g=sv('g',{'clip-path':clip('stH0',ST_L,B.W)},s);sv('path',{d:'M' + J([e].concat(P(function(k){return Math.min(T.hi[k],w.hi*2);}),P(function(k){return T.lo[k];}).reverse()))+ 'Z','class':'futA'},g);
if(T.gl!==null){var gy=y(T.gl);sv('line',{x1:ST_L,x2:B.W,y1:gy.toFixed(1),y2:gy.toFixed(1),'class':'stGl'},s);stText(s,'목표 ' + vH(T.gl),B.W - ST_P,gy - 7,'end','stE');}
if(futMoved()){sv('path',{d:smooth([e].concat(T.ah.map(function(k){return[x(T.t[k]),y(futVal(T.S,T.t[k],true).net)];}))),'class':'stW'},g);}
sv('path',{d:smooth([e].concat(P(function(k){return w.v[k];}))),'class':'stL1 est'},g);
T.evs.forEach(function(v){sv('circle',{cx:x(v.t).toFixed(1),cy:y(w.v[T.t.indexOf(v.t)]).toFixed(1),r:4,'class':'stV'},s);});
if(T.gl!==null&&T.hit!==null&&T.hit>T.S.t&&T.hit<=T.t1){sv('circle',{cx:x(T.hit).toFixed(1),cy:y(T.gl).toFixed(1),r:5,'class':'stV on'},s);}
}
function stBars(T,P,how){
ST.vw=null;var L=T.idx,S=T.see.filter(function(k){return L.indexOf(k)>0;}),B=stBox('기록마다 바뀐 돈, 막대 ' + S.length + '개',how==='in'||how==='r'||how==='k'?'enter':''),s=B.s;if(!S.length){$('plot').textContent='';$('plot').appendChild(el('p','note','기록이 더 필요해요'));return;}
var d={},hi=0,lo=0;S.forEach(function(k){d[k]=T.v[k]- T.v[L[L.indexOf(k)- 1]];hi=Math.max(hi,d[k]);lo=Math.min(lo,d[k]);});var top=ST_T,bot=B.b - 6,y=function(v){return top +(hi - v)/(hi - lo||1)*(bot - top);},band=(B.W - ST_L - ST_P)/ S.length,bw=Math.max(2,Math.min(28,band*0.66)),y0=y(0);
sv('line',{x1:ST_L,x2:B.W - ST_P,y1:y0.toFixed(1),y2:y0.toFixed(1),'class':'stZ'},s);stGrid(s,B,lo,hi,y);
var fx=S.filter(function(k){return!T.est[k];}),a0=fx.length?L[L.indexOf(fx[0])- 1]:-1,z0=fx[fx.length - 1],avg=fx.length>2?perMonth(T.v[z0]- T.v[a0],daysBetween(T.dates[a0],T.dates[z0])):null;
ST.xs=S.map(function(k,j){
var v=d[k],X=ST_L + band*(j + 0.5),Y=y(v),h=Math.max(1.5,Math.abs(Y - y0)),r=Math.min(4,bw / 2,h),u=v>=0?-1:1,x1=X - bw / 2,x2=X + bw / 2,e=y0 + u*h;
var b=sv('path',{d:'M' + x1.toFixed(1)+ ',' + y0.toFixed(1)+ 'V' +(e - u*r).toFixed(1)+ 'Q' + x1.toFixed(1)+ ',' + e.toFixed(1)+ ' ' +(x1 + r).toFixed(1)+ ',' + e.toFixed(1)+ 'H' +(x2 - r).toFixed(1)+ 'Q' + x2.toFixed(1)+ ',' + e.toFixed(1)+ ' ' + x2.toFixed(1)+ ',' +(e - u*r).toFixed(1)+ 'V' + y0.toFixed(1)+ 'Z','class':'bar ' +(v>=0?'up':'down')+(k===P.i?' on':'')},s);if(b.style){b.style.setProperty('--i',String(Math.max(0,j - S.length + 24)));}return{k:k,x:X};
});
if(avg!==null&&avg<hi&&avg>lo){var ya=y(avg);sv('line',{x1:ST_L,x2:B.W - ST_P,y1:ya.toFixed(1),y2:ya.toFixed(1),'class':'stGl'},s);stText(s,'평균 ' + vSH(avg),ST_L,13,'start','stE');}
var lastX=-99,was=0;S.forEach(function(k,j){var q=parts(T.dates[k]),X=ST.xs[j].x,yr=q.y!==was,t=yr?q.y%100 + '년':q.m + '월';if(X - lastX<44&&!(yr&&X - lastX>=34)||X>B.W - 12){return;}was=q.y;lastX=X;stText(s,t,X,B.H - 5,'middle','tick' +(yr?' yr':''));});
ST.xf=-99;
}
function stCoin(T,P){
ST.vw=null;ST.xs=[];var p=$('plot'),A=assetTrend(),i=A?A.dates.indexOf(T.dates[P.i]):-1;if(A&&i<0&&P.i===T.live){i=A.dates.length - 1;}
if(i<0){p.textContent='';p.appendChild(el('p','note','자산별 기록 없음'));cardD=null;return;}cardD=cardData(A,i);coinStage(p,Math.max(240,p.clientWidth - 32),Math.max(110,p.clientHeight - 8),A,i);
}
function stEmpty(){emptyGo('기록');}
function stTable(T){table((ST.a?nmOf(ST.a):balTot?'총합':'순자산')+ ' 기록',['날짜','금액'],T.see.map(function(k){return[dlong(T.dates[k])+(T.n0&&k>=T.n0?' 예상':k===T.live?' 오늘':''),vF(T.v[k])];}));}
(function(){
$('stTl').appendChild(curMake('stCur'));var p=$('plot'),st=null,two=null,hold=0;
var near=function(cx){var X=cx - p.getBoundingClientRect().left,b=null;(ST.xs||[]).forEach(function(q){if(!b||Math.abs(q.x - X)<Math.abs(b.x - X)){b=q;}});return b?b.k:-1;};
var put=function(cx){var k=near(cx),T=ST.T;if(k<0||!T){return;}var d=T.dates[k];if(st&&st.f){var P=stPos(T);if(k>=P.i||d===T.dates[P.f]&&ST.go==='f'){ST.go='f';return;}ST.fd=k===T.see[0]?'':d;ST.go='f';}else{if(d===ST.d&&ST.go){return;}ST.d=d;ST.go='d';}buzz(3);draw('go');};
var arm=function(){if(st&&!st.on&&!st.no){st.on=true;put(st.cx);}};
var end=function(){clearTimeout(hold);st=two=null;if(ST.go){ST.go='';if(ST.T){var P=stPos(ST.T);if(P.i===P.last){ST.d='';}}draw('go');}};
var both=function(){var a=near(Math.min(two.xa,two.xb)),b=near(Math.max(two.xa,two.xb));if(a<0||a===b){return;}ST.fd=ST.T.dates[a];ST.d=ST.T.dates[b];ST.go='d';draw('go');};
p.addEventListener('pointerdown',function(e){
if(!chartsOpen||!ST.T||stKind()==='coin'||(e.pointerType==='mouse'&&e.button!==0)){return;}
if(!e.isPrimary){if(st&&!two&&stKind()==='line'&&!stFut()){clearTimeout(hold);two={a:st.id,b:e.pointerId,xa:st.cx,xb:e.clientX};st.no=true;both();}return;}
if(ST.raf){cancelAnimationFrame(ST.raf);ST.raf=0;draw();}var X=e.clientX - p.getBoundingClientRect().left;st={id:e.pointerId,x:e.clientX,y:e.clientY,cx:e.clientX,f:Math.abs(X - ST.xf)<24&&Math.abs(X - ST.xi)>30};try{p.setPointerCapture(e.pointerId);}catch(x){}clearTimeout(hold);hold=setTimeout(arm,150);
});
p.addEventListener('pointermove',function(e){
if(two){if(e.pointerId===two.a){two.xa=e.clientX;}else if(e.pointerId===two.b){two.xb=e.clientX;}both();return;}if(!st||e.pointerId!==st.id||st.no){return;}st.cx=e.clientX;var dx=Math.abs(e.clientX - st.x),dy=Math.abs(e.clientY - st.y);
if(!st.on){if(dy>10&&dy>dx){st.no=true;clearTimeout(hold);return;}if(dx>10){clearTimeout(hold);arm();}return;}put(e.clientX);
});
p.addEventListener('pointerup',function(e){if(two){if(e.pointerId===two.a||e.pointerId===two.b){end();}return;}if(!st||e.pointerId!==st.id){return;}if(!st.on&&!st.no){st.f=false;put(e.clientX);}end();});
p.addEventListener('pointercancel',function(e){if(st&&e.pointerId===st.id||two){end();}});
p.addEventListener('keydown',function(e){
var T=ST.T,S=T&&T.see,d={ArrowLeft:-1,ArrowRight:1,Home:-999,End:999}[e.key];if(!d||!S||!S.length){return;}e.preventDefault();e.stopPropagation();var j=S.indexOf(stPos(T).i);j=Math.max(0,Math.min(S.length - 1,j + d));ST.d=T.dates[S[j]];if(S[j]===stPos(T).last){ST.d='';}buzz(4);draw('go');
});
[].forEach.call($('rng').children,function(b){b.onclick=function(){var r=b.dataset.r;if(ST.r===r){return;}var f=stFut();ST.r=r;ST.fd='';ST.hold=0;if(f||r==='fut'){ST.d='';futReset();}if(r!=='fut'){prefSet('asset.range',r);}buzz(8);draw('r');};});
[].forEach.call($('stKind').children,function(b){b.onclick=function(){var k=b.dataset.k;if(stKind()===k){return;}ST.k=k;ST.vw=null;prefSet('asset.stK',k);if(k==='coin'){ST.tab='mix';}buzz(8);draw('k');};});
$('stNow').onclick=function(){plReset();ST.d='';ST.fd='';buzz(6);draw('r');};$('chartClose').onclick=stUp;$('chartBtn').onclick=function(){openCharts('');};$('whatK').onclick=function(){if(ST.a){openWhat();}else{openStDates();}};
document.addEventListener('keydown',function(e){if(chartsOpen&&!popKind&&!goalOpen&&!dsOpen&&e.key==='Escape'){stUp();}});
if(window.ResizeObserver){var was='';new ResizeObserver(function(){var n=$('charts').clientWidth + 'x' + $('charts').clientHeight;if(chartsOpen&&trend&&n!==was){was=n;ST.vw=null;draw();}}).observe($('charts'));}
})();
function stList(T,P,how){
var L=$('mix'),tabs=$('stTabs'),fut=stFut(),one=!!ST.a;tabs.hidden=fut||one;$('stBtns').textContent='';
if(fut){if(how==='fut'||how==='go'){stGoalRow(T);return;}L.textContent='';stFutList(T,L);return;}L.textContent='';L.classList.toggle('enter',how==='in'&&!calm());if(one){stOne(T,P,L);return;}
[].forEach.call(tabs.querySelectorAll('[role="tab"]'),function(b){var on=b.dataset.v===ST.tab;b.setAttribute('aria-selected',on?'true':'false');b.tabIndex=on?0:-1;});
var by=$('stBy');by.hidden=ST.tab!=='mix';by.textContent=ST.by==='cat'?'자산별':'분류별';if(ST.tab==='mix'){stMix(T,P,L);}else{stChg(T,P,L);}
}
function stParts(T,lo,hi){
var r={dep:0,shr:0,mkt:0,by:Object.create(null)},L=T.idx,bad=false;
L.slice(L.indexOf(lo)+ 1,L.indexOf(hi)+ 1).forEach(function(k){
if(bad){return;}var l;
if(k===T.live){var o=liveDay(),p=recList().pop();l=allA().map(function(a,j){var x=num(p.vals[j]),z=num(o.vals[j]),c=x===null||z===null?0:part(a,z,o.date)- part(a,x,o.date);return{a:a,chg:c,dep:0,shr:0,mkt:c};});}
else{l=splitA(T.dates[k]);if(!l){bad=true;return;}if(balTot){l=l.map(function(x){return{a:x.a,chg:x.raw,dep:x.f,shr:0,mkt:x.raw - x.f};});}}
l.forEach(function(x){partAdd(r.by,x);r.dep +=x.dep;r.shr +=x.shr;r.mkt +=x.mkt;});
});
if(bad){return null;}r.dep=Math.round(r.dep);r.shr=Math.round(r.shr);r.mkt=Math.round(T.v[hi]- T.v[lo])- r.dep - r.shr;r.l=Object.keys(r.by).map(function(n){return r.by[n];}).filter(function(x){return Math.round(x.chg)||Math.round(x.dep)||Math.round(x.mkt);}).sort(function(x,y){return Math.abs(y.chg)- Math.abs(x.chg);});return r;
}
function stRow(o){
var b=el(o.go?'button':'div','stR' +(o.c?' ' + o.c:''));if(o.go){b.type='button';b.onclick=o.go;}
if(o.a){b.appendChild(aIco(o.a.name));}else{var m=el('i','mk');m.setAttribute('aria-hidden','true');if(o.k){m.style.setProperty('--mk','var(--k-' + o.k + ')');}b.appendChild(m);}
if(o.a){b.style.setProperty('--mk','var(--k-' + assetKind(o.a.name)+ ')');}var n=el('span','nm',o.n);if(o.s){n.appendChild(el('small','',o.s));}b.appendChild(n);
if(o.w!==undefined){var t=el('i','stW1');t.setAttribute('aria-hidden','true');t.style.setProperty('--w',o.w.toFixed(1)+ '%');b.appendChild(t);}
b.appendChild(el('b','am' +(o.cl?' ' + o.cl:''),o.v));if(o.p!==undefined){b.appendChild(el('b','pc',o.p));if(o.g){b.lastChild.appendChild(el('small','',o.g));}}if(o.say){b.setAttribute('aria-label',o.say);}return b;
}
function stFill(L,rows,rest,gap){
var used=0;[].forEach.call(L.children,function(c){used +=c.offsetHeight;});var H=Math.max(36,L.clientHeight - used -(gap||0)),n=rows.length,fit=Math.max(1,Math.floor(H / 36)),cut=n>fit;if(cut){n=Math.max(1,fit - 1);}
L.style.setProperty('--rh',Math.max(36,Math.min(48,Math.floor(H /(cut?n + 1:Math.max(1,n)))))+ 'px');rows.slice(0,n).forEach(function(r,j){var q=stRow(r);q.style.setProperty('--i',String(j));L.appendChild(q);});if(cut){var x=rest(rows.slice(n));x.c='rest';x.go=function(){stAllRows(rows);};L.appendChild(stRow(x));}
}
function stAllRows(rows){popOpen('rest',ST.tab==='mix'?'비중':'바뀐 돈',function(body){var b=el('div','stL all');body.appendChild(b);rows.forEach(function(r){var go=r.go;b.appendChild(stRow(Object.assign({},r,{go:go&&function(){popClose(true);go();}})));});});}
function stChg(T,P,L){
if(P.i===P.f){L.appendChild(el('p','stN','견줄 앞 기록이 없어요'));return;}var q=stParts(T,P.f,P.i);if(!q){L.appendChild(el('p','stN','이때는 자산별 기록이 없어요'));return;}
var near=T.idx.indexOf(P.i)- T.idx.indexOf(P.f)===1&&P.i!==T.live,h=el('button','stS');h.type='button';h.id='stS';[['넣은 돈',q.dep,'dep']].concat(q.shr?[['몫 바뀜',q.shr,'shr']]:[],[['시세·이자',q.mkt,'mkt']]).forEach(function(z){var c=el('span','stS1');c.appendChild(el('span','k',z[0]));c.appendChild(el('b',hid()||z[2]==='dep'?'':cls(z[1]),z[1]?vSH(z[1]):'0'));h.appendChild(c);});
h.appendChild(chevIcon());h.setAttribute('aria-label','넣은 돈 ' + vS(q.dep)+ ', 시세와 이자 ' + vS(q.mkt)+ '. 누르면 자산마다');h.onclick=function(){if(near&&!balTot){openWhy(T.dates[P.i]);}else{popOpen('why','넣은 돈과 시세·이자',function(body){partTable(body,q.l,null);});}};L.appendChild(h);
var mx=q.l.reduce(function(m,x){return Math.max(m,Math.abs(x.chg));},1),rows=q.l.filter(function(x){return Math.round(x.chg);}).map(function(x){return{a:x.a,n:nmOf(x.a.name),v:vSH(x.chg),cl:hid()?'':cls(x.chg),w:Math.max(3,Math.abs(x.chg)/ mx*100),c:x.chg<0?'neg':'',d:x.chg,go:function(){stGo(x.a.name);},say:nmOf(x.a.name)+ ' ' + vS(x.chg)+ '. 누르면 이 자산'};});
if(!rows.length){L.appendChild(el('p','stN','바뀐 자산이 없어요'));return;}stFill(L,rows,function(r){var s=r.reduce(function(t,x){return t + x.d;},0);return{n:'나머지 ' + r.length + '개',v:s?vSH(s):'0',cl:hid()?'':cls(s)};});
}
function stMix(T,P,L){
var V=stVals(T,P.i),d=T.dates[P.i],A=allA();if(!V){L.appendChild(el('p','stN','이때는 자산별 기록이 없어요'));return;}
var l=A.map(function(a,k){return{a:a,v:part(a,num(V[k]),d)};}).filter(function(x){return x.v!==null&&x.v!==0;}),owe=l.filter(function(x){return x.v<0;}),cat=ST.by==='cat',tg=cat?targetsNow():Object.create(null);l=l.filter(function(x){return x.v>0;});
if(cat){var m=Object.create(null);l.forEach(function(x){var c=x.a.cat||'기타';m[c]=(m[c]||0)+ x.v;});l=Object.keys(m).map(function(c){return{c:c,v:m[c]};});}l.sort(function(x,y){return y.v - x.v;});
var tot=l.reduce(function(s,x){return s + x.v;},0),pc=shares(l.map(function(x){return x.v;}),tot,1000),ck=cat?kinds(l.map(function(x){return catKind(x.c);})):null,bar=el('div','stBr');bar.setAttribute('aria-hidden','true');if(!l.length){L.appendChild(el('p','stN','금액이 없어요'));return;}
if(cat){var np={};l.forEach(function(x,j){np[x.c]=Math.round(pc[j]/ 10);});tgArgs={names:l.map(function(x){return x.c;}),pc:np};}
l.forEach(function(x,j){var i=el('i');i.style.setProperty('--w',String(pc[j]));i.style.setProperty('--mk','var(--k-' +(cat?ck[j]:assetKind(x.a.name))+ ')');bar.appendChild(i);});L.appendChild(bar);
var rows=l.map(function(x,j){var p=(pc[j]/ 10).toLocaleString('ko-KR')+ '%',n=cat?x.c:nmOf(x.a.name),t=cat?tg[x.c]:undefined;return{a:x.a,k:cat?ck[j]:'',n:n,v:vF(x.v),p:p,pv:pc[j],d:x.v,g:t!==undefined?'목표 ' + t:'',c:t!==undefined&&Math.abs(pc[j]/ 10 - t)>5?'off':'',go:cat?function(){openTargets(tgArgs.names,tgArgs.pc);}:function(){stGo(x.a.name);},say:n + ' ' + vF(x.v)+ vU()+ ', ' + p +(t!==undefined?', 목표 ' + t + '%':'')+(cat?'. 누르면 목표 비율':'. 누르면 이 자산')};});
if(owe.length){var o=owe.reduce(function(s,x){return s + x.v;},0);rows.push({k:'etc',n:'빚',v:vF(o),cl:'down',p:'',d:o,pv:0});}
stFill(L,rows,function(r){return{n:'나머지 ' + r.length + '개',v:vF(r.reduce(function(t,x){return t + x.d;},0)),p:(r.reduce(function(t,x){return t + x.pv;},0)/ 10).toLocaleString('ko-KR')+ '%'};});
}
var tgArgs=null;
function stOne(T,P,L){
var a=stAsset(ST.a),last=T.idx[T.idx.length - 1],v=T.v[P.i],on=active(a,D.today),mon=on?monAt(a,D.today)*(balTot||stAll()?1:shareAt(a,D.today)):0,V=stVals(T,P.i),tot=V?sumBy(V,T.dates[P.i]):0,mx=peakOf(T),end=a.end&&YMD.test(a.end)&&a.end>=D.today?a.end:'',C=[],add=function(k,x,c,s){C.push([k,x,c||'',s||'']);};
var r0=recOps(),i0=-1,i1=-1;r0.forEach(function(o,j){if(o.date===T.dates[P.f]){i0=j;}if(o.date===T.dates[P.i]){i1=j;}});if(P.i===T.live){i1=r0.length - 1;}var ro=i0>=0&&i1>i0?oneRoi(ST.a,i0,i1):null;
if(ro&&ro.gain){add('번 돈',vSH(ro.gain*(balTot||stAll()?1:shareAt(a,D.today))),cls(ro.gain),roiText(ro));}if(mon>0){add('매달',vH(mon));}
if(end){var left=daysBetween(D.today,end);add('만기',left?left + '일 남음':'오늘','',dnear(end));if(mon>0){add('만기 때',vH(T.v[last]+ mon*Math.max(0,Math.round(left / MON))),'','예상');}}
if(tot>0&&v>0&&!(stAll()&&!balTot)){add('비중',(Math.round(v / tot*1000)/ 10).toLocaleString('ko-KR')+ '%');}if(mx>=0&&T.v[mx]>v){var p=parts(T.dates[mx]);add('최고점보다',vSH(v - T.v[mx]),'down',p.y%100 + '년 ' + p.m + '월');}
var g=el('div','stG');C.slice(0,4).forEach(function(z){var c=el('div','stG1');c.appendChild(el('span','k',z[0]));c.appendChild(el('b',hid()?'':z[2],z[1]));if(z[3]){c.appendChild(el('small','',z[3]));}g.appendChild(c);});if(C.length){L.appendChild(g);}
L.style.setProperty('--rh','40px');var rows=T.idx.filter(function(k){return k!==T.live;}).map(function(k){var q=T.idx[T.idx.indexOf(k)- 1],d=q===undefined?null:T.v[k]- T.v[q];return{k:k,d:d};}).filter(function(x){return x.d!==0;}).reverse(),used=g.offsetHeight,room=Math.max(0,Math.floor((L.clientHeight - used)/ 40));
rows.slice(0,room).forEach(function(x){var b=el('button','stR his'),day=T.dates[x.k];b.type='button';b.appendChild(el('span','nm',dnear(day)));b.appendChild(el('span','dl ' +(x.d===null||hid()?'':cls(x.d)),x.d===null?'첫 기록':vSH(x.d)));b.appendChild(el('b','am',vF(T.v[x.k])));if(x.k===P.i){b.classList.add('on');}b.onclick=function(){ST.d=x.k===last?'':day;buzz(6);draw('go');};L.appendChild(b);});L.style.setProperty('--rh','40px');
if(on&&nextPick()>=0){var go=navBtn('기록하기','save','stRec',function(){var n=ST.a;closeCharts();goInput(n);});go.setAttribute('aria-label',nmOf(ST.a)+ ' 기록하기');$('stBtns').appendChild(go);}
}
function stGoalRow(T){
var b=$('stGoal');if(!b){return;}b.textContent='';var gl=goalNow(),t=futTot()?'순자산에서 보여요':gl===null?'정하기':T.S.net>=gl?'이뤘어요':T.hit===null?'30년 넘게':futYm(T.hit);b.appendChild(el('span','futK',gl===null?'목표':'목표 ' + vH(gl)));b.appendChild(el('b','futV',t));b.appendChild(chevIcon());b.setAttribute('aria-label','목표 ' +(gl===null?'정하기':vH(gl)+ ', ' + t + '. 누르면 고쳐요'));
}
function stFutList(T,L){
var b=el('button','futR fq');b.type='button';b.id='stGoal';b.onclick=openGoal;L.appendChild(b);stGoalRow(T);futCtl(L);
var room=Math.max(0,Math.floor((L.clientHeight - 152)/ 40));L.style.setProperty('--rh','40px');T.evs.slice(0,room).forEach(function(e){var r=el('button','stR his');r.type='button';r.appendChild(el('span','nm',e.n));r.appendChild(el('span','dl',''));r.appendChild(el('b','am',dnear(new Date(e.t).toISOString().slice(0,10))));r.onclick=function(){ST.d=new Date(e.t).toISOString().slice(0,10);buzz(6);draw('go');};L.appendChild(r);});
}
(function(){
[].forEach.call($('stTabs').querySelectorAll('[role="tab"]'),function(b){b.onclick=function(){if(ST.tab===b.dataset.v){return;}ST.tab=b.dataset.v;buzz(6);draw();};b.addEventListener('keydown',function(e){if(e.key==='ArrowLeft'||e.key==='ArrowRight'){e.preventDefault();var o=$('stTabs').querySelector('[role="tab"][aria-selected="false"]');o.click();o.focus();}});});
$('stBy').onclick=function(){ST.by=ST.by==='cat'?'asset':'cat';prefSet('asset.mixBy',ST.by);buzz(6);draw();};
})();
function openWhat(){
popOpen('what','자산',function(body){
var L=el('div','stL all');body.appendChild(L);var add=function(name,text,v,a,c){var q=stRow({a:a,k:'etc',n:text,v:v,c:ST.a===name?'cur':c||'',go:function(){popClose(true);if(ST.a!==name){ST.a=name;ST.via=false;ST.d='';ST.fd='';ST.vw=null;guardLater();buzz(8);draw('in');}}});L.appendChild(q);};
var R=recList(),l=liveDay()||R[R.length - 1],old=[];add('','전체',vH(l?sumBy(l.vals,l.date):0),null);
ordSort(allA().map(function(a,k){return{a:a,k:k};}),function(x){return x.a.name;}).forEach(function(x){var v=l?num(l.vals[x.k]):null;if(v!==null){add(x.a.name,nmOf(x.a.name),vH(part(x.a,v,l.date,shareAt(x.a,l.date)===0)),x.a);}else if(R.some(function(o){return num(o.vals[x.k])!==null;})){old.push(x.a);}});
old.forEach(function(a){add(a.name,nmOf(a.name),'',a,'rest');});
});
}
function optAt(date){return(D&&Array.isArray(D.options)?D.options:[]).filter(function(o){return o.recorded&&o.date===date;})[0]||null;}
function mixPart(a,v,d){return v===null||balTot?v:selfPart(a,v,d);}
function mixOrder(){
var A=allA(),o=recList().pop(),v=o?A.map(function(a,k){var x=num(o.vals[k]);return x===null?0:mixPart(a,x,o.date);}):A.map(function(){return 0;}),t=RULES.topIdx(v,8);return(t.rest.length?t.keep.reverse():t.keep).concat(t.rest);
}
function mixCats(){
if(!trend||balTot||!hasShare()){return trend;}var A=allA(),T=Object.assign({},trend);
T.cats=trend.cats.map(function(c){return{name:c.name,values:c.values.slice()};});
trend.dates.forEach(function(d,i){
var o=optAt(d);if(!o){return;}var v=valsOf(o);
A.forEach(function(a,k){var x=num(v[k]),off=x===null?0:x - selfPart(a,x,d);if(!off){return;}var c=T.cats.filter(function(q){return q.name===a.cat;})[0]||T.cats.filter(function(q){return q.name==='그 밖';})[0];if(c&&c.values[i]!==null){c.values[i]=Math.max(0,c.values[i]- off);}});
});
return T;
}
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
var CARD_G=[.9,.58,.36,.22,.13],cardD=null;
function cardData(T,i){
var date=T.dates[i],a=[],tot=0,ti=trend.dates.indexOf(date),c=[];
T.cats.forEach(function(q,k){var v=q.values[i];if(v!==null&&v>0){a.push({n:q.name,v:v,c:k%8});tot +=v;}});
if(!(tot>0)){return null;}
var pa=shares(a.map(function(q){return q.v;}),tot,1000);a.forEach(function(q,k){q.p=pa[k]/ 10;});a.sort(function(x,y){return y.v - x.v;});
if(ti>=0){mixCats().cats.forEach(function(q){var v=q.values[ti];if(v!==null&&v>0){c.push({n:q.name,v:v});}});}
var ct=c.reduce(function(m,q){return m + q.v;},0),pc=shares(c.map(function(q){return q.v;}),ct,1000);c.forEach(function(q,k){q.p=pc[k]/ 10;});c.sort(function(x,y){return y.v - x.v;});
return{date:dlong(date),ymd:date,tot:tot,a:a,c:c};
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
var tt=bare?pct1(d.a[0].p):vF(d.tot),tp=fitFont(x,tt,ri*1.66,800,side?18:28,9,FF);say(tt,ox,cyy + tp*.62,'800 ' + tp + 'px ',INK,'center');var th=bare?nmOf(d.a[0].n):balTot||mixDebt(d.ymd)?'총합':'순자산',hp=fitFont(x,th,ri*1.5,600,side?11:13,9,FF);say(th,ox,cyy - tp*.5,'600 ' + hp + 'px ',MUTE,'center');
d.a.forEach(function(q,k){
var col=side?0:Math.floor(k / rows),row=side?k:k%rows,lx=side?P + dia + gap:P + col*(colW + gap),ly=(side?top +(zone - rh*n)/ 2:oy + dia + 24)+ rh*row + rh / 2 + 4.5,pt=pct1(q.p);
x.fillStyle=cv('--c' + q.c);x.fillRect(lx,ly - 9.5,10,10);say(pt,lx + colW,ly,'700 13px ',INK,'right');
name(q.n,lx + 16,ly,colW - 16 - x.measureText(pt).width - 8,13);
});
}
function cardCanvas(W,H,k,d,bare){var c=document.createElement('canvas');c.width=Math.round(W*k);c.height=Math.round(H*k);var x=c.getContext('2d');x.scale(k,k);paintCard(x,W,H,d,bare);return c;}
var BD_P=12,BD_H=32;
function monIx(t){var d=new Date(t);return d.getUTCFullYear()*12 + d.getUTCMonth();}
function bandMake(box,api){
var g=el('div','bnd'),s=sv('svg',{'aria-hidden':'true',height:BD_H},g),w=el('i','bndW'),H=['a','b'].map(function(k){var h=el('span','bndH');h.dataset.k=k;h.tabIndex=0;h.setAttribute('role','slider');return h;}),key='',K=null,clip=null,st=null;
g.insertBefore(w,s);H.forEach(function(h){g.appendChild(h);});box.appendChild(g);
var X=function(t){return BD_P +(t - K.t0)/(K.t1 - K.t0||1)*(K.W - 2*BD_P);},Tm=function(x){return K.t0 +(x - BD_P)/(K.W - 2*BD_P)*(K.t1 - K.t0);},cl=function(v,a,b){return Math.max(a,Math.min(b,v));};
var draw=function(){
var q=K.p,vs=q.map(function(z){return z[1];}),hi=Math.max.apply(null,vs),lo=Math.min.apply(null,vs),y=function(v){return 6 +(1 -(v - lo)/(hi - lo||1))*(BD_H - 12);},L=q.map(function(z){return[X(z[0]),y(z[1])];}),n=q.filter(function(z){return z[0]<=K.now;}).length;
s.textContent='';s.setAttribute('width',K.W);var c=sv('clipPath',{id:api.id + 'C'},sv('defs',{},s));clip=sv('rect',{x:0,y:0,width:0,height:BD_H},c);
['off','on'].forEach(function(k){var o=sv('g',k==='on'?{'clip-path':'url(#' + api.id + 'C)'}:{'class':'off'},s);if(n>1){sv('path',{d:smooth(L.slice(0,n)),'class':'bndL'},o);}if(n<L.length){sv('path',{d:smooth(L.slice(Math.max(0,n - 1))),'class':'bndL est'},o);}});
};
var paint=function(){
var W=Math.max(200,g.clientWidth),d=api.data();g.classList.toggle('no',!d);if(!d){return;}K=d;K.W=W;var k=[W,d.t0,d.t1,d.now,d.p.length,d.p[0][1],d.p[d.p.length - 1][1],d.p.reduce(function(a,z){return a + z[1];},0)].join('|');if(k!==key){key=k;draw();}
var v=st&&st.on?[st.a,st.b]:api.win(),a=X(cl(v[0],K.t0,K.t1)),b=X(cl(v[1],K.t0,K.t1));w.style.setProperty('transform','translateX(' + a.toFixed(1)+ 'px)');w.style.setProperty('width',Math.max(2,b - a).toFixed(1)+ 'px');clip.setAttribute('x',a.toFixed(1));clip.setAttribute('width',Math.max(0,b - a).toFixed(1));
[a,b].forEach(function(x,i){H[i].style.setProperty('transform','translateX(' + x.toFixed(1)+ 'px)');var t=futYm(v[i]);if(H[i].getAttribute('aria-valuetext')!==t){H[i].setAttribute('aria-valuetext',t);H[i].setAttribute('aria-valuenow',String(monIx(v[i])));H[i].setAttribute('aria-valuemin',String(monIx(K.t0)));H[i].setAttribute('aria-valuemax',String(monIx(K.t1)));H[i].setAttribute('aria-label',i?'기간의 끝':'기간의 시작');}});g.classList.toggle('all',v[0]<=K.t0&&v[1]>=K.t1);
};
var fit=function(k,a,b){var m=Math.min(api.min||61*86400000,K.t1 - K.t0);if(k==='a'){a=cl(a,K.t0,b - m);}else if(k==='b'){b=cl(b,a + m,K.t1);}else{var w0=b - a;a=cl(a,K.t0,K.t1 - w0);b=a + w0;}return[a,b];};
g.addEventListener('pointerdown',function(e){
e.stopPropagation();if(!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)||!K){return;}paint();var x=e.clientX - g.getBoundingClientRect().left,v=api.win().map(function(t){return cl(t,K.t0,K.t1);}),a=X(v[0]),b=X(v[1]),r=Math.min(24,Math.max(8,(b - a)/ 3)),k=x<a - 24||x>b + 24?'j':x<a + r?'a':x>b - r?'b':'m';
st={id:e.pointerId,k:k,x:e.clientX,a:v[0],b:v[1],a0:v[0],b0:v[1],on:false,mo:''};try{g.setPointerCapture(e.pointerId);}catch(z){}if(k==='a'||k==='b'){H[k==='a'?0:1].classList.add('hold');}else if(k==='m'){g.classList.add('hold');}
});
g.addEventListener('pointermove',function(e){
if(!st||e.pointerId!==st.id||st.k==='j'){return;}var dx=e.clientX - st.x;if(!st.go){if(Math.abs(dx)<3){return;}st.go=true;}var dt=dx /(K.W - 2*BD_P)*(K.t1 - K.t0);swAt=Date.now();
if(st.k==='m'&&api.shift&&api.shift(dt,'go')){st.sh=true;return;}
var v=fit(st.k,st.k==='b'?st.a0:st.a0 + dt,st.k==='a'?st.b0:st.b0 + dt);st.on=true;st.a=v[0];st.b=v[1];var mo=monIx(st.a)+ '.' + monIx(st.b);if(mo!==st.mo){if(st.mo){buzz(3);}st.mo=mo;}api.put(st.a,st.b,false);paint();
});
var up=function(e){
if(!st||e.pointerId!==st.id){return;}var q=st;st=null;swAt=Date.now();g.classList.remove('hold');H.forEach(function(h){h.classList.remove('hold');});
if(q.sh){api.shift(0,'end');}else if(q.on){api.put(q.a,q.b,true);}else if(q.k==='j'&&e.type==='pointerup'){var c=Tm(e.clientX - g.getBoundingClientRect().left),h=(q.b0 - q.a0)/ 2;buzz(6);if(!(api.shift&&api.shift(c -(q.a0 + q.b0)/ 2,'tap'))){var v=fit('m',c - h,c + h);api.put(v[0],v[1],true);}}paint();
};
g.addEventListener('pointerup',up);g.addEventListener('pointercancel',up);
H.forEach(function(h){h.addEventListener('keydown',function(e){var d={ArrowLeft:-1,ArrowRight:1,PageDown:-12,PageUp:12}[e.key];if(!d||!K){return;}e.preventDefault();e.stopPropagation();var v=api.win().map(function(t){return cl(t,K.t0,K.t1);}),i=h.dataset.k==='a'?0:1;v[i]=nth1(v[i],d);v=fit(h.dataset.k,v[0],v[1]);api.put(v[0],v[1],true);paint();});});
return{el:g,paint:paint,wipe:function(){s.textContent='';key='';K=null;st=null;g.classList.add('no');}};
}
function spanSay(a,b){ var n=Math.max(1,Math.round((b - a)/ 86400000 / MON)),y=Math.floor(n / 12),m=n%12;return(y?y + '년':'')+(y&&m?' ':'')+(m?m + '달':'');}
function axStep(lo,hi,n){var u=usd()?FX.r:1,r=(hi - lo)/ u / n,p=Math.pow(10,Math.floor(Math.log(Math.max(r,1e-6))/ Math.LN10)),m=r / p;return(m<1.5?1:m<3.5?2:m<7.5?5:10)*p*u;}
function axList(lo,hi,n){var s=axStep(lo,hi,n),o=[];for(var v=Math.ceil(lo / s - 1e-9)*s;v<=hi + s*1e-6&&o.length<9;v +=s){o.push(Math.abs(v)<s / 1e3?0:v);}return o;}
function axSay(v){if(hid()){return '';}if(!v){return '0';}var a=Math.abs(v);if(usd()){var d=Math.round(a / FX.r);return(v<0?'−':'')+ '$' +(d>=1e6?(Math.round(d / 1e4)/ 100).toLocaleString('en-US')+ 'M':d>=1e4?(Math.round(d / 100)/ 10).toLocaleString('en-US')+ 'k':d.toLocaleString('en-US'));}return a>=1e8?(v<0?'−':'')+(Math.round(a / 1e6)/ 100).toLocaleString('ko-KR')+ '억':short(v);}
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
var ink=getComputedStyle($('hV')).color,mute=getComputedStyle($('hS')).color,bg=getComputedStyle($('charts')).backgroundColor;if(!bg||/rgba(.*,s*0)/.test(bg)){bg='#ffffff';}
var items=[].slice.call($('mix').querySelectorAll('.stR')).slice(0,14);
var P=20,HERO=92,LI=24,FOOT=34,sc=2,CW=W + P*2,CH=P + HERO + H + 10 + items.length*LI + FOOT;
var FF=(getComputedStyle(document.body).fontFamily||'')||'"Pretendard Variable", system-ui, sans-serif';
return new Promise(function(res,rej){
var img=new Image();
img.onload=function(){
try{
var c=document.createElement('canvas');c.width=CW*sc;c.height=CH*sc;
var x=c.getContext('2d');x.scale(sc,sc);
x.fillStyle=bg;x.fillRect(0,0,CW,CH);
picText(x,(ST.a?'':balTot?'총합 ':'순자산 ')+ $('whatT').textContent,P,P + 14,'600 13px ' + FF,mute);
picText(x,$('hV').textContent,P,P + 50,'800 32px ' + FF,ink);
picText(x,[].map.call($('hS').children,function(n){return n.textContent;}).join('  '),P,P + 76,'500 13px ' + FF,mute);
x.drawImage(img,P,P + HERO,W,H);
var y=P + HERO + H + 10;
items.forEach(function(li){
var mk=getComputedStyle(li).getPropertyValue('--mk').trim()||(li.querySelector('.mk')&&getComputedStyle(li.querySelector('.mk')).getPropertyValue('--mk').trim()),nm=li.querySelector('.nm'),am=li.querySelector('.am'),pc=li.querySelector('.pc');
if(mk){x.fillStyle=mk;x.fillRect(P,y + 6,10,10);}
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
var card=stKind()==='coin'&&cardD;(card?cardFile():makePic()).then(function(blob){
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
document.addEventListener('pointerdown',function(e){if(e.pointerType==='mouse'){document.documentElement.removeAttribute('data-touch');}else{document.documentElement.setAttribute('data-touch','');}},true);
document.addEventListener('keydown',function(e){if(e.key==='Tab'){document.documentElement.removeAttribute('data-touch');}},true);
$('chartMore').onclick=function(){
if(!trend||!ST.T){return;}
popOpen('more','더보기',function(body){
var L=el('div','mg1'),add=function(t,v,fn){var b=el('button','mi','');b.type='button';b.appendChild(el('span','mt',t));if(v){b.appendChild(el('span','miV',v));}b.onclick=function(){fn(b);};L.appendChild(b);};
var P=stPos(ST.T),d=P.i===ST.T.live?'':ST.T.dates[P.i],oi=d&&optAt(d)?optIndex(d):-1;
if(oi>=0){add(dnear(d)+ ' 기록 고치기','',function(){popClose(true);editFromChart(oi);});}
add('목표',goalNow()===null?'정하기':vH(goalNow()),function(){popClose(true);openGoal();});
add('목표 비율','',function(){popClose(true);var n=Object.create(null),l=recList().pop(),t=0;allA().forEach(function(a,k){var v=l?part(a,num(l.vals[k]),l.date):0;if(v>0){n[a.cat||'기타']=(n[a.cat||'기타']||0)+ v;t +=v;}});var c=Object.keys(n).sort(function(x,y){return n[y]- n[x];}),pc=shares(c.map(function(x){return n[x];}),t),o={};c.forEach(function(x,j){o[x]=pc[j];});openTargets(c,o);});
add('만기·기념일',nearDay(),function(){popClose(true);openDays();});
if(ST.a?!oneFlat(ST.T):true){add('사진으로 저장','',function(){popClose(true);savePic();});}
if(stKind()==='coin'&&cardD&&canShare()){add('사진 공유','',function(){popClose(true);sharePic();});}
body.appendChild(L);
});
};
var CTRL=/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u2028-\u202e\u2060-\u2069\ufeff]/g;
function memoClean(t){return String(t===null||t===undefined?'':t).replace(CTRL,' ').replace(/\s+/g,' ').trim().slice(0,40);}
function memoOf(date){var m=D&&D.memos&&typeof D.memos==='object'&&has(D.memos,date)?D.memos[date]:'';return typeof m==='string'?memoClean(m):'';}
function memoNow(){return cur&&typeof cur.memoNew==='string'?cur.memoNew:cur?memoOf(cur.date):'';}
function memoChanged(){return!!cur&&typeof cur.memoNew==='string'&&cur.memoNew!==memoOf(cur.date);}
function optIndex(date){var i=-1;if(D&&Array.isArray(D.options)){D.options.forEach(function(o,k){if(o.date===date){i=k;}});}return i;}
var popKind='',popKey='',popBack=null,popUnder=null;
function popSay(t,kind){var m=$('popMsg');m.className='msg' +(kind?' ' + kind:'');m.textContent=t||'';}
function popOpen(kind,title,build){
var pv=popKind?popVia:viaTake();if(popKind){popClose(true);}byeNow('pop');popVia=pv;$('popUp').hidden=!pv;$('popUp').setAttribute('aria-label',pv==='set'?'설정으로':'메뉴로');
popKind=kind;popBack=document.activeElement||null;
popUnder=chartsOpen?$('charts'):$('app');
$('popT').textContent=title;$('popBody').textContent='';$('popBtns').textContent='';popSay('');
$('popClose').hidden=kind==='mat'||kind==='gap';
$('pop').classList.toggle('bot',!has(TOP,kind));$('pop').querySelector('.menuIn').style.removeProperty('transform');$('pop').querySelector('.menuIn').classList.remove('held','glide');
$('pop').setAttribute('data-k',kind);
build($('popBody'),$('popBtns'));popKey=leftKey(kind,title);leftBack(popKey,$('popBody'));
guardLater();unshut('pop');popUnder.setAttribute('aria-hidden','true');
setTimeout(function(){if(!popKind){return;}var f=kind!=='days'&&$('pop').querySelector('input')||$('popClose');if(f){try{f.focus();}catch(x){}}},30);
}
var TOP={mat:1,memo:1,flow:1,targets:1,days:1};
(function(){
[$('pop'),$('menu'),$('dates')].forEach(function(p){var box=p.querySelector('.menuIn'),st=null,tm=0;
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
if(e.type==='pointerup'&&y + v*160>h*0.4){box.classList.remove('glide');if(p.id==='menu'){closeMenu();}else if(p.id==='dates'){$('datesClose').onclick();}else if(popKind){popLeave();}}
else{put(0);tm=setTimeout(function(){box.classList.remove('glide');},380);}
};
p.addEventListener('pointerup',end);p.addEventListener('pointercancel',end);
});
})();
function popClose(quiet){
if(!popKind){return;}
popKind='';popVia='';guardLater();shut('pop',function(){$('popBody').textContent='';$('popBtns').textContent='';},quiet);
if(popUnder&&!lockMode){popUnder.removeAttribute('aria-hidden');}popUnder=null;
var to=popBack;popBack=null;
if(!quiet&&to&&to.focus&&to.isConnected!==false&&to.offsetParent!==null){try{to.focus();}catch(x){}}
}
function popLeave(){if(popKind){leftKeep(popKey,$('popBody'));}popClose();}
function popBackTo(){var v=popVia;popLeave();viaBack(v);}
$('popClose').onclick=popLeave;$('popUp').onclick=popBackTo;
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
mode='home';stage='home';lastSave=null;cur=null;steps=[];at=0;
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
function goInput(name){
if(!D||busy||stale){return;}
var pk=nextPick();if(pk<0){say('시트에 다음 날짜 줄이 없어요','warn');return;}
ledAt=typeof name==='string'?name:'';say('');openDate(pk,null);
}
function goHome(){
if(!D||stale||busy||!canHome()){return;}
if(mode==='edit'&&edited&&DRAFT.can()){DRAFT.flush();}
else if(mode==='edit'&&edited&&!homeArmed){homeArmed=true;say('적은 값이 지워져요. 한 번 더 누르면 나가요','warn');return;}
say('');showHome();swapIn('B');
var ae=document.activeElement;if(!ae||ae===document.body||ae.isConnected===false){var f=$('homeGo');if(f&&!f.disabled){try{f.focus();}catch(x){}}}
}
$('homeBtn').onclick=function(){if(!busy&&!stale&&mode!=='home'){goPrev();}};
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
function editFromChart(oi){
if(busy||!D||!D.options[oi]){return;}
var same=cur&&D.options[oi]===cur&&mode==='edit';
closeCharts();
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
var r0=null;
var paint=function(){
var r=r0=ys.length?yearSum(y):null;body.textContent='';$('popT').textContent=r?y + '년':'돌아보기';
if(!r){body.appendChild(el('p','popP','기록이 더 필요해요'));return;}
if(ys.length>1){
var sm=ys.slice(-4).map(yearSum),top=Math.max.apply(null,sm.map(function(q){return Math.abs(q.chg);}))||1,g=el('div','yrB'); g.setAttribute('role','group');g.setAttribute('aria-label','해 고르기');
sm.forEach(function(s){var q=s.y,b=el('button','',''),h=el('i',s.chg<0?'m':'');b.type='button';b.appendChild(el('span','v',vSH(s.chg)));h.style.height=hid()?'8px':Math.max(4,Math.round(Math.abs(s.chg)/ top*64))+ 'px';b.appendChild(h);b.appendChild(el('span','y',String(q)));b.setAttribute('aria-pressed',q===y?'true':'false');b.onclick=function(){if(q===y){return;}y=q;buzz(6);paint();body.querySelector('[aria-pressed="true"]').focus();};g.appendChild(b);});
body.appendChild(g);
}
body.appendChild(el('p','yrV ' + cls(r.chg),r.chg===0?'±0':vS(r.chg)));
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
btns.appendChild(popBtn('통계 보기','save',function(){popClose(true);openCharts('',r0?r0.from:'',r0?r0.to:'');}));
});
};
if(trend){go();return;}
var v=VIA;getTrend().then(function(){VIA=v;go();VIA='';});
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
buzz(12);popClose();draw();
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
else if(QTY.get()&&(!s.touched||s.auto)&&(!cur.recorded||QTY.won()===s.v)){s.qty=satTo(QTY.get());}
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
function errWhere(){return chartsOpen?'chart ' +(ST.a?'one':stKind()):popKind?'pop ' + popKind:lockMode?'lock':mgOpen?'manage':(mode||'none')+ ' ' +(stage||'none');}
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
lockThen=null;hideLock();$('rows').textContent='';setTitle('자산 기록',false);retryBtn();say(failText(res),'bad');return;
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
var v22=!!D&&has(D,'paused');$('mDev').classList.toggle('hide',!v22);$('mOutAll').classList.toggle('hide',v22);
['mBk','mDev'].forEach(function(id){$(id).disabled=!D||mode==='load'||stale;});
var bk=D&&D.backup,bad1=!!bk&&!!bk.err;$('mBk').querySelector('.bkV').textContent=v22&&D.paused?'저장 멈춤':bad1?'백업 안 됨':bk&&bk.last?dshort(bk.last):'';$('mBk').classList.toggle('bad',bad1||(v22&&D.paused));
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
$('mGoal').onclick=function(){fromMenu(openGoal,'main');};$('mDays').onclick=function(){fromMenu(openDays,'main');};
var VIA='',popVia='',goalVia='',mgVia='';
function fromMenu(fn,page){closeMenu();VIA=page;fn();VIA='';}
function viaTake(){var v=VIA;VIA='';return v;}
function viaBack(v){if(v&&D&&!lockMode){openMenu();if(v==='set'){menuPage('set');}}}
function openMenu(){
VIA='';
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
D=null;DRAFT.lock();FLOW.lock();QTY.lock();cur=null;mode='load';edited=false;trend=null;trendWait=null;trendBase=null;pendingPts=[];
steps=[];stage='';typing=false;lastSave=null;busy=false;
closeCharts();closeMg(false);closeDates();popClose(true);staleOn(false);wantAt='';stBlank('');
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
$('mAssets').onclick=function(){fromMenu(openMg,'main');};
$('mOrder').onclick=function(){fromMenu(openOrder,'main');};
$('mYear').onclick=function(){fromMenu(openYear,'main');};
$('mMemos').onclick=function(){fromMenu(openMemos,'main');};
$('mHist').onclick=function(){fromMenu(openHist,'main');};
$('mBk').onclick=function(){fromMenu(openKeep,'set');};
$('mDev').onclick=function(){fromMenu(openDevices,'set');};
prefSet('asset.skip',null);
function openMemos(){
if(!D){return;}
var ds=D.memos&&typeof D.memos==='object'?Object.keys(D.memos).filter(function(d){return YMD.test(d)&&memoOf(d);}).sort().reverse():[];
popOpen('memos','메모',function(body){
if(!ds.length){body.appendChild(el('p','popP','메모 없음'));return;}
var L=el('div','whL'),rl=recList().map(function(o){return o.date;});
ds.forEach(function(d){
var ok=rl.indexOf(d)>=0,b=el('button','mi memI','');b.type='button';b.disabled=!ok;
b.appendChild(el('span','memD',dlong(d)));b.appendChild(el('span','memT',memoOf(d)));
var k=trend?trend.dates.indexOf(d):-1,p=k>=0?prevFix(trend,k):-1,c=p>=0&&trend.net[k]!==null?trend.net[k]- trend.net[p]:0;if(c){b.appendChild(el('span','memC ' + cls(c),vSH(c)));}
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
L.textContent='';var a=myDays(),row=function(n,d){var r=el('div','dayR'),t=el('span','memT',''),q=daysBetween(D.today,d);t.appendChild(el('b','',n));t.appendChild(el('span','memD',dlong(d)));r.appendChild(t);r.appendChild(el('span','dN' +(q<0?' off':''),q===0?'오늘':q<0?'지남':q.toLocaleString('ko-KR')+ '일 뒤'));r.dataset.d=d;return r;};
a.forEach(function(x,j){var r=row(x.n,x.d),del=popBtn('','mgB dx',function(){a.splice(j,1);prefSet('asset.days',a.length?JSON.stringify(a):null);PREFS.mark('days');buzz(6);paint();popSay('');if(chartsOpen){draw();}});del.setAttribute('aria-label',x.n + ' 지우기');r.appendChild(del);L.appendChild(r);});
D.assets.forEach(function(x){if(active(x,D.today)&&YMD.test(x.end||'')){L.appendChild(row(nmOf(x.name).replace(/\([^)]*\)$/,'')+ ' 만기',x.end));}});
[].slice.call(L.children).sort(function(x,y){return x.dataset.d<y.dataset.d?-1:1;}).forEach(function(r){L.appendChild(r);});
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
mgOpen=true;mgVia=viaTake();mgView='list';mgEndFor='';mgCancelArmed=false;mgBusy=false;mgForm=null;
mgSay('');mgToast('');
unshut('mg');$('app').setAttribute('aria-hidden','true');
guardLater();
mgRender(false);
$('mgClose').focus();
}
function mgOut(){var v=mgVia;closeMg();viaBack(v);}
function closeMg(){
if(!mgOpen){return;}mgVia='';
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
var led=wasReview&&!me&&!cur.recorded&&!cur.old,pad=!!LED;if(led){ledAt=LED&&steps[LED.j]?steps[LED.j].a.name:'';}
wantDate=cur.date;wantReview=wasReview&&!led;init(data,carry||(me?{}:null));
if(me&&mode==='edit'&&cur){edited=true;if(mk!==null){cur.memoNew=mk;if(stage==='review'){showReview();}}}
if(led&&!pad&&LED){ledShut();}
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
$('mgT').textContent=mgView==='add'?'자산 더하기':mgView==='edit'?'자산 고치기':mgView==='check'?'이렇게 더할까요?':'자산';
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
var list=M.list.slice().sort(function(x,y){return x.slot - y.slot;}),lr=liveDay()||recList().pop(),am=Object.create(null);if(lr){D.assets.forEach(function(a,i){am[a.name]=num(lr.vals[i]);});}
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
li.appendChild(txt);if(!isNew&&!ended&&am[a.name]){li.appendChild(el('span','mgV',vF(am[a.name])));}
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
body.appendChild(mgBtn(a.end?dlong(a.end)+ '까지 기록':'이 자산 빼기','ghost wide danger',function(){mgEndFor=a.name;mgSay('');mgRender(false);$('mgEndD').focus();},!mgM().on));
var row=el('div','one');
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
var row=el('div','one');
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
$('mgClose').onclick=function(){if(mgBusy){return;}if(mgView==='list'){mgOut();}else if(mgEndFor&&mgView==='edit'){mgEndFor='';mgSay('');mgRender(true);}else{mgBack();}};
document.addEventListener('keydown',function(e){if(mgOpen&&!lockMode&&e.key==='Escape'){if(mgView!=='list'){mgBack();}else{mgOut();}}});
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
if(chartsOpen){if(!ST.go){draw();}hideStale=mode!=='edit';}
if(mode==='edit'&&stage==='review'&&!busy&&cur&&!cur.recorded){ledPrice();return;}
if(mode!=='home'||stale||!atRest()||homeK<recList().length - 1){return;}
var find=function(){var i=$('rows').querySelector('.dn .rowB .ai-btc');return i?i.closest('.rowB').querySelector('.va'):null;};
var a=find(),was=a?a.textContent:'';quietHome(-1);var b=find();if(b&&was&&was!==b.textContent){var to=b.textContent;b.textContent=was;rollText(b,to,520);}
});
}
document.addEventListener('visibilitychange',function(){if(!document.hidden&&mode==='home'){livePull();}});
var futWon=null,futPct=0,futMs=86400000,futNet=false;
function futLast(){var k=-1;if(trend){trend.net.forEach(function(v,i){if(v!==null&&trend.total[i]!==null){k=i;}});}return k;}
function futTot(){return balTot&&!futNet;}
function goalT(){return futTot()?null:goalNow();}
var planTry;
function futPl(){return planTry===undefined?planNow():planTry;}
function futStart(){
var k=futLast(),o=liveDay(),l=o||recList().pop(),tot=futTot(),net=tot?trend.total[k]:trend.net[k],b=0,d=trend.dates[k],r=o&&recSum(o.vals,o.date);
if(o){net=tot?r.tot:r.net;d=o.date;}
if(l){D.assets.forEach(function(a,i){var v=num(l.vals[i]);if(isBtc(a)&&v!==null){b +=tot?v:selfPart(a,v,d);}});}
return{d:d,t:ms(d),net:net,btc:b,live:!!o};
}
function futPlan(open){
var pl=futPl();if(pl!==null){return open?[{m:pl,end:null}]:[];}
return D.assets.filter(function(a){return!isDebt(a)&&active(a,D.today)&&monAt(a,D.today)>0&&(YMD.test(a.end||'')?!open:open);}).map(function(a){return{m:monAt(a,D.today)*(futTot()?1:shareAt(a,D.today)),end:open?null:ms(a.end)};});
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
var gl=want||goalT();if(gl===null){return null;}if(S.net>=gl){return S.t;}
var p=S.t,v=S.net;for(var n=1;n<=360;n++){var t=nth1(S.t,n),q=futVal(S,t,base).net;if(q>=gl){return p +(t - p)*(gl - v)/(q - v||1);}p=t;v=q;}return null;
}
function futEnd(S){
var a=futGoal(S),b=futGoal(S,true);if(goalT()===null){return 60;}
return Math.max(36,Math.min(120,Math.ceil(((a===null||b===null?S.t + 120*MON*futMs:Math.max(a,b))- S.t)/ futMs / MON)+ 12));
}
function futEvs(a,b){
var o=myDays().map(function(x){return{t:ms(x.d),n:x.n};});
D.assets.forEach(function(q){if(q.end&&YMD.test(q.end)){o.push({t:ms(q.end),n:nmOf(q.name).replace(/ \(종료\)$/,'').replace(/\([^)]*\)$/,'')+ ' 만기'});}});
return o.filter(function(e){return e.t>a&&e.t<=b;}).sort(function(x,y){return x.t - y.t;}).slice(0,6);
}
function tlData(){
var S=futStart(),T={dates:trend.dates.slice(),t:trend.t.slice(),net:(futTot()?trend.total:trend.net).slice(),total:trend.total.slice(),est:trend.est.slice(),lo:{},hi:{},nm:{},S:S,n0:trend.dates.length};
var ts=S.live?[S.t]:[],n=futEnd(S),evs=futEvs(S.t,nth1(S.t,n));T.evs=evs;
for(var q=1;q<=n;q++){ts.push(nth1(S.t,q));}evs.forEach(function(e){if(ts.indexOf(e.t)<0){ts.push(e.t);}});ts.sort(function(a,b){return a - b;});
T.rec=[];T.ah=[];T.net.forEach(function(v,i){if(v!==null&&T.total[i]!==null){T.rec.push(i);}});
ts.forEach(function(t){
var i=T.dates.length,z=futVal(S,t),nm=evs.filter(function(e){return e.t===t;}).map(function(e){return e.n;}).join(' · ');
T.dates.push(new Date(t).toISOString().slice(0,10));T.t.push(t);T.net.push(z.net);T.total.push(z.net);T.est.push(true);T.lo[i]=z.lo;T.hi[i]=z.hi;T.nm[i]=nm;T.ah.push(i);
});
var cv=function(p){return{p:p,g:p.length>1?tangents(p):null};},last=T.rec[T.rec.length - 1];
T.idx=T.rec.concat(T.ah);T.last=last;T.t0=T.t[T.rec[0]];T.t1=T.t[T.idx[T.idx.length - 1]];
T.cA=cv(T.rec.map(function(k){return[T.t[k],T.net[k]];}));
T.cB=cv([last].concat(T.ah).map(function(k){return[T.t[k],T.net[k]];}));T.hit=futGoal(S);T.hit0=futGoal(S,true);T.gl=goalT();T.v=T.net;
return T;
}
function curveAt(c,t){
var p=c.p,n=p.length;if(n<2||t<=p[0][0]){return p[0][1];}if(t>=p[n - 1][0]){return p[n - 1][1];}
var i=0;while(p[i + 1][0]<t){i++;}var h=c.g.dx[i],m=(t - p[i][0])/ h,m2=m*m,m3=m2*m;
return(2*m3 - 3*m2 + 1)*p[i][1]+(m3 - 2*m2 + m)*h*c.g.t[i]+(3*m2 - 2*m3)*p[i + 1][1]+(m3 - m2)*h*c.g.t[i + 1];
}
function tlY(T,t){return curveAt(t<=T.t[T.last]?T.cA:T.cB,t);}
function tlNear(T,t){return T.idx.reduce(function(b,k){return Math.abs(T.t[k]- t)<Math.abs(T.t[b]- t)?k:b;},T.idx[0]);}
function futReset(){futWon=null;futPct=0;}
function futYm(t){var d=new Date(t);return(d.getUTCFullYear()%100)+ '년 ' +(d.getUTCMonth()+ 1)+ '월';}
function futCtl(box){
var row=function(id,name,lo,hi,st,set){
var r=el('label','futR'),a=el('span','futK',name),i=document.createElement('input'),v=el('b','futV','');i.type='range';i.id=id;i.min=lo;i.max=hi;i.step=st;v.id=id + 'V';
i.addEventListener('input',function(){set(Number(i.value));futFill();draw('fut');});i.addEventListener('change',function(){ST.hold=0;draw('fut');});
r.appendChild(a);r.appendChild(i);r.appendChild(v);box.appendChild(r);return i;
};
row('futM','매달',0,Math.max(200,Math.ceil(futMon0()/ 1e4 / 50)*100),5,function(x){var b=Math.round(futMon0()/ 1e4);futWon=Math.abs(x - b)<5?null:x*1e4;if(futWon===null){buzz(4);}});
if(futStart().btc>0){row('futB','비트코인',-80,200,5,function(x){var was=futPct;futPct=Math.abs(x)<8?0:x / 100;if(was&&!futPct){buzz(4);}});$('futB').value=futPct*100;}
$('futM').value=futMon()/ 1e4;futFill();
}
function futFill(){
var m=futMon(),p=Math.round(futPct*100),a=$('futMV'),b=$('futBV')||el('b'),at=function(v,i){return((v - i.min)/(i.max - i.min)*100).toFixed(1)+ '%';};
a.textContent=hid()?DASH_S:vH(m);b.textContent=p===0?'0%':(p>0?'+':'−')+ Math.abs(p)+ '%';
$('futM').setAttribute('aria-valuetext',a.textContent);if($('futB')){$('futB').setAttribute('aria-valuetext',p===0?'지금 그대로':'1년에 걸쳐 ' + b.textContent);}
[['futM',m / 1e4,futMon0()/ 1e4],['futB',p,0]].forEach(function(z){var i=$(z[0]);if(!i){return;}i.style.setProperty('--v',at(Math.max(z[1],z[0]==='futB'?0:-1),i));if(z[0]==='futB'){i.style.setProperty('--va',at(Math.min(z[1],0),i));}i.style.setProperty('--zf',String((z[2]- i.min)/(i.max - i.min)));});
}
var coins=null;
function coinStage(p,W,H,T,i){
var most=0;T.dates.forEach(function(_,k){most=Math.max(most,T.cats.reduce(function(s,c){return s +(c.values[k]>0?c.values[k]:0);},0));});
var tot=T.cats.reduce(function(s,c){return s +(c.values[i]>0?c.values[i]:0);},0),names=(T.src||[]).map(function(j){return allA()[j];}),keepOld=coins&&coins.box.isConnected&&coins.W===W&&coins.H===H,again=!keepOld&&coins&&coins.box.isConnected;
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
b.to=q.r;b.el.querySelector('.coinP').textContent=q.pc + '%';b.el.setAttribute('aria-label',q.id + ' ' + vF(q.v)+ vU()+ ', ' + q.pc + '%. 누르면 이 자산');
});wake(now);
}};
}
function coinOpen(a){if(!a){return;}stGo(a.name);}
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
function oneFlat(T){var s={},n=0;T.v.forEach(function(v){if(v!==null){n++;s[v]=1;}});return n<3||Object.keys(s).length<3;}
function menuVals(){
var put=function(id,t){var n=$(id).querySelector('.miV');if(n){n.textContent=t||'';}},ok=!!D&&mode!=='load',gl=ok?goalNow():null;
var m=ok&&D.memos&&typeof D.memos==='object'?Object.keys(D.memos).filter(function(x){return YMD.test(x)&&memoOf(x);}).length:0,a=ok?D.assets.filter(function(x){return active(x,D.today);}).length:0;
var lr=ok&&gl?liveDay()||recList().pop():null,nn=lr?recSum(lr.vals,lr.date).net:null;
put('mGoal',!ok?'':gl===null?'정하기':(nn>0&&!hid()?(nn>=gl?'이뤘어요':Math.floor(nn / gl*100)+ '%')+ ' · ':'')+ vH(gl));put('mAssets',a?a + '개':'');put('mMemos',m?m + '개':'');put('mDays',ok?nearDay():'');
var yl=ok&&trend&&menuOpen?yearList():[],ys=yl.length?yearSum(yl[yl.length - 1]):null;put('mYear',ys?ys.y + '년 ' + vSH(ys.chg):'');
}
function nearDay(){
var L=myDays().concat(D.assets.filter(function(x){return active(x,D.today)&&x.end&&YMD.test(x.end);}).map(function(x){return{n:nmOf(x.name).replace(/\([^)]*\)$/,''),d:x.end};})).filter(function(x){return x.d>=D.today;}).sort(function(x,y){return x.d<y.d?-1:1;}),n=L.length?daysBetween(D.today,L[0].d):0;
return!L.length?'':L[0].n + ' ' +(n===0?'오늘':n + '일 뒤');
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
var HA=null,HA_X=0.62,HA_B=28,HA_BD=68,HA_L=64,HA_R=24,haBand=null,haPre='1',haOwn=null,haFold=null,haSv=null,haBack=null,haR=(function(){var r=pref('asset.hR','1');return /^(1|3|all)$/.test(r)?r:'1';})();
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
var av=tot - 12 - ex,R=Math.max(40,Math.min(60,Math.floor((av - 28)*0.6 / 5))),ch=Math.max(96,av - Math.max(R*5,Math.ceil(n / 2)*HA_ROW)- 1);haFold={bd:ch>=210?HA_BD:0,cols:haFold?haFold.cols:0,n:n,tot:tot,L:Math.max(120,Math.min(Math.max(R*5,Math.ceil(n / 2)*HA_ROW),av - ch)),ch:ch,A:av};sp.style.setProperty('--ch',ch + 'px');$('hBd').hidden=!haFold.bd;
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
ntPaint();var h=$('hTop');h.hidden=false;if(!trend||futLast()<0){HA=null;haWipe();plHome();$('hNv').textContent=hF(sumBy(o.vals,o.date));$('hWhy').hidden=$('hPer').hidden=$('hNow').hidden=$('hFold').hidden=true;FD.p=1;FD.go=null;fdPaint();haFit();return;}
$('hWhy').hidden=$('hPer').hidden=$('hFold').hidden=false;haBars();fdLook();haFit();requestAnimationFrame(haRefit);
futReset();var T=tlData(),A=haEnd(T),old=HA,k=-1;T.ah=A;T.idx=T.rec.concat(A);T.t1=T.t[T.idx[T.idx.length - 1]];if(T.gl!==null&&T.hit!==null&&T.hit>T.t1){T.far=T.hit;T.hit=null;}
T.idx.forEach(function(i){if(T.dates[i]===o.date){k=i;}});if(k<0){k=T.last;}
HA={T:T,m:old?old.m:T.t[k],k:k,go:null,v:0,raf:old?old.raf:0,g:old?old.g:null,lo:old?old.lo:undefined,hi:old?old.hi:undefined,f:old?old.f:haR==='all'?1:0,zm:null,aim:old?old.aim:-1,va:old?old.va:T.t0,ez:old?old.ez:false};HA.pm=old&&old.pm?old.pm:haPm(haR);if(!old||!old.zm){if(!HA.ez){HA.pm=haPm(haR);HA.f=haR==='all'||haR==='own'?1:0;HA.va=haA0(haR);}}haDraw();
if(old&&old.m!==T.t[k]&&!HA.g){haGo(k,0);}else{HA.m=HA.g?HA.m:T.t[k];haPaint(true);}fdPaint();plHome();haHint();
}
function haW(){return Math.max(240,$('hSp').clientWidth);}
function haA0(r){return r==='own'&&haOwn?haOwn[0]:HA.T.t0;}
function haLim(){var T=HA.T;return haR==='own'&&haOwn?[Math.max(T.t0,haOwn[0]),Math.min(T.t1,haOwn[1])]:[T.t0,T.t1];}
function haIn(k){var l=haLim(),t=HA.T.t[k];return t>=l[0]- futMs&&t<=l[1]+ futMs;}
function haView(){ var h=HA,mx=haMx();return[h.m -(mx - HA_L*h.f)/ h.px,h.m +(h.W - mx - HA_R*h.f)/ h.px];}
function haSet(a,b,end){
if(!HA){return;}var T=HA.T;if(haR!=='own'){if(haR!=='all'||!haBack){haPre=haR==='all'?'1':haR;}haR='own';haBack=null;if(HA.f===0){HA.va=a;}HA.zm=null;}haOwn=[a,b];HA.go=null;HA.m=Math.max(a,Math.min(b,HA.m));HA.ez=true;haRPaint();
if(end&&a<=T.t0 + 15*futMs&&b>=T.t1 - 15*futMs){haRange('all');haGo(haStop(T,HA.m),0);return;}if(end){buzz(6);haGo(haStop(T,HA.m),0);}else{haKick();}
}
function haPm(r){var T=HA.T,W=haW(),all=(W - HA_L - HA_R)/ Math.max(6,(T.t1 - T.t0)/ futMs / MON);if(r==='own'&&haOwn){return(W - HA_L - HA_R)/ Math.max(1,(haOwn[1]- haOwn[0])/ futMs / MON);}return r==='all'||r==='own'?all:Math.max(all,W*HA_X /(r==='3'?37:13));}
function haRange(r,keep){
haR=r;if(!keep){haBack=null;if(r!=='own'){prefSet('asset.hR',r);}}haRPaint();if(!HA){return;}HA.ez=false;buzz(6);var a=HA.pm,f=HA.f,b=haPm(r),g=r==='all'||r==='own'?1:0,va=haA0(r);if(f===0){HA.va=va;}if(calm()||document.hidden){HA.pm=b;HA.f=g;HA.va=va;haDraw();haPaint(true);return;}HA.zm={a:a,b:b,f:f,g:g,t:0,va:HA.va,vb:va};haKick();
}
function haRPaint(){var b=$('hPer'),t={1:'1년',3:'3년',all:'전체'}[haR]||(haOwn?spanSay(haOwn[0],haOwn[1]):'');b.lastChild.textContent=t;b.dataset.span=haR;b.setAttribute('aria-label','보는 기간 ' + t + '. 누르면 다음 기간');$('hSp').setAttribute('aria-label','날짜 손잡이. 옆으로 끌면 지난 기록과 앞날');}
function haDraw(){
var p=$('hSv'),T=HA.T,W=haW(),H=haFold?haFold.ch - haFold.bd:160,base=H - HA_B,px=HA.pm /(MON*futMs),x=function(t){return(t - T.t0)*px;},ux=function(t){return(t - T.t0)/(MON*futMs)*100;};p.textContent='';
var s=sv('svg',{viewBox:'0 0 ' + W + ' ' + H,width:W,height:H,'aria-hidden':'true'},p),df=sv('defs',{},s),G=function(id,x2,y2,st,c){var g=sv('linearGradient',{id:id,x1:0,y1:0,x2:x2,y2:y2},df);st.forEach(function(q){sv('stop',{offset:q[0],'class':c,'stop-opacity':q[1]},g);});return 'url(#' + id + ')';};
var clip=function(id){return sv('rect',{x:0,y:0,width:W,height:H},sv('clipPath',{id:id},df));};HA.cl=clip('haCL');HA.cr=clip('haCR');HA.sz=[sv('rect',{x:0,y:0,width:W,height:base},sv('clipPath',{id:'haCB'},df))];
var fade=G('haM1',0,1,[[0,1],[0.35,0.8],[1,0]],'haWh');HA.sz.push(sv('rect',{x:0,y:0,width:W,height:base,fill:fade},sv('mask',{id:'haMk',maskUnits:'userSpaceOnUse',x:0,y:0,width:W,height:base},df)));
var P=function(a,f){return a.map(function(k){return[ux(T.t[k]),f(k)/ 1e4];});},net=function(k){return T.net[k];},recs=T.S.live?T.rec.concat(T.ah[0]):T.rec,pn=P(recs,net),e=pn[pn.length - 1],fu=[e].concat(P(T.ah,net)),up=[e].concat(P(T.ah,function(k){return T.hi[k];})),dn=P(T.ah,function(k){return T.lo[k];}).reverse();
var mv=HA.mv=[],grp=function(par,at){var g=sv('g',at||{},par);mv.push(g);return g;},line=function(g,d,c){return sv('path',{d:d,'class':c,'vector-effect':'non-scaling-stroke'},g);},area=function(q){return smooth(q)+ 'L' + q[q.length - 1][0]+ ',0L' + q[0][0]+ ',0Z';};
var pap=function(){var g=sv('g',{'class':'haP'},s);HA.px0.push(g);return g;};HA.px0=[];var txt=function(q,tx,ax,ay,an,c){var n=sv('text',{x:ax.toFixed(1),y:ay.toFixed(1),'text-anchor':an,'class':c},q);n.textContent=tx;return n;};
HA.yg=sv('g',{},s);HA.yt=[];
var ru=HA.ru=sv('g',{'class':'haP'},s),body=sv('g',{'clip-path':'url(#haCB)'},s),L=sv('g',{'clip-path':'url(#haCL)'},body),R=sv('g',{'clip-path':'url(#haCR)','class':'haDim'},body),bnd=grp(body);body.insertBefore(bnd,L);
if(T.ah.length){sv('path',{d:'M' + up.concat(dn).map(function(q){return q[0].toFixed(1)+ ',' + q[1].toFixed(1);}).join('L')+ 'Z','class':'haB'},bnd);}
[L,R].forEach(function(q,i){
var m=sv('g',{mask:'url(#haMk)'},q),ga=grp(m),gl=grp(q);
sv('path',{d:area(pn),'class':'haA'},ga);if(!i){line(gl,smooth(pn),'haL glow');}line(gl,smooth(pn),'haL');line(gl,smooth(fu),'haL est');
});
var st=[1,3,6,12,24,60].filter(function(n){return n*HA.pm>=52;})[0]||120,a=new Date(T.t0),n=a.getUTCFullYear()*12 + a.getUTCMonth()+(a.getUTCDate()>1?1:0),z=new Date(T.t1),end=z.getUTCFullYear()*12 + z.getUTCMonth();
HA.yl=sv('g',{'class':'haP'},sv('g',{'clip-path':'url(#haCB)'},s));HA.px0.push(HA.yl);HA.tk=[];for(;n<=end;n++){var tx0=x(Date.UTC(Math.floor(n / 12),n%12,1));if(n%st===0){HA.tk.push({x:tx0,n:txt(ru,n%12?n%12 + 1 + '월':Math.floor(n / 12)%100 + '년',tx0,H - 3,'middle','tick' +(n%12?'':' yr'))});if(n%12===0){sv('line',{x1:tx0.toFixed(1),x2:tx0.toFixed(1),y1:16,y2:base,'class':'haY'},HA.yl);}}}
HA.gl=T.gl===null?null:sv('line',{x1:HA_L,x2:W,y1:0,y2:0,'class':'haG'},s);var g=pap();HA.rd=HA.pm<11?[]:T.rec.map(function(k){return{x:x(T.t[k]),v:T.net[k],n:sv('circle',{r:2.5,'class':'haR'},g)};});haEvs(g,T,x,base,txt);HA.now=sv('g',{'class':'haO'},g);sv('circle',{r:4},HA.now);
HA.hx=null;if(T.gl!==null&&T.hit!==null&&T.hit>T.S.t){HA.hx=x(T.hit);HA.hg=sv('g',{},g);sv('circle',{r:9,'class':'haH2'},HA.hg);sv('circle',{r:4.5,'class':'haH'},HA.hg);}
var eg=G('haF',1,0,[[0,0],[0.92,0],[1,1]],'haS'),el0=G('haFl',1,0,[[0,1],[0.62,1],[1,0]],'haS');HA.ed=sv('rect',{x:0,y:0,width:W,height:base,fill:eg},s);HA.eS=sv('rect',{x:0,y:0,width:0,height:base,'class':'haPp'},s);HA.eL=sv('rect',{x:0,y:0,width:HA_L + 28,height:base,fill:el0},s); HA.gt=T.gl===null?null:txt(s,'목표 ' + vH(T.gl),W - 16,0,'end','haT halo');var yq=HA.yq=sv('g',{},s);for(var yi=0;yi<6;yi++){HA.yt.push({l:sv('line',{x1:0,x2:W,y1:0,y2:0,'class':'haY'},HA.yg),t:txt(yq,'',16,0,'start','haT halo')});}
var mk=HA.mk=sv('g',{},s),mg=G('haM2',0,1,[[0,0],[0.4,0.5],[1,0.5]],'haK2');HA.ml=sv('rect',{x:-0.75,y:4,width:1.5,height:base - 4,fill:mg},mk);HA.dg=sv('g',{'class':'haD'},mk);sv('circle',{r:14,'class':'haD2'},HA.dg);sv('circle',{r:7},HA.dg);
var h=HA.kh=sv('g',{'class':'haK'},mk);sv('rect',{x:-20,y:-11,width:40,height:22,rx:11},h);HA.ar=[sv('path',{d:'M-7,-4l-4,4l4,4'},h),sv('path',{d:'M7,-4l4,4l-4,4'},h)];
HA.tx=txt(s,'',0,0,'middle','haV halo');HA.x=x;HA.W=W;HA.base=base;HA.px=px;HA.H=H;HA.sv=s;if(HA.hi===undefined){var q=haDom();HA.lo=q.lo;HA.hi=q.hi;}
}
function haDom(){
var h=HA,T=h.T,m=Math.max(T.t0,Math.min(T.t1,h.m)),mx=haMx(),a=Math.min(T.t1,Math.max(T.t0,m - mx / h.px)),b=Math.max(T.t0,Math.min(T.t1,m +(h.W - mx)/ h.px)),hi=Math.max(tlY(T,a),tlY(T,b)),lo=Math.min(tlY(T,a),tlY(T,b));T.idx.forEach(function(k){if(T.t[k]>=a&&T.t[k]<=b){hi=Math.max(hi,T.net[k]);lo=Math.min(lo,T.net[k]);}});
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
var lm=haLim();t=Math.max(lm[0],Math.min(lm[1],t));var k=tlNear(T,t),b=k;if(haR==='own'&&!haIn(k)){var ok=T.idx.filter(haIn);if(ok.length){k=b=ok.reduce(function(x,j){return Math.abs(T.t[j]- t)<Math.abs(T.t[x]- t)?j:x;},ok[0]);}}if(T.nm[k]||k<T.n0){return k;}T.ah.forEach(function(j){if(T.nm[j]&&haIn(j)&&Math.abs(T.t[j]- T.t[k])*HA.px<5&&(b===k||Math.abs(T.t[j]- t)<Math.abs(T.t[b]- t))){b=j;}});return b;
}
function haMx(){var h=HA;return(1 - h.f)*h.W*HA_X + h.f*(HA_L +(h.m - h.va)*h.px);}
function haGeo(rest){
var h=HA,T=h.T,mx=haMx(),off=mx - h.x(h.m),cv=tlY(T,Math.max(T.t0,Math.min(T.t1,h.m)));if(rest||calm()){var q=haDom();h.lo=q.lo;h.hi=q.hi;}
h.q=Math.max(0,1 - FD.p);var b=h.base*h.q,on=function(a,z){return Math.max(0,Math.min(1,(h.q - a)/(z - a))).toFixed(3);};
h.sz.forEach(function(r){r.setAttribute('height',b.toFixed(1));});h.ed.setAttribute('height',b.toFixed(1));[h.eL,h.eS].forEach(function(n){n.setAttribute('height',b.toFixed(1));});h.eS.setAttribute('width',((HA_L - 5)*h.f).toFixed(1));h.eL.setAttribute('width',(HA_L - 2 + 30*(1 - h.f)).toFixed(1));h.ml.setAttribute('height',Math.max(0,b - 4).toFixed(1));h.kh.setAttribute('transform','translate(0 ' + b.toFixed(1)+ ')');h.kh.setAttribute('opacity',on(0.4,0.75));h.sv.setAttribute('opacity',on(0.02,0.4));
h.ru.setAttribute('transform','translate(' + off.toFixed(2)+ ' ' +((h.H - 3)*(h.q - 1)).toFixed(1)+ ')');[h.ru,h.gt,h.tx].forEach(function(n){if(n){n.setAttribute('opacity',on(0.55,0.9));}});
var dy=haYv(cv),my=-(h.base - 40)/(h.hi - h.lo)*1e4*h.q,mt='matrix(' + h.pm / 100 + ' 0 0 ' + my + ' ' + off.toFixed(2)+ ' ' + haYv(0).toFixed(2)+ ')',est=h.m>T.S.t + 1;h.mv.forEach(function(g){g.setAttribute('transform',mt);});h.px0.forEach(function(g){g.setAttribute('transform','translate(' + off.toFixed(2)+ ' 0)');});
haAxis(on);(h.tk||[]).forEach(function(q){var z=q.x + off;q.n.setAttribute('visibility',z<HA_L - 8||z>h.W - 14?'hidden':'inherit');});(h.rd||[]).forEach(function(r){r.n.setAttribute('cx',r.x.toFixed(1));r.n.setAttribute('cy',haYv(r.v).toFixed(1));});
if(haBand){var bx=$('hBd');bx.style.setProperty('transform','translateY(' +((h.H + HA_BD)*(h.q - 1)).toFixed(1)+ 'px)');bx.style.setProperty('opacity',on(0.7,1));if(haFold&&haFold.bd&&h.q>0.5){haBand.paint();haCap();}}
h.cl.setAttribute('width',Math.max(0,mx).toFixed(2));h.cr.setAttribute('x',mx.toFixed(2));h.cr.setAttribute('width',Math.max(0,h.W - mx).toFixed(2));h.mk.setAttribute('transform','translate(' + mx.toFixed(2)+ ' 0)');h.dg.setAttribute('transform','translate(0 ' + dy.toFixed(2)+ ')');h.dg.setAttribute('class','haD' +(est?' est':''));
var gy=h.gl?haYv(T.gl):-99,g1=h.gl?h.q?gy / h.q:99:-99;if(h.gl){h.gl.setAttribute('transform','translate(0 ' + gy.toFixed(2)+ ')');h.gt.setAttribute('y',(gy - 9).toFixed(1));}if(h.hg){h.hg.setAttribute('transform','translate(' + h.hx.toFixed(1)+ ' ' + gy.toFixed(1)+ ')');h.hg.setAttribute('visibility',g1<14?'hidden':'inherit');}
h.ed.setAttribute('opacity',(1 - h.f).toFixed(2));if(h.gt){h.gt.setAttribute('visibility',g1<22||h.hx!==null&&h.hx + off>h.W - 150&&h.hx + off<h.W + 40?'hidden':'visible');}h.now.setAttribute('transform','translate(' + h.x(T.S.t).toFixed(1)+ ' ' + haYv(T.S.net).toFixed(1)+ ')');h.now.setAttribute('visibility',Math.abs(h.x(h.m)- h.x(T.S.t))<30?'hidden':'visible');
h.ar[0].setAttribute('opacity',h.m<=haLim()[0]+ 1?0.3:1);h.ar[1].setAttribute('opacity',h.m>=haLim()[1]- 1?0.3:1);haEvPaint(off,mx);plGeo();return{cv:cv,dy:dy,mx:mx,est:est,gy:gy};
}
function haAxis(on){
var h=HA,l=axList(h.lo,h.hi,Math.max(2,Math.min(4,h.base / 44)));h.yg.setAttribute('opacity',on(0.55,0.9));h.yq.setAttribute('opacity',on(0.55,0.9));h.yl.setAttribute('opacity',on(0.55,0.9));
h.yt.forEach(function(o,i){var v=l[i],y=v===undefined?-99:haYv(v),off=y<14||y>h.base*h.q - 4,t=off?'':axSay(v);o.l.setAttribute('visibility',off?'hidden':'inherit');o.l.setAttribute('transform','translate(0 ' + y.toFixed(1)+ ')');if(o.t.textContent!==t){o.t.textContent=t;}o.t.setAttribute('y',(y + 4).toFixed(1));});
}
function haCap(){
var h=HA,T=h.T,v=haBand&&haR==='own'&&haOwn?haOwn:haView(),a=Math.max(T.t0,v[0]),b=Math.min(T.t1,v[1]),x=tlY(T,a),d=tlY(T,b)- x,est=b>T.S.t + futMs,r=Math.round(d / 1e4)*1e4,p=x>0&&!hid()?Math.round(Math.abs(d)/ x*100):0,C=$('hCap').children,put=function(n,t){if(n.textContent!==t){n.textContent=t;}};
put(C[0],futYm(a));put(C[1].firstChild,(est?'예상 ':'')+(r?vSH(r):'그대로'));put(C[1].lastChild,p&&p<1000?p + '%':'');C[1].className='hCm' +(hid()||!r?'':' ' + cls(r));put(C[2],futYm(b));
}
function haWipe(){$('hSv').textContent='';if(haBand){haBand.wipe();[].forEach.call($('hCap').querySelectorAll('span, b, small'),function(n){if(!n.children.length){n.textContent='';}});}}
function haPaint(rest){
var h=HA,T=h.T,G=haGeo(rest),cv=G.cv,est=G.est,dy=G.dy,gy=G.gy;
var k=h.go!==null&&h.show?h.k:tlNear(T,h.m),last=T.S.live?T.ah[0]:T.last,tx=k!==last&&T.nm[k]||'',w=tw(tx,14)/ 2 + 6,ty=dy - 18;
if(gy>0&&ty - 12<gy&&ty + 3>gy - 20){ty=dy + 32<h.base - 14?dy + 32:ty;}if(ty<12){ty=dy + 32;}h.tx.textContent=tx;h.tx.setAttribute('x',Math.max(w + 2,Math.min(h.W - w - 2,G.mx)).toFixed(1));h.tx.setAttribute('y',ty.toFixed(1));
if(!rest&&h.said!==undefined){var bg=est?vH(cv):vF(Math.round(cv / 1e4)*1e4);if(h.said!==k||h.moved){$('hNv').textContent=bg;}h.moved=true;}
if(!rest&&k===h.k&&h.said===k){return;}if(h.g&&h.said!==undefined&&k!==h.said){buzz(3);}h.k=k;h.said=k;var keep=!rest&&$('hNv').textContent;haSay(k);if(keep){$('hNv').textContent=keep;}
}
function haCell(say,b,c,act){var n=$('hWhy');n.textContent='';n.appendChild(el('b',c||'',b));n.setAttribute('aria-label',say + '. ' + act);}
function homeTag(s,d){var n=$('dday');n.dataset.s=s;n.className='dday';n.textContent=s==='saved'?'저장했어요':s==='est'?'예상':s==='rec'?memoOf(d)||'':'';}
function haAct(d){
var b=$('homeGo');if(!b||(b.__d||'')===d){return;}if(!b.__o){b.__o={t:b.textContent,a:b.getAttribute('aria-label')||b.textContent,r:b.classList.contains('rest'),f:b.onclick,x:b.disabled};}var o=b.__o;b.__d=d;
b.textContent=d?'이 기록 고치기':o.t;b.setAttribute('aria-label',d?dlabel(d)+ ' 기록 고치기':o.a);b.classList.toggle('rest',d?true:o.r);b.disabled=d?false:o.x;b.onclick=d?function(){if(!D||busy||stale){return;}say('');openDate(optIndex(d),null);}:o.f;
}
function haSay(k){
var h=HA,T=h.T,ah=k>=T.n0,now=ah&&T.S.live&&T.t[k]===T.S.t,est=ah&&!now,lastI=T.S.live?T.ah[0]:T.last,net=T.net[k],at=T.rec.indexOf(k),pi=now?T.last:at>0?T.rec[at - 1]:-1,big=est?vH(net):vF(net),S=T.S;
var sd=haSv&&k===at&&haSv.date===T.dates[k];$('title').textContent=dnear(T.dates[k]);homeTag(sd?'saved':now?'now':est?'est':'rec',T.dates[k]);
$('hSp').setAttribute('aria-valuetext',dlong(T.dates[k])+(now?' 오늘':est?' 예상':'')+ ' ' + big);if($('hNv').__roll){stopRoll($('hNv'));}$('hNv').textContent=big;$('hNb').setAttribute('aria-label',(hasShare()?(balTot?'총합 ':'순자산 '):'')+ big + vU()+ ', 누르면 ' +(hasShare()?(balTot?'순자산':'총합'):'통계'));$('app').classList.toggle('haFut',est);$('hNow').hidden=k===lastI;haAct(!ah&&k!==lastI&&optAt(T.dates[k])?T.dates[k]:'');
var q=!ah&&pi>=0&&!balTot?split(T.dates[k],net - T.net[pi]):null,won=haSv&&haSv.date===T.dates[k]&&haSv.won;if(h.aim!==k){h.aim=-1;}
if(won){haCell(won[0]+(won[1]?', ' + won[1]:''),won[0],'','누르면 통계');}
else if(h.aim===k){var left=T.gl - S.net;var pc=S.net>0&&!hid()?Math.floor(S.net / T.gl*100)+ '%':'';haCell('목표 ' + vH(T.gl)+(left>0?'까지 ' + vH(left):'보다 ' + vSH(-left))+(pc?', 지금 ' + pc:''),left>0?vH(left)+ ' 남음':vSH(-left),'','누르면 통계');}
else if(est){haCell('오늘보다 ' + vSH(net - S.net)+ ', 낮으면 ' + vH(T.lo[k])+ ', 높으면 ' + vH(T.hi[k]),hSH(net - S.net),'','누르면 통계');}
else if(pi<0){haCell('첫 기록','첫 기록','','누르면 통계');}
else{var df0=net - T.net[pi];haCell('지난번보다 ' +(df0?vSH(df0):'그대로')+(q?', 넣은 돈 ' +(q.dep?vSH(q.dep):'없음'):''),df0?hSH(df0):'그대로',df0&&!hid()?cls(df0):'','누르면 통계');}
var v=haVals(T,k),pv=now?haVals(T,T.last):ah?homeList().pop().vals:at>0?haVals(T,T.rec[at - 1]):null,pd=now?T.dates[T.last]:ah?homeList().pop().date:at>0?T.dates[T.rec[at - 1]]:'',A=allA();if(!v){return;}
[].forEach.call($('rows').querySelectorAll('.dn .rowB'),function(r){
var i=-1;A.forEach(function(a,j){if(a.name===r.dataset.a){i=j;}});var g=A[i],all=g&&shareAt(g,T.dates[k])===0,n=g?part(g,num(v[i]),T.dates[k],all):null,was=pv&&g?part(g,num(pv[i]),pd,all):null,d=n===null||was===null?0:n - was,a=r.querySelector('.va'),t=n===null?'-':hF(n),x=r.querySelector('.vd');
if(a.__roll){stopRoll(a);}if(!x!==!d||!d){if(x){x.remove();x=null;}FD.m=null;}a.classList.toggle('zero',!n);a.textContent=t;if(d){if(!x){x=el('span','vd');a.parentNode.appendChild(x);FD.m=null;}x.className='vd ' + cls(d);x.textContent=hSH(d);}r.setAttribute('aria-label',r.querySelector('.n').textContent + ' ' +(est&&d?'예상 ':'')+ t +(d?(ah?', 지금보다 ':', 지난번보다 ')+ hSH(d):'')+ '. 누르면 이 자산');
});plSaid();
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
if(h.hx!==null&&Math.abs(X - h.hx)<22){return true;}if(X + off>h.W - 24 - tw(h.gt.textContent,11)&&Y<y + 6&&h.gt.getAttribute('visibility')!=='hidden'){return true;}
var t=Math.max(T.t0,Math.min(T.t1,h.m +(X - h.x(h.m))/ h.px));return Math.abs(Y - y)<14&&Math.abs(Y - haYv(tlY(T,t)))>24;
}
function wroteText(d){ var w=D.wrote&&D.wrote[d];return typeof w==='string'&&YMD.test(w)?' · ' +(w.slice(0,7)===d.slice(0,7)?parts(w).d + '일':dshort(w))+ '에 적음':'';}
function haWhy(){openCharts('','',HA&&HA.k<HA.T.n0?HA.T.dates[HA.k]:'');}
function haGo(k,v){var h=HA;if(haR==='own'&&!haIn(k)){haRange(haPre);}h.k=k;h.show=!v;if(calm()||document.hidden||fdShut()){h.m=h.T.t[k];h.go=null;haRest();return;}h.end=false;h.go=h.T.t[k];h.v=v||0;h.z=v?0.82:1;h.om=6.283 /(0.36 + Math.min(0.34,Math.abs(h.go - h.m)*h.px / 1500));haKick();}
function haKick(){if(HA&&!HA.raf){HA.ts=0;HA.raf=requestAnimationFrame(haStep);}}
function haStep(ts){
var h=HA;if(!h){return;}h.raf=0;if(mode!=='home'){h.go=null;h.zm=null;return;}var d0=Math.min(0.034,h.ts?(ts - h.ts)/ 1000:0.016),dt=d0 / 4;h.ts=ts;
if(h.zm){var z=h.zm;z.t=Math.min(1,z.t + d0 / 0.36);var e=1 - Math.pow(1 - z.t,3);h.pm=z.a*Math.pow(z.b / z.a,e);h.f=z.f +(z.g - z.f)*e;h.va=z.va +(z.vb - z.va)*e;if(z.t>=1){h.zm=null;}haDraw();}
else if(h.ez){var kz=calm()?1:1 - Math.exp(-d0 / 0.05),pt=haPm('own'),a1=haA0('own');h.pm +=(pt - h.pm)*kz;h.f +=(1 - h.f)*kz;h.va +=(a1 - h.va)*kz;if(Math.abs(pt - h.pm)<pt*0.002&&1 - h.f<0.002&&Math.abs(a1 - h.va)*h.px<0.3){h.pm=pt;h.f=1;h.va=a1;h.ez=false;}haDraw();}
if(h.go!==null){for(var i=0;i<4;i++){h.v +=(-h.om*h.om*(h.m - h.go)- 2*h.z*h.om*h.v)*dt;h.m +=h.v*dt;}if(Math.abs(h.m - h.go)*h.px<0.35&&Math.abs(h.v)*h.px<8){h.m=h.go;h.go=null;h.end=true;}}
var q=haDom(),k0=1 - Math.exp(-d0 / 0.09);h.lo +=(q.lo - h.lo)*k0;h.hi +=(q.hi - h.hi)*k0;var set=Math.abs(q.hi - h.hi)<q.hi*0.002&&Math.abs(q.lo - h.lo)<q.hi*0.002;
if(h.end&&set&&h.go===null&&!h.g&&!h.zm&&!h.ez){h.end=false;haRest();return;}
haPaint(false);if(h.go!==null||h.zm||h.ez||!set||h.end){h.raf=requestAnimationFrame(haStep);}
}
function haRest(){
var h=HA,T=h.T,k=h.k,d=T.dates[k],i=-1;h.go=null;homeList().forEach(function(o,j){if(o.date===d){i=j;}});haPaint(true);
if(i<0&&homeK!==homeList().length - 1){var m=h.m;quietHome(-1);HA.m=m;HA.go=null;HA.end=false;HA.k=k;haPaint(true);return;}
if(i>=0&&i!==homeK){quietHome(i);}
}
function haLast(){plReset();plHome();var T=HA.T;haGo(T.S.live?T.ah[0]:T.last,0);if(haBack){var b=haBack;haBack=null;haRange(b,true);}}
function haHint(){
if(PL||FD.p>0||haHint.on||calm()||pref('asset.hSeen','')==='1'){return;}haHint.on=true;
setTimeout(function(){haHint.on=false;if(FD.p>0||fdMoving()||!HA||HA.go!==null||HA.g||mode!=='home'||chartsOpen||popKind||document.hidden){return;}prefSet('asset.hSeen','1');var h=HA;h.show=true;h.go=h.m;h.v=-560 / h.px;h.z=0.7;h.om=9;haKick();},1200);
}
function haSaved(r){
if(!lastSave||!lastSave.fresh||(r.mismatch&&r.mismatch.length)||!recList().some(function(o){return o.date===r.date;})){return;}
var l=recList(),i=-1;l.forEach(function(o,j){if(o.date===r.date){i=j;}});var p=l[i - 1],was=p?sumBy(p.vals,p.date):null,now=sumBy(l[i].vals,l[i].date);
var tw0=i===l.length - 1?towerBox(r.date,l[i].vals):null,tt=tw0&&tw0.classList.contains('fresh')?tw0.querySelector('.towT'):null;haSv={date:r.date,D:D,last:lastSave,btns:[].slice.call($('btns').children),tow:tw0,won:tt?[tt.children[0].textContent,tt.children[1]?tt.children[1].textContent:'']:null,note:$('msg')?$('msg').textContent:''};
if(HA&&p){HA.m=ms(p.date);HA.go=null;HA.g=null;}showHome(r.date);swapIn('B');if(was!==null&&was!==now&&!hid()&&!calm()){var n=$('hNv'),to=vF(now);stopRoll(n);n.textContent=vF(was);rollText(n,to,700);}
}
function haOff(){
var t=$('hTop'),n=$('hNv'),tw0=$('hTl').querySelector('.tow');stopRoll(n);if(HA&&HA.raf){cancelAnimationFrame(HA.raf);}HA=null;haSv=null;LED=null;if(tw0){tw0.remove();}$('app').classList.remove('haSv','led');
n.textContent='';$('hWhy').textContent='';$('hWhy').removeAttribute('aria-label');$('hNb').removeAttribute('aria-label');haWipe();if(stBand){stBand.wipe();}if(haR==='own'){haR=haPre;}haOwn=null;$('hSp').removeAttribute('aria-valuetext');t.hidden=true;
}
function haSvShow(o){
var old=$('hTl').querySelector('.tow');if(haSv&&(haSv.date!==o.date||haSv.D!==D)){haSv=null;}$('app').classList.toggle('haSv',!!haSv);if(!haSv){if(old){old.remove();}return;}
lastSave=haSv.last;if(haSv.tow&&old!==haSv.tow){if(old){old.remove();}$('hTl').appendChild(haSv.tow);}var b=$('btns');b.textContent='';haSv.btns.forEach(function(n){b.appendChild(n);});var ok=$('againBtn');if(ok){ok.textContent='확인';ok.onclick=function(){haSv=null;showHome(o.date);};}say(haSv.note);
}
(function(){
var a=$('app'),t=el('div','hT'),btn=function(c,id,fn){var b=el('button',c,'');b.type='button';b.id=id;b.onclick=function(){if(!swiped()){fn();}};return b;};t.id='hTop';t.hidden=true;
t.appendChild(ntMake(el('div','hNt')));var nb=btn('hN','hNb',function(){if(!ntFlip()){haWhy();}});var v=el('b','hNv','');v.id='hNv';nb.appendChild(v);t.appendChild(nb);
var tl=el('div','hTl'),nw=el('button','hPl',''),pr=btn('hPl','hPer',function(){haRange({1:'3',3:'all',all:'1'}[haR]);});tl.id='hTl';
nw.type='button';nw.id='hNow';nw.setAttribute('aria-label','오늘로');nw.onclick=function(){buzz(6);haLast();};nw.hidden=true;nw.appendChild(el('span','','오늘'));pr.appendChild(el('span','',''));tl.appendChild(curMake('hCur'));tl.appendChild(pr);t.appendChild(tl);
t.appendChild(btn('hCe','hWhy',haWhy));var fd=btn('hFd','hFold',fdTap),fs=sv('svg',{viewBox:'0 0 24 24','aria-hidden':'true'},fd);sv('path',{d:'M6,9l6,6l6,-6'},fs);fd.setAttribute('aria-label','그래프');fd.setAttribute('aria-controls','hSp');var rt=el('div','hRt');rt.appendChild(nw);rt.appendChild(fd);t.appendChild(rt);
var sp=el('div','hSp');sp.id='hSp';sp.tabIndex=0;sp.setAttribute('role','slider');sp.addEventListener('keydown',function(e){var d={ArrowLeft:-1,ArrowRight:1,Home:-999,End:999}[e.key];if(!d||!HA){return;}e.preventDefault();e.stopPropagation();var x=HA.T.idx,j=x.indexOf(HA.k);haGo(x[Math.max(0,Math.min(x.length - 1,j + d))],0);});t.appendChild(sp);
var hs=el('div',''),bd=el('div','hBd'),cp=el('div','hCap'),cm=el('b','hCm');hs.id='hSv';bd.id='hBd';cp.id='hCap';sp.appendChild(hs);sp.appendChild(bd);cm.appendChild(el('span',''));cm.appendChild(el('small',''));cp.appendChild(el('span',''));cp.appendChild(cm);cp.appendChild(el('span',''));
haBand=bandMake(bd,{id:'hB',data:function(){if(!HA){return null;}var T=HA.T;return{t0:T.t0,t1:T.t1,now:T.S.t,p:T.idx.map(function(k){return[T.t[k],T.net[k]];})};},win:function(){return haR==='own'&&haOwn?haOwn:haView();},put:haSet,
shift:function(dt,how){ if(!HA||haR==='own'){return false;}if(haR==='all'){return true;}if(how==='end'){HA.g=null;HA.bm=null;haGo(haStop(HA.T,HA.m),0);return true;}if(how==='tap'){haGo(haStop(HA.T,HA.m + dt),0);return true;}if(typeof HA.bm!=='number'){HA.bm=HA.m;HA.go=null;HA.g=true;}HA.m=Math.max(HA.T.t0,Math.min(HA.T.t1,HA.bm + dt));haKick();return true;}});
bd.appendChild(cp);bd.addEventListener('pointerdown',function(e){e.stopPropagation();});
a.insertBefore(t,$('rows'));haRPaint();
var st=null,pin=null,dir=function(){return HA.f>0.5?-1:1;},on=function(e){return mode==='home'&&!stale&&!busy&&HA&&!holdD&&(t.contains(e.target)||$('rows').contains(e.target));};
a.addEventListener('pointerdown',function(e){
if(st&&!e.isPrimary&&HA&&!PL&&!holdD&&FD.p===0&&sp.contains(e.target)){pin={a:{id:st.id,x:st.lx,y:st.ly},b:{id:e.pointerId,x:e.clientX,y:e.clientY},w:haView()};pin.d=Math.max(24,Math.hypot(pin.a.x - pin.b.x,pin.a.y - pin.b.y));st=null;HA.g=true;HA.go=null;HA.zm=null;swAt=Date.now();return;}
if(pin){return;}st=null;if(fdDown(e)){return;}if(!on(e)||!e.isPrimary||(e.pointerType==='mouse'&&e.button!==0)){return;}var run=HA.go!==null&&sp.contains(e.target);if(run){HA.go=null;}st={id:e.pointerId,x:e.clientX,y:e.clientY,lx:e.clientX,ly:e.clientY,bx:e.clientX,m:HA.m,on:run,v:[[e.timeStamp,e.clientX]],sp:sp.contains(e.target)};if(run){HA.g=true;}});
window.addEventListener('pointermove',function(e){
if(fdMove(e)){return;}
if(pin&&HA){var q=e.pointerId===pin.a.id?pin.a:e.pointerId===pin.b.id?pin.b:null;if(!q){return;}q.x=e.clientX;q.y=e.clientY;var T0=HA.T,r0=pin.d / Math.max(24,Math.hypot(pin.a.x - pin.b.x,pin.a.y - pin.b.y)),c0=(pin.w[0]+ pin.w[1])/ 2,h0=Math.max(31*futMs,(pin.w[1]- pin.w[0])/ 2*r0);swAt=Date.now();haSet(Math.max(T0.t0,c0 - h0),Math.min(T0.t1,c0 + h0),false);return;}
if(!st||e.pointerId!==st.id||!HA){return;}st.lx=e.clientX;st.ly=e.clientY;if(holdD){st=null;HA.g=null;return;}var dx=e.clientX - st.x,dy=e.clientY - st.y;
if(!st.on){if(Math.abs(dy)>10&&Math.abs(dy)>=Math.abs(dx)){fdGrab(e,st.y +(dy>0?10:-10));st=null;return;}if(Math.abs(dx)<=10||FD.p>0){return;}if(plOn()){if(!st.sp){st=null;return;}if(!st.pg){st.pg=plDown(plData(),st.x);swAt=Date.now();}if(st.pg&&plMove(st.pg,e.clientX)){plHomeSet(false);}return;}st.on=true;st.bx=st.x +(dx>0?10:-10);HA.go=null;HA.g=true;st.m=HA.m;swAt=Date.now();}
st.v.push([e.timeStamp,e.clientX]);while(st.v.length>2&&e.timeStamp - st.v[0][0]>90){st.v.shift();}
var lm=haLim(),m=st.m - dir()*(e.clientX - st.bx)/ HA.px,c1=Math.max(lm[0],Math.min(lm[1],m)),ov=(m - c1)*HA.px,w=HA.f>0.5?60:HA.W;HA.m=c1 +(ov<0?-1:1)*Math.abs(ov)*w*0.55 /(w + 0.55*Math.abs(ov))/ HA.px;haKick();
});
var end=function(e,cancel){
if(fdUp(e,cancel)){return;}
if(pin&&(e.pointerId===pin.a.id||e.pointerId===pin.b.id)){pin=null;swAt=Date.now();if(HA){HA.g=null;if(haR==='own'&&haOwn){haSet(haOwn[0],haOwn[1],true);}}return;}
if(!st||e.pointerId!==st.id){return;}var q=st;st=null;if(!HA){return;}HA.g=null;if(q.pg){swAt=Date.now();PS.go='';plHomeSet();return;}
if(q.on){swAt=Date.now();var f=q.v[0],dt=e.timeStamp - f[0],v=!cancel&&dt>8&&dt<220?dir()*(e.clientX - f[1])/ dt*1000:0,T=HA.T;haGo(haStop(T,Math.max(T.t0,Math.min(T.t1,HA.m - v*0.499 / HA.px))),-v / HA.px);return;}
if(q.sp&&FD.p===0&&!cancel&&Math.abs(e.clientX - q.x)<=10&&Math.abs(e.clientY - q.y)<=10){buzz(6);if(plOn()){plTap(plData(),e.clientX);plHomeSet();return;}var X=e.clientX - sp.getBoundingClientRect().left - haMx()+ HA.x(HA.m),ev=null;if(haOnGoal(X,e.clientY - sp.getBoundingClientRect().top)){haGoal();return;}(HA.ev||[]).forEach(function(o){if(X>o.x0 - 14&&X<o.x1 + 14&&o.ev.length>1){ev=o.ev.filter(function(z){return z.t>HA.m + 1;})[0]||o.ev[0];}});
haGo(ev?HA.T.t.indexOf(ev.t):haStop(HA.T,HA.m +(X - HA.x(HA.m))/ HA.px),0);}
};
window.addEventListener('pointerup',function(e){end(e,false);});window.addEventListener('pointercancel',function(e){end(e,true);});
window.addEventListener('resize',function(){if(HA&&mode==='home'){haFit();HA.pm=haPm(haR);haDraw();haPaint(true);fdPaint();}});
})();
var LED=null,ledAt='';
function ledOpen(){
var l=gapList(),p=prevOf(cur);if(l.length){FLOW.gap(p.date + '>' + cur.date,l.map(function(x){return x.a.name;}));l.forEach(function(x){x.exp=Math.max(0,x.prev + x.mon*x.g);x.still=false;});}
LED=null;steps.forEach(fillAuto);edited=false;showReview();ledPrice();ledFirst();matSoon();
}
function ledNeed(s){ return!cur.recorded&&!s.opt&&(s.v===null||!s.touched&&!s.seen&&s.sheet===null);}
function ledNext(j){return j + 1<steps.length?j + 1:-1;}
function ledFirst(){var j=-1;if(ledAt){steps.forEach(function(s,k){if(s.a.name===ledAt){j=k;}});ledAt='';}if(j<0&&!cur.recorded&&!cur.old&&!matList().length){j=0;if(steps.some(function(s){return s.touched&&!s.auto;})){steps.some(function(s,k){if(ledNeed(s)){j=k;return true;}return false;});}}if(j>=0){ledPick(j,true);}}
function ledPrice(){
var s=steps.filter(function(x){return qtyCan(x)&&(!x.touched||x.auto)&&x.sheet===null;})[0],d0=cur&&cur.date;if(!s){return;}
btcPrice().then(function(ok){if(!ok||mode!=='edit'||!cur||cur.date!==d0||steps.indexOf(s)<0||s.qm||s.touched&&!s.auto||LED&&steps[LED.j]===s&&LED.typed){return;}var e0=edited;if(qtyPut(s)){s.auto=true;edited=e0;if(stage==='review'){ledPaint(steps.indexOf(s));paintReview();}}});
}
function ledRow(j){return $('rows').querySelectorAll('.rv .rr:not(.memo):not(.mat)')[j];}
function ledPick(j,quiet){
if(busy||!steps[j]){return;}if(LED&&LED.j===j){ledShut();return;}var up=!LED,s=steps[j],was=LED;LED={j:j,typed:false,op:'',ov:null,ask:false};if(was){ledPaint(was.j);}if(!quiet){buzz(6);}
[].forEach.call($('rows').querySelectorAll('.rr.pick'),function(r){r.classList.remove('pick');});var r=ledRow(j);if(r){ledPaint(j);}
var old=$('ledP');if(old){old.remove();}var P=el('div','ledP');P.id='ledP';var bar=el('div','ledB'),pad=el('div','kp ledK');
var chip=function(t,fn,id,say){var b=el('button','kb',t);b.type='button';b.id=id;if(say){b.setAttribute('aria-label',say);}b.onclick=function(){buzz(6);fn();};bar.appendChild(b);};
if(s.prev!==null){chip('지난번 ' + short(s.prev),function(){ledPut(s.prev);ledGap(s,false);},'ledPrev','지난번 금액 ' + fmt(s.prev)+ '원 그대로');}
if(isBtc(s.a)&&(s.exp!==null||qtyCan(s))){chip('오늘 시세',function(){var q=qtyCan(s)?qtyNow():null;if(q===null&&s.exp===null){ledPrice();return;}ledPut(q===null?s.exp:q);},'ledExp');}
else if(s.mon>0&&s.prev!==null){chip((s.g<0?'−':'+')+ short(s.mon),function(){ledPut(Math.max(0,s.prev + s.mon*s.g));ledGap(s,true);},'ledExp','매달 ' + kr(s.mon)+(s.g<0?' 갚음':' 넣음'));}
if(isBtc(s.a)&&!cur.recorded&&!cur.old){chip('수량',function(){ledShut();editOne(j);if(stage==='step'&&!steps[j].qm){qtyStart(steps[j]);paintStep();}},'ledMore','수량으로 적기');}var x=el('button','kb ico');x.type='button';x.id='ledX';x.setAttribute('aria-label','숫자판 접기');sv('path',{d:'M4 6.2 8 10l4-3.8'},sv('svg',{viewBox:'0 0 16 16','aria-hidden':'true'},x));x.onclick=function(){buzz(6);ledShut();};bar.appendChild(x);
['1','2','3','del','4','5','6','+','7','8','9','-','man','0','next'].forEach(function(q){
var b=el('button','pk' +(/^[0-9]$/.test(q)?'':' fn')+(q==='next'?' nx':''),q==='man'?'만':q==='del'?'':q==='-'?'−':q==='next'?'':q);b.type='button';b.dataset.q=q;
if(q==='del'){b.appendChild(delIcon());b.setAttribute('aria-label','하나 지우기');}if(q==='man'){b.setAttribute('aria-label','앞 숫자에 만 곱하기');}if(q==='+'||q==='-'){b.setAttribute('aria-label',q==='+'?'지금 금액에 더하기':'지금 금액에서 빼기');}if(q==='next'){b.id='ledOk';}
b.onclick=function(){ledKey(q);};pad.appendChild(b);
});
P.appendChild(bar);P.appendChild(pad);$('btns').insertBefore(P,$('btns').firstChild);$('app').classList.add('led');ledKeys();if(up&&!quiet&&!calm()){P.classList.add('up');setTimeout(function(){P.classList.remove('up');},340);}
fitList();ledSee(r);ledTop();
}
function ledSee(r){var b=$('rows').querySelector('.rv');if(!r||!b||b.scrollHeight<=b.clientHeight + 1){return;}b.scrollTo({top:Math.max(0,r.offsetTop - b.offsetTop -(b.clientHeight - r.offsetHeight)/ 2),behavior:calm()?'auto':'smooth'});}
function ledShut(){if(!LED){return;}var j=LED.j;LED=null;$('app').classList.remove('led');var p=$('ledP');if(p){p.remove();}var r=ledRow(j);if(r){r.classList.remove('pick');}ledPaint(j);fitList();}
function ledKeys(){
var b=$('ledOk');if(!b||!LED){return;}b.textContent=LED.ask?'맞아요':ledNext(LED.j)<0?'확인':'다음';b.classList.toggle('warn',LED.ask);[].forEach.call($('ledP').querySelectorAll('[data-q="+"], [data-q="-"]'),function(x){x.setAttribute('aria-pressed',x.dataset.q===LED.op?'true':'false');x.disabled=steps[LED.j].v===null&&!LED.op;});
}
function ledGap(s,on){var p=prevOf(cur);if(!p||!(s.mon>0)||monthsBetween(p.date,cur.date)>0){return;}var key=p.date + '>' + cur.date,n=(GP[key]||[]).filter(function(x){return x!==s.a.name;});if(on){n.push(s.a.name);}FLOW.gap(key,n);}
function ledSet(s,v){s.v=v;s.touched=true;s.auto=false;LED.ask=false;edited=true;confirmArmed=false;earlyArmed=false;ledPaint(LED.j);ledKeys();paintReview();ledTop();}
function ledPut(v){var s=steps[LED.j];mark(s);LED.typed=false;LED.op='';ledSet(s,v);}
function ledTen(t,q){ if(q==='del'){return t.slice(0,-1);}if(q==='man'){return!t||t.length>9?t:t + '0000';}return t.length>12?t:(t==='0'?'':t)+ q;}
function ledKey(q){
if(!LED||busy){return;}var s=steps[LED.j];if(q==='next'){ledOk();return;}
if(q==='+'||q==='-'){if(LED.op===q){s.v=LED.base;LED.op='';ledSet(s,s.v);return;}mark(s);if(LED.op){s.v=LED.base;}LED.base=s.v;LED.op=q;LED.ov='';LED.typed=false;buzz(6);ledPaint(LED.j);ledKeys();return;}
if(LED.op){LED.ov=ledTen(LED.ov,q);var r=LED.base +(LED.op==='+'?1:-1)*Number(LED.ov||0);if(r<0){LED.ov=LED.ov.slice(0,-1);buzz([12,50,12]);return;}ledSet(s,r);return;}
var t=LED.typed&&s.v!==null?String(s.v):'';if(!LED.typed){mark(s);if(q==='del'&&s.v!==null){t=String(s.v);}}if(q==='man'&&!t){return;}t=ledTen(t,q);LED.typed=true;ledSet(s,t===''?null:Number(t));
}
function ledOk(){
var j=LED.j,s=steps[j];if(s.touched&&!s.auto&&s.v!==null&&jumpOf(s)&&s.okV!==s.v&&!LED.ask){LED.ask=true;buzz([20,60,20]);ledPaint(j);ledKeys();return;}if(LED.ask){s.okV=s.v;}
s.seen=true;buzz(8);var n=ledNext(j);if(n<0){ledShut();paintReview();var b=$('save');if(b){b.focus({preventScroll:true});}return;}LED.ask=false;ledPick(n,true);paintReview();
}
function ledPaint(j){ var r=ledRow(j),s=steps[j];if(!r||!s){return;}ledFill(r,s,j);}
function ledFill(b,s,j){
var on=LED&&LED.j===j,f=jumpOf(s),diff=s.v===null||s.prev===null?null:s.v - s.prev,mod=cur.recorded&&s.v!==s.saved&&!(s.saved===null&&s.opt&&s.v===null);if(mod&&s.saved!==null&&s.v!==null){diff=s.v - s.saved;}
var wait=ledNeed(s)&&!on,sd=soonDays(s.a),op=on&&LED.op;b.className='rr' +(on?' pick':'')+(s.v===null?(s.opt?' skip':' empty'):f?' flag':mod?' mod':'')+(wait?' wait':'')+(on&&LED.typed?' typing':'');b.textContent='';
var n=el('span','n','');n.appendChild(aIco(s.a.name));if(sd>=0){var dt=el('span','soon');dt.setAttribute('aria-hidden','true');n.appendChild(dt);}n.appendChild(document.createTextNode(nmOf(s.a.name)));b.appendChild(n);
b.appendChild(el('span','v',s.v===null?(s.opt?'비워 둠':on?'0':'적기'):fmt(s.v)));var sub=op?fmt(LED.base)+(op==='+'?' + ':' − ')+(LED.ov?fmt(Number(LED.ov)):''):s.v===null?'':f&&!(s.okV===s.v)?f:mod?'이전 ' +(s.saved===null?'빈칸':fmt(s.saved)):'';b.appendChild(el('span','s',sub));
b.appendChild(el('span','c ' +(diff?cls(diff*s.g):''),diff?sshort(diff):''));
b.setAttribute('aria-label',s.a.name +(sd>=0?(sd===0?', 오늘 끝나요':', ' + sd + '일 뒤 끝나요'):'')+ ' ' +(s.v===null?(s.opt?'비워 둠':'비어 있음'):fmt(s.v)+ '원')+(mod?', 이전 ' +(s.saved===null?'빈칸':fmt(s.saved)+ '원')+ '에서 바꿈':diff?', 지난번보다 ' + signed(diff):'')+(f?', ' + f:wait?', 아직 안 적음':'')+ '. 누르면 고쳐요');
}
function ledTop(){ var b=$('draftNo'),on=stage==='review'&&!cur.recorded&&steps.some(function(x){return x.touched&&!x.auto;});if(!on){if(b){b.remove();}return;}if(b){return;}
b=el('button','tbk','처음부터');b.type='button';b.id='draftNo';b.setAttribute('aria-label','적던 값 지우고 처음부터');b.onclick=function(){if(busy){return;}if(!b.dataset.armed){b.dataset.armed='1';b.textContent='한 번 더';return;}var i0=optIndex(cur.date);edited=false;delete cur.memoNew;DRAFT.drop(cur.date);FLOW.drop(cur.date);steps=[];cur=null;buzz(8);say('');openDate(i0,null);};$('balW').appendChild(b);
}
function ledSave(b){
if(busy||confirmArmed||offArmed||cur.recorded||!b||!prevOf(cur)){return;}var left=steps.filter(ledNeed).length;if(earlyArmed){if(left){b.appendChild(el('span','bN',left + '개 남음'));}return;}var n=steps.filter(function(s){return s.v!==null&&s.prev!==null&&s.v!==s.prev;}).length;b.classList.toggle('soft',left>0);b.appendChild(el('span','bN',left?left + '개 남음':n?n + '개 바뀜':'모두 그대로'));
}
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
var b=el('button','kb','기록하기');b.type='button';b.onclick=function(){closeCharts();goInput();};n.appendChild(b);
}
function futEta(gl,plan){
if(!D||!trend||futLast()<0){return '';}planTry=plan;futNet=true;var S=futStart(),t=futGoal(S,true,gl);planTry=undefined;futNet=false;return S.net>=gl?'이미 넘었어요':t===null?'30년 넘게 걸려요' +(plan?'':'. 매달 모을 돈을 적어 보세요'):futYm(t)+ '쯤 달성';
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
if(mv){pr.style.setProperty('opacity',fade.toFixed(3));$('hCur').style.setProperty('transform','translateX(' +((pr.offsetWidth + 8)*Math.max(0,Math.min(1,p))).toFixed(1)+ 'px)');}else{pr.style.removeProperty('opacity');$('hCur').style.removeProperty('transform');}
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
fdStart();var was=FD.to;FD.to=to;FD.g=null;fdLook();if(PL&&HA){if(to===1){plReset();}plHome();haSay(HA.k);}if(to===1&&HA&&mode==='home'){fdToday();}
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
function viaN(v){return v==='set'?2:v?1:0;}
function depth(){
var n=0;
if(mode==='edit'&&cur&&steps.length){n=canHome()?1:0;if(stage==='step'){n +=viaList||stepIn?1:0;if(!viaList){for(var j=prevIdx(at);j>=0;j=prevIdx(j)){n++;}}}}
else if(mode==='done'&&lastSave){n=1;}
return n +(menuOpen?{main:1,set:2,out:3}[menuP]||1:0)+(qOpen?1:0)+(chartsOpen?(ST.a&&ST.via?2:1)+(PL&&PS.o&&(!ST.a||ST.via)?1:0):0)+(mgOpen?(MG_LV[mgView]||1)+ viaN(mgVia):0)+(dsOpen?1:0)+(popKind?1 + viaN(popVia):0)+(goalOpen?1 + viaN(goalVia):0);
}
function backOne(){
if(lockMode){return false;}
if(goalOpen){goalBackTo();}else if(popKind){popBackTo();}else if(dsOpen){closeDates(function(){(chartsOpen?$('whatK'):$('dateBtn')).focus();});}
else if(mgOpen){if(mgBusy){return false;}if(mgView==='list'){mgOut();}else{mgBack();}}
else if(chartsOpen){stUp();}else if(qOpen){closeQ();}else if(menuOpen){if(menuP==='main'){closeMenu();}else{menuUp();}}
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
var PL=0,PS={r:'12',a:'',b:'',o:'',y:0,go:''},PLV=null;
if(window.__pvIsolated){PL=Number((/[?&]plan=([0-3])/.exec(location.search)||[])[1]||pref('asset.plan','2'))||0;if(PL>3){PL=0;}}
var PL_L=64,PL_R=16;
function plData(){
var T=tlData(),S=T.S,end=nth1(S.t,12);T.now=S.live?T.ah[0]:T.last;T.past=T.rec.concat(S.live?[T.ah[0]]:[]);
T.next=T.ah.filter(function(k){return T.t[k]>S.t&&T.t[k]<=end&&new Date(T.t[k]).getUTCDate()===1;});T.all=T.past.concat(T.next);T.idx=T.all;T.v=T.net;T.live=S.live?T.now:undefined;return T;
}
function plAt(T,d){var r=-1;T.all.forEach(function(k){if(T.dates[k]===d){r=k;}});return r;}
function plBase(T,r){
if(r==='fut'){return[T.now,T.next[T.next.length - 1]];}if(r==='all'){return[T.past[0],T.now];}
var cut=T.t[T.now]- Number(r)*MON*futMs - 15*futMs,l=T.past.filter(function(k){return T.t[k]>=cut;});return[l[0],T.now];
}
function plSpan(T){var a=plAt(T,PS.a),b=plAt(T,PS.b);if(a>=0&&b>=0&&a!==b){return T.all.indexOf(a)<T.all.indexOf(b)?[a,b,true]:[b,a,true];}if(b>=0){var j=T.all.indexOf(b);return[T.all[Math.max(0,j - 1)],b,true,true];}return plBase(T,PS.r).concat([false]);}
function plSee(T){ var b=plBase(T,PS.r),i=T.all.indexOf(b[0]),j=T.all.indexOf(b[1]);if(PS.r==='fut'){i=Math.max(0,i - 6);}return T.all.slice(i,j + 1);}
function plReset(){PS.a=PS.b='';}
function plEst(T,k){return T.next.indexOf(k)>=0;}
function plWhen(T,sp){
var a=T.dates[sp[0]],b=T.dates[sp[1]];if(!sp[2]){var nm={6:183,12:365,36:1096}[PS.r];if(nm&&sp[0]===T.all[0]&&(ms(b)- ms(a))/ 864e5<nm*0.9){return '처음부터';} return{6:'6달 동안',12:'1년 동안',36:'3년 동안',all:'처음부터',fut:'1년 뒤 예상'}[PS.r];}
if(sp[3]){return dnear(b);}return futYm(ms(a))+ '부터 ' +(sp[1]===T.now?'지금까지':(parts(a).y===parts(b).y?parts(b).m + '월':futYm(ms(b)))+ '까지');
}
function plParts(T,a,b){
var j=T.all.indexOf(T.now),ia=T.all.indexOf(a),ib=T.all.indexOf(b),r=ia<j?stParts(T,a,ib<=j?b:T.now):{dep:0,shr:0,mkt:0,by:Object.create(null),l:[]};if(!r){return null;}
if(ib>j){var s=ia>j?a:T.now,x=haVals(T,s),y=haVals(T,b),m=Object.create(null);r.l.forEach(function(q){m[q.a.name]=q;});
allA().forEach(function(g,i){var p=part(g,num(x[i]),T.dates[s]),q=part(g,num(y[i]),T.dates[b]),d=(q||0)-(p||0);if(!d||p===null&&q===null||q===null){return;}if(!m[g.name]){m[g.name]={a:g,chg:0,dep:0,shr:0,mkt:0};r.l.push(m[g.name]);}m[g.name].chg +=d;m[g.name].dep +=d;});
r.dep=Math.round(T.v[b]- T.v[a])- r.mkt - r.shr;r.l.sort(function(u,v){return Math.abs(v.chg)- Math.abs(u.chg);});}
return r;
}
function plPct(d,v){if(!(v>0)||!d||hid()){return '';}var p=Math.abs(d)/ v*100;return p>=300?(Math.round((v + d)/ v*10)/ 10).toLocaleString('ko-KR')+ '배':(Math.round(p*10)/ 10).toLocaleString('ko-KR')+ '%';}
function plSvg(box,W,H,say){box.textContent='';return sv('svg',{viewBox:'0 0 ' + W + ' ' + H,width:W,height:H,role:'img','aria-label':say||''},box);}
function plAxis(s,W,base,top,lo,hi,y,n){var q=axList(lo,hi,n);if(q.length>2){var k=Math.ceil(22 / Math.max(1,Math.abs(y(q[1])- y(q[0]))));q=q.filter(function(v,i){return i%k===0;});}q.forEach(function(v){var Y=y(v);if(Y<top - 4||Y>base + 0.5){return;}sv('line',{x1:PL_L,x2:W,y1:Y.toFixed(1),y2:Y.toFixed(1),'class':'haY'},s);if(Y<base - 6||v===0){stText(s,axSay(v),PL_R,Y +(v===0?0:4),'start','plY');}});}
function plTicks(s,T,L,X,y,W,skip){
var last=-99,yr=parts(T.dates[L[0]]).y;if(parts(T.dates[L[0]]).m===1){yr=0;}L.forEach(function(k,j){var p=parts(T.dates[k]),nw=p.y!==yr,t=nw?p.y%100 + '년':p.m + '월',x=X(k,j);if(x - last<42&&!(nw&&x - last>30)||x>W - 14||x<PL_L||(skip||[]).some(function(z){return Math.abs(z - x)<46;})){return;}yr=p.y;last=x;stText(s,t,x,y,'middle','plT' +(nw?' yr':''));});
}
function plEnd(s,T,x,y,k,W,not){ var t=k===T.now?'지금':futYm(T.t[k]),w=tw(t,12)/ 2;x=Math.max(PL_R + w,Math.min(W - PL_R - w,x));if(not!==undefined&&Math.abs(not - x)<w*2 + 8){return x;}stText(s,t,x,y,'middle','plT on');return x;}
function plBars(box,T,W,H){
var L=plSee(T),sp=plSpan(T),hi=Math.max.apply(null,L.map(function(k){return T.v[k];}).concat(T.gl!==null&&PS.r==='fut'?[T.gl]:[])),lo=Math.min(0,Math.min.apply(null,L.map(function(k){return T.v[k];}))),top=26,base=H - 24,y=function(v){return top +(hi - v)/(hi - lo||1)*(base - top);};
var s=plSvg(box,W,H,'달마다 금액, 막대 ' + L.length + '개'),bd=(W - PL_L - PL_R)/ L.length,bw=Math.max(2,Math.min(22,bd*0.64)),X=function(k,j){return PL_L + bd*((j===undefined?L.indexOf(k):j)+ 0.5);},ia=T.all.indexOf(sp[0]),ib=T.all.indexOf(sp[1]);plAxis(s,W,base,top,lo,hi,y,3);
L.forEach(function(k,j){var v=T.v[k],x=X(k,j),Y=Math.min(y(v),y(0)),h=Math.max(2,Math.abs(y(v)- y(0))),i=T.all.indexOf(k),on=i>=ia&&i<=ib,c='plB' +(plEst(T,k)?' est':'')+(k===sp[1]?' end':sp[2]&&!sp[3]&&k===sp[0]?' end':on&&sp[2]&&!sp[3]?' in':'');var n=sv('rect',{x:(x - bw / 2).toFixed(1),y:Y.toFixed(1),width:bw.toFixed(1),height:h.toFixed(1),rx:Math.min(4,bw / 3).toFixed(1),'class':c},s);n.style.setProperty('--i',String(j));});
var xa=L.indexOf(sp[0])<0?-99:X(sp[0]),xb=X(sp[1]),own=sp[2],lab=function(k,x){var t=vH(T.v[k]),w=tw(t,12)/ 2;stText(s,t,Math.max(PL_L + w,Math.min(W - PL_R - w,x)),y(T.v[k])- 7,'middle','plV');};
if(T.gl!==null&&PS.r==='fut'){sv('line',{x1:PL_L,x2:W,y1:y(T.gl).toFixed(1),y2:y(T.gl).toFixed(1),'class':'stGl'},s);stText(s,'목표',W - PL_R,y(T.gl)- 6,'end','plT');}
if(own){var q=plEnd(s,T,xb,H - 5,sp[1],W);if(!sp[3]){plEnd(s,T,xa,H - 5,sp[0],W,q);if(xb - xa>56){lab(sp[0],xa);}}lab(sp[1],xb);plTicks(s,T,L,X,H - 5,W,sp[3]?[xb]:[xa,xb]);}else{plTicks(s,T,L,X,H - 5,W);}
PLV={L:L,X:X,box:box};
}
function plGain(box,T,W,H,small){
var L=plSee(T),sp=plSpan(T),t0=T.t[L[0]],t1=T.t[L[L.length - 1]],C=plCost(T,sp),vs=L.map(function(k){return T.v[k];}).concat(C?C.map(function(q){return q[1];}):[]),hi=Math.max.apply(null,vs),lo=Math.min.apply(null,vs),g=Math.max(hi - lo,hi*0.05,1);hi +=g*0.05;lo -=g*0.12;
var top=small?22:26,base=H - 24,y=function(v){return top +(hi - v)/(hi - lo)*(base - top);},x=function(t){return PL_L + 4 +(t - t0)/(t1 - t0||1)*(W - PL_L - PL_R - 12);},X=function(k){return x(T.t[k]);},s=plSvg(box,W,H,(balTot?'총합':'순자산')+ ' 흐름과 그사이 넣은 돈'),P=L.map(function(k){return[X(k),y(T.v[k])];}),df=sv('defs',{},s),own=sp[2]&&!sp[3];
plAxis(s,W,base,top,lo,hi,y,H<150?2:3);var xa=X(sp[0]),xb=X(sp[1]),id=small?'plgS':'plgH',cr=function(n,d){sv('path',{d:d},sv('clipPath',{id:id + n},df));};
if(C&&C.length>1){
var cp=C.map(function(q){return[x(q[0]),y(q[1])];}),cd='M' + cp.map(function(q){return q[0].toFixed(1)+ ',' + q[1].toFixed(1);}).join('L'),e=cp[cp.length - 1],f=cp[0],sel=L.filter(function(k){return T.t[k]>=T.t[sp[0]]&&T.t[k]<=T.t[sp[1]];}).map(function(k){return[X(k),y(T.v[k])];}),ar=smooth(sel)+ 'L' + cp.slice().reverse().map(function(q){return q[0].toFixed(1)+ ',' + q[1].toFixed(1);}).join('L')+ 'Z';
cr('u',cd + 'L' + e[0]+ ',0L' + f[0]+ ',0Z');cr('d',cd + 'L' + e[0]+ ',' + H + 'L' + f[0]+ ',' + H + 'Z');sv('path',{d:cd + 'L' + e[0].toFixed(1)+ ',' + base + 'L' + f[0].toFixed(1)+ ',' + base + 'Z','class':'plDep'},s);sv('path',{d:ar,'class':'plWin','clip-path':'url(#' + id + 'u)'},s);sv('path',{d:ar,'class':'plLose','clip-path':'url(#' + id + 'd)'},s);sv('path',{d:cd,'class':'plCost'},s);
}
var n=L.filter(function(k){return!plEst(T,k);}).length,on=function(cl,q){if(q.length>1){sv('path',{d:smooth(q),'class':cl},s);}};on('plL' +(own?' off':''),P.slice(0,n));if(n<P.length){on('plL est',P.slice(Math.max(0,n - 1)));}if(own){on('plL',L.filter(function(k){return T.t[k]>=T.t[sp[0]]&&T.t[k]<=T.t[sp[1]]&&!plEst(T,k);}).map(function(k){return[X(k),y(T.v[k])];}));}
if(own||sp[3]){(sp[3]?[xb]:[xa,xb]).forEach(function(z){sv('line',{x1:z.toFixed(1),x2:z.toFixed(1),y1:top - 8,y2:base,'class':'plM'},s);});}
sv('circle',{cx:xa.toFixed(1),cy:y(T.v[sp[0]]).toFixed(1),r:4,'class':'plO' +(sp[3]?' hide':'')},s);sv('circle',{cx:xb.toFixed(1),cy:y(T.v[sp[1]]).toFixed(1),r:6,'class':'plD' +(plEst(T,sp[1])?' est':'')},s);
if(sp[2]){var q0=plEnd(s,T,xb,H - 5,sp[1],W);if(own){plEnd(s,T,xa,H - 5,sp[0],W,q0);}plTicks(s,T,L,X,H - 5,W,own?[xa,xb]:[xb]);}else{plTicks(s,T,L,X,H - 5,W);}
PLV={L:L,X:X,box:box};
}
function plCost(T,sp){
var i=T.all.indexOf(sp[0]),j=T.all.indexOf(sp[1]),v=T.v[sp[0]],o=[[T.t[sp[0]],v]];for(var n=i + 1;n<=j;n++){var r=plEst(T,T.all[n])?{dep:T.v[T.all[n]]- T.v[T.all[n - 1]],shr:0}:stParts(T,T.all[n - 1],T.all[n]);if(!r){return null;}v +=r.dep + r.shr;o.push([T.t[T.all[n]],v]);}return o;
}
function plGrip(box,T,W,H,small){
var L=T.all,sp=plSpan(T),a=sp[0],b=sp[1],t0=T.t[L[0]],t1=T.t[L[L.length - 1]],vs=L.map(function(k){return T.v[k];}),hi=Math.max.apply(null,vs),lo=Math.min(0,Math.min.apply(null,vs)),top=34,base=H - 34,y=function(v){return top +(hi - v)/(hi - lo||1)*(base - top);},X=function(k){return PL_L + 8 +(T.t[k]- t0)/(t1 - t0||1)*(W - PL_L - PL_R - 20);};
var s=plSvg(box,W,H,'처음부터 앞으로 1년까지. 두 날을 옮길 수 있어요'),P=L.map(function(k){return[X(k),y(T.v[k])];}),n=T.past.length,xa=X(a),xb=X(b),df=sv('defs',{},s);plAxis(s,W,base,top - 8,lo,hi,y,H<170?2:3);sv('rect',{x:xa.toFixed(1),y:0,width:Math.max(0,xb - xa).toFixed(1),height:H},sv('clipPath',{id:small?'plcS':'plcG'},df));
var d0=smooth(P.slice(0,n)),d1=smooth(P.slice(n - 1)),ar=function(q){return smooth(q)+ 'L' + q[q.length - 1][0].toFixed(1)+ ',' + base + 'L' + q[0][0].toFixed(1)+ ',' + base + 'Z';},g=sv('g',{'clip-path':'url(#' +(small?'plcS':'plcG')+ ')'},s);
sv('path',{d:ar(P.slice(0,n)),'class':'plA'},g);if(P.length>n){sv('path',{d:ar(P.slice(n - 1)),'class':'plA est'},g);sv('path',{d:d1,'class':'plL est off'},s);sv('path',{d:d1,'class':'plL est'},g);}sv('path',{d:d0,'class':'plL off'},s);sv('path',{d:d0,'class':'plL'},g);
var pill=function(k,x,side){var t=k===T.now?'지금':futYm(T.t[k]),w=tw(t,13)+ 18;return{k:k,x:x,t:t,w:w,c:Math.max(PL_R + w / 2,Math.min(W - PL_R - w / 2,x)),s:side};},A=pill(a,xa,'a'),B=pill(b,xb,'b'),gap=(A.w + B.w)/ 2 + 6 -(B.c - A.c);if(gap>0){A.c -=gap / 2;B.c +=gap / 2;if(B.c + B.w / 2>W - PL_R){var o=B.c + B.w / 2 - W + PL_R;B.c -=o;A.c -=o;}if(A.c - A.w / 2<PL_R){var u=PL_R - A.c + A.w / 2;A.c +=u;B.c +=u;}}
[A,B].forEach(function(q){var Y=y(T.v[q.k]),e=plEst(T,q.k)?' est':'',h=PS.go===q.s?' hold':'',m=sv('g',{'class':'plG' + e + h},s);sv('line',{x1:q.x.toFixed(1),x2:q.x.toFixed(1),y1:Y.toFixed(1),y2:base + 6},m);sv('circle',{cx:q.x.toFixed(1),cy:Y.toFixed(1),r:13,'class':'h'},m);sv('circle',{cx:q.x.toFixed(1),cy:Y.toFixed(1),r:7},m);sv('rect',{x:(q.c - q.w / 2).toFixed(1),y:base + 6,width:q.w.toFixed(1),height:26,rx:9},m);stText(m,q.t,q.c,base + 23.5,'middle','plP');});
var la=vH(T.v[a]),lb=vH(T.v[b]),wa=tw(la,13)/ 2,wb=tw(lb,13)/ 2,ca=Math.max(PL_L + wa,xa - wa + 6),cb=Math.min(W - PL_R - wb,xb),Ya=y(T.v[a])- 18,Yb=y(T.v[b])- 18;if(!(Math.abs(ca - cb)<wa + wb + 6&&Math.abs(Ya - Yb)<15)){stText(s,la,ca,Ya,'middle','plV');}stText(s,lb,cb,Yb,'middle','plV');
PLV={L:L,X:X,box:box,grip:[xa,xb,A,B,base]};
}
function plDraw1(box,T,W,H,small){if(PL===1){plBars(box,T,W,H);}else if(PL===2){plGain(box,T,W,H,small);}else{plGrip(box,T,W,H,small);}}
function plWords(go){
var g=el('div','plR');g.setAttribute('role','group');g.setAttribute('aria-label','보는 기간');
[['12','1년'],['36','3년'],['all','전체'],['fut','앞날']].forEach(function(z){var b=el('button','',z[1]);b.type='button';b.dataset.r=z[0];b.onclick=function(){PS.r=z[0];plReset();buzz(6);go();};g.appendChild(b);});return g;
}
function plWordsPaint(g){var own=!!PS.b;[].forEach.call(g.children,function(b){b.setAttribute('aria-pressed',b.dataset.r===PS.r&&!own?'true':'false');b.classList.toggle('was',b.dataset.r===PS.r&&own);});}
function plLeg(p,box,lose){
box.textContent='';if(!p){return;}[['넣은 돈',p.dep + p.shr,'dep'],[p.mkt<0?'잃은 돈':'번 돈',p.mkt,p.mkt<0?'lose':'win']].forEach(function(z){var c=el('span','plK ' + z[2]);c.appendChild(el('i'));c.appendChild(el('span','',z[0]));c.appendChild(el('b','',z[1]?vSH(z[1]):'0'));box.appendChild(c);});
}
function plNear(cx){var V=PLV;if(!V){return -1;}var x=cx - V.box.getBoundingClientRect().left,r=-1,d=1e9;V.L.forEach(function(k,j){var z=Math.abs(V.X(k,j)- x);if(z<d){d=z;r=k;}});return r;}
function plDown(T,cx){
var k=plNear(cx);if(k<0){return null;}if(PL!==3){return{T:T,a:k,b:k};}
var x=cx - PLV.box.getBoundingClientRect().left,G=PLV.grip,sp=plSpan(T),dA=Math.min(Math.abs(x - G[0]),Math.abs(x - G[2].c)),dB=Math.min(Math.abs(x - G[1]),Math.abs(x - G[3].c)),s=dA<dB?'a':'b';return{T:T,s:s,a:sp[0],b:sp[1],off:G[s==='a'?0:1]- x};
}
function plMove(g,cx){
var T=g.T,k=plNear(cx +(PL===3&&Math.abs(g.off)<40?g.off:0)),I=function(q){return T.all.indexOf(q);};if(k<0){return false;}
if(PL===3){var o=g.s==='a'?g.b:g.a;if(g.s==='a'?I(k)>=I(o):I(k)<=I(o)){k=T.all[I(o)+(g.s==='a'?-1:1)];}if(k===undefined){return false;}if(g.s==='a'){g.a=k;}else{g.b=k;}PS.go=g.s;}else{if(g.b===k&&PS.b){return false;}g.b=k;}
var A=T.dates[g.a],B=T.dates[g.b];if(PL!==3&&g.a===g.b){A='';}else if(I(g.a)>I(g.b)){var z=A;A=B;B=z;}if(PS.a===A&&PS.b===B){return false;}PS.a=A;PS.b=B;buzz(3);return true;
}
function plTap(T,cx){var k=plNear(cx);if(k<0){return;}if(PL===3){var g=plDown(T,cx);g.off=0;plMove(g,cx);PS.go='';return;}if(PS.b===T.dates[k]&&!PS.a){plReset();}else{PS.a='';PS.b=T.dates[k];if(k===T.all[0]){plReset();}}}
function plOn(){return PL>0&&!!HA;}
function plHome(){
var a=$('app');a.dataset.pl=PL||'';if(!PL){return;}var sp=$('hSp'),b=$('plH');
if(!b){b=el('div','plH');b.id='plH';b.appendChild(el('div','plG0'));b.appendChild(el('div','plLg'));b.appendChild(plWords(function(){plHomeSet();}));b.lastChild.addEventListener('pointerdown',function(e){e.stopPropagation();});sp.appendChild(b);}if(!HA){b.hidden=true;return;}b.hidden=false;
var T=plData(),H=(haFold?haFold.ch:240)- 40,lg=PL===2&&H>=138;plDraw1(b.firstChild,T,haW(),Math.max(96,H -(lg?28:0)));b.children[1].hidden=!lg;if(lg){var s=plSpan(T);plLeg(plParts(T,s[0],s[1]),b.children[1]);}plWordsPaint(b.lastChild);plGeo();
}
function plGeo(){var b=$('plH');if(!b||!PL){return;}var q=Math.max(0,1 - FD.p);b.style.setProperty('opacity',Math.max(0,Math.min(1,(q - 0.15)/ 0.6)).toFixed(3));b.style.setProperty('transform','translateY(' +(-(1 - q)*28).toFixed(1)+ 'px)');}
function plHomeSet(rest){
var T=plData(),k=plSpan(T)[1];if(!HA){return;}HA.go=null;HA.k=k;HA.m=T.t[k];plHome();if(rest===false){haSay(k);}else{haRest();}
}
function plSaid(){
if(!PL||!HA||FD.to===1){return;}var T=plData(),s=plSpan(T),d=T.v[s[1]]- T.v[s[0]],n=$('hWhy'),w=plWhen(T,s);n.textContent='';n.appendChild(el('b',hid()?'':cls(d),d?vSH(d):'그대로'));n.appendChild(el('span','plW',w));n.setAttribute('aria-label',w + ' ' +(d?vSH(d):'그대로')+ '. 누르면 통계');$('hNow').hidden=!PS.b;
}
function plStats(how){
var c=$('charts');c.dataset.pl=PL&&!ST.a?PL:'';if(!PL||ST.a){return false;}var T=plData(),b=$('plS');c.removeAttribute('data-e');ST.T=stData();
if(!b){b=el('div','plS');b.id='plS';c.insertBefore(b,$('stBtns'));}ntPaint();if(PL===1&&!PS.b&&!PS.y){PS.y=yearOf(T.dates[T.now]);}
var sp=plStSpan(T),d=T.v[sp[1]]- T.v[sp[0]],hv=$('hV'),to=d?vS(d):'그대로';$('whatT').textContent='통계';$('whatT').style.removeProperty('font-size');$('stTag').textContent='';
if(how==='go'||!hv.textContent){stopRoll(hv);hv.textContent=to;}else if(hv.textContent!==to||hv.__roll){rollText(hv,to,380);}stHvFit(hv,to);[].forEach.call($('heroBox').querySelectorAll('.nts'),function(n){n.classList.remove('off');});
var s=$('hS'),pc=plPct(d,T.v[sp[0]]);s.textContent='';s.appendChild(el('span','hl',PL===1&&sp[4]?sp[4]:plWhen(T,sp)));if(pc){s.appendChild(el('b',cls(d),pc));}$('stNow').hidden=true;
if(PL===1){plYears(b,T,sp,how);}else if(PL===2){plFour(b,T,sp,how);}else{plStair(b,T,sp,how);}return true;
}
function plStSpan(T){if(PL!==1||PS.b){return plSpan(T);}var Y=plYearOf(T,PS.y);return Y?[Y.a,Y.b,true,false,PS.y + '년' +(Y.est?' 예상':'')]:plSpan(T);}
function plMon(d){var p=parts(d);return p.d===1?(p.m===1?{y:p.y - 1,m:12}:{y:p.y,m:p.m - 1}):{y:p.y,m:p.m};}
function plGridOf(T){var o=[],by={};T.all.forEach(function(k,j){if(!j){return;}var q=plMon(T.dates[k]),y=by[q.y];if(!y){y=by[q.y]={y:q.y,a:T.all[j - 1],b:k,m:{},est:plEst(T,k)};o.push(y);}y.b=k;y.d=T.v[k]- T.v[y.a];var c=y.m[q.m]||(y.m[q.m]={a:T.all[j - 1],b:k,m:q.m,y:q.y});c.b=k;c.d=T.v[k]- T.v[c.a];c.est=plEst(T,k);});return o;}
function plYearOf(T,y){return plGridOf(T).filter(function(q){return q.y===y;})[0]||null;}
function plYears(b,T,sp,how){
var G=plGridOf(T).slice(-5),mx=[],ia=T.all.indexOf(sp[0]),ib=T.all.indexOf(sp[1]);G.forEach(function(y){Object.keys(y.m).forEach(function(m){mx.push(Math.abs(y.m[m].d));});});mx.sort(function(u,v){return v - u;});var top=Math.max(1,mx.length>4&&mx[0]>mx[1]*1.8?mx[1]*1.15:mx[0]||1);
b.textContent='';var g=el('div','plYs'),H=Math.max(44,Math.min(84,Math.floor((b.clientHeight - 24 - 44 - Math.min(5,D.assets.length)*40)/ G.length)));g.style.setProperty('--yh',H + 'px');b.appendChild(g);PLV=null;var hits=[];
G.forEach(function(y){
var r=el('div','plYr' +(y.est?' est':'')+(!PS.b&&PS.y===y.y?' on':'')),n=el('button','plYn');n.type='button';n.appendChild(el('b','',y.y%100 + '년'));n.appendChild(el('span',hid()?'':cls(y.d),y.d?vSH(y.d):'0'));n.setAttribute('aria-label',y.y + '년 ' +(y.est?'예상 ':'')+ vSH(y.d));n.onclick=function(){PS.y=y.y;plReset();buzz(6);plStats();};r.appendChild(n);var c=el('div','plYc');r.appendChild(c);
var neg=Object.keys(y.m).some(function(m){return y.m[m].d<0;}),up=neg?0.74:0.92;
for(var m=1;m<=12;m++){var q=y.m[m],z=el('i','plYm');z.style.setProperty('--m',String(m));if(q){var h=Math.max(0.03,Math.min(1,Math.abs(q.d)/ top)),jb=T.all.indexOf(q.b),ja=T.all.indexOf(q.a),on=ja>=ia&&jb<=ib;z.className='plYm has' +(q.d<0?' neg':'')+(q.est?' est':'')+(on?' on':'');z.style.setProperty('--h',(q.d<0?h*(1 - up):h*up).toFixed(3));z.style.setProperty('--z',String(up));hits.push({el:z,q:q,y:y});}else{z.style.setProperty('--z',String(up));}c.appendChild(z);}g.appendChild(r);
});
var mo=el('div','plYr mo');mo.appendChild(el('span','plYn',''));var mc=el('div','plYc');for(var i=1;i<=12;i++){mc.appendChild(el('span','',String(i)));}mo.appendChild(mc);mo.setAttribute('aria-hidden','true');g.appendChild(mo);b.__hit=hits;
plWhy(b,T,sp);if(how==='in'){b.classList.add('enter');}
}
function plWhy(b,T,sp){
var p=plParts(T,sp[0],sp[1]),lg=el('div','plLg'),L=el('div','plLs');plLeg(p,lg);b.appendChild(lg);b.appendChild(L);if(!p){L.appendChild(el('p','stN','이때는 자산별 기록이 없어요'));return;}plRows(L,p.l);
}
function plRows(L,l,H){
l=l.filter(function(x){return Math.round(x.chg);});if(!l.length){L.appendChild(el('p','stN','바뀐 자산이 없어요'));return;}H=H||L.clientHeight;var fit=Math.max(1,Math.floor(H / 36)),cut=l.length>fit,n=cut?fit - 1:l.length,rh=Math.max(36,Math.min(48,Math.floor(H /(cut?fit:l.length)))),mx=l.reduce(function(m,x){return Math.max(m,Math.abs(x.chg),Math.abs(x.dep + x.shr));},1);L.style.setProperty('--rh',rh + 'px');
l.slice(0,n).forEach(function(x){L.appendChild(plRow(x,mx));});if(cut){var s=l.slice(n).reduce(function(t,x){return t + x.chg;},0),r=plRow({rest:l.length - n,chg:s,dep:0,shr:0,mkt:0},mx);r.onclick=function(){popOpen('rest','자산마다',function(body){var q=el('div','plLs all');body.appendChild(q);q.style.setProperty('--rh','44px');l.forEach(function(x){q.appendChild(plRow(x,mx));});});};L.appendChild(r);}
}
function plRow(x,mx){
var b=el('button','plA1' +(x.rest?' rest':'')),nm=x.rest?'나머지 ' + x.rest + '개':nmOf(x.a.name),dep=x.dep + x.shr,w=function(v){return(Math.max(0,v)/ mx*100).toFixed(1)+ '%';};b.type='button';b.appendChild(x.rest?el('i','mk'):aIco(x.a.name));b.appendChild(el('span','nm',nm));var t=el('i','plBr');t.setAttribute('aria-hidden','true');
if(!x.rest){if(x.chg>=0||dep>0){t.appendChild(plSeg('dep',w(Math.min(dep,dep + x.mkt))));t.appendChild(plSeg(x.mkt<0?'lose':'win',w(Math.abs(x.mkt))));}else{t.appendChild(plSeg('lose',w(Math.abs(x.chg))));}}b.appendChild(t);b.appendChild(el('b','am ' +(hid()?'':cls(x.chg)),vSH(x.chg)));
b.setAttribute('aria-label',nm + ' ' + vS(x.chg)+(x.rest?'':', 넣은 돈 ' + vS(dep)+ ', 번 돈 ' + vS(x.mkt)+ '. 누르면 이 자산'));if(!x.rest){b.onclick=function(){if(popKind){popClose(true);}stGo(x.a.name);};}return b;
}
function plSeg(c,w){var i=el('i',c);i.style.setProperty('width',w);return i;}
function plFour(b,T,sp,how){
var W=$('charts').clientWidth,first=!b.querySelector('.plF');if(first){b.textContent='';b.appendChild(el('div','plG0'));b.appendChild(plWords(function(){plStats('r');}));['why','mix','goal'].forEach(function(k){var f=el('section','plF');f.dataset.k=k;var h=el('button','plFh');h.type='button';h.appendChild(el('span','q',''));h.appendChild(el('b','',''));h.appendChild(chevIcon());h.onclick=function(){PS.o=PS.o===k?'':k;buzz(6);guardLater();plStats('open');};f.appendChild(h);f.appendChild(el('div','plFb'));b.appendChild(f);});}
b.dataset.o=PS.o;plWordsPaint(b.children[1]);var F={},H=b.clientHeight,HW=40,hd=44,small=H<470;[].forEach.call(b.querySelectorAll('.plF'),function(f){F[f.dataset.k]=f;f.classList.toggle('open',PS.o===f.dataset.k);f.firstChild.setAttribute('aria-expanded',PS.o===f.dataset.k?'true':'false');});
var body=small?36:60,ch=PS.o?0:Math.max(96,H - HW - 3*(hd + body));b.style.setProperty('--ch',ch + 'px');b.style.setProperty('--fb',body + 'px');var ob=H -(PS.o==='goal'||PS.o==='mix'?0:HW)- 3*hd;b.style.setProperty('--fo',(H - HW - 3*hd)+ 'px');ob=H - HW - 3*hd;
if(ch){plGain(b.firstChild,T,W,ch - 4,true);}else{b.firstChild.textContent='';}
var put=function(k,q,v,c){var h=F[k].firstChild;h.children[0].textContent=q;h.children[1].textContent=v;h.children[1].className=c||'';h.setAttribute('aria-label',q + ' ' + v);F[k].lastChild.textContent='';return F[k].lastChild;};
var p=plParts(T,sp[0],sp[1]),x=put('why','왜 늘었나',p?'':'기록 없음'),d=T.v[sp[1]]- T.v[sp[0]];F.why.firstChild.children[0].textContent=d<0?'왜 줄었나':'왜 늘었나';
if(p){var dep=p.dep + p.shr;F.why.firstChild.children[1].textContent=Math.abs(dep)>=Math.abs(p.mkt)?(dep<0?'돈을 뺐어요':'돈을 넣어서'):p.mkt<0?'값이 내려서':'값이 올라서';if(PS.o==='why'){var lg=el('div','plLg');plLeg(p,lg);x.appendChild(lg);var l=el('div','plLs');x.appendChild(l);plRows(l,p.l,ob - 32);}else{var br=el('div','plB2'),su=Math.max(1,Math.abs(dep)+ Math.abs(p.mkt));br.appendChild(plSeg('dep',(Math.abs(dep)/ su*100).toFixed(1)+ '%'));br.appendChild(plSeg(p.mkt<0?'lose':'win',(Math.abs(p.mkt)/ su*100).toFixed(1)+ '%'));x.appendChild(br);if(!small){var l2=el('div','plLg');plLeg(p,l2);x.appendChild(l2);}}}
plMixIn(put,F,T,sp[1],ob,small);plGoalIn(put,T,ob,small,W);if(how==='in'){b.classList.add('enter');}
}
function plMixIn(put,F,T,k,ob,small){
var V=haVals(T,k),d=T.dates[k],l=!V?[]:allA().map(function(a,i){return{a:a,v:part(a,num(V[i]),d)};}).filter(function(x){return x.v>0;}).sort(function(u,v){return v.v - u.v;}),tot=l.reduce(function(s,x){return s + x.v;},0),pc=shares(l.map(function(x){return x.v;}),tot,100),x=put('mix','어디에 있나',l.length?nmOf(l[0].a.name).replace(/\(.*$/,'')+ ' ' + pc[0]+ '%':'기록 없음');if(!l.length){return;}
var br=el('div','plB2 mix');l.forEach(function(q,i){var z=plSeg('',pc[i]+ '%');z.style.setProperty('--mk','var(--k-' + assetKind(q.a.name)+ ')');br.appendChild(z);});x.appendChild(br);
if(PS.o!=='mix'){if(!small){var g=el('div','plLg');l.slice(0,3).forEach(function(q,i){var c=el('span','plK'),m=el('i');m.style.setProperty('background','var(--k-' + assetKind(q.a.name)+ ')');c.appendChild(m);c.appendChild(el('span','',nmOf(q.a.name).replace(/\(.*$/,'')));c.appendChild(el('b','',pc[i]+ '%'));g.appendChild(c);});x.appendChild(g);}return;}
var L=el('div','plLs'),H=ob - 28,fit=Math.max(1,Math.floor(H / 36)),n=l.length>fit?fit - 1:l.length;L.style.setProperty('--rh',Math.max(36,Math.min(48,Math.floor(H / Math.min(fit,l.length))))+ 'px');x.appendChild(L);var row=function(q,i){return stRow({a:q.a,n:nmOf(q.a.name),v:vF(q.v),p:pc[i]+ '%',go:function(){stGo(q.a.name);}});};l.slice(0,n).forEach(function(q,i){L.appendChild(row(q,i));});
if(n<l.length){var r=l.slice(n);L.appendChild(stRow({n:'나머지 ' + r.length + '개',c:'rest',v:vF(r.reduce(function(s,q){return s + q.v;},0)),p:pc.slice(n).reduce(function(s,q){return s + q;},0)+ '%',go:function(){popOpen('rest','어디에 있나',function(body){var q=el('div','stL all');body.appendChild(q);l.forEach(function(z,i){var y=row(z,i);y.onclick=function(){popClose(true);stGo(z.a.name);};q.appendChild(y);});});}}));}
}
function plGoalIn(put,T,ob,small,W){
futNet=true;var S=futStart(),gl=goalNow(),hit=gl===null?null:futGoal(S),F=PS.o==='goal'?tlData():null;futNet=false;
if(gl===null){var x0=put('goal','목표까지','정하기'),b0=el('button','ghost plGb','목표 정하기');b0.type='button';b0.onclick=openGoal;x0.appendChild(b0);return;}
var pc=Math.max(0,Math.min(100,S.net / gl*100)),done=S.net>=gl,x=put('goal','목표까지',done?'이뤘어요':hit===null?'30년 넘게':futYm(hit)+ '쯤'),br=el('div','plB2 goal');br.appendChild(plSeg('dep',(hid()?0:pc).toFixed(1)+ '%'));x.appendChild(br);
if(!small||F){var g=el('div','plLg two');[['순자산 ' + vH(S.net),hid()?'':Math.floor(pc)+ '%'],['',done?'':vH(gl - S.net)+ ' 남음']].forEach(function(z){var c=el('span','plK');if(z[0]){c.appendChild(el('span','',z[0]));}c.appendChild(el('b','',z[1]));g.appendChild(c);});x.appendChild(g);}
if(!F){return;}var gh=Math.max(110,Math.min(190,ob - 60 - 48 - 2*36)),c=el('div','plG0');x.appendChild(c);plAhead(c,F,W,gh);var n=Math.max(0,Math.floor((ob - 60 - gh - 48)/ 36)),L=el('div','plLs');L.style.setProperty('--rh','36px');x.appendChild(L);F.evs.slice(0,n).forEach(function(e){var r=el('div','plEv');r.appendChild(el('span','',e.n));r.appendChild(el('b','',dnear(new Date(e.t).toISOString().slice(0,10))));L.appendChild(r);});
var b=el('button','ghost plGb','목표 ' + vH(gl)+ ' 고치기');b.type='button';b.onclick=openGoal;x.appendChild(b);
}
function plAhead(box,T,W,H){
var end=T.hit===null?T.t1:Math.min(T.t1,nth1(T.hit,6)),L=T.ah.filter(function(k){return T.t[k]<=end;}),P0=[T.S.t,T.S.net],hi=Math.max(T.gl,T.net[L[L.length - 1]]),lo=T.S.net,g=Math.max(1,hi - lo),top=24,base=H - 24,y,x=function(t){return PL_L +(t - P0[0])/(end - P0[0]||1)*(W - PL_L - PL_R - 8);};lo -=g*0.15;hi +=g*0.05;y=function(v){return top +(hi - v)/(hi - lo)*(base - top);};
var s=plSvg(box,W,H,'지금부터 목표까지'),P=[[x(P0[0]),y(P0[1])]].concat(L.filter(function(k){return T.t[k]>P0[0];}).map(function(k){return[x(T.t[k]),y(T.net[k])];})),Y=y(T.gl);plAxis(s,W,base,top,lo,hi,y,2);sv('line',{x1:PL_L,x2:W,y1:Y.toFixed(1),y2:Y.toFixed(1),'class':'stGl'},s);stText(s,'목표 ' + vH(T.gl),PL_L,Y - 7,'start','plV');sv('path',{d:smooth(P),'class':'plL est'},s);sv('circle',{cx:P[0][0].toFixed(1),cy:P[0][1].toFixed(1),r:6,'class':'plD'},s);if(T.hit!==null){sv('circle',{cx:x(T.hit).toFixed(1),cy:Y.toFixed(1),r:6,'class':'plD est'},s);stText(s,futYm(T.hit),Math.min(W - PL_R - 24,x(T.hit)),H - 5,'middle','plT on');}stText(s,'지금',x(P0[0])+ 4,H - 5,'middle','plT on');
}
function plStair(b,T,sp,how){
var W=$('charts').clientWidth;if(!b.querySelector('.plQ')){b.textContent='';b.appendChild(el('div','plG0'));b.appendChild(plWords(function(){plStats('r');}));b.appendChild(el('div','plQ'));}
var H=b.clientHeight,p=plParts(T,sp[0],sp[1]),l=p?p.l.filter(function(x){return Math.round(x.chg);}):[],ups=l.filter(function(x){return x.chg>0;}),dns=l.filter(function(x){return x.chg<0;}),gh=Math.max(128,Math.min(210,H - 40 - 32 -(Math.max(5,D.assets.length)+ 2)*38)),q=b.children[2];plGrip(b.firstChild,T,W,gh,true);plWordsPaint(b.children[1]);q.textContent='';
if(!p){q.appendChild(el('p','stN','이때는 자산별 기록이 없어요'));return;}var lg=el('div','plLg');plLeg(p,lg);q.appendChild(lg);var L=el('div','plLs');q.appendChild(L);var h=L.clientHeight||H - 40 - gh - 32,fit=Math.max(4,Math.floor(h / 34)),rows=ups.concat(dns),n=rows.length + 2>fit?fit - 3:rows.length,rest=l.slice(n);if(rest.length&&n<rows.length){rows=l.slice(0,n);rows=rows.filter(function(x){return x.chg>0;}).concat([{rest:rest.length,chg:rest.reduce(function(s,x){return s + x.chg;},0),dep:rest.reduce(function(s,x){return s + x.dep;},0),shr:rest.reduce(function(s,x){return s + x.shr;},0),mkt:rest.reduce(function(s,x){return s + x.mkt;},0)}],rows.filter(function(x){return x.chg<0;}));}
L.style.setProperty('--rh',Math.max(34,Math.min(46,Math.floor(h /(rows.length + 2))))+ 'px');var v0=T.v[sp[0]],v1=T.v[sp[1]],c=v0,lo=Math.min(v0,v1),hi=Math.max(v0,v1);rows.forEach(function(x){var dep=x.dep + x.shr;[c + dep,c + x.chg].forEach(function(z){lo=Math.min(lo,z);hi=Math.max(hi,z);});c +=x.chg;});lo=Math.max(0,lo -(hi - lo)*0.18);var X=function(v){return Math.max(0,Math.min(100,(v - lo)/(hi - lo||1)*100));};
var line=function(nm,ic,segs,am,cl,go,k,at){var r=el(go?'button':'div','plSt' +(k||''));if(go){r.type='button';r.onclick=go;}r.appendChild(ic);r.appendChild(el('span','nm',nm));var t=el('i','plTr');t.setAttribute('aria-hidden','true');segs.forEach(function(z){var i=el('i',z[2]);i.style.setProperty('left',Math.min(X(z[0]),X(z[1])).toFixed(2)+ '%');i.style.setProperty('width',Math.max(0.8,Math.abs(X(z[1])- X(z[0]))).toFixed(2)+ '%');t.appendChild(i);});if(at!==undefined){var cn=el('i','cn');cn.style.setProperty('left',X(at).toFixed(2)+ '%');t.appendChild(cn);}r.appendChild(t);r.appendChild(el('b','am ' +(hid()?'':cl),am));L.appendChild(r);},day=function(k){return k===T.now?'지금':futYm(T.t[k]);};
line(day(sp[0]),el('i','mk'),[[lo,v0,'tot was']],vH(v0),'',null,' tt',v0);c=v0;rows.forEach(function(x){var dep=x.dep + x.shr,s=[];if(dep){s.push([c,c + dep,dep<0?'lose':'dep']);}if(Math.round(x.mkt)){s.push([c + dep,c + dep + x.mkt,x.mkt<0?'lose':'win']);}line(x.rest?'나머지 ' + x.rest + '개':nmOf(x.a.name),x.rest?el('i','mk'):aIco(x.a.name),s,vSH(x.chg),cls(x.chg),x.rest?null:function(){stGo(x.a.name);},'',c + x.chg);c +=x.chg;});line(day(sp[1]),el('i','mk'),[[lo,v1,'tot' +(plEst(T,sp[1])?' est':'')]],vH(v1),'',null,' tt');
}
(function(){
if(!window.__pvIsolated){return;}var c=$('charts'),st=null,bar=function(e){return e.target.closest&&e.target.closest('#plS .plYc');},slot=function(cx,cy){var b=$('plS'),r=null,d=1e9;(b&&b.__hit||[]).forEach(function(h){var o=h.el.getBoundingClientRect(),z=Math.abs(o.left + o.width / 2 - cx)+ Math.max(0,Math.abs(o.top + o.height / 2 - cy)- o.height / 2)*3;if(z<d){d=z;r=h;}});return r;};
c.addEventListener('pointerdown',function(e){
if(!PL||ST.a||!e.isPrimary||e.pointerType==='mouse'&&e.button){return;}var y=PL===1&&bar(e),g=PL!==1&&e.target.closest&&e.target.closest('#plS > .plG0');if(!y&&!g){return;}st={id:e.pointerId,x:e.clientX,y:e.clientY,k:y?slot(e.clientX,e.clientY):null,T:plData()};try{c.setPointerCapture(e.pointerId);}catch(x){}
});
c.addEventListener('pointermove',function(e){
if(!st||e.pointerId!==st.id){return;}if(!st.on){if(Math.abs(e.clientX - st.x)<8){return;}st.on=true;if(!st.k){st.g=plDown(st.T,st.x);}}
if(st.k){var h=slot(e.clientX,st.k.el.getBoundingClientRect().top + 4);if(!h){return;}plYSet(st.k,h);return;}if(st.g&&plMove(st.g,e.clientX)){plStats('go');}
});
var up=function(e){if(!st||e.pointerId!==st.id){return;}var q=st;st=null;PS.go='';if(!q.on&&e.type==='pointerup'){buzz(6);if(q.k){plYSet(q.k,q.k,true);}else{plTap(q.T,e.clientX);}}plStats('go');};
c.addEventListener('pointerup',up);c.addEventListener('pointercancel',up);
var plYSet=function(p,q,tap){var T=plData(),a=p.q,b=q.q;if(T.all.indexOf(a.a)>T.all.indexOf(b.a)){var z=a;a=b;b=z;}var A=T.dates[a.a],B=T.dates[b.b];if(PS.a===A&&PS.b===B){if(tap){plReset();}return;}PS.a=A;PS.b=B;PS.y=q.y.y;if(!tap){buzz(3);plStats('go');}};
window.addEventListener('pvplan',function(e){PL=Number(e.detail)||0;prefSet('asset.plan',String(PL));PS={r:'12',a:'',b:'',o:'',y:0,go:''};if($('plS')){$('plS').remove();}var h=$('plH');if(h){h.remove();}if(HA&&mode==='home'){quietHome(-1);haLast();if(FD.to===1&&!chartsOpen){fdGo(0,0,1);}}if(chartsOpen){ST.vw=null;draw('in');}});
window.addEventListener('resize',function(){if(PL&&chartsOpen&&!ST.a){plStats();}});
})();
function latest(){
return fetch('version.json?t=' + Date.now(),{cache:'no-store',credentials:'omit'})
.then(function(r){return r.ok?r.json():null;})
.then(function(j){return(j&&typeof j.version==='number'&&isFinite(j.version))?j:null;})
.catch(function(){return null;});
}
function versions(){var s=D&&D.config&&D.config.app?D.config.app.number:null;return '화면 ' + CLIENT_VERSION +(s?' · 서버 ' + s:'');}
$('updV').textContent='화면 ' + CLIENT_VERSION;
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
latest().then(function(j){if(j&&j.version>CLIENT_VERSION){$('menuBtn').classList.add('new');$('menuBtn').setAttribute('aria-label','메뉴 (새 버전 있음)');$('updBtn').classList.add('new');$('updBtn').querySelector('.mt').textContent='새 버전 받기';}});
if(!cfg.API_URL||!cfg.CLIENT_ID){say('앱 설정이 비어 있어요.','bad');return;}
window.addEventListener('pageshow',function(e){if(e.persisted&&opening(lockMode)){autoBio();}});
if(!useKey()){call({action:'hello'},'bare');}
if(useKey()){load();}
else if(S){showLock('open',load);autoBio();}
if(!S){startGoogle();}
})();
