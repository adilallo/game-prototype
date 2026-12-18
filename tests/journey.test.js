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
  if (journey) run('journey/voices');
  for (const name of ['dialogue', 'channel', 'engine', 'testlog', 'icons']) run(name);
  if (journey) run('journey/glyphs');
  run('knowledge');
  if (journey) run('journey/journal');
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
    assert.doesNotMatch(text, /undefined|NaN/);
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
  assert.match(demo.prompt(), /Start game/);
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

function practiceHUD(prepare) {
  const store = new Map();
  const {realm, game, run, log, render} = presentation(true, store);
  run('journey/guide');
  const app = realm.document.getElementById('app');
  const opening = game.newRun(7, {layout: 24});
  prepare(opening, game);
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
  const target = (name, value) => ({
    closest: (selector) => (selector === '[data-' + name + ']' ? {dataset: {[name]: value}} : null)
  });
  const press = (value, name = 'key') => click({target: target(name, value)});
  const hud = realm.PLEB_VIEW;
  return {app, hud, opening, log, store, original, initial, next, target, press};
}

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
