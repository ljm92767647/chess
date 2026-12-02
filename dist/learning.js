import {canSwitchSide,sideName} from './playing-side.js';
import {openingRoadmap} from './roadmap.js?v=20261202-branches';
import {profile} from './purposes.js?v=20261202-vienna';
import {lessons,position,pawnFacts,theorySources} from './lessons.js?v=20261202-branches';
import {guides,ratingPolicy} from './catalog.js?v=20261202-branches';
const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
export function miniBoard(c,label,side='w'){
 const ranks=side==='b'?[1,2,3,4,5,6,7,8]:[8,7,6,5,4,3,2,1];
 const files=side==='b'?'hgfedcba':'abcdefgh';
 return `<div class="structure-board" role="img" aria-label="${esc(label)} 폰 구조">${ranks.flatMap(r=>[...files].map((f,i)=>{const p=c.get(f+r);return `<div class="mini-square ${(i+r)%2===1?'mini-dark':''}">${p?.type==='p'?`<img src="./pieces/${p.color}P.svg" alt="${p.color==='w'?'백':'흑'} 폰 ${f+r}">`:''}</div>`})).join('')}</div>`;}
export function roadmapHTML(g,studyCase=lessons[g.id].cases[0],side=profile(g).side,compact=false){const r=openingRoadmap(g,studyCase,side),plan=studyCase.plans[side==='w'?0:1],gain=r.gain===studyCase.purpose?'내 출발점 · '+plan[0]:r.gain;return `<section class="roadmap-card" aria-label="${compact?'대표 수순 뒤 계획':'배치의 이점과 다음 계획'}"><small>${compact?'대표 수순 끝 · 다음은 이렇게':'선택한 대표 배치 기준'} · ${side==='w'?'백':'흑'}</small><h3>이 배치를 만드는 이유</h3><p class="roadmap-gain">${esc(gain)}</p><h4>배치 후에는</h4><ol class="roadmap-steps">${r.steps.map((x,i)=>`<li><span>${i+1}</span><p>${esc(x)}</p></li>`).join('')}</ol><div class="roadmap-finish"><b>만들고 싶은 장면</b><p>${esc(r.goal)}</p></div></section>`;}
const featuredStructures = { french:'위나워', caro:'파노프', 'caro-exchange':'파노프' };
export function strategyCases(guide) {
  const cases = lessons[guide.id].cases;
  const featured = featuredStructures[guide.id];
  const modernLines = new Set(cases.filter(c=>c.response).map(c=>c.line));
  return cases.filter((studyCase,index) => studyCase.response ||
    (!modernLines.has(studyCase.line) && (index < 3 || (featured && studyCase.label.startsWith(featured)))));
}
export function mountLearning(g, entries, selectedEntry, selectEntry, load, getSide, changeSide) {
  const cases = entries;
  const root = document.getElementById('learning');
  const index = cases.indexOf(selectedEntry);
  const keepPickerFocus = document.activeElement?.id === 'study-case';
  const openStructure = root.querySelector('.structure-details')?.open ?? false;
  const openOpponent = root.querySelector('.opponent-plan')?.open ?? true;
  const roleSwitch = canSwitchSide(g) ? `<div class="atlas-switch" role="group" aria-label="내 진영">
    <button type="button" data-side="w">백으로 둘 때</button>
    <button type="button" data-side="b">흑으로 둘 때</button>
  </div>` : '';
  const picker = cases.length > 1 ? `<label for="study-case" class="small muted">구조 고르기</label>
    <select id="study-case" class="line-select">
      ${cases.map((entry,i)=>`<option value="${i}">${esc(entry.label)}</option>`).join('')}
    </select>` : '';
  root.innerHTML = `${picker}<div class="atlas-side" ${roleSwitch?'':'hidden'}>${roleSwitch}</div><div id="case-content"></div>`;
  const host = root.querySelector('#case-content');
  const buttons = [...root.querySelectorAll('[data-side]')];
  const select = root.querySelector('#study-case');
  if (select) select.value = String(index);

  function draw() {
    const side = getSide();
    const opponent = side === 'w' ? 'b' : 'w';
    const entry = cases[index];
    const s = entry.studyCase;
    const c = position(s.line);
    const facts = pawnFacts(c);
    const opponentPlan = s.plans[opponent === 'w' ? 0 : 1];
    root.dataset.playerSide = side;
    buttons.forEach(button => {
      const selected = button.dataset.side === side;
      button.classList.toggle('on', selected);
      button.setAttribute('aria-pressed', String(selected));
    });
    const perspective = side === 'w' ? 0 : 1;
    const target = s.targets[perspective]?.replace(/^[백흑]:\s*/, '');
    const preparation = s.plans[perspective][2];
    const summary = `<div class="atlas-facts"><u>내가 노리는 것</u><span>${esc(target)}</span><u>준비할 수</u><span>${esc(preparation)}</span></div>`;
    host.innerHTML = `${summary}${roadmapHTML(entry.guide,s,side)}
      <details class="compact-detail opponent-plan" ${openOpponent?'open':''}>
        <summary>상대의 계획 · ${sideName(opponent)}</summary>
        <ol class="essential-plan">${opponentPlan.slice(1,4).map(step=>`<li>${esc(step)}</li>`).join('')}</ol>
        <div class="essential-counter"><b>이 구조에서 주의할 수</b><ul>${s.counters.slice(0,2).map(move=>`<li>${esc(move)}</li>`).join('')}</ul></div>
      </details>
      <details class="compact-detail structure-details" ${openStructure?'open':''}>
        <summary>폰·기물 배치</summary>
        <p class="small muted">파일 = 세로줄 · 폰 돌파 = 폰을 밀거나 교환해 길 열기</p>
        <div class="structure-layout"><div>${miniBoard(c,s.label,side)}<button id="study-load" class="primary wide">이 배치에서 대응 연습</button></div>
        <div><p><b>폰은 이렇게</b><br>${esc(s.structure)}</p>${[side,opponent].map(color=>`<p><b>${sideName(color)} 기물은 이렇게</b><br>${esc(s.pieces[color==='w'?0:1])}</p>`).join('')}
        <p class="small muted">폰 없는 세로줄: ${facts.open.join('·')||'없음'}<br>폰이 겹친 세로줄: 백 ${facts.white.doubled.join('·')||'없음'} / 흑 ${facts.black.doubled.join('·')||'없음'}</p></div></div>
      </details>`;
    host.querySelector('#study-load').onclick = () => load(entry);
  }

  buttons.forEach(button => {button.onclick = () => changeSide(button.dataset.side);});
  if (select) select.onchange = () => {
    const entry=cases[Number(select.value)];
    if(entry && entry!==selectedEntry) selectEntry(entry);
  };
  draw();
  if(keepPickerFocus)select?.focus({preventScroll:true});
  return draw;
}
let left='french',right='caro';
export function strategyCompare(){function draw(){const choices=[left,right].map(id=>guides.find(g=>g.id===id)||guides[0]),cases=choices.map(g=>lessons[g.id].cases[0]);document.getElementById('main').innerHTML=`<div class="eyebrow">COMPARE PLANS</div><h1>전략 비교</h1><p class="subtitle">중앙을 다루는 방법과 다음 계획만 나란히 봅니다.</p><div class="compare-presets">${[['open-game','sicilian','e5 vs 시실리안'],['french','caro','프렌치 vs 카로칸'],['italian','ruy','이탈리안 vs 루이 로페즈'],['sicilian-dragon','sicilian-accelerated','드래곤 vs 액셀러레이티드']].map(([a,b,t])=>`<button data-left="${a}" data-right="${b}">${t}</button>`).join('')}</div><div class="compare-pickers">${choices.map((g,i)=>`<label>${i?'두 번째':'첫 번째'} 오프닝<select id="compare-${i}" class="line-select">${guides.map(x=>`<option value="${x.id}" ${x.id===g.id?'selected':''}>${esc(x.name)}</option>`).join('')}</select></label>`).join('')}</div><div class="table-wrap strategy-table"><table><thead><tr><th>기준</th>${choices.map(g=>`<th><a href="#opening/${g.id}">${esc(g.name)}</a></th>`).join('')}</tr></thead><tbody>${[['왜 선택하나',s=>s.purpose],['백의 계획',s=>[s.plans[0][1],s.plans[0][2],s.plans[0][3]].join(' → ')],['흑의 계획',s=>[s.plans[1][1],s.plans[1][2],s.plans[1][3]].join(' → ')],['상대의 반격',s=>s.counters[0]]].map(([t,fn])=>`<tr><th>${t}</th>${cases.map(s=>`<td>${esc(fn(s))}</td>`).join('')}</tr>`).join('')}</tbody></table></div>`;document.querySelectorAll('[data-left]').forEach(b=>b.onclick=()=>{left=b.dataset.left;right=b.dataset.right;draw()});[0,1].forEach(i=>document.getElementById('compare-'+i).onchange=e=>{if(i)right=e.target.value;else left=e.target.value;draw()});}draw();}
export function sourceNotes(sources){return `<h1>출처와 선정 기준</h1><div class="callout"><strong>학습 목록 선정 기준</strong>${ratingPolicy}<br>‘Really, Bro’·‘Tricks Only’·‘Garbage’는 제외 구간입니다. 두 척도를 합산하거나 객관적 강함으로 환산하지 않습니다.</div>${sources.filter((_,i)=>i!==4).map(s=>`<div class="source-card"><a href="${esc(s.url)}" target="_blank" rel="noopener">${esc(s.title)}</a><p>${esc(s.url.includes("lichess-org")?"오프닝 분류와 수순 참고에 사용한 CC0 자료입니다. 화면에는 선정한 핵심 가이드만 제공합니다.":s.note)}</p></div>`).join('')}<details class="compact-detail"><summary>전략 해설 참고 자료</summary><div class="source-inline">${theorySources.map(([t,u])=>`<a href="${u}" target="_blank" rel="noopener">${esc(t)}</a>`).join('')}</div></details><p class="small muted">수순은 chess.js로 합법성을 확인합니다. 후보 수는 브라우저 내 Stockfish 19 lite의 시간 제한 탐색입니다. 전략 설명과 엔진 계산은 구분합니다. 기물 이미지와 라이브러리의 라이선스는 보존했습니다.</p>`;}
