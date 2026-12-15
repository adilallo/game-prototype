// Standalone dialogue model. A track ending scores one point. A connection
// remembers two tracks and shapes the next opening without scoring.
const tracks=['Mask','Ghost','Glitch','Occult'];
const all=[0,1,2,3];
const LINK='link';
const fresh=()=>({counts:[0,0,0,0],held:[],history:[],capacity:3});
const shapes={
  brief:       {length:1,weight:10,label:'Brief exchange'},
  simple:      {length:2,weight:25,label:'Simple branch'},
  extended:    {length:3,weight:30,label:'Extended branch'},
  return:      {length:3,weight:15,label:'Return'},
  deep:        {length:4,weight:10,label:'Deeper exploration'},
  intersection:{length:4,weight:10,label:'Intersection'},
  converge:    {length:2,weight:0,label:'First boon'}
};

// A one-reply conversation is already at its final choice.
function finalChoices(state,path,choices){
  if(!state.held.length)return choices;
  const open=all.filter(t=>!state.held.includes(t));
  const active=choices.filter(t=>open.includes(t));
  if(active.length>=2)return active;
  const previous=state.history.findLast(h=>h.route.length===path.length+1 &&
    path.every((t,i)=>t===h.route[i]));
  // Fill gaps with unseen endings, then tracks touched in this conversation.
  const rank=t=>Number(path.includes(t))+2*Number(previous && !previous.endings.includes(t));
  const missing=open.filter(t=>!active.includes(t)).sort((a,b)=>rank(b)-rank(a));
  return [...active,...missing.slice(0,2-active.length)];
}

function deal(state,version){
  if(state.held.length===tracks.length)return {form:'complete',length:0,branches:{}};
  let n=version>>>0;
  for(const h of state.history){
    for(const t of h.route) n=Math.imul(n^(t+1),16777619);
    n=Math.imul(n^(h.link?8:7),16777619);
  }
  function draw(){
    n=(n+0x9e3779b9)>>>0;
    let z=Math.imul(n^(n>>>16),0x21f0aaad);
    z=Math.imul(z^(z>>>15),0x735a2d97);
    return ((z^(z>>>15))>>>0)/4294967296;
  }
  function shuffle(items){
    const a=items.slice();
    for(let i=a.length-1;i>0;i--){
      const j=Math.floor(draw()*(i+1));
      [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
  }
  const last=state.history.at(-1);
  const pool=Object.keys(shapes).filter(k=>shapes[k].weight && k!==last?.form);
  let roll=draw()*pool.reduce((total,k)=>total+shapes[k].weight,0);
  const form=state.history.length===2 && !state.held.length
    ? 'converge' : pool.find(k=>(roll-=shapes[k].weight)<0);
  const {length,label}=shapes[form];
  const endings=state.history.map(h=>h.next);
  const branches={};
  // Build all sibling branches once, so backtracking never rerolls an option.
  function build(path){
    const i=path.length;
    if(i===length)return;
    const [a,b,c]=path;
    const other=shuffle(all.filter(t=>!path.includes(t)));
    let choices;
    if(i===0)choices=all;
    else if(form==='converge')choices=endings;
    else if(form==='simple')choices=[a,...other.slice(0,draw()<0.5?1:2)];
    else if(form==='extended'){
      choices=i===1 ? other.slice(0,draw()<0.5?2:3) : [b,...other.slice(0,draw()<0.5?1:2)];
    }else if(form==='return'){
      // An earlier exchange can be recalled even if it didn't score.
      const earlier=shuffle(state.history.filter(h=>h.route.some(t=>t!==a)))[0];
      const past=earlier?.route.find(t=>t!==a);
      choices=i===1 ? [...new Set([past,...other].filter(t=>t!==undefined))].slice(0,2) : [a,b];
    }else if(form==='deep'){
      if(i===1)choices=[a,other[0]];
      if(i===2)choices=[b,other[0]];
      if(i===3)choices=c===a ? [a,other[0]] : [a,c];
    }else if(form==='intersection'){
      choices=i===1 ? other : i===2 ? other : [other[0],a];
    }
    if(i===length-1){
      choices=finalChoices(state,path,choices);
      if(connection(state,path))choices=[...choices,LINK];
    }
    branches[path.join('/')]=choices;
    choices.forEach(t=>build([...path,t]));
  }
  build([]);
  return {form,label,length,branches};
}
function options(plan,route){return plan.branches[route.join('/')]??[]}
function routes(plan,partial=[]){
  if(!plan.length)return [];
  const open=options(plan,partial);
  return open.length?open.flatMap(t=>routes(plan,[...partial,t])):[partial];
}
function recall(state,plan,prefix,t){
  if(prefix.length!==1)return null;
  if(plan.form==='converge')return state.history.find(h=>h.next===t)?.run??null;
  if(plan.form==='return')return state.history.findLast(h=>h.route.includes(t))?.run??null;
  return null;
}
// A growth step needs two distinct conversations. Start fresh after each
// increase so the same exchange cannot unlock both places.
function sinceGrowth(state){
  const start=state.history.findLastIndex(h=>h.grew)+1;
  return state.history.slice(start);
}
function returnsTo(state,t){
  if(state.capacity===5)return null;
  return sinceGrowth(state).findLast(h=>h.route.includes(t))?.run??null;
}

// Link the latest reply (or a brief exchange's opening) to a past reply.
// Each unordered pair can shape the next opening just once per path.
function connection(state,prefix){
  if(!state.held.length)return null;
  const a=prefix.at(-1)??state.history.at(-1).next;
  const past=state.capacity===5 ? state.history : sinceGrowth(state);
  for(let i=past.length-1;i>=0;i--){
    const h=past[i];
    for(const b of h.route.slice().reverse()){
      if(a===b)continue;
      if(state.history.some(x=>x.link && x.link.pair.includes(a) && x.link.pair.includes(b)))continue;
      return {pair:[a,b],from:h.run};
    }
  }
  return null;
}
function resolve(state,route){
  const end=route.at(-1);
  const link=end===LINK?connection(state,route.slice(0,-1)):null;
  const next=link?link.pair[1]:end;
  const counts=state.counts.slice();
  if(!all.includes(next)||(!link && state.held.includes(next)))throw Error('Invalid ending');
  if(!link)counts[next]++;
  const goal=state.held.length?3:2;
  const offer=!link && counts[next]>=goal ? next : null;
  const growthFrom=returnsTo(state,next);
  const capacity=state.capacity+Number(growthFrom!==null);
  return {counts,next,offer,link,growthFrom,capacity};
}
function advance(state,plan,route){
  const prefix=[];
  for(const t of route){
    if(!options(plan,prefix).includes(t))throw Error('Invalid dialogue branch');
    prefix.push(t);
  }
  if(!prefix.length || options(plan,prefix).length)throw Error('Incomplete dialogue branch');
  const {counts,next,offer,link,growthFrom,capacity}=resolve(state,route);
  const held=offer===null?state.held:[...state.held,offer];
  const last=state.history.at(-1);
  const h={run:state.history.length+2,opening:last?.link?.pair??(last?[last.next]:[]),
    route:[...prefix.slice(0,-1),next],next,form:plan.form,link,
    endings:options(plan,prefix.slice(0,-1)).filter(t=>t!==LINK),
    from:recall(state,plan,prefix.slice(0,1),prefix[1]),offer,
    capacity,grew:capacity>state.capacity,growthFrom};
  return {counts,held,capacity,history:[...state.history,h]};
}
function record(path,version){
  return path.reduce((s,r)=>advance(s,deal(s,version),r),fresh());
}
if(typeof module!=='undefined')module.exports={tracks,shapes,LINK,fresh,deal,options,routes,recall,resolve,advance,record,returnsTo};
