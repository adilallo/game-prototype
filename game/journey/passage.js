import * as T from './vendor/three.module.min.js';
import {generator, cliff, shell, fiber, sky, flower, water, surface} from './materials.js';

const V = (...p) => new T.Vector3(...p);
const random = generator(401);
function batch(group, geo, mat, placements) {
  const mesh = new T.InstancedMesh(geo, mat, placements.length),
    object = new T.Object3D();
  placements.forEach(([x, y, z, w, h, b, rx = 0, ry = 0, rz = 0], i) => {
    object.position.set(x, y, z);
    object.rotation.set(rx, ry, rz);
    object.scale.set(w, h, b);
    object.updateMatrix();
    mesh.setMatrixAt(i, object.matrix);
  });
  group.add(mesh);
  return mesh;
}

// Rib segments have their own shells, exposed roots and hanging filaments.
// Recycle only the segments already behind the camera.
const arch = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    V(10, -2, 0),
    V(7, 0.2, 0),
    V(5.3, 3, -0.6),
    V(5.1, 5.5, -0.2),
    V(4, 8, 0.5),
    V(1.6, 10.1, 0.8),
    V(-2, 11, 0.4),
    V(-8, 15, 0)
  ]),
  48,
  0.78,
  16
);
const vein = new T.TubeGeometry(
  new T.CatmullRomCurve3([
    V(7, -0.2, 0),
    V(4, 0.38, -0.9),
    V(3, 0.02, -0.1),
    V(3.9, 1.7, 0),
    V(5, 6, -0.4),
    V(4, 8, 0),
    V(1, 10, 0)
  ]),
  36,
  0.034,
  5
);
const stone = new T.IcosahedronGeometry(1, 1);
const petal = new T.ConeGeometry(0.055, 1, 5);
petal.translate(0, 0.5, 0);
const strand = new T.CylinderGeometry(0.007, 0.007, 1, 4);
const bead = new T.SphereGeometry(1, 8, 6);
const ember = surface('gl_FragColor=vec4(air(light*1.6),1.);');
const scan = surface(
  `
  if(pos.y<0.) discard;
  float pattern=step(.68,noise(vec2(floor(st.x*60.),floor(st.y*22.+tm*.42))));
  gl_FragColor=vec4(light, .04+.26*pattern);
`,
  {transparent: true, depthWrite: false}
);
const panel = new T.PlaneGeometry(3, 7);

function bank(index) {
  const section = new T.Group();
  const rocks = [],
    flutes = [],
    veins = [],
    threads = [],
    beads = [],
    buds = [],
    screens = [];
  for (const side of [-1, 1]) {
    const z0 = 2 - random() * 4,
      width = 0.94 + random() * 0.36,
      h = 0.87 + random() * 0.42;
    for (let i = 0; i < 6; i++) {
      const x = side * (i * 0.33 - 1.15),
        z = z0 - i * 0.51;
      flutes.push([x, 0, z, side * width, h, 1, 0, 0, side * 0.033 * i]);
    }
    for (let i = 0; i < 8; i++)
      veins.push([
        side * (random() * 1.1 - 0.6),
        0,
        z0 + random() * 3,
        side * (0.76 + random() * 0.42),
        h,
        0.6 + random(),
        0.06 * random(),
        side * 0.1 * random()
      ]);
    for (let i = 0; i < 18; i++) {
      const x = side * (1.75 + random() * 4.5),
        z = z0 + random() * 2,
        y = 0.35 + random() * 7;
      threads.push([x, y + 5, z, 1, 10, 1]);
      const r = 0.016 + random() ** 4 * 0.085;
      beads.push([x, y, z, r, 2 * r, r]);
    }
    for (let i = 0; i < 62; i++) {
      const x = 2.3 + random() * 7,
        z = random() * 14 - 7;
      const scale = (x - 1.9) * (0.21 + random() * 0.41);
      rocks.push([
        side * x,
        -0.1,
        z,
        scale,
        scale * (0.5 + random() * 0.6),
        scale,
        random() * 0.3,
        random(),
        random()
      ]);
    }
    for (let i = 0; i < 11; i++) {
      const x = side * (6 + random() * 12),
        z = random() * 14 - 7;
      rocks.push([x, 0, z, 1 + random() * 3, 3 + random() * 13, 2, random() * 0.3, random(), side * 0.18]);
    }
    for (let i = 0; i < 20; i++) {
      // Keep the water around the tagged shells clear of the tallest reeds.
      const x = side * (2.55 + random() * 2.25),
        z = random() * 14 - 7,
        y = 0.08 + (Math.abs(x) - 2) * 0.38;
      const s = 0.12 + random() * 0.87;
      for (let j = 0; j < 16; j++) {
        buds.push([
          x + random() * 0.42,
          y - 0.23,
          z + random() * 0.37,
          s,
          s * (0.6 + random()),
          s,
          random() - 0.5,
          random(),
          random() * 1.9 - 0.95
        ]);
      }
    }
    screens.push([side * 3.8, 4, z0 + 1, 1, 1, 1, 0, -side * 0.6]);
  }
  batch(section, stone, cliff, rocks);
  batch(section, arch, shell, flutes);
  batch(section, vein, fiber, veins);
  batch(section, strand, fiber, threads);
  batch(section, bead, ember, beads);
  batch(section, petal, flower, buds);
  const panels = batch(section, panel, scan, screens);
  section.position.z = -index * 14 - 10;
  return {section, panels};
}

function pollen() {
  const points = new T.BufferGeometry();
  const coords = Array.from({length: 1300}, () => [random() * 32 - 16, random() * 12, random() * 49 - 46]).flat();
  points.setAttribute('position', new T.Float32BufferAttribute(coords, 3));
  const material = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    blending: T.AdditiveBlending,
    vertexShader: `varying float strength;
      void main(){
        vec4 mv=modelViewMatrix*vec4(position,1.);
        strength=smoothstep(0.,4.,-mv.z)*(1.-smoothstep(14.,43.,-mv.z));
        gl_Position=projectionMatrix*mv;
        gl_PointSize=clamp(27./-mv.z,1.,7.);
      }`,
    fragmentShader: `varying float strength;
      void main(){gl_FragColor=vec4(1.,.74,.43,strength*(1.-smoothstep(.04,.5,distance(gl_PointCoord,vec2(.5)))));}`
  });
  return new T.Points(points, material);
}

// The camera always stays level. A second, submerged eye gives the correct
// planar reflection even when travelling or looking sideways.
export function passage(scene, mirror, size) {
  const dome = new T.Mesh(new T.SphereGeometry(140, 40, 24), sky);
  const pool = new T.Mesh(new T.PlaneGeometry(240, 240), water(mirror, size));
  pool.rotation.x = -Math.PI / 2;
  const motes = pollen();
  scene.add(dome, pool, motes);
  const banks = Array.from({length: 7}, (_, i) => bank(i));
  banks.forEach(({section}) => scene.add(section));
  const span = banks.length * 14;
  return {
    pool,
    update(camera, time, depth, freedom) {
      dome.position.z = pool.position.z = camera.position.z;
      motes.position.set(Math.sin(time * 0.18) * 0.63, Math.cos(time * 0.38) * 0.26, camera.position.z);
      for (const [i, {section, panels}] of banks.entries()) {
        const base = -i * 14 - 10;
        section.position.z = base - span * Math.floor((base - camera.position.z + 73) / span);
        section.visible = freedom < 0.99;
        section.position.y = -freedom * 16;
        panels.visible = depth > 0 && !freedom;
        panels.scale.y = depth === 2 ? 1 : 0.54;
      }
    }
  };
}
