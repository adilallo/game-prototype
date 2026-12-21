import * as T from './vendor/three.module.min.js';
import {surface, metal} from './materials.js';

// One bell, one pupil. The strands belong to the animal, never to a track.
export function visitor() {
  const root = new T.Group();
  const skin = surface(`
    float rim=pow(1.-sat(dot(N,V)),1.6);
    float veins=pow(abs(cos(st.x*31.416+st.y*1.5)),16.);
    vec3 glow=mix(vec3(.21,.05,.35),vec3(.49,.3,.85),sat(N.y+.3));
    glow+=vec3(.46,.9,1.)*(rim+veins*.35)+cloud(pos.xy*12.)*.14;
    float grain=cloud(st*vec2(110.,17.)+tm*.05);
    glow*=.6+grain*.52;
    glow+=vec3(.85,.75,1.)*pow(sat(dot(R,normalize(vec3(-.5,.6,.55)))),24.);
    glow+=vec3(.44,.84,.9)*pow(abs(sin(st.y*30.+grain*7.)),15.)*.25;
    gl_FragColor=vec4(air(glow),1.);`);
  const shell = metal();
  const pearl = new T.MeshBasicMaterial({color: 0xbcfff6});
  const dark = new T.MeshBasicMaterial({color: 0x190c33});
  const thread = new T.MeshBasicMaterial({color: 0xc3a2ff});
  const bead = new T.SphereGeometry(1, 24, 16);
  function ball(mat, x, y, z, r, h = r) {
    const mesh = new T.Mesh(bead, mat);
    mesh.position.set(x, y, z);
    mesh.scale.set(r, h, r);
    root.add(mesh);
    return mesh;
  }
  ball(skin, 0, 0, 0, 0.71, 0.39);
  ball(skin, 0, 0.14, 0, 0.56, 0.57);
  ball(dark, 0, 0.055, 0.53, 0.29, 0.32);
  const eye = ball(pearl, 0, 0.06, 0.726, 0.118, 0.175);
  ball(dark, 0, 0.06, 0.819, 0.033, 0.111);
  const crest = new T.Mesh(new T.TorusGeometry(0.26, 0.015, 8, 48), shell);
  crest.scale.y = 1.1;
  crest.position.set(0, 0.055, 0.662);
  root.add(crest);
  const strands = [];
  for (let i = 0; i < 15; i++) {
    const a = (2 * Math.PI * i) / 15;
    const x = Math.cos(a),
      z = Math.sin(a);
    ball(i % 2 ? pearl : thread, 0.64 * x, -0.135, 0.64 * z, 0.044);
    const rib = new T.CatmullRomCurve3(
      [
        [0, 0.73, 0],
        [0.4 * x, 0.52, 0.4 * z],
        [0.56 * x, 0.26, 0.56 * z],
        [0.71 * x, 0.04, 0.71 * z],
        [0.66 * x, -0.14, 0.66 * z]
      ].map((p) => new T.Vector3(...p))
    );
    root.add(new T.Mesh(new T.TubeGeometry(rib, 20, 0.011, 5), shell));
    const length = 0.89 + 0.53 * Math.cos(i * 4) ** 2;
    const curve = new T.CatmullRomCurve3(
      [
        [0, 0, 0],
        [0.12 * x, -0.35, 0.13 * z],
        [-0.05, -0.68, 0.03 * z],
        [0.23 * x, -length, 0.06 * z],
        [0.13 * x, -length - 0.25, 0.03 * z]
      ].map((p) => new T.Vector3(...p))
    );
    const curl = new T.Mesh(new T.TubeGeometry(curve, 32, i % 3 ? 0.013 : 0.026, 6), i % 3 ? thread : pearl);
    const tip = curve.getPoint(1);
    const drop = new T.Mesh(bead, i % 3 ? pearl : shell);
    drop.position.copy(tip);
    drop.scale.set(0.023, 0.052, 0.023);
    curl.add(drop);
    curl.position.set(x * 0.44, -0.12, z * 0.44);
    root.add(curl);
    strands.push(curl);
  }
  root.userData.pulse = (time) => {
    eye.scale.y = 0.16 + 0.035 * Math.sin(time * 2);
    strands.forEach((m, i) => {
      m.rotation.z = 0.16 * Math.sin(time * 1.7 + i * 0.48);
      m.rotation.x = 0.15 * Math.cos(time * 1.4 + i * 0.75);
    });
  };
  return root;
}

export function speakers(scene, schedule, reduce) {
  const other = visitor();
  scene.add(other);
  const at = new T.Vector3();
  const duration = 1500;
  let shell, voice, arrivalStart;
  // Closing a recap or inspecting a part can change the available road
  // without a HUD redraw. Follow the same visibility gate as the hit target.
  let onRoad;
  const visibility = new ResizeObserver(([entry]) => {
    if (entry.target !== voice) return;
    const shown = entry.contentRect.width > 0;
    if (shown !== onRoad) {
      onRoad = shown;
      schedule();
    }
  });
  function bind() {
    shell = document.querySelector('.presence.assistant');
    voice = document.querySelector('.presence.voice');
    visibility.disconnect();
    onRoad = undefined;
    if (voice) visibility.observe(voice);
  }
  bind();
  window.addEventListener('journey', bind);
  function project(button, model, camera) {
    if (!button) return;
    at.copy(model.position).project(camera);
    button.style.left = (1 + at.x) * 50 + '%';
    // Fit the shell casing or the visitor’s bell as it approaches on the water.
    const radius = button === shell ? model.scale.x : model.scale.x * 0.71;
    const distance = camera.position.z - model.position.z;
    const diameter = innerHeight * camera.projectionMatrix.elements[5] * radius / distance;
    button.style.width = Math.max(44, diameter) + 'px';
    button.style.top = (1 - at.y) * 50 + '%';
  }
  return (axis, camera, time, course, mobile, docked, stamp) => {
    project(shell, axis, camera);
    // The recap opens later in the same render as the new question.
    // Sample layout on the first frame, after the dialog has opened.
    onRoad ??= !!voice?.getClientRects().length;
    const dialog = document.querySelector('.encounter[open]');
    const speaking = dialog?.classList.contains('voice');
    other.visible = speaking || onRoad;
    if (!other.visible) {
      arrivalStart = undefined;
      return dialog && !dialog.classList.contains('boons') ? axis : null;
    }

    // Swim up from the water, turning toward the player as the bell settles.
    // Use frame time so the short entrance also finishes on idle renderers.
    if (speaking || reduce.matches) arrivalStart = stamp - duration;
    arrivalStart ??= stamp;
    const t = Math.min(1, (stamp - arrivalStart) / duration);
    const approach = T.MathUtils.smoothstep(t, 0, 1);
    const away = 1 - approach;
    const stroke = Math.sin(t * Math.PI);
    const progress = course ? course.distance / course.span : 1;
    const depth = 5.6 + 3 * (1 - progress) + 2.5 * away;
    const scale = Math.min(0.61, camera.aspect * 0.68);
    other.scale.setScalar(scale * approach);
    other.position.set(
      Math.min(2.35, camera.aspect * 1.57) * (1 + 0.52 * away + 0.16 * stroke),
      camera.position.y + (mobile ? (docked ? 1.1 : 0.57) : 0.19) + 0.07 * Math.sin(1.3 * time)
        - 2.25 * away + 0.22 * stroke,
      camera.position.z - depth
    );
    other.rotation.y = -0.24 + 0.16 * Math.sin(time * 0.75) - 0.85 * away;
    other.rotation.z = -0.23 * stroke;
    other.userData.pulse(time + (duration / 1000) * (t - 1));
    if (voice && !speaking) {
      project(voice, other, camera);
      voice.style.opacity = T.MathUtils.smoothstep(t, 0.32, 0.88);
      voice.style.pointerEvents = t < 0.45 ? 'none' : '';
    }
    if (t < 1) schedule();
    if (speaking) return other;
  };
}
