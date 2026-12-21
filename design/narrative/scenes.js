// Standalone dialogue model. A track ending scores one point. A connection
// remembers two tracks and shapes the next opening without scoring.
const tracks=['Mask','Ghost','Glitch','Occult'];
const all=[0,1,2,3];
const LINK='link';
// Only the earlier comparison uses dialogue to change capacity.
const dialogue=()=>({counts:[0,0,0,0],held:[],history:[]});
const fresh=()=>({...dialogue(),capacity:3});
const comparison=state=>state.capacity!==undefined;
const REVISIT='revisit';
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

function basePlan(state,version){
  if(comparison(state) && state.held.length===tracks.length)return {form:'complete',length:0,branches:{}};
  let n=version>>>0;
  for(const h of state.history){
    for(const t of h.route) n=Math.imul(n^(t+1),16777619);
    n=Math.imul(n^(h.link?8:h.revisit?9:h.node?.endsWith('2')?10:7),16777619);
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
  const branches={},returns={};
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
      // Keep the exact source of the offered reply, even if other exchanges
      // also mentioned this track. No additional random draw is needed.
      if(i===1 && past!==undefined)returns[a]={track:past,run:earlier.run};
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
      if(revisitTrack(state,path)!==null)choices=[...choices,REVISIT];
    }
    branches[path.join('/')]=choices;
    choices.forEach(t=>build([...path,t]));
  }
  build([]);
  return {form,label,length,branches,returns};
}
// Each closed track can inform each remaining track once. A callback must
// land on an open track, so it cannot turn into a connection or a revisit.
function canRecall(state,source,target){
  return state.held.includes(source) && !state.held.includes(target) &&
    !state.history.some(h=>h.callback===source && h.next===target);
}
// Use the body that received the question. An absent body is the fast
// editing preview used by earlier canvas drafts. Keep an early decision
// at its middle rather than repeating the same scene on every visit.
function directPlan(state,pairs=[],sentBody){
  const goal=state.held.length||sentBody==null?3:sentBody<5?0:sentBody<7?3:2;
  const open=all.filter(t=>!state.held.includes(t)&&(goal||state.counts[t]<2));
  const choices=open.flatMap(t=>goal&&state.counts[t]+1>=goal?[t,'end2:'+t]:[t]);
  return {form:'direct',label:'Conversation',length:choices.length?1:0,goal,
    branches:{'':choices},pairs:pairs.slice()};
}
function deal(state,version,partial=[]){
  if(comparison(state))return basePlan(state,version);
  const open=all.filter(t=>!state.held.includes(t));
  if(!open.length)return {form:'complete',length:0,branches:{}};
  const base=basePlan(state,version);
  const branches={};
  const last=open.length===1;
  // The final perspective can still be approached directly or through a memory.
  const length=last?Math.max(partial.length+1, state.held.some(t=>canRecall(state,t,open[0]))?2:1):base.length;
  function build(path){
    const eligible=path.filter(t=>state.held.includes(t));
    const targets=open.filter(t=>eligible.every(source=>canRecall(state,source,t)));
    const choices=options(base,path);
    if(path.length===length-1){
      const allowed=choices.filter(t=>targets.includes(t));
      const ends=allowed.length?allowed:targets;
      const replies=ends.flatMap(t=>state.counts[t]+1===(state.held.length?3:2)?[t,'end2:'+t]:[t]);
      if(!eligible.length && choices.includes(LINK) && !last){
        const pair=connection(state,path)?.pair;
        if(pair && pair.every(t=>open.includes(t)))replies.push(LINK);
      }
      branches[path.join('/')]=replies;
      return;
    }
    const available=t=>open.includes(t) || (!eligible.length && open.some(u=>canRecall(state,t,u)));
    const replies=(last?all:choices).filter(available);
    if(replies.length<2){
      for(const t of open)if(!replies.includes(t) && replies.length<2)replies.push(t);
    }
    // A partly answered draft from the earlier preview can finish its turn.
    if(path.length<partial.length && path.every((t,i)=>t===partial[i])){
      const old=partial[path.length];
      if(!replies.includes(old))replies.push(old);
    }
    branches[path.join('/')]=replies;
    replies.forEach(t=>build([...path,t]));
  }
  build([]);
  return {form:last?'last':base.form,label:last?'Last open track':base.label,length,branches,returns:base.returns};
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
  if(plan.form==='return'){
    const source=plan.returns[prefix[0]];
    return source?.track===t?source.run:null;
  }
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
  const past=!comparison(state) || state.capacity===5 ? state.history : sinceGrowth(state);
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
// Offer a non-scoring ending when only one track (or none) can still score.
function revisitTrack(state,prefix){
  if(comparison(state)||state.held.length<3)return null;
  const previous=state.history.at(-1).next;
  return prefix.findLast(t=>state.held.includes(t))??state.held.find(t=>t!==previous);
}
function resolve(state,route,plan){
  const reply=route.at(-1);
  const alternate=typeof reply==='string' && /^end2:[0-3]$/.test(reply);
  const end=alternate?Number(reply.slice(-1)):reply;
  const link=end===LINK?connection(state,route.slice(0,-1)):null;
  const revisit=end===REVISIT;
  const next=revisit?revisitTrack(state,route.slice(0,-1)):link?link.pair[1]:end;
  const counts=state.counts.slice();
  if(!all.includes(next)||(!link && !revisit && state.held.includes(next)))throw Error('Invalid ending');
  if(!link && !revisit)counts[next]++;
  const direct=plan?.form==='direct';
  const goal=direct?plan.goal:(state.held.length?3:2);
  const offer=!link && !revisit && goal>0 && counts[next]>=goal ? next : null;
  if(!comparison(state)){
    if(alternate && offer===null)throw Error('No ending available');
    if(link || revisit)return {counts,next,offer,link,revisit};
    const prefix=route.slice(0,-1);
    const callback=prefix.find(t=>canRecall(state,t,next));
    const previous=state.history.findLast(h=>h.next===next && h.node);
    // With a two-point first boon the second point selects both the
    // middle and the final leaf. Earlier branch choices stay fixed.
    const crossed=direct?plan.pairs.some(pair=>pair.includes(String(next))):
      prefix.some(t=>t!==next)||previous?.callback!==undefined;
    const branch=counts[next]===2?(crossed?'B':'A'):previous?.node;
    const node=offer!==null?branch+(alternate?'2':'1'):counts[next]===1?'Start':branch;
    return {counts,next,offer,link,revisit,node,callback};
  }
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
  const {counts,next,offer,link,revisit,growthFrom,capacity,node,callback}=resolve(state,route,plan);
  const held=offer===null?state.held:[...state.held,offer];
  const last=state.history.at(-1);
  const h={run:state.history.length+(comparison(state)?2:1),opening:last?.link?.pair??(last?[last.next]:[]),
    route:[...prefix.slice(0,-1),next],next,form:plan.form,link,
    endings:options(plan,prefix.slice(0,-1)).filter(t=>all.includes(t)),
    from:recall(state,plan,prefix.slice(0,1),prefix[1]),offer,revisit};
  if(node)Object.assign(h,{node,callback});
  const result={counts,held,history:[...state.history,h]};
  if(comparison(state)){
    result.capacity=capacity;
    Object.assign(h,{capacity,grew:capacity>state.capacity,growthFrom});
  }
  return result;
}
function record(path,version){
  return path.reduce((s,r)=>advance(s,deal(s,version),r),fresh());
}
if(typeof module!=='undefined')module.exports={directPlan,dialogue,REVISIT,tracks,shapes,LINK,fresh,basePlan,deal,options,routes,recall,resolve,advance,record,returnsTo};
