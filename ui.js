/* Game Prototype · six big tests · the screen. Draws the state and turns clicks into engine actions.
   The optional Body channel shares a save with the road. Practice has neither messages nor awards. */
(function () {
  'use strict';
  const D = window.PLEB_DATA, E = window.PLEB_ENGINE, L = window.PLEB_LOG, R = D.RULES;
  const knowledge = typeof module !== 'undefined' ? require('./knowledge.js') : window.PLEB_KNOWLEDGE;
  const clarity = window.PLEB_CLARITY;
  const journal = window.PLEB_JOURNAL;
  const encounters = window.PLEB_ENCOUNTERS;
  const discovery = window.PLEB_DISCOVERY;
  let assistantTurn, roadTurn, assignedSign, assignment, observedTopic;
  const families = window.PLEB_FAMILIES;
  let learned = {};
  const knows = family => !families || (!state.practice && families.known(learned, family));
  let revealed = new Set();
  const SAVE = L.SAVE, KNOWN = L.PREFIX + 'known', BODIES = L.PREFIX + 'bodies', KEPT = L.PREFIX + 'kept', WAY = L.PREFIX + 'way';
  const opening = window.PLEB_OPENING;
  const SETTINGS = L.PREFIX + 'settings';
  let title, replacing, preferences, skipOpening = false, temporary = false;
  const memory = new Map();
  const params = new URLSearchParams(location.search);
  // For testing. ?all=1: replacement from the first stop, old bodies open on the first visit.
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
  if (discovery) app.addEventListener('inspect-source',e=>{ observedTopic=e.detail; });
  let state = null, picking = null, picked = null, panel = false, meterLink = null, current = {};
  let dismissedResult;
  let chatOpen = false, lesson = null, replay = null;
  // The Dev button's setting outlives "forget everything". ?dev=1 only decides it where the button has never been pressed.
  const DEVKEY = L.PREFIX + 'dev';
  let dev = !trial && (() => { try { const v = localStorage.getItem(DEVKEY); return v === null ? params.get('dev') === '1' : v === 'on'; } catch (e) { return params.get('dev') === '1'; } })();

  const esc = v => String(v).replace(/[&<>"']/g, c => ({'&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'}[c]));
  const signed = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  const targetOf = a => (a.target !== undefined ? a.target : a.uid);
  const die = n => `<span class="die">${n}</span>`;
  const roleName = role => clarity ? clarity.roleVerb(role) :
    ({producer:'Producer',defender:'Defender',support:'Support'})[role];
  const BILLS = ['debt', 'offload', 'load'];
  // ---------- saving
  const read = (key, empty) => { if (trial) return empty; if (temporary) return memory.get(key) ?? empty; try { return JSON.parse(localStorage.getItem(key)) || empty; } catch (e) { return empty; } };
  // The run snapshot includes its draft. Do not let a stale tab overwrite
  // a newer menu or undo a completed exchange with a click on an old button.
  function storedRun() {
    if (!trial && !temporary) try { return localStorage.getItem(SAVE); } catch { /* unavailable */ }
  }
  let lastSave = storedRun(), unsavedKnowledge;
  function write(key, value) {
    if (trial) return;
    if (temporary) return memory.set(key,E.clone(value));
    try {
      const raw = JSON.stringify(value);
      localStorage.setItem(key, raw);
      if (key === SAVE) lastSave = raw;
      if (key === KNOWN) unsavedKnowledge = null;
    } catch { if (window.PLEB_JOURNEY && key === KNOWN) unsavedKnowledge = value; }
  }
  function changedElsewhere() {
    if (temporary || title) return false;
    const raw = storedRun();
    if (opening && !trial) {
      const latest = opening.inspect();
      if (!latest.run) { showTitle(); return true; }
      if (raw !== lastSave) { resumeGame(latest); return true; }
    }
    if (!raw || raw === lastSave) return false;
    const newer = read(SAVE, null);
    if (newer?.version !== 50) return false;
    lastSave = raw;
    replay = lesson = null;
    state = E.resume(newer);
    if (encounters || state.over?.win) chatOpen = false;
    picking = picked = null;
    panel = false;
    render();
    return true;
  }
  const readKnown = () => Object.assign({runs: 0, met: 0, fresh: 0, seen: {}}, unsavedKnowledge || read(KNOWN, {}));
  // The run in the browser is the one copy of the road: bodies, what has been met, and how many runs have ended.
  function sync(announce = true, notes) {
    L.observe(state);
    if (trial) {
      if (state.test?.result || state.over) L.record(state, practiceId);
      return;
    }
    if (state.over?.win) chatOpen = false;
    if (journal && state.over) journal.leaveTag(state, window.PLEB_VIEW?.crossingPosition?.());
    if (state.over || state.test?.result || state.step > 0) delete state.intro;
    const k = notes || readKnown();
    const knownFamilies = families?.recognised(k);
    knowledge.remember(k, state, announce);
    // Only a live move or a new body can announce a sign. Loading a save
    // restores the same knowledge without replaying its discoveries.
    if (families) revealed = new Set(families.recognised(k).filter(f => !knownFamilies.includes(f)));
    if (!journal) knowledge.settle(k, state);
    k.met = Math.max(k.met, state.met);
    if (state.over && !state.counted) { if (!state.over.nobody) k.runs = Math.max(k.runs, state.run); state.counted = true; }
    if (opening && state.over?.kind === 'fall' && !state.test?.result) k.unscoredFall = true;
    if (opening && state.opening) k.opening = {...state.opening};
    write(KNOWN, k);
    write(BODIES, state.bodies);
    write(KEPT, state.kept);
    write(WAY, state.way);
    write(SAVE, state);
    if (!temporary && state.test?.variant && (state.test.result || state.over)) L.record(state);
  }
  function start({seed, given, previous, offer, intro = false}) {
    chatOpen = false;
    // During a wake the active run is authoritative, including when an old
    // save has no separate way, bodies or known key, or storage is full.
    const k = readKnown(), way = previous?.way ?? read(WAY, null);
    if (journal && previous?.over) journal.leaveTag(previous);
    const runs = previous ? previous.run - Number(Boolean(previous.over?.nobody)) : k.runs;
    const bodies = previous?.bodies ?? read(BODIES, []), kept = previous?.kept ?? read(KEPT, {});
    const deal = seed ?? Math.floor(Math.random() * 1e9);
    state = E.newRun(deal, {
      bodies, kept, opening:previous?.opening,
      way: given ? E.wayWith(way, given) : way, legacyWay: Boolean(way), runs,
      families: families ? families.recognised(k) : Object.keys(k.families || {}), met: previous?.met ?? k.met, all: ALL
    });
    journal?.approach(state);
    if (seed !== undefined || given || ALL || offer !== undefined) state.devFrom = 0;
    if (offer !== undefined) E.offerNow(state, offer);
    if (!window.PLEB_GUIDE && intro && !previous && !way && !runs && !state.bodies.length && !Object.keys(k.seen).length) state.intro = 'wake';
    picking = picked = null;
    sync(Boolean(previous), k);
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
  function recordConversation(exchange) {
    const k = readKnown();
    if (encounters) encounters.watch(state,k,() => exchange(k));
    else exchange(k);
    write(KNOWN,k);
    if (encounters) learned = k;
  }
  function applyChannel(action) {
    recordConversation(k => {
      E.apply(state,action);
      if (action.type === 'reply') {
        const next = window.PLEB_CONNECTED?.followup(state.way.channel);
        if (next) E.apply(state,next);
      }
      if (encounters && !state.way.channel.connected && (action.type === 'read' || action.type === 'reply')) k.lastSpeaker = 'signal';
      if (encounters && !state.way.channel.connected && action.type === 'reply') encounters.respond(k,state);
      knowledge.remember(k,state,true);
    });
    write(WAY, state.way);
    write(SAVE, state);
  }
  // A boon can arrive before the player recognises any signs. Use one
  // familiar part as the target without listing its undiscovered relatives.
  function representativeId(family) {
    const here = state.parts.find(p => E.def(p).family === family);
    const id = here?.id || Object.keys(state.way.count).find(id =>
      D.PARTS[id]?.family === family && (state.way.count[id].taken || state.way.count[id].offered));
    return id;
  }
  const representative = f => D.PARTS[representativeId(f)]?.name;
  const assignmentIcon = id => id ? window.PLEB_ICON(id,'assignment-part') : '';
  function confirmAssignment(a) {
    const f = E.FAMILY_IDS[a.i], track = wording(E.TRACK_IDS[a.track] + '.topic');
    const target = knows(f) ? 'the ' + (discovery ? f+' family · ' : '') + D.SIGNS[f].shape + ' sign' : discovery ? 'this family' : 'the family of ' + representative(f);
    const lines = [`Permanently assign ${track} to ${target}?`,
      'This applies to the entire family in every future body. Only one matching part can be in view.'];
    const preview = E.assignmentPreview(state, a);
    if (!preview) lines.push('Starts with the next body.');
    else {
      lines.push(state.test ? 'Starts at the next step. This preview uses your current parts.' : 'Applies immediately.');
      if (preview.displaced.length) lines.push('Parts moving to reserve · ' + preview.displaced.join(', ') + '.');
      if (preview.uncertified.length) lines.push('Certification lost · ' + preview.uncertified.join(', ') + '.');
      if (preview.carried > R.carryMax) lines.push(`You would carry ${preview.carried} parts, over the usual limit of ${R.carryMax}.`);
    }
    if (discovery) {
      const icon = knows(f) ? glyph(f,32) : assignmentIcon(representativeId(f));
      assignment={key:a.key,lines,icon};
      render();
      return false;
    }
    return confirm(lines.join('\n'));
  }
  // Only committed actions drive the 3D mechanisms. Capture passive
  // responses before an automatic end-turn can reset their counters.
  function partResponses(a, activity) {
    const responses = [];
    for (const p of state.parts) {
      const prev = activity.get(p.uid);
      if (!prev) continue;
      const used = p.uid === a.uid && ['work', 'act', 'hold', 'prime', 'rebid', 'arm', 'aim', 'shunt', 'transit', 'route'].includes(a.type);
      const echo = p.echo > prev.echo, heal = p.cond > prev.cond;
      // Plate is timed to the specific roll or check it prevented.
      const active = used || echo || (p.once && !prev.once) ||
        (p.fired > prev.fired && E.def(p).trigger?.type !== 'restore');
      const shared = a.kind === 'share' && p.uid !== a.uid && E.isShown(p) && E.working(p);
      const from = echo || shared || heal ? a.uid : undefined;
      if (active || heal || shared) responses.push({uid: p.uid, active, heal, from, restored: heal && prev.cond === 0});
    }
    return responses;
  }
  function dispatch(a,confirmed=false) {
    if (after) return;
    if (a.at === 'channel') {
      if (!chatOpen) return;
      if (encounters && a.type === 'reply' && (chatOpen !== 'voice' || encounters.paused(state,learned))) return;
      if (a.type === 'later') chatOpen = false;
      if (a.type === 'assign' && ((!confirmed && !confirmAssignment(a)) || changedElsewhere())) return;
      if (a.type === 'ask-assistant' && (chatOpen !== (discovery?'voice':'assistant') || roadTurn?.reply || assistantTurn?.atlasAnswer)) return;
      if (discovery && (a.type==='reply' || a.type==='read')) assistantTurn=null;
      applyChannel(a);
      if (a.type === 'ask-assistant') assistantTurn = {atlasAnswer:state.way.channel.connected.log.at(-1)};
      if (a.type === 'reply' && window.PLEB_CONNECTED?.quiet(state.way.channel)) chatOpen = false;
      assignedSign = encounters && a.type === 'assign' ? E.FAMILY_IDS[a.i] : null;
      render(false, a.type === 'read');
      if (discovery && a.id?.startsWith('run.')) {
        const text=discovery.play(app.querySelector?.('#channel'));
        if (text) app.querySelector('#channel [role=status]').textContent=text;
      }
      if (discovery && a.id==='v.remember') app.querySelector?.('.presence.voice')?.classList.add('remembering');
      return;
    }
    observedTopic=null;
    // Compare the same part across the action and its market settlement.
    // A swap, a repair or a new test doesn't earn the part's printed value.
    const prior = !clarity && canShow() && (a.type === 'change' || (state.phase === 'act' && a.type !== 'end-turn'))
      ? new Map(state.parts.filter(p => E.counts(state, p)).map(p => [p.uid, cardValue(p)]))
      : null;
    let before = a.type === 'end-turn' && canShow() ? E.clone(state) : null;
    const activity = window.PLEB_VIEW?.perform && canShow() && (state.phase === 'act' || a.type === 'route')
      ? new Map(state.parts.map(p => [p.uid, {fired: p.fired, echo: p.echo, once: p.once, cond: p.cond}])) : null;
    const balances = window.PLEB_GUIDE?.balances(state);
    const notes = journal && !trial ? readKnown() : null;
    const commit = action => journal ? journal.record(state, action, notes) : E.apply(state, action);
    state = commit(a);
    const committed = balances && window.PLEB_GUIDE.actionChanges(balances,state,a);
    const actions = activity && !state.over ? partResponses(a, activity) : [];
    // With no working part in view and only a plain Hold, nothing can take
    // a price or a check. Still run each turn, checking for choices anew.
    for (let forced; (forced = E.forcedTurnAction(state));) {
      if (forced.type === 'hold') L.observe(state);
      else if (!before && canShow()) before = E.clone(state);
      const did = state.fx;
      state = commit(forced);
      state.fx = did.concat(state.fx);
    }
    picking = picked = null;
    window.PLEB_GUIDE?.demonstrated(state,a,notes?.learning);
    sync(true, notes);
    // A turn that ends the test or the run is seen first: the screen as it was, the roll and the check landing on it, then what follows.
    const moves = (state.fx || []).filter(x => x.kind === 'roll' || x.kind === 'check');
    if (before && moves.length && (state.over || state.phase !== 'act' || moves.some(x => x.removed))) {
      const next = state;
      before.fx = moves;
      state = before; after = next;
      render(true);
      if (balances) window.PLEB_GUIDE.showChanges(app,balances,state,committed);
      if (actions.length) window.PLEB_VIEW.perform(actions);
      showValueChanges(prior, moves);
      setTimeout(() => {
        state = after;
        after = null;
        state.fx = (state.fx || []).filter(x => x.kind !== 'roll' && x.kind !== 'check');
        render(true);
      }, (moves.length > 1 ? 1750 : 1100) + (clarity ? 460 : 0));
      return;
    }
    render(true);
    if (opening && ['swap','show','bind'].includes(a.type))
      app.querySelector?.(`[data-part="${a.uid}"] .handle`)?.focus({preventScroll:true});
    if (a.type === 'service' || (opening && a.type === 'leave')) app.querySelector?.('.beacon button')?.focus({preventScroll:true});
    if (balances) window.PLEB_GUIDE.showChanges(app,balances,state,committed);
    if (actions.length) window.PLEB_VIEW.perform(actions);
    showValueChanges(prior, moves);
  }

  // ---------- buttons
  function button(key) {
    const g = current[key], a = g[0];
    const fatal = clarity ? g.every(x => x.fatal) : a.fatal;
    const exchange = clarity?.exchange(state,a,fatal,esc);
    const label = exchange ? exchange.html : esc(a.label);
    const cost = exchange ? '' : (a.cost ? ` <span class="cost">${esc(a.cost)}</span>` : '') +
      (fatal ? ' <span class="cost fatal">ends the run</span>' : '');
    const reading = (action,x) => {
      if (!x) return '';
      const plan = action.pick ? null : projection(action);
      const detail = plan?.uncertain ? 'Target may shift' : plan?.end != null ?
        [plan.check,'End Value ' + plan.end].filter(Boolean).join('. ') : '';
      const name = action.key === 'hold' ? 'Hold, skip this action' : x.label;
      const recipient = action.key==='hold' && showing() && rollOpen() && rollRest() != null ?
        'Roll '+signed(rollFace())+' on '+E.def(E.byUid(state,rollRest())).name : '';
      const full = [name, action.choice, recipient, detail].filter(Boolean).join('. ');
      return ` aria-label="${esc(full)}"${x.free?' data-free=""':''}`;
    };
    const attrs = reading(a,exchange);
    const flow = ['begin', 'end-turn', 'continue', 'leave', 'service', 'walk', 't-go', 'sign-go'].includes(a.type);
    const cls = 'btn' + (flow ? ' primary' : '') + (fatal ? ' fatal' : '');
    if (a.choice !== undefined) {
      return `<span class="choice${a.type==='route' ? ' routes' : ''}"><span class="choice-label">${label+cost}</span>` +
        g.map((x, n) => {
          const detail = x.type === 'route' ? `<small>${esc(D.STOPS[x.to].service)}</small>` : '';
          return `<button class="${cls} small" data-key="${esc(key)}" data-n="${n}"${reading(x,clarity?.exchange(state,x,x.fatal,esc))}>${clarity && x.type==='dose' ? clarity.quantity(x.bill,-Math.min(state.bills[x.bill],2)) : esc(x.choice)}${detail}</button>`;
        }).join('') + '</span>';
    }
    if (a.pick) return `<button class="${cls}${picking === key ? ' active' : ''}" data-key="${esc(key)}"${attrs}>${label}${cost}</button>`;
    const roll = !clarity && a.type === 'hold' && rollRest() !== null ? rollToken(rollFace() * (E.def(E.byUid(state, rollRest())).market || 1), 'rest') : '';
    return `<button class="${cls}" data-key="${esc(key)}" data-n="0"${attrs}>${label}${roll}${cost}</button>`;
  }
  const buttons = test => Object.keys(current).filter(k => test(current[k][0])).map(button).join('');
  // After the first point the remaining parts are optional second targets.
  const pickFrom = () => (picked === null ? current[picking] : current[picking].filter(a => a.heal && a.heal[0] === picked && a.heal.length > 1));
  const pickOf = a => (picked !== null ? a.heal[1] : targetOf(a));
  const hearts = (on,max) => Array.from({length:max},(_,i) =>
    `<i class="heart${i<on?' on':''}">${clarity ? clarity.mark('cond') : ''}</i>`).join('');
  const partCost = d => d.work?.cost || d.act?.cost || d.free?.cost || (d.trigger?.wear ? {cond: d.trigger.wear} : null);
  function costTag(c, active = false) {
    const text = c ? E.costText(c) : '';
    if (!text) return '';
    if (clarity) return '<span class="cost">' + clarity.price(c) + '</span>';
    const prefix = active && E.coveringValve(state, c) ? 'Valve covers' : 'costs';
    return `<span class="cost">${prefix} ${esc(text.replace(/^\+/, ''))}</span>`;
  }
  const inTest = () => Boolean(lesson && state.test) || (!state.over && ['setup', 'act'].includes(state.phase));
  // A family's sign: a shape and a colour, and nothing that names it.
  const SHAPES = {
    circle: '<circle cx="8" cy="8" r="6.5"/>', square: '<rect x="2" y="2" width="12" height="12"/>', triangle: '<polygon points="8,1.5 15,14 1,14"/>',
    diamond: '<polygon points="8,1 15,8 8,15 1,8"/>', cross: '<path d="M6 1h4v5h5v4h-5v5H6v-5H1V6h5z"/>', bar: '<rect x="1" y="5.5" width="14" height="5"/>',
  };
  const glyph = (fam, size) => !knows(fam) ? '' : `<svg class="sign" width="${size || 14}" height="${size || 14}" viewBox="0 0 16 16" fill="${D.SIGNS[fam].colour}" aria-hidden="true">${SHAPES[D.SIGNS[fam].shape]}</svg>`;
  // A boon's look: which of the four lies over a family's cards, as a class that carries only its number.
  const kindOn = fam => (state.way.boons[fam] ? D.BOONS[state.way.boons[fam]].kind : null);
  const lookOf = fam => (state.way.boons[fam] ? ` look-${E.TRACK_IDS.indexOf(state.way.boons[fam])}` : '');
  // On a card: the sign. Printed twice where the family does things twice.
  function signOf(fam) {
    if (!R.familySigns || !knows(fam)) return '';
    const shape = D.SIGNS[fam].shape;
    const label = families ? fam + ' · ' + shape : shape;
    let reading='';
    if (discovery) {
      const parts=state.parts.filter(p=>E.def(p).family===fam);
      const goal=families.nextPart(state,fam,learned.familyParts?.[fam] || parts.map(p=>p.id));
      const text=[fam,'·',goal || families.clues[fam]];
      reading=` data-family="${esc(fam)}" data-sources="${parts.map(p=>p.uid).join(' ')}" data-reading="${esc(text.filter(Boolean).join(' '))}"`;
    }
    return `<span${reading} class="sign-box${revealed.has(fam) ? ' new-sign' : ''}" role="img" aria-label="${esc(label)}">${glyph(fam)}${kindOn(fam) === 'twice' ? glyph(fam) : ''}</span>`;
  }
  const boonKind = p => (p.boon ? D.BOONS[p.boon].kind : null);
  // What the last move did that the page may animate, and only straight after the move.
  let fresh = false;
  const fx = kind => (fresh ? (state.fx || []).filter(x => x.kind === kind) : []);

  // ---------- this turn: what the player is shown before acting
  function aimInfo(uid, guardSpent = false, dodged = false) {
    const t = state.test;
    const target = E.byUid(state, uid);
    const guard = guardSpent ? null : E.activeGuard(state), stop = E.turnStop(state);
    if (stop) {
      const aim = t.variant === 'harvest' && target ? ` aimed at ${E.def(target).name}` : '';
      return {text: `${stop} will stop the check${aim}.`, uid: null, aimed:uid};
    }
    if (!target || !target.shown || !E.working(target)) return {text: 'The check has nowhere to land.', uid: null};
    const passed = guard && guard !== target, lands = passed ? guard : target;
    // The aim is shown as ever. aimed: where it points when it cannot land there.
    if (!dodged && E.dodges(state,lands)) return {text:'Ghost · Misses '+E.def(lands).name,uid:null,aimed:lands.uid,dodged:true};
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
    const protectedFirst = state.parts.some(p => E.def(p).trigger?.type === 'restore' && E.availableCharge(p));
    const breaks = guard && first.uid === guard.uid && guard.cond === 1 && !protectedFirst;
    return [first, aimInfo(t.second, breaks, first.dodged)];
  }
  function marketInfo() {
    const t = state.test, face = E.rollNow(t);
    const live = state.parts.filter(p => E.inPlay(p) && E.working(p)), kept = E.floorHeld(state);
    const move = p => E.def(p).market * face * t.swing;
    const moves = live.filter(p => move(p) && !(kept.includes(p.uid) && move(p) < 0)).map(p => `${E.def(p).name} ${signed(move(p))}`);
    return `The market roll is ${signed(face)}.` + (face !== 0 && moves.length ? ` ${moves.join(', ')}.` : '');
  }
  // The first practice check ends the exercise. Don't show the next roll.
  const showing = () => E.sees(state) && state.phase === 'act' && !state.over && lesson?.step !== 'finish';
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
    if (lesson?.step === 'goal' || lesson?.step === 'finish') return '';
    if (state.phase === 'act' && !state.over && t.variant === 'open' && t.field[p.uid] !== undefined && p.shown && E.working(p)) {
      if (!E.sees(state)) return hiddenRoll();
      return rollToken(E.fieldRoll(t, p.uid), t.settled ? 'set' : 'field');
    }
    if (!R.rollOnUsedPart || !showing()) return '';
    const n = rollFace() * (E.def(p).market || 1);
    if (state.test.landed === p.uid) return rollToken(n, 'set');
    if (!rollOpen()) return '';
    const action = current['act:' + p.uid]?.[0] || (clarity && current['rest:' + p.uid]?.[0]);
    const proposed = t.cortex || action?.kind === 'lock' ? (2 + t.mod) * (E.def(p).market || 1) :
      clarity && action?.kind === 'name' ? action.face + t.mod : n;
    return (rollRest() === p.uid ? rollToken(n, 'rest') : '') + (current['work:' + p.uid] || action ? rollToken(proposed, 'maybe') : '');
  }

  // ---------- pieces of the page
  // Reuse the notebook drawings wherever the same thing appears in play.
  const mark = id => '<span class="ink-mark" aria-hidden="true">' + knowledge.ink(id) + '</span>';
  const brand = () => '<span class="brand">' + mark('you') + 'Game Prototype</span>';
  // A view of the real deal. Inspecting it never applies a game action.
  function waking() {
    const inspecting = state.intro === 'parts';
    const parts = state.parts.filter(E.isShown);
    const body = inspecting ? `<div class="anatomy">
      ${window.PLEB_JOURNEY ? parts.map(partCard).join('') : parts.map(p => `<div>${mark(p.id)}<strong>${esc(E.def(p).name)}</strong><b>${E.partValue(state,p)}</b></div>`).join('')}
    </div>` : '';
    return `<main class="waking${inspecting ? ' inspecting' : ''}">
      <div class="wake-top"><span>${mark('map')}What you know</span><button data-ui="full">Skip intro</button></div>
      <div class="wake-center">
        <label class="wake-you" for="wake-next">${mark('you')}<span>You</span></label>${body}
        <h1 tabindex="-1">${inspecting ? 'Your body is worth <em>' + E.quote(state) + '</em>.' : 'You have a body.'}</h1>
        ${inspecting ? `<p>To pass the first test, you need at least <b>${E.targetOf(0)}</b> after ${R.turns} turns.</p>` : ''}
        <button class="wake-next" id="wake-next" aria-labelledby="wake-action" data-ui="${inspecting ? 'heap' : 'inspect'}"><span id="wake-action">${inspecting ? 'Go to the scrap heap' : 'Look at your parts'}</span> <span aria-hidden="true">→</span></button>
      </div>
    </main>`;
  }
  function discoveryWindow() {
    if (journal || trial || panel || chatOpen || after || !state.test ||
        (!state.test.result && state.over?.kind !== 'fall')) return '';
    const clues = knowledge.recap(state, readKnown());
    if (!clues.length) return '';
    const result = state.test.result;
    const outcome = result ? (result.pass ? 'Passed' : 'Missed') + ' · ' + result.quote + ' / ' + result.target : state.over.why;
    const notes = clues.map(item => `<section data-clue="${esc(item.key)}">
      ${mark(item.icon)}<div><h2>${esc(item.name)}</h2><p>${esc(item.text)}</p></div></section>`).join('');
    return `<dialog class="discoveries" aria-labelledby="discovery-title">
      <div class="waking inspecting">
        <div class="wake-top"><span id="discovery-title">${mark('map')}What you know</span>
          <button data-ui="defer-clues">Later</button></div>
        <div class="wake-center">
          <div class="wake-you">${mark('you')}<span>You</span></div>
          <p class="recap-score">Test ${state.step + 1} · ${esc(outcome)}</p>
          <div class="learned">${notes}</div>
          <button class="wake-next" data-ui="read-clues" autofocus>Continue <span aria-hidden="true">→</span></button>
        </div>
      </div></dialog>`;
  }

  function closeDiscoveries(read) {
    if (changedElsewhere()) return;
    const dialog = app.querySelector('.discoveries');
    const keys = [...dialog.querySelectorAll('[data-clue]')].map(el => el.dataset.clue);
    const k = readKnown();
    if (read) knowledge.readClues(k, keys);
    else knowledge.dismiss(k, keys);
    write(KNOWN, k);
    dialog.close();
    dialog.remove();
    if (!k.fresh) app.querySelector('[data-ui=panel] .dot')?.remove();
    const heading = app.querySelector('.stage h2');
    if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
  }

  function header() {
    if (trial) return `<header class="top"><div>${brand()} <span class="sub">Practice · same body</span></div><a href="log.html?practice=1&amp;deal=${state.seed}" target="_blank" rel="noopener">Practice log ↗</a><a href="./">Back to game</a></header>`;
    const help = opening ? '<button class="btn quiet" data-ui="settings" aria-haspopup="dialog">Settings</button>' : '';
    const retry = opening ? (state.step || state.test?.result ? 'Leave body' : 'Retry body') : 'New run';
    const restart = state.intro || state.over ? '' : `<button class="btn quiet" data-ui="new">${retry}</button>`;
    const tools = state.intro ? '' : `<button class="btn quiet${dev ? ' active' : ''}" data-ui="dev" aria-pressed="${dev}">Dev</button>`;
    return `<header class="top"><div>${brand()} <span class="sub">Body ${state.run}${temporary ? ' · Unsaved' : ''}</span></div>
      <div class="tools"><button class="btn quiet" data-ui="panel">${mark('map')}What you know${journal ? window.PLEB_NOTEBOOK.badge(learned) : readKnown().fresh ? '<i class="dot"></i>' : ''}</button>
      ${chatButton()}${restart}${help}</div>${tools}</header>`;
  }
  const emblem = id => knowledge.ink(id, 'emblem');
  function outlook() {
    if (trial) return '<nav class="trials">' + Object.entries(D.TESTS).map(([id, spec]) =>
      `<a href="?try=${id}&amp;deal=${state.seed}" ${trial === id ? 'aria-current="page"' : ''}>${emblem(id)}${spec.name}</a>`).join('') + `<a href="?try=${trial}">New body ↻</a></nav>`;
    if (state.intro || state.over || state.phase === 'act' || state.test?.variant || (state.run === 1 && !state.step && state.test?.result)) return '';
    const d = Math.floor(state.step / 2), id = state.schedule[d], spec = D.TESTS[id], step = d * 2 + 2;
    const here = E.isBig(state);
    return `<div class="outlook"><span class="eyebrow">${here ? 'Next test' : 'Step ' + step}</span>` +
      `<strong>${emblem(id)}${spec.name}${here ? '' : ' · ' + E.targetOf(step - 1)}</strong><span class="cue">${spec.cue}</span></div>`;
  }
  // Preview a cost in its own context. Only actually incurring the bill
  // teaches its rule and keeps the meter across tests and bodies.
  function visibleBills() {
    // A reachable price is public, without writing a discovery.
    if (clarity) return BILLS.filter(b => state.bills[b] || Object.values(current).some(([a]) =>
      a.cost && E.priceOf(state,a)?.[b] && !(state.phase === 'act' && E.coveringValve(state,E.priceOf(state,a)))) ||
      (state.phase !== 'act' && state.parts.some(p => p.shown && E.working(p) && partCost(E.def(p))?.[b])) ||
      (state.phase === 'setup' && b === 'load' && state.doses.length));
    const known = readKnown().seen;
    const relevant = new Set();
    if (current.borrow) relevant.add('debt');
    if (current.route) relevant.add('offload'); // Transit Joint has its own free route key.
    if (inTest()) {
      for (const part of state.parts) {
        if (!E.isShown(part) || !E.working(part)) continue;
        const cost = partCost(E.def(part));
        for (const b of BILLS) if (cost?.[b]) relevant.add(b);
      }
      if (state.doses.length) relevant.add('load');
    }
    return BILLS.filter(b => state.bills[b] > 0 || known['bill:' + b] ||
      state.seen.includes('bill:' + b) || relevant.has(b));
  }
  function status() {
    const lim = E.billLimit(state);
    let html = `<div class="status"><div class="stat credit"><span class="k">Credit</span><span class="v">${state.credit}</span></div>`;
    if (!state.test && !state.over) {
      html += window.PLEB_JOURNEY ? gauge(E.quote(state), E.targetOf(state.step)) :
      `<div class="stat"><span class="k">Value</span><span class="v">${E.quote(state)}</span></div>
      <div class="stat"><span class="k">Target</span><span class="v">${E.targetOf(state.step)}</span></div>`;
    }
    const meters = visibleBills();
    if (meters.length) html += '<div class="meters">';
    for (const b of meters) {
      const n = state.bills[b];
      if (clarity) {
        const label = E.BILL_NAMES[b] + ', ' + n + ' of ' + lim + '. ' + clarity.rule(state,b);
        html += `<button class="stat bill${n>=R.billActsAt?' acting':''}${n>=lim-1?' danger':''}" data-ui="meter" data-b="${b}" data-name="${E.BILL_NAMES[b]}" aria-label="${label}" data-reading="${E.BILL_NAMES[b]} ${n}/${lim} · ${clarity.rule(state,b)}" data-limit="${lim}">
          ${clarity.units(b,n,lim)}${n>lim?n+'/'+lim:''}</button>`;
        continue;
      }
      let pips = '';
      for (let i = 1; i <= lim; i++) pips += `<i class="pip${i <= n ? ' on' : ''}${i === R.billActsAt ? ' mark' : ''}${i === lim ? ' cap' : ''}"></i>`;
      const link = trial && !clarity ? 'disabled' : `data-ui="meter" data-b="${b}" aria-haspopup="dialog" aria-label="${E.BILL_NAMES[b]}, ${n} of ${lim} · ${clarity ? clarity.rule(state,b) : 'What you know'}"`;
      html += `<button class="stat bill${n >= R.billActsAt ? ' acting' : ''}" ${link}>` +
        `<span class="k">${clarity ? clarity.mark(b) : ''}${E.BILL_NAMES[b]}</span><span class="pips">${pips}</span><span class="n">${n}/${lim}</span></button>`;
    }
    if (meters.length) html += '</div>';
    if (!(state.intro && state.phase === 'stop')) html += capacity();
    return html + '</div>';
  }
  function capacity() {
    const shown = state.parts.filter(E.isShown);
    const alive = shown.filter(E.working).length;
    let html = `<div class="stat"><span class="k">In view</span><span class="n">${alive} of ${shown.length} working</span></div>`;
    if (!trial) {
      const c = state.way.channel, places = E.slotsOf(state);
      const here = places < c.eligible ? ' · up to ' + c.eligible + ' this body' : '';
      const next = c.unlocked > c.eligible ? ' · next body up to ' + c.unlocked : '';
      if (here || next) html += `<div class="stat"><span class="k">Places</span><span class="n">${places}${here}${next}</span></div>`;
    }
    return html;
  }
  // A word may be marked: left as a gap, printed twice, or run together with another. Marks change no rule.
  function renderTag(tag) {
    if (typeof tag?.title !== 'string' || typeof tag.standing !== 'string' || !Array.isArray(tag.words) ||
        !tag.words.every(group => Array.isArray(group) && group.every(word => word === null || typeof word === 'string'))) return '';
    const piece = word => word === null ? '<span class="gap" role="img" aria-label="blank"></span>' : esc(word);
    const groups = tag.words.map(group => `<span class="nw">${group.map(piece).join('')}</span>`);
    const main = [esc(tag.title), ...groups].filter(Boolean).join(' · ');
    if (!tag.standing) return main;
    return (main ? main + '. ' : '') + '<span class="standing">' + esc(tag.standing) + '</span>';
  }
  function nameRow(dealt) {
    if (window.PLEB_NAMING) return '';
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
        ? `Worth ${change.gain} more for this body. Wins ties for the highest value.` : change.text;
      return `<div class="change ${id}"><b>${esc(change.name)}.</b> ${esc(text)}</div>`;
    }).join('');
  }
  const levelTag = lv => (lv ? ` <span class="lv">Level ${lv + 1}</span>` : '');
  const NO_ROOM = 'You have no room for another part.';
  // Drawings identify the part. The small colored sign above it identifies its family.
  const sketch = id => knowledge.ink(id, 'study');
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
    const flags = [], incoming = showing() && lesson?.step !== 'goal' ? aims() : [];
    const checks = incoming.filter(a => (a.uid ?? (clarity ? a.aimed : null)) === p.uid).length;
    if (checks) flags.push(['dark', state.test.variant === 'harvest' ? 'Harvest here' : checks === 2 ? 'Two checks here' : 'Check lands here']);
    if (incoming.some(a => a.aimed === p.uid)) flags.push(['mute', 'Check aimed here']);
    if (!E.working(p)) flags.push(['bad', p.collected ? 'Collected' : 'Broken']);
    if (p.armed && !p.spent && E.working(p) && testing && shown) flags.push(['good', 'Refusing']);
    if (!p.shown) flags.push(['dark', clarity ? 'In reserve · adds no Value' : 'Carried']);
    if (clarity && pickable && current[picking][0].type === 'swap') {
      const swap = current[picking].find(a => a.target === p.uid);
      const total = E.quote(E.apply(E.clone(state),swap));
      value += `<span class="swap-total">→ ${total} Value</span>`;
    }
    if (p.spent && testing && shown && !(clarity && (d.trigger || d.act?.limited))) flags.push(['mute', clarity ? 'Used earlier this test' : 'Used']);
    if (p.bonus) flags.push(['good', `+${p.bonus} this body`]);
    if (p.once && testing && shown && !(clarity && E.availableCharge(p))) flags.push(['mute', 'Done this test']);
    const description = p.collected ? 'Harvest took this part. Its outline cannot heal or act.' : d.text;
    const mirrored = testing && E.maskActive(state,p) && !off;
    const boonHint = !window.PLEB_JOURNEY || !testing || !shown || off ? '' :
      p.collected ? 'Occult · Still counts' :
      p.boon==='mask' ? (mirrored ? 'Mask · Scores '+E.contribution(state,p) : 'Mask · Use to score twice') :
      p.boon==='ghost' ? (state.test.dodged ? 'Ghost · Dodge spent' : 'Ghost · First hit misses') :
      p.boon==='glitch' ? (state.test.refunded || p.played ? 'Glitch · Used' : 'Glitch · Two extra actions') :
      p.bind && E.byUid(state,p.bind) ? (discovery ? 'Occult · Bound pair' : 'Occult · Bound to '+E.def(E.byUid(state,p.bind)).name) : '';
    let unavailable = testing && E.whyNot(state,p);
    if (clarity && unavailable && E.working(p)) {
      const price = E.priceOf(state,{type:d.work ? 'work' : 'act',uid:p.uid});
      if (price?.cond && price.cond >= p.cond)
        unavailable = 'Too worn · Leave 1 Condition';
    }
    const active = clarity && !state.over && state.phase === 'act' && shown;
    const offered = current['work:'+p.uid] || current['act:'+p.uid] || current['rest:'+p.uid];
    const auto = active && !offered && !lesson ? clarity.effect(state,p,unavailable) : '';
    if (auto) unavailable = '';
    const ends = clarity && pickable && pickFrom().find(a => pickOf(a) === p.uid)?.fatal;
    const printed = active ? '' : costTag(partCost(d), shown && E.working(p));
    return `<div class="${cls}" data-part="${p.uid}"${window.PLEB_JOURNEY ? ` data-model="${p.id}" data-contribution="${now}"${mirrored?' data-mirrored=""':''}${p.collected?' data-collected=""':''}${p.boon==='ghost' && testing && !state.test.dodged?' data-dodge=""':''}` : ''}${p.bind ? ` data-bond="${p.bind}"` : ''}${pickable ? ` data-pick="${p.uid}"` : ''}>` +
      rollOn(p) + (checks ? checkToken('rest', state.test.strength, checks) : '') +
      `<div class="card-top"><span class="role">${signOf(d.family)}${roleName(d.role)}</span>${printed}</div>` +
      `<div class="name">${esc(d.name)}${levelTag(p.lv)}</div>` +
      `<div class="nums"><span class="value">${value}</span>${sketch(p.id)}<span class="hearts" role="img" aria-label="${p.cond} of ${p.max} Condition" title="Condition">${hearts(p.cond, p.max)}</span></div>` +
      `<div class="text">${esc(description)}</div>${auto?`<div class="trigger">${auto}</div>`: ''}${ends?'<span class="ends">Ends this run</span>':''}` + changeLines(p) +
      (boonHint ? `<div class="change boon-hint">${esc(boonHint)}</div>` : '') +
      (families && p.boon ? `<div class="change boon-effect"><b>Boon</b> ${esc(D.BOONS[p.boon].text)}</div>` : '') +
      (flags.length ? `<div class="flags">${flags.map(f => `<span class="flag ${f[0]}">${esc(f[1])}</span>`).join('')}</div>` : '') +
      `<div class="card-actions">${buttons(a => a.at === 'part' && a.uid === p.uid)}${unavailable ? `<span class="na">${esc(unavailable)}</span>` : ''}` +
      '</div></div>';
  }
  // A part you do not own: on a heap.
  function offerCard(rec, cond, actions, gone) {
    // A part you do not hold yet already has what its sign carries, and what is kept for its kind.
    const pd = D.PARTS[rec.id], held = {id: rec.id, bonus: 0, lv: E.level(state, rec.id), changes: E.keptChanges(state, rec.id), boon: state.way.boons[pd.family] || null};
    return `<div class="card ${pd.role}${gone ? ' gone' : ''}${lookOf(pd.family)}" data-card="${rec.id}"><div class="card-top"><span class="role">${signOf(pd.family)}${roleName(pd.role)}</span>${costTag(partCost(pd))}</div><div class="name">${esc(pd.name)}${levelTag(held.lv)}</div>` +
      `<div class="nums"><span class="val">${E.baseValue(held)}</span>${sketch(rec.id)}<span class="hearts" role="img" aria-label="${cond} of ${pd.cond} Condition" title="Condition">${hearts(cond, pd.cond)}</span></div>` +
      `<div class="text">${esc(pd.text)}</div>${changeLines(held)}<div class="card-actions">${actions}</div></div>`;
  }
  // In the original card grid each active boon is summarized beside its sign.
  const chip = (fam, size) => !knows(fam) ? '' : `<span class="chip${lookOf(fam)}">${glyph(fam, size)}${kindOn(fam) === 'twice' ? glyph(fam, size) : ''}</span>`;
  function boons() {
    const fams = Object.keys(state.way.boons);
    // Not on the sign screen, where the one just picked says its sentence itself.
    if (!fams.length || (!state.over && state.phase === 'sign')) return '';
    return `<div class="boons">${fams.map(f => `<div class="boon-row">${chip(f, 14)}<span>${esc(D.BOONS[state.way.boons[f]].text)}</span></div>`).join('')}</div>`;
  }
  function body() {
    const shown = state.parts.filter(p => p.shown), carried = state.parts.filter(p => !p.shown);
    let html = `<section class="zone"><h3>${mark('parts')}Your body <span class="count">showing ${shown.length} of ${E.slotsOf(state)}</span></h3>${boons()}<div class="row">${shown.map(partCard).join('')}</div></section>`;
    if (carried.length) {
      const full = carried.length > R.carryMax ? '<p class="rule">A boon moved extra parts here. New parts must fit directly into view.</p>' : '';
      html += `<section class="zone under"><h3>Carried <span class="count">${carried.length}</span></h3>${full}<div class="row">${carried.map(partCard).join('')}</div></section>`;
    }
    return html;
  }
  function hand() {
    if (!state.doses.length) return '';
    let html = `<section class="zone hand"><h3>Doses</h3><div class="row">`;
    state.doses.forEach((id, i) => {
      const d = D.DOSES[id], key = 'dose:' + i;
      const landed = clarity && id === 'redline' && state.test?.settled && E.byUid(state,state.test.landed);
      const text = clarity && id === 'redline' && state.test?.settled ?
        (landed ? '+' + 2 * (E.def(landed).market || 1) + ' Value → ' + E.def(landed).name : 'No recipient for this boost.') : d.text;
      const spent = d.once && state.test?.dosed;
      const covered = id === 'insulation' && !state.over && state.phase === 'act' && E.turnStop(state);
      html += `<div class="card small dose"${window.PLEB_JOURNEY ? ` data-model="${id}"` : ''}><div class="card-top"><span class="role">Dose</span>${clarity && current[key] ? '' : costTag({load: 1}, true)}</div><div class="name">${esc(d.name)}</div><div class="text">${esc(text)}</div>` +
        `<div class="card-actions">${current[key] ? button(key) : spent ? 'Used this test' : covered ? 'Already protected this turn' : clarity && state.phase === 'act' && id === 'recovery' ? 'No damaged part.' : ''}</div></div>`;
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
      html += `<div class="turn${i === t.turn && state.phase === 'act' ? ' now' : ''}${q !== undefined ? ' done' : ''}"><span class="k">${i === 0 ? 'Start' : 'Turn ' + i}</span><span class="v">${q !== undefined ? q : '·'}</span></div>`;
    }
    return html + '</div>';
  }
  function lastBox() {
    const l = state.test?.last;
    if (!l?.prices) return '';
    const prices = l.prices.map(n => `<b class="${n < 0 ? 'loss' : n > 0 ? 'gain' : ''}">${signed(n)}</b>`).join(' ');
    const landed = D.PARTS[l.on]?.name;
    const hits = (l.hits || []).map(hit => {
      if (hit.dodged) return 'Ghost · Miss';
      if (hit.collected) return hit.name+' · Still counts';
      if (hit.removed) return hit.name + ' taken';
      if (!hit.lost) return 'Check stopped';
      const target = hit.name === landed && l.hits.length === 1 ? '' : hit.name + ' ';
      return target + '−' + hit.lost + (clarity ? ' Condition' : ' ◆');
    }).join(' · ');
    const held = clarity && state.test.review?.[l.turn]?.moves?.some(m => m.type === 'hold');
    return `<span class="receipt"><span class="eyebrow">T${esc(l.turn)}</span> ${held ? 'Held · ' : ''}${clarity ? 'Roll ' : ''}${prices}${landed ? ' → ' + esc(landed) : ''} · ${esc(hits || 'No hit')}</span>`;
  }
  function resultLines(res) {
    // Earlier saves only recorded the payout in the log.
    const amount = res.payout ?? res.lines?.find(l => l.text?.startsWith('Payout:'))?.text.match(/\d+/)?.[0];
    const cut = amount == null ? 0 : R.payout - amount;
    const payout = amount == null ? '' : ` · +${amount} Credit${cut > 0 ? ' (−' + cut + ' to Lender)' : ''}`;
    const result = res.pass ? 'Passed' : 'Missed';
    if (window.PLEB_JOURNEY && state.over) {
      return gauge(res.quote, res.target) + `<h2 class="verdict">${result}</h2>`;
    }
    const score = state.over ? ` · ${res.quote} / ${res.target}` : '';
    const tag = state.over && !res.pass ? 'h2' : 'div';
    const reward = window.PLEB_JOURNEY && amount != null ? ` data-payout="${Number(amount)}"` : '';
    return `<${tag} class="result ${res.pass ? 'pass' : 'miss'}"${reward}>${result}${esc(score + payout)}</${tag}>`;
  }
  // The score against the target, as a bar with the target marked on it.
  const gaugeMax = (q, target) => Math.max(target * 1.3, q * 1.08);
  function gauge(q, target) {
    if (clarity) {
      const t = state.test;
      const seams = !t || t.result || lesson?.step==='finish' ? '' : Array.from({length:t.turns},(_,i)=>{
        const n=i+1, done=t.quotes[n]!=null;
        const detail = done && window.PLEB_GUIDE?.detail ? window.PLEB_GUIDE.detail(t,n,esc) : '';
        const now = n===t.turn && !done;
        const reading = `Turn ${n} of ${t.turns} · ${now?'Current turn':done?'Complete':'Upcoming'}` +
          (n===t.turns?' · Reach the gold arrows after this check.':'');
        return `<button class="stitch ${done?'done':now?'now':''}" aria-label="${reading}"${now?' aria-current="step"':''} data-reading="${reading}">${detail?'<template>'+detail+'</template>':''}</button>`;
      }).join('');
      const mirror = t && state.parts.find(p=>E.maskActive(state,p) && E.counts(state,p));
      return `<div class="gauge"${mirror?' data-mirror="'+E.partValue(state,mirror)+'"':''} data-q="${q}" data-target="${target}" data-max="${1.25*target}">
        <div class="seams">${seams}</div><button class="vital" aria-label="Value ${q} · Target ${target}"></button></div>`;
    }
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
    const visible = E.sees(state) && lesson?.step !== 'finish';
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
    return (dice ? dice + '<span class="lands">→</span>' : '') + end + (clarity ? t.settled ? 'Roll landed' : 'Roll' : 'Market roll');
  }
  function turnChecks(t) {
    if (!E.sees(state) || lesson?.step === 'finish') return t.variant === 'pressure' ? checkToken() + 'Aim hidden' : hiddenRoll() + 'Check hidden';
    const list = aims();
    if (clarity) for (const aim of list) aim.text = aim.text.replace('Check aimed at ', 'Check → ');
    if (list.length > 1 && list[0].text === list[1].text && list[0].uid === null) return esc(list[0].text);
    if (list.length === 2 && list[0].uid != null && list[0].uid === list[1].uid) {
      return checkToken('', 1, 2) + esc(E.def(E.byUid(state, list[0].uid)).name);
    }
    return list.map(a => `<span class="aim">${a.uid != null ? checkToken() : ''}${esc(a.text)}</span>`).join('');
  }
  function practiceBoons() {
    const options = clarity ? ['No boon','Mask · Score twice after use','Ghost · First hit misses','Glitch · Two extra actions','Occult · Bind two parts'] : ['No boon', 'Double printed value', 'Checks cannot land', 'Acts twice', 'Bind to another part'];
    const select = (name, label, labels, active) => `<select name="${name}" aria-label="${label}">${labels.map((v,i) =>
      `<option value="${i}"${i === active ? ' selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
    return `<form class="practice-boon" method="get">
      <input type="hidden" name="try" value="harvest"><input type="hidden" name="deal" value="${state.seed}">
      ${select('gift','Practice boon',options,gift)} ${select('part','Apply to this part’s sign',state.parts.map(p => E.def(p).name),onPart)}
      <button class="btn small" type="submit">Apply</button></form>`;
  }
  const retry = () => `<div class="flow"><a class="btn primary" href="?try=${trial}&amp;deal=${state.seed}${gift ? `&amp;gift=${gift}&amp;part=${onPart}` : ''}">Retry with this body</a></div>`;
  // Describe the rule without revealing a hidden roll or target. A second
  // action cannot land a roll that the first action already settled.
  function testStage(resultOpen = false) {
    const t = state.test, q = t.result ? t.result.quote : E.quote(state);
    let html = `<div class="test-head"><div><div class="eyebrow">Step ${state.step + 1}</div><h2>${t.variant ? emblem(t.variant) + D.TESTS[t.variant].name : mark('tests') + 'A test'}</h2></div>` +
      gauge(q, t.target) + '</div>';
    if (t.name) html += nameBox();
    if (t.variant && (state.phase === 'setup' || (window.PLEB_JOURNEY && state.phase === 'act'))) html += `<div class="cue">${D.TESTS[t.variant].cue}</div>`;
    if (state.phase === 'setup' && trial === 'harvest' && !lesson) html += practiceBoons();
    if (state.phase === 'setup') return html + `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    if (lesson?.step === 'finish') return html + '<div class="turns"></div>';
    html += turnStrip();
    if (state.phase === 'act') {
      if (clarity) {
        const visible = E.sees(state), resting = current.hold?.[0] || current.end?.[0];
        const plan = projection(resting);
        const market = !visible ? 'Market hidden. Check hidden.' : t.variant === 'open' ?
          state.parts.filter(p=>p.shown && E.working(p) && t.field[p.uid]!=null).map(p=>E.def(p).name+' roll '+signed(E.fieldRoll(t,p.uid))).join('. ') :
          'Roll ' + signed(rollFace()) + (t.settled ? ' landed' : '');
        const summary = [`Turn ${t.turn} of ${t.turns}. Value ${q}, target ${t.target}. Credit ${state.credit}.`,market,
          t.cortex ? 'Part actions roll +2. Hold rolls normally.' : '',
          t.extra ? t.extra+' extra actions left this turn.' : '', visible ? plan?.uncertain ? 'Target may shift' : plan?.check : ''].filter(Boolean).join(' ');
        const hidden = !visible ? ` data-veiled=""${t.variant==='pressure'?' data-strength="'+t.strength+'"':''}${t.variant==='falling' && t.previous!==null?' data-standing="'+signed(t.previous)+'"':''}` : '';
        html += `<div class="turnbox" data-extra="${t.extra || 0}"${hidden}${t.settled?' data-landed=""':''}>
          <div class="spoken" tabindex="0" role="status" aria-atomic="true">${esc(summary)}</div>
          <div class="prices" aria-hidden="true">${turnMarket(t)}</div>
          <div class="checks" aria-hidden="true">${turnChecks(t)}</div></div>`;
      } else html += `<div class="turnbox"><div class="eyebrow">Turn ${t.turn} of ${t.turns}</div>` +
        `<div class="prices">${turnMarket(t)}</div><div class="checks">${turnChecks(t)}</div></div>`;
      html += `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    } else if (state.phase === 'result') {
      html += resultLines(t.result);
      if (!resultOpen) html += trial && !lesson ? retry() : `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    }
    return html;
  }
  function bodyStage() {
    // The journey puts the tag on the actual wreck. Walking on stays optional.
    if (journal) return `<div class="flow">${buttons(a => a.at === 'flow')}</div>`;
    const b = E.bodyHere(state);
    let html = `<div class="eyebrow">Step ${state.step + 1} · on the road</div><h2>${mark('fallen')}One of your bodies</h2>`;
    if (b) {
      const plain = typeof b.name === 'string' ? b.name : typeof b.tag === 'string' ? b.tag : '';
      const tag = renderTag(b.tag) || esc(plain);
      const when = b.run == null ? '' : ` on run ${esc(b.run)}`;
      const why = typeof b.why === 'string' ? ' ' + esc(b.why) : '';
      html += `<div class="oldbody"><p class="rule">${b.left ? 'You left this body here' + when + '.' : 'It ended here' + when + '.' + why}</p><p class="rule">${tag ? `Its tag reads <b>${tag}</b>` : 'It has no tag.'}</p></div>`;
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
      `<div class="signs">${g.signs.map(f => `<button class="btn sign-btn" data-key="sign:${E.FAMILY_IDS.indexOf(f)}" data-n="0">${glyph(f, 64) || esc(representative(f) || 'Unknown family')}</button>`).join('')}</div>`;
  }
  const wording = id => esc(E.line(id).text);
  // Separate symbols for the two senders and four tracks. Family signs
  // stay on the cards and assignment controls.
  const symbols = {
    close:'M6 6l12 12M18 6 6 18',
    forward:'M3 12h17m-6-6 6 6-6 6',
  };
  const symbol = key => !symbols[key] ? knowledge.ink(key, 'channel-icon') : `<svg class="channel-icon" aria-hidden="true" viewBox="0 0 24 24"><path d="${symbols[key]}"/></svg>`;
  function progress(c) {
    if (!c.talk.history.length && !c.talk.held.length) return '';
    const goal = c.talk.held.length ? 3 : 0;
    const tracks = E.TRACK_IDS.map((t,i) => {
      const earned = c.talk.held.includes(i);
      const label = wording(t+'.topic');
      const visits = c.talk.counts[i] + (c.talk.counts[i] === 1 ? ' exchange' : ' exchanges');
      const marks = earned ? '✓ Boon' : !goal ? visits : Array.from({length:goal},(_,j) =>
        `<i class="${j < c.talk.counts[i] ? 'filled' : ''}"></i>`).join('');
      const description = earned ? 'Boon earned' : !goal ? visits : Math.min(c.talk.counts[i],goal) + ' of ' + goal + ' exchanges';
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
    // The name follows the current body without creating a notice or changing transcript positions.
    const attempt = 'Body ' + c.body + (c.attempt > 1 ? ' · attempt ' + c.attempt : '');
    let lastBody, lastSpeaker, named = false;
    function divider(body) {
      if (body !== lastBody) {
        rows.push(`<div class="body-divider">${esc(body)}</div>`);
        lastBody = body;
        lastSpeaker = null;
      }
      if (body === attempt && !named) {
        rows.push(`<div class="message system">${nameRow()}</div>`);
        named = true;
      }
    }
    function entry(speaker, body, text, {source, outcome, active} = {}) {
      divider(body);
      const label = speaker === 'you' ? 'You' : mark(speaker) + (speaker === 'system' ? 'The System' : wording('sender'));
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
    if (!named) divider(attempt);
    return `<div id="thread" role="log" aria-label="Messages" tabindex="0">${rows.join('')}</div>`;
  }
  function awards(c,only) {
    let html = '';
    const active = assignedSign && state.way.boons[assignedSign];
    const target = f => knows(f) ? esc(f) : discovery ? assignmentIcon(representativeId(f)) : esc(representative(f) || 'Chosen family');
    if (active) {
      const present = state.parts.find(p=>p.shown && p.boon===active);
      const status = present ? discovery ? 'Active' : 'Active · '+E.def(present).name : 'Assigned · No matching part in view';
      html += `<p class="boon-receipt" role="status">${glyph(assignedSign,22) || (discovery ? assignmentIcon(representativeId(assignedSign)) : '')}
        <span><b>${esc(wording(active+'.topic'))} · ${esc(status)}</b><br>${esc(D.BOONS[active].text)}</span></p>`;
    }
    for (const [track, t] of E.TRACK_IDS.entries()) {
      if (only && t!==only) continue;
      const choices = Object.values(current).map(g => g[0]).filter(a => a.type === 'assign' && a.track === track);
      if (!choices.length) continue;
      const available = choices.filter(a => knows(E.FAMILY_IDS[a.i]) || representative(E.FAMILY_IDS[a.i]));
      const summary = only ? 'Choose a part' : encounters && c.connected ? 'Choose a part · ' + esc(wording(t+'.topic')) :
        'Assign ' + wording(t+'.topic') + ' · ' + esc(D.BOONS[t].text);
      html += `<details class="award"><summary>${symbol(t)}${summary}</summary>
        <p>${families ? 'Choose a part or a known family. The boon stays with the whole family permanently.' : 'Choose a permanent sign.'} Only one matching part can be in view.</p>
        ${available.length ? '' : '<p>You can choose later, when you find a part without a boon.</p>'}
        ${available.map(a => {
          const f = E.FAMILY_IDS[a.i], parts = state.parts.filter(p => E.def(p).family === f).map(p => E.def(p).name);
          const label = !families ? parts.join(', ') || D.SIGNS[f].shape :
            knows(f) ? [f, ...parts].join(' · ') : representative(f);
          const visible = !discovery ? esc(label) : knows(f) ? esc(f) : assignmentIcon(representativeId(f));
          return `<button class="btn" data-key="${a.key}" aria-label="Assign to ${esc(families ? label : D.SIGNS[f].shape)}">${glyph(f, 22)} ${visible}</button>`;
        }).join('')}</details>`;
    }
    for (const [f,t] of Object.entries(c.assignments)) if (!only || only===t) html += `<p role="status">${glyph(f)} ${esc(wording(t+'.topic'))} · ${target(f)} · ${state.over || state.step === E.STEPS - 1 ? 'From the next body' : 'From the next step'} · ${esc(D.BOONS[t].text)}</p>`;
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
  function announceSpeakers() {
    const status = document.getElementById('message-alert');
    if (!status) return;
    if (chatOpen || panel) {
      status.textContent = '';
      return;
    }
    const labels = app.querySelectorAll?.('.presence.calling');
    if (!labels) return;
    const text = Array.from(labels).filter(el => el.getClientRects().length)
      .map(el => el.getAttribute('aria-label')).join(' ');
    if (text !== status.textContent) status.textContent = text;
  }
  // A native recap closes without rebuilding the HUD.
  if (encounters) app.addEventListener('close', announceSpeakers, true);
  function chatButton() {
    if (encounters || !canChat()) return '';
    const c = state.way.channel, won = state.over?.win;
    const pending = !won && c.pending;
    const notices = won || chatOpen || (journal && state.intro) ? 0 : unreadNotices(c);
    const question = pending && !pending.read && !chatOpen && !(journal && state.intro);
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
  // In the journey only meeting the visitor opens a question. Closing
  // either conversation keeps the same draft and the same legal replies.
  function openChat(speaker) {
    assignment=null;
    assistantTurn = roadTurn = assignedSign = null;
    const heardName = speaker === 'assistant' && !!state.renaming;
    if (speaker === 'assistant') {
      recordConversation(k => { assistantTurn = encounters.greet(state,k); });
      if (heardName) delete state.renaming;
    }
    chatOpen = encounters ? speaker || false : !chatOpen;
    const c = state.way.channel;
    let saveNotice = heardName;
    if (chatOpen && !state.over?.win) {
      const fact=speaker==='voice' && discovery?.observation(state,learned,observedTopic);
      if (fact) {
        assistantTurn={fact};
        return;
      }
      const readAction = (discovery ? speaker==='voice' && c.connected?.due!=='record' : speaker !== 'assistant') && Object.values(current).find(g => g[0].type === 'read')?.[0];
      const unseen = !discovery && speaker !== 'voice' && unreadNotices(c);
      if (unseen) {
        state.noticesSeen = c.assistant.length;
        saveNotice = true;
      }
      // Older saves can be between a reply and its automatic response.
      const next = readAction || (speaker === 'voice' && window.PLEB_CONNECTED?.followup(c));
      const ask=discovery && speaker==='voice' && window.PLEB_CONNECTED.discovering(c.connected) &&
        Object.values(current).find(g=>g[0].id==='restart')?.[0];
      if (next || ask) applyChannel(next || ask);
    }
    if (saveNotice) write(SAVE, state);
  }
  function toggleChat(speaker) {
    if (!canChat()) return;
    if (speaker === 'voice' && (encounters.paused(state,learned) ||
        !discovery?.observation(state,learned,observedTopic) && !state.way.channel.connected?.intro?.learned && !Object.values(current).some(g => encounters.dialogue(g[0])))) return;
    openChat(speaker);
    render(false, chatOpen);
  }
  function bodyChannel() {
    if (!canChat()) return '';
    if (encounters) {
      if ((state.over?.win && !chatOpen) || after) return '';
      const name=discovery && !chatOpen && !panel ? discovery.stamp(state,esc) : '';
      return name+encounters.render(state, chatOpen, assistantTurn, {
        assignment,topic:observedTopic,
        known: learned, roadTurn,
        esc, actions:Object.values(current).map(g => g[0]).filter(a => a.at === 'channel'),
        awards:only => awards(state.way.channel,only), renderTag, glyph
      });
    }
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
    const creditCost = n => clarity ? clarity.quantity('credit',-n) : n + ' Credit';
    const shortfall = n => 'Not enough Credit' + (clarity && n ? ' · ' + creditCost(n) : '');
    let html = `<div class="eyebrow">Step ${state.step + 1} · a stop</div>`;
    if (st.die) html += `<div class="rollbox">${die(st.die)}<span>Replacement ${st.looks} / ${R.looks}</span></div>`;
    if (th.kind === 'nothing') html += '<h2>Nothing here</h2>';
    const place = th.kind === 'supply' ? D.STOPS[th.id] : null;
    if (place) {
      html += `<h2>${mark('stop:' + th.id)}${esc(place.name)}</h2>`;
      if (th.id === 'certifier') html += `<p class="prompt">${esc(th.done ? th.result : D.CHANGES.certified.text)}</p>`;
      if (th.parts && !th.done) {
        if (!E.room(state)) html += `<p class="prompt">${NO_ROOM}</p>`;
        else if (!th.parts.some(it => E.canTake(state, it.id))) html += '<p class="prompt">Reserve full. No offer can enter view.</p>';
      }
      if (th.parts) html += `<div class="row">${th.parts.map((it, i) => offerCard(it, D.PARTS[it.id].cond - (it.worn ? 1 : 0), it.gone ? '<span class="na">Taken</span>' : current['get:' + i] ? button('get:' + i) : `<span class="na">${th.done ? '' : !E.canTake(state, it.id) ? 'Reserve full' : shortfall(th.price)}</span>`, it.gone)).join('')}</div>`;
      if (th.offers) {
        html += '<div class="row">';
        th.offers.forEach((id, i) => {
          if (!id) return;
          html += `<div class="card small dose"${window.PLEB_JOURNEY ? ` data-model="${id}" data-socket="${i}"` : ''}><div class="card-top"><span class="role">Dose</span><span class="cost">${clarity ? clarity.quantity('load',1) : 'costs 1 Load'} when used</span></div><div class="name">${esc(D.DOSES[id].name)}</div><div class="text">${esc(D.DOSES[id].text)}</div><div class="card-actions">${current['buy:' + i] ? button('buy:' + i) : `<span class="na">${th.done ? 'One a visit' : state.doses.length >= R.doseMax ? 'You hold all you can' : shortfall(place.price)}</span>`}</div></div>`;
        });
        html += '</div>';
      }
      if (th.id === 'clinic' && !Object.values(current).some(g => g[0].type === 'heal'))
        html += `<p class="prompt">${state.parts.some(p => p.cond < p.max) ? 'Heal 1 · ' + creditCost(place.price) : 'Nothing needs healing.'}</p>`;
    }
    if (state.route) html += `<p class="prompt">${esc(E.routeNotice(state))}</p>`;
    // A replacement or a pay-off you cannot pay for still shows, greyed, so its price is never a mystery.
    const broke = !st.preliminary && E.isOpen(state, 'look') && st.looks < R.looks && !current.look;
    const owed = place && place.pays && state.bills[place.pays] > 0 && !current['repay:' + place.pays];
    const own = buttons(a => a.at === 'stop') + (owed ? `<button class="btn" disabled>Pay off 1 ${E.BILL_NAMES[place.pays]} <span class="cost">${creditCost(place.repay)}</span></button>` : '');
    return html + (own ? `<div class="flow">${own}</div>` : '') +
      `<div class="flow">${broke ? `<button class="btn" disabled>${esc(D.KNOW.look.name)} <span class="cost">${creditCost(R.lookPrice)}</span></button>` : ''}${buttons(a => a.at === 'flow')}</div>`;
  }
  const winStage = () => `<div class="winscreen">${mark('you')}<p>You are out.</p>
    ${state.test?.result ? `<div class="final-value">${esc(D.TESTS[state.test.variant]?.name ?? "Final value")} <strong>${state.test.result.quote} / ${state.test.result.target}</strong></div>` : ''}
    ${chatButton()}<button class="btn quiet" data-ui="panel">${mark('map')}What you know${window.PLEB_NOTEBOOK?.badge(learned) || ''}</button>${opening ? '<button class="btn primary" data-ui="title">Title screen</button>' : '<button class="btn primary" data-ui="newgame">New game</button>'}
    <a class="run-log" href="log.html" target="_blank" rel="noopener">Review run ↗</a>${trace()}</div>`;
  function endStage() {
    const o = state.over, result = state.test && state.test.result ? resultLines(state.test.result) : '';
    const missed = state.test?.result?.pass === false;
    const reason = missed ? (state.test.variant === 'harvest' ? `<p>${esc(o.why)}</p>` : '') : `<h2>${esc(o.why)}</h2>`;
    if (trial) return `${reason}${result}${retry()}`;
    if (discovery && !o.win) return `<div class="end quiet-end">
      <div class="eyebrow">Body ${state.run} · ${o.kind==='left'?'Left at step':'Step'} ${o.step+1}</div>
      <div class="flow"><button class="btn primary" data-ui="new">Next body</button></div></div>`;
    // A completed legacy save may still show the previous return ending.
    let html = `<div class="end${o.kind === 'left' ? '' : ' loss'}"><div class="eyebrow">Body ${state.run} · ${o.kind === 'harvest' ? 'the last test passed' : 'stopped at step ' + (o.step + 1)}</div>${reason}${result}`;
    if (state.labels.length) {
      html += '<h3>What the System called you</h3><ul class="notes">';
      for (const l of state.labels) html += `<li><b>Step ${l.step + 1}:</b> ${esc(l.title)}${l.met ? ' <span class="flag good">did what it asked</span>' : ''}</li>`;
      html += '</ul>';
    }
    if (!o.nobody) html += `<p class="rule">Your body stays on the road, at step ${o.step + 1}.</p>`;
    return html + `<div class="flow"><button class="btn primary" data-ui="new">${opening ? "Next body" : "New run"}</button></div></div>`;
  }
  let logOpen = false;
  function log() {
    const lines = state.log.slice(-80);
    return `<details class="logfold"${logOpen ? ' open' : ''}><summary>${lastBox() || 'What happened'}</summary><div class="log" id="log">${lines.map(l => `<div class="line ${esc(l.kind)}">${esc(l.text)}</div>`).join('')}</div></details>`;
  }
  function savePins(pins, readQuestion) {
    if (changedElsewhere()) return false;
    const k = readKnown();
    window.PLEB_NOTEBOOK.setPins(k,pins,readQuestion);
    write(KNOWN,k);
    if (panel) panel = k;
    learned = k;
    // The part inspector keeps its underlying HUD mounted.
    if (!window.PLEB_NOTEBOOK.badge(k)) {
      const button = app.querySelector?.('[data-ui="panel"]');
      button?.querySelector('.pin-alert')?.remove();
      if (button?.dataset.baseTitle) {
        button.title = button.dataset.baseTitle;
        button.setAttribute('aria-label',button.title);
      }
    }
    return true;
  }
  function closeMap() {
    if (changedElsewhere()) return;
    panel = false;
    render();
    const opener = meterLink ? `[data-ui="meter"][data-b="${meterLink}"]` : '[data-ui="panel"]';
    meterLink = null;
    app.querySelector?.(opener)?.focus({preventScroll:true});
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
  let rolling = false;
  // Optional presentation receives a projection of the visible body only.
  // Never pass the deal, schedule, pending questions or hidden turn information.
  function present() {
    if (!window.PLEB_VIEW) return;
    // One learning record across all Journey controls. Practice and
    // background tabs cannot consume an introduction.
    if (clarity) {
      const view = window.PLEB_VIEW;
      view.tips = !trial && !lesson && !after && !panel && !chatOpen ? learned.learning : null;
      view.names = !!preferences?.names;
      view.temporary = temporary;
      view.bookTip = learned.examples?.tests?.text ? 'Your last test is saved here.' :
        learned.unscoredFall ? 'Your discoveries are saved here.' : null;
      view.rememberTip = id => {
        if (!view.tips?.enabled || document.hidden || changedElsewhere()) return;
        const k = readKnown();
        if (!k.learning?.enabled) return;
        (k.learning.labels ??= {})[id] = true;
        view.tips = k.learning;
        learned = k;
        write(KNOWN,k);
      };
    }
    const t = state.test;
    window.PLEB_VIEW.show(app, {
      run: state.run, step: state.step, phase: state.phase, intro: state.intro,
      ...(replay ? {replaying:true} : {}),
      ...(journal && state.bodies.length && !trial && !lesson && !replay && !after && !['wake','parts'].includes(state.intro)
        ? {remains:journal.remains(state, renderTag, esc)} : {}),
      ending: lesson ? undefined : state.over?.win ? 'escape' : state.over?.kind,
      ...(window.PLEB_GUIDE ? {capacity:E.slotsOf(state), milestone:window.PLEB_GUIDE.milestone(state)} : {}),
      score: t?.result?.quote ?? E.quote(state), target: t?.target ?? E.targetOf(state.step),
      stop: state.phase === 'stop' ? state.stop.thing.id : null,
      test: t?.variant, turn: lesson?.step === 'finish' ? 1 : t?.turn || 0, turns: t?.turns, pass: t?.result?.pass,
      parts: state.parts.filter(E.isShown).map(p => ({
        ...(families && knows(E.def(p).family) ? {sign:D.SIGNS[E.def(p).family].shape} : {}),
        id: p.id, uid: p.uid, condition: p.cond, max: p.max, value: cardValue(p), boon: p.boon
      }))
    });
  }
  // Borrow the normal turn renderer synchronously. Between draws the real
  // opening is always current, including for save checks and cross-tab events.
  function drawLesson(move) {
    const live = state;
    rolling = false;
    state = lesson.sample;
    try {
      const prior = move && canShow() ? new Map(state.parts.map(p => [p.uid, cardValue(p)])) : null;
      const balances = move && window.PLEB_GUIDE.balances(state);
      if (move && !lesson.advance(move)) return;
      fresh = Boolean(move);
      current = {};
      for (const action of lesson.allowedActions) current[action.key] = [action];
      app.dataset.lesson = lesson.step;
      app.classList.remove('late', 'rolled', 'roll-away', 'roll-stay');
      app.innerHTML = '<header class="top" inert><div></div></header>' + status() +
        '<div class="cols road"><div class="scene"><section class="stage">' +
        testStage() + '</section></div><main>' + body() + hand() + '</main></div>' + lesson.prompt();
      app.querySelector('.status').inert = true;
      present();
      if (move) {
        // Animate only the committed turn, never the next roll.
        if (move.type !== 'begin') showMoves();
        if (['work','act'].includes(move.type) && canShow()) window.PLEB_VIEW.perform?.([{uid:move.uid,active:true}]);
        showValueChanges(prior, state.fx);
        window.PLEB_GUIDE.showChanges(app, balances, state);
      }
      app.querySelector('.lesson button, .beacon button, .rig .handle:enabled')?.focus({preventScroll:true});
    } finally {
      state = live;
      fresh = false;
    }
  }
  // Animate a move once. Opening a sheet or reloading skips the animation.
  function render(moved, resumeReply = false) {
    if (families) learned = readKnown();
    if (app.dataset) delete app.dataset.lesson;
    // A redraw replaces the animated dice with their settled faces.
    rolling = false;
    const previous = app.querySelector?.('#thread'), reading = previous?.scrollTop;
    const wasOpen = app.querySelector?.('#channel[open]');
    const oldStamp = discovery && app.querySelector?.('.filed-name')?.getAttribute('aria-label');
    fresh = Boolean(moved);
    current = {};
    if (state.intro === 'wake' || state.intro === 'parts') {
      app.innerHTML = waking();
      present();
      return;
    }
    if (!after) for (const a of E.legalActions(state)) (current[a.key] = current[a.key] || []).push(a);
    if (picking && !current[picking]) picking = null;
    if (!picking) picked = null;
    const receipt = !after && window.PLEB_GUIDE && journal && state.over?.kind !== 'left' &&
      (state.test?.result || state.over?.kind === 'fall') && journal.receipt(state);
    const settled = state.over || state.test?.result;
    const resultOpen = receipt && !panel && !chatOpen && dismissedResult !== settled;
    let stage;
    const signing = !state.over && state.phase === 'sign';
    if (state.over) stage = endStage();
    else if (signing) stage = signStage();
    else if (state.phase === 'turning') stage = turningStage();
    else if (state.phase === 'body') stage = bodyStage();
    else if (state.phase === 'stop') stage = stopStage();
    else stage = testStage(resultOpen);
    const PICK = {hold: 'Choose the part to heal.', aim: 'Choose where the check lands.', swap: 'Choose the part it replaces.', transit: 'Choose the part it replaces.', act: 'Choose the part to destroy.', dose: 'Choose the part to heal.', bind: 'Choose the part it binds to.'};
    if (clarity) Object.assign(PICK,{aim:'Pick who takes the hit. Shunt takes their Value.',swap:'Choose a part to replace.',act:'Choose a part to destroy.',dose:'Choose a damaged part.'});
    const pickAction = picking && current[picking][0];
    if (clarity && pickAction?.kind === 'inherit') {
      const spare=state.parts.find(q=>q.uid!==pickAction.uid && !E.counts(state,q));
      if (spare) PICK.act='Destroy one. '+E.def(spare).name+' costs no Value.';
    }
    const prompt = pickAction?.kind === 'refresh' ? 'Choose a used part to ready.' :
      pickAction?.kind === 'aim' ? PICK.aim :
      pickAction?.kind === 'rest' ? 'Choose a part to heal.' : PICK[pickAction?.type] || 'Choose a part.';
    const finish = clarity ? 'Finish healing' : 'Heal 1 and hold';
    const pickBar = picking ? `<div class="pickbar">${picked !== null ? `<button class="btn primary" data-ui="finish-heal">${finish}</button> or choose another heal.` : prompt} <button class="btn quiet" data-ui="cancel">Cancel</button></div>` : '';
    // At a turning the System's strip is not drawn: no Credit, no bills. Its name for you stays.
    const away = !state.over && state.phase === 'turning';
    const firstHeap = state.intro && state.phase === 'stop';
    // The jellyfish is an invitation on the road. Only selecting it
    // reads the Atlas opening, including after a recap or a reload.
    let sheet = panel ? knowledge.html(state, panel, esc, emblem, visibleBills(), undefined, glyph) : discoveryWindow();
    if (revealed.size && !after) sheet += families.banner(revealed,state,glyph,esc);
    if (resultOpen) {
      const next = !trial && current.continue ? button('continue') :
        `<button class="btn primary" data-ui="dismiss-result">${trial ? 'Return to practice' : receipt.escaped ? 'See the ending' : 'Return to the road'}</button>`;
      sheet += window.PLEB_GUIDE.resultSheet(receipt,state,canChat(),next,state.pastTests || []);
    }
    // The sign screen is a screen of its own: the signs and your body, and nothing of the road, the System or the log.
    // It comes in after a yes with a short animation.
    if (!trial && state.over && state.over.win) app.innerHTML = winStage() + bodyChannel() + sheet;
    else if (signing) app.innerHTML = header() + (dev ? devBar() : '') + (SHOW ? showLine() : '') + `<div class="cols solo"><main>${nameRow(fx('look').length > 0 && Boolean(state.name.own))}<section class="stage sign${fx('accept').length ? ' arrive' : ''}">${stage}</section>${pickBar}${body()}</main></div>` + sheet;
    else app.innerHTML = header() + (dev && !state.intro ? devBar() : '') + outlook() + (away ? '' : status()) + (SHOW ? showLine() : '') +
      `<div class="cols road"><div class="scene">${away ? nameRow() : ''}<section class="stage${away ? ' voice' : ''}">${stage}${firstHeap || away ? '' : log()}</section></div>` +
      `<main>${pickBar}${body()}${hand()}</main></div>` + sheet + bodyChannel();
    if (!resultOpen && receipt && !chatOpen && !panel) {
      app.querySelector?.('.winscreen, .stage')?.insertAdjacentHTML('beforeend','<button class="btn" data-ui="result">Review result</button>');
    }
    if (!after) revealed.clear();
    const newStamp = discovery && app.querySelector?.('.filed-name');
    if (newStamp && !resultOpen && !wasOpen && (!oldStamp || oldStamp!==newStamp.getAttribute('aria-label')))
      newStamp.classList.add('imprint');
    present();
    if (window.PLEB_GUIDE) {
      if (resultOpen) {
        window.PLEB_GUIDE.review(app,receipt,esc,state.pastTests || []);
        const dialog = app.querySelector?.('.settled');
        if (dialog) {
          dialog.oncancel = e => {
            e.preventDefault();
            if (changedElsewhere()) return;
            dismissedResult = settled;
            render();
          };
          dialog.showModal();
          dialog.querySelector('footer button').focus({preventScroll:true});
          dialog.scrollTop = 0;
        }
      }
      if (state.crossing) window.PLEB_GUIDE.transition(app, state.crossing);
    }
    const map = app.querySelector?.('.knowledge');
    if (map) knowledge.mount(map, closeMap, keys => {
      if (changedElsewhere()) return;
      const k = readKnown();
      knowledge.readClues(k, keys);
      write(KNOWN, k);
      return true;
    }, meterLink ? (journal ? 'bill:' + meterLink : 'bills') : null, savePins);
    if (encounters) announceSpeakers();
    else updateMessageAlert();
    const chat = app.querySelector?.('#channel');
    if (chat && chatOpen) {
      chat.oncancel = e => {
        e.preventDefault();
        if (!changedElsewhere()) toggleChat();
      };
      chat.showModal();
      const price=chat.querySelector?.('.instrument-copy:not(.done) [data-price]');
      const key=price?.dataset.price, tips=learned?.learning;
      if (key && !preferences?.names && tips?.enabled && !tips.labels?.[key] && !tips.topics?.[key] &&
          !document.hidden && price.getClientRects().length && price.getBoundingClientRect().bottom<=innerHeight) {
        const k=readKnown();
        (k.learning.labels ??= {})[key]=true;
        learned=k;
        write(KNOWN,k);
        price.classList.add('teaching');
      }
    } else if (wasOpen && !map) {
      const opener = encounters ? '.presence.voice' : '.chat-button';
      const target = app.querySelector(wasOpen.classList.contains('boons') ? '[data-ui="panel"]' : opener);
      (encounters && !target?.getClientRects().length ? app.querySelector('.beacon button:enabled,.quiet-end [data-ui=new]') || app.querySelector('[data-ui="panel"]') : target)?.focus({preventScroll:true});
    }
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
    drawBonds();
    const discoveryDialog = app.querySelector?.('.discoveries');
    const reveal = () => {
      if (!discoveryDialog?.isConnected || changedElsewhere()) return;
      discoveryDialog.oncancel = e => { e.preventDefault(); closeDiscoveries(false); };
      discoveryDialog.showModal();
      discoveryDialog.scrollTop = 0;
    };
    if (app.classList) app.classList.remove('late', 'rolled');
    if (fresh) showMoves();
    if (discoveryDialog) reveal();
    fresh = false;
  }
  if (app.style) app.style.setProperty('--fx', `${R.acceptMs}ms`);
  if (typeof window.addEventListener === 'function') window.addEventListener('resize', drawBonds);

  // Pointing at a part's use, or at Hold, shows where the roll would go.
  function rollPoint(e) {
    if (rolling || after || (!state && !lesson)) return;
    const pointed = e.target.closest?.('[data-key]') || (!picking && window.PLEB_VIEW?.hoverAction?.(e.target));
    // A deliberate selection on the 3D HUD survives a pointer crossing a
    // label or a gap. An explicit action or target still takes precedence.
    const b = pointed || (window.PLEB_JOURNEY && !picking && window.PLEB_VIEW?.selectedAction?.());
    const k = b ? b.dataset.key : '';
    const proposal = b && current[k]?.[Number(b.dataset.n || 0)];
    // Picking a recipient doesn't change which part took the action.
    const actor = clarity && picking ? current[picking]?.[0] : proposal;
    const uid = actor && ['work','act'].includes(actor.type) &&
      (!clarity || (!actor.fatal && E.sees(lesson?.sample || state))) ? String(actor.uid) : null;
    app.querySelectorAll('.roll-here').forEach(c => c.classList.remove('roll-here'));
    app.classList.toggle('roll-away', uid !== null);
    app.classList.toggle('roll-stay', k === 'hold');
    if (uid !== null) { const c = app.querySelector(`[data-part="${uid}"]`); if (c) c.classList.add('roll-here'); }
    const t = (lesson?.sample || state).test;
    if (!lesson && showing() && t.variant === 'open' && !t.settled) {
      for (const token of app.querySelectorAll('.card > .field')) {
        const cardUid = Number(token.parentElement.dataset.part);
        const n = uid === String(cardUid) && (t.cortex || actor?.kind === 'lock') ? 2 + t.mod :
          proposal?.kind === 'name' && proposal.uid === cardUid && !proposal.fatal
          ? proposal.face + t.mod : E.fieldRoll(t, cardUid, uid === null ? t.aim : Number(uid));
        token.textContent = signed(n);
        token.className = 'rolltoken field ' + (n > 0 ? 'up' : n < 0 ? 'down' : 'flat');
      }
    }
    const card = picking && !e.target.closest?.('.face') && e.target.closest?.('[data-pick]');
    const choice = !b && card && pickFrom().find(a => String(pickOf(a)) === card.dataset.pick);
    const finish = picked!==null && e.target.closest?.('[data-ui="finish-heal"]') &&
      current[picking]?.find(a=>a.heal?.length===1 && a.heal[0]===picked);
    foresee(finish || choice || (proposal?.pick && b.dataset.n === undefined ? null : proposal));
    window.PLEB_VIEW?.refreshCounters?.();
  }
  if (window.PLEB_JOURNEY && window.PLEB_VIEW) window.PLEB_VIEW.preview = target => rollPoint({target});
  // Reuse the gauge preview while pointing at the same action. A redraw
  // creates new actions. Include the check but no optional follow-up.
  const projections = new WeakMap();
  function projection(a) {
    if (!a || after || rolling || (a.heal?.length > 1 && picked === null)) return;
    if (!projections.has(a)) projections.set(a,clarity.forecast(lesson?.sample || state,a));
    return projections.get(a);
  }
  function projectedValue(a) {
    const source = lesson?.sample || state;
    if (!a || source.phase !== 'act' || source.over || !E.sees(source) || a.fatal ||
        (a.heal?.length > 1 && picked === null)) return;
    if (!['work','act','hold','end-turn'].includes(a.type) &&
        !(a.type === 'dose' && source.test.played)) return;
    if (!projections.has(a)) {
      const sim = E.apply(E.clone(source), a);
      if (!sim.over && sim.phase === 'act' && sim.test.played) E.apply(sim, {type:'end-turn'});
      projections.set(a, sim.test.quotes[source.test.turn]);
    }
    return projections.get(a);
  }
  // The score a button leads to, drawn on the bar while you point at it. Never while the roll and the aim are hidden.
  function foresee(a) {
    const g = app.querySelector('.gauge');
    if (!g) return;
    if (clarity) {
      if (!window.PLEB_VIEW?.drawForecast) return;
      const plan = projection(a);
      const rest = projection(current.hold?.[0] || current.end?.[0]);
      const source = lesson?.sample || state;
      const price = a && a.cost ? E.priceOf(source,a) : {};
      const valve = source.phase === 'act' && E.coveringValve(source,price);
      const changes = valve ? {} : {...price};
      if (a?.type === 'repay') changes[a.bill] = -1;
      if (a?.type === 'dose' && a.bill && !a.fatal) changes[a.bill] = -Math.min(2,source.bills[a.bill]);
      const wear = {};
      if (price.cond) wear[a.uid] = price.cond;
      if (valve) wear[valve.uid] = E.def(valve).trigger.wear;
      // In Open Market, Cortex fixes Tender's own price but not its neighbors.
      const reroll = a?.kind==='rebid' && E.sees(source) && !plan;
      const locked = reroll && source.test.cortex ? String(a.uid) : null;
      return window.PLEB_VIEW.drawForecast(reroll ? {reroll:true,locked} : plan,rest,changes,wear);
    }
    const pre = g.querySelector('.g-pre'), next = g.querySelector('.g-next');
    pre.style.width = '0'; next.textContent = ''; g.classList.remove('to-ok', 'to-miss');
    const to = projectedValue(a);
    if (to === undefined) return;
    const q = Number(g.dataset.q), target = Number(g.dataset.target), max = Number(g.dataset.max), pc = n => Math.max(0, Math.min(n, max)) / max * 100;
    if (to === q && !lesson && !clarity) return;
    pre.style.left = pc(Math.min(q, to)) + '%'; pre.style.width = Math.abs(pc(to) - pc(q)) + '%';
    next.textContent = '→ ' + to;
    g.classList.add(to >= target ? 'to-ok' : 'to-miss');
  }
  // The real value stays in the card for layout and accessibility. Only
  // the temporary counter moves, and it disappears with the card on redraw.
  function showValueChanges(prior, moves) {
    if (clarity || !prior || state.over) return;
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
    // Guided practice keeps its turn summary in the menu.
    const origin = clarity ? app.querySelector('.gauge') : lesson && app.querySelector('.beacon');
    const f = (origin || from).getBoundingClientRect();
    let at = clarity && rolls.length ? 460 : 0;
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
      if (window.PLEB_VIEW?.land?.({uid: roll.uid, label: signed(n), blocker: roll.blocker}, at)) continue;
      fly(clarity ? clarity.faceInk(signed(n),false) : signed(n), 'rolltoken ' + (n > 0 ? 'up' : n < 0 ? 'down' : 'flat'), app.querySelector(`[data-part="${roll.uid}"]`), '.value', at);
    }
    if (rolls.length) at += 650;
    const lost = new Map();
    for (const [i, check] of checks.entries()) {
      const card = check.uid === null ? null : app.querySelector(`[data-part="${check.uid}"]`), start = at + i * 100;
      const harvest = state.test.variant === 'harvest';
      const drawn = window.PLEB_VIEW?.land?.({
        uid: check.uid, label: harvest ? 'harvest' : signed(-check.n), check: true,
        hit: check.hit, removed: Boolean(check.removed), blocker: check.blocker,
        stopped: check.stopped, intercepted: check.intercepted, broke: check.broke
      }, start);
      if (harvest) {
        if (!drawn) fly(emblem('harvest'), 'checktoken harvest', card, '.name', start, check.hit);
        if (card && check.removed) card.animate([{opacity:1}, {opacity:0, transform:'translateY(-12px)'}],
          {duration:320, delay:start+460, fill:'forwards'});
      } else if (!drawn) fly(clarity ? clarity.faceInk(signed(-check.n),true) : `−${check.n}<i class="heart on"></i>`, 'checktoken', card, '.hearts', start, check.hit);
      if (!card || !check.hit || check.removed) continue;
      const hearts = [...card.querySelectorAll(after ? '.hearts .heart.on' : '.hearts .heart:not(.on)')];
      if (after) hearts.reverse();
      const skip = lost.get(check.uid) || 0;
      for (const heart of hearts.slice(skip, skip + check.lost)) {
        const frames = clarity ? [{scale:1}, {scale:1.75,opacity:1}, {scale:1,opacity:after ? .3 : 1}] :
          [{transform: 'rotate(45deg) scale(1)'}, {transform: 'rotate(45deg) scale(1.9)', background: '#b3402e'}, {transform: 'rotate(45deg) scale(1)'}];
        if (drawn && !clarity) {
          frames[0].background = '#ff755f';
          frames[2].background = 'transparent';
        }
        heart.animate(frames, {duration: 520, delay: start + 400, fill: drawn ? 'both' : 'none'});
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
    // Lock the whole interval, including the previous check travelling to
    // its target. Only restore controls that were available before the roll.
    rolling = true;
    const actions = app.querySelectorAll('button[data-key]:enabled');
    for (const action of actions) action.disabled = true;
    from.setAttribute('aria-busy', 'true');
    if (clarity) foresee(null);
    window.PLEB_VIEW?.refreshCounters?.();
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
      if (done) {
        rolling = false;
        from.removeAttribute('aria-busy');
        for (const action of actions) action.disabled = false;
        app.classList.add('rolled');
        if (window.PLEB_JOURNEY) rollPoint({target:app});
      } else setTimeout(spin, 60 + frame * 9);
      window.PLEB_VIEW?.refreshCounters?.();
    };
    setTimeout(spin, wait);
  }
  if (typeof app.addEventListener === 'function') { app.addEventListener('mouseover', rollPoint); app.addEventListener('focusin', rollPoint); }

  if (typeof app.addEventListener === 'function') app.addEventListener('toggle', e => { if (e.target.classList && e.target.classList.contains('logfold')) { logOpen = e.target.open; const box = document.getElementById('log'); if (box) box.scrollTop = box.scrollHeight; } }, true);

  function showTitle(warning) {
    title = opening.inspect();
    preferences = read(SETTINGS,{});
    state = lesson = replay = picking = picked = replacing = dismissedResult = null;
    current = {};
    learned = {};
    unsavedKnowledge = null;
    chatOpen = panel = false;
    window.PLEB_VIEW.title?.();
    if (app.dataset) delete app.dataset.lesson;
    app.classList?.remove('testing','named-units');
    app.innerHTML = opening.title(title,warning);
    app.querySelector?.('.primary')?.focus({preventScroll:true});
  }
  function enterGame() {
    title = replacing = lesson = replay = picking = picked = dismissedResult = null;
    assistantTurn = roadTurn = assignedSign = null;
    chatOpen = panel = false;
    unsavedKnowledge = null;
    render();
    if (state.phase === 'setup' && !state.over) app.querySelector?.('.beacon button')?.focus({preventScroll:true});
  }
  function options(k) {
    return {enabled:preferences?.enabled ?? k?.learning?.enabled ?? true, names:!!preferences?.names};
  }
  function createGame(data) {
    const k = {runs:0,met:0,fresh:0,seen:{},...data.known};
    const history = data.status === 'history';
    const stage = history ? k.opening : {results:0,full:skipOpening};
    let run;
    try {
      run = E.newRun(Math.floor(Math.random()*1e9), {
        runs:k.runs,met:k.met,bodies:data.bodies,kept:data.kept,way:data.way,legacyWay:!!data.way,
        opening:stage,families:families.recognised(k)
      });
      journal.approach(run);
      k.learning ??= window.PLEB_GUIDE.learning(run,!history);
      k.learning.enabled = preferences?.enabled ?? k.learning.enabled;
      if (stage) k.opening = {...run.opening};
      knowledge.remember(k,run,false);
      k.met = Math.max(k.met,run.met);
    } catch { return showTitle('failed'); }
    if (temporary) {
      state = run;
      sync(false,k);
    } else {
      const status = opening.replace(title.records,run,k);
      if (status !== 'saved') return showTitle(status);
      state = run;
      lastSave = JSON.stringify(run);
    }
    skipOpening = false;
    enterGame();
  }
  function resumeGame(data) {
    preferences = read(SETTINGS,preferences);
    if (data.status === 'history') return createGame(data);
    if (!data.run) return showTitle();
    const saved = data.run;
    lastSave = data.records[0];
    saved.way ??= data.way;
    const legacy = !saved.way?.channel || Boolean(saved.way.channel.tip || (window.PLEB_CONNECTED && saved.way.channel.pending));
    try {
      state = E.resume(saved);
      delete state.intro;
      const k = {runs:0,met:0,fresh:0,seen:{},...data.known};
      if (!k.learning) k.learning = window.PLEB_GUIDE.learning(state,!!state.opening);
      // Saves from the earlier onboarding may have only demonstrated topics.
      // Carry those forward without offering a backlog of basic labels.
      if (!k.learning.labels) {
        const established = state.step || state.runsEnded || state.opening?.results || state.test?.result;
        k.learning.labels = established ? {goal:true,roll:true,hold:true,book:true} : {};
      }
      k.learning.topics ??= {};
      if (preferences?.enabled != null) k.learning.enabled = preferences.enabled;
      knowledge.remember(k,state);
      E.legalActions(state);
      if (!opening.same(data.records,opening.inspect().records)) return showTitle('changed');
      if (legacy) {
        write(WAY,state.way);
        write(SAVE,state);
      }
      if (JSON.stringify(k) !== data.records[1]) write(KNOWN,k);
    } catch { return showTitle('failed'); }
    enterGame();
  }
  function sheet(html) {
    app.insertAdjacentHTML('beforeend',html);
    const dialog = app.querySelector('.preferences');
    if (!dialog) return;
    dialog.oncancel = () => { replacing = null; };
    dialog.onclose = () => dialog.remove();
    dialog.showModal();
    dialog.querySelector('[autofocus], button')?.focus();
  }
  function showSettings() {
    const run = title ? title.run : state;
    const skip = title?.status === 'empty' ? !skipOpening :
      run?.opening && !run.opening.full && run.opening.results < 2;
    sheet(opening.settings(options(title ? title.known : readKnown()),skip,window.PLEB_VIEW.sound));
  }
  function setting(cmd,button) {
    const name = cmd === 'toggle-hints' ? 'enabled' : 'names';
    const value = !options(title ? title.known : readKnown())[name];
    preferences = {...preferences,[name]:value};
    write(SETTINGS,preferences);
    button.setAttribute?.('aria-pressed',String(value));
    const text = button.querySelector?.('span');
    if (text) text.textContent = value ? 'On' : 'Off';
    if (!state) return;
    const k = readKnown();
    k.learning ??= window.PLEB_GUIDE.learning(state);
    if (name === 'enabled') {
      k.learning.enabled = value;
      write(KNOWN,k);
      window.PLEB_VIEW.tips = k.learning;
    } else {
      window.PLEB_VIEW.names = value;
      app.classList?.toggle('named-units',value);
    }
    window.PLEB_VIEW.clearTip?.();
  }
  function skipStaging() {
    const fresh = title?.status === 'empty';
    const run = title ? title.run : state;
    if (!fresh && (!run?.opening || run.opening.full || run.opening.results >= 2)) return;
    if (!confirm(fresh ? 'Permanently skip the staged opening when you choose New game?' :
        'Permanently skip the staged opening? Future deals use the full pool. Your current body stays.')) return;
    if (title && !opening.same(title.records,opening.inspect().records)) return showTitle('changed');
    if (fresh) skipOpening = true;
    else {
      if (!title && changedElsewhere()) return;
      const next = {...run.opening,full:true};
      const updated = {...run,opening:next};
      if (temporary) write(SAVE,updated);
      else {
        const raw = JSON.stringify(updated);
        try {
          localStorage.setItem(SAVE,raw);
          if (storedRun() !== raw) throw Error();
        } catch { return showTitle('failed'); }
        lastSave = raw;
      }
      run.opening = next;
      const k = readKnown();
      k.opening = {...next};
      write(KNOWN,k);
      if (title) title = opening.inspect();
    }
    app.querySelector?.('.preferences')?.close();
  }
  function titleAction(cmd,event) {
    if (cmd === 'retry-storage') {
      if (title.status === 'interrupted') try { opening.recover(); } catch { /* Stay unavailable. */ }
      return showTitle();
    }
    if (cmd === 'unsaved') {
      temporary = true;
      window.PLEB_VIEW.temporary = true;
      return createGame({status:'empty'});
    }
    if (cmd === 'resume') return resumeGame(opening.inspect());
    if (!['new-game','replace'].includes(cmd)) return;
    if (!opening.same(title.records,opening.inspect().records)) return showTitle('changed');
    if (cmd === 'new-game' && title.status !== 'empty') {
      replacing = {title,at:event.timeStamp,x:event.clientX,y:event.clientY};
      return sheet(opening.confirmReplace);
    }
    if (cmd === 'replace' && (replacing?.title !== title || event.detail > 1 ||
        (event.detail && event.timeStamp - replacing.at < 450 &&
          Math.hypot(event.clientX-replacing.x,event.clientY-replacing.y) < 24))) return;
    createGame({status:'empty'});
  }
  const FATAL = 'That would end the run. Do it anyway?';
  app.addEventListener('click', e => {
    if (after || (!lesson && changedElsewhere())) return;
    // The dialog has no padding. Only a click on its backdrop targets it directly.
    if (chatOpen && e.target.id === 'channel') return toggleChat();
    const ui = e.target.closest('[data-ui]'), key = e.target.closest('[data-key]'), pk = e.target.closest('[data-pick]');
    const cmd = ui?.dataset.ui;
    if (opening && !lesson) {
      if (cmd === 'settings') return showSettings();
      if (cmd === 'back') {
        replacing = null;
        return app.querySelector?.('.preferences')?.close();
      }
      if (cmd === 'toggle-sound') return window.PLEB_VIEW.toggleSound(ui);
      if (cmd === 'toggle-hints' || cmd === 'toggle-names') return setting(cmd,ui);
      if (cmd === 'full-opening') return skipStaging();
      if (title && cmd !== 'replay-guide') return titleAction(cmd,e);
      if (cmd === 'title' && state.over?.win) {
        temporary = false;
        memory.clear();
        return showTitle();
      }
    }
    // Replays borrow the practice renderer. Keep the live turn and its save
    // untouched, including any pending choice of a part to replace.
    if (cmd === 'replay-guide' && window.PLEB_GUIDE && !replay && !lesson) {
      replay = {picking, picked, selection:window.PLEB_VIEW?.selectionId?.()};
      picking = picked = null;
      lesson = window.PLEB_GUIDE.lesson();
      return drawLesson();
    }
    if (lesson) {
      if (cmd === 'heap') {
        const {selection} = replay;
        ({picking, picked} = replay);
        replay = lesson = null;
        if (title) return showTitle();
        if (changedElsewhere()) return;
        render();
        if (selection) window.PLEB_VIEW.restoreSelection(selection);
        else app.querySelector?.('.run-menu > summary, .waking h1')?.focus({preventScroll:true});
      } else if (cmd === 'again') {
        lesson = window.PLEB_GUIDE.lesson();
        drawLesson();
      } else if (!rolling && key && current[key.dataset.key]) drawLesson(current[key.dataset.key][0]);
      return;
    }
    if (rolling && (key || pk)) return;
    if (clarity && picking && key && key.dataset.key !== picking && !chatOpen) return;
    if (key && current[key.dataset.key]) {
      const g = current[key.dataset.key];
      if (g[0].pick && key.dataset.n === undefined) { picking = picking === key.dataset.key ? null : key.dataset.key; picked = null; return render(); }
      const a = g[Number(key.dataset.n || 0)];
      if (e.detail > 1 && (a.at === 'channel' || (state.opening && a.at === 'flow'))) return;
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
      if (cmd === 'dismiss-result' || cmd === 'result') {
        dismissedResult = cmd === 'result' ? null : state.over || state.test?.result;
        return render();
      }
      if (cmd === 'read-clues' || cmd === 'defer-clues') return closeDiscoveries(cmd === 'read-clues');
      if (['wake','parts'].includes(state.intro) && ['inspect','heap','full'].includes(cmd)) {
        if (cmd === 'full') {
          // Skipping the introduction leaves the heap dot on the map.
          const k = readKnown();
          knowledge.dismiss(k, ['stop:heap']);
          write(KNOWN, k);
          delete state.intro;
        } else state.intro = cmd === 'inspect' ? 'parts' : 'play';
        sync(cmd !== 'full');
        render();
        const heading = app.querySelector?.('.waking h1, .stage h2');
        if (heading) { heading.tabIndex = -1; heading.focus({preventScroll:true}); }
        else app.querySelector?.('.run-menu > summary')?.focus({preventScroll:true});
        return;
      }
      if (cmd === 'close') return closeMap();
      if (encounters && ['boons','revisit-atlas','discover-atlas'].includes(cmd)) {
        const action = Object.values(current).map(g => g[0]).find(a => a.at === 'channel' &&
          (cmd === 'boons' ? a.type === 'assign' : a.type === 'reply' && a.id === (cmd==='discover-atlas' ? 'discover' : 'restart')));
        if (!action || !canChat() || e.detail > 1) return;
        panel = false;
        meterLink = assignedSign = roadTurn = assignment = null;
        if (cmd !== 'boons') {
          chatOpen = 'voice';
          return dispatch(action);
        }
        // Assigning a saved boon must never read a waiting Atlas line.
        chatOpen = 'boons';
        return render();
      }
      if (discovery && chatOpen && assignment) {
        const action=current[assignment.key]?.[0];
        if (cmd==='cancel-assign') { assignment=null; return render(); }
        if (cmd==='confirm-assign' && action?.type==='assign' && !(e.detail>1)) {
          assignment=null;
          return dispatch(action,true);
        }
      }
      if (discovery && chatOpen==='voice') {
        if (cmd==='replay-copy') return discovery.play(app.querySelector?.('#channel'));
        const observation=discovery.observation(state,learned,observedTopic);
        if (observation && assistantTurn?.fact) {
          if (cmd==='quiet-voice') {
            state.way.channel.quietVoice=true;
            write(WAY,state.way);
            write(SAVE,state);
            return toggleChat();
          }
          if (cmd==='observe') {
            recordConversation(k=>{
              const history=k.observations ??= [];
              if (!history.some(m=>m.reply===observation.reply && m.text===observation.text && m.where===observation.where))
                history.push(observation);
              k.lastSpeaker='signal';
            });
            assistantTurn={observation};
            return render();
          }
        }
      }
      if (encounters && ((!discovery && cmd === 'assistant') || cmd === 'voice')) return toggleChat(cmd);
      if (encounters && chatOpen === 'assistant' && cmd === 'road-ask' && !roadTurn) {
        if (e.detail > 1) return;
        recordConversation(k => {
          roadTurn = window.PLEB_ROAD_TALK.ask(state,k,chatOpen,ui.dataset.topic,ui.dataset.kind);
        });
        return render();
      }
      if (encounters && chatOpen && cmd === 'road-back' && roadTurn?.reply) {
        // Resume the same menu, including any unfinished reply or recap.
        roadTurn = {done:true};
        return render();
      }
      if (encounters && chatOpen === 'assistant' && cmd === 'ask') {
        recordConversation(k => { assistantTurn = encounters.ask(k,state,assistantTurn,ui.dataset.topic); });
        return render();
      }
      if (cmd === 'chat') return toggleChat();
      if (cmd === 'latest') {
        const thread = app.querySelector?.('#thread');
        thread.scrollTop = thread.scrollHeight;
        return;
      }
      if (cmd === 'jump') {
        if (!state.over) { state = E.giveUp(state); sync(); }
        if (state.way.channel.pending) return render();
        return start({previous:state, offer:Number(ui.dataset.i)});
      }
      if (cmd === 'new') {
        if (!state.over) {
          const prompt = state.step || state.test?.result
            ? 'Leave this body here? Its tag stays on the road.'
            : 'Stop here and retry the same body number?';
          const waiting = state.way.channel.pending || (state.way.channel.connected && !state.way.channel.connected.finished) ? ' Your unfinished exchange will stay open.' : '';
          if (!confirm(prompt + waiting) || changedElsewhere()) return;
          state = E.giveUp(state);
          sync();
          if (!state.over.nobody) return render();
        }
        return start({previous:state});
      }
      // Dev shortcuts. They change the saved run directly and are for testing only.
      if (['dev-bill','dev-credit'].includes(cmd) && !state.over && state.devFrom === undefined)
        state.devFrom = state.step + (state.test?.result ? 1 : 0);
      if (cmd === 'dev-bill' && !state.over) { const b = ui.dataset.b; state.bills[b] = Math.max(state.bills[b], R.billActsAt); if (!state.seen.includes('bill:' + b)) state.seen.push('bill:' + b); sync(); }
      if (cmd === 'dev-credit' && !state.over) { state.credit += 5; sync(); }
      if (cmd === 'dev-count') { state.way.count = {}; sync(); }
      if (!opening && cmd === 'newgame') {
        for (const name of [SAVE, KNOWN, BODIES, KEPT, WAY]) localStorage.removeItem(name);
        panel = false;
        unsavedKnowledge = null;
        return start({intro:true});
      }
      if (clarity && cmd === 'meter') return;
      if (cmd === 'panel' || cmd === 'meter') {
        meterLink = cmd === 'meter' ? ui.dataset.b : null;
        panel = readKnown();
        knowledge.remember(panel, state);
        if (journal && cmd === 'panel') {
          delete panel.notebookFresh;
          if (panel.learning) panel.learning.topics.book = true;
        }
        panel.fresh = panel.recent?.length || 0; // Older saves had a count without keys.
        write(KNOWN, panel);
      }
      if (cmd === 'finish-heal' && picked !== null) {
        const single = current[picking]?.find(a => a.heal?.length === 1 && a.heal[0] === picked);
        if (single) return dispatch(single);
        return;
      }
      if (cmd === 'cancel') {
        const source = current[picking]?.[0]?.uid;
        picking = picked = null;
        render();
        if (source) app.querySelector?.(`[data-part="${source}"] .handle`)?.focus({preventScroll:true});
        return;
      }
      if (cmd === 'dev') { dev = !dev; try { if (!temporary) localStorage.setItem(DEVKEY, dev ? 'on' : 'off'); } catch (e) { /* blocked storage: the setting lasts until reload */ } }
      if (!opening && cmd === 'forget' && confirm('Forget everything you know, every body you left and the big test log?') && !changedElsewhere()) {
        for (const name of [SAVE, KNOWN, BODIES, KEPT, WAY, L.KEY]) localStorage.removeItem(name);
        panel = false;
        unsavedKnowledge = null;
        return start({intro:true});
      }
      render();
    }
  });

  const asked = params.get('seed');
  const seeded = asked !== null && asked !== '' && !Number.isNaN(Number(asked));
  const plain = opening && !trial && !ALL && !SHOW && params.get('dev') !== '1' && !GIVEN && !seeded;
  const saved = plain ? null : read(SAVE, null);
  if (plain) showTitle();
  else if (trial) {
    const deal = params.get('deal');
    const reuse = /^[0-9]{1,9}$/.test(deal);
    const seed = reuse ? Number(deal) : Math.floor(Math.random() * 5e8);
    state = E.practice(seed, trial, Math.floor(Math.random() * 5e8), E.TRACK_IDS[gift - 1], onPart);
    render();
  } else if (seeded || GIVEN) start({seed:seeded ? Number(asked) : undefined, given:GIVEN});
  else if (saved && saved.version === 50) {
    saved.way ??= read(WAY, null);
    const legacy = !saved.way?.channel || Boolean(saved.way.channel.tip || (window.PLEB_CONNECTED && saved.way.channel.pending));
    state = E.resume(saved);
    if (legacy) {
      write(WAY, state.way);
      write(SAVE, state);
    }
    // An old save may predate its map. Restore known facts without
    // treating the whole current deal as discoveries made on this move.
    const k = readKnown();
    if (window.PLEB_GUIDE && state.guidance && !k.learning) k.learning = window.PLEB_GUIDE.learning(state);
    knowledge.remember(k, state);
    write(KNOWN, k);
    L.record(state);
    render();
  } else start({intro:!ALL && !SHOW && params.get('dev') !== '1'});
})();
