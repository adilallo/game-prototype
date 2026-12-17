// A crossing exists between decisions. Distances are world units along -Z.
// Departures for a test commit at the ring. On the return journey the engine
// has already chosen the stop via Continue, so its public model can come into view.
export const length = 36;
const approach = 12;
export const stride = length * 2 + 12;
export function position(s) {
  if (s.intro === 'wake') return -approach - 1;
  if (s.intro === 'parts') return -approach;
  const start = s.step * stride;
  if (s.phase === 'body') return start - approach;
  if (s.phase === 'setup') return start + length;
  if (s.phase === 'act') return start + length + 1 + (9 * (s.turn - 1)) / s.turns;
  if (s.phase === 'result') return start + length + 12 + (s.ending === 'escape' ? 16 : 0);
  return start;
}

export function crossing(view, saved, inbound = false, short = false) {
  const leg = view.step * 2 - Number(inbound);
  const key = [view.run, leg, view.stop || view.test || '', view.parts.map((p) => p.uid + '-' + p.id)].join('/');
  const resume = saved?.key === key;
  const span = inbound && (view.step === 0 || short || (resume && saved.span === approach)) ? approach : length;
  const within = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : 0));
  let goal = null;
  return {
    key,
    leg,
    run: view.run,
    inbound,
    span,
    origin: position(view) - (inbound ? span : 0),
    distance: resume ? within(saved.distance, 0, span) : 0,
    x: resume ? within(saved.x, -1, 1) : 0,
    get moving() {
      return goal !== null;
    },
    get arrived() {
      return this.distance === span;
    },
    halt() {
      goal = null;
    },
    sail(to = span) {
      goal = within(to, 0, span);
    },
    advance(dt, forward, side) {
      if (forward) goal = null;
      const target = goal ?? (forward > 0 ? span : 0);
      const travel = Math.min(
        Math.abs(target - this.distance),
        dt * 5.8 * (goal !== null ? 1 : Math.abs(forward))
      );
      this.distance += Math.sign(target - this.distance) * travel;
      if (this.distance === target) goal = null;
      this.x = within(this.x + side * dt * 1.9, -1, 1);
    },
    snapshot() {
      return {key: this.key, distance: this.distance, x: this.x, inbound, span};
    }
  };
}
