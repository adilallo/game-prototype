// The map folds identical text into a single vertex. Route keys stay on
// the vertex so that a shared line keeps all its incoming and outgoing uses.
function narrativeGraph(populate,prototype){
  const nodes=[],edges=[],groups=[],ids=new Map(),texts=new Map(),links=[];
  const roles={voice:'Voice',you:'Player',system:'System assistant',road:'On the road',note:'Notebook',rule:'Navigation',boon:'Boon',body:'In this body',action:'Action'};
  const names=['Mask','Ghost','Glitch','Occult'];

  function group(id,title,part,row){
    groups.push({id,title,part,row,nodes:[]});
    return id;
  }
  function add(section,col,id,role,text,tag=''){
    if(typeof text!=='string'||!text.trim()||!roles[role])throw Error('Invalid line '+id);
    text=text.trim();
    let n=texts.get(text);
    if(!n){
      n={id,text,role,section,col,uses:[],incoming:[],outgoing:[]};
      nodes.push(n);texts.set(text,n);
      groups.find(g=>g.id===section).nodes.push(n);
    }
    if(ids.has(id)&&ids.get(id)!==n)throw Error('Conflicting id '+id);
    if(!ids.has(id))n.uses.push({id,section,role,tag});
    ids.set(id,n);
    return id;
  }
  function tie(a,b,why='Reply',kind='line'){
    for(const from of [a].flat())for(const to of [b].flat())links.push({from,to,why,kind});
  }
  function pair(section,col,id,[q,a],role='voice',tag=''){
    add(section,col,id,'you',q,tag);
    add(section,col+1,id+'.a',role,a,tag);
    tie(id,id+'.a',role==='road'?'Observation':'Answer');
    return id;
  }
  populate({add,group,tie,pair,ids,names});
  if(prototype)prototype({add,group,tie,pair,ids,names});
  const unique=new Map();
  for(const {from,to,why,kind} of links){
    const a=ids.get(from),b=ids.get(to);
    if(!a||!b)throw Error('Missing connection '+from+' → '+to);
    const key=JSON.stringify([a.id,b.id]);
    let edge=unique.get(key);
    if(!edge){
      edge={a,b,kind,conditions:[]};unique.set(key,edge);
      a.outgoing.push(edge);b.incoming.push(edge);edges.push(edge);
    }
    if(!edge.conditions.includes(why))edge.conditions.push(why);
  }
  return {nodes,edges,groups,ids,roles};
}
if(typeof module!=='undefined')module.exports=narrativeGraph;
