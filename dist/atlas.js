/* ===========================================================
   ATLAS — 시작 페이지 · 레이아웃 정리 · 중복 제거
   기존 app.js 동작은 그대로 두고 렌더 결과만 다듬는다.
   =========================================================== */
import {guides} from './catalog.js';
import {lessons} from './lessons.js';
import {profile, purposes, directions} from './purposes.js';
import {annotations} from './move-reasons.js';
import {moves, pawnFacts, position} from './lessons.js';

document.documentElement.classList.add('atlas');

/* ---------- 1. 시작 페이지 (처음 들어올 때만) ---------- */
(function splash(){
  if (sessionStorage.getItem('atlasStarted') === '1') return;
  const el = document.createElement('div');
  el.className = 'atlas-splash on';
  el.innerHTML =
    '<img src="assets/start-bg.jpg" alt="" aria-hidden="true">' +
    '<span class="sc"></span>' +
    '<div class="in"><p class="k">Chess Opening Library</p>' +
    '<h1>Opening Atlas</h1><p class="ko">오프닝 아틀라스</p><span class="ln"></span>' +
    '<button type="button" id="atlas-start">START</button></div>' +
    '<p class="ft">목적을 이해하고, 다른 수에도 계획을 이어간다</p>';
  document.body.append(el);
  document.documentElement.classList.add('atlas-locked');
  const go = () => {
    sessionStorage.setItem('atlasStarted', '1');
    el.style.transition = 'opacity .5s ease';
    el.style.opacity = '0';
    document.documentElement.classList.remove('atlas-locked');
    setTimeout(() => el.remove(), 520);
  };
  el.querySelector('#atlas-start').addEventListener('click', go);
  addEventListener('keydown', e => {
    if (el.isConnected && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); go(); }
  });
})();

/* ---------- 2. 좌상단 로고는 항상 오프닝 선택 화면으로 ---------- */
(function brand(){
  const a = document.querySelector('header .brand');
  if (!a) return;
  a.setAttribute('href', '#home');
  const span = a.querySelector('span:not(.logo)');
  if (span) span.innerHTML = 'OPENING <b>ATLAS</b><small>체스 오프닝 라이브러리</small>';
})();

/* ---------- 3. 공통 도구 ---------- */
const PURPOSE = Object.fromEntries(purposes.map(([id, t]) => [id, t]));
const DIR = {
  activity: '먼저 전개하고 중앙을 연다',
  space:    '공간을 잡고 나중에 돌파한다',
  counter:  '상대 중앙을 키운 뒤 무너뜨린다',
  stable:   '단단히 두고 약점을 노린다',
  imbalance:'구조를 비뚤게 만들어 반격한다'
};
const TERMS = {
  '파일': '세로줄. a~h로 부르는 세로 8줄입니다.',
  '랭크': '가로줄. 1~8로 부르는 가로 8줄입니다.',
  '폰 돌파': '폰을 밀거나 교환해 막힌 길을 여는 것입니다.',
  '반열린': '내 폰은 없고 상대 폰만 남은 세로줄입니다.',
  '더블폰': '같은 세로줄에 내 폰이 둘 이상 겹친 상태입니다.',
  '거점': '상대 폰이 쫓아낼 수 없는, 내 말이 자리 잡기 좋은 칸입니다.',
  '템포': '한 수만큼의 시간. 상대를 움직이게 해 얻거나 잃습니다.'
};
const esc = s => String(s).replace(/[&<>"]/g, c => ({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c]));
const currentGuide = () => {
  const m = location.hash.match(/#opening\/([\w-]+)/);
  return m ? guides.find(g => g.id === m[1]) : null;
};

/* ---------- 4. 상세 화면 다듬기 ---------- */
function meta(g){
  const host = document.querySelector('#main .subtitle');
  if (!host || host.nextElementSibling?.classList.contains('atlas-meta')) return;
  const p = profile(g);
  const focus = p.focus.map(id => PURPOSE[id]).filter(Boolean).join(' · ');
  const paths = p.paths.map(id => DIR[id]).filter(Boolean).join(' / ');
  const el = document.createElement('div');
  el.className = 'atlas-meta';
  el.innerHTML =
    `<div><u>반수</u><b>${lessons[g.id].cases[0].line.trim().split(/\s+/).length}</b></div>` +
    `<div><u>난이도</u><b>${esc(g.level)}</b></div>` +
    `<div><u>이론량</u><b>${esc(g.theory)}</b></div>` +
    `<div><u>성향</u><b>${esc(g.style)}</b></div>` +
    `<div class="wide"><u>이 오프닝의 목적</u><b>${esc(focus)}<br>${esc(paths)}</b></div>`;
  host.after(el);
}

/* 수순 탭: 사용법 안내 박스를 없애고, 현재 수의 목적을 보드 아래로 */
function why(){
  const card = document.querySelector('.board-card');
  const body = document.getElementById('panel-body');
  if (!card || !body) return;
  let box = card.querySelector('.atlas-why');
  if (!box){
    box = document.createElement('div');
    box.className = 'atlas-why';
    card.append(box);
  }
  const call = body.querySelector(':scope > .callout');
  const isLine = document.querySelector('.tabs button.active')?.dataset.mode === 'line';
  if (!isLine || !call){ box.hidden = true; return; }
  box.hidden = false;
  const head = call.querySelector('strong')?.textContent.trim() || '';
  const p = call.querySelector('p')?.textContent.trim() || '';
  if (p){
    box.classList.remove('is-idle');
    box.innerHTML = `<u>${esc(head)}</u><p>${esc(p)}</p>`;
  } else {
    box.classList.add('is-idle');
    box.innerHTML = '<u>이 수의 목적</u><p>수를 넘기면 그 수를 두는 이유가 여기에 나옵니다.</p>';
  }
  call.hidden = true;                       /* 안내 박스 자체는 숨긴다 */
}

/* 상대 관련 두 블록을 하나로 합치고, 빈 진단 줄과 미평가 출처를 숨긴다 */
function tidy(){
  const main = document.getElementById('main');
  if (!main) return;

  /* 접힌 '상대는 무엇을 노리나요?' + 펼쳐진 '상대가 바꾸려는 것' → 한 블록 */
  const det = [...main.querySelectorAll('details')]
    .find(d => /상대는 무엇을 노리나요/.test(d.querySelector('summary')?.textContent || ''));
  if (det && !det.dataset.atlasMerged){
    const sib = det.nextElementSibling;
    const isCounter = sib && /상대가 바꾸려는 것/.test(sib.textContent || '');
    det.dataset.atlasMerged = '1';
    det.open = true;
    const sum = det.querySelector('summary');
    if (sum) sum.textContent = '상대의 계획';
    if (isCounter){
      const label = sib.querySelector('strong, b');
      if (label) label.textContent = '상대가 바꾸려 드는 수';
      det.append(sib);
    }
  }

  /* '없음'만 알려주는 진단 줄 숨김 */
  main.querySelectorAll('p, li, div').forEach(el => {
    if (el.children.length) return;
    const t = (el.textContent || '').trim();
    if (/^폰 없는 세로줄:\s*없음$/.test(t) || /^폰이 겹친 세로줄:\s*백 없음\s*\/\s*흑 없음$/.test(t)) el.hidden = true;
    else if (/^폰 없는 세로줄:/.test(t) || /^폰이 겹친 세로줄:/.test(t)){
      el.textContent = t.replace(/\s*\/?\s*[백흑] 없음/g, '').replace(/:\s*$/, '');
      if (/:\s*$/.test(el.textContent) || /^폰[^:]*:$/.test(el.textContent.trim())) el.hidden = true;
    }
  });

  /* 평가가 없는 출처(—)는 표시하지 않는다 */
  main.querySelectorAll('.tier-box').forEach(b => {
    if ((b.querySelector('b')?.textContent || '').trim() === '—') b.hidden = true;
  });
  const pair = main.querySelector('.tier-pair');
  if (pair && [...pair.children].every(c => c.hidden)) pair.closest('details')?.setAttribute('hidden', '');

  /* '대표' 반복 정리 + 긴 명령형 제목 정리 */
  const WORDS = [
    ['배치 후, 이렇게 플레이하세요', '이 구조에서 할 일'],
    ['오프닝 연구실', ''],
    ['대표 구조 선택', '구조 고르기'],
    ['현재 대표 수순의 구조', '기본 수순의 구조'],
    ['선택한 대표 배치 기준', '고른 구조 기준'],
    ['대표 수순', '기본 수순'],
    ['대표 배치', '기본 배치'],
    ['대표 예시', '기본 예시'],
    ['배치 후에는', '배치 후에 할 일'],
    ['대표 교환', '기본 수순의 교환'],
    ['대표 배치', '기본 배치'],
    ['만들고 싶은 장면', '목표 그림']
  ];
  const tw = document.createTreeWalker(main, NodeFilter.SHOW_TEXT);
  for (let n = tw.nextNode(); n; n = tw.nextNode()){
    let t = n.nodeValue;
    for (const [a, b2] of WORDS) if (t.includes(a)) t = t.split(a).join(b2);
    if (t !== n.nodeValue) n.nodeValue = t;
  }
  main.querySelectorAll('option').forEach(o => {
    for (const [a, b2] of WORDS) if (o.textContent.includes(a)) o.textContent = o.textContent.split(a).join(b2);
  });
  main.querySelectorAll('h2, h3, label, .section-heading, .mode-label').forEach(el => {
    if (el.children.length && !el.classList.contains('section-heading')) return;
    let t = el.textContent;
    if (!t) return;
    const n = t
      .replace('배치 후, 이렇게 플레이하세요', '이 구조에서 할 일')
      .replace('대표 구조 선택', '구조 고르기')
      .replace('현재 대표 수순의 구조', '기본 수순의 구조')
      .replace('선택한 대표 배치 기준', '고른 구조 기준')
      .replace('대표 수순 ·', '기본 수순 ·');
    if (n !== t) el.textContent = n;
  });
}

/* 용어에 점선 밑줄 + 설명 (본문 중간의 용어 설명 줄은 지운다) */
function terms(){
  const main = document.getElementById('main');
  if (!main) return;
  main.querySelectorAll('p, li').forEach(el => {
    if (/^파일\s*=\s*세로줄/.test((el.textContent || '').trim())) el.hidden = true;
  });
  const done = new Set();
  main.querySelectorAll('p, li, span, b, strong').forEach(el => {
    if (el.children.length || el.closest('.atlas-term')) return;
    for (const [k, v] of Object.entries(TERMS)){
      if (done.has(k)) continue;
      const i = el.textContent.indexOf(k);
      if (i < 0) continue;
      done.add(k);
      const t = el.textContent;
      el.textContent = '';
      el.append(document.createTextNode(t.slice(0, i)));
      const s = document.createElement('abbr');
      s.className = 'atlas-term'; s.title = v; s.textContent = k;
      el.append(s, document.createTextNode(t.slice(i + k.length)));
      break;
    }
  });
}

/* 다음에 볼 것 */
function next(g){
  const main = document.getElementById('main');
  if (!main || main.querySelector('.atlas-next')) return;
  const base = lessons[g.id]?.base;
  const near = guides.filter(x => x.id !== g.id &&
    (lessons[x.id]?.base === base || x.category === g.category)).slice(0, 3);
  if (!near.length) return;
  const el = document.createElement('section');
  el.className = 'atlas-next';
  el.innerHTML = '<p>이어서 볼 오프닝</p><div>' + near.map(x =>
    `<a href="#opening/${x.id}">${esc(x.name)}<small>${esc(x.category)}</small></a>`).join('') + '</div>';
  main.querySelector('.source-inline')?.before(el);
}

/* 실전 대응 탭: 세 단계로 접어 둔다 */
function research(){
  const body = document.getElementById('panel-body');
  if (!body || document.querySelector('.tabs button.active')?.dataset.mode !== 'free') return;
  const pack = (sel, label, open) => {
    const nodes = sel.map(s => body.querySelector(s)).filter(Boolean).filter(n => !n.closest('.atlas-step'));
    if (!nodes.length) return;
    const d = document.createElement('details');
    d.className = 'atlas-step'; d.open = !!open;
    const s = document.createElement('summary'); s.textContent = label;
    d.append(s);
    nodes[0].before(d);
    nodes.forEach(n => d.append(n));
  };
  const lab = body.querySelector('.research-input label');
  if (lab && !/^1 ·/.test(lab.textContent)) lab.textContent = '1 · ' + lab.textContent;
  pack(['.research-timeline', '.move-insight'], '2 · 지금 수의 의도와 기록', false);
  pack(['.position-checks', '#calculate', '#analysis-output', '.research-actions',
        'details.compact-detail'], '3 · 깊이 보기 — 엔진 계산과 기보', false);
}

/* 전략 탭: '이 구조에서 할 일' 전체를 패널 안으로 옮겨 탭 하나로 만든다 */
function strategyTab(){
  const panel = document.querySelector('.panel');
  const tabs  = panel?.querySelector('.tabs');
  const body  = document.getElementById('panel-body');
  const learn = document.getElementById('learning');
  if (!panel || !tabs || !body || !learn) return;

  if (!tabs.querySelector('[data-atlas-tab]')){
    const b = document.createElement('button');
    b.type = 'button'; b.dataset.atlasTab = 'plan'; b.textContent = '전략';
    tabs.insertBefore(b, tabs.children[1] || null);
    const dev = [...tabs.children].find(x => x.dataset.mode === 'free');
    if (dev) tabs.insertBefore(dev, b.nextSibling);   /* 수순 · 전략 · 대응 · 연습 */
    [...tabs.children].forEach(x => { if (x !== b) x.textContent =
      ({'수순 보기':'수순','직접 두기':'연습','실전 대응':'대응'})[x.textContent.trim()] || x.textContent; });
    b.addEventListener('click', () => show(true));
    tabs.addEventListener('click', e => { if (e.target !== b && e.target.closest('button')) show(false); });
  }
  if (!learn.dataset.atlasMoved){
    learn.dataset.atlasMoved = '1';
    panel.append(learn);
    learn.querySelector('.section-heading')?.remove();   /* 패널 제목과 중복 */
  }
  function show(on){
    const b = tabs.querySelector('[data-atlas-tab]');
    learn.hidden = !on;
    body.hidden = on;
    b.classList.toggle('active', on);
    if (on) [...tabs.children].forEach(x => { if (x !== b) x.classList.remove('active'); });
    document.querySelector('.atlas-why')?.toggleAttribute('hidden', on);
  }
  if (learn.hidden === undefined || (!learn.hidden && !body.hidden)) show(false);
}

/* 폰 구조 요약 표: 긴 단락 위에 핵심만 먼저 */
function facts(g){
  const learn = document.getElementById('learning');
  if (!learn || learn.querySelector('.atlas-facts')) return;
  const c = lessons[g.id]?.cases?.[0];
  if (!c) return;
  const rows = [];
  if (c.targets?.[0]) rows.push(['노리는 것', c.targets[0].replace(/^[백흑]:\s*/, '')]);
  if (c.ideas?.[0])   rows.push(['핵심 수단', c.ideas[0]]);
  if (!rows.length) return;
  const host = learn.querySelector('#case-content');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'atlas-facts';
  el.innerHTML = rows.map(([k, v]) => `<u>${esc(k)}</u><span>${esc(v)}</span>`).join('');
  host.prepend(el);
}

/* ---------- 5. 실행 ---------- */
let painting = false;
/* ---------- 8. 폰·기물 배치 긴 단락 → 표 ---------- */
function layout(){
  const det = [...document.querySelectorAll('#learning details.compact-detail')]
    .find(d => /폰[·・]기물 배치/.test(d.querySelector('summary')?.textContent || ''));
  if (!det || det.dataset.atlasTable) return;
  const col = det.querySelector('.structure-layout > div:last-child');
  if (!col) return;
  const rows = [];
  col.querySelectorAll(':scope > p').forEach(pEl => {
    const b = pEl.querySelector('b');
    if (b){
      const key = b.textContent.replace(/\s*은 이렇게$/, '').trim();
      const val = pEl.innerHTML.split(/<br\s*\/?>/i).slice(1).join(' ')
        .replace(/<[^>]+>/g, '').trim();
      if (val) rows.push([key === '폰' ? '폰 구조' : key, val.replace(/^[백흑]\s*:\s*/, '')]);
      return;
    }
    (pEl.innerHTML.split(/<br\s*\/?>/i)).forEach(frag => {
      const t = frag.replace(/<[^>]+>/g, '').trim();
      const m = t.match(/^(폰 없는 세로줄|폰이 겹친 세로줄)\s*:\s*(.+)$/);
      if (!m) return;
      const v = m[2].replace(/\s*\/?\s*[백흑] 없음/g, '').trim();
      if (v && v !== '없음') rows.push([m[1], v]);
    });
  });
  if (!rows.length) return;
  det.dataset.atlasTable = '1';
  const el = document.createElement('div');
  el.className = 'atlas-facts';
  el.innerHTML = rows.map(([k, v]) => `<u>${esc(k)}</u><span>${esc(v)}</span>`).join('');
  col.innerHTML = '';
  col.append(el);
}

/* ---------- 9. 홈: 목적 바를 실제 필터로 ---------- */
const pick = {focus: new Set(), path: new Set()};
function homeFilter(){
  const banner = document.getElementById('purpose-banner');
  const list = document.getElementById('library-results');
  if (!banner || (!list && !document.querySelector('.opening-carousel'))) return;

  if (!banner.dataset.atlasFilter){
    banner.dataset.atlasFilter = '1';
    banner.addEventListener('click', e => {
      const chip = e.target.closest('.purpose-chip');
      if (!chip || currentGuide()) return;
      if (!document.getElementById('library-results') && !document.querySelector('.opening-carousel')) return;
      e.preventDefault(); e.stopPropagation();
      const kind = chip.dataset.focus ? 'focus' : chip.dataset.path ? 'path' : null;
      if (!kind) return;
      const id = chip.dataset[kind];
      pick[kind].has(id) ? pick[kind].delete(id) : pick[kind].add(id);
      apply();
    }, true);
  }
  if (list && !list.dataset.atlasWatch){
    list.dataset.atlasWatch = '1';
    new MutationObserver(() => apply()).observe(list, {childList: true});
  }
  apply();

  function apply(){
    const banner = document.getElementById('purpose-banner');
    const list = document.getElementById('library-results');
    if (!banner || currentGuide()) return;
    chipState(banner);
    if (!list){ reel(); return; }

    let shown = 0;
    list.querySelectorAll('.card').forEach(card => {
      const id = (card.getAttribute('href') || '').split('/')[1];
      const g = guides.find(x => x.id === id);
      let ok = true;
      if (g){
        const pr = profile(g);
        if (pick.focus.size && ![...pick.focus].some(f => pr.focus.includes(f))) ok = false;
        if (ok && pick.path.size && ![...pick.path].some(f => pr.paths.includes(f))) ok = false;
      }
      card.hidden = !ok;
      if (ok) shown++;
    });

    const on = pick.focus.size + pick.path.size;
    const head = banner.querySelector('.purpose-heading strong');
    if (head) head.textContent = '목적으로 고르기';

    const h1 = document.querySelector('#main h1');
    if (h1) h1.textContent = '핵심 오프닝 ' + (on ? shown : list.querySelectorAll('.card').length) + '개';

    let reset = document.querySelector('#main .atlas-reset');
    if (on && !reset){
      reset = document.createElement('button');
      reset.className = 'atlas-reset';
      reset.type = 'button';
      reset.addEventListener('click', e => {
        e.preventDefault(); e.stopPropagation();
        pick.focus.clear(); pick.path.clear(); apply();
      }, true);
      h1?.after(reset);
    }
    if (reset){
      if (!on){ reset.remove(); }
      else {
        const names = [...pick.focus].map(i => PURPOSE[i])
          .concat([...pick.path].map(i => DIR[i])).filter(Boolean);
        reset.innerHTML = '<i>' + esc(names.join(' + ')) + '</i> 해제';
      }
    }

    let none = list.querySelector('.atlas-none');
    if (!shown && !none){
      none = document.createElement('div');
      none.className = 'empty atlas-none';
      none.textContent = '고른 목적에 맞는 오프닝이 없습니다. 조건을 줄여 보세요.';
      list.append(none);
    } else if (shown && none){ none.remove(); }
  }
}

function chipState(banner){
  banner.querySelectorAll('.purpose-chip').forEach(c => {
    const kind = c.dataset.focus ? 'focus' : c.dataset.path ? 'path' : null;
    const on = !!kind && pick[kind].has(c.dataset[kind]);
    c.classList.toggle('lit', on);
    c.setAttribute('role', 'button');
    c.setAttribute('tabindex', '0');
    c.setAttribute('aria-pressed', on ? 'true' : 'false');
  });
}
function hit(g){
  const pr = profile(g);
  if (pick.focus.size && ![...pick.focus].some(f => pr.focus.includes(f))) return false;
  if (pick.path.size && ![...pick.path].some(f => pr.paths.includes(f))) return false;
  return true;
}

/* ---------- 9b. 캐러셀도 같은 필터를 따른다 ---------- */
let lastDir = 1, reeling = false;
/* 화살표를 가로채지 않고, 이동이 끝난 뒤 조건에 안 맞으면 같은 방향으로 더 보낸다 */
function settle(){
  if (reeling) return;
  const card = document.getElementById('carousel-open');
  if (!card || !(pick.focus.size + pick.path.size)) return;
  const id = (card.getAttribute('href') || '').split('/')[1];
  const i = guides.findIndex(g => g.id === id);
  if (i < 0 || hit(guides[i])) return;
  const n = guides.length, d = lastDir < 0 ? -1 : 1;
  let j = i, step = 0;
  do { j = (j + d + n) % n; step++; } while (!hit(guides[j]) && step < n);
  if (!hit(guides[j])) return;
  const count = d < 0 ? ((i - j + n) % n) : ((j - i + n) % n);
  const btn = document.querySelector(d < 0 ? '.prev-opening' : '.next-opening');
  if (!btn || !count) return;
  reeling = true;
  for (let k = 0; k < count; k++) btn.click();
  reeling = false;
}
function reel(){
  const sec = document.querySelector('.opening-carousel');
  if (!sec) return;
  if (!sec.dataset.atlasReel){
    sec.dataset.atlasReel = '1';
    sec.addEventListener('click', e => {
      if (reeling) return;
      if (e.target.closest('.prev-opening')) lastDir = -1;
      else if (e.target.closest('.next-opening')) lastDir = 1;
    }, true);
  }
  const on = pick.focus.size + pick.path.size;
  let bar = sec.querySelector('.atlas-cfilter');
  if (!on){ bar?.remove(); return; }
  if (!bar){
    bar = document.createElement('div');
    bar.className = 'atlas-cfilter';
    sec.prepend(bar);
    bar.addEventListener('click', e => {
      const x = e.target.closest('[data-drop]');
      if (!x) return;
      const [kind, id] = x.dataset.drop.split(':');
      pick[kind].delete(id);
      const banner = document.getElementById('purpose-banner');
      if (banner) chipState(banner);
      lastDir = 1; reel();
    });
  }
  const n = guides.filter(hit).length;
  const tags = [...pick.focus].map(i => ['focus', i, PURPOSE[i]])
    .concat([...pick.path].map(i => ['path', i, DIR[i]]));
  const html = '<span class="atlas-cfilter-n">필터 ' + on + '</span>' +
    tags.map(([k, i, t]) => `<button type="button" data-drop="${k}:${i}">${esc(t)} <i>×</i></button>`).join('') +
    `<span class="atlas-cfilter-c">${guides.length}개 중 ${n}개</span>`;
  if (bar.dataset.sig !== html){ bar.dataset.sig = html; bar.innerHTML = html; }
  settle();
}

/* ---------- 10. 선택 화면 제목: 영문 주제목 + 한글 부제 ---------- */
const SIDE_EN = {'백': 'WHITE', '흑': 'BLACK'};
function carousel(){
  const h1 = document.getElementById('carousel-title');
  const cat = document.getElementById('carousel-category');
  const open = document.getElementById('carousel-open');
  if (!h1 || !cat || !open) return;
  const id = (open.getAttribute('href') || '').split('/')[1];
  const g = guides.find(x => x.id === id);
  if (!g || h1.dataset.atlasId === id) return;
  h1.dataset.atlasId = id;

  const [sideKo, firstMove] = (g.category || '').split(/\s*·\s*/);
  cat.textContent = [(SIDE_EN[sideKo] || sideKo || '').toUpperCase(), firstMove].filter(Boolean).join(' · ');
  h1.textContent = g.en || g.name;
  h1.classList.add('atlas-en');
  let ko = h1.nextElementSibling;
  if (!ko || !ko.classList.contains('atlas-ko')){
    ko = document.createElement('p');
    ko.className = 'atlas-ko';
    h1.after(ko);
  }
  ko.textContent = [g.name, sideKo].filter(Boolean).join(' · ');
}

/* ---------- 11. 흔한 실수 ---------- */
function misses(g){
  const host = document.querySelector('#main .essential-caution');
  if (!host || document.querySelector('.atlas-miss')) return;
  const seq = moves(g.line);
  const all = [];
  for (let n = 1; n <= seq.length; n++){
    const a = annotations.find(x => x.line.length === n && x.line.every((v, i) => v === seq[i]));
    if (a && a.ignore && !/둘 수 없습니다|달려 있습니다|달렸습니다/.test(a.ignore)){
      const no = Math.ceil(n / 2) + (n % 2 ? '.' : '...');
      all.push([no + ' ' + seq[n - 1], a.ignore]);
    }
  }
  /* 첫 한두 수는 어느 오프닝에나 같으므로 깊은 쪽 두 개를 쓴다 */
  const found = all.slice(-2);
  if (!found.length) return;
  const el = document.createElement('div');
  el.className = 'atlas-miss';
  el.innerHTML = '<u>여기서 놓치기 쉬운 것</u>' +
    found.map(([mv, t]) => `<div><b>${esc(mv)}</b><p>${esc(t)}</p></div>`).join('');
  host.after(el);
}

/* ---------- 12. 전략 탭: 백/흑 관점 전환 ---------- */
function sides(g){
  const learn = document.getElementById('learning');
  if (!learn || learn.querySelector('.atlas-side')) return;
  if (!g.white && !g.black) return;
  const host = learn.querySelector('#case-content');
  if (!host) return;
  const el = document.createElement('div');
  el.className = 'atlas-side';
  el.innerHTML =
    '<div class="atlas-switch" role="group" aria-label="관점 선택">' +
      '<button type="button" data-side="w">백으로 둘 때</button>' +
      '<button type="button" data-side="b">흑으로 둘 때</button>' +
    '</div><p></p>';
  const text = el.querySelector('p');
  const show = side => {
    el.querySelectorAll('button').forEach(b => {
      const on = b.dataset.side === side;
      b.classList.toggle('on', on);
      b.setAttribute('aria-pressed', on ? 'true' : 'false');
    });
    text.textContent = (side === 'w' ? g.white : g.black) || '기록된 계획이 없습니다.';
  };
  el.querySelectorAll('button').forEach(b =>
    b.addEventListener('click', () => show(b.dataset.side)));
  show(profile(g).side);
  host.prepend(el);
}

/* ---------- 13. 용어 정의는 ? 하나로 ---------- */
function glossary(){
  const box = document.querySelector('#purpose-banner .purpose-box');
  if (!box || box.dataset.atlasGloss) return;
  box.dataset.atlasGloss = '1';
  const mark = box.querySelector('.fold-mark');
  if (mark) mark.textContent = '?';
  const sum = box.querySelector('summary');
  if (sum) sum.title = '목적·방향 용어 설명 보기';
}

function paint(){
  if (painting) return;
  painting = true;
  try {
    const g = currentGuide();
    document.documentElement.classList.toggle('atlas-detail', !!g);
    if (g && document.querySelector('#main .title-row')){
      meta(g); strategyTab(); facts(g); terms(); next(g); misses(g); sides(g);
    }
    tidy(); layout();
    why(); research(); homeFilter(); carousel(); glossary();
  } catch (e) { /* 렌더 도중 호출돼도 화면을 막지 않는다 */ }
  painting = false;
}
const mo = new MutationObserver(() => requestAnimationFrame(paint));
mo.observe(document.getElementById('page') || document.body, {childList: true, subtree: true});
addEventListener('hashchange', () => setTimeout(paint, 60));
document.addEventListener('click', () => setTimeout(paint, 40), true);
paint();
