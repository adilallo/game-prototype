
const dialogueTree=(()=>{
  const D=typeof module==='undefined'?{deal,basePlan,advance,dialogue,tracks}:require('./scenes.js');
  const J=typeof module==='undefined'?journey:require('./journey.js');
  const picked=step=>step.choices.find(c=>c.id===step.choice);
  function rows(s){
    const out=s.talk.history.map((h,i)=>({h,steps:s.steps[i]}));
    if(s.pending?.read){
      const steps=[...(s.steps[out.length]||[])];
      if(s.pending.open && s.status!=='escaped')steps.push(J.replyStep(s));
      out.push({h:s.pending,steps});
    }
    return out;
  }
  // Each reference names the actual exchange and the reply that supplied it.
  // A match on a name alone isn't evidence that it generated a later option.
  function reasons(s,index,{h,steps}){
    const past=s.talk.history.slice(0,index),last=past.at(-1),notes=[];
    const source=(item,track)=>({run:item.run,step:track===undefined?item.route.length-1:item.route.indexOf(track)});
    if(h.reference){
      const ref=h.reference;
      notes.push({text:'Question recalls '+D.tracks[ref.track],refs:[source(past[ref.exchange-1],ref.track)]});
    }else if(last?.link){
      notes.push({text:'Opens with '+last.link.pair.map(t=>D.tracks[t]).join(' + '),refs:[source(last)]});
    }
    if(steps[0]?.form==='converge'){
      notes.push({text:'First boon limited to '+past.map(x=>D.tracks[x.next]).join(' or '),refs:past.map(x=>source(x))});
    }
    for(const step of steps){
      const c=picked(step);
      const returned=step.choices.find(x=>x.from);
      if(returned){
        const item=past[returned.from-1];
        notes.push({text:D.tracks[returned.id]+' offered again',refs:[source(item,returned.id)]});
      }
      if(c?.memory){
        const item=past.find(x=>x.offer===c.id);
        notes.push({text:'Recalls '+D.tracks[c.id]+' '+c.memory,refs:[source(item)]});
      }
    }
    if(h.link){
      notes.push({text:'Connects to '+D.tracks[h.link.pair[1]],refs:[source(past[h.link.from-1],h.link.pair[1])]});
    }else if(h.node && steps[0]?.form!=='converge'){
      const scores=past.filter(x=>x.node && x.next===h.next);
      if(scores.length)notes.push({text:'Earlier '+D.tracks[h.next]+' point'+(scores.length>1?'s':''),refs:scores.map(x=>source(x))});
    }
    if(s.direct && ['A','B'].includes(h.node)){
      const pair=steps[0].pairs.find(k=>k.includes(String(h.next)));
      if(pair){
        const other=Number(pair.replace(String(h.next),''));
        const prior=past.find(x=>x.next===other);
        notes.push({text:'Compared with '+D.tracks[other],refs:prior?[source(prior)]:[]});
      }
    }
    if(h.offer!=null)notes.push({text:D.tracks[h.offer]+(s.direct?' complete.':' closes. Recall only.'),refs:[]});
    return notes;
  }
  // Hold the original exchange order fixed. This is a comparison of offered
  // replies, not a simulation of events, signs, body growth or incoming timing.
  function preview(s,index,route){
    const log=rows(s),talk=D.dialogue();
    talk.history=s.talk.history.slice(0,index);
    for(const h of talk.history){
      if(h.node)talk.counts[h.next]++;
      if(h.offer!=null)talk.held.push(h.offer);
    }
    function menu(t,i,prefix){
      const pairs=log[i].steps[prefix.length]?.pairs??s.field.pairs;
      const draft={...s,field:{...field,pairs},talk:t,pending:{replies:prefix,turns:log[i].h.turns,sentBody:log[i].h.sentBody}};
      const plan=log[i].steps[prefix.length]?.legacy?D.basePlan(t,s.version):J.currentPlan(draft);
      return {plan,choices:J.replyStep(draft,plan).choices};
    }
    const prefix=[],labels=[],words=[];
    // Reconstruct only the intermediate mentions before this exchange.
    const field={via:[0,0,0,0]};
    for(const entry of log.slice(0,index))for(const step of entry.steps){
      const c=picked(step);
      if(c?.next&&!c.memory)field.via[c.id]++;
    }
    let plan;
    for(const id of route){
      const offered=menu(talk,index,prefix);
      const c=offered.choices.find(x=>x.id===id);
      if(!c)throw Error('Invalid preview reply');
      plan=offered.plan;
      prefix.push(id);
      labels.push(c.label);
      words.push(c.words);
      if(c.next&&!c.memory)field.via[id]++;
      if(c.next && prefix.length===route.length)return {labels,words,options:menu(talk,index,prefix).choices};
    }
    let alternate=D.advance(talk,plan,prefix);
    const result={labels,words,ending:alternate.history.at(-1)};
    for(let i=index+1;i<log.length;i++){
      if(alternate.held.length===D.tracks.length)return {...result,silent:true};
      const answers=[];
      for(const [j,step] of log[i].steps.entries()){
        const next=menu(alternate,i,answers);
        // A one-reply exchange may list the same four names but award a
        // point immediately. Do not carry a prefix across that boundary.
        const differentDepth=!!step.choices[0].next!==!!next.choices[0].next;
        const describe=c=>c.label+(differentDepth?(c.next?' · continue':c.node?' · +1':' · no point'):'');
        const before=step.choices.map(describe),after=next.choices.map(describe);
        if(before.length!==after.length || before.some(x=>!after.includes(x))){
          const via=log[i].steps.slice(0,j).map(x=>picked(x).label);
          return {...result,change:{index:i,step:j,before,after,via}};
        }
        if(step.choice===undefined)return result;
        const same=next.choices.find(x=>x.label===picked(step).label);
        answers.push(same.id);
        if(!same.next)alternate=D.advance(alternate,next.plan,answers);
      }
    }
    return result;
  }
  return {rows,reasons,preview,picked};
})();
if(typeof module!=='undefined')module.exports=dialogueTree;
