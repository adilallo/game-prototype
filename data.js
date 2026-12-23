/* Game Prototype · rules and content
   Numbers, cards, places, signs, boons, the name and legacy talk. See lines.js for Body channel copy.
   The engine (engine.js) reads it and the screen (ui.js) draws it. Change a number here and reload.
   Texts below are built from the numbers beside them, so a changed number changes its sentence too. */
(function (root) {
  'use strict';

  // Road, test heading and What you know all use the same short cue.
  const BIG = {
    stress: {name: 'Stress Test', cue: 'The check rolls for 1, 2 or 3 Condition.', hits: [1, 1, 1, 1, 2, 3]},
    multiple: {name: 'Multiple Checks', cue: 'A second part may be checked each turn.', chance: 0.5},
    pressure: {name: 'Accumulating Pressure', cue: 'Condition lost to a check raises the next to 2. Otherwise it resets to 1.'},
    open: {name: 'Open Market', cue: 'Every working part in view gets its own roll.', faces: [-2, -1, -1, 0, 1, 2]},
    unfavourable: {name: 'Unfavourable Market', cue: 'The lower of two rolls lands.'},
    falling: {name: 'Falling Market', cue: 'The lowest roll so far stays in play.'},
  };

  // Only BIG is shuffled. Harvest uses the ordinary market with a changing aim.
  const TESTS = {...BIG, harvest: {name: 'Harvest', turns: 4,
    cue: (root.PLEB_JOURNEY ? '' : 'Four turns. ') + 'After actions and market changes, the System targets the most valuable working part in view it can hit. Ties favor certified parts. An unblocked hit takes the part or drops a bound part to 0 Condition.'}};

  const RULES = {
    turns: 3,                 // turns in a test
    startParts: 3,            // one producer, one defender, one support; at least two of them can be used on a turn
    targets: [12, 13, 17, 19, 23, 25], // one test per step. Andy: they stay as they are, whatever the body can grow to.
    slots: [3, 4, 5],         // parts you can show in steps 1–2, 3–4 and 5–6, up to this body's ceiling. A part beyond that is carried: no value, no use.
    carryMax: 2,              // limit for taking new reserves. A boon can displace more.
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
    offloadBlind: true,       // hide the first turn that starts at the mark or higher in each test
    deskChoice: true,         // the Assistant's desk sells "choose your next stop" for +1 Offload
    extraDoses: false,        // Borrowed Minute and Absolution are at the Dispensary too
    doseMax: 3,
    wornChance: 0.4,          // a part on the scrap heap is worn (1 Condition down) this often
    growthOver: 4,            // only with nameAsks on: the "growth" ask is to finish this far above the target
    looks: 2,                 // stop replacements per step
    lookPrice: 1,             // Credit for each replacement
    dieNothing: 2,            // a replacement roll up to this finds nothing, and above it a place. Changes are no longer on the die.
    bodiesMax: 12,            // bodies kept on the road; the oldest goes first

    // ---- signs, boons and the name. Turning thresholds only finish legacy saves.
    familySigns: true,        // a sign for its family on every card. Andy's.
    firstBoonFromBody: 5,     // the voice can offer a first boon on a third answer on one track
    firstBoonEaseBody: 7,     // a second answer on a track can now earn that first boon
    speaksToOffer: 3,         // times you speak a way before the voice offers its boon
    offerFloorTalks: 4,       // by this many talks with no boon ever offered, the voice offers the way you have spoken most. Once. 0 = off
    onePerBoon: true,         // Andy: in one body, at most one shown part of a sign that carries a boon. A sign with no boon has no limit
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
    inbox: true,              // keep lines when finishing a legacy turning
    certifiedKept: false,     // Andy, December 9: certifying at a stop lasts that body only. true = for good, as in pt045


    // ---- Parts and market. The defaults describe the playable.
    rollOnUsedPart: true,     // the market roll lands on the part you use, once a turn. false = pt048: it moves every part with a market number
    thirdPartsFromBody: 6,    // 2D first pair, plus one body per unearned place. 3D uses family milestones. 0 = all available
    signSwap: true,           // Payroll Spool and Severance Clutch trade signs
    worthTrial: true,         // worth 3, 4 or 5 by part (see PARTS)
    conditionTrial: true,     // Condition 2 if you press it, 3 if it works by itself, 4 if its own use costs it Condition
    eyeDouble: false,         // Leveraged Eye counts the market roll double. false = the roll lands on it as on any part
    budChosen: true,          // Choose healing once per test (Support in Journey, Hold in the card game). false = every hold, most damaged part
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

  // role: producer (works for value), defender (protects), support (helps another part)
  // word: the word this part adds to the System's name for you while it works in view. PLACEHOLDERS: Andy writes all 18.
  // work / act: what the part does when you use it on your turn. trigger / passive: what it does by itself.
  // free: something it can do once each test, before you act, without using your turn.
  // cost: debt / offload / load are bills; credit is money; cond is the part's own Condition.
  // late: one of the six parts that arrive later (RULES.thirdPartsFromBody).
  const PARTS = {
    eye:      {name: 'Leveraged Eye', word: '[word for Leveraged Eye]',      family: 'Yield',       role: 'producer', value: 4, cond: 2, market: 1,
               work: {gain: 3, cost: {debt: 1}}, text: '+3 value this test.'},
    payroll:  {name: 'Payroll Spool', word: '[word for Payroll Spool]',      family: 'Exit',        role: 'producer', value: 4, cond: 2, market: 0,
               work: {gain: 3, cost: {credit: 1}}, text: '+3 value this test.'},
    furnace:  {name: 'Subsistence Furnace', word: '[word for Subsistence Furnace]', family: 'Habitat',    role: 'producer', value: 4, cond: 4, market: 0,
               work: {gain: 3, cost: {cond: 1}}, text: '+3 value this test.'},
    cortex:   {name: 'Compliance Cortex', word: '[word for Compliance Cortex]',  family: 'Mandate',     role: 'support',  value: 4, cond: 2, market: 0,
               act: {type: 'name', gain: 1, cost: {offload: 1}}, text: '+1 value this test. Sets its market roll to +2 before it lands.'},
    governor: {name: 'Continuity Governor', word: '[word for Continuity Governor]', family: 'Mandate',    role: 'defender', value: 4, cond: 2, market: 0,
               act: {type: 'guard', gain: 1, cost: {}}, text: 'Stops this turn’s check. +1 value this test.'},
    membrane: {name: 'Reciprocal Membrane', word: '[word for Reciprocal Membrane]', family: 'Mutual',     role: 'defender', value: 3, cond: 4, market: 0,
               act: {type: 'shield', gain: 2, cost: {}}, text: 'Takes this turn’s check itself. +2 value this test.'},
    relay:    {name: 'Reciprocal Relay', word: '[word for Reciprocal Relay]',   family: 'Mutual',      role: 'support',  value: 4, cond: 2, market: 0, late: true,
               act: {type: 'share', gain: 1, cost: {offload: 1}}, text: 'Each other working part in view gains 1 value this test.'},
    lung:     {name: 'Reciprocal Lung', word: '[word for Reciprocal Lung]',    family: 'Mutual',      role: 'support',  value: 3, cond: 3, market: 0,
               free: {type: 'prime', cost: {load: 1}}, passive: {type: 'echo', gain: 1, max: 3},
               text: 'Once each test, before you act: start it. For the rest of the test, +1 value each time you use another part (up to 3).'},
    valve:    {name: 'Refusal Valve', word: '[word for Refusal Valve]',      family: 'Exit',        role: 'defender', value: 5, cond: 3, market: 0,
               trigger: {type: 'refuse', credit: true, wear: 1}, text: 'Once each test, switch it on. The next time you would pay Credit or take on a bill, you do not.'},
    clutch:   {name: 'Severance Clutch', word: '[word for Severance Clutch]',   family: 'Yield',       role: 'support',  value: 4, cond: 3, market: 0, late: true,
               passive: {type: 'keep'}, text: 'Once each test, a turn you hold is kept: use two parts on a later turn.'},
    plate:    {name: 'Archive Plate', word: '[word for Archive Plate]',      family: 'Inheritance', role: 'defender', value: 4, cond: 3, market: 0,
               trigger: {type: 'restore'}, text: 'The first time each test a part would lose value or Condition, it does not.'},
    vault:    {name: 'Pharmacopeia Vault', word: '[word for Pharmacopeia Vault]', family: 'Inheritance', role: 'support',  value: 5, cond: 3, market: 0, late: true,
               passive: {type: 'keepdose'}, withDose: true, text: 'Comes with a dose if you have room. Keeps the first dose you use each test.'},
    bud:      {name: 'Resting Bud', word: '[word for Resting Bud]',        family: 'Habitat',     role: 'support',  value: 3, cond: 3, market: 0,
               passive: {type: 'rest', heal: 2}, text: 'Once each test, Hold to heal up to 2 Condition on one or two parts.'},
    tender:   {name: 'Tender Engine', word: '[word for Tender Engine]',      family: 'Yield',       role: 'support',  value: 4, cond: 3, market: 0,
               free: {type: 'rebid'}, text: 'Once each test, before you act: roll the market again.'},
    metabolic: {name: 'Metabolic Reserve', word: '[word for Metabolic Reserve]', family: 'Habitat',     role: 'defender', value: 4, cond: 2, market: 0, late: true,
               act: {type: 'insulate', count: 1, heal: 2, cost: {load: 1}}, text: 'Stops this turn’s check and heals 2 Condition.'},
    shunt:    {name: 'Burden Shunt', word: '[word for Burden Shunt]',       family: 'Mandate',     role: 'support',  value: 4, cond: 3, market: 0, late: true,
               free: {type: 'aim'}, text: 'Once each test, before you act: choose where this turn’s check lands.'},
    transit:  {name: 'Transit Joint', word: '[word for Transit Joint]',      family: 'Exit',        role: 'support',  value: 5, cond: 3, market: 0, late: true,
               passive: {type: 'route'}, text: 'Choose the next service for free. Any guaranteed scrap heap comes first.'},
    // The gain lasts the run, not across runs: +3 a use would never stop growing.
    testament: {name: 'Testament Gland', word: '[word for Testament Gland]',   family: 'Inheritance', role: 'support',  value: 3, cond: 2, market: 0,
               act: {type: 'inherit', gain: 3, cost: {}}, text: 'Destroy another part in view or in reserve. This part gains 3 value for this body.'},
  };
  applyPartVariants();
  // In Journey every part has one deliberate test action. A trigger can
  // resolve later, but only after the player has spent that action.
  if (root.PLEB_JOURNEY) {
    function limited(id, type, text, cost = {}) {
      const part = PARTS[id];
      part.act = {type, cost, limited:true};
      delete part.free;
      part.text = 'Once per test. ' + text;
    }
    PARTS.governor.act.limited = true;
    PARTS.governor.text = 'Once per test. Stop this turn’s checks and gain 1 Value.';
    limited('cortex', 'lock', 'Part actions roll +2 for the rest of this test. Hold rolls normally.', PARTS.cortex.act.cost);
    limited('plate', 'restore', 'Block market losses and checks this turn, including collection.');
    limited('valve', 'refuse', 'Gain 1 Value. Cancel the next Credit cost or bill increase for 1 Condition.');
    limited('lung', 'prime', 'Gain 1 Value now and 1 each time you use another part, up to three more times.', PARTS.lung.free.cost);
    limited('clutch', 'bank', 'Save this action for a later turn. That action skips repeat wear. Normal costs still apply.');
    limited('vault', 'keepdose', 'Keep the next dose and skip its Load. Comes with a dose if you have room.');
    limited('tender', 'rebid', 'Gain 1 Value and reroll. Keep the better roll for each part.');
    limited('shunt', 'aim', 'Choose a part. Shunt takes its Value for this test. The chosen part takes the check.');
    limited('transit', 'refresh', 'Spend 2 of this part’s Value to ready another used part. Its next action still pays normal costs.', {value:2});
    limited('bud', 'rest', 'Heal up to 2 Condition across one or two parts.');
    PARTS.testament.role = 'producer';
    PARTS.testament.text = 'Destroy another part for 3 Value that lasts this body. A broken or reserve part can pay the cost.';
    delete PARTS.clutch.passive;
    delete PARTS.transit.passive;
  }

  // The six families (IDEOLOGICAL_FAMILIES.md §3). The journey reveals a sign when two different members share a body.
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
    certified:  {name: 'Certified',  verb: 'Certify',  text: `Worth ${C.certified} more for this body. Ordinary checks aim at certified parts first.`, gain: C.certified},
  };

  // The four boons in dialogue order. Assign each to a family sign permanently.
  // Every part that wears that sign has it, in every body. kind is what engine.js acts on. Each sentence is a placeholder.
  const B = {times: 2};
  const BOONS = {
    mask:   {kind: 'worth',  times: B.times, text: `Worth ${B.times === 2 ? 'double' : B.times + ' times'} its printed number.`},
    ghost:  {kind: 'unseen', text: 'No check can land on it. It cannot be certified.'},
    glitch: {kind: 'twice',  text: 'Repeats the part’s benefit. Pay once to activate it. A route stays a single choice.'},
    occult: {kind: 'bind',   text: 'It can bind to one other part. At 0 it still counts if both are in view and the other works.'},
  };
  if (root.PLEB_JOURNEY) {
    BOONS.mask = {kind:'score', text:'Use this part to count its final Value twice this test.'};
    BOONS.ghost = {kind:'dodge', text:'The first hit on this part misses each test.'};
    BOONS.glitch = {kind:'burst', text:'First use each test gives two more actions this turn. Normal costs apply.'};
    BOONS.occult = {kind:'bond', text:'Bind two parts in view. While one works, both count. Harvest leaves an unhealable outline.'};
    RULES.ghostNoCertify = false;
    DOSES.insulation.text = 'Block this turn’s checks. Once per test.';
    DOSES.insulation.once = true;
  }
  // The pieces a name of your own is dealt from, in rows by slot: one piece from each row, a new deal each body.
  // PLACEHOLDERS: Andy writes them. No piece may use a word from FAMILIES or a part's word (see tests/rules.test.js).
  const MASKNAME = ['A', 'B', 'C'].map(row => [1, 2, 3, 4, 5, 6].map(n => `[persona piece ${row}${n}]`));

  // Supplies: what a stop can hold. One is there when you arrive. weight = how often it is drawn.
  // Each relief has its own place: the Clinic heals, and each bill is paid off at one place (pays).
  // A place that could do nothing for you right now is not drawn.
  // Paying Debt off must not cost less than the Lender hands out, or borrowing and paying straight back makes Credit from nothing.
  const S = {clinic: 1, give: 3, repay: 3, dose: 2};
  const STOPS = {
    clinic:     {name: 'Clinic',        service: 'Heal parts', text: `Heal parts: ${S.clinic} Credit a point.`, price: S.clinic, weight: 3},
    lender:     {name: 'Lender',        service: 'Borrow Credit', text: `Borrow ${S.give} Credit for +1 Debt. Or pay Debt off: ${S.repay} Credit a point.`, give: S.give, pays: 'debt', repay: S.repay, weight: 2},
    desk:       {name: 'Assistant’s desk', service: 'Reduce Offload', text: `${RULES.deskChoice ? 'Choose a stop for +1 Offload. Any guaranteed scrap heap comes first. Or pay' : 'Pay'} Offload off: ${S.repay} Credit a point.`, pays: 'offload', repay: S.repay, weight: 2},
    dispensary: {name: 'Dispensary',    service: 'Buy a dose', text: `Choose one dose from three: ${S.dose} Credit. Or pay Load off: ${S.repay} Credit a point.`, price: S.dose, offers: 3, pays: 'load', repay: S.repay, weight: 2},
    // The only place a part comes from. It is never drawn by chance: it stands at fixed points of a run.
    heap:       {name: 'A scrap heap',  text: 'Take one part.', offers: 2, weight: 0},
    certifier:  {name: 'Certifier',     service: `+${CHANGES.certified.gain} value`, text: `Certify one part${RULES.certifiedKept ? ', for good' : ''}. ${CHANGES.certified.text}`, weight: 1},
  };

  // The four ways. A way is how you speak at a turning. It is never named, counted or marked on the page.
  // Its boon is in BOONS.
  // A track can bring forward a part that echoes its boon. The sign the
  // player actually chose for that boon takes precedence over these defaults.
  const TRACKS = {
    mask:   {parts:['shunt','relay']},    // redirect scrutiny or raise the value of others
    ghost:  {parts:['transit','shunt']},  // bypass a stop or a check
    glitch: {parts:['clutch','metabolic']}, // a second action or two effects in one
    occult: {parts:['relay','vault']}     // share a gain or keep something for later
  };

  // Legacy turnings only. Preserve the lines and order to finish saved exchanges.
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
    look:  {step: 2},   // replacing a stop
  };
  // "What you know": a line is added the first time you meet the thing. Stops, changes and lines
  // use their own cards above; these are the rest. Nothing here is about the turning or the other voice.
  const KNOW = {
    look:  {group: 'stops',  name: 'Replace stop', text: `From step ${OPENS.look.step}, pay ${RULES.lookPrice} Credit per replacement, up to ${RULES.looks} times per step. You leave the old place and may find nothing.`},
    carry: {group: 'body',   name: 'Carried parts', text: `Carried parts give no value or abilities. Take up to ${RULES.carryMax} in reserve. Swap between tests. If a part leaves during a test, fill the vacancy before acting on a later turn.`},
    grow:  {group: 'body',   name: 'A bigger body', text: root.PLEB_JOURNEY ? 'Each open place gives you one turn per test. A new place also brings a scrap heap.' : 'When a new place opens, a scrap heap follows.'},
    level: {group: 'body',   name: 'Parts grow', text: 'A part you use grows. It is worth more in every run.'},
    again: {group: 'test',   name: 'Using a part again', text: `Each extra use in the same test costs ${RULES.strain} extra Condition. You must leave at least 1 after paying.`},
    ask:   {group: 'test',   name: 'The ask', text: `At every second test the System asks one thing. Pass and do it: +${RULES.askBonus} Credit.`},  // only with nameAsks on
    body:  {group: 'bodies', name: 'Tags', text: 'You can read a body’s tag once, at the step where it ended.'},

    'bill:debt':    {group: 'bills', name: 'Debt', text: `At ${RULES.billActsAt} the Lender takes ${RULES.debtCut} Credit from every payout. At ${RULES.billMax} the run ends. Pay off 1 at the Lender for ${STOPS.lender.repay} Credit.`},
    'bill:offload': {group: 'bills', name: 'Offload', text: `Once per test, the first turn you start at ${RULES.billActsAt} or more hides the roll and check until you use a part or Hold. At ${RULES.billMax} the run ends. Pay off 1 at the Assistant’s desk for ${STOPS.desk.repay} Credit.`},
    'bill:load':    {group: 'bills', name: 'Load', text: `At ${RULES.billActsAt} one working part in view risks ${RULES.loadWear} Condition as each test begins. At ${RULES.billMax} the run ends. Pay off 1 at the Dispensary for ${STOPS.dispensary.repay} Credit.`},
  };

  // Optional comparison rules. The normal game uses PARTS above unchanged.
  function applyPartVariants() {
    if (!RULES.newValve || !RULES.valveChosen) {
      const start = RULES.valveChosen ? 'Once each test, switch it on. The next time' : 'The first time each test';
      if (!RULES.newValve) PARTS.valve.trigger = {type: 'refuse'};
      PARTS.valve.text = start + (RULES.newValve
        ? ' you would pay Credit or take on a bill, you do not.'
        : ' a bill would go up, it does not.');
    }
    if (!RULES.newLung) {
      delete PARTS.lung.free;
      PARTS.lung.passive.always = true;
      PARTS.lung.text = '+1 value each time you use another part (up to 3 a test).';
    }
    if (!RULES.newPayroll) PARTS.payroll.work.cost.credit = 2;
    if (!RULES.newMetabolic) {
      PARTS.metabolic.act = {type: 'insulate', count: 2, cost: {load: 1}};
      PARTS.metabolic.text = 'Stops the next 2 checks.';
    }
    if (!RULES.newRelay) PARTS.relay.act.cost = {load: 1};
    if (!RULES.newClutch) {
      PARTS.clutch.passive = {type: 'floor'};
      PARTS.clutch.text = 'The market cannot lower your most valuable part.';
    }
    if (!RULES.newShunt) {
      PARTS.shunt.free = {type: 'shunt'};
      PARTS.shunt.text = 'Once each test, before you act: move 1 from your highest bill to your lowest.';
    }
    if (!RULES.newTransit) {
      delete PARTS.transit.passive;
      PARTS.transit.free = {type: 'transit'};
      PARTS.transit.text = 'Once each test, before you act: switch a carried part in for a part you show.';
    }
    if (!RULES.newVault) {
      delete PARTS.vault.withDose;
      PARTS.vault.passive = {type: 'carry'};
      PARTS.vault.text = 'While it works, every bill can hold 1 more.';
    }
    if (!RULES.budChosen) PARTS.bud.text = 'When you hold, heal 2 Condition.';
    if (!RULES.signSwap) {
      PARTS.payroll.family = 'Yield';
      PARTS.clutch.family = 'Exit';
    }
    if (!RULES.worthTrial) {
      for (const id of ['valve', 'vault', 'transit']) PARTS[id].value = 4;
      PARTS.clutch.value = 3;
    }
    if (!RULES.conditionTrial) {
      for (const id of ['shunt', 'valve', 'clutch', 'transit', 'tender']) PARTS[id].cond = 2;
      for (const id of ['testament', 'metabolic']) PARTS[id].cond = 3;
    }
    if (!RULES.rollOnUsedPart) {
      PARTS.eye.market = 2;
      PARTS.eye.text = '+3 value this test. The market roll moves it double.';
      for (const id of ['cortex', 'tender']) {
        PARTS[id].market = 1;
        PARTS[id].text += ' The market roll moves it too.';
      }
      PARTS.valve.market = -1;
      PARTS.valve.text += ' The market roll moves it the opposite way.';
    } else if (RULES.eyeDouble) {
      PARTS.eye.market = 2;
      PARTS.eye.text = '+3 value this test. The market roll counts double on it.';
    }
  }

  const DATA = {RULES, BIG, PARTS, FAMILIES, SIGNS, DEMANDS, DOSES, STOPS, CHANGES, BOONS, TESTS, MASKNAME, TRACKS, TALK, OPENS, KNOW};
  if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
  else root.PLEB_DATA = DATA;
})(typeof window !== 'undefined' ? window : globalThis);
