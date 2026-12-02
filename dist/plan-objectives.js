const pawnMove = /(?<black>…|\.\.\.)?(?<san>[a-h]x[a-h][1-8]|[a-h][1-8])(?![\w·])/g;
const opponent = side => side==='w'?'b':'w';

export function planObjective(side,steps){
 const special={
  '공격을 해소한 추가 폰 국면':{kind:'shelter',label:'킹 주변에 닿는 상대 퀸·룩·비숍의 공격을 줄이기'},
  '안전한 킹과 재료 이점':{kind:'shelter',label:'노출된 킹 주변에서 상대의 직접 공격을 줄이기'},
  '폰 부족을 보상하는 지속 공격':{kind:'king-pressure',squares:['h2','f2'],label:'h2 또는 f2를 퀸·룩·비숍으로 압박'},
  '왕측 다수를 봉쇄한 활동적 엔드게임':{kind:'control',squares:['e4'],label:'e4 전진을 나이트나 비숍으로 견제'},
  '전진폰과 기물 활동':{kind:'control',squares:['d6','f6'],label:'e5 폰이 확보한 d6·f6 방향에 나이트나 비숍 활동 확보'},
  '선수 템포를 중앙 활동으로 바꾼 국면':{kind:'break',moves:['d4'],label:'d4로 중앙을 열거나 중앙 폰을 유지'},
  '중앙을 지킨 공간 우위':{kind:'hold',square:'e5',label:'백 e5 폰을 지켜 중앙 공간 유지'},
  '안전한 킹과 중앙 활동':{kind:'hold',square:'d4',label:'백 d4 폰을 지켜 중앙 거점 유지'},
  '중앙 봉쇄와 활동':{kind:'file',file:'d',label:'열린 d파일에 룩을 배치해 활용'},
  '폰 회복 또는 충분한 활동':{kind:'pressure',pairs:[['c6','d4'],['f6','e5']],label:'백의 전진 중앙 폰을 압박해 폰 회복을 시도'},
 }[steps[6]];
 if(special)return special;
 const fileGoal=steps[6]?.includes('퀸 없는 중앙')&&steps[3]?.includes('d열')?'d'
  :steps[3]?.includes('e열')&&(/파일 통제|열린 활동|균형인 중앙/.test(steps[6]))?'e':null;
 if(fileGoal)return {kind:'file',file:fileGoal,label:`열린 ${fileGoal}파일에 룩을 배치해 활용`};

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
  return {kind:'pressure',pairs,label:pairs.map(([from,to])=>`${side==='b'?'…':''}${from}로 상대 ${to} 폰 압박`).join(' 또는 ')};
 }

 if(steps[3]?.includes('중앙 킹')&&steps[6]?.includes('공격'))
  return {kind:'king',label:'중앙에 남은 상대 킹을 체크로 압박'};

 const preparation=steps[2]??'';
 // Plans about restraining the opponent name the opponent's moves, not our own.
 const actionText=preparation.includes('뒤 ')?preparation.split('뒤 ').at(-1):preparation;
 const actions=/억제|^흑 .*통제|^백 .*대비/.test(actionText)?[]:[...actionText.matchAll(pawnMove)]
  .filter(({groups})=>Boolean(groups.black)===(side==='b')).map(({groups})=>groups.san);
 const moves=[...new Set(actions)];
 if(moves.length)return {kind:'break',moves,label:`계획에 나온 폰 수 ${moves.map(s=>side==='b'?'…'+s:s).join(' / ')} 실행`};

 const squares=/억제|통제|거점|전초기지/.test(preparation+' '+steps[3])
  ? [...new Set((steps[3]??'').match(/[a-h][1-8]/g))] : [];
 if(squares.length)return {kind:'control',squares,label:`${squares.join('·')}에 나이트나 비숍으로 압박 유지`};
 return null;
}

const occupants=(board,type,side)=>board.board().flat().filter(piece=>piece?.type===type&&piece.color===side);
const pawnAt=(board,square,side)=>board.get(square)?.type==='p'&&board.get(square).color===side;
const pawnRoute=(board,file,rank,side,inclusive=false)=>occupants(board,'p',side).some(pawn=>{
 const remaining=(rank-Number(pawn.square[1]))*(side==='w'?1:-1);
 return pawn.square[0]===file&&(inclusive?remaining>=0:remaining>0);
});
const wingKing=(board,side)=>occupants(board,'k',side).some(piece=>/[bcg]/.test(piece.square[0]));
const controls=(board,square,side)=>board.attackers(square,side).some(from=>['b','n'].includes(board.get(from).type));
const fileOpen=(board,file)=>!board.board().flat().some(piece=>piece?.type==='p'&&piece.square[0]===file);
const heavyPressure=(board,squares,side)=>squares.some(square=>board.attackers(square,side).some(from=>['q','r','b'].includes(board.get(from).type)));
function kingRing(board,side){
 const king=occupants(board,'k',side)[0];
 return [...'abcdefgh'].flatMap(file=>Math.abs(file.charCodeAt(0)-king.square.charCodeAt(0))<=1
  ? [Number(king.square[1])-1,Number(king.square[1]),Number(king.square[1])+1].filter(n=>n>=1&&n<=8).map(n=>file+n):[]);
}

export function objectiveActive(board,goal,side){
 if(goal.kind==='pressure')return goal.pairs.some(([from,to])=>pawnAt(board,to,opponent(side))&&pawnAt(board,from,side)&&board.attackers(to,side).includes(from));
 if(goal.kind==='break')return goal.moves.some(san=>san.length===2&&pawnAt(board,san,side));
 if(goal.kind==='control')return goal.squares.some(square=>controls(board,square,side));
 if(goal.kind==='file')return fileOpen(board,goal.file)&&occupants(board,'r',side).some(piece=>piece.square[0]===goal.file);
 if(goal.kind==='hold')return pawnAt(board,goal.square,side)&&board.isAttacked(goal.square,side);
 if(goal.kind==='king-pressure')return heavyPressure(board,goal.squares,side);
 if(goal.kind==='shelter')return !heavyPressure(board,kingRing(board,side),opponent(side));
 return false;
}

export function objectiveAction(board,move,goal,side){
 if(['hold','king-pressure','shelter'].includes(goal.kind))return !objectiveActive(board,goal,side)&&objectiveActive(new Chess(move.after),goal,side);
 if(goal.kind==='pressure')return goal.pairs.some(([from,to])=>move.piece==='p'&&
  ((move.to===from&&pawnAt(board,to,opponent(side)))||(move.from===from&&move.to===to&&move.captured==='p')));
 if(goal.kind==='break')return move.piece==='p'&&goal.moves.includes(move.san.replace(/[+#]$/,''));
 if(goal.kind==='king')return /[+#]$/.test(move.san)&&!wingKing(board,opponent(side));
 if(goal.kind==='control')return ['n','b'].includes(move.piece)&&goal.squares.some(square=>board.attackers(square,side).includes(move.to));
 return move.piece==='r'&&move.to[0]===goal.file&&fileOpen(board,goal.file);
}

export function objectiveLost(board,goal,side,reference,start){
 if(goal.kind==='pressure'){
  const enemy=opponent(side);
  if(goal.pairs.some(([,square])=>pawnAt(reference,square,enemy))&&
   goal.pairs.every(([,square])=>!pawnRoute(board,square[0],Number(square[1]),enemy,true)))
   return '원래 압박할 상대 폰이 사라졌습니다.';
  if(goal.pairs.every(([square])=>!pawnRoute(board,square[0],Number(square[1]),side,true)))
   return '계획한 압박에 쓸 폰이 남아 있지 않습니다.';
  return '';
 }
 if(goal.kind==='file'&&!fileOpen(board,goal.file)&&fileOpen(start,goal.file))
  return `열려 있던 ${goal.file}파일이 폰으로 막혔습니다.`;
 if(goal.kind==='file'&&!occupants(board,'r',side).length)return '열린 파일에 배치할 룩이 남아 있지 않습니다.';
 if(goal.kind==='king'&&wingKing(board,opponent(side)))return '상대 킹이 중앙을 벗어나 원래 체크 목표가 사라졌습니다.';
 if(goal.kind==='control'&&!occupants(board,'n',side).length&&!occupants(board,'b',side).length)return '목표 칸을 압박할 나이트나 비숍이 남아 있지 않습니다.';
 if(goal.kind==='hold'&&pawnAt(reference,goal.square,side)&&!pawnAt(board,goal.square,side))return `${goal.square}의 내 폰이 사라져 그 중앙 거점을 유지할 수 없습니다.`;
 if(goal.kind==='king-pressure'&&!board.board().flat().some(piece=>piece?.color===side&&['q','r','b'].includes(piece.type)))return '상대 킹 주변을 압박할 퀸·룩·비숍이 남아 있지 않습니다.';
 if(goal.kind==='break'&&goal.moves.every(move=>{
  const file=move[0],rank=Number(move.at(-1));
  return !pawnRoute(board,file,rank,side,move.length===2);
 }))return '계획에 나온 폰 수를 실행할 수 있는 폰이 남아 있지 않습니다.';
 return '';
}
import {Chess} from './chess.js';

