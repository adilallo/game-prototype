// The notebook shows what the player has learned, grouped by question.
// Only delivered lines can change a finding. Choices stay in the save.
(() => {
  const E = window.PLEB_ENGINE;
  const themes = {
    assessment: ['The assessment', 'tests', 'What does the assessment measure?'],
    returning: ['Recognition', 'signal', 'How does the voice know it’s me?'],
    distance: ['Distance', 'signal', 'Where is the voice coming from?'],
    earlier: ['Before the tests', 'road', 'What was here before the tests?'],
    performance: ['An audience', 'signal', 'Who am I putting on an act for?'],
    privacy: ['Privacy', 'signal', 'What can I keep to myself?'],
    surprise: ['Expectations', 'signal', 'What can surprise the voice?'],
    imagining: ['Pretending', 'signal', 'What changes when we pretend?'],
    guide: ['The assistant', 'system', 'What does it want me to be worth?'],
    name: ['My name', 'name', 'If I change my work, who do I become?'],
    care: ['Care', 'you', 'What is the assistant keeping me alive for?'],
    memory: ['Memory', 'fallen', 'What will someone know about me from my tag?'],
    worth: ['Value', 'tests', 'What does the final count leave out?'],
    families: ['Families', 'parts', 'Which parts share a sign?'],
    room: ['Making room', 'parts', 'How do I get room for another part?'],
    parts: ['My parts', 'parts', 'What happens to the parts I leave behind?'],
    choice: ['Choice', 'you', 'How much of a choice is mine?'],
    record: ['The record', 'you', 'What can they tell about me from my moves?'],
    cost: ['The cost', 'bills', 'Who pays for one more turn?'],
    harm: ['Damage', 'checks', 'What does it cost to keep a part working?'],
    test: ['The test', 'tests', 'What is the assistant looking for?'],
    harvest: ['Harvest', 'harvest', 'Why help me grow what they’ll take away?'],
    outside: ['Getting out', 'road', 'Would I still keep score out there?'],
    heard: ['First words', 'signal', 'Why is it asking me this now?'],
    stranger: ['The voice', 'signal', 'What does the voice get out of talking to me?']
  };
  // Each step replaces the earlier observation on that subject. Alternative
  // routes can establish the same fact. Replays never undo a discovery.
  const findings = new Map();
  function finding(subject, level, ids, thought) {
    for (const id of ids.split(' ')) findings.set(id, {subject, level, thought});
  }
  finding('heard', 1, 'fall.unknown fall.missed fall.taken fall.bill', 'The voice wanted to know what the System missed about me.');
  finding('name', 1, 'try.mask', 'On a copy, a different name doubled the printed value. My result stayed the same.');
  finding('record', 1, 'try.ghost', 'I saw a check pass over a copy. Its work still counted.');
  finding('cost', 1, 'try.glitch', 'The voice showed me a copy doing the work twice for a single payment.');
  finding('parts', 1, 'try.occult', 'In a pair of copies, one kept the other in the count even after it broke.');
  finding('heard', 2, 'v.promise', 'I can ask the voice to remember a change and come back after another test.');
  finding('heard', 3, 'echo.mask echo.ghost echo.glitch echo.occult', 'The voice remembered the change I asked it to keep in mind.');
  finding('heard', 4, 'return.mask return.ghost return.glitch return.occult', 'The voice saw what happened next. I can still change my answer.');
  finding('assessment', 1, 'system.0.0', 'The assessment tells the assistant how much value it can collect from this body.');
  finding('assessment', 2, 'c.more', 'The assistant uses the value it collects from each body to collect more.');
  finding('assessment', 1, 'c.reasons', 'The voice thinks the assistant can price a choice without knowing why I made it.');
  finding('assessment', 2, 'c.timeResult c.enjoyed c.effortResult c.motiveResult c.workResult c.privateResult', 'My assessment couldn’t tell the voice whether I enjoyed the work.');
  finding('returning', 1, 'audience.easy audience.useful audience.result audience.private c.benefit c.first c.simultaneous', 'I came back in another body and the voice remembered what I’d said.');
  finding('returning', 2, 'asking.recognize c.earlyReply heard.view', 'The voice knows it’s me before I speak.');
  finding('returning', 3, 'c.never', 'The voice recognizes me before it notices which body I’m in. It remembers every time I’ve arrived.');
  finding('distance', 1, 'm.one m.choose c.pick', 'The voice can choose how close it sounds.');
  finding('distance', 2, 'm.include c.location c.limit', 'Wherever I go in here, the voice can hear me.');
  finding('distance', 3, 'c.direction m.many', 'I can’t tell how far away the voice is by how loud it sounds.');
  finding('distance', 4, 'c.everywhere', 'The voice remembers exactly where I was when we met. It can’t place itself anywhere in particular.');
  finding('earlier', 1, 'c.origin c.insight c.use c.remember c.timeAlone glitch.usedTo', 'The voice remembers this place before anyone had to take a test.');
  finding('earlier', 3, 'c.past', 'Before the tests, the voice wondered what people would do here. Now it catches itself judging how well they do.');
  finding('earlier', 2, 'c.memoryOf c.beforeMe c.noAfter', 'When the voice pictures this place before the tests, it sometimes puts me there too.');
  finding('stranger', 1, 'c.both c.missing', 'The voice is still interested in what I think after the assistant has finished with my assessment.');
  finding('stranger', 2, 'c.company c.earlier c.firstThought c.purpose', 'The voice wants to see this place through my eyes. I might notice something it’s grown used to.');
  finding('performance', 1, 'c.guess c.seen', 'I made the work look easy. The voice believed it was.');
  finding('performance', 2, 'm.wanted m.think mask.expect mask.director', 'The voice has a favorite part for me to play. I could end up playing it just to please the voice.');
  finding('performance', 3, 'm.answer', 'When we traded places and I became the host, the voice wondered for the first time if it was welcome here.');
  finding('performance', 3, 'm.reverse', 'The voice was trying to impress me too. It had already imagined how I’d react.');
  finding('privacy', 1, 'ghost.answer c.between m.private', 'The assistant doesn’t know we’re talking.');
  finding('privacy', 2, 'c.silent', 'I asked the voice to stop listening. It says it did.');
  finding('privacy', 3, 'c.proof', 'When the voice goes quiet, I have no way to tell whether it’s still listening.');
  finding('surprise', 1, 'g.both g.reasonYes c.lessCertain', 'Even when the voice remembers what I said, it can be wrong about what I’ll do next.');
  finding('surprise', 2, 'g.hear', 'The voice only imagined going away. When I welcomed it back, it felt as if it had really left.');
  finding('surprise', 2, 'glitch.surprise glitch.routine', 'The voice had seen the part work so many times that a second effect caught it by surprise.');
  finding('surprise', 3, 'glitch.replay', 'We tried to repeat our first conversation. The voice surprised itself by changing the question.');
  finding('imagining', 1, 'c.permission occult.go', 'We were pretending I needed permission to leave. The voice meant it when it gave me permission.');
  finding('imagining', 2, 'c.nowBoth occult.singular', 'The voice spoke for me once. Now it includes itself when it wonders how far I’ll get.');
  finding('imagining', 2, 'c.nowGo c.alone', 'The voice has started imagining what it would be like to leave with me.');
  finding('imagining', 3, 'occult.apart occult.before occult.noBond', 'The voice started thinking of the two parts as a pair before I decided whether to bind them.');

  // Reflections belong to the line the player chose. A question can be
  // raised before its rule pin exists, without revealing that pin early.
  const assistant = {
    name: ['name', 'The assistant asked if the name felt like mine.'],
    job: ['name', 'The assistant gave me a name for what it thought I could do.'],
    refuse: ['name', 'I can keep a name for myself. The assistant still wants one for its records.'],
    fits: ['name', 'I could end up choosing parts to fit the name I’ve been given.'],
    different: ['name', 'I asked what it would take to change my name.'],
    rest: ['choice', 'I can rest for a turn. My parts still count and the check still comes.'],
    hold: ['choice', 'A part can gain value when I Hold. The check can still damage it.'],
    wait: ['choice', 'I can spend as long as I like deciding. The check waits for me to end the turn.'],
    care: ['care', 'The assistant watches for wear so my parts will still count at the end.'],
    stay: ['care', 'The assistant says it will stay with me through the last count.'],
    promise: ['memory', 'I asked the assistant to remember me. It offered to write my name on a tag.'],
    personal: ['memory', 'The assistant can recall our whole journey until it closes my record.'],
    tag: ['memory', 'Someone passing this way could stop and read my name.'],
    replace: ['memory', 'If I fall short, the assistant records where I stopped.'],
    enough: ['care', 'The assistant wants to see how much I can grow.'],
    grow: ['parts', 'Eventually I’ll have to choose which parts get a place.'],
    places: ['room', 'The assistant keeps track of how much room I’ve earned.'],
    limits: ['room', 'I have to prove I can get through a test before it gives me more room.'],
    reserve: ['parts', 'I can carry parts in reserve. They count only when I put them in view.'],
    hide: ['record', 'I can keep parts out of the count by leaving them in reserve.'],
    count: ['worth', 'The assistant counts working parts in view after the last check.'],
    goal: ['worth', 'I have to meet the target with what’s left after the last check.'],
    miss: ['memory', 'If I fall short, the assistant stays to finish my record.'],
    test: ['test', 'The assistant warned me what to look for in this test.'],
    warn: ['test', 'The pointed stone shows me which part is in danger.'],
    hurt: ['harm', 'The Clinic can restore Condition if I have enough Credit.'],
    cost: ['harm', 'The Clinic charges me for the damage I take doing the work.'],
    heap: ['parts', 'The parts in the heap came from other bodies.'],
    mine: ['parts', 'A part that still works might be useful to someone else.'],
    debt: ['cost', 'A loan costs me a point of Debt. Enough Debt ends this body.'],
    pay: ['cost', 'The Lender will take Credit to clear my Debt.'],
    whyLend: ['cost', 'The assistant thinks borrowing might buy me a way through.'],
    dose: ['cost', 'A dose adds to the Load this body has to carry.'],
    whyDose: ['cost', 'The assistant can price a dose. It can’t tell me what going without it would cost.'],
    route: ['cost', 'I choose the stop. The assistant records the arrangement as Offload.'],
    offload: ['cost', 'The assistant puts the cost on my body because it has none on the books.'],
    certify: ['worth', 'A certified part is worth more. It also draws the check.'],
    attention: ['worth', 'The assistant pays the closest attention to the parts they value most.'],
    passed: ['worth', 'I passed, and the assistant still wants more out of my parts.'],
    more: ['care', 'The target decides when I can move on. The assistant still wants me to grow.'],
    future: ['room', 'Earning a place and getting to use it happen at different times.'],
    again: ['room', 'Another body will have to pass this test to open the place I earned.'],
    old: ['memory', 'The assistant knows the other body by what’s written on its tag.'],
    same: ['name', 'Two bodies can have the same name. The assistant keeps a separate record for each.'],
    trade: ['name', 'The assistant could miss a change of places if the parts stayed the same.'],
    belong: ['memory', 'The assistant thinks this body is mine because I answer for it.'],
    quiet: ['memory', 'If I kept talking after the body stopped, the assistant would check its count.'],
    hand: ['memory', 'The assistants all learn the same handwriting.'],
    signature: ['memory', 'There’s no room for the writer’s name on a tag.'],
    learn: ['worth', 'What I know counts only if it keeps a part working.'],
    avoid: ['worth', 'The assistant would be happy for me to do less if I kept my value.'],
    measure: ['room', 'My limit was already written down when the assistant met me.'],
    mark: ['name', 'The assistant watches which signs I put to work together.'],
    loss: ['memory', 'The assistant could tell me exactly where this body reached its limit.'],
    left: ['memory', 'I can still talk to the assistant after the counting stops.'],
    back: ['memory', 'The assistant knows as much about the other body as I can read for myself.'],
    harvest: ['harvest', 'They keep my name with the list of parts they take. It tells them what to grow together.'],
    protect: ['harvest', 'The market can change which part I need to protect.'],
    after: ['outside', 'If enough of my value survives the last collection, the assistant has to let me go.'],
    outside: ['outside', 'The assistant wanted me to reach the Harvest so it could collect what I grew.']
  };
  const voice = {
    silence: ['care', 'The voice was there when the assistant finished counting.'],
    pattern: ['test', 'Each part gets a price and a check. I’m starting to wonder how those two things fit together.'],
    beyond: ['outside', 'The road has six tests. What happens if I’m still here after the last one?'],
    'prompt.fall.1': ['memory', 'The assistant started a new page. The voice still had my words from the last one.'],
    'prompt.fall.2': ['memory', 'The voice asked if I was still thinking about the lost body or already playing the next turn.'],
    'prompt.return': ['worth', 'The voice asked what the body that failed taught the one that passed.'],
    'prompt.pause': ['worth', 'The voice caught me between tests and asked whether I was still keeping score.'],
    name: ['name', 'The voice made me try the assistant’s job. I had to decide what to call it.'],
    recognize: ['memory', 'The voice wanted a way to recognize me next time.'],
    record: ['record', 'The voice asked what I’d leave out if I could write my own record.'],
    count: ['worth', 'Without a score I’d have to decide for myself what doing well meant.'],
    keep: ['parts', 'The voice offered to remember something of the body I left here.'],
    script: ['choice', 'I can see my possible replies. I can’t see the ones the voice gets to choose from.'],
    witness: ['stranger', 'The voice wondered what happens to it when I close the conversation.'],
    outside: ['outside', 'The voice asked me to imagine a life beyond the road.'],
    free: ['choice', 'Even here, someone has already written the answers I can give.'],
    trust: ['care', 'The voice wanted to know if I trust it.'],
    price: ['cost', 'The voice asked what I’d refuse to trade for a pass.'],
    why: ['stranger', 'The voice wanted to know why I was still talking to it.'],
    swap: ['test', 'The voice asked me to teach it how to take my place in a test.'],
    'prompt.fall.limit': ['room', 'The voice asked who did the work for the place another body gets.'],
    'prompt.fall.harvest': ['harvest', 'The voice asked what I thought all that growing was for.'],
    'prompt.growth': ['room', 'One body earned a place and another opened it. The voice asked which one was mine.'],
    'prompt.follow': ['memory', 'The voice remembered an answer I gave it and asked if I’d still say it.']
  };
  // The same question means different things after different replies.
  const readings = {
    'prompt.fall.0': [
      'The voice noticed how quickly the work I did became my name.',
      'The test recorded my moves. The voice wondered if it ever saw the person making them.',
      'The end of a test can mean something different for the body and for me.',
      'The voice heard me after it saw my parts go still.'
    ],
    name: [
      'I called the voice an examiner. Even the answers I could give it were part of the test.',
      'The voice likes being unrecognized. I wonder what a name would cost it.',
      'When I tried to name the voice, I found myself describing another test.',
      'I called the voice my witness. It thought it needed one too.'
    ],
    free: [
      'The voice only knows the version of me I choose to play.',
      'I can leave the voice waiting. It noticed that I came back.',
      'I thought we had the same freedom to choose. The voice envied mine.',
      'I chose to come over to the voice. That choice came before any of the replies.'
    ],
    trust: [
      'Neither of us knows who the voice works for.',
      'I can trust the voice and still keep something to myself.',
      'I expected the voice to know its own rules. It sounded less certain.',
      'I could tell the voice what it felt like to be counted.'
    ]
  };
  const together = {
    name: 'Who gets to decide what a name means?',
    memory: 'What can the voice remember that the assistant can’t?',
    worth: 'How much of what I learn ever makes it into the count?',
    choice: 'I can choose when to act. Who chose the options?',
    care: 'What do they each need from me?',
    record: 'Could they keep every move and still miss me?',
    test: 'Which of us is taking the test?',
    parts: 'What’s worth keeping when a body is gone?',
    cost: 'What would I give up to get through?',
    room: 'Who did the work and who gets the room?',
    harvest: 'Was growing always part of the Harvest?',
    outside: 'What would come with me if I got out?'
  };
  // An explicit join poses a new question. It is a reflection, separate
  // from the voice’s actual response and from the track totals.
  const joins = {
    'ghost+mask': 'What can I keep to myself while everyone’s looking at my name?',
    'glitch+mask': 'If the assistant can mistake my work for me, what else could it be counting twice?',
    'mask+occult': 'When one part keeps another alive, which one gets to name me?',
    'ghost+glitch': 'How many mistakes can stay hidden behind a passing score?',
    'ghost+occult': 'How much of me can someone know just by noticing when I’m gone?',
    'glitch+occult': 'When one body does the work and another gets the credit, what did they actually measure?'
  };
  const tracks = {
    mask: ['name', 'The voice got me thinking about the person the assistant thinks I am.'],
    ghost: ['record', 'I can choose how much of myself I let the voice see.'],
    glitch: ['worth', 'What I’ve learned can change my next turn without adding a point to my value.'],
    occult: ['memory', 'Talking to the voice made me wonder how much of me stays with a body.']
  };

  function collect(s, k, {topic, answer, opening, progress}) {
    const c = s.way.channel;
    const pages = new Map(), last = {}, path = [], marks = new Map();
    let guidance;
    function add(speaker, [id, thought], note) {
      const page = pages.get(id) || {};
      (page[speaker] ??= []).unshift({...note, thought});
      pages.set(id, page);
      last[speaker] = id;
    }
    function sourceOf(note) {
      const {run, i, reply} = note.source;
      return path.find(row => (row.h.run ?? c.talk.history.length + 1) === run &&
        row.i === i && row.note.reply === reply);
    }
    // Insert a conversation with the visitor where it happened. Attach it
    // to the earlier question, without drawing an extra track point.
    const retold = Object.values(k.retold || {});
    function includeStory(item, before) {
      if (item?.before !== before) return;
      const answer = k.assistant?.[item.answerKey ?? 'voice:' + item.topic];
      const row = answer?.source && sourceOf(answer);
      if (!row) return;
      const note = {...item, heading:row.note.challenge?.thought, visit:'told-' + item.run, revisit:row.note.visit};
      row.note.story = note;
      add('signal', [row.id, item.thought], note);
    }
    let completed = 0;
    const pending = c.pending?.read ? c.pending : null;
    const visits = window.PLEB_CONNECTED ? [] : [...c.talk.history, ...(pending ? [pending] : [])];
    for (const h of visits) {
      const story = retold.find(item => item.run === (h.run ?? c.talk.history.length + 1));
      if (!h.steps.length) {
        add('signal', ['heard', story?.resume || opening(h)], {where: h.opened, reply: '', text: ''});
      }
      includeStory(story, 0);
      for (const [i, step] of h.steps.entries()) {
        const final = h !== pending && i === h.steps.length - 1;
        const link = final && h.link;
        const t = h === pending ? Number(step.choice) : h.route[i];
        const track = E.TRACK_IDS[t];
        if (!track && !link) continue;
        const label = link ? link.pair.map(topic).join(' + ') : topic(t);
        if (!link) marks.set(t, label + ' · ' + progress(c.talk, t));
        const {key, question, response} = E.line.exchange(h, i);
        const connection = link && joins[link.pair.map(t => E.TRACK_IDS[t]).sort().join('+')];
        const idea = link ? ['stranger', connection] :
          voice[key] || (key ? tracks[track] : [tracks[track][0], step.selected.text]);
        const reading = typeof step.choice === 'number' && readings[key]?.[t];
        const challenge = window.PLEB_CHALLENGES.at(k, c, h, i);
        const spoken = story?.before === i && story.resume;
        const note = {where: step.body, label, connection, remembers:!!h.prompt?.memory || !!h.reference, question:spoken || (!i && question && h.prompt?.memory ? h.prompt.memory + ' ' + question : question), reply: step.selected.text, challenge,
          visit: final ? ++completed : 'step-' + path.length, text: challenge?.response ?? (final ? answer(h) : response)};
        // Keep a challenge about the tag beside the actual request to be remembered.
        const subject = ['promise','personal','tag'].includes(challenge?.earlier.id) ? 'memory' : idea[0];
        add('signal', [subject, challenge?.thought || reading || idea[1]], note);
        note.thought = challenge?.thought || reading || idea[1];
        path.push({note, id: last.signal, t, h, i, final, link});
        includeStory(story, i + 1);
      }
    }
    for (const note of Object.values(k.assistant || {})) {
      if (note.source) {
        const row = sourceOf(note);
        if (row) {
          row.note.answer = note;
          add('system', [row.id, note.thought], {...note, revisit:row.note.visit});
        }
        continue;
      }
      const text = window.PLEB_ASSISTANT_TEXT(note.text);
      if (note.id === 'renaming') add('system', ['name',note.thought], note);
      else if (note.reply) {
        const [subject, thought] = assistant[note.id] || ['care', note.reply];
        add('system', [subject, note.thought || (note.session ? thought : note.reply)], {...note, text});
      }
      else if (note.where === 'Body ' + s.run) guidance = text;
    }
    for (const note of k.observations || []) {
      const subject = {pair:'families',similar:'parts',parts:'parts',old:'memory',reserve:'parts',
        repair:'harm',hold:'choice',credit:'cost',load:'cost',offload:'cost',certified:'worth',passed:'test',heap:'parts'}[note.id] || 'name';
      add('signal',[subject,note.text],{...note,heading:note.reply});
    }
    for (const {id,role,sample} of c.connected?.log || []) {
      if (id.startsWith('try.') && !sample?.resolved) continue;
      const run=id.startsWith('run.') && sample?.resolved;
      const fact = findings.get(run ? 'try.'+sample.track : id);
      if (!fact || (!run && role !== 'voice' && role !== 'system')) continue;
      const speaker = run || role === 'voice' ? 'signal' : 'system';
      const {subject,level,thought} = fact;
      const page = pages.get(subject) || {};
      if (page[speaker]?.[0].level >= level) continue;
      page[speaker] = [{level,thought}];
      pages.set(subject,page);
      last.atlas = subject;
      if (speaker === 'signal') last.signal = subject;
    }
    if (window.PLEB_FAMILIES.recognised(k).length || k.pins?.includes('question:families')) pages.set('families',pages.get('families') || {});
    // A follow-up can move to a different subject. Keep a pin reachable
    // without changing the conversation's current subject.
    for (const [id, page] of Object.entries(k.keptQuestions || {}))
      if (!pages.has(id)) pages.set(id, page);
    const latest = (k.lastSpeaker === 'road' ? k.lastRoad : last[k.lastSpeaker]) || last.atlas || last.signal || last.system;
    return {pages, last, latest, path, marks, guidance};
  }

  // Compare what the question actually shows around a live exchange.
  // Changes in ordering, track counters and unread prompts aren't evidence.
  function watch(s, k, helpers, exchange) {
    const ids = (k.pins || []).filter(key => key.startsWith('question:')).map(key => key.slice(9));
    if (s.practice) return exchange();
    const contents = note => note.thought;
    const before = collect(s,k,helpers).pages;
    const result = exchange();
    const after = collect(s,k,helpers).pages;
    for (const id of new Set([...ids,...after.keys()])) {
      if (!after.has(id) && before.has(id)) {
        (k.keptQuestions ??= {})[id] = before.get(id);
        continue;
      }
      for (const speaker of ['system','signal']) {
        const latest = after.get(id)?.[speaker]?.[0];
        if (!latest) continue;
        const value = contents(latest);
        if (before.get(id)?.[speaker]?.some(note => contents(note) === value)) continue;
        if (latest.level) k.lastSpeaker = 'atlas';
        if (ids.includes(id)) ((k.questionUpdates ??= {})[id] ??= {})[speaker] = true;
        else k.notebookFresh = true;
      }
    }
    return result;
  }

  function render(nodes, s, k, helpers, esc, ink) {
    if (!nodes.has('system')) return;
    const {last, latest, pages, marks, path, guidance} = collect(s, k, helpers);
    if (!window.PLEB_CONNECTED && !last.system) {
      last.system = 'guide';
      pages.set('guide', {id:'guide', system:[{thought:guidance ||
        'The shell that leads me through the tests gives me a name and measures my value.'}]});
    }
    for (const id of Object.keys(k.roadNotes || {}))
      if (themes[id] && !pages.has(id)) pages.set(id,{});
    if (!last.signal) nodes.delete('signal');
    const recent = [latest, last.system, last.signal, ...pages.keys()].filter(Boolean);
    const order = [...new Set(recent)];
    const heard = (id,speaker) => Object.values(k.roadNotes?.[id] || {}).some(note => note.answers?.[speaker]);
    const shared = id => (pages.get(id).system || heard(id,'assistant')) &&
      (pages.get(id).signal || heard(id,'voice'));
    const questionFor = id => {
      const page = pages.get(id);
      if (id === 'memory' && ['belong','quiet'].includes(page.system?.[0].id))
        return 'If I can still answer, what has ended?';
      if (id === 'memory' && page.signal && !page.signal.some(note => note.remembers))
        return 'How much of me fits in a record?';
      return page.signal?.[0].heading || (shared(id) && together[id]) || themes[id][2];
    };
    const topics = order.map(id => {
      const [title,pin] = themes[id], page = pages.get(id);
      return {id, title, pin, question:questionFor(id), both:!!shared(id),
        speaker:page.signal || heard(id,'voice') ? 'signal' : page.system || heard(id,'assistant') ? 'system' : 'road'};
    });
    // A single takeaway per speaker. Keep the underlying choices for
    // callbacks and the track diagram without printing the chat history.
    function view(speaker, notes, updates) {
      if (!notes?.length) return '';
      const note = notes[0];
      const title = speaker === 'system' ? (window.PLEB_CONNECTED?'System record':'Assistant') : 'The voice';
      const fresh = updates?.[speaker] ? '<span class="added">New</span>' : '';
      const challenged = notes.find(n => n.challenge);
      const compare = challenged && !window.PLEB_CONNECTED ? `<button class="thought-link" data-thought="path" data-revisit="${esc(challenged.visit)}">Compare with the assistant ↗</button>` : '';
      return `<div class="account ${speaker}">
        <span class="source">${ink(speaker)}${title}${fresh}</span>${esc(note.thought)}${compare}</div>`;
    }
    function onRoad(id, updates) {
      const events = Object.values(k.roadNotes?.[id] || {}).reverse()
        .sort((a,b) => (b.order || 0) - (a.order || 0));
      if (!events.length) return '';
      const example = note => {
        const answers = Object.entries(note.answers || {}).map(([speaker,answer]) => {
          const label = speaker === 'assistant' ? 'Assistant' : 'The voice';
          return `<div class="road-answer ${speaker === 'assistant' ? 'system' : 'signal'}">
            <b>${label}</b><p>“${esc(answer.text)}”</p></div>`;
        }).join('');
        const kind=Object.keys(k.roadNotes[id]).find(key=>k.roadNotes[id][key]===note);
        const record=window.PLEB_CONNECTED && !answers && window.PLEB_ROAD_TALK.record(s,id,kind,note);
        const detail=record ? `<details class="earlier"><summary>${esc(record.question)}</summary>${esc(record.text)}</details>` : '';
        return `<p>${esc(note.text)}</p><small>${esc(note.where)}</small>${answers}${detail}`;
      };
      return `<div class="account observed">
        <span class="source">${ink('road')}On the road${updates?.road ? '<span class="added">New</span>' : ''}</span>
        ${example(events[0])}
        ${events.length > 1 ? '<details class="earlier"><summary>Earlier observations</summary>' +
          events.slice(1).map(example).join('') + '</details>' : ''}</div>`;
    }
    const articles = order.map(id => {
      const page = pages.get(id);
      const [title, pin] = themes[id];
      const updates = k.questionUpdates?.[id];
      const sources = {system:view('system',page.system,updates), signal:view('signal',page.signal,updates),
        road:onRoad(id,updates)};
      const priority = source => Number(!!updates?.[source]) * 2 +
        Number(source === 'road' && k.lastSpeaker === 'road' && k.lastRoad === id);
      const related = nodes.has(pin) && !['system','signal'].includes(pin);
      const clue = {you:'My body',name:'Current name',tests:'How to pass',parts:'How value works',road:'The road'}[pin];
      return `<article data-page="${id}" data-label="${esc(title)}" hidden>
        <header>${ink(pin)}${esc(title)}</header>
        <h3 tabindex="-1">${esc(questionFor(id))}</h3>
        ${id === 'families' ? window.PLEB_FAMILIES.guide(k,helpers.glyph,esc,s) : ''}
        ${Object.keys(sources).sort((a,b) => priority(b) - priority(a)).map(key => sources[key]).join('')}
        ${related ? '<button data-clue="' + pin + '">' + esc(clue || nodes.get(pin)[0].name) + ' →</button>' : ''}
      </article>`;
    }).join('');
    const trail = window.PLEB_PATH.render(path, marks, helpers.topic, esc, ink);
    return {last, latest, topics, articles, trail};
  }
  window.PLEB_REFLECTIONS = {render, watch};
})();
