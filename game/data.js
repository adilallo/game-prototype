/* Plebtown · six big tests · prototype (pt050), built on pt049
   Everything meant to be pulled around lives in this file: numbers, cards, places, signs, boons, the name, lines, the talk.
   The engine (engine.js) reads it and the screen (ui.js) draws it. Change a number here and reload.
   Texts below are built from the numbers beside them, so a changed number changes its sentence too. */
(function (root) {
  'use strict';

  // Road, test heading and What you know all use the same short cue.
  const BIG = {
    stress: {name: 'Stress Test', cue: 'The check rolls for 1, 2 or 3 Condition.', hits: [1, 1, 1, 1, 2, 3]},
    multiple: {name: 'Multiple Checks', cue: 'A second part may be checked each turn.', chance: 0.5},
    pressure: {name: 'Accumulating Pressure', cue: 'A hit raises the next check to 2. A stop resets it to 1.'},
    open: {name: 'Open Market', cue: 'Every working part in view gets its own roll.', faces: [-2, -1, -1, 0, 1, 2]},
    unfavourable: {name: 'Unfavourable Market', cue: 'The lower of two rolls lands.'},
    falling: {name: 'Falling Market', cue: 'The lowest roll so far stays in play.'},
  };

  const RULES = {
    turns: 3,                 // turns in a test
    startParts: 3,            // one producer, one defender, one support; at least two of them can be used on a turn
    targets: [12, 13, 17, 19, 23, 25], // one test per step. Andy: they stay as they are, whatever the body can grow to.
    slots: [3, 4, 5],         // parts you can show in steps 1–2, 3–4 and 5–6, up to this body's ceiling. A part beyond that is carried: no value, no use.
    ceilingByBody: [3, 3, 4, 4, 5], // PLACEHOLDER for when: the most places a body can grow to, by body number. The last holds from then on. null = always 5
    carryMax: 2,              // parts you can carry on top of that
    swap: true,               // between tests a carried part can take a shown part's place
    heapAtStart: true,        // the first stop of every run is a heap
    heapAtGrowth: true,       // so is the first stop after the body gains a place
    heapPrice: 0,             // Credit for a part from a heap after the first of a run. Andy's lean: every heap is free
    strain: 1,                // Condition to use a part a second time in one test, on top of its usual cost (0 = not allowed)
    showFirst: true,          // each turn shows the market roll and where the check is aimed before you act
    grow: null,               // trial, off: Andy, December 6: a level is earned through a track or a choice, not by use.
                              // {at: [3, 8], gain: 2} = a part that does something in a test learns from it, once a test;
                              // after 3 and 8 tests its kind is a level up, worth 2 more, in every run
    startCredit: 3,
    payout: 3,                // Credit for passing a test
    missEnds: true,           // a missed test ends the run. false = the older rule: a miss costs failDebt and the run goes on,
                              // and fewer working parts than minWorking ends it (targets were 14, 15, 20, 22, 26, 28 then)
    failDebt: 1,              // Debt for missing one (only when missEnds is false)
    billMax: 4,               // a bill at this ends the run
    billActsAt: 2,            // at this the bill's holder starts acting for you
    minWorking: 2,            // fewer working parts than this ends the run (only when missEnds is false)
    marketFaces: [-2, -1, 0, 0, 1, 2],
    askBonus: 3,              // only with nameAsks on: Credit for doing what the System asks at a big test
    debtCut: 1,               // Credit the Lender takes from each payout once Debt is at the mark
    loadWear: 1,              // Condition one part loses as each test begins once Load is at the mark
    offloadBlind: true,       // once Offload is at the mark you act before you see the roll and the aim, on every turn
    deskChoice: true,         // the Assistant's desk sells "choose your next stop" for +1 Offload
    extraDoses: false,        // Borrowed Minute and Absolution are at the Dispensary too
    doseMax: 3,
    wornChance: 0.4,          // a part on the scrap heap is worn (1 Condition down) this often
    growthOver: 4,            // only with nameAsks on: the "growth" ask is to finish this far above the target
    looks: 2,                 // times you can look again at one stop
    lookPrice: 1,             // Credit for each look
    dieNothing: 2,            // a look-again roll up to this finds nothing, and above it a place. Changes are no longer on the die.
    bodiesMax: 12,            // bodies kept on the road; the oldest goes first

    // ---- signs, the talk, boons, the name. Every number is a placeholder. The switches named in the README.
    familySigns: true,        // a sign for its family on every card. Andy's.
    speaksToOffer: 3,         // times you speak a way before the voice offers its boon
    offerFloorTalks: 4,       // by this many talks with no boon ever offered, the voice offers the way you have spoken most. Once. 0 = off
    onePerBoon: true,         // Andy: in one body, at most one shown part of a sign that carries a boon. A sign with no boon has no limit
    keySize: 5,               // pieces in the key. A full key and a passed last test is a win
    furtherReplies: true,     // two further replies in the way you chose. false = one reply a body, except the two yeses
    signsOffered: 'met',      // signs on the sign screen: those you have met on a card ('met'), or all six ('all')
    boonToldAtPick: false,    // false = the sign screen has no words; the boon's sentence stands by the sign once it is picked.
                              // true = the sentence is on the sign screen before you pick
    acceptMs: 700,            // length of the animation after a yes, and of a look landing on its cards. Skipped for reduced motion
    nameAsks: false,          // Andy: the name does nothing. true = pt047's ask at each big test and its pay (askBonus) are back
    nameMarks: true,          // the other three boons mark the System's name (a gap, a word twice, two words run together).
                              // Display only. Not answered by Andy
    maskNameSlots: 3,         // pieces in a mask name: one from each of the first so many rows of MASKNAME
    ghostNoCertify: true,     // a part no check can land on cannot be certified. His lean
    glitchGlandDestroys: 1,   // parts a Testament Gland destroys when it does things twice. Held by Andy for the parts re-check
    glitchMembraneWearsBoth: true, // a Reciprocal Membrane that does things twice takes the wear of both checks it covers. Held
    bindHealRestores: true,   // a bound pair both at 0, then one healed: both count again. false = the bond is spent once both are at 0
    inbox: true,              // the thread of what was said can be opened from the top bar. false = it is neither kept nor shown
    certifiedKept: false,     // Andy, December 9: certifying at a stop lasts that body only. true = for good, as in pt045
    passLeavesBody: true,     // Andy, for now: a body that passes the last test with a short key stays on the road at the last step

    // ---- the trial. Each can be turned off without the others.
    rollOnUsedPart: true,     // the market roll lands on the part you use, once a turn. false = pt048: it moves every part with a market number
    thirdPartsFromBody: 3,    // before this body, the deal and the heaps hold only the first two parts of each sign. 0 = all 18 from the start
    signSwap: true,           // Payroll Spool and Severance Clutch trade signs
    worthTrial: true,         // worth 3, 4 or 5 by part (see PARTS)
    conditionTrial: true,     // Condition 2 if you press it, 3 if it works by itself, 4 if its own use costs it Condition
    eyeDouble: false,         // Leveraged Eye counts the market roll double. false = the roll lands on it as on any part
    budChosen: true,          // Resting Bud heals once a test, on a hold, on the part you choose. false = every hold, the most damaged part
    holdRollOnAim: true,      // a turn you hold takes the market roll on the part the check is aimed at. false = a hold takes no roll
    valveChosen: true,        // Refusal Valve refuses only once you switch it on. false = it refuses the first cost of each test by itself
    newValve: true,           // Refusal Valve: refuses Credit as well as a bill, and each refusal costs it 1 Condition
    newLung: true,            // Reciprocal Lung: pay 1 Load once a test to start it
    newPayroll: true,         // Payroll Spool: 1 Credit a use
    newMetabolic: true,       // Metabolic Reserve: stops one check and heals 2
    newRelay: true,           // Reciprocal Relay: costs Offload
    newClutch: true,          // Severance Clutch: a held turn is kept
    newShunt: true,           // Burden Shunt: chooses where the check lands
    newTransit: true,         // Transit Joint: chooses your next stop
    newVault: true,           // Pharmacopeia Vault: the first dose of a test is not used up, and it comes with a dose
  };
  // In a check (node), switches can be set from outside before anything below is built from them.
  if (typeof process !== 'undefined' && process.env && process.env.PLEB_RULES) Object.assign(RULES, JSON.parse(process.env.PLEB_RULES));

  // role:  };

  // role: producer (works for value), defender (protects), support (helps another part)
  // word: the word this part adds to the System's name for you while it works in view. PLACEHOLDERS: Andy writes all 18.
  // work / act: what the part does when you use it on your turn. trigger / passive: what it does by itself.
  // free: something it can do once each test, before you act, without using your turn.
  // cost: debt / offload / load are bills; credit is money; cond is the part's own Condition.
  // late: one of the six parts that arrive later (RULES.thirdPartsFromBody).
  const PARTS = {
    eye:      {name: 'Leveraged Eye', word: '[word for Leveraged Eye]',      family: 'Yield',       role: 'producer', value: 4, cond: 2, market: 2,
               work: {gain: 3, cost: {debt: 1}}, text: '+3 value. The market roll counts double on it.'},
    payroll:  {name: 'Payroll Spool', word: '[word for Payroll Spool]',      family: 'Exit',        role: 'producer', value: 4, cond: 2, market: 0,
               work: {gain: 3, cost: {credit: 1}}, text: '+3 value.'},
    furnace:  {name: 'Subsistence Furnace', word: '[word for Subsistence Furnace]', family: 'Habitat',    role: 'producer', value: 4, cond: 4, market: 0,
               work: {gain: 3, cost: {cond: 1}}, text: '+3 value.'},
    cortex:   {name: 'Compliance Cortex', word: '[word for Compliance Cortex]',  family: 'Mandate',     role: 'support',  value: 4, cond: 2, market: 0,
               act: {type: 'name', gain: 1, cost: {offload: 1}}, text: '+1 value, and you choose this turn’s market roll.'},
    governor: {name: 'Continuity Governor', word: '[word for Continuity Governor]', family: 'Mandate',    role: 'defender', value: 4, cond: 2, market: 0,
               act: {type: 'guard', gain: 1, cost: {}}, text: 'Stops this turn’s check. +1 value.'},
    membrane: {name: 'Reciprocal Membrane', word: '[word for Reciprocal Membrane]', family: 'Mutual',     role: 'defender', value: 3, cond: 4, market: 0,
               act: {type: 'shield', gain: 2, cost: {}}, text: 'Takes this turn’s check itself. +2 value.'},
    relay:    {name: 'Reciprocal Relay', word: '[word for Reciprocal Relay]',   family: 'Mutual',      role: 'support',  value: 4, cond: 2, market: 0, late: true,
               act: {type: 'share', gain: 1, cost: {offload: 1}}, text: '+1 value on each of your other parts.'},
    lung:     {name: 'Reciprocal Lung', word: '[word for Reciprocal Lung]',    family: 'Mutual',      role: 'support',  value: 3, cond: 3, market: 0,
               free: {type: 'prime', cost: {load: 1}}, passive: {type: 'echo', gain: 1, max: 3},
               text: 'Once each test, before you act: start it. For the rest of the test, +1 value each time you use another part (up to 3).'},
    valve:    {name: 'Refusal Valve', word: '[word for Refusal Valve]',      family: 'Exit',        role: 'defender', value: 5, cond: 3, market: 0,
               trigger: {type: 'refuse', credit: true, wear: 1}, text: 'The first time each test you would pay Credit or take on a bill, you do not.'},
    clutch:   {name: 'Severance Clutch', word: '[word for Severance Clutch]',   family: 'Yield',       role: 'support',  value: 4, cond: 3, market: 0, late: true,
               passive: {type: 'keep'}, text: 'Once each test, a turn you hold is kept: use two parts on a later turn.'},
    plate:    {name: 'Archive Plate', word: '[word for Archive Plate]',      family: 'Inheritance', role: 'defender', value: 4, cond: 3, market: 0,
               trigger: {type: 'restore'}, text: 'The first time each test a part would lose value or Condition, it does not.'},
    vault:    {name: 'Pharmacopeia Vault', word: '[word for Pharmacopeia Vault]', family: 'Inheritance', role: 'support',  value: 5, cond: 3, market: 0, late: true,
               passive: {type: 'keepdose'}, withDose: true, text: 'The first dose you take each test is not used up. It comes with a dose you choose.'},
    bud:      {name: 'Resting Bud', word: '[word for Resting Bud]',        family: 'Habitat',     role: 'support',  value: 3, cond: 3, market: 0,
               passive: {type: 'rest', heal: 2}, text: 'When you hold, heal 2 Condition.'},
    tender:   {name: 'Tender Engine', word: '[word for Tender Engine]',      family: 'Yield',       role: 'support',  value: 4, cond: 3, market: 0,
               free: {type: 'rebid'}, text: 'Once each test, before you act: roll the market again.'},
    metabolic: {name: 'Metabolic Reserve', word: '[word for Metabolic Reserve]', family: 'Habitat',     role: 'defender', value: 4, cond: 2, market: 0, late: true,
               act: {type: 'insulate', count: 1, heal: 2, cost: {load: 1}}, text: 'Stops this turn’s check and heals 2 Condition.'},
    shunt:    {name: 'Burden Shunt', word: '[word for Burden Shunt]',       family: 'Mandate',     role: 'support',  value: 4, cond: 3, market: 0, late: true,
               free: {type: 'aim'}, text: 'Once each test, before you act: choose where this turn’s check lands.'},
    transit:  {name: 'Transit Joint', word: '[word for Transit Joint]',      family: 'Exit',        role: 'support',  value: 5, cond: 3, market: 0, late: true,
               passive: {type: 'route'}, text: 'At a stop, you choose your next stop.'},
    // The gain lasts the run, not across runs: +3 a use would never stop growing.
    testament: {name: 'Testament Gland', word: '[word for Testament Gland]',   family: 'Inheritance', role: 'support',  value: 3, cond: 2, market: 0,
               act: {type: 'inherit', gain: 3, cost: {}}, text: 'Destroy another of your parts. This part gains 3 value until the run ends.'},
  };
  // What each part was in pt048, put back where its switch is off.
  const was = (on, id, old) => { if (!on) { for (const k of ['free', 'passive', 'trigger', 'act', 'work', 'withDose']) if (k in old || k === 'withDose') delete PARTS[id][k]; Object.assign(PARTS[id], old); } };
  was(RULES.newValve, 'valve', {trigger: {type: 'refuse'}, text: 'The first time each test a bill would go up, it does not.'});
  if (RULES.valveChosen) PARTS.valve.text = PARTS.valve.text.replace('The first time each test ', 'Once each test, switch it on. The next time ');
  was(RULES.newLung, 'lung', {free: undefined, passive: {type: 'echo', gain: 1, max: 3, always: true}, text: '+1 value each time you use another part (up to 3 a test).'});
  was(RULES.newPayroll, 'payroll', {work: {gain: 3, cost: {credit: 2}}});
  was(RULES.newMetabolic, 'metabolic', {act: {type: 'insulate', count: 2, cost: {load: 1}}, text: 'Stops the next 2 checks.'});
  was(RULES.newRelay, 'relay', {act: {type: 'share', gain: 1, cost: {load: 1}}});
  was(RULES.newClutch, 'clutch', {passive: {type: 'floor'}, text: 'The market cannot lower your most valuable part.'});
  was(RULES.newShunt, 'shunt', {free: {type: 'shunt'}, text: 'Once each test, before you act: move 1 from your highest bill to your lowest.'});
  was(RULES.newTransit, 'transit', {passive: undefined, free: {type: 'transit'}, text: 'Once each test, before you act: switch a carried part in for a part you show.'});
  was(RULES.newVault, 'vault', {passive: {type: 'carry'}, text: 'While it works, every bill can hold 1 more.'});
  if (!RULES.signSwap) { PARTS.payroll.family = 'Yield'; PARTS.clutch.family = 'Exit'; }
  if (!RULES.worthTrial) Object.assign(PARTS.valve, {value: 4}), Object.assign(PARTS.vault, {value: 4}), Object.assign(PARTS.transit, {value: 4}), Object.assign(PARTS.clutch, {value: 3});
  if (!RULES.conditionTrial) for (const [id, c] of Object.entries({shunt: 2, valve: 2, clutch: 2, transit: 2, tender: 2, testament: 3, metabolic: 3})) PARTS[id].cond = c;
  for (const id of Object.keys(PARTS)) for (const k of Object.keys(PARTS[id])) if (PARTS[id][k] === undefined) delete PARTS[id][k];
  // pt048's market: the roll moves every part with a market number.
  if (RULES.budChosen) PARTS.bud.text = 'Once each test, when you hold: heal 2 Condition, each on a part you choose.';
  if (!RULES.eyeDouble && RULES.rollOnUsedPart) Object.assign(PARTS.eye, {market: 1, text: '+3 value.'});
  if (!RULES.rollOnUsedPart) {
    Object.assign(PARTS.eye, {text: '+3 value. The market roll moves it double.'});
    Object.assign(PARTS.cortex, {market: 1, text: PARTS.cortex.text + ' The market roll moves it too.'});
    Object.assign(PARTS.tender, {market: 1, text: PARTS.tender.text + ' The market roll moves it too.'});
    Object.assign(PARTS.valve, {market: -1, text: PARTS.valve.text + ' The market roll moves it the opposite way.'});
  }

  // The six families (IDEOLOGICAL_FAMILIES.md §3). The player never sees a family name: only its sign (SIGNS, below).
  // The System's name for you, one a body, from waking:
  //   [trait of the second family it saw] [name of the family it saw most] · [a word for each working part in view] . [a line from your highest bill]
  // It does nothing for you. demand: only with RULES.nameAsks on, the one thing it asks at a big test (see DEMANDS).
  const FAMILIES = {
    Yield:       {trait: 'Growth-Compatible',   name: 'Investable Operator',     demand: 'growth'},
    Mandate:     {trait: 'Evidence-Led',        name: 'Compliant Administrator', demand: 'file'},
    Mutual:      {trait: 'Community-Positive',  name: 'Integrated Stakeholder',  demand: 'everyone'},
    Exit:        {trait: 'Permissionless',      name: 'Sovereign User',          demand: 'alone'},
    Inheritance: {trait: 'Heritage-Secured',    name: 'Continuity Bearer',       demand: 'steady'},
    Habitat:     {trait: 'Resilience-Oriented', name: 'Habitat Steward',         demand: 'slow'},
  };
  // A sign for each family, on every card of its three kinds. PLACEHOLDERS: six plain shapes in six colours. No word, no legend.
  // shape: circle, square, triangle, diamond, cross, bar (drawn by ui.js).
  const SIGNS = {
    Yield:       {shape: 'circle',   colour: '#b4621a'},
    Mandate:     {shape: 'triangle', colour: '#2f5f8f'},
    Mutual:      {shape: 'diamond',  colour: '#a03f6b'},
    Exit:        {shape: 'cross',    colour: '#6b3fa0'},
    Inheritance: {shape: 'bar',      colour: '#8a6d2a'},
    Habitat:     {shape: 'square',   colour: '#3f7a4b'},
  };
  // Only read with RULES.nameAsks on.
  const DEMANDS = {
    growth:   {text: `Finish ${RULES.growthOver} or more above the target.`},
    file:     {text: 'Let every check land. Stop none.'},
    everyone: {text: 'Use a part on every turn. No holding.'},
    alone:    {text: 'Add nothing to Debt, Offload or Load.'},
    steady:   {text: 'Never end a turn lower than the turn before.'},
    slow:     {text: 'Hold on at least one turn.'},
  };

  // Doses: one use each, +1 Load. extra: only at the Dispensary with RULES.extraDoses on.
  const DOSES = {
    redline:    {name: 'Redline',         text: '+2 to this turn’s market roll.'},
    recovery:   {name: 'Recovery',        text: 'Heal 2 Condition on one part.', target: 'damaged'},
    insulation: {name: 'Insulation',      text: 'This turn’s check does not land.', stops: 1},
    minute:     {name: 'Borrowed Minute', text: 'Use one more part this turn.', extra: true},
    absolution: {name: 'Absolution',      text: '−2 Debt or −2 Offload.', choose: ['debt', 'offload'], extra: true},
  };

  // The one change a part can take: certified, at the Certifier. It lasts this body only (RULES.certifiedKept).
  const C = {certified: 2};
  const CHANGES = {
    certified:  {name: 'Certified',  verb: 'Certify',  text: `Worth ${C.certified} more. Checks go to it first.`, gain: C.certified},
  };

  // The four boons, one a way. A boon is accepted in the talk and goes on a family, by the sign you then pick, for good.
  // Every part that wears that sign has it, in every body. kind is what engine.js acts on. Each sentence is a placeholder.
  const B = {times: 2};
  const BOONS = {
    mask:   {kind: 'worth',  times: B.times, text: `Worth ${B.times === 2 ? 'double' : B.times + ' times'} its printed number.`},
    ghost:  {kind: 'unseen', text: 'No check can land on it.'},
    glitch: {kind: 'twice',  text: 'Whatever it does, it does twice.'},
    occult: {kind: 'bind',   text: 'It can bind to one other part. A bound part at 0 still counts while the other works.'},
  };
  // The key. With a boon, each of your old bodies gives one piece for it, once. PLACEHOLDERS: the label, the shape, the
  // four colours (one a way, in the order of TRACKS). What a piece shows is not written: Andy has not chosen it.
  const KEY = {label: '[key]', piece: '[a piece]', colours: ['#c9a227', '#7d8ea3', '#3aa6a0', '#8d4fb0'], win: '[You are out.]', newGame: 'New game'};
  // The pieces a name of your own is dealt from, in rows by slot: one piece from each row, a new deal each body.
  // PLACEHOLDERS: Andy writes them. No piece may use a word from FAMILIES or a part's word (smoke.js checks).
  const MASKNAME = ['A', 'B', 'C'].map(row => [1, 2, 3, 4, 5, 6].map(n => `[persona piece ${row}${n}]`));

  // Supplies: what a stop can hold. One is there when you arrive. weight = how often it is drawn.
  // Each relief has its own place: the Clinic heals, and each bill is paid off at one place (pays).
  // A place that could do nothing for you right now is not drawn.
  // Paying Debt off must not cost less than the Lender hands out, or borrowing and paying straight back makes Credit from nothing.
  const S = {clinic: 1, give: 3, repay: 3, dose: 2};
  const STOPS = {
    clinic:     {name: 'Clinic',        text: `Heal parts: ${S.clinic} Credit a point.`, price: S.clinic, weight: 3},
    lender:     {name: 'Lender',        text: `Borrow ${S.give} Credit for +1 Debt. Or pay Debt off: ${S.repay} Credit a point.`, give: S.give, pays: 'debt', repay: S.repay, weight: 2},
    desk:       {name: 'Assistant’s desk', text: `${RULES.deskChoice ? 'Choose your next stop for +1 Offload. Or pay' : 'Pay'} Offload off: ${S.repay} Credit a point.`, pays: 'offload', repay: S.repay, weight: 2},
    dispensary: {name: 'Dispensary',    text: `Choose one dose from three: ${S.dose} Credit. Or pay Load off: ${S.repay} Credit a point.`, price: S.dose, offers: 3, pays: 'load', repay: S.repay, weight: 2},
    // The only place a part comes from. It is never drawn by chance: it stands at fixed points of a run.
    heap:       {name: 'A scrap heap',  text: 'Take one part.', offers: 2, weight: 0},
    certifier:  {name: 'Certifier',     text: `Certify one part${RULES.certifiedKept ? ', for good' : ''}. ${CHANGES.certified.text}`, weight: 1},
  };

  // The four ways. A way is how you speak at a turning. It is never named, counted or marked on the page.
  // Its boon is in BOONS.
  const TRACKS = {mask: {}, ghost: {}, glitch: {}, occult: {}};

  // PLACEHOLDERS: each line says what it is for and nothing more. Andy writes all of it.
  // It is one conversation with one voice, only at a turning. The voice is never named and the System never notices it.
  // Your four replies are the four ways, always in the same order, with no label. A way is how you speak, not a subject.
  const TALK = {
    place: 'A turning',       // what the path strip and the screen call it
    inbox: 'Messages',        // the button that opens the thread
    // What opens a turning: one line for each thing that has happened since the last one.
    news: {
      fall:    'News: your last body fell.',
      harvest: 'News: your last body passed the last test and was taken.',
    },
    // The story: one part a body, in order, whatever you did. Each part has its own four replies.
    story: [
      {voice: 'Part 1 of the story.',
       replies: {mask:   'First reply to part 1, spoken as one passing as more.',
                 ghost:  'Second reply to part 1, spoken as one staying off the list.',
                 glitch: 'Third reply to part 1, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 1, spoken as one tying things together.',}},
      {voice: 'Part 2 of the story.',
       replies: {mask:   'First reply to part 2, spoken as one passing as more.',
                 ghost:  'Second reply to part 2, spoken as one staying off the list.',
                 glitch: 'Third reply to part 2, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 2, spoken as one tying things together.',}},
      {voice: 'Part 3 of the story.',
       replies: {mask:   'First reply to part 3, spoken as one passing as more.',
                 ghost:  'Second reply to part 3, spoken as one staying off the list.',
                 glitch: 'Third reply to part 3, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 3, spoken as one tying things together.',}},
      {voice: 'Part 4 of the story.',
       replies: {mask:   'First reply to part 4, spoken as one passing as more.',
                 ghost:  'Second reply to part 4, spoken as one staying off the list.',
                 glitch: 'Third reply to part 4, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 4, spoken as one tying things together.',}},
      {voice: 'Part 5 of the story.',
       replies: {mask:   'First reply to part 5, spoken as one passing as more.',
                 ghost:  'Second reply to part 5, spoken as one staying off the list.',
                 glitch: 'Third reply to part 5, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 5, spoken as one tying things together.',}},
      {voice: 'Part 6 of the story.',
       replies: {mask:   'First reply to part 6, spoken as one passing as more.',
                 ghost:  'Second reply to part 6, spoken as one staying off the list.',
                 glitch: 'Third reply to part 6, spoken as one letting chance decide.',
                 occult: 'Fourth reply to part 6, spoken as one tying things together.',}},
    ],
    // Once the story is told: one standing opening, in every later body, with its own four replies.
    standing: {voice: 'The standing opening, once the story is told.',
               replies: {mask:   'First reply to the standing opening, spoken as one passing as more.',
                         ghost:  'Second reply to the standing opening, spoken as one staying off the list.',
                         glitch: 'Third reply to the standing opening, spoken as one letting chance decide.',
                         occult: 'Fourth reply to the standing opening, spoken as one tying things together.',}},
    // A way's side: one line each time you speak that way, in order. Speaking it RULES.speaksToOffer times brings `offer`
    // in place of the next one. The last line is used again if they run out.
    // further: your two further replies, both in that way, and the voice's answer to each (RULES.furtherReplies).
    sides: {
      mask: [
        {voice: 'First answer to one passing as more.',
         further: [{you: 'A further reply, passing as more.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, passing as more.', voice: 'Answer to that other further reply.'}]},
        {voice: 'Second answer to one passing as more.',
         further: [{you: 'A further reply, passing as more.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, passing as more.', voice: 'Answer to that other further reply.'}]},
      ],
      ghost: [
        {voice: 'First answer to one staying off the list.',
         further: [{you: 'A further reply, staying off the list.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, staying off the list.', voice: 'Answer to that other further reply.'}]},
        {voice: 'Second answer to one staying off the list.',
         further: [{you: 'A further reply, staying off the list.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, staying off the list.', voice: 'Answer to that other further reply.'}]},
      ],
      glitch: [
        {voice: 'First answer to one letting chance decide.',
         further: [{you: 'A further reply, letting chance decide.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, letting chance decide.', voice: 'Answer to that other further reply.'}]},
        {voice: 'Second answer to one letting chance decide.',
         further: [{you: 'A further reply, letting chance decide.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, letting chance decide.', voice: 'Answer to that other further reply.'}]},
      ],
      occult: [
        {voice: 'First answer to one tying things together.',
         further: [{you: 'A further reply, tying things together.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, tying things together.', voice: 'Answer to that other further reply.'}]},
        {voice: 'Second answer to one tying things together.',
         further: [{you: 'A further reply, tying things together.',       voice: 'Answer to that further reply.'},
                   {you: 'Another further reply, tying things together.', voice: 'Answer to that other further reply.'}]},
      ],
    },
    // The line that offers a way's boon, and the two ways of saying yes to it. There is no other reply: either yes accepts
    // it at once, and nothing changes by which you pick. again: said if a body was given up with the offer still open.
    offer: {
      mask:   {voice: 'The answer that offers the first boon.', again: 'The first boon is offered again.',
               yes: ['One way of saying yes to the first boon.', 'Another way of saying yes to the first boon.']},
      ghost:  {voice: 'The answer that offers the second boon.', again: 'The second boon is offered again.',
               yes: ['One way of saying yes to the second boon.', 'Another way of saying yes to the second boon.']},
      glitch: {voice: 'The answer that offers the third boon.', again: 'The third boon is offered again.',
               yes: ['One way of saying yes to the third boon.', 'Another way of saying yes to the third boon.']},
      occult: {voice: 'The answer that offers the fourth boon.', again: 'The fourth boon is offered again.',
               yes: ['One way of saying yes to the fourth boon.', 'Another way of saying yes to the fourth boon.']},
    },
    // Once you hold a way's boon, the way stays among the four: one last line the first time you speak it, then the plain line.
    held: {
      mask:   {last: 'The last answer to one passing as more.', plain: 'A plain answer to one passing as more.'},
      ghost:  {last: 'The last answer to one staying off the list.', plain: 'A plain answer to one staying off the list.'},
      glitch: {last: 'The last answer to one letting chance decide.', plain: 'A plain answer to one letting chance decide.'},
      occult: {last: 'The last answer to one tying things together.', plain: 'A plain answer to one tying things together.'},
    },
  };

  // Inside a run: the step (1–6) at which each thing first appears, so a run starts small. Nothing announces it.
  const OPENS = {
    look:  {step: 2},   // looking again at a stop
  };
  // "What you know": a line is added the first time you meet the thing. Stops, changes and lines
  // use their own cards above; these are the rest. Nothing here is about the turning or the other voice.
  const KNOW = {
    look:  {group: 'stops',  name: 'Look again', text: `Pay ${RULES.lookPrice} Credit to see what else is here. What was there before is gone.`},
    carry: {group: 'body',   name: 'Carried parts', text: 'A part with no open place is carried. It counts for nothing and cannot be used. Between tests you can swap it in.'},
    grow:  {group: 'body',   name: 'A bigger body', text: 'Your body can come to show more parts.'},
    level: {group: 'body',   name: 'Parts grow', text: 'A part you use grows. It is worth more in every run.'},
    again: {group: 'test',   name: 'Using a part twice', text: `A part you already used this test can be used again for ${RULES.strain} Condition more.`},
    ask:   {group: 'test',   name: 'The ask', text: `At every second test the System asks one thing. Pass and do it: +${RULES.askBonus} Credit.`},  // only with nameAsks on
    body:  {group: 'bodies', name: 'Your old bodies', text: 'A body lies where that run ended.'},
    harvest: {group: 'bodies', name: 'The last test', text: 'Pass it and the System takes the body. You wake in a new one.'},
    'bill:debt':    {group: 'bills', name: 'Debt', text: `At ${RULES.billActsAt} the Lender takes ${RULES.debtCut} Credit from every payout. At ${RULES.billMax} the run ends. Pay it off at the Lender.`},
    'bill:offload': {group: 'bills', name: 'Offload', text: `At ${RULES.billActsAt} you act before you see the roll and the aim. At ${RULES.billMax} the run ends. Pay it off at the Assistant’s desk.`},
    'bill:load':    {group: 'bills', name: 'Load', text: `At ${RULES.billActsAt} a part loses ${RULES.loadWear} Condition as every test begins. At ${RULES.billMax} the run ends. Pay it off at the Dispensary.`},
  };

  const DATA = {RULES, BIG, PARTS, FAMILIES, SIGNS, DEMANDS, DOSES, STOPS, CHANGES, BOONS, KEY, MASKNAME, TRACKS, TALK, OPENS, KNOW};
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.PLEB_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
