'use strict';
const assert = require('node:assert/strict');
const readTree = require('./tree.js');
const {nodes} = require('./tree.json');
const statuses = ['current', 'pending', 'review', 'built', 'decided', 'proposed', 'open', 'parked'];
const tree = readTree(nodes, statuses);
assert.deepEqual(tree.problems, []);
assert.equal(tree.root.id, 'rules');
for (const n of nodes) {
  assert.equal(tree.fromHash('#' + encodeURIComponent(n.id)), n);
  const filters = statuses.filter(status => tree.matches(n, status));
  assert.deepEqual(filters, [n.status]);
  assert.equal(tree.matches(n, 'lasts'), Boolean(n.lasts));
  if (['built','decided','proposed','open','parked'].includes(n.status)) {
    assert.equal(tree.today(n)?.status, 'current', n.id);
  } else assert.equal(tree.today(n), undefined);
}
for (const [id, current] of Object.entries({
  'wake-nine':'opening', 'wake-three':'opening', body:'tags', 'body-today':'tags',
  'body-track-line':'tags', 'stop-scene':'certification', 'turn-hold':'market',
  'test-big':'tests', 'end-bill':'meters', 'end-through':'escape', 'lean-three':'conversation',
  'default-restart':'escape', 'win-key':'escape', 'key-short':'escape'
})) assert.equal(tree.today(tree.byId[id]).id, current);
for (const hash of ['#missing', '#%ff', '#__proto__', '']) assert.equal(tree.fromHash(hash), undefined);

const child = (id, parent, status = 'current') => ({...tree.root, id, parent, status});
function rejects(extra, pattern) {
  const result = readTree([tree.root, ...extra], statuses);
  assert.match(result.problems.join(' '), pattern);
}
rejects([tree.root], /Duplicate id/);
rejects([child('a', 'missing')], /Missing parent/);
rejects([child('a', null)], /Extra root/);
rejects([child('a', 'a')], /Cycle/);
rejects([child('a','b'), child('b','a'), child('c','a')], /Cycle.*Detached node c/);
rejects([child('a','rules','unknown')], /Unknown status/);
rejects([{...child('a','rules'), today:'missing'}], /Missing current rule/);
assert.match(readTree([], statuses).problems.join(' '), /Missing root/);
console.log('Checked ' + nodes.length + ' decision entries, filters, links and invalid trees.');
