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
    if (mode === 'parts') {
      intro.querySelector('p').textContent = 'Only working parts in play count.';
      const next = intro.querySelector('#wake-next');
      next.dataset.ui = 'lesson';
      next.firstElementChild.textContent = 'Start guided practice';
      return;
    }
    const count = D.RULES.targets.length;
    const route = Array.from({length: count}, (_, i) => `<i>${i + 1}</i>`).join('');
    intro.querySelector('h1').outerHTML = `
      <h1 tabindex="-1">You have a <em>body.</em></h1>
      <div class="escape-path" aria-hidden="true">${route}${arrow}${icon('you')}</div>
      <p>Pass ${count} tests to escape.</p>`;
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
      const [id, key, copy] = steps[index],
        t = sample.test;
      const label = sample.stop
        ? sample.stop.thing.id === 'heap'
          ? 'Scrap heap'
          : D.STOPS[sample.stop.thing.id].name
        : t.variant
          ? D.TESTS[t.variant].name
          : t.turn
            ? `Turn ${t.turn} of ${t.turns}`
            : 'First test';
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
          ? `<button data-ui="heap">${replaying ? 'Return to game' : 'Start game'} →</button>`
          : key
            ? ''
            : '<button data-ui="advance">Next →</button>';
      return `<aside class="lesson" aria-live="polite">
        <div class="lesson-label">Practice · ${label}</div>
        ${cost || change ? `<div class="lesson-price">${cost || change}</div>` : ''}
        <p>${text}</p>${controls}</aside>
        ${replaying && id === 'finish' ? '' : `<button class="leave-lesson" data-ui="heap">${replaying ? 'Return to game' : 'Skip guidance'} ↗</button>`}`;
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
    const tip = (kind, id, title, text) => `
      <aside class="run-cue" data-focus="${kind}" data-topic="${id}" aria-live="polite">
        <div class="lesson-label">${title}</div>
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
      return tip('stop', stop.id, place.name, text[stop.id]);
    }
    if (fresh('carry') && (stop || s.phase === 'setup') && s.parts.some((p) => !p.shown)) {
      const swap = E.legalActions(s).find((a) => a.type === 'swap');
      if (swap) {
        const name = E.def(E.byUid(s, swap.uid)).name;
        return tip(
          'carry',
          'carry',
          'Carried part',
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
        `${name} · ${s.bills[id]} / ${limit}`,
        `At ${R.billActsAt}, ${effect}. At ${limit}, your run ends.`
      );
    }
    if (s.credit !== R.startCredit && fresh('credit')) {
      return tip('credit', 'credit', 'Credit', 'Earn Credit by passing tests. Spend it at stops or on parts.');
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

  function review(app, t, open, esc) {
    const {bill, result: res} = t;
    if (!res && !bill) return;
    // A bill can end the run before the check. Only include completed turns.
    const values = Array.from(t.quotes);
    const last = values.length - 1;
    const modal = document.createElement('dialog');
    modal.className = 'guidance test-review';
    modal.setAttribute('aria-labelledby', 'review-title');
    const name = D.TESTS[t.variant]?.name || 'Test ' + (t.step + 1);
    const title = bill ? esc(bill.name) + ' limit' : res.pass ? 'Passed' : 'Missed';
    const passed = !bill && res.pass;
    modal.innerHTML = `
      <div class="guide-label">${esc(name)}</div>
      <div class="review-result">
        <h2 id="review-title" class="${passed ? 'plus' : 'minus'}">${passed ? '✓' : '×'} ${title}</h2>
        ${
          bill
            ? `<div class="bill-limit">${'◆ '.repeat(bill.value)}${Number(bill.value)} / ${Number(bill.limit)}</div>`
            : `<div class="score-pair">Value <b>${Number(res.quote)}</b> <span></span> Target <b>${Number(res.target)}</b></div>`
        }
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
      <button class="wake-next" autofocus>Close recap <span aria-hidden="true">→</span></button>`;
    app.append(modal);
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
    modal.querySelector('.wake-next').onclick = () => modal.close();
    const show = () => {
      current = 0;
      overview();
      modal.showModal();
    };
    // The menu is rebuilt by the spatial HUD on load. Delegate reopening
    // to the permanent result button, including the escape screen.
    const replay = document.createElement('button');
    replay.className = 'review-again';
    replay.textContent = 'Review test';
    replay.setAttribute('aria-haspopup', 'dialog');
    replay.onclick = show;
    (app.querySelector('.winscreen') || app.querySelector('.stage')).append(replay);
    if (open) show();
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
  window.PLEB_GUIDE = {orient, practiceBody, lesson, cue, review, transition};
})();
