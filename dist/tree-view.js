import {guides} from './catalog.js?v=20261202-branches';
import {canSwitchSide,defaultSide} from './playing-side.js?v=20261202-branches';
import {repertoire} from './study-lines.js?v=20261202-sync';
import {treeEntries} from './tree-entries.js';
import {responseLines} from './response-lines.js';
import {guideLinks} from './guide-links.js?v=20261203-links';

const byId=new Map(guides.map(guide=>[guide.id,guide]));
const groups={e4:'킹 폰',d4:'퀸 폰',c4:'잉글리시',Nf3:'나이트 전개',b3:'퀸사이드 피앙케토',f4:'버드 오프닝'};
const node=()=>({children:new Map(),links:[]});

function addPath(root,line,link){
  let branch=root;
  for(const san of line){
    if(!branch.children.has(san)) branch.children.set(san,node());
    branch=branch.children.get(san);
  }
  branch.links.push(link);
}

export function treeForSide(side){
  const root=node();
  for(const {id,line} of treeEntries){
    const guide=byId.get(id);
    if(!guide || (defaultSide(guide)!==side&&!canSwitchSide(guide)))continue;
    const sequence=line.split(' ');
    const options=repertoire(guide,side);
    const index=options.findIndex(entry=>sequence.every((san,i)=>san===entry.line[i]));
    const url=index<0?'#opening/'+id+'?side='+side:'#opening/'+id+'?'+new URLSearchParams({side,line:index,ply:sequence.length});
    addPath(root,sequence,{name:guide.name,url});
  }
  for(const route of Object.values(responseLines)){
    if(route.side!==side)continue;
    const line=route.line.split(' ');
    const index=repertoire(byId.get(route.id),side).findIndex(entry=>entry.label===route.label);
    if(index<0)throw Error('Missing tree entry: '+route.label);
    const end=route.id==='qgd'||route.id==='slav'?6:route.ply+1;
    const url='#opening/'+route.id+'?'+new URLSearchParams({side,line:index,ply:end});
    addPath(root,line.slice(0,end),{name:route.label,url});
  }
  for(const link of guideLinks){
    if(link.side!==side)continue;
    const query=new URLSearchParams({side,line:link.index,ply:link.ply,prefix:link.moves.join(' ')});
    addPath(root,link.moves,{name:link.guide.name+'에 합류',url:'#opening/'+link.guide.id+'?'+query});
  }
  return root;
}

export function renderTree(host,side){
  const title=side==='w'?'오프닝 트리':'디펜스 트리';
  const titleRow=document.createElement('div');
  titleRow.className='tree-title';
  titleRow.innerHTML='<h1></h1><div class="tree-legend"><span class="tree-mine">내 수</span><span class="tree-opponent">상대 수</span></div>';
  titleRow.querySelector('h1').textContent=title;
  const branches=document.createElement('div');
  branches.className='tree-groups';
  host.replaceChildren(titleRow,branches);

  function move(san,ply){
    const mark=document.createElement('span');
    const color=ply%2?'b':'w';
    mark.className='tree-move '+(color===side?'tree-mine':'tree-opponent');
    mark.textContent=Math.floor(ply/2)+1+(color==='w'?'.':'…')+san;
    return mark;
  }
  function links(branch,parent){
    for(const {name,url} of branch.links){
      const a=document.createElement('a');
      a.className='tree-guide';
      a.href=url;
      a.textContent=name;
      parent.append(a);
    }
  }
  function children(branch,ply){
    const list=document.createElement('ul');
    list.className='tree-branches';
    for(const [san,child] of branch.children){
      const item=document.createElement('li');
      const row=document.createElement('div');
      row.className='tree-row';
      row.append(move(san,ply));
      let end=child;
      let nextPly=ply+1;
      while(end.links.length===0 && end.children.size===1){
        const [next,nextBranch]=end.children.entries().next().value;
        row.append(move(next,nextPly++));
        end=nextBranch;
      }
      links(end,row);
      item.append(row);
      if(end.children.size)item.append(children(end,nextPly));
      list.append(item);
    }
    return list;
  }
  const root=treeForSide(side);
  for(const san of new Set([...Object.keys(groups),...root.children.keys()])){
    const branch=root.children.get(san);
    if(!branch)continue;
    const section=document.createElement('details');
    section.className='tree-group';
    section.open=san==='e4';
    const summary=document.createElement('summary');
    summary.append(move(san,0),document.createTextNode(groups[san]??'그 밖의 첫 수'));
    const contents=document.createElement('div');
    contents.className='tree-group-content';
    links(branch,contents);
    if(branch.children.size) contents.append(children(branch,1));
    section.append(summary,contents);
    branches.append(section);
  }
}
