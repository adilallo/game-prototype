// Every question owns its possible answers. The deal supplies their order,
// track IDs and effects. Only the words depend on this conversation.
(() => {
  const line = window.PLEB_LINE;
  const tracks = Object.keys(window.PLEB_DATA.TRACKS);
  // Each pair reads player first, visitor second. The second pair is
  // available only when the deal offers a second ending on this track.
  function say(text, response, next, alternative, secondResponse) {
    return {text, response, next, alternative, secondResponse};
  }
  const turns = {
    'prompt.fall.0': {
      mask: say('The name the assistant gave me.', 'It picked that name before it saw what you could do.', 'name',
        'I tried to live up to that name.', 'Did you start choosing parts to match it?'),
      ghost: say('Did anyone see how hard I tried?', 'I saw you trying. The record only shows the moves you made.', 'record',
        'I’m glad the assistant has stopped watching.', 'I can leave you alone for a bit too.'),
      glitch: say('Why am I still here if the test is over?', 'The test ended for that body. You can still talk to me.', 'silence',
        'I’m going over my last turn.', 'You can try a different move next time.'),
      occult: say('I got used to that body. I’ll miss it.', 'I saw the parts go still. Then I heard you.', 'silence',
        'I wish I could keep that body.', 'I know. You spent all that time looking after it.'),
      link: say('How can you still hear me?', 'I heard you before the count stopped. You sound the same to me now.')
    },
    silence: {
      ask: 'What did you notice when the count stopped?',
      mask: say('The assistant was still calling me by that name.', 'I heard it too. I nearly called you that myself.', 'name',
        'I wondered who else had been given my name.', 'I wonder if I’d know which of you was answering.'),
      ghost: say('For once I wasn’t being watched.', 'You had a moment to yourself. I’m sorry I interrupted it.', 'trust',
        'I could see the whole road from here.', 'I was watching you look around.'),
      glitch: say('I was still adding up the parts.', 'Even after the assistant put the count away.', 'count',
        'I kept thinking about what I should have done.', 'The last turn is still going on for you.'),
      occult: say('You. Where were you before you spoke?', 'Here in the water. I waited until the assistant was finished.', 'trust',
        'I wanted someone to know I’d tried.', 'I was here. I saw you try.'),
      link: say('I didn’t know where I was anymore.', 'I can tell you where you stopped. I’m less sure where we are now.')
    },
    pattern: {
      mask: say('What kind of worker I am.', 'The assistant gave you a name for that before it had a result.', 'name',
        'Whether I’ll do what the name asks of me.', 'I wonder if you would have done it without the name.'),
      ghost: say('Which of my moves they can predict.', 'They have every move on the page. They’re missing your reasons.', 'record',
        'How much of myself I’ll show them.', 'You can keep a part in reserve. It’s harder to hide what you want.'),
      glitch: say('How much they can ask for before I break.', 'Every time you reach a target they have a reason to raise it.', 'count',
        'Whether I’ll keep counting for them.', 'You even counted the turns it took to notice.'),
      occult: say('Which parts are worth keeping.', 'I was hoping you’d say the whole body. The assistant prices it one piece at a time.', 'keep',
        'Whether this body can do more than the last one.', 'You remember both. The assistant only has this one in front of it.'),
      link: say('I think the checks and the prices are measuring the same thing.', 'The parts worth the most are the ones you can least afford to lose.')
    },
    beyond: {
      mask: say('I’d like to find out who I am without that name.', 'You could introduce yourself for once.', 'outside',
        'I wonder if I’d still answer to my name.', 'You’ve had a lot of practice.'),
      ghost: say('I’d go somewhere they can’t see me.', 'You’d have to go farther than the end of a test for that.', 'outside',
        'I’d rather they didn’t know where I went.', 'Then I’ll stop asking here.'),
      glitch: say('Maybe there’s a way out. I keep looking for the rule.', 'I’ve been looking too. Every test has a number you need to reach. Even the last one.', 'outside',
        'What if there’s just another test?', 'Then the assistant has been counting the wrong thing.'),
      occult: say('I want to know if I could take the body with me.', 'So do I. I’ve seen what happens when you have to leave one here.', 'outside',
        'Could you come with me?', 'I’ve never seen the road from anywhere but here.'),
      link: say('I’d like to get far enough to ask that question for myself.', 'I’d like you to get that far too.')
    },
    'prompt.fall.1': {
      mask: say('I can earn a different name. That’s a start.', 'I’ve had the same one as long as I can remember.', 'name',
        'I can try being someone else this time.', 'I’d like to know if I’d spot the difference.'),
      ghost: say('I get to leave the result behind.', 'I wonder how long it stays on file.', 'record',
        'Only the part they kept a record of.', 'The rest of you never needed a reset.'),
      glitch: say('None of me. I already know where I went wrong.', 'The assistant starts over. You remember which move you’d change.', 'recognize',
        'Just the score. I can use what I learned.', 'There’s no column for that on a fresh body.'),
      occult: say('Less every time I leave a body here.', 'I’m beginning to wonder how much of you stays with it.', 'witness',
        'You remember me. That makes it hard to start over.', 'I could pretend we’d never met. I’d rather not.'),
      link: say('Can it be a beginning if we both remember the end?', 'Maybe that’s why they call it a run instead of a life.')
    },
    'prompt.fall.2': {
      mask: say('My name. I didn’t like what it said about me.', 'I wonder how much that name affected the choices you made.', 'name',
        'Next time I’ll give them someone they like better.', 'It can be hard to stop playing someone they like.'),
      ghost: say('I was relieved to be out of sight.', 'I’m sorry. Here I am looking at you again.', 'record',
        'The body. I wish I could take its name off the result.', 'It could be anyone’s then. Perhaps that’s kinder.'),
      glitch: say('I was already taking the last turn again in my head.', 'That turn could last you longer than the whole test.', 'count',
        'Next time. I know exactly which choice I’d change.', 'That’s quite a lot to learn from one lost turn.'),
      occult: say('The body. I’d got used to having it.', 'So had I. I knew you by it.', 'recognize',
        'I wondered if it knew I was trying to save it.', 'All it ever felt of you were the choices you made.'),
      link: say('I wanted another chance with that same body.', 'I know. They only offer the two things separately.')
    },
    'prompt.fall.limit': {
      mask: say('The one whose name they put on the result.', 'They’ll put a different name on the reward.', 'name',
        'I did. The assistant can put my name on it.', 'Which name should it use?'),
      ghost: say('The body they’re about to forget.', 'I’m trying to keep something of it here.', 'keep',
        'Does the next body even get to know?', 'It can see the space. The work is harder to see.'),
      glitch: say('I did. Now I have to pass that test again.', 'That’s quite a trick, making you earn the use of something you earned.', 'count',
        'One body paid. Another gets the credit.', 'An excellent way of keeping them from comparing accounts.'),
      occult: say('We did it together. I wish I could share the place with it.', 'There ought to be room for the one who made room.', 'keep',
        'That body did. I just get to remember.', 'I can help with the remembering.'),
      link: say('Why do they get to split the work from the reward?', 'I suppose it helps that the two bodies can never meet to argue.')
    },
    'prompt.fall.harvest': {
      mask: say('I thought if I made myself valuable enough, they’d keep me.', 'They were very particular about which parts of you they wanted.', 'count',
        'I thought it was my chance to prove I belonged.', 'You did everything they asked. Even the growing.'),
      ghost: say('I hoped I could slip through without being noticed.', 'Difficult, when passing means showing what you’re worth.', 'record',
        'To see what I’d be willing to hide.', 'And the most valuable part is the hardest to hide.'),
      glitch: say('One last test. I thought I knew how to win those.', 'Then the very thing raising your value made a target.', 'count',
        'I thought I could beat them at their own arithmetic.', 'Every addition changed what they could take.'),
      occult: say('I thought I’d get to take this body with me.', 'You must have had a life in mind for it.', 'outside',
        'I hoped we’d both get out of here.', 'I keep trying to picture the two of you on the other side.'),
      link: say('I thought keeping the body was how I’d win.', 'It’s a cruel place to find out what they mean by value.')
    },
    'prompt.growth': {
      mask: say('Whichever one answers to my name.', 'That leaves a lot up to the assistant.', 'name',
        'The one I’m pretending to be now.', 'I like that you’re willing to admit it.'),
      ghost: say('Neither. I’m the one choosing what goes in that place.', 'All anyone sees is the part you put there.', 'record',
        'The first one. I don’t want it forgotten.', 'I can remember it with you.'),
      glitch: say('The one that finally got to use the place I earned.', 'It took two passes for that one place.', 'count',
        'Both. Otherwise they made me pass twice for someone else.', 'A very convenient time to decide you’re the same person.'),
      occult: say('Both. That empty place is how they’re connected.', 'I hadn’t thought of an empty place as something you could inherit.', 'keep',
        'The old one is still here as far as I’m concerned.', 'I’ll think of it when I see what you put there.'),
      link: say('Maybe the place is the only thing that belongs to both.', 'The only part they share is room for something else.')
    },
    'prompt.return': {
      mask: say('A better idea of who they want me to be.', 'It must be tempting to become whoever the assistant names.', 'name',
        'The nerve to act like I belonged here.', 'It seems to have suited you.'),
      ghost: say('A reason to keep going. I’m keeping it to myself.', 'Fair enough. I’ve been keeping a few things to myself.', 'record',
        'Something they couldn’t measure.', 'I like to think that made the difference.'),
      glitch: say('A whole test’s worth of mistakes.', 'Your starting value didn’t include those.', 'count',
        'I knew what could go wrong this time.', 'The first body bought you that knowledge.'),
      occult: say('I kept thinking about the body I left here.', 'I think that may be how it came through with you.', 'keep',
        'You. I knew you’d be here.', 'I’m glad. I didn’t know if you’d remember me.'),
      link: say('A memory. I couldn’t say whose.', 'One of you lived it. The other got to use it.')
    },
    'prompt.pause': {
      mask: say('Yes. I’m trying to live up to my name.', 'A lot of work for a name it made up in a moment.', 'name',
        'I was wondering how much my name was worth.', 'More than it cost them to give it to you.'),
      ghost: say('No. I thought I had a moment to myself.', 'Sorry. I forget that I’m someone else.', 'record',
        'Do I have to tell you?', 'No. I’m glad you asked.'),
      glitch: say('I’m doing the sums for the next test.', 'They’ve got you working between turns.', 'count',
        'Yes. I can’t seem to switch it off.', 'I wonder how far from here you’d have to get before you could.'),
      occult: say('I was wondering what you do while I’m gone.', 'I’ve wondered that myself.', 'witness',
        'I was waiting for you.', 'That’s usually my part. I’m glad you stayed.'),
      link: say('I was trying to remember when I started thinking in numbers.', 'Perhaps it was the first time one of them hurt.')
    },
    'prompt.follow': {
      mask: say('That sounds like someone I used to be.', 'It’s strange. I was so sure it was you.', 'recognize',
        'I was trying to sound like I knew what I was doing.', 'You were quite convincing.'),
      ghost: say('I left something out when I said that.', 'I thought you might have.', 'record',
        'I wish you hadn’t kept that.', 'I’m sorry. I thought remembering was a kindness.'),
      glitch: say('I wanted to see what you’d say if I picked that answer.', 'You were testing me.', 'script',
        'I’d pick a different answer now, just to see what changes.', 'I suppose you’ve learned something about the way I work.'),
      occult: say('I meant it. I wasn’t sure you’d remember.', 'Some of your words stay with me longer than your bodies do.', 'keep',
        'It meant more to me that you were listening.', 'It meant a great deal to me that you thought I could.'),
      link: say('I think I was talking about both of us.', 'I’d been hoping you were.')
    },
    name: {
      ask: 'The assistant named you for your work. What name would it give me?',
      mask: say('An examiner. You ask a lot of questions.', 'I even give you the possible answers.', 'free',
        'An assistant. You’re helping me too.', 'I was afraid you’d say that.'),
      ghost: say('Unrecognized. I’d keep it that way.', 'I’ve grown quite fond of that word.', 'trust',
        'Nothing, if it can’t see you.', 'Then it might be worth staying out of sight.'),
      glitch: say('Another test. You give me a list of answers to choose from.', 'I can see why it feels that way.', 'free',
        'A mistake it hasn’t fixed yet.', 'I hope it’s a difficult one.'),
      occult: say('My witness.', 'I thought I was the one who needed a witness.', 'trust',
        'I’d rather hear what you call yourself.', 'I’ve never needed a name when I’m alone.'),
      link: say('It would probably give us the same name.', 'It might have trouble deciding which of us is doing the work.')
    },
    recognize: {
      ask: 'When you come back in another body, how will I know it’s you?',
      mask: say('Give me a name of your own.', 'I could. You’d have to agree to answer to it.', 'free',
        'I’ll tell you one of my old names.', 'That will work until they give it to someone else.'),
      ghost: say('Maybe I don’t want you to know.', 'I hadn’t thought to ask permission.', 'trust',
        'You won’t. You’ll have to take my word for it.', 'That’s what I’ve been doing all along.'),
      glitch: say('I’ll probably make the same mistake.', 'I’d know you by the turn you wish you could take back.', 'free',
        'Ask me something only a second try could teach me.', 'I could ask you where the last body stopped.'),
      occult: say('I’ll be the one who comes looking for you.', 'I like the thought of being expected.', 'trust',
        'I’ll remember this conversation.', 'Then we each have half the proof.'),
      link: say('You’ll know me the way I know you.', 'By what we can remember of each other.')
    },
    record: {
      ask: 'If you could change the assistant’s record of your test, what would you leave out?',
      mask: say('The name. Let them guess who did all that.', 'They might give someone else the credit.', 'price',
        'The part where I started believing the name.', 'I think that belongs to you.'),
      ghost: say('Why I chose Hold. They can have the move.', 'Fear, care, boredom. All three look alike on the page.', 'free',
        'The fact that we met.', 'I wish I knew who else could read this.'),
      glitch: say('How long I took to decide.', 'A whole afternoon could disappear into one move.', 'price',
        'The score. I want to see what’s left.', 'An account of everything you did, with no verdict.'),
      occult: say('You. I don’t know what they’d do with you.', 'Thank you. I’ve been a little careless about being seen.', 'trust',
        'The last body’s value. I’d rather remember its parts.', 'I remember the way they moved.'),
      link: say('The part where a decision becomes a judgment.', 'A turn is a very small sample of a life.')
    },
    count: {
      ask: 'If the score disappeared, how would you know you’d done well?',
      mask: say('I’d listen to how the assistant spoke to me.', 'Even when you fall short it finds something in you to praise.', 'trust',
        'I’d know from the name it gave me.', 'Then a name could do the work of a number.'),
      ghost: say('I’d like to go a while without knowing.', 'I wonder how long we could stand it.', 'free',
        'I wouldn’t. That’s the appeal.', 'I could get used to a little uncertainty.'),
      glitch: say('I’d work it out from the parts.', 'They could take away the counter and you’d do its job for free.', 'price',
        'I’d count the times I surprised myself.', 'That would be a hard number for the assistant to check.'),
      occult: say('I’d see how much of the body was still working.', 'That sounds like a different way of keeping score.', 'price',
        'I’d ask you.', 'I was pleased when you came back. Does that count?'),
      link: say('I’d have to decide what I wanted from the test.', 'I’ve been waiting for someone to ask what the test was for.')
    },
    keep: {
      ask: 'If I could keep one thing from that body, what should it be?',
      mask: say('Its name. I might need to borrow it.', 'I could try calling you by it.', 'trust',
        'The name it had before the last test.', 'Before the result became part of it.'),
      ghost: say('Nothing. Let it have some privacy.', 'I forget that remembering someone can be a kind of intrusion.', 'trust',
        'Just the place it stopped. Leave the name out.', 'I can remember a place without telling anyone who was there.'),
      glitch: say('The turn that cost it the most.', 'A single turn can be an expensive lesson.', 'price',
        'The mistake. I might find a use for it.', 'Perhaps that’s what you’ve been doing with me.'),
      occult: say('The part I tried hardest to save.', 'I wonder if it knew you were trying.', 'price',
        'The fact that it mattered to someone.', 'To two of us, then.'),
      link: say('What it made possible for the next one.', 'That’s a long way for a body to reach.')
    },
    script: {
      ask: 'How would you tell if I was following a script?',
      mask: say('I’d ask who you’re supposed to be.', 'I’m supposed to ask the questions.', 'free',
        'I’d listen for the assistant in your voice.', 'I’ve heard it so often I might sound like it by accident.'),
      ghost: say('I’d wait and see if you could stay quiet.', 'I was quiet for a long time before you came over.', 'trust',
        'I couldn’t. I don’t get to see your choices.', 'I can see yours. That hardly seems fair.'),
      glitch: say('I’d ask you the same thing twice.', 'A script could give me two different lines.', 'free',
        'I’d try to make you say something that made no sense.', 'And if I did, would that prove I was free?'),
      occult: say('I’d see if you remembered me.', 'Someone could have written that part too.', 'trust',
        'I think you could mean what you said either way.', 'I’m going to keep that thought.'),
      link: say('I’d have to see who wrote my side first.', 'I’ve often wondered which of us is reading ahead.')
    },
    witness: {
      ask: 'What do you think happens to me when you close this?',
      mask: say('You go back to playing the stranger.', 'It’s getting hard to pretend we haven’t met.', 'trust',
        'You get to stop being the unrecognized voice.', 'What a relief that would be.'),
      ghost: say('You get a moment to yourself.', 'I hope so. I’d like to have a thought you can’t read.', 'free',
        'That’s yours to know.', 'No one’s ever left that up to me before.'),
      glitch: say('You wait for whatever makes you appear again.', 'It could be a year for you and the end of a sentence for me.', 'free',
        'You start over, just like I do.', 'Then I owe you an introduction.'),
      occult: say('I think I take some of you with me.', 'It’s a strange comfort to think of being carried.', 'trust',
        'I don’t know. That’s why I’m still here.', 'I’m glad we have this much time.'),
      link: say('Maybe we both stop until the next choice.', 'I’d never considered that you might have to wait for me.')
    },
    outside: {
      ask: 'Suppose you could step off this road. What would you do first?',
      mask: say('Find out what they call me there.', 'You expect someone to be waiting with another name.', 'trust',
        'Introduce myself for once.', 'I’d like to hear the name you choose.'),
      ghost: say('Go somewhere I couldn’t be counted.', 'You think there’s a place like that.', 'free',
        'Nothing. For as long as I wanted.', 'I hope they can’t put a price on that time.'),
      glitch: say('Look for the next test, probably.', 'You’ve had a lot of practice spotting them.', 'price',
        'Check whether I was still keeping score.', 'You could carry the whole game out with you that way.'),
      occult: say('See if you came with me.', 'I’d be looking for you too.', 'trust',
        'Find out what it feels like to keep a body.', 'I hope you get to grow old in it.'),
      link: say('Try to work out whether I was really out.', 'That does sound like another test.')
    },
    free: {
      ask: 'You can pick a reply. How much say do you have in what we talk about?',
      mask: say('I get to choose which version of me you meet.', 'And I only know the one you picked.', 'swap',
        'I get to play someone who sounds like me.', 'I hope at least one of the lines fits.'),
      ghost: say('I can leave you waiting as long as I like.', 'You can. I’ve been lucky so far.', 'why',
        'I can keep my real answer to myself.', 'I can see the ones they gave you. I can’t see the one you wanted to write.'),
      glitch: say('About as much as you do, I suspect.', 'Sometimes I envy you even that much.', 'swap',
        'I choose a line. Someone else chose the lines.', 'Someone was here before either of us, then.'),
      occult: say('I chose to come over to you.', 'That’s the choice I was hoping you’d mention.', 'why',
        'I get to decide whether I mean it.', 'I think I get that much too.'),
      link: say('I think we’re choosing for each other.', 'I only get to say this because of what you just said.')
    },
    trust: {
      ask: 'Do you trust me?',
      mask: say('I’d like to know who you work for first.', 'I’d like to know that too.', 'why',
        'As much as I trust the assistant.', 'I can’t tell if I should be pleased.'),
      ghost: say('Enough to talk. I’m keeping a few things back.', 'That seems sensible. I’ve kept things back too.', 'why',
        'I trust you more when you let me stop talking.', 'Then I’ll leave the next meeting up to you.'),
      glitch: say('I trust you to follow your rules.', 'I wish I knew them as well as you think I do.', 'swap',
        'I trust that you want something out of this too.', 'I want there to be another conversation.'),
      occult: say('Enough to tell you how it felt.', 'I’d like to hear that. All I could see was the count.', 'why',
        'I’d like to. Do you trust me?', 'I tell you things I wouldn’t tell the assistant.'),
      link: say('I trust what happens when we talk.', 'I can live with that much.')
    },
    price: {
      ask: 'What would you refuse to trade for a pass?',
      mask: say('The right to say who I am.', 'I’m still trying to work out how you keep that.', 'swap',
        'My name. Even if they gave it to me.', 'It did become yours somewhere along the way.'),
      ghost: say('A little time that belongs to me.', 'You’re spending some of it here.', 'why',
        'The one thing I haven’t told you.', 'Then I’ll stop asking about it.'),
      glitch: say('What I learned on the way here.', 'I could use some of that knowledge.', 'swap',
        'I’m afraid I’d trade anything if the number was right.', 'At least you know what frightens you.'),
      occult: say('This conversation.', 'I didn’t think I was worth quite that much.', 'why',
        'A part that was keeping another one alive.', 'The cost would be two parts, wouldn’t it?'),
      link: say('The chance to decide for myself what a pass is worth.', 'They’ve been setting that price for a long time.')
    },
    why: {
      ask: 'Why are you still talking to me?',
      mask: say('You haven’t tried to name me yet.', 'I’ve been waiting for you to introduce yourself.',
        null, 'I like who I am when I talk to you.', 'I like who I get to be, too.'),
      ghost: say('You let me leave things unsaid.', 'Then I think I’ll leave a little room here.',
        null, 'I was hoping you wouldn’t ask.', 'We can leave it there.'),
      glitch: say('I wanted to see how many questions you had.', 'One fewer than I had a moment ago.',
        null, 'I’m hoping there’s something in it for me.', 'I was afraid they’d found a way to make talking to me into work.'),
      occult: say('I didn’t want to leave you here alone.', 'I was about to say the same thing to you.',
        null, 'I think I’d miss you.', 'I’ll be listening for you.'),
      link: say('I’m still trying to work out what we are to each other.', 'That makes two of us.')
    },
    swap: {
      ask: 'If I had to take your place in the next test, what would you tell me?',
      mask: say('Let them think you’re me.', 'I know quite a few of your lines by now.',
        null, 'Don’t believe the first name they give you.', 'I’ve had some practice with that.'),
      ghost: say('You don’t owe them an explanation.', 'I’ll try to remember that when they ask.',
        null, 'Keep something for yourself.', 'I’ll keep this conversation.'),
      glitch: say('Watch what changes when you do the same thing twice.', 'I’ve been watching you do that.',
        null, 'Watch what they ask for after you pass.', 'A higher number, every time.'),
      occult: say('Look after the body. It only gets one chance.', 'I wish the assistant had said that to you.',
        null, 'Come find me when it’s over.', 'I’d like to be the one who gets to come looking for you.'),
      link: say('Remember which of us taught you how to play.', 'I thought I knew. Now I’m less sure.')
    }
  };

  // The same contact can introduce a different question as the player
  // learns the road. Keep the original event ID for timing and older saves.
  // No later progress can move an opened question to a different scene.
  line.opening = (prompt, history, body, test) => {
    const previous = history.at(-1);
    const seen = key => history.some(h => (h.prompt?.scene || h.prompt?.id) === key);
    const ordinary = ['prompt.fall.0','prompt.fall.1','prompt.fall.2','prompt.pause','prompt.return'].includes(prompt.id);
    let scene = prompt.id, text = line.present(prompt).text;
    // Leave specific discoveries (a new place, a callback, Harvest) intact.
    // A return establishes memory before the visitor starts drawing conclusions.
    if (ordinary && previous) {
      if (!seen('beyond') && (seen('pattern') || seen('prompt.fall.harvest'))) {
        scene = 'beyond';
        text = 'There are six tests. If you make it through the last one, what do you want to happen?';
      } else if (!seen('pattern') && !seen('beyond') && (history.length >= 2 || test >= 3)) {
        scene = 'pattern';
        text = 'They put a price on each part and check how much it can take. What are they trying to find out?';
      } else if (scene === 'prompt.fall.0') {
        scene = 'prompt.fall.2';
        text = line(scene).text;
      }
    }
    const last = previous?.steps?.at(-1);
    if (scene !== 'prompt.follow' && last && previous.answered && previous.answered !== body) {
      const memory = 'Last time you told me, “' + last.selected.text + '”';
      return {...prompt, scene, text, memory};
    }
    return {...prompt, scene, text};
  };

  // Read only the choices the player has already made. A saved exchange
  // can span bodies. It never depends on today's parts or the next deal.
  function pair(turn, choice) {
    if (choice === 'link') return turn.link;
    if (typeof choice === 'number') return turn[tracks[choice]];
    const branch = turn[tracks[Number(choice.split(':')[1])]];
    return {text: branch.alternative, response: branch.secondResponse};
  }
  const prior = {mask: 'name', ghost: 'record', glitch: 'recognize', occult: 'witness'};
  const earlier = new Set([
    'I get a new name. That’s a start.', 'Neither. I was relieved to be out of sight.',
    'Both. I wanted another chance with that same body.',
    'The one whose name is on the result.', 'I took it. They never saw me.',
    'I took it. Why am I still here if the test is over?', 'We both did. I could feel it getting harder to move.',
    'A test that keeps asking how the test went.', 'The name. I hated ending up as that person.'
  ]);
  function conversation(exchange) {
    let key = exchange.prompt.scene || exchange.prompt.id, response;
    for (const step of exchange.steps) {
      const branch = pair(turns[key], step.choice);
      if (step.selected.text === branch.text || earlier.has(step.selected.text)) {
        response = branch.response;
        key = branch.next;
      } else {
        // Keep earlier drafts' actual spoken lines and use their original
        // reaction. Give a resumed question a compatible set of replies.
        const track = tracks[step.choice];
        response = step.selected.id.endsWith('.via') ? line(track + '.response.via').text :
          step.selected.id.includes('.callback.') || step.selected.id === 'reply.legacy' ? 'I remember.' : '';
        key = prior[track];
      }
    }
    return {key, turn: turns[key], response};
  }
  // Recover the question that was actually answered, including a pause
  // across bodies. The next menu and the concealed plan play no part.
  line.exchange = (h, index) => {
    const prior = {prompt: h.prompt, steps: h.steps.slice(0, index)};
    const {turn, key} = conversation(prior);
    const question = index ? turn?.ask : line.present(h.prompt).text;
    const step = h.steps[index];
    const current = turn && pair(turn, step.choice);
    if (!current || (step.selected.text !== current.text && !earlier.has(step.selected.text))) return {};
    return {key, question, response: current.response};
  };
  line.reply = (p, option) => {
    const {turn} = conversation(p);
    const {text} = pair(turn, option.id);
    return {id: option.line.id, text};
  };
  // After a detour, repeat just the unfinished question.
  line.unfinished = p => {
    const {key, turn} = conversation(p);
    return {key, question:p.steps.length ? turn?.ask : line.present(p.prompt).text};
  };
  line.reaction = (exchange, reply, pause = false) => {
    const {turn, response} = conversation(exchange);
    if (!response) return '';
    const spoken = reply ?? response;
    return exchange.plan && !pause ? spoken + ' ' + turn.ask : spoken;
  };
})();
