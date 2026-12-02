import assert from 'node:assert/strict';
import fs from 'node:fs';
import {Chess} from '../dist/chess.js';
import {guides as allGuides} from '../dist/guides.js';
import {guides,removed,isIncluded} from '../dist/catalog.js';
import {guideBranch} from '../dist/guide-branches.js';
import {purposes,directions,profile} from '../dist/purposes.js';
import {boardFacts,transition,checklist,explainCandidate,decisionGuide} from '../dist/coach.js';
import {ResearchLine} from '../dist/research.js';
import {moveInsight,responseAdvice} from '../dist/intent.js';
import {lessons} from '../dist/lessons.js';
import {openingRoadmap,roadmapIds} from '../dist/roadmap.js';
import {choosePlan} from '../dist/plan-choice.js';
import {comparePlan,mergePlanSearch,assessedPlan} from '../dist/plan-analysis.js';
import {replay,parseInfo,toCandidate,collectResult} from '../dist/uci.js';
assert.equal(guides.length,53);assert.equal(removed.length,21);
assert(!isIncluded({cf:'C',hk:'—'}));assert(!isIncluded({cf:'—',hk:'Tricks Only'}));assert(!isIncluded({cf:'D',hk:'Really, Bro'}));assert(!isIncluded({cf:'—',hk:'—'}));
assert(isIncluded({cf:'C',hk:'Unbreakable'}));assert(isIncluded({cf:'S',hk:'Garbage'}));assert(isIncluded({cf:'—',hk:'Legit'}));
for(const g of guides){const p=profile(g);assert(p.focus.length>=2&&p.focus.every(id=>purposes.some(x=>x[0]===id)),g.id);assert(p.paths.length&&p.paths.every(id=>directions.some(x=>x[0]===id)),g.id);}
const italian=guides.find(g=>g.id==='italian');
assert(guides.every(g=>roadmapIds.includes(g.id)),'every public opening has its own benefit and route');
for(const g of guides){const r=openingRoadmap(g);assert(r.gain&&r.goal&&r.steps.length===3,g.id);}
const continuation=new Chess();for(const san of ['e4','e5','Nf3','Nc6'])continuation.move(san);
assert.equal(choosePlan(continuation,italian,'w').kind,'continue');
continuation.undo();continuation.move('Nf6');
const petrovChoice=choosePlan(continuation,italian,'w');
assert.equal(petrovChoice.newGuide,null);
const quietDeviation=new Chess();for(const san of ['e4','e5','Nf3','Nc6','Bc4','h6'])quietDeviation.move(san);
assert.equal(choosePlan(quietDeviation,italian,'w').kind,'continue');
assert.equal(choosePlan(quietDeviation,italian,'w').example,'c3');
assert(choosePlan(quietDeviation,italian,'w').route.steps[0].includes('d3로 길을 연 뒤'));
assert(!choosePlan(quietDeviation,italian,'w').route.steps[0].includes('g5'));
const threatened=new Chess('4k3/8/8/8/1p6/2N5/8/4K3 w - - 0 1');
assert.equal(choosePlan(threatened,italian,'w').kind,'respond');
const checking=new Chess('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1');
assert.equal(choosePlan(checking,italian,'w').verdict,'체크 해소 먼저');
const frenchGuide=guides.find(g=>g.id==='french'),exchange=new Chess();for(const san of ['e4','e6','d4','d5','exd5'])exchange.move(san);
assert.equal(choosePlan(exchange,frenchGuide,'b').kind,'switch');assert.equal(choosePlan(exchange,frenchGuide,'b').newGuide.id,'french-exchange');
assert.equal(guideBranch(exchange,frenchGuide)?.guide.id,'french-exchange');
const branchGame = sequence => {
 const game = new Chess();
 for(const move of sequence.split(' ')) game.move(move);
 return game;
};
for(const [from, sequence, target, ply] of [
 ['caro','e4 c6 d4 d5 e5','caro-advance',5],
 ['caro-exchange','e4 c6 Nc3 d5 d4','caro',5],
 ['sicilian','e4 c5 c3','alapin',3],
 ['sicilian-najdorf','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6','sicilian-dragon',10],
 ['french','e4 e6 d4 c5 Nf3 cxd4 Nxd4 Nf6 Nc3 Nc6','sicilian-four',10],
 ['sicilian','e4 c5 c3 e6 d4 d5 e5','french-advance',7],
]){
 const game=branchGame(sequence);
 const branch=guideBranch(game,guides.find(g=>g.id===from));
 assert.equal(branch?.guide.id,target);
 assert.equal(branch.ply,ply);
 const targetGame=branchGame(branch.guide.line.split(' ').slice(0,ply).join(' '));
 assert.deepEqual(game.fen().split(' ').slice(0,4),targetGame.fen().split(' ').slice(0,4));
}
assert.equal(guideBranch(branchGame('e4 e5 Nf3 Nf6'),italian),undefined);
assert.equal(transition(['e4','e5','Nf3','Nf6'],italian).link,null);
assert.equal(guideBranch(branchGame('e4 c5'),guides.find(g=>g.id==='petrov')),undefined);
assert(openingRoadmap(frenchGuide).gain.includes('c8'));
assert.equal(transition(['e4','e5','Nf3','Nf6'],italian).title,'대표 수순과 다른 국면');
assert.equal(transition(['e4','e5','Nf3'],italian).title,'대표 수순 안에서 진행 중');
assert.equal(transition(['e4','e5','Nf3','Nc6','Bc4','h6'],italian).title,'대표 수순과 다른 국면');
const c=new Chess();for(const m of ['e4','e5','Nf3','Nf6'])c.move(m);
assert.equal(boardFacts(c,'w').undeveloped.length,3);assert.equal(checklist(c,italian,'w').length,5);
assert(explainCandidate(c.fen(),'Nc3',italian,'w').text.includes('전개'));
assert.equal(replay(c.fen(),c.history()).command,'position startpos moves e2e4 e7e5 g1f3 g8f6');
assert(replay(c.fen(),['d4']).command.startsWith('position fen '));
assert.equal(parseInfo('info depth 4 score cp 30 lowerbound pv e2e4'),null);
const info=parseInfo('info depth 9 multipv 1 score cp 20 nodes 2000 pv e2e4 e7e5');
assert.equal(info.depth,9);assert.equal(info.rank,1);assert.equal(info.nodes,2000);
assert.deepEqual(toCandidate(new Chess().fen(),info).pv,['e4','e5']);
const groups=new Map([[9,new Map([[1,info]])],[8,new Map([[1,{...info,depth:8}],[2,{...info,depth:8,rank:2,uci:['d2d4','d7d5']}],[3,{...info,depth:8,rank:3,uci:['g1f3','g8f6']}]])]]);
assert.equal(collectResult(new Chess().fen(),groups,3,'e2e4').depth,8);
assert.equal(toCandidate('7k/P7/8/8/8/8/8/K7 w - - 0 1',{uci:['a7a8q'],score:0,kind:'cp'}).promotion,'q');
assert.equal(toCandidate('7k/8/8/3pP3/8/8/8/K7 w - d6 0 1',{uci:['e5d6'],score:0,kind:'cp'}).san,'exd6');
assert.equal(toCandidate('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1',{uci:['e1g1'],score:0,kind:'cp'}).san,'O-O');
assert.throws(()=>toCandidate(new Chess().fen(),{uci:['e2e5'],score:0,kind:'cp'}));
assert.equal(guides.length+removed.length,allGuides.length);
const startFen=new Chess().fen(),infoAt=(rank,uci,score,depth=12)=>({rank,uci,score,kind:'cp',nodes:1000,depth});
const mainComparison=new Map([[12,new Map([[1,infoAt(1,['e2e4','e7e5'],40)],[2,infoAt(2,['d2d4','d7d5'],35)],[3,infoAt(3,['g1f3','g8f6'],30)]])],[14,new Map([[1,infoAt(1,['e2e4'],60,14)],[2,infoAt(2,['d2d4'],50,14)],[3,infoAt(3,['g1f3'],45,14)]])]]);
const planComparison=new Map([[12,new Map([[1,infoAt(1,['a2a3','e7e5'],34)]])]]);
const compared=mergePlanSearch(startFen,mainComparison,planComparison,3,'e2e4','a3');
assert.equal(compared.depth,12,'comparisons must use a common completed depth');
assert(compared.candidates.some(x=>x.san==='a3'&&x.source==='plan'),'omitted theory move must still be searched and displayed');
assert.equal(compared.comparison.category,'close','not in the top three does not mean a bad move');
assert.equal(compared.comparison.lossCp,6);
const duplicateAtLowerDepth=new Map(mainComparison);duplicateAtLowerDepth.set(12,new Map([[1,infoAt(1,['e2e4'],40)],[2,infoAt(2,['d2d4'],35)],[3,infoAt(3,['a2a3'],33)]]));
const deduped=mergePlanSearch(startFen,duplicateAtLowerDepth,planComparison,3,'e2e4','a3');
assert.equal(deduped.candidates.filter(x=>x.san==='a3').length,1,'rechecking a move must not create duplicate candidates');
const basePlan=choosePlan(new Chess(),italian,'w'),draft=assessedPlan(basePlan,null,'w',()=> '');
assert.equal(draft.checked,false);assert.equal(draft.selected,'pending');assert.equal(draft.example,null,'unsearched theory move is not a verified recommendation');
const reconciled=assessedPlan(basePlan,compared,'w',()=> '');assert.equal(reconciled.example,compared.candidates[0].san,'the visible recommendation must be a displayed calculation candidate');
const badPlan={...compared.candidates.find(x=>x.san==='a3'),score:-120},safeBest={...compared.candidates[0],score:20};
const worse=comparePlan([safeBest,badPlan],'a3',12);assert.equal(worse.category,'hold');
assert(assessedPlan(basePlan,{...compared,comparison:worse},'w',()=> '').verdict.includes('보류'));
assert.equal(assessedPlan(basePlan,{...compared,depth:6},'w',()=> '').checked,false);
assert(assessedPlan(basePlan,compared,'b',()=> '').verdict.includes('상대 후보'));
const checkDraft=assessedPlan(choosePlan(checking,italian,'w'),null,'w',()=> '');
assert(checkDraft.verdict.includes('체크 해소 필수'));assert.equal(checkDraft.checked,false);
const opponentDraft=assessedPlan({...basePlan,turn:'b'},null,'w',()=> '');assert(opponentDraft.verdict.includes('상대 차례'));assert.equal(opponentDraft.example,null);
const mateLoss={...badPlan,scoreKind:'mate',score:-3};assert.equal(comparePlan([safeBest,mateLoss],'a3',12).category,'hold');
const research=new ResearchLine(new Chess().fen());
research.append('e4');research.append('e5');research.append('Nf3');
const end=research.game().fen(),saved=research.snapshot();
assert.equal(research.seek(1).history().join(' '),'e4');
assert.equal(research.seek(3).fen(),end,'redo restores exactly the same position');
research.seek(1);research.append('c5');
assert.deepEqual(research.moves,['e4','c5'],'a manual deviation replaces only the future');
assert.equal(research.cursor,2);assert.equal(research.seek(99).history().length,2);
research.restore(saved);research.variation(['Nc6','Bb5','a6'],1);
assert.equal(research.cursor,4);assert.equal(research.moves.length,6);
assert.equal(research.seek(6).history().at(-1),'a6');
assert.equal(research.seek(3).fen(),end,'PV can be rewound to its calculation root');
research.restore(saved);assert.equal(research.game().fen(),end,'candidate comparison restores the original branch');
const castle=new ResearchLine('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
const castleFen=castle.append('O-O').fen();castle.seek(0);assert.equal(castle.seek(1).fen(),castleFen);
const ep=new ResearchLine('7k/8/8/3pP3/8/8/8/K7 w - d6 0 1');
const epFen=ep.append('exd6').fen();ep.seek(0);assert.equal(ep.seek(1).fen(),epFen);
const repetition=new ResearchLine(new Chess().fen());
for(const san of ['Nf3','Nf6','Ng1','Ng8','Nf3','Nf6','Ng1','Ng8'])repetition.append(san);
assert(repetition.game().isThreefoldRepetition());repetition.seek(7);assert(!repetition.game().isThreefoldRepetition());assert(repetition.seek(8).isThreefoldRepetition());
const start=new Chess(),quiet=new Chess();quiet.move('Nf3');quiet.move('Nf6');
assert(decisionGuide(quiet,'w',start.fen()).observations[0].includes('같습니다'));
const central=new Chess();central.move('e4');assert(decisionGuide(central,'w',start.fen()).title.includes('중앙이 달라졌습니다'));
const check=new Chess('4k3/8/8/8/8/8/4r3/4K3 w - - 0 1');assert(decisionGuide(check,'w',check.fen()).urgent);
assert.equal(decisionGuide(quiet,'w',start.fen()).options.length,3);
let explained=0;
for(const g of guides)for(const studyCase of lessons[g.id].cases){
 const position=new Chess();
 for(const san of studyCase.line.split(' ')){
  const move=position.move(san);
  for(const side of ['w','b']){
   const insight=moveInsight(move,g,side,studyCase),advice=responseAdvice(position,g,side,studyCase);
   assert(insight.why&&insight.relation&&insight.next&&advice.action,g.id+' '+san);
   assert.equal(insight.own,move.color===side);
  }
  explained++;
 }
}
const tactical=new Chess();for(const san of ['e4','e5','Nf3','Nf6'])tactical.move(san);
assert(responseAdvice(tactical,italian,'w').title.includes('e4 폰'));
assert.equal(moveInsight(tactical.history({verbose:true}).at(-1),italian,'w').kind,'keep','ordinary development is not a plan change');
tactical.move('Nxe5');tactical.move('d6');
assert(!moveInsight(tactical.history({verbose:true}).at(-1),italian,'w').relation.includes('공격받던 말을 옮기'));
assert(moveInsight(tactical.history({verbose:true}).at(-1),italian,'w').relation.includes('상대 말을 압박'));
const trade=new Chess();for(const san of ['e4','e5','Nf3','Nc6','d4','exd4'])trade.move(san);
assert.equal(moveInsight(trade.history({verbose:true}).at(-1),italian,'w').kind,'review');
assert(responseAdvice(trade,italian,'w').status.includes('표적이 남으면 유지'));
assert.equal(moveInsight(castle.game().history({verbose:true}).at(-1),italian,'w').kind,'keep');
const fool=new Chess();for(const san of ['f3','e5','g4','Qh4#'])fool.move(san);
assert.equal(moveInsight(fool.history({verbose:true}).at(-1),italian,'w').kind,'finish');
assert.equal(responseAdvice(fool,italian,'w').status,'수순 종료');
const blackMove=trade.history({verbose:true}).at(-1);assert(moveInsight(blackMove,italian,'w').title.startsWith('3수 흑'));
assert(explainCandidate(ep.start,'exd6',italian,'w').text.includes('d5의 폰'));
assert(explainCandidate('7k/P7/8/8/8/8/8/K7 w - - 0 1','a8=Q+',italian,'w').text.includes('승진'));
console.log(JSON.stringify({moveIntentChecks:explained,replyChecks:true}));
fs.mkdirSync('outputs',{recursive:true});fs.writeFileSync('outputs/learning-validation.json',JSON.stringify({kept:guides.length,excluded:removed.length,uciAndPolicyChecks:true,researchNavigationAndDecisionChecks:true,moveIntentChecks:explained,replyChecks:true,failures:[]},null,2));
console.log(JSON.stringify({kept:guides.length,excluded:removed.length,uciAndPolicyChecks:true,researchNavigationAndDecisionChecks:true,moveIntentChecks:explained,replyChecks:true,failures:[]},null,2));
await import('./continuity-checks.mjs');
