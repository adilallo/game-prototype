'use strict';
const test = require('node:test');
const fall = require('./fall-fixture.js');
const assert = require('node:assert/strict');
const E = require('../game/engine.js');
const D = require('../game/data.js');
const K = require('../game/knowledge.js');
const blank = () => ({seen:{}, runs:0, fresh:0});
const keys = (s,k) => [...K.build(s,k).values()].flat().map(item => item.key);
const move = (s,type,id) => E.apply(s, E.legalActions(s).find(a => a.type === type && a.id === id));

test('the board can resume a save without revealing the second draw, future stops or the final test', () => {
  const s = E.newRun(7), k = blank();
  const snapshot = structuredClone(s);
  const facts = keys(s,k);
  assert.ok(facts.includes('big:'+s.schedule[0]));
  assert.ok(facts.includes('stop:heap'));
  for (const key of ['big:'+s.schedule[1], 'big:harvest', 'stop:clinic', 'body', 'signal', 'boons', 'bill:load'])
    assert.ok(!facts.includes(key));
  assert.ok(facts.includes('unknown'));
  K.remember(k,s);
  const once = structuredClone(k);
  K.remember(k,s);
  assert.deepEqual(k,once);
  assert.deepEqual(s,snapshot);
});

test('deferring a question never exposes its text or choices, and reading unlocks only the evidence so far', () => {
  const s = E.newRun(7,{layout:24}), k = blank();
  s.step = 1;
  fall(s);
  const c = s.way.channel;
  assert.ok(!c.pending.read);
  K.remember(k,s);
  assert.ok(K.build(s,k).has('fallen'));
  assert.ok(!K.build(s,k).has('unknown'));
  assert.ok(!K.build(s,k).has('signal'));
  assert.ok(!K.build(s,k).has('tags'));
  assert.equal(c.pending.read,false);
  move(s,'read','');
  K.remember(k,s);
  assert.ok(k.recent.includes('signal'));
  assert.ok(!keys(s,k).includes('reply'));
  move(s,'reply',2);
  const before = structuredClone(s);
  const facts = K.build(s,k).get('signal');
  assert.match(facts.find(item => item.key === 'reply').text,/Glitch/);
  assert.doesNotMatch(JSON.stringify(facts),/Ghost|Mask|Occult/);
  assert.deepEqual(s,before);
  const next = E.newRun(7,{way:s.way,bodies:s.bodies,runs:1});
  assert.deepEqual(K.build(next,k).get('signal'),facts);
});

test('prior discoveries persist across bodies and each new bill or boon appears once', () => {
  const s = E.newRun(7), k = blank();
  k.seen = {'big:harvest':true,'stop:clinic':true,'change:certified':true,body:true,ask:true,level:true};
  s.seen.push('bill:offload');
  s.way.channel.talk.held = [1];
  K.remember(k,s);
  const nodes = K.build(s,k);
  assert.ok(nodes.has('tags') && nodes.has('harvest') && nodes.has('bills'));
  assert.equal(nodes.get('boons')[1].text,D.BOONS.ghost.text);
  assert.ok(!keys(s,k).includes('ask') && !keys(s,k).includes('level'));
  k.recent = [];
  s.way.channel.talk.held.push(2);
  K.remember(k,s);
  assert.deepEqual(k.recent,['gift2']);
  const next = E.newRun(7,{way:s.way,runs:1});
  const clues = keys(next,JSON.parse(JSON.stringify(k)));
  for (const id of ['stop:clinic','change:certified','bill:offload','body','big:harvest','gift1','gift2'])
    assert.equal(clues.filter(key => key === id).length,1);
});

test('each discovery branches from its own pin inside the map, including unanswered questions', () => {
  const s = E.newRun(7), k = blank();
  k.seen = {'big:harvest':true,'stop:clinic':true,'bill:debt':true};
  const snapshot = structuredClone(s);
  const markup = K.html(s,k,String,() => '');
  const board = markup.split('<div class="canvas">')[1].split('<div class="map-foot">')[0];
  const groups = [...board.matchAll(/<div class="branch" id="clue-(\w+)"([^]*?)(?=<div class="branch"|$)/g)];
  const expected = K.build(s,k);
  assert.equal(groups.length, expected.size);
  for (const [,id,branch] of groups) {
    assert.ok(board.includes('aria-controls="clue-'+id+'" aria-expanded="false"'));
    const facts = expected.get(id);
    const questions = facts.filter(item => item.question);
    assert.equal((branch.match(/class="scrap/g) || []).length, facts.length + questions.length);
    assert.equal((branch.match(/class="scrap question/g) || []).length, questions.length);
    for (const item of facts) assert.ok(branch.includes(item.text));
  }
  assert.doesNotMatch(markup,/fact-row|data-fact|class="readout"/);
  assert.deepEqual(s,snapshot);
});

test('reading one pin leaves the other discoveries marked across reloads', () => {
  const s = E.newRun(7), k = blank();
  K.remember(k,s);
  assert.ok(k.recent.includes('stop:heap'));
  const next = 'big:' + s.schedule[0];
  assert.ok(k.recent.includes(next));
  K.readClues(k,['stop:heap']);
  const saved = JSON.parse(JSON.stringify(k));
  K.remember(saved,s);
  assert.ok(!saved.recent.includes('stop:heap'));
  assert.ok(saved.recent.includes(next));
  const html = K.html(s,saved,String,() => '');
  assert.match(html,/class="pin pin-stops"/);
  assert.match(html,/class="pin pin-tests discovered"/);
  K.readClues(saved,[next]);
  assert.equal(saved.fresh,0);
  assert.deepEqual(saved.recent,[]);
});

test('the map records a departure without predicting contact or early access to new parts', () => {
  const k = blank(), s = E.newRun(7,{runs:1});
  s.step = 1;
  E.giveUp(s);
  K.remember(k,s);
  const map = K.build(s,k);
  assert.match(map.get('fallen')[0].text,/You left the last body at step 2/);
  assert.doesNotMatch(map.get('road').find(f=>f.key === 'loss').text,/question/);
  assert.ok(!map.has('signal'));
  assert.ok(!keys(s,k).includes('laterParts'));
  assert.ok(!keys(s,k).includes('billsAtEnd'));

  const third = E.newRun(7,{runs:2,way:s.way,bodies:s.bodies});
  K.remember(k,third);
  assert.ok(!k.recent.includes('laterParts'));
  const next = E.newRun(7,{runs:7,way:third.way,bodies:s.bodies});
  K.remember(k,next);
  assert.ok(k.recent.includes('laterParts'));
  const parts = K.build(next,k).get('parts');
  const update=parts.find(f=>f.key === 'laterParts').text;
  assert.match(update,/Reciprocal Relay, Severance Clutch/);
  assert.doesNotMatch(update,/Vault|Transit Joint/);
  K.readClues(k,['laterParts']);
  K.remember(k,next);
  assert.ok(!k.recent.includes('laterParts'));
  const pause=E.newRun(7,{runs:8,way:next.way,families:['Inheritance']});
  K.remember(k,pause);
  assert.ok(!k.recent.includes('laterParts'));
  const later=E.newRun(7,{runs:9,way:pause.way,families:['Inheritance']});
  K.remember(k,later);
  assert.ok(k.recent.includes('laterParts'));
  assert.match(K.build(later,k).get('parts').find(f=>f.key==='laterParts').text,/Pharmacopeia Vault/);
  assert.equal(E.slotsOf(next),3);
  k.seen['big:harvest'] = true;
  assert.ok(keys(next,k).includes('billsAtEnd'));
});

test('the road, map and channel have art for every part, service, big test and track', () => {
  const ids = [...Object.keys(D.PARTS), ...Object.keys(D.STOPS).map(id=>'stop:'+id),
    ...Object.keys(D.TESTS), ...E.TRACK_IDS, 'you', 'system', 'signal', 'reply', 'link'];
  const icons = ids.map(id => K.ink(id));
  for (const [i,svg] of icons.entries()) {
    assert.doesNotMatch(svg,/undefined/,ids[i]);
    assert.match(svg,/<(path|circle) /,ids[i]);
  }
  assert.equal(new Set(icons).size,ids.length);
});

test('discovery cuts batch new facts and respect earlier unread or deferred pins', () => {
  const k = blank(), s = E.newRun(7);
  K.remember(k,s); // resume a deal with earlier unread dots
  assert.deepEqual(K.arrivals(s,k),[]);
  s.seen.push('stop:clinic','bill:debt');
  K.remember(k,s,true);
  const saved = structuredClone(k);
  K.remember(k,s,true);
  assert.deepEqual(k,saved);
  const notes = K.arrivals(s,k);
  assert.deepEqual(notes.map(n=>n.key),['stop:clinic','bill:debt']);
  assert.equal(notes[0].text,D.STOPS.clinic.text);
  K.dismiss(k,['stop:clinic']);
  K.readClues(k,['bill:debt']);
  assert.deepEqual(K.arrivals(s,k),[]);
  assert.ok(k.recent.includes('stop:heap') && k.recent.includes('stop:clinic'));
  assert.ok(!k.recent.includes('bill:debt'));
  const next = E.newRun(7,{runs:1,way:s.way});
  K.remember(k,next,true);
  assert.deepEqual(K.arrivals(next,k),[]);
  assert.equal(k.fresh,k.recent.length);
});

test('a discovery on a fall cannot expose a question until it has been read', () => {
  const k = blank(), s = E.newRun(7,{layout:24});
  K.remember(k,s);
  fall(s);
  K.remember(k,s,true);
  const notes = K.arrivals(s,k);
  assert.ok(notes.some(n => n.key === 'fallen'));
  assert.ok(!notes.some(n => n.key === 'signal'));
  assert.equal(s.way.channel.pending.read,false);
  K.readClues(k,k.arrivals);
  move(s,'read','');
  move(s,'reply',2);
  const snapshot = structuredClone(s);
  K.remember(k,s,true);
  assert.ok(k.recent.includes('signal') && k.recent.includes('reply'));
  assert.deepEqual(K.arrivals(s,k),[]);
  assert.deepEqual(s,snapshot);
});

test('a preview waits for its big test and a settled result cannot cut back twice', () => {
  const k = blank(), s = E.newRun(7,{runs:1});
  const preview = 'big:' + s.schedule[0];
  K.remember(k,s,true);
  K.readClues(k,['stop:heap']);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k),[]);
  // The first payout is already familiar on this body.
  k.seen.pay = true;
  s.test = {variant:null,result:{pass:true,quote:15}};
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k),[]);
  assert.ok(k.arrivals.includes(preview));
  s.seen.push('bill:debt');
  K.remember(k,s,true);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k),[]);
  s.step = 1;
  s.test.variant = s.schedule[0];
  s.way.channel.unlocked = 4;
  K.remember(k,s,true);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k).map(c => c.key),[preview,'bill:debt','places']);
  assert.ok(!keys(s,k).includes('fifth'));
  K.dismiss(k,k.recap.keys);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k),[]);
  s.step = 3;
  s.way.channel.unlocked = 5;
  K.remember(k,s,true);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k).map(c => c.key),['fifth']);
});

test('a fatal bill ends a test for the recap, leaving voluntarily does not', () => {
  const k = blank(), s = E.newRun(7);
  K.remember(k,s);
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  const left = E.giveUp(s);
  K.remember(k,left,true);
  K.settle(k,left);
  assert.equal(k.recap,undefined);
  const next = E.newRun(7);
  fall(next);
  K.remember(k,next,true);
  K.settle(k,next);
  assert.deepEqual(K.recap(next,k).map(c => c.key),['bill:load']);
  assert.ok(!K.recap(next,k).some(c => c.key === 'signal'));
});

test('reading a basic rule before the recap leaves only the other two, with no backlog', () => {
  const s = E.newRun(7), k = blank();
  s.intro = 'play';
  K.remember(k,s,true);
  E.apply(s,{type:'leave'});
  E.apply(s,{type:'begin'});
  K.remember(k,s,true);
  K.readClues(k,['market']);
  s.test.turn = s.test.turns;
  for (const p of s.parts) p.bonus = 50;
  E.apply(s,{type:'hold'});
  E.apply(s,{type:'end-turn'});
  delete s.intro;
  K.remember(k,s,true);
  K.settle(k,s);
  assert.deepEqual(K.recap(s,k).map(c=>c.key),['tests','checks']);
  assert.ok(!keys(s,k).includes('finish'));
  K.readClues(k,k.recap.keys);
  assert.ok(k.recent.includes('stop:heap') && k.recent.includes('pay'));
  E.apply(s,{type:'continue'});
  K.remember(k,s,true);
  assert.ok(k.arrivals.includes('big:'+s.schedule[0]));
  assert.ok(!k.arrivals.includes('stop:heap') && !k.arrivals.includes('pay'));
});
