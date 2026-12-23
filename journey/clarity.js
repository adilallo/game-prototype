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
  const roleVerb = role => ({producer:'Produce',defender:'Defend',support:'Support'})[role];
  // The signed public reading stays intact for inspection. Only visible,
  // known points produce pieces. A flat roll and a hidden roll are distinct.
  function tokenFace(label, check) {
    const match = /^(?:(\d+)×)?([+−-]?)(\d+)$/.exec(label);
    const n = match ? Number(match[1] || 1) * Number(match[3]) : 0;
    const glyph = label==='harvest' ? '✶' : !match ? '?' : !n ? '=' : check ? '♦' : match[2]==='+' ? '+' : '−';
    const count = n || 1;
    const cols = Math.ceil(Math.sqrt(count)), rows = Math.ceil(count/cols);
    return {glyph,count,cols,rows};
  }
  function faceInk(label,check) {
    const {glyph,count,cols,rows} = tokenFace(label,check);
    const ink = glyph==='♦' ? mark('cond') : glyph;
    return `<span class="pieces" aria-hidden="true" style="--cols:${cols};--rows:${rows}">${('<i>'+ink+'</i>').repeat(count)}</span>`;
  }
  function quantity(key, amount, owner) {
    const label = signed(amount) + ' ' + names[key];
    return `<span class="quantity" data-unit="${key}" data-change="${amount}"${owner ? ' data-owner="'+owner+'"' : ''} role="img" aria-label="${label}"><span class="tokens" aria-hidden="true">${amount ? mark(key).repeat(Math.abs(amount)) : '='}</span><span class="unit-name">${names[key]}</span></span>`;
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
    if (cost.value) rows.push(quantity('value',-cost.value,actor?.uid));
    if (cost.cond) rows.push((valve ? short(E.def(actor).name) + ' ' : '') + quantity('cond',-cost.cond,actor?.uid));
    if (valve) {
      const wear = E.def(valve).trigger.wear;
      rows.push('Valve ' + (wear ? quantity('cond',-wear,valve.uid) : 'refuses payment'));
      if (wear >= valve.cond) warnings.push('Valve breaks.');
    }
    return rows.join(' ') + warnings.map(w => `<span class="threshold">${w}</span>`).join('');
  }
  const actionPrice = (s,a) => price(E.priceOf(s,a),s,E.byUid(s,a.uid));
  // The compact card shows either a use or its current state, never both.
  function effect(s,p,reason) {
    const d=E.def(p), left=times(p)-p.fired;
    const verb=roleVerb(d.role)+' · ';
    if (p.collected) return 'Collected · Cannot heal';
    if (!E.working(p)) return verb+(E.counts(s,p) ? 'Broken · Still counts' : 'Broken');
    if (s.test.marketShields?.[0] === p.uid) return verb+'Market and check covered';
    if (d.act?.type==='lock' && s.test.cortex) return verb+'Part rolls +2 this test';
    if (E.availableCharge(p)) {
      if (d.act.type==='restore') return verb+(left>1?'Next two losses blocked':'Next loss blocked');
      if (d.act.type==='refuse') return verb+(left>1?'Next two payments covered':'Next payment covered');
      if (d.act.type==='keepdose') return verb+(left>1?'Next two doses kept':'Next dose kept');
    }
    if (p.primed && p.echo<d.passive.max)
      return verb+quantity('value',d.passive.gain*times(p))+' per other use';
    if (d.act?.type==='bank' && p.once && s.test.banked>0)
      return verb+(s.test.turn===s.test.bankTurn ? 'Action saved' : 'Extra action available');
    return verb+(reason || (s.test.played?'No action left':'No eligible target'));
  }
  // Pricing, timing and spoken names come from the very same fragments.
  const plain = html => html.replace(/<span class="pieces".*?<\/span>/g,'')
    .replace(/<span class="unit-name">[^<]*<\/span>/g,'')
    .replace(/<span class="quantity"[^>]*aria-label="([^"]+)">/g,' $1 ')
    .replace(/<[^>]+>/g,' ').replace(/\s+/g,' ').trim();
  function exchange(s,a,fatal,esc) {
    const p = E.byUid(s,a.uid), d = p && E.def(p), dose = s.doses[a.i];
    const role = roleVerb(d?.role);
    const val = n => quantity('value',n*times(p));
    const barrier = mark('barrier');
    const free = s.phase === 'act' && ['dose','show'].includes(a.type);
    let verb = esc(a.label), gain = '', note = '', speech = '';
    switch (a.type) {
      case 'work': verb=role; gain=val(d.work.gain); break;
      case 'act':
        verb=role;
        if (a.kind==='rest') {
          const missing=s.parts.reduce((sum,q)=>sum+(q.collected?0:q.max-q.cond),0);
          const n=Math.min(missing,d.passive.heal*times(p));
          gain=(n>1?'up to ':'')+quantity('cond',n);
          break;
        }
        if (a.kind==='restore') {
          const twice=times(p)>1 && s.test.turn<s.test.turns;
          gain=barrier+' Market losses + checks';
          speech='Block market losses and checks this turn';
          if (twice) note='This turn and next';
        }
        if (a.kind==='refuse') {
          gain=val(1)+(times(p)>1?' · Skip next two payments':' · Skip next payment');
          note='Valve pays '+quantity('cond',-d.trigger.wear)+(times(p)>1?' each':'')+
            (p.cond<=d.trigger.wear?' · Breaks on payment':'');
        }
        if (a.kind==='keepdose') gain=times(p)>1?'Keep two doses · No Load':'Keep next dose · No Load';
        if (a.kind==='prime') gain=val(d.passive.gain)+' now + per other use';
        if (a.kind==='bank') gain=(times(p)>1?'Save two actions':'Save action')+' · No repeat wear';
        if (a.kind==='aim') gain='Take Value · Redirect check';
        if (a.kind==='lock') {
          gain='Part rolls '+faceInk('+2',false)+' this test';
          speech='Set part rolls to +2. Hold rolls normally';
        }
        if (a.kind==='rebid') gain=quantity('value',1)+(s.test.cortex && s.test.variant!=='open' ? '' : ' · Keep better roll');
        if (a.kind==='refresh') gain='Ready a used part';
        if (a.kind==='inherit') {
          note='Destroy a part · Gain lasts this body';
        }
        if (a.kind==='shield') note='Takes the check';
        if (d.act.gain) gain=val(d.act.gain);
        if (a.kind==='guard' || a.kind==='insulate') { gain+=' '+barrier; speech=names.barrier; }
        if (a.kind==='insulate' && d.act.heal) gain+=' up to '+quantity('cond',d.act.heal*times(p));
        if (a.kind==='share') gain+=' each other';
        if (a.kind==='name' && (!s.test.settled || s.test.variant==='falling')) {
          gain+=' · Set roll '+faceInk(signed(a.face),false);
          speech='Set roll to '+signed(a.face);
        }
        break;
      case 'hold': speech='skip this action'; break;
      case 'end-turn': verb='End turn'; break;
      case 'dose':
        verb='Take';
        if (dose==='insulation') { gain=barrier; speech='Blocks all checks this turn. Once per test'; note='Once per test'; }
        if (dose==='recovery') gain='up to '+quantity('cond',2);
        if (dose==='minute') gain='Extra action';
        if (dose==='absolution') gain='';
        if (dose==='redline') {
          const on = E.byUid(s,s.test.landed);
          if (!s.test.settled) { gain='Roll '+faceInk('+2',false); speech='Add 2 to roll'; }
          else gain=on ? quantity('value',2*(E.def(on).market||1)) : 'No recipient';
        }
        if (E.keepingDose(s)) note=dose==='insulation'?'Kept for next test · No Load':'Dose kept · No Load';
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
    if (a.type==='act' && d.act.limited && !note) {
      const extra=['rebid','aim'].includes(a.kind) && times(p)>1;
      note=extra ? (p.frees?'One use left':'Two uses this test') : 'Once per test';
    }
    if (fatal) { gain=''; note='Ends this run'; speech=''; }
    const timing = free ? a.type==='dose' ? 'Dose. Keeps remaining actions' : 'Free action' :
      ['act','work','hold'].includes(a.type) && a.key!=='hold' ? 'Uses action' : '';
    const trade = paid && gain ? `<span class="trade"><span class="cost">${paid}</span> → <span class="benefit">${gain}</span></span>` :
      paid ? `<span class="cost">${paid}</span>` : gain;
    const separator = a.type==='act' && !paid && /^[A-Za-z]/.test(gain) ? ' · ' : ' ';
    const html = `<span class="verb">${verb}${free?' ↩':''}</span>${separator}${trade}${warning||''}${note?'<span class="threshold">'+note+'</span>':''}`;
    const label = [plain(verb),timing,plain(paid),a.kind==='lock'?'':plain(gain),speech,plain(warning||''),plain(note)].filter(Boolean).join('. ');
    return {html,label,free};
  }

  // Do not forecast a draw, or return a sample of a hidden tie-break.
  function forecast(s,a) {
    if (!a || s.phase !== 'act' || s.over || !E.sees(s) || a.fatal) return;
    if (a.kind==='rebid' && (!s.test.cortex || s.test.variant==='open')) return;
    if (!['act','work','hold','end-turn','dose','show'].includes(a.type)) return;
    if (s.test.variant==='open' && a.type==='show') return;
    if (a.kind === 'inherit' && R.glitchGlandDestroys > 1 && times(E.byUid(s,a.uid)) > 1) return;
    const sim = E.clone(s), t = sim.test;
    if (a.type !== 'end-turn') E.apply(sim,a);
    if (sim.over) return;
    const contributions = () => Object.fromEntries(s.parts.filter(p=>p.shown).map(p=>{
      const q=E.byUid(sim,p.uid);
      return [p.uid,q ? E.partValue(sim,q) : 0];
    }));
    const out = {now:E.quote(sim),parts:contributions()};
    if (!s.test.settled && t.marketShields?.[0]) out.marketShield=true;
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
    if (t.played) {
      out.end = t.quotes[s.test.turn];
      out.parts = contributions();
    }
    out.check = t.last.hits.map(hit => {
      if (hit.dodged) return 'Ghost · Misses '+hit.name;
      if (hit.collected) return hit.name+' collected · Still counts';
      if (hit.removed) return hit.name + ' taken';
      if (!hit.lost) return 'Check blocked';
      return hit.name + ' −' + hit.lost + ' Condition';
    }).join(' · ') || 'No hit';
    return out;
  }
  window.PLEB_CLARITY = {mark,condPath:paths.cond,quantity,roleVerb,tokenFace,faceInk,price,actionPrice,rule,effect,forecast,exchange,units,names,short,signed};
})();
