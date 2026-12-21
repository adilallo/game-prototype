// A specific answer can make the visitor question a statement the player
// actually heard. Keep the next question, available replies and scoring intact.
(() => {
  const E = window.PLEB_ENGINE;
  // [earlier lines, visitor response, player's reflection]. The key is the
  // question answered, then the chosen track. Alternate endings have other words.
  const readings = {
    'prompt.fall.0': {
      mask: [
        ['job', 'The assistant named you for the work it expected. Would it still look after you if you stopped working?', 'Do I have to earn the right to be looked after?'],
        ['name fits different designation', 'It named you before you did any work. Do you think it expected you to live up to that name?', 'Would I still have that name on a day I did nothing?']
      ],
      ghost: [
        ['job name designation', 'The assistant recorded your moves. Did it ask why you made them?', 'The assistant can name my work. Can it see who did it?']
      ],
      glitch: [
        ['promise personal tag', 'You asked the assistant to remember you. It offered to write down your name. I want to know what it left out.', 'Did it ever say it would remember me?'],
        ['stay fall.initial', 'The assistant finished counting your parts. It didn’t count the person who’s still here talking to me.', 'What did the assistant leave out of its last count?']
      ],
      occult: [
        ['care stay fall.initial', 'The assistant was watching for damage. I wonder if it knew what that felt like from where you were.', 'Could it see how hard I was trying to keep moving?']
      ]
    },
    'prompt.fall.1': {
      mask: [['name job fits different designation', 'A new name. I wonder how often the assistant can call the same work a fresh start.', 'How much changes when the assistant changes my name?']],
      glitch: [['count goal passed', 'A new body with an experienced player. The assistant starts the count over. You don’t.', 'What did I bring back that the assistant can’t count?']],
      occult: [['promise personal back', 'I remember you. At the start of each run the assistant has to find out who you are all over again.', 'How can the voice recognize me when the assistant can’t?']]
    },
    'prompt.fall.2': {
      mask: [['name fits job designation', 'The assistant picked a name in a moment. You had to spend a whole test being that person.', 'Did I have to become the person it named?']],
      occult: [['promise stay replace', 'So had I. The assistant can finish a record in a moment. It’s taking me longer to say goodbye.', 'What does the voice keep that won’t fit on the tag?']]
    },
    'prompt.fall.limit': {
      glitch: [['future again places qualify.4 qualify.5', 'Your name goes on the tag. Only the extra room goes to the next body.', 'If I earned the place, why do I have to earn its use again?']],
      ghost: [['promise back', 'The assistant will put a name on the tag. I’ll remember what it took to earn that place.', 'Who remembers the work behind the extra place?']]
    },
    'prompt.growth': {
      glitch: [['future again places growth.4 growth.5', 'Two passes for one place. The assistant makes it sound like a gift.', 'Who paid for the room the assistant opened?']],
      mask: [['same name designation', 'That leaves a lot up to the assistant. It can get either body to answer to a name.', 'Does answering to the same name make us the same person?']]
    },
    'prompt.return': {
      mask: [['fits name job', 'It must be tempting to become whoever the assistant names. Then it gets to say it knew you all along.', 'Did the assistant recognize me or teach me who to be?']],
      glitch: [['count goal passed', 'Your starting value didn’t include those. The assistant left out the very thing that got you through.', 'What did the count miss about the way I passed?']]
    },
    'prompt.pause': {
      glitch: [['rest hold wait', 'The assistant said you could rest. Here you are doing the sums between turns.', 'When I Hold, do I ever stop working?']],
      mask: [['job fits name designation', 'A lot of work for a name the assistant made up in a moment.', 'How much work am I doing just to fit my name?']]
    },
    'prompt.fall.harvest': {
      mask: [['collection harvest enough tip.harvest more grow job name designation', 'I think they did keep you. They kept the name, how the parts fit together and what they could get for them.', 'Could they make another me from what they kept?']],
      glitch: [['enough goal count tip.harvest', 'All that value the assistant wanted you to build up. It made a very good target.', 'Why did the assistant help me make a target of myself?']]
    },
    count: {
      mask: [['care more stay', 'The assistant can sound so proud of you, even when it’s writing down how far short you fell.', 'Would the assistant sound just as kind if it were saying goodbye?']],
      glitch: [['count goal passed', 'They could take away the counter and you’d do the assistant’s job for free.', 'When did I start doing the count for the assistant?']]
    },
    record: {
      ghost: [['rest hold wait', 'The assistant sees a rest. Fear, care, boredom. All three look alike on the page.', 'Can the assistant tell why I chose Hold?']]
    },
    free: {
      ghost: [['wait rest hold', 'You can. The assistant gives you time to decide too. Neither of us lets you write the choices.', 'I can choose when to answer. Who chose the answers?']],
      glitch: [['wait route', 'Sometimes I envy you even that much. The assistant lets you choose from a list someone else wrote.', 'How much of the choice was made before I saw it?']]
    },
    trust: {
      occult: [['promise personal tag', 'You asked it to remember you. It offered to leave a record. I remember the question.', 'Who remembers what I asked for?']]
    }
  };

  const relevant = new Set(Object.values(readings).flatMap(turn =>
    Object.values(turn).flatMap(options => options.flatMap(([ids]) => ids.split(' ')))));

  function heard(k, s, id, text, reply) {
    if (!relevant.has(id) || (s.name.own && ['name','different','designation'].includes(id))) return;
    const c = s.way.channel;
    const body = 'Body ' + s.run + (c.attempt > 1 ? ' · attempt ' + c.attempt : '');
    // One candidate per line, never a second message log. A later answer
    // can replace this candidate without changing an existing comparison.
    const heard = k.heard ??= {};
    k.heardOrder = (k.heardOrder || 0) + 1;
    delete heard[id];
    heard[id] = {id, text, reply, body, step: s.step + 1, order: k.heardOrder,
      after: c.transcript.filter(m => m.you).length};
  }

  function respond(k, s) {
    const c = s.way.channel;
    const h = c.pending || c.talk.history.at(-1);
    const run = h.run ?? c.talk.history.length + 1;
    // At most one challenge per encounter. Save the exact pair once, on
    // reply, so neither a reload nor a later assistant visit changes it.
    if (!k.heard || k.challenges?.[run]) return;
    const i = h.steps.length - 1;
    const step = h.steps[i];
    if (typeof step.choice !== 'number') return;
    const {key} = E.line.exchange(h, i);
    const options = readings[key]?.[E.TRACK_IDS[step.choice]];
    if (!options) return;
    for (const [ids, response, thought] of options) {
      const earlier = Object.values(k.heard).findLast(entry => ids.split(' ').includes(entry.id));
      if (!earlier) continue;
      (k.challenges ??= {})[run] = {i, earlier, response, thought, reply:step.selected.text};
      delete k.heard[earlier.id];
      break;
    }
  }

  function at(k, c, h, i) {
    const item = k?.challenges?.[h.run ?? c.talk.history.length + 1];
    if (item?.i === i && item.reply === h.steps[i]?.selected.text) return item;
  }

  window.PLEB_CHALLENGES = {heard, respond, at};
})();
