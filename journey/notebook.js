// What you know is a view of the current body and the player's existing
// evidence. Bookmarks store identifiers, never another copy of the run.
(() => {
  const E = window.PLEB_ENGINE, D = window.PLEB_DATA;
  const star = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2Q13 11 22 12Q13 13 12 22Q11 13 2 12Q11 11 12 2Z"/></svg>';
  const arrow = '<span class="go" aria-hidden="true">→</span>';

  function unread(k) {
    return (k.pins || []).filter(key => key.startsWith('question:') && k.questionUpdates?.[key.slice(9)])
      .map(key => key.slice(9));
  }
  function badge(k) {
    const label = unread(k).length ? 'Pinned question updated' : k.notebookFresh ? 'New discovery' : '';
    return label ? `<i class="dot pin-alert" role="img" aria-label="${label}"></i>` : '';
  }
  function setPins(k,pins,readQuestion) {
    k.pins = pins;
    for (const id of Object.keys(k.keptQuestions || {}))
      if (!pins.includes('question:'+id)) delete k.keptQuestions[id];
    for (const id of Object.keys(k.questionUpdates || {}))
      if (id === readQuestion || !pins.includes('question:'+id)) delete k.questionUpdates[id];
  }

  function filedRecords(s,k,esc) {
    const c=s.way.channel;
    const rows=[];
    const item=(label,text)=>rows.push(`<details class="example"><summary>${esc(label)}</summary><p>${esc(text)}</p></details>`);
    if (s.stamp || s.pastTests?.length || Object.values(s.test?.review || {}).some(Boolean)) {
      if (!window.PLEB_NAMING) item('Why did I keep my name?',s.name.own ? 'The chosen part provides your name while it stays in view.' :
        'The System keeps the two leading kinds of work until one leaves view or another leads it by two uses.');
      if (!window.PLEB_NAMING && s.renaming?.from && !s.name.own) {
        const {head,lead}=s.renaming.from;
        item('What changed?',E.nameOf(head,lead)+' → '+E.nameTag(s).title);
      }
      item('What if I stop working?', 'Hold skips your action. The market and check continue. Working parts in view still count.');
    }
    if (s.parts.some(p=>!p.shown)) item('Why carry a reserve?', 'It can replace a part in view when you arrange. It normally adds no Value in reserve.');
    if (s.parts.some(p=>!E.working(p))) item('What broke?', 'A part at zero Condition cannot act. Repair it or change what is in view.');
    if (s.bodies?.some(b=>b.tag)) item('What stays on the road?', 'The tag belongs to that body. A new body earns its own name.');
    const prior=new Set();
    for (const note of [...Object.values(k.assistant || {}),...Object.values(k.heard || {})]) {
      if (!note.text || (!note.reply && !note.id) || prior.has(note.text)) continue;
      prior.add(note.text);
      item('System assistant · '+(note.reply || note.where || 'Earlier record'),note.text);
    }
    for (const note of k.observations || []) if (!prior.has(note.text)) {
      item('The Voice · '+note.reply,note.text);
      prior.add(note.text);
    }
    for (const line of c.connected?.log || []) if (line.role==='system' && !prior.has(line.text)) {
      item('System record · Body '+line.body,line.text);
      prior.add(line.text);
    }
    if (c.archivedPending?.prompt?.scene && Array.isArray(c.archivedPending.steps)) {
      const old=c.archivedPending;
      item('Earlier Voice · Unfinished', [E.line.present(old.prompt).text,...old.steps.map(x=>x.selected.text)].join(' '));
    }
    return rows.length ? '<h4>Records</h4>'+rows.join('') : '';
  }
  function html(s,k,nodes,notes,esc,ink,iconFor) {
    const {topics = [], last = {}, latest, articles, trail} = notes || {};
    const now = topics.find(t => t.id === latest);
    const questions = topics.filter(t => t.id !== 'guide');
    const title = window.PLEB_NAMING ? '' : E.nameTag(s).title;
    const places = E.slotsOf(s);
    const visible = s.parts.filter(E.isShown);
    const pins = Array.isArray(k.pins) ? k.pins : [];
    const pages = [];
    const row = (to, icon, name, detail = '') => `<button class="book-row" data-to="${to}">
      ${ink(icon)}<span>${esc(name)}${detail ? '<small>'+esc(detail)+'</small>' : ''}</span>${arrow}</button>`;
    const group = (name,content) => content ? `<h4>${esc(name)}</h4>${content}` : '';
    const steps = `<div class="sequence" aria-label="Turn order">
      ${ink('parts')}Choose <span>→</span> ${ink('market')}Roll <span>→</span> ${ink('checks')}Check</div>`;
    const bookmark = (key, label) => `<button class="keep" data-keep="${esc(key)}" data-label="${esc(label)}"
      aria-pressed="${pins.includes(key)}" aria-label="Pin ${esc(label)}">${star}<span>Pin</span></button>`;
    const related = id => questions.filter(t => t.pin === id && t.id !== 'families').map(t =>
      `<button class="related" data-thought="${t.id}">${esc(t.question)} ↗</button>`).join('');
    const paired = t => t.both ? '<span class="paired-mark">Both voices</span>' :
      t.speaker === 'signal' ? 'The voice' : t.speaker === 'road' ? 'On the road' : 'Assistant';
    const questionList = questions.map(t => `<button class="book-row subject" data-thought="${t.id}"
      ${last.signal === t.id ? 'data-pin="signal"' : ''}>${ink(t.pin)}
      <span><small>${esc(t.title)} · <span class="accounts">${paired(t)}</span></small>${esc(t.question)}</span>${arrow}</button>`).join('');

    function arrivals() {
      const pool = Object.keys(s.way.channel.laterParts);
      const rows = pool.map(id => {
        const part = D.PARTS[id];
        const detail = window.PLEB_FAMILIES.known(k,part.family) ? part.family : 'Available';
        return `<li>${ink(id)}<span>${esc(part.name)}<small>${esc(detail)}</small></span></li>`;
      });
      return `<p>These parts can appear in new bodies and at scrap heaps.</p>
        ${rows.length ? '<ul class="available-parts">'+rows.join('')+'</ul>' : ''}`;
    }
    function fact(id, item, label = item.name, detail = '') {
      const {key,text,example,focused} = item;
      const icon = item.icon || iconFor(id,key);
      const visit = example ? `<details class="example"><summary>${esc(example.where)}</summary>
        <p>${esc(example.text)}</p></details>` : '';
      return `<details class="fact${focused ? ' selected-note' : ''}" data-fact="${esc(key)}">
        <summary>${ink(icon)}<span>${esc(label)}${detail ? '<small>'+esc(detail)+'</small>' : ''}</span></summary>
        <div class="reading">${key === 'tests' ? steps : ''}${key === 'laterParts' ? arrivals() : '<p>'+esc(text)+'</p>'}${visit}${key === id || key === 'big:harvest' ? related(id) : ''}
          ${bookmark(key,label)}</div></details>`;
    }
    const all = id => nodes.get(id) || [];
    function list(id, items = all(id)) {
      return items.map(item => fact(id,item)).join('');
    }
    const component = item => /^(part|dose):/.test(item.key);
    const parts = all('parts');
    const part = key => parts.find(item => item.key === key);
    const components = parts.filter(component);
    const carried = new Set([...s.parts.filter(p => !p.shown).map(p => 'part:'+p.id), ...s.doses.map(id => 'dose:'+id)]);
    const shown = new Set(visible.map(p => 'part:'+p.id));
    const detached = components.filter(item => !shown.has(item.key) && !carried.has(item.key));
    const slots = parts.filter(item => !component(item) && !['signs','parts'].includes(item.key));
    if (part('doses')) part('doses').text = 'A dose normally adds 1 Load. It leaves your part action available.';
    const value = part('parts');
    if (value) {
      value.name = 'How value works';
      value.text = 'Only working parts in view normally count. The red diamonds show Condition. At zero, a part breaks and still takes up a place.';
    }
    const partList = ids => components.filter(item => ids.has(item.key)).map(item => {
      const p = s.parts.find(p => item.key === 'part:' + p.id);
      const stats = p && [window.PLEB_CLARITY.roleVerb(E.def(p).role), p.shown ? E.partValue(s,p) + ' value' : 'in reserve',
        p.cond + '/' + p.max + ' Condition'].join(' · ');
      return fact('parts', item, item.name, stats);
    }).join('');
    const name = all('name')[0];
    const personal = name ? fact('name', {...name, text:s.name.own ? 'I can wear a name of my own.' :
      'The System names me for the work it expects my parts to do together.'}, 'Current name', title) : '';
    const assistant = window.PLEB_CONNECTED ? filedRecords(s,k,esc) : last.system ? `<button class="related" data-pin="system" data-thought="${last.system}">The assistant ↗</button>` : '';
    const families = questions.find(t => t.id === 'families');
    const familyLink = families ? `<button class="book-row" data-thought="families">${ink('parts')}<span>Families<small>${window.PLEB_FAMILIES.recognised(k).length} identified</small></span>${arrow}</button>` : '';
    const body = `<h3>My body</h3>
      <p class="lead">${visible.length} of ${places} places filled · ${E.quote(s)} value</p>
      ${value ? fact('parts',value) : ''}
      <div data-pin="name">${personal}</div>
      ${familyLink}
      ${group('In view',partList(shown))}
      ${group('In reserve',partList(carried))}
      ${group('Using parts',list('parts',slots) + (window.PLEB_FAMILIES.eligible(s) && part('signs') ? fact('parts',part('signs'),'Roles and signs') : '') + list('boons'))}
      ${group('Pinned parts and doses',list('parts',detached))}
      ${related('you')}${assistant}`;
    const test = s.test;
    const learned = key => !!(k.seen?.[key] || k.examples?.[key] || s.seen.includes(key));
    const tested = !!(s.step || test || learned('checks') || learned('market') || s.runsEnded);
    const visited = id => k.visitedTests?.[id] || test?.variant === id || s.pastTests?.some(t => t.variant === id)
      || k.examples?.['big:'+id] || pins.includes('big:'+id);
    const active = item => item.key === 'big:'+test?.variant || item.key === 'stop:'+s.stop?.thing?.id;
    const byHere = (a,b) => Number(active(b)) - Number(active(a));
    const special = all('tests').filter(i => i.key.startsWith('big:') && visited(i.key.slice(4))).sort(byHere);
    const ordinary = all('tests').filter(i => !i.key.startsWith('big:'));
    if (!ordinary.length && s.intro === 'play') ordinary.push({key:'tests'});
    const pass = ordinary.find(i => i.key === 'tests');
    if (pass) {
      pass.name = 'How to pass';
      pass.text = 'One turn per open place, even if empty. Use a part or Hold each turn. After the last check, your value must meet the target. A miss ends the run.';
      if (test && !test.result && !s.over) pass.text += ' This test lasts ' + test.turns + ' turns. Your target is ' + test.target + '.';
    }
    const payout = ordinary.find(item => item.key === 'pay');
    if (payout) payout.text = 'Passing earns ' + D.RULES.payout + ' Credit before deductions.' +
      (visited('harvest') ? ' There’s no payout at Harvest.' : '');
    const bills = all('bills').slice(1).map(item => {
      const id = item.key.slice(5);
      return fact('bills',item,item.name,s.bills[id] ? s.bills[id] + ' of ' + E.billLimit(s) : '');
    }).join('');
    const harvest = visited('harvest') ? all('harvest') : [];
    if (harvest.length) harvest[0].text = D.TESTS.harvest.cue + ' Finish with at least ' + E.targetOf(E.STEPS-1) + ' value to escape.';
    const stops = all('stops').slice(1).sort(byHere);
    const records = list('fallen') + list('tags') + list('road',all('road').slice(1)
      .filter(i => i.key !== 'limits' && (i.key !== 'finish' || harvest.length)));
    const tests = list('tests',ordinary) + (tested ? list('market') + list('checks') : '');
    const big = list('tests',special) + list('harvest',harvest.slice(0,1));
    // Keep a long road readable. Open the current stop or test group first.
    const sections = [
      ['Stops',list('stops',stops),!test && !s.over],
      ['Tests',tests,!!test && !test.variant && !s.over],
      ['Special tests',big,!!test?.variant && !s.over],
      ['Bills',bills + related('bills'),false],
      ['Bodies on the road',records,!!s.over]
    ].filter(([,content]) => content).sort((a,b) => Number(b[2]) - Number(a[2]));
    const fold = sections.length > 3 || stops.length > 3;
    const road = `<h3>The road</h3>
      <p class="lead">${esc(all('road')[0]?.text || 'Choose what to take with you before the test.')}</p>
      ${sections.map(([label,content,active]) => fold ?
        `<details class="book-group"${active ? ' open' : ''}><summary>${label}</summary>${content}</details>` :
        group(label,content)).join('')}
      ${related('road')}`;
    const source = now ? (now.both ? 'Both voices' : now.speaker === 'road' ? 'On the road' : now.speaker === 'signal' ? 'The voice' : 'The assistant') : '';
    const featured = now ? now.question : test && !test.result ? 'What do I need to pass?' :
      s.over?.win ? 'What did I keep?' : s.over && nodes.has('fallen') ? 'What happens to a fallen body?' : 'Which parts count toward my value?';
    const destination = now ? `class="feature latest-thought" data-thought="${now.id}"` :
      `class="feature" data-to="${test && !test.result ? 'tests' : s.over && !s.over.win && nodes.has('fallen') ? 'fallen' : 'parts'}"`;
    const feature = `<button ${destination}>
      <span class="orbit">${ink(now?.pin || (test ? 'tests' : 'you'))}</span>
      <span><small>${now ? 'Latest thought · ' + source : 'On the road'}</small><strong>${esc(featured)}</strong></span>${arrow}</button>`;
    const stop = D.STOPS[s.stop?.thing?.id]?.name;
    const roadLabel = s.over?.win ? 'Escaped' : s.over ? 'Run ended' : test?.result ? 'Test ' + (s.step+1) + ' passed' :
      test ? 'Test ' + (s.step+1) + ' · Target ' + test.target : stop || 'Step ' + (s.step+1);
    const channel = window.PLEB_CONNECTED ? E.legalActions(s).filter(a => a.at === 'channel') : [];
    const assign = channel.some(a => a.type === 'assign');
    const discover = channel.find(a => a.type === 'reply' && a.id === 'discover');
    const replay = channel.find(a => a.type === 'reply' && a.id === 'restart');
    const lastTest = pass?.example;
    const recent = lastTest?.text ? row('tests','tests','Last test',esc(lastTest.where)+' · '+esc(lastTest.text)) : '';
    const home = `${feature}${recent}<div class="kept" hidden><h4>Pinned</h4><div></div><button class="more-pins" hidden></button></div>
      ${row('body','parts','My body',visible.length + ' of ' + places + ' places filled')}
      ${assign ? `<button class="book-row" data-ui="boons" aria-haspopup="dialog">${ink('boons')}<span>Assign a boon</span>${arrow}</button>` : ''}
      ${row('road','road','The road',roadLabel)}
      ${questions.length && (questions.length > 1 || !questions.includes(now)) ? row('questions','name','Questions',
        (questions.length === 1 ? '1 subject' : questions.length + ' subjects') + (questions.some(q => q.both) ? ' · Two perspectives' : '')) : ''}
      ${discover ? `<button class="book-row" data-ui="discover-atlas">${ink('signal')}<span>${esc(discover.label)}</span>${arrow}</button>` : ''}
      ${replay ? `<button class="book-row" data-ui="revisit-atlas">${ink('signal')}<span>${esc(replay.label)}</span>${arrow}</button>` : ''}
      ${trail?.button || ''}`;
    const screen = (id,content) => `<article data-page="${id}" hidden>${content}</article>`;
    pages.push(screen('home',home),screen('body',body),screen('road',road));
    if (questions.length) pages.push(screen('questions','<h3>Questions</h3>'+questionList));
    if (articles) pages.push(articles);
    if (trail) pages.push(trail.page);
    return `<dialog class="knowledge fieldbook" aria-labelledby="map-title"
      data-updates="${esc(unread(k).join(' '))}" data-pins="${esc(JSON.stringify(pins))}" data-system="${last.system || 'body'}" data-signal="${last.atlas || last.signal || 'home'}">
      <div class="book-panel"><div class="book-top"><button class="book-back" aria-label="Back" hidden>←</button>
        <h2 id="map-title">What you know</h2><span>Body ${s.run} · Step ${s.step+1}</span>
        <button class="map-close" aria-label="Close What you know" data-ui="close" autofocus>×</button></div>
      ${title ? '<div class="book-name">' + esc(title) + '</div>' : ''}
      <div class="book-pages" tabindex="-1">${pages.join('')}</div></div>
      </dialog>`;
  }

  function mount(dialog, close, initial, savePins) {
    const reader = dialog.querySelector('.book-pages');
    const pages = new Map([...reader.querySelectorAll('[data-page]')].map(el => [el.dataset.page,el]));
    const facts = new Map([...reader.querySelectorAll('[data-fact]')].map(el => [el.dataset.fact,el]));
    const additions = facts.get('laterParts');
    if (additions) additions.ontoggle = () => {
      if (additions.open && additions.getBoundingClientRect().bottom > reader.getBoundingClientRect().bottom)
        additions.scrollIntoView({block:'start'});
    };
    const back = dialog.querySelector('.book-back');
    const kept = dialog.querySelector('.kept');
    const more = kept.querySelector('.more-pins');
    const stack = [];
    let current, path;
    const labels = new Map();
    for (const page of pages.values()) {
      if (!page.dataset.label || page.dataset.page === 'guide') continue;
      const button = document.createElement('button');
      button.className = 'keep';
      button.dataset.keep = 'question:' + page.dataset.page;
      button.dataset.label = page.dataset.label;
      button.innerHTML = star + '<span>Pin</span>';
      page.querySelector('header').append(button);
    }
    const stars = [...dialog.querySelectorAll('[data-keep]')];
    for (const el of stars) labels.set(el.dataset.keep,el.dataset.label);
    let pinned = JSON.parse(dialog.dataset.pins || '[]');
    const fresh = new Set(dialog.dataset.updates.split(' ').filter(Boolean));
    const isFresh = key => key.startsWith('question:') && fresh.has(key.slice(9));
    function flag(link) {
      const mark = document.createElement('span');
      mark.className = 'added';
      mark.textContent = 'New';
      link.append(mark);
    }
    for (const row of dialog.querySelectorAll('.subject[data-thought]')) {
      if (fresh.has(row.dataset.thought)) {
        row.querySelector('.accounts').hidden = true;
        flag(row.querySelector('small'));
      }
    }
    function updatePins() {
      for (const button of stars) {
        const active = pinned.includes(button.dataset.keep);
        const title = active ? 'Unpin' : 'Pin';
        button.setAttribute('aria-pressed',String(active));
        button.setAttribute('aria-label', title + ' ' + button.dataset.label);
        button.querySelector('span').textContent = title;
      }
      const list = kept.querySelector('div');
      list.replaceChildren();
      // Surface changed questions even if the player has more than three
      // pins. Restore their own order once those questions have been read.
      const order = [...pinned].sort((a,b) => Number(isFresh(b)) - Number(isFresh(a)));
      for (const key of order) {
        if (!labels.has(key)) continue;
        const link = document.createElement('button');
        link.innerHTML = star;
        link.append(labels.get(key));
        if (isFresh(key)) flag(link);
        if (key.startsWith('question:')) link.dataset.thought = key.slice(9);
        else link.dataset.to = key === 'body' ? 'tags' : key;
        list.append(link);
      }
      kept.hidden = !list.childElementCount;
      more.hidden = list.childElementCount <= 3;
      const expanded = kept.classList.contains('all-pins');
      more.setAttribute('aria-expanded',String(expanded));
      const extra = Math.max(0,fresh.size - 3);
      more.textContent = expanded ? 'Show fewer' : 'Show all ' + list.childElementCount + (extra ? ' · ' + extra + ' more updated' : '');
    }
    function show(page, fact, visit) {
      if (current) {
        current.hidden = true;
        // Keep the source highlighted for this visit only.
        for (const mark of current.querySelectorAll('.source .added')) mark.remove();
      }
      current = page || pages.get('home');
      current.hidden = false;
      const id = current.dataset.page;
      if (fresh.has(id) && savePins?.(pinned,id) !== false) {
        fresh.delete(id);
        for (const row of dialog.querySelectorAll('.subject[data-thought]')) {
          if (row.dataset.thought !== id) continue;
          row.querySelector('.accounts').hidden = false;
          row.querySelector('.added')?.remove();
        }
        updatePins();
      }
      back.hidden = !stack.length;
      back.classList.toggle('has-updates', fresh.size > 0);
      back.setAttribute('aria-label',fresh.size ? 'Back · Pinned question updated' : 'Back');
      dialog.classList.toggle('charting', current.dataset.page === 'path');
      reader.scrollTop = 0;
      reader.focus({preventScroll:true});
      if (current.dataset.page === 'path') {
        path ??= window.PLEB_PATH.mount(current);
        path(visit);
      } else if (fact) {
        const group = fact.closest('.book-group');
        if (group) group.open = true;
        fact.open = true;
        const example = fact.querySelector('.example');
        if (example && fact.dataset.fact === 'tests') example.open = true;
        fact.querySelector('summary').focus({preventScroll:true});
        // Leave the top of a short page intact. For a deep link, keep the
        // rule and its heading together, even after unfolding a group.
        if (fact.getBoundingClientRect().bottom > reader.getBoundingClientRect().bottom)
          fact.scrollIntoView({block:'start'});

      }
    }
    function go(to,topic,visit) {
      const lookup = {you:'body',bills:'road',stops:'road',harvest:'big:harvest'};
      if (to === 'signal' || to === 'system') topic = dialog.dataset[to];
      const fact = !topic && to !== 'body' && facts.get(to === 'tags' ? 'body' : lookup[to] || to);
      const fallback = ['market','checks','harvest','tests','fallen'].includes(to) ? 'road' : 'home';
      const bills = to === 'bills' && [...facts.values()].find(el => el.dataset.fact.startsWith('bill:'));
      if (bills) {
        const section = bills.closest('.book-group');
        if (section) section.open = true;
      }
      const page = fact ? fact.closest('article') : pages.get(topic || lookup[to] || to) || pages.get(fallback);
      show(page, fact, visit);
      if (bills) bills.scrollIntoView({block:'center'});
    }
    function previous() {
      const from = stack.pop();
      if (!from) return close();
      show(from.page);
      reader.scrollTop = from.scroll;
      if (from.opener?.isConnected) from.opener.focus({preventScroll:true});
      else if (from.opener?.dataset.thought) {
        const link = [...kept.querySelectorAll('[data-thought]')].find(el => el.dataset.thought === from.opener.dataset.thought);
        if (link?.getClientRects().length) link.focus({preventScroll:true});
      }
    }
    dialog.oncancel = e => { e.preventDefault(); previous(); };
    dialog.onclick = e => {
      if (e.target === dialog) return close();
      const button = e.target.closest('button');
      if (!button) return;
      if (button === back) return previous();
      if (button === more) {
        kept.classList.toggle('all-pins');
        return updatePins();
      }
      const {keep,thought,to,clue,revisit} = button.dataset;
      if (keep) {
        const next = pinned.includes(keep) ? pinned.filter(key => key !== keep) : [keep,...pinned];
        if (savePins?.(next) === false) return;
        pinned = next;
        return updatePins();
      }
      if (!thought && !to && !clue) return;
      stack.push({page:current,scroll:reader.scrollTop,opener:button});
      go(to || clue,thought,revisit);
    };
    updatePins();
    dialog.showModal();
    show(pages.get('home'));
    if (initial) {
      stack.push({page:current,scroll:0});
      if (initial.startsWith('question:')) go(null,initial.slice(9));
      else go(initial);
    }
  }
  window.PLEB_NOTEBOOK = {html,mount,badge,setPins,star};
})();
