// The Atlas owns each choice, speaker and transition. The journey decides
// when a new body is available, and supplies parts for the two demonstrations.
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
  function introduce(c) {
    if (c.pending || c.connected) return;
    c.connected = {path:[], steps:[], log:[], due:first.id, introducedOn:c.body, body:0, visits:0, replies:0, discoveries:[]};
  }
  // The earlier 3D draft omitted the body scenes and awarded signs early.
  // Preserve what was heard and earned. Let the player make any missing
  // decision rather than guessing from equipment or a previous assignment.
  function restore(c) {
    // Preserve unfinished pre-Atlas menus as history. They cannot add a
    // reply to a new reading or hold the first encounter open.
    if (c.pending) {
      c.archivedPending = c.pending;
      c.pending = null;
      if (c.fall || c.previousFall) introduce(c);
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
    // Only the first fall calls without prior engagement. A player who
    // passes by can still select the jellyfish in any later body.
    if (story?.due === first.id) return story.introducedOn === c.body && s.over?.kind === 'fall';
    if (!story?.due || !story.replies || story.body !== c.body-1 ||
        story.path.at(-1) === 'c.hush') return false;
    return story.visits >= 3 || (story.visits >= 2 && s.step > 0) || s.over?.kind === 'fall';
  }
  function actions(c) {
    const story = c.connected;
    const action = (type,id,label) => ({at:'channel',type,id,label,
      key:[type,'atlas',c.body,story.log.length,id].join(':')});
    if (current(story)?.id === 'c.collect') {
      return [action('ask-assistant','c.more','What do you do with the value you collect?')];
    }
    if (story.due) return story.body < c.body ? [action('read',story.due,'Listen')] : [];
    if (story.finished) return story.body < c.body ?
      [action('reply','restart','Revisit the assessment')] : [];
    const next = options(story);
    return next.map(n=>action('reply',n.id,next.length===1 ? 'Continue' : display(n)));
  }

  const playerLine = line => line?.role === 'you' || line?.role === 'action';
  function quiet(c) {
    const story = c.connected;
    if (story?.path.at(-1) === 'c.collect') return true;
    return !!story?.due && story.body === c.body && playerLine(story.log.at(-1));
  }
  // Some Atlas scenes stop on the player's line. Only bridge an automatic
  // response in this round. A new body or a player decision always waits.
  function followup(c) {
    const story = c.connected;
    if (!story || story.due || story.finished || !playerLine(story.log.at(-1))) return;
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
    if (a.id==='restart') {
      Object.assign(story,{path:[],steps:[],finished:false,legacy:false,trial:null,track:null});
    }
    const menu = story.path.length ? options(story).map(n=>n.id) : [];
    let turn;
    // The Atlas puts the intention and answer in a single turn. Pause
    // between them without adding a second decision to the Atlas path.
    if (a.type === 'ask-assistant') turn = [a.id];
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
    for (const id of turn) {
      const line = lines[id];
      const entry = {body:c.body,id,role:line.role,text:display(line)};
      if (id===a.id && menu.length>1) {
        entry.menu = menu;
        story.replies++;
      }
      story.path.push(id);
      story.log.push(entry);
      if (line.role==='you' || line.role==='voice') {
        c.transcript.push({body:'Body '+c.body,you:line.role==='you',line:{id,text:entry.text}});
      }
      if (line.role==='boon') {
        const track = story.track = line.boon.toLowerCase();
        if (!s.way.held[track]) {
          s.way.held[track] = true;
          if (!c.talk.held.includes(tracks.indexOf(track))) c.talk.held.push(tracks.indexOf(track));
          story.discoveries.push(track);
          entry.earned = track;
        }
      }
    }
    const last = current(story);
    if (last.section==='discovery' || last.section==='carry') {
      story.trial = window.PLEB_ENGINE.boonTrial(s,story.trial,story.log.slice(story.frame));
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
  window.PLEB_CONNECTED = {introduce,restore,calling,actions,quiet,followup,apply,display,previewEdits};
})();
