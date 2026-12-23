import * as T from './vendor/three.module.min.js';
import {metal, surface} from './materials.js';

// The market is a minted disc in a moving brass hoop. A check is a cut
// stone with a downward point. Only the inscription is a texture.
const brass = metal(1),
  silver = metal();
const tones = {
  gain: [0x84f5dc, 0x073737],
  loss: [0x84f5dc, 0x392034],
  flat: [0xffdc8e, 0x38210c],
  check: [0xff6969, 0x510c24],
  harvest: [0xf0a2ff, 0x410e4e]
};
const paints = new Map();
function paint(tone) {
  if (!paints.has(tone)) {
    const [color, base] = tones[tone];
    const edge = new T.MeshBasicMaterial({color});
    const enamel = surface(
      `
      float glint=pow(sat(dot(R,normalize(vec3(-.33,.68,.92)))),13.);
      gl_FragColor=vec4(base+rim*(.13+.42*glint+.8*pow(1.-abs(dot(N,V)),2.)),1.);
    `,
      {},
      {
        base: {value: new T.Color(base).convertLinearToSRGB()},
        rim: {value: new T.Color(color).convertLinearToSRGB()}
      }
    );
    enamel.fragmentShader = 'uniform vec3 base, rim;\n' + enamel.fragmentShader;
    paints.set(tone, {edge, enamel, color});
  }
  return paints.get(tone);
}
const coin = new T.CylinderGeometry(0.91, 0.91, 0.35, 40).rotateX(Math.PI / 2);
const face = new T.SphereGeometry(0.87, 32, 16).scale(1, 1, 0.25);
const lip = new T.TorusGeometry(0.835, 0.047, 8, 48);
const hoop = new T.TorusGeometry(1.02, 0.034, 7, 48);
const stud = new T.OctahedronGeometry(0.106);
const point = new T.OctahedronGeometry(0.28);
const cut = new T.Shape();
cut.moveTo(0, 1.05);
for (const [x, y] of [
  [0.93, 0.39],
  [0.78, -0.31],
  [0, -1.27],
  [-0.78, -0.31],
  [-0.93, 0.39]
])
  cut.lineTo(x, y);
cut.closePath();
const stone = new T.ExtrudeGeometry(cut, {
  depth: 0.22,
  bevelSegments: 1,
  bevelSize: 0.1,
  bevelThickness: 0.16
}).translate(0, 0, -0.11);
const inscription = new T.PlaneGeometry(1.67, 1.04);
function mesh(parent, geometry, material, z = 0) {
  const part = new T.Mesh(geometry, material);
  part.position.z = z;
  parent.add(part);
  return part;
}

function stamp(ctx, text, harvest) {
  ctx.clearRect(0, 0, 256, 160);
  ctx.fillStyle = '#fff9df';
  ctx.shadowColor = '#110819';
  ctx.shadowBlur = 7;
  if (harvest) {
    // The Harvest's paired blades, with a suspended drop.
    ctx.save();
    ctx.translate(128, 74);
    for (let i = 0; i < 2; i++) {
      ctx.scale(-1, 1);
      ctx.beginPath();
      ctx.moveTo(4, -68);
      ctx.quadraticCurveTo(121, -14, 52, 74);
      ctx.quadraticCurveTo(64, 5, 4, -24);
      ctx.fill();
    }
    ctx.fillStyle = '#ff7792';
    ctx.beginPath();
    ctx.moveTo(0, -17);
    ctx.bezierCurveTo(74, 78, -74, 78, 0, -17);
    ctx.fill();
    ctx.restore();
  } else if (text==='♦') {
    ctx.save();
    ctx.translate(48,0);
    ctx.scale(8,8);
    ctx.fillStyle='#ffb49b';
    ctx.fill(new Path2D(window.PLEB_CLARITY.condPath),'evenodd');
    ctx.restore();
  } else if (['+','−','='].includes(text)) {
    // Thick strokes stay legible on a pair of small discs.
    ctx.fillStyle=text==='=' ? '#ffdc8e' : '#a1ffe8';
    ctx.fillRect(53,text==='='?37:63,150,34);
    if (text==='+') ctx.fillRect(111,5,34,150);
    if (text==='=') ctx.fillRect(53,89,150,34);
  } else {
    ctx.font = '700 129px "Space Grotesk",sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText(text, 128, 125, 232);
  }
}

// A fixed number of reusable models share geometry and materials. Changing a
// face during a spin repaints its small canvas without allocating GPU objects.
function piece(check) {
  const root = new T.Group();
  mesh(root, check ? stone : coin, check ? silver : brass);
  const core = mesh(root, check ? stone : face, brass, check ? 0.09 : 0.06);
  const edge = mesh(root, check ? stone : lip, brass, check ? 0.05 : 0.19);
  let wheel, tip;
  if (check) {
    edge.scale.set(0.93, 0.93, 1);
    core.scale.set(0.82, 0.82, 1);
    tip = mesh(root, point, brass, 0.16);
    tip.scale.set(0.73, 1.63, 0.67);
    tip.position.y = -0.88;
  } else {
    wheel = mesh(root, hoop, brass);
    for (const x of [-1, 1]) mesh(wheel, stud, brass).position.x = x * 1.02;
  }
  const canvas = document.createElement('canvas');
  canvas.width = 256;
  canvas.height = 160;
  const ctx = canvas.getContext('2d'),
    map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  const type = mesh(root, inscription, new T.MeshBasicMaterial({map, transparent: true, depthWrite: false}), 0.38);
  type.position.y = check ? 0.096 : 0;
  type.renderOrder = 3;
  // Engrave both sides so a flipping disc never flashes a blank back.
  const reverse = new T.Group();
  reverse.rotation.y = Math.PI;
  const back = core.clone(),
    border = edge.clone();
  reverse.add(back, border, type.clone());
  root.add(reverse);
  let previous;
  function set(label) {
    const tone = check
      ? label === 'harvest'
        ? 'harvest'
        : 'check'
      : label[0] === '+'
        ? 'gain'
        : label[0] === '−'
          ? 'loss'
          : 'flat';
    const {edge: line, enamel, color} = paint(tone);
    core.material = back.material = enamel;
    edge.material = border.material = line;
    if (tip) tip.material = line;
    if (wheel) for (const pin of wheel.children) pin.material = line;
    if (previous !== label) {
      stamp(ctx, label, tone === 'harvest');
      map.needsUpdate = true;
      previous = label;
    }
    return color;
  }
  return {
    root,
    set,
    wheel,
    refresh: () => {
      previous = null;
    }
  };
}

// Keep a single hit target and flight path per recipient, with one physical
// piece per point. Pool the pieces as a roll spins through different counts.
export function counter(check) {
  const root = new T.Group(), pieces = [];
  let last, color;
  function set(label) {
    if (label === last) return color;
    last = label;
    const {count, glyph, cols, rows} = window.PLEB_CLARITY.tokenFace(label,check);
    while (pieces.length < count) {
      const model = piece(check);
      pieces.push(model);
      root.add(model.root);
    }
    const scale = count===1 ? 1 : count===2 ? .56 : (check ? .91 : .98)/cols;
    pieces.forEach((model,i) => {
      model.root.visible = i<count;
      if (!model.root.visible) return;
      const row = Math.floor(i/cols), width = Math.min(cols,count-row*cols);
      model.root.scale.setScalar(scale);
      const y = count===2 ? (i ? .36 : -.36) : (rows-1-2*row)/cols;
      model.root.position.set((2*(i%cols)-width+1)/cols,y,0);
      color = model.set(label==='harvest' ? label : glyph);
    });
    return color;
  }
  function spin(x,y,z) {
    for (const model of pieces) if (model.root.visible) model.wheel.rotation.set(x,y,z);
  }
  function refresh() {
    last = null;
    for (const model of pieces) model.refresh();
  }
  return {root,set,spin:check ? null : spin,refresh};
}
