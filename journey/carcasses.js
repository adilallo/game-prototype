import * as T from './vendor/three.module.min.js';
import {metal, surface} from './materials.js';
import {position, restingPlace} from './route.js';

// A split casing, its seed gone dark. The brass spine, empty ribs and the
// lens nested between the ribs are shared by every body, regardless of its parts.
function hull() {
  const root = new T.Group();
  const gilt = metal(1);
  const bone = surface(`
    float edge=pow(1.-abs(dot(V,N)),2.);
    float grain=noise(st*vec2(58.,214.));
    vec3 c=mix(rock,vec3(.9,.76,.55),sat(.55+N.y*.45+.24*grain));
    gl_FragColor=vec4(air(c+edge*.28+light*pow(sat(R.y),10.)*.25),1.);
  `);
  const black = surface(`
    float edge=pow(1.-abs(dot(V,N)),2.);
    vec3 c=rock*.5+vec3(.08,.025,.025)+edge*light*.6;
    gl_FragColor=vec4(mix(c,air(c),.34),1.);
  `);
  const pearl = surface(`
    float shine=pow(sat(dot(N,normalize(V+vec3(-.5,.8,.2)))),20.);
    vec3 glass=mix(vec3(.06,.32,.38),vec3(.43,1.,.87),sat(dot(V,N)));
    gl_FragColor=vec4(glass + .55*shine + .055*sin(tm*1.7),1.);
  `);
  const bead = new T.SphereGeometry(1, 20, 12);
  function add(parent, geo, mat, x = 0, y = 0, z = 0) {
    const m = new T.Mesh(geo, mat);
    m.position.set(x,y,z);
    parent.add(m);
    return m;
  }
  function wire(points, radius, mat) {
    const line = new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p)));
    return add(root, new T.TubeGeometry(line, 20, radius, 7), mat);
  }
  add(root, bead, black, 0,-.09,0).scale.set(.91,.42,.44);
  for (const side of [-1,1]) {
    wire([[-1.29,-.21,0],[-.55,-.23,side*.47],[.31,-.23,side*.53],[1.05,-.16,side*.31],[1.34,.17,0]],.038,gilt);
    for (let i = -3; i <= 3; i++) {
      const x = i*.27, span = 1-.055*i*i;
      const split = (i === 0 || i === 1) && side > 0;
      wire([[x*.92,-.3,0],[x,-.13,.53*span*side],[x+.05,.23*span,.48*span*side],
        [x+.12,(split ? .29 : .53)*span,(split ? .46 : .13)*side]],.043, bone);
      add(root, bead, gilt, x+.12,(split ? .29 : .53)*span,(split ? .46 : .13)*side).scale.setScalar(.058);
    }
  }
  wire([[-1.27,-.18,0],[-.7,.31,-.04],[0,.56,-.05],[.82,.37,-.03],[1.33,.17,0]],.042,gilt);
  add(root, bead, gilt,1.07,.09,.01).scale.set(.19,.24,.28);
  for (const z of [-.18,.11,.32]) {
    wire([[-.72,.06,z],[-1.15,.4,z],[-1.47,.28,z],[-1.69,-.16,z]],.018,gilt);
  }
  // The same glass eye as the two bearings on the measuring ring.
  const eye = new T.Group();
  root.add(eye);
  eye.position.set(.24,.24,.54);
  eye.rotation.set(-.19,-.24,.09);
  add(eye,bead,black).scale.set(.39,.28,.13);
  add(eye,new T.TorusGeometry(.238,.04,10,48),gilt,0,0,.085);
  add(eye,bead,pearl,0,0,.09).scale.set(.202,.202,.146);
  add(eye,bead,black,0,0,.232).scale.set(.038,.14,.013);
  for (const side of [-1,1]) {
    wire([[-.23,.23,.49],[.2,.24+side*.31,.57],[.73,.29,.51]],.021,gilt);
  }
  // Thin wavelets at the waterline help the casing read against the bank.
  const foam = surface('gl_FragColor=vec4(light, .5);', {transparent:true, depthWrite:false});
  for (const radius of [1.49,1.73]) {
    const ripple = add(root, new T.TorusGeometry(radius,.012,5,72),foam,0,-.32,0);
    ripple.scale.y = .43;
    ripple.rotation.x = Math.PI/2;
  }
  return root;
}

function inspect(button, records, travel) {
  travel?.pause();
  const dialog = document.createElement('dialog');
  dialog.className = 'body-tag';
  dialog.setAttribute('aria-labelledby','inscribed-name');
  dialog.setAttribute('aria-describedby','tag-context');
  dialog.innerHTML = `<article>
    <div class="inscribed-rim" aria-hidden="true"></div>
    <div class="record" aria-live="polite" aria-atomic="true">
      <h2 class="inscription" id="inscribed-name"></h2>
      <span id="tag-context"></span>
    </div>
    <footer>
      <button aria-label="Next body">
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M4 12H20M13 5L20 12L13 19"/></svg>
      </button>
      <button aria-label="Close" autofocus>
        <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6L18 18M6 18L18 6"/></svg>
      </button>
    </footer>
  </article>`;
  let index = 0;
  const [next,close] = dialog.querySelectorAll('button');
  next.hidden = records.length < 2;
  function show() {
    const tag = records[index];
    dialog.querySelector('.record').scrollTop=0;
    dialog.querySelector('.inscription').innerHTML = tag.inscription;
    dialog.querySelector('#tag-context').textContent = [tag.heading,tag.location,tag.reason].join(' · ');
  }
  next.onclick = () => {
    index = (index + 1) % records.length;
    show();
  };
  show();
  close.onclick = () => dialog.close();
  dialog.onclick = e => { if (e.target === dialog) dialog.close(); };
  dialog.onclose = () => {
    dialog.remove();
    if (button.isConnected && !button.matches(':focus')) button.focus({preventScroll:true});
  };
  document.getElementById('app').append(dialog);
  dialog.showModal();
}

// Project a generous, keyboard-accessible hit area over the actual model.
// The tagged body lives in world space, independent of the floating assistant.
export function carcasses(scene, hud, travel) {
  const app = document.getElementById('app');
  const pool = [];
  const projected = new T.Vector3();
  let groups = [], template;
  function bind() {
    for (const group of groups) group.button.remove();
    for (const model of pool) model.visible = false;
    const view = hud.current;
    if (!view) return;
    groups = [];
    for (const tag of view.remains || []) {
      const point = restingPlace(view.step, tag);
      const nearby = groups.find(g => Math.abs(g.point-point) < 1.5);
      if (nearby) {
        nearby.records.push(tag);
        continue;
      }
      const records = [tag];
      const button = document.createElement('button');
      button.type = 'button';
      button.className = 'carcass';
      button.hidden = true;
      button.setAttribute('aria-label','Inspect remains · ' + tag.heading);
      button.setAttribute('aria-haspopup','dialog');
      button.onclick = () => inspect(button, records, travel);
      app.append(button);
      const lane = groups.filter(g => Math.abs(g.point-point) < 16).length;
      groups.push({point, records, button, side:lane % 2 ? 1 : -1});
    }
    if (!scene || document.body.classList.contains('offline')) fallback();
  }
  function fallback() {
    const view = hud.current;
    if (!view) return;
    const here = position(view);
    // The static fallback skips crossings, so make their tags available
    // at the stop instead of leaving them between two unreachable frames.
    const visible = groups.filter(g => Math.abs(g.point-here) <= 14 ||
      (view.phase === 'stop' && g.records.some(r => r.phase === 'passage')));
    for (const group of groups) group.button.hidden = true;
    if (visible.length) {
      const first = visible[0];
      first.button.hidden = false;
      first.button.onclick = () => inspect(first.button, visible.flatMap(g => g.records), travel);
    }
  }
  bind();
  addEventListener('journey', bind);
  const canvas = document.querySelector('#world');
  canvas.addEventListener('webglcontextlost',fallback);
  canvas.addEventListener('webglcontextrestored',bind);
  return (camera, time) => {
    for (const [index, group] of groups.entries()) {
      const {point, side, button} = group;
      // Leave room for Hold, the roll and the check on short phone screens.
      const compact = innerHeight < 680 && camera.aspect < .85;
      // A wreck at the current turn needs to sit above the part controls.
      const atTest = group.records.some(r=>['setup','act','result'].includes(r.phase));
      const z = -point - (atTest ? 14.8 : compact ? 11.6 : 9.8);
      const depth = camera.position.z-z;
      if (depth < 3 || depth > 32) {
        button.hidden = true;
        if (pool[index]) pool[index].visible = false;
        continue;
      }
      if (!pool[index]) {
        template ??= hull();
        pool[index] = template.clone();
        scene.add(pool[index]);
      }
      const model = pool[index];
      const width = Math.min(1, camera.aspect*1.45);
      const amount = T.MathUtils.smoothstep(depth,3,5.5)*(1-T.MathUtils.smoothstep(depth,21,32));
      const size = amount * width * .74;
      const bob = time*1.06 + point;
      model.visible = true;
      model.position.set(side*Math.min(1.78, camera.aspect*(compact ? 3.36 : 2.52)),size*(.38+.035*Math.sin(bob)),z);
      model.rotation.set(.042*Math.cos(bob),side*.29, .027*Math.sin(bob));
      model.scale.setScalar(size);
      projected.copy(model.position).project(camera);
      const diameter = innerHeight*camera.projectionMatrix.elements[5]*size*1.48/depth;
      button.hidden = amount < .35 || Math.abs(projected.x) > 1 || Math.abs(projected.y) > 1;
      if (button.hidden) continue;
      button.style.left = 50*(1+projected.x)+'%';
      button.style.top = 50*(1-projected.y)+'%';
      button.style.width = Math.max(48,diameter)+'px';
    }
  };
}
