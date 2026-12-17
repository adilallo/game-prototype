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
  return {realm, game, log, data, render};
}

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
  const names = new Set();
  for (let leg = 0; leg < 11; leg++) {
    const step = Math.floor(leg / 2);
    const phase = leg % 2 ? 'result' : 'stop';
    const start = Object.freeze({step, phase, run: 1, parts: []});
    const next = leg % 2 ? {step: step + 1, phase: 'stop'} : {step, phase: 'setup'};
    const route = crossing(start);
    names.add(route.name);
    assert.equal(route.distance, 0);
    assert.equal(route.examine(0), false);
    route.sail();
    route.advance(20, 0, 0);
    assert.equal(route.arrived, true);
    assert.equal(route.distance, length);
    assert.equal(route.origin + route.distance, position(next));
    assert.equal(route.moving, false);
    assert.equal(route.found, 0);
    route.advance(20, -1, -1);
    assert.equal(route.distance, 0);
    assert.equal(route.x, -1);
  }
  assert.equal(names.size, 11);
});

test('approach, pause, reverse and resume preserve discoveries only on the current crossing', async () => {
  const {crossing} = await import('../game/journey/route.js');
  const start = {step: 0, phase: 'stop', stop: 'heap', run: 3, parts: [{id: 'eye', uid: 1}]};
  const route = crossing(start);
  route.approach(0);
  route.advance(0.6, 0, 0);
  const first = route.distance;
  route.halt();
  route.advance(1, 0, 0);
  assert.equal(route.distance, first);
  route.approach(0);
  route.advance(3, 0, 0);
  assert.equal(route.nearby, 0);
  assert.equal(route.examine(0), true);
  route.sail();
  route.advance(0.5, -1, 0);
  assert.ok(route.distance < route.stops[0].distance);
  assert.equal(route.moving, false);
  route.approach(1);
  route.advance(5, 0, 0);
  assert.equal(route.examine(1), true);
  const saved = route.snapshot();
  const resumed = crossing(start, JSON.parse(JSON.stringify(saved)));
  assert.equal(resumed.distance, route.stops[1].distance);
  assert.equal(resumed.found, 3);
  assert.equal(resumed.moving, false);
  assert.equal(crossing({...start, run: 4}, saved).found, 0);
  assert.equal(crossing({...start, phase: 'result'}, saved).distance, 0);
});
