'use strict';
// Vocab 500: 500 words. Daily study with spaced review, learn / quiz by week and day,
// close words side by side, and a searchable index. Progress stays in this browser (localStorage); Settings
// can save it to a file and load it on another device.

// ---------- basics ----------
const $=s=>document.querySelector(s);
const esc=s=>String(s??'').replace(/[&<>"]/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const BN='০১২৩৪৫৬৭৮৯',bn=n=>String(n);   // numbers are shown in English digits
const toInt=v=>{const x=parseInt(String(v||'').trim().replace(/[০-৯]/g,c=>BN.indexOf(c)),10);return Number.isFinite(x)?x:0};
const pad=n=>String(n).padStart(2,'0');
const today=()=>{const d=new Date();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const addDays=(iso,k)=>new Date(Date.parse(iso+'T00:00:00Z')+k*864e5).toISOString().slice(0,10);
const dayDiff=(a,b)=>Math.round((Date.parse(b+'T00:00:00Z')-Date.parse(a+'T00:00:00Z'))/864e5);
const shuffle=a=>{a=[...a];for(let i=a.length-1;i>0;i--){const j=Math.floor(Math.random()*(i+1));[a[i],a[j]]=[a[j],a[i]]}return a};
const cap=w=>w.charAt(0).toUpperCase()+w.slice(1);
const N=VWL.length;
// ?embed: running inside another app's tab (the Shobdo extension's Library); the menu sits on top instead of at the side
const EMBED=new URLSearchParams(location.search).has('embed');if(EMBED)document.documentElement.classList.add('embed');
const D=n=>WD_DETAIL[n]||null,has=n=>!!WD_DETAIL[n];
const READY=Object.keys(WD_DETAIL).map(Number).sort((a,b)=>a-b);
// a close word's number comes from the list (0 = not one of the 500)
Object.values(WD_CONF).forEach(G=>G.w.forEach(x=>{x.n=VWL.indexOf(x.w)+1}));
const groupsOf=n=>((D(n)||{}).cf||[]).filter(g=>WD_CONF[g]);
// days follow Settings → new words a day. A week is 7 days: Days 1-6 bring new words, Day 7 revises that week's words.
// With 10 a day: Day 1 is #1-10 … Day 6 is #51-60, Day 7 revises #1-60, Day 8 is #61-70.
const per=()=>S.daily||5,WK=()=>6*per();
const WEEKS=()=>Math.ceil(N/WK()),weekOf=d=>Math.ceil(d/7);
const weekRange=w=>[(w-1)*WK()+1,Math.min(N,w*WK())];
const learnDays=w=>{const[a,z]=weekRange(w);return Math.ceil((z-a+1)/per())};   // 6, fewer in the last week
const revDay=w=>(w-1)*7+learnDays(w)+1;                                        // Day 7 (or the day after the last week's last new day)
const isRev=d=>d==revDay(weekOf(d));
const dayOf=n=>{const w=Math.ceil(n/WK());return(w-1)*7+Math.floor(((n-1)%WK())/per())+1};
const dayRange=d=>{const w=weekOf(d);if(isRev(d))return weekRange(w);const a=(w-1)*WK()+((d-1)%7)*per()+1;return[a,Math.min(N,a+per()-1)]};

// ---------- saved progress ----------
// w[n] = {b: box 1-5, due: date, r: right, x: wrong, at: first seen}
// box: 1-2 learning, 3-4 remembered, 5 firmly known. INT = days until the next review for each box
const KEY='vocab500',INT={1:1,2:3,3:7,4:16,5:35};
const S0={v:1,w:{},star:[],daily:5,log:{},newOn:{},extraOn:{},revDone:{},theme:'system',sent:[]};
let S=load();
function load(){try{const o=JSON.parse(localStorage.getItem(KEY)||'null');if(o&&o.v==1)return{...S0,...o}}catch(e){}return JSON.parse(JSON.stringify(S0))}
function save(){S.at=Date.now();try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}syncPush()}
const rec=n=>S.w[n]||null;
const level=n=>{const r=rec(n);if(!r)return 0;return r.b>=5?3:r.b>=3?2:1};   // 0 new · 1 learning · 2 remembered · 3 firmly known
const LEVEL=['New','Learning','Remembered','Mastered'];
const pl=(n,w)=>`${n} ${w}${n==1?'':'s'}`;   // 1 word, 2 words
const starred=n=>S.star.includes(n);
function logDay(newWord){const t=today();S.log[t]=(S.log[t]||0)+1;if(newWord)S.newOn[t]=(S.newOn[t]||0)+1}
function streak(){let d=today(),n=0;if(!S.log[d])d=addDays(d,-1);while(S.log[d]){n++;d=addDays(d,-1)}return n}
const dueList=()=>Object.keys(S.w).map(Number).filter(n=>S.w[n].due<=today()).sort((a,b)=>S.w[a].due<S.w[b].due?-1:S.w[a].due>S.w[b].due?1:a-b);
const revisedToday=()=>Object.values(S.revDone||{}).includes(today());   // a revision day brings no new words (except "more new")
const newLeftToday=()=>Math.max(0,(revisedToday()?0:S.daily)+((S.extraOn||{})[today()]||0)-(S.newOn[today()]||0));
// Day 7 on Today: once every word of a week has been started, the next study day revises that week instead of
// bringing new words. Not on a day that already brought new words; done once the revision session is finished.
const revKey=w=>weekRange(w).join('-');   // revDone['1-60'] = the date week #1-60 was revised
function revWeek(){S.revDone=S.revDone||{};for(let w=1;w<=WEEKS();w++){const[a,z]=weekRange(w);let all=true;for(let n=a;n<=z;n++)if(!rec(n)){all=false;break}
if(!all)return 0;if(!S.revDone[revKey(w)])return w}return 0}
const revToday=()=>{const w=revWeek();return w&&!S.newOn[today()]?w:0};
function todayPlan(){const w=revToday(),due=dueList();if(w){const[a,z]=weekRange(w),wk=[];for(let n=a;n<=z;n++)wk.push(n);
return{w,rev:wk,due:due.filter(n=>n<a||n>z).slice(0,60),nw:[]}}return{w:0,rev:[],due:due.slice(0,60),nw:nextNew(newLeftToday())}}
const nextNew=k=>READY.filter(n=>!rec(n)).slice(0,k);

// rating a card: again (back later today) · hard (tomorrow) · good (next box) · easy (two boxes up)
function rate(n,r){const o=rec(n),wasNew=!o,x=o?{...o}:{b:0,due:today(),r:0,x:0,at:today()};
if(r=='again'){x.b=1;x.due=today();x.x++}
else if(r=='hard'){x.b=Math.max(1,x.b);x.due=addDays(today(),1);x.r++}
else{x.b=wasNew?(r=='easy'?3:2):Math.min(5,x.b+(r=='easy'?2:1));x.due=addDays(today(),INT[x.b]);x.r++}
S.w[n]=x;logDay(wasNew);save()}
// what each rating would do, for the button labels
function preview(n){const o=rec(n),b=o?o.b:0,g=o?Math.min(5,b+1):2,e=o?Math.min(5,b+2):3,d=k=>k==1?'tomorrow':`in ${k} days`;
return{again:'later today',hard:'tomorrow',good:d(INT[g]),easy:d(INT[e])}}
// a quiz answer moves a word too: wrong → back to box 1 for today; right on a due word → like "good"
function quizMark(n,ok){if(!has(n))return;const o=rec(n);
if(!ok){S.w[n]={...(o||{r:0,x:0,at:today()}),b:1,due:today(),x:((o||{}).x||0)+1};logDay(!o);save();return}
if(o&&o.due<=today()){rate(n,'good');return}if(o){o.r++;logDay(false);save()}}

// ---------- small pieces ----------
function toast(m){const t=$('#toast');t.textContent=m;t.classList.add('on');clearTimeout(toast.t);toast.t=setTimeout(()=>t.classList.remove('on'),2400)}
let PLAYING=null;
function speak(w){try{if(!speechSynthesis.getVoices().length){toast('No pronunciation for this word yet');return}const u=new SpeechSynthesisUtterance(w);u.lang='en-US';u.rate=.85;speechSynthesis.cancel();speechSynthesis.speak(u)}catch(e){toast('No pronunciation for this word yet')}}
function say(w){if(typeof AUDIO!='undefined'&&AUDIO.has(w)){try{if(PLAYING)PLAYING.pause();PLAYING=new Audio('audio/'+encodeURIComponent(w)+'.mp3');PLAYING.play().catch(()=>speak(w));return}catch(e){}}speak(w)}
// the word (and its forms: abated, abhors...) marked inside a sentence
function mark(s,w){const stem=w.replace(/e$/,'');return esc(s).replace(new RegExp(`\\b(${stem}[a-z]*)`,'gi'),'<mark>$1</mark>')}
const sayBtn=w=>`<button class="say" data-act="say" data-w="${esc(w)}" aria-label="Hear: ${esc(w)}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 9v6h4l5 4V5L8 9H4z"/><path d="M16 8.5a5 5 0 0 1 0 7M18.5 6a8.5 8.5 0 0 1 0 12" fill="none"/></svg></button>`;
const findBtn=w=>`<button class="find" data-act="find" data-w="${esc(w)}" title="Search Google: ${esc(w)} Bangla meaning with mnemonic"><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/></svg><span>Google</span></button>`;
// opens next to the app (desktop) and is reused for the next word; phones open it as a tab
function find(w,q){const url='https://www.google.com/search?q='+encodeURIComponent(q||w+' Bangla meaning with mnemonic');
const W=480,H=Math.min(720,(screen.availHeight||800)-100),left=Math.max(0,(window.screenX||0)+(window.outerWidth||W)-W-16),top=(window.screenY||0)+80;
const win=window.open(url,'vocab500-google',innerWidth>760?`popup,width=${W},height=${H},left=${left},top=${top}`:'');
if(win)try{win.focus()}catch(e){}else location.href=url}
const starBtn=n=>`<button class="star${starred(n)?' on':''}" data-act="star" data-n="${n}" aria-pressed="${starred(n)}" aria-label="Star this word">${starred(n)?'★':'☆'}</button>`;
const where=n=>`#${n} · Day ${dayOf(n)}`;

// one close-word group: what each word is for, with its example; the word being studied is outlined
function groupHtml(g,cur){const G=WD_CONF[g];
return `<div class="grp"><h3>${esc(G.t)}</h3><div class="gws">${G.w.map(x=>{const me=x.w==cur,link=x.n&&has(x.n)&&!me&&!SES&&!QZ;   // no links mid-session: a tap would end it
return `<div class="gw${me?' me':''}"><div class="gwh">${link?`<a href="#/w/${x.n}">${esc(x.w)}</a>`:`<b>${esc(x.w)}</b>`}<span class="num">${x.n?'#'+bn(x.n):'not in the 500'}</span></div>
<p class="gu">${esc(x.u)}</p><p class="ex">${mark(x.ex,x.w)}</p></div>`}).join('')}</div><p class="tip">${esc(G.tip)}</p></div>`}

// a word, everything about it (the back of the card)
function backHtml(n){const d=D(n),w=VWL[n-1];if(!d)return `<p class="soon">The meaning, memory trick and example for this word aren't written yet.</p>`;const gs=groupsOf(n);
return `<div class="back">
<p class="bnm">${esc(d.bn)}</p><p class="enm">${esc(d.en)}</p>${picHtml(w)}
<div class="hook"><span class="hk">Memory trick</span><p>${esc(d.mn)}</p></div>
<div class="exb"><p class="ex">${mark(d.ex,w)}</p><p class="exbn">${esc(d.exb)}</p></div>
<dl class="rel"><div><dt>Synonyms</dt><dd>${esc(d.syn)}</dd></div><div><dt>Opposites</dt><dd>${esc(d.ant)}</dd></div>${d.forms?`<div><dt>Forms</dt><dd>${esc(d.forms)}</dd></div>`:''}</dl>
${gs.length?`<section class="close"><h2>Close words: which one goes where</h2>${gs.map(g=>groupHtml(g,w)).join('')}</section>`:''}</div>`}
// a picture of the word (tools/fetch_images.py), with who made it and its license, as its license asks
function picHtml(w){const c=typeof IMAGES!='undefined'&&IMAGES[w];if(!c)return'';
return `<figure class="pic"><img src="img/${encodeURIComponent(w)}.webp" alt="" loading="lazy"><figcaption><a href="${esc(c.u)}" target="_blank" rel="noopener">${esc(c.t||'Picture')}</a>${c.by?` by ${esc(c.by)}`:''} · ${esc(c.lic)}</figcaption></figure>`}
function cardHead(n,open){const d=D(n),w=VWL[n-1];   // open: the meaning is showing, so the Google button may show too
return `<div class="chead"><span class="where">${where(n)}</span>${starBtn(n)}</div>
<div class="wline"><h1 class="word">${esc(w)}</h1>${sayBtn(w)}${open?findBtn(w):''}</div>${d?`<p class="pos">${esc(d.pos)}</p>`:''}`}

// ---------- the range picker: by week and day, or any numbers ----------
// R = {k:'learn'|'quiz'|'write', w: week, d: day number (0 = the whole week), a, z}
const RG={learn:{},quiz:{},write:{}};
function setRange(k,w,d){const r=RG[k];r.w=w;r.d=d;[r.a,r.z]=dayRange(d)}
// Learn starts on the week's first day, Quiz and Sentences on its revision day (the whole week)
function resetRanges(){setRange('learn',1,1);setRange('quiz',1,revDay(1));setRange('write',1,revDay(1))}
function rangePicker(k){const r=RG[k],[a,z]=weekRange(r.w),d0=(r.w-1)*7+1,d1=revDay(r.w);
const wdone=w=>{const[x,y]=weekRange(w);let c=0;for(let n=x;n<=y;n++)if(level(n)>=2)c++;return c/(y-x+1)};
return `<div class="picker">
<div class="plabel">Week <small>(${per()} words a day)</small></div>
<div class="blocks" role="group" aria-label="Week">${Array.from({length:WEEKS()},(_,i)=>i+1).map(w=>`<button class="blk${r.w==w?' on':''}" data-act="rb" data-k="${k}" data-b="${w}" style="--p:${Math.round(wdone(w)*100)}%" aria-pressed="${r.w==w}" title="Week ${w}: #${weekRange(w)[0]}–${weekRange(w)[1]}"><span>${w}</span></button>`).join('')}</div>
<div class="plabel">Week ${r.w}: #${a}–${z}</div>
<div class="days">${Array.from({length:d1-d0+1},(_,i)=>d0+i).map(d=>{const[x,y]=dayRange(d),rv=isRev(d);return `<button class="chip${rv?' rev':''}${r.d==d?' on':''}" data-act="rd" data-k="${k}" data-d="${d}">Day ${d}${rv?': revise':''} <small>#${x}–${y}</small></button>`}).join('')}</div>
<details class="custom"${r.custom?' open':''}><summary>Pick your own numbers</summary><div class="nums"><label>From<input type="number" inputmode="numeric" id="${k}a" min="1" max="${N}" value="${r.a}"></label><label>To<input type="number" inputmode="numeric" id="${k}z" min="1" max="${N}" value="${r.z}"></label><button class="ghost" data-act="rc" data-k="${k}">Set</button></div></details>
</div>`}
function rangeNums(k){const r=RG[k];let a=Math.max(1,Math.min(r.a,r.z)),z=Math.min(N,Math.max(r.a,r.z));const out=[];for(let n=a;n<=z;n++)out.push(n);return out}

// ---------- views ----------
let SES=null,QZ=null,ST=null,SPICK=false,SNS=null,IX={q:'',f:'all'};
const NAV=[['today','Today','<path d="M12 3v2M12 19v2M5 12H3M21 12h-2M6.3 6.3l1.4 1.4M16.3 16.3l1.4 1.4M6.3 17.7l1.4-1.4M16.3 7.7l1.4-1.4"/><circle cx="12" cy="12" r="4"/>'],
['learn','Learn','<path d="M4 5h11a3 3 0 0 1 3 3v12H7a3 3 0 0 1-3-3z"/><path d="M8 9h6M8 13h4"/>'],
['quiz','Quiz','<circle cx="12" cy="12" r="9"/><path d="M9.5 9.5a2.5 2.5 0 1 1 3.5 2.3c-.6.3-1 .8-1 1.5v.7M12 17h.01"/>'],
['write','Sentences','<path d="M4 20h4L19 9l-4-4L4 16z"/><path d="M13 7l4 4M12 20h8"/>'],
['diff','Close words','<path d="M7 4v16M17 4v16M7 8h10M7 16h10"/>'],
['words','Word list','<path d="M5 4h14v16H5zM9 8h6M9 12h6M9 16h3"/>'],
['settings','Settings','<path d="M4 7h10M18 7h2M4 17h4M12 17h8"/><circle cx="16" cy="7" r="2"/><circle cx="10" cy="17" r="2"/>']];
// one-word labels for the phone's bottom bar (7 items in about 360 px)
const NSHORT={write:'Write',diff:'Close',words:'Words',settings:'Settings'};
function route(){const h=location.hash.replace(/^#\/?/,'').split('/');return{v:h[0]||'today',p:h[1]||''}}
function render(){applyTheme();const R=route(),focus=!!(SES||QZ||ST||SPICK);document.body.classList.toggle('focus',focus);
const cur=R.v=='w'?'words':R.v=='sent'?'write':R.v=='progress'?'today':R.v;
$('#nav').innerHTML=`<a class="brand" href="#/" aria-label="Vocab 500: Today"><img src="icon.svg" alt=""><span>Vocab<b>500</b></span></a>`+NAV.map(([k,l,ic])=>`<a href="#/${k=='today'?'':k}" class="ni${cur==k?' on':''}"${cur==k?' aria-current="page"':''} aria-label="${l}"><svg viewBox="0 0 24 24" aria-hidden="true">${ic}</svg><span class="nl">${l}</span><span class="ns" aria-hidden="true">${NSHORT[k]||l}</span></a>`).join('');
let h;if(wantWelcome()){document.body.classList.add('focus');h=vWelcome()}else if(SES)h=vSession();else if(QZ)h=vQuizRun();else if(ST)h=vSentRun();else if(SPICK)h=vSentPick();else h=({today:vToday,learn:vLearn,quiz:vQuiz,write:vWrite,diff:vDiff,words:vWords,w:vWord,sent:vSents,progress:vProgress,settings:vSettings}[R.v]||vToday)(R.p);
$('#main').innerHTML=h}

// Today: the day's study, the 500-word map
function vToday(){const P=todayPlan(),st=streak(),started=Object.keys(S.w).length,remembered=Object.keys(S.w).filter(n=>level(+n)>=2).length;
const dt=new Date().toLocaleDateString('en-GB',{weekday:'long',day:'numeric',month:'long'});
const rv=P.due.length,nw=P.nw,todo=rv+nw.length+P.rev.length;
let plan;
if(P.w){const[a,z]=weekRange(P.w);plan=`<div class="plan rev"><div class="pl"><p class="big">Day ${revDay(P.w)}: revise week ${P.w}</p><p>${pl(P.rev.length,'word')} (#${a}–${z})${rv?`, plus ${rv} other to review`:''}. No new words today.</p></div><button class="go" data-act="today">Start revising</button></div>`}
else if(todo){plan=`<div class="plan"><div class="pl"><p class="big">${nw.length?`Day ${dayOf(nw[0])}`:'Review'}: ${pl(todo,'word')}</p><p>${[nw.length?`${nw.length} new (#${nw[0]}${nw.length>1?'–'+nw[nw.length-1]:''})`:'',rv?`${rv} to review`:''].filter(Boolean).join(', ')}</p></div><button class="go" data-act="today">Start studying</button></div>`}
else{const more=nextNew(5);plan=`<div class="plan done"><div class="pl"><p class="big">Done for today</p><p>${READY.every(n=>rec(n))?'You have started all 500 words. Reviews keep coming as they fall due.':(revWeek()&&!revisedToday()?`Tomorrow is Day ${revDay(revWeek())}: revise week ${revWeek()}.`:'Words to review come back tomorrow.')}</p></div>${more.length?`<button class="ghost" data-act="extra">${more.length} more new</button>`:''}</div>`}
return `<p class="date">${dt}</p>
<h1 class="title">Today</h1>
${plan}
${vRemind(started)}
<div class="facts"><div><b>${bn(started)}</b><span>started</span></div><div><b>${bn(remembered)}</b><span>remembered</span></div><div><b>${bn(st)}</b><span>${st==1?'day':'days'} in a row</span></div></div>
<p class="plink"><a href="#/progress">See your progress →</a></p>
<section class="map"><div class="maph"><h2>All 500 words</h2><div class="legend">${LEVEL.map((l,i)=>`<span><i class="lv${i}"></i>${l}</span>`).join('')}</div></div>
<div class="rows">${Array.from({length:Math.ceil(N/25)},(_,i)=>{const a=i*25+1,z=Math.min(N,a+24);let c='';for(let n=a;n<=z;n++)c+=`<a href="#/w/${n}" class="cell lv${level(n)}${has(n)?'':' nd'}" title="#${n} ${VWL[n-1]}" aria-label="#${n} ${VWL[n-1]}: ${LEVEL[level(n)]}"></a>`;
return `<div class="row"><span class="rn">${a}</span><div class="cells">${c}</div></div>`}).join('')}</div>
<p class="mapnote">Each square is a word, in order: 25 to a row, the number is the row's first word. Tap a square to open its word.</p></section>`}

// Learn: pick a week, a day or any numbers, go through them as cards
function vLearn(){const ns=rangeNums('learn'),ready=ns.filter(has);
return `<h1 class="title">Learn</h1><p class="lead">Pick a week and a day, or any numbers. Days 1–6 bring new words; Day 7 revises the week. Try to recall each word yourself first, then turn the card and check.</p>
${rangePicker('learn')}
<div class="startbar"><p>${pl(ns.length,'word')}${ready.length<ns.length?`, ${ready.length} written so far`:''}</p><button class="go" data-act="learn"${ready.length?'':' disabled'}>Start</button></div>`}

// Sentences: write your own sentence with each word of a part
const SO={count:10};
function vWrite(){const ns=rangeNums('write').filter(has),L=S.sent||[],fx=L.filter(toFix).length,p=AI.prov;
return `<h1 class="title">Sentences <small>(বাক্য গঠন)</small></h1><p class="lead">Make your own sentence with each word. The app checks that the word is there and the grammar (free, online); an AI can also judge the meaning and how natural it sounds, and rewrite it. Compare with the book's examples, then mark it right or wrong; every sentence is saved.</p>
${rangePicker('write')}
<div class="qopts"><div class="plabel">Words</div><div class="days">${[5,10,15,20].map(c=>`<button class="chip${SO.count==c?' on':''}" data-act="sc" data-c="${c}">${bn(c)}</button>`).join('')}</div>
<p class="aimsg">AI check: <b>${p&&aiReady(p)?`${esc(AINAME[p])} · ${esc(mOf(p))}`:'off'}</b> ${p&&aiReady(p)?'<small>(you can change it when you start)</small>':`· <a href="#/settings">set one up (free)</a>`}</p></div>
<div class="startbar"><p>${pl(Math.min(SO.count,ns.length),'word')} from this part</p><button class="go" data-act="sent"${ns.length?'':' disabled'}>Start writing</button></div>
<div class="sentbox"><h2 class="sub">My sentences</h2>${L.length?`<p class="lead">${pl(L.length,'saved sentence')}${fx?`, <b>${fx} to fix</b>`:''}.</p>
<div class="days"><a class="ghost" href="#/sent/${fx?'fix':'all'}">${fx?'See the ones to fix':'See them all'}</a>${fx?`<button class="ghost" data-act="sredo">Write the ${fx==1?'word':'words'} to fix again</button>`:''}</div>`:'<p class="lead">None yet. They are saved when you mark them right or wrong.</p>'}</div>`}

// Quiz: which words, how many questions, what kind
const QO={count:10,weak:false,close:true,fam:true};
function vQuiz(){const ns=rangeNums('quiz').filter(has),weak=ns.filter(n=>level(n)==1);
return `<h1 class="title">Quiz</h1><p class="lead">A mix of questions: the word to its Bangla meaning, Bangla to the word, the English meaning, fill in the blank, close words, and word family (noun / verb / adjective / adverb).</p>
${rangePicker('quiz')}
<div class="qopts"><div class="plabel">Questions</div><div class="days">${[5,10,20,30,50].map(c=>`<button class="chip${QO.count==c?' on':''}" data-act="qc" data-c="${c}">${bn(c)}</button>`).join('')}</div>
<label class="tick"><input type="checkbox" data-act="qw"${QO.weak?' checked':''}> Only words I'm still learning <small>(${weak.length})</small></label>
<label class="tick"><input type="checkbox" data-act="qcl"${QO.close?' checked':''}> Include close-word questions</label>
<label class="tick"><input type="checkbox" data-act="qfm"${QO.fam?' checked':''}> Include word-family questions <small>(noun? adjective? …)</small></label></div>
<div class="startbar"><p>From ${pl(ns.length,'word')}</p><button class="go" data-act="quiz"${ns.length?'':' disabled'}>Start quiz</button></div>`}

// Close words
function vDiff(g){if(g&&WD_CONF[g])return `<a class="backlink" href="#/diff">← All close words</a><h1 class="title">${esc(WD_CONF[g].t)}</h1>${groupHtml(g,'')}<div class="startbar"><p>${pl(WD_CONF[g].q.length,'question')}</p><button class="go" data-act="gquiz" data-g="${g}">Quiz these</button></div>`;
return `<h1 class="title">Close words</h1><p class="lead">Words that look or mean almost the same: which one goes where, with examples.</p>
<div class="glist">${Object.keys(WD_CONF).map(k=>{const G=WD_CONF[k];return `<a class="gl" href="#/diff/${k}"><b>${esc(G.t)}</b><span>${G.w.map(x=>esc(x.w)).join(', ')}</span></a>`}).join('')}</div>`}

// Index
function vWords(){return `<h1 class="title">Word list</h1>
<div class="search"><input type="search" id="q" value="${esc(IX.q)}" placeholder="Search by word, number or Bangla meaning" autocomplete="off" aria-label="Search"></div>
<div class="days filt">${[['all','All'],['0','New'],['1','Learning'],['2','Remembered'],['3','Mastered'],['star','★ Starred']].map(([v,l])=>`<button class="chip${IX.f==v?' on':''}" data-act="ixf" data-v="${v}">${l}</button>`).join('')}</div>
<div class="list" id="list">${listHtml()}</div>`}
function listHtml(){const q=IX.q.trim().toLowerCase(),qn=toInt(q);let lastB=0;
const ns=VWL.map((w,i)=>i+1).filter(n=>{const d=D(n);if(q&&!(VWL[n-1].includes(q)||(qn&&n==qn)||(d&&d.bn.includes(IX.q.trim()))))return false;
if(IX.f=='star')return starred(n);if(IX.f!='all')return level(n)==+IX.f;return true});
if(!ns.length)return `<p class="empty">No match. Try another spelling or a number.</p>`;
return ns.map(n=>{const d=D(n),b=weekOf(dayOf(n)),hd=!q&&IX.f=='all'&&b!=lastB?`<h3 class="lb">Week ${b}: #${weekRange(b)[0]}–${weekRange(b)[1]}</h3>`:'';lastB=b;
return hd+`<a class="li${d?'':' nd'}" href="#/w/${n}"><span class="num">${bn(n)}</span><i class="dot lv${level(n)}"></i><b>${esc(VWL[n-1])}</b><span class="m">${d?esc(d.bn):'not written yet'}</span>${starred(n)?'<span class="st">★</span>':''}</a>`}).join('')}

// one word, from the index or the map
function vWord(p){const n=Math.min(N,Math.max(1,toInt(p)||1)),r=rec(n);
return `<div class="wnav"><a class="backlink" href="#/words">← Word list</a><span><a class="ghost sm" href="#/w/${n>1?n-1:N}" aria-label="Previous word">‹</a><a class="ghost sm" href="#/w/${n<N?n+1:1}" aria-label="Next word">›</a></span></div>
<article class="card open">${cardHead(n,true)}${backHtml(n)}
${has(n)?`<div class="state"><span>${LEVEL[level(n)]}${r?`, next review ${r.due<=today()?'today':dayDiff(today(),r.due)==1?'tomorrow':'in '+dayDiff(today(),r.due)+' days'}`:''}</span><span>${r?'':`<button class="ghost sm" data-act="add" data-n="${n}">Add to today</button>`}<button class="ghost sm" data-act="known" data-n="${n}">I know this</button></span></div>`:''}</article>
${sentOf(n).length?`<section class="wsents"><h2 class="sub">Your sentences</h2><div class="sents">${sentOf(n).map(e=>sentHtml(e)).join('')}</div></section>`:''}`}

const README='https://github.com/AtiQ-Rahman/500-words#ai-check-getting-a-key';
const msgH=t=>esc(t).replace('See the README.',`<a href="${README}" target="_blank" rel="noopener">Open the setup steps</a>.`);
const aiKeyBox=(p,v,btn)=>p=='local'?`<div class="aiset"><input id="aikey" type="text" autocomplete="off" spellcheck="false" placeholder="${OLLDEF}" value="${esc(AIS.keys.local||OLLDEF)}"><button class="ghost sm" data-act="aimodels">Connect &amp; load models</button></div>`
:`<div class="aiset"><input id="aikey" type="password" autocomplete="off" placeholder="Paste your ${AINAME[p]} API key" value="${esc(v)}"><button class="ghost sm" data-act="aimodels">${btn}</button></div>`;
// how to set up each AI, with links, shown wherever that AI is chosen but has no key or model yet
const lnk=(u,t)=>`<a href="${u}" target="_blank" rel="noopener">${t||u.replace('https://','')}</a>`;
const AISTEPS={
gemini:['Free: a few hundred checks a day. No card.',`Open ${lnk('https://aistudio.google.com/apikey')} and sign in with your Google account.`,'Tap <b>Create API key</b>, then copy the key.','Paste it in the box below and tap <b>Save &amp; load models</b>, then <b>Test it</b>.'],
groq:['Free: about 1,000 checks a day. No card.',`Open ${lnk('https://console.groq.com/keys')} and sign up (Google, GitHub or email).`,'Tap <b>Create API Key</b>, give it a name, then copy the key (it is shown only once).','Paste it in the box below and tap <b>Save &amp; load models</b>, then <b>Test it</b>.'],
or:['Free models only: 50 checks a day for all of them together.',`Open ${lnk('https://openrouter.ai')} and sign in (Google, GitHub or email).`,`Go to ${lnk('https://openrouter.ai/keys','openrouter.ai/keys')}, tap <b>Create Key</b>, and set its <b>Credit limit to 0</b> so it can never spend money. Copy the key (shown only once).`,'Paste it in the box below and tap <b>Save &amp; load models</b>, then <b>Test it</b>.'],
local:['Runs on this computer with Ollama: no key, no limit, about 20–30 seconds a check, answers in English.',`Install Ollama and a model, and let this site reach it: the ${lnk(README.replace(/#.*/,'#local-ai-ollama'),'setup steps')} (once).`,'Then tap <b>Connect &amp; load models</b>, then <b>Test it</b>.']};
const aiSteps=p=>{const L=AISTEPS[p];if(!L)return'';const hasKey=p=='local'||(AIS.keys[p]||'').trim();
return `<div class="aisteps"><p class="qk">${hasKey&&p!='local'?`Key saved. Tap <b>Save &amp; load models</b> to choose a model.`:p=='local'?'How to set up Local AI':`How to get ${/^[AEIOU]/.test(AINAME[p])?'an':'a'} ${esc(AINAME[p])} key`}</p>${hasKey&&p!='local'?'':`<p>${L[0]}</p><ol>${L.slice(1).map(x=>`<li>${x}</li>`).join('')}</ol><p class="sm">${lnk(README,'All the steps, with pictures')}</p>`}</div>`};
const aiHelp=p=>p=='local'?'Install Ollama on this computer and pull a model (for example: ollama pull qwen3:4b), then Connect. See the README.':p=='or'?'Get one free at openrouter.ai/keys (free models cost nothing; 50 checks a day). See the README.':p=='gemini'?'Get one free at aistudio.google.com (API keys).':'Get one free at console.groq.com/keys.';
// with only one AI set up: a tip to add another, so there is a choice when this one is busy or out of its limit
function vMore(){if(!aiOn()||PROVS.some(q=>q!=AI.prov&&aiReady(q)))return'';const o=PROVS.find(q=>q!=AI.prov&&q!='local');
return `<p class="aimsg">Tip: set up ${AINAME[o]} or another AI too. When ${AINAME[AI.prov]} is busy or out of its free limit, you can then check the sentence with it in one tap; the app never switches by itself.</p>`}
function vSettings(){const th=[['system','Same as device'],['light','Light'],['dark','Dark']];
return `<h1 class="title">Settings</h1>
${vSync()}
<section class="set"><h2>New words a day</h2><p>Each day brings this many new words: with 10, Day 1 is #1–10. Days 1–6 of a week are new words, Day 7 revises the whole week. More new words also means more reviews.</p><div class="days">${[5,10,15,20].map(c=>`<button class="chip${S.daily==c?' on':''}" data-act="daily" data-c="${c}">${c}</button>`).join('')}</div></section>
<section class="set"><h2>Theme</h2><div class="days">${th.map(([v,l])=>`<button class="chip${S.theme==v?' on':''}" data-act="theme" data-v="${v}">${l}</button>`).join('')}</div></section>
<section class="set"><h2>AI check for your sentences</h2><p>With a free API key the sentence test also checks the meaning and whether it sounds natural. Google AI Studio (aistudio.google.com), GroqCloud (console.groq.com) and OpenRouter (openrouter.ai, many free models with one key, 50 checks a day) give keys free, no card. Each key is saved in this browser only (not in the progress file), so you paste it once. Local AI runs a free model on this computer with Ollama: no key and no limits, but slower, and only on a computer that has it. The one you choose here checks every sentence; after a check, any other one that is set up can be asked with one tap.</p>
<div class="days">${[['','Off'],['gemini','Google Gemini'],['groq','Groq'],['or','OpenRouter'],['local','Local AI (Ollama)']].map(([v,l])=>`<button class="chip${(AI.prov||'')==v?' on':''}" data-act="aiprov" data-v="${v}">${l}</button>`).join('')}</div>
${!AI.prov?`<p class="aimsg">Not sure which one? Start with <b>Google Gemini</b>: free, a few hundred checks a day, and the key takes a minute. Tap it above to see how.</p>`:''}${AI.prov?`${aiReady(AI.prov)?'':aiSteps(AI.prov)}${aiKeyBox(AI.prov,AI.key||'','Save &amp; load models')}
${AIM.list?`<div class="aimodel"><div class="plabel">Model <small>(tap one)</small></div><div class="mlist">${AIM.list.map(m=>`<button class="chip${m==AI.model?' on':''}" data-act="aimodel" data-v="${esc(m)}">${esc(m)}</button>`).join('')}</div></div>`:AI.model?`<p class="aimodel">Model: <b>${esc(AI.model)}</b> <button class="linkbtn" data-act="aimodels">change</button></p>`:''}
${aiQ(AI.prov)}${AIM.msg?`<p class="aimsg">${msgH(AIM.msg)}</p>`:''}${aiOn()?`<button class="ghost sm" data-act="aitest">Test it</button>`:''}${vMore()}`:''}${vAgree()}</section>
<section class="set"><h2>Move your progress to another device</h2><p>Progress is kept in this browser. Save it to a file and open that file on the other device.</p><div class="days"><button class="ghost" data-act="export">Save to file</button><button class="ghost" data-act="import">Load from file</button></div></section>
<section class="set"><h2>Start over</h2><p>This erases the record of every word you have studied.</p><button class="ghost danger" data-act="reset">Erase progress</button></section>`}

// ---------- study session (Today, or Learn) ----------
// queue items are word numbers; "again" puts the word back a few cards later (at most twice)
function startToday(){const P=todayPlan();startSession('today',[...P.due,...P.rev,...P.nw]);if(SES&&P.w)SES.rev=P.w}
function startSession(kind,ns){ns=ns.filter(has);if(!ns.length){toast('The words in this part are not written yet');return}
SES={kind,q:[...ns],i:0,shown:false,again:{},seen:ns,count:{again:0,hard:0,good:0,easy:0},fresh:ns.filter(n=>!rec(n))};scrollTo(0,0)}
function vSession(){const s=SES;if(s.i>=s.q.length)return vSessionEnd();const n=s.q[s.i],isNew=!rec(n)&&!s.again[n],p=preview(n);
const pct=Math.round(s.i/s.q.length*100);
return `<div class="sbar"><button class="x" data-act="quit" aria-label="Stop">✕</button><div class="prog" role="progressbar" aria-valuenow="${pct}" aria-valuemin="0" aria-valuemax="100"><span style="width:${pct}%"></span></div><span class="cnt">${s.i+1}/${s.q.length}</span></div>
<article class="card${s.shown?' open':''}">${isNew?'<span class="newtag">New word</span>':''}${cardHead(n,s.shown)}
${s.shown?backHtml(n):`<div class="front"><p>Try to recall the meaning. Even if you can't, turning the card still helps you learn it.</p></div>`}</article>
<div class="actions">${s.shown?`<div class="rates">
<button class="r again" data-act="rate" data-r="again"><b>Again</b><small>${p.again}</small></button>
<button class="r hard" data-act="rate" data-r="hard"><b>Hard</b><small>${p.hard}</small></button>
<button class="r good" data-act="rate" data-r="good"><b>Good</b><small>${p.good}</small></button>
<button class="r easy" data-act="rate" data-r="easy"><b>Easy</b><small>${p.easy}</small></button></div><p class="keys">Keys: 1 2 3 4</p>`
:`<button class="go wide" data-act="show">Show meaning</button><p class="keys">Key: Space</p>`}</div>`}
function vSessionEnd(){const s=SES,c=s.count,checked=s.seen.length;
return `<div class="end"><h1 class="title">${s.rev?`Week ${s.rev} revised`:s.kind=='today'?'Done for today':'All done'}</h1>
<p class="lead">You went through ${pl(checked,'word')}: knew it ${c.good+c.easy} times, found it hard ${c.hard} times, needed it again ${c.again} times.</p>
<div class="chips">${s.seen.map(n=>`<a class="wchip lv${level(n)}" href="#/w/${n}">${esc(VWL[n-1])}</a>`).join('')}</div>
<div class="endbtns"><button class="ghost" data-act="done">Done</button><button class="go" data-act="check">Test these (quiz)</button></div></div>`}

// ---------- AI (the learner's own free key: Gemini or Groq) ----------
// kept apart from S, so a saved progress file never carries the key
// each service keeps its own key and model, so switching between them never loses a key
const AIKEY='vocab500-ai';let AIS={};try{AIS=JSON.parse(localStorage.getItem(AIKEY)||'{}')||{}}catch(e){}
if(!AIS.keys){const o=AIS;AIS={prov:o.prov||'',keys:{},models:{}};if(o.prov&&o.key){AIS.keys[o.prov]=o.key;AIS.models[o.prov]=o.model||''}}
const AI={get prov(){return AIS.prov||''},set prov(v){AIS.prov=v},get key(){return AIS.keys[AIS.prov]||''},set key(v){AIS.keys[AIS.prov]=v},
get model(){return AIS.models[AIS.prov]||''},set model(v){AIS.models[AIS.prov]=v}};
const AIM={list:null,msg:''};
const saveAI=()=>{try{localStorage.setItem(AIKEY,JSON.stringify(AIS))}catch(e){}};
// "local" is Ollama on this computer: no key (its slot holds the address) and no limits, but slower, and only where it runs
// "or" is OpenRouter: one key for many models; only its ":free" ones are listed (50 checks a day for all of them together)
const AINAME={gemini:'Google Gemini',groq:'Groq',or:'OpenRouter',local:'Local AI'},PROVS=['gemini','groq','or','local'];
const aiReady=p=>!!(p&&AIS.models[p]&&(p=='local'||AIS.keys[p]));
const aiOn=()=>aiReady(AI.prov);
const OLLDEF='http://localhost:11434',OLL=()=>(AIS.keys.local||OLLDEF).trim().replace(/\/+$/,'');
const ollNo=()=>aiErr(`Could not reach Ollama at ${OLL()}. Is it running? The browser must also allow this site “Apps on device” (steps 2 and 3 of the setup). See the README.`,1);
const GEM='https://generativelanguage.googleapis.com/v1beta/',GROQ='https://api.groq.com/openai/v1/',ORT='https://openrouter.ai/api/v1/';
async function aiModels(){if(AI.prov=='local'){let r;try{r=await fetch(OLL()+'/api/tags')}catch(e){throw ollNo()}
if(!r.ok)throw new Error('Ollama answered with error '+r.status);const j=await r.json();
return(j.models||[]).map(m=>m.name).filter(m=>!/embed|minilm|bge-|nomic/i.test(m)).sort()}
if(AI.prov=='or'){const k=await fetch(ORT+'key',{headers:{Authorization:'Bearer '+AI.key}});if(!k.ok)throw new Error(k.status==401||k.status==403?'The key was not accepted':'Could not reach OpenRouter ('+k.status+')');
const r=await fetch(ORT+'models');if(!r.ok)throw new Error('Could not reach OpenRouter ('+r.status+')');const j=await r.json();
return j.data.filter(m=>(m.id.endsWith(':free')||m.id=='openrouter/free')&&(m.architecture?.output_modalities||['text']).includes('text')&&!/toolcall|[^\d.](0\.\d|1(\.\d)?)b\b/i.test(m.id)).map(m=>m.id).sort()}
const r=AI.prov=='gemini'?await fetch(GEM+'models?pageSize=1000',{headers:{'x-goog-api-key':AI.key}}):await fetch(GROQ+'models',{headers:{Authorization:'Bearer '+AI.key}});
if(!r.ok)throw new Error(r.status==400||r.status==401||r.status==403?'The key was not accepted':'Could not reach the service ('+r.status+')');const j=await r.json();
if(AI.prov=='gemini')return j.models.filter(m=>(m.supportedGenerationMethods||[]).includes('generateContent')&&/^models\/gemini/.test(m.name)&&!/(embed|tts|image|audio|live|vision|robotics|computer)/.test(m.name)).map(m=>m.name.slice(7));
return j.data.filter(m=>m.active!==false&&!/(whisper|tts|guard|playai|orpheus|prompt)/i.test(m.id)).map(m=>m.id).sort()}
// a sensible first choice from the list: a fast "flash" or a large instruction model
// Gemini: the newest stable "flash-lite" (its free tier allows hundreds of checks a day; full "flash" only about 20),
// then "flash"; never preview or exp. The list comes oldest first.
const gemV=m=>parseFloat((m.match(/gemini-(\d+(?:\.\d+)?)/)||[])[1])||0,newest=l=>l.slice().sort((a,b)=>gemV(b)-gemV(a))[0];
const aiPick=l=>AI.prov=='or'?(['google/gemma-4-31b','nvidia/nemotron-3-ultra','google/gemma','meta-llama/llama','qwen/','deepseek/','openrouter/free'].map(x=>l.find(m=>m.startsWith(x))).find(Boolean)||l[0]):AI.prov=='local'?(['qwen3','gemma3','qwen2.5','llama3'].map(x=>l.find(m=>m.startsWith(x))).find(Boolean)||l[0]):AI.prov=='gemini'?(newest(l.filter(m=>/^gemini-[\d.]+-flash-lite$/.test(m)))||newest(l.filter(m=>/^gemini-[\d.]+-flash$/.test(m)))||newest(l.filter(m=>/flash/.test(m)))||l[0]):(l.find(m=>/gpt-oss-120b/.test(m))||l.find(m=>/llama-3\.3-70b/.test(m))||l.find(m=>/qwen/.test(m))||l.find(m=>/gpt-oss|llama/.test(m))||l[0]);
// how much of the free limit is left, per service and model. Groq sends the real numbers in its reply headers;
// Gemini sends nothing, so the app counts its own checks and learns the daily limit from Gemini's "limit reached" reply.
// The day follows US Pacific time, as both free limits do (Gemini's resets at midnight there).
// Every helper takes the service (p), since one sentence can be checked by several AIs.
const ptNow=()=>{const n=new Date();return new Date(n.toLocaleString('en-US',{timeZone:'America/Los_Angeles'}))};
const ptDay=()=>{const d=ptNow();return `${d.getFullYear()}-${pad(d.getMonth()+1)}-${pad(d.getDate())}`};
const ptReset=()=>{const la=ptNow(),nx=new Date(la);nx.setHours(24,0,0,0);return new Date(Date.now()+(nx-la)).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const mOf=p=>AIS.models[p]||'',uKey=p=>p+':'+mOf(p);
// OpenRouter's free day is a UTC day (it resets at midnight UTC, 6 AM in Bangladesh), so its count is kept apart
const utcDay=()=>new Date().toISOString().slice(0,10),utcReset=()=>{const d=new Date();d.setUTCHours(24,0,0,0);return d.toLocaleTimeString([],{hour:'numeric',minute:'2-digit'})};
const useOf=p=>{const or=p=='or',f=or?'useU':'use',d=or?utcDay():ptDay();if(!AIS[f]||AIS[f].d!==d)AIS[f]={d,m:{}};return AIS[f]};
function aiU(p){const U=useOf(p),k=uKey(p);return U.m[k]||(U.m[k]={n:0,tok:0})}
const aiLim=p=>(AIS.lim||(AIS.lim={}))[uKey(p)]||(AIS.lim[uKey(p)]={});
// Groq's "2m59.5s" / "7.66s" / "120ms" → seconds
const durS=s=>{if(!s)return 0;let t=0;String(s).replace(/([\d.]+)(ms|h|m|s)/g,(_,v,u)=>{t+=v*({ms:.001,s:1,m:60,h:3600})[u]});return Math.ceil(t)};
const durTxt=s=>s<60?pl(s,'second'):s<3600?pl(Math.ceil(s/60),'minute'):pl(Math.round(s/3600),'hour');
const num=x=>x==null||x===''||isNaN(x)?null:+x;
function groqHead(r){const h=k=>r.headers.get('x-ratelimit-'+k),u=aiU('groq'),left=num(h('remaining-requests'));
if(left==null)return;u.left=left;u.max=num(h('limit-requests'));u.tleft=num(h('remaining-tokens'));u.tmax=num(h('limit-tokens'))}
// an error that says whether trying the other service makes sense (busy, out of limit, no internet) or not (bad key)
const aiErr=(msg,swap)=>Object.assign(new Error(msg),{swap});
async function aiFail(r,p){const g=p=='gemini',other=g?'Groq':'Gemini',M=mOf(p);
if(p=='or'){let j={};try{j=await r.json()}catch(e){}const msg=String(j.error?.message||''),raw=String(j.error?.metadata?.raw||''),u=aiU(p);
if(r.status==401||r.status==403)return aiErr(`OpenRouter did not accept the key (error ${r.status}); check Settings.`,0);
if(r.status==429&&/per-day|per day/i.test(msg)){u.out=1;saveAI();return aiErr(`Today's 50 free OpenRouter checks are used up (all free models share them). They start again at ${utcReset()}. Meanwhile you can check with another AI.`,1)}
if(r.status==429)return aiErr(/upstream|provider/i.test(msg+raw)?`OpenRouter: ${M} is busy right now. Try again soon, or pick another free model in Settings.`:'Too many checks this minute on OpenRouter (20 a minute). Try again in a minute.',1);
if(/data policy|privacy/i.test(msg))return aiErr('OpenRouter blocks free models with your privacy settings: allow them at openrouter.ai/settings/privacy (see the README).',1);
return aiErr(`OpenRouter (${M}): ${msg||'error '+r.status}`,1)}
if(r.status>=500)return aiErr(`${AINAME[p]} is busy right now (error ${r.status}; not a limit). Try again in a little while.`,1);
if(r.status!=429)return aiErr(r.status==400||r.status==401||r.status==403?`${AINAME[p]} did not accept the key or model (error ${r.status}); check Settings.`:`${AINAME[p]} error ${r.status}`,r.status==404);
const u=aiU(p),l=aiLim(p);let j={};try{j=await r.json()}catch(e){}
if(g){const det=j.error?.details||[],v=(det.find(x=>/QuotaFailure/.test(x['@type']))?.violations||[])[0]||{},wait=durS(det.find(x=>/RetryInfo/.test(x['@type']))?.retryDelay);
const q=v.quotaId||'',lim=num(v.quotaValue);
if(/PerDay/i.test(q)){if(lim)l.day=lim;u.out=1;saveAI();return aiErr(`Today's free limit for ${M}${lim?` (${lim} checks)`:''} is used up. It starts again at ${ptReset()}. Meanwhile pick another model in Settings, or use ${other}.`,1)}
saveAI();return aiErr(`Too many checks this minute${lim?` (the free limit is ${lim})`:''}. Try again in ${durTxt(wait||60)}.`,1)}
groqHead(r);const ra=num(r.headers.get('retry-after')),msg=String(j.error?.message||'');
if(/per day|\(RPD\)|\(TPD\)/i.test(msg)){u.out=1;saveAI();return aiErr(`Today's free limit for ${M} on Groq is used up${ra?`; it opens again in ${durTxt(ra)}`:''}. Meanwhile pick another model in Settings, or use ${other}.`,1)}
saveAI();return aiErr(`Too many checks this minute. Try again in ${durTxt(ra||durS((msg.match(/try again in ([\d.hms]+)/i)||[])[1])||60)}.`,1)}
// one short line for the screen: what is left today, and the tokens used
function aiQuota(p){const u=aiU(p),l=aiLim(p),M=mOf(p),tk=u.tok?` · ${u.tok.toLocaleString()} tokens used today`:'',h=`${AINAME[p]} · ${M}: `;
if(u.left!=null&&p=='groq')return h+`${u.left.toLocaleString()}${u.max?' of '+u.max.toLocaleString():''} checks left today${u.tleft!=null?` · ${u.tleft.toLocaleString()}${u.tmax?' of '+u.tmax.toLocaleString():''} tokens left this minute`:''}${tk}`;
if(p=='or'){const all=Object.entries(useOf(p).m).filter(([k])=>k.startsWith('or:')).reduce((a,[,v])=>a+v.n,0);return h+(u.out?`today's 50 free checks are used up (they start again at ${utcReset()})`:`about ${Math.max(0,50-all)} of 50 free checks left today (all free models together)`)+tk}
if(u.out)return h+`today's free limit is used up (starts again at ${ptReset()})${tk}`;
if(l.day)return h+`about ${Math.max(0,l.day-u.n)} of ${l.day} checks left today (resets ${ptReset()})${tk}`;
return h+`${pl(u.n,'check')} today${tk}${p=='gemini'?'. Gemini does not say how many are left; the app learns the daily limit the first time it is reached.':''}`}
// the limit lines for the given services (only those with a key and model)
const aiQ=(...ps)=>[...new Set(ps.length?ps:[AI.prov])].filter(p=>p&&aiReady(p)).map(p=>`<p class="aiq">${esc(aiQuota(p))}</p>`).join('');
const wait=ms=>new Promise(f=>setTimeout(f,ms));
// Ollama takes a few seconds to load a model; start that when the test starts (it then stays loaded for 30 minutes)
const aiWarm=()=>{if(AI.prov=='local'&&aiOn())fetch(OLL()+'/api/chat',{method:'POST',body:JSON.stringify({model:mOf('local'),keep_alive:'30m'})}).catch(()=>{})};
async function aiCall0(prompt,p){const u=aiU(p),M=mOf(p),K=AIS.keys[p];let r;
if(p=='local'){try{r=await fetch(OLL()+'/api/chat',{method:'POST',headers:{'Content-Type':'application/json'},
body:JSON.stringify({model:M,stream:false,format:'json',think:false,keep_alive:'30m',options:{temperature:.2},messages:[{role:'user',content:prompt}]})})}
catch(e){throw ollNo()}
if(!r.ok){let m='';try{m=(await r.json()).error||''}catch(e){}throw aiErr(`Local AI (${M}): ${m||'error '+r.status}`,1)}
const j=await r.json();u.n++;u.tok+=(j.prompt_eval_count||0)+(j.eval_count||0);saveAI();return j.message?.content||''}
try{r=p=='gemini'?await fetch(GEM+'models/'+encodeURIComponent(M)+':generateContent',{method:'POST',headers:{'Content-Type':'application/json','x-goog-api-key':K},
body:JSON.stringify({contents:[{parts:[{text:prompt}]}],generationConfig:{responseMimeType:'application/json',temperature:.2}})})
:await fetch((p=='or'?ORT:GROQ)+'chat/completions',{method:'POST',headers:{'Content-Type':'application/json',Authorization:'Bearer '+K},
body:JSON.stringify({...(p=='or'&&M!='openrouter/free'?{models:[M,'openrouter/free']}:{model:M}),temperature:.2,response_format:{type:'json_object'},messages:[{role:'user',content:prompt}]})})}
catch(e){throw aiErr(`Could not reach ${AINAME[p]}; check the internet.`,1)}
if(!r.ok)throw await aiFail(r,p);const j=await r.json();u.n++;u.out=0;
if(p=='gemini'){u.tok+=j.usageMetadata?.totalTokenCount||0;saveAI();return((j.candidates||[])[0]?.content?.parts||[]).filter(x=>!x.thought).map(x=>x.text||'').join('')}
if(p=='or'){if(j.error)throw aiErr(`OpenRouter (${M}): ${j.error.message||'error'}`,1);VIA.or=j.model||'';u.tok+=j.usage?.total_tokens||0;saveAI();return j.choices?.[0]?.message?.content||''}
groqHead(r);u.tok+=j.usage?.total_tokens||0;saveAI();return j.choices[0].message.content}
// OpenRouter: when the chosen free model is busy it answers with another free one (its "models" fallback list);
// VIA says which model really answered, so the result can say so
const VIA={};
// how often each AI's verdict matched the learner's own decision ("It's right" = correct or minor, "It was wrong" = wrong);
// kept per AI and model in this browser, shown in Settings
function aiScore(r,ok){const all=[r.aj,...(r.ops||[]).filter(o=>o.a).map(o=>o.a)].filter(Boolean);if(!all.length)return;const A=AIS.agree||(AIS.agree={});
all.forEach(a=>{const k=a.by+':'+(a.via||mOf(a.by)),x=A[k]||(A[k]={n:0,y:0});x.n++;if((a.v!='wrong')==!!ok)x.y++});saveAI()}
function vAgree(){const L=Object.entries(AIS.agree||{}).filter(([,x])=>x.n).sort((a,b)=>b[1].y/b[1].n-a[1].y/a[1].n||b[1].n-a[1].n);if(!L.length)return'';
return `<h3 class="aih">How often each AI agreed with you</h3><p class="aimsg">After each sentence you mark right or wrong; this counts how often each AI said the same.</p>
<div class="agree">${L.map(([k,x])=>{const i=k.indexOf(':'),p=k.slice(0,i),pc=Math.round(x.y/x.n*100);return `<div class="ag"><span>${esc(AINAME[p]||p)} <small>${esc(k.slice(i+1))}</small></span><span class="agb"><i style="width:${pc}%"></i></span><b>${pc}%</b><small>${x.y}/${x.n}</small></div>`}).join('')}</div>`}
// each AI's usual time for a check (a running average), for the countdown while it checks
const aiAvg=p=>(AIS.avg||{})[p]||(p=='local'?25000:6000);
async function aiCall(prompt,p){const t0=Date.now(),x=await aiCall0(prompt,p),a=AIS.avg||(AIS.avg={}),d=Date.now()-t0;a[p]=a[p]?Math.round(a[p]*.7+d*.3):d;saveAI();return x}
// one service, with a single quiet retry when it is only busy (Gemini's 503 "overloaded" comes and goes within seconds)
async function aiAsk(prompt,p=AI.prov){try{return await aiCall(prompt,p)}catch(e){if(!/busy/.test(e.message))throw e;await wait(2000);return aiCall(prompt,p)}}
// en: feedback in English (Local AI: small models write poor Bangla, and a shorter answer comes back sooner on a CPU)
const sentPrompt=(w,d,t,en)=>`You are an English teacher for a Bangladeshi student preparing for a vocabulary exam.
The student wrote a sentence to practise the word "${w}" (${d.pos}; meaning: ${d.en}; Bangla: ${d.bn}).
Sentence: "${t}"
Judge it. Reply with JSON only, in this shape:
{"verdict":"correct" | "minor" | "wrong",
 "uses_word":true|false, "meaning_ok":true|false, "grammar_ok":true|false, "natural":true|false,
 "feedback":"${en?'1-2 short sentences in simple English':'2-3 short sentences in simple Bangla (Bengali script; English words may stay in English)'}: what is right or wrong with the use of the word, the grammar and how natural it sounds",
 "better":"the student's sentence rewritten: corrected if it has mistakes, otherwise a more polished, exam-level version of the same idea (it MUST still contain the word ${w} or a form of it; never replace ${w} with another word)",
 "examples":["2 English sentences on the same grammar pattern as the student's sentence, each with a different subject AND a different situation, so each one shows a new use of ${w} (or a form of it) in the same meaning. Do not just swap one word. For example, if a student practising 'frugal' wrote 'My father is frugal with money.', good ones are 'The hostel students are frugal with food at the end of the month.' and 'Our school was frugal with paper during the exam season.'"]}
"correct" = the word is used in the right meaning and the sentence is grammatical and natural; "minor" = right meaning but small grammar or style problems; "wrong" = the word is missing or used in a wrong meaning, or the sentence makes no sense.`;
function aiParse(s){const m=String(s).match(/\{[\s\S]*\}/);const o=JSON.parse(m?m[0]:s);return{v:['correct','minor','wrong'].includes(o.verdict)?o.verdict:'minor',fb:String(o.feedback||''),better:String(o.better||''),ex:(Array.isArray(o.examples)?o.examples:[]).filter(x=>typeof x=='string'&&x.trim()).map(x=>x.trim()).slice(0,2),
flags:[['uses_word','word used'],['meaning_ok','meaning'],['grammar_ok','grammar'],['natural','natural']].filter(([k])=>typeof o[k]=='boolean').map(([k,l])=>[l,o[k]])}}

// ---------- sentence making ----------
// ST = {ns, i, text, res: null | {grammar: 'wait'|'off'|[matches], has: bool, ai?}, ok, bad}
// grammar: LanguageTool's free public API (no key; about 20 checks a minute). Meaning: the learner compares with
// the book's example and marks it; Google or Chrome's built-in AI (when the browser has it) can give a second opinion.
const hasAI=()=>typeof LanguageModel!='undefined';
const stemOf=w=>w.replace(/(e|y)$/,'').slice(0,Math.max(4,Math.min(w.length-1,6)));
const usesWord=(n,t)=>{const ws=t.toLowerCase().match(/[a-z-]+/g)||[];return family(n).some(x=>[x.w,...x.alt].some(f=>{const st=stemOf(f);return ws.some(y=>y.startsWith(st))}))};
function startSent(from,max=SO.count){const ns=shuffle(from.filter(has)).slice(0,max);if(!ns.length){toast('No words in this part');return}ST={ns,from,i:0,text:'',res:null,ok:0,bad:[]};scrollTo(0,0)}
async function checkSent(){const z=ST,t=z.text.trim(),n=z.ns[z.i];if(!t)return;z.res={grammar:'wait',has:usesWord(n,t)};render();if(aiOn())aiSent();
try{const r=await fetch('https://api.languagetool.org/v2/check',{method:'POST',body:new URLSearchParams({text:t,language:'en-US'})});if(!r.ok)throw 0;
const j=await r.json();if(ST!==z||!z.res)return;z.res.grammar=j.matches.map(m=>({o:m.offset,l:m.length,msg:m.message,fix:m.replacements.slice(0,3).map(x=>x.value)}))}
catch(e){if(ST!==z||!z.res)return;z.res.grammar='off'}render()}
const aiErrTxt=e=>e instanceof SyntaxError?'The AI gave an answer the app could not read; try again.':e.message||'The AI check failed.';
const aiErrOf=(p,e)=>{const t=aiErrTxt(e);return t.includes(AINAME[p])||t.includes(mOf(p))?t:`${AINAME[p]}: ${t}`};
// small models sometimes "correct" a sentence by dropping the word itself: a rewrite or example without the word is thrown away
const aiJudge=async(z,p)=>{const n=z.ns[z.i],a=aiParse(await aiAsk(sentPrompt(VWL[n-1],D(n),z.text.trim(),p=='local'),p));
if(a.better&&!usesWord(n,a.better)){a.lost=a.better;a.better=''}a.ex=a.ex.filter(x=>usesWord(n,x));
const via=p=='or'&&VIA.or&&VIA.or!=mOf(p)&&!VIA.or.startsWith(mOf(p).replace(/:free$/,''))?VIA.or:'';return{...a,by:p,via}};
// the chosen AI checks; if it fails (busy, out of its limit, offline, a broken answer) the app says so and the learner
// picks another AI with the named buttons; it never switches by itself
async function aiSent(){const z=ST,n=z.ns[z.i],d=D(n),w=VWL[n-1];if(!z.res)return;Object.assign(z.res,{ai:'…',aj:null,note:'',busy:AI.prov});if(!z.res.ops)z.res.ops=[];render();
if(aiOn()){const m=AI.prov;let a=null,msg='';
try{a=await aiJudge(z,m)}catch(e){msg=aiErrOf(m,e)+(PROVS.some(q=>q!=m&&aiReady(q))?' You can check it with another AI: tap its button above.':'')}
if(ST===z&&z.res){if(a){z.res.ai='';z.res.aj=a}else z.res.ai=msg}render();return}
try{if(await LanguageModel.availability()=='unavailable')throw 0;const m=await LanguageModel.create();
const a=await m.prompt(`A student learning English vocabulary wrote this sentence to practise the word "${w}" (${d.pos}: ${d.en}).\nSentence: "${z.text.trim()}"\nIs "${w}" used with the right meaning, and is the sentence grammatical? Answer in at most 3 short lines: first "Correct" or "Not correct", then why, then a corrected sentence if needed.`);
if(ST===z)z.res.ai=a.trim()}catch(e){if(ST===z)z.res.ai='Chrome\'s built-in AI is not ready on this device.'}render()}
// sentences that use a word, all from the book (no AI): its example, the close-word groups' examples,
// the fill-in sentence with the word put in, and the learner's own sentences marked right
const wordSents=n=>{const d=D(n),w=VWL[n-1],out=[d.ex,...bookEx(n)];if(d.fb&&/_{2,}/.test(d.fb))out.push(d.fb.replace(/_{2,}/,w));
sentOf(n).forEach(e=>{if(e.ok)out.push(e.fix||e.t)});return[...new Set(out.map(x=>x.trim()))]};
// while an AI checks: a ring that fills over the AI's usual time, with the seconds waited, and below it a word to
// revise (its meaning and memory trick, no sentences) that changes every 10 seconds; a thin bar shows when.
// The word stays the same across re-renders (the grammar result arrives meanwhile); a 1-second ticker updates only this box.
const WAIT={t0:0,n:0,at:0,p:'',pt:0};
const waitPick=()=>{const cur=ST&&ST.ns[ST.i],ok=x=>has(x)&&x!=cur,seen=Object.keys(S.w).map(Number).filter(ok),all=seen.length>=5?seen:Array.from({length:N},(_,i)=>i+1).filter(ok);return all[Math.floor(Math.random()*all.length)]};
const waitNow=()=>{const el=Date.now()-WAIT.pt,ex=aiAvg(WAIT.p);return{f:Math.min(1,el/ex),s:Math.round(el/1000),over:el>ex,txt:el<ex?`usually about ${Math.round(ex/1000)} s · about ${Math.max(1,Math.ceil((ex-el)/1000))} s left`:'taking longer than usual…'}};
const waitIn=()=>{const n=WAIT.n,d=D(n),w=VWL[n-1];return `<p class="wmk">Meanwhile, revise a word</p><div class="wbar"><span style="animation-delay:-${((Date.now()-WAIT.at)/1000).toFixed(1)}s"></span></div>
<p class="ww"><b>${esc(w)}</b> <span class="wpos">${esc(d.pos)}</span></p><p class="wbn">${esc(d.bn)}</p>
<div class="hook"><span class="hk">Memory trick</span><p>${esc(d.mn)}</p></div>`};
function waitBox(p){if(!WAIT.t0){WAIT.t0=WAIT.at=Date.now();WAIT.n=waitPick()}if(WAIT.p!=p){WAIT.p=p;WAIT.pt=Date.now()}const q=waitNow();
return `<div class="await" id="aiwait"><div class="wtop"><div class="wring${q.over?' over':''}" id="airing"><svg viewBox="0 0 44 44" aria-hidden="true"><circle class="rb" cx="22" cy="22" r="19"/><circle class="rf" cx="22" cy="22" r="19" pathLength="100" stroke-dasharray="100" stroke-dashoffset="${(100-q.f*100).toFixed(1)}"/></svg><b id="aisec">${q.s}</b></div>
<div><p class="wt">${esc(AINAME[p]||'AI')} is checking your sentence</p><p class="wl" id="ailft">${q.txt}</p></div></div>${WAIT.n?`<div id="aiword">${waitIn()}</div>`:''}</div>`}
setInterval(()=>{const e=document.getElementById('aiwait');if(!e){WAIT.t0=0;WAIT.p='';return}const q=waitNow(),g=document.getElementById('airing');
if(g){g.classList.toggle('over',q.over);g.querySelector('.rf').setAttribute('stroke-dashoffset',(100-q.f*100).toFixed(1));g.querySelector('b').textContent=q.s}
const l=document.getElementById('ailft');if(l)l.textContent=q.txt;
if(Date.now()-WAIT.at>10000){WAIT.n=waitPick()||WAIT.n;WAIT.at=Date.now();const w=document.getElementById('aiword');if(w)w.innerHTML=waitIn()}},1000);
// any AI by name: the first answer is the main one (asking that AI again replaces it); the others are second opinions
// that show under it. "Ask all" asks every AI that has not answered yet.
const aiDone=(r,q)=>!!(r.aj&&r.aj.by==q||(r.ops||[]).some(o=>o.p==q&&o.a)),aiBusy=(r,q)=>!!(r.ai=='…'&&r.busy==q||(r.ops||[]).some(o=>o.p==q&&o.st));
const aiOthers=r=>r?PROVS.filter(q=>aiReady(q)&&!aiDone(r,q)&&!aiBusy(r,q)):[];
async function aiSent2(p){const z=ST,r=z.res;if(!r)return;if(!r.ops)r.ops=[];if(p=='all'){aiOthers(r).forEach(q=>aiSent2(q));return}
if(!aiReady(p)||aiBusy(r,p))return;
if(!r.aj||r.aj.by==p){if(p==AI.prov&&aiOn())return aiSent();Object.assign(r,{ai:'…',busy:p,aj:null,note:''});render();
try{const a=await aiJudge(z,p);if(ST===z&&z.res===r){r.aj=a;r.ai=''}}catch(e){if(ST===z&&z.res===r)r.ai=aiErrOf(p,e)}render();return}
r.ops=r.ops.filter(o=>o.p!=p);const o={p,st:'…'};r.ops.push(o);render();
try{o.a=await aiJudge(z,p)}catch(e){o.err=aiErrOf(p,e)}o.st='';if(ST===z&&z.res===r)render()}
const aiBtns=r=>{const ready=PROVS.filter(aiReady),left=aiOthers(r).length;
if(!ready.length)return hasAI()?`<button class="ghost sm" data-act="sai">Ask Chrome AI</button>`:`<a class="ghost sm" href="#/settings">Set up AI check</a>`;
return ready.map(q=>{const b=aiBusy(r,q),d=aiDone(r,q);return `<button class="ghost sm${d?' asked':''}" data-act="sai2" data-p="${q}"${b?' disabled':''}>${b?`${esc(AINAME[q])} is checking…`:d?`Ask ${esc(AINAME[q])} again`:`Ask ${esc(AINAME[q])}`}</button>`}).join('')
+(left>1?`<button class="ghost sm" data-act="sai2" data-p="all">Ask all ${left}</button>`:'')};
// the word's other examples in its close-word groups (no repeats of the main one)
const bookEx=n=>{const w=VWL[n-1],seen=new Set([D(n).ex.trim()]),out=[];groupsOf(n).forEach(g=>WD_CONF[g].w.forEach(x=>{if(x.w==w&&!seen.has(x.ex.trim())){seen.add(x.ex.trim());out.push(x.ex)}}));return out};
function hlText(t,ms){let out='',at=0;[...ms].sort((a,b)=>a.o-b.o).forEach(m=>{if(m.o<at)return;out+=esc(t.slice(at,m.o))+`<span class="gerr">${esc(t.slice(m.o,m.o+m.l))||'&nbsp;'}</span>`;at=m.o+m.l});return out+esc(t.slice(at))}
// before the test: which AI checks the sentences (or none); a missing key can be pasted right here
function vSentPick(){const ch=[['gemini',AINAME.gemini],['groq',AINAME.groq],['or',AINAME.or],['local','Local AI (Ollama, this computer)'],['','No AI']],p=AI.prov,ok=!p||aiReady(p);
const note=v=>!v?'Grammar check and the book\'s examples only':aiReady(v)?`${v=='local'?'Set up':'Key saved'} · ${AIS.models[v]}`:v=='local'?'Not set up yet':'No key yet';
return `<div class="sbar"><button class="x" data-act="sback" aria-label="Back">✕</button><div class="prog"><span style="width:0"></span></div><span class="cnt">${pl(SNS?SNS.length:Math.min(SO.count,rangeNums('write').filter(has).length),'word')}</span></div>
<article class="card q"><p class="qk">Write sentences</p><p class="qs">Which AI should check your sentences?</p>
<div class="opts">${ch.map(([v,l],i)=>`<button class="opt${p==v?' right':''}" data-act="aiprov" data-v="${v}"><kbd>${bn(i+1)}</kbd><span>${l}<small class="optnote">${esc(note(v))}</small></span></button>`).join('')}</div>
${p&&!aiReady(p)?`${aiSteps(p)}${aiKeyBox(p,AIS.keys[p]||'','Save &amp; load models')}${AIM.msg?`<p class="aimsg">${msgH(AIM.msg)}</p>`:''}`:AIM.msg?`<p class="aimsg">${msgH(AIM.msg)}</p>`:''}
${p&&aiReady(p)?`${aiQ(p)}<p class="aimsg"><a href="#/settings">Change the ${p=='local'?'model':'key or model'} in Settings</a></p>`:''}</article>
<div class="actions"><button class="go wide" data-act="sgo"${ok?'':' disabled'}>Start writing</button><p class="keys">Keys: 1–5, Enter</p></div>`}
function vSentRun(){const z=ST,T=z.ns.length;if(z.i>=T)return vSentEnd();const n=z.ns[z.i],d=D(n),w=VWL[n-1],r=z.res,t=z.text.trim();
let out='';if(r){const g=r.grammar;let aiOut='';
out=`<div class="why ${r.has&&Array.isArray(g)&&!g.length?'ok':Array.isArray(g)&&!g.length&&!r.has?'bad':g=='wait'||g=='off'?'':'bad'}">
<p class="verdict"${r.has?' style="color:var(--good)"':''}>${r.has?'✓ Uses the word':'✗ The word "'+esc(w)+'" (or a form of it) is not in the sentence'}</p>
${g=='wait'?'<p class="tip">Checking grammar…</p>':g=='off'?'<p class="tip">Grammar check needs the internet (or the free limit is reached; wait a minute).</p>':!g.length?'<p class="verdict" style="color:var(--good)">✓ No grammar or spelling mistakes found</p>':
`<p class="verdict">${pl(g.length,'grammar point')}</p><p class="mine">${hlText(t,g)}</p><ul class="gl">${g.map(m=>`<li>${esc(m.msg)}${m.fix.length?` → <b>${m.fix.map(esc).join(' / ')}</b>`:''}</li>`).join('')}</ul>`}</div>
<div class="model"><p class="qk">Examples from the book: does your sentence use it like these?</p><p><b>${esc(w)}</b>: ${esc(d.bn)}</p><p class="ex">${mark(d.ex,w)}</p><p class="tip">${esc(d.exb)}</p>
${bookEx(n).map(x=>`<p class="ex more">${mark(x,w)}</p>`).join('')}</div>`;
const aiNow=`${r.ai&&r.ai!='…'?`<p class="ai">${msgH(r.ai)}</p>${r.ai!='…'&&!r.aj?aiQ(AI.prov):''}`:''}${(r.ops||[]).filter(o=>o.err).map(o=>`<p class="ai">${msgH(o.err)}</p>`).join('')}${r.ai=='…'?waitBox(r.busy):(r.ops||[]).some(o=>o.st)?waitBox((r.ops.find(o=>o.st)||{}).p):''}
<div class="aibar">${aiBtns(r)}<button class="ghost sm" data-act="sgoogle">Ask Google</button></div>`;
if(r.aj){const all=[r.aj,...(r.ops||[]).filter(o=>o.a).map(o=>o.a)],a=r.aj,two=all.length>1;
const box=(a,lab)=>`<div class="why aiv ${a.v=='correct'?'ok':'bad'}"><p class="verdict"${a.v=='minor'?' style="color:var(--hard)"':''}>${lab}: ${a.v=='correct'?'✓ Correct and natural':a.v=='minor'?'Almost: small problems':'✗ Not correct'}</p>
${a.flags.length?`<p class="flags">${a.flags.map(([l,ok])=>`<span class="${ok?'y':'n'}">${ok?'✓':'✗'} ${l}</span>`).join('')}</p>`:''}<p class="tip">${esc(a.fb)}</p>${a.via?`<p class="aiq">${esc(mOf(a.by))} was busy, so OpenRouter answered with ${esc(a.via)} (also free).</p>`:''}</div>`;
const sug=(a,lab)=>a.lost&&!a.better?`<p class="qk">${lab}The AI's rewrite left out “${esc(w)}”, so it is not shown: “${esc(a.lost)}”. Try “Ask AI again” or another AI.</p>`:a.better?`<p class="qk">${lab}${a.better.trim()==t?'Your sentence is already good':a.v=='correct'?'Your sentence, a little more polished':'Your sentence, corrected'}</p><p class="better">${mark(a.better,w)}</p>`:'';
const seenB=new Set(),sugs=all.filter(x=>x.lost&&!x.better||x.better&&!seenB.has(x.better.trim())&&seenB.add(x.better.trim())).map(x=>sug(x,two?AINAME[x.by]+': ':'')).join('');
const wset=x=>new Set(x.toLowerCase().match(/[a-z']+/g)||[]),near=(a,b)=>{const A=wset(a),B=wset(b),c=[...A].filter(x=>B.has(x)).length;return c/Math.max(1,Math.min(A.size,B.size))>.7};
const exs=all.flatMap(x=>x.ex||[]).reduce((o,x)=>(o.length<2&&!near(x,t)&&!o.some(y=>near(x,y))&&o.push(x),o),[]);
aiOut=`${r.note?`<p class="ainote">${esc(r.note)}</p>`:''}${all.map((x,i)=>box(x,two?AINAME[x.by]+(i?' (second opinion)':''):'AI')).join('')}
${two&&new Set(all.map(x=>x.v)).size>1?`<p class="ainote">The AIs do not agree. Compare with the book's examples below and decide.</p>`:''}${aiQ(...all.map(x=>x.by))}
${sugs?`<div class="aisug">${sugs}</div>`:''}${exs.length?`<div class="aiex"><p class="qk">More sentences like yours (AI) <small>· tap ☆ to keep one with your sentence</small></p>${exs.map((x,i)=>{const on=(r.sv||[]).includes(x);return `<p class="ex exs"><button class="star sm${on?' on':''}" data-act="sexsave" data-i="${i}" aria-pressed="${on}" aria-label="${on?'Kept':'Keep this sentence'}">${on?'★':'☆'}</button><span>${mark(x,w)}</span></p>`}).join('')}</div>`:''}`;r.exs=exs}
out=`<div class="aipart">${aiOut}${aiNow}</div>`+out}
return `<div class="sbar"><button class="x" data-act="squit" aria-label="Stop">✕</button><div class="prog"><span style="width:${Math.round(z.i/T*100)}%"></span></div><span class="cnt">${z.i+1}/${T}</span></div>
<article class="card q"><p class="qk">Make a sentence with this word (বাক্য গঠন করো)</p><p class="qw">${esc(w)} ${sayBtn(w)}</p>
<textarea id="stext" rows="3" spellcheck="false" autocorrect="off" autocomplete="off" autocapitalize="sentences" placeholder="Write your sentence here…"${r?' readonly':''}>${esc(z.text)}</textarea>${r?'':sentLast(n)}${out}</article>
<div class="actions">${!r?`<button class="go wide" data-act="scheck"${t?'':' disabled'}>Check</button><p class="keys">Key: Ctrl+Enter</p>`:
`<div class="endbtns"><button class="ghost" data-act="sedit">Change it</button>${r.aj&&r.aj.v=='wrong'?`<button class="ghost" data-act="smark" data-ok="1">It's right</button><button class="go danger" data-act="smark" data-ok="0">It was wrong</button>`:`<button class="ghost danger" data-act="smark" data-ok="0">It was wrong</button><button class="go" data-act="smark" data-ok="1">It's right</button>`}</div>`}</div>`}
function vSentEnd(){const z=ST,T=z.ns.length,wn=[...new Set(z.bad)];
return `<div class="end"><p class="score"><b>${bn(z.ok)}</b>/${bn(T)}</p><h1 class="title">${z.ok==T?'All correct':'Good practice'}</h1>
<p class="lead">${wn.length?`The ${pl(wn.length,'word')} you got wrong come back in today's review.`:'Every sentence was right.'}</p>
${wn.length?`<div class="list">${wn.map(n=>`<a class="li" href="#/w/${n}"><span class="num">${bn(n)}</span><b>${esc(VWL[n-1])}</b><span class="m">${esc(D(n).bn)}</span></a>`).join('')}</div>`:''}
<p class="lead"><a href="#/sent/${wn.length?'fix':'all'}">See all your saved sentences</a></p>
<div class="endbtns"><button class="ghost" data-act="sdone">Done</button><button class="go" data-act="sagain">More words</button></div></div>`}

// ---------- saved sentences ----------
// every sentence marked right or wrong is kept (in the progress, so it moves with the file): the text, the grammar
// points, the AI's feedback and its corrected version. At most 5 a word and 600 in all; the oldest go first.
const SENT_W=5,SENT_MAX=600;
function sentSave(n,ok){const t=ST.text.trim();if(!t)return;const r=ST.res||{},a=r.aj,g=Array.isArray(r.grammar)?r.grammar:[];
const e={id:Date.now().toString(36)+Math.random().toString(36).slice(2,6),n,t,d:today(),ok:ok?1:0};
if(a){e.v=a.v;if(a.fb)e.fb=a.fb;if(a.better&&a.better.trim()!=t)e.fix=a.better;e.by=a.by}
if(g.length)e.g=g.map(m=>m.msg+(m.fix.length?' → '+m.fix.join(' / '):''));if(r.sv&&r.sv.length)e.sv=r.sv.slice();
aiScore(r,ok);
const L=S.sent||(S.sent=[]);L.push(e);const mine=L.filter(x=>x.n==n);
if(mine.length>SENT_W)mine.slice(0,mine.length-SENT_W).forEach(x=>L.splice(L.indexOf(x),1));
if(L.length>SENT_MAX)L.splice(0,L.length-SENT_MAX);save()}
const sentOf=n=>(S.sent||[]).filter(e=>e.n==n).reverse();
const toFix=e=>!e.ok&&!e.got;
const sdate=d=>{const k=dayDiff(d,today());return k==0?'today':k==1?'yesterday':new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'})};
// one saved sentence; word: show which word it was for (in the full list)
function sentHtml(e,word){const w=VWL[e.n-1];
return `<div class="se ${e.ok?'ok':toFix(e)?'bad':'got'}"><p class="seh"><span class="${e.ok?'y':e.got?'':'n'}">${e.ok?'✓ Right':e.got?'✓ Learnt (was wrong)':'✗ Wrong'}</span>${word?` · <a href="#/w/${e.n}">${esc(w)}</a>`:''} · ${sdate(e.d)}</p>
<p class="mine">${mark(e.t,w)}</p>${e.g?`<ul class="gl">${e.g.map(x=>`<li>${esc(x)}</li>`).join('')}</ul>`:''}${e.fb?`<p class="tip">${esc(e.fb)}</p>`:''}
${e.fix?`<p class="better">→ ${mark(e.fix,w)}</p>`:''}${e.sv?`<div class="sesv"><p class="qk">Kept from the AI</p>${e.sv.map(x=>`<p class="ex">${mark(x,w)}</p>`).join('')}</div>`:''}<p class="seb">${toFix(e)?`<button class="ghost sm" data-act="sgot" data-id="${e.id}">Got it</button>`:''}<button class="ghost sm" data-act="sdel" data-id="${e.id}" aria-label="Delete this sentence">Delete</button></p></div>`}
// the last sentence for this word, shown in the test before writing a new one
function sentLast(n){const e=sentOf(n)[0];if(!e)return'';const w=VWL[e.n-1];
return `<details class="slast"><summary>Your last sentence with this word</summary><p class="qk">${sdate(e.d)}: ${e.ok?'right':'wrong'}</p><p>${mark(e.t,w)}</p>${e.fix?`<p class="better">→ ${mark(e.fix,w)}</p>`:''}</details>`}
const SVF={fix:'To fix',right:'Right',all:'All'};
function vSents(p){const f=SVF[p]?p:'fix',L=(S.sent||[]).slice().reverse(),cnt={fix:L.filter(toFix).length,right:L.filter(e=>e.ok).length,all:L.length};
const ls=L.filter(e=>f=='all'||(f=='fix'?toFix(e):e.ok)),fixNs=[...new Set(L.filter(toFix).map(e=>e.n))];
return `<a class="backlink" href="#/write">← Sentences</a><h1 class="title">My sentences</h1>
<p class="lead">Every sentence you marked right or wrong in “Write sentences”, newest first, with what was wrong and the corrected version. Tap “Got it” when you have learnt a mistake.</p>
<div class="days filt">${Object.entries(SVF).map(([k,l])=>`<a class="chip${f==k?' on':''}" href="#/sent/${k}">${l} <small>${cnt[k]}</small></a>`).join('')}</div>
${f=='fix'&&fixNs.length?`<div class="startbar"><p>${pl(fixNs.length,'word')} to fix</p><button class="go" data-act="sredo">Write these again</button></div>`:''}
<div class="sents">${ls.length?ls.map(e=>sentHtml(e,1)).join(''):`<p class="empty">${f=='fix'?'No mistakes to fix.':'No sentences yet.'} Sentences are saved when you mark them right or wrong in “Write sentences”.</p>`}</div>`}

// ---------- sign in with Google: the same progress on every device ----------
// sync.js (Firebase) is loaded only when used. Two progresses are merged, never just overwritten:
// a word keeps the record with more answers; daily counts keep the larger number; sentences are joined
// (a deleted one stays deleted); stars and words-a-day follow whichever was changed last. The theme stays
// per device. "Erase progress" and "Load from file" stamp S.rs, so they win over what was there before them.
// opened as a file (file://): browsers load no modules there and Google allows no sign-in, so the online app is the way
const LOCAL=location.protocol=='file:',SITE='https://atiq-rahman.github.io/500-words/';
const SYKEY='vocab500-sync',SY={mod:null,user:null,state:'',err:'',at:0,t:0};
const canon=o=>JSON.stringify(o,(k,v)=>v&&typeof v=='object'&&!Array.isArray(v)?Object.keys(v).sort().reduce((a,x)=>(a[x]=v[x],a),{}):v);
const sentDate=e=>e.id||'';
function mergeS(a,b){const c=o=>JSON.parse(JSON.stringify(o));
const ra=a.rs||0,rb=b.rs||0;
if(ra!=rb){const nw=ra>rb?a:b,old=ra>rb?b:a;if((old.at||0)<Math.max(ra,rb))return{...c(nw),theme:a.theme}}
const o={...S0,...c(b),...c(a)};
o.w={};new Set([...Object.keys(a.w||{}),...Object.keys(b.w||{})]).forEach(k=>{const x=(a.w||{})[k],y=(b.w||{})[k];
if(!x||!y){o.w[k]=c(x||y);return}const sx=(x.r||0)+(x.x||0),sy=(y.r||0)+(y.x||0);o.w[k]=c(sx!=sy?(sx>sy?x:y):(x.due>=y.due?x:y))});
['log','newOn','extraOn'].forEach(f=>{o[f]={...(b[f]||{})};Object.entries(a[f]||{}).forEach(([k,v])=>{o[f][k]=Math.max(v,o[f][k]||0)})});
o.qz={...(b.qz||{})};Object.entries(a.qz||{}).forEach(([k,v])=>{const y=o.qz[k]||[0,0];o.qz[k]=[Math.max(v[0],y[0]),Math.max(v[1],y[1])]});
o.revDone={...(b.revDone||{})};Object.entries(a.revDone||{}).forEach(([k,v])=>{if(!o.revDone[k]||v>o.revDone[k])o.revDone[k]=v});
const cs=(a.ct||0)>=(b.ct||0)?a:b;o.star=c(cs.star||[]);o.daily=cs.daily||S0.daily;o.ct=Math.max(a.ct||0,b.ct||0);
o.sentDel=[...new Set([...(b.sentDel||[]),...(a.sentDel||[])])].slice(-400);const del=new Set(o.sentDel),by={};
[...(b.sent||[]),...(a.sent||[])].forEach(e=>{if(del.has(e.id))return;const p=by[e.id];by[e.id]=p?{...p,...e,got:p.got||e.got?1:undefined}:c(e)});
const L=Object.values(by).sort((x,y)=>sentDate(x)<sentDate(y)?-1:1),cnt={};
o.sent=L.reverse().filter(e=>(cnt[e.n]=(cnt[e.n]||0)+1)<=SENT_W).slice(0,SENT_MAX).reverse();
o.theme=a.theme;o.at=Math.max(a.at||0,b.at||0);o.rs=Math.max(ra,rb)||undefined;if(!o.rs)delete o.rs;return o}
const busy=()=>!!(SES||QZ||ST||SPICK);
const syncHooks={
user(u){SY.user=u;if(u)lsSet(WKEY,'1');SY.state=u?'on':'off';try{u?localStorage.setItem(SYKEY,'1'):localStorage.removeItem(SYKEY)}catch(e){}if(u)SY.err='';if(!busy())render()},
// the online copy changed (or was read first): merge it in; return what to write back, if it differs
remote(r){const m=r?mergeS(S,r):S;if(canon(m)!=canon(S)){S=m;try{localStorage.setItem(KEY,JSON.stringify(S))}catch(e){}if(!busy())render()}
SY.at=Date.now();SY.err='';const out=canon(m);return r&&out==canon(r)?null:out},
saved(){SY.at=Date.now();SY.err='';if(location.hash.startsWith('#/settings')&&!busy())render()},
error(m){SY.err=m;if(!busy())render()}};
function syncLoad(){if(LOCAL)return Promise.resolve(null);if(!SY.mod){SY.state='loading';SY.mod=import('./sync.js').then(m=>{SY.m=m;m.start(syncHooks);return m}).catch(()=>{SY.mod=null;SY.state='off';SY.err='Could not reach Google; check the internet. Progress is kept on this device.';render();return null})}return SY.mod}
// after each save, send the progress a moment later (several quick saves become one write)
function syncPush(){if(!SY.user)return;clearTimeout(SY.t);SY.t=setTimeout(()=>{SY.mod&&SY.mod.then(m=>m&&m.push(canon(S)))},1500)}
const syncTime=t=>t?new Date(t).toLocaleTimeString([],{hour:'numeric',minute:'2-digit'}):'';
function vSync(){if(LOCAL)return `<section class="set"><h2>Sync with Google</h2><p>Signing in works only in the online app, not in this copy opened from a file. Open <a href="${SITE}" target="_blank" rel="noopener">${SITE.replace('https://','')}</a> and sign in there; it works offline too once opened.</p>
<p>To take this copy's progress there: “Save to file” below, then “Load from file” in the online app (before or after signing in).</p></section>`;
const u=SY.user;if(!u&&!SY.mod&&!SY.err)setTimeout(syncLoad);
return `<section class="set"><h2>Sync with Google</h2>${u?`<div class="syu">${u.photo?`<img src="${esc(u.photo)}" alt="" referrerpolicy="no-referrer">`:''}<p><b>${esc(u.name||u.email)}</b>${u.name?`<br><small>${esc(u.email)}</small>`:''}</p></div>
<p>Your progress and saved sentences sync by themselves to every device where you sign in with this account.${SY.at?` Last synced at ${syncTime(SY.at)}.`:''}</p>
${SY.err?`<p class="aimsg">${esc(SY.err)}</p>`:''}<button class="ghost" data-act="sout">Sign out</button>`
:`<p>Sign in with your Google (Gmail) account to keep the same progress and saved sentences on your phone and computer. Free. Without signing in, everything stays on this device.</p>
${SY.err?`<p class="aimsg">${esc(SY.err)}</p>`:''}<button class="go" data-act="sin"${SY.state=='loading'?' disabled':''}>${SY.state=='loading'?'Connecting…':'Sign in with Google'}</button>`}</section>`}

// ---------- first open: sign in (or carry on without) ----------
// signing in is the main way, but never required: the app must still open offline, inside Shobdo (embed),
// and in an iPhone home-screen app, where Google's sign-in window may not open.
const WKEY='vocab500-welcome',RKEY='vocab500-remind';
const lsGet=k=>{try{return localStorage.getItem(k)}catch(e){return'1'}},lsSet=(k,v)=>{try{localStorage.setItem(k,v)}catch(e){}};
const wantWelcome=()=>!EMBED&&!LOCAL&&!SY.user&&!lsGet(WKEY)&&!lsGet(SYKEY)&&!busy();
const preSync=()=>{if(!SY.mod&&!SY.err)setTimeout(syncLoad)};
function vWelcome(){preSync();const has=Object.keys(S.w).length,ld=SY.state=='loading';
return `<div class="welcome"><img src="icon.svg" alt="" class="wlogo"><h1 class="title">Vocab 500</h1>
<p class="lead">500 exam words with Bangla meaning, memory tricks, quizzes and sentence practice.</p>
<button class="go wide" data-act="sin"${ld?' disabled':''}>${ld?'Connecting…':'Sign in with Google'}</button>
<p class="wnote">${has?`Keeps the progress on this device (${pl(has,'word')}) safe, and the same on your phone and computer.`:'Your progress and sentences stay safe and are the same on your phone and computer.'} Free.</p>
${SY.err?`<p class="aimsg">${esc(SY.err)}</p>`:''}
<button class="linkbtn" data-act="wskip">Continue without signing in</button>
<p class="wnote sm">Progress then stays only in this browser. You can sign in any time in Settings.</p></div>`}
// once there is some progress to lose, a reminder on Today (again a week after "Not now")
function vRemind(started){if(EMBED||LOCAL||SY.user||lsGet(SYKEY)||started<20)return'';const r=lsGet(RKEY);if(r&&dayDiff(r,today())<7)return'';preSync();
return `<div class="remind"><p><b>Keep your ${pl(started,'word')} safe.</b> Sign in with Google so the progress is not lost if this browser's data is cleared, and to use it on another device.</p>
${SY.err?`<p class="aimsg">${esc(SY.err)}</p>`:''}<div class="rbtn"><button class="ghost sm" data-act="rlater">Not now</button><button class="go sm" data-act="sin"${SY.state=='loading'?' disabled':''}>Sign in</button></div></div>`}

// ---------- my progress ----------
// a bar per day; each bar shows its number on hover / focus, and the table under it has every number
function barChart(rows,label,unit){const mx=Math.max(1,...rows.map(r=>r.v)),last=rows.length-1;
return `<div class="chart"><p class="cmax">${mx} ${unit}</p><div class="bars" role="img" aria-label="${esc(label)}">${rows.map((r,i)=>`<div class="bc${i<2?' bl':i>last-2?' br':''}" tabindex="0" data-tip="${esc(r.tip)}">${i==last&&r.v?`<em>${r.v}</em>`:''}<span class="bv" style="height:${r.v/mx*100}%"></span></div>`).join('')}</div>
<div class="bx">${rows.map((r,i)=>`<small>${i%2==last%2?esc(r.k):''}</small>`).join('')}</div>
<details class="ctab"><summary>Show as a table</summary><table><tbody>${rows.map(r=>`<tr><td>${esc(r.tip.split(':')[0])}</td><td>${r.v}</td></tr>`).join('')}</tbody></table></details></div>`}
const pct=(a,b)=>b?Math.round(a/b*100):0;
const dShort=d=>new Date(d+'T00:00:00').toLocaleDateString('en-GB',{day:'numeric',month:'short'});
function vProgress(){const t=today(),ns=Object.keys(S.w).map(Number),lv=[0,0,0,0];for(let n=1;n<=N;n++)lv[level(n)]++;
const started=ns.length,st=streak(),days=Array.from({length:14},(_,i)=>addDays(t,i-13));
const qz=S.qz||{},q7=days.slice(7).reduce((a,d)=>{const x=qz[d];return x?[a[0]+x[0],a[1]+x[1]]:a},[0,0]);
const L=S.sent||[],sr=L.filter(e=>e.ok).length,sf=L.filter(toFix).length;
const nw14=days.reduce((a,d)=>a+((S.newOn||{})[d]||0),0),pace=nw14/14,left=N-started;
const finish=pace>0&&left>0?addDays(t,Math.ceil(left/pace)):'';
const due=Array.from({length:7},(_,i)=>{const d=addDays(t,i);return{d,v:ns.filter(n=>i?S.w[n].due==d:S.w[n].due<=d).length}});
const hard=ns.filter(n=>(S.w[n].x||0)>0).sort((a,b)=>S.w[b].x-S.w[a].x||a-b).slice(0,8);
const miss={};L.filter(e=>!e.ok).forEach(e=>miss[e.n]=(miss[e.n]||0)+1);const missN=Object.keys(miss).map(Number).sort((a,b)=>miss[b]-miss[a]||a-b).slice(0,6);
const tile=(v,l,s)=>`<div class="tile"><b>${v}</b><span>${l}</span>${s?`<small>${s}</small>`:''}</div>`;
return `<a class="backlink" href="#/">← Today</a><h1 class="title">My progress</h1>
<div class="tiles">${tile(`${started}<i>/${N}</i>`,'words started',finish?`all 500 by ${dShort(finish)} at this pace`:left?'':'every word started')}
${tile(lv[2]+lv[3],'remembered',`${lv[3]} mastered`)}${tile(st,st==1?'day in a row':'days in a row')}
${tile(q7[1]?pct(q7[0],q7[1])+'%':'–','quiz answers right',q7[1]?`last 7 days, ${q7[0]} of ${q7[1]}`:'no quiz in the last 7 days')}
${tile(L.length?pct(sr,L.length)+'%':'–','sentences right',L.length?`<a href="#/sent">${sf} to fix</a>`:'none written yet')}</div>
<section class="dsec"><h2>Cards studied, last 14 days</h2>${barChart(days.map(d=>{const v=(S.log||{})[d]||0,nv=(S.newOn||{})[d]||0;return{k:d==t?'Today':dShort(d).split(' ')[0],v,tip:`${d==t?'Today':dShort(d)}: ${v} cards${nv?`, ${nv} new`:''}`}}),'Cards studied each day','cards')}
<p class="cnote">${nw14?`${nw14} new words in these 14 days, about ${pace.toFixed(1)} a day.`:'No new words in these 14 days.'}</p></section>
<section class="dsec"><h2>Where the 500 words are</h2><div class="seg" role="img" aria-label="${LEVEL.map((l,i)=>`${l}: ${lv[i]}`).join(', ')}">${lv.map((c,i)=>c?`<span class="lv${i}" style="flex:${c}" title="${LEVEL[i]}: ${c}"></span>`:'').join('')}</div>
<div class="legend dl">${LEVEL.map((l,i)=>`<span><i class="lv${i}"></i>${l} <b>${lv[i]}</b></span>`).join('')}</div></section>
<section class="dsec"><h2>Reviews coming up</h2>${barChart(due.map((x,i)=>({k:i==0?'Today':i==1?'Tmrw':dShort(x.d).split(' ')[0],v:x.v,tip:`${i==0?'Today (and overdue)':i==1?'Tomorrow':dShort(x.d)}: ${x.v} words`})),'Words due for review each day','words')}</section>
<section class="dsec"><h2>Weeks</h2><div class="wks">${Array.from({length:WEEKS()},(_,i)=>{const w=i+1,[a,z]=weekRange(w),tot=z-a+1;let s=0,r=0;for(let n=a;n<=z;n++){const l=level(n);if(l)s++;if(l>=2)r++}
return `<a class="wk" href="#/learn" title="Week ${w}: ${s} of ${tot} started, ${r} remembered"><span>Week ${w}</span><span class="wkb"><i class="lv1" style="width:${pct(s,tot)}%"></i><i class="lv2" style="width:${pct(r,tot)}%"></i></span><small>${r}/${tot}</small></a>`}).join('')}</div>
<p class="cnote">Light bar: started · green: remembered (the number).</p></section>
${hard.length?`<section class="dsec"><h2>Words you forget most</h2><div class="chips">${hard.map(n=>`<a class="wchip lv${level(n)}" href="#/w/${n}">${esc(VWL[n-1])} <small>×${S.w[n].x}</small></a>`).join('')}</div></section>`:''}
${missN.length?`<section class="dsec"><h2>Sentence mistakes by word</h2><div class="chips">${missN.map(n=>`<a class="wchip" href="#/w/${n}">${esc(VWL[n-1])} <small>×${miss[n]}</small></a>`).join('')}</div><p class="cnote"><a href="#/sent">See all your sentences</a></p></section>`:''}`}

// ---------- quiz ----------
// kinds: wb word → Bangla · bw Bangla → word · ew English meaning → word · fb fill the blank · cf close words
//        ps part of speech of a word in the family · wf word family: "abate (verb) → its noun?"
const POSN={n:'noun',v:'verb',adj:'adjective',adv:'adverb'},POSB={noun:'বিশেষ্য',verb:'ক্রিয়া',adjective:'বিশেষণ',adverb:'ক্রিয়াবিশেষণ'};
const POSL=p=>`${p} · ${POSB[p]}`;
// a word's family from its "forms": "abridgement / abridgment (n): … · abridged (adj)" → [{w,alt,p:[…]}], the word itself first
const FAM={};
function family(n){if(FAM[n])return FAM[n];const d=D(n),out=[{w:VWL[n-1],alt:[],p:d.pos.split(',').map(x=>x.trim()).filter(x=>POSB[x]),base:true}];
(d.forms||'').split(' · ').forEach(s=>{const m=s.match(/^([^():]+?)\s*\(([^)]+)\)/);if(!m)return;const ws=m[1].split('/').map(x=>x.trim().toLowerCase()).filter(Boolean),
p=[...new Set(m[2].split(/[,\/]/).map(x=>POSN[x.trim()]).filter(Boolean))];if(p.length&&ws.length&&!ws.some(x=>/\s/.test(x)))out.push({w:ws[0],alt:ws.slice(1),p,bn:s.split(':').slice(1).join(':').trim()})});
return FAM[n]=out}
// made-up wrong forms to fill the options when the family is small: abate → abation, abatity …
const FAKE={noun:['ion','ity','ure','ism','al','ery'],adjective:['ous','ful','ic','ish','ant','al'],verb:['ize','ify','ate','en'],adverb:['ally','ously','ively','wise','ward']};
function fakes(fam,t,k,ans){const all=new Set(fam.flatMap(x=>[x.w,...x.alt]));const out=[];
const w=fam[0].w,st=w.replace(/(ness|ment|ion|ity|ous|ive|ful|ate|ize|ent|ant|ance|ence|ism|al|ic|y|e)$/,'');
for(const suf of shuffle(FAKE[t].slice()))for(const f of [st+suf,w+suf])if(f.length>st.length+1&&f!=w&&!all.has(f)&&!out.includes(f)&&!/(.)\1\1/.test(f)&&f.slice(-3)!=ans.slice(-3)){out.push(f);if(out.length>=k)return out;break}return out}
function psItem(n){const ms=family(n).filter(x=>x.p.length==1);if(!ms.length)return null;const m=ms[Math.floor(Math.random()*ms.length)];
return{kind:'ps',n,prompt:m.w,sub:m.base?'':`(${VWL[n-1]} পরিবারের শব্দ)`,opts:['noun','verb','adjective','adverb'].map(POSL),ans:POSL(m.p[0])}}
function wfItem(n){const fam=family(n),base=fam[0];if(!base.p.length)return null;
const ok=fam.filter(x=>!x.base&&x.w!=base.w&&x.p.length==1&&!base.p.includes(x.p[0])&&fam.filter(y=>!y.base&&y.p.includes(x.p[0])).length==1);if(!ok.length)return null;
const m=ok[Math.floor(Math.random()*ok.length)],t=m.p[0];
const wrong=shuffle(fam.filter(x=>x!=m&&!x.p.includes(t)).map(x=>x.w)).slice(0,3);wrong.push(...fakes(fam,t,3-wrong.length,m.w));if(wrong.length<3)return null;
return{kind:'wf',n,q:`What is its ${t}? (${POSB[t]} রূপ কোনটি?)`,prompt:base.w,sub:base.p.join(', '),opts:shuffle([m.w,...wrong.slice(0,3)]),ans:m.w}}
const famLine=n=>family(n).map(x=>`${x.w} (${x.p.join(', ')})${x.bn?': '+x.bn:''}`).join(' · ');
function cfItem(g,i){const G=WD_CONF[g],[s,a]=G.q[i];return{kind:'cf',g,n:(G.w.find(x=>x.w==a)||{}).n||0,prompt:s,opts:shuffle(G.w.map(x=>x.w)),ans:a}}
function makeQuiz(ns,count,withClose,withFam=true){const pool=READY,Q=[],used=new Set(),kinds=['wb','bw','ew','fb',...(withFam?['ps','wf','wf']:[])];
const others=n=>shuffle(pool.filter(x=>x!=n)).slice(0,3);
const mc=(n,k)=>{const d=D(n),w=VWL[n-1],o=others(n);if(k=='ps')return psItem(n);if(k=='wf')return wfItem(n);
if(k=='wb')return{kind:k,n,prompt:w,opts:shuffle([d.bn,...o.map(x=>D(x).bn)]),ans:d.bn};
return{kind:k,n,prompt:k=='bw'?d.bn:k=='ew'?d.en:d.fb,opts:shuffle([w,...o.map(x=>VWL[x-1])]),ans:w}};
if(withClose){const gs=new Set();ns.forEach(n=>groupsOf(n).forEach(g=>gs.add(g)));const cf=[];gs.forEach(g=>WD_CONF[g].q.forEach((_,i)=>cf.push(cfItem(g,i))));
shuffle(cf).slice(0,Math.round(count*.3)).forEach(x=>Q.push(x))}
let order=shuffle(ns),j=0,guard=0;
while(Q.length<count&&guard++<count*30){const n=order[j%order.length],k=kinds[Math.floor(Math.random()*kinds.length)];j++;if(j%order.length==0)order=shuffle(ns);
if(used.has(k+n)&&used.size<ns.length*kinds.length)continue;const it=mc(n,k);if(!it)continue;used.add(k+n);Q.push(it)}
return shuffle(Q)}
function startQuiz(items,again){if(!items.length){toast('No words to quiz in this part');return}QZ={items,i:0,pick:null,right:0,wrong:[],again};scrollTo(0,0)}
const QK={wb:'Which is its Bangla meaning?',bw:'Which word means this?',ew:'Which word has this meaning?',fb:'Which word fills the blank?',cf:'Close words: which one fits?',ps:'What part of speech is it? (কোন পদ?)'};
function vQuizRun(){const z=QZ,T=z.items.length;if(z.i>=T)return vQuizEnd();const it=z.items[z.i],ans=z.pick!=null,ok=ans&&it.opts[z.pick]==it.ans;
const blank=s=>esc(s).replace('___','<span class="blank" aria-label="blank">&nbsp;</span>');
const pr=it.kind=='wb'||it.kind=='ps'||it.kind=='wf'?`<p class="qw">${esc(it.prompt)} ${sayBtn(it.prompt)}</p>${it.sub?`<p class="qsub">${esc(it.sub)}</p>`:''}`:it.kind=='fb'||it.kind=='cf'?`<p class="qs">${blank(it.prompt)}</p>`:`<p class="qs">${esc(it.prompt)}</p>`;
const pct=Math.round(z.i/T*100);
let why='';if(ans){if(it.kind=='cf'){const G=WD_CONF[it.g],x=G.w.find(y=>y.w==it.ans);why=`<b>${esc(it.ans)}</b>: ${esc(x.u)}<span class="tip">${esc(G.tip)}</span>`}
else if(it.kind=='ps'||it.kind=='wf'){const d=D(it.n);why=`<b>${esc(VWL[it.n-1])}</b>: ${esc(d.bn)}<span class="tip">Family: ${esc(famLine(it.n))}</span>`}
else{const d=D(it.n);why=`<b>${esc(VWL[it.n-1])}</b>: ${esc(d.bn)}<span class="tip">${esc(d.mn)}</span>`}}
return `<div class="sbar"><button class="x" data-act="qquit" aria-label="Stop">✕</button><div class="prog"><span style="width:${pct}%"></span></div><span class="cnt">${z.i+1}/${T}</span></div>
<article class="card q"><p class="qk">${esc(it.q||QK[it.kind])}</p>${pr}
<div class="opts${it.kind=='wb'||it.kind=='ps'?' bnopts':''}">${it.opts.map((o,i)=>{const c=!ans?'':o==it.ans?' right':i==z.pick?' wrong':' dim';return `<button class="opt${c}" data-act="pick" data-i="${i}"${ans?' disabled':''}><kbd>${bn(i+1)}</kbd><span>${esc(o)}</span></button>`}).join('')}</div>
${ans?`<div class="why ${ok?'ok':'bad'}"><p class="verdict">${ok?'Right':'Not quite'}</p><p>${why}</p></div>`:''}</article>
<div class="actions">${ans?`<button class="go wide" data-act="next">${z.i+1<T?'Next question':'See result'}</button><p class="keys">Key: Enter</p>`:`<p class="keys">Keys: 1–${it.opts.length}</p>`}</div>`}
function vQuizEnd(){const z=QZ,T=z.items.length,pct=Math.round(z.right/T*100),wn=[...new Set(z.wrong.filter(has))],qn=[...new Set(z.items.map(it=>it.n).filter(x=>x&&has(x)))];
return `<div class="end"><p class="score"><b>${bn(z.right)}</b>/${bn(T)}</p><h1 class="title">${pct>=80?'Excellent':pct>=50?'Good going':'Have another look'}</h1>
<p class="lead">${wn.length?`The ${pl(wn.length,'word')} you missed come back in today's review.`:'All correct.'}</p>
${wn.length?`<div class="list">${wn.map(n=>`<a class="li" href="#/w/${n}"><span class="num">${bn(n)}</span><b>${esc(VWL[n-1])}</b><span class="m">${esc(D(n).bn)}</span></a>`).join('')}</div>`:''}
<div class="endbtns"><button class="ghost" data-act="qdone">Done</button>${wn.length?`<button class="ghost" data-act="qwrong">Quiz the missed ones</button>`:''}<button class="go" data-act="qagain">New quiz</button></div>
${qn.length?`<div class="qsent"><p class="big">Practise sentences with these words? <small>(বাক্য গঠন)</small></p><p>Write your own sentence with each word; the AI checks it.</p>
<div class="endbtns">${wn.length?`<button class="go" data-act="qsent" data-w="miss">The ${pl(wn.length,'missed word')}</button>`:''}<button class="${wn.length?'ghost':'go'}" data-act="qsent" data-w="all">All ${pl(qn.length,'word')} of this quiz</button></div></div>`:''}</div>`}

// ---------- actions ----------
function readNums(k){const a=$('#'+k+'a'),z=$('#'+k+'z');if(!a)return;const r=RG[k];r.a=Math.min(N,Math.max(1,toInt(a.value)||1));r.z=Math.min(N,Math.max(1,toInt(z.value)||r.a));r.d=-1;r.custom=true}
function act(el){const A=el.dataset,s=SES,z=QZ;
switch(A.act){
case'say':say(A.w);return;
case'find':find(A.w);return;
case'star':{const n=+A.n,i=S.star.indexOf(n);i>=0?S.star.splice(i,1):S.star.push(n);S.ct=Date.now();save();break}
case'rb':{const w=+A.b;setRange(A.k,w,A.k=='learn'?(w-1)*7+1:revDay(w));RG[A.k].custom=false;break}
case'rd':setRange(A.k,RG[A.k].w,+A.d);RG[A.k].custom=false;break;
case'rc':readNums(A.k);break;
case'today':startToday();break;
case'extra':{const t=today();S.extraOn=S.extraOn||{};S.extraOn[t]=(S.extraOn[t]||0)+5;save();startSession('today',nextNew(newLeftToday()));break}
case'learn':startSession('learn',rangeNums('learn'));break;
case'show':s.shown=true;break;
case'rate':{const n=s.q[s.i];rate(n,A.r);s.count[A.r]++;if(A.r=='again'&&(s.again[n]||0)<2){s.again[n]=(s.again[n]||0)+1;s.q.splice(Math.min(s.q.length,s.i+4),0,n)}s.i++;s.shown=false;if(s.i>=s.q.length&&s.rev){S.revDone[revKey(s.rev)]=today();save()}scrollTo(0,0);break}
case'quit':if(s.i>0&&s.i<s.q.length&&!confirm('Stop now? What you have done so far is kept.'))return;SES=null;break;
case'done':SES=null;break;
case'check':{const ns=SES.seen;SES=null;startQuiz(makeQuiz(ns,Math.min(20,Math.max(5,ns.length*2)),true),{ns});break}
case'qc':QO.count=+A.c;break;
case'sc':SO.count=+A.c;break;
case'qw':QO.weak=!QO.weak;break;
case'qcl':QO.close=!QO.close;break;
case'qfm':QO.fam=!QO.fam;break;
case'quiz':{let ns=rangeNums('quiz').filter(has);if(QO.weak){ns=ns.filter(n=>level(n)==1);if(!ns.length){toast('No words in this part are still being learnt');return}}startQuiz(makeQuiz(ns,QO.count,QO.close,QO.fam),{ns,count:QO.count,close:QO.close,fam:QO.fam});break}
case'gquiz':startQuiz(shuffle(WD_CONF[A.g].q.map((_,i)=>cfItem(A.g,i))),{g:A.g});break;
case'pick':{if(z.pick!=null)return;z.pick=+A.i;const it=z.items[z.i],ok=it.opts[z.pick]==it.ans;if(ok)z.right++;else z.wrong.push(it.n);
const qz=S.qz||(S.qz={}),q=qz[today()]||(qz[today()]=[0,0]);q[1]++;if(ok)q[0]++;if(it.n)quizMark(it.n,ok);else save();break}
case'next':z.i++;z.pick=null;scrollTo(0,0);break;
case'qquit':if(z.i>0&&z.i<z.items.length&&!confirm('Stop the quiz?'))return;QZ=null;break;
case'qdone':QZ=null;break;
case'sent':SPICK=true;AIM.list=null;AIM.msg='';scrollTo(0,0);break;
case'sgo':SPICK=false;aiWarm();if(SNS)startSent(SNS,SNS.length);else startSent(rangeNums('write'));SNS=null;break;
case'sback':SPICK=false;SNS=null;break;
case'qsent':{const ns=A.w=='miss'?[...new Set(z.wrong.filter(has))]:[...new Set(z.items.map(it=>it.n).filter(x=>x&&has(x)))];QZ=null;SNS=ns;SPICK=true;AIM.list=null;AIM.msg='';scrollTo(0,0);break}
case'scheck':checkSent();return;
case'sai':aiSent();return;
case'sgot':{const e=(S.sent||[]).find(x=>x.id==A.id);if(e){e.got=1;save()}break}
case'sdel':{if(!confirm('Delete this sentence?'))return;S.sent=(S.sent||[]).filter(x=>x.id!=A.id);S.sentDel=[...(S.sentDel||[]),A.id].slice(-400);save();break}
case'wskip':lsSet(WKEY,'1');break;
case'rlater':lsSet(RKEY,today());break;
case'sin':SY.err='';if(SY.m)SY.m.signIn();else syncLoad().then(m=>m&&m.signIn());break;
case'sout':if(!confirm('Sign out? Your progress stays on this device; it just stops syncing.'))return;SY.mod&&SY.mod.then(m=>m&&m.signOut());try{localStorage.removeItem(SYKEY)}catch(e){}return;
case'sredo':{const L=(S.sent||[]).filter(toFix);startSent([...new Set(L.map(e=>e.n))]);break}
case'sai2':aiSent2(A.p);return;
case'sexsave':{const r=ST&&ST.res,x=r&&(r.exs||[])[+A.i];if(!x)return;r.sv=r.sv||[];r.sv=r.sv.includes(x)?r.sv.filter(y=>y!=x):[...r.sv,x];break}
// Google reads only about 32 words of a search, so the ask stays short and the student's sentence comes last
case'sgoogle':{const w=VWL[ST.ns[ST.i]-1];find(w,`Is "${w}" used correctly here? Fix the grammar but keep the word "${w}" in the corrected sentence: "${ST.text.trim()}"`);return}
case'sedit':ST.res=null;break;
case'smark':{const n=ST.ns[ST.i],ok=A.ok=='1';sentSave(n,ok);if(ok)ST.ok++;else ST.bad.push(n);quizMark(n,ok);ST.i++;ST.text='';ST.res=null;scrollTo(0,0);break}
case'squit':if(ST.i>0&&ST.i<ST.ns.length&&!confirm('Stop writing?'))return;ST=null;break;
case'sdone':ST=null;break;
case'sagain':startSent(ST.from);break;
case'qwrong':{const wn=[...new Set(z.wrong.filter(has))];startQuiz(makeQuiz(wn,Math.max(5,wn.length*2),false),{ns:wn,count:Math.max(5,wn.length*2)});break}
case'qagain':{const a=z.again||{};startQuiz(a.g?shuffle(WD_CONF[a.g].q.map((_,i)=>cfItem(a.g,i))):makeQuiz(a.ns,a.count||10,a.close!==false,a.fam!==false),a);break}
case'ixf':IX.f=A.v;break;
case'add':{const n=+A.n;S.w[n]={b:1,due:today(),r:0,x:0,at:today()};save();toast('Added to today');break}
case'known':{const n=+A.n,o=rec(n)||{r:0,x:0,at:today()};S.w[n]={...o,b:4,due:addDays(today(),INT[4])};save();toast(`OK, it will come back once in ${INT[4]} days`);break}
case'daily':S.daily=+A.c;S.ct=Date.now();save();resetRanges();break;
case'theme':S.theme=A.v;save();break;
case'aimodel':AI.model=A.v;saveAI();AIM.msg='Model changed. Test it?';break;
case'aiprov':if(AI.prov!=A.v){AI.prov=A.v;AIM.list=null;AIM.msg='';saveAI()}break;
case'aimodels':{const k=($('#aikey')||{}).value||'';AI.key=k.trim();saveAI();if(!AI.key&&AI.prov!='local'){AIM.msg='Paste the key first';break}AIM.msg='Loading models…';render();
aiModels().then(l=>{AIM.list=l;if(!l.includes(AI.model))AI.model=aiPick(l);saveAI();AIM.msg=l.length?'Saved. Choose a model if you like, then Test it.':AI.prov=='local'?'Ollama has no models yet. Run: ollama pull qwen3:4b':'No usable models for this key'}).catch(e=>{AIM.list=null;AIM.msg=e.message||'Could not load models'}).then(render);return}
case'aitest':AIM.msg='Testing…';render();aiAsk(sentPrompt('abate',D(2),'The storm abated after midnight.',AI.prov=='local')).then(x=>{const a=aiParse(x);AIM.msg=`Works. (${AI.model} said: ${a.v})`}).catch(e=>{AIM.msg=e instanceof SyntaxError?'It answered, but not in the expected form; try another model':e.message||'Failed'}).then(render);return
case'export':{const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([JSON.stringify(S)],{type:'application/json'}));a.download=`vocab500-${today()}.json`;a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000);return}
case'import':{const f=document.createElement('input');f.type='file';f.accept='.json,application/json';f.onchange=()=>{const x=f.files[0];if(!x)return;x.text().then(t=>{try{const o=JSON.parse(t);if(o.v!=1||!o.w)throw 0;if(!confirm('Replace your current progress with the one in this file?'))return;S={...S0,...o,theme:S.theme,rs:Date.now()};save();resetRanges();render();toast('Progress loaded')}catch(e){toast('This is not a Vocab 500 progress file')}})};f.click();return}
case'reset':if(!confirm('Erase the record of every word you have studied?'))return;S={...JSON.parse(JSON.stringify(S0)),theme:S.theme,rs:Date.now()};save();resetRanges();toast('Progress erased');break;
default:return}
render()}
function applyTheme(){const t=S.theme=='system'?(matchMedia('(prefers-color-scheme: dark)').matches?'dark':'light'):S.theme;document.documentElement.dataset.theme=t}

document.addEventListener('click',e=>{const b=e.target.closest('[data-act]');if(!b)return;if(b.tagName=='INPUT'){act(b);return}e.preventDefault();act(b)});
document.addEventListener('change',e=>{if(e.target.id=='aimodel'){AI.model=e.target.value;saveAI();AIM.msg='Model changed. Test it?';render()}});
document.addEventListener('input',e=>{if(e.target.id=='stext'&&ST){const had=!!ST.text.trim();ST.text=e.target.value;if(had!=!!ST.text.trim()){const b=$('[data-act=scheck]');if(b)b.disabled=!ST.text.trim()}return}if(e.target.id=='q'){IX.q=e.target.value;$('#list').innerHTML=listHtml()}});
const click0=s=>{const b=$(s);if(b&&!b.disabled)b.click()};
document.addEventListener('keydown',e=>{
if(e.target.tagName=='TEXTAREA'){if(e.key=='Enter'&&(e.ctrlKey||e.metaKey)){e.preventDefault();click0('[data-act=scheck]')}else if(e.key=='Escape')e.target.blur();return}
if(e.target.tagName=='INPUT'){if(e.key=='Enter'&&e.target.id=='aikey'){e.preventDefault();click0('[data-act=aimodels]');return}if(e.key=='Enter'&&/^(learn|quiz|write)[az]$/.test(e.target.id)){readNums(e.target.id.slice(0,-1));render()}return}
if(e.ctrlKey||e.metaKey||e.altKey)return;
const click=s=>{const b=$(s);if(b){e.preventDefault();b.click();return true}return false};
const k=e.key.replace(/[০-৯]/g,c=>BN.indexOf(c));
if(SES){if(e.key=='Escape')return click('[data-act=quit]');if(e.key==' '||e.key=='Enter'){if(click('[data-act=show]'))return;if(e.key=='Enter')click('[data-act=rate][data-r=good]');else e.preventDefault();return}
const r={1:'again',2:'hard',3:'good',4:'easy'}[k];if(r)click(`[data-act=rate][data-r=${r}]`);return}
if(SPICK){if(e.key=='Escape')return click('[data-act=sback]');if(/^[1-5]$/.test(k))return click(`.opts [data-act=aiprov]:nth-child(${k})`);if(e.key=='Enter')click('[data-act=sgo]:not([disabled])');return}
if(ST){if(e.key=='Escape')return click('[data-act=squit]');if(ST.res&&e.key=='Enter')click('[data-act=smark].go');return}
if(QZ){if(e.key=='Escape')return click('[data-act=qquit]');if(/^[1-9]$/.test(k))return click(`[data-act=pick][data-i="${+k-1}"]:not([disabled])`);if(e.key=='Enter')click('[data-act=next]')}});
window.addEventListener('hashchange',()=>{if(SES||QZ||ST||SPICK){SES=null;QZ=null;ST=null;SPICK=false}render();scrollTo(0,0)});
try{matchMedia('(prefers-color-scheme: dark)').addEventListener('change',()=>{if(S.theme=='system')applyTheme()})}catch(e){}
window.addEventListener('storage',e=>{if(e.key==KEY){S=load();render()}});
// #/start (library.html#vocab/start in Shobdo) opens straight into today's study
if(location.hash=='#/start'){history.replaceState(null,'','#/');if(dueList().length||newLeftToday())startToday()}
if('serviceWorker' in navigator&&location.protocol.startsWith('http'))navigator.serviceWorker.register('sw.js').catch(()=>{});
resetRanges();
render();
try{if(localStorage.getItem(SYKEY))syncLoad()}catch(e){}
