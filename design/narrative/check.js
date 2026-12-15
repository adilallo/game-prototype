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
