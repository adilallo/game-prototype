import * as T from './vendor/three.module.min.js';
import {organ} from './organs.js';

// Cut the assembled part, including nested joints, in its neutral pose.
// The three planes meet just off center. Each half splits into three
// connected sectors. Interpolate normals and UVs across each cut so the
// fragment surfaces keep the original metal, tissue and enamel.
const blades = [
  [1, 0.17, -0.07],
  [-0.58, 1, 0.08],
  [0.76, 1, -0.12]
];
const cache = new Map();
const split = new WeakMap();
const coal = new T.LineBasicMaterial({color: 0xbe4335});
const fire = new T.LineBasicMaterial({color: 0xffb553});
const weld = new T.LineBasicMaterial({color: 0x8cffe8});
const {clamp, smoothstep} = T.MathUtils;

// Short trails radiate from the fracture, then run inward on repair.
const trails = new T.BufferGeometry();
const rays = [];
for (let i = 0; i < 30; i++) {
  const angle = i * 2.4,
    r = 0.64 + 0.34 * Math.sin(i * 3.61);
  for (const end of [r, r + 0.05 + 0.09 * Math.abs(Math.sin(i * 1.4))]) {
    rays.push(end * Math.cos(angle), end * Math.sin(angle), end * Math.sin(i * 6.1));
  }
}
trails.setAttribute('position', new T.Float32BufferAttribute(rays, 3));

function slice(face, blade) {
  const [x, y, z] = blades[blade];
  const distance = (v) => x * (v[0] - 0.048) + y * (v[1] + 0.061) + z * v[2];
  const edges = [[], []];
  let prev = face.at(-1),
    d = distance(prev);
  for (const v of face) {
    const e = distance(v);
    if (d < 0 !== e < 0) {
      const t = d / (d - e);
      const intersection = prev.map((n, i) => n + (v[i] - n) * t);
      intersection.cut = (1 << blade) | ((prev.cut || 0) & (v.cut || 0));
      edges[0].push(intersection);
      edges[1].push(intersection);
    }
    edges[Number(e >= 0)].push(v);
    prev = v;
    d = e;
  }
  return edges;
}

function cut(id) {
  const source = organ(id);
  source.updateMatrixWorld();
  const cells = Array.from({length: 6}, () => ({surfaces: new Map(), seams: []}));
  source.traverse((mesh) => {
    if (!mesh.isMesh) return;
    const {
      index,
      attributes: {position, normal, uv}
    } = mesh.geometry;
    const normals = new T.Matrix3().getNormalMatrix(mesh.matrixWorld);
    const p = new T.Vector3(),
      n = new T.Vector3();
    const vertices = Array.from({length: position.count}, (_, i) => {
      p.fromBufferAttribute(position, i).applyMatrix4(mesh.matrixWorld);
      n.fromBufferAttribute(normal, i).applyNormalMatrix(normals);
      return [p.x, p.y, p.z, n.x, n.y, n.z, uv?.getX(i) ?? 0, uv?.getY(i) ?? 0];
    });
    function emit(face, i) {
      if (face.length < 3) return;
      const cell = cells[i];
      if (!cell.surfaces.has(mesh.material)) cell.surfaces.set(mesh.material, []);
      const out = cell.surfaces.get(mesh.material);
      for (let k = 2; k < face.length; k++) out.push(...face[0], ...face[k - 1], ...face[k]);
      // A new edge joins two interpolated vertices. Keep the cut itself
      // as a thin hot filament instead of tracing the triangle wireframe.
      for (let k = 0; k < face.length; k++) {
        const a = face[k],
          b = face[(k + 1) % face.length];
        if (a.cut && b.cut && a.cut & b.cut) cell.seams.push(a[0], a[1], a[2], b[0], b[1], b[2]);
      }
    }
    const at = (i) => vertices[index ? index.getX(i) : i];
    for (let i = 0; i < (index?.count ?? position.count); i += 3) {
      const halves = slice([at(i), at(i + 1), at(i + 2)], 0);
      for (let h = 0; h < 2; h++) {
        if (!halves[h].length) continue;
        const [below, top] = slice(halves[h], h ? 1 : 2);
        emit(top, h * 3);
        if (!below.length) continue;
        const [bottom, mid] = slice(below, h ? 2 : 1);
        emit(mid, h * 3 + 1);
        emit(bottom, h * 3 + 2);
      }
    }
  });
  const pieces = new T.Group();
  for (const cell of cells) {
    if (!cell.surfaces.size) continue;
    const piece = new T.Group();
    const bounds = new T.Box3();
    for (const [mat, data] of cell.surfaces) {
      const geo = new T.BufferGeometry(),
        buffer = new T.InterleavedBuffer(new Float32Array(data), 8);
      geo.setAttribute('position', new T.InterleavedBufferAttribute(buffer, 3, 0));
      geo.setAttribute('normal', new T.InterleavedBufferAttribute(buffer, 3, 3));
      geo.setAttribute('uv', new T.InterleavedBufferAttribute(buffer, 2, 6));
      geo.computeBoundingBox();
      bounds.union(geo.boundingBox);
      piece.add(new T.Mesh(geo, mat));
    }
    const edge = new T.BufferGeometry();
    edge.setAttribute('position', new T.Float32BufferAttribute(cell.seams, 3));
    piece.add(new T.LineSegments(edge, coal));
    const pivot = bounds.getCenter(piece.position);
    for (const mesh of piece.children) mesh.position.copy(pivot).negate();
    pieces.add(piece);
  }
  return pieces;
}

function piecesFor(model, id) {
  if (!cache.has(id)) cache.set(id, cut(id));
  const pieces = cache.get(id).clone();
  const sparks = new T.LineSegments(trails, fire);
  const debris = new T.Group();
  debris.add(pieces, sparks);
  // Fragments are already in the assembled part's normalized units.
  debris.scale.setScalar(1 / model.scale.x);
  model.add(debris);
  split.set(model, debris);
  return debris;
}

// This pose is shared by the HUD and the orbiting copy. Each mount has
// independent transforms. Only immutable geometry and materials are cached.
export function fracture(model, id, pose) {
  let debris = split.get(model);
  if (!pose?.open) {
    if (debris) debris.visible = false;
    model.children[0].visible = true;
    return;
  }
  if (!debris) debris = piecesFor(model, id);
  model.children[0].visible = false;
  debris.visible = true;
  const [pieces, sparks] = debris.children;
  const {open, burst, repair, progress} = pose;
  const phase = repair ? 1 - progress : progress;
  sparks.visible = phase > 0 && phase < 0.75;
  if (sparks.visible) {
    sparks.material = repair ? weld : fire;
    sparks.scale.setScalar(0.5 + 2.7 * (1 - (1 - phase) ** 2));
    sparks.position.y = phase * (1.5 - 2.6 * phase);
  }
  for (const [i, part] of pieces.children.entries()) {
    const pivot = part.children[0].position;
    const side = i < 3 ? -1 : 1;
    const angle = [2.18, 3.06, 4.09, 1.03, -0.12, -1.16][i];
    const speed = 0.84 + 0.18 * Math.cos(12.95 * i);
    const spread = 0.44 * open + burst * speed;
    part.position.copy(pivot).negate();
    part.position.x += Math.cos(angle) * spread;
    part.position.y += Math.sin(angle) * spread + burst * 0.42;
    part.position.z += Math.cos(i * 4.7) * (0.23 * open + 0.56 * burst);
    part.rotation.set(
      Math.sin(i * 2 + 0.9) * spread * 0.61,
      side * (0.29 * open + 0.76 * burst),
      Math.cos(4 * i) * spread * 0.8
    );
    part.children.at(-1).material = repair ? weld : burst > 0.08 ? fire : coal;
  }
}

// Track a socket by body and UID through redraws, swaps, and the short
// pre-result scene. A loaded broken part starts in the settled pose.
export function fractureTrack() {
  let records = new Map(),
    body;
  function rebuild(run, parts, now) {
    if (body !== run) records.clear();
    body = run;
    const next = new Map();
    for (const {uid, id, broken, clinic} of parts) {
      const old = records.get(uid);
      const entry = old?.id === id ? old : {id, broken};
      if (entry.broken !== broken) {
        entry.broken = broken;
        entry.restoredAt = undefined;
        entry.start = now + (clinic ? 210 : 0);
      }
      next.set(uid, entry);
    }
    records = next;
  }
  function strike(uid, at) {
    const entry = records.get(uid);
    if (!entry) return;
    entry.broken = true;
    entry.start = at;
    entry.restoredAt = undefined;
  }
  // A single action can restore a part and make it eligible for the
  // ensuing check. Fit the repair into the available time before impact.
  function restoreBeforeStrike(uid, now) {
    const entry = records.get(uid);
    if (entry?.broken && entry.start > now) entry.restoredAt = now;
  }
  function update(now, still) {
    for (const entry of records.values()) {
      const {broken, start} = entry;
      const age = now - start;
      if (still || start === undefined || age >= (broken ? 630 : 770)) {
        entry.start = entry.restoredAt = undefined;
        entry.pose = broken ? rest : null;
      } else if (broken && age < 0 && entry.restoredAt !== undefined) {
        const u = clamp((now - entry.restoredAt) / Math.min(770, start - entry.restoredAt), 0, 1);
        entry.pose = {open: 1 - smoothstep(u, 0, 1), burst: 0, repair: true, progress: u};
      } else if (broken) {
        // Fast separation followed by a damped return to the socket.
        const u = clamp(age / 630, 0, 1);
        entry.pose = {open: smoothstep(age, 0, 135), burst: 6.75 * u * (1 - u) ** 2, repair: false, progress: u};
      } else {
        // Pull out of the broken pose briefly, then draw the seams closed.
        const u = clamp(age / 770, 0, 1);
        entry.pose = {
          open: 1 - smoothstep(u, 0.19, 1),
          burst: 0.2 * Math.sin(Math.PI * u),
          repair: u > 0,
          progress: u
        };
      }
    }
  }
  const rest = {open: 1, burst: 0, repair: false, progress: 1};
  return {rebuild, strike, restoreBeforeStrike, update, get: (uid) => records.get(uid)?.pose};
}
