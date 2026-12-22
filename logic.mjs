export const rows = 6, cols = 5;
// The whole opening is visible before either player picks an inlet.
export function seed(random=Math.random) {
 const board=Array(rows).fill(-1);
 const r=Math.floor(random()*rows);
 const s=(r+1+Math.floor(random()*(rows-1)))%rows;
 board[r]=Math.floor(random()*(cols-1));
 board[s]=Math.floor(random()*(cols-1));
 return board;
}
export function toggle(board,row,col) {
 if (!Number.isInteger(row)||!Number.isInteger(col)||row<0||row>=rows||col<0||col>=cols-1) return null;
 if (board[row]!==-1&&board[row]!==col) return null;
 const copy = [...board]; copy[row]=board[row]===col?-1:col; return copy;
}
export function route(board,start) {
 let end=start; const hops=[];
 board.forEach((c,r)=>{if(c>=0&&(end===c||end===c+1)){const to=2*c+1-end; hops.push([r,end,to]);end=to}});
 return {end,hops};
}
export function score(board,starts,old) {
 const next=[...old]; starts.forEach((s,i)=>{next[route(board,s).end]=i+1}); return next;
}
export function winner(owns) {
 if(owns.includes(0))return 0;
 return owns.filter(x=>x===1).length>=3?1:2;
}

// Reversing the order of the rows makes the path through the ladder the inverse.
export const reverseBoard=board=>[...board].reverse();
export function reverseOwners(reversedBoard, old) {
 const next=Array(cols).fill(0);
 old.forEach((color,i)=>{next[route(reversedBoard,i).end]=color});
 return next;
}

export const mirrorColumn=col=>cols-1-col;
export const rotateBoard=board=>reverseBoard(board).map(c=>c<0?c:cols-2-c);
