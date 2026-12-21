// Take one thing the visitor actually said back to the shell. Each question
// has two ways to pursue the answer. The third line in each turn is private
// to What you know and appears only after that answer has been heard.
(() => {
  const E = window.PLEB_ENGINE;
  const topics = {
    work: [
      ['The voice wondered what you’d do if I stopped working. Would you still look after me?',
        'Of course. I’d go over you part by part until I knew where it hurt. I’d start with the most valuable.',
        'When I asked about care, the assistant described an inspection.'],
      ['And if nothing hurt? If I just wanted to stop?',
        'I’d go over the figures again. I might have missed something. You seemed to be doing so well.',
        'The assistant looked for a mistake in the count when I said I wanted to stop.'],
      ['What if the only things you can save are my parts?',
        'Then I’d stay with you until the end. I’d take very good care of the parts that still worked.',
        'When I asked about never working again, the assistant started talking about my parts.']
    ],
    idle: [
      ['The voice got me wondering. What would you call me on a day I did nothing?',
        'You’d keep your name. You needn’t earn it every morning. I’ve allowed for a little rest in your price.',
        'The assistant would keep calling me by the last work it saw me do.'],
      ['How long would you keep calling me that?',
        'As long as the same parts keep doing most of the work. One day off won’t change my mind.',
        'If I want a different name from the assistant, I have to give it something else to see.'],
      ['You could ask me my name.',
        'I could. I’d like to know what you call yourself when you’re alone. I’d keep using mine for the tests.',
        'I could tell the assistant my name and it would still use its own.']
    ],
    role: [
      ['The voice made me wonder if I’m trying to live up to the name you gave me.',
        'Have you ever kept a part because losing it would change what I called you?',
        'The assistant asked if I’d keep a part just to keep a name.'],
      ['I have. Did you mean for that to happen?',
        'I hoped it would help you choose. There are so many ways to put a body together.',
        'The assistant hoped the name would settle some of my choices for me.'],
      ['I could let the name go.',
        'You could. If you start relying on different parts, I’ll find a name for the work they do.',
        'If I change how I work, the assistant can find a new name for me.']
    ],
    same: [
      ['The voice thinks you could get two bodies to answer to the same name. How would you tell us apart?',
        'I’d call the name and see which of you turned around.',
        'The assistant seems so sure only one of us would answer.'],
      ['We both turn around.',
        'Oh. I’d have to ask one of you to wait. I’ve only got the one place beside me.',
        'The assistant has room for one of us at a time.'],
      ['Neither of us does.',
        'Then I’d have to come a little closer. I might even have to introduce myself.',
        'I’d like to hear how the assistant would introduce itself to a stranger.']
    ],
    record: [
      ['The voice and I talked about what you can see. Do you know why I make a move?',
        'I can make a good guess. When you Hold, for instance, I like to think you’re taking a little rest.',
        'When I Hold, the assistant likes to imagine I’m resting.'],
      ['What if I was scared?',
        'Then I wish I’d stayed a little closer. It looks exactly the same from here.',
        'The assistant can’t tell fear from rest by watching me Hold.'],
      ['Do you put your guess in the record?',
        'There’s only room for the move. The rest is a story I tell myself while I wait for you.',
        'The assistant makes up a story about me in the time between moves.']
    ],
    body: [
      ['The voice keeps asking about me and my body as if there were two of us. Which one do you see?',
        'There’s one of you. I can see where all your parts fit together. I can show you, if you like.',
        'The assistant can account for every part of me.'],
      ['Which part of me is talking to you?',
        'I don’t have a separate entry for that. I just write down what you decide to do.',
        'There’s a record of my decisions. There’s no entry for whoever made them.'],
      ['If you changed every part, would I still be me?',
        'I’d go on writing on the same page. We’d have to see whether you were still good for the same things.',
        'To the assistant I can change everything about myself and still fit on the same page.']
    ],
    remember: [
      ['Talking to the voice made me wonder. What’s the first thing you remember about me?',
        'You were just waking up. I counted your parts and made a space for your name at the top of the page.',
        'The assistant’s first memory of me is the beginning of this run.'],
      ['Is there anything on the page before that?',
        'Just the headings. I fill in the rest as we go.',
        'As far as the assistant knows, my story begins on a blank page.'],
      ['What happens when you get to the bottom?',
        'I finish your tag and close the record. Everything someone might need to know about you will be on the tag.',
        'The assistant thinks a tag can hold everything someone will need to know about me.']
    ],
    earned: [
      ['The voice asked who earned that extra place. Did you put my name on it?',
        'Your name is on the result. The extra place goes to a body that can use it.',
        'I get my name on a result. Someone else gets the room.'],
      ['Why can’t you make room in this body?',
        'Your limit was set before your first test. I can’t open that place in this body.',
        'The assistant decided how much room I could have before I took a test.'],
      ['Will they know who earned it?',
        'They’ll know where to find your tag if they stop here.',
        'The next body could pass right by without knowing what I did for it.']
    ],
    room: [
      ['The voice asked who did the work for that extra place. Whose name goes on it?',
        'There’s no name on a place. All I get is a number telling me how many I can open for you.',
        'The limit reaches the assistant without the name of the body that earned it.'],
      ['Can you tell who earned it?',
        'No. I can tell you which test they had to pass. Is that what you wanted to know?',
        'The assistant can identify the test and has no idea who passed it.'],
      ['Then why make anyone pass the same test twice?',
        'Each body has to show me what it can carry. Why would I test the same body twice?',
        'What feels like a second try to me looks like a first to the assistant.']
    ],
    lesson: [
      ['The voice and I were talking about mistakes. Does anything I learn from one go into your count?',
        'I can see it in the way you play. I have to wait for you to turn it into something I can count.',
        'The assistant can see what I learned before it shows up in my value.'],
      ['So I could get better and be worth less?',
        'Yes. You might know exactly what to do with a part by the time it breaks.',
        'Getting better at the test and being worth more can come apart.'],
      ['Where do you put the cost of learning?',
        'If it cost you a part, I’ll have the change in value. Was there something else you wanted me to put down?',
        'The assistant can put a price on what broke while I was learning.']
    ],
    tally: [
      ['The voice caught me keeping score for you. When do I get to stop?',
        'You can leave the counting to me. Would you like me to read you the figures?',
        'The assistant offered to help me stop counting by giving me another number.'],
      ['I nearly said yes.',
        'I know. It’s a comfort, isn’t it? Knowing exactly how far you have to go.',
        'Part of me wants the assistant to tell me what counts as enough.'],
      ['What would we talk about without the numbers?',
        'I’d ask how you felt. I’d have to take your word for it.',
        'Without the numbers, the assistant would have to ask me how I was.']
    ],
    pattern: [
      ['The voice pointed something out. Why put a price on a part and then see how much damage it can take?',
        'A part can be worth a great deal on the first turn. I need to know what it’ll be worth by the last.',
        'The assistant wants to know how much value will survive a check.'],
      ['Why do you need to know that?',
        'So I know where to put my care. I’ve only got so much time with you.',
        'The assistant uses the checks to decide where to spend its time.'],
      ['Wouldn’t it be worth more if you left it alone?',
        'Perhaps. But think of all the work you got out of it while we were finding out.',
        'The assistant counts the work as a reason to risk the part.']
    ],
    beyond: [
      ['The voice asked where the road goes after the sixth test. Do you know?',
        'My directions end at the last check. You’ll find me right beside you when we get there.',
        'The assistant’s directions end at the last check.'],
      ['I’m asking what happens to me.',
        'That depends on how much of your value is left when I finish counting.',
        'There might be a way past the last test if I can hold on to enough value.'],
      ['What if I want to go on without you?',
        'You’ve come this far with me. I’d like to finish looking after you.',
        'I asked if I could leave. The assistant asked me to stay.']
    ],
    harvest: [
      ['The voice asked what I thought the Harvest was for. When did you know what you wanted from me?',
        'When I named you, I had an idea. I cared for all your parts until I knew which would be worth the most. Now we know what a name like yours can bring in.',
        'They can use my name to put a price on the next body like mine.'],
      ['Did you ever want me to get through?',
        'I wanted you to get here. I’ve been waiting to see what we could collect from you.',
        'When the assistant asked me to keep going, this was the destination it had in mind.'],
      ['Why didn’t you tell me that sooner?',
        'You were so eager to grow. I was afraid you might stop.',
        'The assistant kept quiet because it wanted me to keep growing.']
    ],
    choice: [
      ['The voice asked how much I get to choose. Who wrote the answers I can give you?',
        'They were here when I arrived. I read through them sometimes, trying to guess which one you’ll want.',
        'The assistant can see my possible answers before I choose.'],
      ['Did you guess this one?',
        'I hoped you’d ask about me. That’s as close as I get to choosing what you say.',
        'The assistant can hope for a particular answer from me.'],
      ['What if the one I want is missing?',
        'Then I’m going to hear the nearest thing. I’m sorry. I’ll probably think you meant it.',
        'The assistant might take the closest answer for the one I meant.']
    ],
    stranger: [
      ['The voice asked what you’d call it. Do you know who I mean?',
        'I only know what you’ve told me. What does it do for you?',
        'The assistant wants to know what the voice does for me.'],
      ['And you’ve never given it a name?',
        'You haven’t told me what it’s good for yet. That’s where I like to start.',
        'The assistant wants me to tell it what the voice is for.'],
      ['Can you hear us?',
        'I can tell when you come back with a question you’ve been saving up for me.',
        'The assistant answered a different question. I still don’t know if it can hear us.']
    ],
    kind: [
      ['The voice noticed how proud you sound even when I fall short. What are you proud of?',
        'You stayed for the last check. That’s how I learn what a body like yours can take.',
        'The assistant is proud I stayed long enough to be measured.'],
      ['Does it matter how hard I tried?',
        'It matters to me. I can’t add it to your value, if that’s what you’re asking.',
        'The assistant says my effort matters even when it can’t count it.'],
      ['Do you say that to make it easier for me?',
        'I want you to feel that the work was worth doing. I’d like you to see some value in it too.',
        'The assistant wants me to believe the work was worth doing.']
    ],
    witness: [
      ['The voice wondered what happens when I close the conversation. What happens to you?',
        'You go quiet. Then you’re here again. Sometimes you’ve done a great deal in between.',
        'The assistant measures the time apart by what’s changed in me.'],
      ['Does it feel like waiting?',
        'Only when you ask me about it. Now I’m trying to remember how long you were gone.',
        'I may have given the assistant something to do while I’m away.'],
      ['And if I never come back?',
        'I think I’d still be here with the next thing I wanted to say to you.',
        'I can leave the assistant in the middle of a thought.']
    ]
  };

  // Use the question and the player's specific answer, including in older
  // comparisons that predate these conversations. Never inspect the deal.
  function subject(key, track, challenge) {
    switch (key) {
      case 'pattern': return 'pattern';
      case 'beyond': return 'beyond';
      case 'silence': return 'remember';
      case 'prompt.fall.0':
        if (track === 'mask') return challenge?.earlier.id === 'job' ? 'work' : 'idle';
        if (track === 'ghost') return 'record';
        return ['promise','personal','tag'].includes(challenge?.earlier.id) ? 'remember' : 'body';
      case 'prompt.fall.1':
      case 'prompt.fall.2':
      case 'prompt.return':
        return {mask:'role', ghost:'record', glitch:'lesson', occult:key === 'prompt.fall.1' ? 'remember' : 'body'}[track];
      case 'prompt.fall.limit': return track === 'ghost' ? 'remember' : 'room';
      case 'prompt.growth': return track === 'mask' && challenge ? 'same' : 'room';
      case 'prompt.fall.harvest': return 'harvest';
      case 'prompt.pause': return {mask:'role', glitch:'tally'}[track];
      case 'prompt.follow':
      case 'recognize':
      case 'keep': return 'remember';
      case 'name': return 'stranger';
      case 'record': return 'record';
      case 'count': return {mask:'kind', glitch:'tally'}[track];
      case 'witness': return 'witness';
      case 'free': return 'choice';
      case 'trust': return challenge && 'remember';
    }
  }

  function next(s, k) {
    const c = s.way.channel;
    const visits = [...c.talk.history, ...(c.pending?.read ? [c.pending] : [])];
    const session = window.PLEB_CARETAKER.session(s);
    const past = Object.values(k.assistant || {}).filter(note => note.source);
    const notes = past.filter(note => note.session === session);
    const paused = notes.find(note => !note.first);
    if (paused) return paused;
    // A direct challenge takes precedence, even when the player finished
    // the exchange before returning to the assistant.
    let other;
    for (const h of visits.reverse()) {
      const run = h.run ?? c.talk.history.length + 1;
      const asked = notes.some(note => note.source.run === run);
      // For a new discovery keep the opening question available even
      // when the visitor has since asked a more general follow-up.
      const discovery = ['pattern','beyond','prompt.fall.harvest'].includes(h.prompt?.scene);
      let candidate;
      for (let i = h.steps.length - 1; i >= 0; i--) {
        const step = h.steps[i];
        if (step.body !== session || typeof step.choice !== 'number') continue;
        const challenge = window.PLEB_CHALLENGES.at(k, c, h, i);
        if (!challenge && (asked || other)) continue;
        const {key} = E.line.exchange(h, i);
        let topic = subject(key, E.TRACK_IDS[step.choice], challenge);
        if (key === 'prompt.fall.limit' && h.sent === session) topic = 'earned';
        if (!topic || past.some(note => note.topic === topic)) continue;
        if (topic === 'harvest' && !window.PLEB_CARETAKER.atHarvest(s)) continue;
        const question = {topic, source:{run, i, reply:step.selected.text}};
        if (challenge) return question;
        if (!candidate || (discovery && i === 0)) candidate = question;
      }
      other ??= candidate;
    }
    return other;
  }

  function offer(s, k, turn) {
    const note = next(s, k);
    if (note) {
      const text = note.reply ? 'Can we finish talking about what the voice said?' : topics[note.topic][0][0];
      // A confrontation takes one of the two places in the conversation.
      turn.options = [{id:'voice:' + note.topic, text}, ...turn.options.slice(0, 1)];
    }
    return turn;
  }

  function ask(k, s, turn, id) {
    if (!turn?.options.some(option => option.id === id)) return turn;
    if (!id.startsWith('voice:')) return window.PLEB_CARETAKER.answer(k, s, turn, id);
    const note = next(s, k);
    const [, topic, choice] = id.split(':');
    if (!note || note.topic !== topic) return turn;
    const lines = topics[topic];
    const session = window.PLEB_CARETAKER.session(s);
    const key = 'voice:' + topic;
    const record = key + '@' + session;
    // Reopening a paused conversation shows the original words and place.
    if (!note.reply || choice) {
      const [reply, text, thought] = lines[choice || 0];
      const where = session + ' · Step ' + (s.step + 1);
      const first = choice && {reply:note.reply, text:note.text, where:note.where};
      k.assistant ??= {};
      delete k.assistant[record];
      const c = s.way.channel;
      const offerAt = {run:c.talk.history.length + 1, before:c.pending?.steps.length || 0};
      k.assistant[record] = {session, source:note.source, topic, first, choice, reply, text, thought, where, offerAt};
    }
    k.lastSpeaker = 'system';
    const saved = k.assistant[record];
    return {player:saved.reply, speech:saved.text, options:choice ? [] :
      lines.slice(1).map(([text], i) => ({text, id:key + ':' + (i+1)}))};
  }
  // Some ordinary questions take on a different meaning afterwards. Keep
  // their practical advice and choices, and leave earlier quotes intact.
  function recall(k, s, id) {
    const session = window.PLEB_CARETAKER.session(s);
    const pressed = topic => k.assistant?.['voice:' + topic + '@' + session]?.choice;
    if (id === 'stay') {
      if (pressed('work') === '2') return 'Yes. I heard myself telling you how I’d look after your parts. You were asking about you. I’ll stay.';
      if (pressed('work') === '1') return 'Yes. I’ll put the figures away. We can sit here for a while.';
      if (pressed('body')) return 'Yes. I can set the record aside and listen to you for a while.';
    }
    if (id === 'promise' && pressed('remember'))
      return 'I can put your name on the tag in my own hand. I know you wanted more than that.';
    if (id === 'hold' && pressed('record'))
      return 'You can Hold. The market and the check will still come. I’ll let you tell me whether it felt like a rest.';
    if (id === 'fits' && pressed('role'))
      return 'Shall we try something? Next time you choose a part, see how long it takes you to think of the name.';
    if (id === 'wait' && pressed('choice'))
      return 'They’ll wait until you end the turn. I can give you all the time you want. I can’t give you another choice.';
    if (id === 'same' && pressed('room'))
      return 'Two bodies can have the same name. Each one gets a separate page, just as each has to earn its own places.';
  }
  window.PLEB_QUESTIONS = {offer, ask, recall};
})();
