// Script order and data from the real 3D entry point, synthetic bodies only.
const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs'), path = require('node:path'), vm = require('node:vm');
const load = file => fs.readFileSync(path.join(__dirname,'../game',file),'utf8');
function journey(legacy = false) {
  const ctx = vm.createContext({PLEB_JOURNEY:true});
  ctx.window = ctx;
  for (const [, file] of load('journey.html').matchAll(/<script src="(.*?)"/g)) {
    if (legacy && /atlas-lines|connected/.test(file)) continue;
    vm.runInContext(load(file),ctx,{filename:file});
    if (file === 'engine.js') break;
  }
  const E = ctx.PLEB_ENGINE, C = ctx.PLEB_CHANNEL;
  const start = older => E.newRun(7,{layout:24,runs:older?.run,way:older?.way});
  const choose = (s,type,id) => {
    const a = E.legalActions(s).find(a => a.type === type && (!id || a.id === id));
    assert.ok(a, 'missing ' + type + ' ' + id + ' after ' + s.way.channel.connected?.path.at(-1));
    E.apply(s,a);
    return a;
  };
  function fall() {
    const s = start();
    s.doses = ['insulation'];
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.bills.load = E.billLimit(s)-1;
    choose(s,'dose');
    assert.equal(s.over.kind,'fall');
    return s;
  }
  function readTo(choices) {
    let s = fall();
    choose(s,'read');
    for (const id of choices.split(' ')) {
      if (s.way.channel.connected.due) {
        assert.ok(!E.legalActions(s).some(a => a.type === 'read'));
        s = start(s);
        choose(s,'read');
      }
      const menu = E.legalActions(s).filter(a=>a.type==='reply');
      if (menu.length===1 && menu[0].label==='Continue') E.apply(s,menu[0]);
      choose(s,'reply',id);
    }
    return s;
  }
  return {E,C,ctx,start,choose,fall,readTo};
}
const first = 'worth c.doubt mask.easy mask.fun audience.unsure c.admit ';
const day = first + 'after.real c.yes c.tellMe c.wasI ';
const scripts = {
  mask:first + 'c.welcome m.closeBy m.play again.test again.pass again.now m.visit m.you m.another m.visitMe',
  ghost:day + 'c.history c.judged c.finish c.last c.stillHere c.next',
  glitch:day + 'c.history g.visit g.remember g.no g.turn g.wait g.listen g.glad',
  occult:day + 'c.where c.bothPlaces c.imagined c.speak heard.who c.trade c.changed'
};

test('the first real fall offers one question, silence keeps it and a partial answer survives reload',()=>{
  const {start,choose,fall,E,C,ctx} = journey();
  const before = start();
  before.test = {result:{quote:4,pass:true}};
  C.event(before,'pass');
  E.giveUp(before);
  assert.ok(!before.way.channel.connected);
  const s = fall(), {rng,step} = s;
  assert.ok(ctx.PLEB_CONNECTED.calling(s));
  assert.equal(s.way.channel.connected.log.length,0);
  const ignored = start(E.resume(JSON.parse(JSON.stringify(s))));
  assert.equal(ctx.PLEB_CONNECTED.calling(ignored),false);
  ignored.over = {kind:'fall'};
  C.event(ignored,'fall');
  assert.equal(ctx.PLEB_CONNECTED.calling(ignored),false);
  choose(ignored,'read');
  assert.equal(ignored.way.channel.connected.path.at(-1),'opening');
  const old = choose(s,'read');
  assert.equal(ctx.PLEB_CONNECTED.calling(s),false);
  const offered = body => Array.from(E.legalActions(body).filter(a=>a.type==='reply'),a=>a.id);
  const choices = ['worth','purpose','private'];
  assert.deepEqual(offered(s),choices);
  assert.equal(s.rng,rng);
  assert.equal(s.step,step);
  const later = start(s);
  C.event(later,'fall');
  assert.deepEqual(offered(later),choices);
  assert.equal(ctx.PLEB_CONNECTED.calling(later),false);
  const action = choose(later,'reply','worth');
  const saved = JSON.stringify(later);
  E.apply(later,old);
  E.apply(later,action);
  assert.equal(JSON.stringify(later),saved);
  const loaded = E.resume(JSON.parse(saved));
  assert.deepEqual(offered(loaded),['c.doubt','higher']);
  assert.equal(loaded.way.channel.connected.log.at(-1).id,'c.price');
  loaded.over = {win:true};
  assert.ok(!E.legalActions(loaded).some(a=>a.at==='channel'));
});

test('a question for the shell can wait through a reload and a new body without costing a Voice visit',()=>{
  const {readTo,start,ctx,choose,E} = journey();
  const pending = readTo('purpose work c.collect');
  assert.equal(ctx.PLEB_CONNECTED.followup(pending.way.channel),undefined);
  const old = E.legalActions(pending).find(a=>a.type==='ask-assistant');
  const later = start(E.resume(JSON.parse(JSON.stringify(pending))));
  const story = later.way.channel.connected;
  assert.equal(story.log.at(-1).id,'c.collect');
  assert.equal(story.visits,0);
  assert.ok(!E.legalActions(later).some(a=>a.type==='read'||a.type==='reply'||a.key===old.key));
  choose(later,'ask-assistant','c.more');
  assert.equal(story.visits,1);
  assert.equal(story.log.at(-1).body,later.way.channel.body);
  assert.ok(!E.legalActions(later).some(a=>a.type==='ask-assistant'));
  choose(later,'read','c.benefit');
  choose(later,'reply','c.machine');
  const followup = ctx.PLEB_CONNECTED.followup(later.way.channel);
  assert.equal(followup.id,'c.job');
  E.apply(later,followup);
  assert.equal(story.path.at(-1),'c.job');
  assert.equal(story.path.filter(id=>id==='c.more').length,1);
});

test('the invitation moves earlier with engagement and respects a request for silence',()=>{
  const {readTo,start,ctx,choose} = journey();
  const calls = ctx.PLEB_CONNECTED.calling;
  const pending = readTo('purpose work c.collect');
  choose(pending,'ask-assistant','c.more');
  const second = start(pending);
  assert.equal(second.way.channel.connected.log.at(-1).role,'system');
  assert.equal(calls(second),false);
  second.over = {kind:'fall'};
  assert.equal(calls(second),true);
  assert.equal(calls(start(second)),false);
  const familiar = start(readTo(day + 'c.history'));
  assert.equal(calls(familiar),true);
  choose(familiar,'read');
  assert.equal(calls(familiar),false);
  const quiet = start(readTo(first + 'after.real c.yes c.gone c.watch c.hush'));
  assert.equal(calls(quiet),false);
  choose(quiet,'read');
  assert.equal(quiet.way.channel.connected.log.at(-1).id,'c.silent');
});

test('an optional ending can be revisited without changing the earlier transcript or inventing a boon',()=>{
  const {readTo,start,choose} = journey();
  const s = readTo(day + 'c.history c.judged c.again c.which c.next');
  const story = s.way.channel.connected;
  assert.ok(story.finished);
  assert.equal(story.discoveries.length,0);
  const next = start(s);
  choose(next,'reply','restart');
  assert.equal(next.way.channel.connected.path.at(-1),'opening');
  assert.deepEqual(next.way.channel.connected.log.slice(0,story.log.length),story.log);
});

test('an unfinished older menu is archived and only the Atlas can offer new replies',()=>{
  const old = journey(true);
  const prior = old.fall();
  old.choose(prior,'read');
  const {E,choose} = journey();
  const saved = JSON.parse(JSON.stringify(prior));
  const before = JSON.stringify(saved.way.channel.pending);
  const history = JSON.stringify(saved.way.channel.transcript);
  const s = E.resume(saved);
  const c = s.way.channel;
  assert.equal(c.pending,null);
  assert.equal(JSON.stringify(c.archivedPending),before);
  assert.equal(JSON.stringify(c.transcript),history);
  choose(s,'read');
  assert.equal(c.connected.path.at(-1),'opening');
  assert.equal(c.talk.history.length,0);
  assert.equal(JSON.stringify(E.resume(s).way.channel.archivedPending),before);
});

test('family milestones depend only on uses of the two original parts, even across bodies',()=>{
  const {E,C,start} = journey();
  const expected = {clutch:['eye','tender'],shunt:['cortex','governor'],relay:['membrane','lung'],
    transit:['payroll','valve'],vault:['plate','testament'],metabolic:['furnace','bud']};
  for (const [reward,[first,second]] of Object.entries(expected)) {
    const s = start();
    const pool = st => st.way.channel.laterParts;
    s.way.count[first] = {offered:4,taken:4,used:4};
    s.way.count[second] = {offered:1,taken:1,used:0};
    C.event(s,'fall');
    Object.assign(s.way.channel.connected,{visits:5,discoveries:['ghost']});
    s.way.channel.assignments.Exit='ghost';
    s.step=1;
    C.event(s,'pass');
    const next = E.newRun(7,{runs:20,way:s.way,families:['Yield','Mandate','Exit']});
    assert.deepEqual(Object.keys(pool(next)),[]);
    next.way.count[second].used=1;
    next.test={};
    C.earnParts({...next,practice:true},true);
    assert.deepEqual(Object.keys(pool(next)),[]);
    C.earnParts(next,true);
    C.earnParts(next,true);
    assert.deepEqual([...next.test.earnedParts],[reward]);
    assert.deepEqual(Object.keys(pool(next)),[reward]);
    const retry = start(next);
    assert.deepEqual(Object.keys(pool(retry)),[reward]);
    assert.equal(pool(retry)[reward].body,21);
  }
});

test('a real use earns a part without a pass, while a preview, a reload and a later body cannot grant it twice',()=>{
  const {E,start,choose} = journey();
  const s=start();
  s.way.count.tender={used:1};
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  E.legalActions(s);
  assert.deepEqual(Object.keys(s.way.channel.laterParts),[]);
  choose(s,'work');
  assert.deepEqual([...s.test.earnedParts],['clutch']);
  assert.equal(s.way.channel.laterParts.clutch.body,1);
  const saved=E.resume(JSON.parse(JSON.stringify(s)));
  assert.equal(saved.test.earnedParts.length,1);
  const next=start(saved);
  E.apply(next,{type:'leave'});
  E.apply(next,{type:'begin'});
  assert.equal(next.test.earnedParts,undefined);
  assert.equal(next.way.channel.laterParts.clutch.body,1);
  const old=start();
  old.way.channel.laterParts.relay={body:1,track:'ghost'};
  old.way.count.eye.used=1;
  old.way.count.tender={used:1};
  E.resume(old);
  assert.equal(old.way.channel.laterParts.relay.track,'ghost');
  assert.ok(old.way.channel.laterParts.clutch);
});

test('an automatic prevention earns the family part even without a player action on that part',()=>{
  const {E,start,choose,ctx} = journey();
  const s=start();
  s.parts[1].id='plate';
  s.way.count.testament.used=1;
  s.bills.load=ctx.PLEB_DATA.RULES.billActsAt;
  E.apply(s,{type:'leave'});
  choose(s,'begin');
  assert.equal(s.way.count.plate.used,1);
  assert.deepEqual([...s.test.earnedParts],['vault']);
});

const last = s=>s.way.channel.connected.log.at(-1);
const untouched = s => JSON.stringify([s.parts,s.way.boons,s.way.channel.assignments,s.test,
  s.stop,s.rng,s.fx,s.credit,s.bills,s.bodies,s.over,s.way.count,s.name]);
for (const [track,choices] of Object.entries(scripts)) {
  test(track+' has a demonstration before naming the boon, and the next meeting follows the Atlas',()=>{
    const {readTo,E,start,choose,ctx} = journey();
    const s = readTo(choices);
    assert.equal(s.run,5);
    assert.ok(!s.way.held[track]);
    const advance = s => {
      const a = choose(s,'reply');
      assert.equal(a.label,'Continue');
    };
    advance(s);
    assert.equal(last(s).role,'body');
    assert.ok(!E.legalActions(s).some(a=>a.type==='assign'));
    assert.ok(s.parts.some(p=>p.id===last(s).sample.part));
    for (const option of ['use','wait']) {
      const body = E.resume(JSON.parse(JSON.stringify(s)));
      body.over = {kind:'fall'};
      const original = untouched(body);
      const a = choose(body,'reply',track+'.'+option);
      E.apply(body,a);
      assert.equal(untouched(body),original);
      assert.equal(last(body).id,'boon.'+track);
      assert.equal(last(body).sample.enabled,option==='use');
      assert.deepEqual(Array.from(body.way.channel.talk.held),[E.TRACK_IDS.indexOf(track)]);
      if (option==='use') {
        const sample = last(body).sample;
        if (track==='mask') assert.equal(sample.value,sample.base*2);
        if (track==='glitch') assert.equal(sample.effects,2);
        if (track==='occult') assert.ok(sample.counted===2 && sample.bound && !sample.condition);
        if (track==='ghost') assert.ok(!sample.checked && !sample.certifiable && sample.value>0);
      }
      assert.ok(!E.legalActions(body).some(a=>a.type==='reply'));
      for (const assign of [false,true]) {
        const saved = E.resume(JSON.parse(JSON.stringify(body)));
        if (assign) {
          const sign = choose(saved,'assign');
          E.apply(saved,sign);
          assert.equal(Object.keys(saved.way.channel.assignments).length,1);
          assert.equal(JSON.stringify(saved.parts),JSON.stringify(s.parts));
        }
        const next = start(saved);
        if (assign) assert.ok(Object.values(next.way.boons).includes(track));
        choose(next,'read');
        assert.equal(last(next).id,track+(option==='use'?'.carried':'.ready'));
        const menu = E.legalActions(next).filter(a=>a.type==='reply');
        for(const reply of menu) {
          const n = E.resume(JSON.parse(JSON.stringify(next)));
          const live = untouched(n);
          E.apply(n,reply);
          if (reply.label!=='Continue') advance(n);
          assert.equal(untouched(n),live);
          assert.equal(last(n).role,'voice');
          if (reply.id.endsWith('.hold')) assert.equal(last(n).id,
            {mask:'mask.bare',ghost:'ghost.open',glitch:'glitch.notYet',occult:'occult.apart'}[track]);
          const story = n.way.channel.connected;
          const expected = ctx.PLEB_ATLAS_READER.connectedRun({nodes:Object.values(ctx.PLEB_ATLAS)},story.steps);
          assert.deepEqual(Array.from(story.log,m=>m.id),Array.from(expected.path));
          for(const m of story.log) assert.equal(m.text,ctx.PLEB_ATLAS[m.id].text);
        }
      }
    }
  });
}

test('old 3D awards survive without supplying an answer to the skipped demonstration',()=>{
  const {readTo,E,choose} = journey();
  const s = readTo(scripts.occult);
  const story = s.way.channel.connected;
  delete story.steps;
  story.visits = 5;
  story.due = 'return';
  story.track = 'occult';
  story.discoveries = ['occult'];
  s.way.held.occult = true;
  s.way.channel.talk.held.push(3);
  const old = JSON.stringify(story.log);
  const loaded = E.resume(JSON.parse(JSON.stringify(s)));
  assert.equal(JSON.stringify(loaded.way.channel.connected.log),old);
  choose(loaded,'reply','occult.sign');
  choose(loaded,'reply','occult.wait');
  assert.equal(last(loaded).id,'boon.occult');
  assert.equal(loaded.way.channel.talk.held.length,1);
  assert.equal(loaded.way.channel.connected.discoveries.length,1);
});

test('the playable ships every Atlas scene and all its conditional links',()=>{
  const {ctx} = journey(), lines = ctx.PLEB_ATLAS;
  const seen = new Set(), reached = new Set(), links = new Set();
  const memory = new Set(Object.values(lines).map(n=>n.recall).filter(Boolean));
  function visit(id,prior) {
    const line = lines[id];
    const path = [...prior,id];
    const key = id + '/' + path.filter(k=>memory.has(k)).join(',');
    if (seen.has(key)) return;
    seen.add(key);
    reached.add(id);
    const options = ctx.PLEB_ATLAS_READER.connectedReplies(line,path);
    if (options.length>1) assert.ok(options.every(n=>n.role==='you'||n.role==='action'),id);
    for (const n of options) {
      links.add(id+'/'+n.id);
      visit(n.id,path);
    }
  }
  visit('record',[]);
  assert.equal(reached.size,616);
  assert.equal(links.size,869);
  assert.deepEqual(Object.keys(lines).filter(k=>!reached.has(k)),[]);
});
