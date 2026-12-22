// Only public names, notices, opened questions and chosen replies belong here.
// The engine still owns the deal, reply menus, assignments and timing.
(() => {
  const E = window.PLEB_ENGINE;
  const spoken = window.PLEB_ASSISTANT_TEXT;
  const challenges = window.PLEB_CHALLENGES;
  const topic = (i) => E.line(E.TRACK_IDS[i] + '.topic').text;
  const titles = {
    'tip.intro': 'First impression',
    'tip.big': 'First pass',
    'tip.harvest': 'Before Harvest',
    'qualify.4': 'Fourth place',
    'qualify.5': 'Fifth place',
    'growth.4': 'Fourth place opened',
    'growth.5': 'Fifth place opened',
    'fall.initial': 'Release',
    fall: 'Release'
  };
  // The response follows the chosen line, including alternate endings.
  // A connection has no ending of its own. Read the two ideas together.
  const connections = {
    'ghost+mask': 'A false name and a blank space. Which would make them more curious about you?',
    'glitch+mask': 'They can count the same work twice. Why couldn’t they count the same person twice?',
    'mask+occult': 'When two parts work as one, the assistant runs their words together. Is that how a person starts?',
    'ghost+glitch': 'I wonder how many mistakes they miss because the total comes out right.',
    'ghost+occult': 'I know you’re here because you answer me. How do you know I’m here?',
    'glitch+occult': 'When one part keeps another working, whose work goes into the total?'
  };
  function answer(h) {
    const reaction = E.line.reaction(h);
    if (reaction) return reaction;
    if (h.link) return connections[h.link.pair.map(t => E.TRACK_IDS[t]).sort().join('+')];
    return E.line(E.TRACK_IDS[h.next] + '.response.' + h.node).text;
  }
  function opening(p) {
    // An old unchosen opening may still ask the previous draft's question.
    if (!p.steps.length && p.prompt.scene === 'prompt.fall.0') return E.line(p.prompt.scene).text;
    return E.line.present(p.prompt).text;
  }
  // The first meeting gets one reply. Keep later visits to two at most.
  // Store the break in the notebook, leaving the deal and its menu intact.
  function moment(s) {
    return [window.PLEB_CARETAKER.session(s), s.step, s.over?.kind || (s.test?.result ? 'result' : '')].join('/');
  }
  function respond(k, s) {
    challenges.respond(k,s);
    const c = s.way.channel;
    const run = c.talk.history.length + 1;
    const before = c.pending?.steps.length;
    if (before && before % 2 === (run === 1 ? 1 : 0))
      k.voicePause = {run, before, where:moment(s)};
    else delete k.voicePause;
  }
  function atBreak(c, k) {
    const mark = k.voicePause;
    return mark && mark.run === c.talk.history.length + 1 && mark.before === c.pending?.steps.length;
  }
  function paused(s, k) {
    return !s.way.channel.connected && !!atBreak(s.way.channel,k) && k.voicePause.where === moment(s);
  }
  // A change in equipment is visible on the body. Leave its explanation
  // for the player to request, including on saves with a pending swap.
  const rearranged = s => ['swap','show'].includes((s.stop || s.test)?.recent?.type);
  function announceName(s) {
    return s.renaming && !rearranged(s) && !s.renaming.reserved && !s.renaming.incoming;
  }
  function prompt(c, k, challenge, resting) {
    const p = c.pending;
    if (!p.steps.length) return opening(p);
    if (!resting && atBreak(c,k)) return E.line.unfinished(p).question;
    return E.line.reaction(p, challenge?.response, resting) || 'I remember that answer. Would you say it again?';
  }
  function recalled(c, p) {
    if (!p?.reference) return;
    const past = c.talk.history.find(h => h.run === p.reference.exchange);
    return past?.steps[past.route.indexOf(p.reference.track)];
  }
  function waiting(s) {
    return s.way.channel.assistant.slice(s.noticesSeen || 0).findLast(m => Object.hasOwn(titles, m.id));
  }
  function acknowledge(s, k, turn) {
    const change = window.PLEB_CARETAKER.renaming(s);
    if (!change || turn.player) return turn;
    turn.renamed = true;
    if (turn.recap) turn.appraisal = change.text;
    else turn.speech = change.text;
    // At Harvest the voice follows up on what was actually collected.
    if (!turn.collected && !s.over?.win) challenges.heard(k, s, 'designation', change.text);
    // Keep the most recent explanation beside the player's own questions.
    // Hearing it doesn't use up a question about the new title.
    k.assistant ??= {};
    delete k.assistant.renaming;
    k.assistant.renaming = {id:'renaming', text:change.text,
      where:window.PLEB_CARETAKER.session(s) + ' · Step ' + (s.renaming.step + 1),
      thought:`The assistant changed my name from ${change.before} to ${change.after}.`};
    k.lastSpeaker = 'system';
    return turn;
  }
  function greet(s, k) {
    if (s.over?.win) return acknowledge(s, k, {
      speech:[window.PLEB_CARETAKER.collection(s), 'I’ve counted twice. There’s still enough of you left. I have to let you go.'].filter(Boolean).join(' '),
      recap:true, options:[]
    });
    const notice = waiting(s);
    const receipt = s.over?.kind === 'fall' && window.PLEB_CARETAKER.collection(s);
    const turn = window.PLEB_CARETAKER.open(s, k, notice);
    // Queued notices are not evidence that the player heard the assistant.
    const recap = s.test?.result || s.over?.kind === 'fall';
    if ((recap || !s.renaming) && !receipt && notice && turn.speech === spoken(notice.text))
      challenges.heard(k, s, notice.id, turn.speech);
    const title = E.nameTag(s).title;
    if (recap) {
      turn.recap = true;
      if (!turn.player) {
        turn.collected = Boolean(receipt);
        turn.speech = window.PLEB_CARETAKER.recap(s, turn.speech, receipt);
        if (receipt) challenges.heard(k,s,'collection',receipt);
      }
    }
    if (announceName(s)) acknowledge(s, k, turn);
    else if (!turn.player && !receipt && title && !rearranged(s)) challenges.heard(k, s, 'designation', 'I call you ' + title + '.');
    return turn;
  }
  function remember(k, s) {
    // The engine previews a big test when it deals the previous stop.
    // A preview alone is not a test this player has experienced.
    if (s.test?.variant && !s.practice) (k.visitedTests ??= {})[s.test.variant] = true;
    const c = s.way.channel;
    for (const m of c.assistant) {
      const name = Object.hasOwn(titles, m.id) && titles[m.id];
      if (name) (k.assistant ??= {})[name] = {where: 'Body ' + c.body, text: m.text};
    }
  }
  function progress(talk, t) {
    if (talk.held.includes(t)) return 'Boon earned';
    if (!talk.counts[t]) return 'Touched';
    return talk.counts[t] + (talk.counts[t] === 1 ? ' conversation' : ' conversations');
  }
  function watch(s,k,exchange) {
    return window.PLEB_REFLECTIONS.watch(s,k,{topic,answer,opening,progress},exchange);
  }
  function annotate(nodes, s, k, esc, ink, glyph) {
    window.PLEB_FAMILIES.annotate(nodes,k);
    if (nodes.has('name')) nodes.get('name')[0].text = E.nameText(s);
    if (nodes.has('boons'))
      nodes.get('boons')[0].text =
        'Choose a part or a known family when you receive a boon or later under Assign a boon. The boon stays with that family. Only one matching part can be in view at a time.';
    for (const item of nodes.get('boons') || []) {
      if (!item.key.startsWith('gift')) continue;
      const track = E.TRACK_IDS[Number(item.key.slice(4))];
      const pending = Object.keys(s.way.channel.assignments).find(f=>s.way.channel.assignments[f]===track);
      const family = pending || Object.keys(s.way.boons).find(f=>s.way.boons[f]===track);
      const match = s.parts.find(p=>p.shown && E.def(p).family===family);
      const part = match?.id || Object.keys(s.way.count).find(id=>window.PLEB_DATA.PARTS[id]?.family===family &&
        (s.way.count[id].taken || s.way.count[id].offered));
      const name = window.PLEB_FAMILIES.known(k,family) ? family : window.PLEB_DATA.PARTS[part]?.name;
      const timing = s.over || s.step===E.STEPS-1 ? 'Next body' : 'Next step';
      const state = pending ? timing : !family ? 'Learned · Unassigned' :
        match ? 'Assigned · In view' : 'Assigned · No matching part in view';
      item.text = [state,name].filter(Boolean).join(' · ')+'. '+item.text;
    }
    return window.PLEB_REFLECTIONS.render(nodes, s, k, {topic, answer, opening, progress, glyph}, esc, ink);
  }
  function roadOptions(s,known,speaker,esc) {
    const choices = window.PLEB_ROAD_TALK.choices(s,known,speaker);
    if (!choices.length) return '';
    const star = window.PLEB_NOTEBOOK.star;
    const buttons = choices.map(({id,kind,reply,note}) =>
      `<button data-ui="road-ask" data-topic="${esc(id)}" data-kind="${esc(kind)}">
        ${star}<span>${esc(reply)}<small>${esc(note.where)}</small></span></button>`).join('');
    if (choices.length === 1) return buttons;
    return `<details class="road-options"><summary>${star}Something I noticed on the road</summary>${buttons}</details>`;
  }
  function demonstration(sample,esc,glyph) {
    const D = window.PLEB_DATA;
    const {part,second,enabled,resolved,track,sign} = sample;
    let reading;
    if (track === 'mask') reading = enabled ?
      esc(sample.name) + ' · ' + sample.base + ' → ' + sample.value + ' printed value' :
      sample.base + ' printed value · Anonymous';
    if (track === 'ghost') reading = (!resolved ? 'Check pending' : sample.checked ? 'Checked' : 'Unchecked') +
      ' · ' + sample.value + ' value' + (!sample.certifiable ? ' · Cannot be certified' : '');
    if (track === 'glitch') reading = '1 use · ' +
      (sample.gain ? '+' + sample.gain * sample.effects + ' value' : sample.effects + (enabled ? ' effects' : ' effect'));
    if (track === 'occult') reading = sample.condition + ' condition · ' + sample.counted +
      (sample.counted===1 ? ' part counts' : ' parts count') + ' · ' + sample.value + ' value';
    if (sample.copy) {
      if (track==='ghost') reading = 'Check skipped · '+sample.value+' value still counts';
      if (track==='glitch') reading = 'Twice · +'+sample.gain*sample.effects+' production · '+sample.payment;
      if (track==='occult') reading = esc(D.PARTS[part].name)+' at 0 Condition · Both count · '+sample.value+' value';
    }
    const pair = second ? ' &amp; ' + esc(D.PARTS[second].name) : '';
    return `<div class="specimen" data-specimen="${esc(part)}" data-second="${esc(second||'')}"
      data-effect="${enabled ? track : ''}" data-broken="${sample.condition===0}">
      <small>Demonstration · ${sample.copy ? 'Your result stays the same' : 'Body '+sample.body+(sample.source!==sample.body ? ' · Earlier sign' : '')}</small>
      <strong>${sample.copy ? sample.example ? 'Example · ' : 'Copy · ' : glyph(sign,22)}${esc(D.PARTS[part].name)}${pair}</strong>
      <span>${reading}</span>${sample.copy ? '<p>'+esc(window.PLEB_ATLAS['boon.'+track+'.v1'].text)+'</p>' : ''}</div>`;
  }

  function atlasFrame(story,esc,glyph) {
    const lines = window.PLEB_ATLAS;
    const log = story.log, last = log.at(-1);
    const frame = story.frame ?? Math.max(0,log.length-2);
    // The opening question is scripted. Never echo a chosen line.
    const turn = log.slice(frame).filter(m => m.id === 'record' || (m.role !== 'you' && m.role !== 'action'));
    const label = {system:'System assistant', voice:'Unrecognized voice', you:'You', body:'Body'};
    const content = turn.map(m=>{
      const text = '<span data-utterance>' + esc(window.PLEB_CONNECTED.display(m)) + '</span>';
      const attr = 'data-atlas-line="'+esc(m.id)+'"';
      if (m.role==='boon') return `<div ${attr} class="discovery" role="status"><b>${esc(lines[m.id].boon)} · ${m.recognised ? 'Already learned' : 'Learned'}</b><p>${text}</p></div>`;
      if (m.id==='v.promise') return `<p ${attr} class="promise">${text}</p>`;
      if (m.sample?.copy) return `<h2 ${attr}>${text}</h2>` + demonstration(m.sample,esc,glyph);
      if (m.role==='body' || m===last)
        return `<h2 ${attr}>${text}</h2>`;
      return `<p ${attr} class="exchange ${m.role}"><b>${label[m.role]}</b>${text}</p>`;
    }).join('');
    const trial = last.sample && !last.sample.copy ? demonstration(last.sample,esc,glyph) : '';
    const rule = story.accept ? '<p>'+esc(lines[story.accept].text)+'</p>' : '';
    return content + trial + rule;
  }
  // Assignment and replay alone never summon the visitor on the road.
  const dialogue = a => a.at === 'channel' &&
    (a.type === 'read' || (a.type === 'reply' && !['restart','discover'].includes(a.id)));
  function render(s, speaker, conversation, {esc, actions, awards, renderTag, known, glyph, roadTurn}) {
    const c = s.way.channel,
      p = c.pending;
    const question = actions.find(a => a.type === 'ask-assistant');
    const fresh = question || waiting(s) || announceName(s);
    // Project the controls onto the speakers. Keep action names for screen readers.
    let html = `<button class="presence assistant${fresh ? ' calling' : ''}" data-ui="assistant"
      aria-label="Talk to the System assistant${question ? ' · Ask about value' : fresh ? ' · New guidance' : ''}" aria-haspopup="dialog"></button>`;
    const resting = paused(s,known);
    const unassigned = actions.some(a => a.type === 'assign');
    const story = c.connected;
    if (!resting && actions.some(dialogue)) {
      const calling = story ? window.PLEB_CONNECTED.calling(s) : true;
      const detail = calling ? (p?.read ? 'Continue' : 'Listen') : 'Talk';
      html += `<button class="presence voice${calling ? ' calling' : ''}" data-ui="voice"
        aria-label="Unrecognized voice · ${detail}" aria-haspopup="dialog"><span class="strands"></span></button>`;
    }
    if (s.over?.win) html = '';
    if (!speaker) return html;
    if (speaker === 'boons') return html + `<dialog class="encounter boons" id="channel" aria-labelledby="boons-title">
      <section><header><b id="boons-title">Boons</b>
        <button data-ui="chat" aria-label="Close boons" autofocus>×</button></header>
        ${awards()}<footer><button data-ui="chat">Back to the road →</button></footer>
      </section></dialog>`;
    const system = speaker === 'assistant';
    let body;
    let leave = '<button data-ui="chat">Return →</button>';
    if (system && conversation?.atlasAnswer) {
      const answer = conversation.atlasAnswer;
      body = `<h2 data-atlas-line="${esc(answer.id)}"><span data-utterance>${esc(window.PLEB_CONNECTED.display(answer))}</span></h2>`;
      leave = '<button data-ui="chat">Back to the road →</button>';
    } else if (system && roadTurn?.reply) {
      const back = system && conversation.recap ? 'Back to my results' : 'Where were we?';
      body = `<p class="spoken">“${esc(roadTurn.reply)}”</p>
        <h2>${esc(roadTurn.text)}</h2>
        <button data-ui="road-back">${back} →</button>`;
      leave = '<button data-ui="chat">Talk later</button>';
    } else if (system) {
      const {player, speech, options, recap, collected, renamed, appraisal} = conversation;
      const tag = E.nameTag(s);
      const name = tag.title ? `I call you <strong>${esc(tag.title)}</strong>.<br>` : '';
      const designation = `<p class="designation">${name}${recap ? '' : renderTag({...tag, title: ''})}</p>`;
      body = `${player ? '<p class="spoken">“' + esc(player) + '”</p>' : ''}
        <h2>${esc(speech)}</h2>${appraisal ? '<p class="designation">' + esc(appraisal) + '</p>' : ''}
        ${player || s.over?.win || collected || renamed || rearranged(s) ? '' : designation}
        ${question ? `<button data-key="${esc(question.key)}">${esc(question.label)}</button>` : ''}
        ${options.map(({id, text}) => `<button data-ui="ask" data-topic="${id}">${esc(text)}</button>`).join('')}`;
      if (!roadTurn) body += roadOptions(s,known,speaker,esc);
      if (recap) leave = `<button data-ui="chat">Return →</button>`;
      else if (options.length) leave = '<button data-ui="chat">Talk later</button>';
    } else if (story) {
      const discovery = window.PLEB_CONNECTED.discovering(story) && story.intro;
      const reply = a => `<button data-key="${esc(a.key)}" data-atlas-choice="${esc(a.id)}">${esc(a.label)}</button>`;
      const silence = actions.find(a=>a.id==='v.silence');
      const replies = actions.filter(a=>a.type==='reply' && a!==silence && !['restart','discover'].includes(a.id)).map(reply).join('');
      body = atlasFrame(story,esc,glyph) + replies + awards();
      if (silence) body += reply(silence);
      if (unassigned && (discovery?.learned || story.log.at(-1)?.earned)) leave = '<button data-ui="chat">Decide later</button>';
      else if (discovery?.offer || story.accept) leave = '<button data-ui="chat">Later</button>';
      else if (discovery && story.path.at(-1)==='v.promise') leave = '<button data-ui="chat">Leave</button>';
      else if (replies) leave = '<button data-ui="chat">Talk later</button>';
    } else {
      const h = c.talk.history.at(-1);
      const current = p || h;
      const challenge = current && challenges.at(known, c, current, current.steps.length - 1);
      const later = actions.find(a => a.type === 'later');
      if (later) leave = `<button data-key="${esc(later.key)}">${resting ? 'Back to the road →' : 'Talk later'}</button>`;
      const replies = resting ? '' : actions.filter(a => a.type === 'reply')
        .map(a => `<button data-key="${esc(a.key)}">${esc(a.label)}</button>`)
        .join('');
      const chosen = current?.steps.length ? current.steps.at(-1) : recalled(c, p);
      const memory = p && !p.steps.length && p.prompt.memory;
      body = `${memory ? '<p class="spoken">' + esc(memory) + '</p>' : ''}
        ${chosen && !memory ? '<p class="spoken">“' + esc(chosen.selected.text) + '”</p>' : ''}
        <h2>${esc(p ? prompt(c, known, challenge, resting) : h ? challenge?.response ?? answer(h) : unassigned ? 'Choose a sign to carry it.' : 'It goes with that sign now, in every body.')}</h2>
        ${replies}
        ${awards()}`;
    }
    // The player can explicitly turn to the shell to ask about value.
    // Its answer is part of the transcript, never spoken by the visitor.
    const active = !system && !roadTurn?.reply && story?.log.at(-1);
    const portrait = active?.role === 'system' ? 'assistant' : speaker;
    const heading = active?.sample && !active.sample.copy ? 'In the body' : portrait === 'assistant' ? 'System assistant' : 'Unrecognized voice';
    return (
      html +
      `<dialog class="encounter ${portrait}" id="channel" aria-labelledby="speaker">
      <section><header><b id="speaker">${heading}</b>
        <button data-ui="chat" aria-label="Leave conversation" autofocus>×</button></header>
        ${body}<footer><button data-ui="recall">What you know ↗${window.PLEB_NOTEBOOK.badge(known)}</button>
        ${leave}</footer></section></dialog>`
    );
  }
  window.PLEB_ENCOUNTERS = {render, dialogue, annotate, remember, watch, greet, respond, paused, ask: window.PLEB_CARETAKER.answer};
})();
