// Hand-built outcomes only. Layout numbers come from the live Two voices
// examples on Dec 15. The deal is the ordinary synthetic rules fixture.
'use strict';
const test = require('node:test');
const A = require('node:assert/strict');
const E = require('../game/engine');
const D = require('../game/data');
const L = require('../game/testlog');
const channel = s => s.way.channel;
const reload = s => E.resume(E.clone(s));
const fresh = (layout=101) => E.newRun(7, {layout});
function go(s,type,match=()=>true) {
  const a = E.legalActions(s).find(x=>x.type===type && match(x));
  A.ok(a, 'missing '+type+' at '+s.run+'/'+(s.step+1)+' '+s.phase);
  E.apply(s,a);
  return a;
}
function wake(s) {
  A.ok(s.over && !s.over.win);
  return E.newRun(7, {way:s.way, runs:s.run-Number(Boolean(s.over.nobody)), bodies:s.bodies});
}
// Supply a final turn with an unambiguous pass/miss, then settle in the
// real engine. Continue through any fallen record to the next real stop.
function finish(s,pass) {
  if(s.phase==='body')go(s,'walk');
  go(s,'leave');
  go(s,'begin');
  s.test.turn=s.test.turns;
  for(const part of s.parts){
    part.bonus=pass?50:0;
    part.cond=pass?part.max:0;
  }
  go(s,'hold');
  go(s,'end-turn');
  A.equal(s.test.result.pass,pass);
  if(!s.over){
    go(s,'continue');
    if(s.phase==='body')go(s,'walk');
  }
}
function play(path,s=fresh()) {
  for(const a of path) {
    if(a==='wake')s=wake(s);
    else if(a==='restart')s=wake(E.giveUp(s));
    else if(a==='open')go(s,'read');
    else if(a==='later')go(s,'later');
    else if(a==='pass'||a==='fall')finish(s,a==='pass');
    else if(typeof a==='string' && a.startsWith('sign:')){
      s.way.met=E.FAMILY_IDS.slice(); // Canvas exposes all six.
      go(s,'assign',x=>E.FAMILY_IDS[x.i]===a.slice(5));
    }else go(s,'reply',x=>x.id===a);
    s=reload(s);
  }
  return s;
}
const follow=['pass','fall','open',3,'wake','pass','pass','open',0,0,'fall',
  'wake','pass','pass','pass','open',1,0,'sign:Mandate','fall','wake','open',3,3,'pass'];
const six=[...follow,'open',0,3,3,'sign:Habitat','pass','pass','pass','fall',
  'wake','pass','pass','pass','pass','open',2,0,1,'pass','fall','open',1,2,2,
  'wake','pass','pass','pass','pass','pass'];
const ids=step=>step.choices.map(x=>x.id);
test('live six-body example, exact sibling order, references, signs and escape',()=>{
  const s=play([...six,'pass']), c=channel(s), h=c.talk.history;
  A.ok(s.over.win);
  A.equal(s.run,6);
  A.deepEqual(h.map(x=>x.kind),['fall','return','growth','fall','follow','growth','fall']);
  A.deepEqual(h.map(x=>x.test),[2,2,2,4,1,4,6]);
  A.deepEqual(h.map(x=>x.steps.map(ids)),[
    [[0,1,2,3]], [[0,1,2,3],[0,2]], [[0,1,2,3],[3,'end2:3',0,'end2:0']],
    [[0,1,2,3],[3,2]], [[0,1,2,3],[3,1],[3,'end2:3',1]],
    [[0,1,2,3],[0,3],[1,2]], [[0,1,2,3],[0,2],[1,2,'link']]
  ]);
  A.deepEqual(h.map(x=>x.node),['Start','Start','B1','A','A1','Start','Start']);
  A.equal(h[3].sent,'Body 3');
  A.equal(h[3].answered,'Body 4');
  A.deepEqual(h[4].reference,{exchange:1,track:3});
  A.equal(h[4].steps[0].choices[0].callback,3);
  A.equal(h[4].from,4);
  A.deepEqual(c.talk.counts,[2,1,1,3]);
  A.deepEqual(s.way.boons,{Mandate:'mask',Habitat:'occult'});
  A.deepEqual(E.TRACK_IDS.map(t=>D.BOONS[t].kind),['worth','unseen','twice','bind']);
  A.deepEqual(E.legalActions(s),[]);
});
test('two qualifications together, first heaps only on expansion, escape with original message unread',()=>{
  let s=fresh();
  const passes=['pass','pass'];
  const tips=()=>channel(s).assistant.map(m=>m.id).filter(id=>id.startsWith('tip.'));
  A.deepEqual(tips(),['tip.intro']);
  s=play(passes,s);
  A.equal(E.slotsOf(s),3);
  A.deepEqual(tips(),['tip.intro','tip.big']);
  A.equal(channel(s).unlocked,4);
  A.notEqual(s.stop.thing.id,'heap');
  s=play(passes,s);
  A.equal(channel(s).notice.id,'qualify.5');
  A.equal(E.slotsOf(s),3);
  s=play(['fall','wake'],s);
  A.equal(channel(s).eligible,5);
  A.equal(E.slotsOf(s),3);
  A.equal(s.stop.thing.id,'heap');
  A.deepEqual(tips(),[]);
  for(const places of [4,5]){
    s=play(passes,s);
    A.equal(E.slotsOf(s),places);
    A.equal(s.stop.thing.id,'heap');
    A.equal(channel(s).largestUsed,places);
    A.deepEqual(tips(),[]);
    A.equal(channel(s).sent,0);
  }
  s=play(['pass'],s);
  A.deepEqual(tips(),['tip.harvest']);
  A.notEqual(s.stop.thing.id,'heap');
  s=play(['pass'],s);
  A.equal(s.over.win,true);
  A.equal(channel(s).pending.sent,'Body 1');
  A.equal(channel(s).pending.read,false);
  A.equal(s.bodies.length,1);
  A.deepEqual(channel(s).transcript,[]);
  A.deepEqual(channel(s).tips,{intro:true,big:true,harvest:true});
  A.deepEqual(E.legalActions(s),[]);
  A.equal(E.slotsOf(E.practice(7,'harvest',7)),5);
});
test('pause survives a retry, early delivery consumes fall, missed pause falls back',()=>{
  const start=['pass','fall','open',0,1,1,'wake'];
  const s=play([...start,'restart','pass'],fresh(15));
  A.equal(channel(s).pending.kind,'pause');
  A.equal(channel(s).pending.sent,'Body 2 · attempt 2');
  A.equal(channel(s).assistant.some(m=>m.id==='interrupted'),false);
  go(s,'read');
  while(channel(s).pending)go(s,'reply');
  finish(s,false);
  A.equal(channel(s).pending,null);
  const delayed=play(['fall','wake','restart','fall','wake','pass','pass']);
  A.equal(channel(delayed).pending.sent,'Body 1');
  A.equal(channel(delayed).pending.read,false);
  const missed=play([...start,'fall'],fresh(15));
  A.equal(channel(missed).pending.kind,'fall');
});
test('first openings have priority and two deliveries exhaust the body',()=>{
  const s=play(['pass','pass','pass','pass','fall','open',0,'wake','pass','pass','open',0,0,'pass','pass']);
  A.equal(channel(s).pending.source.id,'source.growth');
  A.equal(channel(s).pending.test,4);
  A.equal(channel(s).sent,2);
  go(s,'read');
  while(channel(s).pending)go(s,'reply');
  finish(s,false);
  A.equal(channel(s).pending,null);
});
test('delayed partial answer, later loss, no replay, safe assignment and exactly one result',()=>{
  let s=play(['fall','open',0,'wake','pass','pass','fall','open',0,'later','wake','restart','restart']);
  A.equal(channel(s).pending.sent,'Body 2');
  A.deepEqual(channel(s).pending.replies,[0]);
  s=play(['pass','fall','open'],s);
  const snapshot=()=>E.clone([s.rng,s.parts,s.test,s.bodies,s.over,s.log,s.name,s.way.ended,L.results(s)]);
  const before=snapshot();
  A.equal(L.results(s).length,1);
  const a=go(s,'reply',x=>x.id===0);
  E.apply(s,a);
  E.apply(s,{type:'continue'});
  A.deepEqual(channel(s).talk.history.at(-1).replyBodies,['Body 2','Body 3 · attempt 3']);
  A.deepEqual(channel(s).talk.held,[0]);
  A.deepEqual(snapshot(),before);
  s=reload(s);
  const sign=go(s,'assign');
  E.apply(s,sign);
  A.deepEqual(snapshot(),before);
  A.equal(E.legalActions(s).length,0);
  s=wake(s);
  A.equal(s.way.boons[E.FAMILY_IDS[sign.i]],'mask');
  A.equal(channel(s).transcript.filter(m=>!m.you).length,2);
});
test('four to three to two, no points en route or redraw on duplicate clicks',()=>{
  const s=play(['fall','open'],fresh(24));
  const a=go(s,'reply',x=>x.id===2);
  E.apply(s,a);
  A.deepEqual(channel(s).pending.replies,[2]);
  go(s,'reply',x=>x.id===0);
  A.deepEqual(channel(s).talk.counts,[0,0,0,0]);
  const c=channel(play(['later','wake','open',1],s));
  A.deepEqual(c.talk.history[0].steps.map(ids),[[0,1,2,3],[3,1,0],[0,1]]);
  A.deepEqual(c.talk.counts,[0,1,0,0]);
});
test('first boon in two or three exchanges, four leaves and alternate callback ending',()=>{
  A.deepEqual(channel(play(['fall','open',0,'wake','fall','open',0,0])).talk.held,[0]);
  for(const [via,branch] of [[1,'A'],[0,'B']])for(const [end,n] of [[1,1],['end2:1',2]]){
    const s=play(['fall','open',0,'wake','fall','open',2,1,'wake','fall','open',via,end]);
    const h=channel(s).talk.history.at(-1);
    A.equal(h.node,branch+n);
    A.equal(h.steps.at(-1).choice,end);
    A.equal(h.steps.at(-1).selected.id,'ghost.'+branch+n);
  }
  const c=channel(play([...follow,'open',0,3,'end2:3']));
  A.equal(c.talk.history.at(-1).callback,0);
  A.equal(c.talk.history.at(-1).node,'A2');
});
test('a connection changes the next opening without scoring',()=>{
  const s=play(['fall','open',0,'wake','fall','open',2,1,'wake','fall','open',1,0,'sign:Yield',
    'wake','pass','pass','fall','open',2,'wake','pass','pass','open',1,3,'link']);
  const h=channel(s).talk.history.at(-1);
  A.deepEqual(h.link,{pair:[3,2],from:4});
  A.equal(h.steps.at(-1).choice,'link');
  A.deepEqual(channel(s).talk.counts,[2,1,1,0]);
  finish(s,false);
  A.match(channel(s).pending.intro,/\+/);
});
test('last track still has two endings, four resolutions silence only the interruption',()=>{
  const last=[...six,'fall','open',1,1,'wake','fall','open',0,2,1,2,
    'wake','fall','open',1,2,2,'sign:Exit','wake','fall','open',1];
  const s=play(last);
  A.deepEqual(channel(s).pending.menu.map(m=>m.id),[1,'end2:1']);
  const c=channel(play(['end2:1','sign:Yield','wake','pass','pass','fall'],s));
  A.equal(c.talk.history.at(-1).node,'B2');
  A.deepEqual(c.talk.held,[0,3,2,1]);
  A.equal(c.pending,null);
  A.equal(c.notice.id,'fall');
});

test('version 50 migration freezes the old ceiling, preserves a drawn turn and imports multiple awards',()=>{
  const old=E.newRun(7,{runs:3});
  old.step=3;
  go(old,'leave');go(old,'begin');
  delete old.way.channel;
  old.way.inbox=[{run:2,text:'Earlier words',you:true}];
  old.way.boons.Yield='mask';
  old.way.held.ghost=true;
  old.way.ready.glitch=true;
  old.way.spoken.occult=2;
  const s=reload(old);
  A.equal(s.version,50);
  A.equal(E.slotsOf(s),4);
  A.equal(channel(s).unlocked,4);
  A.deepEqual(channel(s).talk.held,[0,1,2]);
  A.deepEqual(channel(s).talk.history,[]);
  A.deepEqual(channel(s).talk.counts,[0,0,0,0]);
  A.deepEqual(s.way.inbox,old.way.inbox);
  A.deepEqual(s.way.spoken,old.way.spoken);
  A.deepEqual(reload(s),s);
  const before=E.clone([s.parts,s.test,s.rng,s.name,s.log]);
  s.way.met=['Yield','Exit'];
  A.deepEqual(E.signsOpen(s),['Exit']);
  go(s,'assign',x=>x.track===2);
  A.deepEqual(E.signsOpen(s),E.FAMILY_IDS.filter(f=>!['Yield','Exit'].includes(f)));
  go(s,'assign',x=>x.track===1);
  A.deepEqual(E.clone([s.parts,s.test,s.rng,s.name,s.log]),before);
  A.deepEqual(s.way.boons,{Yield:'mask'});
  const next=wake(E.giveUp(reload(s)));
  A.equal(next.way.boons.Exit,'glitch');
  A.equal(Object.keys(next.way.boons).length,3);
  A.ok(!next.sign && !next.turning);
  A.equal(E.ceiling(next),4);
});
test('version 50 turning and sign finish once, without inventing previous replies',()=>{
  const old=E.newRun(7,{runs:1});
  delete old.way.channel;
  old.phase='turning';
  old.stop=null;
  old.turning={stage:'reply',part:0,lines:[]};
  old.way.spoken.mask=2;
  let s=reload(old);
  go(s,'t-reply',a=>a.i===0);
  A.equal(s.turning.stage,'yes');
  s=reload(s);
  go(s,'t-yes');
  go(s,'sign-pick');
  s=reload(s);
  go(s,'sign-go');
  A.equal(s.phase,'setup');
  A.equal(Object.keys(s.way.boons).length,1);
  const next=wake(E.giveUp(s));
  A.equal(next.way.inbox.length,s.way.inbox.length);
  A.deepEqual(channel(next).talk.history,[]);
  A.deepEqual(channel(next).talk.held,[0]);
  go(next,'leave');
  A.equal(next.phase,'setup');
  A.equal(next.turning,null);
  A.equal(channel(next).pending,null);
});
test('completed records are never delivered again, lost body count preserves legacy access',()=>{
  const s=E.newRun(7,{runs:3});
  s.step=3;
  finish(s,false);
  delete s.way.channel;
  const migrated=reload(s);
  A.deepEqual(migrated.bodies,s.bodies);
  A.deepEqual(migrated.over,s.over);
  A.equal(channel(migrated).pending,null);
  A.equal(E.ceiling(migrated),4);
  const next=wake(migrated);
  A.equal(E.ceiling(next),5);
  A.equal(channel(next).previousFall.test,4);
  A.equal(channel(next).largestUsed,4);
});
test('between tests a sign equips once and uses no game draw even when a new persona appears',()=>{
  const s=play(['fall','open',0,'wake','fall','open',0,0,'wake']);
  const f=E.def(s.parts[0]).family;
  s.parts[1].id=s.parts[0].id;
  const rng=s.rng;
  go(s,'assign',a=>E.FAMILY_IDS[a.i]===f);
  A.ok(s.name.own);
  A.equal(s.rng,rng);
  A.equal(s.parts.filter(p=>p.boon==='mask' && p.shown).length,1);
  A.ok(s.parts[1].boon && !s.parts[1].shown);
  A.ok(!E.signsOpen(s).includes(f));
});
test('a pending exchange can be answered mid-turn without changing a hidden draw or the road',()=>{
  const s=play(['fall','wake'],fresh(24));
  go(s,'walk');
  s.bills.offload=2;
  go(s,'leave');go(s,'begin');
  A.equal(E.sees(s),false);
  const before=E.clone(s);
  go(s,'read');
  go(s,'reply',a=>a.id===2);
  const after=play(['later','open',0,1],s);
  delete before.way.channel;
  delete after.way.channel;
  A.deepEqual(after,before);
});
test('overcome waits through a first expansion, spacing blocks test three and the fall bypasses it',()=>{
  // Layout 101 moves body two to the previous fall, here test three.
  const s=play(['pass','pass','fall','open',0,'wake','pass','pass','open',0,0,'pass']);
  A.equal(channel(s).pending,null);
  A.equal(channel(s).sent,1);
  finish(s,false);
  A.equal(channel(s).pending.kind,'fall');
  A.equal(channel(s).sent,2);
});
test('missing follow-up source falls back, fatal bills count and early stops retry',()=>{
  const s=fresh();
  A.equal(channel(wake(E.giveUp(s))).attempt,2);
  const bill=fresh();
  bill.bills.debt=3;
  go(bill,'leave');go(bill,'begin');go(bill,'work');
  A.equal(bill.over.kind,'fall');
  A.equal(channel(bill).pending.test,1);
  A.equal(bill.test.result,null);
  A.equal(channel(wake(bill)).previousFall.test,1);
  const fourth=play(['fall','wake','fall','wake','pass','fall','open',0,'wake','pass']);
  A.equal(channel(fourth).pending,null);
  finish(fourth,false);
  A.equal(channel(fourth).pending.kind,'fall');
});

test('follow-up cites an unscored mention on an open track and cannot reuse it',()=>{
  const s=play(['fall','open',0,'wake','fall','open',2,1,'wake','pass','fall','open',1,0,'wake']);
  const used=reload(s);
  channel(used).recalled=[2];
  finish(s,true);
  finish(used,true);
  A.equal(channel(s).pending.kind,'follow');
  A.deepEqual(channel(s).pending.reference,{exchange:2,track:2});
  A.deepEqual(channel(s).recalled,[2]);
  A.equal(channel(s).talk.counts[2],0);
  A.equal(channel(used).pending,null);
});

test('a legacy receipt or tag proves only the big tests already passed and preserves current bookings',()=>{
  const old=E.newRun(7,{runs:3});
  old.bodies=[{run:3,step:4,read:true,name:'Saved name'}];
  old.route='clinic';
  old.step=1;
  delete old.way.channel;
  const s=reload(old);
  A.equal(E.ceiling(s),4);
  A.equal(channel(s).unlocked,5);
  A.equal(channel(s).largestUsed,4);
  A.deepEqual(channel(s).previousFall,{body:'Body 3',test:5});
  A.deepEqual(s.bodies,old.bodies);
  A.equal(s.route,'clinic');
  A.equal(E.ceiling(wake(E.giveUp(s))),5);
  old.bodies[0].step=3;
  A.equal(channel(reload(old)).unlocked,4);
});

test('finish an offered legacy reply exactly once even with a second unassigned offer',()=>{
  const old=E.newRun(7,{runs:1});
  delete old.way.channel;
  old.phase='turning';
  old.stop=null;
  old.turning={stage:'reply',part:0,lines:[]};
  old.way.ready={mask:true,ghost:true};
  const s=reload(old);
  const reply=go(s,'t-reply',x=>x.i===0);
  A.equal(s.turning.stage,'yes');
  const before=E.clone(s);
  E.apply(s,reply);
  A.deepEqual(s,before);
  const yes=go(s,'t-yes');
  E.apply(s,yes);
  A.equal(s.phase,'sign');
  const pick=go(s,'sign-pick');
  const after=E.clone(s);
  E.apply(s,pick);
  A.deepEqual(s,after);
  go(s,'sign-go');
  A.equal(s.phase,'setup');
  A.deepEqual(channel(s).talk.held,[0,1]);
  A.deepEqual(Object.values(s.way.boons),['mask']);
  A.ok(E.legalActions(s).some(a=>a.type==='assign' && a.track===1));
});

test('a saved waking sign does not force assignment of other outstanding awards',()=>{
  const old=E.newRun(7,{runs:3});
  delete old.way.channel;
  old.phase='sign';
  old.sign={waking:true,track:'ghost',signs:['Yield'],picked:null};
  old.way.held={ghost:true,glitch:true};
  const s=reload(old);
  go(s,'sign-pick');
  go(s,'sign-go');
  A.equal(s.phase,'stop');
  A.equal(s.way.boons.Yield,'ghost');
  A.ok(E.legalActions(s).some(a=>a.type==='assign' && a.track===2));
});

test('a delayed draft survives presets, even with alternate endings already on screen',()=>{
  const s=play(['fall','open',0,'wake','fall','open',0,'later']);
  const draft=E.clone(channel(s).pending);
  const next=E.newRun(7,{runs:s.run,way:E.wayWith(s.way,{boons:{mask:'Yield'}})});
  A.deepEqual(channel(next).pending.menu,draft.menu);
  A.deepEqual(next.way.boons,{});
  const c=channel(play(['open','end2:0'],next));
  A.equal(c.talk.history.at(-1).node,'A2');
  A.deepEqual(c.talk.held,[0]);
  A.equal(c.transcript.filter(m=>!m.you).length,2);
});

test('the final pass pays nothing, emits no permission message and leaves earlier payouts intact',()=>{
  const s=play(['pass','pass','pass','pass','pass']);
  const before=s.credit;
  A.equal(before,D.RULES.startCredit+5*D.RULES.payout);
  s.bills.debt=2;
  finish(s,true);
  A.ok(s.over.win);
  A.equal(s.credit,before);
  A.equal(s.test.result.lines.length,1);
  A.equal(channel(s).notice,null);
  A.equal(s.log.filter(l=>l.text.startsWith('Payout:')).length,5);
});

test('leaving after a pass keeps the result and tag without inventing a fall or return opportunity',()=>{
  const s=fresh();
  go(s,'leave');go(s,'begin');
  for(const p of s.parts)p.bonus=50;
  s.test.turn=s.test.turns;
  go(s,'hold');go(s,'end-turn');
  A.ok(s.test.result.pass);
  const before=E.clone([s.test.result,s.credit,s.rng,channel(s).talk]);
  E.giveUp(s);
  A.equal(s.over.kind,'left');
  A.equal(s.bodies[0].step,0);
  A.equal(s.bodies[0].left,true);
  A.equal(channel(s).pending,null);
  A.equal(channel(s).sent,0);
  A.ok(!s.way.mail.includes('fall'));
  A.deepEqual(E.clone([s.test.result,s.credit,s.rng,channel(s).talk]),before);
  const next=wake(reload(s));
  A.equal(next.run,2);
  A.equal(next.phase,'body');
  A.equal(channel(next).previousFall,null);
  finish(next,true);
  A.equal(channel(next).pending,null);
  finish(next,false);
  A.equal(channel(next).pending.kind,'fall');
  A.equal(channel(next).pending.test,2);
});

test('a partial reply survives leaving and can finish without a new question',()=>{
  const s=play(['fall','wake','pass','open',2,'later'],fresh(24));
  const pending=E.clone(channel(s).pending);
  const sent=channel(s).sent;
  const left=reload(E.giveUp(s));
  A.equal(left.over.kind,'left');
  A.deepEqual(channel(left).pending,pending);
  A.equal(channel(left).sent,sent);
  const next=play(['wake','open',0,1],left);
  A.equal(channel(next).talk.history.length,1);
  A.equal(channel(next).pending,null);
  A.equal(channel(next).talk.counts[1],1);
});

test('the System celebrates the settled value and lets the other sender speak for itself',()=>{
  const s=fresh(24);
  go(s,'leave');
  go(s,'begin');
  s.test.turn=s.test.turns;
  for(const part of s.parts)part.bonus=50;
  go(s,'hold');
  go(s,'end-turn');
  const c=channel(s);
  A.ok(c.assistant.at(-1).text.includes('closed at '+s.test.result.quote+'.'));
  go(s,'continue');
  finish(s,false);
  A.ok(c.pending && !c.pending.read);
  A.deepEqual(c.assistant.map(m=>m.id),['tip.intro','tip.big','fall.initial']);
});
