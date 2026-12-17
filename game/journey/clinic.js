import * as T from './vendor/three.module.min.js';
import {generator, metal, surface, uniform} from './materials.js';
import {strands, flesh, marrow, muscle, clot, gut, tendon} from './anatomy.js';

const fascia = flesh('.03,.018,.069', '.27,.42,.45');
const pearl = flesh('.085,.052,.106', '.96,1.04,.81', 0.89);
const gold = metal(1);

// Taper the lower ventricles to one offset apex. The sutures follow the
// very same surface as the muscle, including while it contracts.
function ventricle(x, y, z) {
  const r = 0.91 + 0.22 * y;
  return [x * r + 0.17 - 0.31 * y, 2.86 + 0.92 * y, 0.36 + 0.81 * r * z];
}
function wall() {
  const g = new T.SphereGeometry(1, 56, 40);
  const p = g.attributes.position;
  for (let i = 0; i < p.count; i++) p.setXYZ(i, ...ventricle(p.getX(i), p.getY(i), p.getZ(i)));
  g.computeVertexNormals();
  return g;
}

export function clinic(w) {
  const {strand, finish} = strands(w, 10),
    random = generator(375);
  const flow = uniform(0);
  const lymph = surface(
    `
    if(pos.y<0.)discard;
    float ray=pow(sat(dot(N,V)),2.);
    float wave=.5+.5*cos(11.*st.x-tm*3.7);
    vec3 c=mix(vec3(.012,.23,.24),vec3(.64,1.3,1.1),.28+.32*wave+.39*ray+tint);
    gl_FragColor=vec4(air(c),1.);
  `,
    {},
    {tint: flow}
  );
  // Pleats continue up through the roof and descend below the waterline.
  // The tips curl around the heart like the two sides of an open thorax.
  for (const s of [-1, 1]) {
    for (let i = 0; i < 6; i++) {
      const u = i * 0.27,
        h = 1.22 + i * 0.52 + 0.06 * random(),
        z = -1.34 + i * 0.28;
      strand(
        fascia,
        [s * (5 + u), 10, -3, 0.24],
        [s * (4.1 - u), 5.3, -1, 0.39],
        [s * (3.86 - u), 2.56, z - 0.34, 0.37],
        [s * (3.04 - u), 0.4, z, 0.26],
        [s * (1.88 - u), -4.6, z - 0.5, 0.28]
      );
      const rib = [
        [s * 9, h + 3, -2.8, 0.4],
        [s * 5.55, h + 1.77, 0.54, 0.23],
        [s * 3.27, h + 0.41, 0.34, 0.17],
        [s * (2.58 - u * 0.26), h - 0.33, 0.46, 0.126],
        [s * (1.72 + 0.1 * u), h - 0.54, 0.68, 0.08],
        [s * (1.12 + 0.15 * Math.abs(i - 3)), h - 0.29, 0.58, 0.009]
      ];
      strand(i % 2 ? pearl : marrow, ...rib);
      strand(lymph, ...rib.map(([x, y, z], j) => [x, y - 0.09, z + 0.064, j === 5 ? 0.001 : 0.018]));
    }
    for (let i = 0; i < 9; i++) {
      const x = s * (1.58 + random() * 1.7),
        y = 1 + random() * 2.8,
        z = random() * 0.65 - 0.56;
      strand(
        i % 3 === 0 ? tendon : clot,
        [s * 5, 9, z - 0.6, 0.051],
        [x + s * 0.2, y + 1, z, 0.026],
        [x, y, z, 0.016],
        [x, y - 0.31, z, 0.006]
      );
      w.ball(lymph, x, y - 0.36, z, 0.037, 0.088, 0.037);
    }
    // Fine threads bridge a few of the open ribs to the heart wall.
    for (let j = 0; j < 4; j++) {
      const h = 1.48 + 0.52 * j;
      strand(
        j === 2 ? lymph : tendon,
        [s * (1.12 + 0.15 * Math.abs(j - 2)), h, 0.58, 0.013],
        [s * 0.98, h + 0.06, 0.58, 0.012],
        [s * 0.79, 2.28 + j * 0.33, 0.39, 0.012],
        [s * 0.24, 2.62 + j * 0.19, 0.2, 0.005]
      );
    }
    // A bundle of exposed vessels returns to each bank.
    for (let i = 0; i < 5; i++) {
      const r = 0.11 - i * 0.017;
      strand(
        [muscle, fascia, pearl, gut, lymph][i],
        [0.66 * s, 3.22, -0.14, r],
        [s * (1.16 + i * 0.114), 2.9, -0.31, r],
        [s * (1.44 + i * 0.117), 1.45, -0.19, r],
        [s * (2.43 + i * 0.14), 0.74 + i * 0.09, 0.26, r],
        [s * 4.6, 1.42 + i * 0.16, 0.22, r],
        [s * 6.2, 4, 0.28, r],
        [s * 9, 10, -1, 0.08]
      );
    }
    strand(
      muscle,
      [s * 0.46, 3.24, -0.18, 0.13],
      [s * 1.08, 4.11, -0.81, 0.16],
      [s * 0.86, 5.7, -1.57, 0.24],
      [s * 2, 10, -2, 0.34]
    );
    strand(
      lymph,
      [s * 0.4, 3.5, -0.14, 0.024],
      [s * 1.09, 4.15, -0.66, 0.026],
      [s * 0.86, 5.7, -1.33, 0.04],
      [s * 2, 10, -1.66, 0.049]
    );
  }
  finish();

  const heart = w.moving(0, 2.86, 0.35);
  const {strand: vessel, finish: close} = strands(heart, 8);
  heart.add(wall(), muscle, 0, 0, 0, 1, 1, 1);
  heart.ball(clot, -0.39, 3.19, 0.055, 0.65, 0.59, 0.65, 0, 0, 0.5);
  heart.ball(gut, 0.59, 3.32, 0.18, 0.39, 0.36, 0.44, 0, 0, -0.44);
  // Aortic arch, branches and pulmonary artery.
  vessel(
    gut,
    [-0.53, 3.18, 0.24, 0.19],
    [-0.34, 3.97, 0.17, 0.19],
    [0.18, 4.08, 0.09, 0.19],
    [0.45, 3.8, -0.17, 0.206],
    [0.2, 2.3, -0.51, 0.15]
  );
  for (let i = -1; i <= 1; i++) {
    const x = i * 0.19 - 0.055;
    vessel(
      muscle,
      [x, 3.99, 0.16, 0.087],
      [x * 1.32, 4.33, 0.11, 0.074],
      [x * 2.7, 4.85, -0.49, 0.053],
      [x * 4, 5.7, -1.28, 0.02]
    );
  }
  vessel(
    fascia,
    [-0.49, 3.13, 0.53, 0.19],
    [-0.14, 3.62, 0.58, 0.156],
    [0.28, 3.74, 0.51, 0.13],
    [0.88, 3.63, -0.06, 0.124],
    [1.16, 3.7, -0.61, 0.056]
  );
  vessel(
    fascia,
    [-0.64, 2.33, -0.15, 0.109],
    [-0.86, 3.22, 0.3, 0.15],
    [-0.83, 3.97, 0.16, 0.112],
    [-1.06, 4.48, -0.76, 0.074]
  );

  function skin(y, offset, raise, r) {
    const x = -0.12 + 0.093 * Math.sin(y * 3.4) + offset;
    const p = ventricle(x, y, Math.sqrt(Math.max(0, 1 - x * x - y * y)));
    p[2] += raise;
    return [...p, r];
  }
  const row = Array.from({length: 25}, (_, i) => -0.82 + i * 0.07);
  for (const s of [-1, 1]) {
    vessel(clot, ...row.map((y) => skin(y, s * 0.078, 0.001, 0.061)));
    for (let j = 0; j < 4; j++) {
      const y = 0.67 - 0.35 * j + 0.04 * s;
      vessel(
        lymph,
        skin(y, 0.053 * s, 0.025, 0.014),
        skin(y - 0.09, 0.25 * s, 0.026, 0.012),
        skin(y - 0.06, 0.49 * s, 0.026, 0.01),
        skin(y - 0.24, 0.66 * s, 0.018, 0.002)
      );
      vessel(
        tendon,
        skin(y - 0.1, 0.25 * s, 0.019, 0.013),
        skin(y - 0.17, 0.32 * s, 0.021, 0.009),
        skin(y - 0.24, 0.39 * s, 0.021, 0.007),
        skin(y - 0.26, 0.52 * s, 0.013, 0.001)
      );
    }
  }
  vessel(lymph, ...row.map((y) => skin(y, 0, 0.042, 0.046 * (1 - 0.74 * y * y))));
  for (let i = -3; i <= 3; i++) {
    const y = i * 0.206;
    vessel(
      gold,
      skin(y - 0.05, -0.25, -0.08, 0.02),
      skin(y - 0.06, -0.158, 0.069, 0.027),
      skin(y, 0, 0.139, 0.026),
      skin(y + 0.06, 0.154, 0.074, 0.026),
      skin(y + 0.04, 0.26, -0.07, 0.021)
    );
  }
  close();
  heart.finish();
  return ({time, armed, healed}) => {
    const beat =
      Math.pow(0.5 + 0.5 * Math.cos(time * 5.1), 9) + 0.45 * Math.pow(0.5 + 0.5 * Math.cos(time * 5.1 - 1.43), 17);
    const squeeze = 0.065 * beat + 0.11 * healed;
    heart.pivot.scale.set(1 - squeeze, 1 + squeeze * 0.53, 1 - squeeze);
    flow.value = 0.19 * beat + (armed ? 0.5 : 0) + healed;
  };
}
