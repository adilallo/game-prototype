// The Atlas owns each choice, speaker and transition. The journey decides
// when a new body is available, and supplies parts for isolated demonstrations.
(() => {
  const lines = window.PLEB_ATLAS, sections = window.PLEB_ATLAS_SECTIONS;
  const {connectedReplies, connectedRun} = window.PLEB_ATLAS_READER;
  const graph = {nodes:Object.values(lines)};
  const first = graph.nodes[0];
  let edits = new Map();
  const display = entry => edits.get(entry.id) ?? entry.text;
  // The author preview may only supply words for the same exported line.
  // All IDs, ordering, guards and effects remain local and uneditable.
  function previewEdits(rows) {
    const next = new Map();
    for (const row of rows) {
      if (!Array.isArray(row)) continue;
      const [id,source,text] = row;
      if (typeof id==='string' && Object.hasOwn(lines,id) && lines[id].text===source &&
          typeof text==='string' && text.trim()) next.set(id,text);
    }
    edits = next;
  }
  const tracks = Object.keys(window.PLEB_DATA.TRACKS);
  const round = line => sections[line.section].round;
  const current = story => lines[story.path.at(-1)];
  const options = story => connectedReplies(current(story),story.path);
  const discovering = story => story?.intro?.version === 1 && !story.intro.continued;
  function beginIntro(story,fall) {
    story.intro = {version:1,fall};
    story.due = fall.greeting;
    story.path = [];
    story.steps = [];
  }
  function fallFacts(s) {
    const t = s.test, r = t?.result;
    const parts = [...new Set([...s.parts.map(p=>p.id),
      ...Object.keys(s.way.count).filter(id=>s.way.count[id].taken)])];
    const facts = {body:s.run,test:s.step+1,parts,greeting:'fall.unknown'};
    if (t?.variant === 'harvest' && t.collectedPart) {
      facts.greeting = 'fall.taken';
      facts.taken = t.collectedPart;
    } else if (r && r.pass === false && Number.isFinite(r.quote) && Number.isFinite(r.target) &&
        r.target > r.quote && r.quote === t.quotes?.[t.turns] && r.target === t.target) {
      facts.greeting = 'fall.missed';
      facts.score = {quote:r.quote,target:r.target};
    } else if (Object.values(s.bills).some(n=>n>=window.PLEB_ENGINE.billLimit(s))) facts.greeting = 'fall.bill';
    return facts;
  }
  // Called only by finishTest. The result receipt and the counter travel
  // together in a save. Neither a recap nor a second fall event can tick it.
  function scored(s) {
    const c = s.way.channel, story = c.connected, r = s.test.result;
    if (s.practice || r.sequence != null) return;
    r.sequence = c.scored = (c.scored || 0) + 1;
    if (!discovering(story)) return;
    const d = story.intro;
    if (!d.remembered || d.offer || d.learned || c.body <= d.fall.body ||
        r.sequence <= d.remembered.sequence || !Number.isFinite(r.quote) || !Number.isFinite(r.target)) return;
    d.offer = {body:c.body,test:s.step+1,sequence:r.sequence,pass:r.pass,quote:r.quote,target:r.target};
    story.due = 'return.'+d.remembered.track;
  }
  function introOptions(story) {
    const d = story.intro;
    return options(story).filter(n=>{
      if (n.role!=='you' && n.role!=='action') return false;
      if (n.id==='v.keep' || n.id==='v.switch') return !!d.offer;
      if (n.id==='v.remember' || n.id==='v.another') return !d.offer;
      return n.id!=='v.silence' || !d.silent;
    });
  }
  // Restart only the bounded fork. Every actual choice and sample remains
  // in the shared log, including alternatives that were never remembered.
  function experiment(s,a) {
    const c = s.way.channel, story = c.connected, d = story.intro;
    const menu = story.due ? [] : introOptions(story).map(n=>n.id);
    if (story.due ? a.id!==story.due : !menu.includes(a.id)) return;
    const selected = story.trial?.track;
    let next;
    if (a.id==='v.keep') {
      const award = connectedReplies(lines[a.id],['try.'+selected])[0];
      if (!award || award.boon.toLowerCase()!==selected || !d.offer || !d.remembered || d.learned ||
          d.offer.body<=d.fall.body || d.offer.sequence<=d.remembered.sequence ||
          story.log.at(-1).sample?.track!==selected || !story.trial.enabled) return;
      next = award.id;
      d.learned = selected;
    } else if (a.id==='v.remember') {
      d.remembered = {track:selected,sequence:c.scored||0};
    } else if (a.id==='v.again') next = 'try.'+d.remembered.track;
    else if (a.id==='v.switch' || a.id==='v.another') next = d.fall.greeting;
    else if (a.id==='v.silence') d.silent = true;
    else if (lines[a.id].role==='you') next = lines[a.id].next[0];

    story.frame = story.log.length;
    story.body = c.body;
    if (story.due || ['v.again','v.switch','v.another'].includes(a.id)) story.path = [];
    story.due = null;
    for (const id of [a.id,next].filter(Boolean)) {
      const line = lines[id];
      let text = display(line);
      if (id==='fall.missed') text = text.replace('{short}',d.fall.score.target-d.fall.score.quote);
      if (id.startsWith('return.')) {
        const r = d.offer;
        text = text.replace('{result}', 'Body '+r.body+' '+(r.pass?'passed':'fell short')+' with '+r.quote+' of '+r.target+'.');
      }
      const entry = append(s,id,id===a.id ? menu : [],text);
      const trial = line.trial || (id.startsWith('return.') && lines['try.'+d.remembered.track].trial);
      if (trial) entry.sample = story.trial = window.PLEB_ENGINE.boonTrial(s,null,[],{...trial,fall:d.fall});
    }
    if (!d.offer && current(story).trial) {
      append(s,'v.promise',[],display(lines['v.promise']));
    }
    if (a.id==='v.remember') story.due = 'echo.'+selected;
    if (a.id==='v.silence') story.due = d.fall.greeting;
  }
  function append(s,id,menu,text) {
    const c = s.way.channel, story = c.connected, line = lines[id];
    const entry = {body:c.body,id,role:line.role,text};
    if (menu.length>1) {
      entry.menu = menu;
      story.replies++;
    }
    story.path.push(id);
    story.log.push(entry);
    if (line.role==='you' || line.role==='voice') {
      c.transcript.push({body:'Body '+c.body,you:line.role==='you',line:{id,text}});
    }
    if (line.role==='boon') {
      const track = story.track = line.boon.toLowerCase();
      if (!s.way.held[track]) {
        s.way.held[track] = true;
        if (!c.talk.held.includes(tracks.indexOf(track))) c.talk.held.push(tracks.indexOf(track));
        story.discoveries.push(track);
        entry.earned = track;
      } else entry.recognised = true;
    }
    return entry;
  }
  const newcomer = (c,s) => !c.talk.held.length && !c.archivedPending && !tracks.some(t=>s.way.held[t]);
  function introduce(c,s) {
    if (c.pending || c.connected) return;
    c.connected = {path:[], steps:[], log:[], due:first.id, introducedOn:c.body, body:0, visits:0, replies:0, discoveries:[]};
    if (s && newcomer(c,s)) beginIntro(c.connected,fallFacts(s));
  }
  // The earlier 3D draft omitted the body scenes and awarded signs early.
  // Preserve what was heard and earned. Let the player make any missing
  // decision rather than guessing from equipment or a previous assignment.
  function restore(c,s) {
    // Preserve unfinished pre-Atlas menus as history. They cannot add a
    // reply to a new reading or hold the first encounter open.
    if (c.pending) {
      c.archivedPending = c.pending;
      c.pending = null;
      if (c.fall || c.previousFall) introduce(c);
    }
    // Only an untouched invitation can change readers. A retained fall
    // proves a meeting, never which parts were there or what they scored.
    if (s && !s.practice && !s.over?.win && newcomer(c,s)) {
      const old = c.connected;
      const tag = s.bodies?.find(b=>b && !b.left && Number.isInteger(b.run) && b.run>0 && b.run<=s.run &&
        Number.isInteger(b.step) && b.step>=0 && b.step<6);
      const body = old?.introducedOn ?? tag?.run ?? (s.over?.kind==='fall' ? s.run : null);
      if (body && (!old || (old.due===first.id && !old.log.length && !old.path.length && !old.visits))) {
        introduce(c);
        c.connected.introducedOn = body;
        beginIntro(c.connected,body===s.run && s.over?.kind==='fall' ? fallFacts(s) :
          {body,parts:[],greeting:'fall.unknown'});
      }
    }
    const story = c.connected;
    if (!story || story.steps || story.legacy) return;
    story.legacy = true;
    if (!story.path.length) story.due = first.id;
    else if (story.due === 'return') {
      story.due = null;
      story.visits = Math.max(0, story.visits-1);
    }
  }
  function calling(s) {
    const c = s.way.channel, story = c.connected;
    if (discovering(story)) {
      const d = story.intro;
      return !d.silent && !!story.due && (d.offer ? d.offer.body===c.body && d.offer.sequence===c.scored :
        !d.remembered && d.fall.body===c.body && s.over?.kind==='fall');
    }
    // Only the first fall calls without prior engagement. A player who
    // passes by can still select the jellyfish in any later body.
    if (story?.intro?.silent) return false;
    if (story?.due === first.id) return story.introducedOn === c.body && s.over?.kind === 'fall';
    if (!story?.due || !story.replies || story.body !== c.body-1 ||
        story.path.at(-1) === 'c.hush') return false;
    return story.visits >= 3 || (story.visits >= 2 && s.step > 0) || s.over?.kind === 'fall';
  }
  function actions(c) {
    const story = c.connected;
    const action = (type,id,label) => ({at:'channel',type,id,label,
      key:[type,'atlas',c.body,c.attempt,story.log.length,id].join(':')});
    if (discovering(story)) {
      if (story.intro.learned) return [action('reply','restart','Talk about the assessment')];
      if (story.due) return [action('read',story.due,'Listen')];
      return introOptions(story).map(n=>action(n.id==='v.silence' ? 'later' : 'reply',n.id,display(n)));
    }
    if (story.accept) return [action('reply',story.accept,'Keep this ability')];
    if (current(story)?.id === 'c.collect') {
      return [action('ask-assistant','c.more','What do you do with the value you collect?')];
    }
    if (story.due) return story.body < c.body ? [action('read',story.due,'Listen')] : [];
    if (story.finished) {
      const menu = story.body < c.body ? [action('reply','restart','Revisit the assessment')] : [];
      if (!story.intro && story.introducedOn && !c.talk.held.length && !story.discoveries.length)
        menu.push(action('reply','discover','What did they miss about me?'));
      return menu;
    }
    const next = options(story);
    return next.map(n=>action('reply',n.id,next.length===1 ? 'Continue' : display(n)));
  }

  const playerLine = line => line?.role === 'you' || line?.role === 'action';
  function quiet(c) {
    const story = c.connected;
    if (discovering(story)) return !!story.due;
    if (story?.path.at(-1) === 'c.collect') return true;
    return !!story?.due && story.body === c.body && playerLine(story.log.at(-1));
  }
  // Some Atlas scenes stop on the player's line. Only bridge an automatic
  // response in this round. A new body or a player decision always waits.
  function followup(c) {
    const story = c.connected;
    if (!story || discovering(story) || story.accept || story.due || story.finished || !playerLine(story.log.at(-1))) return;
    const next = actions(c);
    if (next.length === 1 && next[0].type === 'reply' && !playerLine(lines[next[0].id])) return next[0];
  }

  // Older saves have a real transcript but no Atlas click history. Follow
  // the outgoing links of their last line without backfilling skipped lines.
  function legacyTurn(story,id) {
    const turn = [id];
    for (;;) {
      const at = lines[turn.at(-1)];
      const next = connectedReplies(at,story.path.concat(turn));
      if (next.length!==1 || at.section!==next[0].section) return turn;
      turn.push(next[0].id);
    }
  }
  function apply(s,a) {
    const c = s.way.channel, story = c.connected;
    if (a.id==='discover') {
      // Voluntary catch-up for a completed, unrewarded reading. Its
      // invitation records a body but has no reliable roster or score.
      story.finished = false;
      beginIntro(story,{body:story.introducedOn,parts:[],greeting:'fall.unknown'});
      return experiment(s,{id:story.due});
    }
    if (discovering(story) && a.id!=='restart') return experiment(s,a);
    if (a.id==='restart') {
      if (story.intro) story.intro.continued = true;
      Object.assign(story,{path:[],steps:[],finished:false,legacy:false,trial:null,track:null});
    }
    const menu = story.path.length ? options(story).map(n=>n.id) : [];
    let turn;
    // The Atlas puts the intention and answer in a single turn. Pause
    // between them without adding a second decision to the Atlas path.
    const accepting = !!story.accept;
    if (accepting) {
      turn = [story.accept];
      delete story.accept;
    } else if (a.type === 'ask-assistant') turn = [a.id];
    else if (story.legacy) turn = legacyTurn(story,a.id);
    else {
      if (story.path.length) story.steps.push(a.id);
      const reading = connectedRun(graph,story.steps);
      turn = reading.path.slice(story.path.length);
    }
    story.due = null;
    if (a.id === 'c.collect') turn = ['c.collect'];
    // Asking later still completes the visit in which the question arose.
    if (a.type !== 'ask-assistant') story.body = c.body;
    story.frame = story.log.length;
    // In the longer assessment an action can run straight through a
    // demonstration into a boon. Stop before granting a new one.
    for (const id of turn) {
      const line = lines[id];
      if (line.role==='boon' && !accepting && !s.way.held[line.boon.toLowerCase()]) {
        story.accept = id;
        break;
      }
      append(s,id,id===a.id ? menu : [],display(line));
    }
    const last = current(story);
    if (last.section==='discovery' || last.section==='carry') {
      if (!accepting) story.trial = window.PLEB_ENGINE.boonTrial(s,story.trial,story.log.slice(story.frame));
      story.log.at(-1).sample = story.trial;
    }
    const next = options(story);
    if (!next.length) {
      story.visits++;
      story.finished = true;
    } else if (round(next[0])!==round(last)) {
      story.visits++;
      story.due = next[0].id;
    }
  }
  window.PLEB_CONNECTED = {introduce,restore,scored,discovering,calling,actions,quiet,followup,apply,display,previewEdits};
})();
