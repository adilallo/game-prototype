// Fixed bodies and single decisions, using only the synthetic test deals.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const D = require('../game/data.js');

function go(s, type, fields = {}) {
  const action = E.legalActions(s).find(a => a.type === type && Object.keys(fields).every(k => a[k] === fields[k]));
  assert.ok(action, type);
  E.apply(s, action);
}
function setup(boons = {}, step = 1) {
  const s = E.newRun(7, {runs: 4});
  s.step = step;
  s.way = E.wayWith(s.way, {boons});
  s.parts = ['eye', 'governor', 'furnace'].map((id, i) => ({
    ...s.parts[i], id, uid: i+1, max: D.PARTS[id].cond, cond: D.PARTS[id].cond,
    boon: s.way.boons[D.PARTS[id].family] || null
  }));
  go(s, 'leave');
  return s;
}
const {eye, governor, furnace} = D.PARTS;
test('a fatal bill refreshes the final risk, headline and working words', () => {
  const s = setup();
  s.bills.debt = 3;
  go(s, 'begin');
  s.parts[2].cond = 0;
  assert.equal(s.name.standing, 'No risk on file.');
  go(s, 'work', {uid: 1});
  const [b] = s.bodies;
  assert.equal(b.run, 5);
  assert.equal(b.step, 1);
  assert.equal(b.why, 'Debt reached its limit.');
  assert.equal(b.tag.standing, 'Debt risk: elevated.');
  assert.equal(b.tag.title, E.nameOf(s.name.head, s.name.lead));
  assert.deepEqual(b.tag.words, [[eye.word], [governor.word]]);
  assert.equal(b.name, E.nameText(s));
  assert.deepEqual(b.tag, E.nameTag(s));
  assert.equal(b.read, false);
});

test('gaps, repeats and joined words survive independently of the next body', () => {
  const s = setup({ghost:'Yield', glitch:'Mandate', occult:'Habitat'});
  go(s, 'bind', {uid: 3, target: 2});
  E.giveUp(s);
  const b = s.bodies[0];
  const twice = governor.word + ' ' + governor.word;
  assert.deepEqual(b.tag.words, [[null], [twice, furnace.word]]);
  assert.ok(!JSON.stringify(b).includes(eye.word));
  assert.ok(b.name.includes(twice + furnace.word));
  const next = E.newRun(6, {runs: 5, bodies: s.bodies, way: E.wayWith(null, {boons:{mask:'Yield'}})});
  next.phase = 'result';
  const resume = E.resume(E.clone(next));
  go(resume, 'continue');
  const rng = resume.rng;
  const reopened = E.resume(E.clone(resume));
  assert.deepEqual(E.bodyHere(reopened), {...b, read:true});
  assert.equal(reopened.rng, rng);
  go(reopened, 'walk');
  assert.deepEqual(E.resume(E.clone(reopened)).bodies[0], {...b, read:true});
  const later = E.newRun(7, {bodies: reopened.bodies});
  later.phase = 'result';
  go(later, 'continue');
  assert.equal(later.phase, 'stop');
});

test('a broken partner can score without leaving a word', () => {
  const s = setup({occult:'Habitat'});
  go(s, 'bind', {uid: 3, target: 2});
  s.parts[1].cond = 0;
  assert.ok(E.counts(s, s.parts[1]));
  E.giveUp(s);
  assert.deepEqual(s.bodies[0].tag.words, [[eye.word], [furnace.word]]);
});

test('the displayed persona alone survives, unless its part leaves view', () => {
  const s = setup({mask:'Yield'});
  const persona = s.name.own.join(' ');
  const copy = E.clone(s);
  const rng = s.rng;
  E.giveUp(s);
  assert.equal(s.rng, rng);
  assert.deepEqual(s.bodies[0].tag, {title:persona, words:[], standing:s.name.standing});
  go(copy, 'begin');
  copy.parts[0].shown = false;
  assert.ok(copy.name.own);
  E.giveUp(copy);
  assert.notEqual(copy.bodies[0].tag.title, persona);
  assert.deepEqual(copy.bodies[0].tag.words, [[governor.word], [furnace.word]]);
});

test('final collection removes the persona and the lost part before a failed Harvest', () => {
  const s = setup({mask:'Yield'}, 5);
  go(s, 'begin');
  Object.assign(s.test, {turn:4, aim:1, face:0});
  go(s, 'hold');
  go(s, 'end-turn');
  assert.equal(s.over.kind, 'fall');
  assert.equal(s.parts.length, 2);
  assert.deepEqual(s.bodies[0].tag.words, [[governor.word], [furnace.word]]);
  assert.deepEqual(s.way.mail, ['fall']);
  assert.equal(s.bodies[0].why, 'The System takes this body.');
});

test('early stops leave nothing and the thirteenth fall retires only the oldest record', () => {
  const early = E.giveUp(E.newRun(7));
  assert.equal(early.bodies.length, 0);
  const s = setup();
  s.bodies = Array.from({length:12}, (_, i) => ({id:String(i), name:'Old tag', step:0}));
  const old = E.clone(s.bodies);
  E.giveUp(s);
  assert.equal(s.bodies.length, 12);
  assert.deepEqual(s.bodies.slice(0, -1), old.slice(1));
});

test('only legacy mail reports a passed test followed by collection', () => {
  const s = E.newRun(7, {way:E.newWay({ended:1, mail:['harvest']})});
  go(s, 'leave');
  assert.equal(s.turning, null);
  assert.equal(s.way.inbox[0].text, D.TALK.news.harvest);
});
