import {Chess} from './chess.js';
import {guides} from './guides.js?v=20261202-four-guides';
import {P} from './strategy.js?v=20261202-four-guides';
import {specs,exampleLines} from './strategy-map.js?v=20261202-four-guides';
import {overrides} from './strategy-overrides.js?v=20261202-four-guides';
import {annotations} from './move-reasons.js';
import {addKeyReasons} from './key-move-reasons.js?v=20261202-four-guides';
import {review} from './lesson-review.js?v=20261202-vienna';
import {extend} from './additional-cases.js';
import {addResponseLessons} from './response-lines.js';
export const moves=s=>s.replace(/\d+\.(\.\.)?/g,'').trim().split(/\s+/).filter(Boolean);
addKeyReasons(annotations);
export function position(line){const c=new Chess();for(const m of moves(line))c.move(m);return c;}
const prefs={quiet:['자연스러운 전개','중앙 기동과 전술의 균형'],scotch:['열린 중앙','빠른 기물 활동'],'french-chain':['폰 사슬 분석','공간과 반격의 균형'],'french-ex':['열린 파일','기물 배치의 작은 차이'],'iqp-white':['활동적인 중앙','구조 부담을 감수한 주도권'],'iqp-black':['활동과 구조의 교환','중앙 돌파'],qgd:['구조적 안정성','장기 중앙 계획'],carlsbad:['장기 약점 만들기','돌파 준비'],'open-sicilian':['불균형한 구조','능동적인 반격'],'sicilian-e6':['유연한 전개','중앙 해방'],'sicilian-e5':['활동으로 약점 보상','전초기지 싸움'],dragon:['공격 속도 계산','긴 대각선 전술'],maroczy:['공간 봉쇄','기물 기동'],caro:['안정성과 비숍 활동','중앙 해방'],'caro-adv':['공간 우위','비숍 배치와 중앙 수비'],'caro-ex':['안정된 중앙','자연스러운 기물 활동'],scandi:['명확한 중앙 구조','전개 템포 관리'],hyper:['상대 중앙에 반격','유연한 폰 돌파'],alekhine:['전진폰 공격','구조와 템포의 교환'],london:['안정된 기반','중앙과 왕측의 연결'],stonewall:['왕측 기물 공격','약한 칸 관리'],slav:['견고한 중앙','사슬 밖 비숍'],semi:['퀸측 활동','중앙 돌파 계산'],nimzo:['구조 선택','비숍 쌍과 나이트의 균형'],fianchetto:['긴 대각선 압박','중앙 선택의 유연성'],kid:['양 날개의 공격 경쟁','닫힌 중앙'],grunfeld:['중앙 집중 압박','구체적인 전술'],benoni:['비대칭 폰 다수','능동적인 날개 반격'],benko:['지속적인 파일 압박','장기적인 희생 보상'],dutch:['왕측 활동','킹 약화의 관리'],'gambit-white':['전개 템포','계산이 필요한 공격'],'gambit-black':['빠른 활동','희생의 보상 계산'],berlin:['퀸 없는 기물 활동','폰 다수와 비숍 쌍']};
export const theorySources=[
['Sicilian Defense','https://www.chess.com/openings/Sicilian-Defense'],['French Defense','https://www.chess.com/openings/French-Defense'],['Caro-Kann Defense','https://www.chess.com/openings/Caro-Kann-Defense'],['Italian Game','https://www.chess.com/openings/Italian-Game'],['Ruy Lopez','https://www.chess.com/openings/Ruy-Lopez-Opening'],['Queen’s Gambit Declined','https://www.chess.com/openings/Queens-Gambit-Declined'],['Nimzo-Indian Defense','https://www.chess.com/openings/Nimzo-Indian-Defense'],['King’s Indian Defense','https://www.chess.com/openings/Kings-Indian-Defense'],['Grünfeld Defense','https://www.chess.com/openings/Grunfeld-Defense'],['Benoni Defense','https://www.chess.com/openings/Benoni-Defense'],['Slav Defense','https://www.chess.com/openings/Slav-Defense'],['English Opening','https://www.chess.com/openings/English-Opening'],['Scotch Game','https://www.chess.com/openings/Scotch-Game'],['고립폰 구조','https://www.chess.com/terms/isolated-pawn-chess']
];
export const lessons=Object.fromEntries(specs.map(([id,base,summary,scope])=>{const g=guides.find(x=>x.id===id);if(!g||!P[base])throw Error('Missing lesson '+id);let fields={...P[base],...overrides[id]};return [id,{...fields,id,base,summary,scope,preferences:prefs[base],cases:[{label:'현재 대표 수순의 구조',line:g.line,...fields,scope}],references:refs(base)}];}));
function refs(base){let i=base.includes('sicilian')||['dragon','maroczy'].includes(base)?0:base.startsWith('french')?1:base.startsWith('caro')?2:base==='quiet'?3:base==='berlin'?4:base==='qgd'||base==='carlsbad'?5:base==='nimzo'?6:base==='kid'?7:base==='grunfeld'?8:base==='benoni'?9:base==='slav'||base==='semi'?10:base==='fianchetto'?11:base==='scotch'?12:13;return [theorySources[i]];}
review(lessons);
const add=(ids,base,label,line,scope,override={})=>{for(const id of ids.split(' '))lessons[id].cases.push({label,line:line||exampleLines[base],...P[base],scope,...override});};
add('french horwitz french-advance french-tarrasch french-winawer','french-chain','어드밴스 · c3 지지 사슬',null,'3.e5형입니다. 백 Nc3가 없어 c3폰으로 d4를 지킬 수 있습니다.');
add('french horwitz french-advance','french-ex','익스체인지 · 열린 e열',null,'양쪽 e폰이 교환된 대칭 구조이며 닫힌 사슬의 …f6 계획을 그대로 적용하지 않습니다.');
add('french french-tarrasch','iqp-black','타라시 · 교환 후 흑 고립 d폰','e4 e6 d4 d5 Nd2 c5 exd5 exd5 Ngf3 Nc6 Bb5 Bd6 O-O Nge7 dxc5 Bxc5','흑 c/e폰이 없어 d5가 실제 고립폰입니다. d2 나이트가 c1 비숍 전개를 막는 문제도 해결합니다.');
add('french french-winawer','french-chain','위나워 · 비숍 쌍과 더블 c폰',
  guides.find(g=>g.id==='french-winawer').line,
  '백 c2·c3 더블폰과 반열린 b파일, 백의 비숍 쌍을 확인합니다.', {
    ...overrides['french-winawer'],
    purpose:'흑은 …Bb4로 c3 나이트를 핀하고 교환해 백의 c폰 구조를 바꿉니다. 백은 비숍 쌍과 d4–e5 공간을 얻습니다.',
    structure:'백의 b폰이 c3에서 되잡아 c2·c3의 더블폰이 생겼습니다. c3폰은 d4를 받칩니다. 백의 b파일은 반열려 있고 흑의 c5폰은 d4를 압박합니다.',
    ideas:['c3폰은 d4를 받치지만 c2와 겹칩니다.', '백은 두 비숍과 반열린 b파일을 활용할 수 있습니다.', '흑은 …Nc6와 조건부 …Qa5로 d4·c3를 압박합니다.'],
    plans:[
      ['d4–e5 공간과 비숍 쌍','나이트와 비숍을 전개하고 킹 안전 확보','흑의 …cxd4에 대비해 d4를 지키고 조건부 a4 검토','반열린 b파일과 어두운 칸','중앙을 압박하는 흑 말 교환 검토','활동할 비숍 쌍 보존','비숍이 활동하는 안전한 중앙'],
      ['c5로 백 d4를 압박하는 구조','…Nc6와 킹 쪽 나이트 전개','…cxd4 또는 …f6의 타이밍 비교','d4·e5 사슬 및 c3','백의 중앙 지지 말 교환 검토','중앙 반격을 받치는 기물 보존','백 중앙에 압박을 가하는 배치'],
    ],
});
add('caro caro-classical caro-advance caro-exchange','caro-adv','어드밴스 · 사슬 밖 비숍',null,'…Bf5를 먼저 전개한 닫힌 중앙입니다.');
add('caro caro-classical caro-advance caro-exchange','caro-ex','교환형 · Bd3/c3',null,'백 c폰은 남아 있고 e폰이 사라졌습니다. 프렌치 교환형과 대칭성이 다릅니다.');
add('caro caro-classical caro-exchange','iqp-white','파노프 · 백 고립 d폰',null,'4.c4 뒤 c폰이 교환되어 백 d4는 실제 고립폰입니다.');
add('qgd queens-gambit closed-game indian','carlsbad','교환형 · 카를스바트',null,'cxd5 exd5 후 흑 …c6의 구조에서 b4–b5 소수 공격과 e4 확장을 비교합니다.');
add('qgd queens-gambit tarrasch','iqp-black','흑 고립 d폰 · 교환 완료',null,'흑 c/e폰 교환이 완료된 국면입니다.');
add('qga alapin','iqp-white','백 고립 d폰 · 활동 교과서',null,'같은 구조를 배우기 위한 파노프 예시입니다. 현재 오프닝의 강제 전환 수순이라는 뜻은 아닙니다.');
add('kings-indian','kid','클래시컬 · d5로 닫힌 중앙',null,'백 d5 이후에만 전형적인 백 퀸측/흑 왕측 계획이 적용됩니다.');
add('kings-indian','french-ex','교환형 · 열린 중앙','d4 Nf6 c4 g6 Nc3 Bg7 e4 d6 Nf3 O-O Be2 e5 dxe5 dxe5 Qxd8 Rxd8','퀸이 교환되고 백 d폰·흑 e폰이 없어 중앙이 열렸습니다. …f5 왕측 공격을 자동 적용하지 않습니다.',{structure:'백 e4/c4 대 흑 e5/c7이며 d열이 열렸고 퀸이 교환되었습니다. …dxe5로 온 흑 e5폰 때문에 g7 비숍의 대각선이 아직 막힐 수 있습니다. 중앙 룩 활동·d5 칸·안전한 킹의 활동이 느린 왕측 폰 공격보다 중요합니다.',pieces:['백: 중앙 나이트와 룩은 d5와 열린 d열을 다툽니다. 비숍은 실제 폰 장벽에 맞춰 활동 경로를 찾습니다.','흑: d8 룩이 열린 d열을 활용하며 g7 비숍은 e5 장벽을 해결해야 합니다. 나이트와 킹은 퀸 없는 중앙에서 활동을 찾습니다.']});
add('nimzo','nimzo','휘브너 · 더블 c폰',null,'…Bxc3 bxc3 뒤 백 c폰 손상이 실제로 생겼으며 흑 …d6–e5가 닫으면 나이트 봉쇄가 중요합니다.');
add('nimzo','nimzo','클래시컬 · 퀸으로 되잡기','d4 Nf6 c4 e6 Nc3 Bb4 Qc2 d5 a3 Bxc3+ Qxc3','백 퀸이 c3에서 되잡아 더블폰을 피하지만 퀸 이동에 템포를 썼습니다.',{structure:'백 c4–d4 폰이 유지되고 더블폰은 없습니다. 백은 비숍 쌍과 중앙 공간, 흑은 전개 템포와 …d5 안정성을 얻습니다. 백 e4, 흑 …c5가 구조를 바꿉니다.'});
add('sicilian sicilian-dragon','dragon','드래곤 · 유고슬라브 반대편 캐슬링',null,'백 장기·흑 단기 캐슬링이 실제 완료된 국면에서 양쪽 공격 속도를 비교합니다.');
add('sicilian-dragon','dragon','드래곤 · 같은 편 캐슬링','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 g6 Be2 Bg7 O-O O-O','양쪽 킹이 왕측입니다. 백의 h폰 공격은 자기 킹도 약화하므로 반대편 캐슬링의 폰 레이스를 복사하지 않습니다.',{plans:[['양쪽 왕측 킹·e4 공간','중앙 비숍·룩 전개','조건부 f4/e5, 킹 수비 확인','흑 중앙·왕측','강한 흑 중앙 수비 말 교환','자기 킹 수비 비숍 보존','중앙 활동이 받치는 공격'],['d6–g6와 c열','중앙 나이트·c열 룩 개선','…d5 준비','e4·퀸측','백 중앙 나이트 교환 검토','g7 비숍 보존','해방된 중앙과 c열 활동']]});
add('sicilian sicilian-accelerated','maroczy','마로치 · c4/e4 바인드',null,'c4가 d5를 추가 통제하는 공간 봉쇄형입니다.');
add('sicilian-accelerated','open-sicilian','액셀러레이티드 · Nc3형','e4 c5 Nf3 Nc6 d4 cxd4 Nxd4 g6 Nc3 Bg7 Be3 Nf6','백 c폰은 c2이며 마로치 바인드가 없습니다. …d6 없이 …d5 한 번에 돌파할 조건을 먼저 살핍니다.',{pieces:['백: c3/d4 나이트와 비숍이 중앙을 지지하며 흑의 빠른 …d5를 주의합니다.','흑: g7 비숍·c6/f6 나이트가 중앙 돌파를 지원하고 c열 룩이 반격 자원입니다.']});
add('sicilian sicilian-najdorf','sicilian-e5','나이도프 · Be3/e5형',guides.find(g=>g.id==='sicilian-najdorf').line,'d4 나이트를 밀고 d5 구멍을 감수하는 구조입니다.');
add('sicilian-najdorf','sicilian-e6','나이도프 · Bg5/e6형','e4 c5 Nf3 d6 d4 cxd4 Nxd4 Nf6 Nc3 a6 Bg5 e6 f4 Be7','d5를 e6폰으로 지킵니다. …e5형의 영구적인 d5 구멍이라고 설명하지 않습니다.');
add('sicilian sicilian-taimanov sicilian-kan sicilian-four','sicilian-e6','e6/Nc6 · 타이마노프',null,'나이트의 c6 전개와 …Qc7가 …d5를 지지합니다.');
add('scotch four-knights','scotch','스카치 · …Nf6와 미제스',null,'현재 백 e5, 흑 c6/c7 더블폰과 중앙 퀸이 있습니다. …Bc5형의 d4 나이트는 교환되었습니다.',{structure:'백 d폰·흑 e폰이 없어 백 e5가 공간 거점입니다. …bxc6 뒤 흑 c6/c7 더블폰이 생겨 c6가 …d5를 지원하며 구조 부담도 있습니다. 열린 b열·중앙 퀸 전술이 활동 보상입니다.',pieces:['백: d4 나이트는 c6에서 교환되었습니다. c1/f1 비숍·b1 나이트를 전개하고 e5를 지지해야 합니다.','흑: d5 나이트는 중앙 거점이며 열린 b열·퀸 중앙 압력이 더블폰 부담을 보상합니다.']});
add('berlin ruy','quiet','베를린 · d3 안티베를린','e4 e5 Nf3 Nc6 Bb5 Nf6 d3 d6 O-O Be7','퀸이 남고 폰이 교환되지 않았습니다. 베를린 엔드게임의 왕측 다수·더블 c폰이 없습니다.');
add('vienna-gambit','quiet','비엔나 · 조용한 Bc4','e4 e5 Nc3 Nf6 Bc4 Nc6 d3 Bc5 Nf3 d6 O-O','f폰이 f2에 남아 f열이 열리지 않았습니다. 비숍·나이트 전개 뒤 d4를 준비합니다.');
lessons.vienna.cases.push({...lessons['vienna-gambit'].cases[0],label:'비엔나 갬빗 · …d5 반격'});
add('vienna vienna-gambit','gambit-white','비엔나 갬빗 · …exf4 수락','e4 e5 Nc3 Nf6 f4 exf4 e5 Ng8 Nf3 d6 d4','백 e5–d4 공간과 흑 f4 여분 폰입니다. 백은 템포와 중앙을 얻지만 f열은 f4폰에 막힙니다.',{structure:'백 f폰과 흑 e폰이 교환되어 흑 f4폰이 남고 백 e5–d4 사슬이 공간을 얻습니다. 백은 폰 한 개의 비용과 전개 우위가, 흑은 f4 수비·중앙 반격이 중요합니다. …dxe5/…d5 가능성과 …Qh4+의 조건을 확인합니다.',pieces:['백: c3/f3 나이트가 중앙을 지원합니다. 비숍 전개·캐슬링으로 얻은 템포를 활동으로 바꿉니다. f열 룩은 흑 f4폰을 제거한 뒤 힘이 커집니다.','흑: g8 나이트는 후퇴해 다시 전개해야 합니다. 비숍·중앙 폰 반격으로 백 공간을 줄이며 킹 안전을 챙깁니다.']});
export function pawnFacts(c){const data={w:[],b:[]};for(const row of c.board())for(const x of row)if(x?.type==='p')data[x.color].push(x.square);const files=[...'abcdefgh'];const per=color=>{const own=data[color];const doubled=files.filter(f=>own.filter(s=>s[0]===f).length>1);const isolated=own.filter(s=>{const f=files.indexOf(s[0]);return !own.some(t=>Math.abs(files.indexOf(t[0])-f)===1)});return {pawns:own.sort(),doubled,isolated};};return {white:per('w'),black:per('b'),open:files.filter(f=>!data.w.concat(data.b).some(s=>s[0]===f)),semiWhite:files.filter(f=>!data.w.some(s=>s[0]===f)&&data.b.some(s=>s[0]===f)),semiBlack:files.filter(f=>!data.b.some(s=>s[0]===f)&&data.w.some(s=>s[0]===f))};}
export function moveReason(line,step){const seq=moves(line);if(!step)return null;const exact=annotations.find(a=>a.line.length===step&&a.line.every((v,i)=>v===seq[i]));if(exact)return exact;const before=position(seq.slice(0,step-1).join(' ')),m=before.move(seq[step-1]);const names={p:'폰',n:'나이트',b:'비숍',r:'룩',q:'퀸',k:'킹'};const after=before;let why=m.san.includes('O-O')?'킹을 안전한 곳으로 옮기고 룩을 연결합니다. 어느 파일을 쓸지는 폰 교환 이후 판단합니다.':m.captured?`${names[m.piece]}로 ${names[m.captured]}을 잡아 재료와 열린 선을 바꿉니다. 되잡기 후 폰 구조를 다시 확인합니다.`:m.piece==='p'?`${m.from}의 폰을 ${m.to}로 옮겨 공간과 통제 칸을 바꿉니다. 전진한 폰이 지키던 칸과 새로 약해진 칸도 확인합니다.`:`${names[m.piece]}를 ${m.from}에서 ${m.to}로 옮깁니다. 중앙 수비·공격 선·다음 돌파와 연결해 배치의 가치를 판단합니다.`;const opponent=m.color==='w'?'b':'w';const attacked=[];for(const row of after.board())for(const x of row)if(x?.color===opponent&&after.isAttacked(x.square,m.color))attacked.push(x.square);return {why,threat:after.isCheck()?'상대 킹이 체크를 받습니다. 체크 해소가 강제됩니다.':attacked.length?`현재 공격받는 상대 기물 칸: ${attacked.join(', ')}. 수비 여부에 따라 잡기가 성립하며, 이 수로 새로 만든 위협만을 뜻하지 않습니다.`:'체크나 공격받는 기물은 현재 보드에서 확인되지 않습니다. 폰 돌파와 배치 개선의 전략적 목적을 확인하세요.',ignore:after.isCheck()?'체크를 해결하지 않는 수는 둘 수 없습니다.':'직접 재료 위협의 성립은 상대 수비와 전술에 달립니다. 아래 대표 구조의 양쪽 계획으로 다음 대응을 판단하세요.'};}
extend(add,lessons);
addResponseLessons(add,lessons);
export function familyLesson(g){if(lessons[g.id])return lessons[g.id];const seq=moves(g.line),name=(g.en||g.name||'').toLowerCase().replaceAll('’',"'");let choices=guides.filter(x=>name.startsWith(x.en.toLowerCase().replaceAll('’',"'").replace('grünfeld','grunfeld')));if(!choices.length){const ids=seq[0]==='e4'?(seq[1]==='c5'?['sicilian']:seq[1]==='e6'?['french']:seq[1]==='c6'?['caro']:seq[1]==='e5'?['open-game']:[]):seq[0]==='d4'?(seq[1]==='d5'?['closed-game']:seq[1]==='Nf6'?['indian']:[]):[];choices=guides.filter(x=>ids.includes(x.id));}return choices.sort((a,b)=>b.en.length-a.en.length).map(x=>lessons[x.id])[0]||null;}
