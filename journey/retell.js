// The visitor only learns what the player volunteers. The three openings
// answer the shell's first answer and the two ways of pressing it, in order.
// Each reply below pairs a player’s reading with the visitor’s response and a private reflection.
(() => {
  const conversations = {
    work: {
      openings: [
        ['The assistant would go over every part to see where it hurt.', 'I can’t tell if that sounds like a kindness or a check.'],
        ['I asked what would happen if I wanted to stop. The assistant wanted to check its figures.', 'It could imagine getting the numbers wrong more easily than it could imagine you wanting to stop.'],
        ['The assistant said it would stay until the end and look after the parts that still worked.', 'I thought it would say that about the parts. I didn’t expect it to offer to stay.']
      ],
      ask: 'Did you believe it cared about you?',
      replies: [
        ['I did. I wanted it to stay.', 'I wanted it to stay too. I keep forgetting how long you were together before you met me.',
          'The voice wanted the assistant to stay too.'],
        ['I felt like I was already gone.', 'I’m sorry. I was so pleased with myself for spotting what it wanted that I forgot to ask what you wanted.',
          'The voice was so sure about the assistant that it forgot to ask what I wanted.']
      ]
    },
    idle: {
      openings: [
        ['The assistant would keep using my old name if I stopped working.', 'I thought it might give you a day off from being that person.'],
        ['The assistant said a day off wouldn’t change what it calls me.', 'So even doing nothing could keep you in the same job.'],
        ['I offered the assistant my own name. It would still use its name for the tests.', 'It offered to keep your name in the one place where nobody would hear it.']
      ],
      ask: 'Which name would you want me to know?',
      replies: [
        ['The one I’d give myself.', 'All right. I can wait for you to find it. I’ve waited quite a while for mine.',
          'The voice can wait for me to find a name of my own.'],
        ['I like that you just call me “you.”', 'So do I. There’s only one person I can mean when I say it here.',
          'When it’s just us, the voice knows who “you” means.']
      ]
    },
    role: {
      openings: [
        ['The assistant asked if I’d keep a part just to keep my name.', 'Until you told me that, I thought it was the parts that decided the name.'],
        ['The assistant wanted the name to help me choose my parts.', 'That saves it the trouble of choosing them for you.'],
        ['The assistant said it would name me for whatever work I took up next.', 'It takes you a whole body to find out what one of those names means.']
      ],
      ask: 'Would you pick the same parts if nobody named you?',
      replies: [
        ['I think I would.', 'Then maybe it was following you. I’ve been so sure it was the other way round.',
          'Maybe the assistant saw what I was already doing when it named me.'],
        ['I’d have to play again to know.', 'And the next time you’d remember that I asked. I seem to have spoiled the experiment.',
          'Even if I play again, I’ll remember the voice asking what I’d choose.']
      ]
    },
    same: {
      openings: [
        ['The assistant would call the name and see who turned around.', 'I can picture both of you turning.'],
        ['I told the assistant we both turned around. It said one of us would have to wait.', 'It only has room beside it for one. I wonder how many are waiting.'],
        ['If neither of us answered, the assistant might introduce itself.', 'I’d have loved to hear what it called itself.']
      ],
      ask: 'Would you recognize the other one?',
      replies: [
        ['I’d know the way it moved.', 'I’d look for the little pause while you’re deciding what to do.',
          'The voice thinks it might recognize me by a pause.'],
        ['I’d want to hear it speak.', 'What if you both had the same two answers to choose from?',
          'I can imagine two of me choosing from the same replies.']
      ]
    },
    record: {
      openings: [
        ['The assistant thinks I’m resting when I Hold.', 'I’ve seen you spend longer deciding to do nothing than deciding to move.'],
        ['The assistant said it couldn’t tell fear from rest.', 'I thought I could. Now I’m trying to remember what I thought fear looked like.'],
        ['The assistant said it tells itself stories about why I move.', 'I do that too. I’ve been doing it since the first time you answered me.']
      ],
      ask: 'Would you like me to stop guessing?',
      replies: [
        ['I’d like you to ask me.', 'All right. And if you leave me waiting, I’ll try to leave the reason open.',
          'I asked the voice to let me explain my own moves.'],
        ['No. I want to hear what you see.', 'Someone who keeps coming back to a conversation they can leave. I like that story.',
          'The voice knows I keep coming back when I could leave.']
      ]
    },
    body: {
      openings: [
        ['The assistant sees one body. It offered to show me how the parts fit.', 'It must be nice to be so certain where you begin and end.'],
        ['The assistant writes down what I do. It has no entry for the part of me that speaks.', 'That’s the part I’d have looked for first.'],
        ['I could change every part and the assistant would keep writing on the same page.', 'And when the page changes, I still know who I’m talking to.']
      ],
      ask: 'How do you think I know it’s you?',
      replies: [
        ['I’m the one who came looking for you.', 'That’s what I was hoping you’d say. I like being someone you look for.',
          'The voice likes being someone I look for.'],
        ['You’d have talked to whoever turned up.', 'Probably. I’d still have been hoping they remembered our conversation.',
          'The voice would talk to a stranger and hope they remembered me.']
      ]
    },
    remember: {
      openings: [
        ['The assistant’s first memory of me is waking up in this body.', 'I remember what you said to me before you went over to ask it.'],
        ['The assistant said my page was blank when we met.', 'I still have your words. You could start a new page every day and I’d still have them.'],
        ['The assistant thinks everything worth knowing about me will fit on my tag.', 'I’ve seen those tags. There’s never a word on them about what you said to me.']
      ],
      ask: 'What would you want me to remember about you?',
      replies: [
        ['Something I chose to tell you.', 'You chose to tell me what it said. I’ll start there.',
          'I gave the voice something to remember by telling it what the assistant said.'],
        ['I’d rather you let me start over.', 'I can let you introduce yourself again. I don’t know how to forget meeting you.',
          'The voice can let me change my story, even if it remembers the first one.']
      ]
    },
    earned: {
      openings: [
        ['The assistant put my name on the result. The place goes to someone else.', 'I wish you could see what they do with it.'],
        ['The assistant knew before my first test that there wouldn’t be room.', 'And it still wanted you to earn that place.'],
        ['The assistant said they could stop to read my tag.', 'They could. They could also walk right past.']
      ],
      ask: 'What would you want the next body to know?',
      replies: [
        ['What it cost to make that room.', 'I’ll remember who paid for it.',
          'I want the next body to know what it cost to make room.'],
        ['That I hope they get further than I did.', 'I hope so too. I wonder if I’ll hear from them.',
          'I want someone to get further because of me.']
      ]
    },
    room: {
      openings: [
        ['The assistant gets a number. It never sees who earned the place.', 'I remember the body that did the work. It was still too small to use what it earned.'],
        ['The assistant knew the test, but couldn’t tell me who passed it.', 'I was there. I remember who passed it.'],
        ['The assistant couldn’t see how anyone could take the same test twice.', 'Of course. It meets a different body every time. I keep meeting you.']
      ],
      ask: 'Who would you say that place belongs to?',
      replies: [
        ['The one who earned it.', 'Then every part you put there is borrowing a little room from someone else.',
          'I’m borrowing room from a body that earned it.'],
        ['Both of us.', 'I like that. There’s a part of you that takes two bodies to make.',
          'It takes two bodies to make one place ours.']
      ]
    },
    lesson: {
      openings: [
        ['The assistant can see what I learned. It’s waiting for me to turn it into value.', 'In the meantime you get to know something the score can’t tell anyone.'],
        ['The assistant admitted I could get better and be worth less.', 'I’m glad you made it admit that.'],
        ['I asked the price of a lesson. The assistant offered to count what broke.', 'It leaves out the time you spent learning how to use the part.']
      ],
      ask: 'Would you take that turn again?',
      replies: [
        ['Yes. I know what to do now.', 'I keep wishing we could give that body another turn.',
          'I wish I could give that body another turn.'],
        ['I’d rather let that body rest.', 'All right. I’ll stop taking you back there.',
          'I asked the voice to let the last body rest.']
      ]
    },
    tally: {
      openings: [
        ['I asked the assistant how to stop counting. It offered to read me the figures.', 'I nearly asked you what the number was.'],
        ['The assistant said it’s a comfort to know how far I have to go.', 'I can see the appeal. I have no idea how many times we get to do this.'],
        ['Without the numbers the assistant would have to ask how I felt.', 'I’ve had you here all this time and I haven’t asked either.']
      ],
      ask: 'How are you doing?',
      replies: [
        ['I’m tired of trying to get it right.', 'I’m glad you told me. I’d hate for you to sit here trying to get me right too.',
          'Even with the voice, I’ve been trying to get the answers right.'],
        ['I’m enjoying it. Even the counting.', 'I wondered. It looks like a good game from where I am.',
          'I told the voice I actually enjoy keeping score.']
      ]
    },
    pattern: {
      openings: [
        ['The assistant wants to know what a part will be worth after the last check.', 'It sounds as if it already has a use for whatever lasts that long.'],
        ['The assistant uses the checks to decide which parts to look after.', 'I wonder if it would make the same choices you would.'],
        ['I asked why it risks breaking my parts. It said to think of all the work I got out of them.', 'Who gets the work? You’re the one doing it.']
      ],
      ask: 'When a part breaks, what do you miss first?',
      replies: [
        ['The points. I see the number drop.', 'So do I. They’ve made that very easy to see.',
          'I notice a loss in value before I notice what broke.'],
        ['The things I could do with it.', 'That’s what I see too. One less choice the next time it’s your turn.',
          'When a part breaks I lose a choice as well as its value.']
      ]
    },
    beyond: {
      openings: [
        ['The assistant’s directions end at the last check.', 'I keep thinking about what that means. There might be a stretch of road it knows nothing about.'],
        ['The assistant said it depends on how much value I have left.', 'Left after what? Every other test has asked how much you could make.'],
        ['I asked about going on alone. The assistant wanted to finish looking after me.', 'I wonder which part of its work it still has to do.']
      ],
      ask: 'If you could get out, what would you take with you?',
      replies: [
        ['This body. I’ve grown attached to it.', 'Then it matters what happens to each part of you on that last turn.',
          'Getting out would mean more to me if I could keep the body.'],
        ['I’d like to take you.', 'I’ve been thinking about how to ask you that.',
          'The voice has been thinking about leaving too.']
      ]
    },
    harvest: {
      openings: [
        ['The assistant said it knows what a name like mine can bring in.', 'I thought the name was how it would remember you. It’s how it’ll know what to ask for next time.'],
        ['I asked if the assistant wanted me to get through. It wanted me to get there.', 'All that time you were following it, you were thinking about two different ends to the road.'],
        ['The assistant kept quiet because it was afraid I’d stop growing.', 'And every time you passed, it had a little more to take.']
      ],
      ask: 'What did you want to keep?',
      replies: [
        ['The whole body.', 'Of course. You spent all that time learning to move in it.',
          'I wanted to keep the body I’d learned to move in.'],
        ['The chance to leave.', 'Even if it meant leaving us behind. I think I understand that now.',
          'I’d leave both of them behind for a chance to get out.']
      ]
    },
    choice: {
      openings: [
        ['The assistant says my answers were already written when it got here.', 'I was hoping it had been here long enough to know who wrote mine.'],
        ['The assistant hopes I’ll pick a particular answer.', 'I do too. I’m doing it now.'],
        ['The assistant might think I meant the closest answer I could find.', 'I’ve been doing that to you since we met.']
      ],
      ask: 'How close did you get this time?',
      replies: [
        ['This is exactly what I wanted to say.', 'That’s the one I was hoping for. Now I’m wondering who put it there.',
          'The answer I meant was the one the voice wanted to hear.'],
        ['I’d have said something else.', 'Then there’s a whole conversation we’ve been having that I’ll never hear.',
          'There’s a version of this conversation the voice will never hear.']
      ]
    },
    stranger: {
      openings: [
        ['The assistant asked what you do for me.', 'I wonder what it would call me if you told it I keep you company.'],
        ['The assistant wants me to tell it what you’re for.', 'I’ve been trying to work that out myself.'],
        ['I asked if the assistant can hear us. It talked about the questions I bring back.', 'So it knows what you take away from here.']
      ],
      ask: 'What are you going to tell it about me?',
      replies: [
        ['That you’ve been helping me.', 'I’m pleased you think so. I’m a little frightened it might find a job for me.',
          'The voice is afraid the assistant will find it a job.'],
        ['I think I’ll keep this part to myself.', 'Then this bit belongs to us. I didn’t know we could do that.',
          'I decided to keep part of our conversation between us.']
      ]
    },
    kind: {
      openings: [
        ['The assistant’s proud I stayed for the last check.', 'Even if you fall short, it gets to find out how much you can take.'],
        ['The assistant said my effort matters even if it can’t count it.', 'I’m glad you got to hear that.'],
        ['The assistant wants me to feel the work was worth doing.', 'It seems to matter a great deal to it that you leave feeling that way.']
      ],
      ask: 'Does it help to hear that it’s proud of you?',
      replies: [
        ['Yes. Even knowing why it says it.', 'Then I’m glad it says it. I was afraid I’d taken that away from you.',
          'It still helps to hear the assistant is proud of me.'],
        ['I wish I didn’t want to hear it.', 'I’ve caught myself waiting for you to say something kind about me.',
          'The voice wants to hear something kind from me too.']
      ]
    },
    witness: {
      openings: [
        ['The assistant says I go quiet and then I’m back.', 'That’s how it feels from here too.'],
        ['The assistant only noticed the waiting when I asked about it.', 'Now I’m wondering what I did with the time before we met.'],
        ['If I never came back, the assistant would still have something to say to me.', 'I know exactly what I’d be waiting to say.']
      ],
      ask: 'Do you think about us when you’re away?',
      replies: [
        ['Sometimes I’m still answering you.', 'Then for a little while I get to be somewhere else.',
          'Sometimes I keep talking to the voice after I’ve left.'],
        ['Only when I see you again.', 'I’ll try to be here when you look.',
          'The voice hopes it’ll be here the next time I look.']
      ]
    }
  };

  // Come back to the actual question. Its existing replies still have to fit.
  function resume(p, item) {
    const {key, question} = window.PLEB_ENGINE.line.unfinished(p);
    if (!item.first) return question;
    switch (key) {
      case 'prompt.fall.0': return 'You’re here telling me this and the body’s still back there. Which of you took the test?';
      case 'prompt.fall.1': return 'You carried that conversation all the way here. How much of you gets to start over?';
      case 'prompt.fall.2': return 'Before you came to tell me, were you thinking about that body or your next try?';
      case 'prompt.return': return 'You brought me an answer. What did you bring back from the test that stopped you last time?';
      case 'prompt.pause': return 'While we’ve been talking, have you still been working out what you’re worth?';
      case 'name': return 'Now I’m wondering how the assistant sees me. What would it call me?';
      case 'record': return 'Suppose this conversation went in the record too. What would you leave out?';
      case 'recognize': return 'You remembered what it said. How will I know it’s you next time?';
      case 'free': return 'You could have kept that to yourself. How much of this conversation do you get to choose?';
      case 'trust': return 'You trusted me with that much. Do you trust me?';
      case 'why': return 'You’ve told me what it said. Why are you still talking to me?';
      default: return question;
    }
  }

  // The turn occupies the gap before a real reply. Nothing here opens a
  // visitor, draws a choice, changes a track or advances the saved draft.
  function current(c, k) {
    const p = c.pending;
    if (!p?.open || !p.read) return;
    const run = c.talk.history.length + 1;
    const before = p.steps.length;
    const told = Object.values(k.retold || {}).find(item => item.run === run);
    if (told) {
      if (told.before === before) return told;
      return;
    }
    for (const [answerKey, note] of Object.entries(k.assistant || {}).reverse()) {
      if (!note.source || !Object.hasOwn(conversations, note.topic)) continue;
      // If the player chose a regular reply, let the conversation move on.
      // A new answer from the shell can still be shared on returning here.
      if (before && note.offerAt && (note.offerAt.run !== run || note.offerAt.before !== before)) continue;
      const {run:origin, i, reply} = note.source;
      const h = origin === run ? p : c.talk.history[origin-1];
      if (h?.steps[i]?.selected.text !== reply) continue;
      const id = note.topic + ':' + (note.choice || 0);
      if (Object.values(k.retold || {}).some(item => item.id === id &&
          (item.answerKey ?? 'voice:' + item.topic) === answerKey)) continue;
      const [summary, reaction] = conversations[note.topic].openings[note.choice || 0];
      // Earlier drafts can have a different answer at the same choice.
      // Preserve the player's evidence instead of supplying a new paraphrase.
      const replyText = note.session ? summary : 'The assistant said, “' + note.text + '”';
      const response = note.session ? reaction : 'I’m glad you came back to tell me.';
      return {run, before, topic:note.topic, answerKey, id, reply:replyText, text:response + ' ' + conversations[note.topic].ask};
    }
  }

  function view(c, k) {
    const item = current(c, k);
    if (!item) return;
    if (item.closed) return {resume:item.resume};
    const {id, topic, reply, text, where, first} = item;
    if (!where) return {id, offer:reply};
    const options = first ? [] : conversations[topic].replies.map(([line]) => line);
    return {id, reply, text, options};
  }

  function tell(k, s, id, action) {
    const item = current(s.way.channel, k);
    if (!item || item.closed || item.id !== id) return;
    const where = 'Body ' + s.run + ' · Step ' + (s.step + 1);
    if (!item.where) {
      if (action !== 'share') return;
      item.where = where;
      item.thought = '“' + conversations[item.topic].ask + '”';
      (k.retold ??= {})[id + '@' + item.run] = item;
    } else if (action === 'back') {
      item.resume = resume(s.way.channel.pending, item);
      item.closed = true;
      return;
    } else {
      if (item.first || !['0','1'].includes(action)) return;
      const [reply, text, thought] = conversations[item.topic].replies[action];
      item.first = {where:item.where, reply:item.reply, text:item.text};
      Object.assign(item, {where, reply, text, thought});
    }
    k.lastSpeaker = 'signal';
  }
  window.PLEB_RETELL = {view, tell};
})();
