// Only the journey records these observations. The game supplies the real
// settlements, including protection, bound pairs and the last Harvest hit.
(() => {
  const E = window.PLEB_ENGINE,
    D = window.PLEB_DATA;
  const part = (id) => D.PARTS[id]?.name;
  function record(s, a, known) {
    const t = s.test;
    const turn = t?.turn,
      step = s.step,
      start = E.quote(s);
    const places = E.slotsOf(s),
      bills = {...s.bills};
    const actor = E.byUid(s, a.uid),
      victim = E.byUid(s, a.target);
    const transfer = a.kind==='aim' && victim && actor!==victim ? E.partValue(s,victim) : 0;
    const dose = a.type === 'dose' && s.doses[a.i];
    const stopped = a.type === 'end-turn' && E.turnStop(s);
    const before =
      a.type === 'end-turn' ? s.parts.map((p) => ({uid: p.uid, id: p.id, counts: E.counts(s, p)})) : [];
    const where =
      'Body ' + s.run + (t ? ' · Test ' : ' · Step ') + (step + 1) + (turn ? ' · Turn ' + turn : '');
    const note = (key, text) => {
      if (known && text) (known.examples ??= {})[key] = {where, text};
    };
    // Keep the first concrete example of each pattern a player is watching.
    // Repeating the same move won't keep bringing the pin to the top.
    const tracking = id => !s.practice && known?.pins?.includes('question:' + id);
    function finding(id, kind, text, subject) {
      if (!tracking(id)) return;
      const facts = (known.roadNotes ??= {})[id] ??= {};
      if (facts[kind]) return;
      const session = window.PLEB_CARETAKER.session(s);
      known.roadOrder = (known.roadOrder || 0) + 1;
      facts[kind] = {where, text, session, order:known.roadOrder, subject};
      ((known.questionUpdates ??= {})[id] ??= {}).road = true;
    }
    const unlocked = s.way.channel.unlocked;
    const watchingTitle = !window.PLEB_NAMING && (tracking('name') || tracking('record'));
    const title = watchingTitle && !s.name.own && E.nameTag(s).title;
    // A later check can take the very part the player was named for.
    if (!window.PLEB_NAMING && a.type === 'begin' && t?.variant === 'harvest') t.collectionName = E.nameTag(s).title;
    const paid = a.type==='work' && actor?.id==='payroll' && !E.coveringValve(s,E.def(actor).work.cost);
    const credit = s.credit;
    E.apply(s, a);
    if (window.PLEB_CONNECTED && !s.practice) {
      if (paid && s.credit<credit) t.paidSpool=true;
      const intro=s.way.channel.connected?.intro;
      if (intro?.learned && !intro.witnessed) {
        const seen = {
          glitch:s.fx.some(e=>e.kind==='burst'),
          mask:s.parts.some(p=>E.maskActive(s,p) && E.counts(s,p)),
          ghost:s.fx.some(e=>e.dodged),
          occult:s.fx.some(e=>e.kind==='check' && e.broke && E.byUid(s,e.uid)?.bind && E.counts(s,E.byUid(s,e.uid)))
        };
        if (seen[intro.learned]) intro.witnessed=true;
      }
    }
    // Keep just the last visible action at this stop or in this test.
    // It expires with the scene. The assistant never reads a future roll.
    if (!s.over && !s.practice && (s.stop || s.test)) {
      const scene = s.stop || s.test;
      if (['get','heal','change','swap','show','borrow','repay','route','buy','dose'].includes(a.type)) {
        scene.recent = {
          type:a.type, uid:a.type === 'get' ? s.parts.at(-1).uid : a.uid, target:a.target,
          dose:a.type === 'buy' ? s.doses.at(-1) : dose || undefined, bill:a.bill
        };
      } else delete scene.recent;
    }
    if (title && !s.name.own) {
      const next = E.nameTag(s).title;
      const swap = a.type === 'swap' && actor.id !== victim.id;
      const change = swap ? part(actor.id) + ' replaced ' + part(victim.id) + '. ' : '';
      if (next && next !== title) {
        const text = change + `My name changed from “${title}” to “${next}.”`;
        finding('name','changed',text,next);
        finding('record','renamed',text,next);
      } else if (swap && next === title) {
        finding('name','same',change + `The assistant still calls me “${title}.”`,part(actor.id));
      }
    }
    if (!window.PLEB_NAMING && s.over?.kind === 'fall') {
      const body = s.bodies.at(-1);
      if (body?.run === s.run && body.tag?.title)
        finding('memory','tag',`My body is still here. Its tag reads “${body.tag.title}.”`);
    }
    if (s.over?.win)
      finding('outside','escaped',`I got out with ${t.result.quote} left. The count stopped there.`);
    if (t?.result?.pass && s.way.channel.unlocked > unlocked)
      finding('room','earned' + unlocked,`I earned a place for another part. I can still only show ${places} in this body.`);
    if (E.slotsOf(s) > places)
      finding('room','place' + places,`I passed the test with room for ${places} parts. Now I can show ${E.slotsOf(s)}.`);
    if (a.type === 'continue') {
      approach(s);
      // Keep only the public, settled portions of this body's earlier tests.
      // The current result lives on s.test until the next crossing.
      if (!s.practice && t?.result) {
        const {variant, target, quotes, review, result} = t;
        (s.pastTests ??= []).push({step, variant, target, quotes, review, result});
      }
      s.crossing = {final: t.result.quote, value: E.quote(s), places, now: E.slotsOf(s)};
      if (t.result.quote !== E.quote(s))
        finding('worth','crossing',`I passed with ${t.result.quote}. At the next stop my parts were worth ${E.quote(s)}.`);
      note('road', 'Test ' + t.result.quote + ' → next stop ' + E.quote(s) + ' value.');
      return s;
    }
    if (s.crossing && a.type !== 'walk') delete s.crossing;
    for (const [key, n] of Object.entries(s.bills)) {
      if (n === bills[key]) continue;
      const cause = dose ? 'I took ' + D.DOSES[dose].name + '. ' : '';
      finding('cost',key + (n > bills[key] ? 'Up' : 'Down'),
        cause + E.BILL_NAMES[key] + ' went from ' + bills[key] + ' to ' + n + '.');
      note(
        'bill:' + key,
        E.BILL_NAMES[key] + ' ' + bills[key] + ' → ' + n + (n >= E.billLimit(s) ? ' · Run ended' : '')
      );
    }
    if (a.type === 'get') {
      const p = s.parts.at(-1);
      if (!p.shown) {
        const text = part(p.id) + ' went into reserve. Value stayed at ' + E.quote(s) + '.';
        note('carry',text);
        finding('parts','reserve',text,part(p.id));
      }
    }
    if (a.type === 'swap') {
      const swap = part(actor.id) + ' replaced ' + part(victim.id) + '. ';
      const text = swap + 'Value ' + start + ' → ' + E.quote(s) + '.';
      note('carry', text);
      finding('parts','swap',text,part(victim.id));
      const family = D.PARTS[actor.id].family;
      if (actor.id !== victim.id && family === D.PARTS[victim.id].family &&
          tracking('families') && window.PLEB_FAMILIES.known(known,family))
        finding('families',family,swap + `Both carry the sign of ${family}.`);
    }
    if (a.type === 'heal')
      finding('harm','repair',`I paid ${a.cost} to restore 1 Condition to ${part(actor.id)}.`,part(actor.id));
    if (!turn) return s;
    if (dose) {
      const text =
        D.DOSES[dose].name +
        (victim ? ' on ' + part(victim.id) : '') +
        ' · Load ' +
        bills.load +
        ' → ' +
        s.bills.load;
      note('doses', text);
      note('dose:' + dose, text);
    }
    if (actor && a.at === 'part' && !s.over) {
      const verb = ['work','act'].includes(a.type) ? window.PLEB_CLARITY.roleVerb(E.def(actor).role) : a.label;
      const text = part(actor.id) + ' · ' + verb +
        (victim && a.kind==='inherit' ? ' · Destroyed ' + part(victim.id) :
          victim && a.kind==='refresh' ? ' · Readied ' + part(victim.id) :
          transfer ? ' · Took ' + transfer + ' Value from ' + part(victim.id) :
          a.kind==='lock' ? ' · Part rolls +2 this test' : '');
      note('part:' + actor.id, text + ' · Value ' + start + ' → ' + E.quote(s));
      if (a.again) note('again', text + ' · ' + actor.cond + ' Condition left.');
      if (a.kind === 'inherit' && !victim.shown) note('carry', text + ' from reserve.');
    }
    if (['work', 'act', 'hold'].includes(a.type)) {
      (t.moves ??= []).push({id: actor?.id, type: a.type, spent: a.kind === 'inherit' ? victim.id : null,
        ...(a.kind==='refresh' ? {readied:victim.id} : {}),
        ...(transfer ? {transfer,from:victim.id} : {}),
        ...(a.kind==='lock' ? {lock:true} : {})});
    }
    if (a.type !== 'end-turn') return s;
    const last = t.last;
    const hits = s.fx
      .filter((e) => e.kind === 'check')
      .map((e) => ({
        id: before.find((p) => p.uid === e.uid)?.id,
        blocker: e.stopped ? stopped : part(before.find((p) => p.uid === e.blocker)?.id),
        lost: e.lost || 0,
        broke: e.broke, dodged:e.dodged, collected:e.collected,
        ...(e.broke && E.counts(s,E.byUid(s,e.uid)) ? {counted:true} : {}),
        removed: !!e.removed
      }));
    const lost = before
      .filter((p) => {
        const current = E.byUid(s, p.uid);
        return p.counts && (!current || !E.counts(s, current));
      })
      .map((p) => p.id);
    const end = t.quotes[turn];
    const moves = t.moves || [];
    (t.review ??= {})[turn] = {moves, prices: last.prices, on: last.on, before: start, hits, lost};
    if (window.PLEB_CONNECTED && !s.practice) {
      s.stamp = {paid:!!t.paidSpool,guard:hits.some(hit=>hit.blocker===D.PARTS.governor.name),
        hold:moves.some(m=>m.type==='hold')};
      delete t.paidSpool;
    }
    delete t.moves;
    note('market', last.market.join(' '));
    if (moves.some((m) => m.type === 'hold')) note('hold', last.market.join(' '));
    if (last.on && !moves.some((m) => m.id === last.on)) note('part:' + last.on, last.market.join(' '));
    const check = last.check.join(' ') + (end !== start ? ' Value ' + start + ' → ' + end + '.' : '');
    note(t.variant === 'harvest' ? 'collection' : 'checks', check);
    if (moves.some(m => m.type === 'hold'))
      finding('choice','hold',`I held. The market and the check went ahead. I finished the turn with ${end} value.`);
    for (const hit of hits) {
      if (!hit.id) continue;
      const name = part(hit.id);
      if (hit.removed && t.variant === 'harvest')
        finding('harvest','taken',`The Harvest took ${name}. My value after the check was ${end}.`,name);
      else if (hit.collected) finding('harvest','outline',name+' stayed in the count through its partner.',name);
      else if (hit.broke)
        finding('harm','broken',`${name} broke during the check. It still took up a place.`,name);
      else if (hit.lost)
        finding('harm','worn',`${name} lost ${hit.lost} Condition in the check and kept working.`,name);
      if (hit.blocker && !hit.lost && !hit.removed)
        finding('care','protected',`${hit.blocker} protected ${name}. It lost no Condition in the check.`,name);
    }
    if (hits.some((h) => h.broke)) note('break', check);
    for (const h of hits) if (h.id && (h.lost || h.removed)) note('part:' + h.id, check);
    const score = t.quotes[turn - 1] + ' → ' + end + ' value · Target ' + t.target;
    if (t.result) {
      const result = t.result.pass ? 'passed' : 'missed';
      finding('test', result, `I ${result} with ${t.result.quote} after the final check. The target was ${t.target}.`);
      const reserve = s.parts.find(p => !p.shown && E.working(p));
      if (reserve) finding('worth','reserve',
        `I finished with ${t.result.quote}. ${part(reserve.id)} was still working, but in reserve. It didn’t count.`,part(reserve.id));
      if (lost.length) finding('worth','lost',
        `${part(lost[0])} stopped counting in the last check. I ${result} with ${end} against a target of ${t.target}.`,part(lost[0]));
      note('tests', score + (t.result.pass ? ' · Passed' : ' · Missed'));
      if (t.result.payout != null) note('pay', '+' + t.result.payout + ' Credit');
    }
    if (t.variant) note('big:' + t.variant, score);
    return s;
  }

  function annotate(nodes, s, k, focus) {
    const parts = nodes.get('parts');
    if (parts) {
      if ((k.examples?.doses || k.pins?.includes('doses')) && !parts.some((item) => item.key === 'doses')) {
        parts.push({
          key: 'doses',
          name: 'Doses',
          text: 'A dose normally costs 1 Load and leaves your action available.',
          icon: 'stop:dispensary'
        });
      }
      const ids = new Set([...s.parts.map((p) => 'part:' + p.id), ...s.doses.map((id) => 'dose:' + id)]);
      // Keep a pinned part readable after this body has gone.
      for (const key of k.pins || []) if (/^(part|dose):/.test(key)) ids.add(key);
      for (const key of ids) {
        const [type, id] = key.split(':');
        const d = type === 'part' ? D.PARTS[id] : D.DOSES[id];
        if (!d) continue;
        const cost = d.work?.cost || d.act?.cost || d.free?.cost;
        const price = cost && E.costText(cost);
        const text =
          type === 'part'
            ? d.text +
              ' Base value ' +
              d.value +
              ' · Condition ' +
              d.cond +
              '.' +
              (price ? ' Cost on use · ' + price + '.' : '')
            : d.text + ' Normally costs 1 Load.';
        parts.push({key, name: d.name, text, icon: type === 'part' ? id : 'stop:dispensary'});
      }
    }
    for (const items of nodes.values()) {
      for (const item of items) {
        item.example = k.examples?.[item.key];
        if (focus && item.key === focus) item.focused = true;
      }
    }
  }
  // A tag belongs to the body that left it. Record the public location
  // before the next deal replaces the stop, test and sailing position.
  function leaveTag(s, crossing) {
    const b = s.bodies.at(-1);
    if (!s.over || s.practice || s.over.nobody || s.over.win || !b || b.run !== s.run || b.site) return;
    const t = s.test;
    if (t) {
      b.site = {phase:s.phase, test:t.variant, turn:t.turn, turns:t.turns};
    } else if (Number.isFinite(crossing)) {
      b.site = {phase:'passage', distance:crossing};
    } else {
      b.site = {phase:s.phase, stop:s.stop?.thing?.id};
    }
  }

  const testSite = b => ['setup','act','result'].includes(b.site?.phase);
  const byTest = s => s.bodies.some(b => b.step === s.step && testSite(b));
  const byStop = s => s.bodies.some(b => b.step === s.step && !testSite(b) && b.site?.phase !== 'passage');

  // The shared road pauses before the stop for a first encounter. When
  // all the tags are out on the water, continue to the stop normally
  // instead of asking the player to walk past an empty patch of water.
  function approach(s) {
    if (s.phase !== 'body' || s.over || byStop(s) || !E.bodyHere(s)) return;
    const road = E.legalActions(s).filter(a => a.at !== 'channel');
    if (road.length === 1 && road[0].type === 'walk') E.apply(s,road[0]);
  }

  // Project only the inscriptions from this stretch. Never send a seed,
  // the archive or a future stop to the scene. An older tag may be plain text.
  function remains(s, renderTag, esc) {
    if (s.over || s.practice || s.turning || s.sign) return [];
    return s.bodies.filter(b => b.step === s.step && (b.run == null || b.run < s.run)).reverse().map(b => {
      const site = b.site || {};
      const test = testSite(b);
      const place = test ? D.TESTS[site.test]?.name || 'Test ' + (s.step + 1) :
        site.phase === 'passage' ? 'On the water' : D.STOPS[site.stop]?.name;
      const plain = typeof b.name === 'string' ? b.name : typeof b.tag === 'string' ? b.tag : '';
      const step = 'Step ' + (s.step + 1);
      const label = [test && !site.test ? null : step, place, test && site.turn && 'Turn ' + site.turn].filter(Boolean).join(' · ');
      return {
        phase:site.phase, turn:site.turn, turns:site.turns, distance:site.distance,
        heading:b.run == null ? 'A worn tag' : 'Body ' + b.run,
        location:label,
        reason:b.left ? 'You left this body here.' : typeof b.why === 'string' ? b.why : 'This body fell here.',
        // Older tags can also hold work marks and a risk assessment.
        // Leave those on the saved record and show just the original title.
        inscription:typeof b.tag?.title==='string' && b.tag.title ? esc(b.tag.title) :
          renderTag(b.tag) || esc(plain) || 'The lettering is gone.'
      };
    });
  }
  // Shared public receipt for the result and later conversation. Fatal
  // payments can precede settlement. Never manufacture a final quote.
  function receipt(s) {
    const t = s.test, res = t?.result;
    const limit = E.billLimit(s);
    const key = Object.keys(E.BILL_NAMES).find(k => s.bills[k] >= limit);
    const bill = key && {key,name:E.BILL_NAMES[key],value:s.bills[key],limit};
    if (!res && !bill) return;
    const payout = res?.payout ?? res?.lines?.find(l => l.text?.startsWith('Payout:'))?.text.match(/\d+/)?.[0];
    return {run:s.run, step:s.step, variant:t?.variant, target:t?.target, quotes:t?.quotes || [],
      review:t?.review, result:res, escaped:!!s.over?.win, onRoad:!t, bill,
      ...(payout != null ? {payout:Number(payout)} : {})};
  }
  window.PLEB_JOURNAL = {receipt, record, annotate, leaveTag, remains, approach, byTest, byStop};
})();
