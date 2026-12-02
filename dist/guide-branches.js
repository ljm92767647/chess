import { Chess } from './chess.js';
import { guides, standaloneGuides } from './catalog.js?v=20261202-branches';

// Start matching only once the move that distinguishes the variation is played.
const entryPly = {
  french: 5, 'french-advance': 5, 'french-exchange': 5, 'french-tarrasch': 5,
  caro: 5, 'caro-advance': 5, 'caro-exchange': 5,
  alapin: 3, 'smith-morra': 5, rossolimo: 5, moscow: 5,
  'grand-prix': 5, 'closed-sicilian': 5,
  'sicilian-najdorf': 10, 'sicilian-dragon': 10, 'sicilian-accelerated': 8,
  'sicilian-taimanov': 10, 'sicilian-kan': 8, 'sicilian-four': 10,
};
const positionKey = game => game.fen().split(' ').slice(0, 4).join(' ');
const branchesByPosition = new Map();
const entries = [...Object.entries(entryPly), ['sicilian', 2]];
for (const [id, start] of entries) {
  const guide = guides.find(item => item.id === id);
  const game = new Chess();
  for (const [index, san] of guide.line.split(' ').entries()) {
    game.move(san);
    const ply = index + 1;
    const familyEntrance = ply === 2 && ['french', 'caro', 'sicilian'].includes(id);
    if (!familyEntrance && (ply < start || id === 'sicilian')) continue;
    const key = positionKey(game);
    const branches = branchesByPosition.get(key) ?? [];
    branches.push({ guide, ply });
    branchesByPosition.set(key, branches);
  }
}

export function guideBranch(game, active) {
  if (standaloneGuides.has(active.id)) return undefined;
  const matches = branchesByPosition.get(positionKey(game)) ?? [];
  if (matches.some(({ guide }) => guide.id === active.id)) return undefined;
  if (matches[0]?.ply === 2 && active.line.startsWith(matches[0].guide.line.split(' ').slice(0, 2).join(' ') + ' ')) return undefined;
  return matches[0];
}
