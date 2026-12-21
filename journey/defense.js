import * as T from './vendor/three.module.min.js';

const {smoothstep, clamp} = T.MathUtils;
const dome = new T.SphereGeometry(1, 48, 16, 0, Math.PI * 2, 0, Math.PI / 2);
const lip = new T.TorusGeometry(1, 0.016, 6, 64);
const shard = new T.OctahedronGeometry(1);
const pen = new T.Object3D();
const tip = new T.Vector3();
const curve = new T.QuadraticBezierCurve3();

// The barrier lives in the same camera as the check stone. Its leading
// edge is the contact point, a little above the part's resting socket.
export function barrier(scene) {
  const root = new T.Group();
  const film = new T.ShaderMaterial({
    transparent: true,
    depthWrite: false,
    side: T.DoubleSide,
    uniforms: {fade: {value: 0}, shock: {value: 0}},
    vertexShader: `
      varying vec3 v, n;
      varying float height;
      void main(){
        vec4 eye = modelViewMatrix * vec4(position,1.);
        v = -eye.xyz;
        n = normalMatrix * normal;
        height = position.y;
        gl_Position = projectionMatrix * eye;
      }`,
    fragmentShader: `
      varying vec3 v, n;
      varying float height;
      uniform float fade, shock;
      void main(){
        float edge = pow(1.-abs(dot(normalize(n),normalize(v))), 2.);
        float wave = 1.-smoothstep(0.,.075,abs(1.-height-shock));
        float lines = pow(.5+.5*cos(height*32.),16.);
        vec3 color = mix(vec3(.04,.85,.78),vec3(.91,1.,.87),edge+.56*wave);
        gl_FragColor = vec4(color,fade*(.07+.68*edge+.36*wave+.13*lines));
      }`
  });
  const light = new T.MeshBasicMaterial({color: 0x85ffed, transparent: true, depthWrite: false});
  const shell = new T.Mesh(dome, film);
  const rim = new T.Mesh(lip, light);
  rim.rotation.x = Math.PI / 2;
  root.add(shell, rim);
  // One instanced draw for the current from the defending part and the
  // splinters that scatter away from the point of impact.
  const sparks = new T.InstancedMesh(shard, light, 60);
  sparks.frustumCulled = false;
  scene.add(root, sparks);
  function hide() {
    root.visible = sparks.visible = false;
  }
  hide();
  function show(source, contact, radius, age, side) {
    const t = clamp((age - 400) / 390, 0, 1);
    const fade = 1 - smoothstep(age, 520, 810);
    const open = smoothstep(age, 100, 345);
    const radiusNow = radius * (1 + 0.15 * Math.sin(t * Math.PI));
    root.visible = open > 0;
    root.position.copy(contact);
    root.position.y -= radius * 0.96;
    root.scale.set(radiusNow * 1.23 * open, radius * 0.96 * open, radiusNow * 0.98 * open);
    root.rotation.x = 0.23;
    film.uniforms.fade.value = fade * open;
    film.uniforms.shock.value = t * 1.5;
    light.opacity = fade;
    let count = 0;
    function stamp() {
      pen.updateMatrix();
      sparks.setMatrixAt(count++, pen.matrix);
    }
    if (source) {
      curve.v0.copy(source.group.position).multiplyScalar(contact.z / source.group.position.z);
      curve.v0.y += 0.35 * radius;
      curve.v2.copy(contact);
      curve.v1.lerpVectors(curve.v0, curve.v2, 0.54);
      curve.v1.y += radius * 1.35;
      const head = smoothstep(age, 0, 280);
      const tail = smoothstep(age, 350, 620);
      for (let i = 0; i < 40; i++) {
        const u = i / 39;
        if (u > head || u < tail) continue;
        curve.getPoint(u, pen.position);
        curve.getPoint(u + 0.01, tip);
        pen.lookAt(tip);
        const w = radius * (0.028 + 0.069 * Math.exp(-Math.abs(head - u) * 16));
        pen.scale.set(w, w, Math.max(w, tip.distanceTo(pen.position) * 1.67));
        stamp();
      }
    }
    if (t > 0)
      for (let i = 0; i < 20; i++) {
        const a = 0.16 + (i / 19) * 2.8;
        const travel = radius * (1.15 + 0.58 * Math.sin(i * 17)) * (2 * t - t * t);
        pen.position.copy(contact);
        pen.position.x += side * Math.cos(a) * travel;
        pen.position.y += Math.sin(a) * travel - radius * 0.55 * t * t;
        pen.position.z += travel * 0.33 * Math.sin(i * 31);
        pen.rotation.set(0, 0, side * a);
        const w = radius * (1 - t);
        pen.scale.set(0.155 * w, 0.035 * w, 0.035 * w);
        stamp();
      }
    sparks.visible = count > 0;
    sparks.count = count;
    sparks.instanceMatrix.needsUpdate = true;
  }
  return {hide, show};
}

// A short stream for a real transfer of value or healing. Capture the
// endpoints after layout so this also reaches a carried part on a phone.
export function transfer(scene) {
  const light = new T.MeshBasicMaterial({transparent: true, depthWrite: false});
  const stream = new T.InstancedMesh(shard, light, 22);
  stream.frustumCulled = false;
  stream.visible = false;
  scene.add(stream);
  let from, to, at;
  function start(source, target, now, heal) {
    from = source;
    to = target;
    at = now;
    light.color.setHex(heal ? 0x83ffe2 : 0xffdc83);
  }
  function clear() {
    from = to = null;
    stream.visible = false;
  }
  function update(now, still) {
    if (!from) return;
    const t = (now - at) / 690;
    if (still || t >= 1) return clear();
    const unit = from.size;
    stream.visible = true;
    light.opacity = 1 - smoothstep(t, 0.78, 1);
    curve.v0.copy(from.group.position);
    curve.v2.copy(to.group.position);
    curve.v1.lerpVectors(curve.v0, curve.v2, 0.5);
    curve.v1.y += unit * 3;
    curve.v1.z += unit * 2;
    for (let i = 0; i < stream.count; i++) {
      const u = i / stream.count;
      const f = clamp(1.45 * t - 0.45 * u, 0, 1);
      curve.getPoint(f, pen.position);
      curve.getPoint(f + 0.01, tip);
      pen.lookAt(tip);
      const w = unit * (1 - u) * 0.12 * Math.sin(f * Math.PI);
      pen.scale.set(w, w, w * 2.6);
      pen.updateMatrix();
      stream.setMatrixAt(i, pen.matrix);
    }
    stream.instanceMatrix.needsUpdate = true;
  }
  return {start, clear, update};
}
