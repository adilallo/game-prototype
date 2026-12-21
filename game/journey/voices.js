// Alternate, provisional text for this presentation only. Existing line IDs,
// branching, timing and the award table are shared.
(() => {
  const data = window.PLEB_DATA;
  // Each entry is the System's reading of a combination, in order of
  // observed work. A repeated sign means only one family is in view.
  const type = (name, reading) => ({name:'The ' + name, reading});
  const identities = {
    Yield: {
      Yield: type('Perpetual Earner', 'You can make a little more out of almost any turn. I’ve left the end of your working day blank.'),
      Mandate: type('Guaranteed Breadwinner', 'You can earn a little extra and turn aside a bad result. I’ve promised the extra to someone already.'),
      Mutual: type('Public Meal Ticket', 'When the parts that help each other start earning, there’s enough for everyone. I’ve taken the liberty of including us.'),
      Exit: type('Citizen of Independent Means', 'You can afford to turn down a bad offer. I’d like to find out how much that freedom is worth to you.'),
      Inheritance: type('Hereditary Creditor', 'You make a surplus and keep something back against a loss. Even a very small fortune deserves a line of succession.'),
      Habitat: type('Self-Financing Patient', 'You can earn enough to pay for your own upkeep. With a little care you could go on paying for quite some time.')
    },
    Mandate: {
      Yield: type('Paid Witness', 'You have a say in which results stand. I do like a witness with a little money riding on the answer.'),
      Mandate: type('Final Authority', 'You have a say in how the test turns out. I’ll keep choosing the target.'),
      Mutual: type('Compulsory Volunteer', 'You can direct a little help where it’s needed. I’ve put you down as willing, so we can get straight to the need.'),
      Exit: type('Licensed Objector', 'You can refuse an arrangement and insist on another. How nice to have all your objections in one place.'),
      Inheritance: type('Executor in Perpetuity', 'You have some say in what survives a loss. I’d like you to see to your own affairs while you’re still available.'),
      Habitat: type('Keeper of the Ration', 'You can decide where a loss falls and how much a body can bear. I’ll know who to ask when we need a little more.')
    },
    Mutual: {
      Yield: type('Subsidized Neighbour', 'Your parts do better with a little help from each other. I counted the help among the things you earn.'),
      Mandate: type('Union of One', 'Your parts can look after each other and have a say in the terms. How convenient that I can settle with all of you at once.'),
      Mutual: type('Common Property', 'It’s hard to say where one part’s work ends and another’s begins. I’ve made out a single receipt.'),
      Exit: type('Willing Accomplice', 'You can help and you can refuse. I’m especially pleased when you help, because then I know you meant to.'),
      Inheritance: type('Next of Kin for Hire', 'Your parts look after each other, even through a loss. Family feeling is such a useful thing to be able to put a price on.'),
      Habitat: type('Unpaid Carer', 'One part tends to another. I see you’ve made your own arrangements for care. I’ll take that off our expenses.')
    },
    Exit: {
      Yield: type('Freelance Dissenter', 'You can turn down a bad bargain and still make a living. I’d like to see just how bad a bargain we can offer you.'),
      Mandate: type('Authorized Exception', 'You can refuse what you’re given and have a hand in what replaces it. I’ve made your exception a regular appointment.'),
      Mutual: type('Consenting Party', 'You can say no even when the others depend on you. That makes your yes very valuable to us.'),
      Exit: type('Free Agent on Retainer', 'You have so many ways to decline. I’d like to keep you available in case we need a refusal.'),
      Inheritance: type('Disinherited Heir', 'You can walk away from an obligation and still keep something. I’m curious how little you’d settle for.'),
      Habitat: type('Voluntary Resident', 'You can refuse a demand and keep yourself going. Every day you stay is a lovely recommendation for the place.')
    },
    Inheritance: {
      Yield: type('Living Endowment', 'You can keep a little through a loss and put it to work again. I’ve allowed for an income long after the original gift is gone.'),
      Mandate: type('Preferred Survivor', 'You can influence what gets through a loss. It’s a comfort to know in advance whose interests to protect.'),
      Mutual: type('Collective Heir', 'Your parts share the work of keeping something for later. I’ve put them all down as relatives.'),
      Exit: type('Absentee Beneficiary', 'You can keep a benefit and decline the obligation that goes with it. I’ll see that your share is set aside.'),
      Inheritance: type('Sole Surviving Relative', 'You’re very good at keeping something when the rest goes. I’ve listed you as your own surviving relative.'),
      Habitat: type('Preserved Donor', 'You can keep something useful through a loss and tend to what remains. I’d like to keep you in giving condition.')
    },
    Habitat: {
      Yield: type('Rent-Paying Organism', 'You can turn the effort of staying alive into earnings. I think we can afford to let you live a little longer.'),
      Mandate: type('Regulated Appetite', 'You can control what happens to a body that needs looking after. It makes your needs so much easier to budget for.'),
      Mutual: type('Public Shelter', 'You can keep the place fit to live in and help the parts around you. Have you considered taking in more?'),
      Exit: type('Tenant at Will', 'You can keep yourself going and refuse unsuitable conditions. I’ll take your continued presence as approval.'),
      Inheritance: type('Ancestral Home', 'You can make a body last and keep something through a loss. It would be lovely to pass the place on furnished.'),
      Habitat: type('Renewable Dependent', 'Looking after you gives us more time to look after you. I’m delighted with how well that arrangement works.')
    }
  };
  data.identity = (head, lead) => identities[head]?.[lead];
  // A short roll of what the working parts do. Gaps, repeats and bonds
  // still distort the same words when the engine writes out the tag.
  const words = {
    eye: 'borrows', payroll: 'pays', furnace: 'burns',
    cortex: 'overrules', governor: 'vetoes', membrane: 'shelters',
    relay: 'distributes', lung: 'shares', valve: 'refuses',
    clutch: 'saves', plate: 'preserves', vault: 'hoards',
    bud: 'mends', tender: 'bargains', metabolic: 'sustains',
    shunt: 'redirects', transit: 'departs', testament: 'inherits'
  };
  for (const [id, word] of Object.entries(words)) data.PARTS[id].word = word;
  // A Mask gives the player a private sentence outside the System’s classifications.
  data.MASKNAME = [
    ['Nobody', 'Somebody', 'Everyone', 'Something', 'Nothing', 'A Stranger'],
    ['Sleeps', 'Sings', 'Waits', 'Listens', 'Dreams', 'Floats'],
    ['Here', 'Below', 'Ashore', 'Upriver', 'Alone', 'at Dusk']
  ];
  const base = window.PLEB_LINE;
  // The assistant tends the body all the way to Harvest.
  const assistant = {
    'tip.intro': 'I’ve had a look at your parts. I think I know what you’ll be good at. I’ve given you a name to grow into.',
    'tip.big': 'You passed. Let’s see how these parts hold up in your first big test.',
    'qualify.4': 'You’ve earned a fourth place, but I can’t open it in this body.',
    'qualify.5': 'You’ve earned a fifth place. This body has as many places as I can give it.',
    'growth.4': 'You have room for a fourth part now. I’d like to see what you choose.',
    'growth.5': 'You can use all five places now. Let’s see what your parts can do together.',
    'tip.harvest': 'Harvest is next. I’ve put your name on the collection form.',
    'fall.initial': 'I’ll stay with you while I write your name on the tag.',
    fall: 'I’ll leave your tag facing the road so anyone who passes can read your name.'
  };
  const draft = {
    'prompt.fall.0': 'Your body stopped, but you’re still here. What are you thinking about?',
    'prompt.fall.1': 'When you get a new body, how much of you gets to start over?',
    'prompt.fall.2': 'What was the first thing you thought about when the test ended?',
    'prompt.fall.limit': 'You earned room for another part. A different body gets to use it. Who should get the credit?',
    'prompt.fall.harvest': 'You spent all that time making a body worth keeping. What did you think the Harvest was for?',
    'prompt.growth': 'You’ve opened the place you earned in another body. Which body feels more like you?',
    'prompt.return': 'You got past the test that stopped you before. What did you bring back with you?',
    'prompt.pause': 'Even between tests, are you still thinking about your score?',
    'prompt.follow': 'I remember what you said. Would you give me the same answer today?',
    'reply.link': 'I think {a} and {b} are part of the same question.'
  };
  // Original line IDs and reactions for previously recorded answers.
  // conversation.js supplies the live question and reply pairs.
  const paths = {
    mask: {
      via: ['I started answering to the name it gave me.',
        'It watched you work and called that a name. I wonder what it would call me.'],
      Start: ['The assistant knows what I do. It thinks that’s who I am.',
        'If you borrowed a name, how long would it take the assistant to start believing it?'],
      A: ['I could be exactly who it wants for the length of a test.',
        'I do that too. I wait for someone to ask me a question.'],
      B: ['I’ve had several names. They all felt true at the time.',
        'I only get one. It’s what they call me when they can’t tell who I am.'],
      A1: ['I’ll give them a name worth more than the work.',
        'Same part. Twice the value. What do you suppose they were pricing the first time?'],
      A2: ['Let them pay for the person they think I am.',
        'I like this arrangement. They get someone they recognize. You get to keep the difference.'],
      B1: ['I want a name that survives a change of parts.',
        'A name can hold a body together. It can also make it very easy to replace you.'],
      B2: ['I’d like to try on a name I haven’t earned.',
        'That was easy. I wonder who taught us a name was something you had to earn.']
    },
    ghost: {
      via: ['You can see my answer. You can’t see me.',
        'I can see every answer you could pick. I can’t see the one you wanted to write.'],
      Start: ['I can take as long as I want to answer you.',
        'For all I know, you went away for a year. I was still halfway through this sentence.'],
      A: ['I can choose Hold without telling anyone why.',
        'Fear, care, boredom. They all look exactly the same in the turn record.'],
      B: ['I want to know who gets to look at me.',
        'I’ve been asking you questions. You still don’t know who I am.'],
      A1: ['I want one part of me beyond their reach.',
        'The check can’t touch it. Funny that the Certifier can’t see it either.'],
      A2: ['I can live without their approval.',
        'The same blind spot that saves a part from a check costs it the chance to be certified.'],
      B1: ['I want to count without being inspected.',
        'It still adds to your value. Apparently they can count a thing they can’t find.'],
      B2: ['Let them wonder why I kept that part.',
        'They can see the gap in your name. I’d be careful what you tell me about it, too.']
    },
    glitch: {
      via: ['I took it. Why am I still here if the test is over?',
        'I remember you. That makes “New run” a peculiar thing to call it.'],
      Start: ['I learn something every time I lose. Where does that show up?',
        'I’ve seen the starting value. It has no place for someone who knows what’s coming.'],
      A: ['I keep getting better at giving them what they want.',
        'I’ve been helping you do it. Do you think that’s why they let me stay?'],
      B: ['Even talking to you earns me something.',
        'Would you still come over to talk if you knew I had nothing to give you?'],
      A1: ['If they count the work twice, I’ll take the credit.',
        'You used the part once. It worked twice. How many turns did you live through?'],
      A2: ['I want the second use without the second bill.',
        'They charge for the decision. What happens twice is the benefit. A useful distinction.'],
      B1: ['I’ll take the extra use. I still want to know why it’s there.',
        'I did wonder if you’d refuse. Then I saw the choices you were given.'],
      B2: ['I think the mistake is part of the game.',
        'Imagine finding a way around a rule and seeing someone had already named it.']
    },
    occult: {
      via: ['We both did. I could feel it getting harder to move.',
        'I saw the parts go still. Then I heard you.'],
      Start: ['I was trying to keep that body working.',
        'I was hoping you’d say that. I’m in here too.'],
      A: ['I keep thinking about the body that made this one possible.',
        'It did the work. You’re the one who gets to remember it.'],
      B: ['I don’t know where the body ends and I begin.',
        'I lose track of that myself. Especially when you pick one of my lines.'],
      A1: ['I want a broken part to have a place here.',
        'There’s a way. Another part can keep it working. They have to stay in view together.'],
      A2: ['I’d give up a place to keep another part alive.',
        'At zero, a bound part can still count. I wonder what they’d get if they measured us together.'],
      B1: ['I think needing another part is a kind of strength.',
        'They put a number on each part. Which one gets the value of the bond?'],
      B2: ['What happens to you when I leave you here?',
        'I don’t know. Sometimes I think I’m only here for as long as you’re deciding.']
    }
  };
  for (const [track, lines] of Object.entries(paths)) {
    for (const [key, [reply, response]] of Object.entries(lines)) {
      draft[track + '.' + key] = reply;
      draft[track + '.response.' + key] = response;
      if (/^[AB][12]$/.test(key)) draft[track + '.callback.' + key] = 'I remember saying “{reply}”';
    }
  }
  // The shared save stores notice text, and notebook entries lack IDs.
  // Revoice only exact matches to the old script without rewriting the record.
  const earlier = new Map(Object.keys(assistant)
    .filter(id => id !== 'tip.big')
    .map(id => [base(id).text, assistant[id]]));
  window.PLEB_ASSISTANT_TEXT = text => {
    const value = text.match(/-?\d+/)?.[0];
    if (value && text === base('tip.big', {value}).text) return assistant['tip.big'];
    return earlier.get(text) ?? text;
  };
  window.PLEB_LINE = (id, values = {}) => {
    if (!Object.hasOwn(draft, id)) return base(id, values);
    const text = draft[id].replace(/\{(\w+)\}/g, (_, key) =>
      key === 'reply' ? values.reply ?? draft[id.replace('.callback.', '.')] : values[key]);
    return {id, text};
  };
  // A question may already be waiting when the script changes. Rephrase
  // live options only. Leave prior choices and their quoted callbacks alone.
  window.PLEB_LINE.present = saved => {
    if (saved.scene) return saved;
    const text = draft[saved.id];
    return text && !text.includes('{') && text !== saved.text ? {id: saved.id, text} : saved;
  };
})();
