/* Game Prototype · rules engine.
   No screen code: a plain state object goes in, the same kind of object comes out.
   legalActions(state) lists every move open right now; apply(state, action) makes one.
   A step is an old body, a stop and a test. Optional exchanges live in
   s.way.channel. Only settled results can send a message or grant capacity.
   s.fx is what the last move did that the screen may animate. It changes no rule. */
(function (root) {
  'use strict';
  const D = (typeof module !== 'undefined' && module.exports) ? require('./data.js') : root.PLEB_DATA;
  const C = typeof module !== 'undefined' ? require('./channel.js') : root.PLEB_CHANNEL;
  const R = D.RULES, PARTS = D.PARTS, FAMILIES = D.FAMILIES, DOSES = D.DOSES, STOPS = D.STOPS,
    CHANGES = D.CHANGES, OPENS = D.OPENS, TRACKS = D.TRACKS, TALK = D.TALK, BOONS = D.BOONS, MASKNAME = D.MASKNAME;
  const naming = root.PLEB_NAMING;
  const TRACK_IDS = Object.keys(TRACKS);
  // The order the signs are drawn in. A sign is known to the screen by its place in this list, never by its family's name.
  const FAMILY_IDS = Object.keys(D.SIGNS);
  const BILL_NAMES = {debt: 'Debt', offload: 'Offload', load: 'Load'};
  const BILLS = ['debt', 'offload', 'load'];
  const STEPS = R.targets.length;
  const targetOf = step => R.targets[step];

  // ---------- helpers
  const clone = o => JSON.parse(JSON.stringify(o));
  // The generator's position is part of the state, so a copied state replays the same way.
  function rnd(s) {
    let t = (s.rng = (s.rng + 0x6D2B79F5) | 0);
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  }
  const pick = (s, list) => list[Math.floor(rnd(s) * list.length)];
  const roll = s => 1 + Math.floor(rnd(s) * 6);
  function shuffle(s, list) {
    const a = list.slice();
    for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd(s) * (i + 1)); const x = a[i]; a[i] = a[j]; a[j] = x; }
    return a;
  }
  const def = p => PARTS[p.id];
  const working = p => p.cond > 0;
  // isShown: it has a place in the body, so it counts, it acts, the System sees it and a check can be aimed at it.
  // A carried part is none of those, whatever boon it has.
  const isShown = p => p.shown;
  const boonKind = p => (p.boon ? BOONS[p.boon].kind : null);
  // A part that does things twice: each thing of its own runs twice for one use and one charge.
  const times = p => (boonKind(p) === 'twice' ? 2 : 1);
  // Whatever a part does goes through here, and its charge never does.
  function again(s, p, fn) {
    for (let i = 0; i < times(p); i++) fn();
    if (times(p) > 1) s.fx.push({kind: 'twice', uid: p.uid});
  }
  // A part no check can land on is off the System's file, so it cannot be certified.
  const certifiable = p => !(R.ghostNoCertify && boonKind(p) === 'unseen');
  const has = (p, id) => p.changes.includes(id);
  const byUid = (s, uid) => s.parts.find(p => p.uid === uid);
  const shownCount = s => s.parts.filter(p => p.shown).length;
  // One shown part for each boon: a sign that carries a boon has one place in a body. A second part of that sign is
  // carried, and can only take its sign-mate's place. A sign with no boon has no limit. leaving: a part about to go out of view.
  const signFull = (s, fam, leaving) => R.onePerBoon && Boolean(s.way.boons[fam]) &&
    s.parts.some(p => p.shown && p !== leaving && PARTS[p.id].family === fam);
  // The ceiling freezes at waking. Previewing a later step must use that same limit.
  const ceiling = s => s.way.channel.eligible;
  const slotsAt = (s, step) => Math.min(R.slots[Math.min(Math.floor(step / 2), R.slots.length - 1)], ceiling(s));
  const slotsOf = s => slotsAt(s, s.step + Number(Boolean(s.test?.result?.pass)));
  // Which parts exist yet: six of the 18 arrive later in the playthrough.
  const arrived = (s, id) => !PARTS[id].late || Object.hasOwn(s.way.channel.laterParts,id);
  // The count behind the Dev button: how each kind of part fared over the whole playthrough.
  const tally = (s, id, what) => { const c = s.way.count[id] = s.way.count[id] || {offered: 0, taken: 0, shown: 0, used: 0, broke: 0}; c[what] += 1; };
  const isBig = s => s.step % 2 === 1;
  const say = (s, text, kind) => { s.log.push({text, kind: kind || 'info'}); };
  // What this run has met. The screen keeps these between runs as "What you know".
  const see = (s, key) => { if (!s.seen.includes(key)) s.seen.push(key); };
  const passive = (s, type) => s.parts.find(q => isShown(q) && def(q).passive && def(q).passive.type === type && working(q));
  // A part that steps in by itself does so once a test: twice, if it does things twice, the repeat waiting for the next such thing.
  // Old saves can have a pending Valve or one remaining Glitch charge.
  const availableCharge = q => (def(q).trigger || def(q).passive?.type === 'keepdose') &&
    isShown(q) && working(q) && q.fired < times(q) &&
    (!def(q).act?.limited || q.armed || q.fired > 0);
  const defender = (s, type) => s.parts.find(q => def(q).trigger?.type === type && availableCharge(q));
  const keepingDose = s => s.parts.find(q => def(q).passive?.type === 'keepdose' && availableCharge(q));
  function fire(s, q) {
    q.fired += 1;
    if (q.fired >= times(q)) q.spent = true;
    if (q.fired > 1) s.fx.push({kind: 'twice', uid: q.uid});
    // A delayed effect is part of the original use. Older automatic
    // activations have no recorded part action and still count here.
    if (!def(q).act?.limited || !q.once) {
      tally(s, q.id, 'used');
      evidence(s, q);
    }
  }
  function costText(c) {
    const out = [];
    for (const b of BILLS) if (c[b]) out.push(`+${c[b]} ${BILL_NAMES[b]}`);
    if (c.credit) out.push(`${c.credit} Credit`);
    if (c.value) out.push(`−${c.value} Value`);
    if (c.cond) out.push(`${c.cond} Condition`);
    return out.join(' · ');
  }

  // ---------- what has appeared yet (data.js OPENS)
  const isOpen = (s, key) => s.all || !OPENS[key] || s.step + 1 >= OPENS[key].step;
  // Offload hides a turn's roll and aim until the player commits a move.
  const sees = s => R.showFirst && !(s && s.test && s.test.blind && !s.test.played);

  // ---------- bills, body, value
  // When a missed test ends the run, a body with too few working parts just misses: no separate rule.
  const MIN_WORKING = R.missEnds ? 0 : R.minWorking;
  const billLimit = s => { const vault = passive(s, 'carry'); return R.billMax + (vault ? times(vault) : 0); };
  // A fall or counted departure leaves a tag at the step where the body ended.
  function leaveBody(s, why) {
    naming?.freeze(s);
    const tag = s.bodyTitle ? {title:s.bodyTitle, words:[], standing:''} : nameTag(s);
    s.bodies.push({id: `r${s.run}-${s.seed}`, run: s.run, step: s.step, ...(s.over.kind === 'left' ? {left:true} : {}), name: tagText(tag), tag, why, read: false});
    while (s.bodies.length > R.bodiesMax) s.bodies.shift();
  }
  function end(s, kind, why) {
    if (s.over) return;
    s.over = {kind, win: kind === 'win', why, step: s.step};
    say(s, (kind === 'fall' ? 'The run ends. ' : '') + why, kind === 'fall' ? 'bad' : kind === 'left' ? 'info' : 'good');
    s.way.ended += 1;
    refreshName(s);
    if (kind === 'fall' || kind === 'left') leaveBody(s, why);
    if (kind !== 'left') post(s, kind);
    C.event(s, kind);
  }
  function checkEnd(s) {
    if (s.over) return;
    for (const k of BILLS) if (s.bills[k] >= billLimit(s)) return end(s, 'fall', `${BILL_NAMES[k]} reached its limit.`);
    if (s.parts.filter(working).length < MIN_WORKING) return end(s, 'fall', `Fewer than ${R.minWorking} of your parts still work.`);
  }
  function refuser(s) {
    const v = s.test && s.test.turn > 0 && s.phase === 'act' ? defender(s, 'refuse') : null;
    return v && (!R.valveChosen || v.armed) ? v : null;
  }
  // Part prices have one bill or Credit payment at most. Strain and other
  // Condition costs stay on the acting part even when the Valve covers it.
  function coveringValve(s, c) {
    const v = refuser(s);
    return v && ((c.credit && def(v).trigger.credit) || BILLS.some(b => c[b])) ? v : null;
  }
  function actionCost(s, c) {
    const v = coveringValve(s, c);
    if (!v) return costText(c);
    const wear = def(v).trigger.wear;
    return [costText({cond: c.cond}), wear ? `Valve pays ${wear} Condition` : 'Refused'].filter(Boolean).join(' · ');
  }
  // A refusal is a price the part pays by itself, so nothing steps in and it can break the part.
  function refuse(s, valve, what) {
    fire(s, valve);
    say(s, `${def(valve).name} refuses ${what}.`, 'good');
    const wear = def(valve).trigger.wear || 0;
    if (!wear || valve.cond <= 0) return;
    valve.cond = Math.max(0, valve.cond - wear);
    say(s, `${def(valve).name} loses ${wear} Condition.${valve.cond === 0 ? ' It is broken.' : ''}`, 'hurt');
    if (valve.cond === 0) tally(s, valve.id, 'broke');
  }
  function addBill(s, name, n, why) {
    if (n <= 0) return;
    const valve = refuser(s);
    if (valve) return refuse(s, valve, `+${n} ${BILL_NAMES[name]}${why ? ' (' + why + ')' : ''}`);
    s.bills[name] += n;
    see(s, 'bill:' + name);
    if (s.test && s.test.turn > 0 && !s.test.result) s.test.billed = true;
    say(s, `+${n} ${BILL_NAMES[name]}${why ? ' (' + why + ')' : ''}: now ${s.bills[name]} of ${billLimit(s)}.`, 'bill');
    checkEnd(s);
  }
  function damage(s, p, n, why) {
    const plate = defender(s, 'restore');
    if (plate) { fire(s, plate); say(s, `${def(p).name} would lose ${n} Condition${why ? ' (' + why + ')' : ''}. ${def(plate).name} prevents it.`, 'good'); return plate; }
    if (p.cond <= 0) return;
    const took = Math.min(n, p.cond);
    p.cond -= took;
    say(s, `${def(p).name} loses ${took} Condition${why ? ' (' + why + ')' : ''}.${p.cond === 0 ? ' It is broken.' : ''}`, 'hurt');
    if (p.cond === 0) tally(s, p.id, 'broke');
  }
  const repairable = p => !p.collected && p.cond < p.max;
  function heal(p, n) { if (p.collected) return 0; const before = p.cond; p.cond = Math.min(p.max, p.cond + n); return p.cond - before; }
  function healMostDamaged(s, n) {
    let done = 0;
    for (let i = 0; i < n; i++) {
      let worst = null;
      for (const p of s.parts) if (repairable(p) && (!worst || p.max - p.cond > worst.max - worst.cond)) worst = p;
      if (!worst) break;
      done += heal(worst, 1);
    }
    return done;
  }
  // What is printed on the card, as it is read: doubled (or more) by the boon of kind 'worth'.
  const printed = p => def(p).value * (boonKind(p) === 'worth' ? BOONS[p.boon].times : 1);
  // What a part is worth before anything it earns in a test.
  function standing(p) {
    let v = printed(p) + p.bonus + (R.grow ? (p.lv || 0) * R.grow.gain : 0);
    if (has(p, 'certified')) v += CHANGES.certified.gain;
    return v;
  }
  // The bond (the boon of kind 'bind'): two parts, for the rest of the body. A bound part at 0 still counts while the
  // other works in view. Both at 0: neither counts. A part at 0 does nothing either way.
  const mate = (s, p) => (p.bind ? byUid(s, p.bind) : null);
  function counts(s, p) {
    if (!p.shown) return false;
    if (working(p)) return true;
    const q = mate(s, p);
    return Boolean(q && !p.lapsed && q.shown && working(q));
  }
  // Stops (including saved stops) may still hold the previous turn's
  // adjustments. They belong only to that test and its result.
  const partValue = (s, p) => counts(s, p) ? Math.max(0, standing(p) + (s.test ? p.temp : 0)) : 0;
  // Only the score gets the second copy. Harvest still aims at actual Value.
  const maskActive = (s,p) => Boolean(s.test && p.played && boonKind(p)==='score');
  const contribution = (s,p) => partValue(s,p) * (maskActive(s,p) ? 2 : 1);
  const quote = s => s.parts.reduce((n, p) => n + contribution(s, p), 0);
  const dodges = (s,p) => boonKind(p)==='dodge' && !s.test.dodged;
  function grantBurst(s,p) {
    if (boonKind(p)!=='burst' || s.test.refunded || p.played) return;
    s.test.refunded = true;
    s.test.extra += 2;
    s.fx.push({kind:'burst',uid:p.uid});
  }
  // The System only learns from parts it can see doing something.
  const evidence = (s, p) => {
    if (!isShown(p)) return;
    naming?.used(s,p);
    learn(s, p);
    const f = def(p).family;
    s.evidence[f] = (s.evidence[f] || 0) + 1;
    // Keep the actual example, including parts that stepped in on their own.
    if (D.identity && !s.practice) (s.lastUse ??= {})[f] = R.nameMarks && p.boon === 'ghost' ? null : p.id;
  };
  function gain(s, p, n, why) {
    if (!isShown(p)) return;
    p.temp += n;
    say(s, `${def(p).name} +${n} value${why ? ' (' + why + ')' : ''}.`, 'gain');
  }
  function lose(s, p, n, why) {
    const plate = defender(s, 'restore');
    if (plate) { fire(s, plate); say(s, `${def(p).name} would lose ${n} value${why ? ' (' + why + ')' : ''}. ${def(plate).name} prevents it.`, 'good'); return plate; }
    p.temp -= n;
    say(s, `${def(p).name} −${n} value${why ? ' (' + why + ')' : ''}.`, 'hurt');
  }

  // ---------- parts
  const entersView = (s, id) => shownCount(s) < slotsOf(s) && !signFull(s, PARTS[id].family);
  function addPart(s, id, opts) {
    const d = PARTS[id];
    // A new part goes into the body only while there is an open place and its sign, if it carries a boon, has none in view. Otherwise it is carried.
    const p = {uid: s.nextUid++, id, cond: d.cond, max: d.cond, bonus: 0, temp: 0, shown: entersView(s, id), spent: false, played: false,
      echo: 0, once: false, frees: 0, fired: 0, primed: false, armed: false, changes: [], bind: null, lapsed: false, boon: null};
    Object.assign(p, opts || {});
    p.lv = levelOf(s.kept[id]);
    // A boon is on the family, so every part that wears the sign has it, in every body.
    p.boon = s.way.boons[d.family] || null;
    s.parts.push(p);
    naming?.observe(s);
    tally(s, id, 'taken');
    meet(s, d.family);
    if (!p.shown) see(s, 'carry');
    if (R.certifiedKept && s.kept[id] && s.kept[id].changes.includes('certified') && !has(p, 'certified') && certifiable(p)) p.changes.push('certified');
    return p;
  }
  // s.kept: {partId: {changes, uses}}, a record by kind of part that lasts across bodies. It holds 'certified' only when
  // RULES.certifiedKept is on, and the count of uses only when the RULES.grow trial is on. Both are off.
  const levelOf = k => (R.grow && k ? R.grow.at.filter(n => (k.uses || 0) >= n).length : 0);
  function learn(s, p) {
    if (!R.grow || p.learned || s.over || !['setup', 'act'].includes(s.phase)) return;
    p.learned = true;
    const k = keptRec(s, p.id), was = levelOf(k);
    k.uses = (k.uses || 0) + 1;
    const lv = levelOf(k);
    if (lv === was) return;
    for (const q of s.parts) if (q.id === p.id) q.lv = lv;
    see(s, 'level');
    say(s, `${def(p).name} grows: level ${lv + 1}.`, 'good');
  }
  const keptRec = (s, id) => (s.kept[id] = s.kept[id] || {changes: []});
  const keptChanges = (s, id) => (R.certifiedKept && s.kept[id] ? s.kept[id].changes.slice() : []);
  const canSwap = () => R.swap;
  // Equipping a boon may displace more parts than the reserve normally
  // accepts. Keep them all. Only a new part that must be carried needs room there.
  const reserveOpen = s => s.parts.length - shownCount(s) < R.carryMax;
  const room = s => shownCount(s) < slotsOf(s) || reserveOpen(s);
  // Whether this kind of part can be taken now. One that its sign keeps out of view needs a carried place of its own.
  // An assignment or swap can change eligibility after a heap is dealt.
  function canTake(s, id) {
    return reserveOpen(s) || entersView(s, id);
  }
  function certify(s, p) {
    p.changes.push('certified');
    if (R.certifiedKept) {
      const k = keptRec(s, p.id);
      if (!k.changes.includes('certified')) k.changes.push('certified');
      for (const q of s.parts) if (q !== p && q.id === p.id && !has(q, 'certified') && certifiable(q)) q.changes.push('certified');
    }
    see(s, 'change:certified');
  }
  function removePart(s, p) {
    naming?.removed(s,p);
    // P: a bound part that is destroyed is simply gone. The other is unbound, and may bind again.
    const q = mate(s, p);
    if (q) { q.bind = null; q.lapsed = false; }
    s.parts.splice(s.parts.indexOf(p), 1);
    if (s.test && s.test.aim === p.uid) s.test.aim = null;
    if (s.test && s.test.second === p.uid) s.test.second = null;
  }

  // ---------- the hidden record: what was spoken, what is on offer, the boons. It all carries from body to body.
  const zero = () => { const o = {}; for (const t of TRACK_IDS) o[t] = 0; return o; };
  // spoken: times you have spoken each way, ever. side: lines of that way's side heard so far.
  // ready: its boon has been offered and the body was given up before the yes. held: you said yes to it, for good.
  // recent: the ways in the order last spoken, latest first. lastSaid: the one last line on a held way has been said. boons: {family: way}, for good. met: families met on a card.
  // story: parts of the story told. mail: what has happened since the last turning. inbox: the thread. ended: bodies that have ended.
  function newWay(w) {
    const x = Object.assign({spoken: {}, side: {}, ready: {}, held: {}, lastSaid: {}, boons: {}, met: [], story: 0, mail: [], inbox: [], ended: 0, recent: [], count: {}}, clone(w || {}));
    delete x.key; // Older version 50 saves. All other progress carries over.
    for (const k of ['spoken', 'side']) x[k] = Object.assign(zero(), x[k]);
    return x;
  }
  function post(s, cause) { if (!s.way.mail.includes(cause)) s.way.mail.push(cause); }
  const meet = (s, fam) => { if (!s.way.met.includes(fam)) s.way.met.push(fam); };
  // For testing: a record that starts part-way along, e.g. {spoken: {mask: 2}, boons: {ghost: 'Exit'}}. A family may be given by its place in the list of signs.
  function wayWith(way, given) {
    const w = newWay(way), g = given || {};
    for (const t of TRACK_IDS) {
      if (g.spoken && g.spoken[t] !== undefined) w.spoken[t] = Math.max(0, Math.floor(Number(g.spoken[t])) || 0);
      const x = g.boons ? g.boons[t] : undefined, fam = FAMILY_IDS.includes(x) ? x : FAMILY_IDS[Number(x)];
      // A Dev preset cannot change the set of open tracks underneath a
      // saved menu, or take a sign already reserved for the next test.
      if (w.channel?.pending || w.channel?.assignments[fam]) continue;
      if (x === undefined || x === '' || !fam || w.boons[fam] || w.held[t]) continue;
      w.boons[fam] = t;
      w.held[t] = true;
      if (!w.met.includes(fam)) w.met.push(fam);
    }
    // The other voice is silent through the first body. Starting part-way along means that body is behind you.
    w.ended = Math.max(w.ended, 1);
    return w;
  }

  // A saved turning (or explicit Dev offer) can finish. No new turnings on the road.
  const turningAt = (s, step) => !s.over && step === s.step && Boolean(s.turning);
  // Everything said at a turning goes on the screen and into the thread. Nothing of the System's is ever passed here.
  function voice(s, text, you) {
    s.turning.lines.push({text, you: Boolean(you)});
    if (R.inbox) s.way.inbox.push({text, you: Boolean(you), run: s.run});
  }
  const opening = g => (g.part === null ? TALK.standing : TALK.story[g.part]);
  const talks = w => TRACK_IDS.reduce((n, t) => n + w.spoken[t], 0);
  const everOffered = w => TRACK_IDS.some(t => w.ready[t] || w.held[t]);
  // The way spoken most. On a tie, the one spoken latest among those tied.
  function mostSpoken(w) {
    const top = Math.max(...TRACK_IDS.map(t => w.spoken[t]));
    return (w.recent || []).concat(TRACK_IDS).find(t => w.spoken[t] === top);
  }
  function turningActions(s) {
    const g = s.turning, out = [];
    // i is a place in a list. Nothing in a reply's button tells which way it is.
    const talk = (type, i, label) => out.push({type, i, key: `${type}:${i}`, at: 'talk', label});
    if (g.stage === 'reply') TRACK_IDS.forEach((t, i) => talk('t-reply', i, opening(g).replies[t]));
    if (g.stage === 'further') TALK.sides[g.way][g.side].further.forEach((f, i) => talk('t-further', i, f.you));
    // An offer cannot be turned down: the two replies are both a yes.
    if (g.stage === 'yes') TALK.offer[g.way].yes.forEach((y, i) => talk('t-yes', i, y));
    if (g.stage === 'end') out.push({type: 't-go', key: 't-go', at: 'flow', label: 'Go on'});
    return out;
  }
  function applyTurning(s, a) {
    const g = s.turning, w = s.way;
    if (a.type === 't-reply') {
      const t = g.way = TRACK_IDS[a.i];
      voice(s, opening(g).replies[t], true);
      w.spoken[t] += 1;
      w.recent = [t].concat((w.recent || []).filter(x => x !== t));
      // Held: the way is still one of the four. One last line on it, then a plain one.
      if (w.held[t]) { voice(s, w.lastSaid[t] ? TALK.held[t].plain : TALK.held[t].last); w.lastSaid[t] = true; g.stage = 'end'; return; }
      // Its boon is offered once the way has been spoken often enough.
      // The floor: by R.offerFloorTalks talks with no boon ever offered, the way spoken most is offered instead. That
      // offer is an offer like any other, so it can only come once.
      let offer = w.ready[t] || w.spoken[t] >= R.speaksToOffer ? t : null;
      if (!offer && R.offerFloorTalks > 0 && !everOffered(w) && talks(w) >= R.offerFloorTalks) offer = mostSpoken(w);
      if (offer) {
        voice(s, w.ready[offer] ? TALK.offer[offer].again : TALK.offer[offer].voice);
        w.ready[offer] = true;
        g.way = offer;
        g.stage = 'yes';
        return;
      }
      const lines = TALK.sides[t];
      g.side = Math.min(w.side[t], lines.length - 1);
      w.side[t] += 1;
      voice(s, lines[g.side].voice);
      g.stage = R.furtherReplies ? 'further' : 'end';
      return;
    }
    if (a.type === 't-further') { const f = TALK.sides[g.way][g.side].further[a.i]; voice(s, f.you, true); voice(s, f.voice); g.stage = 'end'; return; }
    // Either yes accepts the boon at once. Which one was said changes nothing.
    if (a.type === 't-yes') { voice(s, TALK.offer[g.way].yes[a.i], true); return accept(s, g.way); }
    if (a.type === 't-go') { s.turning = null; return goOn(s, g.back); }
  }
  // The boon is yours from the yes, whatever becomes of this body. The sign screen follows.
  function accept(s, t) {
    const back = s.turning.back;
    s.way.held[t] = true;
    s.way.ready[t] = false;
    s.turning = null;
    C.importAwards(s);
    s.fx.push({kind: 'accept'});
    startSign(s, t);
    s.sign.back = back ?? null;
  }
  // After the talk: the small test ahead, played as normal. back: the talk was brought on early by offerNow, and the
  // body goes on from where it stood, with no second talk.
  function goOn(s, back) {
    C.importAwards(s);
    if (!back) return startTest(s);
    s.phase = back;
  }
  // For testing only: the voice offers a way's boon at the first stop of a body, without the talk. i: the way's place in the list.
  function offerNow(s, i) {
    const t = TRACK_IDS[i];
    if (!t || s.over || s.way.channel.pending || !['stop', 'body'].includes(s.phase) || s.step !== 0 || s.test || s.way.held[t]) return false;
    s.turning = {stage: 'yes', lines: [], way: t, part: null, side: null, back: s.phase};
    s.phase = 'turning';
    voice(s, s.way.ready[t] ? TALK.offer[t].again : TALK.offer[t].voice);
    s.way.ready[t] = true;
    return true;
  }

  // ---------- the sign screen: it opens the moment a boon is accepted. One sign is picked, and the boon is on its family for good.
  function signsOpen(s) {
    const free = FAMILY_IDS.filter(f => !s.way.boons[f] && !s.way.channel?.assignments[f]), met = free.filter(f => s.way.met.includes(f));
    // If every sign you have met already carries a boon, the rest are shown.
    return R.signsOffered === 'met' && met.length ? met : free;
  }
  // Finish just the sign screen already in progress. Other awards remain optional.
  function startSign(s, t) {
    s.sign = {track: t, signs: signsOpen(s), picked: null, waking: false, back: null};
    s.phase = 'sign';
    say(s, 'A sign.', 'move');
  }
  function signActions(s) {
    const g = s.sign;
    if (g.picked) return [{type: 'sign-go', key: 'sign-go', at: 'flow', label: 'Go on'}];
    return g.signs.map(f => ({type: 'sign-pick', i: FAMILY_IDS.indexOf(f), key: 'sign:' + FAMILY_IDS.indexOf(f), at: 'sign', label: ''}));
  }
  function equip(s, f, track) {
    for (const p of s.parts) if (def(p).family === f) {
      p.boon = track;
      // P: a part certified earlier in this body loses that the moment no check can land on it.
      if (!certifiable(p)) p.changes = p.changes.filter(c => c !== 'certified');
    }
    // The sign now has one place in the body: of its parts in view, the first stays and the rest are carried.
    if (R.onePerBoon) s.parts.filter(p => p.shown && def(p).family === f).slice(1).forEach(p => { p.shown = false; see(s, 'carry'); say(s, `You carry ${def(p).name}.`, 'info'); });
    // With every carried place taken, a carried part that can come out takes the place left open.
    while (s.parts.length - shownCount(s) > R.carryMax) {
      const c = s.parts.find(p => !p.shown && !signFull(s, def(p).family));
      if (!c) break;
      c.shown = true;
      say(s, `You bring out ${def(c).name}.`, 'info');
    }
  }
  function applySign(s, a) {
    const g = s.sign;
    if (a.type === 'sign-pick') {
      const f = FAMILY_IDS[a.i];
      s.way.boons[f] = g.track;
      g.picked = f;
      equip(s, f, g.track);
      s.fx.push({kind: 'look', i: a.i});
      say(s, BOONS[g.track].text, 'change');
      return;
    }
    s.sign = null;
    if (g.waking) return enterStep(s);
    // The small test ahead is played as normal, for its normal pay.
    goOn(s, g.back);
  }

  // ---------- a new run
  // opts.bodies: the bodies earlier runs left. opts.runs: runs ended so far. opts.met: old bodies met so far.
  // opts.all: everything open from the start. opts.kept: what is kept by kind of part (see addPart).
  // opts.way: what was spoken, the boons and the thread, carried from body to body.
  const firstParts = ['payroll', 'governor', 'bud'];
  const broader = [...firstParts, 'eye', 'furnace', 'membrane', 'tender'];
  const staged = s => s.opening && !s.opening.full && s.opening.results < 2;
  function newRun(seed, opts) {
    const o = opts || {};
    // Keep the shuffle off the deal's stream. The schedule belongs to this body alone.
    const schedule = shuffle({rng: seed ^ 0x5054050}, Object.keys(D.BIG)).slice(0, 2).concat('harvest');
    const s = {version: 50, schedule, seed, rng: seed | 0, run: (o.runs || 0) + 1, runsEnded: o.runs || 0, met: o.met || 0, all: Boolean(o.all),
      credit: R.startCredit, bills: {debt: 0, offload: 0, load: 0}, parts: [], nextUid: 1, doses: [],
      step: 0, phase: 'stop', meet: null, stop: null, route: null, test: null, name: null, maskName: null, labels: [],
      turning: null, sign: null, fx: [],
      evidence: {}, bodies: clone(o.bodies || []), kept: clone(o.kept || {}), way: newWay(o.way), metRun: [], seen: [], log: [], over: null};
    // Only the Journey caller opts in. The outstanding stop belongs to this
    // body, while completed results and the focused offer survive a wake.
    if (o.opening) {
      s.opening = clone(o.opening);
      if (staged(s) && !s.opening.results) s.deferHeap = true;
    }
    C.wake(s, o.layout ?? seed, {legacy:o.legacyWay && !s.way.channel, families:o.families});
    activateAwards(s);
    // A record written while certified was for good may still hold it. With the switch off it is dropped here.
    if (!R.certifiedKept) for (const id of Object.keys(s.kept)) s.kept[id].changes = s.kept[id].changes.filter(c => c !== 'certified');
    const ids = Object.keys(PARTS).filter(id => arrived(s, id));
    const pool = s.deferHeap ? firstParts : staged(s) ? ids.filter(id => broader.includes(id) || PARTS[id].late) : ids;
    // Keep the flexible third slot open to the Gland as a second producer.
    // Its action changes role without disturbing previously seeded trios.
    const of = slot => pool.filter(id => slot === 'flex'
      ? PARTS[id].role === 'support' || PARTS[id].act?.type === 'inherit'
      : PARTS[id].role === slot);
    // Keep the seeded deal groups stable as action limits change. Governor can
    // pair with any support, and Cortex remains a guaranteed opening action.
    const usable = id => {
      const {work,act} = PARTS[id];
      return work || (act && act.type !== 'inherit' && (!act.limited || ['guard','lock'].includes(act.type)));
    };
    // Waking deals at most one part of a sign that carries a boon.
    const start = [];
    const fits = id => !(R.onePerBoon && s.way.boons[PARTS[id].family] && start.some(x => PARTS[x].family === PARTS[id].family));
    const from = (role, also) => { const all = of(role).filter(id => !also || also(id)), ok = all.filter(fits); return pick(s, ok.length ? ok : all); };
    start.push(from('producer', id => !!PARTS[id].work));
    start.push(from('defender'));
    // Keep a usable support with Plate or Valve.
    start.push(from('flex', usable(start[1]) ? null : usable));
    const rest = shuffle(s, ids.filter(id => !start.includes(id)));
    while (start.length < R.startParts && rest.length) { const id = rest.pop(); if (fits(id)) start.push(id); }
    for (const id of start.slice(0, Math.max(1, R.startParts))) {
      tally(s, id, 'offered');
      addPart(s, id);
      // P: a Vault you wake with comes with a dose too, dealt, since waking has no moment to choose.
      if (PARTS[id].withDose && s.doses.length < R.doseMax) s.doses.push(pick(s, standardDoses()));
    }
    say(s, `Run ${s.run}. You come to with ${s.parts.length} parts and ${s.credit} Credit.`, 'depth');
    enterStep(s);
    refreshName(s);
    return s;
  }
  // Preserve an old final test already on the table, including its hidden draws.
  // Anything still ahead on the road uses the new finale.
  function resume(s) {
    s.way = newWay(s.way);
    C.migrate(s);
    naming?.resume(s);
    if (s.meet) delete s.meet.pieces;
    if (!s.over && !(s.step === STEPS - 1 && s.test)) {
      s.schedule[2] = 'harvest';
      if (s.step >= STEPS - 2) see(s, 'big:harvest');
    }
    return s;
  }

  // Isolated practice uses the opening deal, extended to five places for Harvest.
  // A practice boon attaches to one sign without changing the deal or real progress.
  function practice(seed, id, rng, boon, partIndex = 0) {
    const s = newRun(seed);
    s.practice = true;
    delete s.bodyHistory;
    if (id === 'harvest') {
      s.step = STEPS - 1;
      s.run = 5;
      s.way.channel.eligible = 5;
      const pool = shuffle(s, Object.keys(PARTS).filter(k => !s.parts.some(p => p.id === k)));
      while (s.parts.length < slotsOf(s) && pool.length) addPart(s, pool.pop());
      if (TRACK_IDS.includes(boon) && s.parts[partIndex]) {
        const family = def(s.parts[partIndex]).family;
        s.way = wayWith(s.way, {boons:{[boon]: family}});
        for (const p of s.parts) if (def(p).family === family) {
          p.boon = boon;
          p.shown = p === s.parts[partIndex];
        }
      }
      refreshName(s);
    } else {
      s.step = 1;
      s.schedule = [id, s.schedule.find(other => other !== id), 'harvest'];
    }
    s.seen = ['big:' + id];
    s.rng = rng;
    return apply(s, {type:'leave'});
  }

  // Stop at an unread body once. Its record stays on the road.
  function enterStep(s) {
    s.stop = null;
    s.test = null;
    s.meet = null;
    if (!isBig(s)) see(s, 'big:' + s.schedule[s.step / 2]);
    say(s, `Step ${s.step + 1}.`, 'depth');
    const here = s.bodies.filter(b => b.step === s.step && !b.read && !s.metRun.includes(b.id));
    if (!here.length) return reachStop(s);
    const b = pick(s, here);
    s.metRun.push(b.id);
    s.met += 1;
    b.read = true;
    s.meet = {id: b.id, run: b.run};
    s.phase = 'body';
    see(s, 'body');
    say(s, 'One of your bodies lies here.' + (b.run == null ? '' : ` It ended on run ${b.run}.`), 'move');
  }
  function reachStop(s) {
    s.meet = null;
    if (s.deferHeap && !s.step) return startTest(s);
    makeStop(s, s.deferHeap && s.step === 1);
  }
  const bodyHere = s => (s.meet ? s.bodies.find(b => b.id === s.meet.id) || null : null);
  function meetActions(s) {
    return arrangeActions(s).concat({type: 'walk', key: 'walk', at: 'flow', label: 'Walk on'});
  }

  // ---------- a stop: one thing is there. Use it, pay to replace it, or move on.
  const supplyUseful = (s, id) => (id === 'clinic' ? s.parts.some(repairable)
    : id === 'dispensary' ? s.doses.length < R.doseMax || s.bills.load > 0
    : id === 'desk' ? s.bills.offload > 0 || (R.deskChoice && canRoute(s)) : id === 'certifier' ? s.parts.some(p => !has(p, 'certified') && certifiable(p)) : true);
  function drawSupply(s, had) {
    const bag = [];
    for (const id of Object.keys(STOPS)) if (!had.includes(id) && supplyUseful(s, id)) for (let i = 0; i < STOPS[id].weight; i++) bag.push(id);
    return bag.length ? pick(s, bag) : 'lender';
  }
  function makeSupply(s, id) {
    const d = STOPS[id], th = {kind: 'supply', id, done: false, first: null, result: null};
    if (id === 'dispensary') th.offers = shuffle(s, standardDoses()).slice(0, d.offers);
    if (id === 'heap') {
      // Only parts that have arrived, and never one that could be neither shown nor carried.
      const owned = new Set(s.parts.map(p => p.id));
      const can = Object.keys(PARTS).filter(id => arrived(s, id) && canTake(s, id));
      const other = can.filter(id => !owned.has(id));
      th.price = s.step > 0 && !s.stop.preliminary ? R.heapPrice : 0;
      let offers;
      if (staged(s)) {
        const available = shuffle(s, other);
        const introductory = available.filter(x => broader.includes(x) || x === 'plate' || PARTS[x].late);
        const producer = other.includes('eye') ? 'eye' :
          introductory.find(x => broader.includes(x) && PARTS[x].role === 'producer');
        th.focused = !s.opening.resolved;
        const preferred = th.focused ? [producer, 'plate'].filter(x => other.includes(x)) : [];
        offers = [...new Set([...preferred, ...introductory, ...available])];
      } else offers = shuffle(s, other.length >= d.offers ? other : can);
      th.parts = offers.slice(0, d.offers)
        .map(x => ({id: x, worn: rnd(s) < R.wornChance, gone: false}));
      for (const it of th.parts) { meet(s, PARTS[it.id].family); tally(s, it.id, 'offered'); }
    }
    return th;
  }
  const standardDoses = () => Object.keys(DOSES).filter(id => R.extraDoses || !DOSES[id].extra);
  // The stops you can be sent to. The heap is not one: it stands where it stands.
  const ROUTES = ['clinic', 'lender', 'dispensary', 'certifier'];
  function setThing(s, th) {
    const st = s.stop;
    st.thing = th;
    if (th.kind === 'supply') { st.had.push(th.id); see(s, 'stop:' + th.id); say(s, `${STOPS[th.id].name}.`, 'move'); }
    if (th.kind === 'nothing') say(s, 'Nothing here.', 'info');
  }
  // A chosen destination waits through any guaranteed heap, including after a reload.
  const heapAt = (s, step) => (R.heapAtStart && step === 0) ||
    (R.heapAtGrowth && step > 0 && slotsAt(s, step) > slotsAt(s, step - 1));
  function nextServiceStep(s) {
    let step = s.step + 1;
    while (step < STEPS && heapAt(s, step)) step += 1;
    return step;
  }
  const canRoute = s => !s.route && !s.stop?.routed && nextServiceStep(s) < STEPS;
  const routeNotice = s => `Your stop at step ${(s.stop?.preliminary ? s.step : nextServiceStep(s)) + 1} is the ${STOPS[s.route].name}.`;
  function makeStop(s, preliminary = false) {
    s.stop = {looks: 0, die: null, thing: null, had: [], routed: false};
    s.phase = 'stop';
    if (preliminary) s.stop.preliminary = true;
    const heap = preliminary || heapAt(s, s.step);
    const chosen = !heap && s.route ? s.route : null;
    if (chosen) s.route = null;
    say(s, 'You stop.', 'info');
    setThing(s, makeSupply(s, heap ? 'heap' : chosen || drawSupply(s, [])));
  }
  const canLook = s => isOpen(s, 'look') && s.stop.looks < R.looks && s.credit >= R.lookPrice;
  function stopActions(s) {
    const st = s.stop, th = st.thing, out = [];
    if (th.kind === 'supply') {
      const d = STOPS[th.id];
      if (th.id === 'clinic') for (const p of s.parts) if (repairable(p) && s.credit >= d.price) out.push({type: 'heal', uid: p.uid, key: 'heal:' + p.uid, at: 'part', label: 'Heal 1', cost: `${d.price} Credit`});
      if (th.id === 'lender') out.push({type: 'borrow', key: 'borrow', at: 'stop', label: `Borrow ${d.give} Credit`, cost: '+1 Debt', fatal: fatalBill(s, 'debt', 1)});
      if (d.pays && s.bills[d.pays] > 0 && s.credit >= d.repay) out.push({type: 'repay', bill: d.pays, key: 'repay:' + d.pays, at: 'stop', label: `Pay off 1 ${BILL_NAMES[d.pays]}`, cost: `${d.repay} Credit`});
      if (th.id === 'dispensary' && !th.done) th.offers.forEach((id, i) => { if (id && s.credit >= d.price && s.doses.length < R.doseMax) out.push({type: 'buy', i, key: 'buy:' + i, at: 'offer', label: 'Buy', cost: `${d.price} Credit`}); });
      if (th.id === 'heap' && !th.done) th.parts.forEach((it, i) => {
        if (!canTake(s, it.id) || s.credit < th.price) return;
        const base = {type: 'get', i, key: 'get:' + i, at: 'offer', label: th.price ? 'Buy' : entersView(s, it.id) ? 'Take' : 'Carry'};
        if (th.price) base.cost = `${th.price} Credit`;
        // A part that comes with a dose: you choose which, while you can hold one more.
        if (PARTS[it.id].withDose && s.doses.length < R.doseMax) for (const dose of standardDoses()) out.push(Object.assign({dose, choice: DOSES[dose].name}, base));
        else out.push(base);
      });
      // The desk sells one thing: where the road goes next. Not back to the desk.
      if (th.id === 'desk' && R.deskChoice && canRoute(s)) for (const to of ROUTES) out.push({type: 'route', to, choice: STOPS[to].name, key: 'route', at: 'stop', label: `Choose your stop at step ${nextServiceStep(s) + 1}`, cost: '+1 Offload', fatal: fatalBill(s, 'offload', 1)});
      if (th.id === 'certifier' && !th.done) for (const p of s.parts) if (!has(p, 'certified') && certifiable(p)) out.push({type: 'change', uid: p.uid, key: 'change:' + p.uid, at: 'part', label: CHANGES.certified.verb});
    }
    if (st.preliminary) return out.concat(arrangeActions(s),
      {type:'service', key:'service', at:'flow', label:'Continue to service'});
    // A part that chooses the road does so at any stop, free.
    const guide = passive(s, 'route');
    if (guide && canRoute(s)) for (const to of ROUTES.concat('desk')) out.push({type: 'route', uid: guide.uid, to, choice: STOPS[to].name, key: 'route:' + guide.uid, at: 'part', label: `Choose your stop at step ${nextServiceStep(s) + 1}`});
    out.push(...arrangeActions(s));
    if (canLook(s)) out.push({type: 'look', key: 'look', at: 'flow', label: D.KNOW.look.name, cost: `${R.lookPrice} Credit`});
    out.push({type: 'leave', key: 'leave', at: 'flow', label: 'Move on'});
    return out;
  }
  function applyStop(s, a) {
    const st = s.stop, th = st.thing, d = th.kind === 'supply' ? STOPS[th.id] : null;
    switch (a.type) {
      case 'heal': { const p = byUid(s, a.uid); s.credit -= d.price; heal(p, 1); say(s, `The Clinic heals ${def(p).name} 1 for ${d.price} Credit.`, 'info'); break; }
      case 'borrow': s.credit += d.give; say(s, `The Lender gives you ${d.give} Credit.`, 'info'); addBill(s, 'debt', 1, 'the Lender'); break;
      case 'repay': s.credit -= d.repay; s.bills[a.bill] -= 1; say(s, `You pay off 1 ${BILL_NAMES[a.bill]} for ${d.repay} Credit. ${BILL_NAMES[a.bill]} is now ${s.bills[a.bill]}.`, 'good'); break;
      case 'buy': { const id = th.offers[a.i]; s.credit -= d.price; s.doses.push(id); th.offers[a.i] = null; th.done = true; say(s, `You buy ${DOSES[id].name} for ${d.price} Credit.`, 'info'); break; }
      case 'get': {
        const it = th.parts[a.i];
        if (th.done || !it || !canTake(s, it.id)) break;
        if (th.price) s.credit -= th.price;
        const p = addPart(s, it.id);
        if (it.worn) p.cond -= 1;
        if (th.focused) s.opening.resolved = true;
        it.gone = true;
        th.done = true;
        say(s, `You ${th.price ? `buy ${def(p).name} for ${th.price} Credit` : `take ${def(p).name}`}.${p.shown ? '' : ' You carry it.'}`, 'info');
        if (a.dose) { s.doses.push(a.dose); say(s, `${DOSES[a.dose].name} comes with it.`, 'info'); }
        break;
      }
      case 'route': {
        if (!canRoute(s)) break;
        st.routed = true;
        s.route = a.to;
        const guide = a.uid ? byUid(s, a.uid) : null;
        if (guide) { tally(s, guide.id, 'used'); evidence(s, guide); say(s, `${def(guide).name}. ${routeNotice(s)}`, 'info'); }
        else { say(s, routeNotice(s), 'info'); addBill(s, 'offload', 1, 'the desk'); }
        break;
      }
      case 'change': {
        const p = byUid(s, a.uid);
        certify(s, p);
        th.done = true;
        th.result = `${def(p).name} is certified, ${R.certifiedKept ? 'for good' : 'for this body'}.`;
        say(s, th.result, 'change');
        break;
      }
      case 'look': {
        s.credit -= R.lookPrice;
        st.looks += 1;
        st.die = roll(s);
        see(s, 'look');
        say(s, `You pay ${R.lookPrice} Credit to replace the stop. You roll ${st.die}.`, 'roll');
        if (st.die <= R.dieNothing) setThing(s, {kind: 'nothing'});
        else setThing(s, makeSupply(s, drawSupply(s, st.had)));
        break;
      }
      case 'service':
        if (!st.preliminary) break;
        if (th.focused) s.opening.resolved = true;
        delete s.deferHeap;
        makeStop(s);
        break;
      case 'leave':
        if (st.preliminary) break;
        if (th.focused) s.opening.resolved = true;
        leaveStop(s);
        break;
    }
  }

  // ---------- which parts you show
  // Losing this part from the body would lower a bill limit below what you already owe.
  function losingEnds(s, p) {
    if (!isShown(p) || !def(p).passive || def(p).passive.type !== 'carry') return false;
    const x = clone(s);
    byUid(x, p.uid).shown = false;
    checkEnd(x);
    return Boolean(x.over);
  }
  // Between tests: bring a carried part out, or have it take a shown part's place. And the bond: a choice, never asked for.
  // An unbound part that can bind, then any other unbound part, both in view. One bond a part. It lasts the body.
  function arrangeActions(s) {
    const out = [], open = shownCount(s) < slotsOf(s);
    for (const p of s.parts) if (p.boon === 'occult' && !p.bind && p.shown) for (const q of s.parts) {
      if (q !== p && !q.bind && q.shown) out.push({type: 'bind', uid: p.uid, target: q.uid, pick: true, key: 'bind:' + p.uid, at: 'part', label: 'Bind'});
    }
    for (const c of s.parts) {
      if (c.shown) continue;
      // A second part of a boon's sign can only take the place of the one in view.
      if (open && !signFull(s, def(c).family)) out.push({type: 'show', uid: c.uid, key: 'show:' + c.uid, at: 'part', label: 'Bring out'});
      else if (canSwap(s)) for (const p of s.parts) if (isShown(p) && !signFull(s, def(c).family, p)) out.push({type: 'swap', uid: c.uid, target: p.uid, pick: true, key: 'swap:' + c.uid, at: 'part', label: 'Swap in', fatal: losingEnds(s, p)});
    }
    return out;
  }
  function applyArrange(s, a) {
    const c = byUid(s, a.uid);
    if (a.type === 'swap') {
      const p = byUid(s, a.target);
      p.shown = false;
      say(s, `You put ${def(p).name} away and bring out ${def(c).name}.`, 'info');
    } else say(s, `You bring out ${def(c).name}.`, 'info');
    c.shown = true;
  }
  function applyBind(s, a) {
    const p = byUid(s, a.uid), q = byUid(s, a.target);
    p.bind = q.uid;
    q.bind = p.uid;
    say(s, `${def(p).name} and ${def(q).name} are bound.`, 'change');
  }

  function leaveStop(s) {
    s.stop = null;
    s.way.channel.notice = s.way.channel.receipt = null;
    startTest(s);
  }

  // ---------- the name. One a body, from waking: [lead] [headline] · [a word for each working part in view] . [standing].
  // It does nothing for you. It is read again after every test and whenever something changes between tests, never in the
  // middle of a test. With a name of your own dealt and a part of its family in view, that name stands in its place.
  function riskLine(s) {
    const top = BILLS.reduce((a, b) => (s.bills[b] > s.bills[a] ? b : a), 'debt'), level = s.bills[top];
    return level === 0 ? 'No risk on file.' : `${BILL_NAMES[top]} risk: ${level >= R.billActsAt ? 'elevated' : 'managed'}.`;
  }
  // Use the same title on the live body, test record and frozen tag.
  const nameOf = (main, next) => D.identity?.(main, next)?.name ??
    `${FAMILIES[next].trait} ${FAMILIES[main].name}`;
  // The two signs it reads you by: of those in view, the one seen at work most since waking, then the next.
  // What the parts are worth only settles what is level.
  function readSigns(s) {
    const rows = Object.keys(FAMILIES).map(fam => ({fam, seen: s.evidence[fam] || 0,
      held: s.parts.filter(p => isShown(p) && def(p).family === fam).reduce((n, p) => n + printed(p) + p.bonus, 0)}))
      .filter(r => r.held > 0).sort((a, b) => (b.seen * 100 + b.held) - (a.seen * 100 + a.held));
    if (!rows.length) return {head: null, lead: null};
    // The journey's descriptive name survives a close call. Keep each
    // sign until it leaves view or a challenger leads it by two uses.
    // Never apply that preference to a name that sets a test demand.
    if (D.identity && !R.nameAsks && s.name && rows.length > 1) {
      const choose = (pool, previous) => {
        const incumbent = pool.find(row => row.fam === previous);
        return incumbent && pool[0].seen - incumbent.seen < 2 ? incumbent.fam : pool[0].fam;
      };
      const head = choose(rows, s.name.head);
      const second = head === s.name.head ? s.name.lead : s.name.head;
      return {head, lead: choose(rows.filter(row => row.fam !== head), second)};
    }
    return {head: rows[0].fam, lead: (rows[1] || rows[0]).fam};
  }
  const kindFamily = (s, kind) => Object.keys(s.way.boons).find(f => BOONS[s.way.boons[f]].kind === kind) || null;
  // One pending change, measured from the last title the assistant could
  // have announced. Returning to that title leaves nothing to say.
  function noteRenaming(s, next) {
    const old = s.name;
    if (!old?.head || !next.head || old.own || next.own) {
      delete s.renaming;
      return;
    }
    if (old.head === next.head && old.lead === next.lead) return;
    const from = s.renaming?.from ?? {head:old.head, lead:old.lead,
      parts:old.words.flat().filter(w => !w.gap).map(w => w.id)};
    if (from.head === next.head && from.lead === next.lead) {
      delete s.renaming;
      return;
    }
    const visible = s.parts.filter(isShown);
    const gone = [from.head,from.lead].find(f => !visible.some(p => def(p).family === f));
    const lost = from.parts.find(id => PARTS[id].family === gone);
    const focus = from.head !== next.head ? next.head : next.lead;
    const incoming = next.words.flat().find(w => !w.gap && !from.parts.includes(w.id) && PARTS[w.id].family === focus);
    s.renaming = {from, lost, reserved:!!lost && s.parts.some(p => p.id === lost),
      incoming:incoming?.id, work:s.lastUse?.[focus], focus, step:s.step};
  }
  function refreshName(s, stream = s) {
    const own = kindFamily(s, BOONS.mask.kind);
    const worn = Boolean(own && s.parts.some(p => isShown(p) && def(p).family === own));
    // Keep the old Mask draws at the same point in the deal, even when
    // the Journey has no live persona. Save only that the draw happened.
    if (naming && !R.nameAsks && !s.practice) {
      if (worn && !s.maskName) {
        for (const row of MASKNAME.slice(0, Math.max(1,R.maskNameSlots))) pick(stream,row);
        s.maskName = [];
      }
      s.name = {words:[],standing:''};
      return;
    }
    const r = readSigns(s);
    if (worn && !s.maskName) s.maskName = MASKNAME.slice(0, Math.max(1, R.maskNameSlots)).map(row => pick(stream, row));
    // A word is a list of pieces, so the two words of a bound pair can be run together as one.
    const live = s.parts.filter(p => isShown(p) && working(p)), words = [], done = [];
    const piece = p => ({id: p.id, gap: R.nameMarks && p.boon === 'ghost', twice: R.nameMarks && p.boon === 'glitch'});
    for (const p of live) {
      if (done.includes(p.uid)) continue;
      const q = R.nameMarks ? mate(s, p) : null, both = Boolean(q && live.includes(q));
      words.push(both ? [piece(p), piece(q)] : [piece(p)]);
      if (both) done.push(q.uid);
    }
    const next = {lead: r.lead, head: r.head, words, standing: riskLine(s), own: worn ? s.maskName.slice() : null};
    if (D.identity && !s.practice) noteRenaming(s, next);
    s.name = next;
  }
  // Freeze only what can be read. A gap has no underlying word and the persona replaces the whole headline.
  function nameTag(s) {
    if (naming && !s.practice) {
      const reveal = !s.over && s.test?.variant==='harvest' && s.test.turn===1 && !s.test.played;
      return {title:reveal ? s.bodyTitle || '' : '', words:[], standing:''};
    }
    const n = s.name;
    const piece = x => {
      if (x.gap) return null;
      const word = PARTS[x.id].word;
      return x.twice ? word + ' ' + word : word;
    };
    const title = n.own ? n.own.join(' ') : n.head ? nameOf(n.head, n.lead) : '';
    return {title, words: n.own ? [] : n.words.map(group => group.map(piece)), standing: n.standing};
  }
  function tagText(tag) {
    const groups = tag.words.map(group => group.map(word => word ?? '____').join(''));
    const main = [tag.title, ...groups].filter(Boolean).join(' · ');
    return tag.standing ? (main ? main + '. ' : '') + tag.standing : main;
  }
  const nameText = s => tagText(nameTag(s));

  // ---------- tests
  function readyPart(p) {
    p.spent = false;
    p.once = false;
    p.frees = p.fired = p.echo = 0;
    p.primed = p.armed = false;
  }
  function startTest(s) {
    for (const p of s.parts) {
      readyPart(p);
      p.temp = 0;
      p.played = p.learned = false;
    }
    // nameNext, guardNext: what a part that does things twice has set up for the turn after this one.
    const variant = isBig(s) ? s.schedule[Math.floor(s.step / 2)] : null;
    // Snapshot the places this body can use here. Empty places, collection,
    // breakage and subsequent unlocks must never move the last turn.
    const turns = root.PLEB_JOURNEY ? slotsAt(s, s.step) : (D.TESTS[variant]?.turns ?? R.turns);
    // Keep the empty rolls list and null result dice in the version 50 save format.
    const t = s.test = {big: isBig(s), variant, strength: 1, second: null, standing: null, previous: null,
      field: {}, pair: null, namedUid: null, settled: false, target: targetOf(s.step), turns, turn: 0, quotes: [], market: [], face: 0, aim: null, guard: null, named: null, mod: 0,
      nameNext: null, guardNext: null, played: false, extra: 0, banked: 0, bankTurn: 0, landed: null, blind: false, stops: [], holds: 0, billed: false, blocked: false, last: null, name: null, rolls: [], swing: 1,
      result: null};
    s.stop = null;
    s.phase = 'setup';
    say(s, `${variant ? D.TESTS[variant].name : 'A test'}. Target ${t.target}.`, 'test');
    if (variant !== 'open') for (let i = 0; i < t.turns; i++) t.market.push(pick(s, R.marketFaces));
    // Only with RULES.nameAsks on: the ask of pt047, taken from the headline of the name as it stands.
    if (t.big && R.nameAsks && s.name.head) {
      t.name = {family: s.name.head, demand: FAMILIES[s.name.head].demand, title: nameText(s)};
      see(s, 'ask');
    }
  }
  function demandStatus(s) {
    const t = s.test;
    if (!t || !t.name) return null;
    const q = t.quotes, n = Math.max(0, q.length - 1), done = n >= t.turns;
    let failed = false, sure = false;
    switch (t.name.demand) {
      case 'growth': if (done && q[t.turns] < t.target + R.growthOver) failed = true; break;
      case 'file': if (t.blocked) failed = true; break;
      case 'everyone': if (t.holds > 0) failed = true; break;
      case 'alone': if (t.billed) failed = true; break;
      case 'steady': for (let i = 1; i <= n; i++) if (q[i] < q[i - 1]) failed = true; break;
      case 'slow': if (t.holds > 0) sure = true; else if (done) failed = true; break;
    }
    return {failed, met: !failed && (done || sure), pending: !failed && !done && !sure};
  }
  // would paying this end the run?
  const fatalBill = (s, b, n) => !refuser(s) && s.bills[b] + n >= billLimit(s);
  const fatalCost = (s, c) => BILLS.some(b => c[b] && fatalBill(s, b, c[b]));
  const needsCredit = (s, c) => c.credit && s.credit < c.credit && !coveringValve(s, c);
  // Keep the full price for pay() so the Valve fires only on commitment.
  // A part already used this test can be used again by paying Condition (RULES.strain) on top of its usual cost.
  const bankAvailable = t => t?.played && t.banked > 0 && t.turn > t.bankTurn;
  function partPrice(s, p, base) {
    const c = Object.assign({}, base);
    if (def(p).act?.limited || (root.PLEB_JOURNEY && bankAvailable(s.test) && !s.test.extra)) return c;
    if (p.spent) { if (!R.strain) return null; c.cond = (c.cond || 0) + R.strain; }
    return c;
  }
  function useCost(s, p, base) {
    const c = partPrice(s, p, base);
    if (!c || needsCredit(s, c)) return null;
    if (c.cond && p.cond <= c.cond) return null;
    if (c.value && partValue(s,p) < c.value) return null;
    return c;
  }
  // Optional earlier Shunt rule. The playable uses the aim action.
  function shuntMove(s) {
    const from = BILLS.reduce((a, b) => (s.bills[b] > s.bills[a] ? b : a)), to = BILLS.reduce((a, b) => (s.bills[b] < s.bills[a] ? b : a));
    return s.bills[from] > s.bills[to] ? {from, to} : null;
  }
  // Destroying this part would end the run: too few working parts left, or a bill limit drops below what you owe.
  const destroyEnds = (s, q) => s.parts.filter(p => p !== q && working(p)).length < MIN_WORKING || losingEnds(s, q);
  function canRefresh(s, q) {
    if (s.test.cortex && q.id === 'cortex') return false;
    if (!isShown(q) || !working(q) || !q.spent || q.id === 'transit') return false;
    // A pending refusal, retained dose or Lung echo must resolve first.
    if (q.armed && !q.fired) return false;
    return !q.primed || q.echo >= def(q).passive.max;
  }
  function limitedReason(s, p) {
    const t = s.test, kind = def(p).act.type;
    if (p.once || p.primed || p.armed || p.fired > 0) return 'Used this test';
    // A resumed test may predate the once-per-test flags.
    if ((kind === 'guard' || kind === 'lock') && p.spent) return 'Used this test';
    if (kind === 'guard' && activeGuard(s)) return 'Guard already active';
    if (kind === 'lock' && t.cortex) return 'Part rolls locked at +2';
    if (kind === 'lock' && t.settled) return 'Roll already landed';
    if (kind === 'bank' && t.turn >= t.turns) return 'No later turn';
    if (kind === 'rest' && !s.parts.some(repairable)) return 'No damage to heal';
    if (kind === 'keepdose' && !s.doses.length) return 'Needs a dose';
    if (kind === 'rebid' && t.settled) return 'Roll already landed';
    if (kind === 'aim' && turnStop(s)) return 'Check already blocked';
    if (kind === 'aim' && !s.parts.some(canAimAt)) return 'No eligible target';
    if (kind === 'refresh') {
      if (partValue(s,p) < def(p).act.cost.value) return `Needs ${def(p).act.cost.value} Value`;
      if (!s.parts.some(q=>canRefresh(s,q))) return 'Needs a used part';
    }
    return '';
  }
  const canAimAt = q => isShown(q) && working(q) && boonKind(q) !== 'unseen';
  function whyNot(s, p) {
    const w = def(p).work || def(p).act;
    if (!w || !s.test || s.phase !== 'act' || !isShown(p)) return '';
    if (p.collected) return 'Collected · Cannot heal';
    if (!working(p)) return 'Broken';
    if (w.limited) return limitedReason(s, p);
    if (useCost(s, p, w.cost)) return '';
    if (needsCredit(s, w.cost)) return `Needs ${w.cost.credit} Credit`;
    return p.spent ? 'Too worn to use again' : 'Too worn to use';
  }
  function pay(s, p, c, why) {
    if (c.credit) {
      const valve = coveringValve(s, c);
      if (valve) refuse(s, valve, `${c.credit} Credit (${why})`);
      else { s.credit -= c.credit; say(s, `You pay ${c.credit} Credit (${why}).`, 'bill'); }
    }
    // A price you choose to pay. useCost has already made sure it cannot break the part.
    if (c.value) { p.temp -= c.value; say(s, `${def(p).name} spends ${c.value} Value this test.`, 'info'); }
    if (c.cond) { p.cond -= c.cond; say(s, `${def(p).name} pays ${c.cond} Condition.`, 'hurt'); }
    for (const b of BILLS) if (c[b]) addBill(s, b, c[b], why);
  }
  function afterPlay(s, p) {
    const t = s.test;
    if (!t.played) t.played = true; else if (t.extra > 0) t.extra -= 1; else t.banked -= 1;
    if (!p) return;
    if (p.spent && !def(p).act?.limited) see(s, 'again');
    p.spent = true;
    grantBurst(s,p);
    p.played = true;
    tally(s, p.id, 'used');
    // One use, however many times the part did its thing: the System sees one, and other parts answer one.
    evidence(s, p);
    for (const q of s.parts) {
      const pv = def(q).passive;
      if (q !== p && pv && pv.type === 'echo' && (pv.always || q.primed) && working(q) && isShown(q) && q.echo < pv.max) { q.echo += 1; if (!def(q).act?.limited) tally(s, q.id, 'used'); again(s, q, () => gain(s, q, pv.gain, 'another part was used')); learn(s, q); }
    }
  }
  function doWork(s, p) {
    const w = def(p).work;
    pay(s, p, useCost(s, p, w.cost), def(p).name);
    if (s.over) return;
    again(s, p, () => gain(s, p, w.gain));
    land(s, p);
    afterPlay(s, p);
  }
  // One market phase per turn. Keep the raw price separate from Redline.
  const rollNow = t => (t.named !== null ? t.named : t.face) + t.mod;
  const signedText = n => (n > 0 ? '+' : n < 0 ? '−' : '') + Math.abs(n);
  function fillField(s) {
    const t = s.test;
    for (const p of s.parts) if (isShown(p) && working(p) && t.field[p.uid] === undefined) {
      t.field[p.uid] = pick(s, D.BIG.open.faces);
    }
  }
  function drawMarket(s, reset = false) {
    const t = s.test;
    if (t.variant === 'open') {
      t.field = {};
      fillField(s);
      return;
    }
    t.face = reset ? pick(s, R.marketFaces) : t.market[t.turn - 1];
    if (t.variant === 'unfavourable') {
      t.pair = [t.face, pick(s, R.marketFaces)];
      t.face = Math.min(...t.pair);
    }
    if (t.variant === 'falling') {
      if (reset) t.named = null; // A later Tender reset supersedes a carried Cortex choice.
      t.previous = reset ? null : t.standing;
      t.incoming = t.face;
      if (t.previous !== null) t.face = Math.min(t.previous, t.incoming);
      t.standing = t.named ?? t.face;
    }
  }
  function fieldRoll(t, uid, recipient = t.settled ? t.landed : t.aim) {
    const base = t.namedUid === uid ? t.named : t.field[uid];
    return base + (uid === recipient ? t.mod : 0);
  }
  function landOne(s, p, by) {
    const event = {kind: 'roll', uid: p.uid, n: by};
    s.fx.push(event);
    if (by > 0) gain(s, p, by, 'the market roll');
    else if (by < 0) {
      if (s.test.marketShields?.[0]) {
        event.blocker = s.test.marketShields[0];
        say(s, `Archive Plate blocks the market loss on ${def(p).name}.`, 'good');
        return;
      }
      const plate = lose(s, p, -by, 'the market roll');
      if (plate) event.blocker = plate.uid;
    }
  }
  // Snapshot the settlement before a response can remove a recipient or
  // change a future standing price. Older mid-turn saves have no receipt yet.
  function recordMarket(s) {
    const t = s.test;
    let prices, line, moves;
    if (t.variant === 'open') {
      moves = s.parts.filter(p => t.field[p.uid] !== undefined).map(p => ({p, by:fieldRoll(t, p.uid)}));
      prices = moves.map(m => m.by);
      line = moves.map(m => def(m.p).name + ' ' + signedText(m.by)).join(' · ') || 'No working parts in view.';
    } else {
      const on = byUid(s, t.landed), price = rollNow(t);
      moves = on ? [{p:on, by:price * (def(on).market || 1)}] : [];
      prices = [price];
      const where = t.landed === null ? 'nothing' : on ? def(on).name : 'a part that is gone';
      line = `The market roll was ${signedText(price)}. It landed on ${where}.`;
    }
    t.receipt = {prices, lines: []};
    marketNote(s, line);
    return moves;
  }
  function marketNote(s, text) {
    s.test.receipt.lines.push(text);
    say(s, text, 'market');
  }
  function land(s, p, hold = false) {
    const t = s.test;
    if (!R.rollOnUsedPart || t.settled) return;
    t.settled = true;
    t.landed = p ? p.uid : null;
    // The lock belongs to this test. Only the acting part gets it in Open Market.
    if (t.cortex && p && !hold) {
      t.named = 2;
      t.namedUid = p.uid;
      if (t.variant === 'falling') t.standing = 2;
    }
    if (t.variant === 'open') {
      const live = s.parts.filter(q => isShown(q) && working(q) && t.field[q.uid] !== undefined);
      t.field = Object.fromEntries(live.map(q => [q.uid, t.field[q.uid]]));
    }
    // Largest losses reach Plate first, ties in card order.
    const moves = recordMarket(s), from = s.log.length;
    for (const move of moves.sort((a, b) => a.by - b.by)) landOne(s, move.p, move.by);
    for (const event of s.log.slice(from)) if (event.kind === 'good') t.receipt.lines.push(event.text);
  }
  function mend(s, bud, targets) {
    bud.once = true;
    again(s, bud, () => {
      for (const uid of targets) {
        const q = byUid(s, uid), n = q ? heal(q, 1) : 0;
        if (n) say(s, `${def(bud).name} mends ${def(q).name} ${n} Condition.`, 'good');
      }
    });
  }
  function bankAction(s, clutch) {
    const t = s.test;
    clutch.once = true;
    t.banked += times(clutch);
    t.bankTurn = t.turn;
    if (times(clutch) > 1) s.fx.push({kind:'twice', uid:clutch.uid});
    say(s, `${def(clutch).name} saves an action for a later turn.`, 'good');
  }
  function doHold(s, a) {
    say(s, 'You hold.', 'info');
    s.test.holds += 1;
    // Hold uses the aim before settlement. Harvest can move after the roll.
    if (R.holdRollOnAim) {
      const q = s.test.aim === null ? null : byUid(s, s.test.aim);
      land(s, q && isShown(q) && working(q) ? q : null, true);
    }
    const bud = !root.PLEB_JOURNEY && passive(s, 'rest');
    if (bud && R.budChosen) {
      if (a && a.heal && !bud.once) {
        mend(s, bud, a.heal);
        evidence(s, bud); tally(s, bud.id, 'used');
      }
    } else if (bud) {
      let mended = 0;
      again(s, bud, () => { const n = healMostDamaged(s, def(bud).passive.heal); mended += n; if (n) say(s, `${def(bud).name} mends ${n} Condition.`, 'good'); });
      if (mended) { evidence(s, bud); tally(s, bud.id, 'used'); }
    }
    // A held turn is kept, once a test: one more part on a later turn. Held on the last turn there is no later turn.
    const clutch = passive(s, 'keep'), t = s.test;
    if (clutch && !clutch.once && t.turn < t.turns) {
      bankAction(s, clutch);
      tally(s, clutch.id, 'used');
      evidence(s, clutch);
    }
    afterPlay(s, null);
  }
  // A turn saved before the trial has no tie draw. Keep its original aim until
  // the next turn. A deliberate Shunt also takes precedence over revaluation.
  function refreshHarvestAim(s) {
    const t = s.test;
    if (t.variant !== 'harvest' || t.harvestTie === undefined || t.redirected) return;
    const pool = harvestPool(s);
    t.aim = pool.length ? pool[Math.floor(t.harvestTie * pool.length)].uid : null;
  }
  function harvestPool(s) {
    const eligible = s.parts.filter(p => isShown(p) && working(p) && boonKind(p) !== 'unseen');
    if (!eligible.length) return [];
    const high = Math.max(...eligible.map(p => partValue(s, p)));
    const tied = eligible.filter(p => partValue(s, p) === high);
    const certified = tied.filter(p => has(p, 'certified'));
    return certified.length ? certified : tied;
  }
  // All other tests draw once, certified first.
  function drawAim(s) {
    const t = s.test;
    if (t.variant === 'harvest') {
      t.harvestTie = rnd(s);
      t.redirected = false;
      return; // apply projects the aim after all turn-opening effects.
    }
    const pool = s.parts.filter(p => isShown(p) && working(p));
    const draw = eligible => {
      const first = eligible.filter(p => has(p, 'certified'));
      return eligible.length ? pick(s, first.length ? first : eligible).uid : null;
    };
    t.aim = draw(pool);
    t.second = t.variant === 'multiple' && rnd(s) < D.BIG.multiple.chance
      ? draw(pool.filter(p => p.uid !== t.aim)) : null;
    if (t.variant === 'stress') t.strength = pick(s, D.BIG.stress.hits);
  }
  function startTurn(s) {
    const t = s.test;
    t.played = false; t.extra = 0; t.mod = 0; t.landed = null;
    // Count the previous turn only when moving on. This also covers saves
    // made during a hidden turn before the once-per-test limit existed.
    if (t.blind) t.offloadUsed = true;
    t.blind = Boolean(R.offloadBlind) && !t.offloadUsed && s.bills.offload >= R.billActsAt;
    // The repeat of a roll chosen or a check covered last turn, by a part that does things twice.
    t.settled = false;
    t.receipt = null;
    t.namedUid = t.nameNext ? t.nameNext.uid : null;
    t.named = t.nameNext ? t.nameNext.face : null;
    t.guard = t.guardNext;
    if (!activeGuard(s)) t.guard = null;
    const said = t.nameNext ? t.nameNext.line : null;
    t.nameNext = null; t.guardNext = null;
    drawMarket(s);
    drawAim(s);
    s.fx.push({kind: 'turn'});
    s.phase = 'act';
    say(s, `Turn ${t.turn}. You are at ${quote(s)} against ${t.target}.`, 'test');
    if (said) say(s, said, 'info');
  }
  function nextTurn(s) {
    const t = s.test;
    t.turn += 1;
    startTurn(s);
  }
  function setupActions(s) {
    return arrangeActions(s).concat({type: 'begin', key: 'begin', at: 'flow', label: 'Begin'});
  }
  function activeGuard(s) {
    const guard = s.test.guard && byUid(s, s.test.guard.uid);
    return guard && isShown(guard) && working(guard) ? guard : null;
  }
  function turnStop(s) {
    const guard = activeGuard(s);
    return s.test.stops[0] || (guard && s.test.guard.kind === 'guard' && def(guard).name);
  }
  const dosePrice = Object.freeze({load: 1});
  const doseCost = s => root.PLEB_JOURNEY && keepingDose(s) ? {} : dosePrice;
  // The same price before affordability checks, including repeat strain.
  // Keep the historical action strings for saves, logs and the card grid.
  function priceOf(s, a) {
    if (a.type === 'dose') return doseCost(s);
    if (a.type === 'prime') return def(byUid(s,a.uid)).free.cost;
    if (a.type === 'work' || a.type === 'act') {
      const p = byUid(s,a.uid);
      return partPrice(s, p, def(p)[a.type].cost);
    }
    if (a.type === 'borrow') return {debt:1};
    if (a.type === 'route' && a.cost) return {offload:1};
    if (a.type === 'look') return {credit:R.lookPrice};
    if (a.type === 'get') return {credit:s.stop.thing.price};
    if (a.type === 'repay') return {credit:STOPS[s.stop.thing.id].repay};
    if (a.type === 'buy' || a.type === 'heal') return {credit:STOPS[s.stop.thing.id].price};
    return {};
  }
  // List two-point choices first so the first target can open a second
  // pick, while retaining the one-point option and existing control key.
  function healingActions(s, bud, out, action) {
    const hurt = s.parts.filter(repairable), n = def(bud).passive.heal;
    const offer = heal => out.push({...action, uid:bud.uid, heal, target:heal[0], pick:true, key:'rest:'+bud.uid, at:'part'});
    for (const p of hurt) {
      if (n > 1) for (const q of hurt) if (q !== p || p.max - p.cond > 1) offer([p.uid,q.uid]);
      offer([p.uid]);
    }
  }
  function limitedActions(s, p, out, base) {
    if (limitedReason(s,p)) return;
    base.label = def(p).role === 'defender' ? 'Defend' : 'Support';
    base.again = false;
    switch (base.kind) {
      case 'rest': return healingActions(s,p,out,base);
      case 'aim':
        // Do not filter out the current aim. It may be hidden.
        for (const q of s.parts.filter(canAimAt)) out.push({...base,target:q.uid,pick:true});
        break;
      case 'refresh':
        for (const q of s.parts.filter(q=>canRefresh(s,q))) out.push({...base,target:q.uid,pick:true});
        break;
      default: out.push(base);
    }
  }
  function actActions(s) {
    const t = s.test, out = [], guard = activeGuard(s);
    // Clutch can only release a saved action on a later turn.
    const kept = bankAvailable(t);
    const canPlay = !t.played || t.extra > 0 || kept;
    for (const p of s.parts) {
      if (!isShown(p) || !canPlay || !working(p)) continue;
      const pd = def(p), again = p.spent ? ' again' : '';
      if (pd.work) {
        const c = useCost(s, p, pd.work.cost);
        if (c) out.push({type: 'work', uid: p.uid, key: 'work:' + p.uid, at: 'part', label: `Work${again} +${pd.work.gain * times(p)}`, cost: actionCost(s, c), fatal: fatalCost(s, c), again: p.spent});
      }
      const c = pd.act ? useCost(s, p, pd.act.cost) : null;
      if (!c) continue;
      const base = {type: 'act', kind: pd.act.type, uid: p.uid, key: 'act:' + p.uid, at: 'part', cost: actionCost(s, c), fatal: fatalCost(s, c), again: p.spent};
      if (pd.act.limited) { limitedActions(s,p,out,base); continue; }
      if (pd.act.type === 'name') {
        const label = !t.settled ? 'Set roll to +2' : t.variant === 'falling' ? 'Set standing price to +2' : `Gain +${pd.act.gain * times(p)}`;
        out.push({...base, face: 2, label: label + again});
      }
      if (pd.act.type === 'share' && s.parts.some(q => q !== p && isShown(q) && working(q))) out.push(Object.assign({label: `Give${again} +${pd.act.gain * times(p)} each`}, base));
      if (pd.act.type === 'insulate') out.push(Object.assign({label: pd.act.count === 1 ? `Stop this check${again}` : `Stop ${pd.act.count} checks${again}`}, base));
      if (pd.act.type === 'inherit') for (const q of s.parts) if (q !== p) out.push(Object.assign({}, base, {target: q.uid, pick: true, label: `Destroy a part${again}`, fatal: base.fatal || destroyEnds(s, q)}));
      if (pd.act.type === 'guard' && !guard) out.push(Object.assign({label: `Guard${again} +${pd.act.gain * times(p)}`}, base));
      if (pd.act.type === 'shield' && !guard) out.push(Object.assign({label: `Shield${again} +${pd.act.gain * times(p)}`}, base));
    }
    if (!t.played) {
      for (const p of s.parts) {
        const f = def(p).free;
        if (!f || !isShown(p) || !working(p) || p.once) continue;
        const m = f.type === 'shunt' ? shuntMove(s) : null;
        if (f.type === 'rebid') out.push({type: 'rebid', uid: p.uid, key: 'free:' + p.uid, at: 'part', label: 'Roll the market again'});
        if (f.type === 'prime') out.push({type: 'prime', uid: p.uid, key: 'free:' + p.uid, at: 'part', label: 'Start', cost: actionCost(s, f.cost), fatal: fatalCost(s, f.cost)});
        // Never onto a part no check can land on. The part it is aimed at now is not left out: that would tell you the aim.
        if (f.type === 'aim') for (const q of s.parts) if (isShown(q) && working(q) && boonKind(q) !== 'unseen') out.push({type: 'aim', uid: p.uid, target: q.uid, pick: true, key: 'free:' + p.uid, at: 'part', label: 'Choose where the check lands'});
        if (m) out.push({type: 'shunt', uid: p.uid, key: 'free:' + p.uid, at: 'part', label: `Move 1 ${BILL_NAMES[m.from]} to ${BILL_NAMES[m.to]}`});
        if (f.type === 'transit') for (const c of s.parts) if (!c.shown) for (const q of s.parts) if (isShown(q) && q !== p && !signFull(s, def(c).family, q)) {
          out.push({type: 'transit', uid: p.uid, bring: c.uid, target: q.uid, pick: true, key: 'free:' + p.uid + ':' + c.uid, at: 'part', label: `Switch in ${def(c).name}`, fatal: losingEnds(s, q)});
        }
      }
      if (R.valveChosen) for (const p of s.parts) {
        const tr = def(p).trigger;
        if (!def(p).act && tr && tr.type === 'refuse' && isShown(p) && working(p) && p.fired < times(p)) out.push({type: 'arm', uid: p.uid, key: 'free:' + p.uid, at: 'part', label: p.armed ? 'Do not refuse' : 'Refuse'});
      }
      // A place left open during a test (a part destroyed or taken away) can be filled before you act.
      if (shownCount(s) < slotsOf(s)) for (const c of s.parts) if (!c.shown && !signFull(s, def(c).family)) out.push({type: 'show', uid: c.uid, key: 'show:' + c.uid, at: 'part', label: 'Bring out'});
    }
    const canHold = !t.played || t.extra > 0;
    if (canHold) out.push({type: 'hold', key: 'hold', at: 'flow', label: 'Hold'});
    const bud = canHold && R.budChosen && passive(s, 'rest');
    if (bud && !def(bud).act && !bud.once)
      healingActions(s,bud,out,{type:'hold',label:`Hold and heal up to ${def(bud).passive.heal}`});
    s.doses.forEach((id, i) => {
      if (DOSES[id].once && t.dosed) return;
      if (id === 'insulation' && turnStop(s)) return;
      const cost = doseCost(s);
      const dd = DOSES[id], base = {type: 'dose', i, key: 'dose:' + i, at: 'hand', label: 'Take', cost: actionCost(s, cost), fatal: fatalCost(s, cost)};
      if (dd.target === 'damaged') { for (const p of s.parts) if (repairable(p)) out.push(Object.assign({target: p.uid, pick: true}, base)); }
      else if (dd.choose) { for (const b of dd.choose) if (s.bills[b] > 0) out.push(Object.assign({bill: b, choice: BILL_NAMES[b]}, base)); }
      else out.push(base);
    });
    if (t.played) out.push({type: 'end-turn', key: 'end', at: 'flow', label: 'End turn'});
    return out;
  }
  const checkAims = t => t.second === null ? [t.aim] : [t.aim, t.second];
  function resolveCheck(s) {
    const t = s.test;
    const stopped = turnStop(s);
    // Keep the actual source on the visual effect, even when a new turn
    // clears the guard. A dose or an older saved stop can have no source.
    const blocker = t.stops[0] ? t.stopSources?.[0] : t.guard?.uid;
    t.stops.shift();
    t.stopSources?.shift();
    t.marketShields?.shift();
    let damaged = false;
    for (const uid of checkAims(t)) {
      if (stopped) {
        t.blocked = true;
        s.fx.push({kind: 'check', uid, n: t.strength, hit: false, stopped: true, blocker});
      } else if (resolveHit(s, uid)) damaged = true;
    }
    if (stopped) say(s, `${stopped} stops the check.`, 'check');
    if (t.variant === 'pressure') t.strength = damaged ? 2 : 1;
  }
  function resolveHit(s, uid) {
    const t = s.test, aimed = byUid(s, uid);
    // Re-evaluate a Membrane between hits. The first one can break it.
    const guard = activeGuard(s);
    if (!aimed || !isShown(aimed) || !working(aimed)) return say(s, 'The check has nowhere to land.', 'check');
    const passed = Boolean(guard && guard !== aimed), target = passed ? guard : aimed;
    if (passed) t.blocked = true;
    const taken = `The check was aimed at ${def(aimed).name}. ${def(target).name} takes it`, was = target.cond;
    const event = {kind: 'check', uid: target.uid, n: t.strength, hit: false};
    if (passed) event.intercepted = uid;
    s.fx.push(event);
    // Spend the dodge on the part that would actually be hit, after blocks and interception.
    if (dodges(s,target)) {
      t.dodged = true;
      event.dodged = true;
      t.blocked = true;
      return say(s, 'Ghost · The first hit misses ' + def(target).name + '.', 'check');
    }
    if (boonKind(target) === 'unseen') {
      t.blocked = true;
      return say(s, passed ? `${taken}, and it cannot land there.` : `The check is aimed at ${def(target).name}. It cannot land there.`, 'check');
    }
    say(s, passed ? `${taken} instead.` : `The check lands on ${def(target).name}.`, 'check');
    // Held by Andy: whether a Membrane that does things twice takes the wear of the second check it covers (RULES.glitchMembraneWearsBoth).
    if (passed && t.guard.free) return;
    // A collected bond stays in its seat but can no longer be repaired.
    // Ordinary breaks elsewhere are still reversible.
    if (t.variant === 'harvest' && BOONS.occult.kind==='bond' && target.bind) {
      const partner = mate(s,target);
      if (partner?.shown && working(partner)) {
        const plate = damage(s,target,was,'the check');
        if (plate) { event.blocker = plate.uid; return false; }
        target.collected = true;
        event.hit = event.broke = event.collected = true;
        event.lost = was;
        t.collectedPart = target.id;
        say(s, 'Occult · ' + def(partner).name + ' keeps ' + def(target).name + ' in the count.', 'check');
        return true;
      }
      // Collecting the last working partner ends the bond.
      if (partner) partner.bind = null;
      target.bind = null;
    }
    if (t.variant === 'harvest' && !target.bind) {
      const plate = defender(s, 'restore');
      if (plate) {
        fire(s, plate);
        event.blocker = plate.uid;
        say(s, `${def(plate).name} prevents the harvest of ${def(target).name}.`, 'good');
        return false;
      }
      event.removed = def(target).name;
      if (root.PLEB_CONNECTED) t.collectedPart = target.id;
      event.hit = true;
      say(s, `The System takes ${event.removed}.`, 'hurt');
      removePart(s, target);
    } else {
      // A bond keeps the part on the board. Normal healing and scoring still apply.
      const plate = damage(s, target, t.variant === 'harvest' ? was : t.strength, 'the check');
      if (plate) event.blocker = plate.uid;
      event.lost = was - target.cond;
      event.hit = event.lost > 0;
      if (event.hit && !working(target)) event.broke = true;
    }
    return event.hit;
  }
  // Only the earlier Clutch variant protects parts from a market loss.
  function floorHeld(s) {
    const clutch = passive(s, 'floor');
    if (!clutch) return [];
    return s.parts.filter(p => isShown(p) && working(p)).sort((a, b) => partValue(s, b) - partValue(s, a)).slice(0, times(clutch)).map(p => p.uid);
  }
  // The end of a turn: the market moves, the check lands, and the next turn or the result follows.
  // Journey previews run this same settlement on a private copy. Stop
  // before progression, scoring, rewards or drawing the following turn.
  function settleTurn(s) {
    const t = s.test, from = s.log.length;
    const face = rollNow(t);
    if (!R.rollOnUsedPart) say(s, `The market rolls ${signedText(face)}.`, 'market');
    if (face !== 0 && !R.rollOnUsedPart) {
      const live = s.parts.filter(p => isShown(p) && working(p));
      const clutch = passive(s, 'floor'), kept = floorHeld(s);
      for (const p of live) {
        const delta = def(p).market * face * t.swing;
        if (delta > 0) gain(s, p, delta, 'market');
        else if (delta < 0) { if (kept.includes(p.uid)) { say(s, `${def(clutch).name} holds ${def(p).name} against the market.`, 'good'); learn(s, clutch); } else lose(s, p, -delta, 'market'); }
      }
    }
    refreshHarvestAim(s);
    const mid = s.log.length, beforeCheck = s.fx.length;
    const on = t.variant !== 'open' ? byUid(s, t.landed)?.id : null;
    resolveCheck(s);
    t.quotes[t.turn] = quote(s);
    t.last = {turn: t.turn, market: t.receipt?.lines ?? s.log.slice(from, mid).map(l => l.text), check: s.log.slice(mid).map(l => l.text)};
    if (on) t.last.on = on;
    // Keep the previous turn's receipts separate from the new hidden outcome.
    t.last.prices = t.receipt?.prices ?? [face];
    t.last.hits = s.fx.slice(beforeCheck).filter(e => e.kind === 'check').map(e => {
      const part = byUid(s, e.uid);
      if (e.removed) return {name: e.removed, removed: true};
      return {name: part ? def(part).name : '', lost: e.lost || 0, ...(e.collected ? {collected:true} : e.dodged ? {dodged:true} : {})};
    });
  }
  function resolve(s) {
    const t = s.test;
    settleTurn(s);
    checkEnd(s);
    if (s.over) return;
    if (t.turn >= t.turns) return finishTest(s);
    nextTurn(s);
  }
  function finishTest(s) {
    const t = s.test, q = t.quotes[t.turns], pass = q >= t.target, last = s.step === STEPS - 1;
    if (s.opening && !s.practice) s.opening.results = Math.min(2, s.opening.results + 1);
    const res = t.result = {pass, quote: q, target: t.target, lines: []};
    C.scored?.(s);
    const line = (text, kind) => { res.lines.push({text, kind, die: null}); say(s, text, kind); };
    line(pass ? `Passed: ${q} against ${t.target}.` : `Missed: ${q} against ${t.target}.`, pass ? 'good' : 'bad');
    // The earlier Vault variant can earn growth just by being present.
    if (pass) for (const p of s.parts) if (isShown(p) && working(p) && def(p).passive && def(p).passive.type === 'carry') learn(s, p);
    if (pass && !last) {
      let amount = R.payout;
      if (s.bills.debt >= R.billActsAt) { amount = Math.max(0, amount - R.debtCut); line(`Debt is at ${s.bills.debt}. The Lender takes ${R.debtCut} of your payout.`, 'bill'); }
      res.payout = amount;
      s.credit += amount;
      line(`Payout: ${amount} Credit.`, 'good');
    } else if (!pass && !R.missEnds) {
      res.lines.push({text: `+${R.failDebt} Debt.`, kind: 'bad', die: null});
      addBill(s, 'debt', R.failDebt, 'a missed test');
    }
    if (t.big) {
      if (t.name) {
        const met = pass && demandStatus(s).met;
        if (met) { s.credit += R.askBonus; line(`You did what it asked. +${R.askBonus} Credit.`, 'label'); }
        s.labels.push({step: s.step, title: t.name.title, met});
      }
      if (!last && (pass || !R.missEnds) && slotsAt(s, s.step + 1) > slotsAt(s, s.step)) { see(s, 'grow'); line(`From here your body can show ${slotsAt(s, s.step + 1)} parts.`, 'info'); }
    }
    s.phase = 'result';
    if (last && pass) end(s, 'win', 'You are out.');
    else if (!pass && R.missEnds) end(s, 'fall', t.variant === 'harvest' ? 'The System takes this body.' : 'You missed the target.');
    else if (last) end(s, 'fall', 'Liquidated at the last test.');
    checkEnd(s);
    if (pass && !s.over) C.event(s, 'pass');
  }
  // A thing a part does once a test, before you act. P: for a part that does things twice the repeat is a second go in
  // the same test, when you choose, as the table in the Glitch paper has it.
  function freed(s, p) {
    p.frees += 1;
    p.once = p.frees >= times(p);
    if (p.frees > 1) s.fx.push({kind: 'twice', uid: p.uid});
    else evidence(s, p);
    tally(s, p.id, 'used');
  }
  function redirect(s, p, q) {
    const t = s.test;
    if (t.second === q.uid) t.second = t.aim;
    t.aim = q.uid;
    if (t.variant === 'harvest') t.redirected = true;
    say(s, `${def(p).name} aims this turn’s check at ${def(q).name}.`, 'info');
  }
  // Compare the effective public prices, before any Redline modifier.
  // Keep the winning pair or standing price for the receipt and next turn.
  function betterRoll(s) {
    const t = s.test;
    const named = t.named, old = named ?? t.face, pair = t.pair, previous = t.previous, incoming = t.incoming;
    const field = {...t.field};
    if (t.namedUid != null) field[t.namedUid] = t.named;
    t.named = t.namedUid = null;
    drawMarket(s,true);
    if (t.variant === 'open') {
      for (const uid of Object.keys(t.field)) t.field[uid] = Math.max(field[uid] ?? -Infinity, t.field[uid]);
    } else if (old >= t.face) {
      t.face = old;
      t.named = named;
      if (t.variant === 'unfavourable') t.pair = pair;
      if (t.variant === 'falling') Object.assign(t,{standing:old, previous, incoming});
    }
  }
  function coverTurns(s, p, count, market = false) {
    const t = s.test;
    const turns = Math.min(count, t.turns - t.turn + 1);
    for (let i = 0; i < turns; i++) {
      if (t.stops[i] == null) {
        t.stops[i] = def(p).name;
        (t.stopSources ??= [])[i] = p.uid;
      }
      if (market) (t.marketShields ??= [])[i] = p.uid;
    }
    return turns;
  }
  function transferValue(s, shunt, target) {
    if (target === shunt) return;
    // Move actual Value before the market. Mask only multiplies the final score.
    const n = partValue(s,target);
    target.temp -= n;
    gain(s,shunt,n,def(target).name);
  }
  function activateLimited(s, p, a) {
    const kind = def(p).act.type;
    p.once = true;
    // Keep the historical free-use counter for resumed bodies.
    if (kind === 'aim' || kind === 'rebid') {
      p.frees = (p.frees || 0) + 1;
      p.once = p.frees >= times(p);
      if (p.frees > 1) s.fx.push({kind:'twice',uid:p.uid});
    }
    switch (kind) {
      case 'rest': mend(s,p,a.heal); break;
      case 'restore':
        coverTurns(s,p,times(p),true);
        say(s, 'Archive Plate covers market losses and checks.', 'good');
        break;
      case 'refuse': case 'keepdose':
        if (kind === 'refuse') again(s,p,()=>gain(s,p,1));
        p.armed = true;
        say(s, `${def(p).name} is ready.`, 'info');
        break;
      case 'prime':
        p.primed = true;
        again(s,p,()=>gain(s,p,1));
        say(s, `${def(p).name} starts.`, 'info');
        break;
      case 'lock':
        s.test.cortex = true;
        say(s, 'Compliance Cortex sets part rolls to +2 this test.', 'market');
        break;
      case 'bank': bankAction(s,p); break;
      case 'aim': {
        const target = byUid(s,a.target);
        redirect(s,p,target);
        transferValue(s,p,target);
        break;
      }
      case 'rebid':
        gain(s,p,1);
        betterRoll(s);
        say(s, `${def(p).name} keeps the better market roll.`, 'market');
        break;
      case 'refresh': {
        const q = byUid(s,a.target);
        // Restore availability only. Keep use history, active cover, bonds and test-wide limits.
        readyPart(q);
        say(s, `${def(p).name} readies ${def(q).name}.`, 'good');
        break;
      }
    }
  }
  function applyTest(s, a) {
    const t = s.test;
    if (s.phase === 'act' && t.settled && !t.receipt) recordMarket(s);
    switch (a.type) {
      case 'begin': {
        if (t.variant==='harvest') naming?.freeze(s);
        for (const p of s.parts) if (isShown(p)) tally(s, p.id, 'shown');
        // Load's hold: at the mark, one part loses Condition as each test begins. A part that prevents a loss may step in.
        if (R.loadWear && s.bills.load >= R.billActsAt) {
          const live = s.parts.filter(p => isShown(p) && working(p));
          if (live.length) damage(s, pick(s, live), R.loadWear, `Load is at ${s.bills.load}`);
        }
        t.quotes = [quote(s)];
        t.turn = 1;
        startTurn(s);
        break;
      }
      case 'work': doWork(s, byUid(s, a.uid)); break;
      case 'act': {
        const p = byUid(s, a.uid), ad = def(p).act;
        pay(s, p, useCost(s, p, ad.cost), def(p).name);
        if (s.over) break;
        if (ad.limited) activateLimited(s, p, a);
        if (ad.type === 'name') {
          const price = signedText(a.face);
          const line = `${def(p).name} sets ${t.variant === 'open' ? 'its own' : 'this turn’s'} market roll to ${price}.`;
          if (!t.settled) { t.named = a.face; t.namedUid = p.uid; }
          if (t.variant === 'falling') t.standing = a.face;
          again(s, p, () => gain(s, p, ad.gain));
          const repeat = times(p) > 1 && t.turn < t.turns;
          if (!t.settled) say(s, line, 'info');
          else {
            const future = t.variant === 'falling' && t.turn < t.turns ? ` The standing price is now ${price}.` : '';
            marketNote(s, `${def(p).name} acts after settlement. This turn’s roll stands.${future}${repeat ? ` It sets ${price} next turn.` : ''}`);
          }
          if (repeat) t.nameNext = {face: a.face, uid: p.uid, line};
        }
        if (ad.type === 'share') again(s, p, () => { for (const q of s.parts) if (q !== p && isShown(q) && working(q)) gain(s, q, ad.gain); });
        if (ad.type === 'guard' || ad.type === 'shield') {
          t.guard = {uid: p.uid, kind: ad.type};
          again(s, p, () => gain(s, p, ad.gain));
          // The repeat waits for the next check.
          if (times(p) > 1) t.guardNext = {uid: p.uid, kind: ad.type, free: ad.type === 'shield' && !R.glitchMembraneWearsBoth};
        }
        if (ad.type === 'insulate') {
          // Index zero covers this whole turn. Only an explicit repeat reaches ahead.
          const turns = coverTurns(s,p,ad.count * times(p));
          say(s, turns === 1 ? `${def(p).name} covers this turn.` : `${def(p).name} covers ${turns} turns including this one.`, 'good');
          again(s, p, () => {
            const n = ad.heal ? healMostDamaged(s, ad.heal) : 0;
            if (n) say(s, `${def(p).name} mends ${n} Condition.`, 'good');
          });
        }
        if (ad.type === 'inherit') {
          // Held by Andy: read to the letter, a Gland that does things twice destroys two parts. P: it destroys
          // RULES.glitchGlandDestroys, any past the one you chose picked at random, and its gain comes twice either way.
          const doomed = [byUid(s, a.target)];
          if (times(p) > 1) for (let i = 1; i < R.glitchGlandDestroys; i++) { const rest = s.parts.filter(q => q !== p && !doomed.includes(q)); if (rest.length) doomed.push(pick(s, rest)); }
          for (const q of doomed) { removePart(s, q); say(s, `${def(q).name} is destroyed.`, 'hurt'); }
          again(s, p, () => { p.bonus += ad.gain; say(s, `${def(p).name} gains ${ad.gain} value for this body.`, 'hurt'); });
        }
        land(s, p);
        afterPlay(s, p);
        break;
      }
      case 'hold': doHold(s, a); break;
      case 'rebid': {
        const p = byUid(s, a.uid);
        freed(s, p);
        drawMarket(s, true);
        s.fx.push({kind: 'reroll'});
        // Acting unseen, the new roll is unseen too.
        say(s, `${def(p).name} rolls the market again${sees(s) && t.variant !== 'open' ? ': ' + signedText(t.face) : ''}.`, 'market');
        break;
      }
      case 'arm': {
        const p = byUid(s, a.uid);
        p.armed = !p.armed;
        say(s, p.armed ? `${def(p).name} will refuse.` : `${def(p).name} will not refuse.`, 'info');
        break;
      }
      case 'prime': {
        // Its repeat is in what it gives, not in a second start: the Load is paid once.
        const p = byUid(s, a.uid);
        p.once = true;
        p.primed = true;
        tally(s, p.id, 'used');
        evidence(s, p);
        say(s, `${def(p).name} starts.`, 'info');
        for (const b of BILLS) if (def(p).free.cost[b]) addBill(s, b, def(p).free.cost[b], def(p).name);
        break;
      }
      case 'aim': {
        const p = byUid(s, a.uid), q = byUid(s, a.target);
        freed(s, p);
        redirect(s,p,q);
        break;
      }
      case 'shunt': {
        const p = byUid(s, a.uid), m = shuntMove(s);
        freed(s, p);
        s.bills[m.from] -= 1;
        s.bills[m.to] += 1;
        see(s, 'bill:' + m.to);
        say(s, `${def(p).name} moves 1 ${BILL_NAMES[m.from]} onto ${BILL_NAMES[m.to]}. ${BILL_NAMES[m.from]} ${s.bills[m.from]}, ${BILL_NAMES[m.to]} ${s.bills[m.to]}.`, 'bill');
        break;
      }
      case 'transit': {
        const p = byUid(s, a.uid), c = byUid(s, a.bring), q = byUid(s, a.target);
        freed(s, p);
        q.shown = false;
        c.shown = true;
        say(s, `${def(p).name} puts ${def(q).name} away and brings out ${def(c).name}.`, 'info');
        break;
      }
      case 'dose': {
        const id = s.doses[a.i];
        const cost = doseCost(s), vault = keepingDose(s);
        if (vault) { fire(s, vault); say(s, `You take ${DOSES[id].name}. ${def(vault).name} keeps it.`, 'good'); }
        else { s.doses.splice(a.i, 1); say(s, `You take ${DOSES[id].name}.`, 'info'); }
        if (DOSES[id].once) t.dosed = true;
        if (cost.load) addBill(s, 'load', cost.load, DOSES[id].name);
        if (s.over) break;
        if (id === 'redline') {
          if (!t.settled) t.mod += 2;
          else {
            const on = byUid(s, t.landed);
            if (on) {
              const by = 2 * (def(on).market || 1);
              gain(s, on, by, 'Redline after settlement');
              t.receipt.lines.push(s.log.at(-1).text);
              s.fx.push({kind: 'roll', uid: on.uid, n: by});
            } else marketNote(s, 'Redline has no recipient after settlement.');
          }
        }
        if (id === 'recovery') heal(byUid(s, a.target), 2);
        if (id === 'insulation') t.stops[0] ??= DOSES[id].name;
        if (id === 'minute') t.extra += 1;
        if (id === 'absolution') s.bills[a.bill] = Math.max(0, s.bills[a.bill] - 2);
        break;
      }
      case 'end-turn': resolve(s); break;
      case 'continue': {
        if (s.over) break;
        s.step += 1;
        activateAwards(s);
        enterStep(s);
        break;
      }
    }
    return s;
  }

  // ---------- the doors the screen uses
  // Signing during setup, a drawn test, its receipt or a fall reserves the
  // sign now. Apply it only as we enter a new step or deal a new body.
  function activateAwards(s) {
    const c = s.way.channel;
    for (const [f, track] of Object.entries(c.assignments)) {
      s.way.boons[f] = track;
      equip(s, f, track);
    }
    c.assignments = {};
  }
  // Preview pending assignments together on the visible body. A fallen body
  // is immutable and the next deal is unknown, so it has no preview.
  function assignmentPreview(s, action) {
    if (s.over || (s.test && s.step === STEPS - 1)) return null;
    const preview = clone(s);
    preview.way.channel.assignments[FAMILY_IDS[action.i]] = TRACK_IDS[action.track];
    activateAwards(preview);
    return {
      carried: preview.parts.length - shownCount(preview),
      displaced: preview.parts.filter((p,i) => s.parts[i].shown && !p.shown).map(p => def(p).name),
      uncertified: preview.parts.filter((p,i) => has(s.parts[i], 'certified') && !has(p, 'certified')).map(p => def(p).name)
    };
  }
  // A one-part (or paired) rehearsal, using the actual rules on isolated
  // specimens. Its check never settles a test or revives a fallen body.
  function boonTrial(s, earlier, entries, experiment) {
    if (experiment && (!TRACK_IDS.includes(experiment.track) || !['prepare','use'].includes(experiment.action))) return null;
    const [track,step] = experiment ? [experiment.track,experiment.action] : entries[0].id.split('.');
    const responding = !experiment && entries[0].role === 'action';
    const enabled = ['try','use'].includes(step) || step === 'carried' && track !== 'occult';
    const resolved = responding || enabled;
    // Keep the specimen across a deferred answer. The return shows the
    // original sign, even on a deal that doesn't contain that family.
    const ids = experiment ? experiment.fall.parts.filter(id=>Object.hasOwn(PARTS,id)) :
      [...s.parts.filter(isShown), ...s.parts.filter(p=>!isShown(p))].map(p=>p.id);
    if (!experiment && ids.length < 2)
      ids.push(...Object.keys(s.way.count).filter(id=>PARTS[id] && s.way.count[id].taken && !ids.includes(id)));
    const producer = ids.find(id=>PARTS[id].work);
    const primary = producer || (experiment && track==='glitch' ? 'payroll' : ids[0] || 'payroll');
    const same = step === 'carried' && earlier?.part;
    const matching = same && ids.find(id=>id!==same && PARTS[id].family===PARTS[same].family);
    const part = responding ? earlier.part : matching || same || primary;
    const second = track === 'occult' && (responding ? earlier.second :
      ids.find(id=>PARTS[id].family!==PARTS[part].family) || (PARTS[part].family==='Mandate' ? 'payroll' : 'governor'));
    const specimen = (id,uid) => ({id,uid,shown:true,cond:Math.max(2,PARTS[id].cond),temp:0,
      changes:[],bonus:0,fired:2,bind:null,boon:null});
    const p = specimen(part,1);
    const sample = {parts:[p],way:{count:{}},fx:[],log:[],test:{strength:1,extra:0}};
    const body = experiment ? experiment.fall.body : responding ? earlier.body : s.run;
    const result = {part,track,enabled,resolved,body,sign:def(p).family,
      source:responding ? earlier.source : ids.includes(part) ? body : earlier?.body ?? body};
    if (experiment) {
      result.copy = true;
      result.base = def(p).value;
      result.example = !ids.includes(part) || !!second && !ids.includes(second);
    }
    if (enabled) p.boon = track;
    if (track === 'mask') {
      if (enabled) p.played = true;
      result.value = contribution(sample,p);
      result.base = def(p).value;
      if (enabled && !naming) result.name = MASKNAME.slice(0,R.maskNameSlots).map((row,i)=>row[(result.body+i)%row.length]).join(' ');
    } else if (track === 'glitch') {
      let effects = 0;
      again(sample,p,()=>effects++);
      result.effects = effects;
      grantBurst(sample,p);
      if (root.PLEB_JOURNEY) result.actions = sample.test.extra;
      result.gain = def(p).work?.gain || def(p).act?.gain;
      if (experiment) {
        const price = def(p).work.cost;
        result.cost = {...price};
        result.payment = (price.credit || price.cond ? '−' : '') + costText(price);
      }
    } else if (track === 'ghost') {
      const before = p.cond;
      if (resolved) resolveHit(sample,p.uid);
      result.checked = p.cond < before;
      result.certifiable = certifiable(p);
      result.value = partValue(sample,p);
    } else if (track === 'occult') {
      const q = specimen(second,2);
      sample.parts.push(q);
      p.cond = 1;
      if (enabled) applyBind(sample,{uid:p.uid,target:q.uid});
      if (resolved) resolveHit(sample,p.uid);
      result.second = second;
      result.bound = !!p.bind;
      result.condition = p.cond;
      result.counted = sample.parts.filter(x=>counts(sample,x)).length;
      result.value = quote(sample);
    }
    return result;
  }
  function channelActions(s) {
    const c = s.way.channel;
    if (!c || s.practice || s.over?.win || (!s.over && ['turning','sign'].includes(s.phase))) return [];
    const out = C.actions(c);
    const assigned = Object.values(s.way.boons).concat(Object.values(c.assignments));
    for (const [track, t] of TRACK_IDS.entries()) {
      if (!s.way.held[t] || assigned.includes(t)) continue;
      for (const f of signsOpen(s)) {
        const i = FAMILY_IDS.indexOf(f);
        out.push({type:'assign', at:'channel', track, i, key:'assign:' + track + ':' + i});
      }
    }
    return out;
  }
  function forcedTurnAction(s) {
    if (s.phase !== 'act' || s.over) return null;
    const left = legalActions(s).filter(a => a.at !== 'channel');
    if (left.length !== 1) return null;
    const [a] = left;
    return a.type === 'end-turn' || (a.type === 'hold' && !s.parts.some(p => p.shown && working(p))) ? a : null;
  }
  function legalActions(s) {
    return roadActions(s).concat(channelActions(s));
  }
  function roadActions(s) {
    if (s.over) return [];
    switch (s.phase) {
      case 'body': return meetActions(s);
      case 'stop': return stopActions(s);
      case 'turning': return turningActions(s);
      case 'sign': return signActions(s);
      case 'setup': return setupActions(s);
      case 'act': return actActions(s);
      case 'result': return [{type: 'continue', key: 'continue', at: 'flow', label: 'Continue'}];
    }
    return [];
  }
  function apply(s, a) {
    // Bind each click to its original exchange and menu. Never fall through
    // to a road action, settlement, RNG, or a second result on stale input.
    if (a.at === 'channel' || ['assign','read','later','reply'].includes(a.type)) {
      const action = channelActions(s).find(x => x.key === a.key && x.type === a.type);
      if (!action) return s;
      if (action.type !== 'assign') C.apply(s.way, action, s);
      else {
        s.way.channel.assignments[FAMILY_IDS[action.i]] = TRACK_IDS[action.track];
        if (!s.over && !s.test) {
          activateAwards(s);
          naming?.observe(s);
          refreshName(s, {rng:s.seed ^ 0x4d41534b});
        }
      }
      return s;
    }
    if (s.over) return s;
    // A Journey save from before staged openings can also receive a
    // stale last-turn input. Its posted result must stay unique.
    if (root.PLEB_CONNECTED && s.phase==='result' && a.type!=='continue') return s;
    // Reject duplicate and stale staged actions before settling a second time.
    // An old free-action button must not bypass Journey's action budget.
    const partMove = root.PLEB_JOURNEY && (a.type==='act' || a.type==='work' || a.type==='dose' || a.heal ||
      ['arm','prime','rebid','aim','transit','shunt'].includes(a.type) || (a.type==='route' && a.uid));
    if ((s.opening || partMove) && !roadActions(s).some(x => x.type === a.type && x.uid === a.uid &&
      (!a.kind || x.kind === a.kind) && x.target === a.target && x.i === a.i && x.to === a.to && x.dose === a.dose && x.bill === a.bill &&
      x.bring === a.bring && x.face === a.face && JSON.stringify(x.heal) === JSON.stringify(a.heal))) return s;
    // Stale legacy buttons must never skip the next screen or pick twice.
    if (['turning','sign'].includes(s.phase) || /^(t-|sign-)/.test(a.type)) {
      if (!roadActions(s).some(x => x.type === a.type && x.i === a.i)) return s;
    }
    s.fx = [];
    if (a.type === 'bind') applyBind(s, a);
    else if (a.type === 'show' || a.type === 'swap') applyArrange(s, a);
    else if (s.phase === 'body') reachStop(s);
    else if (s.phase === 'stop') applyStop(s, a);
    else if (s.phase === 'turning') applyTurning(s, a);
    else if (s.phase === 'sign') applySign(s, a);
    else applyTest(s, a);
    if (s.phase === 'act' && !s.over) {
      if (s.test.variant === 'open' && !s.test.played) fillField(s);
      refreshHarvestAim(s);
    }
    naming?.observe(s);
    checkEnd(s);
    settle(s);
    if (root.PLEB_JOURNEY && s.test) C.earnParts(s,true);
    return s;
  }
  // After every move. A bond both of whose parts are at 0 is spent, where healing is not to bring it back.
  // And the name is read again, unless a test is under way.
  function settle(s) {
    if (!R.bindHealRestores) for (const p of s.parts) { const q = mate(s, p); if (q && !working(p) && !working(q)) p.lapsed = true; }
    if (s.phase !== 'act' && !s.over) refreshName(s);
  }
  // Stopping a run by choice. A body is left only once the run has got past its first test.
  function giveUp(s) {
    if (s.over) return s;
    if (s.step > 0 || (s.test && s.test.result)) end(s, 'left', 'You left this body.');
    else {
      s.over = {kind: 'left', win: false, why: 'You stopped before finishing the first test.', step: s.step, nobody: true};
      C.importAwards(s);
      C.event(s, 'retry');
    }
    return s;
  }
  const ENGINE = {availableCharge,keepingDose,forcedTurnAction, line:C.line, boonTrial, newRun, resume, practice, legalActions, apply, giveUp, quote, partValue, maskActive, contribution, dodges, repairable, baseValue: standing, printed, billLimit, demandStatus, slotsOf, room, canSwap, costText, priceOf, harvestPool, settleTurn, coveringValve, routeNotice,
    sees, activeGuard, turnStop, checkAims, fieldRoll, rollNow, isShown, inPlay: isShown, working, counts, has, def, clone, whyNot, isOpen, bodyHere, canTake, signFull, slotsAt, ceiling, arrived, standardDoses, byUid, isBig, keptChanges, level: (s, id) => levelOf(s.kept[id]), BILL_NAMES, STEPS,
    newWay, wayWith, turningAt, offerNow, assignmentPreview, nameOf, nameTag, nameText, floorHeld, certifiable, targetOf, signsOpen, TRACK_IDS, FAMILY_IDS};
  if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE;
  else root.PLEB_ENGINE = ENGINE;
})(typeof window !== 'undefined' ? window : globalThis);
