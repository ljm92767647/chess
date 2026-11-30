import {Chess} from './chess.js';
export const SEARCH_MODES={fast:{label:'빠른 대응 탐색',mainMs:3500,planMs:2500},deep:{label:'깊은 대응 탐색',mainMs:18000,planMs:12000}};
export function planContext(line,side,ply=0,goal='',breakPlan='',route=null,name=''){
 const c=new Chess(),frames=[c.fen()];for(const san of line.replace(/\d+\.(\.\.)?/g,'').trim().split(/\s+/).filter(Boolean)){c.move(san);frames.push(c.fen());}
 return {side,ply,frames,goal,route,name,breaks:[...new Set(breakPlan.match(/[a-h][3-6]/g)||[])]};
}
const list=(c,side,type)=>c.board().flat().filter(p=>p?.color===side&&p.type===type);
const dist=(a,b)=>Math.abs(a.charCodeAt(0)-b.charCodeAt(0))+Math.abs(+a[1]-b[1]);
function signature(c,t,side){
 let pawn=0;for(const file of 'cdef'){const a=list(c,side,'p').filter(p=>p.square[0]===file),b=list(t,side,'p').filter(p=>p.square[0]===file);pawn+=!a.length&&!b.length?1:a.length&&b.length?Math.max(0,1-Math.min(...a.flatMap(x=>b.map(y=>dist(x.square,y.square))))/4):0;}
 let opposing=0;const enemy=side==='w'?'b':'w';for(const file of 'cde'){const a=list(c,enemy,'p').filter(p=>p.square[0]===file),b=list(t,enemy,'p').filter(p=>p.square[0]===file);opposing+=!a.length&&!b.length?1:a.length&&b.length?Math.max(0,1-Math.min(...a.flatMap(x=>b.map(y=>dist(x.square,y.square))))/4):0;}
 let minor=0;for(const type of ['n','b']){const a=list(c,side,type),b=list(t,side,type);minor+=!a.length&&!b.length?1:a.length&&b.length?b.reduce((s,y)=>s+Math.max(0,1-Math.min(...a.map(x=>dist(x.square,y.square)))/6),0)/b.length:0;}
 const squares=['d4','e4','d5','e5'];const controlled=(b,sq)=>b.attackers(sq,side).some(from=>['n','b'].includes(b.get(from)?.type));const wanted=squares.filter(sq=>controlled(t,sq));const role=wanted.length?wanted.filter(sq=>controlled(c,sq)).length/wanted.length:1;minor=.7*minor+.3*role*2;
 const k=list(c,side,'k')[0].square,tk=list(t,side,'k')[0].square,king=k===tk?1:dist(k,tk)<=1?.7:0;
 let files=0;for(const f of 'cde'){const open=x=>!list(x,side,'p').some(p=>p.square[0]===f);files+=open(c)===open(t)?1:0;}
 return {score:.35*pawn/4+.15*opposing/3+.30*minor/2+.10*king+.10*files/3,pawn:pawn/4,minor:minor/2,king};
}
export function continuity(fen,pv,ctx){
 const c=new Chess(fen),samples=[];let first=null,breakPlayed=false;
 for(const [i,san] of pv.entries()){const m=c.move(san);if(!first)first=m;if(m.color===ctx.side&&m.piece==='p'&&ctx.breaks?.includes(m.to))breakPlayed=true;if(m.color===ctx.side)continue; // inspect after the opponent's response
  const at=Math.min(ctx.frames.length-1,Math.max(0,ctx.ply+i+1));const t=new Chess(ctx.frames[at]);samples.push(signature(c,t,ctx.side));
 }
 // If the line ends with our move, inspect it too, but never call a single ply a response check.
 const t=new Chess(ctx.frames[Math.min(ctx.frames.length-1,ctx.ply+pv.length)]);const end=signature(c,t,ctx.side);
 if(!samples.length)samples.push(end);
 const target=new Chess(ctx.frames.at(-1)),base=signature(new Chess(fen),target,ctx.side),final=signature(c,target,ctx.side);
 const worst=Math.min(...samples.map(x=>x.score),end.score),progress=final.score-base.score;
 const castle=first.color===ctx.side&&/[kq]/.test(first.flags);
 const prepares=first.color===ctx.side&&(castle||(['n','b'].includes(first.piece)&&first.from[1]===(ctx.side==='w'?'1':'8')));
 const targetKing=list(target,ctx.side,'k')[0].square,king=list(c,ctx.side,'k')[0].square,home=ctx.side==='w'?'1':'8';const castleLost=['c'+home,'g'+home].includes(targetKing)&&!['c'+home,'g'+home].includes(king)&&!(c.fen().split(' ')[2].match(ctx.side==='w'?/[KQ]/:/[kq]/));
 return {score:.7*worst+.3*final.score+(breakPlayed?.08:0),worst,pawn:end.pawn,progress,prepares,castle,replyChecked:pv.length>=2,breakPlayed,kept:!castleLost&&((worst>=.65&&end.pawn>=.5&&progress>=-.10)||(breakPlayed&&worst>=.58&&end.pawn>=.4))};
}
export function planSearchMoves(fen,ctx,example){
 if(!ctx||new Chess(fen).turn()!==ctx.side)return [];
 const c=new Chess(fen),target=new Chess(ctx.frames.at(-1)),ranked=c.moves({verbose:true}).map(m=>({m,rank:continuity(fen,[m.san],ctx).score+(m.san===example ? .20 : 0)+(/[kq]/.test(m.flags) ? .10 : 0)+(m.piece==='p' ? ('cdef'.includes(m.from[0]) ? .04 : target.get(m.to)?.type==='p' ? .08 : -.18) : m.piece==='k'&&!/[kq]/.test(m.flags) ? -.20 : ['n','b'].includes(m.piece)&&m.from[1]===(ctx.side==='w'?'1':'8') ? .05 : 0)})).sort((a,b)=>b.rank-a.rank);
 return ranked.slice(0,6).map(x=>x.m.san);
}
export function rankContinuations(result,ctx){
 const original=result.candidates;if(!original.length)return result;
 const engine=original[0],own=result.fen.split(' ')[1]===ctx.side;
 const enough=result.depth>=10&&!result.comparisonIncomplete;
 const evaluated=original.map(x=>({...x,continuity:continuity(result.fen,x.pv,ctx)}));
 const safe=x=>engine.scoreKind==='cp'&&x.scoreKind==='cp'?engine.score-x.score<=50:engine.scoreKind==='mate'&&x.scoreKind==='mate'&&engine.score>0&&x.score>0?true:x.san===engine.san&&!(x.scoreKind==='mate'&&x.score<0);
 const usable=enough&&own?evaluated.filter(x=>safe(x)&&x.continuity.replyChecked&&x.continuity.kept).sort((a,b)=>b.continuity.score-a.continuity.score||b.score-a.score):[];
 const selected=usable[0],status=!own?'opponent':!enough?'pending':selected?(selected.continuity.prepares?'prepare':'maintain'):'new';
 const fallback={...evaluated.find(x=>x.san===engine.san),role:'fallback'};
 const plans=selected?usable.slice(0,3).map(x=>({...x,role:'opening'})):[fallback];
 return {...result,candidates:[{...evaluated.find(x=>x.san===engine.san),role:'engine'},...plans],continuation:{status,selectedIndex:1,goal:ctx.goal,route:ctx.route,name:ctx.name,compared:original.length,allowanceCp:50,note:'엔진 우선 후보 대비 평가 차이 0.50 이내 후보에서 폰 구조 50%·비숍/나이트 배치 30%·킹 배치 10%·파일 10%를 비교합니다. 상대의 계산 응수 뒤 구조 적합도를 점검하는 학습용 규칙이며 장기 계획의 보장은 아닙니다.'}};
}
export function continuationAdvice(d,result,side,explain){
 const meta=result.continuation;if(!meta)return null;
 const status=meta.status,x=result.candidates[1],labels={maintain:'원래 목표 유지',prepare:'같은 목표 · 순서 조정',new:'새 계획 검토',opponent:'상대의 강한 응수부터 확인',pending:'비교 부족 · 판단 보류'};
 const why={maintain:'상대의 계산 응수 뒤에도 원래 구조와 말 배치를 이어가는 후보입니다.',prepare:x.continuity?.castle?'캐슬링으로 킹 안전을 먼저 갖추며 원래 중앙·전개 목표를 준비합니다.':'말 전개를 먼저 하며 원래 구조와 목표를 준비합니다.',new:'이번에 비교한 후보 중 평가와 구조 조건을 함께 만족하는 유지 후보를 찾지 못했습니다. 후보 1에는 후보 0을 다시 표시합니다.',opponent:'상대가 협조하는 수를 고르지 않습니다. 후보 1도 엔진의 상대 우선 응수이며, 그 수를 둔 뒤 내 계획을 다시 탐색하세요.',pending:'같은 깊이의 후보 비교나 응수 탐색이 충분하지 않습니다. 후보 1은 엔진 추천을 반복하며 깊은 탐색으로 재확인하세요.'};
 return {...d,planName:meta.name||d.planName,checked:status!=='pending',selected:status==='maintain'?'continue':status==='prepare'?'respond':status==='new'?'switch':'pending',verdict:labels[status],because:why[status],first:`${x.san} · ${explain(x.san)}`,example:x.san,pvSummary:x.pv.slice(0,4).join(' → '),comparisonText:`후보 0: ${result.candidates[0].san} / 후보 1: ${x.san} · ${result.depth} 깊이 · ${meta.compared}개 후보 비교`,criteria:meta.note,route:{...(meta.route||d.route),goal:meta.goal||d.route.goal},note:meta.note};
}
