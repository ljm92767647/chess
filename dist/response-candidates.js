import {Chess} from './chess.js';
import {treeTransitions} from './tree-transitions.js?v=20261203-links';
import {repertoire} from './study-lines.js?v=20261202-sync';
import {activeGuideLinks} from './guide-links.js?v=20261203-links';

const positionKey = fen => fen.split(' ').slice(0,4).join(' ');

export function deviationChoices(position, active, current, entries, side, knownLine) {
  const links=position.turn()===side?activeGuideLinks(position,active.id,side,knownLine).filter(route=>route.follow.length):[];
  const opponent = position.history({verbose:true}).at(-1);
  if (!opponent || opponent.color === side) return links;
  const before = new Chess(opponent.before);
  const beforeKey = positionKey(opponent.before);
  const afterKey = positionKey(opponent.after);
  const ply = position.history().length;
  const prefix = position.history().slice(0,-1);
  let expected;
  if (prefix.every((move,index) => move === knownLine[index])) expected = knownLine[ply-1];
  if (opponent.san === expected) return links;

  const switched = treeTransitions(before,active,current,side,expected)
    .filter(choice => !choice.follow && choice.move === opponent.san)
    .map(choice => ({...choice, entry:repertoire(choice.guide,side)[choice.index], prefix:[...prefix,opponent.san], kind:'transition'}));
  const alternatives = entries.flatMap((entry,index) => {
    if (entry === current || entry.line.length <= ply) return [];
    const board = new Chess();
    for (const [i,san] of entry.line.entries()) {
      const from = positionKey(board.fen());
      board.move(san);
      if (from === beforeKey && positionKey(board.fen()) === afterKey) {
        return [{entry,index,ply:i+1,prefix:position.history(),kind:'structure'}];
      }
    }
    return [];
  });
  const transitionLines = new Set(switched.map(choice => choice.entry.line.slice(choice.ply).join(' ')));
  return [...links,...switched,...alternatives.filter(choice => !transitionLines.has(choice.entry.line.slice(choice.ply).join(' ')))];
}

export function responseCandidates(fen, entries, result) {
  const branches = entries.flatMap(choice => {
    const next = new Chess(fen);
    const pv = choice.follow??choice.entry.line.slice(choice.ply,choice.ply+8);
    if (!pv.length) return [];
    for (const move of pv) {
      if (!next.moves().includes(move)) return [];
      next.move(move);
    }
    return [{san:pv[0],pv,kind:choice.kind,destination:choice}];
  });
  const plans = (result?.planCandidates ?? []).map(candidate => ({...candidate,kind:'plan'}));
  const planMoves = new Set(plans.map(candidate => candidate.san));
  const engines = (result?.candidates ?? []).slice(0,5)
    .filter(candidate => !planMoves.has(candidate.san))
    .map(candidate => ({...candidate,kind:'engine'}));
  return [branches[0],plans[0],engines[0],...plans.slice(1),...engines.slice(1),...branches.slice(1)].filter(Boolean);
}
