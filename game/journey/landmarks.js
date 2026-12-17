import * as T from './vendor/three.module.min.js';
import {metal, surface} from './materials.js';
import {length} from './route.js';

const brass = metal(1),
  chrome = metal();
const signal = surface('gl_FragColor=vec4(air(light*1.65),1.);');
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
export function landmarks(scene) {
  const root = new T.Group(),
    portal = new T.Group();
  root.visible = false;
  scene.add(root);
  root.add(portal);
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
  return function update(course, time) {
    root.visible = !!course && !course.inbound;
    if (!course) return;
    root.position.z = -course.origin - 8;
    portal.position.set(0, 2.2, -length - 3.5);
    portal.rotation.z = time * 0.035;
  };
}
