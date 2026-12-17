import {generator, metal, surface} from './materials.js';
import {strands, flesh, marrow, hide, muscle, gut, clot, tendon} from './anatomy.js';

const gold = metal(1),
  silver = metal();
const indigo = flesh('.059,.01,.075', '.36,.16,.45');
const ink = flesh('.013,.006,.032', '.13,.036,.116');
const seed = surface(`
  float grain=cloud(st*8.);
  float glow=.45+.42*abs(N.z)+.24*sin(tm*2.2+pos.x);
  gl_FragColor=vec4(air(mix(vec3(.3,.01,.085),vec3(1.4,.87,.33),glow*grain+.39)),1.);
`);
const sides = [-1, 1];
const circle = Math.PI * 2;

// The three vials nest in the open ends of glands drawing from the water.
export function dispensary(w) {
  const {ball} = w,
    {strand, finish} = strands(w, 7);
  const rand = generator(869);
  for (const i of [-1, 0, 1]) {
    const x = i * 1.62;
    strand(
      indigo,
      [i * 2.6, -5.6, -1, 0.62],
      [i * 2.31, -0.21, -0.62, 0.44],
      [x, 1.07, 0, 0.28],
      [x, 1.88, 0.06, 0.43]
    );
    ball(ink, x, 2.29, -0.12, 0.7, 0.96, 0.54);
    for (const s of sides) {
      for (let k = 0; k < 6; k++) {
        const a = 0.35 + 0.134 * k;
        strand(
          k % 2 ? gut : indigo,
          [x, 1.32, 0.15, 0.17],
          [x + s * a * 0.7, 1.75, 0.32 - k * 0.082, 0.17],
          [x + s * a, 2.37, 0.33 - k * 0.128, 0.112],
          [x + s * 0.66, 2.94 + k * 0.063, 0.04 - k * 0.1, 0.072],
          [x + s * 0.13, 3.46 + k * 0.05, -0.55, 0.006]
        );
      }
      strand(
        tendon,
        [x, 1.24, -0.23, 0.06],
        [x + s * 0.53, 1.82, 0.55, 0.057],
        [x + s * 0.64, 2.36, 0.39, 0.043],
        [x + s * 0.41, 2.99, 0.18, 0.022],
        [x, 3.3, -0.11, 0.004]
      );
      for (let j = 0; j < 6; j++) {
        const a = j * 0.41 - 0.87;
        ball(seed, x + s * (0.62 * Math.cos(a)), 2.35 + 0.73 * Math.sin(a), 0.48, 0.033, 0.055, 0.04);
      }
    }
    for (let k = 0; k < 13; k++) {
      const u = rand() - 0.5;
      const anchor = x + u * 0.77,
        y = rand() * 0.54 + 0.57;
      strand(
        k % 4 ? clot : tendon,
        [x + u * 4, -4.5, 0, 0.046],
        [anchor + u, -0.25, 0.31, 0.052],
        [anchor, y, 0.47, 0.06],
        [x, 1.55, 0.14, 0.009]
      );
      ball(k % 3 ? gut : seed, anchor, y, 0.42, 0.083, 0.16, 0.081);
    }
  }
  for (const s of sides) {
    for (let j = 0; j < 7; j++) {
      const u = j * 0.22;
      strand(
        j % 2 ? muscle : indigo,
        [s * 8, u * 3 + 3, -1, 0.42],
        [s * (3.6 + u), u - 0.2, 0.55, 0.19],
        [s * (2.51 + u * 0.44), 0.97, 0.39, 0.17],
        [s * (2.73 + u), 2.37 + u, 0.16, 0.069],
        [s * (2.03 + 0.35 * u), 3.87 + u, -0.41, 0.004]
      );
    }
  }
  finish();
}

// Same die for the Lender's offering and the spendable Credit counter.
export function creditCoin(money, y = 0, z = 0) {
  money.cyl(gold, 0, y, z - 0.09, 0.774, 0.23, Math.PI / 2);
  money.ring(gold, 0, y, z + 0.03, 0.72);
  money.ring(gold, 0, y, z + 0.02, 0.554);
  for (let i = 0; i < 32; i++) {
    const a = (i * circle) / 32;
    money.ball(gold, Math.cos(a) * 0.628, y + Math.sin(a) * 0.628, z + 0.03, 0.031);
  }
  money.ball(clot, 0, y, z + 0.046, 0.48, 0.48, 0.09);
  money.box(gold, 0, y, z + 0.14, 0.46, 0.46, 0.054, 0, 0, Math.PI / 4);
  money.ball(seed, 0, y, z + 0.21, 0.124);
}

// Hands extend from the banks, still tethered to the coin by their tendons.
export function lender(w) {
  const {cyl, ring} = w,
    {strand, hand, finish} = strands(w, 8);
  for (const s of sides) {
    hand(s * 2.11, 2.12, -0.38, s * 0.85, 2.48, s, hide);
    for (let j = 0; j < 5; j++) {
      const h = 1.12 + j * 0.137;
      strand(
        j % 2 ? gold : muscle,
        [s * 8, h + 4, -1, 0.24],
        [s * 4.62, h + 0.71, -1, 0.16],
        [s * 3.56, h - 0.78, -0.63, 0.12],
        [s * 2.56, h - 0.13, -0.23, 0.08],
        [s * 2.13, h + 0.58, -0.12, 0.016]
      );
      strand(
        gold,
        [s * (1.83 - 0.14 * j), 3.12 + j * 0.093, 0.06, 0.013],
        [s * 1.05, 2.58 + j * 0.079, 0.39, 0.018],
        [s * 0.58, 2.93, 0.34, 0.011]
      );
    }
    for (let i = 0; i < 7; i++) {
      const x = 1.86 + i * 0.136;
      strand(
        i % 2 ? clot : gut,
        [x * s, 1.99, -0.42, 0.083],
        [s * (x + 0.22), 1.13, -0.7, 0.088],
        [s * x, -0.22, -0.51, 0.12],
        [s * 3, -5, -0.51, 0.06]
      );
    }
    for (let j = 0; j < 3; j++) {
      const x = s * (2 + j * 0.31),
        y = 1.08 + 0.16 * Math.sin(j * 7);
      strand(gold, [x, 2.25, -0.16, 0.019], [x + s * 0.11, 1.64, 0.11, 0.012], [x, y, 0.23, 0.017]);
      cyl(gold, x, y, 0.23, 0.161, 0.085, Math.PI / 2);
      ring(silver, x, y, 0.286, 0.121);
    }
  }
  finish();
  const money = w.moving(0, 2.96, 0.4);
  creditCoin(money, 2.96, 0.4);
  money.finish();
  return ({time}) => {
    money.pivot.rotation.y = 0.31 * Math.sin(time * 1.15);
  };
}

// The Assistant looks down the road. The optic nerves divide toward the
// existing destination choices, which retain their names and Offload price.
export function desk(w) {
  const {ball} = w,
    {strand, finish} = strands(w, 8);
  const iris = w.moving(0, 3.18, 0.16);
  iris.ball(marrow, 0, 3.18, 0.16, 1.24, 0.67, 0.67);
  iris.ball(ink, 0, 3.18, 0.7, 0.55, 0.55, 0.18);
  for (let j = 0; j < 36; j++) {
    const a = (circle * j) / 36;
    iris.ball(
      j % 2 ? gold : gut,
      0.331 * Math.cos(a),
      3.18 + 0.331 * Math.sin(a),
      0.856,
      0.056,
      0.174,
      0.045,
      0,
      0,
      a - Math.PI / 2
    );
  }
  iris.ball(ink, 0, 3.18, 0.92, 0.2, 0.38, 0.086);
  iris.ball(silver, -0.12, 3.31, 1, 0.071);
  iris.finish();
  for (const s of sides) {
    for (let i = 0; i < 8; i++) {
      const u = i * 0.105;
      strand(
        i === 0 ? marrow : i % 2 ? clot : muscle,
        [s * 7, 3 + i * 0.43, -2, 0.26],
        [s * (3.3 + u), 2.62 + u, 0.01, 0.146],
        [s * (1.61 + u), 3.04 + u * 0.54, 0.33, 0.136],
        [s * (0.84 + u * 0.45), 3.68 + u, 0.48, 0.114],
        [0, 3.88 + u, 0.45, 0.076]
      );
      strand(
        i === 0 ? hide : i % 2 ? indigo : clot,
        [s * (2.36 + u), -5, -1, 0.22],
        [s * (2.16 + u), 0.48, -0.63, 0.21],
        [s * (2.04 + u), 2.65, -0.12, 0.14],
        [s * 1.4, 3.08, 0.31, 0.116],
        [s * 0.77, 2.73, 0.54, 0.095],
        [0, 2.52, 0.48, 0.065]
      );
    }
    for (let j = 0; j < 12; j++) {
      const x = s * (2.36 + j * 0.083),
        h = 1.43 + j * 0.281;
      strand(
        j % 3 === 0 ? gold : tendon,
        [s * 1.1, 3.21, -0.52, 0.045],
        [x, 2.8, 0.35, 0.027],
        [s * (3.83 + j * 0.12), h, -0.17, 0.021],
        [s * 7, h + 2, -1, 0.004]
      );
      ball(seed, x, 2.8, 0.35, 0.038);
    }
    for (let j = 0; j < 4; j++) {
      const u = j * 0.18;
      strand(
        j === 0 ? gold : gut,
        [s * 0.66, 2.63, -0.17, 0.14],
        [s * (1.48 + u), 2.15, 0.03, 0.092],
        [s * (1.61 + u), 1.21, -0.17, 0.044],
        [s * (0.96 + u), 0.67, -0.02, 0.009]
      );
    }
  }
  finish();
  return ({time}) => {
    iris.pivot.rotation.y = 0.25 * Math.sin(0.84 * time);
  };
}

const brand = surface(`
  float shine=.5+.5*sin(2.*tm+pos.y);
  gl_FragColor=vec4(air(mix(vec3(1.,.14,.032),vec3(1.5,1.19,.51),.18+.44*shine+.46*abs(N.y))),1.);
`);
// The Certifier's four-pointed mark is a cautery set into a ring of teeth.
export function certifier(w) {
  const {ball, ring} = w,
    {strand, finish} = strands(w, 7);
  const center = 2.84;
  for (let i = 0; i < 26; i++) {
    const a = (i * circle) / 26,
      x = Math.cos(a),
      y = Math.sin(a),
      s = i % 2;
    const point = (d, z, r) => [x * d, center + y * d, z, r];
    strand(
      s ? clot : muscle,
      point(9, -2, 0.39),
      point(4.27, -1.2, 0.276),
      point(2.18, -0.43, 0.235),
      point(1.21, 0.18, 0.17)
    );
    strand(
      s ? marrow : hide,
      point(2.53, -0.54, 0.13),
      point(1.96, 0.1, 0.19),
      point(1.59, 0.54, 0.142),
      point(1.08 + s * 0.18, 0.78, 0.005)
    );
    strand(
      brand,
      point(3.42, -0.77, 0.004),
      point(2.04, -0.11, 0.031),
      point(1.44, 0.23, 0.047),
      point(0.84, 0.12, 0.02)
    );
  }
  ball(ink, 0, center, 0, 1.51, 1.51, 0.49);
  ring(gold, 0, center, 0.46, 1.073);
  ring(brand, 0, center, 0.55, 0.941);
  for (let i = 0; i < 4; i++) {
    const a = (i * circle) / 4,
      x = Math.cos(a),
      y = Math.sin(a);
    strand(
      brand,
      [0, center, 0.54, 0.274],
      [x * 0.29, center + y * 0.29, 0.575, 0.134],
      [x * 0.91, center + y * 0.91, 0.62, 0.004]
    );
  }
  ball(gold, 0, center, 0.77, 0.202);
  finish();
}
