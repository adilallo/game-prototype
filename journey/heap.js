import {generator} from './materials.js';
import {strands, marrow, hide, muscle, gut, clot, tendon} from './anatomy.js';

export function heap(w) {
  const {ball} = w,
    random = generator(772);
  const {strand, hand, finish} = strands(w);
  // A low mass slumping into the water, darker behind the exposed organs.
  ball(clot, 0, 0.11, -0.32, 3.47, 2.03, 1.62);
  ball(clot, -0.29, 1.69, -0.4, 2.27, 1.36, 1.14);
  for (let i = 0; i < 79; i++) {
    const x = (random() - 0.5) * 6.36;
    const y = random() * (2.83 - 0.73 * Math.abs(x));
    const z = 1.13 - 0.39 * y - 0.038 * x * x + random() * 0.3;
    const r = 0.16 + 0.36 * random();
    ball(
      [clot, gut, muscle, clot, muscle][i % 5],
      x,
      y,
      z,
      r * 1.55,
      r * 0.78,
      r,
      0.26 * random(),
      0.2 * random(),
      random() * 2 - 1
    );
  }

  // An open, tipped rib cage. The vertebrae continue through the mound.
  for (let i = 0; i < 13; i++) {
    const x = -0.5 + i * 0.065,
      y = 3.57 - i * 0.156,
      z = -0.5 + i * 0.106;
    ball(marrow, x, y, z, 0.154, 0.104, 0.144, 0, 0, 0.28);
    ball(hide, x + 0.03, y - 0.067, z + 0.032, 0.14, 0.064, 0.095);
    if (i % 2 || i > 10) continue;
    for (const s of [-1, 1]) {
      const span = (1.14 - 0.019 * (i - 5) ** 2) * s;
      strand(
        marrow,
        [x, y, z, 0.09],
        [x + span * 0.68, y + 0.15 + s * 0.14, z - 0.1, 0.082],
        [x + span, y + s * 0.25, z + 0.21, 0.072],
        [x + span * 0.94, y - 0.29 + s * 0.26, z + 0.71, 0.062],
        [x + span * 0.51, y - 0.5 + s * 0.11, z + 0.71, 0.019]
      );
    }
  }
  // Two lungs, with the bronchial tree still visible beneath the ribs.
  for (const s of [-1, 1]) {
    ball(muscle, -0.24 + s * 0.45, 2.67, -0.13, 0.45, 0.81, 0.4, 0, 0, 0.32 + s * 0.19);
    strand(
      tendon,
      [-0.58, 3.64, -0.23, 0.105],
      [-0.32, 3.02, 0.21, 0.088],
      [-0.28 + s * 0.34, 2.79, 0.32, 0.058],
      [s * 0.51, 2.35, 0.53, 0.015]
    );
  }
  // A hand from wrist to fingertips. The local transform lets others hang
  // over the mass at different angles, including below the waterline.
  hand(-2.11, 2.91, -0.36, 0.48, 1.22, -1, hide);
  hand(1.83, 2.83, -0.48, -0.91, 1.05, 1, gut);
  hand(2.91, 1.34, 0.42, -1.94, 1.19, -1, hide);
  hand(-2.71, 0.84, 1.12, 2.48, 0.95, 1, gut);
  hand(-0.54, 1.72, 1.87, 2.72, 1.04, -1, hide);
  // Coils and crossing arteries hold the two exposed parts in place.
  for (let i = 0; i < 8; i++) {
    const side = i % 2 ? 1 : -1;
    const x = side * (0.26 + random() * 1.68),
      y = 0.26 + random() * 0.76;
    const z = 1.55 + random() * 0.21;
    strand(
      i % 3 === 0 ? clot : gut,
      [x, y - 0.53, z - 0.54, 0.12],
      [x + 0.64, y, z - 0.28, 0.134],
      [x + 0.41, y + 0.22, z, 0.135],
      [x - 0.24, y + 0.18, z - 0.02, 0.13],
      [x - 0.41, y - 0.11, z, 0.135],
      [x - 0.16, y - 0.29, z + 0.11, 0.124],
      [x + 0.33, y - 0.31, z, 0.13],
      [x + 0.7, y - 0.58, z - 0.27, 0.11]
    );
  }
  for (const s of [-1, 1]) {
    const x = 1.49 * s;
    ball(clot, x, 2.25, 0.29, 0.77, 0.79, 0.53);
    for (let j = 0; j < 4; j++) {
      const u = 0.15 * j;
      strand(
        [muscle, tendon, gut, clot][j],
        [s * 3, 0.22, 0.1, 0.17],
        [s * (2.4 + u), 1.29, 0.6, 0.1],
        [x + s * (0.56 + u * 0.4), 2.08, 0.94 - u, 0.094],
        [x + s * 0.37, 2.77 - u * 0.4, 0.65, 0.075],
        [x - s * 0.21, 2.88 - u, 0.51, 0.055],
        [s * 0.41, 2.27 - u, 0.85, 0.009]
      );
    }
    for (let i = 0; i < 6; i++) {
      strand(
        i % 2 ? tendon : muscle,
        [x + s * 1.4, 0.32, 0.56, 0.052],
        [x + s * 0.83, 1.23, 0.78 + i * 0.049, 0.05],
        [x + s * (0.47 - 0.18 * i), 1.79, 0.97, 0.044],
        [x + s * (0.37 - 0.13 * i), 2.12, 0.9, 0.009]
      );
    }
  }
  // Long strands keep the underside in the water even on a narrow screen.
  for (let i = 0; i < 20; i++) {
    const x = 0.317 * i - 3.01,
      z = 1.28 - 0.09 * x * x + 0.42 * random();
    const drift = 0.7 * (random() - 0.5);
    strand(
      i % 3 === 0 ? muscle : clot,
      [x, 0.43, z - 0.39, 0.19],
      [x + drift, -0.43, z, 0.13 + 0.15 * random()],
      [x - drift, -1.3, z - 0.18, 0.08 + 0.12 * random()],
      [x + drift * 1.3, -2.15, z - 0.23, 0.09],
      [x - drift, -4.7, z - 0.16, 0.009]
    );
  }
  finish();
}
