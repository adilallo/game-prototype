// Historical timing and saved-route regressions run before the current
// dialogue checks. Neither the Atlas nor the reader loads this old model.
console.log('Earlier design fixtures');
const assert=require('node:assert/strict');
const {tracks,fresh,deal,options,routes,advance,record}=require('./scenes.js');
const E=require('../../game/engine.js');
assert.deepEqual(tracks.map(t=>t.toLowerCase()),E.TRACK_IDS);
// Retain the comparison with the playable rule, separately from the proposal.
function original(replies){
  const s={way:E.newWay(),parts:[],evidence:{},bills:{debt:0,offload:0,load:0},log:[]};
  const offers=[];
  replies.forEach((t,i)=>{
    s.run=i+2;s.phase='turning';
    s.turning={stage:'reply',part:i<6?i:null,lines:[]};
    E.apply(s,E.legalActions(s)[t]);
    if(s.turning.stage==='yes')offers.push([s.run,E.TRACK_IDS.indexOf(s.turning.way)]);
    if(s.turning.stage!=='end')E.apply(s,E.legalActions(s)[0]);
    if(s.phase==='sign')E.apply(s,E.legalActions(s)[0]);
  });
  return offers;
}
let early=0,off=0;
for(let n=0;n<256;n++){
  const replies=Array.from({length:4},(_,i)=>(n>>(i*2))&3);
  const [[run,t]]=original(replies);
  if(run===4)early++;
  if(t!==replies[run-2])off++;
}
assert.equal(early,16);assert.equal(off,72);
const {shapes,LINK,resolve}=require('./scenes.js');
assert.equal(Object.values(shapes).reduce((n,s)=>n+s.weight,0),100);
const seen=new Set();
let checked=0;
function walk(s,version){
  const plan=deal(s,version);
  seen.add(plan.form);
  assert.notEqual(plan.form,s.history.at(-1)?.form);
  assert.deepEqual(options(plan,[]),[0,1,2,3].filter(t=>plan.length>1||!s.held.includes(t)));
  const forced=s.history.length===2&&!s.held.length;
  assert.equal(plan.form==='converge',forced);
  for(const r of routes(plan)){
    assert.equal(r.length,plan.length);
    if(forced)assert.deepEqual(options(plan,[r[0]]),s.history.map(h=>h.next));
    for(let i=1;i<r.length;i++)assert.ok(options(plan,r.slice(0,i)).length>=2);
    const next=advance(s,plan,r),h=next.history.at(-1);
    assert.deepEqual(h.route,r);
    if(h.from!=null)assert.ok(s.history[h.from-2].route.includes(r[1]));
    assert.equal(next.counts.reduce((a,b)=>a+b),next.history.length);
    next.counts.forEach((n,t)=>assert.equal(n,s.counts[t]+Number(t===r.at(-1))));
    assert.equal(next.held.length,new Set(next.held).size);
    if(h.offer!==null){
      assert.equal(h.offer,r.at(-1));
      assert.equal(next.counts[h.offer],s.held.length?3:2);
    }
    assert.equal(next.capacity, h.grew?s.capacity+1:s.capacity);
    assert.equal(h.grew, s.history.some(a=>a.route.includes(h.next)) && s.capacity===3);
    if(h.grew)assert.ok(s.history[h.growthFrom-2].route.includes(h.next));
    if(h.run<4)walk(next,version);
    else{
      assert.equal(next.held.length,1);
      assert.equal(next.capacity,4);
      const expected=next.history[0].next===next.history[1].next?3:4;
      assert.equal(next.history.find(a=>a.offer!==null).run,expected);
      checked++;
    }
  }
}
for(const version of [101,405,0,1,7,42,100,4294967295])walk(fresh(),version);
assert.equal(seen.size,7);
console.log('All',checked,'opening routes across eight layouts passed. Six normal forms and the first boon return covered.');

// The same branch can grow through a connection or score a track point.
const path=[[0],[2,1],[1,0],[2]];
const fourth=record(path,101);
assert.deepEqual(fourth.history.map(h=>h.capacity),[3,3,4,4]);
assert.deepEqual(fourth.held,[0]);
assert.equal(fourth.history[2].growthFrom,2);
const fork=deal(fourth,101);
assert.deepEqual(options(fork,[1,3]),[1,3,LINK]);
const linked=advance(fourth,fork,[1,3,LINK]);
assert.deepEqual(linked.history.at(-1).link,{pair:[3,2],from:5});
assert.equal(linked.capacity,5);
assert.deepEqual(linked.counts,fourth.counts);
assert.deepEqual(linked.held,fourth.held);
assert.deepEqual(record([...path,[1,3,LINK]],101),linked);
assert.deepEqual(record(path,101),fourth);
const after=deal(linked,101);
assert.deepEqual(advance(linked,after,routes(after)[0]).history.at(-1).opening,[3,2]);
for(const t of [1,3]){
  const scored=advance(fourth,fork,[1,3,t]);
  assert.equal(scored.capacity,4);
  assert.equal(scored.counts[t],fourth.counts[t]+1);
}
assert.throws(()=>advance(fourth,fork,[1,3]));
assert.throws(()=>advance(fresh(),deal(fresh(),101),[LINK]));
const slow=record([...path,[2,1,1],[0,2,1]],101);
assert.equal(slow.capacity,5);
assert.equal(slow.history.at(-1).growthFrom,6);
const fast=record([[2],[2,0,2],[3,2,1],[1,1,1,1]],101);
assert.deepEqual(fast.history.map(h=>h.capacity),[3,4,4,5]);
assert.deepEqual(fast.held,[2]);
// A reply that never scored can also lead to growth, before any boon.
let unscored=false,brief=false,afterFive=false;
for(const version of [0,1,7,42,101,405,800,999]){
  const first=deal(fresh(),version);
  for(const r of routes(first)){
    if(r.length<2)continue;
    const s=advance(fresh(),first,r),second=deal(s,version);
    for(const reply of routes(second)){
      if(reply.at(-1)===r.at(-1)||!r.includes(reply.at(-1)))continue;
      const next=advance(s,second,reply);
      assert.equal(next.capacity,4);
      assert.equal(next.held.length,0);
      unscored=true;
    }
  }
  for(const preferLinks of [true,false]){
    let s=fresh();
    const pairs=new Set(),chosen=[];
    while(s.held.length<4){
      const plan=deal(s,version),paths=routes(plan);
      assert.ok(paths.length);
      for(const r of paths){
        const pick=resolve(s,r),endings=options(plan,r.slice(0,-1));
        const scoring=endings.filter(t=>t!==LINK);
        assert.ok(scoring.length>=Math.min(2,4-s.held.length));
        assert.ok(scoring.every(t=>!s.held.includes(t)));
        assert.ok(pick.capacity<=5 && pick.capacity>=s.capacity);
        if(pick.link){
          assert.equal(r.at(-1),LINK);
          assert.deepEqual(pick.counts,s.counts);
          assert.equal(pick.offer,null);
          const [a,b]=pick.link.pair;
          assert.notEqual(a,b);
          assert.ok(s.history[pick.link.from-2].route.includes(b));
          assert.ok(!pairs.has([a,b].sort().join('/')));
          if(plan.length===1)brief=true;
          if(s.capacity===5)afterFive=true;
        }
      }
      const r=(preferLinks && paths.find(p=>p.at(-1)===LINK))||paths[0];
      chosen.push(r);
      s=advance(s,plan,r);
      const h=s.history.at(-1);
      if(h.link)pairs.add(h.link.pair.slice().sort().join('/'));
      if(h.grew){
        const previous=s.history.slice(0,-1).findLast(x=>x.grew);
        assert.ok(h.growthFrom>(previous?.run??1));
      }
      assert.equal(s.counts.reduce((a,b)=>a+b),chosen.length-pairs.size);
      assert.ok(chosen.length<=17);
    }
    assert.equal(s.capacity,5);
    assert.equal(s.history.at(-1).run,12+pairs.size);
    assert.ok(!preferLinks||pairs.size>0);
    assert.deepEqual(s,record(chosen,version));
    assert.deepEqual(routes(deal(s,version)),[]);
  }
}
assert.ok(unscored && brief && afterFive);
console.log('Growth before a boon, capacity on runs 5–7, connections, alternate endings and replay passed.');

// Two voices uses the same branch generator but a separate body and event clock.
const journey=require('./journey.js');
const {replay,currentPlan}=journey;
// Keep the old generator's regression cases out of the playthrough.
const exampleVersion=id=>id==='pause'?15:id==='route'?24:101;
const examples={...journey.examples,
  route:['fall','open',2,0,1],
  pause:['pass','fall','open',0,1,1,'wake','pass'],
  overcome:['pass','fall','open',3,'wake','pass','pass'],
  follow:['pass','fall','open',3,'wake','pass','pass','open',0,0,'fall',
    'wake','pass','pass','pass','open',1,0,'sign:Mandate','fall','wake','open',3,3,'pass'],
  unlock:['pass','pass'],
  both:['pass','pass','pass','pass','fall','wake','pass','pass','pass'],
  boon:['fall','open',0,'wake','pass','pass','fall','open',0],
  connection:['fall','open',0,'wake','fall','open',2,1,'wake','fall','open',1,0,'sign:Yield',
    'wake','pass','pass','fall','open',2,'wake','pass','pass','open',1,3],
};
examples.six=[...examples.follow,'open',0,3,3,'sign:Habitat','pass','pass','pass','fall',
  'wake','pass','pass','pass','pass','open',2,0,1,'pass','fall','open',1,2,2,
  'wake','pass','pass','pass','pass','pass'];
examples.callback=[...examples.follow,'open',0,3];
examples.last=[...examples.six,'fall','open',1,1,'wake','fall','open',0,2,1,2,
  'wake','fall','open',1,2,2,'sign:Exit','wake','fall','open'];
examples.silent=[...examples.last,1,'end2:1','sign:Yield','wake'];
assert.deepEqual(journey.signs,E.FAMILY_IDS);
for(const [id,path] of Object.entries(examples))replay(path,exampleVersion(id),0,0,Object.hasOwn(journey.examples,id));
function places(actions,expected){
  const s=replay(actions);
  assert.deepEqual([s.places,s.eligible,s.unlocked],expected);
  assert.ok(!('capacity' in s.talk));
}
const pass=['pass','pass'];
places(pass,[3,3,4]);
places([...pass,...pass],[3,3,5]);
const second=[...pass,'fall','wake'];
places(second,[3,4,4]);
places([...second,...pass],[4,4,4]);
places([...second,...pass,...pass],[4,4,5]);
const inherited=[...pass,...pass,'fall','wake'];
places(inherited,[3,5,5]);
places([...inherited,...pass],[4,5,5]);
places([...inherited,...pass,...pass],[5,5,5]);
assert.equal(replay(['restart','restart']).pending,null);
assert.equal(replay(['restart','restart']).body,1);
assert.equal(replay(pass).pending,null);
assert.equal(replay(examples.delayed).pending.body,'Body 1');
assert.equal(replay(examples.delayed).pending.read,false);
assert.equal(replay(examples.delayed).talk.history.length,0);
assert.equal(replay([...examples.harvest,'pass']).status,'escaped');
assert.equal(replay([...examples.harvest,'pass']).talk.held.length,0);
assert.equal(replay([...examples.harvest,'pass']).pending.read,false);
assert.equal(replay([...pass,...pass,...pass]).status,'escaped');
assert.throws(()=>replay([...examples.harvest,'pass','open']));
assert.throws(()=>replay(['pass','restart']));
assert.throws(()=>replay(['pass','wake']));

const resumed=[...examples.boon,'later','wake','restart','restart'];
assert.deepEqual(replay(resumed).pending.replies,[0]);
assert.equal(replay(resumed).talk.history.length,1);
const earned=[...resumed,'open',0];
const saved=replay(earned);
assert.equal(saved.talk.history[1].sent,'Body 2');
assert.equal(saved.talk.history[1].answered,'Body 3 · attempt 3');
assert.deepEqual(saved.talk.held,[0]);
assert.equal(journey.owed(saved),0);
assert.throws(()=>replay([...earned,'open']));
const assigned=[...earned,'fall','wake','sign:Yield'];
assert.deepEqual(replay(assigned).signs,{0:'Yield'});
assert.deepEqual(replay(JSON.parse(JSON.stringify(assigned))).talk,saved.talk);
assert.throws(()=>replay([...assigned,'sign:Exit']));
assert.equal(replay(assigned).pending.body,'Body 3 · attempt 3');
assert.equal(replay([...second,'open',0,...pass]).pending.source,'First use of place 4');
assert.equal(replay([...second,...pass]).pending.source,'Fell at Test 3');

// Hand-built branch fixtures. No tests need to be passed to reply, and no
// number of replies or connections can earn a place.
const events=[];
function respond(route){
  if(events.length)events.push('wake');
  events.push('fall','open',...route);
}
respond([0]);respond([2,1]);respond([1,0]);respond([2]);respond([1,3,LINK]);
const connectionState=replay(events);
assert.deepEqual(connectionState.talk.history.at(-1).link.pair,[3,2]);
assert.deepEqual(connectionState.talk.counts,[2,1,1,0]);
places(events,[3,3,3]);
const {REVISIT}=require('./scenes.js');
for(let i=0;i<12 && replay(events).talk.held.length<4;i++){
  const s=replay(events);
  const choices=routes(currentPlan(s));
  assert.ok(choices.every(r=>!r.includes(REVISIT)));
  respond(choices.find(r=>Number.isInteger(r.at(-1))));
}
const allHeld=replay(events);
assert.equal(allHeld.talk.held.length,4);
assert.deepEqual(routes(currentPlan(allHeld)),[]);
assert.equal(replay([...events,'wake','fall']).pending,null);
assert.throws(()=>replay([...events,'wake','fall','open']));
assert.equal(replay([...events,'wake',...pass]).unlocked,4);
assert.equal(replay([...events,'wake',...pass,...pass,...pass]).status,'escaped');
console.log('Two voices passed. Deferred growth, delayed replies, restart, signs, connections, four boons and silent escape covered.');

// Replay the same six bodies, signs and dialogue with each timing rule.
// When a message moves earlier, answering at the original fall still works.
const six=[...examples.six,'pass'];
const oldSix=['pass','fall','open',3,'wake',...pass,'fall','open',0,0,
  'wake',...pass,'pass','open',1,0,'sign:Mandate','fall','wake','open',3,3,
  ...pass,...pass,'fall','open',0,3,3,'sign:Habitat',
  'wake',...pass,...pass,'open',2,0,1,'pass','fall','open',1,2,2,
  'wake',...pass,...pass,...pass];
const originalSix=replay(oldSix,101,oldSix.length);
const mixedSix=replay(six);
assert.deepEqual(originalSix.talk.history.map(h=>h.kind),['fall','fall','growth','fall','fall','growth','fall']);
assert.deepEqual(mixedSix.talk.history.map(h=>h.kind),['fall','return','growth','fall','follow','growth','fall']);
assert.deepEqual(replay(oldSix).talk,mixedSix.talk);
assert.equal(mixedSix.body,6);
assert.equal(mixedSix.status,'escaped');
assert.deepEqual(mixedSix.talk.counts,[2,1,1,3]);
assert.deepEqual(mixedSix.signs,{0:'Mandate',3:'Habitat'});
assert.deepEqual(mixedSix.talk.history.map(h=>h.route),originalSix.talk.history.map(h=>h.route));
assert.deepEqual(mixedSix.log.map(r=>[r.places,r.eligible,r.unlocked]),originalSix.log.map(r=>[r.places,r.eligible,r.unlocked]));
const follow=replay(examples.follow);
assert.deepEqual(follow.pending.reference,{exchange:1,track:3});
assert.ok(follow.pending.prompt.includes('Occult'));
assert.deepEqual(replay([...examples.follow,'fall','wake']).pending,follow.pending);
assert.deepEqual(replay([...examples.overcome,'fall']).pending,replay(examples.overcome).pending);
const later=replay([...examples.overcome,'open',0,'later','fall','wake','restart']);
assert.deepEqual(later.pending.replies,[0]);
assert.equal(later.pending.kind,'return');
assert.equal(later.pending.body,'Body 2');
assert.equal(replay([...examples.overcome,'open',0,0,'fall']).pending,null);
const quietVersion=exampleVersion('pause');
assert.equal(replay(examples.pause,quietVersion).pending.kind,'pause');
assert.equal(replay([...examples.pause.slice(0,-1),'restart','pass'],quietVersion).pending.kind,'pause');
const quietReply=routes(currentPlan(replay(examples.pause,quietVersion)))[0];
assert.equal(replay([...examples.pause,'open',...quietReply,'fall'],quietVersion).pending,null);
assert.equal(replay(['pass','fall','wake','pass','pass']).pending.body,'Body 1');
assert.equal(replay(['pass','fall','open',0,'wake','pass']).pending,null);
const doubleGrowth=[...pass,...pass,'fall','open',0,'wake',...pass,'open',0,0,...pass];
const bothOpen=replay(doubleGrowth);
assert.equal(bothOpen.pending.source,'First use of place 5');
assert.equal(bothOpen.sent,2);
assert.equal(replay([...doubleGrowth,'open',...routes(currentPlan(bothOpen))[0],'fall']).pending,null);
console.log('Mixed timing passed. Six bodies, seven exchanges, two boons. Unfinished replies and first growth preserved.');

// First-time guidance is rendered at the event, never sent as dialogue.
const latest=path=>replay(path).log.at(-1);
assert.equal(latest([]).guide,'intro');
assert.equal(latest(['pass']).guide,'big');
assert.equal(latest(['pass']).mode,'record');
assert.deepEqual(latest(['pass']).channel,[]);
assert.equal(latest(pass).guide,null);
assert.equal(latest([...second,...pass]).guide,'heap');
assert.equal(latest(examples.advice).mode,'advice');
assert.equal(latest([...second,...pass,'pass']).mode,'record');
assert.equal(latest(examples.harvest).guide,'harvest');
const firstPing=replay(examples.first);
assert.equal(journey.sender(firstPing),'Voice');
assert.deepEqual(firstPing.log.at(-1).channel,[{speaker:'System assistant',text:firstPing.assistant}]);
const deferred=[...examples.first,'later','wake'];
assert.equal(replay(deferred).pending.read,false);
assert.equal(replay(deferred).pending.prompt,firstPing.pending.prompt);
assert.throws(()=>replay([...deferred,'later']));
const readAgain=[...deferred,'open','later','open'];
const transcript=latest(readAgain).channel;
assert.deepEqual(transcript.map(m=>m.speaker),['System assistant','Voice']);
assert.equal(transcript.at(-1).sent,'Body 1');
assert.equal(transcript.at(-1).text,firstPing.pending.prompt);
const answered=replay([...readAgain,3]);
assert.equal(answered.log.at(-1).channel.at(-1).speaker,'You');
assert.equal(journey.sender(answered),'Voice');
assert.deepEqual(answered.talk,replay([...examples.first,'wake','open',3]).talk);
assert.equal(latest([...readAgain,3,...pass]).warning,undefined);
assert.equal(latest([...readAgain,3,...pass,'open']).channel.at(-1).speaker,'Voice');
console.log('Body channel passed. Separate assistant notices, deferred listening and voice continuity covered.');

// The same scoring reply can reach a different leaf without another point.
for(const [via,branch] of [[1,'A'],[0,'B']]){
  const path=['fall','open',0,'wake','fall','open',2,1,'wake','fall','open',via];
  for(const [choice,number] of [[1,1],['end2:1',2]]){
    const s=replay([...path,choice]);
    assert.deepEqual(s.talk.held,[1]);
    assert.equal(s.talk.history.at(-1).node,branch+number);
    assert.deepEqual(s.talk.counts,[1,2,0,0]);
    assert.equal(s.decisions.at(-1),path.length);
  }
}
const recalled=replay([...examples.callback,'end2:3']);
assert.deepEqual(recalled.talk.held,[0,3]);
assert.equal(recalled.talk.history.at(-1).callback,0);
assert.equal(recalled.talk.history.at(-1).node,'A2');
assert.equal(recalled.talk.history[2].node,'B1');
assert.equal(recalled.talk.counts[0],2);
const lastTrack=replay(examples.last);
assert.deepEqual(lastTrack.talk.held,[0,3,2]);
assert.deepEqual(options(currentPlan(lastTrack),[1]),[1,'end2:1']);
const silent=replay(examples.silent);
assert.equal(silent.talk.history.at(-1).node,'B2');
assert.equal(journey.complete(silent),true);
assert.equal(replay([...examples.silent,...pass,...pass,'fall','wake','fall']).pending,null);
assert.equal(replay([...examples.silent,...pass,...pass,...pass]).status,'escaped');

// Check every offered route at each step of a few fixed dialogue fixtures.
// Closed tracks never score, repeat a callback pair or form a new connection.
const {dialogue,basePlan}=require('./scenes.js');
for(const version of [0,7,42,101,405,800]){
  let t=dialogue();
  while(t.held.length<4){
    const plan=deal(t,version),paths=routes(plan);
    assert.ok(paths.length);
    assert.ok(t.history.length<17);
    for(const r of paths){
      assert.equal(r.length,plan.length);
      const result=resolve(t,r);
      const memories=r.filter(x=>t.held.includes(x));
      assert.ok(memories.length<=1);
      assert.ok(!t.held.includes(result.next));
      assert.equal(result.revisit,false);
      if(result.link){
        assert.ok(!memories.length);
        assert.ok(result.link.pair.every(x=>!t.held.includes(x)));
      }else{
        assert.equal(result.callback,memories[0]);
        if(memories.length)assert.ok(!t.history.some(h=>h.callback===memories[0] && h.next===result.next));
        assert.match(result.node,result.offer!==null?/^[AB][12]$/:/^(Start|A|B)$/);
      }
    }
    const route=paths.find(r=>r.includes(LINK))||paths.find(r=>r.some(x=>t.held.includes(x)))||paths[0];
    t=advance(t,plan,route);
    if(t.history.length===3)assert.equal(t.held.length,1);
  }
  assert.deepEqual(routes(deal(t,version)),[]);
  assert.equal(t.counts.reduce((a,b)=>a+b),11);
}
// An old draft with a standalone revisit is readable, but the next fall is quiet.
let oldTalk=dialogue();
const older=[];
for(let i=0;i<12;i++){
  const plan=basePlan(oldTalk,101);
  const path=routes(plan).find(r=>i===11?r.includes(REVISIT):Number.isInteger(r.at(-1)));
  oldTalk=advance(oldTalk,plan,path);
  if(i)older.push('wake');
  older.push('fall','open',...path);
}
const migrated=replay([...older,'wake','fall'],101,0,older.length);
assert.equal(migrated.talk.history.at(-1).revisit,true);
assert.equal(migrated.pending,null);
console.log('Finite tracks passed. Four endings, one-use callbacks, silence and old drafts covered.');

// Each intermediate choice retains the siblings from that exact turn.
const flow=replay(examples.route,exampleVersion('route'));
const steps=flow.steps[0],ids=step=>step.choices.map(c=>c.id);
assert.deepEqual(steps.map(ids),[[0,1,2,3],[3,1,0],[0,1]]);
assert.deepEqual(steps.map(step=>step.choice),[2,0,1]);
assert.deepEqual(flow.talk.counts,[0,1,0,0]);
for(const [i,step] of steps.entries()){
  const before=replay(examples.route.slice(0,step.index),flow.version);
  assert.deepEqual(journey.replyStep(before).choices,step.choices);
  assert.deepEqual(before.pending.replies,[2,0,1].slice(0,i));
  assert.equal(before.talk.history.length,0);
}
assert.deepEqual(saved.steps[1].map(step=>step.body),['Body 2','Body 3 · attempt 3']);
assert.equal(recalled.steps[4][0].choices.find(c=>c.id===0).memory,'B1');
assert.equal(recalled.steps[4].at(-1).choice,'end2:3');
assert.equal(connectionState.steps.at(-1).at(-1).choices.find(c=>c.id===LINK).link.from,4);
assert.equal(migrated.steps.at(-1).at(-1).choice,REVISIT);
assert.deepEqual(mixedSix.steps.map(steps=>steps.map(step=>step.choice)),mixedSix.talk.history.map(h=>h.route));
console.log('Exchange map passed. Siblings, individual rewind, cross-body replies and non-scoring choices covered.');

// Continuous path, citations to actual earlier decisions, and alternate replies.
const tree=require('./tree.js');
const journeySix=replay(examples.six),unchanged=JSON.stringify(journeySix);
const bands=tree.rows(journeySix);
assert.equal(bands.length,7);
assert.deepEqual(tree.reasons(journeySix,2,bands[2])[0].refs,[{run:1,step:0},{run:2,step:1}]);
assert.ok(tree.reasons(journeySix,4,bands[4]).some(n=>n.text==='Recalls Mask B1' && n.refs[0].run===3));
assert.deepEqual(tree.preview(journeySix,0,[0]).change,{
  index:1,step:1,before:['Mask','Glitch'],after:['Mask · A1','Mask · A2','Ghost'],via:['Mask']
});
assert.ok(tree.preview(journeySix,1,[2]).options.length);
assert.deepEqual(tree.preview(journeySix,4,[0,3,'end2:3']).change.after,['Recall Mask B1','Ghost','Glitch','Recall Occult A2']);
assert.equal(tree.rows(firstPing).length,0);
assert.equal(tree.rows(replay(examples.callback)).at(-1).steps.at(-1).choice,undefined);
assert.equal(tree.rows(replay([...examples.callback,'later'])).at(-1).steps.length,2);
for(const state of [journeySix,silent,migrated,flow,recalled,connectionState]){
  for(const [i,band] of tree.rows(state).entries()){
    for(const {refs} of tree.reasons(state,i,band)){
      for(const ref of refs)assert.ok(ref.run<=i && state.steps[ref.run-1][ref.step]);
    }
    const prefix=[];
    for(const step of band.steps){
      if(step.choice===undefined)break;
      for(const c of step.choices){
        if(c.id===step.choice)continue;
        const route=[...prefix,c.id];
        let alt=tree.preview(state,i,route);
        while(alt.options){
          assert.ok(route.length<4);
          route.push(alt.options[0].id);
          alt=tree.preview(state,i,route);
        }
        assert.ok(alt.ending);
        if(alt.change)assert.ok(alt.change.index>i);
      }
      prefix.push(step.choice);
    }
  }
}
assert.equal(JSON.stringify(journeySix),unchanged);
console.log('Continuous tree passed. Source replies, alternative menus and non-destructive previews covered.');

// Direct questions use synthetic test outcomes and no game state.
{
  const F=require('./discoveries.js');
  const run=events=>replay(events,101,0,0,true,0,false);
  const next=events=>events.push(...journey.ahead(run(events)).steps);
  const assistantOnly=s=>s.log.map(row=>row.channel.filter(m=>m.speaker==='System assistant'));
  const noOutsideKnowledge=/\b(voice|visitor|sender|source|message|channel|interrupt\w*|swimmer|passage|reeds?|bank|shells?|shallows|gate|arch|steps?|path|footholds?|water|hinge|lamp|post|guide|thread|bond)\b/i;
  const entries=s=>s.field.file.map(entry=>entry.report);
  for(const path of F.paths)assert.doesNotMatch(path.ask+' '+path.system,noOutsideKnowledge);
  // Standard timing follows the body that received the question. Do not
  // count an extra line, a paused question or a social visit as a decision.
  const paced=events=>replay(events,101,0,0,true);
  const visit=['wake','fall','open'];
  const ids=events=>journey.replyStep(paced(events)).choices.map(c=>c.id);
  for(let t=0;t<4;t++){
    const early=[...examples.tag,'field:turn',t,...visit,t,...visit];
    assert.equal(paced(early).body,3);
    assert.ok(!ids(early).includes(t));
    const fourth=[...early,'say:please','rest',...visit];
    const delayed=[...fourth,'later','wake','open'];
    assert.equal(paced(delayed).body,5);
    assert.equal(paced(delayed).pending.sentBody,4);
    assert.deepEqual(ids(delayed),ids(fourth));
    assert.ok(!ids(delayed).includes(t));
    assert.throws(()=>paced([...delayed,'end2:'+t]),/Unavailable/);
    const fifth=[...fourth,'say:late','rest',...visit];
    assert.equal(paced(fifth).body,5);
    assert.equal(paced(fifth).talk.counts[t],2);
    assert.deepEqual(paced(fifth).talk.held,[]);
    assert.ok(ids(fifth).includes('end2:'+t));
    const extra=journey.menu(paced(fifth)).turns[0].id;
    assert.deepEqual(ids([...fifth,extra]),ids(fifth));
    for(const answer of [t,'end2:'+t]){
      const direct= paced([...fifth,answer]);
      const heard= paced([...fifth,extra,answer]);
      assert.deepEqual(direct.talk.held,[t]);
      assert.deepEqual(heard.talk.held,[t]);
      assert.deepEqual(heard.field.file,direct.field.file);
      assert.equal(heard.talk.history.at(-1).sentBody,5);
      const later=paced([...examples.seventh,answer]);
      assert.equal(later.body,7);
      assert.equal(later.talk.counts[t],2);
      assert.deepEqual(later.talk.held,[t]);
      assert.equal(tree.preview(later,4,[answer]).ending.offer,t);
      const nextSubject=(t+1)%4;
      const nextVisit=[...examples.seventh,answer,...visit];
      assert.ok(!ids(nextVisit).includes('end2:'+nextSubject));
      assert.deepEqual(paced([...nextVisit,nextSubject,...visit,nextSubject]).talk.held,[t,nextSubject]);
    }
    const sixth=examples.seventh.slice(0,-5);
    assert.equal(paced(sixth).body,6);
    assert.ok(!ids([...sixth,'later','wake','open']).includes('end2:'+t));
  }
  assert.deepEqual(paced([...examples.fifth,'say:mistake',0]).talk.held,[0]);
  const idle=[...examples.quiet,'say:fine','rest','fall'];
  for(let i=0;i<6;i++)idle.push(...visit,'say:late','rest');
  assert.deepEqual(paced(idle).talk.counts,[0,0,0,0]);
  assert.deepEqual(paced(idle).talk.held,[]);
  console.log('Boon pacing passed. Four tracks, Body 5 and 7 eligibility, quiet visits, delayed questions and later boons.');
  // The same fall can have different meanings. Only the player's account
  // changes the next question. Closing the subject also closes a prior disclosure.
  const returnAfterFall=(...keys)=>paced([...examples.fallQuestion,...keys.map(k=>'say:'+k),'rest',...visit]);
  const deliberate=returnAfterFall('experiment');
  const accidental=returnAfterFall('scared');
  const declined=returnAfterFall('unsaid');
  const closed=returnAfterFall('experiment','unsaid');
  assert.match(deliberate.pending.prompt,/you said you fell on purpose/i);
  assert.deepEqual(journey.menu(deliberate).turns.map(t=>t.key),['found','reconsider','unsaid']);
  assert.match(accidental.pending.prompt,/you said you were trying to stay up/i);
  assert.equal(declined.pending.prompt,closed.pending.prompt);
  assert.doesNotMatch(declined.pending.prompt,/purpose|trying|fall|why|you said/i);
  for(const state of [deliberate,accidental,declined,closed]){
    assert.equal(state.body,2);
    assert.deepEqual(state.talk.counts,[0,0,0,0]);
    assert.deepEqual(state.field.file,[]);
    assert.deepEqual(assistantOnly(state),assistantOnly(declined));
  }
  const carrying=paced(examples.carried);
  assert.equal(carrying.body,6);
  assert.equal(carrying.talk.history.at(-1).answeredBody,5);
  assert.deepEqual(carrying.talk.held,[0]);
  assert.equal(carrying.signs[0],'Yield');
  assert.match(F.paths[0].Start[1],/picture keeps looking/);
  assert.match(F.paths[0].voice,/before you spoke/);
  console.log('Voice continuity passed. Voluntary disclosures, privacy and a boon across bodies covered.');
  const meeting=run(examples.name);
  assert.equal(meeting.test,3);
  assert.deepEqual(meeting.field.answer,F.paths[0].A);
  assert.equal(meeting.field.visits.at(-1).entry.report,F.paths[0].A[3]);
  for(const example of [examples.tag,examples.name,examples.bank,examples.returning]){
    const s=run(example);
    assert.doesNotMatch(assistantOnly(s).flat().map(m=>m.text).join(' '),noOutsideKnowledge);
  }
  const inspect=(events,t)=>events.push(t,'field:find'+t);
  // Tone and company are independent of the four decisions. The same
  // line can lead to several tracks, or to an entire visit with no point.
  const heard=run(examples.talk);
  const straight=run([...examples.tag,'field:turn']);
  assert.deepEqual(heard.talk,straight.talk);
  assert.deepEqual(heard.field,straight.field);
  assert.deepEqual(assistantOnly(heard),assistantOnly(straight));
  assert.deepEqual(journey.menu(heard).subjects,[0,1]);
  assert.throws(()=>run([...examples.talk,'say:like']),/Unavailable/);
  assert.throws(()=>run([...examples.tag,'rest']),/Unavailable/);
  assert.throws(()=>replay([...examples.first,'open','field:turn','say:watching']),/Unavailable/);
  const resume=run([...examples.talk,'later','wake','open']);
  assert.deepEqual(resume.pending.turns,heard.pending.turns);
  assert.deepEqual(journey.menu(resume),journey.menu(heard));
  // The same request for company can introduce the crossing, ask where
  // to start, or ask how to get back. A personal aside is none of these.
  const crossingBack=[...examples.compare,'field:pair01',...visit,'say:company'];
  const crossingNew=[...examples.tag,'field:arch','say:far','say:together','say:company'];
  for(const [events,node,question] of [
    [crossingNew,'Start',/assistant/],
    [examples.crossing,'A',/start/],
    [crossingBack,'B',/way back/]
  ]){
    const state=paced(events);
    const turn=state.pending.turns.at(-1);
    assert.match(turn.q,/come with me/);
    assert.match(turn.a,/hear me all the way to the arch/);
    const crossing=journey.replyStep(state).choices.find(c=>c.id===1);
    assert.equal(crossing.node,node);
    assert.match(crossing.words[0],question);
    assert.deepEqual(journey.menu(state).turns.map(line=>line.key),['slow','companyOnly']);
    assert.deepEqual(journey.menu(state).subjects,[1]);
    const beside=paced([...events,'say:companyOnly']);
    assert.deepEqual(journey.menu(beside).subjects,[]);
    assert.deepEqual(journey.menu(beside).turns.map(line=>line.key),['staying']);
    assert.deepEqual(ids([...events,'say:companyOnly']),ids(events));
    assert.deepEqual(beside.talk,state.talk);
    const stones=[...events,'say:slow'];
    assert.match(paced(stones).pending.turns.at(-1).a,/flat stones/);
    for(const route of [events,stones,[...stones,'say:tide']]){
      assert.ok(journey.menu(paced(route)).subjects.includes(1));
      const result=paced([...route,1]);
      assert.equal(result.talk.history.at(-1).node,node);
      assert.deepEqual(result.field.file,paced([...events,1]).field.file);
    }
  }
  // The last answer, not the saved subject, controls the next menu.
  const aside=[...examples.tag,'field:turn',0,...visit,'say:dislike','say:wave','say:watching'];
  assert.deepEqual(journey.menu(paced(aside)).subjects,[1]);
  const hello=paced([...examples.tag,'field:turn',0,...visit,'say:dislike','rest',...visit,'say:fine']);
  assert.match(hello.pending.turns.at(-1).q,/hello/);
  const warning=paced([...examples.tag,'field:turn','say:strange','say:no','say:scared','rest',...visit,'say:fine']);
  assert.match(warning.pending.turns.at(-1).q,/rather leave it/);
  assert.deepEqual(journey.menu(warning),{turns:[],subjects:[]});
  const quietVisit=run(examples.quiet);
  assert.equal(quietVisit.conversations.length,1);
  assert.equal(quietVisit.conversations[0].rest,true);
  assert.deepEqual(quietVisit.talk,straight.talk);
  assert.match(quietVisit.pending.prompt,/quiet/);
  assert.deepEqual(quietVisit.field.file,[]);
  const stay=[...examples.talk,'say:embarrassed','say:stay',0];
  next(stay);
  assert.match(run(stay).pending.prompt,/wanted to keep talking/);
  const visits=[
    [0,'watching','sound'], [1,'watching','sound'], [2,'strange','miss','walk'], [3,'strange','miss']
  ];
  for(const [t,...lines] of visits){
    const path=[...examples.tag,'field:turn',...lines.map(key=>'say:'+key)];
    const before=run(path);
    assert.ok(journey.menu(before).subjects.includes(t));
    const arrived=run([...path,t]);
    const quick=run([...examples.tag,'field:turn',t]);
    assert.deepEqual(arrived.talk.counts,quick.talk.counts);
    assert.equal(arrived.talk.history.length,1);
    assert.notEqual(arrived.field.answer[0],quick.field.answer[0]);
    assert.deepEqual(tree.preview(arrived,0,[t]).words,[arrived.field.answer]);
    assert.deepEqual(arrived.field.file,[]);
    assert.deepEqual(arrived.talk.history[0].turns,before.pending.turns);
    assert.equal(arrived.talk.history[0].node,'Start');
  }
  // Try all the conversational replies from each opening without simulating
  // any games. A detour must terminate and leave every decision available.
  function explore(path,depth=0){
    assert.ok(depth<10);
    const s=run(path);
    const menu=journey.menu(s);
    assert.ok(menu.subjects.every(t=>!s.talk.held.includes(t)));
    for(const line of menu.turns){
      const extended=[...path,line.id];
      const later=run(extended);
      assert.deepEqual(later.talk,s.talk);
      assert.deepEqual(later.field,s.field);
      assert.ok(later.pending.turns.at(-1).a);
      assert.equal(run([...extended,'rest']).pending,null);
      explore(extended,depth+1);
    }
  }
  explore([...examples.tag,'field:turn']);
  explore(examples.quiet);
  for(let t=0;t<4;t++){
    const events=[...examples.tag,'field:arch',t];
    next(events);
    explore(events);
    events.push(t);
    next(events);
    explore(events);
  }
  console.log('Conversation passed. Unscored replies, callbacks, convergence, endings, pause and replay covered.');
  for(const [id,sight] of [['field:turn','reeds'],['field:arch','arch']]){
    const opening=[...examples.tag,id];
    const first=run(opening);
    assert.deepEqual(first.field.fall,{body:'Body 1',test:'Test 1'});
    assert.equal(first.field.sight,sight);
    assert.equal(first.pending.prompt,F.sights[sight].answer);
    assert.equal(first.talk.history.length,0);
    assert.equal(run(examples.tag).field.sight,null);
    assert.throws(()=>run([...opening,'field:arch']),/Unavailable/);
    const later=[...opening,0,'field:find0','wake','fall','open'];
    const again=run(later);
    assert.deepEqual(again.field.fall,{body:'Body 2',test:'Test 1'});
    assert.match(again.pending.prompt,/picture.*screen/);
    assert.equal(again.field.sight,sight);
    const compared=[...later,2,'field:find2','field:pair02'];
    assert.throws(()=>run([...compared,'field:away']),/Unavailable/);
    const third=[...compared,'wake','restart','restart','fall'];
    assert.deepEqual(run(third).field.visits,run(compared).field.visits);
    assert.equal(run([...third,'field:away']).field.source,'02');
    const waiting=[...third,'wake','field:away','field:repeat'];
    assert.throws(()=>run([...waiting,'field:where']),/Unavailable/);
    const after=run([...waiting,'fall','wake','field:where','field:why','field:thread',...Array(6).fill('pass')]);
    assert.deepEqual(after.field.visits.map(v=>v.body),[1,2,4,4,5]);
    assert.ok(F.departure(after.field).includes(F.sights[sight].final));
  }
  const deferredLook=run(['fall','later','wake','pass','fall','open','field:arch']);
  assert.deepEqual(deferredLook.field.fall,{body:'Body 2',test:'First big test'});
  assert.equal(deferredLook.pending.body,'Body 1');
  const renew=path=>[...path,...(run(path).status==='fallen'?[]:['fall']),'wake'];
  const endings=new Set(),followups=new Set();
  for(let t=0;t<4;t++)for(const branch of ['A','B'])for(const leaf of [1,2]){
    const events=[...examples.tag,'field:turn'];
    inspect(events,t);
    if(branch==='B'){
      const u=(t+1)%4;
      next(events);
      inspect(events,u);
      events.push('field:pair'+F.key([t,u]));
    }
    next(events);
    const before=run(events);
    const question=journey.replyStep(before).choices.find(c=>c.id===t);
    assert.equal(question.node,branch);
    assert.equal(!!question.connection,branch==='B');
    const lead=['like','company','wrong','help'][t];
    // For B, open this subject second so its question is the one heard.
    const other=(t+1)%4;
    const focused=branch==='A'?events:[...examples.tag,'field:turn',other,'field:find'+other,
      ...visit,t,'field:find'+t,'field:pair'+F.key([t,other]),...visit];
    const mid=run([...focused,'say:'+lead]);
    assert.ok(journey.menu(mid).subjects.includes(t));
    const contextual=journey.replyStep(mid).choices.find(c=>c.id===t);
    assert.equal(contextual.node,branch);
    assert.deepEqual(contextual.words.slice(2),question.words.slice(2));
    events.push(t);
    next(events);
    const options=journey.replyStep(run(events)).choices;
    const extra=journey.menu(run(events)).turns[0].id;
    const afterAside=run([...events,extra]);
    assert.deepEqual(journey.menu(afterAside).subjects,[t]);
    assert.deepEqual(journey.replyStep(afterAside).choices,options);
    assert.equal(options.filter(c=>c.offer===t).length,2);
    events.push(leaf===1?t:'end2:'+t);
    const s=run(events);
    const h=s.talk.history.at(-1);
    assert.equal(h.node,branch+leaf);
    assert.deepEqual(s.talk.held,[t]);
    assert.equal(s.talk.counts[t],3);
    assert.deepEqual(s.field.answer,F.paths[t][h.node]);
    const scene=s.field.visits.at(-1);
    assert.equal(scene.marks[t],h.node);
    assert.equal(scene.text,s.field.answer[2]);
    assert.equal(scene.report,s.field.answer[3]);
    assert.doesNotMatch(entries(s).join(' '),noOutsideKnowledge);
    assert.ok(scene.report&&scene.cause);
    assert.equal(s.field.visits[0].marks[t],undefined);
    endings.add(s.field.answer[2]);
    const revisit=run([...renew(events),'field:away','field:repeat']);
    assert.equal(revisit.field.source,String(t));
    assert.equal(revisit.field.sourceMode,h.node);
    assert.deepEqual(revisit.field.file,s.field.file);
    assert.deepEqual(revisit.field.visits.at(-1).entry,s.field.file.at(-1));
    followups.add(revisit.field.notes.at(-1).q);
    if(!t&&h.node==='B1'){
      const arch=events.map(event=>event==='field:turn'?'field:arch':event);
      const otherMeeting=run([...renew(arch),'field:away','field:repeat']);
      assert.match(revisit.field.notes.at(-1).a,/reeds/);
      assert.match(otherMeeting.field.notes.at(-1).a,/arch/);
      assert.deepEqual(revisit.field.file,otherMeeting.field.file);
    }
    assert.deepEqual(run(events.slice(0,-1)).talk.held,[]);
    for(const [i,[step]] of s.steps.entries()){
      assert.ok(step.choices.every(c=>c.words[0]&&c.words[1]));
      assert.deepEqual(step.choices,journey.replyStep(run(events.slice(0,step.index))).choices);
      for(const alt of step.choices)assert.ok(tree.preview(s,i,[alt.id]).ending);
    }
  }
  assert.equal(endings.size,16);
  assert.equal(followups.size,16);
  const events=['fall','field:turn','open','later','wake','open'];
  assert.equal(run(events).pending.prompt,F.sights.reeds.answer);
  assert.throws(()=>run([...events,'field:away']),/Unavailable/);
  for(let t=0;t<4;t++){
    if(t)next(events);
    inspect(events,t);
    const prior=run(events);
    const press='field:press'+t;
    const unheard=run([...events,press]).field.notes.at(-1);
    assert.equal(unheard.q,F.paths[t].press);
    events.push('field:ask'+t,press,'field:try'+t);
    const after=run(events);
    assert.notEqual(after.field.notes.at(-2).q,unheard.q);
    assert.equal(after.field.notes.at(-1).index,events.length-1);
    assert.deepEqual(after.talk,prior.talk);
    assert.throws(()=>run([...events,press]),/Unavailable/);
  }
  assert.equal(run(events).field.visits.length,5);
  assert.deepEqual(Object.keys(run(events).field.marks),['0','1','2','3']);
  const attempts=new Set();
  const pairs=F.actions(run(events).field).filter(a=>a.id.startsWith('field:pair'));
  assert.equal(pairs.length,6);
  for(const pair of pairs){
    const state=run([...events,pair.id]);
    assert.equal(state.field.pairs.length,1);
    assert.doesNotMatch(entries(state).join(' '),noOutsideKnowledge);
    assert.equal(state.talk.history.length,4);
    assert.ok(F.actions(state.field).some(a=>a.id==='field:away'));
    assert.deepEqual(state.field.visits.at(-1).links,[pair.subject]);
    const later=renew([...events,pair.id]);
    assert.deepEqual(state.field.visits,run(later).field.visits);
    const choices=F.actions(run(later).field).filter(a=>a.trace);
    assert.equal(choices.length,5);
    assert.equal(run([...later,choices[1].id]).field.source,choices[1].trace);
    const tried=run([...later,'field:away','field:repeat','fall','wake']);
    attempts.add(tried.field.notes.at(-1).a);
    const secondTest=[...later,'field:away','field:repeat','fall','wake','field:again0'];
    const secondState=run(secondTest);
    assert.equal(secondState.field.tested,'0');
    assert.deepEqual(secondState.field.visits.at(-1).entry,state.field.file[0]);
    assert.equal(secondState.field.testBody,tried.field.testBody);
    assert.ok(F.listening(secondState.field));
    assert.throws(()=>run([...secondTest,'field:again0']),/Unavailable/);
    assert.equal(run([...secondTest,'field:listen','field:why','field:again1']).field.proof,3);
    assert.equal(tried.field.tested,pair.subject);
    assert.ok(tried.field.notes.at(-1).a);
    assert.ok(F.actions(tried.field).some(x=>x.id==='field:where'));
    assert.ok(!F.actions(tried.field).some(x=>x.id==='field:cover'));
    const follow=state.pending?(state.pending.open?[]:['open']):journey.ahead(state).steps;
    const following=journey.replyStep(run([...events,pair.id,...follow]));
    assert.deepEqual(following.choices.filter(c=>c.connection).map(c=>c.id),[...pair.subject].map(Number));
  }
  assert.equal(attempts.size,6);
  events.push(...pairs.map(p=>p.id));
  assert.equal(run(events).field.pairs.length,6);
  for(let i=0;i<8;i++){
    if(!run(events).pending)next(events);
    else if(!run(events).pending.open)events.push('open');
    events.push(i%4);
  }
  const all=run(events);
  assert.ok(journey.complete(all));
  assert.equal(journey.ahead(all),null);
  assert.equal(all.talk.history.length,12);
  assert.ok(F.actions(all.field).some(a=>a.id==='field:away'));
  // Identical test outcomes. Asking, waiting, restarting and reading never
  // make an intervention. Trying a different idea leaves a different bank.
  const changes=new Set();
  for(let t=0;t<4;t++){
    const observing=[...examples.tag,'field:turn',t,'field:find'+t];
    const wait=['wake','restart','fall','wake','fall','wake','fall','wake'];
    const quiet=run([...observing,'field:ask'+t,'field:press'+t,...wait]);
    assert.equal(quiet.field.visits.length,1);
    assert.deepEqual(quiet.field.traces,[]);
    assert.ok(!F.canReturn(quiet.field));
    assert.equal(quiet.field.proof,0);
    const changed=[...observing,'field:try'+t];
    assert.throws(()=>run([...changed,'field:away']),/Unavailable/);
    const later=[...changed,...wait];
    assert.deepEqual(run(later).field.visits,run(changed).field.visits);
    assert.equal(run(later).field.marks[t],'trial');
    changes.add(run(later).field.visits.at(-1).text);
    const trial=[...later,'field:away','field:repeat'];
    assert.equal(run(trial).field.tested,String(t));
    assert.throws(()=>run([...trial,'restart','field:call']),/Unavailable/);
    for(const where of ['where','call','listen']){
      const path=[...trial,'fall','wake','field:'+where];
      assert.equal(run(path).field.proof,2);
      const spoken=run([...path,'field:why','field:thread']);
      const skipped=run(['fall','later',...wait,'fall','wake']);
      assert.deepEqual(assistantOnly(spoken),assistantOnly(skipped));
      assert.deepEqual(spoken.field.file,run(changed).field.file);
      assert.ok(!spoken.log.some(row=>row.channel.some(m=>m.speaker==='On the road')));
      assert.equal(run([...path,'field:why']).field.proof,3);
      assert.equal(run(path).field.visits.at(-1).body,6);
      assert.equal(run(path).talk.history.length,1);
    }
  }
  assert.equal(changes.size,4);
  const oldPace=[...examples.compare,'field:pair01','field:away','field:repeat','field:where','field:why'];
  assert.equal(replay(oldPace,101,0,0,true,oldPace.length).field.proof,3);
  assert.throws(()=>run(oldPace),/Unavailable/);
  assert.equal(run([...examples.tag,'later','wake','fall','wake','fall','wake','open','field:arch']).field.visits.length,1);
  console.log('Choice-driven bank passed. Quiet returns, four interventions, six distinct paired tests, earlier views and old drafts.');
  const codas=new Set();
  for(const signal of ['thread','water','decline']){
    const finish=[...examples.bank,'field:away','field:cover','fall','wake','field:where','field:why','field:'+signal];
    const s=run([...finish,...Array(6).fill('pass')]);
    assert.equal(s.status,'escaped');
    assert.equal(s.field.signal,signal);
    assert.equal(s.talk.history.length,2);
    codas.add(F.departure(s.field));
    assert.throws(()=>run([...finish,'field:water']),/Unavailable/);
  }
  assert.equal(codas.size,3);
  assert.equal(run(['fall','later','wake',...Array(6).fill('pass')]).status,'escaped');
  console.log('Direct questions passed. 16 endings, 6 comparisons, spoken evidence, deferral, replay and 3 escape codas covered.');
}

require('./atlas/check.cjs');
require('./atlas/dialogue-check.cjs');
require('./atlas/connected-check.cjs');
