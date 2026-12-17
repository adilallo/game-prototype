import * as T from './vendor/three.module.min.js';
import {metal, surface, tissue} from './materials.js';
import {heap} from './heap.js';
import {stride} from './route.js';

// Local space is shared by the structure, the controls and the actual
// parts and doses. Every site is anchored to the canal.
const gold = metal(1),
  silver = metal();
function enamel(rgb, rough = 0.16) {
  return surface(`
    float edge=pow(1.-abs(dot(N,V)),2.6);
    float grain=noise(pos.xy*90.)*.15+cloud(pos.zy*3.)*.34;
    vec3 base=vec3(${rgb})*(.56+.35*N.y+.2*N.z+grain);
    base+=mist*(.26*edge+${rough}*pow(sat(dot(R,normalize(vec3(-.6,.9,.25)))),11.));
    gl_FragColor=vec4(air(base),1.);
  `);
}
const iron = enamel('.095,.082,.115'),
  rust = enamel('.50,.205,.094'),
  hull = enamel('.065,.21,.22');
const ceramic = enamel('.83,.84,.73', 0.44),
  copper = enamel('.58,.33,.14', 0.45);
const lamp = surface('gl_FragColor=vec4(air(vec3(1.6,1.18,.58)),1.);');
const mint = surface('gl_FragColor=vec4(air(vec3(.32,1.55,1.24)),1.);');
const ruby = surface('gl_FragColor=vec4(air(vec3(1.65,.17,.1)),1.);');
const cube = new T.BoxGeometry(),
  round = new T.SphereGeometry(1, 18, 12);
const drum = new T.CylinderGeometry(1, 1, 1, 24),
  rim = new T.TorusGeometry(1, 0.078, 7, 40);
const pi = Math.PI,
  front = pi / 2;

// Collect repeated components into instanced batches. A station's geometry
// is constructed once, independently of the deal and of UI redraws.
function workshop() {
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
  function tube(m, r, ...coords) {
    const path = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)));
    root.add(new T.Mesh(new T.TubeGeometry(path, 28, r, 8, false), m));
  }
  function gear(x, y, z, r, mat, angle = 0) {
    ring(mat, x, y, z, r);
    ring(iron, x, y, z + 0.018, r * 0.66);
    cyl(mat, x, y, z, r * 0.25, 0.18, front);
    for (let j = 0; j < 16; j++) {
      const a = (j * pi) / 8 + angle;
      box(mat, x + r * Math.sin(a), y + r * Math.cos(a), z, r * 0.19, r * 0.32, 0.11, 0, 0, -a);
      if (j % 4 === 0) box(mat, x, y, z, r * 0.09, r * 1.9, 0.07, 0, 0, -a);
    }
  }
  function finish() {
    for (const {g, m, matrices} of batches.values()) {
      const mesh = new T.InstancedMesh(g, m, matrices.length);
      matrices.forEach((matrix, i) => mesh.setMatrixAt(i, matrix));
      root.add(mesh);
    }
    return root;
  }
  return {add, box, cyl, ball, ring, gear, tube, finish};
}
const sides = [-1, 1];
function dock(w, paint, light) {
  const {box, cyl, ball} = w;
  box(iron, 0, 0.39, -0.22, 5.86, 0.5, 1.7);
  box(paint, 0, 0.68, -0.18, 5.96, 0.14, 1.76);
  box(copper, 0, 0.48, 0.66, 5.8, 0.05, 0.05);
  for (let x = -2.7; x < 2.8; x += 0.3) ball(silver, x, 0.33, 0.66, 0.038);
  for (const s of sides) {
    for (const x of [1.26, 2.74]) {
      cyl(iron, s * x, -1.1, 0.5, 0.16, 3.95);
      cyl(paint, s * x, 0.65, 0.5, 0.21, 0.43);
      cyl(gold, s * x, 0.88, 0.5, 0.22, 0.065);
      ball(light, s * x, 0.93, 0.5, 0.085, 0.062, 0.085);
    }
  }
}
function clinic(w) {
  const {box, cyl, ball, ring, tube} = w;
  dock(w, hull, mint);
  box(hull, 0, 1.65, -0.58, 4.65, 1.9, 0.86);
  for (let i = -4; i <= 4; i++) {
    box(ceramic, i * 0.46, 1.71, -0.11, 0.433, 1.77, 0.09);
    box(hull, i * 0.46, 1.32, -0.052, 0.44, 0.15, 0.045);
  }
  box(hull, 0, 2.65, -0.53, 5.08, 0.25, 1.13);
  box(mint, 0, 2.77, -0.01, 4.57, 0.045, 0.05);
  for (const s of sides) {
    const x = s * 1.81;
    // Paired reservoirs and articulated treatment lamps.
    cyl(iron, x, 2.1, 0.12, 0.23, 2.7);
    cyl(ceramic, x, 2.14, 0.12, 0.295, 2.1);
    cyl(hull, x, 2.25, 0.12, 0.305, 0.97);
    cyl(mint, x, 2.23, 0.12, 0.313, 0.69);
    for (let j = 0; j < 9; j++) cyl(gold, x, 1.94 + j * 0.08, 0.12, 0.319, 0.012);
    for (const y of [1.06, 1.4, 2.85, 3.22]) cyl(silver, x, y, 0.12, 0.33, 0.086);
    ball(hull, x, 3.3, 0.12, 0.32, 0.26, 0.32);
    tube(copper, 0.075, [x, 3.3, 0.12], [x, 3.74, 0.13], [1.37 * s, 3.75, 0.17], [1.15 * s, 3.45, 0.33]);
    ball(ceramic, 1.15 * s, 3.38, 0.34, 0.29, 0.19, 0.29);
    cyl(mint, 1.15 * s, 3.29, 0.34, 0.255, 0.065);
    tube(
      hull,
      0.071,
      [x, 2.9, 0.13],
      [s * 2.55, 2.59, 0.22],
      [s * 2.36, 1.03, 0.55],
      [s * 1.03, 1.22, 0.69],
      [s * 0.78, 2.07, 0.56]
    );
    for (let k = 0; k < 4; k++) box(iron, s * 1.13, 1.76 + k * 0.125, 0.04, 0.49, 0.057, 0.07);
  }
  cyl(hull, 0, 3.05, 0.11, 0.84, 0.41, front);
  ring(gold, 0, 3.05, 0.34, 0.81);
  ring(mint, 0, 3.05, 0.35, 0.71);
  for (const vertical of [true, false])
    box(mint, 0, 3.05, 0.41, vertical ? 0.33 : 1.09, vertical ? 1.09 : 0.33, 0.14);
  box(iron, 0, 1.94, 0.19, 1.8, 0.61, 0.31);
  box(hull, 0, 1.94, 0.36, 1.73, 0.54, 0.07);
  for (const s of sides) ball(mint, s * 0.77, 1.95, 0.43, 0.055);
}

function dispensary(w) {
  const {box, cyl, ball} = w;
  dock(w, hull, mint);
  box(iron, 0, 2.19, -0.75, 5.35, 2.99, 0.49);
  for (const s of sides) box(copper, s * 2.63, 2.21, -0.48, 0.14, 3.05, 0.5);
  for (const y of [1.38, 1.57, 2.88, 3.63]) {
    box(hull, 0, y, -0.3, 5.22, 0.14, 0.81);
    box(mint, 0, y, 0.13, 5.12, 0.022, 0.04);
  }
  for (let j = -8; j <= 8; j++) {
    const x = j * 0.297;
    const mat = [ruby, mint, lamp][(j + 9) % 3];
    cyl(mat, x, 3.18, -0.18, 0.086, 0.31);
    ball(mat, x, 3.33, -0.18, 0.087, 0.09, 0.087);
    cyl(copper, x, 3.45, -0.18, 0.065, 0.13);
  }
  for (let i = -1; i < 2; i++) {
    const x = i * 1.62;
    box(hull, x, 2.18, -0.4, 1.45, 1.24, 0.22);
    cyl(gold, x, 1.68, 0.37, 0.49, 0.1);
    cyl(mint, x, 1.74, 0.37, 0.42, 0.025);
  }
}
function lender(w) {
  const {box, cyl, ball, ring} = w;
  dock(w, copper, lamp);
  cyl(iron, 0, 2, -0.32, 0.38, 2.65);
  cyl(gold, 0, 2, -0.3, 0.31, 2.7);
  ball(lamp, 0, 3.88, -0.32, 0.18);
  box(copper, 0, 3.47, -0.22, 4.37, 0.18, 0.2, 0, 0, 0.105);
  for (const s of sides) {
    const x = 1.78 * s,
      y = 2.04 + s * 0.19;
    for (const a of sides) box(gold, x + a * 0.32, y + 0.74, -0.22, 0.023, 1.57, 0.024, 0, 0, a * 0.42);
    ball(copper, x, y, -0.22, 0.76, 0.17, 0.66);
    ring(gold, x, y + 0.09, -0.22, 0.7, front);
    for (let j = -1; j <= 1; j++)
      for (let k = 0; k < (j === 0 ? 7 : 4); k++)
        cyl(k % 2 ? gold : copper, x + 0.31 * j, y + 0.175 + k * 0.074, -0.24, 0.21, 0.062);
    for (let j = 0; j < 4; j++) cyl(iron, x, 1.01 + j * 0.183, 0, 0.51, 0.16);
  }
  cyl(iron, 0, 3.48, -0.11, 0.44, 0.2, front);
  ring(gold, 0, 3.48, 0.02, 0.41);
  ring(lamp, 0, 3.48, 0.04, 0.23);
  box(iron, 0, 1.96, 0.17, 2.53, 1.2, 0.19);
}
function desk(w) {
  const {box, cyl, ball, ring} = w;
  dock(w, copper, lamp);
  box(iron, 0, 2.02, -0.44, 4.95, 2.63, 0.52);
  for (const s of sides) {
    for (let j = 0; j < 6; j++) {
      box(copper, 1.98 * s, 1.05 + j * 0.39, 0.01, 0.83, 0.36, 0.53);
      box(gold, 1.98 * s, 1.05 + j * 0.39, 0.29, 0.37, 0.07, 0.09);
      ball(lamp, 1.68 * s, 1.05 + j * 0.39, 0.29, 0.03);
    }
    cyl(gold, 2.23 * s, 3.42, -0.17, 0.041, 0.57);
    ball(lamp, 2.23 * s, 3.72, -0.17, 0.104);
  }
  for (let j = -1; j <= 1; j++) {
    const x = j * 0.87;
    cyl(ceramic, x, 3.05, 0.06, 0.37, 0.17, front);
    ring(gold, x, 3.05, 0.15, 0.36);
    box(iron, x + 0.055 * j, 3.16, 0.18, 0.033, 0.24, 0.023, 0, 0, -0.45 * j);
    ball(tissue, x, 3.05, 0.18, 0.06);
  }
  box(copper, 0, 1.21, 0.29, 5.18, 0.19, 0.94);
  box(lamp, 0, 1.31, 0.71, 4.72, 0.03, 0.03);
}
function certifier(w) {
  const {cyl, gear, box, ring} = w;
  dock(w, iron, ruby);
  for (const s of sides) {
    const x = s * 1.68;
    cyl(silver, x, 2.16, 0, 0.135, 2.8);
    cyl(rust, x, 1.3, 0, 0.245, 1.16);
    for (let j = 0; j < 6; j++) cyl(iron, x, 1.29 + j * 0.11, 0, 0.26, 0.039);
    gear(x, 3.16, -0.15, 0.54, copper);
  }
  box(rust, 0, 3.39, 0, 3.48, 0.44, 0.65);
  cyl(iron, 0, 3.21, 0, 0.6, 1.76);
  cyl(gold, 0, 2.86, 0, 0.64, 0.28);
  cyl(rust, 0, 2.55, 0, 0.98, 0.34);
  cyl(ruby, 0, 2.37, 0, 0.92, 0.07);
  cyl(copper, 0, 1.28, 0, 1.11, 0.31);
  ring(ruby, 0, 1.46, 0, 0.89, front);
  gear(0, 3.42, 0.68, 0.49, gold);
}

const builders = {heap, clinic, dispensary, desk, lender, certifier};
export function stations(scene) {
  const cache = new Map(),
    at = new T.Vector3();
  let current;
  return (view, camera, course, controls) => {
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
      builders[id](w);
      const model = w.finish();
      cache.set(id, model);
      scene.add(model);
    }
    current = cache.get(id);
    current.visible = true;
    const scale = Math.min(1, camera.aspect * 1.17);
    current.scale.setScalar(scale);
    current.position.set(0, 2.2 * (1 - scale), -view.step * stride - 9);
    current.updateMatrixWorld();
    if (controls) {
      const height = id === 'dispensary' ? 3.22 : id === 'clinic' ? 2.04 : 2;
      at.set(0, height, 0.48).applyMatrix4(current.matrixWorld).project(camera);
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
