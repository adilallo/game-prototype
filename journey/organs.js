import * as T from './vendor/three.module.min.js';
import {metal, surface, tissue} from './materials.js';

// Assemblies share immutable geometry and materials. Each mount gets its own
// transform, so the same object can sit on a plinth and in a reserve at once.
const silver = metal(),
  gold = metal(1);
const enamel = surface(`
  float rim=pow(1.-abs(dot(V,N)),2.);
  vec3 c=vec3(.028,.018,.065)+vec3(.19,.17,.27)*max(N.y,0.);
  c+=mist*(.54*rim+pow(max(0.,dot(R,normalize(vec3(.3,.9,.4)))),24.));
  gl_FragColor=vec4(c,1.);
`);
const jade = surface(`
  float rim=pow(1.-abs(dot(V,N)),1.7);
  vec3 c=mix(vec3(.015,.07,.135),vec3(.24,1.,.91),.35+.32*N.y+.5*rim);
  c+=mist*pow(max(0.,dot(R,normalize(vec3(-.4,.9,.6)))),8.);
  gl_FragColor=vec4(c,1.);
`);
const orb = new T.SphereGeometry(1, 24, 16),
  block = new T.BoxGeometry(1, 1, 1);
const barrel = new T.CylinderGeometry(1, 1, 1, 32);
const tau = 2 * Math.PI;
const cache = new Map();
function assemble(id) {
  const root = new T.Group();
  function mesh(geo, mat, x, y, z, a = 1, b = a, c = a) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.scale.set(a, b, c);
    root.add(m);
    return m;
  }
  const ball = (...args) => mesh(orb, ...args);
  const box = (...args) => mesh(block, ...args);
  function ring(r, w, mat = gold, x = 0, y = 0, z = 0) {
    return mesh(new T.TorusGeometry(r, w, 8, 48), mat, x, y, z);
  }
  function rod(mat, x, y, z, r, h, rx = 0, rz = 0) {
    const obj = mesh(barrel, mat, x, y, z, r, h, r);
    obj.rotation.set(rx, 0, rz);
    return obj;
  }
  function pipe(mat, r, ...points) {
    const path = new T.CatmullRomCurve3(points.map((p) => new T.Vector3(...p)));
    return mesh(new T.TubeGeometry(path, 30, r, 8), mat, 0, 0, 0);
  }
  function hub(x, y, z, r, mat = tissue) {
    rod(enamel, x, y, z, r, 0.26, Math.PI / 2);
    ring(r, 0.046, gold, x, y, z + 0.13);
    ball(mat, x, y, z + 0.14, r * 0.77, r * 0.77, r * 0.48);
  }
  const radial = (n, fn) => {
    for (let i = 0; i < n; i++) {
      const a = (tau * i) / n;
      fn(Math.cos(a), Math.sin(a), a, i);
    }
  };
  const pair = (fn) => [-1, 1].forEach(fn);
  function bolts(r, z, n = 8) {
    radial(n, (x, y) => ball(gold, r * x, r * y, z, 0.046));
  }
  function plate(x, y, z, w, h, d, mat) {
    box(mat, x, y, z, w, h, d);
    pair((s) => rod(gold, x + (s * w) / 2, y, z, d / 2, h));
  }
  // Give each moving assembly a pivot of its own. These nodes clone
  // with the mesh, so duplicate parts never share a pose.
  function joint(motion, amount, build) {
    const first = root.children.length;
    build();
    const node = new T.Group();
    node.userData.drive = {motion, amount};
    node.add(...root.children.slice(first));
    root.add(node);
  }
  switch (id) {
    case 'eye':
      ball(silver, 0, 0, 0, 0.81, 0.66, 0.57);
      pair((s) => pipe(gold, 0.085, [-1, 0, 0], [0, s * 0.65, 0.23], [1, 0, 0]));
      joint('iris', 1, () => {
        hub(0, 0, 0.54, 0.41);
        ball(enamel, 0, 0, 0.88, 0.092, 0.23, 0.045);
        ball(silver, -0.13, 0.14, 0.905, 0.055);
        bolts(0.49, 0.47, 12);
      });
      break;
    case 'payroll':
      joint('spinY', 1, () => {
        rod(enamel, 0, 0, 0, 0.6, 1.42);
        for (let i = -5; i <= 5; i++)
          ring(0.56, 0.071, i % 3 ? gold : silver, 0, i * 0.108, 0).rotation.x = Math.PI / 2;
        pair((s) => {
          rod(silver, 0, s * 0.68, 0, 0.79, 0.15);
          rod(gold, 0, s * 0.8, 0, 0.42, 0.16);
          ring(0.75, 0.042, gold, 0, s * 0.75, 0).rotation.x = Math.PI / 2;
        });
        hub(0, 0, 0.65, 0.26);
      });
      root.rotation.z = -0.37;
      break;
    case 'furnace':
      rod(enamel, 0, -0.06, 0, 0.64, 1.23);
      pair((s) => {
        joint('piston', s * 0.27, () => {
          rod(gold, 0, s * 0.64, 0, 0.77, 0.14);
          rod(silver, 0, s * 0.79, 0, 0.46, 0.2);
        });
      });
      radial(12, (x, y) => rod(silver, x * 0.66, 0, y * 0.66, 0.046, 1.12));
      hub(0, -0.08, 0.72, 0.51);
      for (let i = -1; i < 2; i++) box(gold, i * 0.145, -0.08, 0.99, 0.042, 0.62, 0.046);
      break;
    case 'cortex':
      pair((s) => {
        joint('spread', s * 0.22, () => {
          ball(jade, s * 0.365, 0, 0, 0.46, 0.66, 0.55);
          for (let i = -2; i <= 2; i++) {
            const t = i * 0.26;
            pipe(
              silver,
              0.094,
              [s * 0.08, t, 0.33],
              [s * 0.39, t + 0.14, 0.53],
              [s * (0.83 - 0.05 * i * i), t, 0.27],
              [s * 0.66, t - 0.12, -0.27]
            );
          }
          pipe(gold, 0.057, [s * 0.1, 0.68, 0.09], [s * 0.02, 0, 0.6], [s * 0.11, -0.76, 0.18]);
        });
      });
      hub(0, -0.33, 0.56, 0.23);
      break;
    case 'governor':
      ball(enamel, 0, 0, 0, 0.69);
      for (let i = 0; i < 3; i++)
        joint('orbit', i % 2 ? -1 : 1, () => {
          ring(0.86, 0.064, i === 0 ? gold : silver).rotation.set(0.82, 0, (i * tau) / 3, 'ZXY');
        });
      radial(3, (x, y) => ball(jade, x * 0.78, y * 0.78, 0.3, 0.19));
      hub(0, 0, 0.64, 0.4, jade);
      bolts(0.54, 0.44);
      break;
    case 'membrane':
      pair((s) => {
        joint('wing', s, () => {
          for (let i = 0; i < 5; i++) {
            const m = ball(
              i % 2 ? silver : jade,
              s * (0.65 - i * 0.107),
              0.21 - i * 0.092,
              i * 0.084,
              0.24,
              0.64,
              0.15
            );
            m.rotation.z = -s * 0.55;
          }
          pipe(gold, 0.045, [s * 0.94, 0.64, 0], [s * 0.66, -0.12, 0.28], [0, -0.84, 0.41]);
        });
      });
      hub(0, 0.08, 0.59, 0.22);
      break;
    case 'relay':
      pair((s) => {
        joint('spread', s * 0.28, () => {
          rod(silver, s * 0.62, 0, 0, 0.11, 1.38);
          pair((t) => {
            ball(jade, s * 0.62, t * 0.63, 0, 0.235);
            ring(0.25, 0.041, gold, s * 0.62, t * 0.63).rotation.x = 1.45;
          });
          pipe(gold, 0.054, [-0.6, 0.62 * s, 0], [-0.28, 0, 0.33], [0.28, 0, 0.33], [0.6, -0.62 * s, 0]);
        });
      });
      hub(0, 0, 0.35, 0.29);
      break;
    case 'lung':
      joint('breathe', 1, () => {
        pair((s) => {
          ball(tissue, s * 0.46, -0.085, 0, 0.39, 0.74, 0.43).rotation.z = s * 0.19;
          pipe(
            gold,
            0.09,
            [s * 0.1, 0.96, 0],
            [s * 0.11, 0.3, 0.28],
            [s * 0.39, -0.05, 0.43],
            [s * 0.63, -0.52, 0.28]
          );
          for (let i = 0; i < 5; i++) {
            const y = 0.32 - 0.18 * i;
            pipe(
              silver,
              0.041,
              [s * 0.2, y + 0.085, 0.27],
              [s * 0.51, y, 0.44],
              [s * (0.79 + 0.032 * i), y - 0.2, 0.03]
            );
          }
        });
      });
      break;
    case 'valve':
      rod(silver, 0, -0.14, 0, 0.36, 1.38, 0, Math.PI / 2);
      pair((s) => rod(gold, s * 0.79, -0.14, 0, 0.5, 0.21, 0, Math.PI / 2));
      rod(silver, 0, 0.29, 0, 0.13, 0.82);
      joint('spinY', 1, () => {
        ring(0.59, 0.11, tissue, 0, 0.74, 0).rotation.x = 1.14;
        rod(gold, 0, 0.74, 0, 0.075, 1.14, 0, 1.57);
      });
      hub(0, -0.16, 0.34, 0.34);
      break;
    case 'clutch':
      pair((s) => {
        joint('spread', -s * 0.25, () => {
          pipe(silver, 0.16, [0, -0.68, 0], [s * 0.67, -0.29, 0], [s * 0.62, 0.41, 0.06], [s * 0.39, 0.7, 0.15]);
          box(gold, s * 0.38, 0.64, 0.14, 0.23, 0.46, 0.34).rotation.z = s * 0.52;
          hub(s * 0.67, -0.15, 0.12, 0.16);
        });
      });
      ball(tissue, 0, 0.08, 0, 0.34);
      rod(gold, 0, -0.82, 0, 0.35, 0.26);
      break;
    case 'plate':
      for (let i = -1; i <= 1; i++) {
        const z = i * 0.26;
        joint('piston', -i * 0.27, () => {
          box(i === 0 ? enamel : silver, 0, -i * 0.28, z, 1.17, 0.17, 1.17).rotation.y = 0.77;
          box(gold, 0, -i * 0.28 + 0.084, z, 1.19, 0.042, 1.19).rotation.y = 0.77;
        });
      }
      ball(jade, 0, 0.41, -0.26, 0.22);
      root.rotation.x = 0.42;
      break;
    case 'vault':
      rod(enamel, 0, 0, 0, 0.81, 0.7, Math.PI / 2);
      ring(0.73, 0.12, silver, 0, 0, 0.33);
      joint('orbit', 1, () => {
        radial(8, (x, y, a) => {
          box(gold, 0.47 * x, 0.47 * y, 0.51, 0.49, 0.1, 0.16).rotation.z = a;
        });
      });
      hub(0, 0, 0.59, 0.32, jade);
      bolts(0.74, 0.46, 12);
      break;
    case 'bud':
      ball(tissue, 0, 0.16, 0, 0.39, 0.75, 0.42);
      radial(8, (x, y, a, i) => {
        joint('petal', a, () => {
          const petal = ball(i % 2 ? gold : silver, x * 0.39, -0.11, y * 0.39, 0.19, 0.75, 0.22);
          petal.rotation.set(0.64, -a + Math.PI / 2, 0, 'YXZ');
        });
      });
      ring(0.28, 0.075, gold, 0, -0.68).rotation.x = 1.4;
      break;
    case 'tender':
      ring(0.78, 0.093, silver);
      ring(0.63, 0.06, gold);
      radial(12, (x, y, a, i) => {
        ball(i % 2 ? gold : jade, x * 0.77, y * 0.77, 0, 0.091);
        box(silver, x * 0.46, y * 0.46, 0, 0.27, 0.045, 0.095).rotation.z = a;
      });
      hub(0, 0, 0, 0.33);
      joint('orbit', -1, () => {
        pair(
          (s) =>
            (mesh(
              new T.ConeGeometry(0.13, 0.69, 8),
              s === 1 ? tissue : gold,
              0.28 * s,
              0.28 * s,
              0.39
            ).rotation.z = s === 1 ? -0.785 : 2.355)
        );
      });
      break;
    case 'metabolic':
      for (let i = -1; i <= 1; i++) {
        const y = i === 0 ? 0.19 : -0.12;
        joint('piston', i === 0 ? -0.42 : 0.36, () => {
          ball(i === 0 ? tissue : jade, i * 0.5, y, 0, 0.237, 0.61, 0.24);
          pair((s) => rod(gold, i * 0.5, y + s * 0.53, 0, 0.177, 0.23));
          for (let j = -1; j <= 1; j++) ring(0.232, 0.028, silver, i * 0.5, y + j * 0.15, 0).rotation.x = 1.57;
        });
      }
      break;
    case 'shunt':
      joint('tilt', 0.59, () => {
        pair((s) => {
          pipe(silver, 0.13, [0, -0.78, 0], [s * 0.07, -0.12, 0], [s * 0.58, 0.27, 0.02], [s * 0.58, 0.75, 0]);
          rod(gold, s * 0.58, 0.73, 0, 0.24, 0.24);
          ball(jade, s * 0.58, 0.91, 0, 0.146);
        });
      });
      rod(gold, 0, -0.68, 0, 0.3, 0.25);
      hub(0, -0.07, 0.13, 0.33);
      break;
    case 'transit':
      pair((s) => {
        joint('spread', s * 0.36, () => {
          plate(s * 0.54, 0, 0, 0.4, 1.24, 0.21, silver);
          pair((t) => ball(gold, s * 0.54, t * 0.64, 0, 0.19));
        });
        rod(gold, 0, s * 0.32, 0, 0.076, 1, 0, Math.PI / 2);
      });
      hub(0, 0, 0.18, 0.51, jade);
      ring(0.32, 0.065, silver, 0, 0, 0.55).rotation.y = 0.51;
      break;
    case 'testament':
      joint('breathe', 1, () => {
        ball(tissue, 0, -0.24, 0, 0.6, 0.64, 0.53);
      });
      pair((s) => {
        pipe(
          gold,
          0.11,
          [0, 0.94, 0],
          [s * 0.13, 0.56, 0],
          [s * 0.62, -0.11, 0.02],
          [s * 0.39, -0.71, 0.25],
          [0, -0.88, 0.2]
        );
        pipe(silver, 0.046, [0, 0.62, 0], [s * 0.3, -0.01, 0.48], [0, -0.79, 0.19]);
      });
      rod(silver, 0, 0.78, 0, 0.25, 0.23);
      hub(0, -0.22, 0.53, 0.19);
      break;
    default: {
      // The five dose ampoules use different fills and collar counts.
      const n = ['redline', 'recovery', 'insulation', 'minute', 'absolution'].indexOf(id);
      ball([tissue, jade, silver, tissue, jade][n] || silver, 0, -0.11, 0, 0.47, 0.76, 0.47);
      rod(silver, 0, 0.56, 0, 0.24, 0.33);
      rod(gold, 0, 0.81, 0, 0.36, 0.21);
      for (let i = 0; i <= n; i++) ring(0.475, 0.037, gold, 0, -0.3 + i * 0.126).rotation.x = 1.57;
      root.rotation.z = -0.38;
    }
  }
  const bounds = new T.Box3().setFromObject(root);
  const center = bounds.getCenter(new T.Vector3()),
    size = bounds.getSize(new T.Vector3());
  root.position.copy(center).multiplyScalar(-1);
  const object = new T.Group();
  object.add(root);
  object.scale.setScalar(2 / Math.max(size.x, size.y, size.z));
  return object;
}
export function organ(id) {
  if (!cache.has(id)) cache.set(id, assemble(id));
  return cache.get(id).clone();
}

// Absolute local transforms. The last frame restores the rest pose even
// when a second activation interrupts the first or motion is disabled.
export function articulate(model, t) {
  const stroke = t >= 1 ? 0 : Math.sin(Math.PI * t);
  const spin = t >= 1 ? 0 : tau * t * t * (3 - 2 * t);
  for (const node of model.children[0].children) {
    const drive = node.userData.drive;
    if (!drive) continue;
    const a = drive.amount,
      d = stroke * a;
    switch (drive.motion) {
      case 'iris':
        node.scale.set(1 + 0.33 * d, 1 + 0.33 * d, 1 + 0.16 * d);
        break;
      case 'spinY':
        node.rotation.y = spin * a;
        break;
      case 'orbit':
        node.rotation.z = spin * a;
        break;
      case 'spread':
        node.position.x = d;
        break;
      case 'piston':
        node.position.y = d;
        break;
      case 'tilt':
        node.rotation.z = d;
        break;
      case 'wing':
        node.rotation.z = -d * 0.54;
        node.position.x = 0.22 * d;
        break;
      case 'breathe':
        node.scale.set(1 + 0.35 * d, 1 + 0.15 * d, 1 + 0.32 * d);
        break;
      case 'petal':
        node.position.set(0.34 * Math.cos(a) * stroke, -0.22 * stroke, 0.34 * Math.sin(a) * stroke);
        break;
    }
  }
}
