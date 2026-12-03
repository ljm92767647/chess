import assert from 'node:assert/strict';
import {Chess} from '../dist/chess.js';
import {guides} from '../dist/catalog.js';
import {lessons} from '../dist/lessons.js';
import {repertoire} from '../dist/study-lines.js';
import {planObjective} from '../dist/plan-objectives.js';
import {planContext,rankContinuations,planSearchMoves,SEARCH_MODES} from '../dist/continuity.js';
import {profile} from '../dist/purposes.js';

const replay=notation=>{
 const board=new Chess();
 notation.split(' ').filter(Boolean).forEach(move=>board.move(move));
 return board;
};
const context=(study,side)=>{
 const plan=study.plans[side==='w'?0:1];
 return planContext(study.line,side,planObjective(side,plan,study.line),{goal:plan[6]},study.label);
};
const advance=lessons.french.cases.find(study=>study.label.startsWith('어드밴스'));
const exchange=lessons.french.cases.find(study=>study.label.startsWith('익스체인지'));
const ctx=context(advance,'b');
const advanced=replay('e4 e6 d4 d5 e5');
const exchanged=replay('e4 e6 d4 d5 e5 c5 dxc5 Bxc5 Nf3 Nc6 Be2 f6 exf6 Nxf6 O-O O-O Nc3');
const candidate=(line,score=10)=>({san:line[0],pv:line,score,scoreKind:'cp',depth:14});
const rank=(board,candidates,active=ctx,extra={})=>rankContinuations({fen:board.fen(),depth:14,candidates,...extra},active);

const direct=candidate(['c5','c3']);
const delayed=candidate(['Bd7','Nf3','c5','c3']);
const neutral=candidate(['Bd7','Nf3']);
assert.equal(rank(advanced,[direct]).continuation.status,'maintain');
assert.equal(rank(advanced,[delayed]).continuation.status,'prepare');
assert.equal(rank(advanced,[neutral]).continuation.status,'pending');
assert.equal(rank(advanced,[candidate(['c5'])]).continuation.status,'pending');
assert.equal(rank(advanced,[direct],ctx,{depth:5}).continuation.status,'pending');
assert.equal(rank(advanced,[neutral,candidate(['c5','c3'],-60)]).planCandidates.length,0);
assert.equal(rank(advanced,[candidate(['c5','c3'],-250)]).continuation.status,'pending');
assert.equal(rank(advanced,[direct],context(exchange,'b')).continuation.status,'pending');
assert.equal(rank(exchanged,[candidate(['Bd7','Bg5'])]).continuation.status,'new');
assert.equal(rank(exchanged,[candidate(['Bd7','Bg5'])],ctx,{comparisonIncomplete:true}).continuation.status,'pending');
assert.equal(rank(replay('e4 e6 d4 d5'),[candidate(['e5','c5'])]).continuation.status,'pending');
assert.equal(rank(advanced,[direct],{...ctx,objective:null}).continuation.status,'pending');
assert(planSearchMoves(advanced.fen(),ctx,'Bd7').includes('c5'));
assert(planSearchMoves(advanced.fen(),ctx,'Bd7').includes('Bd7'));
assert(SEARCH_MODES.deep.mainMs>SEARCH_MODES.fast.mainMs);
assert(SEARCH_MODES.deep.planMs>SEARCH_MODES.fast.planMs);

const vienna=lessons.vienna.cases.find(study=>study.label.includes('exf4'));
const accepted=replay('e4 e5 Nc3 Nf6 f4 exf4');
const gambit=context(vienna,'w');
const tempos=rank(accepted,[candidate(['e5','Ng8','Nf3','d6'])],gambit);
assert.equal(tempos.continuation.status,'maintain');
assert.match(tempos.continuation.reason,/나이트.*Ng8/);
assert.equal(rank(accepted,[candidate(['e5'])],gambit).continuation.status,'pending');
assert.equal(rank(accepted,[candidate(['Bc4','c6'])],gambit).continuation.status,'maintain');
assert(planSearchMoves(accepted.fen(),gambit,'').includes('e5'));

const quiet=context(lessons.vienna.cases[0],'w');
const developing=replay('e4 e5 Nc3 Nf6 Bc4 Nc6 d3 Bc5');
assert.equal(rank(developing,[candidate(['Nf3','h6'])],quiet).continuation.status,'maintain');
assert.match(rank(developing,[candidate(['Nf3','h6'])],quiet).continuation.reason,/e5 폰/);
assert.equal(rank(developing,[candidate(['a3','h6'])],quiet).continuation.status,'pending');

const withProfile=(id,study,side)=>{
 const guide=guides.find(guide=>guide.id===id);
 return {...context(study,side),profile:{id,...profile(guide)}};
};
const dragon=lessons['sicilian-dragon'].cases[1];
const yugoslav=replay('e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be3 Bg7 f3 O-O Qd2 Nc6');
const dragonCtx=withProfile('sicilian-dragon',dragon,'w');
assert(planSearchMoves(yugoslav.fen(),dragonCtx,'O-O-O').includes('g4'));
assert.equal(rank(yugoslav,[candidate(['g4','h5','gxh5','Nxh5','O-O-O','Qa5'])],dragonCtx).continuation.status,'maintain');
assert.equal(rank(yugoslav,[candidate(['g4'])],dragonCtx).continuation.status,'pending');
assert.notEqual(context(lessons['sicilian-dragon'].cases[2],'w').objective.kind,'wing-attack');
assert.equal(rank(yugoslav,[candidate(['Bc4','Bd7','h4','Rc8'])],dragonCtx).continuation.status,'prepare');

const london=lessons.london.cases[0];
const bishopThreat=replay('d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2 Bd6');
const londonCtx=withProfile('london',london,'w');
const londonResult=rank(bishopThreat,[candidate(['Bg3','Be7','e4','dxe4','Nxe4','O-O'])],londonCtx);
assert.equal(londonResult.continuation.status,'prepare');
assert.match(londonResult.continuation.reason,/Bg3.*e4/);
const ePawnGone=rank(bishopThreat,[candidate(['Bg3','cxd4','exd4','O-O','Bd3','Nh5'])],londonCtx);
assert.equal(ePawnGone.candidates[0].objectiveCheck.status,'new');
assert.equal(ePawnGone.planCandidates.length,0);
const londonBlocked=rank(bishopThreat,[candidate(['g3','Ne4','Bg2','O-O','Bxd6','Qxd6','Nxe4','dxe4'])],londonCtx);
assert.equal(londonBlocked.continuation.status,'pending');
assert.equal(londonBlocked.planCandidates.length,0);
assert.match(londonBlocked.continuation.reason,/기물이 e4를 막고/);
const londonReady=rank(bishopThreat,[candidate(['g3','O-O','Bxd6','Qxd6','Bg2','b6','O-O','Ba6'])],londonCtx);
assert.equal(londonReady.continuation.status,'prepare');
assert.match(londonReady.continuation.reason,/지원받는 e4/);
assert.equal(rank(replay('d4 d5 Nf3 Nf6 Bf4 e6 e3 c5 c3 Nc6 Nbd2 Bd6 Bg3 Be7'),
 [candidate(['e4','dxe4','Nxe4','O-O'])],londonCtx).continuation.status,'maintain');
assert.equal(rank(bishopThreat,[candidate(['g3'])],londonCtx).continuation.status,'pending');
assert.equal(rank(bishopThreat,[candidate(['Bg3','cxd4','exd4','O-O','Bd3','Nh5'])],
 londonCtx,{comparisonIncomplete:true}).continuation.status,'pending');

const italian=lessons.italian.cases[0];
const italianCtx={...withProfile('italian',italian,'w'),objective:{kind:'file',file:'a'}};
const openGame=replay('e4 e5 Nf3 Nc6 Bc4 Bc5 c3 Nf6');
const alternate=candidate(['Bd3','d6']);
assert.equal(rank(openGame,[alternate],{...italianCtx,profile:null}).continuation.status,'pending');
assert.equal(rank(openGame,[alternate],italianCtx).continuation.status,'pending');
assert.match(rank(openGame,[alternate],italianCtx).continuation.reason,/목적과 방향은 이어지지만.*핵심 목표/);
const needsImbalance={...italianCtx,profile:{...italianCtx.profile,paths:[...italianCtx.profile.paths,'imbalance']}};
assert.equal(rank(openGame,[alternate],needsImbalance).continuation.status,'pending');
assert(!rank(openGame,[candidate(['a3','d6']),{...alternate,score:-60}],italianCtx).planCandidates.some(move=>move.san==='Bd3'));

for(const guide of guides){
 for(const side of ['w','b']){
  for(const {studyCase,label} of repertoire(guide,side)){
   const selected=context(studyCase,side);
   assert(selected.objective?.label,guide.id+' '+side+' '+label);
  }
 }
}
console.log('Variant objectives, tactical score gate, all four verdicts and weak evidence verified.');
