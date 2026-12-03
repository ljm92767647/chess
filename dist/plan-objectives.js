import {Chess} from './chess.js';

const pawnMove = /(?<black>…|\.\.\.)?(?<san>[a-h]x[a-h][1-8]|[a-h][1-8])(?![\w·])/g;
const opponent = side => side==='w'?'b':'w';

export function planObjective(side,steps,line=''){
 if(side==='w'&&line.startsWith('e4 e5 Nc3 Nf6 f4 exf4'))
  return {kind:'king',label:'e5로 흑 나이트를 물리거나, 전개 우위로 중앙의 흑 킹을 압박'};
 if(side==='w'&&steps[2]==='h4–h5를 중앙 안정 후 준비')
  return {kind:'wing-attack',moves:['g4','h4','g5','h5','gxh5','hxg6'],label:'g·h폰으로 흑 킹 앞의 폰을 밀어내거나 공격 파일 열기'};
 const special={
  '공격을 해소한 추가 폰 국면':{kind:'shelter',label:'킹 주변에 닿는 상대 퀸·룩·비숍의 공격을 줄이기'},
  '안전한 킹과 재료 이점':{kind:'shelter',label:'노출된 킹 주변에서 상대의 직접 공격을 줄이기'},
  '폰 부족을 보상하는 지속 공격':{kind:'king-pressure',squares:['h2','f2'],label:'h2·f2 또는 상대 킹 주변을 퀸·룩·비숍으로 압박'},
  '왕측 다수를 봉쇄한 활동적 엔드게임':{kind:'control',squares:['e4'],label:'e4 전진을 나이트나 비숍으로 견제'},
  '전진폰과 기물 활동':{kind:'control',squares:['d6','f6'],label:'e5 폰이 확보한 d6·f6 방향에 나이트나 비숍 활동 확보'},
  '선수 템포를 중앙 활동으로 바꾼 국면':{kind:'break',moves:['d4'],label:'d4로 중앙을 열거나 중앙 폰을 유지'},
  '중앙을 지킨 공간 우위':{kind:'hold',square:'e5',label:'백 e5 폰을 지켜 중앙 공간 유지'},
  '안전한 킹과 중앙 활동':{kind:'hold',square:'d4',label:'백 d4 폰을 지켜 중앙 거점 유지'},
  '중앙 봉쇄와 활동':{kind:'file',file:'d',label:'열린 d파일이나 상대 폰만 남은 d파일 활용'},
  '폰 회복 또는 충분한 활동':{kind:'pressure',pairs:[['c6','d4'],['f6','e5']],label:'백의 전진 중앙 폰을 압박해 폰 회복을 시도'},
 }[steps[6]];
 if(special)return special;
 const fileGoal=steps[6]?.includes('퀸 없는 중앙')&&steps[3]?.includes('d열')?'d'
  :steps[3]?.includes('e열')&&(/파일 통제|열린 활동|균형인 중앙/.test(steps[6]))?'e':null;
 if(fileGoal)return {kind:'file',file:fileGoal,label:`열린 ${fileGoal}파일이나 상대 폰만 남은 ${fileGoal}파일 활용`};

 const pressure=[
  ['…c5 먼저, 조건이 맞으면 …f6','d4 다음 e5',[['c5','d4'],['f6','e5']]],
  ['…c5 준비','d4',[['c5','d4']]],
  ['…cxd4 시 백의 되잡기와 열린 파일 비교','백 d4',[['c5','d4']]],
  ['…cxd4 또는 …f6의 타이밍 비교','d4·e5 사슬 및 c3',[['c5','d4'],['f6','e5']]],
  ['d4를 기물로 준비','e5와 열린 중앙',[['d4','e5']]],
  ['d4 준비','흑 e5',[['d4','e5']]],
  ['…d5 준비','백 e4',[['d5','e4']]],
 ].find(([preparation,target])=>steps[2]===preparation&&steps[3]===target);
 if(pressure){
  const pairs=pressure[2];
  return {kind:'pressure',pairs,label:pairs.map(([from,to])=>`${side==='b'?'…':''}${from}로 상대 ${to} 폰 압박`).join(' 또는 ')+ ' · 기물로 이어가는 압박 포함'};
 }

 if(steps[3]?.includes('중앙 킹')&&steps[6]?.includes('공격'))
  return {kind:'king',label:'중앙의 상대 킹을 압박하거나 전개 템포 얻기'};

 const preparation=steps[2]??'';
 // Plans about restraining the opponent name the opponent's moves, not our own.
 const actionText=preparation.includes('뒤 ')?preparation.split('뒤 ').at(-1):preparation;
 const actions=/억제|^흑 .*통제|^백 .*대비/.test(actionText)?[]:[...actionText.matchAll(pawnMove)]
  .filter(({groups})=>Boolean(groups.black)===(side==='b')).map(({groups})=>groups.san);
 const moves=[...new Set(actions)];
 if(moves.length)return {kind:'break',moves,label:`폰 돌파 ${moves.map(s=>side==='b'?'…'+s:s).join(' / ')} 준비 또는 실행`};

 const squares=/억제|통제|거점|전초기지/.test(preparation+' '+steps[3])
  ? [...new Set((steps[3]??'').match(/[a-h][1-8]/g))] : [];
 if(squares.length)return {kind:'control',squares,label:`${squares.join('·')}에 대한 통제와 압박 유지`};
 return null;
}

const occupants=(board,type,side)=>board.board().flat().filter(piece=>piece?.type===type&&piece.color===side);
const pawnAt=(board,square,side)=>board.get(square)?.type==='p'&&board.get(square).color===side;
const pawnRoute=(board,file,rank,side,inclusive=false)=>occupants(board,'p',side).some(pawn=>{
 const remaining=(rank-Number(pawn.square[1]))*(side==='w'?1:-1);
 return pawn.square[0]===file&&(inclusive?remaining>=0:remaining>0);
});
const wingKing=(board,side)=>occupants(board,'k',side).some(piece=>/[bcg]/.test(piece.square[0]));
const controls=(board,square,side)=>board.attackers(square,side).some(from=>board.get(from).type!=='k');
const piecePressures=(board,square,side)=>board.attackers(square,side).some(from=>['n','b','r','q'].includes(board.get(from).type));
const fileUsable=(board,file,side)=>!occupants(board,'p',side).some(pawn=>pawn.square[0]===file);
const heavyPressure=(board,squares,side)=>squares.some(square=>board.attackers(square,side).some(from=>['q','r','b'].includes(board.get(from).type)));
function kingRing(board,side){
 const king=occupants(board,'k',side)[0];
 return [...'abcdefgh'].flatMap(file=>Math.abs(file.charCodeAt(0)-king.square.charCodeAt(0))<=1
  ? [Number(king.square[1])-1,Number(king.square[1]),Number(king.square[1])+1].filter(n=>n>=1&&n<=8).map(n=>file+n):[]);
}
const center=['d4','e4','d5','e5'];
const home=(piece,side)=>piece.square[1]===(side==='w'?'1':'8');
const developed=(board,side)=>['n','b'].flatMap(type=>occupants(board,type,side)).filter(piece=>!home(piece,side)).length;
const kingTargets=(board,goal,side)=>[...new Set([...goal.squares,...kingRing(board,opponent(side))])];
const defensePressure=(board,side)=>kingRing(board,side).filter(square=>heavyPressure(board,[square],opponent(side))).length;

export function objectiveActive(board,goal,side){
 if(goal.kind==='pressure')return goal.pairs.some(([from,to])=>pawnAt(board,to,opponent(side))&&
  (piecePressures(board,to,side)||pawnAt(board,from,side)&&board.attackers(to,side).includes(from)));
 if(goal.kind==='break')return goal.moves.some(san=>san.length===2&&pawnAt(board,san,side));
 if(goal.kind==='control')return goal.squares.some(square=>controls(board,square,side));
 if(goal.kind==='file')return fileUsable(board,goal.file,side)&&occupants(board,'r',side).some(piece=>piece.square[0]===goal.file);
 if(goal.kind==='hold')return pawnAt(board,goal.square,side)&&board.isAttacked(goal.square,side);
 if(goal.kind==='king-pressure')return heavyPressure(board,kingTargets(board,goal,side),side);
 if(goal.kind==='shelter')return defensePressure(board,side)===0;
 return false;
}

const kingSideKing=(board,side)=>occupants(board,'k',side).some(piece=>/[gh]/.test(piece.square[0]));
const wingAttackPossible=(board,side)=>!kingSideKing(board,side)&&kingSideKing(board,opponent(side));
const wingFile=(board,file,side)=>fileUsable(board,file,side)&&
 ['q','r'].some(type=>occupants(board,type,side).length);

export function objectiveAction(board,move,goal,side){
 if(goal.kind==='wing-attack')return wingAttackPossible(board,side)&&move.piece==='p'&&goal.moves.includes(move.san.replace(/[+#]$/,''));
 if(['hold','king-pressure','shelter'].includes(goal.kind))return !objectiveActive(board,goal,side)&&objectiveActive(new Chess(move.after),goal,side);
 if(goal.kind==='pressure')return goal.pairs.some(([from,to])=>move.piece==='p'&&
  ((move.to===from&&pawnAt(board,to,opponent(side)))||(move.from===from&&move.to===to&&move.captured==='p')));
 if(goal.kind==='break')return move.piece==='p'&&goal.moves.includes(move.san.replace(/[+#]$/,''));
 if(goal.kind==='king'){
  const enemy=opponent(side);
  if(wingKing(board,enemy))return false;
  if(/[+#]$/.test(move.san))return true;
  if(move.piece!=='p')return false;
  const after=new Chess(move.after);
  return occupants(after,'n',enemy).some(knight=>after.attackers(knight.square,side).includes(move.to));
 }
 if(goal.kind==='control'){
  if(move.piece==='k')return false;
  const after=new Chess(move.after);
  return goal.squares.some(square=>after.attackers(square,side).includes(move.to));
 }
 return move.piece==='r'&&move.to[0]===goal.file&&fileUsable(board,goal.file,side);
}

export function objectiveProgress(before,move,reply,after,goal,side){
 const enemy=opponent(side);
 if(goal.kind==='wing-attack'&&objectiveAction(before,move,goal,side)&&wingAttackPossible(after,side)){
  if('gh'.split('').some(file=>wingFile(after,file,side)&&!wingFile(before,file,side)))
   return {status:'maintain',reason:`${move.san} → ${reply.san} 뒤 흑 킹 쪽 g·h파일 중 하나가 룩과 퀸에 열렸습니다.`};
  if(pawnAt(after,move.to,side)&&pawnRoute(after,move.to[0],6,side,true))
   return {status:'maintain',reason:`${move.san} → ${reply.san} 뒤에도 전진한 폰으로 흑 킹 쪽 폰을 밀어내거나 교환할 수 있습니다.`};
 }
 if(goal.kind==='king'&&!wingKing(after,enemy)){
  const threatened=before.get(reply.from);
  const advanced=move.piece==='p'&&pawnAt(after,move.to,side);
  const retreated=threatened?.type==='n'&&(Number(reply.to[1])-Number(reply.from[1]))*(enemy==='b'?1:-1)>0;
  if(advanced&&retreated&&new Chess(move.after).attackers(reply.from,side).includes(move.to))
   return {status:'maintain',achieved:true,reason:`${move.san}로 나이트를 공격해 상대가 ${reply.san}로 물러났습니다. 전개할 시간을 얻었습니다.`};
  const developedPiece=['n','b'].includes(move.piece)&&home({square:move.from},side)&&after.get(move.to)?.color===side;
  const useful=[...center,...kingRing(after,enemy)].some(square=>after.attackers(square,side).includes(move.to));
  if(developedPiece&&useful&&developed(after,side)>developed(after,enemy))
   return {status:'maintain',reason:`${move.san}로 말을 전개했고, 상대의 ${reply.san} 뒤에도 전개 우위로 중앙의 킹을 압박할 수 있습니다.`};
 }
 if(goal.kind==='pressure'){
  for(const [,target] of goal.pairs){
   if(!pawnAt(after,target,enemy)||move.piece==='p'||move.piece==='k')continue;
   if(after.attackers(target,side).includes(move.to)&&after.attackers(target,side).length>before.attackers(target,side).length)
    return {status:'maintain',reason:`${move.san} → 상대 ${reply.san} 뒤에도 같은 ${target} 폰을 기물로 추가 압박합니다.`};
  }
 }
 if(goal.kind==='shelter'&&defensePressure(after,side)<defensePressure(before,side))
  return {status:'maintain',reason:`${move.san} 뒤 상대가 ${reply.san}로 응수해도 킹 주변에서 상대 퀸·룩·비숍의 공격이 닿는 칸이 줄었습니다.`};
 if(goal.kind==='file'&&fileUsable(after,goal.file,side)){
  const entries=board=>board.moves({verbose:true}).filter(m=>m.piece==='r'&&m.to[0]===goal.file).length;
  if(entries(after)>entries(before))
   return {status:'prepare',reason:`${move.san} → 상대 ${reply.san} 뒤에 룩이 ${goal.file}파일로 들어갈 길이 생겼습니다.`};
 }
 if(goal.kind!=='pressure'&&goal.kind!=='break')return null;
 const targets=goal.kind==='pressure'?goal.pairs.filter(([,to])=>pawnAt(after,to,enemy)).map(([from])=>from):goal.moves;
 const next=after.moves({verbose:true});
 for(const san of targets){
  const landing=san.slice(-2);
  const legal=next.some(m=>m.piece==='p'&&m.san.replace(/[+#]$/,'')===san);
  if(!legal)continue;
  const support=board=>board.attackers(landing,side).filter(from=>['n','b','r','q'].includes(board.get(from).type));
  const prepared=support(after).includes(move.to)&&support(after).length>support(before).length;
  const staged=move.piece==='p'&&move.to[0]===san[0]&&pawnAt(after,move.to,side)&&next.some(m=>m.from===move.to&&m.san.replace(/[+#]$/,'')===san);
  if(prepared||staged)
   return {status:'prepare',reason:`${move.san} → 상대 ${reply.san} 뒤 ${san}의 ${prepared?'지원이 늘었습니다':'준비가 됐습니다'}. 돌파 자체의 안전성은 다음 차례에 다시 확인하세요.`};
 }
 return null;
}

export function objectiveLost(board,goal,side,reference,start){
 if(goal.kind==='wing-attack'&&kingSideKing(board,side))return '내 킹도 킹사이드에 있어 그쪽 폰을 밀면 내 킹의 방패가 열립니다.';
 if(goal.kind==='pressure'){
  const enemy=opponent(side);
  if(goal.pairs.some(([,square])=>pawnAt(reference,square,enemy))&&
   goal.pairs.every(([,square])=>!pawnRoute(board,square[0],Number(square[1]),enemy,true)))
   return '원래 압박할 상대 폰이 사라졌습니다.';
  if(goal.pairs.every(([square,target])=>!pawnRoute(board,square[0],Number(square[1]),side,true)&&
   !piecePressures(board,target,side)))
   return '계획한 압박에 쓸 폰이 남아 있지 않습니다.';
  return '';
 }
 if(goal.kind==='file'&&!fileUsable(board,goal.file,side)&&fileUsable(start,goal.file,side))
  return `활용하던 ${goal.file}파일이 내 폰으로 막혔습니다.`;
 if(goal.kind==='file'&&!occupants(board,'r',side).length)return '열린 파일에 배치할 룩이 남아 있지 않습니다.';
 if(goal.kind==='king'&&wingKing(board,opponent(side)))return '상대 킹이 중앙을 벗어나 원래 체크 목표가 사라졌습니다.';
 if(goal.kind==='control'&&!board.board().flat().some(piece=>piece?.color===side&&piece.type!=='k'))return '목표 칸을 압박할 기물이 남아 있지 않습니다.';
 if(goal.kind==='hold'&&pawnAt(reference,goal.square,side)&&!pawnAt(board,goal.square,side))return `${goal.square}의 내 폰이 사라져 그 중앙 거점을 유지할 수 없습니다.`;
 if(goal.kind==='king-pressure'&&!board.board().flat().some(piece=>piece?.color===side&&['q','r','b'].includes(piece.type)))return '상대 킹 주변을 압박할 퀸·룩·비숍이 남아 있지 않습니다.';
 if(goal.kind==='break'&&goal.moves.every(move=>{
  const file=move[0],rank=Number(move.at(-1));
  return !pawnRoute(board,file,rank,side,move.length===2);
 }))return '계획에 나온 폰 수를 실행할 수 있는 폰이 남아 있지 않습니다.';
 return '';
}

export function objectiveReady(board,goal,side){
 const moves=board.moves({verbose:true});
 if(goal.kind==='file')return fileUsable(board,goal.file,side)&&moves.some(move=>move.piece==='r'&&move.to[0]===goal.file);
 const breaks=goal.kind==='pressure'
  ? goal.pairs.filter(([,target])=>pawnAt(board,target,opponent(side))).map(([san])=>san)
  : (goal.moves??[]);
 return moves.some(move=>move.piece==='p'&&breaks.includes(move.san.replace(/[+#]$/,'')));
}

export function londonBreakCheck(board,initial,snapshots){
 const first=snapshots[0],last=snapshots.at(-1);
 const alreadyAdvanced=pawnAt(initial,'e4','w')&&pawnAt(board,'e4','w')&&
  snapshots.every(({reply})=>reply.to!=='e4');
 const played=snapshots.findIndex(({move,reply},i)=>move.piece==='p'&&move.from[0]==='e'&&move.to==='e4'&&
  (reply.to!=='e4'||snapshots[i+1]?.move.to==='e4'&&snapshots[i+1].move.captured));
 if(alreadyAdvanced||played===0)
  return {status:'maintain',reason:`${first.move.san} 뒤 상대가 ${first.reply.san}로 응수해도 e4로 잡은 중앙을 지키거나 되잡을 수 있습니다.`};
 if(played>0)
  return {status:'prepare',reason:`${first.move.san}부터 둔 뒤, 계산에서 e4 돌파까지 이어졌습니다.`};
 if(last.lost)return {status:'new',reason:'e4 돌파에 쓸 e폰이 남아 있지 않습니다.'};

 const advance=board.moves({verbose:true}).find(move=>move.piece==='p'&&move.from[0]==='e'&&move.san.replace(/[+#]$/,'')==='e4');
 if(advance&&pawnAt(board,'d4','w')&&controls(board,'e4','w')&&canRecaptureE4(advance.after))
  return {status:'prepare',reason:`${first.move.san} 뒤 상대의 ${last.reply.san}까지 계산해도 지원받는 e4를 둘 수 있습니다. 실제 돌파의 전술은 둘 차례에 다시 확인하세요.`};
 const block=board.get('e4');
 const obstacle=block?.color==='b'?'상대 기물이 e4를 막고 있습니다.':'지원받는 e4 돌파가 이번 수순에서 확인되지 않았습니다.';
 return {status:'pending',reason:`${first.move.san} → 상대 ${last.reply.san} 뒤 ${obstacle}`};
}

function canRecaptureE4(fen){
 const board=new Chess(fen);
 return board.moves({verbose:true}).filter(move=>move.to==='e4'&&move.captured).every(capture=>
  new Chess(capture.after).moves({verbose:true}).some(move=>move.to==='e4'&&move.captured));
}

