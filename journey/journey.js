import * as T from './vendor/three.module.min.js';
import {uniforms, atmosphere} from './materials.js';
import {passage} from './passage.js';
import {stations} from './stations.js';
import {apparatus} from './apparatus.js';
import {vessel} from './vessel.js';
import {spatialHUD} from './spatial.js';
import {rig} from './rig.js';
import {position, practicePassage} from './route.js';
import {landmarks} from './landmarks.js';
import {voyage} from './voyage.js';
import {carcasses} from './carcasses.js';
import {speakers} from './visitor.js';
import {flight} from './flight.js';

const hud = window.PLEB_VIEW;
const canvas = document.querySelector('#world');
const context = canvas.getContext('webgl2', {alpha: false, antialias: true});
canvas.addEventListener('webglcontextlost', () => document.body.classList.add('offline'));
if (context) start();
else {
  document.body.classList.add('offline');
  spatialHUD(hud, () => {}).attach(null);
  carcasses(null, hud);
}

function start() {
  const renderer = new T.WebGLRenderer({canvas, context});
  const debug = context.getExtension('WEBGL_debug_renderer_info');
  const software = debug && /swiftshader|llvmpipe/i.test(context.getParameter(debug.UNMASKED_RENDERER_WEBGL));
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(50, 1, 0.1, 165);
  const below = camera.clone(),
    mirror = new T.WebGLRenderTarget(1, 1);
  const size = new T.Vector2();
  const cave = passage(scene, mirror.texture, size);
  const body = vessel(scene);
  const test = apparatus(scene),
    quay = stations(scene);
  const reduce = matchMedia('(prefers-reduced-motion: reduce)');
  const speak = speakers(scene, schedule, reduce);
  let pointerSway = 0;
  addEventListener('pointermove', (e) => {
    pointerSway = (e.clientX / innerWidth - 0.5) * 0.54;
  });
  const ui = spatialHUD(hud, schedule);
  const mounts = rig(scene, hud, ui, schedule, software);
  const travel = voyage(hud, ui, schedule);
  hud.crossingPosition = () => travel.course && travel.course.origin + travel.course.distance;
  const wrecks = carcasses(scene, hud, travel);
  const scenery = landmarks(scene);
  ui.connect(travel);
  const pilot = flight(canvas, ui, schedule, mounts, travel);
  let view = hud.current,
    last = 0,
    elapsed = 0,
    frame = 0,
    hit = 0;
  let distance = position(view),
    level = Math.floor(view.step / 2);
  let open = Number(view.intro === 'parts'),
    free = Number(view.ending === 'escape');
  let magnify = 1,
    lift = 0;
  function schedule() {
    if (!frame && !document.hidden && !context.isContextLost()) frame = requestAnimationFrame(draw);
  }
  function resize() {
    const ratio = Math.min(
      devicePixelRatio,
      1.75,
      Math.sqrt((software ? 640000 : 2400000) / innerWidth / innerHeight)
    );
    renderer.setPixelRatio(ratio);
    renderer.setSize(innerWidth, innerHeight, false);
    renderer.getDrawingBufferSize(size);
    mirror.setSize(Math.round(size.x * 0.55), Math.round(size.y * 0.55));
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
    schedule();
  }
  addEventListener('resize', resize);
  let guidedTrip, departed;
  function setPassage(next) {
    guidedTrip = next;
    departed = performance.now();
    document.body.classList.toggle('practice-travel', Boolean(guidedTrip));
  }
  canvas.addEventListener('webglcontextlost', () => setPassage(null));
  addEventListener('journey', () => {
    const next = hud.current;
    setPassage(reduce.matches || context.isContextLost() ? null : practicePassage(view, next, distance));
    if (next.replaying !== view.replaying || next.step < view.step || next.run !== view.run) distance = position(next);
    if (view.turn !== next.turn || view.score !== next.score || next.ending !== view.ending) hit = 1;
    view = next;

    schedule();
  });
  canvas.addEventListener('webglcontextrestored', () => {
    document.body.classList.remove('offline');
    resize();
  });
  reduce.addEventListener('change', schedule);
  document.addEventListener('visibilitychange', () => {
    last = 0;
    schedule();
  });
  function draw(stamp) {
    frame = 0;
    // A software rasterizer can tie up the browser rendering idle frames.
    // There, draw one frame on each change or explicit camera movement.
    const still = reduce.matches || software;
    if (!still && last && stamp - last < 20) {
      schedule();
      return;
    }
    const motionDt = Math.min(0.1, (stamp - (last || stamp)) / 1000);
    const dt = still ? 0 : motionDt;
    elapsed += dt;
    last = stamp;
    const ease = (a, b, k = 3) => (still || !dt || Math.abs(a - b) < 0.001 ? b : T.MathUtils.damp(a, b, k, dt));
    const wake = view.intro === 'wake',
      inspect = view.intro === 'parts';
    const mobile = innerWidth < 940,
      exit = view.ending === 'escape';
    const fallen = view.ending && !exit;
    open = ease(open, Number(inspect));
    if (guidedTrip && (reduce.matches || guidedTrip.advance(stamp - departed))) {
      distance = position(view);
      setPassage(null);
      if (document.activeElement === document.body)
        document.querySelector('.lesson button, .service button:enabled, .beacon button, .rig .handle:enabled')?.focus({preventScroll:true});
    }
    const drive = pilot.tick(dt, motionDt);
    const course = guidedTrip || travel.course;
    distance = course ? course.origin + course.distance : ease(distance, position(view), 2.25);
    level = ease(level, Math.floor(view.step / 2));
    free = ease(free, Number(exit), 1.45);
    hit = still ? 0 : ease(hit, 0, 4);

    const traveling = !wake && !inspect && !exit;
    const bottom = mobile && traveling;
    const docked = !course && !wake && !inspect && view.phase === 'stop' && view.stop && !view.ending;
    const scale = course || docked
      ? mobile ? 0.27 : 0.36
      : wake ? 0.95 : inspect ? 0.65 : bottom ? 0.37 : exit ? 0.52 : 0.61;
    const widthLimit = camera.aspect * (wake || inspect ? 1.65 : mobile ? 1.1 : 0.49);
    magnify = ease(magnify, Math.min(scale, widthLimit));
    const center = wake ? 0.91 : inspect ? 1.72 : exit ? 1.04 : 0.34;
    // A phone has its own viewport between the status line and the controls.
    const mobileY = bottom ? (fallen ? -0.72 : -0.15) : null;
    lift = ease(
      lift,
      docked ? (mobile ? -0.86 : -1.08) : course ? -0.92 : (mobileY ?? (fallen ? -1.6 : center))
    );
    const sway = still ? 0 : pointerSway;
    camera.position.set(
      sway + drive.x * 0.42,
      2.2 + Math.sin(elapsed * 0.3) * 0.04,
      -distance - drive.forward * (docked ? 0.82 : 2.6)
    );
    const z = camera.position.z - 8;
    camera.rotation.y = Math.atan2(camera.position.x, 8) - camera.position.x * 0.065;
    below.copy(camera);
    below.position.y *= -1;
    mounts.fractures.update(performance.now(), still);
    const axis = body(elapsed, view, open, hit, free, ui.selection?.element.dataset.part, mounts.fractures);
    // Keep the test ring at the destination as the camera approaches it.
    const remaining = guidedTrip && !guidedTrip.inbound ? guidedTrip.span - guidedTrip.distance : 0;
    const gate = test(view, z - remaining, elapsed, hit, mobileY);
    camera.updateMatrixWorld();
    const building = quay(view, camera, course, ui.controls, elapsed, mounts.repair(dt));
    axis.rotation.y = drive.x * 0.29;
    axis.rotation.z = drive.bank;
    axis.position.set(
      drive.x * Math.min(1.62, camera.aspect * 1.86),
      camera.position.y + lift + drive.forward * 0.34,
      z + (docked ? 0.95 : 0) - drive.forward * 0.48
    );
    axis.scale.setScalar(magnify);
    mounts.update(elapsed, camera, dt, axis, building, gate, still);
    const speaker = speak(axis, camera, elapsed, course, mobile, docked, stamp);
    scenery(course, elapsed);
    wrecks(camera, elapsed);
    uniforms.tm.value = elapsed;
    uniforms.pulse.value = hit;
    if (exit) atmosphere(2, 3, free);
    else atmosphere(Math.floor(level), Math.ceil(level), level % 1);
    cave.update(camera, elapsed, Math.round(level), free);
    cave.pool.visible = false;
    renderer.setRenderTarget(mirror);
    renderer.render(scene, below);
    cave.pool.visible = true;
    renderer.setRenderTarget(null);
    // During the opening the vessel itself is the foreground subject.
    if (speaker) speaker.visible = false;
    axis.visible = !wake && speaker !== axis;
    renderer.render(scene, camera);
    axis.visible = true;
    if (speaker) {
      speaker.visible = true;
      mounts.portrait(renderer, speaker, speaker === axis);
    } else if (!guidedTrip) mounts.draw(renderer, wake ? axis : null, camera, building);
    if (!still || guidedTrip) schedule();
  }
  ui.attach(mounts);
  travel.bind();
  resize();
}
