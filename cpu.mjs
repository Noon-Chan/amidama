import {toggle,score,route,winner,rotateBoard,reverseOwners,mirrorColumn} from './logic.mjs?v6';
export const key=s=>[s.board.join(','),s.owns.join(''),s.starts.join(''),s.turn,Number(s.stock[1]),Number(s.stock[2])].join('/');
export function options(s){
 const m=[];
 for(let r=0;r<s.board.length;r++)for(let c=0;c<4;c++)if(s.board[r]<0||s.board[r]===c)m.push({r,c});
 if(s.stock[s.turn])m.push({flip:true});
 return m;
}
export function simulate(s,m){
 let b,o=s.owns,a=s.starts,stock=s.stock;
 if(m.flip){
  b=rotateBoard(s.board);o=reverseOwners(b,[...o].reverse());a=a.map(mirrorColumn);
  stock=[...stock];stock[s.turn]=false;
 }else b=toggle(s.board,m.r,m.c);
 return {board:b,owns:score(b,a,o),starts:a,stock,turn:3-s.turn};
}
export function decide(s,repeat=new Map(),random=Math.random,depth=3){
 const cpu=s.turn,other=3-cpu, memo=new Map();
 function val(p,d,a,b){
  const w=winner(p.owns);if(w)return w===cpu?1000+d:-1000-d;
  const leading=p.owns.filter(x=>x===cpu).length-p.owns.filter(x=>x===other).length;
  if(!d)return leading*15+(Number(p.stock[cpu])-Number(p.stock[other]))*1.4;
  const k=d+'|'+key(p);if(memo.has(k))return memo.get(k);
  let best=p.turn===cpu?-Infinity:Infinity,exhausted=true;
  for(const m of options(p)){
   const v=val(simulate(p,m),d-1,a,b);
   if(p.turn===cpu){best=Math.max(best,v);a=Math.max(a,best)}else{best=Math.min(best,v);b=Math.min(b,best)}
   if(b<=a){exhausted=false;break}
  }
  if(exhausted)memo.set(k,best);
  return best;
 }
 let best=-Infinity,choices=[],flipChoice=null;
 for(const m of options(s)){
  const n=simulate(s,m),seen=repeat.get(key(n))||0;
  let v=val(n,depth-1,-Infinity,Infinity)-Math.min(seen,8)*7;
  if(m.flip){
   const gain=n.owns.filter(x=>x===cpu).length-s.owns.filter(x=>x===cpu).length;
   flipChoice={m,v, gain, seen};
  }
  if(v>best){choices=[];best=v}
  if(v===best)choices.push(m);
 }
 // Prefer a safe, productive flip over nearly equivalent regular play.
 // It may also break a loop. Never choose a forced loss for variety.
 if(flipChoice&&flipChoice.v>-950&&best<950&&
    flipChoice.v>=best-(flipChoice.gain>0?4:0)&&
    (flipChoice.gain>0||Math.max(0,...repeat.values())>=2||random()<.28))return flipChoice.m;
 return choices[Math.floor(random()*choices.length)];
}
export function inlet(board,starts,color){
 const candidate=[1,2,3,0,4].filter(i=>!starts.includes(i));
 // Prefer an inlet with more possible exits next move, while keeping ties varied.
 const choices=candidate.map(i=>{
  const n=new Set();for(const {r,c} of options({board,stock:[false,false,false],turn:color}))n.add(route(toggle(board,r,c),i).end);
  return {i,v:n.size+Math.random()*.25};
 });
 return choices.sort((a,b)=>b.v-a.v)[0].i;
}
