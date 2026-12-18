// Synthetic setups only. No play policy, saves, search or balance estimates.
'use strict';
const test = require('node:test');
const A = require('node:assert/strict');
const D = require('../game/data.js'), E = require('../game/engine.js');
const ids = Object.keys(D.BIG);
function go(s, type, filter = () => true) {
  const a = E.legalActions(s).find(x => x.type === type && filter(x));
  A.ok(a, 'expected ' + type + ' in ' + s.phase);
  E.apply(s, a);
}
const use = (s, id) => go(s, D.PARTS[id].work ? 'work' : 'act', a => E.byUid(s, a.uid).id === id && (a.face === undefined || a.face === 2));
const hold = s => go(s, 'hold'), end = s => go(s, 'end-turn');
const dose = (s, id) => go(s, 'dose', a => s.doses[a.i] === id);
function setup(id, parts = ['furnace', 'governor', 'tender'], step = 1, seed = 7) {
  const s = E.newRun(seed, {runs: 4});
  s.way.channel.eligible = s.way.channel.unlocked = 5;
  s.step = step;
  if (id && step < 5) {
    const d = Math.floor(step / 2);
    s.schedule[d] = id;
    s.schedule[1-d] = ids.find(k => k !== id);
  }
  s.parts = parts.map((key, i) => ({...E.clone(s.parts[0]), id: key, uid:i+1,
    max:D.PARTS[key].cond, cond:D.PARTS[key].cond, shown:true, bonus:0, boon:null}));
  s.doses = [];
  s.silent = true;
  go(s, 'leave');
  return s;
}
function ready(...args) { const s = setup(...args); go(s, 'begin'); return s; }
const health = s => s.parts.map(p => p.cond);
const temps = s => s.parts.map(p => p.temp);
const effects = (s, kind) => s.fx.filter(f => f.kind === kind);
function pair(parts) {
  const s = ready('multiple', parts);
  Object.assign(s.test, {aim:1, second:2, face:0});
  return s;
}
test('seeded assignments and actual step mapping', () => {
  const s = E.newRun(7);
  A.deepEqual(s.schedule, E.newRun(7).schedule);
  A.equal(new Set(s.schedule).size, 3);
  A.equal(s.schedule[2],'harvest');
  // Distinct bodies are allowed to draw the same schedule.
  const pool = new Set([1,2,3,4,5,6,7,8].flatMap(seed => E.newRun(seed).schedule.slice(0,2)));
  A.deepEqual(pool, new Set(ids));
  for (let step=0;step<6;step++) for (const id of ids) {
    const x = ready(id, undefined, step);
    A.equal(x.test.variant, step === 5 ? 'harvest' : step % 2 ? id : null);
    A.equal(x.test.target, [12,13,17,19,23,25][step]);
    A.equal(x.test.turns, step === 5 ? 4 : 3);
    const c = JSON.parse(JSON.stringify(x));
    for (const run of [x,c]) { hold(run); end(run); }
    A.deepEqual(JSON.parse(JSON.stringify(x)), JSON.parse(JSON.stringify(c)));
  }
});
test('entering a Depth reveals one name before a stop or old body', () => {
  const s = E.newRun(7);
  A.deepEqual(s.seen.filter(x=>x.startsWith('big:')), ['big:'+s.schedule[0]]);
  for (const d of [1,2]) {
    s.step = d * 2 - 1; s.phase = 'result';
    s.bodies.push({id:'old'+d, step:d*2, seen:[], run:d, read:false});
    go(s,'continue');
    A.equal(s.phase,'body');
    A.equal(s.seen.filter(x=>x.startsWith('big:')).length,d+1);
    A.ok(s.seen.includes('big:'+s.schedule[d]));
    const plan=s.schedule.slice();
    go(s,'walk'); A.deepEqual(s.schedule,plan);
  }
});
test('stress is a single loss, capped at the part and stopped as a whole', () => {
  for (const n of [1,2,3]) {
    const s = ready('stress');
    Object.assign(s.test,{aim:2,strength:n});
    hold(s); end(s);
    A.deepEqual(health(s),[4,Math.max(0,2-n),3]);
    A.equal(effects(s,'check')[0].n,n);
  }
  for (const id of ['governor','metabolic','plate']) {
    const s=ready('stress',['furnace',id,'eye']);
    Object.assign(s.test,{aim:1,strength:3,face:0});
    id==='plate'?hold(s):use(s,id);
    end(s); A.equal(s.parts[0].cond,4);
  }
});
test('distinct aims with certification priority, Shunt collision and one possible target', () => {
  const s=setup('multiple',['shunt','eye','furnace']);
  s.parts[1].changes=['certified']; s.parts[2].changes=['certified'];
  go(s,'begin');
  A.ok(s.test.aim!==1);
  if(s.test.second!==null) A.deepEqual(new Set(E.checkAims(s.test)),new Set([2,3]));
  Object.assign(s.test,{aim:2,second:3});
  go(s,'aim',a=>a.target===3);
  A.deepEqual(E.checkAims(s.test),[3,2]);
  hold(s);A.equal(s.test.landed,3);end(s);
  A.deepEqual(health(s),[3,1,3]);
  const lone=ready('multiple',['furnace']);
  A.deepEqual(E.checkAims(lone.test),[1]);
});
test('multiple hits, interception, immunity and whole turn protection', () => {
  for (const [part, cond, expected] of [['membrane',4,[4,2,2]],['membrane',1,[4,1,0]],['governor',2,[4,2,2]],['plate',3,[4,1,3]]]) {
    const s=pair(['furnace','eye',part]);s.parts[2].cond=cond;
    part==='plate'?hold(s):use(s,part);end(s);
    A.deepEqual(health(s),expected);
  }
  const s=pair();s.parts[1].boon='ghost';hold(s);end(s);A.deepEqual(health(s),[3,2,3]);
  const x=pair();x.doses=['insulation'];hold(x);dose(x,'insulation');end(x);A.deepEqual(health(x),[4,2,3]);
  const g=pair();g.parts[1].boon='glitch';use(g,'governor');end(g);
  Object.assign(g.test,{aim:1,second:3});hold(g);end(g);A.deepEqual(health(g),[4,2,3]);
});
test('pressure counts actual check losses only', () => {
  for(const block of [false,true]){
    const s=ready('pressure');
    s.test.aim=1;hold(s);end(s);A.equal(s.test.strength,2);
    s.test.aim=1;block?use(s,'governor'):hold(s);end(s);A.equal(s.test.strength,block?1:2);
  }
  const x=ready('pressure',['furnace','membrane','eye']);
  x.test.aim=1;use(x,'membrane');end(x);A.equal(x.test.strength,2);
  x.parts[2].boon='ghost';x.test.aim=3;use(x,'furnace');end(x);A.equal(x.test.strength,1);
  const y=ready('pressure');y.parts[0].bind=2;y.parts[1].bind=1;y.parts[1].cond=1;y.test.aim=2;
  hold(y);end(y);A.ok(E.counts(y,y.parts[1]));A.equal(y.test.strength,2);
  for(const which of ['load','roll','check']){
    const z=setup('pressure',['plate','eye','furnace']);
    if(which==='load')z.bills.load=2;
    go(z,'begin'); A.equal(z.test.strength,1);
    z.test.aim=3;z.test.face=which==='roll'?-1:0;hold(z);end(z);
    A.equal(z.test.strength,which==='check'?1:2);
  }
});
test('open market resolves every working card once, largest loss first, ordered ties', () => {
  // Five visible cards exercise the market calculation independent of the road.
  const s=ready('open',['tender','eye','plate','bud','cortex'],3);
  A.equal(Object.keys(s.test.field).length,5);
  go(s,'rebid');
  s.test.field={1:-1,2:-2,3:1,4:-2,5:-2};
  use(s,'cortex');
  A.deepEqual(temps(s),[-1,0,1,-2,3]);A.equal(effects(s,'roll').length,5);
  const g=ready('open',['plate','furnace','bud']);
  g.parts[0].boon='glitch';g.test.field={1:-1,2:-2,3:-2};hold(g);A.deepEqual(temps(g),[-1,0,0]);
  const b=ready('open',['testament','eye','bud']);go(b,'act',a=>a.target===2);
  A.equal(effects(b,'roll').length,2);
});
test('open eligibility, redline, Hold, kept action and recovery', () => {
  const s=setup('open',['eye','clutch','furnace']);
  s.parts[0].cond=0;s.parts[0].bind=2;s.parts[1].bind=1;
  s.doses=['recovery','redline','redline'];go(s,'begin');
  A.equal(s.test.field[1],undefined);
  dose(s,'recovery');A.ok(Number.isInteger(s.test.field[1]));
  s.test.aim=2;s.test.field={1:1,2:0,3:-1};
  dose(s,'redline');hold(s);A.deepEqual(temps(s),[1,2,-1]);
  dose(s,'redline');A.deepEqual(temps(s),[1,4,-1]);end(s);
  use(s,'furnace');A.equal(effects(s,'roll').length,3);
  use(s,'eye');A.equal(effects(s,'roll').length,0);
});
test('lower of two, including ties, reroll and overrides', () => {
  const s=ready('unfavourable',['tender','cortex','eye']);
  for(const step of [0,1]){
    if(step)go(s,'rebid');
    A.equal(s.test.face,Math.min(...s.test.pair));
  }
  s.doses=['redline'];dose(s,'redline');use(s,'cortex');A.equal(s.parts[1].temp,5);
  for (const pair of [[2,-1],[2,2]]){
    const x=setup('unfavourable');x.test.market[0]=pair[0];
    // Choose just the injected PRNG position for the second die.
    x.rng=pair[1]===2?4:0;
    go(x,'begin');A.deepEqual(x.test.pair,pair);hold(x);
    A.equal(effects(x,'roll')[0].n,pair[1]);
  }
});
test('standing market, Redline, Tender and repeated Cortex', () => {
  for(const how of ['natural','redline','tender','cortex','glitch']){
    const s=setup('falling',['tender','cortex','furnace']);
    if(how==='glitch') s.parts[1].boon='glitch';
    s.test.market=[-2,1,1];go(s,'begin'); hold(s);end(s);
    A.equal(s.test.previous,-2);A.equal(s.test.face,-2);
    if(how==='redline'){s.doses=['redline'];dose(s,'redline');}
    if(how==='tender'){s.rng=2;go(s,'rebid');A.ok(s.test.standing>-2);}
    if(['cortex','glitch'].includes(how))use(s,'cortex');else hold(s);
    if(how==='redline')A.equal(effects(s,'roll')[0].n,0);
    end(s);
    A.equal(s.test.standing,how==='glitch'?2:['cortex','tender'].includes(how)?1:-2);
  }
});
test('blind snapshot, crossing at Cortex, and rescue after revelation', () => {
  for(const id of ids){
    const s=setup(id,['tender','cortex','furnace']);s.bills.offload=1;s.doses=['insulation'];
    go(s,'begin'); A.ok(E.sees(s));use(s,'cortex');end(s);
    A.ok(!E.sees(s));go(s,'rebid');A.ok(!E.sees(s));
    const before=health(s);hold(s);A.ok(E.sees(s));dose(s,'insulation');end(s);
    A.deepEqual(health(s),before);
    A.ok(E.sees(s), 'the third turn is visible after a hidden second turn');
  }
});
const harvest = parts => ready('harvest',parts,5);
function landCheck(s, act = hold) {
  s.test.face = 0;
  act(s);
  end(s);
}
test('Harvest takes the actual target, keeps no value and opens a place for a reserve', () => {
  const s = setup('harvest',['eye','furnace','governor','bud','relay','lung'],5);
  s.parts[0].bonus = 20;
  s.parts[1].changes = ['certified'];
  s.parts[5].shown = false;
  go(s,'begin');
  A.equal(s.test.aim,1);
  const q = E.quote(s), lost = E.partValue(s,s.parts[0]);
  landCheck(s);
  A.ok(!E.byUid(s,1));
  A.equal(s.test.quotes[1],q-lost);
  A.deepEqual(s.test.last.hits,[{name:D.PARTS.eye.name,removed:true}]);
  go(s,'show',a=>a.uid===6);
  A.ok(E.byUid(s,6).shown);
});
test('Harvest respects protection, interception, Shunt and the first eligible Plate loss', () => {
  const s = harvest(['furnace','plate','membrane','shunt']);
  landCheck(s);
  A.equal(s.parts.length,4);
  landCheck(s, x=>use(x,'membrane'));
  A.ok(!E.byUid(s,3));
  landCheck(s, x=>{go(x,'aim',a=>a.target===2);hold(x);});
  A.ok(!E.byUid(s,2));
  A.ok(E.byUid(s,1));
  const z = setup('harvest',['furnace','plate'],5);
  z.parts[0].bonus=1;
  z.test.market[0]=-1;
  go(z,'begin');
  hold(z);end(z);
  A.ok(!E.byUid(z,1));
  const r=harvest(['furnace','metabolic']);
  landCheck(r, x=>use(x,'metabolic'));
  A.equal(r.parts.length,2);
});
test('both ends of a bond can reach zero, keep their slots and heal normally', () => {
  const s=setup('harvest',['furnace','governor','bud'],5);
  s.parts[0].boon='occult';
  s.parts[1].bonus=5;
  go(s,'bind',a=>a.uid===1 && a.target===2);
  go(s,'begin');
  const before=E.quote(s);
  A.equal(s.test.aim,2);
  landCheck(s);
  A.equal(s.parts[1].cond,0);
  A.equal(E.quote(s),before);
  A.equal(s.test.aim,1);
  landCheck(s);
  A.equal(E.quote(s),E.partValue(s,s.parts[2]));
  A.equal(s.parts.length,3);
  s.doses=['recovery'];
  dose(s,'recovery');
  A.equal(E.quote(s),before);
  A.equal(s.parts[0].bind,2);
});
test('Harvest respects existing boons and protects blind pre-action information', () => {
  const s=setup('harvest',['furnace','governor','eye'],5);
  s.parts[0].boon='mask';
  s.parts[1].boon='glitch';
  s.parts[2].boon='ghost';
  s.bills.offload=2;
  go(s,'begin');
  A.equal(E.printed(s.parts[0]),D.PARTS.furnace.value*2);
  A.ok(!E.sees(s));
  landCheck(s,x=>use(x,'governor'));
  landCheck(s);
  A.equal(s.parts.length,3);
  A.equal(s.test.aim,1);
  landCheck(s);
  A.equal(s.test.aim,2);
  s.doses=['insulation'];
  landCheck(s,x=>{hold(x);A.ok(E.sees(x));dose(x,'insulation');});
  A.deepEqual(s.parts.map(p=>p.id),['governor','eye']);
});
test('four checks to escape, with no boon requirement, and no payout for taken parts', () => {
  for(const win of [false,true]) {
    const s=setup('harvest',['furnace','bud','lung','eye','governor'],5);
    for (const [i,p] of s.parts.entries()) p.bonus=29-i-E.printed(p)-(win?0:1);
    go(s,'begin');
    for(let i=1;i<=4;i++) {
      A.ok(!s.over);
      A.equal(s.test.aim,i);
      landCheck(s);
    }
    A.equal(s.test.result.quote,win?25:24);
    A.equal(s.over.kind,win?'win':'fall');
    A.equal(s.bodies.length,win?0:1);
    A.deepEqual(E.legalActions(s).map(a=>a.type),win?[]:['read','later']);
    A.ok(!('key' in s.way));
  }
  const empty=harvest(['eye']);
  landCheck(empty);
  for(let i=0;i<3;i++) {hold(empty);end(empty);}
  A.equal(empty.test.result.quote,0);
  A.equal(empty.over.kind,'fall');
});
test('resume upgrades the road without replacing an already drawn final test', () => {
  const s=E.newRun(7);
  s.schedule[2]='stress';
  s.way.key=['mask'];
  const rng=s.rng;
  E.resume(s);
  A.equal(s.rng,rng);
  A.equal(s.schedule[2],'harvest');
  A.ok(!('key' in s.way));
  s.step=5;s.schedule[2]='open';
  go(s,'leave');go(s,'begin');
  const replay=E.resume(E.clone(s));
  A.deepEqual(replay,s);
  A.equal(replay.test.turns,3);
});

test('Harvest skips Ghost, reserves and broken scoring parts, including on Hold', () => {
  const s = setup('harvest',['eye','furnace','bud','tender'],5);
  Object.assign(s.parts[0], {boon:'ghost', bonus:7});
  s.parts[1].boon = 'mask';
  s.parts[2].changes = ['certified'];
  Object.assign(s.parts[3], {shown:false, bonus:20});
  go(s,'begin');
  A.deepEqual(s.parts.map(p => E.partValue(s,p)), [11,8,5,0]);
  A.equal(s.test.aim,2);
  landCheck(s);
  A.equal(s.test.aim,3);
  landCheck(s);
  A.equal(s.test.aim,null);
  go(s,'show');
  A.equal(s.test.aim,4);

  const b = setup('harvest',['eye','governor'],5);
  Object.assign(b.parts[0], {boon:'ghost', bind:2});
  Object.assign(b.parts[1], {boon:'occult', bind:1, cond:0, bonus:8});
  go(b,'begin');
  A.equal(E.quote(b),16);
  A.equal(b.test.aim,null);
  hold(b);
  A.equal(b.test.landed,null);
  A.equal(effects(b,'roll').length,0);
  end(b);
  A.equal(b.test.quotes[1],16);
  A.deepEqual(b.test.last.hits,[]);
  b.doses=['recovery'];
  dose(b,'recovery');
  A.equal(b.test.aim,2);
});

test('Harvest breaks top ties once, then follows Payroll over certification across reloads', () => {
  const s = setup('harvest',['payroll','eye','tender'],5);
  s.parts[0].bonus=3;
  s.parts[1].bonus=3;
  s.test.market[0]=0;
  go(s,'begin');
  const aim=s.test.aim, rng=s.rng;
  A.ok([1,2].includes(aim));
  const tie = E.resume(E.clone(s));
  hold(tie);
  A.equal(tie.test.aim,aim);
  A.equal(tie.rng,rng);
  // A certified 7 wins the tie until Payroll produces.
  const x = setup('harvest',['payroll','eye','tender'],5);
  x.parts[0].bonus=3;
  Object.assign(x.parts[1], {bonus:1, changes:['certified']});
  x.test.market[0]=0;
  const setupSave=E.clone(x);
  E.resume(x);
  A.deepEqual(E.clone(x),setupSave);
  go(x,'begin');
  A.equal(x.test.aim,2);
  const old = E.clone(x);
  delete old.test.harvestTie;
  delete old.test.redirected;
  E.resume(old);
  for (const run of [x,old]) {
    use(run,'payroll');
    A.equal(E.partValue(run,run.parts[0]),10);
    A.equal(run.rng,rng);
    A.equal(run.test.aim,run===old?2:1);
    const resumed=E.resume(E.clone(run));
    end(resumed);
    A.equal(resumed.test.last.hits[0].name,run===old?'Leveraged Eye':'Payroll Spool');
    A.ok(Number.isFinite(resumed.test.harvestTie));
  }
});

test('Hold pays its current recipient once, then Harvest follows repricing and responses', () => {
  const s=setup('harvest',['eye','payroll'],5);
  s.parts[0].bonus=3;
  s.parts[1].changes=['certified'];
  s.test.market[0]=-2;
  s.doses=['redline'];
  go(s,'begin');
  hold(s);
  A.equal(s.test.landed,1);
  A.equal(s.test.aim,2);
  A.deepEqual(temps(s),[-2,0]);
  const without=E.clone(s);
  end(without);
  A.equal(without.test.last.hits[0].name,'Payroll Spool');
  dose(s,'redline');
  A.equal(s.test.aim,1);
  A.deepEqual(temps(s),[0,0]);
  end(s);
  A.equal(s.test.last.hits[0].name,'Leveraged Eye');
  A.deepEqual(s.test.last.prices,[-2]);
  A.match(s.test.last.market[1],/Redline after settlement/);
});

test('Harvest revalues an extra action and permanent inheritance, respects Shunt and Ghost interception', () => {
  const s=setup('harvest',['clutch','testament','eye','shunt'],5);
  s.test.market=[0,0,0,0];
  s.parts[0].bonus=5;
  s.doses=['insulation'];
  go(s,'begin');
  dose(s,'insulation');
  hold(s); end(s);
  use(s,'eye');
  A.equal(s.test.aim,1);
  go(s,'act',a=>a.target===1);
  A.equal(s.test.aim,3);
  A.equal(E.partValue(s,E.byUid(s,2)),6);
  A.equal(effects(s,'roll').length,0);
  end(s);
  A.equal(s.test.aim,2);
  go(s,'aim',a=>a.target===4);
  hold(s);
  A.equal(s.test.landed,4);
  end(s);
  A.deepEqual(s.parts.map(p=>p.id),['testament']);
  const g=setup('harvest',['membrane','payroll'],5);
  g.parts[0].boon='ghost';
  go(g,'begin');
  landCheck(g,x=>use(x,'membrane'));
  A.equal(g.test.aim,2);
  A.deepEqual(g.test.last.hits,[{name:'Reciprocal Membrane',lost:0}]);
  A.equal(g.parts.length,2);
});

test('three slots, no boon, four checks and 25 value can escape', () => {
  const s=setup('harvest',['payroll','governor','plate'],5);
  s.run=1;
  s.parts[0].changes=['certified'];
  s.credit=2;
  s.doses=['insulation'];
  s.test.market=[1,1,1,0];
  go(s,'begin');
  for(const id of ['payroll','payroll','governor','governor']) {
    use(s,id);
    if(s.test.turn===2) dose(s,'insulation');
    end(s);
  }
  A.deepEqual(s.test.quotes,[14,18,22,24,25]);
  A.ok(s.over.win);
  const saved=E.clone(s);
  A.deepEqual(E.resume(E.clone(saved)),saved);
});

test('a collected or broken Glitch Membrane cannot reserve a guard slot', () => {
  for (const s of [harvest(['membrane','governor','eye']),ready('stress',['membrane','governor','eye'])]) {
    s.parts[0].boon='glitch';
    s.parts[0].cond=1;
    landCheck(s,x=>use(x,'membrane'));
    A.equal(E.activeGuard(s),null);
    A.equal(s.test.guard,null);
    // Old mid-turn saves can still contain a stale repeat.
    s.test.guard={uid:1,kind:'shield'};
    use(s,'governor');
    end(s);
    A.match(s.test.last.check.join(' '),/Governor stops/);
  }
});

test('Insulation covers both aims for this turn only, even with Reserve or a kept dose', () => {
  for (const glitch of [false,true]) {
    const s=pair(['eye','metabolic','vault']);
    if (glitch) s.parts[1].boon='glitch';
    s.doses=['insulation'];
    dose(s,'insulation');
    A.equal(s.doses.length,1);
    A.ok(!E.legalActions(s).some(a=>a.type==='dose'));
    use(s,'metabolic');
    end(s);
    A.deepEqual(health(s),[2,2,3]);
    A.equal(Boolean(E.turnStop(s)),glitch);
    Object.assign(s.test,{aim:1,second:2});
    hold(s); end(s);
    A.deepEqual(health(s),glitch?[2,2,3]:[1,1,3]);
    A.ok(!E.turnStop(s));
  }
  for(const id of ['governor','metabolic']) {
    const s=pair(['eye',id,'furnace']);
    s.doses=['insulation'];
    use(s,id);
    A.ok(!E.legalActions(s).some(a=>a.type==='dose'));
  }
});

test('fatal Eye ends at payment, before any production, market, echo or test score', () => {
  for (const cover of [false,true]) {
    const s=ready('open',['eye','valve','lung']);
    s.test.field={1:1,2:1,3:1};
    s.bills.debt=3;
    go(s,'prime');
    if (cover) go(s,'arm');
    const a=E.legalActions(s).find(x=>x.type==='work');
    A.equal(a.fatal,!cover);
    const before=E.quote(s);
    E.apply(s,a);
    if (cover) {
      A.equal(s.bills.debt,3);
      A.deepEqual(temps(s),[4,1,2]);
      A.equal(s.parts[1].cond,2);
      A.ok(!s.over);
    } else {
      A.equal(s.bills.debt,4);
      A.match(s.log.at(-1).text,/Debt reached its limit/);
      A.equal(E.quote(s),before);
      A.equal(s.test.settled,false);
      A.equal(s.test.result,null);
      A.deepEqual(s.fx,[]);
      A.equal(s.parts[0].played,false);
      const [row]=require('../game/testlog').results(s);
      A.equal(row.outcome,'bill');
      A.equal(row.score,null);
    }
  }
});

test('Clutch Cortex earns its gain without revising a settled price or receipt', () => {
  for (const id of ['falling','open','unfavourable']) for (const glitch of [false,true]) {
    const s=setup(id,['clutch','cortex','furnace']);
    if (glitch) s.parts[1].boon='glitch';
    s.test.market=[-1,0,1];
    go(s,'begin');
    s.test.aim=1;
    hold(s); end(s);
    if (id==='open') s.test.field={1:1,2:-2,3:0};
    use(s,'furnace');
    const paid=E.clone(s.test.receipt.prices), before=s.parts[1].temp;
    use(s,'cortex');
    A.equal(s.parts[1].temp,before+(glitch?2:1));
    A.equal(effects(s,'roll').length,0);
    A.equal(s.test.named,null);
    A.match(s.log.at(-1).text,/after settlement/);
    end(s);
    A.deepEqual(s.test.last.prices,paid);
    A.equal(s.test.named,glitch?2:null);
    if(id==='falling') {
      A.equal(s.test.previous,2);
      A.equal(s.test.standing,glitch?2:1);
    }
  }
});

test('late Redline preserves the negative movement and spent Plate on the receipt', () => {
  for(const late of [false,true]) {
    const s=setup('harvest',['furnace','plate'],5);
    s.test.market[0]=-1;
    s.doses=['redline'];
    go(s,'begin');
    if(!late) dose(s,'redline');
    use(s,'furnace');
    if(late) dose(s,'redline');
    A.equal(s.parts[1].fired,late?1:0);
    end(s);
    A.deepEqual(s.test.last.prices,[late?-1:1]);
    A.equal(s.parts.length,late?1:2);
    if(late) A.match(s.test.last.market.join(' '),/−1.*Plate prevents.*Redline after settlement/);
  }
});

test('the six other big tests and ordinary checks keep a lower certified aim', () => {
  for (const id of [null,...ids]) {
    const s=setup(id,['payroll','bud','eye'],id?1:0);
    s.parts[0].bonus=4;
    s.parts[1].changes=['certified'];
    go(s,'begin');
    A.equal(s.test.aim,2);
    use(s,'payroll');
    A.equal(s.test.aim,2);
    A.equal(s.test.harvestTie,undefined);
  }
});

test('a settled version 50 turn keeps its aim and never pays again on reload', () => {
  const s=setup('harvest',['payroll','bud'],5);
  s.parts[1].changes=['certified'];
  s.test.market[0]=1;
  s.doses=['redline'];
  go(s,'begin');
  use(s,'payroll');
  // The original engine saved the certified aim and emitted its receipt at resolution.
  s.test.aim=2;
  delete s.test.harvestTie;
  delete s.test.redirected;
  delete s.test.receipt;
  s.log=s.log.filter(l=>l.kind!=='market');
  const resumed=E.resume(E.clone(s));
  A.deepEqual(resumed,E.clone(s));
  dose(resumed,'redline');
  A.equal(resumed.test.aim,2);
  A.deepEqual(temps(resumed),[6,0]);
  end(resumed);
  A.deepEqual(resumed.test.last.prices,[1]);
  A.equal(resumed.test.last.hits[0].name,'Resting Bud');
  A.equal(resumed.test.quotes[1],10);
  A.equal(resumed.test.aim,1);
});
