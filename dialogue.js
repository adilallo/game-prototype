// Two voices, current rules only. The order of draws (including sibling branches)
// is part of the layout. No game RNG or browser state enters this module.
(function(root){
  'use strict';
  const all=[0,1,2,3];
  const LINK='link';
  const dialogue=()=>({counts:[0,0,0,0],held:[],history:[]});
  const shapes={
    brief:       {length:1,weight:10},
    simple:      {length:2,weight:25},
    extended:    {length:3,weight:30},
    return:      {length:3,weight:15},
    deep:        {length:4,weight:10},
    intersection:{length:4,weight:10},
    converge:    {length:2,weight:0}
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
    let n=version>>>0;
    for(const h of state.history){
      for(const t of h.route) n=Math.imul(n^(t+1),16777619);
      n=Math.imul(n^(h.link?8:h.node?.endsWith('2')?10:7),16777619);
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
    const {length}=shapes[form];
    const endings=state.history.map(h=>h.next);
    const branches={},returns={};
    // Deal siblings in the same order even when some paths will be pruned.
    function build(path){
      const i=path.length;
      if(i===length)return;
      const [a,b,c]=path;
      const other=shuffle(all.filter(t=>!path.includes(t)));
      let choices;
      if(i===0)choices=all;
      else if(form==='converge'){
        // Return to either earlier subject or take the conversation elsewhere.
        const familiar=[...new Set(endings)];
        choices=[...familiar,...[a,...other].filter(t=>!familiar.includes(t)).slice(0,3-familiar.length)];
      }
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
      }
      branches[path.join('/')]=choices;
      choices.forEach(t=>build([...path,t]));
    }
    build([]);
    return {form,length,branches,returns};
  }
  // Each closed track can inform each remaining track once. A callback must
  // land on an open track, so it cannot turn into a connection or a revisit.
  function canRecall(state,source,target){
    return state.held.includes(source) && !state.held.includes(target) &&
      !state.history.some(h=>h.callback===source && h.next===target);
  }
  function deal(state,version,goal=3){
    const open=all.filter(t=>!state.held.includes(t));
    if(!open.length)return {form:'complete',length:0,branches:{}};
    const base=basePlan(state,version);
    const branches={};
    const last=open.length===1;
    // The final perspective can still be approached directly or through a memory.
    const length=last?(state.held.some(t=>canRecall(state,t,open[0]))?2:1):base.length;
    function build(path){
      const eligible=path.filter(t=>state.held.includes(t));
      const targets=open.filter(t=>eligible.every(source=>canRecall(state,source,t)));
      const choices=options(base,path);
      if(path.length===length-1){
        const allowed=choices.filter(t=>targets.includes(t));
        const ends=allowed.length?allowed:targets;
        // Make a familiar subject available once it can lead to a first
        // boon. Leave the other options intact and never score a detour.
        const ready=t=>goal>0 && state.counts[t]+1>=goal;
        if(!state.held.length && !ends.some(ready)){
          const familiar=state.history.findLast(h=>ready(h.next));
          if(familiar)ends.push(familiar.next);
        }
        const replies=ends.flatMap(t=>ready(t)?[t,'end2:'+t]:[t]);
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
      branches[path.join('/')]=replies;
      replies.forEach(t=>build([...path,t]));
    }
    build([]);
    return {form:last?'last':base.form,length,branches,returns:base.returns,goal};
  }
  function options(plan,route){return plan.branches[route.join('/')]??[]}
  function recall(state,plan,prefix,t){
    if(prefix.length!==1)return null;
    if(plan.form==='converge')return state.history.find(h=>h.next===t)?.run??null;
    if(plan.form==='return'){
      const source=plan.returns[prefix[0]];
      return source?.track===t?source.run:null;
    }
    return null;
  }
  // Link the latest reply (or a brief exchange's opening) to a past reply.
  // Each unordered pair can shape the next opening just once per path.
  function connection(state,prefix){
    if(!state.held.length || !state.history.length)return null;
    const a=prefix.at(-1)??state.history.at(-1).next;
    const past=state.history;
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
  function resolve(state,route,plan){
    const reply=route.at(-1);
    const alternate=typeof reply==='string' && /^end2:[0-3]$/.test(reply);
    const end=alternate?Number(reply.slice(-1)):reply;
    const link=end===LINK?connection(state,route.slice(0,-1)):null;
    const next=link?link.pair[1]:end;
    const counts=state.counts.slice();
    if(!all.includes(next)||(!link && state.held.includes(next)))throw Error('Invalid ending');
    if(!link)counts[next]++;
    // A saved deal without a goal was made under the original rules.
    const goal=plan?.goal ?? (state.held.length?3:2);
    const offer=!link && goal>0 && counts[next]>=goal ? next : null;
    if(alternate && offer===null)throw Error('No ending available');
    if(link)return {counts,next,offer,link};
    const prefix=route.slice(0,-1);
    const callback=prefix.find(t=>canRecall(state,t,next));
    const previous=state.history.findLast(h=>h.next===next && h.node);
    // Keep the branch chosen on the second visit even if the player
    // explores the same subject several times before an ending is available.
    const branch=counts[next]===2 ? (prefix.some(t=>t!==next) || previous?.callback!==undefined?'B':'A') : previous?.node;
    const node=offer!==null?branch+(alternate?'2':'1'):counts[next]===1?'Start':branch;
    return {counts,next,offer,link,node,callback};
  }
  function advance(state,plan,route){
    const prefix=[];
    for(const t of route){
      if(!options(plan,prefix).includes(t))throw Error('Invalid dialogue branch');
      prefix.push(t);
    }
    if(!prefix.length || options(plan,prefix).length)throw Error('Incomplete dialogue branch');
    const {counts,next,offer,link,node,callback}=resolve(state,route,plan);
    const held=offer===null?state.held:[...state.held,offer];
    const last=state.history.at(-1);
    const h={run:state.history.length+1,opening:last?.link?.pair??(last?[last.next]:[]),
      route:[...prefix.slice(0,-1),next],next,form:plan.form,link,
      endings:options(plan,prefix.slice(0,-1)).filter(t=>all.includes(t)),
      from:recall(state,plan,prefix.slice(0,1),prefix[1]),offer};
    if(node)Object.assign(h,{node,callback});
    return {counts,held,history:[...state.history,h]};
  }
  const api={dialogue,deal,options,recall,resolve,advance};
  if(typeof module!=='undefined')module.exports=api;
  else root.PLEB_DIALOGUE=api;
})(globalThis);
