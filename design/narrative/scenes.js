// Standalone dialogue model. Only the final track earns a point. The full
// route determines later branches, independently of estimated road events.
const tracks=['Mask','Ghost','Glitch','Occult'];
const all=[0,1,2,3];
const keyRules={
  original:{size:5,name:'5 pieces'},
  capped:{size:5,name:'5 pieces · limit 2 per boon',perBoon:2},
  eight:{size:8,name:'8 pieces'},
  nine:{size:9,name:'9 pieces'},
  ten:{size:10,name:'10 pieces'},
  single:{size:8,name:'8 pieces · at most 1 per run',perRun:1},
  double:{size:9,name:'9 pieces · at most 2 per run',perRun:2},
  fivePairs:{size:5,name:'5 pieces · 1 per boon per body',pairs:true},
  pairs:{size:9,name:'9 pieces · 1 per boon per body',pairs:true}
};
const defaultKeyRule=keyRules.nine;
const keySize=defaultKeyRule.size;
const fresh=()=>({counts:[0,0,0,0],held:[],history:[],pieces:[]});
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
    n=Math.imul(n^7,16777619);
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
    if(i===length-1)choices=finalChoices(state,path,choices);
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
function resolve(state,route){
  const next=route.at(-1), counts=state.counts.slice();
  if(!all.includes(next)||state.held.includes(next))throw Error('Choose a track without a boon');
  counts[next]++;
  const goal=state.held.length?3:2;
  const offer=counts[next]>=goal ? next : null;
  return {counts,next,offer};
}

// The canvas estimates a number of reachable bodies, newest first.
// The optional road study gives a last step for each run instead.
function collect(pieces,held,run,limit=1,rule=defaultKeyRule,depths=null){
  const found=[];
  if(!limit || !held.length || pieces.length>=rule.size)return found;
  const available=[];
  const steps=new Set();
  for(let body=run-1;body>=Math.max(1,run-12);body--){
    const spent=pieces.filter(p=>p.body===body);
    if(rule.pairs ? held.every(t=>spent.some(p=>p.track===t)) : spent.length)continue;
    if(depths){
      const step=depths[body-1];
      if(step>depths[run-1] || steps.has(step))continue;
      steps.add(step);
    }
    available.push(body);
  }
  if(depths)available.sort((a,b)=>depths[a-1]-depths[b-1]);
  let index=held.indexOf(pieces.at(-1)?.track);
  for(const body of available.slice(0,limit)){
    // Credit boons in turn, skipping any that have reached the trial limit.
    const order=rule.pairs?all.filter(t=>held.includes(t)):held.slice(index+1).concat(held.slice(0,index+1));
    for(const track of order){
      if(rule.pairs && pieces.some(p=>p.body===body && p.track===track))continue;
      if(rule.perBoon && pieces.concat(found).filter(p=>p.track===track).length>=rule.perBoon)continue;
      found.push({run,body,track});
      index=held.indexOf(track);
      if(pieces.length+found.length===rule.size || found.length===rule.perRun)return found;
      if(!rule.pairs)break;
    }
  }
  return found;
}
function advance(state,plan,route,limit=1,rule=defaultKeyRule){
  const prefix=[];
  for(const t of route){
    if(!options(plan,prefix).includes(t))throw Error('Invalid dialogue branch');
    prefix.push(t);
  }
  if(options(plan,prefix).length)throw Error('Incomplete dialogue branch');
  const {counts,next,offer}=resolve(state,route);
  const run=state.history.length+2;
  const held=offer===null?state.held:[...state.held,offer];
  const found=collect(state.pieces,held,run,limit,rule);
  const pieces=[...state.pieces,...found];
  const h={run,opening:state.history.at(-1)?.next??null,route:prefix,next,form:plan.form,
    endings:options(plan,prefix.slice(0,-1)).slice(),
    from:recall(state,plan,prefix.slice(0,1),prefix[1]),offer,limit,
    found,keyBefore:state.pieces.length,keyAfter:pieces.length};
  return {counts,held,pieces,history:[...state.history,h]};
}
function record(path,version,limits=[],rule=defaultKeyRule){
  return path.reduce((s,r,i)=>advance(s,deal(s,version),r,limits[i]??1,rule),fresh());
}
if(typeof module!=='undefined')module.exports={tracks,shapes,keySize,keyRules,defaultKeyRule,collect,fresh,deal,options,routes,recall,resolve,advance,record};
