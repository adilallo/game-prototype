// Guided practice uses an isolated body. Recaps read settled scores.
(() => {
  const D = window.PLEB_DATA,
    icon = window.PLEB_ICON;
  const clarity = window.PLEB_CLARITY;
  const signed = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
  const coin = n => `<span class="roll-example" data-label="${signed(n)}" role="img" aria-label="Roll ${signed(n)}">${clarity.faceInk(signed(n),false)}</span>`;
  const delta = (n) => `<b class="${n < 0 ? 'minus' : n > 0 ? 'plus' : ''}">${signed(n)} value</b>`;
  const arrow = '<span class="guide-arrow"></span>';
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
        const gain=t.quotes[1]-t.quotes[0]-roll.n;
        const recipient=E.def(E.byUid(sample,roll.uid)).name;
        const moveLine=work ? `Produce <span class="trade"><span class="cost">${clarity.quantity('debt',sample.bills.debt)}</span> → <span class="benefit">${clarity.quantity('value',gain)}</span></span>` : 'Hold · Nothing spent';
        summary = `<b>${clarity.mark('value')} Value ${t.quotes[0]} → ${t.quotes[1]}</b><br>
          ${moveLine}<br>Roll on ${clarity.short(recipient)} ${coin(roll.n)} ·
          <span role="img" aria-label="${hit.name} lost ${hit.lost} Condition">${clarity.short(hit.name)} ${clarity.quantity('cond',-hit.lost)}</span>`;
        step = 'finish';
      }
      return true;
    }
    function prompt() {
      const text = step === 'finish' ? summary : step === 'resolve' ? 'End the turn to see the check.' : step === 'goal' ?
        'Each part’s Value fills the arc. Finish turn ' + t.turns + ' at the gold arrows or higher.' :
        `Use one action to <b>Produce</b> with <b>Eye</b>.<br>${clarity.mark('debt')} Debt → ${clarity.mark('value').repeat(3)} Value<br><b>Hold</b> skips your action.`;
      return `<aside class="lesson" aria-live="polite"><p>${text}</p>
        ${step === 'finish' ? '<button data-ui="heap">Return</button><button data-ui="again">Try the other choice</button>' : ''}</aside>
        ${step === 'finish' ? '' : '<button class="leave-lesson" data-ui="heap">Skip practice</button>'}`;
    }
    return {sample, advance, prompt, get step() {return step;}, get allowedActions() {return allowed();}};
  }

  function learning(s, enabled = false) {
    const legacy = Array.isArray(s.guidance) ? s.guidance : [];
    const known = ['heap','carry','credit',...Object.keys(D.STOPS),...Object.keys(E.BILL_NAMES)];
    return {enabled:enabled || Array.isArray(s.guidance), labels:{},
      topics:Object.fromEntries(legacy.filter(id => known.includes(id)).map(id => [id,true]))};
  }

  // Record only the interaction actually committed. In particular a Carry
  // doesn't teach swaps, and seeing a prospective price doesn't teach a bill.
  function demonstrated(s, a, memory) {
    if (!memory || s.practice) return;
    const ids = {get:'heap',heal:'clinic',change:'certifier',borrow:'lender',buy:'dispensary',
      route:a.cost && 'desk',look:'look',repay:'repay:' + a.bill,show:'show',swap:'swap',
      work:'work',dose:'dose',act:a.kind==='rest' && 'bud',hold:'hold','end-turn':'optional-end'};
    const topics = memory.topics;
    if (ids[a.type]) topics[ids[a.type]] = true;
    if (a.again) topics.again = true;
    if (['swap','show'].includes(a.type)) topics.carry = true;
    if (s.test?.result) topics[s.test.variant ? 'test:' + s.test.variant : 'goal'] = true;
    if (a.type === 'begin' && memory.labels?.goal) topics.goal = true;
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
      const label = D.PARTS[m.id] ? clarity.roleVerb(D.PARTS[m.id].role) + ' · ' : '';
      if (m.transfer) return event(m.id, part(m.id) + ' took ' + m.transfer + ' Value from ' + part(m.from));
      if (m.lock) return event(m.id, part(m.id) + ' set part rolls to +2');
      if (m.readied) return event(m.id, part(m.id) + ' readied ' + part(m.readied));
      return event(m.id, label + part(m.id)) + (m.spent ? event(m.spent, part(m.spent) + ' spent', true) : '');
    });
    const checks = r.hits.map((h) => {
      if (h.blocker) {
        const source = Object.entries({...D.PARTS, ...D.DOSES}).find(([, item]) => item.name === h.blocker);
        return event(source?.[0], 'Blocked by ' + esc(h.blocker));
      }
      const effect = h.dodged ? 'dodged' : h.collected ? 'collected · still counts' : h.removed ? 'taken' : h.counted ? 'broke · still counts' : h.broke ? 'broke' : h.lost ? 'lost Condition' : 'unharmed';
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
    app.querySelector('.run-info')?.insertAdjacentHTML('beforeend',`<div class="last-balance">${reset}${slotChange}</div>`);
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
  function resultSheet(t, s, _canAsk, proceed, past) {
    const {bill,result:res,payout} = t;
    const {title,passed} = outcome(t);
    const score = bill ? `<div class="limit" aria-label="${bill.name} ${bill.value} of ${bill.limit}">${clarity.units(bill.key,bill.value,bill.limit)} ${bill.name} limit</div>` :
      `<div class="final-pair" aria-label="Value ${res.quote} of ${res.target}">${clarity.mark('value')} ${res.quote} / ${res.target}</div>`;
    const cut = D.RULES.payout - payout;
    const pay = payout == null || t.escaped ? '' : clarity.quantity('credit',payout);
    const last = t.review?.[t.quotes.length - 1];
    const hit = last?.hits?.find(h => h.removed || h.broke);
    const part = D.PARTS[hit?.id];
    const why = part ? part.name + (hit.removed ? ' was taken.' : hit.counted ? ' broke but still counts.' : ' broke on the last check.') : '';
    const place = milestone(s);
    const notices = (s.practice ? [] : s.test?.earnedParts || []).filter(id => D.PARTS[id]).map(id =>
      D.PARTS[id].name + ' earned for future deals');
    if (place) notices.unshift((place.count === 4 ? 'Fourth' : 'Fifth') + ' place ' +
      (place.usable ? 'open · ' + place.count + ' turns next test' : 'and turn earned for a later body'));
    const review = past.length || t.quotes.length > 1 || cut>0 ?
      `<details><summary>Review turns</summary>${cut>0?'<p>Debt reduced your payout by '+cut+' Credit.</p>':''}
        ${why ? '<p>'+why+'</p>' : ''}<div class="assistant-review"></div></details>` : '';
    return `<dialog class="guidance settled" aria-labelledby="settled-title">
      <h2 id="settled-title" class="${passed ? 'plus' : 'minus'}">${title}</h2>
      <div class="balance">${score}${pay}</div>
      ${notices.length ? '<p>'+notices.join(' · ')+'</p>' : ''}${review}
      <footer>${proceed}</footer></dialog>`;
  }

  // Take a snapshot only around committed moves. Previewing a cost,
  // reopening a menu and returning from practice never play this effect.
  function balances(s) {
    return {...s.bills, credit:s.credit, doses:s.doses.length,
      parts:new Map(s.parts.map(p=>[p.uid,{cond:p.cond,value:E.partValue(s,p),counted:E.counts(s,p)}]))};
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
      list.push({key:'credit',amount:spent,good:spent > 0,text:signed(spent) + ' Credit'});
    return list;
  }
  // Capture the committed action before the forced check can break its
  // recipient or add a payout. A roll has its own moment in settlement.
  function actionChanges(before,s,a) {
    const list=changes(before,s);
    if (!before.parts || ['end-turn','begin','continue'].includes(a.type)) return list;
    for (const p of s.parts) {
      const old=before.parts.get(p.uid);
      if (!old) continue;
      const wear=p.cond-old.cond;
      if (wear) list.push({key:'cond',amount:wear,uid:p.uid});
      if (!old.counted || !E.counts(s,p)) continue;
      const roll=s.fx.find(x=>x.kind==='roll' && x.uid===p.uid);
      const delta=E.partValue(s,p)-old.value-(roll && !roll.blocker ? roll.n : 0);
      if (delta>0) list.push({key:'value',amount:delta,uid:p.uid});
    }
    return list;
  }
  function showChanges(app,before,s,committed) {
    if (!document.createElement || app.querySelector('.settled')) return;
    const list=committed || changes(before,s);
    const still=matchMedia('(prefers-reduced-motion: reduce)').matches;
    for (const {key,amount,uid,text} of list) {
      const target=app.querySelector(uid ? `[data-part="${uid}"] .socket` : key==='credit' ? '.status .credit' :
        key==='dose' ? '.rack.hand .dose:last-child .socket' : `.status [data-b="${key}"]`);
      if (!target) continue;
      const item=document.createElement('span');
      item.className='change-at-source';
      item.setAttribute('aria-hidden','true');
      if (amount) item.innerHTML=clarity.quantity(key,amount);
      else item.textContent=text;
      app.append(item);
      const box=target.getBoundingClientRect();
      const centre=box.left+(box.width-item.offsetWidth)/2;
      const top=uid || key==='dose' ? box.top+box.height*.38 : box.bottom-5;
      item.style.left=Math.max(2,Math.min(innerWidth-item.offsetWidth-2,centre))+'px';
      item.style.top=top+'px';
      const gain=key==='value' || (key==='cond' && amount>0) || (key==='credit' && amount>0) || key==='dose';
      const delay=gain?240:0;
      if (still) {
        item.style.visibility='hidden';
        setTimeout(()=>item.style.visibility='visible',delay);
      } else {
        item.animate([{opacity:0,translate:'0 5px'},{opacity:1,translate:'0 0',offset:.18},
          {opacity:1,offset:.72},{opacity:0,translate:'0 -10px'}],{duration:620,delay,fill:'both'});
        target.animate([{filter:'brightness(1)'},{filter:'brightness(1.9)',offset:.33},{filter:'brightness(1)'}],{duration:440,delay});
      }
      setTimeout(()=>item.remove(),delay+640);
    }
  }
  window.PLEB_GUIDE = {detail, balances, changes, actionChanges, showChanges, outcome, resultSheet, milestone, learning, demonstrated, lesson, review, transition};
})();
