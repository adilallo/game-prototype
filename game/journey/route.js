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

const reaches = [
  ['The Intake', 'They weighed us before they gave us names.'],
  ['The Backwash', 'I left a mark on the bank. It came back on my skin.'],
  ['The Counting Room', 'The bell rang once for each of us. I heard it ring again.'],
  ['Low Water', 'When the water fell, we could see the old prices on the walls.'],
  ['The Exchange', 'Something under the floor is keeping time with your pulse.'],
  ['The Crossing', 'Once, two of us went through together. The record says one.'],
  ['The Long Exposure', 'Be still a moment. See what keeps moving in your reflection.'],
  ['The Weir', 'We learnt to breathe in the space between two readings.'],
  ['The Cold Store', 'They kept the heat we gave off. It is warm inside the walls.'],
  ['The Last Bend', 'I remember this bend. There used to be a shore here.'],
  ['The Mouth', 'If you get out, tell me what the water sounds like from there.']
];

export function crossing(view, saved) {
  const leg = view.step * 2 + Number(view.phase === 'result');
  const [name, line] = reaches[leg];
  const direction = leg % 2 ? -1 : 1;
  const stops = [
    leg % 2
      ? {kind: 'pipes', verb: 'Play a part', distance: 11, side: -direction}
      : {kind: 'eye', verb: 'Turn the lens', distance: 9, side: -direction},
    {kind: 'shell', verb: 'Listen', distance: leg % 2 ? 25 : 23, side: direction}
  ];
  const key = [view.run, leg, view.stop || view.test || '', view.parts.map((p) => p.uid + '-' + p.id)].join('/');
  const resume = saved?.key === key;
  const within = (v, min, max) => Math.max(min, Math.min(max, Number.isFinite(v) ? v : 0));
  let goal = null;
  return {
    key,
    name,
    line,
    leg,
    stops,
    run: view.run,
    origin: position(view),
    destination: view.phase === 'stop' ? 'Test' : 'Next stop',
    distance: resume ? within(saved.distance, 0, length) : 0,
    x: resume ? within(saved.x, -1, 1) : 0,
    found: resume ? saved.found & 3 : 0,
    get moving() {
      return goal !== null;
    },
    get arrived() {
      return this.distance === length;
    },
    get nearby() {
      return stops.findIndex((s) => Math.abs(s.distance - this.distance) <= 4.2 && s.side * this.x > -0.45);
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
    approach(i) {
      this.x = 0;
      this.sail(stops[i].distance);
    },
    examine(i) {
      if (i < 0 || i !== this.nearby) return false;
      this.halt();
      this.found |= 1 << i;
      return true;
    },
    snapshot() {
      return {key: this.key, distance: this.distance, x: this.x, found: this.found};
    }
  };
}
