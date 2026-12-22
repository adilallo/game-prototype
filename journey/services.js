// Bind only controls already offered by the shared UI. The selected organ
// selects a target and delegates to the original action (including its price,
// confirmation and cross-tab checks). No independent eligibility calculations.
export function service(id, road, slots, redraw) {
  const stage = road.querySelector('.stage');
  const controls = document.createElement('div');
  controls.className = 'service';
  controls.dataset.stop = id;
  const prefix = {clinic: 'heal:', certifier: 'change:'}[id];
  const targets = new Map();
  let armed = false;
  let opener;
  function toggle(value) {
    armed = value;
    controls.classList.toggle('aiming', value);
    if (routes) {
      routes.hidden = !value;
      opener.innerHTML = value ? 'Cancel' : routes.querySelector('.choice-label').innerHTML;
      opener.setAttribute('aria-expanded', String(value));
    } else opener?.setAttribute('aria-pressed', String(value));
    for (const [slot, action] of targets) {
      slot.element.classList.toggle('eligible', value);
      slot.hit.setAttribute(
        'aria-label',
        (value ? action.firstChild.textContent.trim() : 'Inspect') +
          ' ' +
          slot.element.querySelector('.name').textContent
      );
    }
    redraw();
  }
  if (prefix) {
    for (const slot of slots) {
      const action = slot.info.querySelector('button[data-key^="' + prefix + '"]');
      if (action) targets.set(slot, action);
    }
    const sample = targets.values().next().value;
    if (sample) {
      opener = document.createElement('button');
      opener.className = 'operate';
      opener.setAttribute('aria-pressed', 'false');
      opener.innerHTML = sample.innerHTML;
      opener.setAttribute('aria-label', sample.getAttribute('aria-label'));
      opener.onclick = () => toggle(!armed);
      const instruction = document.createElement('span');
      instruction.textContent = 'Choose a lit part · Cancel';
      opener.append(instruction);
      controls.append(opener);
    }
  }
  // Borrow, pay off or route. The last flow row belongs to travel.
  const rows = stage.querySelectorAll(':scope > .flow');
  if (rows.length > 1) controls.append(rows[0]);
  const routes = controls.querySelector('.routes');
  if (id === 'desk' && routes) {
    opener = document.createElement('button');
    opener.className = 'operate';
    opener.innerHTML = routes.querySelector('.choice-label').innerHTML;
    opener.setAttribute('aria-expanded', 'false');
    opener.onclick = () => toggle(!armed);
    routes.before(opener);
    routes.hidden = true;
  }
  if (!controls.childElementCount) return null;
  road.parentElement.append(controls);
  return {
    controls,
    get armed() {
      return armed;
    },
    cancel() {
      if (armed) toggle(false);
    },
    apply(slot) {
      if (!armed) return false;
      const action = targets.get(slot);
      if (action) action.click();
      else toggle(false);
      return Boolean(action);
    }
  };
}
