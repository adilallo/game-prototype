// Hand-built scenarios for parts, bills, boons, progression and the key.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const D = require('../game/data.js');
const R = D.RULES;

const STEPS = R.targets.length;
const FAMS = E.FAMILY_IDS;
// A name of your own must sit outside what the System calls you: no piece may hold a word from FAMILIES or a part's word.
const wordsOf = text => String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
const SYSTEM_TOKENS = new Set([].concat(
  ...Object.keys(D.FAMILIES).map(f => wordsOf(D.FAMILIES[f].name).concat(wordsOf(D.FAMILIES[f].trait))),
  ...Object.keys(D.PARTS).map(id => wordsOf(D.PARTS[id].word))));
const ownNameFault = pieces => { for (const x of pieces) for (const w of wordsOf(x)) if (SYSTEM_TOKENS.has(w)) return `"${x}" holds "${w}"`; return null; };
for (const row of D.MASKNAME) if (ownNameFault(row)) throw Error(`a piece of a name of your own uses one of the System's words: ${ownNameFault(row)}`);

const fail = text => { throw Error('set piece: ' + text); };
// A body at its first stop with exactly these parts, the first ones in view.
function rig(ids, memory) {
  const s = E.newRun(7, memory || {}), proto = E.clone(s.parts[0]);
  s.parts = ids.map((id, i) => Object.assign(E.clone(proto), {id, uid: 50 + i, shown: i < E.slotsOf(s), cond: D.PARTS[id].cond, max: D.PARTS[id].cond, bonus: 0, lv: 0, boon: s.way.boons[D.PARTS[id].family] || null}));
  s.nextUid = 99; s.doses = []; s.silent = true; s.meet = null;
  if (s.phase !== 'stop') fail('a rigged body does not start at a stop');
  return s;
}
const part = (s, id) => s.parts.find(p => p.id === id);
const acts = (s, type, pred) => E.legalActions(s).filter(a => a.type === type && (!pred || pred(a)));
function go(s, type, pred) { const a = acts(s, type, pred)[0]; if (!a) fail(`no "${type}" to press in phase ${s.phase}`); return E.apply(s, a); }
// Into the first test, with the roll and the aim of turn 1 set by hand.
function toTest(s, face, aimId) { go(s, 'leave'); go(s, 'begin'); turn(s, face, aimId); return s; }
function turn(s, face, aimId) { const t = s.test; t.face = face; t.market = t.market.map(() => face); if (aimId) t.aim = part(s, aimId).uid; }
const endTurn = s => (acts(s, 'end-turn').length ? go(s, 'end-turn') : s);
const useId = (s, id) => go(s, D.PARTS[id].work ? 'work' : 'act', a => a.uid === part(s, id).uid);

// Fixed version 50 deal. Changing candidate order or consuming another draw
// changes either these offers or the next roll after resuming the save.
test('the opening heap preserves the deal, wear and random stream', () => {
  const s = E.newRun(7);
  assert.deepEqual(s.parts.map(p => p.id), ['eye', 'governor', 'testament']);
  assert.deepEqual(s.stop.thing.parts.map(p => [p.id, p.worn]), [
    ['cortex', false], ['payroll', true]
  ]);
  assert.equal(s.rng, -191823584);
});

test('parts, bills, boons, progression and the key', () => {
  let s;
  if (R.rollOnUsedPart) {
    s = toTest(rig(['payroll', 'eye', 'governor']), 2, 'payroll');
    const credit = s.credit, cost = D.PARTS.payroll.work.cost.credit || 0;
    useId(s, 'payroll');
    if (part(s, 'payroll').temp !== D.PARTS.payroll.work.gain + 2) fail('the roll did not land on the part used');
    if (credit - s.credit !== cost) fail('Payroll Spool took the wrong Credit');
    if (part(s, 'eye').temp !== 0 || part(s, 'governor').temp !== 0) fail('the roll moved a part that was not used');
    endTurn(s); turn(s, 1, 'eye');
    useId(s, 'eye');
    if (part(s, 'eye').temp !== D.PARTS.eye.work.gain + (R.eyeDouble ? 2 : 1)) fail(R.eyeDouble ? 'the roll does not count double on the Eye' : 'the roll still counts double on the Eye');
    endTurn(s); turn(s, -2, 'payroll');
    useId(s, 'governor');
    if (part(s, 'governor').temp !== D.PARTS.governor.act.gain - 2) fail('a roll below 0 did not land on the part used');
    for (const id of ['cortex', 'tender', 'valve']) if (D.PARTS[id].market) fail(`${id} still has a market number`);
  }
  if (R.newValve) {
    s = toTest(rig(['payroll', 'valve', 'eye']), 0, 'eye');
    const credit = s.credit, cond = part(s, 'valve').cond;
    if (R.valveChosen) {
      if (acts(s, 'arm').length !== 1) fail('the Valve cannot be switched on');
      go(s, 'arm'); go(s, 'arm');
      if (part(s, 'valve').armed) fail('the Valve cannot be switched off again');
      go(s, 'arm');
    } else if (acts(s, 'arm').length) fail('the Valve has a switch with valveChosen off');
    useId(s, 'payroll');
    if (s.credit !== credit) fail('the Valve did not refuse Credit');
    if (part(s, 'valve').cond !== cond - 1) fail('a refusal did not cost the Valve 1 Condition');
    endTurn(s); turn(s, 0, 'eye');
    useId(s, 'eye');
    if (s.bills.debt !== 1) fail('the Valve refused a second time in one test');
  }
  if (R.newValve && R.valveChosen) {
    s = toTest(rig(['payroll', 'valve', 'eye']), 0, 'eye');
    const credit = s.credit, cond = part(s, 'valve').cond;
    useId(s, 'payroll');
    if (s.credit !== credit - D.PARTS.payroll.work.cost.credit || part(s, 'valve').cond !== cond) fail('the Valve refused without being switched on');
    endTurn(s); turn(s, 0, 'eye');
    go(s, 'arm'); useId(s, 'eye');
    if (s.bills.debt !== 0 || part(s, 'valve').cond !== cond - 1) fail('the Valve, switched on in a later turn, did not refuse');
    if (acts(s, 'arm').length) fail('the Valve can be switched on a second time in one test');
  }
  if (R.rollOnUsedPart) {
    s = toTest(rig(['payroll', 'eye', 'governor']), -2, 'governor');
    go(s, 'hold');
    const want = R.holdRollOnAim ? -2 : 0;
    if (part(s, 'governor').temp !== want) fail(R.holdRollOnAim ? 'a hold did not take the roll on the aimed part' : 'a hold took the roll');
    if (part(s, 'payroll').temp !== 0 || part(s, 'eye').temp !== 0) fail('a hold moved a part the check was not aimed at');
    endTurn(s); turn(s, 1, 'eye'); useId(s, 'payroll');
    if (part(s, 'payroll').temp !== D.PARTS.payroll.work.gain + 1 || part(s, 'eye').temp !== 0) fail('with a part used, the roll went to the aimed part');
  }
  if (R.budChosen) {
    s = toTest(rig(['bud', 'payroll', 'governor']), 0, 'governor');
    part(s, 'payroll').cond = 1; part(s, 'governor').cond = 1;
    go(s, 'hold', a => a.heal === undefined);
    if (part(s, 'payroll').cond !== 1) fail('a plain hold healed with the Bud');
    endTurn(s); turn(s, 0, 'bud');
    const was = part(s, 'payroll').cond;
    const gov = part(s, 'governor').cond;
    part(s, 'bud').cond = part(s, 'bud').max - 2;
    if (!acts(s, 'hold', a => a.heal && a.heal.join() === [part(s, 'bud').uid, part(s, 'bud').uid].join()).length) fail('the Bud cannot put both points on one part');
    go(s, 'hold', a => a.heal && a.heal.join() === [part(s, 'payroll').uid, part(s, 'governor').uid].join());
    if (part(s, 'payroll').cond !== was + 1 || part(s, 'governor').cond < gov) fail('the Bud did not heal the two parts chosen');
    endTurn(s);
    if (s.test && !s.test.result && acts(s, 'hold', a => a.heal !== undefined).length) fail('the Bud can heal a second time in one test');
  }
  if (R.rollOnUsedPart) {
    s = toTest(rig(['payroll', 'eye', 'governor']), -1, 'eye');
    s.doses = ['redline', 'redline'];
    go(s, 'dose');
    useId(s, 'governor');
    if (part(s, 'governor').temp !== D.PARTS.governor.act.gain + 1) fail('Redline did not add 2 to a roll of −1');
    endTurn(s); turn(s, -1, 'eye');
    useId(s, 'governor');
    const mid = part(s, 'governor').temp;
    if (acts(s, 'dose').length) { go(s, 'dose'); if (part(s, 'governor').temp !== mid + 2) fail('Redline taken after the roll landed did not move it'); }
  }
  if (R.newLung) {
    s = toTest(rig(['lung', 'furnace', 'governor']), 0, 'furnace');
    useId(s, 'furnace');
    if (part(s, 'lung').temp !== 0) fail('the Lung gave before it was started');
    endTurn(s); turn(s, 0, 'furnace');
    go(s, 'prime');
    if (s.bills.load !== 1) fail('starting the Lung did not cost 1 Load');
    if (acts(s, 'prime').length) fail('the Lung can be started twice in a test');
    useId(s, 'governor');
    if (part(s, 'lung').temp !== 1) fail('the Lung did not give +1 once started');
  }
  if (R.newMetabolic) {
    s = toTest(rig(['metabolic', 'furnace', 'governor']), 0, 'furnace');
    part(s, 'furnace').cond = 2;
    useId(s, 'metabolic');
    if (part(s, 'furnace').cond !== 4) fail('Metabolic Reserve did not heal 2');
    if (s.bills.load !== 1) fail('Metabolic Reserve did not cost 1 Load');
    endTurn(s);
    if (part(s, 'furnace').cond !== 4) fail('Metabolic Reserve did not stop the check');
    turn(s, 0, 'furnace'); go(s, 'hold'); endTurn(s);
    if (part(s, 'furnace').cond !== 3) fail('Metabolic Reserve stopped more than one check');
  }
  if (R.newRelay && D.PARTS.relay.act.cost.offload !== 1) fail('the Relay does not cost 1 Offload');
  if (R.newClutch) {
    s = toTest(rig(['clutch', 'furnace', 'governor']), 0, 'clutch');
    go(s, 'hold'); endTurn(s); turn(s, 1, 'clutch');
    useId(s, 'furnace');
    if (!acts(s, 'act', a => a.uid === part(s, 'governor').uid).length) fail('a kept turn gives no second part');
    if (acts(s, 'hold').length) fail('a kept turn can be held away');
    useId(s, 'governor');
    if (part(s, 'governor').temp !== D.PARTS.governor.act.gain) fail('the second part on a kept turn took the roll');
    if (acts(s, 'work').length || acts(s, 'act').length) fail('a kept turn gives a third part');
    endTurn(s); turn(s, 0, 'clutch');
    go(s, 'hold');
    if (s.test && s.test.banked) fail('a turn held on the last turn was kept');
    s = toTest(rig(['clutch', 'furnace', 'governor']), 0, 'clutch');
    go(s, 'hold'); endTurn(s); go(s, 'hold');
    if (s.test.banked !== 1) fail('a second held turn was kept');
    s = toTest(rig(['clutch', 'furnace', 'governor']), 0, 'clutch');
    useId(s, 'furnace'); endTurn(s); useId(s, 'governor'); endTurn(s);
    const said = s.log.length;
    go(s, 'hold');
    if (s.log.slice(said).some(l => /keeps this turn/.test(l.text))) fail('a turn held on the last turn was kept');
  }
  if (R.newShunt) {
    s = toTest(rig(['shunt', 'furnace', 'governor']), 0, 'governor');
    go(s, 'aim', a => a.target === part(s, 'furnace').uid);
    if (acts(s, 'aim').length) fail('the Shunt can aim twice in a test');
    go(s, 'hold'); endTurn(s);
    if (part(s, 'furnace').cond !== D.PARTS.furnace.cond - 1 || part(s, 'governor').cond !== D.PARTS.governor.cond) fail('the check did not land where the Shunt aimed it');
    s = toTest(rig(['shunt', 'furnace', 'governor'], {way: E.wayWith(null, {boons: {ghost: 'Habitat'}})}), 0, 'governor');
    if (acts(s, 'aim', a => a.target === part(s, 'furnace').uid).length) fail('the Shunt can aim at a part no check can land on');
    if (!acts(s, 'aim').length) fail('the Shunt has nowhere to aim');
  }
  // A body that passes its first test by holding: 13 against 12, and the Plate takes the first check.
  const steady = ['transit', 'furnace', 'plate'];
  const holdOut = x => { for (let i = 0; i < R.turns; i++) { go(x, 'hold'); endTurn(x); } return x; };
  if (R.newTransit && R.worthTrial && R.targets[0] <= 13) {
    s = rig(steady);
    const offload = s.bills.offload;
    go(s, 'route', a => a.uid === part(s, 'transit').uid && a.to === 'clinic');
    if (s.bills.offload !== offload) fail('the Transit Joint charged for the road');
    if (acts(s, 'route').length) fail('the road can be chosen twice at one stop');
    toTest(s, 0, 'transit'); holdOut(s);
    if (!s.test.result.pass) fail('the steady body missed its first test');
    go(s, 'continue');
    if (s.phase !== 'stop' || s.stop.thing.id !== 'clinic') fail('the next stop was not the one chosen');
  }
  if (R.deskChoice) {
    s = rig(['eye', 'furnace', 'plate']);
    s.stop.thing = {kind: 'supply', id: 'desk', done: false, first: null, result: null};
    const routes = acts(s, 'route');
    if (!routes.length || routes.some(a => a.to === 'desk' || a.to === 'heap')) fail('the desk offers the wrong stops');
    go(s, 'route', a => a.to === 'lender');
    if (s.bills.offload !== 1 || s.route !== 'lender') fail('the desk did not sell the road for 1 Offload');
    if (acts(s, 'route').length) fail('the desk sells the road twice');
  }
  if (R.newVault) {
    s = rig(['eye', 'furnace', 'plate']);
    s.stop.thing.parts[0] = {id: 'vault', worn: false, gone: false};
    const picks = acts(s, 'get', a => a.i === 0);
    if (picks.map(a => a.dose).sort().join() !== E.standardDoses().sort().join()) fail('the Vault does not come with a choice of the standard doses');
    go(s, 'get', a => a.i === 0 && a.dose === 'redline');
    if (s.doses.join() !== 'redline') fail('the dose chosen with the Vault was not given');
    s = toTest(rig(['vault', 'furnace', 'plate']), 0, 'furnace');
    s.doses = ['redline'];
    go(s, 'dose');
    if (s.doses.length !== 1 || s.bills.load !== 1) fail('the first dose of a test was used up beside the Vault, or cost no Load');
    go(s, 'dose');
    if (s.doses.length !== 0) fail('the Vault kept a second dose in one test');
  }
  // The Insulation dose stops one check, and a dose still costs 1 Load.
  s = toTest(rig(['eye', 'furnace', 'governor']), 0, 'furnace');
  s.doses = ['insulation'];
  go(s, 'dose'); go(s, 'hold'); endTurn(s);
  if (part(s, 'furnace').cond !== D.PARTS.furnace.cond || s.bills.load !== 1) fail('Insulation did not stop the check, or cost no Load');
  turn(s, 0, 'furnace'); go(s, 'hold'); endTurn(s);
  if (part(s, 'furnace').cond !== D.PARTS.furnace.cond - 1) fail('Insulation stopped more than one check');
  if (R.loadWear) {
    const total = x => x.parts.reduce((n, p) => n + p.cond, 0);
    s = rig(['eye', 'furnace', 'governor']); s.bills.load = R.billActsAt;
    const was = total(s);
    toTest(s, 0, 'furnace');
    if (was - total(s) !== R.loadWear) fail('Load at the mark did not cost a part Condition as the test began');
    s = rig(['eye', 'furnace', 'governor']); s.bills.load = R.billActsAt - 1;
    toTest(s, 0, 'furnace');
    if (total(s) !== was) fail('Load below the mark cost Condition');
    s = rig(['eye', 'furnace', 'plate']); s.bills.load = R.billActsAt;
    const whole = total(s);
    toTest(s, 0, 'furnace');
    if (total(s) !== whole || !part(s, 'plate').spent) fail('the Plate did not stop Load’s wear, or was not spent for the test');
  }
  if (R.offloadBlind) {
    s = rig(['eye', 'furnace', 'governor']); s.bills.offload = R.billActsAt;
    toTest(s, 1, 'furnace');
    for (let i = 0; i < R.turns && s.phase === 'act'; i++) {
      if (E.sees(s)) fail('with Offload at the mark the roll and the aim are seen before acting');
      go(s, 'hold');
      if (!E.sees(s)) fail('the roll and the aim stay hidden after acting');
      endTurn(s);
    }
    s = toTest(rig(['eye', 'furnace', 'governor']), 1, 'furnace');
    if (!E.sees(s)) fail('the roll and the aim are hidden with Offload below the mark');
  }
  if (R.targets[0] <= 13 && R.worthTrial) {
    s = rig(steady); s.bills.debt = R.billActsAt;
    const credit = s.credit;
    toTest(s, 0, 'transit'); holdOut(s);
    if (s.credit - credit !== R.payout - R.debtCut) fail('Debt at the mark did not cut the payout');
  }
  // The key, the win, and the body that stays.
  const last = (key, extra) => {
    const x = rig(['eye', 'furnace', 'plate'], Object.assign({way: E.wayWith(null, {boons: {mask: 'Habitat'}, pieces: key})}, extra || {}));
    x.step = STEPS - 1;
    for (const p of x.parts) p.bonus = 40;
    go(x, 'leave'); go(x, 'begin');
    return holdOut(x);
  };
  s = last(R.keySize);
  if (!s.over || s.over.kind !== 'win' || !s.over.win) fail('a full key and a passed last test is not a win');
  if (E.legalActions(s).length) fail('a won game goes on');
  s = last(R.keySize - 1);
  if (!s.over || s.over.kind !== 'harvest' || s.over.win) fail('a short key and a passed last test is not being brought round');
  const left = s.bodies[s.bodies.length - 1];
  if (R.passLeavesBody && (!left || left.step !== STEPS - 1 || left.seen.length)) fail('the body that passed with a short key is not on the road at the last step');
  s = E.newRun(3, {});
  s.step = STEPS - 1;
  for (const p of s.parts) p.bonus = 40;
  go(s, 'leave'); go(s, 'begin'); holdOut(s);
  if (s.over.kind !== 'harvest') fail('a body with no boon won');
  // An old body: read with no boon; one piece a boon, once; two boons, two pieces.
  const lying = () => [{id: 'r1-1', run: 1, step: 0, name: 'x.', why: 'y.', read: false, seen: []}];
  s = E.newRun(5, {bodies: lying(), runs: 1, way: E.newWay({ended: 1})});
  if (s.phase !== 'body' || s.way.key.length || s.meet.pieces.length) fail('with no boon an old body is not simply read');
  if (E.legalActions(s).some(a => !['walk', 'show', 'swap', 'bind'].includes(a.type))) fail('an old body offers something to take');
  s = E.newRun(6, {bodies: s.bodies, runs: 2, way: s.way});
  if (s.phase === 'body') fail('a body already read is met again with no boon');
  s = E.newRun(5, {bodies: lying(), runs: 1, way: E.wayWith(null, {boons: {mask: 'Habitat', ghost: 'Exit'}})});
  if (s.phase !== 'body' || s.way.key.length !== 2 || s.meet.pieces.length !== 2 || s.bodies[0].seen.length !== 2) fail('two boons new to a body did not take two pieces');
  const again = E.newRun(6, {bodies: s.bodies, runs: 2, way: s.way});
  if (again.phase === 'body' || again.way.key.length !== 2) fail('a boon took a second piece from the same body');
  s = E.newRun(6, {bodies: s.bodies, runs: 2, way: E.wayWith(s.way, {boons: {glitch: 'Mutual'}})});
  if (s.phase !== 'body' || s.way.key.length !== 3 || s.meet.pieces.length !== 1) fail('a new boon did not take its piece from a body already seen');
  s = E.newRun(5, {bodies: lying(), runs: 1, way: E.wayWith(null, {boons: {mask: 'Habitat', ghost: 'Exit'}, pieces: R.keySize - 1})});
  if (s.way.key.length !== R.keySize) fail('the key took more pieces than it holds, or fewer than it could');
  // One shown part for each boon.
  if (R.onePerBoon) {
    const fam = 'Mandate', kin = Object.keys(D.PARTS).filter(id => D.PARTS[id].family === fam), other = Object.keys(D.PARTS).filter(id => D.PARTS[id].family !== fam);
    const way = () => E.wayWith(null, {boons: {mask: fam}});
    s = rig([kin[0], other[0], other[1], kin[1]], {way: way(), runs: 4});
    s.step = 2;
    if (E.slotsOf(s) < 4) fail('the fifth body cannot show 4 parts at step 3');
    if (acts(s, 'show').length) fail('a second part of a boon’s sign can be brought out beside the first');
    const swaps = acts(s, 'swap', a => a.uid === part(s, kin[1]).uid);
    if (swaps.length !== 1 || swaps[0].target !== part(s, kin[0]).uid) fail('a second part of a boon’s sign can take a place that is not its sign-mate’s');
    if (!E.canTake(s, kin[2]) || !E.canTake(s, other[2])) fail('a part that could be carried or shown cannot be taken');
    s.parts.push(Object.assign(E.clone(s.parts[3]), {id: other[3], uid: 77}));
    if (E.canTake(s, kin[2])) fail('a part of a boon’s sign can be taken with no carried place for it');
    if (!E.canTake(s, other[2])) fail('a part that would come straight out cannot be taken');
    s = rig([kin[0], kin[1], other[0]], {runs: 4});
    if (s.parts.filter(p => p.shown && D.PARTS[p.id].family === fam).length !== 2) fail('a sign with no boon is limited');
    for (let seed = 1; seed <= 200; seed++) {
      const x = E.newRun(seed, {way: way(), runs: 4});
      if (x.parts.filter(p => D.PARTS[p.id].family === fam).length > 1) fail('waking deals two parts of a boon’s sign');
    }
  }
  // The ceiling, by body number.
  if (R.ceilingByBody) R.ceilingByBody.concat(R.ceilingByBody[R.ceilingByBody.length - 1]).forEach((cap, i) => {
    const x = E.newRun(9, {runs: i});
    for (let step = 0; step < STEPS; step++) if (E.slotsAt(x, step) !== Math.min(cap, R.slots[Math.min(Math.floor(step / 2), R.slots.length - 1)])) fail(`body ${i + 1} shows the wrong number of parts at step ${step + 1}`);
  });
  // Waking, the first heap and the Dispensary, over many seeds.
  for (let seed = 1; seed <= 300; seed++) for (const runs of [0, 1, 2, 5]) {
    const x = E.newRun(seed, {runs});
    if (x.parts.length !== R.startParts || x.parts.some(p => !p.shown)) fail('a body does not wake showing its starting parts');
    if (R.heapAtStart && (x.stop.thing.id !== 'heap' || x.stop.thing.parts.length !== D.STOPS.heap.offers)) fail('the first stop of a run is not a heap of two');
    const ids = x.parts.map(p => p.id).concat(x.stop.thing.parts ? x.stop.thing.parts.map(it => it.id) : []);
    if (R.thirdPartsFromBody && runs + 1 < R.thirdPartsFromBody && ids.some(id => D.PARTS[id].late)) fail('a later part turns up in an early body');
  }
  const lateIds = Object.keys(D.PARTS).filter(id => D.PARTS[id].late);
  if (R.thirdPartsFromBody && R.signSwap && (lateIds.length !== 6 || new Set(lateIds.map(id => D.PARTS[id].family)).size !== 6)) fail('the later parts are not one a sign');
  for (const f of FAMS) if (Object.keys(D.PARTS).filter(id => D.PARTS[id].family === f).length !== 3) fail(`${f} does not have three parts`);
  if (!R.extraDoses && E.standardDoses().sort().join() !== 'insulation,recovery,redline') fail('the standard doses are not Recovery, Insulation and Redline');
  if (D.STOPS.parts) fail('the Parts counter is still a stop');
});
