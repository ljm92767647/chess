import assert from 'node:assert/strict';
import {Chess} from '../dist/chess.js';
import {guides} from '../dist/catalog.js';
import {branchesAt,repertoire} from '../dist/study-lines.js';
import {treeTransitions} from '../dist/tree-transitions.js';
import {deviationChoices,responseCandidates} from '../dist/response-candidates.js';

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
  const result = {planCandidates:[legal[0],legal[1]], candidates:[legal[1],legal[2]]};
  assert.deepEqual(responseCandidates(fen,routes,result).slice(0,3).map(choice => choice.kind),[kind,'plan','engine']);
  assert.deepEqual(responseCandidates(fen,routes,result).slice(3,5).map(choice => choice.kind),['plan','engine']);
  assert.deepEqual(responseCandidates(fen,[],result).map(choice => choice.kind),['plan','engine','plan','engine']);
  assert.equal(responseCandidates(fen,[],{candidates:legal})[0].kind,'engine');
}
console.log('Response priorities, exact transition positions, both colors and branch reselection passed.');
