(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,5072,a=>{var b=a.i(43476),c=a.i(71645),d=a.i(43289);a.s(["f",0,function({text:a,upTo:e}){let f=(0,d.p)(a);return(0,b.jsx)(b.Fragment,{children:(void 0===e?f:(0,d.T)(f,e)).map((a,d)=>a.code?(0,b.jsx)("code",{className:"rounded-[2px] bg-[#2a2440] px-1 font-mono text-[0.9em] text-[#ffe27a] [overflow-wrap:anywhere]",children:a.text},d):(0,b.jsx)(c.Fragment,{children:a.text},d))})}])},25876,a=>{var b=a.i(43476),c=a.i(5072),d=a.i(28746),e=a.i(31009),f=a.i(22016),g=a.i(71645),h=a.i(50395),i=a.i(81602);let j=d.u.conc.key,k=i.b[0].solution;function l({src:a}){let d=(0,g.useMemo)(()=>(0,i.l)(a),[a]);if(!d.ok)return(0,b.jsxs)("p",{className:"border-2 border-[#1a1430] bg-[#f0a0a0] p-2 text-[13px]","data-testid":"cl-verdict",children:["Line ",d.error.line,": ",d.error.message]});let e=(0,i.q)(d.report);return(0,b.jsxs)(b.Fragment,{children:[(0,b.jsx)("p",{className:"border-2 border-[#1a1430] p-2 text-[13px]",style:{background:e.safe?"#9fe0b0":"#f0a0a0"},"data-testid":"cl-verdict",children:(0,b.jsx)(c.f,{text:e.text})}),e.trace.length?(0,b.jsxs)(b.Fragment,{children:[(0,b.jsxs)("p",{className:"font-pixel text-[8px]",children:["SHORTEST BAD SCHEDULE (",e.trace.length," STEPS)"]}),(0,b.jsx)("ol",{className:"list-decimal bg-[#1a1430] py-2 pl-8 pr-2 text-[12px] leading-5 text-[#e6efc8]","data-testid":"cl-trace",children:e.trace.map((a,c)=>(0,b.jsx)("li",{children:a},c))})]}):null]})}a.s(["ConcLab",0,function(){let[a,d]=(0,g.useState)(0),[m,n]=(0,g.useState)({}),[o,p]=(0,g.useState)([]),[q,r]=(0,g.useState)(null);(0,g.useEffect)(()=>{queueMicrotask(()=>{try{let a=JSON.parse(localStorage.getItem(j)??"[]");Array.isArray(a)&&p(a.filter(a=>"string"==typeof a))}catch{}})},[]);let s=a>=0?i.b[a]:null,t=s?s.id:"free",u=m[t]??(s?s.starter:k),v=a=>{d(a),r(null)};return(0,b.jsxs)("main",{className:"mx-auto flex min-h-dvh w-full max-w-3xl flex-col gap-3 px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-[max(1rem,env(safe-area-inset-top))]",children:[(0,b.jsxs)("header",{className:"flex items-center justify-between gap-2",children:[(0,b.jsx)(f.default,{href:"/map",className:"flex min-h-11 items-center font-pixel text-[10px] text-[#ffd0dd] pixel-shadow",children:"◀ MAP"}),(0,b.jsx)("h1",{className:"font-pixel text-sm text-[#ffe27a] pixel-shadow",children:"THREAD LAB"}),(0,b.jsx)("span",{className:"w-12"})]}),(0,b.jsxs)("div",{className:"grid grid-cols-5 gap-1",role:"tablist","aria-label":"Challenges",children:[i.b.map((c,d)=>(0,b.jsxs)("button",{role:"tab","aria-selected":d===a,"data-testid":`clc-${d}`,onClick:()=>v(d),className:`gb-box min-h-11 font-pixel text-[8px] ${d===a?"bg-[#ffe27a]!":""}`,children:[d+1,o.includes(c.id)?"★":""]},c.id)),(0,b.jsx)("button",{role:"tab","aria-selected":a<0,"data-testid":"clc-free",onClick:()=>v(-1),className:`gb-box min-h-11 font-pixel text-[8px] ${a<0?"bg-[#ffe27a]!":""}`,children:"FREE"})]}),(0,b.jsxs)("section",{className:"gb-box flex flex-col gap-2 p-3","aria-label":"Editor",children:[(0,b.jsx)("p",{className:"font-pixel text-[9px] leading-4",children:s?s.title.toUpperCase():"SANDBOX"}),(0,b.jsx)("p",{className:"text-[14px]",children:(0,b.jsx)(c.f,{text:s?s.goal:"Write any program (up to 3 threads). The explorer tries every interleaving."})}),(0,b.jsx)("textarea",{"data-testid":"cl-src","aria-label":"Program",spellCheck:!1,autoCapitalize:"off",autoCorrect:"off",value:u,onChange:a=>{n({...m,[t]:a.target.value}),r(null)},rows:Math.min(22,u.split("\n").length+1),className:"w-full resize-y bg-[#1a1430] p-2 font-mono text-[16px] leading-5 text-[#e6efc8]"}),(0,b.jsxs)("div",{className:"flex gap-2",children:[s?(0,b.jsx)("button",{"data-testid":"cl-check",onClick:()=>{if(!s)return;let a=(0,i.H)(s,u);if(r(a),a.passed&&!o.includes(s.id)){let a=[...o,s.id];p(a);try{localStorage.setItem(j,JSON.stringify(a))}catch{}(0,e.b)(),h.$.solve()}h.$.click()},className:"gb-box min-h-11 flex-1 font-pixel text-[9px]",children:"CHECK"}):null,(0,b.jsx)("button",{"data-testid":"cl-reset",onClick:()=>{let a={...m};delete a[t],n(a),r(null)},className:"gb-box min-h-11 flex-1 font-pixel text-[9px]",children:"RESET"})]}),q?(0,b.jsx)("p",{className:`font-pixel text-[9px] leading-4 ${q.passed?"text-[#2f7a2a]":"text-[#a02040]"}`,"data-testid":"cl-result",children:q.passed?"CLEARED ★":"NOT YET."}):null,s?(0,b.jsxs)("p",{className:"text-[12px] text-[#4a3f6a]",children:["Hint: ",(0,b.jsx)(c.f,{text:s.hint})]}):null,(0,b.jsx)(l,{src:u})]}),(0,b.jsxs)("details",{className:"gb-box p-3 text-[12px]",children:[(0,b.jsx)("summary",{className:"min-h-11 cursor-pointer font-pixel text-[9px] leading-[44px]",children:"LANGUAGE"}),(0,b.jsx)("pre",{className:"overflow-x-auto leading-4",children:`var n = 0        shared integer
sem s = 1       semaphore
spurious        sleepers may wake alone
thread A        start a thread
lock m / unlock m
wait s / post s
cwait c m / signal c / broadcast c
r = x           load   (r, r1, r2...)
x = r           store
x = 5 / x += 1 / r += 1
if a == b goto L / goto L
assert a == b
L:              label`})]})]})}])},81602,a=>{let b={"==":(a,b)=>a===b,"!=":(a,b)=>a!==b,"<":(a,b)=>a<b,"<=":(a,b)=>a<=b,">":(a,b)=>a>b,">=":(a,b)=>a>=b},c=a=>JSON.stringify(Object.entries(a).sort(([a],[b])=>a<b?-1:1)),d=a=>[a.pc.join(","),a.regs.map(c).join("|"),c(a.vars),c(a.locks),c(a.sems),JSON.stringify(a.blocked)].join("#"),e=a=>({pc:[...a.pc],regs:a.regs.map(a=>({...a})),vars:{...a.vars},locks:{...a.locks},sems:{...a.sems},blocked:[...a.blocked]}),f=a=>!a.failure&&!a.deadlock&&!a.truncated&&a.finals.length>0&&!a.starvation,g=/^[A-Za-z_]\w*$/,h=/^r\d*$/,i=["==","!=","<=",">=","<",">"];function j(a){let f=function(a){let b={},c={},d=[],e=!1,f=0,j=a=>({ok:!1,error:{line:f,message:a}}),k=a=>/^-?\d+$/.test(a)?Number(a):null,l=a=>k(a)??(g.test(a)?a:null);for(let m of a.split("\n")){f++;let a=m.replace(/#.*/,"").trim();if(!a)continue;let n=a.split(/\s+/),o=d[d.length-1];if("spurious"===n[0]&&1===n.length){e=!0;continue}if(("var"===n[0]||"sem"===n[0])&&4===n.length&&"="===n[2]){let a=k(n[3]);if(!g.test(n[1])||null===a)return j(`expected "${n[0]} name = number"`);if("sem"===n[0]&&a<0)return j("a semaphore cannot start negative");("var"===n[0]?b:c)[n[1]]=a;continue}if("thread"===n[0]){if(2!==n.length||!g.test(n[1]))return j('expected "thread NAME"');if(d.length>=3)return j("at most 3 threads");if(d.some(a=>a.name===n[1]))return j(`thread ${n[1]} is already defined`);d.push({name:n[1],code:[]});continue}if(!o)return j('start with "thread NAME" before statements');if(o.code.length>=20)return j("at most 20 statements per thread");let p=a=>(o.code.push(a),null),q=a=>void 0!==a&&g.test(a)?a:null,r=null,[s,t,u]=n;if("lock"===s||"unlock"===s){let a=q(t);r=2===n.length&&a?p({op:s,m:a}):`expected "${s} NAME"`}else if("wait"===s||"post"===s){let a=q(t);r=2===n.length&&a?a in c?p({op:s,s:a}):`declare it first: sem ${a} = 1`:`expected "${s} NAME"`}else if("signal"===s||"broadcast"===s){let a=q(t);r=2===n.length&&a?p({op:s,c:a}):`expected "${s} NAME"`}else if("cwait"===s){let a=q(t),b=q(u);r=3===n.length&&a&&b?p({op:"cwait",c:a,m:b}):'expected "cwait COND MUTEX"'}else if("goto"===s){let a=q(t);r=2===n.length&&a?p({op:"jmp",to:a}):'expected "goto LABEL"'}else if("if"===s||"assert"===s){let a=l(n[1]??""),b=n[2],c=l(n[3]??"");if(null!==a&&null!==c&&b&&i.includes(b))if("assert"===s)r=4===n.length?p({op:"assert",a:a,cmp:b,b:c}):'expected "assert a == b"';else{let d=q(n[5]);r=6===n.length&&"goto"===n[4]&&d?p({op:"if",a:a,cmp:b,b:c,to:d}):'expected "if a == b goto LABEL"'}else r=`expected "${s} a == b${"if"===s?" goto L":""}"`}else if(1===n.length&&/^[A-Za-z_]\w*:$/.test(s))r=p({op:"label",name:s.slice(0,-1)});else if(3===n.length&&"="===t&&g.test(s)){let a=l(u);r=null===a?"the right side must be a name or a number":h.test(s)?"string"!=typeof a||h.test(a)?'a register is loaded from a shared variable: "r = x"':p({op:"load",reg:s,v:a}):p("string"==typeof a&&h.test(a)?{op:"store",v:s,reg:a}:{op:"set",v:s,to:a})}else r=3===n.length&&"+="===t&&g.test(s)&&null!==k(u)?p(h.test(s)?{op:"add",reg:s,k:k(u)}:{op:"inc",v:s,k:k(u)}):`cannot read "${a}"`;if(r)return j(r)}if(!d.length)return{ok:!1,error:{line:1,message:"define at least one thread"}};for(let a of d){let b=new Set(a.code.filter(a=>"label"===a.op).map(a=>a.name));for(let c of a.code)if(("if"===c.op||"jmp"===c.op)&&"string"==typeof c.to&&!b.has(c.to))return{ok:!1,error:{line:1,message:`thread ${a.name}: no label "${c.to}"`}};if(b.size!==a.code.filter(a=>"label"===a.op).length)return{ok:!1,error:{line:1,message:`thread ${a.name}: duplicate label`}}}return{ok:!0,program:{vars:b,sems:c,threads:d,spurious:e,maxStates:6e4}}}(a);if(!f.ok)return f;try{return{ok:!0,report:function(a){let f=a.threads.map(a=>(function(a){let b={},c=0;for(let d of a)if("label"!==d.op)c++;else if(d.name in b)throw Error(`duplicate label ${d.name}`);else b[d.name]=c;let d=a=>{if("number"==typeof a)return a;if(!(a in b))throw Error(`unknown label ${a}`);return b[a]},e=[];for(let b of a)"label"!==b.op&&e.push("if"===b.op||"jmp"===b.op?{...b,to:d(b.to)}:b);return e})(a.code)),g=a.threads.map(a=>a.name),h=a.maxStates??2e5,i={pc:f.map(()=>0),regs:f.map(()=>({})),vars:{...a.vars},locks:{},sems:{...a.sems},blocked:f.map(()=>null)},j=(a,b)=>a.pc[b]>=f[b].length,k=(a,b,c)=>"number"==typeof c?c:a.regs[b][c]??a.vars[c]??0,l=new Map,m=(a,b)=>{let c=b?[b]:[];for(let b=a,d=l.get(b);d;d=l.get(b))c.push(d[1]),b=d[0];return c.reverse()},n=d(i),o=new Set([n]),p=[[n,i]],q={states:1,truncated:!1,finals:[]},r=new Map,s=new Map,t=new Map;for(;p.length&&!q.failure;){let i=[];for(let[n,u]of p){let p=!1;for(let c=0;c<f.length&&!q.failure;c++)for(let r of function(c,d){let h=c.blocked[d];if(h){if("cv"===h.k){let b;return a.spurious?[{next:((b=e(c)).blocked[d]={k:"relock",m:h.m},b),label:`${g[d]}: wakes without a signal`}]:[]}if(void 0!==c.locks[h.m])return[];let b=e(c);return b.locks[h.m]=d,b.blocked[d]=null,b.pc[d]++,[{next:b,label:`${g[d]}: re-takes ${h.m} after cond_wait`}]}if(j(c,d))return[];let i=f[d][c.pc[d]],l=`${g[d]}: ${(a=>{switch(a.op){case"lock":return`lock(${a.m})`;case"unlock":return`unlock(${a.m})`;case"wait":return`sem_wait(${a.s})`;case"post":return`sem_post(${a.s})`;case"cwait":return`cond_wait(${a.c}, ${a.m})`;case"signal":return`cond_signal(${a.c})`;case"broadcast":return`cond_broadcast(${a.c})`;case"load":return`${a.reg} = ${a.v}`;case"add":return`${a.reg} += ${a.k}`;case"store":return`${a.v} = ${a.reg}`;case"set":return`${a.v} = ${a.to}`;case"inc":return`${a.v} += ${a.k}`;case"if":return`if (${a.a} ${a.cmp} ${a.b}) goto ${a.to}`;case"jmp":return`goto ${a.to}`;case"assert":return`assert(${a.a} ${a.cmp} ${a.b})`;case"label":return`${a.name}:`}})(i)}`,m=(a,b=!0)=>{let f=e(c);return a(f),b&&f.pc[d]++,{next:f,label:l}};switch(i.op){case"lock":return void 0===c.locks[i.m]?[m(a=>void(a.locks[i.m]=d))]:[];case"unlock":if(c.locks[i.m]!==d)return[{label:l,problem:`${g[d]} unlocks ${i.m} without holding it`}];return[m(a=>void delete a.locks[i.m])];case"wait":return(c.sems[i.s]??0)>0?[m(a=>void a.sems[i.s]--)]:[];case"post":return[m(a=>void(a.sems[i.s]=(a.sems[i.s]??0)+1))];case"cwait":if(c.locks[i.m]!==d)return[{label:l,problem:`${g[d]} calls cond_wait without holding ${i.m}`}];return[m(a=>{delete a.locks[i.m],a.blocked[d]={k:"cv",c:i.c,m:i.m}},!1)];case"signal":case"broadcast":{let a=c.blocked.flatMap((a,b)=>a&&"cv"===a.k&&a.c===i.c?[b]:[]);if(!a.length)return[m(()=>{})];let b=(a,b)=>{let c=a.blocked[b];a.blocked[b]={k:"relock",m:c.m}};if("broadcast"===i.op)return[m(c=>a.forEach(a=>b(c,a)))];return a.map(a=>({...m(c=>b(c,a)),label:`${l} (wakes ${g[a]})`}))}case"load":return[m(a=>void(a.regs[d][i.reg]=c.vars[i.v]??0))];case"add":return[m(a=>void(a.regs[d][i.reg]=(c.regs[d][i.reg]??0)+i.k))];case"store":return[m(a=>void(a.vars[i.v]=c.regs[d][i.reg]??0))];case"set":return[m(a=>void(a.vars[i.v]=k(c,d,i.to)))];case"inc":return[m(a=>void(a.vars[i.v]=(c.vars[i.v]??0)+i.k))];case"if":return[m(a=>void(a.pc[d]=b[i.cmp](k(c,d,i.a),k(c,d,i.b))?i.to:c.pc[d]+1),!1)];case"jmp":return[m(a=>void(a.pc[d]=i.to),!1)];case"assert":if(!b[i.cmp](k(c,d,i.a),k(c,d,i.b)))return[{label:l,problem:i.msg??`assertion failed: ${i.a} ${i.cmp} ${i.b} (${k(c,d,i.a)} vs ${k(c,d,i.b)})`}];return[m(()=>{})]}}(u,c)){if(r.problem){q.failure={message:r.problem,trace:m(n,r.label)};break}p=!0;let b=d(r.next);if(a.fairness&&(t.set(n,u),(s.get(n)??s.set(n,[]).get(n)).push([c,b])),!o.has(b)){if(o.size>=h){q.truncated=!0;continue}o.add(b),l.set(b,[n,r.label]),i.push([b,r.next])}}if(!q.failure&&!p){if(f.every((a,b)=>j(u,b)))r.set(c(u.vars),Object.fromEntries(Object.entries(u.vars).sort(([a],[b])=>a<b?-1:1)));else if(!q.deadlock){let a=f.flatMap((a,b)=>j(u,b)?[]:[g[b]]);q.deadlock={message:`deadlock: ${a.join(", ")} can never move`,trace:m(n)}}}}p=i}if(q.states=o.size,q.finals=[...r.values()],a.fairness&&!q.failure&&!q.truncated){let b=Array.isArray(a.fairness)?a.fairness:g,c=function(a,b,c){let d=new Map,e=new Map,f=new Set,g=[],h=0;for(let i of a.keys()){if(d.has(i))continue;let j=[[i,0]];for(d.set(i,h),e.set(i,h++),g.push(i),f.add(i);j.length;){let i=j[j.length-1],[k,l]=i,m=a.get(k)??[];if(l<m.length){i[1]++;let a=m[l][1];d.has(a)?f.has(a)&&e.set(k,Math.min(e.get(k),d.get(a))):(d.set(a,h),e.set(a,h++),g.push(a),f.add(a),j.push([a,0]));continue}if(j.pop(),j.length){let a=j[j.length-1][0];e.set(a,Math.min(e.get(a),e.get(k)))}if(e.get(k)!==d.get(k))continue;let n=new Set;for(let a="";a!==k;)a=g.pop(),f.delete(a),n.add(a);let o=[...n].flatMap(b=>(a.get(b)??[]).filter(([,a])=>n.has(a)).map(([a])=>a));if(!o.length)continue;let p=new Set(o);if(![...new Set([...n].flatMap(b=>(a.get(b)??[]).map(([a])=>a)))].some(a=>!p.has(a))){for(let a=0;a<c;a++)if(!b(k,a))return{thread:a,key:k}}}}return null}(s,(a,c)=>j(t.get(a),c)||!b.includes(g[c]),f.length);c&&(q.starvation={message:`starvation: ${g[c.thread]} never finishes under a fair schedule`,trace:m(c.key)})}return q}(f.program),program:f.program}}catch(a){return{ok:!1,error:{line:1,message:a instanceof Error?a.message:"cannot run"}}}}function k(a){if(a.failure)return{safe:!1,text:`FAILS: ${a.failure.message}`,trace:a.failure.trace};if(a.deadlock)return{safe:!1,text:`DEADLOCK: ${a.deadlock.message.replace(/^deadlock: /,"")}`,trace:a.deadlock.trace};if(a.truncated)return{safe:!1,text:"Too many states to finish checking. Shrink the program.",trace:[]};let b=a.finals.map(a=>JSON.stringify(a)).join(" or ");return a.finals.length>1?{safe:f(a),text:`No crash or deadlock in ${a.states} states, but the result depends on the schedule: ${b}`,trace:[]}:{safe:f(a),text:`SAFE in all ${a.states} states. Final values: ${b}`,trace:[]}}let l=[{id:"lost-update",title:"Find the missing lock",goal:"Two threads each add 1 to count. Make count always end at 2.",hint:"The read-modify-write must be one critical section.",starter:`var count = 0
thread A
r = count
r += 1
count = r
thread B
r = count
r += 1
count = r`,extra:a=>[...new Set(a.finals.map(a=>a.count??0))].sort((a,b)=>a-b).every(a=>2===a),solution:`var count = 0
thread A
lock m
r = count
r += 1
count = r
unlock m
thread B
lock m
r = count
r += 1
count = r
unlock m`},{id:"mutual-exclusion",title:"Two inside at once",goal:"The assert says only one thread may be in the critical section. Make it hold in every interleaving.",hint:"Guard both the enter and the assert with the same mutex.",starter:`var inside = 0
thread A
inside += 1
assert inside == 1
inside += -1
thread B
inside += 1
assert inside == 1
inside += -1`,solution:`var inside = 0
thread A
lock m
inside += 1
assert inside == 1
inside += -1
unlock m
thread B
lock m
inside += 1
assert inside == 1
inside += -1
unlock m`},{id:"lock-order",title:"The lock-order fix",goal:"A takes a then b, B takes b then a. Remove the deadlock without removing a lock.",hint:"Give every thread the same global order for taking locks.",starter:`thread A
lock a
lock b
unlock b
unlock a
thread B
lock b
lock a
unlock a
unlock b`,solution:`thread A
lock a
lock b
unlock b
unlock a
thread B
lock a
lock b
unlock b
unlock a`},{id:"lost-wakeup",title:"The lost wakeup",goal:"The consumer sleeps on a condition variable but the producer may signal first. Make it finish in every order.",hint:"Sleep only while the condition is still false, and test it under the mutex.",starter:`var ready = 0
thread Producer
lock m
ready = 1
signal c
unlock m
thread Consumer
lock m
cwait c m
assert ready == 1
unlock m`,solution:`var ready = 0
thread Producer
lock m
ready = 1
signal c
unlock m
thread Consumer
lock m
again:
if ready == 1 goto go
cwait c m
goto again
go:
assert ready == 1
unlock m`},{id:"if-vs-while",title:"if is not while",goal:"This consumer rechecks nothing after waking, and sleepers can wake spuriously. Make the assert always true.",hint:"After cwait returns, the condition may still be false: loop back and test it again.",starter:`spurious
var ready = 0
thread Producer
lock m
ready = 1
signal c
unlock m
thread Consumer
lock m
if ready == 1 goto go
cwait c m
go:
assert ready == 1
unlock m`,solution:`spurious
var ready = 0
thread Producer
lock m
ready = 1
signal c
unlock m
thread Consumer
lock m
again:
if ready == 1 goto go
cwait c m
goto again
go:
assert ready == 1
unlock m`},{id:"sem-mutex",title:"A semaphore that is not a mutex",goal:"A semaphore guards the critical section but it starts at the wrong value. Fix it so only one thread is inside.",hint:"A binary semaphore used as a lock starts at 1.",starter:`sem gate = 2
var inside = 0
thread A
wait gate
inside += 1
assert inside == 1
inside += -1
post gate
thread B
wait gate
inside += 1
assert inside == 1
inside += -1
post gate`,solution:`sem gate = 1
var inside = 0
thread A
wait gate
inside += 1
assert inside == 1
inside += -1
post gate
thread B
wait gate
inside += 1
assert inside == 1
inside += -1
post gate`},{id:"rendezvous",title:"Meet in the middle",goal:"Each thread must wait for the other to arrive, but both wait first. Reorder so both finish.",hint:"Announce your own arrival (post) before you wait for the other.",starter:`sem a = 0
sem b = 0
thread A
wait b
post a
thread B
wait a
post b`,solution:`sem a = 0
sem b = 0
thread A
post a
wait b
thread B
post b
wait a`},{id:"early-exit",title:"The forgotten unlock",goal:"A skips its unlock on one path and B then waits forever. Make every path release the mutex.",hint:"Both exits from the critical section need an unlock.",starter:`var flag = 0
thread A
lock m
if flag == 0 goto out
unlock m
out:
flag = 1
thread B
lock m
flag += 1
unlock m`,solution:`var flag = 0
thread A
lock m
if flag == 0 goto out
unlock m
goto end
out:
flag = 1
unlock m
end:
thread B
lock m
flag += 1
unlock m`}];function m(a,b){return`spurious
var ready = 0
thread Producer
${a}
thread Consumer
lock m
${b}
assert ready == 1
unlock m`}let n="thread A\nlock a\nlock b\nunlock b\nunlock a\n",o={"lock-order":[{id:"as-is",label:"Ship it as it is",src:`${n}thread B
lock b
lock a
unlock a
unlock b`},{id:"release",label:"B releases b first",src:`${n}thread B
lock b
lock a
unlock b
unlock a`},{id:"one-gate",label:"Only A takes a gate lock first",src:"thread A\nlock g\nlock a\nlock b\nunlock b\nunlock a\nunlock g\nthread B\nlock b\nlock a\nunlock a\nunlock b"},{id:"order",label:"B takes a, then b",src:`${n}thread B
lock a
lock b
unlock b
unlock a`}],"lost-wakeup":[{id:"as-is",label:"Ship it as it is",src:m("lock m\nready = 1\nsignal c\nunlock m","cwait c m")},{id:"signal-late",label:"Signal after unlock",src:m("lock m\nready = 1\nunlock m\nsignal c","cwait c m")},{id:"if",label:"if (!ready) wait",src:m("lock m\nready = 1\nsignal c\nunlock m","if ready == 1 goto go\ncwait c m\ngo:")},{id:"while",label:"while (!ready) wait",src:m("lock m\nready = 1\nsignal c\nunlock m","again:\nif ready == 1 goto go\ncwait c m\ngoto again\ngo:")}]};a.s(["D",0,o,"H",0,function(a,b){let c=j(b);if(!c.ok)return{passed:!1,message:`line ${c.error.line}: ${c.error.message}`};let d=k(c.report);return d.safe?a.extra&&!a.extra(c.report)?{passed:!1,message:`Safe, but not the goal: ${d.text}`}:{passed:!0,message:d.text}:{passed:!1,message:d.text}},"b",0,l,"l",0,j,"q",0,k],81602)},43289,a=>{function b(a){let b=a.split("`");if(b.length%2==0){let a=b.pop();b[b.length-1]+=`\`${a}`}return b.map((a,b)=>({code:b%2==1,text:a})).filter(a=>""!==a.text)}a.s(["B",0,a=>b(a).map(a=>a.text).join(""),"T",0,function(a,b){let c=[],d=b;for(let b of a){if(d<=0)break;c.push({code:b.code,text:b.text.slice(0,d)}),d-=b.text.length}return c},"p",0,b])}]);})()