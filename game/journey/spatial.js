import {readout} from './readout.js';
import {service} from './services.js';
// Bridge between the shared, action-owning interface and the two 3D spaces.
// Keep the actual buttons, value counters and roll destinations alive. There is
// no second action table and no hidden draw is needed to construct a model.
const app = document.querySelector('#app');
const make = (tag, cls, text) => {
  const node = document.createElement(tag);
  node.className = cls;
  if (text !== undefined) node.textContent = text;
  return node;
};
const dialog = () => document.querySelector('dialog[open]');
function introObject(p) {
  const d = window.PLEB_DATA.PARTS[p.id];
  const node = make('div', 'card part ' + d.role);
  node.dataset.model = p.id;
  const nums = make('div', 'nums');
  nums.append(make('b', 'val', p.value));
  node.append(make('div', 'name', d.name), nums, make('div', 'card-top', d.role), make('div', 'text', d.text));
  return node;
}

export function spatialHUD(hud, redraw) {
  let slots = [],
    selection = null,
    voyage,
    terminal,
    glance,
    gate,
    instance;
  const menu = () => app.querySelector('.run-menu[open]');
  const active = () =>
    !menu() &&
    !hud.look &&
    !dialog() &&
    !app.querySelector('.reading') &&
    document.body.classList.contains('piloting');
  function hint(slot) {
    if (glance === slot) return;
    glance = slot;
    redraw();
  }
  function actionsFor(slot) {
    if (!slot) return [];
    return [...slot.info.querySelectorAll('button[data-key]:enabled')].filter(
      (button) => !voyage?.course || !button.matches('[data-key^="heal:"],[data-key^="change:"]')
    );
  }
  function previewAction() {
    if (!selection) return null;
    if (selection.element.hasAttribute('data-pick')) return selection.hit;
    const actions = actionsFor(selection);
    if (actions.length === 1) return actions[0];
    const uses = actions.filter((a) => a.matches('[data-key^="work:"],[data-key^="act:"]'));
    return uses.length === 1 ? uses[0] : null;
  }
  hud.selectedAction = previewAction;
  function choose(slot) {
    hint(null);
    if (selection === slot && slot) return;
    if (selection) {
      selection.info.hidden = true;
      selection.element.classList.remove('lit');
      selection.hit.setAttribute('aria-expanded', 'false');
    }
    selection = slot;

    if (slot) {
      voyage?.pause();
      slot.info.hidden = false;
      slot.element.classList.add('lit');
      slot.hit.setAttribute('aria-expanded', 'true');
      slot.info.scrollTop = 0;
    }
    if (gate) gate.classList.toggle('ready', !slot && active());
    hud.preview?.(previewAction() || app);
    redraw();
  }
  function activate() {
    if (terminal?.armed) {
      if (glance) terminal.apply(glance);
      return;
    }
    if (!selection && voyage?.course) return voyage.confirm();
    if (!selection && glance) return choose(glance);
    if (!selection) return gate?.getClientRects().length && gate.click();
    if (selection.element.hasAttribute('data-pick')) return selection.hit.click();
    const choices = actionsFor(selection);
    if (choices.length === 1) choices[0].click();
    else choices[0]?.focus();
  }
  function mount(element, place, index, count, parent) {
    const id = element.dataset.model || element.dataset.card;
    const info = make('aside', 'insight');
    info.hidden = true;
    info.id = 'inspect-' + slots.length;
    const name = element.querySelector('.name');
    const title = name.textContent;
    const hit = make('button', 'handle');
    hit.type = 'button';
    hit.setAttribute('aria-label', (element.hasAttribute('data-pick') ? 'Choose ' : 'Inspect ') + title);
    hit.setAttribute('aria-controls', info.id);
    hit.setAttribute('aria-expanded', 'false');
    const close = make('button', 'dismiss', '×');
    close.setAttribute('aria-label', 'Close details');
    close.onclick = () => choose(null);
    info.append(close, make('h2', '', title));
    const top = element.querySelector('.card-top');
    const condition = element.querySelector('.hearts')?.getAttribute('aria-label');
    const value = element.querySelector('.val')?.textContent;
    const note = element.querySelector('.val-note')?.textContent;
    const details = make('details', 'part-notes');
    details.append(make('summary', '', 'Details'));
    if (top) details.append(top);
    if (value)
      details.append(make('div', 'vitals', ['Value ' + value, note, condition].filter(Boolean).join('   ·   ')));
    for (const e of element.querySelectorAll('.text,.change,.flags,.card-actions')) info.append(e);
    // The matching diamond is already on the part and in the turn readout.
    for (const flag of info.querySelectorAll('.flag.dark')) {
      if (flag.textContent === 'Check lands here') details.append(flag);
    }
    if (details.children.length > 1) info.append(details);
    const slot = {id, element, hit, info, place, index, count};
    if (place === 'offer') {
      slot.socket = Number(element.dataset.socket ?? index);
      slot.capacity = window.PLEB_DATA.STOPS[hud.current.stop]?.offers ?? count;
    }
    slots.push(slot);
    element.classList.add('instrument');
    element.dataset.place = place;
    element.style.setProperty('--bend', Math.abs(index - (count - 1) / 2) ** 2);
    const pedestal = make('span', 'socket');
    const fallback = make('span', 'flat-object');
    fallback.innerHTML = window.PLEB_ICON(window.PLEB_DATA.DOSES[id] ? 'stop:dispensary' : id);
    pedestal.append(fallback);
    hit.disabled = element.classList.contains('gone');
    if (place === 'active') hit.setAttribute('aria-keyshortcuts', String(index + 1));
    hit.append(pedestal, name);
    const nums = element.querySelector('.nums');
    if (nums) hit.append(nums);
    element.append(hit);
    if (place === 'offer' && element.classList.contains('gone')) hit.prepend(make('span', 'origin', 'Taken'));
    if (element.querySelector('.checktoken')) element.classList.add('targeted');
    hit.addEventListener('focus', () => {
      if (hit.matches(':focus-visible')) hint(slot);
    });
    hit.addEventListener('blur', () => hint(null));
    hit.addEventListener('click', () => {
      if (element.hasAttribute('data-pick') || terminal?.apply(slot)) return;
      if (selection === slot) choose(null);
      else choose(slot);
    });
    parent.append(element);
    app.append(info);
  }
  const observeOverflow = new ResizeObserver(() => {
    const scene = app.querySelector('.road .scene');
    if (!scene || scene.closest('.reading')) return;
    scene.parentElement.querySelector('.unfold').hidden = scene.scrollHeight <= scene.clientHeight + 1;
  });
  function build() {
    observeOverflow.disconnect();
    slots = [];
    terminal = null;
    selection = null;
    glance = null;
    gate = null;
    const s = hud.current;
    const road = app.querySelector('.road'),
      intro = app.querySelector('.inspecting .anatomy');
    const pilot = !!road && !s.ending && s.phase !== 'turning';
    document.body.classList.toggle('piloting', pilot);
    document.body.classList.toggle('spatial', !!road || !!intro);
    const signing = app.querySelector('.solo main:has(.stage.sign)');
    if (signing) document.body.classList.add('spatial');
    if (!road && !intro && !signing) {
      instance?.rebuild([]);
      return;
    }
    const rig = make(road ? 'main' : 'div', 'rig');
    if (s.stop) rig.dataset.stop = s.stop;
    app.append(rig);
    const source = signing || road?.querySelector('main');
    if (source) {
      const picking = source.querySelector('.pickbar');
      if (picking) app.append(picking);
      const notes = source.querySelectorAll('.boons,.under>.rule');
      if (notes.length) {
        const extra = make('details', 'traits');
        extra.append(make('summary', '', 'Body notes'), ...notes);
        (road?.querySelector('.stage') || source).append(extra);
      }
    }
    const row = (place, elements) => {
      if (!elements.length) return;
      const group = make('div', 'rack ' + place);
      group.style.setProperty('--slots', elements.length);
      if (place === 'reserve' || place === 'hand')
        group.append(make('span', 'rack-title', place === 'reserve' ? 'Carried' : 'Doses'));
      rig.append(group);
      elements.forEach((node, i) => mount(node, place, i, elements.length, group));
    };
    row(
      'active',
      intro ? s.parts.map(introObject) : [...source.querySelectorAll('.zone:not(.under) [data-part]')]
    );
    if (intro) intro.remove();
    if (source) {
      row('reserve', [...source.querySelectorAll('.under [data-part]')]);
      row('hand', [...source.querySelectorAll('.hand .dose')]);
      if (signing) {
        readout(app, s);
        source.querySelectorAll('.zone').forEach((node) => node.remove());
        choose(null);
        instance?.rebuild(slots);
        return;
      }
      source.remove();
      const offered = road.querySelector('.stage>.row:has(.card)');
      if (offered) {
        row('offer', [...offered.querySelectorAll('.card')]);
        offered.remove();
      }
      if (s.stop && instance && !s.ending) {
        terminal = service(s.stop, road, slots, redraw);
      }
      gate = road.querySelector(
        '.stage .flow button:is([data-key=walk],[data-key=leave],[data-key=begin],[data-key=continue],[data-key=hold],[data-key=end])'
      );
      if (gate) {
        const beacon = make('div', 'beacon');
        gate.classList.add('ready');
        beacon.append(gate);
        app.append(beacon);
      }
      const scene = road.querySelector('.scene');
      const expand = make('button', 'unfold', 'More');
      expand.type = 'button';
      expand.setAttribute('aria-expanded', 'false');
      expand.onclick = () => {
        const open = road.classList.toggle('reading');
        expand.textContent = open ? 'Close' : 'More';
        expand.setAttribute('aria-expanded', String(open));
        if (!open) scene.scrollTop = 0;
      };
      road.append(expand);
      observeOverflow.observe(scene);
      observeOverflow.observe(road.querySelector('.stage'));
      const trials = app.querySelector('.trials');
      if (trials) {
        const menu = make('details', 'practice-menu');
        trials.before(menu);
        menu.append(make('summary', '', 'Switch practice'), trials);
      }
      readout(app, s);
    }
    choose(null);
    instance?.rebuild(slots);
    return slots;
  }
  // Moving from an action to the canvas doesn't fire mouseover on the app.
  // Restore the selected part's preview when comparison with Hold ends.
  function restorePreview(e) {
    if (e.target.closest('[data-key]') && !e.relatedTarget?.closest?.('[data-key]'))
      hud.preview?.(previewAction() || app);
  }
  app.addEventListener('pointerout', restorePreview);
  app.addEventListener('focusout', restorePreview);
  document.addEventListener('pointerdown', (e) => {
    const open = menu();
    if (open && !open.contains(e.target)) open.open = false;
  });
  app.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches('.run-menu[open]')) voyage?.pause();
    },
    true
  );
  app.addEventListener('pointerdown', (e) => {
    if (terminal?.armed && !e.target.closest('.service,.instrument')) terminal.cancel();
    if (selection && !e.target.closest('.instrument,.insight') && !dialog()) choose(null);
  });
  window.addEventListener('keydown', (e) => {
    if (
      hud.look ||
      dialog() ||
      e.repeat ||
      e.ctrlKey ||
      e.altKey ||
      e.metaKey ||
      e.target.closest('select,input,textarea')
    )
      return;
    if (e.defaultPrevented) return;
    const open = menu();
    if (open) {
      if (e.key === 'Escape') {
        open.open = false;
        open.querySelector('summary').focus();
      }
      return;
    }
    if (e.key === 'Escape') {
      if (terminal?.armed) terminal.cancel();
      else if (selection) choose(null);
      else if (app.querySelector('.reading')) app.querySelector('.reading .unfold').click();
      else app.querySelector('.pickbar [data-ui=cancel]')?.click();
    }
    if (/^[1-5]$/.test(e.key)) {
      const slot = slots.filter((item) => item.place === 'active')[Number(e.key) - 1];
      if (slot && !terminal?.apply(slot)) choose(slot);
    }
    if (e.key.toLowerCase() === 'e' && active()) {
      e.preventDefault();
      activate();
    }
  });
  function steer(x, forward) {
    if (!active()) return;
    const offers = slots.filter((o) => o.place === 'offer' && !o.element.classList.contains('gone'));
    const choices = offers.length ? offers : slots.filter((o) => o.place === 'active');
    let next = null;
    if (forward < 0.64 && choices.length) {
      if (offers.length) {
        const count = offers[0].count;
        const lane = Math.round((x + 1) * 0.5 * (count - 1));
        if (count !== 2 || Math.abs(x) >= 0.2) next = offers.find((o) => o.index === lane) || null;
      } else next = choices[Math.round((x + 1) * 0.5 * (choices.length - 1))];
    }
    if (selection) choose(null);
    hint(next);
  }
  window.addEventListener('journey', build);
  function point(index, commit) {
    const slot = slots.find((o) => o.place === 'active' && o.index === index);
    if (commit) slot?.hit.click();
    else hint(slot);
  }
  return {
    active,
    connect(travel) {
      voyage = travel;
    },
    release() {
      terminal?.cancel();
      choose(null);
    },
    get glance() {
      return glance;
    },
    get controls() {
      return terminal?.controls;
    },
    steer,
    point,
    attach(renderer) {
      instance = renderer;
      build();
    },
    get selection() {
      return selection;
    }
  };
}
