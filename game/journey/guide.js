// Guided practice uses an isolated body. Recaps read settled scores.
(() => {
  const D = window.PLEB_DATA,
    icon = window.PLEB_ICON;
  const signed = (n) => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
  const coin = (n) => `<span class="guide-coin ${n > 0 ? 'gain' : n < 0 ? 'loss' : ''}">${signed(n)}</span>`;
  const arrow = '<span class="guide-arrow"></span>';
  const delta = (n) => `<b class="${n < 0 ? 'minus' : n > 0 ? 'plus' : ''}">${signed(n)} value</b>`;
  function orient(intro, mode, replaying) {
    intro.querySelector('[data-ui="full"]').textContent = replaying ? 'Return to game' : 'Skip guidance';
    intro.querySelector('.wake-top span').remove();
    if (mode === 'parts') {
      intro.querySelector('p').textContent = 'I count the working parts you put in play. Let’s try it together.';
      const next = intro.querySelector('#wake-next');
      next.dataset.ui = 'lesson';
      next.firstElementChild.textContent = 'Start guided practice';
      return;
    }
    const select = matchMedia('(pointer:coarse)').matches ? 'Tap' : 'Click';
    intro.insertAdjacentHTML('beforeend', `<button class="presence assistant calling" data-ui="meet"
      aria-label="Talk to the System assistant" aria-haspopup="dialog"></button>`);
    intro.querySelector('.wake-center').innerHTML = `
      <h1 tabindex="-1">You have a <em>body.</em></h1>
      <p>I’m your assistant. I’ll look after every part of you.</p>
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

  // A fixed, disposable deal. Follow normal legal actions and scoring, with
  // scripted draws so the demonstration always reaches the same stop.
  function practiceBody(intro) {
    const sample = window.PLEB_ENGINE.newRun(7, {layout: 24});
    sample.practice = true;
    sample.intro = intro;
    sample.route = 'lender';
    sample.schedule[0] = 'stress';
    return sample;
  }

  function lesson(replaying = false) {
    const E = window.PLEB_ENGINE,
      R = D.RULES;
    const sample = practiceBody('lesson');
    const select = (name, action, context = '') =>
      `<span class="pick-worker">${context}Select <b>${name}</b>.</span><span class="use-worker">${action}</span>`;
    const steps = [
      [
        'heap',
        'get:0',
        select('Compliance Cortex', '<b>Carry</b> puts it in reserve.', 'Take one part for free. ')
      ],
      [
        'carry',
        'swap:4',
        select('the carried Cortex', '<b>Swap in</b> before the test.', 'Carried parts add no value. ')
      ],
      ['swap', 'leave', 'Cortex in play. Gland in reserve.'],
      [
        'goal',
        'begin',
        () => `Finish turn ${sample.test.turns} with <b>${sample.test.target} value</b> or more.`
      ],
      [
        'roll',
        null,
        () => `Each turn
        <span class="turn-key">${coin(E.rollNow(sample.test))}<span>The <b>roll</b> changes value.</span></span>
        <span class="turn-key"><span class="check-stone">−${sample.test.strength}</span><span>The <b>check</b> costs Condition ◆.</span></span>`
      ],
      ['check', null, 'At turn’s end, the Governor loses <b class="condition">1 ◆</b>.'],
      [
        'choose',
        'work:1',
        select('Leveraged Eye', '<b>Work</b> takes the +2 roll. The bar previews the result.'),
        'debt'
      ],
      ['gain', null, () => gain('Work +3', 2), 'debt'],
      ['bill', null, () => bill(`each payout loses ${R.debtCut} Credit`), 'debt'],
      ['end', 'end', '<b>End turn</b> to let the check land.'],
      ['hold', 'hold', '<b>Hold</b> is free. The −1 roll follows the check to the Eye.'],
      ['end', 'end', 'The roll cost <b>1 value</b>. The check takes <b class="condition">1 ◆</b>.'],
      ['choose', 'act:4', select('Compliance Cortex', 'Turn the −2 roll into <b>+2</b>.'), 'offload'],
      ['gain', null, () => gain('Cortex +1', 2), 'offload'],
      ['bill', null, () => bill('you act before seeing the roll or check'), 'offload'],
      ['end', 'end', 'At <b class="condition">0 ◆</b>, the Governor breaks.'],
      [
        'done',
        null,
        () =>
          `<b class="passed">✓ Passed · ${sample.test.result.quote} / ${sample.test.target}</b><br>Governor broke · <b class="missed">${signed(E.quote(sample) - before)} value</b>`
      ],
      ['credit', 'continue', 'Pass tests to earn Credit. Spend it at stops.', 'credit'],
      ['repay', 'repay:debt', 'Borrow Credit or repay Debt. Pay off <b>1 Debt</b> now.', 'debt'],
      ['look', 'look', 'Try another stop. You might find nothing.', 'credit'],
      [
        'shop',
        'buy:0',
        select('Insulation', 'Buy this dose for the next test.', 'This stop sells doses. '),
        'credit'
      ],
      ['paid', 'leave', 'Save Insulation for the big test.', 'credit'],
      ['stress', 'begin', 'Big tests add a rule. Here, the market and the check both roll.'],
      ['check', null, 'This check takes <b class="condition">2 ◆</b>. The Eye has 1 left.'],
      ['dose', 'dose:0', select('your Insulation dose', 'Take it to block this check.'), 'load'],
      ['bill', null, () => bill(`a part risks ${R.loadWear} ◆ as each test starts`), 'load'],
      ['hold', 'hold', 'You still have a move. Choose <b>Hold</b>.'],
      ['end', 'end', '<b>End turn</b> to see Insulation work.'],
      ['finish', null, '<b class="passed">Check blocked.</b>']
    ];
    let index = 0,
      before,
      balance;
    const step = () => steps[index][0];
    const meter = () => steps[index][3];
    const amount = () => (meter() === 'credit' ? sample.credit : sample.bills[meter()]);
    const gain = (action, roll) =>
      `<span class="lesson-gain">${action} · Roll ${coin(roll)}</span>Value <b>${before} → ${E.quote(sample)}</b>`;
    const bill = (effect) =>
      `At <b class="warning">${R.billActsAt}</b>, ${effect}. At <b class="missed">${E.billLimit(sample)}</b>, your run ends.`;
    function move() {
      const key = steps[index][1];
      if (!key) return;
      return E.legalActions(sample).find((a) => a.key === key && (a.type !== 'swap' || a.target === 3));
    }
    function advance(action) {
      const expected = move();
      if (
        step() === 'finish' ||
        (steps[index][1] && !expected) ||
        action?.key !== expected?.key ||
        action?.target !== expected?.target
      )
        return false;
      if (expected) {
        before = E.quote(sample);
        if (meter()) balance = amount();
        if (step() === 'end') balance = sample.credit;
        // This practice draw rolls a 5, finds the Dispensary and offers Insulation first.
        if (expected.type === 'look') sample.rng = 5;
        E.apply(sample, expected);
        const t = sample.test;
        if (sample.phase === 'setup') t.market = sample.step ? [0, 0, 0] : [2, -1, -2];
        if (sample.phase === 'act' && ['begin', 'end-turn'].includes(expected.type)) {
          t.aim = sample.step || t.turn === 2 ? 1 : 2;
          if (sample.step) t.strength = 2;
        }
      }
      index++;
      return true;
    }
    function prompt(picking) {
      const [id, key, copy] = steps[index];
      let text = typeof copy === 'function' ? copy() : copy;
      if (picking) text = 'Select <b>Testament Gland</b> to replace it.';
      // Stop controls already show their price next to the action.
      const cost = ['repay', 'look'].includes(id) ? '' : move()?.cost;
      const change =
        id === 'look'
          ? `Debt · ${balance} → ${sample.bills.debt}`
          : ['bill', 'credit', 'paid'].includes(id)
            ? `${meter() === 'credit' ? 'Credit' : E.BILL_NAMES[meter()]} · ${balance} → ${amount()}`
            : '';
      const controls =
        id === 'finish'
          ? `<dialog class="encounter assistant practice-close" aria-labelledby="practice-speaker">
            <section><header><b id="practice-speaker">System assistant</b></header>
            <h2>Insulation stopped the check. ${replaying ? 'Let’s go back to where you left off.' : 'You’re ready. Let’s see what you can do with your own parts.'}</h2>
            <button data-ui="heap" autofocus>${replaying ? 'Return to game' : 'Start my run'} →</button></section></dialog>`
          : key
            ? ''
            : '<button data-ui="advance">Next →</button>';
      return `<aside class="lesson" aria-live="polite">
        ${cost || change ? `<div class="lesson-price">${cost || change}</div>` : ''}
        <p>${text}</p>${id === 'finish' ? '' : controls}</aside>
        ${id === 'finish' ? controls : `<button class="leave-lesson" data-ui="heap">${replaying ? 'Return to game' : 'Skip guidance'} ↗</button>`}`;
    }
    return {
      sample,
      advance,
      prompt,
      get step() {
        return step();
      },
      get move() {
        return move();
      },
      get meter() {
        return meter();
      }
    };
  }

  // Continue contextual cues on saves from the earlier guided run.
  function cue(s) {
    if (!s.guidance || s.over || !['act', 'stop', 'setup'].includes(s.phase)) return '';
    const E = window.PLEB_ENGINE,
      R = D.RULES;
    const fresh = (id) => !s.guidance.includes(id);
    const stop = s.phase === 'stop' && s.stop.thing;
    const place = stop && D.STOPS[stop.id];
    const tip = (kind, id, text) => `
      <aside class="run-cue" data-focus="${kind}" data-topic="${id}" aria-live="polite">
        <p>${text}</p>
        <button data-ui="understood">Got it</button>
        <button data-ui="skip-guidance">Skip guidance</button>
      </aside>`;
    if (place && !stop.done && fresh(stop.id)) {
      const text = {
        heap: 'Inspect either part. Take one for your body or move on.',
        clinic: `Restore 1 ◆ on a damaged part for ${place.price} Credit.`,
        lender: `Borrow ${place.give} Credit for 1 Debt, or pay down Debt here.`,
        dispensary: `Buy one dose for ${place.price} Credit, or pay down Load here.`,
        desk: 'Choose a future stop for 1 Offload, or pay down Offload here.',
        certifier: `Give a part +${D.CHANGES.certified.gain} value. Ordinary checks target it first.`
      };
      return tip('stop', stop.id, text[stop.id]);
    }
    if (fresh('carry') && (stop || s.phase === 'setup') && s.parts.some((p) => !p.shown)) {
      const swap = E.legalActions(s).find((a) => a.type === 'swap');
      if (swap) {
        const name = E.def(E.byUid(s, swap.uid)).name;
        return tip(
          'carry',
          'carry',
          `${name} adds no value in reserve. Select it and choose <b>Swap in</b> before the test.`
        );
      }
    }
    for (const [id, name] of Object.entries(E.BILL_NAMES)) {
      if (!s.bills[id] || !fresh(id)) continue;
      const effect = {
        debt: `payouts lose ${R.debtCut} Credit`,
        offload: 'you act before seeing the roll or check',
        load: `a part risks ${R.loadWear} ◆ at the start of each test`
      }[id];
      const limit = E.billLimit(s);
      return tip(
        'bill',
        id,
        `${name} is at ${s.bills[id]}. At ${R.billActsAt}, ${effect}. At ${limit}, your run ends.`
      );
    }
    if (s.credit !== R.startCredit && fresh('credit')) {
      return tip('credit', 'credit', 'Earn Credit by passing tests. Spend it at stops or on parts.');
    }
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
    const r = t.review?.[i];
    const start = t.quotes[i - 1],
      end = t.quotes[i];
    const score = (n) => (Number.isFinite(n) ? n : '—');
    const tone = end > start ? 'plus' : end < start ? 'minus' : '';
    const value = `<div class="turn-value">Value ${i ? `<b>${score(start)}</b>${arrow}` : ''}
      <b class="${tone}">${score(end)}</b></div>`;
    if (!i || !r) return value;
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
      const effect = h.removed ? 'taken' : h.broke ? 'broke' : h.lost ? 'lost Condition' : 'unharmed';
      return event(h.id, part(h.id) + ' ' + effect, h.removed || h.broke);
    });
    for (const id of r.lost) {
      if (!r.hits.some((h) => h.id === id)) checks.push(event(id, part(id) + ' stopped counting', true));
    }
    const action = 'Move + market';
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
         <div>${check}${delta(end - r.before)}</div>
         <div class="roll-detail">Market roll${r.prices.length > 1 ? 's' : ''}<span>${r.prices.map(coin).join('')}</span></div>
         ${r.hits
           .filter((h) => h.lost)
           .map((h) => `<div>${part(h.id)}<b>−${Number(h.lost)} ◆</b></div>`)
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

  function review(app, t, open, esc, past) {
    if (past) {
      const host = app.querySelector('.assistant-review');
      if (!host) return;
      const tests = [...past, t];
      const choices = tests.length > 1 ? `<nav class="run-tests" aria-label="Tests in this run">${tests.map(test =>
        `<button aria-label="Test ${test.step + 1}">Test ${test.step + 1}</button>`).join('')}</nav>` : '';
      host.innerHTML = choices + '<div class="recap-sheet" aria-live="polite"></div>';
      const sheet = host.querySelector('.recap-sheet');
      const buttons = host.querySelectorAll('.run-tests button');
      function show(test) {
        buttons.forEach((button, i) => button.setAttribute('aria-pressed', String(tests[i] === test)));
        drawReview(sheet, {...test, run:t.run}, esc, true);
      }
      buttons.forEach((button, i) => button.onclick = () => show(tests[i]));
      show(t);
      return;
    }
    // Standalone practice has no speakers.
    const modal = document.createElement('dialog');
    modal.className = 'guidance test-review';
    const overview = drawReview(modal, t, esc, false);
    if (!overview) return;
    app.append(modal);
    modal.querySelector('.wake-next').onclick = () => modal.close();
    const show = () => {
      overview();
      modal.showModal();
    };
    const replay = document.createElement('button');
    replay.className = 'review-again';
    replay.textContent = 'Review test';
    replay.setAttribute('aria-haspopup', 'dialog');
    replay.onclick = show;
    (app.querySelector('.winscreen') || app.querySelector('.stage')).append(replay);
    if (open) show();
  }

  function drawReview(modal, t, esc, inline) {
    const {bill, result: res} = t;
    if (!res && !bill) return;
    // A bill can end the run before the check. Only include completed turns.
    const values = Array.from(t.quotes);
    const last = values.length - 1;
    modal.setAttribute('aria-labelledby', 'review-title');
    const name = D.TESTS[t.variant]?.name || 'Test ' + (t.step + 1);
    const label = inline ? 'Body ' + t.run + ' · ' + (bill && !values.length ? 'Step ' + (t.step + 1) : name) : name;
    const title = bill ? esc(bill.name) + ' limit' : res.pass ? 'Passed' : 'Missed';
    const passed = !bill && res.pass;
    modal.innerHTML = `
      <div class="guide-label">${esc(label)}</div>
      <div class="review-result">
        <h2 id="review-title" class="${passed ? 'plus' : 'minus'}">${passed ? '✓' : '×'} ${title}</h2>
        ${
          bill
            ? `<div class="bill-limit">${'◆ '.repeat(bill.value)}${Number(bill.value)} / ${Number(bill.limit)}</div>`
            : `<div class="score-pair">Value <b>${Number(res.quote)}</b> <span></span> Target <b>${Number(res.target)}</b></div>`
        }
        ${inline && res?.payout != null ? `<span class="recap-pay">+${Number(res.payout)} Credit</span>` : ''}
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
      </div>
      ${inline ? '' : '<button class="wake-next" autofocus>Close recap <span aria-hidden="true">→</span></button>'}`;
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
      focus.focus({preventScroll: true});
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
  function showOutcome(settled, resume) {
    const dialog = document.createElement?.('dialog');
    if (!dialog?.showModal) return false;
    const {passed, title, detail, test} = outcome(settled);
    dialog.className = 'test-outcome ' + (passed ? 'success' : 'failure');
    dialog.setAttribute('aria-label', [test, title, detail].filter(Boolean).join('. '));
    dialog.innerHTML = `<div aria-hidden="true">
      <svg viewBox="-120 -120 240 240" fill="none" stroke="currentColor">
        <circle class="wave" r="91"/>
        <circle class="ticks" r="99" pathLength="120" stroke-dasharray=".4 1.6" stroke-width="5"/>
        <g class="arc"><path d="M-90 0a90 90 0 0 1 180 0"/><path d="M-5 -98L0 -107L5 -98L0 -89Z"/></g>
        <g class="arc bottom"><path d="M90 0a90 90 0 0 1 -180 0"/><path d="M-5 98L0 107L5 98L0 89Z"/></g>
        <path class="mark" pathLength="1" stroke-width="4" stroke-linecap="round" stroke-linejoin="round"
          d="${passed ? 'M-13 -43L-4 -34L14 -54' : 'M-10 -54L10 -34M10 -54L-10 -34'}"/>
      </svg>
      <small>${test}</small><strong>${title}</strong><span></span>
    </div>`;
    dialog.querySelector('span').textContent = detail;
    document.body.append(dialog);
    let timer;
    dialog.onclick = () => dialog.close();
    dialog.onclose = () => {
      clearTimeout(timer);
      dialog.remove();
      resume();
    };
    dialog.showModal();
    // Give the verdict its full time on screen even on a slow final frame.
    requestAnimationFrame(() => {
      if (dialog.open) timer = setTimeout(() => dialog.close(), passed ? 1750 : 2050);
    });
    return true;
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
  // Show each earned part once, in the same sequence as a new place.
  // A part can be earned even when the test ends in a fall.
  function showMilestones(dialog,hud,s,k) {
    if (s.practice || !(s.test?.result || s.over)) return;
    const place = milestone(s);
    const events = place ? [place] : [];
    for (const id of s.test?.earnedParts || []) {
      const family = D.PARTS[id].family;
      events.push({id, named:window.PLEB_FAMILIES.known(k,family)});
    }
    function advance() {
      if (events.length) reveal(dialog,hud,events.shift(),advance);
      else dialog.querySelector('header button')?.focus({preventScroll:true});
    }
    if (events.length) advance();
  }
  function reveal(dialog,hud,event,advance) {
    const view = hud.current;
    if (!view || !dialog?.isConnected) return;
    const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
    const display = document.createElement('div');
    display.className = 'place-reveal';
    const part = D.PARTS[event.id];
    let title;
    if (part) {
      title = 'Part earned · ' + part.name;
      display.classList.add('part-earned');
      display.innerHTML = `<span hidden data-specimen="${event.id}"></span>
        <div class="place-row" aria-hidden="true"><i>${icon(event.id)}</i></div>
        <small>${event.named ? part.family + ' · ' : ''}New part earned</small><h2>${part.name}</h2>
        <p>${earnedBy(event.id)}</p>
        <p>Available in starting bodies and at scrap heaps.</p>
        <button>Continue →</button>`;
    } else {
      title = (event.count === 4 ? 'Fourth' : 'Fifth') + ' place ' + (event.usable ? 'opened' : 'earned');
      const cells = Array.from({length:event.count}, (_, i) => {
        const part = view.parts[i];
        const kind = part ? 'filled' : i < view.capacity ? 'vacant' : 'outline';
        return `<i class="${kind}">${part ? icon(part.id) : ''}</i>`;
      }).join('');
      display.innerHTML = `<div class="place-row" aria-hidden="true">${cells}</div>
        <h2>${title}</h2><button>Continue →</button>`;
    }
    dialog.prepend(display);
    dialog.classList.add('revealing');
    dialog.setAttribute('aria-label',title);
    dialog.removeAttribute('aria-labelledby');
    const next = display.querySelector('button');
    const cancel = e => { e.preventDefault(); e.stopImmediatePropagation(); finish(); };
    dialog.addEventListener('cancel',cancel,true);
    next.onclick = finish;
    next.focus({preventScroll:true});
    const pose = view.reveal = {progress:still ? 1 : 0, focus:1};
    let start, frame;
    function finish() {
      cancelAnimationFrame(frame);
      dialog.removeEventListener('cancel',cancel,true);
      dialog.classList.remove('revealing');
      dialog.removeAttribute('aria-label');
      dialog.setAttribute('aria-labelledby','speaker');
      display.remove();
      delete view.reveal;
      hud.refreshGuide?.();
      advance();
    }
    function animate(now) {
      if (!dialog.isConnected || view !== hud.current) return;
      start ??= now;
      const elapsed = now - start;
      // Leave time to read how the part was earned. The place animation
      // keeps its original automatic transition into the recap.
      if (part && (still || elapsed >= 1650)) {
        pose.progress = 1;
        hud.refreshGuide?.();
        return;
      }
      if (elapsed >= (still ? 1650 : 2800)) return finish();
      if (!still) {
        pose.progress = Math.max(0, Math.min(1, (elapsed - 200) / 1450));
        pose.focus = Math.min(1,(2800 - elapsed) / 540);
        display.style.opacity = pose.focus;
        hud.refreshGuide?.();
      }
      frame = requestAnimationFrame(animate);
    }
    frame = requestAnimationFrame(animate);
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
      item.textContent = text;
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
      lesson.querySelector('.lesson-price')?.remove();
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
  window.PLEB_GUIDE = {balances, changes, showChanges, outcome, showOutcome, milestone, showMilestones, orient, meet, practiceBody, lesson, cue, review, transition};
})();
