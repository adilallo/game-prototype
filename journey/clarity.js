// Journey's public units and exchanges. Keep all live state in the shared
// controls. The scene receives only their public labels and projections.
(() => {
  const E = window.PLEB_ENGINE, D = window.PLEB_DATA, R = D.RULES;
  const names = {...E.BILL_NAMES, credit:'Credit', cond:'Condition', value:'Value', barrier:'Blocks the check', dose:'Dose'};
  const paths = {
    debt:'M3 2H17V19L14 16L12 19L10 16L8 19L6 16L3 19Z M6 6H14V7H6Z M6 10H12V11H6Z',
    offload:'M6 2H18V18H6V14H8V16H16V4H8V6H6Z M1 9H10V6L14 10L10 14V11H1Z',
    load:'M1 6L10 1L19 6L10 11Z M1 10L2 9L10 13L18 9L19 10L10 15Z M1 14L2 13L10 17L18 13L19 14L10 19Z',
    credit:'M1 10A9 9 0 1 0 19 10A9 9 0 1 0 1 10 M3 10A7 7 0 1 0 17 10A7 7 0 1 0 3 10 M5 10L10 4L15 10L10 16Z M9 10Q10 5 11 10Q10 15 9 10',
    cond:'M10 1L16 10L10 19L4 10Z M10 3V16L14 10Z',
    value:'M9 2C-1 1-2 13 9 19Q2 9 9 2 M11 2C21 1 22 13 11 19Q18 9 11 2 M10 4Q4 9 10 16Q16 9 10 4',
    barrier:'M2 4L10 1L18 4Q18 14 10 19Q2 14 2 4 M5 6L10 4L15 6Q15 12 10 16Q5 12 5 6',
    dose:'M5 10L10 5Q16 -1 19 6Q20 9 15 13L11 17Q4 22 2 15Q1 13 5 10 M7 10L11 14L15 10L11 6Z'
  };
  const mark = key => `<svg class="resource unit-${key}" aria-hidden="true" viewBox="0 0 20 20"><path fill-rule="evenodd" d="${paths[key]}"/></svg>`;
  const signed = n => (n < 0 ? '−' : n > 0 ? '+' : '') + Math.abs(n);
  const short = name => name.split(' ').at(-1);
  const times = p => D.BOONS[p?.boon]?.kind === 'twice' ? 2 : 1;
  function quantity(key, amount, owner) {
    const label = signed(amount) + ' ' + names[key];
    return `<span class="quantity" data-unit="${key}" data-change="${amount}"${owner ? ' data-owner="'+owner+'"' : ''} aria-label="${label}">${signed(amount)}${mark(key)}<span class="unit-name">${names[key]}</span></span>`;
  }
  function units(key,n,limit) {
    return Array.from({length:limit},(_,i) =>
      `<i class="unit${i<n?' full':''}${i+1===R.billActsAt?' tooth':''}${i+1===limit?' terminal':''}">${mark(key)}</i>`).join('');
  }
  function rule(s,key) {
    const limit = E.billLimit(s);
    if (s.bills[key] === limit-1) return 'Next ' + names[key] + ' ends this run.';
    const effect = {
      debt:`payouts lose ${R.debtCut} Credit.`,
      load:`a working part risks ${R.loadWear} Condition at test start.`,
      offload:'the first turn starting at this level or higher each test hides roll and aim until you act or Hold.'
    }[key];
    return `At ${R.billActsAt}, ${effect} ${limit} ends the run.`;
  }
  function price(cost, s, actor) {
    const valve = s?.phase === 'act' && E.coveringValve(s,cost);
    const rows = [], warnings = [];
    if (!valve) {
      for (const key of Object.keys(E.BILL_NAMES)) {
        if (!cost[key]) continue;
        const before = s?.bills[key], after = before + cost[key];
        rows.push(quantity(key,cost[key]));
        if (before < R.billActsAt && after >= R.billActsAt && after < E.billLimit(s))
          warnings.push(key==='debt' ? 'Payout ' + quantity('credit',-R.debtCut) :
            key==='load' ? 'Test start risks ' + quantity('cond',-R.loadWear) : 'Can hide roll and aim');
      }
      if (cost.credit) rows.push(quantity('credit',-cost.credit));
    }
    if (cost.cond) rows.push((valve ? short(E.def(actor).name) + ' ' : '') + quantity('cond',-cost.cond,actor?.uid));
    if (valve) {
      const wear = E.def(valve).trigger.wear;
      rows.push('Valve ' + (wear ? quantity('cond',-wear,valve.uid) : 'refuses payment'));
      if (wear >= valve.cond) warnings.push('Valve breaks.');
    }
    return rows.join(' ') + warnings.map(w => `<span class="threshold">${w}</span>`).join('');
  }
  const actionPrice = (s,a) => price(E.priceOf(s,a),s,E.byUid(s,a.uid));
  function effect(s,p) {
    const d = E.def(p), left = times(p) - p.fired;
    if (!E.working(p)) return E.counts(s,p) ? 'Broken · Still counts' : 'Broken';
    if (d.trigger?.type === 'restore') return left ? (left>1?'First two losses blocked':'First loss blocked') : 'Used';
    if (d.trigger?.type === 'refuse') return !left ? 'Used' : (p.armed ? 'Armed' : 'Refuse next payment') + ' · ' + quantity('cond',-d.trigger.wear,p.uid) + (p.cond<=d.trigger.wear?' · Valve breaks.':'');
    if (d.free?.type === 'prime') return p.echo>=d.passive.max ? 'Used' : quantity('value',d.passive.gain*times(p))+' per other use';
    if (d.passive?.type === 'rest') return p.once ? 'Used' : 'Hold & heal when damaged';
    if (d.passive?.type === 'keepdose') return left ? 'Keeps the next dose' : 'Used';
    if (d.passive?.type === 'keep') return p.once ? 'Used' : 'Hold banks an action';
    return p.once ? 'Used' : '';
  }
  // Pricing, timing and spoken names come from the very same fragments.
  const plain = html => html.replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  function exchange(s,a,fatal,esc) {
    const p = E.byUid(s,a.uid), d = p && E.def(p), dose = s.doses[a.i];
    const again = a.again ? ' again' : '';
    const val = n => quantity('value',n*times(p));
    const barrier = mark('barrier');
    const free = s.phase === 'act' && ['prime','arm','aim','dose','show','transit','shunt','rebid'].includes(a.type);
    let verb = esc(a.label), gain = '', note = '', speech = '';
    switch (a.type) {
      case 'work': verb = 'Work'+again; gain=val(d.work.gain); break;
      case 'act':
        verb = ({guard:'Guard',shield:'Intercept',name:'Set roll',share:'Share',insulate:'Protect',inherit:'Destroy'})[a.kind]+again;
        if (d.act.gain) gain=val(d.act.gain);
        if (a.kind==='guard' || a.kind==='insulate') { gain+=' '+barrier; speech=names.barrier; }
        if (a.kind==='insulate' && d.act.heal) gain+=' up to '+quantity('cond',d.act.heal*times(p));
        if (a.kind==='share') gain+=' each other';
        if (a.kind==='name') {
          if (!s.test.settled || s.test.variant==='falling') verb+=' '+signed(a.face);
          else verb='Gain'+again;
        }
        break;
      case 'hold':
        if (a.heal) { verb='Hold & heal'; gain='up to '+quantity('cond',d.passive.heal); }
        else speech='skip this action';
        break;
      case 'end-turn': verb='End turn'; break;
      case 'arm': verb=p.armed?'Switch off':'Arm'; break;
      case 'aim': verb='Redirect check'; break;
      case 'rebid': verb='Reroll'; break;
      case 'dose':
        verb='Take';
        if (dose==='insulation') { gain=barrier; speech=names.barrier; }
        if (dose==='recovery') gain='up to '+quantity('cond',2);
        if (dose==='minute') gain='Extra action';
        if (dose==='absolution') gain='';
        if (dose==='redline') {
          const on = E.byUid(s,s.test.landed);
          gain=!s.test.settled ? '+2 roll' : on ? quantity('value',2*(E.def(on).market||1)) : 'No recipient';
        }
        if (s.parts.some(q=>q.shown && E.working(q) && E.def(q).passive?.type==='keepdose' && q.fired<times(q))) note='Dose kept';
        break;
      case 'borrow': verb='Borrow'; gain=quantity('credit',D.STOPS.lender.give); break;
      case 'repay': verb='Repay'; gain=quantity(a.bill,-1); break;
      case 'heal': verb='Heal'; gain=quantity('cond',1); break;
      case 'buy': verb='Buy'; gain=mark('dose'); speech=D.DOSES[s.stop.thing.offers[a.i]].name; break;
      case 'change': verb='Certify'; gain=quantity('value',D.CHANGES.certified.gain); note='Checked first on ordinary turns'; break;
      case 'look': verb='Replace'; note='May find nothing'; break;
      case 'route': verb='Choose stop'; break;
    }
    const cost = a.cost ? actionPrice(s,a) : '';
    const [paid,warning] = cost.split(/(?=<span class="threshold">)/);
    if (fatal) { gain=''; note='Ends this run'; speech=''; }
    const timing = free ? a.type==='dose' ? 'Dose. Keeps remaining actions' : 'Free action' :
      ['act','work','hold'].includes(a.type) && a.key!=='hold' ? 'Uses action' : '';
    const html = `<span class="verb">${verb}${free?' ↩':''}</span>${paid?' <span class="cost">'+paid+'</span>':''}${paid&&gain?' →':''} ${gain}${warning||''}${note?'<span class="threshold">'+note+'</span>':''}`;
    const label = [plain(verb),timing,plain(paid),plain(gain),speech,plain(warning||''),note].filter(Boolean).join('. ');
    return {html,label,free};
  }

  // Do not forecast a draw, or return a sample of a hidden tie-break.
  function forecast(s,a) {
    if (!a || s.phase !== 'act' || s.over || !E.sees(s) || a.fatal || a.type === 'rebid') return;
    if (!['act','work','hold','end-turn','dose','prime','arm','aim','show','transit','shunt'].includes(a.type)) return;
    if (s.test.variant==='open' && ['transit','show'].includes(a.type)) return;
    if (a.kind === 'inherit' && R.glitchGlandDestroys > 1 && times(E.byUid(s,a.uid)) > 1) return;
    const sim = E.clone(s), t = sim.test;
    if (a.type !== 'end-turn') E.apply(sim,a);
    if (sim.over) return;
    const out = {now:E.quote(sim)};
    if (!t.settled && a.type==='dose' && s.doses[a.i]==='redline') {
      out.redline={};
      for (const p of sim.parts.filter(q=>q.shown && E.working(q))) {
        out.redline[p.uid] = t.variant==='open' ? E.fieldRoll(t,p.uid) : E.rollNow(t)*(E.def(p).market||1);
      }
    }
    if (t.variant === 'harvest' && !t.redirected && t.harvestTie !== undefined && E.harvestPool(sim).length > 1) {
      if (!E.turnStop(sim)) return {...out, uncertain:true};
      // A blocked collection cannot affect the score. Keep its barrier on
      // the public socket instead of revealing the private tie draw.
      t.aim = s.test.aim;
      t.redirected = true;
    }
    // A free action can protect the threatened socket without spending the
    // player's move. Estimate its damage only, never promise an end Value.
    sim.fx = [];
    E.settleTurn(sim);
    out.hits = sim.fx.filter(x=>x.kind==='check').map(({uid,lost,removed,hit})=>({uid,lost:lost||0,removed:!!removed,blocked:!hit}));
    if (t.played) out.end = t.quotes[s.test.turn];
    out.check = t.last.hits.map(hit => {
      if (hit.removed) return hit.name + ' taken';
      if (!hit.lost) return 'Check blocked';
      return hit.name + ' −' + hit.lost + ' Condition';
    }).join(' · ') || 'No hit';
    return out;
  }
  window.PLEB_CLARITY = {mark,quantity,price,actionPrice,rule,effect,forecast,exchange,units,names,short,signed};
})();
