// Dialogue-only checks. No playthroughs, gameplay RNG or saves.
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
const {shapes,keySize,keyRules,defaultKeyRule,collect}=require('./scenes.js');
assert.equal(defaultKeyRule,keyRules.nine);
assert.equal(keySize,9);
assert.equal(keyRules.fivePairs.size,require('../../game/data.js').RULES.keySize);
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
    assert.equal(h.found.length,next.held.length);
    for(const p of h.found)assert.ok(next.held.includes(p.track)&&p.body<h.run);
    if(h.run<4)walk(next,version);
    else{
      assert.equal(next.held.length,1);
      const expected=next.history[0].next===next.history[1].next?3:4;
      assert.equal(next.history.find(a=>a.offer!==null).run,expected);
      checked++;
    }
  }
}
for(const version of [101,405,0,1,7,42,100,4294967295])walk(fresh(),version);
assert.equal(seen.size,7);
console.log('All',checked,'opening routes across eight layouts passed. Six normal forms and the first boon return covered.');
const maskGhost=[[0],[2,1],[1,0],[2],[2,1,1],[0,2,1]];
const result=record(maskGhost,101);
assert.deepEqual(result.held,[0,1]);
assert.deepEqual(result.counts,[2,3,1,0]);
assert.deepEqual(result.history.map(h=>h.keyAfter),[0,0,1,2,3,4]);
assert.deepEqual(result.pieces.map(p=>[p.run,p.body,p.track]),[[4,3,0],[5,4,0],[6,5,0],[7,6,1]]);
assert.deepEqual(options(deal(record(maskGhost.slice(0,3),101),101),[]),[1,2,3]);
assert.deepEqual(options(deal(result,101),[2]),[2,3]);
assert.throws(()=>record([...maskGhost,[2,0]],101),/Invalid dialogue branch/);
for(const ending of [2,3]){
  const eighth=record([...maskGhost,[2,ending]],101);
  assert.deepEqual(eighth.pieces.at(-1),{run:8,body:7,track:0});
  assert.equal(eighth.pieces.length,5);
}
const mixed=record([[0],[1,2],[3,2],[0,1,2,3],[0,3,1],[0,3,0],[0,3]],101);
assert.deepEqual(mixed.history.map(h=>h.keyAfter),[0,0,1,2,3,4,5]);
assert.deepEqual(mixed.held,[2]);
assert.ok(mixed.pieces.every(p=>p.track===2));
const switched=record([[1],[2,3,1],[3,2,1,3],[0,1,3],[2,0,3,3]],101);
assert.deepEqual(switched.held,[1,3]);
assert.deepEqual(switched.history.map(h=>h.keyAfter),[0,1,2,3,4]);
const none=record(maskGhost,101,maskGhost.map(()=>0));
assert.deepEqual(none.pieces,[]);
assert.deepEqual(none.counts,result.counts);
assert.deepEqual(deal(none,101),deal(result,101));
assert.deepEqual(collect([],[],4,2),[]);
const first=collect([],[0],3,2);
assert.deepEqual(first.map(p=>p.body),[2,1]);
assert.deepEqual(collect(first,[0,3],3,2),[]);
assert.deepEqual(collect(first,[0,3],4,2),[{run:4,body:3,track:3}]);
assert.deepEqual(collect([],[0,3],4,2).map(p=>p.body),[3,2]);
assert.deepEqual(collect(result.pieces,result.held,10,3,keyRules.original),[{run:10,body:9,track:0}]);
assert.deepEqual(collect(mixed.pieces,mixed.held,10,3,keyRules.original),[]);
const nine=collect([],[2],10,12);
assert.equal(nine.length,9);
assert.equal(new Set(nine.map(p=>p.body)).size,9);
assert.deepEqual(collect(nine,[2,1],11,3),[]);
console.log('Mask and Ghost, separate bodies, missed encounters, new boons on spent bodies and five- and nine-piece limits passed.');

function checkEndings(state,version){
  const plan=deal(state,version);
  const remaining=tracks.map((_,t)=>t).filter(t=>!state.held.includes(t));
  if(!remaining.length){
    assert.equal(plan.form,'complete');
    assert.deepEqual(routes(plan),[]);
    assert.throws(()=>advance(state,plan,[]));
    return plan;
  }
  assert.deepEqual(options(plan,[]),plan.length===1?remaining:[0,1,2,3]);
  for(const route of routes(plan)){
    const endings=options(plan,route.slice(0,-1));
    assert.equal(route.length,plan.length);
    assert.equal(new Set(endings).size,endings.length);
    assert.ok(endings.length>=Math.min(2,remaining.length));
    assert.ok(endings.every(t=>remaining.includes(t)));
  }
  return plan;
}
for(let mask=1;mask<16;mask++){
  const held=tracks.map((_,t)=>t).filter(t=>mask&(1<<t));
  for(let version=0;version<36;version++)checkEndings({...result,held},version);
}
for(const version of [0,1,7,42,101,405]){
  let s=fresh();
  for(let run=2;run<=12;run++){
    const plan=checkEndings(s,version);
    s=advance(s,plan,routes(plan)[0]);
    assert.equal(new Set(s.pieces.map(p=>p.body)).size,s.pieces.length);
  }
  assert.equal(s.held.length,4);
  assert.equal(s.counts[s.held[0]],2);
  assert.ok(s.held.slice(1).every(t=>s.counts[t]===3));
  checkEndings(s,version);
}
console.log('All combinations of held boons, one-reply exchanges, final alternatives and fourth boon passed.');

const glitchGhost=[[2],[2,0,2],[3,2,1],[1,1,1,1],[3,1,0],[3,1,1]];
const current=record(glitchGhost,101);
assert.deepEqual(current.held,[2,1]);
assert.deepEqual(current.history.map(h=>h.keyAfter),[0,1,2,3,4,5]);
for(const rule of Object.values(keyRules)){
  const trial=record(glitchGhost,101,[],rule);
  assert.deepEqual(trial.held,current.held);
  assert.deepEqual(trial.counts,current.counts);
  assert.deepEqual(deal(trial,101),deal(current,101));
}
let later=current;
for(let run=8;run<=11;run++){
  const plan=deal(later,101);
  later=advance(later,plan,routes(plan)[0]);
  assert.equal(later.pieces.length,run-2);
}
assert.equal(later.held.length,3);
assert.deepEqual(record(glitchGhost,101,[],keyRules.capped).history.map(h=>h.keyAfter),[0,1,2,2,2,3]);
const both=collect([],[0,2],5,1,keyRules.pairs);
assert.deepEqual(both.map(p=>[p.body,p.track]),[[4,0],[4,2]]);
assert.equal(collect(both,[0,2],5,1,keyRules.pairs)[0].body,3);
assert.equal(collect(both,[0,2,3],5,1,keyRules.pairs)[0].body,4);
const steps=[3,3,4,6,5];
const road=rule=>collect([],[0,2],5,6,rule,steps).map(p=>p.body);
assert.deepEqual(road(keyRules.nine),[2,3]);
assert.deepEqual(road(keyRules.single),[2]);
assert.deepEqual(road(keyRules.double),[2,3]);
assert.deepEqual(collect([],[0],5,6,keyRules.double,[3,4,5,6,6]).map(p=>p.body),[1,2]);
console.log('Glitch and Ghost, unchanged dialogue, alternative caps, multiple pieces and road steps passed.');
