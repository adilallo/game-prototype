// Pinned questions belong to the assistant. A later body asks about
// the same rule without giving its assistant memories of an earlier run.
(() => {
  // Current question, later question, answer.
  const readings = {
    name: {
      same: [
        'I changed parts and kept my name. What stayed the same?',
        'Could I change parts and still keep my name?',
        'I choose a name for the work I expect from you. As long as I can still expect it, you’re welcome to replace as much of yourself as you like.'
      ],
      changed: [
        'My name changed. When did I stop being the first one?',
        'If my name changes, when do I stop being the first one?',
        'As soon as I have a better idea of what I can rely on you for. I’d hate to keep asking you for the wrong thing.'
      ]
    },
    record: {
      renamed: [
        'My name changed. What happens to the work I did under the old one?',
        'If my name changes, do I lose credit for the work I’ve done?',
        'I keep the work on your record. It helped me choose the new name. I couldn’t very well throw out my reasons.'
      ]
    },
    memory: {
      tag: [
        'My name is on that tag. Would anyone know how I got it?',
        'Could you tell how someone got their name just by reading their tag?',
        'I can read the name and where the body stopped. If you want the whole journey, you’d have to ask while the record is still open.'
      ]
    },
    room: {
      earned: [
        'I earned a {place} place. Why couldn’t I use it?',
        'Can I earn a {place} place that I can’t use?',
        'I can certify that a larger body would work. I can’t enlarge the allowance this body started with. You’ve been very helpful in establishing the difference.'
      ],
      place: [
        'A {place} place opened up. Why did I have to pass first?',
        'Why do I have to pass a test to open a {place} place?',
        'I want to see what you can do with every place you have. Otherwise I might give you room you could have done without.'
      ]
    },
    parts: {
      reserve: [
        'I took a part and my value didn’t move. Why carry it?',
        'Why carry a part if it doesn’t add to my value?',
        'You may need it when something else wears out. I like a spare. I can count on it without having to count it yet.'
      ],
      swap: [
        'I swapped a part out. Does the one I put away still matter?',
        'What good is a part once I’ve swapped it out?',
        'It keeps its condition in reserve. Bring it back into view and I can count it again, provided it still works.'
      ]
    },
    choice: {
      hold: [
        'I held. Why did the check still come?',
        'If I hold, does the check still come?',
        'Of course. Hold tells me you’ve finished choosing. I’d never keep you waiting once you’ve decided to wait.'
      ]
    },
    care: {
      protected: [
        'A part came through the check untouched. Who did that help?',
        'Who benefits when I protect a part from a check?',
        'You get to use it again. I get to count it again. I do love it when our interests coincide.'
      ]
    },
    harm: {
      repair: [
        'I had to mend a part. Why did the bill come to me?',
        'Who pays for the wear a test puts on my parts?',
        'The Clinic takes your Credit. That’s one of the reasons I’m so pleased when you earn some.'
      ],
      broken: [
        'The part broke. Why was its place still full?',
        'Does a broken part still take up a place?',
        'It’s still attached. I leave it a place so you can have it mended. You can also put something else there when you rearrange your parts.'
      ],
      worn: [
        'A part took damage and kept working. Where does the wear show up?',
        'Does a worn part count for less while it still works?',
        'I keep Condition separate from value. A part with one good use left can still have an excellent day.'
      ]
    },
    cost: {
      debtUp: [
        'My Debt went up. How much of my next payout is mine?',
        'Can the Lender take part of my payout?',
        'Once you owe enough, the Lender takes a share before I pay you. It saves you the trouble of handing it back.'
      ],
      debtDown: [
        'My Debt went down. What did I get back?',
        'What do I get back when I reduce my Debt?',
        'A little more room to borrow. Get below the deduction and you can keep your whole payout, too.'
      ],
      loadUp: [
        'My Load went up. When will I feel it?',
        'When does Load start to hurt?',
        'Carry enough into a test and a working part can take damage before your first move. I check for that as soon as you arrive.'
      ],
      loadDown: [
        'My Load went down. What about the damage?',
        'Does reducing Load mend the damage it caused?',
        'It lowers the burden you take into the next test. For damage you’ve already taken, I recommend the Clinic.'
      ],
      offloadUp: [
        'My Offload went up. What do I give up with it?',
        'What am I giving up when I take on Offload?',
        'Enough Offload and you’ll have to make a move before you see the roll and the check. I’ll show you both as soon as you commit.'
      ],
      offloadDown: [
        'I brought my Offload down. Can I see the check again?',
        'Does reducing Offload let me see the check before I act?',
        'Get it low enough before the turn begins and I can show you what’s coming. I do like an informed decision.'
      ]
    },
    test: {
      passed: [
        'I passed. What did that prove?',
        'What does passing actually prove?',
        'That I can ask at least that much of you. I find it very encouraging to have a minimum.'
      ],
      missed: [
        'I missed the target. Did any of the earlier turns count?',
        'If I miss the target, do the earlier turns count for anything?',
        'I keep every turn in the review. I use the last count to decide whether you go on. I’m very thorough about both.'
      ]
    },
    worth: {
      crossing: [
        'My value changed on the way to the next stop. Which number was mine?',
        'Why can my value change between a test and the next stop?',
        'I use the market’s prices for the test. Once you’re through, I can look at the parts again without all that excitement.'
      ],
      reserve: [
        'A working part was left out of the final count. Why?',
        'Can a working part be left out of the final count?',
        'I count what you put in view. If I counted everything you might have used, I’d have to give you credit for all sorts of possibilities.'
      ],
      lost: [
        'I lost value on the last check. Why count me afterwards?',
        'Why is my value measured after the last check?',
        'I need to know how much of your work survives the test. A moment earlier I’d still be guessing.'
      ]
    },
    harvest: {
      taken: [
        'The Harvest took a part. Why help me grow it first?',
        'Why help me grow a part that the Harvest can take?',
        'I want it in the best possible condition when it’s collected. That’s why I’ve taken such an interest in your health.'
      ]
    },
    outside: {
      escaped: [
        'I made it out. Why do I still know my score?',
        'Does the score matter once I’m out?',
        'You’re welcome to keep the figure. I have no further use for it.'
      ]
    }
  };

  function lines(id, kind) {
    return readings[id]?.[id === 'room' ? kind.replace(/\d+$/, '') : kind];
  }

  // Older observations have the original prose only. Never infer a part
  // from the current inventory or try to reconstruct one from that prose.
  function question(id,kind,note,current,script) {
    const [direct, general] = script;
    const part = note.subject;
    if (id === 'room') {
      const place = kind.endsWith('3') ? 'fourth' : 'fifth';
      return (current ? direct : general).replace('{place}',place);
    }
    if (!current) return general;
    if (!part) return direct;
    switch (id + '.' + kind) {
      case 'name.same': return `I put the ${part} in and kept my name. What stayed the same?`;
      case 'name.changed': return `I’m called “${part}” now. When did I stop being the first one?`;
      case 'record.renamed': return `I’m called “${part}” now. What happens to the work I did under the old name?`;
      case 'parts.reserve': return `I took the ${part} and my value didn’t move. Why carry it?`;
      case 'parts.swap': return `I put the ${part} away. Does it still matter?`;
      case 'harm.repair': return `I paid to mend the ${part}. Why did the bill come to me?`;
      case 'harm.broken': return `The ${part} broke. Why was its place still full?`;
      case 'harm.worn': return `The ${part} took damage and kept working. Where does the wear show up?`;
      case 'care.protected': return `The ${part} came through the check untouched. Who did that help?`;
      case 'harvest.taken': return `The Harvest took my ${part}. Why help me grow it first?`;
      case 'worth.reserve': return `My ${part} still worked. Why was it left out of the final count?`;
      case 'worth.lost': return `My ${part} stopped counting in the last check. Why measure me afterwards?`;
      default: return direct;
    }
  }

  function choices(s,k,speaker) {
    if (s.practice || speaker !== 'assistant') return [];
    const session = window.PLEB_CARETAKER.session(s);
    const choices = [];
    for (const key of k.pins || []) {
      if (!key.startsWith('question:')) continue;
      const id = key.slice(9);
      for (const [kind,note] of Object.entries(k.roadNotes?.[id] || {}).reverse()) {
        if (note.answers?.[speaker]) continue;
        const script = lines(id,kind);
        if (!Array.isArray(script)) continue;
        const reply = question(id,kind,note,note.session === session,script);
        choices.push({id,kind,note,reply});
      }
    }
    return choices.sort((a,b) => (b.note.order || 0) - (a.note.order || 0));
  }

  function ask(s,k,speaker,id,kind) {
    const choice = choices(s,k,speaker).find(item => item.id === id && item.kind === kind);
    if (!choice) return;
    const {note,reply} = choice;
    const text = lines(id,kind)[2];
    const where = window.PLEB_CARETAKER.session(s) + ' · Step ' + (s.step + 1);
    (note.answers ??= {})[speaker] = {reply,text,where};
    k.roadOrder = (k.roadOrder || 0) + 1;
    note.order = k.roadOrder;
    k.lastSpeaker = 'road';
    k.lastRoad = id;
    ((k.questionUpdates ??= {})[id] ??= {}).road = true;
    return {id,reply,text};
  }
  // A filed explanation never answers a question in the conversation,
  // changes a pin or claims the player heard the old assistant.
  const facts={
    same:'The two kinds of work the System expects from you still lead.',
    changed:'A leading family left view or another family overtook it by two uses.',
    renamed:'Your earlier work stays on the record when your name changes.',
    tag:'A tag keeps the final inscription and the step where that body stopped.',
    earned:'The larger capacity applies to a future body unless a place opens on this road.',
    place:'You have another place in view. Move a reserve part into it when you arrange.',
    reserve:'Parts in reserve can replace a part in view before the next test.',
    swap:'Parts in reserve normally contribute no Value. Their use history stays with you.',
    hold:'Hold skips the action. The market and check still happen.',
    protected:'Preventing a hit preserves Condition and can keep a part in the count.',
    repair:'The Clinic takes Credit to restore Condition.',
    broken:'A broken part occupies its place until you replace it.',
    worn:'Condition and Value are separate. A part can work until its Condition runs out.',
    passed:'The last check settled before the comparison with the target.',
    missed:'Only the final Value counts. Reaching the target earlier is temporary.',
    crossing:'Production and market changes last for the test. The road uses lasting Value.',
    lost:'A part that breaks on the last check can drop out before the final count.',
    taken:'Harvest measures what remains after collection.',
    escaped:'The remaining Value met the last target. No further assessment is due.'
  };
  function record(s,id,kind,note) {
    const script=lines(id,kind);
    if (!script) return;
    const key=kind.replace(/\d+$/,'');
    const text=id==='cost' ? window.PLEB_CLARITY.rule(s,key.replace(/Up$|Down$/,'')) :
      id==='worth' && key==='reserve' ? 'The test counts working parts in view. Reserve parts normally contribute no Value.' : facts[key];
    if (text) return {question:question(id,kind,note,note.session===window.PLEB_CARETAKER.session(s),script),text};
  }
  window.PLEB_ROAD_TALK = {choices,ask,record};
})();
