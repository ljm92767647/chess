import {Chess} from './chess.js';
import {objectiveAction,objectiveActive,objectiveLost,objectiveProgress} from './plan-objectives.js?v=20261203-directions';
import {profileEvidence,londonBishopCheck} from './profile-continuity.js?v=20261203-directions';

export const SEARCH_MODES={fast:{label:'빠른 대응 탐색',mainMs:3500,planMs:2500},deep:{label:'깊은 대응 탐색',mainMs:18000,planMs:12000}};

export function planContext(line,side,objective,route,name,profile){
 const reference=new Chess();
 for(const san of line.split(' '))reference.move(san);
 return {side,objective,reference:reference.fen(),goal:route.goal,route,name,profile};
}

export function planSearchMoves(fen,ctx,example){
 const board=new Chess(fen);
 if(!ctx?.objective||board.turn()!==ctx.side)return [];
 const {objective,side}=ctx;
 const moves=board.moves({verbose:true});
 const actions=moves.filter(move=>objectiveAction(board,move,objective,side)).map(move=>move.san);
 if(ctx.profile?.id==='london'&&side==='w'&&objective.moves?.includes('e4'))actions.unshift('Bg3');
 if(objective.kind==='wing-attack'&&actions.includes('g4'))actions.unshift('g4');
 const castle=moves.find(move=>/[kq]/.test(move.flags))?.san;
 const preparations=moves.filter(move=>['pressure','break'].includes(objective.kind)&&['n','b','r','q'].includes(move.piece)&&
  (objective.kind==='pressure'?objective.pairs.map(([square])=>square):objective.moves.map(san=>san.slice(-2)))
   .some(square=>new Chess(move.after).attackers(square,side).includes(move.to))).map(move=>move.san);
 return [...new Set([...actions,example,...preparations,castle].filter(san=>moves.some(move=>move.san===san)))].slice(0,4);
}

function inspectReplies(fen,pv,ctx){
 const {side,objective}=ctx;
 const reference=new Chess(ctx.reference),board=new Chess(fen),initial=new Chess(fen);
 const started=objectiveActive(board,objective,side);
 const inCheck=board.isCheck();
 const snapshots=[];
 const profile=ctx.profile;
 const required=profile?[...profile.focus,...profile.paths]:[];
 const matches=position=>required.length>0&&profileEvidence(position,reference,side,profile).length===required.length;
 for(let i=0;i+1<pv.length;i+=2){
  const move=board.move(pv[i]);
  const before=new Chess(move.before);
  const action=objectiveAction(before,move,objective,side);
  const reply=board.move(pv[i+1]);
  const active=objectiveActive(board,objective,side);
  const lost=objectiveLost(board,objective,side,reference,initial);
  const progress=objectiveProgress(before,move,reply,board,objective,side);
  const resolved=objective.kind==='pressure'&&objective.pairs.some(([from,to])=>
   move.from===from&&move.to===to&&move.captured==='p'||move.to===from&&reply.from===to&&reply.to===from&&reply.captured==='p');
  const pawn=board.get(move.to);
  const breakConfirmed=objective.kind==='break'&&(
   pawn?.type==='p'&&pawn.color===side||reply.to===move.to&&reply.captured==='p'&&
   i+3<pv.length&&board.moves({verbose:true}).some(next=>next.san===pv[i+2]&&next.to===move.to&&next.captured)
  );
  snapshots.push({move,reply,active,lost,progress,matched:matches(board),confirmed:action&&(
   objective.kind==='pressure'?active||resolved
    :['file','control','hold','shelter','king-pressure'].includes(objective.kind)?active
    :objective.kind==='break'?breakConfirmed:/[+#]$/.test(move.san)&&!lost
  )});
 }
 if(!snapshots.length)return {status:'pending',reason:'이 후보의 상대 응수가 계산되지 않았습니다.'};
 const last=snapshots.at(-1);
 if(profile?.id==='london'&&objective.moves?.includes('e4')){
  const bishop=londonBishopCheck(board,initial,side,snapshots);
  if(bishop)return bishop;
 }
 const progressAt=snapshots.findIndex(pair=>pair.progress?.status==='maintain'&&(!last.lost||pair.progress.achieved));
 const realized=snapshots.findIndex(pair=>pair.confirmed||(pair.active&&!started));
 const kept=started&&snapshots.every(pair=>pair.active);
 if(progressAt===0)return snapshots[0].progress;
 if((realized>=0&&!last.lost)||snapshots.some(pair=>pair.confirmed&&(objective.kind==='break'||objective.kind==='pressure'&&pair.move.captured==='p'))||kept){
  const first=snapshots[0];
  const preparation=realized>0||kept&&(inCheck||/[kq]/.test(first.move.flags));
  if(preparation){
   const next=realized>0?snapshots[realized]:null;
   return {status:'prepare',reason:`${first.move.san}부터 둔 뒤 상대가 ${first.reply.san}로 응수해도 ${next?`${next.move.san} (${next.reply.san} 응수까지 확인)로 목표를 실행할 수 있습니다.`:'기존 목표가 유지됩니다.'}`};
  }
  const evidence=realized===0?`${first.move.san} → 상대 ${first.reply.san} 뒤에도 목표가 실행되거나 유지됩니다.`:`상대의 ${first.reply.san} 응수 뒤에도 기존 목표가 유지됩니다.`;
  return {status:'maintain',reason:evidence};
 }
 if(progressAt>0){
  const first=snapshots[0],later=snapshots[progressAt];
  return {status:'prepare',reason:`${first.move.san} → 상대 ${first.reply.san} 뒤에 목표를 이어갑니다. ${later.progress.reason}`};
 }
 if(!last.lost){
  const preparation=snapshots[0].progress;
  if(preparation?.status==='prepare')return preparation;
  if(last.matched){
   const first=snapshots[0];
   const interrupted=snapshots.some(pair=>!pair.matched);
   const forced=inCheck||/[kq]/.test(first.move.flags)||
    first.move.piece!=='p'&&initial.isAttacked(first.move.from,side==='w'?'b':'w')&&!initial.isAttacked(first.move.to,side==='w'?'b':'w');
   return {status:interrupted||forced?'prepare':'maintain',reason:
    `${first.move.san} → 상대 ${last.reply.san}까지 확인한 국면에서도, 이 오프닝에 표시된 목적 ${profile.focus.length}개와 방향 ${profile.paths.length}개가 모두 이어집니다.`};
  }
 }
 if(last.lost){
  const initialLoss=objectiveLost(initial,objective,side,reference,initial);
  return {status:'new',reason:initialLoss||`${last.reply.san} 응수 뒤 ${last.lost}`};
 }
 return {status:'pending',reason:'상대 응수 뒤에 목표를 실행할 수 있는 수가 이번 후속 수순에서 확인되지 않았습니다.'};
}

export function rankContinuations(result,ctx){
 const {candidates,fen,depth}=result;
 if(!candidates.length)return result;
 const engine=candidates[0],own=fen.split(' ')[1]===ctx.side;
 const canCompare=own&&depth>=10&&ctx.objective;
 const safe=candidate=>engine.scoreKind==='cp'&&candidate.scoreKind==='cp'
  ? candidate.score>=-200&&engine.score-candidate.score<=50
  : engine.scoreKind==='mate'&&candidate.scoreKind==='mate'&&engine.score>0&&candidate.score>0;
 const evaluated=candidates.map(candidate=>({
  ...candidate,
  objectiveCheck:canCompare&&safe(candidate)?inspectReplies(fen,candidate.pv,ctx):null,
 }));
 const plans=evaluated.filter(candidate=>['maintain','prepare'].includes(candidate.objectiveCheck?.status))
  .sort((a,b)=>Number(b.objectiveCheck.status==='maintain')-Number(a.objectiveCheck.status==='maintain'));
 const comparable=evaluated.filter(candidate=>candidate.objectiveCheck);
 const lost=!result.comparisonIncomplete&&comparable.length>0&&comparable.every(candidate=>candidate.objectiveCheck.status==='new');
 let [status,reason]=['pending','응수와 평가를 충분히 비교하지 못했습니다.'];
 if(!own)[status,reason]=['pending','지금은 상대 차례입니다. 상대 수를 둔 뒤 내 응수를 계산하세요.'];
 else if(!ctx.objective)reason='이 변형에는 자동으로 확인할 수 있는 구체적인 목표 조건이 아직 없습니다.';
 else if(plans.length)({status,reason}=plans[0].objectiveCheck);
 else if(lost)({status,reason}=comparable[0].objectiveCheck);
 else if(comparable.length)reason=comparable.find(candidate=>candidate.objectiveCheck.status==='pending')?.objectiveCheck.reason??reason;
 return {...result,candidates:evaluated,planCandidates:plans.slice(0,3),continuation:{
  status,reason,objective:ctx.objective?.label,goal:ctx.goal,route:ctx.route,name:ctx.name,
  note:'엔진으로 전술을 확인한 뒤, 변형의 구체적 목표와 오프닝에 강조된 목적·방향이 이어지는지 봅니다. 판단은 계산한 수순 범위에 해당합니다.',
 }};
}

export function continuationAdvice(d,result,side,explain){
 const meta=result.continuation;
 if(!meta)return null;
 const {status,reason,objective}=meta;
 const x=result.planCandidates?.[0]??result.candidates[0];
 const verdict={maintain:'계획 유지',prepare:'순서 조정',new:'새 계획 검토',pending:'판단 보류'}[status];
 const selected={maintain:'continue',prepare:'respond',new:'switch',pending:'pending'}[status];
 return {...d,planName:meta.name||d.planName,checked:status!=='pending',selected,verdict,because:reason,objective,
  first:`${x.san} · ${explain(x.san)}`,example:x.san,pvSummary:x.pv.slice(0,4).join(' → '),
  route:{...(meta.route||d.route),goal:meta.goal||d.route.goal},note:meta.note};
}
