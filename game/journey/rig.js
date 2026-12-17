import * as T from './vendor/three.module.min.js';
import {settlement} from './settlement.js';
import {socket} from './stations.js';
import {organ} from './organs.js';
import {metal, surface} from './materials.js';

// The HUD is a second perspective pass. It shares lighting with the journey,
// but has its own depth buffer so a passing rib cannot cover a control.
const gold = metal(1);
const rail = new T.TorusGeometry(1.24, 0.024, 8, 72);
const rim = new T.TorusGeometry(1.1, 0.035, 8, 72);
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
  return {group, model, gimbal, collar, offer, slot};
}

export function rig(scene, hud, ui, redraw, software) {
  const foreground = new T.Scene(),
    lens = new T.PerspectiveCamera(42, 1, 0.1, 30);
  const counters = settlement(foreground, lens, hud, redraw, software);
  const objects = new T.Group();
  scene.add(objects);
  const band = new T.Group();
  foreground.add(band);
  let treatment,
    items = [],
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
    // A recovered part leaves its socket in the world and joins the HUD.
    // Match the actual vacancy and new UID, including duplicate part types.
    const source = items.find(
      ({offer, group, slot}) =>
        offer &&
        group.visible &&
        slots.some(
          (next) =>
            next.place === 'offer' &&
            next.index === slot.index &&
            next.id === slot.id &&
            next.element.classList.contains('gone')
        )
    );
    const before = new Set(items.map((item) => item.slot.element.dataset.part));
    // An actual change to the targeted part starts the return pulse. Compare
    // the visible condition, including carried parts absent from the orbit.
    const condition = (slot) => slot.element.querySelector('.hearts')?.getAttribute('aria-label');
    const patient =
      hud.current.stop === 'clinic' &&
      slots.find(
        (next) =>
          next.element.dataset.part &&
          items.some(
            ({slot}) =>
              slot.element.dataset.part === next.element.dataset.part &&
              slot.info.querySelector('[data-key^="heal:"]') &&
              condition(next) !== condition(slot)
          )
      );
    treatment = patient ? {slot: patient, t: 0} : null;
    items = slots.map(mount);
    counters.rebuild(items);
    if (source) {
      const received = items.find(
        ({slot}) =>
          slot.id === source.slot.id && slot.element.dataset.part && !before.has(slot.element.dataset.part)
      );
      if (received) received.transfer = {start: source.group.position.clone(), scale: source.group.scale.x, t: 0};
    }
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
      item.pitch = item.slot.hit.getBoundingClientRect().width;
      const box = item.slot.hit.querySelector('.socket').getBoundingClientRect();
      const x = (box.left + box.width * 0.5) / innerWidth - 0.5;
      const y = 0.5 - (box.top + box.height * 0.5) / innerHeight;
      const z = 6.5 - Math.abs(x) * 2;
      const height = 2 * z * Math.tan((lens.fov * Math.PI) / 360);
      item.group.position.set(x * height * lens.aspect, y * height, -z);
      if (item.transfer) item.transfer.end = item.group.position.clone();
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
  function project(axis, camera, time, building) {
    satellites.length = 0;
    wire.visible = bead.visible = false;
    if (!ui.active()) return;
    const healing = treatment && building && !ui.selection;
    const choice = items.find((i) => i.slot === (healing ? treatment.slot : ui.selection));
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
    if (!choice || (!local && !choice.offer && !healing)) return;
    if (healing) path.v0.set(0.04, 2.84, 1.2).applyMatrix4(building.matrixWorld).project(camera);
    else if (!local) path.v0.copy(axis.position).project(camera);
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
    wire.material.color.setHex(healing ? 0x80ffed : 0xffd498);
    wire.material.opacity = healing ? 0.9 * (1 - Math.pow(treatment.t, 4)) : 0.88;
    bead.scale.setScalar(healing ? 2.5 : 1);
    path.getPoint(healing ? Math.min(1, treatment.t * 1.34) : 1 - ((time * 0.61) % 1), bead.position);
    wire.visible = bead.visible = true;
  }
  function update(time, camera, dt, axis, building, gate, still) {
    if (dirty) measure();
    camera.updateMatrixWorld();
    const compact = innerWidth < 940;
    for (const item of items) {
      const {slot, group, model, gimbal, collar, offer} = item;
      const selected = slot === ui.selection;
      const targeted = !counters.spinning && slot.element.classList.contains('targeted');
      const pick = slot.element.hasAttribute('data-pick') || slot.element.classList.contains('eligible');
      const broken = slot.element.classList.contains('broken');
      item.focus = dt ? T.MathUtils.damp(item.focus || 0, Number(selected), 12, dt) : Number(selected);
      const f = item.focus;
      const bob = Math.sin(time * 1.7 + slot.index * 0.78);
      let size = item.size;
      if (offer) {
        if (!building) {
          group.visible = false;
          continue;
        }
        const pile = hud.current.stop === 'heap';
        collar.visible = !pile;
        gimbal.visible = !pile || selected || slot === ui.glance;
        socket(building, hud.current.stop, slot.socket, slot.capacity, group.position);
        size = (pile ? 0.49 : 0.345) * building.scale.x;
        group.lookAt(camera.position);
        group.rotation.x = 0;
        at.copy(group.position).project(camera);
        const style = slot.element.style;
        style.left = (at.x + 1) * innerWidth * 0.5 + 'px';
        style.top = (1 - at.y) * innerHeight * 0.5 + 'px';
        const diameter = (size * 2.58 * innerHeight) / (0.933 * (camera.position.z - group.position.z));
        style.setProperty('--size', Math.max(43, diameter) + 'px');
      }
      if (item.transfer) {
        const move = item.transfer;
        move.t = dt ? Math.min(1, move.t + dt / 0.68) : 1;
        const f = T.MathUtils.smootherstep(move.t, 0, 1);
        at.copy(move.start).project(camera);
        at.z = move.end.clone().project(lens).z;
        at.unproject(lens);
        group.position.lerpVectors(at, move.end, f);
        group.position.y += Math.sin(f * Math.PI) * 0.52;
        group.lookAt(0, 0, 0);
        const startSize =
          (move.scale *
            (-move.end.z / camera.position.distanceTo(move.start)) *
            Math.tan((camera.fov * Math.PI) / 360)) /
          Math.tan((lens.fov * Math.PI) / 360);
        size = T.MathUtils.lerp(startSize, size, f);
        if (move.t === 1) delete item.transfer;
      }
      group.scale.setScalar(size * (1 + f * (compact ? 0.1 : 0.21)) * (broken ? 0.72 : 1));
      group.visible = !slot.element.classList.contains('gone');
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
    counters.update(time, camera, gate, still);
    project(axis, camera, time, building);
  }
  function draw(renderer) {
    if (hud.look || !band.children.length) return;
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(foreground, lens);
    renderer.autoClear = true;
  }
  function repair(dt) {
    if (!treatment) return 0;
    if (dt) treatment.t += dt / 1.15;
    if (!dt || treatment.t >= 1) {
      treatment = null;
      return 0;
    }
    return 1 - treatment.t;
  }
  return {rebuild, update, draw, locate, repair};
}
