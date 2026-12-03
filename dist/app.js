import {treeTransitions} from './tree-transitions.js?v=20261203-links';
import {activeGuideLinks,boardKey} from './guide-links.js?v=20261203-links';
import {renderTree} from './tree-view.js?v=20261203-links';
import {deviationChoices,responseCandidates} from './response-candidates.js?v=20261203-verdicts';
import {branchesAt,repertoire,sharedPly} from './study-lines.js?v=20261202-sync';
import {canSwitchSide,defaultSide,sideName,sideTitle} from './playing-side.js?v=20261202-branches';
import {openingRoadmap} from './roadmap.js?v=20261202-branches';
import {CONTINUATION_LABELS,planContext} from './continuity.js?v=20261203-verdicts';
import {planObjective} from './plan-objectives.js?v=20261203-core';
import {mountHome} from './home.js?v=20261203-controls';
import {assessedPlan,scoreText} from './plan-analysis.js?v=20261203-core';
import {choosePlan} from './plan-choice.js?v=20261202-vienna';
import {Chess} from './chess.js';
import {sources} from './guides.js?v=20261202-four-guides';
import {guides,removed,ratingPolicy} from './catalog.js?v=20261202-branches';
import {lessons,moveReason} from './lessons.js?v=20261202-branches';
import {mountPurpose,profile,purposes,directions} from './purposes.js?v=20261202-vienna';
import {mountLearning,strategyCompare,sourceNotes,roadmapHTML} from './learning.js?v=20261202-sync';
import {moveInsight,responseAdvice} from './intent.js?v=20261202-vienna';
import {ResearchLine} from './research.js';
import {checklist,transition,explainCandidate} from './coach.js?v=20261202-vienna';

const $=s=>document.querySelector(s),esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const read=(k,f)=>{try{return JSON.parse(localStorage.getItem(k))??f}catch{return f}};
let saved=read('atlas-saved',[]),done=read('atlas-completed',[]),active=null,game=new Chess(),line=[],step=0,mode='line',selected=null,last=null,timer=null,freeStartFen=null,freePrefix=[],researchSide='w',worker=null,request=0,analysisResult=null,previewBase=null,selectedCase=null,study=null;
let studyEntries=[], currentStudy=null;
const names={p:'폰',n:'나이트',b:'비숍',r:'룩',q:'퀸',k:'킹'};
const cats=[...new Set(guides.map(g=>g.category))];
let disposeHome=null;
function setMenu(open,restore=true){const s=$('#sidebar');s.classList.toggle('open',open);s.inert=!open;$('#menu').setAttribute('aria-expanded',String(open));$('#menu').setAttribute('aria-label',open?'메뉴 닫기':'메뉴 열기');$('#menu-backdrop').hidden=!open;document.body.classList.toggle('menu-open',open);$('#page').inert=open;if(open){s.setAttribute('role','dialog');s.setAttribute('aria-modal','true');$('#menu-close').focus();}else{s.removeAttribute('role');s.removeAttribute('aria-modal');if(restore)$('#menu').focus();}}

function toast(s){$('#toast').textContent=s;$('#toast').style.display='block';setTimeout(()=>$('#toast').style.display='none',2600);}
function persist(){try{localStorage.setItem('atlas-saved',JSON.stringify(saved));localStorage.setItem('atlas-completed',JSON.stringify(done));}catch{toast('학습 기록을 저장할 수 없습니다.');}}
function stop(){clearInterval(timer);timer=null;}
function cancelAnalysis(){request++;worker?.terminate();worker=null;analysisResult=null;}
if(read('atlas-dark',false))document.body.classList.add('dark');
$('#menu').onclick=()=>setMenu(!$('#sidebar').classList.contains('open'));
$('#menu-close').onclick=()=>setMenu(false);$('#menu-backdrop').onclick=()=>setMenu(false);
const studyGuide=$('#study-guide');
function openStudyGuide(){
 if(studyGuide.open)return;
 const mobile=matchMedia('(max-width:700px)').matches;
 studyGuide.querySelector('#study-guide-title').toggleAttribute('autofocus',mobile);
 studyGuide.querySelector('.study-guide-heading button').toggleAttribute('autofocus',!mobile);
 studyGuide.showModal();
 studyGuide.querySelector('.study-guide-content').scrollTop=0;
}
$('#study-guide-toggle').onclick=openStudyGuide;
$('#sidebar').addEventListener('click',e=>{if(e.target.closest('a'))setMenu(false,false);});
document.addEventListener('keydown',e=>{if(!$('#sidebar').classList.contains('open'))return;if(e.key==='Escape'){e.preventDefault();setMenu(false);}if(e.key==='Tab'){const items=[...$('#sidebar').querySelectorAll('a,button,input,summary')].filter(x=>!x.disabled&&x.getClientRects().length),first=items[0],last=items.at(-1);if(e.shiftKey&&document.activeElement===first){e.preventDefault();last.focus();}else if(!e.shiftKey&&document.activeElement===last){e.preventDefault();first.focus();}}});
function matches(g,q){return [g.name,g.en,g.category,g.line].join(' ').toLowerCase().includes(q.toLowerCase());}

const filterForm=$('#opening-filters');
filterForm.innerHTML=`<fieldset class="side-filter"><legend>진영</legend><div class="side-options">${[['all','전체'],['w','백'],['b','흑']].map(([id,label])=>`<label><input type="radio" name="side" value="${id}" ${id==='all'?'checked':''}><span>${label}</span></label>`).join('')}</div></fieldset><details class="explore-filters"><summary>목적 · 플레이 방향 <span id="filter-count"></span></summary>${[['focus','목적',purposes],['path','플레이 방향',directions]].map(([name,label,items])=>`<fieldset class="filter-group"><legend>${label}</legend><div class="filter-options">${items.map(([id,title])=>`<label><input type="checkbox" name="${name}" value="${id}"><span>${esc(title)}</span></label>`).join('')}</div></fieldset>`).join('')}<p class="filter-note">각 항목은 여러 개 선택할 수 있습니다.</p></details><button type="reset" class="filter-reset" hidden>필터 초기화</button>`;
function sidebar(){const data=new FormData(filterForm),side=data.get('side'),focus=data.getAll('focus'),paths=data.getAll('path'),gs=guides.filter(g=>{const p=profile(g);return matches(g,$('#search').value)&&(side==='all'||canSwitchSide(g)||p.side===side)&&(!focus.length||focus.some(id=>p.focus.includes(id)))&&(!paths.length||paths.some(id=>p.paths.includes(id)));});const count=focus.length+paths.length+(side==='all'?0:1);$('#filter-count').textContent=focus.length+paths.length?`(${focus.length+paths.length})`:'';filterForm.querySelector('.filter-reset').hidden=!count&&!$('#search').value;$('#guide-count').textContent=`${gs.length} / ${guides.length}`;
$('#side-list').innerHTML=cats.filter(c=>gs.some(g=>g.category===c)).map(c=>`<div class="group-title">${esc(c)}</div>${gs.filter(g=>g.category===c).map(g=>`<a class="side-link ${active?.id===g.id?'selected':''}" href="#opening/${g.id}" ${active?.id===g.id?'aria-current="page"':''}>${esc(g.name)}<small>${[canSwitchSide(g)?'백·흑':'',done.includes(g.id)?'✓':''].filter(Boolean).join(' ')}</small></a>`).join('')}`).join('')||'<p class="small muted">일치하는 오프닝이 없습니다.</p>';}
filterForm.onchange=sidebar;
filterForm.onreset=e=>{e.preventDefault();filterForm.querySelectorAll('input').forEach(input=>{input.checked=input.defaultChecked;});$('#search').value='';sidebar();};
$('#search').oninput=sidebar;
$('#search').onkeydown=e=>{if(e.key==='Enter'){setMenu(false);location.hash='library';library($('#search').value);}};
document.addEventListener('keydown',e=>{if(document.querySelector('dialog[open]'))return;if(['INPUT','SELECT','TEXTAREA'].includes(document.activeElement.tagName))return;if(e.key==='/'){e.preventDefault();setMenu(true);$('#search').focus();}if(!document.body.classList.contains('menu-open')&&active&&['line','free'].includes(mode)&&['ArrowRight','ArrowLeft'].includes(e.key)){e.preventDefault();const delta=e.key==='ArrowRight'?1:-1;if(mode==='line')go(step+delta);else seekResearch(study.cursor+delta);}});

const stepIcons={
 start:'<path d="M5 5v14m13-14L8 12l10 7Z"/>',
 prev:'<path d="m14 5-7 7 7 7"/>',
 next:'<path d="m10 5 7 7-7 7"/>',
 end:'<path d="M19 5v14M6 5l10 7-10 7Z"/>',
};
const stepIcon=id=>`<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">${stepIcons[id]}</svg>`;

function opening(g,arrival){stop();cancelAnalysis();active=g;game.reset();step=0;mode='line';selected=null;last=null;freeStartFen=null;freePrefix=[];previewBase=null;researchSide=arrival?.side??defaultSide(g);studyEntries=repertoire(g,researchSide);setStudy(studyEntries[arrival?.index]??studyEntries[0],arrival);sidebar();document.title=g.name+' ('+sideTitle(g)+') · 오프닝 아틀라스';
 $('#main').innerHTML=`<div class="crumb"><a href="#library">오프닝 도감</a><span>/</span><span>${esc(g.category)}</span></div><div class="title-row"><div><div class="eyebrow">${esc(g.en)}</div><h1>${esc(g.name)} <span class="opening-side">(${sideTitle(g)})</span></h1></div><button class="save" id="save">${saved.includes(g.id)?'★ 저장됨':'☆ 저장하기'}</button></div><p class="subtitle">${esc(lessons[g.id].summary)}</p><section id="learn"><div class="workspace"><div class="board-card"><div class="board-head"><span id="board-mode-label">수순 따라가기</span><small id="turn-label"></small></div><div class="board-frame"><div class="board" id="board" aria-label="인터랙티브 체스판"></div></div><div class="board-controls"><div class="steps"><button id="start" aria-label="처음으로">${stepIcon('start')}</button><button id="prev" aria-label="이전 수">${stepIcon('prev')}</button><button id="play" aria-label="자동 재생">▶</button><button id="next" aria-label="다음 수">${stepIcon('next')}</button><button id="end" aria-label="마지막으로">${stepIcon('end')}</button></div><div class="board-line-actions"><span id="branch-controls"></span>${canSwitchSide(g)?'<button id="flip" aria-label="내 진영 바꾸기">↻</button>':''}</div></div><div class="mode-label" id="board-caption"></div></div><div class="panel"><div class="panel-top"><span>오프닝 연구실</span><small id="line-count"></small></div><div class="tabs"><button data-mode="line" class="active">수순 보기</button><button data-mode="train">직접 두기</button><button data-mode="free">실전 대응</button></div><div class="panel-body" id="panel-body"></div></div></div></section><section id="learning"></section><div class="callout essential-caution"><strong>이것만 주의하세요</strong>${esc(g.caution)}</div><details class="compact-detail"><summary>이 오프닝의 출처별 평가</summary><div class="tier-pair"><div class="tier-box"><small>체스프릭</small><b>${esc(g.cf)}</b><a href="${sources[2].url}" target="_blank" rel="noopener">원문</a></div><div class="tier-box"><small>히카루·고담</small><b>${esc(g.hk)}</b><a href="${sources[3].url}" target="_blank" rel="noopener">원문</a></div></div></details><div class="source-inline"><a href="#sources">출처·선정 기준</a><a href="./chess-LICENSE.txt" target="_blank">chess.js 라이선스</a><a href="./engine/NOTICE.txt" target="_blank">Stockfish 출처·라이선스</a><a href="./pieces/NOTICE.txt" target="_blank">기물 이미지 출처</a></div>`;
 $('#save').onclick=()=>{saved=saved.includes(g.id)?saved.filter(id=>id!==g.id):[...saved,g.id];persist();$('#save').textContent=saved.includes(g.id)?'★ 저장됨':'☆ 저장하기';};
 $('#start').onclick=resetStudy;$('#prev').onclick=()=>mode==='free'?seekResearch(study.cursor-1):go(step-1);$('#next').onclick=()=>mode==='free'?seekResearch(study.cursor+1):go(step+1);$('#end').onclick=()=>mode==='free'?seekResearch(study.moves.length):go(line.length);if($('#flip'))$('#flip').onclick=()=>setPlayingSide(researchSide==='w'?'b':'w');
 $('#play').onclick=()=>{if(timer){stop();$('#play').textContent='▶';return;}if(step===line.length)go(0);timer=setInterval(()=>{if(step===line.length){stop();$('#play').textContent='▶';}else go(step+1);},950);$('#play').textContent='Ⅱ';};
 document.querySelectorAll('[data-mode]').forEach(b=>b.onclick=()=>setMode(b.dataset.mode));
 mountStudyStrategy();
 if(arrival)replayLine(arrival.prefix?.length && line !== currentStudy.line ? arrival.prefix.length : arrival.ply);
 renderBoard();renderPanel();
}
function renderBoard(){if(!$('#board'))return;const flipped=researchSide==='b',files=flipped?'hgfedcba':'abcdefgh',ranks=flipped?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1],legal=selected?game.moves({square:selected,verbose:true}).map(m=>m.to):[];
 $('#board').innerHTML=ranks.flatMap((r,ri)=>[...files].map((f,fi)=>{const sq=f+r,p=game.get(sq);return `<button class="sq ${(f.charCodeAt(0)-97+r)%2===1?'dark-square':''} ${selected===sq?'chosen':''} ${legal.includes(sq)?'legal':''} ${last&&(last.from===sq||last.to===sq)?'last':''}" data-square="${sq}" aria-label="${p?(p.color==='w'?'백':'흑')+' '+names[p.type]+', ':''}${sq}">${p?`<img class="piece-img" src="./pieces/${p.color}${p.type.toUpperCase()}.svg" alt="" draggable="false">`:''}${fi===0?`<span class="coordinate">${r}</span>`:''}${ri===7?`<span class="coordinate file">${f}</span>`:''}</button>`;})).join('');
 $('#board').querySelectorAll('[data-square]').forEach(b=>b.onclick=()=>squareClick(b.dataset.square));$('#turn-label').textContent=(game.turn()==='w'?'백':'흑')+' 차례'+(game.isCheck()?' · 체크':'')+' · 나: '+sideName(researchSide);if($('#flip'))$('#flip').title=sideName(researchSide==='w'?'b':'w')+'으로 바꾸기';$('#board-mode-label').textContent=mode==='free'?'현재 국면 · 실전 대응':mode==='train'?'대표 수순 연습':'수순 따라가기';$('#board-caption').textContent=mode==='line'?`${currentStudy.label} · ${step} / ${line.length} 반수`:mode==='train'?`${sideName(researchSide)}으로 연습 · ${step} / ${line.length}`:`${previewBase?'계산 수순':'실전 기록'} · ${study.cursor} / ${study.moves.length} 반수 · ← →로 이동`;
 renderBranches();
 const cursor=mode==='free'?study.cursor:step,total=mode==='free'?study.moves.length:line.length;
 ['prev','next','end','play'].forEach(id=>$('#'+id).disabled=mode==='train'||(id==='play'?mode!=='line':(['start','prev'].includes(id)?cursor===0:cursor===total)));
}
function resetStudy(){
 setStudy(studyEntries[0]);
 freePrefix=[];
 freeStartFen=null;
 study=null;
 mountStudyStrategy();
 step=0;
 document.querySelector('[data-mode="line"]').click();
 if(location.hash.includes('?'))history.replaceState(null,'','#opening/'+active.id+'?side='+researchSide);
}
function setStudy(entry,arrival){
 currentStudy=entry;
 line=entry.line;
 selectedCase=entry.studyCase;
 if(!arrival?.prefix?.length || arrival.ply>line.length) return;
 const notation=arrival.prefix;
 if(notation.length===arrival.ply && notation.every((san,i)=>san===line[i])) return;
 try{
  const actual=new Chess(),target=new Chess();
  notation.forEach(san=>actual.move(san));
  line.slice(0,arrival.ply).forEach(san=>target.move(san));
  if(actual.fen().split(' ').slice(0,4).join(' ')===target.fen().split(' ').slice(0,4).join(' ')){
   line=[...notation,...line.slice(arrival.ply)];
  }
 }catch{
  // Invalid shared URL prefixes fall back to the stored sequence.
 }
}
function mountStudyStrategy(){
 mountLearning(active,studyEntries,currentStudy,entry=>activateStudy(entry,entry.line.length,true),entry=>{
  activateStudy(entry,entry.line.length,true);
  document.querySelector('[data-mode="free"]').click();
  $('#learn').scrollIntoView({behavior:'smooth'});
 },()=>researchSide,setPlayingSide);
}
function activateStudy(entry,ply,keepStrategy=false,arrival){
 setStudy(entry,arrival);
 mountStudyStrategy();
 setMode('line',{ply,keepStrategy});
}
function setPlayingSide(side){
 if(!canSwitchSide(active)||side===researchSide)return;
 const previous=mode==='free'?[...freePrefix,...game.history()]:game.history();
 stop();
 $('#play').textContent='▶';
 cancelAnalysis();
 previewBase=null;
 researchSide=side;
 studyEntries=repertoire(active,side);
 setStudy(studyEntries[0]);
 replayLine(sharedPly(previous,line));
 if(mode==='free'){
  freePrefix=game.history();
  freeStartFen=game.fen();
  study=new ResearchLine(freeStartFen);
  game=study.game();
 }
 if(mode==='train')autoOpponent();
 mountStudyStrategy();
 renderBoard();
 renderPanel();
}
function replayLine(ply){
 step=Math.max(0,Math.min(line.length,ply));
 game.reset();
 last=null;
 for(let i=0;i<step;i++)last=game.move(line[i]);
 selected=null;
}
function go(ply){
 if(mode!=='line')return;
 replayLine(ply);
 renderBoard();
 renderPanel();
}
function renderBranches(){
 const host=$('#branch-controls');
 if(!host)return;
 host.replaceChildren();
 if(mode!=='line')return;
 const branches=branchesAt(studyEntries,{...currentStudy,line},step,researchSide);
 for(const [kind,label] of [['mine','다른 수순'],['opponent','상대의 다른 수순']]){
  const choices=branches.filter(branch=>branch.kind===kind);
  if(!choices.length)continue;
  const button=document.createElement('button');
  button.type='button';
  button.textContent=label;
  button.setAttribute('aria-haspopup','dialog');
  button.onclick=()=>showBranches(label,choices);
  host.append(button);
 }
 if(game.turn()===researchSide)return;
 const destinations=treeTransitions(game,active,currentStudy,researchSide,line[step]);
 if(!destinations.length)return;
 const button=document.createElement('button');
 button.type='button';
 button.textContent=researchSide==='w'?'오프닝 전환':'디펜스 전환';
 button.setAttribute('aria-haspopup','dialog');
 button.onclick=()=>showTransitions(button.textContent,destinations);
 host.append(button);
}
function lineDialog(){
 let dialog=$('#line-branch-dialog');
 if(!dialog){
  dialog=document.createElement('dialog');
  dialog.id='line-branch-dialog';
  dialog.className='plan-help-dialog';
  dialog.setAttribute('aria-labelledby','line-branch-title');
  document.body.append(dialog);
 }
 return dialog;
}
function showTransitions(label,choices){
 const dialog=lineDialog();
 const turn=Math.floor(step/2)+1+(step%2?'…':'.');
 dialog.innerHTML=`<form method="dialog" class="help-heading"><h2 id="line-branch-title">${label}</h2><button class="help-close" aria-label="닫기">×</button></form>
 <div class="line-branch-choices">${choices.map((entry,i)=>`<button type="button" data-destination="${i}"><b>${turn}${esc(entry.move)} · ${esc(entry.guide.name)}</b>${entry.text?`<small>${esc(entry.text)}</small>`:entry.preparation?`<small>이어 둘 수 · ${esc(entry.preparation)}</small>`:''}</button>`).join('')}</div>`;
 dialog.querySelectorAll('[data-destination]').forEach(button=>button.onclick=()=>{
  const entry=choices[Number(button.dataset.destination)];
  dialog.close();
  if(entry.follow){
   document.querySelector('[data-mode="free"]').click();
   applyFree(entry.move);
  }else enterTransition({...entry,prefix:[...game.history(),entry.move]});
 });
 dialog.showModal();
}
function enterTransition(entry){
 const query=new URLSearchParams({side:researchSide,line:entry.index,ply:entry.ply,prefix:entry.prefix.join(' ')});
 location.hash='opening/'+entry.guide.id+'?'+query.toString();
}
function openLinkedGuide(route){
 if(boardKey(game.fen())!==route.frames.at(-1))return;
 enterTransition({...route,prefix:researchPosition().history()});
}
function renderLinkStatus(position){
 const routes=activeGuideLinks(position,active.id,researchSide,line);
 for(const route of routes){
  if(route.follow.length&&position.turn()===researchSide)continue;
  const status=document.createElement('div');
  status.className='callout guide-link-status';
  status.textContent=route.guide.name+' · '+route.text;
  if(!route.follow.length){
   const button=document.createElement('button');
   button.textContent='같은 국면에서 가이드 열기';
   button.onclick=()=>openLinkedGuide(route);
   status.append(' ',button);
  }
  $('#analysis-output').before(status);
 }
}
function enterStructure(choice){
 activateStudy(choice.entry,choice.prefix.length,false,choice);
}
function showBranches(label,choices){
 const dialog=lineDialog();
 const turn = Math.floor(step/2)+1+(step%2?'…':'.');
 const nextMove = line[step];
 dialog.innerHTML=`<form method="dialog" class="help-heading"><h2 id="line-branch-title">${label}</h2><button class="help-close" aria-label="닫기">×</button></form>
 ${nextMove?`<p class="small muted">현재 수순의 다음 수 · ${esc(turn+nextMove)}</p>`:''}
 <div class="line-branch-choices">${choices.map((choice,index)=>`<button type="button" data-branch="${index}">
 <b>${turn}${esc(choice.line[step])} · ${esc(choice.label)}</b>
 ${choice.reference?'<small>다른 오프닝의 참고 구조</small>':''}</button>`).join('')}</div>`;
 dialog.querySelectorAll('[data-branch]').forEach(button=>button.onclick=()=>{
  const choice=choices[Number(button.dataset.branch)];
  const at=step;
  dialog.close();
  stop();
  $('#play').textContent='▶';
  activateStudy(studyEntries.find(entry=>entry.studyCase===choice.studyCase),at+1);
 });
 dialog.showModal();
}
function setMode(m,{ply,keepStrategy=false}={}){
 stop();
 cancelAnalysis();
 $('#play').textContent='▶';
 if(m==='free'){
  if(mode!=='free'){
   freeStartFen=game.fen();
   freePrefix=game.history();
   study=new ResearchLine(freeStartFen);
   game=study.game();
   previewBase=null;
  }
 }else{
  replayLine(ply??(m==='line'&&mode!=='train'?step:0));
  previewBase=null;
 }
 mode=m;
 selected=null;
 document.querySelectorAll('[data-mode]').forEach(b=>b.classList.toggle('active',!keepStrategy&&b.dataset.mode===m));
 $('[data-atlas-tab]')?.classList.toggle('active',keepStrategy);
 $('#learning').hidden=!keepStrategy;
 $('#panel-body').hidden=keepStrategy;
 if(m==='train')autoOpponent();
 renderBoard();
 renderPanel();
}
function autoOpponent(){while(step<line.length&&game.turn()!==researchSide){last=game.move(line[step++]);}if(step===line.length&&!done.includes(active.id)){done.push(active.id);persist();sidebar();}}
function renderPanel(){if(!$('#panel-body'))return;$('#line-count').textContent=line.length+'개 반수';const p=$('#panel-body');
 if(mode==='line'){const note=step?moveReason(line.join(' '),step):null;p.innerHTML=`<p class="small muted current-study-name">${esc(currentStudy.label)} · ${sideName(researchSide)}</p><div class="move-list">${line.map((m,i)=>`${i%2===0?`<small>${i/2+1}.</small>`:''}<button data-step="${i+1}" class="${step===i+1?'current':''}" aria-label="${Math.floor(i/2)+1}수 ${i%2?'흑':'백'} ${esc(m)}">${esc(m)}</button>`).join('')}</div><button class="wide" id="deviation-start">여기서 상대가 다른 수를 둔다면?</button><div class="callout"><strong>${step?`${Math.ceil(step/2)}수 ${step%2?'백':'흑'} · ${esc(line[step-1])}`:'수순보다 목적을 먼저'}</strong>${note?`<p>${esc(note.why)}</p><details><summary>위협과 상대 대응</summary><p>${esc(note.threat)}</p><p>${esc(note.ignore)}</p></details>`:'수를 넘기면 그 수의 목적을 볼 수 있습니다.'}</div>${step===line.length?roadmapHTML(currentStudy.guide,selectedCase,researchSide,true):''}<button class="wide" id="begin-training">이 수순 직접 연습</button>`;p.querySelectorAll('[data-step]').forEach(b=>b.onclick=()=>go(+b.dataset.step));$('#deviation-start').onclick=()=>setMode('free');$('#begin-training').onclick=()=>setMode('train');
 }else if(mode==='train'){p.innerHTML=`<span class="badge">${sideName(researchSide)}으로 연습 · ${esc(currentStudy.label)}</span><h3>${step===line.length?'수순 완성 ✓':'다음 수를 직접 두세요'}</h3><div id="feedback" class="callout" aria-live="polite">${step===line.length?'학습 기록을 저장했습니다.':'기물과 목적지 칸을 선택하세요. 상대 수는 자동으로 둡니다.'}</div><button id="hint" ${step===line.length?'disabled':''}>힌트</button> <button id="reset-training">다시 연습</button><div id="hint-text" class="small muted"></div><button id="train-free" class="primary wide">다른 합법 수와 비교</button>`;$('#hint').onclick=()=>$('#hint-text').textContent=line[step]+' · '+moveReason(line.join(' '),step+1).why;$('#reset-training').onclick=()=>setMode('train');$('#train-free').onclick=()=>setMode('free');
 }else renderResearch();
}
function seekResearch(at){cancelAnalysis();game=study.seek(at);last=game.history({verbose:true}).at(-1)||null;selected=null;renderBoard();renderPanel();}
function applyFree(san){try{game=study.append(san);previewBase=null;last=game.history({verbose:true}).at(-1);selected=null;cancelAnalysis();renderBoard();renderPanel();}catch{toast('현재 국면에서 둘 수 없는 수입니다.');}}
function squareClick(sq){if(mode==='line'){toast('실전 대응 또는 직접 두기를 선택하세요.');return;}if(game.isGameOver()){toast('종료된 국면입니다. 되돌리거나 다시 시작하세요.');return;}if(mode==='train'&&step===line.length)return;const piece=game.get(sq);if(!selected||piece?.color===game.turn()){selected=piece?.color===game.turn()?sq:null;renderBoard();return;}const from=selected;selected=null;let move;try{move=new Chess(game.fen()).move({from,to:sq,promotion:'q'});}catch{toast('그 칸으로 이동할 수 없습니다.');renderBoard();return;}if(mode==='train'){const expected=new Chess(game.fen()).move(line[step]);if(move.from!==expected.from||move.to!==expected.to){$('#feedback').innerHTML='<strong>다른 합법 수입니다.</strong>지정 수순 연습입니다. 실전 대응에서 이 수의 후속 응수를 계산해 보세요.';renderBoard();return;}last=game.move({from,to:sq,promotion:'q'});step++;autoOpponent();renderBoard();renderPanel();}else applyFree(move.san);}
function researchPosition(){const c=new Chess();try{for(const m of [...freePrefix,...game.history()])c.move(m);return c.fen()===game.fen()?c:game;}catch{return game;}}
function openPlanHelp(){
 let dialog=document.getElementById('plan-help-dialog');
 if(!dialog){dialog=document.createElement('dialog');dialog.id='plan-help-dialog';dialog.className='plan-help-dialog';dialog.setAttribute('aria-labelledby','plan-help-title');dialog.innerHTML=`<div class="help-heading"><h2 id="plan-help-title">계속할까, 바꿀까?</h2><button class="help-close" aria-label="도움말 닫기" autofocus>×</button></div><div class="help-rules"><section><h3>계획 유지</h3><p>상대 응수 뒤에도 표적을 압박하거나 목표를 실행할 수 있습니다.</p></section><section><h3>순서 조정</h3><p>목표는 살아 있고, 먼저 다른 수를 둔 뒤 진행할 수 있습니다.</p></section><section><h3>새 계획 검토</h3><p>계산한 주요 응수에서 표적이나 실행 수단이 사라졌습니다.</p></section><section><h3>판단 보류</h3><p>계산 범위에서 목표의 유지나 상실을 확인하기 어렵습니다.</p></section></div><p class="help-note">위협부터 확인 → 목표가 여전히 유효한지 확인 → 후보 수 비교.</p><p class="help-note">계산은 지금 둘 수를 비교합니다. 다른 수가 더 좋아도 목표까지 바꿔야 한다는 뜻은 아닙니다.</p>`;document.body.append(dialog);dialog.querySelector('.help-close').onclick=()=>dialog.close();dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)dialog.close();}});}
 dialog.showModal();
}
function renderResearch(){const history=[...freePrefix,...game.history()],tr=transition(history,currentStudy.guide,line),checks=checklist(game,currentStudy.guide,researchSide),legal=game.isGameOver()?[]:game.moves(),who=game.turn()===researchSide?'내':'상대',current=researchPosition(),objective=currentObjective(),routes=deviationChoices(current,active,currentStudy,studyEntries,researchSide,line),advice=responseAdvice(current,currentStudy.guide,researchSide,selectedCase),shown=moveInsight(current.history({verbose:true}).at(-1),currentStudy.guide,researchSide,selectedCase);
 const result=analysisResult?.fen===game.fen()&&analysisResult.candidates.length?analysisResult:null;
 const choice=result?assessedPlan(choosePlan(current,currentStudy.guide,researchSide,selectedCase,line),result,researchSide,san=>explainCandidate(game.fen(),san,currentStudy.guide,researchSide).text):null;
 const verdictCard=choice?`<section class="decision-card choice-${choice.selected}" aria-label="기존 오프닝 계획 점검"><div class="decision-top"><small>${routes.length?'기존 계획 비교 · ':''}최근 상대 수: ${esc(advice.opponent)}</small><button id="plan-help" class="help-button" aria-label="계획 판단 기준 보기" aria-haspopup="dialog">?</button></div><div class="choice-options">${[['continue','계획 유지'],['respond','순서 조정'],['switch','새 계획 검토'],['pending','판단 보류']].map(([id,t])=>`<span class="${choice.selected===id?'chosen-choice':''}">${choice.selected===id?'✓ ':''}${t}</span>`).join('')}</div><h3>${esc(choice.verdict)}</h3>${objective?`<p><b>확인할 목표</b> ${esc(objective.label)}</p>`:''}<p>${esc(choice.because)}</p><div class="choice-first"><b>${choice.checked?'계산 후 이번 수':'계산으로 확인할 것'}</b><p>${esc(choice.first)}</p>${choice.pvSummary?`<p class="line-text">후속 예시: ${esc(choice.pvSummary)}</p><button id="follow-choice">이 계산 수순 따라가기</button>`:''}${choice.example?`<p class="move-example">계산 후보: <b>${esc(choice.example)}</b> (${game.turn()===researchSide?'내':'상대'} 차례)</p>`:''}</div>${choice.comparisonText?`<p class="comparison-evidence">${esc(choice.comparisonText)}</p>`:''}<details><summary>${choice.checked?'참고 계획':'목표 초안'}</summary><p>${esc(choice.planName)} · ${esc(choice.route.goal)}</p><ul class="essential-plan">${choice.route.steps.map(x=>`<li>${esc(x)}</li>`).join('')}</ul></details><details><summary>목표와 판단 근거</summary><p><b>목표</b> ${esc(choice.route.goal)}</p><p>${esc(choice.note)}</p>${choice.criteria?`<p>${esc(choice.criteria)}</p>`:''}${choice.theoryReason?`<p>계산 전 관찰: ${esc(choice.theoryReason)}</p>`:''}<p><b>상대 수의 효과</b> ${esc(advice.reason)}</p></details></section>`:'';
 $('#panel-body').innerHTML=`<div class="search-buttons"><button id="calculate" class="primary" ${game.isGameOver()?'disabled':''}>빠른 대응 탐색</button><button id="calculate-deep" class="primary" ${game.isGameOver()?'disabled':''}>깊은 대응 탐색</button></div><p class="small muted current-study-name">기준 수순 · ${esc(currentStudy.label)}</p><p class="small muted search-side" role="status">내 진영: ${researchSide==='w'?'백':'흑'} · ${game.turn()===researchSide?'내 응수 탐색':'상대 '+(game.turn()==='w'?'백':'흑')+'의 수 탐색 — 상대 수를 둔 뒤 내 응수를 탐색하세요.'}</p><div class="research-heading"><h3>상대가 다르게 둔다면?</h3>${canSwitchSide(active)?`<label>내 진영 <select id="research-side" aria-label="연구할 진영"><option value="w" ${researchSide==='w'?'selected':''}>백</option><option value="b" ${researchSide==='b'?'selected':''}>흑</option></select></label>`:''}</div><div class="deviation-status"><b>${routes.length?'이 국면에서 이어갈 도감 수순이 있습니다':esc(tr.title)}</b><p>${routes.length?'후보 1에서 다음 수와 계획을 확인하세요.':esc(tr.detail)}</p></div>${verdictCard}<div id="analysis-output" aria-live="polite"></div><details class="position-checks"><summary>지금 할 일</summary>${checks.map(x=>`<div class="check-item ${x.focus?'focused':''}"><b>${x.focus?'● ':''}${esc(x.title)}</b><p>${esc(x.text)}</p></div>`).join('')}</details><div class="research-actions"><button id="free-reset">연구 시작 국면</button>${previewBase?'<button id="preview-back">후보 비교 국면으로</button>':''}</div><details class="compact-detail"><summary>현재 기보 · 계산 범위</summary><p class="line-text">${esc(history.join(' ')||'시작 국면')}</p><p class="small muted">빠른 탐색: 약 4~6초 · 깊은 탐색: 약 18~30초 (엔진 로딩 시간 별도). 엔진 평가와 상대 응수 뒤의 목표 실행 가능성을 확인합니다. 후속 표시는 최대 8반수이며, 계획 유지 여부는 이번 탐색 범위의 판단입니다.</p><a href="https://lichess.org/analysis/standard/${game.fen().replace(/ /g,'_')}" target="_blank" rel="noopener">더 깊게 분석하기 ↗</a></details>`;
 if(choice)$('#plan-help').onclick=openPlanHelp;
 if($('#research-side'))$('#research-side').onchange=e=>setPlayingSide(e.target.value);$('#calculate').onclick=()=>calculate('fast');$('#calculate-deep').onclick=()=>calculate('deep');

 $('#free-reset').onclick=()=>seekResearch(0);if($('#preview-back'))$('#preview-back').onclick=()=>{const base=previewBase;cancelAnalysis();game=study.restore(base.snapshot);previewBase=null;analysisResult=base.result;last=game.history({verbose:true}).at(-1)||null;selected=null;renderBoard();renderPanel();};
 renderLinkStatus(current);
 showAnalysis(previewBase?.result ?? analysisResult,routes);
 if($('#follow-choice'))$('#follow-choice').onclick=()=>{
  const button=[...document.querySelectorAll('#analysis-output [data-pv]')].find(b=>b.dataset.san===choice.example&&b.dataset.kind==='plan')
   ?? [...document.querySelectorAll('#analysis-output [data-pv]')].find(b=>b.dataset.san===choice.example&&b.dataset.kind==='engine');
  button?.click();
 };
}
function calculate(searchMode='fast'){
 previewBase=null;cancelAnalysis();renderBoard();renderResearch();const id=request,fen=game.fen();
 const buttons=[$('#calculate'),$('#calculate-deep')];buttons.forEach(b=>b.disabled=true);
 $('#analysis-output').insertAdjacentHTML('afterbegin','<p id="search-progress" role="status">'+(searchMode==='deep'?'깊은 대응 탐색 중 · 약 18~30초':'빠른 대응 탐색 중 · 약 4~6초')+'</p>');
 try{worker=new Worker(new URL('./analysis-worker.js?v=20261203-core',import.meta.url),{type:'module'});
 worker.onmessage=({data})=>{if(data.id!==request||mode!=='free'||game.fen()!==data.fen)return;if(data.phase){$('#search-progress').textContent='목표를 실행할 후보와 상대 응수를 비교 중…';return;}worker?.terminate();worker=null;buttons.forEach(b=>b.disabled=false);if(data.error){$('#search-progress').textContent=data.error;return;}analysisResult=data;renderResearch();};
 worker.onerror=()=>{worker?.terminate();worker=null;if(id!==request)return;buttons.forEach(b=>b.disabled=false);$('#search-progress').textContent='계산을 시작하지 못했습니다. 다시 시도하세요.';};
 const guide=currentStudy.guide;
 const context=planContext(line.join(' '),researchSide,currentObjective(),openingRoadmap(guide,selectedCase,researchSide),currentStudy.label,{id:guide.id,...profile(guide)});
 const next=line[freePrefix.length+game.history().length];
 worker.postMessage({id,fen,history:[...freePrefix,...game.history()],searchMode,planMove:next,context});
 }catch{buttons.forEach(b=>b.disabled=false);$('#search-progress').textContent='이 브라우저에서 계산 기능을 사용할 수 없습니다.';}
}
function currentObjective(){return planObjective(researchSide,selectedCase.plans[researchSide==='w'?0:1],selectedCase.line);}
function ownScore(x,result){return scoreText(result.fen.split(' ')[1]===researchSide?x:{...x,score:-x.score});}
function showAnalysis(result,routes){
 const root=$('#analysis-output');
 if(!root)return;
 const base=previewBase;
 if(result?.fen!==game.fen()&&base?.result!==result)result=null;
 const fen=base?.fen??game.fen();
 const candidates=base?.candidates??responseCandidates(fen,routes,result);
 const labels={transition:researchSide==='w'?'오프닝 전환':'디펜스 전환','guide-link':'기존 가이드 연결',structure:'구조 변경'};
 if(!candidates.length){
  root.innerHTML=game.isGameOver()?'<p>종료된 국면입니다.</p>':result?'<p>이번 계산에서 완성된 후보가 없습니다.</p>':'';
  return;
 }
 const meta=result?`${esc(result.engine||'Stockfish')} · ${result.searchMode==='deep'?'깊은 탐색':'빠른 탐색'} · 깊이 ${result.depth} · ${result.nodes.toLocaleString()}노드`:'';
 root.innerHTML=`<div class="analysis-meta">${base?`후보 ${base.index+1} 따라가는 중<br>`:''}${meta}</div>`+
 candidates.map((candidate,i)=>{
  const {kind,san,pv,destination}=candidate;
  const guide=destination?.entry.guide??currentStudy.guide;
  const explanation=explainCandidate(fen,san,guide,researchSide);
  const detail=kind==='guide-link'?destination.guide.name+' · '+destination.text:destination?`${destination.kind==='transition'?guide.name+' · ':''}${destination.entry.label} · 도감 수순`:
   candidate.objectiveCheck?.reason;
  const label=destination?labels[kind]:CONTINUATION_LABELS[candidate.objectiveCheck?.status??'pending']+' - 엔진 검토';
  const openLabel=kind==='structure'?'이 구조로 진행':kind==='guide-link'?'합류 수 두기':labels[kind];
  const canOpen=destination&&(kind!=='guide-link'||(destination.follow.length===1&&game.fen()===fen));
  return `<article class="candidate"><div class="candidate-heading">
   <b>비교 후보 ${i+1} · ${esc(san)} <span class="candidate-kind kind-${kind}">${label}</span></b>
   <div class="candidate-actions">${canOpen?`<button data-open-candidate="${i}">${openLabel}</button>`:''}
   <button data-pv="${i}" data-san="${esc(san)}" data-kind="${kind}">수순 확인</button></div></div>
   ${detail?`<p class="continuation-note">${esc(detail)}</p>`:''}<p>${esc(explanation.text)}</p>
   ${result&&!destination?`<p class="candidate-score">${ownScore(candidate,result)} · 깊이 ${candidate.depth||0} · 내 진영 기준</p>`:''}
   <div class="pv">${pv.map((move,j)=>`<button data-candidate="${i}" data-ply="${j+1}" aria-label="후보 ${i+1} ${j+1}반수까지 보기">${j+1}. ${esc(move)}</button>`).join('<span> → </span>')}</div></article>`;
 }).join('');
 const play=(i,n)=>{
  const snapshot=base?.snapshot??study.snapshot();
  cancelAnalysis();
  study.restore(snapshot);
  previewBase={snapshot,result,index:i,fen,candidates};
  game=study.variation(candidates[i].pv,n);
  last=game.history({verbose:true}).at(-1)||null;
  selected=null;
  renderBoard();
  renderPanel();
 };
 root.querySelectorAll('[data-pv]').forEach(button=>button.onclick=()=>play(+button.dataset.pv,1));
 root.querySelectorAll('[data-ply]').forEach(button=>button.onclick=()=>play(+button.dataset.candidate,+button.dataset.ply));
 root.querySelectorAll('[data-open-candidate]').forEach(button=>button.onclick=()=>{
  const destination=candidates[+button.dataset.openCandidate].destination;
  if(destination.kind==='transition')enterTransition(destination);
  else if(destination.kind==='guide-link'){
   applyFree(destination.follow[0]);
   openLinkedGuide(destination);
  }
  else enterStructure(destination);
 });
}

function library(initial=''){document.title='오프닝 도감 · 오프닝 아틀라스';$('#main').innerHTML=`<div class="eyebrow">A SMALLER REPERTOIRE</div><h1>핵심 오프닝 ${guides.length}개</h1><p class="subtitle">목적을 이해하고, 다른 수에도 계획을 이어가는 연습.</p><details class="compact-detail"><summary>어떤 오프닝을 남겼나요?</summary><p>${ratingPolicy}</p><p class="small muted">${removed.length}개 가이드를 제외했습니다. 평가가 엇갈린 오프닝은 유지하며, 세부 수순 전체 목록은 제공하지 않습니다.</p></details><div class="filter-row"><input id="filter-query" aria-label="도감 검색" placeholder="이름 또는 수순 검색" value="${esc(initial)}"><select id="filter-category" aria-label="상황 선택"><option value="">모든 상황</option>${cats.map(c=>`<option>${esc(c)}</option>`).join('')}</select></div><div class="cards" id="library-results"></div>`;function draw(){const gs=guides.filter(g=>matches(g,$('#filter-query').value)&&(!$('#filter-category').value||g.category===$('#filter-category').value));$('#library-results').innerHTML=gs.map(g=>`<a class="card" href="#opening/${g.id}"><span class="badge neutral">${esc(g.category)}</span><h3>${esc(g.name)} <span class="opening-side">(${sideTitle(g)})</span></h3><p>${esc(lessons[g.id].summary)}</p><footer>${esc(g.level)} · ${done.includes(g.id)?'✓ 연습 완료':esc(g.style)}</footer></a>`).join('')||'<div class="empty">일치하는 오프닝이 없습니다.</div>';}$('#filter-query').oninput=draw;$('#filter-category').onchange=draw;draw();}
function compare(){document.title='출처별 평가 · 오프닝 아틀라스';$('#main').innerHTML=`<h1>출처별 평가</h1><p class="subtitle">학습 목록에 남긴 ${guides.length}개만 비교합니다.</p><details class="compact-detail"><summary>선정 기준과 척도 차이</summary><p>${ratingPolicy}</p><p>히카루·고담의 상위 세 구간은 유지, Really, Bro·Tricks Only·Garbage는 제외 구간으로 사용합니다. 객관적 강함의 순위가 아닙니다.</p></details><div class="table-wrap"><table><thead><tr><th>오프닝</th><th>체스프릭</th><th>히카루·고담</th></tr></thead><tbody>${guides.map(g=>`<tr><td><a href="#opening/${g.id}">${esc(g.name)}</a><small class="muted"> · ${esc(g.category)}</small></td><td>${esc(g.cf)}</td><td>${esc(g.hk)}</td></tr>`).join('')}</tbody></table></div>`;}
function savedPage(){const gs=guides.filter(g=>saved.includes(g.id));$('#main').innerHTML=`<h1>저장한 오프닝</h1><p class="small muted">현재 학습 목록의 저장 항목입니다. 이 브라우저에 보관됩니다.</p><div class="cards">${gs.map(g=>`<a class="card" href="#opening/${g.id}"><h3>${esc(g.name)} <span class="opening-side">(${sideTitle(g)})</span></h3><p>${esc(lessons[g.id].summary)}</p></a>`).join('')}</div>${!gs.length?'<p class="empty">저장한 오프닝이 없습니다.</p>':''}`;}
function treePage(side){
 document.title=(side==='w'?'오프닝 트리':'디펜스 트리')+' · 오프닝 아틀라스';
 renderTree($('#main'),side);
}
function route(){const guideLink=location.hash==='#principles';
 if(guideLink)history.replaceState(history.state,'','#home');
 const hash=location.hash.slice(1)||'home';disposeHome?.();disposeHome=null;stop();cancelAnalysis();active=null;setMenu(false,false);document.body.classList.toggle('home-view',hash==='home');if(hash==='home'){disposeHome=mountHome(g=>mountPurpose(g));}else if(hash.startsWith('opening/')){const [id,query]=hash.slice(8).split('?');
 const params=new URLSearchParams(query),side=params.get('side');
 const index=Number(params.get('line')),ply=Number(params.get('ply'));
 const g=guides.find(g=>g.id===id);
 const arrival=(side==='w'||side==='b')&&Number.isInteger(index)&&index>=0&&Number.isInteger(ply)&&ply>=0?{side,index,ply,prefix:params.get('prefix')?.split(' ').filter(Boolean)}:null;
 if(g)opening(g,arrival);else{library();toast('선정 기준에서 제외된 오프닝입니다. 남긴 목록을 확인하세요.');}}else if(hash==='strategy-compare'){strategyCompare();document.title='전략 비교 · 오프닝 아틀라스';}else if(hash==='compare')compare();else if(hash==='sources'){$('#main').innerHTML=sourceNotes(sources);}else if(hash==='saved')savedPage();else if(hash==='opening-tree')treePage('w');else if(hash==='defense-tree')treePage('b');else library();if(hash!=='home')mountPurpose(active);sidebar();document.querySelectorAll('.drawer-nav a').forEach(a=>a.classList.toggle('active',a.hash==='#'+hash||(a.hash==='#library'&&active)));window.scrollTo(0,0);if(guideLink)openStudyGuide();}
window.addEventListener('hashchange',()=>{
 const animate=document.body.classList.contains('home-view')&&location.hash.startsWith('#opening/')&&
  !document.documentElement.classList.contains('atlas-locked')&&!matchMedia('(prefers-reduced-motion: reduce)').matches;
 if(!animate){route();return;}
 const render=()=>{
  route();
  document.dispatchEvent(new Event('atlas:route-rendered'));
 };
 if(document.startViewTransition){
  const root=document.documentElement;
  root.classList.add('atlas-page-fade');
  const finish=()=>root.classList.remove('atlas-page-fade');
  const transition=document.startViewTransition(render);
  transition.ready.catch(()=>{}); // A resize can cancel the animation while still rendering the page.
  transition.finished.then(finish,finish);
 }else{
  render();
  const page=$('#page');
  page.classList.add('atlas-page-enter');
  page.addEventListener('animationend',()=>page.classList.remove('atlas-page-enter'),{once:true});
 }
});
route();
