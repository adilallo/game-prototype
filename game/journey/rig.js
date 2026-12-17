import * as T from './vendor/three.module.min.js';
import {organ} from './organs.js';
import {metal, surface} from './materials.js';

// The HUD is a second perspective pass. It shares lighting with the journey,
// but has its own depth buffer so a passing rib cannot cover a control.
const gold = metal(1);
const rail = new T.TorusGeometry(1.24, 0.024, 8, 72);
const rim = new T.TorusGeometry(1.1, 0.035, 8, 72);
const anchor = new T.CylinderGeometry(0.53, 0.26, 1, 24);
const glass = surface(
  `
  float fres=pow(1.-abs(dot(N,V)),1.5);
  gl_FragColor=vec4(mix(rock,light,fres),.57);
`,
  {transparent: true, depthWrite: false}
);
const lit = surface('gl_FragColor=vec4(light*1.6,1.);');
const target = new T.MeshBasicMaterial({color: 0xff6057});
const at = new T.Vector3();

function mount(slot) {
  const group = new T.Group(),
    model = organ(slot.id);
  const gimbal = new T.Mesh(rail, gold);
  const collar = new T.Mesh(rim, gold);
  collar.rotation.x = 1.29;
  collar.position.y = -0.98;
  group.add(model, gimbal, collar);
  const offer = slot.place === 'offer';
  if (offer) {
    const base = new T.Mesh(anchor, glass);
    base.position.y = -2.87;
    base.scale.set(1.66, 3.8, 1.66);
    group.add(base);
  }
  return {group, model, gimbal, collar, offer, slot};
}

export function rig(scene, hud, ui, redraw) {
  const foreground = new T.Scene(),
    lens = new T.PerspectiveCamera(42, 1, 0.1, 30);
  const objects = new T.Group();
  scene.add(objects);
  const band = new T.Group();
  foreground.add(band);
  let items = [],
    dirty = true;
  function invalidate() {
    dirty = true;
    redraw();
  }
  window.addEventListener('resize', invalidate);
  document.fonts.ready.then(invalidate);
  const observer = new ResizeObserver(invalidate);
  function rebuild(slots) {
    observer.disconnect();
    band.clear();
    objects.clear();
    items = slots.map(mount);
    for (const item of items) {
      (item.offer ? objects : band).add(item.group);
      if (!item.offer) observer.observe(item.slot.hit);
    }
    invalidate();
  }
  function measure() {
    lens.aspect = innerWidth / innerHeight;
    lens.updateProjectionMatrix();
    for (const item of items) {
      if (item.offer) continue;
      const box = item.slot.hit.querySelector('.socket').getBoundingClientRect();
      const x = (box.left + box.width * 0.5) / innerWidth - 0.5;
      const y = 0.5 - (box.top + box.height * 0.5) / innerHeight;
      const z = 6.5 - Math.abs(x) * 2;
      const height = 2 * z * Math.tan((lens.fov * Math.PI) / 360);
      item.group.position.set(x * height * lens.aspect, y * height, -z);
      item.group.lookAt(0, 0, 0);
      item.size = ((height * box.width) / innerHeight) * 0.375;
    }
    dirty = false;
  }
  // Connect the physical part to its control in screen space, after both
  // perspective transforms. The same projection locates the orbiting parts.
  const path = new T.QuadraticBezierCurve3();
  const samples = new T.BufferAttribute(new Float32Array(49 * 3), 3);
  const wire = new T.Line(
    new T.BufferGeometry().setAttribute('position', samples),
    new T.LineBasicMaterial({color: 0xffd498, transparent: true, opacity: 0.88, depthWrite: false})
  );
  wire.frustumCulled = false;
  const bead = new T.Mesh(new T.SphereGeometry(0.019, 10, 8), lit);
  foreground.add(wire, bead);
  const satellites = [];
  function locate(e) {
    return satellites.find((o) => Math.hypot(e.clientX - o.x, e.clientY - o.y) < o.radius)?.index;
  }
  function project(axis, camera, time) {
    satellites.length = 0;
    wire.visible = bead.visible = false;
    if (!ui.active()) return;
    const choice = items.find((i) => i.slot === ui.selection);
    const local = choice?.slot.place === 'active';
    for (const orb of axis.children) {
      if (!orb.visible || orb.userData.slot === undefined) continue;
      orb.getWorldPosition(at).project(camera);
      satellites.push({
        index: orb.userData.slot,
        x: (at.x + 1) * innerWidth * 0.5,
        y: (1 - at.y) * innerHeight * 0.5,
        radius: Math.max(15, innerHeight * axis.scale.x * 0.036)
      });
      if (local && choice.slot.index === orb.userData.slot) path.v0.copy(at);
    }
    if (!choice || (!local && !choice.offer)) return;
    if (!local) path.v0.copy(axis.position).project(camera);
    path.v1.copy(choice.group.position).project(choice.offer ? camera : lens);
    path.v0.z = path.v1.z = 0.97;
    path.v0.unproject(lens);
    path.v1.unproject(lens);
    path.v2.copy(path.v1);
    path.v1.lerp(path.v0, 0.42);
    path.v1.y -= 0.35;
    for (let i = 0; i < samples.count; i++) {
      path.getPoint(i / (samples.count - 1), at);
      samples.setXYZ(i, at.x, at.y, at.z);
    }
    samples.needsUpdate = true;
    path.getPoint(1 - ((time * 0.61) % 1), bead.position);
    wire.visible = bead.visible = true;
  }
  function update(time, camera, z, dt, drive, axis) {
    if (dirty) measure();
    camera.updateMatrixWorld();
    const compact = innerWidth < 940;
    for (const item of items) {
      const {slot, group, model, gimbal, collar, offer} = item;
      const selected = slot === ui.selection;
      const targeted = slot.element.classList.contains('targeted');
      const pick = slot.element.hasAttribute('data-pick');
      const broken = slot.element.classList.contains('broken');
      item.focus = dt ? T.MathUtils.damp(item.focus || 0, Number(selected), 12, dt) : Number(selected);
      const f = item.focus;
      const bob = Math.sin(time * 1.7 + slot.index * 0.78);
      let size = item.size;
      if (offer) {
        const n = slot.count;
        const wide = Math.min(1, camera.aspect * (compact ? 0.98 : 0.84));
        const side = (slot.index - (n - 1) * 0.5) * (n === 2 ? 3.57 : 2.04);
        const height = compact && n === 3 ? 2.45 : 2.27 - (n === 3 && slot.index === 1 ? 0.97 : 0);
        group.position.set(side * wide, height, z + 1.45 - 0.45 * drive.forward);
        size = Math.min(n === 2 ? 0.42 : 0.34, camera.aspect * (n === 2 ? 0.52 : 0.43));
        group.lookAt(camera.position);
        group.rotation.x = 0;
        at.copy(group.position).project(camera);
        const style = slot.element.style;
        style.left = (at.x + 1) * innerWidth * 0.5 + 'px';
        style.top = (1 - at.y) * innerHeight * 0.5 + 'px';
        const diameter = (size * 2.58 * innerHeight) / (0.933 * (camera.position.z - group.position.z));
        style.setProperty('--size', Math.max(43, diameter) + 'px');
      }
      group.scale.setScalar(size * (1 + f * (compact ? 0.1 : 0.21)) * (broken ? 0.72 : 1));
      group.visible = !(offer && ui.sailing) && !slot.element.classList.contains('gone');
      model.position.y = 0.052 * bob;
      model.rotation.set(
        0.105 * Math.sin(time + slot.index),
        0.18 * Math.sin(time * 0.8 + slot.index) + 0.23 + f * 0.41,
        0.045 * bob
      );
      gimbal.rotation.set(0.27 + 0.15 * bob, 0.38 * Math.sin(time * 0.63 + slot.index) + 0.22, 0);
      gimbal.material = pick || selected || slot === ui.glance ? lit : targeted ? target : gold;
      collar.material = selected || pick ? lit : gold;
    }
    project(axis, camera, time);
  }
  function draw(renderer) {
    if (hud.look || !band.children.length) return;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(foreground, lens);
    renderer.autoClear = true;
  }
  return {rebuild, update, draw, locate};
}
