import * as T from './vendor/three.module.min.js';
import {settlement} from './settlement.js';
import {socket, workshop} from './stations.js';
import {creditCoin} from './growths.js';
import {organ} from './organs.js';
import {fracture, fractureTrack} from './fracture.js';
import {metal, surface} from './materials.js';

// The HUD is a second perspective pass. It shares lighting with the journey,
// but has its own depth buffer so a passing rib cannot cover a control.
const gold = metal(1);
const rail = new T.TorusGeometry(1.24, 0.024, 8, 72);
const rim = new T.TorusGeometry(1.1, 0.035, 8, 72);
const lit = surface('gl_FragColor=vec4(light*1.6,1.);');
const target = new T.MeshBasicMaterial({color: 0xff6057});
const at = new T.Vector3();

function mount(slot) {
  const group = new T.Group(),
    model = organ(slot.id);
  const gimbal = new T.Mesh(rail, gold);
  const collar = new T.Mesh(rim, gold);
  collar.rotation.x = 1.29;
  collar.position.y = -0.98;
  group.add(model, gimbal, collar);
  const offer = slot.place === 'offer';
  return {group, model, gimbal, collar, offer, slot};
}

export function rig(scene, hud, ui, redraw, software) {
  const foreground = new T.Scene(),
    lens = new T.PerspectiveCamera(42, 1, 0.1, 30);
  const fractures = fractureTrack();
  const counters = settlement(foreground, lens, hud, redraw, software, fractures);
  // The mint belongs to the same perspective pass as the parts.
  // Read its socket only on layout changes, never on a preview frame.
  const mint = workshop();
  creditCoin(mint);
  const coin = mint.finish();
  const symbols = [
    {selector: '.credit .symbol', model: coin, diameter: 1.55}
  ];
  foreground.add(coin);
  // Only the live transition pays out. Loading a result or reopening its
  // menu must not look like a second award.
  const rewards = [];
  let previous, payment;
  function beginPayment() {
    const view = hud.current;
    const passed =
      previous?.phase === 'act' &&
      previous.step === view.step &&
      previous.run === view.run &&
      view.phase === 'result' &&
      view.pass;
    previous = view;
    const count = passed
      ? Math.min(
          window.PLEB_DATA.RULES.payout,
          Number(document.querySelector('.run-info .result')?.dataset.payout)
        )
      : 0;
    payment = count > 0 ? {time: 0, count, destination: new T.Vector3()} : null;
    for (const reward of rewards) reward.visible = false;
  }
  function pay(dt, axis, camera, still) {
    if (!payment) return;
    if (still || !coin.visible) {
      payment = null;
      for (const reward of rewards) reward.visible = false;
      return;
    }
    if (document.querySelector('dialog[open]:not(.settled)')) return;
    payment.time += dt;
    at.copy(axis.position).project(camera);
    at.z = payment.destination.copy(coin.position).project(lens).z;
    at.unproject(lens);
    for (let i = 0; i < payment.count; i++) {
      const elapsed = payment.time - i * 0.13;
      if (elapsed < 0) continue;
      if (!rewards[i]) {
        rewards[i] = coin.clone();
        foreground.add(rewards[i]);
      }
      const reward = rewards[i];
      const t = Math.min(1, elapsed / 0.84),
        lift = Math.sin(t * Math.PI);
      reward.visible = t < 1;
      reward.position.lerpVectors(at, coin.position, t);
      reward.position.x += lift * (innerWidth < 940 ? 0.33 : 0.58);
      reward.position.y += lift * 0.29;
      reward.position.z += lift * 0.8;
      reward.rotation.set(-0.2, t * 2 * Math.PI, 0);
      reward.scale.copy(coin.scale).multiplyScalar(Math.min(1, t * 7) * (1 + lift * 0.2));
    }
    if (payment.time > 0.84 + (payment.count - 1) * 0.13) payment = null;
  }
  const objects = new T.Group();
  scene.add(objects);
  const band = new T.Group();
  foreground.add(band);
  let treatment,
    items = [],
    dirty = true;
  function invalidate() {
    dirty = true;
    redraw();
  }
  window.addEventListener('resize', invalidate);
  document.fonts.ready.then(invalidate);
  const observer = new ResizeObserver(invalidate);
  function rebuild(slots) {
    observer.disconnect();
    beginPayment();
    for (const mark of symbols) {
      mark.anchor = document.querySelector('#app ' + mark.selector);
      if (mark.anchor) observer.observe(mark.anchor);
    }
    band.clear();
    objects.clear();
    // A recovered part leaves its socket in the world and joins the HUD.
    // Match the actual vacancy and new UID, including duplicate part types.
    const source = items.find(
      ({offer, group, slot}) =>
        offer &&
        group.visible &&
        slots.some(
          (next) =>
            next.place === 'offer' &&
            next.index === slot.index &&
            next.id === slot.id &&
            next.element.classList.contains('gone')
        )
    );
    const before = new Set(items.map((item) => item.slot.element.dataset.part));
    // An actual change to the targeted part starts the return pulse. Compare
    // the visible condition, including carried parts absent from the orbit.
    const condition = (slot) => slot.element.querySelector('.hearts')?.getAttribute('aria-label');
    const patient =
      hud.current.stop === 'clinic' &&
      slots.find(
        (next) =>
          next.element.dataset.part &&
          items.some(
            ({slot}) =>
              slot.element.dataset.part === next.element.dataset.part &&
              slot.info.querySelector('[data-key^="heal:"]') &&
              condition(next) !== condition(slot)
          )
      );
    treatment = patient ? {slot: patient, t: 0} : null;
    fractures.rebuild(
      hud.current.run,
      slots
        .filter((slot) => slot.element.dataset.part)
        .map((slot) => ({
          uid: slot.element.dataset.part,
          id: slot.id,
          broken: slot.element.classList.contains('broken'),
          clinic: slot === patient
        })),
      performance.now()
    );
    items = slots.map(mount);
    counters.rebuild(items);
    if (source) {
      const received = items.find(
        ({slot}) =>
          slot.id === source.slot.id && slot.element.dataset.part && !before.has(slot.element.dataset.part)
      );
      if (received) received.transfer = {start: source.group.position.clone(), scale: source.group.scale.x, t: 0};
    }
    for (const item of items) {
      (item.offer ? objects : band).add(item.group);
      if (!item.offer) observer.observe(item.slot.hit);
    }
    invalidate();
  }
  function measure() {
    lens.aspect = innerWidth / innerHeight;
    lens.updateProjectionMatrix();
    const pixel = (2 * 5 * Math.tan((lens.fov * Math.PI) / 360)) / innerHeight;
    for (const {anchor, model, diameter} of symbols) {
      const box = anchor?.getBoundingClientRect();
      model.visible = !!box?.width;
      if (!model.visible) continue;
      model.scale.setScalar((pixel * box.width) / diameter);
      model.position.set(
        (box.left + box.width / 2 - innerWidth / 2) * pixel,
        (innerHeight / 2 - box.top - box.height / 2) * pixel,
        -5
      );
    }
    for (const item of items) {
      if (item.offer) continue;
      item.pitch = item.slot.hit.getBoundingClientRect().width;
      const box = item.slot.hit.querySelector('.socket').getBoundingClientRect();
      const x = (box.left + box.width * 0.5) / innerWidth - 0.5;
      const y = 0.5 - (box.top + box.height * 0.5) / innerHeight;
      const z = 6.5 - Math.abs(x) * 2;
      const height = 2 * z * Math.tan((lens.fov * Math.PI) / 360);
      item.group.position.set(x * height * lens.aspect, y * height, -z);
      if (item.transfer) item.transfer.end = item.group.position.clone();
      item.group.lookAt(0, 0, 0);
      item.size = ((height * box.width) / innerHeight) * 0.375;
    }
    dirty = false;
  }
  // Connect the physical part to its control in screen space, after both
  // perspective transforms. The same projection locates the orbiting parts.
  const path = new T.QuadraticBezierCurve3();
  const samples = new T.BufferAttribute(new Float32Array(49 * 3), 3);
  const wire = new T.Line(
    new T.BufferGeometry().setAttribute('position', samples),
    new T.LineBasicMaterial({color: 0xffd498, transparent: true, opacity: 0.88, depthWrite: false})
  );
  wire.frustumCulled = false;
  const bead = new T.Mesh(new T.SphereGeometry(0.019, 10, 8), lit);
  foreground.add(wire, bead);
  const satellites = [];
  function locate(e) {
    return satellites.find((o) => Math.hypot(e.clientX - o.x, e.clientY - o.y) < o.radius)?.index;
  }
  function project(axis, camera, time, building) {
    satellites.length = 0;
    wire.visible = bead.visible = false;
    if (!ui.active()) return;
    const healing = treatment && building && !ui.selection;
    const choice = items.find((i) => i.slot === (healing ? treatment.slot : ui.selection));
    const local = choice?.slot.place === 'active';
    for (const orb of axis.children) {
      if (!orb.visible || orb.userData.slot === undefined) continue;
      orb.getWorldPosition(at).project(camera);
      satellites.push({
        index: orb.userData.slot,
        x: (at.x + 1) * innerWidth * 0.5,
        y: (1 - at.y) * innerHeight * 0.5,
        radius: Math.max(15, innerHeight * axis.scale.x * 0.036)
      });
      if (local && choice.slot.index === orb.userData.slot) path.v0.copy(at);
    }
    if (!choice || (!local && !choice.offer && !healing)) return;
    if (healing) path.v0.set(0.04, 2.84, 1.2).applyMatrix4(building.matrixWorld).project(camera);
    else if (!local) path.v0.copy(axis.position).project(camera);
    path.v1.copy(choice.group.position).project(choice.offer ? camera : lens);
    path.v0.z = path.v1.z = 0.97;
    path.v0.unproject(lens);
    path.v1.unproject(lens);
    path.v2.copy(path.v1);
    path.v1.lerp(path.v0, 0.42);
    path.v1.y -= 0.35;
    for (let i = 0; i < samples.count; i++) {
      path.getPoint(i / (samples.count - 1), at);
      samples.setXYZ(i, at.x, at.y, at.z);
    }
    samples.needsUpdate = true;
    wire.material.color.setHex(healing ? 0x80ffed : 0xffd498);
    wire.material.opacity = healing ? 0.9 * (1 - Math.pow(treatment.t, 4)) : 0.88;
    bead.scale.setScalar(healing ? 2.5 : 1);
    path.getPoint(healing ? Math.min(1, treatment.t * 1.34) : 1 - ((time * 0.61) % 1), bead.position);
    wire.visible = bead.visible = true;
  }
  function update(time, camera, dt, axis, building, gate, still) {
    if (dirty) measure();
    coin.rotation.set(-0.2, 0.28 * Math.sin(time * 1.15) + 0.15, 0);
    camera.updateMatrixWorld();
    // Keep the vessel in the clear area reserved by the HUD. Its centre
    // follows steering while the surrounding crescent stays face-on.
    const dial = document.querySelector('#app.testing > .gauge');
    if (dial) {
      const width=dial.offsetWidth;
      const center=dial.offsetLeft;
      at.copy(axis.position).project(camera);
      const x=T.MathUtils.clamp(center+at.x*innerWidth*.5,width*.55,innerWidth-width*.55);
      at.x=x*2/innerWidth-1;
      at.y=1-dial.offsetTop*2/innerHeight;
      axis.position.copy(at.unproject(camera));
      const distance=camera.position.z-axis.position.z;
      if (gate?.visible && !document.body.classList.contains('opening-travel')) {
        const depth=camera.position.z-gate.position.z;
        gate.position.lerpVectors(camera.position,axis.position,depth/distance);
        gate.scale.setScalar(width*.51*depth*Math.tan(camera.fov*Math.PI/360)*2/(innerHeight*2.33));
      }
      const scale=width*.24*distance*Math.tan(camera.fov*Math.PI/360)*2/innerHeight;
      axis.scale.setScalar(Math.min(axis.scale.x,scale));
      dial.style.translate=(x-center)+'px';
    }
    // While travelling, keep the road clear for the helm. Project the
    // same dial onto the vessel instead of drawing another heart above it.
    const travelDial=document.querySelector('body.sailing #app:not(.testing) > .gauge');
    if (travelDial) {
      at.copy(axis.position).project(camera);
      const depth=camera.position.z-axis.position.z;
      const diameter=axis.scale.x*innerHeight*4/(2*depth*Math.tan(camera.fov*Math.PI/360));
      travelDial.style.setProperty('--travel-diameter',diameter+'px');
      travelDial.style.setProperty('--travel-x',T.MathUtils.clamp((1+at.x)*innerWidth/2,diameter/2,innerWidth-diameter/2)+'px');
      travelDial.style.setProperty('--travel-y',(1-at.y)*innerHeight/2+'px');
    }
    pay(dt, axis, camera, still);
    const compact = innerWidth < 940;
    for (const item of items) {
      const {slot, group, model, gimbal, collar, offer} = item;
      const selected = slot === ui.selection;
      const targeted = !counters.spinning && slot.element.classList.contains('targeted');
      const pick = slot.element.hasAttribute('data-pick') || slot.element.classList.contains('eligible');
      const damage = fractures.get(slot.element.dataset.part);
      fracture(model, slot.id, damage);
      item.focus = dt ? T.MathUtils.damp(item.focus || 0, Number(selected), 12, dt) : Number(selected);
      const f = item.focus;
      const bob = Math.sin(time * 1.7 + slot.index * 0.78);
      let size = item.size;
      if (offer) {
        if (!building) {
          group.visible = false;
          continue;
        }
        const pile = hud.current.stop === 'heap';
        collar.visible = !pile;
        gimbal.visible = !pile || selected || slot === ui.glance;
        socket(building, hud.current.stop, slot.socket, slot.capacity, group.position);
        size = (pile ? 0.49 : 0.345) * building.scale.x;
        group.lookAt(camera.position);
        group.rotation.x = 0;
        at.copy(group.position).project(camera);
        const style = slot.element.style;
        style.left = (at.x + 1) * innerWidth * 0.5 + 'px';
        style.top = (1 - at.y) * innerHeight * 0.5 + 'px';
        const diameter = (size * 2.58 * innerHeight) / (0.933 * (camera.position.z - group.position.z));
        style.setProperty('--size', Math.max(43, diameter) + 'px');
      }
      if (item.transfer) {
        const move = item.transfer;
        move.t = dt ? Math.min(1, move.t + dt / 0.68) : 1;
        const f = T.MathUtils.smootherstep(move.t, 0, 1);
        at.copy(move.start).project(camera);
        at.z = move.end.clone().project(lens).z;
        at.unproject(lens);
        group.position.lerpVectors(at, move.end, f);
        group.position.y += Math.sin(f * Math.PI) * 0.52;
        group.lookAt(0, 0, 0);
        const startSize =
          (move.scale *
            (-move.end.z / camera.position.distanceTo(move.start)) *
            Math.tan((camera.fov * Math.PI) / 360)) /
          Math.tan((lens.fov * Math.PI) / 360);
        size = T.MathUtils.lerp(startSize, size, f);
        if (move.t === 1) delete item.transfer;
      }
      group.scale.setScalar(size * (1 + f * (compact ? 0.1 : 0.21)) * (1 - 0.21 * (damage?.open || 0)));
      group.visible = !slot.element.classList.contains('gone');
      model.position.set(0, 0.052 * bob, 0);
      model.rotation.set(
        0.105 * Math.sin(time + slot.index),
        0.18 * Math.sin(time * 0.8 + slot.index) + 0.23 + f * 0.41,
        0.045 * bob
      );
      gimbal.rotation.set(0.27 + 0.15 * bob, 0.38 * Math.sin(time * 0.63 + slot.index) + 0.22, 0);
      gimbal.material = pick || selected || slot === ui.glance ? lit : targeted ? target : gold;
      collar.material = selected || pick ? lit : gold;
    }
    counters.update(time, camera, gate, still);
    project(axis, camera, time, building);
  }
  // Render the subject once, above the shade. This preserves its silhouette,
  // moving pieces and inscriptions without changing any shared materials.
  const shade = new T.Mesh(
    new T.PlaneGeometry(2, 2),
    new T.MeshBasicMaterial({color: 0x090512, transparent: true, depthTest: false, depthWrite: false})
  );
  const screen = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2);
  screen.position.z = 1;
  // Frame the actual speaker above the dimmed water. A separate lens
  // leaves the crossing camera and the model's world transform intact.
  const closeup = new T.PerspectiveCamera(40,1,0.01,40);
  // The body choices get the same close-up framing as the speakers.
  // Use the actual organ meshes, detached from the live HUD and sockets.
  const study = new T.Group();
  const bridge = new T.Mesh(new T.CylinderGeometry(.055,.055,2.2,12),lit);
  bridge.rotation.z = Math.PI / 2;
  let lastSample;
  window.addEventListener('play-copy',redraw);
  function specimenModel(element) {
    if (element === lastSample) return study;
    lastSample = element;
    const {specimen,second,effect,broken} = element.dataset;
    study.clear();
    const pair = !!second;
    const ids = pair ? [specimen,second] : [specimen];
    for (const [index,id] of ids.entries()) {
      const part = organ(id);
      const socket = new T.Group();
      socket.position.x = pair ? (index ? 1.18 : -1.18) : 0;
      part.rotation.set(0.1, index ? -0.35 : 0.35,0.05);
      if (broken==='true' && !index) {
        part.rotation.z -= .55;
        part.scale.multiplyScalar(.78);
      }
      const ring = new T.Mesh(rim,effect ? lit : gold);
      if (effect==='ghost') ring.rotation.y = 1.22;
      if (effect==='glitch') {
        const repeat = ring.clone();
        repeat.scale.setScalar(1.1);
        socket.add(repeat);
      }
      socket.add(part,ring);
      study.add(socket);
    }
    if (effect==='occult') study.add(bridge);
    return study;
  }
  function portrait(renderer, model, assistant) {
    const sample = document.querySelector('.encounter[open] [data-specimen]');
    if (sample) {
      model = specimenModel(sample);
      const play=sample.started && sample.dataset.effect==='glitch';
      const age=play ? performance.now()-sample.started : 1000;
      const turn=T.MathUtils.smoothstep(age,180,630);
      study.rotation.z=turn<1 ? -turn*Math.PI*2 : 0;
      if (turn<1) redraw();
    }
    const narrow = innerWidth < 760 && !(innerHeight<=510 && sample?.closest(".visitor"));
    const focus = hud.current.reveal?.focus || 0;
    const reading = narrow ? Math.min(innerHeight*0.27,innerWidth*0.6) : Math.min(innerHeight*0.56,innerWidth*0.37);
    const height = T.MathUtils.lerp(reading, Math.min(innerHeight*0.59,innerWidth*0.89), focus);
    const extent = sample ? (sample.dataset.second ? 5.2 : 3.1) : assistant ? 3.8 : 2.86;
    if (sample?.closest('.part-earned')) {
      const progress = hud.current.reveal?.progress ?? 1;
      model.rotation.y = 0.8 * (1 - progress);
      model.scale.setScalar(0.72 + progress * 0.28);
    } else if (sample) {
      model.rotation.y = 0;
      model.scale.setScalar(1);
    }
    const unit = model.scale.x;
    const distance = (sample ? 1 : unit)*extent*innerHeight/(height*2*Math.tan(Math.PI/9));
    closeup.position.copy(model.position);
    closeup.position.z += distance;
    if (!assistant && !sample) closeup.position.y -= 0.49*unit;
    closeup.setViewOffset(innerWidth,innerHeight,narrow ? 0 : innerWidth*0.24*(1-focus),
      innerHeight*T.MathUtils.lerp(narrow ? 0.345 : 0, 0.115, focus),innerWidth,innerHeight);
    shade.material.opacity = 0.78;
    renderer.autoClear = false;
    renderer.render(shade, screen);
    renderer.clearDepth();
    renderer.render(model, closeup);
    renderer.autoClear = true;
  }
  const subjects = [];
  function draw(renderer, body, camera, building) {
    if (!body && !band.children.length && !coin.visible) return;
    const focus = ui.spotlight();
    if (focus) {
      subjects.length = 0;
      for (const {group, slot} of items) {
        if (slot.place !== 'offer' && group.visible && slot.element.classList.contains('spotlit')) subjects.push(group);
      }
      if (['credit','repay','look','shop','paid'].includes(focus) && coin.visible) subjects.push(coin);
      counters.spotlight(focus, subjects);
      for (const model of subjects) model.visible = false;
    }
    renderer.autoClear = false;
    renderer.clearDepth();
    renderer.render(foreground, lens);
    if (focus) {
      shade.material.opacity = body ? 0.53 : focus === 'parts' ? 0.67 : 0.79;
      renderer.render(shade, screen);
      renderer.clearDepth();
      if (body) renderer.render(body, camera);
      // Offers live in the passage camera, outside the HUD depth pass.
      if (focus === 'stop' && objects.children.length) renderer.render(objects, camera);
      if (hud.current.intro === 'lesson') {
        if (building && focus === 'repay') renderer.render(building, camera);
        for (const {offer,slot,group} of items) {
          if (offer && group.visible && slot.element.classList.contains('spotlit')) renderer.render(group, camera);
        }
      }
      for (const model of subjects) {
        model.visible = true;
        renderer.render(model, lens);
      }
    }
    renderer.autoClear = true;
  }
  function repair(dt) {
    if (!treatment) return 0;
    if (dt) treatment.t += dt / 1.15;
    if (!dt || treatment.t >= 1) {
      treatment = null;
      return 0;
    }
    return 1 - treatment.t;
  }
  return {rebuild, update, draw, portrait, locate, repair, fractures};
}
