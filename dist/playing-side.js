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
const ownRepertoires = new Set(['english','london','reti']);

const familyRepertoire = [
  { w:'italian', b:'open-game' },
  { w:'ruy', b:'marshall' },
  { w:'queens-gambit', b:'qgd' },
  { w:'french-advance', b:'french' },
  { w:'caro-advance', b:'caro' },
  { w:'alapin', b:'sicilian' },
];

export function repertoireId(guide, side) {
  if (defaultSide(guide) === side || ownRepertoires.has(guide.id) || !canSwitchSide(guide)) return guide.id;
  const index = twoSidedFamilies.findIndex(family => family.includes(guide.id));
  return familyRepertoire[index][side];
}

export function defaultSide(guide) {
  return guide.category.startsWith('흑') ? 'b' : 'w';
}

export function canSwitchSide(guide) {
  return bothSides.has(guide.id)||ownRepertoires.has(guide.id);
}

export function sideName(side) {
  return side === 'b' ? '흑' : '백';
}

export function sideTitle(guide) {
  return canSwitchSide(guide) ? '백·흑' : sideName(defaultSide(guide));
}
