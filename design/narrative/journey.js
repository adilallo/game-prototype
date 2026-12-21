// A replayable list of design choices. The playable, its random draws and its
// saves never enter this model. Comparisons can change a later question without spending a reply.
const journey = (() => {
  const D = typeof module === 'undefined'
    ? {directPlan, dialogue, deal, basePlan, options, advance, tracks, resolve, recall}
    : require('./scenes.js');
  const F=typeof module==='undefined'?discoveries:require('./discoveries.js');
  const C=typeof module==='undefined'?conversation:require('./conversation.js');
  const signs = ['Yield','Mandate','Mutual','Exit','Inheritance','Habitat'];
  const tests = ['Test 1','First big test','Test 3','Second big test','Test 5','Harvest'];
  const bodyName = s => 'Body '+s.body+(s.attempt>1?' · attempt '+s.attempt:'');
  const routeName = route => route.map(t=>D.tracks[t]).join(' → ');
  const owed = s => s.talk.held.find(t=>!s.signs[t]);
  const currentPlan = s => s.direct?D.directPlan(s.talk,s.field.pairs,s.pending?.sentBody):D.deal(s.talk,s.version,s.pending?.replies);
  const complete = s => s.talk.held.length===D.tracks.length;
  function row(s,index,event,assistant,mode='notice',guide=null){
    const channel=[];
    if(mode!=='record')channel.push({speaker:'System assistant',text:assistant});
    s.log.push({index,body:bodyName(s),event,assistant,mode,guide,channel,entity:[],places:s.places,eligible:s.eligible,unlocked:s.unlocked});
    s.assistant=assistant;
  }
  function transmit(s,speaker,text,sent){s.log.at(-1).channel.push({speaker,text,sent})}
  const sender=s=>s.field.proof>=3?'The passage':'Voice';
  function note(s,message){s.log.at(-1).entity.push(message)}
  // Pick a possibility per body independently of dialogue generation. Restarts,
  // extra clicks and the timing of a reply never reroll the opportunity.
  function draw(s,offset){
    let n=(s.version+Math.imul(s.body,0x9e3779b9)+offset)>>>0;
    n=Math.imul(n^(n>>>16),0x21f0aaad);
    n=Math.imul(n^(n>>>15),0x735a2d97);
    return ((n^(n>>>15))>>>0)/4294967296;
  }
  function betweenTests(s,test){
    if((complete(s) && !s.legacy) || !s.mixed || !s.previousFall || s.pending || s.regular || s.sent>=2)return;
    // Leave the first opening of each place clear, and give it a full stop
    // before another message. Falls can still reach the player at the ending.
    if(s.largestUsed<s.eligible || test<=s.lastContact+1)return;
    const roll=draw(s,0);
    const prior=s.previousFall;
    if(roll>=0.65 && test===prior.test){
      contact(s,'Passed the test that ended '+prior.body,
        'return');
      return;
    }
    // Follow-ups and unscheduled questions use ordinary pauses only.
    const pause=[1,3,5][Math.floor(draw(s,1)*3)];
    if(test!==pause || test===prior.test)return;
    if(roll<0.25){
      const history=s.talk.history;
      const available=t=>s.legacy || !s.talk.held.includes(t);
      const past=history.slice(0,-1).filter(h=>!s.recalled.includes(h.run) && h.route.some(available));
      if(!past.length)return;
      const earlier=past[Math.floor(draw(s,2)*past.length)];
      // Include replies that never earned a point, even within a connection.
      const track=earlier.route.find(t=>available(t) && t!==earlier.next)??earlier.next;
      const name=D.tracks[track];
      contact(s,s.direct?'An earlier conversation':'Returning to '+name+' · exchange #'+earlier.run,'follow',
        {exchange:earlier.run,track});
      s.recalled.push(earlier.run);
    }else if(roll<0.40){
      contact(s,'Between tests','pause');
    }
  }
  function setOpening(s){
    const p=s.pending,scene=s.direct&&C.opening(s,currentPlan(s));
    p.prompt=scene?.prompt??F.opening(s,p);
    if(s.direct){
      p.options=scene?.options??[];
      p.repliesByKey=scene?.replies;
      p.focus=scene?.focus??[];
      p.turns=[];
    }
  }
  function contact(s,source,kind,reference){
    if((complete(s) && !s.legacy) || s.pending || (s.mixed && s.sent>=2))return;
    if(kind!=='growth'){
      if(s.regular)return;
      s.regular=true;
    }
    s.sent++;
    s.lastContact=s.test-1;
    // Capture the event now. Returning in another body cannot change the
    // question or replace a branch the player has already started.
    s.pending={source,kind,reference,body:bodyName(s),read:false,open:false,replies:[],replyBodies:[]};
    if(s.paced)s.pending.sentBody=s.body;
    setOpening(s);
    // Only the player hears this. The assistant's notice is already complete.
    s.log.at(-1).incoming=true;
    note(s,'New message · '+source);
  }
  function start(version){
    const s={version,field:F.fresh(),conversations:[],body:1,attempt:1,test:1,status:'playing',eligible:3,places:3,unlocked:3,
      previousFall:null,regular:false,sent:0,lastContact:-1,recalled:[],largestUsed:3,talk:D.dialogue(),steps:[],decisions:[],signs:{},pending:null,log:[]};
    row(s,0,'Woke','You have three places for parts. Pass the first big test to qualify your next body for a fourth.','notice','intro');
    return s;
  }
  function wake(s,i,restart){
    if(restart)s.attempt++;
    else {
      s.previousFall={body:bodyName(s),test:s.test};
      s.body++;s.attempt=1;
      s.field.body=s.body;
      s.regular=false;s.sent=0;s.lastContact=-1;
    }
    s.status='playing';
    s.test=1;
    s.places=3;
    s.eligible=s.unlocked;
    row(s,i,restart?'Restarted':'Woke',s.eligible===3?'Three places are available. Pass the first big test to qualify your next body for a fourth.':
      'Three places are available. Pass the first big test to open a fourth'+(s.eligible===5?' and the second to open a fifth.':'.'),'notice','intro');
  }
  function pass(s,i){
    const test=s.test;
    const event=tests[test-1]+' passed';
    if(test===6){
      s.status='escaped';
      row(s,i,'Harvest passed','Assessment complete. You kept enough value to leave.');
      return;
    }
    s.test++;
    if(test===2||test===4){
      const target=test===2?4:5;
      const label=target===4?'fourth':'fifth';
      if(s.eligible>=target){
        s.places=target;
        row(s,i,event,'The '+label+' place is open. A heap is available.','notice','heap');
        if(s.largestUsed<target){
          s.largestUsed=target;
          contact(s,'First use of place '+target,'growth');
        }
      }else{
        s.unlocked=Math.max(s.unlocked,target);
        row(s,i,event,'Your next body can open a '+label+' place. This body still has '+s.places+'.');
      }
    }else{
      if(test===5){
        row(s,i,event,'At Harvest, the System targets your most valuable eligible part each turn. Keep at least 25 in value through four turns.','advice','harvest');
      }else if(test===3 && s.places===3){
        row(s,i,event,'You still have three places. Keep your highest-value parts working for the second big test.','advice');
      }else{
        row(s,i,event,test===1?'First big test next.':'Second big test next.','record',test===1?'big':null);
      }
    }
    betweenTests(s,test);
  }
  // Record the offered siblings at the moment of each reply. Once a boon is
  // earned, rebuilding earlier choices from today's open tracks would be wrong.
  function replyStep(s,plan=currentPlan(s)){
    const prefix=s.pending.replies;
    const choices=D.options(plan,prefix).map(id=>{
      const route=[...prefix,id],next=D.options(plan,route).length;
      if(next){
        const memory=s.talk.history.find(h=>h.offer===id)?.node;
        const label=memory?'Recall '+D.tracks[id]+' '+memory:D.tracks[id];
        return {id,label,next,memory,from:D.recall(s.talk,plan,prefix,id)};
      }
      const r=D.resolve(s.talk,route,plan);
      const label=r.link?'Connect '+r.link.pair.map(t=>D.tracks[t]).join(' + '):
        r.revisit?'Revisit '+D.tracks[r.next]:D.tracks[r.next]+(r.node==='Start'?'':' · '+r.node);
      return {id,label,link:r.link,revisit:r.revisit,node:r.node,offer:r.offer};
    });
    for(const c of choices){
      if(c.node==='B'&&s.direct)c.connection=plan.pairs.find(k=>k.includes(String(c.id)));
      c.words=F.words(s.field,c);
      if(s.direct)c.words=C.words(s.pending.turns,c);
    }
    return {body:bodyName(s),choices,form:plan.form,...(s.direct?{pairs:plan.pairs}:{})};
  }
  const menu=(s,choices=replyStep(s).choices)=>C.menu(s,choices);
  function answer(s,t,i){
    const plan=s.legacy?D.basePlan(s.talk,s.version):currentPlan(s),p=s.pending;
    if(!D.options(plan,p.replies).includes(t))throw Error('Unavailable reply');
    const steps=s.steps[s.talk.history.length]??=[];
    steps.push({...replyStep(s,plan),choice:t,index:i,legacy:s.legacy});
    const picked=steps.at(-1).choices.find(c=>c.id===t);
    F.select(s.field,picked);
    p.replies.push(t);
    p.replyBodies.push(bodyName(s));
    transmit(s,'You',picked.words[0]);
    s.log.at(-1).channel.at(-1).response=picked.words[1];
    if(D.options(plan,p.replies).length)return;
    s.decisions.push(i);
    s.talk=D.advance(s.talk,plan,p.replies);
    const h=s.talk.history.at(-1);
    if(s.direct){
      h.turns=p.turns;
      h.sentBody=p.sentBody;
      h.prompt=p.prompt;
      s.conversations.push({turns:p.turns,index:i,run:h.run});
    }
    h.sent=p.body;
    h.replyBodies=p.replyBodies;
    h.source=p.source;
    h.kind=p.kind;
    h.reference=p.reference;
    h.answered=bodyName(s);
    h.answeredBody=s.body;
    const result=h.link?'Connected '+h.link.pair.map(t=>D.tracks[t]).join(' + '):
      h.revisit?'Revisited '+D.tracks[h.next]:D.tracks[h.next]+' +1';
    note(s,'#'+h.run+' · '+result+(h.node?' · '+h.node:'')+(h.offer!==null?' · Resolved · Boon earned':''));
    s.pending=null;
  }
  function apply(s,a,i,archive=false){
    if(s.status==='escaped'){
      const option=F.outsideOptions(s).find(key=>a==='outside:'+key);
      if(!option)throw Error('The Harvest already ended this path');
      s.outside=option;
      return;
    }
    if(typeof a==='string'&&a.startsWith('field:')){
      F.apply(s,a,i,archive);
      const item=s.field.notes.at(-1);
      note(s,item.q);
      // Looking, moving and experimenting are private field notes.
      if(item.by!=='On the road'){
        transmit(s,item.by==='System assistant'?'You to assistant':'You to voice',item.q);
        transmit(s,item.by,item.a);
      }
      if((a==='field:turn'||a==='field:arch')&&s.pending&&!s.talk.history.length){
        setOpening(s);
        if(s.pending.read)transmit(s,sender(s),s.pending.prompt);
      }
      return;
    }
    if(a==='wake' && s.status==='fallen')return wake(s,i,false);
    if(s.status==='playing'){
      if(a==='restart' && s.test===1)return wake(s,i,true);
      if(a==='pass')return pass(s,i);
      if(a==='fall'){
        s.status='fallen';
        s.field.fall={body:bodyName(s),test:tests[s.test-1]};
        const event='Fell at '+tests[s.test-1];
        row(s,i,event,s.direct?'Assessment closed. Your next body starts with three places.':s.unlocked===3?'Body closed. Three places available on waking.':
          'Body closed. Your next body starts with three places and can reach '+s.unlocked+'.');
        contact(s,event,'fall');
        return;
      }
    }
    if(typeof a==='string' && a.startsWith('sign:')){
      const sign=a.slice(5),t=owed(s);
      if(t===undefined||!signs.includes(sign)||Object.values(s.signs).includes(sign))throw Error('Unavailable sign');
      s.signs[t]=sign;
      note(s,D.tracks[t]+' assigned to '+sign);
      return;
    }
    if(s.pending){
      if(a==='open' && !s.pending.open){
        if(!s.pending.read)transmit(s,sender(s),s.pending.prompt,s.pending.body);
        s.pending.open=true;
        s.pending.read=true;
        return;
      }
      if(a==='later' && (s.pending.open || (s.log.at(-1).incoming && !s.pending.read && !s.pending.deferred))){
        s.pending.open=false;
        s.pending.deferred=true;
        return;
      }
      if(s.pending.open){
        if(s.direct&&s.field.sight){
          const p=s.pending;
          if(a==='rest'&&p.turns.length){
            s.conversations.push({turns:p.turns,index:i,rest:true});
            note(s,'Conversation ended · No point');
            s.pending=null;
            return;
          }
          if(typeof a==='string'&&a.startsWith('say:')){
            const choice=menu(s).turns.find(c=>c.id===a);
            if(!choice)throw Error('Unavailable line');
            const turn={...choice,index:i,body:bodyName(s)};
            p.turns.push(turn);
            transmit(s,'You',choice.q);
            s.log.at(-1).channel.at(-1).response=choice.a;
            note(s,choice.q);
            return;
          }
        }
        return answer(s,a,i);
      }
    }
    throw Error('Unavailable action');
  }
  function replay(actions,version=101,originalLength=0,legacyLength=0,direct=false,archiveLength=0,paced=direct){
    const s=start(version);
    s.direct=direct;
    s.paced=direct&&paced;
    // Keep the timing of actions already saved by the previous canvas.
    actions.forEach((a,i)=>{
      s.legacy=i<legacyLength;
      if(!s.legacy && complete(s))s.pending=null;
      s.mixed=i>=originalLength;
      apply(s,a,i,i<archiveLength);
    });
    if(complete(s))s.pending=null;
    return s;
  }
  // Explicit preview shortcut. We use only ordinary canvas actions, stop
  // before any win, and tell the reader which tests will be passed or lost.
  function ahead(s){
    if(s.pending||s.status==='escaped'||complete(s))return null;
    const copy=structuredClone(s),steps=[],results=[];
    copy.mixed=true;
    copy.legacy=false;
    while(!copy.pending){
      const step=copy.status==='fallen'?'wake':copy.test===6?'fall':'pass';
      const event=step==='wake'?'Wake':step==='fall'?'Fall at Harvest':'Pass test '+copy.test;
      results.push(event);
      steps.push(step);
      apply(copy,step,steps.length);
    }
    const description=results.join(' · ').replace(/Pass test (\d)(?: · Pass test (\d))+/g,'Pass tests $1–$2');
    return {steps:[...steps,'open'],description};
  }
  const examples={
    first:['pass','fall'],
    advice:['pass','pass','pass'],
    inherit:['pass','pass','fall','wake','pass'],
    delayed:['fall','wake','restart','fall','wake','pass','pass'],
    harvest:['pass','pass','fall','wake','pass','pass','pass','pass','fall','wake','pass','pass','pass','pass','pass']
  };
  examples.tag=['fall','open'];
  examples.fallQuestion=[...examples.tag,'field:turn','say:strange','say:no'];
  examples.talk=[...examples.tag,'field:turn','say:watching','say:sound'];
  examples.crossing=[...examples.talk,1,'wake','fall','open','say:company'];
  examples.quiet=[...examples.tag,'field:arch','say:watching','say:privacy','rest','wake','pass','open'];
  examples.name=['pass','pass','fall','open','field:turn',0,'field:find0','wake','pass','pass','open',0];
  examples.compare=['fall','open','field:turn',0,'field:find0','wake','fall','open',1,'field:find1'];
  examples.bank=[...examples.compare,'field:pair01','wake'];
  examples.returning=[...examples.bank,'field:away','field:repeat','fall','wake'];
  examples.quick=examples.tag;
  const returnVisit=['wake','fall','open'];
  // An authored route to a third decision. A single detour can be
  // recalled even with intervening quiet visits. Use ordinary input only.
  function decisionVisit(t,turns,comparison){
    const lead=[['watching','sound'],['far'],['far','bend'],['strange']][t];
    const first=[...examples.tag,'field:turn',...lead.map(k=>'say:'+k),t,
      'field:find'+t,'field:ask'+t,'field:press'+t];
    const path=[...(comparison??first),...returnVisit,...turns.map(k=>'say:'+k),t,
      'wake','field:away','field:repeat','fall','open'];
    const aside=C.asides[t];
    for(const key of [aside,C.memories[aside][1][0]]){
      const state=replay(path,101,0,0,true);
      if(state.body>=5)break;
      path.push('say:'+key,'rest',...returnVisit);
    }
    return path;
  }
  for(const [t,name] of ['mask','ghost','glitch','occult'].entries()){
    const [,turns]=Object.values(C.details).find(([track])=>track===t);
    examples[name]=decisionVisit(t,turns);
  }
  examples.fifth=[...examples.talk,0,...returnVisit,'say:like',0,
    ...returnVisit,'say:alone','rest',...returnVisit,'say:late','rest',...returnVisit];
  examples.carried=[...examples.fifth,0,'sign:Yield','wake'];
  examples.seventh=[...examples.talk,0,...returnVisit,'say:like','rest',
    ...returnVisit,'say:alone',1,...returnVisit,'say:here',3,...returnVisit,'say:mine',2,
    ...returnVisit,'say:wrong','rest',...returnVisit];
  examples.begin=[];
  return {ahead,decisionVisit,menu,signs,tests,bodyName,routeName,owed,currentPlan,replyStep,replay,examples,sender,complete};
})();
if(typeof module!=='undefined')module.exports=journey;
