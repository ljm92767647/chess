import {Chess} from './chess.js';
import {guides} from './catalog.js?v=20261202-branches';
import {treeEntries} from './tree-entries.js';
import {repertoire} from './study-lines.js?v=20261202-sync';
import {responseLines} from './response-lines.js';
import {followUpLinks} from './guide-links.js?v=20261203-links';

const guidesById = new Map(guides.map(guide => [guide.id,guide]));
const key = game => game.fen().split(' ').slice(0,4).join(' ');
const treeByPosition = new Map();
const namedPositions = new Map();
const responsePositions = new Map();
function addRoute(before, route) {
  const routes = treeByPosition.get(before) ?? [];
  routes.push(route);
  treeByPosition.set(before,routes);
}
for (const [name,route] of Object.entries(responseLines)) {
  const board=new Chess();
  const moves=route.line.split(' ');
  const checkpoints=name==='retiSlav'?[3,route.ply]:[route.ply];
  for(const ply of checkpoints){
    board.reset();
    moves.slice(0,ply).forEach(move=>board.move(move));
    const after=key(board);
    const item={id:route.id,side:route.side,move:moves[ply-1],after,preparation:moves[ply],label:route.label};
    responsePositions.set(after,[...(responsePositions.get(after)??[]),item]);
  }
}
for (const {id,line} of treeEntries) {
  const moves = line.split(' ');
  const board = new Chess();
  for (const move of moves.slice(0,-2)) board.move(move);
  if (moves.length > 1) {
    const before = key(board);
    const move = moves.at(-2);
    board.move(move);
    addRoute(before,{id,move,after:key(board),preparation:moves.at(-1)});
  }
  const last = moves.pop();
  const before = key(board);
  board.move(last);
  addRoute(before,{id,move:last,after:key(board)});
  const ids = namedPositions.get(key(board)) ?? [];
  ids.push(id);
  namedPositions.set(key(board),ids);
}

for (const [id,plies] of [['pirc',[8,10]], ['qgd',[6,11]]]) {
  const board = new Chess();
  for (const [index,move] of guidesById.get(id).line.split(' ').entries()) {
    board.move(move);
    if (plies.includes(index+1)) namedPositions.set(key(board), [...(namedPositions.get(key(board)) ?? []),id]);
  }
}

function entryAtPosition(guide, side, position, preparation, label) {
  for (const [index,entry] of repertoire(guide,side).entries()) {
    if(label&&entry.label!==label)continue;
    const board = new Chess();
    for (const [ply,move] of entry.line.entries()) {
      board.move(move);
      if (key(board) === position && (!preparation || entry.line[ply+1] === preparation)) return {index,ply:ply+1};
    }
  }
  return null;
}

export function treeTransitions(game, active, current, side, expectedMove) {
  if (game.turn() === side) return [];
  const startingRoutes = [];
  const responseRoutes = [];
  const guideLinks = [];
  const routes = [...(treeByPosition.get(key(game)) ?? [])];
  for (const move of game.moves({verbose:true})) {
    const after = move.after.split(' ').slice(0,4).join(' ');
    if(move.san!==expectedMove){
      for(const link of followUpLinks(move.after,active.id,side))guideLinks.push({...link,move:move.san});
    }
    for(const route of responsePositions.get(after)??[]){
      if(route.side===side) responseRoutes.push({...route,move:move.san});
    }
    for (const id of namedPositions.get(after) ?? []) routes.push({id,move:move.san,after});
    if (side === 'b' && game.moveNumber() === 1 && game.turn() === 'w') {
      const choices = move.san === 'e4' ? ['open-game','caro','french','sicilian','scandinavian','pirc','modern']
        : move.san === 'd4' ? ['qgd','nimzo','kings-indian','dutch'] : [];
      for (const id of choices) startingRoutes.push({id,move:move.san,after,preparation:guidesById.get(id).line.split(' ')[1]});
    }
  }
  const seen = new Set();
  return [...guideLinks,...[...responseRoutes,...startingRoutes,...routes].flatMap(route => {
    if (route.move === expectedMove || route.id === active.id || route.id === current.guide.id) return [];
    const name = route.id+' '+route.move;
    if (seen.has(name)) return [];
    const guide = guidesById.get(route.id);
    const destination = entryAtPosition(guide,side,route.after,route.preparation,route.label);
    if (!destination) return [];
    seen.add(name);
    return [{guide,move:route.move,preparation:route.preparation,label:route.label,...destination}];
  }).filter(route=>!guideLinks.some(link=>link.move===route.move&&link.guide.id===route.guide.id))];
}
