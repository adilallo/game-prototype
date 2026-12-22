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
    !document.body.classList.contains('opening-travel') &&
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
  function previewAction(slot = selection) {
    if (!slot) return null;
    if (slot.element.hasAttribute('data-pick')) return slot.hit;
    const actions = actionsFor(slot);
    if (actions.length === 1) return actions[0];
    const uses = actions.filter((a) => a.matches('[data-key^="work:"],[data-key^="act:"]'));
    return uses.length === 1 ? uses[0] : null;
  }
  hud.selectedAction = previewAction;
  hud.hoverAction = target => {
    const handle = target.closest?.('.handle');
    return handle && previewAction(slots.find(item => item.hit === handle));
  };
  // Measure the live handles again after rotation, font loading or a change
  // in the number of lines used by the public turn display.
  function anchor() {
    if (!selection || !selection.info.isConnected || hud.current.intro === 'parts') return;
    const {hit,info} = selection;
    const source = hit.getBoundingClientRect();
    const turn = app.querySelector(':scope > .turnbox');
    const narrow = innerWidth < 940;
    const landscape = narrow && innerHeight <= 510;
    const bounds = turn?.getBoundingClientRect();
    const meters = app.querySelector('.status .meters')?.getBoundingClientRect();
    const ceiling = (landscape ? 92 : Math.max(bounds?.bottom || app.querySelector(':scope > .gauge')?.getBoundingClientRect().bottom || 60,
      narrow && turn ? meters?.bottom || 0 : 0)) + 4;
    const width = Math.min(innerWidth - 16, narrow ? landscape ? innerWidth * .48 : 490 : 350);
    let x = (innerWidth - width) / 2;
    const rack = [...app.querySelectorAll('.rack.active .handle')];
    const tokens = turn ? Math.min(...rack.map(node => node.getBoundingClientRect().top)) - (narrow ? 35 : 52) : Infinity;
    let base = Math.min(source.top - 14,tokens);
    if (narrow && !landscape) {
      base = Math.min(...[...app.querySelectorAll('.rack:not(.offer) .handle')].map(h => h.getBoundingClientRect().top)) - (innerHeight > 660 ? 16 : 5);
      if (turn) base = Math.min(base,tokens);
      if (!turn && selection.place === 'offer') base = source.top - 6;
    } else if (landscape) {
      x = innerWidth - width - 6;
      base = innerHeight - 60;
    } else x = source.left + source.width / 2 - width / 2;
    info.style.width = width + 'px';
    if (!narrow && base - ceiling < info.scrollHeight && !turn) {
      const right = source.left + source.width / 2 < innerWidth / 2;
      x = right ? source.right + 8 : source.left - width - 8;
      base = Math.min(innerHeight - 8, source.bottom);
    }
    const room = Math.max(90,base - ceiling);
    info.style.maxHeight = room + 'px';
    info.style.left = Math.max(6,Math.min(innerWidth - width - 6,x)) + 'px';
    info.style.top = Math.max(ceiling,base - info.offsetHeight) + 'px';
  }
  const positions = new ResizeObserver(anchor);
  window.addEventListener('resize',anchor);
  // The inspector and the 3D pass share one focus, including when the
  // player closes Work to return to model selection.
  function spotlight() {
    const intro = hud.current.intro;
    if (intro === 'wake' || intro === 'parts') return intro;
  }
  function choose(slot) {
    if (slot?.hit.disabled) return;
    hint(null);
    if (selection === slot && slot) return;
    positions.disconnect();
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
      positions.observe(slot.hit);
      positions.observe(slot.info);
      const turn = app.querySelector(':scope > .turnbox');
      if (turn) positions.observe(turn);
      anchor();
    }
    for (const item of slots) {
      const on = spotlight() === 'parts' ? !selection || selection === item :
        hud.current.intro === 'lesson' && !item.hit.disabled;
      item.element.classList.toggle('spotlit', on);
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
    if (!selection && app.querySelector('.pickbar')) return;
    if (!selection && gate?.parentElement.childElementCount > 1) return gate.focus();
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
    close.onclick = () => { choose(null); hit.focus({preventScroll:true}); };
    info.append(close, make('h2', '', title));
    const top = element.querySelector('.card-top');
    const sign = top.querySelector('.sign-box');
    if (sign) {
      const family = window.PLEB_DATA.PARTS[id].family;
      const label = make('span', 'part-family', family);
      label.append(sign);
      top.append(label);
    }
    const cost = top.querySelector('.cost');
    // The action already quotes the price when the part is ready to use.
    if (cost && element.querySelector('.card-actions :is([data-key^="work:"], [data-key^="act:"], [data-key^="dose:"]) .cost'))
      cost.remove();
    info.append(top);
    const value = element.querySelector('.val');
    const condition = element.querySelector('.hearts');
    const note = element.querySelector('.val-note');
    if (value && condition) {
      const total = element.querySelector('.swap-total');
      if (total) hit.setAttribute('aria-label', 'Replace ' + title + ' ' + total.textContent);
      const description = ['Value ' + value.textContent, note?.textContent, condition.getAttribute('aria-label')];
      if (element.querySelector('.checktoken')) description.push('Check lands here');
      hit.setAttribute('aria-description', description.filter(Boolean).join(', '));
      // Keep the original counters on the models for previews and repairs.
      // The pocket hides them on small screens. Show the usable value here.
      if (hud.current.phase === 'act') {
        const stats = make('span','part-stats',description.slice(0,3).filter(Boolean).join(' · '));
        top.after(stats);
      } else if (place === 'reserve') {
        const stats = make('span', 'carried-stats');
        const amount = make('b', 'guide-coin', value.textContent);
        amount.setAttribute('aria-label', 'Value ' + value.textContent);
        stats.append(amount, condition.cloneNode(true));
        top.append(stats);
      } else if (note && !value.classList.contains('off')) {
        top.append(make('span', 'adjustment', 'Value ' + note.textContent.replace('from ', '') + ' → ' + value.textContent));
      }
    }
    for (const e of element.querySelectorAll('.text,.change,.flags,.card-actions')) info.append(e);
    if (app.querySelector('.pickbar')) {
      for (const action of info.querySelectorAll('button[data-key]')) action.disabled = true;
    }
    for (const flag of info.querySelectorAll('.flag.dark')) {
      if (flag.textContent === 'Check lands here') flag.remove();
    }
    // A separate button never participates in targeting or E-to-confirm.
    if (place !== 'offer' && app.querySelector('[data-ui="panel"]')) {
      const link = make('button', 'object-note', 'What you know ↗');
      link.dataset.ui = 'object-note';
      link.dataset.note = (place === 'hand' ? 'dose:' : 'part:') + id;
      link.setAttribute('aria-label', 'What you know about ' + title);
      link.setAttribute('aria-haspopup', 'dialog');
      info.append(link);
    }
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
    if (sign) {
      const badge = sign.cloneNode(true);
      badge.setAttribute('aria-hidden', 'true');
      pedestal.append(badge);
    }
    hit.disabled = element.classList.contains('gone') ||
      (hud.current.intro === 'lesson' && !info.querySelector('[data-key]'));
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
        group.append(make('span', 'rack-title', place === 'reserve' ? 'In reserve · adds no Value' : 'Doses'));
      rig.append(group);
      elements.forEach((node, i) => mount(node, place, i, elements.length, group));
    };
    row(
      'active',
      intro ? [...intro.querySelectorAll('[data-part]')] : [...source.querySelectorAll('.zone:not(.under) [data-part]')]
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
      if (s.stop && !s.ending && instance) {
        terminal = service(s.stop, road, slots, redraw);
      }
      gate = road.querySelector('.stage .flow [data-key=end]') || road.querySelector(
        '.stage .flow button:is([data-key=walk],[data-key=service],[data-key=leave],[data-key=begin],[data-key=continue],[data-key=hold],[data-key=end])'
      );
      if (gate) {
        const beacon = make('div', 'beacon');
        gate.classList.add('ready');
        beacon.append(gate);
        const hold = road.querySelector('.stage .flow [data-key=hold]');
        if (hold) beacon.append(hold);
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
      const cue = app.querySelector('.run-cue');
      if (cue) road.before(cue);
    }
    choose(null);
    instance?.rebuild(slots);
    return slots;
  }
  // Moving from an action to the canvas doesn't fire mouseover on the app.
  // Restore the selected part's preview when comparison with Hold ends.
  function restorePreview(e) {
    if (e.target.closest('[data-key],.handle') && !e.relatedTarget?.closest?.('[data-key],.handle'))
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
    if (dialog() || e.target.closest('.object-note')) return;
    if (terminal?.armed && !e.target.closest('.service,.instrument')) terminal.cancel();
    if (selection && !e.target.closest('.instrument,.insight,.bill,.run-menu') && !dialog()) choose(null);
  });
  window.addEventListener('keydown', (e) => {
    if (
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
      else if (selection) selection.info.querySelector('.dismiss').click();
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
  hud.selectionId = () => selection?.info.id;
  hud.restoreSelection = id => {
    const slot = slots.find(item => item.info.id === id);
    if (slot) {
      choose(slot);
      slot.hit.focus({preventScroll:true});
    }
  };
  window.addEventListener('journey', build);
  function point(index, commit) {
    const slot = slots.find((o) => o.place === 'active' && o.index === index);
    if (commit) slot?.hit.click();
    else hint(slot);
  }
  return {
    active,
    spotlight,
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
