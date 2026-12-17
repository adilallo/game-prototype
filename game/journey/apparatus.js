import {stride} from './route.js';
import * as T from './vendor/three.module.min.js';
import {metal, surface, tissue} from './materials.js';

// The same valuation machine becomes denser and more invasive on the way down.
// Its only inputs are the published value, the named test and completed turns.
const layouts = {
  ordinary: [3, 1, 0.7],
  stress: [6, 1, 1.4],
  multiple: [2, 2, 1.2],
  pressure: [8, 1, 0.93],
  open: [5, 2, 0.65],
  falling: [3, 2, 1],
  unfavourable: [4, 2, 1],
  harvest: [12, 1, 1.45]
};
const ring = new T.TorusGeometry(2.33, 0.048, 12, 128);
const tooth = new T.ConeGeometry(0.108, 1, 6);
const hub = new T.SphereGeometry(0.115, 12, 10);
const bronze = metal(1);
const glow = surface('gl_FragColor=vec4(light*1.45,1.);');
const black = surface(`
  float fres=pow(1.-abs(dot(N,V)),2.);
  gl_FragColor=vec4(rock*.52+light*(fres*.53+.27*pow(sat(R.y),5.)),1.);
`);

function reader() {
  const pivot = new T.Group();
  const socket = new T.Mesh(hub, bronze);
  socket.position.y = 2.33;
  const blade = new T.Mesh(tooth, black);
  blade.rotation.z = Math.PI;
  blade.position.y = 2.2;
  const tip = new T.Mesh(hub, tissue);
  tip.scale.setScalar(0.42);
  pivot.add(blade, socket, tip);
  return {pivot, blade, tip};
}

function tally() {
  const c = document.createElement('canvas');
  c.width = 512;
  c.height = 128;
  const ctx = c.getContext('2d');
  const map = new T.CanvasTexture(c);
  map.colorSpace = T.SRGBColorSpace;
  const panel = new T.Mesh(
    new T.PlaneGeometry(2.45, 0.61),
    new T.MeshBasicMaterial({
      map,
      transparent: true,
      depthWrite: false,
      opacity: 0.86
    })
  );
  let prior = '';
  return {
    panel,
    update(view) {
      const text = String(view.score).padStart(2, '0') + ' / ' + view.target;
      if (prior === text) return;
      prior = text;
      ctx.clearRect(0, 0, 512, 128);
      ctx.fillStyle = '#1b1324';
      ctx.fillRect(0, 0, 512, 128);
      ctx.strokeStyle = ctx.fillStyle = '#b1fdf4';
      ctx.lineWidth = 4;
      ctx.strokeRect(4, 4, 504, 120);
      ctx.font = '72px Menlo,monospace';
      ctx.textAlign = 'center';
      ctx.fillText(text, 256, 92);
      for (let i = 0; i < 5; i++) {
        ctx.fillRect(14 + i * 9, 16, 5, 96);
        ctx.fillRect(460 + i * 9, 16, 5, 96);
      }
      map.needsUpdate = true;
    }
  };
}

function station() {
  const group = new T.Group();
  const post = new T.Mesh(new T.CylinderGeometry(0.09, 0.24, 1.8, 16), black);
  const halo = new T.Mesh(ring, bronze);
  halo.scale.setScalar(0.18);
  halo.position.y = 1.23;
  const lamp = new T.Mesh(hub, glow);
  lamp.position.y = 1.23;
  group.add(post, halo, lamp);
  return group;
}

export function apparatus(scene) {
  const frame = new T.Group(),
    posts = [station(), station()];
  const hoop = new T.Mesh(ring, bronze),
    inner = new T.Mesh(ring, glow);
  inner.scale.set(0.94, 0.94, 0.26);
  inner.position.z = -0.17;
  const teeth = Array.from({length: 12}, reader);
  frame.add(hoop, inner, ...teeth.map((t) => t.pivot));
  const price = tally();
  price.panel.position.y = 2.35;
  price.panel.position.z = 0.16;
  frame.add(price.panel);
  scene.add(frame, ...posts);

  return (view, z, time, hit, mobileY, sailing) => {
    const moving = view.phase === 'act' || view.phase === 'setup';
    frame.visible = moving && !view.ending;
    posts.forEach((post, i) => {
      post.visible =
        !sailing &&
        !['heap', 'dispensary'].includes(view.stop) &&
        view.phase === 'stop' &&
        view.intro !== 'wake' &&
        view.intro !== 'parts' &&
        !view.ending;
      if (!post.visible) return;
      const s = i ? 1 : -1;
      post.position.set(s * 1.85, 0.1, -view.step * stride - 10);
      post.rotation.y = -s * 0.48;
      post.scale.y = 1 + ['heap', 'lender', 'clinic', 'certifier', 'desk', 'dispensary'].indexOf(view.stop) * 0.12;
    });
    if (!frame.visible) return;
    const [count, sets, length] = layouts[view.test] || layouts.ordinary;
    frame.position.set(0, mobileY === null ? 2.61 : 2.2 + mobileY * 1.4, z - 3.3);
    frame.scale.setScalar(mobileY === null ? 0.88 : 0.41);
    frame.rotation.y = 0.21 * Math.sin(time * 0.33);
    const pressure = (view.turn || 0) / view.turns;
    price.panel.visible = view.step >= 2;
    if (price.panel.visible) price.update(view);
    teeth.forEach(({pivot, blade, tip}, i) => {
      pivot.visible = i < count * sets;
      if (!pivot.visible) return;
      const second = i >= count;
      const angle = (((i % count) + (second ? 0.5 : 0)) * Math.PI * 2) / count;
      pivot.rotation.z = angle + time * (second ? -0.1 : 0.1);
      pivot.position.z = second ? -0.22 : 0;
      const reach = length * (0.29 + pressure * 0.28 + 0.23 * hit + 0.035 * Math.sin(time * 2 + i));
      blade.scale.y = reach;
      blade.position.y = 2.33 - reach * 0.5;
      tip.position.y = 2.33 - reach;
    });
  };
}
