import assert from 'node:assert/strict';
import {Chess} from '../dist/chess.js';
import {lessons} from '../dist/lessons.js';
import {planContext,rankContinuations,planSearchMoves,SEARCH_MODES} from '../dist/continuity.js';
const c=new Chess();for(const san of ['e4','e5','Nf3','Nc6','Bc4','h6'])c.move(san);
const ctx=planContext(lessons.italian.cases[0].line,'w',6,'d4 준비','d4를 기물로 준비');
const candidate=(pv,score)=>{const b=new Chess(c.fen());for(const san of pv)b.move(san);return {san:pv[0],pv,score,scoreKind:'cp',depth:14};};
const engine=candidate(['a3','Nf6','d3','d6'],80),plan=candidate(['c3','Nf6','d3','d6','O-O','Be7'],60),castle=candidate(['O-O','Nf6','d3','d6','c3','Be7'],55);
const rank=(candidates,extra={})=>rankContinuations({fen:c.fen(),depth:14,candidates,...extra},ctx);
const normal=rank([engine,plan,castle]);assert.equal(normal.candidates[0].san,'a3');assert.equal(normal.candidates[0].role,'engine');assert.equal(normal.candidates[1].san,'c3');assert.equal(normal.continuation.status,'maintain');
const prep=rank([castle]);assert.equal(prep.continuation.status,'prepare');assert.equal(prep.candidates[1].san,'O-O');
const forced=candidate(['Ke2','Nf6'],80),newPlan=rank([forced,{...plan,score:-80}]);assert.equal(newPlan.continuation.status,'new');assert.equal(newPlan.candidates[0].san,newPlan.candidates[1].san);
assert.equal(rank([engine,plan],{depth:5}).continuation.status,'pending');assert.equal(rank([engine,plan],{comparisonIncomplete:true}).continuation.status,'pending');
const opponent=rankContinuations({fen:c.fen(),depth:14,candidates:[engine,plan]}, {...ctx,side:'b'});assert.equal(opponent.continuation.status,'opponent');assert.equal(opponent.candidates[0].san,opponent.candidates[1].san);
const proposals=planSearchMoves(c.fen(),ctx,'c3');assert(proposals.includes('c3'));assert(proposals.includes('O-O'));assert(SEARCH_MODES.deep.mainMs>SEARCH_MODES.fast.mainMs);assert(SEARCH_MODES.deep.planMs>SEARCH_MODES.fast.planMs);
for(const result of [normal,prep,newPlan,opponent])for(const x of result.candidates){const b=new Chess(c.fen());for(const san of x.pv)b.move(san);}
console.log(JSON.stringify({continuityChecks:'passed',proposals,engine:normal.candidates[0].san,plan:normal.candidates[1].san,prepare:prep.continuation.status,fallback:newPlan.continuation.status}));
// Black's response search must remain tied to Black after White's move.
for(const [id,reply,pv] of [['caro','c6',['c6','d4','d5']],['french','e6',['e6','d4','d5']],['sicilian','c5',['c5','Nf3','d6']]]){
 const board=new Chess();board.move('e4');const lesson=lessons[id].cases[0];const black=planContext(lesson.line,'b',1,lesson.plans[1][6],lesson.plans[1][2]);
 const probe=new Chess(board.fen());for(const move of pv)probe.move(move);
 const result=rankContinuations({fen:board.fen(),depth:14,candidates:[{san:reply,pv,score:20,scoreKind:'cp',depth:14}]},black);
 assert.notEqual(result.continuation.status,'opponent',id+' must search Black response');assert.equal(result.continuation.goal,lesson.plans[1][6]);assert(planSearchMoves(board.fen(),black,reply).includes(reply));
}
console.log('Black response perspective checks passed for Caro-Kann, French, Sicilian.');
