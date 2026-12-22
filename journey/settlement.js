import * as T from './vendor/three.module.min.js';
import {counter} from './counters.js';
import {barrier, transfer} from './defense.js';
import {articulate} from './organs.js';

// The shared controls already express the visible recipients, including
// interception, paired checks, field rolls and the Hold fallback. Never
// infer a destination from a name, an array position or a saved test.
export function forecasts(parts, spinning) {
  const list = [];
  const selected = parts.find((p) => p.classList.contains('roll-here'));
  for (const part of parts) {
    const uid = part.dataset.part;
    let roll = part.querySelector(spinning ? '.rolltoken.spin' : '.rolltoken.set,.rolltoken.field');
    if (!spinning && !roll) {
      if (!selected) roll = part.querySelector('.rolltoken.rest');
      else if (selected === part) roll = part.querySelector('.rolltoken.maybe');
    }
    if (roll) list.push({uid, label: roll.textContent, check: false});
    const check = !spinning && part.querySelector('.checktoken.rest');
    if (check)
      list.push({uid, label: check.classList.contains('harvest') ? 'harvest' : check.textContent, check: true});
  }
  return list;
}

const spark = new T.OctahedronGeometry(1);
const previous = new T.Vector3();
const ripple = new T.TorusGeometry(1, 0.027, 6, 56);
const pen = new T.Object3D();

const {clamp, smoothstep} = T.MathUtils;
const pi = Math.PI;
function track(check, scene) {
  const object = counter(check);
  const shine = new T.MeshBasicMaterial({transparent: true, depthWrite: false});
  const ring = new T.Mesh(ripple, shine);
  const tail = new T.InstancedMesh(spark, shine, 20);
  tail.frustumCulled = false;
  scene.add(object.root, ring, tail);
  return {...object, shine, ring, tail, check, position: new T.Vector3(), from: new T.Vector3()};
}

// The first 400 ms match the shared value and Condition feedback. A
// stopped check leaves on a tangent instead of entering the organ.
export function flightPoint(from, to, age, side, blocked, unit, out) {
  const t = clamp(age / 400, 0, 1);
  const lift = Math.sin(t * pi);
  out.lerpVectors(from, to, t * t * (2 - t));
  out.x += side * unit * lift * 0.46;
  out.y += unit * lift * 0.46;
  out.z += 0.75 * lift;
  if (blocked && age > 400) {
    const bounce = clamp((age - 400) / 390, 0, 1);
    out.x += side * unit * bounce * 1.32;
    out.y += unit * (2.1 * bounce - bounce * bounce);
    out.z += 0.5 * bounce;
  }
  return out;
}

export function settlement(scene, lens, hud, redraw, software, fractures) {
  const app = document.getElementById('app');
  const guardLight = new T.MeshBasicMaterial({color: 0x80ffed});
  const actionLight = new T.MeshBasicMaterial({color: 0xffda88});
  const currents = [];
  const pool = [],
    slots = new Map();
  let previews = [],
    events = [],
    spinning = false;
  const start = new T.Vector3(),
    end = new T.Vector3();
  document.fonts.ready.then(() => {
    for (const m of pool) m.refresh();
    redraw();
  });
  function refresh() {
    if (!slots.size) {
      spinning = false;
      return;
    }
    spinning = !!app.querySelector('.turnbox[aria-busy]');
    previews = !spinning && hud.faces ? hud.faces.filter(face=>!face.veiled && face.uid) : forecasts(
      [...slots.values()].map((item) => item.slot.element),
      spinning
    );
    if (spinning) {
      for (const el of app.querySelectorAll('.turnbox .spin')) {
        previews.push({label: el.textContent, check: el.classList.contains('checktoken')});
      }
    }
    redraw();
  }
  hud.refreshCounters = refresh;
  // The UI calls this only for individual, committed effects that it would
  // animate itself. The fallback still owns motion without hardware WebGL.
  function activate(item, at, defending = false) {
    if (!item) return;
    if (item.play?.defending && at - item.play.at < 200) return;
    item.play = {at, defending};
  }
  hud.perform = (actions) => {
    if (software || document.body.classList.contains('offline')) return;
    let next = 0;
    const now = performance.now();
    for (const {uid, active, heal, from, restored} of actions) {
      const item = slots.get(String(uid));
      if (!item) continue;
      const source = slots.get(String(from));
      if (source && source !== item) {
        currents[next] ??= transfer(scene);
        currents[next++].start(source, item, now, heal);
      }
      if (active) activate(item, now);
      if (heal) item.mend = now;
      if (restored && item.breakAt) fractures.restoreBeforeStrike(String(uid), now);
    }
    redraw();
  };
  hud.land = (
    {uid, label, check = false, hit = true, removed = false, blocker, stopped, intercepted, broke},
    delay
  ) => {
    if (software || document.body.classList.contains('offline')) return false;
    if (!slots.has(String(uid))) return false;
    const {run, step} = hud.current;
    const at = performance.now() + delay;
    if (broke) {
      // The shared UI may already show the next turn or may be holding a
      // final frame. In both cases change the socket label at contact.
      const item = slots.get(String(uid));
      item.breakAt = at + 400;
      item.slot.element.classList.remove('broken');
      fractures.strike(String(uid), item.breakAt);
    }
    // Keep the gate origin fixed as earlier flights finish and leave the pool.
    const index = events.filter((e) => e.check === check).length;
    const guarded = stopped || blocker != null;
    events.push({
      run,
      step,
      uid: String(uid),
      label,
      check,
      blocked: guarded || !hit,
      guarded,
      blocker: String(blocker),
      intercepted: String(intercepted),
      removed,
      at,
      index
    });
    redraw();
    return true;
  };
  function rebuild(items) {
    slots.clear();
    for (const current of currents) current.clear();
    // A dose can leave End turn available immediately after a part is
    // played. Finish its price even if the player ends the turn right away.
    events = events.filter(
      (e) =>
        !e.check &&
        items.some((item) => item.slot.element.dataset.part === e.uid) &&
        e.step === hud.current.step &&
        e.run === hud.current.run &&
        hud.current.phase === 'act'
    );
    previews = [];
    for (const m of pool) {
      m.key = null;
      m.rolling = false;
    }
    for (const item of items) {
      if (item.slot.element.dataset.part) slots.set(item.slot.element.dataset.part, item);
    }
    refresh();
  }
  function take(key, check, label) {
    let m = pool.find((o) => o.key === key && o.check === check);
    if (!m) m = pool.find((o) => !o.used && o.check === check);
    if (!m) {
      m = track(check, scene);
      pool.push(m);
    }
    if (m.key !== key) {
      m.key = key;
      m.uid = null;
    }
    m.used = true;
    m.shine.color.setHex(m.set(label));
    m.root.visible = true;
    return m;
  }

  function update(time, camera, gate, still) {
    const now = performance.now();
    // Put the pieces in front of the HUD sockets at the same projected
    // coordinates. A positive lift in z brings the arc toward the player.
    const depth = 3.6;
    const pixel = (2 * depth * Math.tan((lens.fov * pi) / 360)) / innerHeight;
    function socket(item) {
      end.copy(item.group.position).multiplyScalar(-depth / item.group.position.z);
      return (item.size * (-depth / item.group.position.z)) / 0.75;
    }
    function origin(side, index = 0) {
      // Transform a point on the actual gate into the foreground camera.
      const angle = side * (1.12 + index * 0.34);
      start.set(2.33 * Math.sin(angle), -2.33 * Math.cos(angle), 0);
      if (gate) {
        gate.localToWorld(start).project(camera);
        start.x *= innerWidth * 0.5 * pixel;
        start.y *= innerHeight * 0.5 * pixel;
      } else start.set(0, 0, 0);
      start.z = -depth;
    }
    for (const m of pool) {
      m.root.visible = m.tail.visible = m.ring.visible = m.used = false;
      m.barrier?.hide();
    }
    for (const current of currents) current.update(now, still);
    if (still) events = [];
    events = events.filter((e) => e.removed || now - e.at < 900);
    for (const event of events) {
      if (event.started || now < event.at) continue;
      event.started = true;
      if (event.guarded) activate(slots.get(event.blocker), event.at, true);
      if (slots.has(event.intercepted)) activate(slots.get(event.uid), event.at, true);
    }
    for (const item of slots.values()) {
      if (item.breakAt && (still || now >= item.breakAt)) {
        item.slot.element.classList.add('broken');
        delete item.breakAt;
      }
      if (item.play) {
        const t = still ? 1 : clamp((now - item.play.at) / 790, 0, 1);
        const stroke = Math.sin(t * pi);
        articulate(item.model, t);
        item.model.position.y += stroke * (item.play.defending ? 0.55 : 0.27);
        item.group.scale.multiplyScalar(1 + 0.13 * stroke);
        item.gimbal.rotation.z += t * pi;
        item.gimbal.rotation.x -= stroke * 0.52;
        item.gimbal.material = item.play.defending ? guardLight : actionLight;
        if (t === 1) item.play = null;
      }
      if (item.mend !== undefined) {
        const t = still ? 1 : clamp((now - item.mend) / 760, 0, 1);
        item.collar.material = guardLight;
        item.collar.position.y = -0.98 + 1.82 * Math.sin(t * pi);
        if (t === 1) delete item.mend;
      }
    }
    let die = 0;
    for (const preview of previews) {
      const {uid, label, check} = preview;
      const item = slots.get(uid);
      const rect = preview.element?.getBoundingClientRect();
      if (rect) {
        // At five phone pitches the minted numeral can shrink past legibility.
        // Use this face's full-size DOM ink until there is room for its mesh.
        const flat = !item || Math.min(rect.width,rect.height)<32;
        preview.element.classList.toggle('flat',flat);
        if (flat) continue;
      }
      if (events.some((e) => e.uid === uid && (e.check === check || e.removed))) continue;
      const side = check ? -1 : 1;
      const key =
        uid === undefined
          ? 'spin' + die++
          : check
            ? 'aim' + uid
            : hud.current.test === 'open'
              ? 'field' + uid
              : 'roll';
      const spun = item && pool.find((o) => o.check === check && o.rolling);
      const m = take(key, check, label);
      m.rolling = !item;
      const radius = item ? socket(item) : 58 * pixel;
      let size = Math.min(
        item ? item.pitch * pixel * 0.23 : Infinity,
        clamp(radius * 0.37, 16 * pixel, 24 * pixel)
      );
      if (rect) {
        end.set((rect.left+rect.width/2-innerWidth/2)*pixel,(innerHeight/2-rect.top-rect.height/2)*pixel,-depth);
        size=Math.min(rect.width,rect.height)*.43*pixel;
      } else if (item) {
        end.x += side * Math.min(radius * 0.83, item.pitch * pixel * 0.5 - size * 1.09);
        end.y += radius * 0.99 + size * 0.97;
      } else {
        origin(check ? -1 : 1, die - 1);
        end.copy(start);
      }
      if (m.uid !== uid) {
        m.from.copy(m.uid ? m.position : spun ? spun.position : end);
        m.since = now;
        m.uid = uid;
      }
      const progress = still ? 1 : smoothstep(now - m.since, 0, 340);
      m.inFlight = progress < 1;
      const arc = Math.sin(pi * progress);
      m.position.lerpVectors(m.from, end, progress);
      m.position.y += arc * size * 2.3;
      m.position.z += arc * 0.36;
      m.root.position.copy(m.position);
      if (!preview.element) m.root.position.y += pixel * 1.7 * Math.sin(time * 2 + side);
      m.root.scale.setScalar(size * (1 + 0.16 * arc));
      m.root.rotation.set(
        preview.element ? 0 : 0.14 * Math.cos(time * 1.6),
        preview.element?.classList.contains('parked') ? 1.43 : spinning && !still ? time * 10 : arc * 0.62,
        0
      );
      if (m.wheel) m.wheel.rotation.set(0.38, 0.25, time * 0.9);
    }
    for (const event of events) {
      const age = now - event.at;
      if (age < 0) continue;
      const {uid, label, check, blocked, removed} = event;
      const side = check ? -1 : 1;
      const item = slots.get(uid);
      if (removed && age >= 780) {
        // The shared UI holds a final frame before removing the harvested part.
        item.group.visible = false;
        continue;
      }
      const radius = socket(item);
      const size = clamp(radius * 0.45, 18 * pixel, 32 * pixel);
      origin(side, event.index);
      const m = take(event, check, label);
      m.inFlight = true;
      m.rolling = false;
      // A Membrane catches the hit in its own socket. A true stop
      // deflects it above the intended victim, even on a self-guard.
      const original = slots.get(event.intercepted);
      if (original) {
        const reach = Math.sin(Math.PI * clamp(age / 790, 0, 1));
        const dx = original.group.position.x * (-depth / original.group.position.z) - end.x;
        // Meet one incoming check partway. Stay centered to catch a pair.
        const shift = events.some((e) => e !== event && e.check && e.uid === uid)
          ? 0
          : clamp(dx * 0.35, -radius * 1.25, radius * 1.25) * reach;
        if (radius) item.model.position.x = shift / (radius * 0.75);
        end.x += shift;
        end.y += radius * 0.41 * reach;
      }
      if (event.guarded) {
        const source = slots.get(event.blocker);
        end.y += radius * (source === item ? 1.82 : 1.4);
        m.barrier ??= barrier(scene);
        m.barrier.show(source === item ? null : source, end, radius, age, side);
        end.y += size;
      }
      const t = clamp(age / 400, 0, 1),
        wave = Math.sin(t * pi);
      const impact = smoothstep(age, 400, 820);
      const recoil = Math.sin(pi * clamp((age - 400) / 235, 0, 1));
      const sample = (ms, out) => flightPoint(start, end, ms, side, blocked, radius, out);
      sample(age, m.root.position);
      m.root.rotation.set(wave * 0.34, check ? wave * 0.56 : 2 * pi * smoothstep(t, 0, 0.83), -side * wave * 0.42);
      m.root.scale.setScalar(
        size *
          (0.48 + 0.52 * t + 0.34 * wave) *
          (1 + 0.21 * recoil) *
          (1 - smoothstep(age, blocked ? 545 : 510, 800))
      );
      if (m.wheel) m.wheel.rotation.set(0.49, 0.45, age * 0.009);
      m.shine.opacity = 1 - impact;
      m.tail.visible = age < 620;
      previous.copy(m.root.position);
      for (let j = 0; j < m.tail.count; j++) {
        const f = j / m.tail.count;
        sample(age - (j + 1) * 10, pen.position);
        const width = size * 0.126 * (1 - f) * (1 - smoothstep(age, 380, 600));
        const length = previous.distanceTo(pen.position);
        pen.lookAt(previous);
        pen.scale.set(width, width, Math.max(width, length * 0.88));
        previous.copy(pen.position);
        sample(age - (j + 0.5) * 10, pen.position);
        pen.updateMatrix();
        m.tail.setMatrixAt(j, pen.matrix);
      }
      m.tail.instanceMatrix.needsUpdate = true;
      m.ring.visible = age >= 400 && !blocked;
      m.ring.position.copy(end);
      m.ring.scale.setScalar(radius * (0.34 + 1.21 * impact));
      if (!blocked && age >= 400) {
        item.model.position.y -= recoil * (check ? 0.34 : 0.09);
        item.model.rotation.x += recoil * (check ? 0.55 : 0.12);
        if (removed) item.group.scale.multiplyScalar(1 - smoothstep(age, 460, 780));
      }
    }
    for (const m of pool)
      if (!m.used) {
        m.key = null;
        m.rolling = false;
      }
  }
  return {
    rebuild,
    update,
    // Keep the check visible through impact and the market disc visible as it moves.
    spotlight(focus, objects) {
      for (const m of pool) {
        if (!m.root.visible) continue;
        const active = m.check ? ['check', 'end', 'hold'] : ['work', 'gain', 'hold'];
        if (m.inFlight || focus === 'roll' || active.includes(focus)) objects.push(m.root);
      }
    },
    get spinning() {
      return spinning;
    }
  };
}
