import {guides} from './catalog.js?v=20261202-branches';
import {moves} from './lessons.js?v=20261202-branches';
import {strategyCases} from './learning.js?v=20261202-sync';
import {canSwitchSide,defaultSide,repertoireId} from './playing-side.js?v=20261202-branches';
import {responseLines} from './response-lines.js';

const byId = new Map(guides.map(guide => [guide.id, guide]));

export function sharedPly(first, second) {
  let cursor = 0;
  while (cursor < first.length && first[cursor] === second[cursor]) cursor++;
  return cursor;
}

function studyOptions(guide) {
  return strategyCases(guide).map((studyCase,index) => ({
    guide, studyCase, line:moves(studyCase.line),
    label:index === 0 ? guide.name+' 기본 수순' : studyCase.label,
    reference:studyCase.label.includes('활동 교과서'),
    middleGame:/같은 편 캐슬링|반대편 캐슬링|d5로 닫힌 중앙|교환형 · 열린 중앙/.test(studyCase.label),
  }));
}

export function repertoire(guide, side) {
  const owner = byId.get(repertoireId(guide,side));
  const primary = studyOptions(owner);
  const defensive = [responseLines.english,responseLines.london,responseLines.reti].find(route=>route.id===guide.id);
  if(side==='b' && defensive){
    const index=primary.findIndex(entry=>entry.label===defensive.label);
    if(index>0) primary.unshift(primary.splice(index,1)[0]);
  }
  if (owner !== guide && primary[0].studyCase.line === guide.line) {
    const alternate = primary.find(entry => entry.studyCase.line !== guide.line && !entry.reference);
    if (alternate) primary.unshift(primary.splice(primary.indexOf(alternate),1)[0]);
  }
  const other = canSwitchSide(guide) ? byId.get(repertoireId(guide,defaultSide(guide)==='w'?'b':'w')) : guide;
  const entries = [];
  const seen = new Set();
  for (const source of new Set([owner,guide,other])) {
    for (const entry of source === owner ? primary : studyOptions(source)) {
      const key = entry.line.join(' ');
      if (!seen.has(key)) {
        seen.add(key);
        entries.push(entry);
      }
    }
  }
  const linked = ['caro','caro-exchange'].includes(guide.id) ? [responseLines.caroExchange,responseLines.caroD3]
    : guide.id==='reti' ? [responseLines.retiQgd,responseLines.retiSlav] : [];
  for(const route of linked){
    const entry=studyOptions(byId.get(route.id)).find(option=>option.label===route.label);
    const key=entry.line.join(' ');
    if(!seen.has(key)){
      seen.add(key);
      entries.push(entry);
    }
  }
  return entries;
}

export function branchesAt(entries, current, cursor, side) {
  const toMove = cursor % 2 === 0 ? 'w' : 'b';
  return entries.filter(entry => entry.line.length > cursor && sharedPly(current.line,entry.line) === cursor)
    .map(entry => ({...entry, kind:entry.reference || entry.middleGame || toMove === side ? 'mine' : 'opponent'}));
}
