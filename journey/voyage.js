import {crossing} from './route.js';

// All movement is local to this tab. A redraw (including a conversation or a swap)
// remounts the controls without moving the ship or spending the departure.
export function voyage(hud, ui, redraw) {
  const app = document.getElementById('app');
  const storageKey = window.PLEB_LOG.PREFIX + 'crossing';
  let previous,
    course,
    suspended,
    gate,
    panel,
    committing = false,
    signature;
  function persist() {
    if (!hud.current || hud.current.replaying || hud.temporary || suspended) return;
    try {
      if (course) sessionStorage.setItem(storageKey, JSON.stringify(course.snapshot()));
      else sessionStorage.removeItem(storageKey);
    } catch {}
  }
  function restore() {
    if (hud.temporary) return null;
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
    ui.release();
    document.body.classList.remove('sailing');
    panel?.remove();
    panel = null;
    persist();
    redraw();
    hud.idleTips?.();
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
    course.sail();
    update();
    redraw();
  }
  function confirm() {
    if (app.querySelector('.pickbar')) return;
    if (course.arrived) finish();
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
        <div class="stream"><i></i></div>
        <div class="helm"><button class="back" aria-label="Return to departure">↶</button>
          <button class="sail"></button><button class="land">Arrive</button></div>
      </div>
      <p class="sail-help"></p>`;
    panel.querySelector('.heading span').textContent = course.inbound
      ? window.PLEB_DATA.STOPS[hud.current.stop]?.name || 'Stop'
      : 'Test';
    if (course.inbound) {
      const approach = document.createElement('button');
      approach.className = 'approach';
      approach.textContent = 'Approach';
      approach.onclick = cruise;
      panel.append(approach);
    }
    panel.querySelector('.sail').onclick = cruise;
    panel.querySelector('.land').onclick = finish;
    panel.querySelector('.back').onclick = () => {
      if (course.distance === 0) {
        if (!course.inbound) stop();
      } else {
        course.sail(0);
        redraw();
      }
    };
    app.append(panel);
    signature = '';
    update();
    redraw();
  }
  function update() {
    if (!panel) return;
    if (course.inbound && course.arrived) {
      stop();
      return;
    }
    const remaining = Math.ceil(course.span - course.distance);
    panel.querySelector('.stream i').style.width = (100 * course.distance) / course.span + '%';
    const stamp = [course.moving, remaining, course.distance === 0].join('/');
    if (signature === stamp) return;
    signature = stamp;
    panel.querySelector('.range').textContent = remaining + ' m';
    panel.querySelector('.sail').hidden = course.arrived && !course.moving;
    panel.querySelector('.land').hidden = !course.arrived || course.moving;
    panel.querySelector('.sail').textContent = course.moving ? 'Pause' : 'Cruise';
    panel.querySelector('.land').textContent = 'Enter test';
    if (course.inbound) {
      panel.querySelector('.approach').hidden = course.moving;
      panel.querySelector('.back').hidden = course.distance === 0;
    }
    panel.querySelector('.back').textContent = course.distance === 0 ? 'Return' : '↶';
    if (course.arrived && !course.moving) {
      panel.querySelector('.sail-help').textContent = matchMedia('(pointer:coarse)').matches
        ? 'Tap to arrive or sail back'
        : 'E to arrive  ·  S to reverse';
      return;
    }
    const touch = matchMedia('(pointer:coarse)').matches;
    panel.querySelector('.sail-help').textContent = touch
      ? 'Hold the water to move  ·  Drag to steer'
      : 'W / S to travel  ·  A / D to steer  ·  Space to ' + (course.moving ? 'pause' : 'cruise');
  }
  function bind() {
    const view = hud.current;
    // Practice borrows the HUD at the test ring. Keep the player's
    // crossing paused, even if the page is reloaded during practice.
    if (!view) return;
    if (view.replaying) {
      if (course) {
        course.halt();
        persist();
        suspended = course;
        course = panel = gate = null;
        document.body.classList.remove('sailing');
      }
      return;
    }
    const from = previous;
    previous = view;
    if (suspended) {
      course = suspended;
      suspended = null;
    }
    // A stop is only drawn after the ordinary Continue or Walk action.
    // Don't inspect future draws to prepare the scenery.
    gate = app.querySelector('.beacon :is([data-key=leave],[data-key=service])');
    if (view.intro === 'lesson' || !gate || hud.current.ending || document.body.classList.contains('offline')) {
      if (course) stop();
      return;
    }
    const saved = restore();
    const entering =
      from &&
      from.run === view.run &&
      (from.phase === 'result' || from.phase === 'body');
    const inbound = entering || course?.inbound || (!from && saved?.inbound === true);
    const candidate = crossing(view, entering ? null : saved, Boolean(inbound), from?.phase === 'body');
    if (entering) {
      course = candidate;
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) course.sail();
      persist();
    } else if (course && course.leg === candidate.leg && view.run === course.run) {
      course.key = candidate.key;
      course.halt();
      persist();
    } else {
      if (course) stop();
      if (saved?.key === candidate.key) course = candidate;
    }
    if (course) mount();
    // A preliminary heap arrives by water. Its service replaces it in place.
    if (gate.dataset.key === 'service') return;
    gate.textContent = 'Travel to test';
    gate.addEventListener('click', (e) => {
      if (committing || document.body.classList.contains('offline')) return;
      e.stopPropagation();
      if (!ui.active() || course || app.querySelector('.pickbar')) return;
      gate.blur();
      ui.release();
      course = crossing(view);
      if (!matchMedia('(prefers-reduced-motion: reduce)').matches) course.sail();
      mount();
      persist();
    });
  }
  window.addEventListener('journey', bind);
  window.addEventListener('pagehide', persist);
  window.addEventListener('blur', pause);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) pause();
  });
  document.getElementById('world').addEventListener('webglcontextlost', stop);
  window.addEventListener('keydown', (e) => {
    if (!course || !ui.active() || e.target.closest('input,select,textarea') || e.ctrlKey || e.altKey || e.metaKey)
      return;
    if (e.code === 'Space' && !e.repeat && !e.defaultPrevented && !e.target.closest('button,summary,a,[role=button]')) {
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
    }
  };
}
