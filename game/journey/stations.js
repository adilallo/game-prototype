import * as T from './vendor/three.module.min.js';
import {certifier, desk, dispensary, lender} from './growths.js';
import {clinic} from './clinic.js';
import {heap} from './heap.js';
import {stride} from './route.js';

// Local space is shared by the structure, the controls and the actual
// parts and doses. Every site is anchored to the canal.
const cube = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 18, 12);
const drum = new T.CylinderGeometry(1, 1, 1, 24),
  rim = new T.TorusGeometry(1, 0.078, 7, 40);
// Collect repeated components into instanced batches. A station's geometry
// is constructed once, independently of the deal and of UI redraws.
export function workshop() {
  const root = new T.Group(),
    batches = new Map(),
    temp = new T.Object3D();
  function add(g, m, x, y, z, a, b, c, rx = 0, ry = 0, rz = 0) {
    const key = g.uuid + m.uuid;
    if (!batches.has(key)) batches.set(key, {g, m, matrices: []});
    temp.position.set(x, y, z);
    temp.rotation.set(rx, ry, rz);
    temp.scale.set(a, b, c);
    temp.updateMatrix();
    batches.get(key).matrices.push(temp.matrix.clone());
  }
  const box = (...args) => add(cube, ...args);
  const ball = (m, x, y, z, a, b = a, c = a, ...rotation) => add(round, m, x, y, z, a, b, c, ...rotation);
  const cyl = (m, x, y, z, r, h, rx = 0, rz = 0) => add(drum, m, x, y, z, r, h, r, rx, 0, rz);
  const ring = (m, x, y, z, r, rx = 0, ry = 0) => add(rim, m, x, y, z, r, r, r, rx, ry);
  function moving(x, y, z) {
    const part = workshop();
    const pivot = new T.Group();
    pivot.position.set(x, y, z);
    root.add(pivot);
    return {
      ...part,
      pivot,
      finish() {
        const group = part.finish();
        group.position.copy(pivot.position).negate();
        pivot.add(group);
      }
    };
  }
  function finish() {
    for (const {g, m, matrices} of batches.values()) {
      const mesh = new T.InstancedMesh(g, m, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      root.add(mesh);
    }
    return root;
  }
  return {moving, add, box, cyl, ball, ring, finish};
}
const builders = {heap, clinic, dispensary, desk, lender, certifier};
const heights = {dispensary: 3.74, clinic: 1.86, desk: 1.84, certifier: 1.71, lender: 1.75};
export function stations(scene) {
  const cache = new Map(),
    at = new T.Vector3();
  let current;
  return (view, camera, course, controls, time = 0, healed = 0) => {
    const visible =
      view.phase === 'stop' &&
      !view.ending &&
      view.intro !== 'wake' &&
      view.intro !== 'parts' &&
      (!course || course.inbound);
    const id = visible && view.stop;
    if (current) current.visible = false;
    if (!builders[id]) return null;
    if (!cache.has(id)) {
      const w = workshop();
      const update = builders[id](w);
      const model = w.finish();
      model.userData.update = update;
      cache.set(id, model);
      scene.add(model);
    }
    current = cache.get(id);
    current.visible = true;
    const scale = Math.min(1, camera.aspect * 1.17);
    current.scale.setScalar(scale);
    const submersion = (course?.rise || 0) * 7 * scale;
    current.position.set(0, 2.2 * (1 - scale) - submersion, -view.step * stride - 9);
    current.userData.update?.({time, armed: controls?.classList.contains('aiming'), healed});
    current.updateMatrixWorld();
    if (controls) {
      at.set(0, heights[id], 0.48).applyMatrix4(current.matrixWorld).project(camera);
      controls.style.left = (1 + at.x) * 50 + '%';
      controls.style.top = (1 - at.y) * 50 + '%';
    }
    return current;
  };
}

export function socket(model, id, index, count, out) {
  if (id === 'heap')
    return out.set((index - (count - 1) * 0.5) * 2.98, 2.29, 1.08).applyMatrix4(model.matrixWorld);
  const spacing = 1.62;
  return out.set((index - (count - 1) * 0.5) * spacing, 2.29, 0.76).applyMatrix4(model.matrixWorld);
}
