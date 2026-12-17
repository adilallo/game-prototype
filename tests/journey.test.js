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
