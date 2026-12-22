// Recognition belongs to the player. A family first needs two distinct
// parts in one real body. Using parts across bodies earns a separate reward.
(() => {
  const D = window.PLEB_DATA;
  const clues = {
    Yield: 'Get more value out of the turns you have.',
    Mandate: 'Change a market roll, stop a check or redirect it.',
    Mutual: 'One part can protect another, raise its value or gain value from its work.',
    Exit: 'Pay up front, refuse a cost or choose the next service.',
    Inheritance: 'Keep something you would lose or turn a loss into value.',
    Habitat: 'Spend or restore Condition.'
  };
  // Earlier saves could identify a family from offers alone. Keep those
  // observations, but only a witnessed pair can reveal a sign.
  const known = (k,family) => !!k.families?.[family]?.together;
  const recognised = k => Object.keys(k.families || {}).filter(f => known(k,f));
  // A retry before the first result is still Body 1. A pair from that
  // body never carries over, but actual uses still count toward rewards.
  const eligible = s => s.run >= 2 && !s.practice;
  function discover(k,s,announce) {
    if (!eligible(s) || ['wake','parts'].includes(s.intro)) return;
    const carried = new Set(s.parts.map(p => p.id));
    const pinned = k.pins?.includes('question:families');
    function update() {
      if (!announce) return;
      if (pinned) ((k.questionUpdates ??= {}).families ??= {}).road = true;
      else k.notebookFresh = true;
    }
    // Reserve parts belong to this body too. Duplicate copies, heap
    // offers, uses in older bodies and boon samples cannot form a pair.
    const first = new Set();
    for (const id of carried) {
      const family = D.PARTS[id].family;
      if (known(k,family)) continue;
      if (first.has(family)) {
        const note = (k.families ??= {})[family] ??= {family};
        note.together = true;
        update();
      }
      first.add(family);
    }
    // Once recognised, the notebook can connect earlier sightings to
    // the sign without showing any other family's name or shape.
    for (const [id,count] of Object.entries(s.way.count))
      if (count.offered || count.taken || count.used) carried.add(id);
    for (const id of carried) {
      const family = D.PARTS[id]?.family;
      if (!known(k,family)) continue;
      const parts = (k.familyParts ??= {})[family] ??= [];
      if (!parts.includes(id)) {
        parts.push(id);
        update();
      }
      if (s.way.count[id]?.used && !k.usedParts?.[id]) {
        (k.usedParts ??= {})[id] = true;
        if (pinned) update();
      }
    }
  }
  // Use the same cross-body record as the reward. A family can be
  // recognised after one or even both of its original parts were used.
  function nextPart(s,family,ids) {
    const originals = window.PLEB_CHANNEL.originals;
    const reward = Object.keys(originals).find(id => D.PARTS[id].family === family);
    if (s.way.channel.laterParts[reward]) {
      if (window.PLEB_CONNECTED) return D.PARTS[reward].name+' earned.';
      return ids.includes(reward) ? '' : D.PARTS[reward].name + ' is available in new bodies and at scrap heaps.';
    }
    const missing = originals[reward].filter(id => !s.way.count[id]?.used);
    if (!missing.length) return '';
    if (window.PLEB_CONNECTED && missing.length===1 && ids.includes(missing[0])) {
      const use=missing[0]==='valve' ? 'Let the Valve refuse a cost' : 'Use the '+D.PARTS[missing[0]].name;
      return use+' to earn '+D.PARTS[reward].name+'.';
    }
    if (missing.length === 1 && ids.includes(missing[0]))
      return 'Use the ' + D.PARTS[missing[0]].name + ' to earn the third part.';
    return 'Use each part once to earn the third. Progress carries across bodies.';
  }
  function banner(families,s,glyph,esc) {
    const ids = new Set(s.parts.map(p => p.id));
    const rows = [...families].map(family => {
      const parts = [...ids].filter(id => D.PARTS[id].family === family);
      if (window.PLEB_CONNECTED) return `<div class="family-reveal">${glyph(family,22)} <strong>${esc(family)}</strong></div>`;
      const names = parts.map(id => D.PARTS[id].name);
      const progress = nextPart(s,family,parts);
      return `<div class="family-reveal">
        <span class="family-seal" role="img" aria-label="${esc(D.SIGNS[family].shape)}">${glyph(family,24)}</span>
        <div><small>Family discovered</small><strong>${esc(family)}</strong>
        <span>${esc(names.join(' + '))}</span></div>
        ${progress ? '<p>' + esc(progress) + '</p>' : ''}
      </div>`;
    });
    return `<div class="family-discovery" role="status">${rows.join('')}</div>`;
  }
  function guide(k, glyph, esc, s) {
    const signs = recognised(k);
    const hint = signs.length < Object.keys(D.SIGNS).length
      ? '<p>Carry two different parts from one family together to reveal its sign. Parts in reserve count.</p>' : '';
    const used = id => !!s.way.count[id]?.used;
    return hint +
      signs.map(family => {
        const ids = k.familyParts[family], shape = D.SIGNS[family].shape;
        const name = family + ' · ' + shape;
        const total = Object.values(D.PARTS).filter(p => p.family === family).length;
        const progress = nextPart(s,family,ids);
        const entries = ids.map(id => {
          const part = D.PARTS[id];
          return `<details class="example"><summary>${esc(part.name)}${used(id) ? ' · Used' : ''}</summary><p>${esc(part.text)}</p></details>`;
        }).join('');
        return `<div class="account observed"><div class="family-key"><span>${glyph?.(family,17) || ''}${esc(name)}</span>
          ${ids.length === total ? 'Complete' : ids.length + ' of ' + total}</div>
          <p>${esc(clues[family])}</p>${entries}${progress ? '<p>' + esc(progress) + '</p>' : ''}</div>`;
      }).join('');
  }
  function annotate(nodes,k) {
    for (const n of nodes.get('parts') || []) {
      if (n.key === 'signs') n.text = 'A sign appears when you carry two different parts of one family together. You’ll recognise it in future bodies.';
      const family = D.PARTS[n.key?.split(':')[1]]?.family;
      if (known(k,family)) n.text += ' ' + family + ' · ' + D.SIGNS[family].shape + '.';
    }
  }
  window.PLEB_FAMILIES = {eligible, known, nextPart, clues, recognised, discover, banner, guide, annotate};
})();
