// Settle a real fatal bill for tests that need the unidentified sender.
// Leaving a body by choice has its own coverage and cannot create a question.
const E = require('../game/engine.js');
module.exports = function fall(s) {
  s.doses = ['insulation'];
  E.apply(s, {type:'leave'});
  E.apply(s, {type:'begin'});
  s.bills.load = E.billLimit(s) - 1;
  E.apply(s, E.legalActions(s).find(a => a.type === 'dose'));
  if (s.over?.kind !== 'fall') throw Error('Expected a fatal bill');
};
