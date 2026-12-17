import * as T from './vendor/three.module.min.js';
import {metal, surface, tissue} from './materials.js';
import {organ} from './organs.js';
import {length} from './route.js';

const brass = metal(1),
  chrome = metal();
const pearl = surface(`
  float f=pow(1.-abs(dot(N,V)),1.7);
  gl_FragColor=vec4(air(mix(vec3(.18,.89,.91),vec3(1.,1.,.87),f+.36*max(0.,N.y))),1.);
`);
const signal = surface('gl_FragColor=vec4(air(light*1.65),1.);');
const obsidian = surface('gl_FragColor=vec4(air(vec3(.025,.01,.065)+mist*.32*pow(1.-abs(dot(N,V)),2.)),1.);');
const sphere = new T.SphereGeometry(1, 20, 14);
const circle = new T.TorusGeometry(1, 0.033, 8, 64);
const ray = new T.CylinderGeometry(0.016, 0.008, 1, 6);
const tau = Math.PI * 2;
function put(parent, shape, mat, x, y, z, a = 1, b = a, c = a) {
  const mesh = new T.Mesh(shape, mat);
  mesh.position.set(x, y, z);
  mesh.scale.set(a, b, c);
  parent.add(mesh);
  return mesh;
}
function ring(group, mat, r, z = 0) {
  return put(group, circle, mat, 0, 0, z, r);
}
function spindle(group) {
  put(group, ray, brass, 0, -1.8, 0, 5, 2.7, 5);
  for (let j = 0; j < 8; j++)
    put(group, sphere, brass, 0, -0.92 - j * 0.22, 0, 0.09 + j * 0.015, 0.044, 0.09 + j * 0.015);
  put(group, ray, signal, 0, 3.8, 0, 0.5, 6, 0.5);
  for (let i = 0; i < 3; i++) {
    const wave = put(group, circle, pearl, 0, -2.58, 0, 0.42 + i * 0.22);
    wave.rotation.x = Math.PI / 2;
  }
}
function lens() {
  const root = new T.Group(),
    shutter = new T.Group();
  root.add(shutter);
  spindle(root);
  ring(root, brass, 0.86);
  ring(root, signal, 0.78);
  put(root, sphere, obsidian, 0, 0, 0, 0.66, 0.66, 0.35);
  put(root, sphere, tissue, 0, 0, 0.26, 0.49, 0.49, 0.28);
  const pupil = put(root, sphere, obsidian, 0, 0, 0.54, 0.17, 0.27, 0.085);
  ring(root, chrome, 0.48, 0.36);
  const blades = [];
  for (let j = 0; j < 14; j++) {
    const pivot = new T.Group();
    shutter.add(pivot);
    pivot.rotation.z = (j * tau) / 14;
    const blade = put(pivot, sphere, j % 2 ? chrome : brass, 0, 0.52, 0.53, 0.11, 0.31, 0.052);
    blades.push(blade);
    put(pivot, sphere, signal, 0, 0.88, 0, 0.035, 0.11, 0.035);
  }
  const scan = ring(root, pearl, 1);
  const projection = new T.Group();
  root.add(projection);
  projection.position.z = 0.87;
  return {
    root,
    update(t, k, seen, part) {
      if (projection.userData.id !== part?.id) {
        projection.clear();
        projection.userData.id = part?.id;
        if (part) projection.add(organ(part.id));
      }
      projection.scale.setScalar(0.49 * k);
      projection.rotation.y = 0.48 * Math.sin(0.83 * t);
      projection.visible = seen;
      shutter.rotation.z = t * 0.12 + k * 1.1;
      for (const blade of blades) {
        blade.position.y = 0.54 + k * 0.24;
        blade.rotation.z = 0.42 + k * 0.85;
      }
      pupil.scale.x = 0.12 + k * 0.1;
      pupil.position.x = 0.067 * Math.sin(t);
      scan.visible = seen;
      scan.position.z = 0.73 + Math.sin(t * 1.8) * 0.5;
      scan.scale.setScalar(0.92 + 0.15 * Math.sin(t * 1.8));
    }
  };
}

// A playable pipe for each HUD position. Its height follows public value.
function pipes() {
  const root = new T.Group();
  spindle(root);
  const pipes = [];
  for (let j = 0; j < 5; j++) {
    const stem = new T.Group();
    root.add(stem);
    put(stem, new T.CylinderGeometry(0.115, 0.075, 1.45, 16), brass, 0, 0, 0);
    for (const y of [-0.65, -0.5, 0.64, 0.7]) put(stem, sphere, chrome, 0, y, 0, 0.133, 0.043, 0.133);
    const cap = put(stem, sphere, signal, 0, 0.78, 0, 0.103, 0.23, 0.103);
    const key = put(stem, sphere, obsidian, 0, -0.24, 0.075, 0.085, 0.16, 0.085);
    pipes.push({stem, cap, key});
  }
  const dial = ring(root, brass, 1.08);
  const wave = ring(root, pearl, 0.95);
  return {
    root,
    update(t, k, seen, part, parts) {
      dial.rotation.y = 0.68 * Math.sin(t);
      wave.visible = seen;
      wave.scale.setScalar(0.91 + 0.23 * Math.sin(3 * t));
      pipes.forEach(({stem, cap, key}, i) => {
        const p = parts[i];
        stem.visible = !!p;
        if (!p) return;
        const played = seen && part?.uid === p.uid;
        stem.position.set((i - (parts.length - 1) * 0.5) * 0.36, -0.16 + (played ? 0.21 : 0), 0);
        stem.scale.y = 0.55 + Math.min(9, p.value) * 0.087;
        key.material = played ? tissue : obsidian;
        cap.material = played ? pearl : signal;
        cap.scale.y = played ? 0.42 + 0.15 * Math.sin(6 * t) : 0.13;
      });
    }
  };
}

function conch() {
  const root = new T.Group(),
    heart = new T.Group();
  spindle(root);
  root.add(heart);
  put(heart, sphere, pearl, 0, 0, 0, 0.42);
  const leaves = [],
    lights = [];
  for (let i = 0; i < 17; i++) {
    const pivot = new T.Group();
    heart.add(pivot);
    pivot.rotation.z = (i * tau) / 17;
    const frond = new T.Group();
    pivot.add(frond);
    frond.position.y = 0.25;
    put(frond, sphere, i % 2 ? chrome : brass, 0, 0.37, 0, 0.127, 0.48, 0.081);
    put(frond, sphere, pearl, 0, 0.66, 0.072, 0.052, 0.21, 0.043);
    leaves.push(frond);
  }
  for (let j = 0; j < 44; j++) lights.push(put(root, sphere, j % 3 ? pearl : signal, 0, 0, 0, 0.034, 0.09, 0.031));
  return {
    root,
    update(t, k, seen) {
      heart.rotation.z = -t * 0.17;
      leaves.forEach((leaf, i) => (leaf.rotation.x = 1.1 - 1.47 * k + 0.16 * Math.sin(t * 1.6 + i * 0.7)));
      lights.forEach((m, i) => {
        m.visible = seen;
        const f = (i / 44 + t * 0.14) % 1,
          a = i * 2.4 + f * 4,
          r = 0.32 + k * f * 2.8;
        m.position.set(Math.cos(a) * r, Math.sin(a) * r + f * 2, Math.sin(i) * f * 2);
        m.rotation.z = a;
        m.scale.setScalar(0.051 * (1 - f * f));
      });
    }
  };
}

export function landmarks(scene) {
  const root = new T.Group(),
    portal = new T.Group();
  root.visible = false;
  scene.add(root);
  const sites = {eye: lens(), shell: conch(), pipes: pipes()};
  root.add(portal, ...Object.values(sites).map((s) => s.root));
  ring(portal, brass, 2.61);
  ring(portal, signal, 2.49);
  ring(portal, chrome, 2.36);
  for (let i = 0; i < 28; i++) {
    const a = (tau * i) / 28;
    const m = put(
      portal,
      sphere,
      i % 4 ? brass : signal,
      2.66 * Math.sin(a),
      2.66 * Math.cos(a),
      0,
      0.029,
      i % 4 ? 0.18 : 0.41,
      0.05
    );
    m.rotation.z = -a;
  }
  for (let j = 0; j < length; j += 2)
    for (const side of [-1, 1]) {
      put(root, sphere, signal, side * 1.45, 0.09, -j, 0.043, 0.065, 0.24);
      if (j % 6 === 0) put(root, ray, brass, side * 1.45, 0.05, -j, 2, 0.24, 2);
    }
  const projected = new T.Vector3();
  return function update(course, time, camera, dt, labels) {
    root.visible = !!course;
    if (!course) return;
    root.position.z = -course.origin - 8;
    portal.position.set(0, 2.2, -length - 3.5);
    portal.rotation.z = time * 0.035;
    for (const site of Object.values(sites)) site.root.visible = false;
    for (const [i, s] of course.stops.entries()) {
      const site = sites[s.kind],
        delta = s.distance - course.distance;
      const found = Boolean(course.found & (1 << i));
      const size = Math.min(1, camera.aspect * 1.02);
      site.root.position.set(s.side * 2.35 * size, 2.6, -s.distance);
      site.root.scale.set(size, size, size);
      site.root.rotation.y = -s.side * 0.21;
      // The instrument passes out of view behind the pilot.
      site.root.visible = delta > -5.2 && delta < 21;
      site.k = dt ? T.MathUtils.damp(site.k || 0, Number(found), 4.5, dt) : Number(found);
      site.update(time, site.k, found, course.subject, course.parts);
      site.root.getWorldPosition(projected).project(camera);
      const label = labels[i];
      label.hidden = !site.root.visible || delta > 14 || Math.abs(projected.x) > 0.94;
      if (!label.hidden) {
        label.style.left = (1 + projected.x) * 50 + '%';
        label.style.top = (1 - projected.y) * 50 + '%';
        const width = (innerHeight * size * 2.1) / ((8 + delta) * 0.933);
        label.style.setProperty('--diameter', Math.max(48, width) + 'px');
      }
    }
  };
}
