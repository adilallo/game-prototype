// Inspecting is local to the lens. The engine never sees a pointer position.
export function cameraControls(canvas, hud, redraw) {
  const controls = {yaw: 0, zoom: 1, sway: 0};
  let drag;
  const clamp = (v, min, max) => Math.min(max, Math.max(min, v));
  function move(angle, scale) {
    controls.yaw = clamp(angle, -1.4, 1.4);
    controls.zoom = clamp(scale, 0.8, 1.8);
    redraw();
  }
  window.addEventListener('look', () => {
    drag = null;
    move(0, 1);
  });
  canvas.addEventListener('pointerdown', (e) => {
    if (!hud.look) return;
    drag = {x: e.clientX, angle: controls.yaw, id: e.pointerId};
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener('lostpointercapture', () => (drag = null));
  window.addEventListener('pointermove', (e) => {
    if (!hud.look) controls.sway = (e.clientX / innerWidth - 0.5) * 0.54;
    else if (e.pointerId === drag?.id) move(drag.angle + ((drag.x - e.clientX) * 4) / innerWidth, controls.zoom);
  });
  canvas.addEventListener(
    'wheel',
    (e) => {
      if (!hud.look || e.ctrlKey) return;
      e.preventDefault();
      move(controls.yaw, controls.zoom * Math.exp(-e.deltaY * 0.001));
    },
    {passive: false}
  );
  window.addEventListener('keydown', (e) => {
    if (!hud.look) return;
    const keys = {ArrowLeft: [-0.15, 0], ArrowRight: [0.15, 0], ArrowUp: [0, 0.1], ArrowDown: [0, -0.1]};
    if (!Object.hasOwn(keys, e.key)) return;
    e.preventDefault();
    const [angle, zoom] = keys[e.key];
    move(controls.yaw + angle, controls.zoom + zoom);
  });
  return controls;
}
