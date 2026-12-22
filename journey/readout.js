import {testGuide} from './test-guides.js';

// The fixed meter and the part inspector share the original gauge nodes.
// Keep optional reading off the water, with all of the game's buttons intact.
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const menuIcon = icon('M3 6h18M3 12h13M3 18h18');
// A small bound book with separate covers, page block, spine and inset.
const book = `<span class="book-model" aria-hidden="true">
  <i class="back-cover"></i><i class="paper-edge"></i><i class="paper-foot"></i>
  <i class="binding"></i><i class="book-cover">
    <svg viewBox="0 0 36 44">
      <path d="M18 4V40M4 22H32M5 22Q18 3 31 22Q18 41 5 22Z"/>
      <circle cx="18" cy="22" r="7"/><path fill="currentColor" d="M18 12Q19 21 26 22Q19 23 18 32Q17 23 10 22Q17 21 18 12"/>
    </svg>
  </i></span><span class="book-label">What you know</span>`;
function menuFor(top) {
  const menu = document.createElement('details');
  menu.className = 'run-menu';
  menu.innerHTML = `<summary aria-label="Run and controls" title="Run and controls">${menuIcon}</summary>
    <div class="run-info"><div class="identity"></div>
      <details class="bindings"><summary>Controls</summary>
        <p>Drag or use WASD to steer. Space starts or pauses cruise.</p>
        <p>Select a part or press 1–5. E confirms a single action. Escape closes details.</p>
      </details>
      <div class="options">
        <button class="btn quiet" data-ui="replay-guide">Replay practice</button>
        ${top.querySelector('[data-ui="panel"]') ? '<details class="bindings"><summary>Saved progress</summary><button class="btn quiet" data-ui="forget">Forget everything</button></details>' : ''}
      </div></div>`;
  const info = menu.querySelector('.run-info');
  const options = menu.querySelector('.options');
  const move = (parent, selector) => parent.append(...top.querySelectorAll(selector));
  move(menu.querySelector('.identity'), '#route,.sub');
  move(options, ':scope > a,[data-ui="new"],[data-ui="dev"],[data-ui="toggle-hints"],[data-ui="full-opening"]');
  for (const button of top.querySelectorAll('[data-ui="panel"]')) {
    if (!button.title) button.title = button.textContent.trim();
    if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', button.title);
    const badge = button.querySelector('.dot,.badge');
    if (badge?.classList.contains('pin-alert')) {
      button.dataset.baseTitle = button.title;
      button.title += ' · ' + badge.getAttribute('aria-label');
      button.setAttribute('aria-label',button.title);
    }
    button.className = 'book-control';
    button.setAttribute('aria-haspopup','dialog');
    button.innerHTML = book;
    top.after(button);
    if (badge) button.append(badge);
  }
  top.prepend(menu);
  return {info, options};
}

function explainTest(stage, info, view) {
  const tests = window.PLEB_DATA.TESTS;
  const cue = stage.querySelector(':scope > .cue');
  const guide = testGuide(view.test, tests, view.parts, window.PLEB_ICON);
  const rule = document.createElement('p');
  rule.className = 'test-rule';
  rule.textContent = guide?.description || tests[view.test].cue;
  info.querySelector('.bindings').before(rule);
  if (!cue || !guide) return;
  // The stage is rebuilt on each move. Animate the example only on arrival.
  cue.classList.toggle('in-test', view.phase === 'act');
  cue.innerHTML = `<span class="meter-label"></span><div aria-hidden="true" class="test-guide guide-${view.test}">${guide.diagram}</div>`;
  cue.firstChild.textContent = rule.textContent;
}

let previousBar;
export function readout(app, view) {
  const top = app.querySelector('.top');
  if (!top) return;
  const {info, options} = menuFor(top);
  // Body capacity, turn history, the log and the next test are always
  // available in the menu, even when a long scene needs scrolling.
  const status = app.querySelector('.status');
  for (const stat of status?.querySelectorAll(':scope > .stat:not(.credit):has(.n)') || []) options.before(stat);
  for (const node of app.querySelectorAll('.outlook,.practice-menu,.traits,.logfold')) options.before(node);
  const boon = app.querySelector('.practice-boon');
  if (boon) {
    const settings = document.createElement('details');
    settings.innerHTML = '<summary>Practice boon</summary>';
    settings.append(boon);
    options.before(settings);
  }
  const stage = app.querySelector('.road .stage');
  if (!stage) return;
  const credit = status?.querySelector('.credit');
  if (credit) {
    credit.title = 'Credit';
    credit.insertAdjacentHTML('afterbegin', '<span class="symbol" aria-hidden="true"></span>');
  }
  const heading = stage.querySelector('.test-head');
  const meter = stage.querySelector('.gauge') || status?.querySelector('.gauge');
  if (meter) {
    const values = meter.querySelector('.g-nums');
    const target = meter.querySelector('.g-mark b');
    const label = document.createElement('span');
    label.className = 'meter-label';
    label.textContent = 'Value';
    const goal = document.createElement('span');
    goal.className = 'goal';
    goal.innerHTML = '<span class="meter-label">Target</span>';
    goal.append(target);
    values.prepend(label);
    const gap = Number(meter.dataset.q) - Number(meter.dataset.target);
    const distance = document.createElement('span');
    distance.className = 'distance';
    distance.textContent = gap === 0 ? 'At target' : Math.abs(gap) + (gap < 0 ? ' short' : ' above');
    values.append(distance,goal);
    values.setAttribute('aria-live', 'polite');
    values.setAttribute('aria-atomic', 'true');
    meter.insertAdjacentHTML('afterbegin', '<span class="symbol" aria-hidden="true"></span>');
    meter.style.setProperty('--threshold', meter.querySelector('.g-mark').style.left);
    meter.style.setProperty('--unit', 100 / Number(meter.dataset.max) + '%');
    meter.classList.toggle('passed', view.pass === true);
    top.after(meter);
    const fill = meter.querySelector('.g-fill');
    if (
      previousBar?.run === view.run &&
      previousBar.replaying === view.replaying &&
      previousBar.step === view.step &&
      previousBar.width !== fill.style.width &&
      !matchMedia('(prefers-reduced-motion:reduce)').matches
    ) {
      fill.animate([{width: previousBar.width}, {width: fill.style.width}], {duration: 390, easing: 'ease-out'});
    }
    previousBar = {run: view.run, step: view.step, replaying: view.replaying, width: fill.style.width};
  }
  if (heading) {
    if (view.phase === 'setup') heading.querySelector('.eyebrow')?.remove();
    const result = stage.querySelector('.result');
    const turn = stage.querySelector('.turnbox');
    // Preserve the full receipt, including any Lender cut, behind the
    // menu. Show only the amount actually paid beside the coin.
    if (result) {
      heading.querySelector('.eyebrow').remove();
      if (credit && result.dataset.payout) {
        const amount = document.createElement('span');
        amount.className = 'earned';
        amount.textContent = '+' + result.dataset.payout;
        credit.append(amount);
      }
    }
    if (turn) {
      meter.after(turn);
      // Keep one set of dice, including the busy state used by the rig.
      const control = app.querySelector('.pickbar') || app.querySelector('.beacon');
      if (control) turn.append(control);
    }
    info.querySelector('.bindings').before(heading);
    if (result || turn) heading.after(stage.querySelector('.turns'));
    if (result) heading.after(result);
    if (view.test && !result) explainTest(stage, info, view);
    const cue = stage.querySelector(':scope > .cue');
    if (turn && cue) info.querySelector('.bindings').before(cue);
  }
  if (view.phase === 'stop') {
    stage.querySelector(':scope > .eyebrow')?.remove();
    // A failed search has no location. Keep its outcome in the scene.
    const place = stage.querySelector(':scope > h2');
    if (view.stop && place) info.querySelector('.bindings').before(place);
  }
  const step = document.createElement('span');
  step.textContent = 'Step ' + (view.step + 1);
  info.querySelector('.identity').append(step);
}
