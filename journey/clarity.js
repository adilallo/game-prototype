// Presentation helpers. Only the UI calls these with a live state or action.
// The scene gets rendered labels and the same public view as before.
(() => {
  const E = window.PLEB_ENGINE, D = window.PLEB_DATA, R = D.RULES;
  const names = {...E.BILL_NAMES, credit:'Credit', cond:'Condition', value:'Value'};
  const paths = {
    debt: 'M4 3h12v15l-3-2-3 2-3-2-3 2ZM7 7h6M7 11h4',
    offload: 'M2 10h13m-4-4 4 4-4 4M6 6V3h12v14H6v-3',
    load: 'm2 6 8-4 8 4-8 4ZM2 10l8 4 8-4M2 14l8 4 8-4',
    credit: 'M2 10a8 8 0 1 0 16 0 8 8 0 1 0-16 0M7 6l6 4-6 4Z',
    cond: 'M10 2l7 8-7 8-7-8Z',
    value: 'M10 17C-7 6 6-2 10 6 14-2 27 6 10 17Z'
  };
  const mark = key => `<svg class="resource" aria-hidden="true" viewBox="0 0 20 20"><path d="${paths[key]}"/></svg>`;
  const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
  function quantity(key, amount, before) {
    const good = E.BILL_NAMES[key] ? amount < 0 : amount > 0;
    const change = before == null ? '' : ` · ${before} → ${before + amount}`;
    return `<span class="quantity ${amount ? good ? 'relief' : 'charge' : ''}">${mark(key)}${signed(amount)} ${names[key]}${change}</span>`;
  }
  function activation(key) {
    return {
      debt:`Each payout loses ${R.debtCut} Credit.`,
      load:`A working part risks losing ${R.loadWear} Condition at each test start.`,
      offload:'Once per test, starting a turn at this level or higher hides the roll and aim until you act or Hold.'
    }[key];
  }
  function rule(s,key) {
    return `At ${R.billActsAt} · ${activation(key)} At ${E.billLimit(s)}, the run ends.`;
  }
  function price(cost, s, actor) {
    const valve = s && E.coveringValve(s,cost);
    const rows = [], warnings = [];
    if (!valve) {
      for (const key of Object.keys(E.BILL_NAMES)) {
        if (!cost[key]) continue;
        const before = s?.bills[key], after = before + cost[key];
        rows.push(quantity(key,cost[key],before));
        if (before < R.billActsAt && after >= R.billActsAt && after < E.billLimit(s))
          warnings.push(`<span class="threshold">${activation(key)}</span>`);
      }
      if (cost.credit) rows.push(quantity('credit',-cost.credit,s?.credit));
    }
    if (cost.cond) rows.push((valve ? E.def(actor).name + ' ' : '') + quantity('cond',-cost.cond,actor?.cond));
    if (valve) {
      const wear = E.def(valve).trigger.wear;
      rows.push('Valve ' + (wear ? quantity('cond',-wear,valve.cond) : 'refuses payment'));
      if (wear >= valve.cond) rows.push('Valve breaks.');
    }
    return [...rows,...warnings].join(' ');
  }
  const actionPrice = (s,a) => price(E.priceOf(s,a),s,E.byUid(s,a.uid));
  function effect(s,p) {
    const d = E.def(p), times = D.BOONS[p.boon]?.kind === 'twice' ? 2 : 1;
    if (!E.working(p)) return E.counts(s,p) ? 'Broken · Still counts through its bond.' : 'Broken · Restore Condition to use it.';
    const remaining = times - p.fired;
    if (d.trigger?.type === 'restore') return 'Automatic · Prevents a loss of Value or Condition, including collection. ' +
      (remaining ? 'Ready × ' + remaining : 'Used this test.');
    if (d.trigger?.type === 'refuse') return 'Automatic · When armed, spends Condition to refuse the next Credit or bill cost. ' +
      (remaining ? (p.armed ? 'Armed' : 'Off') + ' · ' + remaining + ' left.' : 'Used this test.');
    if (d.free?.type === 'prime') return (p.primed ? 'Running' : 'Start before acting') +
      ` · Automatic · +${d.passive.gain * times} Value per other part use (${p.echo}/${d.passive.max}).`;
    if (d.work) return quantity('value',d.work.gain * times) + ' this test.';
    if (d.act?.type === 'name' && s.test?.settled)
      return quantity('value',d.act.gain * times) + ' · The roll has landed.';
    const auto = d.passive && !['rest','route'].includes(d.passive.type);
    return (auto ? 'Automatic · ' : '') + d.text.replace('value','Value');
  }
  function prompt(s,actions,picking) {
    if (picking) return 'Choose a lit part or cancel.';
    const has = type => actions.some(a => a.type === type);
    if (!actions.length) return 'Resolving the check…';
    if (has('end-turn')) {
      if (has('hold')) return 'Act again, Hold or end your turn.';
      if (has('work') || has('act')) return 'Use another part or end your turn.';
      return has('dose') ? 'Take a dose or end your turn.' : 'End your turn.';
    }
    if (has('hold') && !has('work') && !has('act')) return actions.length > 1 ? 'Use an option or Hold.' : 'Hold to advance.';
    return 'Choose a part or Hold.';
  }
  // No draw is sampled for a reroll. The only returned numbers are the
  // immediate quote and the current turn's receipt, never the next deal.
  const short = name => name.split(' ').at(-1);
  function forecast(s,a) {
    if (!a || s.phase !== 'act' || s.over || !E.sees(s) || a.fatal || a.type === 'rebid') return;
    if (!['act','work','hold','end-turn','dose','prime','arm','aim','show','transit','shunt'].includes(a.type)) return;
    if (a.kind === 'inherit' && R.glitchGlandDestroys > 1 && D.BOONS[E.byUid(s,a.uid).boon]?.kind === 'twice') return;
    const sim = E.clone(s), t = sim.test;
    const end = a.type === 'end-turn';
    if (!end) E.apply(sim,a);
    if (sim.over) return;
    const out = {now:E.quote(sim)};
    if (!t.played) return out;
    if (t.variant === 'harvest' && !t.redirected && t.harvestTie !== undefined && E.harvestPool(sim).length > 1 && !E.turnStop(sim))
      return {...out, uncertain:true};
    const stopped = E.turnStop(sim);
    E.apply(sim,{type:'end-turn'});
    out.end = t.quotes[s.test.turn];
    out.check = stopped ? short(stopped) + ' stops check' : t.last.hits.map(hit => {
      if (hit.removed) return short(hit.name) + ' taken';
      if (!hit.lost) return 'Check blocked';
      return short(hit.name) + ' −' + hit.lost + ' Condition';
    }).join(' · ') || 'No hit';
    return out;
  }
  function flow(s,a,projection,extra) {
    const t = s.test;
    if (!E.sees(s)) return 'Skip this action. Reveal the roll and check.';
    const hold = a.type === 'hold';
    const target = E.byUid(s,t.aim);
    let action = extra ? 'Skip remaining actions' : '';
    const aimed = target?.shown && E.working(target);
    if (hold && t.settled) return 'Skip extra action · Roll landed';
    if (hold) {
      action = 'Skip action · ' + (t.variant === 'open'
        ? 'Roll on each working part'
        : aimed ? 'Roll ' + signed(E.rollNow(t)) + ' → ' + short(E.def(target).name) : 'No roll recipient');
    }
    let check = projection?.uncertain ? 'Harvest may shift' : projection?.check || 'Resolve check';
    if (hold && t.variant !== 'harvest' && aimed && check === short(E.def(target).name) + ' −' + t.strength + ' Condition')
      check = 'Check lands';
    return [action, check, projection?.end != null ? 'End Value ' + projection.end : ''].filter(Boolean).join(' · ');
  }
  window.PLEB_CLARITY = {mark,quantity,price,actionPrice,rule,effect,forecast,flow,prompt};
})();
