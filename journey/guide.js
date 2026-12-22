// Guided practice uses an isolated body. Recaps read settled scores.
(() => {
  const D = window.PLEB_DATA,
    icon = window.PLEB_ICON;
  const clarity = window.PLEB_CLARITY;
  const signed = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
  const coin = (n) => `<span class="guide-coin ${n > 0 ? 'gain' : n < 0 ? 'loss' : ''}">${signed(n)}</span>`;
  const arrow = '<span class="guide-arrow"></span>';
  const delta = (n) => `<b class="${n < 0 ? 'minus' : n > 0 ? 'plus' : ''}">${signed(n)} value</b>`;
  function orient(intro, mode, view) {
    const staged = view.opening;
    const skip = intro.querySelector('[data-ui="full"]');
    skip.textContent = staged ? 'Use the full opening' : 'Skip intro';
    if (staged) skip.dataset.ui = 'full-opening';
    intro.querySelector('.wake-top span').remove();
    if (mode === 'parts') {
      const next = intro.querySelector('#wake-next');
      next.dataset.ui = staged ? 'start-journey' : 'heap';
      next.firstElementChild.textContent = 'Start the journey';
      return;
    }
    if (staged) intro.querySelector('.wake-top').remove();
    const select = matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click';
    intro.insertAdjacentHTML('beforeend', `<button class="presence assistant calling" data-ui="meet"
      aria-label="Talk to the System assistant" aria-haspopup="dialog"></button>`);
    intro.querySelector('.wake-center').innerHTML = `
      <h1 tabindex="-1">You have a <em>body.</em></h1>
      ${staged ? `<p>${view.parts.map(p => D.PARTS[p.id].name).join(' · ')}</p>
      <p><b>${view.score} Value · ${view.credit} Credit</b> · Finish turn ${view.turns} at ${view.target} Value or more.</p>
      <button class="wake-next" data-ui="start-journey">Start the journey →</button>
      <div class="opening-options"><button data-ui="replay-guide">Try one turn</button>
      <button data-ui="full-opening">Use the full opening</button></div>` : ''}
      <p class="shell-hint">I’m your assistant. I’ll look after every part of you.</p>
      <p class="shell-hint">${select} on me to talk.</p>`;
  }

  // Practice uses the road's conversation view without reading a notice or
  // touching the live conversation, even when replayed in the middle of a turn.
  function meet(app) {
    const shell = app.querySelector('.waking [data-ui="meet"]');
    if (!shell || app.querySelector('.encounter')) return;
    const talk = document.createElement('dialog');
    talk.className = 'encounter assistant';
    talk.setAttribute('aria-labelledby', 'speaker');
    talk.innerHTML = `<section><header><b id="speaker">System assistant</b>
      <button aria-label="Leave conversation" autofocus>×</button></header>
      <h2>I’ll light up when I have something to tell you. You can talk to me anytime.</h2>
      <button data-intro>Where are we?</button>
      <button data-ui="inspect">Can I see my body?</button></section>`;
    const question = talk.querySelector('[data-intro]');
    question.onclick = () => {
      const speech = talk.querySelector('h2');
      speech.textContent = 'At the start of the road. I have ' + D.RULES.targets.length + ' tests to see you through. Let’s count your parts before we set out.';
      const spoken = document.createElement('p');
      spoken.className = 'spoken';
      spoken.textContent = '“' + question.textContent + '”';
      speech.before(spoken);
      question.remove();
      speech.tabIndex = -1;
      speech.focus();
    };
    talk.querySelector('header button').onclick = () => talk.close();
    talk.onclose = () => {
      talk.remove();
      window.dispatchEvent(new Event('journey'));
      shell.focus({preventScroll:true});
    };
    app.append(talk);
    talk.showModal();
    window.dispatchEvent(new Event('journey'));
  }

  // The sample uses ordinary actions, with only the first face and aim fixed.
  const E = window.PLEB_ENGINE, R = D.RULES;
  function lesson() {
    const sample = E.newRun(7, {layout:24});
    sample.practice = true;
    sample.intro = 'lesson';
    const actions = () => E.legalActions(sample);
    E.apply(sample, actions().find(a => a.type === 'leave'));
    const t = sample.test;
    t.market[0] = 2;
    let step = 'goal', summary, choice, effects;
    function allowed() {
      if (step === 'finish') return [];
      if (step === 'resolve') return actions().filter(a => a.type === 'end-turn');
      return actions().filter(a => step === 'goal' ? a.type === 'begin' :
        a.key === 'hold' || (a.type === 'work' && E.byUid(sample,a.uid).id === 'eye'));
    }
    function advance(action) {
      const move = allowed().find(a => action && Object.keys(a).length === Object.keys(action).length &&
        Object.keys(a).every(key => a[key] === action[key]));
      if (!move) return false;
      E.apply(sample, move);
      if (move.type === 'begin') {
        t.aim = sample.parts.find(p => p.id === 'governor').uid;
        step = 'choose';
      } else {
        if (step === 'choose') {
          choice = move;
          effects = sample.fx;
          const forced = E.forcedTurnAction(sample);
          if (!forced) {
            step = 'resolve';
            return true;
          }
          E.apply(sample,forced);
        }
        sample.fx = effects.concat(sample.fx);
        const roll = sample.fx.find(x => x.kind === 'roll');
        const hit = t.last.hits[0];
        const work = choice.type === 'work';
        summary = '<b>Value ' + t.quotes[0] + ' → ' + t.quotes[1] + '</b><br>' +
          (work ? 'Work added ' + (t.quotes[1] - t.quotes[0] - roll.n) + ' for ' + sample.bills.debt + ' Debt. ' : 'Hold spent nothing. ') +
          'Roll ' + signed(roll.n) + ' went to ' + E.def(E.byUid(sample,roll.uid)).name + '. ' +
          hit.name + ' lost ' + hit.lost + ' Condition. Finish turn ' + t.turns + ' at ' + t.target + ' or more.';
        step = 'finish';
      }
      return true;
    }
    function prompt() {
      const text = step === 'finish' ? summary : step === 'resolve' ? 'End the turn to see the check.' : step === 'goal' ?
        'Finish turn ' + t.turns + ' with at least <b>' + t.target + ' Value</b>. Try the first turn.' :
        'Select <b>Leveraged Eye</b> to work, or choose <b>Hold</b>.';
      return `<aside class="lesson" aria-live="polite"><p>${text}</p>
        ${step === 'finish' ? '<button data-ui="heap">Return to game</button><button data-ui="again">Try the other choice</button>' : ''}</aside>
        ${step === 'finish' ? '' : '<button class="leave-lesson" data-ui="heap">Skip practice</button>'}`;
    }
    return {sample, advance, prompt, get step() {return step;}, get allowedActions() {return allowed();}};
  }

  function learning(s, enabled = false) {
    const legacy = Array.isArray(s.guidance) ? s.guidance : [];
    const known = ['heap','carry','credit',...Object.keys(D.STOPS),...Object.keys(E.BILL_NAMES)];
    return {enabled:enabled || Array.isArray(s.guidance),
      topics:Object.fromEntries(legacy.filter(id => known.includes(id)).map(id => [id,true]))};
  }

  // Record only the interaction actually committed. In particular a Carry
  // doesn't teach swaps, and seeing a prospective price doesn't teach a bill.
  function demonstrated(s, a, memory) {
    if (!memory || s.practice) return;
    const ids = {get:'heap',heal:'clinic',change:'certifier',borrow:'lender',buy:'dispensary',
      route:a.cost && 'desk',look:'look',repay:'repay:' + a.bill,show:'show',swap:'swap',
      work:'work',dose:'dose',hold:a.heal ? 'bud' : 'hold','end-turn':'optional-end'};
    const topics = memory.topics;
    if (ids[a.type]) topics[ids[a.type]] = true;
    if (a.again) topics.again = true;
    if (['swap','show'].includes(a.type)) topics.carry = true;
    if (s.test?.result) topics[s.test.variant ? 'test:' + s.test.variant : 'goal'] = true;
    if (s.fx.some(x => x.kind === 'check') && !s.test?.variant) topics.roll = true;
  }

  function cue(s, memory) {
    if (!memory?.enabled || s.over || s.practice || !['act','stop','setup'].includes(s.phase)) return '';
    const fresh = id => !memory.topics[id];
    const legal = E.legalActions(s).filter(a => !a.fatal && a.at !== 'channel');
    const find = type => legal.find(a => a.type === type);
    const tip = (id,text) => `<aside class="run-cue" data-topic="${id}" aria-live="polite">
      <p>${text}</p><button data-ui="understood">Got it</button>
      <button data-ui="skip-guidance">Turn off tips</button></aside>`;
    const limit = E.billLimit(s);
    for (const [id,name] of Object.entries(E.BILL_NAMES)) {
      if (s.bills[id] === limit - 1 && fresh('bill-limit:' + id))
        return tip('bill-limit:' + id, `${name} is at ${s.bills[id]}. Reaching ${limit} ends this run.`);
    }
    const t = s.test;
    // Keep the big test diagram as the single setup explanation.
    if (s.phase === 'setup' && t.variant) return '';
    if (s.phase === 'act') {
      if (!E.sees(s)) return fresh('blind') ? tip('blind','Offload hides the roll and check until you act or Hold.') : '';
      if (fresh('bud') && legal.some(a => a.heal)) return tip('bud','Resting Bud can heal while you Hold.');
      if (fresh('roll') && !t.variant && !t.settled) return tip('roll','The disc changes Value. The stone takes Condition.');
      if (fresh('dose') && find('dose') && !t.played && find('hold'))
        return tip('dose','Taking a dose leaves your action available.');
      if (fresh('optional-end') && find('end-turn') && legal.length > 1)
        return tip('optional-end','You still have options. Choose End turn when you’re finished.');
    }
    if (fresh('show') && find('show')) return tip('show','Choose Bring out to fill an empty place.');
    if (fresh('carry') && find('swap')) {
      const name = E.def(E.byUid(s,find('swap').uid)).name;
      return tip('carry', name + ' adds no Value in reserve. Select it and choose Swap in.');
    }
    if (s.phase === 'setup') {
      if (fresh('goal')) return tip('goal',`Finish turn ${t.turns} with at least ${t.target} Value.`);
    }
    if (s.phase === 'stop') {
      const th = s.stop.thing, d = D.STOPS[th.id];
      if (fresh('heap') && find('get')) return tip('heap', th.price ?
        `A part costs ${th.price} Credit. You can leave without one.` : 'Inspect the parts. Take one for free or leave without one.');
      const pay = find('repay');
      if (pay && fresh(pay.key)) return tip(pay.key,`Spend ${d.repay} Credit here to remove 1 ${E.BILL_NAMES[pay.bill]}.`);
      if (fresh(th.id)) {
        if (find('heal')) return tip('clinic',`Select a damaged part to restore 1 Condition for ${d.price} Credit.`);
        if (find('borrow')) return tip('lender',`Borrow ${d.give} Credit for 1 Debt.`);
        if (find('buy')) return tip('dispensary',`Buy a dose for ${d.price} Credit. Taking it costs Load.`);
        if (legal.some(a => a.type === 'route' && a.cost)) return tip('desk','Choose a future stop for 1 Offload. A guaranteed heap comes first.');
        if (find('change')) return tip('certifier',`Certification adds ${D.CHANGES.certified.gain} Value. Ordinary checks target certified parts first.`);
      }
      if (fresh('look') && find('look')) return tip('look',`Replace stop costs ${R.lookPrice} Credit. You might find nothing.`);
    }
    for (const [id,name] of Object.entries(E.BILL_NAMES)) {
      if (s.bills[id] && fresh(id)) return tip(id,`${name} is at ${s.bills[id]}. ${clarity.rule(s,id)}`);
    }
    if (s.phase === 'act') {
      const weak = s.parts.find(p => p.shown && p.cond === 1);
      if (weak && fresh('condition')) return tip('condition',E.def(weak).name + ' has 1 Condition left. At zero it stops working.');
      if (fresh('work') && find('work')) return tip('work','Select a working part to see its action and price.');
    }
    if (fresh('credit') && s.step && legal.some(a => a.cost && E.priceOf(s,a).credit))
      return tip('credit','Passing tests earns Credit. Spend it at stops or on parts.');
    return '';
  }

  function graph(t, values) {
    const scores = values.filter(Number.isFinite);
    const low = Math.min(...scores, t.target) - 1,
      high = Math.max(...scores, t.target) + 1;
    const y = (v) => 100 - ((v - low) / (high - low)) * 100;
    const x = (i) => ((i + 0.5) * 100) / values.length;
    const line = values.map((v, i) => (Number.isFinite(v) ? x(i) + ',' + y(v) : '')).join(' ');
    const turns = values.map((v, i) => {
      const label = i ? 'Turn ' + i : 'Start';
      const point = Number.isFinite(v)
        ? `<i class="point ${v >= t.target ? 'above' : ''}" style="top:${y(v)}%"></i>`
        : '';
      return `<button data-turn="${i}" aria-label="${label}, ${Number.isFinite(v) ? v : 'unknown'} value">
        <span>${point}</span><b>${label}</b></button>`;
    });
    return `<div class="score-graph">
      <svg aria-hidden="true" viewBox="0 0 100 100" preserveAspectRatio="none">
        <path d="M0 ${y(t.target)}H100"/><polyline points="${line}"/>
      </svg>${turns.join('')}</div>`;
  }

  // Show one settled turn at a time. The roll is part of the move's
  // value change, so keep its face separate from the score arithmetic.
  function detail(t, i, esc) {
    const saved = t.review?.[i];
    const start = t.quotes[i - 1],
      end = t.quotes[i];
    const score = (n) => (Number.isFinite(n) ? n : '—');
    const tone = end > start ? 'plus' : end < start ? 'minus' : '';
    const value = `<div class="turn-value">Value ${i ? `<b>${score(start)}</b>${arrow}` : ''}
      <b class="${tone}">${score(end)}</b></div>`;
    if (!i || !Array.isArray(saved?.moves) || !Array.isArray(saved.hits)) return value;
    const r = {lost:[],prices:[],...saved};
    const part = (id) => esc(D.PARTS[id]?.name || 'Part');
    const event = (id, label, broken = false) =>
      `<div class="turn-event">${id ? icon(id, broken ? 'shattered' : '') : ''}<span>${label}</span></div>`;
    const moves = r.moves.map((m) => {
      if (m.type === 'hold') return event(r.on, r.on ? 'Hold · Roll on ' + part(r.on) : 'Hold');
      const label = m.type === 'work' ? 'Work · ' : '';
      return event(m.id, label + part(m.id)) + (m.spent ? event(m.spent, part(m.spent) + ' spent', true) : '');
    });
    const checks = r.hits.map((h) => {
      if (h.blocker) {
        const source = Object.entries({...D.PARTS, ...D.DOSES}).find(([, item]) => item.name === h.blocker);
        return event(source?.[0], 'Blocked by ' + esc(h.blocker));
      }
      const effect = h.removed ? 'taken' : h.counted ? 'broke · still counts' : h.broke ? 'broke' : h.lost ? 'lost Condition' : 'unharmed';
      return event(h.id, part(h.id) + ' ' + effect, h.removed || h.broke);
    });
    for (const id of r.lost) {
      if (!r.hits.some((h) => h.id === id)) checks.push(event(id, part(id) + ' stopped counting', true));
    }
    const action = 'Action and market';
    const check = t.variant === 'harvest' ? 'Collection' : 'Check';
    const recorded = Number.isFinite(start) && Number.isFinite(r.before) && Number.isFinite(end);
    const row = (label, items, change) => {
      const direction =
        !recorded || !change
          ? ''
          : change > 0
            ? '<span class="plus">↑ Value</span>'
            : '<span class="minus">↓ Value</span>';
      return `<div class="turn-row"><small>${label}${direction}</small>${items.join('')}</div>`;
    };
    const breakdown = recorded
      ? `<details class="breakdown"><summary>Score details</summary>
         <div>${action}${delta(r.before - start)}</div>
         ${r.prices.length ? `<div class="roll-detail">↳ Market roll${r.prices.length > 1 ? 's' : ''}<span>${r.prices.map(coin).join('')}</span></div>` : ''}
         <div>${check}${delta(end - r.before)}</div>
         ${r.hits
           .filter((h) => h.lost)
           .map((h) => `<div>${part(h.id)}${clarity.quantity('cond',-h.lost)}</div>`)
           .join('')}
       </details>`
      : '';
    return (
      value +
      row(action, moves, r.before - start) +
      row(check, checks.length ? checks : [event(null, 'No hit')], end - r.before) +
      breakdown
    );
  }

  function review(app, t, esc, past) {
    const host = app.querySelector?.('.assistant-review');
    if (!host) return;
    const tests = [...past, t];
    const choices = tests.length > 1 ? `<nav class="run-tests" aria-label="Tests in this run">${tests.map(test =>
      `<button aria-label="Test ${test.step + 1}">Test ${test.step + 1}</button>`).join('')}</nav>` : '';
    host.innerHTML = choices + '<div class="recap-sheet" aria-live="polite"></div>';
    const sheet = host.querySelector('.recap-sheet');
    const buttons = host.querySelectorAll('.run-tests button');
    function show(test) {
      buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(tests[i] === test)));
      drawReview(sheet, {...test, run:t.run}, esc, test === t);
    }
    buttons.forEach((button, i) => button.onclick = () => show(tests[i]));
    show(t);
  }

  function drawReview(modal, t, esc, currentTest) {
    const {bill, result: res} = t;
    if (!res && !bill) return;
    // A bill can end the run before the check. Only include completed turns.
    const values = Array.from(t.quotes || []);
    const last = values.length - 1;
    modal.setAttribute('aria-labelledby', 'review-title');
    const name = D.TESTS[t.variant]?.name || 'Test ' + (t.step + 1);
    const label = 'Body ' + t.run + ' · ' + name;
    const title = bill ? esc(bill.name) + ' limit' : res.pass ? 'Passed' : 'Missed';
    modal.innerHTML = `
      <div class="review-result">
        <h2 id="review-title">${currentTest ? 'Completed turns' : esc(label) + ' · ' + title}</h2>
        ${currentTest ? '' : `<div class="score-pair">Value <b>${Number(res.quote)}</b> <span></span> Target <b>${Number(res.target)}</b></div>`}
        ${!currentTest && res?.payout != null ? clarity.quantity('credit',res.payout) : ''}
        ${last > 0 ? graph(t, values) : ''}
      </div>
      <div class="review-page" hidden>
        <nav aria-label="Review turns">
          <button class="previous" aria-label="Previous turn">‹</button>
          <h2 id="turn-title"></h2>
          <button class="next" aria-label="Next turn">›</button>
        </nav>
        <div class="review-detail" aria-live="polite"></div>
        <button class="back-result">Back to result</button>
      </div>`;
    const result = modal.querySelector('.review-result');
    const page = modal.querySelector('.review-page');
    const turns = modal.querySelectorAll('[data-turn]');
    const previous = page.querySelector('.previous'),
      next = page.querySelector('.next');
    const heading = page.querySelector('h2');
    let current;
    function select(i) {
      const backwards = i < current;
      current = i;
      result.hidden = true;
      page.hidden = false;
      modal.setAttribute('aria-labelledby', 'turn-title');
      heading.textContent = i ? `Turn ${i} of ${last}` : 'Start';
      previous.disabled = i === 0;
      next.disabled = i === last;
      page.querySelector('.review-detail').innerHTML = detail(t, i, esc);
      modal.scrollTop = 0;
      const focus = next.disabled || (backwards && !previous.disabled) ? previous : next;
      focus.focus();
    }
    function overview() {
      page.hidden = true;
      result.hidden = false;
      modal.setAttribute('aria-labelledby', 'review-title');
      modal.scrollTop = 0;
    }
    for (const b of turns) b.onclick = () => select(Number(b.dataset.turn));
    previous.onclick = () => select(current - 1);
    next.onclick = () => select(current + 1);
    page.querySelector('.back-result').onclick = () => {
      overview();
      turns[current].focus({preventScroll: true});
    };
    return overview;
  }

  function transition(app, change) {
    const slots = (n) => '<i></i>'.repeat(n);
    const slotChange =
      change.places !== change.now
        ? `<span aria-label="Places ${Number(change.places)} to ${Number(change.now)}">${slots(change.places)} → ${slots(change.now)}</span>`
        : '';
    const reset =
      change.final !== change.value
        ? `<span>Test <b>${Number(change.final)}</b> → Body <b>${Number(change.value)}</b></span>`
        : '';
    if (!slotChange && !reset) return;
    app
      .querySelector('.status')
      ?.insertAdjacentHTML('afterend', `<div class="reset-score">${reset}${slotChange}</div>`);
  }
  // Use the settled result, never the preview or an intermediate roll.
  // A bill can end the run without a final score.
  function outcome({step, result, escaped, bill, onRoad}) {
    const passed = !bill && !!result?.pass;
    const title = bill || !result ? 'Run ended' : escaped ? 'Escaped' : passed ? 'Passed' : 'Missed';
    const detail = bill ? bill + ' limit reached' : result ? 'Value ' + result.quote + '  /  Target ' + result.target : '';
    return {passed, title, detail, test:(onRoad ? 'Step ' : 'Test ') + (step + 1)};
  }
  // The first pass qualifies a later body. Only an eligible body has a
  // usable opening. Neither the preview nor these empty places are actions.
  function milestone(s) {
    if (s.practice || s.over || !s.test?.result?.pass || ![1,3].includes(s.step)) return;
    const count = s.step === 1 ? 4 : 5;
    return {count, usable:window.PLEB_ENGINE.slotsOf(s) >= count};
  }
  function earnedBy(id) {
    const [first,second] = window.PLEB_CHANNEL.originals[id];
    return `You used the ${D.PARTS[first].name} and the ${D.PARTS[second].name}.`;
  }
  function resultSheet(t, s, canAsk, proceed, past) {
    const {bill,result:res,payout} = t;
    const {title,passed,test} = outcome(t);
    const name = D.TESTS[t.variant]?.name || test;
    const score = bill ? `${clarity.mark(bill.key)}${bill.name} limit reached · ${bill.value} / ${bill.limit}` :
      `<div class="score-pair">Value <b>${res.quote}</b> <span></span> Target <b>${res.target}</b></div>`;
    const cut = D.RULES.payout - payout;
    const pay = payout == null ? '' : clarity.quantity('credit',payout) +
      (cut > 0 ? `<p>Debt reduced your payout by ${cut} Credit.</p>` : '');
    const last = t.review?.[t.quotes.length - 1];
    const hit = last?.hits?.find(h => h.removed || h.broke);
    const part = D.PARTS[hit?.id];
    const why = part ? part.name + (hit.removed ? ' was taken.' : hit.counted ? ' broke but still counts.' : ' broke on the last check.') : '';
    const place = milestone(s);
    const places = place ? `<p>${place.count === 4 ? 'Fourth' : 'Fifth'} place ${place.usable ?
      'opened · Show ' + place.count + ' parts now.' : 'earned · Available to a later body.'}</p>` : '';
    const parts = (s.practice ? [] : s.test?.earnedParts || []).filter(id => D.PARTS[id]).map(id =>
      `<details><summary>${icon(id)} Earned · ${D.PARTS[id].name}</summary>${earnedBy(id)} Available in starting bodies and at scrap heaps.</details>`).join('');
    return `<dialog class="guidance settled" aria-labelledby="settled-title">
      <div class="guide-label">${name}</div>
      <h2 id="settled-title" class="${passed ? 'plus' : 'minus'}">${passed ? '✓' : '×'} ${title}</h2>
      ${score}${!bill && !passed ? `<p>${res.target - res.quote} short</p>` : ''}${pay}
      ${!bill && why ? '<p>' + why + '</p>' : ''}${places}${parts}
      ${past.length || t.quotes.length > 1 ? '<details><summary>Review turns</summary><div class="assistant-review"></div></details>' : ''}
      ${canAsk ? '<button class="ask" data-ui="assistant">Ask the assistant ↗</button>' : ''}
      <footer>${proceed}</footer></dialog>`;
  }

  // Take a snapshot only around committed moves. Previewing a cost,
  // reopening a menu and returning from practice never play this effect.
  function balances(s) {
    return {...s.bills, credit:s.credit, doses:s.doses.length};
  }
  function changes(before, s) {
    const list = [];
    for (const [key,n] of Object.entries(s.bills)) {
      const amount = n - before[key];
      if (amount) list.push({key, amount, good:amount < 0,
        text:signed(amount) + ' ' + window.PLEB_ENGINE.BILL_NAMES[key]});
    }
    for (const id of s.doses.slice(before.doses))
      list.push({key:'dose',good:true,text:'+ ' + D.DOSES[id].name});
    // Payouts already have their own animation in the test result.
    const spent = s.credit - before.credit;
    if (spent && (spent < 0 || !s.test?.result))
      list.push({key:'credit',good:spent > 0,text:signed(spent) + ' Credit'});
    return list;
  }
  function showChanges(app, before, s) {
    const list = changes(before,s);
    if (!list.length || !document.createElement) return;
    const toast = document.createElement('div');
    toast.className = 'balance-change';
    toast.setAttribute('role','status');
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const {key,amount,good,text} of list) {
      const item = document.createElement('span');
      item.className = good ? 'relief' : 'charge';
      if (amount) item.innerHTML = clarity.quantity(key,amount);
      else item.textContent = text;
      toast.append(item);
      const target = app.querySelector(key === 'credit' ? '.status .credit' :
        key === 'dose' ? '.rack.hand .dose:last-child .socket' : '.bill[data-b="' + key + '"]');
      if (!target || still) continue;
      const color = good ? '#8dffe0' : '#ff9e75';
      target.animate([{filter:'none'},{filter:'brightness(1.85) drop-shadow(0 0 7px '+color+')',offset:.25},
        {filter:'none'}], {duration:1150});
      if (amount) {
        const pips = [...target.querySelectorAll('.pip')].slice(Math.min(before[key],s.bills[key]), Math.max(before[key],s.bills[key]));
        for (const pip of pips) pip.animate([{scale:.7,background:color},
          {scale:1.85,boxShadow:'0 0 8px '+color,background:color,offset:.33},{scale:1}],{duration:920});
      }
    }
    const lesson = app.querySelector('.lesson');
    if (lesson) {
      // Keep the feedback in the instruction flow so it can't cover
      // the next move on a narrow screen.
      lesson.prepend(toast);
      if (!still) toast.animate([{opacity:0,translate:'0 -6px',scale:.93},
        {opacity:1,translate:'0 0',scale:1}],{duration:320});
      return;
    }
    app.append(toast);
    const meters = app.querySelector('.meters')?.getBoundingClientRect();
    if (meters) toast.style.top = Math.round(meters.bottom + 6) + 'px';
    if (!still) toast.animate([{opacity:0,translate:'0 -9px',scale:.92},
      {opacity:1,translate:'0 0',scale:1,offset:.15},{opacity:1,offset:.75},
      {opacity:0,translate:'0 -6px'}],{duration:1800,fill:'forwards'});
    setTimeout(() => toast.remove(),1850);
  }
  window.PLEB_GUIDE = {balances, changes, showChanges, outcome, resultSheet, milestone, orient, meet, learning, demonstrated, lesson, cue, review, transition};
})();
