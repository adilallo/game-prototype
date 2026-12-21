import {fracture} from './fracture.js';
import * as T from './vendor/three.module.min.js';
import {organ} from './organs.js';
import {metal, tissue, generator} from './materials.js';

const TAU = Math.PI * 2;
const chrome = metal(),
  brass = metal(1),
  pearl = new T.SphereGeometry(1, 36, 24);
const bead = new T.SphereGeometry(1, 12, 8);
const rand = generator(933);
function jewel(parent, x, y, z, r, material, height = 1) {
  const obj = new T.Mesh(r < 0.095 ? bead : pearl, material);
  obj.scale.set(r, r * height, r);
  obj.position.set(x, y, z);
  parent.add(obj);
  return obj;
}

// Sweep a fluted, tapered sheath around a curved spine.
function leaf(parent, coords, radius, material, flat = 1, flutes = 0) {
  const curve = new T.CatmullRomCurve3(coords.map((p) => new T.Vector3(...p)));
  const steps = 36,
    sides = flutes ? 32 : 7;
  const frame = curve.computeFrenetFrames(steps, false);
  const pts = [],
    faces = [];
  for (let i = 0; i <= steps; i++) {
    const f = i / steps,
      center = curve.getPointAt(f);
    for (let j = 0; j < sides; j++) {
      const angle = (TAU * j) / sides;
      const w =
        radius * (0.004 + Math.pow(Math.sin(Math.PI * f), 0.73)) * (1 + 0.045 * Math.sin(flutes * angle + f * 3));
      const v = center
        .clone()
        .addScaledVector(frame.normals[i], w * Math.cos(angle))
        .addScaledVector(frame.binormals[i], flat * w * Math.sin(angle));
      pts.push(v.x, v.y, v.z);
      const a = i * sides + j,
        b = i * sides + ((j + 1) % sides);
      if (i < steps) faces.push(a, b, a + sides, b, b + sides, a + sides);
    }
  }
  const geometry = new T.BufferGeometry();
  geometry.setAttribute('position', new T.Float32BufferAttribute(pts, 3));
  geometry.setIndex(faces);
  geometry.computeVertexNormals();
  const obj = new T.Mesh(geometry, material);
  parent.add(obj);
  return obj;
}

// A reticle in world space. Scale marks belong to the System, never to the private channel.
function dial() {
  const c = document.createElement('canvas');
  c.width = c.height = 1536;
  const ctx = c.getContext('2d');
  ctx.translate(768, 768);
  ctx.fillStyle = ctx.strokeStyle = '#fff1c5';
  function circle(radius, width, start = 0, end = TAU) {
    ctx.lineWidth = width;
    ctx.beginPath();
    ctx.arc(0, 0, radius, start, end);
    ctx.stroke();
  }
  circle(608, 2.7);
  circle(638, 1.3);
  circle(473, 1.2);
  for (let i = 0; i < 12; i++) {
    const a = (i * TAU) / 12;
    circle(561, 2.5, a + 0.06, a + 0.46);
    circle(657, 1.8, a + 0.1, a + 0.31);
  }
  for (let i = 0; i < 240; i++) {
    const major = i % 20 === 0;
    ctx.fillRect(-1, 578, major ? 4 : 2, major ? 76 : i % 5 ? 14 : 25);
    if (major) {
      ctx.beginPath();
      ctx.moveTo(0, 654);
      ctx.lineTo(9, 680);
      ctx.lineTo(0, i % 60 === 0 ? 750 : 706);
      ctx.lineTo(-9, 680);
      ctx.fill();
    }
    ctx.rotate(TAU / 240);
  }
  const map = new T.CanvasTexture(c);
  return new T.Mesh(
    new T.PlaneGeometry(4, 4),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.85,
      side: T.DoubleSide
    })
  );
}

// The same family sign surrounds a part on the instrument and on the HUD.
// Closed, beveled tubes keep the signs legible when the camera turns.
function setting(points) {
  const path = new T.CurvePath();
  const vertices = points.map(([x, y]) => new T.Vector3(x * 0.17, y * 0.17, 0));
  vertices.forEach((p, i) => path.add(new T.LineCurve3(p, vertices[(i + 1) % vertices.length])));
  return new T.TubeGeometry(path, 48, 0.013, 6, true);
}
const settings = {
  circle: new T.TorusGeometry(0.153, 0.013, 8, 48),
  square: setting([
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1]
  ]),
  diamond: setting([
    [0, 1.2],
    [1.1, 0],
    [0, -1.2],
    [-1.1, 0]
  ]),
  triangle: setting([
    [0, 1.36],
    [-1.2, -0.84],
    [1.2, -0.84]
  ]),
  bar: setting([
    [-0.66, -1.2],
    [0.66, -1.2],
    [0.66, 1.2],
    [-0.66, 1.2]
  ]),
  cross: setting([
    [0.5, 0.5],
    [1.2, 0.5],
    [1.2, -0.5],
    [0.5, -0.5],
    [0.5, -1.2],
    [-0.5, -1.2],
    [-0.5, -0.5],
    [-1.2, -0.5],
    [-1.2, 0.5],
    [-0.5, 0.5],
    [-0.5, 1.2],
    [0.5, 1.2]
  ])
};
function casing(wing, small = false) {
  for (let i = 0; i < (small ? 2 : 5); i++) {
    const u = i * 0.1;
    // A split in the casing exposes the red kernel.
    leaf(
      wing,
      [
        [0.03, -1.22 + 0.12 * i, 0.04],
        [0.22 + u, -0.55, 0.39 - u * 1.4],
        [0.33 + u, 0.05, 0.48 - u * 1.6],
        [0.25 + u, 0.55, 0.36 - u * 1.4],
        [0.16 + u, 0.8, 0.15],
        [0.25 + u * 1.6, 1.24 - u, -0.08]
      ],
      0.141 - i * 0.013,
      i === 1 ? brass : chrome,
      1.5,
      6
    );
  }
  for (let i = 0; i < (small ? 1 : 4); i++) {
    const u = i * 0.074;
    leaf(
      wing,
      [
        [0.06, -1.25, 0.015],
        [0.3 + u, -0.57, -0.41],
        [0.62 + u, 0.18, -0.31],
        [0.84 + u, 0.42, -0.13],
        [0.98 + u, 0.85 + u, 0.05]
      ],
      0.103 - i * 0.019,
      chrome,
      1,
      5
    );
  }
}

// Retain the split shell and the kernel at meter scale. No satellites or
// decorative hairs, and no extra draws from the vessel's detail generator.
export function valueMark() {
  const heart = new T.Group();
  jewel(heart, 0, 0.12, 0.05, 0.5, tissue, 1.4);
  for (const side of [-1, 1]) {
    const wing = new T.Group();
    wing.scale.x = side;
    casing(wing, true);
    heart.add(wing);
  }
  return heart;
}

// An empty setting opens like an iris. A segmented rim marks a place
// earned for a future body, a continuous rim one this body can fill.
const arc = new T.TorusGeometry(0.20, 0.015, 8, 12, TAU/9);
const cradle = new T.TorusGeometry(0.222, 0.014, 8, 56);
const glint = new T.MeshBasicMaterial({color:0xffdb85});
const available = new T.MeshBasicMaterial({color:0x93ffeb});
function aperture(parent) {
  const frame = new T.Group();
  const ring = new T.Mesh(cradle,available);
  frame.add(ring);
  const iris = new T.Group();
  frame.add(iris);
  for (let i=0; i<6; i++) {
    const arm = new T.Group();
    arm.rotation.z = TAU*i/6;
    const arclet = new T.Mesh(arc,glint);
    arm.add(arclet);
    const blade = jewel(arm,0.11,0,0,0.033,brass,2.35);
    blade.rotation.z = -0.42;
    iris.add(arm);
  }
  parent.add(frame);
  return (opened, usable) => {
    ring.visible = usable;
    iris.rotation.z = (1-opened)*1.8;
    for (const arm of iris.children) {
      arm.children[0].material = usable ? available : glint;
      arm.children[1].position.x = 0.071 + opened*0.163;
      arm.children[1].rotation.y = opened*1.12;
    }
    frame.scale.setScalar(0.32 + opened*0.68);
  };
}

export function vessel(scene) {
  const axis = new T.Group(),
    heart = new T.Group(),
    halo = dial();
  scene.add(axis);
  axis.add(heart, halo);
  halo.position.z = -0.74;
  const seed = jewel(heart, 0, 0.12, 0.05, 0.5, tissue, 1.36);
  const shells = [],
    orbs = [];
  for (const s of [-1, 1]) {
    const wing = new T.Group();
    wing.scale.x = s;
    heart.add(wing);
    shells.push(wing);
    casing(wing);
    for (let i = 0; i < 9; i++) {
      const u = i * 0.043;
      leaf(
        wing,
        [
          [0.06, -1.25 + 0.06 * i, 0],
          [0.16 + u, -0.86 + u, 0.33],
          [0.58 + u, -0.53, 0.19 - u],
          [0.77 + u, 0.02, 0.1],
          [0.72 + u, 0.54, -0.25],
          [0.43 + u, 0.83 + u, -0.41]
        ],
        0.01 + rand() * 0.026,
        i % 3 ? chrome : brass
      );
    }
    for (let i = 0; i < 50; i++) {
      const a = rand() * Math.PI,
        r = 0.55 + rand() * 0.31;
      jewel(
        wing,
        r * Math.sin(a),
        0.045 + Math.cos(a) * r * 1.25,
        rand() * 0.43 - 0.16,
        0.016 + rand() ** 4 * 0.081,
        i % 5 ? brass : tissue
      );
    }
    for (let i = 0; i < 8; i++) {
      const x = rand() * 0.74 + 0.1,
        y = -rand() * 0.66;
      leaf(
        wing,
        [
          [0.14, -0.39, 0.25],
          [x, y, 0.2],
          [x * 0.91, y - 0.37, 0.13],
          [x * 0.61, y - 0.75, 0.12]
        ],
        0.006,
        brass
      );
      jewel(wing, x * 0.61, y - 0.75, 0.12, 0.013 + rand() * 0.025, chrome, 1.7);
    }
  }
  jewel(heart, 0, -1.35, 0, 0.053, brass, 1.45);
  jewel(heart, 0, 1.17, 0, 0.082, brass);
  // Each exposed component gets one satellite. Its mass follows value,
  // and dimming and falling away follow actual Condition and removal.
  for (let i = 0; i < 5; i++) {
    const g = new T.Group();
    axis.add(g);
    const kernel = new T.Group();
    g.add(kernel);
    kernel.scale.setScalar(0.131);
    const rim = new T.Mesh(settings.circle, brass);
    g.add(rim);
    const socket = new T.Group();
    g.add(socket);
    orbs.push({g, kernel, rim, socket, openSlot:i >= 3 ? aperture(socket) : null});
  }

  return function update(time, view, focus, hit, freedom, focused, fractures) {
    const {parts, ending} = view;
    const fallen = ending && ending !== 'escape';
    const sound = parts.filter((p) => p.condition > 0).length;
    seed.scale.y = 0.42 + sound * 0.085;
    seed.scale.x = 0.49 + Math.sin(time * 2.55) * 0.035 + hit * 0.07;
    shells.forEach((wing, i) => {
      wing.rotation.z =
        (i ? 1 : -1) * (-0.033 * Math.sin(time * 1.5) - focus * 0.11 - (fallen ? 0.65 : 0) - hit * 0.13);
    });
    halo.visible = !freedom && !fallen;
    halo.rotation.z = time * 0.027;
    halo.rotation.y = Math.sin(time * 0.32) * 0.17;
    heart.rotation.y = 0.23 * Math.sin(time * 0.39) + 0.14;
    heart.rotation.z = fallen ? 1.19 : 0.058 * Math.sin(time * 0.45);
    heart.position.y = 0.04 * Math.cos(time * 0.92);
    // A part taken at Harvest leaves the body. Its place cannot be refilled.
    const count = view.test === 'harvest' ? parts.length : view.milestone?.count ?? view.capacity ?? parts.length;
    const opened = T.MathUtils.smoothstep(view.reveal?.progress ?? 1, 0, 1);
    const expansion = view.reveal ? Math.sin(opened*Math.PI) : 0;
    const spacing = T.MathUtils.lerp(Math.max(count-1,parts.length),count,opened);
    orbs.forEach(({g, kernel, rim, socket, openSlot}, i) => {
      const p = parts[i];
      g.visible = !fallen && (!!p || (i >= 3 && i < count && !ending));
      if (!g.visible) return;
      const newest = view.reveal && i === count-1;
      const a = (TAU * i) / (newest ? count : spacing) + 0.57 + time * 0.083;
      const radius = (1.43 + focus * 0.26) * (newest ? opened : 1);
      const depth = 0.4 * Math.sin(a * 3);
      g.position.set(Math.cos(a) * radius, Math.sin(a) * radius, newest ? T.MathUtils.lerp(1.1,depth,opened) : depth);
      kernel.visible = !!p;
      socket.visible = !p;
      if (!p) {
        delete g.userData.slot;
        rim.visible = false;
        openSlot(newest ? opened : 1, i < view.capacity);
        g.scale.setScalar(newest ? opened + expansion*0.78 : 1);
        return;
      }
      const selected = String(p.uid) === focused;
      const damage = fractures.get(String(p.uid));
      g.scale.setScalar(
        (selected ? 1.9 : 1) * (0.79 + Math.min(10, p.value) * 0.057) * (1 - 0.32 * (damage?.open || 0))
      );
      if (kernel.userData.id !== p.id) {
        kernel.clear();
        kernel.add(organ(p.id));
        kernel.userData.id = p.id;
      }
      fracture(kernel.children[0], p.id, damage);
      kernel.rotation.y = 0.29 * Math.sin(a + time);
      g.userData.slot = i;
      rim.visible = Boolean(p.sign);
      rim.geometry = settings[p.sign] ?? settings.circle;
      rim.material = !p.condition ? tissue : selected || p.boon ? chrome : brass;
      rim.scale.y = p.condition / p.max;
      rim.rotation.z = 0.15 * Math.sin(time + a);
    });
    return axis;
  };
}
