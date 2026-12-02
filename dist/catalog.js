import {guides as allGuides} from './guides.js';

// The sources have different scales. This is an explicit catalogue cutoff,
// not a conversion of their ratings or an objective strength score.
export const standaloneGuides = new Set(['petrov', 'philidor', 'slav', 'qga']);
export const ratingPolicy='기본 선정 기준은 체스프릭 S/A/B 또는 히카루·고담 Legendary/Unbreakable/Legit입니다. 페트로프·필리도어·슬라브·퀸즈 갬빗 수락은 자주 만나는 분기를 공부하기 위한 별도 가이드입니다.';
export function isIncluded(g){return standaloneGuides.has(g.id)||['S','A','B'].includes(g.cf)||['Legendary','Unbreakable','Legit'].includes(g.hk);}
export const guides=allGuides.filter(isIncluded);
export const removed=allGuides.filter(g=>!isIncluded(g));
