// Fixed bodies only. Use the same synthetic opening as the rules fixtures.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const D = require('../game/data.js');

function body(ids, step = 0, boons = {}) {
  const s = E.newRun(7, {runs: 4, way: E.wayWith(null, {boons})});
  s.way.channel.eligible = s.way.channel.unlocked = 5;
  s.step = step;
  s.doses = [];
  s.parts = ids.map((id, i) => {
    const d = D.PARTS[id];
    return {...E.clone(s.parts[0]), id, uid: i + 1, shown: i < E.slotsOf(s),
      cond: d.cond, max: d.cond, boon: s.way.boons[d.family] || null};
  });
  s.nextUid = ids.length + 1;
  return s;
}
const actions = (s, type) => E.legalActions(s).filter(a => a.type === type);
function go(s, type, match = () => true) {
  const a = actions(s, type).find(match);
  assert.ok(a, `expected ${type} in ${s.phase}`);
  E.apply(s, a);
}
function ready(ids, boons) {
  const s = body(ids, 0, boons);
  go(s, 'leave');
  go(s, 'begin');
  Object.assign(s.test, {face: 0, aim: 3});
  return s;
}

test('Cortex has one +2 action, one settlement and normal strain on deliberate reuse', () => {
  const s = ready(['cortex', 'eye', 'furnace']);
  const [p] = s.parts;
  s.test.face = -2;
  const choices = actions(s, 'act');
  assert.equal(choices.length, 1);
  assert.equal(choices[0].choice, undefined);
  assert.equal(choices[0].face, 2);
  assert.equal(choices[0].cost, '+1 Offload');
  go(s, 'act');
  assert.equal(p.temp, 3);
  assert.equal(s.test.named, 2);
  assert.equal(s.fx.filter(x => x.kind === 'roll').length, 1);
  go(s, 'end-turn');
  assert.equal(actions(s, 'act')[0].cost, '+1 Offload · 1 Condition');
  go(s, 'act');
  assert.equal(p.temp, 6);
  assert.equal(p.cond, 1);
  assert.equal(s.bills.offload, 2);
});

test('Cortex after a banked action labels only the benefit still available', () => {
  for (const variant of [null, 'falling']) {
    const s = ready(['cortex', 'clutch', 'furnace']);
    go(s, 'hold');
    go(s, 'end-turn');
    Object.assign(s.test, {variant, face: -1, standing: -1});
    go(s, 'work');
    const [action] = actions(s, 'act');
    assert.equal(action.face, 2);
    assert.equal(action.label, variant ? 'Set standing price to +2' : 'Gain +1');
    go(s, 'act');
    assert.equal(s.parts[0].temp, 1);
    assert.equal(E.rollNow(s.test), -1);
    assert.equal(s.test.landed, 3);
    if (variant) assert.equal(s.test.standing, 2);
  }
});

test('Glitch repeats the gain and schedules +2, while a saved earlier choice keeps its face', () => {
  const s = ready(['cortex', 'eye', 'furnace'], {glitch: 'Mandate'});
  go(s, 'act');
  assert.equal(s.parts[0].temp, 4);
  assert.equal(s.bills.offload, 1);
  assert.equal(s.test.nameNext.face, 2);
  const legacy = E.clone(s);
  legacy.test.nameNext = {uid: 1, face: -1, line: 'Saved roll −1.'};
  E.resume(legacy);
  go(legacy, 'end-turn');
  assert.equal(E.rollNow(legacy.test), -1);
  assert.equal(actions(legacy, 'act')[0].face, 2);
  go(s, 'end-turn');
  assert.equal(E.rollNow(s.test), 2);
});

test('an armed Valve covers zero-Credit Payroll exactly once, even on its last Condition', () => {
  const s = ready(['payroll', 'valve', 'furnace']);
  const [spool, valve] = s.parts;
  s.credit = 0;
  valve.cond = 1;
  const work = () => actions(s, 'work').find(a => a.uid === spool.uid);
  assert.equal(work(), undefined);
  assert.equal(E.whyNot(s, spool), 'Needs 1 Credit');
  go(s, 'arm');
  const before = E.clone(s);
  assert.equal(work().cost, 'Valve pays 1 Condition');
  assert.equal(E.whyNot(s, spool), '');
  assert.deepEqual(s, before);
  go(s, 'work', a => a.uid === spool.uid);
  assert.equal(s.credit, 0);
  assert.equal(spool.temp, 3);
  assert.equal(valve.fired, 1);
  assert.equal(valve.cond, 0);
  go(s, 'end-turn');
  assert.equal(work(), undefined);
  assert.equal(E.whyNot(s, spool), 'Needs 1 Credit');
});

test('Valve leaves strain and Furnace costs intact and cannot work while carried, broken or spent', () => {
  const s = ready(['payroll', 'valve', 'furnace']);
  const [spool, valve, furnace] = s.parts;
  s.credit = 0;
  go(s, 'arm');
  for (const change of [{shown: false}, {cond: 0}, {spent: true, fired: 1}]) {
    const copy = E.clone(s);
    Object.assign(copy.parts[1], change);
    assert.equal(E.whyNot(copy, copy.parts[0]), 'Needs 1 Credit');
    assert.ok(!actions(copy, 'work').some(a => a.uid === spool.uid));
  }
  spool.spent = true;
  spool.cond = furnace.cond = 1;
  assert.equal(E.whyNot(s, spool), 'Too worn to use again');
  assert.equal(E.whyNot(s, furnace), 'Too worn to use');
  assert.deepEqual(actions(s, 'work'), []);
  spool.cond = 2;
  assert.equal(actions(s, 'work')[0].cost, '1 Condition · Valve pays 1 Condition');
  go(s, 'work');
  assert.deepEqual([spool.cond, valve.cond, s.credit], [1, 2, 0]);
});

test('fatal prices update when a Glitch Valve refuses two separate payments', () => {
  const s = ready(['eye', 'valve', 'cortex'], {glitch: 'Exit'});
  s.doses = ['redline'];
  s.bills = {debt: 3, load: 3, offload: 3};
  const prices = () => ['work', 'act', 'dose'].map(type => actions(s, type)[0]);
  assert.ok(prices().every(a => a.fatal));
  go(s, 'arm');
  assert.ok(prices().every(a => !a.fatal && a.cost === 'Valve pays 1 Condition'));
  go(s, 'dose');
  assert.equal(s.parts[1].cond, 2);
  assert.equal(actions(s, 'work')[0].fatal, false);
  go(s, 'work');
  assert.equal(s.parts[1].cond, 1);
  assert.equal(s.parts[1].fired, 2);
  assert.equal(s.over, null);
  assert.deepEqual(s.bills, {debt: 3, load: 3, offload: 3});
  go(s, 'end-turn');
  assert.ok(actions(s, 'work')[0].fatal);
  assert.ok(actions(s, 'act')[0].fatal);
});

test('Mask doubles printed worth, Glitch repeats production but triggers a plain Lung once', () => {
  for (const boon of ['mask', 'glitch']) {
    const s = ready(['payroll', 'lung', 'plate'], {[boon]: 'Exit'});
    const [spool, lung] = s.parts;
    const credit = s.credit;
    assert.equal(E.printed(spool), boon === 'mask' ? 8 : 4);
    go(s, 'prime');
    go(s, 'work');
    assert.equal(spool.temp, boon === 'mask' ? 3 : 6);
    assert.equal(s.credit, credit - 1);
    assert.equal(lung.temp, 1);
  }
});

test('Mask raises Plate to 8 while Glitch prevents both a market loss and a check', () => {
  for (const boon of ['mask', 'glitch']) {
    const s = ready(['plate', 'payroll', 'furnace'], {[boon]: 'Inheritance'});
    const [plate, , furnace] = s.parts;
    assert.equal(E.printed(plate), boon === 'mask' ? 8 : 4);
    s.test.face = -2;
    go(s, 'hold');
    assert.equal(furnace.temp, 0);
    go(s, 'end-turn');
    assert.equal(plate.fired, boon === 'mask' ? 1 : 2);
    assert.equal(furnace.cond, boon === 'mask' ? 3 : 4);
  }
});

test('one sacrifice grants a body bonus distinct from print, certification and market gains', () => {
  for (const boon of ['mask', 'glitch']) {
    const s = ready(['testament', 'lung', 'eye'], {[boon]: 'Inheritance'});
    const [gland] = s.parts;
    gland.changes.push('certified');
    s.test.face = 1;
    go(s, 'act', a => a.target === 2);
    assert.equal(s.parts.length, 2);
    assert.equal(gland.bonus, boon === 'mask' ? 3 : 6);
    assert.equal(E.printed(gland), boon === 'mask' ? 6 : 3);
    assert.equal(E.baseValue(gland), 11);
    assert.equal(E.partValue(s, gland), 12);
    const gains = s.log.filter(l => l.text.includes('Gland gains'));
    assert.equal(gains.length, gland.bonus / 3);
    assert.ok(gains.every(l => l.text.endsWith('for this body.')));
  }
});

// Jump from a constructed passed result to the real stop generator.
function nextStop(s) {
  s.phase = 'result';
  go(s, 'continue');
  assert.equal(s.phase, 'stop');
}
for (const provider of ['desk', 'transit']) {
  test(`${provider} route survives a growth heap, swaps, looks and reload, then clears on arrival`, () => {
    let s = body(['transit', 'eye', 'plate', 'furnace'], 1);
    s.stop.thing = {kind: 'supply', id: 'desk'};
    s.stop.had = ['desk'];
    const stale = actions(s, 'route').find(a => !a.uid && a.to === 'lender');
    assert.match(stale.label, /step 4/);
    go(s, 'route', a => a.to === 'clinic' && a.at === (provider === 'desk' ? 'stop' : 'part'));
    assert.equal(s.bills.offload, provider === 'desk' ? 1 : 0);
    go(s, 'swap', a => a.target === 1);
    nextStop(s);
    assert.equal(s.stop.thing.id, 'heap');
    assert.equal(s.stop.routed, false);
    go(s, 'show', a => a.uid === 1);
    for (let i = 0; i <= 2; i++) {
      s = E.resume(E.clone(s));
      assert.match(E.routeNotice(s), /step 4.*Clinic/);
      assert.deepEqual(actions(s, 'route'), []);
      if (i < 2) go(s, 'look');
    }
    s.stop.thing = {kind: 'supply', id: 'desk'};
    assert.deepEqual(actions(s, 'route'), []);
    E.apply(s, stale);
    assert.equal(s.route, 'clinic');
    assert.equal(s.bills.offload, provider === 'desk' ? 1 : 0);
    nextStop(s);
    assert.equal(s.stop.thing.id, 'clinic');
    assert.equal(s.route, null);
    assert.ok(actions(s, 'route').every(a => a.label.includes('step 6')));
    go(s, 'route', a => a.to === 'desk');
    nextStop(s);
    assert.equal(s.stop.thing.id, 'heap');
    assert.deepEqual(actions(s, 'route'), []);
    nextStop(s);
    assert.equal(s.stop.thing.id, 'desk');
    assert.equal(s.route, null);
    assert.deepEqual(actions(s, 'route'), []);
  });
}

test('Joint and Vault still require a working shown part', () => {
  for (const mode of ['carried', 'broken', 'shown']) {
    const ids = id => mode === 'carried' ? ['eye', 'lung', 'furnace', id] : [id, 'lung', 'furnace'];
    const road = body(ids('transit'));
    const s = ready(ids('vault'));
    if (mode === 'broken') road.parts[0].cond = s.parts[0].cond = 0;
    assert.equal(actions(road, 'route').length > 0, mode === 'shown');
    s.doses = ['redline'];
    go(s, 'dose');
    assert.equal(s.doses.length, mode === 'shown' ? 1 : 0);
    assert.equal(s.bills.load, 1);
  }
});

test('Glitch action labels match the repeated gain before the roll', () => {
  for (const [id, label] of [['payroll','Work +6'], ['relay','Give +2 each'], ['governor','Guard +2'], ['membrane','Shield +4']]) {
    const s = ready([id, 'furnace', 'tender'], {glitch:D.PARTS[id].family});
    const a = E.legalActions(s).find(a => a.uid === 1 && ['work','act'].includes(a.type));
    assert.equal(a.label, label);
    E.apply(s,a);
    assert.equal(s.parts[id === 'relay' ? 1 : 0].temp, Number(label.match(/\d+/)[0]));
  }
});

test('assigning two signs can displace more than two parts, previewing does not change the body', () => {
  const s = body(['payroll','membrane','relay','valve','transit','lung'],4);
  s.parts[0].changes = ['certified'];
  s.way.met = ['Mutual','Exit'];
  s.way.held = {mask:true,ghost:true};
  s.way.channel.talk.held = [0,1];
  const choice = (track, f) => actions(s,'assign').find(a => a.track === track && E.FAMILY_IDS[a.i] === f);
  E.apply(s,choice(0,'Mutual'));
  const before = E.clone(s), a = choice(1,'Exit');
  assert.deepEqual(E.assignmentPreview(s,a),{
    carried:4, displaced:['Refusal Valve','Transit Joint'], uncertified:['Payroll Spool']
  });
  assert.deepEqual(E.clone(s),before);
  E.apply(s,a);
  assert.equal(s.parts.filter(p => !p.shown).length,4);
  assert.equal(s.parts[0].changes.length,0);
  E.giveUp(s);
  assert.equal(E.assignmentPreview(s,a),null);
});

test('forced overflow keeps every part but admits only acquisitions that can go straight into view', () => {
  const s = body(['payroll','membrane','relay','valve','transit','lung'],4);
  s.way.met = ['Mutual','Exit'];
  s.way.held = {mask:true,ghost:true};
  s.way.channel.talk.held = [0,1];
  s.stop.thing.parts = [{id:'relay'}, {id:'bud'}];
  for (const [track, sign] of ['Mutual','Exit'].entries())
    go(s,'assign',a => a.track === track && E.FAMILY_IDS[a.i] === sign);
  const held = s.parts.map(p => p.uid);
  const carried = () => s.parts.filter(p => !p.shown).length;
  assert.equal(carried(),4);
  assert.deepEqual(actions(s,'get').map(a=>a.i),[1]);
  E.apply(s,{type:'get',i:0});
  assert.deepEqual(s.parts.map(p => p.uid),held);
  go(s,'get');
  assert.equal(s.parts.at(-1).id,'bud');
  assert.equal(s.parts.at(-1).shown,true);
  assert.equal(carried(),4);
  assert.ok(E.canTake(s,'eye'));
  assert.ok(!E.canTake(s,'valve'));
});
