(()=>{"use strict";(globalThis.TURBOPACK||(globalThis.TURBOPACK=[])).push(["object"==typeof document?document.currentScript:void 0,15089,a=>{a.s(["X",0,[{id:"basics",n:1,name:"Bootstrap Gym",chapter:"OS basics",type:"io",topics:["Kernel vs user mode","System calls","Interrupts and traps","Kernel designs","Booting"],boss:{name:"Trapjaw",blurb:"A gatekeeper that snaps shut on every illegal instruction and drags it into kernel mode."},trainer:{name:"Syscallow",blurb:"A courier swallow that flies requests from user mode to the kernel. The wax seal on its letter is the system-call number.",retreats:"flaps back to its perch",holdsOn:"is still flying"},badge:"Boot Badge",ramp:["#3b2a6e","#5b49a8","#8a7ad8","#c4b8ff"]},{id:"processes",n:2,name:"Fork Grove Gym",chapter:"Processes and threads",type:"process",topics:["PCB and process states","Context switch","fork / exec / wait","Threads","IPC"],boss:{name:"Hydrafork",blurb:"Every head it loses calls fork(). Count the children before they count you."},trainer:{name:"Forkupine",blurb:"A grove porcupine whose quills split in two at every tip. Each new quill gets a PID tag of its own: the parent's fork() returns that number, the quill's returns 0.",retreats:"curls up under its quills",holdsOn:"is still bristling"},badge:"Fork Badge",ramp:["#0f5a55","#178f84","#3cc9b5","#9af2e2"]},{id:"scheduling",n:3,name:"Clocktower Gym",chapter:"CPU scheduling",type:"scheduler",topics:["Criteria and FCFS","SJF and SRTF","Priority and aging","Round Robin","MLFQ"],boss:{name:"Chronogolem",blurb:"A golem of gears that hands out time slices, and takes them back on the tick."},trainer:{name:"Tortick",blurb:"A slow tortoise whose shell is a clock face cut into four time slices. Its hand moves one slice per tick, and only the job in the lit slice may run: everyone gets a turn, nobody gets two in a row.",retreats:"pulls back into its shell",holdsOn:"is still ticking"},badge:"Quantum Badge",ramp:["#7a3d0c","#b8641a","#e89a2c","#ffd77a"]},{id:"sync",n:4,name:"Mutex Marsh Gym",chapter:"Synchronization",type:"sync",topics:["Race conditions","Peterson's algorithm","Mutexes and semaphores","Monitors","Classic problems"],boss:{name:"Mutexa",blurb:"A lock-serpent coiled round the critical section. Only one may pass at a time."},trainer:{name:"Semafrog",blurb:"A marsh frog with a railway signal on its head and three lamps on its belly, one per free permit. Every wait() puts a lamp out; at none the arm drops to STOP and the next caller has to sleep until someone signals.",retreats:"hops back into the reeds",holdsOn:"is still croaking"},badge:"Lock Badge",ramp:["#6a1a52","#a02a7c","#e05aa8","#ffaedb"]},{id:"deadlocks",n:5,name:"Gridlock Gym",chapter:"Deadlocks",type:"sync",topics:["Coffman conditions","Resource-allocation graphs","Prevention and avoidance","Banker's algorithm","Recovery"],boss:{name:"Deadlocrab",blurb:"Each claw holds what the other one wants. Neither will ever let go."},trainer:{name:"Cyclowl",blurb:"A round owl with a ring of wait-for arrows chasing round in each eye. One talon clamps a key it will never release while the other reaches for the next: hold and wait, round and round.",retreats:"flutters up into the rafters",holdsOn:"is still staring"},badge:"Banker Badge",ramp:["#6e1414","#a82a20","#e0533a","#ff9c7a"]},{id:"memory",n:6,name:"Heap Harbor Gym",chapter:"Memory management",type:"memory",topics:["Contiguous allocation","Fragmentation","Paging and address translation","TLB and EAT","Segmentation"],boss:{name:"Heapotamus",blurb:"It swallows whole blocks and leaves the gaps behind."},trainer:{name:"Pagolin",blurb:"A stout pangolin armoured in a tiled page table: every square plate maps to a frame, and one glows gold, the page it is translating right now. The tan belly is the only part that is not mapped.",retreats:"rolls off along the dock",holdsOn:"is still glowing"},badge:"Frame Badge",ramp:["#173c78","#2a62b8","#4f93e8","#a6d0ff"]},{id:"virtual",n:7,name:"Swapwood Gym",chapter:"Virtual memory",type:"memory",topics:["Demand paging","FIFO, LRU, Optimal, Clock","Belady's anomaly","Thrashing","Working sets"],boss:{name:"Thrashmoth",blurb:"Drawn to the light of a full frame table, it faults faster than you can swap."},trainer:{name:"Swaploth",blurb:"A drowsy sloth that keeps its working set in its lap as a stack of page cards. Every beat it lifts the top card away, the victim page going out to disk, and slides a fresh one in. Its heavy lids are the only thing that never page-faults.",retreats:"drifts off into the branches",holdsOn:"is still holding the stack"},badge:"Victim Badge",ramp:["#3a1c6e","#5e32a8","#9466e0","#d2b8ff"]},{id:"storage",n:8,name:"Platter Peak Gym",chapter:"Storage and file systems",type:"storage",topics:["File allocation","Inodes","Journaling","RAID levels","Disk scheduling"],boss:{name:"Diskraken",blurb:"Its tentacles sweep the platters: SCAN to the end, then all the way back."},trainer:{name:"Seekmole",blurb:"A near-blind mole that wears a spinning disk platter on its belly. A red read-head arm sweeps in and out across the tracks and the mole twitches its snout after it: seek, settle, read. Ask for the farthest cylinder first and it still takes the long way round.",retreats:"burrows back into the mound",holdsOn:"is still seeking"},badge:"Inode Badge",ramp:["#2c4a14","#4a7a1e","#7cb83a","#c4ec7a"]},{id:"interview",n:9,name:"Kernel Summit",chapter:"Interview gauntlet",type:"process",topics:["Process vs thread","Page faults","Mutex vs semaphore","malloc and copy-on-write","epoll"],boss:{name:"Kernelord",blurb:"The final interviewer. It has heard every answer, and it wants to know why."},badge:"Root Badge",ramp:["#5a4410","#9a7418","#d8a828","#fff0a0"]},{id:"linux",n:10,name:"Ringwind Gym",chapter:"Modern Linux internals",type:"io",topics:["Page cache and mmap","Reclaim and the OOM killer","NUMA and huge pages","eBPF and sched_ext","epoll and io_uring"],boss:{name:"Ringwyrm",blurb:"A wyrm coiled in two shared rings: it submits a hundred requests in one breath, and the answers come back out of order."},trainer:{name:"Epollet",blurb:"A chameleon whose eye turrets swivel on their own, one per watched descriptor. It never polls them one by one: it curls its ringed tail and waits until the kernel says which eye saw something move.",retreats:"slips back into the reeds",holdsOn:"is still watching"},badge:"Ring Badge",ramp:["#0e4a5c","#1a7a94","#38b4d2","#9ae6f5"]},{id:"lockfree",n:11,name:"Fence Foundry Gym",chapter:"Memory model and lock-free",type:"io",topics:["Memory ordering","Cache coherence and false sharing","CAS and ABA","RCU and hazard pointers","Futex"],boss:{name:"Fencemantis",blurb:"A mantis whose two scythe arms are the halves of a fence: nothing crosses between them out of order, and it strikes whenever a compare-and-swap loses."},trainer:{name:"Casbee",blurb:"A round bee whose banded abdomen is one cache line. It stings only if the value is still the one it remembers, and otherwise circles back and tries again.",retreats:"buzzes back to its hive",holdsOn:"is still circling"},badge:"Fence Badge",ramp:["#3a1c66","#6a44a0","#a070e0","#e0c8ff"]},{id:"isolation",n:12,name:"Sandbox Citadel Gym",chapter:"Isolation and OS security",type:"io",topics:["seccomp","Capabilities","Namespaces and container escapes","Meltdown, Spectre and KASLR","MAC, secure boot and the TPM"],boss:{name:"Sandwraith",blurb:"A hooded phantom in three nested cloaks, one per namespace, with a barred chest that filters every call. Its great key opens only what a rule names."},trainer:{name:"Capfox",blurb:"A small teal fox carrying a capability badge and a padlock on its tail. It holds only the few powers it was handed, and drops the rest before it acts.",retreats:"slips back into its sandbox",holdsOn:"is still holding its badge"},badge:"Sandbox Badge",ramp:["#0e3a3a","#1f7068","#3ab0a0","#9ff0dc"]}],"x",0,"interview"])},50395,a=>{let b=null,c=null,d=null,e=null;function f(){if(!b){let a=window.AudioContext||window.webkitAudioContext;if(!a)return null;(c=(b=new a).createGain()).gain.value=.6,c.connect(b.destination),(d=b.createGain()).gain.value=.22,d.connect(c);let f=(e=b.createBuffer(1,b.sampleRate,b.sampleRate)).getChannelData(0);for(let a=0;a<f.length;a++)f[a]=2*Math.random()-1}return"suspended"===b.state&&b.resume(),b}function g(a,b,d={}){let e=f();if(!e||!c)return;let h=e.currentTime+(d.delay??0),i=e.createOscillator(),j=e.createGain();i.type=d.type??"sine",i.frequency.setValueAtTime(a,h),d.slide&&i.frequency.exponentialRampToValueAtTime(Math.max(20,a*d.slide),h+b),j.gain.setValueAtTime(1e-4,h),j.gain.exponentialRampToValueAtTime(d.gain??.2,h+.01),j.gain.exponentialRampToValueAtTime(1e-4,h+b),i.connect(j).connect(d.dest??c),i.start(h),i.stop(h+b+.05)}function h(a,b={}){let d=f();if(!d||!c||!e)return;let g=d.currentTime+(b.delay??0),i=d.createBufferSource();i.buffer=e;let j=d.createBiquadFilter();j.type="bandpass",j.frequency.setValueAtTime(b.freq??1200,g),b.sweep&&j.frequency.exponentialRampToValueAtTime(b.sweep,g+a),j.Q.value=b.q??.8;let k=d.createGain();k.gain.setValueAtTime(b.gain??.3,g),k.gain.exponentialRampToValueAtTime(1e-4,g+a),i.connect(j).connect(k).connect(c),i.start(g),i.stop(g+a+.05)}a.s(["f",0,{unlock(){f()},click(){g(880,.06,{type:"square",gain:.05})},blip(){g(1200,.02,{type:"square",gain:.018})},levelUp(){[659,784,988,1319].forEach((a,b)=>g(a,.18,{type:"square",gain:.06,delay:.08*b}))},hover(){g(1400,.03,{type:"sine",gain:.025})},card(){g(660,.08,{type:"triangle",gain:.08,slide:1.5})},charge(){g(180,.6,{type:"sawtooth",gain:.05,slide:4}),h(.6,{gain:.05,freq:400,sweep:3e3})},cast(a){let b={process:880,scheduler:660,sync:520,memory:330,storage:147,io:990}[a];g(b,.35,{type:"sawtooth",gain:.09,slide:.5}),g(1.5*b,.3,{type:"square",gain:.04,slide:.6,delay:.03}),h(.25,{gain:.12,freq:2500,sweep:500})},hit(a=!1){g(a?70:90,.35,{type:"sine",gain:.5,slide:.4}),h(.22,{gain:a?.5:.32,freq:900,sweep:150}),a&&g(1760,.3,{type:"triangle",gain:.08,slide:.5,delay:.02})},hurt(){g(160,.3,{type:"square",gain:.12,slide:.35}),h(.2,{gain:.25,freq:600,sweep:120})},miss(){g(330,.25,{type:"triangle",gain:.1,slide:.5}),g(247,.3,{type:"triangle",gain:.08,slide:.5,delay:.1})},error(){g(200,.12,{type:"square",gain:.08}),g(150,.2,{type:"square",gain:.08,delay:.12})},victory(){[523,659,784,1047].forEach((a,b)=>g(a,.4,{type:"triangle",gain:.12,delay:.12*b})),g(1047,1.2,{type:"sine",gain:.08,delay:.5})},defeat(){[392,330,262,196].forEach((a,b)=>g(a,.5,{type:"sawtooth",gain:.06,delay:.2*b}))},unlockDex(){g(1318,.15,{type:"sine",gain:.08}),g(1760,.3,{type:"sine",gain:.08,delay:.1})}}])},81602,a=>{let b={"==":(a,b)=>a===b,"!=":(a,b)=>a!==b,"<":(a,b)=>a<b,"<=":(a,b)=>a<=b,">":(a,b)=>a>b,">=":(a,b)=>a>=b},c=a=>JSON.stringify(Object.entries(a).sort(([a],[b])=>a<b?-1:1)),d=a=>[a.pc.join(","),a.regs.map(c).join("|"),c(a.vars),c(a.locks),c(a.sems),JSON.stringify(a.blocked)].join("#"),e=a=>({pc:[...a.pc],regs:a.regs.map(a=>({...a})),vars:{...a.vars},locks:{...a.locks},sems:{...a.sems},blocked:[...a.blocked]}),f=a=>!a.failure&&!a.deadlock&&!a.truncated&&a.finals.length>0&&!a.starvation,g=/^[A-Za-z_]\w*$/,h=/^r\d*$/,i=["==","!=","<=",">=","<",">"];function j(a){let f=function(a){let b={},c={},d=[],e=!1,f=0,j=a=>({ok:!1,error:{line:f,message:a}}),k=a=>/^-?\d+$/.test(a)?Number(a):null,l=a=>k(a)??(g.test(a)?a:null);for(let m of a.split("\n")){f++;let a=m.replace(/#.*/,"").trim();if(!a)continue;let n=a.split(/\s+/),o=d[d.length-1];if("spurious"===n[0]&&1===n.length){e=!0;continue}if(("var"===n[0]||"sem"===n[0])&&4===n.length&&"="===n[2]){let a=k(n[3]);if(!g.test(n[1])||null===a)return j(`expected "${n[0]} name = number"`);if("sem"===n[0]&&a<0)return j("a semaphore cannot start negative");("var"===n[0]?b:c)[n[1]]=a;continue}if("thread"===n[0]){if(2!==n.length||!g.test(n[1]))return j('expected "thread NAME"');if(d.length>=3)return j("at most 3 threads");if(d.some(a=>a.name===n[1]))return j(`thread ${n[1]} is already defined`);d.push({name:n[1],code:[]});continue}if(!o)return j('start with "thread NAME" before statements');if(o.code.length>=20)return j("at most 20 statements per thread");let p=a=>(o.code.push(a),null),q=a=>void 0!==a&&g.test(a)?a:null,r=null,[s,t,u]=n;if("lock"===s||"unlock"===s){let a=q(t);r=2===n.length&&a?p({op:s,m:a}):`expected "${s} NAME"`}else if("wait"===s||"post"===s){let a=q(t);r=2===n.length&&a?a in c?p({op:s,s:a}):`declare it first: sem ${a} = 1`:`expected "${s} NAME"`}else if("signal"===s||"broadcast"===s){let a=q(t);r=2===n.length&&a?p({op:s,c:a}):`expected "${s} NAME"`}else if("cwait"===s){let a=q(t),b=q(u);r=3===n.length&&a&&b?p({op:"cwait",c:a,m:b}):'expected "cwait COND MUTEX"'}else if("goto"===s){let a=q(t);r=2===n.length&&a?p({op:"jmp",to:a}):'expected "goto LABEL"'}else if("if"===s||"assert"===s){let a=l(n[1]??""),b=n[2],c=l(n[3]??"");if(null!==a&&null!==c&&b&&i.includes(b))if("assert"===s)r=4===n.length?p({op:"assert",a:a,cmp:b,b:c}):'expected "assert a == b"';else{let d=q(n[5]);r=6===n.length&&"goto"===n[4]&&d?p({op:"if",a:a,cmp:b,b:c,to:d}):'expected "if a == b goto LABEL"'}else r=`expected "${s} a == b${"if"===s?" goto L":""}"`}else if(1===n.length&&/^[A-Za-z_]\w*:$/.test(s))r=p({op:"label",name:s.slice(0,-1)});else if(3===n.length&&"="===t&&g.test(s)){let a=l(u);r=null===a?"the right side must be a name or a number":h.test(s)?"string"!=typeof a||h.test(a)?'a register is loaded from a shared variable: "r = x"':p({op:"load",reg:s,v:a}):p("string"==typeof a&&h.test(a)?{op:"store",v:s,reg:a}:{op:"set",v:s,to:a})}else r=3===n.length&&"+="===t&&g.test(s)&&null!==k(u)?p(h.test(s)?{op:"add",reg:s,k:k(u)}:{op:"inc",v:s,k:k(u)}):`cannot read "${a}"`;if(r)return j(r)}if(!d.length)return{ok:!1,error:{line:1,message:"define at least one thread"}};for(let a of d){let b=new Set(a.code.filter(a=>"label"===a.op).map(a=>a.name));for(let c of a.code)if(("if"===c.op||"jmp"===c.op)&&"string"==typeof c.to&&!b.has(c.to))return{ok:!1,error:{line:1,message:`thread ${a.name}: no label "${c.to}"`}};if(b.size!==a.code.filter(a=>"label"===a.op).length)return{ok:!1,error:{line:1,message:`thread ${a.name}: duplicate label`}}}return{ok:!0,program:{vars:b,sems:c,threads:d,spurious:e,maxStates:6e4}}}(a);if(!f.ok)return f;try{return{ok:!0,report:function(a){let f=a.threads.map(a=>(function(a){let b={},c=0;for(let d of a)if("label"!==d.op)c++;else if(d.name in b)throw Error(`duplicate label ${d.name}`);else b[d.name]=c;let d=a=>{if("number"==typeof a)return a;if(!(a in b))throw Error(`unknown label ${a}`);return b[a]},e=[];for(let b of a)"label"!==b.op&&e.push("if"===b.op||"jmp"===b.op?{...b,to:d(b.to)}:b);return e})(a.code)),g=a.threads.map(a=>a.name),h=a.maxStates??2e5,i={pc:f.map(()=>0),regs:f.map(()=>({})),vars:{...a.vars},locks:{},sems:{...a.sems},blocked:f.map(()=>null)},j=(a,b)=>a.pc[b]>=f[b].length,k=(a,b,c)=>"number"==typeof c?c:a.regs[b][c]??a.vars[c]??0,l=new Map,m=(a,b)=>{let c=b?[b]:[];for(let b=a,d=l.get(b);d;d=l.get(b))c.push(d[1]),b=d[0];return c.reverse()},n=d(i),o=new Set([n]),p=[[n,i]],q={states:1,truncated:!1,finals:[]},r=new Map,s=new Map,t=new Map;for(;p.length&&!q.failure;){let i=[];for(let[n,u]of p){let p=!1;for(let c=0;c<f.length&&!q.failure;c++)for(let r of function(c,d){let h=c.blocked[d];if(h){if("cv"===h.k){let b;return a.spurious?[{next:((b=e(c)).blocked[d]={k:"relock",m:h.m},b),label:`${g[d]}: wakes without a signal`}]:[]}if(void 0!==c.locks[h.m])return[];let b=e(c);return b.locks[h.m]=d,b.blocked[d]=null,b.pc[d]++,[{next:b,label:`${g[d]}: re-takes ${h.m} after cond_wait`}]}if(j(c,d))return[];let i=f[d][c.pc[d]],l=`${g[d]}: ${(a=>{switch(a.op){case"lock":return`lock(${a.m})`;case"unlock":return`unlock(${a.m})`;case"wait":return`sem_wait(${a.s})`;case"post":return`sem_post(${a.s})`;case"cwait":return`cond_wait(${a.c}, ${a.m})`;case"signal":return`cond_signal(${a.c})`;case"broadcast":return`cond_broadcast(${a.c})`;case"load":return`${a.reg} = ${a.v}`;case"add":return`${a.reg} += ${a.k}`;case"store":return`${a.v} = ${a.reg}`;case"set":return`${a.v} = ${a.to}`;case"inc":return`${a.v} += ${a.k}`;case"if":return`if (${a.a} ${a.cmp} ${a.b}) goto ${a.to}`;case"jmp":return`goto ${a.to}`;case"assert":return`assert(${a.a} ${a.cmp} ${a.b})`;case"label":return`${a.name}:`}})(i)}`,m=(a,b=!0)=>{let f=e(c);return a(f),b&&f.pc[d]++,{next:f,label:l}};switch(i.op){case"lock":return void 0===c.locks[i.m]?[m(a=>void(a.locks[i.m]=d))]:[];case"unlock":if(c.locks[i.m]!==d)return[{label:l,problem:`${g[d]} unlocks ${i.m} without holding it`}];return[m(a=>void delete a.locks[i.m])];case"wait":return(c.sems[i.s]??0)>0?[m(a=>void a.sems[i.s]--)]:[];case"post":return[m(a=>void(a.sems[i.s]=(a.sems[i.s]??0)+1))];case"cwait":if(c.locks[i.m]!==d)return[{label:l,problem:`${g[d]} calls cond_wait without holding ${i.m}`}];return[m(a=>{delete a.locks[i.m],a.blocked[d]={k:"cv",c:i.c,m:i.m}},!1)];case"signal":case"broadcast":{let a=c.blocked.flatMap((a,b)=>a&&"cv"===a.k&&a.c===i.c?[b]:[]);if(!a.length)return[m(()=>{})];let b=(a,b)=>{let c=a.blocked[b];a.blocked[b]={k:"relock",m:c.m}};if("broadcast"===i.op)return[m(c=>a.forEach(a=>b(c,a)))];return a.map(a=>({...m(c=>b(c,a)),label:`${l} (wakes ${g[a]})`}))}case"load":return[m(a=>void(a.regs[d][i.reg]=c.vars[i.v]??0))];case"add":return[m(a=>void(a.regs[d][i.reg]=(c.regs[d][i.reg]??0)+i.k))];case"store":return[m(a=>void(a.vars[i.v]=c.regs[d][i.reg]??0))];case"set":return[m(a=>void(a.vars[i.v]=k(c,d,i.to)))];case"inc":return[m(a=>void(a.vars[i.v]=(c.vars[i.v]??0)+i.k))];case"if":return[m(a=>void(a.pc[d]=b[i.cmp](k(c,d,i.a),k(c,d,i.b))?i.to:c.pc[d]+1),!1)];case"jmp":return[m(a=>void(a.pc[d]=i.to),!1)];case"assert":if(!b[i.cmp](k(c,d,i.a),k(c,d,i.b)))return[{label:l,problem:i.msg??`assertion failed: ${i.a} ${i.cmp} ${i.b} (${k(c,d,i.a)} vs ${k(c,d,i.b)})`}];return[m(()=>{})]}}(u,c)){if(r.problem){q.failure={message:r.problem,trace:m(n,r.label)};break}p=!0;let b=d(r.next);if(a.fairness&&(t.set(n,u),(s.get(n)??s.set(n,[]).get(n)).push([c,b])),!o.has(b)){if(o.size>=h){q.truncated=!0;continue}o.add(b),l.set(b,[n,r.label]),i.push([b,r.next])}}if(!q.failure&&!p){if(f.every((a,b)=>j(u,b)))r.set(c(u.vars),Object.fromEntries(Object.entries(u.vars).sort(([a],[b])=>a<b?-1:1)));else if(!q.deadlock){let a=f.flatMap((a,b)=>j(u,b)?[]:[g[b]]);q.deadlock={message:`deadlock: ${a.join(", ")} can never move`,trace:m(n)}}}}p=i}if(q.states=o.size,q.finals=[...r.values()],a.fairness&&!q.failure&&!q.truncated){let b=Array.isArray(a.fairness)?a.fairness:g,c=function(a,b,c){let d=new Map,e=new Map,f=new Set,g=[],h=0;for(let i of a.keys()){if(d.has(i))continue;let j=[[i,0]];for(d.set(i,h),e.set(i,h++),g.push(i),f.add(i);j.length;){let i=j[j.length-1],[k,l]=i,m=a.get(k)??[];if(l<m.length){i[1]++;let a=m[l][1];d.has(a)?f.has(a)&&e.set(k,Math.min(e.get(k),d.get(a))):(d.set(a,h),e.set(a,h++),g.push(a),f.add(a),j.push([a,0]));continue}if(j.pop(),j.length){let a=j[j.length-1][0];e.set(a,Math.min(e.get(a),e.get(k)))}if(e.get(k)!==d.get(k))continue;let n=new Set;for(let a="";a!==k;)a=g.pop(),f.delete(a),n.add(a);let o=[...n].flatMap(b=>(a.get(b)??[]).filter(([,a])=>n.has(a)).map(([a])=>a));if(!o.length)continue;let p=new Set(o);if(![...new Set([...n].flatMap(b=>(a.get(b)??[]).map(([a])=>a)))].some(a=>!p.has(a))){for(let a=0;a<c;a++)if(!b(k,a))return{thread:a,key:k}}}}return null}(s,(a,c)=>j(t.get(a),c)||!b.includes(g[c]),f.length);c&&(q.starvation={message:`starvation: ${g[c.thread]} never finishes under a fair schedule`,trace:m(c.key)})}return q}(f.program),program:f.program}}catch(a){return{ok:!1,error:{line:1,message:a instanceof Error?a.message:"cannot run"}}}}function k(a){if(a.failure)return{safe:!1,text:`FAILS: ${a.failure.message}`,trace:a.failure.trace};if(a.deadlock)return{safe:!1,text:`DEADLOCK: ${a.deadlock.message.replace(/^deadlock: /,"")}`,trace:a.deadlock.trace};if(a.truncated)return{safe:!1,text:"Too many states to finish checking. Shrink the program.",trace:[]};let b=a.finals.map(a=>JSON.stringify(a)).join(" or ");return a.finals.length>1?{safe:f(a),text:`No crash or deadlock in ${a.states} states, but the result depends on the schedule: ${b}`,trace:[]}:{safe:f(a),text:`SAFE in all ${a.states} states. Final values: ${b}`,trace:[]}}let l=[{id:"lost-update",title:"Find the missing lock",goal:"Two threads each add 1 to count. Make count always end at 2.",hint:"The read-modify-write must be one critical section.",starter:`var count = 0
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
unlock a`}],"lost-wakeup":[{id:"as-is",label:"Ship it as it is",src:m("lock m\nready = 1\nsignal c\nunlock m","cwait c m")},{id:"signal-late",label:"Signal after unlock",src:m("lock m\nready = 1\nunlock m\nsignal c","cwait c m")},{id:"if",label:"if (!ready) wait",src:m("lock m\nready = 1\nsignal c\nunlock m","if ready == 1 goto go\ncwait c m\ngo:")},{id:"while",label:"while (!ready) wait",src:m("lock m\nready = 1\nsignal c\nunlock m","again:\nif ready == 1 goto go\ncwait c m\ngoto again\ngo:")}]};a.s(["D",0,o,"H",0,function(a,b){let c=j(b);if(!c.ok)return{passed:!1,message:`line ${c.error.line}: ${c.error.message}`};let d=k(c.report);return d.safe?a.extra&&!a.extra(c.report)?{passed:!1,message:`Safe, but not the goal: ${d.text}`}:{passed:!0,message:d.text}:{passed:!1,message:d.text}},"b",0,l,"l",0,j,"q",0,k],81602)},22016,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={default:function(){return r},useLinkStatus:function(){return t}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=a.r(90809),g=a.r(43476),h=f._(a.r(71645)),i=a.r(95057),j=a.r(8372),k=a.r(18581),l=a.r(18967),m=a.r(5550),n=a.r(88540),o=a.r(91949),p=a.r(73668),q=a.r(9396);function r(b){var c;let d,e,f,r,[t,u]=(0,h.useOptimistic)(o.IDLE_LINK_STATUS),v=(0,h.useRef)(null),{href:w,as:x,children:y,prefetch:z=null,passHref:A,replace:B,shallow:C,scroll:D,onClick:E,onMouseEnter:F,onTouchStart:G,legacyBehavior:H=!1,onNavigate:I,transitionTypes:J,ref:K,unstable_dynamicOnHover:L,...M}=b;d=y,H&&("string"==typeof d||"number"==typeof d)&&(d=(0,g.jsx)("a",{children:d}));let N=h.default.useContext(j.AppRouterContext),O=!1!==z;switch(z){case!0:case"prefetch":e=q.AppStage.Prefetch;break;case"navigation":e=q.AppStage.Navigation;break;default:e=q.AppStage.Shell}let P="string"==typeof(c=x||w)?c:(0,i.formatUrl)(c);if(H){if(d?.$$typeof===Symbol.for("react.lazy"))throw Error("`<Link legacyBehavior>` received a direct child that is either a Server Component, or JSX that was loaded with React.lazy(). This is not supported. Either remove legacyBehavior, or make the direct child a Client Component that renders the Link's `<a>` tag.");f=h.default.Children.only(d)}let Q=H?f&&"object"==typeof f&&f.ref:K,R,S=h.default.useCallback(a=>(null!==N&&(v.current=(0,o.mountLinkInstance)(a,P,N,e,O,u,R)),()=>{v.current&&((0,o.unmountLinkForCurrentNavigation)(v.current),v.current=null),(0,o.unmountPrefetchableInstance)(a)}),[O,P,N,e,u,R]),T={ref:(0,k.useMergedRef)(S,Q),onClick(b){H||"function"!=typeof E||E(b),H&&f.props&&"function"==typeof f.props.onClick&&f.props.onClick(b),!N||b.defaultPrevented||function(b,c,d,e,f,g,h,i="none"){if("u">typeof window){let j,{nodeName:k}=b.currentTarget;if("A"===k.toUpperCase()&&((j=b.currentTarget.getAttribute("target"))&&"_self"!==j||b.metaKey||b.ctrlKey||b.shiftKey||b.altKey||b.nativeEvent&&2===b.nativeEvent.which)||b.currentTarget.hasAttribute("download"))return;if(!(0,p.isLocalURL)(c)){e&&(b.preventDefault(),location.replace(c));return}if(b.preventDefault(),g){let a=!1;if(g({preventDefault:()=>{a=!0}}),a)return}let{navigate:l}=a.r(32916);l(c,e?"replace":"push",!1===f?n.ScrollBehavior.NoScroll:n.ScrollBehavior.Default,d.current,h,i)}}(b,P,v,B,D,I,J,!1===z?"none":!0===z||"prefetch"===z||"navigation"===z?"full":"auto")},onMouseEnter(a){H||"function"!=typeof F||F(a),H&&f.props&&"function"==typeof f.props.onMouseEnter&&f.props.onMouseEnter(a),N&&O&&(0,o.onNavigationIntent)(a.currentTarget,!0===L)},onTouchStart:function(a){H||"function"!=typeof G||G(a),H&&f.props&&"function"==typeof f.props.onTouchStart&&f.props.onTouchStart(a),N&&O&&(0,o.onNavigationIntent)(a.currentTarget,!0===L)}};return(0,l.isAbsoluteUrl)(P)?T.href=P:H&&!A&&("a"!==f.type||"href"in f.props)||(T.href=(0,m.addBasePath)(P)),r=H?h.default.cloneElement(f,T):(0,g.jsx)("a",{...M,...T,children:d}),(0,g.jsx)(s.Provider,{value:t,children:r})}let s=(0,h.createContext)(o.IDLE_LINK_STATUS),t=()=>(0,h.useContext)(s);("function"==typeof c.default||"object"==typeof c.default&&null!==c.default)&&void 0===c.default.__esModule&&(Object.defineProperty(c.default,"__esModule",{value:!0}),Object.assign(c.default,c),b.exports=c.default)},18581,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"useMergedRef",{enumerable:!0,get:function(){return e}});let d=a.r(71645);function e(a,b){let c=(0,d.useRef)(null),e=(0,d.useRef)(null);return(0,d.useCallback)(d=>{if(null===d){let a=c.current;a&&(c.current=null,a());let b=e.current;b&&(e.current=null,b())}else a&&(c.current=f(a,d)),b&&(e.current=f(b,d))},[a,b])}function f(a,b){if("function"!=typeof a)return a.current=b,()=>{a.current=null};{let c=a(b);return"function"==typeof c?c:()=>a(null)}}("function"==typeof c.default||"object"==typeof c.default&&null!==c.default)&&void 0===c.default.__esModule&&(Object.defineProperty(c.default,"__esModule",{value:!0}),Object.assign(c.default,c),b.exports=c.default)},95057,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={formatUrl:function(){return h},formatWithValidation:function(){return j},urlObjectKeys:function(){return i}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=a.r(90809)._(a.r(98183)),g=/https?|ftp|gopher|file/;function h(a){let{auth:b,hostname:c}=a,d=a.protocol||"",e=a.pathname||"",h=a.hash||"",i=a.query||"",j=!1;b=b?encodeURIComponent(b).replace(/%3A/i,":")+"@":"",a.host?j=b+a.host:c&&(j=b+(~c.indexOf(":")?`[${c}]`:c),a.port&&(j+=":"+a.port)),i&&"object"==typeof i&&(i=String(f.urlQueryToSearchParams(i)));let k=a.search||i&&`?${i}`||"";return d&&!d.endsWith(":")&&(d+=":"),a.slashes||(!d||g.test(d))&&!1!==j?(j="//"+(j||""),e&&"/"!==e[0]&&(e="/"+e)):j||(j=""),h&&"#"!==h[0]&&(h="#"+h),k&&"?"!==k[0]&&(k="?"+k),e=e.replace(/[?#]/g,encodeURIComponent),k=k.replace("#","%23"),`${d}${j}${e}${k}${h}`}let i=["auth","hash","host","hostname","href","path","pathname","port","protocol","query","search","slashes"];function j(a){return h(a)}},73668,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0}),Object.defineProperty(c,"isLocalURL",{enumerable:!0,get:function(){return f}});let d=a.r(18967),e=a.r(52817);function f(a){if(!(0,d.isAbsoluteUrl)(a))return!0;try{let b=(0,d.getLocationOrigin)(),c=new URL(a,b);return c.origin===b&&(0,e.hasBasePath)(c.pathname)}catch(a){return!1}}},18967,(a,b,c)=>{Object.defineProperty(c,"__esModule",{value:!0});var d={DecodeError:function(){return q},MiddlewareNotFoundError:function(){return u},MissingStaticPage:function(){return t},NormalizeError:function(){return r},PageNotFoundError:function(){return s},SP:function(){return o},ST:function(){return p},WEB_VITALS:function(){return f},execOnce:function(){return g},getDisplayName:function(){return l},getLocationOrigin:function(){return j},getURL:function(){return k},isAbsoluteUrl:function(){return i},isResSent:function(){return m},loadGetInitialProps:function(){return async function a(b,c){let d=c.res||c.ctx&&c.ctx.res;if(!b.getInitialProps)return c.ctx&&c.Component?{pageProps:await a(c.Component,c.ctx)}:{};let e=await b.getInitialProps(c);if(d&&m(d))return e;if(!e)throw Error(`"${l(b)}.getInitialProps()" should resolve to an object. But found "${e}" instead.`);return e}},normalizeRepeatedSlashes:function(){return n},stringifyError:function(){return v}};for(var e in d)Object.defineProperty(c,e,{enumerable:!0,get:d[e]});let f=["CLS","FCP","INP","LCP","TTFB"];function g(a){let b,c=!1;return(...d)=>(c||(c=!0,b=a(...d)),b)}let h=/^[a-zA-Z][a-zA-Z\d+\-.]*?:/,i=a=>{let b=a.charCodeAt(0);return!!(b>=65&&b<=90||b>=97&&b<=122)&&h.test(a)};function j(){let{protocol:a,hostname:b,port:c}=window.location;return`${a}//${b}${c?":"+c:""}`}function k(){let{href:a}=window.location,b=j();return a.substring(b.length)}function l(a){return"string"==typeof a?a:a.displayName||a.name||"Unknown"}function m(a){return a.finished||a.headersSent}function n(a){let b=a.split("?");return b[0].replace(/\\/g,"/").replace(/\/\/+/g,"/")+(b[1]?`?${b.slice(1).join("?")}`:"")}let o="u">typeof performance,p=o&&["mark","measure","getEntriesByName"].every(a=>"function"==typeof performance[a]);class q extends Error{}class r extends Error{}class s extends Error{constructor(a){super(),this.code="ENOENT",this.name="PageNotFoundError",this.message=`Cannot find module for page: ${a}`}}class t extends Error{constructor(a,b){super(),this.message=`Failed to load static file for page: ${a} ${b}`}}class u extends Error{constructor(){super(),this.code="ENOENT",this.message="Cannot find the middleware module"}}function v(a){return JSON.stringify({message:a.message,stack:a.stack})}}]);})()