// These families have representative lines for both colors in the library.
const twoSidedFamilies = [
  ['italian', 'open-game', 'evans', 'fried-liver'],
  ['ruy', 'marshall'],
  ['queens-gambit', 'qgd', 'qga', 'slav', 'tarrasch'],
  ['french', 'french-exchange', 'french-advance', 'french-tarrasch', 'french-knight'],
  ['caro', 'caro-exchange', 'caro-advance', 'caro-two-knights'],
  ['sicilian', 'alapin', 'smith-morra', 'rossolimo', 'moscow', 'grand-prix', 'closed-sicilian',
   'sicilian-taimanov', 'sicilian-kan', 'sicilian-four', 'sicilian-najdorf', 'sicilian-dragon',
   'sicilian-accelerated', 'sicilian-bowdler', 'sicilian-mcdonnell'],
];
const bothSides = new Set(twoSidedFamilies.flat());

export function defaultSide(guide) {
  return guide.category.startsWith('흑') ? 'b' : 'w';
}

export function canSwitchSide(guide) {
  return bothSides.has(guide.id);
}

export function sideName(side) {
  return side === 'b' ? '흑' : '백';
}

export function sideTitle(guide) {
  return canSwitchSide(guide) ? '백·흑' : sideName(defaultSide(guide));
}
