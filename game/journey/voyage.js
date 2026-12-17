import {crossing, length} from './route.js';

// All movement is local to this tab. A redraw (including Messages or a swap)
// remounts the controls without moving the ship or spending the departure.
export function voyage(hud, ui, redraw) {
  const app = document.getElementById('app');
  const storageKey = window.PLEB_LOG.PREFIX + 'crossing';
  let course,
    gate,
    panel,
    markers = [],
    reading = -1,
    committing = false,
    signature;
  function persist() {
    try {
      if (course) sessionStorage.setItem(storageKey, JSON.stringify(course.snapshot()));
      else sessionStorage.removeItem(storageKey);
    } catch {}
  }
  function restore() {
    try {
      return JSON.parse(sessionStorage.getItem(storageKey));
    } catch {
      return null;
    }
  }
  function pause() {
    if (!course) return;
    course.halt();
    persist();
    update();
    redraw();
  }
  function stop() {
    course = null;
    reading = -1;
    document.body.classList.remove('sailing');
    panel?.remove();
    panel = null;
    persist();
    redraw();
  }
  function finish() {
    if (!course?.arrived || !ui.active() || app.querySelector('.pickbar')) return;
    const action = gate;
    stop();
    committing = true;
    try {
      action.click();
    } finally {
      committing = false;
    }
  }
  function cruise() {
    if (!course || !ui.active() || app.querySelector('.pickbar')) return;
    if (course.moving) return pause();
    reading = -1;
    course.sail();
    update();
    redraw();
  }
  function play(part) {
    window.dispatchEvent(
      new CustomEvent('resonate', {
        detail: {kind: 'pipes', value: part?.value || 0, condition: part?.condition || 0}
      })
    );
  }
  function interact(i) {
    if (!course || !ui.active() || app.querySelector('.pickbar')) return;
    ui.release();
    reading = -1;
    if (course.examine(i)) {
      reading = i;
      if (course.stops[i].kind === 'pipes') play(course.subject);
      else window.dispatchEvent(new CustomEvent('resonate', {detail: {kind: course.stops[i].kind}}));
      persist();
    } else course.approach(i);
    update();
    redraw();
  }
  function confirm() {
    if (app.querySelector('.pickbar')) return;
    if (course.arrived) finish();
    else if (course.nearby !== -1 && reading === -1) interact(course.nearby);
    else cruise();
  }
  function mount() {
    document.body.classList.add('sailing');
    panel = document.createElement('section');
    panel.className = 'navigation';
    panel.setAttribute('aria-label', 'Passage');
    panel.innerHTML = `
      <div class="course">
        <div class="heading"><span></span><span class="range"></span></div>
        <div class="stream"><i></i><b></b><b></b></div>
        <div class="helm"><button class="back" aria-label="Return to departure">↶</button>
          <button class="sail"></button><button class="land">Arrive</button></div>
      </div>
      <button class="marker"><span></span></button><button class="marker"><span></span></button>
      <div class="transmission" role="status"></div>
      <p class="sail-help"></p>`;
    panel.querySelector('.heading span').textContent = course.name;
    panel.querySelector('.sail').onclick = cruise;
    panel.querySelector('.land').onclick = finish;
    panel.querySelector('.back').onclick = () => {
      if (course.distance === 0) stop();
      else {
        reading = -1;
        course.sail(0);
        redraw();
      }
    };
    markers = [...panel.querySelectorAll('.marker')];
    markers.forEach((m, i) => (m.onclick = () => interact(i)));
    panel
      .querySelectorAll('.stream b')
      .forEach((b, i) => (b.style.left = (100 * course.stops[i].distance) / length + '%'));
    app.append(panel);
    signature = '';
    update();
    redraw();
  }
  function update() {
    if (!panel) return;
    if (reading !== -1 && course.nearby !== reading) reading = -1;
    const remaining = Math.ceil(length - course.distance);
    panel.querySelector('.stream i').style.width = (100 * course.distance) / length + '%';
    const view = hud.current;
    const selected = ui.selection;
    const subject = selected?.place === 'active' ? view.parts[selected.index] : null;
    course.parts = view.parts;
    if (reading === 0 && subject && course.subject !== subject) {
      if (course.stops[0].kind === 'pipes') play(subject);
      course.subject = subject;
    }
    if (!view.parts.includes(course.subject)) course.subject = view.parts[0];
    const stamp = [
      course.moving,
      course.nearby,
      remaining,
      course.distance === 0,
      reading,
      course.found,
      course.subject?.uid
    ].join('/');
    if (signature === stamp) return;
    signature = stamp;
    panel.querySelector('.range').textContent = course.destination + ' · ' + remaining + ' m';
    panel.querySelector('.sail').hidden = course.arrived && !course.moving;
    panel.querySelector('.land').hidden = !course.arrived || course.moving;
    panel.querySelector('.sail').textContent = course.moving ? 'Pause' : 'Cruise';
    panel.querySelector('.land').textContent = course.destination === 'Test' ? 'Enter test' : 'Dock';
    panel.querySelector('.back').textContent = course.distance === 0 ? 'Return' : '↶';
    const near = course.nearby;
    markers.forEach((marker, i) => {
      const seen = Boolean(course.found & (1 << i));
      marker.classList.toggle('near', near === i);
      const name = near === i ? course.stops[i].verb : 'Approach';
      marker.querySelector('span').textContent = (seen ? '✓ ' : '') + name;
      marker.setAttribute('aria-label', name + ' · ' + course.stops[i].kind);
    });
    panel
      .querySelectorAll('.stream b')
      .forEach((b, i) => b.classList.toggle('seen', Boolean(course.found & (1 << i))));
    const p = course.subject;
    const detail = p
      ? window.PLEB_DATA.PARTS[p.id].name + ' · ' + p.condition + ' of ' + p.max + ' Condition'
      : 'No parts in view';
    panel.querySelector('.transmission').textContent =
      reading === 0 ? detail : reading === 1 ? '“' + course.line + '”' : '';
    if (reading === 0) {
      const cue = document.createElement('small');
      cue.textContent =
        course.stops[0].kind === 'pipes' ? 'Select a part to sound its value' : 'Select a part to project it';
      panel.querySelector('.transmission').append(cue);
    }
    if (course.arrived && !course.moving) {
      panel.querySelector('.sail-help').textContent = matchMedia('(pointer:coarse)').matches
        ? 'Tap to arrive or sail back'
        : 'E to arrive  ·  S to reverse';
      return;
    }
    const touch = matchMedia('(pointer:coarse)').matches;
    panel.querySelector('.sail-help').textContent = touch
      ? 'Hold the water to move  ·  Tap an object to explore'
      : (course.arrived
          ? 'E to arrive'
          : near !== -1 && reading < 0
            ? 'E to ' + course.stops[near].verb.toLowerCase()
            : 'W / S to travel  ·  A / D to steer') +
        '  ·  Space to ' +
        (course.moving ? 'pause' : 'cruise');
  }
  function bind() {
    gate = app.querySelector('.beacon [data-key=leave],.beacon [data-key=continue]');
    if (!gate || hud.current.ending || document.body.classList.contains('offline')) {
      if (course) stop();
      return;
    }
    const view = hud.current;
    const saved = restore();
    const candidate = crossing(view, saved);
    if (course && course.leg === candidate.leg && view.run === course.run) {
      course.key = candidate.key;
      course.halt();
      persist();
    } else {
      if (course) stop();
      if (saved?.key === candidate.key) course = candidate;
    }
    if (course) mount();
    gate.textContent = view.phase === 'stop' ? 'Travel to test' : 'Travel onward';
    gate.addEventListener('click', (e) => {
      if (committing || document.body.classList.contains('offline')) return;
      e.stopPropagation();
      if (!ui.active() || course || app.querySelector('.pickbar')) return;
      gate.blur();
      ui.release();
      course = crossing(view);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) course.sail(course.stops[0].distance);
      mount();
      persist();
    });
  }
  window.addEventListener('journey', bind);
  window.addEventListener('pagehide', persist);
  window.addEventListener('blur', pause);
  window.addEventListener('look', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  document.getElementById('world').addEventListener('webglcontextlost', stop);
  window.addEventListener('keydown', (e) => {
    if (!course || !ui.active() || e.target.closest('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (e.code === 'Space' && !e.repeat && (!e.target.matches('button:focus-visible') || e.target === gate)) {
      e.preventDefault();
      cruise();
    }
  });
  return {
    bind,
    pause,
    confirm,
    update,
    get course() {
      return course;
    },
    get markers() {
      return markers;
    }
  };
}
