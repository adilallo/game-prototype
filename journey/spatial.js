import {turnDisplay} from './turn-display.js';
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
    display,
    instance;
  const menu = () => app.querySelector('.run-menu[open]');
  const active = () =>
    !menu() &&
    !!hud.current &&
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
      (button) => !button.hidden && !button.closest('.choice[hidden]') &&
        (!voyage?.course || !button.matches('[data-key^="heal:"],[data-key^="change:"]'))
    );
  }
  function previewAction(slot = selection) {
    if (!slot) return null;
    if (slot.element.hasAttribute('data-pick')) return slot.hit;
    const actions = actionsFor(slot);
    if (actions.length === 1 || actions[0]?.closest('.routes')) return actions[0];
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
    const faces=[...app.querySelectorAll('.active .face:not([hidden])')];
    for (const node of faces) {
      node.style.removeProperty('translate');
      node.querySelector('.leader')?.remove();
    }
    const rects=faces.map(node=>node.getBoundingClientRect());
    if (!selection || !selection.info.isConnected || hud.current.intro === 'parts')
      return fitFaces(faces,rects);
    const {hit,info} = selection;
    const source = hit.getBoundingClientRect();
    const turn = app.querySelector(':scope > .turnbox');
    const narrow = innerWidth < 940;
    const landscape = narrow && innerHeight <= 510;
    const meters = app.querySelector('.status .meters')?.getBoundingClientRect();
    const ceiling = narrow ? Math.max(52,meters?.bottom||0)+4 : 60;
    const width = Math.min(innerWidth - 16, narrow ? landscape ? innerWidth * .48 : 380 : 330);
    let x = (innerWidth - width) / 2;
    const tokens = Math.min(...rects.map(rect=>rect.top-6));
    let base = Math.min(source.top - 12,tokens);
    if (narrow && !landscape) {
      base = Math.min(...[...app.querySelectorAll(turn ? '.rack.active .handle' : '.rack:not(.offer) .handle')].map(h => h.getBoundingClientRect().top)) - (innerHeight > 660 ? 16 : 5);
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
    const room = Math.max(78,base - ceiling);
    info.style.maxHeight = room + 'px';
    info.style.left = Math.max(6,Math.min(innerWidth - width - 6,x)) + 'px';
    info.style.top = Math.max(ceiling,base - info.offsetHeight) + 'px';
    fitFaces(faces,rects,info.getBoundingClientRect());
  }
  // Keep the same button (and mesh anchor) when a narrow edge or enlarged
  // inspector leaves no room at a socket. Only the displaced face gets a lead.
  function fitFaces(faces,rects,panel) {
    const overlaps=(a,b)=>a.left<b.right && a.right>b.left && a.top<b.bottom && a.bottom>b.top;
    const areas=rects.slice();
    rects.forEach((r,i)=>{
      if (r.left>=2 && r.right<=innerWidth-2 && (!panel || !overlaps(r,panel))) return;
      for (const row of [0,1,2]) for (const col of [0,-1,1,-2,2]) {
        const left=Math.max(2,Math.min(innerWidth-r.width-2,r.left+col*r.width));
        const top=r.top-row*r.height;
        const area={left,top,right:left+r.width,bottom:top+r.height};
        if (top<2 || panel && overlaps(area,panel) || areas.some((b,j)=>i!==j && overlaps(area,b))) continue;
        const dx=left-r.left, dy=top-r.top;
        const node=faces[i], lead=make('i','leader');
        node.style.translate=dx+'px '+dy+'px';
        lead.style.height=Math.hypot(dx,dy)+'px';
        lead.style.rotate=Math.atan2(dx,-dy)+'rad';
        node.append(lead);
        areas[i]=area;
        return;
      }
    });
  }
  const positions = new ResizeObserver(anchor);
  window.addEventListener('resize',()=>{anchor(); display?.fitLabels();});
  document.addEventListener('visibilitychange',()=>hud.idleTips?.());
  // The inspector and the 3D pass share one focus, including when the
  // player closes Produce to return to model selection.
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
      selection.info.classList.remove('exact');
      selection.info.querySelector('.part-reading').setAttribute('aria-expanded','false');
      selection.element.classList.remove('lit');
      selection.hit.setAttribute('aria-expanded', 'false');
    }
    selection = slot;

    if (slot) {
      closeReading(false);
      voyage?.pause();
      slot.info.hidden = false;
      slot.element.classList.add('lit');
      slot.hit.setAttribute('aria-expanded', 'true');
      slot.info.scrollTop = 0;
      display?.selected(slot);
      positions.observe(slot.hit);
      positions.observe(slot.info);
      const turn = app.querySelector(':scope > .turnbox');
      if (turn) positions.observe(turn);
      anchor();
    }
    for (const item of slots) {
      const on = hud.current.intro === 'lesson' && !item.hit.disabled;
      item.element.classList.toggle('spotlit', on);
    }
    if (!slot && display) display.selected(null);
    if (gate) gate.classList.toggle('ready', !slot && active());
    hud.preview?.(previewAction() || app);
    redraw();
  }
  function activate() {
    if (reader || selection?.info.classList.contains('exact')) return;
    if (terminal?.armed) {
      if (glance) terminal.apply(glance);
      return;
    }
    if (!selection && voyage?.course) return voyage.confirm();
    if (!selection && document.activeElement?.matches('.arrange')) return document.activeElement.click();
    if (!selection && glance) return choose(glance);
    if (!selection && document.activeElement?.closest('[data-reading],.stitch,.book-control,.presence,.run-menu,#console')) return;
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
    const heading=make('button','part-reading',title);
    heading.setAttribute('aria-label','Details for '+title);
    heading.setAttribute('aria-expanded','false');
    heading.onclick=()=>{
      const exact=info.classList.toggle('exact');
      heading.setAttribute('aria-expanded',String(exact));
      info.scrollTop=0;
      anchor();
    };
    info.append(close,heading);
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
    if (value && condition) {
      const total = element.querySelector('.swap-total');
      if (total) hit.setAttribute('aria-label', 'Replace ' + title + ' ' + total.textContent);
      const amount = place==='reserve' ? value.textContent : element.dataset.contribution ?? value.textContent;
      const text = (place==='reserve' ? 'In reserve · Potential ' : 'Value ') + amount + ' · ' + condition.getAttribute('aria-label');
      hit.setAttribute('aria-description',[text,element.querySelector('.boon-hint')?.textContent].filter(Boolean).join(' · '));
      info.append(make('div','part-stats',text));
    }
    for (const e of element.querySelectorAll('.text,.change,.flags,.trigger,.card-actions')) info.append(e);
    const action = info.querySelector('.card-actions');
    const exact = [...action.querySelectorAll('[data-key]')].filter(el=>!el.closest('.choice[hidden]')).map(el=>el.getAttribute('aria-label')).filter(Boolean);
    if (exact.length) info.append(make('div','part-breakdown',exact.join(' · ')));
    if (action.querySelector('[data-key]')) element.classList.add('available');
    if (action.querySelector('.na') || action.textContent.trim()) info.classList.add('offers-action');
    if (element.querySelector('.ends')) hit.setAttribute('aria-label',hit.getAttribute('aria-label')+'. Ends this run');
    const part = window.PLEB_DATA.PARTS[id];
    if (part) {
      info.classList.add('organ');
      heading.textContent='';
      name.hidden=true;
      // Before taking or arranging a part, show the same verb as in a test.
      if (!info.querySelector('.trigger,[data-key^="work:"],[data-key^="act:"],[data-key^="rest:"]'))
        heading.append(make('span','preview-role',window.PLEB_CLARITY.roleVerb(part.role)));
    }
    if (app.querySelector('.pickbar')) {
      for (const action of info.querySelectorAll('button[data-key]')) action.disabled = true;
    }
    for (const flag of info.querySelectorAll('.flag.dark')) {
      if (flag.textContent === 'Check lands here') flag.remove();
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
    if (sign?.dataset.sources && place!=='offer' && !app.querySelector('.pickbar')) {
      const badge=make('button','inspect-sign');
      badge.dataset.reading=sign.dataset.reading;
      badge.dataset.sources=sign.dataset.sources;
      badge.dataset.family=sign.dataset.family;
      badge.setAttribute('aria-label','Inspect '+sign.getAttribute('aria-label'));
      badge.innerHTML=sign.innerHTML;
      element.append(badge);
    } else if (sign) {
      const badge = sign.cloneNode(true);
      badge.setAttribute('aria-hidden', 'true');
      pedestal.append(badge);
    }
    hit.disabled = element.classList.contains('gone') ||
      (app.querySelector('.pickbar') && !element.hasAttribute('data-pick')) ||
      (hud.current.intro === 'lesson' && !info.querySelector('[data-key]'));
    if (place === 'active') hit.setAttribute('aria-keyshortcuts', String(index + 1));
    hit.append(pedestal, name);
    const nums = element.querySelector('.nums');
    if (nums) hit.append(nums);
    if (place==='active' && element.dataset.contribution!=null) {
      const meter=make('span','part-meter');
      meter.setAttribute('aria-hidden','true');
      meter.innerHTML=window.PLEB_CLARITY.mark('value')+'<span class="rail"><i></i><b></b></span>';
      hit.append(meter);
    }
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
    closeReading(false);
    observeOverflow.disconnect();
    slots = [];
    display=null;
    hud.faces=null;
    hud.drawForecast=null;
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
        group.append(make('span', 'rack-title', place === 'reserve' ? 'Reserve' : 'Doses'));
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
        const extra=Number(road.querySelector('.turnbox')?.dataset.extra);
        if (extra && gate.dataset.key==='end') {
          const label=extra+' more action'+(extra===1?'':'s')+' this turn';
          beacon.append(make('span','burst-left',label));
          gate.setAttribute('aria-label','End turn · Lose '+label);
        }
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
      app.classList.toggle('testing',!!app.querySelector('.test-head') && !s.ending);
      // The legal controls themselves identify an arrangement opportunity.
      // This affordance only selects its source, never the forward action.
      if (s.phase==='setup' && !app.querySelector('.pickbar')) {
        const source=slots.find(item=>actionsFor(item).some(button=>/^(swap|show|bind):/.test(button.dataset.key)));
        if (source) {
          const arrange=make('button','arrange','Arrange');
          arrange.onclick=()=>{
            choose(source);
            source.hit.focus({preventScroll:true});
          };
          (source.place==='reserve' ? source.element.parentElement : source.element).append(arrange);
        }
      }
      display=turnDisplay(app,hud,slots,anchor);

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
    if (!e.target.closest('.exact-reading,[data-reading],.stitch')) closeReading(false);
    if (hud.current && selection && e.target.id==='world') choose(null);
  });
  app.addEventListener(
    'toggle',
    (e) => {
      if (e.target.matches('.run-menu[open]')) {
        voyage?.pause();
        display?.clearTip();
      }
    },
    true
  );
  let reader,restoring=false;
  function closeReading(focus) {
    if (!reader) return;
    const {panel,button}=reader;
    for (const el of app.querySelectorAll('.source-lit')) el.classList.remove('source-lit');
    reader=null;
    panel.remove();
    if (focus && button.isConnected) {
      restoring=true;
      button.focus({preventScroll:true});
      restoring=false;
    }
  }
  function inspect(button,terminal) {
    if (reader?.button===button && !terminal) return;
    closeReading(false);
    display?.clearTip();
    if (button.dataset.sources) {
      const ids=button.dataset.sources.split(' ');
      for (const el of app.querySelectorAll('.rig [data-part]'))
        if (ids.includes(el.dataset.part)) el.classList.add('source-lit');
      app.dispatchEvent(new CustomEvent('inspect-source',{detail:button.dataset.family || 'parts'}));
    }
    const panel=make('aside','exact-reading');
    const close=make('button','dismiss','×');
    close.setAttribute('aria-label','Close reading');
    close.onclick=()=>closeReading(true);
    panel.append(close);
    const template=button.querySelector('template');
    if (template) panel.append(template.content.cloneNode(true));
    else panel.append(terminal ? 'Run ends at '+button.dataset.limit+'.' : button.dataset.reading);
    panel.setAttribute('role','status');
    app.append(panel);
    const source=button.getBoundingClientRect();
    const max=innerHeight-panel.offsetHeight-6;
    const lit=Array.from(app.querySelectorAll('.source-lit'),el=>el.getBoundingClientRect().top);
    if (lit.length && button.matches('.inspect-sign')) {
      source.y=Math.min(...lit);
      panel.style.top=Math.max(6,source.top-panel.offsetHeight-64)+'px';
      panel.style.left=Math.max(6,(innerWidth-panel.offsetWidth)/2)+'px';
      reader={panel,button};
      return;
    }
    panel.style.left=Math.max(6,Math.min(innerWidth-panel.offsetWidth-6,source.left+source.width/2-panel.offsetWidth/2))+'px';
    panel.style.top=Math.max(6,source.bottom+6<=max && !button.matches('.face') ? source.bottom+6 : source.top-panel.offsetHeight-6)+'px';
    reader={panel,button};
  }
  app.addEventListener('click',e=>{
    const button=e.target.closest('[data-reading],.stitch:enabled');
    if (!button) return;
    e.stopPropagation();
    inspect(button,e.target.closest('.terminal'));
  },true);
  app.addEventListener('focusin',e=>{
    if (restoring) return;
    const button=e.target.closest('.bill,.credit[data-reading]');
    if (button && button.matches(':focus-visible')) inspect(button);
    else if (!e.target.closest('.exact-reading')) closeReading(false);
  });
  app.addEventListener('pointerdown', (e) => {
    if (dialog() || e.target.closest('[data-reading],.stitch,.exact-reading')) return;
    if (terminal?.armed && !e.target.closest('.service,.instrument')) terminal.cancel();
    if (selection && !e.target.closest('.instrument,.insight,.bill,.run-menu') && !dialog()) choose(null);
  });
  window.addEventListener('keydown', (e) => {
    if (
      !hud.current || dialog() ||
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
      if (reader) return closeReading(true);
      if (selection?.info.classList.contains('exact')) {
        const button=selection.info.querySelector('.part-reading');
        button.click();
        return button.focus();
      }
      if (terminal?.armed) terminal.cancel();
      else if (app.querySelector('.pickbar')) app.querySelector('.pickbar [data-ui=cancel]').click();
      else if (selection) selection.info.querySelector('.dismiss').click();
      else if (app.querySelector('.reading')) app.querySelector('.reading .unfold').click();

    }
    if (/^[1-5]$/.test(e.key)) {
      const slot = slots.filter((item) => item.place === 'active')[Number(e.key) - 1];
      if (slot && !slot.hit.disabled && !terminal?.apply(slot)) {
        slot.hit.focus({preventScroll:true});
        choose(slot);
      }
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
