/* Game Prototype · six big tests · the screen. Draws the state and turns clicks into engine actions.
   The optional Body channel shares a save with the road. Practice has neither messages nor awards. */
(function () {
  'use strict';
  const D = window.PLEB_DATA, E = window.PLEB_ENGINE, L = window.PLEB_LOG, R = D.RULES;
  const knowledge = typeof module !== 'undefined' ? require('./knowledge.js') : window.PLEB_KNOWLEDGE;
  const SAVE = L.SAVE, KNOWN = L.PREFIX + 'known', BODIES = L.PREFIX + 'bodies', KEPT = L.PREFIX + 'kept', WAY = L.PREFIX + 'way';
  const params = new URLSearchParams(location.search);
  // For testing. ?all=1: looking again from the first stop, old bodies open on the first visit.
  // ?show=1: one line with the hidden record. ?spoken=mask:2,ghost:3: start with those ways spoken that often.
  // ?boons=mask:Yield,occult:3: start with those boons held, each on a family given by name or by its place among the signs.
  // A quick try opens in its own tab. No reading, resetting or writing run data there.
  const trial = Object.hasOwn(D.TESTS, params.get('try')) ? params.get('try') : null;
  const gift = trial === 'harvest' ? Number(params.get('gift')) || 0 : 0;
  const onPart = Number(params.get('part')) || 0;
  const practiceId = trial ? (globalThis.crypto?.randomUUID?.() || Date.now() + '-' + Math.random()) : null;
  const ALL = params.get('all') === '1', SHOW = params.get('show') === '1';
  const pairsOf = (v, num) => { const o = {}; for (const part of (v || '').split(',')) { const [k, n] = part.split(':'); if (E.TRACK_IDS.includes(k)) o[k] = num ? Number(n) || 0 : n; } return o; };
  const GIVEN = params.get('spoken') || params.get('boons') ? {spoken: pairsOf(params.get('spoken'), true), boons: pairsOf(params.get('boons'), false)} : null;
  const app = document.getElementById('app');
  let state = null, picking = null, picked = null, panel = false, current = {};
  let chatOpen = false;
  // The Dev button's setting outlives "forget everything". ?dev=1 only decides it where the button has never been pressed.
  const DEVKEY = L.PREFIX + 'dev';
  let dev = !trial && (() => { try { const v = localStorage.getItem(DEVKEY); return v === null ? params.get('dev') === '1' : v === 'on'; } catch (e) { return params.get('dev') === '1'; } })();

  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const targetOf = a => (a.target !== undefined ? a.target : a.uid);
  const die = n => `<span class="die">${n}</span>`;
  const ROLE = {producer: 'Producer', defender: 'Defender', support: 'Support'};
  const BILLS = ['debt', 'offload', 'load'];
  const BILL_EFFECTS = {
    debt: `the Lender takes ${R.debtCut} Credit from every payout.`,
    offload: 'each turn hides the new roll and aim until you use a part or Hold.',
    load: `one part risks ${R.loadWear} Condition at the start of each test.`,
  };

  // ---------- saving
  const read = (key, empty) => { if (trial) return empty; try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; } };
  // The run snapshot includes its draft. Do not let a stale tab overwrite
  // a newer menu or undo a completed exchange with a click on an old button.
  function storedRun() {
    if (!trial) try { return localStorage.getItem(SAVE); } catch { /* unavailable */ }
  }
  let lastSave = storedRun();
  function write(key, value) {
    if (trial) return;
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
      if (key === SAVE) lastSave = raw;
    } catch { /* storage full or blocked: play goes on in memory */ }
  }
  function changedElsewhere() {
    const raw = storedRun();
    if (!raw || raw === lastSave) return false;
    const newer = read(SAVE, null);
    if (newer?.version !== 50) return false;
    lastSave = raw;
    state = E.resume(newer);
    if (state.over?.win) chatOpen = false;
    picking = picked = null;
    panel = false;
    render();
    return true;
  }
  const readKnown = () => Object.assign({runs: 0, met: 0, fresh: 0, seen: {}}, read(KNOWN, {}));
  // The run in the browser is the one copy of the road: bodies, what has been met, and how many runs have ended.
  function sync() {
    L.observe(state);
    if (trial) {
      if (state.test?.result || state.over) L.record(state, practiceId);
      return;
    }
    if (state.over?.win) chatOpen = false;
    const k = readKnown();
    knowledge.remember(k, state);
    k.met = Math.max(k.met, state.met);
    if (state.over && !state.counted) { if (!state.over.nobody) k.runs = Math.max(k.runs, state.run); state.counted = true; }
    write(KNOWN, k);
    write(BODIES, state.bodies);
    write(KEPT, state.kept);
    write(WAY, state.way);
    write(SAVE, state);
    if (state.test?.variant && (state.test.result || state.over)) L.record(state);
  }
  function start(seed, given, previous, offer) {
    chatOpen = false;
    // During a wake the active run is authoritative, including when an old
    // save has no separate way, bodies or known key, or storage is full.
    const k = readKnown(), way = previous?.way ?? read(WAY, null);
    const runs = previous ? previous.run - Number(Boolean(previous.over?.nobody)) : k.runs;
    state = E.newRun(seed === undefined ? Math.floor(Math.random() * 1e9) : seed, {
      bodies: previous?.bodies ?? read(BODIES, []), kept: previous?.kept ?? read(KEPT, {}),
      way: given ? E.wayWith(way, given) : way, legacyWay: Boolean(way), runs,
      met: previous?.met ?? k.met, all: ALL
    });
    if (seed !== undefined || given || ALL || offer !== undefined) state.devFrom = 0;
    if (offer !== undefined) E.offerNow(state, offer);
    picking = null;
    sync();
    render();
  }
  // A button for each boon not yet held, told apart by its sentence. Nothing here names a way.
  // Then the shortcuts for testing, and the count of how each part has fared over the whole playthrough.
  function devBar() {
    const offers = state.way.channel.pending ? 'Finish the waiting exchange first.' : E.TRACK_IDS.map((t, i) => (state.way.held[t] ? '' : `<button class="btn small" data-ui="jump" data-i="${i}">${esc(D.BOONS[t].text)}</button>`)).join('') || 'all four are held.';
    const live = !state.over, c = state.way.count;
    const cuts = BILLS.map(b => `<button class="btn small" data-ui="dev-bill" data-b="${b}"${live && state.bills[b] < R.billActsAt ? '' : ' disabled'}>${E.BILL_NAMES[b]} to ${R.billActsAt}</button>`).join('') +
      `<button class="btn small" data-ui="dev-credit"${live ? '' : ' disabled'}>Credit +5</button><button class="btn small" data-ui="dev-count">Clear the count</button>`;
    const rows = Object.keys(D.PARTS).map(id => { const x = c[id] || {}; return `<tr><td>${esc(D.PARTS[id].name)}</td>${['offered', 'taken', 'shown', 'used', 'broke'].map(k => `<td>${x[k] || 0}</td>`).join('')}</tr>`; }).join('');
    return `<div class="devbar"><div>Offer at once: ${offers}</div><div>${cuts}</div>` +
      `<a href="?try=stress" target="_blank" rel="noopener">Try the six big tests ↗</a> · <a href="?try=harvest" target="_blank" rel="noopener">Try Harvest ↗</a> · <a href="log.html" target="_blank" rel="noopener">Big test log ↗</a>` +
      `${trace()}<details class="counts"><summary>Parts so far</summary><table><tr><th></th><th>Offered</th><th>Taken</th><th>Shown at a test</th><th>Used</th><th>Broke</th></tr>${rows}</table></details></div>`;
  }
  let after = null;
  const canShow = () => !window.matchMedia?.('(prefers-reduced-motion: reduce)').matches && typeof app.querySelector === 'function' && typeof document.createElement === 'function' && Boolean(document.body) && typeof document.body.animate === 'function';
  const cardValue = p => inTest() ? E.partValue(state, p) : E.baseValue(p);
  function saveChannel() {
    const k = readKnown();
    knowledge.remember(k, state);
    write(KNOWN, k);
    write(WAY, state.way);
    write(SAVE, state);
  }
  function confirmAssignment(a) {
    const f = E.FAMILY_IDS[a.i], track = wording(E.TRACK_IDS[a.track] + '.topic');
    const lines = [`Permanently assign ${track} to the ${D.SIGNS[f].shape} sign?`];
    const preview = E.assignmentPreview(state, a);
    if (!preview) lines.push('This applies to future bodies.');
    else {
      if (state.test) lines.push('Applies from the next test. This preview uses your current parts.');
      if (preview.displaced.length) lines.push('Parts moving to reserve · ' + preview.displaced.join(', ') + '.');
      if (preview.uncertified.length) lines.push('Certification lost · ' + preview.uncertified.join(', ') + '.');
      if (preview.carried > R.carryMax) lines.push(`You would carry ${preview.carried} parts, over the usual limit of ${R.carryMax}.`);
    }
    return confirm(lines.join('\n'));
  }
  function dispatch(a) {
    if (after) return;
    if (a.at === 'channel') {
      if (!chatOpen) return;
      if (a.type === 'later') chatOpen = false;
      if (a.type === 'assign' && (!confirmAssignment(a) || changedElsewhere())) return;
      E.apply(state, a);
      saveChannel();
      return render(false, a.type === 'read');
    }
    // Compare the same part across the action and its market settlement.
    // A swap, a repair or a new test doesn't earn the part's printed value.
    const prior = canShow() && (a.type === 'change' || (state.phase === 'act' && a.type !== 'end-turn'))
      ? new Map(state.parts.filter(p => E.counts(state, p)).map(p => [p.uid, cardValue(p)]))
      : null;
    let before = a.type === 'end-turn' && canShow() ? E.clone(state) : null;
    state = E.apply(state, a);
    // With no working part in view and only a plain Hold, nothing can take
    // a price or a check. Still run each turn, checking for choices anew.
    while (state.phase === 'act' && !state.over) {
      const left = E.legalActions(state).filter(a => a.at !== 'channel');
      if (left.length !== 1) break;
      const forced = left[0];
      if (forced.type === 'hold' && !state.parts.some(p => p.shown && E.working(p))) {
        L.observe(state);
      } else if (forced.type === 'end-turn') {
        // Animate against the committed body, including any new Harvest aim.
        if (!before && canShow()) before = E.clone(state);
      } else break;
      const did = state.fx;
      state = E.apply(state, forced);
      state.fx = did.concat(state.fx);
    }
    picking = null;
    sync();
    // A turn that ends the test or the run is seen first: the screen as it was, the roll and the check landing on it, then what follows.
    const moves = (state.fx || []).filter(x => x.kind === 'roll' || x.kind === 'check');
    if (before && moves.length && (state.over || state.phase !== 'act' || moves.some(x => x.removed))) {
      const next = state;
      before.fx = moves;
      state = before; after = next;
      render(true);
      showValueChanges(prior, moves);
      setTimeout(() => { state = after; after = null; state.fx = (state.fx || []).filter(x => x.kind !== 'roll' && x.kind !== 'check'); render(true); }, moves.length > 1 ? 1750 : 1100);
      return;
    }
    render(true);
    showValueChanges(prior, moves);
  }

  // ---------- buttons
  function button(key) {
    const g = current[key], a = g[0];
    const cost = (a.cost ? ` <span class="cost">${esc(a.cost)}</span>` : '') + (a.fatal ? ' <span class="cost fatal">ends the run</span>' : '');
    const flow = ['begin', 'end-turn', 'continue', 'leave', 'walk', 't-go', 'sign-go'].includes(a.type);
    const cls = 'btn' + (flow ? ' primary' : '') + (a.fatal ? ' fatal' : '');
    if (a.choice !== undefined) {
      return `<span class="choice"><span class="choice-label">${esc(a.label)}${cost}</span>` +
        g.map((x, n) => `<button class="${cls} small" data-key="${esc(key)}" data-n="${n}">${esc(x.choice)}</button>`).join('') + '</span>';
    }
    if (a.pick) return `<button class="${cls}${picking === key ? ' active' : ''}" data-key="${esc(key)}">${esc(a.label)}${cost}</button>`;
    const roll = a.type === 'hold' && rollRest() !== null ? rollToken(rollFace() * (E.def(E.byUid(state, rollRest())).market || 1), 'rest') : '';
    return `<button class="${cls}" data-key="${esc(key)}" data-n="0">${esc(a.label)}${cost}${roll}</button>`;
  }
  const buttons = test => Object.keys(current).filter(k => test(current[k][0])).map(button).join('');
  // A choice made in two picks (the Bud's two points): after the first, only what can follow it.
  const pickFrom = () => (picked === null ? current[picking] : current[picking].filter(a => a.heal && a.heal[0] === picked && a.heal.length > 1));
  const pickOf = a => (picked !== null ? a.heal[1] : targetOf(a));
  const hearts = (on, max) => { let h = ''; for (let i = 1; i <= max; i++) h += `<i class="heart${i <= on ? ' on' : ''}"></i>`; return h; };
  const partCost = d => d.work?.cost || d.act?.cost || d.free?.cost || (d.trigger?.wear ? {cond: d.trigger.wear} : null);
  function costTag(c, active = false) {
    const text = c ? E.costText(c) : '';
    if (!text) return '';
    const prefix = active && E.coveringValve(state, c) ? 'Valve covers' : 'costs';
    return `<span class="cost">${prefix} ${esc(text.replace(/^\+/, ''))}</span>`;
  }
  const inTest = () => !state.over && ['setup', 'act'].includes(state.phase);
  // A family's sign: a shape and a colour, and nothing that names it.
  const SHAPES = {
    circle: '<circle cx="8" cy="8" r="6.5"/>', square: '<rect x="2" y="2" width="12" height="12"/>', triangle: '<polygon points="8,1.5 15,14 1,14"/>',
    diamond: '<polygon points="8,1 15,8 8,15 1,8"/>', cross: '<path d="M6 1h4v5h5v4h-5v5H6v-5H1V6h5z"/>', bar: '<rect x="1" y="5.5" width="14" height="5"/>',
  };
  const glyph = (fam, size) => `<svg class="sign" width="${size || 14}" height="${size || 14}" viewBox="0 0 16 16" fill="${D.SIGNS[fam].colour}" aria-hidden="true">${SHAPES[D.SIGNS[fam].shape]}</svg>`;
  // A boon's look: which of the four lies over a family's cards, as a class that carries only its number.
  const kindOn = fam => (state.way.boons[fam] ? D.BOONS[state.way.boons[fam]].kind : null);
  const lookOf = fam => (state.way.boons[fam] ? ` look-${E.TRACK_IDS.indexOf(state.way.boons[fam])}` : '');
  // On a card: the sign. Printed twice where the family does things twice.
  const signOf = fam => (R.familySigns ? `<span class="sign-box">${glyph(fam)}${kindOn(fam) === 'twice' ? glyph(fam) : ''}</span>` : '');
  const boonKind = p => (p.boon ? D.BOONS[p.boon].kind : null);
  // What the last move did that the page may animate, and only straight after the move.
  let fresh = false;
  const fx = kind => (fresh ? (state.fx || []).filter(x => x.kind === kind) : []);

  // ---------- this turn: what the player is shown before acting
  function aimInfo(uid, guardSpent = false) {
    const t = state.test;
    const target = E.byUid(state, uid);
    const guard = guardSpent ? null : E.activeGuard(state), stop = E.turnStop(state);
    if (stop) {
      const aim = t.variant === 'harvest' && target ? ` aimed at ${E.def(target).name}` : '';
      return {text: `${stop} will stop the check${aim}.`, uid: null};
    }
    if (!target || !target.shown || !E.working(target)) return {text: 'The check has nowhere to land.', uid: null};
    const passed = guard && guard !== target, lands = passed ? guard : target;
    // The aim is shown as ever. aimed: where it points when it cannot land there.
    if (boonKind(lands) === 'unseen') return {text: passed ? `${E.def(guard).name} will take the check, and it cannot land there.` : `The check is aimed at ${E.def(target).name}. It cannot land there.`, uid: null, aimed: lands.uid};
    if (passed) return {text: `${E.def(guard).name} will take the check.`, uid: guard.uid};
    if (t.variant === 'harvest') {
      const label = t.redirected ? 'Redirected to' : t.harvestTie === undefined ? 'Saved check aimed at' : 'Currently targeting';
      return {text: `${label} ${E.def(target).name}`, uid: target.uid};
    }
    return {text: `Check aimed at ${E.def(target).name}`, uid: target.uid};
  }
  function aims() {
    const t = state.test, targets = E.checkAims(t);
    if (targets.length < 2) return [aimInfo(t.aim)];
    const first = aimInfo(t.aim);
    const guard = E.activeGuard(state);
    // When the first hit will break the Membrane, show the second on its original part.
    const protectedFirst = state.parts.some(p => p.shown && E.working(p) && E.def(p).trigger?.type === 'restore' &&
      p.fired < (boonKind(p) === 'twice' ? 2 : 1));
    const breaks = guard && first.uid === guard.uid && guard.cond === 1 && !protectedFirst;
    return [first, aimInfo(t.second, breaks)];
  }
  function marketInfo() {
    const t = state.test, face = E.rollNow(t);
    const live = state.parts.filter(p => E.inPlay(p) && E.working(p)), kept = E.floorHeld(state);
    const move = p => E.def(p).market * face * t.swing;
    const moves = live.filter(p => move(p) && !(kept.includes(p.uid) && move(p) < 0)).map(p => `${E.def(p).name} ${signed(move(p))}`);
    return `The market roll is ${signed(face)}.` + (face !== 0 && moves.length ? ` ${moves.join(', ')}.` : '');
  }
  const showing = () => E.sees(state) && state.phase === 'act' && !state.over;
  // The roll as a thing you can follow: beside its number in the turn box, waiting on the part a hold would put it on, and set on the part it landed on.
  const rollFace = () => E.rollNow(state.test);
  const rollToken = (n, cls) => `<span class="rolltoken ${n > 0 ? 'up' : n < 0 ? 'down' : 'flat'}${cls ? ' ' + cls : ''}" >${signed(n)}</span>`;
  const rollOpen = () => R.rollOnUsedPart && showing() && state.test.variant !== 'open' && state.test.landed === null && !state.test.played;
  function rollRest() {
    if (!R.holdRollOnAim || !rollOpen()) return null;
    const q = state.test.aim === null ? null : E.byUid(state, state.test.aim);
    return q && q.shown && E.working(q) ? q.uid : null;
  }
  function rollOn(p) {
    const t = state.test;
    if (state.phase === 'act' && !state.over && t.variant === 'open' && t.field[p.uid] !== undefined && p.shown && E.working(p)) {
      if (!E.sees(state)) return hiddenRoll();
      return rollToken(E.fieldRoll(t, p.uid), t.settled ? 'set' : 'field');
    }
    if (!R.rollOnUsedPart || !showing()) return '';
    const n = rollFace() * (E.def(p).market || 1);
    if (state.test.landed === p.uid) return rollToken(n, 'set');
    if (!rollOpen()) return '';
    return (rollRest() === p.uid ? rollToken(n, 'rest') : '') + (current['work:' + p.uid] || current['act:' + p.uid] ? rollToken(n, 'maybe') : '');
  }

  // ---------- pieces of the page
  // Reuse the notebook drawings wherever the same thing appears in play.
  const mark = id => '<span class="ink-mark" aria-hidden="true">' + knowledge.ink(id) + '</span>';
  const brand = () => '<span class="brand">' + mark('you') + 'Game Prototype</span>';
  function header() {
    if (trial) return `<header class="top"><div>${brand()} <span class="sub">Practice · same body</span></div><a href="log.html?practice=1&amp;deal=${state.seed}" target="_blank" rel="noopener">Practice log ↗</a><a href="./">Back to game</a></header>`;
    return `<header class="top"><div>${brand()} <span class="sub">Body ${state.run}</span></div>` +
      `<div><button class="btn quiet" data-ui="panel">${mark('map')}What you know${readKnown().fresh ? '<i class="dot"></i>' : ''}</button>` +
      `<button class="btn quiet" data-ui="new">New run</button><button class="btn quiet${dev ? ' active' : ''}" data-ui="dev" aria-pressed="${dev}">Dev</button></div></header>`;
  }
  // Small versions of the check diamonds and market discs. No new sign on a part.
  function emblem(id) {
    const symbol = {
      harvest: '<path fill="currentColor" stroke="none" d="M12 1 21 12 12 23 3 12Z"/><path stroke="white" d="M8 12h8"/>',
      stress: '<path d="M9 2l7 10-7 10-7-10zM21 5v14m-2-12 2-2 2 2m-4 10 2 2 2-2"/>',
      multiple: '<path d="M6 4l5 8-5 8-5-8zM18 4l5 8-5 8-5-8z"/>',
      pressure: '<path d="M4 8l3 5-3 5-3-5zM16 2l7 10-7 10-7-10z"/>',
      open: '<circle cx="5" cy="15" r="4"/><circle cx="19" cy="15" r="4"/><circle cx="12" cy="6" r="4"/>',
      unfavourable: '<circle cx="6" cy="8" r="5"/><circle cx="18" cy="16" r="5"/><path d="M3 5l6 6M3 11l6-6m7 11h4"/>',
      falling: '<path d="M2 4h6v6h6v6h8m-4-4 4 4-4 4"/>'
    };
    return `<svg class="emblem" aria-hidden="true" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round">${symbol[id]}</svg>`;
  }
  function outlook() {
    if (state.over || state.test?.variant) return '';
    const d = Math.floor(state.step / 2), id = state.schedule[d], spec = D.TESTS[id], step = d * 2 + 2;
    return `<div class="outlook"><span class="eyebrow">Depth ${d + 1} · Step ${step}</span>` +
      `<strong>${emblem(id)}${spec.name} · ${E.targetOf(step - 1)}</strong><span class="cue">${spec.cue}</span></div>`;
  }
  // Only an active legacy conversation gets a node on the road.
  function path() {
    if (trial) return '<nav class="trials">' + Object.entries(D.TESTS).map(([id, spec]) =>
      `<a href="?try=${id}&amp;deal=${state.seed}" ${trial === id ? 'aria-current="page"' : ''}>${emblem(id)}${spec.name}</a>`).join('') + `<a href="?try=${trial}">New body ↻</a></nav>`;
    const ph = state.phase, testing = ['setup', 'act', 'result'].includes(ph), turning = ['turning', 'sign'].includes(ph);
    let html = '<div class="path">';
    for (let i = 0; i < E.STEPS; i++) {
      const past = i < state.step || Boolean(state.over && state.over.win), here = i === state.step && !state.over;
      const lying = state.bodies.filter(b => b.step === i).length;
      const revealed = i % 2 && Math.floor(i / 2) <= Math.floor(state.step / 2);
      const title = revealed ? D.TESTS[state.schedule[Math.floor(i / 2)]].name : i % 2 ? 'Big test' : 'Test';
      const stop = `<span class="node${past || (here && (testing || turning)) ? ' done' : ''}${here && !testing && !turning ? ' now' : ''}">Stop</span>`;
      const turn = E.turningAt(state, i) ? `<span class="node bend${past || (here && testing) ? ' done' : ''}${here && turning ? ' now' : ''}">${esc(D.TALK.place)}</span>` : '';
      html += `<div class="path-step${here ? ' here' : ''}${turn ? ' wide' : ''}"><div class="path-name">Step ${i + 1}${lying ? `<span class="grave">${lying === 1 ? '1 body' : lying + ' bodies'}</span>` : ''}</div><div class="path-nodes">` +
        stop + turn +
        `<span class="node test${past ? ' done' : ''}${here && testing ? ' now' : ''}">${title} · ${E.targetOf(i)}</span></div></div>`;
    }
    return html + '</div>' + outlook();
  }
  // Debt is always on the bar. Offload and Load join it once something you hold costs them or they have ever gone up.
  function billShown(b, known) {
    if (b === 'debt' || state.bills[b] > 0 || known.seen['bill:' + b]) return true;
    if (b === 'load' && state.doses.length) return true;
    return state.parts.some(p => { const d = E.def(p), c = (d.work || d.act || d.free || {}).cost; return c && c[b]; });
  }
  function status() {
    const lim = E.billLimit(state), known = readKnown();
    let html = `<div class="status"><div class="stat credit"><span class="k">Credit</span><span class="v">${state.credit}</span></div>`;
    for (const b of BILLS) {
      if (!billShown(b, known)) continue;
      const n = state.bills[b];
      let pips = '';
      for (let i = 1; i <= lim; i++) pips += `<i class="pip${i <= n ? ' on' : ''}${i === R.billActsAt ? ' mark' : ''}${i === lim ? ' cap' : ''}"></i>`;
      const place = Object.values(D.STOPS).find(x => x.pays === b);
      html += `<div class="stat bill${n >= R.billActsAt ? ' acting' : ''}" title="At ${R.billActsAt}: ${esc(BILL_EFFECTS[b])} At ${lim} the run ends. Pay it off at the ${esc(place.name)}, ${place.repay} Credit a point.">` +
        `<span class="k">${E.BILL_NAMES[b]}</span><span class="pips">${pips}</span><span class="n">${n}/${lim}</span>` +
        (n >= R.billActsAt ? `<span class="warn">${esc(BILL_EFFECTS[b])}</span>` : '') + '</div>';
    }
    const shown = state.parts.filter(E.isShown);
    const alive = shown.filter(E.working).length;
    html += `<div class="stat"><span class="k">In view</span><span class="n">${alive} of ${shown.length} working</span></div>`;
    if (!trial) {
      const c = state.way.channel, places = E.slotsOf(state);
      const here = places < c.eligible ? ' · up to ' + c.eligible + ' this body' : '';
      const next = c.unlocked > c.eligible ? ' · next body up to ' + c.unlocked : '';
      html += `<div class="stat"><span class="k">Places</span><span class="n">${places} open${here}${next}</span></div>`;
    }
    return html + '</div>';
  }
  // The System's name for this body: on every screen from waking, also where its strip is not. Nothing says why a word is in it.
  // A word may be marked: left as a gap, printed twice, or run together with another. Marks change no rule.
  function renderTag(tag) {
    if (typeof tag?.title !== 'string' || typeof tag.standing !== 'string' || !Array.isArray(tag.words) ||
        !tag.words.every(group => Array.isArray(group) && group.every(word => word === null || typeof word === 'string'))) return '';
    const piece = word => word === null ? '<span class="gap" role="img" aria-label="blank"></span>' : esc(word);
    const groups = tag.words.map(group => `<span class="nw">${group.map(piece).join('')}</span>`);
    const main = [esc(tag.title), ...groups].filter(Boolean).join(' · ');
    return (main ? main + '. ' : '') + '<span class="standing">' + esc(tag.standing) + '</span>';
  }
  function nameRow(dealt) {
    return `<div class="namebox${dealt ? ' dealt' : ''}"><span class="k">${mark('system')}The System calls you</span><span class="nm">${renderTag(E.nameTag(state))}</span></div>`;
  }
  // Development only. The player channel never shows scores or layout controls.
  function showLine() {
    const c = state.way.channel;
    return `<div class="showline">Layout ${c.layout} · ${c.talk.history.length} exchanges · ${c.talk.held.length} boons</div>`;
  }
  function trace() {
    if (!dev && !SHOW) return '';
    const c = state.way.channel;
    const record = {layout:c.layout, exchanges:c.talk.history, pending:c.pending, signs:{...state.way.boons,...c.assignments}};
    return `<details class="trace"><summary>Conversation trace</summary><pre>${esc(JSON.stringify(record, null, 2))}</pre></details>`;
  }
  function changeLines(p) {
    return (p.changes || []).filter(id => D.CHANGES[id]).map(id => {
      const change = D.CHANGES[id];
      const text = id === 'certified' && state.test?.variant === 'harvest'
        ? `Worth ${change.gain} more. Wins ties for the highest value.` : change.text;
      return `<div class="change ${id}"><b>${esc(change.name)}.</b> ${esc(text)}</div>`;
    }).join('');
  }
  const levelTag = lv => (lv ? ` <span class="lv">Level ${lv + 1}</span>` : '');
  const NO_ROOM = 'You have no room for another part.';
  // Drawings identify the part. The small colored sign above it identifies its family.
  const studies = {
    eye: 'M2 25Q24 2 46 25 24 46 2 25ZM6 18Q25 1 42 18M10 35q14 10 28 0M24 3v5M9 8l4 5m26-5-4 5M15 23a9 9 0 1 0 18 0 9 9 0 1 0-18 0M23 19a5 5 0 1 0 5 5h-5Z',
    payroll: 'M9 9a15 4 0 1 0 30 0 15 4 0 1 0-30 0M20 9h8M9 9v4q15 9 30 0V9M13 15v17q11 7 22 0V15M13 31l-4 3v5q15 9 30 0v-5l-4-3M9 34q15 10 30 0M14 19l20 5m-20-1 20 5m-20-1 20 5M3 39l4-9 27-12',
    furnace: 'M6 41V20l8-7V5h7v8h7V5h6v8l8 7v21ZM6 20h36M11 37V24h26v13ZM18 37q-3-6 4-12 0 6 4 7l3-4q4 6 0 9M12 17h22M4 44h40',
    cortex: 'M23 7q-6-7-11 2-9 0-7 10-6 8 2 13-1 10 10 9 3 5 6 0ZM25 7q7-7 11 2 10 1 7 10 6 8-2 13 1 10-10 9-3 5-6 0ZM12 9q-1 6 5 6M6 19q9-3 9 6M8 32q8-6 12 2M17 41l-1-5M35 10l-4 5m11 4h-9v6h-4m12 7-7-4v8h-4M20 21v6h-4',
    governor: 'M21 4h6v7h-6zM24 11v32M18 13h12v4H18zM19 17 8 27l12 9h8l12-9-11-10M4 27a5 5 0 1 0 10 0 5 5 0 1 0-10 0M34 27a5 5 0 1 0 10 0 5 5 0 1 0-10 0M11 44h26m-24-4h22M20 31h8',
    membrane: 'M5 9Q24 0 43 9L39 32 24 44 9 32ZM9 11Q24 5 39 11L35 30 24 39 13 30ZM14 15l18 15M13 21l14 12M21 13l14 12M29 13l6 6M15 27l16-14M18 31l17-14M23 34l11-9M14 20l8-7',
    relay: 'M5 36h38v6H5ZM9 36V24h9v12m13 0V21h8v15M7 22l4-5 24 4M12 17l5-12 5 2-5 10M9 28h9m-9 4h9m13-6h8m-8 5h8M32 7l-5 7h5l-3 4 10-8h-6l3-4',
    lung: 'M21 4v13l-7 9m13-22v13l7 9M21 7h6m-6 4h6m-6 4h6M18 14Q12 8 5 26T9 42l9-4q4-2 3-16M30 14q6-6 13 12t-4 16l-9-4q-4-2-3-16M14 26l-4 9m5-9 2 6m17-6 4 9m-5-9-2 6',
    valve: 'M17 27l-9-5H4v16h4l9-6q7 8 14 0l9 6h4V22h-4l-9 5q-7-8-14 0ZM8 22v16m32-16v16M21 23V14h6v9M12 10a12 5 0 1 0 24 0 12 5 0 1 0-24 0M12 10h24M24 5v10M21 30h6',
    clutch: 'M3 21h7v6H3zm35 0h7v6h-7zM10 14h5v20h-5zm23 0h5v20h-5zM15 18l6-5v8l-3 3 3 3v8l-6-5M33 18l-6-5v8l3 3-3 3v8l6-5M24 4v6m-9-4 4 4m14-4-4 4M24 44v-6m-9 4 4-4m14 4-4-4',
    plate: 'M5 13 25 4l18 9-20 10ZM5 13v5l18 10 20-10v-5M10 21l-5 3v4l18 10 20-10v-4l-5-3M5 24l18 10 20-10M10 31l-5 3 18 10 20-10-5-3M23 23v5m0 6v4M17 13l8-4 7 4-8 4Z',
    vault: 'M6 6h36v35H6ZM10 10h28v27H10ZM13 41v3m22-3v3M24 15a8 8 0 1 1 0 16 8 8 0 1 1 0-16M24 18v10m-5-5h10M34 15v5m0 6v5',
    bud: 'M24 43Q4 28 13 12q8 6 11 18 2-12 12-18 7 20-12 31ZM17 15l7-11 7 11M24 30v12M11 24 3 19q3 19 21 24 18-5 21-24l-8 5M14 26l5 9m15-9-5 9',
    tender: 'M6 42V25h8V12h9v13h6v-8h10v8h4v17ZM11 9h14v3H11ZM27 14h14v3H27ZM6 29h37M11 35h9m-9 3h9M27 35a5 5 0 1 0 10 0 5 5 0 1 0-10 0M18 6q-2-3 5-3',
    metabolic: 'M17 4h14v5H17ZM19 9v6L11 24v16q0 4 5 4h16q5 0 5-4V24l-8-9V9M11 26q6-4 13 0t13 0M15 30v9h6M24 16q-6 6 0 7 6-1 0-7ZM31 31h2m-4 4h2m-7-4h1',
    shunt: 'M18 44V31L6 19V8h10v7l8 8 8-8V8h10v11L30 31v13ZM4 4h14v4H4zm26 0h14v4H30zM17 39h14m-14-4h14M11 12v6l10 10m16-16v6l-8 8',
    transit: 'M7 5h11v10l5 4-8 8-8-7ZM30 43V33l-5-4 8-8 8 7v15ZM16 24a8 8 0 1 0 16 0 8 8 0 1 0-16 0M21 24a3 3 0 1 0 6 0 3 3 0 1 0-6 0M7 9h11m12 30h11M5 32l8 8m-9-3 4 4M35 8l8 8m-5-9 4 4',
    testament: 'M24 43C12 39 5 33 7 23q2-8 9-5l2 5 4-6-4-11 5-2 4 11 7-7 5 4-6 7q11 1 8 10-3 10-17 14ZM12 22q-4 6 5 12m-1-10q0 6 8 10m2-13-3 6 6 10m-3-12 7-2m-7 4 9 3'
  };
  const sketch = id => `<svg class="study" viewBox="0 0 48 48" aria-hidden="true"><path d="${studies[id]}"/></svg>`;
  function partCard(p) {
    const d = E.def(p), testing = inTest();
    const shown = E.inPlay(p);
    const pickable = picking && current[picking] && pickFrom().some(a => pickOf(a) === p.uid);
    // A bound part at 0 still counts while the other works: its number stays lit.
    const off = !E.counts(state, p);
    const moved = [fx('twice').some(x => x.uid === p.uid) ? 'again' : '', fx('look').some(x => E.FAMILY_IDS[x.i] === d.family) ? 'landed' : ''];
    const cls = ['card', 'part', d.role, shown ? '' : 'covered', E.working(p) ? '' : off ? 'broken' : 'broken kept', p.spent && testing && shown ? 'spent' : '', pickable ? 'pickable' : ''].concat(moved).filter(Boolean).join(' ') + lookOf(d.family);
    const base = E.baseValue(p), now = E.partValue(state, p);
    let value;
    if (off) value = `<span class="val off">${base}</span><span class="val-note">not counted</span>`;
    else if (testing && now !== base) value = `<span class="val">${now}</span><span class="val-note">from ${base}</span>`;
    else value = `<span class="val">${testing ? now : base}</span>`;
    const flags = [], incoming = showing() ? aims() : [];
    const checks = incoming.filter(a => a.uid === p.uid).length;
    if (checks) flags.push(['dark', state.test.variant === 'harvest' ? 'Harvest here' : checks === 2 ? 'Two checks here' : 'Check lands here']);
    if (incoming.some(a => a.aimed === p.uid)) flags.push(['mute', 'Check aimed here']);
    if (!E.working(p)) flags.push(['bad', 'Broken']);
    if (p.armed && !p.spent && E.working(p) && testing && shown) flags.push(['good', 'Refusing']);
    if (!p.shown) flags.push(['dark', 'Carried']);
    if (p.spent && testing && shown) flags.push(['mute', 'Used']);
    if (p.bonus) flags.push(['good', `+${p.bonus} this run`]);
    if (p.once && testing && shown) flags.push(['mute', 'Done this test']);
    return `<div class="${cls}" data-part="${p.uid}"${p.bind ? ` data-bond="${p.bind}"` : ''}${pickable ? ` data-pick="${p.uid}"` : ''}>` +
      rollOn(p) + (checks ? checkToken('rest', state.test.strength, checks) : '') +
      `<div class="card-top"><span class="role">${signOf(d.family)}${ROLE[d.role]}</span>${costTag(partCost(d), shown && E.working(p))}</div>` +
      `<div class="name">${esc(d.name)}${levelTag(p.lv)}</div>` +
      `<div class="nums"><span class="value">${value}</span>${sketch(p.id)}<span class="hearts" role="img" aria-label="${p.cond} of ${p.max} Condition" title="Condition">${hearts(p.cond, p.max)}</span></div>` +
      `<div class="text">${esc(d.text)}</div>` + changeLines(p) +
      (flags.length ? `<div class="flags">${flags.map(f => `<span class="flag ${f[0]}">${esc(f[1])}</span>`).join('')}</div>` : '') +
      `<div class="card-actions">${buttons(a => a.at === 'part' && a.uid === p.uid)}${testing && E.whyNot(state, p) ? `<span class="na">${esc(E.whyNot(state, p))}</span>` : ''}` +
      '</div></div>';
  }
  // A part you do not own: on a heap.
  function offerCard(rec, cond, actions, gone) {
    // A part you do not hold yet already has what its sign carries, and what is kept for its kind.
    const pd = D.PARTS[rec.id], held = {id: rec.id, bonus: 0, lv: E.level(state, rec.id), changes: E.keptChanges(state, rec.id), boon: state.way.boons[pd.family] || null};
    return `<div class="card ${pd.role}${gone ? ' gone' : ''}${lookOf(pd.family)}" data-card="${rec.id}"><div class="card-top"><span class="role">${signOf(pd.family)}${ROLE[pd.role]}</span>${costTag(partCost(pd))}</div><div class="name">${esc(pd.name)}${levelTag(held.lv)}</div>` +
      `<div class="nums"><span class="val">${E.baseValue(held)}</span>${sketch(rec.id)}<span class="hearts" role="img" aria-label="${cond} of ${pd.cond} Condition" title="Condition">${hearts(cond, pd.cond)}</span></div>` +
      `<div class="text">${esc(pd.text)}</div>${changeLines(held)}<div class="card-actions">${actions}</div></div>`;
  }
  // A boon's sentence is said once, beside its sign and a small card in its look, and not on every card that has it.
  const chip = (fam, size) => `<span class="chip${lookOf(fam)}">${glyph(fam, size)}${kindOn(fam) === 'twice' ? glyph(fam, size) : ''}</span>`;
  function boons() {
    const fams = Object.keys(state.way.boons);
    // Not on the sign screen, where the one just picked says its sentence itself.
    if (!fams.length || (!state.over && state.phase === 'sign')) return '';
    return `<div class="boons">${fams.map(f => `<div class="boon-row">${chip(f, 14)}<span>${esc(D.BOONS[state.way.boons[f]].text)}</span></div>`).join('')}</div>`;
  }
  function body() {
    const shown = state.parts.filter(p => p.shown), carried = state.parts.filter(p => !p.shown);
    let html = `<section class="zone"><h3>${mark('parts')}Your body <span class="count">showing ${shown.length} of ${E.slotsOf(state)}</span></h3>${boons()}<div class="row">${shown.map(partCard).join('')}</div></section>`;
    if (carried.length) html += `<section class="zone under"><h3>Carried <span class="count">no value or abilities</span></h3><div class="row">${carried.map(partCard).join('')}</div></section>`;
    return html;
  }
  function hand() {
    if (!state.doses.length) return '';
    let html = '<section class="zone hand"><h3>Doses</h3><div class="row">';
    state.doses.forEach((id, i) => {
      const d = D.DOSES[id], key = 'dose:' + i;
      const covered = id === 'insulation' && !state.over && state.phase === 'act' && E.turnStop(state);
      html += `<div class="card small dose"><div class="card-top"><span class="role">Dose</span>${costTag({load: 1}, true)}</div><div class="name">${esc(d.name)}</div><div class="text">${esc(d.text)}</div>` +
        `<div class="card-actions">${current[key] ? button(key) : covered ? 'Already protected this turn' : ''}</div></div>`;
    });
    return html + '</div></section>';
  }
  function nameBox() {
    const o = state.test.name, st = E.demandStatus(state);
    const missed = state.test.result && !state.test.result.pass;
    const word = missed ? ['bad', 'Test missed'] : st.failed ? ['bad', 'Not done'] : st.met ? ['good', 'Done'] : ['mute', 'Still open'];
    // Only with RULES.nameAsks on.
    return `<div class="label-box"><div class="eyebrow">The System asks</div>` +
      `<div class="cond"><b>It asks:</b> ${esc(D.DEMANDS[o.demand].text)} <span class="cost">+${R.askBonus} Credit</span> <span class="flag ${word[0]}">${word[1]}</span></div></div>`;
  }
  function turnStrip() {
    const t = state.test;
    let html = '<div class="turns">';
    for (let i = 0; i <= t.turns; i++) {
      const q = t.quotes[i];
      html += `<div class="turn${i === t.turn && state.phase === 'act' ? ' now' : ''}${q !== undefined ? ' done' : ''}"><span class="k">${i === 0 ? 'Start' : 'After turn ' + i}</span><span class="v">${q !== undefined ? q : '·'}</span></div>`;
    }
    return html + '</div>';
  }
  function lastBox() {
    const l = state.test.last;
    if (!l) return '';
    const detail = l.market.concat(l.check).map(esc).join(' ');
    if (!l.prices) return `<div class="last"><div class="eyebrow">Turn ${l.turn}</div><div>${detail}</div></div>`;
    const prices = l.prices.map(n => `<b class="${n < 0 ? 'loss' : n > 0 ? 'gain' : ''}">${signed(n)}</b>`).join(' ');
    const hits = l.hits.map(hit => hit.removed ? `<b>${esc(hit.name)} taken</b>` : hit.lost ? `${esc(hit.name)} <b>−${hit.lost} ◆</b>` : 'Stopped').join(' · ');
    return `<details class="last receipt"><summary><span class="eyebrow">Turn ${l.turn}</span> ${prices} · ${hits || 'No hit'}</summary><div>${detail}</div></details>`;
  }
  function resultLines(res) {
    return `<div class="result ${res.pass ? 'pass' : 'miss'}">${res.lines.map(l => `<div class="${esc(l.kind)}">${esc(l.text)}</div>`).join('')}</div>`;
  }
  // The score against the target, as a bar with the target marked on it.
  const gaugeMax = (q, target) => Math.max(target * 1.3, q * 1.08);
  function gauge(q, target) {
    const max = gaugeMax(q, target), pc = n => (Math.max(0, Math.min(n, max)) / max * 100).toFixed(1);
    return `<div class="gauge${q >= target ? ' ok' : ''}" data-q="${q}" data-target="${target}" data-max="${max}">` +
      `<div class="g-nums"><span class="q">${q}</span><span class="g-next"></span></div>` +
      `<div class="g-track"><i class="g-fill" style="width:${pc(q)}%"></i><i class="g-pre"></i><i class="g-mark" style="left:${pc(target)}%"><b>${target}</b></i></div></div>`;
  }
  const hiddenRoll = () => '<span class="concealed" aria-label="Hidden">?</span>';
  const checkToken = (cls = '', n = state.test.strength, count = 1) =>
    state.test.variant === 'harvest' ? `<span class="checktoken harvest ${cls}" aria-label="Harvest">${emblem('harvest')}</span>` :
    `<span class="checktoken${n > 1 ? ' heavy' : ''} ${cls}" aria-label="${count} × ${n} Condition">${count > 1 ? count + '×' : ''}−${n}<i class="heart on"></i></span>`;
  function turnMarket(t) {
    const visible = E.sees(state);
    if (t.variant === 'open') return visible ? 'Market rolls on the parts' : 'Market hidden';
    if (!visible) {
      const known = t.variant === 'falling' && t.previous !== null ? `Standing ${signed(t.previous)} · ` : '';
      return known + hiddenRoll().repeat(t.pair ? 2 : 1) + 'Market hidden';
    }
    if (!R.rollOnUsedPart) return esc(marketInfo());
    const end = rollToken(rollFace(), t.settled ? 'gone' : '');
    let dice = '';
    if (t.pair) {
      const low = t.pair.indexOf(Math.min(...t.pair));
      dice = t.pair.map((n, i) => rollToken(n, 'draw' + (i === low ? '' : ' discard'))).join('');
    } else if (t.variant === 'falling' && t.previous !== null) {
      dice = `Standing ${rollToken(t.previous, 'prior')}${rollToken(t.incoming, 'draw' + (t.incoming > t.previous ? ' discard' : ''))}`;
    }
    return (dice ? dice + '<span class="lands">→</span>' : '') + end + 'Market roll';
  }
  function turnChecks(t) {
    if (!E.sees(state)) return t.variant === 'pressure' ? checkToken() + 'Aim hidden' : hiddenRoll() + 'Check hidden';
    const list = aims();
    if (list.length > 1 && list[0].text === list[1].text && list[0].uid === null) return esc(list[0].text);
    if (list.length === 2 && list[0].uid != null && list[0].uid === list[1].uid) {
      return checkToken('', 1, 2) + esc(E.def(E.byUid(state, list[0].uid)).name);
    }
    return list.map(a => `<span class="aim">${a.uid != null ? checkToken() : ''}${esc(a.text)}</span>`).join('');
  }
  function practiceBoons() {
    const options = ['No boon', 'Double printed value', 'Checks cannot land', 'Acts twice', 'Bind to another part'];
    const select = (name, label, labels, active) => `<select name="${name}" aria-label="${label}">${labels.map((v,i) =>
      `<option value="${i}"${i === active ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
    return `<form class="practice-boon" method="get">
      <input type="hidden" name="try" value="harvest"><input type="hidden" name="deal" value="${state.seed}">
      ${select('gift','Practice boon',options,gift)} ${select('part','Apply to this part’s sign',state.parts.map(p => E.def(p).name),onPart)}
      <button class="btn small" type="submit">Apply</button></form>`;
  }
  const retry = () => `<div class="flow"><a class="btn primary" href="?try=${trial}&amp;deal=${state.seed}${gift ? `&amp;gift=${gift}&amp;part=${onPart}` : ''}">Retry with this body</a></div>`;
  function testStage() {
    const t = state.test, q = t.result ? t.result.quote : E.quote(state);
    let html = `<div class="test-head"><div><div class="eyebrow">Step ${state.step + 1}</div><h2>${t.variant ? emblem(t.variant) + D.TESTS[t.variant].name : mark('tests') + 'A test'}</h2></div>` +
      gauge(q, t.target) + '</div>';
    if (t.name) html += nameBox();
    if (state.phase === 'setup' && t.variant) html += `<div class="cue">${D.TESTS[t.variant].cue}</div>`;
    if (state.phase === 'setup' && trial === 'harvest') html += practiceBoons();
    if (state.phase === 'setup') return html + `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    html += turnStrip() + lastBox();
    if (state.phase === 'act') {
      const notes = t.receipt?.lines.slice(1).map(esc).join(' ') || '';
      html += `<div class="turnbox"><div class="eyebrow">Turn ${t.turn} of ${t.turns}</div>` +
        `<div class="prices">${turnMarket(t)}</div>` + (notes ? `<div class="cue">${notes}</div>` : '') +
        `<div class="checks">${turnChecks(t)}</div></div>`;
      html += `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    } else if (state.phase === 'result') {
      html += resultLines(t.result) + (trial ? retry() : `<div class="flow">${buttons(a => a.at === 'flow')}</div>`);
    }
    return html;
  }
  function bodyStage() {
    const b = E.bodyHere(state);
    let html = `<div class="eyebrow">Step ${state.step + 1} · on the road</div><h2>${mark('fallen')}One of your bodies</h2>`;
    if (b) {
      const plain = typeof b.name === 'string' ? b.name : typeof b.tag === 'string' ? b.tag : '';
      const tag = renderTag(b.tag) || esc(plain);
      const when = b.run == null ? '' : ` on run ${esc(b.run)}`;
      const why = typeof b.why === 'string' ? ' ' + esc(b.why) : '';
      html += `<div class="oldbody"><p class="rule">It ended here${when}.${why}</p><p class="rule">${tag ? `Its tag reads <b>${tag}</b>` : 'It has no tag.'}</p></div>`;
    }
    return html + `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
  }
  // What was said: the other voice's lines and your replies. A note is something that happened in between, and is not said by either.
  const said = lines => `<div class="talk">${lines.map(l => `<p class="${l.note ? 'note' : l.you ? 'you' : 'it'}">${l.you ? '<span class="who">You</span> ' : ''}${esc(l.text)}</p>`).join('')}</div>`;
  // A turning: one conversation. Everything of the other voice is here and nothing of the System's: no target, no check,
  // no pay, no bills. The voice is never named, and nothing says which way a reply belongs to or what it leads to.
  function turningStage() {
    const g = state.turning, replies = buttons(a => a.at === 'talk');
    return `<div class="eyebrow">${wording('sender')}</div>` + said(g.lines) + (replies ? `<div class="replies">${replies}</div>` : '') +
      `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
  }
  // The sign screen. Nothing on it but the signs, and no word until one is picked: then that boon's sentence, once.
  function signStage() {
    const g = state.sign;
    if (g.picked) return `<div class="signs">${chip(g.picked, 56).replace('class="chip', 'class="chip big')}</div><p class="prompt">${esc(D.BOONS[g.track].text)}</p>` +
      `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    return (R.boonToldAtPick ? `<p class="prompt">${esc(D.BOONS[g.track].text)}</p>` : '') +
      `<div class="signs">${g.signs.map(f => `<button class="btn sign-btn" data-key="sign:${E.FAMILY_IDS.indexOf(f)}" data-n="0">${glyph(f, 64)}</button>`).join('')}</div>`;
  }
  const wording = id => esc(E.line(id).text);
  // Separate symbols for the two senders and four tracks. Family signs
  // stay on the cards and assignment controls.
  const symbols = {
    close:'M6 6l12 12M18 6 6 18',
    reply:'M10 5 3 12l7 7M3 12h11q7 0 7 7',
    forward:'M3 12h17m-6-6 6 6-6 6',
    mask:'M3 5q9 4 18 0v7q-1 7-6 5l-3-3-3 3q-5 2-6-5ZM7 10l2 1m6 0 2-1',
    ghost:'M5 20V10a7 7 0 0 1 14 0v10l-4-3-3 3-3-3ZM9 10v2m6-2v2',
    glitch:'M4 8h13l-3-3m3 3-3 3M20 16H7l3-3m-3 3 3 3',
    occult:'M2 12q10-16 20 0-10 16-20 0Zm13 0a3 3 0 1 1-6 0 3 3 0 1 1 6 0',
    link:'M10 7l2-2a5 5 0 1 1 7 7l-2 2M7 10l-2 2a5 5 0 1 0 7 7l2-2m-5-2 6-6'
  };
  const symbol = key => `<svg class="channel-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[key]}"/></svg>`;
  function progress(c) {
    if (!c.talk.history.length && !c.talk.held.length) return '';
    const goal = c.talk.held.length ? 3 : 2;
    const tracks = E.TRACK_IDS.map((t,i) => {
      const earned = c.talk.held.includes(i);
      const label = wording(t+'.topic');
      const marks = earned ? '✓ Boon' : Array.from({length:goal},(_,j) =>
        `<i class="${j < c.talk.counts[i] ? 'filled' : ''}"></i>`).join('');
      const description = earned ? 'Boon earned' : c.talk.counts[i] + ' of ' + goal + ' exchanges';
      return `<div class="track${earned ? ' earned' : ''}" title="${description}">
        ${symbol(t)}${label}<span role="img" aria-label="${description}">${marks}</span></div>`;
    }).join('');
    return `<div class="tracks" role="group" aria-label="Boon progress">${tracks}</div>`;
  }
  function replies(p) {
    if (!p.open) return `<div class="message-actions">${buttons(a => ['read','later'].includes(a.type))}</div>`;
    const final = p.plan.length === p.replies.length + 1;
    let html = `<div class="composer"><div class="reply-head"><b>Reply ${p.replies.length+1} of ${p.plan.length}${final ? ' · Final choice' : ''}</b>
      ${buttons(a => a.type === 'later')}</div>`;
    for (const m of p.menu) {
      const a = Object.values(current).find(g => g[0].type === 'reply' && g[0].id === m.id)?.[0];
      if (!a) continue; // During a check animation the road is locked.
      const t = m.id === 'link' ? 'link' : E.TRACK_IDS[Number(String(m.id).split(':').pop())];
      const hint = t === 'link' ? 'Next opening' : !final ? '' :
        /\.[AB][12]$/.test(m.line.id) ? 'Earn boon' : 'Advance';
      html += `<button class="btn" data-key="${esc(a.key)}">${symbol(t)}${esc(a.label)}<span>${hint}</span>${symbol('forward')}</button>`;
    }
    return html + `<small>Only the final reply advances a track.${p.menu.some(m=>m.link) ? ' A connection changes the next opening instead.' : ''}</small></div>`;
  }
  function messages(c, won) {
    const rows = [], p = c.pending;
    let lastBody, lastSpeaker;
    function entry(speaker, body, text, {source, outcome, active} = {}) {
      if (body !== lastBody) {
        rows.push(`<div class="body-divider">${esc(body)}</div>`);
        lastBody = body;
        lastSpeaker = null;
      }
      const label = speaker === 'you' ? 'You' : mark(speaker) + (speaker === 'system' ? 'System assistant' : wording('sender'));
      const grouped = speaker === lastSpeaker && !source;
      rows.push(`<div class="message ${speaker}${grouped ? ' grouped' : ''}"${active ? ' id="question"' : ''}>
        ${grouped ? '' : '<b>'+label+'</b>'}
        <div class="message-text">${source ? '<small>'+esc(source)+'</small>' : ''}${esc(text)}</div>
        ${outcome ? '<strong>'+outcome+'</strong>' : ''}</div>`);
      lastSpeaker = speaker;
    }
    for (const m of state.way.inbox) entry(m.you ? 'you' : 'signal', 'Run ' + m.run, m.text);

    // Assistant positions refer to the transcript of opened questions and
    // replies. Insert them in place, including during a delayed exchange.
    const attempt = 'Body ' + c.body + (c.attempt > 1 ? ' · attempt ' + c.attempt : '');
    let exchange = 0, reply = 0;
    for (let i = 0; i <= c.transcript.length; i++) {
      for (const m of c.assistant) {
        if (m.position === i && visibleNotice(m)) entry('system', attempt, m.text);
      }
      const m = c.transcript[i];
      if (!m) break;
      const h = c.talk.history[exchange];
      if (!m.you) {
        const source = [m.sent !== m.body ? 'Sent in '+m.sent : '', (h || p)?.source?.text].filter(Boolean).join(' · ');
        entry('signal', m.body, (m.intro ? m.intro + ' · ' : '') + m.line.text, {source, active:!h});
        continue;
      }
      let outcome;
      if (h && ++reply === h.steps.length) {
        const track = E.TRACK_IDS[h.next];
        outcome = h.link ? symbol('link') + 'Connected · next opening' :
          symbol(track) + wording(track+'.topic') + (h.offer === null ? ' advanced' : ' · Boon earned');
        exchange++;
        reply = 0;
      }
      entry('you', m.body, m.line.text, {outcome});
    }
    if (p && !p.read && !won) {
      entry('signal', attempt, p.source.text, {source:p.sent !== attempt ? 'Sent in '+p.sent : ''});
    }
    if (won && p) rows.push(`<p class="message-note">You escaped with an ${p.read ? 'unfinished' : 'unread'} message from ${esc(p.sent)}.</p>`);
    if (!rows.length) return '<p class="message-note">No messages yet</p>';
    return `<div id="thread" role="log" aria-label="Messages" tabindex="0">${rows.join('')}</div>`;
  }
  function awards(c) {
    let html = '';
    for (const [track, t] of E.TRACK_IDS.entries()) {
      const choices = Object.values(current).map(g => g[0]).filter(a => a.type === 'assign' && a.track === track);
      if (!choices.length) continue;
      html += `<details class="award"><summary>${symbol(t)}Assign ${wording(t+'.topic')} · ${esc(D.BOONS[t].text)}</summary>
        <p>Choose a permanent sign. Only one matching part can be in view.</p>
        ${choices.map(a => {
          const f = E.FAMILY_IDS[a.i], parts = state.parts.filter(p => E.def(p).family === f).map(p => E.def(p).name);
          return `<button class="btn" data-key="${a.key}" aria-label="Assign to ${esc(D.SIGNS[f].shape)}">${glyph(f, 22)} ${esc(parts.join(', ') || D.SIGNS[f].shape)}</button>`;
        }).join('')}</details>`;
    }
    for (const [f,t] of Object.entries(c.assignments)) html += `<p>${glyph(f)} From the next test · ${esc(D.BOONS[t].text)}</p>`;
    return html;
  }
  const visibleNotice = m => m.id !== 'escape' && !m.id?.startsWith('wake.');
  const canChat = () => !trial && !state.practice && (Boolean(state.over) || (!state.turning && !state.sign));
  const unreadNotices = c => c.assistant.slice(state.noticesSeen || 0).filter(visibleNotice).length;
  // An incoming question can replace notices from the previous body.
  // Signal it even if the total unread count didn't increase.
  let lastUnread = 0, lastQuestion = false;
  function updateMessageAlert() {
    const badge = app.querySelector?.('.badge.unread');
    const count = Number(badge?.textContent || 0);
    const button = badge?.closest('.chat-button');
    const question = Boolean(button?.classList.contains('new-question'));
    if (count === lastUnread && question === lastQuestion) return;
    const alert = document.getElementById('message-alert');
    if (count > lastUnread || (question && !lastQuestion)) {
      badge.classList.add('arrived');
      if (alert) alert.textContent = button.getAttribute('aria-label');
    } else if (alert) alert.textContent = '';
    lastUnread = count;
    lastQuestion = question;
  }
  function chatButton() {
    if (!canChat()) return '';
    const c = state.way.channel, won = state.over?.win;
    const pending = !won && c.pending;
    const notices = won || chatOpen ? 0 : unreadNotices(c);
    const question = pending && !pending.read && !chatOpen;
    const count = notices + (question ? 1 : 0);
    let mode = '', label = 'Open messages', badge = '';
    if (pending) {
      mode = question ? ' can-reply new-question' : ' can-reply';
      label = question ? 'Reply to new message' : 'Reply to pending message';
    } else if (notices) mode = ' system-notice';
    if (notices) label += ' · ' + notices + (notices === 1 ? ' unread system notice' : ' unread system notices');
    if (count) badge = '<i class="badge unread" aria-hidden="true">'+count+'</i>';
    else if (!pending && !chatOpen && !won && Object.values(current).some(g => g[0].type === 'assign')) {
      badge = '<i class="badge ready" aria-hidden="true"></i>';
      label += ' · Boon available';
    }
    return `<button class="chat-button${mode}" data-ui="chat" aria-haspopup="dialog" aria-expanded="${chatOpen}" aria-controls="channel" aria-label="${label}" title="${label}">
      ${pending ? symbol('reply')+'Reply' : mark('signal')+'Messages'}${badge}</button>`;
  }
  // Opening the panel is the read action. Collapsing it leaves a draft
  // intact, independently of whether the player explicitly chose Later.
  function toggleChat() {
    if (!canChat()) return;
    chatOpen = !chatOpen;
    const c = state.way.channel;
    if (chatOpen && !state.over?.win) {
      const readAction = Object.values(current).find(g => g[0].type === 'read')?.[0];
      const unseen = unreadNotices(c);
      if (unseen) state.noticesSeen = c.assistant.length;
      if (readAction) {
        E.apply(state, readAction);
        saveChannel();
      } else if (unseen) write(SAVE, state);
    }
    render(false, chatOpen);
  }
  function bodyChannel() {
    if (!canChat()) return '';
    if (!chatOpen) return '<dialog id="channel"></dialog>';
    const c = state.way.channel, p = c.pending, won = state.over?.win;
    const status = p && !won && !p.open ? (p.read ? 'Reply pending' : '1 unread') : '';
    return `<dialog class="chat-window" id="channel" aria-labelledby="chat-title">
      <section class="channel">
      <div class="channel-title">${mark('signal')}<b id="chat-title">Messages</b>
        ${status ? '<span>'+status+'</span>' : ''}
        <button class="latest" data-ui="latest" hidden>Latest ↓</button>
        <button class="chat-close" data-ui="chat" aria-label="Close messages" autofocus>${symbol('close')}</button></div>
      ${messages(c, won)}${p && !won ? replies(p) : ''}
      ${progress(c)}${won ? '' : awards(c)}</section></dialog>`;
  }
  function stopStage() {
    const st = state.stop, th = st.thing;
    let html = `<div class="eyebrow">Step ${state.step + 1} · a stop</div>`;
    if (st.die) html += `<div class="rollbox">${die(st.die)}<span>You looked again and rolled ${st.die}.</span></div>`;
    if (th.kind === 'nothing') html += '<h2>Nothing here</h2>';
    const place = th.kind === 'supply' ? D.STOPS[th.id] : null;
    if (place) {
      let rule = place.text;
      if (th.parts && th.done) rule = 'You took a part.';
      if (th.id === 'desk' && !current.route) rule = `Pay off 1 Offload for ${place.repay} Credit.`;
      html += `<h2>${mark('stops')}${esc(place.name)}</h2><p class="rule">${esc(rule)}</p>`;
      if (th.id === 'certifier') html += `<p class="prompt">${th.done ? esc(th.result) : 'Choose one part below, or leave it.'}</p>`;
      if (th.parts && !th.done) {
        const n = state.parts.filter(p => p.shown).length, slots = E.slotsOf(state);
        if (!E.room(state)) html += `<p class="prompt">${NO_ROOM}</p>`;
        else if (n >= slots) html += `<p class="prompt">All ${slots} places are full. Carry a part and swap it in between tests.</p>`;
      }
      if (th.parts) html += `<div class="row">${th.parts.map((it, i) => offerCard(it, D.PARTS[it.id].cond - (it.worn ? 1 : 0), it.gone ? '<span class="na">Taken</span>' : current['get:' + i] ? button('get:' + i) : `<span class="na">${th.done || !E.canTake(state, it.id) ? '' : 'Not enough Credit'}</span>`, it.gone)).join('')}</div>`;
      if (th.offers) {
        html += '<div class="row">';
        th.offers.forEach((id, i) => {
          if (!id) return;
          html += `<div class="card small dose"><div class="card-top"><span class="role">Dose</span><span class="cost">costs 1 Load when used</span></div><div class="name">${esc(D.DOSES[id].name)}</div><div class="text">${esc(D.DOSES[id].text)}</div><div class="card-actions">${current['buy:' + i] ? button('buy:' + i) : `<span class="na">${th.done ? 'One a visit' : state.doses.length >= R.doseMax ? 'You hold all you can' : 'Not enough Credit'}</span>`}</div></div>`;
        });
        html += '</div>';
      }
      if (th.id === 'clinic') html += `<p class="prompt">${!state.parts.some(p => p.cond < p.max) ? 'Nothing needs healing.' : state.credit < place.price ? 'You have no Credit for it.' : 'Use Heal on a part below.'}</p>`;
    }
    if (state.route) html += `<p class="prompt">${esc(E.routeNotice(state))}</p>`;
    // A look or a pay-off you cannot pay for still shows, greyed, so its price is never a mystery.
    const broke = E.isOpen(state, 'look') && st.looks < R.looks && !current.look;
    const owed = place && place.pays && state.bills[place.pays] > 0 && !current['repay:' + place.pays];
    const own = buttons(a => a.at === 'stop') + (owed ? `<button class="btn" disabled>Pay off 1 ${E.BILL_NAMES[place.pays]} <span class="cost">${place.repay} Credit</span></button>` : '');
    return html + (own ? `<div class="flow">${own}</div>` : '') +
      `<div class="flow">${broke ? `<button class="btn" disabled>Look again <span class="cost">${R.lookPrice} Credit</span></button>` : ''}${buttons(a => a.at === 'flow')}</div>`;
  }
  const winStage = () => `<div class="winscreen">${mark('you')}<p>You are out.</p>
    ${state.test?.result ? `<div class="final-value">${esc(D.TESTS[state.test.variant]?.name ?? "Final value")} <strong>${state.test.result.quote} / ${state.test.result.target}</strong></div>` : ''}
    ${chatButton()}<button class="btn quiet" data-ui="panel">${mark('map')}What you know</button><button class="btn primary" data-ui="newgame">New game</button>
    <a class="run-log" href="log.html" target="_blank" rel="noopener">Review run ↗</a>${trace()}</div>`;
  function endStage() {
    const o = state.over, result = state.test && state.test.result ? resultLines(state.test.result) : '';
    if (trial) return `<h2>${esc(o.why)}</h2>${result}${retry()}`;
    // A completed legacy save may still show the previous return ending.
    let html = `<div class="end loss"><div class="eyebrow">Run ${state.run} · ${o.kind === 'harvest' ? 'the last test passed' : 'stopped at step ' + (o.step + 1)}</div><h2>${esc(o.why)}</h2>${result}`;
    if (state.labels.length) {
      html += '<h3>What the System called you</h3><ul class="notes">';
      for (const l of state.labels) html += `<li><b>Step ${l.step + 1}:</b> ${esc(l.title)}${l.met ? ' <span class="flag good">did what it asked</span>' : ''}</li>`;
      html += '</ul>';
    }
    if (!o.nobody) html += `<p class="rule">Your body stays on the road, at step ${o.step + 1}.</p>`;
    return html + `<div class="flow"><button class="btn primary" data-ui="new">New run</button></div></div>`;
  }
  let logOpen = false;
  function log() {
    const lines = state.log.slice(-80);
    return `<details class="logfold"${logOpen ? ' open' : ''}><summary>What happened</summary><div class="log" id="log">${lines.map(l => `<div class="line ${esc(l.kind)}">${esc(l.text)}</div>`).join('')}</div></details>`;
  }
  function closeMap() {
    if (changedElsewhere()) return;
    panel = false;
    render();
    app.querySelector?.('[data-ui="panel"]')?.focus({preventScroll:true});
  }

  // The bond is drawn, not written: a line over the row from one bound card to the other.
  function drawBonds() {
    if (typeof document.querySelector !== 'function') return;
    const main = document.querySelector('main'), old = document.querySelector('svg.bonds');
    if (old) old.remove();
    if (!main) return;
    const box = main.getBoundingClientRect(), done = [], lines = [];
    for (const card of main.querySelectorAll('[data-bond]')) {
      const other = main.querySelector(`[data-part="${card.dataset.bond}"]`);
      if (!other || done.includes(card.dataset.part)) continue;
      done.push(card.dataset.bond);
      const a = card.getBoundingClientRect(), b = other.getBoundingClientRect();
      const x1 = a.left + a.width / 2 - box.left, y1 = a.top - box.top, x2 = b.left + b.width / 2 - box.left, y2 = b.top - box.top;
      lines.push(`<path d="M${x1} ${y1} C${x1} ${y1 - 26} ${x2} ${y2 - 26} ${x2} ${y2}"/><circle cx="${x1}" cy="${y1}" r="4.5"/><circle cx="${x2}" cy="${y2}" r="4.5"/>`);
    }
    if (lines.length) main.insertAdjacentHTML('beforeend', `<svg class="bonds" width="${box.width}" height="${main.scrollHeight}" aria-hidden="true">${lines.join('')}</svg>`);
  }
  // moved: straight after a move, so what it did may be animated once. A reload or a sheet opening animates nothing.
  function render(moved, resumeReply = false) {
    const previous = app.querySelector?.('#thread'), reading = previous?.scrollTop;
    const wasOpen = app.querySelector?.('.chat-window[open]');
    fresh = Boolean(moved);
    current = {};
    if (!after) for (const a of E.legalActions(state)) (current[a.key] = current[a.key] || []).push(a);
    if (picking && !current[picking]) picking = null;
    if (!picking) picked = null;
    let stage;
    const signing = !state.over && state.phase === 'sign';
    if (state.over) stage = endStage();
    else if (signing) stage = signStage();
    else if (state.phase === 'turning') stage = turningStage();
    else if (state.phase === 'body') stage = bodyStage();
    else if (state.phase === 'stop') stage = stopStage();
    else stage = testStage();
    const PICK = {hold: 'Choose the part to heal.', aim: 'Choose where the check lands.', swap: 'Choose the part it replaces.', transit: 'Choose the part it replaces.', act: 'Choose the part to destroy.', dose: 'Choose the part to heal.', bind: 'Choose the part it binds to.'};
    const pickBar = picking ? `<div class="pickbar">${picked !== null ? 'Choose the second part.' : PICK[current[picking][0].type] || 'Choose a part.'} <button class="btn quiet" data-ui="cancel">Cancel</button></div>` : '';
    // At a turning the System's strip is not drawn: no Credit, no bills. Its name for you stays.
    const away = !state.over && state.phase === 'turning';
    const sheet = panel ? knowledge.html(state, panel, esc, emblem) : '';
    // The sign screen is a screen of its own: the signs and your body, and nothing of the road, the System or the log.
    // It comes in after a yes with a short animation.
    if (!trial && state.over && state.over.win) app.innerHTML = winStage() + bodyChannel() + sheet;
    else if (signing) app.innerHTML = header() + (dev ? devBar() : '') + (SHOW ? showLine() : '') + `<div class="cols solo"><main>${nameRow(fx('look').length > 0 && Boolean(state.name.own))}<section class="stage sign${fx('accept').length ? ' arrive' : ''}">${stage}</section>${pickBar}${body()}</main></div>` + sheet;
    else app.innerHTML = header() + (dev ? devBar() : '') + path() + (away ? '' : status()) + (SHOW ? showLine() : '') +
      `<div class="cols road"><div class="scene"><section class="stage${away ? ' voice' : ''}">${stage}</section></div><aside><div class="identity">${chatButton()}${nameRow()}</div>${log()}</aside><main>${pickBar}${body()}${hand()}</main></div>` + sheet + bodyChannel();
    const map = app.querySelector?.('.knowledge');
    if (map) knowledge.mount(map, closeMap, keys => {
      if (changedElsewhere()) return;
      const k = readKnown();
      knowledge.readClues(k, keys);
      write(KNOWN, k);
      return true;
    });
    updateMessageAlert();
    const chat = app.querySelector?.('.chat-window');
    if (chat) {
      chat.oncancel = e => {
        e.preventDefault();
        if (!changedElsewhere()) toggleChat();
      };
      chat.showModal();
    } else if (wasOpen) app.querySelector('.chat-button')?.focus({preventScroll:true});
    const thread = app.querySelector?.('#thread');
    if (thread) {
      // Keep the reader's place on unrelated game moves. New messages
      // and sent replies follow the conversation to the bottom.
      thread.scrollTop = previous && previous.innerHTML === thread.innerHTML ? reading : thread.scrollHeight;
      // A saved question may be several notices above a resumed draft.
      if ((resumeReply || !previous) && !state.over?.win && state.way.channel.pending?.open) {
        const question = thread.querySelector('#question');
        if (question && question.offsetTop < thread.scrollTop) {
          const divider = question.previousElementSibling;
          thread.scrollTop = (divider?.classList.contains('body-divider') ? divider : question).offsetTop - 20;
        }
      }
      const latest = app.querySelector('.latest');
      thread.onscroll = () => {
        thread.classList.toggle('earlier', thread.scrollTop > 4);
        latest.hidden = thread.scrollHeight - thread.clientHeight - thread.scrollTop < 12;
      };
      thread.onscroll();
    }
    const box = document.getElementById('log');
    if (box) box.scrollTop = box.scrollHeight;
    const road = app.querySelector?.('.path'), here = road?.querySelector('.here');
    if (here && road.scrollWidth > road.clientWidth) road.scrollLeft = Math.max(0, here.offsetLeft - road.offsetLeft - 12);
    drawBonds();
    if (app.classList) { app.classList.remove('late', 'rolled'); if (fresh) showMoves(); }
    fresh = false;
  }
  if (app.style) app.style.setProperty('--fx', `${R.acceptMs}ms`);
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', drawBonds);

  // Pointing at a part's use, or at Hold, shows where the roll would go.
  function rollPoint(e) {
    const b = e.target.closest && e.target.closest('[data-key]'), k = b ? b.dataset.key : '';
    const uid = /^(work|act):/.test(k) ? k.split(':')[1] : null;
    app.querySelectorAll('.roll-here').forEach(c => c.classList.remove('roll-here'));
    app.classList.toggle('roll-away', uid !== null);
    app.classList.toggle('roll-stay', k === 'hold');
    if (uid !== null) { const c = app.querySelector(`[data-part="${uid}"]`); if (c) c.classList.add('roll-here'); }
    const t = state.test;
    if (showing() && t.variant === 'open' && !t.settled && t.mod) {
      for (const token of app.querySelectorAll('.card > .field')) {
        const cardUid = Number(token.parentElement.dataset.part);
        const n = E.fieldRoll(t, cardUid, uid === null ? t.aim : Number(uid));
        token.textContent = signed(n);
        token.className = 'rolltoken field ' + (n > 0 ? 'up' : n < 0 ? 'down' : 'flat');
      }
    }
    const card = picking && e.target.closest?.('[data-pick]');
    const choice = card && pickFrom().find(a => String(pickOf(a)) === card.dataset.pick);
    foresee(b, choice);
  }
  // The score a button leads to, drawn on the bar while you point at it. Never while the roll and the aim are hidden.
  function foresee(b, choice) {
    const g = app.querySelector('.gauge');
    if (!g) return;
    const pre = g.querySelector('.g-pre'), next = g.querySelector('.g-next');
    pre.style.width = '0'; next.textContent = ''; g.classList.remove('to-ok', 'to-miss');
    if (!showing()) return;
    const a = choice || (b && current[b.dataset.key]?.[Number(b.dataset.n || 0)]);
    if (!a || (a.pick && (!choice || (a.heal?.length > 1 && picked === null))) ||
        !['work', 'act', 'hold', 'dose', 'end-turn'].includes(a.type)) return;
    let to;
    try {
      const turn = state.test.turn;
      const sim = E.apply(E.clone(state), a);
      // After commitment forecast the check assuming no optional responses.
      if (!sim.over && sim.phase === 'act' && sim.test.played) E.apply(sim, {type: 'end-turn'});
      const t = sim.test;
      to = t.result ? t.result.quote : t.quotes[turn] !== undefined ? t.quotes[turn] : E.quote(sim);
    } catch (err) { return; }
    const q = Number(g.dataset.q), target = Number(g.dataset.target), max = Number(g.dataset.max), pc = n => Math.max(0, Math.min(n, max)) / max * 100;
    if (to === q) return;
    pre.style.left = pc(Math.min(q, to)) + '%'; pre.style.width = Math.abs(pc(to) - pc(q)) + '%';
    next.textContent = '→ ' + to;
    g.classList.add(to >= target ? 'to-ok' : 'to-miss');
  }
  // The real value stays in the card for layout and accessibility. Only
  // the temporary counter moves, and it disappears with the card on redraw.
  function showValueChanges(prior, moves) {
    if (!prior || state.over) return;
    for (const p of state.parts) {
      const uid = p.uid, from = prior.get(uid);
      if (from === undefined || !E.counts(state, p)) continue;
      const delta = cardValue(p) - from;
      if (!delta) continue;
      const value = app.querySelector(`[data-part="${uid}"] .val`);
      if (!value) continue;
      // Let the flying roll clear this number before showing the net change.
      const delay = moves.some(x => x.kind === 'roll' && x.uid === uid) ? 680 : 0;
      const counter = document.createElement('span');
      counter.className = delta < 0 ? 'value-change decrease' : 'value-change';
      counter.setAttribute('aria-hidden', 'true');
      counter.dataset.change = delta < 0 ? '−' + Math.abs(delta) : signed(delta);
      counter.style.setProperty('--change-delay', delay + 'ms');
      counter.textContent = from;
      value.after(counter);
      const pulse = counter.animate([
        {transform:'scale(1)', color:'var(--ink)'},
        {transform:'scale(1.32)', color:'var(--change-color)', offset:.26},
        {transform:'scale(1)', color:'var(--change-color)', offset:.65},
        {transform:'scale(1)', color:'var(--ink)'}
      ], {duration:760, delay, easing:'ease-out'});
      function count() {
        if (!counter.isConnected) return;
        const progress = Math.max(0, Math.min(1, (pulse.currentTime - delay) / 340));
        const n = String(Math.round(from + delta * progress));
        if (counter.textContent !== n) counter.textContent = n;
        if (progress < 1) requestAnimationFrame(count);
      }
      requestAnimationFrame(count);
      pulse.onfinish = () => counter.remove();
    }
  }
  // After a move: the roll goes to the part it landed on, then the check to the part it hit, then the next roll is rolled.
  function showMoves() {
    if (!canShow() || !inTest() && !(state.test && state.test.result)) return;
    const rolls = fx('roll'), checks = fx('check'), turned = fx('turn').length > 0, reroll = fx('reroll').length > 0;
    if (!rolls.length && !checks.length && !turned && !reroll) return;
    const from = app.querySelector('.turnbox') || app.querySelector('.turns');
    if (!from) return;
    const f = from.getBoundingClientRect();
    let at = 0;
    const fly = (html, cls, card, toSel, start, hit) => {
      const dest = card && (card.querySelector(toSel) || card), d = dest ? dest.getBoundingClientRect() : null;
      const el = document.createElement('span');
      el.className = cls + ' fly'; el.innerHTML = html;
      el.style.left = (f.left + 14) + 'px'; el.style.top = (f.top + 22) + 'px';
      document.body.appendChild(el);
      const dx = d ? d.left + d.width / 2 - f.left - 28 : 60, dy = d ? d.top - f.top - 26 : 0;
      const frames = hit === false
        ? [{transform: 'translate(0,0)', opacity: 1}, {transform: `translate(${dx}px,${dy}px) scale(1.25)`, opacity: 1, offset: .55}, {transform: `translate(${dx + 46}px,${dy - 34}px) scale(.8)`, opacity: 0}]
        : [{transform: 'translate(0,0)', opacity: 1}, {transform: `translate(${dx}px,${dy}px) scale(1.5)`, opacity: 1, offset: .45}, {transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 1, offset: .6}, {transform: `translate(${dx}px,${dy}px) scale(1)`, opacity: 0}];
      el.animate(frames, {duration: 900, delay: start, easing: 'ease-in-out', fill: 'both'}).onfinish = () => el.remove();
      if (card) card.animate([{transform: 'none'}, {transform: hit === false ? 'scale(1.03)' : 'translateY(4px)'}, {transform: 'none'}], {duration: 260, delay: start + 400});
    };
    for (const roll of rolls) {
      const n = roll.n;
      fly((n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n), 'rolltoken ' + (n > 0 ? 'up' : n < 0 ? 'down' : 'flat'), app.querySelector(`[data-part="${roll.uid}"]`), '.value', at);
    }
    if (rolls.length) at += 650;
    const lost = new Map();
    for (const [i, check] of checks.entries()) {
      const card = check.uid === null ? null : app.querySelector(`[data-part="${check.uid}"]`), start = at + i * 100;
      if (state.test.variant === 'harvest') {
        fly(emblem('harvest'), 'checktoken harvest', card, '.name', start, check.hit);
        if (card && check.removed) card.animate([{opacity:1}, {opacity:0, transform:'translateY(-12px)'}],
          {duration:320, delay:start+460, fill:'forwards'});
      } else fly(`−${check.n}<i class="heart on"></i>`, 'checktoken', card, '.hearts', start, check.hit);
      if (!card || !check.hit || check.removed) continue;
      const hearts = [...card.querySelectorAll(after ? '.hearts .heart.on' : '.hearts .heart:not(.on)')];
      if (after) hearts.reverse();
      const skip = lost.get(check.uid) || 0;
      for (const heart of hearts.slice(skip, skip + check.lost)) {
        heart.animate([{transform: 'rotate(45deg) scale(1)'}, {transform: 'rotate(45deg) scale(1.9)', background: '#b3402e'}, {transform: 'rotate(45deg) scale(1)'}], {duration: 520, delay: start + 400});
      }
      lost.set(check.uid, skip + check.lost);
    }
    if (checks.length) at += 650;
    const wait = at ? at + 250 : 0;
    app.style.setProperty('--late', wait + 'ms');
    app.classList.add('late');
    // Roll the visible dice together. The real faces live in the engine, never in the animation.
    const t = state.test;
    if (!(turned || reroll) || !showing()) { app.classList.add('rolled'); return; }
    const selector = t.variant === 'open' ? '.card .field' : t.pair || t.previous !== null ? '.turnbox .draw' : '.turnbox .rolltoken';
    const dice = [...app.querySelectorAll(selector)];
    if (t.variant === 'stress' && turned) dice.push(...app.querySelectorAll('.turnbox .checktoken'));
    if (!dice.length) { app.classList.add('rolled'); return; }
    const ends = dice.map(el => ({el, html: el.innerHTML, cls: el.className, hit: el.classList.contains('checktoken')}));
    let frame = 0;
    const spin = () => {
      if (!dice[0].isConnected) return;
      const done = frame++ >= 14;
      for (const {el, html, cls, hit} of ends) {
        if (done) { el.innerHTML = html; el.className = cls; continue; }
        const faces = hit ? D.TESTS.stress.hits : t.variant === 'open' ? D.TESTS.open.faces : R.marketFaces;
        const v = faces[Math.floor(Math.random() * faces.length)];
        el.innerHTML = hit ? `−${v}<i class="heart on"></i>` : signed(v);
        el.className = hit ? 'checktoken spin' : 'rolltoken spin ' + (v > 0 ? 'up' : v < 0 ? 'down' : 'flat');
      }
      if (done) app.classList.add('rolled');
      else setTimeout(spin, 60 + frame * 9);
    };
    setTimeout(spin, wait);
  }
  if (typeof app.addEventListener === 'function') { app.addEventListener('mouseover', rollPoint); app.addEventListener('focusin', rollPoint); }

  if (typeof app.addEventListener === 'function') app.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('logfold')) { logOpen = e.target.open; const box = document.getElementById('log'); if (box) box.scrollTop = box.scrollHeight; } }, true);

  const FATAL = 'That would end the run. Do it anyway?';
  app.addEventListener('click', e => {
    if (after || changedElsewhere()) return;
    // The dialog has no padding. Only a click on its backdrop targets it directly.
    if (chatOpen && e.target.id === 'channel') return toggleChat();
    const ui = e.target.closest('[data-ui]'), key = e.target.closest('[data-key]'), pk = e.target.closest('[data-pick]');
    if (key && current[key.dataset.key]) {
      const g = current[key.dataset.key];
      if (g[0].pick && key.dataset.n === undefined) { picking = picking === key.dataset.key ? null : key.dataset.key; picked = null; return render(); }
      const a = g[Number(key.dataset.n || 0)];
      if (a.at === 'channel' && e.detail > 1) return;
      if (a.fatal && (!confirm(FATAL) || changedElsewhere())) return;
      return dispatch(a);
    }
    if (pk && picking && current[picking]) {
      const a = pickFrom().find(x => String(pickOf(x)) === pk.dataset.pick);
      if (a && a.heal && a.heal.length > 1 && picked === null) { picked = a.heal[0]; return render(); }
      if (a && a.fatal && (!confirm(FATAL) || changedElsewhere())) return;
      if (a) return dispatch(a);
    }
    if (ui) {
      const cmd = ui.dataset.ui;
      if (cmd === 'close') return closeMap();
      if (cmd === 'chat') return toggleChat();
      if (cmd === 'latest') {
        const thread = app.querySelector?.('#thread');
        thread.scrollTop = thread.scrollHeight;
        return;
      }
      if (cmd === 'jump') {
        if (!state.over) { state = E.giveUp(state); sync(); }
        if (state.way.channel.pending) return render();
        return start(undefined, null, state, Number(ui.dataset.i));
      }
      if (cmd === 'new') {
        if (!state.over) {
          if (!confirm(state.step || state.test?.result ? 'Stop this run and leave a body here?' : 'Stop this run here and start another?') || changedElsewhere()) return;
          state = E.giveUp(state);
          sync();
          if (!state.over.nobody) return render();
        }
        return start(undefined, null, state);
      }
      // Dev shortcuts. They change the saved run directly and are for testing only.
      if (['dev-bill','dev-credit'].includes(cmd) && !state.over && state.devFrom === undefined)
        state.devFrom = state.step + (state.test?.result ? 1 : 0);
      if (cmd === 'dev-bill' && !state.over) { const b = ui.dataset.b; state.bills[b] = Math.max(state.bills[b], R.billActsAt); if (!state.seen.includes('bill:' + b)) state.seen.push('bill:' + b); sync(); }
      if (cmd === 'dev-credit' && !state.over) { state.credit += 5; sync(); }
      if (cmd === 'dev-count') { state.way.count = {}; sync(); }
      if (cmd === 'newgame') {
        for (const name of [SAVE, KNOWN, BODIES, KEPT, WAY]) localStorage.removeItem(name);
        panel = false;
        return start();
      }
      if (cmd === 'panel') {
        panel = readKnown();
        knowledge.remember(panel, state);
        panel.fresh = panel.recent?.length || 0; // Older saves had a count without keys.
        write(KNOWN, panel);
      }
      if (cmd === 'cancel') { picking = null; picked = null; }
      if (cmd === 'dev') { dev = !dev; try { localStorage.setItem(DEVKEY, dev ? 'on' : 'off'); } catch (e) { /* blocked storage: the setting lasts until reload */ } }
      if (cmd === 'forget' && confirm('Forget everything you know, every body you left and the big test log?') && !changedElsewhere()) {
        for (const name of [SAVE, KNOWN, BODIES, KEPT, WAY, L.KEY]) localStorage.removeItem(name);
        panel = false;
        return start();
      }
      render();
    }
  });

  const asked = params.get('seed');
  const saved = read(SAVE, null);
  const seeded = asked !== null && asked !== '' && !Number.isNaN(Number(asked));
  if (trial) {
    const deal = params.get('deal');
    const reuse = /^[0-9]{1,9}$/.test(deal);
    const seed = reuse ? Number(deal) : Math.floor(Math.random() * 5e8);
    state = E.practice(seed, trial, Math.floor(Math.random() * 5e8), E.TRACK_IDS[gift - 1], onPart);
    render();
  } else if (seeded || GIVEN) start(seeded ? Number(asked) : undefined, GIVEN);
  else if (saved && saved.version === 50) {
    saved.way ??= read(WAY, null);
    const legacy = !saved.way?.channel || Boolean(saved.way.channel.tip);
    state = E.resume(saved);
    if (legacy) {
      write(WAY, state.way);
      write(SAVE, state);
    }
    L.record(state);
    render();
  } else start();
})();
