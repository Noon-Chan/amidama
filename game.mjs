import {seed,toggle,route,winner,rows,cols,rotateBoard,reverseOwners,mirrorColumn} from './logic.mjs?v6';
import {chooseMove,chooseInlet,key,levels} from './cpu.mjs?v7';
import {setAudio,oneShot,rolling,adjust,stop,stopAll} from './sound.mjs';
const $=s=>document.querySelector(s), colors=['','#a12a41','#2c54a7'], names=['','赤','青'];
const normalX=[70,175,279,383,487], normalY=[203,247,291,335,379,423];
let X,Y,top,bottom;
const startNode=$('#holes'),rungNode=$('#rungs'),traces=$('#traces'),ballLayer=$('#balls'),status=$('#status'),badge=$('#badge'),boardEl=$('#board'),flipButton=$('#flip');
const reduced=matchMedia('(prefers-reduced-motion: reduce)');
let first,starts,board,owns,turn,completed,busy,flipped,stock,run=0,muted=true;
let flipEffect, cpuTimer, mode='local', human=1, difficulty='normal', recent=new Map();
X=normalX;Y=normalY;top=156;bottom=538;
const pos=(el,x,y)=>{el.style.left=x/5.6+'%';el.style.top=y/6.5+'%';return el};
const make=(tag,cl,parent)=>{const e=document.createElement(tag);e.className=cl;parent.append(e);return e};
function contact(name,rate,pan=0){if(!muted)oneShot(name,rate,pan)}
const holes=X.map((x,c)=>{const e=pos(make('button','hole',startNode),x,top);e.type='button';e.setAttribute('aria-label','上の穴 '+(c+1));e.onclick=()=>pick(c);return e});
const rungButtons=Y.map((y,r)=>Array.from({length:cols-1},(_,c)=>{const e=pos(make('button','rung',rungNode),(X[c]+X[c+1])/2,y);e.type='button';e.onclick=()=>move(r,c);return e}));
const pieces=[null,...['red','blue'].map((c)=>{const e=make('img','piece',ballLayer);e.src=c+'.webp';e.alt='';return e})];
const wells=X.map(x=>{const e=pos(make('img','well',$('#wells')),x,bottom);e.alt='';return e});
function captions(t){status.textContent=t}
function orient(){
 X=flipped?[...normalX].reverse().map(x=>560-x):normalX;
 Y=flipped?[...normalY].reverse().map(y=>650-y):normalY;
 top=flipped?112:156;bottom=flipped?494:538;
 boardEl.toggleAttribute('data-reversed',flipped);
 holes.forEach((e,i)=>pos(e,X[i],top));
 wells.forEach((e,i)=>pos(e,X[i],bottom));
 rungButtons.forEach((row,r)=>row.forEach((e,c)=>pos(e,(X[c]+X[c+1])/2,Y[r])));
}
const selected=()=>starts.filter(Number.isInteger).length;
const choosing=()=>starts[first-1]==null?first:3-first;
const cpuColor=()=>mode==='cpu'?3-human:0;
const cpuAct=()=>Boolean(first&&!busy&&!completed&&cpuColor()===(selected()<2?choosing():turn));
const position=()=>({board,owns,starts,turn,stock});
function queueCPU(){
 clearTimeout(cpuTimer);
 if(!cpuAct())return;
 const ticket=run;
 cpuTimer=setTimeout(()=>{
  if(ticket!==run||!cpuAct())return;
  if(selected()<2){pick(chooseInlet(board,starts,choosing(),difficulty),true);return}
  const m=chooseMove(position(),recent,difficulty);
  if(m?.flip)flip(true);else if(m)move(m.r,m.c,true);
 },selected()<2?390:520);
}
function canFlip(){return !busy&&!completed&&selected()===2&&stock[turn]}
function paint(flip=-1){
 [1,2].forEach((c,i)=>{
  $(['#red-score','#blue-score'][i]).textContent=owns.filter(x=>x===c).length;
  const posIndex=starts[i];pieces[c].hidden=posIndex==null; if(posIndex!=null&&!busy)pos(pieces[c],X[posIndex],top);
 });
 owns.forEach((c,i)=>{
  const settled=wells[i];
  settled.hidden=!c;
  if(c&&settled.dataset.color!==String(c)){settled.src=pieces[c].src;settled.dataset.color=String(c)}
  if(i===flip){settled.classList.remove('settle');void settled.offsetWidth;settled.classList.add('settle')}
 });
 $('#starter').hidden=Boolean(first);
 const active=!busy&&first&&!completed?(selected()<2?choosing():turn):0;
 boardEl.style.setProperty('--active-paint',colors[active]||'#fcf0d7');
 for(const e of document.querySelectorAll('.score'))e.toggleAttribute('data-active',Number(e.dataset.side)===active);
 $('#next').disabled=!completed;
 holes.forEach((e,i)=>{e.disabled=!first||busy||cpuAct()||selected()===2||starts.includes(i)});
 rungButtons.forEach((row,r)=>row.forEach((e,c)=>{
  const placed=board[r]===c; e.toggleAttribute('data-placed',placed);
  e.disabled=busy||cpuAct()||completed>0||selected()<2||(!placed&&board[r]>=0);
  e.setAttribute('aria-label',(r+1)+'段目、左から'+(c+1)+'番目の横棒を'+(placed?'外す':'置く'));
 }));
 flipButton.disabled=!canFlip()||cpuAct();
 flipButton.style.setProperty('--turn-paint',colors[turn]);
 flipButton.setAttribute('aria-label',(!first||stock[turn])?'盤を反転':'反転済み');
 flipButton.toggleAttribute('data-used',Boolean(first&&!stock[turn]));
 flipButton.title=(!first||stock[turn])?'棒を動かす代わりに板を返す':'この色は反転を使いました';
 badge.hidden=!completed;if(completed)badge.style.setProperty('--paint',colors[completed]);
}
function reset(nextFirst=0){
 ++run;clearTimeout(cpuTimer);recent=new Map();stopAll();flipEffect?.cancel();flipEffect=null;busy=false;starts=[null,null];board=seed();owns=Array(cols).fill(0);first=0;turn=0;completed=0;
 flipped=false;stock=[false,true,true];orient();ballLayer.querySelectorAll('.carry').forEach(e=>e.remove());
 traces.replaceChildren();paint();captions('先攻を選ぶ');
 if(nextFirst)setFirst(nextFirst);
}
function setFirst(c){
 if(first||busy)return;
 first=turn=c;paint();captions(names[c]+'の球を置く穴を選ぶ');queueCPU();
}
function pick(c,automated=false){
 if(!first||(cpuAct()&&!automated)||busy||selected()===2||starts.includes(c))return;
 starts[choosing()-1]=c;contact('well',.96,(X[c]-280)/350);
 if(selected()===2){paint();roll(true)}else{paint();captions(names[choosing()]+'の球を置く穴を選ぶ');queueCPU()}
}
function move(r,c,automated=false){
 if((cpuAct()&&!automated)||busy||completed||selected()<2)return;
 const next=toggle(board,r,c);if(!next)return;
 board=next;contact('wood',1.04,(X[c]-230)/350);roll(false);
}
function trajectory(start){
 const {end,hops}=route(board,start);
 const points=[[X[start],top],...hops.flatMap(([r,a,b])=>[[X[a],Y[r]],[X[b],Y[r]]]),[X[end],bottom]];
 const seg=points.slice(1).map(([x,y],i)=>{const [px,py]=points[i],len=Math.hypot(x-px,y-py),side=y===py;return {x,y,px,py,side,len,ms:side?205:len*(i===0?1.75:1.37)}});
 return {end,points,seg,time:seg.reduce((a,s)=>a+s.ms,0)};
}
const ease=t=>t*t*(3-2*t);
function trace(plan,u,c,path,dot=pieces[c]){
 const p=[plan.points[0]];
 let t=u;
 for(const s of plan.seg){const v=Math.min(1,t/s.ms),q=s.side?ease(v):v*(.61+.39*v);
  p.push([s.px+(s.x-s.px)*q,s.py+(s.y-s.py)*q]); if(v<1)break;t-=s.ms;}
 path.setAttribute('d','M'+p.map(a=>a.join(',')).join(' L'));
 pos(dot,...p[p.length-1]);
 const at=plan.seg[Math.min(p.length-2,plan.seg.length-1)];
 return {side:at?.side??false, x:p.at(-1)[0], v:at?.side ? .50 : .59+.41*Math.min(1,t/(at?.ms||1))};
}
async function flip(automated=false){
 if(!canFlip()||(cpuAct()&&!automated))return;
 const tick=++run, old=[...owns];busy=true;stock[turn]=false;
 traces.replaceChildren();paint();pieces.slice(1).forEach(e=>e.hidden=true);
 captions('');
 contact('wood',.76);
 const angle=flipped?-1:1;
 if(!reduced.matches&&boardEl.animate){
  flipEffect=boardEl.animate([
   {transform:'rotate(0deg) scale(1)'},
   {transform:'rotate('+angle*45+'deg) scale(.67)',offset:.25},
   {transform:'rotate('+angle*90+'deg) scale(.81)',offset:.5},
   {transform:'rotate('+angle*135+'deg) scale(.67)',offset:.75},
   {transform:'rotate('+angle*180+'deg) scale(1)'}
  ],{duration:650,easing:'cubic-bezier(.42,.11,.28,1)',fill:'forwards'});
  await flipEffect.finished.catch(()=>{});
 }
 if(run!==tick)return;
 flipped=!flipped;board=rotateBoard(board);starts=starts.map(mirrorColumn);orient();
 paint();
 wells.forEach(e=>e.hidden=true);pieces.slice(1).forEach(e=>e.hidden=true);
 const rotating=[...old].reverse();
 const migrating=rotating.flatMap((color,i)=>{
  if(!color)return [];
  const dot=pos(make('img','piece carry',ballLayer),X[i],top);
  dot.src=pieces[color].src;dot.alt='';
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('stroke',colors[color]);traces.append(path);
  return [{color,dot,path,plan:trajectory(i),done:false,voice:null}];
 });
 flipEffect?.cancel();flipEffect=null;
 const when=performance.now(), next=reverseOwners(board,rotating);
 const finish=()=>{
  migrating.forEach(m=>{stop(m.voice);m.dot.remove()});
  owns=next;
  paint();
  roll(false);
 };
 function frame(now){
  if(run!==tick)return;
  let done=true;
  migrating.forEach((m,i)=>{
   const p=m.plan, t=reduced.matches?p.time:Math.max(0,now-when-i*82);
   if(!m.done){
    const motion=trace(p,Math.min(t,p.time),m.color,m.path,m.dot);
    if(!muted&&i<2&&t>0&&t<p.time&&!reduced.matches){
      m.voice??=rolling();if(m.voice)adjust(m.voice,.22*Math.min(1,t/110,(p.time-t)/96)*motion.v,.84+.24*motion.v,(motion.x-280)/380);
    }
    if(t>=p.time){
      m.done=true;stop(m.voice);m.voice=null;
      contact('well',.85+i*.077,(X[p.end]-280)/355);
    }
   }
   if(!reduced.matches&&t<p.time+280)done=false;
  });
  if(done)finish();else requestAnimationFrame(frame);
 }
 requestAnimationFrame(frame);
}
function roll(initial){
 busy=true;starts.forEach((start,i)=>pos(pieces[i+1],X[start],top)); paint();captions('');traces.replaceChildren();
 const tick=++run, plans=starts.map(trajectory), when=performance.now(), hitDone=[false,false],voices=[null,null],paths=plans.map((_,i)=>{
  const path=document.createElementNS('http://www.w3.org/2000/svg','path');
  path.setAttribute('stroke',colors[i+1]);traces.append(path);return path;
 });
 function frame(now){
  if(run!==tick)return;
  let done=true;
  plans.forEach((p,i)=>{
   const c=i+1,delay=reduced.matches?0:130*i, t=reduced.matches?p.time:Math.max(0,now-when-delay);
   const motion=trace(p,Math.min(t,p.time),c,paths[i]);
   if(!reduced.matches&&!muted&&t>0&&t<p.time){
    voices[i]??=rolling();
    if(voices[i])adjust(voices[i],.33*Math.min(1,t/140,(p.time-t)/105)*motion.v,.84+.24*motion.v,(motion.x-280)/380);
   }else if(voices[i]){stop(voices[i]);voices[i]=null;}
   if(t>=p.time&&!hitDone[i]){hitDone[i]=true;let changed=owns[p.end]!==c;owns[p.end]=c;pieces[c].hidden=true;paint(changed?p.end:-1);pieces[c].hidden=true;if(hitDone[0])pieces[1].hidden=true;if(hitDone[1])pieces[2].hidden=true;contact('well',.93+i*.12,(X[p.end]-280)/355);}
   if(t<p.time+245&&!reduced.matches)done=false;
  });
  if(!done){requestAnimationFrame(frame);return}
  completed=winner(owns);if(!initial)turn=3-turn;busy=false;paint();
  if(completed){recordWin();captions(names[completed]+'の勝ち');pieces.slice(1).forEach(e=>e.hidden=true);}
  else {const k=key(position());recent.set(k,(recent.get(k)||0)+1);captions(names[turn]+'の番');queueCPU();}
 }
 requestAnimationFrame(frame);
}
const storeKey='amidama.series.v1';
const menu=$('#menu-panel');
const wins=$('#history-list');
let series=[];
try{
 const saved=JSON.parse(localStorage.getItem(storeKey)||'[]');
 if(Array.isArray(saved))series=saved.filter(m=>m&&[1,2].includes(m.first)&&Number.isInteger(m.red)&&m.red>=0&&m.red<=5);
}catch{}
function saveSeries(){try{localStorage.setItem(storeKey,JSON.stringify(series))}catch{}}
function renderSeries(){
 const red=series.filter(m=>m.red>=3).length;
 $('#red-wins').textContent=red;
 $('#blue-wins').textContent=series.length-red;
 $('#series-score').setAttribute('aria-label','赤 '+red+'勝、青 '+(series.length-red)+'勝');
 const fragment=document.createDocumentFragment();
 series.forEach((m,i)=>{
  const e=make('li','result-row',fragment);
  const meta=make('span','match-meta',e);
  const no=make('span','match-no',meta);no.textContent=String(i+1).padStart(2,'0');
  if(m.cpu===1||m.cpu===2)make('small','history-cpu',meta).textContent='CPU';
  const result=make('span','match-score',e);result.textContent=m.red+' - '+(5-m.red);
  const chip=make('i',m.red>=3?'red':'blue',e);chip.setAttribute('aria-label',m.red>=3?'赤の勝ち':'青の勝ち');
 });
 wins.replaceChildren(fragment);
}
function recordWin(){series.push({red:owns.filter(c=>c===1).length,first,cpu:cpuColor()});saveSeries();renderSeries()}
$('#sound').onclick=e=>{
 muted=!muted;e.currentTarget.setAttribute('aria-pressed',!muted);
 const label=muted?'音をオン':'音をオフ';
 e.currentTarget.setAttribute('aria-label',label);e.currentTarget.title=label;
 setAudio(!muted)
};
flipButton.onclick=()=>flip();
const preferencesKey='amidama.preferences.v1';
try{const p=JSON.parse(localStorage.getItem(preferencesKey)||'null');if(p){mode=p.mode==='cpu'?'cpu':'local';human=p.human===2?2:1;difficulty=levels.includes(p.difficulty)?p.difficulty:'normal'}}catch{}
function syncMode(){
 try{localStorage.setItem(preferencesKey,JSON.stringify({mode,human,difficulty}))}catch{}
 $('#mode-local').setAttribute('aria-pressed',mode==='local');
 $('#mode-cpu').setAttribute('aria-pressed',mode==='cpu');
 $('#human-color').hidden=mode!=='cpu';
 $('#cpu-level').hidden=mode!=='cpu';
 for(const level of levels)$('#cpu-'+level).setAttribute('aria-pressed',level===difficulty);
 $('#human-red').setAttribute('aria-pressed',human===1);
 $('#human-blue').setAttribute('aria-pressed',human===2);
}
$('#mode-local').onclick=()=>{mode='local';syncMode()};
$('#mode-cpu').onclick=()=>{mode='cpu';syncMode()};
$('#human-red').onclick=()=>{human=1;syncMode()};
$('#human-blue').onclick=()=>{human=2;syncMode()};
for(const level of levels)$('#cpu-'+level).onclick=()=>{difficulty=level;syncMode()};
$('#first-red').onclick=()=>setFirst(1);
$('#first-blue').onclick=()=>setFirst(2);
$('#next').onclick=()=>{if(completed&&!busy)reset(3-first)};
$('#match-settings').onclick=()=>{if(completed&&!busy){menu.close();reset()}};
$('#menu').onclick=()=>{renderSeries();$('#match-settings').hidden=!completed||busy;$('#reset-confirm').hidden=true;menu.showModal()};
function resetSeries(){
 series=[];saveSeries();renderSeries();menu.close();reset();
}
$('#restart').onclick=()=>{
 if(series.length){$('#reset-confirm').hidden=false;$('#cancel-reset').focus()}else resetSeries();
};
$('#cancel-reset').onclick=()=>{$('#reset-confirm').hidden=true;$('#restart').focus()};
$('#commit-reset').onclick=resetSeries;
syncMode();reset();renderSeries();
