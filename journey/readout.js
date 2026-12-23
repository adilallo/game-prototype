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
      <div class="options"></div></div>`;
  const info = menu.querySelector('.run-info');
  const options = menu.querySelector('.options');
  const move = (parent, selector) => parent.append(...top.querySelectorAll(selector));
  move(menu.querySelector('.identity'), '#route,.sub');
  move(options, ':scope > a,[data-ui="new"],[data-ui="dev"],[data-ui="settings"]');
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
  const guide = testGuide(view.test, tests, view.parts, window.PLEB_ICON, view.turns);
  const rule = document.createElement('p');
  rule.className = 'test-rule';
  rule.textContent = guide?.description || tests[view.test].cue;
  info.querySelector('.options').before(rule);
  if (!cue || !guide) return;
  // The stage is rebuilt on each move. Animate the example only on arrival.
  cue.classList.toggle('in-test', view.phase === 'act');
  cue.innerHTML = `<span class="meter-label"></span><div aria-hidden="true" class="test-guide guide-${view.test}">${guide.diagram}</div>`;
  cue.firstChild.textContent = rule.textContent;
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
    credit.tabIndex = 0;
    credit.setAttribute('role','button');
    credit.dataset.reading = 'Credit ' + credit.querySelector('.v').textContent + ' · Spend on actions and services.';
    credit.setAttribute('aria-label', credit.dataset.reading);
    credit.insertAdjacentHTML('afterbegin', '<span class="symbol" aria-hidden="true">'+window.PLEB_CLARITY.mark('credit')+'</span>');
    credit.onkeydown = e => {
      if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); credit.click(); }
    };
  }
  const heading = stage.querySelector('.test-head');
  const meter = stage.querySelector('.gauge') || status?.querySelector('.gauge');
  if (meter) top.after(meter);
  if (heading) {
    if (view.phase === 'setup') heading.querySelector('.eyebrow')?.remove();
    const result = stage.querySelector('.result');
    const turn = stage.querySelector('.turnbox');
    if (result) heading.querySelector('.eyebrow').remove();
    if (turn) {
      meter.after(turn);
      // Keep one set of dice, including the busy state used by the rig.
      const control = app.querySelector('.pickbar') || app.querySelector('.beacon');
      if (control) turn.append(control);
    }
    info.querySelector('.options').before(heading);
    if (result || turn) heading.after(stage.querySelector('.turns'));
    if (result) heading.after(result);
    if (view.test && !result) explainTest(stage, info, view);
    const cue = stage.querySelector(':scope > .cue');
    if (turn && cue) info.querySelector('.options').before(cue);
  }
  if (view.phase === 'stop') {
    stage.querySelector(':scope > .eyebrow')?.remove();
    // A failed search has no location. Keep its outcome in the scene.
    const place = stage.querySelector(':scope > h2');
    if (view.stop && place) info.querySelector('.options').before(place);
  }
  const step = document.createElement('span');
  step.textContent = 'Step ' + (view.step + 1);
  info.querySelector('.identity').append(step);
}
