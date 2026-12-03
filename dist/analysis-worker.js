import {replay,parseInfo,collectResult,toCandidate} from './uci.js?v=20261201-plan2';
import {SEARCH_MODES,planSearchMoves,rankContinuations} from './continuity.js?v=20261203-directions';
let engine=null,watchdog=null;
const merit=x=>x.scoreKind==='mate'?(x.score>0?100000-x.score:-100000-x.score):x.score;
self.onmessage=({data})=>{
 let finished=false;const settings=SEARCH_MODES[data.searchMode]||SEARCH_MODES.fast;
 const finish=result=>{if(finished)return;finished=true;clearTimeout(watchdog);engine?.terminate();engine=null;self.postMessage({id:data.id,...result,searchMode:data.searchMode||'fast'});};
 try{
  const {game,command}=replay(data.fen,data.history),groups=new Map(),extra=new Map(),expected=Math.min(5,game.moves().length);
  if(game.isGameOver()){finish({fen:data.fen,depth:0,nodes:0,candidates:[],terminal:'종료'});return;}
  let phase='main',base=null,targets=[];
  const complete=()=>{
   let result=base;
   if(targets.length){
    const depth=[...groups.keys()].filter(d=>extra.get(d)?.size===targets.length&&groups.get(d).size===expected).sort((a,b)=>b-a)[0];
    if(depth){const main=collectResult(data.fen,new Map([[depth,groups.get(depth)]]),expected,null),pool=[...main.candidates,...[...extra.get(depth).values()].map(x=>toCandidate(data.fen,x))];result={...main,nodes:base.nodes+Math.max(...[...extra.get(depth).values()].map(x=>x.nodes)),candidates:[...new Map(pool.map(x=>[x.san,x])).values()].sort((a,b)=>merit(b)-merit(a))};}
    else result={...base,comparisonIncomplete:true};
   }
   finish(data.context?rankContinuations(result,data.context):result);
  };
  engine=new Worker(new URL('./engine/stockfish-19-lite-single.js',import.meta.url));
  watchdog=setTimeout(()=>finish({fen:data.fen,error:'탐색이 지연되었습니다. 다시 시도하세요.'}),settings.mainMs+settings.planMs+20000);
  engine.onerror=()=>finish({fen:data.fen,error:'Stockfish를 불러오지 못했습니다.'});
  engine.onmessage=({data:message})=>{if(finished)return;for(const raw of String(message).split('\n')){const line=raw.trim();
   if(line==='uciok'){engine.postMessage('setoption name Hash value 32');engine.postMessage('setoption name MultiPV value '+expected);engine.postMessage('isready');}
   else if(line==='readyok'){engine.postMessage(command);engine.postMessage(`go movetime ${settings.mainMs}`);}
   else if(line.startsWith('info ')){const info=parseInfo(line);if(info){const store=phase==='main'?groups:extra;if(!store.has(info.depth))store.set(info.depth,new Map());store.get(info.depth).set(info.rank,info);}}
   else if(line.startsWith('bestmove ')){try{
    if(phase==='main'){
     base=collectResult(data.fen,groups,expected,line.split(' ')[1]);
     targets=planSearchMoves(data.fen,data.context,data.planMove).filter(s=>!base.candidates.some(x=>x.san===s));
     if(targets.length&&base.depth>0){phase='plan';self.postMessage({id:data.id,fen:data.fen,phase:'plan-check'});engine.postMessage('setoption name MultiPV value '+targets.length);engine.postMessage(command);const uci=targets.map(s=>{const m=game.moves({verbose:true}).find(x=>x.san===s);return m.from+m.to+(m.promotion||'');});engine.postMessage(`go depth ${base.depth} movetime ${settings.planMs} searchmoves ${uci.join(' ')}`);}
     else complete();
    }else complete();
   }catch{finish({fen:data.fen,error:'응수와 구조 후보 비교를 완료하지 못했습니다. 다시 탐색하세요.'});}}
  }};engine.postMessage('uci');
 }catch{finish({fen:data.fen,error:'현재 국면을 확인하지 못했습니다.'});}
};
