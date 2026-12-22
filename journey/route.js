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

// Place the wreck in the same stretch of water on every crossing. Older
// tags only saved the step, so use the inlet between its approach and stop.
export function restingPlace(step, tag) {
  const start = step * stride;
  if (!tag.phase) return start - 2;
  if (tag.phase === 'passage' && Number.isFinite(tag.distance)) return tag.distance;
  if (tag.phase === 'result' && tag.turns && tag.turn)
    return position({step, phase:'act', turn:tag.turn, turns:tag.turns});
  if (tag.phase === 'act' && !tag.turns) return start + length;
  return position({...tag, step});
}

// Starting the staged journey commits setup immediately. The short camera
// approach has no second departure, gate action or saved travel decision.
export function openingPassage(from, to, origin) {
  if (!from.opening || to.replaying || to.intro || to.phase !== 'setup') return null;
  const span = position(to) - origin;
  return {
    origin, span, distance:0, inbound:false,
    advance(ms) {
      const t = Math.min(1, Math.max(0, ms / 1600));
      this.distance = span * t * t * (3 - 2 * t);
      return t === 1;
    }
  };
}

export function crossing(view, saved, inbound = false, short = false) {
  const leg = view.step * 2 - Number(inbound);
  const key = [view.run, leg, view.stop || view.test || '', view.parts.map((p) => p.uid + '-' + p.id)].join(
    '/'
  );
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
