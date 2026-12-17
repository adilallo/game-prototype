// An opt-in instrument. A sustained fifth is gradually quantized into pulses.
// The score only follows public changes. No game events run on the audio clock.
let ctx,
  out,
  bed,
  gate,
  previous,
  enabled = false;
function bell(hz, when, duration, volume, drop = 1) {
  const source = ctx.createOscillator(),
    amp = ctx.createGain();
  source.frequency.setValueAtTime(hz, when);
  source.frequency.exponentialRampToValueAtTime(hz * drop, when + duration);
  amp.gain.setValueAtTime(0, when);
  amp.gain.linearRampToValueAtTime(volume, when + 0.015);
  amp.gain.exponentialRampToValueAtTime(0.00001, when + duration);
  source.connect(amp).connect(out);
  source.start(when);
  source.stop(when + duration + 0.03);
}
function chord(notes, delay = 0.16, length = 2) {
  notes.forEach((n, i) => {
    const when = ctx.currentTime + delay * i;
    bell(n, when, length, 0.095);
    bell(n * 2.003, when, length * 0.68, 0.028);
    bell(n * 4.13, when, length * 0.22, 0.016);
  });
}
function build() {
  ctx = new AudioContext();
  out = ctx.createGain();
  out.gain.value = 0;
  out.connect(ctx.destination);
  bed = ctx.createGain();
  bed.gain.value = 0.065;
  bed.connect(out);
  gate = ctx.createOscillator();
  const wave = ctx.createGain();
  wave.gain.value = 0.027;
  gate.connect(wave).connect(bed.gain);
  gate.start();
  for (const note of [55, 82.41, 110, 110.37, 164.81, 220.16]) {
    const o = ctx.createOscillator();
    o.frequency.value = note;
    o.connect(bed);
    o.start();
  }
  document.addEventListener('visibilitychange', fade);
  window.addEventListener('resonate', (e) => {
    if (!enabled) return;
    const {kind, value, condition} = e.detail;
    if (kind === 'pipes') {
      const note = 110 * Math.pow(2, Math.min(18, value) / 12);
      chord([note, note * 1.5, note * 2], 0.08, 1 + condition * 0.5);
    } else chord(kind === 'eye' ? [659, 440, 330] : [220, 329, 493, 659, 987], 0.2, 3.4);
  });
  document.getElementById('app').addEventListener(
    'click',
    (event) => {
      if (!enabled) return;
      const button = event.target.closest('button');
      if (button) bell(button.dataset.ui === 'chat' ? 880 : 660, ctx.currentTime, 0.16, 0.035, 0.62);
    },
    true
  );
  window.addEventListener('journey', () => respond(window.PLEB_VIEW.current));
}
function fade() {
  out.gain.setTargetAtTime(enabled && !document.hidden ? 0.42 : 0, ctx.currentTime, 0.09);
}
function respond(state) {
  const old = previous;
  previous = state;
  if (!enabled) return;
  const depth = Math.floor(state.step / 2);
  gate.frequency.setTargetAtTime([0.13, 1.5, 4.5][depth], ctx.currentTime, 0.5);
  if (!old) return;
  if (state.ending !== old.ending && state.ending) {
    if (state.ending === 'escape') chord([165, 220, 330, 440, 554, 660, 880], 0.28, 6);
    else {
      bell(155, ctx.currentTime, 3, 0.22, 0.26);
      chord([330, 247, 164, 110], 0.28, 3);
    }
  } else if (old.pass !== state.pass && state.pass) chord([220, 330, 494, 660]);
  else if (state.stop !== old.stop || old.intro !== state.intro || state.run !== old.run) chord([165, 330, 440]);
  else if (state.parts.length < old.parts.length) bell(260, ctx.currentTime, 1.25, 0.19, 0.16);
  else if (state.score !== old.score) chord(state.score > old.score ? [330, 494] : [220, 147], 0.09, 0.9);
  else if (state.turn !== old.turn) bell(127, ctx.currentTime, 0.55, 0.17, 0.41);
}
export const score = {
  async toggle(state) {
    if (!ctx) build();
    await ctx.resume();
    enabled = !enabled;
    fade();
    previous = null;
    respond(state);
    if (enabled) chord([220, 330, 440, 493.88], 0.19, 3.2);
    return enabled;
  }
};
