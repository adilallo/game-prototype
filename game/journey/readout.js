// The fixed meter and the part inspector share the original gauge nodes.
// Keep optional reading off the water, with all of the game's buttons intact.
const icon = (path) => `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${path}"/></svg>`;
const menuIcon = icon('M3 6h18M3 12h13M3 18h18');
const mapIcon = icon('M3 5l6-2 6 2 6-2v16l-6 2-6-2-6 2zM9 3v16m6-14v16');
const messageIcon = icon('M5 4h14q2 0 2 2v10q0 2-2 2h-9l-5 3v-3q-2 0-2-2V6q0-2 2-2ZM7 11h2l2-3 2 6 2-3h2');
function menuFor(top) {
  const menu = document.createElement('details');
  menu.className = 'run-menu';
  menu.innerHTML = `<summary aria-label="Run and controls" title="Run and controls">${menuIcon}</summary>
    <div class="run-info"><div class="identity"></div>
      <details class="bindings"><summary>Controls</summary>
        <p>Drag or use WASD to steer. Space starts or pauses cruise.</p>
        <p>Select a part or press 1–5. E confirms a single action. Escape closes details.</p>
        <p>H toggles the HUD.</p>
      </details>
      <div class="options"></div></div>`;
  const info = menu.querySelector('.run-info');
  const options = menu.querySelector('.options');
  const move = (parent, selector) => parent.append(...top.querySelectorAll(selector));
  move(menu.querySelector('.identity'), '#route,.sub');
  move(options, ':scope > a,[data-ui="new"],[data-ui="dev"]');
  for (const button of top.querySelectorAll('[data-ui="panel"],[data-ui="chat"]')) {
    if (!button.title) button.title = button.textContent.trim();
    if (!button.hasAttribute('aria-label')) button.setAttribute('aria-label', button.title);
    const badge = button.querySelector('.dot,.badge');
    button.innerHTML = button.dataset.ui === 'chat' ? messageIcon : mapIcon;
    if (badge) button.append(badge);
  }
  top.prepend(menu);
  return {info, options};
}

export function readout(app, view) {
  const top = app.querySelector('.top');
  if (!top) return;
  const {info, options} = menuFor(top);
  // Body capacity, turn history, the log and the next test are always
  // available in the menu, even when a long scene needs scrolling.
  const status = app.querySelector('.status');
  for (const stat of status?.querySelectorAll(':scope > .stat:not(.credit):has(.n)') || []) options.before(stat);
  for (const node of app.querySelectorAll('.outlook,.practice-menu,.traits,.logfold')) options.before(node);
  const stage = app.querySelector('.road .stage');
  if (!stage) return;
  const heading = stage.querySelector('.test-head');
  if (heading) {
    const meter = heading.querySelector('.gauge');
    const values = meter.querySelector('.g-nums');
    const target = meter.querySelector('.g-mark b');
    const label = document.createElement('span');
    label.textContent = 'Value';
    const goal = document.createElement('span');
    goal.className = 'goal';
    goal.append('Target ', target);
    values.prepend(label);
    values.append(goal);
    values.setAttribute('aria-live', 'polite');
    values.setAttribute('aria-atomic', 'true');
    (status || top).after(meter);
    const turn = stage.querySelector('.turnbox .eyebrow');
    if (turn) {
      heading.querySelector('.eyebrow').replaceWith(turn);
      // Only shorten stock labels. Preserve hidden, diverted and special checks.
      for (const aim of stage.querySelectorAll('.checks .aim')) {
        if (aim.lastChild?.nodeType === Node.TEXT_NODE)
          aim.lastChild.textContent = aim.lastChild.textContent.replace(/^Check aimed at /, '→ ');
      }
      const prices = stage.querySelector('.prices');
      if (prices.lastChild?.nodeType === Node.TEXT_NODE)
        prices.lastChild.textContent = prices.lastChild.textContent.replace(/^Market roll$/, 'Market');
      info.querySelector('.bindings').before(stage.querySelector('.turns'));
    }
  }
  if (view.phase === 'stop') stage.querySelector(':scope > .eyebrow')?.remove();
  const step = document.createElement('span');
  step.textContent = 'Step ' + (view.step + 1);
  info.querySelector('.identity').append(step);
}
