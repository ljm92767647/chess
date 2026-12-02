import {guides as allGuides} from './guides.js?v=20261202-four-guides';

// The sources have different scales. This is an explicit catalogue cutoff,
// not a conversion of their ratings or an objective strength score.
export const standaloneGuides = new Set([
  'petrov', 'philidor', 'slav', 'qga', 'english',
  'sicilian-bowdler', 'caro-two-knights', 'french-knight', 'sicilian-mcdonnell',
]);
export const ratingPolicy='기본 선정 기준은 체스프릭 S/A/B 또는 히카루·고담 Legendary/Unbreakable/Legit입니다. 실전에서 만나는 분기를 익히기 위해 별도로 추가한 가이드도 있습니다.';
export function isIncluded(g){return standaloneGuides.has(g.id)||['S','A','B'].includes(g.cf)||['Legendary','Unbreakable','Legit'].includes(g.hk);}
export const guides=allGuides.filter(isIncluded);
export const removed=allGuides.filter(g=>!isIncluded(g));
