import {Chess} from './chess.js';

const center=['d4','e4','d5','e5'];
const files=[...'abcdefgh'];
const opposite=side=>side==='w'?'b':'w';
const isPawn=(board,square,side)=>board.get(square)?.type==='p'&&board.get(square).color===side;
const nonKingAttack=(board,square,side)=>board.attackers(square,side).some(from=>board.get(from).type!=='k');

function facts(board,side){
 const enemy=opposite(side),white=side==='w',home=white?'1':'8',back=white?'2':'7';
 const pieces=board.board().flat().filter(Boolean),own=pieces.filter(piece=>piece.color===side);
 const king=own.find(piece=>piece.type==='k').square;
 const pawns=own.filter(piece=>piece.type==='p');
 const foot=files.map(file=>pawns.filter(piece=>piece.square[0]===file).length);
 const opposingFoot=files.map(file=>pieces.filter(piece=>piece.color===enemy&&piece.type==='p'&&piece.square[0]===file).length);
 const influence=center.filter(square=>isPawn(board,square,side)||nonKingAttack(board,square,side));
 const advanced=pawns.filter(({square})=>/[c-f]/.test(square[0])&&(white?Number(square[1])>=4:Number(square[1])<=5));
 const developed=own.filter(piece=>['n','b'].includes(piece.type)&&piece.square[1]!==home).length;
 const sheltered=/[bcg]/.test(king[0])&&king[1]===home;
 const rights=board.getCastlingRights(side);
 const exposed=board.attackers(king,enemy).length>0||files.filter(file=>Math.abs(file.charCodeAt(0)-king.charCodeAt(0))<=1)
  .some(file=>board.attackers(file+back,enemy).some(from=>['q','r'].includes(board.get(from).type)));
 const secure=!exposed&&(sheltered||king==='e'+home&&(rights.k||rights.q));
 const supported=advanced.some(({square})=>nonKingAttack(board,square,side));
 const lever=pawns.some(({square})=>{
  const rank=Number(square[1])+(white?1:-1);
  return /[c-f]/.test(square[0])&&rank>=3&&rank<=6&&
   [files[files.indexOf(square[0])-1],files[files.indexOf(square[0])+1]].some(file=>file&&isPawn(board,file+rank,enemy));
 });
 const targets=pieces.filter(piece=>piece.type==='p'&&piece.color===enemy&&nonKingAttack(board,piece.square,side));
 const blocked=center.filter(square=>nonKingAttack(board,square,side)&&
  (isPawn(board,square,enemy)||[white?1:-1,white?2:-2].some(delta=>{
   const rank=Number(square[1])+delta;
   return rank>=1&&rank<=8&&isPawn(board,square[0]+rank,enemy);
  })));
 const asymmetry=files.filter((_,i)=>foot[i]!==opposingFoot[i]);
 const usable=files.some((_,i)=>foot[i]===0&&(i>=2&&i<=5||opposingFoot[i]>0));
 const centralOpening=['d','e'].some(file=>[foot,opposingFoot].some(counts=>counts[files.indexOf(file)]===0));
 return {influence,advanced,developed,secure,supported,lever,targets,blocked,asymmetry,usable,centralOpening};
}

// Check the highlighted badges against the position reached after the reply.
// Reference positions set the scale of the evidence, without requiring matching piece squares.
export function profileEvidence(board,reference,side,{focus,paths}){
 const a=facts(board,side),r=facts(reference,side);
 const central=a.influence.length>=Math.max(2,r.influence.length-1);
 const development=a.developed>=Math.max(1,Math.min(2,r.developed));
 const positionalPawn=a.supported||a.lever||a.usable;
 const conditions={
  center:central,develop:development,king:a.secure,structure:positionalPawn,
  restrict:a.blocked.length>0,
  activity:development&&central&&(a.centralOpening||a.lever),
  space:a.advanced.length>=Math.max(1,r.advanced.length)&&central&&(a.supported||a.lever),
  counter:(a.lever||a.targets.some(piece=>/[c-f]/.test(piece.square[0])))&&a.blocked.length>0,
  stable:a.secure&&positionalPawn&&(a.targets.length>0||a.blocked.length>0),
  imbalance:a.asymmetry.length>0&&(a.usable||a.lever||a.targets.length>0),
 };
 return [...focus,...paths].filter(id=>conditions[id]);
}

export function londonBishopCheck(board,start,side,snapshots){
 const pair=snapshots[0],last=snapshots.at(-1);
 if(side!=='w'||pair.move.san!=='Bg3'||!isPawn(start,'e3',side))return null;
 const executed=snapshots.some(({move,reply},index)=>move.from==='e3'&&move.to==='e4'&&
  (reply.to!=='e4'||snapshots[index+1]?.move.to==='e4'&&snapshots[index+1].move.captured));
 const canPlay=board.moves({verbose:true}).find(move=>move.san==='e4'&&move.from==='e3');
 const supported=isPawn(board,'d4',side)&&nonKingAttack(board,'e4',side);
 if(executed||canPlay&&supported&&canRecaptureE4(canPlay.after)){
  return {status:'prepare',reason:executed
   ? `Bg3로 비숍을 피한 뒤, 상대가 ${pair.reply.san}로 응수해도 계산에서 e4를 이어 두었습니다.`
   : `Bg3로 비숍을 피한 뒤, 상대의 ${last.reply.san}까지 계산해도 d4 기반이 남고 지원받는 e4를 둘 수 있습니다. e4의 전술적 안전은 둘 차례에 다시 확인하세요.`};
 }
 if(last.lost)return {status:'new',reason:last.lost};
 return {status:'pending',reason:`Bg3로 비숍을 피할 수 있습니다. 상대의 ${last.reply.san}까지 계산한 수순에서는 지원받는 e4를 확인하지 못했습니다.`};
}

function canRecaptureE4(fen){
 const board=new Chess(fen);
 return board.moves({verbose:true}).filter(move=>move.to==='e4'&&move.captured).every(capture=>
  new Chess(capture.after).moves({verbose:true}).some(move=>move.to==='e4'&&move.captured));
}
