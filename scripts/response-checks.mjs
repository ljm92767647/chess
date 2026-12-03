import assert from 'node:assert/strict';
import {Chess} from '../dist/chess.js';
import {guides} from '../dist/catalog.js';
import {branchesAt,repertoire} from '../dist/study-lines.js';
import {treeTransitions} from '../dist/tree-transitions.js';
import {deviationChoices,responseCandidates} from '../dist/response-candidates.js';
import {responseLines} from '../dist/response-lines.js';
import {treeForSide} from '../dist/tree-view.js';
import {canSwitchSide} from '../dist/playing-side.js';
import {guideLinks,followUpLinks} from '../dist/guide-links.js';

const getGuide = id => guides.find(guide => guide.id === id);
const board = notation => {
  const game = new Chess();
  notation.split(' ').filter(Boolean).forEach(san => game.move(san));
  return game;
};
const vienna = getGuide('vienna');
const viennaLines = repertoire(vienna,'w');
const [basic] = viennaLines;
const gambit = viennaLines.find(entry => entry.line.slice(4,6).join(' ') === 'f4 d5');
assert.equal(treeTransitions(board(''),vienna,basic,'w','e4').length,0);
assert(treeTransitions(board('e4'),vienna,basic,'w','e5').some(choice => choice.move === 'e6' && choice.guide.id === 'french'));
assert(!treeTransitions(board('e4'),vienna,basic,'w','e5').some(choice => choice.move === 'e5'));
assert(branchesAt(viennaLines,basic,4,'w').some(choice => choice.line[4] === 'f4'));
assert(branchesAt(viennaLines,gambit,4,'w').some(choice => choice.line[4] === 'Bc4'));
assert(branchesAt(viennaLines,gambit,5,'w').some(choice => choice.kind === 'opponent' && choice.line[5] === 'exf4'));
assert.equal(deviationChoices(board('e4 e5'),vienna,basic,viennaLines,'w',basic.line).length,0);

for(const [id,side,notation,kind,firstMove] of [
  ['vienna','w','e4 e6','transition','d4'],
  ['caro','b','d4','transition','d5'],
  ['vienna','w','e4 e5 Nc3 Nf6 f4 exf4','structure','e5'],
]){
  const guide = getGuide(id);
  const entries = repertoire(guide,side);
  const current = kind === 'structure' ? gambit : entries[0];
  const game = board(notation);
  const routes = deviationChoices(game,guide,current,entries,side,current.line);
  const branch = responseCandidates(game.fen(),routes)[0];
  assert.equal(branch.kind,kind);
  assert.equal(branch.san,firstMove);
  for(const san of branch.pv) game.move(san);
  const fen = board(notation).fen();
  const legal = new Chess(fen).moves().slice(0,3).map(san => ({san,pv:[san]}));
  const shared = {...legal[1],objectiveCheck:{status:'prepare',reason:'같은 목표 준비'}};
  const result = {planCandidates:[legal[0],shared], candidates:[shared,legal[2]]};
  assert.deepEqual(responseCandidates(fen,routes,result).slice(0,3).map(choice => choice.kind),[kind,'plan','engine']);
  const calculated = responseCandidates(fen,[],result);
  assert.deepEqual(calculated.map(choice => choice.kind),['plan','engine','plan']);
  assert.deepEqual(calculated.map(choice => choice.san),[legal[0].san,legal[2].san,legal[1].san]);
  assert.deepEqual(calculated[2].objectiveCheck,shared.objectiveCheck);
  assert.deepEqual(responseCandidates(fen,[],{planCandidates:[shared],candidates:[shared]}).map(choice => choice.kind),['plan']);
  assert.equal(responseCandidates(fen,[],{candidates:legal})[0].kind,'engine');
}
console.log('Response priorities, exact transition positions, both colors and branch reselection passed.');

const position = notation => board(notation).fen().split(' ').slice(0,4).join(' ');
for (const [key,from,reply,original] of [
  ['vienna','vienna','Bc4'], ['berlin','ruy','d4','베를린 · d3'],
  ['caroExchange','caro','d5'], ['caroD3','caro-exchange','Bg4','카로칸 · Nf3부터'],
  ['london','kings-indian','d5'], ['english','caro','c5'], ['reti','caro','d5'],
  ['retiQgd','reti','Nf6'], ['retiSlav','reti','Nf6'],
]){
  const route=responseLines[key];
  const g=getGuide(from);
  const entries=repertoire(g,route.side);
  const active=original?entries.find(entry=>entry.label.startsWith(original)):entries[0];
  const c=board(route.line.split(' ').slice(0,route.ply).join(' '));
  const [candidate]=responseCandidates(c.fen(),deviationChoices(c,g,active,entries,route.side,active.line));
  assert.equal(candidate.destination.entry.label,route.label);
  assert.equal(candidate.san,reply);
  assert.equal(position(candidate.destination.prefix.join(' ')),position(route.line.split(' ').slice(0,route.ply).join(' ')));
}
for(const [key,baseline] of [
  ['vienna',getGuide('vienna').line],
  ['caroExchange','e4 c6 d4 d5 exd5 cxd5 Bd3 Nc6 c3 Nf6 Nf3 Bg4'],
  ['retiQgd',getGuide('qgd').line], ['retiSlav',getGuide('slav').line],
]) assert.equal(position(responseLines[key].line),position(baseline),key);
for(const id of ['london','english','reti']){
  const guide=getGuide(id);
  assert(canSwitchSide(guide));
  assert.notDeepEqual(repertoire(guide,'w')[0].line,repertoire(guide,'b')[0].line);
}
for(const side of ['w','b']){
  const labelsFor=id=>new Set(repertoire(getGuide(id),side).map(entry=>entry.label));
  for(const id of ['caro','caro-exchange']){
    assert(labelsFor(id).has(responseLines.caroExchange.label));
    assert(labelsFor(id).has(responseLines.caroD3.label));
  }
  assert(labelsFor('reti').has(responseLines.reti.label));
  assert(labelsFor('reti').has(responseLines.retiQgd.label));
  assert(labelsFor('reti').has(responseLines.retiSlav.label));
}
for(const side of ['w','b']){
  const labels=new Set();
  const visit=branch=>{branch.links.forEach(link=>labels.add(link.name));branch.children.forEach(visit);};
  visit(treeForSide(side));
  for(const route of Object.values(responseLines).filter(r=>r.side===side))assert(labels.has(route.label));
}
console.log('Six response gaps, their exact transpositions, both interactive trees and new side repertoires passed.');

assert.equal(guideLinks.length,8);
for(const link of guideLinks){
  const source = getGuide(link.from);
  const entries = repertoire(source,link.side);
  const start = board(link.moves.slice(0,link.trigger-1).join(' '));
  const expected = entries[0].line[link.trigger-1];
  assert(treeTransitions(start,source,entries[0],link.side,expected).some(choice=>choice.follow&&choice.guide.id===link.guide.id));
  const actual = board(link.moves.slice(0,link.trigger).join(' '));
  const [candidate] = responseCandidates(actual.fen(),deviationChoices(actual,source,entries[0],entries,link.side,entries[0].line));
  assert.equal(candidate.kind,'guide-link');
  assert.equal(candidate.san,link.moves[link.trigger]);
  for(const san of candidate.pv){
    const options=followUpLinks(actual.fen(),source.id,link.side);
    assert(!options.some(option=>option.follow.length===0));
    actual.move(san);
  }
  const [joined]=followUpLinks(actual.fen(),source.id,link.side).filter(option=>option.follow.length===0);
  assert.equal(joined.guide.id,link.guide.id);
  assert.equal(position(actual.history().join(' ')),position(joined.entry.line.slice(0,joined.ply).join(' ')));
}
const changedMind=board('c4 c6 d4 Nf6');
assert.equal(followUpLinks(changedMind.fen(),'english','w').length,0);
console.log('Eight links reach exact existing guide positions only after the required moves.');
