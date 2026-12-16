// Fixed synthetic fixtures. No browser saves, human seeds or balance estimates.
'use strict';
const test = require('node:test'), A = require('node:assert/strict');
const D = require('../game/data'), E = require('../game/engine'), L = require('../game/testlog');
function storage() {
  const db = new Map();
  global.localStorage = {getItem:k => db.get(k) ?? null, setItem:(k,v) => db.set(k,v), removeItem:k => db.delete(k)};
  return db;
}
function setup(id, step=1) {
  const s = E.newRun(12);
  s.step = step;
  s.log.push({kind:'depth',text:'Step ' + (step+1) + '.'});
  s.schedule[Math.floor(step/2)] = id;
  s.bills.offload = 2;
  E.apply(s,{type:'leave'});
  return s;
}
function begin(s) { E.apply(s,{type:'begin'}); L.observe(s); }
function finish(s) {
  let hit = 0;
  for (let i=0;i<s.test.turns;i++) {
    E.apply(s,{type:'hold'});
    E.apply(s,{type:'end-turn'});
    hit += (s.test.last.hits || []).reduce((n,f) => n+(f.lost||0),0);
  }
  return hit;
}
test('every placement matches engine values and actual damage, including blind checks', () => {
  for (const id of Object.keys(D.TESTS)) for (const step of (id==='harvest' ? [5] : [1,3])) {
    const s = setup(id,step);
    begin(s);
    A.deepEqual(L.results(s),[]);
    const hits = finish(s);
    const [r] = L.results(s);
    A.equal(r.id,id);
    A.equal(r.depth,(step+1)/2);
    A.equal(r.score,s.test.result.quote);
    A.equal(r.start,s.test.quotes[0]);
    A.equal(r.outcome,s.test.result.pass ? 'pass' : 'miss');
    A.equal(r.hits,hits);
    A.equal(r.offload,2);
    A.equal(r.parts.length,3);
    A.ok(!('schedule' in r));
  }
});
test('ordinary, setup, mid-test stop, bill, and final win stay distinct', () => {
  const small = setup('open',0);
  begin(small); finish(small);
  A.deepEqual(L.results(small),[]);
  const setupOnly = setup('stress');
  E.giveUp(setupOnly);
  A.deepEqual(L.results(setupOnly),[]);
  const s = setup('stress');
  begin(s); E.giveUp(s);
  const b = setup('open');
  b.bills.load = E.billLimit(b)-1;
  b.doses = ['insulation'];
  begin(b);
  E.apply(b,{type:'dose',i:0});
  const win = E.practice(12,'harvest',7);
  for (const p of win.parts) { p.bonus=40; p.cond=p.max=20; }
  begin(win); finish(win);
  A.equal(win.over.kind,'win');
  const rows = [s,b,win].flatMap(x => L.results(x));
  A.deepEqual(rows.map(r => r.outcome),['stopped','bill','pass']);
  A.equal(rows[1].doses,1);
  const m=L.summary(rows);
  A.equal(m.scored,1);
  A.equal(m.passes,1);
  A.equal(m.margin,win.test.result.quote-25);
});
test('backfill after advancing and reload records each test once, with shortcuts separated', () => {
  storage();
  const a = setup('stress');
  for (const p of a.parts) { p.bonus=10; p.cond=p.max=20; }
  begin(a); finish(a);
  const b = setup('pressure',3);
  b.log = a.log.concat(b.log);
  b.devFrom=2;
  begin(b); finish(b);
  L.record(b);
  L.record(JSON.parse(JSON.stringify(b)));
  A.deepEqual(L.read().map(r => [r.id,r.mode,r.offload]),[['stress','run',undefined],['pressure','assisted',2]]);
  global.localStorage.setItem = () => { throw Error('full'); };
  A.equal(L.record(a,'new-id'),false);
});
function page(search) {
  let click;
  const app = {addEventListener:(k,f) => {if (k === 'click') click=f;}};
  Object.assign(global,{window:global,PLEB_ENGINE:E,PLEB_DATA:D,PLEB_LOG:L,
    document:{getElementById:() => app},location:{search},confirm:()=>true});
  delete require.cache[require.resolve('../game/ui.js')];
  require('../game/ui.js');
  app.press = (key, ui) => click({target:{closest:sel =>
    sel === (ui ? '[data-ui]' : '[data-key]') ? {dataset:ui ? {ui:key} : {key}} : null}});
  return app;
}
function playFixture(app) {
  app.press('begin');
  for (let i=0;i<3;i++) { app.press('hold'); app.press('end'); }
}
test('practice restarts the same body with separate results and never changes the run', () => {
  const db = storage();
  db.set(L.SAVE,'untouched');
  for (const id of ['stress','open','open']) {
    const app=page('?try='+id+'&deal=12');
    A.match(app.innerHTML,/try=falling&amp;deal=12/);
    playFixture(app);
  }
  A.equal(db.get(L.SAVE),'untouched');
  A.equal(db.size,2);
  const rows=L.read();
  A.equal(rows.length,3);
  for (const r of rows) {
    A.equal(r.mode,'practice');
    A.equal(r.deal,12);
    A.deepEqual(r.parts,rows[0].parts);
  }
});
test('Dev panel alone leaves runs unassisted, a credit shortcut marks the attempt', () => {
  for (const assisted of [false,true]) {
    const db=storage();
    db.set(L.SAVE,JSON.stringify(setup('open')));
    const app=page('?dev=1');
    A.match(app.innerHTML,/Big test log/);
    if (assisted) app.press('dev-credit',true);
    playFixture(app);
    page('');
    A.deepEqual(L.read().map(r => r.mode),[assisted?'assisted':'run']);
  }
});
test('watching an older game across tabs captures the opening and keeps filters separate', () => {
  const db=storage(), elements={}, listeners={};
  const get = id => elements[id] ||= {value:id === 'mode' ? 'run' : ''};
  Object.assign(global,{window:global,PLEB_DATA:D,PLEB_LOG:L,location:{search:''},
    document:{getElementById:get}, addEventListener:(type,f) => listeners[type]=f});
  const notify = s => {
    const value=JSON.stringify(s);
    db.set(L.SAVE,value);
    listeners.storage({key:L.SAVE,newValue:value});
    A.equal(db.get(L.SAVE),value);
    A.equal(get('warning').textContent,'');
  };
  require('../game/log.js');
  const s=setup('stress');
  E.apply(s,{type:'begin'});
  notify(s);
  A.equal(L.read().length,0);
  finish(s);
  notify(s); notify(s);
  A.equal(L.read()[0].offload,2);
  A.match(get('totals').textContent,/^1 scored/);
  for (const [id,value,expected] of [['depth','2',0],['depth','1',1],['blind','low',0],['blind','high',1],['mode','practice',0]]) {
    get(id).value=value;
    get(id).onchange();
    A.equal(get('export').disabled,!expected);
  }
  L.record(s,'practice1');
  listeners.storage({key:L.KEY});
  A.equal(get('export').disabled,false);
  get('deal').value='12';
  get('deal').onchange();
  A.match(get('summary').innerHTML,/try=open&amp;deal=12/);
  const stopped=E.giveUp(E.newRun(7));
  stopped.log.push({kind:'note" title="unsafe',text:'Saved <name> & text'});
  notify(stopped);
  A.equal(get('finished').hidden,false);
  A.match(get('run-title').textContent,/Run 1 · What happened/);
  A.match(get('run-events').innerHTML,/Saved &lt;name&gt; &amp; text/);
  A.doesNotMatch(get('run-events').innerHTML,/title="unsafe/);
  notify(E.newRun(7));
  A.equal(get('finished').hidden,true);
  A.equal(get('run-events').innerHTML,'');
});
test('Harvest practice logs four turns and boon context without touching the saved game', () => {
  const db = storage();
  db.set(L.SAVE,'untouched');
  for (const gift of [0,1]) {
    const app=page('?try=harvest&deal=12&gift='+gift);
    A.match(app.innerHTML,/Four turns/);
    app.press('begin');
    for(let i=1;i<=4;i++) {
      A.match(app.innerHTML,new RegExp('Turn '+i+' of 4'));
      app.press('hold'); app.press('end');
    }
    A.match(app.innerHTML,/Retry with this body/);
    A.doesNotMatch(app.innerHTML,/data-ui="newgame"/);
  }
  const rows=L.read();
  A.equal(db.get(L.SAVE),'untouched');
  A.deepEqual(rows.map(r=>r.boons),[0,1]);
  for(const r of rows) {
    A.equal(r.mode,'practice');
    A.equal(r.depth,3);
    A.equal(r.id,'harvest');
    A.equal(r.taken,4);
    A.equal(r.active.length,r.boons);
    A.deepEqual(r.parts,rows[0].parts);
  }
});
test('an ordinary run resumes mid-Harvest and can win with no boons', () => {
  const db=storage();
  const s=E.practice(12,'harvest',7);
  for(const p of s.parts) p.bonus=40;
  db.set(L.SAVE,JSON.stringify(s));
  let app=page('');
  app.press('begin');
  for(let i=1;i<=4;i++) {
    app=page('');
    A.match(app.innerHTML,new RegExp('Turn '+i+' of 4'));
    app.press('hold'); app.press('end');
  }
  A.match(app.innerHTML,/You are out/);
  A.equal(L.read().length,1);
  A.equal(L.read()[0].mode,'run');
  A.equal(L.read()[0].outcome,'pass');
});
