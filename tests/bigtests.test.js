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
  s.step = step;
  if (id) {
    const d = Math.floor(step / 2);
    s.schedule = ids.filter(k => k !== id).slice(0, 2);
    s.schedule.splice(d, 0, id);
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
  // Distinct bodies are allowed to draw the same schedule.
  const pool = new Set([1,2,3,4,5,6,7,8].flatMap(seed => E.newRun(seed).schedule));
  A.deepEqual(pool, new Set(ids));
  for (let step=0;step<6;step++) for (const id of ids) {
    const x = ready(id, undefined, step);
    A.equal(x.test.variant, step % 2 ? id : null);
    A.equal(x.test.target, [12,13,17,19,23,25][step]);
    A.equal(x.test.turns, 3);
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
  const s=ready('open',['tender','eye','plate','bud','cortex'],5);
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
  }
});
test('last-step qualification, short key and full key', () => {
  for(const full of [true,false]){
    const s=ready('stress',undefined,5);
    s.parts.forEach(p=>{p.bonus=30;p.boon='ghost';});
    if(full)s.way.key=Array(D.RULES.keySize).fill('ghost');
    for(let i=0;i<3;i++){hold(s);end(s);}
    A.equal(s.over.kind,full?'win':'harvest');
  }
});
