// A short navigable stretch of water at each decision. Steering only changes
// the view and highlights an interaction. The shared buttons commit actions.
export function flight(canvas, ui, redraw, mounts, voyage) {
  const input = canvas.ownerDocument.defaultView;
  const state = {x: 0, forward: 0, bank: 0};
  let x = 0,
    z = 0,
    drag = null,
    still = false;
  const held = new Set();
  const keys = {
    a: [-1, 0],
    d: [1, 0],
    w: [0, 1],
    s: [0, -1],
    arrowleft: [-1, 0],
    arrowright: [1, 0],
    arrowup: [0, 1],
    arrowdown: [0, -1]
  };
  const clamp = (v) => Math.max(-1, Math.min(1, v));
  function target(nextX, nextZ) {
    x = clamp(nextX);
    z = clamp(nextZ);
    if (!voyage?.course) ui.steer(x, z);
    redraw();
  }
  function stop() {
    held.clear();
    drag = null;
    x = z = 0;
  }
  input.addEventListener('blur', stop);
  input.addEventListener('look', stop);
  input.addEventListener('journey', stop);
  canvas.addEventListener('pointerdown', (e) => {
    if (!ui.active() || e.button !== 0) return;
    if (drag) return;
    drag = {id: e.pointerId, slot: mounts.locate(e), x: e.clientX, y: e.clientY};
    canvas.setPointerCapture(e.pointerId);
    if (drag.slot === undefined) aim(e);
  });
  function aim(e) {
    if (!ui.active()) return;
    if (!drag && e.pointerType === 'mouse') {
      const slot = mounts.locate(e);
      canvas.style.cursor = slot === undefined ? '' : 'pointer';
      ui.point(slot, false);
    }
    if (e.pointerId !== drag?.id) return;
    // Allow a drag to start over a satellite without committing a target.
    if (drag.slot !== undefined && Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 8) return;
    drag.slot = undefined;
    const {innerWidth, innerHeight} = input;
    const span = Math.min(innerWidth * 0.32, innerHeight * 0.45);
    if (voyage?.course) {
      if (!drag.steering) {
        drag.steering = true;
        voyage.pause();
        ui.release();
      }
      drag.throttle = e.clientY > innerHeight * 0.61 ? -1 : 1;
      drag.rudder = clamp((e.clientX - innerWidth * 0.5) / span);
      redraw();
      return;
    }
    target((e.clientX - innerWidth / 2) / span, (innerHeight * 0.46 - e.clientY) / (innerHeight * 0.26));
  }
  canvas.addEventListener('pointermove', aim);
  canvas.addEventListener('pointerup', (e) => {
    if (e.pointerId !== drag?.id) return;
    if (drag.slot !== undefined && ui.active()) ui.point(drag.slot, true);
    drag = null;
  });
  canvas.addEventListener('lostpointercapture', (e) => {
    if (e.pointerId === drag?.id) drag = null;
  });
  input.addEventListener('keydown', (e) => {
    const key = e.key.toLowerCase();
    if (
      !ui.active() ||
      e.altKey ||
      e.ctrlKey ||
      e.metaKey ||
      e.target.closest('input,select,textarea') ||
      !Object.hasOwn(keys, key)
    )
      return;
    e.preventDefault();
    if (e.repeat && (!still || voyage?.course)) return;
    held.add(key);
    if (voyage?.course) {
      if (ui.selection) ui.release();
      redraw();
      return;
    }
    const [dx, dz] = keys[key];
    target(x + dx * 0.34, dx ? 0 : dz > 0 ? 1 : Math.min(0, z) - 0.55);
  });
  input.addEventListener('keyup', (e) => held.delete(e.key.toLowerCase()));
  state.tick = (dt, motionDt = dt) => {
    still = !dt;
    if (!ui.active()) stop();
    if (voyage?.course) {
      const course = voyage.course;
      let side = 0,
        forward = drag?.throttle || 0;
      for (const key of held) {
        side += keys[key][0];
        forward += keys[key][1];
      }
      if (drag?.steering) side = clamp((drag.rudder - course.x) * 3);
      if (ui.active()) course.advance(motionDt, clamp(forward), clamp(side));
      voyage.update();
      x = course.x;
      z = 0;
      if (course.moving || held.size || drag?.steering) redraw();
    } else if (held.size) {
      for (const key of held) {
        const [dx, dz] = keys[key],
          speed = dt ? dt * 1.32 : 0;
        if (speed) target(x + dx * speed, z + dz * speed);
      }
    }
    const k = dt ? 1 - Math.exp(-dt * 6) : 1;
    state.bank = (x - state.x) * 0.32;
    state.x += (x - state.x) * k;
    state.forward += (z - state.forward) * k;
    return state;
  };
  return state;
}
