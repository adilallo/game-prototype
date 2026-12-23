// The map is a projection of the player's evidence. It never deals a turn,
// opens a message, reads the hidden schedule or advances a conversation.
(function (root) {
  'use strict';
  const D = typeof module !== 'undefined' ? require('./data.js') : root.PLEB_DATA;
  const E = typeof module !== 'undefined' ? require('./engine.js') : root.PLEB_ENGINE;
  const R = D.RULES;

  // Coordinates are percentages. Keep landmarks in place as the gaps fill in.
  // The second pair lays the same threads out on a narrow sheet.
  const pins = {
    stops:   ['Stops',       10, 17, 16, 10],
    road:    ['The road',    30, 14, 50, 10],
    parts:   ['Parts',       50, 16, 84, 11],
    bills:   ['Bills',       13, 48, 15, 30],
    tests:   ['Tests',       31, 43, 48, 28],
    market:  ['Market',       9, 80, 16, 49],
    checks:  ['Checks',      28, 83, 83, 31],
    you:     ['You',         50, 48, 50, 49],
    system:  ['The System',  71, 21, 84, 51],
    name:    ['Your name',   89, 13, 85, 70],
    fallen:  ['Old bodies',  70, 55, 50, 69],
    tags:    ['Tags',        89, 45, 83, 89],
    harvest: ['Harvest',     48, 82, 16, 68],
    signal:  ['The signal',  69, 84, 49, 89],
    boons:   ['Boons',       88, 77, 16, 88],
    unknown: ['Open question',79, 71, 50, 77],
  };
  // Solid lines connect observed rules. Loose red threads are questions.
  const threads = [
    ['road','stops'], ['road','tests'], ['stops','bills'], ['stops','parts'],
    ['bills','tests'], ['market','tests'], ['checks','tests'], ['tests','you'],
    ['parts','you'], ['you','system',true], ['system','name',true],
    ['you','fallen',true], ['fallen','tags'], ['tags','name',true],
    ['fallen','signal',true], ['signal','boons'], ['tests','harvest'],
    ['harvest','you',true], ['system','fallen',true], ['boons','you',true],
    ['harvest','system',true], ['you','unknown',true], ['system','unknown',true]
  ];

  function entry(key) {
    if ((key === 'ask' && !R.nameAsks) || (key === 'level' && !R.grow)) return;
    if (Object.hasOwn(D.KNOW, key)) return D.KNOW[key];
    if (key === 'stop:heap') return {group:'stops', name:D.STOPS.heap.name, text:'You can take one part from a heap or move on.'};
    const [kind, id] = key.split(':');
    const table = {big:D.TESTS, stop:D.STOPS, change:D.CHANGES}[kind];
    if (table && Object.hasOwn(table, id)) {
      const spec = table[id];
      return {group: {big:'test', stop:'stops', change:'changes'}[kind], name:spec.name, text:spec.cue || spec.text};
    }
  }

  // These facts also work for saves made before the map existed. Only an
  // opened exchange can reveal its source or the presence of a callback.
  const firstTest = s => s.run === 1 && s.step === 0;
  function evidence(s) {
    const c = s.way.channel;
    // The engine deals the heap and previews the next big test on waking.
    // Keep their discovery dots out of the map until the player sees them.
    if (s.intro === 'wake' || s.intro === 'parts') return new Set();
    const hidePreview = s.intro || (firstTest(s) && (s.test?.result || s.over));
    const keys = new Set(s.seen.filter(key => !hidePreview || !key.startsWith('big:')));
    if (firstTest(s) && s.test) {
      keys.add('tests');
      keys.add('system');
      if (s.test.turn > 0) { keys.add('market'); keys.add('checks'); }
    }
    if (s.step > 0 || s.test?.result?.pass) keys.add('pay');
    if (s.parts.some(p => !p.shown)) keys.add('carry');
    if (s.bodies.length) keys.add('fallen');
    if (R.thirdPartsFromBody && Object.keys(c.laterParts).length) keys.add('laterParts');
    if (s.bodies.some(b => b.read)) keys.add('body');
    if (c.transcript.length || s.way.inbox.length) keys.add('signal');
    if (c.transcript.some(m => m.you)) keys.add('reply');
    if (c.talk.history.length) keys.add('progress');
    if (c.talk.history.some(h => h.reference) || (c.pending?.read && c.pending.reference)) keys.add('memory');
    if (c.talk.held.length) keys.add('boons');
    for (const i of c.talk.held) keys.add('gift'+i);
    if (c.unlocked > 3) keys.add('places');
    if (c.unlocked > 4) keys.add('fifth');
    return keys;
  }

  // The map also holds personal memories. Keep the transcript and the
  // sender's identity out of rules recaps, even when a reply is pending.
  const memories = new Set(['signal','reply','memory']);
  function remember(k, s, announce = false) {
    const visited = s.test?.variant && k.visitedTests?.[s.test.variant];
    root.PLEB_FAMILIES?.discover(k,s,announce);
    root.PLEB_ENCOUNTERS?.remember(k,s);
    if (announce && root.PLEB_JOURNAL && s.test?.variant && !visited && !s.practice) k.notebookFresh = true;
    for (const key of evidence(s)) {
      // The same notebook entry grows with each pair. Refresh its dot
      // once per addition, without replaying a discovery from an old save.
      if (key === 'laterParts') {
        const count = Object.keys(s.way.channel.laterParts).length;
        const added = k.laterPartCount && count > k.laterPartCount;
        k.laterPartCount = count;
        if (k.seen[key] && !added) continue;
      } else if (k.seen[key]) continue;
      k.seen[key] = true;
      if (root.PLEB_JOURNAL) {
        // Only new, readable rules qualify. The schedule previews a future
        // test and the initial deal already populates the notebook.
        if (announce && !s.practice && !s.intro &&
            /^(stop:|bill:|dose:|carry$|checks$|break$|places$|fifth$|laterParts$|fallen$|boons$|gift)/.test(key))
          k.notebookFresh = true;
        continue;
      }
      if (s.seen.includes(key) && !entry(key)) continue;
      if (!(k.recent ??= []).includes(key)) k.recent.push(key);
      if (announce && !memories.has(key) && !(k.arrivals ??= []).includes(key)) k.arrivals.push(key);
      k.fresh = k.recent.length;
    }
  }

  // Later dismisses this presentation but leaves the map dots. Reading
  // the individual clue on either surface retires it from both.
  function dismiss(k, keys) {
    if (k.arrivals) k.arrivals = k.arrivals.filter(key => !keys.includes(key));
    if (k.recap) k.recap.keys = k.recap.keys.filter(key => !keys.includes(key));
  }
  function readClues(k, keys) {
    dismiss(k, keys);
    k.recent = (k.recent || []).filter(key => !keys.includes(key));
    k.fresh = k.recent.length;
  }

  function build(s, k, meters = []) {
    const c = s.way.channel, tag = E.nameTag(s);
    const seen = new Set([...Object.keys(k.seen), ...evidence(s)]);
    // Preview choices on the map only. They don't enter evidence, dots or the recap.
    for (const bill of meters) seen.add('bill:' + bill);
    // Keep bookmarks for contextual rules that might only have been previewed.
    if (root.PLEB_NOTEBOOK) for (const key of k.pins || []) {
      if (['carry','again','look'].includes(key) || key.startsWith('bill:')) seen.add(key);
    }
    if (s.phase === 'stop' && !s.over) {
      if (E.isOpen(s, 'look')) seen.add('look');
      if (s.stop?.thing.parts && !s.stop.thing.done) seen.add('carry');
    }
    if (s.phase === 'act' && s.parts.some(p => p.played)) seen.add('again');
    const nodes = new Map();
    function add(id, text, question = '', key = id) {
      nodes.set(id, [{key, name:pins[id][0], text, question}]);
    }
    function fact(id, key, name, text, question = '') {
      nodes.get(id).push({key, name, text, question});
    }
    const help = id => E.line('help.' + id).text;
    const target = E.targetOf(E.STEPS - 1);
    const ended = Math.max(k.runs, s.over && !s.over.nobody ? s.run : s.runsEnded || 0);
    const fallen = seen.has('fallen') || seen.has('body');
    const last = s.over?.win;
    const places = E.slotsOf(s);
    const value = s.test?.result?.quote ?? E.quote(s);
    const opening = s.intro;
    if (opening === 'wake') {
      add('you','You have a body.');
      return nodes;
    }
    if (opening === 'parts') {
      add('you','Your body is worth ' + value + '.');
      add('parts',s.parts.filter(E.isShown).map(p => E.def(p).name + ' · ' + E.partValue(s,p)).join(' / '));
      return nodes;
    }
    add('you', last ? 'You escaped without leaving this body behind.' :
      s.over && !s.over.nobody ? help('fall') + (seen.has('boons') ? ' You keep your boons.' : '') +
        (seen.has('places') ? ' You can reopen the places you unlocked.' : '') :
      'Your parts in view are worth ' + value + '. Broken parts normally count for nothing.',
      last ? 'Who got out?' : s.over && !s.over.nobody ? 'What will wake up next time?' : fallen ? 'Which part of me woke up again?' : 'If I replace every part, am I still me?');
    if (!opening) {
      fact('you', 'runs', 'Record', 'Runs ended ' + ended + '  /  Bodies on the road ' + s.bodies.length);
      add('road', 'Each step has a stop and a test.' +
        (s.step > 0 || seen.has('places') || s.bodies.some(b => b.step > 0) ? ' Every second test has a special rule.' : ''));
      if (seen.has('big:harvest')) fact('road','finish','Escape',E.STEPS + ' steps. Escape leaves no body behind.');
      if (fallen) fact('road','loss','Leaving a body','A loss leaves a body. Stopping after the first test leaves a tag.' +
        (seen.has('signal') ? ' Leaving by choice sends no new question.' : ''));
    }
    add('stops', 'Take what you need before the next test. You can also move on.');
    add('parts', places + ' places. Only parts in view count toward your value. Red diamonds show Condition.' +
      (opening ? '' : ' A broken part still occupies a place.'));
    fact('parts','signs','Signs','The word tells you the role. The shape marks the family. Different roles can share a sign.');
    if (s.doses.length || seen.has('stop:dispensary') || s.stop?.thing.id === 'dispensary')
      fact('parts','doses','Doses','Taking a dose costs 1 Load and leaves your action available.');
    if (seen.has('laterParts')) {
      const names = Object.keys(c.laterParts).map(id => D.PARTS[id].name);
      fact('parts','laterParts','More parts','New bodies and scrap heaps can now include ' + names.join(', ') + '.');
    }
    if (s.parts.filter(p => !p.shown).length > R.carryMax) {
      fact('parts','overflow','Reserve full','A boon moved extra parts into reserve. They stay yours. New parts must fit straight into view.');
    }
    if (!opening) {
      if (seen.has('places')) fact('parts','places','A fourth place',help('places'));
      if (seen.has('fifth')) fact('parts','fifth','A fifth place',help('fifth'));
      add('tests', help('test'));
      if (seen.has('pay')) fact('tests','pay','Payout', 'A pass pays ' + R.payout + ' Credit before deductions.' + (seen.has('big:harvest') ? ' Harvest pays nothing.' : '') + ' ' +
        (R.missEnds ? 'Miss and the run ends.' : 'A miss costs ' + R.failDebt + ' Debt.'));
    }
    if (opening && s.test) add('tests', 'After ' + s.test.turns + ' turns, you need at least ' + s.test.target + ' value to pass. Use a part or Hold each turn.');
    const bills = 'Bills take effect at ' + R.billActsAt + '. Any bill at ' + R.billMax + ' ends the run.';
    if ([...seen].some(key => key.startsWith('bill:'))) add('bills', bills);
    else if (!opening) fact('road','limits','Bills',bills);
    if (!opening || s.phase === 'act') {
      add('market','The roll usually changes the value of the first part you use each turn.');
      fact('market','hold','Hold',s.test?.variant === 'open'
        ? 'Each working part in view takes its own roll. Holding still ends the turn and resolves the check.'
        : 'Hold puts the roll on the first target, if any. The check still happens. The value change lasts for this test.');
      add('checks','An ordinary check takes 1 Condition from a working part in view.');
      fact('checks','break','Breakage','At 0 Condition a part breaks. It still takes a place.');
    }
    if (!opening || s.test || root.PLEB_ENCOUNTERS) {
      add('system',root.PLEB_NAMING ? 'The System measures your value.' : 'The System gives you a name and measures your value.',
        seen.has('big:harvest') ? 'Why help me build what it takes away?' : 'What does it want me to be worth?');
      if (!root.PLEB_NAMING) add('name', tag.title ? '“' + tag.title + '”' : 'The System has left the name blank.',
        'Is it naming me or the parts I wear?');
    }
    if (fallen) {
      const previous = s.bodies.at(-1);
      const place = Number.isInteger(previous?.step) ? (previous.left ? 'You left the last body at step ' : 'The last one fell at step ') + (previous.step + 1) + '.' : '';
      add('fallen', (seen.has('body') || !previous ? 'The road keeps the last ' + R.bodiesMax + ' bodies at the steps where they ended. ' : '') + place, 'If that’s me, who’s looking?');
    }
    if (!opening && !fallen && !last) add('unknown', 'The System measures the body. The target keeps rising.', 'What happens to me if I fall short?');
    if (seen.has('body')) add('tags', D.KNOW.body.text, 'Why keep the last name it gave me?', 'body');
    if (seen.has('big:harvest')) {
      const aim = s.test?.variant === 'harvest' && !s.over ? value + ' / ' + target + ' value. ' : '';
      add('harvest', aim + 'Finish turn four with ' + target + ' or more to escape. ' + help('harvest'),
        'Why does it take the best part first?', 'big:harvest');
      fact('harvest','aim','Target','After actions and the market, the System aims for the most valuable working part in view it can hit. Certified parts win ties.');
      fact('harvest','billsAtEnd','Last test','No payout and no next test. Debt and Load can still end the run at ' + R.billMax + '. Offload can still hide one turn.');
      fact('harvest','collection','Collection','An unblocked hit takes the whole part. A bound part drops to 0 Condition instead.');
    }
    if (seen.has('signal')) {
      const first = c.transcript.find(m => !m.you);
      const opening = c.talk.history[0] || (c.pending?.read ? c.pending : null);
      add('signal', first ? 'First contact · ' + (first.sent || first.body) + (opening?.source?.text ? ' · ' + opening.source.text : '') : 'A second voice came through.',
        first?.sent && first.sent !== first.body ? 'How did the message find the next body?' : 'Who else is on this channel?');
      if (seen.has('reply')) {
        const answer = c.transcript.filter(m => m.you).at(-1);
        if (answer) fact('signal','reply','Last reply', answer.body + ' · “' + answer.line.text + '”', 'Who heard my answer?');
      }
      if (c.talk.history.length) fact('signal','progress','Replies','Returning to a subject across bodies can earn a boon. You can escape without replying.');
      if (seen.has('memory')) fact('signal','memory','Recall','The sender brought up an earlier reply.', 'How far back can it remember?');
    }
    if (seen.has('boons')) {
      add('boons','Assign a boon permanently to a family sign in Messages. Only one part with that sign can be in view at a time.',
        'How can a reply change a body?');
      for (const i of c.talk.held) {
        const id = E.TRACK_IDS[i];
        if (D.BOONS[id]) fact('boons','gift'+i,E.line(id+'.topic').text,D.BOONS[id].text);
      }
    }
    const groups = {stops:'stops', changes:'parts', body:'parts', test:'tests', bills:'bills'};
    for (const key of seen) {
      if (key === 'big:harvest') continue;
      const item = entry(key), id = groups[item?.group];
      if (id && nodes.has(id)) fact(id,key,item.name,item.text);
    }
    for (const id of Object.keys(s.kept)) {
      if (!D.PARTS[id]) continue;
      const lv = E.level(s,id);
      const list = (lv ? ['level ' + (lv + 1)] : []).concat(E.keptChanges(s,id).map(ch => D.CHANGES[ch].name));
      if (list.length) fact('parts','kept:'+id,D.PARTS[id].name,'Kept · ' + list.join(', '));
    }
    return nodes;
  }

  const ink = typeof module !== 'undefined' ? require('./icons.js') : root.PLEB_ICON;
  // Reuse the object that introduced the clue on the road or in Messages.
  const sketches = {
    pay:'market', runs:'fallen', finish:'road', loss:'fallen', limits:'bills',
    places:'parts', fifth:'parts', carry:'parts', grow:'stops', collection:'harvest', aim:'system', reply:'signal',
    memory:'signal', 'bill:debt':'market', 'bill:offload':'system', 'bill:load':'checks',
    'change:certified':'stop:certifier', ...Object.fromEntries(E.TRACK_IDS.map((id,i) => ['gift'+i,id]))
  };
  const details = new Set(['look','again','hold','break']);
  function iconFor(id, key) {
    if (key.startsWith('big:')) return key.slice(4);
    if (key.startsWith('stop:') || details.has(key)) return key;
    return sketches[key] || id;
  }

  // Freeze the batch at settlement. Future previews belong to their own
  // test. An empty batch is still settled, even if Messages adds a fact later.
  const testId = s => [s.run,s.seed,s.step].join('-');
  function settle(k, s) {
    if (!s.test || (!s.test.result && s.over?.kind !== 'fall') || s.over?.kind === 'left') return;
    const id = testId(s);
    if (k.recap?.id === id) return;
    const keys = (k.arrivals || []).filter(key => !memories.has(key) &&
      (!key.startsWith('big:') || key === 'big:' + s.test.variant));
    // The first review explains one turn. Details the player already saw
    // (such as the heap and carried parts) stay on the map without spilling
    // into the next review.
    if (firstTest(s)) {
      const basics = s.test.result ? ['tests','market','checks'] :
        keys.filter(key => key.startsWith('bill:') && s.bills[key.slice(5)] >= E.billLimit(s));
      dismiss(k, keys.filter(key => !basics.includes(key)));
      k.recap = {id, keys:basics.filter(key => keys.includes(key))};
    } else k.recap = {id, keys};
  }

  function recap(s,k) {
    if (!k.recap?.keys.length || k.recap.id !== testId(s)) return [];
    return arrivals(s, k, k.recap.keys);
  }

  // Same text and icons as the map. Only report the rule itself.
  function arrivals(s, k, keys = k.arrivals) {
    if (!keys?.length) return [];
    const items = new Map();
    for (const [id, clues] of build(s,k)) {
      for (const clue of clues) if (keys.includes(clue.key)) {
        items.set(clue.key, {...clue, icon:iconFor(id, clue.key)});
      }
    }
    return keys.map(key => items.get(key)).filter(Boolean);
  }

  function branches(id, items, recent, esc, emblem) {
    const scraps = [];
    for (const item of items) {
      scraps.push({...item, heading:item === items[0] ? '' : item.name});
      if (item.question) scraps.push({text:item.question, open:true});
    }
    const note = (item, i) => {
      const {key, heading, text, open} = item;
      let icon = '';
      if (heading) {
        const drawing = item.icon || iconFor(id, key);
        icon = key.startsWith('big:') ? emblem(drawing) : ink(drawing);
      }
      const turn = [-1.5,1.4,-.7,1.2,-1,1.8][i%6];
      const memory = item.example ? `<span class="memory"><strong>${esc(item.example.where)}</strong>${esc(item.example.text)}</span>` : '';
      const thoughts = (item.thoughts || []).map(({id, title}) =>
        `<button class="thought-link" data-thought="${id}">${esc(title)} · In conversation ↗</button>`).join('');
      return `<div class="scrap${item.focused ? ' selected-note' : ''}${open ? ' question' : ''}${recent.has(key) ? ' discovered' : ''}" style="--order:${i};--tilt:${turn}deg;--delay:${i*32}ms">
        ${heading ? '<b>' + icon + esc(heading) + '</b>' : ''}${esc(text)}${memory}${thoughts}</div>`;
    };
    // The main observation hangs from the hub on busy branches. Stagger
    // the remaining notes on either side and let their text set the height.
    const center = scraps.length !== 2;
    const sides = ['', ''];
    scraps.forEach((item,i) => {
      if (center && i === 0) return;
      const side = (i - Number(center)) % 2;
      sides[side] += note(item,i);
    });
    return `<div class="branch" id="clue-${id}" hidden role="group" aria-label="${esc(items[0].name)}">
      <svg class="threads" aria-hidden="true"></svg>
      <div class="fan">${sides[0]}</div>
      <div class="hub">${center ? note(scraps[0],0) : ''}</div>
      <div class="fan">${sides[1]}</div>
    </div>`;
  }
  function html(s, k, esc, emblem, meters, focus, glyph) {
    const nodes = build(s,k,meters), recent = new Set(root.PLEB_JOURNAL ? [] : k.recent);
    root.PLEB_JOURNAL?.annotate(nodes,s,k,focus);
    const notes = root.PLEB_ENCOUNTERS?.annotate(nodes,s,k,esc,ink,glyph);
    if (root.PLEB_NOTEBOOK) return root.PLEB_NOTEBOOK.html(s,k,nodes,notes,esc,ink,iconFor);
    const start = s.over ? 'you' : s.step === 5 && nodes.has('harvest') ? 'harvest' :
      ['act','setup'].includes(s.phase) ? 'tests' : 'you';
    const points = {...pins};
    if (!nodes.has('fallen')) points.system = ['The System',72,36,83,54];
    if (root.PLEB_ENCOUNTERS) {
      points.signal = ['The voice', ...points.signal.slice(1)];
      points.system = ['Assistant', ...points.system.slice(1)];
    }
    if (s.intro && !s.test) {
      points.stops = ['Stops',30,33,28,27];
      points.parts = ['Parts',50,33,50,44];
      points.you = ['You',50,60,50,66];
    }
    const links = threads.slice();
    if (!nodes.has('fallen') && nodes.has('signal')) links.push(['you','signal',true]);
    const lines = offset => {
      const paths = [];
      for (const [a,b,question] of links) {
        if (!nodes.has(a) || !nodes.has(b)) continue;
        const [x,y] = points[a].slice(offset), [u,v] = points[b].slice(offset);
        let mid = 'L';
        // Route longer threads around the intervening pins.
        if ((!s.intro || s.test) && a === 'stops' && b === 'parts') mid = offset === 1 ? 'Q30 -13 ' : 'Q50 -8 ';
        if (a === 'boons') mid = offset === 1 ? 'Q63 79 ' : 'Q32 54 ';
        if (a === 'harvest' && b === 'system' && offset === 3) mid = 'Q52 56 ';
        if (a === 'tests' && b === 'harvest' && offset === 3) mid = 'Q32 57 ';
        if (b === 'unknown' && a === 'you') mid = offset === 1 ? 'Q60 68 ' : 'Q35 67 ';
        if (b === 'unknown' && a === 'system') mid = offset === 1 ? 'Q88 47 ' : 'Q78 79 ';
        paths.push(`<path data-link="${a} ${b}" class="${question ? 'loose ' : ''}${a === start || b === start ? 'lit' : ''}" d="M${x} ${y}${mid}${u} ${v}"/>`);
      }
      return `<svg aria-hidden="true" class="threads ${offset === 1 ? 'wide' : 'narrow'}" viewBox="0 0 100 100" preserveAspectRatio="none">${paths.join('')}</svg>`;
    };
    let board = '', details = '';
    for (const [id, items] of nodes) {
      const [name,x,y,sx,sy] = points[id];
      const newKeys = items.map(i => i.key).filter(key => recent.has(key));
      const isNew = newKeys.length > 0;
      const size = items.length + items.filter(item => item.question).length;
      const thought = notes?.last[id];
      const shared = notes?.sharedPins.has(id) ? '<span class="paired-mark" title="Both voices">' + ink('system') + ink('signal') + '</span>' : '';
      const count = !notes && size > 1 ? `<small aria-hidden="true">${size}</small>` : '';
      board += `<button class="pin pin-${id}${isNew ? ' discovered' : ''}" style="--x:${x}%;--y:${y}%;--sx:${sx}%;--sy:${sy}%"
        data-pin="${id}" ${thought ? 'data-topic-page="' + thought + '"' : ''} data-new="${esc(newKeys.join(' '))}" aria-controls="${thought ? 'reflections' : 'clue-' + id}" aria-expanded="false" aria-label="${name}${isNew ? ', new' : ''}">
        <span class="plate">${ink(id)}${shared}</span><span class="pin-name">${name}${count}</span></button>`;
      if (!thought) details += branches(id,items,recent,esc,emblem);
    }
    return `<dialog class="knowledge" aria-labelledby="map-title"><div class="notebook">
      <div class="map-head"><h2 id="map-title">What you know</h2><span>Body ${esc(s.run)} · Step ${esc(s.step+1)}</span>
        ${notes?.pathButton || ''}
        <button class="map-back" hidden>← All clues</button>
        <button class="map-close" aria-label="Close map" data-ui="close" autofocus>×</button></div>
      <div class="canvas">${lines(1)}${lines(3)}${board}${details}${notes?.reader || ''}</div>
      <div class="map-foot"><span>Choose a clue</span><span class="thread-key">Open question</span>${notes?.shortcut || ''}
        <button data-ui="forget">Forget everything</button></div>
    </div></dialog>`;
  }

  // Measure the paper, not the animated pin. The pin and the threads
  // share a destination even when the map is resized mid-transition.
  function drawBranch(branch) {
    const svg = branch.querySelector('svg.threads');
    const x = branch.clientWidth / 2, y = branch.clientHeight * .44;
    const paths = [];
    for (const paper of branch.querySelectorAll('.scrap')) {
      const column = paper.parentElement;
      const u = column.offsetLeft + paper.offsetLeft + paper.offsetWidth / 2;
      const v = column.offsetTop + paper.offsetTop + paper.offsetHeight / 2;
      const loose = paper.classList.contains('question');
      paths.push(`<path class="${loose ? 'loose' : ''}" d="M${x} ${y} Q${(x+u)/2} ${(y+v)/2+8} ${u} ${v}"/>`);
    }
    svg.innerHTML = paths.join('');
  }

  function mount(dialog, close, onRead, initialPin, savePins) {
    if (root.PLEB_NOTEBOOK) return root.PLEB_NOTEBOOK.mount(dialog,close,initialPin,savePins);
    const board = dialog.querySelector('.canvas');
    const back = dialog.querySelector('.map-back');
    const buttons = board.querySelectorAll('[data-pin]');
    const reader = board.querySelector('#reflections');
    const trail = reader?.querySelector('[data-page="path"]');
    const showPath = trail && root.PLEB_PATH.mount(trail);
    const hint = dialog.querySelector('.map-foot span');
    let active, branch;
    const observer = new ResizeObserver(() => {
      if (!dialog.isConnected) observer.disconnect();
      else if (branch && branch.querySelector('svg.threads')?.getClientRects().length) drawBranch(branch);
    });
    function collapse() {
      observer.disconnect();
      for (const note of branch.querySelectorAll('.discovered')) note.classList.remove('discovered');
      branch.hidden = true;
      dialog.scrollTop = 0;
      active.setAttribute('aria-expanded','false');
      board.classList.remove('expanded', 'reflecting');
      back.hidden = true;
      hint.textContent = 'Choose a clue';
      for (const pin of buttons) pin.inert = false;
      active.focus({preventScroll:true});
      active = branch = null;
    }
    function read(id, visit) {
      for (const page of reader.querySelectorAll('[data-page]')) {
        page.hidden = page.dataset.page !== id;
        for (const detail of page.querySelectorAll('details')) detail.open = false;
      }
      for (const tab of reader.querySelectorAll('nav > [data-thought]'))
        tab.setAttribute('aria-current', String(tab.dataset.thought === id));
      dialog.scrollTop = 0;
      if (id === 'path') {
        showPath(visit);
        reader.querySelector('.my-path h3').focus({preventScroll:true});
        return;
      }
      const entry = visit && reader.querySelector('[data-visit="' + visit + '"]');
      if (entry) {
        for (let parent = entry.closest('details'); parent; parent = parent.parentElement.closest('details'))
          parent.open = true;
        entry.tabIndex = -1;
        entry.focus({preventScroll:true});
        entry.scrollIntoView({block:'center', behavior:'instant'});
      } else reader.querySelector('article:not([hidden]) h3').focus({preventScroll:true});
    }
    function expand(pin, page = pin.dataset.topicPage) {
      if (pin.dataset.new) {
        if (!onRead(pin.dataset.new.split(' '))) return;
        pin.dataset.new = '';
        pin.classList.remove('discovered');
        pin.setAttribute('aria-label', pins[pin.dataset.pin][0]);
      }
      active = pin;
      branch = board.querySelector('#' + pin.getAttribute('aria-controls'));
      pin.setAttribute('aria-expanded','true');
      for (const other of buttons) other.inert = other !== pin;
      board.classList.add('expanded');
      back.hidden = branch.hidden = false;
      hint.textContent = 'Click the center to return';
      dialog.scrollTop = 0;
      if (page) {
        board.classList.add('reflecting');
        return read(page);
      }
      observer.observe(branch);
      const selected = branch.querySelector('.selected-note');
      if (selected) selected.scrollIntoView({block:'center', behavior:'instant'});
    }
    dialog.oncancel = e => {
      e.preventDefault();
      if (active) collapse();
      else close();
    };
    dialog.onclick = e => {
      if (e.target === dialog) return close();
      const link = e.target.closest('[data-thought]');
      const topic = link?.dataset.thought;
      const clue = e.target.closest('[data-clue]')?.dataset.clue;
      if (topic && branch === reader) return read(topic, link.dataset.revisit);
      if (topic || clue) {
        if (active) collapse();
        if (topic === 'path') return expand(board.querySelector('[data-pin="signal"]'), topic);
        const target = clue ? board.querySelector('[data-pin="' + clue + '"]') :
          board.querySelector('[data-topic-page="' + topic + '"]') || board.querySelector('[data-pin="system"]');
        return expand(target, topic);
      }
      const pin = e.target.closest('[data-pin]');
      if (active && (pin || e.target === back || e.target === board)) collapse();
      else if (pin) expand(pin);
    };
    dialog.showModal();
    if (initialPin) {
      const pin = board.querySelector(`[data-pin="${initialPin}"]`);
      if (pin) expand(pin);
    }
  }
  const api = {build, remember, settle, recap, arrivals, dismiss, readClues, html, mount, ink};
  if (typeof module !== 'undefined') module.exports = api;
  else root.PLEB_KNOWLEDGE = api;
})(globalThis);
