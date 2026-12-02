import {Chess} from './chess.js';
import {guides} from './catalog.js?v=20261202-branches';
import {repertoire} from './study-lines.js?v=20261202-sync';

const links = [
  {from:'vienna',side:'w',trigger:4,to:'philidor',line:'e4 e5 Nc3 d6 Nf3 Nf6 d4'},
  {from:'vienna',side:'w',trigger:4,to:'vienna',line:'e4 e5 Nc3 Bc5 Bc4 Nc6 d3 Nf6'},
  {from:'english',side:'w',trigger:2,to:'qgd',line:'c4 e6 d4 d5'},
  {from:'english',side:'w',trigger:2,to:'slav',line:'c4 c6 d4 d5'},
  {from:'reti',side:'w',trigger:2,to:'sicilian',line:'Nf3 c5 e4'},
  {from:'qgd',side:'b',trigger:3,to:'london',line:'d4 d5 Bf4 Nf6'},
  {from:'sicilian',side:'b',trigger:3,to:'closed-sicilian',line:'e4 c5 Nc3 Nc6 g3'},
  {from:'french',side:'b',trigger:3,to:'french',line:'e4 e6 Nc3 d5 d4'},
];

export const boardKey = fen => fen.split(' ').slice(0,4).join(' ');
const guidesById = new Map(guides.map(guide=>[guide.id,guide]));
const notation = (san,ply) => Math.floor(ply/2)+1+(ply%2?'…':'.')+san;

export const guideLinks = links.map(({from,side,trigger,to,line})=>{
  const guide=guidesById.get(to);
  const moves=line.split(' ');
  const source=new Chess();
  const frames=moves.map(san=>boardKey(source.move(san).after));
  const final=frames.at(-1);
  const options=[...repertoire(guide,side).entries()];
  options.sort((a,b)=>Number(b[1].studyCase.line===guide.line)-Number(a[1].studyCase.line===guide.line));
  for(const [index,entry] of options){
    const destination=new Chess();
    for(const [ply,san] of entry.line.entries()){
      if(boardKey(destination.move(san).after)===final){
        return {from,side,trigger,guide,moves,frames,index,ply:ply+1,entry};
      }
    }
  }
  throw Error('No matching guide position: '+line);
});

export function followUpLinks(fen,sourceId,side){
  const current=boardKey(fen);
  return guideLinks.flatMap(link=>{
    if(link.from!==sourceId||link.side!==side)return [];
    const at=link.frames.indexOf(current)+1;
    if(at<link.trigger)return [];
    const follow=link.moves.slice(at);
    const conditions=follow.flatMap((san,i)=>(at+i)%2===(side==='w'?1:0)?[notation(san,at+i)]:[]);
    const text=conditions.length?'상대가 '+conditions.join(' → ')+'를 두면 합류':follow.length?'내가 '+notation(follow[0],at)+'를 두면 합류':'같은 국면에 도착';
    return [{...link,move:link.moves[at-1],follow,conditions,text}];
  });
}

export function activeGuideLinks(position,sourceId,side,reference){
  const played=position.history();
  if(played.every((san,i)=>san===reference[i]))return [];
  return followUpLinks(position.fen(),sourceId,side).map(route=>({...route,prefix:played,kind:'guide-link'}));
}
