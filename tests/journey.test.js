// Use an isolated script realm, the same synthetic fixtures as the page tests,
// and fake storage. The renderer never receives the game state itself.
'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const vm = require('node:vm');
const path = require('node:path');

function presentation(journey, store = new Map()) {
  const app = {addEventListener() {}};
  const realm = vm.createContext({
    URLSearchParams,
    location: {search: ''},
    document: {getElementById: () => app, body: {insertAdjacentHTML() {}}},
    localStorage: {
      getItem: (k) => store.get(k) ?? null,
      setItem: (k, v) => store.set(k, v),
      removeItem: (k) => store.delete(k)
    }
  });
  realm.window = realm;
  const run = (name) =>
    vm.runInContext(fs.readFileSync(path.join(__dirname, '../game', name + '.js'), 'utf8'), realm, {
      filename: name
    });
  if (journey) realm.PLEB_JOURNEY = true;
  run('data');
  run('lines');
  if (journey) {
    run('journey/voices');
    run('journey/conversation');
  }
  run('dialogue');
  if (journey === 'atlas') {
    run('journey/atlas-lines');
    run('journey/connected');
  }
  for (const name of ['channel', 'engine', 'testlog', 'icons']) run(name);
  if (journey) run('journey/glyphs');
  run('knowledge');
  if (journey) {
    run('journey/journal');
    run('journey/challenges');
    run('journey/assistant');
    run('journey/path');
    run('journey/families');
    run('journey/reflections');
    run('journey/notebook');
    run('journey/road-talk');
    run('journey/encounters');
  }
  const game = realm.PLEB_ENGINE;
  const log = realm.PLEB_LOG;
  const data = realm.PLEB_DATA;
  const render = (state) => {
    store.set(log.SAVE, JSON.stringify(state));
    let view;
    realm.PLEB_VIEW = {
      show: (_, v) => {
        view = v;
      }
    };
    run('ui');
    return view;
  };
  return {realm, game, log, data, render, run};
}

test('guided practice uses legal moves, pays the shown costs and always reaches a big test', () => {
  const store = new Map();
  const {realm, game, run, log} = presentation(true, store);
  run('journey/guide');
  const opening = game.newRun(7, {layout: 24});
  opening.intro = 'parts';
  const saved = JSON.stringify(opening);
  store.set(log.SAVE, saved);
  const demo = realm.PLEB_GUIDE.lesson();
  const s = demo.sample;
  assert.ok(s.practice);
  const next = (step, key) => {
    assert.equal(demo.step, step);
    assert.equal(demo.move?.key, key);
    const text = demo.prompt();
    assert.match(text, /Skip guidance/);
    assert.doesNotMatch(text, /undefined|NaN|lesson-label|System assistant · Practice/);
    if (demo.move?.cost && !['repay', 'look'].includes(step)) assert.ok(text.includes(demo.move.cost));
    if (step === 'bill') {
      assert.doesNotMatch(text, /Lender|Assistant|Dispensary|<small>|pay off|clear /);
      assert.match(text, /warning">2.*missed">4.*run ends/);
    }
    assert.equal(demo.advance(demo.move), true);
    return text;
  };
  assert.equal(demo.advance({key: 'leave'}), false);
  next('heap', 'get:0');
  assert.equal(game.quote(s), 11);
  assert.equal(demo.advance({...demo.move, target: 1}), false);
  assert.match(demo.prompt(true), /Testament Gland/);
  assert.match(next('carry', 'swap:4'), /Carried parts add no value/);
  assert.equal(game.quote(s), 12);
  assert.equal(s.parts[2].shown, false);
  next('swap', 'leave');
  next('goal', 'begin');
  const tokens = next('roll');
  assert.match(tokens, /guide-coin gain">\+2.*roll.*value/s);
  assert.match(tokens, /check-stone">−1.*check.*Condition/s);
  next('check');
  assert.equal(demo.advance({key: 'hold'}), false);
  next('choose', 'work:1');
  assert.equal(s.bills.debt, 1);
  assert.match(next('gain'), /12 → 17/);
  assert.match(next('bill'), /Debt · 0 → 1.*payout/s);
  next('end', 'end');
  assert.equal(s.parts[1].cond, 1);
  next('hold', 'hold');
  next('end', 'end');
  assert.equal(game.quote(s), 16);
  assert.equal(s.bills.debt, 1);
  next('choose', 'act:4');
  assert.match(next('gain'), /16 → 19/);
  assert.match(next('bill'), /Offload · 0 → 1.*roll or check/s);
  next('end', 'end');
  assert.equal(s.parts[1].cond, 0);
  assert.equal(s.test.result.pass, true);
  assert.equal(s.test.result.quote, 15);
  assert.match(next('done'), /−4 value/);
  assert.match(next('credit', 'continue'), /Credit · 3 → 6/);
  assert.equal(s.stop.thing.id, 'lender');
  assert.equal(s.credit, 6);
  assert.equal(demo.move.cost, '3 Credit');
  assert.equal(demo.advance({key: 'look'}), false);
  assert.match(next('repay', 'repay:debt'), /Borrow Credit or repay Debt/);
  assert.equal(s.credit, 3);
  assert.equal(s.bills.debt, 0);
  assert.equal(s.bills.offload, 1);
  assert.equal(demo.move.cost, '1 Credit');
  assert.match(next('look', 'look'), /Debt · 1 → 0/);
  assert.equal(s.credit, 2);
  assert.equal(s.stop.looks, 1);
  assert.equal(s.stop.thing.id, 'dispensary');
  assert.doesNotMatch(next('shop', 'buy:0'), /Load|clear/);
  assert.equal(s.doses[0], 'insulation');
  assert.equal(s.bills.load, 0);
  assert.match(next('paid', 'leave'), /Credit · 2 → 0/);
  assert.equal(s.test.variant, 'stress');
  next('stress', 'begin');
  next('check');
  assert.equal(s.test.strength, 2);
  next('dose', 'dose:0');
  assert.equal(s.credit, 0);
  assert.match(next('bill'), /Load · 0 → 1.*◆/s);
  next('hold', 'hold');
  next('end', 'end');
  assert.ok(s.fx.some(e => e.kind === 'check' && e.stopped));
  assert.equal(s.parts[0].cond, 1);
  assert.equal(demo.step, 'finish');
  assert.match(demo.prompt(), /encounter assistant practice-close/);
  assert.match(demo.prompt(), /Insulation stopped the check.*Start my run/s);
  assert.doesNotMatch(demo.prompt(), /real body|real game/);
  assert.equal(demo.advance(), false);
  assert.deepEqual([...store], [[log.SAVE, saved]]);
});

test('first-run guidance covers only the current stop or one changed meter and remembers dismissals', () => {
  const {game, data, realm, run} = presentation(true);
  run('journey/guide');
  const {cue} = realm.PLEB_GUIDE;
  const s = game.newRun(7, {layout: 24});
  assert.equal(cue(s), '');
  s.guidance = [];
  for (const id of Object.keys(data.STOPS)) {
    s.stop.thing = {kind: 'supply', id};
    const tip = cue(s);
    assert.ok(tip.includes('data-topic="' + id + '"'));
    assert.doesNotMatch(tip, /undefined/);
    assert.match(tip, /Skip guidance/);
    s.guidance.push(id);
    assert.equal(cue(game.resume(game.clone(s))), '');
  }
  s.credit++;
  for (const id of Object.keys(game.BILL_NAMES)) {
    s.bills[id] = 1;
    const tip = cue(s);
    assert.ok(tip.includes('data-topic="' + id + '"'));
    assert.equal(tip.match(/data-topic/g).length, 1);
    s.guidance.push(id);
  }
  assert.match(cue(s), /data-topic="credit"/);
  s.phase = 'result';
  assert.equal(cue(s), '');
  s.phase = 'stop';
  delete s.guidance;
  assert.equal(cue(s), '');
});

test('a carried part is introduced when it can be swapped in before a test', () => {
  const {game, realm, run} = presentation(true);
  run('journey/guide');
  const {cue} = realm.PLEB_GUIDE;
  const s = game.newRun(7, {layout: 24});
  s.guidance = ['heap'];
  assert.equal(cue(s), '');
  game.apply(s, game.legalActions(s).find(a => a.key === 'get:0'));
  assert.match(cue(s), /Compliance Cortex.*Swap in/);
  game.apply(s, {type: 'leave'});
  assert.match(cue(s), /data-topic="carry"/);
  s.guidance.push('carry');
  assert.equal(cue(s), '');
  game.apply(s, {type: 'begin'});
  s.guidance = [];
  assert.equal(cue(s), '');
});

test('the journey shares rules and IDs but keeps other saves and evidence intact', () => {
  const store = new Map();
  const baseline = presentation(false, store),
    journey = presentation(true, store);
  store.set(baseline.log.SAVE, 'untouched');
  store.set(baseline.log.KEY, 'untouched');
  assert.equal(baseline.log.PREFIX, 'plebtown-pt050-');
  assert.equal(journey.log.PREFIX, 'journey-pt050-');
  const bodies = [baseline, journey].map(({game}) => {
    const s = game.newRun(7, {layout: 24});
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    return s;
  });
  assert.equal(JSON.stringify(bodies[0]), JSON.stringify(bodies[1]));
  const state = bodies[1];
  const view = journey.render(state);
  assert.equal(view.score, journey.game.quote(state));
  assert.equal(view.parts.length, 3);
  view.parts[0].value = -123;
  assert.equal(store.get(baseline.log.SAVE), 'untouched');
  assert.equal(store.get(baseline.log.KEY), 'untouched');
  assert.ok(!store.get(journey.log.SAVE).includes('-123'));
  assert.ok(
    [...store.keys()].every(
      (k) => [baseline.log.KEY, baseline.log.SAVE].includes(k) || k.startsWith(journey.log.PREFIX)
    )
  );
});

test('the scene receives no hidden market, aim, schedule, saved record or pending prompt', () => {
  const {game, render} = presentation(true);
  const s = game.newRun(7, {layout: 24});
  s.bills.offload = 2;
  game.apply(s, {type: 'leave'});
  game.apply(s, {type: 'begin'});
  assert.equal(game.sees(s), false);
  const view = render(s);
  assert.deepEqual(Object.keys(view).sort(), [
    'ending',
    'intro',
    'parts',
    'pass',
    'phase',
    'run',
    'score',
    'step',
    'stop',
    'target',
    'test',
    'turn',
    'turns'
  ]);
  for (const part of view.parts)
    assert.deepEqual(Object.keys(part).sort(), ['boon', 'condition', 'id', 'max', 'uid', 'value']);
  assert.equal(view.test, null);
  assert.equal(view.turn, 1);
});

test('the new art and draft lines cover every part, test, stop and track ending', () => {
  const {data, realm} = presentation(true);
  const ids = [
    ...Object.keys(data.PARTS),
    ...Object.keys(data.TESTS),
    ...Object.keys(data.STOPS).map((k) => 'stop:' + k)
  ];
  for (const id of ids) assert.match(realm.PLEB_ICON(id), /#(quartz|electrum|blood)/, id);
  assert.equal(new Set(Object.keys(data.PARTS).map((id) => realm.PLEB_ICON(id))).size, 18);
  for (const track of Object.keys(data.TRACKS)) {
    for (const node of [
      'via',
      'Start',
      'A',
      'B',
      'A1',
      'B1',
      'A2',
      'B2',
      'callback.A1',
      'callback.A2',
      'callback.B1',
      'callback.B2'
    ]) {
      const name = track + '.' + node;
      const line = realm.PLEB_LINE(name);
      assert.equal(line.id, name);
      if (!node.startsWith('callback.')) {
        const response = realm.PLEB_LINE(track + '.response.' + node).text;
        assert.ok(response.length > 10 && !response.includes('undefined'), name);
      }
      assert.ok(line.text.length > 10 && !line.text.includes(' · '), name);
    }
  }
});

test('each part and dose has a distinct, normalized 3D assembly with independent mounts', async () => {
  const {data} = presentation(true);
  const {organ} = await import('../game/journey/organs.js');
  const {Box3, Vector3} = await import('../game/journey/vendor/three.module.min.js');
  const shapes = new Set();
  for (const id of [...Object.keys(data.PARTS), ...Object.keys(data.DOSES)]) {
    const a = organ(id),
      b = organ(id);
    a.rotation.y = 1;
    assert.equal(b.rotation.y, 0);
    const bounds = new Box3().setFromObject(b);
    const size = bounds.getSize(new Vector3()).toArray();
    assert.ok(
      size.every((x) => x > 0 && Number.isFinite(x)),
      id
    );
    assert.ok(Math.abs(Math.max(...size) - 2) < 0.001, id);
    assert.ok(bounds.getCenter(new Vector3()).length() < 0.001, id);
    const meshes = (object) => {
      const result = [];
      object.traverse((child) => {
        if (child.isMesh) result.push(child);
      });
      return result;
    };
    const left = meshes(a),
      right = meshes(b);
    assert.ok(left.length > 1, id);
    right.forEach((mesh, i) => {
      assert.notEqual(mesh, left[i]);
      assert.equal(mesh.geometry, left[i].geometry);
    });
    const shape = JSON.stringify(right.map((m) => [m.geometry.type, m.matrixWorld.elements]));
    assert.equal(shapes.has(shape), false, id);
    shapes.add(shape);
  }
});

test('a drag starting on a satellite steers without choosing a target and a tap selects on release', async () => {
  const {flight} = await import('../game/journey/flight.js');
  const input = Object.assign(new EventTarget(), {innerWidth: 1000, innerHeight: 800});
  const canvas = Object.assign(new EventTarget(), {ownerDocument: {defaultView: input}, setPointerCapture() {}});
  const taps = [],
    moves = [];
  const ui = {
    active: () => true,
    point: (i, commit) => {
      if (commit) taps.push(i);
    },
    steer: (x, z) => moves.push([x, z])
  };
  const pilot = flight(canvas, ui, () => {}, {locate: () => 2});
  const pointer = (type, clientX = 500) =>
    canvas.dispatchEvent(
      Object.assign(new Event(type), {
        pointerId: 1,
        pointerType: 'touch',
        button: 0,
        clientX,
        clientY: 368
      })
    );
  pointer('pointerdown');
  pointer('pointermove', 998);
  pointer('pointerup', 998);
  assert.deepEqual(taps, []);
  assert.equal(moves.length, 1);
  assert.equal(pilot.tick(0).x, 1);
  input.dispatchEvent(new Event('journey'));
  assert.equal(pilot.tick(0).x, 0);
  pointer('pointerdown');
  pointer('pointermove', 502);
  assert.deepEqual(taps, []);
  pointer('pointerup', 502);
  assert.deepEqual(taps, [2]);
  assert.equal(moves.length, 1);
  pointer('pointerdown');
  input.dispatchEvent(new Event('blur'));
  pointer('pointerup');
  assert.deepEqual(taps, [2]);
});

test('both crossings meet their destination without changing a deal or revealing the next stop', async () => {
  const {crossing, position, length} = await import('../game/journey/route.js');
  for (let leg = 0; leg < 11; leg++) {
    const step = Math.floor(leg / 2);
    const phase = leg % 2 ? 'result' : 'stop';
    const start = Object.freeze({step, phase, run: 1, parts: []});
    const next = leg % 2 ? {step: step + 1, phase: 'stop'} : {step, phase: 'setup'};
    const inbound = phase === 'result';
    const route = crossing(inbound ? {...start, ...next} : start, null, inbound);
    assert.equal(route.origin, position(start));
    assert.equal(route.leg, leg);
    assert.equal(route.distance, 0);
    route.sail();
    route.advance(20, 0, 0);
    assert.equal(route.arrived, true);
    assert.equal(route.distance, length);
    assert.equal(route.origin + route.distance, position(next));
    assert.equal(route.moving, false);
    route.advance(20, -1, -1);
    assert.equal(route.distance, 0);
    assert.equal(route.x, -1);
  }
});

test('cruise, pause, reverse and resume preserve position on the current crossing', async () => {
  const {crossing, length} = await import('../game/journey/route.js');
  const start = {step: 0, phase: 'stop', stop: 'heap', run: 3, parts: [{id: 'eye', uid: 1}]};
  const route = crossing(start);
  route.sail();
  route.advance(2, 0, 0.1);
  const first = route.distance;
  assert.ok(first > 0 && first < length);
  assert.equal(route.moving, true);
  route.halt();
  route.advance(1, 0, 0);
  assert.equal(route.distance, first);
  route.sail();
  route.advance(0.5, -1, 0);
  assert.ok(route.distance < first);
  assert.equal(route.moving, false);
  const saved = route.snapshot();
  const resumed = crossing(start, {...saved, found: 3});
  assert.deepEqual(resumed.snapshot(), saved);
  assert.equal(resumed.moving, false);
  resumed.sail();
  resumed.advance(10, 0, 0);
  assert.equal(resumed.arrived, true);
  assert.equal(crossing({...start, run: 4}, saved).distance, 0);
  assert.equal(crossing(start, saved, true).distance, 0);
});

test('practice travels to the next stage, stays put during a swap and never moves a real run', async () => {
  const {position, practicePassage} = await import('../game/journey/route.js');
  const heap = {intro: 'lesson', phase: 'stop', stop: 'heap', step: 0};
  const test = {...heap, stop: null, phase: 'setup'};
  const result = {...test, phase: 'result'};
  const lender = {...heap, stop: 'lender', step: 1};
  const dispensary = {...lender, stop: 'dispensary'};
  for (const [from, to] of [
    [{intro: 'parts'}, heap],
    [heap, test],
    [result, lender],
    [dispensary, {...test, step: 1}]
  ]) {
    const trip = practicePassage(from, to, position(from));
    assert.equal(trip.inbound, to.phase === 'stop');
    assert.equal(trip.advance(0), false);
    assert.equal(trip.distance, 0);
    assert.equal(trip.advance(500), false);
    assert.ok(trip.distance > 0 && trip.distance < trip.span);
    assert.equal(trip.advance(3000), true);
    assert.equal(trip.origin + trip.distance, position(to));
  }
  const replacement = practicePassage(lender, dispensary, position(lender));
  replacement.advance(100);
  assert.ok(replacement.rise > 0);
  replacement.advance(1000);
  assert.equal(replacement.rise, 0);
  assert.equal(replacement.distance, 0);
  assert.equal(practicePassage(heap, heap, 0), null);
  assert.equal(practicePassage(result, {...lender, intro: 'play'}, 0), null);
});

test('first approach and walk from a remnant resume without taking another step', async () => {
  const {crossing, position} = await import('../game/journey/route.js');
  for (const step of [0, 3]) {
    const stop = {step, phase: 'stop', stop: 'heap', run: 1, parts: []};
    const route = crossing(stop, null, true, step !== 0);
    assert.equal(route.origin, position(step ? {step, phase: 'body'} : {intro: 'parts'}));
    route.advance(1, 1, 0.1);
    const save = route.snapshot();
    const again = crossing(stop, save, true);
    assert.deepEqual(again.snapshot(), save);
    again.sail();
    again.advance(20, 0, 0);
    assert.equal(again.origin + again.distance, position(stop));
    assert.equal(crossing(stop, save).distance, 0);
  }
});

test('a fallen shell keeps the location and inscription of its own test on return', async () => {
  const {game,realm,render} = presentation(true);
  const journal = realm.PLEB_JOURNAL;
  const {position,restingPlace} = await import('../game/journey/route.js');
  const s = game.newRun(7,{layout:24});
  s.doses = ['insulation'];
  game.apply(s,{type:'leave'});
  game.apply(s,{type:'begin'});
  s.bills.load = game.billLimit(s)-1;
  game.apply(s,game.legalActions(s).find(a => a.type === 'dose'));
  journal.leaveTag(s);
  assert.equal(journal.remains(s,String,String).length,0);
  const next = game.newRun(7,{layout:24,runs:1,bodies:s.bodies,way:s.way});
  const manual = game.clone(next);
  game.apply(manual,{type:'walk'});
  journal.approach(next);
  assert.deepEqual(next,manual);
  const returned = game.resume(game.clone(next));
  const [tag] = render(returned).remains;
  assert.equal(tag.heading,'Body 1');
  assert.equal(tag.location,'Test 1 · Turn 1');
  assert.equal(tag.reason,s.over.why);
  assert.ok(tag.inscription.includes(s.bodies[0].tag.title));
  assert.equal(restingPlace(0,tag),position({step:0,phase:'act',turn:1,turns:3}));
  assert.doesNotMatch(JSON.stringify(tag), /r1-7|seed|pending|layout|schedule/);
  assert.equal(journal.remains({...returned,practice:true},String,String).length,0);
  assert.equal(journal.remains({...returned,step:1},String,String).length,0);
});

test('legacy tags remain optional, safe to display, and readable after walking past', async () => {
  const {game,realm,render} = presentation(true);
  const {restingPlace,position} = await import('../game/journey/route.js');
  const bodies = [
    {step:0,id:'a',name:'<faded>',read:true},
    {step:0,id:'b',run:2,tag:'Last letter',left:true,read:false},
    {step:1,id:'c',name:'Further down',read:false}
  ];
  const s = game.newRun(7,{layout:24,runs:2,bodies});
  realm.PLEB_JOURNAL.approach(s);
  assert.equal(s.phase,'body');
  const tags = render(s).remains;
  assert.equal(tags.length,2);
  assert.equal(tags[0].inscription,'Last letter');
  assert.equal(tags[0].reason,'You left this body here.');
  assert.equal(tags[1].inscription,'&lt;faded&gt;');
  assert.ok(restingPlace(0,tags[1]) > position(s));
  assert.doesNotMatch(realm.document.getElementById('app').innerHTML,/Its tag reads|Last letter|oldbody/);
  game.apply(s,{type:'walk'});
  const restored = presentation(true).render(game.resume(game.clone(s)));
  assert.equal(JSON.stringify(restored.remains),JSON.stringify(tags));
});

test('a counted departure keeps its crossing position and early retries leave nothing behind', async () => {
  const {game,realm} = presentation(true);
  const {leaveTag} = realm.PLEB_JOURNAL;
  const {restingPlace,stride} = await import('../game/journey/route.js');
  const s = game.newRun(7,{layout:24});
  const retry = game.giveUp(game.clone(s));
  leaveTag(retry,2);
  assert.equal(retry.bodies.length,0);
  s.step = 1;
  game.giveUp(s);
  leaveTag(s,stride+14.5);
  leaveTag(s);
  const saved = game.resume(game.clone(s));
  assert.equal(restingPlace(1,saved.bodies[0].site),stride+14.5);
  assert.equal(restingPlace(1,{phase:'stop'}),stride);
  assert.equal(restingPlace(1,{phase:'result',turn:3,turns:3}),stride+36+7);
});

test('each stop stays on its own site through approach and docking, then clears on departure', async () => {
  const T = await import('../game/journey/vendor/three.module.min.js');
  const {stations, socket} = await import('../game/journey/stations.js');
  const {stride} = await import('../game/journey/route.js');
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1.5, 0.1, 165);
  const show = stations(scene);
  const {data} = presentation(true);
  for (const [stop, place] of Object.entries(data.STOPS)) {
    const view = {step: 1, phase: 'stop', stop, intro: 'play'};
    const model = show(view, camera, {inbound: true});
    assert.ok(model.visible && model.children.length > 0);
    assert.equal(model.position.z, -stride - 9);
    camera.position.z = -stride;
    assert.equal(show(view, camera, null), model);
    model.traverse((mesh) => {
      if (!mesh.isMesh) return;
      mesh.geometry.computeBoundingSphere();
      assert.ok(Number.isFinite(mesh.geometry.boundingSphere.radius) && mesh.geometry.boundingSphere.radius > 0);
    });
    if (place.offers) {
      const mounts = Array.from({length: place.offers}, (_, i) =>
        socket(model, stop, i, place.offers, new T.Vector3())
      );
      assert.equal(new Set(mounts.map((v) => v.x)).size, place.offers);
      assert.ok(mounts.every((v) => v.z > model.position.z && v.z < camera.position.z));
    }
    assert.equal(show(view, camera, {inbound: false}), null);
    assert.equal(model.visible, false);
  }
  assert.equal(scene.children.length, Object.keys(data.STOPS).length);
  assert.equal(show({phase: 'result', stop: 'heap'}, camera, null), null);
});

test('the heart contracts around its sutures without moving the clinic or its control', async () => {
  const T = await import('../game/journey/vendor/three.module.min.js');
  const {stations} = await import('../game/journey/stations.js');
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1.6, 0.1, 165);
  const show = stations(scene);
  const view = Object.freeze({step: 0, phase: 'stop', stop: 'clinic', intro: 'play'});
  const control = {style: {}, classList: {contains: () => false}};
  const site = show(view, camera, null, control, 0.5);
  const heart = site.children.find((node) => node.isGroup);
  const position = site.position.clone(),
    resting = heart.scale.clone(),
    anchor = {...control.style};
  show(view, camera, null, control, 0.5, 1);
  assert.ok(heart.scale.x < resting.x);
  assert.deepEqual(site.position, position);
  assert.deepEqual(control.style, anchor);
  show(view, camera, null, control, 0.5);
  assert.deepEqual(heart.scale, resting);
  assert.equal(scene.children.length, 1);
});

function practiceHUD(prepare, journey = true, runs = 0) {
  const store = new Map();
  const {realm, game, run, log, render} = presentation(journey, store);
  run('journey/guide');
  const app = realm.document.getElementById('app');
  const opening = game.newRun(7, {layout: 24, runs});
  realm.Math = Object.create(Math);
  realm.Math.random = () => 7 / 1e9; // Reuse the synthetic deal on waking.
  prepare(opening, game, realm);
  // This DOM stub exercises actions and saves, not the SVG turn review.
  realm.PLEB_GUIDE.review = () => {};
  let click;
  app.addEventListener = (event, listener, capture) => {
    if (event === 'click' && !capture) click = listener;
  };
  const initial = render(opening);
  const original = [...store];
  const next = {textContent: ''};
  const classList = {remove() {}, add() {}, toggle() {}};
  const gauge = {
    dataset: {q: 12, target: 12, max: 20},
    classList,
    querySelector: (selector) => (selector === '.g-next' ? next : {style: {}})
  };
  Object.assign(app, {
    classList,
    dataset: {},
    querySelectorAll: () => [],
    querySelector: (selector) => (selector === '.gauge' ? gauge : selector === '.status' ? app : null)
  });
  const target = (name, value, extra) => ({
    closest: (selector) => (selector === '[data-' + name + ']' ? {dataset: {[name]: value, ...extra}} : null)
  });
  const press = (value, name = 'key', extra) => click({target: target(name, value, extra)});
  const hud = realm.PLEB_VIEW;
  return {app, hud, opening, log, store, original, initial, next, target, press};
}

function openJellyfish() {
  const {app,press,store,log} = practiceHUD((s,E,realm) => {
    realm.confirm = () => true;
    s.doses = ['insulation'];
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.bills.load=E.billLimit(s)-1;
  },'atlas');
  const story = () => JSON.parse(store.get(log.SAVE)).way.channel.connected;
  assert.doesNotMatch(app.innerHTML,/presence voice/);
  press('dose:0');
  assert.match(app.innerHTML,/Back to the road/);
  press('chat','ui');
  assert.match(app.innerHTML,/presence voice calling/);
  assert.doesNotMatch(app.innerHTML,/id="channel"|data-atlas-line/);
  assert.equal(story().log.length,0);
  press('panel','ui');
  press('close','ui');
  assert.equal(story().log.length,0);
  const reloaded = presentation('atlas',new Map(store));
  reloaded.render(reloaded.game.resume(JSON.parse(store.get(log.SAVE))));
  const restored = reloaded.realm.document.getElementById('app').innerHTML;
  assert.match(restored,/presence voice calling/);
  assert.doesNotMatch(restored,/id="channel"|data-atlas-line/);
  press('voice','ui');
  assert.match(app.innerHTML,/data-atlas-line="opening"/);
  assert.match(app.innerHTML,/data-atlas-choice="worth"/);
  assert.deepEqual(story().path,['record','system.0.0','opening']);
  press('chat','ui');
  assert.doesNotMatch(app.innerHTML,/presence voice calling/);
  press('voice','ui');
  assert.equal(story().log.length,3);
  const pick = id => press(app.innerHTML.match(new RegExp('data-key="([^"]+)" data-atlas-choice="'+id+'"'))[1]);
  return {app,press,story,pick,store,log};
}

test('Back to the road leaves the Atlas opening unread until selected and the live Voice never echoes chosen replies', () => {
  const {app,press,story,pick} = openJellyfish();
  pick('worth');
  assert.match(app.innerHTML,/data-atlas-line="c.price"/);
  assert.doesNotMatch(app.innerHTML,/data-atlas-line="worth"/);
  pick('higher');
  assert.match(app.innerHTML,/data-atlas-line="c.high"/);
  assert.doesNotMatch(app.innerHTML,/data-atlas-line="higher"/);
  pick('mask.eager');
  assert.match(app.innerHTML,/data-atlas-line="mask.act"/);
  pick('mask.all');
  assert.equal(story().due,'audience.result');
  assert.doesNotMatch(app.innerHTML,/id="channel"|presence voice|Continue in another body/);
  press('panel','ui');
  assert.doesNotMatch(app.innerHTML,/Our conversation|data-page="conversation"|All of it. I just want a good assessment|How much of that would be an act/);
  assert.match(app.innerHTML,/data-page="assessment"/);
  assert.doesNotMatch(app.innerHTML,/data-page="returning"/);
  press('close','ui');
  press('new','ui');
  press('voice','ui');
  assert.match(app.innerHTML,/data-atlas-line="audience.result"/);
  assert.doesNotMatch(app.innerHTML,/data-atlas-line="mask.all"/);
  assert.equal(story().log.filter(m=>m.id==='mask.all').length,1);
  press('recall','ui');
  assert.match(app.innerHTML,/data-signal="returning"/);
  assert.match(app.innerHTML,/the voice remembered what I’d said/);
  assert.doesNotMatch(app.innerHTML,/before it notices which body|All of it. I just want a good assessment/);
});

test('the notebook updates a pinned discovery only on new evidence and retains it across replays', () => {
  const {realm,game} = presentation('atlas');
  const s = game.newRun(7,{layout:24});
  realm.PLEB_CONNECTED.introduce(s.way.channel);
  const story = s.way.channel.connected;
  const k = {seen:{},pins:['question:returning']};
  const page = () => realm.PLEB_KNOWLEDGE.html(s,k,String,String);
  const learn = id => realm.PLEB_ENCOUNTERS.watch(s,k,() => {
    const line = realm.PLEB_ATLAS[id];
    story.log.push({id,role:line.role,body:1,text:'Unabridged exchange'});
  });
  learn('audience.result');
  assert.ok(k.questionUpdates.returning.signal);
  assert.match(page(),/the voice remembered what I’d said/);
  delete k.questionUpdates;
  learn('mask.all');
  learn('c.price');
  learn('audience.result');
  assert.equal(k.questionUpdates,undefined);
  assert.ok(!k.notebookFresh);
  learn('c.never');
  assert.ok(k.questionUpdates.returning.signal);
  delete k.questionUpdates;
  learn('audience.result');
  assert.equal(k.questionUpdates,undefined);
  assert.equal(page().match(/data-page="returning"/g).length,1);
  assert.match(page(),/before it notices which body/);
  assert.doesNotMatch(page(),/the voice remembered what I’d said|Unabridged exchange|data-page="conversation"|data-page="distance"/);
  for (const [line,subject] of [['m.one','distance'],['c.past','earlier'],['m.wanted','performance'],
      ['c.proof','privacy'],['glitch.replay','surprise'],['occult.before','imagining']]) {
    learn(line);
    assert.ok(page().includes('data-page="'+subject+'"'));
    assert.ok(k.notebookFresh);
    delete k.notebookFresh;
  }
  assert.doesNotMatch(page(),/Unabridged exchange/);
});

test('asking about value takes a separate visit to the shell and a deliberate question', () => {
  const {app,pick,press,store,log,story} = openJellyfish();
  pick('purpose');
  pick('work');
  pick('c.collect');
  assert.doesNotMatch(app.innerHTML,/id="channel"|presence voice/);
  assert.match(app.innerHTML,/presence assistant calling/);
  assert.equal(story().path.at(-1),'c.collect');
  press('assistant','ui');
  const key = app.innerHTML.match(/data-key="(ask-assistant:[^"]+)"/)[1];
  assert.match(app.innerHTML,/What do you do with the value you collect/);
  press('chat','ui');
  assert.equal(story().path.at(-1),'c.collect');
  press('assistant','ui');
  press(key);
  assert.equal(story().path.at(-1),'c.more');
  assert.match(app.innerHTML,/data-atlas-line="c.more"/);
  assert.doesNotMatch(app.innerHTML,/data-atlas-line="c.collect"|Continue in another body|presence voice/);
  press('chat','ui');
  press('voice','ui');
  assert.doesNotMatch(app.innerHTML,/presence voice|id="channel"/);
  const reload = presentation('atlas',new Map(store));
  reload.render(reload.game.resume(JSON.parse(store.get(log.SAVE))));
  assert.doesNotMatch(reload.realm.document.getElementById('app').innerHTML,/presence voice/);
  press('new','ui');
  assert.match(app.innerHTML,/presence voice/);
});

test('replay returns to a hidden turn without spending it or updating storage', () => {
  const {app, hud, store, original, initial, press} = practiceHUD((s, game) => {
    s.bills.offload = 2;
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    assert.equal(game.sees(s), false);
  });
  let view;
  hud.show = (_, v) => (view = v);
  const ui = (cmd) => press(cmd, 'ui');
  for (const exit of ['opening', 'skip', 'finish']) {
    ui('replay-guide');
    assert.equal(view.replaying, true);
    assert.equal(view.intro, 'wake');
    ui('inspect');
    if (exit === 'opening') ui('full');
    else {
      ui('lesson');
      press('get:0');
      press('swap:4');
      assert.equal(app.dataset.lesson, 'replace');
      assert.match(app.innerHTML, /Return to game/);
      if (exit === 'finish') {
        press('3', 'pick');
        for (const cmd of [
          'leave', 'begin', 'next', 'next', 'work:1', 'next', 'next', 'end', 'hold', 'end',
          'act:4', 'next', 'next', 'end', 'next', 'continue', 'repay:debt', 'look', 'buy:0',
          'leave', 'begin', 'next', 'dose:0', 'next', 'hold', 'end'
        ]) {
          if (cmd === 'next') ui('advance');
          else press(cmd);
        }
        assert.equal(app.dataset.lesson, 'finish');
        assert.match(app.innerHTML, /Return to game/);
        assert.doesNotMatch(app.innerHTML, /Start game|Skip guidance/);
      }
      assert.deepEqual([...store], original);
      ui('heap');
    }
    assert.deepEqual(view, initial);
    assert.deepEqual([...store], original);
    assert.equal(app.dataset.lesson, undefined);
  }
});

test('the practice HUD previews final values and discards the whole route on skip', () => {
  const {app, hud, opening, log, store, original, next, target, press} = practiceHUD((s) => {
    s.intro = 'parts';
  });
  press('lesson', 'ui');
  press('get:0');
  press('swap:4');
  assert.equal(app.dataset.lesson, 'replace');
  press('3', 'pick');
  press('leave');
  press('begin');
  assert.equal(app.dataset.lesson, 'roll');
  press('advance', 'ui');
  press('advance', 'ui');
  hud.preview(target('key', 'work:1'));
  assert.equal(next.textContent, '→ 17');
  hud.preview(app);
  assert.equal(next.textContent, '');
  press('work:1');
  press('advance', 'ui');
  press('advance', 'ui');
  press('end');
  assert.equal(app.dataset.lesson, 'hold');
  assert.equal(next.textContent, '→ 16');
  press('hold');
  press('end');
  hud.preview(target('key', 'act:4'));
  // The Cortex reaches 19 but the last check takes 4 back.
  assert.equal(next.textContent, '→ 15');
  assert.deepEqual([...store], original);
  press('heap', 'ui');
  assert.equal(app.dataset.lesson, undefined);
  assert.deepEqual(JSON.parse(store.get(log.SAVE)), {...JSON.parse(JSON.stringify(opening)), intro: 'play'});
});

test('real runs never preview selection or Hold, including saves with older guidance', () => {
  for (const [guided, hidden] of [[false, false], [false, true], [true, true], [true, false]]) {
    const {game, render, realm} = presentation(true);
    const s = game.newRun(7, {layout: 24});
    if (hidden) s.bills.offload = 2;
    if (guided) s.guidance = [];
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    s.test.face = 1;
    s.test.aim = s.parts[0].uid;
    s.parts[0].cond = 1;
    render(s);
    const next = {textContent: ''},
      pre = {style: {}},
      classList = {remove() {}, add() {}, toggle() {}};
    const gauge = {
      dataset: {q: game.quote(s), target: s.test.target, max: 18},
      classList,
      querySelector: (selector) => (selector === '.g-next' ? next : pre)
    };
    const app = realm.document.getElementById('app');
    Object.assign(app, {
      classList,
      querySelectorAll: () => [],
      querySelector: (selector) => (selector === '.gauge' ? gauge : null)
    });
    const hud = realm.PLEB_VIEW;
    hud.selectedAction = () => ({dataset: {key: 'act:2'}});
    const before = realm.localStorage.getItem(realm.PLEB_LOG.SAVE);
    hud.preview(app);
    assert.equal(next.textContent, '');
    hud.preview({closest: (selector) => (selector === '[data-key]' ? {dataset: {key: 'hold'}} : null)});
    assert.equal(next.textContent, '');
    hud.preview(app);
    assert.equal(next.textContent, '');
    hud.selectedAction = () => null;
    hud.preview(app);
    assert.equal(next.textContent, '');
    assert.equal(realm.localStorage.getItem(realm.PLEB_LOG.SAVE), before);
  }
});

test('the journey remembers settled turns quietly without changing the deal or revealing the next roll', () => {
  const {realm, game, render} = presentation(true);
  const s = game.newRun(7, {layout: 24});
  s.bills.offload = 2;
  game.apply(s, {type: 'leave'});
  game.apply(s, {type: 'begin'});
  s.test.face = 1;
  s.test.aim = s.parts[1].uid;
  s.parts[1].cond = 1;
  const known = {seen: {}, runs: 0};
  const book = realm.PLEB_KNOWLEDGE;
  const move = (key) =>
    realm.PLEB_JOURNAL.record(
      s,
      game.legalActions(s).find((a) => a.key === key),
      known
    );
  const baseline = game.clone(s);
  move('hold');
  assert.equal(known.examples, undefined);
  assert.equal(s.test.review, undefined);
  move('end');
  for (const type of ['hold', 'end-turn']) game.apply(baseline, {type});
  const resumed = game.resume(game.clone(s));
  const row = resumed.test.review[1];
  assert.equal(row.before, 12);
  assert.equal(row.hits[0].broke, true);
  assert.equal(row.lost[0], 'governor');
  assert.equal(row.moves[0].type, 'hold');
  assert.equal(known.examples.checks.where, 'Body 1 · Test 1 · Turn 1');
  assert.match(known.examples.checks.text, /12 → 7/);
  assert.equal(known.examples.hold.text, known.examples.market.text);
  assert.equal(known.examples['part:governor'].text, known.examples.checks.text);
  delete s.test.review;
  assert.deepEqual(s, baseline);
  book.remember(known, resumed, true);
  assert.ok(known.seen.checks);
  assert.equal(known.arrivals, undefined);
  assert.equal(known.recent, undefined);
  known.recent = ['checks'];
  const html = book.html(resumed, known, String, realm.PLEB_ICON, [], 'part:governor');
  assert.match(html, /selected-note/);
  assert.match(html, /Body 1 · Test 1 · Turn 1/);
  assert.doesNotMatch(html, / discovered/);
  render(resumed);
  assert.doesNotMatch(realm.document.getElementById('app').innerHTML, /class="discoveries"|class="dot"/);
});

test('dose, protection, payout and crossing records come from committed actions', () => {
  const {realm, game} = presentation(true);
  const s = game.newRun(7, {layout: 24});
  s.doses = ['insulation'];
  game.apply(s, {type: 'leave'});
  game.apply(s, {type: 'begin'});
  s.test.turn = 3;
  s.test.quotes = [11, 12, 14];
  s.parts[0].temp = 3;
  s.test.face = 0;
  s.test.aim = s.parts[1].uid;
  const known = {seen: {}, runs: 0};
  for (const key of ['dose:0', 'hold', 'end']) {
    realm.PLEB_JOURNAL.record(
      s,
      game.legalActions(s).find((a) => a.key === key),
      known
    );
  }
  assert.equal(s.test.review[3].hits[0].blocker, 'Insulation');
  assert.equal(s.test.review[3].lost.length, 0);
  assert.equal(s.test.result.pass, true);
  assert.match(known.examples.doses.text, /Insulation/);
  assert.match(known.examples['bill:load'].text, /0 → 1/);
  assert.match(known.examples.pay.text, /3 Credit/);
  realm.PLEB_JOURNAL.record(s, {type: 'continue'}, known);
  assert.equal(s.crossing.final, 14);
  assert.equal(s.crossing.value, 11);
  realm.PLEB_JOURNAL.record(s, {type: 'leave'}, known);
  assert.equal(s.crossing, undefined);
});

test('Harvest collection is distinct from breakage in a practice recap', () => {
  const {realm, game} = presentation(true);
  const s = game.practice(12, 'harvest', 7);
  s.parts = s.parts.slice(0, 1);
  s.parts[0].id = 'eye';
  s.test.market = [0, 0, 0, 0];
  for (const type of ['begin', 'hold', 'end-turn']) realm.PLEB_JOURNAL.record(s, {type}, null);
  const row = s.test.review[1];
  assert.equal(row.hits[0].removed, true);
  assert.equal(row.hits[0].id, 'eye');
  assert.equal(row.before, 4);
  assert.equal(s.test.quotes[1], 0);
});

test('the assistant files a collected part under the entry name, even when the final tag changes', () => {
  const {realm, game} = presentation(true);
  const {record} = realm.PLEB_JOURNAL;
  const {greet} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7,{layout:24});
  s.step = game.STEPS - 1;
  game.apply(s,{type:'leave'});
  const entry = game.nameTag(s).title;
  assert.ok(entry);
  record(s,{type:'begin'});
  assert.equal(s.test.collectionName,entry);
  assert.equal(realm.PLEB_CARETAKER.collection(s),'');
  s.test.turn = s.test.turns;
  s.test.quotes = [10,9,8,7];
  s.test.market = [0,0,0,0];
  s.parts[0].temp = 18;
  record(s,{type:'hold'});
  record(s,{type:'end-turn'});
  assert.equal(s.over.kind,'fall');
  assert.notEqual(game.nameTag(s).title,entry);
  const k = {};
  const turn = greet(s,k);
  assert.ok(turn.speech.includes('Leveraged Eye') && turn.speech.includes(entry));
  assert.ok(turn.appraisal.includes('Leveraged Eye') && turn.appraisal.includes(game.nameTag(s).title));
  assert.equal(k.heard.collection.text,realm.PLEB_CARETAKER.collection(s));
  assert.equal(k.heard.designation,undefined);
  assert.equal(s.bodies.at(-1).tag.title,game.nameTag(s).title);
  delete s.test.collectionName;
  assert.doesNotMatch(greet(s,{}).speech,/I filed/);
});

test('the 3D roll follows a selection while checks, settled prices and field rolls keep their recipients', async () => {
  const {forecasts} = await import('../game/journey/settlement.js');
  const part = (uid, faces = {}, selected = false) => ({
    dataset: {part: uid},
    classList: {contains: (name) => name === 'roll-here' && selected},
    querySelector(selector) {
      const label = faces[selector];
      return label === undefined ? null : {textContent: label, classList: {contains: (name) => name === label}};
    }
  });
  const eye = part('1', {'.rolltoken.rest': '+1', '.checktoken.rest': '−1'});
  const other = part('2', {'.rolltoken.maybe': '+2'}, true);
  assert.deepEqual(forecasts([eye]), [
    {uid: '1', label: '+1', check: false},
    {uid: '1', label: '−1', check: true}
  ]);
  assert.deepEqual(forecasts([eye, other]), [
    {uid: '1', label: '−1', check: true},
    {uid: '2', label: '+2', check: false}
  ]);
  const field = (id, label) => part(id, {'.rolltoken.set,.rolltoken.field': label}, id === '3');
  assert.deepEqual(forecasts([field('1', '0'), field('3', '−2'), part('2')]), [
    {uid: '1', label: '0', check: false},
    {uid: '3', label: '−2', check: false}
  ]);
  assert.deepEqual(forecasts([eye, other], true), []);
  assert.deepEqual(forecasts([part('1'), part('2', {}, true)]), []);
  const harvest = part('9', {'.checktoken.rest': 'harvest'});
  assert.deepEqual(forecasts([harvest]), [{uid: '9', label: 'harvest', check: true}]);
});

test('a 3D check reaches its socket at the condition pulse and rebounds only when stopped', async () => {
  const {flightPoint} = await import('../game/journey/settlement.js');
  const {Vector3} = await import('../game/journey/vendor/three.module.min.js');
  const start = new Vector3(1, 0, -3.6),
    end = new Vector3(-1, -2, -3.6);
  const point = (ms, blocked = false) => flightPoint(start, end, ms, -1, blocked, 0.25, new Vector3());
  assert.deepEqual(point(0), start);
  assert.ok(point(200).z > start.z);
  for (const stopped of [false, true]) assert.ok(point(400, stopped).distanceTo(end) < 1e-8);
  assert.ok(point(700).distanceTo(end) < 1e-8);
  assert.ok(point(700, true).y > end.y);
  assert.ok(point(700, true).z > end.z);
});

test('the journey uses the same scale on approach and reports only the actual payout on a pass', () => {
  for (const debt of [0, 2]) {
    const {game, render, realm} = presentation(true);
    const s = game.newRun(7, {layout: 24});
    s.bills.debt = debt;
    const app = realm.document.getElementById('app');
    const approach = render(s);
    assert.match(
      app.innerHTML,
      new RegExp('data-q="' + approach.score + '" data-target="' + approach.target + '"')
    );
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    s.test.turn = s.test.turns;
    s.parts[0].bonus = 8;
    const credit = s.credit;
    game.apply(s, {type: 'hold'});
    game.apply(s, {type: 'end-turn'});
    const view = render(s);
    assert.equal(view.pass, true);
    assert.equal(s.credit - credit, debt ? 2 : 3);
    assert.ok(app.innerHTML.includes('data-payout="' + (s.credit - credit) + '"'));
    assert.ok(app.innerHTML.includes('data-q="' + s.test.result.quote + '"'));
    assert.equal(app.innerHTML.includes('to Lender'), debt > 0);
  }
});

test('only the journey previews every bill before discovery, in a fixed order', () => {
  for (const journey of [false, true]) {
    const {game, render, realm, log} = presentation(journey);
    const s = game.newRun(7, {layout: 24});
    const app = realm.document.getElementById('app');
    const meters = () => Array.from(app.innerHTML.matchAll(/data-ui="meter" data-b="(\w+)"/g), (m) => m[1]);
    render(s);
    const bills = ['debt', 'offload', 'load'];
    assert.deepEqual(meters(), journey ? bills : []);
    assert.doesNotMatch(realm.localStorage.getItem(log.PREFIX + 'known') || '', /bill:/);
    assert.doesNotMatch(realm.localStorage.getItem(log.SAVE), /"bill:/);
    if (!journey) continue;
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    s.bills.offload = 2;
    render(s);
    assert.deepEqual(meters(), bills);
    assert.match(app.innerHTML, /aria-label="Offload, 2 of 4/);
  }
});

test('the journey keeps the big test cue through play and removes it at settlement', () => {
  for (const journey of [true, false]) {
    const {game, render, realm} = presentation(journey);
    const s = game.newRun(7, {layout:24});
    s.step = 1;
    s.schedule[0] = 'stress';
    game.apply(s, {type:'leave'});
    const stage = () => {
      render(s);
      return realm.document.getElementById('app').innerHTML.split('class="stage"')[1];
    };
    const cue = '<div class="cue">' + realm.PLEB_DATA.TESTS.stress.cue + '</div>';
    assert.ok(stage().includes(cue));
    game.apply(s, {type:'begin'});
    assert.equal(stage().includes(cue), journey);
    s.parts[0].bonus = 18;
    s.test.turn = s.test.turns;
    game.apply(s, {type:'hold'});
    assert.equal(stage().includes(cue), journey);
    game.apply(s, {type:'end-turn'});
    assert.equal(s.phase,'result');
    assert.ok(!stage().includes(cue));
  }
});

test('the journey shows the rule for each big test and Harvest without odds', async () => {
  const {testGuide} = await import('../game/journey/test-guides.js');
  const {TESTS} = require('../game/data.js');
  const parts = [
    {id: 'eye', condition: 1},
    {id: 'relay', condition: 0},
    {id: 'lung', condition: 2}
  ];
  const guide = (id) => testGuide(id, TESTS, parts, (key) => '[' + key + ']');
  const draw = (id) => guide(id).diagram;
  for (const id of Object.keys(TESTS)) {
    assert.ok(draw(id));
    assert.doesNotMatch(draw(id) + (guide(id).description || TESTS[id].cue), /%|\d+ in \d+|chance/);
  }
  assert.match(draw('stress'), /Market roll.*guide-coin flat">\?.*Value.*Check roll.*check-stone">\?.*Condition/s);
  assert.match(draw('multiple'), /Each turn.*One part.*Sometimes.*Second part/s);
  assert.match(draw('pressure'), /Condition lost.*−2.*No loss.*−1/s);
  assert.match(draw('harvest'), /4 turns.*\[harvest\].*Taken.*0 ◆/s);
  assert.match(testGuide('open', TESTS, [], String).diagram, /One roll per working part/);
  const field = draw('open');
  assert.deepEqual(field.match(/\[\w+\]/g), ['[eye]', '[lung]']);
  assert.equal(field.match(/>\?<\/span>/g).length, 2);
  const coins = (id) => [...draw(id).matchAll(/class="guide-coin \w+">([^<]+)/g)].map((m) => m[1]);
  assert.deepEqual(coins('unfavourable'), ['+2', '−1', '−1']);
  assert.deepEqual(coins('falling'), ['+1', '−1', '+2', '+1', '−1', '−1']);
});

test('every part has moving components and settles back without moving its twin', async () => {
  const {organ, articulate} = await import('../game/journey/organs.js');
  const pose = (part) => {
    const matrices = [];
    part.updateMatrixWorld(true);
    part.traverse((node) => {
      if (node.isMesh) matrices.push(node.matrixWorld.toArray());
    });
    return matrices;
  };
  for (const id of Object.keys(require('../game/data.js').PARTS)) {
    const a = organ(id),
      b = organ(id),
      rest = pose(a);
    articulate(a, 0.4);
    assert.notDeepEqual(pose(a), rest, id);
    assert.deepEqual(pose(b), rest, id);
    articulate(a, 1);
    assert.deepEqual(pose(a), rest, id);
  }
});

test('only resolved defenses identify a source, with distinct catches, stops and prevented losses', () => {
  const {game, data} = presentation(true);
  function resolve(id, face = 1, paired = false) {
    const s = game.newRun(7, {layout: 24});
    const [eye, defender, other] = s.parts;
    defender.id = id;
    defender.max = defender.cond = data.PARTS[id].cond;
    game.apply(s, {type: 'leave'});
    game.apply(s, {type: 'begin'});
    s.test.face = face;
    s.test.aim = eye.uid;
    if (paired) s.test.second = other.uid;
    const action = game
      .legalActions(s)
      .find((a) => (id === 'plate' ? a.type === 'hold' : a.uid === defender.uid && a.type === 'act'));
    game.apply(s, action);
    const roll = s.fx.find((x) => x.kind === 'roll');
    const next = game.clone(s);
    game.apply(next, {type: 'end-turn'});
    const checks = next.fx.filter((x) => x.kind === 'check');
    return {roll, checks, source: defender.uid, aim: eye.uid};
  }
  for (const id of ['governor', 'metabolic']) {
    const {checks, source} = resolve(id, 1, true);
    assert.equal(checks.length, 2);
    assert.ok(checks.every((x) => x.stopped && !x.hit && x.blocker === source));
    assert.notEqual(checks[0].uid, checks[1].uid);
  }
  const caught = resolve('membrane');
  assert.equal(caught.checks[0].intercepted, caught.aim);
  assert.equal(caught.checks[0].uid, caught.source);
  assert.equal(caught.checks[0].hit, true);
  assert.equal(caught.checks[0].blocker, undefined);
  const price = resolve('plate', -2);
  assert.equal(price.roll.blocker, price.source);
  assert.equal(price.checks[0].hit, true);
  assert.equal(price.checks[0].blocker, undefined);
  const check = resolve('plate');
  assert.equal(check.roll.blocker, undefined);
  assert.equal(check.checks[0].blocker, check.source);
  assert.equal(check.checks[0].hit, false);
});

test('each broken model separates into real pieces and reassembles without changing its twin', async () => {
  const {organ} = await import('../game/journey/organs.js');
  const {fracture} = await import('../game/journey/fracture.js');
  const {Box3} = await import('../game/journey/vendor/three.module.min.js');
  const bounds = (group) => new Box3().setFromObject(group);
  for (const id of Object.keys(require('../game/data.js').PARTS)) {
    const model = organ(id),
      twin = organ(id),
      intact = bounds(twin);
    fracture(model, id, {open: 1, burst: 0, progress: 1});
    const [shell, debris] = model.children;
    const pieces = debris.children[0];
    assert.equal(shell.visible, false, id);
    assert.equal(pieces.children.length, 6, id);
    for (const piece of pieces.children) {
      assert.ok(
        piece.children.some((m) => m.isMesh && m.geometry.attributes.position.count > 0),
        id
      );
      assert.ok(piece.children.at(-1).geometry.attributes.position.count > 0, id);
      assert.ok(piece.position.toArray().every(Number.isFinite), id);
    }
    assert.ok(!intact.containsBox(bounds(model)), id);
    assert.equal(twin.children.length, 1, id);
    fracture(model, id, null);
    assert.equal(shell.visible, true, id);
    assert.equal(debris.visible, false, id);
    assert.ok(bounds(shell).equals(intact), id);
  }
});

test('fracture waits for impact, survives redraws and only runs backward from zero', async () => {
  const {fractureTrack} = await import('../game/journey/fracture.js');
  const track = fractureTrack();
  const rebuild = (broken, now, clinic = false) => track.rebuild(1, [{uid: '1', id: 'eye', broken, clinic}], now);
  const frame = (now, still = false) => {
    track.update(now, still);
    return track.get('1');
  };
  rebuild(false, 0);
  rebuild(true, 100);
  track.strike('1', 1150);
  assert.equal(frame(1149).open, 0);
  assert.ok(frame(1300).burst > 0.9);
  rebuild(true, 1350);
  assert.equal(frame(1800).burst, 0);
  assert.equal(frame(1800).open, 1);
  rebuild(false, 2100, true);
  assert.equal(frame(2250).open, 1);
  assert.ok(frame(2700).repair);
  assert.ok(frame(2700).open < 1);
  assert.equal(frame(3120), null);
  rebuild(false, 3200);
  assert.equal(frame(3201), null);
  // A final check lands against a held frame that still shows the working part.
  track.strike('1', 3800);
  assert.ok(frame(4000).burst > 0);
  rebuild(true, 4420);
  assert.equal(frame(4500).burst, 0);
  rebuild(false, 5000);
  assert.equal(frame(5001, true), null);
  track.rebuild(2, [{uid: '1', id: 'eye', broken: true}], 5100);
  assert.equal(frame(5100).burst, 0);
  track.strike('1', 6200);
  track.restoreBeforeStrike('1', 5200);
  assert.ok(frame(5500).repair);
  assert.equal(frame(6100).open, 0);
  assert.ok(frame(6400).burst > 0.9);
});

test('only the check taking the last Condition breaks the part, including a double catch', () => {
  const {game} = presentation(true);
  const s = game.newRun(7, {layout: 24});
  game.apply(s, {type: 'leave'});
  game.apply(s, {type: 'begin'});
  const [first, guard, second] = s.parts;
  guard.id = 'membrane';
  guard.cond = 2;
  s.test.aim = first.uid;
  s.test.second = second.uid;
  game.apply(
    s,
    game.legalActions(s).find((a) => a.uid === guard.uid && a.type === 'act')
  );
  game.apply(s, {type: 'end-turn'});
  const hits = s.fx.filter((e) => e.kind === 'check');
  assert.equal(hits.length, 2);
  assert.equal(hits[0].broke, undefined);
  assert.equal(hits[1].broke, true);
  assert.equal(hits[1].uid, guard.uid);
  assert.equal(guard.cond, 0);
});

test('each ordered combination gets its own identity and an explanation of its use', () => {
  const {game, data} = presentation(true);
  const classic = presentation(false);
  const titles = new Set();
  const readings = new Set();
  for (const head of Object.keys(data.FAMILIES)) {
    for (const lead of Object.keys(data.FAMILIES)) {
      const {name, reading} = data.identity(head,lead);
      assert.equal(game.nameOf(head,lead),name);
      assert.ok(reading && !/Harvest|collect|election|voted/i.test(reading));
      readings.add(reading);
      titles.add(name);
      const base = classic.data.FAMILIES;
      assert.equal(classic.game.nameOf(head,lead), base[lead].trait + ' ' + base[head].name);
    }
  }
  assert.equal(titles.size,36);
  assert.equal(readings.size,36);
  const s = game.newRun(7,{layout:24});
  const tag = game.nameTag(s);
  assert.equal(tag.title,'The Guaranteed Breadwinner');
  s.name.own = ['Nobody','Sings','Upriver'];
  assert.equal(game.nameTag(s).title,'Nobody Sings Upriver');
  assert.equal(tag.title,'The Guaranteed Breadwinner');
  assert.equal(game.nameOf('Mandate','Yield'),'The Paid Witness');
});

test('a journey name holds through a close call and a like-for-like swap, but follows sustained use or removal', () => {
  const {game} = presentation(true);
  const fresh = () => game.newRun(7, {layout:24});
  const title = s => game.nameTag(s).title;
  const s = fresh(), first = title(s);
  const pick = s => game.apply(s, game.legalActions(s).find(a => a.key === 'get:0'));
  const swap = (s, i) => game.apply(s, game.legalActions(s).find(a => a.type === 'swap' && a.target === s.parts[i].uid));
  pick(s);
  s.parts[1].bonus = 2;
  game.apply(s, {type:'leave'});
  assert.equal(title(s), first);
  s.evidence.Mandate = 1;
  swap(s, 1);
  assert.equal(title(s), first);
  const different = fresh();
  pick(different);
  game.apply(different, {type:'leave'});
  swap(different, 0);
  assert.ok(![different.name.head, different.name.lead].includes('Yield'));
  const sustained = fresh();
  sustained.evidence.Inheritance = 1;
  pick(sustained);
  assert.equal(title(sustained), first);
  sustained.evidence.Inheritance = 2;
  game.apply(sustained, {type:'leave'});
  assert.equal(sustained.name.head, 'Inheritance');
  assert.equal(sustained.name.lead, 'Yield');
});

test('assistant follows the pickup and settled check without reciting a swap', () => {
  const {realm, game} = presentation(true);
  const s = game.newRun(7, {layout:24});
  const act = a => realm.PLEB_JOURNAL.record(s, a);
  const speech = () => realm.PLEB_ENCOUNTERS.greet(s, {}).speech;
  act(game.legalActions(s).find(a => a.key === 'get:0'));
  assert.match(speech(), /Compliance Cortex.*reserve/);
  act({type:'leave'});
  act(game.legalActions(s).find(a => a.type === 'swap' && a.target === s.parts[1].uid));
  assert.doesNotMatch(speech(), /in reserve|taken its place/);
  act(game.legalActions(s).find(a => a.type === 'swap' && a.uid === s.parts[1].uid && a.target === s.parts.at(-1).uid));
  act({type:'begin'});
  s.test.aim = s.parts[0].uid;
  s.test.face = 0;
  act(game.legalActions(s).find(a => a.type === 'act' && a.uid === s.parts[1].uid));
  assert.match(speech(), /Continuity Governor will stop/);
  act({type:'end-turn'});
  assert.match(speech(), /Continuity Governor protected your Leveraged Eye/);
});

test('the journey distinguishes passing, missing, escape and a bill ending the run before the recap', () => {
  const {realm, run} = presentation(true);
  run('journey/guide');
  const {outcome} = realm.PLEB_GUIDE;
  const result = {pass:true, quote:12, target:12};
  assert.equal(outcome({step:0, result}).title, 'Passed');
  assert.equal(outcome({step:5, result, escaped:true}).title, 'Escaped');
  assert.equal(outcome({step:0, bill:'Load'}).detail, 'Load limit reached');
  let resume;
  const {app, press, store, log} = practiceHUD((s, E, ui) => {
    ui.PLEB_GUIDE.showOutcome = (settled, done) => {
      assert.equal(outcome(settled).title, 'Missed');
      resume = done;
      return true;
    };
    E.apply(s, {type:'leave'});
    E.apply(s, {type:'begin'});
    s.test.turn = 3;
    s.test.quotes = [11,12,14];
    s.test.target = 18;
    s.test.face = 0;
    E.apply(s, {type:'hold'});
  });
  press('end');
  assert.equal(JSON.parse(store.get(log.SAVE)).test.result.pass, false);
  assert.doesNotMatch(app.innerHTML, /class="encounter assistant"/);
  resume();
  assert.match(app.innerHTML, /class="encounter assistant"/);
});

test('the assistant explains the work behind a new title in the recap, once, without teaching the family', () => {
  const {app, press, store, log} = practiceHUD((s, game, realm) => {
    const act = action => realm.PLEB_JOURNAL.record(s,action);
    act({type:'leave'});
    act({type:'begin'});
    for (let i = 0; i < 2; i++) {
      s.test.face = 0;
      s.test.aim = s.parts[0].uid;
      act(game.legalActions(s).find(a => a.type === 'act' && a.uid === s.parts[1].uid));
      act({type:'end-turn'});
      assert.equal(s.renaming, undefined);
    }
    s.test.face = 0;
    s.test.aim = s.parts[0].uid;
    act({type:'hold'});
  });
  press('end');
  assert.match(app.innerHTML, /class="assistant-review"/);
  const explanation = /The Guaranteed Breadwinner.*Continuity Governor.*stop my checks.*The Paid Witness/;
  assert.match(app.innerHTML, explanation);
  const notes = JSON.parse(store.get(log.PREFIX + 'known'));
  assert.match(notes.assistant.renaming.text, explanation);
  assert.equal(notes.heard.designation.text, notes.assistant.renaming.text);
  assert.doesNotMatch(notes.assistant.renaming.text, /Mandate|Yield|two uses/);
  assert.equal(JSON.parse(store.get(log.SAVE)).renaming, undefined);
  press('chat','ui');
  press('assistant','ui');
  assert.doesNotMatch(app.innerHTML, /I called you The Guaranteed Breadwinner/);
});

test('a swap stays quiet after reload but the new name can still be questioned', () => {
  const {game, realm} = presentation(true);
  const s = game.newRun(7, {layout:24});
  s.noticesSeen = s.way.channel.assistant.length;
  game.apply(s,game.legalActions(s).find(a => a.key === 'get:0'));
  game.apply(s,{type:'leave'});
  const swap = (state, id) => game.apply(state,game.legalActions(state).find(a =>
    a.type === 'swap' && a.target === state.parts[id].uid));
  swap(s,0);
  const loaded = game.resume(JSON.parse(JSON.stringify(s)));
  swap(s,3);
  // This title sticks even though the player took the Cortex back out.
  assert.equal(game.nameTag(s).title, game.nameTag(loaded).title);
  assert.equal(JSON.stringify(s.renaming), JSON.stringify(loaded.renaming));
  const k = {seen:{}};
  const turn = realm.PLEB_ENCOUNTERS.greet(loaded,k);
  assert.doesNotMatch(turn.speech,/set.*aside|I called you|I’ll call you/);
  assert.equal(k.assistant?.renaming,undefined);
  assert.match(turn.options[0].text,/Why do you call me The Executor in Perpetuity/);
  assert.equal(turn.options[0].id, 'job');
  const answer = realm.PLEB_ENCOUNTERS.ask(k,loaded,turn,'job');
  assert.equal(answer.speech,realm.PLEB_DATA.identity(loaded.name.head,loaded.name.lead).reading);
  assert.match(realm.PLEB_KNOWLEDGE.html(loaded,k,String,String),/book-name">The Executor in Perpetuity/);
  const next = game.newRun(7,{runs:1,way:loaded.way});
  assert.equal(next.renaming, undefined);
  assert.doesNotMatch(realm.PLEB_ENCOUNTERS.greet(next,k).speech, /Executor in Perpetuity/);
});

test('restoring the original title before speaking cancels an unread name change', () => {
  const {game} = presentation(true);
  const s = game.newRun(7, {layout:24});
  s.parts[2].id = 'tender';
  s.stop.thing.parts[0].id = 'bud';
  game.apply(s,game.legalActions(s).find(a => a.key === 'get:0'));
  game.apply(s,{type:'leave'});
  const original = game.nameTag(s).title;
  const swap = i => game.apply(s,game.legalActions(s).find(a => a.type === 'swap' && a.target === s.parts[i].uid));
  swap(1);
  assert.notEqual(game.nameTag(s).title,original);
  assert.ok(s.renaming);
  swap(3);
  assert.equal(game.nameTag(s).title,original);
  assert.equal(s.renaming,undefined);
});

test('the player can question a changed appraisal once, without teaching the shell about other bodies', () => {
  const {game, realm} = presentation(true);
  const {greet,ask} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7,{layout:24}), k = {};
  const first = ask(k,s,ask(k,s,greet(s,k),'name'),'job');
  s.noticesSeen = s.way.channel.assistant.length;
  s.evidence.Mandate = 2;
  game.apply(s,{type:'leave'});
  const next = greet(s,k);
  assert.deepEqual(Array.from(next.options,o => o.text),['What should I watch for?','Why do you call me The Paid Witness?']);
  const second = ask(k,s,next,'job');
  assert.match(second.speech,/money riding on the answer/);
  assert.equal(k.assistant['Your name'].first.text,first.speech);
  assert.match(k.assistant['Your name'].thought,/The Guaranteed Breadwinner.*The Paid Witness/);
  assert.deepEqual(Array.from(second.options),[]);
  const again = game.newRun(7,{runs:1, way:s.way});
  const opening = greet(again,k);
  assert.doesNotMatch(opening.speech,/Paid Witness/);
  assert.ok(!opening.options.some(o => o.id === 'job'));
  again.name.own = ['Nobody','Sings','Upriver'];
  assert.ok(!greet(again,k).options.some(o => o.id === 'job'));
});

test('the shell names the body without opening the other voice, including after guided practice', () => {
  const {app, press, log, store, opening} = practiceHUD(s => { s.intro = 'play'; });
  assert.match(app.innerHTML, /presence assistant calling/);
  assert.doesNotMatch(app.innerHTML, /chat-button|Messages|presence voice|class="utterance"/);
  press('assistant', 'ui');
  assert.match(app.innerHTML, /Who gave me this name/);
  assert.doesNotMatch(app.innerHTML, /presence assistant calling/);
  assert.match(app.innerHTML, /I call you <strong>The Guaranteed Breadwinner<\/strong>/);
  assert.ok(app.innerHTML.includes(opening.name.standing));
  press('recall', 'ui');
  assert.match(app.innerHTML, /data-pin="system"/);
  assert.match(app.innerHTML, /data-pin="name"/);
  assert.equal(JSON.parse(store.get(log.SAVE)).way.channel.transcript.length, 0);
});

test('the opening conversation ends after one follow-up and reopening it does not refill the menu', () => {
  const {app, press, log, store} = practiceHUD(() => {});
  const ask = topic => press('ask', 'ui', {topic});
  press('assistant', 'ui');
  const before = store.get(log.SAVE);
  assert.equal(app.innerHTML.match(/data-ui="ask"/g).length,1);
  ask('name');
  assert.equal(app.innerHTML.match(/data-ui="ask"/g).length,1);
  assert.match(app.innerHTML, /Does it feel like yours yet/);
  assert.doesNotMatch(app.innerHTML, /data-topic="name"/);
  ask('job');
  assert.match(app.innerHTML, /What are you counting on/);
  assert.match(app.innerHTML, /promised the extra to someone already/);
  assert.doesNotMatch(app.innerHTML, /class="designation"/);
  press('chat', 'ui');
  press('assistant', 'ui');
  assert.match(app.innerHTML, /promised the extra to someone already/);
  assert.doesNotMatch(app.innerHTML, /data-ui="ask"/);
  ask('rest');
  assert.doesNotMatch(app.innerHTML, /Once you end the turn/);
  assert.doesNotMatch(app.innerHTML, /data-ui="ask"/);
  assert.equal(store.get(log.SAVE), before);
  press('recall', 'ui');
  assert.match(app.innerHTML, /what the assistant thinks it can count on/);
  assert.doesNotMatch(app.innerHTML, /What we said|What are you counting on|Does it feel like yours yet/);
});

test('asked questions carry across bodies, while the assistant only answers for the present one', () => {
  const {game, realm} = presentation(true);
  const {greet, ask} = realm.PLEB_ENCOUNTERS;
  const ids = turn => Array.from(turn.options, o => o.id);
  const s = game.newRun(7,{layout:24});
  let k = {seen:{}};
  const first = greet(s,k);
  const name = ask(k,s,first,'name');
  const job = ask(k,s,name,'job');
  assert.deepEqual(ids(job), []);
  s.noticesSeen = s.way.channel.assistant.length;
  game.apply(s,{type:'leave'});
  const setup = greet(s,k);
  assert.deepEqual(ids(setup), ['test','rest']);
  assert.deepEqual(ids(greet(s,{})), ['test']);
  const rest = ask(k,s,setup,'rest');
  const wait = ask(k,s,rest,'wait');
  assert.match(wait.speech,/Once you end the turn/);
  assert.deepEqual(ids(wait), []);
  const prior = JSON.stringify(k);
  const next = game.newRun(7,{runs:1,way:s.way,bodies:[]});
  k = JSON.parse(prior);
  const again = greet(next,k);
  assert.equal(again.player,undefined);
  assert.equal(ids(again)[0],'same');
  assert.ok(!ids(again).includes('name'));
  assert.ok(!ids(greet(next,{})).includes('same'));
  const namesakes = ask(k,next,again,'same');
  assert.match(namesakes.speech,/separate record/);
  const trade = ask(k,next,namesakes,'trade');
  assert.match(trade.speech,/check the parts/);
  const third = game.newRun(7,{runs:2,way:next.way,bodies:[]});
  k = JSON.parse(JSON.stringify(k));
  const later = greet(third,k);
  assert.equal(ids(later)[0],'belong');
  assert.doesNotMatch(JSON.stringify(later.options), /same work|gave me this name|trade places/);
  const why = ask(k,third,later,'belong');
  assert.equal(why.speech,'When I ask it a question, you answer.');
  const quiet = ask(k,third,why,'quiet');
  assert.doesNotMatch(quiet.speech,/last body|remember you|again/);
  const map = realm.PLEB_KNOWLEDGE.html(third,k,String,String);
  for (const quote of [job.speech,trade.speech,quiet.speech]) assert.ok(!map.includes(quote));
  assert.match(map,/assistant would check its count/);
});

test('unasked openings rotate across bodies without drifting on reopen or counting as answers', () => {
  const {game,realm} = presentation(true);
  const {greet,ask} = realm.PLEB_ENCOUNTERS;
  let k = {};
  const offered = [];
  for (let runs=0; runs<4; runs++) {
    const s = game.newRun(7,{runs,layout:24});
    game.apply(s,{type:'leave'});
    const turn = greet(s,k);
    const id = turn.options[0].id;
    offered.push(id);
    s.noticesSeen = s.way.channel.assistant.length;
    k = JSON.parse(JSON.stringify(k));
    assert.equal(greet(s,k).options[0].id,id);
    assert.equal(k.assistantQuestions,undefined);
    if (runs === 3) {
      const reply = ask(k,s,turn,id);
      assert.equal(reply.options[0].id,'warn');
      assert.deepEqual(Object.keys(k.assistantQuestions),['test']);
    }
  }
  assert.deepEqual(offered,['test','miss','hold','test']);
});

test('when a player leaves both fall questions open, the next fall offers the other pair', () => {
  const {game,realm} = presentation(true);
  const k = {};
  const fall = runs => {
    const s = game.newRun(7,{runs,layout:24});
    s.over = {kind:'fall',why:'Over the limit.'};
    return Array.from(realm.PLEB_ENCOUNTERS.greet(s,k).options,o=>o.id);
  };
  assert.deepEqual(fall(0),['loss','stay']);
  assert.deepEqual(fall(1),['left','promise']);
  assert.deepEqual(fall(2),['loss','stay']);
});

test('a repeated visit retires selected questions, while a new hazard has its own warning', () => {
  const {game,realm} = presentation(true);
  const {greet,ask} = realm.PLEB_ENCOUNTERS;
  const k = {};
  for (const [runs,variant] of [[0,'stress'],[1,'stress'],[2,'multiple']]) {
    const s = game.newRun(7,{runs,layout:24});
    game.apply(s,{type:'leave'});
    s.test.variant = variant;
    const turn = greet(s,k);
    assert.ok(turn.options.length <= 2);
    if (runs === 1) assert.ok(!turn.options.some(o => o.id === 'test'));
    else {
      assert.match(turn.options[0].text, new RegExp(realm.PLEB_DATA.BIG[variant].name));
      ask(k,s,turn,'test');
    }
  }
});

test('the assistant talks through the current test and answers a follow-up about the warning', () => {
  const {game, realm} = presentation(true);
  const {greet, ask} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7, {layout:24});
  game.apply(s, {type:'leave'});
  const warnings = new Set();
  for (const variant of Object.keys(realm.PLEB_DATA.BIG)) {
    s.test.variant = variant;
    const k = {};
    const turn = ask(k, s, greet(s, k), 'test');
    assert.notEqual(turn.speech, realm.PLEB_DATA.BIG[variant].cue);
    warnings.add(turn.speech);
    assert.match(ask(k, s, turn, 'warn').speech, /pointed stone/);
  }
  assert.equal(warnings.size, Object.keys(realm.PLEB_DATA.BIG).length);
});

test('the assistant offers a tag instead of promising to remember the next body', () => {
  const {game, realm} = presentation(true);
  const {greet, ask} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7, {layout:24});
  const k = {};
  let turn = greet(s,k);
  s.noticesSeen = s.way.channel.assistant.length;
  assert.deepEqual(Array.from(turn.options, o => o.id), ['name']);
  assert.equal(ask(k,s,turn,'stay'), turn);
  s.doses = ['insulation'];
  game.apply(s, {type:'leave'});
  assert.match(greet(s,k).speech, /before we begin/);
  game.apply(s, {type:'begin'});
  s.bills.load = game.billLimit(s) - 1;
  game.apply(s, game.legalActions(s).find(a => a.type === 'dose'));
  const pending = JSON.stringify(s.way.channel.pending);
  turn = ask(k,s,greet(s,k),'loss');
  assert.match(turn.speech, /Load reached 4/);
  turn = ask(k,s,turn,'promise');
  assert.equal(turn.player, 'Promise you’ll remember me.');
  assert.match(turn.speech, /name on the tag/);
  assert.doesNotMatch(turn.speech, /I promise|I’ll remember/);
  turn = ask(k,s,turn,'personal');
  assert.match(turn.speech, /close it/);
  assert.equal(JSON.stringify(s.way.channel.pending), pending);
  const next = game.newRun(7, {runs:1, way:s.way, bodies:s.bodies});
  const nextTurn = greet(next,JSON.parse(JSON.stringify(k)));
  assert.match(nextTurn.speech, /read the tag/);
  assert.ok(!nextTurn.options.some(o => o.id === 'remembered'));
  assert.match(nextTurn.options[0].text, /handwriting on that tag/);
  const hand = ask(k,next,nextTurn,'hand');
  assert.match(ask(k,next,hand,'back').speech, /only know what’s on the tag/);
  assert.equal(k.assistant.Remembering.session, 'Body 1');
  assert.equal(next.way.channel.pending.read, false);
});

function fallenVisitorHUD() {
  return practiceHUD((s,E) => {
    s.doses = ['insulation'];
    E.apply(s, {type:'leave'});
    E.apply(s, {type:'begin'});
    s.bills.load = E.billLimit(s) - 1;
    E.apply(s, E.legalActions(s).find(a => a.type === 'dose'));
  });
}

function laterVisitor(s,game,realm) {
  const answer = type => game.apply(s,game.legalActions(s).find(a => a.type === type));
  realm.PLEB_CHANNEL.event(s,'fall');
  for (const type of ['read','reply','reply','reply']) answer(type);
  assert.equal(realm.PLEB_FAMILIES.current(s,{}), undefined);
  Object.assign(s,game.newRun(7,{layout:24, runs:1, way:s.way}));
  realm.PLEB_CHANNEL.event(s,'fall');
  answer('read');
}

test('a later long exchange pauses after two replies until the road advances', () => {
  const {game, realm} = presentation(true);
  const {respond,paused} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7,{layout:24}), k = {};
  realm.PLEB_CHANNEL.event(s,'fall');
  const c = s.way.channel;
  // Keep the three-reply fixture, with an earlier exchange in the notebook.
  c.talk.history.push({run:1});
  const act = type => game.apply(s,game.legalActions(s).find(a => a.type === type));
  act('read');
  act('reply');
  respond(k,s);
  assert.ok(!paused(s,k));
  act('reply');
  respond(k,s);
  const draft = JSON.stringify(c.pending);
  assert.ok(paused(s,k));
  game.apply(s,game.legalActions(s).find(a => a.key === 'get:0'));
  assert.ok(paused(s,k));
  s.doses = ['insulation'];
  game.apply(s,{type:'leave'});
  game.apply(s,{type:'begin'});
  assert.ok(paused(s,k));
  s.bills.load = game.billLimit(s) - 1;
  act('dose');
  assert.equal(s.over.kind,'fall');
  assert.ok(!paused(s,k));
  assert.equal(JSON.stringify(c.pending),draft);
});

test('a matching heap part in Body 1 stays unrecognised through reload, retry and a fall', () => {
  const {app,press,store,log} = practiceHUD((s,E,realm) => {
    realm.confirm = () => true;
    s.doses = ['insulation'];
    s.bills.load = E.billLimit(s)-1;
  },'atlas');
  const saved = () => JSON.parse(store.get(log.SAVE));
  const known = () => JSON.parse(store.get(log.PREFIX+'known'));
  press('get:0');
  assert.equal(saved().run,1);
  assert.ok(saved().parts.some(p => p.id==='cortex'));
  assert.ok(saved().parts.some(p => p.id==='governor'));
  assert.doesNotMatch(app.innerHTML,/family-discovery|sign-box/);
  press('panel','ui');
  assert.doesNotMatch(app.innerHTML,/Roles and signs|data-page="families"|Mandate · triangle/);
  press('close','ui');
  const reload = presentation('atlas',new Map(store));
  const view = reload.render(reload.game.resume(saved()));
  assert.ok(view.parts.every(p=>!p.sign));
  assert.doesNotMatch(reload.realm.document.getElementById('app').innerHTML,/sign-box|family-discovery/);
  const retry = practiceHUD((s,E,realm) => {realm.confirm=()=>true;},'atlas');
  retry.press('get:0');
  retry.press('new','ui');
  assert.equal(JSON.parse(retry.store.get(retry.log.SAVE)).run,1);
  retry.press('get:0');
  assert.doesNotMatch(retry.app.innerHTML,/sign-box|family-discovery/);
  press('leave');
  press('begin');
  press('dose:0');
  assert.equal(saved().over.kind,'fall');
  assert.equal(known().families,undefined);
  press('chat','ui');
  press('new','ui');
  assert.equal(saved().run,2);
  assert.doesNotMatch(app.innerHTML,/family-discovery|sign-box/);
  assert.equal(known().families,undefined);
});

test('unidentified signs stay hidden until the matching heap part joins the body, including in reserve', () => {
  const {app,press,store,log,hud,initial} = practiceHUD(s => { s.way.count.eye.used = 2; },'atlas',1);
  const saved = () => JSON.parse(store.get(log.PREFIX+'known'));
  assert.ok(initial.parts.every(p => !p.sign));
  assert.doesNotMatch(app.innerHTML,/family-discovery|sign-box|data-ui="family"|Other questions/);
  press('panel','ui');
  assert.doesNotMatch(app.innerHTML,/data-page="families"|Mandate · triangle|Yield · circle/);
  press('close','ui');
  let view;
  hud.show = (_,v) => {view=v;};
  press('get:0');
  assert.equal(JSON.parse(store.get(log.SAVE)).parts.find(p => p.id==='cortex').shown,false);
  assert.deepEqual(Object.keys(saved().families),['Mandate']);
  assert.equal(view.parts.find(p=>p.id==='governor').sign,'triangle');
  assert.equal(view.parts.find(p=>p.id==='eye').sign,undefined);
  assert.match(app.innerHTML,/new-sign.*aria-label="Mandate · triangle"/);
  assert.match(app.innerHTML,/class="family-discovery" role="status".*aria-label="triangle".*Family discovered.*<strong>Mandate<\/strong>.*Continuity Governor \+ Compliance Cortex/s);
  assert.equal(app.innerHTML.match(/Family discovered/g).length,1);
  assert.match(app.innerHTML,/Use each part once to earn the third\. Progress carries across bodies\./);
  assert.ok(app.innerHTML.match(/sign-box new-sign/g).length >= 2);
  const reload = presentation(true,new Map(store));
  reload.render(reload.game.resume(JSON.parse(store.get(log.SAVE))));
  assert.doesNotMatch(reload.realm.document.getElementById('app').innerHTML,/family-discovery/);
  press('panel','ui');
  assert.doesNotMatch(app.innerHTML,/family-discovery/);
  const page = app.innerHTML.split('data-page="families"')[1].split('</article>')[0];
  assert.match(page,/Mandate · triangle.*2 of 3/s);
  assert.match(page,/Continuity Governor/);
  assert.match(page,/Compliance Cortex/);
  assert.doesNotMatch(page,/Yield|Leveraged Eye|Circle|Severance Clutch|The voice/);
  const next = presentation(true,store);
  const body = next.game.newRun(7,{layout:24,runs:2});
  assert.equal(next.render(body).parts.find(p=>p.id==='governor').sign,'triangle');
});

test('family discovery and the notebook agree on the remaining use and respect earlier unlocks', () => {
  const {realm,game,data} = presentation('atlas');
  const {banner,guide,discover} = realm.PLEB_FAMILIES;
  for (const [reward,[first,second]] of Object.entries(realm.PLEB_CHANNEL.originals)) {
    const opening = game.newRun(7,{layout:24});
    const family = data.PARTS[reward].family;
    const k = {};
    opening.parts = [{id:first},{id:second}];
    opening.way.count[first] = {used:2};
    discover(k,opening,true);
    assert.deepEqual(k,{});
    const s = game.newRun(7,{layout:24,runs:1,way:opening.way});
    s.parts = [{id:first},{id:second}];
    discover(k,s,true);
    const notice = () => banner([family],s,()=>'',String);
    const hint = 'Use the ' + data.PARTS[second].name + ' to earn the third part.';
    assert.ok(notice().includes(hint));
    assert.ok(guide(k,null,String,s).includes(hint));
    assert.ok(!notice().includes(data.PARTS[reward].name));
    s.way.count[second] = {used:1};
    realm.PLEB_CHANNEL.earnParts(s);
    assert.ok(notice().includes(data.PARTS[reward].name + ' is available'));
    assert.doesNotMatch(notice(),/to earn/);
    s.parts[1].id = reward;
    assert.doesNotMatch(notice(),/to earn|is available/);
  }
});

test('a starting pair stays hidden in Body 1 with or without guidance', () => {
  for (const cmd of ['heap','full']) {
    const {app,press} = practiceHUD(s => {
      s.intro = 'parts';
      s.parts[2].id = 'cortex';
    },'atlas');
    assert.doesNotMatch(app.innerHTML,/family-discovery/);
    press(cmd,'ui');
    assert.doesNotMatch(app.innerHTML,/sign-box|family-discovery/);
    press('get:0');
    assert.doesNotMatch(app.innerHTML,/family-discovery/);
  }
});

test('separate sightings, duplicate copies, old heap records and guidance cannot reveal signs', () => {
  const {game,realm} = presentation(true);
  const {discover,guide,known} = realm.PLEB_FAMILIES;
  const k = {pins:['question:families'],families:{Yield:{family:'Yield',thought:'Earlier note'}},
    familyParts:{Yield:['eye','tender']}};
  const s = game.newRun(7,{layout:24,runs:1});
  s.parts.push({...s.parts[0],id:'tender',uid:4,shown:false});
  for (const sample of [{intro:'wake'},{intro:'parts'},{practice:true}]) discover(k,{...s,...sample},true);
  assert.ok(!known(k,'Yield'));
  s.parts.pop();
  discover(k,s,true);
  const next = game.newRun(7,{layout:24,runs:2});
  next.parts[0].id='tender';
  next.parts.push({...next.parts[0],uid:4,shown:false});
  next.way.count.eye.used=1;
  next.way.count.tender={taken:2,used:1};
  next.way.channel.laterParts.clutch={body:2};
  discover(k,next,true);
  assert.ok(!known(k,'Yield'));
  assert.equal(k.questionUpdates,undefined);
  assert.doesNotMatch(guide(k,null,String,next),/circle|Leveraged Eye|Yield/);
  next.parts.push({...next.parts[0],id:'eye',uid:5,shown:false});
  discover(k,next,true);
  assert.ok(known(k,'Yield'));
  assert.equal(k.families.Yield.thought,'Earlier note');
  assert.ok(k.questionUpdates.families.road);
  assert.match(guide(k,null,String,next),/Severance Clutch is available/);
  delete k.questionUpdates;
  discover(k,next,true);
  assert.equal(k.questionUpdates,undefined);
  next.way.count.clutch={offered:1};
  discover(k,next,true);
  assert.match(guide(k,null,String,next),/Yield · circle.*Complete.*Leveraged Eye.*Tender Engine.*Severance Clutch/s);
  assert.ok(k.questionUpdates.families.road);
});

test('after a finished reading only the notebook offers replay in a later body', () => {
  const {app,press,store,log} = practiceHUD((s,E,realm) => {
    realm.PLEB_CONNECTED.introduce(s.way.channel);
    const story = s.way.channel.connected;
    story.due = null;
    story.finished = true;
    story.log = [{id:'opening',role:'voice',body:1,text:'Earlier exchange'}];
    story.body = s.way.channel.body - 1;
  },'atlas');
  assert.doesNotMatch(app.innerHTML,/presence voice/);
  press('panel','ui');
  assert.match(app.innerHTML,/data-ui="revisit-atlas"/);
  assert.doesNotMatch(app.innerHTML,/Earlier exchange|Our conversation|data-page="conversation"/);
  press('revisit-atlas','ui');
  assert.match(app.innerHTML,/data-atlas-line="opening"/);
  assert.match(app.innerHTML,/data-atlas-choice="worth"/);
  assert.equal(JSON.parse(store.get(log.SAVE)).way.channel.connected.log[0].text,'Earlier exchange');
  press('chat','ui');
  assert.match(app.innerHTML,/presence voice/);
});

test('an early boon targets a familiar part without exposing its sign or teaching its family', () => {
  let confirmation;
  const {app,press,store,log} = practiceHUD((s,E,realm) => {
    realm.confirm = msg => {confirmation=msg; return true;};
    s.way.held.mask = true;
    s.way.channel.talk.held = [0];
  },'atlas');
  assert.doesNotMatch(app.innerHTML,/presence voice/);
  press('panel','ui');
  assert.match(app.innerHTML,/data-ui="boons"/);
  press('boons','ui');
  assert.match(app.innerHTML,/encounter boons/);
  assert.doesNotMatch(app.innerHTML,/presence voice|data-atlas-line/);
  const award = app.innerHTML.split('class="award"')[1].split('</details>')[0];
  assert.match(award, /Assign to Leveraged Eye/);
  assert.doesNotMatch(award, /Assign to circle|Yield|Mandate|class="sign"/);
  press(award.match(/data-key="(assign:[^"]+)" aria-label="Assign to Leveraged Eye"/)[1]);
  assert.match(confirmation,/family of Leveraged Eye/);
  assert.doesNotMatch(confirmation,/circle|Yield/);
  assert.match(app.innerHTML,/Mask · Active/);
  assert.match(app.innerHTML,/class="change boon-effect"/);
  assert.doesNotMatch(app.innerHTML,/sign-box|class="sign"/);
  assert.equal(JSON.parse(store.get(log.SAVE)).way.boons.Yield,'mask');
});

test('the assistant shows a newly earned place separately from one the current body can use', () => {
  const {game,realm,run} = presentation(true);
  run('journey/guide');
  const {milestone} = realm.PLEB_GUIDE;
  for (const [count,eligible] of [[4,3],[4,4],[5,4],[5,5]]) {
    const s = game.newRun(7,{layout:24});
    s.step = count === 4 ? 1 : 3;
    s.schedule[count === 4 ? 0 : 1] = 'stress';
    s.way.channel.eligible = s.way.channel.unlocked = eligible;
    s.doses = ['insulation'];
    game.apply(s,{type:'leave'});
    game.apply(s,{type:'begin'});
    s.test.turn = s.test.turns;
    s.test.quotes = [11,12,14];
    s.parts[0].temp = 18;
    s.test.face = 0;
    s.test.aim = s.parts[1].uid;
    assert.equal(milestone(s), undefined);
    for (const key of ['dose:0','hold','end']) game.apply(s,game.legalActions(s).find(a => a.key === key));
    assert.ok(s.test.result.pass);
    assert.deepEqual({...milestone(s)}, {count,usable:eligible === count});
    assert.equal(game.slotsOf(s),eligible);
    assert.equal(milestone({...s,practice:true}), undefined);
    assert.equal(milestone({...s,step:2}), undefined);
    s.test.result.pass = false;
    assert.equal(milestone(s), undefined);
  }
});

test('an assistant follow-up marks the pinned subject once and survives opening the index', () => {
  const {app, press, log, store} = practiceHUD(() => {});
  const key = log.PREFIX + 'known';
  const read = () => JSON.parse(store.get(key));
  press('assistant','ui');
  press('ask','ui',{topic:'name'});
  assert.equal(read().questionUpdates,undefined);
  const pins = ['part:eye','question:name'];
  store.set(key,JSON.stringify({...read(),pins}));
  press('ask','ui',{topic:'job'});
  assert.deepEqual(read().questionUpdates,{name:{system:true}});
  assert.match(app.innerHTML,/data-ui="recall"[^<]*<i class="dot pin-alert"/);
  press('chat','ui');
  press('panel','ui');
  assert.match(app.innerHTML,/data-updates="name"/);
  assert.match(app.innerHTML,/Assistant<span class="added">New/);
  assert.deepEqual(read().questionUpdates,{name:{system:true}});
  press('close','ui');
  store.set(key,JSON.stringify({...read(),questionUpdates:{}}));
  press('assistant','ui');
  assert.doesNotMatch(app.innerHTML,/pin-alert/);
  assert.deepEqual(read().questionUpdates,{});
});

test('the voice can add to a pinned question without losing the opening line or flagging unrelated pins', () => {
  const {app,press,log,store} = fallenVisitorHUD();
  const key = log.PREFIX + 'known';
  const read = () => JSON.parse(store.get(key));
  press('assistant','ui');
  press('ask','ui',{topic:'stay'});
  press('ask','ui',{topic:'promise'});
  press('chat','ui');
  store.set(key,JSON.stringify({...read(),pins:['question:memory','question:care']}));
  press('voice','ui');
  assert.equal(read().questionUpdates,undefined);
  store.set(key,JSON.stringify({...read(),pins:[...read().pins,'question:heard']}));
  press('reply:0:0:2');
  assert.deepEqual(read().questionUpdates,{memory:{signal:true}});
  press('recall','ui');
  const page = app.innerHTML.split('data-page="memory"')[1].split('</article>')[0];
  assert.match(page,/The voice[^<]*<span class="added">New/);
  assert.ok(page.indexOf('account signal') < page.indexOf('account system'));
  assert.match(app.innerHTML,/data-page="heard".*Your body stopped/s);
});

test('pinned questions keep distinct road evidence and clear independently across bodies', () => {
  const {game,realm} = presentation(true);
  const {setPins,badge} = realm.PLEB_NOTEBOOK;
  const s = game.newRun(7,{layout:24});
  const k = {seen:{},pins:['question:name','question:parts','part:eye']};
  const act = match => realm.PLEB_JOURNAL.record(s,game.legalActions(s).find(match),k);
  act(a => a.key === 'get:0');
  assert.equal(k.questionUpdates.name,undefined);
  assert.equal(k.questionUpdates.parts.road,true);
  act(a => a.type === 'leave');
  act(a => a.type === 'swap' && a.target === s.parts[1].uid);
  assert.equal(k.questionUpdates.name.road,true);
  assert.match(k.roadNotes.name.same.text,/Compliance Cortex replaced Continuity Governor.*still calls me/);
  assert.equal(k.roadNotes.name.same.where,'Body 1 · Test 1');
  assert.deepEqual(Object.keys(k.roadNotes.parts),['reserve','swap']);
  setPins(k,k.pins,'name');
  assert.match(badge(k),/pin-alert/);
  assert.equal(k.questionUpdates.name,undefined);
  setPins(k,k.pins.filter(key => key !== 'question:parts'));
  assert.equal(badge(k),'');
  setPins(k,['question:parts',...k.pins]);
  const next = game.newRun(7,{layout:24,runs:1});
  realm.PLEB_JOURNAL.record(next,game.legalActions(next).find(a => a.key === 'get:0'),k);
  assert.equal(badge(k),'');
  const page = realm.PLEB_KNOWLEDGE.html(next,k,String,realm.PLEB_ICON);
  assert.match(page,/Earlier observations/);
  assert.doesNotMatch(page,/class="added"/);
});

test('a pinned road question is only available to the assistant and never interrupts a Voice visit', () => {
  const {app,press,store,log} = practiceHUD((s,E,realm) => {
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.test.turn = 3;
    s.test.quotes = [11,12,14];
    s.test.target = 18;
    s.test.face = 0;
    realm.PLEB_JOURNAL.record(s,{type:'hold'});
  });
  const key = log.PREFIX + 'known';
  const known = () => JSON.parse(store.get(key));
  const ask = () => press('road-ask','ui',{topic:'choice',kind:'hold'});
  store.set(key,JSON.stringify({...known(),pins:['question:choice']}));
  press('end');
  const before = store.get(log.SAVE);
  assert.match(app.innerHTML,/assistant-review/);
  assert.match(app.innerHTML,/I held. Why did the check still come/);
  assert.equal(JSON.parse(before).way.channel.pending.read,false);
  ask();
  assert.match(app.innerHTML,/Hold tells me you’ve finished choosing/);
  assert.doesNotMatch(app.innerHTML,/assistant-review|data-ui="road-ask"/);
  assert.equal(store.get(log.SAVE),before);
  assert.deepEqual(Object.keys(known().roadNotes.choice.hold.answers),['assistant']);
  press('road-back','ui');
  assert.match(app.innerHTML,/assistant-review/);
  assert.doesNotMatch(app.innerHTML,/data-ui="road-ask"/);
  press('chat','ui');
  press('assistant','ui');
  assert.doesNotMatch(app.innerHTML,/data-ui="road-ask"/);
  press('chat','ui');
  press('voice','ui');
  const pending = store.get(log.SAVE);
  const replies = () => app.innerHTML.match(/data-key="reply:[^"]+"/g);
  const menu = replies();
  assert.equal(menu.length,4);
  assert.doesNotMatch(app.innerHTML,/data-ui="road-ask"|Other questions/);
  ask();
  assert.equal(store.get(log.SAVE),pending);
  assert.deepEqual(Object.keys(known().roadNotes.choice.hold.answers),['assistant']);
  assert.deepEqual(replies(),menu);
  assert.doesNotMatch(app.innerHTML,/data-ui="road-ask"/);
  press('reply:0:0:0');
  assert.equal(JSON.parse(store.get(log.SAVE)).way.channel.pending.steps.length,1);
  press('recall','ui');
  const page = app.innerHTML.split('data-page="choice"')[1].split('</article>')[0];
  assert.match(page,/I held.*Hold tells me/s);
  assert.doesNotMatch(page,/Before you pressed Hold/);
  assert.match(page,/How much of a choice is mine/);
});

test('reading a pin keeps the opportunity to ask, with session-specific wording from the assistant', () => {
  const {game,realm} = presentation(true);
  const s = game.newRun(7,{layout:24});
  const book = realm.PLEB_NOTEBOOK;
  const talk = realm.PLEB_ROAD_TALK;
  const k = {seen:{},pins:['part:eye','question:name','question:parts']};
  const act = match => realm.PLEB_JOURNAL.record(s,game.legalActions(s).find(match),k);
  assert.equal(talk.choices(s,k,'assistant').length,0);
  act(a => a.key === 'get:0');
  act(a => a.type === 'leave');
  act(a => a.type === 'swap' && a.target === s.parts[1].uid);
  book.setPins(k,k.pins,'name');
  book.setPins(k,k.pins,'parts');
  assert.equal(book.badge(k),'');
  const original = JSON.stringify(k);
  const choices = talk.choices(s,k,'assistant');
  assert.equal(choices.length,3);
  assert.match(choices.find(c => c.id === 'name').reply,/Compliance Cortex.*kept my name/);
  assert.equal(JSON.stringify(k),original);
  const next = game.newRun(7,{layout:24,runs:1});
  const loaded = JSON.parse(original);
  const name = talk.ask(next,loaded,'assistant','name','same');
  assert.match(name.reply,/Could I change parts/);
  assert.doesNotMatch(name.text,/Cortex|previous|last body/i);
  assert.equal(talk.ask(next,loaded,'assistant','name','same'),undefined);
  assert.match(book.badge(loaded),/pin-alert/);
  assert.equal(loaded.questionUpdates.parts,undefined);
  book.setPins(loaded,['part:eye','question:parts']);
  assert.equal(talk.ask(next,loaded,'voice','name','same'),undefined);
  assert.equal(book.badge(loaded),'');
  book.setPins(loaded,k.pins);
  assert.equal(talk.ask(next,loaded,'assistant','name','same'),undefined);
  assert.equal(talk.ask(next,loaded,'voice','name','same'),undefined);
  assert.equal(talk.choices(next,loaded,'voice').length,0);
  assert.equal(talk.choices({...s,practice:true},k,'assistant').length,0);
  assert.equal(talk.ask(next,loaded,'voice','name','changed'),undefined);
  assert.equal(loaded.assistantThread,undefined);
  assert.equal(loaded.assistantQuestions,undefined);
});

test('older road observations work without a session, and only heard answers appear in the notebook', () => {
  const {game,realm} = presentation(true);
  const s = game.newRun(7,{layout:24});
  const k = {seen:{}, pins:['question:parts'], roadNotes:{parts:{
    reserve:{where:'Body 1 · Step 1',text:'A part went into reserve.'},
    swap:{where:'Body 1 · Test 1',text:'A part replaced another.'}
  }}};
  const talk = realm.PLEB_ROAD_TALK;
  const page = () => realm.PLEB_KNOWLEDGE.html(s,k,String,realm.PLEB_ICON);
  assert.doesNotMatch(page(),/I like a spare|What did I gain/);
  assert.equal(talk.ask(s,k,'voice','parts','reserve'),undefined);
  k.roadNotes.parts.reserve.answers = {voice:{text:'A choice you didn’t have before.'}};
  assert.match(page(),/choice you didn’t have before/);
  assert.doesNotMatch(page(),/I like a spare/);
  const answer = talk.ask(s,k,'assistant','parts','reserve');
  assert.match(answer.text,/I like a spare/);
  const notes = page().split('data-page="parts"')[1].split('</article>')[0];
  assert.match(notes,/went into reserve.*choice you didn’t have before.*I like a spare.*Earlier observations/s);
  assert.equal(talk.choices(s,k,'assistant').length,1);
  assert.equal(talk.choices(s,k,'voice').length,0);
});

test('the Bud can spend its once-per-test action on one point while another part needs healing', () => {
  const {app,store,press,log} = practiceHUD((s,E) => {
    s.parts[1].id='bud';
    s.parts[1].max=s.parts[1].cond=3;
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.parts[0].cond--;
    s.parts[2].cond--;
    s.test.aim=2;
  });
  press('rest:2');
  press('1','pick');
  assert.match(app.innerHTML,/finish-heal/);
  press('finish-heal','ui');
  const {parts} = JSON.parse(store.get(log.SAVE));
  assert.equal(parts[0].cond,parts[0].max);
  assert.equal(parts[2].cond,parts[2].max-1);
  assert.ok(parts[1].once);
});

test('choosing an unnamed sign changes printed worth on this body and the next', () => {
  const {game,realm,data}=presentation(true);
  const s=game.newRun(7,{layout:24});
  s.way.held.mask=true;
  s.way.channel.talk.held=[0];
  const action=game.legalActions(s).find(a=>a.type==='assign' && a.track===0 && game.FAMILY_IDS[a.i]==='Yield');
  assert.ok(action);
  game.apply(s,action);
  const k={};
  for (const body of [s,game.newRun(7,{layout:24,runs:1,way:s.way})]) {
    const eye=body.parts.find(p=>p.id==='eye');
    assert.equal(eye.boon,'mask');
    assert.equal(game.baseValue(eye),data.PARTS.eye.value*data.BOONS.mask.times);
    assert.equal(realm.PLEB_FAMILIES.known(k,'Yield'),false);
  }
});

test('payments and purchases show actual changes, leaving the result payout to its own animation', () => {
  const {game,realm,run}=presentation(true);
  run('journey/guide');
  const {balances,changes}=realm.PLEB_GUIDE;
  const s=game.newRun(7,{layout:24});
  const before=balances(s);
  s.bills.debt++;
  s.bills.offload++;
  assert.deepEqual(Array.from(changes(before,s),m=>m.text),['+1 Debt','+1 Offload']);
  const charged=balances(s);
  s.bills.offload--;
  s.credit-=3;
  assert.deepEqual(Array.from(changes(charged,s),m=>m.text),['−1 Offload','−3 Credit']);
  const paid=balances(s);
  s.doses.push('insulation');
  s.credit-=2;
  assert.deepEqual(Array.from(changes(paid,s),m=>m.text),['+ Insulation','−2 Credit']);
  s.test={result:{pass:true}};
  const ended=balances(s);
  s.credit+=4;
  assert.equal(changes(ended,s).length,0);
});

test('a new thought marks the notebook until it is opened, even with no pins', () => {
  const {app,press}=practiceHUD(()=>{});
  press('assistant','ui');
  press('ask','ui',{topic:'name'});
  press('chat','ui');
  assert.match(app.innerHTML,/New discovery/);
  press('panel','ui');
  assert.match(app.innerHTML,/book-name/);
  press('close','ui');
  assert.doesNotMatch(app.innerHTML,/New discovery/);
});

test('the notebook distinguishes a family goal, the earned part and an actual encounter',()=>{
  const {realm,game}=presentation(true);
  const s=game.newRun(7,{layout:24,runs:1});
  const k={seen:{}};
  const K=realm.PLEB_KNOWLEDGE;
  const page=()=>K.html(s,k,String,String);
  s.way.count.tender={used:1};
  s.parts.push({...s.parts[0],id:'tender',uid:4,shown:false});
  K.remember(k,s,true);
  assert.match(page(),/Use the Leveraged Eye to earn the third part/);
  assert.doesNotMatch(page(),/Severance Clutch/);
  game.apply(s,{type:'leave'});
  game.apply(s,{type:'begin'});
  game.apply(s,game.legalActions(s).find(a=>a.type==='work'));
  s.way.channel.laterParts.vault={body:1,track:'ghost'};
  K.remember(k,s,true);
  const list=page().split('class="available-parts"')[1].split('</ul>')[0];
  assert.match(list,/Severance Clutch.*Yield/);
  assert.match(list,/Pharmacopeia Vault/);
  assert.doesNotMatch(list,/Ghost track|Transit Joint/);
  assert.match(page(),/Severance Clutch is available/);
  assert.deepEqual([...k.familyParts.Yield],['eye','tender']);
  delete k.notebookFresh;
  K.remember(k,s,true);
  assert.ok(!k.notebookFresh);
});

test('the journey notebook starts with a practical question and waits for real encounters', () => {
  const {realm,game,data} = presentation(true);
  const book = realm.PLEB_KNOWLEDGE;
  const s = game.newRun(7,{layout:24});
  const k = {seen:{}};
  const page = () => book.html(s,k,String,realm.PLEB_ICON,[]);
  book.remember(k,s);
  const opening = page();
  const home = opening.split('data-page="home"')[1].split('</article>')[0];
  assert.match(home,/Which parts count.*My body.*The road/s);
  assert.doesNotMatch(home,/Questions|My path|Tracks|The voice|Forget everything/);
  assert.doesNotMatch(opening,/class="canvas"|class="scrap|data-fact="big:|data-fact="market"|data-fact="checks"/);
  const variant = s.schedule[0];
  assert.ok(k.seen['big:'+variant]); // The shared rules preview it on the first road.
  game.apply(s,{type:'leave'});
  game.apply(s,{type:'begin'});
  assert.match(page(),/Turn order/);
  assert.match(page(),/data-fact="checks"/);
  const next = game.newRun(7,{layout:24});
  next.step = 1;
  game.apply(next,{type:'leave'});
  book.remember(k,next);
  assert.equal(k.visitedTests[variant],true);
  assert.ok(page().includes(data.TESTS[variant].name));
  assert.equal(page().match(/data-fact="big:/g).length,1);
});

test('the notebook can retain a part without putting it into the next body or identifying its family', () => {
  const {realm, game} = presentation(true);
  const s = game.newRun(7,{layout:24,runs:2});
  const k = {seen:{},pins:['part:membrane','question:name']};
  const snapshot = JSON.stringify([s,k]);
  const notes = realm.PLEB_KNOWLEDGE.html(s,k,String,realm.PLEB_ICON);
  const body = notes.split('data-page="body"')[1].split('</article>')[0];
  assert.match(body,/Pinned parts and doses.*Reciprocal Membrane/s);
  assert.doesNotMatch(body.split('Pinned parts and doses')[0],/Reciprocal Membrane/);
  assert.doesNotMatch(body,/Family · Mutual/);
  assert.match(body,/data-keep="part:membrane"[^>]*aria-pressed="true"/);
  assert.equal(JSON.stringify([s,k]),snapshot);
  k.pins = [];
  assert.doesNotMatch(realm.PLEB_KNOWLEDGE.html(s,k,String,String),/Reciprocal Membrane/);
});

test('conversation topics join the two accounts of a name only after the player makes the connection', () => {
  const {game, realm} = presentation(true);
  const {greet, ask} = realm.PLEB_ENCOUNTERS;
  const k = {seen:{}};
  const s = game.newRun(7, {layout:24});
  const map = () => realm.PLEB_KNOWLEDGE.html(s, k, String, String);
  assert.doesNotMatch(map(), /latest-thought|data-pin="signal"/);
  ask(k,s,ask(k,s,greet(s,k),'name'),'job');
  s.doses = ['insulation'];
  game.apply(s, {type:'leave'});
  game.apply(s, {type:'begin'});
  s.bills.load = game.billLimit(s) - 1;
  game.apply(s, game.legalActions(s).find(a => a.type === 'dose'));
  assert.match(map(), /If I change my work/);
  assert.doesNotMatch(map(), /Both voices|Your body stopped/);
  const action = (type, id) => game.apply(s, game.legalActions(s).find(a => a.type === type && (id == null || a.id === id)));
  action('read');
  assert.match(map(), /Your body stopped/);
  assert.doesNotMatch(map(), /Both voices|The one whose name is on the result/);
  action('reply', 0);
  action('reply', 2);
  const before = JSON.stringify([s,k]);
  const notes = map();
  assert.equal(JSON.stringify([s,k]), before);
  assert.match(notes, /Who gets to decide what a name means/);
  assert.equal(notes.match(/class="paired-mark"/g).length, 1);
  const sheet = notes.split('data-page="name"')[1].split('</article>')[0];
  assert.match(sheet, /class="account system"/);
  assert.match(sheet, /what the assistant thinks it can count on me to be/);
  assert.match(sheet, /When I tried to name the voice/);
  assert.doesNotMatch(sheet, /What we said|Earlier on this subject|It watched you work|<blockquote/);
  assert.match(sheet, /data-clue="name"/);
  assert.doesNotMatch(notes, /My path|I chose to come over to you|Only my final answer/);
});

test('the latest thought follows the last speaker and path links lead to completed exchanges', () => {
  const {app, press, log, store} = fallenVisitorHUD();
  press('voice','ui');
  press('reply:0:0:0');
  press('later:0:1:');
  press('assistant','ui');
  assert.doesNotMatch(app.innerHTML,/data-topic="voice:/);
  press('chat','ui');
  press('new','ui');
  press('voice','ui');
  press('reply:0:1:2');
  press('reply:0:2:3');
  press('recall','ui');
  assert.match(app.innerHTML, /latest-thought" data-thought="choice"/);
  assert.match(app.innerHTML, /That choice came before any of the replies/);
  assert.match(app.innerHTML, /data-source-visit="1"/);
  press('close','ui');
  press('assistant','ui');
  press('ask','ui',{topic:'heap'});
  const before = store.get(log.SAVE);
  press('recall','ui');
  assert.match(app.innerHTML, /latest-thought" data-thought="parts"/);
  assert.match(app.innerHTML, /data-page="choice"/);
  assert.equal(store.get(log.SAVE),before);
});

test('the voice challenges only a statement already heard and keeps the same options after a pause', () => {
  const control = fallenVisitorHUD();
  const heard = fallenVisitorHUD();
  const saved = h => JSON.parse(h.store.get(h.log.SAVE));
  const known = h => JSON.parse(h.store.get(h.log.PREFIX + 'known'));
  heard.press('assistant','ui');
  heard.press('chat','ui');
  for (const h of [control, heard]) {
    h.press('voice','ui');
    h.press('reply:0:0:0');
  }
  assert.deepEqual(saved(heard).way.channel.pending, saved(control).way.channel.pending);
  assert.match(heard.app.innerHTML, /expected you to live up to that name/);
  assert.doesNotMatch(control.app.innerHTML, /expected you to live up to that name/);
  assert.equal(known(control).challenges, undefined);
  for (const h of [control, heard]) {
    h.press('later:0:1:');
    h.press('assistant','ui');
    h.press('chat','ui');
    assert.doesNotMatch(h.app.innerHTML, /presence voice/);
    h.press('new','ui');
    h.press('voice','ui');
    assert.match(h.app.innerHTML, /What name would it give me/);
    assert.doesNotMatch(h.app.innerHTML, /expected you to live up to that name/);
  }
  assert.deepEqual(saved(heard).way.channel.pending.menu, saved(control).way.channel.pending.menu);
  for (const h of [control, heard]) {
    h.press('reply:0:1:2');
    h.press('reply:0:2:3');
    h.press('recall','ui');
  }
  assert.deepEqual(saved(heard).way.channel.talk, saved(control).way.channel.talk);
  assert.doesNotMatch(control.app.innerHTML, /data-questioned|path-comparison/);
  assert.match(heard.app.innerHTML, /data-origin="0"/);
  assert.match(heard.app.innerHTML, /data-question="0"/);
  assert.match(heard.app.innerHTML, /Compare with the assistant/);
  assert.equal(known(heard).challenges[1].earlier.id, 'designation');
});

test('the visitor questions the offer of a tag on the same notebook page as the request', () => {
  const {app,press} = fallenVisitorHUD();
  press('assistant','ui');
  press('ask','ui',{topic:'stay'});
  press('ask','ui',{topic:'promise'});
  press('chat','ui');
  press('voice','ui');
  press('reply:0:0:2');
  assert.match(app.innerHTML,/what it left out/);
  assert.doesNotMatch(app.innerHTML,/What did you notice when the count stopped/);
  press('recall','ui');
  const page = app.innerHTML.split('data-page="memory"')[1].split('</article>')[0];
  assert.match(page,/I asked the assistant to remember me/);
  assert.match(page,/Did it ever say it would remember me/);
  assert.doesNotMatch(app.innerHTML,/Getting out|to escape|both get out|I promise/);
});

test('a visitor reply never adds a confrontation to the assistant or unlocks a paused conversation', () => {
  const {app, press, log, store} = fallenVisitorHUD();
  press('assistant','ui');
  press('chat','ui');
  press('voice','ui');
  press('reply:0:0:0');
  press('later:0:1:');
  const pending = () => JSON.parse(store.get(log.SAVE)).way.channel.pending;
  const before = pending();
  press('assistant','ui');
  assert.match(app.innerHTML,/data-topic="loss"/);
  assert.doesNotMatch(app.innerHTML,/data-topic="voice:|data-ui="tell"/);
  press('ask','ui',{topic:'voice:idle'});
  assert.deepEqual(pending(),before);
  assert.doesNotMatch(store.get(log.PREFIX + 'known'),/voice:idle/);
  press('chat','ui');
  assert.doesNotMatch(app.innerHTML,/presence voice/);
  press('new','ui');
  press('voice','ui');
  assert.match(app.innerHTML,/What name would it give me/);
  assert.doesNotMatch(app.innerHTML,/data-ui="tell"/);
  assert.deepEqual(pending().menu,before.menu);
});

test('settlement brings the shell forward for the recap and leaves the visitor unread', () => {
  const {app,press,log,store} = practiceHUD((s,E) => {
    E.apply(s,{type:'leave'});
    E.apply(s,{type:'begin'});
    s.test.turn = 3;
    s.test.quotes = [11,12,14];
    s.test.target = 18;
    s.test.face = 0;
    E.apply(s,{type:'hold'});
  });
  press('end');
  assert.match(app.innerHTML,/class="encounter assistant"/);
  assert.match(app.innerHTML,/class="assistant-review"/);
  const {target,quote} = JSON.parse(store.get(log.SAVE)).test.result;
  assert.ok(app.innerHTML.includes('You fell ' + (target - quote) + ' short of the target.'));
  assert.doesNotMatch(app.innerHTML,/review-again|test-review/);
  const saved = store.get(log.SAVE);
  assert.equal(JSON.parse(saved).way.channel.pending.read,false);
  press('ask','ui',{topic:'stay'});
  assert.match(app.innerHTML,/sit here while I finish/);
  press('chat','ui');
  assert.doesNotMatch(app.innerHTML,/class="encounter /);
  press('assistant','ui');
  assert.match(app.innerHTML,/class="assistant-review"/);
  assert.equal(store.get(log.SAVE),saved);
});

test('only settled scores and turns from this run follow the assistant to its next recap', () => {
  const {game,realm} = presentation(true);
  const {record} = realm.PLEB_JOURNAL;
  const s = game.newRun(7, {layout:24});
  game.apply(s,{type:'leave'});
  game.apply(s,{type:'begin'});
  s.test.turn = 3;
  s.test.quotes = [11,12,14];
  s.parts[0].temp = 4;
  s.test.face = 0;
  for (const type of ['hold','end-turn']) record(s,{type},null);
  const result = s.test.result;
  assert.ok(result.pass);
  const {greet,ask} = realm.PLEB_ENCOUNTERS;
  const k = {};
  const recap = greet(s,k);
  assert.match(recap.speech,/You passed.*first big test/);
  assert.doesNotMatch(recap.speech,/\d|pencil|digit/);
  const followup = ask(k,s,recap,'passed');
  assert.match(followup.speech,/Enough to pass/);
  assert.doesNotMatch(followup.speech,/\d/);
  assert.equal(s.pastTests,undefined);
  record(s,{type:'continue'},null);
  const [past] = s.pastTests;
  assert.equal(past.step,0);
  assert.equal(past.result.quote,result.quote);
  assert.ok(past.review[3]);
  assert.equal(past.market,undefined);
  assert.equal(past.aim,undefined);
  const next = game.newRun(7,{runs:1,way:s.way,bodies:[]});
  assert.equal(next.pastTests,undefined);
});

test('My path preserves an earlier assistant quote across bodies even after another answer replaces the topic', () => {
  const {game,realm} = presentation(true);
  const {ask,greet,respond} = realm.PLEB_ENCOUNTERS;
  const k = {seen:{}};
  const s = game.newRun(7, {layout:101});
  const first = ask(k,s,ask(k,s,greet(s,k),'name'),'job');
  s.doses = ['insulation'];
  game.apply(s, {type:'leave'});
  game.apply(s, {type:'begin'});
  s.bills.load = game.billLimit(s) - 1;
  game.apply(s, game.legalActions(s).find(a => a.type === 'dose'));
  const next = game.newRun(7,{runs:1,way:s.way,bodies:s.bodies});
  const map = () => realm.PLEB_KNOWLEDGE.html(next, JSON.parse(JSON.stringify(k)), String, String);
  assert.doesNotMatch(map(), /data-questioned|if you stopped working/);
  for (const type of ['read','reply']) {
    game.apply(next,game.legalActions(next).find(a => a.type === type && (type === 'read' || a.id === 0)));
  }
  const saved = JSON.stringify(next);
  respond(k,next);
  assert.equal(k.challenges[1].earlier.text, first.speech);
  assert.equal(k.challenges[1].earlier.after, 0);
  ask(k,next,{said:[], options:[{id:'different'}]},'different');
  assert.equal(k.assistant['Your name'].id,'different');
  const notes = JSON.stringify(k);
  const chart = map().split('class="my-path"')[1];
  assert.match(chart, /Assistant · Body 1 · Step 1/);
  assert.match(chart, /The voice · Body 2/);
  assert.ok(chart.includes(first.speech));
  assert.match(chart, /if you stopped working/);
  assert.match(chart, /earn the right to be looked after/);
  assert.equal(JSON.stringify(k),notes);
  assert.equal(JSON.stringify(next),saved);
  assert.equal(next.way.channel.talk.counts[0],1);
});

test('My path draws chosen replies across bodies and anchors an explicit join to the earlier Glitch answer', () => {
  const {game, realm} = presentation(true);
  const s = game.newRun(7, {layout:101});
  const c = s.way.channel, channel = realm.PLEB_CHANNEL;
  const map = () => realm.PLEB_KNOWLEDGE.html(s, {seen:{}}, String, String);
  // Replay the fixed connection example from channel.test through its public
  // dialogue choices. No test outcomes or unseen branches go into the chart.
  const exchange = (body, prompt, choices) => {
    c.body = body + 6;
    c.pending = {prompt:game.line('prompt.' + prompt), plan:realm.PLEB_DIALOGUE.deal(c.talk,101,c.talk.held.length ? 3 : 2),
      steps:[], replies:[], replyBodies:[], sent:'Body ' + c.body, source:{text:'Test'}};
    const act = (type, id) => channel.apply(s.way,channel.actions(c).find(a => a.type === type && (id == null || a.id === id)));
    act('read');
    for (const id of choices) act('reply',id);
  };
  assert.doesNotMatch(map(), /class="open-path"/);
  exchange(1,'fall.0',[0]);
  assert.doesNotMatch(map(), /Ghost|Glitch|Occult/);
  exchange(2,'fall.1',[2,1]);
  exchange(3,'fall.2',[1,0]);
  exchange(4,'fall.limit',[2]);
  const counts = [...c.talk.counts];
  assert.doesNotMatch(map(), /class="tie"|Occult/);
  exchange(5,'growth',[1,3,'link']);
  const before = JSON.stringify(s);
  const html = map();
  assert.equal(JSON.stringify(s), before);
  assert.deepEqual([...c.talk.counts],counts);
  assert.equal(html.match(/data-point="/g).length, 9);
  assert.equal(html.match(/class="tie"/g).length, 1);
  assert.match(html,/class="path-point earned" data-point="4"/);
  assert.match(html,/class="path-point joined" data-point="8"/);
  assert.match(html,/Body 11 · Occult \+ Glitch · Joined · From Body 10/);
  assert.match(html,/data-jump="5">↶ From Body 10 · Glitch/);
  assert.match(html,/data-echo="8"/);
  assert.match(html,/one body does the work and another gets the credit/);
  assert.match(html,/data-source-visit="5"/);
});

test('the visitor keeps reply counts, scoring hints and the result on the map and out of dialogue', () => {
  const {app, press, log, store} = fallenVisitorHUD();
  press('voice', 'ui');
  for (let i = 0; i < 3; i++) {
    if (i === 1) {
      press('later:0:1:');
      press('new','ui');
      press('voice','ui');
    }
    const dialog = app.innerHTML.split('<dialog class="encounter voice"')[1];
    assert.doesNotMatch(dialog, /Reply \d|Final choice|final reply|Advance|Earn boon|Next opening|channel-icon|Fell at test/);
    assert.match(dialog, /Talk later/);
    const key = dialog.match(/data-key="(reply:[^"]+)"/)[1];
    press(key);
  }
  const history = JSON.parse(store.get(log.SAVE)).way.channel.talk.history;
  assert.equal(history.length, 1);
  const dialog = app.innerHTML.split('<dialog class="encounter voice"')[1];
  assert.ok(dialog.includes(history[0].steps.at(-1).selected.text));
  assert.doesNotMatch(dialog, /Talk later|1 \/ 2|outcome|data-key="reply:/);
  press('recall', 'ui');
  assert.match(app.innerHTML, /Glitch · 1 conversation/);
});

test('only the visitor opens a question and the map follows chosen tracks across bodies', () => {
  const {app, press, log, store, opening} = fallenVisitorHUD();
  const saved = () => JSON.parse(store.get(log.SAVE));
  const prompt = opening.way.channel.pending.prompt.text;
  assert.match(app.innerHTML, /presence voice calling/);
  assert.match(app.innerHTML, /aria-label="Unrecognized voice · Listen"/);
  assert.doesNotMatch(app.innerHTML, /class="utterance"/);
  press('assistant','ui');
  assert.equal(saved().way.channel.pending.read, false);
  assert.ok(!app.innerHTML.includes(prompt));
  press('recall','ui');
  assert.doesNotMatch(app.innerHTML, /data-pin="signal"/);
  press('close','ui');
  press('voice','ui');
  assert.ok(app.innerHTML.includes(prompt));
  press('reply:0:0:0');
  assert.match(app.innerHTML, /It named you before/);
  press('later:0:1:');
  assert.equal(saved().way.channel.pending.open, false);
  assert.doesNotMatch(app.innerHTML, /presence voice/);
  const reload = presentation(true,store);
  reload.render(saved());
  assert.doesNotMatch(reload.realm.document.getElementById('app').innerHTML, /presence voice/);
  // Resume using the same synthetic deal with the previous body's saved way.
  const {game, realm, render} = presentation(true,store);
  const next = game.newRun(7,{runs:1, way:saved().way, bodies:saved().bodies});
  const channel = next.way.channel;
  const map = () => realm.PLEB_KNOWLEDGE.html(next, {seen:{}}, String, String);
  assert.match(map(), /Mask · Touched/);
  assert.doesNotMatch(map(), /Glitch|Ghost|Occult|My path/);
  for (const type of ['read','reply','reply']) game.apply(next, game.legalActions(next).find(a => a.type === type));
  assert.equal(channel.pending, null);
  const before = JSON.stringify(next);
  const notes = map();
  assert.equal(JSON.stringify(next),before);
  assert.match(notes, /My path/);
  assert.match(notes, /Body 2 · Glitch/);
  assert.match(notes, /Body 1 · Mask · Explored/);
  assert.match(notes, /data-source-visit="step-0"/);
  assert.equal(notes.match(/data-point="/g).length,3);
  assert.match(notes, /Glitch · 1 conversation/);
  assert.match(notes, /class="account signal"/);
  assert.doesNotMatch(notes, /Ghost · Touched|Occult · Touched|in Messages/);
  render(next);
  assert.doesNotMatch(realm.document.getElementById('app').innerHTML, /presence voice/);
});

test('the visitor follows a chosen idea through a pause and an answer from another track', () => {
  const {app, press, log, store} = fallenVisitorHUD();
  const pending = () => JSON.parse(store.get(log.SAVE)).way.channel.pending;
  press('voice', 'ui');
  press('reply:0:0:0');
  assert.match(app.innerHTML, /Back to the road/);
  assert.doesNotMatch(app.innerHTML, /What name would it give me|My witness|data-key="reply:|data-ui="family"/);
  const menu = pending().menu;
  assert.equal(menu.find(m => m.id === 2).line.text, 'Another test. You give me a list of answers to choose from.');
  press('reply:0:1:2');
  assert.equal(pending().steps.length,1);
  press('later:0:1:');
  press('voice', 'ui');
  assert.doesNotMatch(app.innerHTML,/encounter voice/);
  press('new','ui');
  assert.match(app.innerHTML,/aria-label="Unrecognized voice · Continue"/);
  press('voice','ui');
  assert.match(app.innerHTML, /What name would it give me\?/);
  assert.match(app.innerHTML, /My witness\./);
  assert.doesNotMatch(app.innerHTML, /It watched you work/);
  assert.deepEqual(pending().menu, menu);
  press('reply:0:1:2');
  assert.match(app.innerHTML, /I can see why it feels that way.*How much say do you have/);
  assert.match(app.innerHTML, /I chose to come over to you\./);
  press('reply:0:2:3');
  assert.match(app.innerHTML, /That’s the choice I was hoping you’d mention\./);
  press('recall', 'ui');
  assert.doesNotMatch(app.innerHTML, /That’s the choice I was hoping you’d mention\./);
  assert.match(app.innerHTML, /That choice came before any of the replies/);
  assert.match(app.innerHTML, /Occult · 1 conversation/);
});

test('the visitor recalls an actual exchange before raising the purpose of tests and the possibility of leaving', () => {
  const {game, realm} = presentation(true);
  const line = realm.PLEB_LINE;
  const history = [];
  function contact(n, event, test) {
    const body = 'Body ' + n;
    const prompt = line.opening(game.line('prompt.' + event),history,body,test);
    const h = {answered:body, prompt, steps:[]};
    for (const choice of [3,3,3]) {
      const selected = line.reply(h,{id:choice,line:{id:'saved.id'}});
      h.steps.push({choice,selected,body});
    }
    history.push(h);
    return prompt;
  }
  const first = contact(1,'fall.0',1);
  assert.equal(first.memory,undefined);
  assert.equal(first.scene,'prompt.fall.0');
  const second = contact(2,'fall.1',1);
  assert.ok(second.memory.includes(history[0].steps.at(-1).selected.text));
  assert.ok(!second.memory.includes(line.exchange(history[0],2).question));
  assert.equal(second.scene,'prompt.fall.1');
  const third = contact(3,'pause',3);
  assert.equal(third.scene,'pattern');
  assert.match(third.text,/price/);
  assert.doesNotMatch(JSON.stringify(history),/get out|way out|escape|Harvest|other side/i);
  const fourth = contact(4,'return',3);
  assert.equal(fourth.scene,'beyond');
  assert.match(fourth.text,/through the last/);
  assert.equal(line.present(JSON.parse(JSON.stringify(third))).text,third.text);
  assert.equal(contact(5,'fall.harvest',6).scene,'prompt.fall.harvest');
});

test('a fresh attempt has no assistant thread or knowledge of the earlier challenge', () => {
  const {game, realm} = presentation(true);
  const {greet,ask} = realm.PLEB_ENCOUNTERS;
  const s = game.newRun(7,{layout:24}), k = {};
  const first = greet(s,k);
  s.noticesSeen = s.way.channel.assistant.length;
  const paused = ask(k,s,first,'name');
  assert.equal(greet(s,k).speech,paused.speech);
  k.assistant['voice:work@Body 1'] = {session:'Body 1', choice:'1'};
  assert.doesNotMatch(JSON.stringify(greet(s,k)),/voice:work/);
  s.way.channel.attempt++;
  assert.equal(greet(s,k).player,undefined);
  assert.doesNotMatch(JSON.stringify(greet(s,k)),/voice:work/);
});

test('each visitor question has replies, distinct alternate endings and a reaction for every track and link', () => {
  const {game, realm} = presentation(true);
  const line = realm.PLEB_LINE;
  // Check the authored text only. A real deal offers a subset of these options.
  function check(prompt, steps = []) {
    const heard = new Set();
    const p = {prompt, steps, plan: {}};
    for (const choice of [0,1,2,3,'end2:0','end2:1','end2:2','end2:3','link']) {
      const option = {id:choice, line:{id: 'saved.id'}};
      const selected = line.reply(p, option);
      assert.equal(selected.id, option.line.id);
      assert.ok(selected.text && !heard.has(selected.text), prompt.id + ' / ' + choice);
      heard.add(selected.text);
      const path = [...steps,{choice,selected}];
      const response = line.reaction({prompt,steps:path});
      assert.ok(response && !/undefined|\{/.test(response));
      if (typeof choice === 'number' && path.length < 4) {
        const question = line.reaction({...p, steps:path});
        assert.ok(question.startsWith(response));
        assert.match(question, /\?$/);
        check(prompt,path);
      }
    }
  }
  for (const event of ['fall.0','fall.1','fall.2','fall.limit','fall.harvest','growth','return','pause','follow'])
    check(game.line('prompt.' + event));
  for (const scene of ['pattern', 'beyond']) check({...game.line('prompt.pause'), scene});
});

test('a waiting visitor uses the new draft without rewriting replies already made', () => {
  const {game, realm} = presentation(true);
  const state = game.newRun(7, {layout: 24});
  const c = state.way.channel;
  const act = type => game.apply(state, game.legalActions(state).find(a => a.type === type));
  state.doses = ['insulation'];
  game.apply(state, {type: 'leave'});
  game.apply(state, {type: 'begin'});
  state.bills.load = game.billLimit(state) - 1;
  act('dose');
  act('read');
  const old = c.pending.menu.find(m => m.id === 2);
  old.line.text = 'Earlier draft';
  const before = JSON.stringify(c.transcript);
  const option = game.legalActions(state).find(a => a.type === 'reply' && a.id === 2);
  assert.equal(option.label, 'Why am I still here if the test is over?');
  assert.equal(old.line.text, 'Earlier draft');
  game.apply(state, option);
  assert.equal(JSON.stringify(c.transcript.slice(0, -1)), before);
  assert.equal(c.transcript.at(-1).line.text, option.label);
  assert.equal(c.pending.steps.at(-1).selected.text, option.label);
  assert.match(realm.PLEB_LINE('mask.callback.B2', {reply: 'My own words.'}).text, /My own words/);
});

test('journey assistant uses the new voice on saved notices without changing stored lines or values', () => {
  const old = presentation(false).realm.PLEB_LINE;
  const store = new Map();
  const {realm, game, render, log} = presentation(true, store);
  const state = game.newRun(7, {layout: 24});
  for (const id of ['tip.intro','tip.big','qualify.4','qualify.5','growth.4','growth.5','tip.harvest','fall.initial','fall']) {
    const saved = old(id, {value: 17});
    const spoken = realm.PLEB_ASSISTANT_TEXT(saved.text);
    assert.notEqual(spoken, saved.text);
    assert.doesNotMatch(spoken, /CEO|CFO|#|equity|screenshot|\{value\}/i);
    if (id === 'tip.big') {
      assert.match(spoken, /You passed.*first big test/);
      assert.doesNotMatch(spoken, /17|measured|pencil|digit/);
    }
  }
  const saved = old('tip.big', {value: 17});
  state.way.channel.assistant.push({...saved, position: 0});
  render(state);
  const html = realm.document.getElementById('app').innerHTML;
  assert.match(html, /presence assistant calling/);
  assert.doesNotMatch(html, /how these parts hold up/);
  assert.match(realm.PLEB_KNOWLEDGE.html(state, JSON.parse(store.get(log.PREFIX+'known')), String, String), /how these parts hold up/);
  assert.equal(JSON.parse(store.get(log.SAVE)).way.channel.assistant.at(-1).text, saved.text);
  assert.equal(realm.PLEB_ASSISTANT_TEXT('A different line about 17.'), 'A different line about 17.');
});
