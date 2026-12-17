// Local Dev observations only. Never advance a game, roll dice or inspect the schedule.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./data.js') : root.PLEB_DATA;
  // Keep the original storage keys so version 50 saves and logs still open.
  const PREFIX = root.PLEB_JOURNEY ? 'journey-pt050-' : 'plebtown-pt050-';
  const SAVE = PREFIX + 'run', KEY = PREFIX + 'big-results';
  const names = new Map(Object.entries(D.TESTS).map(([id, spec]) => [spec.name, id]));
  const doses = Object.values(D.DOSES).map(d => 'You take ' + d.name + '.');
  const entry = s => ({
    offload: s.bills.offload,
    boons: Object.values(s.way.held).filter(Boolean).length,
    active: s.parts.filter(p => p.shown && p.cond > 0 && p.boon).map(p => p.id),
    parts: s.parts.filter(p => p.shown && p.cond > 0).map(p => p.id)
  });

  // Keep the entry context through reloads. Do not infer it from the final body.
  function observe(s) {
    const t = s.test;
    if (t?.variant && t.turn === 1 && !t.played && !t.entry && !s.over) t.entry = entry(s);
  }

  // pt050 already saves the full public event history. A log tab can also recover
  // finished tests from a game that was open before this script was installed.
  function results(s, practiceId, observed) {
    if (s?.version !== 50 || !Array.isArray(s.log)) return [];
    const rows = [];
    let row, step;
    for (const {text, kind} of s.log) {
      if (kind === 'depth' && /^Step \d+\.$/.test(text)) {
        step = parseInt(text.slice(5), 10) - 1;
        row = null;
      }
      const start = kind === 'test' && text.match(/^(.+)\. Target (\d+)\.$/);
      if (start) {
        row = null;
        const id = names.get(start[1]);
        if (!id) continue;
        const index = s.test?.variant === id ? s.step : step;
        if (![1,3,5].includes(index)) continue;
        const mode = practiceId ? 'practice' : s.all || (Number.isInteger(s.devFrom) && s.devFrom <= index) ? 'assisted' : 'run';
        row = {key: practiceId ? 'p-' + practiceId : [s.run, s.seed, index].join('-'),
          mode, run: practiceId ? null : s.run, id, depth: (index + 1) / 2,
          target: +start[2], start: null, score: null, hits: 0, doses: 0};
        if (id === 'harvest') row.taken = 0;
        if (practiceId) row.deal = s.seed;
        if (s.test?.variant === id) Object.assign(row, s.test.entry || observed);
        continue;
      }
      if (!row) continue;
      const first = text.match(/^Turn 1\. You are at (\d+) against/);
      if (first) row.start = +first[1];
      const hit = text.match(/ loses (\d+) Condition \(the check\)\./);
      if (hit) row.hits += +hit[1];
      if (row.id === 'harvest' && kind === 'hurt' && text.startsWith('The System takes ')) row.taken++;
      if (doses.some(name => text.startsWith(name))) row.doses++;
      const result = text.match(/^(Passed|Missed): (\d+) against (\d+)\.$/);
      if (result) {
        row.score = +result[2];
        row.outcome = result[1] === 'Passed' ? 'pass' : 'miss';
        rows.push(row);
        row = null;
      }
    }
    if (row && row.start !== null && s.over) {
      row.outcome = s.over.why.endsWith('reached its limit.') ? 'bill' : 'stopped';
      rows.push(row);
    }
    return rows;
  }
  function read() { return JSON.parse(localStorage.getItem(KEY) || '[]'); }
  function record(s, practiceId, observed) {
    try {
      const candidates = results(s, practiceId, observed);
      if (!candidates.length) return true;
      const rows = read(), keys = new Set(rows.map(r => r.key));
      const fresh = candidates.filter(r => !keys.has(r.key));
      if (fresh.length) localStorage.setItem(KEY, JSON.stringify(rows.concat(fresh)));
      return true;
    } catch { return false; } // A disabled or full store must never block play.
  }
  function summary(rows) {
    const count = kind => rows.filter(r => r.outcome === kind).length;
    const scored = rows.filter(r => r.score !== null);
    const mean = f => scored.length ? scored.reduce((n, r) => n + f(r), 0) / scored.length : null;
    return {passes:count('pass'), scored:scored.length, bills:count('bill'), stopped:count('stopped'),
      margin:mean(r => r.score - r.target), change:scored.some(r => r.start == null) ? null : mean(r => r.score - r.start),
      hits:mean(r => r.hits), doses:mean(r => r.doses)};
  }
  const api = {PREFIX, SAVE, KEY, observe, results, read, record, summary};
  if (typeof module !== 'undefined') module.exports = api;
  else root.PLEB_LOG = api;
})(globalThis);
