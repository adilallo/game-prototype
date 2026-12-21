// The assistant can discuss the visible body and the current stop or test.
// Its memory belongs to What you know, separate from the visitor's channel.
(() => {
  const E = window.PLEB_ENGINE;
  const D = window.PLEB_DATA;
  const spoken = window.PLEB_ASSISTANT_TEXT;
  const turn = (speech, ...choices) => ({speech, choices});
  const say = (topic, reply, speech, ...choices) => ({topic, reply, speech, choices});

  const warnings = {
    stress: 'Check the number on the stone. A single hit here can take three Condition.',
    multiple: 'Look for a second stone. On some turns two parts get checked.',
    pressure: 'If a check costs you any Condition, the next one takes aim for two. Get through one unhurt and it eases back to one.',
    open: 'Each working part in view gets its own roll. One can lose value while another gains it.',
    unfavourable: 'The market rolls twice. Count on the lower roll. That’s the one they’ll use.',
    falling: 'Keep an eye on the lowest roll you’ve seen. It stays with you here, even when the next roll is kinder.'
  };

  function scene(s) {
    const c = s.way.channel;
    return JSON.stringify([s.run, c.attempt, s.step, s.phase, s.over?.kind, s.stop?.thing?.id,
      s.stop?.thing?.done, s.stop?.recent, s.test?.recent, s.test?.turn, s.test?.moves?.length, E.nameText(s), E.quote(s),
      s.credit, s.bills.debt, s.bills.load, s.bills.offload]);
  }

  // A retry can reuse a body number. Only the visitor and the player's
  // notebook carry conversations across either kind of new start.
  function session(s) {
    const attempt = s.way.channel.attempt;
    return 'Body ' + s.run + (attempt > 1 ? ' · attempt ' + attempt : '');
  }

  function atHarvest(s) {
    return s.test?.variant === 'harvest' || s.step === E.STEPS - 1 ||
      (s.step === E.STEPS - 2 && s.test?.result?.pass);
  }

  function capacity(s) {
    const places = E.slotsOf(s), c = s.way.channel;
    if (places === 5) return 'All five places are open. You can still carry spare parts in reserve.';
    const test = places === 3 ? 2 : 4;
    if (c.eligible > places)
      return `You have ${places} places. Your record allows another if you pass test ${test}.`;
    if (c.unlocked > places)
      return `You have ${places} places. The extra one you qualified for won’t open on this journey.`;
    return `You have ${places} places. Pass test ${test} to earn another.`;
  }

  function script(s, asked) {
    const identity = !s.name.own && D.identity(s.name.head, s.name.lead);
    const t = s.test;
    const passed = t?.result?.pass && !s.over;
    const target = passed ? E.targetOf(s.step + 1) : t?.target ?? E.targetOf(s.step);
    const value = t?.result?.quote ?? E.quote(s);
    const bill = Object.keys(E.BILL_NAMES).find(b => s.bills[b] >= E.billLimit(s));
    const loss = explainLoss(s, bill, value, target);
    const harvest = atHarvest(s);
    const finished = s.over?.kind === 'fall';
    const broken = s.parts.find(p => E.isShown(p) && !E.working(p));
    return {
      name: say('Your name', 'Who gave me this name?',
        s.name.own ? 'That’s the name you gave me. Does it feel like yours yet?' :
          `I did. I looked at what your parts could do together. I picked a name for the work I think you’ll do. Does it feel like yours yet?`,
        ...(s.name.own ? ['fits','different'] : ['job','refuse','fits'])),
      job: say('Your name', identity && (asked.job || s.renaming || (s.test || s.stop)?.recent?.type === 'swap') ? 'Why do you call me ' + identity.name + '?' : 'What are you counting on?',
        identity?.reading ?? 'I’ll have a better idea when I can see your parts at work.'),
      refuse: say('My own name', 'I’d rather you asked what I call myself.',
        'You can have a name all to yourself. I need one we can put beside a price.', 'different', 'promise'),
      fits: say('Your name', 'It does. That worries me.',
        'I was hoping it would fit. It makes choosing your next part easier, doesn’t it?', 'different', 'care'),
      different: say('Your name', 'Could I make you call me something else?',
        s.name.own ? 'I’ll use the name you’ve chosen for as long as you wear it.' :
          'I’ll keep this name while you do much the same work. Change the parts you rely on and I may find a better one.'),
      rest: say('Rest', 'What if I stop working?',
        'You can Hold. Your working parts still count. The market and the check carry on while you rest.', 'wait', 'care'),
      wait: say('Rest', 'Can’t you make them wait?',
        'You can take all the time you like deciding. Once you end the turn, I have to let the check through.'),
      care: say('Care', 'What are you looking for when you look at me?',
        harvest ? 'I’m looking for the most valuable part we can still reach. That’s the one we’ll try to take.' :
          'I watch for wear. If I can help you keep a part working, I can still count it at the end.', 'stay', 'enough'),
      stay: say('Care', 'Will you stay with me?',
        finished ? 'Yes. We can sit here while I finish your tag. I write very slowly when someone asks me to stay.' :
          'All the way to your last check. If you lose sight of me, look just ahead of you.', 'promise', 'replace'),
      promise: say('Remembering', 'Promise you’ll remember me.',
        'I’ll write your name on the tag myself. That way there’ll still be a record of you.', 'personal', 'tag'),
      personal: say('Remembering', 'I meant you. Will you remember me?',
        'I can look back over every step we’ve taken. Once I finish your record and close it, all I can leave you is the tag.'),
      tag: say('Remembering', 'Who’s going to read it?',
        'Anyone who stops here. I’ll turn the tag towards the road so they can read it without turning you over.'),
      replace: say('Care', 'What happens when you finish counting?',
        finished ? 'I tie the tag where it can be read from the road. Someone might want to know your name.' :
          harvest ? 'I record what we collected. Then my work here is done.' :
          'If you’ve reached the target, we move on together. If you fall short, I write down where you stopped.'),
      enough: say('Care', 'How much do you want me to grow?',
        harvest ? 'As much as you can. Every bit you add to the best part is another bit we can take.' :
          s.step >= 2 ? 'I’d like every place filled with a working part. Then we can see how much each one is worth.' :
          'I’d like your parts to be worth more after each test. I know that’s a lot to ask of something that wears out.'),
      grow: say('Growing', 'How do I make room for a new part?',
        'If every place is full, you can carry a part in reserve and decide later which one to put in view.', 'places', 'reserve'),
      places: say('Places', 'How much room do I have?', capacity(s), 'reserve', 'limits'),
      limits: say('Places', 'Why is there a limit?',
        'Before I give you more room, I need to see how well you can keep the parts you have working.'),
      reserve: say('Reserve', 'What happens to the parts I can’t fit?',
        'You can carry some in reserve. I won’t count them there. Between tests you can swap one into view.', 'count', 'hide'),
      hide: say('Reserve', 'So I can keep something you don’t count?',
        'Yes. You can carry it as far as you like. I only count a part once you put it in view.'),
      count: say('Value', 'What do you count?',
        'I add up the working parts in view. Their prices can change during a test. The count that matters comes after the last check.', 'rest', 'enough'),
      goal: say('The road', passed ? 'What do I need for the next test?' : 'What do I need to pass?',
        `Your working parts need to be worth at least ${target} after the last check.`, 'count', 'miss'),
      miss: say('The road', 'And if I fall short?',
        'Then our journey ends at that test. I’ll stay to finish your record.', 'promise', 'replace'),
      test: say('The test', D.BIG[t?.variant] ? 'What should I watch for in ' + D.BIG[t.variant].name + '?' : 'What should I watch for?',
        warnings[t?.variant] ?? 'Watch the market and the check. A part can gain value and still break before I count it.', 'warn', 'goal'),
      warn: say('The test', 'How will I know which part is in danger?',
        s.phase === 'act' && !E.sees(s) ? 'Offload is hiding the check this turn. You’ll see where it lands after you act or Hold.' :
          'Look for the pointed stone above a part. That’s where the check is aimed.', 'care', 'hold'),
      hold: say('Rest', 'Can I still gain value if I Hold?',
        'Yes. The market can raise the price of a part you haven’t used. The check can still damage it, too.', 'wait', 'care'),
      hurt: say('Condition', 'Can you mend a damaged part?',
        broken ? `Your ${E.def(broken).name} is broken. The Clinic can get it working again for ${D.STOPS.clinic.price} Credit.` :
          'The Clinic can restore lost Condition. Keep a little Credit for the parts that earn it.', 'cost', 'care'),
      cost: say('Condition', 'Why do I have to pay to be put back together?',
        'The Clinic charges for each point of Condition it restores. I’d start with the part that’s worth the most to you.'),
      heap: say('The heap', 'Whose parts are these?',
        'They belonged to other bodies. The parts still have quite a bit of work left in them.', 'mine', 'reserve'),
      mine: say('The heap', 'Could one of my parts end up here?',
        harvest ? 'We’ve already chosen a place for the most valuable ones.' :
          'Of course. A good part can keep working long after its owner stops.', 'promise', 'replace'),
      debt: say('Debt', 'How much will I owe?',
        `You have ${s.bills.debt} Debt. Each loan adds one. At ${E.billLimit(s)} I can’t keep this body going.`, 'pay', 'whyLend'),
      pay: say('Debt', 'How do I pay it back?',
        `The Lender takes ${D.STOPS.lender.repay} Credit for each point of Debt. I’ll keep count for you.`),
      whyLend: say('Debt', 'Why lend me enough to hurt me?',
        'A loan can pay for a repair. I’d rather see you in debt than lose a working part.'),
      dose: say('Load', 'Will a dose hurt me?',
        `A dose usually adds one Load. You have ${s.bills.load}. At ${E.billLimit(s)} this body can’t go on.`, 'whyDose', 'hold'),
      whyDose: say('Load', 'Then why offer it to me?',
        'I know what a dose will cost you. I don’t know what the next check will cost you without it.'),
      route: say('Offload', 'Is it still my choice if you arrange it?',
        'You choose where we go. If I arrange it at my desk, you take on one Offload.', 'offload', 'care'),
      offload: say('Offload', 'Why does it go on my body?',
        'It’s my desk, but it’s your journey. They’ve given me nowhere to put the charge except on you.'),
      certify: say('Certification', 'What does their mark do?',
        `It adds ${D.CHANGES.certified.gain} value. It also draws ordinary checks to the marked parts first.`, 'attention', 'count'),
      attention: say('Certification', 'You make it worth more and then you aim at it?',
        'Yes. If we’re going to pay more for a part, we’d like to know how long it lasts.'),
      passed: say('Passing', 'Was that enough for you?',
        'Enough to pass, yes. I think we can get more out of these parts.', 'more', 'goal'),
      more: say('Passing', 'Why do you want more than the test asks for?',
        'The target tells me when to pass you. I’d still like to know how much more we could collect.', 'enough', 'care'),
      future: say('Places', s.step === 3 ? 'Why does the fifth place have to wait?' : 'Why can’t I use it now?',
        `I can help your parts grow, but this body has room for only ${E.slotsOf(s)} at a time.`, 'again', 'places'),
      again: say('Places', 'Then who gets to use it?',
        'Another body can use it. It’ll have to pass this same test first.'),
      old: say('Old bodies', 'Who was that?',
        'I can read the tag with you. It tells us what they were called and where they stopped.', 'back'),
      same: say('Namesakes', 'If two of us did the same work, would you give us the same name?',
        'I would. The name tells me what work to expect. I keep a separate record for each body.', 'trade'),
      trade: say('Namesakes', 'If we traded places, would you notice?',
        'I’d check the parts against the record. If everything matched, what reason would I have to ask?'),
      belong: say('Recognition', 'How do you know I belong to this body?',
        'When I ask it a question, you answer.', 'quiet'),
      quiet: say('Recognition', 'What if I could still answer after the body stopped?',
        'I’d sit with you a little longer. I might have finished the count too soon.'),
      hand: say('Handwriting', 'Do you recognize the handwriting on that tag?',
        'It looks like mine. We all learn to write from the same page.', 'signature', 'back'),
      signature: say('Handwriting', 'Did whoever wrote it sign their name?',
        'There’s only room for one name on a tag. I’ll show you where yours goes.'),
      learn: say('Learning', 'Do I get any credit for knowing how the check works?',
        'If it helps you keep a part working, I’ll see it in the count.', 'avoid'),
      avoid: say('Learning', 'What if I use what I know to do less?',
        'I’d see the same number for a little less wear. I’d be very pleased with you.'),
      measure: say('The measure', 'Who decided this body could hold another part?',
        'Your limit was on the record when we met. My job was to see whether you could pass the test to open that place.', 'limits'),
      loss: say('Falling', 'Why couldn’t I go on?', loss, 'left', 'promise'),
      left: say('Falling', 'I’m not ready for this to end.',
        'We can stay a little longer. I can still hear you.', 'promise', 'replace'),
      back: say('Old bodies', 'Were you with them too?',
        'I only know what’s on the tag. I was sent here to look after you.', 'promise'),
      harvest: say('Harvest', 'Is this why you wanted me to grow?',
        'Yes. We look for the most valuable working part we can take. Your name tells us which parts to grow together next time.', 'after', 'protect'),
      protect: say('Harvest', 'What if I want to keep that part?',
        'If you stop the check, you keep the part for that turn. I’m glad you’ve taken such good care of it.', 'after', 'care'),
      after: say('Harvest', 'What happens after the last collection?',
        `I make one last count. If you still have ${E.targetOf(E.STEPS - 1)} value, I have to let you go.`, 'outside'),
      outside: say('Harvest', 'Is that what you want?',
        'I wanted to find out how much we could get from someone like you. We can put a figure beside your name now.')
    };
  }

  function explainLoss(s, bill, value, target) {
    if (bill) return `Your ${E.BILL_NAMES[bill]} reached ${s.bills[bill]}. That’s as much as this body could carry.`;
    const t = s.test;
    const last = t?.review?.[t.turns];
    const lost = last?.hits?.find(hit => (hit.broke || hit.removed) && D.PARTS[hit.id]);
    if (lost) {
      const part = D.PARTS[lost.id].name;
      return (lost.removed ? `We took your ${part}.` : `The last check broke your ${part}.`) +
        ` The parts that still counted were worth ${value}. You needed ${target}.`;
    }
    if (last?.before >= target && value < target)
      return `You had enough before the last check. Afterwards your parts were worth ${value}. You needed ${target}.`;
    if (t?.result && value < target && t.quotes?.some(q => q >= target))
      return 'You reached the target earlier. By the end of the last turn, your value had dropped below it.';
    return `Your working parts were worth ${value} after the last check. You needed ${target} to pass.`;
  }

  // The final tag describes what was left. A collection belongs to the
  // name the player actually brought into Harvest, even if it changed.
  function collection(s) {
    const t = s.test;
    if (t?.variant !== 'harvest' || !t.collectionName) return '';
    const taken = Object.values(t.review || {}).flatMap(row => row.hits || []).find(hit => hit.removed && D.PARTS[hit.id]);
    if (!taken) return '';
    return `I filed your ${D.PARTS[taken.id].name} under “${t.collectionName}.” We keep the name. It tells us which parts to grow together next time.`;
  }

  function recap(s, greeting, receipt) {
    const result = s.test?.result;
    if (s.over?.kind === 'fall') {
      const bill = Object.keys(E.BILL_NAMES).find(b => s.bills[b] >= E.billLimit(s));
      const reason = bill ? `Your ${E.BILL_NAMES[bill]} reached ${s.bills[bill]}.` :
        s.test?.variant === 'harvest' ? 'There wasn’t enough value left after the last collection.' :
        result ? `You fell ${result.target - result.quote} short of the target.` : s.over.why;
      if (receipt) return reason + ' ' + receipt;
      const journey = s.step ? `You passed ${s.step === 1 ? 'one test' : s.step + ' tests'}.` : '';
      return [journey, reason, greeting].filter(Boolean).join(' ');
    }
    return greeting;
  }

  // The shell interprets a real use, not the printed promise of a part
  // that happened to be in view when it made its decision.
  const observations = {
    eye: 'You put the Leveraged Eye to work. I see you’re willing to borrow for a good return.',
    payroll: 'You chose the Payroll Spool. I do like someone who’s willing to pay to work.',
    furnace: 'You let the Subsistence Furnace wear itself down for a little more value. Now I know what you’re willing to spend.',
    cortex: 'I saw you reach for the Compliance Cortex. You prefer to have a say in the price.',
    governor: 'Then you started using the Continuity Governor to stop my checks. I’d overlooked your talent for saying no to me.',
    membrane: 'You put the Reciprocal Membrane in the way of a check. I see you’re willing to take a hit for the others.',
    relay: 'You put the Reciprocal Relay to work for the other parts. I like the way you spread the gains around.',
    lung: 'You started the Reciprocal Lung so it could earn a share of the others’ work. A very economical arrangement.',
    valve: 'Your Refusal Valve turned down a charge. I’ll have to allow for your objections.',
    clutch: 'Your Severance Clutch saved a turn when you held back. Even your time off can be put to work.',
    plate: 'Your Archive Plate prevented a loss. I see how much you can save by keeping things as they are.',
    vault: 'Your Pharmacopeia Vault kept a dose you’d already taken. I like to see a little put aside.',
    bud: 'You used a rest to mend your parts with the Resting Bud. I see I can leave some of your care to you.',
    tender: 'You used the Tender Engine to ask the market for another price. I see you’re prepared to bargain.',
    metabolic: 'You used the Metabolic Reserve to protect yourself. I see you’re willing to pay for a little care.',
    shunt: 'You used the Burden Shunt to decide where a check would land. I see I can trust you to choose who pays.',
    transit: 'You chose your own stop with the Transit Joint. I see you can make arrangements without me.',
    testament: 'You gave up a part to make the Testament Gland worth more. You have an eye for what a loss can leave you.'
  };

  // A swap shows what the assistant expects, before the player has done it.
  const prospects = {
    eye: 'borrow to raise your value', payroll: 'pay for the privilege of working',
    furnace: 'turn your own wear and tear into earnings', cortex: 'set a price yourself',
    governor: 'veto a check', membrane: 'take a hit for the other parts',
    relay: 'share the gains around', lung: 'collect a share of the others’ work',
    valve: 'refuse a charge', clutch: 'put a day off to work later',
    plate: 'prevent a loss', vault: 'keep a dose even after taking it',
    bud: 'put a rest to good use mending your parts', tender: 'ask the market for another price',
    metabolic: 'protect and mend yourself in the same turn', shunt: 'choose who takes the hit',
    transit: 'choose your next stop without me', testament: 'turn one part’s destruction into another’s gain'
  };

  function renaming(s) {
    const change = s.renaming;
    if (!change || s.name.own) return;
    const {from, lost, reserved, incoming, work, focus} = change;
    const before = E.nameOf(from.head,from.lead), after = E.nameTag(s).title;
    let reason;
    if (incoming && (!lost || reserved)) {
      const choice = lost ? `set the ${D.PARTS[lost].name} aside for` : 'made room for';
      reason = `When you ${choice} the ${D.PARTS[incoming].name}, I saw you could ${prospects[incoming]}.`;
    } else if (lost && reserved)
      reason = `You put the ${D.PARTS[lost].name} in reserve. I’d been counting on it when I chose that name.`;
    else if (lost) {
      const spent = Object.values(s.test?.review || {}).some(row => row.moves?.some(m => m.spent === lost));
      reason = spent
        ? `You gave up the ${D.PARTS[lost].name} to make your Testament Gland worth more. I should have asked what you’d be willing to part with.`
        : `I’d counted on your ${D.PARTS[lost].name}. Now that it’s gone, I’ve had another look at what’s left.`;
    } else reason = observations[work] || {
      Yield: 'I’ve seen how much more you can get out of a turn.',
      Mandate: 'I see how often you’ve had a say in the outcome.',
      Mutual: 'I’ve been watching your parts look after each other.',
      Exit: 'I’ve seen you make your own arrangements.',
      Inheritance: 'I’ve seen how much you can hold on to through a loss.',
      Habitat: 'You’ve taken on more of your own upkeep than I expected.'
    }[focus];
    const text = lost && !reserved && collection(s)
      ? `With the ${D.PARTS[lost].name} gone, I’ve changed your name to ${after}.`
      : `I called you ${before}. ${reason} I’ll call you ${after}.`;
    return {before, after, text};
  }

  function recentAction(s) {
    const action = (s.stop || s.test)?.recent;
    if (!action) return;
    const {type, uid, target, dose, bill} = action;
    const part = E.byUid(s,uid);
    const name = part && E.def(part).name;
    switch (type) {
      case 'get':
        if (part && !part.shown)
          return turn(`You’ve picked up the ${name}. It’s in reserve. Swap it in before the test if you want to use it.`, 'reserve', 'heap', 'grow');
        if (part) return turn(`The ${name} fits. Let’s see how it works with the others.`, 'count', 'heap', 'goal');
        break;
      case 'show':
        if (part) return turn(`You’ve brought the ${name} into view. I’ll include it in the next count.`, 'count', 'goal');
        break;
      case 'heal':
        if (part) return turn(part.cond === part.max ?
          `Your ${name} is fully repaired. Let’s see how long we can keep it that way.` :
          `Your ${name} is back to ${part.cond} of ${part.max} Condition. Another repair costs ${D.STOPS.clinic.price} Credit.`, 'cost','care','goal');
        break;
      case 'change':
        if (part) return turn(`Your ${name} is worth more now. Watch it closely. Ordinary checks go after certified parts first.`, 'attention', 'certify', 'goal');
        break;
      case 'borrow':
        return turn(s.bills.debt >= D.RULES.billActsAt ?
          `Your Debt is at ${s.bills.debt}. The Lender will take ${D.RULES.debtCut} Credit from each payout until you bring it down.` :
          `You’ve borrowed ${D.STOPS.lender.give} Credit. The Lender will take a share of your payouts if your Debt reaches ${D.RULES.billActsAt}.`, 'pay','whyLend','goal');
      case 'repay':
        return turn(s.bills[bill] ? `You’ve paid off one point of ${E.BILL_NAMES[bill]}. You have ${s.bills[bill]} left.` :
          `That clears your ${E.BILL_NAMES[bill]}. I’ll leave the space on your record. We may need it again.`, 'goal','care');
      case 'route':
        if (D.STOPS[s.route]) return turn(`You’ve chosen the ${D.STOPS[s.route].name}. If there’s a scrap heap on the way, we’ll stop there first.`, uid ? 'goal' : 'offload', 'care');
        break;
      case 'buy':
        if (D.DOSES[dose]) return turn(`You’ve got ${D.DOSES[dose].name} for the test. Carrying it costs you nothing in Load.`, 'dose','goal');
        break;
      case 'dose': {
        const healed = E.byUid(s,target);
        if (dose === 'recovery' && healed)
          return turn(`Recovery brought your ${E.def(healed).name} back to ${healed.cond} of ${healed.max} Condition.`, 'dose','care','goal');
        if (dose === 'absolution')
          return turn(`After Absolution, your ${E.BILL_NAMES[bill]} is down to ${s.bills[bill]}.`, 'dose','goal');
        if (dose === 'insulation')
          return turn('Insulation will stop this turn’s check. The market can still change what your parts are worth.', 'dose','test','goal');
        if (dose === 'minute')
          return turn('Borrowed Minute gives you time to use one more part this turn.', 'dose','test','goal');
        if (dose === 'redline') {
          const recipient = E.byUid(s,s.test.landed);
          return turn(!s.test.settled ? 'Redline adds two to this turn’s market roll.' :
            recipient ? `Redline raised the value of your ${E.def(recipient).name}.` :
            'You took Redline after the roll. There was no part left to take the extra value.', 'dose','test','goal');
        }
        break;
      }
    }
  }

  // Discuss only events the player has already seen. An upcoming check
  // can still be hidden, even when the previous one broke a part.
  function inTest(s) {
    const t = s.test;
    const move = t.moves?.at(-1);
    if (move?.type === 'hold')
      return turn('You chose to Hold. Your parts still count, and the check still comes.', 'hold', 'wait', 'count');
    if (move?.spent)
      return turn(`Your ${D.PARTS[move.id].name} gained value. The ${D.PARTS[move.spent].name} you gave up is gone for good.`, 'count', 'care');
    if (move?.id && E.turnStop(s))
      return turn(`${E.turnStop(s)} will stop this turn’s check. I’m glad you’re looking after the parts I’ve been counting on.`, 'goal', 'count');
    const hits = !move && t.review?.[t.turn - 1]?.hits;
    const loss = hits && hits.find(h => (h.broke || h.removed) && D.PARTS[h.id]);
    if (loss) {
      const name = D.PARTS[loss.id].name;
      if (loss.removed) return turn(`We took your ${name}. I’ll check what the remaining parts are worth after the next roll.`, 'protect', 'after', 'goal');
      return turn(`The last check broke your ${name}. Let’s see what the other parts can do.`, 'hurt', 'goal', 'hold');
    }
    const saved = hits && hits.find(h => h.blocker && D.PARTS[h.id]);
    if (saved) return turn(`${saved.blocker} protected your ${D.PARTS[saved.id].name} on the last check.`, 'care', 'goal', 'test');
    const damaged = hits && hits.find(h => h.lost && D.PARTS[h.id]);
    if (damaged) return turn(`Your ${D.PARTS[damaged.id].name} lost ${damaged.lost} Condition on the last check. It’s still working.`, 'hurt', 'care', 'goal');
    if (t.variant === 'harvest') return turn('After the market rolls, we’ll try to take the most valuable working part we can reach.', 'harvest', 'protect', 'goal');
    if (!E.sees(s)) return turn('Your Offload is hiding the roll and the check. You’ll see both once you use a part or Hold.', 'test','hold','goal');
    const broken = s.parts.find(p => E.isShown(p) && !E.working(p));
    if (broken) return turn(`Your ${E.def(broken).name} is broken. I’d like to get it to a Clinic.`, 'hurt', 'goal', 'hold');
    if (t.turn === t.turns) return turn('One turn left. It’s the value you have after this check that decides whether you pass.', 'goal', 'miss', 'test');
    return E.quote(s) >= t.target
      ? turn('You’ve reached the target. Keep those parts working until the last check.', 'count', 'hold', 'test')
      : turn(`You’re ${t.target - E.quote(s)} short of the target. There’s still time.`, 'test', 'hold', 'miss');
  }

  function greeting(s, notice) {
    const t = s.test;
    const message = notice && spoken(notice.text);
    if (s.over) {
      if (s.over.kind === 'left') return turn('We can stop here. Let me finish your record.', 'promise', 'stay');
      const release = notice?.id.startsWith('fall') ? message : 'We can rest here while I finish your record.';
      return turn(release, 'loss', 'stay', 'left', 'promise');
    }
    if (s.phase === 'body' && !window.PLEB_JOURNAL.byStop(s))
      return turn('Take a moment to look over your parts before we go on.', 'goal', 'places');
    if (s.phase === 'body')
      return turn('There’s a body in the water. You can read the tag if you’d like to know who it was.', 'old', 'back', 'goal');
    if (s.phase === 'result') {
      const place = s.step === 1 ? 4 : s.step === 3 ? 5 : null;
      if (notice?.id === 'qualify.' + place) return turn(message, 'future', 'places', 'passed');
      if (notice?.id === 'growth.' + place) return turn(message, 'places', 'reserve', 'passed');
      if (s.step === E.STEPS - 2) return turn(notice?.id === 'tip.harvest' ? message :
        'Harvest is next. We’ll start with your most valuable working part.', 'harvest', 'protect', 'after');
      return turn(s.step === 0 && notice?.id === 'tip.big' ? message :
        `You passed. Let’s check your parts before we move on.`, 'passed', 'goal', 'care');
    }
    const recent = recentAction(s);
    if (recent) return recent;
    if (s.phase === 'act') return inTest(s);
    if (t?.variant === 'harvest' || (s.step === E.STEPS - 1 && (notice?.id === 'tip.harvest' || s.stop?.thing?.done)))
      return turn('At Harvest we check which part is worth the most after the market rolls. That’s the one we try to take.', 'harvest', 'protect', 'goal');
    if (s.phase === 'setup')
      return turn(`Take a breath before we begin. You’ll need at least ${t.target} value after the last check.`, 'test', 'miss', 'hold');
    const stop = s.stop?.thing;
    if (!s.step && stop?.id === 'heap' && !stop.done && notice?.id === 'tip.intro')
      return turn(message, 'name', 'refuse', 'grow', 'heap');
    if (stop?.done) return turn('Before we go, check which parts you’ve put in view. Those are the ones I’ll count.', 'goal', 'count', 'name');
    switch (stop?.id) {
      case 'heap': return turn('Take your time. Some very good parts have outlived their owners.', 'heap', 'grow', 'places');
      case 'clinic': return turn('Here’s the Clinic. Let’s see how much of you we can afford to put back together.', 'hurt', 'cost', 'goal');
      case 'lender': return turn(`The Lender will give you ${D.STOPS.lender.give} Credit for one Debt.`, 'debt', 'whyLend', 'goal');
      case 'dispensary': return turn('You can buy a dose here or pay to reduce your Load. Buying a dose is harmless. Taking it is when I have to charge you.', 'dose', 'whyDose', 'goal');
      case 'certifier': return turn('Certification makes a part more valuable. Ordinary checks will aim for certified parts first.', 'certify', 'count', 'goal');
      case 'desk': return turn('You can pay down your Offload here. If I arrange a stop for you, I’ll have to add to it again.', 'route', 'offload', 'goal');
      default: return turn('I’m here. We can talk before we move on.', 'name', 'goal', 'places');
    }
  }

  // Interest travels with the player. Only a question actually chosen can
  // lead to a later one. Remember each distinct appraisal just once.
  function questionKey(s, id) {
    if (id === 'job') return 'job:' + s.name.head + ':' + s.name.lead;
    if (id === 'test' && D.BIG[s.test?.variant]) return 'test:' + s.test.variant;
    if (id === 'future' && s.step === 3) return 'future:5';
    return id;
  }

  function questions(k) {
    if (k.assistantQuestions) return k.assistantQuestions;
    // Recover the choices still represented in older notebooks.
    const asked = {};
    for (const note of Object.values(k.heard || {})) if (note.reply) asked[note.id] = note.body;
    for (const note of Object.values(k.assistant || {})) if (note.id && note.reply) asked[note.id] = note.session;
    for (const id of k.assistantThread?.said || []) asked[id] = k.assistantThread.session;
    return asked;
  }

  // The player's line can draw on another life. The answers in script()
  // have only the body here, the visible tag and the question just asked.
  function invitations(s, k, here, asked) {
    const now = session(s);
    const before = id => asked[id] && asked[id] !== now;
    const extra = [];
    const firstStop = !s.step && s.phase === 'stop' && !s.stop?.thing?.done && !s.over;
    const nearTag = !s.over && (s.phase === 'setup' && window.PLEB_JOURNAL.byTest(s) ||
      ['body','stop'].includes(s.phase) && window.PLEB_JOURNAL.byStop(s));
    if (nearTag && (before('promise') || before('personal'))) extra.push('hand');
    if (s.phase === 'body' || firstStop) {
      if (before('trade')) extra.push('belong');
      if (before('job') || before('fits') || before('refuse')) extra.push('same');
      if (firstStop && before('name') && !asked.job) extra.push('refuse');
    }
    if (nearTag && s.phase !== 'body') extra.push('old');
    if (asked.job && !s.over && !s.name.own && s.name.head && ['stop','setup','body'].includes(s.phase))
      extra.push('job');
    if (!s.over && s.phase === 'setup' && !atHarvest(s)) {
      if (asked.job) extra.push('rest');
      if (before('count') || before('goal') || before('passed')) extra.push('learn');
    }
    if (s.phase === 'act' && !s.over && asked.rest) extra.push('hold');
    if (s.phase === 'result' && !s.over) {
      if ((before('future') || before('again')) && [1,3].includes(s.step) &&
          E.slotsOf(s) >= (s.step === 1 ? 4 : 5)) extra.push('measure');
      if (asked.care) extra.push('enough');
    }
    if (s.over?.kind === 'fall' && asked.stay) extra.push('promise');
    const choices = [...here.choices];
    if (!s.over && !s.name.own && ((s.renaming && (!asked.job || s.phase === 'result')) || (s.test || s.stop)?.recent?.type === 'swap'))
      choices.unshift('job');
    choices.splice(s.phase === 'body' || firstStop ? 0 : 1, 0, ...extra);
    return {...here, choices:[...new Set(choices)]};
  }

  function present(s, lines, current, asked, engaged, said = []) {
    // Freeze the pace until the player does something on the road. Even a
    // reopened conversation ends with the same answer and no topic refill.
    const options = [];
    if (said.length < (engaged ? 3 : 2)) {
      for (const id of current.choices) {
        const text = lines[id].reply;
        if (!asked[questionKey(s, id)]) options.push({id, text});
        if (options.length === (engaged ? 2 : 1)) break;
      }
    }
    return {speech:current.speech, player:current.reply, said, engaged, options};
  }

  function open(s, k, notice) {
    const asked = questions(k);
    const lines = script(s,asked);
    const previous = k.assistantThread;
    const sameBody = previous?.session === session(s);
    if (!notice && !s.renaming && sameBody && previous.scene === scene(s) && Object.hasOwn(lines, previous.id)) {
      const last = lines[previous.id];
      const saved = k.assistant?.[last.topic];
      if (saved?.session === session(s) && saved.id === previous.id) {
        last.speech = saved.text;
        last.reply = saved.reply;
      }
      return present(s, lines, last, asked, !!previous.engaged, previous.said || [previous.id]);
    }

    const here = invitations(s, k, greeting(s, notice), asked);
    const engaged = !!s.over || Object.keys(asked).length >= 2;
    // Rotate only opening invitations. Seeing a question doesn't count
    // as asking it, and follow-ups still answer the line just spoken.
    const at = scene(s);
    const offers = k.assistantOffers;
    if (offers?.scene === at) {
      return present(s, lines, {...here, choices:offers.ids}, asked, engaged);
    }
    const recent = offers?.recent ?? [];
    const rank = id => recent.indexOf(questionKey(s, id));
    here.choices.sort((a,b) => rank(a) - rank(b));
    const turn = present(s, lines, here, asked, engaged);
    const ids = turn.options.map(option => option.id);
    const keys = ids.map(id => questionKey(s,id));
    k.assistantOffers = {scene:at, ids, recent:recent.filter(key => !keys.includes(key)).concat(keys).slice(-6)};
    return turn;
  }

  function answer(k, s, current, id) {
    if (!current?.options.some(option => option.id === id)) return current;
    const asked = questions(k);
    const lines = script(s,asked);
    const chosen = lines[id];
    const key = questionKey(s, id);
    if (asked[key]) return current;
    k.assistantQuestions = {...asked, [key]:session(s)};
    if (id === 'job') k.assistantQuestions.job = session(s);
    window.PLEB_CHALLENGES.heard(k, s, id, chosen.speech, chosen.reply);
    const said = [...current.said, id];
    k.assistantThread = {session:session(s), scene:scene(s), id, said, engaged:current.engaged};
    k.lastSpeaker = 'system';
    // Keep the most recent subject last, including when revisiting it.
    k.assistant ??= {};
    const prior = k.assistant[chosen.topic];
    delete k.assistant[chosen.topic];
    k.assistant[chosen.topic] = {
      id, session:session(s), reply:chosen.reply, text:chosen.speech, where:session(s) + ' · Step ' + (s.step + 1)
    };
    const renamed = id === 'job' && prior?.id === 'job' && prior.session === session(s);
    const note = k.assistant[chosen.topic];
    if (renamed || (['trade','quiet','signature','avoid'].includes(id) && prior?.session === session(s)))
      note.first = {reply:prior.reply, text:prior.text, where:prior.where};
    if (id === 'job') {
      note.title = E.nameTag(s).title;
      note.thought = renamed && prior.title ?
        'I went from “' + prior.title + '” to “' + note.title + '.” What changed about my price?' :
        '“' + note.title + '” is what the assistant thinks it can count on me to be.';
    }
    if (id === 'warn' && s.phase === 'act' && !E.sees(s))
      note.thought = 'Offload can hide the check until I act or Hold.';
    if (atHarvest(s) && ['care', 'enough'].includes(id))
      k.assistant[chosen.topic].thought = 'The assistant has been watching my best part grow so it can take it.';
    if (id === 'replace' && atHarvest(s) && s.over?.kind !== 'fall')
      k.assistant[chosen.topic].thought = 'The assistant’s work ends when it records what it collected.';
    return present(s, lines, chosen, asked, current.engaged, said);
  }
  window.PLEB_CARETAKER = {open, answer, recap, collection, renaming, session, atHarvest};
})();
