// A crossing exists between decisions. Distances are world units along -Z.
// Its only way into the engine is the existing departure action at the far end.
export const length = 36;
export const stride = length * 2 + 12;
export function position(s) {
  if (s.intro === 'wake') return -4;
  if (s.intro === 'parts') return -3;
  const start = s.step * stride;
  if (s.phase === 'body') return start - 1.5;
  if (s.phase === 'setup') return start + length;
  if (s.phase === 'act') return start + length + 1 + (9 * (s.turn - 1)) / s.turns;
  if (s.phase === 'result') return start + length + 12 + (s.ending === 'escape' ? 16 : 0);
  return start;
}

export function crossing(view, saved) {
  const leg = view.step * 2 + Number(view.phase === 'result');
  const key = [view.run, leg, view.stop || view.test || '', view.parts.map((p) => p.uid + '-' + p.id)].join('/');
  const resume = saved?.key === key;
  const within = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : 0));
  let goal = null;
  return {
    key,
    leg,
    run: view.run,
    origin: position(view),
    destination: view.phase === 'stop' ? 'Test' : 'Next stop',
    distance: resume ? within(saved.distance, 0, length) : 0,
    x: resume ? within(saved.x, -1, 1) : 0,
    get moving() {
      return goal !== null;
    },
    get arrived() {
      return this.distance === length;
    },
    halt() {
      goal = null;
    },
    sail(to = length) {
      goal = within(to, 0, length);
    },
    advance(dt, forward, side) {
      if (forward) goal = null;
      const target = goal ?? (forward > 0 ? length : 0);
      const travel = Math.min(
        Math.abs(target - this.distance),
        dt * 5.8 * (goal !== null ? 1 : Math.abs(forward))
      );
      this.distance += Math.sign(target - this.distance) * travel;
      if (this.distance === target) goal = null;
      this.x = within(this.x + side * dt * 1.9, -1, 1);
    },
    snapshot() {
      return {key: this.key, distance: this.distance, x: this.x};
    }
  };
}
