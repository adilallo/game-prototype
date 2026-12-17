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
    const [kind, id] = key.split(':');
    const table = {big:D.TESTS, stop:D.STOPS, change:D.CHANGES}[kind];
    if (table && Object.hasOwn(table, id)) {
      const spec = table[id];
      return {group: {big:'test', stop:'stops', change:'changes'}[kind], name:spec.name, text:spec.cue || spec.text};
    }
  }

  // These facts also work for saves made before the map existed. Only an
  // opened exchange can reveal its source or the presence of a callback.
  function evidence(s) {
    const c = s.way.channel;
    const keys = new Set(s.seen);
    if (s.parts.some(p => p.played)) keys.add('again');
    if (s.parts.some(p => !p.shown)) keys.add('carry');
    if (s.bodies.length) keys.add('fallen');
    if (s.bodies.some(b => b.read)) keys.add('body');
    if (c.transcript.length || s.way.inbox.length) keys.add('signal');
    if (c.transcript.some(m => m.you)) keys.add('reply');
    if (c.talk.history.length) keys.add('progress');
    if (c.talk.history.some(h => h.reference) || (c.pending?.read && c.pending.reference)) keys.add('memory');
    if (c.talk.held.length) keys.add('boons');
    for (const i of c.talk.held) keys.add('gift'+i);
    if (c.unlocked > 3) keys.add('places');
    return keys;
  }

  function remember(k, s) {
    for (const key of evidence(s)) {
      if (k.seen[key]) continue;
      k.seen[key] = true;
      if (s.seen.includes(key) && !entry(key)) continue;
      (k.recent ??= []).push(key);
      k.fresh = k.recent.length;
    }
  }

  // Only the clues a player actually unfolded have been read. The map and
  // message badges are independent, including when a question is waiting.
  function readClues(k, keys) {
    k.recent = (k.recent || []).filter(key => !keys.includes(key));
    k.fresh = k.recent.length;
  }

  function build(s, k) {
    const c = s.way.channel, tag = E.nameTag(s);
    const seen = new Set([...Object.keys(k.seen), ...evidence(s)]);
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
    add('you', last ? 'You escaped without leaving this body behind.' :
      s.over && !s.over.nobody ? help('fall') :
      'Your parts in view are worth ' + value + '. Broken parts normally count for nothing.',
      last ? 'Who got out?' : s.over && !s.over.nobody ? 'What will wake up next time?' : fallen ? 'Which part of me woke up again?' : 'If I replace every part, am I still me?');
    fact('you', 'runs', 'Record', 'Runs ended ' + ended + '  /  Bodies on the road ' + s.bodies.length);
    add('road', E.STEPS + ' steps. A stop, then a test. Every second test has a special rule.');
    fact('road','finish','Escape', 'Finish the four-turn final test with ' + target + ' or more to escape.');
    fact('road','loss','Falling','A loss leaves a body. Escape leaves none. Stopping by choice leaves one only after the first test.');
    add('stops', 'Take what you need before the next test. You can also move on.');
    add('parts', places + ' places open. The number is value. Red diamonds show Condition. A broken part still occupies a place.');
    fact('parts','signs','Signs','The word tells you the role. The shape marks the family. Different roles can share a sign.');
    fact('parts','places','Growth', help('places') + (last ? '' : ' This body can reach ' + c.eligible + '. The next can reach ' + c.unlocked + '.'));
    add('tests', R.turns + ' turns per test, except the four-turn final. ' + help('test'));
    fact('tests','pay','Payout', 'Each of the first five passes pays ' + R.payout + ' Credit before deductions. ' +
      (R.missEnds ? 'Miss and the run ends.' : 'A miss costs ' + R.failDebt + ' Debt.'));
    const bills = 'Bills take effect at ' + R.billActsAt + '. Any bill at ' + R.billMax + ' ends the run.';
    if ([...seen].some(key => key.startsWith('bill:'))) add('bills', bills);
    else fact('road','limits','Bills',bills);
    add('market','The roll changes value for this test. It normally lands once, on the first part you use each turn.');
    fact('market','hold','Hold','Hold puts the roll on the first target, if any.');
    add('checks','An ordinary check takes 1 Condition from a working part in view.');
    fact('checks','break','Breakage','At 0 Condition a part breaks. It still takes a place.');
    add('system','The System gives you a name and measures your value.',
      seen.has('big:harvest') ? 'Why help me build what it takes away?' : 'What does it want me to be worth?');
    add('name', tag.title ? '“' + tag.title + '”' : 'The System has left the name blank.',
      'Is it naming me or the parts I wear?');
    if (fallen) {
      const previous = s.bodies.at(-1);
      const place = Number.isInteger(previous?.step) ? 'The last one fell at step ' + (previous.step + 1) + '.' : '';
      add('fallen', 'The road keeps the last ' + R.bodiesMax + ' fallen bodies where they fell. ' + place, 'If that’s me, who’s looking?');
    }
    if (!fallen && !last) add('unknown', 'The System measures the body. The target keeps rising.', 'What happens to me if I fall short?');
    if (seen.has('body')) add('tags', D.KNOW.body.text, 'Why keep the last name it gave me?', 'body');
    if (seen.has('big:harvest')) {
      const aim = s.test?.variant === 'harvest' && !s.over ? value + ' / ' + target + ' value. ' : '';
      add('harvest', aim + 'Finish turn four with ' + target + ' or more to escape. ' + help('harvest'),
        'Why does it take the best part first?', 'big:harvest');
      fact('harvest','aim','Target','After actions and the market, the System aims for the most valuable working part in view it can hit. Certified parts win ties.');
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
      if (c.talk.history.length) fact('signal','progress','Replies','Only the final reply can advance a track. The first boon needs two marks on one track. Later boons need three. You can escape without replying.');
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

  // Ink drawings share a 48-unit plate. The heart and the pupil use the
  // same red as the speculative threads.
  const drawings = {
    map: '<path d="M3 10 16 5l16 6 13-6v33l-13 5-16-6-13 6ZM16 5v32m16-26v32M7 29q4-11 12-7t9-5"/><circle cx="35" cy="19" r="5"/><path d="m34 24-6 9M8 16l5 5m0-5-5 5"/>',
    unknown: '<path d="M13 14C11 1 36 0 34 14c-1 9-14 8-13 18M19 40l1 1M9 44l26-3" stroke-width="3.5"/>',
    you: '<path d="M5 43l2-10q1-4 9-6l3-2v-5q-2-1-3-6V9a8 8 0 0 1 16 0v5q-1 5-3 6v5l3 2q8 2 9 6l2 10M19 25l5 4 5-4M10 43l2-7m26 7-2-7M16 12q5 4 16 0M18 16l12-2m-11 4 10-2m-9 4 8-2M12 30l7 3m17-3-5 2M13 34l5 2m17-2-4 2M14 38l5 2m15-2-5 2"/><path class="ink-red" d="M24 42c-12-9-3-15 0-9 4-6 12 0 0 9Z"/>',
    system: '<path d="M2 24Q24-3 46 24 24 51 2 24ZM6 18Q24 1 42 18M8 32q16 15 32 0M24 1v5M12 4l2 5M36 4l-2 5M3 11l4 3m38-3-4 3M24 42v5M12 44l2-4m22 4-2-4"/><circle cx="24" cy="24" r="10"/><circle class="ink-red" cx="24" cy="24" r="5"/><circle fill="white" stroke="none" cx="26" cy="22" r="1.5"/>',
    road: '<path d="M4 41C38 28 0 22 26 15 36 12 23 9 22 6M37 41C45 29 12 24 32 16 41 12 26 10 24 6M20 40l4-5m1-5-2-3m-1-5v-2M2 16h12m23 0h9M9 29V6m0 1h9l3 3-3 3H9M3 31l-1-3m3 3 1-4m35-3 1-3m1 4 3-3"/>',
    name: '<path d="M5 12h38v27H5ZM9 15h30M26 20h12M26 25h9M10 34h28M9 30q7-9 13 0ZM16 26a4 4 0 1 1 .1 0M19 9l5-5 5 5"/>',
    parts: '<path d="M26 44C16 41 5 30 9 20q2-5 9-5L16 5l5-1 2 8q5-6 11 0l5-3 2 5-8 4q6 4 3 15l-3 9ZM24 16l4-4m-12 4q-5 5-4 10m8-4q0-6 6-6l7 2m-14 3-6 3m6-3q6 4 5 10l4 8m-4-12 6-4m-5 3-6 4m2-2-4-1m8 6 5-3m0 6 4-3M27 10V4l4 1v4M9 21l-3-6 4-2 2 4"/>',
    stops: '<path d="M4 22 10 8h28l6 14M4 22a5 5 0 0 0 10 0 5 5 0 0 0 10 0 5 5 0 0 0 10 0 5 5 0 0 0 10 0ZM8 27v14h32V27M14 22l3-14m7 14V8m10 14L31 8M13 41V30h9v11m5-10h9v5h-9zM4 41h40"/>',
    tests: '<path d="M5 13 24 3l19 10v22L24 45 5 35ZM5 13l19 10 19-10M24 23v22"/><g fill="currentColor"><circle cx="24" cy="13" r="2"/><circle cx="11" cy="23" r="1.6"/><circle cx="18" cy="34" r="1.6"/><circle cx="38" cy="21" r="1.6"/><circle cx="34" cy="28" r="1.6"/><circle cx="30" cy="35" r="1.6"/></g>',
    market: '<ellipse cx="18" cy="28" rx="14" ry="8"/><path d="M4 28v6a14 8 0 0 0 28 0v-6M8 34v5m4-4v5m4-4v5m4-5v4m4-5v4M13 28h10m-5-3v6M21 17a12 12 0 1 1 14 12M25 18l11-5"/>',
    checks: '<path d="M24 3 41 24 24 45 7 24ZM24 10l11 14-11 14-11-14ZM16 24h16M24 3v7m0 28v7M7 24h6m22 0h6"/>',
    bills: '<path d="M10 4h28v40l-5-4-5 4-5-4-5 4-4-4-4 4ZM16 11h16M16 17h7m5 0h4M16 23h7m5 0h4M16 29h16m-4 5h4"/>',
    fallen: '<path d="M17 39v-5q-13-4-10-17a17 15 0 0 1 34 0q3 13-10 17v5l-5 3h-4ZM18 35h12m-8 1v5m4-5v5m-4-11 2-4 2 4M14 13l6-5m-2 5 8-6m-3 6 6-4"/><path fill="currentColor" d="M12 19q3-4 9 0 0 8-7 6ZM36 19q-3-4-9 0 0 8 7 6Z"/>',
    tags: '<path d="M6 24 26 5h12l5 5v13L23 43ZM16 23l10 10m-6-14 10 10m-5-14 6 6M35 13Q46 1 46 7"/><circle cx="35" cy="13" r="3"/>',
    harvest: '<path d="M9 45 33 6m-6 2Q5 11 4 33 12 18 30 15l8 5 3-6-8-5M18 36l-6-3m8 0-6-3"/><path class="ink-red" d="M34 26l6 9-6 9-6-9Z"/>',
    signal: '<path d="M3 24h6l4-9 5 22L23 6l4 35 5-25 4 13 3-5h6M5 16q2-6 7-9m31 9q-2-6-7-9M5 32q2 6 7 9m31-9q-2 6-7 9"/>',
    boons: '<path d="M24 3Q26 22 44 24 26 26 24 45 22 26 4 24 22 22 24 3ZM11 11l5 5m16 16 5 5M37 11l-5 5M11 37l5-5"/><circle cx="24" cy="24" r="4"/>'
  };
  const ink = id => '<svg aria-hidden="true" viewBox="0 0 48 48">' + drawings[id] + '</svg>';
  // A question gets its own scrap of paper, joined with the same broken
  // thread as the questions in the overview. Facts are readable in place.
  const sketches = {
    pay:'market', runs:'fallen', finish:'road', loss:'fallen', limits:'bills',
    places:'parts', carry:'parts', grow:'stops', collection:'harvest', aim:'system', reply:'signal',
    memory:'signal', 'bill:debt':'market', 'bill:offload':'system', 'bill:load':'checks',
    'stop:heap':'parts', 'stop:lender':'market', 'stop:desk':'road',
    'stop:certifier':'name', 'change:certified':'name'
  };
  const detailInk = {
    'stop:clinic':'M9 3h6v6h6v6h-6v6H9v-6H3V9h6Z',
    'stop:dispensary':'M4 12l8-8a5.6 5.6 0 0 1 8 8l-8 8a5.6 5.6 0 0 1-8-8Zm4-4 8 8',
    look:'M16 16l6 6M18 10a8 8 0 1 1-16 0 8 8 0 1 1 16 0ZM6 10q0-4 4-4',
    again:'M3 11a9 9 0 1 1 2 7M3 4v7h7',
    hold:'M7 5v14M17 5v14',
    break:'M12 2 4 12l8 10 8-10ZM13 4l-3 7h4l-3 9'
  };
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
        if (key.startsWith('big:')) icon = emblem(key.slice(4));
        else if (detailInk[key]) icon = `<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${detailInk[key]}"/></svg>`;
        else icon = ink(sketches[key] || id);
      }
      const turn = [-1.5,1.4,-.7,1.2,-1,1.8][i%6];
      return `<div class="scrap${open ? ' question' : ''}${recent.has(key) ? ' discovered' : ''}" style="--order:${i};--tilt:${turn}deg;--delay:${i*32}ms">
        ${heading ? '<b>' + icon + esc(heading) + '</b>' : ''}${esc(text)}</div>`;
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
  function html(s, k, esc, emblem) {
    const nodes = build(s,k), recent = new Set(k.recent);
    const start = s.over ? 'you' : s.step === 5 && nodes.has('harvest') ? 'harvest' :
      ['act','setup'].includes(s.phase) ? 'tests' : 'you';
    const points = {...pins};
    if (!nodes.has('fallen')) points.system = ['The System',72,36,83,54];
    const links = threads.slice();
    if (!nodes.has('fallen') && nodes.has('signal')) links.push(['you','signal',true]);
    const lines = offset => {
      const paths = [];
      for (const [a,b,question] of links) {
        if (!nodes.has(a) || !nodes.has(b)) continue;
        const [x,y] = points[a].slice(offset), [u,v] = points[b].slice(offset);
        let mid = 'L';
        // Route longer threads around the intervening pins.
        if (a === 'stops' && b === 'parts') mid = offset === 1 ? 'Q30 -13 ' : 'Q50 -8 ';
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
      const count = size > 1 ? `<small aria-hidden="true">${size}</small>` : '';
      board += `<button class="pin pin-${id}${isNew ? ' discovered' : ''}" style="--x:${x}%;--y:${y}%;--sx:${sx}%;--sy:${sy}%"
        data-pin="${id}" data-new="${esc(newKeys.join(' '))}" aria-controls="clue-${id}" aria-expanded="false" aria-label="${name}${isNew ? ', new' : ''}">
        <span class="plate">${ink(id)}</span><span class="pin-name">${name}${count}</span></button>`;
      details += branches(id,items,recent,esc,emblem);
    }
    return `<dialog class="knowledge" aria-labelledby="map-title"><div class="notebook">
      <div class="map-head"><h2 id="map-title">What you know</h2><span>Body ${esc(s.run)} · Step ${esc(s.step+1)}</span>
        <button class="map-back" hidden>← All clues</button>
        <button class="map-close" aria-label="Close map" data-ui="close" autofocus>×</button></div>
      <div class="canvas">${lines(1)}${lines(3)}${board}${details}</div>
      <div class="map-foot"><span>Choose a clue</span><span class="thread-key">Open question</span>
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

  function mount(dialog, close, onRead) {
    const board = dialog.querySelector('.canvas');
    const back = dialog.querySelector('.map-back');
    const buttons = board.querySelectorAll('[data-pin]');
    const hint = dialog.querySelector('.map-foot span');
    let active, branch;
    const observer = new ResizeObserver(() => {
      if (!dialog.isConnected) observer.disconnect();
      else if (branch && branch.querySelector('svg.threads').getClientRects().length) drawBranch(branch);
    });
    function collapse() {
      observer.disconnect();
      for (const note of branch.querySelectorAll('.discovered')) note.classList.remove('discovered');
      branch.hidden = true;
      dialog.scrollTop = 0;
      active.setAttribute('aria-expanded','false');
      board.classList.remove('expanded');
      back.hidden = true;
      hint.textContent = 'Choose a clue';
      for (const pin of buttons) pin.inert = false;
      active.focus({preventScroll:true});
      active = branch = null;
    }
    function expand(pin) {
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
      observer.observe(branch);
    }
    dialog.oncancel = e => {
      e.preventDefault();
      if (active) collapse();
      else close();
    };
    dialog.onclick = e => {
      if (e.target === dialog) return close();
      const pin = e.target.closest('[data-pin]');
      if (active && (pin || e.target === back || e.target === board)) collapse();
      else if (pin) expand(pin);
    };
    dialog.showModal();
  }
  const api = {build, remember, readClues, html, mount, ink};
  if (typeof module !== 'undefined') module.exports = api;
  else root.PLEB_KNOWLEDGE = api;
})(globalThis);
