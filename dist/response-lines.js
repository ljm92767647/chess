// Each entry starts at the opponent's actual move. A longer line shows where it can lead.
export const responseLines = {
  vienna: {id:'vienna',side:'w',ply:4,label:'맥스 랑게 · 2…Nc6',line:'e4 e5 Nc3 Nc6 Bc4 Nf6 d3 Bc5 Nf3 d6 O-O'},
  berlin: {id:'ruy',side:'w',ply:8,label:'베를린 · 4…Nxe4',line:'e4 e5 Nf3 Nc6 Bb5 Nf6 O-O Nxe4 d4 Nd6 Bxc6 dxc6 dxe5 Nf5 Qxd8+ Kxd8'},
  caroExchange: {id:'caro-exchange',side:'b',ply:3,label:'카로칸 · Nf3부터 교환형',line:'e4 c6 Nf3 d5 exd5 cxd5 d4 Nc6 Bd3 Nf6 c3 Bg4'},
  caroD3: {id:'caro-exchange',side:'b',ply:5,label:'카로칸 · Nf3 뒤 d3',line:'e4 c6 Nf3 d5 d3 Bg4 Be2 Nd7 O-O e6 Nbd2 Ngf6'},
  london: {id:'london',side:'b',ply:3,label:'빠른 런던 · …d5와 …c5',line:'d4 Nf6 Bf4 d5 e3 c5 c3 Nc6 Nf3 Bf5 Nbd2 e6'},
  english: {id:'english',side:'b',ply:1,label:'잉글리시 · …c5 대칭형',line:'c4 c5 Nc3 Nc6 g3 g6 Bg2 Bg7 Nf3 Nf6 O-O O-O'},
  reti: {id:'reti',side:'b',ply:1,label:'1.Nf3 대응 · …d5',line:'Nf3 d5 g3 Nf6 Bg2 e6 O-O Be7 d3 O-O'},
  retiQgd: {id:'qgd',side:'b',ply:3,label:'1.Nf3 → 퀸즈 갬빗 거절',line:'Nf3 d5 d4 Nf6 c4 e6 Nc3 Be7 Bg5 O-O e3'},
  retiSlav: {id:'slav',side:'b',ply:5,label:'1.Nf3 → 슬라브',line:'Nf3 d5 c4 c6 d4 Nf6 Nc3 dxc4 a4 Bf5'},
};

export function addResponseLessons(add,lessons) {
  const put = (route,base,scope,fields={}) => {
    const {label,line,scope:oldScope,...strategy}=fields;
    add(route.id,base,route.label,route.line,scope,{...strategy,response:true});
  };
  const {vienna,berlin,caroExchange,caroD3,london,english,reti,retiQgd,retiSlav}=responseLines;
  put(vienna,'quiet','흑의 …Nc6가 먼저 나와도 같은 조용한 비엔나 배치에 합류합니다.',lessons.vienna.cases[0]);
  put(berlin,'berlin','4…Nxe4 뒤 5.d4로 중앙을 열고 퀸 교환형에 들어가는 예시입니다.',{
    purpose:'백은 캐슬링으로 룩을 활성화한 뒤 d4로 중앙을 열어 폰을 되찾습니다. 흑은 퀸 교환 뒤 비숍 쌍과 킹 활동을 활용합니다.',
    structure:'백은 e5와 왕측 폰 다수가 있고, 흑은 c6·c7 더블폰과 비숍 쌍이 있습니다. 흑 킹은 d8에서 퀸을 되잡아 캐슬링 권리가 없습니다.',
    pieces:['백은 남은 c1 비숍과 b1 나이트를 전개하고 d열에 룩을 둡니다.','흑은 비숍 쌍을 열고 f5 나이트로 중앙과 e3을 통제합니다.'],
    targets:['백: 열린 d열의 진입 칸과 흑 c폰.','흑: 백 e5와 d열 진입 칸.'],
    counters:['흑의 …Be6는 열린 대각선을 확보하고 백의 d열 침투를 견제합니다.','백의 Rd1+는 흑 킹의 위치를 바꾸며 d열 활동을 얻습니다.'],
    plans:[['퀸 없는 e5 중심과 왕측 다수','Nc3와 Bf4로 전개하고 룩을 d열에 연결','f4는 e5 수비와 흑 비숍이 열릴 조건을 보고 결정','열린 d열과 흑 c폰','활동적인 흑 나이트나 룩 교환 검토','e5를 받치는 기물 유지','e5가 지지되고 왕측 다수가 전진할 수 있는 엔드게임'],['비숍 쌍·c6/c7 더블폰','…Ke8로 킹을 정리하고 …Be7·…Be6로 전개','…h5 또는 중앙 교환의 타이밍 검토','백 e5와 d열 진입 칸','침투하는 백 룩이나 나이트 교환 검토','활동할 비숍 쌍 유지','비숍이 열린 선에서 왕측 다수를 제어하는 엔드게임']],
  });
  put(caroExchange,'caro-ex','Nf3을 먼저 두어도 교환과 전개를 거치면 카로칸 교환형에 합류합니다.',lessons.caro.cases.find(c=>c.label.startsWith('교환형')));
  put(caroD3,'caro','백이 d3로 e4를 받쳐 중앙 교환을 미루는 경우입니다.',{
    purpose:'흑은 d5로 공간을 잡고 c8 비숍을 g4로 꺼낸 뒤 …e6로 중앙을 받칩니다.',
    structure:'백 d3·e4 대 흑 c6·d5·e6입니다. 흑 비숍은 폰 사슬 바깥의 g4에 있고, 백은 e4를 지지하며 전개합니다.',
    pieces:['백 e2 비숍과 f3·d2 나이트가 킹과 e4를 돕습니다.','흑 g4 비숍이 백 f3 나이트를 압박합니다. f8 비숍 전개가 남아 있습니다.'],
    targets:['백: 흑 d5와 중앙 확장.','흑: 백 e4를 압박하고 중앙을 교환할 시점 찾기.'],
    counters:['백이 Re1로 e4를 더 지키면 흑은 비숍 전개와 캐슬링부터 봅니다.','흑이 …dxe4를 두면 백은 되잡기 뒤 열린 파일을 확인합니다.'],
    plans:[['d3가 e4를 받치는 중앙','Re1과 Nbd2로 e4를 지지','여건에 따라 d4 또는 e5 준비','흑 d5','e4를 압박하는 흑 말 교환 검토','중앙을 받치는 기물 유지','킹이 안전하고 중앙을 넓힐 수 있는 배치'],['c6·d5·e6와 사슬 밖 비숍','…Bd6와 캐슬링으로 마무리','…dxe4 또는 …e5 검토','백 e4','중앙 압박을 막는 백 기물 교환 검토','g4 비숍을 교환할 때 되잡기 구조 확인','중앙을 유지하거나 교환 후 열린 선을 쓰는 배치']],
  });
  put(london,'london','백이 Bf4를 서두르면 흑은 …d5와 …c5로 d4를 압박합니다.',{
    purpose:'흑은 런던의 d4 기반에 즉시 도전하고 c8 비숍을 사슬 밖으로 꺼냅니다.',
    structure:'백 c3–d4–e3 피라미드에 흑 d5·c5가 맞섭니다. 백 c3은 d4를 받치고 흑 c5는 그 기초를 겨눕니다.',
    pieces:['백 f4 비숍은 e5를 보고, d2와 f3 나이트는 중앙을 지킵니다.','흑 f5 비숍은 사슬 밖에 있고 c6 나이트는 d4에 압력을 보탭니다.'],
    targets:['백: e5 거점과 e4 돌파.','흑: d4 폰을 압박하고 교환 뒤 열린 파일을 차지합니다.'],
    counters:['백이 Bd3로 흑 f5 비숍의 교환을 제안할 수 있습니다.','흑의 …cxd4에 백은 c폰과 e폰 중 어느 쪽으로 되잡을지 비교합니다.'],
    plans:[['c3–d4–e3 기반','Bd3 또는 Be2로 전개하고 캐슬링','d4 수비 뒤 e4를 준비','중앙 e5 칸','조건에 따라 f5 비숍 교환','d4를 지키는 기물 유지','중앙 돌파가 가능한 안정된 배치'],['d5·c5의 중앙 압박과 f5 비숍','…Bd6 또는 …Be7과 캐슬링','…cxd4 시 백의 되잡기와 열린 파일 비교','백 d4','d4를 지원하는 기물 교환 검토','중앙 활동을 뒷받침하는 말 유지','d4와 열린 중앙에 압력을 유지하는 배치']],
  });
  put(english,'fianchetto','대칭 배치에서 한 템포의 차이와 d폰 돌파 타이밍을 비교합니다.',{
    purpose:'흑은 …c5로 d4를 통제하고 …Nc6·…Bg7로 중앙 돌파에 대비합니다.',
    structure:'백 c4·g3 대 흑 c5·g6입니다. 캐슬링 뒤에도 d/e폰은 출발 칸에 남아 있어 d4·…d5가 구조를 바꿉니다.',
    pieces:['백 g2 비숍과 c3 나이트가 d5를 겨눕니다.','흑 g7 비숍과 c6 나이트가 d4를 겨눕니다.'],
    targets:['백: d5와 폰 교환 뒤 열린 파일.','흑: 백 d4 돌파와 그 뒤 생기는 중앙 칸.'],
    counters:['백이 d4를 밀면 흑은 …cxd4 뒤 되잡을 말을 확인합니다.','흑의 …d5가 가능하면 백은 cxd5와 중앙 통제를 비교합니다.'],
    plans:[['c4가 d5를 통제하는 대칭','룩과 c1 비숍의 배치 결정','d4 교환 뒤 되잡을 말과 중앙 칸을 확인','d5와 열린 파일','중앙을 장악한 흑 말 교환 검토','g2 비숍의 긴 대각선 활용','선수 템포를 중앙 활동으로 바꾼 국면'],['c5가 d4를 통제하는 대칭','룩을 연결하고 c8 비숍의 전개로를 선택','백 d4에 …cxd4, 조건이 맞으면 …d5 검토','d4와 백 중앙','백의 강한 중앙 말을 교환할지 검토','g7 비숍과 중앙 수비 유지','균형 있는 중앙과 활동하는 기물']],
  });
  put(reti,'qgd','백이 g3로 전개하면 흑은 d5를 유지합니다. 백이 c4와 d4를 갖추면 퀸즈 갬빗 거절이나 슬라브를 검토합니다.',{
    purpose:'흑은 …d5로 중앙을 차지하고 백이 d4와 c4 중 무엇을 고르는지 확인하며 전개합니다.',
    structure:'백 d3·g3 대 흑 d5·e6입니다. 백 c폰은 아직 c2에 있으며 g2 비숍이 중앙을 바라봅니다.',
    pieces:['백 g2 비숍은 긴 대각선에서 중앙을 보고 Nbd2로 e4를 지원할 수 있습니다.','흑 c8 비숍은 아직 e6폰의 영향을 받습니다. …b6 뒤 b7 또는 중앙 교환을 살핍니다.'],
    targets:['백: 흑 d5 기초와 중앙 돌파.','흑: d5를 지키고 백 e4 또는 c4에 반응.'],
    counters:['백의 d4와 c4가 함께 나오면 퀸즈 갬빗 계열을 검토합니다.','백이 e4를 두면 흑은 …dxe4로 교환할지 공간을 유지할지 판단합니다.'],
    plans:[['d3와 g2 피안케토','Nbd2와 룩으로 중앙을 받치기','조건에 따라 e4 또는 c4','흑 d5','중앙 압박을 막는 흑 말 교환 검토','g2 비숍 유지','유연한 중앙 확장'],['d5·e6와 단기 캐슬링','…c5 또는 …b6 뒤 c8 비숍을 전개','백 e4에 …dxe4, 백 c4엔 …c5 조건 검토','백의 중앙 돌파 지점','기물 교환 후 d5의 수비 확인','중앙을 떠받치는 말 유지','공간을 유지하며 열린 선을 확보']],
  });
  put(retiQgd,'qgd','백 d4와 c4, 흑 d5와 e6가 갖춰지면 기존 퀸즈 갬빗 거절 국면에 합류합니다.',lessons.qgd.cases[0]);
  put(retiSlav,'slav','…c6로 d5를 받친 뒤 백 d4가 나오면 기존 슬라브 국면에 합류합니다.',lessons.slav.cases[0]);
}
